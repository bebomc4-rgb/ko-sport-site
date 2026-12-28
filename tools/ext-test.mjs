// فحص إضافة Gemini (extension/bg.js) بلا متصفح: متصفح وموقع وGemini وهميين، والوقت أسرع 100 مرة.
// بيتأكد إنو ولا صورة منتج بتروح لمنتج تاني، وولا منتج بينعمل مرتين، وولا صورة مورّد بتنحفظ كصورة معدّلة.
// التشغيل قبل أي رفع للإضافة: node tools/ext-test.mjs   (حوالي دقيقتين) — إذا طلع «❌» ممنوع تنكتب عالكمبيوتر
import vm from "node:vm";
import fs from "node:fs";
const DIR = process.argv[2] || new URL("../extension/", import.meta.url).pathname;
const CODE = fs.readFileSync(DIR + "/bg.js", "utf8"), PROMPTS = fs.readFileSync(DIR + "/prompts.txt"), K = 100;
const T0 = Date.now(), now = () => T0 + (Date.now() - T0) * K;
class FDate extends Date { constructor(...a) { a.length ? super(...a) : super(now()); } static now() { return now(); } }
const enc = (l) => "data:image/jpeg;base64," + Buffer.from(l).toString("base64");
const rnd = () => Math.random().toString(36).slice(2, 10), real = (ms) => new Promise((r) => setTimeout(r, ms));
const sig = (t) => { t = String(t || "").replace(/\s+/g, ""); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return t ? t.length + "." + h.toString(36) : ""; };
const kindOf = (t) => (/photo-like shot/.test(t) ? "img2" : /ultra-high-resolution/.test(t) ? "img4" : /lifestyle sports/.test(t) ? "img3" : /another side/.test(t) ? "side" : /ONLY the c(\d)/.test(t) ? "c" + t.match(/ONLY the c(\d)/)[1] : "img");
const LIM = "سأتمكن من إنشاء المزيد من الصور بمجرد إعادة ضبط الحد المسموح به لك.";

