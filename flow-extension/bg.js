// KO SPORT — تعديل صور الجملة بـ Google Flow (1.3.5)
// لكل منتج: صورة المنتج + الشعار ← Flow ← الصورة المعدّلة بترجع للموقع (بنفس سكربت قسم الجملة وسكربتات الإضافة القديمة).
// 1.3 (صاحب المتجر 15/12: «خليها تمشي خطوة خطوة بالترتيب وتسكّر نوافذ الخطوة يلي بتخلصها… الشعار مرة وحدة يرفعو ويضل يستخدمو من المشروع…
// لما خلصت نانو 3 قلب على 2.1 بس ما حط ولا صورة ولا سكربت… انهي الموضوع بشكل صحيح»):
//  - 8 خطوات بالترتيب، كل وحدة بتتأكّد إنها زبطت قبل اللي بعدها، وبتسكّر يلي فتحتو. إذا خطوة ما زبطت: صورة شاشة + سبب بالسجل، وما بتكمّل عمياني.
//  - الشعار والمنتج بيرتفعو مرة وحدة باسم ثابت (ko-logo.jpg / ko-<id>.jpg) وبعدها بيننقو من مكتبة المشروع. ولا صورة بتنحط مرتين.
//  - بلا كبسات «حقيقية» (debugger) وبلا تعديل الصفحة (flow-awake): بعدها غوغل كتب «لاحظنا أنشطة غير معتادة».
//    إذا غوغل كتبها مرة تانية: الإضافة بتوقف وبتبعت واتساب لصاحب المتجر. ما منحاول نلفّ على فحص غوغل.
//  - الحسابات: بالرقم تبع غوغل (flow.google.com/u/N/)، بلا تسجيل خروج. لكل حساب مشروعو.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const L = (k) => chrome.storage.local.get(k);
const SS = (k) => chrome.storage.session.get(k);
const DAY = 24 * 3600_000;
// (1.3.3) صاحب المتجر: «خلّي كل التعديل على نانو 2.1 فقط وبدّل بين الحسابات»
const MODELS = [["nb21", "Nano Banana 2.1"]];
const KNAME_ALL = { nb3: "Nano Banana 3", nb21: "Nano Banana 2.1" };
const KNAME = KNAME_ALL;
const VER = chrome.runtime.getManifest().version;

// ===== الحالة والسجل =====
const st = async () => (await L("st")).st || {};
const setSt = async (p) => { const v = { ...(await st()), ...p, at: Date.now() }; await chrome.storage.local.set({ st: v }); return v; };
const log = async (line) => { const v = await st(); await setSt({ log: [new Date().toLocaleTimeString("ar-SY") + " — " + line, ...(v.log || [])].slice(0, 60) }); };
let STEPDIAG = null;
const step = async (t) => { await setSt({ msg: t, stepAt: Date.now() }); if (STEPDIAG) STEPDIAG({ step: "s", t }); };
const hhmm = (t) => (t - Date.now() > 12 * 3600_000 ? "بكرا " : "") + new Date(t).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });

// ===== تشخيص وتحديث من بعيد =====
// remote.json (الإضافة بتقراه كل دقيقة من الموقع، وبيتغيّر مع أول رفع للموقع): sel = أنماط الصفحة، probe/shot/dump = طلب فحص/صورة شاشة/نسخة من شكل الصفحة،
// reset = تصفير الفشل والحصص، stop2 = وقّف، reload = الإضافة بتعيد تحميل حالها من المجلد (بعد ما Claude يحط الملفات الجديدة فيه)
const REMOTE = "https://ko-sport.online/flow-remote.json"; // (v853) من الموقع نفسو (build.mjs بينسخو من remote.json هون)، لأنو ملفات GitHub رح تصير خاصة
let RC = {};
async function remote() {
  try { const r = await fetch(REMOTE + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" }); if (r.ok) { RC = await r.json(); await chrome.storage.local.set({ rc: RC }); } }
  catch { if (!RC.rev) RC = (await L("rc")).rc || {}; }
  return RC;
}
async function report(o) {
  const A = await auth().catch(() => null); if (!A) return;
  await fetch(A.site + "/api/wholesale/extlog", { method: "POST", headers: { authorization: "Bearer " + A.tok, "content-type": "application/json" }, body: JSON.stringify({ v: VER, flow: 1, ...o }) }).catch(() => {});
}
async function snapshot() {
  const { on, cur, tabId, st: S0 = {} } = await L(["on", "cur", "tabId", "st"]);
  let tab = null; if (tabId) { const t = await chrome.tabs.get(tabId).catch(() => null); if (t) { const w = await chrome.windows.get(t.windowId).catch(() => ({})); tab = { url: (t.url || t.pendingUrl || "").slice(0, 160), status: t.status, discarded: t.discarded, win: w.type, min: w.state }; } }
  const { lockAt = 0 } = await SS("lockAt");
  return { on: !!on, msg: S0.msg || "", age: S0.stepAt ? Math.round((Date.now() - S0.stepAt) / 1000) : null, cur: cur || "", tab, lock: lockAt ? Math.round((Date.now() - lockAt) / 1000) : 0, rc: RC.rev || 0, log: (S0.log || []).slice(0, 4) };
}
async function beat(why) {
  const s = await snapshot(), key = s.on + "|" + s.msg + "|" + (s.tab && s.tab.url), { hb = {} } = await L("hb");
  if (why === "tick" && hb.key === key && Date.now() - (hb.at || 0) < 5 * 60_000) return;
  await chrome.storage.local.set({ hb: { key, at: Date.now() } });
  await report({ step: "hb", why, ...s });
}
self.addEventListener("error", (e) => { report({ step: "err", err: String(e.message || e.error || e).slice(0, 300), where: (e.filename || "").split("/").pop() + ":" + (e.lineno || 0) }); });
self.addEventListener("unhandledrejection", (e) => { const r = e.reason; report({ step: "err", err: String((r && r.message) || r).slice(0, 300), stack: String((r && r.stack) || "").slice(0, 400) }); });

let PROF = "";
const prof = async () => { if (PROF) return PROF; const { prof: p } = await L("prof"); PROF = p || "flow-" + Math.random().toString(36).slice(2, 8); if (!p) await chrome.storage.local.set({ prof: PROF }); return PROF; };
let NONCE = "";
async function nonce() { if (NONCE) return NONCE; const { nonce: n } = await L("nonce"); NONCE = n || ((self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); if (!n) await chrome.storage.local.set({ nonce: NONCE }); return NONCE; }

// ===== الدخول للموقع (مفتاح إضافة من اللوحة) =====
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
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); if (k >= 1 && b.size < 900000 && /jpe?g/.test(b.type)) return dataUrl;
    const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    return "data:image/jpeg;base64," + b64(await (await c.convertToBlob({ type: "image/jpeg", quality: q })).arrayBuffer());
  } catch { return dataUrl; }
}
async function upload(S, tok, dataUrl, type) { const blob = await (await fetch(dataUrl)).blob(); return (await api(S, tok, "/api/images", { method: "POST", body: blob, headers: { "content-type": type || blob.type || "image/jpeg" } })).url; }
// بصمة صورة (9×8): لحتى ما ناخد صورة المنتج أو الشعار يلي رفعناهن كأنهن النتيجة
async function dhash(dataUrl) {
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob()); const c = new OffscreenCanvas(9, 8), g = c.getContext("2d"); g.drawImage(bmp, 0, 0, 9, 8);
  const d = g.getImageData(0, 0, 9, 8).data, Lm = (i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114; let bits = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += Lm((y * 9 + x) * 4) > Lm((y * 9 + x + 1) * 4) ? "1" : "0";
  return { bits, w: bmp.width, h: bmp.height };
}
const ham = (a, b) => { let n = 0; for (let i = 0; i < 64; i++) if (a[i] !== b[i]) n++; return n; };

