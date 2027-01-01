/* KO SPORT — فرز البضاعة (صاحب المتجر 24/12/2026: «قسم كل البضاعة يلي بالموقع، جملة مع مفرق… وانتبه الفرز بس لإلي لازم يطلع»).
   store.js بيحمّل هالملف بس لما صاحب المتجر يفتح #/goods. السيرفر (goodsApi) هوي يلي بيتأكّد مين فاتح.
   ممنوع تنكتب أسماء الأقسام أو المورّدين هون: هالملف بيقدر يفتحو أي حدا، والريبو عام. الأسماء بتجي من السيرفر لصاحب المتجر بس. */
(function () {
  "use strict";
  const PK = "ko_gds", VK = "ko_gdsv", AGAIN = 180, WA = "منتجات الواتساب بتنحط لحالها بـ", NOSUB = "لسا بلا فرز";
  // S = بيانات السيرفر · P = آخر تغييرات هالجهاز {منتج: [قسم، وقت، وقت ما انحفظ أو 0، القسم الجوّاني أو ""]} · V = شو مفتوح هلق · L = المنتجات المعروضة · sel = المحدّدين
  let H, app, root = null, S = null, V = null, P = {}, L = [], shown = 0, io = null, sel = new Set(), last = null, wide = 0, back = 0, fT = 0, busy = 0, again = 0, fails = 0, lastT = 0;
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
.gds-gs button{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;min-height:56px;padding:8px 13px;border-radius:14px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));font:inherit;font-size:15px;font-weight:600;line-height:1.3;text-align:start;cursor:pointer}.gds-gs button b{font-weight:600;min-width:0;overflow-wrap:anywhere}.gds-gs button i{font-style:normal;font-weight:800;font-size:17px;flex:none}.gds-gs button[hidden]{display:none}
.gds-sb{margin:12px 0 0;padding:12px;border-radius:18px;box-shadow:0 0 0 1px var(--line)}.gds-sb[hidden]{display:none}.gds-sb h2{margin:0 2px 9px;font-size:16px;line-height:1.4}@media(min-width:701px){.gds-sb .gds-gs{grid-template-columns:repeat(4,minmax(0,1fr))}}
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
.gds-c .pr{margin:auto 7px 0;padding-top:3px;font-size:14px;font-weight:800;line-height:1.45;overflow-wrap:anywhere}.gds-c .pr.no,.gds-dl .no{color:var(--red);font-weight:600}.gds-c .pr.no{font-size:12.5px}html[data-theme=dark] .gds-c .pr.no,html[data-theme=dark] .gds-dl .no{color:#ff7b82}.gds-go{display:inline-flex;margin:0 0 10px;min-height:46px;align-items:center}.gds-go[hidden]{display:none}.gds-tip{margin:0 0 10px;font-size:13.5px;line-height:1.5;color:var(--muted)}
.gds-c em{position:absolute;top:5px;right:5px;max-width:calc(100% - 10px);box-sizing:border-box;padding:2px 8px;border-radius:9px;background:rgba(17,17,17,.86);color:#fff;font-size:11.5px;font-style:normal;font-weight:600;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gds-c.mv .gds-im,.gds-c.mv b,.gds-c.mv small,.gds-c.mv .pr{opacity:.38}.gds-c.on{box-shadow:0 0 0 3px var(--green)}.gds-c.on::after{content:"✓";position:absolute;top:6px;left:6px;width:28px;height:28px;border-radius:50%;background:var(--green);color:#fff;font-size:17px;font-weight:800;line-height:28px;text-align:center}html[data-theme=dark] .gds-c.on{box-shadow:0 0 0 3px #37d67a}
.gds-act{position:sticky;bottom:0;z-index:96;margin:12px -8px 0;padding:10px 12px;border-radius:18px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));box-shadow:0 -4px 26px rgba(0,0,0,.24),0 0 0 1px var(--line)}html.sheet-lock .gds-act{display:none}
@media(max-width:900px){html[data-l-nav=on] .gds-act{bottom:calc(var(--bn-h,64px) + var(--bn-b,0px) + 6px + env(safe-area-inset-bottom))}}
.gds-act .h{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:40px;font-size:15px;line-height:1.4}.gds-act .h>span{min-width:0;overflow-wrap:anywhere}.gds-to{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.gds-act .gds-to{margin-top:4px}@media(min-width:701px){.gds-act .gds-to{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}}
.gds-to button{min-width:0;min-height:48px;padding:6px 10px;border:0;border-radius:12px;background:var(--c-btn2-bg,#111);color:var(--c-btn2-fg,#fff);font:inherit;font-size:15px;font-weight:700;line-height:1.3;overflow-wrap:anywhere;cursor:pointer}.gds-to small{display:block;font-size:12px;font-weight:500;line-height:1.3;opacity:.85}.gds-act .gds-to+.gds-to{margin-top:8px;padding-top:9px;border-top:1px solid var(--line)}
.gds-to button.no{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px var(--line)}.gds-to button[aria-pressed=true]{box-shadow:0 0 0 3px var(--green)}
html[data-theme=dark] .gds-to button:not(.no){box-shadow:inset 0 0 0 1.5px var(--line)}html[data-theme=dark] .gds-to button[aria-pressed=true]{box-shadow:0 0 0 3px #37d67a}
.gds-nm{display:grid;gap:12px}.gds-nm label{display:grid;gap:5px;font-size:14px;font-weight:600}.gds-nm small{color:var(--muted);font-weight:400;line-height:1.5}.gds-nm .err{color:var(--red);font-weight:600;margin:0}.gds-ns{display:grid;gap:7px;margin:8px 0 0;padding:0 12px 0 0;border-right:3px solid var(--line)}.gds-ns[hidden]{display:none}.gds-nm .btn{min-height:50px}
.gds-ph{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}.gds-ph::-webkit-scrollbar{display:none}.gds-ph button{position:relative;flex:0 0 100%;scroll-snap-align:start;padding:0;border:0;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px var(--line) inset;cursor:zoom-in}.gds-ph button:not(:only-child){flex-basis:87%}@media(min-width:701px){.gds-ph button:not(:only-child){flex-basis:calc(50% - 4px)}}
.gds-ph img{display:block;width:100%;height:min(38vh,360px);object-fit:contain}.gds-ph em{position:absolute;top:8px;right:8px;padding:3px 10px;border-radius:9px;background:rgba(17,17,17,.86);color:#fff;font-size:13px;font-style:normal;font-weight:600;line-height:1.5}
.gds-dl{display:grid;gap:5px;margin:12px 0}.gds-dl div{display:flex;gap:10px;font-size:15px;line-height:1.5}.gds-dl dt{flex:0 0 62px;color:var(--muted)}.gds-dl dd{margin:0;min-width:0;font-weight:600;overflow-wrap:anywhere}.gds-in{display:grid;gap:8px}.gds-in a{width:100%;min-height:52px;font-size:16px}.gds-big h3{margin:16px 0 9px;font-size:15px}`;

  async function api(act, body, bye) {
    const tok = (H.acct() || {}).token || "", ab = new AbortController(), t = setTimeout(() => ab.abort(), 25000), txt = body ? JSON.stringify(body) : ""; let r, j; // (الجواب لازم يوصل كامل: إذا انقطع بنصو = نت مقطوع، مو «جواب فاضي»)
    try { r = await fetch("/api/goods/" + act, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: txt, signal: ab.signal, keepalive: !!bye && txt.length < 28000 } : { headers: { authorization: "Bearer " + tok }, cache: "no-store", signal: ab.signal }); j = await r.json().catch((e) => { if (r.ok) throw e; return {}; }); }
    catch (e) { throw new Error("النت ضعيف أو مقطوع"); } finally { clearTimeout(t); }
    if (!r.ok) throw Object.assign(new Error(j.error || "صار خطأ (" + r.status + ")"), { st: r.status }); return j;
  }

  // ---------- مين بأي قسم ----------
  const mine = (k) => { const p = P[k], s = S.map[k]; return p && (!s || p[1] >= s[1]) ? [p[0], p[3] || ""] : s ? [s[0], s[2] || ""] : ["", ""]; }; // يلي اختارو صاحب المتجر بإيدو (الأحدث بين هالجهاز والسيرفر)
  const gOf = (x) => { const v = mine(x.k)[0]; if (v) return S.nm.has(v) ? v : ""; return x.wa && S.nm.has(S.cfg.wa) ? S.cfg.wa : ""; }; // «-» = بلا فرز بالقصد
  // أقسام جوّا القسم (v841، صاحب المتجر 25/12/2026: «لما فوت عليه… يكونو قسمين»). أي قسم ممكن يكون جوّاه لحد 6. وين المنتج (to) = "-" بلا فرز، أو "قسم" (لسا بلا فرز جوّاه)، أو "قسم/جوّاني"
  const subs = (g) => S.sb.get(g) || [], sOf = (x, g) => { const [v, q] = mine(x.k); return q && v === g && subs(g).some((z) => z.k === q) ? q : ""; };
  const toOf = (x) => { const g = gOf(x), q = g && sOf(x, g); return g ? g + (q ? "/" + q : "") : "-"; };
  const dest = (g) => (subs(g.k).length ? subs(g.k).map((q) => [g.k + "/" + q.k, q.n, g.n]) : [[g.k, g.n, ""]]); // أزرار «لوين؟» لقسم: يا هوي، يا الأقسام يلي جوّاه
  const nameOf = (to) => { const [g, q] = String(to).split("/"), z = q && subs(g).find((y) => y.k === q); return z ? (g === V.g ? z.n : z.n + " · " + S.nm.get(g)) : g === V.g && subs(g).length ? NOSUB : S.nm.get(g) || "بلا فرز"; };
  // شو مفتوح جوّا القسم: "" لسا بلا فرز، "*" الكل، أو قسم جوّاني. أول ما يفوت: يلي لسا بلا فرز، وإذا خلصو فأول قسم
  const sv = () => { const L = subs(V.g), v = V.s[V.g]; if (!L.length) return "*"; return v === "" || v === "*" || L.some((q) => q.k === v) ? v : (V.s[V.g] = S.items.some((x) => gOf(x) === V.g && !sOf(x, V.g)) ? "" : L[0].k); };
  const F = () => { const k = subs(V.g).length ? V.g + "/" + sv() : V.g; return V.f[k] || (V.f[k] = { t: "", c: "", q: "" }); }, here = (x) => { if (V.g === "*") return true; if (gOf(x) !== V.g) return false; const v = sv(); return v === "*" || sOf(x, V.g) === v; };
  const setCfg = (c) => { S.cfg = c; S.nm = new Map(c.g.map((g) => [g.k, g.n])); S.sb = new Map(c.g.map((g) => [g.k, g.s || []])); };
  function build(j) {
    const s = { off: (+j.now || sec()) - sec(), map: j.map || {} }, col = new Intl.Collator("ar", { numeric: true });
    s.items = (j.items || []).map(([k, n, im, t, c, mod, wa, fl, pr, og, at, ln]) => {
      const x = { k, n: n || "", im, t, mod, wa, fl, pr, og, at, ln: ln || [k.replace(/~\d+$/, "")], cs: [] }, cn = []; // cs = أقسامو بالموقع (بنفس تقسيم المفرق والجملة)
      if (t !== "w") { x.cs.push(["r|" + (c || "بدون قسم"), H.catLabel(c || "بدون قسم"), 0]); cn.push(c); }
      if (t !== "r") { const [m, b] = H.wsCat({ name: n }).split("_"), sc = H.wsSecOf(m), sn = sc && H.wsSubName(sc, b); x.cs.push(["w|" + m, sc ? sc.name : m, 0]); if (sn) x.cs.push(["w|" + m + "_" + b, sn, 1]); }
      x.o = x.cs[x.cs.length - 1][1]; x.h = norm([x.n, mod, String(mod || "").replace(/-/g, "")].concat(x.cs.map((q) => q[1]), cn).join(" ")); return x;
    }).sort((a, b) => col.compare(a.o, b.o) || col.compare(a.n, b.n)); // المتشابهين جنب بعض: أسهل للفرز
    S = s; setCfg({ g: (j.cfg && j.cfg.g) || [], wa: (j.cfg && j.cfg.wa) || "" });
  }
  // تغييرات هالجهاز يلي السيرفر لسا ما بيعرفها بتنبعت من جديد، ويلي وصلت من زمان بتنشال من الجهاز
  function merge() { let un = 0; for (const k of Object.keys(P)) { const p = P[k], s = S.map[k]; if (s && s[1] >= p[1]) { if (!p[2] || sec() - p[2] > AGAIN) delete P[k]; } else { p[2] = 0; un = 1; } } saveP(); if (un) kick(300); }

  // ---------- الحفظ: فوراً بالجهاز، وبعد لحظة بالسيرفر ----------
  const stat = (t, bad) => { if (live() && $("[data-st]")) $("[data-st]").innerHTML = t ? `<span class="${bad ? "bad" : ""}">${esc(t)}</span>` : ""; };
  function kick(ms) { clearTimeout(fT); fT = setTimeout(() => flush(), ms == null ? 900 : ms); }
  async function flush(bye) {
    clearTimeout(fT); if (busy && !bye) { again = 1; return; }
    const t0 = sec(), set = {}; let un = 0; for (const k of Object.keys(P)) { const p = P[k]; if (!p[2]) un++; if (!p[2] || t0 - p[2] < AGAIN) set[k] = [p[0], p[1], p[3] || ""]; }
    if (!un) return; busy = 1; stat("عم ينحفظ…");
    try { await api("set", { set }, bye); fails = 0; for (const k of Object.keys(set)) { const p = P[k]; if (p && !p[2] && p[0] === set[k][0] && p[1] === set[k][1] && (p[3] || "") === set[k][2]) p[2] = sec(); } saveP(); stat("محفوظ ✓"); }
    catch (e) { fails++; if (e.st === 401 || e.st === 403) stat(e.message, 1); else { stat("ما انحفظ لسا: " + e.message + ". عم نجرّب لحالنا", 1); kick(Math.min(60, 3 * fails) * 1000); } if (fails === 1 && live()) H.toast("النت ضعيف: الفرز محفوظ بجهازك، وبينبعت لحالو"); }
    busy = 0; if (again) { again = 0; kick(); }
  }
  addEventListener("online", () => { if (S) kick(200); });
  document.addEventListener("visibilitychange", () => { if (S && document.hidden) flush(1); });

  // حط منتجات بمكان (to، شوف toOf فوق). ما في إعادة رسم: كل بطاقة بتضل بمكانها وبيبيّن عليها وين راحت
  function assign(keys, to, undo) {
    const t = now(), was = keys.map((k) => [k, toOf(S.by.get(k))]);
    for (const k of keys) { const [g, q] = (to[k] || to).split("/"); P[k] = [g, Math.max(t, ((S.map[k] || [])[1] || 0) + (S.map[k] && S.map[k][1] >= t ? 1 : 0)), 0, q || ""]; }
    saveP(); sel.clear(); for (const el of $$("[data-k]")) if (keys.length > 200 || keys.includes(el.dataset.k)) tune(el);
    last = undo ? null : { was, g: to, n: keys.length }; clearTimeout(lastT); if (last) lastT = setTimeout(() => { last = null; if (live() && !sel.size) bar(); }, 60000);
    counts(); head(); bar(); kick();
  }

  // ---------- الرسم ----------
  // السعر (v842، صاحب المتجر 25/12/2026: «حط السعر، وإذا مو محطوط حط لا يوجد سعر»): بالدولار، ومتل ما بيبيّن بالموقع
  const usd = (v) => `<bdi dir="ltr">$${+(+v).toFixed(2)}</bdi>`, NOP = "لا يوجد سعر";
  const prices = (x) => { const { r, w, f } = x.pr || {}, two = x.t === "b"; return [w != null ? (two ? "جملة " : "") + (f ? "من " : "") + usd(w) : "", r != null ? (two ? "مفرق " : "") + usd(r) : ""].filter(Boolean).join(" · "); };
  const tag = (x) => { const to = toOf(x), mv = V.g !== "*" && !here(x); return [mv, mv || (V.g === "*" ? to !== "-" : sv() === "*" && to.includes("/")) ? nameOf(to) : ""]; }; // [انتقل من هون، الاسم يلي بيبيّن عالبطاقة]
  const card = (x) => { const [mv, lb] = tag(x), on = sel.has(x.k), nt = [TY[x.t], x.mod, x.fl === "h" ? "مخفي" : x.fl === "i" ? "بصندوق الواتساب" : ""].filter(Boolean);
    return `<button type="button" class="gds-c${on ? " on" : ""}${mv ? " mv" : ""}" data-k="${esc(x.k)}" aria-pressed="${on}"><span class="gds-im">${x.im ? `<img loading="lazy" decoding="async" src="${esc(H.imgW(x.im, 240))}" alt="">` : ""}</span><b>${esc(x.n || "بلا اسم")}</b><span class="pr${prices(x) ? "" : " no"}">${prices(x) || NOP}</span><small>${nt.map((q) => `<bdi>${esc(q)}</bdi>`).join(" · ")}</small>${lb ? `<em>${esc(lb)}</em>` : ""}</button>`; };
  function tune(el) { // بطاقة تغيّر قسمها: بمكانها، بلا ما تنعاد صورتها
    const x = S.by.get(el.dataset.k); if (!x) return; const [mv, lb] = tag(x); let em = el.querySelector("em");
    el.classList.toggle("mv", mv); el.classList.remove("on"); el.setAttribute("aria-pressed", false); if (!lb) { if (em) em.remove(); return; } if (!em) { em = document.createElement("em"); el.appendChild(em); } em.textContent = lb;
  }
  function counts() {
    const n = new Map(), m = new Map(), L = subs(V.g), v = sv(), fmt = (c) => (c || 0).toLocaleString("en-US"); for (const x of S.items) { const g = gOf(x); n.set(g, (n.get(g) || 0) + 1); if (L.length && g === V.g) { const q = sOf(x, g); m.set(q, (m.get(q) || 0) + 1); } }
    for (const b of $$("[data-sb]")) { const q = b.dataset.sb, c = q === "*" ? n.get(V.g) : m.get(q); b.querySelector("i").textContent = fmt(c); b.classList.toggle("on", q === v); b.setAttribute("aria-pressed", q === v); if (!q) b.hidden = !c && v !== ""; }
    for (const b of $$("[data-g]")) { const g = b.dataset.g; b.querySelector("i").textContent = (g === "*" ? S.items.length : n.get(g) || 0).toLocaleString("en-US"); b.classList.toggle("on", g === V.g); b.setAttribute("aria-pressed", g === V.g); }
  }
  function subBar() { const el = $("[data-sbs]"), L = subs(V.g), b = (k, n) => `<button type="button" data-sb="${k}"><b>${esc(n)}</b><i></i></button>`; el.hidden = !L.length; el.innerHTML = L.length ? `<h2>${esc(S.nm.get(V.g))}</h2><div class="gds-gs">${L.map((q) => b(q.k, q.n)).join("")}${b("", NOSUB)}${b("*", "الكل")}</div>` : ""; }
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
    { const a = $("[data-show]"), v = sv(), sb = subs(V.g).length > 0, n = V.g && V.g !== "*" && !(sb && v === "") ? S.items.filter((x) => here(x) && x.t !== "r").length : 0; a.hidden = !n; if (n) { a.setAttribute("href", "#/goods/show/" + V.g + (sb && v !== "*" ? "/" + v : "")); a.innerHTML = `<span>اعرض الجملة يلي هون للزباين (${num(n)}) ›</span>`; } } // (v868) صفحة gshow.js
    $("[data-e]").hidden = !!L.length; if (!L.length) $("[data-e]").innerHTML = F().q || F().c || F().t ? "<b>ما لقينا شي</b>جرّب كلمة تانية أو شيل التصفية" : V.g === "" ? "<b>كل البضاعة مفروزة</b>ما ضل ولا منتج بلا فرز" : subs(V.g).length ? (sv() === "" ? "<b>كلو مفروز</b>ما ضل ولا منتج بلا فرز بهالقسم" : `<b>هالقسم فاضي</b>روح على «${NOSUB}»، اختار المنتجات، وحطهن هون`) : "<b>هالقسم فاضي</b>روح على «بلا فرز»، اختار المنتجات، وحطهن هون";
  }
  const toBtn = ([to, n, sm]) => `<button type="button" data-to="${to}">${sm ? `<small>${esc(sm)}</small>` : ""}${esc(n)}</button>`;
  function bar() {
    const el = $("[data-act]"), n = sel.size; el.hidden = !n && !last; if (el.hidden) { el.innerHTML = ""; return; }
    if (n) { // قسم مقسوم من جوّا: أول شي أقسامو، والباقي بينفتح بكبسة (لحتى الشريط ما يغطّي المنتجات)
      const L = subs(V.g), v = sv(), out = [].concat(...S.cfg.g.filter((g) => g.k !== V.g).map(dest)).map(toBtn).join("") + (V.g !== "" ? '<button type="button" class="no" data-to="-">بلا فرز</button>' : "");
      el.innerHTML = `<div class="h"><span><b>${items(n)}</b> لوين؟</span><button type="button" class="gds-lk" data-clr>إلغاء</button></div>${L.length ? `<div class="gds-to">${L.filter((q) => q.k !== v).map((q) => toBtn([V.g + "/" + q.k, q.n, ""])).join("")}${v && v !== "*" ? `<button type="button" class="no" data-to="${V.g}">${NOSUB}</button>` : ""}</div>${wide ? `<div class="gds-to">${out}</div>` : '<button type="button" class="gds-lk" data-wide>انقلهن لقسم تاني</button>'}` : `<div class="gds-to">${out}</div>`}`;
    }
    else el.innerHTML = `<div class="h"><span>${last.n > 1 ? "صارو" : "صار"} بـ «<b>${esc(nameOf(last.g))}</b>»: ${items(last.n)}</span><button type="button" class="gds-lk" data-undo>تراجع</button></div>`;
  }
  function more() {
    const A = L.slice(shown, shown + 60), m = $("[data-more]"); shown += A.length; $("[data-l]").insertAdjacentHTML("beforeend", A.map(card).join("")); m.hidden = shown >= L.length;
    if (!("IntersectionObserver" in window)) { if (!m.hidden) more(); return; }
    if (!io) io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && live() && shown < L.length) more(); }, { rootMargin: "0px 0px 1400px 0px" });
    io.disconnect(); if (!m.hidden) io.observe(m); // من جديد مع كل دفعة: إذا لسا قريب من آخر القائمة بيكمّل لحالو
  }
  function draw(deep, enter) { // القائمة من جديد (قسم أو تصفية تانية). deep = راجع من صفحة منتج: نفس عدد البطاقات لحتى يرجع لمحلّو. enter = هلق فات عالقسم
    const f = F(), list = () => { filters(); const q = norm(f.q).split(" ").filter(Boolean); L = S.items.filter((x) => here(x) && (!f.t || x.t === f.t || x.t === "b") && (!f.c || x.cs.some((c) => c[0] === f.c)) && q.every((w) => x.h.includes(w))); };
    list(); if (enter && !L.length && (f.q || f.c || f.t)) { f.q = f.c = f.t = ""; list(); } // تصفية قديمة خلصت منتجاتها: ما منفرجيه قائمة فاضية
    shown = 0; $("[data-l]").innerHTML = ""; saveV(); subBar(); do more(); while (shown < Math.min(deep || 0, L.length)); counts(); head(); bar();
  }
  function paint(deep) {
    S.by = new Map(S.items.map((x) => [x.k, x])); for (const k of [...sel]) if (!S.by.has(k)) sel.delete(k); if (V.g !== "" && V.g !== "*" && !S.nm.has(V.g)) V.g = ""; if (last && !S.nm.has(last.g.split("/")[0]) && last.g !== "-") last = null;
    const g = (k, n) => `<button type="button" data-g="${k}"><b>${esc(n)}</b><i></i></button>`, top = `<div class="crumbs"><a href="#/account">‹ حسابي</a></div><h1 class="page-title">فرز البضاعة</h1><p class="gds-note">${ic("lock")}<span>إلك بس: ولا زبون ولا تاجر ولا موظف بيشوف هالفرز.</span></p>`;
    if (!S.cfg.g.length) { app.innerHTML = `<div class="gds" data-gds>${top}<section class="acc-card"><h2>أسماء الأقسام</h2><div data-nm></div></section></div>`; root = app.firstElementChild; names($("[data-nm]")); return; }
    app.innerHTML = `<div class="gds" data-gds>${top}<div class="gds-gs">${g("", "بلا فرز")}${g("*", "كل البضاعة")}${S.cfg.g.map((x) => g(x.k, x.n)).join("")}</div><section class="gds-sb" data-sbs hidden></section>
      <div class="gds-s"><button type="button" class="gds-lk" data-names>${ic("edit")}غيّر الأسماء أو زيد قسم</button><span data-st role="status"></span></div>
      <div class="gds-f"><input type="search" data-q placeholder="دوّر بالاسم أو رقم الموديل" aria-label="دوّر بالاسم أو رقم الموديل" enterkeyhint="search"><div class="gds-seg">${[["", "الكل"], ["w", "جملة"], ["r", "مفرق"]].map(([k, n]) => `<button type="button" data-ty="${k}">${n}</button>`).join("")}</div><select data-c aria-label="قسم الموقع"></select></div>
      <div class="gds-h"><b data-n></b><button type="button" data-all="1">اختار الكل</button></div><a class="btn btn-ghost sm gds-go" data-show hidden></a><p class="gds-tip">اضغط مطوّل على المنتج لتشوف مصدرو وتفوت عليه.</p><div class="gds-l" data-l></div><div class="empty" data-e hidden></div><div class="loading" data-more hidden>جاري التحميل…</div><div class="gds-act" data-act hidden></div></div>`;
    root = app.firstElementChild; bind(); draw(deep, 1);
  }

  function bind() {
    let qT = 0, hT = 0, sx = 0, sy = 0; const go = (f) => { Object.assign(F(), f); sel.clear(); draw(); };
    root.addEventListener("click", (e) => {
      const at = (q) => e.target.closest(q), c = at("[data-k]"), b = at("button");
      if (c) { const k = c.dataset.k, on = !sel.has(k); if (on) sel.add(k); else sel.delete(k); c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); head(); bar(); return; }
      if (!b) return; const d = b.dataset;
      if (d.to != null) assign([...sel], d.to); else if (d.g != null) { if (V.g !== d.g) { V.g = d.g; sel.clear(); last = null; wide = 0; draw(0, 1); } } else if (d.sb != null) { if (sv() !== d.sb) { V.s[V.g] = d.sb; sel.clear(); last = null; draw(0, 1); } } else if (d.wide != null) { wide = 1; bar(); } else if (d.ty != null) go({ t: d.ty, c: "" });
      else if (d.all != null) { for (const x of left()) if (d.all === "1") sel.add(x.k); else sel.delete(x.k); for (const el of $$("[data-k]")) { const on = sel.has(el.dataset.k); if (on !== el.classList.contains("on")) { el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); } } head(); bar(); }
      else if (d.clr != null) { sel.clear(); for (const el of $$(".gds-c.on")) { el.classList.remove("on"); el.setAttribute("aria-pressed", false); } head(); bar(); }
      else if (d.undo != null && last) { const w = last.was, m = {}; for (const [k, g] of w) m[k] = g; assign(w.map((q) => q[0]), m, 1); }
      else if (d.names != null) H.openSheet("أسماء الأقسام", "", (x) => names(x));
    });
    $("[data-q]").addEventListener("input", (e) => { clearTimeout(qT); const v = e.target.value; qT = setTimeout(() => { if (live()) { const at = e.target.selectionStart; go({ q: v }); try { e.target.setSelectionRange(at, at); } catch (x) {} } }, 220); });
    $("[data-c]").addEventListener("change", (e) => go({ c: e.target.value }));
    // كبسة مطوّلة (أو يمين بالماوس) = الصورة كبيرة وخيارات هالمنتج لحالو
    const l = $("[data-l]"), off = () => clearTimeout(hT); let dn = 0; // dn = الإصبع لسا عالشاشة
    // رفعة الإصبع بعد الكبسة المطوّلة ما لازم تنحسب كبسة (بتسكّر النافذة أو بتحدّد البطاقة)
    const eat = () => { const x = (e) => { if (Math.abs(e.clientX - sx) > 14 || Math.abs(e.clientY - sy) > 14) return; e.stopPropagation(); e.preventDefault(); }, done = () => setTimeout(() => document.removeEventListener("click", x, true), 350); document.addEventListener("click", x, true); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, done, { once: true }); setTimeout(done, 5000); };
    const press = (t) => { off(); const c = t.closest && t.closest("[data-k]"), x = c && S.by.get(c.dataset.k); if (!x || !live() || document.querySelector("[data-sheet]")) return; if (dn) { eat(); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} } detail(x); };
    l.addEventListener("pointerdown", (e) => { off(); if (e.button) return; dn = 1; sx = e.clientX; sy = e.clientY; hT = setTimeout(() => press(e.target), 520); });
    l.addEventListener("pointermove", (e) => { if (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9) off(); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) l.addEventListener(t, () => { dn = 0; off(); });
    // بعض الموبايلات (ومتصفح التطبيق) بتلغي اللمسة أول ما تنحسب كبسة مطوّلة وبتبعت contextmenu بس: قبل v842 ما كان يصير شي
    l.addEventListener("contextmenu", (e) => { if (!e.target.closest("[data-k]")) return; e.preventDefault(); press(e.target); });
  }
  // تفاصيل منتج (v842، صاحب المتجر: «إذا ضغطت مطوّل عليها أقدر فوت لأتأكد من مصدر المنتج»): الصورة الأصلية أول شي، السعر، الموديل، وزر بيفوّت على صفحتو
  function detail(x) {
    const at = toOf(x), b = ([k, n, sm]) => `<button type="button" class="${k === "-" ? "no" : ""}" data-to="${k}" aria-pressed="${k === at}">${sm ? `<small>${esc(sm)}</small>` : ""}${esc(n)}</button>`;
    const pics = [x.og && [x.og, "الصورة الأصلية"], x.im && [x.im, x.og ? "صورتو بالموقع" : ""]].filter(Boolean), c = x.pr && x.pr.c, row = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : "");
    const day = (t) => { const d = new Date(t * 1000); return `<bdi dir="ltr">${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}</bdi>`; }, page = (l) => `<a class="btn btn-dark" href="${esc((l[0] === "w" ? "#/wholesale/" : "#/p/") + encodeURIComponent(l.slice(2)))}">${x.ln.length > 1 ? (l[0] === "w" ? "فوت على صفحتو بالجملة ›" : "فوت على صفحتو بالمفرق ›") : "فوت على صفحة المنتج ›"}</a>`;
    H.openSheet(x.n || "منتج", `<div class="gds-big">${pics.length ? `<div class="gds-ph">${pics.map(([u, t], i) => `<button type="button" data-ph="${i}" aria-label="كبّر الصورة"><img src="${esc(H.imgW(u, 720))}" alt="${esc(t)}">${t ? `<em>${t}</em>` : ""}</button>`).join("")}</div>` : ""}
      <dl class="gds-dl">${row("السعر", (prices(x) || `<span class="no">${NOP}</span>`) + (c != null ? ` · سعرك ${usd(c)}` : ""))}${row("الموديل", x.mod && `<bdi>${esc(x.mod.replace(" · ", " · الأساسي "))}</bdi>`)}${row("القسم", [TY[x.t], x.cs[x.cs.length - 1][1], x.fl === "h" ? "مخفي عن الزباين" : ""].filter(Boolean).map(esc).join(" · "))}${row("وصل", x.wa && "من الواتساب" + (x.at ? " " + day(x.at) : "") + (x.fl === "i" ? "، ولسا بالصندوق" : ""))}</dl>
      <div class="gds-in">${x.ln.map(page).join("")}</div><h3>لوين بدك تحطو؟</h3><div class="gds-to">${[].concat(...S.cfg.g.map(dest)).map(b).join("")}${b(["-", "بلا فرز", ""])}</div></div>`, (el) => {
      el.addEventListener("click", (e) => { const q = e.target.closest("[data-to]"), ph = e.target.closest("[data-ph]"); if (ph) return view(pics.map((p) => p[0]), +ph.dataset.ph, x.n); if (e.target.closest("a")) back = shown || 1; if (!q) return; H.closeSheet(); if (q.dataset.to !== at) assign([x.k], q.dataset.to); }); });
  }
  function view(L, i, n) { // الصورة على كل الشاشة (بتتكبّر بإصبعين)، وزر الرجوع بيسكّرها هي بس وبيرجع لنافذة المنتج
    if (!H.openViewer) return; H.openViewer(L, i, n); const v = document.querySelector(".viewer:last-of-type"), x = v && v.querySelector(".v-close"); if (!x || !H.ovOpen) return; H.ovOpen("gdsv", () => x.click()); x.addEventListener("click", () => H.ovShut("gdsv"));
  }
  // أسماء الأقسام + مين بياخد منتجات الواتساب لحالو. بتنحفظ بالسيرفر بس
  function names(el) {
    const old = S.cfg.g, ABC = "abcdefghijklmnopqrstuvwxyz".split(""), used = new Set(old.map((g) => g.k)), full = new Set(), inn = {}, take = (g, q) => { used.add(g); (inn[g] = inn[g] || new Set()).add(q || ""); }; // full = الأماكن يلي فيها منتجات، inn = المفاتيح الجوّانية يلي انستعملت بكل قسم
    for (const x of S.items) { const to = toOf(x); full.add(to); full.add(to.split("/")[0]); } for (const v of Object.values(S.map)) take(v[0], v[2]); for (const v of Object.values(P)) take(v[0], v[3]);
    const free = ABC.filter((k) => !used.has(k)), rows = old.map((g) => [g.k, g.n]).concat(free.slice(0, old.length ? Math.min(2, 12 - old.length) : 4).map((k) => [k, ""]));
    const inner = (g) => { const L = subs(g), fr = ABC.filter((k) => !L.some((q) => q.k === k) && !(inn[g] && inn[g].has(k))).slice(0, L.length ? Math.min(1, 6 - L.length) : 2); return L.map((q) => [q.k, q.n]).concat(fr.map((k) => [k, ""])).map(([k, v]) => `<input data-sn="${g}" data-sk="${k}" value="${esc(v)}" maxlength="40" autocomplete="off" aria-label="قسم جوّاني" placeholder="${v ? "" : L.length ? "زيد قسم جوّاه" : "اسم القسم الجوّاني"}">`).join(""); };
    el.innerHTML = `<form class="gds-nm">${rows.map(([k, v], i) => `<div><label>${v ? `القسم ${i + 1}` : old.length ? "قسم جديد" : `القسم ${i + 1}`}<input data-n="${k}" value="${esc(v)}" maxlength="40" autocomplete="off" placeholder="${v ? "" : "اكتب الاسم"}"></label>${v ? `${subs(k).length ? "" : `<button type="button" class="gds-lk" data-sp="${k}">قسّمو من جوّا</button>`}<div class="gds-ns" data-ns="${k}"${subs(k).length ? "" : " hidden"}><small>الأقسام يلي جوّاه</small>${inner(k)}</div>` : ""}</div>`).join("")}<label>${WA}<select data-gw></select><small>يلي وصل ويلي رح يوصل. وفيك تنقل أي منتج لقسم تاني.</small></label><p class="err" hidden></p><button class="btn btn-dark">احفظ</button></form>`;
    const f = el.querySelector("form"), I = Array.from(f.querySelectorAll("[data-n]")), w = f.querySelector("[data-gw]"), er = f.querySelector(".err"), fill = () => { const v = w.value || S.cfg.wa; w.innerHTML = '<option value="">ولا قسم</option>' + I.filter((x) => x.value.trim()).map((x) => `<option value="${x.dataset.n}">${esc(x.value.trim())}</option>`).join(""); w.value = v; if (w.selectedIndex < 0) w.value = ""; };
    f.addEventListener("click", (e) => { const b = e.target.closest("[data-sp]"); if (!b) return; const x = f.querySelector(`[data-ns="${b.dataset.sp}"]`); b.remove(); x.hidden = false; x.querySelector("input").focus(); });
    fill(); f.addEventListener("input", (e) => { if (e.target !== w) fill(); });
    f.addEventListener("submit", async (e) => { e.preventDefault(); const say = (t) => { er.textContent = t; er.hidden = !t; }, b = f.querySelector(".btn"), cl = (x) => x.value.trim().replace(/\s+/g, " "), g = I.map((x) => ({ k: x.dataset.n, n: cl(x), s: Array.from(f.querySelectorAll(`[data-sn="${x.dataset.n}"]`)).map((q) => ({ k: q.dataset.sk, n: cl(q) })).filter((q) => q.n) })).filter((x) => x.n);
      const gone = old.find((x) => !g.some((q) => q.k === x.k) && full.has(x.k)) || [].concat(...old.map((x) => subs(x.k).filter((q) => full.has(x.k + "/" + q.k) && g.some((y) => y.k === x.k && !y.s.some((z) => z.k === q.k)))))[0]; say("");
      if (!g.length) return say("اكتب اسم قسم واحد عالقليلة"); if (gone) return say(`«${gone.n}» فيه منتجات. انقلهن لقسم تاني أول، وبعدين شيلو`);
      b.disabled = true; b.textContent = "عم ينحفظ…";
      try { const j = await api("cfg", { g, wa: w.value }); setCfg(j.cfg); H.closeSheet(); if (live()) paint(); H.toast("انحفظت الأسماء"); }
      catch (x) { b.disabled = false; b.textContent = "احفظ"; say(x.message); } });
  }

  async function load() {
    const me = root; let j; try { j = await api("state"); if (!(j.items || []).length) throw new Error("ما وصلت المنتجات"); } catch (e) {
      if (!live(me)) return; if (S) { stat("آخر نسخة محفوظة: " + e.message, 1); return; }
      root.innerHTML = `<div class="empty"><b>ما قدرنا نفتح الفرز</b>${esc(e.message)}<div style="margin-top:14px"><button type="button" class="btn btn-dark" data-re>جرّب كمان مرة</button></div></div>`; $("[data-re]").onclick = () => { root.innerHTML = '<div class="loading">جاري التحميل…</div>'; load(); }; return; }
    const had = S; build(j); S.by = new Map(S.items.map((x) => [x.k, x])); merge(); if (!live(me)) return;
    const ae = document.activeElement;
    if (had && had.cfg.g.length && S.cfg.g.length && (sel.size || last || window.scrollY > 200 || document.querySelector("[data-sheet]") || (ae && root.contains(ae) && /INPUT|SELECT/.test(ae.tagName)))) { L = L.map((x) => S.by.get(x.k)).filter(Boolean); if ($("[data-sbs]")) subBar(); counts(); head(); } else paint(); // عم يفرز: ما منعيد الرسم تحت إيدو
  }
  function open(h, el) {
    H = h; app = el; app.onclick = app.onchange = null; if (!back) sel = new Set(); last = null; P = rd("localStorage", PK, {}); V = rd("sessionStorage", VK, null); if (!V || !V.f) V = { g: "", f: {} }; if (!V.s) V.s = {}; wide = 0;
    if (!document.getElementById("gds-css")) { const s = document.createElement("style"); s.id = "gds-css"; s.textContent = CSS; document.head.appendChild(s); }
    const deep = back; back = 0; if (S) paint(deep); else { app.innerHTML = '<div class="gds" data-gds><div class="loading">جاري التحميل…</div></div>'; root = app.firstElementChild; }
    load();
  }
  window.KOGoods = { open };
})();
