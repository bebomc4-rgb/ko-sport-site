/* KO SPORT — الكاشير (صاحب المتجر 13/12/2026): بيع / وصل مخزون / جرد بالكاميرا.
   لحساب صاحب المتجر بس (store.js بيحمّل هالملف بس لما تنفتح #/cashier، فما بيوصل شي للزباين).
   الصورة بتروح للموقع (/api/cashier/scan) والموقع بيبعتها موقّعة للبوت، والبوت بيتعرّف عليها بمفاتيح Gemini المجانية.
   قواعد DESIGN.md: ما في إعادة رسم ولا قفزة سكرول بعد أي عملية — كل بطاقة بتتبدّل بمحلها، والمشال بيضل مكانو بنفس الطول. */
(function () {
  "use strict";
  let H = null, app = null, root = null, S = null;
  const MODES = {
    sell: { t: "🛒 بيع", go: "✅ أكّد البيع", ok: "انسجّل البيع", help: "صوّر يلي انباع (منتج واحد، أو كذا منتج بصورة وحدة)، وبعدين اكتب كم وحدة." },
    in: { t: "📦 وصل مخزون", go: "✅ ضيف عالمخزون", ok: "انضاف عالمخزون", help: "صوّر البضاعة الجديدة واكتب كم وحدة وصلت، فبتنزاد عالمخزون." },
    count: { t: "📋 جرد", go: "✅ أكّد الجرد", ok: "انسجّل الجرد", help: "صوّر المنتج واكتب العدد الحقيقي يلي عندك (أو كبّس «خالصة»)، والرقم القديم بيتصحّح." },
  };
  const ICON = { sell: "🛒", in: "📦", count: "📋" };
  const esc = (s) => H.esc(s);
  const arN = (t) => String(t || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const num = (v) => { const n = parseInt(String(v).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)), 10); return Number.isFinite(n) ? n : null; };
  const pic = (p, w) => (p && p.i ? H.imgW(p.i, w || 160) : "");
  const tm = (t) => { try { return new Date(t).toLocaleTimeString("ar-SY", { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } };
  const newOp = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);

  async function api(path, body) {
    const tok = ((H.acct && H.acct()) || {}).token || "";
    const r = await fetch(path, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: JSON.stringify(body) } : { headers: { authorization: "Bearer " + tok }, cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "صار خطأ (" + r.status + ")");
    return j;
  }

  const STYLE = `
.csh{max-width:760px;margin:0 auto}
.csh-modes{display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 8px}
.csh-modes .chip{font-size:15px;padding:9px 16px;cursor:pointer;color:inherit}
.csh-modes .chip.on{background:var(--c-btn2-bg,var(--ink));color:var(--c-btn2-fg,#fff);border-color:var(--c-btn2-bg,var(--ink))}
.csh-help{color:var(--muted);font-size:14px;margin:0 0 12px;min-height:2.9em}
.csh-shoot{display:grid;grid-template-columns:1.4fr 1fr;gap:10px}
.csh-shoot label{position:relative;min-height:56px;cursor:pointer;font-size:16px;text-align:center;padding:10px 8px;white-space:nowrap}
.csh-shoot input{position:absolute;inset:0;opacity:0;width:1px;height:1px;pointer-events:none}
.csh .field{margin:12px 0 0}
.csh-res{margin-top:14px}
.csh-ph{position:relative;margin:0 auto 12px;border-radius:var(--radius);overflow:hidden;background:var(--line);width:fit-content;max-width:100%}
.csh-ph img{display:block;max-width:100%;max-height:42vh;width:auto;height:auto}
.csh-bx{position:absolute;border:3px solid var(--yellow);border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,.35)}
.csh-bx b{position:absolute;top:-3px;right:-3px;background:var(--yellow);color:var(--ink);font:700 14px/1 var(--body);padding:5px 8px;border-radius:0 6px 0 8px}
.csh-wait{padding:22px 0;text-align:center;color:var(--muted)}
.csh-wait i{display:inline-block;width:18px;height:18px;border:3px solid var(--line);border-top-color:currentColor;border-radius:50%;animation:cshsp 0.8s linear infinite;vertical-align:-4px;margin-inline-end:8px}
@keyframes cshsp{to{transform:rotate(360deg)}}
.reduce .csh-wait i{animation:none}
.csh-it{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px 12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));border:1px solid var(--line);border-radius:var(--radius);padding:12px;margin:0 0 10px;box-shadow:var(--shadow);min-width:0}
.csh-it>*{min-width:0}
.csh-pimg{width:88px;height:88px;object-fit:contain;border-radius:10px;background:var(--card);border:1px solid var(--line)}
.csh-nm{font-weight:700;line-height:1.35;word-break:break-word}
.csh-no{display:inline-block;min-width:24px;text-align:center;background:var(--yellow);color:var(--ink);border-radius:7px;font-size:13px;padding:1px 6px;margin-inline-end:6px}
.csh-st{font-size:14px;color:var(--muted);margin-top:3px}
.csh-st b{color:var(--c-card-fg,var(--ink))}
.csh-sure{font-size:12px;margin-top:3px;color:var(--muted)}
.csh-sure.lo{color:var(--red)}
.csh-sure.ok{color:var(--green)}
.csh-q{grid-column:1/-1;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.csh-q>span{font-size:14px;font-weight:600;margin-inline-end:2px}
.csh-q button{min-width:46px;height:46px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font-size:22px;line-height:1;cursor:pointer}
.csh-q input{width:86px;height:46px;text-align:center;font-size:20px;font-weight:700;border:1.5px solid var(--line);border-radius:12px;background:transparent;color:inherit}
.csh-q input:focus{outline:none;border-color:currentColor}
.csh-q .csh-zero{font-size:14px;padding:0 12px}
.csh-q .csh-rm{margin-inline-start:auto;font-size:14px;padding:0 12px;color:var(--muted)}
.csh-alts{grid-column:1/-1;display:flex;gap:8px;overflow-x:auto;padding:2px 0;align-items:stretch;scrollbar-width:thin}
.csh-alts>small{flex:0 0 auto;align-self:center;color:var(--muted);font-size:12px}
.csh-alt{flex:0 0 auto;width:82px;border:1px solid var(--line);border-radius:10px;background:transparent;color:inherit;padding:4px;font-size:11px;line-height:1.3;text-align:center;cursor:pointer}
.csh-alt img{width:72px;height:72px;object-fit:contain;background:var(--card);border-radius:8px;display:block;margin:0 auto 3px}
.csh-alt span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.csh-it.done{border-color:var(--green);align-content:center}
.csh-it.done .csh-st b{color:var(--green)}
.csh-it.gone{display:flex;align-items:center;justify-content:center;gap:10px;color:var(--muted);box-shadow:none;border-style:dashed}
.csh-go{width:100%;min-height:56px;font-size:17px;margin:2px 0 10px}
.csh-go[disabled]{opacity:.6}
.csh-ok{background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));border:1.5px solid var(--green);border-radius:var(--radius);padding:12px;margin:2px 0 10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-height:56px}
.csh-ok b{flex:1;min-width:150px;color:var(--green)}
.csh-sr{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.csh-sr button{display:flex;align-items:center;gap:10px;text-align:start;border:1px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));padding:6px;cursor:pointer}
.csh-sr img{width:48px;height:48px;object-fit:contain;border-radius:8px;background:var(--card);flex:none}
.csh-sr span{flex:1;min-width:0;font-size:14px;line-height:1.35}
.csh-sr small{color:var(--muted);font-size:12px;flex:none}
.csh-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 8px}
.csh-sum div{background:color-mix(in srgb,var(--c-card-fg,var(--ink)) 6%,var(--c-card-bg,var(--card)));border-radius:12px;padding:10px 6px;text-align:center}
.csh-sum b{display:block;font-size:20px;font-family:var(--head);line-height:1.2}
.csh-sum small{color:var(--muted);font-size:12px}
.csh-log-i{display:flex;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--line)}
.csh-log-i:first-child{border-top:0}
.csh-log-i .t{flex:1;min-width:0;font-size:14px;line-height:1.45;word-break:break-word}
.csh-log-i small{display:block;color:var(--muted);font-size:12px}
.csh-log-i.u .t{opacity:.55}
.csh-log-i.u .t>span{text-decoration:line-through}
.csh-low{display:flex;flex-direction:column;gap:4px;font-size:14px}
.csh-low div{display:flex;justify-content:space-between;gap:8px}
.csh-low b{flex:none}
.csh-wa p{margin:.3em 0;font-size:14px}
.csh-gk{margin:10px 0 0;font-size:14px}.csh-gk summary{cursor:pointer;font-weight:600}.csh-gk small{color:var(--muted);font-weight:400}
.csh-wa code{background:color-mix(in srgb,var(--c-card-fg,var(--ink)) 8%,var(--c-card-bg,var(--card)));border-radius:6px;padding:1px 6px;font-family:inherit;font-weight:600}
@media (max-width:420px){.csh-pimg{width:72px;height:72px}.csh-q input{width:72px}}
`;
  function css() { if (document.getElementById("csh-css")) return; const st = document.createElement("style"); st.id = "csh-css"; st.textContent = STYLE; document.head.appendChild(st); }

  // ===== الصفحة =====
  function page(appEl, helpers) {
    H = helpers; app = appEl; css();
    let mode = "sell"; try { mode = sessionStorage.getItem("ko_cash_mode") || "sell"; } catch (e) {}
    if (!MODES[mode]) mode = "sell";
    S = { mode, list: null, byId: new Map(), items: [], scan: "", photo: null, op: "", busy: false, done: null, log: [], sum: null, repK: -1, seq: 0 };
    app.innerHTML = `
      <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/account">حسابي</a></div>
      <h1 class="page-title">🧾 الكاشير</h1>
      <div class="csh">
        <div class="csh-modes">${Object.keys(MODES).map((k) => `<button type="button" class="chip${k === mode ? " on" : ""}" data-mode="${k}">${MODES[k].t}</button>`).join("")}</div>
        <p class="csh-help" data-help>${MODES[mode].help}</p>
        <div class="csh-shoot">
          <label class="btn btn-red"><input type="file" accept="image/*" capture="environment" data-file>📷 صوّر المنتج</label>
          <label class="btn btn-ghost"><input type="file" accept="image/*" data-file>🖼️ من المعرض</label>
        </div>
        <details class="csh-gk"><summary>🔑 مفتاح Gemini <small data-gks></small></summary><div class="field"><input data-gk type="password" autocomplete="off" placeholder="الصق مفتاح أو أكتر (بينهن فاصلة)"><small>بينحفظ بجهازك بس، والصورة بتروح لـ Gemini من جهازك مباشرة.</small><button type="button" class="btn btn-dark sm" data-gksave style="margin-top:6px">حفظ</button></div></details>
        <div class="field"><label for="csh-hint">صورة فيها كذا منتج؟ اكتب الكميات بالترتيب (اختياري)</label><input id="csh-hint" data-hint autocomplete="off" placeholder="مثلاً: من اليمين 10، 5، 1"></div>
        <div class="field"><label for="csh-q">أو دوّر على المنتج بالاسم</label><input id="csh-q" type="search" data-q autocomplete="off" placeholder="مثلاً: قفاز فينوم"><div class="csh-sr" data-sr></div></div>
        <div class="csh-res" data-res></div>
        <section class="acc-card"><h2>اليوم</h2><div data-sum><div class="csh-wait"><i></i>جاري التحميل…</div></div><div data-log></div></section>
        <section class="acc-card"><h2>قرّب يخلص</h2><div class="csh-low" data-low><small>…</small></div></section>
        <section class="acc-card csh-wa"><h2>💬 بالواتساب كمان</h2>
          <p>ابعت لرقم البوت صورة المنتج ومعها: <code>بيع 2</code> أو <code>وصل 20</code> أو <code>جرد 5</code> (أو <code>جرد خالصة</code>).</p>
          <p>صورة فيها كذا منتج: <code>بيع من اليمين 10، 5، 1</code></p>
          <p>البوت بيرد بشو عرف، وإنت بتكتب <code>تم</code>. للتصحيح: الحرف (<code>ب</code>)، أو <code>2=7</code> للكمية، وبعد التسجيل <code>تراجع</code> لحد ساعة.</p>
        </section>
      </div>`;
    app.onclick = null; app.onchange = null;
    root = app.querySelector(".csh");
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    root.addEventListener("input", onInput);
    gkStat(); load();
  }
  const alive = () => root && root.isConnected;
  function gkStat() { const el = root && root.querySelector("[data-gks]"); if (el) el.textContent = gKeys().length ? "(" + gKeys().length + " محفوظ ✓)" : "(مو محطوط: العين المحلية)"; }

  async function load() {
    try {
      const j = await api("/api/cashier/list");
      if (!alive()) return;
      S.list = j.list || []; S.byId = new Map(S.list.map((p) => [p.id, p])); S.log = j.log || []; S.sum = j.sum || null;
      drawDay(); drawLow();
      const q = root.querySelector("[data-q]"); if (q && q.value) search(q.value);
    } catch (e) {
      if (!alive()) return;
      root.querySelector("[data-sum]").innerHTML = `<div class="empty" style="padding:16px"><b>ما قدرنا نحمّل المنتجات</b>${esc(e.message)}</div>`;
    }
  }

  // ===== اليوم والسجل =====
  function sumHtml() {
    const s = S.sum || { sold: 0, val: 0, inn: 0, ops: 0 };
    return `<div class="csh-sum"><div><b>${s.sold}</b><small>قطعة انباعت</small></div><div><b dir="ltr">$${s.val}</b><small>تقريباً (سعر الموقع)</small></div><div><b>${s.inn}</b><small>قطعة وصلت</small></div></div>`;
  }
  const nmOf = (it) => (S.byId.get(it.id) || {}).n || it.name || "منتج";
  function logRow(e) {
    const t = (e.items || []).map((it) => (e.mode === "count" ? `${esc(nmOf(it))} = <bdi>${it.q}</bdi>` : `<bdi>${it.q}</bdi> × ${esc(nmOf(it))}`)).join("، ");
    return `<div class="csh-log-i${e.u ? " u" : ""}" data-op="${esc(e.op)}"><div class="t"><span>${ICON[e.mode] || ""} ${t}</span><small>${tm(e.at)} · ${e.via === "wa" ? "واتساب" : "الموقع"}${e.u ? " · انعمل تراجع" : ""}</small></div>${e.u ? "" : `<button type="button" class="btn btn-ghost sm" data-undo="${esc(e.op)}">↩️ تراجع</button>`}</div>`;
  }
  function drawDay() {
    const box = root.querySelector("[data-sum]"), lg = root.querySelector("[data-log]");
    box.innerHTML = sumHtml();
    lg.innerHTML = S.log.length ? S.log.slice(0, 40).map(logRow).join("") : `<p class="csh-st">لسا ما في عمليات.</p>`;
  }
  function drawLow() {
    const box = root.querySelector("[data-low]"); if (!box || !S.list) return;
    const tr = S.list.filter((p) => p.q != null), low = tr.filter((p) => p.q <= 2).sort((a, b) => a.q - b.q).slice(0, 10);
    box.innerHTML = `<small class="csh-st">المحسوب: ${tr.length} من ${S.list.length} منتج${tr.length < S.list.length ? " (الباقي بيصير محسوب أول ما تعملو جرد أو يوصلو مخزون)" : ""}</small>` +
      (low.length ? low.map((p) => `<div><span>${esc(p.n)}</span><b>${p.q === 0 ? "خالص" : "<bdi>" + p.q + "</bdi> بس"}</b></div>`).join("") : `<small class="csh-st">ما في شي قرّب يخلص.</small>`);
  }

  // ===== تجهيز الصورة (أصغر وأخف قبل ما تنبعت) =====
  function prep(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const max = 1280, sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.max(1, Math.round(im.naturalWidth * sc)), h = Math.max(1, Math.round(im.naturalHeight * sc));
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
        const d = cv.toDataURL("image/jpeg", 0.84);
        URL.revokeObjectURL(url);
        res({ b64: d.slice(d.indexOf(",") + 1), url: d, w, h });
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("ما قدرت افتح الصورة")); };
      im.src = url;
    });
  }

  // ===== Gemini من جهاز صاحب المتجر (13/12/2026): من السيرفر بأوروبا المجاني مرفوض، من جهازو بيشتغل =====
  const gKeys = () => { try { return (localStorage.getItem("ko_cash_gk") || "").split(/[,\s]+/).filter((k) => k.length > 20); } catch (e) { return []; } };
  let gI = 0;
  async function gem(parts) {
    const K = gKeys(); let last = "";
    for (const m of ["gemini-flash-latest", "gemini-flash-lite-latest"]) for (let t = 0; t < K.length; t++) {
      const k = K[(gI + t) % K.length];
      try {
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent?key=" + encodeURIComponent(k), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0.1, responseMimeType: "application/json" } }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) { last = r.status + " " + ((d.error && d.error.message) || "").slice(0, 80); continue; }
        const tx = ((d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts) || []).filter((x) => !x.thought).map((x) => x.text || "").join("");
        const j = JSON.parse(tx.slice(tx.indexOf("{"), tx.lastIndexOf("}") + 1)); gI = (gI + t) % K.length; return j;
      } catch (e) { last = e.message; }
    }
    throw new Error("Gemini ما ردّ: " + last);
  }
  const b64 = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
  const imgPart = (data) => ({ inline_data: { mime_type: "image/jpeg", data } });
  async function gemScan(ph, hint) {
    const L = S.list, by = new Map();
    L.forEach((p, i) => { const c = p.c || "بدون قسم"; if (!by.has(c)) by.set(c, []); by.get(c).push(i + 1 + " " + p.n); });
    const cat = [...by].map(([c, a]) => "[" + c + "]\n" + a.join("\n")).join("\n");
    const r1 = await gem([{ text: `إنت عين كاشير متجر أدوات رياضية. بالصورة منتج أو أكتر من منتجات المتجر (صوّرها صاحب المتجر بموبايلو).${hint ? ` كلامو: «${hint}».` : ""}
لكل منتج مختلف ظاهر (القطع المتطابقة = منتج واحد): box_2d [ymin,xmin,ymax,xmax] من 0 لـ 1000، و cands = أرقام أقرب 8 منتجات من القائمة (الأقرب أول، اعتمد عالنوع واللون والماركة والكتابة)، و qty إذا حكى كمية لهالمنتج وإلا null.
رجّع JSON بس: {"items":[{"box_2d":[0,0,0,0],"cands":[1],"qty":null}]}
القائمة:
${cat}` }, imgPart(ph.b64)]);
    const im = new Image(); im.src = ph.url; await im.decode();
    const items = (r1.items || []).slice(0, 8).map((x) => ({ box: Array.isArray(x.box_2d) && x.box_2d.length === 4 ? x.box_2d.map(Number) : null, cands: (x.cands || []).map(Number).filter((n) => n >= 1 && n <= L.length).slice(0, 8), qty: x.qty == null ? null : +x.qty })).filter((x) => x.cands.length);
    await Promise.all(items.map(async (it) => {
      let crop = ph.b64;
      if (it.box) { const [y0, x0, y1, x1] = it.box, W = im.naturalWidth, Hh = im.naturalHeight, cv = document.createElement("canvas"), w = Math.max(16, (x1 - x0) / 1000 * W), h = Math.max(16, (y1 - y0) / 1000 * Hh); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(im, x0 / 1000 * W, y0 / 1000 * Hh, w, h, 0, 0, w, h); const d = cv.toDataURL("image/jpeg", 0.85); crop = d.slice(d.indexOf(",") + 1); }
      const parts = [{ text: "أول صورة: المنتج يلي صوّرو صاحب المتجر. بعدها صور منتجات المتجر، كل وحدة برقمها. أي رقم هو نفس المنتج؟ قارن الشكل واللون والماركة والكتابة. رجّع JSON بس: {\"rank\":[أقرب 5 أرقام],\"sure\":0-100}" }, imgPart(crop)];
      for (const n of it.cands) { const p = L[n - 1]; try { const bl = await fetch(pic(p, 240)).then((r) => r.blob()); parts.push({ text: "رقم " + n + ": " + p.n }, { inline_data: { mime_type: bl.type || "image/jpeg", data: await b64(bl) } }); } catch (e) {} }
      try { const r2 = await gem(parts); const rk = (r2.rank || []).map(Number).filter((n) => it.cands.includes(n)); it.rank = [...new Set([...rk, ...it.cands])]; it.sure = Math.max(0, Math.min(100, +r2.sure || 0)); } catch (e) { it.rank = it.cands; it.sure = 0; }
    }));
    const h = arN(hint), nums = (h.match(/\d+/g) || []).map(Number), ltr = /(يسار|شمال)/.test(h) && !/^.*يمين.*(يسار|شمال)/.test(h);
    items.sort((a, b) => { const ca = a.box ? (a.box[1] + a.box[3]) / 2 : 500, cb = b.box ? (b.box[1] + b.box[3]) / 2 : 500; return ltr ? ca - cb : cb - ca; });
    if (items.length === 1 && nums.length === 1) items[0].qty = nums[0]; else if (nums.length === items.length && nums.length > 1) items.forEach((it, i) => { it.qty = nums[i]; });
    if (S.mode === "count" && /خالص|خلص|صفر/.test(h) && items.length === 1 && !nums.length) items[0].qty = 0;
    return items.map((it) => ({ box: it.box, qty: it.qty, sure: it.sure, rank: it.rank.map((n) => L[n - 1].id) }));
  }

  // ===== النتايج =====
  function photoHtml() {
    if (!S.photo) return "";
    const bx = S.items.length > 1 ? S.items.filter((x) => x.box).map((x) => { const [y0, x0, y1, x1] = x.box; return `<span class="csh-bx" style="top:${y0 / 10}%;left:${x0 / 10}%;width:${(x1 - x0) / 10}%;height:${(y1 - y0) / 10}%"><b>${x.no}</b></span>`; }).join("") : "";
    return `<div class="csh-ph"><img src="${S.photo.url}" alt="صورتك" width="${S.photo.w}" height="${S.photo.h}">${bx}</div>`;
  }
  function stockLine(it) {
    const p = S.byId.get(it.id), q = p ? p.q : null, n = it.qty;
    if (S.mode === "sell") return q == null ? "المخزون مو محسوب" : `بالمخزون: <b><bdi>${q}</bdi></b> ← <b><bdi>${n == null ? "؟" : Math.max(0, q - n)}</bdi></b>${n != null && n > q ? " ⚠️ أكتر من المسجّل" : ""}`;
    if (S.mode === "in") return q == null ? `بيصير بالمخزون: <b><bdi>${n == null ? "؟" : n}</bdi></b>` : `بالمخزون: <b><bdi>${q}</bdi></b> ← <b><bdi>${n == null ? "؟" : q + n}</bdi></b>`;
    return q == null ? "كان مو محسوب" : `كان بالمخزون: <b><bdi>${q}</bdi></b>`;
  }
  function itemHtml(it, k) {
    if (it.gone) return `<div class="csh-it gone" data-k="${k}" style="min-height:${it.h || 120}px">انشال <button type="button" class="btn btn-ghost sm" data-back>↩️ رجّعو</button></div>`;
    const p = S.byId.get(it.id) || { n: "منتج", id: it.id };
    if (it.res) return `<div class="csh-it done" data-k="${k}"${it.h ? ` style="min-height:${it.h}px"` : ""}><img class="csh-pimg" src="${pic(p)}" alt="" width="88" height="88" loading="lazy"><div><div class="csh-nm">${S.items.length > 1 ? `<span class="csh-no">${it.no}</span>` : ""}${esc(p.n)}</div><div class="csh-st">✅ ${it.res}</div></div></div>`;
    const sure = it.manual ? "" : it.sure >= 80 ? `<div class="csh-sure ok">✓ متأكد</div>` : it.sure >= 55 ? `<div class="csh-sure">قارن بالصورة</div>` : `<div class="csh-sure lo">⚠️ مو متأكد، تأكّد أو اختار من تحت</div>`;
    const alts = it.rank.filter((id) => id !== it.id && S.byId.has(id)).slice(0, 5);
    return `<div class="csh-it" data-k="${k}">
      <img class="csh-pimg" src="${pic(p)}" alt="" width="88" height="88">
      <div><div class="csh-nm">${S.items.length > 1 ? `<span class="csh-no">${it.no}</span>` : ""}${esc(p.n)}</div><div class="csh-st" data-st>${stockLine(it)}</div>${sure}</div>
      <div class="csh-q"><span>${S.mode === "count" ? "العدد:" : "الكمية:"}</span><button type="button" data-dec aria-label="أقل">−</button><input data-qty inputmode="numeric" pattern="[0-9]*" value="${it.qty == null ? "" : it.qty}" placeholder="؟" aria-label="الكمية"><button type="button" data-inc aria-label="أكتر">+</button>${S.mode === "count" ? `<button type="button" class="csh-zero" data-zero>خالصة</button>` : ""}<button type="button" class="csh-rm" data-rm>شيل</button></div>
      <div class="csh-alts">${alts.length ? `<small>مو هاد؟</small>${alts.map((id) => { const a = S.byId.get(id); return `<button type="button" class="csh-alt" data-pick="${esc(id)}"><img src="${pic(a, 120)}" alt="" width="72" height="72" loading="lazy"><span>${esc(a.n)}</span></button>`; }).join("")}` : ""}<button type="button" class="csh-alt" data-find style="width:auto;padding:4px 12px">🔎 دوّر بالاسم</button></div>
    </div>`;
  }
  const goHtml = () => {
    const n = S.items.filter((x) => !x.gone).length;
    return `<button type="button" class="btn btn-red csh-go" data-go>${MODES[S.mode].go}${n > 1 ? ` (${n})` : ""}</button>`;
  };
  function drawRes() {
    const box = root.querySelector("[data-res]");
    box.innerHTML = photoHtml() + `<div data-items>${S.items.map(itemHtml).join("")}</div>` + (S.items.length ? `<div data-gobox>${goHtml()}</div>` : "");
  }
  function redrawItem(k) {
    const el = root.querySelector(`.csh-it[data-k="${k}"]`); if (!el) return;
    const h = el.offsetHeight; if (S.items[k].gone) S.items[k].h = h;
    el.outerHTML = itemHtml(S.items[k], k);
    const gb = root.querySelector("[data-gobox]"); if (gb && !S.done) gb.innerHTML = goHtml();
  }

  async function onFile(input) {
    const f = input.files && input.files[0]; input.value = "";
    if (!f || S.busy) return;
    if (!S.list) { H.toast("لحظة، عم نحمّل المنتجات…"); return; }
    S.busy = true; const seq = ++S.seq;
    const box = root.querySelector("[data-res]");
    try {
      const ph = await prep(f);
      S.photo = ph; S.items = []; S.scan = ""; S.done = null; S.op = newOp();
      box.innerHTML = photoHtml() + `<div class="csh-wait"><i></i>عم أتعرّف على المنتج… (كم ثانية)</div>`;
      const hint = (root.querySelector("[data-hint]") || {}).value || "";
      let j = null;
      if (gKeys().length) { try { j = { scan: "", items: await gemScan(ph, hint) }; if (!j.items.length) j = null; } catch (e) { H.toast("Gemini ما زبط (" + esc(String(e.message || e).replace(/key=[^&\s]+/g, "").slice(0, 160)) + ")، جرّبت العين المحلية"); j = null; } }
      if (!j) j = await api("/api/cashier/scan", { img: ph.b64, mode: S.mode, hint });
      if (!alive() || seq !== S.seq) return;
      S.scan = j.scan || "";
      const items = [];
      (j.items || []).forEach((x, k) => {
        const rank = (x.rank || []).filter((id) => S.byId.has(id)); if (!rank.length) return;
        items.push({ k, id: rank[0], rank, sure: +x.sure || 0, box: x.box, qty: x.qty != null ? x.qty : S.mode === "sell" && j.items.length === 1 ? 1 : null });
      });
      items.forEach((x, i) => { x.no = i + 1; });
      S.items = items;
      if (!items.length) { box.innerHTML = photoHtml() + `<div class="empty" style="padding:24px 8px"><b>ما عرفت المنتج</b>صوّرو من قريب وبضو منيح، أو دوّر عليه بالاسم فوق.</div>`; return; }
      drawRes();
      if (j.weak) root.querySelector("[data-items]").insertAdjacentHTML("afterbegin", `<p class="csh-sure lo" style="margin:0 0 8px">⚠️ عين الكاشير لسا عم تتجهّز، فهي أقرب الأسماء بس: اختار المنتج الصح أو دوّر بالاسم.</p>`);
      else if (j.warm != null && j.warm < 100) root.querySelector("[data-items]").insertAdjacentHTML("afterbegin", `<p class="csh-sure" style="margin:0 0 8px">⏳ الكاشير لسا عم يتعلّم صور منتجاتك (<bdi>${j.warm}%</bdi>)، فالنتايج بتتحسّن بعد شوي.</p>`);
      const q = root.querySelector(".csh-it [data-qty]");
      if (q && (S.items.length === 1 || q.value === "")) { try { q.focus({ preventScroll: true }); q.select(); } catch (e) {} }
    } catch (e) {
      if (!alive() || seq !== S.seq) return;
      box.innerHTML = photoHtml() + `<div class="empty" style="padding:24px 8px"><b>ما زبط التعرّف</b>${esc(e.message)}<br>جرّب كمان مرة، أو دوّر عالمنتج بالاسم فوق.</div>`;
    } finally { if (seq === S.seq) S.busy = false; }
  }

  // ===== البحث بالاسم =====
  function search(v) {
    const sr = root.querySelector("[data-sr]"); if (!sr) return;
    const q = arN(v); if (!q || !S.list) { sr.innerHTML = ""; return; }
    const tk = q.split(" ").filter(Boolean);
    const hits = S.list.map((p) => { const n = arN(p.n + " " + p.c); const sc = tk.filter((t) => n.includes(t)).length; return [p, sc + (arN(p.n).startsWith(q) ? 1 : 0)]; }).filter((x) => x[1] >= tk.length).sort((a, b) => b[1] - a[1]).slice(0, 8);
    sr.innerHTML = hits.length ? hits.map(([p]) => `<button type="button" data-add="${esc(p.id)}"><img src="${pic(p, 120)}" alt="" width="48" height="48" loading="lazy"><span>${esc(p.n)}</span><small>${p.q == null ? "مو محسوب" : p.q === 0 ? "خالص" : "<bdi>" + p.q + "</bdi> بالمخزون"}</small></button>`).join("") : `<small class="csh-st">ما لقيت شي بهالاسم.</small>`;
  }
  function addManual(id) {
    const sr = root.querySelector("[data-sr]"), q = root.querySelector("[data-q]");
    if (S.repK >= 0 && S.items[S.repK] && !S.done) { // «🔎 دوّر بالاسم» من بطاقة: بنبدّل منتجها
      const it = S.items[S.repK]; it.id = id; if (!it.rank.includes(id)) it.rank.unshift(id); it.manual = 1; redrawItem(S.repK); S.repK = -1;
    } else {
      const fresh = !!S.done || !root.querySelector("[data-items]");
      if (S.done) { S.items = []; S.photo = null; S.scan = ""; S.done = null; S.op = newOp(); }
      const it = { k: -1, id, rank: [id], sure: 100, manual: 1, qty: S.mode === "sell" ? 1 : null, no: S.items.length + 1 };
      S.items.push(it);
      if (!S.op) S.op = newOp();
      const list = root.querySelector("[data-items]");
      if (fresh) drawRes(); else { list.insertAdjacentHTML("beforeend", itemHtml(it, S.items.length - 1)); const gb = root.querySelector("[data-gobox]"); if (gb) gb.innerHTML = goHtml(); else list.insertAdjacentHTML("afterend", `<div data-gobox>${goHtml()}</div>`); }
    }
    if (sr) sr.innerHTML = ""; if (q) q.value = "";
    H.toast("انضاف: " + esc((S.byId.get(id) || {}).n || ""));
  }

  // ===== التأكيد والتراجع =====
  async function confirmGo(btn) {
    if (S.busy) return;
    const live = S.items.filter((x) => !x.gone);
    if (!live.length) return;
    const bad = live.filter((x) => x.qty == null || x.qty < 0 || (S.mode !== "count" && x.qty === 0));
    if (bad.length) { H.toast(S.mode === "count" ? "اكتب العدد لكل منتج (أو «خالصة»)" : "اكتب الكمية لكل منتج"); const el = root.querySelector(`.csh-it[data-k="${S.items.indexOf(bad[0])}"] [data-qty]`); if (el) try { el.focus({ preventScroll: true }); } catch (e) {} return; }
    S.busy = true; btn.disabled = true; btn.textContent = "لحظة…";
    try {
      const picks = !S.scan ? [] : live.filter((x) => x.k >= 0).map((x) => ({ k: x.k, id: x.id }));
      const r = await api("/api/cashier/apply", { mode: S.mode, op: S.op, items: live.map((x) => ({ id: x.id, qty: x.qty })), scan: S.scan, picks });
      if (!alive()) return;
      S.done = r;
      const by = new Map((r.items || []).map((x) => [x.id, x]));
      for (const x of r.items || []) { const p = S.byId.get(x.id); if (p && x.a != null) p.q = x.a; }
      for (const f of r.flips || []) { const p = S.byId.get(f.id); if (p) p.s = f.s; }
      S.items.forEach((it, k) => {
        if (it.gone) return; const x = by.get(it.id); if (!x) return;
        const el = root.querySelector(`.csh-it[data-k="${k}"]`); if (el) it.h = el.offsetHeight; // البطاقة بتضل بنفس الطول: ما في قفزة
        it.res = x.a == null ? `${S.mode === "sell" ? "انباع" : ""} <bdi>${x.q}</bdi> (المخزون مو محسوب — اعمل «جرد» لهالمنتج ليصير محسوب)` : S.mode === "count" ? `صار <b><bdi>${x.a}</bdi></b>${x.b != null ? ` (كان <bdi>${x.b}</bdi>)` : ""}` : `<b><bdi>${x.b == null ? 0 : x.b}</bdi> ← <bdi>${x.a}</bdi></b>${x.over ? " ⚠️ أكتر من المسجّل" : ""}`;
        redrawItem(k);
      });
      const fl = (r.flips || []).map((f) => (f.s ? `🟢 رجع «متوفر» بالموقع: ${esc(f.name)}` : `🔴 صار «خالص» بالموقع: ${esc(f.name)}`)).join("<br>");
      root.querySelector("[data-gobox]").innerHTML = `<div class="csh-ok"><b>✅ ${MODES[S.mode].ok}${fl ? `<br><small>${fl}</small>` : ""}</b><button type="button" class="btn btn-ghost sm" data-undo="${esc(r.op)}">↩️ تراجع</button><label class="btn btn-dark sm" style="position:relative;cursor:pointer"><input type="file" accept="image/*" capture="environment" data-file style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none">📷 الجاية</label></div>`;
      S.log.unshift({ op: r.op, at: Date.now(), mode: S.mode, via: "site", items: r.items, flips: r.flips });
      if (S.mode === "sell") { S.sum = S.sum || { sold: 0, val: 0, inn: 0 }; for (const x of r.items) { S.sum.sold += x.q; S.sum.val = Math.round((S.sum.val + ((S.byId.get(x.id) || {}).p || 0) * x.q) * 100) / 100; } }
      else if (S.mode === "in") { S.sum = S.sum || { sold: 0, val: 0, inn: 0 }; for (const x of r.items) S.sum.inn += x.q; }
      root.querySelector("[data-sum]").innerHTML = sumHtml();
      const lg = root.querySelector("[data-log]"); if (lg) { if (!lg.querySelector(".csh-log-i")) lg.innerHTML = ""; lg.insertAdjacentHTML("afterbegin", logRow(S.log[0])); }
      drawLow();
      H.toast("✅ " + MODES[S.mode].ok);
    } catch (e) {
      btn.disabled = false; btn.textContent = MODES[S.mode].go;
      H.toast("✗ " + esc(e.message));
    } finally { S.busy = false; }
  }
  async function undo(op, btn) {
    if (!(await H.askConfirm("ترجّع هالعملية؟ المخزون بيرجع متل ما كان.", "نعم، رجّعها"))) return;
    btn.disabled = true;
    try {
      const r = await api("/api/cashier/undo", { op });
      if (!alive()) return;
      for (const x of r.items || []) { const p = S.byId.get(x.id); if (p) p.q = x.a; }
      for (const f of r.flips || []) { const p = S.byId.get(f.id); if (p) p.s = f.s; }
      const e = S.log.find((x) => x.op === op);
      if (e) {
        e.u = Date.now();
        if (S.sum && e.mode === "sell") for (const x of e.items) { S.sum.sold -= x.q; S.sum.val = Math.round((S.sum.val - ((S.byId.get(x.id) || {}).p || 0) * x.q) * 100) / 100; }
        if (S.sum && e.mode === "in") for (const x of e.items) S.sum.inn -= x.q;
        const row = root.querySelector(`.csh-log-i[data-op="${CSS.escape ? CSS.escape(op) : op}"]`); if (row) row.outerHTML = logRow(e);
        root.querySelector("[data-sum]").innerHTML = sumHtml();
      }
      if (S.done && S.done.op === op) { const gb = root.querySelector("[data-gobox] .csh-ok"); if (gb) gb.innerHTML = `<b style="color:var(--muted)">↩️ رجّعت العملية، المخزون رجع متل ما كان</b>`; }
      drawLow();
      H.toast("↩️ رجّعت العملية");
    } catch (e) { btn.disabled = false; H.toast("✗ " + esc(e.message)); }
  }

  // ===== الكبسات =====
  function itemOf(el) { const c = el.closest(".csh-it"); if (!c) return null; const k = +c.getAttribute("data-k"); return { k, it: S.items[k], c }; }
  function setQty(k, v) {
    const it = S.items[k]; if (!it) return;
    it.qty = v == null ? null : Math.max(0, Math.min(100000, v));
    const c = root.querySelector(`.csh-it[data-k="${k}"]`); if (!c) return;
    const inp = c.querySelector("[data-qty]"); if (inp && document.activeElement !== inp) inp.value = it.qty == null ? "" : it.qty;
    const st = c.querySelector("[data-st]"); if (st) st.innerHTML = stockLine(it);
  }
  function onClick(e) {
    const t = e.target;
    const md = t.closest("[data-mode]");
    if (md) {
      const m = md.getAttribute("data-mode"); if (m === S.mode || S.busy) return;
      S.mode = m; try { sessionStorage.setItem("ko_cash_mode", m); } catch (x) {}
      root.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b === md));
      root.querySelector("[data-help]").textContent = MODES[m].help;
      if (S.items.length && !S.done) { S.items.forEach((it) => { if (m === "sell" && it.qty == null && S.items.length === 1) it.qty = 1; }); const L = root.querySelector("[data-items]"); if (L) { L.innerHTML = S.items.map(itemHtml).join(""); const gb = root.querySelector("[data-gobox]"); if (gb) gb.innerHTML = goHtml(); } }
      return;
    }
    if (t.closest("[data-gksave]")) { const v = (root.querySelector("[data-gk]").value || "").trim(); try { if (v) localStorage.setItem("ko_cash_gk", v); else localStorage.removeItem("ko_cash_gk"); } catch (y) {} root.querySelector("[data-gk]").value = ""; gkStat(); H.toast(v ? "✅ انحفظ المفتاح بجهازك" : "انشال المفتاح"); return; }
    let x;
    if (t.closest("[data-go]")) { confirmGo(t.closest("[data-go]")); return; }
    const ub = t.closest("[data-undo]"); if (ub) { undo(ub.getAttribute("data-undo"), ub); return; }
    const ad = t.closest("[data-add]"); if (ad) { addManual(ad.getAttribute("data-add")); return; }
    if (S.done && t.closest(".csh-it")) return;
    if (t.closest("[data-inc]") && (x = itemOf(t))) { setQty(x.k, (x.it.qty || 0) + 1); return; }
    if (t.closest("[data-dec]") && (x = itemOf(t))) { setQty(x.k, Math.max(S.mode === "count" ? 0 : 1, (x.it.qty || 1) - 1)); return; }
    if (t.closest("[data-zero]") && (x = itemOf(t))) { setQty(x.k, 0); return; }
    if (t.closest("[data-rm]") && (x = itemOf(t))) { x.it.h = x.c.offsetHeight; x.it.gone = true; redrawItem(x.k); return; }
    if (t.closest("[data-back]") && (x = itemOf(t))) { x.it.gone = false; redrawItem(x.k); return; }
    const pk = t.closest("[data-pick]");
    if (pk && (x = itemOf(t))) { x.it.id = pk.getAttribute("data-pick"); x.it.sure = 100; x.it.manual = 1; redrawItem(x.k); return; }
    if (t.closest("[data-find]") && (x = itemOf(t))) { S.repK = x.k; const q = root.querySelector("[data-q]"); if (q) { try { q.focus({ preventScroll: true }); } catch (y) {} } H.toast("اكتب اسم المنتج فوق واختارو"); return; }
  }
  function onChange(e) { const t = e.target; if (t.matches("[data-file]")) onFile(t); }
  function onInput(e) {
    const t = e.target;
    if (t.matches("[data-q]")) { search(t.value); if (!t.value) S.repK = -1; return; }
    if (t.matches("[data-qty]")) { const x = itemOf(t); if (!x || S.done) return; const v = t.value.trim() === "" ? null : num(t.value); setQty(x.k, v); }
  }

  window.KOCash = { page };
})();
