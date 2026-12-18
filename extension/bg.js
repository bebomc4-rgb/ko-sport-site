// (2.12.6) هوية لكل نسخة شغّالة من الإضافة: القفل على المنتج بيكون إلها هي بس (بروفايلين بنفس الرقم ما عادو ياخدو نفس المنتج)
const NONCE = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
// KO SPORT — تعديل صور الجملة بـ Gemini (2.0.0: انبنت من جديد)
// لكل منتج: محادثة Gemini وحدة، والصور بترتفع فيها مرة وحدة بس (صورة المنتج + الشعار = صورتين).
// 1) أول رسالة: السكربت ← الصورة الأساسية بخلفية لون خفيف حسب المنتج (منسحبها)
// 2) منكبس «تعديل» على نفس الرسالة، منشيل السكربت الأول ومنحط التاني ← صورة واقعية بوضعية تانية وخلفية بيضا (img2)
//    (وإذا في كذا لون: تعديل لكل لون قبلها). التعديل بيضل على الصورتين المرفوعتين، فالصورة التانية من الأصلية
// كل منتج بياخدو عامل واحد بس (حجز فوري بالذاكرة بلا انتظار بالنص + حجز بالموقع)، فما بيرتفع نفس المنتج على حسابين.
// الإضافة بتكمّل لحالها طول ما المتصفح مفتوح، وإذا حساب وصل للحد بيرتاح 3 ساعات والشغل بيكمّل بغيرو.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const L = (k) => chrome.storage.local.get(k);
const SS = (k) => chrome.storage.session.get(k);
// (2.4) كمبيوتر صاحب المتجر رام 8: كل نافذة Gemini بتاكل 300-500 ميغا، فعلى رام 8 أو أقل منفتح نافذتين بالأكتر
const MEM = (typeof navigator !== "undefined" && navigator.deviceMemory) || 8;
const MAXW = MEM <= 8 ? 2 : 6;

// ===== الحالة والسجل (بيقراهن popup) =====
const st = async () => (await L("st")).st || {};
const setSt = async (p) => { const v = { ...(await st()), ...p, at: Date.now() }; await chrome.storage.local.set({ st: v }); return v; };
const log = async (line) => { const v = await st(); await setSt({ log: [new Date().toLocaleTimeString("ar-SY") + " — " + line, ...(v.log || [])].slice(0, 40) }); };

let PROF = "";
const prof = async () => { if (PROF) return PROF; const { prof: p } = await L("prof"); PROF = p || Math.random().toString(36).slice(2, 10); if (!p) await chrome.storage.local.set({ prof: PROF }); return PROF; };

