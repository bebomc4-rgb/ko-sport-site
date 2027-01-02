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
  ["/ar/branch/m", /x-ko|KOBranch[\s\S]*serviceWorker/], ["/ar/branch/q/tags", /KOBranch/], ["/go.html", /go-sw\.js/], ["/go-sw.js", /Response\.redirect/],
  ["/assets/branch.js?v=" + ver, /KOBranch/], ["/assets/lblart.js?v=" + ver, /KOArt=/], ["/assets/lblart2.js?v=" + ver, /KOArt2=/], ["/assets/lbledit.js?v=" + ver, /KOLblEd/], ["/assets/scan-worker.js?v=3", /postMessage/], ["/assets/zxing_reader.wasm?v=319", /^\0asm/],
  ["/assets/goods.js?v=" + ver, /KOGoods/], ["/api/goods/state", /سجّل دخول/, 401], // فرز البضاعة: لصاحب المتجر بس
  ["/assets/gshow.js?v=" + ver, /KOShow/], ["/api/goods/show?to=a", /^(?![\s\S]*"items")[\s\S]*سجّل دخول/, 401], // «اعرض القسم للزباين» (v868): لصاحب المتجر بس
  ["/assets/foods.js?v=" + ver, /KOFood/], ["/assets/foods-src.json?v=" + ver, /"f14":/], ["/assets/foods-ai.json?v=" + ver, /"ck\d+":/], ["/assets/food/f14.webp?v=1", /^RIFF/], ["/api/nutri/pic", /سجّل دخول/, 401], // أكل صفحة التغذية وصورو (v886)
  ["/assets/kohome.js?v=" + ver, /KOHome/], ["/assets/brand/ko-body.svg", /<svg/], ["/api/home/own", /^(?![\s\S]*"m":)[\s\S]*سجّل دخول/, 401], // أقسام صاحب المتجر بالرئيسية (v872): لحسابو بس
  ["/assets/decide.js?v=" + ver, /KODecide/], ["/assets/money.js?v=" + ver, /KOMoney/], ["/api/money/list", /^(?![\s\S]*"L")[\s\S]*سجّل دخول/, 401], ["/api/decide/list", /^(?![\s\S]*"items")[\s\S]*سجّل دخول/, 401], ["/api/decide/n", /سجّل دخول/, 401], // «بدها نظرتك» (v864): لصاحب المتجر بس
  // (v853) النسختين: الخفيفة للزبون بلا كود الجملة والتمارين، والكاملة فيها كلشي. وملفات /assets/x ما بتنفتح مباشرة
  [`/assets/store.js?v=${ver}`, /^(?![\s\S]*data-wsown)[\s\S]*__koS[\s\S]*ko_full/], [`/assets/store.full.js?v=${ver}`, /^window\.__koS=1[\s\S]*data-wsown/], [`/assets/store.full.css?v=${ver}`, /\.exl-|\.wsx-/], ["/assets/x/index.bin", /./, 404],
  ["/own.json", new RegExp(`^\\{"p":${ver},"n":\\d+,"c":1\\d{10},"f":\\[\\d+,\\d+\\],"m":\\{`)], // (v912) الرفعات الخاصة بصاحب المتجر (tools/pub.mjs، tools/own/test.mjs)
  ["/assets/leaflet/leaflet.js", /Leaflet/], ["/manifest.webmanifest", /KO/], ["/assets/brand/icon-512.png", /./],
  // (v853) أقسام صاحب المتجر: الزائر بيشوف «ما لقينا هالصفحة»، والدراسات مقفولة، ودقّة البوت مفتوحة
  ["/predict", /<html/i, 404], ["/program-builder.html", /<html/i, 404], ["/program-print.html", /<html/i, 404], ["/exlib-print.html", /<html/i, 404], ["/exlib-up.html", /<html/i, 404], ["/api/studies", /قريباً/, 403], ["/api/exlib/pb", /قريباً/, 403], ["/api/studies/tick", /./],
  ["/admin.html", /store\.full\.css/], ["/api/catalog", /./], ["/catalog.txt", /./],
  ["/api/products", /^(?![\s\S]*"price")[\s\S]*"name"/], ["/products.json", /not found/, 404], ["/ar/login", /<html/i], // (v845) ولا سعر لحدا مو مسجّل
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
    if (ok && path.startsWith("/ar/branch")) { // صفحة الكاشير الخفيفة: كلشي جوّاها، والسكربتات بتنقرا بلا أخطاء
      if (/@inline|<!--/.test(body) || r.headers.get("x-ko-cash") !== "1") { ok = false; console.log("   ↳ cash.html ناقصة"); }
      for (const m of body.matchAll(/<script>([\s\S]*?)<\/script>/g)) try { new vm.Script(m[1]); } catch (e) { ok = false; console.log("   ↳ syntax:", e.message); }
    }
    if (!ok) bad++;
    line = `${ok ? "✅" : "❌"} ${r.status} ${path} (${body.length} bytes)`;
  } catch (e) { bad++; line = `❌ ERR ${path}: ${e.message}`; }
  console.log(line);
}
// تطبيق الأندرويد (WebView) لازم ياخد المتجر العادي مو صفحة الكاشير، وpages.dev/go.html ما لازم يتحوّل من السيرفر
{ const U = (u, ua) => w.fetch(new Request(u, { headers: { "user-agent": ua }, redirect: "manual" }), env, ctx), A = await U("https://ko-sport.online/ar/branch/m", "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Version/4.0 Chrome/131 Mobile Safari/537.36"), B = await U("https://ko-sport.pages.dev/go.html?to=%2Fbranch%2Fm&t=x", "Mozilla/5.0 (Linux; Android 13) Chrome/131"), C = await U("https://ko-sport.pages.dev/ar", "Mozilla/5.0 (Linux; Android 13) Chrome/131");
  for (const [ok, t] of [[A.status === 200 && !A.headers.get("x-ko-cash"), "الكاشير جوّا التطبيق: المتجر العادي"], [B.status === 200, "pages.dev/go.html"], [C.status === 301, "pages.dev ← ko-sport.online"]]) { if (!ok) bad++; console.log(`${ok ? "✅" : "❌"} ${t}`); } }
