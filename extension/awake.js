// (2.11) صاحب المتجر: «إذا في أي نافذة فوق النوافذ الصغار بيبطلو يشتغلو ويسحبو صور»: إيدج بيوقّف الصفحة المخفية
// (requestAnimationFrame بيوقف، وGemini بيوقف تحديث الجواب لما يعرف إنو مخفي). هون (بعالم الصفحة نفسها، قبل ما تحمّل) منخلّي
// Gemini يفكّر إنو النافذة دايماً ظاهرة، وإذا الـ rAF وقف منكمّل بمؤقّت. بيشتغل بس بنوافذ الإضافة (type=popup) حسب ?ko=1 بالرابط
(() => {
  try {
    if (!/[?&]ko=1\b/.test(location.search) && !sessionStorage.getItem("ko_awake")) return;
    sessionStorage.setItem("ko_awake", "1");
    document.documentElement.dataset.koAwake = "1"; // علامة إنو شغّال (بتشوفها الإضافة)
    document.documentElement.dataset.koJ = (location.search.match(/[?&]kj=([\w-]+)/) || [])[1] || ""; // (2.14) رقم الفتحة، قبل ما Gemini يغيّر الرابط
    window.addEventListener("beforeunload", (e) => e.stopImmediatePropagation(), true); // (2.14) بلا سؤال «بدك تترك الصفحة؟»: كان يعلّق النافذة
    const D = Document.prototype;
    Object.defineProperty(D, "hidden", { get: () => false, configurable: true });
    Object.defineProperty(D, "visibilityState", { get: () => "visible", configurable: true });
    Object.defineProperty(D, "webkitVisibilityState", { get: () => "visible", configurable: true });
    D.hasFocus = () => true;
    const stop = (e) => e.stopImmediatePropagation();
    for (const ev of ["visibilitychange", "webkitvisibilitychange"]) { window.addEventListener(ev, stop, true); document.addEventListener(ev, stop, true); }
    const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window);
    const live = new Map(); let n = 0;
    window.requestAnimationFrame = (cb) => {
      const id = ++n, st = { done: false };
      const run = (t) => { if (st.done) return; st.done = true; live.delete(id); try { cb(t); } catch (e) { setTimeout(() => { throw e; }); } };
      st.r = raf(run); st.t = setTimeout(() => run(performance.now()), 60); live.set(id, st); return id;
    };
    window.cancelAnimationFrame = (id) => { const st = live.get(id); if (st) { st.done = true; caf(st.r); clearTimeout(st.t); live.delete(id); } };
  } catch {}
})();
