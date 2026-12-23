// فحص قبل الرفع: بيشغّل dist/_worker.js محلياً بتخزين وهمي، وبيتأكد إنو الصفحات الأساسية بتفتح (200 وفيها محتوى).
// التشغيل: node build.mjs && node smoke.mjs   — إذا طلع «❌» ممنوع الرفع.
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import fs from "node:fs";

const mem = new Map();
const STORE = {
  async get(k, o) { const v = mem.get(k); if (v == null) return null; const t = typeof o === "string" ? o : o && o.type; return t === "json" ? JSON.parse(v.value) : v.value; },
  async getWithMetadata(k, o) { const v = mem.get(k); return { value: v == null ? null : (await STORE.get(k, o)), metadata: v ? v.metadata : null }; },
  async put(k, v, o) { mem.set(k, { value: typeof v === "string" ? v : JSON.stringify(v), metadata: o && o.metadata || null }); },
  async delete(k) { mem.delete(k); },
  async list(o = {}) { const p = o.prefix || ""; return { keys: [...mem.keys()].filter((k) => k.startsWith(p)).map((name) => ({ name, metadata: mem.get(name).metadata })), list_complete: true }; },
};
const env = {
  STORE,
  AI: { run: async () => ({ response: "" }) },
  // متل Cloudflare: الملفات العادية يلي جنب _worker.js بمجلد dist (متل wasm تبع قارئ الباركود)
  ASSETS: { fetch: async (r) => { try { const p = new URL(r.url || r).pathname; return p.includes("..") ? new Response("", { status: 404 }) : new Response(fs.readFileSync(new URL("./dist" + p, import.meta.url)), { headers: { "content-type": p.endsWith(".wasm") ? "application/wasm" : "application/octet-stream" } }); } catch { return new Response("", { status: 404 }); } } },
};
const waits = [];
const ctx = { waitUntil: (p) => waits.push(Promise.resolve(p).catch(() => {})), passThroughOnException() {} };

const mod = await import(pathToFileURL(new URL("./dist/_worker.js", import.meta.url).pathname).href + "?t=" + Date.now());
const w = mod.default;
const sw = await (await w.fetch(new Request("https://ko-sport.online/sw.js"), env, ctx)).text();
const ver = (sw.match(/ko-v(\d+)/) || [])[1];

const checks = [
  ["/", /^$/, 301], ["/ar/", /<html/i], ["/ar/all", /<html/i], ["/ar/cart", /<html/i],
  ["/sw.js", /ko-v\d+/], [`/assets/store.js?v=${ver}`, /renderBnav|function/], [`/assets/store.css?v=${ver}`, /\{/], [`/assets/admin.js?v=${ver}`, /function/], [`/assets/fx.js?v=${ver}`, /./],
  ["/assets/branch.js?v=" + ver, /KOBranch/], ["/assets/scan-worker.js?v=1", /postMessage/], ["/assets/zxing_reader.wasm?v=319", /^\0asm/],
  ["/admin.html", /<html/i], ["/api/catalog", /./], ["/catalog.txt", /./],
];
let bad = 0;
for (const [path, re, want = 200] of checks) {
  let line;
  try {
    const r = await Promise.race([w.fetch(new Request("https://ko-sport.online" + path), env, ctx), new Promise((_, j) => setTimeout(() => j(new Error("timeout 15s")), 15000))]);
    const body = await r.text();
    let ok = r.status === want && (want !== 200 || body.length > 0) && re.test(body);
    // ملفات الجافاسكربت لازم تنقرا بلا أخطاء كتابة (syntax)
    if (ok && /\.js(\?|$)/.test(path)) { try { new vm.Script(body, { filename: path }); } catch (e) { ok = false; console.log("   ↳ syntax:", e.message); } }
    if (!ok) bad++;
    line = `${ok ? "✅" : "❌"} ${r.status} ${path} (${body.length} bytes)`;
  } catch (e) { bad++; line = `❌ ERR ${path}: ${e.message}`; }
  console.log(line);
}
await Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 3000))]);
console.log(bad ? `❌ ${bad} فحص فشل — لا ترفع` : `✅ كل الفحوص مرقت (ko-v${ver})`);
process.exit(bad ? 1 : 0);
