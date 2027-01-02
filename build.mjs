// build.mjs — يبني الموقع: src → dist/ (_worker.js فيه السيرفر وملفات الزبون الأساسية، والباقي ملفات عادية بـ dist/assets/x)
// التشغيل:  node build.mjs        (بيحتاج Node 18+؛ esbuild بينزل لحاله أول مرة عن طريق npx)
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { execSync } from "node:child_process";
const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const src = path.join(root, "src"), tmp = path.join(root, ".build"), out = path.join(root, "dist");
const sha = (b) => crypto.createHash("sha1").update(b).digest("hex").slice(0, 16), KOV = (fs.readFileSync(path.join(src, "sw.js"), "utf8").match(/ko-v(\d+)/) || [])[1] || "";
// ---------- (v912) رفعات صاحب المتجر الخاصة ما بتلمس الزباين (صاحب المتجر 1/1/2027: «ما بدي الزباين تتأثر بأي رفع خاص فيني») ----------
// pub/ = ملفات الزباين والتجار متل ما طلعت بآخر رفعة إلهن (tools/release.sh all بيحفظها). على Cloudflare بتنحط هي بالحرف، مهما تغيّر بـ src، فالزبون ما بينزّل ولا ملف ولا بيتحدّث شي عندو.
// الجديد الخاص: store.full.own.* (لجهاز صاحب المتجر بس) وباقي ملفاتو، ورقم كل ملف من محتواه (num). جهازو بيعرف الجديد من /own.json (ownUp بـ store.js، وcash.js).
// محلياً البناء دايماً من src (لتجرّب تعديل الزباين)، ومع KO_PUB=1 متل Cloudflare بالزبط. الشرح: HANDOFF.md ← «رفعة خاصة»
const PUB = path.join(root, "pub"), PJF = path.join(root, "tools", "pub.json"), PJ0 = fs.existsSync(PJF) ? JSON.parse(fs.readFileSync(PJF, "utf8")) : null, PJ = PJ0 && String(PJ0.v) === KOV ? PJ0 : null;
const SAVE = process.env.KO_SAVE === "1", FROZEN = !SAVE && !!PJ && !!(process.env.CF_PAGES || process.env.CI || process.env.KO_PUB === "1");
const CUST = ["index.html", "sw.js", "404.html", "loc.html", "manifest.webmanifest", "settings.default.json", "favicon.svg", ...["store.js", "store.css", "store.critical.css", "fx.js", "media.js", "promo.js", "promo.css", "pwa.js", "games.js", "games.css"].map((f) => "assets/" + f)], TRADE = ["assets/store.full.js", "assets/store.full.css"];
const OWNF = ["kohome.js", "exlib.js", "gym.js", "branch.js", "goods.js", "gshow.js", "decide.js", "money.js", "setup.js"]; // ملفات بيحمّلها store.js لصاحب المتجر بـ ownU
{ const s = fs.readFileSync(path.join(src, "assets", "store.js"), "utf8"), u = [...s.matchAll(/ownU\("([\w.]+)"\)/g)].map((m) => m[1]), z = [...u.filter((f) => !OWNF.includes(f)), ...OWNF.filter((f) => !u.includes(f))]; if (z.length) throw new Error("OWNF (build.mjs) لازم تكون نفس ملفات ownU بـ store.js: " + z.join("، ")); }
const num = (b) => 1e10 + parseInt(sha(b).slice(0, 8), 16); // رقم من المحتوى (?v=)، ونفسو من etag بالسيرفر (staticAsset)
fs.rmSync(tmp, { recursive: true, force: true }); fs.cpSync(src, tmp, { recursive: true });
// 0) critical CSS: just the rules the server-drawn part of the page needs (inlined; the full file loads after)
try {
  const { criticalCss } = await import("./critical.mjs");
  const css = fs.readFileSync(path.join(tmp, "assets", "store.css"), "utf8");
  const rd = (f) => fs.readFileSync(path.join(tmp, f), "utf8");
  const crit = criticalCss(css, [rd("index.html"), rd("_worker.js")], [], ["assets/fx.js", "assets/media.js", "assets/pwa.js"].map(rd));
  if (crit.length > 2000) fs.writeFileSync(path.join(tmp, "assets", "store.critical.css"), crit);
} catch (e) { console.log("⚠️ critical CSS skipped:", e.message); }
// 0.4) (v853) إعدادات إضافة Flow من بعيد: من الموقع بدل ملفات GitHub المفتوحة للكل (تقرير الفحص رقم 7)
fs.copyFileSync(path.join(root, "flow-extension", "remote.json"), path.join(tmp, "flow-remote.json"));
// 0.5) (v853) نسختين من المتجر: الخفيفة لكل الزباين (store.js)، والكاملة لصاحب المتجر والتجار والموظفين (store.full.js). الشرح بـ tools/lite.mjs
const as = (f) => path.join(tmp, "assets", f);
{ const s = fs.readFileSync(as("store.js"), "utf8"), { liteJs, fullJs } = await import("./tools/lite.mjs"), L = liteJs(s);
  fs.writeFileSync(as("store.full.js"), fullJs(s)); fs.writeFileSync(as("store.js"), L.code);
  console.log(`✓ store.js الخفيف: ${L.kept} من ${L.all} تصريح (${(L.code.length / 1024).toFixed(0)} من ${(s.length / 1024).toFixed(0)} كيلو)`); }
