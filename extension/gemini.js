// على gemini.google.com: الصفحة بس بتنفّذ أوامر صغيرة، وكل الانتظار والخطوات بـ bg.js (مؤقّتات الإضافة ما بتتبطّأ)
chrome.runtime.sendMessage({ t: "gready" }).catch(() => {});
const $ = (s) => document.querySelector(s);
const editor = () => $("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]");
const sendBtn = () => $('button.send-button, button[aria-label="إرسال رسالة"], button[aria-label*="Send" i]');
const lastResp = () => { const r = document.querySelectorAll("model-response"); return r[r.length - 1] || null; };
// كل جواب إلو رقم: بعد «تعديل» Gemini بيبدّل الجواب بعنصر جديد، فمنعرف إنو إجا جواب جديد من الرقم
let seq = 0; const ids = new WeakMap();
const rid = (el) => { if (!el) return 0; if (!ids.has(el)) ids.set(el, ++seq); return ids.get(el); };
const lastQuery = () => { const q = document.querySelectorAll("user-query"); return q[q.length - 1] || null; };
const editBox = () => { const q = lastQuery(); return q && q.querySelector(".ql-editor[contenteditable=true]"); };
const editSubmitBtn = () => { const q = lastQuery(); if (!q) return null; const B = [...q.querySelectorAll("button")].filter((b) => (b.innerText || "").trim());
  return B.find((b) => /^(تعديل|تحديث|إرسال|update|send)$/i.test(b.innerText.trim())) || B.filter((b) => !/^(إلغاء|cancel)$/i.test(b.innerText.trim())).pop() || null; };
const editBtn = () => { const q = lastQuery(); return q && [...q.querySelectorAll("button")].find((b) => { const i = b.querySelector("mat-icon"); return (i && (i.getAttribute("fonticon") === "edit" || i.textContent.trim() === "edit")) || /^(تعديل|edit|edit text|edit prompt)$/i.test(b.getAttribute("aria-label") || ""); }); };
// (2.12) لما النافذة مغطاية إيدج ما بيرسم، فالصورة المولّدة (loading=lazy) ما بتتحمّل أبداً وكنا نستنى للأبد.
// هلق: منعرف الصورة المولّدة من عنوانها (googleusercontent / blob)، منجبرها تتحمّل (eager)، ومنسحبها من عنوانها بلا ما تنرسم
const genSrc = (x) => /googleusercontent\.com|^blob:|^data:image/.test(x.currentSrc || x.src || "") && !/=s(?:[1-9]\d?|1\d\d)-|\/a\/|avatar|profile/i.test(x.src || "");
const bigImg = (r) => {
  if (!r) return null;
  const L = [...r.querySelectorAll("img")];
  for (const x of L) if (x.loading === "lazy" && genSrc(x)) x.loading = "eager";
  return L.find((x) => x.complete && x.naturalWidth >= 400) || L.find((x) => genSrc(x) && (x.closest("generated-image, single-image, .generated-image, .image-container, button.image-button") || (x.width || +x.getAttribute("width") || 0) >= 200)) || null;
};

// (2.6) شريط «بلغت سقف … / عرض بيانات الاستخدام» فوق خانة الكتابة = الحساب وصل للحد (حتى قبل ما نبعت شي)
const LIM_RE = /بلغت سقف|بلغت الحد|تجاوزت? (?:ال)?حد|حد الاستخدام|عرض بيانات الاستخدام|reached your (?:\w+ )?limit|usage limit|view usage/i;
function limitText() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!LIM_RE.test(n.nodeValue || "")) continue;
    let p = n.parentElement; if (!p || p.closest("user-query, model-response, conversations-list, side-navigation-v2, bard-sidenav, a, [data-test-id*=conversation], .conversation-title, top-bar-actions")) continue;
    for (let i = 0; i < 4 && p.parentElement && (p.innerText || "").length < 60; i++) p = p.parentElement;
    return (p.innerText || n.nodeValue || "").replace(/\s+/g, " ").trim().slice(0, 300);
  }
  return "";
}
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

async function scan() { // كل حساب مسجّل: منجيب /u/N/app ومنشوف لوين بتوصل وإيميل مين فيها
  const out = [], seen = new Set();
  for (let u = 0; u < 15; u++) {
    try {
      const r = await fetch(`/u/${u}/app`, { credentials: "include", cache: "no-store" });
      const t = await r.text(), path = new URL(r.url).pathname;
      if (!new RegExp(`^/u/${u}/`).test(path) && !(u === 0 && /^\/app/.test(path))) continue; // رجع على حساب تاني = ما في حساب بهالرقم
      const cnt = {};
      for (const e of t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) if (!/(google|gstatic|googleapis|example|sentry|w3)\./i.test(e)) cnt[e.toLowerCase()] = (cnt[e.toLowerCase()] || 0) + 1;
      const em = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      if (em && !seen.has(em)) { seen.add(em); out.push({ u, email: em }); }
    } catch {}
  }
  return { list: out };
}

function state() {
  const ed = editor(), b = sendBtn(), r = lastResp();
  const chips = [...document.querySelectorAll("uploader-file-preview")]; // معاينات الصور بخانة الكتابة
  const uploading = chips.some((c) => !c.querySelector('img[src^="blob:"]') || c.querySelector('mat-progress-spinner, [role="progressbar"], [class*="loading"], [class*="spinner"]'));
  return {
    editor: !!ed, previews: chips.length, uploading,
    send: !!(b && !b.disabled && b.getAttribute("aria-disabled") !== "true"),
    resp: document.querySelectorAll("model-response").length, rid: rid(r),
    editing: !!editBox(), editSubmit: (() => { const b = editBox() && editSubmitBtn(); return !!(b && !b.disabled && b.getAttribute("aria-disabled") !== "true"); })(),
    busy: !!document.querySelector('button[aria-label*="إيقاف"], button[aria-label*="Stop" i], .stop-icon'),
    awake: document.documentElement.dataset.koAwake === "1", img: !!bigImg(r), text: r ? (r.innerText || "").trim().slice(0, 300) : "", limit: limitText(),
  };
}

chrome.runtime.onMessage.addListener((m, s, reply) => {
  (async () => {
    if (m.t === "scan") return scan();
    if (m.t === "state") return state();
    if (m.t === "usage") return readUsage();
    if (m.t === "type") { const ed = editor(); if (!ed) return { ok: false }; ed.focus(); document.execCommand("insertText", false, m.text); return { ok: true }; }
    if (m.t === "send") { const b = sendBtn(); if (!b) return { ok: false }; b.click(); return { ok: true }; }
    // «تعديل» على رسالتنا الأولى: الصور المرفوعة بتضل، ومنبدّل النص بس
    if (m.t === "editOpen") { const b = editBtn(); if (!b) return { ok: false }; b.click(); return { ok: true }; }
    if (m.t === "editType") { const ed = editBox(); if (!ed) return { ok: false }; ed.focus(); document.execCommand("selectAll", false, null); document.execCommand("insertText", false, m.text); return { ok: true }; }
    if (m.t === "editSubmit") { const b = editBox() && editSubmitBtn(); if (!b || b.disabled) return { ok: false }; b.click(); return { ok: true }; }
    if (m.t === "grab") {
      const im = bigImg(lastResp()); if (!im) return { ok: false };
      const d = await grab(im).catch(() => null);
      return d ? { ok: true, dataUrl: d } : { ok: true, src: im.currentSrc || im.src };
    }
    return { ok: false };
  })().then(reply, (e) => reply({ ok: false, err: String((e && e.message) || e) }));
  return true;
});
