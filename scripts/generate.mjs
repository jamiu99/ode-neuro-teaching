import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import https from "https";
import http from "http";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

// ===== API config =====
// gpt-image-2 via apimart.ai OpenAI-compatible endpoint (async submit + poll).
const API_BASE = process.env.APIMART_BASE_URL || "https://api.apimart.ai";
const API_KEY = process.env.APIMART_API_KEY || "";
const MODEL = process.env.APIMART_IMAGE_MODEL || "gpt-image-2";
const OUTPUT_DIR = path.join(__dirname, "..", "output");
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ===== asset type constraints (unchanged from v1) =====
const TYPE_CONSTRAINTS = {
  ui: "isolated on transparent background, flat design, clean edges, educational asset, no text",
  character: "isolated on white background, full body, facing camera, consistent style",
  background: "clean background, seamless composition, atmospheric lighting, educational illustration",
  tile: "seamless tileable texture, top-down view",
  icon: "clear simple icon, readable at small size, bold outlines, isolated background",
  effect: "VFX sprite, isolated on black background, glowing, particle effect",
  item: "3/4 view icon, isolated on transparent background, detailed",
  card: "illustration, no text, no border, no watermark",
};

// Map "WxH" dimensions to gpt-image-2's aspect-ratio "size" field.
// gpt-image-2 supports: 1:1, 3:2, 2:3, 4:3, 3:4, 5:4, 4:5, 16:9, 9:16, 2:1, 1:2, 21:9, 9:21.
function pickAspectRatio(dimensions) {
  if (!dimensions) return "1:1";
  const [w, h] = dimensions.split("x").map(Number);
  if (!w || !h) return "1:1";
  const ratio = w / h;
  const candidates = [
    { label: "21:9", v: 21 / 9 },
    { label: "2:1", v: 2 },
    { label: "16:9", v: 16 / 9 },
    { label: "3:2", v: 3 / 2 },
    { label: "4:3", v: 4 / 3 },
    { label: "5:4", v: 5 / 4 },
    { label: "1:1", v: 1 },
    { label: "4:5", v: 4 / 5 },
    { label: "3:4", v: 3 / 4 },
    { label: "2:3", v: 2 / 3 },
    { label: "9:16", v: 9 / 16 },
    { label: "1:2", v: 1 / 2 },
    { label: "9:21", v: 9 / 21 },
  ];
  let best = candidates[0];
  let bestDiff = Math.abs(Math.log(ratio / best.v));
  for (const c of candidates.slice(1)) {
    const d = Math.abs(Math.log(ratio / c.v));
    if (d < bestDiff) { best = c; bestDiff = d; }
  }
  return best.label;
}

// Map image_size token ("1K" / "2K" / "4K") to gpt-image-2's "resolution" field.
function pickResolution(imageSize) {
  if (!imageSize) return "2k";
  const up = String(imageSize).toUpperCase();
  if (up === "4K") return "4k";
  if (up === "1K") return "1k";
  return "2k";
}

// 4K is only valid for wide ratios (see gpt-image-2 docs).
const FOUR_K_SUPPORTED = new Set(["16:9", "9:16", "2:1", "1:2", "21:9", "9:21"]);

function buildPrompt(artStyle, hint, type) {
  const constraint = TYPE_CONSTRAINTS[type] || "educational illustration, no watermark, no text";
  return [artStyle, hint, constraint].filter(Boolean).join(". ");
}

// ===== HTTP helpers =====
async function postJson(url, payload) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`POST ${url} ${res.status}: ${text.slice(0, 300)}`);
  try { return JSON.parse(text); } catch { throw new Error(`POST ${url}: non-JSON response: ${text.slice(0, 200)}`); }
}