// 0.6) السيرفر: توصيل الملفات (embed-runtime) ووقت البناء
{ let w = fs.readFileSync(path.join(tmp, "_worker.js"), "utf8"); const envMatch = w.match(/const env\s*=\s*Object\.assign\(\{\s*\},\s*rawEnv\)\s*;/);
  if (!envMatch) throw new Error("worker entry not found");
  const envEnd = w.indexOf(envMatch[0]) + envMatch[0].length;
  w = w.slice(0, envEnd) + "\n    env.ASSETS = __embAssets(rawEnv.ASSETS);" + w.slice(envEnd);
  // stamp the build time so /api/diag can say which copy is actually live
  if (!w.includes("__BUILD_AT__")) throw new Error("build stamp placeholder not found");
  w = w.replace("__BUILD_AT__", new Date().toISOString().slice(0, 16).replace("T", " ") + "Z");
  fs.writeFileSync(path.join(tmp, "_worker.js"), fs.readFileSync(path.join(root, "embed-runtime.js"), "utf8") + w); }
// 1) minify js/css
const min = [...fs.readdirSync(path.join(tmp, "assets")).filter((f) => /\.(js|css)$/.test(f)).map((f) => path.join(tmp, "assets", f)), path.join(tmp, "sw.js"), path.join(tmp, "go-sw.js"), path.join(tmp, "_worker.js")];
const ESB = process.env.ESBUILD || "npx --yes esbuild@0.24.0";
let minOk = true;
// كل الملفات بأمر esbuild واحد لكل نوع (بدل أمر لكل ملف): البناء على Cloudflare صار أسرع بكتير
const rootJs = (f) => /(sw|_worker)\.js$/.test(f);
const groups = [min.filter((f) => f.endsWith(".js") && !rootJs(f)), min.filter((f) => f.endsWith(".css")), min.filter(rootJs)].filter((g) => g.length);
for (const g of groups) {
  if (!minOk) break;
  const dir = path.dirname(g[0]), js = g[0].endsWith(".js");
  try { execSync(`${ESB} ${g.map((f) => `"${f}"`).join(" ")} --minify --charset=utf8 ${js ? (rootJs(g[0]) ? "--target=es2022" : "--target=es2020") : ""} --allow-overwrite --outdir="${dir}" --log-level=error`, { stdio: "inherit" }); }
  catch { throw new Error("ما قدرت صغّر الملفات (esbuild)، ما في بناء"); }
}
// 1.2) (v853) تنسيق الزبون: store.css بس بالقواعد يلي كود الزبون بيستعمل كلاساتها. الكامل بيضل store.full.css
{ const { liteCss } = await import("./tools/lite.mjs"), rd = (f) => fs.readFileSync(path.join(tmp, f), "utf8"), full = rd("assets/store.css"), lite = liteCss(full, ["assets/store.js", "assets/fx.js", "assets/media.js", "assets/promo.js", "assets/pwa.js", "assets/games.js", "assets/leaflet/leaflet.js", "_worker.js", "index.html"].map(rd)); // أي ملف جديد بيرسم شي للزبون لازم ينزاد هون
  if (lite.length < 100000) throw new Error("تنسيق الزبون طلع صغير زيادة، في شي غلط");
  fs.writeFileSync(as("store.full.css"), full); fs.writeFileSync(as("store.css"), lite); console.log(`✓ store.css الخفيف: ${(lite.length / 1024).toFixed(0)} من ${(full.length / 1024).toFixed(0)} كيلو`); }
