// فحص أرقام موديلات KO: node build.mjs && node tools/kom/test.mjs
// الرقم ثابت وما بينعاد، والأساسي ما بيوصل لتاجر ولا بالطلب ولا بالرسايل، وصاحب المتجر بيشوف التنين
import { boot } from "../lab-boot.mjs";
globalThis.fetch = async () => new Response("{}", { status: 503 });
const { STORE: S, env, ctx, w, acct, tok } = await boot(); let ok = 0, bad = 0;
const t = (n, c, x) => { c ? ok++ : (bad++, console.log("❌ " + n + (x === undefined ? "" : "  " + JSON.stringify(x).slice(0, 600)))); };
const O = "0938986875", N = "0933333333", E = "0955555555"; await acct(O, "صاحب المتجر الكريم"); await acct(N, "تاجر جديد تجربة"); await acct(E, "موظف الفرع تجربة");
await S.put("wholesale:phones", [O, N]); await S.put("wholesale:offers", { v: 2, loyal: { days: 30, pct: 15 }, order: [], min: 0 }); // طلبات هالفحص صغيرة: بلا أقل طلبية (إلها فحصها بـ wsdisc)
 await S.put("brcfg:staff", { [E]: { b: "q", n: "موظف" } });
const I = [{ id: "wmj1aaaaaa1", name: "منتج أول", model: "ZX-77", price: 10, img: "/img/a", ed: 1 }, { id: "wmj1aaaaaa0", name: "منتج أقدم", model: "QQ 15", price: 5, img: "/img/b", ed: 1, colors: [{ name: "أحمر", model: "QQ 15R" }] },
  { id: "wmj1aaaaaa2", name: "قياسات", model: "SZ1", price: 4, sizes: ["S", "L"], vars: [{ s: "S", price: 4, model: "SZ1S" }, { s: "L", price: 6, model: "SZ1L" }], img: "/img/d", ed: 1 }, { id: "wmj1aaaaaa3", name: "من الواتساب", model: "WA9", price: 7, img: "/img/e", inbox: 1, wa: 1 }, { id: "wmj1aaaaaa4", name: "بلا رقم", price: 3, img: "/img/f", ed: 1 },
  { id: "wmj1aaaaaa5", name: "قفاز (wa-9k) جلد 1200 غرام", model: "WA-9K", price: 7, img: "/img/g", ed: 1 }, { id: "wmj1aaaaaa6", name: "دمبل 1200 غرام", model: "1200", price: 7, img: "/img/h", ed: 1 }];
