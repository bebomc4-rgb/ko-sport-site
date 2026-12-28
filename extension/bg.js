// KO SPORT — تعديل صور الجملة بـ Gemini
// لكل منتج: محادثة Gemini وحدة، والصور بترتفع فيها مرة وحدة بس (صورة المنتج + الشعار = صورتين).
// 1) أول رسالة: السكربت ← الصورة الأساسية بخلفية بيضا ناعمة، وبتنحفظ بالموقع فوراً
// 2) منكبس «تعديل» على نفس الرسالة ومنبدّل النص ← صورة لكل لون أو شكل، واقعية، دقة عالية، رياضي. كلهن بخلفية بيضا ناعمة (صاحب المتجر 25/12/2026).
//    التعديل بيضل على الصورتين المرفوعتين، فكل صورة بتنعمل من الأصلية
// نصوص البرومتات كلها بملف prompts.txt، والسكربت الأساسي بلوحة التحكم.
//
// (2.14) صاحب المتجر 25/12: «عم ترفع المنتج كذا مرة، وبكل منتج عم تحط صور لعدة منتجات! صلّحها من العمق». الأسباب، والقواعد يلي ما لازم تنكسر:
//  - المنبّه و«ابدأ» وفتح المتصفح كانو ينادو run() بنفس اللحظة، والقفل كان ينحط بعد كم انتظار، فتبلّش تشغيلتين على نفس النوافذ:
//    نفس المنتج مرتين، وكل وحدة بتسحب صورة التانية. هلق RUN بينحط قبل أي await: تشغيلة وحدة بس، دايماً.
//  - كل محادثة مربوطة بمفتاح الصفحة (doc) ورقم المحادثة (conv) وأسماء الملفات يلي لزقناها. أي شي تبدّل = منترك المنتج، وما منسحب ولا صورة.
//  - الصورة يلي انعملت ولسا عم تنزل (نت بطيء) مو فشل: منستناها، وإذا ما نزلت منفتح نفس المحادثة من جديد ومنجيبها.
//  - الحساب يلي Gemini قلّو «خلص الحد» بيرتاح لوقت التجديد، حتى لو صفحة الاستخدام كاتبة أقل من 100%.
//  - أي منتج ارتفع وما كمّل بيستنى (10 دقايق، ساعتين، يوم) قبل ما يرتفع مرة تانية.
//  - الموقع بيفحص كل صورة مع الأصلية قبل ما يحفظها (set-ed)، واللون يلي ما خلص بيضل ناقص (ممنوع صورة المورّد مكانو) وبينعمل بعدين.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const L = (k) => chrome.storage.local.get(k);
const SS = (k) => chrome.storage.session.get(k);
// (2.4) كمبيوتر صاحب المتجر رام 8: كل نافذة Gemini بتاكل 300-500 ميغا، فعلى رام 8 أو أقل منفتح نافذتين بالأكتر
const MEM = (typeof navigator !== "undefined" && navigator.deviceMemory) || 8;
const MAXW = MEM <= 8 ? 2 : 6;
// (2.12.6) هوية لكل نسخة شغّالة من الإضافة: القفل على المنتج بيكون إلها هي بس
const NONCE = self.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
// ما منستنى أي جواب للأبد
const within = (p, ms, msg) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error(msg || "طوّل كتير")), ms); Promise.resolve(p).then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });
// نبضة: التشغيلة لسا عم تتحرّك (إذا ما في ولا نبضة 6 دقايق، المنبّه بيوقفها وبيبلّش غيرها)
const beat = () => { if (RUN) RUN.beat = Date.now(); };
// علامات الأعطال: acct = عطل بالحساب أو الصفحة (مو ذنب المنتج)، page = النافذة علقت، gone = الحساب مو مسجّل دخول، limit = خلص الحد، lost = المنتج صار عند متصفح تاني، dead = التشغيلة انلغت
const E = (msg, o) => Object.assign(new Error(msg), o);

// ===== الحالة والسجل (بيقراهن popup) — بالدور، لأنو كذا نافذة بتكتب سوا =====
let stQ = Promise.resolve();
const st = async () => (await L("st")).st || {};
const setSt = (p) => (stQ = stQ.then(async () => { const v = await st(); await chrome.storage.local.set({ st: { ...v, ...(typeof p === "function" ? p(v) : p), at: Date.now() } }); }).catch(() => {}));
const log = (line) => setSt((v) => ({ log: [new Date().toLocaleTimeString("ar-SY") + " — " + line, ...(v.log || [])].slice(0, 40) }));

let PROF = "";
const prof = async () => { if (PROF) return PROF; const { prof: p } = await L("prof"); PROF = p || Math.random().toString(36).slice(2, 10); if (!p) await chrome.storage.local.set({ prof: PROF }); return PROF; };