// ===== رسائل popup وصفحة الموقع وصفحة Gemini =====
const readyWait = new Map(); // tabId → دالة بتنادى لما صفحة Gemini تحمّل
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === "gready") { const f = s.tab && readyWait.get(s.tab.id); if (f) { readyWait.delete(s.tab.id); f(); } return; }
  if (m.t === "token") { chrome.storage.session.set({ tok: m.token, site: m.site }); getExtKey(m.token, m.site); return; }
  if (m.t === "start") { chrome.storage.local.set({ on: true }).then(() => setSt({ pauseUntil: 0 })).then(() => chrome.storage.session.set({ lockAt: 0 })).then(() => run(true)); return; }
  if (m.t === "stop") { chrome.storage.local.set({ on: false }); return; }
  if (m.t === "scan") { scanAccts().then(reply, () => reply([])); return true; }
  if (m.t === "times") { setSt({ msg: "⏱ عم شوف صفحة الاستخدام لكل حساب…" }).then(() => fixTimes(true)).then((n) => setSt({ msg: `⏱ حدّثت أوقات ${n} حساب من صفحة الاستخدام` }), (e) => setSt({ msg: "⏱ ما زبط تحديث الأوقات: " + String((e && e.message) || e) })).then(() => reply(1), () => reply(0)); return true; }
  if (m.t === "slot") { chrome.storage.local.set({ slot: Math.max(1, Math.min(4, +m.n || 1)) }); closeWins(); return; }
  if (m.t === "par") { chrome.storage.local.set({ par: Math.max(1, Math.min(MAXW, +m.n || 2)) }); return; }
  if (m.t === "doHard") { chrome.storage.local.set({ doHard: !!m.on }); return; }
  if (m.t === "resetFails") { chrome.storage.local.set({ fails: {}, failAt: {}, xfails: {} }); return; }
  if (m.t === "use") { chrome.storage.local.set({ curU: +m.u }); return; }
  if (m.t === "hard" || m.t === "toggle") {
    accEdit((A) => { const a = A.find((x) => x.u === +m.u); if (a) { if (m.t === "hard") a.hard = !!m.on; else { a.on = !!m.on; if (m.on) { delete a.pauseUntil; delete a.limN; } } } })
      .then(() => (m.t === "toggle" && m.on ? setSt({ pauseUntil: 0 }).then(() => run()) : armWake()));
  }
});
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async (al) => {
  if (al && al.name === "wake") { const v = await st(); if (v.pauseUntil) await setSt({ pauseUntil: 0, msg: "⏰ رجع حساب — عم بلّش" }); } // رجع حساب: منشيل الانتظار العام ومنبلّش فوراً
  run();
});
chrome.runtime.onStartup.addListener(() => { armWake(); run(); });
// نوافذ الإضافة القديمة (من قبل ↻) بتضل مفتوحة ومنسية: منسكّرها (بس نوافذ popup فيها Gemini، مو نوافذك العادية)
async function closeOrphans() {
  try { const ws = await chrome.windows.getAll({ populate: true, windowTypes: ["popup"] });
    for (const w of ws) if ((w.tabs || []).every((t) => /^https:\/\/gemini\.google\.com\//.test(t.url || t.pendingUrl || ""))) await chrome.windows.remove(w.id).catch(() => {}); } catch {}
}
chrome.runtime.onInstalled.addListener(() => { closeOrphans(); chrome.storage.local.set({ fails: {}, failAt: {} }); chrome.storage.session.set({ lockAt: 0 }); setTimeout(() => { fixTimes(false).catch(() => {}); }, 4000); });

// ===== الدخول (2.3) =====
// قبل: الإضافة كانت تاخد كلمة سر اللوحة وتحفظها بذاكرة مؤقتة، فلما يتسكّر البروفايل أو المتصفح تنمسح وتوقف لحد ما تفتح اللوحة.
// هلق: أول مرة بتفتح اللوحة، الإضافة بتطلب من الموقع «مفتاح إضافة» خاص (بيفتح شغل صور الجملة بس) وبتحفظو دايماً
async function getExtKey(tok, site) {
  const { ek, ekSite } = await L(["ek", "ekSite"]); if (ek && ekSite === site) return;
  try {
    const r = await fetch(site + "/api/wholesale/extkey", { method: "POST", headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: JSON.stringify({ name: "Edge " + (await prof()) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.key) { await chrome.storage.local.set({ ek: j.key, ekSite: site }); await log("🔑 أخدت مفتاح الإضافة — ما عاد لازم تفتح اللوحة"); run(); }
  } catch {}
}
async function auth() { // مفتاح الإضافة أول، وإذا ما في: كلمة سر اللوحة من الجلسة
  const { ek, ekSite } = await L(["ek", "ekSite"]); if (ek) return { tok: ek, site: ekSite, ek: true };
  const { tok, site } = await SS(["tok", "site"]); return tok ? { tok, site } : null;
}

// ===== أدوات صور =====
function b64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function asDataUrl(url) { const r = await fetch(url); if (!r.ok) throw new Error("ما قدرت جيب الصورة من الموقع (" + r.status + ")"); return `data:${r.headers.get("content-type") || "image/jpeg"};base64,` + b64(await r.arrayBuffer()); }
async function shrink(dataUrl, max, q) {
  try {
    const b = await (await fetch(dataUrl)).blob(), bmp = await createImageBitmap(b);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); if (k >= 1 && b.size < 900000) return dataUrl;
    const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return "data:image/jpeg;base64," + b64(await (await c.convertToBlob({ type: "image/jpeg", quality: q })).arrayBuffer());
  } catch { return dataUrl; }
}
const hash = (t) => { let h = 5381; for (const ch of String(t)) h = (h * 33 + ch.codePointAt(0)) >>> 0; return h.toString(36); };

// ===== الموقع =====
async function api(S, tok, path, opt = {}) {
  const r = await fetch(S + path, { ...opt, headers: { authorization: "Bearer " + tok, ...(opt.body && typeof opt.body === "string" ? { "content-type": "application/json" } : {}), ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "الموقع رد " + r.status); return j;
}
const post = (S, tok, path, body) => api(S, tok, path, { method: "POST", body: JSON.stringify(body) });
async function upload(S, tok, dataUrl) { const blob = await (await fetch(dataUrl)).blob(); return (await api(S, tok, "/api/images", { method: "POST", body: blob, headers: { "content-type": blob.type || "image/jpeg" } })).url; }

// ===== حسابات Gemini =====
const accts = async () => (await L("accts")).accts || [{ u: 0, email: "", on: true }];
// تعديل الحسابات بالدور (كذا نافذة بتكتب سوا، فبلا دور كانت التعديلات تضيع)
let accQ = Promise.resolve();
const accEdit = (fn) => (accQ = accQ.then(async () => { const A = await accts(); fn(A); await chrome.storage.local.set({ accts: A }); }).catch(() => {}));
const hhmm = (t) => new Date(t).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });
// (2.2) إيمت بيرجع الحد: إذا Gemini كتب وقت أو عدد ساعات منآخدو، وإلا منجرّب بعد ساعة، وكل ما يرجع الحد منضاعف (1 ← 2 ← 4 ← 6 ساعات)
function limitUntil(text, n) {
  const now = Date.now(), t = String(text || "");
  let m = t.match(/(\d{1,2})[:.](\d{2})\s*(AM|PM|a\.m\.|p\.m\.|ص|م)?/i);
  if (m) { let h = +m[1]; const mi = +m[2], ap = (m[3] || "").toLowerCase(); if (/pm|p\.m|م/.test(ap) && h < 12) h += 12; if (/am|a\.m|ص/.test(ap) && h === 12) h = 0;
    if (h < 24 && mi < 60) { const d = new Date(now); d.setHours(h, mi, 0, 0); if (+d <= now) d.setDate(d.getDate() + 1); if (+d - now < 26 * 3600e3) return { at: +d + 3 * 60e3, how: "Gemini قال" }; } }
  m = t.match(/(\d+)\s*(hours?|hrs?|ساعات|ساعة|ساعه)/i); if (m && +m[1] <= 48) return { at: now + +m[1] * 3600e3 + 3 * 60e3, how: "Gemini قال" };
  m = t.match(/(\d+)\s*(minutes?|mins?|دقيقة|دقائق|دقايق)/i); if (m && +m[1] <= 600) return { at: now + +m[1] * 60e3 + 60e3, how: "Gemini قال" };
  return { at: now + Math.min(6, 2 ** Math.max(0, n - 1)) * 3600e3, how: "تجربة" };
}
// (2.8) «كل ما يخلص وقت حساب تفتح وتبلّش شغل»: منبرمج منبّه بالثانية على أقرب وقت بيرجع فيه حساب (مو بس فحص كل دقيقة)
async function armWake() {
  const now = Date.now(), A = await accts(), T = A.filter((a) => a.on !== false && a.pauseUntil > now).map((a) => a.pauseUntil);
  if (T.length) chrome.alarms.create("wake", { when: Math.min(...T) + 3000 }); else chrome.alarms.clear("wake");
}
async function pauseAcct(u, ms) { await accEdit((A) => { const a = A.find((x) => x.u === u); if (a) a.pauseUntil = Date.now() + ms; }); await armWake(); }
async function limitAcct(u, text) {
  let r = null;
  await accEdit((A) => { const a = A.find((x) => x.u === u); if (!a) return; a.limN = (a.limN || 0) + 1; r = limitUntil(text, a.limN); a.pauseUntil = r.at; a.limitAt = Date.now(); a.exact = r.how === "Gemini قال"; });
  await armWake();
  return r;
}
// (2.9) صاحب المتجر: «الإضافة عم تخمّن… فوت على كل حساب على سقف الاستخدام لتعرف الوقت الصحيح»:
// منفتح gemini.google.com/u/N/usage ومنقرا «سيتجدّد عند الساعة…» (والأسبوعي إذا خالص) بدل التخمين
async function readUsageOn(tabId, u) {
  await openPage(tabId, `https://gemini.google.com/u/${u || 0}/usage?ko=1`).catch(() => {});
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) { const r = await chrome.tabs.sendMessage(tabId, { t: "usage" }).catch(() => null); if (r && r.ok) return r; await sleep(700); }
  return null;
}
async function exactPause(u, k, text) {
  const r = await readUsageOn(await geminiTab(k), u).catch(() => null);
  const at = r && (r.wpct >= 100 && r.wat ? r.wat : r.pct >= 100 || !r.pct ? r.at : 0);
  if (at) {
    await accEdit((A) => { const a = A.find((x) => x.u === u); if (!a) return; a.pauseUntil = at + 60e3; a.exact = true; a.pct = r.pct; a.wpct = r.wpct; a.limitAt = Date.now(); delete a.limN; });
    await armWake(); return { at: at + 60e3, how: r.wpct >= 100 ? "صفحة الاستخدام — السقف الأسبوعي" : "صفحة الاستخدام" };
  }
  return limitAcct(u, text); // ما قدرنا نقرا الصفحة: منرجع للوقت المكتوب بالشريط
}
// بيصحّح كل الحسابات المرتاحة بالتخمين (أو كلها إذا all) من صفحة الاستخدام، بنافذة وحدة
async function fixTimes(all) {
  const A = await accts(), now = Date.now(), L2 = A.filter((a) => a.on !== false && (all || (a.pauseUntil > now && !a.exact && !(now - (a.fixAt || 0) < 30 * 60_000))));
  if (!L2.length) return 0;
  const tabId = await geminiTab(9); let n = 0;
  for (const a of L2) {
    await accEdit((B) => { const b = B.find((x) => x.u === a.u); if (b) b.fixAt = Date.now(); });
    const r = await readUsageOn(tabId, a.u).catch(() => null); if (!r) continue;
    const full = r.pct >= 100 || r.wpct >= 100, at = r.wpct >= 100 && r.wat ? r.wat : r.at; n++;
    await accEdit((B) => { const b = B.find((x) => x.u === a.u); if (!b) return; b.pct = r.pct; b.wpct = r.wpct; b.exact = true;
      if (full && at) b.pauseUntil = at + 60e3; else { delete b.pauseUntil; delete b.limN; } });
  }
  try { const t = await chrome.tabs.get(WIN.get(9)); await chrome.windows.remove(t.windowId); } catch {}
  WIN.delete(9); await saveWins(); await armWake(); await syncPause();
  return n;
}
// الانتظار العام = أقرب وقت بيرجع فيه حساب، بس إذا كل الحسابات مرتاحة
async function syncPause() {
  const A = (await accts()).filter((a) => a.on !== false), now = Date.now();
  if (!A.length) return;
  const all = A.every((a) => a.pauseUntil > now), soon = Math.min(...A.map((a) => a.pauseUntil || 0));
  const v = await st(); if (!all) { if (v.pauseUntil) { await setSt({ pauseUntil: 0 }); run(); } } else await setSt({ pauseUntil: soon, msg: `كل حسابات Gemini وصلت للحد — برجع لحالي الساعة ${hhmm(soon)}` });
}
async function okAcct(u) {
  const day = new Date().toDateString();
  await accEdit((A) => { const a = A.find((x) => x.u === u); if (!a) return; if (a.limN) delete a.limN; delete a.pauseUntil; if (a.okDay !== day) { a.okDay = day; a.okN = 0; } a.okN = (a.okN || 0) + 1; });
}
async function scanAccts() {
  const tabId = await geminiTab(0), old = await accts();
  await openPage(tabId, "https://gemini.google.com/app").catch(() => {});
  const r = await chrome.tabs.sendMessage(tabId, { t: "scan" }).catch(() => ({ list: [] }));
  const out = ((r && r.list) || []).map(({ u, email }) => { const p = old.find((a) => a.email === email); return { u, email, on: p ? p.on !== false : true, ...(p && p.hard ? { hard: true } : {}) }; });
  if (out.length) await accEdit((A) => { A.splice(0, A.length, ...out.map((n) => { const p = A.find((a) => a.email === n.email); return p ? { ...p, u: n.u } : n; })); });
  await setSt({ msg: `لقيت ${out.length} حساب` });
  return out.length ? out : old;
}

// ===== نوافذ Gemini: كل عامل إلو نافذة صغيرة لحالها (ظاهرة، فإيدج ما بينيّمها) =====
const winMaking = new Map(), WIN = new Map(); // WIN = رقم النافذة → tabId (بالذاكرة أول، ومنسخة بالجلسة إذا الإضافة نامت)
const saveWins = () => chrome.storage.session.set({ wins: Object.fromEntries(WIN) }).catch(() => {});
function geminiTab(k) {
  if (winMaking.has(k)) return winMaking.get(k);
  const p = (async () => {
    if (!WIN.size) { const { wins = {} } = await SS("wins"); for (const [kk, id] of Object.entries(wins)) if (!WIN.has(+kk)) WIN.set(+kk, id); }
    const old = WIN.get(k); if (old) { try { await chrome.tabs.get(old); return old; } catch {} }
    // (2.11) صاحب المتجر: «تبويبات أول بروفايل بنفس مكان التاني وعم يصيرو فوق بعض، لازم شي عاليمين وشي عاليسار»:
    // بروفايل 1 (و3) على يمين الشاشة، بروفايل 2 (و4) على يسارها، والنوافذ جنب بعض من الطرف لجوّا. ?ko=1 = علامة لـ awake.js
    const { slot = 1 } = await L("slot"), sl = Math.max(1, Math.min(4, +slot || 1));
    let wa = { left: 0, top: 0, width: 1366, height: 728 };
    try { const D = await chrome.system.display.getInfo(); const p = D.find((d) => d.isPrimary) || D[0]; if (p && p.workArea) wa = p.workArea; } catch {}
    const W0 = Math.max(340, Math.min(440, Math.floor(wa.width / 4))), H0 = Math.max(480, Math.min(720, wa.height - (sl > 2 ? 60 : 0)));
    const col = Math.min(k, 2), right = sl % 2 === 1;
    const opt = { url: "https://gemini.google.com/app?ko=1", type: "popup", focused: false, width: W0, height: H0,
      left: right ? wa.left + wa.width - (col + 1) * W0 : wa.left + col * W0, top: wa.top + (sl > 2 ? 60 : 0) };
    const w = await chrome.windows.create(opt).catch(() => chrome.windows.create({ url: opt.url, type: "popup", focused: false, width: W0, height: H0 }));
    const id = w.tabs[0].id; try { await chrome.tabs.update(id, { autoDiscardable: false }); } catch {}
    WIN.set(k, id); await saveWins(); return id;
  })().finally(() => winMaking.delete(k));
  winMaking.set(k, p); return p;
}
async function closeWins() {
  if (!WIN.size) { const { wins = {} } = await SS("wins"); for (const [kk, id] of Object.entries(wins)) WIN.set(+kk, id); }
  for (const id of WIN.values()) { try { const t = await chrome.tabs.get(id); await chrome.windows.remove(t.windowId); } catch {} }
  WIN.clear(); await saveWins();
}
async function openPage(tabId, url) {
  const p = new Promise((res, rej) => { readyWait.set(tabId, res); setTimeout(() => { readyWait.delete(tabId); rej(Object.assign(new Error("صفحة Gemini ما فتحت (النت أو الـ VPN؟)"), { acct: true })); }, 45000); });
  await chrome.tabs.update(tabId, { url }); await p; await sleep(2000); // الصفحة بتبيّن قبل ما تجهز تستقبل اللزق
}

// (2.12) صورة Gemini المولّدة من عنوانها (lh3.googleusercontent.com…) بلا ما تنرسم بالصفحة
async function fetchImg(src) {
  try {
    if (/^data:image/.test(src)) return src;
    const u = /googleusercontent\.com/.test(src) ? src.replace(/=[swh]\d+[^/?#]*$/, "") + "=s0" : src; // =s0 = الحجم الأصلي
    for (const url of u === src ? [src] : [u, src]) {
      const r = await fetch(url, { credentials: "include" }).catch(() => null);
      if (r && r.ok) { const b = await r.blob(); if (b.size > 5000 && /^image\//.test(b.type)) return `data:${b.type};base64,` + b64(await b.arrayBuffer()); }
    }
  } catch {}
  return "";
}
// (2.12.9) صاحب المتجر: «كل منتج من الواتس فيو صور لغير منتجات». السبب: Gemini أحياناً بيرجّع/منسحب صورة قديمة من منتج قبلو
// (نفس الصورة بالزبط). هلق كل صورة بتنسحب إلها بصمة (dHash 8×8)، وإذا طلعت نفس صورة منتج تاني أو نفس صورة سحبناها قبل لنفس المنتج
// منرفضها ومنستنى صورة جديدة، وإذا ما إجت منوقف بخطأ (والمنتج بيرجع ينعاد بعدين) بدل ما تنحط صورة غلط
const SEEN_H = []; // [{h, pid}]
// البصمة: الصورة مصغّرة 16×16 بالألوان؛ «نفس الصورة» = الفرق المتوسط أقل من 4 من 255 (صورتين لمنتجين متشابهين بلون مختلف بيطلع فرقهن أكبر بكتير)
async function dHash(dataUrl) {
  try { const bm = await createImageBitmap(await (await fetch(dataUrl)).blob()); const c = new OffscreenCanvas(16, 16), x = c.getContext("2d"); x.drawImage(bm, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(d[i], d[i + 1], d[i + 2]); return v; } catch { return null; }
}
const hamH = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length < 4 ? 0 : 99; };
// ===== محادثة وحدة لكل منتج =====
// بتفتح محادثة جديدة وبترفع الصور مرة وحدة، وبترجّع first(نص) للرسالة الأولى و edit(نص) لتعديلها
async function openChat(tabId, u, images, beat, pid) {
  const mine = []; // بصمات الصور يلي انسحبت لهالمنتج بهالمحادثة
  const stale = async (d) => { const h = await dHash(d); if (!h) return false; // صورة منتج تاني، أو نفس صورة سحبناها قبل لهالمنتج = قديمة
    if (SEEN_H.some((o) => o.pid !== pid && hamH(o.h, h) === 0) || mine.some((m) => hamH(m, h) === 0)) return true;
    mine.push(h); SEEN_H.push({ h, pid }); if (SEEN_H.length > 300) SEEN_H.splice(0, SEEN_H.length - 300); return false; };
  const ask = (m) => chrome.tabs.sendMessage(tabId, m).catch((e) => ({ ok: false, err: e.message }));
  const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await ask({ t: "state" }); if (v && v.editor !== undefined && fn(v)) return v; await sleep(300); } return null; };
  const paste = async () => {
    const [r] = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", args: [images], func: async (imgs) => {
      const ed = document.querySelector("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]"); if (!ed) return "no-editor";
      const dt = new DataTransfer();
      for (let i = 0; i < imgs.length; i++) { const b = await (await fetch(imgs[i])).blob(); dt.items.add(new File([b], i ? "logo.jpg" : "product.jpg", { type: b.type || "image/jpeg" })); }
      ed.focus();
      return ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })) ? "not-ready" : "taken";
    } }).catch((e) => [{ result: "err " + (e && e.message) }]);
    return r && r.result;
  };
  const n = images.length;
  for (let round = 0; round < 2; round++) { // إذا طلعت صور زيادة (مكررة)، منفتح محادثة جديدة مرة وحدة
    await openPage(tabId, `https://gemini.google.com/u/${u || 0}/app?ko=1`);
    const vr = await until((v) => v.editor, 30000);
    if (!vr) throw Object.assign(new Error("ما لقيت خانة الكتابة بـ Gemini (يمكن الحساب مو مسجّل دخول)"), { acct: true });
    if (!vr.awake && !openChat.warned) { openChat.warned = true; log("⚠️ نافذة Gemini ممكن توقف إذا تغطّت — شغّل إيدج من ملف KO-Edge.bat"); }
    if (vr.limit) throw Object.assign(new Error("الحساب وصل للحد: " + vr.limit.slice(0, 120)), { limit: true, text: vr.limit }); // (2.6) من الشريط، قبل ما نرفع شي
    let last = "";
    for (let a = 0; a < 6; a++) {
      const v = await ask({ t: "state" });
      if (v && v.previews > 0) break; // في صور وصلت: ما منلزق مرة تانية أبداً
      if (a >= 2) { try { const t = await chrome.tabs.get(tabId); await chrome.windows.update(t.windowId, { focused: true }); await sleep(300); } catch {} }
      last = await paste();
      if (last === "taken") break; // Gemini قبل اللزق: منستنى بس، بلا إعادة
      if (await until((w) => w.previews > 0, 3000)) break;
      await sleep(1500);
    }
    if (!(await until((v) => v.previews >= n, 30000))) throw Object.assign(new Error("Gemini ما قبل الصور (" + last + ")"), { acct: true });
    // منستنى الرفع يخلص فعلاً (لحد 3 دقايق)
    const ready = await until((v) => !v.uploading, 180000); if (beat) beat();
    if (!ready) throw Object.assign(new Error("رفع الصور لـ Gemini طوّل أكتر من 3 دقايق"), { acct: true });
    if (ready.previews === n) break;
    if (round) throw new Error(`Gemini صار فيه ${ready.previews} صور بدل ${n}`);
  }
  // منستنى جواب جديد (رقمو غير رقم الجواب القديم) فيه صورة، ومنسحبها
  const result = async (oldRid) => {
    // (2.12.4) «نفس الصورة كل مرة عم تتعمل وتاكل الرصيد»: كنا نوقف بعد 3 دقايق حتى لو Gemini لسا عم يرسم، فالصورة تنعمل وتضيع
    // (ورصيدها راح)، وبعد نص ساعة نرجع نطلب نفس الصورة. هلق منستنى لحد 8 دقايق طالما Gemini شغّال، ومنوقف بكير بس إذا ما بلّش أبداً
    const t0 = Date.now(); let started = false, staleN = 0;
    while (Date.now() - t0 < 480000) {
      await sleep(800); if (beat) beat();
      const v = await ask({ t: "state" }); if (!v || !v.rid || v.rid === oldRid) { if (!started && Date.now() - t0 > 180000) break; continue; }
      started = true;
      if (v.img && !v.busy) {
        await sleep(800); const g = await ask({ t: "grab" });
        let d = g && g.ok && g.dataUrl ? g.dataUrl : g && g.ok && g.src ? await fetchImg(g.src) : null; // (2.12) الصورة ما انرسمت: منجيبها من عنوانها
        if (d && (await stale(d))) { d = null; if (++staleN === 1) log("⚠️ Gemini رجّع صورة قديمة (لمنتج تاني) — عم استنى صورة جديدة"); if (staleN > 25) throw new Error("Gemini عم يرجّع صورة منتج تاني، بعيدو بعدين"); await sleep(2000); continue; }
        if (d) return d;
      }
      if (!v.busy && !v.img && v.limit && Date.now() - t0 > 3000) throw Object.assign(new Error("الحساب وصل للحد: " + v.limit.slice(0, 120)), { limit: true, text: v.limit + " " + (v.text || "") });
      if (!v.busy && !v.img && Date.now() - t0 > 25000 && (v.text || "").length > 20) {
        const e = new Error("Gemini ما رجّع صورة: " + v.text.slice(0, 160)); e.text = v.text;
        e.limit = /limit|quota|reached|try again later|tomorrow|الحد|حد الاستخدام|سقف|تجاوز|وصلت|لاحق|غدا|غداً|بكرا/i.test(v.text); throw e;
      }
    }
    throw new Error(started ? "Gemini طوّل أكتر من 8 دقايق" : "Gemini ما بلّش يرسم خلال 3 دقايق");
  };
  return {
    // أول رسالة: السكربت مع الصورتين
    first: async (text) => {
      const v0 = await until((v) => v.editor && !v.busy, 60000); if (!v0) throw new Error("Gemini لسا مشغول");
      await ask({ t: "type", text });
      if (!(await until((v) => v.send && !v.uploading, 60000))) throw new Error("زر الإرسال ما اشتغل");
      await ask({ t: "send" });
      return result(v0.rid);
    },
    // الصور التانية: منكبس «تعديل» على نفس الرسالة، منشيل النص القديم ومنحط الجديد. الصورتين المرفوعتين بيضلّو،
    // والجواب الجديد بينعمل من الصورة الأصلية (مو من الصورة المعدّلة)، وما بيرتفع ولا شي من جديد
    edit: async (text) => {
      const v0 = await until((v) => v.rid && !v.busy, 60000); if (!v0) throw new Error("Gemini لسا مشغول");
      let open = false;
      for (let a = 0; a < 3 && !open; a++) { await ask({ t: "editOpen" }); open = !!(await until((v) => v.editing, 5000)); }
      if (!open) throw new Error("ما لقيت زر «تعديل» على الرسالة بـ Gemini");
      await ask({ t: "editType", text });
      if (!(await until((v) => v.editSubmit, 15000))) throw new Error("زر «تعديل» (الإرسال) ما اشتغل");
      await ask({ t: "editSubmit" });
      return result(v0.rid);
    },
  };
}

