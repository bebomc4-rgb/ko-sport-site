// KO SPORT — تعديل صور الجملة بـ Google Flow (1.2.0)
// لكل منتج: صورة المنتج + الشعار ← Flow ← الصورة المعدّلة بترجع للموقع (بنفس سكربت قسم الجملة).
// الموديل: Nano Banana 3 أول شي؛ لما تخلص حصّتو بالحساب ← Nano Banana 2.1؛ لما يخلصو التنين ← الحساب يلي بعدو.
// الحصة بترجع بعد 24 ساعة من أول صورة (صفحة مساعدة Flow)، فالحساب/الموديل بيرتاح 24 ساعة من لحظة ما وصل للحد.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const L = (k) => chrome.storage.local.get(k);
const SS = (k) => chrome.storage.session.get(k);
const DAY = 24 * 3600_000;
const MODELS = [["nb3", "Nano Banana 3"], ["nb21", "Nano Banana 2.1"]];

// ===== الحالة والسجل =====
const st = async () => (await L("st")).st || {};
const setSt = async (p) => { const v = { ...(await st()), ...p, at: Date.now() }; await chrome.storage.local.set({ st: v }); return v; };
const log = async (line) => { const v = await st(); await setSt({ log: [new Date().toLocaleTimeString("ar-SY") + " — " + line, ...(v.log || [])].slice(0, 50) }); };
// (0.3) كل خطوة بتبيّن بالإضافة وبتنبعت لسجل الموقع، لحتى نعرف وين علقت
let STEPDIAG = null;
const step = async (t) => { await setSt({ msg: t, stepAt: Date.now() }); if (STEPDIAG) STEPDIAG({ step: "s", t }); };

