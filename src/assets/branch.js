/* KO SPORT — مبيعات الفرعين وكاشير الباركود (صاحب المتجر 24/12/2026).
   store.js بيحمّل هالملف بس لما تنفتح #/branch (صاحب المتجر أو موظف فرع)، فما بيوصل شي منو للزباين. السيرفر (branchApi) هوي يلي بيتأكّد مين مسموحلو.
   #/branch/q و #/branch/m = الكاشير   ·   #/branch/<فرع>/tags = باركودات ولصاقات (صاحب المتجر)   ·   #/branch/<فرع>/print = صفحة الطباعة عالكمبيوتر   ·   #/branch = تقارير صاحب المتجر */
(function () {
  "use strict";
  let H, app, root, S, cam = null, ac = null, T = null;
  const BR = { q: "فرع قدسيا", m: "فرع المرجة" };
  const MODE = { s: { t: "بيع", go: "أكّد البيع", ok: "انسجّل البيع" }, r: { t: "مرتجع", go: "أكّد المرتجع", ok: "انسجّل المرتجع" }, i: { t: "وصل بضاعة", go: "ضيف عالمخزون", ok: "انضافت البضاعة" }, c: { t: "جرد", go: "أكّد الجرد", ok: "انسجّل الجرد" }, o: { t: "نقل", go: "انقل البضاعة", ok: "انتقلت البضاعة" } };
  const HELPI = "بضاعة جديدة وصلت عالفرع: بتنزاد عالمخزون. إذا سعرها عليك غير القديم، اكتب كلفة القطعة، والمتوسط بينحسب لحالو."; // لصاحب المتجر (الموظف ما بيشوف الكلفة)
  const HELP = { s: "اقرا باركود كل قطعة انباعت، وبعدين أكّد.", r: "زبون رجّع بضاعة: بتنقص من المبيعات وبترجع عالمخزون.", i: "بضاعة جديدة وصلت عالفرع: بتنزاد عالمخزون.", c: "اكتب العدد الموجود فعلاً بالفرع، والرقم القديم بيتصحّح.", o: "بضاعة رايحة عالفرع التاني: بتنقص من هون وبتنزاد هونيك." };
  const LOW = 0.9; // (صاحب المتجر 25/12/2026: «10% تحت السعر») بيعة أقل من هيك: «متأكد؟»، وإذا موظف: بيوصل خبر لصاحب المتجر (BR_LOW بـ _worker.js)
  const oth = (b) => (b === "q" ? "m" : "q"), SRC = { w: "جملة", x: "مو بالموقع", g: "انحذف من الموقع" };
  const $ = (q, r) => (r || root).querySelector(q), $$ = (q, r) => [...(r || root).querySelectorAll(q)];
  const esc = (s) => H.esc(s), sale = (m) => m === "s" || m === "r";
  const lat = (s) => String(s == null ? "" : s).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g, ".").replace(/[٬,](?=\d{3})/g, "");
  const costIn = (v) => { const n = parseFloat(lat(v).replace(/,/g, ".").replace(/[^\d.]/g, "")); return Number.isFinite(n) ? Math.min(100000, Math.round(n * 1e4) / 1e4) : null; }; // «8,5» و«8.5$» = 8.5، وفاضية = null
  // قارئ باركود موصول كتب بخانة رقم: هاد باركود مو عدد. bu = الأرقام يلي انكتبت بسرعة ما بيقدر عليها إنسان (الخانة ممكن يكون فيها رقم من قبل، فمنفصلو عنها)
  let bu = "", buT = 0; const burst = (e) => { const n = performance.now(); if (/^[0-9A-Za-z]$/.test(e.key)) { bu = n - buT < 60 ? bu + e.key : e.key; buT = n; } else if (e.key !== "Enter" && e.key !== "Shift") bu = ""; };
  const gunOf = (v) => { const c = codeOf(bu.length > 6 && performance.now() - buT < 400 ? bu : v); return /[A-Za-z]/.test(c) || (!/\./.test(c) && c.replace(/\D/g, "").length >= 7) ? c : ""; };
  const norm = (t) => lat(t).toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const codeOf = (s) => { const t = lat(s).trim(); return !/^[0-9A-Za-z._\/+$% -]{3,40}$/.test(t) ? "" : /^0\d{12}$/.test(t) ? t.slice(1) : t; };
  const usd = (n) => n == null ? "بلا سعر" : `<bdi dir="ltr">${n < 0 ? "−" : ""}$${Math.abs(Math.round(n * 100) / 100).toLocaleString("en-US")}</bdi>`;
  const syp = (n) => `<bdi>${Math.round(n).toLocaleString("en-US")} ل.س</bdi>`;
  const pcs = (n) => { const k = Math.abs(n); return k === 1 ? "قطعة" : k === 2 ? "قطعتين" : `<bdi dir="ltr">${n.toLocaleString("en-US")}</bdi> ${k >= 3 && k <= 10 ? "قطع" : "قطعة"}`; };
  const tm = (t) => { try { return new Date(t).toLocaleTimeString("ar-SY", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Damascus" }); } catch (e) { return ""; } };
  const dt = (t) => { try { return new Date(t).toLocaleDateString("ar-SY", { day: "numeric", month: "numeric", timeZone: "Asia/Damascus" }) + " " + tm(t); } catch (e) { return ""; } };
  const newOp = () => (Math.random().toString(36).slice(2, 10) + Date.now().toString(36) + "0000000000").slice(0, 18);
  const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: (k, v) => { const t = JSON.stringify(v); try { localStorage.setItem(k, t); } catch (e) { if (k.startsWith(SN)) return; try { snapDel(); localStorage.setItem(k, t); } catch (x) {} } } }; // التخزين امتلا: نسخة المنتجات المحفوظة بتنمسح أول، لحتى البيعات والسلة ينحفظو
  const live = () => root && root.isConnected;
  const SN = "ko_brs", snapDel = () => { for (const k of Object.keys(localStorage)) if (k.startsWith(SN)) localStorage.removeItem(k); };

  // ---------- اللصاقات الفورية (v892، صاحب المتجر 29/12/2026: «بدي لما دخّل بضاعة جديدة أو اجرد وبدي طالع لصاقات، تكون فورية!!! بدون تدخل مني») ----------
  // LB = إعداداتها من السيرفر، نفسها لكل أجهزتو: sz القياس، pr السعر عليها، st شكلها (ST)، au: 1 = السيرفر نفسو بيبعت طلب الطباعة أول ما ينحفظ (pjAdd بـ _worker.js)، والكمبيوتر بيطبع لحالو (station).
  // (v903، صاحب المتجر 1/1/2027: «خلي فقط التنين هوي الباركود ولوغو KO الموصول») شكلين بس: 1 و6، وأي شكل قديم محفوظ بيصير 1
  const st2 = (x) => ({ ...x, st: +x.st === 6 ? 6 : 1 }); let LB = st2({ sz: "40x25", pr: 0, au: 1, ...ls.get("ko_brlb", {}) }); const lbSet = (x) => { if (x) { LB = x = st2(x); ls.set("ko_brlb", x); } };
  const lbl = (n) => (n === 1 ? "لصاقة" : n === 2 ? "لصاقتين" : `${n.toLocaleString("en-US")} ${n >= 3 && n <= 10 ? "لصاقات" : "لصاقة"}`);
  // سطر الحالة بالرسالة نفسها: «عم تنطبع…» ← «عم تطلع من الطابعة ✓»، أو «الكمبيوتر ما رد لسا»
  const ajH = (op, n) => `<div class="brx-aj" data-aj="${esc(op)}"><span>عم تنطبع ${lbl(n)}…</span></div>`, AJ = new Map(); // AJ = آخر حالة، لأن الرسالة بترجع تنرسم
  const ajPut = (x, html, ok) => { AJ.set(x.dataset.aj, [html, ok]); x.classList.toggle("ok", !!ok); x.innerHTML = html; }, ajFix = () => $$("[data-aj]").forEach((x) => { const v = AJ.get(x.dataset.aj); if (v) ajPut(x, ...v); });
  const secs = (ms) => (ms > 0 && ms < 60e3 ? `وصلت بـ ${ms < 950 ? (Math.max(1, Math.round(ms / 100)) / 10).toFixed(1) + " ثانية" : ms < 1500 ? "ثانية" : ms < 2500 ? "ثانيتين" : Math.round(ms / 1000) + (ms < 10500 ? " ثواني" : " ثانية")}` : "");
  // (v900) السيرفر بيضل ماسك السؤال وبيجاوب أول ما الكمبيوتر ياخدها، فالخبر بيطلع بلحظتو. الرسالة ممكن تنرسم بعد ما يوصل الجواب: AJ بيتذكّرو
  const AW = new Set(); function ajGo(op, n) {
    if (AW.has(op)) return; AW.add(op); const t0 = Date.now(), el = () => (live() ? $(`[data-aj="${op}"]`) : null), put = (h, ok) => { const x = el(); if (x) ajPut(x, h, ok); else AJ.set(op, [h, ok]); }, bye = (h, ok) => { AW.delete(op); put(h, ok); }; let q = 0;
    (async function tick() {
      const old = Date.now() - t0; if (old > 45e3 && !el()) return void AW.delete(op); let st = "", ms = 0, hw = 0; if (!document.hidden) { const t = Date.now(); try { const j = await api(`job?op=${op}&w=12000&q=${q}`, null, 20000); st = j.st; q = j.q || q; ms = j.ms; hw = Date.now() - t > 3000; } catch (e) {} }
      if (st === "d") return bye(`<span>✓ ${lbl(n)} عم ${n === 1 ? "تطلع" : "يطلعو"} من الطابعة${ms ? `<small>${secs(ms)}</small>` : ""}</span><button type="button" class="brx-lk" data-agn="${esc(op)}">كمان مرة</button>`, 1);
      if (st === "x") return bye("<span>انلغت الطباعة.</span>");
      if (Date.now() - t0 > 40e3) put(`<span>الكمبيوتر ما رد لسا. افتح «طباعة اللصاقات» من سطح المكتب، و${n === 1 ? "بتطلع لحالها" : "بيطلعو لحالهن"}.</span>`);
      setTimeout(tick, hw ? 50 : old < 60e3 ? 1500 : 6000);
    })();
  }
  // ---------- الخط السريع (v900، صاحب المتجر 31/12/2026: «بدي يوصل الباركود ويطلع عالطابعة بنص ثانية») ----------
  // قبل: الهاتف كان ينطر السيرفر يحفظ المنتج كلو، وبعدها يطلع طلب الطباعة. هلق الهاتف بيعمل أسطر اللصاقات لحالو وبيبعتها دغري مع الكبسة، والحفظ ماشي سوا بنفس رقم الطلب (فما بتنطبع مرتين، والسيرفر بيتأكد من الأرقام: fx).
  // رقم الباركود بينحسب من الصنف نفسو (brGen وbrShort بـ _worker.js)، فالهاتف بيعرفو من قبل. ممنوع يتغيّر الحساب بمكان بلا التاني.
  const hex = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join(""), ckd = (d, a) => d + ((10 - ([...d].reduce((s, x, i) => s + +x * (i % 2 ? 4 - a : a), 0) % 10)) % 10);
  async function codeFor(k, M) { // [الطويل، القصير]. M = كل الباركودات يلي بيعرفها هالجهاز
    const own = (re) => { for (const [c, q] of M) if (q === k && re.test(c)) return c; return ""; }, mk = async (t, p, len) => { for (let n = 0; n < 40; n++) { const c = ckd(p + String(parseInt((await hex(t + k + "|" + n)).slice(0, 12), 16) % 10 ** len).padStart(len, "0"), len === 9 ? 1 : 3); if (c !== TEST8 && (!M.has(c) || M.get(c) === k)) return c; } return ""; };
    return [own(/^200\d{10}$/) || (await mk("ko-br|", "200", 9)), own(/^2\d{7}$/) || (await mk("ko-b8|", "2", 6))];
  }
  const TEST8 = "20000004"; let JQ = Promise.resolve();
  // L = [[الصنف، الاسم، النوع، السعر، كم]]. بيرجّع وعد: 1 = وصل. واحد ورا واحد، لحتى ما طلبين بنفس اللحظة يمحو بعض
  function fast(op, L, M) { hot(1); const f = async () => { try { const rows = await Promise.all(L.map(async ([k, n, o, p, q]) => { const [c, e] = await codeFor(k, M); return { k, c, e, n: String(n).trim().slice(0, 90), o, p, q }; })); if (rows.some((r) => !r.c || !r.e)) return 0; await api("job", { op, ts: Date.now() + ((G || S || {}).off || 0), au: 1, rows, lb: LB }, 9000); return 1; } catch (e) { return 0; } }; return (JQ = JQ.then(f, f)); }
  const hotT = {}; function hot(x) { const n = Date.now(); if (x || n - (hotT.a || 0) < 20e3) { if (x) hotT.a = n; return; } hotT.a = n; api("hot", { h: 1 }, 6000).catch(() => {}); } // الكمبيوتر بيصير يطلّع أسرع، والخط بيضل دافي قبل الكبسة
  const fxT = (j) => { if (j && j.fx) H.toast(`${lbl(j.fx)} انطبعت برقم غلط، ارميها. عم تنطبع الصحيحة هلق.`); };
  async function again(x) { // «كمان مرة»: نفس اللصاقات من جديد
    const op = newOp(), t = x.textContent; x.disabled = true; x.textContent = "لحظة…";
    try { const j = await api("job", { op, again: x.dataset.agn }), p = x.closest("[data-aj]"); if (p) { if (G && G.msg) G.msg = G.msg.replace(/<div class="brx-aj"[\s\S]*?<\/div>/, ajH(op, j.q)); p.outerHTML = ajH(op, j.q); ajGo(op, j.q); } else { x.textContent = "انبعتت ✓"; H.toast(`عم تنطبع ${lbl(j.q)}`); setTimeout(() => { if (x.isConnected) { x.disabled = false; x.textContent = t; } }, 4000); } }
    catch (e) { x.disabled = false; x.textContent = t; H.toast(esc(e.message)); }
  }

  // (1/1/2027، «لصاقات الباركود ما عم تفتح») الجواب لازم يوصل كامل: كان إذا انقطع النت بنصو (VPN) ينحسب «جواب فاضي»، وينحفظ بالجهاز محل المنتجات، فتضل الصفحة على «جاري التحميل» بكل فتحة بعدها.
  // وإذا وقف بنصو بلا ما ينقطع: 9 ثواني بلا ولا بايت = نت مقطوع (المهلة كانت توقف أول ما يبلّش الجواب). جواب «تمام» وفيه شي مو JSON (صفحة حجب مثلاً) = نت مقطوع كمان
  async function api(act, body, ms) {
    if (H.ready) { const p = H.ready(); if (p) await p; } // (cash.js) جاي من التطبيق وعم يبدّل التذكرة بدخول
    const sk = H.sub === "print" ? ls.get("ko_stk", "") : "", tok = sk ? "" : (H.acct() || {}).token || "", hd = sk ? { "x-ko-st": sk } : { authorization: "Bearer " + tok }, ab = new AbortController(), pic = body instanceof Blob;
    let r, j = null, s = "", t = setTimeout(() => ab.abort(), ms || 25000); try { r = await fetch("/api/branch/" + act, body ? { method: "POST", headers: { "content-type": pic ? body.type : "application/json", ...hd }, body: pic ? body : JSON.stringify(body), signal: ab.signal } : { headers: hd, cache: "no-store", signal: ab.signal });
      if (r.body && r.body.getReader) { const rd = r.body.getReader(), D = new TextDecoder(); for (;;) { clearTimeout(t); t = setTimeout(() => ab.abort(), 9000); const { done, value } = await rd.read(); if (done) break; s += D.decode(value, { stream: true }); } s += D.decode(); } else s = await r.text();
      try { j = JSON.parse(s); } catch (e) { if (r.ok) throw e; } if (!j || typeof j !== "object") { if (r.ok) throw new Error("فاضي"); j = {}; } }
    catch (e) { const x = new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"); x.net = 1; throw x; } finally { clearTimeout(t); }
    if (r.status === 401 && H.renew) { const f = H.renew; H.renew = null; await f(); return api(act, body, ms); } // الدخول المحفوظ بهالمتصفح قديم: التذكرة بتجدّدو
    if (!r.ok) { const x = new Error(j.error || "صار خطأ (" + r.status + ")"); x.st = r.status; x.net = r.status >= 500 || r.status === 401; throw x; }
    return j;
  }

  const CSS = `.brx{max-width:900px;margin:0 auto}.brx .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.brx .row>*{min-width:0}
.brx-tabs{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:4px 0 14px;padding-bottom:2px}.brx-tabs button,.brx-u button{flex:none;font:inherit;font-size:15px;font-weight:600;padding:9px 15px;border-radius:999px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));cursor:pointer;min-height:42px}
.brx-tabs button.on,.brx-u button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card));border-color:transparent}
.brx-tabs[data-modes]{overflow:visible;gap:5px}.brx-tabs[data-modes] button{flex:1 1 auto;padding:9px 4px;white-space:nowrap}
.brx-note{color:var(--muted);font-size:14px;margin:0 0 12px;line-height:1.6}
.brx-box{background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));border:1px solid var(--line);border-radius:var(--radius);padding:14px;margin:0 0 12px}
.brx-box h2{font-size:18px;margin:0 0 10px}
.brx-cam{position:relative;border-radius:var(--radius);overflow:hidden;background:#111;height:min(42vh,calc((100vw - 32px)*.78));margin:0 0 10px;touch-action:manipulation}.brx-cam.big{height:min(48vh,calc((100vw - 32px)*.9))}
.brx-cam video{width:100%;height:100%;object-fit:cover;display:block}
.brx-cam i{position:absolute;inset:16% 8% 22%;border:2px solid #f4d98b;border-radius:14px;box-shadow:0 0 0 999px rgba(0,0,0,.16);pointer-events:none;transition:border-color .12s}.brx-cam.hit i{border-color:#37d67a;border-width:5px}
.brx-cam [data-hint]{position:absolute;top:9px;inset-inline:9px;width:fit-content;max-width:100%;box-sizing:border-box;margin:0 auto;padding:8px 14px;border-radius:14px;background:rgba(0,0,0,.72);color:#fff;font-weight:600;font-size:15px;line-height:1.4;text-align:center;word-break:break-word;pointer-events:none}.brx-cam [data-hint][hidden]{display:none}.brx-cam.hit [data-hint]{background:#12813f}
.brx-cam .b{position:absolute;bottom:8px;inset-inline:8px;display:flex;gap:6px;justify-content:center}.brx-cam .b button{font:600 14px/1 var(--body);color:#fff;background:rgba(0,0,0,.68);border:0;border-radius:999px;padding:0 13px;min-height:44px;cursor:pointer;white-space:nowrap}.brx-cam .b button[hidden]{display:none}
.brx-cam{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.brx-cam [data-cnt]{position:absolute;inset:0;margin:auto;width:fit-content;height:fit-content;min-width:92px;padding:4px 20px;box-sizing:border-box;border-radius:22px;background:rgba(18,129,63,.92);color:#fff;font:800 60px/1.25 var(--head);text-align:center;direction:ltr;pointer-events:none;opacity:0}.brx-cam [data-cnt].on{animation:brxcnt 1.1s ease-out}@keyframes brxcnt{0%{opacity:1;transform:scale(1.18)}14%,70%{opacity:1;transform:none}100%{opacity:0;transform:none}}
.brx-now{border:2px solid var(--green);border-radius:var(--radius);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));padding:11px 12px;margin:0 0 10px}.brx-now[hidden]{display:none}.brx-now,.brx [data-try]{user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.brx-now b{display:block;line-height:1.35;word-break:break-word}.brx-now small{margin:2px 0 9px;line-height:1.45}
.brx-now .q{display:flex;gap:8px}.brx-now .q button{flex:none;width:62px;min-height:58px;border-radius:14px;border:1px solid var(--line);background:transparent;color:inherit;font-size:30px;line-height:1;cursor:pointer;touch-action:manipulation}.brx .brx-now .q input{flex:1;min-width:0;min-height:58px;padding:4px 8px;text-align:center;font-size:28px;font-weight:800;border-width:2px}
.brx-now .c{display:flex;gap:8px;align-items:center;margin-top:9px;font-weight:600}.brx-now .c span{flex:none}.brx .brx-now .c input{flex:1;min-width:0;text-align:center;font-size:20px;font-weight:700}
.brx-av{grid-column:1/-1}.brx-av label{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0 0;line-height:1.4;font-size:15px}.brx-av label[hidden]{display:none}.brx .brx-av label input{width:92px;flex:none;text-align:center}.brx .brx-av small{margin:8px 0 0;line-height:1.5;color:inherit;opacity:.85}.brx-av small b{display:inline!important}
.brx .brx-now .brx-bad,.brx-line .brx-bad{font-size:14px;line-height:1.45;margin-top:2px}
.brx .btn{min-height:50px}.brx-wide{width:100%}
.brx-cr{display:flex;justify-content:space-between;align-items:center;gap:10px;opacity:1}.brx-cr:empty{display:none}.brx-cr a{padding:7px 0;font-size:15px}.brx-cr a+a{border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-weight:600;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink))}
.brx input,.brx select{font:inherit;font-size:16px;width:100%;box-sizing:border-box;min-height:48px;padding:10px 13px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink))}
.brx-sug{display:grid;gap:6px;margin-top:8px}.brx-pick{display:flex;gap:10px;align-items:center;width:100%;text-align:start;font:inherit;padding:7px;border:1px solid var(--line);border-radius:12px;background:transparent;color:inherit;cursor:pointer}
.brx-pick span,.brx-li>div{flex:1;min-width:0;line-height:1.4}.brx-pick small,.brx small{color:var(--muted);display:block;font-size:13px}
.brx-hr{display:flex;gap:6px;align-items:stretch}.brx-hr .brx-pick{flex:1;min-width:0}.brx-hb{flex:none;min-width:62px;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--red);font:600 14px/1.3 var(--body);cursor:pointer}.brx-hb.on{background:var(--red);border-color:var(--red);color:#fff}
.brx-im{width:52px;height:52px;object-fit:contain;border-radius:9px;background:#fff;border:1px solid var(--line);flex:none}
.brx-li{display:flex;gap:10px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}.brx-li:first-child{border-top:0;padding-top:0}
.brx-line{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px 10px;padding:12px 0;border-top:1px solid var(--line);align-items:center}.brx-line:first-child{border-top:0}
.brx-line b,.brx-li b{font-weight:700;word-break:break-word}.brx-line .q{grid-column:1/-1;display:flex;gap:8px;align-items:center}
.brx-line .q button{flex:none;width:46px;height:46px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font-size:23px;line-height:1;cursor:pointer}.brx-line .q input{width:70px;flex:none;text-align:center;padding:8px 4px}.brx-line .q .brx-lk{flex:0 1 auto;width:auto;height:auto;min-height:44px;border:0;font-size:14px;line-height:1.4}
.brx-line .pr{display:flex;align-items:center;gap:6px;flex:1;min-width:0}.brx-line .pr input{width:100%;min-width:64px;flex:1}
.brx-x{border:0;background:transparent;color:var(--muted);font-size:20px;width:42px;height:42px;cursor:pointer}
.brx input::placeholder{color:var(--muted)}.brx-sum{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:19px;font-weight:800;border-top:1.5px solid var(--line);padding-top:12px;margin-top:4px}
.brx-u{display:flex;gap:6px}.brx-u button{padding:6px 12px;min-height:36px;font-size:14px}
.brx-ok{border-color:var(--green)}.brx-aj{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin-top:10px;font-weight:600;line-height:1.5}.brx-aj span{flex:1;min-width:180px}.brx-aj.ok span{color:var(--green)}.brx-aj .brx-lk{margin:0}.brx .brx-bad{color:var(--red);font-weight:600}html[data-theme=dark] .brx .brx-bad{color:#ff7b82}
.brx-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.brx-two>*{min-width:0}.brx-k{font-size:27px;font-weight:800;line-height:1.25;font-family:var(--head)}.brx-kv{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid var(--line);font-size:15px}
.brx-lk{border:0;background:transparent;color:inherit;text-decoration:underline;font:inherit;font-size:14px;padding:10px 6px;cursor:pointer;flex:none}
.brx-void{opacity:.55}.brx-void b{text-decoration:line-through}
.brx-n{flex:none;min-width:50px;text-align:center;font-weight:800;font-size:17px}.brx-n small{font-weight:400}
.brx-cost input{width:112px;flex:none;text-align:center}
.brx textarea{font:inherit;font-size:16px;width:100%;box-sizing:border-box;padding:10px 13px;border:1.5px solid var(--line);border-radius:12px;background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink))}.brx textarea::placeholder{color:var(--muted)}.brx-f{display:grid;gap:10px}.brx-f[hidden]{display:none}
.brx-ck{display:flex;gap:10px;align-items:flex-start;min-height:44px;line-height:1.5;cursor:pointer}.brx .brx-ck input{width:24px;height:24px;min-height:24px;flex:none;margin:0}
.brx-phs{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.brx-phs .btn{min-height:48px;padding:10px 18px}.brx-th{position:relative;width:88px;height:88px;flex:none}.brx-th img{width:100%;height:100%;object-fit:cover;border-radius:12px;border:1px solid var(--line);background:#fff;cursor:pointer}.brx-th i{position:absolute;inset-inline:3px;bottom:3px;padding:2px 4px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font-size:11px;line-height:1.35;font-style:normal;text-align:center;pointer-events:none}.brx-th i.bad{background:#b3261e}.brx-th button{position:absolute;top:-8px;inset-inline-start:-8px;width:32px;height:32px;border:0;border-radius:50%;background:#111;color:#fff;font-size:14px;cursor:pointer}
.brx-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:4px 0 14px}.brx-seg button{font:inherit;font-size:15px;font-weight:600;line-height:1.35;padding:8px 4px;min-height:56px;border-radius:14px;border:1px solid var(--line);background:var(--c-card-bg,var(--card));color:var(--c-card-fg,var(--ink));cursor:pointer}.brx .brx-seg small{color:inherit;opacity:.75;font-weight:600}.brx-seg button.on{background:var(--c-card-fg,var(--ink));color:var(--c-card-bg,var(--card));border-color:transparent}
.brx-pv{direction:ltr;overflow:hidden;margin:0 auto;border:1px solid var(--line);border-radius:8px;background:#fff}.brx-pv iframe{border:0;display:block;transform-origin:top left;pointer-events:none}
.brx-sts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.brx-st{display:grid;gap:8px;justify-items:center;align-content:start;min-width:0;padding:10px 6px;border:2px solid var(--line);border-radius:14px;background:transparent;color:inherit;font:inherit;font-size:14px;line-height:1.35;cursor:pointer}.brx-st .brx-pv{display:block}.brx-st b{font-weight:600}.brx-st[aria-pressed=true]{border-color:var(--green)}.brx-st[aria-pressed=true] b:before{content:"✓ ";color:var(--green)}.brx-st:only-child{grid-column:1/-1}
@media(max-width:560px){.brx-two{grid-template-columns:1fr}}@media(min-width:561px){.brx-seg{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:379px){.brx-box{padding:12px 11px}.brx-line .q{gap:6px}.brx-line .q button{width:42px}.brx .brx-line .q>input{width:54px}.brx .brx-line .pr input{padding:8px 5px;min-width:0;text-align:center}.brx-tabs[data-modes] button{font-size:14px;padding:9px 2px}}`;
  const img = (u) => `<img class="brx-im" src="${esc(H.imgW(u, 160))}" alt="" loading="lazy" decoding="async">`;
  function shell(html) { stopCam(); app.innerHTML = `<div class="brx" data-brx>${html}</div>`; root = app.firstElementChild; app.onclick = app.onchange = null; }

  // ---------- الكاشير ----------
  // لائحة السيرفر ممكن تتأخر لحد دقيقة: آخر العمليات من هالموبايل منتذكّرها 10 دقايق، لحتى ما يفكّرها ما انسجّلت ويعيدها
  const recent = (b) => ls.get("ko_brl_" + b, []).filter((o) => Date.now() - o.ts < 10 * 60e3);
  const remember = (b, o) => ls.set("ko_brl_" + b, [o, ...recent(b).filter((x) => x.op !== o.op)].slice(0, 40));
  const nameOf = (k) => { const j = k.indexOf("|"), id = j < 0 ? k : k.slice(0, j), p = S.by.get(id); const opt = j < 0 ? "" : k.slice(j + 1); return { id, opt, name: p ? p[1] : /^x:/.test(id) ? "منتج محذوف" : id, price: p ? (p[5] && p[5][opt] != null ? p[5][opt] : p[2]) : 0, img: p ? p[3] : "", src: p ? p[6] : "" }; };
  const QK = "ko_brq", queue = () => ls.get(QK, []);
  const cartKey = () => "ko_brc_" + S.b;
  const keep = () => { if (S.ok) ls.set(cartKey(), { mode: S.mode, cart: [...S.cart, ...S.lost], at: Date.now(), held: S.held }); }; // قبل ما توصل المنتجات: السلة المحفوظة ما بتنلمس

  // (v838، صاحب المتجر: «فتح الكاشير جداً بطيء، بدي سرعة البرق»): آخر المنتجات والباركودات والمخزون محفوظين بالجهاز، فالكاشير والكاميرا بيفتحو فوراً بلا ما يستنّو النت.
  // وبنفس الوقت بيجي الجديد من السيرفر (sync) وبيتبدّل بمكانو (load): السلة بتضل، والسعر يلي تغيّر بيتصلّح. بلا نت: بيشتغل على آخر نسخة، والبيعات بتنبعت لما يرجع.
  // ko_brs = {p الحساب, h بصمة, own, items, codes} للفرعين سوا   ·   ko_brs_<فرع> = {p, at, rate, off, stock, today}   ·   ko_brs_t = قسم الباركودات. بتنمسح إذا السيرفر رفض الحساب
  const ph0 = () => String((((H.acct() || {}).account) || {}).phone || ""), dayOf = (t) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10), WEEK = 7 * 864e5;
  function snapGet(b) {
    const p = ph0(), a = p && ls.get(SN, null); if (!a || a.p !== p || !a.items) return null;
    const D = Object.keys(BR).map((x) => [x, ls.get(SN + "_" + x, null)]).filter((x) => x[1] && x[1].p === p && Date.now() - x[1].at < WEEK), me = (D.find((x) => x[0] === b) || [])[1], any = me || (D[0] || [])[1]; if (!any) return null; // أول مرة بفتح الفرع التاني: المنتجات معروفة، والمخزون بيوصل بعد شوي
    return { own: a.own, items: a.items, codes: a.codes, om: a.om, rate: any.rate, off: any.off, at: any.at, stock: me ? me.stock : null, today: me ? me.today.filter((o) => dayOf(o.ts) === dayOf(Date.now() + any.off)) : [] };
  }
  let snT = 0;
  const snapPut = (s) => { clearTimeout(snT); snT = setTimeout(() => { const p = ph0(); if (p && s.ok && !s.nost) ls.set(SN + "_" + s.b, { p, at: s.at, rate: s.rate, off: s.off, stock: s.stock, today: s.today }); }, 500); };
  // أثر العملية على المخزون (d = -1: إلغاء)
  function shift(st, m, i, d) { for (const [k, q] of i) { const h = st[k]; if (m === "c") { if (d > 0) st[k] = q; } else if (m === "i") { if (d > 0 || h != null) st[k] = (h || 0) + q * d; } else if (h != null) st[k] = h + (m === "r" ? q : -q) * d; } } // (نقل بينقص متل البيع)
  const learn = (c, k, it) => { if (it) merge(S.items, S.by, { item: it }); S.code.set(c, k); S.learn.push([c, k, it]); };
  const crumb = (s) => (s.own ? `<a href="#/branch">‹ مبيعات الفرعين</a><a data-tagl href="#/branch/${s.b}/tags">باركودات ولصاقات</a>` : H.lite ? "" : `<a href="#/account">‹ حسابي</a>`); // (الصفحة السريعة فيها «حسابي» فوق)

  function cashier(b) {
    T = null; document.title = "كاشير " + BR[b]; const old = ls.get("ko_brc_" + b, null), fr12 = (o) => o && o.cart.length && Date.now() - o.at < 12 * 3600e3, sn = snapGet(b);
    // (صاحب المتجر 24/12/2026: «بدي دايماً أول ما يفتح الباركود يكون عالبيع، وإذا غير هيك الموظف بغيّرو»). قائمة وصل أو جرد أو نقل ما تأكّدت من قبل ما بتصير بيعة بالغلط: بتنتظر بمربع لحالها (held)
    const held = [...((old && old.held) || []), ...(old && old.mode !== "s" ? [{ mode: old.mode, cart: old.cart, at: old.at }] : [])].filter(fr12);
    // ok: وصلت المنتجات (محفوظة أو جديدة). wait: باركودات انقرت قبلها. lost: أصناف بالسلة لسا ما عرفناها. did/learn: شو صار بهالجلسة، لحتى ما يضيع لما يوصل الجديد
    const s = (S = { b, own: sn ? sn.own : !!H.own, ok: 0, at: 0, rate: 0, off: 0, items: [], by: new Map(), code: new Map(), stock: {}, nost: 1, today: [], mode: "s", held, cart: [], lost: old && old.mode === "s" && fr12(old) ? old.cart : [], cur: "syp", wait: [], did: [], learn: [], av: {}, act: Date.now() });
    shell(`<div class="crumbs brx-cr" data-cr>${crumb(s)}</div><h1 class="page-title">كاشير ${BR[b]}</h1>
      <div class="brx-tabs" data-modes>${Object.keys(MODE).map((m) => `<button type="button" data-mode="${m}">${MODE[m].t}</button>`).join("")}</div><p class="brx-note" data-help></p><div data-nob></div>
      <div data-cam><button type="button" class="btn btn-dark brx-wide" data-camon>افتح الكاميرا واقرا الباركود</button></div><div class="brx-now" data-now hidden></div><div data-cammsg></div>
      <form class="row" data-find style="margin:10px 0 0;flex-wrap:nowrap"><input data-q autocomplete="off" enterkeyhint="search" inputmode="numeric" placeholder="أو اكتب رقم الباركود" aria-label="رقم الباركود"></form>
      <p class="brx-note" data-net hidden style="margin:12px 0 0"></p><div data-msg style="margin-top:12px"></div><div data-held></div><div class="brx-box" data-cart></div><div class="brx-box" data-today></div>`);
    root.addEventListener("click", onCash); for (const t of ["pointerdown", "keydown"]) root.addEventListener(t, () => { s.act = Date.now(); }); taps(); reader(); // القارئ بينزل بالخلفية من أول لحظة
    // ما في إضافة بالاسم: ولا قطعة بتفوت أو بتطلع إلا بباركود (صاحب المتجر 24/12/2026). قارئ الباركود الموصول بالجهاز بيكتب الرقم وبيكبس Enter
    $("[data-find]").addEventListener("submit", (e) => { e.preventDefault(); const q = $("[data-q]"), c = codeOf(q.value); if (!q.value.trim()) return; q.value = ""; if (c) hit(c); else H.toast("هاد مو رقم باركود"); });
    root.addEventListener("change", (e) => { const l = S.cart[+(e.target.closest("[data-i]") || { dataset: { i: -1 } }).dataset.i]; if (!l) return; const v = parseFloat(lat(e.target.value));
      if (e.target.matches("[data-qty]") && gunOf(e.target.value)) { const g = gunOf(e.target.value); cart(); return void scan(g); } if (e.target.matches("[data-qty]")) { l.q = Number.isFinite(v) && v >= (S.mode === "c" ? 0 : 1) ? Math.min(100000, Math.round(v)) : l.q; }
      if (e.target.matches("[data-pr]") && Number.isFinite(v) && v >= 0) { const shown = l.p == null ? "" : priceVal(l.p); if (String(shown) !== String(v)) l.p = S.cur === "syp" ? v / S.rate : v; }
      if (e.target.matches("[data-lbc]")) { l.lb = e.target.checked ? 1 : 0; keep(); const g = $("[data-gt]"); if (g) g.innerHTML = goT(); const c = e.target.parentNode.querySelector("small"); if (c) c.remove(); return; }
      const re = () => { if (!live() || !S || !S.cart) return; if (typing()) { const [a, b] = sums(), h = $("[data-cart] h2"), z = $("[data-cart] .brx-sum"); if (h && z) h.innerHTML = a; if (z) z.innerHTML = b; chT = setTimeout(re, 300); return; } cart(); }; avUp(); clearTimeout(chT); chT = setTimeout(re, 250); }); // الرسم بيتأخر شوي: إذا كتب السعر وكبس «أكّد» فوراً، الزر لازم يضل مكانو لحتى توصل الكبسة (قبل كانت أول كبسة تضيع). وإذا انتقل لخانة تانية: بيستنّى ليخلص، لحتى ما يتسكّر الكيبورد
    if (sn) load(s, sn, 0); else { mode(s.mode); today(); }
    if (AUTO()) startCam(); // (صاحب المتجر: «فورا خليه يفتح كاميرا»)
    if (queue().some((x) => x.err)) ls.set(QK, queue().map(({ err, ...x }) => x)); // ما انقبلت من قبل: منجرّبها مرة مع كل فتحة (الحد صار أسبوع، أو المنتج رجع)
    sync(s); flush();
  }
  function load(s, j, fresh) { // fresh = من السيرفر هلق، 0 = النسخة المحفوظة
    const b = s.b, was = s.ok ? new Map(s.cart.map((l) => [l.k, nameOf(l.k).price])) : null, J = j.today || [], R = recent(b);
    s.own = j.own; lbSet(j.lb); s.rate = j.rate; s.items = j.items; s.om = j.om || {}; s.by = new Map(j.items.map((x) => [x[0], x])); s.code = new Map(j.codes); s.stock = j.stock || {}; s.nost = j.stock ? 0 : 1; s.off = fresh ? j.now - Date.now() : j.off; s.at = fresh ? Date.now() : j.at;
    s.today = [...J.map((o) => R.find((x) => x.op === o.op && x.void) || o), ...R.filter((o) => !J.some((x) => x.op === o.op))].sort((x, y) => y.ts - x.ts);
    if (s.own) for (const r of rec()) { merge(s.items, s.by, r); const nw = r.st === b && isNew(r) && (fresh || r.at > s.at) && !J.some((o) => o.op === r.batch.id.split(":")[1]); for (const [k, q, c] of r.k || []) { s.code.set(c, k); if (nw) s.stock[k] = (s.stock[k] || 0) + q; } } // باركودات انعملت من هالجهاز من شوي، ولوائح السيرفر لسا ما طلّعتها
    for (const [c, k, it] of s.learn) { if (it) merge(s.items, s.by, { item: it }); if (!s.code.has(c)) s.code.set(c, k); }
    if (fresh) { // لوائح السيرفر بتتأخر لحد دقيقة: العمليات يلي انعملت من هالموبايل من شوي (أو لسا ناطرة النت) ومو طالعة فيها منحسبها هون، والملغية منشيلها
      const N = Date.now(), Q = new Set(queue().map((x) => x.op)), D = new Map(), X = new Map(); for (const o of R) if (o.void) { if (N - (o.vt || 0) < 120e3) X.set(o.op, o); } else if (N - o.ts < 120e3) D.set(o.op, o); for (const o of s.did) if (Q.has(o.q || o.op) || N - o.at < 120e3) D.set(o.op, o);
      for (const o of J) { if (X.has(o.op) && !o.void) shift(s.stock, o.m, o.i, -1); D.delete(o.op); } for (const o of [...D.values()].sort((x, y) => x.ts - y.ts)) if (!R.some((x) => x.op === o.op && x.void)) shift(s.stock, o.m, o.i, 1); s.av = {};
    }
    if (H.mark) { H.mark("prod"); if (fresh) H.mark("fresh"); } // (قياس السرعة، cash.js)
    if (!s.ok) { s.ok = 1; s.cur = s.rate > 0 ? "syp" : "usd"; } else if (!(s.rate > 0)) s.cur = "usd";
    if (was) { const n = s.cart.length; if (fresh) s.cart = s.cart.filter((l) => s.by.has(idOf(l.k))); if (s.cart.length < n) H.toast("انشال صنف ما عاد موجود بالمتجر"); for (const l of s.cart) if (l.p == null || was.get(l.k) === l.p) l.p = nameOf(l.k).price; } // السعر يلي كتبو بإيدو ما بيتغيّر
    s.lost = s.lost.filter((l) => { if (!s.by.has(idOf(l.k))) return !fresh; s.cart.push(l); return false; });
    paint(s); const w = s.wait; s.wait = []; w.forEach(hit); if (fresh) snapPut(s);
  }
  let pT = 0;
  function paint(s) { clearTimeout(pT); if (S !== s || !live()) return; if (typing()) { pT = setTimeout(paint, 400, s); return; } const c = $("[data-cr]"); if (c && s.hd !== !!s.own) { s.hd = !!s.own; c.innerHTML = crumb(s); } const g = JSON.stringify([s.rate, s.nost, s.own ? 1 : 0, s.cart.map((l) => [l.k, l.q, l.p, s.stock[l.k], nameOf(l.k).name]), s.today]); if (s.sig === g) return; s.sig = g; mode(s.mode); today(); } // عم يكتب عدد أو سعر: الرسم بيستنّى ليخلص
  const net = (s, off) => { const p = $("[data-net]"); if (!p) return; p.hidden = !off; if (off) p.textContent = off === 2 ? "ما قدرنا نتأكّد من حسابك، عم نجرّب من جديد." : `ما في نت. الأسعار والمخزون من آخر مرة (${dt(s.at)})، والبيعات بتنحفظ وبتنبعت لحالها لما يرجع.`; };
  async function sync(s) {
    if (s.syn) return; s.syn = 1; clearTimeout(s.sT); let j;
    try {
      if (H.ready) { const p = H.ready(); if (p) await p; } const f = H.first; H.first = null;
      if (f && f.b === s.b) j = f; else { const a = ls.get(SN, null), ok = a && a.p === ph0() && a.items && a.h; j = await api("state?b=" + s.b + (ok ? "&h=" + a.h : "")); if (j.same) { j.items = a.items; j.codes = a.codes; j.om = a.om; } } // h: المنتجات والباركودات ما تغيّرو؟ السيرفر بيبعت المخزون والحركة بس
    } catch (e) {
      s.syn = 0; if (S !== s || !live()) return;
      const no = e.st === 401 || e.st === 403; if (no && !(s.got && ++s.deny < 3)) { snapDel(); return fail(e, () => cashier(s.b)); } if (!s.ok) return fail(e, () => cashier(s.b)); // بنص الشغل: 3 رفضات ورا بعض (دقيقة) قبل ما يطلع، لحتى ما يطلع من بيعة بسبب عطل ثواني بالسيرفر
      net(s, no ? 2 : 1); s.sT = setTimeout(() => { if (S === s && live()) sync(s); }, no ? 30000 : 12000); return;
    }
    s.syn = 0; s.got = 1; s.deny = 0; if (!j.same) { const p = ph0(); if (p) ls.set(SN, { p, h: j.h, own: j.own, items: j.items, codes: j.codes, om: j.om }); } // قبل load: هي نسخة السيرفر متل ما هي
    if (S !== s || !live()) return; net(s, 0); load(s, j, 1);
  }
  const priceVal = (p) => (S.cur === "syp" ? Math.round(p * S.rate) : Math.round(p * 100) / 100);
  function mode(m) { S.mode = m; S.act = Date.now(); $$("[data-mode]").forEach((x) => x.classList.toggle("on", x.dataset.mode === m)); $("[data-help]").textContent = inC() ? HELPI : HELP[m]; const nb = $("[data-nob]"); if (lbM()) hot(); if (nb) nb.innerHTML = lbM() ? `<a class="btn btn-ghost brx-wide" style="margin-bottom:10px" href="#/branch/${S.b}/tags">ما عليه باركود؟ اختارو وبتنطبع لصاقاتو</a>` : ""; cart(); }
  // نسيو عالوصل أو الجرد، والقائمة فاضية، وما حدا لمسو من 5 دقايق: بيرجع عالبيع لحالو، لحتى أول زبون بعدها ما تنسجّل بيعتو «وصل بضاعة»
  const idle = () => { if (onCashPage() && S.mode !== "s" && !S.cart.length && Date.now() - S.act > 300e3) { mode("s"); msg("<small>رجع الكاشير عالبيع لحالو.</small>"); } };
  function heldBox() { const b = $("[data-held]"); if (!b) return; b.innerHTML = S.ok ? S.held.map((h, i) => `<div class="brx-box"><b>${MODE[h.mode].t} ما تأكّد: ${pcs(h.cart.reduce((a, l) => a + l.q, 0))}</b><small>${h.cart.slice(0, 4).map((l) => esc(full(l.k)) + (l.q !== 1 ? " ×" + l.q : "")).join("، ")}${h.cart.length > 4 ? "…" : ""}</small><div class="row" style="margin-top:10px"><button type="button" class="btn btn-dark" data-hk="${i}" style="flex:1">كمّلو</button><button type="button" class="brx-lk" data-hx="${i}">شيلو</button></div></div>`).join("") : ""; }
  // (v889) أرقام الموديلات: S.om = {الصنف: [رقم KO، الأساسي، {قياس: أساسيو}]}. التدوير بأي رقم فيهن بيلاقي، والأساسي بيبيّن لصاحب المتجر بس (الموظف بيشوف رقم KO يلي بالاسم)
  const omS = (o) => (o ? ["KO-" + o[0], "ko" + o[0], o[1], String(o[1] || "").replace(/[\s\-_.#]/g, ""), ...Object.values(o[2] || {})].filter(Boolean).join(" ") : "");
  const omT = (o, opt) => { if (!o) return ""; const m = (opt && o[2] && Object.entries(o[2]).find(([z]) => String(opt).split(" / ").includes(z)) || [])[1] || o[1]; return `موديل KO-${o[0]}${m ? " · الأساسي " + m : ""}`; };
  const omH = (id, opt) => { const t = S && S.own && S.om && omT(S.om[id], opt); return t ? `<small><bdi>${esc(t)}</bdi></small>` : ""; };
  const omK = (t) => lat(t).replace(/[\s\-_.#]/g, "").toLowerCase(), omX = (x, z) => { const o = S.om && S.om[x[0]]; return o && z.length > 2 && [o[0], "ko" + o[0], o[1], ...Object.values(o[2] || {})].some((t) => t && omK(t) === z) ? 1 : 0; };
  const find = (q) => { const w = norm(q).split(" ").filter(Boolean), z = omK(q); return w.length ? S.items.filter((x) => { x[7] = x[7] || norm(x[1] + " " + omS(S.om && S.om[x[0]])); return w.every((t) => x[7].includes(t)); }).sort((a, b) => omX(b, z) - omX(a, z)).slice(0, 8) : []; }; // يلي رقمو نفس المكتوب بالزبط (KO أو الأساسي) بيطلع أول واحد
  const nmH = (t) => esc(t).replace(/#(\S+)$/, '<bdi dir="ltr" style="white-space:nowrap">#$1</bdi>'); // رقم الموديل بيضل على سطر واحد
  const pickRow = (x, at) => `<button type="button" class="brx-pick" ${at}="${esc(x[0])}">${img(x[3])}<span>${nmH(x[1])}<small>${SRC[x[6]] ? SRC[x[6]] + " · " : ""}${usd(x[2])}</small>${omH(x[0])}</span></button>`;
  function msg(html, ok) { const m = $("[data-msg]"); if (m) m.innerHTML = html ? `<div class="brx-box${ok ? " brx-ok" : ""}">${html}</div>` : ""; }

  // سعر أقل من سعر الموقع بأكتر من 10%، وعدد أكتر من الموجود (25/12/2026): تحذير أحمر، وبيقدر يكمّل
  const lowP = (l) => { const p = nameOf(l.k).price; return S.mode === "s" && l.p != null && p > 0 && l.p < p * LOW - 0.005 ? p : 0; }, both = (p) => (S.rate > 0 ? `${syp(p * S.rate)} (${usd(p)})` : usd(p));
  const over = (l) => { const st = S.stock[l.k]; return !T && !S.nost && st != null && (S.mode === "s" || S.mode === "o") && l.q > st ? (st > 0 ? `الموجود ${pcs(st)}، وإنت كاتب ${l.q}` : "ما بقي منو شي بالمخزون") : ""; };
  // صنف انضاف: نفس الصنف مرتين بيزيد العدد. S.k = آخر باركود انقرا (عليه بتمشي الكبسات والمستطيل)
  const full = (k) => { const n = nameOf(k); return n.name + (n.opt ? " (" + n.opt + ")" : ""); }, fullH = (k) => { const n = nameOf(k); return nmH(n.name) + (n.opt ? " (" + esc(n.opt) + ")" : ""); }, curL = () => (T ? T.log[0] || null : S && S.k && S.cart ? S.cart.find((l) => l.k === S.k) : null), minQ = () => (!T && S.mode === "c" ? 0 : 1);
  const key = (l) => (T ? l.t : l.k), nm = (l) => (T ? l.x || l.t.slice(0, 60) : full(l.k)), draw = () => (T ? tryBox() : cart()), scan = (c) => (T ? showTry({ t: c, f: "" }) : hit(c)); // نفس الكبسات والمستطيل بالكاشير وبصفحة «جرّب باركود» (T)
  function add(k) {
    let l = S.cart.find((x) => x.k === k); const n = nameOf(k);
    if (l) { l.q++; S.cart.splice(S.cart.indexOf(l), 1); S.cart.unshift(l); } else S.cart.unshift((l = { k, q: 1, p: n.price == null ? null : n.price }));
    S.k = k; msg(""); cart(); beep(1, "✓ " + full(k) + (l.q > 1 ? " ×" + l.q : "")); pop(l.q);
  }
  function hit(c) {
    S.act = Date.now(); if (!S.ok) { if (S.wait.length < 60) S.wait.push(c); beep(1, "انقرا ✓ لحظة، عم توصل المنتجات"); return; } // أول فتحة بهالجهاز: بينضاف لحالو أول ما توصل
    const k = S.code.get(c); if (k && S.by.has(nameOf(k).id)) return add(k); if (TESTC.includes(c)) { S.k = ""; now(); beep(1, "انقرت ✓ هاي لصاقة التجربة"); return msg("<b>انقرت ✓</b><small>هاي لصاقة التجربة. لصاقات المنتجات بتنضاف للفاتورة متل العادة.</small>"); }
    S.k = ""; now(); if (asking === c) return; // S.k فاضي: كبسة عالصورة ما بتزيد المنتج يلي قبلو بالغلط
    // ممكن انربط أو انعمل من جهاز تاني بعد ما انفتح الكاشير هون: منسأل السيرفر قبل ما نقول «باركود جديد»
    const s0 = S, no = () => { if (S !== s0 || !live() || document.querySelector("[data-sheet]")) return; beep(0, "باركود جديد"); newCode(c); }; if (navigator.onLine === false) return no();
    asking = c; msg('<small>عم دوّر على الباركود…</small>'); api("code?c=" + encodeURIComponent(c), null, 6000).catch(() => ({})).then((j) => { if (asking === c) asking = ""; if (S !== s0 || !live()) return; msg(""); if (!j.k || !j.item) return no(); if (j.om) S.om[j.k.split("|")[0]] = j.om; learn(c, j.k, j.item); add(j.k); });
  }
  let asking = "";

  // ---------- العدد (صاحب المتجر 24/12/2026): «إذا كبست على الشاشة 5 مرات يرن 5 مرات نفس الباركود، وإذا كمية كبيرة حطلي مستطيل اكتب العدد»، نفسها بالبيع والمرتجع والوصل والجرد والنقل ----------
  let tyAt = 0, chT = 0; const COST = "[data-nc],[data-co],[data-oc],[data-ho]", cfld = (e) => (e.matches("[data-ho]") ? "h" : e.matches("[data-oc]") ? "oc" : "c"); // خانات الكلفة (وصل بضاعة)
  const typing = () => { const a = document.activeElement; return !!a && live() && root.contains(a) && a.matches("[data-nq],[data-qty],[data-pr]," + COST); };
  const busy = () => !!((!T && document.querySelector("[data-sheet]")) || typing()); // نافذة مفتوحة أو عم يكتب رقم: الكاميرا ما بتضيف شي
  function pop(q) { const c = $("[data-cam] .brx-cam"); if (!c) return; // (بلا كاميرا: العدد باين بالمستطيل)
    let o = c.querySelector("[data-cnt]"); if (!o) { o = document.createElement("output"); o.setAttribute("data-cnt", ""); c.appendChild(o); } o.textContent = q; o.classList.remove("on"); void o.offsetWidth; o.classList.add("on"); }
  // ---------- الكلفة لما توصل بضاعة (v840، صاحب المتجر 24/12/2026: «إذا ضفت كمية جديدة وحصّلتها بسعر أقل، اجمع كل الكمية وقسّمها على عدد الموجود، واكتب كلفتها الجديدة عليي») ----------
  // بـ«وصل بضاعة» ولصاحب المتجر بس. l.c = كلفة القطعة الجديدة (فاضية = متل القديمة، فالمتوسط ما بيتغيّر)، و l.oc = كلفة القديمة إذا ما كانت مكتوبة أبداً، و l.h = كم قطعة كان عندو إذا المخزون مو مجرود (منسألو عنهن بس وقت اللزوم).
  // السيرفر هوي يلي بيحسب وبيحفظ (brAvg). هون بس منفرجيه شو رح يصير، بنفس الحساب. S.av = رد avg لكل منتج: {one، c الكلفة، q كم قطعة بالفرعين، v لكل نوع لحال، m الأنواع المجرودة بهالفرع}
  const inC = () => !!(!T && S && S.cart && S.own && S.mode === "i"), optOf = (k) => k.slice(idOf(k).length + 1), unk = (a, x) => !a.m.includes(optOf(x.k)) && S.stock[x.k] == null;
  // ---------- لصاقات من الكاشير (v892، لصاحب المتجر بس) ----------
  // «وصل بضاعة»: صنف باركودو من عنا (200…) ← لصاقة لكل قطعة وصلت، بتنطبع لحالها مع التأكيد. عليه باركود المصنع ← ما بدو (وبيقدر يعلّم المربع). «جرد»: زر «اطبع لصاقة»، كل كبسة لصاقة، والمخزون ما بيتغيّر
  const lbM = () => !!(!T && S && S.cart && S.own && (S.mode === "i" || S.mode === "c")), fac = (k) => { for (const [c, q] of S.code) if (q === k && !/^2(00\d{10}|\d{7})$/.test(c)) return 1; return 0; }, lbOn = (l) => l.lb ?? (LB.au && !fac(l.k) ? 1 : 0), lbN = () => (inC() ? S.cart.reduce((a, l) => a + (lbOn(l) ? l.q : 0), 0) : 0);
  let LQ = new Map(), LF = new Map(), lqB = 0; const l1T = (k) => { const n = (LQ.get(k) || 0) + (LF.get(k) || 0); return n ? `بتنطبع ${lbl(n)}…` : "اطبع لصاقة"; }, l1Up = () => $$("[data-l1]").forEach((x) => (x.textContent = l1T(x.dataset.l1)));
  function l1(k) { LQ.set(k, Math.min(500, (LQ.get(k) || 0) + 1)); l1Up(); if (!lqB) l1Go(); }
  const known = (k, M) => { let a = 0, b = 0; for (const [c, q] of M) if (q === k) { if (/^200\d{10}$/.test(c)) a = 1; else if (/^2\d{7}$/.test(c)) b = 1; } return a && b; };
  async function l1Go() { // أول كبسة بتروح دغري، والكبسات يلي بتجي وهيي عالطريق بينبعتو سوا بعدها. صنف أول مرة بيطلعلو لصاقة: السيرفر بيحفظ رقمو بالخلفية (lab بنفس رقم الطلب)
    lqB = 1; while (LQ.size) {
      const L = [...LQ], n = L.reduce((a, x) => a + x[1], 0), op = newOp(), M = S.code, slow = () => api("lab", { op, L }).then(fxT); LF = LQ; LQ = new Map(); H.toast(`عم تنطبع ${lbl(n)}`);
      try { const ok = !LB.pr && (await fast(op, L.map(([k, q]) => { const x = nameOf(k); return [k, x.name, x.opt, null, q]; }), M)); if (!ok) await slow(); else if (L.some(([k]) => !known(k, M))) slow().catch(() => {}); } catch (e) { H.toast("ما انبعتت اللصاقات: " + esc(e.message)); } LF = new Map(); if (live()) l1Up();
    } lqB = 0;
  }
  const AVB = `<div class="brx-av" data-av data-nt><label data-ob hidden><span>والقديمة، بكم كانت القطعة عليك؟</span><input data-oc inputmode="decimal" enterkeyhint="done" dir="ltr" autocomplete="off" placeholder="$"></label><label data-hb hidden><span>كم قطعة كان عندك منو قبل هالوصلة؟</span><input data-ho inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="0"></label><small data-at></small></div>`;
  function avgOf(l) {
    const id = idOf(l.k), a = S.av[id]; if (!a || !a.id) return null; const [cs, q0] = a.one ? [a.c, a.q] : a.v[optOf(l.k)] || [null, 0], L = S.cart.filter((x) => (a.one ? idOf(x.k) === id : x.k === l.k)), c0 = cs ?? (L.find((x) => x.c != null && x.oc != null) || {}).oc ?? null; let n = q0, q = 0, v = 0;
    for (const x of L) if (x.c == null) n += x.q; else { q += x.q; v += x.q * x.c; if (x.h > 0 && unk(a, x)) n += x.h; }
    if (c0 == null) n = 0; return { c0, q0, n, c1: q ? (n * (c0 || 0) + v) / (n + q) : c0, askC: cs == null && l.c != null && (q0 > 0 || unk(a, l)), ask: c0 != null && l.c != null && l.c !== c0 && unk(a, l) };
  }
  function avT(l, r) {
    const a = S.av[idOf(l.k)]; if (!r) return a && a.er ? "المتوسط بينحسب لحالو أول ما تنبعت." : a && a.no ? "" : "عم شوف كلفتو القديمة…";
    if (l.c == null) return r.c0 == null ? "لسا ما كتبت كلفتو ولا مرة." : `كلفتو هلق ${usd(r.c0)}${r.q0 > 0 ? "، وعندك منو " + pcs(r.q0) : ""}. إذا الجديدة نفس الكلفة، اترك الخانة فاضية.`;
    return r.c0 == null ? `بتصير كلفتو <b>${usd(r.c1)}</b>.${r.askC ? " إذا ما عندك قطع قديمة منو، اترك الخانة يلي فوق فاضية." : ""}` : r.n > 0 ? `كانت ${usd(r.c0)} على ${pcs(r.n)}، بتصير <b>${usd(r.c1)}</b> عالكل.` : `كانت ${usd(r.c0)}، بتصير <b>${usd(r.c1)}</b>${r.ask ? "" : " لأن ما بقي عندك منو شي"}.`;
  }
  function avNeed() { // منتجات بالقائمة لسا ما منعرف كلفتها: طلب واحد للكل
    const t = Date.now(), L = [...new Set(S.cart.map((l) => idOf(l.k)))].filter((id) => { const a = S.av[id]; return !a || (!a.id && t - a.t > 10e3); }).slice(0, 40), s = S, av = s.av; if (!L.length) return;
    for (const id of L) av[id] = { t }; api("avg?b=" + s.b + L.map((id) => "&id=" + encodeURIComponent(id)).join(""), null, 9000).then((j) => { for (const a of j.L) av[a.id] = a.no ? { t: Infinity, no: 1 } : a; }, () => { for (const id of L) av[id] = { t: Date.now(), er: 1 }; }).then(() => { if (S === s && s.av === av && live()) avUp(); });
  }
  function avUp() { // بس الكلام والخانات يلي مو عم يكتب فيها: بلا رسم جديد، لحتى ما يتسكّر الكيبورد
    if (!inC()) return; avNeed(); const put = (el, v) => { if (el && el !== document.activeElement) el.value = v ?? ""; };
    const up = (box, l) => { if (!box || !l) return; const r = avgOf(l), h = box.querySelector("[data-ho]"), o = box.querySelector("[data-oc]"); h.parentNode.hidden = !(r && r.ask) && h !== document.activeElement; o.parentNode.hidden = !(r && r.askC) && o !== document.activeElement; put(h, l.h); put(o, l.oc); box.querySelector("[data-at]").innerHTML = avT(l, r); };
    const l = curL(); put($("[data-nc]"), l && l.c); up($("[data-now] [data-av]"), l); $$("[data-cart] [data-i]").forEach((x) => { const q = S.cart[+x.dataset.i]; put(x.querySelector("[data-co]"), q && q.c); up(x.querySelector("[data-av]"), q); });
  }
  const lineOf = (el) => { const x = el.closest("[data-i]"); return x ? S.cart[+x.dataset.i] : curL(); };
  const avMsg = (L) => (L || []).slice(0, 10).map(({ n, o, a: [c0, c1, q0] }) => `كلفة ${esc(n + (o ? " (" + o + ")" : ""))}: ${c0 == null ? `صارت <b style="display:inline">${usd(c1)}</b>` : c0 === c1 ? `ضلّت ${usd(c1)}` : `كانت ${usd(c0)}${q0 > 0 ? " على " + pcs(q0) : ""}، صارت <b style="display:inline">${usd(c1)}</b>`}`).join("<br>") + ((L || []).length > 10 ? "<br>والباقي بقسم «الكلفة»." : "");

  const S0 = () => (T ? "" : S.mode); // تغيّر النوع (جرد ← بيع): المستطيل بينرسم من جديد
  const nowOm = (l) => { const n = nameOf(l.k); return omH(n.id, n.opt); };
  function now() { // المستطيل: آخر منتج انقرا وعددو
    const b = $("[data-now]"), l = curL(), co = inC() ? "1" : ""; if (!b) return; if (!l) { b.hidden = true; b.dataset.k = ""; avUp(); return; }
    if (b.dataset.k !== key(l) || b.dataset.n !== nm(l) || b.dataset.c !== co + S0()) { b.dataset.k = key(l); b.dataset.n = nm(l); b.dataset.c = co + S0(); b.innerHTML = `<b${T && !l.x ? ' dir="ltr" style="text-align:end;word-break:break-all"' : ""}>${T ? esc(nm(l)) : fullH(l.k)}</b>${T ? "" : nowOm(l)}<small class="brx-bad" data-over hidden></small><small>كل كبسة عالكاميرا = قطعة زيادة، أو اكتب العدد:</small><div class="q"><button type="button" data-nd="1" aria-label="زيد قطعة">+</button><input data-nq inputmode="numeric" enterkeyhint="done" autocomplete="off" aria-label="العدد"><button type="button" data-nd="-1" aria-label="نقّص قطعة">−</button></div>${lbM() && !co ? `<button type="button" class="btn btn-ghost brx-wide" data-l1="${esc(l.k)}" data-nt style="margin-top:9px">${l1T(l.k)}</button>` : ""}${co ? `<label class="c"><span>كلفة القطعة عليك</span><input data-nc inputmode="decimal" enterkeyhint="done" dir="ltr" autocomplete="off" placeholder="نفسها"><span>$</span></label>${AVB}` : ""}`; }
    b.hidden = false; const q = b.querySelector("[data-nq]"), ov = b.querySelector("[data-over]"), ot = T ? "" : over(l); ov.hidden = !ot; ov.innerHTML = ot; if (document.activeElement !== q) q.value = l.q; avUp();
  }
  function plus(d) { const l = curL(); if (!l) return false; const q = Math.min(100000, Math.max(minQ(), l.q + d)); if (cam) cam.lr = cam.seen[cam.lc] = Date.now(); if (q === l.q) return true; l.q = q; draw(); if (d > 0) beep(1, "✓ " + nm(l) + " ×" + q, 1); pop(q); return true; }
  function taps() { // pointer بدل click: كبسات سريعة ورا بعض ما بتضيع حتى لو الإصبع زاح شوي. السحب (سكرول) ما بينحسب
    const P = new Map();
    root.addEventListener("pointerdown", (e) => { if (e.target.closest(".brx-cam,[data-now],[data-try]") && !e.target.closest("button,input,a,label,[data-nt]")) P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: Date.now(), ty: typing() }); });
    root.addEventListener("pointercancel", (e) => P.delete(e.pointerId));
    root.addEventListener("pointerup", (e) => { const p = P.get(e.pointerId); P.delete(e.pointerId); if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 20 || Date.now() - p.t > 900) return; if (p.ty) { if (typing()) document.activeElement.blur(); return; } sound(); if (plus(1) || !cam) return; const n = Date.now(); if (!T && cam.lc && n - cam.lr < 1500) { cam.seen[cam.lc] = n; hit(cam.lc); } else { focus(cam, e); beep(0, "لسا ما انقرا باركود، حطو بالمربع"); } }); // p.ty: كان عم يكتب، فالكبسة بس بتسكّر الكيبورد. والقائمة فضيت (بيعة جديدة) والباركود لسا قدّام الكاميرا: الكبسة بتضيفو
    root.addEventListener("focusin", (e) => { tyAt = Date.now(); bu = ""; if (e.target.matches(COST)) { const l = lineOf(e.target); e.target.dataset.q0 = (l && l[cfld(e.target)]) ?? ""; return; } if (!e.target.matches("[data-nq]")) return; const l = curL(), q = e.target; q.dataset.q0 = l ? l.q : ""; q.placeholder = l ? l.q : ""; q.value = ""; }); // الخانة بتفضى لحالها، فالرقم الجديد بيحل محل القديم (التحديد ما بيضل ثابت بكل الموبايلات)
    root.addEventListener("input", (e) => { tyAt = Date.now(); if (e.target.matches(COST)) { const l = lineOf(e.target), f = cfld(e.target), v = gunOf(e.target.value) ? costIn(e.target.dataset.q0) : costIn(e.target.value); if (l) { l[f] = f === "h" && v != null ? Math.round(v) : v; keep(); avUp(); } return; } if (!e.target.matches("[data-nq]")) return; const l = curL(), t = lat(e.target.value).replace(/\D/g, ""), v = parseInt(t); if (!l || t.length > 6) return; if (!t || v >= minQ()) { l.q = t ? Math.min(100000, v) : +e.target.dataset.q0; draw(); } });
    root.addEventListener("keydown", (e) => { burst(e); if (e.key === "Enter" && e.target.matches("[data-nq],[data-qty],[data-pr]," + COST)) { e.preventDefault(); e.target.blur(); } });
    root.addEventListener("focusout", (e) => { if (e.target.matches(COST)) { const g = gunOf(e.target.value); setTimeout(() => { if (!live() || !S || !S.cart) return; avUp(); if (g) scan(g); }, 0); return; } if (!e.target.matches("[data-nq]")) return; const q = e.target, l = curL(), q0 = +q.dataset.q0, c = codeOf(q.value); if (l && (/[A-Za-z]/.test(c) || c.replace(/\D/g, "").length >= 7)) { l.q = q0; draw(); setTimeout(() => { now(); scan(c); }, 0); return; } // قارئ باركود موصول كتب الرقم بخانة العدد: هاد باركود مو عدد
      setTimeout(now, 0); if (l && l.q !== q0) { beep(1, "✓ " + nm(l) + " ×" + l.q, 1); pop(l.q); } });
  }
  if (window.visualViewport) { let h = visualViewport.height; visualViewport.addEventListener("resize", () => { const n = visualViewport.height; if (n > h + 100 && H && typing()) document.activeElement.blur(); h = n; }); } // الكيبورد تسكّر بزر الرجوع: الكاميرا بترجع تقرا
  function newCode(c) { // باركود أول مرة منشوفو: مين المنتج؟
    H.openSheet("باركود جديد", `<div class="brx"><p style="margin:0 0 4px">الباركود <bdi dir="ltr"><b>${esc(c)}</b></bdi> أول مرة بينقرا.</p><p class="brx-note">اختار المنتج مرة وحدة، وبعدها بينعرف لحالو بالفرعين.</p><input data-lq autocomplete="off" placeholder="اكتب اسم المنتج" aria-label="اسم المنتج"><div class="brx-sug" data-ls></div><p class="brx-bad" data-le></p></div>`, (box) => {
      const q = box.querySelector("[data-lq]"), ls2 = box.querySelector("[data-ls]"), er = box.querySelector("[data-le]"); let busy = false;
      q.addEventListener("input", () => { const L = find(q.value); ls2.innerHTML = L.length ? L.map((x) => pickRow(x, "data-lp")).join("") : q.value.trim() ? `<p class="brx-note">ما في منتج بهالاسم بالمتجر. جرّب كلمة تانية${S.own ? `، أو ضيفو من «باركودات ولصاقات» ← «منتج جديد»` : ""}.</p>` : ""; });
      const save = async (id, opt) => { if (busy) return; busy = true; er.textContent = "عم احفظ…"; try { const j = await api("link", { code: c, id, opt }); learn(j.code, j.k); H.closeSheet(); add(j.k); } catch (e) { busy = false; if (box.isConnected) er.textContent = e.message; else H.toast(esc(e.message)); } };
      box.addEventListener("click", (e) => { const t = e.target.closest("[data-lp]"); if (!t) return; const x = S.by.get(t.dataset.lp); if (!x[4].length) return save(x[0], ""); ls2.innerHTML = `<p style="margin:4px 0">${esc(x[1])}: أي نوع؟</p><div class="brx-tabs" style="flex-wrap:wrap">${x[4].map((o, i) => `<button type="button" data-lo="${i}">${esc(o)}</button>`).join("")}</div>`; ls2.onclick = (ev) => { const o = ev.target.closest("[data-lo]"); if (o) { ev.stopPropagation(); save(x[0], x[4][+o.dataset.lo]); } }; });
    });
  }
  const sums = () => { const L = S.cart, tot = L.reduce((a, l) => a + l.p * l.q, 0), c = S.cur === "syp"; return [`${MODE[S.mode].t}: ${pcs(L.reduce((a, l) => a + l.q, 0))}`, `<span>المجموع</span><span>${c ? syp(tot * S.rate) : usd(tot)}<small style="text-align:end">${c ? usd(tot) : S.rate > 0 ? syp(tot * S.rate) : ""}</small></span>`]; };
  function cart() {
    keep(); heldBox(); const box = $("[data-cart]"), m = S.mode, L = S.cart, sl = sale(m), co = inC(); if (!box) return;
    if (!L.length) { box.innerHTML = `<h2>${MODE[m].t}</h2><p class="brx-note" style="margin:0">${S.ok ? "لسا ما في أصناف." : "عم توصل المنتجات…"}</p>`; now(); return; }
    const [hd, sum] = sums();
    box.innerHTML = `<div class="row" style="justify-content:space-between"><h2 style="margin:0">${hd}</h2>${sl && S.rate > 0 ? `<div class="brx-u"><button type="button" data-cur="syp" class="${S.cur === "syp" ? "on" : ""}">ل.س</button><button type="button" data-cur="usd" class="${S.cur === "usd" ? "on" : ""}">$</button></div>` : ""}</div>
      <div>${L.map((l, i) => { const n = nameOf(l.k), st = S.stock[l.k]; return `<div class="brx-line" data-i="${i}">${img(n.img)}<div><b>${nmH(n.name)}</b><small>${[n.opt, SRC[n.src]].filter(Boolean).map(esc).join(" · ")}</small>${omH(n.id, n.opt)}<small>${S.nost ? "…" : st == null ? "المخزون مو مجرود" : over(l) ? `<span class="brx-bad">${over(l)}</span>` : st < 0 ? "المخزون بالناقص، بدو جرد" : `بالمخزون ${pcs(st)}`}</small>${lowP(l) ? `<small class="brx-bad">أقل من سعر الموقع: ${both(lowP(l))}</small>` : ""}</div><button type="button" class="brx-x" data-del aria-label="شيل الصنف">✕</button>
        <div class="q"><button type="button" data-d="1" aria-label="زيد">+</button><input data-qty inputmode="numeric" value="${l.q}" aria-label="العدد"><button type="button" data-d="-1" aria-label="نقّص">−</button>${sl ? `<label class="pr"><input data-pr inputmode="decimal" value="${l.p == null ? "" : priceVal(l.p)}" placeholder="السعر" aria-label="سعر القطعة"><span>${S.cur === "syp" ? "ل.س" : "$"}</span></label>` : co ? `<label class="pr"><input data-co inputmode="decimal" enterkeyhint="done" dir="ltr" autocomplete="off" value="${l.c ?? ""}" placeholder="الكلفة" aria-label="كلفة القطعة عليك بالدولار"><span>$</span></label>` : ""}${lbM() && !co ? `<button type="button" class="brx-lk" data-l1="${esc(l.k)}" style="margin-inline-start:auto">${l1T(l.k)}</button>` : ""}</div>${co ? `${AVB}<label class="brx-ck" style="grid-column:1/-1;min-height:32px" data-nt><input type="checkbox" data-lbc${lbOn(l) ? " checked" : ""}><span>اطبع ${lbl(l.q)}${fac(l.k) && !lbOn(l) ? "<small>عليه باركود المصنع، ما في داعي</small>" : ""}</span></label>` : ""}</div>`; }).join("")}</div>
      ${sl ? `<div class="brx-sum">${sum}</div>` : ""}
      <button type="button" class="btn btn-red brx-wide" data-go style="margin-top:12px"><span data-gt>${goT()}</span></button><button type="button" class="brx-lk" data-clear>فضّي القائمة</button>`; now();
  }
  const goT = () => { const n = lbN(); return S.mode === "o" ? "انقل ل" + BR[oth(S.b)] : MODE[S.mode].go + (n ? ` واطبع ${lbl(n)}` : ""); };
  function askLow(L) { // «متأكد؟»: 100 بدل 1,178 بتصير بكبسة
    H.openSheet("السعر أقل من سعر الموقع", `<div class="brx">${L.map((l) => `<div class="brx-li"><div><b>${esc(full(l.k))}</b><small class="brx-bad">كاتب ${both(l.p)}</small><small>سعر الموقع ${both(lowP(l))}</small></div></div>`).join("")}<p style="margin:12px 0"><b>متأكد من السعر؟</b>${S.own ? "" : " صاحب المتجر بيوصلو خبر بهالبيعة."}</p><div class="brx-f"><button type="button" class="btn btn-red brx-wide" data-lwn>لأ، بدي صلّح السعر</button><button type="button" class="btn btn-ghost brx-wide" data-lwy>إي، أكّد البيع بهالسعر</button></div></div>`, (box) => {
      box.addEventListener("click", (e) => { const y = e.target.closest("[data-lwy]"); if (!y && !e.target.closest("[data-lwn]")) return; H.closeSheet(); if (y) return go(1); const i = S.cart.indexOf(L[0]), f = $(`[data-cart] [data-i="${i}"] [data-pr]`); if (f) { f.scrollIntoView({ block: "center" }); f.focus(); f.select(); } });
    });
  }
  function go(sure) {
    if (!S.cart.length) return; if (sale(S.mode) && S.cart.some((l) => l.p == null)) { H.toast("في صنف بلا سعر، اكتب سعرو أول"); return; } // القائمة بتفضى فوراً، فكبستين ورا بعض ما بيسجّلو مرتين
    const lw = sure === 1 ? [] : S.cart.filter(lowP); if (lw.length) return askLow(lw);
    const m = S.mode, co = inC(), ts = Math.max(Date.now() + S.off, (S.ts || 0) + 2); S.ts = ts; const old = co ? S.cart.filter((l) => l.h > 0 && l.c != null && S.stock[l.k] == null).map((l) => [l.k, l.h]) : []; // old: القطع القديمة يلي ما كانت مجرودة (السيرفر بيسجّلها جرد قبل الوصل بلحظة)
    const items = S.cart.map((l) => { const n = nameOf(l.k); return { id: n.id, opt: n.opt, q: l.q, ...(sale(m) ? { p: Math.round(l.p * 1e4) / 1e4, sp: n.price } : {}), ...(co && l.c != null ? { c: l.c, ...(l.oc != null ? { oc: l.oc } : {}), ...(old.some((o) => o[0] === l.k) ? { h: l.h } : {}) } : {}), ...(co && lbOn(l) ? { lb: l.q } : {}) }; });
    const job = { b: S.b, mode: m, op: newOp(), ts, items }; ls.set(QK, [...queue(), job]); // بتنحفظ بالموبايل أول شي، وبعدين بتنبعت: ما بتضيع إذا قطع النت
    if (old.length) { S.did.push({ op: job.op + "h", q: job.op, m: "c", i: old, ts: ts - 1, at: Date.now() }); shift(S.stock, "c", old, 1); }
    const did = { op: job.op, m, i: S.cart.map((l) => [l.k, l.q]), ts, at: Date.now() }; S.did.push(did); shift(S.stock, m, did.i, 1); snapPut(S); S.av = {};
    const tot = S.cart.reduce((a, l) => a + l.p * l.q, 0), cnt = S.cart.reduce((a, l) => a + l.q, 0);
    const LBL = S.cart.filter((l, i) => items[i].lb).map((l) => { const x = nameOf(l.k); return [l.k, x.name, x.opt, null, l.q]; }), lbj = job.op + "lb", ln = LBL.reduce((a, x) => a + x[4], 0); if (ln && !LB.pr) fast(lbj, LBL, S.code); // (v900) والسيرفر بيبعت نفس الطلب كمان مع الحفظ (لو ما وصل من هون)
    S.cart = []; mode(m === "s" ? "s" : m); msg(`<b>${MODE[m].ok}: ${pcs(cnt)}</b>${sale(m) ? ` · ${S.rate > 0 ? syp(tot * S.rate) + " (" + usd(tot) + ")" : usd(tot)}` : ""}<small data-sent>عم ابعتها…</small>${ln ? `<div data-pjm="${job.op}">${LB.pr ? "" : ajH(lbj, ln)}</div>` : ""}${items.some((x) => x.c != null) ? `<div data-avm="${job.op}" style="margin-top:6px;line-height:1.7"></div>` : ""}`, 1);
    const mm = $("[data-msg]"); if (mm) mm.scrollIntoView({ block: "nearest" }); if (ln && !LB.pr) ajGo(lbj, ln); today(); flush();
  }
  // الطابور: نفس العملية بنفس الرقم والوقت، فلو انبعتت مرتين بتنكتب فوق حالها (ما بتنحسب مرتين)
  let flushing = false;
  async function flush() {
    if (flushing) return; flushing = true; let net = false;
    try { for (const job of queue()) { if (job.err) continue; try {
      const j = await api("op", job), N = [j.rec, ...(j.rec0 ? [j.rec0] : [])]; for (const x of [...N].reverse()) remember(job.b, x); ls.set(QK, queue().filter((x) => x.op !== job.op)); if (S && S.b === job.b && S.today) { S.today = [...N, ...S.today.filter((x) => !N.some((y) => y.op === x.op))]; for (const d of S.did) if (d.op === job.op || d.q === job.op) d.at = Date.now(); snapPut(S); }
      const ln = job.items.reduce((a, x) => a + (x.lb || 0), 0), lm = ln && live() && $(`[data-pjm="${job.op}"]`); fxT(j); if (j.job) { if (lm) { lm.innerHTML = ajH(j.job, ln); ajFix(); ajGo(j.job, ln); } else H.toast(`عم تنطبع ${lbl(ln)}`); } else if (j.lbe && !(AJ.get(job.op + "lb") || [])[1]) { const t = "البضاعة انسجّلت، بس اللصاقات ما انبعتت. طالعهن من «باركودات ولصاقات»، واختار «ولا فرع»."; if (lm) lm.innerHTML = `<small class="brx-bad">${t}</small>`; else H.toast(t); }
      if (S && S.cart) S.av = {}; if (j.av && j.av.length && live()) { const x = $(`[data-avm="${job.op}"]`); if (x) x.innerHTML = avMsg(j.av); else { const a = j.av[0]; H.toast(`كلفة ${esc(a.n)} صارت ${usd(a.a[1])}`); } }
    } catch (e) { if (e.net) { net = true; break; } ls.set(QK, queue().map((x) => (x.op === job.op ? { ...x, err: e.message } : x))); if (S && S.did) S.did = S.did.filter((x) => x.op !== job.op && x.q !== job.op); } } } finally { flushing = false; }
    if (!live()) return; const s = $("[data-sent]"), L = queue(); if (s) s.textContent = L.some((x) => x.err) ? "" : net ? "النت مقطوع. محفوظة بالموبايل وبتنبعت لحالها، لا تسجّلها مرة تانية." : "وصلت ✓"; today();
  }
  const onCashPage = () => H && live() && S && S.cart && S.ok, aged = (ms) => onCashPage() && !document.hidden && Date.now() - S.at > ms;
  setInterval(() => { idle(); if (H && queue().some((x) => !x.err)) flush(); if (aged(10 * 60e3)) sync(S); }, 20000); addEventListener("online", () => { if (!H) return; flush(); if (onCashPage()) sync(S); }); // مفتوح من زمان: بيجيب آخر الأسعار والمخزون لحالو
  const opLine = (o) => { const n = o.i.reduce((a, x) => a + x[1], 0), v = o.i.reduce((a, x) => a + (x[2] || 0) * x[1], 0); return `<b>${MODE[o.m].t}${o.f ? (o.m === "o" ? " ل" : " من ") + BR[o.f] : ""}: ${pcs(n)}${sale(o.m) ? " · " + (o.r > 0 ? syp(v * o.r) : usd(v)) : ""}</b><small>${o.i.map((x) => { const q = nameOf(x[0]); return esc(q.name + (q.opt ? " (" + q.opt + ")" : "")) + (x[1] !== 1 ? " ×" + x[1] : "") + (o.m === "i" && x[3] != null ? ` بكلفة ${usd(x[3])}` : ""); }).join("، ")}</small>`; };
  function today() {
    const box = $("[data-today]"); if (!box || !S || !S.today) return;
    const W = queue().filter((x) => x.b === S.b).reverse();
    if (!S.ok) { box.innerHTML = `<h2>${S.own ? "حركة اليوم" : "يلي سجّلتو اليوم"}</h2><p class="brx-note" style="margin:0">لحظة…</p>`; return; }
    box.innerHTML = `<h2>${S.own ? "حركة اليوم" : "يلي سجّلتو اليوم"}</h2>` + (W.map((j) => `<div class="brx-li"><div>${opLine({ m: j.mode, r: S.rate, i: j.items.map((x) => [x.id + (x.opt ? "|" + x.opt : ""), x.q, x.p, x.c]) })}<small class="${j.err ? "brx-bad" : ""}">${j.err ? "ما انقبلت: " + esc(j.err) : "ناطرة النت"}</small></div>${j.err ? `<button type="button" class="brx-lk" data-qx="${esc(j.op)}">شيلها</button>` : ""}</div>`).join("") + S.today.map((o) => `<div class="brx-li${o.void ? " brx-void" : ""}"><div>${opLine(o)}<small>${tm(o.ts)}${S.own ? " · " + esc(o.n) : ""}${o.void ? " · ملغية" : ""}</small></div>${o.void ? "" : `<button type="button" class="brx-lk" data-void="${esc(o.op)}">إلغاء</button>`}</div>`).join("") || `<p class="brx-note" style="margin:0">لسا ما في شي اليوم.</p>`);
  }
  async function onCash(e) {
    const t = e.target, at = (q) => t.closest(q); let x;
    if ((x = at("[data-mode]"))) { msg(""); return mode(x.dataset.mode); }
    if (camClick(e)) return; if ((x = at("[data-l1]"))) return l1(x.dataset.l1); if ((x = at("[data-agn]"))) return void again(x);
    if ((x = at("[data-nd]"))) { sound(); return void plus(+x.dataset.nd); }
    if ((x = at("[data-cur]"))) { S.cur = x.dataset.cur; return cart(); }
    if (at("[data-go]")) return go();
    if (at("[data-clear]")) { S.cart = []; return cart(); }
    if ((x = at("[data-hk]"))) { const h = S.held.splice(+x.dataset.hk, 1)[0]; if (!h) return; if (S.cart.length) S.held.push({ mode: S.mode, cart: S.cart, at: Date.now() }); S.cart = h.cart.filter((l) => S.by.has(idOf(l.k))); if (S.cart.length < h.cart.length) H.toast("انشال صنف ما عاد موجود بالمتجر"); S.k = ""; msg(""); mode(h.mode); $("[data-cart]").scrollIntoView({ block: "nearest" }); return; }
    if ((x = at("[data-hx]"))) { if (!x.dataset.sure) { x.dataset.sure = "1"; x.textContent = "أكيد؟ شيلو"; setTimeout(() => { if (x.isConnected) { delete x.dataset.sure; x.textContent = "شيلو"; } }, 4000); return; } S.held.splice(+x.dataset.hx, 1); return cart(); }
    if ((x = at("[data-qx]"))) { // عملية ما انقبلت: الموظف بيشيلها بس لما يوصل خبرها لصاحب المتجر
      if (!x.dataset.sure) { x.dataset.sure = "1"; x.textContent = "أكيد؟ شيلها"; setTimeout(() => { if (x.isConnected && !x.disabled) { delete x.dataset.sure; x.textContent = "شيلها"; } }, 4000); return; }
      const q = queue().find((j) => j.op === x.dataset.qx); if (q && !S.own) { x.disabled = true; x.textContent = "…"; try { await api("drop", q); H.toast("انشالت، ووصل خبر لصاحب المتجر"); } catch (er) { if (live()) { H.toast(er.net ? "بدها نت لتنشال، لأن لازم يوصل خبر لصاحب المتجر" : esc(er.message)); today(); } return; } }
      ls.set(QK, queue().filter((j) => j.op !== x.dataset.qx)); if (live()) today(); return;
    }
    if ((x = at("[data-void]"))) { if (!x.dataset.sure) { x.dataset.sure = "1"; x.textContent = "أكيد؟ ألغيها"; setTimeout(() => { if (x.isConnected && !x.disabled) { delete x.dataset.sure; x.textContent = "إلغاء"; } }, 4000); return; }
      const o = S.today.find((q) => q.op === x.dataset.void); x.disabled = true; x.textContent = "…"; try { await api("void", { b: S.b, op: o.op, ts: o.ts }); o.void = 1; o.vt = Date.now(); remember(S.b, o); H.toast("انلغت العملية" + (o.i.some((q) => o.m === "i" && q[3] != null) ? "، وانشالت من متوسط الكلفة" : "")); shift(S.stock, o.m, o.i, -1); snapPut(S); S.av = {}; } catch (er) { H.toast(esc(er.message)); } if (live()) { today(); cart(); } return; }
    const li = at("[data-i]"); if (li) { const i = +li.dataset.i, l = S.cart[i]; if (!l) return; if (at("[data-del]")) { S.cart.splice(i, 1); return cart(); } if ((x = at("[data-d]"))) { l.q = Math.max(S.mode === "c" ? 0 : 1, l.q + +x.dataset.d); return cart(); } }
  }

  document.addEventListener("keydown", (e) => { if (!live() || e.ctrlKey || e.metaKey || e.altKey || !/^[0-9A-Za-z٠-٩]$/.test(e.key) || document.querySelector("[data-sheet]") || /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || "")) return; const q = $("[data-find] [data-q]"); if (q) q.focus(); });

  // ---------- القارئ: محرّك tools/scan بعاملين بالخلفية (الصفحة ما بتعلّق): 0 = سريع لكل إطار، 1 = كل الأنواع على الصورة كلها. عالجهاز الضعيف واحد بيعمل التنين ----------
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), nap = (ms) => new Promise((r) => setTimeout(r, ms));
  let RD = null;
  function reader() {
    if (RD) return RD;
    const me = (RD = { w: [], job: new Map(), n: 0 }), N = IOS || (navigator.hardwareConcurrency || 4) > 2 ? 2 : 1; // (الآيفون دايماً بيقول نواتين مهما كان قوي)
    me.kill = () => { me.w.forEach((w) => { try { w.k.terminate(); } catch (e) {} }); me.job.forEach((f) => f({ r: null, info: {} })); me.job.clear(); if (RD === me) RD = null; };
    me.ready = new Promise((ok, no) => {
      const die = (x) => { me.kill(); no(new Error("reader " + x)); };
      for (let i = 0; i < N; i++) { const w = { i, up: false, busy: false, at: 0 };
        try { w.k = new Worker("/assets/scan-worker.js?v=3"); } catch (e) { return die(e.message); }
        w.k.onmessage = ({ data: d }) => { if (d.ready) { w.up = true; return ok(me); } if (d.fail) return die(d.fail); const f = me.job.get(d.id); me.job.delete(d.id); w.busy = false; if (f) f(d); };
        w.k.onerror = (e) => { if (e.preventDefault) e.preventDefault(); die("worker"); }; me.w.push(w); }
    }); me.ready.catch(() => {}); return me;
  }
  const ask = (w, im, mode, lin) => new Promise((ok) => { const id = ++RD.n; w.busy = true; w.at = Date.now(); RD.job.set(id, ok); w.k.postMessage({ id, w: im.width, h: im.height, buf: im.data.buffer, mode, lin }, [im.data.buffer]); });
  let cv = null;
  function grab(src, x, y, sw, sh, w, h) { if (!cv) { cv = document.createElement("canvas"); cv.c = cv.getContext("2d", { willReadFrequently: true }); } if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.c.drawImage(src, x, y, sw, sh, 0, 0, w, h); return cv.c.getImageData(0, 0, w, h); }

  // ---------- الصوت ----------
  // الأساس AudioContext. وإذا واقف (المتصفح أو الكاميرا وقّفوه)، أو آيفون قديم بيكتمو زر الصامت: ملف صوت صغير معمول هون
  const FILE = IOS && !("audioSession" in navigator), WAV = {};
  const wav = (f, sec) => { const r = 11025, n = Math.round(r * sec), b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); }; w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r, true); v.setUint32(28, r, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true); for (let i = 0; i < n; i++) b[44 + i] = Math.floor((i * 2 * f) / r) % 2 ? 218 : 38; let t = ""; for (const x of b) t += String.fromCharCode(x); return "data:audio/wav;base64," + btoa(t); };
  const files = (k) => (WAV[k] = WAV[k] || { i: 0, a: [0, 1, 2].map(() => new Audio(k ? wav(2000, 0.08) : wav(480, 0.24))) });
  const ring = (ok) => { try { const L = files(ok ? 1 : 0), a = L.a[L.i++ % 3]; a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); } catch (e) {} };
  function sound() { // من كبسة: المتصفح بيسمح بالصوت. playback: الآيفون بيطلّع الصوت حتى لو زر الصامت شغّال
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch (e) {}
    if (FILE && !WAV.on) { WAV.on = 1; for (const k of [0, 1]) for (const a of files(k).a) try { const p = a.play(); a.pause(); a.currentTime = 0; if (p) p.catch(() => {}); } catch (e) {} } // الآيفون بدو كل ملف ينفتح مرة من كبسة
  }
  function beep(ok, txt, tap) {
    try { if (navigator.vibrate) navigator.vibrate(ok ? (tap ? 35 : 70) : [70, 60, 70]); } catch (e) {}
    try { if (FILE || !ac || ac.state !== "running") { ring(ok); if (ac) ac.resume(); } else { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, V = 0.32; o.type = "square"; o.frequency.value = ok ? 2000 : 480; g.gain.setValueAtTime(V, t); if (!ok) { g.gain.setValueAtTime(0, t + 0.11); g.gain.setValueAtTime(V, t + 0.17); } o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + (ok ? (tap ? 0.075 : 0.11) : 0.28)); } } catch (e) {}
    const c = $("[data-cam] .brx-cam"), h = c && c.querySelector("[data-hint]"); if (!c) return;
    c.classList.toggle("hit", !!ok); clearTimeout(beep.t); if (h && txt) { h.textContent = txt; h.hidden = false; } if (cam) cam.till = Date.now() + 2200; beep.t = setTimeout(() => { c.classList.remove("hit"); }, ok ? 900 : 0);
  }

  // ---------- الكاميرا ----------
  const backs = async () => { try { return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput" && d.deviceId && !/front|user|selfie|أمام/i.test(d.label)); } catch (e) { return []; } };
  async function open(id) {
    const v = { width: { ideal: 1920 }, height: { ideal: 1080 }, ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: "environment" } }) };
    try { return await navigator.mediaDevices.getUserMedia({ audio: false, video: v }); }
    catch (e) { if (!id || /NotAllowed|Security/.test(e.name || "")) throw e; ls.set("ko_brcam", ""); return open(""); } // الكاميرا المحفوظة ما عادت موجودة
  }
  const AUTO = () => !H.IN_APP && TOUCH() && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); // موبايل: الكاميرا بتفتح لحالها أول ما تنفتح الصفحة. كمبيوتر: بكبسة (بيستعملو قارئ USB)
  async function startCam(back) { // back = رجعت تفتح لحالها بعد ما انطفت الشاشة: الباركود يلي كان قدّامها قبل ما بينعدّ مرة تانية
    const box = $("[data-cam]"), note = $("[data-cammsg]"), pg = root; note.innerHTML = ""; if (cam || startCam.on === pg) return; startCam.on = pg; sound();
    box.innerHTML = `<div class="brx-cam${T ? " big" : ""}"><p data-hint>عم افتح الكاميرا…</p></div>`; // مكانها محجوز من أول لحظة: الصفحة ما بتنطّ لما تفتح
    setTimeout(async () => { try { if ((await navigator.permissions.query({ name: "camera" })).state === "prompt" && startCam.on === pg && live()) box.querySelector("[data-hint]").textContent = "اسمح للكاميرا، واختار «أثناء زيارة الموقع» لحتى ما يرجع يسألك"; } catch (e) {} }, 600);
    const over = () => { if (startCam.on === pg) startCam.on = null; };
    let st = null; const off = (s) => s && s.getTracks().forEach((t) => t.stop());
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("none"); reader();
      const id = ls.get("ko_brcam", ""), p = open(id); let late = false; p.then((s) => { if (late) off(s); }).catch(() => {});
      st = await (H.IN_APP ? Promise.race([p, new Promise((_, no) => setTimeout(() => { late = true; no(new Error("app")); }, 9000))]) : p);
      // أندرويد فيه كم كاميرا ورا: الأساسية (يلي بتركّز منيح) رقمها 0، وكروم أحياناً بيختار الواسعة
      const m = !id && /camera2? (\d+), facing back/i.exec((st.getVideoTracks()[0] || {}).label || ""); if (m && m[1] !== "0") { const d = (await backs()).find((x) => /camera2? 0, facing back/i.test(x.label)); if (d) { off(st); st = await open(d.deviceId); ls.set("ko_brcam", d.deviceId); } }
    } catch (e) { over(); off(st); if (live() && box.isConnected) noCam(e); return; }
    over(); if (!live() || !box.isConnected) return off(st);
    if (document.hidden) { off(st); reCam = pg; reLast = back || ""; return stopCam(true); } // الموبايل انقفل وهي عم تفتح: بترجع تفتح لحالها لما يرجع
    box.innerHTML = `<div class="brx-cam${T ? " big" : ""}"><video playsinline muted autoplay></video><i></i><p data-hint hidden></p><div class="b"><button type="button" data-camx>سكّر</button><button type="button" data-zoom></button><button type="button" data-camsw hidden>بدّل الكاميرا</button><button type="button" data-torch hidden>الفلاش</button></div></div>`;
    const v = box.querySelector("video"), tr = st.getVideoTracks()[0]; if (H.mark) v.addEventListener("loadeddata", () => H.mark("cam"), { once: true }); v.srcObject = st; v.play().catch(() => {}); sound(); // والكاميرا شغّالة المتصفح بيسمح بالصوت حتى بلا كبسة، فأول رنّة بتطلع
    const me = (cam = { st, tr, v, torch: false, seen: {}, maybe: {}, t0: Date.now(), good: 0, cnt: 0, f: 0, dz: 1, cap: {}, res: { width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (back) me.seen[back] = Date.now() + 2000;
    tr.addEventListener("ended", () => { if (cam === me) stopCam(true); }); // الموبايل أخد الكاميرا (اتصال أو تطبيق تاني)
    tune(me); nat(me); loop(me);
    backs().then((L) => { if (cam === me && L.length > 1) box.querySelector("[data-camsw]").hidden = false; });
  }
  // تركيز مستمر + زووم 2 (بيخلّي الموبايل أبعد من الباركود، وهيك العدسة بتركّز). بلا زووم بالجهاز: دقة أعلى وزووم بالصورة
  const cons = (me) => { const c = me.cap, o = {}; if (me.hw) o.zoom = me.hz; if (c.torch) o.torch = me.torch; if ((c.focusMode || []).includes("continuous")) o.focusMode = "continuous"; return Object.keys(o).length ? me.tr.applyConstraints({ ...(IOS ? me.res : {}), advanced: [o] }) : Promise.resolve(); };
  async function tune(me) {
    zoom(me, ls.get("ko_brz", 2)); // زووم بالصورة فوراً، وبعدين زووم العدسة أول ما الجهاز يقول شو بيقدر (كروم بيتأخر شوي)
    for (let i = 0; i < 4 && !me.set; i++) { if (i) await nap(350); if (cam !== me) return; let c = {}; try { c = (me.tr.getCapabilities && me.tr.getCapabilities()) || {}; } catch (e) {} if (c.zoom || c.torch || c.focusMode) { me.cap = c; me.set = 1; } }
    const z = me.cap.zoom, b = $("[data-torch]"); me.hw = z && z.max >= (z.min >= 50 ? 100 : 1) * 1.5 ? z : null; if (me.cap.torch && b) b.hidden = false;
    if (me.set) await zoom(me, me.z);
    if (cam === me && !me.hw && (navigator.deviceMemory || 4) > 3) { me.res = { width: { ideal: 3840 }, height: { ideal: 2160 } }; try { await me.tr.applyConstraints(me.res); } catch (e) {} }
  }
  async function zoom(me, z) {
    me.z = z; ls.set("ko_brz", z); let dz = z; const h = me.hw, b = $("[data-zoom]"); if (b) b.textContent = "زووم ×" + z;
    if (h) { const u = h.min >= 50 ? 100 : 1; me.hz = Math.min(h.max, Math.max(h.min, z * u)); let ok = 0; for (let i = 0; i < 4 && !ok; i++) { try { await cons(me); ok = 1; } catch (e) { await nap(300); } if (cam !== me || me.z !== z) return; } if (ok) dz = (z * u) / me.hz; else me.hw = null; } else cons(me).catch(() => {});
    if (cam !== me) return; me.dz = Math.max(1, dz); me.v.style.transform = me.dz > 1.02 ? `scale(${me.dz})` : "";
  }
  function focus(me, e) { const f = me.cap.focusMode || []; if (!f.includes("single-shot")) return; const b = me.v.getBoundingClientRect(), pt = { x: Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y: Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)) }; me.tr.applyConstraints({ advanced: [{ ...(me.hw ? { zoom: me.hz } : {}), focusMode: "single-shot", pointsOfInterest: [pt] }] }).catch(() => {}); clearTimeout(me.ft); me.ft = setTimeout(() => { if (cam === me) cons(me).catch(() => {}); }, 2500); }
  function camClick(e) { // كبسات الكاميرا، نفسها بالكاشير وبالاختبار
    const at = (q) => e.target.closest(q), me = cam;
    if (at("[data-camon]")) { startCam(); return true; }
    if (at("[data-camx]")) { stopCam(true); return true; }
    if (at("[data-web]")) { H.web("/branch/" + (T ? "test" : S.b)); return true; }
    if (!me) return false;
    if (at("[data-torch]")) { me.torch = !me.torch; cons(me).catch(() => {}); return true; }
    if (at("[data-zoom]")) { zoom(me, me.z >= 3 ? 1 : me.z + 1); return true; }
    if (at("[data-camsw]")) { backs().then((L) => { const i = L.findIndex((d) => d.deviceId === (me.tr.getSettings() || {}).deviceId), n = L[(i + 1) % L.length]; if (!n || cam !== me) return; ls.set("ko_brcam", n.deviceId); stopCam(true); startCam(); }); return true; }
    if (at(".brx-cam")) return true; // الكبسة = قطعة زيادة (شوف taps) // كبسة عالصورة = ركّز هون (الفيديو نفسو ما بياخد كبسات بهالموقع)
    return false;
  }
  function say(me, t) { const h = $("[data-hint]"); if (!h || Date.now() < (me.till || 0)) return; if (h.textContent !== t) h.textContent = t; h.hidden = !t; }
  function loop(me) {
    const tick = () => {
      if (cam !== me) return; if (!me.v.isConnected) return stopCam();
      const sheet = busy(); if (sheet && typing()) { if (Date.now() - tyAt > (document.activeElement.matches(COST) ? 25000 : 9000)) document.activeElement.blur(); else { me.till = 0; say(me, "عم تكتب… الكاميرا ناطرة"); } } if (sheet) { const n = Date.now(); if (n - (me.hold || 0) > 1000) me.hs = n; me.hold = n; } // نافذة «باركود جديد» مفتوحة
      if (me.v.videoWidth && !sheet && !document.hidden) { try { feed(me); } catch (e) {} }
      let go = 0; const nx = () => { if (!go) { go = 1; clearTimeout(me.tm); tick(); } }; me.tm = setTimeout(nx, me.v.requestVideoFrameCallback ? 220 : 45); if (me.v.requestVideoFrameCallback) me.v.requestVideoFrameCallback(nx);
    };
    tick();
  }
  // الجزء الباين من الفيديو بالصفحة (مع هامش صغير)، بدقة الكاميرا نفسها
  function area(me) { const v = me.v, W = v.videoWidth, Hh = v.videoHeight, b = v.parentElement, s = Math.max(b.clientWidth / W, b.clientHeight / Hh) * me.dz, w = Math.min(W, (b.clientWidth / s) * 1.04), h = Math.min(Hh, (b.clientHeight / s) * 1.04); return [(W - w) / 2, (Hh - h) / 2, w, h]; }
  function feed(me) {
    if (!RD) { if (Date.now() - (me.rt || 0) > 3000) { me.rt = Date.now(); reader(); } say(me, "النت ضعيف، عم حمّل القارئ…"); return; }
    if (!RD.w.some((w) => w.up)) { if (Date.now() - me.t0 > 600) say(me, "عم حضّر القارئ…"); return; }
    for (const w of RD.w) {
      if (!w.up) continue; if (w.busy) { if (Date.now() - w.at > 9000) RD.kill(); continue; }
      const mode = w.i === 1 || (RD.w.length === 1 && ++me.f % 5 === 0) ? "full" : "fast"; let [x, y, sw, sh] = area(me); const M = Math.max(sw, sh);
      if (M > 1300 && w.i === 0 && (me.g = (me.g || 0) + 1) % 3 === 0) { x += (sw - (sw * 1280) / M) / 2; y += (sh - (sh * 1280) / M) / 2; sw *= 1280 / M; sh *= 1280 / M; } // صورة كبيرة: كل تالت إطار النص بالدقة الكاملة
      const k = Math.min(1, 1280 / Math.max(sw, sh)), im = grab(me.v, x, y, sw, sh, Math.round(sw * k), Math.round(sh * k));
      ask(w, im, mode, !T).then((d) => { if (cam !== me) return; me.cnt++; if (d.r) got(me, d.r); else if (d.info && d.info.k && me.lc && Date.now() - me.lr < 3500) me.seen[me.lc] = Date.now(); /* الخطوط لسا قدّام الكاميرا بس مهزوزة (كبسة عالشاشة بتهزّ الموبايل): مو قطعة جديدة */ if (mode === "fast" && d.info) hint(me, d.info, d.r); });
    }
  }
  // قارئ أندرويد الجاهز (إذا موجود) مساعد زيادة: قرايتو لازم تتكرّر لحتى تنقبل
  async function nat(me) {
    let D = null; try { if (!("BarcodeDetector" in window)) return; const F = await window.BarcodeDetector.getSupportedFormats(), w = T ? F.filter((x) => x !== "unknown") : ["ean_13", "ean_8", "upc_a", "code_128"].filter((x) => F.includes(x)); if (!w.includes("ean_13")) return; D = new window.BarcodeDetector({ formats: w }); } catch (e) { return; }
    for (let bad = 0; cam === me && bad < 6;) {
      if (me.v.videoWidth && !document.hidden && !busy()) try { const L = await D.detect(me.v), [x, y, w, h] = area(me), c = (r) => [r.boundingBox.x + r.boundingBox.width / 2, r.boundingBox.y + r.boundingBox.height / 2], O = L.filter((r) => { const [a, b] = c(r); return a > x && a < x + w && b > y && b < y + h; }).sort((a, b) => Math.hypot(c(a)[0] - x - w / 2, c(a)[1] - y - h / 2) - Math.hypot(c(b)[0] - x - w / 2, c(b)[1] - y - h / 2)); bad = 0; if (cam === me && O[0]) got(me, { t: O[0].rawValue, f: O[0].format, sure: 0 }, T ? 2 : 3); } catch (e) { bad++; }
      await nap(80);
    }
  }
  // sure = المحرّك تأكّد بطريقتين. غير هيك لازم نفس القراية تتكرّر خلال ثانيتين ونص. ونفس الباركود ما بينعدّ مرة تانية إلا إذا طلع من قدّام الكاميرا
  // hold: الباركود يلي فتح نافذة «باركود جديد» لسا قدّام الكاميرا بعد ما تسكّرت، ما بينعدّ مرة تانية
  function got(me, r, need) {
    const n = Date.now(), t = T ? r.t : codeOf(r.t); if (!t) return;
    if (!r.sure) { const L = (me.maybe[t] = (me.maybe[t] || []).filter((x) => n - x < 2500)); L.push(n); if (L.length < (need || 2)) return; }
    me.good = n; let last = me.seen[t] || 0; if (last && me.hold && last > me.hs - 1500) last = Math.max(last, me.hold); me.seen[t] = n; me.lc = t; me.lr = n; if (last && n - last < 1500) return;
    if (T) showTry(r); else hit(t);
  }
  function hint(me, i, r) {
    const n = Date.now(); if (i.lum != null) me.lum = i.lum; if (r || n - me.good < 900) { me.kt = 0; if (n - me.good > 300) say(me, ""); return; }
    if (i.k) { me.kt = me.kt || n; me.k0 = n; me.m = i.m; } else if (n - (me.k0 || 0) > 700) me.kt = 0;
    say(me, me.kt && n - me.kt > 700 ? (me.m > 0.9 ? "بعّد الموبايل شوي" : me.m < 0.2 ? "قرّب شوي، أو كبّر الزووم" : "ثبّت إيدك، وبعّد شوي لتوضح الخطوط") : me.lum != null && me.lum < 40 ? "المكان معتم" + (me.cap && me.cap.torch ? "، شغّل الفلاش" : "، قرّب من الضو") : !T && n - Math.max(me.t0, me.good) > 15000 && Math.floor(n / 5000) % 2 ? "ما عم ينقرا؟ اكتب رقمو تحت" : !me.good || n - me.good > 5000 ? "حط الباركود بالمربع، والموبايل بعيد عنو شبر" : "");
  }
  const FN = { ean13: "باركود منتجات EAN-13", ean8: "باركود منتجات EAN-8", upca: "باركود منتجات UPC-A", upce: "باركود منتجات UPC-E", code128: "Code 128", code39: "Code 39", code93: "Code 93", codabar: "Codabar", itf: "ITF", itf14: "ITF-14", qrcode: "QR", microqrcode: "Micro QR", rmqrcode: "rMQR", datamatrix: "Data Matrix", aztec: "Aztec", pdf417: "PDF417", maxicode: "MaxiCode" }, fmt = (f) => FN[String(f || "").toLowerCase().replace(/[^a-z0-9]/g, "")] || String(f || "");
  const tOm = (k) => { const i = k.indexOf("|"), t = omT(T.om && T.om[i < 0 ? k : k.slice(0, i)], i < 0 ? "" : k.slice(i + 1)); return t ? " · " + t : ""; };
  function showTry(r) {
    const c = codeOf(r.t), k = c && T.codes && T.codes.get(c), x = k && T.by.get(k.split("|")[0]), old = T.log.find((o) => o.t === r.t), q = old ? Math.min(100000, old.q + 1) : 1;
    T.log = [{ ...r, q, x: x ? x[1] + (k.includes("|") ? " (" + k.slice(k.indexOf("|") + 1) + ")" : "") + tOm(k) : "" }, ...T.log.filter((o) => o.t !== r.t)].slice(0, 15);
    tryBox(); beep(1, "✓ " + r.t.slice(0, 60) + (q > 1 ? " ×" + q : "")); pop(q);
  }
  function tryBox() {
    const box = $("[data-try]"); if (!box) return; now(); const L = T.log, a = L[0];
    box.className = "brx-box" + (a ? " brx-ok" : ""); box.innerHTML = a ? `<small>انقرا ✓ · ${esc(fmt(a.f))}</small><div class="brx-k" style="word-break:break-word;${a.t.length > 20 ? "font-size:18px" : ""}"><bdi dir="ltr">${esc(a.t.slice(0, 300))}</bdi></div><small>${a.x ? "مسجّل عندك: " + esc(a.x) : T.codes ? "مو مسجّل عندك (عادي، هاد اختبار بس)" : ""}</small>${L.length > 1 ? L.slice(1).map((o) => `<div class="brx-kv"><bdi dir="ltr" style="word-break:break-all">${esc(o.t.slice(0, 80))}</bdi><span>${esc(o.x || fmt(o.f))}${o.q > 1 ? " ×" + o.q : ""}</span></div>`).join("") : ""}` : `<p class="brx-note" style="margin:0">حط أي باركود قدّام الكاميرا.</p>`;
  }
  function tester() { // «زر اختبار أي باركود فوراً، مو شرط يكون مسجّل» (صاحب المتجر 24/12/2026): ما بيسجّل ولا بيحفظ شي
    document.title = "جرّب باركود"; T = null; S = null;
    shell(`<div class="crumbs"><a href="#/account">حسابي</a> / <a href="#/branch">مبيعات الفرعين</a></div><h1 class="page-title" style="margin-bottom:8px">جرّب باركود</h1><div data-cam><button type="button" class="btn btn-dark brx-wide" data-camon>افتح الكاميرا</button></div><div class="brx-now" data-now hidden></div><div data-cammsg></div><div class="brx-box" data-try style="margin-top:10px"></div><p class="brx-note" style="margin-top:10px">أي باركود أو QR بالدنيا، مسجّل أو لأ. هون ما بينحفظ شي. ما سمعت رنّة؟ علّي صوت الموبايل.</p><p class="brx-note"><small data-diag></small></p>`);
    const me = root, sn = snapGet("m"); T = { log: [], codes: sn ? new Map(sn.codes) : null, by: sn ? new Map(sn.items.map((x) => [x[0], x])) : null }; tryBox(); taps(); reader();
    root.addEventListener("click", (e) => { if (camClick(e)) return; const x = e.target.closest("[data-nd]"); if (x) { sound(); plus(+x.dataset.nd); } });
    if (AUTO() || !navigator.userActivation || navigator.userActivation.hasBeenActive) startCam();
    const iv = setInterval(() => { if (!me.isConnected) return clearInterval(iv); const d = $("[data-diag]"), c = cam; if (!d || !c || !c.v.videoWidth) return; d.textContent = `${c.v.videoWidth}×${c.v.videoHeight} · زووم ${c.z}${c.hw ? "" : " (رقمي)"} · ${c.cnt} قراية بالثانية · الصوت ${FILE ? "ملف" : ac && ac.state === "running" ? "شغّال" : "واقف"}`; c.cnt = 0; }, 1000);
    api("setup").then((j) => { if (!me.isConnected || !T) return; T.by = new Map(j.items.map((x) => [x[0], x])); T.om = j.om || {}; T.codes = new Map(j.codes); const l = T.log; T.log = l.map((o) => { const k = T.codes.get(codeOf(o.t)), x = k && T.by.get(k.split("|")[0]); return { ...o, x: x ? x[1] + tOm(k) : "" }; }); tryBox(); }).catch(() => {});
  }
  function noCam(e) { // (صاحب المتجر: «بلا الصورة»: ما في خيار صورة للباركود. الكاميرا، أو كتابة الرقم)
    const n = (e && e.name) || "", no = /NotAllowed|Security/.test(n), none = /NotFound|Overconstrained|DevicesNotFound/.test(n) || (e && e.message === "none"); stopCam(true);
    $("[data-cammsg]").innerHTML = `<div class="brx-box" style="margin-top:10px"><p style="margin:0">${H.IN_APP ? "الكاميرا بتفتح بصفحة المتصفح، مو جوّا التطبيق." : no ? "الكاميرا ممنوعة على الموقع. اسمحلها من إعدادات المتصفح ← أذونات الموقع ← الكاميرا، وبعدين اكبس «افتح الكاميرا»." : none ? "ما لقيت كاميرا بهالجهاز." : "الكاميرا مشغولة. سكّر أي تطبيق عم يستعملها، واكبس «افتح الكاميرا»."}${T || H.IN_APP ? "" : " وفيك تكتب رقم الباركود تحت."}</p>${H.IN_APP ? `<button type="button" class="btn btn-dark brx-wide" data-web style="margin-top:10px">افتح بالمتصفح</button>` : ""}</div>`;
  }
  function stopCam(btn) { if (cam) { const c = cam; cam = null; clearTimeout(c.tm); clearTimeout(c.ft); try { c.st.getTracks().forEach((t) => t.stop()); } catch (e) {} } const box = btn && live() && $("[data-cam]"); if (box) { box.innerHTML = `<button type="button" class="btn btn-dark brx-wide" data-camon>${T ? "افتح الكاميرا" : "افتح الكاميرا واقرا الباركود"}</button>`; } }
  let reCam = null, reLast = ""; // الشاشة انطفت أو راح على تطبيق تاني: الكاميرا بتسكّر، وبترجع تفتح لحالها أول ما يرجع. (يلي سكّرها بإيدو بتضل مسكّرة)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (cam) { reCam = root; reLast = cam.lc && Date.now() - cam.lr < 10000 ? cam.lc : ""; stopCam(true); } return; }
    idle();
    if (reCam && reCam === root && live()) startCam(reLast); reCam = null; if (aged(120e3)) sync(S);
  });
  function fail(e, again) { shell(`<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-again>جرّب كمان مرة</button>${e.st === 401 ? ' <a class="btn btn-ghost" href="#/account">سجّل دخول</a>' : ""}</div>`); $("[data-again]").onclick = again; }

  // ---------- صاحب المتجر ----------
  const PER = { d: "اليوم", y: "أمس", w: "آخر 7 أيام", m: "هالشهر", p: "الشهر الماضي" }, TABS = { sales: "المبيعات", stock: "المخزون", cost: "الكلفة", staff: "الموظفين", codes: "الباركودات" };
  const day = (n) => new Date(Date.now() + 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const range = (p) => { const t = day(0); if (p === "y") return [day(-1), day(-1)]; if (p === "w") return [day(-6), t]; if (p === "m") return [t.slice(0, 6) + "01", t]; if (p === "p") { const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, 0)).toISOString().slice(0, 10).replace(/-/g, ""); return [d.slice(0, 6) + "01", d]; } return [t, t]; };
  let O = null;
  function owner(tab) {
    T = null; document.title = "مبيعات الفرعين"; S = null; setTimeout(() => { if (live()) reader(); }, 1500); O = O || { per: "d", b: "q" }; O.tab = tab || O.tab || "sales";
    shell(`<div class="crumbs"><a href="#/account">حسابي</a></div><h1 class="page-title">مبيعات الفرعين</h1>
      <div class="row" style="margin-bottom:14px">${Object.keys(BR).map((b) => `<a class="btn btn-dark" style="flex:1" href="#/branch/${b}">كاشير ${BR[b].slice(4)}</a>`).join("")}</div><a class="btn btn-ghost brx-wide" href="#/branch/${BR[ls.get("ko_brb", "")] ? ls.get("ko_brb", "") : "m"}/tags" style="margin-bottom:8px">باركودات ولصاقات للمنتجات</a><a class="btn btn-ghost brx-wide" href="#/branch/test" style="margin-bottom:14px">جرّب باركود (اختبار الكاميرا)</a>
      <div class="brx-tabs">${Object.keys(TABS).map((t) => `<button type="button" data-tab="${t}" class="${t === O.tab ? "on" : ""}">${TABS[t]}</button>`).join("")}</div><div data-body><div class="loading">جاري التحميل…</div></div>`);
    root.addEventListener("click", onOwn); root.addEventListener("input", (e) => { if (e.target.matches("[data-f]")) { O.f = e.target.value; O.lim = 60; list(); } const c = e.target.closest("[data-cost]"); if (c) { O.ch[c.dataset.cost] = c.value; const s = $("[data-savecost]"); s.disabled = false; s.textContent = `احفظ (${Object.keys(O.ch).length})`; } });
    const on = $("[data-tab].on"); if (on) on.parentNode.scrollLeft += on.getBoundingClientRect().left - on.parentNode.getBoundingClientRect().left - 12; // التبويب المختار بيضل باين كامل
    if (O.tab === "sales") sales(); else setup();
  }
  async function sales() {
    const me = root, box = $("[data-body]"), [f, t] = range(O.per), per = `<div class="brx-tabs">${Object.keys(PER).map((p) => `<button type="button" data-per="${p}" class="${p === O.per ? "on" : ""}">${PER[p]}</button>`).join("")}</div>`, tk = (O.tk = {});
    box.innerHTML = per + '<div class="loading">جاري التحميل…</div>';
    let j; try { j = await api(`report?from=${f}&to=${t}`); } catch (e) { if (me.isConnected && O.tk === tk) box.innerHTML = per + `<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-per="${O.per}">جرّب كمان مرة</button></div>`; return; }
    if (!me.isConnected || O.tk !== tk || O.tab !== "sales") return; O.rep = j;
    const card = (R, h) => `<div class="brx-box"><h2>${h}</h2><div class="brx-k">${usd(R.usd)}</div>${R.syp ? `<small style="font-size:15px">${syp(R.syp)}</small>` : ""}<div class="brx-kv" style="margin-top:10px"><span>القطع المباعة</span><b>${pcs(R.n)}</b></div><div class="brx-kv"><span>عدد البيعات</span><b>${R.sales}</b></div>${R.back ? `<div class="brx-kv"><span>مرتجع</span><b>${pcs(R.back)}</b></div>` : ""}<div class="brx-kv"><span>الربح</span><b>${usd(R.profit)}</b></div>${R.noCost ? `<small class="brx-bad">${pcs(R.noCost)} بلا كلفة، مو محسوبة بالربح</small>` : ""}</div>`;
    const A = Object.values(j.b), sum = { n: 0, usd: 0, syp: 0, profit: 0, noCost: 0, sales: 0, back: 0 }; for (const R of A) for (const k in sum) sum[k] += R[k];
    box.innerHTML = per + card(sum, "الفرعين سوا") + `<div class="brx-two">${Object.keys(j.b).map((b) => card(j.b[b], BR[b])).join("")}</div><div class="brx-tabs" style="margin-top:6px">${Object.keys(BR).map((b) => `<button type="button" data-br="${b}">${BR[b]}</button>`).join("")}</div><div data-det></div>`; det1();
  }
  function det1() {
    $$("[data-br]").forEach((x) => x.classList.toggle("on", x.dataset.br === O.b)); const R = O.rep.b[O.b];
    $("[data-det]").innerHTML = `<div class="brx-box"><h2>شو انباع</h2>${R.items.length ? R.items.map((x) => `<div class="brx-li">${img(x.img)}<div><b>${esc(x.name)}</b>${x.opt ? `<small>${esc(x.opt)}</small>` : ""}<small>${usd(x.usd)}</small></div><span class="brx-n"><bdi dir="ltr">${x.q}</bdi></span></div>`).join("") : `<p class="brx-note" style="margin:0">ما في مبيعات بهالمدة.</p>`}</div>
      <div class="brx-box"><h2>كل الحركة</h2>${R.log.length ? R.log.map((o) => { const v = o.i.reduce((a, x) => a + (x.p || 0) * x.q, 0), n = o.i.reduce((a, x) => a + x.q, 0), old = Date.now() - o.ts > 48 * 3600e3; return `<div class="brx-li${o.void ? " brx-void" : ""}"><div><b>${MODE[o.m].t}${o.f ? (o.m === "o" ? " ل" : " من ") + BR[o.f] : ""}: ${pcs(n)}${sale(o.m) ? " · " + usd(v) : ""}</b><small>${o.i.map((x) => esc(x.name + (x.opt ? " (" + x.opt + ")" : "")) + (x.q !== 1 ? " ×" + x.q : "") + (x.sp != null ? ` <span class="brx-bad">السعر ${usd(x.p)} بدل ${usd(x.sp)}</span>` : "") + (x.c != null ? ` بكلفة ${usd(x.c)}${x.a[1] == null ? "" : x.a[0] == null ? "" : ` (الكلفة كانت ${usd(x.a[0])}، صارت ${usd(x.a[1])})`}` : "")).join("، ")}</small><small>${dt(o.ts)} · ${esc(o.n)}${o.void ? " · ملغية" : ""}</small></div>${o.void || old ? "" : `<button type="button" class="brx-lk" data-ov="${esc(o.op)}">إلغاء</button>`}</div>`; }).join("") : `<p class="brx-note" style="margin:0">ما في حركة بهالمدة.</p>`}</div>`;
  }
  async function setup() {
    const me = root, box = $("[data-body]"); O.f = ""; O.lim = 60; O.ch = {};
    let j; try { j = await api("setup"); } catch (e) { if (me.isConnected) box.innerHTML = `<div class="empty"><b>${esc(e.message)}</b><button type="button" class="btn btn-dark" data-tab="${O.tab}">جرّب كمان مرة</button></div>`; return; }
    if (!me.isConnected) return; j.items.forEach((x) => { x[8] = x[7]; x[7] = norm(x[1] + " " + omS((j.om || {})[x[0]])); }); O.d = j; S = { own: 1, om: j.om || {}, by: new Map(j.items.map((x) => [x[0], x])) };
    const srch = (p) => `<input data-f autocomplete="off" placeholder="${p}" aria-label="${p}" style="margin-bottom:12px">`;
    if (O.tab === "staff") {
      const L = Object.entries(j.staff);
      box.innerHTML = `<form class="brx-box" data-sf><h2>ضيف موظف</h2><p class="brx-note">لازم يكون مسجّل بالموقع بهالرقم. رح يطلعلو «كاشير الفرع» بقسم حسابي، وما بيشوف المجاميع ولا الربح.</p><input name="ph" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx" aria-label="رقم الموظف"><div class="row" style="margin:10px 0"><select name="b" aria-label="الفرع">${Object.keys(BR).map((b) => `<option value="${b}">${BR[b]}</option>`).join("")}</select></div><button class="btn btn-red brx-wide">ضيف الموظف</button><p class="brx-bad" data-se style="margin:8px 0 0"></p></form><div class="brx-box"><h2>الموظفين</h2>${L.length ? L.map(([p, s]) => `<div class="brx-li"><div><b>${esc(s.n || p)}</b><small>${BR[s.b]} · <bdi dir="ltr">${esc(p)}</bdi></small></div><button type="button" class="brx-lk" data-sx="${esc(p)}">شيلو</button></div>`).join("") : `<p class="brx-note" style="margin:0">لسا ما في موظفين.</p>`}</div>`;
      $("[data-sf]").addEventListener("submit", async (e) => { e.preventDefault(); const f = e.target, er = $("[data-se]"), bt = f.querySelector("button"); bt.disabled = true; try { await api("staff", { phone: lat(f.ph.value), b: f.b.value }); H.toast("انضاف الموظف"); if (live()) setup(); } catch (x) { er.textContent = x.message; bt.disabled = false; } });
      return;
    }
    box.innerHTML = O.tab === "stock" ? `<p class="brx-note">بيطلع هون كل صنف انجرد أو وصل عالفرع. طلبات الموقع ما بتنقص من هالمخزون.</p><div class="brx-two">${Object.keys(BR).map(worth).join("")}</div>${srch("دوّر على منتج")}<div class="brx-box" data-list></div>`
      : O.tab === "cost" ? `<p class="brx-note">اكتب كم كلّفك كل منتج بالدولار، لحتى ينحسب الربح. منتجات الجملة كلفتها محسوبة لحالها من سعرك. إنت بس بتشوفها.</p><p class="brx-note">وصلتك بضاعة بسعر غير؟ لا تغيّرها من هون: اكتب كلفتها بـ«وصل بضاعة» بالكاشير، والمتوسط بينحسب لحالو.</p>${srch("دوّر على منتج")}<div class="brx-box brx-cost" data-list></div><button type="button" class="btn btn-red brx-wide" data-savecost disabled style="position:sticky;bottom:calc(var(--bn-h,64px) + 14px + env(safe-area-inset-bottom))">احفظ</button>`
      : `<p class="brx-note">يلي ربطوها الموظفين بتطلع أول شي. إذا في وحدة غلط، اكبس «فكّ» وبتنلغى، وبينسأل عنها مرة تانية.</p>${srch("دوّر على منتج أو رقم")}<div class="brx-box" data-list></div>`;
    list();
  }
  // الكلفة: يلي كتبها صاحب المتجر، وإذا ما كتب ومنتج جملة: سعرو يلي بالجملة
  const costOf = (id, opt) => { const c = O.d.cost[id + "|" + opt] ?? O.d.cost[id], x = S.by.get(id), w = x && x[8]; return c != null ? +c : w ? (w[1] && w[1][opt] != null ? w[1][opt] : w[0]) : null; };
  function worth(b) { let n = 0, c = 0, p = 0, nc = 0; for (const [k, q] of Object.entries(O.d.stock[b])) { if (q <= 0) continue; const x = nameOf(k), v = costOf(x.id, x.opt); n += q; p += (x.price || 0) * q; if (v == null) nc += q; else c += v * q; } return `<div class="brx-box"><h2>${BR[b]}</h2><div class="brx-k">${pcs(n)}</div><div class="brx-kv" style="margin-top:8px"><span>كلفتها عليك</span><b>${usd(c)}</b></div><div class="brx-kv"><span>سعر بيعها</span><b>${usd(p)}</b></div>${nc ? `<small class="brx-bad">${pcs(nc)} بلا كلفة، مو محسوبة</small>` : ""}</div>`; }
  function list() {
    const box = $("[data-list]"), j = O.d; if (!box) return; const w = norm(O.f).split(" ").filter(Boolean), ok = (t) => w.every((q) => t.includes(q)); let L, h;
    if (O.tab === "stock") { L = [...new Set([...Object.keys(j.stock.q), ...Object.keys(j.stock.m)])].map((k) => ({ k, n: nameOf(k), a: j.stock.q[k], b: j.stock.m[k] })).filter((x) => (S.by.has(x.n.id) || x.a || x.b) && ok(norm(x.n.name + " " + x.n.opt + " " + omS(S.om[x.n.id])))).sort((x, y) => Math.min(x.a ?? 1e9, x.b ?? 1e9) - Math.min(y.a ?? 1e9, y.b ?? 1e9)); const c = (v, t) => `<span class="brx-n${v != null && v <= 0 ? " brx-bad" : ""}"><bdi dir="ltr">${v == null ? "—" : v}</bdi><small>${t}</small></span>`; h = (x) => `<div class="brx-li">${img(x.n.img)}<div><b>${esc(x.n.name)}</b>${x.n.opt ? `<small>${esc(x.n.opt)}</small>` : ""}${omH(x.n.id, x.n.opt)}</div>${c(x.a, "قدسيا")}${c(x.b, "المرجة")}</div>`; }
    else if (O.tab === "cost") { L = j.items.filter((x) => ok(x[7])).sort((x, y) => (costOf(x[0], "") != null) - (costOf(y[0], "") != null)); h = (x) => { const w = x[8] && x[8][0], v = O.ch[x[0]] != null ? O.ch[x[0]] : j.cost[x[0]] != null ? j.cost[x[0]] : "", V = Object.keys(j.cost).filter((k) => k.startsWith(x[0] + "|")).map((k) => esc(k.slice(x[0].length + 1)) + " " + usd(j.cost[k])); return `<div class="brx-li">${img(x[3])}<div><b>${esc(x[1])}</b><small>${SRC[x[6]] ? SRC[x[6]] + " · " : ""}السعر ${usd(x[2])}</small>${V.length ? `<small>كلفة كل نوع: ${V.join("، ")}. إذا كتبت رقم هون، بيصير للكل.</small>` : ""}</div><input data-cost="${esc(x[0])}" inputmode="decimal" dir="ltr" placeholder="${w != null ? w + "$" : "$"}" value="${esc(v)}" aria-label="كلفة ${esc(x[1])}"></div>`; }; }
    else { L = j.codes.map(([c, k, w, at]) => ({ c, w, at: at || 0, n: nameOf(k) })).filter((x) => ok(norm(x.n.name + " " + x.n.opt + " " + x.c + " " + (x.w || "") + " " + omS(S.om[x.n.id])))).sort((x, y) => (y.w ? y.at || 1 : 0) - (x.w ? x.at || 1 : 0)); h = (x) => `<div class="brx-li">${img(x.n.img)}<div><b>${esc(x.n.name)}</b>${x.n.opt ? `<small>${esc(x.n.opt)}</small>` : ""}${omH(x.n.id, x.n.opt)}<small><bdi dir="ltr">${esc(x.c)}</bdi></small>${x.w ? `<small><b>ربطو الموظف ${esc(x.w)}</b>${x.at ? " · " + dt(x.at) : ""}</small>` : ""}</div><button type="button" class="brx-lk" data-un="${esc(x.c)}">فكّ</button></div>`; }
    box.innerHTML = L.length ? L.slice(0, O.lim).map(h).join("") + (L.length > O.lim ? `<button type="button" class="btn btn-ghost brx-wide" data-more>شوف كمان (${L.length - O.lim})</button>` : "") : `<p class="brx-note" style="margin:0">${w.length ? "ما في نتايج." : O.tab === "stock" ? "لسا ما انجرد شي. افتح الكاشير واختار «جرد»." : "لسا ما في باركودات. بتنضاف لحالها أول ما ينقرا باركود بالكاشير."}</p>`;
  }
  // ---------- باركودات ولصاقات (v833، صاحب المتجر 24/12/2026): #/branch/<فرع>/tags، لصاحب المتجر بس ----------
  // «بلا باركود»: اختار منتج من الموقع وقول كم قطعة وشو اللون والقياس ← باركود لكل نوع + مخزون الفرع + تعديل المنتج عالموقع، والمنتج بيروح من القائمة.
  // «عليه باركود» (v899، صاحب المتجر 30/12/2026: «يلي بينطلع المنتج شيلو من بلا باركود، وحطو بقسم عليه باركود لأعرف»): الجديد أول، وأي أنواع لسا ناقصها باركود.
  // «منتجات جديدة»: من صورة وكلفة، باركودها فوري، وبيكمّلها وبينشرها بعدين (مفرق / جملة / التنين). «الطباعة» على السيرفر: بيسجّل من الموبايل وبيطبع من الكمبيوتر
  let G = null;
  const TT = { no: "بلا باركود", ys: "عليه باركود", nw: "منتجات جديدة", pr: "الطباعة" }, idOf = (k) => k.split("|")[0], int = (v) => { const n = Math.round(parseFloat(lat(v))); return n > 0 ? Math.min(5000, n) : 0; };
  const sumQ = (L) => L.reduce((a, r) => a + r.q, 0);
  // لوائح السيرفر ممكن تتأخر لحد دقيقة: يلي انعمل من هالجهاز منتذكّرو 10 دقايق (ko_brt)، ويلي انشال من الطباعة كمان (ko_brtx)
  const rec = () => ls.get("ko_brt", []).filter((r) => Date.now() - r.at < 10 * 60e3), gone = () => ls.get("ko_brtx", []).filter((r) => Date.now() - r[1] < 10 * 60e3), pqOf = (L) => { const X = new Set(gone().map((r) => r[0])); return L.filter((t) => !X.has(t.id)); };
  function merge(items, by, r) { const x = by.get(r.item[0]); if (x) x[4] = [...new Set([...x[4], ...r.item[4]])]; else { const n = [...r.item]; n[7] = norm(n[1]); items.unshift(n); by.set(n[0], n); } }
  const isNew = (r) => Date.now() - r.at < 120e3, hold = (r) => !r.au && isNew(r) && r.batch.rows.length && pqOf([r.batch]).length; // الدفعة والمخزون من الذاكرة أول دقيقتين بس: بعدها السيرفر هوي الصح (ممكن انطبعت من الكمبيوتر)
  const mark = (k, at) => { const i = idOf(k), o = G.cd.get(i) || { at: 0, o: new Set() }; o.at = Math.max(o.at, at || 0); o.o.add(k.slice(i.length + 1)); G.cd.set(i, o); G.has.add(i); }; // المنتج ← إيمت آخر باركود، وأي أنواع
  // (v903) انشال من «عليه باركود»: بيرجع لـ«بلا باركود» لحد ما ينطبعلو من جديد
  const hidFix = () => { for (const [i, at] of Object.entries(G.hid || {})) { const r = rec().find((q) => q.item[0] === i); if (!(r && r.at > at)) G.has.delete(i); } };
  async function hidSet(ids, on) {
    try { const j = await api("hid", { ids, on }); G.hid = j.hid; } catch (e) { return H.toast(esc(e.message)); } for (const i of ids) if (!on && G.cd.has(i)) G.has.add(i); hidFix(); G.hx = ""; if (!live()) return;
    G.hu = on ? ids : null; G.msg = on ? `<b>${ids.length === 1 ? "انشال" : `انشال ${ids.length} منتج`} من «عليه باركود» ✓</b><small>رجع لـ«بلا باركود». اللصاقات المطبوعة من قبل بتضل شغّالة عالكاشير.</small><button type="button" class="brx-lk" data-hun>رجّع</button>` : ""; if (!on) H.toast("رجعو"); tagBody();
  }
  function fold(r) { merge(G.items, S.by, r); G.has.add(r.item[0]); for (const [k, , c, e] of r.k || []) { mark(k, r.at); if (c) G.M.set(c, k); if (e) G.M.set(e, k); } if (r.nw && !G.ex[r.item[0]] && !G.drafts.some((d) => d[0] === r.item[0])) G.drafts.unshift([r.item[0], r.at]); if (hold(r) && !G.pq.some((t) => t.id === r.batch.id)) G.pq.push(r.batch); }

  // ---------- «لون بني قياس 14 و10 و12 عدد 5» ← [{c: "بني", z: "14", q: 5}, …]. بيفهم كذا لون، «41-45»، «5 قطع»، «14 عدد 5 و10 عدد 3»، «من كل واحد 5» ----------
  const WD = new Map(), COLS = "أسود:اسود سوداء سودا black|أبيض:ابيض بيضاء بيضا white|أحمر:احمر حمراء حمرا red|أزرق:ازرق زرقاء زرقا blue|كحلي:كحلي navy|أخضر:اخضر خضراء خضرا green|زيتي:زيتي|كاكي:كاكي|أصفر:اصفر صفراء صفرا yellow|برتقالي:برتقالي برتقاني اورنج اورانج orange|بني:بني بنيه brown|رمادي:رمادي grey gray|سكني:سكني|رصاصي:رصاصي|فضي:فضي silver|ذهبي:ذهبي دهبي gold|زهري:زهري زهر pink|وردي:وردي|فوشي:فوشي فوشيا|بنفسجي:بنفسجي purple|موف:موف|بيج:بيج beige|جملي:جملي|عسلي:عسلي|سماوي:سماوي|تركواز:تركواز تركوازي|خمري:خمري نبيتي|عنابي:عنابي|نيلي:نيلي|فسفوري:فسفوري فوسفوري|فستقي:فستقي|ليموني:ليموني|نعناعي:نعناعي|برونزي:برونزي|فيروزي:فيروزي|شفاف:شفاف|ملون:ملون|مشكل:مشكل";
  { const put = (t, l) => l.split("|").forEach((g) => { const [v, w] = g.includes(":") ? g.split(":") : [null, g]; w.split(" ").forEach((x) => WD.set(x, [t, v == null ? x : v])); });
    put("c", COLS); put("d", "غامق:غامق غامقه|فاتح:فاتح فاتحه|داكن:داكن داكنه|فاقع:فاقع"); put("z", "S:سمول small|M:ميديوم ميديم مديوم medium|L:لارج large|كبير:كبير كبيره|صغير:صغير صغيره|وسط:وسط متوسط"); put("Kz", "قياس قياسات قياسو قياسها قياسهن قياساتو قياساتها مقاس مقاسات مقاسو نمره نمر نمرو سايز size"); put("Kc", "لون الوان لونو لونها لونهن"); put("Kq", "عدد عددو عددن عددها عددهن كميه"); put("e", "كل"); put("t", "موديل:موديل موديلات|شكل:شكل"); put("Q", "2:قطعتين حبتين زوجين");
    put("p", "قطع قطعه حبه حبات زوج ازواج pcs قفاز قفازات كف كفوف شورت شورتات كنزه حذاء بوط حزام كره"); put("s", "من هاد هادا هاي هدول المنتج منتج منتجات هالمنتج وصل وصلني وصلنا وصلت وصلتني وصلو اجا اجاني اجتني عندي في فيه كمان او يا بس الي لي انا بدي باركود باركودات لصاقه لصاقات طالع طالعلي طلعلي ضيف حط واحد وحده واحده نوع انواع مع علي على بضاعه جديد جديده هن هنن يعني مثلا اليوم هلق يلي صار هوي هيي هو هي");
    put("n", "2:تنين اتنين|3:تلاته ثلاثه تلات|4:اربعه اربع|5:خمسه خمس|6:سته ست|7:سبعه سبع|8:تمانيه ثمانيه تمن|9:تسعه تسع|10:عشره عشر|12:اطنعش|15:خمسطعش|20:عشرين|30:تلاتين|40:اربعين|50:خمسين|100:ميه"); }
  const isSz = (t) => /\d/.test(t) || /^(x{0,4}s|m|x{0,5}l|free ?size|كبير|صغير|وسط)$/i.test(String(t).trim()), cut = (o) => { const j = o.indexOf(" / "); return j >= 0 ? [o.slice(0, j).trim(), o.slice(j + 3).trim()] : isSz(o) ? ["", o] : [o, ""]; };
  const clean = (z) => String(z).replace(/^(?:ال)?(?:قياس|مقاس|نمرة)\s*:?\s*/, "").replace(/(\d)\s+oz$/i, "$1oz"), sk = (t) => norm(clean(t)).replace(/(\d) ?oz$/, "$1").replace(/(\d) ?cm$/, "$1سم").replace(/(\d) ?(?:kg|كلغ|كيلو)$/, "$1كغ").replace(/(\d) (سم|كغ)$/, "$1$2"), same = (a, b) => a === b || norm(a) === norm(b);
  function parse(text, x) { // x = {name, cat, opts} ← {rows: [{o: "بني / 14oz", q, n: 1 = نوع جديد}], un: كلمات ما انفهمت}
    const names = new Set(norm(x.name).split(" ")), T = [], E = x.opts.map((o) => [o, ...cut(o)]), known = new Set(E.map((e) => sk(e[2]))), flat = (t) => lat(t).toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي");
    // أسماء المنتج الموجودة («أزرق وأحمر»، «S-XXL»، «150 سم»، «ركبة») بتنعرف متل ما هي، ولو انعكس ترتيب اللونين. الأرقام والألوان المفردة والقياسات العادية إلها طريقها تحت
    const LIT = [], one = new Set(E.map((e) => flat(e[1]))), plain = (v) => /^\d{1,3}$/.test(v) || /^(x{0,4}s|m|x{0,5}l|[2-6]xl)$/i.test(v) || (WD.get(norm(v)) || [])[0] === "c"; let s = flat(text);
    for (const [v, t] of [...new Map(E.flatMap((e) => [[e[1], "c"], [e[2], "z"]])).entries()].filter((q) => q[0] && !plain(q[0].trim())).sort((a, b) => b[0].length - a[0].length).slice(0, 200)) {
      const rx = (q) => q.trim().replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&").replace(/\s+/g, "\\s*"), W = flat(v).split(/\s+و\s*/); if (t === "c" && W.length > 1 && W.every((q) => one.has(q))) continue; // إلو اللونين كل واحد لحالو كمان: مو واضح
      const re = new RegExp("(^|[^\\p{L}\\d]و?)(?:" + (W.length === 2 ? [W, [W[1], W[0]]].map((q) => q.map(rx).join("\\s*(?:و|/|-)?\\s*")).join("|") : rx(flat(v))) + ")(?![\\p{L}\\d])", "gu"), n = LIT.length; s = s.replace(re, (m, a) => a + " zzq" + String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26)) + " "); LIT.push([t, v]);
    }
    s = s.replace(/(دبل|دوبل|اكس)\s+اكس\s+لارج/g, " xxl ").replace(/اكس\s+لارج/g, " xl ")
      .replace(/(\d)\s*(?:oz|اونص[هة]?|اوز|اوقي[هة])(?!\p{L})/gu, "$1oz ").replace(/(\d)\s+او(?=\s*$|\s+و|\s*[،,])/g, "$1oz ").replace(/(\d)\s*(?:كغ|كلغ|كيلو|kg)(?!\p{L})/gu, "$1كغ ").replace(/(\d)\s*(?:سم|cm)(?!\p{L})/gu, "$1سم ")
      .replace(/(\d{2})\s*(?:-|–|لل?|الي|لحد|حتي)\s*(\d{2})(?!\d)/g, (m, a, b) => (+a >= 28 && +b > +a && b - a <= 20 ? Array.from({ length: b - a + 1 }, (_, i) => +a + i).join(" و ") : m))
      .replace(/(\d(?:oz|كغ|سم)?|x{0,4}[sl]|m)\s*(?:[×*:=]|x(?=\s*\d))\s*(\d+)/g, "$1 عدد $2 ").replace(/\(\s*(\d+)\s*\)/g, " عدد $1 ");
    const look = (w) => (/^zzq[a-z]{2}$/.test(w) ? LIT[(w.charCodeAt(3) - 97) * 26 + w.charCodeAt(4) - 97] : 0) || WD.get(w) || (/^(x{0,4}s|m|x{0,5}l)$/.test(w) ? ["z", w.toUpperCase()] : w.length > 1 && (names.has(w) || (w.length > 3 && [...names].some((n) => n.slice(0, 4) === w.slice(0, 4)))) ? ["p", w] : null); // كلمة من اسم المنتج = «قطعة»
    for (const w0 of s.match(/\d+(?:\.\d+)?(?:oz|كغ|سم|x+l|xs)?|\p{L}+/gu) || []) {
      if (/^\d/.test(w0)) { T.push(/^[\d.]+$/.test(w0) ? { t: "n", v: w0 } : { t: "z", v: /x/.test(w0) ? w0.toUpperCase() : w0 }); continue; }
      const w = norm(w0); if (w === "و") { T.push({ t: "&" }); continue; } let r = look(w);
      if (!r) for (const pre of ["و", "ال", "وال", "بال", "ب", "لل", "ل", "ول"]) if (w.startsWith(pre) && (r = look(w.slice(pre.length)))) { if (pre[0] === "و") T.push({ t: "&" }); break; }
      T.push(r ? { t: r[0], v: r[1] } : { t: "u", v: w0 });
    }
    const gs = []; let cur = null, kw = "", pend = null, nq = 0, last = null, had = 0, pf = 0, inh = []; const grp = () => cur || (gs.push((cur = { c: [], z: [], q: null, f: "", k: 0, inh })), cur);
    const sf = [...new Set(E.map((e) => /^\d+(?:\.\d+)?(\s*[^\d\s]+)$/.exec(clean(e[2]))).filter(Boolean).map((m) => m[1]))], u = sf.length === 1 ? sf[0] : /قفاز.*ملاكم/.test(norm(x.name + " " + x.cat)) ? "oz" : "", ns = E.map((e) => parseFloat(sk(e[2]))).filter((n) => n > 0), lo = Math.min(...ns), hi = Math.max(...ns);
    // رقم بلا كلمة «قياس» ولا «عدد»: قياس إذا قريب من قياسات المنتج، وإذا ما إلو قياسات بالأرقام فهو عدد
    const plaus = (n) => known.has(String(n)) || (ns.length ? (lo >= 28 ? n >= lo - 8 && n <= hi + 8 : /oz/i.test(u) ? n % 2 === 0 && n >= 4 && n <= 22 : n >= lo - 2 && n <= hi + 2) : E.length ? false : (n >= 28 && n <= 50) || (n % 2 === 0 && n >= 4 && n <= 26));
    const fill = (a) => !!a && (/^(K[zc]|p|t)$/.test(a.t) || /^(واحد|وحده|واحده|نوع)$/.test(a.v)), inL = (i) => { const p = T[i - 1], q = T[i - 2]; return !!p && (p.t === "z" || (p.t === "&" && !!q && q.t === "z")); };
    const each = (i) => { let k = i + 1; if (T[k] && T[k].t === "p") k++; if (T[k] && T[k].v === "من") k++; if (!T[k] || T[k].t !== "e") return false; const f = T[k + 1], m = T[k + (fill(f) ? 2 : 1)]; return !m || !/^[nQ]$/.test(m.t) || (!!f && f.t === "Kz" && !inL(i)); }; // «5 من كل قياس (10 و12)» عدد، بس «43 من كل نمرة 4» قياس
    const isQ = (i) => { const p = T[i - 1], nx = T[i + 1], n = +T[i].v, h = each(i); if (kw === "q" || T.length === 1 || h || (nx && nx.t === "p")) { had = h; return true; } if (/\./.test(T[i].v)) return false; if (p && p.t === "z" && /\D/.test(p.v)) return !(/oz$/.test(p.v) && kw === "z" && plaus(n)); return kw === "z" ? false : !plaus(n); }; // «14» قياس، بس «5 قطع» و«L 3» عدد
    const setQ = (n) => { const k = kw === "q"; nq++; last = n; if (!cur) { pend = n; if (nq === 1) pf = 1; } else if (pf && !k && cur.q == null && cur.z.every((z) => z.q == null)) { cur.q = pend; inh = cur.c; cur = null; pend = n; } /* العدد قبل النوع: «6 أسود و4 أبيض» */ else { const L = cur.z.filter((z) => z.q == null); if (L.length) L.forEach((z) => (z.q = n)); else if (!cur.z.length) cur.q = n; } kw = cur && cur.k ? "z" : ""; };
    const size = (v) => { if (cur && cur.f === "z" && cur.c.length) cur = null; const g = grp(); if (!g.f) g.f = g.c.length ? "c" : "z"; if (kw === "z") g.k = 1; g.z.push({ z: v, q: null }); };
    for (let i = 0; i < T.length; i++) { const a = T[i], p = T[i - 1], nx = T[i + 1];
      if (a.t === "u" && p && p.t === "c" && p.u && /^و.{2}/.test(a.v)) { a.t = "c"; a.u = 1; a.v = a.v.slice(1); } // «لون فستقي وتيفاني»
      if ((a.t === "u" || a.t === "c") && p && (p.t === "Kc" || (p.t === "&" && T[i - 2] && T[i - 2].t === "c" && T[i - 2].u))) { a.t = "c"; a.u = 1; } // «لون تيفاني»: كلمة بعد «لون» = لون
      if (a.t === "c" && p && p.t === "c" && cur && cur.c.length && /^(فستقي|ليموني|نعناعي|فسفوري|سماوي)$/.test(a.v)) cur.c.push(cur.c.pop() + " " + a.v); // «أخضر فستقي» لون واحد
      else if (a.t === "c") { if (cur && cur.c.length && (cur.z.length || cur.q != null)) cur = null; grp().c.push(a.v); if (kw !== "z") kw = ""; }
      else if (a.t === "d") { if (cur && cur.c.length) cur.c.push(cur.c.pop() + " " + a.v); }
      else if (a.t === "z") size(a.v); else if (a.t === "Q") setQ(+a.v); else if (a.t === "p" && /^(قطعه|حبه)$/.test(a.v) && !(p && p.t === "n")) setQ(1); // «قطعة أبيض»
      else if (a.t === "n") { if (isQ(i)) setQ(+a.v); else { a.t = "z"; size(a.v); } }
      else if (a.t === "t" && nx && /^[nzu]$/.test(nx.t)) { size(a.v + " " + nx.v); nx.t = "s"; }
      else if (a.t === "Kz") kw = "z"; else if (a.t === "Kc") kw = ""; else if (a.t === "Kq") kw = "q";
      else if (a.t === "e") { const f = fill(nx); if (had) { had = 0; kw = nx && nx.t === "Kz" ? "z" : ""; } else kw = "q"; if (f) i++; }
    }
    const L = gs.flatMap((g) => (g.c.length ? g.c : g.inh.length ? g.inh : [""]).flatMap((c) => (g.z.length ? g.z : [{ z: "", q: null }]).map((z) => ({ c, z: z.z, q: z.q ?? g.q ?? pend ?? (nq === 1 ? last : null) })))); let un = T.filter((a) => a.t === "u").map((a) => a.v);
    if (!L.length) { if (nq) return { rows: [{ o: "", q: last }], un }; const t = text.trim().replace(/\s+/g, " ").slice(0, 40); return { rows: un.length && t ? [{ o: t, q: null, n: 1 }] : [], un: [] }; } // «جلد طبيعي» = اسم نوع
    // على أسماء المنتج الموجودة: «14» ← «14oz»، «اسود» ← «أسود»، و«قياس 10» لحالو ← كل الألوان يلي إلها 10
    return { un, rows: L.flatMap(({ c, z, q }) => {
      const cc = c && (E.find((e) => e[1] && same(e[1], c)) || [0, c])[1], pz = z ? [...new Set(E.filter((e) => e[2] && sk(e[2]).startsWith(sk(z) + " ")).map((e) => e[2]))] : [], zz = z && (E.find((e) => e[2] && sk(e[2]) === sk(z)) || (pz.length === 1 && [0, 0, pz[0]]) || [0, 0, u && /^[\d.]+$/.test(z) && (!/oz/i.test(u) || (+z >= 4 && +z <= 22)) ? z + u : z])[2];
      const M = E.filter((e) => (!cc || e[1] === cc) && (!zz || e[2] === zz)); return M.length ? M.map((e) => ({ o: e[0], q })) : [{ o: [cc, zz && clean(zz)].filter(Boolean).join(" / "), q, n: 1 }]; }) };
  }

  // ---------- الصفحة ----------
  // (v838) متل الكاشير: آخر نسخة محفوظة (ko_brs_t) بتطلع فوراً، والجديد بيتبدّل بمكانو. تبويب «الطباعة» بيستنّى الجديد دايماً (G.fr)، لحتى ما ينطبع شي انطبع من جهاز تاني
  function tload(j, fr) { lbSet(j.lb); j.items.forEach((x) => (x[7] = norm(x[1] + " " + omS((j.om || {})[x[0]])))); S = { own: 1, om: j.om || {}, items: j.items, by: new Map(j.items.map((x) => [x[0], x])) }; Object.assign(G, { fr, off: fr ? j.now - Date.now() : j.off || 0, items: j.items, cost: j.cost, ex: j.ex, cats: j.cats, drafts: j.drafts, pq: pqOf(j.pq), wait: j.wait || [], done: j.done || [], pst: j.pst || null, has: new Set(), cd: new Map(), M: new Map(j.codes.map((c) => [c[0], c[1]])) }); j.codes.forEach((c) => mark(c[1], c[2])); rec().reverse().forEach(fold); G.hid = j.hid || {}; hidFix(); }
  const tagKey = (j) => JSON.stringify([j.items.map((x) => x.slice(0, 7)), j.codes, j.ex, j.drafts, j.cost]);
  async function tags(b, tab) {
    T = null; S = null; document.title = "باركودات ولصاقات"; ls.set("ko_brb", b); shell('<div class="loading">جاري التحميل…</div>'); const me = root, p = ph0(), sn = p && ls.get(SN + "_t", null), okT = (x) => !!x && Array.isArray(x.items) && Array.isArray(x.codes) && Array.isArray(x.cats) && !!x.ex; let bad = 0, tr = 0;
    const get = async () => { const old = ls.get("ko_brl_print", []); if (old.length) { await api("pq", { add: old.map((l) => ({ k: l.k, c: l.code, n: l.name, o: l.opt, p: l.p, q: l.n })) }); ls.set("ko_brl_print", []); } const j = await api("tags"), q = ph0(); if (!okT(j)) throw Object.assign(new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"), { net: 1 }); if (q) ls.set(SN + "_t", { p: q, at: Date.now(), j: { ...j, pq: [], wait: [], done: [], off: j.now - Date.now() } }); return j; }; // (ko_brl_print: قائمة الطباعة القديمة كانت بالمتصفح)
    let j = sn && sn.p === p && Date.now() - sn.at < WEEK && okT(sn.j) ? sn.j : null, fr = 0; const kept = j; if (sn && !okT(sn.j)) { bad = 1; try { localStorage.removeItem(SN + "_t"); } catch (e) {} } if (H.inf) H.inf = { pg: "t", bad, sn: j ? 1 : 0 }; // نسخة مخرّبة من قبل: منمحيها ومنجيب جديدة
    if (!j) { // أول فتحة على هالجهاز: إذا انقطع النت منرجع نجرّب لحالنا 4 مرات قبل ما نقول «ما في نت»
      const say = (t) => { const x = me.isConnected && $(".loading", me); if (x) x.textContent = t; }, w = setTimeout(say, 5000, "النت بطيء، عم تنزل المنتجات…");
      for (;;) try { j = await get(); fr = 1; break; } catch (e) { if (!me.isConnected) return clearTimeout(w); const no = e.st === 401 || e.st === 403; if (no) snapDel(); if (no || !e.net || ++tr > 4) { clearTimeout(w); return fail(e, () => tags(b, tab)); } if (H.inf) H.inf.tr = tr; say("النت عم يقطع، عم نجرّب من جديد…"); await nap(600 * tr); if (!me.isConnected) return clearTimeout(w); }
      clearTimeout(w);
    }
    if (!me.isConnected) return; const k0 = kept && tagKey(kept);
    G = { b, tab: tab || "no", f: "", c: "", lim: 40, msg: "", F: null }; const me2 = G; tload(j, fr);
    const asks = () => { try { const k = JSON.parse(sessionStorage.getItem("ko_brask")), ids = k && Date.now() - k.at < 30 * 60e3 ? k.ask.filter((i) => G.pq.some((t) => t.id === i)) : []; if (ids.length) { G.tab = "pr"; G.ask = ids; return 1; } if (G.fr) sessionStorage.removeItem("ko_brask"); } catch (e) {} return 0; }; asks(); // رجع من صفحة الطباعة (labels.html): «انطبعو؟»
    if (H.mark) { H.mark("prod"); if (fr) H.mark("fresh"); } // (قياس السرعة، cash.js)
    const more = async () => { let n; try { n = await get(); } catch (e) { if (G !== me2 || !live()) return; if (e.st === 401 || e.st === 403) { snapDel(); return fail(e, () => tags(b, tab)); } G.er = e.message; if (G.tab === "pr" && !G.F) tagBody(); return void setTimeout(() => { if (G === me2 && live() && !G.fr) more(); }, 8000); }
      if (G !== me2 || !live()) return; const same = tagKey(n) === k0; G.er = ""; if (H.mark) H.mark("fresh"); tload(n, 1); const as = !G.ask && asks(); tagCnt(); jobTick(me2); if (G.F || (same && G.tab !== "pr" && !as)) return; const f = document.activeElement; if (f && root.contains(f) && f.matches("[data-tf]")) tagList(); else tagBody(); };
    shell(`<div data-tm><div class="crumbs" style="display:flex;justify-content:space-between;gap:10px"><a href="#/branch/${b}">كاشير ${BR[b]}</a><a href="#/branch/${b}/design">🎨 تصميم اللصاقة</a></div><h1 class="page-title" style="margin-bottom:10px">باركودات ولصاقات</h1><div class="brx-seg">${Object.keys(TT).map((t) => `<button type="button" data-tt="${t}"></button>`).join("")}</div><div data-tmsg></div><div data-tb></div></div><div data-tx hidden></div>`);
    root.addEventListener("click", onTag); root.addEventListener("input", onTagIn); root.addEventListener("change", (e) => { const t = e.target; if (t.matches("[data-pf]")) { const L = [...t.files]; t.value = ""; addPh(L); } else if (t.matches("[data-tc]")) { G.c = t.value; G.lim = 40; tagList(); } else if (t.matches("[data-psz],[data-ppr],[data-pau]")) lbPut({ sz: $("[data-psz]").value, pr: $("[data-ppr]").checked ? 1 : 0, au: $("[data-pau]").checked ? 1 : 0 }); });
    root.addEventListener("submit", (e) => { e.preventDefault(); if (e.target.matches("[data-say]")) say1(); });
    hot(); tagBody(); if (fr) jobTick(me2); else more(); const iv = setInterval(() => { if (G !== me2 || !live()) return clearInterval(iv); if (!document.hidden) pqPull(); }, 15000); // الكمبيوتر بيضل فاتح «الطباعة»، ويلي بينعمل من الموبايل بيطلع لحالو
  }
  async function pqPull() { // تبويب «الطباعة»: الجديد من السيرفر، بلا ما ينمسح شي عم يكتبو
    const me = G, no = () => G !== me || !live() || G.tab !== "pr" || !G.fr || G.ask || G.F || pqT || (document.activeElement || {}).tagName === "INPUT"; if (no()) return;
    try { const j = await api("pq"); if (no()) return; const sg = () => JSON.stringify([G.pq, G.wait, G.done, LB, (G.pst || {}).id]), was = sg(), n = pqOf(j.pq); rec().forEach((r) => { if (hold(r) && !n.some((t) => t.id === r.batch.id)) n.push(r.batch); }); lbSet(j.lb); Object.assign(G, { pq: n, wait: j.wait || [], done: j.done || [], pst: j.pst || null }); if (sg() !== was) tagBody(); else pstLine(); } catch (e) {}
  }
  const todo = () => G.items.filter((x) => x[6] !== "g" && !G.has.has(x[0]));
  function tagCnt() { const N = { no: todo().length, ys: G.items.filter((x) => G.has.has(x[0])).length, nw: G.drafts.length, pr: G.fr ? sumQ(G.pq.flatMap((t) => t.rows)) + G.wait.reduce((a, w) => a + w[2], 0) : null }; $$("[data-tt]").forEach((x) => { const n = N[x.dataset.tt]; x.classList.toggle("on", x.dataset.tt === G.tab); x.innerHTML = `${TT[x.dataset.tt]}<small>${n == null ? "…" : n.toLocaleString("en-US")}</small>`; }); }
  function tagBody() {
    if (!live() || !$("[data-tb]")) return; tagCnt();
    $("[data-tmsg]").innerHTML = G.msg ? `<div class="brx-box brx-ok">${G.msg}</div>` : ""; ajFix(); const box = $("[data-tb]");
    if (G.tab === "pr") return prn();
    if (G.tab === "nw") { box.innerHTML = `<button type="button" class="btn btn-dark brx-wide" data-tnew style="margin-bottom:12px">ضيف منتج جديد</button><p class="brx-note">منتجات ضفتها ولسا ما نزلت عالموقع. باركودها شغّال من هلق، وكمّلها وانشرها وقت ما بدك.</p>${G.drafts.length ? `<div class="brx-sug">${G.drafts.map(([id]) => S.by.get(id)).filter(Boolean).map((x) => `<button type="button" class="brx-pick" data-td="${esc(x[0])}">${img(x[3])}<span>${esc(x[1])}<small>${G.cost[x[0]] != null ? "الكلفة " + usd(G.cost[x[0]]) + " · " : ""}ناقصو السعر والنشر</small></span></button>`).join("")}</div>` : `<p class="brx-note">ما في ولا منتج ناقص.</p>`}`; return; }
    if (G.tab === "ys") { box.innerHTML = `<input data-tf type="search" autocomplete="off" placeholder="دوّر باللي عليهن باركود" aria-label="دوّر باللي عليهن باركود" value="${esc(G.f)}"><p class="brx-note" data-tn style="margin:10px 0"></p><div class="brx-sug" data-tl></div>`; return tagList(); }
    const C = {}; for (const x of todo()) { const c = (G.ex[x[0]] || [])[0] || "مو بالموقع"; C[c] = (C[c] || 0) + 1; } if (G.c && !C[G.c]) G.c = "";
    box.innerHTML = `<button type="button" class="btn btn-dark brx-wide" data-tnew style="margin-bottom:12px">منتج جديد مو بالموقع</button><input data-tf type="search" autocomplete="off" placeholder="دوّر على أي منتج بالموقع" aria-label="دوّر على أي منتج بالموقع" value="${esc(G.f)}"><select data-tc aria-label="القسم" style="margin-top:8px"><option value="">كل الأقسام</option>${Object.keys(C).sort((x, y) => C[y] - C[x]).map((c) => `<option value="${esc(c)}"${c === G.c ? " selected" : ""}>${esc(c)} (${C[c]})</option>`).join("")}</select><p class="brx-note" data-tn style="margin:10px 0"></p><div class="brx-sug" data-tl></div>`; tagList();
  }
  let ysL = [];
  function tagList() { // بلا كتابة: يلي لسا بلا باركود. مع كتابة: كل المنتجات (وصلت بضاعة زيادة لمنتج عليه باركود)
    const box = $("[data-tl]"); if (!box) return; const w = norm(G.f).split(" ").filter(Boolean), inC = (x) => !G.c || ((G.ex[x[0]] || [])[0] || "مو بالموقع") === G.c, st = (x) => (G.ex[x[0]] || [0, 1])[1];
    if (G.tab === "ys") { // الجديد أول. النوع يلي ما إلو باركود بيبيّن بالاسم
      const L = ysL = G.items.filter((x) => G.has.has(x[0]) && w.every((t) => x[7].includes(t))).sort((x, y) => (G.cd.get(y[0]) || { at: 0 }).at - (G.cd.get(x[0]) || { at: 0 }).at);
      $("[data-tn]").textContent = L.length ? "بدك لصاقات زيادة لمنتج منهن؟ اكبس عليه." : w.length ? "ما في منتج بهالاسم عليه باركود." : "لسا ما في. أول ما تطالع لصاقة لمنتج، بيصير هون.";
      box.innerHTML = L.slice(0, G.lim).map((x) => { const d = G.cd.get(x[0]) || { at: 0, o: new Set() }, has = x[4].filter((o) => d.o.has(o)), mis = has.length ? x[4].filter((o) => !d.o.has(o)) : []; return `<div class="brx-hr"><button type="button" class="brx-pick" data-tp="${esc(x[0])}">${img(x[3])}<span>${nmH(x[1])}<small>${["عليه باركود ✓", d.at ? dt(d.at) : "", x[2] == null ? "" : usd(x[2]), x[6] === "g" ? "انحذف من الموقع" : ""].filter(Boolean).join(" · ")}</small>${has.length ? `<small>${esc(has.join("، "))}</small>` : ""}${mis.length ? `<small class="brx-bad" style="font-weight:400">لسا بلا باركود: ${esc(mis.join("، "))}</small>` : ""}</span></button><button type="button" class="brx-hb${G.hx === x[0] ? " on" : ""}" data-hx="${esc(x[0])}" aria-label="احذف ${esc(x[1])}">${G.hx === x[0] ? "متأكد؟" : "احذف"}</button></div>`; }).join("") + (L.length > G.lim ? `<button type="button" class="btn btn-ghost brx-wide" data-tmore>شوف كمان (${L.length - G.lim})</button>` : "") + (L.length > 1 ? `<button type="button" class="brx-lk" data-hx="*">${G.hx === "*" ? `متأكد؟ احذف الـ ${L.length} كلهن` : w.length ? "احذف نتايج البحث كلها" : "احذف الكل"}</button>` : ""); return;
    }
    const L = (w.length ? G.items.filter((x) => x[6] !== "g" && inC(x) && w.every((t) => x[7].includes(t))).sort((x, y) => G.has.has(x[0]) - G.has.has(y[0])) : todo().filter(inC).sort((x, y) => st(y) - st(x)));
    $("[data-tn]").textContent = w.length ? "" : L.length ? (LB.au ? "اختار المنتج واكتب كم قطعة، ولصاقاتو بتنطبع لحالها." : "اختار المنتج وطالعلو باركود، وبيروح من هون.") + " عليه باركود من المصنع؟ اقراه بالكاشير واختار اسمو، وما بدو لصاقة." : "كل المنتجات عليها باركود 👌";
    box.innerHTML = L.slice(0, G.lim).map((x) => `<button type="button" class="brx-pick" data-tp="${esc(x[0])}">${img(x[3])}<span>${nmH(x[1])}<small>${[SRC[x[6]], x[2] == null ? "" : usd(x[2]), G.has.has(x[0]) ? "عليه باركود ✓" : "", st(x) ? "" : "خلصان بالموقع"].filter(Boolean).join(" · ")}</small>${omH(x[0])}</span></button>`).join("") + (L.length > G.lim ? `<button type="button" class="btn btn-ghost brx-wide" data-tmore>شوف كمان (${L.length - G.lim})</button>` : "") + (w.length && !L.length ? `<p class="brx-note" style="margin:0">ما في منتج بهالاسم. إذا مو بالموقع، ضيفو من «منتج جديد» فوق.</p>` : "");
  }
  // النموذج صفحة لحالها فوق القائمة، وزر الرجوع بالموبايل بيرجّع للقائمة
  function formOpen(html) { const f = $("[data-tx]"), m = $("[data-tm]"); if (!m.hidden) { G.y = window.scrollY; H.ovOpen("brt", formShut); } m.hidden = true; f.innerHTML = `<button type="button" class="brx-lk" data-tback style="padding:8px 0 12px">‹ رجوع</button>${html}`; f.hidden = false; window.scrollTo(0, 0); }
  function formShut() { const f = live() && $("[data-tx]"); if (!f || f.hidden) return; f.hidden = true; f.innerHTML = ""; $("[data-tm]").hidden = false; G.F = null; tagBody(); window.scrollTo(0, G.msg ? 0 : G.y || 0); }
  const formEnd = () => { formShut(); H.ovShut("brt"); };

  // ---------- كم قطعة وشو الأنواع ----------
  const NF = "ko_brnf", keepNf = () => { const F = G && G.F; if (F && F.nw) ls.set(NF, { n: F.n, c: F.c, m: F.m, rows: F.rows, im: F.im.filter((p) => p.url).map((p) => p.url), at: Date.now() }); };
  const WH = (F) => `<div class="brx-tabs" style="margin:6px 0 0;flex-wrap:wrap">${[...Object.keys(BR), ""].map((w) => `<button type="button" data-wh="${w}" class="${F.w === w ? "on" : ""}">${w ? BR[w] : "ولا فرع، لصاقات بس"}</button>`).join("")}</div>`;
  const pend = (k, v) => { const o = ls.get("ko_brts", {}); if (v === undefined) return o[k] && Date.now() - o[k].at < 6 * 3600e3 ? o[k].s : null; if (v) o[k] = { s: v, at: Date.now() }; else delete o[k]; ls.set("ko_brts", o); }, keyF = (F) => (F.nw ? "new" : F.x[0]); // عملية انبعتت ولسا ما وصل ردها: محفوظة، وبتنبعت بنفس رقمها حتى لو تسكّرت الصفحة (ما بتنعمل مرتين)
  function lock() { $$("[data-tx] input,[data-tx] [data-wh],[data-tx] [data-rx],[data-tx] [data-pd],[data-say] button").forEach((q) => (q.disabled = true)); $("[data-terr]").innerHTML = `ما وصل الرد من الموقع. اكبس «ابعت كمان مرة»، وما بينعملو مرتين.<br><button type="button" class="brx-lk" data-fresh>لأ، ابدا من جديد</button>`; tot(); }
  function tform(x) { // x = منتج، أو null = منتج جديد
    const o = x ? null : ls.get(NF, null), old = o && Date.now() - o.at < 24 * 3600e3 ? o : null, e = (x && G.ex[x[0]]) || null;
    const F = (G.F = x ? { x, e, site: 1, c: "", rows: (x[4].length ? x[4] : [""]).map((t) => ({ o: t, q: "" })), im: [] } : { nw: 1, n: "", c: "", m: "", ...(old || {}), rows: (old && old.rows) || [{ o: "", q: "" }], im: ((old && old.im) || []).map((u) => ({ u: H.imgW(u, 240), url: u })) }); F.w = G.b;
    const ps = pend(keyF(F)); if (ps) { F.sent = ps; F.w = ps.stock ? ps.b : ""; F.c = String(ps.cost || ""); F.rows = ps.rows.map((r) => ({ o: r.opt, q: r.q })); if (F.nw) { F.n = ps.name; F.im = ps.im.map((u) => ({ u: H.imgW(u, 240), url: u })); } }
    formOpen(`${x ? `<div class="brx-li" style="border:0;padding:0 0 12px">${img(x[3])}<div><b>${nmH(x[1])}</b><small>${[SRC[x[6]], x[2] == null ? "" : usd(x[2])].filter(Boolean).join(" · ")}</small>${omH(x[0])}</div></div>` : `<h2 style="margin:0 0 10px">منتج جديد</h2><div class="brx-box"><div class="brx-phs" data-ph></div><input data-nn maxlength="80" placeholder="اسم المنتج" aria-label="اسم المنتج" value="${esc(F.n)}" style="margin-top:12px"><small data-nnote>${F.n ? "" : "فيك تترك الاسم فاضي: بنقراه من الصورة، وبتغيّرو وقت ما بدك."}</small></div>`}
      <div class="brx-box"><h2>كم قطعة، وشو اللون والقياس؟</h2><form class="row" data-say style="flex-wrap:nowrap"><input data-sayt autocomplete="off" placeholder="بني قياس 10 و12 و14 عدد 5" aria-label="اللون والقياس والعدد"><button class="btn btn-dark" style="flex:none">زيد</button></form><p class="brx-note" data-saye style="margin:8px 0 4px">اكتبها متل ما بتحكيها: اللون، القياسات، وكم قطعة من كل واحد.</p><div data-rows></div></div>
      <div class="brx-box"><label class="brx-li" style="border:0;padding:0 0 12px"><div>كلفة القطعة عليك بالدولار<small data-tav>لحساب الربح. إنت بس بتشوفها</small></div><input data-tcst inputmode="decimal" dir="ltr" placeholder="$" value="${esc(F.c)}" style="width:104px;flex:none;text-align:center"></label>
        <div>ضيف العدد على مخزون:</div><div data-whb>${WH(F)}</div>${e ? `<label class="brx-ck" style="margin-top:12px"><input type="checkbox" data-tsite checked><span>عدّل المنتج عالموقع كمان<small>${e[1] ? "اللون أو القياس الجديد بيطلع للزباين." : "بيرجع «متوفر»، ويلي طلبو «خبّرني لما يرجع» بتوصلهن رسالة."}</small></span></label>` : ""}</div>
      <button type="button" class="btn btn-red brx-wide" data-tgo></button><p class="brx-bad" data-terr style="margin:8px 0 0"></p>${x && x[0].startsWith("x:") ? `<button type="button" class="brx-lk" data-td="${esc(x[0])}">السعر والصور والنشر</button>` : ""}`);
    if (!x) photos(); rows(); if (F.sent) lock(); else if (x && F.rows.length === 1) $("[data-rq]").focus(); if (x) tavGet(F); // نوع واحد: الكيبورد بيفتح عالعدد فوراً
  }
  // (v840) وصلت بضاعة لمنتج موجود: الكلفة يلي بيكتبها هي كلفة هالوصلة، والسيرفر بيحسب المتوسط مع يلي عندو (brReceive). هون منفرجيه شو رح تصير. فاضية = ما بتتغيّر. «لصاقات بس» = الكلفة متل ما كتبها
  function tavGet(F) { api("avg?b=" + G.b + "&id=" + encodeURIComponent(F.x[0]), null, 9000).then((j) => { F.av = j.L[0]; if (live() && G.F === F) tav(); }, () => {}); }
  function tav() {
    const F = G.F, e = $("[data-tav]"), a = F && F.av; if (!e || !F.x || F.sent || !a || !a.id || a.no) return; const c = costIn(F.c), L = F.rows.map((r) => [r.o, int(r.q)]).filter((r) => r[1]), q = L.reduce((t, r) => t + r[1], 0), hid = "إنت بس بتشوفها.";
    if (!a.one) { e.innerHTML = `كلفة كل نوع لحال: ${Object.entries(a.v).slice(0, 6).map(([o, [v]]) => esc(o) + " " + (v == null ? "بلا" : usd(v))).join("، ")}. ${c == null ? "إذا ما تغيّرت، اترك الخانة فاضية." : F.w ? "المتوسط بينحسب لكل نوع لحالو." : "بتصير وحدة للكل."}`; return; }
    if (c == null) e.innerHTML = a.c == null ? "لحساب الربح. " + hid : `كلفتو هلق ${usd(a.c)}${a.q > 0 ? " على " + pcs(a.q) : ""}. إذا ما تغيّرت، اترك الخانة فاضية.`;
    else if (!F.w || a.c == null || !(a.q > 0)) e.innerHTML = a.c != null && a.c !== c ? `كانت ${usd(a.c)}، بتصير ${usd(c)}.` : hid;
    else e.innerHTML = q ? `كانت ${usd(a.c)} على ${pcs(a.q)}، بتصير <b style="display:inline">${usd((a.q * a.c + q * c) / (a.q + q))}</b> عالكل.` : "اكتب العدد فوق، والمتوسط بينحسب لحالو.";
  }
  function rows() {
    const F = G.F, box = $("[data-rows]"); if (!box) return;
    box.innerHTML = F.rows.map((r, i) => `<div class="brx-li" style="padding:7px 0"><div>${r.o ? esc(r.o) : "كم قطعة؟"}${r.n && F.e ? "<small>جديد عالموقع</small>" : ""}</div><input data-rq="${i}" inputmode="numeric" placeholder="0" value="${esc(r.q)}" style="width:92px;flex:none;text-align:center" aria-label="${esc("العدد " + r.o)}">${r.n ? `<button type="button" class="brx-x" data-rx="${i}" aria-label="${esc("شيل " + r.o)}">✕</button>` : ""}</div>`).join(""); tot();
  }
  function tot() { tav(); const n = G.F.rows.reduce((a, r) => a + int(r.q), 0), b = $("[data-tgo]"); if (b && !G.F.busy) b.textContent = G.F.sent ? "ابعت كمان مرة" : (LB.au ? "احفظ واطبع " : "طالع ") + (n ? lbl(n) : "اللصاقات"); keepNf(); }
  function say1() { // الكتابة ← الجدول
    const F = G.F, i = $("[data-sayt]"), er = $("[data-saye]"), t = i.value.trim(); if (!t) return; const R = F.rows, base = R.length === 1 && !R[0].o ? R[0] : null, P = parse(t, { name: F.x ? F.x[1] : F.n, cat: (F.e || [""])[0], opts: R.map((r) => r.o).filter(Boolean) });
    if (!P.rows.length) { er.textContent = "ما فهمت. اكتبها متلاً: أسود قياس L و XL عدد 3"; return; } const hot = new Set();
    for (const r of P.rows) { if (!r.o) { (base ? [base] : R.filter((h) => !int(h.q))).forEach((h) => (h.q = r.q)); continue; } let h = R.find((q) => same(q.o, r.o)); if (!h) R.push((h = { o: r.o, q: "", n: 1 })); if (r.q != null) h.q = r.q; hot.add(h); }
    if (base && R.length > 1) { R.shift(); if (base.q !== "") R.forEach((h) => { if (h.q === "") h.q = base.q; }); } F.rows = [...R.filter((r) => hot.has(r)), ...R.filter((r) => !hot.has(r))];
    i.value = ""; er.innerHTML = P.un.length ? `ما فهمت: <b>${esc(P.un.join("، "))}</b>. إذا لون، اكتب قبلو كلمة «لون».` : F.rows.some((r) => hot.has(r) && !int(r.q)) ? "اكتب العدد جنب كل واحد." : "راجع الأعداد تحت، وإذا كلشي صح طالع اللصاقات."; rows(); const m = $$("[data-rq]").find((q) => !int(q.value)); if (m && hot.has(F.rows[+m.dataset.rq])) m.focus(); else i.blur();
  }

  // ---------- صور المنتج ----------
  async function shrink(f) { // 1600 بكسل JPEG: الرفع سريع حتى عالنت الضعيف
    const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; try { await im.decode(); } catch (e) { throw Object.assign(new Error("ما انفتحت الصورة"), { dec: 1 }); } const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"), g = c.getContext("2d"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); const b = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86)); if (!b) throw new Error("ما قدرت افتح الصورة"); return b; } finally { URL.revokeObjectURL(u); }
  }
  function photos() { const F = G.F, b = $("[data-ph]"); if (!b) return; b.innerHTML = F.im.map((p, i) => `<span class="brx-th"><img src="${esc(p.u)}" alt="" data-pm="${i}">${p.url ? (i ? "" : "<i>الأساسية</i>") : `<i class="${p.bad ? "bad" : ""}">${p.bad === 2 ? "ما انفتحت، جرّب غيرها" : p.bad ? "ما وصلت، اكبس" : "عم ترتفع…"}</i>`}<button type="button" data-pd="${i}" aria-label="شيل الصورة">✕</button></span>`).join("") + `<label class="btn btn-dark">صوّر<input type="file" accept="image/*" capture="environment" data-pf hidden></label><label class="btn btn-ghost">من الصور<input type="file" accept="image/*" multiple data-pf hidden></label>`; keepNf(); }
  function addPh(L) { const F = G.F; if (!F) return; for (const f of L.slice(0, 12 - F.im.length)) { const p = { u: URL.createObjectURL(f), f }; F.im.push(p); sendPh(F, p); } photos(); }
  function sendPh(F, p) { p.bad = 0; p.on = (async () => { try { p.b = p.b || (await shrink(p.f)); p.url = (await api("photo", p.b, 90000)).url; p.f = p.b = null; if (F.nw && !F.rd && !F.n.trim()) readName(F, p.url); } catch (e) { p.bad = e.dec ? 2 : 1; } if (G && G.F === F) photos(); })(); }
  function readName(F, url) { // اسم المنتج من الصورة (نفس قراءة صور الجملة، أقل من عُشر سنت). إذا فشلت بيكتبو هوي أو بيضل «منتج جديد»
    const nt = () => $("[data-nnote]"); if (nt()) nt().textContent = "عم اقرا اسم المنتج من الصورة…";
    F.rd = api("read", { img: url }, 45000).then((j) => { F.m = F.m || j.model || ""; const i = $("[data-nn]"); if (!F.n.trim() && j.name) { F.n = j.name; if (G.F === F && i) i.value = j.name; } if (G.F === F && nt()) nt().textContent = "الاسم من الصورة. غيّرو إذا مو مظبوط."; }).catch(() => { if (G && G.F === F && nt()) nt().textContent = "ما قدرت اقرا الاسم من الصورة. اكتبو، أو خلّيه لبعدين."; }).then(() => { F.rdone = 1; if (G && G.F === F) keepNf(); });
  }
  async function phReady(F) { await Promise.all(F.im.map((p) => p.on)); if (F.im.some((p) => !p.url)) throw new Error("في صورة ما وصلت. اكبس عليها لتنبعت من جديد، أو شيلها."); return F.im.map((p) => p.url); }

  const costPut = (id, c, av) => { if (av && av.length) { for (const a of av) G.cost[a.key] = a.a[1]; } else { for (const k of Object.keys(G.cost)) if (k.startsWith(id + "|")) delete G.cost[k]; G.cost[id] = c; } };
  // (v900) اللصاقات بتطلع من الهاتف دغري، قبل ما يخلص الحفظ. jop = رقم طلب الطباعة: نفسو إذا رجع كبس بعد خطأ، فما بتنطبع مرتين. نوع جديد (لسا مو بالمنتج) بيستنى السيرفر، لأنو هوي بيثبّت اسمو
  function quick(F, L) {
    if (!LB.au) return; const sg = JSON.stringify([F.nw ? F.n : F.x[0], L]); if (F.js !== sg) { F.js = sg; F.jop = newOp(); } else return void (F.sent.jop = F.jop); F.sent.jop = F.jop;
    const id = F.nw ? "x:" + F.sent.op.slice(0, 12) : F.x[0], nm = (F.nw ? F.n : F.x[1]).trim().replace(/\s+/g, " "), O = F.nw ? null : F.x[4], tidy = (t) => t === t.replace(/\|/g, "/").replace(/\s+/g, " ").trim().slice(0, 60);
    if (nm.length < 2 || !L.every((r) => tidy(r.opt) && (O ? (r.opt ? O.includes(r.opt) : !O.length) : r.opt || L.length === 1))) return; const n = L.reduce((a, r) => a + r.q, 0);
    H.toast(`عم تنطبع ${lbl(n)}`); fast(F.jop, L.map((r) => [id + (r.opt ? "|" + r.opt : ""), F.nw ? nm.slice(0, 80) : F.x[1], r.opt, F.nw ? null : F.x[5] && F.x[5][r.opt] != null ? F.x[5][r.opt] : F.x[2], r.q]), G.M); ajGo(F.jop, n);
  }
  async function tagGo() {
    const F = G.F, er = $("[data-terr]"), bt = $("[data-tgo]"); if (F.busy) return; er.textContent = "";
    if (!F.sent && $("[data-sayt]").value.trim()) { say1(); if (!$("[data-sayt]").value) er.textContent = "راجع الأنواع والأعداد فوق، وإذا كلشي صح اكبس كمان مرة."; $("[data-say]").scrollIntoView({ block: "center" }); return; } // كتب وما كبس «زيد»: بيراجع أول، لأنو بينزل عالموقع
    const L = F.rows.map((r) => ({ opt: r.o, q: int(r.q) })).filter((r) => r.q), cn = costIn(F.c), cv = cn == null ? "" : String(cn), no = (t) => { er.textContent = t; };
    if (!F.sent) { if (!L.length) return no("اكتب كم قطعة"); if (!cv && String(F.c).trim()) return no("الكلفة لازم تكون رقم"); if (F.nw && !F.im.length && F.n.trim().length < 2) return no("صوّر المنتج أو اكتب اسمو"); }
    F.busy = 1; bt.disabled = true; bt.textContent = "لحظة…";
    try {
      if (!F.sent) { let im = []; if (F.nw) { im = await phReady(F); if (!F.n.trim() && F.rd && !F.rdone) { bt.textContent = "عم اقرا اسم المنتج…"; await Promise.race([F.rd, nap(12000)]); } }
        F.sent = { op: newOp(), ts: Date.now() + G.off, b: F.w || G.b, stock: F.w ? 1 : 0, lb: LB.au ? 1 : 0, rows: L, cost: cv, ...(F.nw ? { name: F.n.trim(), model: F.m, im } : { id: F.x[0], site: F.e && F.site ? 1 : 0 }) }; quick(F, L); }
      pend(keyF(F), F.sent); const j = await api(F.nw ? "new" : "tag", F.sent, 45000); pend(keyF(F), null); fxT(j); const r = { at: Date.now(), item: j.item, batch: j.batch, nw: F.nw ? 1 : 0, ...(j.job ? { au: 1 } : {}), st: F.w, k: j.batch.rows.map((q) => [q.k, q.q, q.c, q.e]) }; ls.set("ko_brt", [r, ...rec()].slice(0, 15)); if (cv) costPut(j.item[0], +cv, j.av); fold(r);
      const back = !F.nw && F.site && F.e && F.e[3] ? await api("../wholesale/own", { act: "oos", id: F.e[2], on: false }, 90000).then(() => 1).catch(() => 0) : 1; if (F.e && F.site) { F.e[1] = back ? 1 : F.e[1]; F.e[3] = back ? 0 : F.e[3]; } // جملة «خلصان» ← رجع
      if (F.nw) ls.set(NF, null); const n = sumQ(j.batch.rows); G.last = j.batch.id;
      G.f = ""; G.msg = `<b>${lbl(n)}: ${nmH(j.item[1])}</b><small>${[j.batch.rows.map((q) => (q.o ? esc(q.o) + " ×" : "×") + q.q).join("، "), F.w ? "انضافو على مخزون " + BR[F.w] + "، ما في داعي تقراهن بـ«وصل بضاعة»" : "", !F.nw && j.av ? avMsg(j.av) : "", j.site ? "تعدّل المنتج عالموقع" : "", F.nw ? "المنتج محفوظ بـ«منتجات جديدة»، كمّلو وانشرو وقت ما بدك" : "", back ? "" : "ما قدرت رجّعو «متوفر» بالجملة، رجّعو من صفحة الجملة"].filter(Boolean).join("<br>")}</small>${j.job ? ajH(j.job, n) : `<div class="row" style="margin-top:10px"><button type="button" class="btn btn-red" data-pnow style="flex:1">اطبعهن هلق</button><button type="button" class="btn btn-ghost" data-topr style="flex:1">قائمة الطباعة</button></div>`}`;
      if (live()) { if (G.F === F) formEnd(); else if (!G.F) tagBody(); } if (j.job) ajGo(j.job, n);
    } catch (e) {
      if (!e.net && F.sent) { F.sent = null; pend(keyF(F), null); } if (!live() || G.F !== F) return; F.busy = 0; bt.disabled = false; if (F.sent && e.st !== 401) return lock(); no(e.message); tot(); }
  }

  // ---------- تكملة منتج جديد ونشرو ----------
  const guess = (n) => { // القسم من أقرب 7 منتجات بالاسم (صح 93%). إذا مو واضح بيضل فاضي ويختارو هوي
    const st = (t) => [...new Set(norm(t).split(" ").filter((w) => w.length > 2).map((w) => w.replace(/^ال/, "").slice(0, 4)))], w = st(n), D = {}, V = {}, L = G.items.map((x) => [(x[6] === "r" && (G.ex[x[0]] || [])[0]) || "", x[1]]).filter((x) => x[0] && x[0] !== "بدون قسم").map(([c, t]) => [c, st(t), st(c)]); let sum = 0;
    for (const x of L) for (const t of x[1]) D[t] = (D[t] || 0) + 1;
    const N = L.map(([c, s, cs]) => [c, s.filter((t) => w.includes(t)).reduce((a, t) => a + Math.log(1 + L.length / D[t]), 0) / Math.sqrt(s.length + 2) + cs.filter((t) => w.includes(t)).length / (cs.length || 1)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 7);
    for (const [c, v] of N) { V[c] = (V[c] || 0) + v; sum += v; } const r = Object.entries(V).sort((a, b) => b[1] - a[1])[0]; return r && r[1] / sum >= 0.6 ? r[0] : "";
  };
  async function pub(id) {
    formOpen('<div class="loading">جاري التحميل…</div>'); let d; try { d = (await api("draft?id=" + encodeURIComponent(id))).d; } catch (e) { if (live()) { H.toast(esc(e.message)); formEnd(); } return; } if (!live() || $("[data-tx]").hidden) return;
    const F = (G.F = { p: id, d, r: d.r || !d.w ? 1 : 0, w: d.w ? 1 : 0, im: (d.im || []).map((u) => ({ u: H.imgW(u, 240), url: u })) }), c = (F.c0 = G.cost[id]), cat = d.cat || guess(d.n), fld = (n, v, t, ph, sm) => `<label class="brx-li" style="border:0;padding:0"><div>${t}${sm ? `<small>${sm}</small>` : ""}</div><input name="${n}" placeholder="${ph}" value="${esc(v == null ? "" : v)}" ${ph === "$" ? 'inputmode="decimal"' : 'maxlength="40"'} dir="ltr" style="width:112px;flex:none;text-align:center"></label>`, on = d.r || d.w;
    formOpen(`<h2 style="margin:0 0 10px">${on ? "تعديل المنتج" : "كمّل المنتج وانشرو"}</h2><div class="brx-box"><div class="brx-phs" data-ph></div><small style="margin-top:8px">أول صورة هي الأساسية. اكبس على أي صورة لتصير هي الأساسية.</small></div>
      <div class="brx-box brx-f"><input name="n" maxlength="120" placeholder="اسم المنتج" aria-label="اسم المنتج" value="${esc(d.n)}"><textarea name="d" rows="3" maxlength="3000" placeholder="الوصف (إذا بدك)" aria-label="الوصف">${esc(d.d || "")}</textarea>${fld("c", c, "كلفة القطعة عليك", "$")}${(d.o || []).length ? `<small>الأنواع: ${d.o.map(esc).join("، ")}</small>` : ""}</div>
      <div class="brx-box brx-f"><h2 style="margin:0">وين بدك ينزل؟</h2><label class="brx-ck"><input type="checkbox" data-pr1${F.r ? " checked" : ""}${d.r ? " disabled" : ""}><span>مفرق${d.r ? "<small>نازل عالموقع</small>" : ""}</span></label><div class="brx-f" data-r1>${fld("p", d.p, "سعر المفرق", "$")}<select name="cat" aria-label="القسم"><option value="">بأي قسم؟ اختار</option>${[...new Set([...(cat ? [cat] : []), ...G.cats])].map((t) => `<option${t === cat ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
      <label class="brx-ck"><input type="checkbox" data-pw1${F.w ? " checked" : ""}${d.w ? " disabled" : ""}><span>جملة${d.w ? "<small>نازل بالجملة</small>" : ""}</span></label><div class="brx-f" data-w1>${fld("wp", d.wp, "سعر الجملة", "$", "السعر النهائي يلي بيشوفو التاجر")}${fld("mod", d.mod, "رقم الموديل", "إذا في")}</div><small data-win></small></div>
      <button type="button" class="btn btn-red brx-wide" data-pubgo></button>${on ? "" : `<button type="button" class="btn btn-ghost brx-wide" data-pubsv style="margin-top:8px">احفظ وبكمّل بعدين</button>`}<p class="brx-bad" data-terr style="margin:8px 0 0"></p><div class="row"><button type="button" class="brx-lk" data-tp="${esc(id)}">طالع لصاقات أو ضيف قياسات</button>${on ? "" : `<button type="button" class="brx-lk" data-undr>احذف المنتج</button>`}</div>`);
    photos(); pubSync();
  }
  function pubSync() { const F = G.F; if (!F || !F.p) return; F.r = $("[data-pr1]").checked; F.w = $("[data-pw1]").checked; $("[data-r1]").hidden = !F.r; $("[data-w1]").hidden = !F.w; const v = (n) => parseFloat(lat($(`[data-tx] [name=${n}]`).value)), c = v("c"), g = (t, p) => (p > 0 && c >= 0 ? `ربحك بال${t}: ${usd(p - c)} بالقطعة` : ""); $("[data-win]").innerHTML = [F.r && g("مفرق", v("p")), F.w && g("جملة", v("wp"))].filter(Boolean).join("<br>"); $("[data-pubgo]").textContent = F.d.r || F.d.w ? "احفظ التعديل" : F.r && F.w ? "انشرو مفرق وجملة" : F.w ? "انشرو بالجملة" : "انشرو مفرق"; }
  async function pubGo(save, bt) {
    const F = G.F, er = $("[data-terr]"), v = (n) => $(`[data-tx] [name=${n}]`).value.trim(), nv = (n) => lat(v(n)); if (F.busy) return; er.textContent = ""; if (["p", "wp", "c"].some((n) => nv(n) && !(parseFloat(nv(n)) >= 0))) { er.textContent = "السعر والكلفة لازم يكونو أرقام"; return; }
    F.busy = 1; const t0 = bt.textContent; bt.disabled = true; bt.textContent = "لحظة…"; const num = (n) => (nv(n) ? parseFloat(nv(n)) : "");
    try {
      const im = await phReady(F), b = { id: F.p, name: v("n"), details: v("d"), price: num("p"), wprice: num("wp"), cat: v("cat"), model: v("mod"), cost: num("c") === (F.c0 ?? "") ? "" : num("c"), im, ...(save ? { save: 1 } : { r: F.r ? 1 : 0, w: F.w ? 1 : 0 }) }, d = (await api("publish", b, 45000)).d, x = S.by.get(F.p);
      if (x) { x[1] = d.n; x[7] = norm(d.n); x[3] = im[0] || ""; x[2] = d.r || !d.w ? d.p : d.wp; if (d.r || d.w) x[6] = d.r ? "r" : "w"; } if (b.cost !== "") costPut(F.p, b.cost);
      if (save) { H.toast("انحفظ ✓"); G.msg = ""; } else { G.drafts = G.drafts.filter((q) => q[0] !== F.p); G.ex[F.p] = [d.r ? d.cat : "جملة", 1, d.w || "", 0]; ls.set("ko_brt", ls.get("ko_brt", []).map((r) => (r.item[0] === F.p ? { ...r, nw: 0 } : r))); G.msg = `<b>صار عالموقع ✓ ${esc(d.n)}</b><small>الباركود نفسو ما تغيّر.</small><div class="row" style="margin-top:10px">${d.r ? `<a class="btn btn-ghost" style="flex:1" target="_self" href="/ar/p/${encodeURIComponent(d.r)}">شوفو بالمفرق</a>` : ""}${d.w ? `<a class="btn btn-ghost" style="flex:1" target="_self" href="/ar/wholesale/${esc(d.w)}">شوفو بالجملة</a>` : ""}</div>`; }
      if (live() && G.F === F) formEnd();
    } catch (e) { if (!live() || G.F !== F) return; F.busy = 0; bt.disabled = false; bt.textContent = t0; er.textContent = e.message; }
  }

  // ---------- الطباعة ----------
  const SZ = { "40x25": "40×25 مم (رولك)", "30x20": "30×20 مم", "40x30": "40×30 مم", "50x30": "50×30 مم", "58x40": "58×40 مم", "a24": "ورق A4 لاصق: 24 لصاقة (70×37)", "a40": "ورق A4 لاصق: 40 لصاقة (52.5×29.7)" };
  const TESTC = ["2000000000008", TEST8], cfg = () => LB, toL = (r) => ({ k: r.k, code: r.c, e: r.e, name: r.n, opt: r.o, p: r.p, n: r.q }), pqL = () => G.pq.flatMap((t) => t.rows.map((r) => ({ ...r, id: t.id })));
  let pqT = 0, pqD = {};
  async function lbPut(x) { const old = LB; LB = { ...LB, ...x }; prn(); try { lbSet((await api("lbl", x)).lb); } catch (e) { LB = old; H.toast("ما انحفظ: " + esc(e.message)); } if (G && G.tab === "pr" && !G.F) prn(); }
  function pqSet(id, k, q) { // تعديل العدد: بينبعت بعد ثانية (كذا تعديل = طلب واحد)
    G.pq = G.pq.map((t) => (t.id === id ? { ...t, rows: t.rows.map((r) => (r.k === k ? { ...r, q } : r)).filter((r) => r.q > 0) } : t)).filter((t) => t.rows.length); ls.set("ko_brt", ls.get("ko_brt", []).map((r) => (r.batch.id === id ? { ...r, batch: G.pq.find((t) => t.id === id) || { ...r.batch, rows: [] } } : r)));
    pqD[id + "|" + k] = [id, k, q]; clearTimeout(pqT); pqT = setTimeout(async () => { const L = Object.values(pqD); pqD = {}; try { await api("pq", { set: L }); } catch (e) { H.toast("ما انحفظ العدد: " + esc(e.message)); } pqT = 0; }, 1100);
  }
  async function pqDel(ids) { ls.set("ko_brtx", [...ids.map((i) => [i, Date.now()]), ...gone()].slice(0, 400)); G.pq = pqOf(G.pq); G.ask = null; if (ids.includes(G.last)) G.msg = ""; tagBody(); try { await api("pq", { del: ids }); } catch (e) { ls.set("ko_brtx", gone().filter((r) => !ids.includes(r[0]))); H.toast(esc(e.message)); } }
  function prn() {
    const box = $("[data-tb]"), c = cfg(), L = pqL(), n = sumQ(L); if (!box) return; const [w, h] = dim(c.sz), SL = stOk(c.sz) ? ORD : [0], cs = SL.includes(c.st) ? c.st : SL[0], z = Math.min(w < 34 ? 2.4 : 1.7, (SL.length > 1 ? Math.min(230, (Math.min(innerWidth, 720) - 104) / 2) : 300) / (w * 3.78));
    if (!G.fr) { box.innerHTML = G.er ? `<div class="empty"><b>${esc(G.er)}</b>عم نجرّب لحالنا كل شوي.</div>` : '<div class="loading">عم نجيب قائمة الطباعة…</div>'; return; }
    const J = jobGet(), jb = J ? jobBox(J) : "", W = G.wait, one = ([op, at, q, t, k, ms], b) => `<div class="brx-li"><div><b>${nmH(t)}</b><small>${lbl(q)}${k > 1 ? ` · ${k} أنواع` : ""} · ${dt(at)}${ms ? " · " + secs(ms) : ""}</small></div>${b}</div>`;
    const S1 = L[0] ? toL(L[0]) : { k: "t", code: TESTC[0], e: TESTC[1], name: "لصاقة تجربة KO SPORT", opt: "أسود / 12oz", p: 10 }; // معاينة: أول وحدة ناطرة، أو مثال
    box.innerHTML = `<p class="brx-note" data-pst>${pstT()}</p>${jb}${W.length ? `<div class="brx-box"><h2>ناطرين الكمبيوتر</h2><p class="brx-note" style="margin:0 0 6px">افتح «طباعة اللصاقات» من سطح المكتب، وبيطلعو لحالهن.</p>${W.map((w) => one(w, `<button type="button" class="brx-lk" data-wx="${esc(w[0])}">الغيها</button>`)).join("")}</div>` : ""}${G.ask ? `<div class="brx-box brx-ok"><b>انطبعو كلهن مظبوط؟</b><div class="row" style="margin-top:10px"><button type="button" class="btn btn-dark" data-askok style="flex:1">إي، شيلهن من هون</button><button type="button" class="btn btn-ghost" data-askno style="flex:1">لأ، خلّيهن</button></div></div>` : ""}
      ${L.length ? `<div class="brx-box"><h2>ناطرين كبسة منك</h2>${L.map((r) => `<div class="brx-li" data-pi="${esc(r.id)}" data-k="${esc(r.k)}"><div><b>${nmH(r.n)}</b>${r.o ? `<small style="color:inherit;font-weight:600">${esc(r.o)}</small>` : ""}<small><bdi dir="ltr">${esc(r.c)}</bdi></small></div><input data-pn inputmode="numeric" value="${r.q}" style="width:72px;flex:none;text-align:center" aria-label="عدد اللصاقات"><button type="button" class="brx-x" data-px aria-label="شيل">✕</button></div>`).join("")}
        <div class="brx-f" style="margin-top:12px">${TOUCH() ? `<button type="button" class="btn btn-red brx-wide" data-psend${J ? " disabled" : ""}><span data-pcnt>اطبع ${lbl(n)}</span></button><small>بتطلع من الطابعة الموصولة بالكمبيوتر.</small><button type="button" class="brx-lk" data-print>الطابعة موصولة بالهاتف؟ اطبع من هون</button>` : `<button type="button" class="btn btn-red brx-wide" data-print><span data-pcnt>اطبع ${lbl(n)}</span></button>`}<div class="row"><button type="button" class="brx-lk" data-print1>جرّب لصاقة وحدة أول</button><button type="button" class="brx-lk" data-pclear>فضّي القائمة</button></div></div></div>` : !W.length && !J ? `<p class="brx-note">${c.au ? "ما في شي ناطر. أول ما تحفظ أي منتج، لصاقاتو بتنطبع لحالها." : "ما في لصاقات ناطرة. يلي بتطالعو من الموبايل بيطلع هون لحالو، حتى لو فاتح الصفحة من الكمبيوتر."}</p>` : ""}
      ${G.done.length ? `<div class="brx-box"><h2>آخر الطباعات</h2>${G.done.slice(0, G.dn || 5).map((d) => one(d, `<button type="button" class="brx-lk" data-agn="${esc(d[0])}">كمان مرة</button>`)).join("")}${G.done.length > (G.dn || 5) ? `<button type="button" class="brx-lk" data-dmore>شوف كمان</button>` : ""}</div>` : ""}
      <div class="brx-box brx-f"><h2 style="margin:0">شكل اللصاقة</h2><div class="brx-sts">${SL.map((i) => `<button type="button" class="brx-st" data-pstl="${i}" aria-pressed="${i === cs}"><span class="brx-pv" style="width:${Math.round(w * 3.78 * z)}px;height:${Math.round(h * 3.78 * z)}px"><iframe title="${ST[i]}" tabindex="-1" scrolling="no" style="width:${w}mm;height:${h}mm;transform:scale(${z.toFixed(3)})"></iframe></span><b>${ST[i]}</b></button>`).join("")}</div>${cs && cs !== 3 ? `<p class="brx-note" style="margin:0">كاميرا الكاشير بتقراها من أي زاوية. جهاز قارئ؟ صوّبو عالشريط ${cs === 6 ? "يلي بأسفل اللوغو" : cs === 7 ? "يلي بأسفل الـ KO" : "يلي تحت عين التنين"}. اطبع لصاقة تجربة وجرّبها قبل ما تطبع كمية.</p>` : ""}<select data-psz aria-label="قياس اللصاقة">${Object.keys(SZ).map((k) => `<option value="${k}"${k === c.sz ? " selected" : ""}>${SZ[k]}</option>`).join("")}</select><label class="brx-ck"><input type="checkbox" data-pau${c.au ? " checked" : ""}><span>اللصاقات بتنطبع لحالها أول ما احفظ<small>من الطابعة الموصولة بالكمبيوتر.</small></span></label><label class="brx-ck"><input type="checkbox" data-ppr${c.pr ? " checked" : ""}><span>اطبع السعر كمان (رقم بلا رمز)</span></label>${stOk(c.sz) ? `<a class="btn btn-dark brx-wide" href="#/branch/${G.b}/design">🎨 اختار تصميم اللصاقة</a>` : ""}<button type="button" class="btn btn-ghost brx-wide" data-ptest>اطبع لصاقة تجربة</button>${TOUCH() ? "" : `<a class="brx-lk" href="#/branch/${G.b}/print" style="justify-self:start">صفحة الطباعة تبع هالكمبيوتر</a>`}</div>`;
    box.querySelectorAll(".brx-pv iframe").forEach((f, i) => { f.srcdoc = sheet([{ ...S1, n: 1 }], 1, 0, { ...c, st: SL[i] }); }); const got = () => !!window.KOArt + !!window.KOArt2, g0 = got(); if (SL.length > 1 && g0 < 2) art().then(() => { if (got() > g0 && live() && G.tab === "pr" && !G.F && (document.activeElement || {}).tagName !== "INPUT") prn(); });
  }
  const pstT = () => { const x = G.pst; return !x ? "لسا ما في كمبيوتر مركّب للطباعة. افتح الموقع من الكمبيوتر الموصولة عليه الطابعة، وبحسابك بتلاقي «طابعة اللصاقات»." : `كمبيوتر الطباعة${x.n ? ` «${esc(x.n)}»` : ""}: ${x.on ?? (x.seen && Date.now() + G.off - x.seen < 40e3) ? "شغّال هلق ✓" + (x.d === 1 ? " (سريع)" : x.d === 2 ? "<br>بقي كبسة وحدة عليه لتصير اللصاقة تطلع بنص ثانية: بنافذة الطباعة اكبس Allow («السماح»)." : x.d === 3 ? "<br>الطباعة السريعة عليه واقفة، فاللصاقة عم تتأخر شوي. أعد تشغيلو." : "<br>بدك اللصاقة تطلع بنص ثانية؟ على هداك الكمبيوتر، بنافذة الطباعة، اكبس «جهّزها هلق». مرة وحدة بس.") : x.seen ? "مسكّر من " + dt(x.seen) : "ما عم نشوفو هلق"}`; }, pstLine = () => { const x = $("[data-pst]"); if (x) x.innerHTML = pstT(); };
  const dim = (sz) => ({ a24: [70, 37], a40: [52.5, 29.7] }[sz] || sz.split("x").map(Number));

  const onTagIn = (e) => { const t = e.target, F = G.F; if (t.matches("[data-tf]")) { G.f = t.value; G.lim = 40; return tagList(); } if (t.matches("[data-pn]")) { const li = t.closest("[data-pi]"), v = int(t.value); if (v) { pqSet(li.dataset.pi, li.dataset.k, v); const b = $("[data-pcnt]"); if (b) b.textContent = "اطبع " + lbl(sumQ(pqL())); } return; } if (!F) return;
    if (t.matches("[data-rq]")) { hot(); F.rows[+t.dataset.rq].q = t.value; tot(); } else if (t.matches("[data-nn]")) { F.n = t.value; keepNf(); } else if (t.matches("[data-tcst]")) { F.c = t.value; keepNf(); tav(); } else if (t.matches("[data-tsite]")) F.site = t.checked; else if (F.p) pubSync(); };
  async function onTag(e) {
    const at = (q) => e.target.closest(q), F = G.F; let x;
    if (at("[data-topr]")) { G.tab = "pr"; G.msg = ""; tagBody(); return void pqPull(); }
    if ((x = at("[data-agn]"))) return void again(x); if (at("[data-dmore]")) { G.dn = 15; return prn(); }
    if ((x = at("[data-hx]"))) { const i = x.dataset.hx; if (G.hx !== i) { G.hx = i; return tagList(); } x.disabled = true; return void hidSet(i === "*" ? ysL.map((q) => q[0]) : [i], 1); }
    if (at("[data-hun]") && G.hu) return void hidSet(G.hu, 0);
    if ((x = at("[data-wx]"))) { x.disabled = true; try { const r = await api("job", { op: x.dataset.wx, cancel: 1 }); H.toast(r.st === "d" ? "الكمبيوتر أخدها قبل ما تنلغى" : "انلغت"); G.wait = G.wait.filter((w) => w[0] !== x.dataset.wx); tagCnt(); prn(); } catch (er) { x.disabled = false; H.toast(esc(er.message)); } return; }
    if ((x = at("[data-pstl]"))) { if (+x.dataset.pstl !== (LB.st || 0)) lbPut({ st: +x.dataset.pstl }); return; }
    if ((x = at("[data-ptest]"))) { const op = newOp(); x.disabled = true; try { await api("job", { op, ts: Date.now() + (G.off || 0), rows: [{ k: "t", c: TESTC[0], e: TESTC[1], n: "لصاقة تجربة KO SPORT", o: "أسود / 12oz", p: 10, q: 1 }], lb: LB }); if (x.isConnected) { const o = x.parentNode.querySelector("[data-aj]"); if (o) o.remove(); x.insertAdjacentHTML("afterend", ajH(op, 1)); ajGo(op, 1); } } catch (er) { H.toast(esc(er.message)); } x.disabled = false; return; }
    if ((x = at("[data-tt]"))) { if (G.tab !== x.dataset.tt) { G.f = ""; G.lim = 40; } G.tab = x.dataset.tt; if (G.tab !== "no") G.msg = ""; tagBody(); return void pqPull(); }
    if (at("[data-tback]")) return formEnd(); if (at("[data-tnew]")) { G.msg = ""; return tform(null); } if ((x = at("[data-tp]"))) { const y = S.by.get(x.dataset.tp); if (!y) return; G.msg = ""; return tform(y); } if ((x = at("[data-td]"))) { G.msg = ""; return pub(x.dataset.td); }
    if (at("[data-tmore]")) { G.lim += 80; return tagList(); }
    if ((x = at("[data-wh]"))) { F.w = x.dataset.wh; $("[data-whb]").innerHTML = WH(F); const c = $("[data-tsite]"); if (c) { F.site = F.w ? 1 : 0; c.checked = !!F.w; } tav(); return; } // لصاقات بس = ما وصلت بضاعة: المنتج عالموقع ما بيتغيّر (ولا بتوصل رسايل «رجع متوفر»)
    if ((x = at("[data-rx]"))) { F.rows.splice(+x.dataset.rx, 1); if (!F.rows.length) F.rows.push({ o: "", q: "" }); return rows(); }
    if (at("[data-fresh]")) { pend(keyF(F), null); return tform(F.x || null); }
    if (at("[data-tgo]")) return tagGo(); if ((x = at("[data-pubgo]"))) return pubGo(0, x); if ((x = at("[data-pubsv]"))) return pubGo(1, x);
    if ((x = at("[data-pd]"))) { F.im.splice(+x.dataset.pd, 1); return photos(); }
    if ((x = at("[data-pm]"))) { const i = +x.dataset.pm, p = F.im[i]; if (p.bad) sendPh(F, p); else if (i) { F.im.splice(i, 1); F.im.unshift(p); } return photos(); }
    if ((x = at("[data-undr]"))) { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = "أكيد؟ بينحذف مع باركودو ومخزونو"; return; } x.disabled = true; try { await api("undraft", { id: F.p }, 45000); G.drafts = G.drafts.filter((d) => d[0] !== F.p); G.items = S.items = G.items.filter((q) => q[0] !== F.p); G.pq = G.pq.filter((t) => !t.rows.some((r) => idOf(r.k) === F.p)); ls.set("ko_brt", ls.get("ko_brt", []).filter((r) => r.item[0] !== F.p)); H.toast("انحذف المنتج"); formEnd(); } catch (er) { x.disabled = false; $("[data-terr]").textContent = er.message; } return; }
    if (at("[data-pnow]")) { const t = G.pq.find((q) => q.id === G.last); if (t && TOUCH()) { G.tab = "pr"; G.msg = ""; if (jobGet()) H.toast("في طباعة قبلها لسا ما خلصت"); else jobNew(t.rows.map(toL), [t.id]); window.scrollTo(0, 0); return tagBody(); } if (t && print(t.rows.map(toL), [t.id])) { G.tab = "pr"; G.ask = [t.id]; G.msg = ""; tagBody(); } return; }
    if (at("[data-psend]")) { if (!jobGet()) jobNew(pqL().map(toL), G.pq.map((t) => t.id)); G.ask = null; tagBody(); return window.scrollTo(0, 0); }
    if ((x = at("[data-jx]"))) return jobStop(x);
    if (at("[data-print1]") && TOUCH()) { if (!jobGet()) jobNew([{ ...toL(pqL()[0]), n: 1 }], []); tagBody(); return window.scrollTo(0, 0); }
    if (at("[data-print1]")) return void print([{ ...toL(pqL()[0]), n: 1 }]);
    if (at("[data-print]")) { const ids = G.pq.map((t) => t.id); if (print(pqL().map(toL), ids)) { G.ask = ids; tagBody(); window.scrollTo(0, 0); } return; }
    if (at("[data-askok],[data-askno]")) { sessionStorage.removeItem("ko_brask"); if (at("[data-askok]")) return pqDel(G.ask); G.ask = null; return tagBody(); }
    if ((x = at("[data-pclear]"))) { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = "أكيد؟ فضّيها"; return; } return pqDel(G.pq.map((t) => t.id)); }
    if ((x = at("[data-px]"))) { const li = x.closest("[data-pi]"); pqSet(li.dataset.pi, li.dataset.k, 0); return tagBody(); }
  }
  // EAN-13: 95 خط. عرض الخط بمضاعفات نقطة الطابعة (0.125 مم لـ 203 نقطة بالإنش) لحتى يطلع حاد وينقرا من أول مرة
  function ean(code) { const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"], PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"], inv = (t) => t.replace(/./g, (q) => (q === "1" ? "0" : "1")), rev = (t) => [...t].reverse().join(""); let b = "101"; for (let i = 1; i < 7; i++) b += PAR[+code[0]][i - 1] === "L" ? L[+code[i]] : rev(inv(L[+code[i]])); b += "01010"; for (let i = 7; i < 13; i++) b += inv(L[+code[i]]); return b + "101"; }
  function ean8(t) { const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"]; let b = "101"; for (let i = 0; i < 8; i++) { const q = L[+t[i]]; b += (i === 4 ? "01010" : "") + (i < 4 ? q : q.replace(/./g, (x) => 1 - x)); } return b + "101"; } // 67 خط: الباركود القصير (8 خانات)، للتنين وKO
  // شكل اللصاقة (v894، صاحب المتجر 30/12/2026: «شكل الدراغون هوي نفسو الباركود»). الرسمات بـ lblart.js و lblart2.js (من tools/labels/art.py)، بتتحمّل لصاحب المتجر بس ولما تلزم، وإذا ما وصلت بتطلع اللصاقة العادية
  // 1 و2 و3 = الأشكال الأولى (v894، lblart.js)، و4 لـ 7 = الجداد (v899، lblart2.js): باركودهن أقصر، فبيقعد كلو جوّا الرسمة. (صاحب المتجر: «خلي اللصاقات السابقة لا تشيلها، وأنا بختار من الكل من الموقع»)
  const ST = ["عادي", "التنين هوي الباركود", "التنين، ووجهو أسود", "التنين جنب الباركود", "التنين، والباركود على قدّو", "على قدّو، ووجهو أسود", "لوغو KO الموصول", "كلمة KO SPORT"], ORD = [1, 6], stOk = (sz) => { const [w, h] = dim(sz); return w >= 40 && h >= 25; }; // لصاقة أصغر: العادي بس
  let artP = 0; const art = () => (window.KOArt && window.KOArt2 ? Promise.resolve() : (artP = artP || Promise.all(["/assets/lblart.js?v=912", "/assets/lblart2.js?v=912"].map((u) => new Promise((r) => { const e = document.createElement("script"); e.src = u; e.onload = r; e.onerror = () => { artP = 0; r(); }; document.head.appendChild(e); })))));
  let CV = 0; const FNT = "Arial,Tahoma,sans-serif", tw = (t) => { CV = CV || document.createElement("canvas").getContext("2d"); CV.font = "700 100px " + FNT; return CV.measureText(t).width / 96; }; // (96 = 4% احتياط: الخط الصغير عالطابعة بيطلع أعرض شوي)
  function fit(t, W, H, max, min) { const L = t.split(/ +/).filter(Boolean).map(tw), sp = tw(" "); for (let f = max; f > min; f -= 0.5) { let n = 1, x = 0, big = 0; for (const q of L) { if (q * f > W) big = 1; if (x && x + (sp + q) * f > W) { n++; x = q * f; } else x += (x ? sp + q : q) * f; } if (!big && n * 1.17 * f <= H) return f; } return min; } // أكبر خط بيساع النص بمربعو
  // إنكليزي وأرقام جوّا العربي بترتيبهن الصح («12 oz» مو «oz 12»)، ومقاس متل «42-43» ما بينقسم على سطرين
  const bd = (t) => String(t).replace(/[A-Za-z0-9][^\u0600-\u06FF]*|[^A-Za-z0-9]+/g, (m) => { if (!/^[A-Za-z0-9]/.test(m)) return esc(m); const i = m.search(/[^A-Za-z0-9%)+.]*$/), q = m.slice(0, i); return `<bdi dir="ltr"${/ /.test(q) ? "" : ' class="n"'}>${esc(q)}</bdi>${esc(m.slice(i))}`; }); // (esc لكل قطعة لحالها: اسم فيه " كان يطلع عاللصاقة &quot;)
  // (v906، صاحب المتجر 1/1/2027: «لوحة تحكم أتحكم وين يكون الكلام وحجمو…») ترتيب محفوظ بـ LB.ly["<القياس>|<الشكل>"]: لكل قطعة [x، y، العرض، الطول، أكبر خط، ظاهرة؟] بنقاط الطابعة. n الاسم، o النوع، p السعر (بيطلع إذا pr)، c رقم الباركود، s علامة SYR
  const syMark = (pr, mk) => String(mk || "").trim() || (pr ? "SYR" : "SYP"); // mk = يلي كتبو هوي بإيدو من «تصميم اللصاقة»، وبلاه: (v910، صاحب المتجر 1/1/2027: «بدل رمز syr ب syp») العلامة SYP، وإذا السعر مطبوع بتصير SYR: رقم الدولار مع SYP بينقرا سعر بالليرة
  // (v911، صاحب المتجر: «وازن بين الرمز والسعر، مو لما يصير الرقم من 3 لاقيهن فوق بعض») السعر والرمز جنب بعض والمكان ما بيساع: بيتوزّعو سوا بالنص على قد الرقم، بفراغ ثابت بينهن، وبيصغرو سوا إذا لزم
  function duo(p, s, t, rest) {
    if (!p || !s || !t.pr) return [p, s]; const P = tw(t.pr.replace(/<[^>]+>/g, "")), M = tw(syMark(t.pr, t.mk)), gap = 0.3 * Math.max(p[4], s[4]), x0 = Math.min(p[0], s[0]), x1 = Math.max(p[0] + p[2], s[0] + s[2]), y0 = Math.min(p[1], s[1]), y1 = Math.max(p[1] + p[3], s[1] + s[3]), wp = P * p[4], ws = M * s[4];
    if (Math.min(p[1] + p[3], s[1] + s[3]) - Math.max(p[1], s[1]) < 0.3 * Math.min(p[3], s[3]) || Math.max(p[0], s[0]) - Math.min(p[0] + p[2], s[0] + s[2]) > 2 * gap) return [p, s]; // مو جنب بعض
    if (rest.some((r) => r && Math.min(x1, r[0] + r[2]) - Math.max(x0, r[0]) > 1 && Math.min(y1, r[1] + r[3]) - Math.max(y0, r[1]) > 1 && ![p, s].some((q) => Math.min(q[0] + q[2], r[0] + r[2]) - Math.max(q[0], r[0]) > 1 && Math.min(q[1] + q[3], r[1] + r[3]) - Math.max(q[1], r[1]) > 1))) return [p, s]; // في شي بيناتهن
    const cp = p[0] + p[2] / 2, cs = s[0] + s[2] / 2; if (wp <= p[2] && ws <= s[2] && Math.abs(cp - cs) - (wp + ws) / 2 >= gap) return [p, s]; // بيساعو متل ما حطهن
    const k = Math.min(1, (x1 - x0) / (wp + ws + gap)), a = x0 + (x1 - x0 - k * (wp + ws + gap)) / 2, at = (q, x, w) => [x, q[1], w, q[3], q[4] * k, 1]; return cp <= cs ? [at(p, a, wp * k), at(s, a + k * (wp + gap), ws * k)] : [at(p, a + k * (ws + gap), wp * k), at(s, a, ws * k)];
  }
  function lyH(Y, t, box) {
    const F = (lyH.f = {}), /* .t1 = سطر واحد أرقام أو SYR: المربع على قد الحبر نفسو */ g = (k) => (Y[k] && Y[k][5] ? Y[k] : 0), put = (k, a, f, x, cl) => box(a[0], a[1], a[2], a[3], (F[k] = f), x, (cl || "") + " k-" + k), one = (a, x) => Math.min(a[4], a[2] / tw(x)), n = g("n"), o = g("o"), c = Y.c, [p, s] = duo(g("p"), g("s"), t, [n, o, c]); lyH.t = t; let h = ""; // lyH.f = الخط يلي طلع فعلاً، وlyH.t = النصوص (لشاشة التصميم)
    if (n && t.name) h += put("n", n, fit(t.name, n[2], n[3], n[4], 9), bd(t.name)); if (o && t.opt) h += put("o", o, fit(t.opt, o[2], o[3], o[4], 9), bd(t.opt));
    if (p && t.pr) h += put("p", p, one(p, t.pr.replace(/<[^>]+>/g, "")), t.pr, "t1"); if (s) h += put("s", s, one(s, syMark(t.pr, t.mk)), `<b dir="auto">${esc(syMark(t.pr, t.mk))}</b>`, "t1");
    return h + lyC(c, t, put);
  }
  // ---------- تصاميم جاهزة (1/1/2027، صاحب المتجر: «لما اطبع حزام كاراتيه أو أي شي فيه قياس عم يضل فراغ مو متناسق… عطيني تصاميم لاختار»، وبعدها «بدي كلشي بنفس المكان، السعر نفس المكان إذا في قياس أو لا») ----------
  // ly ومعو t = رقم التصميم: الاسم والسعر والرمز والرقم بمكان ثابت دايماً، والقياس لحالو بمربع أسود بمكانو (واللون مع الاسم). المربعات n o p s c نفسها بتتحرّك من شاشة التصميم.
  // TX[الشكل][رقم التصميم]: al = محاذاة (r يمين، l يسار، وبلاها بالنص)، fb = ما في قياس؟ KO SPORT محلو (المكان بنص الكلام، وفراغو بيبيّن)، in = القياس كلمة عادية جوّا حرف O (بلا مربع أسود)، ln = خط فوق السعر، pb = السعر بمربع أسود
  const TX = { 1: { 1: { al: { n: "r", o: "r", p: "l", s: "l", c: "r" }, fb: 1 }, 2: { al: { n: "r", o: "l", p: "r", s: "r", c: "r" }, ln: 1 }, 3: { al: { n: "r", o: "l", c: "r" }, pb: 1 } }, 6: { 1: { al: { n: "r", o: "l", p: "l", s: "l", c: "r" }, fb: 1 }, 2: { al: { p: "l", s: "l", c: "r" }, in: 1 }, 3: { al: { n: "r" }, pb: 1, in: 1 } } };
  // القياس: من النوع («أسود / 12oz»)، وإذا ما فيه قياس فمن الاسم («حزام بني باكستاني - 220 سم»، «كيس ملاكمة 120 سم - VENUM»)
  const SZU = "(?:سم|مم|متر|م|كيلو ?غرام|كيلو|كغم?|غرام|غ|مل|لتر|ليتر|[إا]نش|سنوات|سنين|سنة|cm|mm|m|kgs?|gr?|ml|l|oz|lbs?)(?![A-Za-z\\u0600-\\u06FF])", SZN = "\\d+(?:[.,]\\d+)?(?:\\s*[-xX×]\\s*\\d+(?:[.,]\\d+)?)*", SZR = new RegExp(`(?:^|\\s)((?:(?:قياس|مقاس|عرض|طول|نمرة)\\s+)?${SZN}[\\s\\u00a0-]*${SZU}|(?:قياس|مقاس|نمرة)\\s+${SZN})|\\s-\\s(\\d\\d(?:-\\d\\d)?)$`, "i");
  function szOf(name, opt) {
    const P = String(opt || "").split(" / ").map((p) => p.trim()).filter(Boolean); const isS = (p) => isSz(p.replace(/^(?:قياس|مقاس|نمرة)\s+/, "")); let s = P.filter(isS).join(" / "), nm = name;
    if (!s) { const m = SZR.exec(name), q = m && (name.slice(0, m.index) + " " + name.slice(m.index + m[0].length)).trim(); if (m && q.replace(/[-–\s]/g, "").length > 2) { s = (m[1] || m[2]).replace(/^(?:قياس|مقاس)\s+(?=.*[^\d\s.,x×-])/, "").trim(); nm = q; } }
    nm = nm.replace(/\s*[-–]\s*$/, "").replace(/\s[-–]\s(?=[A-Za-z][^\u0600-\u06FF]*$)/, " ").replace(/\s+/g, " ").trim(); const co = P.filter((p) => !isS(p)).join(" / "); return { name: co && !nm.includes(co) ? nm + " " + co : nm, sz: s };
  }
  // x8: المربع والسعر بينرسمو أكبر 8 مرات وبيتصغّرو (scale)، لأن المتصفح بيقرّب ارتفاع الخط الصغير لبكسل كامل، فكانت الكلمة تطلع لازقة بحرف المربع. (contain:size = قطعة وحدة: بلاها المتصفح وقت الطباعة بيحسب الحجم الكبير، فبيقسم المربع على صفحتين)
  function lyS(Y, t, box, X) {
    const F = (lyH.f = {}), g = (k) => (Y[k] && Y[k][5] ? Y[k] : 0), put = (k, a, f, x, c) => box(a[0], a[1], a[2], a[3], (F[k] = f) * (/x8/.test(c) ? 8 : 1), x, `${c} k-${k}${X.al[k] ? " a" + X.al[k] : ""}`), { name, sz } = szOf(t.name, t.opt), n = g("n"), o = g("o"), p = g("p"), s = g("s"), pt = t.pr.replace(/<[^>]+>/g, ""), mk = syMark(t.pr, t.mk); lyH.t = { ...t, name, opt: sz }; let h = "";
    if (n && name) h += put("n", n, fit(name, n[2], n[3], n[4], 9), bd(name), "bl");
    if (o && X.in) { if (sz) h += put("o", o, fit(sz, o[2], o[3], o[4], 9), bd(sz), "bl"); } else if (o && (sz || X.fb)) { const z = sz || "KO SPORT"; h += put("o", o, Math.max(8, Math.min(o[4] * (sz ? 1 : 0.62), o[3] / 1.4, o[2] / (tw(z) + 0.9))), `<i class="pl${sz ? "" : " ot"}">${bd(z)}</i>`, "x8"); }
    if (p && pt) { const k = Math.min(1, (p[2] - (X.pb ? 12 : 0)) / (tw(pt) * p[4] + (s ? tw(mk) * s[4] + 0.3 * p[4] : 0)), p[3] / p[4]); if (X.ln) h += box(p[0], Math.max(2, p[1] - 6), p[2], 2, 1, "&nbsp;", "ln"); h += put("p", p, p[4] * k, t.pr + (s ? `<small class="k-s" style="font-size:${(s[4] / p[4]).toFixed(3)}em">${esc(mk)}</small>` : ""), "x8 pr" + (X.pb ? " pb" : "")); if (s) F.s = s[4] * k; } // السعر والرمز قطعة وحدة: بيضلو جنب بعض بنفس الفراغ مهما كان الرقم
    else if (s) h += put("s", s, Math.min(s[4], s[2] / tw(mk)), `<b dir="auto">${esc(mk)}</b>`, "t1");
    return h + lyC(Y.c, t, put);
  }
  function lyC(c, t, put) { // الرقم الطويل بينقسم على سطرين إذا المكان ضيّق
    const N = t.code.length, w = (k) => (c[2] - 1.6 * k) / (0.57 * k), two = (lyH.two = N > 8 && w(N) < c[4] * 0.9 && c[3] >= c[4] * 1.9); return put("c", c, Math.max(8, Math.min(c[4], w(two ? 7 : N), two ? c[3] / 2.2 : (c[3] - 4) / 0.8)), `<span dir="ltr">${two ? t.code.slice(0, 7) + "<br>" + t.code.slice(7) : t.code}</span>`, two ? "d" : "d t1");
  }
  function lyT(sz, st) { // أماكن التصاميم التلاتة لهالقياس والشكل، بنقاط الطابعة، وكلها بعيدة ميلي تقريباً وأكتر عن الطرف. (الرمز إلو نفس مربع السعر: بيقعد محلو إذا السعر مخفي)
    const { W, H, no, art: A } = lyDef(sz, st), R = (a) => a.map(Math.round), xr = W - 10, mk = (t, n, o, p, fs, c) => ({ n: R([...n, 1]), o: R([...o, 1]), p: R([...p, 1]), c: R([...c, 1]), s: R([...p.slice(0, 4), fs, 1]), t });
    if (st === 1) {
      const z = A[2] / 190, xc = no[0] + no[2] + 4, xt = A[0] + 170 * z, x1 = A[0] + 96 * z, y0 = no[1], w = xr - xc, wt = xr - xt, kn = Math.min(1.8, wt / 126), kw = Math.min(1.7, w / 88), n = [xt, 13, wt, y0 - 20, 30 * kn], c = [xt + 2, H - 13 - 18 * z, wt - 2, 18 * z, 14 * z];
      return { 1: mk(1, n, [xc, y0 - 1, w, 33 * kw, 24 * kw], [x1, H - 11 - 22 * z, xt - x1 - 2, 22 * z, 19 * z], 12 * z, c),
        2: mk(2, n, [x1, H - 10 - 29 * z, xt - x1 - 2, 29 * z, 23 * z], [xc, y0 + 7, w, 38 * kw, 30 * kw], 14 * kw, c),
        3: mk(3, n, [9, 10, 64 * z, 20 * z, 16 * z], [xc, y0 + 5, w, 34 * kw, 26 * kw], 13 * kw, c) };
    }
    const z = A[2] / 254, th = A[1] - 17, ty = A[1] + A[3] + 2, k = Math.min(1.8, th / 44), ow = Math.min(W * 0.27, 84 * k), op = Math.min(W * 0.33, 104 * k), O = [A[0] + 151 * z, A[1] + 33 * z, 72 * z, 42 * z, 28 * z], c = [xr - 124, ty + 1, 124, 20, 18], p = [14, ty, 150, 21, 21];
    return { 1: mk(1, [20 + ow, 11, xr - 20 - ow, th, 28 * k], [10, 11 + th * 0.12, ow, th * 0.76, 24 * k], p, 14, c), 2: mk(2, [10, 11, W - 20, th, 30 * k], O, p, 14, c), 3: mk(3, [20 + op, 11, xr - 20 - op, th, 28 * k], O, [10, 11 + th * 0.12, op, th * 0.76, 26 * k], 13 * k, [W / 2 - 62, ty + 1, 124, 20, 18]) };
  }
  // من وين بيبلّش التعديل (نفس الترتيب الأصلي)، والشريط يلي بينقرا مع بياضو (no): ممنوع شي يقعد فوقو. art = مكان الرسمة
  function lyDef(sz, st) {
    const [w, h] = dim(sz), W = Math.round(w * 8), H = Math.floor(h * 8 + 1e-6), R = (a) => a.map(Math.round);
    if (st === 1) { const A = window.KOArt, z = H >= 295 && W >= 420 ? 1.5 : 1, gx = 14 * z, gy = Math.floor((H - A.h * z) / 2), tx = gx + A.w * z + 17 * z, a = W - tx - 5, yd = H - 6 - 38 * z, yp = yd - 3 - 26 * z, yo = yp - 48 * z; return { W, H, no: R([gx - 14 * z, gy + A.b[0] * z, 190 * z + 28 * z, (A.b[1] - A.b[0]) * z]), art: R([gx, gy, A.w * z, A.h * z]), d: { n: R([tx, 5, a, yo - 8, 24 * z, 1]), o: R([tx, yo, a, 48 * z, 24 * z, 1]), p: R([tx, yp + 2 * z, a, 21 * z, 21 * z, 1]), c: R([tx, yd, a, 38 * z, 17 * z, 1]), s: R([5, 5, 42 * z, 19 * z, 18 * z, 1]) } }; }
    const D = window.KOArt2.k, z = H >= 320 && W >= 520 ? 2 : 1, dh = 22 * z, yd = H - 5 - dh, yk = yd - 3 - D.h * z, x0 = Math.floor((W - D.w * z) / 2);
    return { W, H, no: R([Math.max(0, x0 + (D.x - 7 * D.m) * z), yk + D.b[0] * z, (67 + 14) * D.m * z, (D.b[1] - D.b[0]) * z]), art: R([x0, yk, D.w * z, D.h * z]), d: { n: R([6, 4, W - 12, yk - 6 - 26 * z, 27 * z, 1]), o: R([6, yk - 2 - 26 * z, W - 12, 26 * z, 22 * z, 1]), p: R([W / 2 - 104 * z, yd, 84 * z, 21 * z, 21 * z, 1]), c: R([W / 2 - 14 * z, yd, 116 * z, 20 * z, 19 * z, 1]), s: R([W - 6 - 42 * z, yd + 1, 42 * z, 19 * z, 18 * z, 1]) } };
  }
  function design(b) { // «تصميم اللصاقة»: الشاشة بـ lbledit.js (بتتحمّل بس هون)
    T = null; S = null; G = null; document.title = "تصميم اللصاقة"; shell('<div class="loading">جاري التحميل…</div>'); const me = root, load = () => (window.KOLblEd ? Promise.resolve() : new Promise((ok, no) => { const e = document.createElement("script"); e.src = "/assets/lbledit.js?v=912"; e.onload = ok; e.onerror = () => no(new Error("النت ضعيف أو مقطوع، جرّب كمان مرة")); document.head.appendChild(e); }));
    if (H.inf) H.inf = { pg: "d" };
    Promise.race([Promise.all([api("lbl"), load(), art()]), nap(25000).then(() => { artP = 0; throw new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"); })]).then(([j]) => { if (H.mark) { H.mark("prod"); H.mark("fresh"); } if (!me.isConnected) return; if (!window.KOArt || !window.KOArt2) throw new Error("النت ضعيف أو مقطوع، جرّب كمان مرة"); lbSet(j.lb); KOLblEd({ H, api, esc, shell, b, SZ, stOk, dim, sheet, tw, mark: syMark, fit, lyH, lyDef, lyT, TX, TESTC, FNT, newOp, ajH, ajGo, cfg, lbSet, root: () => root }); }).catch((e) => { if (me.isConnected || (live() && $("[data-kcv]"))) fail(e, () => design(b)); }); // (وكمان إذا الشاشة نفسها وقفت بنص الرسم: رسالة واضحة بدل صفحة ناقصة)
  }
  // لصاقة وحدة، بنقاط الطابعة (8 بالمليمتر). طول الباركود ثابت لكل المنتجات: الاسم الطويل بيصغر خطو، والباركود ما بينقص (صاحب المتجر: «باركود التجربة أكبر من الأساسي، شو السبب؟»)
  function lab(l, c, w, h) {
    const A = window.KOArt, A2 = window.KOArt2, s0 = stOk(c.sz) ? c.st || 0 : 0, D = s0 > 3 && A2 && /^\d{8}$/.test(l.e || "") ? { 4: A2.d, 5: A2.f, 6: A2.k, 7: A2.w }[s0] : 0, st = D ? s0 : s0 > 3 ? 0 : A ? s0 : 0, /* (بلا الرسمة أو بلا الرقم القصير: الشكل العادي) */ W = Math.round(w * 8), H = Math.floor(h * 8 + 1e-6), sm = H < 190, mm = (n) => (n / 8).toFixed(3) + "mm";
    const t0 = (t) => String(t || "").replace(/\s+/g, " ").trim().replace(/(\d) ([A-Za-z]{1,3})(?![A-Za-z])/g, "$1\u00a0$2"), name = t0(l.name).replace(/ [-–] (?=[A-Za-z][^\u0600-\u06FF]*$)/, " ").replace("#", ""), opt = t0(l.opt), pr = c.pr && l.p != null ? `<b dir="ltr">${(Math.round(l.p * 100) / 100).toFixed(2)}</b>` : "";
    const box = (x, y, a, b, f, t, k) => (t && b > 0 ? `<div class="b${k ? " " + k : ""}" style="left:${mm(x)};top:${mm(y)};width:${mm(a)};height:${mm(b)};font-size:${mm(f)}"><span>${t}</span></div>` : ""), txt = (t, x, y, a, b, mx, mn) => box(x, y, a, b, t ? fit(t, a, b, mx, mn) : 0, bd(t));
    // (v905، صاحب المتجر 1/1/2027) السعر رقم بلا رمز ولا تحويل، والعلامة = البضاعة جوّا سوريا (mark): SYP بلا سعر، وSYR مع السعر
    const syr = (x, y, a, f) => box(x, y, a, f * 1.2, Math.min(f, a / tw(syMark(pr, c.mk))), `<b dir="auto">${esc(syMark(pr, c.mk))}</b>`);
    const e = ean(l.code), svg = (r) => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" shape-rendering="crispEdges" style="width:${mm(W)};height:${mm(H)}">${r}</svg>`;
    const Y = (c.ly || {})[c.sz + "|" + st], own = () => { const X = (TX[st] || {})[Y.t], t = { name, opt, pr, mk: c.mk, code: D ? l.e : l.code }; return X ? lyS(Y, { ...t, name: t0(l.name).replace("#", "") }, box, X) : lyH(Y, t, box); }; // (v906) ترتيبو هوي من «تصميم اللصاقة» (lbledit.js): الرسمة والباركود ما بيتغيّرو أبداً
    if (st === 1 || st === 2) { // التنين نفسو: خطوط الباركود جوّا رسمتو، وبالنص شريط كل خطوطو كاملة (هوي يلي بينقرا)
      const z = H >= 295 && W >= 420 ? 1.5 : 1, gw = A.w * z, gy = Math.floor((H - A.h * z) / 2), gx = 14 * z, tx = gx + gw + 17 * z, a = W - tx - 5, /* بياض 7 خطوط قبل الباركود و8 بعدو: بلاه القارئ ما بيعرف وين بيبلّش */ [y0, y1] = A.b; let d = "";
      for (let i = 0; i < 95; i++) if (e[i] === "1") for (let x = 2 * i; x < 2 * i + 2; x++) { const f = st === 2 && x >= A.x ? 1 : 0, R = f ? [] : A.c[x]; d += `M${x} ${y0 - f}h1V${y1 + f}h-1z`; for (let k = 0; k < R.length; k += 2) d += `M${x} ${R[k]}h1V${R[k + 1]}h-1z`; }
      if (Y && st === 1) return svg(`<path transform="translate(${gx} ${gy}) scale(${z})" d="${A.a + d}"/>`) + own();
      const dh = 19 * z, yd = H - 6 - 2 * dh, ph = pr ? 26 * z : 0, oh = opt ? (opt.length > 12 ? 58 : 48) * z : 0, yo = yd - 3 - ph - oh;
      return svg(`<path transform="translate(${gx} ${gy}) scale(${z})" d="${(st === 2 ? A.f : A.a) + d}"/>`) + syr(5, 5, 44 * z, 18 * z) + txt(name, tx, 5, a, yo - 8, 24 * z, 11) + txt(opt, tx, yo, a, oh, 28 * z, 11) + box(tx, yo + oh, a, ph, pr ? Math.min(23 * z, a / tw(pr.replace(/<[^>]+>/g, ""))) : 0, pr) + box(tx, yd, a, 2 * dh, 17 * z, `<span dir="ltr">${l.code.slice(0, 7)}<br>${l.code.slice(7)}</span>`, "d");
    }
    if (D) { // (v899، صاحب المتجر: «لازم الباركود كلو يبين على شكل الدراغون») الرسمة كلها خطوط، والشريط الكامل (هوي يلي بينقرا) على قدها من طرف لطرف. برّا الباركود: نفس الخطوط معكوسة، زينة
      const ko = st === 6, z = H >= (ko ? 320 : 330) && W >= (ko ? 520 : 460) ? 2 : 1, b = ean8(l.e), n = 67 * D.m, [y0, y1] = D.b; let d = "";
      for (let x = 0; x < D.w; x++) { const i = x - D.x, R = D.c[x]; if (b[i < 0 ? Math.floor((-1 - i) / D.m) : i >= n ? 66 - Math.floor((i - n) / D.m) : Math.floor(i / D.m)] !== "1") continue; if (i >= 0 && i < n) d += `M${x} ${y0}h1V${y1}h-1z`; for (let k = 0; k < R.length; k += 2) d += `M${x} ${R[k]}h1V${R[k + 1]}h-1z`; }
      const pic = (x, y) => svg(`<path transform="translate(${x} ${y}) scale(${z})" d="${D.a + d}"/>`), dg = `<span dir="ltr">${l.e}</span>`;
      if (ko) { const dh = 22 * z, yd = H - 5 - dh, yk = yd - 3 - D.h * z, oh = opt ? 26 * z : 0; if (Y) return pic(Math.floor((W - D.w * z) / 2), yk) + own(); return txt(name, 6, 4, W - 12, yk - 6 - oh, 27 * z, 12) + txt(opt, 6, yk - 2 - oh, W - 12, oh, 24 * z, 12) + pic(Math.floor((W - D.w * z) / 2), yk) + syr(W - 6 - 44 * z, yd, 44 * z, 18 * z) + box(0, yd, W, dh, 19 * z, dg + (pr ? "&nbsp;&nbsp; " + pr : ""), "d"); }
      const gx = D.q[0] * z, tx = gx + (D.w + D.q[1]) * z, a = W - tx - 5, dh = 24 * z, yd = H - 8 - dh, ph = pr ? 32 * z : 0, oh = opt ? (opt.length > 14 ? 60 : 44) * z : 0, yo = yd - 2 - ph - oh;
      return pic(gx, Math.floor((H - D.h * z) / 2)) + txt(name, tx, 8, a, yo - 12, 27 * z, 12) + txt(opt, tx, yo, a, oh, 34 * z, 12) + box(tx, yo + oh, a, ph, 27 * z, pr) + box(tx, yd, a, dh, 19 * z, dg, "d");
    }
    const sd = st === 3, m = W >= (sd ? 440 : 380) ? 3 : 2, bw = 95 * m, dh = sm ? 18 : H < 225 ? 22 : 26, pad = sm ? 3 : 6, yd = H - pad - dh, bh = sm ? 62 : Math.round(H * 0.42), yb = yd - 3 - bh, bx = sd ? W - 14 - bw : Math.floor((W - bw) / 2), oh = opt ? (sm ? 20 : 27) : 0, lx = Math.max(8, Math.round((bx - 11 * m - 88) / 2)); let d = "";
    for (let i = 0; i < 95; ) { let n = 1; if (e[i] === "1") { while (e[i + n] === "1") n++; d += `M${bx + i * m} ${yb}h${n * m}v${bh}h-${n * m}z`; } i += n; }
    if (sd) d += `"/><path transform="translate(${lx + 4} ${yb + Math.round((bh - 84) / 2)})" d="${A.s}${pr ? "" : `"/><path transform="translate(${lx} ${yd + Math.round((dh - 13) / 2)})" d="${A.k}`}`;
    const dg = `<span dir="ltr">${l.code}</span>`;
    return txt(name, 6, pad, W - 12, yb - 3 - pad - oh, sm ? 20 : 28, sm ? 13 : 14) + txt(opt, 6, yb - 3 - oh, W - 12, oh, sm ? 19 : 24, 11) + svg(`<path d="${d}"/>`) + (sm || sd ? "" : syr(bx + bw + 7 * m, yb, W - bx - bw - 7 * m - 4, 18)) + (sd ? box(lx, yd - 4, 88, dh + 4, 24, pr) + box(bx, yd, bw, dh, dh - 2, dg, "d") : box(0, yd, W, dh, dh - 2, dg + (pr ? "&nbsp; " + pr : ""), "d"));
  }
  // (v906) .b: نص ميلي زيادة حوالين المربع، لأن همزة «أسود» كانت عم تنقص من فوق. .t1 = سطر أرقام. .b b: بلاها «b» جوّا خط عريض بتصير 900، وويندوز بيقلبها Arial Black (أعرض من يلي محسوب بـ tw)
  function sheet(P, pv, tab, cf) { // pv = معاينة: لصاقة وحدة بلا شريط. tab = صفحة بنفس التبويب: بتطبع لحالها، وفيها زر رجوع
    const c = cf || cfg(), a4 = pv ? null : { a24: [3, 8], a40: [4, 10] }[c.sz], [w, h] = dim(c.sz);
    const all = []; for (const l of P) { const t = `<div class="l">${lab(l, c, w, h)}</div>`; for (let i = 0; i < l.n; i++) all.push(t); }
    let body = all.join(""); if (a4) { const per = a4[0] * a4[1]; body = ""; for (let i = 0; i < all.length; i += per) body += `<div class="pg">${all.slice(i, i + per).join("")}</div>`; }
    return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>لصاقات KO SPORT</title><style>@page{size:${a4 ? "210mm 297mm" : w + "mm " + h + "mm"};margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font-family:${FNT};color:#000;background:#fff}.l{position:relative;width:${w}mm;height:${h}mm;overflow:hidden;${a4 ? "" : "break-after:page;"}}.l:last-child{break-after:auto}.l>*{position:absolute}svg{left:0;top:0;display:block;fill:#000}.b{display:flex;align-items:center;align-items:safe center;justify-content:center;text-align:center;overflow:hidden;overflow:clip;overflow-clip-margin:.5mm;font-weight:700;line-height:1.17}.n{white-space:nowrap}.d{font-weight:400;line-height:1.1;letter-spacing:.2mm;white-space:nowrap}.d b{letter-spacing:0;font-size:1.15em}.t1{line-height:.8}.b.ar{justify-content:flex-start;text-align:start}.b.al{justify-content:flex-end;text-align:end}.bl{text-wrap:balance}.ln{background:#000;height:.25mm!important}.x8{contain:size}.x8>span{position:absolute;top:50%;left:50%;display:flex;align-items:baseline;white-space:nowrap;transform:translate(-50%,-50%) scale(.125)}.x8.ar>span{left:auto;right:0;transform-origin:100% 50%;transform:translateY(-50%) scale(.125)}.x8.al>span{left:0;transform-origin:0 50%;transform:translateY(-50%) scale(.125)}.pl{font-style:normal;background:#000;color:#fff;border-radius:.28em;padding:.2em .45em;line-height:1}.pl.ot{background:#fff;color:#000;box-shadow:inset 0 0 0 1.4mm #000}.pr>span{direction:ltr;gap:.3em}.pr small{font-weight:700}.pb{background:#000;color:#fff;border-radius:.8mm}.l{-webkit-print-color-adjust:exact;print-color-adjust:exact}.b b{font-weight:700}.pg{width:210mm;height:297mm;display:grid;grid-template-columns:repeat(${a4 ? a4[0] : 1},${w}mm);grid-auto-rows:${h}mm;align-content:start;justify-content:center;break-after:page;overflow:hidden}.pg:last-child{break-after:auto}.bar{position:sticky;top:0;z-index:2;background:#111;color:#fff;padding:12px;font-size:15px;line-height:1.6}.bar button{font:700 16px Arial;padding:12px 22px;border:0;border-radius:10px;background:#f5ba13;color:#111;margin-top:8px}${pv ? "html{overflow:hidden}" : "@media screen{.l{border:1px dashed #bbb}}"}@media print{.bar{display:none}}</style></head><body>${pv ? "" : `<div class="bar">بنافذة الطباعة: اختار طابعة اللصاقات، الهوامش «بلا»، والمقياس 100٪${a4 ? "، والورق A4" : `، وقياس الورق ${w}×${h} مم`}.<br><button onclick="print()">اطبع</button>${tab ? ` <button style="background:#444;color:#fff" onclick="history.length>1?history.back():location.replace('/ar/branch')">رجوع</button>` : ""}</div>`}${body}${tab ? `<script>setTimeout(function(){print()},500)<\/script>` : ""}</body></html>`;
  }
  // (v901) صورة اللصاقة بنقاط الطابعة (بت لكل نقطة، 1 = أسود) لـ«الباب»: نفس رسمة sheet بالزبط، ومرسومة على قد مساحة الطباعة W×H
  function pic(l, c, W, H) {
    const [w, h] = dim(c.sz), k = 96 / 25.4, t = sheet([{ ...l, n: 1 }], 1, 0, c), css = t.slice(t.indexOf("<style>") + 7, t.indexOf("</style>")), d = new DOMParser().parseFromString(t, "text/html").querySelector(".l"); d.setAttribute("dir", "rtl"); d.setAttribute("lang", "ar"); d.style.fontFamily = FNT;
    const x = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w * k} ${h * k}"><foreignObject x="0" y="0" width="${w * k}" height="${h * k}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</style>${new XMLSerializer().serializeToString(d)}</div></foreignObject></svg>`;
    return new Promise((ok, no) => { const im = new Image(); im.onerror = no; im.onload = () => { try { // (onload مو decode: نافذة مصغّرة ما بترسم، وdecode بيضل ناطر)
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
      const p = g.getImageData(0, 0, W, H).data, row = (W + 7) >> 3, o = new Uint8Array(row * H); let n = 0; for (let y = 0, i = 0; y < H; y++) for (let a = 0; a < W; a++, i += 4) if (p[i] + p[i + 1] + p[i + 2] < 384) { o[y * row + (a >> 3)] |= 128 >> (a & 7); n++; } n > W * H * 0.02 ? ok(o) : no(new Error("فاضية")); } catch (e) { no(e); } }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x); });
  }
  const pack = (L, W, H) => { const u = (n) => [n & 255, (n >> 8) & 255], P = [new Uint8Array(u(L.length))]; for (const [n, b] of L) P.push(new Uint8Array([...u(n), ...u(W), ...u(H)]), b); return new Blob(P); };
  // الطباعة: جوّا التطبيق ← المتصفح. موبايل ← labels.html بنفس التبويب (النوافذ الجديدة مو مضمونة بتبويب التطبيق ولا بالآيفون). كمبيوتر ← نافذة لحالها. ask = الدفعات يلي منسأل عنها بعد الرجوع
  function print(P, ask) {
    if (H.IN_APP) { H.web("/branch/" + G.b + "/tags"); return false; }
    if (matchMedia("(pointer:coarse)").matches) try { sessionStorage.setItem("ko_lbl", sheet(P, 0, 1)); if (ask) sessionStorage.setItem("ko_brask", JSON.stringify({ ask, at: Date.now() })); setTimeout(() => { location.href = "/labels.html"; }, 30); return true; } catch (e) {} // (ما وسعت الذاكرة؟ نافذة)
    const w = window.open("", "_blank"); if (!w) { H.toast("المتصفح منع نافذة الطباعة. اسمحلها، أو افتح الموقع من كروم."); return false; } w.document.open(); w.document.write(sheet(P)); w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 350); return true;
  }

  // ---------- الطباعة من الهاتف عالكمبيوتر (v837، صاحب المتجر: «بدي كلشي من الهاتف») ----------
  // الهاتف: jobNew بيبعت، وjobTick بيستنى لحتى صفحة الطباعة (station) تاخد الطلب. نفس الطلب (op) بينعاد إذا النت ضعيف، فما بينطبع مرتين
  const TOUCH = () => matchMedia("(pointer:coarse)").matches, J_OLD = 29 * 60e3, VER = () => +window.__koC || 0; // (v912) رقم هالصفحة من محتواها (build.mjs، مكتوب بـ cash.html)
  const jobGet = () => { const j = ls.get("ko_brjob", null); return j && j.op ? j : null; }, jobSet = (j) => { ls.set("ko_brjob", j); };
  function jobNew(P, ids) { const c = cfg(); jobSet({ op: newOp(), ts: Date.now() + (G.off || 0), at: Date.now(), ids, n: P.reduce((a, l) => a + l.n, 0), lb: c, rows: P.map((l) => ({ k: l.k, c: l.code, ...(l.e ? { e: l.e } : {}), n: l.name, o: l.opt, p: l.p, q: l.n })), st: "s" }); jobTick(G); }
  const jobBox = (j) => { const late = Date.now() - j.at > 90e3; return `<div class="brx-box" data-job><b>${j.st === "s" ? "عم نبعت للكمبيوتر…" : late ? "الكمبيوتر ما رد لسا" : `انبعت للكمبيوتر: ${lbl(j.n)}`}</b><small style="display:block;margin-top:4px">${late ? "تأكد إنو شغّال وعليه نت، وصفحة الطباعة مفتوحة. أول ما تنفتح بينطبعو لحالهن (لحد نص ساعة من الإرسال)." : "ناطرين الطابعة…"}</small><button type="button" class="brx-lk" data-jx>الغي الطباعة</button></div>`; };
  function jobShow() { if (G && !G.F && G.tab === "pr" && (document.activeElement || {}).tagName !== "INPUT") tagBody(); }
  async function jobStop(x) { const j = jobGet(); if (!j) return tagBody(); x.disabled = true; try { const r = await api("job", { op: j.op, cancel: 1 }); if (r.st === "d") return jobDone(j); jobSet(null); H.toast("انلغت الطباعة"); tagBody(); } catch (e) { x.disabled = false; H.toast(esc(e.message)); } }
  function jobDone(j) { jobSet(null); const ids = j.ids.filter((i) => G.pq.some((t) => t.id === i)); H.toast("وصلت للكمبيوتر، عم تنطبع ✓"); if (ids.length) G.ask = ids; if (!G.F && G.tab === "pr") { tagBody(); window.scrollTo(0, 0); } }
  let jT = 0;
  async function jobTick(me) {
    clearTimeout(jT); const j = jobGet(); if (!j || G !== me || !live()) return; const late = Date.now() - j.at > 90e3; let next = 900, err = null; const t0 = Date.now();
    try {
      if (j.st === "s") { await api("job", { op: j.op, ts: j.ts, rows: j.rows, lb: j.lb }); next = 50; if (G !== me || (jobGet() || {}).op !== j.op) return; jobSet({ ...j, st: "w", rows: 0 }); jobShow(); }
      else if (!document.hidden) { const r = await api(`job?op=${j.op}&w=12000&q=${j.q || 0}`, null, 20000); if (Date.now() - t0 > 3000) next = 50; if (r.q && (jobGet() || {}).op === j.op) jobSet({ ...jobGet(), q: r.q }); if (G !== me || !live() || (jobGet() || {}).op !== j.op) return; if (r.st === "d") return jobDone(j); if (r.st === "x") { jobSet(null); return jobShow(); } if (Date.now() - j.at > J_OLD) { jobSet(null); H.toast("ما انطبعو: الكمبيوتر ما رد. اللصاقات لسا بالقائمة."); return jobShow(); } }
    } catch (e) { err = e; next = 5000; if (!e.net && G === me) { jobSet(null); H.toast("ما انبعتت الطباعة: " + esc(e.message)); return jobShow(); } }
    if (G !== me) return; if (late !== !!j.l) { const k = jobGet(); if (k) { jobSet({ ...k, l: late ? 1 : 0 }); jobShow(); } }
    jT = setTimeout(jobTick, next, me);
  }
  // الكمبيوتر: صفحة بتضل مفتوحة وماسكة خط مع السيرفر (jobs?w=، v900): بيجاوب أول ما يجي طلب، وبتطبعو بلحظتها. كروم لازم ينفتح بـ --kiosk-printing لحتى ما يسأل كل مرة
  // (v892) التركيب: ملف واحد من حسابو (setup.js). بيفتح هالصفحة مع تذكرة (?st=)، وبتنبدل بمفتاح (ko_stk) بيسحب اللصاقات بس: الكمبيوتر ما بيكون فايت على حساب حدا. وكمبيوتر واحد بس بيطبع (pst بالسيرفر)
  const KIOSK = () => `cmd /c start "" ${/Edg\//.test(navigator.userAgent) ? "msedge" : "chrome"} --kiosk-printing --disable-background-timer-throttling --user-data-dir="%LOCALAPPDATA%\\KOPrint" --app=https://ko-sport.online/ar/branch/${T_B}/print`;
  let T_B = "m";
  async function station(b) {
    T = S = G = null; T_B = b; document.title = "صفحة الطباعة"; let own = !!H.own && !ls.get("ko_stk", ""), test = 0; const Q = new URLSearchParams(location.search), tk = Q.get("st"); if (tk) ls.set("ko_dr", +Q.get("d") ? 1 : 0); const id = newOp(); let sid = ls.get("ko_stid", ""); if (!sid) ls.set("ko_stid", (sid = newOp().slice(0, 14)));
    if (tk) { // فتحها ملف التركيب
      history.replaceState(history.state, "", location.pathname); shell('<div class="loading">عم نجهّز الطباعة…</div>'); const me = root;
      for (let i = 0; ; i++) { try { const j = await api("st-take", { t: tk, n: Q.get("n") || "" }); ls.set("ko_stk", j.key); own = false; test = 1; break; } catch (e) { if (!me.isConnected) return; if (e.net && i < 40) { await nap(3000); continue; } if (!ls.get("ko_stk", "") && !H.own) return fail(e, () => location.reload()); H.toast(esc(e.message)); break; } }
      if (!me.isConnected) return;
    }
    if (TOUCH() && !/Windows NT/.test(navigator.userAgent)) return shell(`<div class="empty"><b>هالصفحة للكمبيوتر الموصولة عليه الطابعة</b>من الموبايل ما بدها شي: احفظ أي منتج وبتنطبع لصاقاتو.<br><a class="btn btn-dark" href="#/branch/${b}/tags" style="margin-top:14px">باركودات ولصاقات</a></div>`);
    const born = Date.now(); let ask = 0, end = 0, wl = null, off = 0; const log = [];
    const OL = (L) => `<ol style="margin:0;padding-inline-start:20px;line-height:1.9">${L.map((t) => `<li>${t}</li>`).join("")}</ol>`;
    shell(`<div data-stn>${own ? `<div class="crumbs"><a href="#/branch/${b}/tags">باركودات ولصاقات</a></div>` : ""}<h1 class="page-title" style="margin-bottom:10px">صفحة الطباعة</h1><div class="brx-box" data-ss><b data-st>عم نوصل…</b><small data-sd style="display:block;margin-top:4px"></small><button type="button" class="btn btn-dark" data-son style="margin-top:12px" hidden>اطبع من هون</button></div><div data-dr></div><button type="button" class="btn btn-ghost brx-wide" data-stest style="margin-bottom:12px">اطبع لصاقة تجربة</button><div class="brx-box" data-sl hidden></div>
      ${own ? `<div class="brx-box"><h2>خلّي كلشي لحالو</h2><p class="brx-note">ملف واحد بيظبط قياس الطابعة، وبيخلّي اللصاقة تطلع بنص ثانية، وهالصفحة تفتح لحالها كل ما يشتغل الكمبيوتر. على هالكمبيوتر أو على أي واحد تاني.</p><div data-setup></div></div>
      <div class="brx-box"><h2>أو بإيدك</h2>${OL([`خلّي طابعة اللصاقات هي الطابعة الأساسية بالويندوز، وقياس ورقها <span data-ssz>${dim(cfg().sz).join("×")}</span> مم.`, "اكبس «انسخ الأمر».", "عسطح المكتب: كبسة يمين، «جديد»، «اختصار». الصق الأمر، اكبس «التالي»، وسمّيه «طباعة اللصاقات».", "افتح الاختصار وسجّل دخول بحسابك مرة وحدة. بعدها سكّرو وافتحو من جديد."])}<button type="button" class="btn btn-ghost brx-wide" data-scp style="margin-top:12px">انسخ الأمر</button><code data-cmd dir="ltr" style="display:block;margin-top:10px;font-size:12px;overflow-wrap:anywhere;user-select:all;text-align:left"></code></div>` : ""}</div>`);
    const me = root, on = () => me.isConnected && root === me && !end, say2 = (t, d, bad, bt) => { $("[data-st]", me).textContent = t; $("[data-sd]", me).textContent = d; $("[data-ss]", me).classList.toggle("brx-ok", !bad); $("[data-son]", me).hidden = !bt; };
    if (own) { $("[data-cmd]", me).textContent = KIOSK(); setupGo($("[data-setup]", me), b); } api("lbl").then((j) => { lbSet(j.lb); frame(); if (cfg().st) art(); const z = $("[data-ssz]", me); if (z) z.textContent = dim(cfg().sz).join("×"); }, () => {});
    const ready = () => say2("جاهز للطباعة", ask ? "المتصفح عم يسأل قبل كل طباعة. لحتى يطبع لحالو، افتح الصفحة من أيقونة «طباعة اللصاقات» يلي عسطح المكتب." : "اترك هالصفحة مفتوحة والكمبيوتر صاحي. أي منتج بتحفظو من الهاتف، لصاقاتو بتطلع لحالها.");
    // (v900) إطار واحد جاهز من قبل: الأسطر بتنحط فيه وبتنطبع بلحظتها (كان ينعمل إطار جديد لكل طباعة وينطر ربع ثانية). srcdoc لازم: about:blank بيرسم اللصاقة بمقاسات غلط
    let W = null; const frame = () => { if (W && W.f.isConnected) return W; const f = document.createElement("iframe"); f.title = "طباعة"; f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;left:-9999px;top:0;width:300mm;height:300mm;border:0"; const ld = new Promise((r) => (f.onload = r)); f.srcdoc = "<!doctype html><title>لصاقات KO SPORT</title>"; document.body.appendChild(f); return (W = { f, ld }); };
    // الطابور: كروم بيضيّع الطباعة إذا يلي قبلها لسا ما خلصت، وما بيقول (انفحص على ويندوز حقيقي 31/12/2026). فبعد كل طباعة منستنى على قدّها (busy)، ويلي بيوصل بهالوقت بيطلع سوا بالطباعة يلي بعدها.
    // ko_brpq = يلي وصل ولسا ما انطبع: إذا انسكّرت النافذة بهاللحظة، بينطبع أول ما تنفتح. كمية كبيرة: أول 40 بتبلّش تطلع دغري، والباقي بعدها
    let busy = Math.min(+ls.get("ko_brbz", 0) || 0, Date.now() + 60e3), going = 0, cap = 40, now = []; const LINE = [], sum = (R) => R.reduce((a, r) => a + r.q, 0), same = (x, f) => x.sz === f.sz && x.pr === f.pr && x.st === f.st && JSON.stringify(x.ly || 0) === JSON.stringify(f.ly || 0) && (x.mk || "") === (f.mk || "");
    const keep = () => { if (!end) ls.set("ko_brpq", [...now, ...LINE].filter((x) => x.op).slice(0, 60)); }, idle = () => !LINE.length && !going && Date.now() > busy;
    const left = () => { for (const x of ls.get("ko_brpq", []) || []) if (x && x.op && Array.isArray(x.rows) && x.rows.length && Date.now() - x.at < 7 * 864e5) put(x); };
    function put(x) { LINE.push({ nm: x.rows[0].n, all: sum(x.rows), kn: x.rows.length, ...x }); if (x.op) keep(); return pump(); }
    async function pump() {
      if (going) return; going = 1; await null; try { while (LINE.length && !end) {
        const f = LINE[0], dr = fits(f.sz), z = dr ? 0 : busy - Date.now(); if (z > 0) { await nap(z); continue; }
        if (DR && !dr && !/^a/.test(f.sz)) drGo(); // (قياس الطابعة كان غير شكل: منسألها من جديد، بالخلفية)
        const R = [], D = []; let all = 0; for (const x of LINE) { if (!same(x, f)) break; all += sum(x.rows); } let room = !dr && all > cap * 2 ? cap : 1e6;
        while (room > 0 && LINE.length && same(LINE[0], f)) { const x = LINE[0], r = x.rows[0], q = Math.min(r.q, room); R.push({ ...r, q }); now.push({ ...x, rows: [{ ...r, q }] }); room -= q; if (q < r.q) x.rows = [{ ...r, q: r.q - q }, ...x.rows.slice(1)]; else if (x.rows.length > 1) x.rows = x.rows.slice(1); else D.push(LINE.shift()); }
        try { if (!dr || !(await door(R, f).catch(() => 0))) { const y = busy - Date.now(); if (y > 0) await nap(y); await put1(R, f.sz, f.pr, f.st, f.ly, f.mk); } } catch (e) {} now = []; cap = LINE.length ? 200 : 40; keep(); for (const x of D) { if (x.op) log.unshift([Date.now(), x.all, x.nm, x.kn]); if (x.end) x.end(); } logs();
      } } finally { going = 0; }
    }
    // (v901) «الباب» (DOOR بـ print-setup.txt): برنامج صغير على هالكمبيوتر، منعطيه صورة اللصاقة وبيسلّمها للطابعة بأقل من عشر ثانية. كروم لحالو بياخد من نص لثانية ونص.
    // المتصفح بيسأل عنو مرة وحدة (Allow). مو مركّب، ما رد، أو قياس الطابعة غير قياس اللصاقة: الطباعة من كروم متل قبل
    let DR = null, drs = "", drk = "", drT = 0, seq = 0, late = 0; const PIC = new Map(), drOn = () => !!ls.get("ko_dr", 0), fits = (sz) => { if (!DR || /^a/.test(sz)) return false; const [w, h] = dim(sz); return Math.abs((DR.w / DR.x) * 25.4 - w) < 1.3 && Math.abs((DR.h / DR.y) * 25.4 - h) < 1.3; };
    async function knock(p, body, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch("http://127.0.0.1:47113" + p, { method: body ? "POST" : "GET", body, cache: "no-store", signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } }
    const perm = async () => { for (const name of ["loopback-network", "local-network-access"]) try { return (await navigator.permissions.query({ name })).state; } catch (e) {} return "granted"; }; // (متصفح أقدم: ما بيسأل)
    async function drGo() {
      clearTimeout(drT); if (!on()) return; if (!drOn()) return drUi(); const was = !!DR + drs; drs = await perm(); drUi();
      if (drs !== "denied") { try { const j = await knock("/i", null, drs === "prompt" ? 9e5 : 6000); DR = j.ok && j.w > 0 && j.x > 0 ? j : null; drs = "granted"; } catch (e) { DR = null; drs = await perm(); } } if (!on()) return; drUi(); if (was !== !!DR + drs) wakeUp(); if (DR && late) { late = 0; one(); } clearTimeout(drT); drT = setTimeout(drGo, DR ? 240e3 : drs === "prompt" ? 900e3 : 20e3);
    }
    async function door(R, f) { // (طابعة 203: الصورة دايماً 8 نقاط بالمم بالزبط، متل ما هي مرسومة، ولو قال التعريف 199 بدل 200: وإلا خطوط الباركود بتطلع مو متساوية)
      if (f.st && !(window.KOArt && window.KOArt2)) await Promise.race([art(), nap(6000)]); const key = id + "." + ++seq, c = { sz: f.sz, pr: f.pr, st: f.st, ly: f.ly, mk: f.mk };
      for (let i = 0; i < 2; i++) {
        const [a, b1] = dim(f.sz), [w, h] = DR.x > 190 && DR.x < 215 ? [Math.round(a * 8), Math.floor(b1 * 8 + 1e-6)] : [DR.w, DR.h], L = []; for (const r of R) { const l = toL(r), k = JSON.stringify([l.name, l.opt, l.code, l.e, f.pr ? l.p : 0, f.st, f.sz, w, h, f.ly || 0, f.mk || ""]); let b = PIC.get(k); if (!b) { b = await pic(l, c, w, h); if (PIC.size > 400) PIC.clear(); PIC.set(k, b); } L.push([r.q, b]); }
        let j; try { j = await knock("/p?" + key, pack(L, w, h), 15000); } catch (e) { continue; } // ما رد؟ نفس الرقم مرة تانية: إذا كان انطبع بيقول «تمام» وما بيعيد
        if (j.ok) return 1; if (i || !/^size/.test(j.er || "")) break; const n = await knock("/i", null, 6000).catch(() => 0); if (n && n.w > 0) DR = n; if (!n || !fits(f.sz)) return 0; // (تغيّر قياس الطابعة)
      }
      DR = null; clearTimeout(drT); drT = setTimeout(drGo, 5000); return 0;
    }
    function drUi() {
      const x = $("[data-dr]", me), bx = (t, d, b) => `<div class="brx-box" style="border:2px solid var(--green)"><b>${t}</b><small style="display:block;margin-top:4px;line-height:1.7">${d}</small>${b || ""}</div>`, k = [drOn(), !!DR, drs].join(); if (!x || k === drk) return; drk = k; // (نفس الحالة: ما منعيد الرسم، ممكن يكون عم ينزّل الملف)
      if (drOn()) { x.innerHTML = DR ? `<p class="brx-note" style="margin:0 0 12px">الطباعة السريعة شغّالة ✓</p>` : drs === "prompt" ? bx("بقي كبسة وحدة", "فوق بهالنافذة طلع سؤال (Access other apps and services on this device). اكبس <b>Allow</b> («السماح»)، وبتصير اللصاقة تطلع بأقل من نص ثانية.", '<button type="button" class="btn btn-ghost" data-drq style="margin-top:12px">ما طلع السؤال؟ اسأل من جديد</button>') : drs === "denied" ? bx("الطباعة السريعة موقّفة", "انكبس Block («حظر») عالسؤال، فاللصاقات عم تطلع أبطأ شوي. لترجّعها: افتح ملف الطابعة من جديد، واكبس <b>Allow</b> («السماح»).", '<div data-setup2 style="margin-top:12px"></div>') : drs ? bx("الطباعة السريعة ما عم ترد", "اللصاقات عم تطلع من المتصفح، أبطأ شوي. أعد تشغيل الكمبيوتر، وإذا ضلّت افتح ملف الطابعة من جديد.", '<div data-setup2 style="margin-top:12px"></div>') : ""; }
      else x.innerHTML = /Windows NT/.test(navigator.userAgent) && !own ? bx("خلّي اللصاقة تطلع بنص ثانية", "ملف واحد بتفتحو مرة وحدة على هالكمبيوتر. بلاه الطباعة ماشية، بس أبطأ شوي.", '<div data-setup2 style="margin-top:12px"></div>') : "";
      const s = $("[data-setup2]", me); if (s) own ? setupGo(s, b) : (s.innerHTML = '<button type="button" class="btn btn-red" style="width:100%" data-file>جهّزها هلق</button>');
    }
    async function put1(rows, sz, pr, st, ly, mk) {
      if (st && !(window.KOArt && window.KOArt2)) await Promise.race([art(), nap(6000)]);
      const P = rows.map(toL), w = frame(); await Promise.race([w.ld, nap(5000)]); const d = w.f.contentDocument, v = w.f.contentWindow, t = Date.now(), k = sum(rows); d.replaceChild(d.adoptNode(new DOMParser().parseFromString(sheet(P, 0, 0, { sz, pr, st, ly, mk }), "text/html").documentElement), d.documentElement);
      const fin = new Promise((r) => v.addEventListener("afterprint", r, { once: true })); v.focus(); v.print(); const ms = Date.now() - t; ask = ms > 2500 + k * 30 ? 1 : 0; if (ms < 60) await Promise.race([fin, nap(8000 + k * 30)]); // (رجع قبل ما يطبع: ممنوع نبدّل المحتوى قبل ما يخلص)
      busy = Date.now() + Math.min(4, Math.max(1, ms / (350 + k * 20))) * (1200 + k * 250); ls.set("ko_brbz", busy); // قديش بيلزم كروم ليسلّم الطابعة: أكتر من ضعف يلي طلع بالفحص، وأكتر إذا الكمبيوتر بطيء
    }
    const one = () => { const c = cfg(); return put({ rows: [{ k: "t", c: TESTC[0], e: TESTC[1], n: "لصاقة تجربة KO SPORT", o: "أسود / 12oz", p: 10, q: 1 }], sz: c.sz, pr: c.pr, st: c.st, ly: c.ly, mk: c.mk }); };
    // خبر «انطبع» للسيرفر: بالخلفية، والطباعة ما بتنطرو. ما وصل؟ بينعاد لحالو. AK = يلي وصل خبرو أو عالطريق: السيرفر ما عاد يبعتو
    const AK = new Set(); async function ack(j) { AK.add(j.op); for (let i = 0; i < 6; i++) { try { return (await api("jobs", { op: j.op, s: id, st: sid, ...(j.a0 ? { a0: j.a0 } : {}), ...(j.fa ? { fa: 1 } : {}) }, 9000)).ok; } catch (e) { if (!e.net) return 0; await nap(1000 * 2 ** i); } } AK.delete(j.op); return 0; }
    const logs = () => { const l = $("[data-sl]", me); l.hidden = !log.length; l.innerHTML = "<h2>آخر الطباعات</h2>" + log.slice(0, 8).map((x) => `<div class="brx-li"><div><b>${nmH(x[2])}</b><small>${lbl(x[1])}${x[3] > 1 ? ` · ${x[3]} أنواع` : ""} · ${tm(x[0])}</small></div></div>`).join("");}
    let kick = null, nx = 0; const next = (ms) => { clearTimeout(nx); nx = setTimeout(tick, ms); }, wakeUp = () => { if (kick) kick(); }; addEventListener("online", wakeUp); if (navigator.connection) navigator.connection.addEventListener("change", wakeUp); // النت انقطع ورجع (أو تبدّل الـ VPN): الخط القديم مات، منفتح غيرو فوراً
    let q = 0, u = 0, far = 0, bad = 0, qk = 1; async function tick() { // qk: أول سؤال (وبعد كل انقطاع) بلا ما يمسك الخط، لحتى تطلع «جاهز» فوراً
      if (!on()) { if (wl) wl.release().catch(() => {}); return; } let wait = 0;
      try {
        const t0 = Date.now(), fst = qk, r = await Promise.race([api(`jobs?w=${fst ? 0 : 20000}${sid ? "&st=" + sid : ""}&d=${DR ? 1 : drOn() ? (drs === "prompt" ? 2 : 3) : 0}&q=${q}&u=${u}${Date.now() - far < 600e3 ? "&h=1" : ""}&x=${[...AK].slice(-30).join(",")}`, null, 26000), new Promise((k) => (kick = k))]); kick = null; if (!on() || !r) { qk = 1; return next(r ? 0 : 200); } qk = 0; const { jobs, off: o, c: v } = r; bad = 0; off = !!o; if (!o) { q = r.q || q; u = r.u || u; if (r.h) far = Date.now(); } if (!r.hw || (!fst && Date.now() - t0 < 200)) wait = jobs.length ? 0 : 1200;
        if (v && VER() && v !== VER() && !jobs.length && !test && idle()) { let y = [0, 0, 0]; try { y = JSON.parse(sessionStorage.ko_up) || y; } catch (e) {} if (y[0] !== v) y = [v, 0, 0]; if (y[1] < 5 && Date.now() - y[2] > 9000) { try { sessionStorage.ko_up = JSON.stringify([v, y[1] + 1, Date.now()]); try { const n = await fetch("/ar/branch", { cache: "no-cache" }); if (n.ok && n.headers.get("x-ko-cash") && (await caches.has("ko-cash"))) await (await caches.open("ko-cash")).put("/cash.html", n); } catch (e) {} return location.reload(); } catch (e) {} } } // نزل إصدار جديد (أول مرة بتفتح النسخة المحفوظة، والتانية الجديدة)
        if (o) { say2("الطباعة هلق على كمبيوتر تاني", `اللصاقات عم تطلع من «${o}». الطابعة موصولة هون؟ اكبس الزر.`, 1, 1); return next(8000); }
        const dn = ls.get("ko_brjd", []), N = jobs.filter((j) => j.fr && !dn.includes(j.op)); for (const j of jobs) if (dn.includes(j.op)) ack(j); // جديد (من ثواني): بينطبع دغري والخبر بيروح سوا
        if (!N.length) for (const j of jobs) if (!dn.includes(j.op) && (await ack(j))) N.push(j); if (!on()) return tick(); // قديم (كان الكمبيوتر مسكّر): بيتأكد من السيرفر أول، ممكن انلغى
        if (N.length) {
          ls.set("ko_brjd", [...N.map((j) => j.op), ...dn].slice(0, 60)); for (const j of N) { const x = { op: j.op, at: Date.now(), rows: j.rows, sz: j.sz, pr: j.pr, st: j.st, ly: j.ly, mk: j.mk }; if (j.fr) { AK.add(j.op); if (fits(j.sz)) Promise.race([new Promise((r) => (x.end = r)), nap(1200)]).then(() => ack(j)); else ack(j); } put(x); }
        }
        if (test) { test = 0; (async () => { for (let i = 0; i < 120 && drOn() && !DR && drs !== "denied" && on(); i++) await nap(500); if (drOn() && !DR) late = 1; if (on()) await one(); })(); } // (Allow تأخر أكتر من دقيقة: التجربة من كروم، ولما ينكبس بتطلع وحدة تانية)
        ready(); if (!jobs.length && idle() && Date.now() - born > 6 * 3600e3) return location.reload(); // نسخة جديدة من الصفحة كل كم ساعة
      } catch (e) { qk = 1; wait = Math.min(8000, 1000 * 2 ** bad++); if (on()) e.st === 401 && !own ? say2("هالكمبيوتر بدو تركيب من جديد", "من حسابك بالموقع: «شغّل الطابعة على هالكمبيوتر».", 1) : e.st === 401 || e.st === 403 ? say2("لازم تسجّل دخول", "ادخل على حسابي وسجّل دخول، وارجع افتح الصفحة.", 1) : bad > 1 && say2("ما في اتصال، عم نجرّب من جديد", e.message, 1); }
      next(wait);
    }
    const wake = async () => { try { if (navigator.wakeLock && !document.hidden) wl = await navigator.wakeLock.request("screen"); } catch (e) {} }; document.addEventListener("visibilitychange", function v() { if (!on()) return document.removeEventListener("visibilitychange", v); wake(); });
    me.addEventListener("click", async (e) => {
      let x; if ((x = e.target.closest("[data-son]"))) { x.disabled = true; try { await api("st-on", { id: sid }); say2("لحظة…", ""); qk = 1; if (kick) kick(); else next(0); } catch (er) { H.toast(esc(er.message)); } x.disabled = false; }
      if (e.target.closest("[data-scp]")) { try { await navigator.clipboard.writeText(KIOSK()); H.toast("انتسخ ✓"); } catch (er) { const r = document.createRange(); r.selectNodeContents($("[data-cmd]", me)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); H.toast("حدّدتلك الأمر، اكبس Ctrl+C"); } }
      if (e.target.closest("[data-file]") && !window.open(location.pathname + "?file=1", "_blank")) location.href = location.pathname + "?file=1"; // نافذة عادية: هالنافذة ما فيها زر تنزيلات، والملف بيختفي بعد كم ثانية (انشاف على ويندوز حقيقي)
      if (e.target.closest("[data-drq]")) drGo();
      if (e.target.closest("[data-stest]")) { await one(); if (!off && !end) ready(); }
    });
    wake(); if (navigator.locks) navigator.locks.request("ko-brprint", { steal: true }, () => new Promise((r) => { const t = setInterval(() => { if (!on()) { clearInterval(t); r(); } }, 1000); left(); drGo(); tick(); })).catch(() => { if (me.isConnected && root === me) { say2("صفحة الطباعة مفتوحة بنافذة تانية", "هديك هي يلي بتطبع. فيك تسكّر هي.", 1); } end = 1; }); else { left(); drGo(); tick(); } // آخر نافذة انفتحت هي يلي بتطبع
  }
  // (v902) ملف الطابعة من نافذة الطباعة نفسها، بمفتاحها وبلا دخول على الحساب: صفحة لحالها بنافذة عادية (?file=1)
  function fileP(b) { document.title = "ملف الطابعة"; shell(`<div data-stn><h1 class="page-title" style="margin-bottom:10px">خلّي اللصاقة تطلع بنص ثانية</h1><div class="brx-box"><p class="brx-note">ملف واحد بتفتحو مرة وحدة على هالكمبيوتر.</p><div data-setup></div></div></div>`); setupGo($("[data-setup]", root), b, ls.get("ko_stk", "")); }
  // «شغّل الطابعة على هالكمبيوتر»: setup.js بيتحمّل بس لما ينعرض
  function setupGo(box, b, st) { const go = () => { if (box.isConnected && window.KOSetup) KOSetup({ esc, st, tok: () => (H.acct() || {}).token || "" }, box, b); }; if (window.KOSetup) return go(); const s = document.createElement("script"); s.src = "/assets/setup.js?v=912"; s.onload = go; document.head.appendChild(s); }

  async function onOwn(e) {
    const at = (q) => e.target.closest(q); let x;
    if ((x = at("[data-tab]"))) return owner(x.dataset.tab);
    if ((x = at("[data-per]"))) { O.per = x.dataset.per; return sales(); }
    if ((x = at("[data-br]"))) { O.b = x.dataset.br; return det1(); }
    if (at("[data-more]")) { O.lim += 120; return list(); }
    const sure = (t) => { if (x.dataset.sure) return true; const o = x.textContent; x.dataset.sure = "1"; x.textContent = t; setTimeout(() => { if (x.isConnected && !x.disabled) { delete x.dataset.sure; x.textContent = o; } }, 4000); return false; };
    const run = async (f) => { x.disabled = true; try { await f(); } catch (er) { x.disabled = false; H.toast(esc(er.message)); } };
    if ((x = at("[data-ov]")) && sure("أكيد؟")) { const o = O.rep.b[O.b].log.find((q) => q.op === x.dataset.ov), b = O.b; return run(async () => { await api("void", { b, op: o.op, ts: o.ts }); H.toast(o.i.some((q) => q.c != null) ? "انلغت العملية، وانشالت من متوسط الكلفة." : "انلغت العملية. الأرقام بتتحدّث خلال دقيقة."); o.void = 1; if (live()) det1(); }); }
    if ((x = at("[data-sx]")) && sure("أكيد؟")) return run(async () => { await api("staff", { phone: x.dataset.sx, off: 1 }); H.toast("انشال الموظف"); if (live()) setup(); });
    if ((x = at("[data-un]")) && sure("أكيد؟")) return run(async () => { await api("unlink", { code: x.dataset.un }); O.d.codes = O.d.codes.filter((c) => c[0] !== x.dataset.un); if (live()) list(); });
    if ((x = at("[data-savecost]"))) { const set = {}; for (const [k, v] of Object.entries(O.ch)) { const n = lat(v).trim(); if (n && !(parseFloat(n) >= 0)) return H.toast("في كلفة مو رقم، صلّحها"); set[k] = n === "" ? "" : parseFloat(n); } return run(async () => { const j = await api("cost", { set }); O.d.cost = j.cost; O.ch = {}; H.toast("انحفظت الكلفة ✓"); if (live()) { x.textContent = "احفظ"; list(); } }); }
  }

  window.KOBranch = { open(host, el, b) { H = host; app = el; if (!document.getElementById("brx-css")) { const s = document.createElement("style"); s.id = "brx-css"; s.textContent = CSS; document.head.appendChild(s); } T = null; if (BR[b]) H.sub === "print" && (H.own || ls.get("ko_stk", "") || /[?&]st=/.test(location.search)) ? (ls.get("ko_stk", "") && /[?&]file=1/.test(location.search) ? fileP(b) : station(b)) : H.own && H.sub === "tags" ? tags(b).catch((e) => { if (!live() || !$(".loading")) return; snapDel(); fail(new Error("صار خطأ بالصفحة، جرّب كمان مرة"), () => tags(b)); }) : H.own && H.sub === "design" ? design(b) : cashier(b); else if (b === "test") tester(); else owner(); } };
})();
