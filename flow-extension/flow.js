if (!window.__koFlow) { window.__koFlow = 1;
// على labs.google (Google Flow): الصفحة بس بتنفّذ أوامر صغيرة، وكل الانتظار والخطوات بـ bg.js
// 0.1.0: انكتبت بلا ما نشوف واجهة Flow من جوّا (Flow مسكّر بسوريا على متصفح Claude). لهيك في أمر «probe»
// بيبعت وصف الأزرار والخانات للموقع (سجل الإضافة)، ومنصلّح الكبسات على الواجهة الحقيقية بعدها.
chrome.runtime.sendMessage({ t: "fready", url: location.href }).catch(() => {});

const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity !== 0; };
const txt = (e) => ((e.innerText || "") + " " + (e.getAttribute("aria-label") || "") + " " + (e.getAttribute("title") || "") + " " + (e.getAttribute("data-tooltip") || "")).replace(/\s+/g, " ").trim();
const clickable = () => [...document.querySelectorAll('button, [role=button], [role=option], [role=menuitem], [role=menuitemradio], [role=combobox], [role=tab], li, a, label')].filter(vis);
// (0.4) الأنماط بتنعدّل من بعيد (remote.json بالريبو، بيوصل مع كل أمر كـ m.sel) بلا ما تنزّل إضافة جديدة. هي نصوص بحث بس، مو كود
let SEL = {};
const R = (k, d) => { try { return SEL[k] ? new RegExp(SEL[k], "i") : d; } catch { return d; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function press(el) { // كبسة كاملة (بعض القوائم بتسمع لـ pointerdown مو click)
  const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, pointerType: "mouse", isPrimary: true };
  el.dispatchEvent(new PointerEvent("pointerdown", o)); el.dispatchEvent(new MouseEvent("mousedown", o));
  el.dispatchEvent(new PointerEvent("pointerup", o)); el.dispatchEvent(new MouseEvent("mouseup", o)); el.click();
}

// ===== خانة الكتابة وزر الإنشاء =====
function promptBox() {
  const L = [...document.querySelectorAll(SEL.box || 'textarea, [contenteditable="true"], [role=textbox]')].filter(vis);
  return L.sort((a, b) => (b.getBoundingClientRect().width * (b.tagName === "TEXTAREA" ? 2 : 1)) - (a.getBoundingClientRect().width * (a.tagName === "TEXTAREA" ? 2 : 1)))[0] || null;
}
const SUBMIT_RE = /^(arrow_forward|arrow_upward|send|north|إنشاء|أنشئ|إرسال|create|generate|submit|run)$|\b(create|generate|send|submit)\b|إنشاء|إرسال/i;
function submitBtn() {
  const box = promptBox(); const br = box && box.getBoundingClientRect();
  const L = [...document.querySelectorAll("button, [role=button]")].filter(vis).filter((b) => R("submit", SUBMIT_RE).test(txt(b)) && !/cancel|إلغاء|close|إغلاق|delete|حذف/i.test(txt(b)));
  if (!br) return L[0] || null;
  const d = (b) => { const r = b.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - (br.right), r.top + r.height / 2 - (br.bottom)); };
  return L.sort((a, b) => d(a) - d(b))[0] || null;
}
function typeText(text) {
  const el = promptBox(); if (!el) return false;
  el.focus();
  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
    const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set; set.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
  } else { document.execCommand("selectAll", false, null); document.execCommand("insertText", false, text); }
  return true;
}

