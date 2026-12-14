// KO SPORT — سائق صفحة Google Flow (1.3.0)
// كل أمر بيعمل خطوة وحدة وبيتأكّد منها، وبيسكّر يلي فتحو. ما في تعديل على الصفحة نفسها (ولا كبسات «حقيقية» بالـ debugger):
// غوغل كتب «لاحظنا أنشطة غير معتادة… الإضافات يلي بتعدّل الصفحة» بعد ما استعملنا هالشغلات بـ 0.9–1.2.
// كل نص أو مكان بالصفحة بينقرا بأنماط بتنعدّل من بعيد (remote.json → sel) بلا ما تنزل نسخة جديدة.
if (!window.__koFlow) { window.__koFlow = 1;

chrome.runtime.sendMessage({ t: "fready", url: location.href }).catch(() => {});

let SEL = {};
const R = (k, d) => { try { return SEL[k] ? new RegExp(SEL[k], "i") : d; } catch { return d; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const vis = (e) => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity !== 0; };
const txt = (e) => ((e.innerText || "") + " " + (e.getAttribute("aria-label") || "") + " " + (e.getAttribute("title") || "") + " " + (e.getAttribute("data-tooltip") || "")).replace(/\s+/g, " ").trim();
const CLICK = "button, [role=button], [role=option], [role=menuitem], [role=menuitemradio], [role=radio], [role=combobox], [role=tab], mat-option, li, a, label";
const clickable = (root = document) => [...root.querySelectorAll(CLICK)].filter(vis);
const esc = () => { for (const t of [document.activeElement, document.body, document]) if (t) t.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true, cancelable: true })); };
async function waitFor(fn, ms, every = 200) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = fn(); if (v) return v; } catch {} await sleep(every); } return null; }
function press(el) { // كبسة كاملة متل الماوس (بعض القوائم بتسمع لـ pointerdown مو click)
  const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0 };
  el.dispatchEvent(new PointerEvent("pointerdown", o)); el.dispatchEvent(new MouseEvent("mousedown", o));
  el.dispatchEvent(new PointerEvent("pointerup", o)); el.dispatchEvent(new MouseEvent("mouseup", o)); el.click();
}
const checked = (e) => !!e && (e.getAttribute("aria-checked") === "true" || e.getAttribute("aria-selected") === "true" || e.getAttribute("aria-pressed") === "true" || /\b(selected|checked|active|mat-mdc-radio-checked)\b/i.test(String(e.className || "")));
const isOff = (e) => !!e && (e.disabled || e.getAttribute("aria-disabled") === "true");
const num = (s) => { const x = String(s).match(/(\d{1,2})\s*:\s*(\d{1,2})/); return x ? [+x[1], +x[2]] : null; };

