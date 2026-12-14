// على لوحة التحكم: منبعت مفتاح الدخول للإضافة (بيضل بذاكرة المتصفح لحد ما يتسكّر، ما بينحفظ عالقرص)
function send() {
  let tok = ""; try { tok = sessionStorage.getItem("ko_admin") || localStorage.getItem("ko_admin") || ""; } catch {}
  if (tok) chrome.runtime.sendMessage({ t: "token", token: tok, site: location.origin }).catch(() => {});
}
send(); setInterval(send, 60000);
