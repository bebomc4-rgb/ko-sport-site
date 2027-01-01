/* KO SPORT — غلاف الكاشير السريع (v838، صاحب المتجر 24/12/2026: «فتح الكاشير جداً بطيء، بدي أسرع شي بالعالم»).
   /ar/branch وكل يلي تحتها كانت تحمّل المتجر كامل (0.5 ميغا وأكتر) قبل الكاشير. هلق السيرفر بيعطي cash.html: صفحة وحدة فيها branch.js والستايل جوّاها (build.mjs)،
   وsw.js بيحفظها بالجهاز، فبتنفتح بلا نت. هون بس يلي بيحتاجو branch.js من المتجر (H): الحساب، النوافذ، زر الرجوع، والروابط.
   جوّا تطبيق الأندرويد (WebView) السيرفر بيعطي المتجر العادي متل ما كان (الكاميرا ما بتشتغل هونيك، فبيفتح تبويب المتصفح على هالصفحة، شوف go.html). */
(function () {
  "use strict";
  window.__koC = +"__CASHV__" || 0; // (v912) رقم هالصفحة من محتواها (build.mjs)، ونفسو بـ /own.json إذا ما في أجدد
  const $ = (q) => document.querySelector(q), app = $("#app"), BASE = "/ar", nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOIMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Crect width='10' height='10' fill='%23ebe7df'/%3E%3C/svg%3E";
  const imgW = (u, w) => (/^\/img\/[a-z0-9]+$/.test(u || "") ? `/imgs/${w}${w <= 900 ? "q80" : ""}/${u.slice(5)}` : u || NOIMG); // متل store.js
  let tT; const toast = (html) => { const t = $("[data-toast]"); t.innerHTML = html; t.classList.add("show"); clearTimeout(tT); tT = setTimeout(() => t.classList.remove("show"), 3200); };

  // ---------- الحساب: نفس التخزين تبع المتجر (ko_acct + كوكي) ----------
  const ACK = "ko_acct", get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, good = (a) => (a && a.token && a.account ? a : null);
  const ckGet = () => { try { const m = document.cookie.match(/(?:^|;\s*)ko_acct=([^;]+)/); return m ? JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))) : null; } catch (e) { return null; } };
  const acct = () => good(get(ACK)) || good(ckGet());
  const save = (j) => { const v = { token: j.token, account: j.account }; try { localStorage.setItem(ACK, JSON.stringify(v)); } catch (e) {} try { document.cookie = `${ACK}=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(v)))))}; max-age=31536000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch (e) {} };
  const phone = () => String(((acct() || {}).account || {}).phone || ""), isOwn = () => phone().replace(/\D/g, "").slice(-9) === "938986875"; // نفس koOwnRaw() بـ store.js، والسيرفر هوي يلي بيقرّر

  // ---------- النوافذ وزر الرجوع (نفس store.js: كل نافذة خانة بالسجل، والرجوع بيسكّرها هي بس) ----------
  const OV = { st: [], until: 0 }, depth = () => (history.state && history.state.ov) || 0;
  function ovOpen(key, fn) { const o = OV.st.find((x) => x.key === key); if (o) { o.fn = fn; return; } OV.st.push({ key, fn }); if (depth() < OV.st.length) try { history.pushState({ ...(history.state || {}), ov: OV.st.length }, ""); } catch (e) {} }
  function ovShut(key) { const i = OV.st.findIndex((x) => x.key === key); if (i < 0) return; OV.st.splice(i, 1); setTimeout(() => { const n = depth() - OV.st.length; if (n > 0) { OV.until = Date.now() + 800; history.go(-n); } }, 0); }
  function ovPop() { if (OV.until && Date.now() < OV.until) { OV.until = 0; return true; } const d = depth(); if (OV.st.length <= d) return false; while (OV.st.length > d) { const o = OV.st.pop(); try { o.fn(); } catch (e) {} } return true; }
  const shutDom = () => { document.querySelectorAll("[data-sheet]").forEach((x) => x.remove()); document.documentElement.classList.remove("sheet-lock"); }, closeSheet = () => { shutDom(); ovShut("sheet"); };
  function openSheet(title, html, bind) {
    shutDom(); const w = document.createElement("div"); w.className = "sheet-wrap"; w.setAttribute("data-sheet", "");
    w.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheet-head"><b>${esc(title)}</b><button type="button" class="icon-btn" data-sheet-x aria-label="إغلاق">✕</button></div><div class="sheet-body">${html}</div></div>`;
    document.body.appendChild(w); requestAnimationFrame(() => w.classList.add("open")); document.documentElement.classList.add("sheet-lock");
    w.addEventListener("click", (e) => { if (e.target === w || e.target.closest("[data-sheet-x]")) closeSheet(); });
    w.addEventListener("touchmove", (e) => { if (!e.target.closest(".sheet")) e.preventDefault(); }, { passive: false });
    ovOpen("sheet", closeSheet); if (bind) bind(w.querySelector(".sheet-body"));
  }

  // ---------- الروابط ----------
  const PAGE = /^\/branch(?:\/(?:[qm](?:\/(?:tags|print|design))?|test))?$/, cur = () => location.pathname.replace(/^\/ar(?=\/|$)/, "").replace(/\/$/, "") || "/";
  if (location.hash.indexOf("#/") === 0) try { history.replaceState(null, "", BASE + decodeURIComponent(location.hash.slice(1))); } catch (e) {}
  function go(p, rep) { if (!PAGE.test(p)) { location.href = BASE + p; return; } if (OV.st.length) { rep = depth() > 0; OV.st.length = 0; } history[rep ? "replaceState" : "pushState"]({}, "", BASE + p); route(); }
  document.addEventListener("click", (e) => { if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return; e.preventDefault(); go(a.getAttribute("href").slice(1)); });
  addEventListener("popstate", () => { if (!ovPop()) route(); });
  // (v894) نزل إصدار جديد وهوي فاتح «باركودات ولصاقات» ولسا ما لمس شي: منفتح الجديد دغري (كانت أول فتحة بعد كل إصدار بتضل عالقديم). الكاشير لأ: ممكن يكون عم يبيع بالكاميرا بلا ما يلمس
  let hand = 0; for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => { hand = 1; }, { capture: true, passive: true });
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => { if (e.data && e.data.koUpgrade && !hand && /\/(tags|design)$/.test(cur())) location.reload(); });

  // ---------- جاي من التطبيق: ?t=<تذكرة>.<o صاحب المتجر أو s موظف><بصمة الرقم> ----------
  // الحساب محفوظ بهالمتصفح من قبل (نفس البصمة)؟ منفتح فوراً بلا ولا طلب، والتذكرة بتضل احتياط إذا الدخول القديم بطل صالح (renew)
  const mark = (p) => { let h = 2166136261; for (const c of String(p)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) & 0xffff).toString(16).padStart(4, "0"); }; // 16 بت بس: ما بتدل على الرقم. نفسها goMark بـ _worker.js
  const T0 = new URLSearchParams(location.search).get("t"), [tk, sg, dg] = (T0 || "").split("."); let done = !tk || (!!acct() && sg && sg.slice(1) === mark(phone())), P = null;
  if (T0 != null) { history.replaceState(history.state, "", dg === "d" ? location.pathname.replace(/\/tags\/?$/, "/design") : location.pathname); /* (v906) .d = «تصميم اللصاقة» (brUrl بـ store.js) */ try { localStorage.setItem("ko_pwa_x", String(Date.now())); localStorage.setItem("ko_push_x", String(Date.now())); } catch (e) {} } // ما منطلّعلو «ثبّت التطبيق» ولا «فعّل الإشعارات» إذا فتح المتجر من هون
  function swap(n) {
    const b = (/^\/branch\/([qm])$/.exec(cur()) || [])[1] || "", stop = (e) => { if (acct()) return; throw e; }; // التذكرة ما زبطت بس في دخول محفوظ بهالمتصفح: منكمّل فيه
    return fetch("/api/acct/go", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: tk, b }), ...(AbortSignal.timeout ? { signal: AbortSignal.timeout(12000) } : {}) }).then((r) => r.json().catch(() => ({})).then((j) => {
      if (r.ok && j.token) { save(j); if (j.state) host.first = j.state; return; } if (r.status >= 500 && n < 3) return nap(900).then(() => swap(n + 1));
      stop(Object.assign(new Error(j.error || "ما قدرنا نفتح الكاشير"), { st: r.status }));
    }), () => (n < 3 ? nap(900).then(() => swap(n + 1)) : stop(Object.assign(new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"), { net: 1 }))));
  }
  const host = {
    esc, imgW, toast, openSheet, closeSheet, ovOpen, ovShut, IN_APP: false, lite: true, web() {}, sub: "", first: null, inf: {}, // inf: شو صار بفتحة اللصاقات (branch.js)، بيروح مع قياس السرعة
    own: done ? isOwn() : (sg || "")[0] === "o",
    acct: () => (done ? acct() : null),
    ready: () => (done ? null : (P = P || swap(0).then(() => { done = true; P = null; host.own = isOwn(); }, (e) => { P = null; throw e; }))),
    renew: tk && done ? () => swap(0).then(() => { host.own = isOwn(); }) : null,
  };

  const out = () => location.replace(BASE + "/account"); // مو داخل، أو زبون: صفحة حسابي متل ما كان دايماً
  function route() {
    const p = cur(); if (!PAGE.test(p)) { location.replace(BASE + p); return; }
    const [, , b = "", sub = ""] = p.split("/"); host.sub = sub; window.scrollTo(0, 0); let stn = 0; try { stn = sub === "print" && (localStorage.getItem("ko_stk") || /[?&]st=/.test(location.search)) ? 1 : 0; } catch (e) {} document.documentElement.classList.toggle("stn", !!stn); // (v892) كمبيوتر الطباعة: مفتاح بيسحب اللصاقات بس، بلا حساب
    if (stn) host.own = isOwn(); else if (done) {
      const a = acct(); if (!a) { if (T0 == null) return out(); document.title = "كاشير KO SPORT"; app.innerHTML = `<div class="empty"><b>ارجع للتطبيق واكبس على الكاشير مرة تانية</b>وبيفتح لحالو على حسابك. أو سجّل دخول من هون:<br><a class="btn btn-dark" href="${BASE}/account">سجّل دخول</a></div>`; return; }
      host.own = isOwn(); const br = a.account.br || ""; if (!host.own && br && b !== br) { history.replaceState(null, "", `${BASE}/branch/${br}`); return route(); } // الموظف: كاشير فرعو بس
      if (!host.own && !br) return fresh();
    }
    KOBranch.open(host, app, b); if (b === "q" || b === "m") requestAnimationFrame(() => host.mark("ui"));
  }
  // قياس السرعة الحقيقي على موبايلات الفروع: كم أخد لحتى بيّن الكاشير، والمنتجات، والكاميرا (أرقام بس، بلا اسم ولا رقم). بينشاف بـ /brdiag.txt
  const PF = {}; host.mark = (k) => { if (PF[k] == null) PF[k] = Math.round(performance.now()); };
  function perf() { const n = performance.getEntriesByType("navigation")[0] || {}, nc = navigator.connection || {}, a = performance.getEntriesByType("resource").filter((x) => /\/api\/branch\/(tags|state|lbl)/.test(x.name)).pop() || {}; if (PF.sent || (PF.prod == null && !host.inf.pg)) return; PF.sent = 1; const g = (navigator.userAgent.match(/(?:Chrome|Version)\/(\d+)/) || [])[1] || ""; try { fetch("/api/branch/perf", { method: "POST", keepalive: true, headers: { "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") }, body: JSON.stringify({ ui: PF.ui, prod: PF.prod, cam: PF.cam, fresh: PF.fresh, html: Math.round(n.responseEnd || 0), sw: n.workerStart > 0 ? 1 : 0, app: T0 != null ? 1 : 0, mem: navigator.deviceMemory || 0, g, v: "__KOV__", c: window.__koC % 1e5, ...host.inf, pr: a.nextHopProtocol || "", rt: nc.rtt, et: nc.effectiveType || "" }) }).catch(() => {}); } catch (e) {} }
  setTimeout(perf, 9000); addEventListener("pagehide", perf);
  let asked = 0; // حساب محفوظ من قبل ما ينضاف كموظف: منسأل السيرفر مرة
  function fresh() {
    if (asked) return out(); asked = 1; app.innerHTML = '<div class="loading">جاري التحميل…</div>';
    fetch("/api/acct/me", { cache: "no-store", headers: { authorization: "Bearer " + acct().token } }).then((r) => r.json().then((j) => { if (r.ok && j.account) save({ token: j.token || acct().token, account: j.account }); })).catch(() => {}).then(route);
  }

  if (!done) host.ready().catch(() => {}); // أول شي: التبديل بيمشي والصفحة عم تنرسم
  route();

  // (v912) الرفعة الخاصة بصاحب المتجر ما بتغيّر sw.js (لحتى الزباين ما يتأثّرو)، فهالصفحة بتسأل لحالها عن الجديد. صفحات اللصاقات بترجع تفتح دغري إذا لسا ما لمس شي، والكاشير بالفتحة الجاي
  setTimeout(async () => {
    try {
      const A = (acct() || {}).account || {}; if (!window.caches || !(host.own || A.br)) return; const r0 = await fetch("/own.json", { cache: "no-store" }), j = r0.ok ? await r0.json() : null; if (!j || !j.c || j.p !== +"__KOV__" || j.c === window.__koC) return; // رفعة للكل (p زاد): sw.js بيتكفّل
      const r = await fetch(BASE + "/branch", { cache: "no-cache" }); if (!r.ok || !r.headers.get("x-ko-cash")) return; await (await caches.open("ko-cash")).put("/cash.html", r);
      if (host.own && !hand && /\/(tags|design)$/.test(cur()) && sessionStorage.getItem("ko_cup") !== String(j.c)) { sessionStorage.setItem("ko_cup", j.c); location.reload(); }
    } catch (e) {}
  }, 1500);

  // ---------- المرة الجاي: من الجهاز فوراً (sw.js) ----------
  addEventListener("load", () => setTimeout(async () => {
    try { await navigator.serviceWorker.register("/sw.js", { scope: "/" }); } catch (e) {}
    try { const c = await caches.open("ko-cash"); if (!(await c.match("/cash.html"))) { const r = await fetch(BASE + "/branch", { cache: "no-cache" }); if (r.ok && r.headers.get("x-ko-cash")) await c.put("/cash.html", r); } } catch (e) {}
  }, 1200));
})();
