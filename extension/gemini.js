// على gemini.google.com: الصفحة بس بتنفّذ أوامر صغيرة، وكل الانتظار والخطوات بـ bg.js (مؤقّتات الإضافة ما بتتبطّأ)
// (2.14) كل فتحة صفحة إلها مفتاح (DOC)، وكل أمر من bg.js معو مفتاح الصفحة يلي فتحها هو. إذا الصفحة تبدّلت بالنص، الأمر بينرفض،
// فما عاد ممكن شغل منتج ينعمل أو صورة تنسحب من صفحة منتج تاني. KJ = رقم الفتحة من الرابط (بيعرف فيه bg.js إنو هي الصفحة يلي طلبها، مو القديمة)
const DOC = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
const KJ = document.documentElement.dataset.koJ || new URLSearchParams(location.search).get("kj") || "";
const mail = () => { const a = document.querySelector('a[href*="SignOutOptions"][aria-label*="@"]'); return ((a && a.getAttribute("aria-label").match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/)) || [""])[0].toLowerCase(); };
const hello = () => ({ ok: true, doc: DOC, kj: KJ, path: location.pathname, email: mail(), hid: document.hidden }); // hid = مخفية عن جد (awake.js بيغيّرها بعالم الصفحة بس، مو هون)
const tick = () => document.dispatchEvent(new CustomEvent("ko-tick")); // (2.14.6) نبضة لـ awake.js: بتشغّل يلي أخّرو المتصفح لأنو النافذة مخفية
chrome.runtime.sendMessage({ t: "gready", ...hello() }).catch(() => {});
const $ = (s) => document.querySelector(s);
// (2.17) شكل Gemini الجديد (React + Lexical، انشاف على حساب حقيقي 28/12/2026): كل قطعة إلها data-test-id أو data-testid. الشكلين بيشتغلو سوا
const T = (n) => `[data-test-id="${n}"], [data-testid="${n}"]`, one = (r, n) => r && r.querySelector(T(n));
const QUERY = "user-query, " + T("user-query"), RESP = "model-response, " + T("model-response");
const editor = () => $("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]") || $('[data-test-id="prompt-input"][contenteditable="true"]');
const sendBtn = () => $(T("send-button")) || $('button.send-button, button[aria-label="إرسال رسالة"], button[aria-label*="Send" i]');
const lastResp = () => { const r = document.querySelectorAll(RESP); return r[r.length - 1] || null; };
// كل جواب إلو رقم: بعد «تعديل» Gemini بيبدّل الجواب بعنصر جديد، فمنعرف إنو إجا جواب جديد من الرقم
let seq = 0; const ids = new WeakMap();
const rid = (el) => { if (!el) return 0; if (!ids.has(el)) ids.set(el, ++seq); return ids.get(el); };
const lastQuery = () => { const q = document.querySelectorAll(QUERY); return q[q.length - 1] || null; };
const editBox = () => { const q = lastQuery(); return q && (q.querySelector(".ql-editor[contenteditable=true]") || one(q, "user-turn-edit-textarea")); };
const editSubmitBtn = () => { const q = lastQuery(); if (!q) return null; const nb = one(q, "user-turn-edit-submit"); if (nb) return nb; const B = [...q.querySelectorAll("button")].filter((b) => (b.innerText || "").trim());
  return B.find((b) => /^(تعديل|تحديث|إرسال|update|send)$/i.test(b.innerText.trim())) || B.filter((b) => !/^(إلغاء|cancel)$/i.test(b.innerText.trim())).pop() || null; };
const editBtn = () => { const q = lastQuery(); return q && one(q, "user-turn-edit-button") || q && [...q.querySelectorAll("button")].find((b) => { const i = b.querySelector("mat-icon"); return (i && (i.getAttribute("fonticon") === "edit" || i.textContent.trim() === "edit")) || /^(تعديل|edit|edit text|edit prompt)$/i.test(b.getAttribute("aria-label") || ""); }); };
// (2.12) لما النافذة مغطاية إيدج ما بيرسم، فالصورة المولّدة (loading=lazy) ما بتتحمّل أبداً وكنا نستنى للأبد.
// هلق: منعرف الصورة المولّدة من عنوانها (googleusercontent / blob)، منجبرها تتحمّل (eager)، ومنسحبها من عنوانها بلا ما تنرسم
const genSrc = (x) => /googleusercontent\.com|lh3\.google\.com|^blob:|^data:image/.test(x.currentSrc || x.src || "") && !/=s(?:[1-9]\d?|1\d\d)-|\/a\/|avatar|profile/i.test(x.src || "");
const GEN = "generated-image, single-image, " + T("image-media-container");
const bigImg = (r) => {
  if (!r) return null;
  const all = [...r.querySelectorAll("img")], L = r.querySelector(GEN) ? all.filter((x) => x.closest(GEN)) : all; // (2.14) في صورة مولّدة؟ بس هي: مو صور الاقتراحات يلي بيحطها Gemini تحتها
  for (const x of L) if (x.loading === "lazy" && genSrc(x)) x.loading = "eager";
  return L.find((x) => x.complete && x.naturalWidth >= 400) || L.find((x) => genSrc(x) && !/^blob:/.test(x.currentSrc || x.src) && (x.closest(GEN + ", .generated-image, .image-container, button.image-button") || (x.width || +x.getAttribute("width") || 0) >= 200)) || null;
};
// (2.14) الصورة انعملت بس لسا عم تنزل (نت بطيء): مكانها موجود بلا صورة. قبل كنا نقول «ما رجّع صورة» بعد 25 ثانية ونعيد المنتج، والصورة تضيع
const pending = (r) => !!(r && r.querySelector(GEN) && !bigImg(r));

