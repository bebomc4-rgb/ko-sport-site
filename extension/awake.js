// (2.11) صاحب المتجر: «إذا في أي نافذة فوق النوافذ الصغار بيبطلو يشتغلو ويسحبو صور»: إيدج بيوقّف الصفحة المخفية
// (requestAnimationFrame بيوقف، وGemini بيوقف تحديث الجواب لما يعرف إنو مخفي). هون (بعالم الصفحة نفسها، قبل ما تحمّل) منخلّي
// Gemini يفكّر إنو النافذة دايماً ظاهرة، وإذا الـ rAF وقف منكمّل بمؤقّت. بيشتغل بس بنوافذ الإضافة (type=popup) حسب ?ko=1 بالرابط
// (2.14.6) الشاشة مطفية أو النافذة منزّلة: إيدج بيبطّئ كمان المؤقّتات (لحد مرة بالدقيقة) وبيوقّف IntersectionObserver و ResizeObserver،
// فصفحة Gemini كانت تطلع بلا خانة كتابة، أو ما بتقبل الصور، أو ما بتبعت. الإضافة نفسها ما بتتبطّأ: بتبعت نبضة («ko-tick») كم مرة بالثانية
// طول ما النافذة مخفية، وهون مع كل نبضة منشغّل كلشي إجا وقتو. والنافذة ظاهرة: ولا شي من هاد بيشتغل، وكلشي بيضل متل ما هو.
(() => {
  try {
    if (!/[?&]ko=1\b/.test(location.search) && !sessionStorage.getItem("ko_awake")) return;
    sessionStorage.setItem("ko_awake", "1");
    document.documentElement.dataset.koAwake = "1"; // علامة إنو شغّال (بتشوفها الإضافة)
    document.documentElement.dataset.koJ = (location.search.match(/[?&]kj=([\w-]+)/) || [])[1] || ""; // (2.14) رقم الفتحة، قبل ما Gemini يغيّر الرابط
    window.addEventListener("beforeunload", (e) => e.stopImmediatePropagation(), true); // (2.14) بلا سؤال «بدك تترك الصفحة؟»: كان يعلّق النافذة
    const D = Document.prototype, hid = Object.getOwnPropertyDescriptor(D, "hidden").get, isHid = () => { try { return hid.call(document); } catch { return false; } }; // الحقيقة، قبل ما نغيّرها
    Object.defineProperty(D, "hidden", { get: () => false, configurable: true });
    Object.defineProperty(D, "visibilityState", { get: () => "visible", configurable: true });
    Object.defineProperty(D, "webkitVisibilityState", { get: () => "visible", configurable: true });
    D.hasFocus = () => true;
    const stop = (e) => e.stopImmediatePropagation();
    for (const ev of ["visibilitychange", "webkitvisibilitychange"]) { window.addEventListener(ev, stop, true); document.addEventListener(ev, stop, true); }
    try { navigator.locks.request("ko-awake-" + Math.random().toString(36).slice(2), () => new Promise(() => {})).catch(() => {}); } catch {} // صفحة ماسكة قفل: المتصفح ما بينيّمها

    // ===== المؤقّتات: النسخة الأصلية بتشتغل متل العادة، والنبضة بتشغّل يلي تأخّر =====
    const nST = window.setTimeout, nCT = window.clearTimeout, nSI = window.setInterval, nCI = window.clearInterval, now = () => performance.now(), T = new Map();
    const safe = (f) => { try { f(); } catch (e) { nST.call(window, () => { throw e; }, 0); } };
    window.setTimeout = function setTimeout(cb, ms, ...a) {
      if (typeof cb !== "function") return nST.call(window, cb, ms, ...a);
      let id = 0; const e = { due: now() + Math.max(0, +ms || 0), run: () => { if (T.delete(id)) cb.apply(window, a); } };
      id = nST.call(window, () => e.run(), ms); T.set(id, e); return id;
    };
    window.setInterval = function setInterval(cb, ms, ...a) {
      if (typeof cb !== "function") return nSI.call(window, cb, ms, ...a);
      const gap = Math.max(10, +ms || 0); let id = 0, last = now();
      const e = { due: last + gap, every: true, run: () => { last = now(); e.due = last + gap; cb.apply(window, a); } };
      id = nSI.call(window, () => { if (T.has(id) && now() - last >= gap * 0.5) e.run(); }, ms); T.set(id, e); return id;
    };
    window.clearTimeout = function clearTimeout(id) { T.delete(id); nCT.call(window, id); };
    window.clearInterval = function clearInterval(id) { T.delete(id); nCI.call(window, id); };

    // ===== requestAnimationFrame و requestIdleCallback =====
    const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
    const live = new Map(); let n = 0;
    window.requestAnimationFrame = (cb) => {
      const id = ++n, st = { done: false };
      st.run = (t) => { if (st.done) return; st.done = true; live.delete(id); nCT.call(window, st.t); safe(() => cb(t)); };
      st.r = raf(st.run); st.t = nST.call(window, () => st.run(now()), 60); live.set(id, st); return id;
    };
    window.cancelAnimationFrame = (id) => { const st = live.get(id); if (st) { st.done = true; caf(st.r); nCT.call(window, st.t); live.delete(id); } };
    const idle = new Map(), ric = window.requestIdleCallback && window.requestIdleCallback.bind(window), cic = window.cancelIdleCallback && window.cancelIdleCallback.bind(window);
    if (ric) {
      window.requestIdleCallback = (cb, o) => { let id = 0; const run = (d) => { if (idle.delete(id)) safe(() => cb(d)); }; id = ric(run, o); idle.set(id, run); return id; };
      window.cancelIdleCallback = (id) => { idle.delete(id); cic(id); };
    }

    // ===== IntersectionObserver و ResizeObserver: بالصفحة المخفية ما بيشتغلو أبداً، فمنحسب مكان العنصر وقياسو بإيدنا =====
    const IOS = new Set(), ROS = new Set(), NIO = window.IntersectionObserver, NRO = window.ResizeObserver;
    if (NIO) window.IntersectionObserver = class IntersectionObserver extends NIO {
      constructor(cb, o) { const S = new Map(); super((E, ob) => { for (const e of E) S.set(e.target, e.isIntersecting); cb.call(ob, E, ob); }, o); this._ko = { S, T: new Set(), cb }; }
      observe(el) { super.observe(el); this._ko.T.add(el); IOS.add(this); }
      unobserve(el) { super.unobserve(el); this._ko.T.delete(el); this._ko.S.delete(el); }
      disconnect() { super.disconnect(); this._ko.T.clear(); this._ko.S.clear(); IOS.delete(this); }
    };
    if (NRO) window.ResizeObserver = class ResizeObserver extends NRO {
      constructor(cb) { const S = new Map(); super((E, ob) => { for (const e of E) S.set(e.target, sizeOf(e.target)); cb.call(ob, E, ob); }); this._ko = { S, T: new Set(), cb }; }
      observe(el, o) { super.observe(el, o); this._ko.T.add(el); ROS.add(this); }
      unobserve(el) { super.unobserve(el); this._ko.T.delete(el); this._ko.S.delete(el); }
      disconnect() { super.disconnect(); this._ko.T.clear(); this._ko.S.clear(); ROS.delete(this); }
    };
    const sizeOf = (el) => { const r = el.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height); };
    const look = () => {
      const W = innerWidth || 420, H = innerHeight || 700;
      for (const io of [...IOS]) {
        const { S, T: G, cb } = io._ko, E = [], R = io.root && io.root.getBoundingClientRect ? io.root.getBoundingClientRect() : { top: 0, left: 0, right: W, bottom: H };
        for (const el of G) {
          const r = el.getBoundingClientRect(), v = el.isConnected && el.getClientRects().length > 0 && r.bottom >= R.top && r.top <= R.bottom && r.right >= R.left && r.left <= R.right;
          if (S.get(el) === v) continue; S.set(el, v);
          E.push({ target: el, isIntersecting: v, intersectionRatio: v ? 1 : 0, boundingClientRect: r, intersectionRect: v ? r : new DOMRect(), rootBounds: null, time: now() });
        }
        if (E.length) safe(() => cb.call(io, E, io));
      }
      for (const ro of [...ROS]) {
        const { S, T: G, cb } = ro._ko, E = [];
        for (const el of G) {
          const s = sizeOf(el); if (S.get(el) === s) continue; S.set(el, s); if (!(el instanceof Element)) continue;
          const c = getComputedStyle(el), px = (k) => parseFloat(c[k]) || 0, r = el.getBoundingClientRect();
          const w = Math.max(0, r.width - px("paddingLeft") - px("paddingRight") - px("borderLeftWidth") - px("borderRightWidth")), h = Math.max(0, r.height - px("paddingTop") - px("paddingBottom") - px("borderTopWidth") - px("borderBottomWidth"));
          E.push({ target: el, contentRect: new DOMRect(px("paddingLeft"), px("paddingTop"), w, h), borderBoxSize: [{ inlineSize: r.width, blockSize: r.height }], contentBoxSize: [{ inlineSize: w, blockSize: h }], devicePixelContentBoxSize: [{ inlineSize: Math.round(w * devicePixelRatio), blockSize: Math.round(h * devicePixelRatio) }] });
        }
        if (E.length) safe(() => cb.call(ro, E, ro));
      }
    };

    let seen = 0;
    document.addEventListener("ko-tick", () => {
      if (!isHid()) return;
      const t = now();
      for (const [id, e] of [...T]) if (e.due <= t && T.has(id)) { if (!e.every) nCT.call(window, id); safe(e.run); }
      for (const st of [...live.values()]) st.run(t);
      for (const run of [...idle.values()]) run({ didTimeout: false, timeRemaining: () => 12 });
      if (t - seen > 400) { seen = t; safe(look); }
    });
  } catch {}
})();