// 1.3) (v912) ملفات الزباين والتجار: بتنحفظ مع رفعتهن (KO_SAVE)، وبالنشر بترجع متل ما هي (FROZEN)
const at = (f) => path.join(tmp, f), txt = (f) => fs.readFileSync(at(f), "utf8"), full = TRADE.map((f) => num(fs.readFileSync(at(f))));
if (SAVE) { fs.rmSync(PUB, { recursive: true, force: true }); for (const f of [...CUST, ...TRADE]) { fs.mkdirSync(path.dirname(path.join(PUB, f)), { recursive: true }); fs.copyFileSync(at(f), path.join(PUB, f)); } }
let WAIT = []; // تعديلات للزباين بـ src ناطرة رفعتهن
if (FROZEN) { WAIT = CUST.filter((f) => sha(fs.readFileSync(at(f))) !== sha(fs.readFileSync(path.join(PUB, f)))); for (const f of TRADE) if (sha(fs.readFileSync(at(f))) !== sha(fs.readFileSync(path.join(PUB, f)))) fs.copyFileSync(at(f), at(f.replace("store.full", "store.full.own"))); for (const f of [...CUST, ...TRADE]) fs.copyFileSync(path.join(PUB, f), at(f)); }
// روابط ملفاتو لبعضها برقم المحتوى: ملف ما تغيّر = ما بينزل من جديد
const relink = (f, re) => fs.writeFileSync(at(f), txt(f).replace(re, (m, n) => { const o = "assets/" + n.replace("store.full", "store.full.own"); return `/assets/${n}?v=${num(fs.readFileSync(at(fs.existsSync(at(o)) ? o : "assets/" + n)))}`; }));
relink("assets/setup.js", /\/assets\/(print-setup\.txt)\?v=\d+/g); relink("assets/gym.js", /\/assets\/(foods\.js|foods-src\.json)\?v=\d+/g); relink("assets/branch.js", /\/assets\/(lblart\.js|lblart2\.js|lbledit\.js|setup\.js)\?v=\d+/g); relink("admin.html", /\/assets\/([\w.]+\.(?:js|css))\?v=\d+/g);
// مفتاحين بدل وقت البناء: pub للصفحات المحفوظة عند Cloudflare، و src لمزامنة التوقعات. بالرفعة الخاصة بيضلو متل ما كانو، فالزبون ما بيحس فيها حتى لو تغيّر السيرفر (pub.mjs بيتأكد إنو صفحاتو نفسها)
const ws = fs.readFileSync(path.join(src, "_worker.js"), "utf8") + fs.readFileSync(path.join(root, "embed-runtime.js"), "utf8"), KEYS = (FROZEN && PJ.k) || { pub: sha(ws + txt("index.html") + txt("assets/store.critical.css") + txt("settings.default.json")), src: sha(ws + txt("teams-ar.txt")) };
let CASHV = 0; // رقم صفحة الكاشير واللصاقات، مكتوب جوّاها (__CASHV__) وبـ own.json
// 1.5) صفحات مكتوب فيها /*@inline assets/x*/: الملف (مصغّر) بينحط جوّا الصفحة نفسها، فبتوصل بطلب واحد (cash.html تبع الكاشير)
for (const f of ["cash.html"]) {
  const p = path.join(tmp, f), h = fs.readFileSync(p, "utf8").replace(/\/\*@inline ([\w./-]+)\*\//g, (m, n) => { const c = fs.readFileSync(path.join(tmp, n), "utf8").trim().replace(/<\/(script|style)/gi, "<\\/$1"); if (/<!--/.test(c)) throw new Error(n + ": <!-- جوّا سكربت"); return c; }).replace(/__KOV__/g, KOV);
  if (h.includes("@inline ")) throw new Error(f + ": في ملف ما انحط جوّا الصفحة"); if (!h.includes("__CASHV__")) throw new Error(f + ": ما في __CASHV__");
  CASHV = num(h); fs.writeFileSync(p, h.replaceAll("__CASHV__", String(CASHV)));
}
{ // own.json: p = رقم آخر رفعة للزباين، n = كم رفعة خاصة بعدها، c = رقم الكاشير، f = [js، css] الكاملة إذا غير يلي عند التجار، m = ملفاتو يلي تغيّرت من وقتها
  const h = Object.fromEntries(OWNF.map((f) => [f, num(fs.readFileSync(as(f)))])), m = {}; if (PJ && !SAVE) for (const f of OWNF) if (PJ.h[f] !== h[f]) m[f] = h[f];
  const f = PJ && !SAVE ? TRADE.map((t, i) => (fs.existsSync(path.join(PUB, t)) && num(fs.readFileSync(path.join(PUB, t))) !== full[i] ? full[i] : 0)) : [0, 0];
  fs.writeFileSync(at("own.json"), JSON.stringify({ p: +KOV, n: (PJ && !SAVE && PJ.n) || 0, c: CASHV, f, m, z: FROZEN ? 1 : 0 })); if (SAVE) fs.writeFileSync(PJF, JSON.stringify({ v: +KOV, n: 0, k: KEYS, h }, null, 1) + "\n");
}
// 2) ملفات الموقع: يلي بيحتاجو الزبون بأول لحظة جوّا _worker.js (EMBED)، والباقي ملفات عادية بـ dist/assets/x (embed-runtime.js بيجيبها وقت الطلب)
const EMBED = new Set(["/index.html", "/sw.js", "/own.json", "/settings.default.json", "/manifest.webmanifest", "/favicon.svg", ...["store.js", "store.css", "fx.js", "media.js", "promo.js", "promo.css", "pwa.js", "brand/logo.webp", "brand/fav-96.png"].map((f) => "/assets/" + f)]);
const CT = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".webmanifest": "application/manifest+json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2" };
const files = {}, ext = {};
fs.mkdirSync(out, { recursive: true }); fs.rmSync(path.join(out, "assets"), { recursive: true, force: true }); fs.mkdirSync(path.join(out, "assets", "x"), { recursive: true });
const FOODP = path.join(tmp, "assets", "food"); // صور الأكل (مئات الملفات): بتنسخ متل ما هي لـ dist/assets/food، بلا سطر لكل وحدة جوّا _worker.js
const walk = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n);
  if (fs.statSync(p).isDirectory()) { if (p !== FOODP) walk(p); continue; }
  const rel = "/" + path.relative(tmp, p).split(path.sep).join("/"), ct = CT[path.extname(n)]; if (rel === "/_worker.js" || !ct) continue;
  const b = fs.readFileSync(p), h = sha(b);
  if (EMBED.has(rel)) { const txt = b.toString("utf8"), bin = !Buffer.from(txt, "utf8").equals(b); files[rel] = [bin ? b.toString("base64") : txt, ct, `"${h}"`, ...(bin ? [1] : [])]; EMBED.delete(rel); }
  else { ext[rel] = [h, ct, `"${h}"`]; fs.writeFileSync(path.join(out, "assets", "x", h + ".bin"), b); } } };
