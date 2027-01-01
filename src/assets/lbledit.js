/* KO SPORT — «تصميم اللصاقة» (v906، صاحب المتجر 1/1/2027: «بدي لوحة تحكم أتحكم وين يكون الكلام وحجمو، ووين السعر وحجمو، ووين الرموز وحجمها، والقياس وين وحجمو»).
   بتتحمّل بس لما ينفتح /ar/branch/m/design، ولصاحب المتجر بس. الرسم كلو من branch.js (sheet وlyH)، فيلي بيبيّن هون هوي يلي بيطلع من الطابعة.
   الباركود والرسمة ما بيتحرّكو (أصغر من هيك ما بينقرو)، والشريط يلي بينقرا (no) ممنوع يتغطّى: الحفظ بيوقف لحد ما تنزاح القطعة عنو.
   (v912.3) «اختار تصميم»: 3 تصاميم جاهزة (X.lyT، وY.t = رقم التصميم) وترتيبو هوي (0). بالجاهز: القياس لحالو، والرمز لازق بالسعر وبيتحرّك معو (stuck). ترتيبو القديم بيضل محفوظ (lo بالسيرفر) لو اختار جاهز. */
window.KOLblEd = function (X) {
  "use strict";
  const { esc, H } = X, NM = { n: "الاسم", o: "القياس والنوع", p: "السعر", s: "الرمز", c: "رقم الباركود" }, ST = { 1: "التنين", 6: "لوغو KO" }, KS = Object.keys(NM), ONE = (k) => k === "p" || k === "s";
  const EX = [{ name: "حزام كاراتيه بني - 220 سم", opt: "", p: 25 }, { name: "حزام كاراتيه بني", opt: "", p: 25 }, { name: "قفاز ملاكمة فايرتكس - FAIRTEX", opt: "أسود / 12oz", p: 350 }, { name: "بروتين واي ايزوليت نكهة الشوكولا الداكنة عبوة كبيرة مع شيكر هدية", opt: "شوكولا بالبندق / قياس كبير", p: 1250.5 }], EN = ["فيه قياس", "بلا قياس", "لون وقياس", "اسم طويل"];
  const c0 = X.cfg(), copy = (v) => JSON.parse(JSON.stringify(v)), E = { sz: X.stOk(c0.sz) ? c0.sz : "40x25", st: c0.st === 6 ? 6 : 1, pr: c0.pr ? 1 : 0, ly: copy(c0.ly || {}), lo: copy(c0.lo || {}), mk: c0.mk || "", sel: "n", ex: 0, hist: [], dirty: 0, note: "", view: 1 };
  let D, Y, z = 1, busy = 0, host = null; const key = () => E.sz + "|" + E.st;
  const TX = () => (Y.t ? X.TX[E.st][Y.t] : 0), stuck = () => !!Y.t && !!Y.p[5], pill = (k) => k === "o" && !!Y.t && !TX().in, nm = (k) => (k === "o" && Y.t ? "القياس" : NM[k]), mine = () => { const a = E.ly[key()], b = E.lo[key()]; return a && !a.t ? a : b || null; }; // stuck = الرمز لازق بالسعر، mine = آخر ترتيب عملو بإيدو
  const start = () => { D = X.lyDef(E.sz, E.st); Y = E.ly[key()] ? copy(E.ly[key()]) : copy(D.d); Y.p[5] = E.pr; E.hist = []; E.note = ""; E.dirty = 0; };
  // جوّا المتجر الهيدر ثابت فوق، فالصورة بتوقف تحتو. ولون خلفيتها متل الصفحة عن جد (المتجر إلو كذا خلفية، ومو كلها بمتغيّر واحد)
  const stick = () => { const t = document.querySelector("header.top,.top"), b = $(".ked-top"); let e = b.parentNode, c = ""; while (e && !c) { const v = getComputedStyle(e).backgroundColor; if (!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(v)) c = v; e = e.parentElement; } b.style.top = (t && getComputedStyle(t).position === "sticky" ? t.offsetHeight + (parseFloat(getComputedStyle(t).top) || 0) : 0) + "px"; b.style.background = c || "Canvas"; };
  const css = `.ked-cv{position:relative;margin:0 auto;direction:ltr;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden;user-select:none;-webkit-user-select:none}.ked-in{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none}
.ked-e{position:absolute;box-sizing:border-box;border:1.5px dashed rgba(168,132,63,.75);border-radius:4px;cursor:move;touch-action:none;background:transparent;padding:0;outline-offset:2px}.ked-e:after{content:"";position:absolute;inset:-6px}.ked-e.on{border:2px solid #1668c7;background:rgba(22,104,199,.07);z-index:3}.ked-cv.view .ked-e{border-color:transparent;background:none}.ked-cv.view .ked-h{display:none}.ked-e.bad,.ked-cv.view .ked-e.bad{border-color:#d9232d;background:rgba(217,35,45,.16)}
.ked-h{position:absolute;right:-7px;bottom:-7px;width:17px;height:17px;border-radius:50%;background:#1668c7;border:2px solid #fff;touch-action:none;cursor:nwse-resize;z-index:2}.ked-h:after{content:"";position:absolute;inset:-11px}
.ked-top{position:sticky;top:0;z-index:5;padding:8px 0 6px;margin:0 0 8px}.ked-msg{min-height:42px;display:grid;place-items:center;margin:6px 0 0;text-align:center;font-size:14px;line-height:1.5;color:var(--muted)}
.ked-chips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:0 0 12px}.ked-chips button{font:600 15px/1.3 var(--body);min-height:48px;padding:6px 4px;border-radius:12px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));cursor:pointer}.ked-chips button.on{border:2px solid #1668c7}.ked-chips button.off{opacity:.6;text-decoration:line-through}
.ked-r{display:flex;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--line)}.ked-r b{flex:1;min-width:0;font-weight:600;line-height:1.35}.ked-r output{min-width:64px;text-align:center;font-weight:700;font-size:15px}.ked-r button,.ked-p button{width:52px;height:48px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font-size:22px;line-height:1;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;flex:none}
.ked-p{display:grid;grid-template-columns:repeat(3,52px);gap:6px;direction:ltr;justify-content:center;flex:none}.brx .btn:disabled{opacity:.45}`;

  const $ = (q) => X.root().querySelector(q), mm = (d) => `${(Math.round((d / 8) * 10) / 10).toLocaleString("en-US")} مم`, line = () => ({ ...EX[E.ex], code: X.TESTC[0], e: X.TESTC[1], n: 1 }), conf = () => ({ sz: E.sz, st: E.st, pr: Y.p[5], mk: E.mk, ly: { [key()]: Y } });
  const cross = (a, b, t) => Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > t && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > t, hit = (k) => !!Y[k][5] && cross(Y[k], D.no, 0), now = (k) => X.lyH.f[k] || Y[k][4]; // now = الخط يلي طالع هلق (ممكن يكون أصغر من المطلوب إذا المكان ضيّق)
  const lh = (k) => (k === "n" || k === "o" ? [pill(k) ? 1.4 : 1.17, 0] : k === "c" && X.lyH.two ? [2.2, 0] : [0.8, 4]), need = (k, f) => Math.ceil(f * lh(k)[0]) + lh(k)[1], most = (k, h) => (h - lh(k)[1]) / lh(k)[0]; // need = قديش بيلزم طول لهالخط، most = أكبر خط بهالطول
  const clamp = (k) => { const a = Y[k]; a[4] = Math.max(9, Math.min(110, Math.round(a[4]))); a[2] = Math.max(16, Math.min(D.W - 4, Math.round(a[2]))); a[3] = Math.max(need(k, a[4]), Math.round(a[3])); if (a[3] > D.H - 4) { a[3] = D.H - 4; a[4] = Math.min(a[4], Math.floor(most(k, a[3]))); } a[0] = Math.max(2, Math.min(D.W - 2 - a[2], Math.round(a[0]))); a[1] = Math.max(2, Math.min(D.H - 2 - a[3], Math.round(a[1]))); if (k === "p" && Y.t) for (let i = 0; i < 4; i++) Y.s[i] = a[i]; };
  const snap = () => { E.hist.push(copy(Y)); if (E.hist.length > 60) E.hist.shift(); E.dirty = 1; E.note = ""; };
  // مكان الحبر نفسو (مو المربع)، لنعرف إذا شغلتين فوق بعض عن جد
  function ink(k) { const e = host.querySelector(`.k-${k} span`); if (!e) return null; const r = e.getBoundingClientRect(), o = host.parentNode.host.getBoundingClientRect(), t = now(k) * (k === "n" || k === "o" ? 0.1 : k === "c" && X.lyH.two ? 0.2 : 0); return [(r.left - o.left) / z, (r.top - o.top) / z + t, r.width / z, r.height / z - 2 * t]; }
  const over = () => { const L = KS.map((k) => [k, ink(k)]).filter((x) => x[1]); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (cross(L[i][1], L[j][1], 1)) return [L[i][0], L[j][0]]; return null; };

  function paint() { stick(); // الرسمة: نفس كود الطابعة، جوّا shadow لحتى ستايل الموقع ما يلمسها
    const d = new DOMParser().parseFromString(X.sheet([line()], 1, 0, conf()), "text/html"), l = d.querySelector(".l"), s = document.createElement("style"); s.textContent = d.querySelector("style").textContent; l.setAttribute("dir", "rtl"); l.style.fontFamily = X.FNT; l.style.color = "#000"; host.replaceChildren(s, document.adoptNode(l)); $(".ked-cv").classList.toggle("view", !!E.view); // view = لسا ما بلّش يعدّل بإيدو: الصورة بلا مربعات، متل ما بتطلع من الطابعة
    for (const k of KS) { const e = $(`[data-ke="${k}"]`), a = Y[k]; e.style.cssText = `display:${a[5] && !(k === "s" && stuck()) ? "block" : "none"};left:${a[0] * z}px;top:${a[1] * z}px;width:${a[2] * z}px;height:${a[3] * z}px`; e.className = "ked-e" + (k === E.sel ? " on" : "") + (hit(k) ? " bad" : ""); e.firstElementChild.hidden = k !== E.sel; }
    for (const b of X.root().querySelectorAll("[data-kq]")) b.setAttribute("aria-pressed", +b.dataset.kq === (Y.t || 0)); const bad = KS.filter(hit), ov = bad.length || E.note ? null : over(), oa = bad.length || E.note || ov ? "" : KS.find((k) => { const r = ink(k); return r && art(r) > 30; }); $("[data-km]").innerHTML = bad.length ? `<span class="brx-bad">«${nm(bad[0])}» فوق شريط الباركود، وهيك ما بينقرا. زيحو عنو.</span>` : E.note || (ov ? `<span>انتبه: «${nm(ov[0])}» و«${nm(ov[1])}» فوق بعض.</span>` : oa ? `<span>انتبه: «${nm(oa)}» فوق الرسمة، وما رح يبيّن منيح.</span>` : E.dirty ? "<span>في تعديل لسا ما انحفظ</span>" : "<span>اكبس على أي كلمة واسحبها لوين ما بدك</span>");
    for (const b of X.root().querySelectorAll("[data-ksv]")) b.disabled = !!bad.length || !!busy; $("[data-kun]").disabled = !E.hist.length;
    const a = Y[E.sel], v = (q, t) => { const o = $(q); if (o) o.textContent = t; }; v("[data-vf]", mm(now(E.sel))); v("[data-vw]", mm(a[2])); v("[data-vh]", mm(a[3]));
  }
  let raf = 0; const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (X.root().isConnected && host) paint(); }); };
  const a5p = () => Y.p[5];
  function panel() {
    const k = E.sel, a = Y[k], row = (t, f, v) => `<div class="ked-r"><b>${t}</b><button type="button" data-kb="${f}|-1" aria-label="صغّر: ${t}">−</button><output ${v}></output><button type="button" data-kb="${f}|1" aria-label="كبّر: ${t}">+</button></div>`;
    $("[data-kc]").innerHTML = KS.map((q) => `<button type="button" data-ks="${q}" class="${q === k ? "on" : ""}${Y[q][5] ? "" : " off"}" aria-pressed="${q === k}">${nm(q)}</button>`).join("");
    $("[data-kp]").innerHTML = `<h2>${nm(k)}</h2>${k === "c" ? "" : `<label class="brx-ck"><input type="checkbox" data-kon${a[5] ? " checked" : ""}><span>بيّنو عاللصاقة${k === "p" ? "<small>رقم بلا رمز</small>" : ""}</span></label>`}${k === "s" ? `<label style="display:block;margin:0 0 12px"><b>اكتب الرمز يلي بدك ياه</b><input data-kmk maxlength="12" autocomplete="off" dir="auto" value="${esc(E.mk)}" placeholder="${X.mark(a5p(), "")}" style="margin-top:6px"></label>` : ""}${a[5] ? row("الحجم", "f", "data-vf") + (k === "s" && stuck() ? "" : `<div class="ked-r"><b>حرّكو شوي شوي<small>أو اسحبو بإصبعك عاللصاقة فوق</small></b><div class="ked-p"><span></span><button type="button" data-kv="0|-1" aria-label="لفوق">↑</button><span></span><button type="button" data-kv="-1|0" aria-label="لليسار">←</button>${Y.t ? "<span></span>" : `<button type="button" data-kmid aria-label="حطو بالنص" style="font-size:13px">بالنص</button>`}<button type="button" data-kv="1|0" aria-label="لليمين">→</button><span></span><button type="button" data-kv="0|1" aria-label="لتحت">↓</button><span></span></div></div>`) + (ONE(k) ? "" : row("عرض المكان", "w", "data-vw") + row("طول المكان", "h", "data-vh")) + (k === "n" || k === "o" ? "<small>النص الأطول من مكانو بيصغر لحالو ليساع. جرّب «اسم طويل» فوق.</small>" : k === "s" ? (stuck() ? "<small>لازق بالسعر وبيتحرّك معو.</small> " : "") + "<small>بيطلع متل ما بتكتبو. فاضي = SYP، أو SYR إذا السعر ظاهر.</small>" : k === "p" ? "<small>نفس خيار «اطبع السعر» بصفحة الطباعة.</small>" : "") : ""}`; paint();
  }

  // ---------- تكبير وتصغير ----------
  // شو بيمنع المكان ab من يكبر لهون: طرف اللصاقة، شريط الباركود، الرسمة، أو قطعة تانية (إلا إذا كانو فوق بعض من قبل)
  let MK = null; function art(b) { // كم نقطة سودا من الرسمة تحت هالمربع (جدول مجاميع، بينحسب مرة لكل شكل)
    if (!MK || MK.k !== key()) { const e = host.querySelector("svg path"), [x, y, s] = e.getAttribute("transform").match(/-?[\d.]+/g).map(Number), c = document.createElement("canvas"); c.width = D.W; c.height = D.H; const g = c.getContext("2d"); g.setTransform(s, 0, 0, s, x, y); g.fill(new Path2D(e.getAttribute("d"))); const p = g.getImageData(0, 0, D.W, D.H).data, w = D.W + 1, t = new Int32Array(w * (D.H + 1)); for (let i = 0; i < D.H; i++) for (let j = 0, r = 0; j < D.W; j++) { if (p[(i * D.W + j) * 4 + 3] > 127) r++; t[(i + 1) * w + j + 1] = t[i * w + j + 1] + r; } MK = { k: key(), t, w }; }
    const q = (v, m) => Math.max(0, Math.min(m, Math.round(v))), x0 = q(b[0], D.W), x1 = q(b[0] + b[2], D.W), y0 = q(b[1], D.H), y1 = q(b[1] + b[3], D.H), { t, w } = MK; return t[y1 * w + x1] - t[y0 * w + x1] - t[y1 * w + x0] + t[y0 * w + x0];
  }
  const block = (k, b, a = Y[k]) => { if (b[0] < 2 || b[1] < 2 || b[0] + b[2] > D.W - 2 || b[1] + b[3] > D.H - 2) return "لطرف اللصاقة"; if (cross(b, D.no, 0)) return "لشريط الباركود"; if (art(b) > art(a) + 8) return "للرسمة"; const q = KS.find((x) => x !== k && Y[x][5] && cross(b, Y[x], 1) && !cross(a, Y[x], 1)); return q ? `«${nm(q)}»` : ""; };
  function grow(k, want) { // الاسم والنوع: المكان بيكبر بالفراغ يلي حواليه لحتى يساع الخط المطلوب. بيرجّع "" = زبط، أو شو مانعو
    const t = X.lyH.t[k === "n" ? "name" : "opt"], a = Y[k], was = a.slice(), f = (b) => (pill(k) ? Math.min(want, b[3] / 1.4, b[2] / (X.tw(t) + 0.9)) : X.fit(t, b[2], b[3], want, 8)), DIR = [[0, 0, 0, 3], [0, -3, 0, 3], [0, 0, 3, 0], [-3, 0, 3, 0]], mv = (b, d, s) => b.map((v, i) => v + s * (d[i] || 0)); let by = "";
    for (let i = 0; i < 120 && f(Y[k]) < want; i++) { let best = null, bf = 0; for (const d of DIR) { const b = mv(Y[k], d, 1), x = block(k, b, was); if (x) { if (!by || rank(x) > rank(by)) by = x; continue; } const q = f(b); if (!best || q > bf) { best = b; bf = q; } } if (!best) break; Y[k] = best; }
    if (f(Y[k]) < want) { Y[k] = was; return by || "لطرف اللصاقة"; }
    for (const d of DIR) for (;;) { const b = mv(Y[k], d, -1); if (b[2] < was[2] || b[3] < was[3] || b[0] > was[0] || b[1] > was[1] || f(b) < want) break; Y[k] = b; } return ""; // يلي كبر بلا داعي بيرجع
  }
  const rank = (x) => (x[0] === "«" ? 3 : x === "للرسمة" ? 2 : x === "لشريط الباركود" ? 1 : 0), near = (k, b) => { let why = ""; for (let d = 0; d <= 30; d += 2) for (const [x, y] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]]) { const q = [b[0] + x, b[1] + y, b[2], b[3]], x2 = block(k, q); if (!x2) return q; if (!why || rank(x2) > rank(why)) why = x2; if (!d) break; } return why; }; // أقرب مكان فاضي لهالمربع، أو شو المانع (الأهم: يلي بيقدر يزيحو)
  function size(k, f, s) {
    const a = Y[k], cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2, mid = () => { clamp(k); a[0] = cx - a[2] / 2; a[1] = cy - a[3] / 2; clamp(k); }, full = (by) => { E.note = by[0] === "«" ? `<span>ما في مكان ليكبر: ${by} جنبو دغري. زيحو أو صغّرو.</span>` : `<span>ما في مكان ليكبر أكتر، وصل ${by}.</span>`; };
    if (f !== "f") { a[f === "w" ? 2 : 3] += s * 4; if (f === "h") a[4] = Math.max(9, Math.min(a[4], Math.floor(most(k, a[3])))); return mid(); }
    const n = Math.round(now(k)), want = Math.max(9, Math.min(110, n + s * (n + Math.min(0, s) >= 18 ? 2 : 1)));
    if (ONE(k) && stuck()) { // السعر والرمز قطعة وحدة بمربع السعر: واحد بيكبر والتاني بيضل متل ما هو، والمربع بيوسع من الطرف الفاضي
      const p = Y.p, T = TX(), F = X.lyH.f, P = k === "p" ? want : F.p, S = Y.s[5] ? (k === "s" ? want : Math.max(8, F.s)) : 0, w = Math.ceil(X.tw(EX[E.ex].p.toFixed(2)) * P + (S ? X.tw(X.mark(1, E.mk)) * S + 0.3 * P : 0)) + (T.pb ? 13 : 1), W = Math.max(w, p[2]), h = Math.max(p[3], Math.ceil(P * (T.pb ? 1.25 : 1)));
      if (s > 0 && (W > p[2] || h > p[3])) { const r = near("p", [Math.round(T.al.p === "l" ? p[0] : T.al.p === "r" ? p[0] + p[2] - W : p[0] + (p[2] - W) / 2), Math.round(p[1] + (p[3] - h) / 2), W, h]); if (typeof r === "string") return full(r); Y.p = [...r, P, 1]; } else p[4] = P;
      if (S) Y.s[4] = S; return clamp("p");
    }
    if (s < 0) { a[4] = want; if (k !== "n" && k !== "o") { a[2] = Math.max(16, Math.round((a[2] * want) / n)); a[3] = need(k, want); } return mid(); }
    if (k === "n" || k === "o") { if (!X.lyH.t[k === "n" ? "name" : "opt"]) { E.note = "<span>هالمثال ما فيه قياس. اكبس «فيه قياس» وكبّرو.</span>"; return; } const by = grow(k, want); if (by) return full(by); Y[k][4] = Math.max(Y[k][4], want); return clamp(k); }
    const L = k === "c" ? (X.lyH.two ? 7 : X.lyH.t.code.length) : 0, w = Math.max(a[2], L ? Math.ceil(L * (0.57 * want + 1.6)) + 1 : Math.ceil(X.tw(k === "s" ? X.mark(Y.p[5], E.mk) : EX[E.ex].p.toFixed(2)) * want) + 2), h = need(k, want), b = [Math.round(cx - w / 2), Math.round(cy - h / 2), w, h], q = near(k, b);
    if (typeof q === "string") return full(q); Y[k] = [...q, want, a[5]];
  }

  function draw() {
    const w = Math.min(540, X.root().clientWidth || innerWidth - 32), k = 96 / 25.4 / 8, hd = document.querySelector(".top"); z = Math.min(w / D.W, ((innerHeight - (hd ? hd.offsetHeight : 0)) * 0.4) / D.H);
    $("[data-kcv]").innerHTML = `<div class="ked-cv" style="width:${D.W * z}px;height:${D.H * z}px"><div class="ked-in" style="width:${D.W * k}px;height:${D.H * k}px;transform:scale(${z / k})"></div>${KS.map((q) => `<div class="ked-e" data-ke="${q}" role="button" tabindex="0" aria-label="${nm(q)}"><span class="ked-h" data-kh></span></div>`).join("")}</div>`; const sh = $(".ked-in").attachShadow({ mode: "open" }); host = document.createElement("div"); sh.appendChild(host); paint(); panel();
  }
  X.shell(`<style>${css}</style><div class="crumbs"><a href="#/account">حسابي</a> / <a href="#/branch/${X.b}/tags">باركودات ولصاقات</a></div><h1 class="page-title" style="margin-bottom:10px">تصميم اللصاقة</h1>
    <div class="brx-tabs" data-kst>${Object.keys(ST).map((s) => `<button type="button" data-kt="${s}">${ST[s]}</button>`).join("")}</div>
    <div class="ked-top"><div data-kcv></div><div class="ked-msg" data-km aria-live="polite"></div></div>
    <div class="brx-box brx-f"><div><h2 style="margin:0">اختار تصميم</h2><small style="display:block;margin-top:4px">الاسم والسعر والرقم بيضلو بنفس المكان، في قياس أو ما في.</small></div><div class="brx-sts" data-kqs></div><div><b>جرّبهن على</b><div class="brx-tabs" style="margin:8px 0 0;flex-wrap:wrap" data-kx></div></div></div>
    <div class="brx-box brx-f"><button type="button" class="btn btn-red brx-wide" data-ksv="1">احفظ التصميم</button><button type="button" class="btn btn-dark brx-wide" data-ksv="2">احفظ واطبع لصاقة تجربة</button><div data-kj></div><div class="row"><button type="button" class="btn btn-ghost" style="flex:1" data-kun>تراجع خطوة</button><button type="button" class="btn btn-ghost" style="flex:1" data-krs>رجّع الأصلي</button></div><small>يلي بتحفظو هوي يلي بينطبع. التنين وKO كل واحد إلو تصميمو لحالو.</small></div>
    <h2 style="margin:18px 0 10px">عدّل بإيدك</h2><div class="ked-chips" data-kc></div><div class="brx-box" data-kp></div>
    <div class="brx-box brx-f"><b>قياس اللصاقة</b><select data-kz aria-label="قياس اللصاقة">${Object.keys(X.SZ).filter(X.stOk).map((s) => `<option value="${s}"${s === E.sz ? " selected" : ""}>${X.SZ[s]}</option>`).join("")}</select><small>لازم يكون نفس قياس الرول يلي بالطابعة.</small></div>`);
  // بطاقات التصاميم: نفس رسم الطابعة، على نفس المثال المختار. (X.lyH بيضل تبع الصورة الكبيرة، مو تبع البطاقات)
  function cards() {
    const keep = [X.lyH.f, X.lyH.t, X.lyH.two], bx = $("[data-kqs]"), [w, h] = X.dim(E.sz), W = bx.clientWidth || 320, n = W >= 620 ? 4 : 2, s = Math.min(230, (W - (n - 1) * 10) / n - 18) / (w * 3.7796), T = { ...X.lyT(E.sz, E.st), 0: mine() || D.d }; bx.style.gridTemplateColumns = `repeat(${n},minmax(0,1fr))`;
    bx.innerHTML = [1, 2, 3, 0].map((t) => `<button type="button" class="brx-st" data-kq="${t}" aria-pressed="${t === (Y.t || 0)}"><span class="brx-pv" style="width:${Math.round(w * 3.7796 * s)}px;height:${Math.round(h * 3.7796 * s)}px"><iframe title="" tabindex="-1" aria-hidden="true" scrolling="no" style="width:${w}mm;height:${h}mm;transform:scale(${s.toFixed(3)})"></iframe></span><b>${t ? "تصميم " + t : (mine() ? "ترتيبك إنت" : "الأصلي")}</b></button>`).join("");
    bx.querySelectorAll("iframe").forEach((f, i) => { const t = [1, 2, 3, 0][i]; f.srcdoc = X.sheet([line()], 1, 0, { ...conf(), ly: { [key()]: { ...copy(T[t]), ...(t ? {} : { t: 0 }) } } }); }); [X.lyH.f, X.lyH.t, X.lyH.two] = keep;
  }
  let ct = 0; const cardsSoon = () => { clearTimeout(ct); ct = setTimeout(() => R.isConnected && cards(), 250); };
  function pick(t) { snap(); const p = Y.p[5], s = Y.s[5]; Y = copy(t ? X.lyT(E.sz, E.st)[t] : mine() || D.d); Y.p[5] = p; if (t) Y.s[5] = s; E.sel = "n"; E.view = 1; panel(); }
  const R = X.root(), tabs = () => { for (const b of R.querySelectorAll("[data-kt]")) b.className = +b.dataset.kt === E.st ? "on" : ""; $("[data-kx]").innerHTML = EN.map((t, i) => `<button type="button" data-kex="${i}" class="${i === E.ex ? "on" : ""}">${t}</button>`).join(""); };
  const all = () => { E.view = 1; start(); tabs(); draw(); cards(); }, ask = (fn) => { if (!E.dirty) return fn(); H.openSheet("في تعديل ما انحفظ", '<div style="display:grid;gap:10px"><button type="button" class="btn btn-dark" data-a>كمّل بلا حفظ</button><button type="button" class="btn btn-ghost" data-b>رجوع للتعديل</button></div>', (x) => { x.querySelector("[data-a]").onclick = () => { H.closeSheet(); fn(); }; x.querySelector("[data-b]").onclick = () => H.closeSheet(); }); };
  async function save(how) {
    if (busy || KS.some(hit)) return; busy = 1; paint(); const flat = (v) => JSON.stringify({ ...v, p: v.p.slice(0, 5) }), same = flat(Y) === flat(D.d); // نفس الأصلي = منشيل التصميم، وبيرجع الترتيب التلقائي
    try { const j = await X.api("lbl", { sz: E.sz, st: E.st, pr: Y.p[5], mk: E.mk, ly: { k: key(), v: same ? null : { ...Y, p: [...Y.p.slice(0, 5), 1] } } }); X.lbSet(j.lb); E.ly = copy(j.lb.ly || {}); E.lo = copy(j.lb.lo || {}); E.pr = j.lb.pr; E.mk = j.lb.mk || ""; E.dirty = 0; E.note = ""; H.toast("انحفظ ✓ اللصاقات الجاية بتطلع هيك"); if (R.isConnected) cards();
      if (how === 2) { const op = X.newOp(), l = line(); await X.api("job", { op, ts: Date.now(), rows: [{ k: "t", c: l.code, e: l.e, n: l.name, o: l.opt, p: l.p, q: 1 }], lb: j.lb }); if (R.isConnected) { $("[data-kj]").innerHTML = X.ajH(op, 1); X.ajGo(op, 1); } }
    } catch (e) { H.toast(esc(e.message)); } busy = 0; if (R.isConnected) paint();
  }

  // ---------- الكبسات: كبسة = خطوة، والكبس الطويل بيضل يكمّل ----------
  let hold = 0, held = 0, hx = 0, hy = 0; const stop = () => { clearTimeout(hold); hold = 0; };
  function act(x, first) { if (first) snap(); E.note = ""; E.view = 0; if (x.dataset.kb) { const [f, s] = x.dataset.kb.split("|"); size(E.sel, f, +s); } else { const [a, b] = x.dataset.kv.split("|"); Y[E.sel][0] += +a * 2; Y[E.sel][1] += +b * 2; clamp(E.sel); } if (first && JSON.stringify(Y) === JSON.stringify(E.hist[E.hist.length - 1])) E.hist.pop(); paint(); }
  R.addEventListener("click", (e) => {
    const at = (q) => e.target.closest(q); let x;
    if ((x = at("[data-kb],[data-kv]"))) { stop(); if (held) { held = 0; return; } return act(x, 1); }
    if ((x = at("[data-ks]"))) { E.sel = x.dataset.ks; E.note = ""; E.view = 0; return panel(); }
    if ((x = at("[data-kq]"))) { if (+x.dataset.kq !== (Y.t || 0) || Y.t) pick(+x.dataset.kq); return; }
    if (at("[data-kmid]")) { snap(); const a = Y[E.sel], r = D.no[0] + D.no[2]; a[0] = Math.round(E.st === 1 && a[0] + a[2] / 2 > r && a[2] <= D.W - r - 2 ? r + (D.W - r - a[2]) / 2 : (D.W - a[2]) / 2); clamp(E.sel); return paint(); }
    if (at("[data-kun]")) { if (E.hist.length) { Y = E.hist.pop(); E.note = ""; panel(); } return; }
    if (at("[data-krs]")) { if (Y.t) return pick(Y.t); snap(); const p = Y.p[5]; Y = copy(D.d); Y.p[5] = p; return panel(); }
    if ((x = at("[data-kex]"))) { E.ex = +x.dataset.kex; E.note = ""; tabs(); paint(); return cards(); }
    if ((x = at("[data-kt]"))) { const s = +x.dataset.kt; if (s !== E.st) ask(() => { E.st = s; all(); }); return; }
    if ((x = at("[data-ksv]"))) return void save(+x.dataset.ksv);
  });
  R.addEventListener("change", (e) => { const t = e.target; if (t.matches("[data-kon]")) { snap(); Y[E.sel][5] = t.checked ? 1 : 0; clamp(E.sel); panel(); cards(); } else if (t.matches("[data-kz]")) { const v = t.value; t.value = E.sz; ask(() => { E.sz = t.value = v; all(); }); } });
  R.addEventListener("input", (e) => { if (!e.target.matches("[data-kmk]")) return; E.mk = e.target.value.replace(/[<>]/g, "").trim(); E.dirty = 1; E.note = ""; const a = Y.s, w = Math.ceil(X.tw(X.mark(Y.p[5], E.mk)) * a[4]) + 2; if (w > a[2] && !Y.t) { a[2] = w; clamp("s"); } paint(); cardsSoon(); });
  R.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-kb],[data-kv],[data-ke]")) e.preventDefault(); });
  // السحب: القطعة نفسها = نقل، والنقطة الزرقا بالزاوية = تكبير
  let g = null; R.addEventListener("pointerdown", (e) => {
    held = 0; stop(); if (e.button) return; const q = e.target.closest("[data-kb],[data-kv]"); if (q) { let n = 0; hx = e.clientX; hy = e.clientY; const go = () => { if (!q.isConnected) return; act(q, !n++); held = 1; hold = setTimeout(go, 90); }; hold = setTimeout(go, 420); return; }
    const t = e.target.closest("[data-ke]"); if (!t) return; const k = t.dataset.ke; if (k !== E.sel || E.view) { E.sel = k; E.note = ""; E.view = 0; panel(); } const f = now(k); g = { k, x: e.clientX, y: e.clientY, a: Y[k].slice(), f, s: now("s"), h: !!e.target.closest("[data-kh]"), m: 0, id: e.pointerId }; try { t.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); t.focus({ preventScroll: true });
  });
  R.addEventListener("pointermove", (e) => {
    if (hold && Math.abs(e.clientX - hx) + Math.abs(e.clientY - hy) > 12) stop(); if (!g || e.pointerId !== g.id) return; const dx = (e.clientX - g.x) / z, dy = (e.clientY - g.y) / z; if (!g.m) { if (Math.abs(dx) + Math.abs(dy) < 3) return; g.m = 1; snap(); }
    const a = Y[g.k]; if (g.h) { a[0] = g.a[0]; a[1] = g.a[1]; if (ONE(g.k)) { const w = Math.max(16, Math.min(D.W - 2 - a[0], g.a[2] + dx)); a[2] = w; if (g.k === "p" && stuck()) { const r = w / g.a[2]; a[3] = Math.min(D.H - 2 - a[1], g.a[3] * r); a[4] = g.f * r; Y.s[4] = Math.max(8, g.s * r); } else { a[4] = Math.min((g.f * w) / g.a[2], most(g.k, D.H - 2 - a[1])); a[3] = need(g.k, a[4]); } } else { a[2] = Math.min(D.W - 2 - a[0], g.a[2] + dx); a[3] = Math.min(D.H - 2 - a[1], Math.max(11, g.a[3] + dy)); a[4] = Math.max(9, Math.min(g.a[4] * Math.max(1, Math.min(a[2] / g.a[2], a[3] / g.a[3])), most(g.k, a[3]))); } } // (كبر بالاتجاهين = الخط بيكبر معو)
   
    else { a[0] = g.a[0] + dx; a[1] = g.a[1] + dy; const r = D.no[0] + D.no[2]; for (const c of [D.W / 2, ...(E.st === 1 ? [r + (D.W - r) / 2] : [])]) if (Math.abs(a[0] + a[2] / 2 - c) < 3) a[0] = c - a[2] / 2; } clamp(g.k); soon(); // (بيلزق بالنص إذا قرّب عليه)
  });
  for (const t of ["pointerup", "pointercancel"]) R.addEventListener(t, (e) => { stop(); if (g && e.pointerId === g.id) g = null; });
  R.addEventListener("keydown", (e) => { const t = e.target.closest("[data-ke]"), v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!t) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); E.view = 0; E.sel = t.dataset.ke; return panel(); } if (!v) return; e.preventDefault(); snap(); E.view = 0; E.sel = t.dataset.ke; Y[E.sel][0] += v[0]; Y[E.sel][1] += v[1]; clamp(E.sel); panel(); });
  let rw = innerWidth; const rs = () => { if (!R.isConnected) return removeEventListener("resize", rs); if (innerWidth !== rw) { rw = innerWidth; draw(); cards(); } }; addEventListener("resize", rs);
  all();
};
