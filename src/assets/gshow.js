/* KO SPORT — عرض قسم من الجملة للزباين (صاحب المتجر 27/12/2026: زيد عليه مربح واعرضو للزباين لما قلك).
   store.js بيحمّل هالملف بس لما صاحب المتجر يفتح #/goods/show/<قسم>/<جوّاني>. السيرفر (goodsShow) هوي يلي بيتأكّد مين فاتح، وكلشي مسودّة لحتى يكبس «اعرضهن».
   ممنوع تنكتب أسماء الأقسام أو المنتجات هون: هالملف بيقدر يفتحو أي حدا، والريبو عام. */
(function () {
  "use strict";
  let H, app, root = null, S = null, by = new Map(), tab = "ok", Q = {}, qT = 0, busy = 0, ask = 0, note = "";
  const $ = (q) => root.querySelector(q), $$ = (q) => Array.from(root.querySelectorAll(q)), esc = (s) => H.esc(s), live = () => !!(root && root.isConnected);
  const lat = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, "."), num = (v) => { const n = Math.round(parseFloat(lat(v)) * 100) / 100; return n > 0 && n < 100000 ? n : null; };
  const usd = (v) => `<bdi dir="ltr">$${(+(+v).toFixed(2)).toLocaleString("en-US")}</bdi>`, r2 = (v) => Math.round(v * 100 + 1e-7) / 100;
  const cnt = (n, w) => (n === 1 ? w[0] : n === 2 ? w[1] : `<bdi>${n}</bdi> ${n >= 3 && n <= 10 ? w[2] : w[3]}`), PR = ["منتج واحد", "منتجين", "منتجات", "منتج"];
  const norm = (t) => String(t || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const LIRA = 100, NEWC = "+", TABS = { ok: "جاهزين", lira: "سعرهن بالليرة", np: "بلا سعر", on: "عند الزباين", wait: "لسا عم يتجهّزو" };

  const CSS = `.gsw{max-width:820px;margin:0 auto;padding-bottom:20px}.gsw h1{font-size:25px;line-height:1.3;margin:0 0 6px}.gsw p{line-height:1.6}.gsw-note{margin:0 0 14px;color:var(--muted);font-size:15px}
.gsw input[type=text],.gsw select{font:inherit;font-size:16px;box-sizing:border-box;min-height:46px;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink))}.gsw input::placeholder{color:var(--muted)}
.gsw-set{display:grid;gap:10px;padding:14px;border-radius:18px;box-shadow:0 0 0 1px var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));margin:0 0 16px}.gsw-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;font-size:15px;font-weight:600}.gsw-row input{width:76px;text-align:center}.gsw-ex{margin:0;font-size:14.5px;color:var(--muted)}
.gsw-seg{display:flex;border:1.5px solid var(--line);border-radius:12px;overflow:hidden}.gsw-seg button{border:0;background:transparent;color:inherit;font:inherit;font-size:15px;font-weight:600;min-height:45px;padding:0 14px;cursor:pointer}.gsw-seg button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card))}
.gsw-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.gsw-tabs button{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 15px;border-radius:999px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));font:inherit;font-size:15px;font-weight:600;cursor:pointer}.gsw-tabs button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card));border-color:transparent}.gsw-tabs i{font-style:normal;font-weight:800}
.gsw-g{margin:0 0 18px}.gsw-gh{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;margin:0 0 8px}.gsw-gh h2{margin:0;font-size:18px;line-height:1.4}.gsw-gh h2 small{font-size:14px;font-weight:600;color:var(--muted);margin-inline-start:7px}.gsw-lk{border:0;background:transparent;color:inherit;font:inherit;font-size:14.5px;font-weight:600;text-decoration:underline;text-underline-offset:4px;min-height:44px;padding:4px 2px;cursor:pointer}
.gsw-bulk{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px;font-size:14.5px}.gsw-bulk input{width:110px}.gsw-l{display:grid;gap:8px}
.gsw-r{display:grid;grid-template-columns:auto 78px minmax(0,1fr);gap:11px;align-items:start;padding:10px;border-radius:16px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));box-shadow:0 0 0 1px var(--line)}.gsw-r.nock{grid-template-columns:78px minmax(0,1fr)}.gsw-r.off{opacity:.55}.gsw-ck{display:grid;place-items:center;width:44px;height:78px;margin:0 -8px 0 -7px;cursor:pointer}.gsw-ck input{width:24px;height:24px;accent-color:var(--green);cursor:pointer}
.gsw-im{position:relative;display:block;width:78px;height:78px;padding:0;border:0;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px var(--line) inset;cursor:zoom-in}.gsw-im img{width:100%;height:100%;object-fit:contain;display:block}
.gsw-b{min-width:0;display:grid;gap:5px}.gsw-n{display:flex;align-items:flex-start;gap:8px;justify-content:space-between;font-size:15px;font-weight:600;line-height:1.45}.gsw-n span{min-width:0;overflow-wrap:anywhere;padding-top:4px}.gsw-n .gsw-lk{flex:none;min-height:34px;padding:2px;font-size:13.5px}.gsw-n input{width:100%}.gsw-b small{font-size:13.5px;line-height:1.5;color:var(--muted)}.gsw-w{margin:0;font-size:13.5px;font-weight:600;color:#9a5b00}html[data-theme=dark] .gsw-w{color:#ffc35c}.gsw-ok{color:var(--green);font-weight:700}html[data-theme=dark] .gsw-ok{color:#37d67a}
.gsw-p{display:flex;flex-wrap:wrap;gap:6px 14px}.gsw-p label{display:inline-flex;align-items:center;gap:7px;font-size:14.5px;font-weight:600}.gsw-p input{width:92px;text-align:center;font-weight:700}.gsw-p .btn{min-height:46px;padding:0 16px;font-size:15px}
.gsw-bar{position:sticky;bottom:0;z-index:96;margin:14px -8px 0;padding:11px 13px;border-radius:18px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));box-shadow:0 -4px 26px rgba(0,0,0,.24),0 0 0 1px var(--line);display:grid;gap:9px}.gsw-bar[hidden]{display:none}@media(max-width:900px){html[data-l-nav=on] .gsw-bar{bottom:calc(var(--bn-h,64px) + var(--bn-b,0px) + 6px + env(safe-area-inset-bottom))}}
.gsw-bar .h{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:15px;line-height:1.5}.gsw-bar .btn{min-height:52px;font-size:17px;width:100%}.gsw-2{display:grid;grid-template-columns:2fr 1fr;gap:8px}.gsw-er{color:var(--red);font-weight:600;font-size:14.5px;margin:0;overflow-wrap:anywhere}html[data-theme=dark] .gsw-er{color:#ff7b82}.gsw-em{padding:26px 14px;text-align:center;color:var(--muted);line-height:1.7}.gsw button:disabled{opacity:.5}`;

  async function api(path, body, bye) {
    const tok = (H.acct() || {}).token || "", ab = new AbortController(), t = setTimeout(() => ab.abort(), 60000), txt = body ? JSON.stringify(body) : ""; let r, j; // (الجواب لازم يوصل كامل: إذا انقطع بنصو = نت مقطوع، مو «جواب فاضي»)
    try { r = await fetch("/api/goods/show" + path, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: txt, signal: ab.signal, keepalive: !!bye && txt.length < 28000 } : { headers: { authorization: "Bearer " + tok }, cache: "no-store", signal: ab.signal }); j = await r.json().catch((e) => { if (r.ok) throw e; return {}; }); }
    catch (e) { throw new Error("النت ضعيف أو مقطوع"); } finally { clearTimeout(t); }
    if (!r.ok) throw new Error(j.error || "صار خطأ (" + r.status + ")"); return j;
  }

  // ---------- الحساب ----------
  const cost = (x, l) => { const c = x.d.c, b = x.l[0].c; return c ? (l.c && b ? r2(l.c * c / b) : c) : l.c; }; // سعر صاحب المتجر (إذا صحّحو: كل الأقيسة بنفس النسبة)
  const trade = (c) => (S.mk > 0 ? r2(c * (100 + S.mk) / 100) : c), auto = (c) => r2((S.base === "t" ? trade(c) : c) * (100 + S.pct) / 100);
  const price = (x, l) => (x.d.p || {})[l.s] || (cost(x, l) ? auto(cost(x, l)) : null), cat = (x) => x.d.cat || x.cat || "", name = (x) => x.d.n || x.n;
  const shown = (x) => x.on.filter((o) => !o.h), state = (x) => (x.on.length ? "on" : x.box || x.wait || !x.im.length ? "wait" : x.l[0].c == null && !x.d.c ? "np" : x.l[0].c >= LIRA && !x.d.c ? "lira" : "ok");
  const lira = (c) => (S.rate > 0 ? Math.max(0.01, r2((c >= 5000 ? c / 100 : c) / S.rate)) : "");

  // ---------- الحفظ: المسودّة ----------
  function save(w, d) { const x = by.get(w); Object.assign(x.d, d); for (const k of Object.keys(x.d)) if (!x.d[k]) delete x.d[k]; (Q.i || (Q.i = {}))[w] = { ...(Q.i[w] || {}), ...d }; kick(); }
  function kick(ms) { clearTimeout(qT); qT = setTimeout(flush, ms == null ? 700 : ms); }
  async function flush(bye) { clearTimeout(qT); if (!Object.keys(Q).length) return; const b = Q; Q = {}; try { await api("/draft", b, bye === 1); stat(""); } catch (e) { Q = { ...b, ...Q, i: { ...(b.i || {}), ...(Q.i || {}) } }; stat("ما انحفظ لسا: " + e.message, 1); if (bye !== 1) kick(4000); throw e; } }
  const stat = (t) => { const e = live() && $("[data-st]"); if (e) { e.textContent = t; e.hidden = !t; } };
  document.addEventListener("visibilitychange", () => { if (S && document.hidden) flush(1).catch(() => {}); });

  // ---------- الرسم ----------
  const im = (x) => `<button type="button" class="gsw-im" data-view aria-label="كبّر الصورة">${x.im[0] ? `<img loading="lazy" decoding="async" src="${esc(H.imgW(x.im[0], 240))}" alt="">` : ""}</button>`;
  const nm = (x) => `<div class="gsw-n"><span>${esc(name(x) || "بلا اسم")}</span><button type="button" class="gsw-lk" data-name>غيّر الاسم</button></div>`;
  const cs = (x) => { const C = x.l.map((l) => cost(x, l)).filter(Boolean); if (!C.length) return ""; const a = Math.min(...C), m = Math.max(...C) > a ? "من " : ""; return `سعرك ${m}${usd(a)}${S.mk > 0 ? ` · التاجر ${m}${usd(trade(a))}` : ""}`; };
  const twin = () => { const n = new Map(); for (const x of S.items) if (state(x) === "ok" && !x.d.off) { const k = norm(name(x)); n.set(k, (n.get(k) || 0) + 1); } return n; };
  const lines = (x) => `<div class="gsw-p">${x.l.map((l) => `<label>${x.l.length > 1 ? `<span>${esc(l.s)}</span>` : "<span>للزبون</span>"}<input type="text" inputmode="decimal" dir="ltr" data-p="${esc(l.s)}" value="${price(x, l)}" aria-label="سعر الزبون بالدولار"></label>`).join("")}</div>`;
  const rows = {
    ok: (x, tw) => { const w = [x.kg && x.l.length < 2 ? "تأكّد من السعر: ممكن يكون للكيلو، مو للقطعة" : "", tw.get(norm(name(x))) > 1 && !x.d.off ? "في غيرو بنفس الاسم. الأحسن تغيّر اسم واحد" : "", x.l.some((l) => price(x, l) < cost(x, l)) ? "سعر الزبون أقل من سعرك" : "", cat(x) ? "" : "اختار قسم"].filter(Boolean);
      return `<label class="gsw-ck"><input type="checkbox" data-ck${x.d.off ? "" : " checked"} aria-label="بينعرض للزباين"></label>${im(x)}<div class="gsw-b">${nm(x)}<small>${cs(x)}${x.o.length ? ` · ${x.o.length > 6 ? `<bdi>${x.o.length}</bdi> خيار` : x.o.map((o) => `<bdi>${esc(o)}</bdi>`).join("، ")}` : ""}</small>${lines(x)}${w.map((t) => `<p class="gsw-w">${t}</p>`).join("")}</div>`; },
    np: (x) => `${im(x)}<div class="gsw-b">${nm(x)}<div class="gsw-p"><label><span>سعرك</span><input type="text" inputmode="decimal" dir="ltr" data-c placeholder="$" value="${x.d.c || ""}" aria-label="سعرك بالدولار"></label></div>${x.d.c ? `<small class="gsw-ok">✓ الزبون ${usd(price(x, x.l[0]))}</small>` : ""}</div>`,
    lira: (x) => `${im(x)}<div class="gsw-b">${nm(x)}<small>سعرك المكتوب ${usd(x.l[0].c)}، وشكلو بالليرة</small><div class="gsw-p"><label><span>بالدولار</span><input type="text" inputmode="decimal" dir="ltr" data-c value="${x.d.c || lira(x.l[0].c)}" aria-label="سعرك بالدولار"></label><button type="button" class="btn btn-dark" data-cok>صح</button></div>${x.l.length > 1 ? `<small>إلو ${cnt(x.l.length, ["قياس", "قياسين", "أقيسة", "قياس"])}، وكلهن بيتصلّحو بنفس النسبة</small>` : ""}</div>`,
    on: (x) => { const L = x.on, hid = !shown(x).length, up = L.some((o) => { const l = x.l.find((q) => q.s === o.s) || x.l[0]; return l.c && Math.abs(price(x, l) - o.p) > 0.009; });
      return `${im(x)}<div class="gsw-b"><div class="gsw-n"><span>${esc(L[0].n)}</span></div><small>${cs(x)} · الزبون ${L.map((o) => (L.length > 1 ? `<bdi>${esc(o.s)}</bdi> ` : "") + usd(o.p)).join("، ")}${hid ? " · مخبّى هلق" : ""}</small><div class="gsw-p">${hid ? `<button type="button" class="btn btn-dark" data-back>رجّعو للزباين</button>` : `<a class="gsw-lk" style="display:inline-flex;align-items:center" href="#/p/${encodeURIComponent(L[0].id)}">شوفو</a><button type="button" class="gsw-lk" data-hide>خبّيه عن الزباين</button>`}${up && !hid ? `<button type="button" class="gsw-lk" data-up>حدّث السعر لـ ${usd(price(x, x.l.find((q) => q.s === L[0].s) || x.l[0]))}</button>` : ""}</div></div>`; },
    wait: (x) => `${im(x)}<div class="gsw-b"><div class="gsw-n"><span>${esc(x.n || "بلا اسم")}</span></div><small>${x.box ? "بصندوق الواتساب: خلّصو من صفحة الجملة أول" : !x.im.length ? "بلا صورة" : "صورتو عم تتجهّز"}</small></div>`,
  };
  const row = (x, tw) => `<article class="gsw-r${tab === "ok" ? "" : " nock"}${tab === "ok" && x.d.off ? " off" : ""}" data-w="${esc(x.w)}">${rows[tab](x, tw)}</article>`;
  const isNew = (c) => c && !S.cats.includes(c), lab = (c) => (c ? H.catLabel(c) : "بلا قسم");
  function counts() { const n = {}; for (const x of S.items) { const s = state(x); n[s] = (n[s] || 0) + 1; } return n; }
  function draw() {
    if (!live()) return; const n = counts(); if (!n[tab]) tab = ["ok", "np", "lira", "on", "wait"].find((t) => n[t]) || "ok";
    $("[data-tabs]").innerHTML = Object.keys(TABS).filter((t) => n[t]).map((t) => `<button type="button" data-tab="${t}" class="${t === tab ? "on" : ""}" aria-pressed="${t === tab}">${TABS[t]} <i><bdi>${n[t]}</bdi></i></button>`).join("");
    const L = S.items.filter((x) => state(x) === tab), tw = twin(), g = new Map(); if (tab === "ok" || tab === "np") for (const x of L) { const c = cat(x); if (!g.has(c)) g.set(c, []); g.get(c).push(x); } else if (L.length) g.set("*", L);
    const G = [...g].sort((a, b) => (a[0] === "" ? -1 : b[0] === "" ? 1 : b[1].length - a[1].length));
    $("[data-l]").innerHTML = G.map(([c, A]) => `<section class="gsw-g" data-g="${esc(c)}">${c === "*" ? (tab === "on" && A.some((x) => shown(x).length) ? `<div class="gsw-gh"><span></span><button type="button" class="gsw-lk" data-hideall>خبّيهن كلهن عن الزباين</button></div>` : "") : `<div class="gsw-gh"><h2>${esc(lab(c))}<small>${cnt(A.length, PR)}${isNew(c) ? " · قسم جديد" : ""}</small></h2><button type="button" class="gsw-lk" data-cat>${c ? "انقلهن لقسم تاني" : "اختار القسم"}</button></div>`}
${tab === "np" && A.length > 1 ? `<div class="gsw-bulk"><label>سعرك لهدول كلهن <input type="text" inputmode="decimal" dir="ltr" data-bulk placeholder="$" aria-label="سعر واحد لكل هالمجموعة"></label><button type="button" class="btn btn-ghost sm" data-bset>حطو للكل</button></div>` : ""}<div class="gsw-l">${A.map((x) => row(x, tw)).join("")}</div></section>`).join("") || `<div class="gsw-em">ما في منتجات جملة بهالقسم</div>`;
    ex(); bar();
  }
  function ex() { // المثال: أول منتج جاهز
    const x = S.items.find((q) => state(q) === "ok" && q.l.length < 2), c = x ? cost(x, x.l[0]) : 4, p = auto(c); for (const b of $$("[data-base]")) { b.classList.toggle("on", b.dataset.base === S.base); b.setAttribute("aria-pressed", b.dataset.base === S.base); }
    $("[data-ex]").innerHTML = `مثال: سعرك ${usd(c)}${S.mk > 0 ? `، التاجر بيدفع ${usd(trade(c))}` : ""}، والزبون ${usd(p)}${S.off > 0 ? `. وبعد خصم الموقع <bdi>${S.off}%</bdi>: ${usd(r2(p * (100 - S.off) / 100))}` : ""}.${S.mk > 0 && r2(p * (100 - (S.off || 0)) / 100) < trade(c) ? ' <b class="gsw-w">انتبه: هيك الزبون بيدفع أقل من التاجر</b>' : ""}`;
  }
  const picked = () => S.items.filter((x) => state(x) === "ok" && !x.d.off);
  function bar() {
    const el = $("[data-bar]"), A = picked(), n = A.length; el.hidden = tab !== "ok"; if (el.hidden) return;
    el.innerHTML = `${note ? `<p class="gsw-er" role="alert">${esc(note)}</p>` : ""}${ask ? `<div class="h"><span>بدك تعرض <b>${cnt(n, PR)}</b> للزباين هلق؟</span></div><div class="gsw-2"><button type="button" class="btn btn-dark" data-go>إي، اعرضهن</button><button type="button" class="btn btn-ghost" data-nogo>لأ</button></div>` : `<div class="h"><span><b>${n ? cnt(n, PR) : "ولا منتج"}</b> ${n === 1 ? "محدّد" : n ? "محدّدين" : "محدّد"}</span><button type="button" class="gsw-lk" data-all="${n ? 0 : 1}">${n ? "شيل التحديد" : "حدّد الكل"}</button></div><button type="button" class="btn btn-dark" data-ask${n ? "" : " disabled"}>اعرضهن للزباين</button>`}`;
  }
  const redo = (x) => { const el = $(`[data-w="${x.w}"]`); if (el) el.outerHTML = row(x, twin()); };

  // ---------- الكبسات ----------
  async function run(btn, path, body, ok) {
    if (busy) return; busy = 1; note = ""; const t = btn.textContent; btn.disabled = true; btn.textContent = "لحظة…";
    try { await flush(); const j = await api(path, body); if (live()) { H.toast(ok(j)); await load(); } } catch (e) { if (live()) { note = e.message; if (btn.isConnected) { btn.disabled = false; btn.textContent = t; } if (tab === "ok") bar(); else H.toast(e.message); } }
    busy = 0;
  }
  const payload = (x) => ({ w: x.w, n: name(x), cat: cat(x), ...(x.d.c ? { c: x.d.c } : {}), l: x.l.map((l) => [l.s, price(x, l)]) });
  function click(e) {
    const b = e.target.closest("button"); if (!b || !root.contains(b)) return; const d = b.dataset, el = b.closest("[data-w]"), x = el && by.get(el.dataset.w), gr = b.closest("[data-g]");
    if (d.tab) { tab = d.tab; ask = 0; note = ""; draw(); return; }
    if (d.base) { S.base = d.base; Q.base = d.base; kick(); draw(); return; }
    if ("view" in d && x && x.im.length) { H.openViewer(x.im.map((u) => H.imgW(u, 1080)), 0); return; }
    if ("name" in d && x) { const s = el.querySelector(".gsw-n"); s.innerHTML = `<input type="text" data-n value="${esc(name(x))}" maxlength="110" aria-label="اسم المنتج للزباين">`; const i = s.firstChild; i.focus(); i.setSelectionRange(i.value.length, i.value.length); return; }
    if ("cok" in d && x) { const v = num(el.querySelector("[data-c]").value); if (!v) { H.toast("اكتب السعر بالدولار"); return; } save(x.w, { c: v }); H.toast("صار بالجاهزين ✓"); draw(); return; }
    if ("bset" in d && gr) { const v = num(gr.querySelector("[data-bulk]").value); if (!v) { H.toast("اكتب السعر بالدولار"); return; } const A = S.items.filter((q) => state(q) === "np" && cat(q) === gr.dataset.g); for (const q of A) save(q.w, { c: v }); H.toast("صارو بالجاهزين ✓"); draw(); return; }
    if ("cat" in d && gr) { catPick(gr.dataset.g); return; }
    if ("all" in d) { for (const q of S.items) if (state(q) === "ok" && !!q.d.off === (d.all === "1")) save(q.w, { off: d.all === "1" ? 0 : 1 }); draw(); return; }
    if ("ask" in d) { const A = picked(), q = A.find((y) => !cat(y)); note = q ? "في منتجات بلا قسم. اخترلهن قسم أول" : ""; ask = q ? 0 : 1; bar(); return; }
    if ("nogo" in d) { ask = 0; note = ""; bar(); return; }
    if ("go" in d) { ask = 0; run(b, "/go", { i: picked().map(payload) }, (j) => `صارو عند الزباين ✓ (${j.n})`); return; }
    if ("hide" in d && x) { run(b, "/hide", { w: [x.w] }, () => "انخبّى عن الزباين ✓"); return; }
    if ("back" in d && x) { run(b, "/back", { w: [x.w] }, () => "رجع للزباين ✓"); return; }
    if ("up" in d && x) { run(b, "/go", { i: [{ ...payload(x), n: x.on[0].s ? name(x) : x.on[0].n, cat: x.on[0].c || cat(x) }] }, () => "انحفظ السعر ✓"); return; }
    if ("hideall" in d) { if (!d.sure) { d.sure = 1; b.textContent = "أكيد؟ اكبس كمان مرة"; setTimeout(() => { if (b.isConnected && !busy) { delete b.dataset.sure; b.textContent = "خبّيهن كلهن عن الزباين"; } }, 4000); return; } run(b, "/hide", { w: S.items.filter((q) => shown(q).length).map((q) => q.w) }, (j) => `انخبّو عن الزباين ✓ (${j.n})`); }
  }
  function change(e) {
    const t = e.target, el = t.closest("[data-w]"), x = el && by.get(el.dataset.w), d = t.dataset;
    if ("pct" in d) { const v = parseFloat(lat(t.value)); if (!(v >= 0 && v <= 300)) { H.toast("النسبة بين 0 و300"); t.value = S.pct; return; } S.pct = Math.round(v * 10) / 10; t.value = S.pct; Q.pct = S.pct; kick(); draw(); return; }
    if (!x) return;
    if ("ck" in d) { save(x.w, { off: t.checked ? 0 : 1 }); el.classList.toggle("off", !t.checked); ask = 0; bar(); return; }
    if ("p" in d) { const l = x.l.find((q) => q.s === d.p), v = num(t.value), p = { ...(x.d.p || {}) }; if (!v || v === auto(cost(x, l))) delete p[l.s]; else p[l.s] = v; save(x.w, { p }); redo(x); return; }
    if ("c" in d && tab === "np") { const v = num(t.value); if (t.value.trim() && !v) { H.toast("اكتب السعر بالدولار"); return; } const was = state(x); save(x.w, { c: v || 0 }); if (was !== state(x)) { const s = el.querySelector(".gsw-ok"); if (s) s.remove(); if (v) el.querySelector(".gsw-b").insertAdjacentHTML("beforeend", `<small class="gsw-ok">✓ صار جاهز. الزبون ${usd(price(x, x.l[0]))}</small>`); tabsN(); } return; }
    if ("n" in d) { const v = t.value.replace(/\s+/g, " ").trim(); if (v.length < 3) { H.toast("اكتب الاسم"); return; } save(x.w, { n: v === x.n ? "" : v }); redo(x); }
  }
  function tabsN() { const n = counts(); for (const b of $$("[data-tab]")) { const i = b.querySelector("bdi"); if (i) i.textContent = n[b.dataset.tab] || 0; } if (n.ok && !$('[data-tab="ok"]')) $("[data-tabs]").insertAdjacentHTML("afterbegin", `<button type="button" data-tab="ok" aria-pressed="false">${TABS.ok} <i><bdi>${n.ok}</bdi></i></button>`); }
  function catPick(c) { // قسم لكل المجموعة
    const N = [...new Set([...S.cats, ...S.items.map(cat).filter(Boolean)])].sort((a, b) => a.localeCompare(b, "ar"));
    H.openSheet("لأي قسم؟", `<div style="display:grid;gap:12px"><select data-s style="font:inherit;font-size:16px;min-height:50px;width:100%;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink)">${N.map((k) => `<option value="${esc(k)}"${k === c ? " selected" : ""}>${esc(lab(k))}${isNew(k) ? " (جديد)" : ""}</option>`).join("")}<option value="${NEWC}">+ قسم جديد</option></select><input data-i type="text" hidden maxlength="40" placeholder="اسم القسم الجديد" style="font:inherit;font-size:16px;min-height:50px;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink)"><button type="button" class="btn btn-dark" data-y style="min-height:50px">احفظ</button></div>`, (s) => {
      const a = s.querySelector("[data-s]"), i = s.querySelector("[data-i]"); a.onchange = () => { i.hidden = a.value !== NEWC; if (!i.hidden) i.focus(); };
      s.querySelector("[data-y]").onclick = () => { const v = (a.value === NEWC ? i.value.replace(/\s+/g, " ").trim() : a.value); if (v.length < 2) { H.toast("اكتب اسم القسم"); return; } for (const x of S.items) if (state(x) === tab && cat(x) === c) save(x.w, { cat: v === x.cat ? "" : v }); H.closeSheet(); draw(); }; });
  }

  async function load() {
    const to = location.pathname.split("/goods/show/")[1] || (location.hash.split("/goods/show/")[1] || ""), at = root; let j;
    try { j = await api("?to=" + encodeURIComponent(decodeURIComponent(to))); } catch (e) { if (at === root && live() && !S) { app.innerHTML = `<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-again style="margin:14px auto 0">جرّب كمان مرة</button><br><a href="#/goods">رجوع لفرز البضاعة</a></div>`; app.querySelector("[data-again]").onclick = () => open(H, app); } return; }
    if (at !== root || !live()) return; const first = !S; S = j; by = new Map(j.items.map((x) => [x.w, x])); for (const x of j.items) x.d = x.d || {}; if (first) shell(); draw();
  }
  function shell() {
    document.title = `اعرض «${S.n}» للزباين`;
    root.innerHTML = `<style>${CSS}</style><div class="crumbs"><a href="#/account">حسابي</a> / <a href="#/goods">فرز البضاعة</a></div><h1>اعرض «${esc(S.n)}» للزباين</h1><p class="gsw-note">إلك بس. ولا منتج بيبيّن للزباين لحتى تكبس «اعرضهن».${S.r ? ` وفي ${cnt(S.r, PR)} من هالقسم عند الزباين من قبل، وأسعارهن ما بتتغيّر.` : ""}</p>
<section class="gsw-set" aria-label="السعر"><div class="gsw-row"><label>المربح <input type="text" inputmode="decimal" dir="ltr" data-pct value="${S.pct}" aria-label="نسبة المربح"> %</label>${S.mk > 0 ? `<span>فوق</span><div class="gsw-seg"><button type="button" data-base="t">سعر التاجر</button><button type="button" data-base="c">سعرك</button></div>` : ""}</div><p class="gsw-ex" data-ex></p></section>
<p class="gsw-er" data-st hidden role="status"></p><div class="gsw-tabs" data-tabs></div><div data-l></div><div class="gsw-bar" data-bar hidden></div>`;
  }
  function open(h, a) {
    H = h; app = a; S = null; tab = "ok"; ask = 0; note = ""; Q = {}; busy = 0;
    app.innerHTML = '<div class="gsw" data-gsw><div class="loading">جاري التحميل…</div></div>'; root = app.querySelector("[data-gsw]"); app.onclick = click; app.onchange = change;
    root.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input[type=text]")) { e.preventDefault(); const x = e.target; if ("bulk" in x.dataset) x.closest(".gsw-bulk").querySelector("[data-bset]").click(); else if ("c" in x.dataset && tab === "lira") x.closest(".gsw-p").querySelector("[data-cok]").click(); else x.blur(); } });
    load();
  }
  window.KOShow = { open };
})();
