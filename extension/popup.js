const $ = (s) => document.querySelector(s);
async function show() {
  const { st = {}, on } = await chrome.storage.local.get(["st", "on"]);
  const p = st.total ? `معدّلة ${st.done || 0} من ${st.total}${st.left ? ` — باقي ${st.left}` : ""}` : "";
  $("#msg").textContent = (on ? "🟢 شغّالة" : "⚪ موقّفة") + (p ? " — " + p : "") + (st.msg ? "\n" + st.msg : "");
  $("#log").textContent = (st.log || []).join("\n");
  const { accts = [], curU } = await chrome.storage.local.get(["accts", "curU"]), now = Date.now();
  $("#accts").innerHTML = accts.map((a) => `<label class="acc"><input type="checkbox" data-u="${a.u}" ${a.on !== false ? "checked" : ""}><b>${(a.email || "الحساب " + a.u).replace(/</g, "")}</b>${a.u === curU ? "🟢" : ""}${a.okDay === new Date().toDateString() && a.okN ? `<small>✅ ${a.okN}</small>` : ""}${a.pauseUntil > now ? `<small title="بيرجع لحالو">⏸ لـ ${new Date(a.pauseUntil).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" })}</small>` : ""}<button data-hard="${a.u}" data-on="${a.hard ? 0 : 1}" style="${a.hard ? "background:#b45309;color:#fff" : ""}">${a.hard ? "💪 للصعب" : "للصعب؟"}</button><button data-use="${a.u}">استعمل</button></label>`).join("") || "<small>ما في حسابات محفوظة: اكبس «دوّر».</small>";
}
document.addEventListener("change", (e) => { const u = e.target.dataset && e.target.dataset.u; if (u != null) chrome.runtime.sendMessage({ t: "toggle", u, on: e.target.checked }); });
document.addEventListener("click", (e) => { const h = e.target.dataset && e.target.dataset.hard; if (h != null) { e.preventDefault(); chrome.runtime.sendMessage({ t: "hard", u: h, on: e.target.dataset.on === "1" }); setTimeout(show, 300); } });
document.addEventListener("click", (e) => { const u = e.target.dataset && e.target.dataset.use; if (u != null) { chrome.runtime.sendMessage({ t: "use", u }); setTimeout(show, 300); } });
$("#scan").onclick = async () => { $("#scan").textContent = "⏳ عم دوّر… (ثواني)"; await chrome.runtime.sendMessage({ t: "scan" }); $("#scan").textContent = "🔎 دوّر على الحسابات"; show(); };
$("#go").onclick = () => { chrome.runtime.sendMessage({ t: "start" }); setTimeout(show, 500); };
$("#retry").onclick = () => { chrome.runtime.sendMessage({ t: "resetFails" }); };
$("#stop").onclick = () => { chrome.runtime.sendMessage({ t: "stop" }); setTimeout(show, 500); };
show(); setInterval(show, 2000);

chrome.storage.local.get("par").then(({ par }) => { const mx = (navigator.deviceMemory || 8) <= 8 ? 2 : 6; document.querySelectorAll("#par option").forEach((o) => (o.disabled = +o.value > mx)); document.querySelector("#par").value = String(Math.min(par || 2, mx)); });
document.querySelector("#par").onchange = (e) => chrome.runtime.sendMessage({ t: "par", n: +e.target.value });
chrome.storage.local.get("slot").then(({ slot }) => { document.querySelector("#slot").value = String(slot || 1); });
document.querySelector("#slot").onchange = (e) => chrome.runtime.sendMessage({ t: "slot", n: +e.target.value });
chrome.storage.local.get("doHard").then(({ doHard }) => { document.querySelector("#hard").checked = !!doHard; });
document.querySelector("#hard").onchange = (e) => chrome.runtime.sendMessage({ t: "doHard", on: e.target.checked });
