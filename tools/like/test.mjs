// فحص زر الإعجاب (v882): node build.mjs && node tools/like/test.mjs
// الواحد بينحسب مرة (جهاز أو حساب)، العدد بيطلع مع المنتجات للكل، والمنتج المخفي أو الغلط مرفوض
import { boot } from "../lab-boot.mjs";
globalThis.fetch = async () => new Response("{}", { status: 503 });
const { STORE: S, env, ctx, w, acct, tok } = await boot(); let ok = 0, bad = 0;
const t = (n, c, x) => { c ? ok++ : (bad++, console.log("❌ " + n + (x === undefined ? "" : "  " + JSON.stringify(x)))); };
const C = "0922222222"; await acct(C, "زبون تجربة");
await S.put("products", [{ id: "قفاز-1", name: "قفاز", price: 10, inStock: true, category: "أ" }, { id: "b:2", name: "حبل", price: 5, inStock: true, category: "أ", aliases: ["حبل-قديم"] }, { id: "مخفي", name: "مخفي", price: 5, inStock: true, category: "أ", hidden: true }]);
const like = async (id, on, d, ph) => (await w.fetch(new Request("https://ko-sport.online/api/like", { method: "POST", headers: { "content-type": "application/json", ...(ph ? { authorization: "Bearer " + (await tok(ph)) } : {}) }, body: JSON.stringify({ id, on, d }) }), env, ctx)).status;
const keys = () => [...S.mem.keys()].filter((k) => k.startsWith("lk:")), on = () => keys().filter((k) => S.mem.get(k).metadata.on).length;
t("زائر بيعجبو", (await like("قفاز-1", 1, "devaaaa111")) === 200 && on() === 1, keys()); await like("قفاز-1", 1, "devaaaa111"); t("نفس الجهاز مرتين = مرة", on() === 1, keys());
await like("قفاز-1", 1, "devbbbb222"); t("جهاز تاني", on() === 2); await like("قفاز-1", 0, "devbbbb222"); t("شال الإعجاب", on() === 1);
await like("قفاز-1", 1, "devaaaa111", C); t("سجّل دخول ورجع كبس: ما بينحسب مرتين", on() === 1 && keys().some((k) => /:u/.test(k)), keys().map((k) => [k, S.mem.get(k).metadata]));
await like("b:2", 1, "devaaaa111"); await like("b:2", 1, "devcccc333");
t("منتج مخفي أو غلط مرفوض", (await like("مخفي", 1, "devaaaa111")) === 404 && (await like("ما في", 1, "devaaaa111")) === 404 && (await like("قفاز-1", 1, "")) === 400 && (await like("", 1, "devaaaa111")) === 400);
await S.put("lk:حبل-قديم:ddevzzzz999", "", { metadata: { on: 1, at: 1 } }); // رابط قديم لنفس المنتج
// الجمع مع النبض: بعد 45 ثانية من آخر كبسة
const real = Date.now, T0 = real(); await S.put("hkeep:done", "1"); let j = {};
for (const min of [1, 2.2, 4, 6]) { Date.now = () => T0 + min * 6e4; await S.delete("hb:at"); for (const p of ["/api/products", "/ar", "/api/settings"]) await w.fetch(new Request("https://ko-sport.online" + p, { headers: { accept: "text/html,*/*" } }), env, ctx).then((r) => r.arrayBuffer()); await new Promise((r) => setTimeout(r, 400)); }
j = JSON.parse((S.mem.get("likes") || { value: "{}" }).value); t("المجموع صح", j["قفاز-1"] === 1 && j["b:2"] === 2 && j["حبل-قديم"] === 1, j);
const L = await (await w.fetch(new Request("https://ko-sport.online/api/products?x=9"), env, ctx)).json(), of = (id) => (L.find((p) => p.id === id) || {}).lk;
t("العدد مع المنتجات (ومع القديم)", of("قفاز-1") === 1 && of("b:2") === 3, L.map((p) => [p.id, p.lk]));
t("ولا اسم ولا رقم بيطلع", !/devaaaa|09222/.test(JSON.stringify(L))); Date.now = real;
console.log(bad ? `❌ ${bad} غلط، ${ok} صح` : `✅ ${ok} مرقو`); process.exit(bad ? 1 : 0);
