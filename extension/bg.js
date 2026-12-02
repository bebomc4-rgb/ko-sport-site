// الدماغ: بيجيب صور الجملة يلي ما انعدّلت من الموقع، بيعدّلها بـ Gemini بتبويب مخفي، بيرفعها، وبيحطها بمكانها.
// بيكمّل لحالو كل ما المتصفح مفتوح (حتى لو اللوحة مسكّرة)، وإذا Gemini وصل للحد اليومي بيرتاح 3 ساعات وبيرجع.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let DIAG = null; let PROF = ""; chrome.storage.local.get("prof").then(({ prof }) => { PROF = prof || Math.random().toString(36).slice(2, 10); if (!prof) chrome.storage.local.set({ prof: PROF }); });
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
  if (m.t === "doHard") { chrome.storage.local.set({ doHard: !!m.on }); }
  if (m.t === "par") { chrome.storage.local.set({ par: Math.max(1, Math.min(6, +m.n || 3)) }); }
  if (m.t === "use") { chrome.storage.local.set({ curU: +m.u }); }
  if (m.t === "hard") { accts().then((A) => { const a = A.find((x) => x.u === +m.u); if (a) a.hard = !!m.on; chrome.storage.local.set({ accts: A }); }); }
  if (m.t === "toggle") { accts().then((A) => { const a = A.find((x) => x.u === +m.u); if (a) { a.on = !!m.on; if (m.on) delete a.pauseUntil; } chrome.storage.local.set({ accts: A }); }); }
  if (m.t === "gready" && s.tab) { const f = readyWait.get(s.tab.id); if (f) { readyWait.delete(s.tab.id); f(); } }
});
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(() => run());
chrome.runtime.onStartup.addListener(() => run());
// مع كل تحديث للإضافة: منمسح عدّاد الفشل (الصور يلي فشلت بسبب غلط قديم بترجع تنجرّب)
chrome.runtime.onInstalled.addListener(() => { chrome.storage.local.set({ fails: {} }); chrome.storage.session.set({ lockAt: 0 }); });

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
// (1.7) صاحب المتجر: «النت مو بطيء، شغّل كلشي بسرعة البرق». قست: صورة 124KB بتجهز بـ 0.6 ثانية بتبويب ظاهر،
// بس التبويب المخفي (المثبّت بالخلفية) إيدج بيبطّئو وبينيّمو، فكان الرفع يعلق. هلق كل عامل إلو نافذة صغيرة لحالها (ظاهرة، ما بتنام)،
// وفي كذا عامل سوا (كل واحد بحساب)، يعني كذا صورة بنفس الوقت
const W = new Map(); // رقم العامل → tabId
let winMaking = Promise.resolve();
async function geminiTab(k = 0) {
  const run1 = async () => {
    const { wins = {} } = await chrome.storage.session.get("wins");
    const id = wins[k]; if (id) { try { const t = await chrome.tabs.get(id); if (t) { W.set(k, id); return id; } } catch {} }
    const w = await chrome.windows.create({ url: "https://gemini.google.com/app", type: "popup", focused: false, width: 520, height: 760, left: 20 + k * 60, top: 20 + k * 40 });
    const tid = w.tabs[0].id; try { await chrome.tabs.update(tid, { autoDiscardable: false }); } catch {}
    wins[k] = tid; await chrome.storage.session.set({ wins }); W.set(k, tid); return tid;
  };
  const p = winMaking.then(run1, run1); winMaking = p.catch(() => {}); return p;
}
async function freshChat(tabId, u) {
  const p = new Promise((res, rej) => { readyWait.set(tabId, res); setTimeout(() => rej(new Error("صفحة Gemini ما فتحت")), 45000); });
  await chrome.tabs.update(tabId, { url: `https://gemini.google.com/u/${u || 0}/app` });
  await p; await sleep(600);
}
// كل الانتظار هون (مؤقّتات الإضافة ما بتتبطّأ)، والصفحة بس بتنفّذ أوامر
async function geminiEdit(images, prompt, u, k = 0) {
  const tabId = await geminiTab(k);
  await freshChat(tabId, u);
  const ask = (m) => chrome.tabs.sendMessage(tabId, m).catch((e) => ({ ok: false, err: e.message }));
  const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await ask({ t: "state" }); if (v && fn(v)) return v; await sleep(300); } return null; };
  const s0 = await until((v) => v.editor, 30000); if (!s0) return { err: "ما لقيت خانة الكتابة بـ Gemini (يمكن مو مسجّل دخول)" };
  const before = s0.resp, p0 = s0.previews;
  // (1.9.2) «Gemini ما قبل الصور»: اللزق من عالم الإضافة المعزول بيوصل للصفحة بلا الصور (clipboardData بيضيع بين العالمين).
  // هلق منلزق من جوّا الصفحة نفسها (world: MAIN)، متل ما جرّبناه وزبط
  try {
    const [pr] = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", args: [images], func: async (imgs) => {
      const dt = new DataTransfer();
      for (let i = 0; i < imgs.length; i++) { const b = await (await fetch(imgs[i])).blob(); dt.items.add(new File([b], i ? "logo.jpg" : "product.jpg", { type: b.type || "image/jpeg" })); }
      const ed = document.querySelector("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]"); ed.focus();
      if (!ed) return "no-editor";
      const ok = ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
      return "pasted " + dt.files.length + " defaultPrevented=" + !ok;
    } });
    if (DIAG && pr && pr.result !== "pasted 2 defaultPrevented=true" && pr.result !== "pasted 1 defaultPrevented=true") DIAG({ step: "paste", r: pr.result });
  } catch (e) { if (DIAG) DIAG({ step: "paste-throw", e: String(e && e.message) }); await ask({ t: "attach", images }); }
  if (!(await until((v) => v.previews >= p0 + images.length, 8000))) {
    // (1.9.3) اللزق ما زبط: منجرّب السحب والإفلات (drop) على مربع الكتابة، من جوّا الصفحة
    await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", args: [images], func: async (imgs) => {
      const dt = new DataTransfer();
      for (let i = 0; i < imgs.length; i++) { const b = await (await fetch(imgs[i])).blob(); dt.items.add(new File([b], i ? "logo.jpg" : "product.jpg", { type: b.type || "image/jpeg" })); }
      const z = document.querySelector("[xapfileselectordropzone]") || document.querySelector("rich-textarea") || document.body;
      for (const t of ["dragenter", "dragover", "drop"]) z.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true }));
    } }).catch(() => {});
    if (!(await until((v) => v.previews >= p0 + images.length, 12000))) {
      // تشخيص: شو شايفين بالصفحة، منبعتو للموقع لحتى نعرف السبب
      try {
        const [r] = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: () => {
          const q = (s) => document.querySelectorAll(s).length;
          const ed = document.querySelector("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]");
          const box = ed && (ed.closest("input-area-v2, .input-area, fieldset, form") || ed.parentElement);
          return { url: location.href, ua: navigator.userAgent.slice(0, 120), w: innerWidth, editor: !!ed, richTA: q("rich-textarea"), qlEditor: q(".ql-editor"), dropzone: q("[xapfileselectordropzone]"), chips: q("uploader-file-preview"), fileInputs: q("input[type=file]"), blobImgs: q('img[src^="blob:"]'),
            tags: [...new Set([...document.querySelectorAll("*")].map((e) => e.tagName.toLowerCase()).filter((t) => t.includes("-")))].slice(0, 60).join(","), box: box ? box.outerHTML.replace(/\s+/g, " ").slice(0, 1500) : "" };
        } });
        if (DIAG) await DIAG({ step: "attach", r: r && r.result });
      } catch (e) { if (DIAG) await DIAG({ step: "attach-diag-failed", e: String(e && e.message) }); }
      return { err: "Gemini ما قبل الصور (ما طلعت معاينة)" };
    }
  }
  // (1.6) منستنى الرفع يخلص فعلاً (النت البطيء): لحد 3 دقايق
  if (!(await until((v) => v.previews >= p0 + images.length && !v.uploading, 180000))) return { err: "رفع الصور لـ Gemini طوّل أكتر من 3 دقايق (النت بطيء)" };
  await ask({ t: "type", text: prompt });
  if (!(await until((v) => v.send && !v.uploading, 120000))) return { err: "زر الإرسال ما اشتغل" };
  await ask({ t: "send" });
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    await sleep(700); chrome.storage.session.set({ lockAt: Date.now() });
    const v = await ask({ t: "state" }); if (!v || v.resp <= before) continue;
    if (v.img && !v.busy) { await sleep(400); const g = await ask({ t: "grab" }); if (g && g.ok) return { ok: true, dataUrl: g.dataUrl }; }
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
  if (!tok) { // (1.9.1) اللوحة صارت على /admin (بلا .html) فما كانت الإضافة تاخد الدخول. ومنجرّب ناخدو من أي تبويب لوحة مفتوح
    const T = await chrome.tabs.query({ url: ["https://ko-sport.online/admin*", "https://ko-sport.pages.dev/admin*"] }).catch(() => []);
    for (const t of T) { try { await chrome.tabs.reload(t.id); } catch {} }
    await setSt({ msg: T.length ? "عم آخد الدخول من لوحة التحكم المفتوحة… اكبس «ابدأ» كمان مرة بعد ثواني" : "افتح لوحة التحكم (ko-sport.online/admin) مرة وحدة لحتى الإضافة تاخد الدخول" }); return; }
  // قفل بيضل حتى لو الإضافة نامت وصحيت
  const { lockAt } = await chrome.storage.session.get("lockAt");
  if (lockAt && Date.now() - lockAt < 4 * 60_000) return;
  await chrome.storage.session.set({ lockAt: Date.now() });
  running = true;
  const keep = setInterval(() => chrome.storage.session.set({ lockAt: Date.now() }), 20000);
  try {
    const S = site || "https://ko-sport.online";
    DIAG = (o) => api(S, tok, "/api/wholesale/extlog", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ v: chrome.runtime.getManifest().version, ...o }) }).catch(() => {});
    const logo = await shrink(await asDataUrl(S + "/brand/ws-logo.png?v=1").catch(() => ""), 512, 0.92).catch(() => "");
    const { fails = {} } = await chrome.storage.local.get("fails");
    const { par = 3 } = await chrome.storage.local.get("par");
    let items = [], base = "", listAt = 0, stop = false;
    const mine = new Set(), busyAcct = new Set(), busyN = new Map();
    const refresh = async (force) => {
      if (!force && Date.now() - listAt < 15000) return;
      const j = await api(S, tok, "/api/wholesale"); items = j.items || []; base = String((j.cfg || {}).prompt || "").trim(); listAt = Date.now();
    };
    // (1.8) صاحب المتجر: «الصور يلي فيها كذا منتج أجّلها لبعدين، ساوي السهل يلي فيه منتج واحد»
    const multi = (x) => (x.colors || []).filter((c) => c && c.name).length > 1;
    const { doHard = false } = await chrome.storage.local.get("doHard");
    const todoOf = () => items.filter((x) => !x.ed && !x.job && (x.name || x.rd) && (fails[x.id] || 0) < 2 && (doHard || !multi(x)) && !mine.has(x.id) && !(x.ecBy && x.ecBy !== PROF && Date.now() - (x.ecAt || 0) < 10 * 60_000));
    const deferred = () => items.filter((x) => !x.ed && multi(x)).length;
    const rules = "\n\nRules: keep the product itself exactly the same (shape, colours, logos, printed text, proportions). The SECOND attached image is the shop logo (KO SPORT): put it small in the BOTTOM-LEFT corner, copied exactly (same letters, shape and colours) — never a dragon or any other logo. Return exactly ONE square image (1:1), no text answer.";
    let doneNow = 0;
    const worker = async (k) => {
      while (!stop) {
        if (!(await chrome.storage.local.get("on")).on) { stop = true; break; }
        await refresh(false).catch(() => {});
        if (!base) { await setSt({ msg: "ما في سكربت محفوظ بقسم الجملة: اكتب السكربت واكبس «احفظ السكربت»" }); stop = true; break; }
        const todo = todoOf();
        const dfr = doHard ? 0 : deferred();
        await setSt({ left: todo.length + mine.size, done: items.filter((x) => x.ed).length + doneNow, total: items.length, msg: todo.length || mine.size ? `⚡ شغّال بـ ${par} نوافذ… باقي ${todo.length + mine.size}${dfr ? ` (و${dfr} فيها كذا لون مأجّلة)` : ""}` : `✅ خلصو الصور السهلة${dfr ? ` — باقي ${dfr} فيها كذا لون (مأجّلة)` : ""}` });
        if (!todo.length) break;
        // حساب فاضي (مو مستعمل بنافذة تانية إذا بيصير): الصعب للبلاس، والسهل للعادي
        const A = await accts(), now = Date.now(), anyHard = A.some((a) => a.on !== false && a.hard);
        const free = (hard) => A.filter((a) => a.on !== false && !(a.pauseUntil > now) && (!doHard || (hard ? (anyHard ? a.hard : true) : !a.hard))); // الصعب مأجّل: البلاس كمان بياخد سهل
        // (1.8) «ما في غير تبويب واحد عم يشتغل»: إذا الحسابات الفاضية أقل من النوافذ، كذا نافذة بتشتغل بنفس الحساب (محادثات منفصلة)
        const pick = (hard) => { const L = free(hard); return L.find((a) => !busyAcct.has(a.u)) || [...L].sort((a, b) => (busyN.get(a.u) || 0) - (busyN.get(b.u) || 0))[0] || null; };
        const x = todo.find((t) => pick(isHard(t, fails))); const acct = x ? pick(isHard(x, fails)) : null;
        if (!x || !acct) {
          if (!free(true).length && !free(false).length) { const soon = Math.min(...A.filter((a) => a.on !== false).map((a) => a.pauseUntil || Infinity)); await setSt({ pauseUntil: isFinite(soon) ? soon : now + 3600_000, msg: "كل حسابات Gemini وصلت للحد — برجع لحالي أول ما يفضى واحد" }); stop = true; }
          if (stop) break; await sleep(3000); continue; // (1.8) ما بتوقف النافذة: بتستنى وبترجع تجرّب
        }
        mine.add(x.id); busyAcct.add(acct.u); busyN.set(acct.u, (busyN.get(acct.u) || 0) + 1);
        try {
          const cl = await api(S, tok, "/api/wholesale/claim", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: x.id, by: PROF }) }).catch(() => ({ ok: false }));
          if (!cl.ok) { await refresh(true).catch(() => {}); continue; }
          const from = x.orig || x.img;
          const src = await shrink(await asDataUrl(S + from), 1536, 0.88);
          const imgs = logo ? [src, logo] : [src];
          const one = async (extra) => {
            const r = await geminiEdit(imgs, base + rules + (extra ? "\nIMPORTANT: " + extra : ""), acct.u, k);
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
          x.ed = 1; doneNow++;
          await log(`✅ ${x.name || x.id}${cs.length > 1 ? ` (${cs.length} ألوان + جماعية)` : ""} — ${acct.email || "u/" + acct.u}`);
        } catch (e) {
          const m = String((e && e.message) || e);
          if (e && e.limit) { await pauseAcct(acct.u, 3 * 3600_000); await log(`⏸ ${acct.email || "u/" + acct.u} وصل للحد — بكمّل بالحساب التاني`); }
          else { fails[x.id] = (fails[x.id] || 0) + 1; await chrome.storage.local.set({ fails }); await log(`❗ ${x.name || x.id}: ${m}`); await sleep(2000); }
        } finally { mine.delete(x.id); const n = (busyN.get(acct.u) || 1) - 1; busyN.set(acct.u, n); if (n <= 0) busyAcct.delete(acct.u); }
      }
    };
    await refresh(true);
    const NW = Math.max(1, Math.min(6, +par || 3)), A0 = await accts();
    await log(`⚡ بلّشت بـ ${NW} نوافذ، و${A0.filter((a) => a.on !== false).length} حساب شغّال`);
    await Promise.all(Array.from({ length: NW }, (_, k) => sleep(k * 1200).then(() => worker(k))));
  } catch (e) { await setSt({ msg: "خطأ: " + String((e && e.message) || e) }); }
  finally { clearInterval(keep); running = false; await chrome.storage.session.set({ lockAt: 0 }); }
}