// نفس قواعد الإضافة القديمة (الصورة الأساسية)
const RULES = "\n\nRules: keep the product itself exactly the same (shape, colours, logos, printed text, proportions). REMOVE any price, model/article number, size list or other text written ON THE PHOTO (stickers, captions, overlays) that is not printed on the product itself: the final image must show NO price and NO model number. The SECOND attached image is the shop logo (KO SPORT): put it small in the BOTTOM-LEFT corner, copied exactly (same letters, shape and colours) — never a dragon or any other logo. REALISM (very important): it must look like a real, ultra-sharp, high-resolution commercial product photograph taken with a real DSLR camera (85mm lens, soft studio lighting): crisp fine detail, true material textures (stitching, fabric weave, leather grain, metal, rubber, print), natural soft shadows and reflections, accurate real-world colours. NOT an illustration, cartoon, painting, 3D render, plastic or airbrushed look, no over-smoothing, no glow, no AI look. Return exactly ONE square image (1:1), no text answer.";
const TINT = "\nBACKGROUND: a very light, soft, subtle pastel tint of a vivid colour that matches the product's main colour (red product = light red, green = light green, blue = light blue, orange = light orange, etc.). Clean and lively, not busy; the product stands out.";
// نفس سكربتات الإضافة القديمة (extension/bg.js): صورة لكل لون، واقعية، دقة عالية، رياضي
const COLOR = (c, n) => `\nThis photo shows the same product in ${n} colours. Make the image of ONLY the ${c.name} one${c.hex ? " (colour " + c.hex + ")" : ""}${Array.isArray(c.box) && c.box.length === 4 ? `, around this area [ymin,xmin,ymax,xmax] on a 0-1000 scale: [${c.box.join(",")}]` : ""}; show that single piece alone, not the other colours.\nBACKGROUND: a very light, soft, subtle pastel tint matching THIS piece's colour. Clean and lively, not busy; the product stands out.`;
const ATHLETE = "Make a realistic lifestyle sports photograph: an athlete whose AGE AND GENDER MATCH THE PRODUCT: first look at the product's size and design. If it is clearly made for GIRLS (girls' kids size with a girly design, e.g. pink/purple, flowers, hearts, princess or similar girls' style) the person MUST be a GIRL child of the matching age, modestly dressed. If it is made for children otherwise (small kids' size, children's ball or gloves, cartoon or kids' design) the person MUST be a BOY of the matching age, NOT an adult. Otherwise a fit adult MAN. Never show an adult wearing or using a children's product, and never any adult women anywhere in the image. The person is using the product from the FIRST attached photo exactly the way it is meant to be used: wearing it if it is clothing, shoes, gloves or protective gear; playing, training or exercising with it if it is equipment. The PRODUCT is the main focus: large, sharp, well lit, clearly visible and EXACTLY the same as in the photo (same shape, design, colours, logos, printed text, proportions). The person and the background are secondary (the face may be partly out of frame or softly out of focus). Real sports setting that fits the product (pitch, gym, court, boxing ring, track…)." + RULES;
const HIRES = "Make an ultra-high-resolution, extremely detailed catalogue photo of the product from the FIRST attached photo, in the same clean style as a main product image (background: a very light, soft pastel tint matching the product's main colour), but from a DIFFERENT camera angle or product position (for example a three-quarter view, slightly rotated, side view or top-down). Do NOT change the product itself in any way: same shape, design, colours, logos, printed text and proportions." + RULES;
const REAL = "Make a realistic, photo-like shot of the product in the FIRST attached photo, in a DIFFERENT pose / angle from that photo, on a pure white (#FFFFFF) background with a soft natural shadow." + RULES;
const EXTRA = [["img2", REAL], ["img4", HIRES], ["img3", ATHLETE]];
const NM = { img2: "واقعية", img3: "رياضي", img4: "دقة عالية" };
const cols = (x) => (x.colors || []).filter((c) => c && c.name);
const need = (x) => EXTRA.filter(([k]) => !x[k] && !(Array.isArray(x.nox) && x.nox.includes(k)));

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