// ===== التعليمات =====
const RULES = "\n\nRules: keep the product itself exactly the same (shape, colours, logos, printed text, proportions). REMOVE any price, model/article number, size list or other text written ON THE PHOTO (stickers, captions, overlays) that is not printed on the product itself: the final image must show NO price and NO model number. The SECOND attached image is the shop logo (KO SPORT): put it small in the BOTTOM-LEFT corner, copied exactly (same letters, shape and colours) — never a dragon or any other logo. REALISM (very important): it must look like a real, ultra-sharp, high-resolution commercial product photograph taken with a real DSLR camera (85mm lens, soft studio lighting): crisp fine detail, true material textures (stitching, fabric weave, leather grain, metal, rubber, print), natural soft shadows and reflections, accurate real-world colours. NOT an illustration, cartoon, painting, 3D render, plastic or airbrushed look, no over-smoothing, no glow, no AI look. Return exactly ONE square image (1:1), no text answer.";
const TINT = "\nBACKGROUND: a very light, soft, subtle pastel tint of a vivid colour that matches the product's main colour (red product = light red, green = light green, blue = light blue, orange = light orange, etc.). Clean and lively, not busy; the product stands out.";
// بالتعديل النص القديم بينشال كلو، فكل تعليمة لازم تكون كاملة لحالها
const COLOR = (c, n) => `\nThis photo shows the same product in ${n} colours. Make the image of ONLY the ${c.name} one${c.hex ? " (colour " + c.hex + ")" : ""}${Array.isArray(c.box) && c.box.length === 4 ? `, around this area [ymin,xmin,ymax,xmax] on a 0-1000 scale: [${c.box.join(",")}]` : ""}; show that single piece alone, not the other colours.\nBACKGROUND: a very light, soft, subtle pastel tint matching THIS piece's colour. Clean and lively, not busy; the product stands out.`;
// (2.5) صاحب المتجر: «لكل منتج صورة لشخص رياضي يستعمل المنتج (يلبسو أو يلعب فيه)، التركيز عالمنتج؛ وصورة بدقة عالية نفس الأساسية بس بزاوية أو وضعية تانية، بلا ما يتغيّر شكل المنتج»
// قاعدة المتجر: ولا امرأة ولا بنت بالصور
const ATHLETE = "Make a realistic lifestyle sports photograph: an athlete whose AGE AND GENDER MATCH THE PRODUCT: first look at the product's size and design. If it is clearly made for GIRLS (girls' kids size with a girly design, e.g. pink/purple, flowers, hearts, princess or similar girls' style) the person MUST be a GIRL child of the matching age, modestly dressed. If it is made for children otherwise (small kids' size, children's ball or gloves, cartoon or kids' design) the person MUST be a BOY of the matching age, NOT an adult. Otherwise a fit adult MAN. Never show an adult wearing or using a children's product, and never any adult women anywhere in the image. The person is using the product from the FIRST attached photo exactly the way it is meant to be used: wearing it if it is clothing, shoes, gloves or protective gear; playing, training or exercising with it if it is equipment. The PRODUCT is the main focus: large, sharp, well lit, clearly visible and EXACTLY the same as in the photo (same shape, design, colours, logos, printed text, proportions). The person and the background are secondary (the face may be partly out of frame or softly out of focus). Real sports setting that fits the product (pitch, gym, court, boxing ring, track…)." + RULES;
const HIRES = "Make an ultra-high-resolution, extremely detailed catalogue photo of the product from the FIRST attached photo, in the same clean style as a main product image (background: a very light, soft pastel tint matching the product's main colour), but from a DIFFERENT camera angle or product position (for example a three-quarter view, slightly rotated, side view or top-down). Do NOT change the product itself in any way: same shape, design, colours, logos, printed text and proportions." + RULES;
const REAL = "Make a realistic, photo-like shot of the product in the FIRST attached photo, in a DIFFERENT pose / angle from that photo, on a pure white (#FFFFFF) background with a soft natural shadow." + RULES;