// ===== أجزاء الصفحة =====
function promptBox() {
  const L = [...document.querySelectorAll(SEL.box || '[role=textbox].ProseMirror, .ProseMirror[contenteditable=true], textarea:not(.g-recaptcha-response), [contenteditable=true][role=textbox]')].filter(vis);
  return L.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0] || null;
}
const boxLen = () => { const b = promptBox(); return b ? String(b.value != null && b.tagName === "TEXTAREA" ? b.value : b.innerText || "").replace(/\s+/g, "").length : 0; };
const chips = () => clickable().filter((e) => R("chip", /^cancel\s*المكو\S*$|^cancel\s*(ingredient|remove)|remove ingredient/i).test(txt(e)));
const addBtn = () => clickable().find((e) => R("addIng", /إضافة المكو\S*ن\S*|add ingredient/i).test(txt(e)) && !R("addNot", /قائمة إضافة الوسائط/).test(txt(e)));
const submitBtn = () => clickable().find((e) => R("submit", /بدء الإنشاء|start generat|^arrow_forward$/i).test(txt(e)));
const settingsBtn = () => document.querySelector(".settings-trigger-button") && vis(document.querySelector(".settings-trigger-button")) ? document.querySelector(".settings-trigger-button") : clickable().find((e) => R("settingsBtn", /مشغ\S*ل الإعدادات|settings trigger/i).test(txt(e)));
const modelDD = () => clickable().find((e) => /arrow_drop_down/.test(txt(e)) && R("modelDD", /فئة النماذج|model/i).test(txt(e)));
const aspectDD = () => clickable().find((e) => /arrow_drop_down/.test(txt(e)) && R("aspectDD", /نسبة العرض|aspect/i).test(txt(e)));
const countRadio = (n) => clickable().find((e) => new RegExp("^x" + n + "$", "i").test(txt(e)));
const panelOpen = () => !!(modelDD() || aspectDD() || countRadio(1));
const uploadBtn = () => clickable().find((e) => R("upload", /تحميل وسائط|upload media|^upload$/i).test(txt(e)));
const pickerOpen = () => { const a = addBtn(); return !!((a && /^close\b/i.test(txt(a))) || uploadBtn()); };
const MODEL_RE = { nb3: /nano\s*banana\s*3(?![\d.])/i, nb21: /nano\s*banana\s*2\.1/i };
const NAME = { nb3: "Nano Banana 3", nb21: "Nano Banana 2.1" };
// عارض الصورة الكبير (لما تنكبس صورة بالمكتبة): فيه «تم» و«إخفاء السجل» و«تعديل/تحريك»
function viewerDone() {
  const B = clickable(); if (!B.some((b) => R("viewerMark", /إخفاء السجل|hide history|^\S*\s*تحريك$|animate/i).test(txt(b)))) return null;
  return B.find((b) => R("viewerClose", /^(تم|done|close|إغلاق)$/i).test(txt(b))) || null;
}
function accountEmail() {
  for (const e of [...document.querySelectorAll("a, [role=button], button, img")]) { const m = txt(e).match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/); if (m && /حساب Google|Google Account|account/i.test(txt(e) + " " + (e.alt || ""))) return m[0].toLowerCase(); }
  const m = (document.body.innerText || "").match(/[\w.+-]+@gmail\.com/i); return m ? m[0].toLowerCase() : "";
}
// الصور بالمكتبة (مع اسم الملف إذا مكتوب حدّها: «logo.jpg»)
const imgs = () => [...document.querySelectorAll("img")].filter((x) => x.complete && x.naturalWidth >= 200 && (x.currentSrc || x.src) && vis(x));
// اسم الملف من نفس المربّع بس (مو من جيرانو بالمكتبة)
function tileName(x) { let e = x; for (let i = 0; i < 5 && e; i++, e = e.parentElement) { if (i && e.querySelectorAll("img").length > 1) break; const m = (e.textContent || "").match(/[\w؀-ۿ().\- ]{1,80}\.(?:jpe?g|png|webp|gif)\b/i); if (m) return m[0].trim(); if ((e.textContent || "").length > 300) break; } return (x.alt || "").slice(0, 80); }
const imgInfo = () => imgs().map((x) => { const r = x.getBoundingClientRect(); return { s: x.currentSrc || x.src, w: x.naturalWidth, h: x.naturalHeight, rw: Math.round(r.width), rh: Math.round(r.height), n: tileName(x) }; });
// رسائل الفشل جوّا مربّعات النتيجة: «تعذّر إكمال المعالجة — لقد بلغت الحد الأقصى…» أو «لاحظنا بعض الأنشطة غير المعتادة…»
const cnt = (re) => ((document.body.innerText || "").match(new RegExp(re.source, "gi")) || []).length;
function errs() {
  return { total: cnt(R("errAny", /تعذ\S*ر إكمال المعالجة|couldn.t complete|could not complete|failed to generate|something went wrong/)),
    limit: cnt(R("errLimit", /بلغت الحد الأقصى|الحد الأقصى للاستخدام|usage limit|daily limit|الحد اليومي/)),
    blocked: cnt(R("errBlocked", /الأنشطة غير المعتادة|أنشطة غير معتادة|unusual activity/)),
    policy: cnt(R("errPolicy", /سياسات|policy|guidelines|إرشادات|violat/)) };
}
function errTexts() { return [...document.querySelectorAll("div, section, mat-card")].filter((e) => vis(e) && e.children.length < 15 && R("errAny", /تعذ\S*ر إكمال المعالجة|couldn.t complete|could not complete/).test(e.innerText || "") && (e.innerText || "").length < 500).map((e) => (e.innerText || "").replace(/\s+/g, " ").trim()).filter((t, i, a) => a.indexOf(t) === i).slice(0, 8); }
const busy = () => [...document.querySelectorAll('[role=progressbar], mat-progress-spinner, mat-spinner, mat-progress-bar')].filter(vis).length + cnt(/\b\d{1,2}%/);
function state() {
  const b = submitBtn();
  return { url: location.href, box: !!promptBox(), len: boxLen(), chips: chips().length, sub: !!b, subOff: !b || isOff(b), trig: settingsBtn() ? txt(settingsBtn()) : "",
    email: accountEmail(), viewer: !!viewerDone(), picker: pickerOpen(), panel: panelOpen(), errs: errs(), imgs: imgInfo(), busy: busy() };
}