function world({ n = 6, draft = false, colors = 0, limit = {}, sides = false, slow = 0, wrong = () => false, accounts = 2, fresh = false, out = [], newui = [], stuck = [], deny = [], noPeek = false, others = [], studies = 0 } = {}) {
  out = new Set(out); newui = new Set(newui); stuck = new Set(stuck); deny = new Set(deny); const notes = [], live = { others }; let maxW = 0, stN = 0, stOk = 0; // out = حسابات طالعة من تسجيل الدخول، others = بروفايلات تانية شغّالة
  const store = { local: { on: true, ek: "k", ekSite: "https://ko-sport.online", par: 2, doHard: true, ...(fresh ? {} : { acctAt: now(), accts: Array.from({ length: accounts }, (_, u) => ({ u, email: `u${u}@g.com`, on: true })) }) }, session: {} }; // fresh = الإضافة نازلة من أول وجديد: ما بتعرف ولا حساب
  const items = Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "P" + i, img: "/img/SRC-p" + i, rd: 1, colors: Array.from({ length: colors }, (_, c) => ({ name: "c" + c, hex: "#111111" })), ...(sides && i === 0 ? { sides: ["/img/SRC-p0"] } : {}) }));
  const site = { items, claims: {}, up: {}, rejected: 0 }, tabs = new Map(), convs = new Map(), cnt = {}, used = {}; let tid = 1, gens = 0, hang = false, limited = 0;
  const L = { msg: [], alarm: [], startup: [], installed: [] };
  const newDoc = (t, url) => { const U = new URL(url), u = +((U.pathname.match(/^\/u\/(\d+)\//) || [])[1] || 0), c = (U.pathname.match(/\/app\/(\w+)/) || [])[1];
    Object.assign(t, { url, u, kj: U.searchParams.get("kj") || "", path: U.pathname, doc: rnd(), ready: false, previews: draft && !t.drafted ? [["old.jpg", "SRC-ghost"], ["old2.jpg", "logo"]] : [], typed: draft && !t.drafted ? "مسودة" : "", conv: c ? convs.get(c) : null, editing: false, rid: 0, shown: null }); if (draft) t.drafted = true;
    if (t.conv) { t.rid = 1; if (t.conv.resp) t.conv.resp.pend = false; }
    if (out.has(u) || u >= accounts) { if (out.has(u)) { t.url = "https://accounts.google.com/v3/signin/identifier?continue=x"; return; } } // Google بيحوّل على صفحة الدخول: ما في سكربت هونيك
    const d = t.doc; setTimeout(() => { if (t.doc === d) { t.ready = true; L.msg.forEach((f) => f({ t: "gready", doc: d, kj: t.kj, path: t.path, email: `u${u}@g.com` }, { tab: { id: t.id } }, () => {})); } }, 15); };
  const gen = (t, text) => { let c = t.conv; if (!c) { c = t.conv = { id: rnd() + "00", src: ((t.files[0] || "STUDY").match(/SRC-[^|]+/) || [t.files[0]])[0], from: (t.files[0] || "").startsWith("GEN|") ? "clean" : "raw", u: t.u }; convs.set(c.id, c); used[c.src] = (used[c.src] || 0) + 1; } t.path = `/u/${t.u}/app/${c.id}`; t.rid = (t.rid || 0) + 1;
    const me = (c.resp = { busy: true, text: "", img: null, pend: false }); c.text = text; c.queries = 1; cnt[c.u] = (cnt[c.u] || 0) + 1; const over = limit[c.u] != null && cnt[c.u] > limit[c.u], k = kindOf(text);
    setTimeout(() => { me.busy = false; if (over) { limited++; me.text = LIM; return; } if (deny.has(c.u)) { me.text = "I can't generate images for you right now, sorry about that."; return; } gens++; me.img = `GEN|${wrong(c.src, k) ? "SRC-pX" : c.src}|${k}|${gens}|${c.from}`; if (slow && gens % slow === 0) me.pend = true; }, 150 + Math.random() * 150); };
  const onMsg = async (id, m) => {
    const t = tabs.get(id); if (!t) throw new Error("No tab with id: " + id); if (!t.ready) throw new Error("Receiving end does not exist");
    if (hang) await new Promise(() => {});
    if (m.t === "hello") return { ok: true, doc: t.doc, kj: t.kj, path: t.path };
    if (m.doc && m.doc !== t.doc) return { ok: false, moved: true };
    const R = t.conv && t.conv.resp;
    if (m.t === "acct") return { ok: true, here: m.u < accounts && !out.has(m.u), email: m.u < accounts && !out.has(m.u) ? `u${m.u}@g.com` : "" };
    if (m.t === "why") return { ok: true, L: ["visible raf60", "صفحة: Something went wrong (1060)"] };
    if (m.t === "usage") return { ok: true, pct: limit[t.u] != null && cnt[t.u] > limit[t.u] ? 92 : 10, wpct: 5, at: now() + 3 * 3600e3 };
    if (m.t === "state") return { doc: t.doc, path: t.path, alt: newui.has(t.u), conv: t.conv ? t.conv.id : "", editor: !newui.has(t.u) && !stuck.has(t.u), typed: t.typed.length, previews: t.previews.length, names: t.previews.map((p) => p[0]), uploading: false, send: (t.previews.length > 0 || studies > 0) && !!t.typed, queries: t.conv ? 1 : 0, q: t.conv && !t.editing ? sig(t.conv.text) : "", rid: R ? t.rid : 0, busy: !!(R && R.busy), img: !!(R && R.img && !R.pend), src: R && R.img && !R.pend ? "blob:" + R.img + t.doc : "", pend: !!(R && R.img && R.pend), text: (R && R.text) || "", limAns: !!(R && !R.busy && R.text === LIM), editing: t.editing, editSubmit: t.editing && !!t.typed, awake: true, limit: "" };
    if (m.t === "clear") { t.previews = []; t.typed = ""; return { ok: true }; }
    if (m.t === "type" || m.t === "editType") { t.typed = m.text; return { ok: true, n: m.text.replace(/\s+/g, "").length }; }
    if (m.t === "send") { t.files = t.previews.map((p) => p[1]); t.previews = []; const x = t.typed; t.typed = ""; gen(t, x); return { ok: true }; }
    if (m.t === "editOpen") { t.editing = !!R; t.typed = ""; return { ok: true }; }
    if (m.t === "editSubmit") { t.editing = false; const x = t.typed; t.typed = ""; gen(t, x); return { ok: true }; }
    if (m.t === "grab") return R && R.img && !R.pend && (!m.rid || m.rid === t.rid) ? { ok: true, dataUrl: enc(R.img) } : { ok: false };
    return { ok: false };
  };
  const area = (o) => ({ get: async (k) => { const out = {}; for (const x of [].concat(k)) if (o[x] !== undefined) out[x] = structuredClone(o[x]); return out; }, set: async (v) => { Object.assign(o, structuredClone(v)); }, remove: async (k) => { for (const x of [].concat(k)) delete o[x]; } });
  const ev = (a) => ({ addListener: (f) => a.push(f) });
  const chrome = {
    storage: { local: area(store.local), session: area(store.session) },
    runtime: { onMessage: ev(L.msg), onStartup: ev(L.startup), onInstalled: ev(L.installed), getManifest: () => ({ version: "t" }), getURL: (p) => "ext://" + p, reload() {} },
    alarms: { create() {}, clear() {}, onAlarm: ev(L.alarm) }, system: { display: { getInfo: async () => [] } },
    tabs: { get: async (id) => { const t = tabs.get(id); if (!t) throw new Error("No tab with id"); return { id, windowId: id, url: t.url, status: "complete" }; }, update: async (id, o) => { const t = tabs.get(id); if (!t) throw new Error("No tab with id"); if (o.url) newDoc(t, o.url); return t; }, query: async () => [], reload: async () => {}, sendMessage: onMsg },
    windows: { create: async (o) => { const t = { id: tid++ }; tabs.set(t.id, t); maxW = Math.max(maxW, tabs.size); newDoc(t, o.url); return { id: t.id, tabs: [{ id: t.id }] }; }, update: async () => {}, remove: async (id) => { tabs.delete(id); }, getAll: async () => [] },
    scripting: { executeScript: async ({ target, args }) => { const t = tabs.get(target.tabId); if (!t || !t.ready) return [{ result: "no-editor" }]; args[0].forEach((d, i) => t.previews.push([`${args[1]}-${i ? "logo" : "product"}.jpg`, Buffer.from(d.split(",")[1], "base64").toString()])); return [{ result: "taken" }]; } },
  };
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  // الموقع: نفس قواعد /api/wholesale/claim و set-ed بـ src/_worker.js (الحجز، وفحص الصورة، ومنع صورة المورّد)
  const f = async (u, o = {}) => {
    u = String(u); if (u.startsWith("data:")) return new Response(Buffer.from(u.split(",")[1], "base64"), { headers: { "content-type": "image/jpeg" } });
    if (u.startsWith("ext://prompts")) return new Response(PROMPTS); if (u.startsWith("ext://diag")) return new Response("0"); if (u.startsWith("ext://manifest")) return J({ version: "t", background: {} });
    await real(1 + Math.random() * 3);
    if (u.startsWith("https://gemini")) { const n = (u.match(/\/u\/(\d+)\/app/) || [])[1]; if (out.has(0) && (n == null || +n >= accounts)) { if (o.redirect === "manual") return { type: "opaqueredirect", status: 0, ok: false }; throw new TypeError("Failed to fetch"); } if (n == null) return new Response("ok"); if (noPeek) return new Response("no", { status: 403 }); if (+n < accounts && !out.has(+n)) return new Response(`x u${n}@g.com y u${n}@g.com https://www.google.com/a@google.com`); if (o.redirect === "manual") return { type: "opaqueredirect", status: 0, ok: false }; if (out.has(+n)) throw new TypeError("Failed to fetch"); return new Response("home"); }
    const p = new URL(u).pathname, b = o.body && typeof o.body === "string" ? JSON.parse(o.body) : null;
    if (p.startsWith("/img/") || p.startsWith("/brand/")) return new Response(p.startsWith("/brand") ? "logo" : site.up[p] || p.slice(5), { headers: { "content-type": "image/jpeg" } });
    if (p === "/api/images") { const k = "/img/u" + rnd(); site.up[k] = await o.body.text(); return J({ url: k }); }
    if (p === "/api/wholesale") return J({ items: site.items, cfg: { prompt: "BASE" }, live: [new URL(u).searchParams.get("p"), ...live.others] });
    if (p === "/api/studies/ext-next") return J({ job: stN < studies ? { id: "s" + stN++, q: "a dumbbell", s: "dumbbell" } : null });
    if (p === "/api/studies/ext-img") { stOk++; return J({ ok: true }); }
    if (p === "/api/wholesale/notify") { notes.push(b); return J({ ok: true }); }
    if (p.endsWith("/claim")) { const k = b.id + (b.extra ? ":x" : ""), c = site.claims[k], x = site.items.find((i) => i.id === b.id); if (b.release) { if (c === b.nonce) delete site.claims[k]; return J({ ok: true }); } if (b.renew) return J(c === b.nonce ? { ok: true } : { ok: false, taken: true }); if ((b.extra ? !x.ed : x.ed) || (c && c !== b.nonce)) return J({ ok: false, taken: true }); site.claims[k] = b.nonce; return J({ ok: true }); }
    if (p.endsWith("/set-ed")) {
      const x = site.items.find((i) => i.id === b.id), good = (v) => site.up[v] && site.up[v].includes("SRC-" + x.id + "|"), bad = {};
      if (!b.extra) { if (!good(b.img)) { site.rejected++; delete site.claims[b.id]; return J({ error: "منتج تاني" }, 422); } x.orig = x.orig || b.orig; x.img = b.img; x.ed = 1; x.saves = (x.saves || 0) + 1; if (b.more) site.claims[b.id + ":x"] = b.nonce; }
      for (const k of ["img2", "img3", "img4", "img5", "img6", "img7"]) if (b[k]) { if (good(b[k])) x[k] = b[k]; else { bad[k] = "other"; site.rejected++; } }
      for (const [i, v] of Object.entries(b.colors || {})) if (v) { if (good(v)) x.colors[i].img = v; else { bad["c" + i] = "other"; site.rejected++; } }
      if (b.extra) delete site.claims[b.id + ":x"]; return J({ ok: true, bad });
    }
    return J({ ok: true });
  };
  class OC { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { drawImage: (b) => (this.l = b.l), getImageData: () => { let h = 7; for (const c of this.l) h = (h * 31 + c.charCodeAt(0)) >>> 0; const d = new Uint8Array(1024); for (let i = 0; i < 1024; i++) { h = (h * 1103515245 + 12345) >>> 0; d[i] = h >>> 16; } return { data: d }; } }; } async convertToBlob() { return new Blob([this.l], { type: "image/jpeg" }); } }
  const boot = () => { for (const k of Object.keys(L)) L[k].length = 0; const g = { chrome, fetch: f, Date: FDate, setTimeout: (fn, ms, ...a) => setTimeout(fn, (ms || 0) / K, ...a), clearTimeout, setInterval: (fn, ms) => setInterval(fn, ms / K), clearInterval, crypto, Blob, Response, URL, AbortSignal: { timeout: () => undefined }, TextDecoder, OffscreenCanvas: OC, createImageBitmap: async (b) => ({ width: 1024, height: 1024, l: await b.text() }), navigator: { deviceMemory: 8 }, structuredClone, btoa, atob, console, queueMicrotask, Uint8Array }; g.self = g; vm.createContext(g); vm.runInContext(CODE, g); return g; };
  return { store, site, tabs, boot, send: (m) => L.msg.forEach((h) => h(m, {}, () => {})), tick: (name) => L.alarm.forEach((h) => h({ name })), startup: () => L.startup.forEach((h) => h()), hang: (v) => (hang = v), signIn: (n) => (accounts = n), closeAll: () => tabs.clear(), gens: () => gens, limited: () => limited, used, notes, out, live, byAcct: cnt, studyDone: () => stOk, maxW: (r) => { const v = maxW; if (r) maxW = tabs.size; return v; }, acctNotes: () => notes.filter((n) => n.kind === "acct").map((n) => n.text) };
}
function check(w) {
  let mixed = 0, kind = 0, raw = 0; const U = w.site.up;
  for (const x of w.site.items) for (const [k, u] of [["img", x.ed && x.img], ["img2", x.img2], ["img3", x.img3], ["img4", x.img4], ["side", x.img5], ...x.colors.map((c, i) => ["c" + i, c.img])]) { if (!u) continue; if (u === x.orig || !U[u]) raw++; else { if (!U[u].includes("SRC-" + x.id + "|")) mixed++; if (U[u].split("|")[2] !== k) kind++; } }
  return { mixed, kind, raw, twice: w.site.items.filter((x) => x.saves > 1).length, ed: w.site.items.filter((x) => x.ed).length, full: w.site.items.filter((x) => x.img2 && x.img3 && x.img4 && x.colors.every((c) => c.img)).length, gens: w.gens(), uploads: Object.values(w.used).reduce((a, b) => a + b, 0), limited: w.limited(), rejected: w.site.rejected };
}
const settle = async (w, ms) => { const end = Date.now() + ms; while (Date.now() < end) { await real(100); if (w.site.items.every((x) => x.ed && x.img2 && x.img3 && x.img4 && x.colors.every((c) => c.img) && (!x.sides || x.img5))) break; } await real(300); };
let bad = 0;
const test = async (name, opt, act, want) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; const w = world(opt); w.boot(); await act(w); const r = check(w), quiet = [opt.out, opt.newui, opt.stuck, opt.deny].every((x) => !x) && w.acctNotes().length, ok = !r.mixed && !r.kind && !r.raw && !r.twice && !quiet && want(r, w); if (quiet) console.log("  رسالة «حساب وقف» بلا سبب:", w.acctNotes()); if (!ok && process.env.DBG) console.log((w.store.local.st || {}).msg, (w.store.local.st || {}).log, w.site.diag || "", JSON.stringify(w.store.local.accts), JSON.stringify(w.store.local.lost), w.notes); if (!ok) bad++; console.log(ok ? "✅" : "❌", name, JSON.stringify(r)); w.store.local.on = false; };
const all = (n, g) => (r) => r.ed === n && r.full === n && r.gens === g && r.uploads === n;
await test("تشغيل عادي", {}, async (w) => { w.send({ t: "start" }); await settle(w, 25000); }, all(6, 24));
await test("المنبّهات وفتح المتصفح و«ابدأ» سوا (سبب خلط الصور)", {}, async (w) => { w.tick("tick"); w.tick("wake"); w.startup(); w.send({ t: "start" }); w.send({ t: "start" }); w.tick("tick"); await settle(w, 25000); }, all(6, 24));
await test("مسودة قديمة بخانة الكتابة", { draft: true, n: 3 }, async (w) => { w.send({ t: "start" }); await settle(w, 25000); }, all(3, 12));
await test("ألوان", { n: 2, colors: 3 }, async (w) => { w.send({ t: "start" }); await settle(w, 25000); }, all(2, 14));
await test("قدّام وورا", { n: 2, sides: true }, async (w) => { w.send({ t: "start" }); await settle(w, 25000); }, (r, w) => r.full === 2 && !!w.site.items[0].img5 && r.gens === 9);
await test("الصورة ما بتنزل: بتنجاب من نفس المحادثة بلا رفع جديد", { n: 3, slow: 3 }, async (w) => { w.send({ t: "start" }); await settle(w, 40000); }, all(3, 12));
await test("الحد خلص على حساب: رفعة وحدة بس على الفاضي", { n: 5, colors: 2, limit: { 0: 3 } }, async (w) => { w.send({ t: "start" }); for (let i = 0; i < 12; i++) { await settle(w, 2500); w.tick("tick"); } }, (r) => r.full === 5 && r.limited === 1);
await test("الحد خلص على الكل: ولا صورة مورّد، والناقص بيستنى", { n: 2, colors: 4, limit: { 0: 3, 1: 3 } }, async (w) => { w.send({ t: "start" }); for (let i = 0; i < 6; i++) { await real(1000); w.tick("tick"); } }, (r) => r.ed === 2 && r.limited === 2);
await test("Gemini رجّع منتج تاني: الموقع بيرميها وما بترتفع ورا بعض", { n: 1, wrong: (s, k) => k === "img" }, async (w) => { w.send({ t: "start" }); for (let i = 0; i < 6; i++) { await real(700); w.tick("tick"); } }, (r) => r.ed === 0 && r.uploads === 1 && r.rejected === 1);
await test("صفحة Gemini علقت ثم «ابدأ»", { n: 3 }, async (w) => { w.send({ t: "start" }); await real(700); w.hang(true); await real(2600); w.hang(false); w.send({ t: "start" }); for (let i = 0; i < 30; i++) { await settle(w, 1000); w.tick("tick"); } }, (r) => r.ed === 3);
await test("النوافذ تسكّرت بنص الشغل", { n: 3 }, async (w) => { w.send({ t: "start" }); await real(900); w.closeAll(); for (let i = 0; i < 20; i++) { await settle(w, 1000); w.tick("tick"); } }, (r) => r.ed === 3);
await test("الإضافة نامت بنص الشغل ورجعت", { n: 3 }, async (w) => { w.send({ t: "start" }); await real(800); w.hang(true); await real(50); w.hang(false); w.site.claims = {}; w.boot(); w.tick("tick"); w.tick("wake"); for (let i = 0; i < 20; i++) { await settle(w, 1000); w.tick("tick"); } }, (r) => r.ed === 3);
await test("تنزيل من أول وجديد: بتلاقي الحسابات لحالها وبتقلب بيناتهن لما يخلص الحد", { n: 5, fresh: true, accounts: 3, limit: { 0: 5, 1: 5 } }, async (w) => { w.tick("tick"); for (let i = 0; i < 25; i++) { await settle(w, 1000); w.tick("tick"); } }, (r, w) => r.full === 5 && r.limited === 2 && w.store.local.accts.map((a) => a.email).join() === "u0@g.com,u1@g.com,u2@g.com");
await test("كل الحسابات خلصت وانضاف حساب جديد: «ابدأ» بتلاقيه وبتكمّل فوراً", { n: 3, fresh: true, accounts: 1, limit: { 0: 5 } }, async (w) => { w.tick("tick"); await real(6000); w.signIn(2); w.send({ t: "start" }); for (let i = 0; i < 20; i++) { await settle(w, 1000); w.tick("tick"); } }, (r, w) => r.full === 3 && w.store.local.accts.length === 2 && w.store.local.accts[0].pauseUntil > now());
// (2.14.11) صورة ناقصة لمنتج خالص: من صورتنا النضيفة (بلا سعر وكرتونة وامرأة). اللون الناقص: من صورة المورّد (مكان الألوان محسوب عليها)
await test("صورة ناقصة لمنتج خالص: من صورتنا النضيفة، واللون من صورة المورّد", { n: 2, colors: 2 }, async (w) => {
  w.send({ t: "start" }); await settle(w, 25000); await real(400); const [a, b] = w.site.items; delete a.img4; delete a.img3; delete b.colors[1].img; delete b.img2; w.gone = [a, b]; for (let i = 0; i < 25; i++) { w.tick("tick"); await settle(w, 1000); if (a.img4 && a.img3 && b.colors[1].img && b.img2) break; } },
(r, w) => { const [a, b] = w.site.items, from = (u) => String(w.site.up[u] || "").split("|").pop(); return r.full === 2 && [a.img4, a.img3, b.img2].every((u) => from(u) === "clean") && from(b.colors[1].img) === "raw" && from(a.img2) === "raw"; });
// (2.14.12) صورة عالقة (الموقع عم يرفضها) وناطرة ساعتين، وصاحب المتجر كبس «أعد تصميم» على صورة تانية: الجديدة بتنعمل فوراً، والعالقة ما بتنعاد معها
await test("«أعد تصميم» والمنتج ناطر بسبب صورة تانية: بتبلّش فوراً", { n: 1, wrong: (s, k) => k === "img4" }, async (w) => {
  const T = () => ((w.store.local.tries || {})["p0:x"] || {}); w.send({ t: "start" }); for (let i = 0; i < 40 && !(T().n >= 2); i++) { await real(500); w.tick("tick"); } const [a] = w.site.items; w.n2 = T().n; w.g0 = w.gens(); await real(2200); delete a.img2; for (let i = 0; i < 20 && !a.img2; i++) { w.tick("tick"); await real(500); } await real(600); },
(r, w) => { const [a] = w.site.items; return w.n2 === 2 && !!a.img2 && !a.img4 && w.gens() === w.g0 + 1 && (w.store.local.tries["p0:x"] || {}).n === 2; });
// نسخة جديدة من الإضافة: المنتجات يلي كانت ناطرة يوم بتنعاد فوراً
await test("نسخة جديدة: الانتظار القديم بينلغى", { n: 2 }, async (w) => { w.store.local.tries = { p0: { n: 3, at: now(), until: now() + 86400e3, v: "old" }, p1: { n: 3, at: now(), until: now() + 86400e3 } }; w.send({ t: "start" }); await settle(w, 15000); }, all(2, 8));
// (2.15) صاحب المتجر 27/12: «بدي الحساب الجيميل يلي بيوقف فوراً تبعت واتس إنو وقف مشان أنا صلحو» + «بدي الإضافة تعدّل من المتصفحين وما تنتظر»
const ticks = async (w, sec, stop) => { for (let i = 0; i < sec * 2; i++) { w.tick("tick"); await real(500); if (stop && stop()) break; } };
await test("حساب طلع من تسجيل الدخول: واتس مرة وحدة بإيميلو، والباقي بيكمّل، ولما يسجّل دخول بيرجع لحالو", { n: 4, accounts: 3, out: [1] }, async (w) => {
  w.send({ t: "start" }); await ticks(w, 30, () => w.site.items.every((x) => x.ed && x.img2 && x.img3 && x.img4) && w.acctNotes().length); await ticks(w, 4); w.n1 = w.acctNotes().length; w.used1 = w.byAcct[1] || 0; w.txt = w.acctNotes()[0] || ""; w.out.delete(1);
  await ticks(w, 25, () => (w.store.local.accts || []).some((a) => a.u === 1 && !a.bad && !(a.pauseUntil > now()))); }, (r, w) => r.full === 4 && w.n1 === 1 && w.used1 === 0 && /وقف: u1@g\.com/.test(w.txt) && /طلع من تسجيل الدخول/.test(w.txt) && /u0@g\.com/.test(w.txt) && w.acctNotes().length === 1 && w.store.local.accts.length === 3 && !(w.store.local.lost || []).length && w.store.local.accts.every((a) => !a.bad && !(a.pauseUntil > now())));
