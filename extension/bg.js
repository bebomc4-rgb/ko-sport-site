// الدماغ: بيجيب صور الجملة يلي ما انعدّلت من الموقع، بيعدّلها بـ Gemini بتبويب مخفي، بيرفعها، وبيحطها بمكانها.
// بيكمّل لحالو كل ما المتصفح مفتوح (حتى لو اللوحة مسكّرة)، وإذا Gemini وصل للحد اليومي بيرتاح 3 ساعات وبيرجع.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let PROF = ""; chrome.storage.local.get("prof").then(({ prof }) => { PROF = prof || Math.random().toString(36).slice(2, 10); if (!prof) chrome.storage.local.set({ prof: PROF }); });
let running = false;
const st = async () => (await chrome.storage.local.get("st")).st || {};
const setSt = async (p) => { const v = { ...(await st()), ...p, at: Date.now() }; await chrome.storage.local.set({ st: v }); return v; };
const log = async (line) => { const v = await st(); const L = [new Date().toLocaleTimeString("ar-SY") + " — " + line, ...(v.log || [])].slice(0, 40); await setSt({ log: L }); };
const readyWait = new Map();
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.t === "token") chrome.storage.session.set({ tok: m.token, site: m.site });
  if (m.t === "start") { chrome.storage.local.set({ on: true }).then(() => { setSt({ pauseUntil: 0 }); run(); }); }
  if (m.t === "stop") chrome.storage.local.set({ on: false });
  if (m.t === "scan") { scanAccts().then((A) => reply && reply(A)); return true; }
  if (m.t === "use") { chrome.storage.local.set({ curU: +m.u }); }
  if (m.t === "hard") { accts().then((A) => { const a = A.find((x) => x.u === +m.u); if (a) a.hard = !!m.on; chrome.storage.local.set({ accts: A }); }); }
  if (m.t === "toggle") { accts().then((A) => { const a = A.find((x) => x.u === +m.u); if (a) { a.on = !!m.on; if (m.on) delete a.pauseUntil; } chrome.storage.local.set({ accts: A }); }); }
  if (m.t === "gready" && s.tab) { const f = readyWait.get(s.tab.id); if (f) { readyWait.delete(s.tab.id); f(); } }
});
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(() => run());
chrome.runtime.onStartup.addListener(() => run());

function b64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function asDataUrl(url, tok) { const r = await fetch(url, { headers: tok ? { authorization: "Bearer " + tok } : {} }); if (!r.ok) throw new Error("ما قدرت جيب الصورة " + r.status); const t = r.headers.get("content-type") || "image/jpeg"; return `data:${t};base64,` + b64(await r.arrayBuffer()); }
async function shrink(dataUrl, max, q) {
  try {
    const b = await (await fetch(dataUrl)).blob(), bmp = await createImageBitmap(b);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); if (k >= 1 && b.size < 900000) return dataUrl;
    const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const o = await c.convertToBlob({ type: "image/jpeg", quality: q }); return `data:image/jpeg;base64,` + b64(await o.arrayBuffer());
  } catch { return dataUrl; }
}
const hash = (t) => { let h = 5381; for (const ch of String(t)) h = (h * 33 + ch.codePointAt(0)) >>> 0; return h.toString(36); };

