const $ = (s) => document.querySelector(s);
$("#ver").textContent = chrome.runtime.getManifest().version;
// نسخة أجدد انكتبت بالمجلد، والشغّالة أقدم من 2.14 (ما كانت تتحدّث لحالها): فتح هالقائمة بيحمّل الجديدة، بلا ↻ من edge://extensions
fetch("manifest.json", { cache: "no-store" }).then((r) => r.json()).then((m) => { const v = chrome.runtime.getManifest().version; if (m.version !== v && parseFloat(v) < 2.14) chrome.runtime.reload(); }).catch(() => {});
// (2.7) كم باقي لينفتح الاستخدام: «1س 20د» أو «12د» أو «40ث»
const left = (ms) => { const m = Math.ceil(ms / 60000); if (ms < 60000) return Math.ceil(ms / 1000) + "ث"; const h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? `${d}ي ${h % 24}س` : h ? `${h}س ${m % 60}د` : `${m}د`; };
async function show() {
  const { st = {}, on } = await chrome.storage.local.get(["st", "on"]);
  const p = st.total ? `معدّلة ${st.done || 0} من ${st.total}${st.left ? ` — باقي ${st.left}` : ""}` : "";
  $("#msg").textContent = (on ? "🟢 شغّالة" : "⚪ موقّفة") + (p ? " — " + p : "") + (st.msg ? "\n" + st.msg : "");
  $("#log").textContent = (st.log || []).join("\n");
  const { accts = [], curU, lost = [] } = await chrome.storage.local.get(["accts", "curU", "lost"]), now = Date.now();
  const BAD = { login: "طلع من تسجيل الدخول", newui: "شكل Gemini الجديد", stuck: "صفحتو ما عم تشتغل", deny: "عم يرفض يعمل صور" };
  $("#accts").innerHTML = accts.map((a) => `<label class="acc"><input type="checkbox" data-u="${a.u}" ${a.on !== false ? "checked" : ""}><b>${(a.email || "الحساب " + a.u).replace(/</g, "")}</b>${a.u === curU ? "🟢" : ""}${a.okDay === new Date().toDateString() && a.okN ? `<small>✅ ${a.okN}</small>` : ""}${a.bad ? `<small class="cd" style="color:#f87171" title="${(a.bad.note || "").replace(/["<]/g, "")}">⛔ ${BAD[a.bad.w] || "وقف"}</small>` : a.pauseUntil > now ? `<small class="cd" title="بيرجع لحالو الساعة ${new Date(a.pauseUntil).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" })}">⏳ ${a.exact ? "" : "~"}باقي ${left(a.pauseUntil - now)}${a.wpct >= 100 ? " (أسبوعي)" : ""}</small>` : a.on !== false ? `<small class="ok">✔ جاهز</small>` : ""}<button data-hard="${a.u}" data-on="${a.hard ? 0 : 1}" style="${a.hard ? "background:#b45309;color:#fff" : ""}">${a.hard ? "💪 للصعب" : "للصعب؟"}</button><button data-use="${a.u}">استعمل</button></label>`).join("") + lost.map((a) => `<div class="acc"><b>${String(a.email || `gemini.google.com/u/${a.u}`).replace(/</g, "")}</b><small class="cd" style="color:#f87171">⛔ طالع من تسجيل الدخول</small></div>`).join("") || "<small>ما في حسابات محفوظة: اكبس «دوّر».</small>";
}
document.addEventListener("change", (e) => { const u = e.target.dataset && e.target.dataset.u; if (u != null) chrome.runtime.sendMessage({ t: "toggle", u, on: e.target.checked }); });
document.addEventListener("click", (e) => { const h = e.target.dataset && e.target.dataset.hard; if (h != null) { e.preventDefault(); chrome.runtime.sendMessage({ t: "hard", u: h, on: e.target.dataset.on === "1" }); setTimeout(show, 300); } });
document.addEventListener("click", (e) => { const u = e.target.dataset && e.target.dataset.use; if (u != null) { chrome.runtime.sendMessage({ t: "use", u }); setTimeout(show, 300); } });
$("#times").onclick = () => { $("#times").textContent = "⏳ عم شوف صفحة الاستخدام لكل حساب…"; chrome.runtime.sendMessage({ t: "times" }).catch(() => {}).finally(() => { $("#times").textContent = "⏱ حدّث الأوقات (من صفحة الاستخدام)"; show(); }); };
$("#scan").onclick = async () => { $("#scan").textContent = "⏳ عم دوّر… (ثواني)"; await chrome.runtime.sendMessage({ t: "scan" }); $("#scan").textContent = "🔎 دوّر على الحسابات"; show(); };
$("#go").onclick = () => { chrome.runtime.sendMessage({ t: "start" }); setTimeout(show, 500); };
$("#retry").onclick = () => { chrome.runtime.sendMessage({ t: "resetFails" }); };
$("#stop").onclick = () => { chrome.runtime.sendMessage({ t: "stop" }); setTimeout(show, 500); };
show(); setInterval(show, 2000);

chrome.storage.local.get("par").then(({ par }) => { const mx = (navigator.deviceMemory || 8) <= 8 ? 2 : 6; document.querySelectorAll("#par option").forEach((o) => (o.disabled = +o.value > mx)); document.querySelector("#par").value = String(Math.min(par || 2, mx)); });
document.querySelector("#par").onchange = (e) => chrome.runtime.sendMessage({ t: "par", n: +e.target.value });
chrome.storage.local.get("slot").then(({ slot }) => { document.querySelector("#slot").value = String(slot || 0); });
document.querySelector("#slot").onchange = (e) => chrome.runtime.sendMessage({ t: "slot", n: +e.target.value });
chrome.storage.local.get("doHard").then(({ doHard }) => { document.querySelector("#hard").checked = doHard !== false; });
document.querySelector("#hard").onchange = (e) => chrome.runtime.sendMessage({ t: "doHard", on: e.target.checked });
