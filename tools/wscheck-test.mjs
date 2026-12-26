// فحص صور الجملة قبل الحفظ (set-ed وwsCheckPics) محلياً، مع Gemini وهمي:  node build.mjs && node tools/wscheck-test.mjs
// بيتأكد إنو ما بتنحفظ صورة لمنتج تاني، ولا فيها امرأة، ولا عليها سعر المورّد، ولا فيها شخص مو مناسب للمنتج (v865)
import { pathToFileURL } from "node:url";
const mem = new Map(), S = {
  async get(k, o) { const v = mem.get(k); if (v == null) return null; const t = typeof o === "string" ? o : o && o.type; return t === "json" ? JSON.parse(v) : t === "arrayBuffer" ? new TextEncoder().encode(v).buffer : v; },
  async getWithMetadata(k, o) { return { value: await S.get(k, o), metadata: null }; }, async put(k, v) { mem.set(k, typeof v === "string" ? v : JSON.stringify(v)); }, async delete(k) { mem.delete(k); },
  async list(o = {}) { return { keys: [...mem.keys()].filter((k) => k.startsWith(o.prefix || "")).map((name) => ({ name })), list_complete: true }; } };
globalThis.caches = { default: { async match() {}, async put() {}, async delete() {} } };
let asked = [], down = false;
globalThis.fetch = async (u, o) => {
  if (!/generativelanguage/.test(String(u))) return new Response("{}", { status: 404 });
  if (down) return new Response("quota per day", { status: 429 });
  const parts = JSON.parse(o.body).contents[0].parts, A = {}; let n = 0; asked.push(parts.filter((p) => p.text).map((p) => p.text).join("\n"));
  for (const p of parts) { const m = p.text && p.text.match(/^PHOTO (\d+):$/); if (m) n = m[1]; else if (p.text) { if (!/^REF/.test(p.text)) n = 0; } else if (n) { const t = Buffer.from(p.inline_data.data, "base64").toString(); A[n] = { item: /OTHER/.test(t) ? "other" : "same", woman: /WOMAN/.test(t), price: /PRICE/.test(t), person: /PERSON/.test(t) ? "wrong" : "ok" }; n = 0; } }
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(A) }] } }] }));
};
const w = (await import(pathToFileURL(new URL("../dist/_worker.js", import.meta.url).pathname).href)).default, env = { STORE: S, ADMIN_PASSWORD: "lab-pass", GEMINI_API_KEY: "test", AI: { run: async () => ({}) }, ASSETS: { fetch: async () => new Response("", { status: 404 }) } };
const api = async (path, body) => { const r = await w.fetch(new Request("https://ko-sport.online" + path, { method: "POST", headers: { authorization: "Bearer lab-pass", "content-type": "application/json", "cf-connecting-ip": "9.9.9.9" }, body: JSON.stringify(body) }), env, { waitUntil() {}, passThroughOnException() {} }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
let bad = 0, seq = 0; const ok = (t, c, x) => { if (!c) bad++; console.log(c ? "✅" : "❌", t, c ? "" : JSON.stringify(x)); };
const pic = async (t) => { const k = "pic" + String(++seq).padStart(6, "0"); await S.put("img:" + k, t + "-" + seq); return "/img/" + k; };
const one = async (x = {}) => { mem.clear(); const o = await pic("SUPPLIER PRICE"); await S.put("wholesale:mig533", "1"); await S.put("wholesale:mig527", "1"); await S.put("wholesale:items", [{ id: "wtest01", name: "فستان تجربة", img: o, price: 5, rd: 1, colors: [{ name: "أحمر" }, { name: "أزرق" }], ...x }]); return o; };
const item = async () => (await S.get("wholesale:items", "json"))[0];

for (const [k, re] of [["OTHER", /منتج تاني/], ["WOMAN", /امرأة/], ["PRICE", /سعر المورّد/], ["PERSON", /مو مناسب/]]) {
  const o = await one(); const r = []; for (let i = 0; i < 4; i++) r.push(await api("/api/wholesale/set-ed", { id: "wtest01", img: await pic(k), orig: o }));
  ok(`صورة أساسية ${k}: بتنرفض مع السبب`, r[0].s === 422 && re.test(r[0].j.error) && r[1].s === 422, r[0]);
  ok(`صورة أساسية ${k}: ${k === "WOMAN" ? "ممنوعة دايماً" : "بعد 3 مرات بتنقبل (الفحص هو الغلطان)"}`, k === "WOMAN" ? r[3].s === 422 : r[2].s === 200 && (await item()).ed === 1, r.map((q) => q.s));
}
{ const o = await one(); const a = await api("/api/wholesale/set-ed", { id: "wtest01", img: await pic("GOOD"), orig: o }), x = await item();
  ok("صورة سليمة: بتنحفظ", a.s === 200 && !a.j.bad && x.ed === 1 && x.orig === o, a);
  const g = await pic("GOOD"), b = await api("/api/wholesale/set-ed", { id: "wtest01", extra: true, img2: g, img3: await pic("PERSON"), img4: await pic("PRICE"), colors: { 0: await pic("GOOD"), 1: await pic("OTHER") } }), y = await item();
  ok("صور زيادة: الغلط بينرمى والسليم بينحفظ", b.s === 200 && JSON.stringify(b.j.bad) === '{"img3":"person","img4":"price","c1":"other"}' && y.img2 === g && !y.img3 && !y.img4 && !!y.colors[0].img && !y.colors[1].img, b);
  for (let i = 0; i < 2; i++) await api("/api/wholesale/set-ed", { id: "wtest01", extra: true, img3: await pic("PERSON") });
  ok("صورة زيادة انرفضت 3 مرات: ما بتنعاد", ((await item()).nog || []).join() === "img3", await item());
  const c = await api("/api/wholesale/own", { id: "wtest01", act: "check" }); ok("فحص منتج بلا أي تغيير", c.s === 200 && c.j.ok && JSON.stringify(c.j.bad) === "{}" && c.j.n === 3, c);
  ok("اسم المنتج والقواعد الجديدة بيوصلو للفحص", asked.every((t) => t.includes("فستان تجربة") && /"price" = true only if/.test(t) && /"person" = "wrong" only if/.test(t)), asked[0]);
  down = true; const d = await api("/api/wholesale/set-ed", { id: "wtest01", extra: true, img4: await pic("PRICE") }); ok("الفحص مو متاح (الحد المجاني خلص): الصورة بتنقبل وما بيوقف الشغل", d.s === 200 && !!(await item()).img4, d); }
console.log(bad ? `❌ ${bad} فشلو` : "✅ كل فحوص صور الجملة مرقت"); process.exit(bad ? 1 : 0);