// ===== رسائل popup وصفحة الموقع وصفحة Gemini =====
const readyWait = new Map(); // tabId → دالة بتوصلها رسالة «الصفحة جاهزة» من gemini.js
// (2.14.6) النوافذ المخفية عن جد (الشاشة مطفية، أو منزّلة، أو نافذة فوقها): إيدج بيبطّئ مؤقّتاتها لحد مرة بالدقيقة، بس مؤقّتات الإضافة لأ.
// فطول ما في شغل منبعتلها نبضة 7 مرات بالثانية، و awake.js بيشغّل فيها كل يلي تأخّر. لما ترجع ظاهرة بتوقف النبضة
const HID = new Set(), seeHid = (id, h) => { if (h) HID.add(id); else HID.delete(id); };
setInterval(() => { if (RUN) for (const id of HID) chrome.tabs.sendMessage(id, { t: "tick" }).then((r) => { if (r && !r.hid) HID.delete(id); }, () => {}); }, 150);
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === "gready") { if (s.tab) seeHid(s.tab.id, m.hid); const f = s.tab && readyWait.get(s.tab.id); if (f) f(m); return; }
  if (m.t === "token") { chrome.storage.session.set({ tok: m.token, site: m.site }); getExtKey(m.token, m.site).then((ok) => reply({ ok }), () => reply({ ok: false })); return true; }
  if (m.t === "start") { chrome.storage.local.set({ on: true }).then(() => setSt({ pauseUntil: 0 })).then(() => run(true)); return; }
  if (m.t === "stop") { chrome.storage.local.set({ on: false }); return; }
  if (m.t === "scan") { scanAccts().then(reply, () => reply([])); return true; }
  if (m.t === "times") { setSt({ msg: "⏱ عم شوف صفحة الاستخدام لكل حساب…" }).then(() => fixTimes(true)).then((n) => setSt({ msg: `⏱ حدّثت أوقات ${n} حساب من صفحة الاستخدام` }), (e) => setSt({ msg: "⏱ ما زبط تحديث الأوقات: " + String((e && e.message) || e) })).then(() => reply(1), () => reply(0)); return true; }
  if (m.t === "slot") { chrome.storage.local.set({ slot: Math.max(0, Math.min(4, +m.n || 0)) }).then(async () => { stopRun(); await closeWins(); run(); }); return; }
  if (m.t === "par") { chrome.storage.local.set({ par: Math.max(1, Math.min(MAXW, +m.n || 2)) }); return; }
  if (m.t === "doHard") { chrome.storage.local.set({ doHard: !!m.on }); return; }
  if (m.t === "resetFails") { TRIES = {}; chrome.storage.local.set({ tries: {} }); return; }
  if (m.t === "use") { chrome.storage.local.set({ curU: +m.u }); return; }
  if (m.t === "hard" || m.t === "toggle") {
    accEdit((A) => { const a = A.find((x) => x.u === +m.u); if (a) { if (m.t === "hard") a.hard = !!m.on; else { a.on = !!m.on; if (m.on) for (const k of ["pauseUntil", "limN", "lim", "limPct", "bad", "stuckN", "denyN"]) delete a[k]; } } })
      .then(() => (m.t === "toggle" && m.on ? setSt({ pauseUntil: 0 }).then(() => run()) : armWake()));
  }
});
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async (al) => {
  if (al && al.name === "wake") { const v = await st(); if (v.pauseUntil) await setSt({ pauseUntil: 0, msg: "⏰ رجع حساب — عم بلّش" }); } // رجع حساب: منشيل الانتظار العام ومنبلّش فوراً
  if (RUN && Date.now() - RUN.beat > 6 * 60_000) { await log("⚠️ الشغل علق — عم بلّش من جديد"); stopRun(); } // ولا خطوة من 6 دقايق
  if (await newVersion()) return;
  run(); care();
});
// (2.15.2) إيدج بيطفي الإضافة بعد 30 ثانية بلا ولا أمر متصفح، وفحص 10 حسابات على نت بطيء بياخد أكتر: كانت تنقتل بنصو (أول تقرير على كمبيوتر صاحب المتجر ضاع هيك).
// فمنخلّيها صاحية لحد ما تخلص. ووحدة بس بنفس الوقت، مشان ما تنبعت نفس الرسالة مرتين
let CARE = null;
function care() {
  if (CARE) return CARE; const keep = setInterval(() => chrome.storage.session.set({ aliveAt: Date.now() }).catch(() => {}), 15_000);
  return (CARE = (async () => { for (const f of [tellBad, mend, tellBad, report]) await f().catch(() => {}); })().finally(() => { clearInterval(keep); CARE = null; }));
}
// (2.14.5) تقرير عن بعد: صاحب المتجر نايم وما حدا شايف الشاشة. Claude بيكتب رقم جديد بملف diag.txt بمجلد الإضافة، وهي بتبعت حالتها مرة وحدة
// لسجل الموقع (بلا إيميلات): شغّالة ولا ناطرة، الحسابات، نوافذ Gemini، وآخر سطور السجل. بيبيّن بـ /api/wholesale/stats ← extDiag (خطوة rep)
async function report() {
  const r = await fetch(chrome.runtime.getURL("diag.txt"), { cache: "no-store" }).catch(() => null); if (!r || !r.ok) return;
  const n = (await r.text()).trim().slice(0, 20), { repN, on, slot, par = 2 } = await L(["repN", "on", "slot", "par"]); if (!n || n === "0" || n === repN) return;
  const A0 = await auth(); if (!A0) return;
  const now = Date.now(), v = await st(), id = (await prof()).slice(0, 4) + "#" + n, W = [];
  for (const [k, tab] of WIN) { const w = await chrome.tabs.get(tab).then((t) => chrome.windows.get(t.windowId)).catch(() => null), p = await within(chrome.tabs.sendMessage(tab, { t: "why" }), 6000).catch(() => null); W.push(`w${k}:${w ? w.state : "راحت"} ${p ? p.L[0] : "ما بترد"}`); }
  const A = await accts(), { lost = [] } = await L("lost"), PK = []; for (let u = 0; u <= Math.max(...A.map((a) => a.u)) + 3; u++) { const p = await peek(u), a = A.find((x) => x.u === u); PK.push(u + (p.ok ? (p.here ? (a && a.email === p.email ? "✓" : "≠") : p.out ? "⛔" : "-") : "?" + (p.st || ""))); }
  const X = [`on=${on ? 1 : 0} RUN=${RUN ? Math.round((now - RUN.beat) / 1000) + "s" : "-"} wait=${v.pauseUntil > now ? hhmm(v.pauseUntil) : "-"} slot${slot || "؟"}→${await slotNow()} par${par} live${LIVE.length} lost${lost.length} peek ${PK.join(" ")}`,
    A.map((a) => a.u + (a.on === false ? "✗" : "") + (a.bad ? "⛔" + a.bad.w : "") + (a.pauseUntil > now ? "⏳" + hhmm(a.pauseUntil).replace(/\s/g, "") : "✔") + (a.okN || 0)).join(" "), ...W, ...(v.log || []).slice(0, 4).map((s) => s.replace(/[\w.+-]+@[\w.-]+/g, "@"))];
  for (const s of X.reverse()) await post(A0.site || "https://ko-sport.online", A0.tok, "/api/wholesale/extlog", { v: chrome.runtime.getManifest().version, step: "rep", id, err: s.slice(0, 200) }).catch(() => {});
  await chrome.storage.local.set({ repN: n }); // بالآخر: إذا انقطع بالنص بينعاد
}
chrome.runtime.onStartup.addListener(() => { closeOrphans().then(() => { armWake(); run(); }); });
// (2.14) نسخة أجدد انكتبت بمجلد الإضافة: منخلّص المنتج الحالي ومنعيد تحميل الإضافة لحالنا، بلا ↻ من edge://extensions
// (2.14.2) ملف ناقص وقت إعادة التحميل = إيدج بيطفي الإضافة وبتختفي. فمنستنى لحد ما تكون كل الملفات موجودة ونفس الرقم من دقيقة
let UPD = false;
async function newVersion() {
  let ready = false;
  try {
    const get = async (f) => { const r = await fetch(chrome.runtime.getURL(f), { cache: "no-store" }), x = r.ok ? await r.text() : ""; if (!x.trim()) throw new Error(f); return x; };
    const m = JSON.parse((await get("manifest.json")).replace(/^\uFEFF/, ""));
    if (m.version && m.background && m.version !== chrome.runtime.getManifest().version) {
      await Promise.all([m.background.service_worker, m.action.default_popup, "popup.js", "prompts.txt", ...m.content_scripts.flatMap((c) => c.js)].map(get));
      const { upd } = await SS("upd"); if (!upd || upd.v !== m.version) await chrome.storage.session.set({ upd: { v: m.version, at: Date.now() } }); else ready = Date.now() - upd.at > 45_000;
    }
  } catch {}
  UPD = ready;
  if (!UPD || RUN) return false;
  chrome.runtime.reload(); return true;
}
// نوافذ الإضافة القديمة (من قبل ↻) بتضل مفتوحة ومنسية: منسكّرها (بس نوافذ popup فيها Gemini، مو نوافذك العادية)
async function closeOrphans() {
  try { const ws = await chrome.windows.getAll({ populate: true, windowTypes: ["popup"] });
    const mine = new Set(WIN.values());
    for (const w of ws) if ((w.tabs || []).every((t) => !mine.has(t.id) && /^https:\/\/gemini\.google\.com\//.test(t.url || t.pendingUrl || ""))) await chrome.windows.remove(w.id).catch(() => {}); } catch {}
}
chrome.runtime.onInstalled.addListener(async (d) => {
  if (d && d.reason === "install") { const { on, ek } = await L(["on", "ek"]); if (on === undefined) await chrome.storage.local.set({ on: true }); if (!ek) { await setSt({ msg: "سجّل دخول بلوحة التحكم مرة وحدة، وببلّش لحالي" }); await askPanel(true); } } // (2.14.2) تنزيل من أول وجديد: ما بدها غير تسجيل الدخول
  await closeOrphans(); run();
});

// ===== الدخول (2.3) =====
// أول مرة بتفتح اللوحة، الإضافة بتطلب من الموقع «مفتاح إضافة» خاص (بيفتح شغل صور الجملة بس) وبتحفظو دايماً
let keyP = null;
const getExtKey = (tok, site) => keyP || (keyP = takeKey(tok, site).finally(() => { keyP = null; })); // لوحتين مفتوحتين سوا: مفتاح واحد بس
async function takeKey(tok, site) {
  const { ek, ekSite } = await L(["ek", "ekSite"]); if (ek && ekSite === site) return true;
  try {
    const r = await fetch(site + "/api/wholesale/extkey", { method: "POST", headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: JSON.stringify({ name: "Edge " + (await prof()) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.key) { await chrome.storage.local.set({ ek: j.key, ekSite: site }); await log("🔑 أخدت مفتاح الإضافة — ما عاد لازم تفتح اللوحة"); run(); return true; }
  } catch {}
  return false;
}
// (2.14.2) الإضافة نزلت ولوحة التحكم مفتوحة من قبل: site.js مو جوّاها. منحطّو فيها بلا ما نحدّث الصفحة (التحديث كان يمحي كلمة السر وهو عم يكتبها)
const PANEL = ["https://ko-sport.online/admin*", "https://www.ko-sport.online/admin*", "https://ko-sport.pages.dev/admin*"];
async function askPanel(open) {
  const T = await chrome.tabs.query({ url: PANEL }).catch(() => []);
  for (const x of T) await chrome.scripting.executeScript({ target: { tabId: x.id }, files: ["site.js"] }).catch(() => {});
  if (open) { if (T.length) await chrome.tabs.update(T[0].id, { active: true }).catch(() => {}); else await chrome.tabs.create({ url: "https://ko-sport.online/admin.html" }).catch(() => {}); }
  return T.length;
}
async function auth() { // مفتاح الإضافة أول، وإذا ما في: كلمة سر اللوحة من الجلسة
  const { ek, ekSite } = await L(["ek", "ekSite"]); if (ek) return { tok: ek, site: ekSite, ek: true };
  const { tok, site } = await SS(["tok", "site"]); return tok ? { tok, site } : null;
}

// ===== أدوات صور =====
function b64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function asDataUrl(url) { const r = await fetch(url, { signal: AbortSignal.timeout(120_000) }); if (!r.ok) throw new Error("ما قدرت جيب الصورة من الموقع (" + r.status + ")"); return `data:${r.headers.get("content-type") || "image/jpeg"};base64,` + b64(await r.arrayBuffer()); }
async function shrink(dataUrl, max, q) {
  try {
    const b = await (await fetch(dataUrl)).blob(), bmp = await createImageBitmap(b);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); if (k >= 1 && b.size < 900000) return dataUrl;
    const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return "data:image/jpeg;base64," + b64(await (await c.convertToBlob({ type: "image/jpeg", quality: q })).arrayBuffer());
  } catch { return dataUrl; }
}
const hash = (t) => { let h = 5381; for (const ch of String(t)) h = (h * 33 + ch.codePointAt(0)) >>> 0; return h.toString(36); };
// بصمة نص الرسالة (نفس sig بـ gemini.js): منعرف منها إنو الجواب لطلبنا نحنا
const sig = (t) => { t = String(t || "").replace(/\s+/g, ""); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return t ? t.length + "." + h.toString(36) : ""; };

// ===== الموقع =====
async function api(S, tok, path, opt = {}) {
  const r = await fetch(S + path, { signal: AbortSignal.timeout(150_000), ...opt, headers: { authorization: "Bearer " + tok, ...(opt.body && typeof opt.body === "string" ? { "content-type": "application/json" } : {}), ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw E(j.error || "الموقع رد " + r.status, { http: r.status, j }); return j;
}
const post = (S, tok, path, body) => api(S, tok, path, { method: "POST", body: JSON.stringify(body) });
// الصورة انعملت وانحسبت من الرصيد: إذا النت قطع وقت الرفع أو الحفظ، منعيد الرفع والحفظ بس، مو الصورة
async function again(fn, n = 5) { for (let i = 1; ; i++) { beat(); try { return await fn(); } catch (e) { const no = e && (e.dead || e.lost || (e.http && e.http < 500 && e.http !== 409 && e.http !== 429)); if (no || i >= n) throw e; await sleep(2000 * i * i); } } }
async function upload(S, tok, dataUrl) { const blob = await (await fetch(await shrink(dataUrl, 1600, 0.92))).blob(); return again(async () => (await api(S, tok, "/api/images", { method: "POST", body: blob, headers: { "content-type": blob.type || "image/jpeg" } })).url); }

// ===== البرومتات =====
// صاحب المتجر: «حطلي البرومت لأنو بدي عدّل عليهن». الملف بينقرا مع كل منتج، فالتعديل بيمشي بلا ↻.
// إذا انمسح قسم بالغلط: منكمّل بآخر نسخة منيحة منو ومنكتب تنبيه بالسجل
const P_KEYS = { 1: "rules", 2: "back", 3: "group", 4: "color", 5: "real", 6: "hires", 7: "athlete", 8: "side" };
async function prompts() {
  const { pOK = {} } = await L("pOK"), got = {}, P = {}, miss = [];
  try {
    const buf = await (await fetch(chrome.runtime.getURL("prompts.txt"), { cache: "no-store" })).arrayBuffer();
    let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { t = new TextDecoder("windows-1256").decode(buf); } // المفكّرة ممكن تحفظو ANSI
    let cur = "";
    for (const ln of t.replace(/^\uFEFF/, "").split(/\r?\n/)) { const m = ln.match(/^\s*===\s*(\d)/); if (m) { cur = P_KEYS[m[1]] || ""; if (cur) got[cur] = ""; } else if (cur && !/^\s*#/.test(ln)) got[cur] += ln + "\n"; }
  } catch {}
  for (const k of Object.values(P_KEYS)) { P[k] = (got[k] || "").trim(); if (P[k].length < 15) { P[k] = pOK[k] || ""; miss.push(k); } }
  if (Object.values(P).some((v) => !v)) throw new Error("ملف prompts.txt ناقص أو مو موجود بمجلد الإضافة");
  if (!miss.length) await chrome.storage.local.set({ pOK: P }); else if (!prompts.warned) { prompts.warned = true; await log("⚠️ ملف prompts.txt ناقص فيه قسم — كمّلت بآخر نسخة منيحة منو"); }
  return P;
}
// (2.14.9) مين بيلبس المنتج أو بيستعملو: اسمو ومقاساتو بيوصلو لـ Gemini مع برومت الرياضي، والاسم الواضح (بناتي، نسائي، ولادي، محير، مايو) بيحسم.
// قبل كان يخمّن من الصورة بس، فطلعو بصور قديمة رجال لابسين فساتين بنات ومايوهات ولاد. مايوهات وأغراض سباحة الولاد والبنات: القطعة لحالها بلا ولا شخص
const whoIs = (x) => {
  const n = String((x && x.name) || "").replace(/\s+/g, " ").trim().slice(0, 120), z = (Array.isArray(x && x.sizes) ? x.sizes : []).join(", ").slice(0, 120), is = (r) => r.test(n);
  const man = is(/رجال|شباب/), girl = !man && is(/بنات|بنوت|[أا]ميرات/), lady = !man && !girl && is(/نسائ|نسوان|حريم|سيدات|ستات|حجاب|محجب|شرعي|بوركين|فيزون|لي[قغج]ن/), kid = !man && !lady && (girl || is(/ولاد|[أا]طفال|طفل|محير|صبيان/) || /سن[ةوي]|عمر/.test(z)); // المقاسات بالعمر (3-8 سنوات) = للولاد
  return { n, z, k: lady ? "lady" : kid && is(/مايو|سباح/) ? "swim" : girl ? "girl" : kid ? "kid" : man ? "man" : "" };
};
// (2.14.10) النسواني ومايوهات الولاد: بلا ولا شخص بكل الصور (الأساسية والألوان والواقعية كمان)، مو بس صورة الرياضي. الصورة الأصلية فيها ولد، فكان يضل
const soloFor = (x) => { const { k } = whoIs(x); return k === "lady" || k === "swim" ? `This is a ${k === "lady" ? "WOMEN'S product" : "CHILDREN'S swimming product"}: show NO person at all, even if the attached photo shows one: only the product itself (clothing: in its worn shape, as if on an invisible mannequin).` : ""; };
const whoFor = (x) => {
  const { n, z, k } = whoIs(x); if (!n) return "";
  return `PRODUCT INFO from the shop, only to decide who may wear or use it (never write it on the image): Arabic name «${n}»${z ? `, sizes: ${z}` : ""}. The photo is always right: if this name does not fit what the photo shows, ignore the name.`
    + (soloFor(x) ? " " + soloFor(x) : { girl: " This is a GIRLS' product: the person MUST be a girl child, modestly dressed, never a man and never a boy.", kid: " This is a product for BOYS («محير» means sizes for about 10 to 16 years old): the person MUST be a boy of that age, never an adult.", man: " This is a MEN'S product: the person is an adult man." }[k] || "");
};
// كل برومت بينبعت كامل لحالو (بالتعديل النص القديم بينشال كلو)
const promptOf = (P, base, t, n, x) => {
  const cnt = (s) => s.replaceAll("{COUNT}", String(n)), solo = soloFor(x) ? "\n" + soloFor(x) : "", rules = "\n\n" + P.rules + "\n" + P.back;
  if (t.k === "img") return base + rules + solo + (n > 1 ? "\n" + cnt(P.group) : "");
  if (t.side) return base + rules + solo + "\n" + P.side;
  if (t.color) {
    const c = t.color, box = Array.isArray(c.box) && c.box.length === 4 ? `, around this area [ymin,xmin,ymax,xmax] on a 0-1000 scale: [${c.box.join(",")}]` : "", who = `${c.name} (colour ${c.hex || c.name}${box})`;
    return base + rules + solo + "\n" + (P.color.includes("{COLOR}") ? cnt(P.color).replaceAll("{COLOR}", who) : cnt(P.color) + `\nONLY this colour: ${who}.`);
  }
  return { img2: P.real, img4: P.hires, img3: P.athlete }[t.k] + (t.k === "img3" ? whoFor(x) && "\n" + whoFor(x) : solo) + rules;
};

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
// (2.8) منبّه بالثانية على أقرب وقت بيرجع فيه حساب (مو بس فحص كل دقيقة)
async function armWake() {
  const now = Date.now(), A = await accts(), T = A.filter((a) => a.on !== false && a.pauseUntil > now).map((a) => a.pauseUntil);
  if (T.length) chrome.alarms.create("wake", { when: Math.min(...T) + 3000 }); else chrome.alarms.clear("wake");
}
async function pauseAcct(u, ms) { await accEdit((A) => { const a = A.find((x) => x.u === u); if (a) a.pauseUntil = Date.now() + ms; }); await armWake(); }
async function limitAcct(u, text) {
  let r = null;
  await accEdit((A) => { const a = A.find((x) => x.u === u); if (!a) return; a.limN = (a.limN || 0) + 1; r = limitUntil(text, a.limN); a.pauseUntil = r.at; a.limitAt = Date.now(); a.exact = r.how === "Gemini قال"; a.lim = 1; delete a.limPct; });
  await armWake();
  return r || { at: Date.now() + 3600e3, how: "تجربة" };
}
// (2.9) صاحب المتجر: «الإضافة عم تخمّن… فوت على كل حساب على سقف الاستخدام لتعرف الوقت الصحيح»:
// منفتح gemini.google.com/u/N/usage ومنقرا «سيتجدّد عند الساعة…» (والأسبوعي إذا خالص) بدل التخمين
async function readUsageOn(tabId, u) {
  const g = await openPage(tabId, `https://gemini.google.com/u/${u || 0}/usage`); if (!isAcct(g.path, u)) return null;
  const t0 = Date.now();
  while (Date.now() - t0 < 25000) { beat(); const r = await within(chrome.tabs.sendMessage(tabId, { t: "usage", doc: g.doc }), 8000).catch(() => null); if (r && r.ok && (r.pct != null || r.at)) return r; await sleep(700); }
  return null;
}
// (2.14) Gemini رفض يعمل صورة لأنو الحد خلص: الحساب بيرتاح لوقت التجديد، مهما كانت النسبة المكتوبة (بترفض بالـ 90% كمان لأنو الصورة الجاية ما بتوسع).
// قبل: إذا الصفحة كاتبة أقل من 100% كان يرتاح ساعة بالتخمين، و fixTimes تفتحو فوراً، فترتفع عليه منتجات ورا بعض على الفاضي
async function exactPause(u, k, text) {
  const r = await geminiTab(k).then((id) => readUsageOn(id, u)).catch(() => null), now = Date.now();
  const at = r && (r.wpct >= 100 && r.wat ? r.wat : r.at);
  if (at > now) {
    await accEdit((A) => { const a = A.find((x) => x.u === u); if (!a) return; a.pauseUntil = at + 60e3; a.exact = true; a.pct = r.pct; a.wpct = r.wpct; a.limitAt = now; a.lim = 1; a.limPct = r.pct; delete a.limN; });
    await armWake(); return { at: at + 60e3, how: r.wpct >= 100 ? "صفحة الاستخدام — السقف الأسبوعي" : "صفحة الاستخدام" };
  }
  return limitAcct(u, text); // ما قدرنا نقرا الصفحة: منرجع للوقت المكتوب بالجواب، أو تخمين
}
// بيصحّح كل الحسابات المرتاحة بالتخمين (أو كلها إذا all) من صفحة الاستخدام، بنافذة لحالها
async function fixTimes(all) {
  const A = await accts(), now = Date.now(), L2 = A.filter((a) => a.on !== false && (all || (a.pauseUntil > now && !a.exact && !a.bad && /* (2.17) حساب واقف لعطل مو لحد: قبل كانت صفحة الاستخدام تفكّ راحتو بكير */ !(now - (a.fixAt || 0) < 30 * 60_000))));
  if (!L2.length) return 0;
  const n = await helper(async (tabId) => {
    let n = 0;
    for (const a of L2) {
      await accEdit((B) => { const b = B.find((x) => x.u === a.u); if (b) b.fixAt = Date.now(); });
      const r = await readUsageOn(tabId, a.u).catch(() => null); if (!r) continue;
      const full = r.pct >= 100 || r.wpct >= 100, at = r.wpct >= 100 && r.wat ? r.wat : r.at; n++;
      await accEdit((B) => { const b = B.find((x) => x.u === a.u); if (!b) return; b.pct = r.pct; b.wpct = r.wpct; b.exact = true;
        const fresh = !b.lim || (b.limPct != null && r.pct != null && r.pct < b.limPct - 5); // ما في رفض من Gemini، أو العدّاد نزل = بلّشت حصة جديدة
        if (at && (full || !fresh)) b.pauseUntil = at + 60e3; else for (const k of ["pauseUntil", "limN", "lim", "limPct"]) delete b[k]; });
    }
    return n;
  });
  await armWake(); await syncPause();
  return n;
}
// الانتظار العام = أقرب وقت بيرجع فيه حساب، بس إذا كل الحسابات مرتاحة
async function syncPause() {
  const A = (await accts()).filter((a) => a.on !== false), now = Date.now();
  if (!A.length) return;
  const all = A.every((a) => a.pauseUntil > now), soon = Math.min(...A.map((a) => a.pauseUntil || 0));
  const v = await st(); if (!all) { if (v.pauseUntil) { await setSt({ pauseUntil: 0 }); run(); } } else await setSt({ pauseUntil: soon, msg: limMsg(A.length, soon) });
}
let okAny = 0; // آخر صورة زبطت بأي حساب: إذا قريبة، فالنت تمام والعطل بالحساب نفسو
async function okAcct(u) {
  const day = new Date().toDateString(); okAny = Date.now();
  await accEdit((A) => { const a = A.find((x) => x.u === u); if (!a) return; for (const k of ["limN", "lim", "limPct", "pauseUntil", "bad", "stuckN", "denyN"]) delete a[k]; a.okAt = okAny; if (a.okDay !== day) { a.okDay = day; a.okN = 0; } a.okN = (a.okN || 0) + 1; });
}
// ===== (2.15) حساب وقف ← رسالة واتس فوراً، وبيرجع لحالو لما يتصلّح =====
// صاحب المتجر 27/12: «بدي الحساب الجيميل يلي بيوقف فوراً تبعت واتس إنو وقف، مشان أنا صلحو». الحد العادي مو وقفة: بيرجع لحالو وما بينبعت عنو.
// a.bad = {w: السبب، at، note}. وlost = حسابات كانت عنا وما عاد إلها وجود بالمتصفح. الرسالة بتطلع مع أول دقّة منبّه (أقل من دقيقة)، فكذا حساب وقفو سوا = رسالة وحدة
const BAD = {
  login: ["طلع من تسجيل الدخول", "سجّل دخول من جديد"],
  newui: ["Google حوّلو على شكل Gemini الجديد، والإضافة لسا ما بتعرفو", "خبّر Claude ليضيف الشكل الجديد، أو حط حساب غيرو"],
  stuck: ["صفحتو ما عم تشتغل", "شوف إذا Google طالب شي (تأكيد أو موافقة)"],
  deny: ["Gemini عم يرفض يعملّو صور", "جرّب تعمل صورة بإيدك"],
};
const BAD_MIN = { login: 3600e3, stuck: 86400e3, deny: 86400e3, newui: 30 * 86400e3 }; // نفس الحساب ونفس السبب مرة تانية: ما بتنبعت رسالة جديدة قبل هالوقت
async function badAcct(u, w, note) { await accEdit((A) => { const a = A.find((x) => x.u === u); if (a && !(a.bad && a.bad.w === w)) a.bad = { w, at: Date.now(), note: String(note || "").replace(/\s+/g, " ").slice(0, 110) }; }); }
async function bump(u, k) { let n = 0; await accEdit((A) => { const a = A.find((x) => x.u === u); if (a) n = a[k] = (a[k] || 0) + 1; }); return n; }
const badText = (N, first, left) => { // N = [{e: الإيميل، u: رقمو، w: السبب، n: شو مكتوب عالصفحة}]، first = أول حساب بهالمتصفح (هيك صاحب المتجر بيعرف أي بروفايل)، left = كم واحد ضل شغّال
  const one = N.length === 1, a = N[0], W = [...new Set(N.map((x) => x.w))];
  if (!left && N.length > 2 && W.length === 1 && W[0] === "stuck") return `⚠️ ولا حساب Gemini عم يفتح${first ? ` بالمتصفح يلي أول حساب فيه ${first}` : ""}. الأغلب من الـ VPN أو النت، مو من الحسابات. لما يرجعو بتكمّل الإضافة لحالها.`;
  return [one ? `⚠️ حساب Gemini وقف: ${a.e}` : `⚠️ وقفو ${nAcc(N.length)} Gemini:`,
    ...(one ? [`السبب: ${BAD[a.w][0]}${a.n ? ` («${a.n}»)` : ""}.`] : N.map((x, i) => `${i + 1}. ${x.e}: ${BAD[x.w][0]}${W.length > 1 ? ` ← ${BAD[x.w][1]}` : ""}`)),
    first ? `المتصفح: ${one && a.e === first ? "يلي هالحساب أول واحد فيه" : `يلي أول حساب فيه ${first}`}.` : "",
    W.length > 1 ? "" : `الحل: ${W[0] === "newui" ? BAD.newui[1] : one ? `افتح ${/^يلي على/.test(a.e) ? "هالرابط بهالمتصفح" : `هالمتصفح على gemini.google.com/u/${a.u}/app`} و${BAD[a.w][1]}` : `افتح كل واحد فيهن و${BAD[W[0]][1]}`}.`,
    left ? `ضل شغّال بهالمتصفح: ${nAcc(left)}.` : "ما ضل ولا حساب شغّال بهالمتصفح.",
    W.some((w) => w !== "newui") ? "لما يتصلّح بيرجع يشتغل لحالو." : ""].filter(Boolean).join("\n");
};
async function tellBad() {
  const { on, lost = [], sent = {} } = await L(["on", "lost", "sent"]); if (!on) return;
  const now = Date.now(), A = (await accts()).filter((a) => a.on !== false), key = (e, w) => e + "|" + w;
  const nameless = (u) => `يلي على gemini.google.com/u/${u}/app`; // حساب كان طالع قبل ما نعرفو: ما منعرف إيميلو، بس مكانو
  const F = [...A.filter((a) => a.bad).map((a) => ({ u: a.u, e: a.email || nameless(a.u), w: a.bad.w, n: a.bad.note, at: a.bad.at })), ...lost.map((a) => ({ u: a.u, e: a.email || nameless(a.u), w: "login", at: a.at }))];
  const N = F.filter((x) => { const t = sent[key(x.e, x.w)] || 0; return x.at > t && now - t > BAD_MIN[x.w]; }); if (!N.length) return;
  const A0 = await auth(); if (!A0) return;
  const r = await post(A0.site || "https://ko-sport.online", A0.tok, "/api/wholesale/notify", { kind: "acct", text: badText(N, (A.find((a) => a.email) || {}).email || "", A.filter((a) => !a.bad).length) }).catch(() => null);
  if (!r || !r.ok || r.skipped) return; // ما وصلت: بتنعاد مع الدقّة الجاية
  for (const x of N) sent[key(x.e, x.w)] = now; for (const [k, t] of Object.entries(sent)) if (now - t > 40 * 86400e3) delete sent[k];
  await chrome.storage.local.set({ sent }); await log(`📲 بعتلك واتس: ${N.length === 1 ? "وقف حساب " + N[0].e : `وقفو ${nAcc(N.length)}`}`);
}
// مين الحساب رقم u بهالمتصفح؟ من الإضافة مباشرة، بلا ما تنفتح ولا نافذة. تحويل لرابط تاني = ما في حساب مسجّل دخول بهالرقم
const mailIn = (t) => { const c = {}; for (const e of t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) if (!/(google|gstatic|googleapis|example|sentry|w3)\./i.test(e)) c[e.toLowerCase()] = (c[e.toLowerCase()] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || ""; };
// (2.15.1) والتحويل نوعين: ما في حساب بهالرقم = بيرجّع على أول حساب. وحساب طالع من تسجيل الدخول = بيحوّل على صفحة الدخول (الإضافة ما إلها إذن عليها، فالطلب بيفشل): out
async function peek(u, light) { // light = بلا إيميل (بلا ما تنزل الصفحة كلها)
  const get = (redirect) => fetch(`https://gemini.google.com/u/${u}/app`, { credentials: "include", cache: "no-store", redirect, signal: AbortSignal.timeout(35_000) }), away = () => get("follow").then((r) => { r.body && r.body.cancel().catch(() => {}); return false; }, () => true);
  let r = await get("manual").catch(() => null); if (!r) return { ok: false };
  if (r.type === "opaqueredirect") {
    if (!(await away())) return { ok: true, here: false };
    await sleep(2500); r = await get("manual").catch(() => null); if (!r) return { ok: false }; // منتأكد مرتين: يمكن النت قطع بهاللحظة
    if (r.type === "opaqueredirect") return { ok: true, here: false, out: await away() };
  }
  if (!r.ok) return { ok: false, st: r.status };
  if (light) { r.body && r.body.cancel().catch(() => {}); return { ok: true, here: true }; }
  const email = mailIn(await r.text().catch(() => "")); return { ok: true, here: !!email, email, st: 200 };
}
// كل دقيقة (وهي بتقرر إيمت لازم): (1) حساب طلع وصاحب المتجر سجّل دخول فيه = بيرجع يشتغل. (2) انضاف حساب جديد بالمتصفح = بتلاقيه.
// (3) أول ما تشتغل، وبعدها كل ساعتين إذا فاضية: بتتأكد إنو كل الحسابات لسا مسجّلة (ويلي طالع من قبل ما نعرفو كمان)، وما بتستنى لوقت الشغل
async function mend() {
  const { on, lost = [], accts: A = [] } = await L(["on", "lost", "accts"]); if (!on || !A.length) return;
  const now = Date.now(), { mendAt = 0, wellAt = 0 } = await SS(["mendAt", "wellAt"]), out = A.filter((a) => a.on !== false && a.bad && a.bad.w === "login"), fresh = [...out.map((a) => a.bad.at), ...lost.map((a) => a.at)].some((t) => now - t < 2 * 3600e3);
  if (now - mendAt < (fresh ? 180_000 : 900_000)) return; await chrome.storage.session.set({ mendAt: now });
  let back = false, look = false; const gone = [], top = Math.max(...A.map((a) => a.u), ...lost.map((a) => a.u));
  for (const a of out) { const r = await peek(a.u); if (r.here && r.email === a.email) { back = true; await accEdit((B) => { const b = B.find((x) => x.email === a.email); if (b) for (const k of ["bad", "pauseUntil", "stuckN"]) delete b[k]; }); await log(`✅ رجع الحساب ${a.email}`); } else if (r.here) look = true; }
  // (2.15.3) أول حساب طالع؟ كل رقم ما في حساب بيتحوّل كمان لصفحة الدخول (كان يطلع «وقفو 10» وهنن 5). فالرقم يلي بعد آخر حساب منعرفو ما بينعدّ
  const p0 = await peek(0), maxU = Math.max(...A.map((a) => a.u)), real = (u) => p0.here || u < maxU;
  for (const a of lost) if (!a.email && p0.out && !real(a.u)) gone.push(a.u); else if (!A.some((b) => b.u === a.u)) { const r = await peek(a.u); if (r.here) look = true; else if (r.ok && !r.out && !a.email) gone.push(a.u); } // gone = انشال من المتصفح نهائياً
  if (!WIN.size && now - wellAt > 2 * 3600e3) { // بلا نوافذ مفتوحة = مو عم تعدّل صور هلق (RUN ما بينفع: بينحط كل دقيقة لو ما في شغل)
    const R = [], holes = [];
    for (let u = 0, miss = 0; u < 15 && (u <= top || miss < 2); u++) {
      const a = A.find((x) => x.u === u); if (a && (a.on === false || a.bad || now - (a.okAt || 0) < 2 * 3600e3)) continue;
      const r = u ? await peek(u, true) : await peek(0); if (a) R.push([a, r]); else if (r.here) look = true; else if (r.out) { if (!real(u)) miss++; else if (!lost.some((x) => x.u === u)) holes.push({ u, email: "", at: Date.now() }); } else if (r.ok) miss++;
    }
    const sure = R.some(([, r]) => r.here) || A.some((a) => now - (a.okAt || 0) < 2 * 3600e3); // في غيرو عم يفتح: النت والـ VPN تمام
    if (sure) for (const [a, r] of R) if (r.ok && !r.here) { await badAcct(a.u, "login"); await pauseAcct(a.u, 6 * 3600_000); await log(`⚠️ ${a.email || "الحساب " + a.u}: طلع من تسجيل الدخول`); }
    if (R.length ? R.some(([, r]) => r.ok) : true) await chrome.storage.session.set({ wellAt: now }); // النت مقطوع؟ بينعاد مع الفحص الجاي
    if (sure && holes.length) { const { lost: L2 = [] } = await L("lost"); await chrome.storage.local.set({ lost: [...L2, ...holes.filter((h) => !L2.some((x) => x.u === h.u))] }); }
  } else if (!look) { const r = await peek(top + 1); if (r.here && !A.some((a) => a.email === r.email)) look = true; }
  if (gone.length) { const { lost: L2 = [] } = await L("lost"); await chrome.storage.local.set({ lost: L2.filter((a) => a.email || !gone.includes(a.u)) }); }
  if (look) await scanAccts(); if (back || look) { await armWake(); await syncPause(); run(); }
}

// (2.14.3) صاحب المتجر: «ليش ما عم تقلب بين الحسابات بس يخلص الحد؟»: بعد التنزيل من جديد كانت تعرف أول حساب بس، لحد ما ينكبس «دوّر» و«ابدأ» بالإيد.
// هلق بتدوّر لحالها: أول تشغيل، ولما كل الحسابات يلي بتعرفها توصل للحد (يمكن انضاف حساب جديد)، ومع «ابدأ» إذا الكل مرتاح
const nAcc = (n) => (n === 1 ? "حساب واحد" : n === 2 ? "حسابين" : n <= 10 ? `${n} حسابات` : `${n} حساب`);
const limMsg = (n, t) => `${n === 1 ? "حساب Gemini الوحيد بهالمتصفح وصل" : `كل حسابات Gemini (${n}) وصلت`} للحد — برجع لحالي الساعة ${hhmm(t)}`;
let scanAt = 0, scanP = null;
const scanAccts = () => scanP || (scanP = lookAccts().finally(() => { scanP = null; }));
async function lookAccts() {
  scanAt = Date.now(); await chrome.storage.local.set({ acctTry: scanAt }); await setSt({ msg: "🔎 عم دوّر على حساباتك بـ Gemini…" });
  const out = [], holes = [], known = (await L("accts")).accts || [], n0 = known.length, last = Math.max(-1, ...known.map((a) => a.u)); let clean = true;
  // حساب حساب (مو كلهن بطلب واحد): النت البطيء ما عاد يضيّع يلي انلقى. 4 أرقام ورا بعض بلا حساب = خلصو (وبعد آخر رقم منعرفو: ممكن 4 حسابات بالنص طلعو سوا)
  const walk = async (ask) => { for (let u = 0, miss = 0; u < 15 && (miss < 4 || u <= last); u++) {
    let r = null; for (let i = 0; i < 2 && !(r && r.ok); i++) { beat(); r = await ask(u).catch(() => null); }
    if (!r || !r.ok) clean = false;
    if (r && r.ok && r.here && !out.some((a) => a.email && a.email === r.email)) { out.push({ u, email: r.email || "" }); miss = 0; } else if (r && r.out) holes.push(u); else miss++; // out = في حساب بهالرقم بس طالع من تسجيل الدخول
  } };
  const p0 = await peek(0); // (2.15) إذا الإضافة بتقدر تقرا الحسابات لحالها (بلا نافذة) فأسرع وما بيبيّن شي عالشاشة. وإلا من صفحة Gemini متل قبل
  if (p0.here || p0.out) { await walk(peek); if (p0.out) { const m = Math.max(last, ...out.map((a) => a.u)); holes.splice(0, holes.length, ...holes.filter((u) => u < m || known.some((a) => a.u === u))); } }
  else await helper(async (tabId) => { const g = await openPage(tabId, "https://gemini.google.com/app"); await walk((u) => within(chrome.tabs.sendMessage(tabId, { t: "acct", u, doc: g.doc }), 40_000)); }).catch(() => { clean = false; });
  if (out.length) {
    const { lost = [] } = await L("lost"); let gone = [];
    await accEdit((A) => {
      // نفس الحساب بيضل محتفظ بوقتو وبإعداداتو (مطفي، للصعب)، حتى لو تغيّر رقمو، أو كنا ما منعرف إيميلو. وحساب كان طالع ورجع: بيشتغل فوراً
      const B = out.map((n) => { const p = (n.email && (A.find((a) => a.email === n.email) || lost.find((a) => a.email === n.email))) || A.find((a) => a.u === n.u && !(a.email && n.email)); const b = { on: true, ...p, u: n.u, email: n.email || (p && p.email) || "" }; if (n.email && (b.at || (b.bad && b.bad.w === "login"))) for (const k of ["bad", "at", "pauseUntil", "stuckN"]) delete b[k]; return b; });
      const miss = A.filter((a) => a.email && !B.some((b) => b.email === a.email));
      if (!clean) { for (const a of miss) if (!B.some((b) => b.u === a.u)) B.push(a); } // في رقم ما قدرنا نقراه: منخلّي يلي منعرفهن
      else gone = miss.filter((a) => a.on !== false).map((a) => ({ ...a, bad: undefined, at: (a.bad && a.bad.w === "login" && a.bad.at) || Date.now() })); // كان عنا وما عاد إلو وجود: طلع من تسجيل الدخول أو انشال
      A.splice(0, A.length, ...B);
    });
    const keep = [...lost.filter((a) => !gone.some((g) => g.email && g.email === a.email)), ...gone].filter((a) => !out.some((o) => (a.email ? o.email === a.email : o.u === a.u)) && (holes.includes(a.u) || (a.email && Date.now() - a.at < 3 * 86400e3)));
    for (const u of holes) if (!keep.some((a) => a.u === u)) keep.push({ u, email: "", at: Date.now() });
    if (keep.length || lost.length) await chrome.storage.local.set({ lost: keep });
    await chrome.storage.local.set({ acctAt: Date.now() });
  }
  const A = await accts();
  if (out.length && A.length !== n0) await log(A.length > 1 ? `👥 لقيت ${nAcc(A.length)} Gemini — لما يخلص حد حساب بنتقل للتاني لحالي` : "👤 لقيت حساب Gemini واحد بس بهالمتصفح — سجّل دخول بحسابات تانية بـ gemini.google.com لحتى انتقل بيناتهن");
  await setSt({ msg: out.length ? `لقيت ${nAcc(out.length)}` : "ما قدرت شوف حسابات Gemini (النت أو الـ VPN؟)" });
  await armWake(); await syncPause(); // لقينا حساب فاضي: منشيل الانتظار ومنكمّل فوراً
  return A;
}
async function scanDue(force) {
  const { acctAt = 0, acctTry = 0 } = await L(["acctAt", "acctTry"]), now = Date.now();
  if (now - acctTry < (force ? 20_000 : 600_000)) return false;
  return !acctAt || (!!force && (await accts()).filter((a) => a.on !== false).every((a) => a.pauseUntil > now));
}

// ===== (2.15) بروفايلين سوا =====
// صاحب المتجر 27/12: «بدي الإضافة تعدّل من المتصفحين وما تنتظر، أنا حاطط كل 10 حسابات ببروفايل مختلف كرمال هيك».
// الموقع بيرجّع مع قائمة الشغل مين شغّال هلق من البروفايلات (live، بترتيب مين بلّش أول). كل واحد بياخد منتجات غير التاني (حجز الموقع).
// ومكان النوافذ لحالو: الأول عاليمين والتاني عاليسار. والرام 8: وقت الاتنين شغّالين كل واحد بنافذة، ولما واحد يخلص حدّو أو يتسكّر، التاني بيرجع لنافذتين فوراً
let LIVE = [];
const born = async () => { const { bornAt } = await SS("bornAt"); if (bornAt) return bornAt; const t = Date.now(); await chrome.storage.session.set({ bornAt: t }); return t; };
// (2.17) صاحب المتجر 28/12: «كل بروفايل يشتغل على حسابين بنفس الوقت، لازم يشتغلو 20 حساب»: نافذتين لكل بروفايل حتى لو التاني شغّال (4 سوا)
const room = () => MAXW;
// الدور عالحسابات كلها: يلي إلو أطول وقت ما اشتغل بياخد الأول. قبل كان ياخد أول حساب فاضي دايماً، فأول حسابين يخلصو حدهن والباقي قاعد
const usedAt = new Map(), turn = (busy) => (a, b) => (a.bad ? 1 : 0) - (b.bad ? 1 : 0) || (busy.get(a.u) || 0) - (busy.get(b.u) || 0) || Math.max(usedAt.get(a.u) || 0, a.useAt || 0) - Math.max(usedAt.get(b.u) || 0, b.useAt || 0) || a.u - b.u;
const took = (u) => { const t = Date.now(); usedAt.set(u, t); accEdit((A) => { const a = A.find((x) => x.u === u); if (a) a.useAt = t; }).catch(() => {}); };
async function slotNow() { const { slot } = await L("slot"), n = +slot || Math.max(0, LIVE.indexOf(await prof())) + 1; return Math.max(1, Math.min(4, n)); }

// ===== نوافذ Gemini: كل عامل إلو نافذة صغيرة لحالها (ظاهرة، فإيدج ما بينيّمها) =====
const HELP = 9; // نافذة مساعدة للأوقات والحسابات: ممنوع تلمس نوافذ الشغل (زر «دوّر» كان يفتح صفحتو بنافذة عم تشتغل)
const winMaking = new Map(), WIN = new Map(); // WIN = رقم النافذة → tabId (بالذاكرة أول، ومنسخة بالجلسة إذا الإضافة نامت)
const saveWins = () => chrome.storage.session.set({ wins: Object.fromEntries(WIN) }).catch(() => {});
function geminiTab(k) {
  if (winMaking.has(k)) return winMaking.get(k);
  const p = (async () => {
    if (!WIN.size) { const { wins = {} } = await SS("wins"); for (const [kk, id] of Object.entries(wins)) if (!WIN.has(+kk)) WIN.set(+kk, id); }
    const old = WIN.get(k); if (old) { try { await chrome.tabs.get(old); return old; } catch {} }
    // (2.11) بروفايل 1 (و3) على يمين الشاشة، بروفايل 2 (و4) على يسارها، والنوافذ جنب بعض من الطرف لجوّا. ?ko=1 = علامة لـ awake.js
    const sl = await slotNow();
    let wa = { left: 0, top: 0, width: 1366, height: 728 };
    try { const D = await chrome.system.display.getInfo(); const p = D.find((d) => d.isPrimary) || D[0]; if (p && p.workArea) wa = p.workArea; } catch {}
    const W0 = Math.max(340, Math.min(440, Math.floor(wa.width / 4))), H0 = Math.max(480, Math.min(720, wa.height - (sl > 2 ? 60 : 0)));
    const col = Math.min(k, 2), right = sl % 2 === 1;
    const opt = { url: "https://gemini.google.com/app?ko=1&kj=new", type: "popup", focused: false, width: W0, height: H0,
      left: right ? wa.left + wa.width - (col + 1) * W0 : wa.left + col * W0, top: wa.top + (sl > 2 ? 60 : 0) };
    const w = await chrome.windows.create(opt).catch(() => chrome.windows.create({ url: opt.url, type: "popup", focused: false, width: W0, height: H0 }));
    const id = w.tabs[0].id; try { await chrome.tabs.update(id, { autoDiscardable: false }); } catch {}
    WIN.set(k, id); await saveWins(); return id;
  })().finally(() => winMaking.delete(k));
  winMaking.set(k, p); return p;
}
async function dropWin(k) { const id = WIN.get(k); WIN.delete(k); HID.delete(id); await saveWins(); if (id) { try { const t = await chrome.tabs.get(id); await chrome.windows.remove(t.windowId); } catch {} } }
async function closeWins() {
  if (!WIN.size) { const { wins = {} } = await SS("wins"); for (const [kk, id] of Object.entries(wins)) WIN.set(+kk, id); }
  for (const k of [...WIN.keys()]) await dropWin(k);
}
let helperQ = Promise.resolve();
const helper = (fn) => { const p = helperQ.then(async () => { try { return await fn(await geminiTab(HELP)); } finally { await dropWin(HELP); } }); helperQ = p.catch(() => {}); return p; };

// بيفتح رابط Gemini وبيرجّع مفتاح الصفحة الجديدة. كل فتحة إلها رقم (kj) بالرابط، فرسالة متأخرة من الصفحة القديمة ما بتنحسب
let pageN = 0;
async function openPage(tabId, url, ms = 90_000) {
  const kj = Date.now().toString(36) + "-" + ++pageN; let got = null;
  const p = new Promise((res) => readyWait.set(tabId, (m) => { if (m.doc && (m.kj === kj || !m.kj)) res(m); })); // بلا رقم = Google حوّلنا لرابط تاني (الحساب مو موجود)
  try {
    await chrome.tabs.update(tabId, { url: `${url}?ko=1&kj=${kj}` }).catch(() => { throw E("نافذة Gemini تسكّرت", { acct: true, page: true }); });
    for (let t0 = Date.now(), away = 0; !got && Date.now() - t0 < ms; ) {
      beat();
      got = await Promise.race([p, sleep(3000).then(() => null)]);
      if (!got) { const m = await within(chrome.tabs.sendMessage(tabId, { t: "hello" }), 4000).catch(() => null); if (m && m.doc && m.kj === kj) got = m; }
      // (2.15) Google حوّلنا على صفحة تسجيل الدخول (الحساب طلع): قبل كنا نستنى دقيقة ونص ونقول «النت أو الـ VPN؟»، ونعيدها كل نص ساعة للأبد
      if (!got) { const t = await chrome.tabs.get(tabId).catch(() => null); away = t && t.status === "complete" && /^https:\/\/(accounts|consent|myaccount)\.google\.[a-z.]+\//.test(t.url || "") ? away + 1 : 0; if (away >= 2) throw E("الحساب طلع من تسجيل الدخول بهالمتصفح", { acct: true, gone: true }); }
    }
  } finally { readyWait.delete(tabId); }
  if (!got) throw E("صفحة Gemini ما فتحت (النت أو الـ VPN؟)", { acct: true, page: true });
  await sleep(2000); // الصفحة بتبيّن قبل ما تجهز تستقبل اللزق
  return got;
}
// الرابط لهالحساب؟ (إذا الحساب طلع من المتصفح، Google بترجّع /u/3 لأول حساب، وكنا نضل نرفع على حساب خالص)
const isAcct = (path, u) => { const m = String(path || "").match(/^\/u\/(\d+)\//); return u > 0 ? !!m && +m[1] === u : !m || m[1] === "0"; };

// (2.12) صورة Gemini المولّدة من عنوانها (lh3.googleusercontent.com…) بلا ما تنرسم بالصفحة
async function fetchImg(src) {
  try {
    if (/^data:image/.test(src)) return src;
    const u = /googleusercontent\.com/.test(src) ? src.replace(/=[swh]\d+[^/?#]*$/, "") + "=s0" : /lh3\.google\.com/.test(src) ? src.replace(/=[swh]\d+[^/?#]*(?=\?|$)/, "=s0") : src; // =s0 = الحجم الأصلي
    for (const url of u === src ? [src] : [u, src]) {
      const r = await fetch(url, { credentials: "include", signal: AbortSignal.timeout(120_000) }).catch(() => null);
      if (r && r.ok) { const b = await r.blob(); if (b.size > 5000 && /^image\//.test(b.type)) return `data:${b.type};base64,` + b64(await b.arrayBuffer()); }
    }
  } catch {}
  return "";
}
// (2.12.9) بصمة كل صورة انسحبت (16×16 بالألوان). إذا طلعت نفس صورة منتج تاني بالزبط، بتنرمى. بعد 2.14 ما لازم تصير أبداً، بس بتضل كحماية
const SEEN_H = []; // [{h, pid}]
async function dHash(dataUrl) {
  try { const bm = await createImageBitmap(await (await fetch(dataUrl)).blob()); const c = new OffscreenCanvas(16, 16), x = c.getContext("2d"); x.drawImage(bm, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(d[i], d[i + 1], d[i + 2]); return v; } catch { return null; }
}
const sameH = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length < 1.5; };
async function usedBefore(d, pid) {
  const h = await dHash(d); if (!h) return false;
  if (SEEN_H.some((o) => sameH(o.h, h))) return true; // نفس الصورة بالزبط: لمنتج تاني، أو لطلب سابق لنفس المنتج
  SEEN_H.push({ h, pid }); if (SEEN_H.length > 300) SEEN_H.splice(0, SEEN_H.length - 300); return false;
}

// ===== محادثة وحدة لكل منتج =====
// بتفتح محادثة جديدة وبترفع الصور مرة وحدة، وبترجّع first(نص) للرسالة الأولى و edit(نص) لتعديلها. h.beat = نبضة (بتجدّد حجز المنتج)
async function openChat(me, h, k, acct, images, pid) {
  const u = acct.u || 0, n = images.length, tag = "ko" + Math.random().toString(36).slice(2, 10); // tag = اسم ملفات هالمحادثة
  const C = { sent: false }, seen = new Set(); let tabId = 0, D = "", conv = "";
  const ask = async (m) => { // كل أمر معو مفتاح الصفحة يلي فتحناها: إذا الصفحة تبدّلت، gemini.js بيرفضو
    if (!live(me)) throw E("انلغت", { dead: true });
    const r = (await within(chrome.tabs.sendMessage(tabId, { ...m, doc: D }), 20_000).catch(() => null)) || {};
    if (r.moved) throw E("صفحة Gemini تبدّلت بنص الشغل", { acct: true, moved: true });
    if (!r.doc && r.ok === undefined && !(await chrome.tabs.get(tabId).catch(() => null))) throw E("نافذة Gemini تسكّرت", { acct: true, page: true });
    if (r.doc && r.hid !== undefined) seeHid(tabId, r.hid);
    return r;
  };
  const until = async (fn, ms) => { for (const t0 = Date.now(); ; ) { const v = await ask({ t: "state" }); if (v.doc && fn(v)) return v; if (Date.now() - t0 > ms) return null; await h.beat(); await sleep(300); } };
  const open = async (path) => {
    tabId = await geminiTab(k); const g = await openPage(tabId, `https://gemini.google.com/u/${u}${path}`); D = g.doc;
    if (g.email && acct.email && g.email !== acct.email.toLowerCase() && Date.now() - scanAt > 6 * 3600e3) { scanAt = Date.now(); scanAccts().catch(() => {}); } // ترتيب الحسابات تغيّر بالمتصفح: منحدّث القائمة لحالنا
    if (!isAcct(g.path, u)) throw E("هالحساب ما عاد مسجّل دخول بهالمتصفح — سجّل دخولو واكبس «🔎 دوّر على الحسابات»", { acct: true, gone: true });
  };
  const paste = async () => {
    const [r] = await within(chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", args: [images, tag], func: async (imgs, tag) => {
      const ed = document.querySelector("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]") || document.querySelector('[data-test-id="prompt-input"][contenteditable="true"]'); if (!ed) return "no-editor";
      const dt = new DataTransfer();
      for (let i = 0; i < imgs.length; i++) { const b = await (await fetch(imgs[i])).blob(); dt.items.add(new File([b], `${tag}-${i ? "logo" : "product"}.jpg`, { type: b.type || "image/jpeg" })); }
      ed.focus();
      return ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })) ? "not-ready" : "taken";
    } }), 30_000).catch((e) => [{ result: "err " + (e && e.message) }]);
    return r && r.result;
  };
  const ours = (v) => v.previews === n && v.names.every((x) => !x || x.startsWith(tag)); // بس صورنا نحنا بخانة الكتابة
  for (let round = 0; ; round++) { // إذا طلعت صور زيادة أو مو إلنا، منفتح محادثة جديدة
    await open("/app");
    if (!n) { // (2.16) نص بس بلا صور مرفقة (صور الدراسات): منفتح الخانة ومنكمّل على طول
      let ve = await until((v) => v.editor, 15_000);
      for (let i = 0; !ve && i < 8; i++) { await ask({ t: "poke" }); ve = await until((v) => v.editor, 12_000); if (!ve && i > 1 && (await ask({ t: "state" })).alt) throw E("Google حوّلت هالحساب على واجهة Gemini الجديدة، والإضافة لسا ما بتعرفها", { acct: true, newui: true }); }
      if (!ve) throw E("ما لقيت خانة الكتابة بـ Gemini (يمكن الحساب مو مسجّل دخول)", { acct: true, stuck: true });
      if (ve.out) throw E("الحساب طلع من تسجيل الدخول بهالمتصفح", { acct: true, gone: true });
      if (ve.limit) throw E("الحساب وصل للحد: " + ve.limit.slice(0, 120), { limit: true, text: ve.limit });
      if (ve.previews || ve.typed) { await ask({ t: "clear" }); await until((v) => !v.previews && !v.typed, 8000); }
      break;
    }
    let v0 = await until((v) => v.editor, 15_000);
    for (let i = 0; !v0 && i < (round ? 4 : 8); i++) { // (2.14.7) واجهة تانية: الخانة بتنفتح بكبسة
      await ask({ t: "poke" }); v0 = await until((v) => v.editor, 12_000);
      if (!v0 && i > 1 && (await ask({ t: "state" })).alt) throw E("Google حوّلت هالحساب على واجهة Gemini الجديدة، والإضافة لسا ما بتعرفها", { acct: true, newui: true });
    }
    if (!v0 && round < 1) { await log("🔄 صفحة Gemini طوّلت لتحمّل (النت بطيء؟) — عم حدّثها"); continue; }
    if (!v0) throw E("ما لقيت خانة الكتابة بـ Gemini (يمكن الحساب مو مسجّل دخول)", { acct: true, stuck: true });
    if (!v0.awake && !openChat.warned) { openChat.warned = true; log("⚠️ نافذة Gemini ممكن توقف إذا تغطّت — شغّل إيدج من ملف KO-Edge.bat"); }
    if (v0.out) throw E("الحساب طلع من تسجيل الدخول بهالمتصفح", { acct: true, gone: true });
    if (v0.limit) throw E("الحساب وصل للحد: " + v0.limit.slice(0, 120), { limit: true, text: v0.limit }); // (2.6) من الشريط، قبل ما نرفع شي
    if (v0.previews || v0.typed) { await ask({ t: "clear" }); if (!(await until((v) => !v.previews && !v.typed, 8000)) && round < 2) continue; } // مسودة قديمة: قبل كنا نفكّرها صورنا ونكمّل عليها
    // «not-ready» = خانة الكتابة بيّنت، بس Gemini لسا عم يحمّل باقي الصفحة وما حدا استلم اللزق. على نت بطيء (3g) هالشي بياخد دقايق،
    // وقبل 2.14.4 كنا نستسلم بعد دقيقة ونحسبها عطل بالحساب. هلق: لحد 3 دقايق، بعدها منحدّث الصفحة مرة، وبعدها بس الحساب بيرتاح
    let last = "";
    for (let a = 0, t1 = Date.now(); ; a++) {
      if (a && (await ask({ t: "state" })).previews > 0) break; // في صور وصلت: ما منلزق مرة تانية أبداً
      if (a === 2 || a === 12) { try { const t = await chrome.tabs.get(tabId); await chrome.windows.update(t.windowId, { focused: true }); await sleep(300); } catch {} }
      last = await paste();
      if (last === "taken") break; // Gemini قبل اللزق: منستنى بس، بلا إعادة
      if (await until((w) => w.previews > 0, 3000)) break;
      if (Date.now() - t1 > (round ? 90_000 : 180_000)) break;
      await sleep(a < 6 ? 1500 : 4000);
    }
    if (!(await until((v) => v.previews >= n, last === "taken" ? 45_000 : 3000))) {
      if (last !== "taken" && round < 1) { await log("🔄 صفحة Gemini ما خلصت تحميل (النت بطيء؟) — عم حدّثها"); continue; }
      throw E("Gemini ما قبل الصور (" + last + ")", { acct: true, stuck: last !== "taken" });
    }
    const v1 = await until((v) => !v.uploading, 300_000); // منستنى الرفع يخلص فعلاً
    if (!v1) throw E("رفع الصور لـ Gemini طوّل أكتر من 5 دقايق (النت؟)", { acct: true });
    if (ours(v1)) break;
    if (round >= 2) throw E(`خانة Gemini فيها ${v1.previews} صور بدل ${n}`, { acct: true, page: true });
  }
  const write = async (t, text) => { // منكتب النص ومنتأكد إنو وصل كلو
    const len = text.replace(/\s+/g, "").length;
    for (let i = 0; i < 3; i++) { const r = await ask({ t, text }); if (r.ok && r.n > len * 0.95 && r.n < len * 1.05) return; await sleep(800); }
    throw E("النص ما انكتب كامل بـ Gemini", { acct: true });
  };
  // منستنى الجواب لهالطلب بالزات (رقم جواب جديد + نفس نص الرسالة + نفس المحادثة)، ومنسحب صورتو
  const result = async (old, text) => {
    const want = sig(text); let t0 = Date.now(), pend = 0, words = 0, lim = 0, miss = 0, dead = 0, back = 0;
    const reopen = async (why) => { back++; await log(`🔄 ${why} — عم افتح نفس المحادثة من جديد`); await open("/app/" + conv); old = { rid: 0, q: old.q }; t0 = Date.now(); pend = words = lim = miss = 0; };
    for (;;) {
      await sleep(800); await h.beat();
      let v; try { v = await ask({ t: "state" }); } catch (e) { if (!(e.page || e.moved) || !conv || back > 2) throw e; if (e.page) await dropWin(k); await reopen(e.message); continue; } // النافذة تسكّرت أو تحدّثت: الصورة محفوظة بالمحادثة، منرجع إلها بلا ما نرفع المنتج مرة تانية
      const now = Date.now();
      if (!v.doc) { // الصفحة ما عم ترد (المتصفح نيّمها؟): دقيقة وربع، وبعدها نافذة جديدة على نفس المحادثة. قبل 2.14.6 كانت تستنى لحد 20 دقيقة
        dead = dead || now; if (now - dead < 75_000) continue;
        dead = 0; if (!conv || back > 2) throw E("صفحة Gemini ما عم ترد", { acct: true, page: true });
        await dropWin(k); await reopen("صفحة Gemini نايمة"); continue;
      }
      dead = 0;
      if (v.conv && !conv) conv = v.conv;
      if (v.conv && v.conv !== conv) throw E("المحادثة تبدّلت بنص الشغل", { acct: true });
      if (!(v.rid && v.rid !== old.rid && (!v.q || v.q === want || v.q !== old.q))) { // لسا ما إجا جواب لهالطلب
        if (now - t0 > (back ? 45_000 : 240_000)) { if (conv && back < 4) await reopen("الجواب لسا ما بيّن"); else throw E("Gemini ما جاوب على الرسالة", { acct: true }); } // بعد إعادة الفتح: الجواب ممكن يكون خلص بالخلفية وما بيّن بهالصفحة
        continue;
      }
      if (v.busy) { if (now - t0 > 600_000) throw E("Gemini طوّل أكتر من 10 دقايق", { acct: true }); pend = words = lim = 0; continue; }
      if (v.img && !seen.has(v.src)) {
        await sleep(500);
        const g = await ask({ t: "grab", rid: v.rid, src: v.src }), d = g.ok ? g.dataUrl || (await fetchImg(g.src || "")) : "";
        if (d) { seen.add(v.src); if (await usedBefore(d, pid)) throw E("Gemini رجّع صورة انسحبت قبل", { skip: true }); return d; }
        if (++miss > 8) { if (conv && back < 2) await reopen("ما قدرت اسحب الصورة"); else throw E("ما قدرت اسحب الصورة من Gemini", { acct: true }); }
        continue;
      }
      if (v.pend) { // انعملت ولسا عم تنزل من Google
        pend = pend || now; if (now - pend > 75_000) { if (conv && back < 2) await reopen("الصورة انعملت بس ما نزلت"); else throw E("الصورة انعملت بس ما نزلت (النت بطيء؟)", { acct: true }); }
        continue;
      }
      if (v.limAns || v.limit) { if (++lim >= 3) throw E("الحساب وصل للحد: " + (v.limit || v.text).replace(/\s+/g, " ").slice(0, 120), { limit: true, text: v.limit + " " + v.text }); continue; }
      words = words || now;
      if (now - words > (v.text.length > 20 ? 20_000 : 60_000)) {
        if (conv && back < 1) { await reopen("الجواب طلع بلا صورة"); continue; } // على نت بطيء: ممكن الصورة انعملت وما لحقت تبيّن، فمنتأكد من نفس المحادثة قبل ما نحسبها فشل
        throw E("Gemini ما رجّع صورة: " + v.text.replace(/\s+/g, " ").slice(0, 160), { skip: true });
      }
    }
  };
  // أول رسالة: السكربت مع الصورتين
  C.first = async (text) => {
    await write("type", text);
    const v0 = await until((v) => v.send && !v.uploading && !v.busy, 120_000); if (!v0) throw E("زر الإرسال ما اشتغل", { acct: true });
    if (!ours(v0)) throw E("صور الرسالة مو صور هالمنتج", { acct: true });
    for (let i = 0; ; i++) {
      await ask({ t: "send" }); C.sent = true; // من هون ممكن ينصرف رصيد
      if (await until((v) => v.queries > v0.queries || v.busy || !v.previews, 60_000)) break; // على نت بطيء Gemini بيقبل الكبسة وبيضل النص مكانو لدقيقة ونص (قستها 25/12): منستنى، والكبسة الزيادة ما بتبعت مرتين
      if (i >= 4) throw E("الرسالة ما انبعتت", { acct: true });
    }
    return result({ rid: 0, q: "" }, text);
  };
  // الصور التانية: منكبس «تعديل» على نفس الرسالة، منشيل النص القديم ومنحط الجديد. الصورتين المرفوعتين بيضلّو،
  // والجواب الجديد بينعمل من الصورة الأصلية (مو من الصورة المعدّلة)، وما بيرتفع ولا شي من جديد
  C.edit = async (text) => {
    const v0 = await until((v) => v.rid && !v.busy && v.conv === conv, 60_000); if (!v0) throw E("Gemini لسا مشغول", { acct: true });
    let open = null;
    for (let a = 0; a < 3 && !open; a++) { await ask({ t: "editOpen" }); open = await until((v) => v.editing, 6000); }
    if (!open) throw new Error("ما لقيت زر «تعديل» على الرسالة بـ Gemini");
    await write("editType", text);
    if (!(await until((v) => v.editSubmit, 15_000))) throw new Error("زر «تعديل» (الإرسال) ما اشتغل");
    for (let i = 0; ; i++) { await ask({ t: "editSubmit" }); if (await until((v) => !v.editing, 60_000)) break; if (i >= 3) throw E("التعديل ما انبعت", { acct: true }); }
    return result({ rid: v0.rid, q: v0.q }, text);
  };
  return C;
}

// ===== التشغيل: تشغيلة وحدة بس =====
let RUN = null, runN = 0; // RUN = التشغيلة الحالية {beat: آخر خطوة، free: حجوزات المنتجات يلي عم تشتغل}
const live = (me) => RUN === me;
function stopRun() { const r = RUN; RUN = null; if (r) for (const f of [...r.free]) f(); } // العمّال بيوقفو مع أول خطوة (live)، والمنتجات بتنفكّ لغيرهن
function run(force) {
  if (RUN && force && Date.now() - RUN.beat > 90_000) stopRun(); // علقت: «ابدأ» بتفكّها
  if (RUN) { if (force) setSt({ msg: "⏳ شغّالة هلق — ناطرة Gemini يخلص الصورة الحالية" }); return RUN.p; }
  const id = ++runN, me = (RUN = { id, nonce: NONCE + "-" + id, beat: Date.now(), free: new Set() }); // ⚠️ بينحط هون فوراً، بلا أي await قبلو: هيك مستحيل تبلّش تشغيلتين
  const keep = setInterval(() => chrome.storage.session.set({ aliveAt: Date.now() }).catch(() => {}), 20_000); // بيخلّي الإضافة صاحية طول ما في شغل
  me.p = runOnce(me, force).catch((e) => (live(me) ? setSt({ msg: "خطأ: " + String((e && e.message) || e) }) : null)).finally(() => { clearInterval(keep); if (RUN === me) RUN = null; });
  return me.p;
}
// (2.14.4) «كمّل بأي وقت بس يرجع الليمت»: طول ما في شغل أو ناطرين حساب يرجع، اللابتوب ما بينام من قلة الحركة (الشاشة بتنطفي عادي).
// لما يخلصو الصور أو ينكبس «وقّف» بيرجع ينام متل العادة
const keepAwake = (on) => { try { if (on) chrome.power.requestKeepAwake("system"); else chrome.power.releaseKeepAwake(); } catch {} };
async function runOnce(me, force) {
  if (!(await L("on")).on) { keepAwake(false); if (force) await setSt({ msg: "الإضافة موقّفة" }); return; }
  // (2.17) الإضافة صارت تعرف شكل Gemini الجديد: يلي كان مرتاح يوم بسببو بيرجع فوراً (مرة وحدة مع كل نسخة)
  if ((await L("uiV")).uiV !== VER) { await chrome.storage.local.set({ uiV: VER }); await accEdit((A) => { for (const a of A) if (a.bad ? a.bad.w === "newui" : a.lim && !a.exact) /* مرتاح بالتخمين: منعيد التجربة، وإذا عن جد وصل للحد بيرجع يرتاح لوقتو */ for (const k of ["bad", "pauseUntil", "stuckN", "lim", "limN"]) delete a[k]; }); await syncPause(); }
  const A0 = await auth();
  if (!A0) {
    return setSt({ msg: (await askPanel()) ? "سجّل دخول بلوحة التحكم المفتوحة، وببلّش لحالي" : "افتح لوحة التحكم (ko-sport.online/admin) وسجّل دخول مرة وحدة، وببلّش لحالي" });
  }
  if ((await scanDue(force)) && (await online())) await scanAccts(); // قبل فحص الانتظار: حساب جديد = منكمّل فوراً
  if (!live(me)) return;
  const s0 = await st(); if (s0.pauseUntil && Date.now() < s0.pauseUntil) { keepAwake(true); if (force) await setSt({ msg: s0.msg || "ناطرة رصيد Gemini" }); return; }
  if (force) await setSt({ msg: "▶️ بلّشت — عم دوّر على صور ناطرة تعديل…" });
  try { await runBatch(me, A0.site || "https://ko-sport.online", A0.tok); }
  catch (e) {
    if (A0.ek && e && (e.http === 401 || /كلمة السر غلط/.test(e.message))) { await chrome.storage.local.remove(["ek", "ekSite"]); await setSt({ msg: "مفتاح الإضافة انلغى — افتح لوحة التحكم مرة وحدة لتاخد مفتاح جديد" }); }
    else throw e;
  }
}

// محاولات كل منتج: {المفتاح: {n, until, v, miss}}. المفتاح = رقم المنتج، أو الرقم + ":x" للصور الزيادة. محفوظة، فما بتنتسى إذا تسكّر المتصفح
// (2.14.12) v = نسخة الإضافة: نسخة جديدة يعني العطل ممكن يكون تصلّح، فالانتظار القديم بينلغى والمنتج بينعاد فوراً. miss = الصور يلي كانت ناقصة وقتها
let TRIES = null;
const VER = chrome.runtime.getManifest().version;
const triesLoad = async () => { if (!TRIES) TRIES = (await L("tries")).tries || {}; for (const [k, v] of Object.entries(TRIES)) if (v.v !== VER || Date.now() - (v.at || 0) > 4 * 86400e3) delete TRIES[k]; };
const triesSave = () => chrome.storage.local.set({ tries: TRIES });

// (2.10) صاحب المتجر بيسكّر شاشة اللابتوب والـ VPN ممكن يفصل: قبل كل دفعة منتأكد إنو Gemini واصل، وإلا منستنى (الفحص كل دقيقة) بلا ما نحسب ولا منتج فاشل
// (2.15.3) تحويل = النت واصل: أول حساب طالع من تسجيل الدخول، فـ Google بيحوّل على صفحة الدخول. كانت تنحسب «النت مقطوع» والبروفايل كلو يوقف مع إنو باقي حساباتو شغّالة
async function online() {
  try { const r = await fetch("https://gemini.google.com/app", { method: "GET", cache: "no-store", credentials: "include", redirect: "manual", signal: AbortSignal.timeout(25_000) }); return r.type === "opaqueredirect" || r.ok || r.status < 500; } catch { return false; }
}
async function runBatch(me, S, tok) {
  if (!(await online())) return setSt({ msg: "📡 Gemini مو واصل (النت أو الـ VPN مقطوع؟) — برجع جرّب لحالي كل دقيقة" });
  const by = await prof(), ver = chrome.runtime.getManifest().version, CLAIM = "/api/wholesale/claim", SAVE = "/api/wholesale/set-ed";
  const diag = (o) => post(S, tok, "/api/wholesale/extlog", { v: ver, ...o }).catch(() => {});
  // رسالة واتساب لصاحب المتجر (الموقع بيبعتها، ومرة وحدة كل نص ساعة لنفس النوع بالأكتر)
  const notify = async (kind, text) => { const { nAt = {} } = await L("nAt"); if (Date.now() - (nAt[kind] || 0) < 30 * 60_000) return; nAt[kind] = Date.now(); await chrome.storage.local.set({ nAt }); await post(S, tok, "/api/wholesale/notify", { kind, text }).catch(() => {}); };
  // صاحب المتجر 25/12: «إذا فيه أشكال أو ألوان اعمل كل لون بصورة». كانت مطفية من الأول، فمنشغّلها مرة وحدة بكل بروفايل (وبيقدر يطفيها من القائمة)
  if (!(await L("hardOn")).hardOn) await chrome.storage.local.set({ hardOn: 1, doHard: true });
  const { par = 2, doHard = true } = await L(["par", "doHard"]);
  await triesLoad(); await prompts(); // إذا الملف ناقص منوقف هون، قبل ما نرفع شي

  // القائمة: بس المنتجات يلي بدها شغل (?work=1)، مو كل الجملة
  let items = [], base = "", total = 0, edN = 0, listAt = 0, listP = null;
  const refresh = (force) => {
    if (listP) return listP; if (!force && Date.now() - listAt < 45_000) return null;
    return (listP = (async () => {
      const j = await api(S, tok, `/api/wholesale?work=1&p=${by}&t0=${await born()}`); items = j.items || []; listAt = Date.now(); LIVE = Array.isArray(j.live) ? j.live.map(String) : [];
      total = j.total != null ? j.total : items.length; edN = j.done != null ? j.done : items.filter((x) => x.ed).length;
      const b = String((j.cfg || {}).prompt || "").trim();
      if (b) { if (b !== base) chrome.storage.local.set({ base: b }); base = b; } else if (!base) base = (await L("base")).base || ""; // نسخة محفوظة إذا الموقع ما رجّع السكربت
    })().finally(() => { listP = null; }));
  };
  const cols = (x) => (x.colors || []).map((c, i) => ({ ...c, i })).filter((c) => c.name);
  const multi = (x) => cols(x).length > 1;
  const nm = (x) => x.name || x.id;
  const work = new Set(), rest = new Map(), busyN = new Map(), errN = new Map(); // work = عم ينشغل هلق، rest = تأجيل قصير بالذاكرة، errN = أعطال متتالية لكل حساب
  const snooze = (key, ms) => rest.set(key, Date.now() + ms);
  const off = (key) => (rest.get(key) || 0) > Date.now() || ((TRIES[key] || {}).until || 0) > Date.now();
  // منتج ارتفع وما كمّل: 10 دقايق، بعدها ساعتين، بعدها يوم. هيك ما بيرتفع نفس المنتج ورا بعض
  const failed = async (key, x) => { const n = ((TRIES[key] || {}).n || 0) + 1; TRIES[key] = { n, v: VER, at: Date.now(), until: Date.now() + [600e3, 7200e3, 86400e3][Math.min(n, 3) - 1], ...(key.endsWith(":x") ? { miss: need(x).map((q) => q.k) } : {}) }; await triesSave(); };
  const fine = async (key) => { if (TRIES[key]) { delete TRIES[key]; await triesSave(); } };
  // الصور الناقصة لمنتج معدّل. nox وhid = صاحب المتجر حذفها، ما ترجع تنعمل. اللون الناقص بس إذا «عدّل كمان الصور يلي فيها كذا لون» شغّال
  const need = (x) => {
    const no = new Set([...(Array.isArray(x.nox) ? x.nox : []), ...(Array.isArray(x.nog) ? x.nog : []), ...(Array.isArray(x.hid) ? x.hid : [])]); // nog = الموقع رفضها 3 مرات
    return [...(doHard && multi(x) ? cols(x).filter((c) => !c.img || c.img === x.orig).map((c) => ({ k: "c" + c.i, color: c })) : []), { k: "img2" }, { k: "img4" }, { k: "img3" }, ...(Array.isArray(x.sides) ? x.sides : []).slice(0, 3).map((u, i) => ({ k: "img" + (5 + i), side: u }))]
      .filter((t) => !no.has(t.k) && (t.color || !x[t.k]));
  };
  const todoOf = () => items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && !work.has(x.id) && !off(x.id) && (doHard || !multi(x)));
  // (2.14.12) شو لازم ينعمل هلق: صاحب المتجر كبس «أعد تصميم» على صورة ومعها صورة تانية من نفس المنتج عم تستنى (لحد يوم)؟ الجديدة بتبلّش فوراً، والعالقة بتضل ناطرة
  const due = (x) => { const t = TRIES[x.id + ":x"], N = need(x); return t && t.until > Date.now() ? N.filter((q) => !(t.miss || [q.k]).includes(q.k)) : N; };
  const extraOf = () => items.filter((x) => x.ed && !x.job && !work.has(x.id) && !((rest.get(x.id + ":x") || 0) > Date.now()) && due(x).length);
  const deferred = () => (doHard ? 0 : items.filter((x) => !x.ed && multi(x)).length);
  const isHard = (x) => multi(x) || !!TRIES[x.id];
  const backSoon = () => items.some((x) => [x.id, x.id + ":x"].some((k) => { const u = Math.max(rest.get(k) || 0, (TRIES[k] || {}).until || 0) - Date.now(); return u > 0 && u < 3 * 3600_000; })); // منتج مؤجّل وبيرجع قريب: ما منخلّي اللابتوب ينام قبلو

  await fixTimes(false).catch(() => {}); // الحسابات المرتاحة بالتخمين: منجيب وقتها الصحيح
  await refresh(true);
  if (!base) return setSt({ msg: "ما في سكربت محفوظ بقسم الجملة: اكتب السكربت واكبس «احفظ السكربت»" });
  const first = todoOf().length + extraOf().length;
  keepAwake(!!first || backSoon());
  if (!first) { const d = deferred(), w = items.filter((x) => off(x.id) || off(x.id + ":x")).length; await setSt({ left: 0, done: edN, total, msg: `✅ ما في صور ناطرة${w ? ` — ${w} منتج ما زبط، بيرجع ينعاد لحالو بعد شوي` : ""}${d ? ` — ${d} فيها كذا لون (مأجّلة)` : ""}` }); if (((await SS("studyAt")).studyAt || 0) > Date.now() || (await L("studiesOff")).studiesOff) return closeWins(); } // (2.17) ما في جملة؟ منكمّل لصور الدراسات. قبل كانت توقف هون، فالدراسات ما تنعمل إلا بعد شغل جملة والحسابات قاعدة
  if (!live(me)) return;

  const logo = await shrink(await asDataUrl(S + "/brand/ws-logo.png?v=1").catch(() => ""), 512, 0.92).catch(() => "");
  const NW = first ? Math.max(1, Math.min(MAXW, +par || 2, first)) : 0;
  let doneNow = 0, stop = false, began = false;

  // حجز المنتج: بيتجدّد كل 3 دقايق طول ما عم نشتغل عليه، وبينفك إذا ما كمّلنا
  const hold = (x, extra) => {
    const h = { extra, at: Date.now() }, body = () => ({ id: x.id, by, nonce: me.nonce, ...(h.extra ? { extra: true } : {}) });
    h.beat = async () => { me.beat = Date.now(); if (me.beat - h.at < 180_000) return; h.at = me.beat; const r = await post(S, tok, CLAIM, { ...body(), renew: true }).catch(() => null); if (r && r.taken) throw E("المنتج صار عند متصفح تاني", { lost: true }); };
    h.free = () => { me.free.delete(h.free); return post(S, tok, CLAIM, { ...body(), release: true }).catch(() => {}); };
    h.done = () => me.free.delete(h.free);
    me.free.add(h.free); return h;
  };
  const claim = async (x, extra, key) => {
    const r = await post(S, tok, CLAIM, { id: x.id, by, nonce: me.nonce, v: ver, ...(extra ? { extra: true } : {}) }).catch(() => ({})); // v: الموقع ما بيعطي شغل لنسخة قبل 2.14
    if (r.ok) { if (!began) { began = true; log(`⚡ بلّشت بـ ${NW} نوافذ`); } return true; }
    snooze(key, r.taken ? 6 * 60_000 : 60_000); return false; // متصفح تاني أخدو أو خلص قبل
  };
  const save = (body) => again(async () => {
    if (!live(me)) throw E("انلغت", { dead: true });
    try { return await post(S, tok, SAVE, { ...body, by, nonce: me.nonce }); } catch (e) { if (e.j && e.j.taken) e.lost = true; throw e; }
  });
  const NAMES = { img2: "واقعية", img3: "رياضي", img4: "دقة عالية", img5: "الجهة التانية", img6: "الجهة التانية", img7: "الجهة التانية" };
  const said = (ks) => { const c = ks.filter((k) => /^c\d/.test(k)).length, L2 = [...new Set(ks.map((k) => NAMES[k]).filter(Boolean))]; return [c ? `${c} ألوان` : "", ...L2].filter(Boolean).join(" + "); };
  // حفظ الصور الزيادة (وصور الألوان). بيرجّع أسماء يلي انحفظ
  const saveMore = async (x, got) => {
    const ks = Object.keys(got); if (!ks.length) return [];
    const colors = {}, pics = {}; for (const k of ks) if (/^c\d/.test(k)) colors[k.slice(1)] = got[k]; else pics[k] = got[k];
    const r = await save({ id: x.id, extra: true, ...pics, colors }), bad = Object.keys(r.bad || {});
    if (bad.length) { await log(`🚫 ${nm(x)}: ${bad.map((k) => `${said([k])} ${{ other: "طلعت لمنتج تاني", woman: "فيها امرأة", price: "عليها سعر", person: "الشخص مو مناسب للمنتج" }[r.bad[k]] || "ما مرقت بالفحص"}`).join("، ")} — رميتها، وبترجع تنعمل`); await diag({ step: "pic-rejected", id: x.id, err: JSON.stringify(r.bad).slice(0, 150) }); }
    const ok = ks.filter((k) => !bad.includes(k)); for (const k of ok) if (/^c\d/.test(k)) { const c = (x.colors || [])[+k.slice(1)]; if (c) c.img = got[k]; } else x[k] = got[k]; // يلي انحفظ ما عاد ناقص، بلا ما نستنى القائمة تتحدّث
    return ok;
  };
  let whyN = 0; // (2.14.4) وصف الصفحة لأول 4 أعطال بكل تشغيلة: لنعرف السبب من السجل بلا ما نشوف الشاشة
  const onErr = async (e, x, key, acct, who, k, chat) => {
    const m = String((e && e.message) || e), sent = !!(chat && chat.sent);
    if (!live(me) || (e && e.dead)) return;
    if (e && e.lost) { snooze(key, 6 * 60_000); return log(`↪ ${nm(x)}: ${m}`); }
    if (e && e.limit) { const r = await exactPause(acct.u, k, e.text); await diag({ step: "limit", id: "u" + acct.u, err: `${r.how} | ${e.text}`.slice(0, 200) }); return log(`⏸ ${who} وصل للحد — برجع جرّبو الساعة ${hhmm(r.at)} (${r.how})`); }
    if (e && e.gone) { await badAcct(acct.u, "login"); await pauseAcct(acct.u, 6 * 3600_000); if (Date.now() - scanAt > 3600_000) scanAccts().catch(() => {}); return log(`⚠️ ${who}: ${m}`); } // طلع من المتصفح: رسالة واتس، ومنحدّث القائمة، و mend بترجّعو أول ما يسجّل دخول
    if (e && e.acct && !(await online())) { stop = true; return log("📡 النت أو الـ VPN انقطع — ناطر ليرجع، وبكمّل لحالي"); } // الفحص كل دقيقة، وولا حساب ولا منتج بينحسب عليه شي
    if (e && e.newui) { await badAcct(acct.u, "newui"); await pauseAcct(acct.u, 24 * 3600_000); await log(`⚠️ ${who}: ${m} — بيرتاح يوم`); return diag({ step: "newui", u: acct.u, id: x.id, err: `u${acct.u} واجهة Gemini الجديدة` }); } // (2.14.8) كان يتجرّب كل نص ساعة على الفاضي، ومع كل مرة رسالة «وصلت للحد»
    if (e && e.page) await dropWin(k); // النافذة علقت: منفتح وحدة جديدة
    if (sent || !(e && e.acct)) await failed(key, x); // انبعتت الرسالة (انصرف رصيد) أو العطل بالمنتج: بيستنى دورو
    if (e && e.acct) { // عطل بالحساب أو بالصفحة: 3 مرات ورا بعض = الحساب بيرتاح نص ساعة
      const n = (errN.get(acct.u) || 0) + 1; errN.set(acct.u, n); await log(`⚠️ ${who}: ${m} (${nm(x)})`);
      if (n >= 3 || e.stuck) { errN.delete(acct.u); await pauseAcct(acct.u, 30 * 60_000); await log(`⏸ ${who} علق — بيرتاح نص ساعة`);
        if ((await bump(acct.u, "stuckN")) > 1 || Date.now() - okAny < 20 * 60_000) { const w = e.page ? null : await within(chrome.tabs.sendMessage(WIN.get(k), { t: "why" }), 8000).catch(() => null); await badAcct(acct.u, "stuck", w && w.L ? w.L[w.L.length - 1].replace(/^صفحة: /, "") : m); } } // غيرو زابط هلق (يعني النت تمام)، أو علق مرتين = العطل منو
      await diag({ step: "acct-err", u: acct.u, id: x.id, err: `u${acct.u} ${m}`.slice(0, 200) });
      if (whyN < 4 && !e.page) { whyN++; const w = await within(chrome.tabs.sendMessage(WIN.get(k), { t: "why" }), 8000).catch(() => null); for (const s of (w && w.L) || ["الصفحة ما جاوبت"]) for (let i = 0; i < s.length; i += 66) await diag({ step: "page", id: "u" + acct.u, err: s.slice(i, i + 66) }); }
    } else {
      await log(`❗ ${nm(x)}: ${m}`); await diag({ step: "fail", id: x.id, err: m.slice(0, 200) });
      if (e && e.skip && !(await accts()).some((a) => a.u === acct.u && a.bad) && (await bump(acct.u, "denyN")) >= 4) { await badAcct(acct.u, "deny", m.replace(/^Gemini ما رجّع صورة: /, "")); await pauseAcct(acct.u, 3 * 3600_000); await log(`⏸ ${who}: رفض 4 منتجات ورا بعض — بيرتاح 3 ساعات`); }
    }
    await sleep(3000);
  };
  const srcOf = async (u) => { const s = await again(async () => shrink(await asDataUrl(S + u), 1536, 0.88), 3); return logo ? [s, logo] : [s]; };

  // بيعمل قائمة صور ورا بعض وبيحطهن بـ got: كل يلي من الصورة الأصلية بمحادثة وحدة (أول رسالة وبعدها «تعديل»)،
  // وكل جهة تانية (من الواتساب) بمحادثة لحالها من صورتها هي. j = {chat} المحادثة المفتوحة (إذا في)
  // (2.14.11) منتج خلصت صورتو الأساسية وناقصو واقعية أو دقة عالية أو رياضي: منشتغل على صورتنا النضيفة، مو على صورة المورّد.
  // صورة المورّد معتمة وعليها سعر وكرتونة وأوقات امرأة، فكان Gemini يخترع قطعة تانية من نفس النوع أو يرجّع الامرأة. الألوان من صورة المورّد (مكان كل لون محسوب عليها)
  const clean = (x) => (x.ed && x.img && x.orig && x.img !== x.orig ? x.img : "");
  const shoot = async (j, h, k, acct, x, list, got) => {
    const n = cols(x).length; let miss = null;
    for (const t of [...list.filter((t) => !t.side), ...list.filter((t) => t.side)]) {
      const p = promptOf(await prompts(), base, t, n, x), from = t.side || (!t.color && clean(x)) || x.orig || x.img; let d;
      try {
        if (!j.chat || j.from !== from) { j.chat = null; j.chat = await openChat(me, h, k, acct, await srcOf(from), x.id); j.from = from; d = await j.chat.first(p); } else d = await j.chat.edit(p);
      } catch (e) { if (!e.skip || list.length < 2) throw e; miss = miss || e; continue; } // Gemini ما عمل هالصورة بالذات: منكمّل الباقي بنفس المحادثة، وهي بترجع تنعمل بعدين
      got[t.k] = await upload(S, tok, d);
    }
    if (miss) throw miss;
  };
  // منتج جديد: الأساسية بتنحفظ فوراً، وبعدها باقي صورو
  const doMain = async (x, acct, who, k) => {
    if (!(await claim(x, false, x.id))) return;
    const h = hold(x, false), from = x.orig || x.img, j = { chat: null }, got = {}; let saved = false, err = null;
    try {
      await shoot(j, h, k, acct, x, [{ k: "img" }], got);
      await save({ id: x.id, img: got.img, orig: from, edp: hash(base), colors: {}, more: true }); // more = الصور الزيادة لسا عم تنعمل هون، ما حدا ياخدهن
      delete got.img; saved = true; h.extra = true; h.at = Date.now(); doneNow++; edN++; snooze(x.id, 10 * 60_000); errN.delete(acct.u); await fine(x.id); await okAcct(acct.u);
      const y = { ...x, orig: from, img2: "", img3: "", img4: "", img5: "", img6: "", img7: "", colors: (x.colors || []).map((c) => ({ ...c, img: "" })) }, todo = need(y);
      try { await shoot(j, h, k, acct, y, todo, got); } catch (e) { err = e; if (e.dead || e.lost) throw e; } // يلي خلص بينحفظ، والناقص بيكمّل بعدين
      const ok = await saveMore(y, got);
      if (Object.keys(got).length) h.done(); else await h.free();
      await log(`✅ ${nm(x)}${ok.length ? " + " + said(ok) : ""}${ok.length < todo.length ? ` (ناقص ${todo.length - ok.length}، بيكمّلو بعدين)` : ""} — ${who}`);
      if (err) { await diag({ step: "extra-miss", id: x.id, err: String(err.message).slice(0, 160) }); await onErr(err, y, x.id + ":x", acct, who, k, j.chat); }
      else if (ok.length < todo.length) await failed(x.id + ":x", y); else await fine(x.id + ":x");
      snooze(x.id + ":x", 3 * 60_000); // القائمة بتتأخر لتتحدّث
    } catch (e) { await h.free(); await onErr(e, x, saved ? x.id + ":x" : x.id, acct, who, k, j.chat); }
  };
  // منتج معدّل ناقصو صور
  const doExtra = async (x, acct, who, k) => {
    const key = x.id + ":x"; if (!(await claim(x, true, key))) return;
    const h = hold(x, true), todo = due(x), j = { chat: null }, got = {}; let err = null;
    try {
      try { await shoot(j, h, k, acct, x, todo, got); } catch (e) { err = e; if (e.dead || e.lost || !Object.keys(got).length) throw e; }
      const ok = await saveMore(x, got); h.done();
      if (ok.length) { doneNow++; errN.delete(acct.u); await okAcct(acct.u); await log(`➕ ${nm(x)}: ${said(ok)} — ${who}`); }
      if (err) await onErr(err, x, key, acct, who, k, j.chat); else if (ok.length < todo.length) await failed(key, x); else if (!need(x).length) await fine(key); // ضل صورة عالقة؟ بتضل ناطرة دورها
      snooze(key, 3 * 60_000);
    } catch (e) { await h.free(); await onErr(e, x, key, acct, who, k, j.chat); }
  };
  const worker = async (k) => {
    while (!stop && live(me)) {
      if (k >= room()) { // (2.15) بروفايل تاني شغّال: نافذة وحدة لكل واحد. هالعامل بيرتاح (ونافذتو بتتسكّر) لحد ما يفضى المكان. بلا نبضة، مشان ما يغطّي على عامل علقان
        if (WIN.has(k)) await dropWin(k);
        if (!todoOf().length && !extraOf().length && !work.size) break;
        await sleep(3000); await Promise.resolve(refresh(false)).catch(() => {}); continue;
      }
      me.beat = Date.now();
      if (UPD || !(await L("on")).on) { stop = true; break; }
      await Promise.resolve(refresh(false)).catch(() => {});
      const A = await accts(), now = Date.now(), anyHard = A.some((a) => a.on !== false && a.hard);
      const free = (hard) => A.filter((a) => a.on !== false && !(a.pauseUntil > now) && (!doHard || !anyHard || !!a.hard === !!hard));
      const pick = (hard) => free(hard).sort(turn(busyN))[0] || null; // الأقل شغل أول، وبعدها بالدور
      // ⚠️ الاختيار والحجز بلا أي await بيناتهن: هيك ما في نافذتين بياخدو نفس المنتج
      let job = null;
      for (const x of todoOf()) { const a = pick(isHard(x)); if (a) { job = { x, a }; break; } }
      if (!job && !todoOf().length) for (const x of extraOf()) { const a = pick(false) || pick(true); if (a) { job = { x, a, extra: true }; break; } } // كل المنتجات خلصت: منزيد الصور
      if (job) { work.add(job.x.id); busyN.set(job.a.u, (busyN.get(job.a.u) || 0) + 1); took(job.a.u); }
      const ex = todoOf().length ? 0 : extraOf().length, left = todoOf().length + ex + work.size, d = deferred();
      await setSt({ left, done: edN, total, msg: left ? `⚡ شغّال${LIVE.length > 1 ? ` سوا مع ${LIVE.length - 1 === 1 ? "المتصفح التاني" : LIVE.length - 1 + " متصفحات"}، ${Math.min(NW, room()) === 1 ? "بنافذة" : "بنافذتين"}` : ` بـ ${NW} نوافذ`}… ${ex ? "عم زيد الصور الناقصة — " : ""}باقي ${left}${d ? ` (و${d} فيها كذا لون مأجّلة)` : ""}` : `✅ خلصو الصور${d ? ` — باقي ${d} فيها كذا لون (مأجّلة)` : ""}` });
      if (!job) {
        if (!todoOf().length && !extraOf().length && !work.size) break;
        if (!free(true).length && !free(false).length && !work.size) {
          if (scanP || Date.now() - Math.max(scanAt, (await L("acctAt")).acctAt || 0) > 15 * 60_000) { await scanAccts(); continue; } // قبل ما نقول «الكل خلص»: في حساب جديد، أو حساب ما قدرنا نقراه أول مرة؟
          const soon = Math.min(...A.filter((a) => a.on !== false).map((a) => a.pauseUntil || Infinity)), back = isFinite(soon) ? soon : now + 3600_000;
          const nA = A.filter((a) => a.on !== false).length;
          await setSt({ pauseUntil: back, msg: limMsg(nA, back) });
          if (LIVE.length < 2) await notify("limit", `⏸ إضافة صور الجملة: ${nA === 1 ? "حساب Gemini وصل للحد، وهو الوحيد المسجّل بهالمتصفح (سجّل دخول بحسابات تانية لحتى انتقل بيناتهن)" : `كل حسابات Gemini (${nA}) وصلت للحد`}. خلصت ${doneNow} منتج بهالدفعة، وبترجع تكمّل لحالها الساعة ${hhmm(back)}. باقي ${todoOf().length + extraOf().length} منتج.`);
          stop = true; await closeWins(); break; // كل الحسابات مرتاحة: منسكّر النوافذ لنريّح الرام، وبترجع تنفتح لحالها
        }
        await sleep(3000); continue;
      }
      const { x, a } = job, who = a.email || "u/" + a.u;
      try { await (job.extra ? doExtra : doMain)(x, a, who, k); }
      catch (e) { if (live(me)) await log("❗ " + String((e && e.message) || e)); await sleep(2000); }
      finally { work.delete(x.id); busyN.set(a.u, Math.max(0, (busyN.get(a.u) || 1) - 1)); }
    }
  };
  // (2.16) صور الدراسات: بس بعد ما تخلص صور الجملة (أولوية الجملة دايماً). ببلاش من نفس حسابات Gemini.
  // الموقع (/api/studies/ext-next) بيعطي دراسة ناقصة صورة + وصف إنكليزي، منولّد الصورة بـ Gemini ومنرجّعها
  // (/api/studies/ext-img) يلي بيفحصها (ممنوع نساء/ولاد/عُري). معزولة كلياً: أي عطل هون ما بيوقف شغل الجملة.
  // (2.17) نافذتين سوا، وكل وحدة بحساب، وبالدور على كل الحسابات. وحساب طالع أو على شكل جديد بينتبهلو هون كمان
  const studyPass = async (k) => {
    try {
      if (UPD || !(await L("on")).on) return;
      if (todoOf().length || extraOf().length) return; // لسا في جملة — الجملة الأولوية
      if ((await L("studiesOff")).studiesOff) return; // مفتاح إيقاف اختياري من اللوحة/الكونسول
      if (((await SS("studyAt")).studyAt || 0) > Date.now()) return;
      if (k) await sleep(4000); // مو بنفس اللحظة: ما يطلعلهن نفس الدراسة
      let did = 0;
      for (let guard = 0; guard < 8 && live(me) && !stop; guard++) {
        if (todoOf().length || extraOf().length) break; // إجت صور جملة جديدة: رجاع للجملة
        if (guard && !k) await Promise.resolve(refresh(true)).catch(() => {}); // بيبيّن للموقع وللبروفايل التاني إنو هالبروفايل شغّال، وبيشوف إذا إجت جملة
        const now = Date.now();
        let job; try { job = await api(S, tok, `/api/studies/ext-next?p=${by}-${k}`); } catch { break; }
        if (!job || !job.job) { await chrome.storage.session.set({ studyAt: Date.now() + 20 * 60_000 }); break; } // ما في دراسة ناقصة صورة: منسأل كمان بعد ثلث ساعة، مو كل دقيقة
        const acct = (await accts()).filter((a) => a.on !== false && !(a.pauseUntil > now)).sort(turn(busyN))[0];
        if (!acct) break; // كل الحسابات مرتاحة
        busyN.set(acct.u, (busyN.get(acct.u) || 0) + 1); took(acct.u);
        const J = job.job;
        await setSt({ msg: `🔬 عم جيب صور الدراسات الناقصة (${did})…` });
        const h = { beat: async () => { me.beat = Date.now(); } };
        const prompt = `Create a realistic, photorealistic professional stock photograph of ${J.q}.` + (J.s ? ` It must clearly show: ${J.s}.` : "") + ` Natural lighting, sharp focus, high detail, true-to-life. Not a drawing, not a cartoon, no text. If any person appears, ONLY an adult man — absolutely no women, no girls, no boys, no children, and no nudity. No text, no watermark, no logo. Horizontal 3:2 framing.`;
        try {
          const chat = await openChat(me, h, k, acct, [], "study:" + J.id);
          const d = await chat.first(prompt);
          const up = await again(async () => post(S, tok, "/api/studies/ext-img", { id: J.id, img: d }), 2);
          if (up && up.ok) { did++; await okAcct(acct.u); await log(`🔬 صورة دراسة انحطّت ✅`); }
          else await diag({ step: "study-reject", id: J.id, reason: (up && up.reason) || "?" }); // انرفضت بالفحص (نساء/ولاد/ما بتبيّن)
        } catch (e) {
          if (e.limit) { const r = await exactPause(acct.u, k, e.text || e.message); await log(`⏸ الحساب ${acct.u} وصل للحد — برجع جرّبو الساعة ${hhmm(r.at)} (${r.how})`); await diag({ step: "limit", id: "u" + acct.u, err: `${r.how} | ${e.text || e.message}`.slice(0, 200) }); } // بنفس النافذة: قبل كانت تفتح نافذة تالتة
          else if (e.gone || e.newui) { await badAcct(acct.u, e.gone ? "login" : "newui"); await pauseAcct(acct.u, (e.gone ? 6 : 24) * 3600_000); }
          else await diag({ step: "study", id: J.id, err: String((e && e.message) || e).slice(0, 160) });
        } finally { busyN.set(acct.u, Math.max(0, (busyN.get(acct.u) || 1) - 1)); }
      }
      if (did) await log(`🔬 خلص: ${did} صورة دراسة هالدفعة`);
    } catch (e) { try { await diag({ step: "studyPass", err: String((e && e.message) || e).slice(0, 160) }); } catch {} }
  };

  await Promise.all(Array.from({ length: NW }, (_, k) => worker(k)));
  if (!live(me)) return;
  await Promise.resolve(refresh(true)).catch(() => {});
  if (!todoOf().length && !extraOf().length) await Promise.all(Array.from({ length: Math.max(1, Math.min(MAXW, +par || 2)) }, (_, k) => studyPass(k))); // (2.16) وقت فراغ الجملة: صور الدراسات
  if (!live(me)) return;
  await Promise.resolve(refresh(true)).catch(() => {});
  if (!todoOf().length && !extraOf().length) { keepAwake(backSoon()); await closeWins(); if (!first) await setSt({ msg: "✅ ما في صور ناطرة" }); }
  if (doneNow) await log(`🏁 خلصت هالدفعة: ${doneNow} منتج`);
  if (doneNow && !todoOf().length && !extraOf().length) { const d = deferred(); await notify("done", `✅ إضافة صور الجملة خلصت: انعدّل ${doneNow} منتج بهالدفعة${d ? `، وباقي ${d} فيهن كذا لون (مأجّلين)` : ""}.`); }
}