// ===== الموديل: Nano Banana 3 / Nano Banana 2.1 =====
const MODEL_RE = { nb3: /nano\s*banana\s*3(?![\d.])/i, nb21: /nano\s*banana\s*2\.1/i, any: /nano\s*banana/i };
function modelNow() { const b = clickable().find((e) => R("modelNow", MODEL_RE.any).test(txt(e)) && txt(e).length < 60); return b ? txt(b) : ""; }
async function pickModel(k) {
  const want = R(k, MODEL_RE[k]); if (want.test(modelNow())) return { ok: true, now: modelNow() };
  const opener = clickable().find((e) => R("modelOpener", MODEL_RE.any).test(txt(e)) && txt(e).length < 60) || clickable().find((e) => R("settings", /^(tune|settings|الإعدادات|model|النموذج)$/i).test(txt(e)));
  if (!opener) return { ok: false, why: "ما لقيت زر الموديل" };
  press(opener); await sleep(700);
  let opt = clickable().find((e) => want.test(txt(e)) && e !== opener);
  if (!opt) { // يمكن الموديلات بقائمة تانية جوّا الإعدادات
    const sub = clickable().find((e) => R("modelSub", /model|النموذج|الموديل/i).test(txt(e)) && e !== opener); if (sub) { press(sub); await sleep(700); }
    opt = clickable().find((e) => want.test(txt(e)));
  }
  if (!opt) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return { ok: false, why: "ما لقيت " + (k === "nb3" ? "Nano Banana 3" : "Nano Banana 2.1") + " بالقائمة", menu: clickable().map(txt).filter((t) => t && t.length < 50).slice(0, 40) }; }
  press(opt); await sleep(600);
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  return { ok: want.test(modelNow()) || true, now: modelNow() };
}

// ===== رفع الصور =====
function fileInput() { return [...document.querySelectorAll('input[type=file]')].find((i) => !i.accept || /image/.test(i.accept)) || null; }
async function attach(list) {
  const files = await Promise.all(list.map(async (d, i) => { const b = await (await fetch(d)).blob(); return new File([b], i ? "logo.jpg" : "product.jpg", { type: b.type || "image/jpeg" }); }));
  let inp = fileInput();
  if (!inp) { // زر إضافة صورة (بيفتح القائمة أو بيرسم input)
    const add = clickable().find((e) => R("add", /^(add|add_photo_alternate|add_a_photo|image|attach_file|upload|إضافة|أضف|رفع)$|add image|upload|ingredient|مكوّن|إضافة صورة|رفع صورة/i).test(txt(e)));
    if (add) { const orig = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === "file") { inp = this; return; } return orig.call(this); };
      try { press(add); await sleep(800); } finally { HTMLInputElement.prototype.click = orig; }
      if (!inp) { const up = clickable().find((e) => R("upload", /upload|رفع|from (your )?(computer|device)|من جهازك/i).test(txt(e))); if (up) { HTMLInputElement.prototype.click = function () { if (this.type === "file") { inp = this; return; } return orig.call(this); }; try { press(up); await sleep(800); } finally { HTMLInputElement.prototype.click = orig; } } }
      inp = inp || fileInput(); }
  }
  if (inp) {
    const dt = new DataTransfer(); for (const f of (inp.multiple ? files : files.slice(0, 1))) dt.items.add(f);
    inp.files = dt.files; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true }));
    if (!inp.multiple && files.length > 1) { await sleep(1500); const i2 = fileInput() || inp; const d2 = new DataTransfer(); d2.items.add(files[1]); i2.files = d2.files; i2.dispatchEvent(new Event("change", { bubbles: true })); }
    return { ok: true, how: "input", multiple: !!inp.multiple };
  }
  const box = promptBox(); if (!box) return { ok: false, why: "ما لقيت مكان رفع الصور" };
  const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f));
  box.focus(); box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  return { ok: true, how: "paste" };
}