await test("حسابين طلعو سوا: رسالة وحدة فيها التنين", { n: 4, accounts: 4, out: [1, 3] }, async (w) => { w.send({ t: "start" }); await ticks(w, 30, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length); await ticks(w, 5); }, (r, w) => r.full === 4 && w.acctNotes().length === 1 && /u1@g\.com[\s\S]*u3@g\.com/.test(w.acctNotes()[0]) && /حسابين/.test(w.acctNotes()[0]));
await test("نفس الشي إذا الإضافة ما بتقدر تقرا الحسابات بلا نافذة", { n: 3, accounts: 3, out: [1], noPeek: true }, async (w) => { w.send({ t: "start" }); await ticks(w, 30, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length); await ticks(w, 4); }, (r, w) => r.full === 3 && w.acctNotes().length === 1 && /u1@g\.com/.test(w.acctNotes()[0]));
await test("حساب كان طالع من قبل ما نعرفو (إضافة جديدة): رسالة وحدة بمكانو، ولما يسجّل دخول بينضاف لحالو", { n: 2, accounts: 5, out: [2], fresh: true }, async (w) => {
  await ticks(w, 40, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length); await ticks(w, 5); w.n1 = w.acctNotes().length; w.txt = w.acctNotes()[0] || ""; w.k1 = (w.store.local.accts || []).length; w.out.delete(2); await ticks(w, 25, () => (w.store.local.accts || []).length === 5); await ticks(w, 3); },
  (r, w) => r.full === 2 && w.n1 === 1 && w.k1 === 4 && /u\/2\/app/.test(w.txt) && w.acctNotes().length === 1 && w.store.local.accts.length === 5 && !(w.store.local.lost || []).length);