// ===== إعدادات: الموديل + الأبعاد + x1 (بنفس فتحة القائمة) =====
function optionsAround(dd) { const a = [...document.querySelectorAll('[role=option], [role=menuitem], [role=menuitemradio], mat-option, .cdk-overlay-pane button, .cdk-overlay-pane li, [role=listbox] > *')], b = clickable(); return [...new Set([...a, ...b])].filter((e) => vis(e) && e !== dd && !dd.contains(e) && !e.contains(dd) && !e.classList.contains("settings-trigger-button")); }
async function closePanel() {
  for (let i = 0; i < 3 && panelOpen(); i++) { if (i === 1 && settingsBtn()) press(settingsBtn()); else esc(); await waitFor(() => !panelOpen(), 1500); }
  return !panelOpen();
}
async function settings(k, ratio) {
  const want = R(k, MODEL_RE[k]);
  const trig = settingsBtn(); if (!trig) return { ok: false, why: "ما لقيت زر الإعدادات (الموديل)" };
  if (!panelOpen()) { press(trig); await waitFor(panelOpen, 4000); }
  if (!panelOpen()) return { ok: false, why: "قائمة الإعدادات ما انفتحت" };
  const out = {};
  // 0) صورة (مو فيديو)
  const imgR = clickable().find((e) => e.getAttribute("role") === "radio" && R("imageMode", /^\S*\s*صورة$|^\S*\s*image$/i).test(txt(e)));
  if (imgR && !checked(imgR)) { press(imgR); await sleep(700); out.mode = "image"; }
  // 1) الموديل
  let dd = modelDD();
  if (dd && !want.test(txt(dd))) {
    press(dd); await sleep(800);
    const opts = optionsAround(dd), o = opts.find((e) => want.test(txt(e)));
    if (!o) { out.menu = opts.map(txt).filter(Boolean).slice(0, 40); esc(); await sleep(400); await closePanel(); return { ok: false, why: "ما لقيت " + NAME[k] + " بقائمة النماذج", ...out }; }
    if (isOff(o)) { esc(); await sleep(400); await closePanel(); return { ok: false, limit: true, why: NAME[k] + " مقفول بالقائمة (خلصت حصّتو؟)", opt: txt(o) }; }
    press(o); await waitFor(() => modelDD() && want.test(txt(modelDD())), 3000);
    dd = modelDD();
  }
  out.model = dd ? txt(dd).replace(/arrow_drop_down.*/, "").trim() : "";
  // 2) الأبعاد (نفسها، أو الأقرب إلها)
  let ad = aspectDD();
  if (ad) {
    const [w0, h0] = String(ratio).split(":").map(Number), cur = num(txt(ad));
    if (!cur || cur[0] !== w0 || cur[1] !== h0) {
      press(ad); await sleep(800);
      const opts = optionsAround(ad).filter((e) => num(txt(e)));
      out.ratios = [...new Set(opts.map((e) => num(txt(e)).join(":")))];
      if (opts.length) { const sc = (e) => { const [a, b] = num(txt(e)); return Math.abs(Math.log((a / b) / (w0 / h0))); }; press(opts.sort((a, b) => sc(a) - sc(b))[0]); await waitFor(() => aspectDD() && num(txt(aspectDD())), 2000); await sleep(300); }
      else { esc(); await sleep(400); }
      ad = aspectDD();
    }
    out.ratio = ad && num(txt(ad)) ? num(txt(ad)).join(":") : "";
  }
  // 3) صورة وحدة (x1)
  const x1 = countRadio(1); if (x1 && !checked(x1)) { press(x1); await sleep(400); }
  const after = settingsBtn() ? txt(settingsBtn()) : "";
  out.closed = await closePanel();
  out.trig = settingsBtn() ? txt(settingsBtn()) : after;
  out.x1 = /\bx1\b/i.test(out.trig);
  out.ok = want.test(out.model || out.trig) && out.closed;
  if (!out.ok) out.why = !out.closed ? "قائمة الإعدادات ما تسكّرت" : NAME[k] + " ما انختار";
  return out;
}

