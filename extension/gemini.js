// على gemini.google.com: الصفحة بس بتنفّذ أوامر صغيرة، وكل الانتظار والخطوات بـ bg.js (مؤقّتات الإضافة ما بتتبطّأ)
chrome.runtime.sendMessage({ t: "gready" }).catch(() => {});
const $ = (s) => document.querySelector(s);
const editor = () => $("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]");
const sendBtn = () => $('button.send-button, button[aria-label="إرسال رسالة"], button[aria-label*="Send" i]');
const lastResp = () => { const r = document.querySelectorAll("model-response"); return r[r.length - 1] || null; };
const bigImg = (r) => r && [...r.querySelectorAll("img")].find((x) => x.complete && x.naturalWidth >= 400);

async function grab(im) {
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
    resp: document.querySelectorAll("model-response").length,
    busy: !!document.querySelector('button[aria-label*="إيقاف"], button[aria-label*="Stop" i], .stop-icon'),
    img: !!bigImg(r), text: r ? (r.innerText || "").trim().slice(0, 300) : "",
  };
}

chrome.runtime.onMessage.addListener((m, s, reply) => {
  (async () => {
    if (m.t === "scan") return scan();
    if (m.t === "state") return state();
    if (m.t === "type") { const ed = editor(); if (!ed) return { ok: false }; ed.focus(); document.execCommand("insertText", false, m.text); return { ok: true }; }
    if (m.t === "send") { const b = sendBtn(); if (!b) return { ok: false }; b.click(); return { ok: true }; }
    if (m.t === "grab") { const im = bigImg(lastResp()); return im ? { ok: true, dataUrl: await grab(im) } : { ok: false }; }
    return { ok: false };
  })().then(reply, (e) => reply({ ok: false, err: String((e && e.message) || e) }));
  return true;
});