// ===== (0.4) تشخيص من بعيد: صاحب المتجر طلب «حط شي تعرف فيه سبب الخطأ بلا ما كل شوي ننزّل إضافة جديدة» =====
// 1) نبضة لسجل الموقع (extlog، step: hb) أول ما تصحى الإضافة، وكل ما تغيّرت الحالة، وكل 5 دقايق: النسخة، الحالة، الحساب، نافذة Flow ورابطها، آخر خطأ
// 2) أي خطأ بالإضافة (حتى يلي ما انمسك) بينبعت للسجل مع مكانو
// 3) remote.json بالريبو (raw.githubusercontent.com، الإضافة بتقراه كل دقيقة): أنماط الأزرار (sel) بتنعدّل من بعيد، و«probe» بيطلب فحص الواجهة
const REMOTE = "https://raw.githubusercontent.com/bebomc4-rgb/ko-sport-site/master/flow-extension/remote.json";
let RC = {};
async function remote() {
  try { const r = await fetch(REMOTE + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" }); if (r.ok) { RC = await r.json(); await chrome.storage.local.set({ rc: RC }); } }
  catch { if (!RC.rev) RC = (await L("rc")).rc || {}; }
  return RC;
}
async function report(o) {
  const A = await auth().catch(() => null); if (!A) return;
  await fetch(A.site + "/api/wholesale/extlog", { method: "POST", headers: { authorization: "Bearer " + A.tok, "content-type": "application/json" }, body: JSON.stringify({ v: chrome.runtime.getManifest().version, flow: 1, ...o }) }).catch(() => {});
}
async function snapshot() {
  const { on, cur, project, tabId, st: S0 = {} } = await L(["on", "cur", "project", "tabId", "st"]);
  let tab = null; if (tabId) { const t = await chrome.tabs.get(tabId).catch(() => null); if (t) { const w = await chrome.windows.get(t.windowId).catch(() => ({})); tab = { url: (t.url || t.pendingUrl || "").slice(0, 160), status: t.status, discarded: t.discarded, win: w.type, min: w.state }; } }
  const { lockAt = 0 } = await SS("lockAt");
  return { on: !!on, msg: S0.msg || "", age: S0.stepAt ? Math.round((Date.now() - S0.stepAt) / 1000) : null, cur: cur || "", project: (project || "").slice(0, 160), tab, lock: lockAt ? Math.round((Date.now() - lockAt) / 1000) : 0, rc: RC.rev || 0, log: (S0.log || []).slice(0, 4) };
}
async function beat(why) {
  const s = await snapshot(), key = s.on + "|" + s.msg + "|" + (s.tab && s.tab.url), { hb = {} } = await L("hb");
  if (why === "tick" && hb.key === key && Date.now() - (hb.at || 0) < 5 * 60_000) return;
  await chrome.storage.local.set({ hb: { key, at: Date.now() } });
  await report({ step: "hb", why, ...s });
}
self.addEventListener("error", (e) => { report({ step: "err", err: String(e.message || e.error || e).slice(0, 300), where: (e.filename || "").split("/").pop() + ":" + (e.lineno || 0) }); });
self.addEventListener("unhandledrejection", (e) => { const r = e.reason; report({ step: "err", err: String((r && r.message) || r).slice(0, 300), stack: String((r && r.stack) || "").slice(0, 400) }); });

const hhmm = (t) => new Date(t).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });
let PROF = "";
const prof = async () => { if (PROF) return PROF; const { prof: p } = await L("prof"); PROF = p || "flow-" + Math.random().toString(36).slice(2, 8); if (!p) await chrome.storage.local.set({ prof: PROF }); return PROF; };
// (0.6) النونس كان يتغيّر كل ما تنام الإضافة وتصحى (كل دقيقة تقريباً)، فكانت تحجز المنتج وبعدين تلاقيه «محجوز» من حالها 10 دقايق. هلق ثابت
let NONCE = "";
async function nonce() { if (NONCE) return NONCE; const { nonce: n } = await L("nonce"); NONCE = n || ((self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); if (!n) await chrome.storage.local.set({ nonce: NONCE }); return NONCE; }

// ===== الدخول للموقع (نفس الإضافة القديمة: مفتاح إضافة من اللوحة) =====
async function getExtKey(tok, site) {
  const { ek, ekSite } = await L(["ek", "ekSite"]); if (ek && ekSite === site) return;
  try {
    const r = await fetch(site + "/api/wholesale/extkey", { method: "POST", headers: { authorization: "Bearer " + tok, "content-type": "application/json" }, body: JSON.stringify({ name: "Edge Flow " + (await prof()) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.key) { await chrome.storage.local.set({ ek: j.key, ekSite: site }); await log("🔑 أخدت مفتاح الإضافة — ما عاد لازم تفتح اللوحة"); }
  } catch {}
}
async function auth() { const { ek, ekSite } = await L(["ek", "ekSite"]); if (ek) return { tok: ek, site: ekSite }; const { tok, site } = await SS(["tok", "site"]); return tok ? { tok, site } : null; }
async function api(S, tok, path, opt = {}) {
  const r = await fetch(S + path, { ...opt, headers: { authorization: "Bearer " + tok, ...(opt.body && typeof opt.body === "string" ? { "content-type": "application/json" } : {}), ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "الموقع رد " + r.status); return j;
}
const post = (S, tok, path, body) => api(S, tok, path, { method: "POST", body: JSON.stringify(body) });
const hash = (t) => { let h = 5381; for (const ch of String(t)) h = (h * 33 + ch.codePointAt(0)) >>> 0; return h.toString(36); };
function b64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function asDataUrl(url, cred) { const r = await fetch(url, cred ? { credentials: "include" } : {}); if (!r.ok) throw new Error("ما قدرت جيب الصورة (" + r.status + ")"); return `data:${r.headers.get("content-type") || "image/jpeg"};base64,` + b64(await r.arrayBuffer()); }
async function shrink(dataUrl, max, q) {
  try {
    const b = await (await fetch(dataUrl)).blob(), bmp = await createImageBitmap(b);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); if (k >= 1 && b.size < 900000) return dataUrl;
    const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return "data:image/jpeg;base64," + b64(await (await c.convertToBlob({ type: "image/jpeg", quality: q })).arrayBuffer());
  } catch { return dataUrl; }
}
async function upload(S, tok, dataUrl) { const blob = await (await fetch(dataUrl)).blob(); return (await api(S, tok, "/api/images", { method: "POST", body: blob, headers: { "content-type": blob.type || "image/jpeg" } })).url; }

// نفس قواعد الإضافة القديمة (الصورة الأساسية)
const RULES = "\n\nRules: keep the product itself exactly the same (shape, colours, logos, printed text, proportions). REMOVE any price, model/article number, size list or other text written ON THE PHOTO (stickers, captions, overlays) that is not printed on the product itself: the final image must show NO price and NO model number. The SECOND attached image is the shop logo (KO SPORT): put it small in the BOTTOM-LEFT corner, copied exactly (same letters, shape and colours) — never a dragon or any other logo. REALISM (very important): it must look like a real, ultra-sharp, high-resolution commercial product photograph taken with a real DSLR camera (85mm lens, soft studio lighting): crisp fine detail, true material textures (stitching, fabric weave, leather grain, metal, rubber, print), natural soft shadows and reflections, accurate real-world colours. NOT an illustration, cartoon, painting, 3D render, plastic or airbrushed look, no over-smoothing, no glow, no AI look. Return exactly ONE square image (1:1), no text answer.";
const TINT = "\nBACKGROUND: a very light, soft, subtle pastel tint of a vivid colour that matches the product's main colour (red product = light red, green = light green, blue = light blue, orange = light orange, etc.). Clean and lively, not busy; the product stands out.";
// نفس سكربتات الإضافة القديمة (extension/bg.js): صورة لكل لون، واقعية، دقة عالية، رياضي
const COLOR = (c, n) => `\nThis photo shows the same product in ${n} colours. Make the image of ONLY the ${c.name} one${c.hex ? " (colour " + c.hex + ")" : ""}${Array.isArray(c.box) && c.box.length === 4 ? `, around this area [ymin,xmin,ymax,xmax] on a 0-1000 scale: [${c.box.join(",")}]` : ""}; show that single piece alone, not the other colours.\nBACKGROUND: a very light, soft, subtle pastel tint matching THIS piece's colour. Clean and lively, not busy; the product stands out.`;
const ATHLETE = "Make a realistic lifestyle sports photograph: a fit adult MALE athlete (a man only — absolutely no women or girls anywhere in the image) using the product from the FIRST attached photo exactly the way it is meant to be used: wearing it if it is clothing, shoes, gloves or protective gear; playing, training or exercising with it if it is equipment. The PRODUCT is the main focus: large, sharp, well lit, clearly visible and EXACTLY the same as in the photo (same shape, design, colours, logos, printed text, proportions). The person and the background are secondary (the face may be partly out of frame or softly out of focus). Real sports setting that fits the product (pitch, gym, court, boxing ring, track…)." + RULES;
const HIRES = "Make an ultra-high-resolution, extremely detailed catalogue photo of the product from the FIRST attached photo, in the same clean style as a main product image (background: a very light, soft pastel tint matching the product's main colour), but from a DIFFERENT camera angle or product position (for example a three-quarter view, slightly rotated, side view or top-down). Do NOT change the product itself in any way: same shape, design, colours, logos, printed text and proportions." + RULES;
const REAL = "Make a realistic, photo-like shot of the product in the FIRST attached photo, in a DIFFERENT pose / angle from that photo, on a pure white (#FFFFFF) background with a soft natural shadow." + RULES;
const EXTRA = [["img2", REAL], ["img4", HIRES], ["img3", ATHLETE]];
const NM = { img2: "واقعية", img3: "رياضي", img4: "دقة عالية" };
const cols = (x) => (x.colors || []).filter((c) => c && c.name);
const need = (x) => EXTRA.filter(([k]) => !x[k] && !(Array.isArray(x.nox) && x.nox.includes(k)));

// ===== الحسابات: [{email, on, lim: {nb3: until, nb21: until}}] =====
const accts = async () => (await L("accts")).accts || [];
async function setAccts(A) { await chrome.storage.local.set({ accts: A }); }
const avail = (a, now) => a.on !== false && MODELS.some(([k]) => !((a.lim || {})[k] > now));
const modelFor = (a, now) => (MODELS.find(([k]) => !((a.lim || {})[k] > now)) || [])[0] || null;

// ===== تبويب Flow =====
const readyWait = new Map();
// (0.5) Flow صار على flow.google.com (مو labs.google): لهيك ما كانت الصفحة ترد عالإضافة
const HOME = "https://flow.google.com/";
const FLOW_RE = /^https:\/\/(flow\.google\.com|labs\.google)\//;
async function flowTab() {
  const { tabId } = await L("tabId");
  if (tabId) { const t = await chrome.tabs.get(tabId).catch(() => null); if (t && FLOW_RE.test(t.url || t.pendingUrl || "") && (await chrome.windows.get(t.windowId).catch(() => ({}))).type === "popup") { if (!(await L("project")).project) await newProject(t.id); return t.id; } }
  const { project } = await L("project");
  await step("🪟 عم افتح نافذة Google Flow");
  // (0.3) نافذة لحالها ظاهرة (مو تبويب مخفي): إيدج بينيّم التبويبات المخفية وFlow بيوقف. flow-awake.js بيخلّي الصفحة تفكّر حالها ظاهرة
  let wa = { left: 0, top: 0, width: 1366, height: 728 };
  try { const D = await chrome.system.display.getInfo(); const p = D.find((d) => d.isPrimary) || D[0]; if (p && p.workArea) wa = p.workArea; } catch {}
  const W0 = Math.min(1000, Math.floor(wa.width * 0.6)), H0 = Math.min(820, wa.height);
  const w = await chrome.windows.create({ url: project || HOME, type: "popup", focused: false, width: W0, height: H0, left: wa.left + wa.width - W0, top: wa.top });
  const t = w.tabs[0]; try { await chrome.tabs.update(t.id, { autoDiscardable: false }); } catch {}
  await chrome.storage.local.set({ tabId: t.id }); await waitReady(t.id, 45000); await sleep(3000);
  if (!project) await newProject(t.id);
  return t.id;
}
// (0.2) صاحب المتجر: «خليه هوي يفوت ويختار مشروع»: إذا ما في مشروع محفوظ، الإضافة بتفتح Flow وبتكبس «مشروع جديد» وبتحفظ رابطو
async function newProject(tabId) {
  const t0 = await chrome.tabs.get(tabId); if (/\/project\//.test(t0.url || "")) { await chrome.storage.local.set({ project: t0.url }); await log("📌 المشروع: " + t0.url); return; }
  if (!/\/flow/.test(t0.url || "")) { await chrome.tabs.update(tabId, { url: HOME }); await waitReady(tabId, 45000); await sleep(3000); }
  for (let i = 0; i < 3; i++) {
    await step("🆕 عم افتح مشروع جديد بـ Flow");
    const r = await msg(tabId, { t: "newproject" }).catch(() => ({}));
    if (STEPDIAG) STEPDIAG({ step: "newproject", r, url: (await chrome.tabs.get(tabId).catch(() => ({}))).url });
    for (let w = 0; w < 15; w++) { await sleep(2000); const t = await chrome.tabs.get(tabId).catch(() => null); if (t && /\/project\//.test(t.url || "")) { await chrome.storage.local.set({ project: t.url }); await log("📌 فتحت مشروع جديد بـ Flow"); await waitReady(tabId, 20000); await sleep(3000); return; } }
    if (!r.ok) break;
  }
  const p = await msg(tabId, { t: "probe" }).catch(() => null); const A = await auth();
  if (A && p) await post(A.site, A.tok, "/api/wholesale/extlog", { v: chrome.runtime.getManifest().version, step: "flow-probe-home", p }).catch(() => {});
  throw Object.assign(new Error("ما قدرت افتح مشروع جديد بـ Flow لحالي (انبعت فحص الصفحة للموقع) — افتح مشروع بإيدك واكبس «📌»"), { stop: true });
}
function waitReady(tabId, ms) { return new Promise((res) => { const to = setTimeout(() => { readyWait.delete(tabId); res(false); }, ms); readyWait.set(tabId, () => { clearTimeout(to); res(true); }); }); }
async function msg(tabId, m, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try { const r = await Promise.race([chrome.tabs.sendMessage(tabId, { ...m, sel: RC.sel || {} }), sleep(90_000).then(() => null)]); if (r) return r; } catch {}
    if (i === 0) await chrome.scripting.executeScript({ target: { tabId }, files: ["flow.js"] }).catch(() => {}); // الصفحة ما فيها سكربت الإضافة (رابط جديد؟): منحطّو بإيدنا
    await sleep(1500);
  }
  throw Object.assign(new Error("صفحة Flow ما عم ترد"), { acct: true });
}

// (0.7) صاحب المتجر: «خلي الإضافة تحط الأبعاد بناءً على السكربت؛ إذا كاتب 4:5 تعرف وتحط». منقرا النسبة من سكربت قسم الجملة:
// رقمين بينهن «:» أو «x» أو «/» (بالأرقام العربية أو الإنكليزية)، أو كلمة (مربع/طولي/ستوري/عرضي). إذا ما في شي: 1:1
function ratioOf(text) {
  const t = String(text || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const m = t.match(/(?<![\d:.])(\d{1,2})\s*[:×xX\/]\s*(\d{1,2})(?![\d:.])/);
  if (m && +m[1] > 0 && +m[2] > 0 && +m[1] <= 21 && +m[2] <= 21) return m[1] + ":" + m[2];
  if (/ستوري|story|reel|ريلز|9\s*على\s*16/i.test(t)) return "9:16";
  const W = "(?:صور[ةه]|ابعاد|أبعاد|مقاس|قياس)[^.،,\\n]{0,15}"; // الكلمة لازم تكون عن الصورة (مو «خط طولي»)
  if (new RegExp(W + "(?:طولي|عمودي)").test(t) || /\bportrait\b/i.test(t)) return "3:4";
  if (new RegExp(W + "(?:عرضي|أفقي|افقي)").test(t) || /\blandscape\b/i.test(t)) return "16:9";
  return "1:1";
}
const fitRatio = (pr, r) => (r === "1:1" ? pr : pr.replace("Return exactly ONE square image (1:1)", `Return exactly ONE image in ${r} aspect ratio (width:height)`).replace(/\bsquare\b/gi, (w) => w));

// (0.9) كبسات «حقيقية» (isTrusted) عن طريق chrome.debugger: إيدج بيبيّن شريط «الإضافة عم تصحّح المتصفح» وقت الكبسة بس
async function cdp(tabId, fn) {
  const t = { tabId }; let att = false;
  try { await chrome.debugger.attach(t, "1.3"); att = true; } catch (e) { if (!/already attached/i.test(String(e.message || e))) throw e; }
  try { return await fn((m, p) => chrome.debugger.sendCommand(t, m, p)); } finally { if (att) await chrome.debugger.detach(t).catch(() => {}); }
}
async function realClick(tabId, x, y) {
  if (!x && !y) return;
  await cdp(tabId, async (S) => {
    await S("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await S("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await sleep(60);
    await S("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  }).catch((e) => STEPDIAG && STEPDIAG({ step: "cdp-err", err: String(e.message || e).slice(0, 200) }));
}
async function realKey(tabId, key) {
  await cdp(tabId, async (S) => {
    const o = { key, code: key, windowsVirtualKeyCode: key === "Enter" ? 13 : 0, nativeVirtualKeyCode: key === "Enter" ? 13 : 0 };
    await S("Input.dispatchKeyEvent", { type: "rawKeyDown", ...o }); await S("Input.dispatchKeyEvent", { type: "char", ...o, text: "\r" }); await S("Input.dispatchKeyEvent", { type: "keyUp", ...o });
  }).catch((e) => STEPDIAG && STEPDIAG({ step: "cdp-err", err: String(e.message || e).slice(0, 200) }));
}

// (1.0) «عيون» لـ Claude: صورة لشاشة نافذة Flow بتنرفع للموقع وبينحط رابطها بالسجل (step: shot). بتنعمل بعد الإنشاء، ولما ما يطلع شي، وبطلب من remote.json (shot)
async function shot(tag) {
  try {
    const { tabId } = await L("tabId"); if (!tabId) return "";
    const t = await chrome.tabs.get(tabId); const d = await chrome.tabs.captureVisibleTab(t.windowId, { format: "jpeg", quality: 55 });
    const A = await auth(); if (!A) return "";
    const url = await upload(A.site, A.tok, d); await report({ step: "shot", tag, url }); return url;
  } catch (e) { await report({ step: "shot-err", tag, err: String(e.message || e).slice(0, 200) }); return ""; }
}

// (1.1) صاحب المتجر: «خليها تمشي خطوة خطوة بالترتيب وتسكّر نوافذ الخطوة يلي بتخلصها». قبل وبعد كل خطوة: منرجّع الصفحة لحالتها
// الأساسية (مشروع + خانة الطلب): بيسكّر عارض الصورة («تم»)، وقائمة الإعدادات، وأي حوار مفتوح
async function tidy(tabId, why) { const r = await msg(tabId, { t: "tidy" }).catch(() => ({})); if (r.closed && r.closed.length) await (STEPDIAG ? STEPDIAG({ step: "tidy", why, closed: r.closed }) : null); return r; }

// ===== صورة وحدة: الموديل ← الصور (المنتج + الشعار) ← السكربت ← إنشاء ← الصورة الجديدة =====
async function gen(k, images, prompt, diag, ratio = "1:1") {
  prompt = fitRatio(prompt, ratio);
  const tabId = await flowTab();
  await tidy(tabId, "before-model");
  await step("🎛️ عم اختار " + (k === "nb3" ? "Nano Banana 3" : "Nano Banana 2.1"));
  const pm = await msg(tabId, { t: "model", k });
  if (!pm.ok) { await diag({ step: "model", k, why: pm.why, menu: pm.menu }); throw Object.assign(new Error(pm.why || "ما قدرت اختار الموديل"), { acct: true }); }
  { const c = await msg(tabId, { t: "clear" }); if (c.removed) await diag({ step: "cleared", n: c.removed }); }
  await tidy(tabId, "before-attach");
  await step("📎 عم ارفع صورة المنتج والشعار لـ Flow");
  const at = await msg(tabId, { t: "attach", images });
  if (!at.ok) { await diag({ step: "attach", why: at.why }); throw Object.assign(new Error(at.why || "ما قدرت ارفع الصور"), { acct: true }); }
  await sleep(4000); // الصور عم ترتفع
  { const c = await msg(tabId, { t: "closeDialogs" }).catch(() => ({})); if (c.n) await diag({ step: "closed", n: c.n, what: c.what }); } // (1.0) «ما عم يسكّر صفحة اختيار الصور»
  const prev = new Set((await msg(tabId, { t: "state" })).imgs || []); // كل صورة موجودة قبل الإنشاء (حتى المكوّنات يلي رفعناها) مو نتيجة
  const seen = async () => { for (const u of (await msg(tabId, { t: "state" })).imgs || []) prev.add(u); };
  if (Array.isArray(RC.pre) && RC.pre.length) { const r = await msg(tabId, { t: "clicks", list: RC.pre }); if (r.miss && r.miss.length) await diag({ step: "pre-miss", miss: r.miss, menu: r.menu }); } // (0.6) كبسات من بعيد قبل كل صورة (مثلاً x1 ومربّع)
  await tidy(tabId, "before-settings");
  { const r = await msg(tabId, { t: "ratio", r: ratio }); if (!r.ok || r.chosen !== ratio) await diag({ step: "ratio", want: ratio, r }); if (r.ok) { await step("📐 الأبعاد: " + r.chosen); if (/^\d+:\d+$/.test(r.chosen)) ratio = r.chosen; } }
  await tidy(tabId, "before-type");
  await step("✍️ عم اكتب السكربت");
  if (!(await msg(tabId, { t: "type", text: prompt })).ok) throw Object.assign(new Error("ما لقيت خانة الكتابة"), { acct: true });
  await sleep(2500); await seen(); // المكوّنات بتبيّن بالمكتبة متأخّرة شوي
  // (0.9) «ما عم يكبس السهم»: Flow ما بيقبل الكبسة المصطنعة على زر الإنشاء (فيه reCAPTCHA). هلق: ناطرين الزر يتفعّل، كبسة عادية،
  // وإذا النص ضل بالخانة: كبسة حقيقية بالماوس (chrome.debugger) وبعدها Enter حقيقي. منتأكّد إنو انبعت من إنو الخانة فضيت أو الزر تعطّل
  const lim0 = (await msg(tabId, { t: "state" })).lim || 0; // كم مرة رسالة الحد مكتوبة قبل ما نبعت
  let sent = false, how = "", s0 = null;
  for (let i = 0; i < 60; i++) { s0 = await msg(tabId, { t: "sub" }); if (s0.ok && !s0.dis) break; await sleep(1000); }
  if (!s0 || !s0.ok || s0.dis) throw Object.assign(new Error("زر الإنشاء ما تفعّل (يمكن الصور لسا عم ترتفع)"), { acct: true });
  // «بلّش» = الخانة فضيت، أو الزر تعطّل، أو بيّن تحميل. منستنّى لـ 10 ثواني قبل ما نجرّب طريقة تانية (قبل كانت 2.5 ثانية، فكانت كبسة
  // الماوس التانية توقع على صورة بالمكتبة وتفتح العارض)
  const gone = async () => { for (let i = 0; i < 5; i++) { await sleep(2000); const s1 = await msg(tabId, { t: "sub" }); if (!s1.ok || s1.len < Math.max(5, s0.len / 3) || s1.dis || s1.busy > s0.busy) return true; } return false; };
  await msg(tabId, { t: "submit" }); if (await gone()) { sent = true; how = "click"; }
  if (!sent) { await tidy(tabId, "before-mouse"); const s2 = await msg(tabId, { t: "sub" }); if (s2.ok && !s2.dis && !s2.viewer) { await realClick(tabId, s2.x, s2.y); if (await gone()) { sent = true; how = "mouse"; } } }
  if (!sent) { await tidy(tabId, "before-enter"); const s3 = await msg(tabId, { t: "sub" }); if (s3.ok && !s3.dis && s3.len > 5) { await realClick(tabId, s3.bx, s3.by); await realKey(tabId, "Enter"); if (await gone()) { sent = true; how = "enter"; } } }
  await tidy(tabId, "after-submit");
  await diag({ step: "submit", how: how || "none", btn: s0.t, len: s0.len });
  if (!sent) throw Object.assign(new Error("كبست زر الإنشاء بس Flow ما بلّش (ولا بالماوس ولا بـ Enter)"), { acct: true });
  await step("🎨 Flow عم يرسم…");
  const t0 = Date.now(), [rw0, rh0] = ratio.split(":").map(Number), want = rw0 / rh0, bad = new Set();
  const fits = (w, h) => w >= 500 && h >= 500 && Math.abs(Math.log((w / h) / want)) < 0.05; // النتيجة لازم تكون بالأبعاد المطلوبة (الشعار 512×183 والأصلية ما بيمرقو)
  let shotDone = false;
  while (Date.now() - t0 < 150_000) {
    if (!shotDone && Date.now() - t0 > 15000) { shotDone = true; shot("after-submit"); }
    await sleep(2500);
    const c = await msg(tabId, { t: "check" });
    if (c.limit) throw Object.assign(new Error(c.limit), { limit: true });
    if ((c.lim || 0) > lim0) { await shot("limit"); throw Object.assign(new Error("Flow: بلغت الحد الأقصى للاستخدام"), { limit: true }); }
    if (c.fail) throw new Error("Flow رفض: " + c.fail.slice(0, 120));
    if (Date.now() - t0 < 8000) { for (const u of c.imgs || []) prev.add(u); continue; } // أول 8 ثواني ما في نتيجة أكيد: أي صورة بتبيّن هون من الرفع
    const nu = (c.im || []).filter((o) => !prev.has(o.s) && !bad.has(o.s));
    for (const o of nu) if (!fits(o.w, o.h) || o.rw < 120 || o.rh < 120) { bad.add(o.s); await diag({ step: "skip-img", w: o.w, h: o.h, rw: o.rw, rh: o.rh, want: ratio }); }
    const ok = nu.filter((o) => !bad.has(o.s));
    if (ok.length) {
      await sleep(1500);
      const g = await msg(tabId, { t: "grab", src: ok[ok.length - 1].s });
      const d = g.dataUrl || (g.src ? await asDataUrl(g.src, true) : null);
      if (!d) throw new Error("طلعت صورة بس ما قدرت اسحبها");
      try { const bm = await createImageBitmap(await (await fetch(d)).blob()); if (!fits(bm.width, bm.height)) { bad.add(ok[ok.length - 1].s); await diag({ step: "skip-grab", w: bm.width, h: bm.height, want: ratio }); continue; } } catch {}
      await tidy(tabId, "after-result");
      return d;
    }
  }
  await shot("no-result");
  // (1.0) دقيقتين ونص بلا ولا صورة وبلا ولا رسالة خطأ: غالباً خلصت حصة الموديل (Flow ما بيكتب شي واضح)، أو الطلب ما انبعت
  throw Object.assign(new Error("Flow ما طلّع صورة خلال دقيقتين ونص"), { noresult: true });
}

// ===== تبديل الحساب =====
async function switchTo(a) {
  const tabId = await flowTab(), { project } = await L("project");
  await chrome.storage.local.set({ want: a.email, wantAt: Date.now() });
  await log(`🔁 عم بدّل لـ ${a.email}`);
  await msg(tabId, { t: "signout" }).catch(() => null); await sleep(4000);
  await chrome.tabs.update(tabId, { url: project }); await waitReady(tabId, 45000); await sleep(3000);
  const s = await msg(tabId, { t: "state" }).catch(() => ({}));
  if (s.signedOut) { await msg(tabId, { t: "signin" }).catch(() => null); }
  for (let i = 0; i < 40; i++) { // صفحة اختيار الحساب (chooser.js) بتكبس عالإيميل، وبعدها بترجع لـ Flow
    await sleep(2000); const t = await chrome.tabs.get(tabId).catch(() => null);
    if (t && FLOW_RE.test(t.url || "") && !/signin|auth/.test(t.url || "")) { const s2 = await msg(tabId, { t: "state" }).catch(() => ({})); if (s2.box) { if (!/flow\/project|project/.test(t.url) ) await chrome.tabs.update(tabId, { url: project }); await sleep(3000); await chrome.storage.local.set({ cur: a.email, want: "" }); return true; } }
  }
  await chrome.storage.local.set({ want: "" });
  return false;
}

// ===== التشغيل =====
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === "fready") { const f = s.tab && readyWait.get(s.tab.id); if (f) { readyWait.delete(s.tab.id); f(); } return; }
  if (m.t === "token") { chrome.storage.session.set({ tok: m.token, site: m.site }); getExtKey(m.token, m.site); return; }
  if (m.t === "chooser") { log(m.ok ? `✅ اخترت ${m.email} بصفحة غوغل` : `⚠️ ${m.why} — بدّل الحساب بإيدك`); return; }
  if (m.t === "start") { chrome.storage.local.set({ on: true, perr: 0 }).then(() => chrome.storage.session.set({ lockAt: 0 })).then(() => setSt({ pauseUntil: 0, msg: "▶️ بلّشت…" })).then(() => run(true)); return; }
  if (m.t === "report") { remote().then(() => beat("button")).then(() => probeNow().catch((e) => report({ step: "err", where: "probe", err: String(e.message || e) }))).then(() => reply({ ok: true }), () => reply({ ok: false })); return true; }
  if (m.t === "stop") { chrome.storage.local.set({ on: false }); return; }
  if (m.t === "project") { chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => { if (t && FLOW_RE.test(t.url || "")) { chrome.storage.local.set({ project: t.url, tabId: t.id }); log("📌 المشروع: " + t.url); reply({ ok: true }); } else reply({ ok: false }); }); return true; }
  if (m.t === "accts") { setAccts(m.list.map((e) => ({ email: e, on: true, lim: {} }))).then(() => reply({ ok: true })); return true; }
  if (m.t === "probe") { probeNow().then(reply, (e) => reply({ ok: false, err: String(e.message || e) })); return true; }
  if (m.t === "reset") { accts().then((A) => setAccts(A.map((a) => ({ ...a, lim: {} })))).then(() => setSt({ pauseUntil: 0 })).then(() => reply({ ok: true })); return true; }
});
async function probeNow() {
  const A = await auth(); const tabId = await flowTab(); const p = await msg(tabId, { t: "probe" });
  if (A) await post(A.site, A.tok, "/api/wholesale/extlog", { v: chrome.runtime.getManifest().version, step: "flow-probe", p }).catch(() => {});
  await chrome.storage.local.set({ lastProbe: p }); await log(`🔎 فحصت واجهة Flow: ${p.buttons.length} زر، ${p.inputs.length} خانة${A ? " (انبعت للموقع)" : ""}`);
  return { ok: true, n: p.buttons.length };
}
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async () => {
  await remote();
  { const { shotDone = 0 } = await L("shotDone"); if (RC.shot && RC.shot !== shotDone) { await chrome.storage.local.set({ shotDone: RC.shot }); await shot("remote"); } }
  const { resetDone = 0 } = await L("resetDone"); // (0.6) RC.reset: تصفير الفشل والحصص والقفل من بعيد
  if (RC.reset && RC.reset !== resetDone) { await chrome.storage.local.set({ resetDone: RC.reset, fails: {}, xfails: {}, lim0: {} }); const A = await accts(); await setAccts(A.map((a) => ({ ...a, lim: {} }))); await chrome.storage.session.set({ lockAt: 0 }); await setSt({ pauseUntil: 0 }); await report({ step: "reset", n: RC.reset }); }
  if (RC.stop2) { await chrome.storage.local.set({ on: false }); } // (0.8) «stop» القديم بيوقّف النسخ القديمة بس
  const { probeDone = 0 } = await L("probeDone");
  if (RC.probe && RC.probe !== probeDone) { await chrome.storage.local.set({ probeDone: RC.probe }); await probeNow().catch((e) => report({ step: "err", where: "probe", err: String(e.message || e) })); }
  await beat("tick").catch(() => {});
  run();
});
remote().then(() => beat("start")).catch(() => {});
chrome.runtime.onStartup.addListener(() => run());

async function run(force) {
  const { on } = await L("on"); if (!on) return;
  const now = Date.now(), { lockAt = 0 } = await SS("lockAt"); if (now - lockAt < 4 * 60_000) return;
  const v = await st(); if (!force && v.pauseUntil > now) return;
  await chrome.storage.session.set({ lockAt: now });
  const beat = setInterval(() => chrome.storage.session.set({ lockAt: Date.now() }), 20_000);
  try { await loop(); } catch (e) { await setSt({ msg: "⚠️ " + String(e.message || e) }); await report({ step: "err", where: "loop", err: String((e && e.message) || e).slice(0, 300), stack: String((e && e.stack) || "").slice(0, 500) }); if (e && e.stop) await chrome.storage.local.set({ on: false }); }
  finally { clearInterval(beat); await chrome.storage.session.set({ lockAt: 0 }); }
}

async function loop() {
  const A0 = await auth(); if (!A0) { await setSt({ msg: "افتح لوحة التحكم بالموقع مرة وحدة لحتى تاخد الإضافة مفتاحها" }); return; }
  const S = A0.site, tok = A0.tok, by = await prof(), ver = chrome.runtime.getManifest().version;
  const diag = (o) => post(S, tok, "/api/wholesale/extlog", { v: ver, flow: 1, ...o }).catch(() => {});
  STEPDIAG = diag;
  const logo = await shrink(await asDataUrl(S + "/brand/ws-logo.png?v=1").catch(() => ""), 512, 0.92).catch(() => "");
  let { fails = {}, xfails = {} } = await L(["fails", "xfails"]);
  const doneIds = new Set(); let done = 0;
  const busy = (x) => x.ecBy && x.ecBy !== by && Date.now() - (x.ecAt || 0) < 10 * 60_000;
  while ((await L("on")).on) {
    const j = await api(S, tok, "/api/wholesale"); const items = j.items || [];
    const base = String((j.cfg || {}).prompt || "").trim();
    if (!base) { await setSt({ msg: "ما في سكربت محفوظ بقسم الجملة" }); return; }
    // 1) منتجات لسا ما انعدّلت (حتى يلي فيها كذا لون)، 2) منتجات معدّلة ناقصها صور زيادة (واقعية / دقة عالية / رياضي)
    const todo = items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && !doneIds.has(x.id) && (fails[x.id] || 0) < 2 && !busy(x));
    const extra = items.filter((x) => x.ed && !x.job && need(x).length && !doneIds.has(x.id) && (xfails[x.id] || 0) < 2 && !busy(x));
    if (!todo.length && !extra.length) { await setSt({ left: 0, msg: `✅ خلصو كل الصور${done ? ` (${done} بهالتشغيلة)` : ""} — بفحص كل دقيقة إذا نزل شي جديد` }); return; }
    // الحساب الحالي، أو يلي بعدو إذا خلصت حصّتو
    let A = await accts(); const now = Date.now();
    const { cur = "" } = await L("cur");
    let a = A.find((x) => x.email === cur && avail(x, now)) || (A.length ? null : { email: cur || "", on: true, lim: (await L("lim0")).lim0 || {} });
    if (!a && !cur && A.length && avail(A[0], now)) { a = A[0]; await chrome.storage.local.set({ cur: a.email }); } // أول مرة: الحساب المفتوح هلق بـ Flow منعتبرو أول واحد بالقائمة
    if (!a) {
      const nx = A.find((x) => avail(x, now));
      if (!nx) { const back = Math.min(...A.flatMap((x) => MODELS.map(([k]) => (x.lim || {})[k] || Infinity))); await setSt({ pauseUntil: isFinite(back) ? back : now + 3600_000, msg: `⏸ كل الحسابات خلصت حصّتها — برجع لحالي الساعة ${hhmm(isFinite(back) ? back : now + 3600_000)}` }); return; }
      if (!(await switchTo(nx))) { await log(`⚠️ ما قدرت بدّل لـ ${nx.email} — بدّل بإيدك من Flow`); await setSt({ msg: `⚠️ بدّل الحساب بإيدك لـ ${nx.email} واكبس ابدأ` }); await chrome.storage.local.set({ on: false }); return; }
      a = nx;
    }
    const k = modelFor(a, now), kname = MODELS.find((m) => m[0] === k)[1];
    const isNew = todo.length > 0, x = isNew ? todo[0] : extra[0], left = todo.length + extra.length;
    await setSt({ left, msg: `⚡ ${x.name || x.id}${isNew ? "" : " (صور زيادة)"} — ${kname}${a.email ? " — " + a.email : ""} (باقي ${left})` });
    const cl = await post(S, tok, "/api/wholesale/claim", { id: x.id, by, nonce: await nonce(), ...(isNew ? {} : { extra: true }) }).catch(() => ({ ok: false }));
    if (!cl.ok) { doneIds.add(x.id); await diag({ step: "claim-no", id: x.id, cl }); await sleep(2000); continue; }
    const from = x.orig || x.img, cs = cols(x), got = {}, colors = [];
    let main = "", lim = null;
    try {
      const src = await shrink(await asDataUrl(S + from), 1536, 0.88), imgs = logo ? [src, logo] : [src];
      const ratio = ratioOf(base); // نفس الأبعاد لكل صور المنتج (الأساسية والألوان والزيادة)
      const make = async (pr) => upload(S, tok, await gen(k, imgs, pr, diag, ratio));
      if (isNew) main = await make(base + RULES + TINT + (cs.length > 1 ? `\nThis photo shows the same product in ${cs.length} colours: keep ALL ${cs.length} together in ONE group photo, neatly arranged side by side.` : ""));
      try {
        if (isNew) for (const c of cs.length > 1 ? cs : []) colors.push(await make(base + RULES + COLOR(c, cs.length)));
        for (const [key, pr] of need(x)) got[key] = await make(pr);
      } catch (e) { if (!main && !Object.keys(got).length) throw e; if (e && e.limit) lim = e; else await diag({ step: "extra-miss", id: x.id, err: String(e.message || e).slice(0, 200) }); }
      if (isNew) {
        if (cs.length > 1 && colors.length < cs.length) for (let i = colors.length; i < cs.length; i++) colors.push(cs[i].img || cs[i].u || from); // اللون يلي ما خلص بيضل بصورتو الأصلية
        await post(S, tok, "/api/wholesale/set-ed", { id: x.id, img: main, orig: from, edp: hash(base), colors: cs.length > 1 ? colors : [], ...got });
      } else await post(S, tok, "/api/wholesale/set-ed", { id: x.id, extra: true, ...got });
      doneIds.add(x.id); done++; await chrome.storage.local.set({ perr: 0 }); { const { nores = {} } = await L("nores"); if (nores[(a.email || "-") + ":" + k]) { nores[(a.email || "-") + ":" + k] = 0; await chrome.storage.local.set({ nores }); } }
      const ex = Object.keys(got).map((q) => NM[q]);
      await log(`${isNew ? "✅" : "➕"} ${x.name || x.id}${cs.length > 1 && isNew ? ` (${cs.length} ألوان)` : ""}${ex.length ? (isNew ? " + " : ": ") + ex.join(" و") : ""} — ${kname}`);
      if (lim) throw lim;
    } catch (e) {
      const m = String((e && e.message) || e);
      if (e && e.limit) { // خلصت حصة هالموديل بهالحساب: 24 ساعة
        const until = Date.now() + DAY;
        if (A.length) { A = await accts(); const z = A.find((q) => q.email === a.email); if (z) { z.lim = { ...(z.lim || {}), [k]: until }; await setAccts(A); } }
        else { const lim0 = { ...((await L("lim0")).lim0 || {}), [k]: until }; await chrome.storage.local.set({ lim0 }); }
        await log(`⏸ ${kname} خلصت حصّتو${a.email ? " بـ " + a.email : ""} — برجعلو الساعة ${hhmm(until)}`); await diag({ step: "limit", k, email: a.email, text: m.slice(0, 200) });
      } else if (e && e.noresult) { // مرتين ورا بعض بنفس الموديل والحساب = الحصة خلصت: منبدّل (2.1 أو الحساب يلي بعدو)
        const key = (a.email || "-") + ":" + k, { nores = {} } = await L("nores"); nores[key] = (nores[key] || 0) + 1; await chrome.storage.local.set({ nores });
        await log(`⚠️ ${kname}: ما طلعت صورة (${nores[key]}/2)`); await diag({ step: "noresult", k, email: a.email, n: nores[key] });
        if (nores[key] >= 2) {
          nores[key] = 0; await chrome.storage.local.set({ nores }); const until = Date.now() + DAY;
          if (A.length) { A = await accts(); const z = A.find((q) => q.email === a.email); if (z) { z.lim = { ...(z.lim || {}), [k]: until }; await setAccts(A); } }
          else { const lim0 = { ...((await L("lim0")).lim0 || {}), [k]: until }; await chrome.storage.local.set({ lim0 }); }
          await log(`⏸ ${kname} ما عم يطلّع شي${a.email ? " بـ " + a.email : ""} — غالباً خلصت الحصة، عم بدّل`);
        }
      } else if (e && e.acct && !e.stop && ((await L("perr")).perr || 0) < 3) { // (1.2) غلط بالصفحة: منسكّر نافذة Flow ومنفتحها من جديد ومنكمّل (بدل ما توقف الإضافة)
        const perr = ((await L("perr")).perr || 0) + 1; await chrome.storage.local.set({ perr });
        await log(`⚠️ ${m} — عم افتح Flow من جديد (${perr}/3)`); await diag({ step: "page-retry", err: m.slice(0, 200), n: perr }); await shot("page-err");
        const { tabId: tid } = await L("tabId"); if (tid) { const t = await chrome.tabs.get(tid).catch(() => null); if (t) await chrome.windows.remove(t.windowId).catch(() => {}); }
        await chrome.storage.local.remove("tabId");
      } else if (e && (e.acct || e.stop)) { await log("⚠️ " + m); await diag({ step: "page", err: m.slice(0, 200) }); await setSt({ msg: "⚠️ " + m + " — اكبس «🔎 افحص Flow» وقول لـ Claude" }); await chrome.storage.local.set({ on: false }); return; }
      else { const F = isNew ? fails : xfails; F[x.id] = (F[x.id] || 0) + 1; await chrome.storage.local.set({ fails, xfails }); await log(`❗ ${x.name || x.id}: ${m}`); await diag({ step: "fail", id: x.id, err: m.slice(0, 200) }); }
      await sleep(3000);
    }
    await sleep(2000 + Math.random() * 3000); // بسرعة طبيعية (غوغل بيحط حدود عالنشاط السريع كتير)
  }
}
