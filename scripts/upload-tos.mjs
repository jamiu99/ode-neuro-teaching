import crypto from "crypto";
import fs from "fs";
import path from "path";
import https from "https";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const AK = process.env.TOS_ACCESS_KEY;
const SK = process.env.TOS_SECRET_KEY;
const BUCKET = process.env.TOS_BUCKET;
const HOST = `${BUCKET}.tos-s3-cn-shanghai.volces.com`;
const PUBLIC_BASE = process.env.TOS_PUBLIC_BASE_URL.replace(/\/$/, "");

const extMime = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".gif": "image/gif",
};

// 中文分类名 → 英文 key 映射
const CATEGORY_MAP = {
  "1-UI组件库": "01-ui",
  "2-像素精灵图": "02-pixel",
  "3-贴图材质": "03-texture",
  "4-等轴地图": "04-isometric",
  "5-卡牌资产": "05-tcg",
};

function signAWS4({ method, key, payload, contentType }) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = crypto.createHash("sha256").update(payload).digest("hex");

  const hdrs = { "content-type": contentType, host: HOST, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate };
  const signedKeys = Object.keys(hdrs).sort();
  const signedHeaders = signedKeys.join(";");
  const canonicalHeaders = signedKeys.map((k) => `${k}:${hdrs[k]}\n`).join("");

  const canonicalRequest = [method, `/${key}`, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const credentialScope = `${dateStamp}/cn-shanghai/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256", amzDate, credentialScope,
    crypto.createHash("sha256").update(canonicalRequest).digest("hex"),
  ].join("\n");

  function h(k, m) { return crypto.createHmac("sha256", k).update(m).digest(); }
  const sig = crypto.createHmac("sha256", h(h(h(h(`AWS4${SK}`, dateStamp), "cn-shanghai"), "s3"), "aws4_request"))
    .update(stringToSign).digest("hex");

  return {
    Authorization: `AWS4-HMAC-SHA256 Credential=${AK}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${sig}`,
    Host: HOST, "Content-Type": contentType,
    "Content-Length": undefined, "X-Amz-Content-Sha256": payloadHash, "X-Amz-Date": amzDate,
  };
}

function uploadOne(remoteKey, buffer, contentType) {
  return new Promise((resolve, reject) => {
    const headers = signAWS4({ method: "PUT", key: remoteKey, payload: buffer, contentType });
    headers["Content-Length"] = buffer.length;
    const req = https.request({ hostname: HOST, path: `/${remoteKey}`, method: "PUT", headers }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve();
        else reject(new Error(`TOS ${res.statusCode}: ${Buffer.concat(chunks).toString().slice(0, 300)}`));
      });
    });
    req.on("error", reject);
    req.write(buffer);
    req.end();
  });
}

async function main() {
  const outputDir = path.join(__dirname, "..", "output");
  if (!fs.existsSync(outputDir)) { console.error("❌ output/ 不存在"); process.exit(1); }

  const prefix = process.argv[2] || `game-assets/${Date.now()}`;
  console.log(`📦 上传 → TOS://${BUCKET}/${prefix}/\n`);

  // 收集文件，中文分类名转英文
  const files = [];
  for (const cat of fs.readdirSync(outputDir, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    const catKey = CATEGORY_MAP[cat.name] || cat.name;
    const catDir = path.join(outputDir, cat.name);
    for (const f of fs.readdirSync(catDir)) {
      files.push({ localPath: path.join(catDir, f), remoteKey: `${prefix}/${catKey}/${f}` });
    }
  }

  console.log(`📂 ${files.length} 个文件\n`);
  const results = [];

  for (const f of files) {
    const buf = fs.readFileSync(f.localPath);
    const ext = path.extname(f.localPath).toLowerCase();
    const mime = extMime[ext] || "application/octet-stream";
    await uploadOne(f.remoteKey, buf, mime);
    const url = `${PUBLIC_BASE}/${f.remoteKey}`;
    const sizeKB = (buf.length / 1024).toFixed(0);
    results.push({ ...f, url, sizeKB });
    console.log(`  ✅ ${f.remoteKey} (${sizeKB} KB)`);
  }

  // 保存映射
  const map = {};
  for (const r of results) map[r.remoteKey] = r.url;
  fs.writeFileSync(path.join(__dirname, "uploaded-urls.json"), JSON.stringify(map, null, 2));

  console.log(`\n🎉 ${results.length} 个文件上传完成`);
  console.log(`💾 → uploaded-urls.json\n`);
  console.log("📋 公开 URL:\n");
  for (const r of results) console.log(`  ${r.url}`);
}

main().catch((err) => { console.error("❌", err.message); process.exit(1); });
