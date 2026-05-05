"""
用 curl 调 apimart.ai gpt-image-2 API 生成图片（绕过 Node.js fetch 的 TLS 问题）。

用法：
    uv run --no-project --with Pillow python scripts/generate-with-curl.py \
        --asset-list scripts/ode-thesis-aclass-cn-white.json

输出到 output/{category}/ 目录。
"""
import json, os, subprocess, time, sys, urllib.request, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT / "scripts"
OUTPUT_DIR = ROOT / "output"

# 从 .env 读 key
def load_env():
    env_path = SCRIPTS_DIR / ".env"
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

load_env()
API_KEY = os.environ.get("APIMART_API_KEY", "")
API_BASE = os.environ.get("APIMART_BASE_URL", "https://api.apimart.ai")
MODEL = os.environ.get("APIMART_IMAGE_MODEL", "gpt-image-2")

# 比例映射
def pick_aspect(dims: str) -> str:
    if not dims: return "1:1"
    w, h = map(int, dims.split("x"))
    ratio = w / h
    candidates = [
        ("21:9", 21/9), ("2:1", 2), ("16:9", 16/9), ("3:2", 3/2),
        ("4:3", 4/3), ("5:4", 5/4), ("1:1", 1), ("4:5", 4/5),
        ("3:4", 3/4), ("2:3", 2/3), ("9:16", 9/16), ("1:2", 1/2), ("9:21", 9/21),
    ]
    import math
    best = min(candidates, key=lambda c: abs(math.log(ratio / c[1])))
    return best[0]

def pick_resolution(s: str) -> str:
    up = (s or "2k").upper()
    if up == "4K": return "4k"
    if up == "1K": return "1k"
    return "2k"

def curl_post(url, payload):
    """用 curl 做 POST，返回 JSON。"""
    result = subprocess.run(
        ["curl", "-s", "-m", "30", "-X", "POST", url,
         "-H", f"Authorization: Bearer {API_KEY}",
         "-H", "Content-Type: application/json",
         "-d", json.dumps(payload)],
        capture_output=True, text=True, timeout=45
    )
    return json.loads(result.stdout)

def curl_get(url):
    """用 curl 做 GET，返回 JSON。"""
    result = subprocess.run(
        ["curl", "-s", "-m", "15", url,
         "-H", f"Authorization: Bearer {API_KEY}"],
        capture_output=True, text=True, timeout=30
    )
    return json.loads(result.stdout)

def submit_task(prompt, aspect, resolution):
    payload = {"model": MODEL, "prompt": prompt, "n": 1, "size": aspect, "resolution": resolution}
    data = curl_post(f"{API_BASE}/v1/images/generations", payload)
    first = data.get("data", [{}])[0] if isinstance(data.get("data"), list) else data.get("data", {})
    task_id = first.get("task_id") or first.get("id")
    if not task_id:
        raise RuntimeError(f"submit 无 task_id: {json.dumps(data)[:300]}")
    return task_id

def poll_task(task_id, initial_wait=15, interval=4, timeout=180):
    time.sleep(initial_wait)
    deadline = time.time() + timeout
    while time.time() < deadline:
        data = curl_get(f"{API_BASE}/v1/tasks/{task_id}")
        task = data.get("data", data)
        status = task.get("status", "unknown")
        if status == "completed":
            images = task.get("result", {}).get("images", [])
            urls = []
            for img in images:
                u = img.get("url", [])
                if isinstance(u, list): urls.extend(u)
                elif isinstance(u, str): urls.append(u)
            if not urls:
                raise RuntimeError(f"task {task_id} completed 但无图片 URL")
            return urls
        if status == "failed":
            raise RuntimeError(f"task {task_id} failed: {task.get('error', {}).get('message', 'unknown')}")
        time.sleep(interval)
    raise RuntimeError(f"task {task_id} 超时 ({timeout}s)")

def download(url, save_path):
    subprocess.run(["curl", "-s", "-L", "-o", str(save_path), url], check=True, timeout=60)

def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--asset-list", required=True)
    parser.add_argument("--ids", help="逗号分隔的 id 子集")
    args = parser.parse_args()

    asset_data = json.loads(Path(args.asset_list).read_text("utf-8"))
    global_style = asset_data.get("art_style", "")
    assets = asset_data["assets"]

    if args.ids:
        id_set = set(args.ids.split(","))
        assets = [a for a in assets if a["id"] in id_set]

    print(f"🎯 gpt-image-2 (curl): 将生成 {len(assets)} 张\n")

    success, failed = 0, 0
    for a in assets:
        cat_dir = OUTPUT_DIR / a.get("category", "uncategorized")
        cat_dir.mkdir(parents=True, exist_ok=True)
        prompt = f"{global_style}. {a['prompt_hint']}"
        aspect = pick_aspect(a.get("dimensions"))
        resolution = pick_resolution(a.get("image_size"))

        print(f"{'='*50}")
        print(f"🔑 {a['id']}  [{a.get('category')}]")
        print(f"📐 {aspect}  |  📏 {resolution}")
        try:
            print("  ⏳ 提交任务…")
            task_id = submit_task(prompt, aspect, resolution)
            print(f"  📦 task_id = {task_id}")
            print("  ⏳ 等待生成…")
            urls = poll_task(task_id)
            for i, url in enumerate(urls):
                ext = ".png"
                fname = f"{a['id']}{ext}"
                save = cat_dir / fname
                download(url, save)
                size_kb = save.stat().st_size / 1024
                print(f"  ✅ {fname} ({size_kb:.0f} KB)")
                success += 1
        except Exception as e:
            print(f"  ❌ 失败: {e}")
            failed += 1
        time.sleep(1.5)

    print(f"\n{'='*50}")
    print(f"🎉 完成！ ✅ {success}  ❌ {failed}  📦 {len(assets)}")

if __name__ == "__main__":
    main()