// ===== خانة الطلب: فضّيها (المكوّنات + النص) =====
async function clear() {
  for (let i = 0; i < 30; i++) { const c = chips(); if (!c.length) break; press(c[0]); await sleep(300); }
  if (boxLen() > 0) { const cl = clickable().find((e) => R("clearPrompt", /محو الطلب|clear prompt/i).test(txt(e))); if (cl) { press(cl); await sleep(400); } }
  if (boxLen() > 0) { const el = promptBox(); el.focus(); const s = getSelection(), r = document.createRange(); r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r); document.execCommand("delete"); await sleep(200); }
  return { ok: !chips().length && boxLen() === 0, chips: chips().length, len: boxLen() };
}

// ===== صورة لخانة الطلب: من مكتبة المشروع بالاسم، وإذا مو موجودة بترتفع مرة وحدة =====
function pickerRoot() {
  const up = uploadBtn(); if (!up) return null;
  let e = up; for (let i = 0; i < 10 && e.parentElement; i++) { e = e.parentElement; if (e.querySelectorAll("img").length >= 1 && e.getBoundingClientRect().height > 200) return e; }
  return up.closest(".cdk-overlay-pane, [role=dialog]") || null;
}
function findTile(root, name) {
  if (!root || !name) return null; const n = name.toLowerCase();
  const hits = [...root.querySelectorAll("*")].filter((e) => { const own = [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(" "); return (own + " " + (e.getAttribute("aria-label") || "") + " " + (e.alt || "") + " " + (e.title || "")).toLowerCase().includes(n); });
  for (const h of hits) { let t = h; for (let i = 0; i < 6 && t && t !== root; i++, t = t.parentElement) { const im = t.tagName === "IMG" ? t : t.querySelector("img"); if (im && vis(im) && t.getBoundingClientRect().width < 500) return im; } }
  return null;
}
// نافذة «إضافة المكوّنات» الحقيقية (فحص 15/12): قائمة button.asset-item فيها span.asset-title = اسم الملف، وفي خانة بحث،
// والكبسة عالعنصر بتعرض معاينة، وبعدين زر «الإضافة إلى الطلب» (button.detail-add-to-prompt-btn)
const realItem = (name) => [...document.querySelectorAll(SEL.assetItem || "button.asset-item, [role=option].asset-item")].find((b) => { const t = b.querySelector(".asset-title"); return t && t.textContent.trim().toLowerCase() === name.toLowerCase(); });
async function pickReal(name) {
  let it = realItem(name);
  if (!it) { const q = document.querySelector(SEL.assetSearch || "input.search-input"); if (q && vis(q)) { q.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(q, name); q.dispatchEvent(new Event("input", { bubbles: true })); it = await waitFor(() => realItem(name), 4000, 300); } }
  if (!it) return false;
  it.scrollIntoView({ block: "center" }); press(it); await sleep(700);
  const add = await waitFor(() => clickable().find((e) => (e.classList.contains("detail-add-to-prompt-btn") || R("addToPrompt", /الإضافة إلى الطلب|add to prompt/i).test(txt(e))) && !isOff(e)), 4000, 250);
  if (!add) return false;
  press(add); await sleep(800); return true;
}
async function fileFrom(dataUrl, name) { const b = await (await fetch(dataUrl)).blob(); return new File([b], name, { type: b.type || "image/jpeg" }); }
async function closePicker() {
  for (let i = 0; i < 3 && pickerOpen(); i++) { const a = addBtn(); if (i === 0 && a && /^close\b/i.test(txt(a))) press(a); else esc(); await waitFor(() => !pickerOpen(), 1500); }
  return !pickerOpen();
}
async function asset(name, dataUrl) {
  const before = chips().length;
  const a = addBtn(); if (!a) return { ok: false, why: "ما لقيت زر «إضافة المكوّنات»" };
  if (!pickerOpen()) { press(a); await waitFor(pickerOpen, 5000); }
  if (!pickerOpen()) return { ok: false, why: "نافذة اختيار الصور ما انفتحت" };
  await sleep(1200); // الصور بالنافذة عم تتحمّل
  const root = pickerRoot(); let how = "", tile = await pickReal(name) ? "real" : null;
  if (tile) how = "library";
  else if ((tile = findTile(root && root.querySelector("flow-add-menu-asset-list, [role=listbox]") || null, name))) { press(tile); how = "library-old"; }
  else if (dataUrl) {
    const f = await fileFrom(dataUrl, name), old = new Set(document.querySelectorAll("input[type=file]"));
    const up = uploadBtn(); if (up) { press(up); await sleep(700); }
    const inp = [...document.querySelectorAll("input[type=file]")].find((i) => !old.has(i)) || [...document.querySelectorAll("input[type=file]")].find((i) => !i.accept || /image/.test(i.accept));
    if (inp) { const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); how = "upload"; }
    else { const zone = root || promptBox(); if (zone) { const dt = new DataTransfer(); dt.items.add(f); for (const ev of ["dragenter", "dragover", "drop"]) zone.dispatchEvent(new DragEvent(ev, { dataTransfer: dt, bubbles: true, cancelable: true })); how = "drop"; } }
    if (!how) { await closePicker(); return { ok: false, why: "ما لقيت مكان رفع الصور" }; }
    // بعد الرفع: إما بتنضاف لحالها لخانة الطلب، أو بتبيّن بالمكتبة فمنكبس عليها
    const t0 = Date.now();
    while (Date.now() - t0 < 60000 && chips().length <= before) {
      await sleep(800);
      if (Date.now() - t0 > 3000 && realItem(name)) { await sleep(2500); if (chips().length <= before && await pickReal(name)) how += "+pick"; break; }
    }
  } else { await closePicker(); return { ok: false, why: "الصورة مو بالمكتبة" }; }
  await waitFor(() => chips().length > before, 20000, 400);
  let n = chips().length;
  while (n > before + 1) { press(chips()[chips().length - 1]); await sleep(400); n = chips().length; how += "+dedup"; } // ما بيصير نفس الصورة مرتين
  const closed = await closePicker();
  return { ok: n === before + 1, how, chips: n, closed, why: n === before + 1 ? "" : "الصورة ما انضافت لخانة الطلب" };
}

