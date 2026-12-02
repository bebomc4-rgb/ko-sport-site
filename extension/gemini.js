// على gemini.google.com: أوامر صغيرة بلا مؤقّتات (التبويب المخفي بيبطّئ المؤقّتات)، والإضافة (bg.js) هي يلي بتدير الخطوات
chrome.runtime.sendMessage({ t: "gready" }).catch(() => {});
const editor = () => document.querySelector("rich-textarea .ql-editor, div.ql-editor[contenteditable=true]");
const sendBtn = () => document.querySelector('button.send-button, button[aria-label="إرسال رسالة"], button[aria-label*="Send" i]');
const lastResp = () => { const r = document.querySelectorAll("model-response"); return r[r.length - 1] || null; };
async function toFile(u, name) { const b = await (await fetch(u)).blob(); return new File([b], name, { type: b.type || "image/jpeg" }); }
chrome.runtime.onMessage.addListener((m, s, reply) => {
  (async () => {
    if (m.t === "scan") { // (1.4) أسرع وأدق: منجيب صفحة /u/N/app لكل رقم ومنشوف لوين بتوصل وإيميل مين فيها (بلا ما نستنى الصفحة ترسم)
      const out = [], seen = new Set();
      for (let u = 0; u < 15; u++) {
        try {
          const r = await fetch(`/u/${u}/app`, { credentials: "include", cache: "no-store" });
          const t = await r.text(), path = new URL(r.url).pathname;
          if (!new RegExp(`^/u/${u}/`).test(path) && !(u === 0 && /^\/app/.test(path))) continue; // رجع على حساب تاني = ما في حساب بهالرقم
          const ems = (t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []).filter((x) => !/(google|gstatic|googleapis|example|sentry|w3)\./i.test(x));
          const cnt = {}; for (const e of ems) cnt[e.toLowerCase()] = (cnt[e.toLowerCase()] || 0) + 1;
          const em = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || "";
          if (!em || seen.has(em)) continue; seen.add(em); out.push({ u, email: em });
        } catch {}
      }
      return { list: out };
    }
    if (m.t === "who") { // الحساب المفتوح هلق (من زر الحساب فوق)
      const a = [...document.querySelectorAll('a[aria-label*="@"], button[aria-label*="@"]')].map((x) => x.getAttribute("aria-label")).find(Boolean) || "";
      const em = (a.match(/[\w.+-]+@[\w.-]+\.\w+/) || [""])[0];
      return { email: em, path: location.pathname };
    }
    if (m.t === "state") {
      const ed = editor(), b = sendBtn(), r = lastResp();
      const im = r && [...r.querySelectorAll("img")].find((x) => x.naturalWidth >= 400 && x.complete);
      // (1.6) المعاينات بتطلع فوراً (uploader-file-preview)، بس الصورة نفسها بتبيّن بعد ما يخلص رفعها — والنت البطيء بياخد أكتر من 20 ثانية
      const chips = [...document.querySelectorAll("uploader-file-preview")];
      const uploading = chips.some((c) => !c.querySelector('img[src^="blob:"]') || c.querySelector('mat-progress-spinner, [role="progressbar"], [class*="loading"], [class*="spinner"]'));
      return { editor: !!ed, previews: chips.length, uploading, send: !!(b && !b.disabled && b.getAttribute("aria-disabled") !== "true"),
        resp: document.querySelectorAll("model-response").length, busy: !!document.querySelector('button[aria-label*="إيقاف"], button[aria-label*="Stop" i], .stop-icon'),
        img: !!im, text: r ? (r.innerText || "").trim().slice(0, 300) : "" };
    }
    if (m.t === "attach") {
      const dt = new DataTransfer(); for (let i = 0; i < m.images.length; i++) dt.items.add(await toFile(m.images[i], i ? "logo.png" : "product.jpg"));
      const ed = editor(); ed.focus(); ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); return { ok: true };
    }
    if (m.t === "type") { const ed = editor(); ed.focus(); document.execCommand("insertText", false, m.text); return { ok: true }; }
    if (m.t === "send") { const b = sendBtn(); if (!b) return { ok: false }; b.click(); return { ok: true }; }
    if (m.t === "grab") {
      const r = lastResp(), im = r && [...r.querySelectorAll("img")].find((x) => x.naturalWidth >= 400 && x.complete); if (!im) return { ok: false };
      try {
        const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0);
        return { ok: true, dataUrl: c.toDataURL("image/jpeg", 0.92) };
      } catch { // الصورة من نطاق تاني (canvas ممنوع): منجيبها مباشرة
        const b = await (await fetch(im.currentSrc || im.src, { credentials: "include" })).blob();
        const dataUrl = await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); });
        return { ok: true, dataUrl };
      }
    }
    return { ok: false };
  })().then(reply, (e) => reply({ ok: false, err: String((e && e.message) || e) }));
  return true;
});