// (2.6) شريط «بلغت سقف … / عرض بيانات الاستخدام» فوق خانة الكتابة = الحساب وصل للحد (حتى قبل ما نبعت شي)
const LIM_RE = /بلغت سقف|بلغت الحد|تجاوزت? (?:ال)?حد|حد الاستخدام|عرض بيانات الاستخدام|reached your (?:\w+ )?limit|usage limit|view usage/i;
function limitText() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!LIM_RE.test(n.nodeValue || "")) continue;
    let p = n.parentElement; if (!p || p.closest(QUERY + ", " + RESP + ", form, script, style, template, noscript, " + /* (2.17.1) الشكل الجديد حاطط عناوين المحادثات بـ script، وعنوان «Usage Limit Reached» كان ينحسب حد */ "conversations-list, side-navigation-v2, bard-sidenav, a, [data-test-id*=conversation], .conversation-title, top-bar-actions")) continue;
    for (let i = 0; i < 4 && p.parentElement && (p.innerText || "").length < 60; i++) p = p.parentElement;
    return (p.innerText || n.nodeValue || "").replace(/\s+/g, " ").trim().slice(0, 300);
  }
  return "";
}
// (2.14) جواب Gemini لما يخلص الحد (من محادثات حقيقية 25/12): «سأتمكن من إنشاء المزيد من الصور بمجرد إعادة ضبط الحد المسموح به لك» / «I can create more images as soon as your limit resets»
const LIM_ANS = /إعادة ضبط الحد|الحد المسموح|إنشاء المزيد من الصور|بلغت (?:سقف|الحد)|تجاوزت? (?:ال)?حد|limit resets?|reached your (?:\w+ ){0,2}limit|(?:create|generate|make) more images|usage limit|quota/i;
// نص رسالتنا الظاهرة بالمحادثة (بلا فراغات): منتأكد منو إنو الجواب لهالطلب، مو لطلب قبلو
const qText = (q) => { if (!q) return ""; const n = one(q, "user-prompt-content"); if (n) return n.textContent.replace(/\s+/g, ""); const L = [...q.querySelectorAll(".query-text-line")]; return (L.length ? L.map((x) => x.textContent).join("") : "").replace(/\s+/g, ""); };
const sig = (t) => { t = String(t || "").replace(/\s+/g, ""); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return t ? t.length + "." + h.toString(36) : ""; };
// اسم الملف يلي حاطّو Gemini على كل صورة بخانة الكتابة (تلميح الماوس): منسمّي ملفاتنا باسم المحادثة، فمنعرف إذا في صورة مو إلنا
const chipName = (c) => { for (const b of c.querySelectorAll("button[aria-label]")) { const t = b.getAttribute("aria-label").trim(); if (/^\S+\.(jpe?g|png|webp)$/i.test(t)) return t; } for (const e of c.querySelectorAll("[aria-describedby]")) for (const id of e.getAttribute("aria-describedby").split(/\s+/)) { const t = ((document.getElementById(id) || {}).textContent || "").trim(); if (/\.(jpe?g|png|webp)$/i.test(t)) return t; } return ""; };
const chipsOf = () => [...document.querySelectorAll("uploader-file-preview, " + T("attachment-tile"))];
const chipX = (c) => c.querySelector(".gem-attachment-close-button button") || [...c.querySelectorAll("button")].find((b) => { const i = b.querySelector("mat-icon"); return (i && /^(close|cancel|delete)$/.test(i.getAttribute("fonticon") || i.textContent.trim())) || /إزالة|حذف|remove|delete/i.test(b.getAttribute("aria-label") || ""); });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
// الخانة الجديدة (Lexical) ما بتقبل insertText تاني مرة: منحدّد الموجود ومنلزق فوقو، والمسح بكبسة Backspace. وبعدها منعدّ الحروف لنتأكد
async function setLex(ed, text) {
  ed.focus(); getSelection().selectAllChildren(ed); await nap(150);
  if (text) { const dt = new DataTransfer(); dt.setData("text/plain", text); ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }
  else ed.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", code: "Backspace", keyCode: 8, which: 8, bubbles: true, cancelable: true }));
  await nap(500); return (ed.innerText || "").replace(/\s+/g, "").length;
}
const setText = (ed, text) => { if (ed.dataset.lexicalEditor) return setLex(ed, text); if (ed.tagName === "TEXTAREA") { ed.focus(); ed.select(); document.execCommand(text ? "insertText" : "delete", false, text || null); return ed.value.replace(/\s+/g, "").length; }
   ed.focus(); document.execCommand("selectAll", false, null); if (text) document.execCommand("insertText", false, text); else document.execCommand("delete", false, null); return (ed.innerText || "").replace(/\s+/g, "").length; };
