/* KO SPORT — مبيعات الفرعين وكاشير الباركود (صاحب المتجر 24/12/2026).
   store.js بيحمّل هالملف بس لما تنفتح #/branch (صاحب المتجر أو موظف فرع)، فما بيوصل شي منو للزباين. السيرفر (branchApi) هوي يلي بيتأكّد مين مسموحلو.
   #/branch/q و #/branch/m = الكاشير   ·   #/branch = تقارير صاحب المتجر */
(function () {
  "use strict";
  let H, app, root, S, cam = null, ac = null, zx = null, det;
  const BR = { q: "فرع قدسيا", m: "فرع المرجة" };
  const MODE = { s: { t: "بيع", go: "أكّد البيع", ok: "انسجّل البيع" }, r: { t: "مرتجع", go: "أكّد المرتجع", ok: "انسجّل المرتجع" }, i: { t: "وصل بضاعة", go: "ضيف عالمخزون", ok: "انضافت البضاعة" }, c: { t: "جرد", go: "أكّد الجرد", ok: "انسجّل الجرد" } };
  const HELP = { s: "اقرا باركود كل قطعة انباعت، وبعدين أكّد.", r: "زبون رجّع بضاعة: بتنقص من المبيعات وبترجع عالمخزون.", i: "بضاعة جديدة وصلت عالفرع: بتنزاد عالمخزون.", c: "اكتب العدد الموجود فعلاً بالفرع، والرقم القديم بيتصحّح." };
  const $ = (q, r) => (r || root).querySelector(q), $$ = (q, r) => [...(r || root).querySelectorAll(q)];
  const esc = (s) => H.esc(s), sale = (m) => m === "s" || m === "r";
  const lat = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g, ".").replace(/[٬,](?=\d{3})/g, "");
  const norm = (t) => lat(t).toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const codeOf = (s) => { const t = lat(s).trim(); return !/^[0-9A-Za-z._\/+$% -]{3,40}$/.test(t) ? "" : /^0\d{12}$/.test(t) ? t.slice(1) : t; };
  const usd = (n) => `<bdi dir="ltr">${n < 0 ? "−" : ""}$${Math.abs(Math.round(n * 100) / 100).toLocaleString("en-US")}</bdi>`;
  const syp = (n) => `<bdi>${Math.round(n).toLocaleString("en-US")} ل.س</bdi>`;
  const pcs = (n) => { const k = Math.abs(n); return k === 1 ? "قطعة" : k === 2 ? "قطعتين" : `<bdi dir="ltr">${n.toLocaleString("en-US")}</bdi> ${k >= 3 && k <= 10 ? "قطع" : "قطعة"}`; };
  const tm = (t) => { try { return new Date(t).toLocaleTimeString("ar-SY", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Damascus" }); } catch (e) { return ""; } };
  const dt = (t) => { try { return new Date(t).toLocaleDateString("ar-SY", { day: "numeric", month: "numeric", timeZone: "Asia/Damascus" }) + " " + tm(t); } catch (e) { return ""; } };
  const newOp = () => (Math.random().toString(36).slice(2, 10) + Date.now().toString(36) + "0000000000").slice(0, 18);
  const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const live = () => root && root.isConnected;

  async function api(act, body) {
    const tok = (H.acct() || {}).token || "", ab = new AbortController(), t = setTimeout(() => ab.abort(), 25000);
    let r; try { r = await fetch("/api/branch/" + act, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: JSON.stringify(body), signal: ab.signal } : { headers: { authorization: "Bearer " + tok }, cache: "no-store", signal: ab.signal }); }
    catch (e) { const x = new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"); x.net = 1; throw x; } finally { clearTimeout(t); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const x = new Error(j.error || "صار خطأ (" + r.status + ")"); x.net = r.status >= 500 || r.status === 401; throw x; }
    return j;
  }

  const CSS = `.brx{max-width:900px;margin:0 auto}.brx .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.brx .row>*{min-width:0}
.brx-tabs{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:4px 0 14px;padding-bottom:2px}.brx-tabs button,.brx-u button{flex:none;font:inherit;font-size:15px;font-weight:600;padding:9px 15px;border-radius:999px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));cursor:pointer;min-height:42px}
.brx-tabs button.on,.brx-u button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card));border-color:transparent}
.brx-note{color:var(--muted);font-size:14px;margin:0 0 12px;line-height:1.6}
.brx-box{background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));border:1px solid var(--line);border-radius:var(--radius);padding:14px;margin:0 0 12px}
.brx-box h2{font-size:18px;margin:0 0 10px}
.brx-cam{position:relative;border-radius:var(--radius);overflow:hidden;background:#111;height:230px;margin:0 0 10px}
.brx-cam video{width:100%;height:100%;object-fit:cover;display:block}
.brx-cam i{position:absolute;inset:26% 9%;border:2px solid #f4d98b;border-radius:12px;box-shadow:0 0 0 999px rgba(0,0,0,.34);pointer-events:none;transition:border-color .15s}
.brx-cam.hit i{border-color:#37d67a;border-width:4px}
.brx-cam button{position:absolute;bottom:9px;font:600 14px/1 var(--body);color:#fff;background:rgba(0,0,0,.62);border:0;border-radius:999px;padding:12px 15px;cursor:pointer}.brx-cam [data-camx]{inset-inline-start:9px}.brx-cam [data-torch]{inset-inline-end:9px}
.brx .btn{min-height:50px}.brx-wide{width:100%}
.brx input,.brx select{font:inherit;font-size:16px;width:100%;box-sizing:border-box;min-height:48px;padding:10px 13px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink))}
.brx-sug{display:grid;gap:6px;margin-top:8px}.brx-pick{display:flex;gap:10px;align-items:center;width:100%;text-align:start;font:inherit;padding:7px;border:1px solid var(--line);border-radius:12px;background:transparent;color:inherit;cursor:pointer}
.brx-pick span,.brx-li>div{flex:1;min-width:0;line-height:1.4}.brx-pick small,.brx small{color:var(--muted);display:block;font-size:13px}
.brx-im{width:52px;height:52px;object-fit:contain;border-radius:9px;background:#fff;border:1px solid var(--line);flex:none}
.brx-li{display:flex;gap:10px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}.brx-li:first-child{border-top:0;padding-top:0}
.brx-line{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px 10px;padding:12px 0;border-top:1px solid var(--line);align-items:center}.brx-line:first-child{border-top:0}
.brx-line b,.brx-li b{font-weight:700;word-break:break-word}.brx-line .q{grid-column:1/-1;display:flex;gap:8px;align-items:center}
.brx-line .q button{flex:none;width:46px;height:46px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font-size:23px;line-height:1;cursor:pointer}.brx-line .q input{width:70px;flex:none;text-align:center;padding:8px 4px}
.brx-line .pr{display:flex;align-items:center;gap:6px;flex:1;min-width:0}.brx-line .pr input{width:100%;min-width:64px;flex:1}
.brx-x{border:0;background:transparent;color:var(--muted);font-size:20px;width:42px;height:42px;cursor:pointer}
.brx-sum{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:19px;font-weight:800;border-top:1.5px solid var(--line);padding-top:12px;margin-top:4px}
.brx-u{display:flex;gap:6px}.brx-u button{padding:6px 12px;min-height:36px;font-size:14px}
.brx-ok{border-color:var(--green)}.brx .brx-bad{color:var(--red);font-weight:600}html[data-theme=dark] .brx .brx-bad{color:#ff7b82}
.brx-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.brx-two>*{min-width:0}.brx-k{font-size:27px;font-weight:800;line-height:1.25;font-family:var(--head)}.brx-kv{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid var(--line);font-size:15px}
.brx-lk{border:0;background:transparent;color:inherit;text-decoration:underline;font:inherit;font-size:14px;padding:10px 6px;cursor:pointer;flex:none}
.brx-void{opacity:.55}.brx-void b{text-decoration:line-through}
.brx-n{flex:none;min-width:50px;text-align:center;font-weight:800;font-size:17px}.brx-n small{font-weight:400}
.brx-cost input{width:112px;flex:none;text-align:center}
@media(max-width:560px){.brx-two{grid-template-columns:1fr}.brx-cam{height:210px}}`;
  const img = (u) => `<img class="brx-im" src="${esc(H.imgW(u, 160))}" alt="" loading="lazy" decoding="async">`;
  function shell(html) { stopCam(); app.innerHTML = `<div class="brx" data-brx>${html}</div>`; root = app.firstElementChild; app.onclick = app.onchange = null; }

  // ---------- الكاشير ----------
  // لائحة السيرفر ممكن تتأخر لحد دقيقة: آخر العمليات من هالموبايل منتذكّرها 10 دقايق، لحتى ما يفكّرها ما انسجّلت ويعيدها
  const recent = (b) => ls.get("ko_brl_" + b, []).filter((o) => Date.now() - o.ts < 10 * 60e3);
  const remember = (b, o) => ls.set("ko_brl_" + b, [o, ...recent(b).filter((x) => x.op !== o.op)].slice(0, 40));
  const nameOf = (k) => { const j = k.indexOf("|"), id = j < 0 ? k : k.slice(0, j), p = S.by.get(id); return { id, opt: j < 0 ? "" : k.slice(j + 1), name: p ? p[1] : id, price: p ? p[2] : 0, img: p ? p[3] : "" }; };
  const QK = "ko_brq", queue = () => ls.get(QK, []);
  const cartKey = () => "ko_brc_" + S.b;
  const keep = () => ls.set(cartKey(), { mode: S.mode, cart: S.cart, at: Date.now() });

  async function cashier(b) {
    document.title = "كاشير " + BR[b];
    shell(`<div class="loading">عم حضّر كاشير ${BR[b]}…</div>`); const me = root;
    let j; try { j = await api("state?b=" + b); } catch (e) { if (me.isConnected) fail(e, () => cashier(b)); return; }
    if (!me.isConnected) return;
    const old = ls.get("ko_brc_" + b, null), fresh = old && Date.now() - old.at < 12 * 3600e3;
    S = { b, own: j.own, rate: j.rate, off: j.now - Date.now(), items: j.items.map((x) => (x[5] = norm(x[1]), x)), by: new Map(j.items.map((x) => [x[0], x])), code: new Map(j.codes), stock: j.stock, today: [...j.today.map((o) => recent(b).find((x) => x.op === o.op && x.void) || o), ...recent(b).filter((o) => !j.today.some((x) => x.op === o.op))].sort((x, y) => y.ts - x.ts), mode: fresh ? old.mode : "s", cart: [], cur: j.rate > 0 ? "syp" : "usd" };
    if (fresh) S.cart = old.cart.filter((l) => S.by.has(nameOf(l.k).id));
    shell(`<div class="crumbs"><a href="${j.own ? "#/branch" : "#/account"}">${j.own ? "مبيعات الفرعين" : "حسابي"}</a></div><h1 class="page-title">كاشير ${BR[b]}</h1>
      <div class="brx-tabs" data-modes>${Object.keys(MODE).map((m) => `<button type="button" data-mode="${m}">${MODE[m].t}</button>`).join("")}</div><p class="brx-note" data-help></p>
      <div data-cam><button type="button" class="btn btn-dark brx-wide" data-camon>افتح الكاميرا واقرا الباركود</button></div><div data-cammsg></div>
      <form class="row" data-find style="margin:10px 0 0;flex-wrap:nowrap"><input data-q autocomplete="off" enterkeyhint="search" placeholder="أو اكتب الباركود أو اسم المنتج" aria-label="الباركود أو اسم المنتج"></form><div class="brx-sug" data-sug></div>
      <div data-msg style="margin-top:12px"></div><div class="brx-box" data-cart></div><div class="brx-box" data-today></div>`);
    root.addEventListener("click", onCash);
    $("[data-find]").addEventListener("submit", (e) => { e.preventDefault(); const q = $("[data-q]"), v = q.value.trim(); if (!v) return; const c = codeOf(v); // قارئ باركود موصول بالجهاز بيكتب الرقم وبيكبس Enter
      if (c && S.code.has(c)) { q.value = ""; sug(""); hit(c); } else if (c && /^\d{6,}$/.test(c)) { q.value = ""; sug(""); hit(c); } else { const L = find(v); if (L.length === 1) { q.value = ""; sug(""); pick(L[0][0]); } } });
    $("[data-q]").addEventListener("input", (e) => sug(e.target.value));
    root.addEventListener("change", (e) => { const l = S.cart[+(e.target.closest("[data-i]") || { dataset: { i: -1 } }).dataset.i]; if (!l) return; const v = parseFloat(lat(e.target.value));
      if (e.target.matches("[data-qty]")) { l.q = Number.isFinite(v) && v >= (S.mode === "c" ? 0 : 1) ? Math.min(100000, Math.round(v)) : l.q; }
      if (e.target.matches("[data-pr]") && Number.isFinite(v) && v >= 0) { const shown = priceVal(l.p); if (String(shown) !== String(v)) l.p = S.cur === "syp" ? v / S.rate : v; }
      cart(); });
    mode(S.mode); today(); flush();
  }
  const priceVal = (p) => (S.cur === "syp" ? Math.round(p * S.rate) : Math.round(p * 100) / 100);
  function mode(m) { S.mode = m; $$("[data-mode]").forEach((x) => x.classList.toggle("on", x.dataset.mode === m)); $("[data-help]").textContent = HELP[m]; cart(); }
  const find = (q) => { const w = norm(q).split(" ").filter(Boolean); return w.length ? S.items.filter((x) => w.every((t) => x[5].includes(t))).slice(0, 8) : []; };
  const pickRow = (x, at) => `<button type="button" class="brx-pick" ${at}="${esc(x[0])}">${img(x[3])}<span>${esc(x[1])}<small>${usd(x[2])}</small></span></button>`;
  function sug(v) { const L = String(v).trim().length > 1 && !/^[\d٠-٩]{6,}$/.test(v.trim()) ? find(v) : []; $("[data-sug]").innerHTML = L.map((x) => pickRow(x, "data-pick")).join(""); }
  function msg(html, ok) { const m = $("[data-msg]"); if (m) m.innerHTML = html ? `<div class="brx-box${ok ? " brx-ok" : ""}">${html}</div>` : ""; }

  // صنف انضاف: نفس الصنف مرتين بيزيد العدد
  function add(k) {
    const l = S.cart.find((x) => x.k === k), n = nameOf(k);
    if (l) { l.q++; S.cart.splice(S.cart.indexOf(l), 1); S.cart.unshift(l); } else S.cart.unshift({ k, q: 1, p: n.price });
    msg(""); cart(); beep(1);
  }
  function pick(id) { const x = S.by.get(id); if (!x) return; if (!x[4].length) return add(id); optSheet(x, (o) => add(id + (o ? "|" + o : ""))); }
  function optSheet(x, cb) { H.openSheet("اختار النوع", `<p style="margin:0 0 10px">${esc(x[1])}</p><div class="brx"><div class="brx-tabs" style="flex-wrap:wrap">${x[4].map((o, i) => `<button type="button" data-o="${i}">${esc(o)}</button>`).join("")}</div></div>`, (box) => { box.addEventListener("click", (e) => { const t = e.target.closest("[data-o]"); if (!t) return; H.closeSheet(); cb(x[4][+t.dataset.o]); }); }); }
  function hit(c) {
    const k = S.code.get(c); if (k && S.by.has(nameOf(k).id)) return add(k);
    beep(0); newCode(c);
  }
  function newCode(c) { // باركود أول مرة منشوفو: مين المنتج؟
    H.openSheet("باركود جديد", `<div class="brx"><p style="margin:0 0 4px">الباركود <bdi dir="ltr"><b>${esc(c)}</b></bdi> أول مرة بينقرا.</p><p class="brx-note">اختار المنتج مرة وحدة، وبعدها بينعرف لحالو بالفرعين.</p><input data-lq autocomplete="off" placeholder="اكتب اسم المنتج" aria-label="اسم المنتج"><div class="brx-sug" data-ls></div><p class="brx-bad" data-le></p></div>`, (box) => {
      const q = box.querySelector("[data-lq]"), ls2 = box.querySelector("[data-ls]"), er = box.querySelector("[data-le]"); let busy = false;
      q.addEventListener("input", () => { const L = find(q.value); ls2.innerHTML = L.length ? L.map((x) => pickRow(x, "data-lp")).join("") : q.value.trim() ? `<p class="brx-note">ما في منتج بهالاسم بالمتجر. جرّب كلمة تانية، أو ضيف المنتج من لوحة التحكم.</p>` : ""; });
      const save = async (id, opt) => { if (busy) return; busy = true; er.textContent = "عم احفظ…"; try { const j = await api("link", { code: c, id, opt }); S.code.set(j.code, j.k); H.closeSheet(); add(j.k); } catch (e) { busy = false; if (box.isConnected) er.textContent = e.message; else H.toast(esc(e.message)); } };
      box.addEventListener("click", (e) => { const t = e.target.closest("[data-lp]"); if (!t) return; const x = S.by.get(t.dataset.lp); if (!x[4].length) return save(x[0], ""); ls2.innerHTML = `<p style="margin:4px 0">${esc(x[1])}: أي نوع؟</p><div class="brx-tabs" style="flex-wrap:wrap">${x[4].map((o, i) => `<button type="button" data-lo="${i}">${esc(o)}</button>`).join("")}</div>`; ls2.onclick = (ev) => { const o = ev.target.closest("[data-lo]"); if (o) { ev.stopPropagation(); save(x[0], x[4][+o.dataset.lo]); } }; });
    });
  }
  function cart() {
    keep(); const box = $("[data-cart]"), m = S.mode, L = S.cart, sl = sale(m); if (!box) return;
    if (!L.length) { box.innerHTML = `<h2>${MODE[m].t}</h2><p class="brx-note" style="margin:0">لسا ما في أصناف.</p>`; return; }
    const tot = L.reduce((a, l) => a + l.p * l.q, 0), cnt = L.reduce((a, l) => a + l.q, 0);
    box.innerHTML = `<div class="row" style="justify-content:space-between"><h2 style="margin:0">${MODE[m].t}: ${pcs(cnt)}</h2>${sl && S.rate > 0 ? `<div class="brx-u"><button type="button" data-cur="syp" class="${S.cur === "syp" ? "on" : ""}">ل.س</button><button type="button" data-cur="usd" class="${S.cur === "usd" ? "on" : ""}">$</button></div>` : ""}</div>
      <div>${L.map((l, i) => { const n = nameOf(l.k), st = S.stock[l.k]; return `<div class="brx-line" data-i="${i}">${img(n.img)}<div><b>${esc(n.name)}</b>${n.opt ? `<small>${esc(n.opt)}</small>` : ""}<small>${st == null ? "المخزون مو مجرود" : st < 0 ? "المخزون بالناقص، بدو جرد" : `بالمخزون ${pcs(st)}`}</small></div><button type="button" class="brx-x" data-del aria-label="شيل الصنف">✕</button>
        <div class="q"><button type="button" data-d="1" aria-label="زيد">+</button><input data-qty inputmode="numeric" value="${l.q}" aria-label="العدد"><button type="button" data-d="-1" aria-label="نقّص">−</button>${sl ? `<label class="pr"><input data-pr inputmode="decimal" value="${priceVal(l.p)}" aria-label="سعر القطعة"><span>${S.cur === "syp" ? "ل.س" : "$"}</span></label>` : ""}</div></div>`; }).join("")}</div>
      ${sl ? `<div class="brx-sum"><span>المجموع</span><span>${S.cur === "syp" ? syp(tot * S.rate) : usd(tot)}<small style="text-align:end">${S.cur === "syp" ? usd(tot) : S.rate > 0 ? syp(tot * S.rate) : ""}</small></span></div>` : ""}
      <button type="button" class="btn btn-red brx-wide" data-go style="margin-top:12px">${MODE[m].go}</button><button type="button" class="brx-lk" data-clear>فضّي القائمة</button>`;
  }
  function go() {
    if (!S.cart.length) return; // القائمة بتفضى فوراً، فكبستين ورا بعض ما بيسجّلو مرتين
    const m = S.mode, ts = Math.max(Date.now() + S.off, (S.ts || 0) + 1); S.ts = ts;
    const items = S.cart.map((l) => { const n = nameOf(l.k); return { id: n.id, opt: n.opt, q: l.q, ...(sale(m) ? { p: Math.round(l.p * 1e4) / 1e4, sp: n.price } : {}) }; });
    const job = { b: S.b, mode: m, op: newOp(), ts, items }; ls.set(QK, [...queue(), job]); // بتنحفظ بالموبايل أول شي، وبعدين بتنبعت: ما بتضيع إذا قطع النت
    for (const l of S.cart) { const h = S.stock[l.k]; if (m === "c") S.stock[l.k] = l.q; else if (m === "i") S.stock[l.k] = (h || 0) + l.q; else if (h != null) S.stock[l.k] = h + (m === "r" ? l.q : -l.q); }
    const tot = S.cart.reduce((a, l) => a + l.p * l.q, 0), cnt = S.cart.reduce((a, l) => a + l.q, 0);
    S.cart = []; mode(m === "s" ? "s" : m); msg(`<b>${MODE[m].ok}: ${pcs(cnt)}</b>${sale(m) ? ` · ${S.rate > 0 ? syp(tot * S.rate) + " (" + usd(tot) + ")" : usd(tot)}` : ""}<small data-sent>عم ابعتها…</small>`, 1);
    const mm = $("[data-msg]"); if (mm) mm.scrollIntoView({ block: "nearest" }); today(); flush();
  }
  // الطابور: نفس العملية بنفس الرقم والوقت، فلو انبعتت مرتين بتنكتب فوق حالها (ما بتنحسب مرتين)
  let flushing = false;
  async function flush() {
    if (flushing) return; flushing = true; let net = false;
    try { for (const job of queue()) { if (job.err) continue; try {
      const j = await api("op", job); remember(job.b, j.rec); ls.set(QK, queue().filter((x) => x.op !== job.op)); if (S && S.b === job.b && S.today) { S.today = [j.rec, ...S.today.filter((x) => x.op !== job.op)]; }
    } catch (e) { if (e.net) { net = true; break; } ls.set(QK, queue().map((x) => (x.op === job.op ? { ...x, err: e.message } : x))); } } } finally { flushing = false; }
    if (!live()) return; const s = $("[data-sent]"), L = queue(); if (s) s.textContent = L.some((x) => x.err) ? "" : net ? "النت مقطوع. محفوظة بالموبايل وبتنبعت لحالها، لا تسجّلها مرة تانية." : "وصلت ✓"; today();
  }
  setInterval(() => { if (H && queue().some((x) => !x.err)) flush(); }, 20000); addEventListener("online", () => H && flush());
  const opLine = (o) => { const n = o.i.reduce((a, x) => a + x[1], 0), v = o.i.reduce((a, x) => a + (x[2] || 0) * x[1], 0); return `<b>${MODE[o.m].t}: ${pcs(n)}${sale(o.m) ? " · " + (o.r > 0 ? syp(v * o.r) : usd(v)) : ""}</b><small>${o.i.map((x) => { const q = nameOf(x[0]); return esc(q.name + (q.opt ? " (" + q.opt + ")" : "")) + (x[1] !== 1 ? " ×" + x[1] : ""); }).join("، ")}</small>`; };
  function today() {
    const box = $("[data-today]"); if (!box || !S || !S.today) return;
    const W = queue().filter((x) => x.b === S.b).reverse();
    box.innerHTML = `<h2>${S.own ? "حركة اليوم" : "يلي سجّلتو اليوم"}</h2>` + (W.map((j) => `<div class="brx-li"><div>${opLine({ m: j.mode, r: S.rate, i: j.items.map((x) => [x.id + (x.opt ? "|" + x.opt : ""), x.q, x.p]) })}<small class="${j.err ? "brx-bad" : ""}">${j.err ? "ما انقبلت: " + esc(j.err) : "ناطرة النت"}</small></div>${j.err ? `<button type="button" class="brx-lk" data-qx="${esc(j.op)}">شيلها</button>` : ""}</div>`).join("") + S.today.map((o) => `<div class="brx-li${o.void ? " brx-void" : ""}"><div>${opLine(o)}<small>${tm(o.ts)}${S.own ? " · " + esc(o.n) : ""}${o.void ? " · ملغية" : ""}</small></div>${o.void ? "" : `<button type="button" class="brx-lk" data-void="${esc(o.op)}">إلغاء</button>`}</div>`).join("") || `<p class="brx-note" style="margin:0">لسا ما في شي اليوم.</p>`);
  }
  async function onCash(e) {
    const t = e.target, at = (q) => t.closest(q); let x;
    if ((x = at("[data-mode]"))) { msg(""); return mode(x.dataset.mode); }
    if (at("[data-camon]")) return startCam();
    if (at("[data-camx]")) return stopCam(true);
    if (at("[data-torch]")) { if (cam) { cam.torch = !cam.torch; cam.tr.applyConstraints({ advanced: [{ torch: cam.torch }] }).catch(() => {}); } return; }
    if (at("[data-web]")) { location.href = "https://" + (location.hostname === "ko-sport.online" ? "ko-sport.pages.dev" : "ko-sport.online") + "/ar/branch/" + S.b; return; }
    if ((x = at("[data-pick]"))) { $("[data-q]").value = ""; sug(""); return pick(x.dataset.pick); }
    if ((x = at("[data-cur]"))) { S.cur = x.dataset.cur; return cart(); }
    if (at("[data-go]")) return go();
    if (at("[data-clear]")) { S.cart = []; return cart(); }
    if ((x = at("[data-qx]"))) { ls.set(QK, queue().filter((q) => q.op !== x.dataset.qx)); return today(); }
    if ((x = at("[data-void]"))) { if (!x.dataset.sure) { x.dataset.sure = "1"; x.textContent = "أكيد؟ ألغيها"; setTimeout(() => { if (x.isConnected && !x.disabled) { delete x.dataset.sure; x.textContent = "إلغاء"; } }, 4000); return; }
      const o = S.today.find((q) => q.op === x.dataset.void); x.disabled = true; x.textContent = "…"; try { await api("void", { b: S.b, op: o.op, ts: o.ts }); o.void = 1; remember(S.b, o); H.toast("انلغت العملية"); for (const [k, q] of o.i) if (S.stock[k] != null) { if (o.m === "s") S.stock[k] += q; else if (o.m !== "c") S.stock[k] -= q; } } catch (er) { H.toast(esc(er.message)); } if (live()) { today(); cart(); } return; }
    const li = at("[data-i]"); if (li) { const i = +li.dataset.i, l = S.cart[i]; if (!l) return; if (at("[data-del]")) { S.cart.splice(i, 1); return cart(); } if ((x = at("[data-d]"))) { l.q = Math.max(S.mode === "c" ? 0 : 1, l.q + +x.dataset.d); return cart(); } }
  }

  // ---------- الكاميرا ----------
  function beep(ok) { try { if (navigator.vibrate) navigator.vibrate(ok ? 60 : [60, 60, 60]); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = ok ? 1350 : 420; g.gain.value = 0.12; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.11); } catch (e) {} const c = $("[data-cam] .brx-cam"); if (c && ok) { c.classList.add("hit"); setTimeout(() => c.classList.remove("hit"), 350); } }
  const loadZx = () => (window.KOZxing ? Promise.resolve() : (zx = zx || new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/assets/zxing.js?v=1"; s.onload = ok; s.onerror = () => { zx = null; no(new Error("ما نزل قارئ الباركود، جرّب كمان مرة")); }; document.head.appendChild(s); })));
  async function detector() { // أندرويد كروم فيه قارئ جاهز؛ الآيفون وغيرو على zxing.js
    if (det !== undefined) return det; det = null;
    try { if ("BarcodeDetector" in window) { const f = await window.BarcodeDetector.getSupportedFormats(), w = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"].filter((x) => f.includes(x)); if (w.includes("ean_13")) det = new window.BarcodeDetector({ formats: w }); } } catch (e) {}
    return det;
  }
  let cv = null;
  function grab(src, w, h, sx, sy, sw, sh, rot) { cv = cv || document.createElement("canvas"); cv.width = rot ? h : w; cv.height = rot ? w : h; const c = cv.getContext("2d", { willReadFrequently: true }); if (rot) { c.translate(h, 0); c.rotate(Math.PI / 2); } c.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); c.setTransform(1, 0, 0, 1, 0, 0); return c.getImageData(0, 0, cv.width, cv.height); }
  async function startCam() {
    const box = $("[data-cam]"), note = $("[data-cammsg]"); note.innerHTML = ""; if (cam) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
    const btn = $("[data-camon]"); if (btn) { btn.disabled = true; btn.textContent = "عم افتح الكاميرا…"; }
    let st = null;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("none");
      const p = navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      let late = false; p.then((s) => { if (late) s.getTracks().forEach((t) => t.stop()); }).catch(() => {});
      st = await (H.IN_APP ? Promise.race([p, new Promise((_, no) => setTimeout(() => { late = true; no(new Error("app")); }, 9000))]) : p);
      if (!(await detector())) await loadZx();
    } catch (e) { if (st) st.getTracks().forEach((t) => t.stop()); if (live()) noCam(e); return; }
    if (!live() || !box.isConnected) { st.getTracks().forEach((t) => t.stop()); return; }
    box.innerHTML = `<div class="brx-cam"><video playsinline muted autoplay></video><i></i><button type="button" data-camx>سكّر الكاميرا</button></div>`;
    const v = box.querySelector("video"), tr = st.getVideoTracks()[0]; v.srcObject = st; v.play().catch(() => {});
    const me = (cam = { st, tr, v, torch: false, seen: {}, c: "", at: 0 });
    try { if ((tr.getCapabilities() || {}).torch) box.firstChild.insertAdjacentHTML("beforeend", `<button type="button" data-torch>الفلاش</button>`); } catch (e) {}
    const loop = async () => {
      if (cam !== me) return; if (!v.isConnected) return stopCam();
      if (v.videoWidth && !document.querySelector("[data-sheet]") && !document.hidden) {
        let c = ""; try {
          if (det) { const R = (await det.detect(v)).filter((r) => { const y = (r.boundingBox.y + r.boundingBox.height / 2) / v.videoHeight, x = (r.boundingBox.x + r.boundingBox.width / 2) / v.videoWidth; return y > 0.2 && y < 0.8 && x > 0.1 && x < 0.9; }); c = R.length ? R[0].rawValue : ""; }
          else { const W = v.videoWidth, Hh = v.videoHeight, sw = W * 0.9, sh = Hh * 0.42, w = Math.min(960, Math.round(sw)), h = Math.round((sh * w) / sw); c = window.KOZxing.read(grab(v, w, h, (W - sw) / 2, (Hh - sh) / 2, sw, sh)); }
        } catch (e) {}
        if (cam === me && (c = codeOf(c))) seen(me, c);
      }
      setTimeout(loop, det ? 90 : 110);
    };
    loop();
  }
  // لازم قرايتين متل بعض ورا بعض، ونفس الباركود ما بينعدّ مرة تانية إلا إذا طلع من قدّام الكاميرا ثانية ونص
  function seen(me, c) { const n = Date.now(), last = me.seen[c] || 0; if (last && n - last < 1500) { me.seen[c] = n; return; } if (me.c === c && n - me.at < 1200) { me.seen[c] = n; me.c = ""; hit(c); } else { me.c = c; me.at = n; } }
  function noCam(e) {
    const box = $("[data-cam]"), den = e && /NotAllowed|Security/.test(e.name || ""); stopCam(true);
    $("[data-cammsg]").innerHTML = `<div class="brx-box" style="margin-top:10px"><p style="margin:0 0 10px">${H.IN_APP ? "الكاميرا المباشرة ما بتفتح جوّا التطبيق. افتح الكاشير بالمتصفح، أو صوّر الباركود صورة:" : den ? "الكاميرا ممنوعة على الموقع. اسمحلها من إعدادات المتصفح، أو صوّر الباركود صورة:" : "ما قدرت افتح الكاميرا. فيك تصوّر الباركود صورة:"}</p><div class="row">${H.IN_APP ? `<button type="button" class="btn btn-dark" data-web>افتح بالمتصفح</button>` : ""}<label class="btn btn-ghost">صوّر الباركود<input type="file" accept="image/*" capture="environment" data-shot hidden></label></div><p class="brx-bad" data-shoterr style="margin:8px 0 0"></p></div>`;
    $("[data-shot]").addEventListener("change", (ev) => { ev.stopPropagation(); const f = ev.target.files[0]; ev.target.value = ""; if (f) shot(f); });
  }
  async function shot(f) {
    const er = $("[data-shoterr]"), u = URL.createObjectURL(f); er.textContent = "عم اقرا الباركود…"; let c = "";
    try { const im = new Image(); im.src = u; await im.decode(); if (await detector()) { const R = await det.detect(im).catch(() => []); if (R.length) c = R[0].rawValue; }
      if (!c) { await loadZx(); for (const rot of [0, 1]) for (const mx of [1000, 1600, 600]) { if (c) break; const k = Math.min(1, mx / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k); c = window.KOZxing.read(grab(im, w, h, 0, 0, im.naturalWidth, im.naturalHeight, rot)); } } } catch (e) {} finally { URL.revokeObjectURL(u); }
    if (!live()) return; c = codeOf(c); er.textContent = c ? "" : "ما قدرت اقراه. قرّب عالباركود وخلّي الإضاءة منيحة، أو اكتب الرقم."; if (c) hit(c);
  }
  function stopCam(btn) { if (cam) { try { cam.st.getTracks().forEach((t) => t.stop()); } catch (e) {} cam = null; } const box = btn && live() && $("[data-cam]"); if (box) box.innerHTML = `<button type="button" class="btn btn-dark brx-wide" data-camon>افتح الكاميرا واقرا الباركود</button>`; }
  document.addEventListener("visibilitychange", () => { if (document.hidden && cam) stopCam(true); });
  function fail(e, again) { shell(`<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-again>جرّب كمان مرة</button></div>`); $("[data-again]").onclick = again; }

  // ---------- صاحب المتجر ----------
  const PER = { d: "اليوم", y: "أمس", w: "آخر 7 أيام", m: "هالشهر", p: "الشهر الماضي" }, TABS = { sales: "المبيعات", stock: "المخزون", cost: "الكلفة", staff: "الموظفين", codes: "الباركودات" };
  const day = (n) => new Date(Date.now() + 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const range = (p) => { const t = day(0); if (p === "y") return [day(-1), day(-1)]; if (p === "w") return [day(-6), t]; if (p === "m") return [t.slice(0, 6) + "01", t]; if (p === "p") { const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, 0)).toISOString().slice(0, 10).replace(/-/g, ""); return [d.slice(0, 6) + "01", d]; } return [t, t]; };
  let O = null;
  function owner(tab) {
    document.title = "مبيعات الفرعين"; S = null; O = O || { per: "d", b: "q" }; O.tab = tab || O.tab || "sales";
    shell(`<div class="crumbs"><a href="#/account">حسابي</a></div><h1 class="page-title">مبيعات الفرعين</h1>
      <div class="row" style="margin-bottom:14px">${Object.keys(BR).map((b) => `<a class="btn btn-dark" style="flex:1" href="#/branch/${b}">كاشير ${BR[b].slice(4)}</a>`).join("")}</div>
      <div class="brx-tabs">${Object.keys(TABS).map((t) => `<button type="button" data-tab="${t}" class="${t === O.tab ? "on" : ""}">${TABS[t]}</button>`).join("")}</div><div data-body><div class="loading">جاري التحميل…</div></div>`);
    root.addEventListener("click", onOwn); root.addEventListener("input", (e) => { if (e.target.matches("[data-f]")) { O.f = e.target.value; O.lim = 60; list(); } const c = e.target.closest("[data-cost]"); if (c) { O.ch[c.dataset.cost] = c.value; const s = $("[data-savecost]"); s.disabled = false; s.textContent = `احفظ (${Object.keys(O.ch).length})`; } });
    if (O.tab === "sales") sales(); else setup();
  }
  async function sales() {
    const me = root, box = $("[data-body]"), [f, t] = range(O.per), per = `<div class="brx-tabs">${Object.keys(PER).map((p) => `<button type="button" data-per="${p}" class="${p === O.per ? "on" : ""}">${PER[p]}</button>`).join("")}</div>`, tk = (O.tk = {});
    box.innerHTML = per + '<div class="loading">جاري التحميل…</div>';
    let j; try { j = await api(`report?from=${f}&to=${t}`); } catch (e) { if (me.isConnected && O.tk === tk) box.innerHTML = per + `<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-per="${O.per}">جرّب كمان مرة</button></div>`; return; }
    if (!me.isConnected || O.tk !== tk || O.tab !== "sales") return; O.rep = j;
    const card = (R, h) => `<div class="brx-box"><h2>${h}</h2><div class="brx-k">${usd(R.usd)}</div>${R.syp ? `<small style="font-size:15px">${syp(R.syp)}</small>` : ""}<div class="brx-kv" style="margin-top:10px"><span>القطع المباعة</span><b>${pcs(R.n)}</b></div><div class="brx-kv"><span>عدد البيعات</span><b>${R.sales}</b></div>${R.back ? `<div class="brx-kv"><span>مرتجع</span><b>${pcs(R.back)}</b></div>` : ""}<div class="brx-kv"><span>الربح</span><b>${usd(R.profit)}</b></div>${R.noCost ? `<small class="brx-bad">${pcs(R.noCost)} بلا كلفة، مو محسوبة بالربح</small>` : ""}</div>`;
    const A = Object.values(j.b), sum = { n: 0, usd: 0, syp: 0, profit: 0, noCost: 0, sales: 0, back: 0 }; for (const R of A) for (const k in sum) sum[k] += R[k];
    box.innerHTML = per + card(sum, "الفرعين سوا") + `<div class="brx-two">${Object.keys(j.b).map((b) => card(j.b[b], BR[b])).join("")}</div><div class="brx-tabs" style="margin-top:6px">${Object.keys(BR).map((b) => `<button type="button" data-br="${b}">${BR[b]}</button>`).join("")}</div><div data-det></div>`; det1();
  }
  function det1() {
    $$("[data-br]").forEach((x) => x.classList.toggle("on", x.dataset.br === O.b)); const R = O.rep.b[O.b];
    $("[data-det]").innerHTML = `<div class="brx-box"><h2>شو انباع</h2>${R.items.length ? R.items.map((x) => `<div class="brx-li">${img(x.img)}<div><b>${esc(x.name)}</b>${x.opt ? `<small>${esc(x.opt)}</small>` : ""}<small>${usd(x.usd)}</small></div><span class="brx-n"><bdi dir="ltr">${x.q}</bdi></span></div>`).join("") : `<p class="brx-note" style="margin:0">ما في مبيعات بهالمدة.</p>`}</div>
      <div class="brx-box"><h2>كل الحركة</h2>${R.log.length ? R.log.map((o) => { const v = o.i.reduce((a, x) => a + (x.p || 0) * x.q, 0), n = o.i.reduce((a, x) => a + x.q, 0), old = Date.now() - o.ts > 48 * 3600e3; return `<div class="brx-li${o.void ? " brx-void" : ""}"><div><b>${MODE[o.m].t}: ${pcs(n)}${sale(o.m) ? " · " + usd(v) : ""}</b><small>${o.i.map((x) => esc(x.name + (x.opt ? " (" + x.opt + ")" : "")) + (x.q !== 1 ? " ×" + x.q : "") + (x.sp != null ? ` <span class="brx-bad">السعر ${usd(x.p)} بدل ${usd(x.sp)}</span>` : "")).join("، ")}</small><small>${dt(o.ts)} · ${esc(o.n)}${o.void ? " · ملغية" : ""}</small></div>${o.void || old ? "" : `<button type="button" class="brx-lk" data-ov="${esc(o.op)}">إلغاء</button>`}</div>`; }).join("") : `<p class="brx-note" style="margin:0">ما في حركة بهالمدة.</p>`}</div>`;
  }
  async function setup() {
    const me = root, box = $("[data-body]"); O.f = ""; O.lim = 60; O.ch = {};
    let j; try { j = await api("setup"); } catch (e) { if (me.isConnected) box.innerHTML = `<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-tab="${O.tab}">جرّب كمان مرة</button></div>`; return; }
    if (!me.isConnected) return; j.items.forEach((x) => (x[5] = norm(x[1]))); O.d = j; S = { by: new Map(j.items.map((x) => [x[0], x])) };
    const srch = (p) => `<input data-f autocomplete="off" placeholder="${p}" aria-label="${p}" style="margin-bottom:12px">`;
    if (O.tab === "staff") {
      const L = Object.entries(j.staff);
      box.innerHTML = `<form class="brx-box" data-sf><h2>ضيف موظف</h2><p class="brx-note">لازم يكون مسجّل بالموقع بهالرقم. رح يطلعلو «كاشير الفرع» بقسم حسابي، وما بيشوف المجاميع ولا الربح.</p><input name="ph" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx" aria-label="رقم الموظف"><div class="row" style="margin:10px 0"><select name="b" aria-label="الفرع">${Object.keys(BR).map((b) => `<option value="${b}">${BR[b]}</option>`).join("")}</select></div><button class="btn btn-red brx-wide">ضيف الموظف</button><p class="brx-bad" data-se style="margin:8px 0 0"></p></form><div class="brx-box"><h2>الموظفين</h2>${L.length ? L.map(([p, s]) => `<div class="brx-li"><div><b>${esc(s.n || p)}</b><small>${BR[s.b]} · <bdi dir="ltr">${esc(p)}</bdi></small></div><button type="button" class="brx-lk" data-sx="${esc(p)}">شيلو</button></div>`).join("") : `<p class="brx-note" style="margin:0">لسا ما في موظفين.</p>`}</div>`;
      $("[data-sf]").addEventListener("submit", async (e) => { e.preventDefault(); const f = e.target, er = $("[data-se]"), bt = f.querySelector("button"); bt.disabled = true; try { await api("staff", { phone: lat(f.ph.value), b: f.b.value }); H.toast("انضاف الموظف"); if (live()) setup(); } catch (x) { er.textContent = x.message; bt.disabled = false; } });
      return;
    }
    box.innerHTML = O.tab === "stock" ? `<p class="brx-note">بيطلع هون كل صنف انجرد أو وصل عالفرع. طلبات الموقع ما بتنقص من هالمخزون.</p>${srch("دوّر على منتج")}<div class="brx-box" data-list></div>`
      : O.tab === "cost" ? `<p class="brx-note">اكتب كم كلّفك كل منتج بالدولار، لحتى ينحسب الربح. إنت بس بتشوفها.</p>${srch("دوّر على منتج")}<div class="brx-box brx-cost" data-list></div><button type="button" class="btn btn-red brx-wide" data-savecost disabled style="position:sticky;bottom:calc(var(--bn-h,64px) + 14px + env(safe-area-inset-bottom))">احفظ</button>`
      : `<p class="brx-note">الباركودات المربوطة بالمنتجات. إذا في وحدة غلط، فكّها وبينسأل عنها مرة تانية.</p>${srch("دوّر على منتج أو رقم")}<div class="brx-box" data-list></div>`;
    list();
  }
  function list() {
    const box = $("[data-list]"), j = O.d; if (!box) return; const w = norm(O.f).split(" ").filter(Boolean), ok = (t) => w.every((q) => t.includes(q)); let L, h;
    if (O.tab === "stock") { L = [...new Set([...Object.keys(j.stock.q), ...Object.keys(j.stock.m)])].map((k) => ({ k, n: nameOf(k), a: j.stock.q[k], b: j.stock.m[k] })).filter((x) => ok(norm(x.n.name + " " + x.n.opt))).sort((x, y) => Math.min(x.a ?? 1e9, x.b ?? 1e9) - Math.min(y.a ?? 1e9, y.b ?? 1e9)); const c = (v, t) => `<span class="brx-n${v != null && v <= 0 ? " brx-bad" : ""}"><bdi dir="ltr">${v == null ? "—" : v}</bdi><small>${t}</small></span>`; h = (x) => `<div class="brx-li">${img(x.n.img)}<div><b>${esc(x.n.name)}</b>${x.n.opt ? `<small>${esc(x.n.opt)}</small>` : ""}</div>${c(x.a, "قدسيا")}${c(x.b, "المرجة")}</div>`; }
    else if (O.tab === "cost") { L = j.items.filter((x) => ok(x[5])).sort((x, y) => (j.cost[x[0]] != null) - (j.cost[y[0]] != null)); h = (x) => { const v = O.ch[x[0]] != null ? O.ch[x[0]] : j.cost[x[0]] != null ? j.cost[x[0]] : ""; return `<div class="brx-li">${img(x[3])}<div><b>${esc(x[1])}</b><small>سعر الموقع ${usd(x[2])}</small></div><input data-cost="${esc(x[0])}" inputmode="decimal" dir="ltr" placeholder="$" value="${esc(v)}" aria-label="كلفة ${esc(x[1])}"></div>`; }; }
    else { L = j.codes.map(([c, k]) => ({ c, n: nameOf(k) })).filter((x) => ok(norm(x.n.name + " " + x.n.opt + " " + x.c))); h = (x) => `<div class="brx-li">${img(x.n.img)}<div><b>${esc(x.n.name)}</b>${x.n.opt ? `<small>${esc(x.n.opt)}</small>` : ""}<small><bdi dir="ltr">${esc(x.c)}</bdi></small></div><button type="button" class="brx-lk" data-un="${esc(x.c)}">فكّ</button></div>`; }
    box.innerHTML = L.length ? L.slice(0, O.lim).map(h).join("") + (L.length > O.lim ? `<button type="button" class="btn btn-ghost brx-wide" data-more>شوف كمان (${L.length - O.lim})</button>` : "") : `<p class="brx-note" style="margin:0">${w.length ? "ما في نتايج." : O.tab === "stock" ? "لسا ما انجرد شي. افتح الكاشير واختار «جرد»." : "لسا ما في باركودات. بتنضاف لحالها أول ما ينقرا باركود بالكاشير."}</p>`;
  }
  async function onOwn(e) {
    const at = (q) => e.target.closest(q); let x;
    if ((x = at("[data-tab]"))) return owner(x.dataset.tab);
    if ((x = at("[data-per]"))) { O.per = x.dataset.per; return sales(); }
    if ((x = at("[data-br]"))) { O.b = x.dataset.br; return det1(); }
    if (at("[data-more]")) { O.lim += 120; return list(); }
    const sure = (t) => { if (x.dataset.sure) return true; const o = x.textContent; x.dataset.sure = "1"; x.textContent = t; setTimeout(() => { if (x.isConnected && !x.disabled) { delete x.dataset.sure; x.textContent = o; } }, 4000); return false; };
    const run = async (f) => { x.disabled = true; try { await f(); } catch (er) { x.disabled = false; H.toast(esc(er.message)); } };
    if ((x = at("[data-ov]")) && sure("أكيد؟")) { const o = O.rep.b[O.b].log.find((q) => q.op === x.dataset.ov), b = O.b; return run(async () => { await api("void", { b, op: o.op, ts: o.ts }); H.toast("انلغت العملية. الأرقام بتتحدّث خلال دقيقة."); o.void = 1; if (live()) det1(); }); }
    if ((x = at("[data-sx]")) && sure("أكيد؟")) return run(async () => { await api("staff", { phone: x.dataset.sx, off: 1 }); H.toast("انشال الموظف"); if (live()) setup(); });
    if ((x = at("[data-un]")) && sure("أكيد؟")) return run(async () => { await api("unlink", { code: x.dataset.un }); O.d.codes = O.d.codes.filter((c) => c[0] !== x.dataset.un); if (live()) list(); });
    if ((x = at("[data-savecost]"))) { const set = {}; for (const [k, v] of Object.entries(O.ch)) { const n = lat(v).trim(); if (n && !(parseFloat(n) >= 0)) return H.toast("في كلفة مو رقم، صلّحها"); set[k] = n === "" ? "" : parseFloat(n); } return run(async () => { const j = await api("cost", { set }); O.d.cost = j.cost; O.ch = {}; H.toast("انحفظت الكلفة ✓"); if (live()) { x.textContent = "احفظ"; list(); } }); }
  }

  window.KOBranch = { open(host, el, b) { H = host; app = el; if (!document.getElementById("brx-css")) { const s = document.createElement("style"); s.id = "brx-css"; s.textContent = CSS; document.head.appendChild(s); } if (BR[b]) cashier(b); else owner(); } };
})();
