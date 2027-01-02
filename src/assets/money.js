/* KO SPORT — دفتر المصاريف (صاحب المتجر 2/1/2027). store.js بيحمّل هالملف بس لما يفتح #/decide/money، والسيرفر (moneyApi) بيتأكّد إنو هوي.
   الأرقام نفسها بالسيرفر بس: ممنوع ينكتب هون أي رقم أو اسم خاص، الريبو عام. */
(function () {
  "use strict";
  let H, app, root = null, S = null, busy = 0, ask = "", msg = "", draft = "";
  const esc = (s) => H.esc(s == null ? "" : s), live = (r) => !!(root && root.isConnected && (!r || r === root));
  const num = (v) => (+v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 }), usd = (v) => `<bdi dir="ltr">${v < 0 ? "−" : ""}$${num(Math.abs(v))}</bdi>`, syp = (v) => `<bdi>${num(Math.round(v))} ل.س</bdi>`;
  const sum = (L, t) => Math.round(L.filter((x) => x.t === t).reduce((a, x) => a + x.u, 0) * 100) / 100;
  const MON = ["كانون التاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين التاني", "كانون الأول"], WD = ["الأحد", "الاتنين", "التلاتا", "الأربعا", "الخميس", "الجمعة", "السبت"];
  const monT = (m) => `${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}`, step = (m, n) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)).toISOString().slice(0, 7), dayT = (d) => (d === S.today ? "اليوم، " : "") + `${WD[new Date(d + "T00:00:00Z").getUTCDay()]} ${+d.slice(8)}/${+d.slice(5, 7)}`;
  const CSS = `.mny{max-width:760px;margin:0 auto}.mny-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 14px}.mny-nav h2{margin:0;font-size:20px}.mny-nav button{min-width:48px;min-height:48px;border:1px solid var(--line);border-radius:12px;background:transparent;color:inherit;font:700 22px/1 var(--body,inherit);cursor:pointer}.mny-nav button[disabled]{opacity:.35;cursor:default}
.mny-tot{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 16px}.mny-tot div{padding:14px 16px;border-radius:16px;background:var(--c-card-bg,var(--card));box-shadow:0 0 0 1px var(--line)}.mny-tot small{display:block;color:var(--muted);font-size:14px;margin-bottom:4px}.mny-tot b{font-size:25px;line-height:1.3}
.mny-add{display:flex;gap:8px;align-items:stretch;margin:0 0 8px}.mny-add textarea{flex:1;min-width:0;box-sizing:border-box;min-height:52px;padding:13px 14px;font:inherit;font-size:16px;line-height:1.5;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:inherit;resize:vertical}.mny-add .btn{min-height:52px;padding:10px 22px}
.mny-hint{margin:0 0 20px;color:var(--muted);font-size:14px;line-height:1.7}.mny-msg{white-space:pre-line;margin:0 0 16px;padding:13px 15px;border-radius:14px;box-shadow:0 0 0 1.5px var(--green);font-size:15px;line-height:1.7;overflow-wrap:anywhere}.mny-msg.er{box-shadow:0 0 0 1.5px var(--red)}.mny-msg.q{box-shadow:0 0 0 1.5px #c98a00}
.mny h3{margin:22px 0 8px;font-size:17px;display:flex;justify-content:space-between;gap:10px}.mny h3 span{color:var(--muted);font-weight:600;font-size:15px}.mny-l{border-radius:16px;box-shadow:0 0 0 1px var(--line);background:var(--c-card-bg,var(--card));overflow:hidden}.mny-r{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:9px 14px;border:0;border-top:1px solid var(--line);background:transparent;color:inherit;font:inherit;text-align:start;box-sizing:border-box}.mny-r:first-child{border-top:0}button.mny-r{cursor:pointer}
.mny-r>span{flex:1;min-width:0;overflow-wrap:anywhere;font-size:15.5px;line-height:1.45}.mny-r small{display:block;color:var(--muted);font-size:13.5px}.mny-r>b{flex:none;font-size:16px}.mny-r.in>b{color:var(--green)}html[data-theme=dark] .mny-r.in>b{color:#37d67a}
.mny-ed{display:flex;flex-wrap:wrap;gap:8px;padding:4px 14px 14px}.mny-ed select{flex:1 1 170px;min-height:46px;padding:8px 12px;font:inherit;font-size:16px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:inherit}.mny-ed button{min-height:46px;padding:8px 18px;border:1.5px solid var(--red);border-radius:12px;background:transparent;color:var(--red);font:600 15px/1.3 var(--body,inherit);cursor:pointer}.mny-ed button.on{background:var(--red);color:#fff}`;

  async function api(act, body) {
    const tok = (H.acct() || {}).token || "", ab = new AbortController(), t = setTimeout(() => ab.abort(), 30000); let r, j;
    try { r = await fetch("/api/money/" + act, body ? { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: JSON.stringify(body), signal: ab.signal } : { headers: { authorization: "Bearer " + tok }, cache: "no-store", signal: ab.signal }); j = await r.json().catch((e) => { if (r.ok) throw e; return {}; }); }
    catch (e) { throw new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"); } finally { clearTimeout(t); }
    if (!r.ok) throw new Error(j.error || "صار خطأ (" + r.status + ")"); return j;
  }
  const row = (x) => x.t === "no" ? `<button type="button" class="mny-r" data-i="${esc(x.i)}"><span>ما بعنا</span></button>${ed(x)}` : `<button type="button" class="mny-r ${x.t}" data-i="${esc(x.i)}" aria-expanded="${ask === x.i}"><span>${x.t === "in" ? "بعنا" : esc(x.c)}<small>${[x.n && x.n !== x.c ? esc(x.n) : "", x.s ? `${syp(x.s)}، الدولار ${num(x.r)}` : ""].filter(Boolean).join(" · ")}</small></span><b>${x.t === "in" ? "+" : ""}${usd(x.u)}</b></button>${ed(x)}`;
  const ed = (x) => (ask.replace("!", "") !== x.i ? "" : `<div class="mny-ed">${x.t === "out" ? `<select data-cat aria-label="الخانة">${[...new Set([x.c, ...S.cats])].map((c) => `<option${c === x.c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>` : ""}<button type="button" data-del class="${ask[0] === "!" ? "on" : ""}">${ask[0] === "!" ? "متأكد؟ احذف" : "احذف"}</button></div>`);
  function paint() {
    const L = S.L, out = sum(L, "out"), inn = sum(L, "in"), C = {}; for (const x of L) if (x.t === "out") C[x.c] = (C[x.c] || 0) + x.u; const D = [...new Set(L.map((x) => x.d))].sort().reverse(), cur = S.today.slice(0, 7);
    app.innerHTML = `<div class="mny" data-mny><div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/account">حسابي</a></div><h1 class="page-title">دفتر المصاريف</h1>
<div class="mny-nav"><button type="button" data-m="-1" aria-label="الشهر يلي قبلو">›</button><h2>${monT(S.m)}</h2><button type="button" data-m="1" aria-label="الشهر يلي بعدو"${S.m >= cur ? " disabled" : ""}>‹</button></div>
<div class="mny-tot"><div><small>مجموع المصروف</small><b>${usd(out)}</b></div><div><small>بعنا</small><b>${usd(inn)}</b></div>${inn ? `<div><small>المبيع ناقص المصروف</small><b>${usd(inn - out)}</b></div>` : ""}</div>
<form class="mny-add"><textarea name="t" rows="1" aria-label="اكتب المصروف" placeholder="أمبير محل 50 ألف">${esc(draft)}</textarea><button class="btn btn-dark"${busy ? " disabled" : ""}>سجّل</button></form>
<p class="mny-hint">أو ابعتها واتساب من رقمك لرقم البوت. السوري بيتحوّل على سعر المبيع بنشرة اليوم${S.rate ? `: <bdi>${num(S.rate)}</bdi>` : ""}، بلا زيادة.</p>
${msg ? `<div class="mny-msg ${msg[0] === "!" ? "er" : ""}" role="status">${esc(msg.replace(/^!/, "").replace(/\*/g, ""))}</div>` : S.pend.length ? `<div class="mny-msg q">${esc(S.pend[0].replace(/\*/g, ""))}</div>` : ""}
${!L.length ? `<div class="empty"><b>ما في شي مسجّل بهالشهر</b></div>` : `${out ? `<h3>وين راحو المصاري</h3><div class="mny-l">${Object.entries(C).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="mny-r"><span>${esc(c)}</span><b>${usd(v)}</b></div>`).join("")}<div class="mny-r"><span><b>المجموع كامل</b></span><b>${usd(out)}</b></div></div>` : ""}
${D.map((d) => { const Q = L.filter((x) => x.d === d), o = sum(Q, "out"), i = sum(Q, "in"); return `<h3>${dayT(d)}<span>${[o ? "مصروف " + usd(o) : "", i ? "مبيع " + usd(i) : ""].filter(Boolean).join(" · ")}</span></h3><div class="mny-l">${Q.slice().reverse().map(row).join("")}</div>`; }).join("")}`}</div>`;
    root = app.firstElementChild;
  }
  async function run(f) { if (busy) return; busy = 1; const r = root; try { const j = await f(); if (live(r)) { S = j; } } catch (e) { if (live(r)) msg = "!" + e.message; } busy = 0; if (live(r)) paint(); }
  function click(e) {
    const m = e.target.closest("[data-m]"); if (m) { msg = ask = ""; return void run(() => api("list?m=" + step(S.m, +m.dataset.m))); }
    if (e.target.closest("[data-del]")) { if (ask[0] !== "!") { ask = "!" + ask; return paint(); } const i = ask.slice(1); ask = msg = ""; return void run(() => api("del", { i, m: S.m })); }
    const r = e.target.closest("[data-i]"); if (r) { ask = ask.replace("!", "") === r.dataset.i ? "" : r.dataset.i; keep(); paint(); }
  }
  const keep = () => { const t = root && root.querySelector("textarea"); draft = t ? t.value : ""; };
  function open(h, el) {
    H = h; app = el; S = null; busy = 0; ask = msg = draft = ""; if (!document.getElementById("mny-css")) { const s = document.createElement("style"); s.id = "mny-css"; s.textContent = CSS; document.head.appendChild(s); }
    app.innerHTML = '<div class="mny" data-mny><div class="loading">جاري التحميل…</div></div>'; root = app.firstElementChild; const r = root;
    app.onclick = (e) => { if (e.target.closest("[data-again]")) return open(H, app); if (live() && S) click(e); };
    app.onchange = (e) => { if (live() && e.target.matches("[data-cat]")) { const i = ask.replace("!", ""), c = e.target.value; ask = msg = ""; run(() => api("cat", { i, c, m: S.m })); } };
    app.onsubmit = (e) => { if (!live() || !e.target.matches(".mny-add")) return; e.preventDefault(); keep(); const text = draft.trim(); if (!text || busy) return; const op = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), m = S.today.slice(0, 7); run(async () => { const j = await api("add", { text, op, m }); msg = j.say || ""; draft = ""; return j; }); };
    api("list").then((j) => { if (live(r)) { S = j; paint(); } }, (e) => { if (live(r)) { app.innerHTML = `<div class="empty" data-mny><b>ما قدرنا نفتح الصفحة</b>${esc(e.message)}<button type="button" class="btn btn-dark" data-again style="margin-top:14px">جرّب كمان مرة</button></div>`; root = app.firstElementChild; } });
  }
  window.KOMoney = { open };
})();