walk(tmp);
if (EMBED.size) throw new Error("ملفات ناقصة: " + [...EMBED].join(" "));
let WK = fs.readFileSync(path.join(tmp, "_worker.js"), "utf8"); for (const [k, v] of [["__PUB_KEY__", KEYS.pub], ["__SRC_KEY__", KEYS.src]]) { if (!WK.includes(k)) throw new Error("ناقص " + k); WK = WK.replaceAll(k, v); }
fs.writeFileSync(path.join(out, "_worker.js"), "const __EMB = " + JSON.stringify(files) + ", __EXT = " + JSON.stringify(ext) + ";\n" + WK);
execSync(`node --check "${path.join(out, "_worker.js")}"`, { stdio: "inherit" });
// (v830) ملفات wasm (قارئ باركود الكاشير، 1 ميغا تقريباً): ما بتنضمّ لـ _worker.js لحتى ما يتقّل على الزباين. بتنسخ كملف عادي بمجلد النشر، و embed-runtime بيجيبها من ASSETS الحقيقي
for (const n of fs.readdirSync(path.join(src, "assets")).filter((f) => f.endsWith(".wasm"))) { fs.mkdirSync(path.join(out, "assets"), { recursive: true }); fs.copyFileSync(path.join(src, "assets", n), path.join(out, "assets", n)); }
if (fs.existsSync(FOODP)) fs.cpSync(FOODP, path.join(out, "assets", "food"), { recursive: true });
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`✓ dist/_worker.js — ${Object.keys(files).length} files embedded, ${(fs.statSync(path.join(out, "_worker.js")).size / 1024).toFixed(0)} KB, و${Object.keys(ext).length} ملف جنبو`);
if (FROZEN) console.log(`✓ ملفات الزباين والتجار من pub/ (v${PJ.v})، ورفعة خاصة رقم ${PJ.n}${WAIT.length ? "\nℹ️ في تعديل للزباين ناطر رفعتهن (release.sh all)، وما رح يوصلهن هلق: " + WAIT.join("، ") : ""}`);
console.log("للرفع: npx wrangler pages deploy dist --project-name ko-sport   (أو ارفع مجلد dist كامل بملف zip من لوحة Cloudflare، مو _worker.js لحالو)");
