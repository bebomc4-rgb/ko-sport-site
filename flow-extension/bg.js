// KO SPORT — تعديل صور الجملة بـ Google Flow (0.1.0)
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
const hhmm = (t) => new Date(t).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });
let PROF = "";
const prof = async () => { if (PROF) return PROF; const { prof: p } = await L("prof"); PROF = p || "flow-" + Math.random().toString(36).slice(2, 8); if (!p) await chrome.storage.local.set({ prof: PROF }); return PROF; };
const NONCE = (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();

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

// ===== الحسابات: [{email, on, lim: {nb3: until, nb21: until}}] =====
const accts = async () => (await L("accts")).accts || [];
async function setAccts(A) { await chrome.storage.local.set({ accts: A }); }
const avail = (a, now) => a.on !== false && MODELS.some(([k]) => !((a.lim || {})[k] > now));
const modelFor = (a, now) => (MODELS.find(([k]) => !((a.lim || {})[k] > now)) || [])[0] || null;

// ===== تبويب Flow =====
const readyWait = new Map();
async function flowTab() {
  const { project } = await L("project"); if (!project) throw Object.assign(new Error("افتح مشروع بـ Google Flow واكبس «📌 استعمل هالمشروع» من الإضافة"), { stop: true });
  const { tabId } = await L("tabId");
  if (tabId) { const t = await chrome.tabs.get(tabId).catch(() => null); if (t && /^https:\/\/labs\.google\//.test(t.url || t.pendingUrl || "")) return t.id; }
  const t = await chrome.tabs.create({ url: project, active: false, pinned: true });
  await chrome.storage.local.set({ tabId: t.id }); await waitReady(t.id, 45000); await sleep(3000);
  return t.id;
}
function waitReady(tabId, ms) { return new Promise((res) => { const to = setTimeout(() => { readyWait.delete(tabId); res(false); }, ms); readyWait.set(tabId, () => { clearTimeout(to); res(true); }); }); }
async function msg(tabId, m, tries = 3) {
  for (let i = 0; i < tries; i++) { try { const r = await chrome.tabs.sendMessage(tabId, m); if (r) return r; } catch {} await sleep(1500); }
  throw Object.assign(new Error("صفحة Flow ما عم ترد"), { acct: true });
}

// ===== منتج واحد =====
async function doOne(S, tok, x, a, k, base, logo, diag) {
  const tabId = await flowTab();
  const pm = await msg(tabId, { t: "model", k });
  if (!pm.ok) { await diag({ step: "model", k, why: pm.why, menu: pm.menu }); throw Object.assign(new Error(pm.why || "ما قدرت اختار الموديل"), { acct: true }); }
  const src = await shrink(await asDataUrl(S + (x.orig || x.img)), 1536, 0.88);
  const at = await msg(tabId, { t: "attach", images: logo ? [src, logo] : [src] });
  if (!at.ok) { await diag({ step: "attach", why: at.why }); throw Object.assign(new Error(at.why || "ما قدرت ارفع الصور"), { acct: true }); }
  await sleep(4000); // الصور عم ترتفع
  const prev = new Set((await msg(tabId, { t: "state" })).imgs || []);
  if (!(await msg(tabId, { t: "type", text: base + RULES + TINT })).ok) throw Object.assign(new Error("ما لقيت خانة الكتابة"), { acct: true });
  let sent = false;
  for (let i = 0; i < 60 && !sent; i++) { sent = !!(await msg(tabId, { t: "submit" })).ok; if (!sent) await sleep(1000); } // زر الإنشاء بيتفعّل بعد ما يخلص رفع الصور
  if (!sent) throw Object.assign(new Error("زر الإنشاء ما تفعّل (يمكن الصور لسا عم ترتفع)"), { acct: true });
  const t0 = Date.now();
  while (Date.now() - t0 < 5 * 60_000) {
    await sleep(2500);
    const c = await msg(tabId, { t: "check" });
    if (c.limit) throw Object.assign(new Error(c.limit), { limit: true });
    if (c.fail) throw new Error("Flow رفض: " + c.fail.slice(0, 120));
    const nu = (c.imgs || []).filter((s) => !prev.has(s));
    if (nu.length) {
      await sleep(1500);
      const g = await msg(tabId, { t: "grab", src: nu[nu.length - 1] });
      const d = g.dataUrl || (g.src ? await asDataUrl(g.src, true) : null);
      if (!d) throw new Error("طلعت صورة بس ما قدرت اسحبها");
      return d;
    }
  }
  throw new Error("Flow طوّل أكتر من 5 دقايق");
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
    if (t && /^https:\/\/labs\.google\//.test(t.url || "") && !/signin|auth/.test(t.url || "")) { const s2 = await msg(tabId, { t: "state" }).catch(() => ({})); if (s2.box) { if (!/flow\/project|project/.test(t.url) ) await chrome.tabs.update(tabId, { url: project }); await sleep(3000); await chrome.storage.local.set({ cur: a.email, want: "" }); return true; } }
  }
  await chrome.storage.local.set({ want: "" });
  return false;
}

// ===== التشغيل =====
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === "fready") { const f = s.tab && readyWait.get(s.tab.id); if (f) { readyWait.delete(s.tab.id); f(); } return; }
  if (m.t === "token") { chrome.storage.session.set({ tok: m.token, site: m.site }); getExtKey(m.token, m.site); return; }
  if (m.t === "chooser") { log(m.ok ? `✅ اخترت ${m.email} بصفحة غوغل` : `⚠️ ${m.why} — بدّل الحساب بإيدك`); return; }
  if (m.t === "start") { chrome.storage.local.set({ on: true }).then(() => setSt({ pauseUntil: 0 })).then(() => run(true)); return; }
  if (m.t === "stop") { chrome.storage.local.set({ on: false }); return; }
  if (m.t === "project") { chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => { if (t && /^https:\/\/labs\.google\//.test(t.url || "")) { chrome.storage.local.set({ project: t.url, tabId: t.id }); log("📌 المشروع: " + t.url); reply({ ok: true }); } else reply({ ok: false }); }); return true; }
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
chrome.alarms.onAlarm.addListener(() => run());
chrome.runtime.onStartup.addListener(() => run());

async function run(force) {
  const { on } = await L("on"); if (!on) return;
  const now = Date.now(), { lockAt = 0 } = await SS("lockAt"); if (now - lockAt < 4 * 60_000) return;
  const v = await st(); if (!force && v.pauseUntil > now) return;
  await chrome.storage.session.set({ lockAt: now });
  const beat = setInterval(() => chrome.storage.session.set({ lockAt: Date.now() }), 20_000);
  try { await loop(); } catch (e) { await setSt({ msg: "⚠️ " + String(e.message || e) }); if (e && e.stop) await chrome.storage.local.set({ on: false }); }
  finally { clearInterval(beat); await chrome.storage.session.set({ lockAt: 0 }); }
}

async function loop() {
  const A0 = await auth(); if (!A0) { await setSt({ msg: "افتح لوحة التحكم بالموقع مرة وحدة لحتى تاخد الإضافة مفتاحها" }); return; }
  const S = A0.site, tok = A0.tok, by = await prof(), ver = chrome.runtime.getManifest().version;
  const diag = (o) => post(S, tok, "/api/wholesale/extlog", { v: ver, flow: 1, ...o }).catch(() => {});
  const logo = await shrink(await asDataUrl(S + "/brand/ws-logo.png?v=1").catch(() => ""), 512, 0.92).catch(() => "");
  let { fails = {} } = await L("fails");
  let done = 0;
  while ((await L("on")).on) {
    const j = await api(S, tok, "/api/wholesale"); const items = j.items || [];
    const base = String((j.cfg || {}).prompt || "").trim();
    if (!base) { await setSt({ msg: "ما في سكربت محفوظ بقسم الجملة" }); return; }
    const todo = items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && (fails[x.id] || 0) < 2 && !((x.colors || []).filter((c) => c && c.name).length > 1) && !(x.ecBy && x.ecBy !== by && Date.now() - (x.ecAt || 0) < 10 * 60_000));
    if (!todo.length) { await setSt({ left: 0, msg: `✅ خلصو كل الصور${done ? ` (${done} بهالتشغيلة)` : ""}` }); return; }
    // الحساب الحالي، أو يلي بعدو إذا خلصت حصّتو
    let A = await accts(); const now = Date.now();
    const { cur = "" } = await L("cur");
    let a = A.find((x) => x.email === cur && avail(x, now)) || (A.length ? null : { email: cur || "", on: true, lim: (await L("lim0")).lim0 || {} });
    if (!a) {
      const nx = A.find((x) => avail(x, now));
      if (!nx) { const back = Math.min(...A.flatMap((x) => MODELS.map(([k]) => (x.lim || {})[k] || Infinity))); await setSt({ pauseUntil: isFinite(back) ? back : now + 3600_000, msg: `⏸ كل الحسابات خلصت حصّتها — برجع لحالي الساعة ${hhmm(isFinite(back) ? back : now + 3600_000)}` }); return; }
      if (!(await switchTo(nx))) { await log(`⚠️ ما قدرت بدّل لـ ${nx.email} — بدّل بإيدك من Flow`); await setSt({ msg: `⚠️ بدّل الحساب بإيدك لـ ${nx.email} واكبس ابدأ` }); await chrome.storage.local.set({ on: false }); return; }
      a = nx;
    }
    const k = modelFor(a, now); const kname = MODELS.find((m) => m[0] === k)[1];
    const x = todo[0];
    await setSt({ left: todo.length, msg: `⚡ ${x.name || x.id} — ${kname}${a.email ? " — " + a.email : ""} (باقي ${todo.length})` });
    const cl = await post(S, tok, "/api/wholesale/claim", { id: x.id, by, nonce: NONCE }).catch(() => ({ ok: false }));
    if (!cl.ok) { await sleep(2000); continue; }
    try {
      const d = await doOne(S, tok, x, a, k, base, logo, diag);
      const url = await upload(S, tok, d);
      await post(S, tok, "/api/wholesale/set-ed", { id: x.id, img: url, orig: x.orig || x.img, edp: hash(base) });
      done++; await log(`✅ ${x.name || x.id} — ${kname}`);
    } catch (e) {
      const m = String((e && e.message) || e);
      if (e && e.limit) { // خلصت حصة هالموديل بهالحساب: 24 ساعة
        const until = Date.now() + DAY;
        if (A.length) { A = await accts(); const z = A.find((q) => q.email === a.email); if (z) { z.lim = { ...(z.lim || {}), [k]: until }; await setAccts(A); } }
        else { const lim0 = { ...((await L("lim0")).lim0 || {}), [k]: until }; await chrome.storage.local.set({ lim0 }); }
        await log(`⏸ ${kname} خلصت حصّتو${a.email ? " بـ " + a.email : ""} — برجعلو الساعة ${hhmm(until)}`); await diag({ step: "limit", k, email: a.email, text: m.slice(0, 200) });
      } else if (e && e.acct) { await log("⚠️ " + m); await diag({ step: "page", err: m.slice(0, 200) }); await setSt({ msg: "⚠️ " + m + " — اكبس «🔎 افحص Flow» وابعت لـ Claude" }); await chrome.storage.local.set({ on: false }); return; }
      else { fails[x.id] = (fails[x.id] || 0) + 1; await chrome.storage.local.set({ fails }); await log(`❗ ${x.name || x.id}: ${m}`); await diag({ step: "fail", id: x.id, err: m.slice(0, 200) }); }
      await sleep(3000);
    }
    await sleep(2000 + Math.random() * 3000); // بسرعة طبيعية (غوغل بيحط حدود عالنشاط السريع كتير)
  }
}
