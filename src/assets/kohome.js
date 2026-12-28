/* KO SPORT — أقسام صاحب المتجر بالرئيسية (28/12/2026: «كلشي بحسابي تبع توقعات وتمرين وهالقصص كلا حطا بالواجهة الرئيسية بشكل احترافي متناسب مع الصفحة الرئيسية، بالنهائي فقط، دون إظهار للزباين أو إعاقة فتح الموقع»).
   store.js (studioHome ← kohGo) بيحمّل هالملف بس بحسابو والنسخة النهائية شغّالة، وبعد ما ترسم الصفحة. البيانات من ‎/api/home/own‎ لحسابو بس.
   السرعة: آخر نسخة محفوظة بالجهاز (ko_koh) بتنرسم فوراً، والجديد بيجي بالخلفية وما بيعيد الرسم إلا إذا تغيّر شي. */
(function () {
  "use strict";
  let H, app, D = null, who = "", at = 0, busy = 0, tries = 0; const KEY = "ko_koh", shown = {};
  const esc = (s) => H.esc(s == null ? "" : s), auth = () => ({ authorization: "Bearer " + ((H.acct() || {}).token || "") }), phone = () => ((H.acct() || {}).account || {}).phone || "";
  const box = (k) => app.querySelector(`[data-koh="${k}"] [data-koh-b]`), num = (n) => H.num(n);

  const G1 = "#F5BA13", BLK = "radial-gradient(120% 150% at 85% 0%,rgba(245,186,19,.2),transparent 55%),linear-gradient(135deg,#0b0b0c,#18191c 60%,#0b0b0c)";
  const CSS = `
.koh-row{display:flex;gap:10px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;margin:0 -16px;padding:2px 16px 4px;scroll-padding-inline:16px}.koh-row::-webkit-scrollbar{display:none}
.koh button,.koh-pk button{font:inherit}.koh a{text-decoration:none}.koh [data-koh-b]{position:relative}
.koh-m{appearance:none;border:0;text-align:center;box-sizing:border-box;flex:0 0 258px;height:174px;scroll-snap-align:start;display:flex;flex-direction:column;justify-content:space-between;padding:12px 14px;border-radius:18px;color:#fff;cursor:pointer;background:${BLK};box-shadow:inset 0 0 0 1px rgba(245,186,19,.34);-webkit-tap-highlight-color:transparent;transition:transform .25s}
.koh-m:active,.koh-s:active,.koh-w:active,.koh-t:active,.koh-bd:active{transform:scale(.98)}
.koh-mh{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;line-height:1.4}.koh-mh b{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:600;color:#C9CBD6}.koh-mh i{flex:none;font-style:normal;font-weight:800;color:#FFD96B}
.koh-vs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:start;gap:6px}.koh-vs>em{align-self:center;margin-top:-18px;font:italic 900 15px 'Exo 2',var(--head);color:${G1}}
.koh-tm{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}.koh-tm b{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;font-size:13.5px;line-height:1.4;font-weight:800;overflow-wrap:anywhere}
.koh-lg{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;overflow:hidden;background:#fff;color:#111;font:800 15px/1 'Exo 2',var(--head)}.koh-lg img{display:block;width:36px;height:36px;object-fit:contain}.koh-lg.ph img{width:100%;height:100%;object-fit:cover;object-position:top}
.koh-mf{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;line-height:1.4;color:#C9CBD6;text-align:start}.koh-mf span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.koh-mf span b{color:#FFD96B}
.koh-cta{flex:none;font-style:normal;padding:6px 16px;border-radius:999px;background:${G1};color:#111;font-size:13px;font-weight:800;line-height:1.5}.koh-cta.ok{background:transparent;color:#FFD96B;box-shadow:inset 0 0 0 1.5px rgba(245,186,19,.7)}
.koh-all{flex-basis:132px;align-items:center;justify-content:center;gap:8px;font-weight:800;font-size:14px;line-height:1.5}.koh-all small{font-weight:600;font-size:12px;color:#C9CBD6}.koh-all svg{width:26px;height:26px;color:${G1}}
.koh-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.koh-w,.koh-t,.koh-s{box-sizing:border-box;min-width:0;background:#fff;border:1.5px solid #C9CBD6;border-radius:18px;color:#111;-webkit-tap-highlight-color:transparent;transition:transform .25s}
.koh-w{display:flex;flex-direction:column;gap:7px;padding:12px;min-height:118px}.koh-wt{display:flex;align-items:center;gap:9px;min-width:0}.koh-wt>span:last-child{min-width:0;display:flex;flex-direction:column;line-height:1.35}.koh-wt b{font-size:14px;font-weight:800}.koh-wt small{font-size:12px;color:#55585F}
.koh-w strong{font:italic 900 22px/1.1 'Exo 2',var(--head)}.koh-w strong i{font:600 12.5px var(--body);color:#55585F}.koh-w>small{font-size:12px;line-height:1.45;color:#55585F}
.koh-ic{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#2B2516,#0E0D0A 70%);color:#FFD96B}.koh-ic svg{width:22px;height:22px}
.koh-w .so-av{flex:none}.koh-bar{display:block;height:7px;border-radius:9px;background:#E9EAF0;overflow:hidden}.koh-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#B8860B,${G1})}
.koh-avs{display:flex;align-items:center;height:26px}.koh-avs .so-av{margin-inline-start:-7px;box-shadow:0 0 0 2px #fff}.koh-avs .so-av:first-child{margin-inline-start:0}
.koh-bd{position:relative;isolation:isolate;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:7px;height:178px;padding:14px 18px;border-radius:18px;color:#fff!important;background:${BLK};box-shadow:inset 0 0 0 1px rgba(245,186,19,.34);-webkit-tap-highlight-color:transparent;transition:transform .25s}
.koh-bd img{position:absolute;z-index:-1;inset-inline-end:4px;top:10px;height:226px;width:auto}.koh-bd b{font-size:22px;line-height:1.3;font-weight:900}.koh-bd p{margin:0;max-width:158px;font-size:13px;line-height:1.6;color:#C9CBD6}.koh-bd .koh-cta{margin-top:4px;padding:8px 20px;font-size:14px}
.koh-mus{gap:12px;margin-top:12px;padding-top:4px}.koh-mu{flex:0 0 68px;scroll-snap-align:start;display:flex;flex-direction:column;align-items:center;gap:6px;color:#111;font-size:12px;font-weight:700;line-height:1.35;text-align:center;-webkit-tap-highlight-color:transparent}
.koh-mu i{display:block;width:68px;height:68px;box-sizing:border-box;padding:2.5px;border-radius:50%;background:conic-gradient(from 210deg,#8A6500,${G1} 30%,#FFF1B8 45%,${G1} 60%,#8A6500);transition:transform .25s}.koh-mu:active i{transform:scale(.93)}.koh-mu img{display:block;box-sizing:border-box;width:100%;height:100%;border-radius:50%;border:2.5px solid var(--c-page-bg,#f1f2f7);background:#16161a;object-fit:cover}
.koh-tl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}.koh-t{display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 6px 11px;text-align:center}.koh-t b{font-size:13.5px;font-weight:800;line-height:1.4}.koh-t small{font-size:11.5px;line-height:1.4;color:#55585F}
.koh-s{appearance:none;padding:0;flex:0 0 232px;height:242px;scroll-snap-align:start;display:flex;flex-direction:column;overflow:hidden;text-align:start;cursor:pointer}.koh-si{position:relative;flex:none;display:block;height:122px;background:${BLK}}.koh-si>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.koh-si>svg{position:absolute;inset:0;margin:auto;width:44px;height:44px;color:${G1};opacity:.9}
.koh-si em{position:absolute;top:8px;inset-inline-start:8px;padding:3px 11px;border-radius:999px;background:rgba(11,11,12,.86);color:#FFD96B;font-style:normal;font-size:11.5px;font-weight:800;line-height:1.5}
.koh-s>b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:10px 12px 0;font-size:13.5px;font-weight:800;line-height:1.6}.koh-s>small{display:flex;align-items:center;gap:7px;margin:auto 12px 10px;font-size:11.5px;line-height:1.4;color:#55585F}.koh-s>small img{flex:none;width:18px;height:18px;border-radius:50%;object-fit:contain;background:#fff}
.koh-no{display:grid;place-items:center;gap:4px;height:174px;border-radius:18px;border:1.5px dashed #C9CBD6;color:#55585F;font-size:14px;text-align:center}
.koh-sk{flex:0 0 258px;height:174px;border-radius:18px;background:linear-gradient(100deg,#E4E6EE 30%,#F4F5F9 50%,#E4E6EE 70%) 0 0/220% 100%;animation:kohSk 1.3s linear infinite}@keyframes kohSk{to{background-position:-220% 0}}
.koh-pk{display:grid;gap:14px;padding-top:4px}.koh-pk .koh-vs{color:inherit}.koh-pk .koh-vs>em{margin-top:20px;color:#8A6500}.koh-pk .koh-lg{width:64px;height:64px;box-shadow:0 0 0 1px var(--line)}.koh-pk .koh-lg img{width:46px;height:46px}.koh-pk .koh-lg.ph img{width:100%;height:100%}.koh-pk .koh-tm b{-webkit-line-clamp:2;font-size:15px;min-height:21px;text-align:center}
.koh-pk>p{margin:0;font-size:13.5px;line-height:1.6;color:var(--muted);text-align:center}.koh-pk>p.er{color:#c62828;font-weight:700}html[data-theme=dark] .koh-pk>p.er{color:#ff7b82}html.sheet-lock :is(.kfin-fab,.fx-top){visibility:hidden}.koh-pk>p.er:empty{display:none}.koh-n{display:flex;align-items:center;gap:6px;margin-top:2px}.koh-n button{width:44px;height:44px;border:1.5px solid var(--line);border-radius:12px;background:transparent;color:inherit;font-size:22px;font-weight:700;line-height:1;cursor:pointer}.koh-n output{min-width:34px;font:italic 900 30px/1 'Exo 2',var(--head);text-align:center}
.koh-n input{width:96px;height:52px;box-sizing:border-box;border:1.5px solid var(--line);border-radius:12px;background:transparent;color:inherit;font:700 22px/1 'Exo 2',var(--head);text-align:center}
.koh-op{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.koh-op button{min-height:48px;padding:8px 6px;border:1.5px solid var(--line);border-radius:12px;background:transparent;color:inherit;font-size:14px;font-weight:700;line-height:1.35;cursor:pointer;overflow-wrap:anywhere}.koh-op button.on{border-color:${G1};background:${G1};color:#111}.koh-op[hidden]{display:none}
.koh-pk .btn{width:100%;min-height:50px}.koh-pk>a{justify-self:center;padding:6px;font-size:14px;font-weight:700;color:inherit;text-decoration:underline;text-underline-offset:4px}
.koh-sh .ks-post{border:0;box-shadow:none;margin:0 -18px 6px;border-radius:0}.koh-sh>.btn{width:100%;margin-top:4px}
.st-lux a.stl-go{cursor:pointer;text-decoration:none}
@media(min-width:900px){.koh-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;overflow:visible;margin:0;padding:0}.koh-row .koh-m:nth-child(n+8):not(.koh-all),.koh-row .koh-s:nth-child(n+5){display:none}.koh-m:hover,.koh-s:hover,.koh-w:hover,.koh-t:hover{transform:translateY(-2px)}.koh-two{gap:14px;margin-top:14px}.koh-bd{height:210px;padding:20px 28px}.koh-bd img{height:310px;inset-inline-end:26px}.koh-bd b{font-size:28px}.koh-bd p{max-width:380px;font-size:15px}
.koh-mus{display:flex;justify-content:space-between;gap:8px;margin-top:16px}.koh-mu:nth-child(n+14){display:none}.koh-tl{gap:14px;margin-top:16px}}
html[data-theme=dark] .koh-w,html[data-theme=dark] .koh-t,html[data-theme=dark] .koh-s{background:#1E2125;border-color:#33363B;color:#fff}html[data-theme=dark] :is(.koh-wt small,.koh-w>small,.koh-w strong i,.koh-t small,.koh-s>small,.koh-no){color:#A7ABB2}html[data-theme=dark] .koh-bar{background:#33363B}html[data-theme=dark] .koh-avs .so-av{box-shadow:0 0 0 2px #1E2125}html[data-theme=dark] .koh-mu{color:#fff}html[data-theme=dark] .koh-sk{background-image:linear-gradient(100deg,#1E2125 30%,#2A2E33 50%,#1E2125 70%)}html[data-theme=dark] .koh-no{border-color:#33363B}html[data-theme=dark] .koh-pk .koh-vs>em{color:${G1}}`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    cup: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>'), go: svg('<path d="m15 18-6-6 6-6"/>'),
    plan: svg('<path d="M9 4h6v3H9zM15 5.5h2.5A1.5 1.5 0 0 1 19 7v12.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5V7a1.5 1.5 0 0 1 1.5-1.5H9M9 12h6M9 16h4"/>'),
    mine: svg('<path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12"/>'), food: svg('<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.500 12.500V21M17 21v-7M17 14c-2 0-3-2.200-3-5.500S15.300 3 17 3z"/>'), lab: svg('<path d="M9.5 3h5M10.500 3v6L5.200 18.200A1.800 1.800 0 0 0 6.800 21h10.400a1.800 1.800 0 0 0 1.600-2.800L13.500 9V3M7.800 15h8.400"/>'),
  };

  // ---------- الوقت بتوقيت سوريا ----------
  const dk = (ms) => new Date(ms + 3 * 3600e3).toISOString().slice(0, 10), WD = ["الأحد", "الاتنين", "التلاتا", "الأربعا", "الخميس", "الجمعة", "السبت"];
  const MON = ["كانون التاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين التاني", "كانون الأول"];
  const hm = (ms) => { const d = new Date(ms + 3 * 3600e3), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`; };
  const day = (ms) => { const k = dk(ms), n = Date.now(), d = new Date(ms + 3 * 3600e3); return k === dk(n) ? "اليوم" : k === dk(n + 864e5) ? "بكرا" : ms - n < 6 * 864e5 ? WD[d.getUTCDay()] : d.getUTCDate() + " " + MON[d.getUTCMonth()]; };
  const when = (m) => day(m.at) + (m.dOnly ? "" : " " + hm(m.at)), dAr = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? +m[3] + " " + MON[+m[2] - 1] : ""; };

  // ---------- توقّع واربح ----------
  const fight = (m) => m.sport === "ufc" || m.sport === "boxing", score = (m) => m.sport === "football" || m.sport === "basketball";
  const METH = { ko: "بالضربة القاضية", sub: "بالإخضاع", dec: "بقرار الحكام", rtd: "بالانسحاب" };
  const pickT = (m) => { const v = m.mine; return !v ? "" : score(m) && v.sa !== undefined ? `<bdi dir="ltr">${v.sb} - ${v.sa}</bdi>` : v.k === "d" ? "تعادل" : esc(v.k === "a" ? m.a : m.b); }; // الفريق الأول عاليمين
  const pim = (u, w) => (/^https:\/\//.test(u) ? `/pimg?w=${w}&u=${encodeURIComponent(u)}` : u.replace(/^\/pimg\?u=/, `/pimg?w=${w}&u=`));
  const logo = (m, s) => { const u = m[s + "i"], f = fight(m), ini = esc(String(m[s] || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("")); return `<span class="koh-lg${f ? " ph" : ""}">${u ? `<img src="${esc(pim(u, f ? 208 : 116))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-ini="${ini}">` : ini}</span>`; };
  const vs = (m, x) => `<span class="koh-vs"><span class="koh-tm">${logo(m, "a")}<b>${esc(m.a)}</b>${x ? x("a") : ""}</span><em>VS</em><span class="koh-tm">${logo(m, "b")}<b>${esc(m.b)}</b>${x ? x("b") : ""}</span></span>`;
  const mCard = (m) => `<button type="button" class="koh-m" data-koh-m="${esc(m.id)}" aria-label="توقّع مباراة ${esc(m.a)} و${esc(m.b)}"><span class="koh-mh"><b>${esc(m.league)}</b><i>${esc(when(m))}</i></span>${vs(m)}<span class="koh-mf">${m.mine ? `<span>توقّعك: <b>${pickT(m)}</b></span><em class="koh-cta ok">عدّلو</em>` : `<span>${m.pts} نقطة للتوقّع الصح</span><em class="koh-cta">توقّع</em>`}</span></button>`;
  function pred() {
    const M = (D.m || []).filter((m) => m.at > Date.now()), me = D.me, i = me ? H.lvI(me.tot) : 0, c = H.LV[i], n = H.LV[i + 1];
    const prof = me ? `<a class="koh-w" href="#/me"><span class="koh-wt">${H.av(me.av, me.n, me.uid, 40)}<span><b>بروفايلي</b><small>${c[1]} ${c[2]}</small></span></span><strong>${num(me.tot)} <i>نقطة</i></strong><span class="koh-bar"><i style="width:${n ? Math.max(4, Math.min(100, Math.round(((me.tot - c[0]) / (n[0] - c[0])) * 100))) : 100}%"></i></span><small>${n ? `باقيلك ${num(n[0] - me.tot)} لتصير ${n[2]}` : "وصلت لأعلى مستوى"}</small></a>` : `<a class="koh-w" href="#/me"><span class="koh-wt">${H.av("", ((H.acct() || {}).account || {}).name, phone(), 40)}<span><b>بروفايلي</b><small>نقاطك ومستواك</small></span></span></a>`;
    const rank = `<a class="koh-w" href="#/rank"><span class="koh-wt"><span class="koh-ic">${IC.cup}</span><span><b>التصنيف العالمي</b></span></span><strong>${me && me.rank ? `<bdi dir="ltr">#${num(me.rank)}</bdi> <i>${D.of > 1 ? "من " + num(D.of) : "ترتيبك"}</i>` : "<i>لسا ما دخلت الترتيب</i>"}</strong><span class="koh-avs">${(D.top || []).map((x) => H.av(x.av, x.n, x.uid, 26)).join("")}</span></a>`;
    return `${M.length ? `<div class="koh-row">${M.map(mCard).join("")}<a class="koh-m koh-all" href="#/predict">${IC.go}شوف الكل<small>${H.cnt(D.mn || M.length, "مباراة وحدة", "مباراتين", "مباريات", "مباراة")}</small></a></div>` : D.m ? '<div class="koh-no">ما في مباريات قريبة هلق</div>' : '<div class="koh-no">ما قدرنا نجيب المباريات، بتبيّن لحالها كمان شوي</div>'}<div class="koh-two">${prof}${rank}</div>`;
  }
  // كبسة على مباراة: التوقّع بشباك من تحت بلا ما يطلع من الرئيسية (نفس قواعد صفحة التوقعات ونفس السيرفر)
  function pickSheet(m) {
    const v = { ...(m.mine || {}) }, foot = m.sport === "football", ok = m.sport === "ufc" ? ["ko", "sub", "dec"] : ["ko", "dec", "rtd"]; if (foot) { v.sa = v.sa ?? 0; v.sb = v.sb ?? 0; }
    const nm = (s) => (foot ? `<span class="koh-n"><button type="button" data-n="${s}" data-d="-1" aria-label="نقّص أهداف ${esc(m[s])}">−</button><output data-o="${s}">${v["s" + s]}</output><button type="button" data-n="${s}" data-d="1" aria-label="زيد أهداف ${esc(m[s])}">+</button></span>` : `<span class="koh-n"><input type="number" inputmode="numeric" min="0" max="300" placeholder="100" aria-label="نقاط ${esc(m[s])}" data-i="${s}" value="${v["s" + s] ?? ""}"></span>`);
    const p = m.pts, hint = foot ? `الفايز أو التعادل صح: ${p} نقطة، والنتيجة بالزبط: ${p * 2}` : m.sport === "basketball" ? `الفايز صح: ${p} نقطة، ونتيجة قريبة: ${p * 2}` : fight(m) ? `الفايز صح: ${p} نقطة، ومع طريقة الفوز: ${p * 2}` : `التوقّع الصح: ${p} نقطة`;
    const ops = [["a", m.a], ...(m.draw || fight(m) ? [["d", "تعادل"]] : []), ["b", m.b]];
    H.openSheet("شو توقّعك؟", `<div class="koh-pk"><p>${esc(m.league)} · ${esc(when(m))}</p>${vs(m, score(m) ? nm : null)}${score(m) ? "" : `<div class="koh-op" data-ops style="grid-template-columns:repeat(${ops.length},minmax(0,1fr))">${ops.map(([k, t]) => `<button type="button" data-k="${k}">${esc(t)}</button>`).join("")}</div>${fight(m) ? `<div class="koh-op" data-mts>${ok.map((k) => `<button type="button" data-t="${k}">${METH[k]}</button>`).join("")}</div>` : ""}`}<p>${hint}</p><p class="er" role="alert"></p><button type="button" class="btn btn-dark" data-ok>${m.mine ? "عدّل توقّعي" : "احفظ توقّعي"}</button><a href="#/predict" data-all>كل المباريات والإحصائيات</a></div>`, (w) => {
      const q = (s) => w.querySelector(s), er = (t) => (q(".er").textContent = t || "");
      const draw = () => { w.querySelectorAll("[data-k]").forEach((b) => b.classList.toggle("on", v.k === b.dataset.k)); w.querySelectorAll("[data-t]").forEach((b) => b.classList.toggle("on", v.m === b.dataset.t)); const t = q("[data-mts]"); if (t) t.hidden = !v.k || v.k === "d"; }; draw(); badImg(w);
      q(".koh-pk").addEventListener("click", async (e) => {
        const b = e.target.closest("button,a"); if (!b) return; er("");
        if (b.dataset.n) { const k = "s" + b.dataset.n; v[k] = Math.max(0, Math.min(30, (+v[k] || 0) + +b.dataset.d)); q(`[data-o="${b.dataset.n}"]`).textContent = v[k]; return; }
        if (b.dataset.k) { v.k = b.dataset.k; if (v.k === "d") delete v.m; draw(); return; } if (b.dataset.t) { v.m = b.dataset.t; draw(); return; }
        if (b.hasAttribute("data-all")) { H.closeSheet(); return; } if (!b.hasAttribute("data-ok")) return;
        let body = { id: m.id };
        if (score(m)) { if (!foot) for (const s of ["a", "b"]) v["s" + s] = q(`[data-i="${s}"]`).value; if (v.sa === "" || v.sb === "") return er("اكتب النتيجة للفريقين"); body.sa = +v.sa; body.sb = +v.sb; if (!m.draw && body.sa === body.sb) return er("ما في تعادل بهالمباراة، غيّر النتيجة"); }
        else { if (!v.k) return er("اختار مين بيربح"); if (fight(m) && v.k !== "d" && !v.m) return er("اختار كيف بيربح"); body.k = v.k; if (v.m) body.m = v.m; }
        b.disabled = true;
        try {
          const r = await fetch("/api/pred/pick", { method: "POST", headers: { "content-type": "application/json", ...auth() }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "ما انحفظ، جرّب كمان مرة");
          const x = (D.m || []).find((y) => y.id === m.id); if (x) x.mine = (j.match && j.match.mine) || body; keep(); try { localStorage.removeItem("ko_pred_c"); } catch {} H.closeSheet(); paint("pred"); H.toast("انحفظ توقّعك ✓");
        } catch (x) { er(/fetch|network/i.test(x.message) ? "النت ضعيف أو مقطوع، جرّب كمان مرة" : x.message); b.disabled = false; }
      });
    });
  }

  // ---------- قسم التمارين ----------
  const MU = [["Chest", "الصدر"], ["Back", "الظهر"], ["Shoulders", "الأكتاف"], ["Biceps", "الباي"], ["Triceps", "التراي"], ["Forearms", "الساعد"], ["Waist", "البطن"], ["Glutes", "المؤخرة", "Hips"], ["Quadriceps", "فخذ أمامي"], ["Hamstrings", "فخذ خلفي"], ["Calves", "السمانة"], ["Neck", "الرقبة"], ["Cardio", "كارديو"]];
  const tile = (h, ic, t, d) => `<a class="koh-t" href="${h}"><span class="koh-ic">${IC[ic]}</span><b>${t}</b><small>${d}</small></a>`;
  const gym = () => `<a class="koh-bd" href="#/build"><img src="/assets/brand/ko-body.svg?v=1" alt="" width="144" height="226" loading="lazy" decoding="async"><b>اعمل برنامجك</b><p>جاوب عالأسئلة وبيطلعلك برنامج تمرين وتغذية على قدّك</p><em class="koh-cta">ابدأ هلق</em></a>
    <div class="koh-row koh-mus">${MU.map(([k, t, f]) => `<a class="koh-mu" href="#/exlib/${k}"><i><img src="/assets/exl/m_${f || k}.webp?v=365" alt="" width="68" height="68" loading="lazy" decoding="async"></i>${t}</a>`).join("")}</div>
    <div class="koh-tl">${tile("#/exlib/programs", "plan", "برامج جاهزة", "بأيامها وتمارينها")}${tile("#/exlib/my", "mine", "برنامجي", "رتّبو بإيدك")}${tile("#/exlib/nutri", "food", "التغذية", "سعراتك وأكلك")}</div>`;

  // ---------- آخر الدراسات ----------
  const CAT = { nutrition: "تغذية رياضية", medicine: "طب رياضي", training: "تدريب وأداء" };
  const sPic = (s) => { const u = s.ph && s.ph.u; return /^p\d+$/.test(s.im || "") ? `/imgs/480/${s.im}` : u && /^https:\/\/images\.unsplash\.com\//.test(u) ? u + (u.includes("?") ? "&" : "?") + "fit=crop&crop=entropy&auto=format&q=70&ar=2:1&w=480" : ""; };
  const std = () => { const L = D.st || []; return L.length ? `<div class="koh-row">${L.map((s) => `<button type="button" class="koh-s" data-koh-s="${esc(s.id)}"><span class="koh-si">${IC.lab}${sPic(s) ? `<img src="${esc(sPic(s))}" alt="" loading="lazy" decoding="async">` : ""}<em>${esc(CAT[s.c] || CAT.training)}</em></span><b>${esc(s.t)}</b><small>${s.lg ? `<img src="/api/studies/logo?d=${encodeURIComponent(s.lg)}" alt="" loading="lazy">` : ""}<span>${esc([dAr(s.d), s.type].filter(Boolean).join(" · "))}</span></small></button>`).join("")}</div>` : '<div class="koh-no">الدراسات بتبيّن هون كمان شوي</div>'; };
  function stdSheet(s) { // نفس بطاقة صفحة الدراسات (gym.js)، مع التنبيه الصحي
    H.gymLoad().then(() => { if (!window.KOGym || !KOGym.post) { location.hash = "#/exlib/studies"; return; } H.openSheet("آخر الدراسات", `<div class="koh-sh">${KOGym.note}${KOGym.post(s)}<a class="btn btn-dark" href="#/exlib/studies" data-all>شوف كل الدراسات${D.sn ? ` (${num(D.sn)})` : ""}</a></div>`, (w) => { w.querySelector("[data-all]").onclick = () => H.closeSheet(); }); });
  }

  // ---------- الرسم والتحديث ----------
  const SK = { pred: `<div class="koh-row">${'<span class="koh-sk"></span>'.repeat(3)}</div><div class="koh-two"><span class="koh-sk" style="height:118px"></span><span class="koh-sk" style="height:118px"></span></div>`, std: `<div class="koh-row">${'<span class="koh-sk" style="flex-basis:232px;height:242px"></span>'.repeat(3)}</div>` };
  const badImg = (el) => el.querySelectorAll("img").forEach((im) => (im.onerror = () => { const t = im.dataset.ini; if (t) im.replaceWith(document.createTextNode(t)); else im.remove(); })); // صورة ما نزلت: الأحرف الأولى أو بلاها
  function paint(k) {
    const b = box(k); if (!b) return; const h = k === "gym" ? gym() : !D ? SK[k] : k === "pred" ? pred() : std(); if (b._h === h) return;
    const r = b.querySelector(".koh-row"), x = r ? r.scrollLeft : 0; b.innerHTML = b._h = h; badImg(b); if (x) { const n = b.querySelector(".koh-row"); if (n) n.scrollLeft = x; }
    if (D || k === "gym") b.style.minHeight = "";
  }
  const all = () => { for (const k of ["pred", "gym", "std"]) paint(k); };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ k: who, at, D })); } catch {} };
  async function load() {
    if (busy) return; busy = 1; const w = phone();
    try { const r = await fetch("/api/home/own", { headers: auth(), cache: "no-store" }); if (!r.ok) throw 0; const j = await r.json(); if (w !== phone()) return; if (D) for (const k of ["m", "me", "st"]) if (!j[k]) j[k] = D[k]; D = j; at = Date.now(); tries = 0; keep(); if (app.isConnected) all(); }
    catch { if (!D) { D = {}; all(); D = null; } if (tries++ < 6) setTimeout(() => { if (app.querySelector("[data-koh]")) load(); }, 4000 * tries); } finally { busy = 0; } // ما وصل: منجرّب لحالنا كمان شوي
  }
  function fill(h, a) {
    H = h; app = a; if (!document.getElementById("koh-css")) { const s = document.createElement("style"); s.id = "koh-css"; s.textContent = CSS; document.head.appendChild(s); }
    if (who !== phone()) { who = phone(); D = null; at = 0; try { const c = JSON.parse(localStorage.getItem(KEY) || "null"); if (c && c.k === who && c.D) { D = c.D; at = c.at || 0; } } catch {} }
    all(); if (Date.now() - at > 6e4) load();
    app.querySelectorAll("[data-koh]").forEach((s) => (s.onclick = (e) => { const m = e.target.closest("[data-koh-m]"), t = e.target.closest("[data-koh-s]"); if (m) { const x = (D.m || []).find((y) => y.id === m.dataset.kohM); if (x) pickSheet(x); } else if (t) { const x = (D.st || []).find((y) => y.id === t.dataset.kohS); if (x) stdSheet(x); } }));
    if (!shown.g) { shown.g = 1; const go = () => H.gymLoad(); "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 5000 }) : setTimeout(go, 3000); } // شباك الدراسة بيفتح فوراً
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && app && app.querySelector("[data-koh]")) { all(); if (Date.now() - at > 6e4) load(); } });
  window.KOHome = { fill };
})();