await S.put("wholesale:items", I);
const api = async (ph, path, body, m) => { const r = await w.fetch(new Request("https://ko-sport.online" + path, { method: m || (body ? "POST" : "GET"), headers: { "content-type": "application/json", ...(ph ? { authorization: "Bearer " + (await tok(ph)) } : {}) }, body: body && JSON.stringify(body) }), env, ctx); return [r.status, await r.json().catch(() => ({}))]; };
const RAW = /ZX-?77|QQ ?15|SZ1|WA9|WA-9K/i, by = (j, id) => j.items.find((x) => x.id === id);
let [st, j] = await api(N, "/api/wholesale"); t("التاجر: رقم KO لكل منتج، والأقدم أول", by(j, "wmj1aaaaaa0").model === "KO-2001" && by(j, "wmj1aaaaaa1").model === "KO-2002" && by(j, "wmj1aaaaaa2").model === "KO-2003" && by(j, "wmj1aaaaaa4").model === "KO-2004", j.items && j.items.map((x) => [x.id, x.model]));
t("التاجر: ولا رقم أساسي بكل الجواب", !RAW.test(JSON.stringify(j)), JSON.stringify(j).match(RAW));
t("الأساسي جوّا الاسم بينشال، والوزن بالاسم ما بينلمس", by(j, "wmj1aaaaaa5").name === "قفاز جلد 1200 غرام" && by(j, "wmj1aaaaaa6").name === "دمبل 1200 غرام", [by(j, "wmj1aaaaaa5").name, by(j, "wmj1aaaaaa6").name]);
[st, j] = await api(O, "/api/wholesale"); t("صاحب المتجر: الاسم متل ما هوي", by(j, "wmj1aaaaaa5").name === "قفاز (wa-9k) جلد 1200 غرام"); t("صاحب المتجر: التنين", by(j, "wmj1aaaaaa1").km === "KO-2002" && by(j, "wmj1aaaaaa1").model === "ZX-77"); t("صندوق الواتساب: لسا بلا رقم", !(by(j, "wmj1aaaaaa3") || {}).km); [st, j] = await api(O, "/api/wholesale?as=t"); t("ومن الرئيسية متل التاجر", !RAW.test(JSON.stringify(j)) && by(j, "wmj1aaaaaa1").model === "KO-2002");
// الطلب
const cars = (((await (await w.fetch(new Request("https://ko-sport.online/api/settings"), env, ctx)).json()).shipping || {}).carriers || []).filter((c) => c.on !== false && c.enabled !== false && c.type === "branch"); let SH = null;
for (const c of cars) for (const g of c.govs || []) if (!SH && (g.branches || []).length) SH = { carrier: c.id, branch: g.branches[0].name, gov: g.name };
const sent = []; globalThis.fetch = async (u, o) => { sent.push(String((o && o.body) || "")); return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } })); }; env.TELEGRAM_BOT_TOKEN = "1:x"; env.TELEGRAM_CHAT_ID = "1"; const W = [], cx = { waitUntil: (p) => W.push(p), passThroughOnException() {} };
{ const r = await w.fetch(new Request("https://ko-sport.online/api/orders", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + (await tok(N)) }, body: JSON.stringify({ items: [{ id: "ws:wmj1aaaaaa1", qty: 2 }, { id: "ws:wmj1aaaaaa2", qty: 1, s: "L" }], customer: { name: "تاجر تجربة كامل", phone: N, governorate: SH.gov, address: "شارع الثورة بناية 5" }, carrier: SH.carrier, branch: SH.branch }) }), env, cx); j = await r.json(); st = r.status; }
await Promise.all(W.map((p) => Promise.resolve(p).catch(() => {}))); const o = j.order || {}; t("الطلب فيه رقم KO بس", st === 201 && /#KO-2002$/.test(o.items[0].name) && /#KO-2003$/.test(o.items[1].name) && !RAW.test(JSON.stringify(o)), [st, j.error, o.items]);

t("ولا رسالة لصاحب المتجر أو التاجر فيها الأساسي بلا رقم KO جنبو", sent.every((x) => !RAW.test(x) || /KO-\d/.test(x)), sent.filter((x) => RAW.test(x)).map((x) => x.slice(0, 200)));
{ const pg = async (ph) => (await api(ph, "/api/order-items?id=" + o.id))[1]; let q = await pg(O); t("صفحة الطلب لصاحب المتجر: الأساسي جنب كل سطر، والقياس برقمو", q.items && q.items[0].om === "ZX-77" && q.items[1].om === "SZ1L", q); q = await pg(N); t("ونفس الصفحة للتاجر بلا الأساسي", q.items && !RAW.test(JSON.stringify(q)), q); q = await pg(""); t("وللزائر كمان", q.items && !RAW.test(JSON.stringify(q)), q); }
{ const r = await w.fetch(new Request("https://ko-sport.online/api/orders", { headers: { authorization: "Bearer " + (await tok(N)) } }), env, ctx); t("التاجر ما بيفتح قائمة الطلبات", r.status === 401 || r.status === 403, r.status); }
{ const r = await w.fetch(new Request("https://ko-sport.online/api/orders", { headers: { "x-admin-key": env.ADMIN_PASSWORD, authorization: "Bearer " + env.ADMIN_PASSWORD } }), env, ctx), q = await r.json().catch(() => ({})); t("لوحة صاحب المتجر: الأساسي جنب السطر", r.status !== 200 || (q.orders && q.orders[0].items[0].om === "ZX-77" && q.orders[0].items[1].om === "SZ1L"), [r.status, q.orders && q.orders[0].items]); }
// ثبات الرقم: حذف، إضافة، تغيير الأساسي
const now0 = Date.now; let sh = 0; const beat = async () => { sh += 100e3; Date.now = () => now0() + sh; const Z = []; await w.fetch(new Request("https://ko-sport.online/api/studies/tick"), env, { waitUntil: (p) => Z.push(p), passThroughOnException() {} }); await Promise.all(Z.map((p) => Promise.resolve(p).catch(() => {}))); };
await S.put("wholesale:items", [{ id: "wmj1bbbbbb1", name: "جديد", model: "NEW1", price: 9, img: "/img/n", ed: 1 }, { ...I[0], model: "ZX-78" }, I[2]]); await beat(); const K = await S.get("wholesale:kom", "json");
t("المحذوف محفوظ، والجديد رقم جديد، والقديم ثابت", K.n === 2007 && K.i.wmj1bbbbbb1[0] === 2007 && K.i.wmj1aaaaaa0[0] === 2001 && K.i.wmj1aaaaaa1[0] === 2002 && K.i.wmj1aaaaaa1[1] === "ZX-78", K);
await S.delete("wholesale:kom"); await beat(); t("القائمة ما انقرت: ما بيبلّش من أول وجديد", (await S.get("wholesale:kom", "json")) === null); await S.put("wholesale:kom", K);
// الكاشير
[st, j] = await api(O, "/api/branch/state?b=q"); t("الكاشير لصاحب المتجر: الاسم برقم KO، والأساسي بالربط", j.items.some((x) => /#KO-2002$/.test(x[1])) && !j.items.some((x) => RAW.test(x[1])) && j.om["ws:wmj1aaaaaa1"][0] === 2002, [st, j.error, j.om]);
[st, j] = await api(E, "/api/branch/state?b=q"); t("الموظف: الاسم برقم KO بس", st === 200 && !j.items.some((x) => RAW.test(x[1])), [st, j.error]);
[st, j] = await api(O, "/api/goods/state"); t("فرز البضاعة: التنين", j.items.some((x) => x[5] === "KO-2002 · ZX-78"), j.items && j.items.map((x) => x[5]));
console.log(bad ? `❌ ${bad} غلط، ${ok} صح` : `✅ ${ok} مرقو`); process.exit(bad ? 1 : 0);