// ===== حسابات Gemini (كذا حساب Gmail مسجّلين بإيدج): كل حساب إلو حد يومي، فلما يخلص حد حساب منكمّل بالتاني =====
const accts = async () => (await chrome.storage.local.get("accts")).accts || [{ u: 0, email: "", on: true }];
// (1.2) صاحب المتجر: «خلّي البلاس للصعب»: الحساب المعلّم «للصعب» بياخد بس الصعب (كذا لون بالصورة، أو صورة فشلت قبل)،
// والسهل للحسابات العادية. إذا ما في حساب صعب فاضي، الصعب بيستنى (ما منصرف عليه من العادي إلا إذا ما في ولا حساب صعب)
const isHard = (x, fails) => (x.colors || []).filter((c) => c && c.name).length > 1 || (fails[x.id] || 0) > 0;
async function pickAcct(hard) {
  const A = await accts(), now = Date.now();
  const any = A.some((a) => a.on !== false && a.hard);
  const ok = A.filter((a) => a.on !== false && !(a.pauseUntil > now) && (hard ? (any ? a.hard : true) : !a.hard));
  if (!ok.length) return null;
  const { curU } = await chrome.storage.local.get("curU");
  return ok.find((a) => a.u === curU) || ok[0];
}
async function pauseAcct(u, ms) { const A = await accts(); const a = A.find((x) => x.u === u); if (a) a.pauseUntil = Date.now() + ms; await chrome.storage.local.set({ accts: A }); }
// بيدوّر على الحسابات المسجّلة: بيفتح /u/0 لـ /u/5 وبياخد إيميل كل وحدة (يلي بيتكرر = مو موجود)
async function scanAccts() {
  const tabId = await geminiTab(), old = await accts();
  const p = new Promise((res, rej) => { readyWait.set(tabId, res); setTimeout(() => rej(new Error("x")), 30000); });
  await chrome.tabs.update(tabId, { url: "https://gemini.google.com/app" }); await p.catch(() => {}); await sleep(1500);
  const r = await chrome.tabs.sendMessage(tabId, { t: "scan" }).catch(() => ({ list: [] }));
  const out = (r.list || []).map(({ u, email }) => { const prev = old.find((a) => a.email === email); return { u, email, on: prev ? prev.on !== false : true, ...(prev && prev.hard ? { hard: true } : {}) }; });
  if (out.length) await chrome.storage.local.set({ accts: out });
  await setSt({ msg: `لقيت ${out.length} حساب` });
  return out.length ? out : old;
}
// (1.5) صاحب المتجر: «فتحت 3 تبويبات، و2 نفس الحساب»: تبويب Gemini واحد بس. منلاقي المثبّت الموجود، ومنسكّر الزايدين
// (يلي فتحناهن نحنا)، والفتح محمي بقفل لحتى ما يفتحو تنين سوا
let tabMaking = null;
async function geminiTab() {
  if (tabMaking) return tabMaking;
  tabMaking = (async () => {
    const { gtab } = await chrome.storage.session.get("gtab");
    const mine = await chrome.tabs.query({ url: "https://gemini.google.com/*", pinned: true });
    let keep = mine.find((t) => t.id === gtab) || mine[0];
    for (const t of mine) if (keep && t.id !== keep.id) chrome.tabs.remove(t.id).catch(() => {});
    if (!keep) keep = await chrome.tabs.create({ url: "https://gemini.google.com/app", active: false, pinned: true });
    await chrome.storage.session.set({ gtab: keep.id });
    return keep.id;
  })();
  try { return await tabMaking; } finally { tabMaking = null; }
}
async function freshChat(tabId, u) {
  const p = new Promise((res, rej) => { readyWait.set(tabId, res); setTimeout(() => rej(new Error("صفحة Gemini ما فتحت")), 45000); });
  await chrome.tabs.update(tabId, { url: `https://gemini.google.com/u/${u || 0}/app` });
  await p; await sleep(2500);
}
// كل الانتظار هون (مؤقّتات الإضافة ما بتتبطّأ)، والصفحة بس بتنفّذ أوامر
async function geminiEdit(images, prompt, u) {
  const tabId = await geminiTab();
  await freshChat(tabId, u);
  const ask = (m) => chrome.tabs.sendMessage(tabId, m).catch((e) => ({ ok: false, err: e.message }));
  const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await ask({ t: "state" }); if (v && fn(v)) return v; await sleep(1000); } return null; };
  const s0 = await until((v) => v.editor, 30000); if (!s0) return { err: "ما لقيت خانة الكتابة بـ Gemini (يمكن مو مسجّل دخول)" };
  const before = s0.resp, p0 = s0.previews;
  await ask({ t: "attach", images });
  if (!(await until((v) => v.previews >= p0 + images.length, 20000))) return { err: "Gemini ما قبل الصور (ما طلعت معاينة)" };
  // (1.6) منستنى الرفع يخلص فعلاً (النت البطيء): لحد 3 دقايق
  if (!(await until((v) => v.previews >= p0 + images.length && !v.uploading, 180000))) return { err: "رفع الصور لـ Gemini طوّل أكتر من 3 دقايق (النت بطيء)" };
  await sleep(1000);
  await ask({ t: "type", text: prompt });
  if (!(await until((v) => v.send && !v.uploading, 120000))) return { err: "زر الإرسال ما اشتغل" };
  await ask({ t: "send" });
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    await sleep(1500); chrome.storage.session.set({ lockAt: Date.now() });
    const v = await ask({ t: "state" }); if (!v || v.resp <= before) continue;
    if (v.img && !v.busy) { await sleep(1000); const g = await ask({ t: "grab" }); if (g && g.ok) return { ok: true, dataUrl: g.dataUrl }; }
    if (!v.busy && !v.img && Date.now() - t0 > 25000 && v.text.length > 20) return { err: "Gemini ما رجّع صورة: " + v.text.slice(0, 200), limit: /limit|حد|لاحق|later|tomorrow|غد|quota|reached/i.test(v.text) };
  }
  return { err: "Gemini طوّل أكتر من 3 دقايق" };
}
async function api(site, tok, path, opt = {}) {
  const r = await fetch(site + path, { ...opt, headers: { authorization: "Bearer " + tok, ...(opt.headers || {}) } });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "الموقع رد " + r.status); return j;
}
async function upload(site, tok, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  return (await api(site, tok, "/api/images", { method: "POST", body: blob, headers: { "content-type": blob.type || "image/jpeg" } })).url;
}

