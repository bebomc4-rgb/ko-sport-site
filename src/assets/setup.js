/* KO SPORT — «شغّل الطابعة على هالكمبيوتر» (v892، صاحب المتجر 29/12/2026: «بدي بس افتح الموقع عالكمبيوتر التاني، وينعمل كلشي كلشي لحالو، ويزبط القياسات تبع الطابعة»).
   الموقع لحالو ما بيقدر يغيّر إعدادات الويندوز، فبينزل ملف واحد (print-setup.txt + تذكرة جديدة) بيفتحو مرة: بيلاقي الطابعة، بيحط قياس اللصاقة، بيخلّيها الأساسية،
   أيقونة وفتح مع الويندوز، وبيفتح صفحة الطباعة (station بـ branch.js). بيتحمّل بس لما ينعرض، لصاحب المتجر بس. */
(function () {
  "use strict";
  const HEAD = ['@echo off', 'title KO SPORT', 'set "KO_SELF=%~f0"', `start "" /min powershell -NoProfile -STA -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText($env:KO_SELF,[Text.Encoding]::UTF8);Invoke-Expression $s.Substring($s.LastIndexOf('#KO'+'#'))"`, "exit /b", ""].join("\r\n");
  const CSS = `.kst p{margin:0 0 12px;line-height:1.6}.kst ol{margin:12px 0 0;padding:0;list-style:none;counter-reset:k;display:grid;gap:12px}.kst li{counter-increment:k;display:grid;grid-template-columns:34px minmax(0,1fr);gap:10px;line-height:1.55}.kst li:before{content:counter(k);width:34px;height:34px;border-radius:50%;background:var(--ink);color:var(--card);font-weight:800;display:grid;place-items:center}.kst .on{border:2px solid var(--green);border-radius:14px;padding:12px 14px;font-weight:700;line-height:1.5}.kst .no{border:2px solid var(--red);border-radius:14px;padding:12px 14px;line-height:1.55;margin-top:12px}.kst .lk{border:0;background:transparent;color:inherit;text-decoration:underline;font:inherit;font-size:14px;padding:12px 0;cursor:pointer}.kst b{font-weight:700}`;
  const WIN = () => /Windows NT/.test(navigator.userAgent); // (كمبيوتر المحل ممكن شاشتو لمس)
  window.KOSetup = function (H, box, b) {
    if (!document.getElementById("kst-css")) { const s = document.createElement("style"); s.id = "kst-css"; s.textContent = CSS; document.head.appendChild(s); }
    const api = async (a, body) => { const r = await fetch("/api/branch/" + a, { method: body ? "POST" : "GET", cache: "no-store", headers: { "content-type": "application/json", ...(H.st ? { "x-ko-st": H.st } : { authorization: "Bearer " + H.tok() }) }, body: body && JSON.stringify(body) }), j = await r.json().catch(() => ({ no: 1 })); if (!r.ok || j.no) throw new Error(j.error || "النت ضعيف، جرّب كمان مرة"); return j; };
    let url = "", t = "";
    const save = () => { const a = document.createElement("a"); a.href = url; a.download = "KO-SPORT-Print.bat"; document.body.appendChild(a); a.click(); a.remove(); };
    box.className = "kst"; if (!WIN()) { box.innerHTML = "<p>افتح هالصفحة من الكمبيوتر يلي عليه الطابعة (ويندوز)، وبتلاقي هون زر واحد بيعمل كلشي.</p>"; return; }
    const first = (er) => { box.innerHTML = `<button type="button" class="btn btn-red" style="width:100%" data-kgo>${H.st ? "نزّل الملف" : "شغّل الطابعة على هالكمبيوتر"}</button>${er ? `<div class="no">${H.esc(er)}</div>` : ""}`; };
    const steps = () => { box.innerHTML = `<ol><li><span>نزل ملف اسمو <b dir="ltr">KO-SPORT-Print</b> (فوق عاليمين بالمتصفح). إذا طلع جنبو <b>Keep</b> أو «احتفاظ»، اكبسها.${/^ar/i.test(navigator.language || "") ? "" : " وإذا طلعت فوقو نافذة <b>Translate</b>، سكّرها من ×."}</span></li><li><span>اكبس عالملف ليفتح. إذا الويندوز سألك، اكبس <b>Run</b> («تشغيل»). وإذا طلعت شاشة زرقا: <b>More info</b> وبعدها <b>Run anyway</b>.</span></li><li><span>بتفتح نافذة الطباعة. إذا طلع فوقها سؤال فيه <b>Allow</b> و <b>Block</b>، اكبس <b>Allow</b> («السماح»). بتطلع لصاقة تجربة، وخلص.</span></li></ol><div data-kst></div><button type="button" class="lk" data-kdl>ما نزل الملف؟ نزّلو كمان مرة</button><p style="margin:0;font-size:14px;opacity:.8">الويندوز منعو نهائياً؟ افتح تطبيق Claude على هالكمبيوتر واكتبلو «ركّبلي الطابعة»، وهوي بيكمّل.</p>`; };
    async function go(x) {
      x.disabled = true; x.textContent = "لحظة…";
      try { const [k, r] = await Promise.all([api("st-new", {}), fetch("/assets/print-setup.txt?v=912")]); if (!r.ok) throw new Error("ما نزل الملف، جرّب كمان مرة"); t = k.t; const ps = (await r.text()).replace(/\r/g, "").replace("__T__", t).replace("__B__", b === "q" ? "q" : "m"); if (!/^#KO#/.test(ps)) throw new Error("ما نزل الملف، جرّب كمان مرة"); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([HEAD + ps.replace(/\n/g, "\r\n")], { type: "application/octet-stream" })); save(); steps(); if (!H.st) watch(); }
      catch (e) { first(e.message); }
    }
    async function watch() { // شو صار بالملف: من السيرفر، كل كم ثانية
      const t0 = Date.now(), my = t; while (box.isConnected && t === my && Date.now() - t0 < 40 * 60e3) {
        await new Promise((r) => setTimeout(r, Date.now() - t0 < 5 * 60e3 ? 3000 : 10000)); if (document.hidden) continue; let j; try { j = await api("st-get?t=" + t); } catch (e) { continue; } const s = box.querySelector("[data-kst]"); if (!s) return;
        if (j.took && j.ok !== 0) { box.innerHTML = `<div class="on">✓ الطباعة شغّالة على «${H.esc(j.n)}». أي منتج بتحفظو من الهاتف، لصاقاتو بتطلع من هون لحالها.</div>${H.acc ? `<p style="margin:12px 0 0">موظف بيقعد على هالكمبيوتر؟ اكبس «تسجيل خروج» فوق لحتى ما يشوف حسابك. الطباعة بتضل شغّالة.</p>` : ""}<button type="button" class="lk" data-kgo>ركّبها من جديد</button>`; return; }
        if (j.lat && !j.ok) s.innerHTML = `<div class="no">${/none n?o?drv/.test(j.log) ? "الطابعة موصولة، بس تعريفها مو مركّب على هالكمبيوتر. كمّل من النافذة يلي فتحها الملف." : /none off/.test(j.log) ? "الملف اشتغل بس ما لقى الطابعة. شغّلها ووصّل شريطها بالكمبيوتر، والنافذة يلي فتحها الملف بتكمّل لحالها." : /size err/.test(j.log) ? "كلشي تمام إلا قياس اللصاقة. احكي لـ Claude: «القياس ما زبط عالكمبيوتر التاني»، والتفاصيل وصلتو." : /printers /.test(j.log) && !/size /.test(j.log) ? "الملف اشتغل بس ما لقى الطابعة. شغّلها ووصّلها بالكمبيوتر، واكبس «جرّب كمان مرة» بالنافذة يلي فتحها الملف." : "الملف اشتغل وصار معو خطأ. احكي لـ Claude: «ملف الطباعة ما زبط»، والتفاصيل وصلتو."}</div>`;
      }
    }
    first(); box.onclick = (e) => { const x = e.target.closest("[data-kgo]"); if (x) return void go(x); if (e.target.closest("[data-kdl]")) save(); };
  };
})();
