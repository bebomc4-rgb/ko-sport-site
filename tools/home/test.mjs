// فحص أقسام صاحب المتجر بالرئيسية (v872): node build.mjs && node tools/home/test.mjs
// بيتأكّد: لحسابو بس، المباريات المختارة صح (قريبة، مهمة أول، من كل رياضة، بلا يلي بلّشت أو المخفية)، وإذا وقع قسم الباقي بيطلع
import { boot } from "../lab-boot.mjs";
globalThis.fetch = async () => new Response("{}", { status: 503 });
const { STORE: S, env, ctx, w, acct, tok } = await boot(); let ok = 0, bad = 0;
const t = (n, c, x) => { c ? ok++ : (bad++, console.log("❌ " + n + (x === undefined ? "" : "  " + JSON.stringify(x)))); };
const O = "0938986875", C = "0922222222", W = "0933333333"; await acct(O, "صاحب المتجر"); await acct(C, "زبون تجربة"); await acct(W, "تاجر تجربة"); await S.put("wholesale:phones", [W]);
const now = Date.now(), H = 36e5, F = (id, a, b, h, o = {}) => ({ id, src: "eng.1", sport: "football", league: "الدوري الإنكليزي", org: "الدوري الإنكليزي", a, b, ai: "https://a.test/1.png", bi: "https://a.test/2.png", at: now + h * H, draw: true, res: "", ...o });
await S.put("pred:sync", String(now)); await S.put("pred:cfg", { impAll: true, hideOrgs: ["football|دوري مخفي"] });
await S.put("pred:matches", [F("old", "ليفربول", "آرسنال", -1), F("res", "ليفربول", "تشيلسي", -30, { res: "a" }), F("soon", "فريق صغير", "فريق أصغر", 2), F("big", "ريال مدريد", "برشلونة", 60), F("hid", "ميلان", "نابولي", 5, { org: "دوري مخفي" }), F("il", "مكابي تل أبيب", "ليفربول", 6), F("far", "ليفربول", "تشيلسي", 24 * 40),
  ...Array.from({ length: 9 }, (_, i) => F("n" + i, "نادي " + i, "نادي ب" + i, 10 + i)), { ...F("nba", "بوسطن سلتيكس", "كليفلاند", 20), sport: "basketball", src: "nba", league: "NBA", org: "NBA", draw: false }, { ...F("u1", "A One", "B Two", 70), sport: "ufc", src: "ufc", league: "UFC", org: "UFC", eid: "e", seg: "prelim" }, { ...F("u2", "C Three", "D Four", 74), sport: "ufc", src: "ufc", league: "UFC", org: "UFC", eid: "e", seg: "main", mev: true }]);
