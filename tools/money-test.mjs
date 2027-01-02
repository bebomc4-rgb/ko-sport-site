// تجربة دفتر المصاريف محلياً (رسالة البوت الموقّعة، والأسئلة، والصفحة): node build.mjs && node tools/money-test.mjs. كل الأرقام من خيالنا
import crypto from "node:crypto"; import { boot } from "./lab-boot.mjs";
const cm = new Map(); globalThis.caches = { default: { async match(k) { const v = cm.get(k.url || k); return v ? new Response(v) : undefined; }, async put(k, r) { cm.set(k.url || k, await r.text()); }, async delete() {} } };
let sell = 140; globalThis.fetch = async (u) => (/sp-today/.test(String(u && u.url || u)) ? new Response(sell ? `<p>مبيع ${sell} ل.س جديدة</p>` : "x") : new Response("{}", { status: 503 }));
const B = await boot(), S = B.STORE, KP = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }); let n = 0, bad = 0; const ok = (t, c, x) => { n++; if (!c) { bad++; console.log("❌", t, JSON.stringify(x === undefined ? null : x).slice(0, 500)); } };
await B.acct("0938986875", "صاحب المتجر"); await B.acct("0922222222", "زبون"); const O = await B.tok("0938986875"), C = await B.tok("0922222222");
const jwk = KP.publicKey.export({ format: "jwk" }), spki = KP.publicKey.export({ format: "der", type: "spki" }).toString("base64");
const of = globalThis.fetch; globalThis.fetch = async (u, o) => (/whoami|pubkey|bot-key|otp/.test(String(u && u.url || u)) ? new Response(JSON.stringify({ key: spki, pub: spki, jwk, botPub: spki, pubkey: spki }), { headers: { "content-type": "application/json" } }) : of(u, o));
const H = (t) => ({ "content-type": "application/json", "cf-connecting-ip": "9.9.9.9", ...(t ? { authorization: "Bearer " + t } : {}) });
const call = async (p, o) => { const r = await B.w.fetch(new Request("https://ko-sport.online" + p, o), B.env, B.ctx); return [r.status, await r.json().catch(() => ({}))]; };
let id = 0; const bot = (text, x = {}) => { const ts = Date.now(), body = JSON.stringify({ phone: "0938986875", text, id: "M" + ++id, at: ts, ...x }), sig = crypto.sign("sha256", Buffer.from(`money|${ts}|${body}`), { key: x.key || KP.privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url"); return call("/api/bot/money", { method: "POST", headers: H(), body: JSON.stringify({ ts, sig, body }) }); };
const api = (a, b, t = O) => call("/api/money/" + a, b ? { method: "POST", headers: H(t), body: JSON.stringify(b) } : { headers: H(t) }), list = async () => (await api("list"))[1].L, u = (L, t = "out") => +L.filter((x) => x.t === t).reduce((a, x) => a + x.u, 0).toFixed(2);
let r = await bot("أمبير المحل 70 ألف"); ok("ليرة قديمة على سعر النشرة بلا زيادة", r[0] === 200 && /70,000 ل\.س = \$5/.test(r[1].say) && /14,000/.test(r[1].say), r);
r = await bot("أمبير البيت 35 الف\nاشتراك كلود 20 دولار\nبعنا 300 دولار"); let L = await list(); ok("تلات شغلات برسالة", L.length === 4 && u(L) === 27.5 && u(L, "in") === 300, L);
r = await bot("غراض للبيت 14 الف", { id: "same" }); await bot("غراض للبيت 14 الف", { id: "same" }); ok("نفس الرسالة مرتين = مرة", u(await list()) === 28.5, await list());
r = await bot("امبير 28 الف"); ok("أمبير بلا مكان: بيسأل", /محل.*بيت/s.test(r[1].say) && (await list()).length === 5, r); r = await bot("محل"); L = await list(); ok("جاوب: محل", L.some((x) => x.c === "أمبير المحل" && x.u === 2) && L.length === 6, r);
r = await bot("خبز 7"); ok("رقم بلا عملة: بيسأل", /دولار/.test(r[1].say), r); r = await bot("ألف"); ok("7 ألف", (await list()).some((x) => x.s === 7000 && x.u === 0.5), r);
r = await bot("امبير 5"); r = await bot("دولار"); ok("سؤالين ورا بعض", /محل/.test(r[1].say), r); r = await bot("للبيت"); ok("والتاني", (await list()).some((x) => x.c === "أمبير البيت" && x.u === 5), r);
r = await bot("مجموع الشهر"); ok("مجموع الشهر", /مجموع المصروف: \*\$36/.test(r[1].say) && /\$300/.test(r[1].say), r);
r = await bot("احذف آخر شي"); ok("حذف الأخير", /انمسح/.test(r[1].say) && u(await list()) === 31, r);
r = await bot("ما بعنا شي"); ok("ما بعنا", (await list()).some((x) => x.t === "no"), r);
for (const t of ["مرحبا", "بدي قفاز 50 دولار", "قديش سعر الحزام", "محل"]) { r = await bot(t); ok("مو إلنا: " + t, r[1].mine === 0, r); }
r = await bot("مجموع الشهر", { old: 1 }); ok("أمر متأخر ما بينفّذ", r[1].mine === 0, r);
r = await bot("نت 5$", { phone: "0922222222" }); ok("رقم تاني ممنوع", r[0] === 401, r); r = await bot("نت 5$", { key: crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey }); ok("توقيع غلط ممنوع", r[0] === 401, r);
for (const [w, t] of [["زائر", ""], ["زبون", C]]) for (const [a, b] of [["list"], ["add", { text: "نت 5$" }], ["del", { i: "x" }]]) { r = await api(a, b, t); ok(`${w} ${a} ممنوع`, r[0] === (t ? 403 : 401) && !r[1].L, r); }
r = await api("add", { text: "نت 5$", op: "a1" }); ok("من الصفحة", r[0] === 200 && r[1].L.some((x) => x.c === "إنترنت"), r); const x = r[1].L.find((y) => y.c === "إنترنت"); r = await api("cat", { i: x.i, c: "اشتراكات" }); ok("تغيير الخانة", r[1].L.find((y) => y.i === x.i).c === "اشتراكات", r); r = await api("del", { i: x.i }); ok("حذف", !r[1].L.some((y) => y.i === x.i), r); r = await api("add", { text: "كيفك" }); ok("ما فهم", r[0] === 400, r);
sell = 0; await S.delete("fx:usd"); r = await bot("خبز 7 الاف"); ok("بلا سعر صرف: ما بيسجّل غلط", r[0] === 503, r); r = await bot("خبز 7 دولار"); ok("والدولار ما بيوقف", r[0] === 200, r);
console.log(bad ? `❌ ${bad} من ${n}` : `✅ دفتر المصاريف: كلشي مرق (${n})`); process.exit(bad ? 1 : 0);