// (2.9) صفحة gemini.google.com/u/N/usage: الاستخدام الحالي (٪ + «سيتجدّد عند الساعة 3:22 ص») والسقف الأسبوعي (٪ + «سيتجدّد في 8 ديسمبر عند الساعة 5:22 ص»)
// بترجّع الأوقات كـ ms بتوقيت الكمبيوتر. انجرّبت على الصفحة الحقيقية (3/12/2026)
function readUsage() {
  const T = (document.querySelector("main") || document.body).innerText.replace(/[\u200e\u200f\u202a-\u202e]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g, " ");
  const MON = { "يناير": 0, "كانون الثاني": 0, "فبراير": 1, "شباط": 1, "مارس": 2, "آذار": 2, "أبريل": 3, "نيسان": 3, "مايو": 4, "أيار": 4, "يونيو": 5, "حزيران": 5, "يوليو": 6, "تموز": 6, "أغسطس": 7, "آب": 7, "سبتمبر": 8, "أيلول": 8, "أكتوبر": 9, "تشرين الأول": 9, "نوفمبر": 10, "تشرين الثاني": 10, "ديسمبر": 11, "كانون الأول": 11, jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  const hm = (h, m, ap) => { h = +h; m = +m; ap = (ap || "").toLowerCase(); if (/م|pm|p\.m/.test(ap) && h < 12) h += 12; if (/ص|am|a\.m/.test(ap) && h === 12) h = 0; return [h, m]; };
  const now = new Date(), wk = T.search(/السقف الأسبوعي|weekly/i);
  const cur = wk > 0 ? T.slice(0, wk) : T, week = wk > 0 ? T.slice(wk) : "", out = {};
  const PCT = /(?:تم استخدام|used)\s*%?\s*(\d{1,3})\s*%?|(\d{1,3})\s*%\s*(?:used|مستخدم)/i;
  let m = cur.match(PCT); if (m) out.pct = +(m[1] || m[2]);
  m = cur.match(/(?:سيتجدّد|سيتجدد|resets?)[^0-9]{0,30}?(\d{1,2}):(\d{2})\s*(ص|م|AM|PM)?/i);
  if (m) { const [h, mi] = hm(m[1], m[2], m[3]); const d = new Date(now); d.setHours(h, mi, 0, 0); if (+d <= +now) d.setDate(d.getDate() + 1); out.at = +d; }
  if (week) {
    m = week.match(PCT); if (m) out.wpct = +(m[1] || m[2]);
    m = week.match(/(?:سيتجدّد|سيتجدد|resets?)\s*(?:في|on)?\s*(?:(\d{1,2})\s+([^\s\d]+(?:\s(?:الثاني|الأول))?)|([A-Za-z]{3})\w*\s+(\d{1,2}))[^0-9]{0,25}?(\d{1,2}):(\d{2})\s*(ص|م|AM|PM)?/i);
    if (m) { const day = +(m[1] || m[4]), mon = m[3] ? MON[m[3].toLowerCase()] : MON[m[2]]; const [h, mi] = hm(m[5], m[6], m[7]);
      if (mon != null) { const d = new Date(now.getFullYear(), mon, day, h, mi); if (+d < +now - 86400e3) d.setFullYear(d.getFullYear() + 1); out.wat = +d; } }
  }
  out.ok = out.pct != null || !!out.at;
  return out;
}
async function grab(im) {
  if (!(im.complete && im.naturalWidth)) return null; // ما انرسمت (النافذة مغطاية): الإضافة بتسحبها من عنوانها
  try {
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
    return c.toDataURL("image/jpeg", 0.92);
  } catch { // الصورة من نطاق تاني (الـ canvas ممنوع): منجيبها مباشرة
    const b = await (await fetch(im.currentSrc || im.src, { credentials: "include" })).blob();
    return await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); });
  }
}

