/* KO SPORT — «بدها نظرتك» (صاحب المتجر 26/12/2026: «كلشي هيك خربطة أو ما عرفتو حطو بقائمة مخصصة بالموقع وعطيني تنبيه واتس وأنا بشوف… وأنا باخد القرار بالموقع»).
   store.js بيحمّل هالملف بس لما صاحب المتجر يفتح #/decide. السيرفر (decideApi) هوي يلي بيتأكّد مين فاتح، وبيحسب الخربطات، وبينفّذ القرار.
   ممنوع تنكتب أسماء منتجات هون: هالملف بيقدر يفتحو أي حدا، والريبو عام. */
(function () {
  "use strict";
  let H, app, root = null, S = null, at = 0, busy = 0, said = new Map(); // S = بيانات السيرفر · said = {مفتاح: [رقم القرار، شو صار]} لهالفتحة
  const $ = (q) => root.querySelector(q), $$ = (q) => Array.from(root.querySelectorAll(q)), esc = (s) => H.esc(s == null ? "" : s), live = (r) => !!(root && root.isConnected && (!r || r === root));
  const lat = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, "."), usd = (v) => `<bdi dir="ltr">$${+(+v).toFixed(2)}</bdi>`;
  const cnt = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `<bdi>${n}</bdi> ${n >= 3 && n <= 10 ? few : many}`);
  const T = {
    ask: ["سؤال إلك", "جوابك بينحفظ هون، ونحنا مننفّذو."],
    lira: ["أسعار مكتوبة بالليرة", "الموقع عم يحسبها دولار، وهيك بيشوفها التاجر. المقترح بالدولار جاهز بالخانة: عدّلو إذا بدك، واحفظ."],
    dup: ["نفس المنتج نازل مرتين", "اختار يلي بدك يضل. التاني بينخفى عن الزباين، ورابطو بيفتح يلي ضل."],
    price: ["سعر بدو نظرة", ""],
    opt: ["خيارات مكررة أو ملزّقة", "الزبون عم يشوف نفس الزر أكتر من مرة، أو كم قياس بزر واحد."],
    name: ["اسم بدو نظرة", ""],
    img: ["منتج بلا صورة", ""],
    cat: ["منتج بلا قسم واضح", "هدول ضايعين بقسم عام. اختار قسم كل واحد، وبينتقل فوراً."],
  };

  const CSS = `.dcd{max-width:820px;margin:0 auto}.dcd-note{color:var(--muted);font-size:14.5px;line-height:1.65;margin:0 0 18px;max-width:62ch}
.dcd-s{margin:0 0 30px}.dcd-h{display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;margin:0 0 4px}.dcd-h h2{margin:0;font-size:20px;line-height:1.4}.dcd-h h2 i{font-style:normal;font-weight:600;color:var(--muted);font-size:17px;margin-inline-start:7px}.dcd-s>p{margin:0 0 12px;color:var(--muted);font-size:14px;line-height:1.6;max-width:62ch}
.dcd-lb{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:15px}.dcd-l{display:grid;gap:10px;margin-top:10px}.dcd-c{min-width:0;padding:14px;border-radius:16px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));box-shadow:0 0 0 1px var(--line)}
.dcd-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(min-width:701px){.dcd-two{grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:18px}}.dcd-p{display:flex;flex-direction:column;min-width:0}
.dcd-im{position:relative;display:block;width:100%;padding:100% 0 0;border:0;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px var(--line);cursor:zoom-in}.dcd-im img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain}
.dcd-n{display:block;margin:9px 0 2px;color:inherit;font-size:15px;font-weight:700;line-height:1.45;overflow-wrap:anywhere;text-decoration:none}a.dcd-n:hover{text-decoration:underline}.dcd-m{display:block;margin:0 0 10px;color:var(--muted);font-size:13.5px;line-height:1.55}
.dcd-p .btn{margin-top:auto;width:100%;min-height:48px;padding:10px}.dcd-r{display:grid;grid-template-columns:84px minmax(0,1fr);gap:4px 14px;align-items:start}.dcd-r .dcd-n{margin-top:0}@media(min-width:701px){.dcd-r{grid-template-columns:104px minmax(0,1fr)}}
.dcd-w{margin:0 0 10px;font-size:14.5px;line-height:1.55}.dcd-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.dcd-f input,.dcd-f select{flex:1 1 170px;min-width:0;box-sizing:border-box;min-height:46px;padding:9px 12px;font:inherit;font-size:16px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:inherit}.dcd-f input.pr{flex:0 1 118px;direction:ltr;text-align:left}
.dcd-f .btn{min-height:46px;padding:9px 18px;font-size:15.5px}.dcd-no{border:0;background:transparent;color:inherit;font:inherit;font-size:14.5px;font-weight:600;text-decoration:underline;text-underline-offset:4px;min-height:44px;padding:8px 6px;cursor:pointer}.dcd-two+.dcd-no{display:block;margin:8px auto 0}
.dcd-ch{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font-size:14px}.dcd-ch>span{color:var(--muted);min-width:46px}.dcd-ch b{padding:4px 11px;border-radius:9px;border:1px solid var(--line);font-weight:600;overflow-wrap:anywhere}.dcd-ch.new b{border-color:var(--green)}html[data-theme=dark] .dcd-ch.new b{border-color:#37d67a}
.dcd-er{flex-basis:100%;margin:0;color:var(--red);font-size:14px;font-weight:600}.dcd-er:empty{display:none}html[data-theme=dark] .dcd-er{color:#ff7b82}
.dcd-ok{display:flex;align-items:center;justify-content:space-between;gap:8px 14px;padding:11px 14px;border-radius:14px;font-size:14.5px;line-height:1.5;box-shadow:0 0 0 1px var(--line)}.dcd-ok span{min-width:0;overflow-wrap:anywhere}.dcd-ok span::before{content:"✓";color:var(--green);font-weight:800;margin-inline-end:7px}html[data-theme=dark] .dcd-ok span::before{color:#37d67a}.dcd-ok .dcd-no{flex:none;padding:4px}
.dcd-q{margin:0 0 6px;font-size:17px;font-weight:700;line-height:1.5}.dcd-qp{display:flex;gap:10px;margin:10px 0 12px;overflow-x:auto}.dcd-qp .dcd-p{flex:0 0 132px}.dcd-qx{margin:0 0 12px;font-size:15px;line-height:1.7;white-space:pre-line;overflow-wrap:anywhere}.dcd-f+.dcd-f{margin-top:9px}
.dcd-old{border-top:1px solid var(--line);padding-top:6px}.dcd-old summary{min-height:46px;display:flex;align-items:center;font-weight:700;font-size:16px;cursor:pointer}.dcd-old .dcd-ok{margin-top:8px}.dcd-old small{display:block;color:var(--muted);font-size:13px}.dcd-ws{display:flex;flex-wrap:wrap;gap:0 20px;margin:0 0 20px;font-size:15px}.dcd-ws b{flex-basis:100%;font-size:16px;margin-bottom:2px}.dcd-ws a{color:inherit;font-weight:600;min-height:44px;display:inline-flex;align-items:center;text-decoration:underline;text-underline-offset:4px}
.dcd [disabled]{opacity:.55;cursor:default}`;

  async function api(act, body) {
    const tok = (H.acct() || {}).token || "", ab = new AbortController(), t = setTimeout(() => ab.abort(), 30000); let r, j; // (الجواب لازم يوصل كامل: إذا انقطع بنصو = نت مقطوع، مو «جواب فاضي»)
    try { r = await fetch("/api/decide/" + act, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: JSON.stringify(body), signal: ab.signal } : { headers: { authorization: "Bearer " + tok }, cache: "no-store", signal: ab.signal }); j = await r.json().catch((e) => { if (r.ok) throw e; return {}; }); }
    catch (e) { throw new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"); } finally { clearTimeout(t); }
    if (!r.ok) throw Object.assign(new Error(j.error || "صار خطأ (" + r.status + ")"), { st: r.status }); return j;
  }

  // ---------- الرسم ----------
  const href = (p) => (p.q[0] === "w" ? "#/wholesale/" : "#/p/") + encodeURIComponent(p.q.slice(2));
  const im = (p, w) => (p.im ? `<button type="button" class="dcd-im" data-view="${esc(p.im)}" aria-label="كبّر صورة ${esc(p.n)}"><img loading="lazy" decoding="async" src="${esc(H.imgW(p.im, w))}" alt=""></button>` : '<span class="dcd-im"></span>');
  const info = (p, all) => [p.q[0] === "w" ? "جملة" : "", p.pr != null ? usd(p.pr) : "بلا سعر", all && p.ni ? cnt(p.ni, "صورة وحدة", "صورتين", "صور", "صورة") : "", all && p.op.length ? cnt(p.op.length, "خيار واحد", "خيارين", "خيارات", "خيار") : "", all && p.sd ? "انباع " + cnt(p.sd, "مرة", "مرتين", "مرات", "مرة") : "", p.st ? "" : "خالص"].filter(Boolean).join(" · ");
  const name = (p) => `<a class="dcd-n" href="${esc(href(p))}">${esc(p.n || "بلا اسم")}</a>`, btn = (act, t, cls, v) => `<button type="button" class="${cls || "btn btn-dark"}" data-do="${act}"${v == null ? "" : ` data-v="${esc(v)}"`}>${t}</button>`;
  const row = (x, p, body, more) => `<article class="dcd-c dcd-r" data-k="${esc(x.k)}">${im(p, 240)}<div>${name(p)}<small class="dcd-m">${info(p)}${more ? " · " + more : ""}</small>${body}<p class="dcd-er" role="alert"></p></div></article>`;
  const chips = (t, L, cls) => `<div class="dcd-ch ${cls || ""}"><span>${t}</span>${L.map((o) => `<b><bdi>${esc(o)}</bdi></b>`).join("")}</div>`;
  const V = {
    ask: (x) => `<article class="dcd-c" data-k="${esc(x.k)}"><p class="dcd-q">${esc(x.o.h)}</p>${x.o.x ? `<p class="dcd-qx">${esc(x.o.x)}</p>` : ""}${x.p.length ? `<div class="dcd-qp">${x.p.map((p) => `<div class="dcd-p">${im(p, 240)}${name(p)}<small class="dcd-m">${info(p)}</small></div>`).join("")}</div>` : ""}${x.o.ans.length ? `<div class="dcd-f">${x.o.ans.map((s) => btn("ans", esc(s), "", s)).join("")}</div>` : ""}<div class="dcd-f"><input type="text" maxlength="500" aria-label="جوابك" placeholder="${x.o.ans.length ? "أو اكتب جواب تاني" : "اكتب جوابك"}">${btn("ans", "ابعت", "btn btn-ghost")}</div><p class="dcd-er" role="alert"></p></article>`,
    dup: (x) => `<article class="dcd-c" data-k="${esc(x.k)}">${x.p[0].q[0] === "w" ? `<p class="dcd-w">بالجملة، ${x.o.m ? `ونفس رقم الموديل: <bdi>${esc(x.o.m)}</bdi>` : "وصورهن متل بعض"}. يلي ما بتختارو بينحذف، وفيك ترجّعو خلال يومين.</p>` : ""}<div class="dcd-two">${x.p.map((p) => `<div class="dcd-p">${im(p, 540)}${name(p)}<small class="dcd-m">${info(p, 1)}</small>${btn("keep", x.p.length > 2 ? "خلّي هاد بس" : "خلّي هاد", "", p.q)}</div>`).join("")}</div>${btn("no", x.p.length > 2 ? "هدول مختلفين، خلّيهن كلهن" : "هدول مختلفين، خلّي التنين", "dcd-no")}<p class="dcd-er" role="alert"></p></article>`,
    lira: (x) => row(x, x.p[0], `<p class="dcd-w">مكتوب <bdi dir="ltr">${(+x.o.c).toLocaleString("en-US")}</bdi> ليرة${x.o.n > 1 ? `، وإلو <bdi>${x.o.n}</bdi> أسعار: كلهن بيتصلّحو بنفس النسبة` : ""}</p><div class="dcd-f"><label class="dcd-lb">بالدولار <input class="pr" type="text" inputmode="decimal" dir="ltr" aria-label="السعر بالدولار" placeholder="$" value="${esc(x.o.s || "")}"></label>${btn("price", "احفظ")}${btn("no", "لأ، هوي بالدولار", "dcd-no")}</div>`),
    price: (x) => row(x, x.p[0], `<p class="dcd-w">${esc(x.o.x).replace(/\$[\d.,]*\d/g, (m) => `<bdi dir="ltr">${m}</bdi>`)}</p><div class="dcd-f"><input class="pr" type="text" inputmode="decimal" aria-label="السعر الجديد بالدولار" placeholder="$ السعر" value="${esc(x.o.s || "")}">${btn("price", "احفظ السعر")}${x.p[0].pr != null ? btn("no", "السعر صح", "dcd-no") : btn("hide", "خبّيه هلق", "dcd-no")}</div>`),
    opt: (x) => row(x, x.p[0], `${chips("هلق", x.o.was)}${chips("بيصيرو", x.o.s, "new")}<div class="dcd-f">${btn("fix", "صلّحها هيك")}${btn("no", "اتركها", "dcd-no")}</div>`),
    name: (x) => row(x, x.p[0], `<p class="dcd-w">${esc(x.o.x)}</p><div class="dcd-f"><input type="text" maxlength="110" aria-label="الاسم الصح" value="${esc(x.o.s)}">${btn("name", "احفظ الاسم")}${btn("no", "الاسم صح", "dcd-no")}</div>`),
    img: (x) => row(x, x.p[0], `<div class="dcd-f">${btn("hide", "خبّيه لحد ما نصوّرو")}${btn("no", "اتركو", "dcd-no")}</div>`),
    cat: (x) => row(x, x.p[0], `<div class="dcd-f"><select aria-label="القسم"><option value="">اختار القسم</option>${S.cats.map((c) => `<option value="${esc(c)}"${c === x.o.s ? " selected" : ""}>${esc(H.catLabel(c))}</option>`).join("")}</select>${btn("cat", "انقلو")}${btn("no", "اتركو هون", "dcd-no")}</div>`, "هلق بقسم: " + esc(x.o.c ? H.catLabel(x.o.c) : "بلا قسم")),
  };
  const okRow = (id, t, when) => `<div class="dcd-ok" data-ok="${esc(id)}"><span>${esc(t)}${when ? `<small>${esc(when)}</small>` : ""}</span><button type="button" class="dcd-no" data-undo="${esc(id)}">رجّعها</button></div>`;
  const view = (x) => { const d = said.get(x.k); try { return d ? okRow(d[0], d[1]) : (x.t === "ask" || x.p.length) && V[x.t] ? V[x.t](x) : ""; } catch (e) { return ""; } };
  const left = () => S.items.filter((x) => !said.has(x.k)), many = { opt: (L) => [L, `صلّحهن كلهن (${L.length})`], cat: (L) => { const Q = L.filter((x) => x.o.s); return [Q, `انقل المقترح (${Q.length})`]; }, name: (L) => { const Q = L.filter((x) => x.o.s && x.p[0] && x.o.s !== x.p[0].n); return [Q, `احفظ المقترح (${Q.length})`]; }, lira: (L) => { const Q = L.filter((x) => x.o.s); return [Q, `احفظهن كلهن (${Q.length})`]; } };
  const head = (t) => { const L = left().filter((x) => x.t === t), [Q, lb] = many[t] ? many[t](L) : [[], ""]; return `<h2>${T[t][0]}<i>${L.length ? `<bdi>${L.length}</bdi>` : "خلصو"}</i></h2>${Q.length > 1 ? `<button type="button" class="btn btn-ghost sm" data-all="${t}">${lb}</button>` : ""}`; };
  const foot = (t) => { const n = t === "ask" ? 0 : left().filter((x) => x.t === t).length; return n > 3 ? `<button type="button" class="dcd-no" data-none="${t}">اتركهن كلهن متل ما هنن (${n})</button>` : ""; };
  const day = (ms) => { try { return new Date(ms).toLocaleDateString("ar-SY-u-nu-latn", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } };
  const only = () => { const t = decodeURIComponent((location.pathname + location.hash).split("/decide/")[1] || ""); return T[t] ? t : ""; }; // #/decide/lira = هالقائمة لحالها
  function paint() {
    const one = only(), n = left().length, on = new Set(S.items.map((x) => x.t)), old = S.done.filter((d) => ![...said.values()].some((v) => v[0] === d.id));
    const go = (k, h, a, t) => (k ? `<a href="${h}"><span>${cnt(k, ...a)} ${t}</span></a>` : ""), PR = ["منتج واحد", "منتجين", "منتجات", "منتج"], more = go(S.ws.np, "#/wholesale/~np", PR, "بالجملة بلا سعر") + go(S.ws.wa, "#/wholesale/~wa", PR, "من الواتساب") + go(S.ws.cv, "#/exlib/covers", ["صورة وحدة", "صورتين", "صور", "صورة"], "بالبرامج فيها بنات"); // قوائم إلها صفحاتها
    app.innerHTML = `<div class="dcd" data-dcd><div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/account">حسابي</a></div><h1 class="page-title">${one ? T[one][0] : "بدها نظرتك"}</h1>
<p class="dcd-note">${one ? (on.has(one) ? "عدّل واحفظ. كلشي بيتغيّر عالموقع فوراً، وفيك ترجع عنو. هالصفحة إلك بس." : "ما ضل ولا شي بهالقائمة ✓") : n ? "كل خربطة أو شي مو واضح بينزل هون. قرارك بيتنفّذ عالموقع فوراً، وفيك ترجع عنو. هالصفحة إلك بس." : "ما في شي ناطر قرارك هلق. منفحص المنتجات لحالنا كل كم ساعة، وإذا لقينا شي بيوصلك واتساب."}</p>
${Object.keys(T).filter((t) => on.has(t) && (!one || t === one)).map((t) => `<section class="dcd-s" data-t="${t}"><header class="dcd-h">${head(t)}</header>${T[t][1] ? `<p>${T[t][1]}</p>` : ""}<div class="dcd-l">${S.items.filter((x) => x.t === t).map((x) => `<div data-slot="${esc(x.k)}">${view(x)}</div>`).join("")}</div><footer>${foot(t)}</footer></section>`).join("")}
${one ? `<nav class="dcd-ws"><a href="#/decide"><span>كل القوائم ›</span></a></nav>` : more ? `<nav class="dcd-ws" aria-label="قوائم تانية ناطرة قرارك"><b>وكمان ناطرين قرارك:</b>${more}</nav>` : ""}
${old.length ? `<details class="dcd-old"><summary>آخر قراراتك</summary>${old.map((d) => okRow(d.id, d.t, day(d.at))).join("")}</details>` : ""}</div>`;
    root = app.firstElementChild;
  }
  // بعد القرار: البطاقة بتصير سطر «تم» بمكانها، بلا ما تنرسم الصفحة من جديد
  function tune(keys) { const ts = new Set(); for (const x of S.items) if (keys.includes(x.k)) { ts.add(x.t); const el = $(`[data-slot="${CSS_E(x.k)}"]`); if (el) el.innerHTML = view(x); } for (const t of ts) { const h = $(`[data-t="${t}"] .dcd-h`); if (h) h.innerHTML = head(t); const f = $(`[data-t="${t}"] footer`); if (f) f.innerHTML = foot(t); } }
  const CSS_E = (s) => String(s).replace(/["\\]/g, "\\$&"), err = (c, t) => { const e = c && c.querySelector(".dcd-er"); if (e) e.textContent = t || ""; else if (t) H.toast(esc(t)); };
  const lock = (on) => { busy = on; for (const b of $$("button[data-do],button[data-all],button[data-none],button[data-undo]")) b.disabled = !!on; };
  async function send(L, c) {
    if (busy) return; const r = root; lock(1); err(c, "");
    try { const j = await api("do", { L }); for (const x of j.res) if (x.id) said.set(x.k, [x.id, x.t]); else if (x.gone) S.items = S.items.filter((y) => y.k !== x.k); if (live(r)) { if (j.res.some((x) => x.gone)) paint(); else tune(j.res.map((x) => x.k)); } if (L.length > 1) H.toast("تم ✓"); at = 0; }
    catch (e) { if (live(r)) err(c, e.message); } if (live(r)) lock(0); busy = 0;
  }
  async function undo(id) {
    if (busy) return; const r = root; lock(1);
    try { const j = await api("undo", { id }), k = j.res[0].k, had = said.delete(k); H.toast("رجعت متل ما كانت"); at = 0; if (had && S.items.some((x) => x.k === k)) { if (live(r)) tune([k]); } else { S.done = S.done.filter((d) => d.id !== id); if (live(r)) await load(1); } }
    catch (e) { if (live(r)) H.toast(esc(e.message)); } if (live(r)) lock(0); busy = 0;
  }
  function click(e) {
    const v = e.target.closest("[data-view]"); if (v) { H.openViewer([v.dataset.view], 0, ""); return; }
    const u = e.target.closest("[data-undo]"); if (u) { undo(u.dataset.undo); return; }
    const a = e.target.closest("[data-all]"); if (a) { const t = a.dataset.all, L = (many[t](left().filter((x) => x.t === t)))[0]; send(L.map((x) => (t === "opt" ? { k: x.k, act: "fix" } : { k: x.k, act: t === "lira" ? "price" : t, v: pick(x) })).filter((q) => t === "opt" || q.v), null); return; }
    const z = e.target.closest("[data-none]"); if (z) { if (!z.dataset.ok) { const was = z.textContent; z.dataset.ok = 1; z.textContent = "أكيد؟ اكبس كمان مرة"; setTimeout(() => { if (z.isConnected) { delete z.dataset.ok; z.textContent = was; } }, 4000); return; } send(left().filter((x) => x.t === z.dataset.none).slice(0, 200).map((x) => ({ k: x.k, act: "no" })), null); return; }
    const b = e.target.closest("[data-do]"); if (!b) return; const c = b.closest("[data-k]"), act = b.dataset.do; let val = b.dataset.v;
    if (val == null && ["ans", "name", "price", "cat"].includes(act)) { const f = c.querySelector(act === "cat" ? "select" : "input"); val = f.value.trim(); if (act === "price") val = lat(val).replace(/[^\d.]/g, "");
      if (!val || (act === "price" && !(+val > 0))) { err(c, { ans: "اكتب جوابك أول", name: "اكتب الاسم أول", price: "اكتب السعر بالدولار", cat: "اختار القسم أول" }[act]); f.focus(); return; } }
    send([{ k: c.dataset.k, act, v: val }], c);
  }
  const pick = (x) => { const el = $(`[data-k="${CSS_E(x.k)}"] select, [data-k="${CSS_E(x.k)}"] input`); return ((el && el.value) || "").trim(); }; // إذا غيّر الاقتراح بإيدو قبل ما يكبس «انقل المقترح»: منمشي على اختيارو
  async function load(force) {
    const r = root;
    try { const j = await api("list"); if (!live(r)) return; const same = S && !force && JSON.stringify(j.items.map((x) => x.k)) === JSON.stringify(S.items.filter((x) => !said.has(x.k)).map((x) => x.k)); at = Date.now(); if (same) { S.done = j.done; return; } S = j; said = new Map(); paint(); }
    catch (e) { if (live(r) && !S) { app.innerHTML = `<div class="empty" data-dcd><b>ما قدرنا نفتح الصفحة</b>${esc(e.message)}<button type="button" class="btn btn-dark" data-again style="margin-top:14px">جرّب كمان مرة</button></div>`; root = app.firstElementChild; } }
  }
  function open(h, el) {
    H = h; app = el; app.onchange = null; busy = 0;
    if (!document.getElementById("dcd-css")) { const s = document.createElement("style"); s.id = "dcd-css"; s.textContent = CSS; document.head.appendChild(s); }
    if (S && Date.now() - at < 10 * 60e3) paint(); else { S = null; said = new Map(); app.innerHTML = '<div class="dcd" data-dcd><div class="loading">جاري الفحص…</div></div>'; root = app.firstElementChild; }
    app.onclick = (e) => { if (e.target.closest("[data-again]")) { open(H, app); return; } if (live()) click(e); };
    app.onkeydown = (e) => { if (e.key !== "Enter" || e.target.tagName !== "INPUT" || !live()) return; const b = (e.target.closest(".dcd-f") || e.target.parentElement).querySelector("[data-do]"); if (b && !b.disabled) { e.preventDefault(); b.click(); } };
    load();
  }
  window.KODecide = { open };
})();