// ===== التشغيل =====
let running = false, lastBeat = 0; // (2.12.2) آخر نبضة للتشغيلة الحالية: إذا علّقت (طلب ما رجع)، «ابدأ» بتفكّها بدل ما تنبلع بلا ولا كلمة
async function run(force) {
  if (running && !(force && Date.now() - lastBeat > 90_000)) { if (force) await setSt({ msg: "⏳ شغّالة هلق — ناطرة Gemini يخلص الصورة الحالية" }); return; }
  running = false;
  if (!(await L("on")).on) { if (force) await setSt({ msg: "الإضافة موقّفة" }); return; }
  const s0 = await st(); if (s0.pauseUntil && Date.now() < s0.pauseUntil) { if (force) await setSt({ msg: s0.msg || "ناطرة رصيد Gemini" }); return; }
  const A0 = await auth(), tok = A0 && A0.tok, site = A0 && A0.site;
  if (!tok) {
    const T = await chrome.tabs.query({ url: ["https://ko-sport.online/admin*", "https://www.ko-sport.online/admin*", "https://ko-sport.pages.dev/admin*"] }).catch(() => []);
    for (const t of T) { try { await chrome.tabs.reload(t.id); } catch {} }
    await setSt({ msg: T.length ? "عم آخد الدخول من لوحة التحكم المفتوحة… اكبس «ابدأ» كمان مرة بعد ثواني" : "افتح لوحة التحكم (ko-sport.online/admin) مرة وحدة لحتى الإضافة تاخد الدخول" });
    return;
  }
  // قفل بيضل حتى لو الإضافة نامت وصحيت (منشان ما يصير تشغيلتين سوا)
  const { lockAt } = await SS("lockAt"); if (!force && lockAt && Date.now() - lockAt < 4 * 60_000) return;
  running = true; lastBeat = Date.now(); await chrome.storage.session.set({ lockAt: Date.now() });
  if (force) await setSt({ msg: "▶️ بلّشت — عم دوّر على صور ناطرة تعديل…" });
  const beat = () => { lastBeat = Date.now(); return chrome.storage.session.set({ lockAt: Date.now() }).catch(() => {}); };
  const keep = setInterval(beat, 20000);
  try { await runBatch(site || "https://ko-sport.online", tok, beat); }
  catch (e) {
    const m = String((e && e.message) || e);
    if (A0.ek && /كلمة السر غلط|401/.test(m)) { await chrome.storage.local.remove(["ek", "ekSite"]); await setSt({ msg: "مفتاح الإضافة انلغى — افتح لوحة التحكم مرة وحدة لتاخد مفتاح جديد" }); }
    else await setSt({ msg: "خطأ: " + m });
  }
  finally { clearInterval(keep); running = false; await chrome.storage.session.set({ lockAt: 0 }); }
}