await test("الإضافة فاضية وحساب طلع: بتعرف لحالها وبتبعت", { n: 1, accounts: 3, out: [] }, async (w) => { w.send({ t: "start" }); await ticks(w, 20, () => w.site.items.every((x) => x.ed && x.img4)); await ticks(w, 2); w.n0 = w.acctNotes().length; w.out.add(1); for (const a of w.store.local.accts) delete a.okAt; w.store.session.wellAt = 0; w.store.session.mendAt = 0; await ticks(w, 12, () => w.acctNotes().length); }, (r, w) => w.n0 === 0 && w.acctNotes().length === 1 && /u1@g\.com/.test(w.acctNotes()[0]));
await test("أول حساب طالع: باقي الحسابات بتشتغل، والرسالة بالعدد الصح، وحساب ما منعرفو بينضاف", { n: 3, accounts: 5, out: [0, 3] }, async (w) => { w.store.local.accts = [0, 1, 3].map((u) => ({ u, email: `u${u}@g.com`, on: true })); w.store.local.acctAt = now(); w.store.local.lost = [{ u: 10, email: "", at: now() - 1000 }, { u: 11, email: "", at: now() - 1000 }]; w.store.local.sent = { "يلي على gemini.google.com/u/10/app|login": now(), "يلي على gemini.google.com/u/11/app|login": now() };
  w.send({ t: "start" }); await ticks(w, 45, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length && (w.store.local.accts || []).some((a) => a.u === 4)); await ticks(w, 10); }, (r, w) => r.full === 3 && !(w.byAcct[0] || w.byAcct[3]) && w.store.local.accts.some((a) => a.u === 4 && !a.bad) && !(w.store.local.lost || []).some((a) => a.u > 4) && w.acctNotes().every((t) => !/u\/1\d\/app|1\d حساب/.test(t)) && /u0@g/.test(w.acctNotes().join()) && /u3@g/.test(w.acctNotes().join()));
