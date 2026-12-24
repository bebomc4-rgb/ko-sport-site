/* KO SPORT — فرز البضاعة (صاحب المتجر 24/12/2026: «قسم كل البضاعة يلي بالموقع، جملة مع مفرق… وانتبه الفرز بس لإلي لازم يطلع»).
   store.js بيحمّل هالملف بس لما صاحب المتجر يفتح #/goods. السيرفر (goodsApi) هوي يلي بيتأكّد مين فاتح.
   ممنوع تنكتب أسماء الأقسام أو المورّدين هون: هالملف بيقدر يفتحو أي حدا، والريبو عام. الأسماء بتجي من السيرفر لصاحب المتجر بس. */
(function () {
  "use strict";
  const PK = "ko_gds", VK = "ko_gdsv", AGAIN = 180, WA = "منتجات الواتساب بتنحط لحالها بـ";
  // S = بيانات السيرفر · P = آخر تغييرات هالجهاز {منتج: [قسم، وقت، وقت ما انحفظ أو 0]} · V = شو مفتوح هلق · L = المنتجات المعروضة · sel = المحدّدين
  let H, app, root = null, S = null, V = null, P = {}, L = [], shown = 0, io = null, sel = new Set(), last = null, back = 0, fT = 0, busy = 0, again = 0, fails = 0, lastT = 0;
  const $ = (q) => root.querySelector(q), $$ = (q) => Array.from(root.querySelectorAll(q)), esc = (s) => H.esc(s), live = (r) => !!(root && root.isConnected && (!r || r === root));
  const rd = (st, k, d) => { try { return JSON.parse(window[st].getItem(k)) || d; } catch (e) { return d; } }, wr = (st, k, v) => { try { window[st].setItem(k, JSON.stringify(v)); } catch (e) {} };
  const saveP = () => wr("localStorage", PK, P), saveV = () => wr("sessionStorage", VK, V);
  const sec = () => Math.floor(Date.now() / 1000), now = () => sec() + (S ? S.off : 0);
  const lat = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const norm = (t) => lat(t).toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const num = (n) => `<bdi>${n.toLocaleString("en-US")}</bdi>`, items = (n) => (n === 1 ? "منتج واحد" : n === 2 ? "منتجين" : `${num(n)} ${n >= 3 && n <= 10 ? "منتجات" : "منتج"}`);
  const TY = { r: "مفرق", w: "جملة", b: "جملة ومفرق" };
  const IC = { lock: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>' };
  const ic = (k) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

  const CSS = `.gds{max-width:1100px;margin:0 auto}.gds-note{display:flex;gap:7px;align-items:center;color:var(--muted);font-size:14px;line-height:1.5;margin:0 0 14px}.gds-note svg{flex:none}
.gds-gs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(min-width:701px){.gds-gs{grid-template-columns:repeat(3,minmax(0,1fr))}}
.gds-gs button{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;min-height:56px;padding:8px 13px;border-radius:14px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));font:inherit;font-size:15px;font-weight:600;line-height:1.3;text-align:start;cursor:pointer}.gds-gs button b{font-weight:600;min-width:0;overflow-wrap:anywhere}.gds-gs button i{font-style:normal;font-weight:800;font-size:17px;flex:none}
.gds-gs button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card));border-color:transparent}
.gds-s{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;margin:2px 0 6px;font-size:14px;color:var(--muted)}.gds-lk{display:inline-flex;align-items:center;gap:6px;border:0;background:transparent;color:inherit;font:inherit;font-weight:600;text-decoration:underline;padding:10px 2px;cursor:pointer}.gds-s .bad{color:var(--red);font-weight:600}html[data-theme=dark] .gds-s .bad{color:#ff7b82}
.gds input,.gds select,.gds-nm input,.gds-nm select{font:inherit;font-size:16px;width:100%;box-sizing:border-box;min-height:48px;padding:10px 13px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink))}.gds input::placeholder,.gds-nm input::placeholder{color:var(--muted)}
.gds-f{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px}.gds-f [data-q]{grid-column:1/-1}.gds-seg{display:flex;border:1.5px solid var(--line);border-radius:12px;overflow:hidden;background:var(--c-card-bg,var(--card))}.gds-seg button{border:0;background:transparent;color:var(--c-card-fg,var(--ink));font:inherit;font-size:15px;font-weight:600;min-height:45px;padding:0 13px;cursor:pointer}.gds-seg button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card))}
@media(min-width:701px){.gds-f{grid-template-columns:minmax(0,1fr) auto minmax(0,260px)}.gds-f [data-q]{grid-column:auto}}
.gds-h{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:48px;margin:8px 0 4px}.gds-h b{font-size:16px}.gds-h button{flex:none;border:1px solid var(--line);border-radius:999px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));font:inherit;font-size:14px;font-weight:600;min-height:42px;padding:0 16px;cursor:pointer}
.gds-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px}@media(min-width:701px){.gds-l{grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}}
.gds-c{position:relative;display:flex;flex-direction:column;min-width:0;padding:0;border:0;border-radius:14px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));font:inherit;text-align:start;cursor:pointer;box-shadow:0 0 0 1px var(--line);touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.gds-im{position:relative;display:block;padding-top:100%;border-radius:14px 14px 0 0;overflow:hidden;background:#fff}.gds-im img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
.gds-c b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:6px 7px 0;font-size:12.5px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}.gds-c small{display:block;margin:1px 7px 7px;font-size:11.5px;line-height:1.45;color:var(--muted);overflow-wrap:anywhere}
.gds-c em{position:absolute;top:5px;right:5px;max-width:calc(100% - 10px);box-sizing:border-box;padding:2px 8px;border-radius:9px;background:rgba(17,17,17,.86);color:#fff;font-size:11.5px;font-style:normal;font-weight:600;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gds-c.mv .gds-im,.gds-c.mv b,.gds-c.mv small{opacity:.38}.gds-c.on{box-shadow:0 0 0 3px var(--green)}.gds-c.on::after{content:"✓";position:absolute;top:6px;left:6px;width:28px;height:28px;border-radius:50%;background:var(--green);color:#fff;font-size:17px;font-weight:800;line-height:28px;text-align:center}html[data-theme=dark] .gds-c.on{box-shadow:0 0 0 3px #37d67a}
.gds-act{position:sticky;bottom:0;z-index:96;margin:12px -8px 0;padding:10px 12px;border-radius:18px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));box-shadow:0 -4px 26px rgba(0,0,0,.24),0 0 0 1px var(--line)}html.sheet-lock .gds-act{display:none}
@media(max-width:900px){html[data-l-nav=on] .gds-act{bottom:calc(var(--bn-h,64px) + var(--bn-b,0px) + 6px + env(safe-area-inset-bottom))}}
.gds-act .h{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:40px;font-size:15px;line-height:1.4}.gds-act .h>span{min-width:0;overflow-wrap:anywhere}.gds-to{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gds-act .gds-to{margin-top:4px}@media(min-width:701px){.gds-act .gds-to{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}}
.gds-to button{min-width:0;min-height:48px;padding:6px 10px;border:0;border-radius:12px;background:var(--c-btn2-bg,#111);color:var(--c-btn2-fg,#fff);font:inherit;font-size:15px;font-weight:700;line-height:1.3;overflow-wrap:anywhere;cursor:pointer}.gds-to button.no{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px var(--line)}.gds-to button[aria-pressed=true]{box-shadow:0 0 0 3px var(--green)}
html[data-theme=dark] .gds-to button:not(.no){box-shadow:inset 0 0 0 1.5px var(--line)}html[data-theme=dark] .gds-to button[aria-pressed=true]{box-shadow:0 0 0 3px #37d67a}
.gds-nm{display:grid;gap:12px}.gds-nm label{display:grid;gap:5px;font-size:14px;font-weight:600}.gds-nm small{color:var(--muted);font-weight:400;line-height:1.5}.gds-nm .err{color:var(--red);font-weight:600;margin:0}.gds-nm .btn{min-height:50px}
.gds-big img{display:block;width:100%;height:min(36vh,340px);object-fit:contain;background:#fff;border-radius:14px}.gds-big p{margin:10px 0 12px;color:var(--muted);font-size:14px}.gds-big>a{display:block;text-align:center;padding:14px 0 4px;color:inherit;font-weight:600}`;

  async function api(act, body, bye) {
    const tok = (H.acct() || {}).token || "", ab = new AbortController(), t = setTimeout(() => ab.abort(), 25000), txt = body ? JSON.stringify(body) : ""; let r;
    try { r = await fetch("/api/goods/" + act, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: txt, signal: ab.signal, keepalive: !!bye && txt.length < 28000 } : { headers: { authorization: "Bearer " + tok }, cache: "no-store", signal: ab.signal }); }
    catch (e) { throw new Error("النت ضعيف أو مقطوع"); } finally { clearTimeout(t); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || "صار خطأ (" + r.status + ")"), { st: r.status }); return j;
  }

  // ---------- مين بأي قسم ----------
  const mine = (k) => { const p = P[k], s = S.map[k]; return p && (!s || p[1] >= s[1]) ? p[0] : s ? s[0] : ""; }; // يلي اختارو صاحب المتجر بإيدو (الأحدث بين هالجهاز والسيرفر)
  const gOf = (x) => { const v = mine(x.k); if (v) return S.nm.has(v) ? v : ""; return x.wa && S.nm.has(S.cfg.wa) ? S.cfg.wa : ""; }; // «-» = بلا فرز بالقصد
  const nameOf = (g) => S.nm.get(g) || "بلا فرز", F = () => V.f[V.g] || (V.f[V.g] = { t: "", c: "", q: "" }), here = (x) => V.g === "*" || gOf(x) === V.g;
  function build(j) {
    const s = { off: (+j.now || sec()) - sec(), cfg: { g: (j.cfg && j.cfg.g) || [], wa: (j.cfg && j.cfg.wa) || "" }, map: j.map || {} }, col = new Intl.Collator("ar", { numeric: true });
    s.items = (j.items || []).map(([k, n, im, t, c, mod, wa, fl]) => {
      const x = { k, n: n || "", im, t, mod, wa, fl, cs: [] }, cn = []; // cs = أقسامو بالموقع (بنفس تقسيم المفرق والجملة)
      if (t !== "w") { x.cs.push(["r|" + (c || "بدون قسم"), H.catLabel(c || "بدون قسم"), 0]); cn.push(c); }
      if (t !== "r") { const [m, b] = H.wsCat({ name: n }).split("_"), sc = H.wsSecOf(m), sn = sc && H.wsSubName(sc, b); x.cs.push(["w|" + m, sc ? sc.name : m, 0]); if (sn) x.cs.push(["w|" + m + "_" + b, sn, 1]); }
      x.o = x.cs[x.cs.length - 1][1]; x.h = norm([x.n, mod].concat(x.cs.map((q) => q[1]), cn).join(" ")); return x;
    }).sort((a, b) => col.compare(a.o, b.o) || col.compare(a.n, b.n)); // المتشابهين جنب بعض: أسهل للفرز
    s.nm = new Map(s.cfg.g.map((g) => [g.k, g.n])); return s;
  }
  // تغييرات هالجهاز يلي السيرفر لسا ما بيعرفها بتنبعت من جديد، ويلي وصلت من زمان بتنشال من الجهاز
  function merge() { let un = 0; for (const k of Object.keys(P)) { const p = P[k], s = S.map[k]; if (s && s[1] >= p[1]) { if (!p[2] || sec() - p[2] > AGAIN) delete P[k]; } else { p[2] = 0; un = 1; } } saveP(); if (un) kick(300); }

  // ---------- الحفظ: فوراً بالجهاز، وبعد لحظة بالسيرفر ----------
  const stat = (t, bad) => { if (live() && $("[data-st]")) $("[data-st]").innerHTML = t ? `<span class="${bad ? "bad" : ""}">${esc(t)}</span>` : ""; };
  function kick(ms) { clearTimeout(fT); fT = setTimeout(() => flush(), ms == null ? 900 : ms); }
  async function flush(bye) {
    clearTimeout(fT); if (busy && !bye) { again = 1; return; }
    const t0 = sec(), set = {}; let un = 0; for (const k of Object.keys(P)) { const p = P[k]; if (!p[2]) un++; if (!p[2] || t0 - p[2] < AGAIN) set[k] = [p[0], p[1]]; }
    if (!un) return; busy = 1; stat("عم ينحفظ…");
    try { await api("set", { set }, bye); fails = 0; for (const k of Object.keys(set)) { const p = P[k]; if (p && !p[2] && p[0] === set[k][0] && p[1] === set[k][1]) p[2] = sec(); } saveP(); stat("محفوظ ✓"); }
    catch (e) { fails++; if (e.st === 401 || e.st === 403) stat(e.message, 1); else { stat("ما انحفظ لسا: " + e.message + ". عم نجرّب لحالنا", 1); kick(Math.min(60, 3 * fails) * 1000); } if (fails === 1 && live()) H.toast("النت ضعيف: الفرز محفوظ بجهازك، وبينبعت لحالو"); }
    busy = 0; if (again) { again = 0; kick(); }
  }
  addEventListener("online", () => { if (S) kick(200); });
  document.addEventListener("visibilitychange", () => { if (S && document.hidden) flush(1); });

  // حط منتجات بقسم («-» = بلا فرز). ما في إعادة رسم: كل بطاقة بتضل بمكانها وبيبيّن عليها وين راحت
  function assign(keys, g, undo) {
    const t = now(), was = keys.map((k) => [k, gOf(S.by.get(k)) || "-"]);
    for (const k of keys) P[k] = [g[k] || g, Math.max(t, ((S.map[k] || [])[1] || 0) + (S.map[k] && S.map[k][1] >= t ? 1 : 0)), 0];
    saveP(); sel.clear(); for (const el of $$("[data-k]")) if (keys.length > 200 || keys.includes(el.dataset.k)) tune(el);
    last = undo ? null : { was, g, n: keys.length }; clearTimeout(lastT); if (last) lastT = setTimeout(() => { last = null; if (live() && !sel.size) bar(); }, 60000);
    counts(); head(); bar(); kick();
  }

  // ---------- الرسم ----------
  const card = (x) => { const g = gOf(x), mv = V.g !== "*" && g !== V.g, on = sel.has(x.k), nt = [TY[x.t], x.mod, x.fl === "h" ? "مخفي" : x.fl === "i" ? "بصندوق الواتساب" : ""].filter(Boolean);
    return `<button type="button" class="gds-c${on ? " on" : ""}${mv ? " mv" : ""}" data-k="${esc(x.k)}" aria-pressed="${on}"><span class="gds-im">${x.im ? `<img loading="lazy" decoding="async" src="${esc(H.imgW(x.im, 240))}" alt="">` : ""}</span><b>${esc(x.n || "بلا اسم")}</b><small>${nt.map((q) => `<bdi>${esc(q)}</bdi>`).join(" · ")}</small>${mv || (V.g === "*" && g) ? `<em>${esc(nameOf(g))}</em>` : ""}</button>`; };
  function tune(el) { // بطاقة تغيّر قسمها: بمكانها، بلا ما تنعاد صورتها
    const x = S.by.get(el.dataset.k); if (!x) return; const g = gOf(x), mv = V.g !== "*" && g !== V.g, lb = mv || (V.g === "*" && g) ? nameOf(g) : ""; let em = el.querySelector("em");
    el.classList.toggle("mv", mv); el.classList.remove("on"); el.setAttribute("aria-pressed", false); if (!lb) { if (em) em.remove(); return; } if (!em) { em = document.createElement("em"); el.appendChild(em); } em.textContent = lb;
  }
  function counts() {
    const n = new Map(); for (const x of S.items) { const g = gOf(x); n.set(g, (n.get(g) || 0) + 1); }
    for (const b of $$("[data-g]")) { const g = b.dataset.g; b.querySelector("i").textContent = (g === "*" ? S.items.length : n.get(g) || 0).toLocaleString("en-US"); b.classList.toggle("on", g === V.g); b.setAttribute("aria-pressed", g === V.g); } return n;
  }
  function filters() { // أقسام الموقع الموجودة بهالقائمة وعدد كل وحدة
    const f = F(), n = new Map(); for (const x of S.items) if (here(x) && (!f.t || x.t === f.t || x.t === "b")) for (const [id, nm, sub] of x.cs) { if (f.t && id[0] !== f.t) continue; const c = n.get(id) || { nm, sub, n: 0 }; c.n++; n.set(id, c); }
    const E = [...n], opt = ([id, c]) => `<option value="${esc(id)}">${c.sub ? "— " : ""}${esc(c.nm)} (${c.n})</option>`, r = E.filter((e) => e[0][0] === "r").sort((a, b) => b[1].n - a[1].n), w = E.filter((e) => e[0][0] === "w"), wm = w.filter((e) => !e[1].sub).sort((a, b) => b[1].n - a[1].n);
    const wl = [].concat(...wm.map((e) => { const s = w.filter((q) => q[1].sub && q[0].startsWith(e[0] + "_")).sort((a, b) => b[1].n - a[1].n); return s.length > 1 ? [e, ...s] : [e]; })); if (f.c && !n.has(f.c)) f.c = "";
    $("[data-c]").innerHTML = `<option value="">كل أقسام الموقع</option>${r.length ? `<optgroup label="المفرق">${r.map(opt).join("")}</optgroup>` : ""}${wl.length ? `<optgroup label="الجملة">${wl.map(opt).join("")}</optgroup>` : ""}`; $("[data-c]").value = f.c; if (f.c && !$("[data-c]").value) { f.c = ""; $("[data-c]").value = ""; }
    $("[data-q]").value = f.q; for (const b of $$("[data-ty]")) { b.classList.toggle("on", b.dataset.ty === f.t); b.setAttribute("aria-pressed", b.dataset.ty === f.t); }
  }
  const left = () => L.filter(here); // يلي لسا بهالقسم (يلي انتقل بيضل مبيّن بس ما بينحسب)
  function head() {
    const A = left(), all = A.length && A.every((x) => sel.has(x.k)); $("[data-n]").innerHTML = A.length ? items(A.length) : L.length ? "خلصت هالقائمة" : "ما في منتجات"; const b = $("[data-all]"); b.hidden = !A.length || (V.g === "*" && !F().q && !F().c && !F().t); b.textContent = all ? "إلغاء الاختيار" : "اختار الكل"; b.dataset.all = all ? "0" : "1";
    $("[data-e]").hidden = !!L.length; if (!L.length) $("[data-e]").innerHTML = F().q || F().c || F().t ? "<b>ما لقينا شي</b>جرّب كلمة تانية أو شيل التصفية" : V.g === "" ? "<b>كل البضاعة مفروزة</b>ما ضل ولا منتج بلا فرز" : "<b>هالقسم فاضي</b>روح على «بلا فرز»، اختار المنتجات، وحطهن هون";
  }
  function bar() {
    const el = $("[data-act]"), n = sel.size; el.hidden = !n && !last; if (el.hidden) { el.innerHTML = ""; return; }
    if (n) el.innerHTML = `<div class="h"><span><b>${items(n)}</b> لوين؟</span><button type="button" class="gds-lk" data-clr>إلغاء</button></div><div class="gds-to">${S.cfg.g.filter((g) => g.k !== V.g).map((g) => `<button type="button" data-to="${g.k}">${esc(g.n)}</button>`).join("")}${V.g !== "" ? '<button type="button" class="no" data-to="-">بلا فرز</button>' : ""}</div>`;
    else el.innerHTML = `<div class="h"><span>${last.n > 1 ? "صارو" : "صار"} بـ «<b>${esc(nameOf(last.g))}</b>»: ${items(last.n)}</span><button type="button" class="gds-lk" data-undo>تراجع</button></div>`;
  }
  function more() {
    const A = L.slice(shown, shown + 60), m = $("[data-more]"); shown += A.length; $("[data-l]").insertAdjacentHTML("beforeend", A.map(card).join("")); m.hidden = shown >= L.length;
    if (!("IntersectionObserver" in window)) { if (!m.hidden) more(); return; }
    if (!io) io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && live() && shown < L.length) more(); }, { rootMargin: "0px 0px 1400px 0px" });
    io.disconnect(); if (!m.hidden) io.observe(m); // من جديد مع كل دفعة: إذا لسا قريب من آخر القائمة بيكمّل لحالو
  }
  function draw(deep) { // القائمة من جديد (قسم أو تصفية تانية). deep = راجع من صفحة منتج: نفس عدد البطاقات لحتى يرجع لمحلّو
    filters(); const f = F(), q = norm(f.q).split(" ").filter(Boolean); L = S.items.filter((x) => here(x) && (!f.t || x.t === f.t || x.t === "b") && (!f.c || x.cs.some((c) => c[0] === f.c)) && q.every((w) => x.h.includes(w)));
    shown = 0; $("[data-l]").innerHTML = ""; saveV(); do more(); while (shown < Math.min(deep || 0, L.length)); counts(); head(); bar();
  }
  function paint(deep) {
    S.by = new Map(S.items.map((x) => [x.k, x])); for (const k of [...sel]) if (!S.by.has(k)) sel.delete(k); if (V.g !== "" && V.g !== "*" && !S.nm.has(V.g)) V.g = ""; if (last && !S.nm.has(last.g) && last.g !== "-") last = null;
    const g = (k, n) => `<button type="button" data-g="${k}"><b>${esc(n)}</b><i></i></button>`, top = `<div class="crumbs"><a href="#/account">‹ حسابي</a></div><h1 class="page-title">فرز البضاعة</h1><p class="gds-note">${ic("lock")}<span>إلك بس: ولا زبون ولا تاجر ولا موظف بيشوف هالفرز.</span></p>`;
    if (!S.cfg.g.length) { app.innerHTML = `<div class="gds" data-gds>${top}<section class="acc-card"><h2>أسماء الأقسام</h2><div data-nm></div></section></div>`; root = app.firstElementChild; names($("[data-nm]")); return; }
    app.innerHTML = `<div class="gds" data-gds>${top}<div class="gds-gs">${g("", "بلا فرز")}${g("*", "كل البضاعة")}${S.cfg.g.map((x) => g(x.k, x.n)).join("")}</div>
      <div class="gds-s"><button type="button" class="gds-lk" data-names>${ic("edit")}غيّر الأسماء أو زيد قسم</button><span data-st role="status"></span></div>
      <div class="gds-f"><input type="search" data-q placeholder="دوّر بالاسم أو رقم الموديل" aria-label="دوّر بالاسم أو رقم الموديل" enterkeyhint="search"><div class="gds-seg">${[["", "الكل"], ["w", "جملة"], ["r", "مفرق"]].map(([k, n]) => `<button type="button" data-ty="${k}">${n}</button>`).join("")}</div><select data-c aria-label="قسم الموقع"></select></div>
      <div class="gds-h"><b data-n></b><button type="button" data-all="1">اختار الكل</button></div><div class="gds-l" data-l></div><div class="empty" data-e hidden></div><div class="loading" data-more hidden>جاري التحميل…</div><div class="gds-act" data-act hidden></div></div>`;
    root = app.firstElementChild; bind(); draw(deep);
  }

  function bind() {
    let qT = 0, hT = 0, sx = 0, sy = 0; const go = (f) => { Object.assign(F(), f); sel.clear(); draw(); };
    root.addEventListener("click", (e) => {
      const at = (q) => e.target.closest(q), c = at("[data-k]"), b = at("button");
      if (c) { const k = c.dataset.k, on = !sel.has(k); if (on) sel.add(k); else sel.delete(k); c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); head(); bar(); return; }
      if (!b) return; const d = b.dataset;
      if (d.to != null) assign([...sel], d.to); else if (d.g != null) { if (V.g !== d.g) { V.g = d.g; sel.clear(); last = null; draw(); } } else if (d.ty != null) go({ t: d.ty, c: "" });
      else if (d.all != null) { for (const x of left()) if (d.all === "1") sel.add(x.k); else sel.delete(x.k); for (const el of $$("[data-k]")) { const on = sel.has(el.dataset.k); if (on !== el.classList.contains("on")) { el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); } } head(); bar(); }
      else if (d.clr != null) { sel.clear(); for (const el of $$(".gds-c.on")) { el.classList.remove("on"); el.setAttribute("aria-pressed", false); } head(); bar(); }
      else if (d.undo != null && last) { const w = last.was, m = {}; for (const [k, g] of w) m[k] = g; assign(w.map((q) => q[0]), m, 1); }
      else if (d.names != null) H.openSheet("أسماء الأقسام", "", (x) => names(x));
    });
    $("[data-q]").addEventListener("input", (e) => { clearTimeout(qT); const v = e.target.value; qT = setTimeout(() => { if (live()) { const at = e.target.selectionStart; go({ q: v }); try { e.target.setSelectionRange(at, at); } catch (x) {} } }, 220); });
    $("[data-c]").addEventListener("change", (e) => go({ c: e.target.value }));
    // كبسة مطوّلة (أو يمين بالماوس) = الصورة كبيرة وخيارات هالمنتج لحالو
    const l = $("[data-l]"), off = () => clearTimeout(hT), big = (t) => { const c = t.closest && t.closest("[data-k]"), x = c && S.by.get(c.dataset.k); if (x) detail(x); return !!x; };
    // رفعة الإصبع بعد الكبسة المطوّلة ما لازم تنحسب كبسة (بتسكّر النافذة أو بتحدّد البطاقة)
    const eat = () => { const x = (e) => { e.stopPropagation(); e.preventDefault(); }, done = () => setTimeout(() => document.removeEventListener("click", x, true), 350); document.addEventListener("click", x, true); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, done, { once: true }); setTimeout(done, 5000); };
    l.addEventListener("pointerdown", (e) => { off(); if (e.button) return; sx = e.clientX; sy = e.clientY; hT = setTimeout(() => { if (live() && big(e.target)) eat(); }, 520); });
    l.addEventListener("pointermove", (e) => { if (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9) off(); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) l.addEventListener(t, off);
    l.addEventListener("contextmenu", (e) => { if (!e.target.closest("[data-k]")) return; e.preventDefault(); if (e.pointerType === "mouse" || e.button === 2) { off(); if (!document.querySelector("[data-sheet]")) big(e.target); } });
  }
  function detail(x) {
    const g = gOf(x), p = x.k.slice(2).replace(/~\d+$/, ""), href = x.t === "w" ? "#/wholesale/" + encodeURIComponent(p) : x.k[0] === "r" ? "#/p/" + encodeURIComponent(p) : "", b = (k, n) => `<button type="button" class="${k === "-" ? "no" : ""}" data-to="${k}" aria-pressed="${k === (g || "-")}">${esc(n)}</button>`;
    H.openSheet(x.n || "منتج", `<div class="gds-big">${x.im ? `<img src="${esc(H.imgW(x.im, 720))}" alt="">` : ""}<p>${[TY[x.t], x.mod && "موديل " + x.mod, x.cs[x.cs.length - 1][1]].filter(Boolean).map((q) => `<bdi>${esc(q)}</bdi>`).join(" · ")}</p><div class="gds-to">${S.cfg.g.map((q) => b(q.k, q.n)).join("")}${b("-", "بلا فرز")}</div>${href ? `<a href="${esc(href)}">افتح صفحة المنتج ›</a>` : ""}</div>`, (el) => {
      el.addEventListener("click", (e) => { const q = e.target.closest("[data-to]"); if (e.target.closest("a")) back = shown; if (!q) return; H.closeSheet(); if (q.dataset.to !== (g || "-")) assign([x.k], q.dataset.to); }); });
  }
  // أسماء الأقسام + مين بياخد منتجات الواتساب لحالو. بتنحفظ بالسيرفر بس
  function names(el) {
    const old = S.cfg.g, used = new Set(old.map((g) => g.k)), n = old.length ? counts() : new Map(); for (const k of Object.keys(S.map)) used.add(S.map[k][0]); for (const k of Object.keys(P)) used.add(P[k][0]);
    const free = "abcdefghijklmnopqrstuvwxyz".split("").filter((k) => !used.has(k)), rows = old.map((g) => [g.k, g.n]).concat(free.slice(0, old.length ? Math.min(2, 12 - old.length) : 4).map((k) => [k, ""]));
    el.innerHTML = `<form class="gds-nm">${rows.map(([k, v], i) => `<label>${v ? `القسم ${i + 1}` : old.length ? "قسم جديد" : `القسم ${i + 1}`}<input data-n="${k}" value="${esc(v)}" maxlength="40" autocomplete="off" placeholder="${v ? "" : "اكتب الاسم"}"></label>`).join("")}<label>${WA}<select data-gw></select><small>يلي وصل ويلي رح يوصل. وفيك تنقل أي منتج لقسم تاني.</small></label><p class="err" hidden></p><button class="btn btn-dark">احفظ</button></form>`;
    const f = el.querySelector("form"), I = Array.from(f.querySelectorAll("[data-n]")), w = f.querySelector("[data-gw]"), er = f.querySelector(".err"), fill = () => { const v = w.value || S.cfg.wa; w.innerHTML = '<option value="">ولا قسم</option>' + I.filter((x) => x.value.trim()).map((x) => `<option value="${x.dataset.n}">${esc(x.value.trim())}</option>`).join(""); w.value = v; if (w.selectedIndex < 0) w.value = ""; };
    fill(); f.addEventListener("input", (e) => { if (e.target !== w) fill(); });
    f.addEventListener("submit", async (e) => { e.preventDefault(); const say = (t) => { er.textContent = t; er.hidden = !t; }, b = f.querySelector(".btn"), g = I.map((x) => ({ k: x.dataset.n, n: x.value.trim().replace(/\s+/g, " ") })).filter((x) => x.n), gone = old.find((x) => !g.some((q) => q.k === x.k) && n.get(x.k)); say("");
      if (!g.length) return say("اكتب اسم قسم واحد عالقليلة"); if (gone) return say(`«${gone.n}» فيه منتجات. انقلهن لقسم تاني أول، وبعدين شيلو`);
      b.disabled = true; b.textContent = "عم ينحفظ…";
      try { const j = await api("cfg", { g, wa: w.value }); S.cfg = j.cfg; S.nm = new Map(S.cfg.g.map((q) => [q.k, q.n])); H.closeSheet(); if (live()) paint(); H.toast("انحفظت الأسماء"); }
      catch (x) { b.disabled = false; b.textContent = "احفظ"; say(x.message); } });
  }

  async function load() {
    const me = root; let j; try { j = await api("state"); if (!(j.items || []).length) throw new Error("ما وصلت المنتجات"); } catch (e) {
      if (!live(me)) return; if (S) { stat("آخر نسخة محفوظة: " + e.message, 1); return; }
      root.innerHTML = `<div class="empty"><b>ما قدرنا نفتح الفرز</b>${esc(e.message)}<div style="margin-top:14px"><button type="button" class="btn btn-dark" data-re>جرّب كمان مرة</button></div></div>`; $("[data-re]").onclick = () => { root.innerHTML = '<div class="loading">جاري التحميل…</div>'; load(); }; return; }
    const had = S; S = build(j); S.by = new Map(S.items.map((x) => [x.k, x])); merge(); if (!live(me)) return;
    const ae = document.activeElement;
    if (had && had.cfg.g.length && S.cfg.g.length && (sel.size || last || window.scrollY > 200 || document.querySelector("[data-sheet]") || (ae && root.contains(ae) && /INPUT|SELECT/.test(ae.tagName)))) { L = L.map((x) => S.by.get(x.k)).filter(Boolean); counts(); head(); } else paint(); // عم يفرز: ما منعيد الرسم تحت إيدو
  }
  function open(h, el) {
    H = h; app = el; app.onclick = app.onchange = null; sel = new Set(); last = null; P = rd("localStorage", PK, {}); V = rd("sessionStorage", VK, null); if (!V || !V.f) V = { g: "", f: {} };
    if (!document.getElementById("gds-css")) { const s = document.createElement("style"); s.id = "gds-css"; s.textContent = CSS; document.head.appendChild(s); }
    const deep = back; back = 0; if (S) paint(deep); else { app.innerHTML = '<div class="gds" data-gds><div class="loading">جاري التحميل…</div></div>'; root = app.firstElementChild; }
    load();
  }
  window.KOGoods = { open };
})();