// (2.10) صاحب المتجر بيسكّر شاشة اللابتوب والـ VPN ممكن يفصل: قبل كل دفعة منتأكد إنو Gemini واصل، وإلا منستنى (الفحص كل دقيقة)
// بلا ما نحسب ولا منتج فاشل
async function online() {
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); const r = await fetch("https://gemini.google.com/app", { method: "GET", cache: "no-store", credentials: "include", signal: c.signal }); clearTimeout(t); return r.ok || r.status < 500; } catch { return false; }
}
async function runBatch(S, tok, beat) {
  if (!(await online())) { await setSt({ msg: "📡 Gemini مو واصل (النت أو الـ VPN مقطوع؟) — برجع جرّب لحالي كل دقيقة" }); return; }
  const by = await prof(), ver = chrome.runtime.getManifest().version;
  const diag = (o) => post(S, tok, "/api/wholesale/extlog", { v: ver, ...o }).catch(() => {});
  // رسالة واتساب لصاحب المتجر (الموقع بيبعتها، ومرة وحدة كل نص ساعة لنفس النوع بالأكتر)
  const notify = async (kind, text) => { const { nAt = {} } = await L("nAt"); if (Date.now() - (nAt[kind] || 0) < 30 * 60_000) return; nAt[kind] = Date.now(); await chrome.storage.local.set({ nAt }); await post(S, tok, "/api/wholesale/notify", { kind, text }).catch(() => {}); };
  const errN = new Map(); // أعطال متتالية لكل حساب (مو حد)
  const { fails = {}, failAt = {}, par = 2, doHard = false } = await L(["fails", "failAt", "par", "doHard"]);
  for (const id of Object.keys(fails)) if (Date.now() - (failAt[id] || 0) > 24 * 3600_000) { delete fails[id]; delete failAt[id]; } // (2.12.4) الفاشلة (مرتين) بترجع تنجرّب بعد يوم، مو كل نص ساعة: كل محاولة بتاكل رصيد
  await chrome.storage.local.set({ fails, failAt });

  let items = [], base = "", listAt = 0;
  const refresh = async (force) => {
    if (!force && Date.now() - listAt < 15000) return;
    const j = await api(S, tok, "/api/wholesale"); items = j.items || []; listAt = Date.now();
    const b = String((j.cfg || {}).prompt || "").trim();
    if (b) { if (b !== base) chrome.storage.local.set({ base: b }); base = b; } else if (!base) base = (await L("base")).base || ""; // نسخة محفوظة إذا الموقع ما رجّع السكربت
  };
  const cols = (x) => (x.colors || []).filter((c) => c && c.name);
  const multi = (x) => cols(x).length > 1;
  const mine = new Set(), doneIds = new Set(), busyN = new Map(); // mine = عم ينشغل هلق، doneIds = خلص بهالتشغيلة (حتى لو القائمة لسا قديمة)
  const todoOf = () => items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && !mine.has(x.id) && !doneIds.has(x.id) && (fails[x.id] || 0) < 2 && (doHard || !multi(x)) && !(x.ecBy && x.ecBy !== by && Date.now() - (x.ecAt || 0) < 10 * 60_000));
  // (2.5) بعد ما يخلصو كل المنتجات: المنتجات المعدّلة يلي ناقصها صور زيادة (واقعية / دقة عالية / رياضي)
  const { xfails = {} } = await L("xfails");
  const need = (x) => [["img4", HIRES], ["img2", REAL], ["img3", ATHLETE], ...(Array.isArray(x.sides) ? x.sides : []).slice(0, 3).map((u, i) => ["img" + (5 + i), null, u])].filter(([k]) => !x[k] && !(Array.isArray(x.nox) && x.nox.includes(k))); // (2.12.3) nox = صاحب المتجر حذف هالصورة: ما ترجع تنعمل. (2.13.0) img5–7 = الجهة التانية من الواتساب (sides): بتتعدّل بنفس سكربت الأساسية، كل وحدة بمحادثة
  const extraOf = () => items.filter((x) => x.ed && !x.job && need(x).length && !mine.has(x.id) && !doneIds.has(x.id) && (xfails[x.id] || 0) < 2 && !(x.ecBy && x.ecBy !== by && Date.now() - (x.ecAt || 0) < 10 * 60_000));
  const deferred = () => (doHard ? 0 : items.filter((x) => !x.ed && multi(x)).length);
  const isHard = (x) => multi(x) || (fails[x.id] || 0) > 0;

  await fixTimes(false).catch(() => {}); // الحسابات المرتاحة بالتخمين: منجيب وقتها الصحيح
  await refresh(true);
  if (!base) { await setSt({ msg: "ما في سكربت محفوظ بقسم الجملة: اكتب السكربت واكبس «احفظ السكربت»" }); return; }
  const first = todoOf().length + extraOf().length;
  if (!first) { const d = deferred(); await setSt({ left: 0, done: items.filter((x) => x.ed).length, total: items.length, msg: `✅ خلصو الصور السهلة${d ? ` — باقي ${d} فيها كذا لون (مأجّلة)` : ""}` }); await closeWins(); return; }

  const logo = await shrink(await asDataUrl(S + "/brand/ws-logo.png?v=1").catch(() => ""), 512, 0.92).catch(() => "");
  const NW = Math.max(1, Math.min(MAXW, +par || 3, first));
  let doneNow = 0, stop = false;
  await log(`⚡ بلّشت بـ ${NW} نوافذ`);

  // منتج معدّل ناقصو صور: محادثة وحدة، صورتين بس (الأصلية + الشعار)، أول صورة ناقصة برسالة والباقي بـ «تعديل»
  const doExtra = async (x, acct, who, k) => {
    const all = need(x), todo = all.filter((t) => t[1]), sides = all.filter((t) => !t[1]), got = {};
    try {
      const cl = await post(S, tok, "/api/wholesale/claim", { id: x.id, by, nonce: NONCE, extra: true }).catch(() => ({ ok: false }));
      if (!cl.ok) { doneIds.add(x.id); return; }
      try {
        if (todo.length) { const src = await shrink(await asDataUrl(S + (x.orig || x.img)), 1536, 0.88); const chat = await openChat(await geminiTab(k), acct.u, logo ? [src, logo] : [src], beat, x.id);
          for (let i = 0; i < todo.length; i++) { const [key, pr] = todo[i]; got[key] = await upload(S, tok, await (i ? chat.edit(pr) : chat.first(pr))); } }
        for (const [key, , u] of sides) { // الجهة التانية: صورتها الأصلية بمحادثة جديدة، بنفس سكربت الأساسية
          const s2 = await shrink(await asDataUrl(S + u), 1536, 0.88), c2 = await openChat(await geminiTab(k), acct.u, logo ? [s2, logo] : [s2], beat, x.id + ":" + key);
          got[key] = await upload(S, tok, await c2.first(base + RULES + TINT + "\nThis photo shows another side/angle of the product (for example the back): keep exactly this side and angle.")); }
      } catch (e) { if (!Object.keys(got).length) throw e; if (e && e.limit) { const r = await exactPause(acct.u, k, e.text); await log(`⏸ ${who} وصل للحد — برجع جرّبو الساعة ${hhmm(r.at)} (${r.how})`); } }
      await post(S, tok, "/api/wholesale/set-ed", { id: x.id, extra: true, ...got });
      doneIds.add(x.id); doneNow++; errN.delete(acct.u);
      const nm = { img2: "واقعية", img3: "رياضي", img4: "دقة عالية", img5: "الجهة التانية", img6: "الجهة التانية", img7: "الجهة التانية" };
      await log(`➕ ${x.name || x.id}: ${Object.keys(got).map((k2) => nm[k2]).join(" و")} — ${who}`);
    } catch (e) {
      const m = String((e && e.message) || e);
      if (e && e.limit) { const r = await exactPause(acct.u, k, e.text); await log(`⏸ ${who} وصل للحد — برجع جرّبو الساعة ${hhmm(r.at)} (${r.how})`); }
      else if (e && e.acct) { const n = (errN.get(acct.u) || 0) + 1; errN.set(acct.u, n); await log(`⚠️ ${who}: ${m}`); if (n >= 3) { errN.delete(acct.u); await pauseAcct(acct.u, 30 * 60_000); } await sleep(3000); }
      else { xfails[x.id] = (xfails[x.id] || 0) + 1; await chrome.storage.local.set({ xfails }); await log(`❗ صور زيادة ${x.name || x.id}: ${m}`); await sleep(2000); }
    } finally { mine.delete(x.id); busyN.set(acct.u, Math.max(0, (busyN.get(acct.u) || 1) - 1)); }
  };
  const worker = async (k) => {
    while (!stop) {
      if (!(await L("on")).on) { stop = true; break; }
      await refresh(false).catch(() => {});
      const A = await accts(), now = Date.now(), anyHard = A.some((a) => a.on !== false && a.hard);
      const free = (hard) => A.filter((a) => a.on !== false && !(a.pauseUntil > now) && (!doHard || (hard ? (anyHard ? a.hard : true) : !a.hard)));
      const pick = (hard) => free(hard).sort((a, b) => (busyN.get(a.u) || 0) - (busyN.get(b.u) || 0))[0] || null; // الأقل شغل أول
      // ⚠️ الاختيار والحجز بلا أي await بيناتهن: هيك ما في نافذتين بياخدو نفس المنتج
      let job = null;
      for (const x of todoOf()) { const a = pick(isHard(x)); if (a) { job = { x, a }; break; } }
      if (!job && !todoOf().length) for (const x of extraOf()) { const a = pick(false); if (a) { job = { x, a, extra: true }; break; } } // كل المنتجات خلصت: منزيد الصور
      if (job) { mine.add(job.x.id); busyN.set(job.a.u, (busyN.get(job.a.u) || 0) + 1); }
      const ex = todoOf().length ? 0 : extraOf().length, left = todoOf().length + ex + mine.size, d = deferred();
      await setSt({ left, done: items.filter((x) => x.ed || doneIds.has(x.id)).length, total: items.length, msg: left ? `⚡ شغّال بـ ${NW} نوافذ… ${ex ? "عم زيد صور (رياضي/دقة عالية/واقعية) — " : ""}باقي ${left}${d ? ` (و${d} فيها كذا لون مأجّلة)` : ""}` : `✅ خلصو الصور السهلة${d ? ` — باقي ${d} فيها كذا لون (مأجّلة)` : ""}` });
      if (!job) {
        if (!todoOf().length && !extraOf().length) break;
        if (!free(true).length && !free(false).length) {
          const soon = Math.min(...A.filter((a) => a.on !== false).map((a) => a.pauseUntil || Infinity));
          const back = isFinite(soon) ? soon : now + 3600_000;
          await setSt({ pauseUntil: back, msg: `كل حسابات Gemini وصلت للحد — برجع لحالي الساعة ${hhmm(back)}` });
          await notify("limit", `⏸ إضافة صور الجملة: كل حسابات Gemini وصلت للحد. خلصت ${doneNow} منتج بهالدفعة، وبترجع تكمّل لحالها الساعة ${hhmm(back)}. باقي ${todoOf().length + mine.size} منتج.`);
          stop = true; await closeWins(); break; // كل الحسابات مرتاحة: منسكّر النوافذ لنريّح الرام، وبترجع تنفتح لحالها
        }
        await sleep(3000); continue;
      }
      const { x, a: acct } = job, who = acct.email || "u/" + acct.u;
      if (job.extra) { await doExtra(x, acct, who, k); continue; }
      try {
        const cl = await post(S, tok, "/api/wholesale/claim", { id: x.id, by, nonce: NONCE }).catch(() => ({ ok: false }));
        if (!cl.ok) { doneIds.add(x.id); continue; } // متصفح تاني أخدو أو انعدّل
        const from = x.orig || x.img, cs = cols(x);
        const src = await shrink(await asDataUrl(S + from), 1536, 0.88);
        const tabId = await geminiTab(k);
        const chat = await openChat(tabId, acct.u, logo ? [src, logo] : [src], beat, x.id);
        const save = (d) => upload(S, tok, d);
        // 1) الأساسية (وإذا في كذا لون: جماعية)
        const main = await save(await chat.first(base + RULES + TINT + (cs.length > 1 ? `\nThis photo shows the same product in ${cs.length} colours: keep ALL ${cs.length} together in ONE group photo, neatly arranged side by side.` : "")));
        // 2) صورة لكل لون، 3) الواقعية: بزر «تعديل» على نفس الرسالة (بلا رفع جديد، ومن الصورة الأصلية)
        const colors = [], miss = [];
        let img2 = "", img3 = "", img4 = "", lim = false;
        try {
          for (const c of cs.length > 1 ? cs : []) colors.push(await save(await chat.edit(base + RULES + COLOR(c, cs.length))));
          img2 = await save(await chat.edit(REAL));
          img4 = await save(await chat.edit(HIRES));
          img3 = await save(await chat.edit(ATHLETE));
        } catch (e) { lim = !!(e && e.limit); if (lim) { const r = await exactPause(acct.u, k, e.text); await log(`⏸ ${who} وصل للحد — برجع جرّبو الساعة ${hhmm(r.at)} (${r.how})`); } miss.push(String((e && e.message) || e).slice(0, 120)); }
        // (2.12.5) «لسا عم تعيد الصور»: إذا صور الألوان ما كملت كنا نرمي الأساسية (يلي انعملت وانحسبت من الرصيد) ونعيد المنتج كلو من الأول.
        // هلق منحفظ الأساسية وصور الألوان يلي خلصت، واللون يلي ما خلص بيضل بصورتو الأصلية. ولا صورة بتنعمل مرتين
        if (cs.length > 1 && colors.length < cs.length) { for (let i = colors.length; i < cs.length; i++) colors.push(cs[i].img || cs[i].u || from); await diag({ step: "colors-partial", id: x.id, err: miss.join(" ").slice(0, 200) }); }
        await post(S, tok, "/api/wholesale/set-ed", { id: x.id, img: main, orig: from, edp: hash(base), colors: cs.length > 1 ? colors : [], ...(img2 ? { img2 } : {}), ...(img3 ? { img3 } : {}), ...(img4 ? { img4 } : {}) });
        doneIds.add(x.id); doneNow++; errN.delete(acct.u); if (!lim) await okAcct(acct.u); // إذا الحد وقع بالصورة التانية، الحساب بيضل مرتاح
        await log(`✅ ${x.name || x.id}${cs.length > 1 ? ` (${cs.length} ألوان)` : ""}${[img2 && "واقعية", img4 && "دقة عالية", img3 && "رياضي"].filter(Boolean).length ? " + " + [img2 && "واقعية", img4 && "دقة عالية", img3 && "رياضي"].filter(Boolean).join(" و") : " (بلا الصور الزيادة)"} — ${who}`);
        if (miss.length) await diag({ step: "img2-miss", id: x.id, err: miss[0] });
      } catch (e) {
        const m = String((e && e.message) || e);
        if (e && e.limit) { if (!e.paused) { const r = await exactPause(acct.u, k, e.text); await log(`⏸ ${who} وصل للحد — برجع جرّبو الساعة ${hhmm(r.at)} (${r.how})`); } }
        else if (e && e.acct) { // عطل بالحساب أو بالصفحة (مو ذنب المنتج): ما منحسبو عالمنتج، و3 مرات ورا بعض = الحساب بيرتاح نص ساعة
          const n = (errN.get(acct.u) || 0) + 1; errN.set(acct.u, n); await log(`⚠️ ${who}: ${m}`);
          if (n >= 3) { errN.delete(acct.u); await pauseAcct(acct.u, 30 * 60_000); await log(`⏸ ${who} علق 3 مرات — بيرتاح نص ساعة`); await diag({ step: "acct-err", u: acct.u, err: m.slice(0, 200) }); }
          await sleep(3000);
        }
        else { fails[x.id] = (fails[x.id] || 0) + 1; failAt[x.id] = Date.now(); await chrome.storage.local.set({ fails, failAt }); await log(`❗ ${x.name || x.id}: ${m}`); await diag({ step: "fail", id: x.id, err: m.slice(0, 200) }); await sleep(2000); }
      } finally { mine.delete(x.id); busyN.set(acct.u, Math.max(0, (busyN.get(acct.u) || 1) - 1)); }
    }
  };
  await Promise.all(Array.from({ length: NW }, (_, k) => geminiTab(k).catch(() => {})));
  await Promise.all(Array.from({ length: NW }, (_, k) => worker(k)));
  await refresh(true).catch(() => {});
  if (!todoOf().length && !extraOf().length) await closeWins();
  if (doneNow) await log(`🏁 خلصت هالدفعة: ${doneNow} منتج`);
  if (doneNow && !todoOf().length && !extraOf().length) { const d = deferred(); await notify("done", `✅ إضافة صور الجملة خلصت: انعدّل ${doneNow} منتج بهالدفعة${d ? `، وباقي ${d} فيهن كذا لون (مأجّلين)` : ""}.`); }
}
