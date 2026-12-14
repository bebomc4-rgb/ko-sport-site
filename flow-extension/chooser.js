// صفحة «اختار حساب» تبع غوغل: إذا الإضافة طالبة حساب معيّن (بعد ما خلصت حصة الحساب يلي قبلو) منكبس عليه.
// ما منكتب كلمة سر أبداً: إذا غوغل طلب كلمة السر أو تحقق، منوقف ومنخبّر صاحب الإضافة.
(async () => {
  const { want, wantAt } = await chrome.storage.local.get(["want", "wantAt"]);
  if (!want || Date.now() - (wantAt || 0) > 3 * 60_000) return;
  for (let i = 0; i < 20; i++) {
    if (document.querySelector('input[type=password]')) { chrome.runtime.sendMessage({ t: "chooser", ok: false, why: "غوغل طلب كلمة السر لـ " + want }).catch(() => {}); return; }
    const el = document.querySelector(`[data-identifier="${CSS.escape(want)}" i], [data-email="${CSS.escape(want)}" i]`) ||
      [...document.querySelectorAll('li, [role=link], [role=button], div[jsname]')].find((e) => (e.innerText || "").toLowerCase().includes(want.toLowerCase()) && (e.innerText || "").length < 200);
    if (el) { el.click(); chrome.runtime.sendMessage({ t: "chooser", ok: true, email: want }).catch(() => {}); return; }
    await new Promise((r) => setTimeout(r, 500));
  }
  chrome.runtime.sendMessage({ t: "chooser", ok: false, why: "ما لقيت " + want + " بصفحة اختيار الحساب" }).catch(() => {});
})();