async function run() {
  if (running) return;

  const { on } = await chrome.storage.local.get("on"); if (!on) return;
  const s0 = await st(); if (s0.pauseUntil && Date.now() < s0.pauseUntil) return;
  const { tok, site } = await chrome.storage.session.get(["tok", "site"]);
  if (!tok) { await setSt({ msg: "افتح لوحة التحكم (ko-sport.online/admin.html) مرة وحدة لحتى الإضافة تاخد الدخول" }); return; }
  // قفل بيضل حتى لو الإضافة نامت وصحيت (كان يصير تشغيلتين سوا، فكل وحدة تفتح تبويب)
  const { lockAt } = await chrome.storage.session.get("lockAt");
  if (lockAt && Date.now() - lockAt < 4 * 60_000) return;
  await chrome.storage.session.set({ lockAt: Date.now() });
  running = true;
  try {
    const S = site || "https://ko-sport.online";
    const logo = await asDataUrl(S + "/brand/icon-512.png").catch(() => "");
    const { fails = {} } = await chrome.storage.local.get("fails");
    for (let n = 0; n < 1000; n++) {
      await chrome.storage.session.set({ lockAt: Date.now() });
      if (!(await chrome.storage.local.get("on")).on) { await setSt({ msg: "موقّفة" }); break; }
      const j = await api(S, tok, "/api/wholesale");
      const items = j.items || [], cfg = j.cfg || {}, base = String(cfg.prompt || "").trim();
      if (!base) { await setSt({ msg: "ما في سكربت محفوظ بقسم الجملة: اكتب السكربت واكبس «احفظ السكربت»" }); break; }
      const todo = items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && (fails[x.id] || 0) < 2 && !(x.ecBy && x.ecBy !== PROF && Date.now() - (x.ecAt || 0) < 10 * 60_000));
      const left = todo.length, done = items.filter((x) => x.ed).length;
      await setSt({ left, done, total: items.length, msg: left ? `عم عدّل… باقي ${left}` : "✅ كل الصور معدّلة" });
      if (!left) break;
      // منختار شغلة إلها حساب فاضي: الصعب للبلاس، والسهل للعادي
      const hardAcct = await pickAcct(true), easyAcct = await pickAcct(false);
      const x0 = todo.find((x) => (isHard(x, fails) ? hardAcct : easyAcct));
      const acct = x0 ? (isHard(x0, fails) ? hardAcct : easyAcct) : null;
      if (!acct) { const A = await accts(); const soon = Math.min(...A.filter((a) => a.on !== false).map((a) => a.pauseUntil || 0)); await setSt({ pauseUntil: soon || Date.now() + 3600_000, msg: "كل حسابات Gemini وصلت للحد اليومي — برجع لحالي أول ما يفضى واحد" }); break; }
      await chrome.storage.local.set({ curU: acct.u }); await setSt({ acct: acct.email || "u/" + acct.u });
      const x = x0, from = x.orig || x.img;
      // (1.3) إذا الإضافة شغّالة بأكتر من بروفايل إيدج (كل بروفايل 10 حسابات)، منحجز المنتج عالسيرفر لحتى ما ياخدو تنين سوا
      const cl = await api(S, tok, "/api/wholesale/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: x.id, by: PROF }) }).catch(() => ({ ok: false }));
      if (!cl.ok) { fails[x.id] = (fails[x.id] || 0); await sleep(1500); continue; }
      const rules = "\n\nRules: keep the product itself exactly the same (shape, colours, logos, printed text, proportions). The SECOND attached image is the shop logo: when the request mentions the logo, copy that logo exactly. Return exactly ONE square image (1:1), no text answer.";
      try {
        const src = await shrink(await asDataUrl(S + from), 1536, 0.88); // (1.6) أصغر = رفع أسرع عالنت البطيء، وGemini بيرجّع 1024 أصلاً
        const imgs = logo ? [src, logo] : [src];
        const one = async (extra) => {
          const r = await geminiEdit(imgs, base + rules + (extra ? "\nIMPORTANT: " + extra : ""), acct.u);
          if (!r || !r.ok) { const e = new Error((r && r.err) || "Gemini ما رد"); e.limit = r && r.limit; throw e; }
          return upload(S, tok, r.dataUrl);
        };
        const cs = (x.colors || []).filter((c) => c && c.name), colors = [];
        let main;
        if (cs.length > 1) {
          for (const c of cs) colors.push(await one(`This photo shows the same product in ${cs.length} colours. Make the image of ONLY the ${c.name} one${c.hex ? " (colour " + c.hex + ")" : ""}${Array.isArray(c.box) && c.box.length === 4 ? `, around this area [ymin,xmin,ymax,xmax] on a 0-1000 scale: [${c.box.join(",")}]` : ""}. Show that single piece alone; do not show the other colours.`));
          main = await one(`This photo shows the same product in ${cs.length} colours. Keep ALL ${cs.length} colours together in ONE group photo, neatly arranged side by side.`);
        } else main = await one("");
        await api(S, tok, "/api/wholesale/set-ed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: x.id, img: main, orig: from, edp: hash(base), colors: cs.length > 1 ? colors : [] }) });
        await log(`✅ ${x.name || x.id}${cs.length > 1 ? ` (${cs.length} ألوان + جماعية)` : ""}`);
      } catch (e) {
        const m = String((e && e.message) || e);
        if (e && e.limit) { await pauseAcct(acct.u, 3 * 3600_000); await log(`⏸ ${acct.email || "u/" + acct.u} وصل للحد — عم بدّل للحساب التاني`); continue; } // بيكمّل بالحساب يلي بعدو
        fails[x.id] = (fails[x.id] || 0) + 1; await chrome.storage.local.set({ fails });
        await log(`❗ ${x.name || x.id}: ${m}`);
        await sleep(5000);
      }
    }
  } catch (e) { await setSt({ msg: "خطأ: " + String((e && e.message) || e) }); }
  finally { running = false; await chrome.storage.session.set({ lockAt: 0 }); }
}
