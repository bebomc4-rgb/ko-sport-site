const $ = (s) => document.querySelector(s);
const send = (m) => chrome.runtime.sendMessage(m);
const hhmm = (t) => (t - Date.now() > 12 * 3600_000 ? "بكرا " : "") + new Date(t).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit" });
async function draw() {
  const { st = {}, accts = [], on, cur, projects = {} } = await chrome.storage.local.get(["st", "accts", "on", "cur", "projects"]);
  $("#msg").textContent = (on ? "🟢 شغّالة — " : "⚪ واقفة — ") + (st.msg || "") + (on && st.stepAt ? ` (${Math.round((Date.now() - st.stepAt) / 1000)} ث)` : "");
  $("#who").textContent = cur ? `👤 الحساب المفتوح بـ Flow: ${cur}${projects[cur] ? " (عندو مشروع)" : ""}` : "";
  $("#log").textContent = (st.log || []).join("\n");
  if (document.activeElement !== $("#acc")) $("#acc").value = accts.map((a) => a.email).join("\n");
  const now = Date.now();
  $("#acs").innerHTML = accts.map((a) => `<div style="padding:3px;border-radius:6px;${a.email === cur ? "background:#e7f7ea" : ""}">${a.email === cur ? "👉 " : ""}${a.email}: ${a.skip > now ? `⚠️ مو مسجّل دخول بإيدج؟ (برجع جرّبو ${hhmm(a.skip)})` : [["nb3", "NB3"], ["nb21", "NB2.1"]].map(([k, n]) => (a.lim || {})[k] > now ? `${n} ⏸ لـ ${hhmm(a.lim[k])}` : `${n} ✅`).join(" · ")}</div>`).join("");
}
$("#go").onclick = () => { send({ t: "start" }); setTimeout(draw, 300); };
$("#stop").onclick = () => { send({ t: "stop" }); setTimeout(draw, 300); };
$("#proj").onclick = async () => { const r = await send({ t: "project" }); $("#msg").textContent = r && r.ok ? "📌 تمام، هاد المشروع صار للإضافة" : "افتح مشروع بـ Google Flow بهالتبويب وبعدين اكبس"; };
$("#probe").onclick = async () => { $("#msg").textContent = "📨 عم ابعت…"; const r = await send({ t: "report" }); $("#msg").textContent = r && r.ok ? "📨 انبعت. قول لـ Claude «بعتت تقرير»" : "⚠️ ما انبعت كامل، قول لـ Claude"; };
$("#save").onclick = async () => { const list = $("#acc").value.split(/[\s,]+/).map((s) => s.trim().toLowerCase()).filter((s) => /@/.test(s)); await send({ t: "accts", list }); draw(); };
$("#reset").onclick = async () => { await send({ t: "reset" }); draw(); };
draw(); setInterval(draw, 1500);