// ===== الكتابة والإرسال =====
function typeText(text) {
  const el = promptBox(); if (!el) return { ok: false, why: "ما لقيت خانة الكتابة" };
  el.focus();
  if (el.tagName === "TEXTAREA") { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(el, text); el.dispatchEvent(new Event("input", { bubbles: true })); }
  else { const s = getSelection(), r = document.createRange(); r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r); document.execCommand("insertText", false, text); }
  return { ok: true, len: boxLen() };
}
function submit() { const b = submitBtn(); if (!b) return { ok: false, why: "ما لقيت زر «بدء الإنشاء»" }; if (isOff(b)) return { ok: false, off: true, why: "زر «بدء الإنشاء» مطفي" }; press(b); return { ok: true }; }
// (1.3.3) صاحب المتجر: «كبست Enter بعد ما انحطّت الصورة والسكربت واشتغل». Enter عادي بخانة الكتابة (نفس الكبسات العادية، بلا debugger)
function enter() {
  const el = promptBox(); if (!el) return { ok: false, why: "ما لقيت خانة الكتابة" };
  el.focus(); const s = getSelection(), r = document.createRange(); r.selectNodeContents(el); r.collapse(false); s.removeAllRanges(); s.addRange(r);
  const o = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
  el.dispatchEvent(new KeyboardEvent("keydown", o)); el.dispatchEvent(new KeyboardEvent("keypress", o)); el.dispatchEvent(new KeyboardEvent("keyup", o));
  return { ok: true };
}

