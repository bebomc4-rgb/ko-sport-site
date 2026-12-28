// فحص صورة الأكلة المرسومة (/api/nutri/pic): node build.mjs && node tools/nutri/test.mjs
import { boot } from "../lab-boot.mjs";
globalThis.fetch = async () => new Response("{}", { status: 503 });
const { STORE: S, env, ctx, w, acct, tok } = await boot(); let ok = 0, bad = 0, drawn = 0; const t = (n, c, x) => { c ? ok++ : (bad++, console.log("❌ " + n + (x === undefined ? "" : "  " + JSON.stringify(x)))); };
const O = "0938986875", N = "0933333333"; await acct(O, "صاحب المتجر الكريم"); await acct(N, "زبون عادي تجربة");
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(5000, 7)]), P = []; env.AI = { run: async (m, o) => { drawn++; P.push(m); return { image: jpg.toString("base64") }; } };
const api = async (ph, body, m = "POST") => { const r = await w.fetch(new Request("https://ko-sport.online/api/nutri/pic", { method: m, headers: { "content-type": "application/json", ...(ph ? { authorization: "Bearer " + (await tok(ph)) } : {}) }, body: m === "POST" ? JSON.stringify(body) : undefined }), env, ctx); return [r.status, await r.json().catch(() => ({}))]; };
const img = async (k) => { const r = await w.fetch(new Request("https://ko-sport.online/img/fd-" + k), env, ctx); return [r.status, r.headers.get("content-type"), (await r.arrayBuffer()).byteLength]; };
t("زائر: 401", (await api("", { k: "lupin", n: "ترمس", en: "lupini beans" }))[0] === 401); t("زبون: 403", (await api(N, { k: "lupin", n: "ترمس", en: "lupini beans" }))[0] === 403); t("ما انرسم شي", drawn === 0, drawn);
t("مفتاح غلط: 400", (await api(O, { k: "../x", n: "a", en: "bread" }))[0] === 400 && (await api(O, { k: "lupin", n: "" }))[0] === 400); t("GET ما بيرسم", (await api(O, null, "GET"))[0] === 405);
t("قبل الرسم: 404", (await img("lupin"))[0] === 404); const a = await api(O, { k: "lupin", n: "ترمس", en: "lupini beans" }); t("صاحب المتجر: انرسمت", a[0] === 200 && drawn === 1, a); const i = await img("lupin"); t("الصورة بتنفتح", i[0] === 200 && i[1] === "image/jpeg" && i[2] === jpg.length, i);
await api(O, { k: "lupin", n: "ترمس", en: "lupini beans" }); t("ما بتنرسم مرتين", drawn === 1, drawn); t("بلا اسم إنكليزي وبلا Gemini: 503 وما بيرسم", (await api(O, { k: "cabc12", n: "أكلة جدي" }))[0] === 503 && drawn === 1);
// السيرفر لحالو مع النبض: 3 كل مرة، ولا وحدة مرتين
const AI = await (await w.fetch(new Request("https://ko-sport.online/assets/foods-ai.json"), env, ctx)).json(), keys = Object.keys(AI), cnt = () => [...S.mem.keys()].filter((k) => k.startsWith("img:fd-")).length;
const T0 = Date.now; let sh = 0; const beat = async () => { sh += 100e3; Date.now = () => T0() + sh; const W = []; await w.fetch(new Request("https://ko-sport.online/api/studies/tick"), env, { waitUntil: (p) => W.push(p), passThroughOnException() {} }); await Promise.all(W.map((p) => Promise.resolve(p).catch(() => {}))); };
const c0 = cnt(), d0 = drawn; for (let i = 0; i < 4; i++) await beat(); t("النبض بيرسم 3 كل مرة", cnt() - c0 === 12 && drawn - d0 === 12, [cnt() - c0, drawn - d0, keys.length]);
await S.put("nutri:picn:" + new Date().toISOString().slice(0, 10), "130"); const c1 = cnt(), d1 = drawn; await beat(); t("النبض بيوقف عند حد اليوم", cnt() === c1); t("حد اليوم 130", (await api(O, { k: "peas", n: "بازلا", en: "green peas" }))[0] === 429 && drawn === d1);
console.log(bad ? `❌ ${bad} غلط، ${ok} صح` : `✅ ${ok} مرقو`); process.exit(bad ? 1 : 0);