async function getJson(url) {
  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET ${url} ${res.status}: ${text.slice(0, 300)}`);
  try { return JSON.parse(text); } catch { throw new Error(`GET ${url}: non-JSON: ${text.slice(0, 200)}`); }
}

function delay(ms) { return new Promise((r) => setTimeout(r, ms)); }

// ===== gpt-image-2 async workflow =====
async function submitTask({ prompt, aspectRatio, resolution, imageUrls }) {
  const payload = {
    model: MODEL,
    prompt,
    n: 1,
    size: aspectRatio,
    resolution,
  };
  if (Array.isArray(imageUrls) && imageUrls.length > 0) {
    payload.image_urls = imageUrls;
  }
  const data = await postJson(`${API_BASE}/v1/images/generations`, payload);
  // Response shape: { code: 200, data: [{ status: "submitted", task_id: "task_..." }] }
  const first = Array.isArray(data?.data) ? data.data[0] : data?.data;
  const taskId = first?.task_id || first?.id;
  if (!taskId) throw new Error(`submit returned no task_id: ${JSON.stringify(data).slice(0, 300)}`);
  return taskId;
}

async function pollTask(taskId, { initialWaitMs = 15000, intervalMs = 3000, timeoutMs = 180000 } = {}) {
  // Per apimart guidance: wait ~15s before first poll, then poll every 3-5s.
  await delay(initialWaitMs);
  const deadline = Date.now() + timeoutMs;
  let lastStatus = "unknown";
  while (Date.now() < deadline) {
    const data = await getJson(`${API_BASE}/v1/tasks/${taskId}`);
    const task = data?.data || data;
    lastStatus = task?.status || "unknown";
    if (lastStatus === "completed") {
      const images = task?.result?.images || [];
      const urls = [];
      for (const img of images) {
        if (Array.isArray(img?.url)) urls.push(...img.url);
        else if (typeof img?.url === "string") urls.push(img.url);
      }
      if (urls.length === 0) throw new Error(`task ${taskId} completed but has no image urls`);
      return { urls, raw: task };
    }
    if (lastStatus === "failed") {
      const msg = task?.error?.message || task?.message || "unknown error";
      throw new Error(`task ${taskId} failed: ${msg}`);
    }
    await delay(intervalMs);
  }
  throw new Error(`task ${taskId} polling timed out (status=${lastStatus})`);
}

function downloadImage(url, savePath) {
  const mod = url.startsWith("https") ? https : http;
  return new Promise((resolve, reject) => {
    mod.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadImage(res.headers.location, savePath).then(resolve, reject);
      }
      if (res.statusCode !== 200) return reject(new Error(`download HTTP ${res.statusCode}`));
      const ws = fs.createWriteStream(savePath);
      res.pipe(ws);
      ws.on("finish", () => { ws.close(); resolve(savePath); });
      ws.on("error", reject);
    }).on("error", reject);
  });
}

function extFromUrl(url) {
  const m = url.match(/\.([a-zA-Z0-9]{2,5})(?:[?#]|$)/);
  if (!m) return ".png";
  const e = "." + m[1].toLowerCase();
  return [".png", ".jpg", ".jpeg", ".webp"].includes(e) ? e : ".png";
}

// ===== core runner =====
async function runGeneration(promptsMap) {
  const entries = Object.entries(promptsMap);
  console.log(`🎯 gpt-image-2: 将生成 ${entries.length} 个素材\n`);

  const report = {
    model: MODEL,
    total: entries.length,
    generated: 0,
    failed: 0,
    failed_list: [],
    needs_review: [],
    started_at: new Date().toISOString(),
    finished_at: null,
  };

  for (const [key, cfg] of entries) {
    const catDir = path.join(OUTPUT_DIR, cfg.category);
    fs.mkdirSync(catDir, { recursive: true });

    console.log(`${"=".repeat(60)}`);
    console.log(`🔑 ${key}  [${cfg.category}]`);
    console.log(`📐 ${cfg.aspectRatio}  |  📏 ${cfg.resolution}`);
    console.log(`📝 ${cfg.prompt.slice(0, 120)}...`);
    console.log(`${"=".repeat(60)}`);

    try {
      // Guard: 4K only on wide ratios.
      let resolution = cfg.resolution;
      if (resolution === "4k" && !FOUR_K_SUPPORTED.has(cfg.aspectRatio)) {
        console.log(`  ⚠️  4K 不支持比例 ${cfg.aspectRatio}，降级到 2K`);
        resolution = "2k";
      }

      console.log("  ⏳ 提交任务…");
      const taskId = await submitTask({
        prompt: cfg.prompt,
        aspectRatio: cfg.aspectRatio,
        resolution,
        imageUrls: cfg.imageUrls,
      });
      console.log(`  📦 task_id = ${taskId}`);

      console.log("  ⏳ 等待生成（~30–60s）…");
      const { urls } = await pollTask(taskId);

      for (let i = 0; i < urls.length; i++) {
        const url = urls[i];
        const ext = extFromUrl(url);
        const filename = `${key}${urls.length > 1 ? `-${i + 1}` : ""}${ext}`;
        const savePath = path.join(catDir, filename);
        await downloadImage(url, savePath);
        const sizeKB = (fs.statSync(savePath).size / 1024).toFixed(0);
        console.log(`  ✅ ${filename} (${sizeKB} KB)`);
        report.generated++;
      }
    } catch (err) {
      console.error(`  ❌ 失败: ${err.message}`);
      report.failed++;
      report.failed_list.push({ key, error: err.message });
    }

    // Gentle throttle between tasks.
    await delay(1500);
  }

  report.finished_at = new Date().toISOString();

  console.log(`\n${"=".repeat(60)}`);
  console.log("🎉 生成完成！");
  console.log(`  ✅ 成功: ${report.generated}  ❌ 失败: ${report.failed}  📦 总计: ${report.total}`);
  if (report.failed_list.length > 0) {
    console.log(`  ⚠️  失败列表:`);
    for (const f of report.failed_list) console.log(`     - ${f.key}: ${f.error}`);
  }

  const reportPath = path.join(OUTPUT_DIR, "quality-report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`  💾 质检报告 → ${reportPath}`);

  return report;
}

// ===== Main =====
async function main() {
  const args = process.argv.slice(2);

  if (!API_KEY) {
    console.error("❌ APIMART_API_KEY not set. Add it to scripts/.env.");
    process.exit(1);
  }

  const assetListIdx = args.indexOf("--from-asset-list");
  if (assetListIdx !== -1 && args[assetListIdx + 1]) {
    const assetListPath = path.resolve(args[assetListIdx + 1]);
    if (!fs.existsSync(assetListPath)) {
      console.error(`❌ Not found: ${assetListPath}`);
      process.exit(1);
    }

    const assetList = JSON.parse(fs.readFileSync(assetListPath, "utf-8"));
    const globalStyle = assetList.art_style || "";

    const promptsMap = {};
    for (const a of assetList.assets) {
      promptsMap[a.id] = {
        category: a.category || "uncategorized",
        prompt: buildPrompt(globalStyle, a.prompt_hint, a.type),
        aspectRatio: pickAspectRatio(a.dimensions),
        resolution: pickResolution(a.image_size),
        imageUrls: Array.isArray(a.image_urls) ? a.image_urls : undefined,
      };
    }

    console.log(`📋 Loaded ${Object.keys(promptsMap).length} assets from ${path.basename(assetListPath)}`);
    if (globalStyle) console.log(`🎨 Global style: ${globalStyle.slice(0, 120)}...`);
    console.log(`🧠 Model: ${MODEL}`);
    console.log();
    await runGeneration(promptsMap);
    return;
  }

  // Optional id filter: pass a subset of asset ids to only generate those.
  if (args[0] && args[0] !== "--from-asset-list") {
    console.log("ℹ️  单条素材运行模式需要搭配 --from-asset-list 使用：");
    console.log("    node generate.mjs --from-asset-list ode-assets.json [id1,id2,...]");
    return;
  }

  console.log("用法:");
  console.log("  node generate.mjs --from-asset-list ode-assets.json");
  console.log("  node generate.mjs --from-asset-list ode-inline-assets.json");
  console.log("");
  console.log("环境变量 (scripts/.env):");
  console.log("  APIMART_API_KEY=<your key>          # 必填");
  console.log("  APIMART_BASE_URL=https://api.apimart.ai");
  console.log("  APIMART_IMAGE_MODEL=gpt-image-2     # 可覆盖");
}

main().catch((err) => { console.error(err); process.exit(1); });