// ===== أخد النتيجة: بالعارض الكبير (الدقة الكاملة) وبعدين «تم» =====
async function grab(src) {
  const th = imgs().find((i) => (i.currentSrc || i.src) === src); if (!th) return { ok: false, why: "الصورة الجديدة اختفت" };
  const thumbs = new Set(imgs().map((i) => i.currentSrc || i.src));
  let pick = th, from = "thumb";
  press(th);
  if (await waitFor(viewerDone, 5000)) {
    const big = await waitFor(() => { const L = [...document.querySelectorAll("img")].filter((i) => i !== th && vis(i) && i.complete && i.naturalWidth >= 200 && !thumbs.has(i.currentSrc || i.src)).map((i) => [i, i.getBoundingClientRect()]).sort((a, b) => b[1].width * b[1].height - a[1].width * a[1].height); return L[0] ? L[0][0] : null; }, 8000, 300); // الصورة الكبيرة بالعارض (مو المصغّرة)
    if (big && big.naturalWidth >= th.naturalWidth) { pick = big; from = "viewer"; }
  }
  const out = { ok: true, w: pick.naturalWidth, h: pick.naturalHeight, from };
  try { const c = document.createElement("canvas"); c.width = pick.naturalWidth; c.height = pick.naturalHeight; c.getContext("2d").drawImage(pick, 0, 0); out.dataUrl = c.toDataURL("image/jpeg", 0.93); } catch { out.src = pick.currentSrc || pick.src; }
  for (let i = 0; i < 3; i++) { const v = viewerDone(); if (!v) break; press(v); await sleep(700); }
  out.viewer = !!viewerDone();
  return out;
}

// ===== رجّع الصفحة لحالتها الأساسية =====
async function tidy() {
  const closed = [];
  for (let i = 0; i < 6; i++) {
    const v = viewerDone(); if (v) { press(v); closed.push("viewer"); await sleep(700); continue; }
    if (pickerOpen()) { await closePicker(); closed.push("picker"); continue; }
    if (panelOpen()) { await closePanel(); closed.push("settings"); continue; }
    const menu = [...document.querySelectorAll("[role=menu], [role=listbox], [role=dialog], mat-dialog-container")].filter(vis);
    if (menu.length) { esc(); closed.push("menu"); await sleep(500); continue; }
    break;
  }
  return { ok: !viewerDone() && !pickerOpen() && !panelOpen(), closed };
}