await test("واجهة Gemini الجديدة: رسالة وحدة", { n: 4, newui: [1] }, async (w) => { w.send({ t: "start" }); await ticks(w, 40, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length); await ticks(w, 4); }, (r, w) => r.full === 4 && w.acctNotes().length === 1 && /شكل Gemini الجديد/.test(w.acctNotes()[0]));
await test("صفحة الحساب علقانة: رسالة وحدة ومعها شو مكتوب", { n: 4, stuck: [1] }, async (w) => { w.send({ t: "start" }); await ticks(w, 45, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length); await ticks(w, 3); }, (r, w) => r.full === 4 && w.acctNotes().length === 1 && /ما عم تشتغل/.test(w.acctNotes()[0]) && /1060/.test(w.acctNotes()[0]));
await test("حساب Gemini عم يرفضلو كل الصور: بيرتاح وبتنبعت رسالة", { n: 9, deny: [1] }, async (w) => { w.send({ t: "start" }); await ticks(w, 60, () => w.site.items.every((x) => x.ed && x.img4) && w.acctNotes().length); }, (r, w) => r.full === 9 && w.acctNotes().length === 1 && /يرفض/.test(w.acctNotes()[0]) && (w.byAcct[1] || 0) <= 6);
await test("بروفايل تاني شغّال: كل واحد نافذتين، والشغل على كل الحسابات بالدور", { n: 10, accounts: 5, others: ["zz"] }, async (w) => { w.send({ t: "start" }); await settle(w, 40000); }, (r, w) => r.full === 10 && w.maxW() === 2 && [0, 1, 2, 3, 4].every((u) => (w.byAcct[u] || 0) >= 4));
await test("صور الدراسات: نافذتين وبالدور على كل الحسابات", { n: 0, accounts: 4, studies: 8 }, async (w) => { w.send({ t: "start" }); await ticks(w, 40, () => w.studyDone() >= 8); }, (r, w) => w.studyDone() === 8 && w.maxW() <= 3 && [0, 1, 2, 3].every((u) => (w.byAcct[u] || 0) >= 1));
console.log(bad ? `❌ ${bad} فشلو` : "✅ كل فحوص الإضافة مرقت");
process.exit(bad ? 1 : 0);
