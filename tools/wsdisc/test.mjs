// فحص خصومات الجملة (v885): node build.mjs && node tools/wsdisc/test.mjs
// قيمة الطلبية، التاجر الدائم، الأكبر بس، حماية الربح، وولا معلومة عن كلفة صاحب المتجر بتوصل للتاجر
import { boot } from "../lab-boot.mjs";
globalThis.fetch = async () => new Response("{}", { status: 503 });
const { STORE: S, env, ctx, w, acct, tok } = await boot(); let ok = 0, bad = 0;
const t = (n, c, x) => { c ? ok++ : (bad++, console.log("❌ " + n + (x === undefined ? "" : "  " + JSON.stringify(x)))); };
const O = "0938986875", N = "0933333333", D = "0944444444"; await acct(O, "صاحب المتجر الكريم"); await acct(N, "تاجر جديد تجربة"); await acct(D, "تاجر دائم تجربة");
await S.put("wholesale:phones", [O, N, D]); await S.put("wholesale:markup", "15");
await S.put("wholesale:items", [{ id: "wfor", name: "منتج أول", price: 10, img: "/img/a", ed: 1 }, { id: "wloc", name: "منتج تاني", price: 5, img: "/img/b", ed: 1 }, { id: "wcheap", name: "منتج رخيص", price: 2, img: "/img/c", ed: 1 }, { id: "wsz", name: "قياسات", price: 4, sizes: ["S", "L"], vars: [{ s: "S", price: 4 }, { s: "L", price: 6 }], img: "/img/d", ed: 1 }]);
await S.put("gds:cfg", { g: [{ k: "a", n: "مورّد", s: [{ k: "a", n: "قسم1" }, { k: "b", n: "قسم2" }] }], wa: "" }); await S.put("gds:map", { "w:wfor": ["a", 1, "b"], "w:wloc": ["a", 1, "a"], "w:wcheap": ["a", 1, "a"], "w:wsz": ["a", 1, "b"] });
const api = async (ph, path, body) => { const r = await w.fetch(new Request("https://ko-sport.online" + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", authorization: "Bearer " + (await tok(ph)) }, body: body && JSON.stringify(body) }), env, ctx); return [r.status, await r.json().catch(() => ({}))]; };
// قبل أول حفظ من الشباك (أو سجل قديم بلا order): أرقام WS_OFF1
await S.put("wholesale:offers", { tier: { min: 24, pct: 2 }, loyal: { days: 30, pct: 2 } });
let [s1, j1] = await api(N, "/api/wholesale"); const cp = (j) => Object.fromEntries(j.items.map((x) => [x.id, x.cap]));
t("بلا حفظ: 10/15/18 والدائم 15% وأقل طلبية 225$", j1.offers.min === 225 && j1.offers.order.map((x) => x.from + ":" + x.pct).join() === "490:10,990:15,1970:18" && j1.offers.loyal.pct === 15 && j1.offers.tier.pct === 0 && j1.offers.mix === "max" && !("floor" in j1.offers) && !("real" in j1.offers) && !("g0" in j1.offers), j1.offers);
t("بلا حفظ: القسم المحمي بيوقف عند السعر المكتوب بس", cp(j1).wloc === 13 && cp(j1).wcheap === 13 && cp(j1).wfor === undefined && cp(j1).wsz === undefined, cp(j1));
await api(O, "/api/wholesale/own", { act: "offers", tier: { min: 24, pct: 2 }, loyal: { days: 30, pct: 2 } }); [s1, j1] = await api(N, "/api/wholesale"); t("حفظ من صفحة قديمة ما بيلغي الأرقام", j1.offers.order.length === 3 && j1.offers.loyal.pct === 15, j1.offers);
// (v891) حفظ قديم فيه الأرقام القديمة: بتمشي الجديدة، وحماية الربح يلي حطها بتضل. وصفحة قديمة مفتوحة ما بترجّع الأرقام القديمة
const OLD = [{ from: 500, pct: 10 }, { from: 1000, pct: 15 }, { from: 2000, pct: 18 }], F = (j) => j.offers.order.map((x) => x.from).join() + "|" + j.offers.loyal.pct + "|" + j.offers.min;
await S.put("wholesale:offers", { loyal: { days: 45, pct: 2 }, order: OLD, mix: "max", floor: 3, real: { "a/b": { p: 9, u: 0 } }, min: 0 }); [s1, j1] = await api(O, "/api/wholesale"); t("حفظ قديم: الأرقام الجديدة، والحماية والأيام متل ما هنّي", F(j1) === "490,990,1970|15|225" && j1.offers.floor === 3 && j1.offers.real["a/b"].p === 9 && j1.offers.loyal.days === 45, j1.offers);
await api(O, "/api/wholesale/own", { act: "offers", loyal: { days: 30, pct: 2 }, order: OLD, mix: "max", floor: 1, min: 0 }); [s1, j1] = await api(O, "/api/wholesale"); t("شباك صفحة قديمة: الحماية بتنحفظ والدرجات بتضل الجديدة", F(j1) === "490,990,1970|15|225" && j1.offers.floor === 1, j1.offers);
await api(O, "/api/wholesale/own", { act: "offers", ov: 2, loyal: { days: 30, pct: 15 }, order: [{ from: 300, pct: 7 }], mix: "max", floor: 1, min: 100 }); [s1, j1] = await api(O, "/api/wholesale"); t("الشباك الجديد: بينحفظ متل ما كتب", F(j1) === "300|15|100", j1.offers);
await api(O, "/api/wholesale/own", { act: "offers", loyal: { days: 30, pct: 2 }, order: OLD, mix: "max", floor: 2, min: 0 }); [s1, j1] = await api(O, "/api/wholesale"); t("وبعدو صفحة قديمة: ما بتخرّبهن", F(j1) === "300|15|100" && j1.offers.floor === 2, j1.offers);
// عروض صاحب المتجر (أرقام تجربة)
let [s0, j0] = await api(O, "/api/wholesale/own", { act: "offers", ov: 2, tier: { min: 24, pct: 2 }, loyal: { days: 30, pct: 15 }, order: [{ from: 2000, pct: 18 }, { from: 500, pct: 10 }, { from: 1000, pct: 15 }, { from: 0, pct: 5 }], mix: "max", floor: 0, real: { "a/b": { p: 9, u: 0 }, "a/a": { p: 0, u: 0.25 }, "x y": { p: 5 } }, min: 0, vip: { pct: 0, phones: "" } });
t("انحفظت العروض ومرتّبة", s0 === 200 && j0.offers.order.map((x) => x.from + ":" + x.pct).join() === "500:10,1000:15,2000:18" && j0.offers.real["a/b"].p === 9 && j0.offers.real["a/a"].u === 0.25 && !j0.offers.g0 && !j0.offers.real["x y"], j0);
[s0, j0] = await api(N, "/api/wholesale/own", { act: "offers", tier: {}, loyal: {} }); t("التاجر ما بيقدر يغيّر العروض", s0 === 403, s0);
[s0, j0] = await api(N, "/api/wholesale"); const J = JSON.stringify(j0), by = (id) => j0.items.find((x) => x.id === id);
t("التاجر: ولا كلفة ولا أقسام ولا حماية", !/"cost"|"floor"|"real"|"g0"|"secs"|"markup"|مورّد|قسم1/.test(J), J.slice(0, 400)); t("التاجر بيشوف درجات الطلبية", j0.offers.order.length === 3 && j0.offers.mix === "max", j0.offers);
t("الحد بس وين لازم", by("wfor").cap === undefined && by("wcheap").cap === undefined && by("wloc").cap === 17, j0.items.map((x) => [x.id, x.price, x.cap])); // 1 − 4.75/5.75 = 17.4%
[s0, j0] = await api(O, "/api/wholesale"); t("صاحب المتجر بيشوف الأقسام والحماية", j0.secs && j0.secs.length === 2 && j0.offers.floor === 0, j0.secs); [s0, j0] = await api(O, "/api/wholesale?as=t"); t("ومن الرئيسية متل التاجر", !j0.secs && !j0.markup, Object.keys(j0));
// الطلبات (dry = حساب بلا حفظ)
const cars = (((await (await w.fetch(new Request("https://ko-sport.online/api/settings"), env, ctx)).json()).shipping || {}).carriers || []).filter((c) => c.on !== false && c.enabled !== false && c.type === "branch"); let SH = null;
for (const c of cars) for (const g of c.govs || []) if (!SH && (g.branches || []).length) SH = { carrier: c.id, branch: g.branches[0].name, gov: g.name };
const order = async (ph, items) => { const b = { items: items.map(([id, qty, s]) => ({ id: "ws:" + id, qty, ...(s ? { s } : {}) })), customer: { name: "تاجر تجربة كامل", phone: ph, governorate: SH.gov, address: "شارع الثورة بناية 5" }, carrier: SH.carrier, branch: SH.branch }; return api(ph, "/api/orders", b); };
const O1 = async (ph, items) => { if (ph === N) await S.put("wsl:" + N, { ts: 0, key: "" }); const [q, j] = await order(ph, items); const o = j.order || j; return { q, sub: o.subtotal, it: (o.items || []).map((x) => [x.price, x.off || 0, x.opt]), er: j.error, js: JSON.stringify(o) }; };
let r = await O1(N, [["wfor", 10]]); t("115$ بلا خصم", r.sub === 115 && !r.it[0][1], r); r = await O1(N, [["wcheap", 100]]); t("(v888) 100 قطعة من نفس المنتج، 230$: ولا خصم كمية", r.sub === 230 && !r.it[0][1] && !/كمية/.test(r.js), r);
r = await O1(N, [["wfor", 20], ["wsz", 20, "L"], ["wfor", 23]]); // 43×11.5 + 20×6.9 = 632.5
t("632.5$ ← 10%", r.it.every((x) => x[1] === 10) && r.it[0][0] === 10.35 && /طلبية 10%/.test(r.it[0][2]), r);
r = await O1(N, [["wfor", 23], ["wsz", 23, "S"], ["wfor", 22], ["wfor", 21]]); t("851$ بتلات سطور ← 10% (كل سطر تحت 24 قطعة)", r.it.every((x) => x[1] === 10), r);
r = await O1(N, [["wfor", 90]]); t("90 قطعة = 1035$ ← 15% بس", r.it[0][1] === 15 && r.it[0][0] === 9.78, r);
r = await O1(N, [["wfor", 180]]); t("2070$ ← 18% بس", r.it[0][1] === 18 && r.it[0][0] === 9.43, r);
await S.put("wsl:" + D, { ts: Date.now() - 5 * 864e5, key: "order:x" }); await S.put("order:x", { status: "delivered", createdAt: new Date().toISOString(), items: [{ ws: 1 }] });
r = await O1(D, [["wfor", 5]]); t("الدائم 15% على أي طلبية", r.it[0][1] === 15 && /تاجر دائم 15%/.test(r.it[0][2]), r);
r = await O1(D, [["wfor", 23], ["wsz", 23, "L"], ["wfor", 22]]); t("الدائم مع 10% طلبية: بياخد الأكبر 15% بس", r.it.every((x) => x[1] === 15), r);
r = await O1(D, [["wfor", 180]]); t("الدائم فوق 2000$ ← 18%", r.it[0][1] === 18 && /طلبية 18%/.test(r.it[0][2]) && !/دائم/.test(r.it[0][2]), r);
r = await O1(D, [["wloc", 300], ["wfor", 80]]); t("المنتج بيوقف عند حدّو (ما بينباع بخسارة)", r.it[0][1] === 17 && r.it[0][0] === 4.77 && r.it[0][0] >= 4.75 && /أكبر خصم/.test(r.it[0][2]) && r.it[1][1] === 18, r);
t("ولا كلفة بجواب الطلب", !/"cost"|"cap"/.test(r.js), r.js.slice(0, 300));
// «بيجتمعو»
await api(O, "/api/wholesale/own", { act: "offers", ov: 2, min: 0, tier: { min: 24, pct: 0 }, loyal: { days: 30, pct: 5 }, order: [{ from: 500, pct: 5 }], mix: "sum", floor: null });
r = await O1(D, [["wfor", 50]]); t("بيجتمعو: 5 + 5", r.it[0][1] === 10, r); [s0, j0] = await api(N, "/api/wholesale"); t("الحماية مطفية: ما في حد، وكلفتو ضلت محفوظة", j0.items.every((x) => x.cap === undefined) && JSON.parse(S.mem.get("wholesale:offers").value).real["a/b"].p === 9);
// صفحة قديمة مفتوحة (بلا order) ما بتمسح الدرجات
await api(O, "/api/wholesale/own", { act: "offers", tier: { min: 24, pct: 2 }, loyal: { days: 30, pct: 5 } }); t("حفظ من صفحة قديمة ما بيمسح الدرجات", JSON.parse(S.mem.get("wholesale:offers").value).order.length === 1);
// (v891) الأرقام الجديدة بالطلب: أقل طلبية 225$ بعد الخصم، و490 / 990 / 1970. كل طلب من حساب جديد (في حد لعدد الطلبات من نفس الحساب)
await S.put("wholesale:offers", { loyal: { days: 30, pct: 15 }, order: OLD, min: 0, real: { "a/b": { p: 20, u: 0 }, "a/a": { u: 1 } } }); let ac = 0;
const NW = async (items, old) => { const ph = "09555000" + String(10 + ac++); await acct(ph, "تاجر تجربة كامل"); await S.put("wholesale:phones", [O, N, D, ph]); if (old) { await S.put("wsl:" + ph, { ts: Date.now() - 5 * 864e5, key: "order:x" }); } return O1(ph, items); };
r = await NW([["wfor", 19]]); t("218.5$: ما بينبعت، وبيقلّو قديش ضايل", r.q === 400 && /أقل طلبية جملة 225\$، ضايلك 6\.5\$/.test(r.er || ""), r); r = await NW([["wfor", 20]]); t("230$: بينبعت بلا خصم", r.q < 300 && r.sub === 230 && !r.it[0][1], r);
for (const [q, pct] of [[42, 0], [43, 10], [86, 10], [87, 15], [171, 15], [172, 18]]) { r = await NW([["wfor", q]]); t(`${q * 11.5}$ ← ${pct}%`, r.q < 300 && r.it[0][1] === pct, r); }
r = await NW([["wfor", 23]], 1); t("الدائم 264.5$ بعد الخصم 224.94$: تحت الـ225", r.q === 400 && /ضايلك 0\.06\$/.test(r.er || ""), r); r = await NW([["wfor", 24]], 1); t("الدائم 276$ ← 15% = 234.72$: بينبعت", r.q < 300 && r.it[0][1] === 15 && r.sub === 234.72, r); r = await NW([["wfor", 172]], 1); t("الدائم فوق 1970 ← 18%", r.it[0] && r.it[0][1] === 18, r);
console.log(bad ? `❌ ${bad} غلط، ${ok} صح` : `✅ ${ok} مرقو`); process.exit(bad ? 1 : 0);