// (v858) ولا سعر للزائر حتى جوّا «المواصفات» (كان كاتبو الذكاء بكم منتج)، ولا الاسم القديم
{ mem.set("products", { value: JSON.stringify([{ id: "smoke-p", name: "قفاز فحص", price: 27, category: "قسم", inStock: true, image: "/img/smokesmoke", description: "وصف", specs: [["الاسم", "قفاز قديم"], ["السعر", "27$"], ["سعر البيع", "27 دولار"], ["المادة", "جلد"]] }]), metadata: null });
  const w2 = (await import(pathToFileURL(new URL("./dist/_worker.js", import.meta.url).pathname).href + "?p=" + Date.now())).default;
  for (const u of ["/api/product-info?id=smoke-p", "/api/catalog/search?q=" + encodeURIComponent("قفاز"), "/api/catalog"]) { const t = await (await w2.fetch(new Request("https://ko-sport.online" + u), env, ctx)).text(), ok = /جلد/.test(t) && !/السعر"|سعر البيع|27 ?(\$|دولار)|قفاز قديم/.test(t); if (!ok) bad++; console.log(`${ok ? "✅" : "❌"} بلا سعر بالمواصفات: ${u.split("?")[0]}`); } }
await Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 3000))]);
{ // (v909) متغيّر بلا تعريف بملفات المتصفح: node --check ما بيمسكو، والصفحة بتوقف
  const { undef } = await import("./tools/undef.mjs"), L = ["src/sw.js", "src/go-sw.js", ...fs.readdirSync(new URL("./src/assets/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => "src/assets/" + f)].flatMap((f) => undef(fs.readFileSync(new URL("./" + f, import.meta.url), "utf8")).map((x) => f + " ← " + x)); if (L.length) { bad++; console.log("❌ متغيّر بلا تعريف: " + L.join("، ")); } else console.log("✅ ما في متغيّر بلا تعريف");
}
console.log(bad ? `❌ ${bad} فحص فشل — لا ترفع` : `✅ كل الفحوص مرقت (ko-v${ver})`);
process.exit(bad ? 1 : 0);