await S.put("pred:board", { [O]: { n: "صاحب المتجر", p: 200, w: 1, t: 1, m: {} }, [C]: { n: "زبون تجربة", p: 900, w: 5, t: 9, m: {} } });
await S.put("studies:at", String(now)); await S.put("studies:idx", Array.from({ length: 12 }, (_, i) => ["9" + i, "2026-12-1" + (i % 10), "nutrition"])); for (let i = 0; i < 12; i++) await S.put("study:9" + i, { id: "9" + i, c: "nutrition", d: "2026-12-10", t: "دراسة " + i, s: "ملخّص", k: "خلاصة", pq: { q: "x" }, m: "gemini" });
const get = async (ph) => { const r = await w.fetch(new Request("https://ko-sport.online/api/home/own", { headers: ph ? { authorization: "Bearer " + (await tok(ph)) } : {} }), env, ctx); return [r.status, await r.json().catch(() => ({})), r.headers.get("cache-control")]; };
for (const [n, ph] of [["زائر", ""], ["زبون", C], ["تاجر", W]]) { const [st, j] = await get(ph); t(n + " مرفوض", st === 401 && !j.m && !j.st && !j.me, [st, j]); }
const [st, j, cc] = await get(O), ids = (j.m || []).map((x) => x.id);
t("صاحب المتجر بيفتح", st === 200 && /no-store/.test(cc), [st, cc]); t("بلا يلي بلّشت أو خلصت أو بعيدة", !ids.some((x) => /old|res|far/.test(x)), ids); t("بلا البطولة المخفية ولا فرق إسرائيل", !ids.includes("hid") && !ids.includes("il"), ids);
t("المهمة طالعة ولو أبعد", ids.includes("big"), ids); t("من كل رياضة شي، والنزال الرئيسي أول", ids.includes("nba") && ids.includes("u2"), ids); t("لحد 6 كرة قدم و10 بالمجموع", ids.length <= 10 && j.m.filter((x) => x.sport === "football").length <= 6, ids); t("مرتّبين حسب الوقت", j.m.every((x, i) => !i || x.at >= j.m[i - 1].at));
t("نقاطو وترتيبو", j.me.tot === 200 && j.me.rank === 2 && j.of === 2 && j.top.length === 2 && j.top[0].tot === 900, [j.me, j.top]); t("التصنيف بلا أرقام موبايل", !/09\d{8}/.test(JSON.stringify([j.top, j.me])), j.top);
t("8 دراسات بلا حقول زيادة", j.st.length === 8 && j.sn === 12 && !("pq" in j.st[0]) && !("m" in j.st[0]), j.st[0]); t("الرد صغير", JSON.stringify(j).length < 12000, JSON.stringify(j).length);
await S.put("studies:idx", "خربان"); const [s2, j2] = await get(O); t("إذا وقعت الدراسات، المباريات بتطلع", s2 === 200 && j2.m.length > 5, [s2, j2.m && j2.m.length]);
// (v877) «من الرئيسية يظهرلي كأنو زبون، ومن حسابي متل ما هو»: ?as=t لصاحب المتجر = نفس قائمة التاجر بالحرف، وغيرو ما بيتغيّر عليه شي
for (const k of ["wholesale:mig533", "wholesale:mig527"]) await S.put(k, "1"); await S.put("wholesale:markup", "15"); await S.put("wholesale:phones", [O, W]); await S.put("wholesale:offers", { vip: { pct: 4, phones: ["0955555555"] } });
await S.put("wholesale:items", [{ id: "a", name: "قفاز", price: 10, img: "/img/a", orig: "/img/oa", sup: "مورّد سرّي", ed: 1, edAt: 5 }, { id: "b", name: "بلا سعر", img: "/img/b", ed: 1, edAt: 4 }, { id: "c", name: "من الواتساب", price: 4, img: "/img/c", inbox: 1, wa: 1, edAt: 3 }, { id: "d", name: "عم يتعدّل", price: 4, img: "/img/d", job: 1, edAt: 2 }]);
const ws = async (ph, q = "") => { const r = await w.fetch(new Request("https://ko-sport.online/api/wholesale" + q, { headers: ph ? { authorization: "Bearer " + (await tok(ph)) } : {} }), env, ctx); return { s: r.status, j: await r.json().catch(() => ({})) }; }, js = JSON.stringify;
const o0 = await ws(O), o1 = await ws(O, "?as=t"), w0 = await ws(W), w1 = await ws(W, "?as=t");
t("الجملة من حسابي: كلشي، وسعرو والنسبة", o0.j.own === true && o0.j.items.some((x) => x.inbox) && o0.j.items.some((x) => x.id === "b") && o0.j.items.find((x) => x.id === "a").cost === 10 && o0.j.markup === 15, o0);
t("الجملة من الرئيسية: نفس التاجر بالحرف", o1.j.own === false && o1.j.markup === undefined && o1.j.items.length === 1 && o1.j.items[0].price === 11.5 && js(o1.j.items) === js(w0.j.items), [o1.j, w0.j.items]);
t("الجملة من الرئيسية: بلا سعرو ولا شي من المورّد", !/"cost"|"orig"|"sup"|سرّي/.test(js(o1.j)), o1.j); t("أرقام المميّزين ما بتضيع عندو، وما بتوصل للتاجر", o1.j.offers.vip.phones.length === 1 && !w1.j.offers.vip.phones.length, [o1.j.offers, w1.j.offers]);
t("التاجر ما بيتغيّر عليه شي", js(w0.j) === js(w1.j)); for (const [n, ph] of [["الزائر", ""], ["الزبون", C]]) t(n + ": الجملة مسكّرة", (await ws(ph, "?as=t")).s === 403);
console.log(bad ? `❌ ${bad} وقعو، ${ok} مرقو` : `✅ ${ok} مرقو`); process.exit(bad ? 1 : 0);