// ===== فحص ونسخة من شكل الصفحة (لـ Claude يصلّح الأنماط من بعيد) =====
function probe() {
  const d = (e) => ({ tag: e.tagName.toLowerCase(), t: txt(e).slice(0, 60), role: e.getAttribute("role") || "", cls: String(e.className || "").slice(0, 60), dis: !!e.disabled, r: (() => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })() });
  return { url: location.href, title: document.title, w: innerWidth, h: innerHeight, buttons: clickable().slice(0, 150).map(d),
    inputs: [...document.querySelectorAll("input, textarea, [contenteditable=true], [role=textbox]")].slice(0, 30).map((e) => ({ ...d(e), type: e.type || "", accept: e.accept || "", vis: vis(e) })),
    imgs: imgInfo().slice(0, 40), texts: [...new Set((document.body.innerText || "").split("\n").map((s) => s.trim()).filter((s) => s && s.length < 120))].slice(0, 150), st: state() };
}
function dump(root = document.body) {
  const out = []; const walk = (e, dep) => {
    if (out.length > 6000 || dep > 40) return; if (!(e instanceof Element)) return;
    const r = e.getBoundingClientRect(); const v = vis(e);
    if (!v && !e.querySelector("img, button, [role]")) return;
    const own = [...e.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent.trim()).join(" ").slice(0, 70);
    const a = [e.tagName.toLowerCase(), e.id ? "#" + e.id : "", e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 4).join(".") : "", e.getAttribute("role") ? "[" + e.getAttribute("role") + "]" : "", e.getAttribute("aria-label") ? ' aria="' + e.getAttribute("aria-label").slice(0, 60) + '"' : "", e.tagName === "IMG" ? ` img=${e.naturalWidth}x${e.naturalHeight} alt="${(e.alt || "").slice(0, 40)}" src=${(e.currentSrc || e.src).slice(0, 70)}` : "", e.tagName === "INPUT" ? ` type=${e.type}` : "", own ? ' "' + own + '"' : "", v ? ` @${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)}` : " (hidden)"].join("");
    out.push("  ".repeat(Math.min(dep, 30)) + a);
    for (const c of e.children) walk(c, dep + 1);
  };
  walk(root, 0); return out.join("\n");
}
// صفحة Flow الرئيسية ما فيها زر «مشروع جديد» (فحص 15/12): فيها تبويب «المشاريع» وبطاقات «Create Image». بالترتيب:
// 1) مشروع موجود بهالحساب (رابط /project/) 2) زر «مشروع جديد» إذا موجود 3) بطاقة «Create Image» (بتفتح مشروع جديد)
async function newProject() {
  const link = () => [...document.querySelectorAll('a[href*="/project/"]')].find(vis);
  let a = link();
  if (!a) { const tab = clickable().find((e) => R("projectsTab", /(^|\s)المشاريع$|(^|\s)projects$/i).test(txt(e))); if (tab) { press(tab); a = await waitFor(link, 6000, 300); } }
  if (a) { location.assign(a.href); return { ok: true, how: "existing", href: a.href }; }
  const card = () => clickable().find((e) => /project|مشروع/i.test(String(e.className || "") + " " + txt(e)) && e.querySelector("img") && !/academy|الأكاديمية/i.test(txt(e)));
  const c = await waitFor(card, 2000, 300); if (c) { press(c); return { ok: true, how: "card", t: txt(c).slice(0, 60) }; }
  const b = clickable().find((e) => R("newProject", /مشروع جديد|new project|إنشاء مشروع|create project/i).test(txt(e)));
  if (b) { press(b); return { ok: true, how: "new", t: txt(b) }; }
  const q = clickable().find((e) => R("quickImage", /^create image$|^إنشاء صورة$/i).test(txt(e)));
  if (q) { press(q); return { ok: true, how: "quick-image" }; }
  return { ok: false, why: "ما لقيت مشروع ولا زر «مشروع جديد» ولا «Create Image»" };
}

chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m.sel && typeof m.sel === "object") SEL = m.sel;
  (async () => {
    switch (m.t) {
      case "state": return state();
      case "probe": return probe();
      case "dump": { let pre = null; if (m.open === "picker" && !pickerOpen() && addBtn()) { press(addBtn()); await waitFor(pickerOpen, 5000); await sleep(1500); pre = "picker"; } if (m.open === "settings" && !panelOpen() && settingsBtn()) { press(settingsBtn()); await waitFor(panelOpen, 4000); pre = "settings"; } const d = dump(); if (pre === "picker") await closePicker(); if (pre === "settings") await closePanel(); return { ok: true, d }; }
      case "settings": return settings(m.k, m.ratio || "1:1");
      case "clear": return clear();
      case "asset": return asset(m.name, m.dataUrl);
      case "type": return typeText(m.text);
      case "submit": return submit();
      case "enter": return enter();
      case "grab": return grab(m.src);
      case "tidy": return tidy();
      case "newproject": return newProject();
      default: return { ok: false, why: "أمر مو معروف: " + m.t };
    }
  })().then(reply, (e) => reply({ ok: false, why: String((e && e.message) || e) }));
  return true;
});
}
