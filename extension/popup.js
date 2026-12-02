const $ = (s) => document.querySelector(s);
async function show() {
  const { st = {}, on } = await chrome.storage.local.get(["st", "on"]);
  const p = st.total ? `معدّلة ${st.done || 0} من ${st.total}${st.left ? ` — باقي ${st.left}` : ""}` : "";
  $("#msg").textContent = (on ? "🟢 شغّالة" : "⚪ موقّفة") + (p ? " — " + p : "") + (st.msg ? "\n" + st.msg : "");
  $("#log").textContent = (st.log || []).join("\n");
}
$("#go").onclick = () => { chrome.runtime.sendMessage({ t: "start" }); setTimeout(show, 500); };
$("#stop").onclick = () => { chrome.runtime.sendMessage({ t: "stop" }); setTimeout(show, 500); };
show(); setInterval(show, 2000);