// ===== الحسابات: [{email, on, lim: {nb3: until, nb21: until}}] =====
const accts = async () => (await L("accts")).accts || [];
async function setAccts(A) { await chrome.storage.local.set({ accts: A }); }
const avail = (a, now) => a.on !== false && !(a.skip > now) && MODELS.some(([k]) => !((a.lim || {})[k] > now));
const modelFor = (a, now) => (MODELS.find(([k]) => !((a.lim || {})[k] > now)) || [])[0] || null;
async function limitAcct(email, k, until) {
  const A = await accts(); const z = A.find((q) => q.email === email);
  if (z) { z.lim = { ...(z.lim || {}), [k]: until }; await setAccts(A); }
  else { const lim0 = { ...((await L("lim0")).lim0 || {}), [k]: until }; await chrome.storage.local.set({ lim0 }); }
}

// ===== نافذة Flow =====
const readyWait = new Map();
const FLOW_RE = /^https:\/\/(flow\.google\.com|labs\.google)\//;
const HOME = (i) => `https://flow.google.com/u/${i}/`;
const uIdx = (url) => { const m = String(url || "").match(/flow\.google\.com\/u\/(\d+)\//); return m ? +m[1] : 0; };
function waitReady(tabId, ms) { return new Promise((res) => { const to = setTimeout(() => { readyWait.delete(tabId); res(false); }, ms); readyWait.set(tabId, () => { clearTimeout(to); res(true); }); }); }
async function msg(tabId, m, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try { const r = await Promise.race([chrome.tabs.sendMessage(tabId, { ...m, sel: RC.sel || {} }), sleep(120_000).then(() => null)]); if (r) return r; } catch {}
    if (i === 0) await chrome.scripting.executeScript({ target: { tabId }, files: ["flow.js"] }).catch(() => {}); // الصفحة ما فيها سكربت الإضافة: منحطّو
    await sleep(1500);
  }
  throw Object.assign(new Error("صفحة Flow ما عم ترد"), { page: true });
}
async function nav(tabId, url) { const p = waitReady(tabId, 45000); await chrome.tabs.update(tabId, { url }); await p; await sleep(2500); return (await chrome.tabs.get(tabId)).url || ""; }
async function flowTab() {
  const { tabId } = await L("tabId");
  if (tabId) { const t = await chrome.tabs.get(tabId).catch(() => null); if (t && FLOW_RE.test(t.url || t.pendingUrl || "") && (await chrome.windows.get(t.windowId).catch(() => ({}))).type === "popup") return t.id; }
  await step("🪟 عم افتح نافذة Google Flow");
  // نافذة لحالها ظاهرة عيمين الشاشة. خلّيها ظاهرة (لا تصغّرها): إيدج بيوقّف الصفحات المخفية
  let wa = { left: 0, top: 0, width: 1366, height: 728 };
  try { const D = await chrome.system.display.getInfo(); const p = D.find((d) => d.isPrimary) || D[0]; if (p && p.workArea) wa = p.workArea; } catch {}
  const W0 = Math.min(1000, Math.floor(wa.width * 0.6)), H0 = Math.min(820, wa.height);
  const { cur = "", projects = {}, project = "" } = await L(["cur", "projects", "project"]);
  const url = projects[cur] || project || HOME(0);
  const w = await chrome.windows.create({ url, type: "popup", focused: false, width: W0, height: H0, left: wa.left + wa.width - W0, top: wa.top });
  const t = w.tabs[0]; try { await chrome.tabs.update(t.id, { autoDiscardable: false }); } catch {}
  await chrome.storage.local.set({ tabId: t.id }); await waitReady(t.id, 45000); await sleep(3000);
  return t.id;
}
// الحساب المفتوح بالنافذة هلق (من زر «حساب Google» بالصفحة)
async function pageEmail(tabId) { const s = await msg(tabId, { t: "state" }).catch(() => ({})); return (s.email || "").toLowerCase(); }
// رقم الحساب بإيدج (u/0، u/1…): بنفتح كل رقم ومنقرا الإيميل. بيتذكّر
async function acctIndex(tabId, email) {
  const { acctIdx = {} } = await L("acctIdx"); if (acctIdx[email] != null) return acctIdx[email];
  for (let i = 0; i < 10; i++) {
    await step(`🔎 عم دوّر على ${email} بحسابات إيدج (${i + 1}/10)`);
    const u = await nav(tabId, HOME(i)); const e = await pageEmail(tabId);
    if (e) acctIdx[e] = uIdx(u);
    await chrome.storage.local.set({ acctIdx });
    if (e === email) return uIdx(u);
    if (!FLOW_RE.test(u) || (i > 0 && uIdx(u) !== i)) break; // غوغل رجّعنا لحساب تاني = ما في حسابات أكتر
  }
  return null;
}
// افتح مشروع هالحساب (أو اعمل واحد جديد)
async function openProject(tabId, email) {
  const { projects = {}, project = "" } = await L(["projects", "project"]);
  let url = projects[email];
  if (!url && project) { const e0 = await pageEmail(tabId); if (!email || e0 === email) { url = project; projects[email] = url; await chrome.storage.local.set({ projects }); } }
  if (url) { const t = await chrome.tabs.get(tabId); if ((t.url || "").split("?")[0] !== url.split("?")[0]) await nav(tabId, url); const e = await pageEmail(tabId); if (!email || !e || e === email) return true; }
  // مشروع جديد بحساب هالإيميل
  const idx = email ? await acctIndex(tabId, email) : uIdx((await chrome.tabs.get(tabId)).url);
  if (idx == null) return false;
  const u = await nav(tabId, HOME(idx));
  if (!/\/project\//.test(u)) {
    await step("🆕 عم افتح مشروع جديد بـ Flow");
    const r = await msg(tabId, { t: "newproject" }).catch(() => ({}));
    for (let w = 0; w < 15 && r.ok; w++) { await sleep(2000); const t = await chrome.tabs.get(tabId); if (/\/project\//.test(t.url || "")) break; }
  }
  const t = await chrome.tabs.get(tabId);
  if (!/\/project\//.test(t.url || "")) { await dumpPage(tabId, "home"); await shot("no-project"); return false; }
  await waitReady(tabId, 15000); await sleep(2500);
  projects[email || "-"] = t.url; await chrome.storage.local.set({ projects }); await log("📌 مشروع Flow لـ " + (email || "الحساب المفتوح") + ": " + t.url);
  return true;
}
// تأكّد إنو النافذة على مشروع هالحساب (وإلا افتحو)
async function ensureOn(email) {
  const tabId = await flowTab(); const t = await chrome.tabs.get(tabId);
  if (/\/project\//.test(t.url || "")) { const e = await pageEmail(tabId); if (!email || !e || e === email) return true; }
  return openProject(tabId, email);
}
async function switchTo(email) {
  const tabId = await flowTab();
  await log(`🔁 عم بدّل لحساب ${email}`);
  if (!(await openProject(tabId, email))) return false;
  const e = await pageEmail(tabId);
  if (e && e !== email) return false;
  await chrome.storage.local.set({ cur: email });
  return true;
}

// ===== عيون من بعيد: صورة شاشة / نسخة من شكل الصفحة =====
async function shot(tag) {
  try {
    const { tabId } = await L("tabId"); if (!tabId) return "";
    const t = await chrome.tabs.get(tabId); const d = await chrome.tabs.captureVisibleTab(t.windowId, { format: "jpeg", quality: 55 });
    const A = await auth(); if (!A) return "";
    const url = await upload(A.site, A.tok, d); await report({ step: "shot", tag, url }); return url;
  } catch (e) { await report({ step: "shot-err", tag, err: String(e.message || e).slice(0, 200) }); return ""; }
}
async function dumpPage(tabId, open) {
  try {
    const r = await msg(tabId, { t: "dump", open }); const A = await auth(); if (!A || !r.d) return "";
    const url = await upload(A.site, A.tok, "data:image/x-ko-dump;base64," + b64(new TextEncoder().encode(r.d)), "image/x-ko-dump");
    await report({ step: "dump", open: open || "", url, lines: r.d.split("\n").length }); return url;
  } catch (e) { await report({ step: "dump-err", err: String(e.message || e).slice(0, 200) }); return ""; }
}
async function tidy(tabId, why) { const r = await msg(tabId, { t: "tidy" }).catch(() => ({})); if (r.closed && r.closed.length && STEPDIAG) await STEPDIAG({ step: "tidy", why, closed: r.closed }); return r; }

// ===== أنواع الأغلاط =====
const E = {
  page: (m, extra) => Object.assign(new Error(m), { page: true }, extra || {}),   // الصفحة/خطوة ما زبطت: منفتح Flow من جديد ومنعيد (3 مرات)
  limit: (m) => Object.assign(new Error(m), { limit: true }),                   // خلصت حصة الموديل بهالحساب
  blocked: (m) => Object.assign(new Error(m), { blocked: true }),               // غوغل: «أنشطة غير معتادة» ← وقّف كلشي
  item: (m) => Object.assign(new Error(m), { item: true }),                     // Flow رفض هالصورة (سياسة…): غلط بالمنتج
  noresult: (m) => Object.assign(new Error(m), { noresult: true }),
};

// ===== صورة وحدة: 8 خطوات بالترتيب =====
async function gen(job) {
  const { k, prompt: prompt0, assets, diag, guard } = job; let ratio = job.ratio;
  const tabId = await flowTab();
  const fail = async (tag, m, o) => { await diag({ step: "fail-step", tag, why: m, ...(o || {}) }); await shot(tag); throw E.page(m); };

  await step(`1/8 🪟 تجهيز صفحة Flow`);
  let s = await msg(tabId, { t: "state" });
  if (!s.box) { await sleep(3000); s = await msg(tabId, { t: "state" }); }
  if (!s.box) await fail("ready", "صفحة المشروع مو جاهزة (ما في خانة الطلب)");
  await tidy(tabId, "1");

  await step(`2/8 🎛️ ${KNAME[k]} + أبعاد ${ratio} + صورة وحدة`);
  const se = await msg(tabId, { t: "settings", k, ratio });
  if (!se.ok) { if (se.limit) throw E.limit(se.why); await fail("settings", se.why || "الإعدادات ما زبطت", { se }); }
  if (se.ratio && se.ratio !== ratio) { await diag({ step: "ratio-closest", want: ratio, got: se.ratio, all: se.ratios }); ratio = se.ratio; }
  if (!se.x1) await diag({ step: "x1-miss", trig: se.trig });

  await step("3/8 🧹 عم فضّي خانة الطلب");
  const c = await msg(tabId, { t: "clear" });
  if (!c.ok) await fail("clear", `خانة الطلب ما فضيت (${c.chips} صور، ${c.len} حرف)`);

  for (let i = 0; i < assets.length; i++) {
    const a = assets[i];
    await step(`4/8 📎 ${a.label} (${i + 1}/${assets.length})`);
    const r = await msg(tabId, { t: "asset", name: a.name, dataUrl: a.dataUrl });
    await diag({ step: "asset", name: a.name, how: r.how, chips: r.chips, closed: r.closed });
    if (!r.ok) { if (RC.dumpOnFail !== false) await dumpPage(tabId, "picker"); await fail("asset", (r.why || "ما زبطت") + " — " + a.label); }
  }
  s = await msg(tabId, { t: "state" });
  if (s.chips !== assets.length) await fail("assets", `بخانة الطلب ${s.chips} صور بدل ${assets.length}`);
  if (s.picker || s.panel || s.viewer) { await tidy(tabId, "4"); s = await msg(tabId, { t: "state" }); if (s.picker || s.panel || s.viewer) await fail("assets-close", "نافذة ضلّت مفتوحة بعد ما حطّيت الصور"); }

  await step("5/8 ✍️ عم اكتب السكربت");
  const prompt = fitRatio(prompt0, ratio); // بالأبعاد يلي انختارت فعلاً
  const ty = await msg(tabId, { t: "type", text: prompt }), want = prompt.replace(/\s+/g, "").length;
  if (!ty.ok || ty.len < want * 0.9) await fail("type", `السكربت ما انكتب كامل (${ty.len || 0} من ${want})`);

  await step("6/8 ▶️ عم ابعت الطلب لـ Flow");
  let before = await msg(tabId, { t: "state" });
  for (let i = 0; i < 60 && before.subOff; i++) { await sleep(1000); before = await msg(tabId, { t: "state" }); } // ناطرين الصور تخلص رفع
  if (before.subOff) await fail("submit-off", "زر «بدء الإنشاء» ضل مطفي");
  if (before.chips !== assets.length || before.len < want * 0.9) await fail("before-submit", "خانة الطلب تغيّرت قبل الإرسال");
  const prev = new Set(before.imgs.map((o) => o.s));
  // (1.3.5) إضافات Flow المعروفة بتشتغل بـ «تبويب Flow فعّال/ظاهر قدّامك». بـ 0.9–1.0 الكبسة كانت تمشي لأنو flow-awake كان يخلّي الصفحة تفكّر حالها
  // مركّزة؛ انشال (غوغل اشتكى من تعديل الصفحة). هلق منجيب نافذة Flow لقدّام فعلياً قبل الكبسة (متل ما بيعمل الإنسان)
  try { const t = await chrome.tabs.get(tabId); await chrome.windows.update(t.windowId, { focused: true }); await chrome.tabs.update(tabId, { active: true }); await sleep(1200); } catch {}
  const sb = await msg(tabId, { t: "submit" }); if (!sb.ok) await fail("submit", sb.why);
  let started = null, how = "click", asked = false;
  // (1.3.4) Flow ما بيقبل الإرسال إلا من إيد إنسان (الكبسة وEnter المصطنعين ما بيمشو، والمقلّدين جابو «أنشطة غير معتادة»).
  // فبعد 8 ثواني: نافذة Flow بتطلع لقدّام وبتنبّه صاحب المتجر يكبس Enter، والإضافة بتستنّى لـ 15 دقيقة وبتكمّل الباقي لحالها
  for (let i = 0; i < 900 && !started; i++) {
    if (i === 5 && how === "click") { const x0 = await msg(tabId, { t: "state" }); if (x0.len >= before.len * 0.9 && x0.chips === before.chips) { await msg(tabId, { t: "enter" }); how = "enter"; } }
    if (i === 12 && !asked) { asked = true; how = "human"; await step("👆 اكبس Enter بنافذة Flow (كلشي جاهز: الصور والسكربت) — والباقي عليّ"); try { const t = await chrome.tabs.get(tabId); await chrome.windows.update(t.windowId, { focused: true, drawAttention: true }); chrome.notifications && chrome.notifications.create("ko-press", { type: "basic", iconUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==", title: "KO SPORT — Flow", message: "اكبس Enter بنافذة Flow: الصورة والسكربت جاهزين", requireInteraction: false, priority: 2 }); } catch {} }
    await sleep(1000); const x = await msg(tabId, { t: "state" });
    if (x.errs.blocked > before.errs.blocked) { await shot("blocked"); throw E.blocked("غوغل: «لاحظنا بعض الأنشطة غير المعتادة»"); }
    if (x.len < before.len / 3 || x.chips < before.chips || x.errs.total > before.errs.total || x.busy > before.busy || x.imgs.some((o) => !prev.has(o.s) && o.rw >= 120)) started = x;
  }
  if (!started) await fail("not-started", "ما حدا كبس Enter بنافذة Flow خلال 15 دقيقة");
  try { chrome.notifications && chrome.notifications.clear("ko-press"); } catch {}
  await diag({ step: "submitted", how });

  await step("7/8 🎨 Flow عم يرسم…");
  const [rw0, rh0] = ratio.split(":").map(Number), wantR = rw0 / rh0, bad = new Set();
  const fits = (w, h) => w >= 500 && h >= 500 && Math.abs(Math.log((w / h) / wantR)) < 0.06;
  const t0 = Date.now(); let cand = null, shotDone = false;
  while (Date.now() - t0 < 180_000 && !cand) {
    await sleep(3000);
    if (!shotDone && Date.now() - t0 > 20000) { shotDone = true; shot("drawing"); }
    const x = await msg(tabId, { t: "state" });
    if (x.errs.blocked > before.errs.blocked) { await shot("blocked"); throw E.blocked("غوغل: «لاحظنا بعض الأنشطة غير المعتادة»"); }
    if (x.errs.limit > before.errs.limit) { await shot("limit"); throw E.limit("Flow: بلغت الحد الأقصى للاستخدام"); }
    if (x.errs.total > before.errs.total) { const t = (await msg(tabId, { t: "probe" }).catch(() => ({}))).texts || []; await shot("flow-error"); throw E.item("Flow رفض الصورة" + (x.errs.policy > before.errs.policy ? " (سياسة المحتوى)" : "") + ": " + t.filter((q) => /تعذ|couldn|failed/i.test(q)).slice(0, 2).join(" ").slice(0, 160)); }
    for (const o of x.imgs) {
      if (prev.has(o.s) || bad.has(o.s)) continue;
      if (/^ko-|^(logo|product)\.jpe?g$/i.test(o.n || "")) { bad.add(o.s); continue; } // صورة رفعناها نحنا (اسمها ko-…)
      if (o.w < 500 || o.h < 500 || o.rw < 120 || o.rh < 120) continue; // لسا عم تتحمّل (نسخة صغيرة): منرجع نشوفها الدورة الجاية
      if (!fits(o.w, o.h)) { bad.add(o.s); await diag({ step: "skip-img", w: o.w, h: o.h, rw: o.rw, n: o.n, want: ratio }); continue; }
      cand = o; break;
    }
  }
  if (!cand) { await shot("no-result"); throw E.noresult("Flow ما طلّع صورة خلال 3 دقايق"); }

  await step("8/8 📥 عم آخد الصورة بالدقة الكاملة");
  await sleep(1500);
  const g = await msg(tabId, { t: "grab", src: cand.s });
  if (!g.ok) await fail("grab", g.why || "ما قدرت آخد الصورة");
  const d = g.dataUrl || (g.src ? await asDataUrl(g.src, true).catch(() => null) : null);
  if (!d) await fail("grab-data", "طلعت صورة بس ما قدرت اسحبها");
  const fp = await dhash(d);
  if (!fits(fp.w, fp.h)) await fail("grab-size", `الصورة يلي انسحبت ${fp.w}×${fp.h} مو ${ratio}`);
  for (const gd of guard) if (ham(fp.bits, gd) <= 6) await fail("grab-same", "الصورة يلي انسحبت هي نفس الصورة يلي رفعناها (مو النتيجة)");
  await tidy(tabId, "8");
  await diag({ step: "got", w: fp.w, h: fp.h, from: g.from });
  return d;
}

// ===== التشغيل =====
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === "fready") { const f = s.tab && readyWait.get(s.tab.id); if (f) { readyWait.delete(s.tab.id); f(); } return; }
  if (m.t === "token") { chrome.storage.session.set({ tok: m.token, site: m.site }); getExtKey(m.token, m.site); return; }
  if (m.t === "start") { chrome.storage.local.set({ on: true, perr: 0, blocked: 0 }).then(() => chrome.storage.session.set({ lockAt: 0 })).then(() => setSt({ pauseUntil: 0, msg: "▶️ بلّشت…" })).then(() => run(true)); return; }
  if (m.t === "report") { remote().then(() => beat("button")).then(() => probeNow()).then(async () => { const { tabId } = await L("tabId"); if (tabId) { await shot("button"); await dumpPage(tabId, ""); } }).then(() => reply({ ok: true }), (e) => { report({ step: "err", where: "report", err: String(e.message || e) }); reply({ ok: false }); }); return true; }
  if (m.t === "stop") { chrome.storage.local.set({ on: false }); setSt({ msg: "⏸ وقّفتها" }); return; }
  if (m.t === "project") { chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(async ([t]) => { if (t && FLOW_RE.test(t.url || "") && /\/project\//.test(t.url || "")) { const e = await pageEmail(t.id).catch(() => ""); const { projects = {} } = await L("projects"); projects[e || "-"] = t.url; await chrome.storage.local.set({ projects, ...(e ? { cur: e } : {}) }); log("📌 مشروع " + (e || "") + ": " + t.url); reply({ ok: true }); } else reply({ ok: false }); }); return true; }
  if (m.t === "accts") { accts().then((old) => setAccts(m.list.map((e) => old.find((a) => a.email === e) || { email: e, on: true, lim: {} }))).then(() => reply({ ok: true })); return true; }
  if (m.t === "reset") { accts().then((A) => setAccts(A.map((a) => ({ ...a, lim: {}, skip: 0 })))).then(() => chrome.storage.local.set({ lim0: {}, fails: {}, xfails: {}, nores: {} })).then(() => setSt({ pauseUntil: 0 })).then(() => reply({ ok: true })); return true; }
});
async function probeNow() {
  const A = await auth(); const tabId = await flowTab(); const p = await msg(tabId, { t: "probe" });
  if (A) await post(A.site, A.tok, "/api/wholesale/extlog", { v: VER, flow: 1, step: "flow-probe", p }).catch(() => {});
  await log(`🔎 فحصت صفحة Flow (${(p.buttons || []).length} زر) وبعتت الفحص`);
  return { ok: true };
}
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(async () => {
  await remote();
  const once = async (key, fn) => { const v = RC[key]; if (!v) return; const doneKey = key + "Done", { [doneKey]: d = 0 } = await L(doneKey); if (v === d) return; await chrome.storage.local.set({ [doneKey]: v }); await fn().catch((e) => report({ step: "err", where: key, err: String(e.message || e) })); };
  await once("reload", async () => { await report({ step: "reload", from: VER }); setTimeout(() => chrome.runtime.reload(), 500); });
  await once("shot", () => shot("remote"));
  await once("start", async () => { await chrome.storage.local.set({ on: true, perr: 0 }); await chrome.storage.session.set({ lockAt: 0 }); await setSt({ pauseUntil: 0, msg: "▶️ بلّشت (من بعيد)" }); });
  await once("probe", () => probeNow());
  await once("dump", async () => { const { tabId } = await L("tabId"); if (tabId) await dumpPage(tabId, RC.dumpOpen || ""); });
  await once("reset", async () => { await chrome.storage.local.set({ fails: {}, xfails: {}, lim0: {}, nores: {}, perr: 0 }); const A = await accts(); await setAccts(A.map((a) => ({ ...a, lim: {}, skip: 0 }))); await chrome.storage.session.set({ lockAt: 0 }); await setSt({ pauseUntil: 0 }); await report({ step: "reset", n: RC.reset }); });
  if (RC.stop3) await chrome.storage.local.set({ on: false }); // (stop/stop2 للنسخ القديمة بس)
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
  const keep = setInterval(() => chrome.storage.session.set({ lockAt: Date.now() }), 20_000);
  try { await loop(); } catch (e) { await setSt({ msg: "⚠️ " + String(e.message || e) }); await report({ step: "err", where: "loop", err: String((e && e.message) || e).slice(0, 300), stack: String((e && e.stack) || "").slice(0, 500) }); }
  finally { clearInterval(keep); await chrome.storage.session.set({ lockAt: 0 }); }
}

async function loop() {
  const A0 = await auth(); if (!A0) { await setSt({ msg: "افتح لوحة التحكم بالموقع مرة وحدة لحتى تاخد الإضافة مفتاحها" }); return; }
  const S = A0.site, tok = A0.tok, by = await prof();
  const diag = (o) => post(S, tok, "/api/wholesale/extlog", { v: VER, flow: 1, ...o }).catch(() => {});
  STEPDIAG = diag;
  const notify = async (kind, text) => { const { nAt = {} } = await L("nAt"); if (Date.now() - (nAt[kind] || 0) < 30 * 60_000) return; nAt[kind] = Date.now(); await chrome.storage.local.set({ nAt }); await post(S, tok, "/api/wholesale/notify", { kind, text }).catch(() => {}); };
  const logoUrl = await shrink(await asDataUrl(S + "/brand/ws-logo.png?v=1").catch(() => ""), 512, 0.92).catch(() => "");
  const logoFp = logoUrl ? (await dhash(logoUrl).catch(() => null)) : null;
  let { fails = {}, xfails = {} } = await L(["fails", "xfails"]);
  const doneIds = new Set(); let done = 0;
  const busyBy = (x) => x.ecBy && x.ecBy !== by && Date.now() - (x.ecAt || 0) < 10 * 60_000;

  // الحساب المفتوح هلق بالنافذة
  { const tabId = await flowTab(); const e = await pageEmail(tabId); if (e) await chrome.storage.local.set({ cur: e }); }

  while ((await L("on")).on) {
    const j = await api(S, tok, "/api/wholesale"); const items = j.items || [];
    const base = String((j.cfg || {}).prompt || "").trim();
    if (!base) { await setSt({ msg: "ما في سكربت محفوظ بقسم الجملة" }); return; }
    const todo = items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && !doneIds.has(x.id) && (fails[x.id] || 0) < 2 && !busyBy(x));
    const extra = items.filter((x) => x.ed && !x.job && need(x).length && !doneIds.has(x.id) && (xfails[x.id] || 0) < 2 && !busyBy(x));
    if (!todo.length && !extra.length) { await setSt({ left: 0, msg: `✅ خلصو كل الصور${done ? ` (${done} بهالتشغيلة)` : ""} — بفحص كل دقيقة إذا نزل شي جديد` }); return; }

    // الحساب: المفتوح هلق إذا لسا فيه حصة، وإلا يلي بعدو بالقائمة
    const A = await accts(), now = Date.now(), { cur = "" } = await L("cur");
    let a = A.find((q) => q.email === cur) || (A.length ? null : { email: cur, on: true, lim: (await L("lim0")).lim0 || {} });
    if (!a || !avail(a, now)) {
      const order = A.length ? [...A.slice(A.findIndex((q) => q.email === cur) + 1), ...A.slice(0, A.findIndex((q) => q.email === cur) + 1)] : [];
      const nx = order.find((q) => avail(q, now));
      if (!nx) { const back = Math.min(...(A.length ? A : [a]).flatMap((q) => MODELS.map(([k]) => (q.lim || {})[k] || Infinity))); const at = isFinite(back) ? back : now + 3600_000; await setSt({ pauseUntil: at, msg: `⏸ كل الحسابات خلصت حصّتها — برجع لحالي الساعة ${hhmm(at)}` }); await notify("flow-quota", `⏸ إضافة Flow: كل الحسابات خلصت حصّتها اليوم. بترجع تكمّل لحالها الساعة ${hhmm(at)}.`); return; }
      if (!(await switchTo(nx.email))) { const B = await accts(); const z = B.find((q) => q.email === nx.email); if (z) { z.skip = Date.now() + 6 * 3600_000; await setAccts(B); } await log(`⚠️ ما قدرت افتح Flow بحساب ${nx.email} (لازم يكون مسجّل دخول بإيدج) — تخطّيتو 6 ساعات`); continue; }
      a = (await accts()).find((q) => q.email === nx.email) || nx;
    }
    if (!(await ensureOn(a.email))) { await log(`⚠️ ما قدرت افتح مشروع Flow${a.email ? " لحساب " + a.email : ""}`); await setSt({ msg: "⚠️ ما قدرت افتح مشروع بـ Flow — افتح مشروع بإيدك واكبس «📌»، أو قول لـ Claude" }); await chrome.storage.local.set({ on: false }); return; }
    const k = modelFor(a, now), kname = KNAME[k];
    const isNew = todo.length > 0, x = isNew ? todo[0] : extra[0], left = todo.length + extra.length;
    await setSt({ left, msg: `⚡ ${x.name || x.id}${isNew ? "" : " (صور زيادة)"} — ${kname}${a.email ? " — " + a.email : ""} (باقي ${left})` });
    const cl = await post(S, tok, "/api/wholesale/claim", { id: x.id, by, nonce: await nonce(), ...(isNew ? {} : { extra: true }) }).catch(() => ({ ok: false }));
    if (!cl.ok) { doneIds.add(x.id); await diag({ step: "claim-no", id: x.id, cl }); await sleep(1500); continue; }

    const from = x.orig || x.img, cs = cols(x), got = {}, colors = [];
    let main = "", stopErr = null;
    try {
      const src = await shrink(await asDataUrl(S + from), 1536, 0.88);
      const srcFp = await dhash(src).catch(() => null);
      const assets = [{ name: `ko-${x.id}.jpg`, label: "صورة المنتج", dataUrl: src }, ...(logoUrl ? [{ name: "ko-logo.jpg", label: "الشعار", dataUrl: logoUrl }] : [])];
      const guard = [srcFp && srcFp.bits, logoFp && logoFp.bits].filter(Boolean);
      const ratio = ratioOf(base);
      const make = async (pr) => upload(S, tok, await gen({ k, prompt: pr, assets, ratio, diag, guard }));
      if (isNew) main = await make(base + RULES + TINT + (cs.length > 1 ? `\nThis photo shows the same product in ${cs.length} colours: keep ALL ${cs.length} together in ONE group photo, neatly arranged side by side.` : ""));
      try {
        if (isNew) for (const c of cs.length > 1 ? cs : []) colors.push(await make(base + RULES + COLOR(c, cs.length)));
        for (const [key, pr] of need(x)) got[key] = await make(pr);
      } catch (e) { if (!main && !Object.keys(got).length) throw e; stopErr = e; await diag({ step: "extra-miss", id: x.id, err: String(e.message || e).slice(0, 200) }); }
      if (isNew) {
        if (cs.length > 1 && colors.length < cs.length) for (let i = colors.length; i < cs.length; i++) colors.push(cs[i].img || cs[i].u || from);
        await post(S, tok, "/api/wholesale/set-ed", { id: x.id, img: main, orig: from, edp: hash(base), colors: cs.length > 1 ? colors : [], ...got });
      } else if (Object.keys(got).length) await post(S, tok, "/api/wholesale/set-ed", { id: x.id, extra: true, ...got });
      if (!(stopErr && stopErr.limit)) doneIds.add(x.id); // إذا الحصة خلصت بالنص: الصور الناقصة بتكمل بالموديل/الحساب يلي بعدو بنفس التشغيلة
      done++; await chrome.storage.local.set({ perr: 0 });
      { const { nores = {} } = await L("nores"); nores[a.email + ":" + k] = 0; await chrome.storage.local.set({ nores }); }
      const ex = Object.keys(got).map((q) => NM[q]);
      await log(`${isNew ? "✅" : "➕"} ${x.name || x.id}${cs.length > 1 && isNew ? ` (${cs.length} ألوان)` : ""}${ex.length ? (isNew ? " + " : ": ") + ex.join(" و") : ""} — ${kname}`);
      if (stopErr && (stopErr.limit || stopErr.blocked || stopErr.page)) throw stopErr;
    } catch (e) {
      const m = String((e && e.message) || e);
      if (e && e.blocked) { // غوغل وقّف الطلب: منوقّف كلشي ومنخبّر صاحب المتجر (ما منحاول نلفّ على فحص غوغل)
        await chrome.storage.local.set({ on: false, blocked: Date.now() });
        await log("⛔ " + m + " — وقّفت الإضافة"); await diag({ step: "blocked", email: a.email, k });
        await setSt({ msg: "⛔ غوغل وقّف الطلب وكتب «لاحظنا أنشطة غير معتادة». وقّفت الإضافة. قول لـ Claude." });
        await notify("flow-blocked", "⛔ إضافة Flow: غوغل وقّف طلب وكتب «لاحظنا بعض الأنشطة غير المعتادة». وقّفت الإضافة لحالها. احكي مع Claude قبل ما تشغّلها.");
        return;
      } else if (e && e.limit) {
        const until = Date.now() + DAY; await limitAcct(a.email, k, until);
        await log(`⏸ ${kname} خلصت حصّتو${a.email ? " بـ " + a.email : ""} — برجعلو الساعة ${hhmm(until)}`); await diag({ step: "limit", k, email: a.email, text: m.slice(0, 200) });
      } else if (e && e.noresult) {
        const key = a.email + ":" + k, { nores = {} } = await L("nores"); nores[key] = (nores[key] || 0) + 1; await chrome.storage.local.set({ nores });
        await log(`⚠️ ${kname}: ما طلعت صورة (${nores[key]}/2)`); await diag({ step: "noresult", k, email: a.email, n: nores[key] });
        if (nores[key] >= 2) { nores[key] = 0; await chrome.storage.local.set({ nores }); await limitAcct(a.email, k, Date.now() + 6 * 3600_000); await log(`⏸ ${kname} ما عم يطلّع شي — وقّفتو 6 ساعات بهالحساب`); }
      } else if (e && e.page) { // خطوة ما زبطت: منسكّر Flow ومنفتحو من جديد، 3 مرات ورا بعض وبعدين منوقف
        const perr = ((await L("perr")).perr || 0) + 1; await chrome.storage.local.set({ perr });
        await log(`⚠️ ${m}${perr < 3 ? ` — عم افتح Flow من جديد (${perr}/3)` : ""}`); await diag({ step: "page-err", err: m.slice(0, 200), n: perr });
        const { tabId: tid } = await L("tabId"); if (tid) { const t = await chrome.tabs.get(tid).catch(() => null); if (t) await chrome.windows.remove(t.windowId).catch(() => {}); }
        await chrome.storage.local.remove("tabId");
        if (perr >= 3) { await chrome.storage.local.set({ on: false }); await setSt({ msg: "⚠️ " + m + " — وقّفت بعد 3 محاولات. قول لـ Claude." }); await notify("flow-stuck", "⚠️ إضافة Flow علقت 3 مرات ورا بعض ووقّفت: " + m.slice(0, 150)); return; }
      } else { const F = isNew ? fails : xfails; F[x.id] = (F[x.id] || 0) + 1; await chrome.storage.local.set({ fails, xfails }); await log(`❗ ${x.name || x.id}: ${m}`); await diag({ step: "fail", id: x.id, err: m.slice(0, 200) }); }
      await sleep(3000);
    }
    await sleep(4000 + Math.random() * 4000); // طلب ورا طلب، بلا ضغط على Flow
  }
}