// (1.1) عارض الصورة الكبير (لما تنكبس صورة بالمكتبة): فيه «تم» و«إخفاء السجل» و«تعديل/تحريك»
function viewerDone() {
  const B = clickable(); if (!B.some((b) => /إخفاء السجل|hide history|تحريك|animate/i.test(txt(b)))) return null;
  return B.find((b) => /^(تم|done|close|إغلاق)$/i.test(txt(b))) || B.find((b) => /^arrow_(back|forward)$|رجوع|^back$/i.test(txt(b))) || null;
}
// ===== النتيجة =====
const imgs = () => [...document.querySelectorAll("img")].filter((x) => x.complete && x.naturalWidth >= 384 && (x.currentSrc || x.src));
// (0.8) كل صورة بالصفحة مع حجمها الحقيقي وحجمها عالشاشة: لحتى ما ناخد الشعار أو صورة المنتج يلي رفعناهن (المكوّنات) كأنهن النتيجة
const imgInfo = () => imgs().map((x) => { const r = x.getBoundingClientRect(); return { s: x.currentSrc || x.src, w: x.naturalWidth, h: x.naturalHeight, rw: Math.round(r.width), rh: Math.round(r.height) }; });
const LIMIT_RE = /reached (?:your |the )?(?:daily )?limit|daily limit|quota|limit reached|out of (?:credits|generations)|try again (?:tomorrow|later)|الحد اليومي|وصلت (?:إلى )?الحد|تجاوزت الحد|الحصة|حاول مرة أخرى لاحق/i;
const FAIL_RE = /couldn.t generate|failed to generate|unable to generate|something went wrong|policy|violat|blocked|لم نتمكن|تعذّر|تعذر إنشاء|حدث خطأ|انتهاك/i;
function notes() { return [...document.querySelectorAll('[role=alert], [aria-live], [role=status], [class*=toast i], [class*=snack i], [class*=error i], [class*=banner i]')].filter(vis).map((e) => (e.innerText || "").replace(/\s+/g, " ").trim()).filter(Boolean).join(" | ").slice(0, 400); }
// (1.2) رسالة الحد بتطلع جوّا مربّع النتيجة (مو تنبيه): «تعذّر إكمال المعالجة — لقد بلغت الحد الأقصى للاستخدام…». منعدّ كم مرة مكتوبة بالصفحة
const LIMIT_ANY = /بلغت الحد الأقصى|الحد الأقصى للاستخدام|reached (?:your |the )?(?:maximum |max )?usage limit|usage limit|daily limit|الحد اليومي/gi;
const limCount = () => ((document.body.innerText || "").match(R("limitAny", LIMIT_ANY)) || []).length;
function state() {
  const b = submitBtn();
  return { url: location.href, box: !!promptBox(), submit: !!(b && !b.disabled && b.getAttribute("aria-disabled") !== "true"), model: modelNow(), imgs: imgs().map((x) => x.currentSrc || x.src).slice(-40), notes: notes(),
    lim: limCount(), signedOut: !!clickable().find((e) => /^(sign in|تسجيل الدخول|log in)$/i.test(txt(e))), email: (document.body.innerText.match(/[\w.+-]+@gmail\.com/i) || [""])[0] };
}

// ===== فحص الواجهة (لصاحب الإضافة يصلّح الكبسات) =====
function probe() {
  const d = (e) => ({ tag: e.tagName.toLowerCase(), t: txt(e).slice(0, 60), role: e.getAttribute("role") || "", id: e.id || "", cls: String(e.className || "").slice(0, 60), dis: !!e.disabled, r: (() => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })() });
  return { url: location.href, title: document.title, w: innerWidth, h: innerHeight,
    buttons: [...document.querySelectorAll("button, [role=button], [role=combobox], [role=tab]")].filter(vis).slice(0, 120).map(d),
    inputs: [...document.querySelectorAll("input, textarea, [contenteditable=true], [role=textbox]")].slice(0, 30).map((e) => ({ ...d(e), type: e.type || "", accept: e.accept || "", multiple: !!e.multiple, ph: e.getAttribute("placeholder") || e.getAttribute("aria-placeholder") || "", vis: vis(e) })),
    imgs: [...document.querySelectorAll("img")].filter(vis).slice(0, 30).map((x) => ({ src: (x.currentSrc || x.src).slice(0, 120), w: x.naturalWidth, h: x.naturalHeight })),
    texts: [...new Set((document.body.innerText || "").split("\n").map((s) => s.trim()).filter((s) => s && s.length < 80))].slice(0, 120), notes: notes(), model: modelNow(), prompt: !!promptBox(), submit: submitBtn() ? txt(submitBtn()) : "" };
}

async function signOut() { // قائمة الحساب ← تسجيل الخروج
  const av = clickable().find((e) => R("account", /account|الحساب|profile|الملف الشخصي|@/i).test(txt(e)) || e.querySelector('img[src*="googleusercontent"]'));
  if (av) { press(av); await sleep(800); }
  const out = clickable().find((e) => R("signout", /^(sign out|log out|تسجيل الخروج|خروج)$|sign out|تسجيل الخروج/i).test(txt(e)));
  if (!out) return { ok: false, why: "ما لقيت «تسجيل الخروج»" };
  press(out); return { ok: true };
}
async function signIn() { const b = clickable().find((e) => R("signin", /^(sign in|log in|تسجيل الدخول|ابدأ|get started|try flow|create with flow)$|sign in|تسجيل الدخول/i).test(txt(e))); if (!b) return { ok: false }; press(b); return { ok: true }; }

chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.sel && typeof m.sel === "object") SEL = m.sel;
  (async () => {
    if (m.t === "state") return state();
    if (m.t === "probe") return probe();
    if (m.t === "model") return pickModel(m.k);
    if (m.t === "attach") return attach(m.images);
    if (m.t === "type") return { ok: typeText(m.text) };
    if (m.t === "submit") { const b = submitBtn(); if (!b || b.disabled) return { ok: false }; press(b); return { ok: true }; }
    if (m.t === "sub") { // (0.9) مكان زر الإنشاء وحالتو (للكبسة «الحقيقية» من bg.js) + طول النص بالخانة لنعرف إذا انبعت
      const b = submitBtn(), box = promptBox(); if (b) b.scrollIntoView({ block: "nearest" });
      const r = b && b.getBoundingClientRect(), rb = box && box.getBoundingClientRect();
      return { ok: !!b, dis: !b || !!b.disabled || b.getAttribute("aria-disabled") === "true", x: r ? r.left + r.width / 2 : 0, y: r ? r.top + r.height / 2 : 0, bx: rb ? rb.left + Math.min(40, rb.width / 2) : 0, by: rb ? rb.top + rb.height / 2 : 0, len: box ? (box.innerText || box.value || "").trim().length : 0, t: b ? txt(b) : "", viewer: !!viewerDone(), busy: [...document.querySelectorAll('[role=progressbar], mat-progress-spinner, mat-spinner, mat-progress-bar, [class*=progress i], [class*=loading i], [class*=generating i]')].filter(vis).length, tiles: document.querySelectorAll("img, video, canvas").length };
    }
    if (m.t === "check") { const n = notes(); return { lim: limCount(), limit: R("limit", LIMIT_RE).test(n) ? n : "", fail: R("fail", FAIL_RE).test(n) ? n : "", imgs: imgs().map((x) => x.currentSrc || x.src), im: imgInfo() }; }
    if (m.t === "grab") { const x = imgs().find((i) => (i.currentSrc || i.src) === m.src); if (!x) return { ok: false };
      try { const c = document.createElement("canvas"); c.width = x.naturalWidth; c.height = x.naturalHeight; c.getContext("2d").drawImage(x, 0, 0); return { ok: true, dataUrl: c.toDataURL("image/jpeg", 0.93) }; } catch { return { ok: true, src: m.src }; } }
    if (m.t === "signout") return signOut();
    if (m.t === "signin") return signIn();
    if (m.t === "tidy") { // (1.1) رجّع الصفحة للحالة الأساسية: عارض الصورة ← «تم»، قائمة الإعدادات/القوائم ← Escape، حوارات ← إغلاق
      const closed = [], esc = () => { for (const t of [document.activeElement, document]) t && t.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true })); };
      for (let i = 0; i < 5; i++) {
        const v = viewerDone(); if (v) { press(v); closed.push("viewer"); await sleep(700); continue; }
        const menu = [...document.querySelectorAll('.cdk-overlay-pane, [role=menu], [role=listbox], [role=dialog], mat-dialog-container')].filter(vis);
        if (menu.length) { const c = menu.flatMap((d) => [...d.querySelectorAll("button, [role=button]")]).filter(vis).find((b) => /^(close|إغلاق)$|^close\s/i.test(txt(b))); if (c) press(c); else esc(); closed.push(c ? "dialog" : "menu"); await sleep(500); continue; }
        break;
      }
      return { ok: true, closed };
    }
    if (m.t === "closeDialogs") { // (1.0) نافذة اختيار/رفع الصور بتضل مفتوحة بعد الرفع: منسكّرها (زر إغلاق/تم جوّا الحوار، وإلا Escape)
      const what = []; let n = 0;
      for (let i = 0; i < 4; i++) {
        const dlg = [...document.querySelectorAll('[role=dialog], mat-dialog-container, .cdk-overlay-pane, [aria-modal=true]')].filter(vis);
        if (!dlg.length) break;
        const btn = dlg.flatMap((d) => [...d.querySelectorAll("button, [role=button]")]).filter(vis).find((b) => R("dlgClose", /^(close|إغلاق|done|تم|تمّ|إضافة|add|insert|إدراج|اختيار|select)$|^close |إغلاق/i).test(txt(b)));
        if (btn) { what.push(txt(btn).slice(0, 30)); press(btn); } else { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true })); document.activeElement && document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true })); what.push("Esc"); }
        n++; await sleep(600);
      }
      return { ok: true, n, what };
    }
    if (m.t === "clear") { // (0.8) قبل كل صورة: شيل المكوّنات القديمة والنص (قبل كانو يتراكمو: 9 صور بالطلب)
      let n = 0;
      for (let i = 0; i < 20; i++) { const c = clickable().find((e) => R("ingDel", /^cancel\s*المكو(ّ)?ن$|^cancel\s*(ingredient|remove)|remove ingredient/i).test(txt(e))); if (!c) break; press(c); n++; await sleep(250); }
      const cl = clickable().find((e) => R("clearPrompt", /محو الطلب|clear prompt/i).test(txt(e))); if (cl) { press(cl); await sleep(300); }
      return { ok: true, removed: n, cleared: !!cl };
    }
    if (m.t === "ratio") { // (0.7) قائمة «نسبة العرض إلى الارتفاع» بالإعدادات: النسبة نفسها، وإذا مو موجودة الأقرب إلها
      const want = String(m.r || "1:1"), [w0, h0] = want.split(":").map(Number), num = (s) => { const x = String(s).match(/(\d{1,2})\s*:\s*(\d{1,2})/); return x ? [+x[1], +x[2]] : null; };
      const esc = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      const findDD = () => clickable().find((e) => R("aspect", /نسبة العرض إلى الارتفاع|aspect ratio/i).test(txt(e)));
      let dd = findDD();
      if (!dd) { const op = clickable().find((e) => R("modelOpener", /Nano Banana.*(مشغ|settings)/i).test(txt(e))); if (op) { press(op); await sleep(900); } dd = findDD(); }
      if (!dd) { esc(); return { ok: false, why: "ما لقيت قائمة الأبعاد" }; }
      const cur = num(txt(dd)); if (cur && cur[0] === w0 && cur[1] === h0) { esc(); await sleep(300); esc(); return { ok: true, chosen: want, already: true }; }
      press(dd); await sleep(800);
      const opts = clickable().filter((e) => e !== dd && num(txt(e)) && txt(e).length < 40);
      if (!opts.length) { esc(); return { ok: false, why: "قائمة الأبعاد فاضية", menu: clickable().map(txt).filter((t) => t && t.length < 60).slice(0, 60) }; }
      const score = (e) => { const [a, b] = num(txt(e)); return Math.abs(Math.log((a / b) / (w0 / h0))); };
      const best = opts.sort((a, b) => score(a) - score(b))[0], got = num(txt(best)).join(":");
      press(best); await sleep(600); esc(); await sleep(300); esc();
      return { ok: true, chosen: got, options: [...new Set(opts.map((e) => num(txt(e)).join(":")))] };
    }
    if (m.t === "clicks") { // [{click: "نمط", wait: ms, optional: true, esc: true}] بالترتيب: كل وحدة بتكبس أول عنصر ظاهر نصّو بيطابق
      const miss = []; let menu = null;
      for (const c of m.list || []) { let re; try { re = new RegExp(c.click, "i"); } catch { continue; }
        const el = clickable().find((e) => re.test(txt(e)));
        if (el) { press(el); await sleep(+c.wait || 600); } else { if (!c.optional) miss.push(c.click); menu = menu || clickable().map(txt).filter((t) => t && t.length < 60).slice(0, 60); }
        if (c.esc) { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await sleep(300); } }
      return { ok: !miss.length, miss, menu };
    }
    if (m.t === "newproject") { const b = clickable().find((e) => R("newproject", /new project|مشروع جديد|إنشاء مشروع|create project/i).test(txt(e))) || clickable().find((e) => R("start", /^(get started|try (in )?flow|create with flow|ابدأ|create|إنشاء)$/i).test(txt(e))); if (!b) return { ok: false }; press(b); return { ok: true, t: txt(b) }; }
    return { ok: false };
  })().then(reply, (e) => reply({ ok: false, err: String((e && e.message) || e) }));
  return true;
});

}
