// على لوحة التحكم: منبعت مفتاح الدخول للإضافة (بيضل بذاكرة المتصفح لحد ما يتسكّر، ما بينحفظ عالقرص)
// (2.14.2) كل 3 ثواني لحد ما تاخد الإضافة مفتاحها، وبعدها كل دقيقة. وبلا تكرار إذا انحطّت بالصفحة مرتين
(() => {
  if (globalThis.__koSite) return; globalThis.__koSite = 1;
  let n = 0;
  const send = async () => {
    let tok = "", ok = false; try { tok = sessionStorage.getItem("ko_admin") || localStorage.getItem("ko_admin") || ""; } catch {}
    try { if (tok) ok = !!((await chrome.runtime.sendMessage({ t: "token", token: tok, site: location.origin })) || {}).ok; }
    catch { if (!(chrome.runtime && chrome.runtime.id)) { globalThis.__koSite = 0; return; } } // الإضافة تحدّثت: النسخة الجديدة بتحط حالها
    setTimeout(send, ok || (tok && ++n > 5) ? 60_000 : 3000);
  };
  send();
})();