async function acctAt(u) { // مين الحساب رقم u بهالمتصفح؟ منجيب /u/N/app ومنشوف لوين بتوصل وإيميل مين فيها. here:false = ما في حساب بهالرقم (Google رجّعتنا على حساب تاني)
  const r = await fetch(`/u/${u}/app`, { credentials: "include", cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(35_000) });
  if (r.type === "opaqueredirect") return { ok: true, here: false }; // تحويل: ما في حساب بهالرقم، أو طلع من تسجيل الدخول (قبل 2.15 التحويل لصفحة الدخول كان ينحسب «نت مقطوع»)
  if (!r.ok) return { ok: false }; const path = new URL(r.url).pathname;
  if (!new RegExp(`^/u/${u}/`).test(path) && !(u === 0 && /^\/app/.test(path))) { r.body.cancel().catch(() => {}); return { ok: true, here: false }; }
  const cnt = {};
  for (const e of (await r.text()).match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) if (!/(google|gstatic|googleapis|example|sentry|w3)\./i.test(e)) cnt[e.toLowerCase()] = (cnt[e.toLowerCase()] || 0) + 1;
  return { ok: true, here: true, email: Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || "" };
}

// (2.14.7) واجهة Gemini عند بعض الحسابات: مكان خانة الكتابة بس كلمة «اسأل Gemini»، والخانة نفسها بتنفتح لما ينكبس عليها. منكبس عليها نحنا
const ASK = /^\s*(اسأل\s+Gemini|Ask\s+Gemini|أدخل طلب|اكتب طلب|Enter a prompt)/i;
function poke() {
  if (editor()) return { ok: true, n: 0 };
  const L = [...document.querySelectorAll("body *")].filter((e) => (!e.children.length && ASK.test(e.textContent || "")) || ASK.test(e.getAttribute("aria-label") || "") || ASK.test(e.getAttribute("placeholder") || e.getAttribute("data-placeholder") || "")).filter((e) => !e.closest("a, side-navigation-v2, bard-sidenav, conversations-list")).slice(0, 4);
  for (const e of L) { if (editor()) break; for (const ev of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) e.dispatchEvent(new (ev[0] === "p" ? PointerEvent : MouseEvent)(ev, { bubbles: true, cancelable: true, composed: true, view: window })); if (e.focus) e.focus(); }
  return { ok: true, n: L.length };
}
// (2.14.4) ليش ما مشي الحال؟ وصف قصير للصفحة بينحفظ بسجل الموقع (بلا إيميلات). هون (عالم الإضافة) visibilityState والـ raf حقيقيين، مو يلي بيغيّرهن awake.js
async function why() {
  let raf = 0, on = true; const f = () => { raf++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await new Promise((r) => setTimeout(r, 1000)); on = false;
  const ed = editor(), one = (s) => String(s || "").replace(/[\w.+-]+@[\w.-]+/g, "@").replace(/\s+/g, " ").trim(), all = (q) => [...document.querySelectorAll(q)];
  const R = performance.getEntriesByType("resource"), c = navigator.connection || {};
  return { ok: true, L: [
    `${document.visibilityState} raf${raf} ce=${ed ? ed.getAttribute("contenteditable") : "-"} ${document.readyState} ${Math.round(performance.now() / 1000)}s res${R.length} ${c.effectiveType || ""} ${c.downlink || ""} ${location.pathname.slice(0, 8)}`,
    ...(ed ? [] : ["خانات: " + all('[contenteditable], textarea, input:not([type=hidden]), [role="textbox"]').slice(0, 4).map((e) => e.tagName.toLowerCase() + "." + String(e.className || "").split(/\s+/).slice(0, 2).join(".") + "[" + (e.getAttribute("aria-label") || e.getAttribute("placeholder") || "") + "]").join(" ") + " | كلمة: " + all("body *").filter((e) => !e.children.length && ASK.test(e.textContent || "")).slice(0, 2).map((e) => { const p = []; for (let x = e; x && p.length < 5; x = x.parentElement) p.push(x.tagName.toLowerCase()); return p.join("<"); }).join(" ، ")]),
    "مربع: " + one(all('[role="dialog"], mat-dialog-container, [role="alert"], simple-snack-bar').map((d) => d.innerText).join(" | ")).slice(0, 130),
    "صفحة: " + one((document.querySelector("main") || document.body).innerText).slice(0, 190),
  ] };
}

function state() {
  const ed = editor(), b = sendBtn(), r = lastResp(), chips = chipsOf(); // chips = معاينات الصور بخانة الكتابة
  const uploading = chips.some((c) => !c.querySelector('img[src^="blob:"]') || c.querySelector('mat-progress-spinner, [role="progressbar"], [class*="loading"], [class*="spinner"]'));
  const busy = !!document.querySelector('button[aria-label*="إيقاف"], button[aria-label*="Stop" i], .stop-icon, ' + T("stop-button")), im = bigImg(r), text = r ? (r.innerText || "").trim().slice(0, 300) : "";
  return {
    doc: DOC, hid: document.hidden, path: location.pathname, out: !mail() && !!document.querySelector('a[href*="accounts.google.com/ServiceLogin"], a[href*="accounts.google.com/v3/signin"], a[href*="accounts.google.com/AccountChooser"]'), conv: (location.pathname.match(/\/app\/([\w-]{6,})/) || [])[1] || "", email: mail(),
    alt: !ed && [...document.querySelectorAll('[contenteditable]:not([contenteditable="false"]), [role="textbox"], textarea')].some((e) => !e.closest(QUERY) && ASK.test(e.getAttribute("aria-label") || e.getAttribute("aria-placeholder") || e.getAttribute("data-placeholder") || e.getAttribute("placeholder") || "")), // (2.14.8) واجهة Gemini الجديدة: خانة كتابة تانية تماماً
    editor: !!ed, typed: ed ? (ed.innerText || "").replace(/\s+/g, "").length : 0, previews: chips.length, names: chips.map(chipName), uploading,
    send: !!(b && !b.disabled && b.getAttribute("aria-disabled") !== "true"),
    queries: document.querySelectorAll(QUERY).length, q: sig(qText(lastQuery())), resp: document.querySelectorAll(RESP).length, rid: rid(r),
    editing: !!editBox(), editSubmit: (() => { const b = editBox() && editSubmitBtn(); return !!(b && !b.disabled && b.getAttribute("aria-disabled") !== "true"); })(),
    busy, awake: document.documentElement.dataset.koAwake === "1", img: !!im, src: im ? im.currentSrc || im.src : "", pend: pending(r), text, limAns: !im && LIM_ANS.test(text), limit: busy ? "" : limitText(),
  };
}

chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (document.hidden) tick();
  if (m.t === "tick") { reply({ hid: document.hidden }); return; }
  (async () => {
    if (m.t === "hello") return hello();
    if (m.doc && m.doc !== DOC) return { ok: false, moved: true }; // أمر لصفحة قديمة
    if (m.t === "acct") return acctAt(+m.u).catch(() => ({ ok: false }));
    if (m.t === "state") return state();
    if (m.t === "why") return why();
    if (m.t === "poke") return poke();
    if (m.t === "usage") return readUsage();
    if (m.t === "type") { const ed = editor(); return ed ? { ok: true, n: await setText(ed, m.text) } : { ok: false }; }
    if (m.t === "clear") { let n = 0; for (const c of chipsOf()) { const b = chipX(c); if (b) { b.click(); n++; } } const ed = editor(); if (ed && (ed.innerText || "").trim()) await setText(ed, ""); return { ok: true, n }; }
    if (m.t === "send") { const b = sendBtn(); if (!b) return { ok: false }; b.click(); return { ok: true }; }
    // «تعديل» على رسالتنا الأولى: الصور المرفوعة بتضل، ومنبدّل النص بس
    if (m.t === "editOpen") { const b = editBtn(); if (!b) return { ok: false }; b.click(); return { ok: true }; }
    if (m.t === "editType") { const ed = editBox(); return ed ? { ok: true, n: await setText(ed, m.text) } : { ok: false }; }
    if (m.t === "editSubmit") { const b = editBox() && editSubmitBtn(); if (!b || b.disabled) return { ok: false }; b.click(); return { ok: true }; }
    if (m.t === "grab") {
      const r = lastResp(), im = bigImg(r); if (!im || (m.rid && rid(r) !== m.rid) || (m.src && (im.currentSrc || im.src) !== m.src)) return { ok: false }; // نفس الجواب ونفس الصورة يلي شافها bg.js
      const d = await grab(im).catch(() => null);
      return d ? { ok: true, dataUrl: d } : { ok: true, src: im.currentSrc || im.src };
    }
    return { ok: false };
  })().then(reply, (e) => reply({ ok: false, err: String((e && e.message) || e) }));
  return true;
});
