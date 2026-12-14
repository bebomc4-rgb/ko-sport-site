const $ = (s) => document.querySelector(s);
const send = (m) => chrome.runtime.sendMessage(m);
const hhmm = (t) => new Date(t).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });
async function draw() {
  const { st = {}, accts = [], on, project, cur } = await chrome.storage.local.get(["st", "accts", "on", "project", "cur"]);
  $("#msg").textContent = (on ? "🟢 شغّالة — " : "⚪ واقفة — ") + (st.msg || "") + (st.at ? ` (${Math.round((Date.now() - st.at) / 1000)} ث)` : "") + (project ? "" : " | المشروع بينفتح لحالو أول ما تبلّش");
  $("#log").textContent = (st.log || []).join("\n");
  if (document.activeElement !== $("#acc")) $("#acc").value = accts.map((a) => a.email).join("\n");
  const now = Date.now();
  $("#acs").innerHTML = accts.map((a) => `<div class="ac" data-e="${a.email}" title="اكبس إذا هاد الحساب المفتوح هلق بـ Flow" style="cursor:pointer;padding:3px;border-radius:6px;${a.email === cur ? "background:#e7f7ea" : ""}">${a.email === cur ? "👉 " : ""}${a.email}: ${[["nb3", "NB3"], ["nb21", "NB2.1"]].map(([k, n]) => (a.lim || {})[k] > now ? `${n} ⏸ لـ ${hhmm(a.lim[k])}` : `${n} ✅`).join(" · ")}</div>`).join("");
}
$("#go").onclick = () => { send({ t: "start" }); setTimeout(draw, 300); };
$("#stop").onclick = () => { send({ t: "stop" }); setTimeout(draw, 300); };
$("#proj").onclick = async () => { const r = await send({ t: "project" }); $("#msg").textContent = r && r.ok ? "📌 تمام، هاد المشروع صار للإضافة" : "افتح مشروع بـ Google Flow بهالتبويب وبعدين اكبس"; };
$("#probe").onclick = async () => { $("#msg").textContent = "🔎 عم افحص…"; const r = await send({ t: "probe" }); $("#msg").textContent = r && r.ok ? `🔎 خلص الفحص (${r.n} زر) وانبعت للموقع. قول لـ Claude «فحصت»` : "⚠️ " + ((r && r.err) || "ما زبط"); };
$("#save").onclick = async () => { const list = $("#acc").value.split(/[\s,]+/).map((s) => s.trim().toLowerCase()).filter((s) => /@/.test(s)); await send({ t: "accts", list }); draw(); };
$("#reset").onclick = async () => { await send({ t: "reset" }); draw(); };
draw(); setInterval(draw, 1500);
document.addEventListener("click", async (e) => { const d = e.target.closest(".ac"); if (!d) return; await chrome.storage.local.set({ cur: d.dataset.e }); draw(); });
