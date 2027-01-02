(() => {
  "use strict";
  let C = {}; // flattened live settings
  const KO_PLAY = "https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://play.google.com/store/apps/details%3Fid%3Dcom.kosport.app%26referrer%3Dutm_source%253Dgoogle%2526utm_medium%253Dorganic%2526utm_term%253Dko%2Bsport%2Bapk%2B%25D9%2584%25D9%2584%25D8%25A7%25D8%25AF%25D9%2588%25D8%25A7%25D8%25AA%2B%25D8%25A7%25D9%2584%25D8%25B1%25D9%258A%25D8%25A7%25D8%25B6%25D9%258A%25D8%25A9&ved=2ahUKEwiUhZrk1uaXAxWEQfEDHcBzPfwQFnoECBsQAQ&sqi=2&usg=AOvVaw0h_oyvDSLNv6Wk00GosHAb";
  // تحميل التطبيق بالإعلانات (صاحب المتجر، 6 تشرين التاني 2026: متل رسائل الواتس): كل جهاز بيشوف تبعو بس
  const APP_AND = "https://play.google.com/store/apps/details?id=com.kosport.app", APP_IPH = "https://ko-sport.online/iphone";
  const DEV = (() => { const ua = navigator.userAgent || ""; if (window.name === "ko-ipv" || /[?&]ipv=1(&|$)/.test(location.search)) return "ios"; if (window.name === "ko-apv" || /[?&]apv=1(&|$)/.test(location.search)) return "android"; /* «🤖 أندرويد» */ /* (14/12/2026) معاينة «📱 آيفون» لصاحب المتجر */ return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : /android/i.test(ua) ? "android" : "pc"; })();
  // جوّا تطبيق الأندرويد (أو على ko-sport.pages.dev): أي رابط لـ ko-sport.online بيضل جوّا التطبيق، ما بيفتح المتصفح
  const IN_APP = /; wv\)|appcreator/i.test(navigator.userAgent || "") || location.hostname === "ko-sport.pages.dev";
  if (IN_APP && location.hostname !== "ko-sport.online") document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="https://ko-sport.online"]'); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const u = new URL(a.href); if (u.pathname === "/iphone" || u.pathname === "/iphone/") { if (window.KOIos) window.KOIos(); return; }
    location.href = location.origin + u.pathname + u.search + u.hash;
  }, true);
  const KO_MAP = "https://www.google.com/maps/search/?api=1&query=33.5468787%2C36.212863&query_place_id=ChIJvTnREgDdGBUREN7vcmrghCU";
  let S = null; // full settings object
  const $ = (s, el = document) => el.querySelector(s);
  const app = $("#app");
  const PAGE = innerWidth < 700 ? 12 : 24, MORE = 24; // (v850) أول رسمة: يلي بيبيّن عالشاشة وشوي زيادة. الباقي بينزل لحالو قبل ما يوصلّو الزبون (كانت 48 منتج سوا قبل ما تبيّن الصفحة)
  let products = [];
  let byId = new Map();
  let cats = []; // [{name, count, image}]

  // ---------- helpers ----------
  const NOIMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Crect width='10' height='10' fill='%23ebe7df'/%3E%3C/svg%3E";
  const img = (u) => u || NOIMG;
  // Resized copies made by Cloudflare (Image Transformations): the same photo, sized for the screen, a fraction of the KB.
  // onerror=redirect → if the free monthly quota ever runs out, the original photo is served instead (nothing breaks).
  const LOCAL_IMG = /^\/img\/[a-z0-9]+$/;
  const imgQ = (w, q) => q ? +q : +w <= 900 ? 80 : 90; // لحد 900 بكسل بجودة 80: أخف بكتير وما بينشاف الفرق (نفس القاعدة بالسيرفر)
  const imgW = (u, w, q) => LOCAL_IMG.test(u || "") ? `/imgs/${w}${imgQ(w, q) !== 90 ? "q" + imgQ(w, q) : ""}/${u.slice(5)}` : (u || NOIMG);
  // product page photo: same sizes as the <link rel=preload> the server puts in the page head
  const PDP_W = [640, 828, 1080], PDP_SIZES = "(max-width:900px) 100vw, 560px";
  // (16/12/2026، صاحب المتجر: «خلي الموقع سريع»): الكروت والأقسام كانت تنزّل صور 720 و900 بكسل لكرت عرضو 90–240 بكسل (الرئيسية لحالها ~1.8 ميغا).
  // هلق كل صورة على قد مطرحها: «auto» = المتصفح بيختار حسب عرض الكرت الحقيقي (كروم الجديد)، والباقي حسب الشاشة. المقاسات كلها محضّرة مسبقاً بالسيرفر (IMG_WARM_MAIN)
  const CARD_W = [240, 360, 540, 720], CARD_SIZES = "auto, (max-width:640px) 48vw, 340px", TILE_SIZES = "auto, (max-width:640px) 46vw, 300px";
  const imgSet = (u, ws, sizes) => LOCAL_IMG.test(u || "") ? ` srcset="${ws.map((w) => imgW(u, w) + " " + w + "w").join(", ")}" sizes="${sizes}"` : "";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // phone numbers inside Arabic text («011-2223034») keep their order instead of flipping around the dash
  const telLtr = (s) => esc(s).replace(/\d[\d-]*\d(?:\s*\/\s*\d[\d-]*\d)*/g, (m) => `<bdi dir="ltr">${m}</bdi>`);
  let LAY = {}; // current layout (from the design template)
  let arFmt = null;
  // shop currency: prices are stored in dollars; in Syrian pounds they are dollars × (today's sell rate + the owner's margin)
  let FXR = 0;
  const curMode = () => {
    const f = (S && S.fx) || {}; let m = f.mode === "syp" ? "syp" : "usd";
    if (f.visitor !== false) { try { const v = localStorage.getItem("ko_cur"); if (v === "usd" || v === "syp") m = v; } catch {} }
    if (window.__cuDemo) m = "syp";
    return m;
  };
  // the words after a price in Syrian pounds (design.cu): «ل.س جديدة», «ل.س» or the owner's own text; drawn beside or under the number
  const cuOf = () => { const c = (S && S.design && S.design.cu) || {}; return { pos: ["beside", "below", "same"].includes(c.pos) ? c.pos : "beside", txt: ["full", "short", "custom"].includes(c.txt) ? c.txt : "full", custom: String(c.custom || "").slice(0, 14), old: c.oldUnit === true }; };
  const cuUnit = () => { const c = cuOf(); return c.txt === "short" ? "ل.س" : c.txt === "custom" && c.custom.trim() ? c.custom.trim() : "ل.س جديدة"; };
  // (v850) نفس كتابة المتصفح للأرقام بالضبط، بس بلا ما نحمّل مكتبة الأرقام تبعو (كانت 0.13 ثانية بأول فتحة على موبايل بطيء)
  const grp = (n, sep, dot) => { const [i, d] = String(Math.round(n * 100 * (1 + Number.EPSILON)) / 100).split("."); return i.replace(/\B(?=(\d{3})+$)/g, sep) + (d ? dot + d : ""); };
  const numOk = (n) => typeof n === "number" && n >= 0 && n < 1e12;
  const arN = (n) => (numOk(n) ? grp(n, "٬", "٫").replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : n.toLocaleString("ar-SY", { maximumFractionDigits: 2 }));
  const enN = (n) => (numOk(n) ? grp(n, ",", ".") : n.toLocaleString("en-US", { maximumFractionDigits: 2 }));
  const moneyH = (n) => {
    if (FXR > 0 && curMode() === "syp") { const v = Math.round(Number(n) * FXR); return `<span class="mn"><span class="mn-v">${LAY.price === "arabic" ? arN(v) : enN(v)}</span><span class="mn-u">${esc(cuUnit())}</span></span>`; }
    return money(n);
  };
  const money = (n) => {
    if (FXR > 0 && curMode() === "syp") { const v = Math.round(Number(n) * FXR); return `${LAY.price === "arabic" ? arN(v) : enN(v)} ${cuUnit()}`; }
    if (LAY.price === "arabic") {
      if (C.currency === "$") { if (numOk(Number(n))) return `\u200f${arN(Number(n))}\u00a0US$`; try { arFmt = arFmt || new Intl.NumberFormat("ar-SY", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }); return arFmt.format(Number(n)); } catch {} }
      return `${arN(Number(n))} ${C.currency}`;
    }
    return `${C.currency}${enN(Number(n))}`;
  };
  const ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.300S3 14.900 3 8.900A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.700c0 6-9 11.400-9 11.400z"/></svg>',
    cart: '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20.5" r="1.3" fill="currentColor"/><circle cx="17" cy="20.5" r="1.3" fill="currentColor"/></svg>',
    ticket: '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m9 13 5-5M9.5 8.5h.01M13.5 12.5h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    filter: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z" fill="currentColor"/></svg>',
    sort: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m12 3 6 7H6zM12 21l-6-7h12z" fill="currentColor"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m15 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  };
  // automatic discounts (coupon codes are checked by the server)
  function calcDiscount(d, items, subtotal) {
    const now = Date.now();
    if (!d || d.on === false || d.type === "code") return null;
    if (d.start && now < Date.parse(d.start)) return null;
    if (d.end && now > Date.parse(d.end) + 864e5) return null;
    if (+d.min > 0 && subtotal < +d.min) return null;
    const elig = items.filter((i) => (d.scope === "cats" ? (d.cats || []).some((c) => i.category === c || (i.also || []).includes(c)) : d.scope === "products" ? (d.pids || []).includes(i.id) : true));
    const base = elig.reduce((a, i) => a + i.price * i.qty, 0);
    if (!base) return null;
    let amount = d.kind === "percent" ? (base * Math.min(100, +d.value || 0)) / 100 : d.kind === "fixed" ? Math.min(base, +d.value || 0) : 0;
    amount = Math.round(amount * 100) / 100;
    if (!amount && d.kind !== "freeship") return null;
    return { id: d.id, name: d.name || "", code: "", amount, freeShip: d.kind === "freeship" };
  }
  function autoDiscount(lines) {
    lines = lines.filter((l) => !(l.p && l.p.ws)); // الخصومات على منتجات المتجر بس (متل السيرفر)
    const items = lines.map((l) => ({ id: l.p.id, price: l.p.price, qty: l.qty, category: l.p.category, also: l.p.also || [] }));
    const sub = items.reduce((a, i) => a + i.price * i.qty, 0);
    let best = null;
    for (const d of S.discounts || []) { const r = calcDiscount(d, items, sub); if (r && (!best || r.amount > best.amount)) best = r; }
    return best;
  }
  // the percentage an automatic discount takes off this product (only discounts without a minimum order show on the price)
  function prodPct(p) {
    let best = 0; if (!p || !p.inStock || p.ws) return 0; // الجملة إلها عروضها (wsDiscOf)، خصومات المتجر ما بتنطبق عليها (متل السيرفر)
    if (window.__pzDemo && !(S.discounts || []).some((d) => d.type !== "code" && d.on !== false && d.kind === "percent")) return 15; // dashboard preview: show what a discount looks like
    for (const d of S.discounts || []) {
      if (d.type === "code" || d.on === false || d.kind !== "percent" || +d.min > 0) continue;
      if (d.end && Date.now() > Date.parse(d.end) + 864e5) continue;
      if (d.start && Date.now() < Date.parse(d.start)) continue;
      const ok = d.scope === "cats" ? (d.cats || []).some((c) => p.category === c || (p.also || []).includes(c)) : d.scope === "products" ? (d.pids || []).includes(p.id) : true;
      if (ok) best = Math.max(best, Math.min(100, +d.value || 0));
    }
    return best;
  }
  // (v845) صاحب المتجر اختار (25/12/2026): «الزائر بيشوف المنتجات بلا أسعار، ومكان السعر زر سجّل لتشوف السعر». السيرفر ما بيبعت السعر أصلاً لحدا مو مسجّل.
  // NOPR = القائمة يلي عنا بلا أسعار (زائر، أو زبون دخل هاللحظة ولسا عم توصل أسعارو)
  let NOPR = false;
  const LOCK_IC = '<svg class="gp-ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11v9h-11z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const gpBtn = (id, cls) => `<button type="button" class="${cls}" data-gp="${esc(id)}">${LOCK_IC}<span>سجّل لتشوف السعر</span></button>`;
  const gpOff = (p) => { const k = p.inStock ? prodPct(p) : 0; return k ? `<span class="off-pill">خصم ${k}%</span>` : ""; }; // الخصم بيبيّن للزائر بلا السعر
  const PR_WAIT = '<span class="pr-w" role="status" aria-label="عم نجيب السعر">…</span>';
  const netPrice = (p) => { const k = prodPct(p); return k ? Math.round(p.price * (100 - k)) / 100 : p.price; };
  // old price crossed out + the new one
  // the % discount now lives inside the price block (see priceH); offH only shows a plain badge text (e.g. «شحن مجاني»)
  const offH = (p) => { if (prodPct(p)) return ""; const t = p.inStock ? discBadge(p) : ""; return t ? `<span class="off-pill">${esc(t)}</span>` : ""; };
  // price block: discount label, the new price and the old one crossed out — arranged by design.pz from the dashboard
  const pzOf = () => { const z = (S && S.design && S.design.pz) || {}, one = (v, l, f) => (l.includes(v) ? v : f);
    return { lay: one(z.lay, ["stack", "inline"], "stack"), al: one(z.al, ["center", "start", "end"], "center"), old: one(z.old, ["left", "right", "above", "below"], "left"),
      off: one(z.off, ["above", "beside", "below", "hide"], "above"), txt: one(z.txt, ["pct", "minus", "save"], "pct"), lock: z.lock === "on" ? "on" : "off" }; };
  const priceH = (p, qty = 1) => {
    if (p.price == null) return PR_WAIT;
    const k = prodPct(p); if (!k) return moneyH(p.price * qty);
    const z = pzOf(), net = netPrice(p);
    const off = z.txt === "minus" ? `<bdi>-${k}%</bdi>` : z.txt === "save" ? `وفّر ${money((p.price - net) * qty)}` : `خصم ${k}%`;
    return `<span class="pz"><span class="off-pill pz-off">${off}</span><span class="pz-row"><span class="new-price">${moneyH(net * qty)}</span><s class="old-price">${moneyH(p.price * qty)}</s></span></span>`;
  };
  // badge on a product card when an automatic discount covers it
  function discBadge(p) {
    for (const d of S.discounts || []) {
      if (d.type === "code" || d.on === false || d.badge === false) continue;
      if (d.end && Date.now() > Date.parse(d.end) + 864e5) continue;
      if (d.start && Date.now() < Date.parse(d.start)) continue;
      const ok = d.scope === "cats" ? (d.cats || []).some((c) => p.category === c || (p.also || []).includes(c)) : d.scope === "products" ? (d.pids || []).includes(p.id) : true;
      if (ok) return d.badgeText || (d.kind === "percent" ? `خصم ${d.value}%` : d.kind === "fixed" ? `خصم ${money(d.value)}` : "شحن مجاني");
    }
    return "";
  }
  const stars = (r, cls) => `<span class="stars${cls ? " " + cls : ""}" aria-label="${r ? r + " من 5" : "لا توجد تقييمات"}">${[1, 2, 3, 4, 5].map((i) => `<i class="${r && r >= i - 0.25 ? "on" : ""}">★</i>`).join("")}</span>`;
  // (14/12/2026، معاينة) الهمزات بأسماء الأقسام وكتابة الماركة: للعرض بس، الروابط والأقسام نفسها ما بتتغيّر
  const AR_FIX = [[/(^|\s)ادوات(?=\s|$)/g, "$1أدوات"], [/(^|\s)الاكثر(?=\s|$)/g, "$1الأكثر"], [/(^|\s)اجسام(?=\s|$)/g, "$1أجسام"], [/(^|\s)راس(?=\s|$)/g, "$1رأس"], [/(^|\s)اسنان(?=\s|$)/g, "$1أسنان"], [/(^|\s)اكسسوارات(?=\s|$)/g, "$1إكسسوارات"], [/(^|[\s(])فنوم(?=[\s\-–)]|$)/g, "$1فينوم"]];
  const fixAr = (t) => { t = String(t == null ? "" : t); for (const [r, v] of AR_FIX) t = t.replace(r, v); return t; };
  const catLabel = (c) => C.catLabels[c] || (nui() ? fixAr(c) : c);
  const catMeta = (c) => ((S && S.design.catMeta) || {})[c] || {};
  const cHref = (c) => "#/c/" + encodeURIComponent(catMeta(c).slug || c);
  const catFromSlug = (x) => (cats.some((c) => c.name === x) ? x : (Object.entries((S && S.design.catMeta) || {}).find(([, m]) => m.slug === x) || [x])[0]);
  const norm = (s) => String(s || "").toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  const inCat = (p, c) => p.category === c || (p.also || []).includes(c);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  // ---------- cart ----------
  let cart = store.get("ko_cart", []); // [{id, opt, qty}]
  // (14/12/2026) صاحب المتجر: «قسم بلوحة التحكم للزباين يلي حاطين أغراض بالسلة، وكل ما حدا حط شي جديد رفعو لفوق» — السلة بتنبعت للسيرفر (بعد ثانيتين من آخر تغيير)
  let lcT = 0;
  const lcSend = () => { clearTimeout(lcT); lcT = setTimeout(() => { try {
    if (koOwnRaw()) return;
    let sid = store.get("ko_sid", ""); if (!/^[a-z0-9]{8,32}$/.test(sid)) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); store.set("ko_sid", sid); }
    const a = acct() || {}, items = cart.filter((l) => !/^ws:/.test(l.id)).map((l) => ({ id: l.id, opt: l.opt || "", qty: l.qty }));
    // (v850) ما تغيّر شي من آخر مرة (أو السلة فاضية من الأول): ما في داعي نبعت. كانت تنبعت مع كل فتحة صفحة
    const k = JSON.stringify([(a.account || {}).phone || "", items]), L = store.get("ko_lc", null); if (L ? L.k === k && (!items.length || Date.now() - L.at < 864e5) : !items.length) return;
    fetch("/api/cartlive", { method: "POST", keepalive: true, headers: { "content-type": "application/json", ...(a.token ? { authorization: "Bearer " + a.token } : {}) }, body: JSON.stringify({ sid, items }) }).then((r) => { if (r.ok) store.set("ko_lc", { k, at: Date.now() }); }).catch(() => {});
  } catch {} }, 2000); };
  const saveCart = () => { store.set("ko_cart", cart); renderCount(); lcSend(); };
  const cartKey = (id, opt) => id + "||" + (opt || "");
  const pixel = (ev, data) => { try { if (window.fbq) fbq("track", ev, data); if (window.gtag) gtag("event", ev === "AddToCart" ? "add_to_cart" : ev === "Purchase" ? "purchase" : ev.toLowerCase(), data); if (window.ttq) ttq.track(ev === "AddToCart" ? "AddToCart" : ev === "Purchase" ? "CompletePayment" : ev, data); } catch {} };
  // (16/12/2026) صاحب المتجر: «ضيف العدّاد المجاني» — وين عم يوقف الزبون (بلا أسماء ولا أرقام؛ حساب صاحب المتجر ما بينحسب).
  // once = مرة وحدة بالزيارة (نفس التبويب). بيوصل للوحة التحكم: «🛒 السلات هلق» ← «📊 وين عم يوقف الزبون؟»
  function fnEv(e, r, once) {
    try {
      if (koOwnRaw()) return;
      if (once) { const k = "ko_fn_" + e + (r ? ":" + r : ""); if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); }
      const body = JSON.stringify(r ? { e, r: String(r).slice(0, 120) } : { e });
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/fn", new Blob([body], { type: "application/json" })))) fetch("/api/fn", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
    } catch (x) {}
  }
  function addToCart(id, opt, qty = 1, silent = false) {
    { const p1 = byId.get(id); if (p1 && p1.price == null) { if (acct()) { needPr(); toast("لحظة، عم نجيب السعر"); } else loginGo("#/p/" + encodeURIComponent(id)); return false; } } // (v845)
    { const p0 = byId.get(id); if (p0) pixel("AddToCart", { value: p0.price * qty, currency: "USD", content_ids: [id] }); }
    const line = cart.find((l) => cartKey(l.id, l.opt) === cartKey(id, opt));
    if (line) line.qty += qty; else cart.push({ id, opt: opt || "", qty });
    setCartMode(/^ws:/.test(id) ? "w" : "r");
    saveCart(); fnEv("cart", "", 1);
    if (window.KOMedia) KOMedia.sfx("pop");
    const p = byId.get(id);
    if (!silent) toast(`انضاف «${esc(p?.name)}» للسلة <a href="#/cart">عرض السلة</a>`);
  }
  // the product photo flies into the cart icon, then the icon bumps
  function flyToCart(src) {
    try {
      if (!src || document.documentElement.classList.contains("reduce") || !src.animate) return;
      const root = src.closest(".card") || app.querySelector(".pdp") || src, im = root.querySelector("img");
      const to = [...document.querySelectorAll(".cart-btn,.bnav [data-nav=cart]")].find((e) => e.getClientRects().length);
      if (!im || !to) return;
      const a = im.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
      const sz = Math.min(110, a.width, a.height), x0 = a.left + (a.width - sz) / 2, y0 = a.top + (a.height - sz) / 2;
      const dx = b.left + b.width / 2 - (x0 + sz / 2), dy = b.top + b.height / 2 - (y0 + sz / 2);
      const f = document.createElement("div"); f.className = "fly";
      f.style.cssText = `left:${x0}px;top:${y0}px;width:${sz}px;height:${sz}px;background-image:url("${(im.currentSrc || im.src).replace(/"/g, "%22")}")`;
      document.body.appendChild(f);
      const an = f.animate([
        { transform: "translate3d(0,0,0) scale(1)", opacity: 1 },
        { transform: `translate3d(${dx * 0.5}px,${dy * 0.5 - 70}px,0) scale(.6)`, opacity: 1, offset: 0.5 },
        { transform: `translate3d(${dx}px,${dy}px,0) scale(.12)`, opacity: 0.25 },
      ], { duration: 700, easing: "cubic-bezier(.45,.05,.55,.95)" });
      an.onfinish = an.oncancel = () => { f.remove(); to.classList.remove("bump"); void to.offsetWidth; to.classList.add("bump"); setTimeout(() => to.classList.remove("bump"), 600); };
    } catch {}
  }
  // (v486) سطر جملة بالسلة (id = "ws:…") بيحمل نسخة من بيانات المنتج (wsp)، لأنو منتجات الجملة مو من كتالوج المتجر. السيرفر بيرجع يحسب السعر من عندو
  // (15/12/2026) صاحب المتجر: «تصميم الجملة يخلّي التاجر ياخد أكبر كمية ويحس إنو رح يربح كتير إذا اشترى أكتر وبشكل دوري».
  // عروض الجملة (نفس السيرفر wsDiscW): خصم على سعر القطعة إذا أخد كمية من نفس المنتج + خصم للتاجر الدائم (طلب جملة خلال آخر 30 يوم).
  // محفوظين بالجهاز لحتى السلة وإتمام الطلب يحسبو نفس السيرفر حتى قبل ما تنفتح الجملة. السيرفر هو يلي بيقرر السعر النهائي
  let WS_OFF = store.get("ko_wsoff2", null); if (!WS_OFF || !WS_OFF.order) WS_OFF = { loyal: { days: 30, pct: 15 }, order: [[490, 10], [990, 15], [1970, 18]].map(([from, pct]) => ({ from, pct })), mix: "max", min: 225 }; // نفس WS_OFF1 بالسيرفر، لحد ما توصل العروض
  let WS_LOYAL = store.get("ko_wsloyal", null) || { last: 0 }, WS_OFC = 0; // WS_OFC: تغيّرت العروض من بعد آخر رسم للسلة
  let WS_SOLD = {};
  const wsLoyalOn = () => !!(WS_LOYAL.last && WS_OFF.loyal.pct > 0 && Date.now() - WS_LOYAL.last <= WS_OFF.loyal.days * 864e5);
  const wsLoyalLeft = () => Math.max(1, Math.ceil((WS_LOYAL.last + WS_OFF.loyal.days * 864e5 - Date.now()) / 864e5));
  // (v689) + التاجر المميّز (WS_LOYAL.vip) + الباقات (WS_BUN): نفس حساب السيرفر بالزبط
  let WS_BUN = store.get("ko_wsbun", null) || [];
  const wsVipPct = () => (WS_LOYAL.vip && WS_OFF.vip && WS_OFF.vip.pct > 0 ? WS_OFF.vip.pct : 0);
  const wsBunHits = () => { const have = new Map(); for (const l of cart) if (/^ws:/.test(l.id)) { const k = l.id.slice(3); have.set(k, (have.get(k) || 0) + (+l.qty || 0)); }
    const out = new Map(); for (const b of WS_BUN) if ((b.items || []).length >= 2 && b.items.every((i) => (have.get(i.id) || 0) >= Math.max(1, +i.q || 1))) for (const i of b.items) out.set(i.id, Math.max(out.get(i.id) || 0, Math.min(30, +b.pct || 0))); return out; };
  // (v885) خصم على قيمة الطلبية (WS_OFF.order، القيمة قبل أي خصم). mix «max» = الأكبر بين خصم الطلبية والتاجر الدائم، «sum» = بيجتمعو. cap = أكبر خصم مسموح للمنتج (حماية ربح صاحب المتجر)
  const wsOrdPct = (t) => (WS_OFF.order || []).reduce((p, x) => (t >= x.from ? x.pct : p), 0);
  const wsOrd0 = () => Math.round(cart.reduce((s, l) => s + (/^ws:/.test(l.id) && l.wsp ? (+l.wsp.price || 0) * l.qty : 0), 0) * 100) / 100;
  const wsDiscOf = (base, bq, opct, cap) => { const l0 = wsLoyalOn() ? WS_OFF.loyal.pct : 0, o0 = +opct || 0, sum = WS_OFF.mix === "sum", op = sum || o0 >= l0 ? o0 : 0, lp = sum || l0 > o0 ? l0 : 0, vq = wsVipPct(), b = +bq || 0, all = Math.round((lp + vq + b + op) * 10) / 10, pct = cap != null && all > cap ? cap : all; return { price: pct ? Math.round(base * (100 - pct)) / 100 : base, pct, lp, op, vq, bq: b, cut: pct < all }; };
  // سعر البيع المقترح للتاجر (صاحب المتجر): القطعة لحد 3$ بتنباع ضعف (والقطعة 1$–2$ بـ 5$)، والأغلى بزيادة 50%
  const wsSug = (p) => { if (!(p > 0)) return 0; const v = p <= 3 ? Math.max(Math.min(5, p * 5), p * 2) : Math.max(6, p * 1.5); return v >= 5 ? Math.round(v * 2) / 2 : Math.round(v * 4) / 4; };
  const wsProd = (l) => { if (!l.wsp) return null; const base = +l.wsp.price || 0, d = wsDiscOf(base, wsBunHits().get(String(l.id).slice(3)), wsOrdPct(wsOrd0()), l.wsp.cap);
    return { ...l.wsp, price: d.price, wsBase: base, wsOff: d.pct, wsLp: d.lp, wsOp: d.op, wsCut: d.cut, wsBq: d.bq, id: l.id, inStock: true, category: "الجملة", options: [], also: [], ws: 1 }; };
  // (2/12/2026 v493) صاحب المتجر: «ليش عم تطلع سلة المفرق مع سلة الجملة؟ كلشي لحال»: سلتين منفصلتين بنفس التخزين.
  // cartMode = السلة المفتوحة ("r" مفرق، "w" جملة). كل سلة إلها عرضها ومجموعها وطلبها، ولما ينبعت طلب بتفضى هي بس
  const isWsL = (l) => /^ws:/.test(l.id);
  let cartMode = store.get("ko_cmode", "r") === "w" ? "w" : "r";
  const setCartMode = (m) => { cartMode = m === "w" ? "w" : "r"; store.set("ko_cmode", cartMode); };
  function cartLines() {
    const all = cart.map((l, i) => ({ ...l, i, p: byId.get(l.id) || wsProd(l) })).filter((l) => l.p);
    const w = all.filter(isWsL), r = all.filter((l) => !isWsL(l));
    if (!wsVis()) return r; // وضع الزبون: سلة المفرق بس
    if (!w.length || !r.length) return all; // نوع واحد بس: منعرضو متل ما هو
    return cartMode === "w" ? w : r;
  }
  const cartTotal = () => cartLines().reduce((s, l) => s + (+l.p.price || 0) * l.qty, 0);
  function renderCount() {
    const n = cart.reduce((s, l) => s + (isWsL(l) && !wsVis() ? 0 : l.qty), 0);
    document.querySelectorAll("[data-cart-count]").forEach((el) => { el.textContent = n; el.hidden = n === 0; });
  }

  let toastT;
  function toast(html) {
    const t = $("[data-toast]");
    t.innerHTML = html; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3200);
  }

  // ---------- settings ----------
  function useSettings(settings) {
    RAW = settings;
    if (PV) settings = { ...settings, design: { ...settings.design, ...(PV.design || {}) }, home: PV.home || settings.home, store: { ...settings.store, ...(PV.store || {}) } };
    { const t = PV || PREVIEW ? "" : kthId(), h = document.documentElement, parts = kthParts(t);
      if (t) { settings = { ...settings, design: t === "studio" ? kthStudio(settings.design) : kthDesign(settings.design, parts) }; h.dataset.kth = t; h.dataset.kp = parts.join(" "); } else { delete h.dataset.kth; delete h.dataset.kp; } }
    { let own = false; try { own = koOwnRaw() && !asCust(); } catch {} document.documentElement.toggleAttribute("data-kown", own); } // (v758) صاحب المتجر بس (data-kth لحالها بتنحط للزباين كمان بصفحة الجملة: كاربون تلقائي)
    S = settings;
    if (!PV && window.KOMedia) { try { KOMedia.init(S.audio); } catch {} }
    if (!PV && !PREVIEW && window.KOPromo) { try { KOPromo.init(S.promos); } catch {} }
    const zones = S.delivery.zones || [];
    C = {
      currency: S.currency || "$", ...S.store,
      groups: S.design.groups || [], catLabels: S.design.catLabels || {},
      zones: zones.filter((z) => z.method !== "off"),
      carriers: ((S.shipping && S.shipping.carriers) || []).filter((c) => c.on !== false && (c.govs || []).length),
      predLive: S.predLive === true,
    };
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + amt))));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("");
  }
  // ---------- colour engine: every surface has its own background + text, and text is never allowed to vanish ----------
  const THEME_DEFAULTS = {
    hdrBg: "#121212", hdrFg: "", annBg: "#d9232d", annFg: "", pageBg: "#f5f3ef", pageFg: "", cardBg: "#ffffff", cardFg: "",
    price: "", btnBg: "#d9232d", btnFg: "", btn2Bg: "#121212", btn2Fg: "", heroBg: "#121212", heroFg: "", ftrBg: "#121212", ftrFg: "",
  };
  const HEX = /^#[0-9a-f]{6}$/i;
  function lum(hex) {
    const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // chosen text colour if it is readable on that background, otherwise black or white automatically
  function readable(bg, chosen, min) {
    if (chosen && HEX.test(chosen) && contrast(chosen, bg) >= (min || 3)) return chosen;
    return contrast("#121212", bg) >= contrast("#ffffff", bg) ? "#121212" : "#ffffff";
  }
  function themeColors(D) {
    const legacy = {
      hdrBg: D.headerBg || D.dark, hdrFg: D.headerText, annBg: D.primary, pageBg: D.background, pageFg: D.homeText || D.textColor,
      cardFg: D.productText, price: D.priceColor, btnBg: D.primary, btn2Bg: D.dark, heroBg: D.heroBg || D.dark, ftrBg: D.footerBg || D.dark, ftrFg: D.footerText,
    };
    const src = { ...THEME_DEFAULTS, ...Object.fromEntries(Object.entries(D.colors ? {} : legacy).filter(([, v]) => v)), ...(D.colors || {}) };
    const c = {};
    for (const k of Object.keys(THEME_DEFAULTS)) c[k] = HEX.test(src[k] || "") ? src[k] : k.endsWith("Bg") ? THEME_DEFAULTS[k] : "";
    const out = {
      "hdr-bg": c.hdrBg, "hdr-fg": readable(c.hdrBg, c.hdrFg),
      "ann-bg": c.annBg, "ann-fg": readable(c.annBg, c.annFg),
      "page-bg": c.pageBg, "page-fg": readable(c.pageBg, c.pageFg, 4.5),
      "card-bg": c.cardBg, "card-fg": readable(c.cardBg, c.cardFg, 4.5),
      "btn-bg": c.btnBg, "btn-fg": readable(c.btnBg, c.btnFg),
      "btn2-bg": c.btn2Bg, "btn2-fg": readable(c.btn2Bg, c.btn2Fg),
      "hero-bg": c.heroBg, "hero-fg": readable(c.heroBg, c.heroFg),
      "ftr-bg": c.ftrBg, "ftr-fg": readable(c.ftrBg, c.ftrFg),
    };
    out["price-card"] = readable(c.cardBg, c.price || out["card-fg"]);
    out["price-page"] = readable(c.pageBg, c.price || out["page-fg"]);
    out["link"] = readable(c.pageBg, c.btnBg);          // links / active dots on the page
    out["accent-card"] = readable(c.cardBg, c.btnBg);   // accents inside cards and menus
    return out;
  }
  const themeCss = (D) => Object.entries(themeColors(D)).map(([k, v]) => `--c-${k}:${v}`).join(";");
  const LOGO_H = { s: 30, m: 38, l: 50 };
  function fontUrl(d) {
    const fams = [], add = (n, ws) => { if (n && n !== "system" && n !== "Cairo" /* (v853) من عنا: store.css */) fams.push(`family=${encodeURIComponent(n).replace(/%20/g, "+")}:wght@${[...new Set(ws)].sort().join(";")}`); };
    const hw = +d.headingWeight || 700, bw = +d.bodyWeight || 400;
    if (d.headingFont === d.bodyFont) add(d.headingFont, [hw, bw, 800]); else { add(d.headingFont, [hw, 800]); add(d.bodyFont, [bw, 700]); }
    return fams.length ? `https://fonts.googleapis.com/css2?${fams.join("&")}&display=optional` : "";
  }
  const LAYOUT = { hdr: ["classic", "center", "inline", "float", "tabs", "app"], hero: ["box", "full", "split", "center", "minimal", "edge"], card: ["classic", "minimal", "center", "framed", "icon", "tall", "store"],
    cat: ["tile", "circle", "pill", "big", "row", "coll"], title: ["plain", "bar", "center", "underline", "caps", "solo"], ftr: ["classic", "center", "line"], cols: ["m", "s", "l"],
    dens: ["normal", "compact", "airy"], ann: ["static", "marquee"], pdp: ["side", "flip", "stack", "store"],
    rows: ["start", "center"], list: ["classic", "store"], nav: ["off", "on"], drawer: ["list", "accordion"], price: ["latin", "arabic"] };
  const layoutOf = (D) => Object.fromEntries(Object.entries(LAYOUT).map(([k, o]) => [k, o.includes((D.layout || {})[k]) ? D.layout[k] : o[0]]));
  function shapeVars(D) {
    const r = Math.min(24, Math.max(0, Number.isFinite(+D.radius) && D.radius !== "" && D.radius != null ? +D.radius : 14));
    const b = { square: Math.min(r, 4), rounded: Math.max(6, Math.round(r * 0.8)), pill: 999 }[D.btnShape] ?? 12;
    const cs = D.cardStyle || "border";
    return { "--radius": r + "px", "--btn-r": b + "px", "--card-bw": cs === "border" ? "1px" : "0px",
      "--card-sh": cs === "shadow" ? "0 2px 6px rgba(0,0,0,.06),0 10px 28px rgba(0,0,0,.08)" : "0 0 #0000" };
  }
  // live preview from the dashboard (same-origin iframe with ?preview=1): design, home sections and store info, before saving
  const PREVIEW = /[?&]preview=1/.test(location.search) && window.parent !== window;
  let PV = null, RAW = null;
  // ---------- clean addresses: /ar/cart instead of #/cart ----------
  // The dashboard preview keeps using #/… — it lives in an iframe and must not touch real history.
  const BASE = "/ar", CLEAN = !PREVIEW;
  function routeHref(r) {
    let p = String(r == null ? "/" : r);
    if (p[0] === "#") p = p.slice(1);
    if (p[0] !== "/") p = "/" + p;
    return CLEAN ? BASE + p : "#" + p;
  }
  function curRoute() {
    if (location.hash.indexOf("#/") === 0) return decodeURIComponent(location.hash.slice(1));
    let p = location.pathname;
    if (p === BASE) p = "/";
    else if (p.indexOf(BASE + "/") === 0) p = p.slice(BASE.length);
    try { p = decodeURIComponent(p); } catch (e) {}
    return p || "/";
  }
  // fires the same «hashchange» the shop already listens for, so every existing handler keeps working
  window.KORoute = curRoute; // promo.js / pwa.js / fx.js ask the shop which page is open
  let NAV_POP = false; // (v535) آخر تنقّل كان «رجوع» (مو رابط)
  const fireNav = () => window.dispatchEvent(new Event("hashchange"));
  // ---------- زر الرجوع = خطوة وحدة لورا (21/11/2026) ----------
  // كل نافذة أو قائمة مفتوحة (sheet، قائمة الموقع، مستكشف الأقسام، تكبير الصورة، بحث المكتبة) بتاخد خانة بسجل المتصفح،
  // فزر الرجوع بيسكّرها هي بس وبيضل بنفس الصفحة، بدل ما يطلّعك منها. وإذا انسكّرت بزر ✕ بترجع الخانة لحالها.
  const OV = { st: [], until: 0 };
  const ovDepth = () => { const h = history.state; return (h && h.ov) || 0; };
  function ovOpen(key, fn) {
    if (!CLEAN) return;
    const o = OV.st.find((x) => x.key === key); if (o) { o.fn = fn; return; }
    OV.st.push({ key, fn });
    if (ovDepth() < OV.st.length) { try { history.pushState({ ...(history.state || {}), ov: OV.st.length }, ""); } catch (e) {} }
  }
  function ovShut(key) {
    const i = OV.st.findIndex((x) => x.key === key); if (i < 0) return;
    OV.st.splice(i, 1); setTimeout(ovSettle, 0); // بعد لحظة: ممكن نافذة تانية تنفتح بنفس الدورة وتاخد نفس الخانة
  }
  function ovSettle() { const extra = ovDepth() - OV.st.length; if (extra > 0) { OV.until = Date.now() + 800; history.go(-extra); } }
  function ovPop() {
    if (OV.until && Date.now() < OV.until) { OV.until = 0; return true; } // الرجوع هاد احنا عملناه
    const d = ovDepth(); if (OV.st.length <= d) return false;
    while (OV.st.length > d) { const o = OV.st.pop(); try { o.fn(); } catch (e) {} }
    return true;
  }
  function navTo(r, replace) {
    const u = routeHref(r);
    if (!CLEAN) { if (location.hash !== u) location.replace(u); return; }
    if (location.pathname === u) { fireNav(); return; }
    // نافذة مفتوحة: الصفحة الجديدة بتاخد مكان خانتها بالسجل. (v535) «بفوت على بطاقة جملة وبرجع، بيرجعني لحسابي»: كان يكفي إنو تضل نافذة مسجّلة
    // بالذاكرة (وهي فعلياً مسكّرة أو ما عملت خانة) لحتى الصفحة تمحي خانة صفحة الجملة نفسها. هلق منبدّل الخانة بس إذا الخانة الحالية فعلاً خانة نافذة
    if (OV.st.length) { replace = ovDepth() > 0; OV.st.length = 0; }
    try { history[replace ? "replaceState" : "pushState"]({}, "", u); } catch (e) { location.assign(u); return; }
    fireNav();
  }
  function fixLinks(root) {
    if (!CLEAN || !root || root.nodeType !== 1) return;
    if (root.matches && root.matches('a[href^="#/"]')) root.setAttribute("href", routeHref(root.getAttribute("href")));
    if (root.querySelectorAll) root.querySelectorAll('a[href^="#/"]').forEach((a) => a.setAttribute("href", routeHref(a.getAttribute("href"))));
  }
  if (CLEAN) {
    // rewrite every link the shop renders, the moment it lands in the page
    new MutationObserver((ms) => { for (const mu of ms) for (const n of mu.addedNodes) fixLinks(n); }).observe(document.documentElement, { childList: true, subtree: true });
    fixLinks(document.body);
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a[href]"); if (!a || a.target || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") || "";
      try { sessionStorage.removeItem("ko_wsback"); } catch {}
      if (href.indexOf("#/") === 0) { e.preventDefault(); navTo(href); return; }
      if (a.origin === location.origin && (a.pathname === BASE || a.pathname.indexOf(BASE + "/") === 0)) { e.preventDefault(); navTo(a.pathname.slice(BASE.length) || "/"); }
    });
    window.addEventListener("popstate", () => { if (ovPop()) return; NAV_POP = true; fireNav(); });
    // an old #/… address (or the installed app) turns into a clean one without reloading
    if (location.hash.indexOf("#/") === 0) { try { history.replaceState({}, "", routeHref(decodeURIComponent(location.hash.slice(1)))); } catch (e) {} }
  }
  // inside the dashboard preview, clicking around doesn't add history entries (they'd belong to the dashboard's back button)
  if (PREVIEW) document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || a.target) return;
    e.preventDefault(); if (a.getAttribute("href") !== location.hash) location.replace(a.getAttribute("href"));
  });
  if (PREVIEW) window.addEventListener("message", (e) => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.koOpen) { if (window.KOFx) KOFx.open(true); return; }
    if (e.data.koKx) { if (kx) closeExplorer(true); setTimeout(openExplorer, 30); return; }
    if (e.data.koGo) { pvGo(e.data.koGo); return; }
    if (!e.data.koPreview) return;
    const m = e.data.koPreview;
    PV = m.design || m.home || m.store ? m : { design: m };
    if (RAW) { const keep = window.scrollY; useSettings(RAW); applyDesign(); chrome(); route(null, true); window.scrollTo(0, keep); }
  });
  // the dashboard follows what you're editing: it sends the page + the spot to show (koGo)
  function pvGo(t) {
    if (!t) return;
    if (t.kx) { $("[data-drawer]").hidden = true; if (kx) closeExplorer(true); setTimeout(openExplorer, 30); return; }
    if (kx) closeExplorer(true);
    $("[data-drawer]").hidden = true;
    let r = t.r || "#/";
    if (r === "#/p/") { const p = products.find((x) => x.inStock && (x.images || []).length > 1) || products.find((x) => x.inStock) || products[0]; r = p ? "#/p/" + encodeURIComponent(p.id) : "#/all"; }
    if ((r === "#/cart" || r === "#/checkout") && !cart.length) { const p = products.find((x) => x.inStock && !(x.options || []).length) || products.find((x) => x.inStock); if (p) { cart = [{ id: p.id, opt: (p.options || [])[0] || "", qty: 1 }]; renderCount(); } }
    const same = (location.hash || "#/") === r;
    if (!same) location.replace(r); // no history entry: the dashboard's back button must not step through the preview
    const at = t.at || "top";
    if (t.open && window.KOFx) setTimeout(() => KOFx.open(true), 450);
    if (t.confetti && window.KOFx && KOFx.confettiNow) setTimeout(() => KOFx.confettiNow(), 500);
    if (t.pzDemo && !window.__pzDemo) { window.__pzDemo = true; route(null, true); }
    if (t.cuDemo && !window.__cuDemo) { window.__cuDemo = true; if (!(FXR > 0)) FXR = 13000; route(null, true); }
    if (t.pgDemo) setTimeout(() => { const n = document.querySelector(".gal-arrow.next"); if (n) { n.click(); setTimeout(() => n.click(), (pgOf(S.design).ms || 600) + 700); } }, 1100);
    if (t.flash) setTimeout(() => { const el = document.querySelector(t.flash); if (el) { el.classList.remove("pv-flash"); void el.offsetWidth; el.classList.add("pv-flash"); } }, 500);
    let n = 0;
    const spot = () => {
      const html = document.documentElement, old = html.style.scrollBehavior; html.style.setProperty("scroll-behavior", "auto", "important");
      if (at === "top") window.scrollTo(0, 0);
      else if (at === "bottom") window.scrollTo(0, document.documentElement.scrollHeight);
      else if (at === "mid") { window.scrollTo(0, 0); setTimeout(() => window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * 0.45, behavior: "smooth" }), 250); }
      else { const el = document.querySelector(at); if (!el) { if (++n < 15) return setTimeout(spot, 120); } else { const hd = document.querySelector("header"); window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY - ((hd && hd.offsetHeight) || 0) - 8)); el.classList.remove("pv-flash"); void el.offsetWidth; el.classList.add("pv-flash"); } }
      html.style.scrollBehavior = old;
    };
    setTimeout(() => { spot(); if (t.menu) { const mb = document.querySelector("[data-action=menu]"); if (mb) mb.click(); else $("[data-drawer]").hidden = false; } }, same ? 30 : 260);
    if (at === "bottom") setTimeout(spot, 900);
  }
  // dark mode: swap the surface colours (page / cards / header / footer) and keep the brand colours
  function darkTc(d) {
    const tc = themeColors(d), P = d.darkPal || {}, ok = (v, f) => (HEX.test(v || "") ? v : f);
    const bg = ok(P.bg, "#0f0f13"), card = ok(P.card, "#1a1a20"), hdr = ok(P.hdr, "#16161c"), ftr = ok(P.ftr, "#0b0b0e");
    Object.assign(tc, { "page-bg": bg, "page-fg": readable(bg, "", 4.5), "card-bg": card, "card-fg": readable(card, "", 4.5), "hdr-bg": hdr, "hdr-fg": readable(hdr, ""), "hero-bg": hdr, "hero-fg": readable(hdr, ""), "ftr-bg": ftr, "ftr-fg": readable(ftr, ""), "btn2-bg": card, "btn2-fg": readable(card, "") });
    tc["price-card"] = readable(card, "", 3); tc["price-page"] = readable(bg, "", 3);
    tc.link = readable(bg, d.primary); tc["accent-card"] = readable(card, d.primary);
    return [tc, bg];
  }
  // product page photos: side, small photos under the dots, change effect, autoplay (design.pg)
  const pgOf = (d) => { const g = (d && d.pg) || {}, one = (v, l, f) => (l.includes(v) ? v : f);
    return { side: one(g.side, ["left", "right"], "left"), thumbs: one(g.thumbs, ["wrap", "row", "grid", "hide"], "wrap"), tsize: one(g.tsize, ["s", "m", "l"], "m"), talign: one(g.talign, ["center", "start", "end"], "center"), tdir: one(g.tdir, ["rtl", "ltr"], "rtl"),
      fx: one(g.fx, ["slide", "fade", "zoom", "flip", "cube", "blur", "push"], "slide"), auto: false, speed: +g.speed >= 2 && +g.speed <= 12 ? +g.speed : 4,
      ms: { fast: 350, normal: 600, slow: 950 }[one(g.dur, ["fast", "normal", "slow"], "normal")], arrows: g.arrows !== false }; };
  let RAW_READY = false; setTimeout(() => (RAW_READY = true), 0);
  // review box on the product page: 5 stars picked already, name + opinion, send
  document.addEventListener("click", (e) => {
    const rb = e.target.closest && e.target.closest("[data-rv-form] [data-r]"); if (!rb) return;
    const f = rb.closest("[data-rv-form]"), v = +rb.dataset.r; f.dataset.rating = v;
    f.querySelectorAll("[data-r]").forEach((b) => b.classList.toggle("on", +b.dataset.r <= v));
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest && e.target.closest("[data-rv-form]"); if (!f) return;
    e.preventDefault();
    const msg = f.querySelector("[data-rv-msg]"), name = rvName(f), text = f.querySelector("[data-rv-text]").value.trim(), rating = +(f.dataset.rating || 5);
    if (!name) { msg.textContent = "اكتب اسمك الأول والأخير"; f.querySelector("[data-rv-name]").focus(); return; }
    const btn = f.querySelector("[data-rv-send]"); btn.disabled = true; msg.textContent = "";
    try {
      const res = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pid: f.dataset.pid, name, text, rating }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "صار خطأ");
      f.innerHTML = `<div class="rv-thanks"><b>شكراً لرأيك! 🙏</b><p>${j.pending ? "رح يظهر تقييمك بعد ما نراجعه." : "تقييمك صار ظاهر."}</p></div>`;
    } catch (err) { msg.textContent = err.message; btn.disabled = false; }
  });
  window.KOApplyDesign = () => { if (S) applyDesign(); };
  function applyDesign() {
    const d = S.design, root = document.documentElement.style, kp = (document.documentElement.dataset.kp || "").split(" ");
    const dk = kp.includes("dark") || !!(window.KOFx && KOFx.isDark(d)); let dkBg = d.background;
    const ff = (f) => (f && f !== "system" ? `"${f}",` : "");
    root.setProperty("--red", d.primary); root.setProperty("--red-dark", shade(d.primary, -0.2));
    { // a very dark main colour (black) would vanish in dark mode: mark it so those blocks turn white there
      let L = 1; const hx = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(d.primary || "");
      if (hx) { const [r, g, b] = hx.slice(1).map((x) => parseInt(x, 16)); L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
      else try { const t = document.createElement("i"); t.style.color = d.primary || ""; t.style.display = "none"; document.documentElement.appendChild(t); const m = getComputedStyle(t).color.match(/\d+(\.\d+)?/g); t.remove(); if (m && m.length >= 3) L = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; } catch {}
      document.documentElement.toggleAttribute("data-pri-dark", L < 0.22); }
    root.setProperty("--ink", d.dark); root.setProperty("--paper", d.background);
    root.setProperty("--head", `${ff(d.headingFont)}system-ui,sans-serif`); root.setProperty("--head-w", +d.headingWeight || 700);
    root.setProperty("--body", `${ff(d.bodyFont)}system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif`); root.setProperty("--body-w", +d.bodyWeight || 400);
    root.setProperty("--logo-h", (+d.logoPx >= 20 && +d.logoPx <= 140 ? +d.logoPx : LOGO_H[d.logoSize] || 38) + "px");
    document.documentElement.setAttribute("data-logo-round", d.logoRound === false ? "off" : "on");
    window.__koIcon = d.appIcon192 || "";
    for (const [k, v] of Object.entries(shapeVars(d))) root.setProperty(k, v);
    const px = (v) => (v !== "" && v != null && +v >= 0 ? Math.min(160, +v) + "px" : "");
    if (px(d.secGap)) root.setProperty("--sec-gap", px(d.secGap)); else root.removeProperty("--sec-gap");
    if (px(d.afterSlider)) root.setProperty("--after-slider", px(d.afterSlider)); else root.removeProperty("--after-slider");
    LAY = layoutOf(d);
    for (const [k, v] of Object.entries(LAY)) document.documentElement.setAttribute("data-l-" + k, v);
    let tcs = themeColors(d); if (dk) [tcs, dkBg] = darkTc(d);
    for (const [k, v] of Object.entries(tcs)) root.setProperty("--c-" + k, v);
    root.setProperty("--paper", dk ? dkBg : d.background);
    for (const [k, v] of dk ? [] : [["headerBg", "hdr-bg"], ["headerText", "hdr-fg"], ["textColor", "text"], ["footerBg", "ftr-bg"], ["footerText", "ftr-fg"], ["heroBg", "hero-bg"], ["homeText", "home-text"], ["productText", "prod-text"], ["priceColor", "price-c"]]) {
      if (/^#[0-9a-f]{6}$/i.test(d[k] || "")) root.setProperty("--" + v, d[k]); else root.removeProperty("--" + v);
    }
    if (dk) for (const v of ["hdr-bg", "hdr-fg", "text", "ftr-bg", "ftr-fg", "hero-bg", "home-text", "prod-text", "price-c"]) root.removeProperty("--" + v);
    const fu = fontUrl(d);
    let fl = $("[data-headfont]");
    if (fu) { if (!fl) { fl = document.createElement("link"); fl.rel = "stylesheet"; fl.dataset.headfont = ""; document.head.appendChild(fl); } if (fl.getAttribute("href") !== fu) fl.href = fu; }
    const fav = d.appIcon192 || d.favicon; if (fav) { const ic = document.querySelector('link[rel="icon"]'); if (ic) { ic.href = fav; ic.type = "image/png"; } }
    if (d.appIcon192) { const ai = document.querySelector('link[rel="apple-touch-icon"]'); if (ai) ai.href = d.appIcon192; }
    document.querySelector('meta[name="theme-color"]').content = dk ? dkBg : d.dark;
    if (window.KOFx) KOFx.apply(d, dk);
    if (typeof renderBnav === "function" && RAW_READY) renderBnav(d);
    { const z = pzOf(), de = document.documentElement, zz = d.pz || {}, HXc = /^#[0-9a-f]{6}$/i;
      de.setAttribute("data-pz-lay", z.lay); de.setAttribute("data-pz-al", z.al); de.setAttribute("data-pz-old", z.old); de.setAttribute("data-pz-off", z.off); de.setAttribute("data-pz-lock", z.lock);
      const sv = (k, v) => (v ? root.setProperty(k, v) : root.removeProperty(k));
      { const cu = cuOf(); de.setAttribute("data-cu-pos", cu.pos); de.setAttribute("data-cu-old", cu.old ? "on" : "off"); const cs = +((d.cu || {}).size); sv("--cu-s", cs >= 30 && cs <= 100 ? cs / 100 : ""); }
      sv("--pz-ns", +zz.ns >= 70 && +zz.ns <= 180 ? +zz.ns / 100 : ""); sv("--pz-os", +zz.os >= 35 && +zz.os <= 100 ? +zz.os / 100 : "");
      sv("--pz-nc", HXc.test(zz.nc || "") ? zz.nc : ""); sv("--pz-oc", HXc.test(zz.oc || "") ? zz.oc : ""); sv("--pz-ob", HXc.test(zz.ob || "") ? zz.ob : ""); sv("--pz-of", HXc.test(zz.of || "") ? zz.of : ""); }
    { // product card (design.cd): name size/weight/lines/colour, price close to the name, luxury looks and hover motion
      const c = d.cd || {}, de = document.documentElement, st = de.style, HX = /^#[0-9a-f]{6}$/i, W = [400, 500, 600, 700, 800];
      const sv = (k, v) => (v === "" || v == null ? st.removeProperty(k) : st.setProperty(k, v)), flag = (a, on) => (on ? de.setAttribute(a, "") : de.removeAttribute(a));
      const ns = +c.nameSize >= 11 && +c.nameSize <= 26 ? +c.nameSize : 0; sv("--cd-ns", ns ? ns + "px" : ""); flag("data-cd-ns", ns);
      const nw = W.includes(+c.nameWeight) ? +c.nameWeight : 0; sv("--cd-nw", nw ? String(nw) : ""); flag("data-cd-nw", nw);
      sv("--cd-nc", HX.test(c.nameColor || "") ? c.nameColor : ""); flag("data-cd-nc", HX.test(c.nameColor || ""));
      de.setAttribute("data-cd-nl", [1, 2, 3].includes(+c.nameLines) ? String(+c.nameLines) : "");
      de.setAttribute("data-cd-near", c.near === false ? "off" : "on");
      sv("--cd-gap", (c.gap !== "" && c.gap != null && +c.gap >= 0 && +c.gap <= 30 ? +c.gap : 4) + "px");
      de.setAttribute("data-cd-na", ["start", "center"].includes(c.nameAlign) ? c.nameAlign : "");
      de.setAttribute("data-cd-look", ["luxe", "noir", "glass", "soft", "frame", "pure"].includes(c.look) ? c.look : "");
      de.setAttribute("data-cd-hov", ["lift", "shine", "zoom", "glow", "tilt", "reveal"].includes(c.hover) ? c.hover : "");
      sv("--cd-ac", HX.test(c.accent || "") ? c.accent : "");
      sv("--cd-r", c.radius !== "" && c.radius != null && +c.radius >= 0 && +c.radius <= 32 ? +c.radius + "px" : ""); flag("data-cd-r", c.radius !== "" && c.radius != null && +c.radius >= 0 && +c.radius <= 32);
    }
    { const g = pgOf(d), de = document.documentElement; de.setAttribute("data-pg-side", g.side); de.setAttribute("data-pg-th", g.thumbs); de.setAttribute("data-pg-ts", g.tsize); de.setAttribute("data-pg-ta", g.talign); de.setAttribute("data-pg-td", g.tdir); de.style.setProperty("--pg-ms", g.ms + "ms"); }
    document.documentElement.setAttribute("data-skin", /^[a-z]{3,12}$/.test(d.skin || "") ? d.skin : "none");
    renderTimer(d);
    document.querySelector('meta[name="description"]').content = C.seoDescription || "";
    const hx = String(tcs["hdr-bg"] || "").replace("#", ""), hdrDark = hx.length !== 6 || 0.299 * parseInt(hx.slice(0, 2), 16) + 0.587 * parseInt(hx.slice(2, 4), 16) + 0.114 * parseInt(hx.slice(4, 6), 16) < 140;
    // النسخة النهائية: «KO SPORT» متل كاربون؛ الـKO (ذهبي وأبيض، بلا خط حوالينو) ثابت بالليلي والنهاري، وSPORT أسود بالنهاري وأبيض بالليلي (CSS)
    const ksh = KSHADE[kp.find((x) => KSHADE[x]) || ""];
    const kpd = (kp.find((x) => /^kpd-/.test(x)) || "").slice(4), kwrap = kp.includes("klogo") && kp.some((x) => /^(kpv|kps|kpsh|kpd)-/.test(x)); // (v696) الكبسولة صارت حوالين الـKO وSPORT بس، والتنين جنبها أو فوقها أو جوّاها
    const kdc = (kp.find((x) => /^kdc-/.test(x)) || "kdc-gold").slice(4), kdn = (kp.find((x) => /^kdn-/.test(x)) || "").slice(4) || (kdc === "black" ? "white" : kdc); // بالليلي: لونو لحال (الأسود بيقلب أبيض إذا ما اخترت)
    const dsrc = (c) => `/assets/brand/${{ white: "ws-dragon-w", black: "ws-dragon" }[c] || "ws-dragon-g"}.webp?v=1`;
    const kdrag = kpd ? `<span class="kl-drag"><img class="kl-dd" src="${dsrc(kdc)}" alt="" width="40" height="40"><img class="kl-dn" src="${dsrc(kdn)}" alt="" width="40" height="40"></span>` : ""; // التنين بلا إطار، صورة للنهاري وصورة للّيلي
    const k3d = (kp.find((x) => /^k3d-/.test(x)) || "").slice(4); // (v700) KO ذهبي كامل 3D + SPORT 3D + إطار
    const logo3d = k3d ? `<span class="kl-3d f${k3d}"><img class="kl-ko3" src="/assets/brand/ko-gold.webp?v=1" alt="KO SPORT" width="78" height="34"><span class="kl-w3${k3d === "7" ? " sil" : ""}">SPORT</span></span>` : "";
    const logo0 = kp.includes("st-logo") ? STUDIO_LOGO : logo3d && kp.includes("klogo") ? logo3d : kp.includes("klogo") ? (ksh ? `<img class="kl-ko kl-day" src="/assets/brand/${ksh}.webp?v=5" alt="KO SPORT" width="64" height="28"><img class="kl-ko kl-night" src="/assets/brand/ko-mono.webp" alt="" width="64" height="28">` : `<img class="kl-ko" src="/assets/brand/ko-mono.webp" alt="KO SPORT" width="64" height="28">`) + `<span class="kl-w">SPORT</span>` : kp.includes("logo") ? `<img class="kl-ko" src="/assets/brand/${hdrDark ? "ko-mono" : "ko-mono-dark"}.webp" alt="KO SPORT" width="64" height="28"><span class="kl-w">SPORT</span>`
      : d.logoImage ? `<img src="${esc(d.logoImage)}" alt="${esc(C.name)}">`
      : `${d.logoText1 ? `<span class="logo-ko">${esc(d.logoText1)}</span>` : ""}<span class="logo-sport">${esc(d.logoText2)}</span>`;
    const logo = kwrap ? (kpd === "above" ? `${kdrag}<span class="kl-cap">${logo0}</span>` : kpd === "below" ? `<span class="kl-cap">${logo0}</span>${kdrag}` : kpd === "in" ? `<span class="kl-cap">${kdrag}${logo0}</span>` : kpd === "inend" ? `<span class="kl-cap">${logo0}${kdrag}</span>` : kpd === "end" ? `<span class="kl-cap">${logo0}</span>${kdrag}` : `${kdrag}<span class="kl-cap">${logo0}</span>`) : logo0;
    document.querySelectorAll("[data-logo]").forEach((el) => { el.innerHTML = logo; });
    try { stLogoOffsets(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(stLogoOffsets); } catch {}
    kthSnap();
    const an = $("[data-announce]"), text = C.announcement || (PREVIEW && (d.announceOn ?? true) ? "✍️ اكتب نص شريط التنبيهات من لوحة التحكم" : "");
    let closed = false; try { closed = !PREVIEW && localStorage.getItem("ko_ann_closed") === text; } catch {}
    const show = !!text && (d.announceOn ?? true) && !(d.announceClosable && closed);
    an.innerHTML = show ? `<span>${esc(text)}</span>${d.announceClosable ? '<button class="ann-x" data-ann-close aria-label="إغلاق">✕</button>' : ""}` : "";
    an.hidden = !show;
    // (14/12/2026) صاحب المتجر: «الجملة تحت قيّمنا على جوجل شلها» ← (v845) انشالت من index.html كمان؛ شركات الشحن صارت سطر تحت العنوان ([data-ship])
  }


  // ---------- data ----------
  const getJSON = (u) => fetch(u, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  // Settings + products load in parallel; the last copy is kept on the device so repeat visits render instantly.
  async function fetchFresh() {
    const _t = "&_t=" + Date.now();
    // the page head already started both requests (window.__koF): use them instead of asking twice
    const early = window.__koF; window.__koF = null;
    let [st, data] = await Promise.all(early && early.length === 2 ? early : [getJSON("/api/settings?r=1" + _t), getJSON("/api/products?r=1" + _t)]);
    // (v845) إذا النت خانّا: منعيد المحاولة مرتين، وبعدها المحفوظ بهالجهاز. قبل كان يطلع ملف منتجات قديم من تشرين الأول بأسعار قديمة
    for (let i = 0; i < 2 && (!st || !st.store || !Array.isArray(data)); i++) {
      await new Promise((r) => setTimeout(r, 900 * (i + 1)));
      const t = "&_t=" + Date.now(); [st, data] = await Promise.all([st && st.store ? st : getJSON("/api/settings?r=1" + t), Array.isArray(data) ? data : getJSON("/api/products?r=1" + t)]);
    }
    if (!st || !st.store) st = window.__koSnap;
    if (!Array.isArray(data)) { try { data = JSON.parse(localStorage.getItem("ko_snap_products")); } catch {} }
    if (!st || !st.store || !Array.isArray(data)) throw new Error("load");
    return [st, data];
  }
  function setData(st, data) {
    if (!acct() && data.some((p) => p.price != null)) data = data.map(({ price, ...o }) => o); // نسخة قديمة محفوظة بالجهاز من وقت ما كان داخل
    NOPR = data.length > 0 && data.every((p) => p.price == null);
    if (NOPR && acct()) setTimeout(needPr, 0);
    useSettings(st);
    applyDesign();
    products = data.filter((p) => !p.hidden && !(S.design.hideOutOfStock && !p.inStock));
    if (nui()) for (const p of products) p.name = fixAr(p.name); // (14/12/2026، معاينة) الهمزات وكتابة الماركة بأسماء المنتجات
    byId = new Map(products.map((p) => [p.id, p]));
    const m = new Map();
    for (const p of products) {
      for (const c of [p.category, ...(p.also || [])]) {
        if (!m.has(c)) m.set(c, { name: c, count: 0, image: "", pool: [] });
        const e = m.get(c); e.count++;
        if (p.inStock && !p.sold && p.image) e.pool.push(p.image); // full photo (the thumb is too small for a big section tile)
      }
    }
    cats = [...m.values()];
    // each section's photo = one of its products that is in stock, picked at random and changed every day (Damascus date);
    // the owner's own section photo is used only when nothing in the section is in stock
    const day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
    const pick = (k, n) => { let h = 2166136261; for (const ch of k) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % n; };
    for (const c of cats) { c.image = c.pool.length ? c.pool[pick(c.name + "|" + day, c.pool.length)] : (catMeta(c.name).image || ""); delete c.pool; }
    // a product that got a cleaner address: carts and «seen lately» made before still find it
    const alias = new Map(); for (const p of products) for (const a of p.aliases || []) if (!byId.has(a)) alias.set(a, p.id);
    if (alias.size) { cart = cart.map((l) => (alias.has(l.id) ? { ...l, id: alias.get(l.id) } : l)); try { const r = store.get("ko_recent", []); if (r.some((i) => alias.has(i))) store.set("ko_recent", [...new Set(r.map((i) => alias.get(i) || i))]); } catch {} }
    cart = cart.filter((l) => byId.has(l.id) || (/^ws:/.test(l.id) && l.wsp));
    saveCart();
  }

  // ---------- (v882) زر الإعجاب للمنتجات (صاحب المتجر 28/12/2026) ----------
  // الكبسة بتبيّن فوراً من الجهاز (ko_lk)، والسيرفر بياخدها بالخلفية (/api/like). إذا كان بلا نت بتضل ناطرة (ko_lkq) وبتنبعت بأول فتحة فيها نت. العدد (p.lk) جاي مع المنتجات، بلا أي طلب زيادة
  let LK = null; const lkT = {}, lkSet = () => LK || (LK = new Set(store.get("ko_lk", []) || []));
  const lkN = (p) => { const n = Math.max(+p.lk || 0, lkSet().has(p.id) ? 1 : 0); return n > 999 ? "999+" : n || ""; };
  const lkH = (p) => { const on = lkSet().has(p.id); return `<div class="lk-r"><button type="button" class="lk${on ? " on" : ""}" data-lk="${esc(p.id)}" aria-pressed="${on}">${ICON.heart}<span>عجبني</span><b>${lkN(p)}</b></button></div>`; }; // بصفحة المنتج بس، تحت الصورة (صاحب المتجر 28/12/2026)
  function lkGo(id) {
    const p = byId.get(id), s = lkSet(); if (!p) return; const on = !s.has(id);
    if (on) s.add(id); else s.delete(id); p.lk = Math.max(0, (+p.lk || 0) + (on ? 1 : -1)); store.set("ko_lk", [...s].slice(-600));
    document.querySelectorAll("[data-lk]").forEach((b) => { if (b.dataset.lk !== id) return; b.classList.toggle("on", on); b.classList.toggle("pop", on); b.setAttribute("aria-pressed", on); b.querySelector("b").textContent = lkN(p); });
    store.set("ko_lkq", { ...store.get("ko_lkq", {}), [id]: on ? 1 : 0 }); clearTimeout(lkT[id]); lkT[id] = setTimeout(lkSend, 600);
  }
  async function lkSend() {
    let d = store.get("ko_lkd", ""); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); store.set("ko_lkd", d); }
    const A = acct();
    for (const [id, on] of Object.entries(store.get("ko_lkq", {}))) {
      try { const r = await fetch("/api/like", { method: "POST", keepalive: true, headers: { "content-type": "application/json", ...(A ? { authorization: "Bearer " + A.token } : {}) }, body: JSON.stringify({ id, on, d }) }); if (r.status === 429 || r.status >= 500) return; } catch { return; }
      const q = store.get("ko_lkq", {}); if (q[id] === on) { delete q[id]; store.set("ko_lkq", q); }
    }
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-lk]"); if (b) lkGo(b.dataset.lk); });
  setTimeout(() => { if (Object.keys(store.get("ko_lkq", {})).length) lkSend(); }, 6000);

  // ---------- views ----------
  function card(p) {
    const needsOpt = (p.options || []).length > 0;
    // a plain badge text stays on the photo; a discount sits next to the price; sold-out shows «خالصة» and no discount
    const cb = S.design.cardBadge || "", isDiscText = /[%٪]/.test(cb) || !!discBadge(p);
    const promo = p.inStock && cb && !isDiscText ? `<span class="promo">${ICON.ticket}${esc(cb)}</span>` : "";
    const np = p.price == null; // (v845) بلا سعر: زائر ما سجّل
    return `<article class="card${p.inStock ? "" : " out"}" data-pid="${esc(p.id)}">
      ${promo}
      ${ownEdit() ? `<button type="button" class="own-st ${p.inStock ? "in" : "out"}" data-ownst="${esc(p.id)}">${p.inStock ? "✅ موجود" : "⛔ خالص"}</button>` : ""}
      <a class="pic" href="#/p/${encodeURIComponent(p.id)}"><img loading="lazy" decoding="async" width="360" height="360" src="${esc(imgW(p.image || p.thumb, 360))}"${imgSet(p.image || p.thumb, CARD_W, CARD_SIZES)} alt="${esc(p.name)}">${p.inStock ? "" : '<span class="out-stamp">خالص</span>'}</a>
      <div class="body">
        <a class="name" href="#/p/${encodeURIComponent(p.id)}">${esc(p.name)}</a>
        ${stars(p.rt)}
        <div class="foot-row${np ? " gp-row" : ""}">
          ${np ? (acct() ? `<span class="price-box"><span class="price">${PR_WAIT}</span></span>` : p.inStock ? `${gpOff(p) ? `<span class="price-box">${gpOff(p)}</span>` : ""}${gpBtn(p.id, "add gp")}` : "") : `<span class="price-box">${p.inStock ? offH(p) : ""}<span class="price">${p.inStock ? priceH(p) : money(p.price)}</span></span>`}
          ${np ? "" : p.inStock ? (needsOpt
            ? `<a class="add" href="#/p/${encodeURIComponent(p.id)}"><span class="t1">اختار</span><span class="t2">حدد اختيارك</span></a>`
            : `<button class="add" data-add="${esc(p.id)}" aria-label="أضف للسلة">${ICON.cart}<span class="t1">+ للسلة</span><span class="t2">أضف إلى السلّة</span></button>`) : ""}
        </div>
        ${!np && p.inStock && S.design.buyNow ? (needsOpt
          ? `<a class="buy-now" href="#/p/${encodeURIComponent(p.id)}">اشتري الآن</a>`
          : `<button class="buy-now" data-buynow="${esc(p.id)}">اشتري الآن</button>`) : ""}
      </div>
    </article>`;
  }
  // (v850) كروت أول شاشة: صورها بتنطلب فوراً وبتبيّن دغري بلا تأثير الظهور (كان يأخّرها نص ثانية)
  const TOPN = innerWidth < 700 ? 4 : 5, cards = (L) => { const top = window.scrollY < 300; return L.map((p, i) => (top && i < TOPN ? card(p).replace('<img loading="lazy"', '<img loading="eager" fetchpriority="high" data-nofx').replace('sizes="auto, (max-width:640px) 48vw,', 'sizes="(max-width:640px) 45vw,') : card(p))).join(""); };
  const sortStock = (a, b) => (b.inStock - a.inStock);
  // the same shuffle for everyone all day (Damascus date), a different one tomorrow
  function dailyShuffle(list, salt) {
    // صاحب المتجر (16 تشرين التاني 2026): الترتيب بيتغيّر كل 6 ساعات (بتوقيت سوريا)، وبيضل نفسو خلال الـ 6 ساعات
    const day = String(Math.floor((Date.now() + 3 * 3600e3) / (6 * 3600e3)));
    let h = 2166136261; for (const ch of day + "|" + (salt || "")) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const rnd = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function groupOf(c) { return C.groups.find((g) => g.cats.includes(c)); }
  // the order the owner drags into place in the collection editor (design.catMeta[cat].order).
  // Sorting happens BEFORE any slice, so hand-picked items actually make it into a short row.
  function orderBy(items, cats) {
    const ix = new Map();
    for (const c of cats || []) for (const id of catMeta(c).order || []) if (!ix.has(id)) ix.set(id, ix.size);
    if (!ix.size) return items;
    return items.slice().sort((a, b) => (ix.has(a.id) ? ix.get(a.id) : 1e6) - (ix.has(b.id) ? ix.get(b.id) : 1e6));
  }

  // ---------- home page: sections chosen in the dashboard ----------
  function slideHtml(sl, first, defer) {
    const al = ["start", "center", "end"].includes(sl.align) ? sl.align : "center";
    const size = Math.min(30, Math.max(14, +sl.size || 18));
    const btn = (b, cls) => (b && b.text ? `<a class="btn ${cls}" href="${esc(b.link || "#/all")}">${esc(b.text)}</a>` : "");
    return `<div class="slide" data-align="${al}" style="--tc:${esc(sl.color || "#ffffff")};--ts:${size}px">` +
      // (16/12/2026) defer: صورة الشريحة ما بتنزل لحتى يقرّب دورها (startSlider ← warm)، بدل ما تنزل كل الشرايح سوا بأول ثانية
      (sl.img ? `<picture><source media="(max-width:640px)" ${defer ? "data-" : ""}srcset="${esc(imgW(sl.imgMobile || sl.img, 828))}"><img ${defer ? "data-" : ""}src="${esc(imgW(sl.img, 1280))}" alt="${esc(sl.title || "")}" width="1600" height="500" ${first ? 'fetchpriority="high" data-nofx' : 'loading="lazy" decoding="async"'}></picture>` : "") +
      `<div class="sl-text">${sl.title ? `<h2>${esc(sl.title)}</h2>` : ""}${sl.subtitle ? `<p>${esc(sl.subtitle)}</p>` : ""}<div class="sl-btns">${btn(sl.btn1, "btn-red")}${btn(sl.btn2, "btn-light")}</div></div></div>`;
  }
  const HERO_FX = ["fade", "zoom", "blur", "wipe", "dip", "slide", "flip", "rise", "circle", "spin", "split", "xfade"], HERO_SH = ["theme", "full", "round", "curve", "peek"];
  function classicHero() {
    const d = S.design;
    return `<section class="hero${d.heroImage ? " has-img" : ""}"${d.heroImage ? ` style="background-image:url('${esc(d.heroImage)}')"` : ""}>
      <h1>${esc(d.heroTitle)}</h1><p>${esc(d.heroText)}</p>
      ${d.showHeroStats ? `<div class="hero-stats"><div><b>${cats.length}</b>قسم</div><div><b>${govCount(govList())}</b>محافظة توصيل</div></div>` : ""}
    </section>`;
  }
  // ---------- conversion helpers (all real data: the cart, the shipping threshold, the owner's own texts) ----------
  const CV = () => (S.design && S.design.conv) || {};
  const trustH = () => { const c = CV(), it = (c.trustItems || []).filter((x) => x && x.t); return c.trust && it.length ? `<ul class="conv-trust">${it.slice(0, 6).map((x) => `<li><span>${esc(x.i || "✔")}</span>${esc(x.t)}</li>`).join("")}</ul>` : ""; };
  const shipBarH = (sub) => {
    const fo = Number((S.delivery || {}).freeOver) || (PREVIEW ? Math.max(50, Math.ceil(sub * 1.6)) : 0); if (!fo || !CV().shipBar) return "";
    const ok = sub >= fo;
    return `<div class="conv-ship${ok ? " ok" : ""}"><div class="cs-t">${ok ? "🎉 توصيلك مجاني!" : `🚚 ضيف بـ <b>${money(fo - sub)}</b> كمان وبيصير التوصيل مجاني`}</div><i><em style="width:${Math.min(100, Math.round((sub / fo) * 100))}%"></em></i></div>`;
  };
  // (v551) «كمّل عدّتك» بالسلة (صاحب المتجر 6/12/2026): 2–3 أغراض بتكمّل يلي بالسلة (قفازات ← باندج وواقية أسنان وحبل…)، بتنضاف بكبسة.
  // كلو بالجهاز من المنتجات المحمّلة أصلاً (بلا أي طلب للسيرفر)، وبيطلع بس بصفحة السلة. بينطفى من اللوحة (design.conv.kit = false).
  // نوع كل منتج من اسمو (وإذا ما عرفنا، من قسمو). لتصليح نوع أو إضافة نوع: KIT_T، ولشو بيمشي مع شو: KIT_R
  const KIT_T = [
    ["gkspray", /بخاخ|سبراي|spray/], // بخاخ لاصق لكفوف الحراسة
    ["gk", /(كف|كفوف|قفاز(ات)?) (ال)?(حارس|حراسه)|حارس (ال)?مرمي/], // كفوف حارس المرمى (قبل كفوف الجيم وكرة القدم)
    ["acc", /حزام (ال)?كاحل|مقياس|خلاط|ميزان|قناع|مسند بايسبس|لوح خطه|مؤقت|تايمر|ميداليه|واقي (ال)?كوع/], // إكسسوارات ما إلها شي بيمشي معها
    ["gbox", /قفاز(ات)? ?(ملاكمه|بوكس)|boxing ?glove/],
    ["gmma", /قفاز(ات)? ?mma|mma ?glove/],
    ["wrap", /باندج|لفاف(ات|ه)? (اليد|يد|ملاكمه)|hand ?wrap/],
    ["mouth", /واقي(ه)? (ال)?اسنان|mouth ?guard/],
    ["head", /واقي(ه)? (ال)?راس|head ?guard/],
    ["shin", /واقي(ه)? (ال)?(قصبه|ساق)|shin ?guard/],
    ["groin", /واقي(ه)? (ال)?مقتل|groin/],
    ["bag", /كيس (ملاكمه|لكم)|دبل ?باغ|double ?end|punching ?bag/],
    ["pads", /بادل|تار(غ|ج)ت|درع (ال)?لكم|وساده (ركل|لكم)|ادوات مدرب|focus ?mitt|kick ?pad/],
    ["rope", /حبل (ال)?قفز|حبل نط|jump ?rope/],
    ["shorts", /شورت/],
    ["shoes", /حذاء (مصارعه|ملاكمه)|بوط (مصارعه|ملاكمه)/],
    ["back", /حزام (ال)?ظهر|weight ?belt|lifting ?belt/],
    ["mabelt", /حزام (احمر|ازرق|اسود|اصفر|اخضر|بني|ابيض|برتقالي|بنفسجي|كاراتيه|تايكواندو|جودو)|احزمه/],
    ["suit", /بدله (جودو|كاراتيه|تايكواندو|جو ?جيتسو|جيو ?جيتسو|جيوجتسو|جوجتسو)|كيمونو|دوبوك|كيت تايكواندو/],
    ["gymg", /كفوف (ال)?جيم|كف (ال)?جيم|كف gng|gym ?glove/],
    ["straps", /سترابس|straps?\b/],
    ["grip", /هاند ?غريب|hand ?grip|قوس تمرين المعصم|فات ?غريب|fat ?grip|تقويه الساعد|grip ?kit/],
    ["chalk", /مغنيزوم|مغنيسيوم|مغنيزيوم|chalk/],
    ["shaker", /شيكر|مطره|زمزميه|shaker/],
    ["protein", /بروتين|whey/],
    ["support", /مشد|knee/],
    ["band", /مطاط/],
    ["cali", /حلقات جمباز|عقله|متوازي|باراليت|parallet|كالستنكس/],
    ["weights", /دامبل|دمبل|دنبل|طاره|طارات|اوزان|كيتل|dumbbell|kettlebell/],
    ["pump", /منفاخ|نفاخ/], // قبل الكرات: «منفاخ كرة قدم» منفاخ مو كرة
    ["ball", /كر(ه|ات) قدم|football|soccer/],
    ["bball", /كر(ه|ات) سله|basketball/],
    ["goggles", /نظار(ات|ه)/],
    ["swcap", /(طاقيه|قبعه|غطاء راس) (ال)?سباحه|swim ?cap/],
    ["plug", /سداد(ه|ات)/],
    ["ppbat", /مضرب (ال)?(بينغ|بينج|طاوله|ping)/],
    ["ppball", /كر(ات|ه) (ال)?(بينغ|بينج|طاوله|ping)/],
    ["bdrack", /مضرب (ال)?(ريشه|طايره|badminton)/],
    ["tbat", /مضرب (ال)?تنس|مضارب (ال)?تنس|tennis ?racket/],
    ["tball", /كر(ات|ه) (ال)?تنس|tennis ?ball/],
    ["shuttle", /ريشه|ريش طايره|shuttle/],
  ];
  const KIT_R = {
    gbox: ["wrap", "mouth", "rope", "head", "shorts"], gmma: ["mouth", "shin", "shorts", "wrap"], wrap: ["gbox", "mouth", "rope"],
    mouth: ["wrap", "head", "groin"], head: ["mouth", "gbox", "groin"], shin: ["mouth", "groin", "shorts"], groin: ["mouth", "shin", "head"],
    shorts: ["wrap", "mouth", "gbox"], shoes: ["shorts", "mouth", "wrap"], bag: ["gbox", "wrap", "rope"], pads: ["gbox", "wrap", "mouth"], rope: ["wrap", "shaker", "gbox"],
    suit: ["mabelt", "mouth"], mabelt: ["suit", "mouth"],
    weights: ["gymg", "straps", "back", "chalk", "shaker"], gymg: ["straps", "shaker", "back"], straps: ["gymg", "back", "chalk"], back: ["straps", "gymg", "support"],
    grip: ["straps", "chalk", "gymg"], chalk: ["straps", "gymg", "grip"], shaker: ["protein", "gymg", "straps"], protein: ["shaker", "gymg"], support: ["back", "straps", "gymg"], band: ["rope", "shaker", "gymg"], cali: ["band", "chalk", "gymg"],
    ball: ["gk", "pump", "shaker"], gk: ["gkspray", "ball", "shaker"], gkspray: ["gk", "ball"], bball: ["pump", "shaker"],
    goggles: ["swcap", "plug"], swcap: ["goggles", "plug"], plug: ["goggles", "swcap"], ppbat: ["ppball"], ppball: ["ppbat"], bdrack: ["shuttle"], shuttle: ["bdrack"], tbat: ["tball"], tball: ["tbat"],
  };
  const KIT_TC = new WeakMap();
  const kitType = (p) => {
    if (KIT_TC.has(p)) return KIT_TC.get(p);
    const a = norm(p.name), b = norm(p.category); let t = null;
    for (const [k, re] of KIT_T) if (re.test(a)) { t = k; break; }
    if (!t) for (const [k, re] of KIT_T) if (re.test(b)) { t = k; break; }
    KIT_TC.set(p, t); return t;
  };
  const kitKid = (p) => /ولادي|اطفال|للصغار/.test(norm(p.name)); // غراض الولاد بتنقترح بس مع غراض ولاد
  const kitBrands = (p) => (String(p.name || "").match(/[A-Za-z]{3,}/g) || []).map((x) => x.toLowerCase()).filter((x) => !["mma", "ufc", "pro", "new", "the", "and", "for", "set"].includes(x));
  function kitPicks(lines, max) {
    const retail = lines.filter((l) => l.p && !l.p.ws);
    if (!retail.length) return [];
    const inCart = new Set(retail.map((l) => l.p.id)), have = new Set(retail.map((l) => kitType(l.p)).filter(Boolean));
    // الغرض الأغلى بالسلة هو الأساس، وبعدين الباقي بالدور
    const lists = retail.slice().sort((a, b) => b.p.price * b.qty - a.p.price * a.qty).map((l) => (KIT_R[kitType(l.p)] || []).filter((t) => !have.has(t)).map((t) => [t, l.p]));
    const want = [];
    for (let i = 0; i < 6; i++) for (const L of lists) if (L[i] && !want.some((w) => w[0] === L[i][0])) want.push(L[i]);
    const out = [];
    for (const [t, src] of want) {
      if (out.length >= max) break;
      const bs = new Set(kitBrands(src)), kid = kitKid(src); let best = null, top = -1;
      for (const p of products) {
        if (!p.inStock || inCart.has(p.id) || out.includes(p) || !(+p.price > 0) || kitType(p) !== t || (kitKid(p) && !kid)) continue;
        const sc = (+p.sold || 0) + (bs.size && kitBrands(p).some((x) => bs.has(x)) ? 1000 : 0) + (kid && kitKid(p) ? 2000 : 0) + (p.price <= src.price ? 50 : 0) + (p.image || p.thumb ? 5 : 0);
        if (sc > top) { top = sc; best = p; }
      }
      if (best) out.push(best);
    }
    return out;
  }
  function upsellH(lines) {
    try {
      if (CV().kit === false) return "";
      const items = kitPicks(lines, 3);
      if (!items.length) return "";
      return `<section class="conv-up kit"><h3>كمّل عدّتك 👌</h3><p class="kit-sub">أغراض بتمشي مع يلي بسلّتك، بتنضاف بكبسة.</p><div>${items.map((p) => `<div class="cu-i"><a href="#/p/${encodeURIComponent(p.id)}" aria-label="${esc(p.name)}"><img loading="lazy" decoding="async" width="300" height="300" src="${esc(imgW(p.thumb || p.image, 240))}" alt=""></a><b>${esc(p.name)}</b><span class="kit-pr">${money(netPrice(p))}${prodPct(p) ? ` <s>${money(p.price)}</s>` : ""}</span><button type="button" data-up="${esc(p.id)}">+ أضف</button></div>`).join("")}</div></section>`;
    } catch { return ""; } // أي غلط هون ما بيخرّب السلة: القسم بيختفي بس
  }
  // ===== (14/12/2026) التحسينات يلي وافق عليها صاحب المتجر (معاينة لحسابو بس، nui()) =====
  const carShort = (n) => String(n || "").replace(/^شركة\s+/, "").replace(/\s+للشحن$/, "").trim();
  const hasDoor = () => ((S.shipping && S.shipping.carriers) || []).some((c) => c.on !== false && c.type === "door");
  // أسعار الشحن من إعدادات الشركات نفسها: «القدموس $1، مسارات والعودة $2» (بتتحدّث لحالها إذا تغيّرت الأسعار)
  function shipParts() {
    const by = new Map();
    for (const c of (S.shipping && S.shipping.carriers) || []) {
      if (c.on === false || c.type === "door") continue;
      const t = String(c.feeText || "").trim(), v = t ? null : flatOf(c) ?? (c.flatFee === undefined && c.id === "qadmous" ? 1 : null), k = t || (v == null ? "" : money(v));
      if (!k) continue;
      if (!by.has(k)) by.set(k, { n: [], v: v == null ? 1e9 : v });
      by.get(k).n.push(carShort(c.name)); by.get(k).o = Math.min(by.get(k).o ?? 9, ["qadmous", "masarat", "awda"].indexOf(c.id) + 1 || 9);
    }
    return [...by.entries()].sort((a, b) => a[1].v - b[1].v).map(([k, x]) => `${x.n.sort((a, b) => (/مسارات/.test(a) ? 0 : 1) - (/مسارات/.test(b) ? 0 : 1)).join(" و")} ${k}`);
  }
  function shipNote() { const ps = shipParts(); return ps.length ? `${hasDoor() ? "التوصيل داخل دمشق لباب البيت، وشحن لباقي" : "شحن لكل"} المحافظات: ${ps.join("، ")}.` : ""; }
  // (8) فقرة القسم: سطرين و«اقرا أكتر» (بيبيّن الزر بس إذا النص أطول من سطرين)
  function lhCheck() { const t = app.querySelector("[data-lh]"), b = app.querySelector("[data-lh-more]"); if (t && b) b.hidden = !(t.scrollHeight > t.clientHeight + 2); }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-lh-more]"); if (!b) return; const t = b.previousElementSibling; if (!t) return; const o = t.classList.toggle("open"); b.textContent = o ? "أقل" : "اقرا أكتر"; });
  // (6) الطقوم (14/12/2026، صاحب المتجر): «اعمل طقوم تحت كل منتج بين 3-5 منتجات على جميع الأقسام، ونوّع بالباندج وواقي الأسنان»، و«حسم العدّة 10% كامل».
  // كل طقم = أقسام بتكمّل بعض (أولها الأساسي). أي 3 أقسام أو أكتر من نفس الطقم بالسلة = حسم 10% على قطعها كاملة (شامل الحسم العام: part بتنتقل من سطر الحسم العام).
  // نفس التعريف والحساب حرفياً بالسيرفر (SETS + setsCalc بـ _worker.js). القطع يلي بتطلع بالطقم بتتغيّر من منتج لمنتج ومن يوم ليوم.
  // (16/12/2026) صاحب المتجر: «شيل طقوم العروض» — مطفية لكل الناس (الزبون وصاحب المتجر). SETS_ON بالسيرفر كمان.
  const SETS_ON = false;
  const SETS_PCT = 10;
  const SETS = [
    { id: "box", name: "طقم الملاكمة", cats: ["قفازات ملاكمة", "باندج", "واقية اسنان", "واقية راس", "حبل قفز", "شورتات"] },
    { id: "mma", name: "طقم الـ MMA", cats: ["قفاز MMA", "واقية قصبة", "واقية اسنان", "شورتات", "باندج", "واقية مقتل"] },
    { id: "coach", name: "طقم المدرّب", cats: ["ادوات مدرب", "قفازات ملاكمة", "باندج", "حبل قفز"] },
    { id: "gym", name: "طقم الجيم", cats: ["كفوف جيم", "سترابس", "حزام ظهر", "شيكرات", "مشدات", "ملابس تمرين"] },
    { id: "wts", name: "طقم الأوزان", cats: ["أوزان", "كفوف جيم", "حزام ظهر", "مشدات", "سترابس"] },
    { id: "home", name: "طقم اللياقة بالبيت", cats: ["مطاط مقاومة", "حبل قفز", "هاند غريب", "معدات تمرين", "شيكرات"] },
    { id: "cal", name: "طقم الكالستنكس", cats: ["ادوات كالستنكس", "مطاط مقاومة", "كفوف جيم", "مشدات", "شيكرات"] },
    { id: "belt", name: "طقم الفنون القتالية", cats: ["أحزمة", "واقية قصبة", "واقية اسنان", "شورتات", "ملابس تمرين"] },
    { id: "foot", name: "طقم الملعب", cats: ["كرات قدم", "ملابس تمرين", "مشدات", "شيكرات", "اكسسوارات متنوعة"] },
    { id: "bask", name: "طقم السلة", cats: ["كرة سلة", "ملابس تمرين", "مشدات", "شيكرات", "اكسسوارات متنوعة"] },
    { id: "rack", name: "طقم المضرب", cats: ["ادوات كرة المضرب", "ملابس تمرين", "مشدات", "شيكرات", "اكسسوارات متنوعة"] },
    { id: "swim", name: "طقم السباحة", cats: ["ادوات سباحة", "اكسسوارات متنوعة", "ملابس تمرين", "شيكرات"] },
    { id: "skate", name: "طقم التزلج", cats: ["ادوات تزلج", "مشدات", "اكسسوارات متنوعة", "ملابس تمرين"] },
    { id: "more", name: "طقم الرياضي", cats: ["منتجات أخرى", "اكسسوارات متنوعة", "شيكرات", "ملابس تمرين"] },
  ];
  function setsCalc(units, D) {
    const inC = (u, c) => u.category === c || (u.also || []).includes(c);
    const covers = (d, u) => (d.scope === "cats" ? (d.cats || []).some((c) => inC(u, c)) : d.scope === "products" ? (d.pids || []).includes(u.id) : true);
    const used = new Set(), found = [];
    for (let r = 0; r < 4; r++) {
      let best = null;
      for (const f of SETS) {
        const here = new Set(), pick = [];
        for (const c of f.cats) {
          let bi = -1, bp = -1;
          units.forEach((u, i) => { if (used.has(i) || here.has(i) || !inC(u, c)) return; if ((+u.price || 0) > bp) { bp = +u.price || 0; bi = i; } });
          if (bi >= 0) { here.add(bi); pick.push(bi); }
        }
        if (pick.length < 3) continue;
        const top = pick.sort((a, b) => (+units[b].price || 0) - (+units[a].price || 0)).slice(0, 5), base = top.reduce((a, i) => a + (+units[i].price || 0), 0);
        if (!best || base > best.base) best = { f, top, base };
      }
      if (!best) break;
      best.top.forEach((i) => used.add(i)); found.push(best);
    }
    if (!found.length) return null;
    const base = found.reduce((a, x) => a + x.base, 0), full = Math.round(base * SETS_PCT) / 100;
    const inD = D ? found.reduce((a, x) => a + x.top.reduce((t, i) => t + (covers(D, units[i]) ? ((+units[i].price || 0) * Math.min(100, +D.value || 0)) / 100 : 0), 0), 0) : 0;
    const part = Math.min(full, Math.round(inD * 100) / 100);
    return { name: found.map((x) => x.f.name).join(" + "), pct: SETS_PCT, full, part, amount: Math.round((full - part) * 100) / 100, ids: [...used].map((i) => units[i].id) };
  }
  function bundleCalc(lines, disc) {
    if (!SETS_ON || !nui()) return null;
    const D = disc && !disc.code && (S.discounts || []).find((x) => x.id === disc.id && x.kind === "percent");
    const units = []; for (const l of lines) { if (!l.p || l.p.ws || !l.p.inStock) continue; for (let q = 0; q < l.qty; q++) units.push(l.p); }
    return setsCalc(units, D || null);
  }
  const setHash = (t) => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const setDay = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  // قطعة لقسم بالطقم: متوفرة، نفس الماركة أحسن، وبلا قياسات أحسن شوي، وفيها عشوائية (بتتغيّر من منتج لمنتج ومن يوم ليوم) لحتى ما تطلع دايماً نفس القطعة
  function setPick(cat, ref, seed, not) {
    const bs = new Set(ref ? kitBrands(ref) : []); let best = null, top = -1;
    for (const x of products) {
      if (!x.inStock || x.ws || !(+x.price > 0) || !inCat(x, cat) || (not && not.has(x.id))) continue;
      const sc = (bs.size && kitBrands(x).some((y) => bs.has(y)) ? 40 : 0) + ((x.options || []).length ? 0 : 15) + Math.min(20, +x.sold || 0) + (x.image || x.thumb ? 5 : 0) + setHash(seed + "|" + x.id) * 60;
      if (sc > top) { top = sc; best = x; }
    }
    return best;
  }
  // الطقم حسب القسم الأساسي للمنتج أول شي (مثلاً حلقات الجمباز قسمها كالستنكس ومضافة كمان لمطاط المقاومة → طقم الكالستنكس)
  const setOf = (p) => SETS.find((f) => f.cats[0] === p.category) || SETS.find((f) => inCat(p, f.cats[0])) || SETS.find((f) => f.cats.includes(p.category)) || SETS.find((f) => f.cats.some((c) => inCat(p, c)));
  function setFor(p) {
    const f = setOf(p); if (!f) return null;
    const mine = f.cats.includes(p.category) ? p.category : f.cats.find((c) => inCat(p, c)), seed = p.id + "|" + setDay(), items = [[p, mine === "منتجات أخرى" ? "هالمنتج" : catLabel(mine)]], not = new Set([p.id]);
    for (const c of f.cats) {
      if (items.length >= 5) break;
      if (inCat(p, c)) continue;
      const x = setPick(c, p, seed + "|" + c, not); if (x) { items.push([x, catLabel(c)]); not.add(x.id); }
    }
    return items.length >= 3 ? { f, items } : null;
  }
  const bunItemsH = (list) => `<div class="bun-items n${list.length}">${list.map(([x, lab], i) => `${i ? '<span class="bun-plus" aria-hidden="true">+</span>' : ""}<a class="bun-i" href="#/p/${encodeURIComponent(x.id)}"><img loading="lazy" decoding="async" width="150" height="150" src="${esc(imgW(x.thumb || x.image, 300))}" alt="${esc(x.name)}"><small>${esc(lab)}</small></a>`).join("")}</div>`;
  function bundleBoxH(p) {
    if (!SETS_ON || !nui() || !p || !p.inStock || p.ws) return "";
    const st = setFor(p); if (!st) return "";
    const full = st.items.reduce((a, [x]) => a + (+x.price || 0), 0), pay = Math.round(full * (100 - SETS_PCT)) / 100;
    return `<section class="bun"><div class="bun-h"><b>🎁 ${esc(st.f.name)}</b><small>خدهن سوا وخود حسم ${SETS_PCT}% على الطقم كامل</small></div>${bunItemsH(st.items)}
      <div class="bun-pr"><span>سعر الطقم</span><b>${money(pay)}</b><s>${money(full)}</s></div><button type="button" class="btn btn-black wide" data-bun-add="${esc(st.items.map(([x]) => x.id).join("|"))}">🎁 أضف الطقم للسلّة</button></section>`;
  }
  // بالسلة: إذا عندو قسم أو تنين من طقم، منقترح قطع لحتى يصيرو 3 ويطلعلو الحسم
  function bunNudgeH(lines) {
    const live = lines.filter((l) => l.p && l.p.inStock && !l.p.ws);
    if (!SETS_ON || !nui() || !live.length || bundleCalc(live, autoDiscount(live))) return "";
    let best = null;
    for (const f of SETS) { const have = f.cats.filter((c) => live.some((l) => inCat(l.p, c))); if (have.length && have.length < 3 && (!best || have.length > best.have.length)) best = { f, have }; }
    if (!best) return "";
    const ref = live.find((l) => inCat(l.p, best.have[0])).p, seed = "cart|" + ref.id + "|" + setDay(), not = new Set(live.map((l) => l.p.id)), miss = [];
    for (const c of best.f.cats) {
      if (best.have.length + miss.length >= 3) break;
      if (best.have.includes(c)) continue;
      const x = setPick(c, ref, seed + "|" + c, not); if (x) { miss.push([x, catLabel(c)]); not.add(x.id); }
    }
    if (best.have.length + miss.length < 3) return "";
    return `<section class="bun bun-nudge"><div class="bun-h"><b>🎁 كمّل «${esc(best.f.name)}»</b><small>ضيف ${miss.map(([, l]) => esc(l)).join(" و")} وبتاخد حسم ${SETS_PCT}% على الطقم كامل</small></div>${bunItemsH(miss.map(([x, l]) => [x, `${l} · ${money(netPrice(x))}`]))}
      <button type="button" class="btn btn-black wide" data-bun-fill="${esc(miss.map(([x]) => x.id).join("|"))}">🎁 كمّل الطقم</button></section>`;
  }
  // إضافة قطع الطقم للسلة (يلي مو بالسلة أصلاً)؛ إذا قطعة إلها قياسات بتطلع نافذة صغيرة يختار منها
  function bunAdd(ids, opts, done) {
    const q = ids.map((id) => byId.get(id)).filter((x) => x && !cart.some((l) => l.id === x.id));
    let n = 0;
    const next = () => {
      const x = q.shift();
      if (!x) { toast(n ? `🎁 انضاف الطقم للسلة <a href="#/cart">عرض السلة</a>` : "الطقم كلو بسلّتك ✓"); if (n) { try { soundOk(); } catch {} } if (done) done(); return; }
      const o = opts && opts[x.id];
      if ((x.options || []).length && !o) {
        openSheet("اختار القياس أو اللون", `<p class="sh-sub">${esc(x.name)}</p><div class="opts kit-opts">${x.options.map((v) => `<button type="button" class="opt" data-kopt="${esc(v)}">${esc(v)}</button>`).join("")}</div>`, (box) => {
          box.addEventListener("click", (e) => { const b = e.target.closest("[data-kopt]"); if (!b) return; closeSheet(); addToCart(x.id, b.dataset.kopt, 1, true); n++; setTimeout(next, 250); });
        });
        return;
      }
      addToCart(x.id, o || "", 1, true); n++; next();
    };
    next();
  }
  // «+ أضف» من «كمّل عدّتك»: إذا المنتج إلو قياسات/ألوان بتطلع نافذة صغيرة يختار منها، وبعدين بينضاف. الصفحة ما بتنط (منرجّع مكان القسم)
  function kitAdd(id) {
    const p = byId.get(id); if (!p) return;
    const done = (opt) => {
      const s0 = app.querySelector(".conv-up"), y0 = s0 ? s0.getBoundingClientRect().top : null;
      addToCart(p.id, opt || "", 1, true);
      cartView();
      const s2 = app.querySelector(".conv-up"); if (y0 != null && s2) window.scrollBy(0, s2.getBoundingClientRect().top - y0);
      toast(`✅ انضاف «${esc(p.name)}» للسلة`);
    };
    if (!(p.options || []).length) { done(""); return; }
    openSheet("اختار القياس أو اللون", `<p class="sh-sub">${esc(p.name)}</p><div class="opts kit-opts">${p.options.map((o) => `<button type="button" class="opt" data-kopt="${esc(o)}">${esc(o)}</button>`).join("")}</div>`, (box) => {
      box.addEventListener("click", (e) => { const b = e.target.closest("[data-kopt]"); if (!b) return; const o = b.dataset.kopt; closeSheet(); done(o); });
    });
  }
  let cvT = 0;
  function renderTimer(d) {
    const t = (d.conv || {}).timer || {}; let end = Date.parse(t.endsAt || ""); if (PREVIEW && t.on && !(end > Date.now())) end = Date.now() + 2 * 86400000 + 5 * 3600000; let el = $("[data-conv-timer]"); clearInterval(cvT);
    if (!t.on || !end || end <= Date.now()) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("div"); el.className = "conv-timer"; el.dataset.convTimer = ""; const an = $("[data-announce]"); an.parentNode.insertBefore(el, an.nextSibling); }
    const pad = (n) => String(n).padStart(2, "0"), link = /^(#\/|\/|https:\/\/)/.test(t.link || "") ? t.link : "#/all";
    const tick = () => {
      const s = Math.max(0, Math.floor((end - Date.now()) / 1000)); if (!s) { el.remove(); clearInterval(cvT); return; }
      const dd = Math.floor(s / 86400);
      el.innerHTML = `<span class="ct-t">${esc(t.text || "عرض لوقت محدود")}</span><span class="ct-n">${dd ? `<i><b>${dd}</b>يوم</i>` : ""}<i><b>${pad(Math.floor((s % 86400) / 3600))}</b>ساعة</i><i><b>${pad(Math.floor((s % 3600) / 60))}</b>دقيقة</i><i><b>${pad(s % 60)}</b>ثانية</i></span>${t.btn ? `<a class="ct-b" href="${esc(link)}">${esc(t.btn)}</a>` : ""}`;
    };
    tick(); cvT = setInterval(tick, 1000);
  }
  const secHead = (title, link) => (title ? `<div class="sec-head"><h2>${esc(nui() ? fixAr(title) : title)}</h2>${link ? `<a href="${link}">عرض الكل ←</a>` : ""}</div>` : "");
  // a product list for a home section: side slider (auto-moving) or grid, with products-per-row for phone and computer
  function listOf(items, sec) {
    sec = typeof sec === "string" ? { layout: sec } : sec || {};
    if (sec.layout === "spot") return spot(sec, items.map(card), "spot-cards");
    if (sec.layout === "car") return carousel(sec, items.map(card), "car-cards");
    const grid = sec.layout === "grid", pm = +sec.perMob, pd = +sec.perDesk;
    const bgc = sec.noBg ? "transparent" : /^#[0-9a-f]{6}$/i.test(sec.bg || "") ? sec.bg : "";
    // data-pm="N" / data-cimg بدل محددات [style*=...] بالـ CSS: هديك كانت تخلّي أي تغيير بستايل أي عنصر (متل حركة السلايد بكل فريم)
    // يعيد حساب كل محتوى الكرت (الاسم، السعر، الزر، الصورة...) بدل الكرت لحالو
    const attrs = (pm >= 1 && pm <= 4 ? ` data-pm="${pm}" style="--pm:${pm}` : ` style="`) + (bgc ? `;--cimg:${bgc}` : "") + (pd >= 1 && pd <= 6 ? `;--pd:${pd}" data-pd` : `"`) + (bgc ? " data-cimg" : "");
    const auto = !grid && sec.auto !== "off" ? ` data-auto="${Math.min(10, Math.max(2, +sec.speed || 4))}"` : "";
    return `<div class="${grid ? "grid" : "row"} slist"${attrs}${auto}>${items.map(card).join("")}</div>`;
  }
  function tiles(sec, items, cls, defGrid) {
    if (sec.layout === "spot") return spot(sec, items, cls);
    if (sec.layout === "car") return carousel(sec, items, cls + " car-wide");
    const grid = sec.layout ? sec.layout === "grid" : !!defGrid, pm = +sec.perMob, pd = +sec.perDesk, bg = /^#[0-9a-f]{6}$/i.test(sec.bg || "") ? sec.bg : "";
    const st = [pm >= 1 && pm <= 4 ? `--pm:${pm}` : "", pd >= 1 && pd <= 6 ? `--pd:${pd}` : "", sec.noBg ? "--cimg:transparent" : bg ? `--cimg:${bg}` : ""].filter(Boolean).join(";");
    return `<div class="tiles ${grid ? "t-grid" : "t-row"} ${cls}"${pm ? ` data-pm="${pm}"` : ""}${pd ? " data-pd" : ""}${sec.noBg || bg ? " data-cimg" : ""}${st ? ` style="${st}"` : ""}>${items.map((h) => `<div class="tile">${h}</div>`).join("")}</div>`;
  }
  function ytId(u) { const m = String(u || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : ""; }
  const SECTIONS = {
    slider() {
      const slides = (S.design.slides || []).filter((x) => x.img || x.title);
      if (!slides.length) return classicHero();
      const D = S.design, prog = D.sliderProg || (D.sliderBar === false ? "off" : "dot");
      const shape = HERO_SH.includes(D.sliderShape) ? D.sliderShape : "theme";
      // «بالنص»: the slide sits in the middle with the one before and after peeking on the sides
      if (shape === "peek" && slides.length > 1)
        return carousel({ cSize: D.sliderSize, cGap: D.sliderGap, cFx: D.sliderCarFx || "scale", cSide: D.sliderSide, cShape: "round", speed: D.sliderSpeed, auto: "on", cDots: prog !== "off", cLoop: true },
          slides.map((x, i) => slideHtml(x, i === 0)), "car-hero car-wide", { size: 80, gap: 10, fill: prog === "dot", maxDots: 20, speedMax: 15, speedDef: 5 });
      const fx = HERO_FX.includes(D.sliderFx) ? D.sliderFx : "fade", fade = fx !== "slide", bar = prog === "bar" && slides.length > 1;
      return `<section class="slider${fade ? " fx-fade" : ""}${fade && fx !== "fade" ? " fx-" + fx : ""}${fx === "xfade" && D.sliderXk === "soft" ? " xf-kb" : ""}${fx === "xfade" && D.sliderXt === "static" ? " xf-st" : ""}${shape !== "theme" ? " sh-" + shape : ""}"${fx === "xfade" ? ` style="--xf:${Math.min(5, Math.max(0.3, +D.sliderXf || 1.6))}s;--xe:${["ease-in-out", "linear", "ease-out", "ease-in"].includes(D.sliderXe) ? D.sliderXe : "ease-in-out"}"` : ""} data-slider><div class="sl-track" dir="ltr">${slides.map((x, i) => slideHtml(x, i === 0, fade && i > 1).replace('class="slide"', `class="slide${i ? "" : " on"}"`)).join("")}</div>
        ${slides.length > 1 ? `<div class="dots sl-dots${prog === "dot" ? " fill" : ""}"${fade ? "" : ' dir="ltr"'}>${slides.map((_, i) => `<span data-sl-dot="${i}" class="${i ? "" : "on"}"><i></i></span>`).join("")}</div>
        <button class="sl-nav sl-prev" aria-label="السابقة">‹</button><button class="sl-nav sl-next" aria-label="التالية">›</button>` : ""}
        ${bar ? `<div class="sl-prog" aria-hidden="true"><i data-sl-bar></i></div>` : ""}</section>`;
    },
    categories(sec) {
      const order = C.groups.flatMap((g) => g.cats);
      let sorted = [...cats].sort((a, b) => (order.indexOf(a.name) + 1 || 999) - (order.indexOf(b.name) + 1 || 999));
      if ((sec.cats && sec.cats.length) || sec.pick) sorted = (sec.cats || []).map((n) => cats.find((c) => c.name === n)).filter(Boolean);
      if (!sorted.length) return "";
      // look of each collection (sec.tStyle), its texts (count word, button) and name size
      const tst = ["classic", "circle", "overlay", "chip", "btn", "card", "luxe"].includes(sec.tStyle) ? sec.tStyle : "classic";
      const btnT = String(sec.btnText || "").slice(0, 24).trim(); // no product counts anywhere in the shop (owner's choice)
      const tileH = (c) => `<a class="cat-tile" href="${cHref(c.name)}">${tst === "btn" ? "" : `<img loading="lazy" decoding="async" width="360" height="360" src="${esc(imgW(c.image, 360))}"${imgSet(c.image, CARD_W, TILE_SIZES)} alt="${esc(catLabel(c.name))}">`}<b>${esc(catLabel(c.name))}</b>${btnT ? `<i class="ct-btn">${esc(btnT)}</i>` : ""}</a>`;
      const look = ["cst-" + tst, ["s", "l"].includes(sec.nameSize) ? "cns-" + sec.nameSize : ""].filter(Boolean).join(" ");
      if (sec.layout === "spot") return secHead(sec.showTitle === false ? "" : sec.title, "#/all") + `<div class="${look}">${spot(sec, sorted.map(tileH), "spot-cats")}</div>`;
      if (sec.layout === "car") return secHead(sec.showTitle === false ? "" : sec.title, "#/all") + `<div class="${look}">${carousel(sec, sorted.map(tileH), "car-cats")}</div>`;
      const pm = +sec.perMob, pd = +sec.perDesk, bg = /^#[0-9a-f]{6}$/i.test(sec.bg || "") ? sec.bg : "";
      const cls = ["cat-tiles", look, sec.layout === "grid" ? "cs-grid" : sec.layout === "row" ? "cs-row" : "", sec.showNames === false ? "no-names" : "", sec.noBg ? "no-bg" : ""].filter(Boolean).join(" ");
      const style = [pm >= 1 && pm <= 4 ? `--pm:${pm}` : "", pd >= 2 && pd <= 8 ? `--pd:${pd}` : "", !sec.noBg && bg ? `--cimg:${bg}` : ""].filter(Boolean).join(";");
      return secHead(sec.showTitle === false ? "" : sec.title, "#/all") + `<div class="${cls}"${pm ? ` data-pm="${pm}"` : ""}${pd ? " data-pd" : ""}${!sec.noBg && bg ? " data-cimg" : ""}${style ? ` style="${style}"` : ""}>${sorted.map(tileH).join("")}</div>`;
    },
    groups(sec) {
      sec = sec || {};
      return C.groups.map((g) => {
        const items = orderBy(products.filter((p) => p.inStock && g.cats.some((c) => inCat(p, c))), g.cats).slice(0, +sec.count || 12);
        return items.length ? secHead(g.name, `#/g/${encodeURIComponent(g.name)}`) + listOf(items, { layout: "row", ...sec }) : "";
      }).join("");
    },
    new(sec) { const items = products.filter((p) => p.inStock).slice(0, +sec.count || 15); return items.length ? secHead(sec.showTitle === false ? "" : sec.title, "#/all") + listOf(items, sec) : ""; },
    best(sec) {
      let items = products.filter((p) => p.inStock && p.sold).sort((a, b) => b.sold - a.sold);
      // until enough orders are recorded, top the list up with in-stock products that have the most photos
      if (items.length < 6) items = items.concat(products.filter((p) => p.inStock && !p.sold).sort((a, b) => ((b.images || []).length - (a.images || []).length))).slice(0, Math.max(items.length, 12));
      items = items.slice(0, +sec.count || 20);
      return items.length ? secHead(sec.showTitle === false ? "" : sec.title, "") + listOf(items, sec) : "";
    },
    products(sec) {
      let list = products.filter((p) => p.inStock && (!sec.cat || inCat(p, sec.cat)));
      if (sec.cat) list = orderBy(list, [sec.cat]);
      const items = list.slice(0, +sec.count || 12);
      return items.length ? secHead(sec.showTitle === false ? "" : sec.title, sec.cat ? `${cHref(sec.cat)}` : "#/all") + listOf(items, sec) : "";
    },
    banner(sec) {
      const items = (sec.items && sec.items.length ? sec.items : [{ img: sec.img, imgMobile: sec.imgMobile, link: sec.link }]).filter((x) => x && x.img);
      if (!items.length) return "";
      const one = (x) => { const pic = `<picture>${x.imgMobile ? `<source media="(max-width:640px)" srcset="${esc(x.imgMobile)}">` : ""}<img src="${esc(x.img)}" alt="${esc(x.alt || sec.title || "")}" loading="lazy" decoding="async" width="1600" height="500"></picture>`; return `<div class="banner">${x.link ? `<a href="${esc(x.link)}">${pic}</a>` : pic}</div>`; };
      return secHead(sec.showTitle === false || !sec.title ? "" : sec.title, "") + (items.length === 1 && !sec.perDesk ? one(items[0]) : tiles(sec, items.map(one), "t-banners"));
    },
    video(sec) {
      const urls = (sec.videos && sec.videos.length ? sec.videos : [sec.url]).filter(Boolean);
      const KM = window.KOMedia; if (!KM) return "";
      const opts = { auto: sec.autoplay !== false, sound: sec.sound !== false, loop: !!sec.loop, controls: sec.controls !== false };
      const tilesH = urls.map((u) => KM.video(u, opts)).filter(Boolean);
      if (!tilesH.length) return "";
      return secHead(sec.showTitle === false ? "" : sec.title, "") + (tilesH.length === 1 && !sec.perDesk ? tilesH[0] : tiles(sec, tilesH, "t-videos"));
    },
    recent(sec) {
      const ids = store.get("ko_recent", []), items = ids.map((i) => byId.get(i)).filter((p) => p && p.inStock).slice(0, +sec.count || 10);
      return items.length ? secHead(sec.showTitle === false ? "" : sec.title || "شاهدتها مؤخراً", "") + listOf(items, sec) : "";
    },
    features(sec) {
      const items = (sec.items || []).filter((x) => x.title);
      return items.length ? secHead(sec.showTitle === false ? "" : sec.title, "") + tiles(sec, items.map((x) => `<div class="feature"><span class="f-ic">${esc(x.icon || "⭐")}</span><b>${esc(x.title)}</b>${x.text ? `<p>${esc(x.text)}</p>` : ""}</div>`), "t-features", true) : "";
    },
    code(sec) {
      if (!sec.code) return "";
      // custom code runs in a sealed box: it can't touch the shop, the cart or the dashboard
      const doc = `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:system-ui,Tahoma,sans-serif}</style></head><body>${sec.code}<script>(function(){function h(){parent.postMessage({koCode:${JSON.stringify(sec.id || "")},h:document.documentElement.scrollHeight},"*")}addEventListener("load",h);new ResizeObserver(h).observe(document.body);setTimeout(h,500)})()<\/script></body></html>`;
      return (sec.title ? secHead(sec.title, "") : "") + `<iframe class="code-sec" data-code-id="${esc(sec.id || "")}" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" loading="lazy" title="${esc(sec.title || "محتوى")}" srcdoc="${esc(doc)}"></iframe>`;
    },
    // promo ticker: messages that keep moving, flip one after another, or type themselves — with text and background effects
    ticker(sec) {
      const lines = String(sec.lines || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20); if (!lines.length) return "";
      const one = (v, l, f) => (l.includes(v) ? v : f);
      const mode = one(sec.mode, ["marquee", "flip", "type"], "marquee"), tfx = one(sec.tfx, ["none", "neon", "shine", "pulse", "rainbow"], "none"), bfx = one(sec.bfx, ["solid", "gradient", "stripes"], "solid");
      const HX6 = /^#[0-9a-f]{6}$/i, bg = !sec.noBg && HX6.test(sec.bg || "") ? sec.bg : "", fg = HX6.test(sec.fg || "") ? sec.fg : "", ac = HX6.test(sec.ac || "") ? sec.ac : "";
      const it = (l) => { const [t, link] = l.split("|").map((x) => x.trim()); const ok = link && /^(#\/|\/|https:\/\/)/.test(link); return ok ? `<a class="tk-i" href="${esc(link)}">${esc(t)}</a>` : `<span class="tk-i">${esc(t)}</span>`; };
      const sep = sec.sep === "" ? "" : `<i class="tk-sep" aria-hidden="true">${esc(String(sec.sep ?? "✦").slice(0, 3))}</i>`;
      const vars = `--tk-bg:${bg || "var(--red)"};--tk-fg:${fg || (bg ? readable(bg, "") : "#fff")};--tk-ac:${ac || "#ffd60a"}`;
      let inner;
      if (mode === "marquee") { const run = lines.map((l) => it(l) + sep).join(""); inner = `<div class="tk-track" data-tk-run data-dir="${sec.dir === "ltr" ? "ltr" : "rtl"}" data-sp="${one(sec.speed, ["slow", "normal", "fast"], "normal")}"><div class="tk-run">${run.repeat(3)}</div><div class="tk-run" aria-hidden="true">${run.repeat(3)}</div></div>`; }
      else inner = `<div class="tk-win" data-tk-${mode} data-every="${+sec.every >= 2 && +sec.every <= 12 ? +sec.every : 4}">${lines.map((l, i) => `<div class="tk-slide${i ? "" : " on"}">${it(l)}</div>`).join("")}</div>`;
      return `<div class="tk tk-${mode} tk-t-${tfx} tk-b-${bfx} tk-s-${one(sec.size, ["s", "m", "l"], "m")}${sec.hover === false ? "" : " tk-hp"}" style="${vars}">${inner}</div>`;
    },
    text(sec) {
      const al = ["start", "center", "end"].includes(sec.align) ? sec.align : "start", bg = /^#[0-9a-f]{6}$/i.test(sec.bg || "") && !sec.noBg ? sec.bg : "";
      return sec.title || sec.body ? `<div class="text-sec" style="text-align:${al}${bg ? `;background:${bg};color:${readable(bg, "")}` : ""}">${sec.title && sec.showTitle !== false ? `<h2>${esc(sec.title)}</h2>` : ""}${sec.body ? `<p>${esc(sec.body)}</p>` : ""}</div>` : "";
    },
  };
  // The server already drew the first slide. On the first draw we keep that very element (and its photo) and only
  // add the rest around it: the picture never blinks and the browser doesn't count a "new" big image.
  function keepServerSlider(html) {
    const old = app.querySelector(":scope > .hs-slider > section.slider:not([data-slider])");
    if (!old) return false;
    const tpl = document.createElement("template"); tpl.innerHTML = html;
    const wrap = tpl.content.firstElementChild, neu = wrap && wrap.matches(".hs-slider") && wrap.querySelector(":scope > section.slider");
    const oTrack = old.querySelector(".sl-track"), nTrack = neu && neu.querySelector(":scope > .sl-track");
    const oFirst = oTrack && oTrack.firstElementChild, nFirst = nTrack && nTrack.firstElementChild;
    const oImg = oFirst && oFirst.querySelector("picture img"), nImg = nFirst && nFirst.querySelector("picture img");
    if (!oImg || !nImg || oImg.getAttribute("src") !== nImg.getAttribute("src")) return false;
    const same = (from, to) => { for (const a of [...to.attributes]) to.removeAttribute(a.name); for (const a of [...from.attributes]) to.setAttribute(a.name, a.value); };
    same(wrap, old.parentElement); same(neu, old); same(nTrack, oTrack); same(nFirst, oFirst);
    for (const c of [...oFirst.children]) if (c.tagName !== "PICTURE") c.remove();
    for (const c of [...nFirst.children]) if (c.tagName !== "PICTURE") oFirst.appendChild(c);
    for (const c of [...nTrack.children].slice(1)) oTrack.appendChild(c);
    for (const c of [...neu.children]) if (c !== nTrack) old.appendChild(c);
    for (const c of [...app.children]) if (c !== old.parentElement) c.remove();
    wrap.remove();
    app.appendChild(tpl.content);
    return true;
  }
  function home() {
    // (v706) «حط التصميم كامل» (ستوديو، لصاحب المتجر بس): الرئيسية متل الكانفس 2. إذا صار أي غلط بترجع الرئيسية العادية
    if ((document.documentElement.dataset.kp || "").split(" ").includes("st-home")) { let sh = ""; try { sh = studioHome(); } catch { sh = ""; } if (sh) { app.innerHTML = sh; home.ran = true; startSlider(); startRows(); startCars(); startStRows(); if (window.KOMedia) KOMedia.scan(app); return; } }
    const secs = ((S.home && S.home.sections) || []).filter((x) => x.on !== false);
    let html = secs.map((sec) => {
      try {
        let h = (SECTIONS[sec.type] || (() => ""))(sec); if (!h) return "";
        if (sec.full && sec.type !== "slider") h = `<div class="sec-full">${h}</div>`;
        const gt = sec.gapTop !== "" && sec.gapTop != null && +sec.gapTop >= 0 && sec.type !== "slider" ? ` style="--gt:${Math.min(160, +sec.gapTop)}px"` : "";
        return `<div class="hsec hs-${sec.type}" data-si="${S.home.sections.indexOf(sec)}"${gt}>${h}</div>`;
      } catch { return ""; }
    }).join("") || classicHero();
    // (v820) كبسولات «قريباً» بالموقع الأساسي إذا انفتحت من اللوحة: فوق «الأكثر مبيعاً» (أو تحت السلايدر إذا ما في قسم أكثر مبيعاً)
    // (v821) «انحطّو فوق السلايد، لازم بين الشريحة الرئيسية والأكثر مبيعاً»: بعد قسم السلايدر مباشرة (أول hsec بعدو)، وإذا ما في سلايدر فوق «الأكثر مبيعاً»، وإلا بالأول.
    if (luxCfg().live) { try { const lx = `<div class="hsec hs-lux">${stLux()}</div>`, sl = html.indexOf('<div class="hsec hs-slider"'); let at = sl >= 0 ? html.indexOf('<div class="hsec ', sl + 10) : html.search(/<div class="hsec hs-best"/); if (sl >= 0 && at < 0) at = html.length; if (at < 0) at = 0; html = html.slice(0, at) + lx + html.slice(at); } catch {} }
    let kept = false;
    if (!home.ran) { try { kept = keepServerSlider(html); } catch { kept = false; } }
    home.ran = true;
    if (!kept) app.innerHTML = html;
    startSlider(); startRows(); startSpots(); startCars(); startTickers();
    // the product photos already on screen are what Google times as "page loaded": fetch them now, first, with no fade
    // (v850) بنفس الرسمة بس بعد ما يخلص الكود: كان يجبر المتصفح يحسب الصفحة كلها مرة زيادة
    requestAnimationFrame(() => {
      let boost = 0;
      for (const sc of app.querySelectorAll(".hsec")) {
        const q = sc.getBoundingClientRect(); if (boost >= 3 || q.top > innerHeight) break; if (q.bottom < 0) continue;
        for (const im of sc.querySelectorAll('img[loading="lazy"]')) {
          if (boost >= 3) break;
          if (im.closest("[data-clone],.slider,.car-hero")) continue; // hidden copies / stacked slides
          const r = im.getBoundingClientRect();
          if (!r.width || r.top > innerHeight || r.bottom < 0 || r.right < 0 || r.left > innerWidth) continue;
          im.setAttribute("fetchpriority", "high"); im.setAttribute("data-nofx", ""); im.loading = "eager"; boost++;
        }
      }
    });
    if (window.KOMedia) KOMedia.scan(app);
  }
  // (19/12/2026، v706) الرئيسية بالاتجاه 2 «ستوديو» متل الكانفس: كرت «عدّة الأبطال»، مربعات الأقسام، كرت الجملة، شبكة منتجات، وشريط KO SPORT أسود.
  // المنتجات والأقسام حقيقية (نفس أقسام الرئيسية يلي باللوحة)
  // (v722) «لمعة اللوغو ما فيها سلاسة وتغيّرت السرعة؛ من عند التنين لنهاية الكلمة سرعة وحدة»: شريط لمعة واحد بيمشي بسرعة ثابتة
  // (--stx على اللوغو كلّو)، وكل جزء (التنين، KO، SPORT) بيرسم نفس الشريط بمكانو حسب بُعدو عن أول اللوغو (--o)
  // (v733) «الحجم العام للوغو صغير، كبّرو أو حطلي خيار بحسابي»: حجم لوغو ستوديو كلّو (التنين والعامود والكلمة سوا بنفس النسب) = --stlg، محفوظ بـ ko_stlg
  // (v739) صاحب المتجر: «خلّيني أنا اتحكّم بحجم الدراغون وارتفاعو وانخفاضو»: سلايدرين بحسابي، بينحفظو بالجهاز وبيتطبّقو عاللوغو فوق وتحت فوراً
  const STDR = { s: ["ko_stdrs", 0.7, 1.8, 1], y: ["ko_stdry", -0.3, 0.3, 0], l: ["ko_klsp", -0.05, 0.15, 0], g: ["ko_kwg", -0.25, 0.4, 0] }; // (v743) l = مسافة بين كل الحروف، g = مسافة زيادة بين KO و SPORT (بوحدة حجم الكلمة)
  function stdrVal(k) { const [key, lo, hi, d] = STDR[k]; try { const v = parseFloat(localStorage.getItem(key)); return v >= lo && v <= hi ? v : d; } catch { return d; } }
  function stdrApply() { const h = document.documentElement.style; h.setProperty("--stDrS", String(stdrVal("s"))); h.setProperty("--stDrY", String(stdrVal("y"))); h.setProperty("--klsp", String(stdrVal("l"))); h.setProperty("--kwg", String(stdrVal("g"))); }
  const stdrLabel = (k, v) => (k === "l" || k === "g" ? (v > 0.004 ? "+" : "") + Math.round(v * 100) : k === "s" ? Math.round(v * 100) + "%" : Math.abs(v) < 0.005 ? "0" : (v < 0 ? "▲ " : "▼ ") + Math.round(Math.abs(v) * 100));
  try { stdrApply(); } catch {}
  // (v784) صاحب المتجر: «حطلي بحسابي اقدر اتحكم بمكان وحجم زر العملة والليلي» (الشريط تحت بالنهائي، محفوظ بالجهاز)
  const BNC = { g: ["ko_bngap", 0, 40, 14, "المسافة بيناتهن", "px"], c: ["ko_bncs2", 0.6, 1.8, 1, "حجم العملة", "%"], d: ["ko_bnds2", 0.6, 1.8, 1, "حجم الليلي", "%"], x: ["ko_bnx", -80, 80, 0, "يمين / يسار", "px"], y: ["ko_bny2", -24, 24, 0, "فوق / تحت", "px"] };
  const bncVal = (k) => { const [key, lo, hi, d] = BNC[k]; try { const v = parseFloat(localStorage.getItem(key)); return v >= lo && v <= hi ? v : d; } catch { return d; } };
  const bncLbl = (k, v) => (BNC[k][5] === "%" ? Math.round(v * 100) + "%" : k === "x" ? (v ? (v > 0 ? "◀ " : "▶ ") + Math.abs(v) : "0") : k === "y" ? (v ? (v < 0 ? "▲ " : "▼ ") + Math.abs(v) : "0") : v + "px");
  function bncApply() { const h = document.documentElement.style; h.setProperty("--bn-gap", bncVal("g") + "px"); h.setProperty("--bn-cs", String(bncVal("c"))); h.setProperty("--bn-ds", String(bncVal("d"))); h.setProperty("--bn-x", -bncVal("x") + "px"); h.setProperty("--bn-y", bncVal("y") + "px"); }
  try { bncApply(); } catch {}
  const bncCard = () => `<section class="acc-card bnc-card"><h2>🎚 زر العملة والليلي (تحت)</h2><small>بيبيّن بالنسخة النهائية، لحسابك بس</small>${Object.keys(BNC).map((k) => { const [, lo, hi, , t] = BNC[k], v = bncVal(k); return `<label class="bnc-row"><span>${t} <b data-bnc-v="${k}">${bncLbl(k, v)}</b></span><input type="range" min="${lo}" max="${hi}" step="${BNC[k][5] === "%" ? 0.05 : 1}" value="${v}" data-bnc="${k}"></label>`; }).join("")}<button type="button" class="btn btn-ghost" data-bnc-reset>رجّعهن متل ما كانو</button></section>`;
  document.addEventListener("input", (e) => { const r = e.target.closest && e.target.closest("[data-bnc]"); if (!r) return; const k = r.dataset.bnc, [key, lo, hi] = BNC[k]; const v = Math.min(hi, Math.max(lo, parseFloat(r.value) || 0)); try { localStorage.setItem(key, String(v)); } catch {} bncApply(); const l = document.querySelector(`[data-bnc-v="${k}"]`); if (l) l.textContent = bncLbl(k, v); });
  document.addEventListener("click", (e) => { if (!e.target.closest || !e.target.closest("[data-bnc-reset]")) return; for (const k of Object.keys(BNC)) { try { localStorage.removeItem(BNC[k][0]); } catch {} const r = document.querySelector(`[data-bnc="${k}"]`); if (r) r.value = String(BNC[k][3]); const l = document.querySelector(`[data-bnc-v="${k}"]`); if (l) l.textContent = bncLbl(k, BNC[k][3]); } bncApply(); });
  document.addEventListener("input", (e) => {
    const r = e.target.closest && e.target.closest("[data-stdr]"); if (!r) return;
    const k = r.dataset.stdr, [key, lo, hi] = STDR[k] || []; if (!key) return;
    const v = Math.min(hi, Math.max(lo, parseFloat(r.value) || 0));
    try { localStorage.setItem(key, String(v)); } catch {}
    stdrApply(); const lb = document.querySelector(`[data-stdr-v="${k}"]`); if (lb) lb.textContent = stdrLabel(k, v);
    try { stLogoOffsets(); } catch {}
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest("[data-stdr-reset]")) return;
    for (const k of Object.keys(STDR)) { try { localStorage.removeItem(STDR[k][0]); } catch {} const r = document.querySelector(`[data-stdr="${k}"]`); if (r) r.value = String(STDR[k][3]); const lb = document.querySelector(`[data-stdr-v="${k}"]`); if (lb) lb.textContent = stdrLabel(k, STDR[k][3]); }
    stdrApply(); try { stLogoOffsets(); } catch {}
  });
  function stlgVal() { try { const v = parseFloat(localStorage.getItem("ko_stlg")); return v >= 0.8 && v <= 1.8 ? v : 1.2; } catch { return 1.2; } }
  function stlgApply(v) { document.documentElement.style.setProperty("--stlg", String(v)); }
  try { stlgApply(stlgVal()); } catch {}
  document.addEventListener("input", (e) => {
    const r = e.target.closest && e.target.closest("[data-stlg]"); if (!r) return;
    const v = Math.min(1.8, Math.max(0.8, parseFloat(r.value) || 1.2));
    stlgApply(v); try { localStorage.setItem("ko_stlg", String(v)); } catch {}
    const lb = document.querySelector("[data-stlg-v]"); if (lb) lb.textContent = Math.round(v * 100) + "%";
    try { stLogoOffsets(); } catch {}
  });
  function stLogoOffsets() {
    document.querySelectorAll("header .logo .st-lg-main").forEach((m) => {
      const r = m.getBoundingClientRect(); if (!r.width) return;
      m.style.setProperty("--lw", Math.round(r.width) + "px");
      m.querySelectorAll(".kl-drs, .kl-w, .kl-w b, .kl-wm, .kl-g").forEach((el) => el.style.setProperty("--o", Math.round(el.getBoundingClientRect().left - r.left) + "px"));
    });
  }
  addEventListener("resize", () => { try { stLogoOffsets(); } catch {} });
  // (v737) أقسام سلايد «أقسام» من الرئيسية (اللوحة ← الرئيسية): نفس اللائحة بالسلايد وبصفحة المجموعة
  function stSecCats(sec) {
    const order = C.groups.flatMap((g) => g.cats);
    if (sec && ((sec.cats && sec.cats.length) || sec.pick)) return (sec.cats || []).map((nm) => cats.find((c) => c.name === nm)).filter((c) => c && c.image);
    return [...cats].filter((c) => c.image).sort((a, b) => (order.indexOf(a.name) + 1 || 999) - (order.indexOf(b.name) + 1 || 999));
  }
  const stTile = (c, i) => `<a class="st-tile" href="${cHref(c.name)}" style="--i:${i || 0}"><span><img loading="lazy" decoding="async" width="360" height="360" src="${esc(imgW(c.image, 360))}" alt=""></span>${esc(catLabel(c.name))}</a>`;
  // (v800) صاحب المتجر: «بدي تصميم لسلايد الأقسام بنفس الحجم تقريباً بس عصري وحديث جداً»: بطاقة صورة كاملة بزوايا مدوّرة، والاسم بشارة غامقة فوق الصورة
  const stTileX = (c, i) => `<a class="st-tile st-tx" href="${cHref(c.name)}" style="--i:${i || 0}"><span><img loading="lazy" decoding="async" width="360" height="360" src="${esc(imgW(c.image, 360))}" alt=""></span><b>${esc(catLabel(c.name))}</b></a>`;
  const grpHref = (t) => "#/grp/" + encodeURIComponent(t);
  // حركات الرئيسية بالنسخة النهائية: أقسام صاحب المتجر (kohGo)، البطاقة السودا، وقلبة الأقسام (stFlip)
  function startStRows() {
    kohGo(); // (v872) هون لأن نسخة الزباين الخفيفة ما فيها هالدالة أصلاً، فملف الزباين ما بيتغيّر
    // (v798) حركات بطاقة KO SPORT السودا (آخر الرئيسية): كلمة KO الدهبية الماشية ما بتنعمل إلا عالمعالج، فبتوقف لما البطاقة مو ظاهرة عالشاشة وبترجع لما تبيّن (نفس الشكل، بلا شغل عالفاضي)
    app.querySelectorAll(".st-brand").forEach((c) => { if ("IntersectionObserver" in window) { c.classList.add("st-off"); new IntersectionObserver((es) => es.forEach((en) => c.classList.toggle("st-off", !en.isIntersecting)), { rootMargin: "60px" }).observe(c); } });
    clearInterval(stFlips.t); stFlips.L = [...app.querySelectorAll("[data-st-crow]")].map(stFlip); // كل الصفوف بنفس اللحظة
    stFlips.t = setInterval(() => stFlips.L.forEach((f) => f()), 3700); // 3 ثواني ثابتة + وقت القلبة
  }
  // (v874) صاحب المتجر 28/12/2026: «الأقسام عم تتحرك كلها عالبطيء، لا، خليها ثابتة، وكل 3 ينقلبو قلب سوا، وحط سهم متحرّك تحتها مشان الزبون يعرف إنو لسا في أقسام مخباية» (بدل المشي المتواصل تبع v751)
  // كل بطاقة ثابتة بمحلها وإلها وجهين: القدّامي = القسم الظاهر، والوراني = القسم الجاي (صورتو بتنزل وهي مخفية). التلاتة بينقلبو سوا، وعالكمبيوتر ستة (كل 3 سوا).
  // السهم أو نقطة أو سحبة بالإصبع = قلبة فوراً (سريعة)، وبعدها بيستنّى 8 ثواني. كبسات ورا بعض ما بتضيع (v875): أول ما يختفي الوجه القديم (عُشر ثانية) بتبلّش القلبة يلي بعدها. وما بينقلب لحالو والإصبع عليه، أو الماوس فوقو، أو الصف مو ظاهر، أو صور الوجه التاني لسا ما وصلت.
  const stFlips = { t: 0, L: [] };
  function stFlip(row) {
    const bar = row.nextElementSibling, T = row._T || (row._T = [...row.children].map((x) => x.outerHTML)); let per = 0, n = 1, pg = 0, nx = 0, k = 0, on = false, down = null, moved = false, lock = false, tmr = 0, want = 0, all = false, hold = 0;
    const cells = () => [...row.querySelectorAll(".st-fi")], face = (c, x) => c.children[x & 1], rtl = () => getComputedStyle(row).direction === "rtl";
    const put = (p) => { nx = p; cells().forEach((c, i) => { const f = face(c, k + 1); f.innerHTML = T[(p * per + i) % T.length]; f.setAttribute("aria-hidden", "true"); f.firstElementChild.tabIndex = -1; if (on) f.querySelector("img").loading = "eager"; }); };
    const show = () => { cells().forEach((c) => { const f = face(c, k); f.removeAttribute("aria-hidden"); f.firstElementChild.tabIndex = 0; }); bar.querySelectorAll("[data-st-dot]").forEach((b, i) => b.classList.toggle("on", i === pg)); };
    const go = (d, p, fast) => { // d: 1 = الأقسام الجاية، -1 = يلي قبل
      if (n < 2 || p === pg) return; if (nx !== p) put(p); lock = true; clearTimeout(tmr);
      k += d; pg = p; cells().forEach((c) => { c.classList.add("go"); c.classList.toggle("fast", !!fast); c.style.transform = `rotateY(${k * 180}deg)`; }); show(); cells().forEach((c) => face(c, k + 1).setAttribute("aria-hidden", "true"));
      setTimeout(() => { lock = false; if (!row.isConnected) return; put((pg + 1) % n); if (want) { const w = Math.sign(want); want -= w; step(w); } }, fast ? 120 : per > 3 ? 560 : 360); // الوجه القديم صار مخفي: فينا نغيّرو ونقلب من جديد
      tmr = setTimeout(() => cells().forEach((c) => c.classList.remove("go", "fast")), 1000);
    };
    const step = (d) => { hold = Date.now() + 8000; if (!all) { all = true; T.forEach((h) => { const m = /src="([^"]+)"/.exec(h); if (m) new Image().src = m[1].replace(/&amp;/g, "&"); }); } if (lock) want = Math.max(-n, Math.min(n, want + d)); else go(d, (pg + d + n) % n, 1); }; // أول كبسة: صور كل الصف بتنزل سلف
    const build = () => {
      const w = innerWidth >= 900 ? 6 : 3; if (w === per) return; per = w; n = Math.ceil(T.length / per); pg = nx = k = 0; lock = false; want = 0; // آخر قلبة ناقصة بتكمّل من أول الأقسام، فما بيضل محل فاضي
      row.innerHTML = n < 2 ? T.join("") : Array.from({ length: per }, (_, i) => `<div class="st-fc"><div class="st-fi"><div class="st-ff">${T[i]}</div><div class="st-ff"></div></div></div>`).join("");
      bar.hidden = n < 2; bar.innerHTML = n < 2 ? "" : `<span class="st-dots">${Array.from({ length: n }, (_, i) => `<button type="button" data-st-dot="${i}" aria-label="${i + 1}"><i></i></button>`).join("")}</span><button type="button" class="st-arr" data-st-next><span>أقسام كمان</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 5.500 4.500 12l6.500 6.500"/></svg></button>`;
      if (n > 1) { put(1); show(); }
    };
    row._stBuild = build; build();
    bar.onclick = (e) => { const b = e.target.closest("[data-st-dot]"); if (b) { const p = +b.dataset.stDot; hold = Date.now() + 8000; want = 0; if (!lock) go(p > pg ? 1 : -1, p, 1); } else if (e.target.closest("[data-st-next]")) step(1); };
    row.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; moved = false; });
    row.addEventListener("pointermove", (e) => { if (down && Math.abs(e.clientX - down.x) > 10) moved = true; });
    for (const ev of ["pointerup", "pointercancel"]) row.addEventListener(ev, (e) => { if (!down) return; const x = e.clientX - down.x, y = e.clientY - down.y; down = null; hold = Math.max(hold, Date.now() + 3000); if (ev === "pointerup" && Math.abs(x) > 30 && Math.abs(x) > Math.abs(y) * 1.2) step((x > 0) === rtl() ? 1 : -1); });
    row.addEventListener("click", (e) => { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true); // سحبة، مو كبسة عالقسم
    row.addEventListener("dragstart", (e) => e.preventDefault());
    const vis = (v) => { on = v; if (v) row.querySelectorAll('.st-ff img[loading="lazy"]').forEach((im) => (im.loading = "eager")); };
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => es.forEach((en) => vis(en.isIntersecting)), { threshold: 0.6 }).observe(row); else vis(true);
    return () => { if (on && !down && !lock && n > 1 && Date.now() > hold && !document.hidden && row.isConnected && !document.documentElement.classList.contains("sheet-lock") && !(matchMedia("(hover:hover)").matches && row.matches(":hover")) && !row.contains(document.activeElement) && cells().every((c) => { const im = face(c, k + 1).querySelector("img"); return !im || im.complete; })) go(1, (pg + 1) % n); };
  }
  addEventListener("resize", () => { try { app.querySelectorAll("[data-st-crow]").forEach((r) => r._stBuild && r._stBuild()); } catch {} });
  // (v737) صفحة مجموعة أقسام (صاحب المتجر 20/12/2026: «قسم كل الأقسام خلّيه يفوت على صفحة فيها أقسام هي المجموعة ببطاقات، وتحتها كل المنتجات تبع كل أقسام هي المجموعة»).
  // المجموعة = قسم «أقسام» بالرئيسية بنفس العنوان (نفس البطاقات يلي بالسلايد)، وإذا ما في، مجموعة أقسام من التصميم بنفس الاسم
  function grpPage(name) {
    name = String(name || "").trim();
    const sec = ((S.home && S.home.sections) || []).find((x) => x.type === "categories" && (x.title || "الأقسام").trim() === name);
    const g = !sec && C.groups.find((x) => x.name === name);
    const list = sec ? stSecCats(sec) : g ? g.cats.map((nm) => cats.find((c) => c.name === nm)).filter(Boolean) : [];
    const names = list.map((c) => c.name);
    const items = orderBy(products.filter((p) => names.some((c) => inCat(p, c))), names);
    const head = list.length ? `<div class="grp-cats">${list.map(stTile).join("")}</div><h2 class="grp-h">كل منتجات ${esc(nui() ? fixAr(name) : name)}</h2>` : "";
    listing({ title: name, crumbs: `<a href="#/">الرئيسية</a>`, items, key: "grp:" + name, head, seoTitle: name + " | " + (C.name || "KO SPORT") });
  }
  // (v816) صاحب المتجر: «حط فوق الأكثر مبيعاً كبسولات فخمة باهظة الثمن بالنهائية: قريباً قسم توقّع واربح جوائز ونقاط وخصومات، وكبسولة آخر دراسات الطب الرياضي والتغذية والتدريب، وكبسولة قسم التمارين». النهائي بس (حسابو).
  const LUX_IC = {
    cup: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lab: '<svg viewBox="0 0 24 24"><path d="M9.5 3h5M10.5 3v6L5.2 18.2A1.8 1.8 0 0 0 6.8 21h10.4a1.8 1.8 0 0 0 1.6-2.8L13.5 9V3M7.8 15h8.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gym: '<svg viewBox="0 0 24 24"><path d="M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  };
  // (v819) «حط شعار الدراغون بالكبسولة وشعار KO الموصول، وخلّي زر قريباً يتوهّج»: الدراغون مكان الأيقونة (أسود نهاري/أبيض ليلي)، وKO الموصول جنب العنوان.
  // (v817) «ما تخليني فوت على الكبسولات، بس للعرض، واكتب جنب كلشي قريباً، وخليهن بنفس ألوان هوية الموقع»: div مش رابط، وكلهن «قريباً».
  // (v820) من اللوحة ← التصميم: design.lux.live = «اعرضها للزباين بالموقع الأساسي»، design.lux.black = «الكبسولة سودا والتنين أبيض بالنهاري والليلي».
  // (v825) «بدي شكل الكبسولات نفس هوية بطاقة KO SPORT يلي تحت بالنهائي»: خلفية سودا، إطار دهبي دوّار، لمعة بتمرق، تنين وKO أبيض.
  const luxCfg = () => (S && S.design && S.design.lux) || {};
  const stLux = () => `<section class="st-lux${luxCfg().black ? " stl-bk" : ""}" aria-label="أقسام جاية قريباً">${[
    ["cup", "توقّع واربح", "جوائز · نقاط · خصومات"],
    ["lab", "آخر الدراسات", "الطب الرياضي · التغذية · التدريب"],
    ["gym", "قسم التمارين", "تمارين لكل الرياضات · مع إمكانية إنشاء برنامجك الخاص"],
  ].map(([ic, t, d]) => `<div class="stl-c" aria-disabled="true"><i class="stl-ring" aria-hidden="true"><i></i></i><i class="stl-sh" aria-hidden="true"><i></i></i><i class="stl-ic stl-drg"><img class="stl-dd" src="/assets/brand/ko-dragon.webp" alt="" width="34" height="33" loading="lazy" decoding="async"><img class="stl-dw" src="/assets/brand/ko-dragon-w.webp" alt="" width="34" height="33" loading="lazy" decoding="async"></i><span class="stl-t"><b><img class="stl-ko stl-kod" src="/assets/brand/ko-mono-dark.webp" alt="KO" width="37" height="16" loading="lazy" decoding="async"><img class="stl-ko stl-kow" src="/assets/brand/ko-mono.webp" alt="KO" width="37" height="16" loading="lazy" decoding="async">${t}</b><small>${d}</small></span><em class="stl-tag">قريباً</em></div>`).join("")}</section>`;
  function studioHome() {
    let n = 1;
    const chev = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
    const lab = (t, href, link) => `<div class="st-lab"><h2><span dir="ltr">${String(++n).padStart(2, "0")}</span>${esc(t)}</h2>${href ? `<a href="${href}">${esc(link)}</a>` : ""}</div>`;
    // (v714) «الأقسام خلّيها مجزّأة متل الأساسي (منوّع، فنون قتالية…)»: كل قسم «أقسام» باللوحة = سلايد لحالو بعنوانو
    // (v737، صاحب المتجر 20/12/2026) «سلايد الأقسام خلّيه سادة، الكل جنب بعض، شيل الثري دي وحط تأثير فخم، وتحت كل سلايد نقاط لحتى يعرف الزبون إنو في أقسام كمان،
    // و«كل الأقسام» بيفوت على صفحة فيها أقسام هي المجموعة ببطاقات وتحتها كل منتجاتها»: سحب عادي بمغناطيس (st-crow)، النقاط من startStRows، والرابط لصفحة grpPage
    const catSecs = ((S.home && S.home.sections) || []).filter((x) => x.on !== false && x.type === "categories");
    const catL = () => (catSecs.length ? catSecs : [{ title: "الأقسام" }]).map((sec) => {
      const list = stSecCats(sec); if (!list.length) return "";
      const t = (sec.title || "الأقسام").trim(); // (v738) العنوان باللوحة ممكن ينتهي بفراغ: الرابط والمقارنة بلاه، والعرض بتصحيح الإملاء متل عنوان الصفحة
      return `<section class="st-sec st-catsec">${lab(nui() ? fixAr(t) : t, grpHref(t), "كل الأقسام")}<div class="st-crow" data-st-crow>${list.map(stTileX).join("")}</div><div class="st-more" data-st-more></div></section>`;
    }).filter(Boolean);
    const secs = ((S.home && S.home.sections) || []).filter((x) => x.on !== false && ["best", "products", "new"].includes(x.type));
    const listFor = (sec) => {
      if (sec.type === "best") { let it = products.filter((p) => p.inStock && p.sold).sort((a, b) => b.sold - a.sold); if (it.length < 6) it = it.concat(products.filter((p) => p.inStock && !p.sold)); return it; }
      let list = products.filter((p) => p.inStock && (sec.type !== "products" || !sec.cat || inCat(p, sec.cat)));
      if (sec.type === "products" && sec.cat) list = orderBy(list, [sec.cat]);
      return list;
    };
    const gridL = (secs.length ? secs : [{ type: "new", title: "وصل جديد" }]).map((sec, i) => {
      const items = listFor(sec).slice(0, +sec.count || 12); if (!items.length) return "";
      const href = sec.type === "products" && sec.cat ? cHref(sec.cat) : "#/all";
      // (v713) «والأكثر مبيعاً كمان مكدّس بيقلب»: نفس سلايد الموقع الأساسي بإعدادات القسم من اللوحة
      const look = sec.layout === "car" || sec.layout === "spot" ? sec : { ...sec, layout: "car", cFx: "stack", cSize: 70, cSide: 76, auto: "on", speed: 3 };
      return `<section class="st-sec st-prods">${lab(sec.title || "الأكثر طلباً", href, "شوف الكل")}${listOf(items, look)}</section>`;
    });
    const catSec = catL(); // (v716) «حط قسم الأكثر مبيعاً فوق»: الأقسام بعد المنتجات
    // (v872) صاحب المتجر 28/12/2026: «كلشي بحسابي تبع توقعات وتمرين وهالقصص كلا حطا بالواجهة الرئيسية بشكل احترافي متناسب مع الصفحة الرئيسية، بالنهائي فقط، دون إظهار للزباين»:
    // تحت كل أقسام المتجر («كلشي حطو تحت الأقسام، ما تحط شي بين الأقسام»)، والمحتوى من kohome.js بعد ما ترسم الصفحة. الارتفاع محجوز هون لحتى ما تنط الصفحة
    // (v880) «لازقين ببعض، افصلهن بشكل احترافي حتى ما يدوخ الزبون»: كل قسم لوحة لحالو (لونها وأيقونتها وسطر شرحها من kohome.js)
    const kh = kthId() === "final" && koOwn(), koh = (k, t, href, link, h) => (kh ? `<section class="st-sec koh" data-koh="${k}" style="margin:clamp(30px,3.4vw,44px) 0 0;padding:clamp(18px,2vw,26px) 16px">${lab(t, href, link).replace("lab\"", "lab\" style=\"min-height:44px\"")}<div data-koh-b style="min-height:${h}px"></div></section>` : "");
    const mid = [...catSec, koh("pred", "توقّع واربح", "#/predict", "كل المباريات", 184), koh("gym", "قسم التمارين", "#/exlib", "المكتبة كلها", 410), koh("std", "آخر الدراسات", "#/exlib/studies", "كل الدراسات", 248)];
    // كبسولات «قريباً» فوق بتصير عندو روابط شغّالة (عند الزباين بتضل «قريباً» بلا فتح)
    const lux = () => { let i = 0; const h = stLux(); return kh ? h.replace(/<div class="stl-c" aria-disabled="true">([\s\S]*?)<em class="stl-tag">[^<]*<\/em><\/div>/g, (x, y) => `<a class="stl-c stl-go" href="${["#/predict", "#/exlib/studies", "#/exlib"][i++]}">${y}<em class="stl-tag">افتح</em></a>`).replace("أقسام جاية قريباً", "التوقعات والدراسات والتمارين") : h; };
    // (v716) «رجّع السلايد الرئيسي تبع الموقع، بس حسّنو وضيف عليه الهوية الجديدة»: صور السلايدر تبع اللوحة جوّا إطار ستوديو
    let slid = ""; try { const sl = ((S.home && S.home.sections) || []).find((x) => x.on !== false && x.type === "slider"); if (sl && (S.design.slides || []).some((x) => x.img || x.title)) slid = SECTIONS.slider(sl); } catch { slid = ""; }
    return `<div class="st-home">
      ${slid ? `<div class="st-slide">${slid}</div>` : `<section class="st-hero"><img class="st-hero-dr" src="/assets/brand/ko-dragon.webp" alt="" width="367" height="360" fetchpriority="high"><div class="st-hero-t"><p class="st-kick" dir="ltr">PREMIUM SPORTS GEAR</p><h1>عدّة الأبطال</h1><p class="st-sub">قفازات وواقيات وملابس تمرين، كلها بمكان واحد</p><a class="st-btn" href="#/all">تسوّق هلق${chev}</a></div></section>`}
      ${kthId() === "final" || luxCfg().live ? lux() : ""}
      ${gridL.join("")}
      ${mid.join("")}
      ${true ? `<a class="st-ws" href="#/wholesale"><img src="/assets/brand/ko-mono-dark.webp" alt="KO" width="58" height="25"><span><b>قسم الجملة للتجار</b><small>أسعار الجملة بالدولار، وخصم على كل طلبية</small></span>${chev}</a>` : ""}
      <section class="st-brand"><i class="stb-glow" aria-hidden="true"></i><i class="stb-ring" aria-hidden="true"><i></i></i><span dir="ltr"><b><i>KO</i> SPORT</b><small>PREMIUM SPORTS GEAR</small></span><span class="stb-dw"><i class="stb-drg" aria-hidden="true"></i><img src="/assets/brand/ws-dragon-w.webp" alt="" width="64" height="65" loading="lazy"></span></section>
    </div>`;
  }
  // (v872) محتوى أقسام صاحب المتجر بالرئيسية. الملف ما بيتحمّل إلا بالنسخة النهائية بحسابو (ونسخة الزباين الخفيفة ما فيها ولا سطر منهن)
  function kohGo() {
    if (!app.querySelector("[data-koh]")) return;
    const go = () => { if (window.KOHome && koOwn() && app.querySelector("[data-koh]")) KOHome.fill({ esc, imgW, toast, acct, openSheet, closeSheet, num: socNum, cnt: cntAr, EXL_M, exN: () => (exl.L ? exl.L.length : 0), gymLoad }, app); };
    if (window.KOHome) return go(); if (kohGo.on) return; kohGo.on = 1;
    const sc = document.createElement("script"); sc.src = ownU("kohome.js"); sc.onload = go; sc.onerror = () => { sc.remove(); kohGo.on = 0; app.querySelectorAll("[data-koh]").forEach((x) => (x.hidden = true)); }; document.head.appendChild(sc);
  }
  addEventListener("message", (e) => {
    const d = e.data; if (!d || typeof d.koCode !== "string" || typeof d.h !== "number") return;
    document.querySelectorAll(`iframe.code-sec`).forEach((fr) => { if (fr.contentWindow === e.source) fr.style.height = Math.min(4000, Math.max(40, d.h)) + "px"; });
  });
  // smooth, frame-exact horizontal glide (scroll-snap is switched off while it moves, so nothing fights the animation)
  function glide(el, to, ms, done) {
    if (el._glide) cancelAnimationFrame(el._glide.raf);
    const from = el.scrollLeft, d = to - from; if (Math.abs(d) < 1) { if (done) done(); return; }
    el.style.scrollSnapType = "none"; el.style.scrollBehavior = "auto";
    const t0 = performance.now(), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const g = (el._glide = { raf: 0 });
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms); el.scrollLeft = from + d * ease(t);
      if (t < 1 && el._glide === g) g.raf = requestAnimationFrame(step);
      else if (el._glide === g) { el._glide = null; el.style.scrollSnapType = ""; if (done) done(); }
    };
    g.raf = requestAnimationFrame(step);
  }
  // keepOff: الإصبع وقّف الحركة بالنص → منخلّي المغناطيس (snap) طافي لحد ما يترك، وبعدين منكمّل بنعومة للكرت الأقرب
  // (لو رجّعناه فوراً كان المتصفح ينطّ لأقرب كرت وهو تحت الإصبع → رجفة وتعليق)
  const stopGlide = (el, keepOff) => { if (el._glide) { cancelAnimationFrame(el._glide.raf); el._glide = null; if (!keepOff) el.style.scrollSnapType = ""; } };
  // (v875) صاحب المتجر 28/12/2026: «آخر شي شفتو بالسلة: إذا المربع مو ظاهر كامل عالشاشة ما بقدر أقلّب يمين ويسار، لازم أنزل».
  // عالكمبيوتر ما كان في غير شريط التمرير يلي بآخر الصف. هلق: سهمين جنب العنوان، وسحب بالماوس من أي محل ظاهر. باللمس السحب متل ما هو.
  const rowStep = (r) => { const f = r.firstElementChild; return (f ? f.getBoundingClientRect().width : r.clientWidth / 2) + (parseFloat(getComputedStyle(r).columnGap) || 0); };
  function rowTo(r, d) { // d = كم بطاقة؛ 0 = لأقرب بطاقة
    const st = rowStep(r), mx = r.scrollWidth - r.clientWidth, sg = getComputedStyle(r).direction === "rtl" ? -1 : 1, at = r._glide && r._to != null ? r._to : Math.abs(r.scrollLeft);
    r._to = Math.max(0, Math.min(mx, Math.round(at / st + d) * st)); if (mx - r._to < 8) r._to = mx; glide(r, sg * r._to, d ? 380 : 240);
  }
  function rowNav() {
    app.querySelectorAll(".sec-head+.row").forEach((r) => { const h = r.previousElementSibling; if (h.classList.contains("has-rn") || r.scrollWidth - r.clientWidth < 24) return; const a = h.querySelector("a"), nv = `<span class="rnav${a && a.offsetWidth ? " in" : ""}"><button type="button" data-rn="-1" aria-label="السابق">›</button><button type="button" data-rn="1" aria-label="التالي">‹</button></span>`; h.classList.add("has-rn"); a && a.offsetWidth ? a.insertAdjacentHTML("beforebegin", nv) : h.insertAdjacentHTML("beforeend", nv); });
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-rn]"); if (!b) return; const r = b.closest(".sec-head").nextElementSibling; rowTo(r, +b.dataset.rn * Math.max(1, Math.floor((r.clientWidth + 14) / rowStep(r)))); });
  document.addEventListener("dragstart", (e) => { if (e.target.closest && e.target.closest(".row")) e.preventDefault(); });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button) return; const r = e.target.closest && e.target.closest(".row"); if (!r || r.scrollWidth - r.clientWidth < 24 || (e.target === r && e.offsetY > r.clientHeight)) return;
    const x0 = e.clientX, s0 = r.scrollLeft; let on = false;
    const mv = (m) => { const d = m.clientX - x0; if (!on) { if (Math.abs(d) < 6) return; on = true; stopGlide(r, true); r.style.scrollSnapType = "none"; r.classList.add("drag"); } r.scrollLeft = s0 - d; };
    const no = (c) => { c.preventDefault(); c.stopPropagation(); }, up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); if (!on) return; r.classList.remove("drag"); addEventListener("click", no, true); setTimeout(() => removeEventListener("click", no, true), 60); r._to = null; rowTo(r, 0); };
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
  // product rows that slide sideways by themselves at a steady rhythm (they rest only while a finger is on them)
  let rowTimers = [];
  let tkTimers = [];
  function startTickers() {
    tkTimers.forEach(clearInterval); tkTimers = [];
    const reduce = document.documentElement.classList.contains("reduce");
    app.querySelectorAll("[data-tk-run]").forEach((tr) => {
      const w = tr.firstElementChild.getBoundingClientRect().width || 600, pxs = { slow: 35, normal: 65, fast: 110 }[tr.dataset.sp] || 65;
      tr.style.setProperty("--tk-dur", Math.max(6, w / pxs) + "s");
    });
    app.querySelectorAll("[data-tk-flip],[data-tk-type]").forEach((win) => {
      const sl = [...win.children]; if (sl.length < 2 && !win.hasAttribute("data-tk-type")) return;
      let i = 0; const type = win.hasAttribute("data-tk-type");
      const typeIt = (el) => { const t = el.firstElementChild; if (!t || reduce) return; const full = t.dataset.full || (t.dataset.full = t.textContent); let k = 0; t.textContent = ""; const iv = setInterval(() => { t.textContent = full.slice(0, ++k); if (k >= full.length || !document.contains(t)) clearInterval(iv); }, 45); };
      if (type) typeIt(sl[0]);
      const t = setInterval(() => {
        if (!document.contains(win)) return clearInterval(t);
        if (document.hidden || (win.matches(":hover") && win.closest(".tk-hp"))) return;
        sl[i].classList.remove("on"); sl[i].classList.add("off"); const prev = sl[i];
        i = (i + 1) % sl.length; sl[i].classList.remove("off"); sl[i].classList.add("on");
        setTimeout(() => prev.classList.remove("off"), 700);
        if (type) typeIt(sl[i]);
      }, (+win.dataset.every || 4) * 1000);
      tkTimers.push(t);
    });
  }
  function startRows() {
    rowTimers.forEach((f) => f()); rowTimers = []; // (v677) بلا شرط «تخفيف الحركة»
    app.querySelectorAll(".row[data-auto]").forEach((row) => {
      // بمؤقّت (مو حلقة شغّالة بكل فريم): الصف الواقف ما بيكلّف المتصفح شي
      let seen = !("IntersectionObserver" in window), touching = false, dead = false, rTimer = 0;
      const every = (+row.dataset.auto || 4) * 1000;
      let due = performance.now() + every, left = every;
      const can = () => !dead && seen && !touching && !document.hidden;
      const arm = () => { clearTimeout(rTimer); rTimer = 0; if (can()) rTimer = setTimeout(fire, Math.max(16, due - performance.now())); };
      const bump = () => { due = performance.now() + every; if (!rTimer) arm(); }; // الزبون حرّكو: الانتظار الكامل من جديد
      const rest = () => { left = Math.max(0, due - performance.now()); clearTimeout(rTimer); rTimer = 0; };
      const wake = () => { if (!can()) return; due = performance.now() + left; arm(); };
      const io2 = "IntersectionObserver" in window && new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) wake(); else rest(); }, { threshold: 0.3 });
      if (io2) io2.observe(row);
      const vis = () => { if (document.hidden) rest(); else wake(); };
      document.addEventListener("visibilitychange", vis);
      let stepPx = 0, settleT = 0;
      const press = () => { touching = true; clearTimeout(settleT); stopGlide(row, true); clearTimeout(rTimer); rTimer = 0; };
      // بعد ما يترك الإصبع وتخلص رمية التمرير: إذا المغناطيس طافي (وقّفنا حركة تلقائية بالنص) منكمّل لأقرب كرت بنعومة
      const settle = () => {
        if (touching || row._glide || row.style.scrollSnapType !== "none") return;
        const max = row.scrollWidth - row.clientWidth; if (max <= 4) { row.style.scrollSnapType = ""; return; }
        if (!stepPx) { const f = row.firstElementChild, g = parseFloat(getComputedStyle(row).columnGap) || 0; stepPx = (f ? f.getBoundingClientRect().width : row.clientWidth / 2) + g; }
        const sgn = getComputedStyle(row).direction === "rtl" ? -1 : 1, pos = Math.abs(row.scrollLeft);
        glide(row, sgn * Math.min(max, Math.round(pos / stepPx) * stepPx), 320);
      };
      const lift = () => { touching = false; bump(); clearTimeout(settleT); settleT = setTimeout(settle, 160); };
      // باللمس المتصفح بيبعت pointercancel أول ما يبلّش يمرّر، والإصبع لسّا عالشاشة: ما منعتبرها «ترك» (كانت الحركة التلقائية
      // تبلّش وهو عم يسحب وتتعارك معو). الترك الحقيقي: touchend، أو pointerup للماوس.
      row.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch") press(); }, { passive: true }); row.addEventListener("touchstart", press, { passive: true });
      row.addEventListener("pointerup", (e) => { if (e.pointerType !== "touch") lift(); }, { passive: true });
      ["touchend", "touchcancel"].forEach((ev) => row.addEventListener(ev, (e) => { if (!e.touches || !e.touches.length) lift(); }, { passive: true }));
      // طول ما هو عم يتحرّك بإيد الزبون (سحب أو رمية): الحركة التلقائية بتستنى، وبعد ما يوقف منكمّل للكرت الأقرب
      row.addEventListener("scroll", () => { if (row._glide) return; due = performance.now() + every; if (!touching) { clearTimeout(settleT); settleT = setTimeout(settle, 160); } }, { passive: true });
      row.addEventListener("wheel", bump, { passive: true });
      const next = () => {
        const max = row.scrollWidth - row.clientWidth; if (max <= 4) return;
        if (!stepPx) { const f = row.firstElementChild, g = parseFloat(getComputedStyle(row).columnGap) || 0; stepPx = (f ? f.getBoundingClientRect().width : row.clientWidth / 2) + g; }
        const rtl = getComputedStyle(row).direction === "rtl", sgn = rtl ? -1 : 1, fwd = rowSign() === 1;
        const pos = Math.abs(row.scrollLeft), atEnd = pos >= max - 6, atStart = pos <= 6;
        // snap the target to whole items so every move is exactly one card
        let p = fwd ? (atEnd ? 0 : Math.min(max, Math.round(pos / stepPx + 1) * stepPx)) : (atStart ? max : Math.max(0, Math.round(pos / stepPx - 1) * stepPx));
        if (p > max - 6) p = max;
        glide(row, sgn * p, (fwd ? atEnd : atStart) ? 900 : 650);
      };
      const ro = "ResizeObserver" in window && new ResizeObserver(() => { stepPx = 0; }); if (ro) ro.observe(row);
      const stop = () => { dead = true; clearTimeout(rTimer); clearTimeout(settleT); stopGlide(row); if (io2) io2.disconnect(); if (ro) ro.disconnect(); document.removeEventListener("visibilitychange", vis); };
      const fire = () => {
        rTimer = 0; if (!document.contains(row)) return stop();
        if (!can()) return;
        if (performance.now() + 10 < due) return arm();
        next(); due = performance.now() + every; arm();
      };
      arm();
      rowTimers.push(stop);
    });
  }
  // main slider: fade (default, right → left) or sideways; a thin progress bar shows when the next slide comes
  const dirSign = () => (S && S.design && S.design.slideDir === "ltr" ? -1 : 1);
  // home rows / carousels of groups and products can move their own way (design.rowDir), otherwise like the main slider
  const rowSign = () => { const r = S && S.design && S.design.rowDir; return r === "ltr" ? -1 : r === "rtl" ? 1 : dirSign(); };   // 1 = new slides come from the right (Arabic default), −1 = from the left
  let sliderStop = null;
  function startSlider() {
    if (sliderStop) { sliderStop(); sliderStop = null; }
    const sl = app.querySelector("[data-slider]"); if (!sl) return;
    const tr = sl.querySelector(".sl-track"), slides = [...tr.children], n = slides.length; if (n < 2) return;
    const DIR = dirSign(), D = S.design, fade = sl.classList.contains("fx-fade"), wipe = sl.classList.contains("fx-wipe"), xfade = sl.classList.contains("fx-xfade"), outMs = xfade ? Math.round(Math.min(5, Math.max(0.3, +D.sliderXf || 1.6)) * 1000) + 150 : 1300, dur = Math.min(15, Math.max(2, +D.sliderSpeed || 5)) * 1000;
    const dots = sl.querySelectorAll(".sl-dots span"), bar = sl.querySelector("[data-sl-bar]"), fillDots = sl.querySelector(".sl-dots.fill");
    const fillOf = (k) => (fillDots && dots[k] ? dots[k].firstElementChild : null);
    // الوقت بمؤقّت (مو حلقة شغّالة بكل فريم): السلايدر الواقف ما بيكلّف المتصفح شي
    let cur = 0, due = performance.now() + dur, left = dur, sTimer = 0, frozen = false;
    const setDots = (i) => dots.forEach((d, k) => d.classList.toggle("on", k === i));
    // الخط يلي بيتعبّى (تحت الصورة أو بالنقطة): أنيميشن بيمشي لحالو على كرت الشاشة. قبل كانت الصفحة تكتب عرضو بكل فريم،
    // فالمتصفح يعيد رسم وترتيب طبقات الصفحة كلها 60 مرة بالثانية حتى وانت نازل لتحت (تهنيج بكل الصفحة الرئيسية)
    let fA = [];
    const fillGo = () => {
      fA.forEach((a) => a.cancel()); fA = [];
      for (const el of [bar, fillOf(cur)]) if (el && el.animate) { const a = el.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: dur, easing: "linear", fill: "forwards" }); a.currentTime = Math.max(0, performance.now() - (due - dur)); if (frozen) a.pause(); fA.push(a); }
    };
    const armS = () => { clearTimeout(sTimer); sTimer = 0; if (!frozen) sTimer = setTimeout(fireS, Math.max(16, due - performance.now())); };
    const restartS = () => { due = performance.now() + dur; fillGo(); armS(); };
    // ما بيتحرّك وهو مو ظاهر عالشاشة (الزبون نازل لتحت) أو التاب بالخلفية: بيوقف مطرحو وبيكمّل من نفس المكان لما يرجع
    let seenS = !("IntersectionObserver" in window);
    const freezeS = () => { if (frozen) return; frozen = true; left = Math.max(0, due - performance.now()); clearTimeout(sTimer); sTimer = 0; fA.forEach((a) => a.pause()); };
    const thawS = () => { if (!frozen || document.hidden || !seenS) return; frozen = false; due = performance.now() + left; fA.forEach((a) => { if (a.playState === "paused") a.play(); }); armS(); };
    const ioS = !seenS && new IntersectionObserver(([en]) => { seenS = en.isIntersecting; if (seenS) thawS(); else freezeS(); }, { threshold: 0.05 });
    if (ioS) ioS.observe(sl);
    const visS = () => { if (document.hidden) freezeS(); else thawS(); };
    document.addEventListener("visibilitychange", visS);
    sl.style.setProperty("--kb", dur / 1000 + 1.5 + "s");
    // (16/12/2026، «خلي الموقع سريع»): قبل كانت كل صور الشرايح تنزل بأول ثانية (13 صورة ≈ 600KB) مع إنو بتبين وحدة وحدة.
    // هلق بس الشريحة الجاية بتنزل وبتنفك قبل دورها، فالتبديل ما بيستنّى النت والصفحة بتخف
    const warm = (k) => {
      const s = slides[((k % n) + n) % n]; if (!s) return;
      s.querySelectorAll("source[data-srcset]").forEach((x) => { x.srcset = x.dataset.srcset; x.removeAttribute("data-srcset"); });
      const im = s.querySelector("img"); if (!im) return;
      if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); }
      if (im.loading !== "eager") { im.loading = "eager"; if (im.decode) im.decode().catch(() => {}); }
    };
    setTimeout(() => warm(1), 700);
    // dir: +1 = next (new slide comes from the right, old one leaves to the left), −1 = previous
    const go = (i, dir, fromDrag) => {
      i = (i + n) % n; if (i === cur && fade) return;
      warm(i); warm(i + 1); if (dir < 0) warm(i - 1);
      if (fade) {
        dir = (dir || 1) * DIR;
        sl.style.setProperty("--in", dir > 0 ? "42px" : "-42px"); sl.style.setProperty("--out", dir > 0 ? "-42px" : "42px");
        sl.style.setProperty("--wl", dir > 0 ? "100%" : "0%"); sl.style.setProperty("--wr", dir > 0 ? "0%" : "100%");
        sl.style.setProperty("--ry", dir > 0 ? "1" : "-1");
        if (wipe && !fromDrag) { const s = slides[i]; s.style.transition = "none"; s.style.clipPath = dir > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)"; void s.offsetWidth; s.style.transition = ""; s.style.clipPath = ""; }
        const prev = slides[cur]; prev.classList.remove("on"); prev.classList.add("out"); setTimeout(() => prev.classList.remove("out"), outMs);
        slides[i].classList.remove("out"); slides[i].classList.add("on");
        cur = i; setDots(i);
      } else tr.scrollTo({ left: i * tr.clientWidth, behavior: "smooth" });
      restartS();
    };
    if (!fade) tr.addEventListener("scroll", () => { const c = Math.round(tr.scrollLeft / tr.clientWidth); if (c !== cur) { cur = c; setDots(c); restartS(); warm(Math.abs(c)); warm(Math.abs(c) + 1); } }, { passive: true });
    sl.querySelector(".sl-prev").onclick = () => go(cur - 1, -1);
    sl.querySelector(".sl-next").onclick = () => go(cur + 1, 1);
    dots.forEach((d, k) => (d.onclick = () => go(k, k > cur ? 1 : -1)));
    // the slide follows the finger: drag right → left shows the next one fading in, let go to finish (or snap back)
    let drag = null, dragged = 0;
    const clearDrag = (x) => { if (x) { x.style.transform = ""; x.style.opacity = ""; x.style.visibility = ""; x.style.clipPath = ""; x.style.transition = ""; x.style.zIndex = ""; } };
    // touching it restarts the bottom fill from zero (it keeps running right after)
    sl.addEventListener("pointerdown", (e) => {
      if (!fade || e.button > 0 || e.target.closest(".sl-nav,.sl-dots")) return;
      drag = { x: e.clientX, y: e.clientY, dx: 0, axis: null, t: null, id: e.pointerId, W: 0, base: 0, raf: 0, vx: 0, lx: e.clientX, lt: performance.now() };
    });
    // the picture follows the finger; all style writes are batched into one animation frame (no layout reads inside), so it never stutters
    const paintDrag = () => {
      if (!drag || drag.axis !== "x") return;
      const d = drag, dx = d.dx, W = d.W; d.raf = 0;
      const p = Math.min(1, Math.abs(dx) / (W * 0.55)), nextIs = (dx < 0) === (DIR === 1), ti = nextIs ? (cur + 1) % n : (cur - 1 + n) % n;
      if (d.t != null && d.t !== ti) clearDrag(slides[d.t]);
      d.t = ti;
      const c = slides[cur], t = slides[ti];
      if (wipe) { // the curtain edge follows the finger
        const q = Math.min(1, Math.abs(dx) / W);
        sl.style.setProperty("--wl", dx < 0 ? "100%" : "0%"); sl.style.setProperty("--wr", dx < 0 ? "0%" : "100%");
        c.style.transform = `scale(${1 - q * 0.03})`;
        t.style.visibility = "visible"; t.style.opacity = "1"; t.style.zIndex = "3"; t.style.transition = "none";
        t.style.clipPath = dx < 0 ? `inset(0 0 0 ${(1 - q) * 100}%)` : `inset(0 ${(1 - q) * 100}% 0 0)`;
        return;
      }
      if (xfade) { // the photo under the finger fades away, the next one is already waiting behind it
        c.style.opacity = String(1 - Math.min(1, Math.abs(dx) / (W * 0.45))); t.style.visibility = "visible"; t.style.opacity = "1"; t.style.zIndex = "0"; return;
      }
      c.style.transform = `translate3d(${dx}px,0,0) scale(${1 - p * 0.04})`; c.style.opacity = String(1 - p * 0.85);
      t.style.visibility = "visible"; t.style.opacity = String(p);
      t.style.transform = `translate3d(${(dx < 0 ? 1 : -1) * (1 - p) * W * 0.2}px,0,0) scale(${1.06 - 0.06 * p})`;
    };
    sl.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx0 = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx0) < 8 && Math.abs(dy) < 8) return;
        drag.axis = Math.abs(dx0) > Math.abs(dy) ? "x" : "y";
        if (drag.axis === "x") { restartS(); drag.W = sl.clientWidth || 1; drag.base = dx0 < 0 ? -8 : 8; sl.classList.add("dragging"); try { sl.setPointerCapture(e.pointerId); } catch {} }
      }
      if (drag.axis !== "x") return;
      drag.dx = dx0 - drag.base;                         // starts from 0, no jump when the drag begins
      { const nt = performance.now(), dt = nt - drag.lt; if (dt > 0) drag.vx = drag.vx * 0.5 + ((e.clientX - drag.lx) / dt) * 0.5; drag.lx = e.clientX; drag.lt = nt; }
      if (!drag.raf) drag.raf = requestAnimationFrame(paintDrag);
    });
    const endDrag = () => {
      if (!drag) return;
      const d = drag; drag = null; cancelAnimationFrame(d.raf);
      if (d.axis !== "x") return;                         // a plain tap never touches the fill
      restartS();
      dragged = Date.now();
      const c = slides[cur], t = d.t != null ? slides[d.t] : null, commit = t && (Math.abs(d.dx) > d.W * 0.12 || (Math.abs(d.dx) > 22 && Math.abs(d.vx) > 0.3 && Math.sign(d.vx) === Math.sign(d.dx)));
      sl.classList.remove("dragging");
      clearDrag(c); clearDrag(t); // CSS transitions take it from where the finger left it
      if (commit) { sl.classList.add("quick"); clearTimeout(sl._qt); sl._qt = setTimeout(() => sl.classList.remove("quick"), 520); go(d.t, (d.dx < 0) === (DIR === 1) ? 1 : -1, true); }
    };
    sl.addEventListener("pointerup", endDrag); sl.addEventListener("pointercancel", endDrag);
    sl.addEventListener("click", (e) => { if (Date.now() - dragged < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
    // it NEVER stops for a visitor: no pause on hover, click, touch, drag or scroll — the bottom fill keeps running and the slide flips on time.
    // (if the timer runs out while a finger is still dragging, the drag is cancelled and the next slide comes in).
    // It only rests while it is off the screen or the tab is in the background, and carries on from the same point.
    const fireS = () => {
      sTimer = 0;
      if (!document.contains(sl)) { if (sliderStop) { sliderStop(); sliderStop = null; } return; }
      if (frozen) return;
      if (performance.now() + 10 < due) return armS();
      if (drag && drag.axis === "x") { const d = drag; drag = null; cancelAnimationFrame(d.raf); sl.classList.remove("dragging"); clearDrag(slides[cur]); if (d.t != null) clearDrag(slides[d.t]); dragged = Date.now(); }
      go(cur + (fade ? 1 : DIR), fade ? 1 : DIR);
      if (!sTimer) restartS(); // go() returns early when nothing changes
    };
    sliderStop = () => { clearTimeout(sTimer); sTimer = 0; fA.forEach((a) => a.cancel()); fA = []; if (ioS) ioS.disconnect(); document.removeEventListener("visibilitychange", visS); };
    restartS();
  }
  // «بالنص مع الجوانب»: one item centred on the screen, the one before and after peeking on both sides.
  // size, gap, side size, effect and shape all come from the dashboard; it loops forever and moves by itself.
  const CAR_FX = ["scale", "fade", "cover", "stack", "rise", "flat"], CAR_SH = ["theme", "round", "sharp", "float", "frame", "clean"];
  function carousel(sec, items, cls, o) {
    o = o || {};
    const n = items.length, num = (v, d, lo, hi) => { v = v === "" || v == null || isNaN(+v) ? d : +v; return Math.min(hi, Math.max(lo, v)); };
    const size = num(sec.cSize, o.size || 72, 40, 100), gap = num(sec.cGap, o.gap ?? 14, 0, 60), side = num(sec.cSide, 86, 50, 100);
    const fx = CAR_FX.includes(sec.cFx) ? sec.cFx : "scale", shape = CAR_SH.includes(sec.cShape) ? sec.cShape : "theme";
    const loop = n >= 3 && sec.cLoop !== false, auto = sec.auto === "off" ? 0 : num(sec.speed, o.speedDef || 4, 2, o.speedMax || 10);
    const dots = n > 1 && n <= (o.maxDots || 12) && sec.cDots !== false;
    const bg = sec.noBg ? "transparent" : /^#[0-9a-f]{6}$/i.test(sec.bg || "") ? sec.bg : "";
    const it = (h, i, clone) => `<div class="car-i" data-ci="${i}"${clone ? ' data-clone aria-hidden="true"' : ""}>${clone ? h.replace(/ fetchpriority="high"/, ' loading="lazy"').replace(/<(a|button)\b/g, '<$1 tabindex="-1"') : h}</div>`;
    const real = items.map((h, i) => it(h, i));
    // endless loop: a few copies at each end are enough to fill both sides (full copies of every item tripled the page)
    const K = loop ? Math.min(n, 5) : 0;
    const all = loop ? [...items.slice(n - K).map((h, j) => it(h, n - K + j, 1)), ...real, ...items.slice(0, K).map((h, i) => it(h, i, 1))] : real;
    return `<div class="car ${cls || ""} car-fx-${fx} car-sh-${shape}${sec.showNames === false ? " no-names" : ""}" data-car="${auto}"${loop ? ` data-loop="${K}"` : ""}${bg ? " data-cimg" : ""} style="--cs:${size};--cg:${gap}px;--side:${side / 100}${bg ? `;--cimg:${bg}` : ""}">` +
      `<div class="car-track"><div class="car-rail">${all.join("")}</div></div>` +
      (n > 1 ? `<button type="button" class="car-nav car-prev" aria-label="السابق">›</button><button type="button" class="car-nav car-next" aria-label="التالي">‹</button>` : "") +
      (dots ? `<div class="car-dots${o.fill ? " fill" : ""}">${items.map((_, i) => `<span data-cd="${i}"><i></i></span>`).join("")}</div>` : "") + `</div>`;
  }
  // «لمعة» الأزرار: بس الأزرار الظاهرة عالشاشة بتلمع. كل أنيميشن شغّال بيعيد المتصفح حسابو بكل فريم بيرسمو (سحب، تمرير)،
  // فـ 40 زر عم يلمعوا مخبّايين جوّا السلايدات كانوا يتقّلوا كل سحبة وكل تمرير. الأزرار الجديدة بتنراقب لحالها.
  (function shineWatch() {
    if (!("IntersectionObserver" in window) || !("MutationObserver" in window) || !document.body) { document.documentElement.classList.add("shn-all"); return; }
    const SEL = ".add,.buy-now,.btn-red,.btn-primary";
    const io = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle("shn", e.isIntersecting); });
    const each = (nd, f) => { if (nd.nodeType !== 1) return; if (nd.matches(SEL)) f(nd); nd.querySelectorAll(SEL).forEach(f); };
    each(document.body, (x) => io.observe(x));
    new MutationObserver((ms) => { for (const m of ms) { m.removedNodes.forEach((nd) => each(nd, (x) => io.unobserve(x))); m.addedNodes.forEach((nd) => each(nd, (x) => io.observe(x))); } }).observe(document.body, { childList: true, subtree: true });
  })();
  let carStops = [];
  // after a carousel tap opened a page, the phone still sends its «click» a moment later — on the NEW page, at the same spot
  // (it used to land on the product photo and open the zoom). Swallow that one ghost click.
  let tapGhost = 0;
  window.addEventListener("click", (e) => { if (Date.now() - tapGhost < 900) { tapGhost = 0; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }, true);
  // Carousel engine: no native scrolling at all. The finger moves one transform on the rail and every item's effect
  // (--d) is computed from the same number in the same frame, so the picture can never shake or lag behind the finger.
  let carLazy = null;
  function startCars() {
    carStops.forEach((f) => f()); carStops = []; if (carLazy) { carLazy.disconnect(); carLazy = null; }
    // (v850) السلايدات يلي تحت بتجهز لما الزبون يقرّب منها. كانت كلها تجهز سوا أول ما تفتح الرئيسية، وتعلّق الشاشة نص ثانية على موبايل ضعيف
    const all = [...app.querySelectorAll(".car")], y0 = window.scrollY, view = LREV > 0 ? LREV : y0, now = [], later = [];
    // (منقيس قسم الرئيسية مو السلايد: يلي جوّا قسم لسا مو مرسوم، قياسو بيجبر المتصفح يرسمو)
    for (const c of all) { const t = "IntersectionObserver" in window ? (c.closest(".hsec") || c).getBoundingClientRect() : null, a = t ? t.top + y0 - view : 0, z = t ? t.bottom + y0 - view : 0; (a < innerHeight * 1.25 && z > -innerHeight * 0.5 ? now : later).push(c); }
    now.forEach(carStart); if (!later.length) return;
    const lz = carLazy = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && lz === carLazy) { lz.unobserve(e.target); carStart(e.target); } }, { rootMargin: "900px 0px" });
    later.forEach((c) => lz.observe(c));
  }
  function carStart(car) {
      const reduce = false; // (v677) السلايدات بتتحرّك بسلاسة حتى لو الجهاز طالب «تخفيف الحركة»
      const tr = car.querySelector(".car-track"), rail = car.querySelector(".car-rail"); if (!tr || !rail) return;
      car.querySelectorAll(".car-dim").forEach((x) => x.remove());
      const its = [...rail.children], loop = car.hasAttribute("data-loop"), K = loop ? +car.dataset.loop || its.length / 3 : 0, n = its.length - 2 * K;
      if (!n) return;
      const dots = [...car.querySelectorAll(".car-dots span")], fill = !!car.querySelector(".car-dots.fill"), autoMs = (+car.dataset.car || 0) * 1000;
      const always = car.classList.contains("car-hero");
      const rtl = getComputedStyle(rail).direction === "rtl", vs = rtl ? -1 : 1; // visual sign of "next"
      let step = 0, pos = loop ? K : 0, cur = -1, anim = null, drag = null, dragged = 0, tapped = 0, dead = false, frame = 0;
      let seen = !("IntersectionObserver" in window), hold = 0;
      // التحريك التلقائي بمؤقّت، مو بحلقة requestAnimationFrame شغّالة طول الوقت: الحلقة الدايمة كانت تجبر المتصفح يعيد حساب
      // كل الأنيميشنات وطبقات الصفحة 60 مرة بالثانية حتى والسلايد واقف (تهنيج بكل الصفحة). هلق لما ما في شي عم يتحرّك، ما في شغل.
      let due = performance.now() + autoMs, left = autoMs, timer = 0, frozen = false;
      const dv = new Array(its.length);
      // the look of every item is computed here and written straight to its transform/opacity (GPU only).
      // No CSS variables per item → the browser never has to re-style the cards while they move.
      const fx = (car.className.match(/car-fx-(\w+)/) || [])[1] || "scale", side = parseFloat(car.style.getPropertyValue("--side") || getComputedStyle(car).getPropertyValue("--side")) || 0.86;
      const kids = its.map((el) => el.firstElementChild || el);
      const dims = new Array(its.length);
      const dimOf = (k) => { let x = dims[k]; if (!x) { x = document.createElement("i"); x.className = "car-dim"; kids[k].appendChild(x); dims[k] = x; } return x; };
      // السلاسة (25/11/2026): كل كتابة بتغيّر «بنية» الطبقات (عنصر جديد، شفافية بتنشال وبترجع، ترتيب z) بتخلّي المتصفح
      // يعيد بناء طبقات الصفحة كلها بنص الحركة (هاد كان التعليق). فـ: طبقات التعتيم بتنعمل كلها من الأول، الشفافية دايماً رقم،
      // وترتيب z بس للتأثيرات يلي الكروت فيها فوق بعض (stack/cover) وبس لما يتغيّر الكرت يلي بالنص.
      let farLim = 3;
      const measure = () => { step = its.length > 1 ? Math.abs(its[1].getBoundingClientRect().left - its[0].getBoundingClientRect().left) : its[0].getBoundingClientRect().width; if (!step) step = its[0].offsetWidth || 1; farLim = Math.max(2.2, (tr.clientWidth || step) / 2 / step + 1.4); };
      measure(); // (v850) القياس قبل أي كتابة: المتصفح بيحسب الصفحة مرة وحدة بدل 3 لكل سلايد
      const useDim = fx === "scale" || fx === "cover" || fx === "stack" || fx === "rise", useOp = fx === "fade" || fx === "stack";
      if (useDim) for (let k = 0; k < its.length; k++) dimOf(k);
      const ops = new Array(its.length), dms = new Array(its.length), zs = new Array(its.length);
      const look = (vd, ad) => {
        const c1 = Math.min(ad, 1), dc = Math.max(-1, Math.min(1, vd));
        let tf = "", op = 1, dm = 0, s;
        if (fx === "scale") { s = 1 - (1 - side) * c1; tf = `translate3d(${(-dc * (1 - s) * 50).toFixed(2)}%,0,0) scale(${s.toFixed(4)})`; dm = c1 * 0.2; }
        else if (fx === "fade") { s = 1 - c1 * 0.04; tf = `scale(${s.toFixed(4)})`; op = 1 - c1 * 0.62; }
        else if (fx === "cover") { s = 1 - (1 - side) * c1; tf = `translate3d(${(-dc * (1 - s) * 50).toFixed(2)}%,0,0) perspective(1000px) rotateY(${(-dc * 38).toFixed(2)}deg) scale(${s.toFixed(4)})`; dm = c1 * 0.28; }
        else if (fx === "stack") { const k = Math.min(ad, 1.6); s = Math.max(0.35, 1 - (1 - side) * 1.6 * k); tf = `translate3d(${(-vd * 40).toFixed(2)}%,${(k * 5).toFixed(1)}px,0) scale(${s.toFixed(4)})`; dm = Math.min(0.5, k * 0.22); op = ad > 2 ? Math.max(0, 1 - (ad - 2)) : 1; }
        else if (fx === "rise") { s = 1 - (1 - side) * c1; tf = `translate3d(${(-dc * (1 - s) * 50).toFixed(2)}%,${(c1 * 22).toFixed(1)}px,0) scale(${s.toFixed(4)})`; dm = c1 * 0.1; }
        else tf = "none";
        return { tf, op, dm };
      };
      // الكروت البعيدة عن النص (برّا الشاشة) بتصير «far»: مخفية وبلا طبقة خاصة. قبل كان كل كرت بكل سلايد طبقة لحالها (~200 طبقة
      // بالرئيسية)، والمتصفح لازم يرتّبهن ويبعتهن لكرت الشاشة بكل فريم من السحب، فكان السحب تقيل. هلق بس الكروت القريبة (~5).
      const farS = new Array(its.length);
      const wrap = () => { // stay inside the middle copy; the copies are identical, so the jump is invisible
        if (!loop) return 0;
        let k = 0; if (pos < K - 0.5) k = n; else if (pos >= K + n - 0.5) k = -n;
        if (k) { pos += k; if (anim) { anim.from += k; anim.to += k; } if (drag) drag.p0 += k; }
        return k;
      };
      const paint = () => {
        frame = 0; if (dead) return;
        if (!step) measure();
        rail.style.transform = `translate3d(${-vs * pos * step}px,0,0)`;
        const c = Math.round(pos), from = Math.max(0, c - 4), to = Math.min(its.length - 1, c + 4);
        for (let k = 0; k < its.length; k++) {
          const d = k < from || k > to ? (k < c ? -3 : 3) : Math.max(-3, Math.min(3, k - pos));
          const q = Math.round(d * 500); if (dv[k] === q) continue; dv[k] = q;
          const vd = d * vs, ad = Math.abs(d), L = look(vd, ad), ks = kids[k].style;
          ks.transform = L.tf;
          if (useOp) { const o = L.op.toFixed(3); if (ops[k] !== o) { ops[k] = o; ks.opacity = o; } }
          if (useDim) { const m = L.dm.toFixed(3); if (dms[k] !== m) { dms[k] = m; dims[k].style.opacity = m; } }
          // مين فوق مين: متل ما كان من الأول (الأقرب للنص فوق)، بس منكتبو لما يتغيّر
          const z = 20 - Math.round(ad * 2); if (zs[k] !== z) { zs[k] = z; its[k].style.zIndex = String(z); }
        }
        for (let k = 0; k < its.length; k++) { const f = Math.abs(k - pos) > farLim; if (farS[k] !== f) { farS[k] = f; its[k].classList.toggle("far", f); } }
        const best = Math.max(0, Math.min(its.length - 1, c));
        if (best !== cur) {
          prep(pos);
          if (its[cur]) its[cur].classList.remove("on");
          its[best].classList.add("on"); cur = best;
          const ci = +its[best].dataset.ci; dots.forEach((dd, k) => { dd.classList.toggle("on", k === ci); });
          if (fill) fillGo();
        }
      };
      const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
      // الخط يلي بيتعبّى تحت النقطة: أنيميشن بيمشي لحالو (مو كتابة ستايل بكل فريم، كانت تعيد رسم الصفحة 60 مرة بالثانية)
      let fa = null;
      const fillGo = () => {
        if (fa) { fa.cancel(); fa = null; }
        const f = cur >= 0 && dots[+its[cur].dataset.ci], el = f && f.firstElementChild; if (!el || !el.animate || !autoMs) return;
        fa = el.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: autoMs, easing: "linear", fill: "forwards" });
        fa.currentTime = performance.now() - (due - autoMs); // سالب = لسّا ما بلّش (بعد لمسة بيستنى شوي)
        if (frozen) fa.pause();
      };
      const auto = () => autoMs && n > 1; // (v677) التحرّك التلقائي حتى مع «تخفيف الحركة» بالجهاز (صاحب المتجر: «والتحرك التلقائي؟» على الكمبيوتر)
      const arm = () => { clearTimeout(timer); timer = 0; if (dead || !auto() || frozen || drag) return; timer = setTimeout(fire, Math.max(16, due - performance.now())); };
      const fire = () => {
        timer = 0; if (dead || frozen || drag) return;
        if (!document.contains(car)) { dead = true; return; }
        if (performance.now() + 10 < due) return arm();
        go(always ? dirSign() : rowSign());
      };
      // من جديد: الانتظار الكامل، بيبلّش بعد ما يخلص وقت اللمسة (hold)
      const restart = () => { due = Math.max(performance.now(), always ? 0 : hold) + autoMs; if (fill) fillGo(); arm(); };
      const freeze = () => { if (frozen) return; frozen = true; left = Math.max(0, due - performance.now()); clearTimeout(timer); timer = 0; if (fa) fa.pause(); };
      const thaw = () => { if (!frozen || document.hidden || (!seen && !always)) return; frozen = false; due = performance.now() + left; if (fa && fa.playState === "paused") fa.play(); arm(); };
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      // صور الكروت الجاية: منحمّلها ومنفكّها قبل ما توصل للشاشة. الصورة «lazy» جوّا السلايد ما كانت تبلّش تتحمّل إلا لما
      // تفوت عالشاشة (السلايد بيقصّ الأطراف)، فكان طرف الكرت يبيّن أبيض وبعدين تطلع الصورة فجأة. بس للسلايد الظاهر.
      const preped = new Array(its.length);
      const prep = (at) => {
        if (!seen && !always) return;
        const r = Math.ceil(farLim) + 2, a = Math.max(0, Math.floor(at) - r), b = Math.min(its.length - 1, Math.ceil(at) + r);
        for (let k = a; k <= b; k++) {
          if (preped[k]) continue; preped[k] = 1;
          its[k].querySelectorAll("img").forEach((im) => { if (im.loading === "lazy") im.loading = "eager"; if (im.decode) im.decode().catch(() => {}); });
        }
      };
      const animTo = (target, ms) => {
        if (!loop) target = Math.max(0, Math.min(n - 1, target));
        if (reduce) { pos = target; wrap(); queue(); return; }
        anim = { from: pos, to: target, t: performance.now(), ms: ms || Math.min(650, 320 + Math.abs(target - pos) * 140) };
        prep(target);
        const run = (now) => {
          if (!anim || dead) return;
          const k = Math.min(1, (now - anim.t) / anim.ms); pos = anim.from + (anim.to - anim.from) * ease(k); wrap(); paint();
          if (k < 1) anim.raf = requestAnimationFrame(run); else anim = null;
        };
        anim.raf = requestAnimationFrame(run);
      };
      const stopAnim = () => { if (anim) { cancelAnimationFrame(anim.raf); anim = null; } };
      const go = (dir, k) => { const base = anim ? anim.to : Math.round(pos); animTo(k != null ? k : base + dir); restart(); };
      // finger / mouse
      tr.addEventListener("pointerdown", (e) => {
        if (e.button > 0 || e.target.closest(".car-nav,.car-dots")) return;
        stopAnim(); if (!step) measure();
        drag = { x: e.clientX, y: e.clientY, p0: pos, axis: null, id: e.pointerId, v: 0, sm: [[e.clientX, e.timeStamp || performance.now()]], a: e.target.closest("a[href]"), t: performance.now() };
        hold = performance.now() + 1200; clearTimeout(timer); timer = 0;
      });
      tr.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.axis) {
          // الاتجاه من أول 6px (عرضي إذا مو عامودي بوضوح). الكرت بيلحق الإصبع من هاللحظة بلا ما يضيّع حركتو الأولى:
          // قبل كان يرجّع نقطة البداية لمطرح الإصبع، فالإصبع يمشي 10-15px والكرت واقف (إحساس تقيل)
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          drag.axis = Math.abs(dx) >= Math.abs(dy) * 0.8 ? "x" : "y";
          if (drag.axis === "y") { drag = null; restart(); return; }
          drag.x += Math.sign(dx) * 6; drag.p0 = pos; car.classList.add("dragging"); try { tr.setPointerCapture(e.pointerId); } catch {}
          if (fa) fa.pause();
        }
        // السرعة من آخر 90ms من حركة الإصبع (بتوقيت الحدث نفسو، مو وقت ما وصلنا) → الرمية ما بتطلع عشوائية
        const nt = e.timeStamp || performance.now(); drag.sm.push([e.clientX, nt]); while (drag.sm.length > 2 && nt - drag.sm[0][1] > 90) drag.sm.shift();
        let p = drag.p0 - (vs * (e.clientX - drag.x)) / step;
        if (!loop) { if (p < 0) p *= 0.35; else if (p > n - 1) p = n - 1 + (p - (n - 1)) * 0.35; }
        pos = p; wrap(); queue(); hold = performance.now() + 1200;
      });
      const end = (e) => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const d = drag; drag = null; car.classList.remove("dragging");
        hold = performance.now() + 1200; restart();
        // a plain tap on a card: open it now, on the first tap (don't wait for a «click» that phones sometimes drop mid-animation)
        if (d.axis !== "x" && e && e.type === "pointerup" && d.a && !d.a.target && performance.now() - d.t < 700 && Math.abs(e.clientX - d.x) < 14 && Math.abs(e.clientY - d.y) < 14) {
          const href = d.a.getAttribute("href") || "";
          let r = null;
          if (href.indexOf("#/") === 0) r = href; else if (d.a.origin === location.origin && (d.a.pathname === BASE || d.a.pathname.indexOf(BASE + "/") === 0)) r = d.a.pathname.slice(BASE.length) || "/";
          if (r != null && CLEAN) { tapped = Date.now(); tapGhost = Date.now(); navTo(r); return; }
        }
        if (d.axis !== "x") return;
        dragged = Date.now();
        const s0 = d.sm[0], s1 = d.sm[d.sm.length - 1], st = (e && e.timeStamp) || performance.now();
        const vpx = s1 && s0 && s1[1] > s0[1] && st - s1[1] < 80 ? (s1[0] - s0[0]) / (s1[1] - s0[1]) : 0; // px/ms (إذا وقف الإصبع قبل ما يترك = صفر)
        const vItems = (-vs * vpx) / step * 1000;            // items per second, in "next" direction
        let target = Math.round(pos + Math.max(-3, Math.min(3, vItems * 0.16)));
        if (target === Math.round(d.p0) && Math.abs(pos - d.p0) > 0.12) target += pos > d.p0 ? 1 : -1; // a short decisive swipe still moves one
        // بعد ما يترك: بيكمّل لمكانو بسرعة وبنعومة. رمية سريعة = بنفس سرعة الإصبع (بلا قفزة)، سحبة بطيئة = بيلقط مكانو بأقل من ثلث ثانية
        // (قبل كانت السحبة البطيئة تخلّيه يزحف لحد 0.65 ثانية، فالاستجابة تبيّن تقيلة)
        const dn = Math.abs(target - pos), dist = dn * step, sp = Math.abs(vpx);
        const base = Math.min(520, Math.max(260, dn * 260));
        animTo(target, sp > 0.05 ? Math.max(180, Math.min(base, (3 * dist) / sp)) : base);
      };
      tr.addEventListener("pointerup", end); tr.addEventListener("pointercancel", end);
      // phones hand the touch to the picture under the finger first; moving it to the track fires a "lost capture" on that picture — ignore those
      tr.addEventListener("lostpointercapture", (e) => { if (e.target === tr) end(e); });
      tr.addEventListener("click", (e) => { if (Date.now() - dragged < 350 || Date.now() - tapped < 800) { e.preventDefault(); e.stopPropagation(); } }, true);
      tr.addEventListener("dragstart", (e) => e.preventDefault());
      // trackpad / mouse wheel sideways
      let wheelT = 0;
      tr.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault(); stopAnim(); if (!step) measure();
        pos += (vs * e.deltaX) / step; wrap(); queue(); hold = performance.now() + 1500; clearTimeout(timer); timer = 0;
        clearTimeout(wheelT); wheelT = setTimeout(() => { animTo(Math.round(pos), 300); restart(); }, 120);
      }, { passive: false });
      const prev = car.querySelector(".car-prev"), next = car.querySelector(".car-next");
      if (prev) prev.onclick = () => { hold = performance.now() + 2500; go(-1); };
      if (next) next.onclick = () => { hold = performance.now() + 2500; go(1); };
      dots.forEach((d, k) => (d.onclick = () => { hold = performance.now() + 2500; go(0, loop ? K + k : k); }));
      paint();
      const io = "IntersectionObserver" in window && new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen || always) { thaw(); prep(pos); } else freeze(); }, { threshold: 0.35 });
      if (io) io.observe(car);
      const ro = "ResizeObserver" in window && new ResizeObserver(() => { step = 0; dv.fill(undefined); queue(); });
      if (ro) ro.observe(tr);
      const vis = () => { if (document.hidden) freeze(); else thaw(); };
      document.addEventListener("visibilitychange", vis);
      if (auto()) restart();
      carStops.push(() => { dead = true; stopAnim(); clearTimeout(timer); clearTimeout(wheelT); cancelAnimationFrame(frame); if (fa) fa.cancel(); document.removeEventListener("visibilitychange", vis); if (io) io.disconnect(); if (ro) ro.disconnect(); });
  }
  // «واحد بالنص»: one item in the middle, changing with a fade (right → left)
  function spot(sec, items, cls) {
    const sz = Math.min(100, Math.max(30, +sec.size || 70)), sp = Math.min(10, Math.max(2, +sec.speed || 4));
    const bg = sec.noBg ? "transparent" : /^#[0-9a-f]{6}$/i.test(sec.bg || "") ? sec.bg : "";
    return `<div class="spot ${cls || ""}${sec.showNames === false ? " no-names" : ""}" data-spot="${sec.auto === "off" ? 0 : sp}"${bg ? " data-cimg" : ""} style="--sz:${sz}${bg ? `;--cimg:${bg}` : ""}">${items.map((h, i) => `<div class="spot-i${i ? "" : " on"}">${h}</div>`).join("")}
      ${items.length > 10 ? `<div class="spot-dots spot-count"><button type="button" data-sp-step="-1" aria-label="السابق">›</button><b data-sp-n>1</b> / ${items.length}<button type="button" data-sp-step="1" aria-label="التالي">‹</button></div>`
        : items.length > 1 ? `<div class="spot-dots">${items.map((_, i) => `<span data-sd="${i}" class="${i ? "" : "on"}"></span>`).join("")}</div>` : ""}</div>`;
  }
  let spotTimers = [];
  function startSpots() {
    spotTimers.forEach(clearInterval); spotTimers = [];
    app.querySelectorAll(".spot").forEach((sp) => {
      const its = [...sp.querySelectorAll(":scope > .spot-i")], dots = sp.querySelectorAll(".spot-dots span"), n = its.length; if (n < 2) return;
      let cur = 0, hold = 0;
      const go = (i) => {
        i = (i + n) % n; if (i === cur) return;
        const prev = its[cur]; prev.classList.remove("on"); prev.classList.add("out"); setTimeout(() => prev.classList.remove("out"), 900);
        its[i].classList.remove("out"); its[i].classList.add("on"); cur = i;
        dots.forEach((d, k) => d.classList.toggle("on", k === i));
        const nb = sp.querySelector("[data-sp-n]"); if (nb) nb.textContent = i + 1;
      };
      sp.querySelectorAll("[data-sp-step]").forEach((b) => (b.onclick = () => { go(cur + +b.dataset.spStep); hold = Date.now() + 1500; }));
      dots.forEach((d, k) => (d.onclick = () => { go(k); hold = Date.now() + 1500; }));
      let sx = null;
      sp.addEventListener("pointerdown", (e) => { sx = e.clientX; hold = Date.now() + 2500; }, { passive: true });
      sp.addEventListener("pointerup", (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(dx < 0 ? cur + 1 : cur - 1); }, { passive: true });
      const secs = +sp.dataset.spot; if (!secs) return;
      const t = setInterval(() => { if (!document.contains(sp)) { clearInterval(t); return; } if (!document.hidden && Date.now() > hold) go(cur + dirSign()); }, secs * 1000);
      spotTimers.push(t);
    });
  }

  // ---------- bottom sheet (filter, sort, write a review) ----------
  function openSheet(title, html, bind) {
    closeSheetDom();
    const w = document.createElement("div");
    w.className = "sheet-wrap"; w.setAttribute("data-sheet", "");
    w.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheet-head"><b>${esc(title)}</b><button type="button" class="icon-btn" data-sheet-x aria-label="إغلاق">✕</button></div><div class="sheet-body">${html}</div></div>`;
    document.body.appendChild(w);
    requestAnimationFrame(() => w.classList.add("open"));
    w.addEventListener("click", (e) => { if (e.target === w || e.target.closest("[data-sheet-x]")) closeSheet(); });
    // a swipe on the list scrolls the list only: the page behind does not move
    document.documentElement.classList.add("sheet-lock");
    w.addEventListener("touchmove", (e) => { if (!e.target.closest(".sheet")) e.preventDefault(); }, { passive: false });
    // «فيه أفرع أكتر تحت» while there is more to scroll to
    const sh = w.querySelector(".sheet"), more = document.createElement("div");
    more.className = "sheet-more"; more.hidden = true; more.textContent = "⬇ فيه أكتر تحت"; w.appendChild(more);
    const chk = () => { more.hidden = !(sh.scrollHeight - sh.scrollTop - sh.clientHeight > 24); };
    sh.addEventListener("scroll", chk, { passive: true }); w._chk = chk;
    requestAnimationFrame(() => requestAnimationFrame(chk));
    ovOpen("sheet", closeSheet);
    if (bind) bind(w.querySelector(".sheet-body"));
  }
  function closeSheetDom() { document.querySelectorAll("[data-sheet]").forEach((x) => x.remove()); document.documentElement.classList.remove("sheet-lock"); }
  function closeSheet() { closeSheetDom(); ovShut("sheet"); }


  // ---------- filters: brand, size, colour (read from the product names and options) ----------
  const BRANDS = [["VENUM", "venum|venim|فينوم|فنوم"], ["HOTZO", "hotzo|هوتزو"], ["EVERLAST", "everlast|ايفرلاست"], ["BUKA", "buka|بوكا"], ["FAIRTEX", "fairtex|firtex|fairetx|fairtx|فايرتكس"],
    ["TWINS", "twins|twines|توينز"], ["ADIDAS", "adidas|اديداس"], ["NIKE", "nike|نايك"], ["UFC", "ufc"], ["RIVAL", "rival"], ["LEONE", "leone"], ["REEBOK", "reebok|ريبوك"], ["GREEN HILL", "green hill|green haill"],
    ["TAIPAN", "taipan"], ["YOKKAO", "yokkao|يوكاو"], ["HAYABUSA", "hayabusa"], ["KOBO", "kobo"], ["GNG", "gng"], ["SBD", "sbd"], ["RDX", "rdx"], ["REUSCH", "reusch"], ["MET-RX", "met-?rx"],
    ["TOP KING", "top king"], ["TIGER", "tiger"], ["MUTE", "mute"], ["GORILLA", "gorilla"], ["STARPAK", "starpak"], ["TRX", "trx"], ["BABOLAT", "babolat|babolar"], ["DUNLOP", "dunlop"], ["DIESEL", "diesel"], ["GOLDS GYM", "golds gym"]]
    .map(([n, a]) => [n, new RegExp("(^|[^a-z])(" + a + ")([^a-z]|$)", "i")]);
  const SIZE_RE = /^(\d{1,2}\s?oz|x{0,3}s|m|x{0,3}l|\d{1,2})$/i, OZ_RE = /(\d{1,2})\s?oz\b/gi;
  const COLORS = ["اسود", "ابيض", "احمر", "ازرق", "اخضر", "اصفر", "رمادي", "برتقالي|اورانج", "ذهبي", "فضي", "بنفسجي", "فسفوري", "فوشي", "زهري|زهر|وردي", "بني", "كحلي", "تركواز", "سماوي", "زيتي", "مموه", "شفاف"];
  const facetMemo = new WeakMap();
  function facetsOf(p) {
    let f = facetMemo.get(p); if (f) return f;
    const nm = String(p.name || ""), low = nm.toLowerCase();
    const brand = (BRANDS.find(([, re]) => re.test(low)) || [""])[0];
    const sz = new Set();
    for (const o of (p.options || []).flatMap((q) => String(q).split(" / "))) { const v = o.trim(); if (SIZE_RE.test(v)) sz.add(/oz/i.test(v) ? v.replace(/\s/g, "").toLowerCase() : v.toUpperCase()); }
    for (const m of nm.matchAll(OZ_RE)) sz.add(m[1] + "oz");
    const col = new Set();
    const words = norm(nm + " " + (p.options || []).join(" ")).split(/[\s\-–_]+/);
    for (const c of COLORS) { const A = c.split("|"); if (A.some((x) => words.includes(norm(x)) || words.includes("و" + norm(x)))) col.add(A[0]); } // «أسود وذهبي» = التنين
    f = { brand, sizes: [...sz], colors: [...col] }; facetMemo.set(p, f); return f;
  }
  const sizeRank = (v) => { const oz = /^(\d+)oz$/.exec(v); if (oz) return 100 + +oz[1]; const L = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"].indexOf(v); return L >= 0 ? 200 + L : 300 + (+v || 0); };
  const PRICE_BANDS = [[0, 10, "أقل من $10"], [10, 25, "$10 - $25"], [25, 50, "$25 - $50"], [50, "", "أكتر من $50"]];

  function listing({ title, crumbs, items, key, desc, seoTitle, seoDesc, head }) {
    document.title = seoTitle || `${title} | ${C.name}`; // (v845) قبل كانت كل القوائم بنفس العنوان العام
    const md = document.querySelector('meta[name="description"]'); if (md) md.content = seoDesc || desc || C.seoDescription || "";
    const st = listing.state[key] || (listing.state[key] = { sort: "default", hideOut: false, shown: PAGE, sub: "", min: "", max: "", brands: [], sizes: [], colors: [] });
    if (LNEW) st.shown = PAGE; else if (LREV > 0) st.shown = Math.max(st.shown, Math.ceil((LREV + 1500) / 300) * (innerWidth < 700 ? 2 : 5)); // فتحة جديدة: من الأول. رجوع: قد ما كان نازل
    LNEW = false; LREV = 0;
    const draw = () => {
      if (st.shown < 48 && window.scrollY > 500) st.shown = 48; // نازل بالصفحة (تصفية، أو الأسعار وصلت): ما بتقصر الصفحة من تحت إيدو
      if (NOPR) { st.min = st.max = ""; if (st.sort === "low" || st.sort === "high") st.sort = "default"; }
      let list = items.slice();
      if (st.sub) list = list.filter((p) => inCat(p, st.sub));
      const base = list; // what the brand / size / colour choices are offered from
      if (st.hideOut) list = list.filter((p) => p.inStock);
      if (st.brands.length) list = list.filter((p) => st.brands.includes(facetsOf(p).brand));
      if (st.sizes.length) list = list.filter((p) => facetsOf(p).sizes.some((x) => st.sizes.includes(x)));
      if (st.colors.length) list = list.filter((p) => facetsOf(p).colors.some((x) => st.colors.includes(x)));
      if (st.min !== "") list = list.filter((p) => p.price >= +st.min);
      if (st.max !== "") list = list.filter((p) => p.price <= +st.max);
      if (st.sort === "default" && !key.startsWith("s:")) list = takeTurns(dailyShuffle(list, key)); // a new random order every 6 hours (same within those hours), sections take turns
      if (st.sort === "low") list.sort((a, b) => a.price - b.price);
      else if (st.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "ar"));
      else if (st.sort === "high") list.sort((a, b) => b.price - a.price);
      list.sort(sortStock);
      const subs = key.startsWith("g:") ? C.groups.find((g) => "g:" + g.name === key)?.cats.filter((c) => cats.some((x) => x.name === c)) : null;
      const nf = (st.hideOut ? 1 : 0) + (st.sub ? 1 : 0) + (st.min !== "" || st.max !== "" ? 1 : 0) + st.brands.length + st.sizes.length + st.colors.length;
      // the choices that exist in this list (shown only when there is something to choose between)
      // (v850) بتنحسب بوقت الفراغ أو أول ما يفتح «تصفية»: كانت تنحسب لكل المنتجات قبل ما تبيّن القائمة
      let FC = null; const facets = () => { if (FC) return FC;
        const fx = { brands: new Map(), sizes: new Set(), colors: new Map() };
        for (const p of base) { const f = facetsOf(p); if (f.brand) fx.brands.set(f.brand, (fx.brands.get(f.brand) || 0) + 1); f.sizes.forEach((x) => fx.sizes.add(x)); f.colors.forEach((x) => fx.colors.set(x, (fx.colors.get(x) || 0) + 1)); }
        const brandL = [...fx.brands].sort((a, b) => b[1] - a[1]).map((x) => x[0]), sizeL = [...fx.sizes].sort((a, b) => sizeRank(a) - sizeRank(b)), colorL = [...fx.colors].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
        const bands = PRICE_BANDS.filter(([lo, hi]) => base.some((p) => p.price >= lo && (hi === "" || p.price < hi)));
        return (FC = { brandL, sizeL, colorL, bands });
      };
      (window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 6000 }) : (f) => setTimeout(f, 2500))(() => { if (listing.fk === facets) facets(); }); listing.fk = facets;
      const active = [...st.brands.map((v) => ["brands", v, v]), ...st.sizes.map((v) => ["sizes", v, v]), ...st.colors.map((v) => ["colors", v, v]), ...(st.min !== "" || st.max !== "" ? [["price", "", st.min !== "" && st.max !== "" ? `$${st.min} - $${st.max}` : st.min !== "" ? `من $${st.min}` : `لـ $${st.max}`]] : [])];
      const activeH = active.length ? `<div class="f-active">${active.map(([k, v, t]) => `<button type="button" class="chip on" data-f-rm="${k}" data-v="${esc(v)}">${esc(t)} ✕</button>`).join("")}<button type="button" class="chip f-clear" data-f-rmall>مسح الكل</button></div>` : "";
      // (v777) صاحب المتجر: «ما زبط شي، شيل القسم كلّو فوراً»: دواير الأقسام فوق «كل المنتجات» انشالت (ما عاد تنرسم أبداً)
      const topCats = false && key === "all" ? `<div class="all-cats">${cats.filter((c) => c.count).map((c) => `<a class="ac" href="${cHref(c.name)}"><span class="ac-img">${c.image ? `<img src="${esc(imgW(img(c.image), 240))}" alt="" loading="lazy" decoding="async" width="66" height="66">` : ""}</span><b>${esc(catLabel(c.name))}</b></a>`).join("")}</div>` : "";
      if (nui()) setTimeout(lhCheck, 0); // (14/12/2026، معاينة) الفقرة سطرين و«اقرا أكتر»
      if (LAY.list === "store") app.innerHTML = `<div class="list-hero"><h1>${esc(nui() ? fixAr(title) : title)}</h1>${desc ? (nui() ? `<p class="lh-clamp" data-lh>${esc(desc)}</p><button type="button" class="lh-more" data-lh-more hidden>اقرا أكتر</button>` : `<p>${esc(desc)}</p>`) : ""}</div>${topCats}
        ${head || ""}<div class="list-bar"><button type="button" data-open-filter>${ICON.filter}<span>تصفية${nf ? ` (${nf})` : ""}</span></button><i></i><button type="button" data-open-sort>${ICON.sort}<span>ترتيب</span></button></div>${activeH}
        ${list.length ? `<div class="grid">${cards(list.slice(0, st.shown))}</div>` : `<div class="empty"><b>ما في منتجات هون</b>جرّب تغيّر التصفية أو ابحث باسم المنتج.</div>`}
        ${list.length > st.shown ? `<button class="more" data-more>عرض المزيد</button>` : ""}`;
      else app.innerHTML = `<div class="crumbs">${crumbs}</div><h1 class="page-title">${esc(title)}</h1>${desc ? `<p class="list-desc" data-desc title="اكبس لتقرا الكل">${esc(desc)}</p>` : ""}${topCats}${head || ""}
        ${subs ? `<div class="chips" style="margin-bottom:10px"><button class="chip${st.sub ? "" : " on"}" data-sub="">الكل</button>${subs.map((c) => `<button class="chip${st.sub === c ? " on" : ""}" data-sub="${esc(c)}">${esc(catLabel(c))}</button>`).join("")}</div>` : ""}
        <div class="toolbar">
          <button type="button" class="f-btn" data-open-filter>${ICON.filter}<span>تصفية${nf ? ` (${nf})` : ""}</span></button>
          <label class="check"><input type="checkbox" data-hideout ${st.hideOut ? "checked" : ""}> المتوفر بس</label>
          <select data-sort aria-label="ترتيب">
            <option value="default">الترتيب الافتراضي</option>
            ${NOPR ? "" : `<option value="low" ${st.sort === "low" ? "selected" : ""}>السعر: من الأرخص</option>
            <option value="high" ${st.sort === "high" ? "selected" : ""}>السعر: من الأغلى</option>`}
          </select>
        </div>${activeH}
        ${list.length ? `<div class="grid">${cards(list.slice(0, st.shown))}</div>` : `<div class="empty"><b>ما في منتجات هون</b>جرّب قسم تاني أو ابحث باسم المنتج.</div>`}
        ${list.length > st.shown ? `<button class="more" data-more>عرض المزيد</button>` : ""}`;
      // endless scroll: the next products load by themselves as the customer reaches the end of the list
      const grid = app.querySelector(".grid"), more = app.querySelector("[data-more]");
      const loadMore = () => {
        if (!grid || !document.contains(grid) || st.shown >= list.length) return;
        grid.insertAdjacentHTML("beforeend", list.slice(st.shown, st.shown + MORE).map(card).join(""));
        st.shown += MORE;
        const btn = app.querySelector("[data-more]");
        if (btn) { if (st.shown >= list.length) btn.remove(); }
      };
      if (more && "IntersectionObserver" in window) {
        more.classList.add("auto");
        const io2 = new IntersectionObserver((es) => { if (es[es.length - 1].isIntersecting) { loadMore(); if (st.shown >= list.length) io2.disconnect(); else { io2.unobserve(more); io2.observe(more); } } }, { rootMargin: "99999px 0px 1800px 0px" });
        // الدفعة التانية بعد ما تبيّن صور الأولى (أو أول ما يلمس الشاشة): كانت تسبقها وتأخّرها
        let armed = false; const arm = () => { if (armed) return; armed = true; ["scroll", "touchstart", "wheel", "keydown"].forEach((t) => removeEventListener(t, arm)); if (document.contains(more)) io2.observe(more); };
        if (window.scrollY > 100 || route.n > 1) arm(); else { ["scroll", "touchstart", "wheel", "keydown"].forEach((t) => addEventListener(t, arm, { passive: true })); setTimeout(arm, 1800); }
      }
      // بعد الكبسة: الشاشة بتضوي أول، وبعدها منرسم القائمة (INP)
      const drawSoon = () => { let d = false; const go = () => { if (!d) { d = true; draw(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); };
      app.onclick = (e) => {
        if (e.target.closest("[data-open-sort]")) {
          openSheet("ترتيب", `<div class="sh-opts">${[["default", "الترتيب الافتراضي"], ["low", "السعر: من الأقل للأعلى"], ["high", "السعر: من الأعلى للأقل"], ["name", "الاسم: أ - ي"]].filter(([v]) => !(NOPR && (v === "low" || v === "high"))).map(([v, t]) => `<label class="sh-opt"><input type="radio" name="sort" value="${v}" ${st.sort === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div>`,
            (box) => { box.addEventListener("change", () => { st.sort = box.querySelector("[name=sort]:checked").value; closeSheet(); drawSoon(); }); });
          return;
        }
        if (e.target.closest("[data-open-filter]")) {
          const subs2 = subs || [], { brandL, sizeL, colorL, bands } = facets();
          openSheet("تصفية", `<label class="sh-switch"><span>المتوفر بس</span><input type="checkbox" data-f-out ${st.hideOut ? "checked" : ""}></label>
            ${subs2.length ? `<div class="sh-lbl">القسم</div><div class="chips"><button type="button" class="chip${st.sub ? "" : " on"}" data-f-sub="">الكل</button>${subs2.map((c) => `<button type="button" class="chip${st.sub === c ? " on" : ""}" data-f-sub="${esc(c)}">${esc(catLabel(c))}</button>`).join("")}</div>` : ""}
            ${brandL.length > 1 ? `<div class="sh-lbl">الماركة</div><div class="chips f-multi">${brandL.map((v) => `<button type="button" class="chip${st.brands.includes(v) ? " on" : ""}" data-f-pick="brands" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div>` : ""}
            ${sizeL.length > 1 ? `<div class="sh-lbl">المقاس / الوزن</div><div class="chips f-multi">${sizeL.map((v) => `<button type="button" class="chip${st.sizes.includes(v) ? " on" : ""}" data-f-pick="sizes" data-v="${esc(v)}" dir="ltr">${esc(v)}</button>`).join("")}</div>` : ""}
            ${colorL.length > 1 ? `<div class="sh-lbl">اللون</div><div class="chips f-multi">${colorL.map((v) => `<button type="button" class="chip${st.colors.includes(v) ? " on" : ""}" data-f-pick="colors" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div>` : ""}
            ${NOPR ? "<div hidden>" : "<div>"}<div class="sh-lbl">السعر</div>${bands.length > 1 ? `<div class="chips f-bands">${bands.map(([lo, hi, t]) => `<button type="button" class="chip${String(st.min) === String(lo || "") && String(st.max) === String(hi) ? " on" : ""}" data-f-band="${lo}|${hi}">${t}</button>`).join("")}</div>` : ""}
            <div class="sh-price"><input type="number" inputmode="decimal" min="0" placeholder="من" data-f-min value="${esc(st.min)}"><span>—</span><input type="number" inputmode="decimal" min="0" placeholder="لـ" data-f-max value="${esc(st.max)}"></div></div>
            <div class="sh-btns"><button type="button" class="btn btn-dark" data-f-apply>عرض النتائج</button><button type="button" class="btn btn-ghost" data-f-clear>مسح الكل</button></div>`,
            (box) => {
              let sub = st.sub; const pick = { brands: st.brands.slice(), sizes: st.sizes.slice(), colors: st.colors.slice() };
              box.addEventListener("click", (ev) => {
                const c = ev.target.closest("[data-f-sub]");
                if (c) { sub = c.dataset.fSub; box.querySelectorAll("[data-f-sub]").forEach((x) => x.classList.toggle("on", x === c)); }
                const pk = ev.target.closest("[data-f-pick]");
                if (pk) { const L = pick[pk.dataset.fPick], v = pk.dataset.v, i = L.indexOf(v); if (i >= 0) L.splice(i, 1); else L.push(v); pk.classList.toggle("on", i < 0); }
                const bd = ev.target.closest("[data-f-band]");
                if (bd) { const [lo, hi] = bd.dataset.fBand.split("|"), on = !bd.classList.contains("on"); box.querySelectorAll("[data-f-band]").forEach((x) => x.classList.remove("on")); if (on) bd.classList.add("on"); box.querySelector("[data-f-min]").value = on && +lo ? lo : ""; box.querySelector("[data-f-max]").value = on ? hi : ""; }
                if (ev.target.closest("[data-f-clear]")) { Object.assign(st, { hideOut: false, sub: "", min: "", max: "", brands: [], sizes: [], colors: [], shown: PAGE }); closeSheet(); drawSoon(); }
                if (ev.target.closest("[data-f-apply]")) {
                  Object.assign(st, { hideOut: box.querySelector("[data-f-out]").checked, sub, min: box.querySelector("[data-f-min]").value.trim(), max: box.querySelector("[data-f-max]").value.trim(), ...pick, shown: PAGE });
                  closeSheet(); drawSoon();
                }
              });
            });
          return;
        }
        if (e.target.closest("[data-more]")) loadMore();
        const dsc = e.target.closest("[data-desc]"); if (dsc) { dsc.classList.toggle("open"); return; }
        const rm = e.target.closest("[data-f-rm]");
        if (rm) { const k = rm.dataset.fRm; if (k === "price") { st.min = ""; st.max = ""; } else st[k] = st[k].filter((x) => x !== rm.dataset.v); st.shown = PAGE; drawSoon(); return; }
        if (e.target.closest("[data-f-rmall]")) { Object.assign(st, { hideOut: false, sub: "", min: "", max: "", brands: [], sizes: [], colors: [], shown: PAGE }); drawSoon(); return; }
        const s = e.target.closest("[data-sub]");
        if (s) { st.sub = s.dataset.sub; st.shown = PAGE; drawSoon(); }
      };
      app.onchange = (e) => {
        if (e.target.matches("[data-sort]")) { st.sort = e.target.value; drawSoon(); }
        if (e.target.matches("[data-hideout]")) { st.hideOut = e.target.checked; st.shown = PAGE; drawSoon(); }
      };
    };
    draw();
  }
  listing.state = {}; let LNEW = false, LREV = 0;

  // «## title» lines and «- item» lines → readable sections
  function detailsH(t) {
    let h = "", open = false;
    for (const raw of String(t || "").split("\n")) {
      const l = raw.trim(); if (!l) continue;
      if (/^#{1,3}\s*/.test(l)) { if (open) { h += "</ul>"; open = false; } h += `<h4 class="dt-h">${esc(l.replace(/^#{1,3}\s*/, ""))}</h4>`; }
      else if (/^[-•*]\s*/.test(l)) { if (!open) { h += '<ul class="dt-l">'; open = true; } h += `<li>${esc(l.replace(/^[-•*]\s*/, ""))}</li>`; }
      else { if (open) { h += "</ul>"; open = false; } h += `<p>${esc(l)}</p>`; }
    }
    return `<div class="details">${h}${open ? "</ul>" : ""}</div>`;
  }
  function product(id) {
    const p = byId.get(id);
    if (!p) { const t = products.find((x) => (x.aliases || []).includes(id)); if (t) { navTo("#/p/" + encodeURIComponent(t.id), true); return; } }
    if (!p && !srvOk) { app.innerHTML = '<div class="loading">جاري التحميل…</div>'; app.onclick = null; route.pend = 1; return; } // (v850) مو بنسخة الجهاز: يمكن جديد، منستنّى السيرفر
    if (!p) { nfView("ما لقينا هالمنتج", String(id || "").replace(/[-_]+/g, " ")); return; }
    document.title = `${p.name} | ${C.name}`;
    const np = p.price == null, gst = np && !acct(); // (v845) زائر بلا حساب: السعر والشراء بعد التسجيل
    const g = groupOf(p.category);
    let opt = "", qty = 1;
    const related = products.filter((x) => x.id !== p.id && x.inStock && inCat(x, p.category)).slice(0, 10);
    { const rc = store.get("ko_recent", []).filter((i) => i !== p.id); rc.unshift(p.id); store.set("ko_recent", rc.slice(0, 12)); }
    const pics = (p.images && p.images.length ? p.images : [p.image]).filter(Boolean);
    const PG = pgOf(S.design), PGX = PG.fx !== "slide" && pics.length > 1;
    const waText = encodeURIComponent(`مرحبا، بدي استفسر عن: ${p.name}\n${location.href}`);
    const ST2 = LAY.pdp === "store", revOn = S.design.reviews !== false;
    const num = (n) => (LAY.price === "arabic" ? arN(Number(n)) : String(n));
    const rateTxt = (rt, rc) => (rc ? `${num(rt)}/${num(5)} - ${num(rc)} ${rc === 1 ? "تقييم" : "تقييمات"}` : `${num(0)}/${num(5)} - لا توجد تقييمات`);
    const crumbsH = ST2 ? `<nav class="crumbs pcrumbs"><a href="#/all">متجر</a>${ICON.chev}<a href="${cHref(p.category)}">${esc(catLabel(p.category))}</a></nav>`
      : `<div class="crumbs"><a href="#/">الرئيسية</a> / ${g ? `<a href="#/g/${encodeURIComponent(g.name)}">${esc(g.name)}</a> / ` : ""}<a href="${cHref(p.category)}">${esc(catLabel(p.category))}</a></div>`;
    const qtyH = `<div class="qty"><button data-q="1" aria-label="زيادة">+</button><input data-qty value="1" inputmode="numeric" aria-label="الكمية"><button data-q="-1" aria-label="إنقاص">−</button></div>`;
    const optsH = (p.options || []).length ? `<div class="opt-label">اختار: <span data-optname style="color:var(--muted);font-weight:400"></span></div>
            <div class="opts">${p.options.map((o) => `<button class="opt" data-opt="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : "";
    const waBtn = `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${waText}">اسأل على واتساب</a>`;
    // (v551) «خبّرني لما يرجع» (صاحب المتجر 6/12/2026): بتوصل رسالة واتساب أوتوماتيك لما يرجع المنتج يتوفّر.
    // الحالة من الجهاز (ko_stk)، فما في أي طلب زيادة وقت فتح الصفحة. الطلب للسيرفر بس لما الزبون يكبس
    const stkL = () => { const L = store.get("ko_stk", []); return Array.isArray(L) ? L : []; };
    if (p.inStock && stkL().includes(p.id)) store.set("ko_stk", stkL().filter((x) => x !== p.id)); // رجع توفّر: التنبيه خلص
    const stkH = () => stkL().includes(p.id)
      ? `<div class="stk-box on" data-stk><b>✅ رح نخبّرك عالواتساب أول ما يرجع</b><button type="button" class="link-btn" data-stk-off>إلغاء</button></div>`
      : `<div class="stk-box" data-stk><button type="button" class="btn btn-dark stk-btn" data-stk-ask>🔔 خبّرني لما يرجع</button><small>بتوصلك رسالة واتساب أول ما يرجع يتوفّر.</small></div>`;
    const soldOut = `${stkH()}<a class="wa-link" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(`مرحبا، إيمتى بيرجع يتوفر: ${p.name}؟\n${location.href}`)}">💬 عندك سؤال؟ راسلنا على واتساب</a>`;
    const stkGo = async (off, btn) => {
      const A = acct();
      if (!A) { authView(() => product(p.id), "لنخبّرك لما يرجع المنتج، ادخل على حسابك (مرة وحدة بس)."); return; }
      if (btn.disabled) return; btn.disabled = true; const lbl = btn.textContent; btn.textContent = "لحظة…";
      const back = (m) => { btn.disabled = false; btn.textContent = lbl; if (m) toast(m); };
      try {
        const r = await fetch("/api/acct/stock-ask", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: JSON.stringify({ id: p.id, off: off ? 1 : 0 }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.ok) {
          const L = stkL().filter((x) => x !== p.id); if (!off) L.unshift(p.id); store.set("ko_stk", L.slice(0, 200));
          const box = app.querySelector("[data-stk]"); if (box) box.outerHTML = stkH(); // بس هالمربع بيتبدّل، الصفحة ما بتنرسم من جديد
          if (!off) { try { soundOk(); } catch {} }
          toast(off ? "انلغى التنبيه" : "✅ تمام! أول ما يرجع بنبعتلك واتساب");
          return;
        }
        back(esc(j.error || "صار خطأ، جرّب كمان مرة"));
      } catch { back("ما في اتصال، جرّب كمان مرة"); }
    };
    const gstBuy = `<div class="buy-line gp-line" data-buyline>${gpBtn(p.id, "btn btn-black gp-go")}</div><small class="gp-note">التسجيل مجاني وبياخد ثواني، وبعدو بتشوف كل الأسعار وبتطلب.</small>`;
    const infoStore = `<h1>${esc(p.name)}</h1>
          ${revOn ? `<div class="rate-line">${stars(p.rt)}<span data-rate-txt>${rateTxt(p.rt, p.rc)}</span></div>` : ""}
          <div class="pprice">${gst ? gpOff(p) : `${p.inStock ? offH(p) : ""}<span class="price">${priceH(p)}</span>`}${p.inStock ? "" : '<em class="sold-out">خالص</em>'}</div>
          ${optsH}
          ${gst && p.inStock ? `${gstBuy}<a class="wa-link" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${waText}">💬 عندك سؤال؟ راسلنا على واتساب</a>` : p.inStock ? `<div class="buy-line" data-buyline>${qtyH}<button class="btn btn-black" data-buy>${ICON.cart}<span>أضف إلى السلّة</span></button></div>
            ${S.design.buyNow ? '<button class="btn btn-outline wide" data-buy data-now>اشتري الآن</button>' : ""}
            <a class="wa-link" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${waText}">💬 عندك سؤال؟ راسلنا على واتساب</a>` : soldOut}
          <div class="ptabs" data-ptabs><div class="ptab-heads"><button type="button" class="on" data-ptab-btn="d">وصف المنتج</button><button type="button" data-ptab-btn="s" hidden>المواصفات</button><button type="button" data-ptab-btn="t" hidden>التفاصيل</button></div>
            <div class="ptab" data-ptab="d"><p>${esc(p.name)}</p></div><div class="ptab" data-ptab="s" hidden></div><div class="ptab" data-ptab="t" hidden></div></div>`;
    const reviewsH = revOn ? `<section class="reviews" data-reviews>
        <h2 class="rv-title">التقييمات</h2>
        <div class="rv-mini"><div class="rv-avg"><b data-rv-avg>${num(p.rt || 0)}</b>${stars(p.rt)}<small data-rv-count>${p.rc ? `${num(p.rc)} ${p.rc === 1 ? "تقييم" : "تقييمات"}` : "لسا ما في تقييمات"}</small></div>
          <details class="rv-dist"><summary>التفاصيل</summary><div class="rv-bars" data-rv-bars>${[5, 4, 3, 2, 1].map((i) => `<div><span>${num(i)}</span><i><em></em></i><span>${num(0)}</span></div>`).join("")}</div></details></div>
        <form class="rv-write" data-rv-form data-pid="${esc(p.id)}" novalidate><b class="rv-wt">✎ اكتب رأيك</b>
          <div class="rv-pick" data-rv-pick>${[1, 2, 3, 4, 5].map((i) => `<button type="button" class="on" data-r="${i}" aria-label="${i} نجوم">★</button>`).join("")}</div>
          ${rvNameH()}
          <textarea data-rv-text maxlength="600" rows="2" placeholder="شو رأيك بالمنتج؟ كيف الجودة والمقاس؟"></textarea>
          <div class="rv-wf"><p class="rv-msg" data-rv-msg></p><button type="submit" class="btn btn-dark" data-rv-send>إرسال</button></div></form>
        <div class="rv-list" data-rv-list><p class="rv-empty">لا توجد تقييمات لك بعد!</p></div></section>` : "";
    const relatedH = !related.length ? "" : ST2
      ? `<div class="sec-head rel"><h2>منتجات مشابهة</h2><a href="#/all">شاهد جميع المنتجات</a></div><div class="grid">${related.slice(0, 8).map(card).join("")}</div>`
      : `<div class="sec-head"><h2>منتجات مشابهة</h2><a href="${cHref(p.category)}">عرض القسم ←</a></div><div class="row">${related.map(card).join("")}</div>`;
    app.innerHTML = `${crumbsH}
      <div class="pdp">
        <div class="pdp-media">${(() => {
          const stamp = p.inStock ? "" : '<span class="out-stamp big">خالص</span>';
          if (!pics.length) return `<div class="gal-wrap"><div class="pdp-img"><img src="${esc(img(""))}" alt=""></div>${stamp}</div>${lkH(p)}`;
          const many = pics.length > 1;
          return `<div class="gal-wrap">
              ${PGX ? `<div class="pdp-img gallery pg-fx pg-${PG.fx}" data-gallery dir="ltr">${pics.map((u, i) => `<img data-zoom="${i}" src="${esc(imgW(u, 1080))}"${imgSet(u, PDP_W, PDP_SIZES)} alt="${esc(p.name)} ${i + 1}" ${i ? 'loading="lazy" decoding="async" fetchpriority="low"' : 'fetchpriority="high" data-nofx class="cur"'} draggable="false">`).join("")}</div>`
              : `<div class="pdp-img gallery" data-gallery dir="ltr">${(many ? [0, ...[...pics.keys()].reverse(), pics.length - 1] : [0]).map((i, k) => `<img data-zoom="${i}" src="${esc(imgW(pics[i], 1080))}"${imgSet(pics[i], PDP_W, PDP_SIZES)} alt="${esc(p.name)} ${i + 1}" ${k === (many ? pics.length : 0) ? 'fetchpriority="high" data-nofx' : 'loading="lazy" decoding="async" fetchpriority="low"'} draggable="false">`).join("")}</div>`}
              ${many ? `<span class="gal-count" data-gcount>1/${pics.length}</span><div class="dots" data-dots>${pics.map((_, i) => `<span class="${i ? "" : "on"}"></span>`).join("")}</div>` : ""}
              <span class="zoom-hint" aria-hidden="true">🔍</span>${stamp}
              ${many && PG.arrows ? `<button type="button" class="gal-arrow next" data-gnav="1" aria-label="الصورة التالية">${ICON.chev}</button><button type="button" class="gal-arrow prev" data-gnav="-1" aria-label="الصورة السابقة">${ICON.chev}</button>` : ""}
            </div>${lkH(p)}
            ${many ? `<div class="pdp-thumbs" dir="ltr">${pics.map((u, i) => `<button class="${i ? "" : "on"}" data-pic="${i}" aria-label="صورة ${i + 1}"><img src="${esc(imgW((p.thumbs && p.thumbs[i]) || (i ? u : img(p.thumb || u)), 160))}" alt="" loading="lazy" decoding="async" fetchpriority="low"></button>`).join("")}</div>` : ""}`;
        })()}</div>
        <div class="pdp-info">${ST2 ? infoStore : `
          <h1>${esc(p.name)}</h1>
          ${revOn && p.rc ? `<div class="rate-line">${stars(p.rt)}<span data-rate-txt>${rateTxt(p.rt, p.rc)}</span></div>` : ""}
          <div>${gst ? gpOff(p) : `<span class="price">${priceH(p)}</span>`}
          ${p.inStock ? `${gst ? "" : offH(p)}<span class="stock in">● متوفر</span>` : '<em class="sold-out">خالص</em>'}</div>
          ${(p.options || []).length ? `<div class="opt-label">اختار: <span data-optname style="color:var(--muted);font-weight:400"></span></div>
            <div class="opts">${p.options.map((o) => `<button class="opt" data-opt="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : ""}
          ${gst && p.inStock ? gstBuy : p.inStock ? `<div class="opt-label">الكمية</div>
          <div class="qty"><button data-q="1" aria-label="زيادة">+</button><input data-qty value="1" inputmode="numeric" aria-label="الكمية"><button data-q="-1" aria-label="إنقاص">−</button></div>
          <div class="buy-row"><button class="btn btn-red" data-buy>أضف للسلة</button>${S.design.buyNow ? '<button class="btn btn-dark" data-buy data-now>اشتري الآن</button>' : ""}<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${waText}">اسأل على واتساب</a></div>`
          : soldOut}
          <div class="pdp-desc" data-desc hidden></div>
          <div class="info-list">
            <div>🚚 داخل دمشق توصيل لباب البيت، وباقي المحافظات ${(() => { const L = shipNames().filter((x) => !/يلا/.test(x)); return L.length ? "شحن مع " + esc(L.join(" أو ")) : "شحن"; })()}</div>
            <div>💬 أي سؤال؟ راسلنا على واتساب</div>
          </div>
          ${(p.sports || []).length ? `<div class="tags">${p.sports.map((s) => `<span>${esc(s)}</span>`).join("")}</div>` : ""}`}
        </div>
      </div>
      ${reviewsH}
      ${relatedH}`;
    fetch("/api/product-info?id=" + encodeURIComponent(p.id)).then((r) => (r.ok ? r.json() : null)).then((info) => {
      if (ST2) {
        if (!info) return;
        const d = app.querySelector('[data-ptab="d"]'), sp = app.querySelector('[data-ptab="s"]');
        if (d && info.description) d.innerHTML = `<p>${esc(info.description)}</p>`;
        if (sp && (info.specs || []).length) { sp.innerHTML = `<table class="specs">${info.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`; app.querySelector('[data-ptab-btn="s"]').hidden = false; }
        const tt = app.querySelector('[data-ptab="t"]'); if (tt && info.details) { tt.innerHTML = detailsH(info.details); app.querySelector('[data-ptab-btn="t"]').hidden = false; }
        return;
      }
      const box = app.querySelector("[data-desc]");
      if (!box || !info || (!info.description && !(info.specs || []).length)) return;
      box.innerHTML = `${info.description ? `<h3>الوصف</h3><p>${esc(info.description)}</p>` : ""}
        ${(info.specs || []).length ? `<h3>المواصفات</h3><table class="specs">${info.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>` : ""}
        ${info.details ? `<h3>التفاصيل</h3>${detailsH(info.details)}` : ""}`;
      box.hidden = false;
    }).catch(() => {});
    const gal = app.querySelector("[data-gallery]");
    // magnifier on mouse hover (computer only) when chosen in the dashboard; click still opens the full-screen viewer
    if (S.design.zoomMode === "hover" && matchMedia("(hover:hover) and (pointer:fine)").matches) {
      app.querySelectorAll(".pdp-img img").forEach((im) => {
        im.addEventListener("mousemove", (e) => { const r = im.getBoundingClientRect(); im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; im.classList.add("hz"); });
        im.addEventListener("mouseleave", () => im.classList.remove("hz"));
      });
    }
    // endless carousel: a copy of the last photo sits before the first and a copy of the first after the last,
    // so swiping either way never stops; when we land on a copy we jump silently to the real photo.
    const many = pics.length > 1, W = () => gal.clientWidth;
    const realIdx = (slot) => (slot - 1 + pics.length) % pics.length;
    // slots are laid out right → left (the next photo comes in from the left and the strip moves to the right)
    const goSlot = (slot, smooth) => gal.scrollTo({ left: (pics.length + 1 - slot) * W(), behavior: smooth ? "smooth" : "instant" });
    const slotNow = () => pics.length + 1 - Math.round(gal.scrollLeft / W());
    if (gal && many && !PGX) requestAnimationFrame(() => goSlot(1, false));
    // effect mode (fade / zoom / flip / cube / blur / push): photos stacked, one shown, the chosen animation between them
    let fxCur = 0, fxBusy = false;
    const fxShow = (i, dir) => {
      if (!gal || !PGX) return;
      i = (i + pics.length) % pics.length; if (i === fxCur || fxBusy) return;
      const ims = gal.querySelectorAll("img"), a0 = ims[fxCur], a1 = ims[i];
      dir = dir || (i > fxCur ? 1 : -1); gal.dataset.dir = dir > 0 ? "n" : "p";
      fxBusy = true; a1.loading = "eager";
      a0.classList.remove("cur", "in"); a0.classList.add("out"); a1.classList.remove("out"); a1.classList.add("cur", "in");
      fxCur = i; setActive(i);
      setTimeout(() => { a0.classList.remove("out"); a1.classList.remove("in"); fxBusy = false; }, PG.ms + 30);
    };
    if (gal && PGX) {
      let x0 = null, y0 = 0;
      gal.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; });
      gal.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { gal.dataset.swiped = "1"; setTimeout(() => delete gal.dataset.swiped, 50); fxShow(fxCur + (dx > 0 ? 1 : -1), dx > 0 ? 1 : -1); } });
      gal.addEventListener("pointercancel", () => (x0 = null));
    }
    // autoplay (stops while the visitor touches the photos)
    if (gal && many && PG.auto) {
      let hold = false; const t = setInterval(() => {
        if (!document.contains(gal)) return clearInterval(t);
        if (hold || document.hidden) return;
        if (PGX) fxShow(fxCur + 1, 1); else goSlot(slotNow() + 1, true);
      }, PG.speed * 1000);
      gal.addEventListener("pointerdown", () => (hold = true)); gal.addEventListener("pointerup", () => setTimeout(() => (hold = false), 4000));
      gal.addEventListener("mouseenter", () => (hold = true)); gal.addEventListener("mouseleave", () => (hold = false));
    }
    const setActive = (i) => {
      app.querySelectorAll("[data-pic]").forEach((b) => b.classList.toggle("on", +b.dataset.pic === i));
      app.querySelectorAll("[data-dots] span").forEach((d, k) => d.classList.toggle("on", k === i));
      const c = app.querySelector("[data-gcount]"); if (c) c.textContent = `${i + 1}/${pics.length}`;
    };
    if (gal && many && !PGX) {
      let settle;
      gal.addEventListener("scroll", () => {
        const slot = slotNow();
        setActive(realIdx(slot));
        clearTimeout(settle);
        settle = setTimeout(() => {
          const s2 = slotNow();
          if (s2 === 0) goSlot(pics.length, false);
          else if (s2 === pics.length + 1) goSlot(1, false);
        }, 120);
      }, { passive: true });
    }
    const doBuy = (now) => {
      if ((p.options || []).length && !opt) { toast("اختار اللون / المقاس أول"); const o = app.querySelector(".opts"); if (o) o.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      const qi = $("[data-qty]");
      qty = Math.max(1, Math.min(99, parseInt(qi && qi.value) || 1));
      if (addToCart(p.id, opt, qty, !!now) === false) return;
      if (now) navTo("#/checkout"); else flyToCart(app.querySelector("[data-buyline] button, [data-buy]"));
    };
    // reviews: summary, bars and list
    if (revOn && koOwn()) fbComments(p); // التعليقات متل الفيسبوك (لصاحب المتجر هلق)
    if (revOn) fetch("/api/reviews?id=" + encodeURIComponent(p.id)).then((r) => (r.ok ? r.json() : [])).then((list) => {
      if (!Array.isArray(list) || !list.length || !document.contains(app.querySelector("[data-reviews]"))) return;
      const n = list.length, avg = Math.round((list.reduce((a, r) => a + r.rating, 0) / n) * 10) / 10;
      app.querySelector("[data-rv-avg]").textContent = num(avg);
      { const st0 = app.querySelector(".rv-avg .stars"); if (st0) st0.outerHTML = stars(avg); }
      app.querySelector("[data-rv-count]").textContent = `${num(n)} ${n === 1 ? "تقييم" : "تقييمات"}`;
      const rt = app.querySelector("[data-rate-txt]"); if (rt) { rt.textContent = rateTxt(avg, n); rt.previousElementSibling.outerHTML = stars(avg); }
      app.querySelectorAll("[data-rv-bars]>div").forEach((row, k) => { const c = list.filter((r) => r.rating === 5 - k).length; row.querySelector("em").style.width = (c / n) * 100 + "%"; row.lastElementChild.textContent = num(c); });
      app.querySelector("[data-rv-list]").innerHTML = list.map((r) => `<article class="rv-item"><div class="rv-top"><b>${esc(r.name)}</b>${stars(r.rating)}<small>${new Date(r.at).toLocaleDateString("ar-SY")}</small></div>${r.text ? `<p>${esc(r.text)}</p>` : ""}</article>`).join("");
    }).catch(() => {});
    if (p.inStock && !np) { const an = app.querySelector("[data-buyline]") || app.querySelector(".buy-row"); const extra = shipBarH(cartTotal()) + trustH() + (nui() ? bundleBoxH(p) : ""); if (an && extra) { const last = an.parentNode.querySelector("[data-buy][data-now]") || an; last.insertAdjacentHTML("afterend", extra); } }
    // sticky "add to cart" bar when the main button scrolls away (store product page)
    const sticky = $("[data-sticky]"), bl = app.querySelector("[data-buyline]");
    const kfinSb = document.documentElement.dataset.kth === "final" && document.documentElement.hasAttribute("data-kown"); // (v766) النهائي بحساب صاحب المتجر: شريط السلة الثابت
    if ((ST2 || kfinSb) && sticky && bl && "IntersectionObserver" in window) {
      sticky.innerHTML = `${kfinSb && (p.image || p.thumb) ? `<img class="sb-img" src="${esc(imgW(p.image || p.thumb, 120))}" alt="" width="48" height="48">` : ""}<div class="sb-info"><b>${esc(p.name)}</b>${gst ? "" : `<span class="price">${priceH(p)}</span>`}</div>${gst ? gpBtn(p.id, "btn btn-black gp-sb") : `<button type="button" class="btn btn-black" data-sticky-buy>${ICON.cart}<span>أضف</span></button>`}`;
      sticky.onclick = (e) => { if (e.target.closest("[data-sticky-buy]")) doBuy(false); };
      const ob = new IntersectionObserver(([en]) => {
        if (!document.contains(bl)) { ob.disconnect(); sticky.hidden = true; return; }
        sticky.hidden = en.isIntersecting || en.boundingClientRect.top > 0;
        document.body.classList.toggle("has-sticky", !sticky.hidden);
      });
      ob.observe(bl);
    }
    app.onclick = (e) => {
      const gn = e.target.closest("[data-gnav]");
      if (gn && gal) { if (PGX) fxShow(fxCur + +gn.dataset.gnav, +gn.dataset.gnav); else goSlot(slotNow() + +gn.dataset.gnav, true); return; }
      const tb = e.target.closest("[data-ptab-btn]");
      if (tb) { app.querySelectorAll("[data-ptab-btn]").forEach((x) => x.classList.toggle("on", x === tb)); app.querySelectorAll("[data-ptab]").forEach((x) => (x.hidden = x.dataset.ptab !== tb.dataset.ptabBtn)); return; }
      if (e.target.closest("[data-write-review]")) { writeReview(p); return; }
      const pic = e.target.closest("[data-pic]");
      // scroll only the gallery itself (never the page) to the chosen photo
      if (pic && gal) { if (PGX) fxShow(+pic.dataset.pic); else goSlot(+pic.dataset.pic + 1, true); }
      if (gal && gal.dataset.swiped) return;
      const z = e.target.closest("[data-zoom]");
      if (z) openViewer(pics.map((u, i) => (p.zoom && p.zoom[i]) || u), +z.dataset.zoom, p.name);
      const o = e.target.closest("[data-opt]");
      if (o) { opt = o.dataset.opt; app.querySelectorAll("[data-opt]").forEach((b) => b.classList.toggle("on", b === o)); $("[data-optname]").textContent = opt; }
      const q = e.target.closest("[data-q]");
      if (q) { qty = Math.max(1, Math.min(99, qty + Number(q.dataset.q))); $("[data-qty]").value = qty; }
      if (e.target.closest("[data-buy]")) doBuy(!!e.target.closest("[data-now]"));
      { const ba = e.target.closest("[data-bun-add]"); if (ba) { if ((p.options || []).length && !opt && !cart.some((l) => l.id === p.id)) { toast("اختار اللون / المقاس أول"); const o = app.querySelector(".opts"); if (o) o.scrollIntoView({ behavior: "smooth", block: "center" }); } else bunAdd(ba.dataset.bunAdd.split("|"), { [p.id]: opt }); } }
      const sk = e.target.closest("[data-stk-ask],[data-stk-off]");
      if (sk) stkGo(sk.hasAttribute("data-stk-off"), sk);
    };
    app.onchange = null;
  }

  // (v878) صاحب المتجر 28/12/2026: «كل أسماء الموقع يلي بدها تتوقع أو تعلّق يكون الاسم الأول والأخير فقط»: يلي عندو حساب اسمو من حسابو، والزائر بيكتبو. نفس pubName بالسيرفر
  function nm2(n) {
    const w = String(n || "").trim().split(/\s+/).filter(Boolean), z = w.length, A = /^(عبد|أبو|ابو|أبي|ابي|أم|ام|آل|ال|بن|ابن|بو)$/, B = /^(الدين|العابدين|الله|الحق|الإسلام|الاسلام|الرحمن|الرحيم)$/;
    const k = z > 1 && (A.test(w[0]) || B.test(w[1])) ? 2 : 1, l = z - k > 1 && (A.test(w[z - 2]) || B.test(w[z - 1])) ? 2 : z > k ? 1 : 0;
    return [...w.slice(0, k), ...(l ? w.slice(-l) : [])].join(" ");
  }
  const rvNameH = () => { const A = acct(); return A ? `<p class="rv-as">بيطلع باسم: <b>${esc(nm2(A.account.name))}</b></p>` : `<input data-rv-name maxlength="40" autocomplete="name" placeholder="اسمك الأول والأخير" aria-label="اسمك الأول والأخير">`; };
  const rvName = (el) => { const A = acct(), i = el.querySelector("[data-rv-name]"), v = i ? i.value.trim() : A ? A.account.name : ""; return i && v.split(/\s+/).length < 2 ? "" : v; };
  function writeReview(p) {
    let rating = 0;
    openSheet("اكتب رأيك", `<p class="sh-sub">${esc(p.name)}</p>
      <div class="rv-pick" data-rv-pick>${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-r="${i}" aria-label="${i} نجوم">★</button>`).join("")}</div>
      ${acct() ? rvNameH() : `<div class="field"><label>الاسم الأول والأخير</label>${rvNameH()}</div>`}
      <div class="field"><label>رأيك بالمنتج</label><textarea data-rv-text maxlength="600" rows="4" placeholder="شو عجبك؟ كيف الجودة والمقاس؟"></textarea></div>
      <p class="rv-msg" data-rv-msg></p>
      <div class="sh-btns"><button type="button" class="btn btn-dark" data-rv-send>إرسال التقييم</button></div>`, (box) => {
      box.addEventListener("click", async (e) => {
        const r = e.target.closest("[data-r]");
        if (r) { rating = +r.dataset.r; box.querySelectorAll("[data-r]").forEach((b) => b.classList.toggle("on", +b.dataset.r <= rating)); }
        if (!e.target.closest("[data-rv-send]")) return;
        const msg = box.querySelector("[data-rv-msg]"), name = rvName(box), text = box.querySelector("[data-rv-text]").value.trim();
        if (!rating) { msg.textContent = "اختار عدد النجوم"; return; }
        if (!name) { msg.textContent = "اكتب اسمك الأول والأخير"; return; }
        const btn = e.target.closest("[data-rv-send]"); btn.disabled = true;
        try {
          const res = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pid: p.id, name, text, rating }) });
          const j = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(j.error || "صار خطأ");
          box.innerHTML = `<div class="rv-thanks"><b>شكراً لرأيك! 🙏</b><p>${j.pending ? "رح يظهر تقييمك بعد ما نراجعه." : "تقييمك صار ظاهر."}</p><button type="button" class="btn btn-dark" data-sheet-x>تمام</button></div>`;
        } catch (err) { msg.textContent = err.message; btn.disabled = false; }
      });
    });
  }

  // ---------- "my account": orders made on this device + tracking by order number and phone ----------
  const ST_NAMES = { new: "استلمنا طلبك", pending_payment: "بانتظار التحويل", paid: "وصلنا الدفع", confirmed: "تم تأكيد الطلب", shipped: "انشحن الطلب", delivered: "وصل الطلب", cancelled: "الطلب ملغي" };
  function trackHtml(o) {
    if (o.status === "cancelled") return `<div class="trk cancel"><b>${ST_NAMES.cancelled}</b></div>`;
    const lvl = { new: 0, pending_payment: 0, paid: 1, confirmed: 1, shipped: 2, delivered: 3 }[o.status] ?? 0;
    return `<div class="trk"><div class="trk-now">${esc(ST_NAMES[o.status] || o.status)}</div><ol>${["استلمنا الطلب", "تأكيد", "شحن", "وصل"].map((t, i) => `<li class="${i <= lvl ? "on" : ""}"><i></i><span>${t}</span></li>`).join("")}</ol>
      <small>${o.items.map((i) => `${esc(i.name)}${i.opt ? " (" + esc(i.opt) + ")" : ""} × ${i.qty}`).join("، ")} · ${money(o.total)}${o.delivery && o.delivery.carrier ? " · " + esc(o.delivery.carrier) : ""}</small></div>`;
  }
  async function track(no, phone, out) {
    out.hidden = false; out.innerHTML = `<div class="loading" style="padding:12px">جاري البحث…</div>`;
    try {
      const r = await fetch(`/api/track?no=${encodeURIComponent(no)}&phone=${encodeURIComponent(phone)}`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "صار خطأ");
      out.innerHTML = trackHtml(j);
    } catch (err) { out.innerHTML = `<div class="trk cancel">${esc(err.message)}</div>`; }
  }
  // simple formatting for the store's own pages: paragraphs, "- " lists, "# " titles, **bold**, [text](link), links
  // (v853) سطر سطر: العنوان لحالو والقائمة لحالها حتى لو ما بيناتهن سطر فاضي (كان «من نحن» يطلع كلو عنوان واحد عريض). نفسها pageHtml بـ _worker.js
  function richText(t) {
    const inline = (x) => esc(x).replace(/(^|[\s(])(\$\d+(?:\.\d+)?)/g, '$1<bdi dir="ltr">$2</bdi>').replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\((wa|#\/[^\s)]*|https?:\/\/[^\s)]+)\)/g, (m, a, u) => (u[0] === "#" ? `<a href="${u}">${a}</a>` : `<a href="${u === "wa" ? "https://wa.me/" + C.whatsapp : u}" target="_blank" rel="noopener">${a}</a>`))
      .replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    const out = []; let ul = [], p = [];
    const end = () => { if (p.length) out.push(`<p>${p.map(inline).join("<br>")}</p>`); if (ul.length) out.push(`<ul>${ul.map((l) => `<li>${inline(l)}</li>`).join("")}</ul>`); ul = []; p = []; };
    for (const l of String(t || "").split("\n")) {
      if (/^\s*[-•]\s+/.test(l)) { if (p.length) end(); ul.push(l.replace(/^\s*[-•]\s+/, "")); }
      else if (/^#+\s/.test(l)) { end(); out.push(`<h2>${inline(l.replace(/^#+\s+/, ""))}</h2>`); }
      else if (!l.trim()) end();
      else { if (ul.length) end(); p.push(l); }
    }
    end(); return out.join("");
  }
  function page(slug) {
    const pg = (S.pages || []).find((x) => x.slug === slug && x.on !== false);
    if (!pg && !srvOk) { app.innerHTML = '<div class="loading">جاري التحميل…</div>'; route.pend = 1; return; }
    if (!pg) { nfView(); return; }
    document.title = `${pg.title} | ${C.name}`;
    app.innerHTML = `<article class="page-doc"><h1 class="page-title">${esc(pg.title)}</h1>${richText(pg.body)}</article>`;
    app.onclick = null; app.onchange = null;
  }
  // ---------- customer account (needed before ordering) ----------
  // تسجيل الدخول بيضل محفوظ عالجهاز: بالـ localStorage وكمان بكوكي لسنة (بعض الموبايلات والتطبيقات بتمسح الـ localStorage)
  const ACK = "ko_acct";
  const ckGet = () => { try { const m = document.cookie.match(/(?:^|;\s*)ko_acct=([^;]+)/); return m ? JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))) : null; } catch { return null; } };
  const ckSet = (v) => { try { document.cookie = v ? `${ACK}=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(v)))))}; max-age=31536000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}` : `${ACK}=; max-age=0; path=/`; } catch {} };
  let ckOk = 0, ckNo = 0; // (v850) كنا نقرا الكوكي ونفكّها عشرات المرات بكل رسمة: مرة كل كم ثانية بتكفي
  const acct = () => {
    let a = store.get(ACK, null); const t = Date.now();
    if (!(a && a.token && a.account)) { if (t - ckNo < 1500) return null; a = ckGet(); if (a && a.token && a.account) store.set(ACK, a); else ckNo = t; }
    else if (t - ckOk > 5000) { ckOk = t; if (!ckGet()) ckSet(a); }
    return a && a.token && a.account ? a : null;
  };
  // (v845) بعد الدخول: نفس المنتجات بتنجاب مرة تانية مع أسعارها. أول محاولة بالطريق العادي (لحتى النسخة المحفوظة بالجهاز تتحدّث)، والباقي بتوقيع الحساب مباشرة
  let prP = null, GATE = false;
  function pricesGet() {
    if (prP) return prP;
    prP = (async () => {
      for (let i = 0; i < 5; i++) {
        const t = (acct() || {}).token; if (!t) return false;
        try {
          const r = await fetch("/api/products?r=1&_t=" + Date.now(), { cache: "no-store", credentials: "same-origin", headers: i ? { authorization: "Bearer " + t } : {} }), L = r.ok ? await r.json() : null;
          if (Array.isArray(L) && L.some((p) => p.price != null) && acct()) { try { localStorage.setItem("ko_snap_products", JSON.stringify(L)); } catch {} setData(RAW, L); renderCount(); return true; }
        } catch {}
        await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
      }
      return false;
    })().finally(() => { prP = null; });
    return prP;
  }
  function needPr() { if (NOPR && acct()) pricesGet().then((ok) => { if (ok && !GATE) route(null, true); }); }
  // وين كان الزبون قبل ما يدخل (منتج، سلة، منتج جملة…): بيرجعلو بعد الدخول، حتى لو دخل من رابط رسالة الواتساب
  const AFT = "ko_after", aftSet = (r) => store.set(AFT, { r, at: Date.now() });
  const aftTake = () => { const x = store.get(AFT, null); try { localStorage.removeItem(AFT); } catch {} return x && typeof x.r === "string" && x.r.indexOf("#/") === 0 && Date.now() - x.at < 3 * 3600e3 ? x.r : ""; };
  const loginGo = (r) => { if (r) aftSet(r); navTo("#/login"); };
  // انطفى الحساب بهالجهاز: الأسعار بتنشال من الصفحة ومن النسخة المحفوظة
  function prStrip() {
    if (typeof products !== "undefined") for (const p of products) delete p.price;
    NOPR = true; try { const L = JSON.parse(localStorage.getItem("ko_snap_products") || "null"); if (Array.isArray(L)) localStorage.setItem("ko_snap_products", JSON.stringify(L.map(({ price, ...o }) => o))); } catch {}
  }
  const acctSet = (j) => { const was = store.get(ACK, null), had = !!was; if (j.account && j.account.ws === undefined && had && was.account && was.account.phone === j.account.phone && was.account.ws != null) j.account.ws = was.account.ws; /* (v887) التخزين ما جاوب: التاجر بيضل تاجر */ const v = { token: j.token, account: j.account }; store.set(ACK, v); ckSet(v); ckNo = 0; needPr(); if (window.__koLite) setTimeout(window.__koLite, 1200); /* (v853) طلع صاحب المتجر أو تاجر أو موظف: بينتقل للنسخة الكاملة */ if (!had) fnEv("in", "", 1); try { kthSync(); } catch {} if (j.account && j.account.id) setTimeout(idCheck, 0); };
  // (14/12/2026) صاحب المتجر: «ما بدي أي مشاكل بتسجيل الدخول مع أي إنسان»: الزبون أكّد بالواتساب، بس رجع على صفحة تانية
  // (أو تبويب تاني، أو فتح الموقع من جديد) وما لقى حالو داخل. هلق بأي صفحة من الموقع، أول ما تنفتح أو يرجع عليها من الواتساب،
  // إذا في تأكيد ناطر (24 ساعة) بنفس المتصفح منسأل السيرفر، وإذا تأكّد بيفوت عحسابو لحالو فوراً
  let waResBusy = false;
  function waResume() {
    try {
      if (waResBusy || (acct() || {}).token || document.visibilityState !== "visible" || app.querySelector("[data-wa-msg]")) return;
      const pw = store.get("ko_wa_pending", null); if (!pw || !pw.t || !(Date.now() - (pw.at || 0) < 864e5) || pw.miss) return;
      waResBusy = true;
      fetch("/api/acct/wa-check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: pw.t, n: pw.n }) })
        .then((r) => r.json().then((j) => {
          if (!(r.ok && j.token) || (acct() || {}).token) return;
          try { localStorage.removeItem("ko_wa_pending"); sessionStorage.removeItem("ko_wa_pay"); } catch {}
          acctSet(j); if (!j.account.id) soundOk();
          const old = store.get("ko_customer", {}) || {};
          store.set("ko_customer", { ...old, name: j.account.name, phone: j.account.phone, governorate: old.governorate || j.account.governorate });
          if (!j.account.id) toast(j.existed ? "✓ أهلين " + esc(String(j.account.name || "").split(" ")[0]) + "، دخلت عحسابك" : "✓ تأكّد حسابك وصرت داخل");
          if (/^#?\/?(account|login|auth)/.test(location.hash.replace(/^#\/?/, ""))) location.hash = "#/account"; else try { route(); } catch {}
        })).catch(() => {}).finally(() => { waResBusy = false; });
    } catch { waResBusy = false; }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(waResume, 400); });
  addEventListener("pageshow", () => setTimeout(waResume, 600));
  setTimeout(waResume, 1500);
  const acctOut = () => { try { localStorage.removeItem(ACK); localStorage.removeItem("ko_full"); for (const k of Object.keys(localStorage)) if (k.startsWith("ko_brs") || k === "ko_brweb" || k === "ko_ordl") localStorage.removeItem(k); /* (v838) منتجات ومخزون الكاشير المحفوظين بالجهاز */ caches.delete("ko-ws").catch(() => {}); /* (v887) ونسخة الجملة */ } catch {} ckSet(null); prStrip(); try { kthSync(); } catch {} fetch("/api/acct/logout", { method: "POST", keepalive: true }).catch(() => {}); };
  // الجهاز نسي الدخول (سفاري/إنستغرام مسحو التخزين، أو تحديث): منرجّعو من كوكي السيرفر بلا ما يسجّل دخول من جديد
  // 1 = رجع الدخول، 0 = ما في دخول محفوظ، -1 = ما قدرنا نتأكّد (نت ضعيف أو ضغط عالسيرفر)، فمنرجع نجرّب بدل ما نطلّع واجهة الدخول
  const acctRestore = async () => {
    try {
      const r = await fetch("/api/acct/me", { credentials: "same-origin", cache: "no-store" }), j = await r.json().catch(() => null);
      if (r.ok && j && j.token && j.account) { acctSet(j); return 1; }
      return r.status === 401 && j && !/^(missing|busy)$/.test(j.reason || "") ? 0 : -1;
    } catch { return -1; }
  };
  // «سجّل / ادخل بالواتساب»: سر صغير من الجهاز (n) بيمشي مع الرمز، والرمز بيوصل للموقع بنفس الكبسة (sendBeacon) حتى لو الموبايل وقّف الصفحة لما ينفتح الواتساب
  const waNonce = () => { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"; return [...crypto.getRandomValues(new Uint8Array(22))].map((x) => A[x & 63]).join(""); };
  // (14/12/2026) صاحب المتجر: «على سفاري ما عم يفتح ليسجّل الزبون، بدي متل الأندرويد فوراً ينتقل للواتس ويأكّد»:
  // بالآيفون رابط wa.me بتبويب جديد كان يفتح صفحة واتساب ويب جوّا سفاري بدل التطبيق. هلق بالآيفون منفتح تطبيق الواتساب مباشرة
  // (whatsapp://) بنفس التبويب، والصفحة بتضل ناطرة؛ وإذا الواتساب مو منزّل، بعد ثانية ونص منروح على wa.me العادي
  const IOS_WA = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const waApp = (text) => `whatsapp://send?phone=${String(C.whatsapp || "").replace(/\D/g, "")}&text=${encodeURIComponent(text)}`;
  function waOpenIos(text) {
    const web = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}`;
    let left = false; const gone = () => { left = true; };
    document.addEventListener("visibilitychange", gone, { once: true }); addEventListener("pagehide", gone, { once: true }); addEventListener("blur", gone, { once: true });
    location.href = waApp(text);
    setTimeout(() => { if (!left && document.visibilityState === "visible") location.href = web; }, 1500);
  }
  const waBeacon = (body) => { const s = JSON.stringify(body); try { if (navigator.sendBeacon && navigator.sendBeacon("/api/acct/wa-start", s)) return; } catch {} fetch("/api/acct/wa-start", { method: "POST", headers: { "content-type": "application/json" }, body: s, keepalive: true }).catch(() => {}); };
  const ACCT_GOVS = ["دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس", "إدلب", "درعا", "السويداء", "القنيطرة", "دير الزور", "الرقة", "الحسكة"];
  // sign up / log in, then carry on with what the customer was doing (checkout, account…)
  function authView(next, why, startTab, deco) {
    // (1/12/2026 v488) صاحب المتجر: «شيل تبع تأكيد حسابي وهوي يبعت، خلّيه يتم إرسال كود عالواتس وبس»: التسجيل والدخول بالكود (أو كلمة السر) بس
    // (1/12/2026 v492) صاحب المتجر: «خلّي بس زر أكّد الحساب بالواتس»: الزبون بيبعت رسالة، والبوت بيرد «تأكّد حسابك» مع رابط بيفوّتو على حسابو
    let tab = startTab || "reg", via = "wa";
    let keep = {}; // صاحب المتجر (16 تشرين التاني 2026): يلي كتبو الزبون ما بينمسح لما يبدّل بين «بالواتساب» و«ابعتلي كود»
    let vreg = null; // { t, n, phone }: كبس «دخول بالواتساب» وما عندو حساب. رقمو تأكّد، فبيكمّل اسمو وكلمة السر وبينعمل حسابو فوراً بلا رسالة تانية
    const WA_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
    // سوري → 09xxxxxxxx، أي دولة تانية → +رمز الدولة والرقم
    const fixPh = (x) => { let d = String(x || "").replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.startsWith("963")) d = d.slice(3).replace(/^0/, ""); if (/^9\d{8}$/.test(d)) d = "0" + d; if (/^09\d{8}$/.test(d)) return d; return /^[1-9]\d{9,14}$/.test(d) ? "+" + d : d; };
    const okPh = (p) => /^(09\d{8}|\+[1-9]\d{9,14})$/.test(p), PH_ERR = "اكتب رقم موبايل صحيح: سوري (09xxxxxxxx) أو من برّا مع رمز الدولة (متل +90…)";
    const draw = () => {
      const reg = tab === "reg", vr = reg && !!vreg, wa = reg && via === "wa" && !vr;
      app.innerHTML = `<div class="auth"><h1 class="page-title">${reg ? "حساب جديد" : "تسجيل الدخول"}</h1>
        ${why ? `<p class="auth-why">${esc(why)}</p>` : ""}
        <div class="auth-tabs"><button type="button" data-tab="reg" class="${reg ? "on" : ""}">حساب جديد</button><button type="button" data-tab="login" class="${reg ? "" : "on"}">عندي حساب</button></div>
        <form class="form auth-form" data-auth novalidate>
          ${vr ? `<p class="auth-ok">✅ رقمك تأكّد بالواتساب: <b dir="ltr">${esc(vreg.phone)}</b><br>كمّل اسمك والمحافظة، وبينعمل حسابك فوراً بلا ما تبعت شي تاني.</p>` : ""}
          ${reg ? `<div class="field"><label for="a-name">الاسم الثلاثي بالعربي (متل الهوية)</label><input id="a-name" name="name" autocomplete="name" placeholder="مثلاً: أحمد محمد الحسن" required><div class="msg"></div></div>` : ""}
          ${wa || reg || true ? "" : `<div class="field"><label for="a-phone">رقم الواتساب</label><input id="a-phone" name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx أو +90…" autocomplete="tel" required><div class="msg"></div></div>`}
          ${reg ? `<div class="field"><label for="a-gov">المحافظة</label><select id="a-gov" name="governorate" required><option value="">اختار المحافظة</option>${ACCT_GOVS.map((g) => `<option>${esc(g)}</option>`).join("")}</select><div class="msg"></div></div>` : ""}
          <!-- (1/12/2026 v489) صاحب المتجر: «شيل كلمة السر، ما إلها داعي لأنو التسجيل برقم الواتساب»: لا تسجيل ولا دخول بكلمة سر، الكود عالواتساب بس -->
          ${reg && !wa && !vr ? `<div class="field ph-code"><label for="a-phone">📲 اكتب <b>رقم الواتساب</b> تبعك هون، ومنبعتلك عليه كود التأكيد</label><input id="a-phone" name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx أو +90…" autocomplete="tel" required><div class="msg"></div></div>` : ""}
          ${wa ? `<a class="btn btn-wa-go" href="#" target="_blank" rel="noopener" data-wa-go>${WA_ICON}<span>أكّد رقمي بالواتساب وكمّل</span></a>
                  <small class="auth-note">بينفتح الواتساب ومعو رسالة جاهزة، اكبس <b>إرسال</b> بس. البوت بيردّ عليك «تأكّد حسابك» مع رابط بيفوّتك على حسابك، أو ارجع لهون وبتلاقي حسابك جاهز.</small>`
              : !reg ? `<a class="btn btn-wa-go" href="#" target="_blank" rel="noopener" data-wa-login>${WA_ICON}<span>ادخل على حسابي بالواتساب</span></a>
                 <small class="auth-note">بينفتح الواتساب ومعو رسالة جاهزة، اكبس <b>إرسال</b> بس. البوت بيردّ عليك برابط بيفوّتك على حسابك، أو ارجع لهون وبتلاقي حالك داخل.</small>
                 <!-- (6/12/2026 v549) صاحب المتجر: «حط أسفل زر الواتس: أو ابعت كود على رقمي، وحط مكان لوضع الرقم» -->
                 <div class="auth-or"><span>أو</span></div>
                 <div class="field ph-code"><label for="a-phone">📲 اكتب <b>رقم الواتساب</b> يلي سجّلت فيه، ومنبعتلك عليه كود</label><input id="a-phone" name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx أو +90…" autocomplete="tel"><div class="msg"></div></div>
                 <button class="btn btn-red auth-code-btn" data-auth-go>ابعتلي كود على رقمي</button>
                 <small class="auth-note">بيوصلك كود من 6 أرقام عالواتساب، بتكتبو هون وبتفوت على حسابك.</small>`
              : `<button class="btn btn-red" data-auth-go>${vr ? "اعمل حسابي وكمّل ✓" : "ابعتلي كود عالواتساب وكمّل"}</button>
                 ${vr ? `<small class="auth-note"><button type="button" class="link-btn" data-vreg-off>مو رقمي؟ سجّل برقم تاني</button></small>` : reg ? `<small class="auth-note">بيوصلك كود من 6 أرقام عالواتساب، بتكتبو هون وبينعمل حسابك.</small>`
                       : `<small class="auth-note">اكتب رقم الواتساب يلي سجّلت فيه، وبيوصلك كود من 6 أرقام عالواتساب.</small>`}`}
        </form></div>`;
      app.onchange = null; if (deco) deco(app.querySelector(".auth"), reg);
      const f = app.querySelector("[data-auth]");
      for (const [k, v] of Object.entries(keep)) if (f[k] && v) f[k].value = v;
      f.addEventListener("pointerdown", koAudio, { once: true }); f.addEventListener("keydown", koAudio, { once: true });
      const clear = () => f.querySelectorAll(".field").forEach((x) => { x.classList.remove("err"); const m = x.querySelector(".msg"); if (m) m.textContent = ""; });
      const show = (k, m) => { const el = f[k], fl = el && el.closest(".field"); if (fl) { fl.classList.add("err"); fl.querySelector(".msg").innerHTML = m; } };
      const regErrs = (v) => {
        const errs = {}, nm = String(v.name || "").trim().replace(/\s+/g, " ");
        if (nm.split(" ").filter((w) => w.length > 1).length < 3 || /[0-9٠-٩]/.test(nm)) errs.name = "اكتب الاسم الثلاثي متل الهوية";
        else if (!/^[\u0600-\u06FF\s]+$/.test(nm)) errs.name = "اكتب اسمك بالعربي (متل الهوية)";
        if (!v.governorate) errs.governorate = "اختار المحافظة";
        return errs;
      };
      const showErrs = (errs) => { for (const [k, m] of Object.entries(errs)) show(k, esc(m)); const first = f.querySelector(".field.err input, .field.err select"); if (first) first.focus(); };
      // صاحب المتجر (16 تشرين التاني 2026): خانة الاسم بتقبل عربي بس، وأول ما ينكتب حرف إنكليزي بيطلع تحذير أحمر فوراً
      if (f.name) f.name.addEventListener("input", () => {
        const el = f.name, fl = el.closest(".field"), msg = fl && fl.querySelector(".msg");
        if (/[^\u0600-\u06FF\s]/.test(el.value)) {
          const pos = el.selectionStart, before = el.value.length;
          el.value = el.value.replace(/[^\u0600-\u06FF\s]/g, "");
          try { const p2 = Math.max(0, pos - (before - el.value.length)); el.setSelectionRange(p2, p2); } catch {}
          if (fl) { fl.classList.add("err"); msg.textContent = "اكتب اسمك بالعربي بس (حوّل الكيبورد للعربي)"; }
          soundWarn();
          clearTimeout(el._arT); el._arT = setTimeout(() => { if (fl && msg && /بالعربي/.test(msg.textContent)) { fl.classList.remove("err"); msg.textContent = ""; } }, 4000);
        }
      });
      app.onclick = (e) => {
        const grab = () => { keep = {}; ["name", "phone", "governorate", "password", "password2"].forEach((k) => { if (f[k] && f[k].value) keep[k] = f[k].value; }); };
        const t = e.target.closest("[data-tab]"); if (t) { grab(); tab = t.dataset.tab; draw(); return; }
        if (e.target.closest("[data-vreg-off]")) { grab(); vreg = null; try { localStorage.removeItem("ko_wa_pending"); } catch {} draw(); return; }
        const vv = e.target.closest("[data-via]"); if (vv) { grab(); via = vv.dataset.via; draw(); if (via === "phone") { const pf = app.querySelector("#a-phone"); if (pf) { pf.scrollIntoView({ block: "center", behavior: "smooth" }); setTimeout(() => { try { pf.focus({ preventScroll: true }); } catch {} }, 350); } } return; }
        // الدخول بكود عالواتساب (الواتساب على جهاز تاني)
        const cl = e.target.closest("[data-code-login]");
        if (cl) {
          clear(); const ph = fixPh(f.phone.value);
          if (!okPh(ph)) { showErrs({ phone: PH_ERR }); return; }
          cl.disabled = true; const lbl = cl.textContent; cl.textContent = "لحظة…";
          fetch("/api/acct/login-code", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: ph }) })
            .then(async (r) => { const j = await r.json().catch(() => ({})); cl.disabled = false; cl.textContent = lbl;
              if (r.ok) return loginCode(ph);
              if (j.missing) { tab = "reg"; draw(); toast("ما في حساب على هالرقم، سجّل حساب جديد"); return; }
              if (j.field === "phone") show("phone", esc(j.error)); else toast(esc(j.error || "صار خطأ، جرّب كمان مرة")); })
            .catch(() => { cl.disabled = false; cl.textContent = lbl; toast("ما في اتصال، جرّب كمان مرة"); });
          return;
        }
        // one tap: the WhatsApp message opens right away (same tap, so phones don't block it), the site is told in the background
        const go = e.target.closest("[data-wa-go],[data-wa-login]");
        if (go) {
          clear();
          const login = go.hasAttribute("data-wa-login"), v = Object.fromEntries(new FormData(f));
          if (!login) { const errs = regErrs(v); if (Object.keys(errs).length) { e.preventDefault(); showErrs(errs); return; } }
          const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rb = crypto.getRandomValues(new Uint8Array(6)), code = [...rb].map((x) => A[x % A.length]).join("");
          const waTxt = (login ? "دخول لحسابي بمتجر KO SPORT" : "تأكيد حسابي بمتجر KO SPORT") + "\nKO-" + code;
          go.href = `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(waTxt)}`;
          if (IOS_WA) { e.preventDefault(); go.removeAttribute("target"); }
          const payload = login ? { login: true, t: code } : { t: code, name: v.name, governorate: v.governorate, password: v.password }, n = waNonce();
          store.set("ko_wa_pending", { t: code, login, at: Date.now(), n });
          try { sessionStorage.setItem("ko_wa_pay", JSON.stringify({ t: code, p: payload })); } catch {} // إذا الصفحة انفتحت من جديد بنفس التبويب
          waBeacon({ ...payload, n });
          if (IOS_WA) waOpenIos(waTxt); // الآيفون: تطبيق الواتساب مباشرة (بنفس الكبسة)
          setTimeout(() => waWait(code, login, payload, n), 60); // after the tap has opened the link
          return; // the link opens WhatsApp
        }
      };
      f.addEventListener("submit", async (e) => {
        e.preventDefault(); clear();
        const v = Object.fromEntries(new FormData(f)), ph = fixPh(v.phone), errs = reg ? regErrs(v) : {};
        if (!vr && !okPh(ph)) errs.phone = PH_ERR;
        if (Object.keys(errs).length) { showErrs(errs); return; }
        const btn = f.querySelector("[data-auth-go]"), lbl = btn.textContent; btn.disabled = true; btn.textContent = "لحظة…";
        if (vr) { // الرقم تأكّد بالواتساب: الحساب بينعمل هلق
          try {
            const r = await fetch("/api/acct/wa-reg", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: vreg.t, n: vreg.n, name: v.name, governorate: v.governorate, password: v.password }) });
            const j = await r.json().catch(() => ({}));
            if (r.ok && j.token) return done(j);
            btn.disabled = false; btn.textContent = lbl;
            if (j.expired) { vreg = null; try { localStorage.removeItem("ko_wa_pending"); } catch {} keep = { name: v.name, governorate: v.governorate, password: v.password, password2: v.password2 }; draw(); toast(esc(j.error || "انتهى الوقت، جرّب من جديد")); return; }
            if (j.field && f[j.field]) show(j.field, esc(j.error)); else toast(esc(j.error || "صار خطأ، جرّب كمان مرة"));
          } catch { btn.disabled = false; btn.textContent = lbl; toast("ما في اتصال، جرّب كمان مرة"); }
          return;
        }
        if (!reg) { // الدخول: كود عالواتساب
          try {
            const w = waNonce();
            const r = await fetch("/api/acct/login-code", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: ph, w }) }), j = await r.json().catch(() => ({}));
            btn.disabled = false; btn.textContent = lbl;
            if (r.ok) return loginCode(ph, w);
            if (j.missing) { tab = "reg"; draw(); const ff = app.querySelector("[data-auth]"); if (ff && ff.phone) ff.phone.value = ph; toast("ما في حساب على هالرقم، سجّل حساب جديد"); return; }
            if (j.field === "phone") show("phone", esc(j.error)); else toast(esc(j.error || "صار خطأ، جرّب كمان مرة"));
          } catch { btn.disabled = false; btn.textContent = lbl; toast("ما في اتصال، جرّب كمان مرة"); }
          return;
        }
        try {
          const w = waNonce(); // (v490) سر صفحة الانتظار: إذا الزبون كبس رابط التأكيد بالواتساب، هالصفحة بتكمّل لحالها
          const r = await fetch(reg ? "/api/acct/register" : "/api/acct/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: v.name, phone: ph, governorate: v.governorate, password: v.password, w }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) {
            btn.disabled = false; btn.textContent = lbl;
            if (j.exists) { tab = "login"; via = "phone"; draw(); const ff = app.querySelector("[data-auth]"); ff.phone.value = ph; const fl = ff.phone.closest(".field"); fl.classList.add("err"); fl.querySelector(".msg").textContent = "هالرقم عندو حساب، اكبس «ابعتلي كود» وادخل"; return; }
            if (j.missing) { show("phone", `ما في حساب على هالرقم. <a href="#" data-to-reg>سجّل حساب جديد</a>`); const a = f.querySelector("[data-to-reg]"); if (a) a.onclick = (ev) => { ev.preventDefault(); tab = "reg"; via = "wa"; draw(); }; return; }
            if (j.field && f[j.field]) show(j.field, esc(j.error)); else toast(esc(j.error || "صار خطأ، جرّب كمان مرة"));
            return;
          }
          if (j.otp) { codeStep(ph, { name: v.name, phone: ph, governorate: v.governorate, password: v.password, w }); return; }
          done(j);
        } catch (err) { btn.disabled = false; btn.textContent = lbl; toast("ما في اتصال، جرّب كمان مرة"); }
      });
    };
    const done = (j) => {
      try { localStorage.removeItem("ko_wa_pending"); sessionStorage.removeItem("ko_wa_pay"); } catch {}
      vreg = null;
      acctSet(j);
      if (!j.account.id) soundOk();
      const old = store.get("ko_customer", {}) || {};
      store.set("ko_customer", { ...old, name: j.account.name, phone: j.account.phone, governorate: old.governorate || j.account.governorate });
      if (!j.account.id) toast(j.existed || tab === "login" ? "✓ أهلين " + esc(j.account.name.split(" ")[0]) : "✓ انعمل حسابك");
      next();
    };
    // the store's WhatsApp is offline right now: no waiting — one field (the number) and the account is ready at once
    const quickPhone = (payload) => {
      app.innerHTML = `<div class="auth"><h1 class="page-title">آخر خطوة</h1>
        <form class="form auth-form" data-quick novalidate>
          <div class="field"><label for="q-phone">رقم موبايلك (الواتساب)</label><input id="q-phone" name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx أو +90…" autocomplete="tel" required><div class="msg"></div></div>
          <button class="btn btn-red" data-quick-go>حسابي جاهز، كمّل ✓</button>
        </form></div>`;
      const f = app.querySelector("[data-quick]"); f.phone.focus();
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fl = f.phone.closest(".field"), msg = fl.querySelector(".msg"), ph = fixPh(f.phone.value); fl.classList.remove("err"); msg.textContent = "";
        if (!okPh(ph)) { fl.classList.add("err"); msg.textContent = PH_ERR; return; }
        const btn = f.querySelector("[data-quick-go]"); btn.disabled = true; btn.textContent = "لحظة…";
        try {
          const r = await fetch("/api/acct/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, phone: ph }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.token) return done(j);
          if (r.ok && j.otp) return codeStep(ph, { ...payload, phone: ph });
          btn.disabled = false; btn.textContent = "حسابي جاهز، كمّل ✓";
          if (j.exists) { tab = "login"; via = "phone"; draw(); app.querySelector("[data-auth]").phone.value = ph; toast("هالرقم عندو حساب، ادخل بالكود"); return; }
          fl.classList.add("err"); msg.textContent = j.error || "صار خطأ، جرّب كمان مرة";
        } catch { btn.disabled = false; btn.textContent = "حسابي جاهز، كمّل ✓"; toast("ما في اتصال، جرّب كمان مرة"); }
      });
    };
    // waiting for the customer's WhatsApp message (the bot sees it and tells us the number)
    // (24/11/2026) أول رسالة بتكفي: إذا الرمز ما وصل للموقع منبعتو كمان مرة، وإذا الصفحة انسكّرت بتكمّل لما تنفتح (الرمز صالح 24 ساعة)
    const waWait = (code, login, payload, n) => {
      if (!payload) { try { const x = JSON.parse(sessionStorage.getItem("ko_wa_pay") || "null"); if (x && x.t === code && x.p) payload = x.p; } catch {} }
      let stop = false, started = !payload, tries = 0, timer = 0, again = 0; const t0 = Date.now();
      const until = Date.now() + 2 * 3600e3;
      const waLink = () => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent((login ? "دخول لحسابي بمتجر KO SPORT" : "تأكيد حسابي بمتجر KO SPORT") + "\nKO-" + code)}`;
      app.innerHTML = `<div class="auth"><h1 class="page-title">${login ? "الدخول بالواتساب" : "تأكيد بالواتساب"}</h1>
        <div class="wa-wait"><div class="wa-pulse">${WA_ICON}</div>
          <b>انفتح الواتساب ومعو رسالة جاهزة</b>
          <p>اكبس <b>إرسال ✈️</b> بالواتساب، وارجع لهون. ${login ? "بتدخل" : "بينعمل حسابك"} لحالو خلال ثواني.</p>
          <small class="wa-code" dir="ltr">KO-${esc(code)}</small>
          <a class="btn btn-wa-go" target="_blank" rel="noopener" data-wa-again href="${waLink()}">${WA_ICON}<span>افتح الواتساب مرة تانية</span></a>
          <button type="button" class="link-btn" data-wa-cancel>إلغاء</button>
          <div class="msg" data-wa-msg></div></div></div>`;
      const msg = app.querySelector("[data-wa-msg]");
      { const ag = app.querySelector("[data-wa-again]"); if (ag && IOS_WA) ag.addEventListener("click", (ev) => { ev.preventDefault(); waOpenIos((login ? "دخول لحسابي بمتجر KO SPORT" : "تأكيد حسابي بمتجر KO SPORT") + "\nKO-" + code); }); }
      const forget = () => { try { localStorage.removeItem("ko_wa_pending"); sessionStorage.removeItem("ko_wa_pay"); } catch {} };
      const end = () => { stop = true; clearTimeout(timer); document.removeEventListener("visibilitychange", vis); };
      app.querySelector("[data-wa-cancel]").onclick = () => { end(); forget(); draw(); };
      // طريق تاني أكيد: يكتب رقمو ومنبعتلو كود عالواتساب
      const toPhone = () => { end(); forget(); tab = login ? "login" : "reg"; via = "phone"; draw(); const ff = app.querySelector("[data-auth]"); if (ff && payload) { if (ff.name && payload.name) ff.name.value = payload.name; if (ff.governorate && payload.governorate) ff.governorate.value = payload.governorate; } if (ff && ff.phone) ff.phone.focus(); };
      const offer = () => {
        if (app.querySelector("[data-wa-phone]")) return;
        const b = document.createElement("button"); b.type = "button"; b.className = "btn btn-ghost"; b.dataset.waPhone = "1"; b.textContent = "بعتّ الرسالة وما زبط؟ اكتب رقمك ومنبعتلك كود";
        b.onclick = toPhone; msg.after(b);
      };
      const poll = async () => {
        if (stop || !app.querySelector("[data-wa-msg]")) return end();
        if (Date.now() > until) { end(); forget(); msg.textContent = "انتهى الوقت، جرّب من جديد."; return; }
        try {
          let r = null, j = {}, chk = false;
          if (!started) {
            r = await fetch("/api/acct/wa-start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, n }), keepalive: true });
            j = await r.json().catch(() => ({}));
            if (r.ok && !j.token) {
              if (j.t && j.t !== code) { code = j.t; store.set("ko_wa_pending", { t: code, login, at: Date.now(), n }); const ag = app.querySelector("[data-wa-again]"), cd = app.querySelector(".wa-code"); if (ag) ag.href = waLink(); if (cd) cd.textContent = "KO-" + code; }
              started = true;
              if (j.off) { if (!login) { end(); return quickPhone(payload); } offer(); } // رقم المتجر عالواتساب مو شغّال هلق
            }
          } else if (document.visibilityState === "visible") {
            r = await fetch("/api/acct/wa-check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: code, n }) });
            j = await r.json().catch(() => ({})); chk = true;
          }
          if (r) {
            if (r.ok && j.token) { end(); return done(j); }
            if (j.needPhone) { end(); forget(); tab = j.login || login ? "login" : "reg"; via = "phone"; draw(); toast(esc(j.error)); const ff = app.querySelector("[data-auth]"); if (ff && payload) { if (ff.name && payload.name) ff.name.value = payload.name; if (ff.governorate && payload.governorate) ff.governorate.value = payload.governorate; } if (ff && ff.phone) ff.phone.focus(); return; }
            if (j.missing) { // دخل بالواتساب وما عندو حساب: رقمو تأكّد، فبيكمّل اسمو وكلمة السر بس
              end();
              if (j.verified && j.phone && n) { vreg = { t: code, n, phone: j.phone }; store.set("ko_wa_pending", { t: code, login, at: Date.now(), n, miss: j.phone }); } else forget();
              tab = "reg"; via = "wa"; draw(); toast(vreg ? "✅ رقمك تأكّد. كمّل اسمك والمحافظة وبينعمل حسابك" : "ما في حساب على رقمك لهلق، سجّل حساب جديد بكبسة"); return;
            }
            if (!chk && !r.ok) { end(); forget(); if (j.off && !login) return quickPhone(payload); if (j.off) { via = "phone"; } draw(); toast(esc(j.error || "صار خطأ، جرّب كمان مرة")); return; }
            if (chk) {
              if (r.status === 410 && payload && again < 3) { again++; started = false; } // الرمز ما وصل للموقع (الصفحة انسكّرت بسرعة): منبعتو كمان مرة
              else if (j.expired || r.status === 403) { end(); forget(); draw(); toast(esc(j.error || "انتهى الوقت، جرّب من جديد")); return; }
              else {
                msg.textContent = j.off ? "عم نستنى رسالتك… (إذا بعتها وطوّل، اكبس «افتح الواتساب مرة تانية» وابعتها كمان مرة)" : "";
                if (j.off || Date.now() - t0 > 45e3) offer(); // بعد 45 ثانية بلا نتيجة
              }
            }
          }
        } catch {}
        tries++;
        timer = setTimeout(poll, started ? 2500 : 600);
      };
      const vis = () => { if (document.visibilityState === "visible" && !stop) { clearTimeout(timer); poll(); } };
      document.addEventListener("visibilitychange", vis);
      timer = setTimeout(poll, 300);
    };
    // step 2 of sign-up: the 6-digit code that arrived on WhatsApp
    // (v490) الصفحة الناطرة للكود بتسأل كل 3 ثواني (ولما يرجع الزبون عليها) إذا انكبس رابط التأكيد من الواتساب
    const linkWait = (ph, w, holder) => {
      if (!w) return;
      let busy = false;
      const ask = async () => {
        if (busy || !app.contains(holder) || document.visibilityState !== "visible") return;
        busy = true;
        try { const r = await fetch("/api/acct/link-wait", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: ph, w }) }); const j = await r.json().catch(() => ({})); if (r.ok && j.token && app.contains(holder)) { stop(); toast("✅ تأكّد من الرابط"); done(j); } } catch {}
        busy = false;
      };
      const t = setInterval(() => { if (!app.contains(holder)) return stop(); ask(); }, 3000);
      const vis = () => ask();
      const stop = () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
      document.addEventListener("visibilitychange", vis);
    };
    const codeStep = (ph, reg) => {
      let left = 60, timer = 0;
      app.innerHTML = `<div class="auth"><h1 class="page-title">تأكيد الرقم</h1>
        <p class="auth-why">بعتنالك كود من 6 أرقام على <b>الواتساب</b> على الرقم <b dir="ltr">${esc(ph)}</b> من رقم المتجر. <b>اكبس الرابط يلي بالرسالة</b> وبيتأكّد حسابك لحالو، أو اكتب الكود هون:</p>
        <form class="form auth-form" data-code novalidate>
          <div class="field"><label for="a-code">كود التأكيد</label><input id="a-code" name="code" class="otp-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="••••••" required><div class="msg"></div></div>
          <button class="btn btn-red" data-code-go>تأكيد وكمّل</button>
          <small class="auth-note"><button type="button" class="link-btn" data-resend disabled>إعادة الإرسال (60)</button> · <button type="button" class="link-btn" data-edit>تعديل الرقم</button></small>
        </form></div>`;
      const f = app.querySelector("[data-code]"), rs = app.querySelector("[data-resend]");
      linkWait(ph, reg && reg.w, f);
      const tick = () => { left--; if (!app.contains(rs)) return clearInterval(timer); rs.disabled = left > 0; rs.textContent = left > 0 ? `إعادة الإرسال (${left})` : "إعادة الإرسال"; if (left <= 0) clearInterval(timer); };
      timer = setInterval(tick, 1000);
      f.code.focus();
      f.code.addEventListener("input", () => { f.code.value = f.code.value.replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/\D/g, "").slice(0, 6); if (f.code.value.length === 6) f.requestSubmit(); });
      app.onclick = async (e) => {
        if (e.target.closest("[data-edit]")) { clearInterval(timer); tab = "reg"; via = "phone"; draw(); const ff = app.querySelector("[data-auth]"); ff.name.value = reg.name; ff.phone.value = ph; ff.governorate.value = reg.governorate; ff.phone.focus(); return; }
        if (e.target.closest("[data-resend]") && !rs.disabled) {
          rs.disabled = true;
          const r = await fetch("/api/acct/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(reg) }).catch(() => null);
          const j = r ? await r.json().catch(() => ({})) : {};
          if (r && r.ok && j.token) return done(j);
          toast(r && r.ok ? "✓ بعتنالك كود جديد" : esc(j.error || "ما قدرنا نبعت، جرّب كمان شوي"));
          left = 60; clearInterval(timer); timer = setInterval(tick, 1000);
        }
      };
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fl = f.code.closest(".field"), msg = fl.querySelector(".msg"); fl.classList.remove("err"); msg.textContent = "";
        if (!/^\d{6}$/.test(f.code.value)) { fl.classList.add("err"); msg.textContent = "الكود 6 أرقام"; return; }
        const btn = f.querySelector("[data-code-go]"); btn.disabled = true; btn.textContent = "لحظة…";
        try {
          const r = await fetch("/api/acct/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: ph, code: f.code.value }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.token) { clearInterval(timer); return done(j); }
          btn.disabled = false; btn.textContent = "تأكيد وكمّل";
          if (j.exists) { clearInterval(timer); tab = "login"; via = "phone"; draw(); app.querySelector("[data-auth]").phone.value = ph; return; }
          fl.classList.add("err"); msg.textContent = j.error || "صار خطأ"; f.code.select();
          if (j.expired) { rs.disabled = false; left = 0; rs.textContent = "اطلب كود جديد"; }
        } catch { btn.disabled = false; btn.textContent = "تأكيد وكمّل"; toast("ما في اتصال، جرّب كمان مرة"); }
      });
    };
    // الدخول بكود: بيكتب الكود يلي وصلو عالواتساب
    const loginCode = (ph, w) => {
      let left = 60, timer = 0;
      app.innerHTML = `<div class="auth"><h1 class="page-title">الدخول بكود</h1>
        <p class="auth-why">بعتنالك كود من 6 أرقام على <b>الواتساب</b> على الرقم <b dir="ltr">${esc(ph)}</b> من رقم المتجر. <b>اكبس الرابط يلي بالرسالة</b> وبتدخل لحالك، أو اكتب الكود هون:</p>
        <form class="form auth-form" data-lcode novalidate>
          <div class="field"><label for="l-code">الكود</label><input id="l-code" name="code" class="otp-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="••••••" required><div class="msg"></div></div>
          <button class="btn btn-red" data-lcode-go>دخول</button>
          <small class="auth-note"><button type="button" class="link-btn" data-lresend disabled>إعادة الإرسال (60)</button> · <button type="button" class="link-btn" data-lback>رجوع</button></small>
        </form></div>`;
      const f = app.querySelector("[data-lcode]"), rs = app.querySelector("[data-lresend]");
      linkWait(ph, w, f);
      const tick = () => { left--; if (!app.contains(rs)) return clearInterval(timer); rs.disabled = left > 0; rs.textContent = left > 0 ? `إعادة الإرسال (${left})` : "إعادة الإرسال"; if (left <= 0) clearInterval(timer); };
      timer = setInterval(tick, 1000);
      f.code.focus();
      f.code.addEventListener("input", () => { f.code.value = f.code.value.replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/\D/g, "").slice(0, 6); if (f.code.value.length === 6) f.requestSubmit(); });
      app.onclick = async (e) => {
        if (e.target.closest("[data-lback]")) { clearInterval(timer); tab = "login"; draw(); app.querySelector("[data-auth]").phone.value = ph; return; }
        if (e.target.closest("[data-lresend]") && !rs.disabled) {
          rs.disabled = true;
          const r = await fetch("/api/acct/login-code", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: ph, w }) }).catch(() => null);
          const j = r ? await r.json().catch(() => ({})) : {};
          toast(r && r.ok ? "✓ بعتنالك كود جديد" : esc(j.error || "ما قدرنا نبعت، جرّب كمان شوي"));
          left = 60; clearInterval(timer); timer = setInterval(tick, 1000);
        }
      };
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fl = f.code.closest(".field"), msg = fl.querySelector(".msg"); fl.classList.remove("err"); msg.textContent = "";
        if (!/^\d{6}$/.test(f.code.value)) { fl.classList.add("err"); msg.textContent = "الكود 6 أرقام"; return; }
        const btn = f.querySelector("[data-lcode-go]"); btn.disabled = true; btn.textContent = "لحظة…";
        try {
          const r = await fetch("/api/acct/login-verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: ph, code: f.code.value }) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.token) { clearInterval(timer); return done(j); }
          btn.disabled = false; btn.textContent = "دخول";
          fl.classList.add("err"); msg.textContent = j.error || "صار خطأ"; f.code.select();
          if (j.expired) { rs.disabled = false; left = 0; rs.textContent = "اطلب كود جديد"; }
        } catch { btn.disabled = false; btn.textContent = "دخول"; toast("ما في اتصال، جرّب كمان مرة"); }
      });
    };
    // came back from WhatsApp after the page was closed: carry on waiting. الرمز بيضل صالح 24 ساعة، فإذا رجع بعدين بيفوت لحالو
    const pw = store.get("ko_wa_pending", null), age = pw && pw.t ? Date.now() - pw.at : 1e15;
    if (pw && pw.miss && pw.n && age < 864e5) { vreg = { t: pw.t, n: pw.n, phone: pw.miss }; tab = "reg"; via = "wa"; draw(); }
    else if (age < 20 * 60e3) { tab = pw.login ? "login" : "reg"; waWait(pw.t, pw.login, null, pw.n); }
    else {
      draw();
      if (age < 864e5) fetch("/api/acct/wa-check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: pw.t, n: pw.n }) })
        .then((r) => r.json().then((j) => {
          if (!app.querySelector("[data-auth]")) return;
          if (r.ok && j.token) return done(j);
          if (j.missing && j.verified && j.phone && pw.n) { vreg = { t: pw.t, n: pw.n, phone: j.phone }; store.set("ko_wa_pending", { ...pw, miss: j.phone }); tab = "reg"; via = "wa"; draw(); }
        })).catch(() => {});
      else if (pw) { try { localStorage.removeItem("ko_wa_pending"); } catch {} }
    }
    window.scrollTo(0, 0);
  }
  // صفحة التوقعات جوّا المتجر نفسو (صاحب المتجر 17 تشرين التاني 2026): صفحة نظامية بالموقع وبالتطبيق، مو موقع لحالو
  // (v853) صفحات أقسام صاحب المتجر (التوقعات، اعمل برنامجك) السيرفر ما بيفتحها إلا لحسابو، والإطار ما بيبعت إلا الكوكي: إذا الجهاز ما عندو ياها بعد، منجيبها أول
  let ownCkOk = false;
  const ownCk = async () => { try { if (ownCkOk || sessionStorage.getItem("ko_me_ok")) return; const r = await fetch("/api/acct/me", { credentials: "same-origin", cache: "no-store", headers: { authorization: "Bearer " + acct().token } }); ownCkOk = r.ok; } catch {} };
  async function predictPage() {
    const at = curRoute(); await ownCk(); if (curRoute() !== at) return;
    app.innerHTML = `<iframe class="pred-fr" src="/predict?embed" title="توقّعات KO" loading="eager"></iframe>`;
    const fr = app.querySelector(".pred-fr");
    window.onmessage = (e) => {
      const d = e.data; if (e.origin !== location.origin || !d || !fr || !fr.isConnected) return;
      if (d.koPredH) fr.style.height = Math.max(400, +d.koPredH) + "px";
      // الإطار بطول كل المباريات: نافذة الإحصائيات لازم تنوضع بمكان شاشة الزبون الحالي، والسكرول ينقفل وهي مفتوحة (route() بيفكّو لما تتغيّر الصفحة)
      else if (d.koPredView) { try { const r = fr.getBoundingClientRect(); fr.contentWindow.postMessage({ koPredV: { t: Math.max(0, Math.round(-r.top)), h: window.innerHeight } }, location.origin); } catch (x) {} }
      else if (d.koPredLock != null) document.documentElement.classList.toggle("sheet-lock", !!d.koPredLock);
    };
  }
  // «اعمل برنامجك» جوّا المتجر نفسو (22/11/2026): نفس صفحة المولّد بإطار، بدل ما تفتح برابط خارجي
  async function buildPage() {
    document.title = "اعمل برنامجك | " + (C.name || "");
    const at = curRoute(); await ownCk(); if (curRoute() !== at) return;
    app.innerHTML = `<iframe class="pb-fr" src="/program-builder.html?embed&v=469" title="اعمل برنامجك" loading="eager" allow="web-share"></iframe>`;
    const fr = app.querySelector(".pb-fr");
    // الطول من جوّا الإطار، و«طلوع لأول المولّد» بس إذا أولو مو ظاهر (كان السكرول ينط لتحت مع كل اختيار)
    window.onmessage = (e) => {
      if (e.origin !== location.origin || !e.data || !fr || !fr.isConnected) return;
      if (e.data.koPbH) fr.style.height = Math.max(400, +e.data.koPbH) + "px";
      if (e.data.koPbToast) toast(esc(String(e.data.koPbToast).slice(0, 200)));
      if (e.data.koPbTop) { const r = fr.getBoundingClientRect(), hd = (document.querySelector(".hdr, header") || {}).offsetHeight || 0; if (r.top < hd || r.top > innerHeight * 0.6) scrollTo({ top: Math.max(0, scrollY + r.top - hd - 8) }); }
    };
  }
  // صاحب المتجر (17/11/2026): التوقعات والبروفايل والتصنيف بس لحسابو (0938986875)، مخفية عن كل الزباين.
  // (20/11/2026) انحذفت برامج التدريب والتمرين التفاعلي ومكتبة التمارين بطلبو.
  // (v481) صاحب المتجر: زر عائم لحسابو بس، بيشغّل «وضع التعديل» وبيطلع عكل منتج زر موجود/خالص (بينحفظ فوراً)
  // (19/12/2026، v709) صاحب المتجر: «زر التعديل حط زر إخفاء أو إظهار بقسم حسابي، بس هلق خفيه»: الزر مخفي إلا إذا ko_ownfab = 1
  function ownFabOn() { try { return localStorage.getItem("ko_ownfab") === "1"; } catch { return false; } }
  function ownEdit() { try { return koOwn() && ownFabOn() && localStorage.getItem("ko_ownedit") === "1"; } catch { return false; } }
  function ownFab() {
    let b = document.querySelector(".own-fab");
    if (!koOwn() || !ownFabOn()) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "own-fab"; document.body.appendChild(b);
      b.onclick = () => { if (ownPid()) { ownStSheet(ownPid()); return; } try { localStorage.setItem("ko_ownedit", ownEdit() ? "0" : "1"); } catch {} ownFab(); document.querySelectorAll(".card[data-pid]").forEach((c) => { const p = products.find((x) => x.id === c.dataset.pid); if (p) c.outerHTML = card(p); }); toast(ownEdit() ? "✏️ وضع التعديل شغّال: اكبس موجود/خالص عأي منتج" : "انسكّر وضع التعديل"); }; }
    // (17/12/2026) صاحب المتجر: «بدي زر التعديل حتى لما فوت عالمنتج… يطلعلي موجود أو خالص»: بصفحة المنتج الزر بيفتح الخيارين لهالمنتج
    const pid = ownPid();
    b.classList.toggle("on", !pid && ownEdit()); b.textContent = pid ? "✏️ تعديل المنتج" : ownEdit() ? "✏️ إنهاء التعديل" : "✏️ تعديل";
    // (14/12/2026) صاحب المتجر: «زر التعديل خليه فوق» — تحت الهيدر على اليسار
    { const h = document.querySelector(".hdr, header"); b.style.top = Math.max(56, (h ? h.offsetHeight : 56) + 8) + "px"; }
  }
  function ownPid() { const m = /^\/p\/([^?#]+)/.exec(curRoute()); return m && byId.has(m[1]) ? m[1] : null; }
  // ورقة صغيرة: «✅ موجود» / «⛔ خالص» للمنتج المفتوح، والحالية معلّمة
  function ownStSheet(id) {
    const p = byId.get(id); if (!p) return;
    document.querySelector(".own-sheet")?.remove();
    const d = document.createElement("div"); d.className = "own-sheet";
    d.innerHTML = `<div class="own-sh-box"><b>${esc(p.name)}</b><small>هلق: ${p.inStock ? "✅ موجود" : "⛔ خالص"}</small>
      <div class="own-sh-btns"><button type="button" class="in${p.inStock ? " cur" : ""}" data-set="1">✅ موجود</button><button type="button" class="out${p.inStock ? "" : " cur"}" data-set="0">⛔ خالص</button></div>
      <button type="button" class="own-sh-x" data-x>إلغاء</button></div>`;
    d.onclick = async (e) => {
      if (e.target === d || e.target.closest("[data-x]")) { d.remove(); return; }
      const b = e.target.closest("[data-set]"); if (!b) return;
      const want = b.dataset.set === "1";
      if (want === !!p.inStock) { d.remove(); toast(want ? "هو أصلاً موجود" : "هو أصلاً خالص"); return; }
      d.querySelectorAll("button").forEach((x) => (x.disabled = true));
      if (await ownSetStock(p, want)) { d.remove(); if (ownPid() === id) { const y = window.scrollY; route(null, true); window.scrollTo(0, y); } }
      else d.querySelectorAll("button").forEach((x) => (x.disabled = false));
    };
    document.body.appendChild(d);
  }
  async function ownSetStock(p, want) {
    try {
      const r = await fetch("/api/acct/stock", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") }, body: JSON.stringify({ id: p.id, inStock: want }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || "ما انحفظ");
      p.inStock = want; toast(want ? "✅ صار موجود" : "⛔ صار خالص"); return true;
    } catch (err) { toast("ما انحفظ: " + esc(err.message)); return false; }
  }
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-ownst]"); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    const p = products.find((x) => x.id === t.dataset.ownst); if (!p || t.disabled) return;
    t.disabled = true; const want = !p.inStock;
    if (await ownSetStock(p, want)) { const c = t.closest(".card"); if (c) c.outerHTML = card(p); } else t.disabled = false;
  }, true);
  setInterval(ownFab, 1500); setTimeout(ownFab, 300);
  // (18/12/2026) صاحب المتجر: «عجبني الكربون فقط… بدي فوت على الموقع واكبس على كلشي عجبني وتعمل صفحة تانية نهائية تدمج بين الحالي
  // وكلشي اخترتو جديد، وبعدها إذا تمام بخليك تنشرو للكل». الكاربون (canvas «KO SPORT — هوية الموقع الكاملة») مقسوم لأجزاء (KP)،
  // والمعاينة لحسابو بس، بلا حفظ بالسيرفر: ko_kth = carbon (الكاربون كامل) | mix (الحالي + الأجزاء يلي اختارها، ko_kpick)،
  // وko_kpk = 1 يعني «👆 اختار بإيدك» (كل كبسة عالموقع بتختار جزءها). الزباين و«👁 متل الزبون» ومعاينة اللوحة ما بيتغيّر عندهن شي
  const KP = { logo: "لوغو KO", header: "الهيدر الأسود", dark: "الخلفية الغامقة", gold: "الأزرار الذهبية", prices: "الأسعار",
    cards: "البطاقات", font: "خط Cairo", nav: "الشريط تحت", wholesale: "واجهة الجملة" };
  const KGOLD = "#F5BA13";
  // (v678) صاحب المتجر 18/12: «حط تصميم الكاربون بالجملة فقط»: صفحات الجملة (/wholesale) بتاخد تصميم الكاربون كامل لكل حدا بيفوتها؛ باقي الموقع متل ما هو
  // (v762) صاحب المتجر 20/12: «قسم الجملة خليه احترافي وسهل متل تصميم الموقع»: الجملة ما عادت تاخد الكاربون، بتمشي بنفس تصميم الموقع لكل حدا
  const kthWs = () => false;
  // (19/12/2026) الاتجاه 2 «ستوديو» رجع كخيارين لصاحب المتجر بس: «جرّب اللوغو تبعو» (studiologo) أو «حط التصميم كامل» (studio).
  // نفس تصميم v660 بالضبط (ألوان، خطوط Cairo، أشكال، لوغو التنين + KO SPORT).
  const KST_D = { primary: "#111111", dark: "#111111", background: "#F3F4F7", radius: 10, cardStyle: "border", btnShape: "rounded",
    colors: { hdrBg: "#FFFFFF", pageBg: "#F3F4F7", cardBg: "#FFFFFF", btnBg: "#111111", btn2Bg: "#111111", heroBg: "#FFFFFF", ftrBg: "#111111", annBg: "#111111" } };
  const STUDIO_LOGO = '<span class="st-lg st-lg-main"><span class="kl-drs"><img class="kl-dr kl-drd" src="/assets/brand/ko-dragon.webp" alt="" width="37" height="36"><img class="kl-dr kl-drw" src="/assets/brand/ko-dragon-w.webp" alt="" width="37" height="36"><i class="kl-drsh" aria-hidden="true"></i></span><i class="kl-sep" aria-hidden="true"></i><span class="kl-wg" role="img" aria-label="KO SPORT"><i class="kl-g kl-g1 kl-ko"></i><i class="kl-g kl-g2 kl-ko"></i><i class="kl-g kl-g3"></i><i class="kl-g kl-g4"></i><i class="kl-g kl-g5"></i><i class="kl-g kl-g6"></i><i class="kl-g kl-g7"></i></span></span><span class="st-lg-ws"><img src="/assets/brand/ko-mono-dark.webp" alt="KO" width="69" height="30"><i>جملة</i></span>';
  // (19/12/2026، v707) صاحب المتجر: «حطلي أزرار لأكبس على يلي بدّي انقلو للنهائي»: الستوديو مقسوم لأجزاء (st-…)، ويلي بيختارو (ko_kfst) بينضاف للنسخة النهائية
  const STP = { header: "الهيدر ومربع البحث", logo: "لوغو التنين + KO SPORT", home: "الرئيسية (عدّة الأبطال والأقسام)", cards: "البطاقات", product: "صفحة المنتج", ws: "صفحة الجملة", bnav: "الشريط تحت", bg: "الخلفية الرمادية الفاتحة" };
  function stPicked() { try { const a = JSON.parse(localStorage.getItem("ko_kfst") || "[]"); return Array.isArray(a) ? a.filter((k) => STP[k]) : []; } catch { return []; } }
  function stToggle(k) { const a = stPicked(), i = a.indexOf(k); if (i < 0) a.push(k); else a.splice(i, 1); try { localStorage.setItem("ko_kfst", JSON.stringify(a)); } catch {} return i < 0; }
  function kthStudio(d) { return { ...d, ...KST_D, colors: { ...KST_D.colors, hdrFg: "", annFg: "", pageFg: "", cardFg: "", price: "", btnFg: "", btn2Fg: "", heroFg: "", ftrFg: "" },
    headingFont: "Cairo", bodyFont: "Cairo", headingWeight: 800, bodyWeight: 500, logoImage: "", logoRound: false, darkBtn: false, darkDefault: "light",
    bnav: { ...(d.bnav || {}), darkBtn: true }, /* (v710) لحتى يشتغل زر الليلي/النهاري بالستوديو */ headerBg: "", headerText: "", textColor: "", footerBg: "", footerText: "", heroBg: "", homeText: "", productText: "", priceColor: "" }; }
  function kthId() { try { const t = localStorage.getItem("ko_kth") || ""; if (["carbon", "mix", "final", "studio"].includes(t) && koOwnRaw() && !asCust()) return t; return kthWs() ? "carbon" : ""; } catch { return ""; } }
  // (18/12/2026) «⭐ النسخة النهائية» (ko_kth = final): صاحب المتجر: «اللوغو خليه الKO الأساسي، لما نقلب ليلي أو نهاري ما يتغيّر لونو،
  // ونفس بطاقات الحالي والأزرار، بس لما ينقلب ليلي اقلب الزر الأسود لأصفر متل كاربون، وحط الكتابة حلوة، والأسعار كبيرة صغّرها شوي،
  // والسعر إذا عليه خصم أحمر وسعر الخصم كمان أحمر، وزر بيبدّل البطاقات بين الحالي والكاربون» (ko_kcards = carbon)
  function kthCards() { try { return localStorage.getItem("ko_kcards") === "carbon"; } catch { return false; } }
  // (18/12/2026) شكل لوغو KO بالنهاري بالنسخة النهائية (ko_klogo): «حطلي زر ل 1 وزر ل 4 وزر ل 5 وانا بشوف عالموقع كيف الأحلى»
  // 1 = ظل ناعم تحت الـKO، 4 = الهيدر أسود دايماً متل كاربون، 5 = كبسولة غامقة ورا اللوغو. الليلي ما بيتغيّر (إلا 4: الهيدر أسود)
  // (18/12) «خلي الظل الناعم أقوى، وحط خيار الأبيض يصير أسود و3 خيارات لدرجات اللون، وخيار SPORT تصير أصفر بالنهاري»:
  // درجات الأبيض بالـKO (بالنهاري بس، صورة تانية بالليل): أسود (ko-mono-dark)، رمادي غامق (ko-mono-gray)، فضّي (ko-mono-steel). SPORT أصفر = ko_ksport
  const KLOGO = { shadow: ["kshadow", "1 · ظل ناعم"], hdr: ["header", "4 · هيدر أسود"], pill: ["kpill", "5 · كبسولة"],
    black: ["kblack", "الأبيض ← أسود"], gray: ["kgray", "الأبيض ← رمادي غامق"], steel: ["ksteel", "الأبيض ← فضّي"], knew: ["knew", "الـKO الجديد (أسود)"] }; // (18/12) صاحب المتجر بعت لوغو KO جديد: «ضيف خيار جديد وحط هاد اللوغو»
  // (v671) الأسود = الـKO الأصلي بنفس ترتيب الفاتح والغامق (الوجه أفتح والطيّات أغمق، متل الأصل) بس كلّو أغمق: خطّي بالـL* (الوجه L*32 فحمي، الطيّات L*2 أسود)
  // «ليش عاكس المناطق الفاتحة لغامقة؟ خلي الفاتح فاتح والغامق غامق مشان ما يتغيّر شكل اللوغو»
  // الدرجات التلاتة معمولة من الـKO الأصلي نفسو (نفس التدرّجات والإضاءة، بس الأبيض أغمق): «لما نقلب الأبيض لأسود عم تروح التدرّجات وبيبيّن غير احترافي»
  const KSHADE = { kblack: "ko-mono-black", kgray: "ko-mono-gray", ksteel: "ko-mono-steel", knew: "ko-mono-new" };
  function kthLogo() { try { const v = localStorage.getItem("ko_klogo") || ""; return KLOGO[v] ? v : ""; } catch { return ""; } }
  // (v695) صاحب المتجر: «الكبسولة في عندك تصاميم عصرية وفخمة إلها؟» ← «ضيف الكل لجرّب»: 7 أشكال (ko_kpillv)، بتنضاف فوق أي لون للـKO
  const KPV = { glass: "1 · زجاج غامق", shine: "2 · أسود بحافة ذهبية", carbon: "3 · كاربون فايبر", metal: "4 · معدن مصقول", gold: "5 · ذهبي كامل", line: "6 · حدود بس", glow: "7 · توهّج ذهبي" };
  // (v696) «غيّر شكل الكبسولة، كبّرها صغّرها وسّعها… وخيار إنو اللوغو لون واحد… وحط التنين جنب الكبسولة أو فوقها لحتى ينعرف إنو إلنا»
  const KOPT = {
    kline: { k: "ko_kline", pre: "kko-", t: "إطار خفيف للـKO", o: { dark: "خط أسود رفيع", gold: "خط ذهبي غامق", white: "خط أبيض", soft: "خط ناعم مع ظل" } }, // (v701)
    l3d: { k: "ko_k3d", pre: "k3d-", t: "⭐ اللوغو الذهبي 3D", o: { "1": "1 بلا إطار", "2": "2 إطار مدوّر", "3": "3 إطار مزدوج", "4": "4 زوايا مقصوصة", "5": "5 زوايا بس", "6": "6 خطين فوق وتحت", "7": "7 مدوّر وSPORT فضّي" } }, // (v700) «حط الـKO الأصفر الكامل مع شوي 3D وإطار… وSPORT نفس هوية الـKO»
    size: { k: "ko_kps", pre: "kps-", t: "حجم الكبسولة", o: { sm: "صغيرة", lg: "كبيرة", xl: "كبيرة كتير", wide: "عريضة", slim: "رفيعة" } },
    shape: { k: "ko_kpsh", pre: "kpsh-", t: "شكل الكبسولة", o: { round: "زوايا مدوّرة", sharp: "زوايا حادّة", slant: "مايلة", cut: "زوايا مقصوصة", leaf: "ورقة" } },
    color: { k: "ko_kpc", pre: "kpc-", t: "لون اللوغو", o: { gold: "كلّو ذهبي", white: "كلّو أبيض", black: "كلّو أسود", silver: "كلّو فضّي", duo: "KO ذهبي وSPORT أبيض" } },
    drag: { k: "ko_kdrag", pre: "kpd-", t: "مكان التنين", o: { above: "فوق KO SPORT", below: "تحت KO SPORT", side: "قبل الكبسولة", end: "بعد الكبسولة", in: "جوّا (أول)", inend: "جوّا (آخر)", top: "فوق الزاوية", big: "كبير قبلها" } },
    dcol: { k: "ko_kdcol", pre: "kdc-", t: "لون التنين بالنهاري", o: { gold: "ذهبي", white: "أبيض", black: "أسود" } },
    ncol: { k: "ko_kdncol", pre: "kdn-", t: "لون التنين بالليلي", o: { gold: "ذهبي", white: "أبيض", black: "أسود" } }, // (v699) «لما يقلب ليلي أو نهاري يقلب لون الدراغون» // (v697) «حط الدراغون بدون إطار، وخليني اختار لونو أبيض أو ذهبي أو أسود ومكانو»
  };
  const kOpt = (g) => { try { const v = localStorage.getItem(KOPT[g].k) || ""; return KOPT[g].o[v] ? v : ""; } catch { return ""; } };
  function kOptSet(g, v) {
    try { if (KOPT[g].o[v]) localStorage.setItem(KOPT[g].k, v); else localStorage.removeItem(KOPT[g].k); } catch {}
    if (RAW) { useSettings(RAW); applyDesign(); chrome(); } kpkBar(); toast(`${KOPT[g].t}: ${KOPT[g].o[v] || "متل هلق"}`);
  }
  function kthPillV() { try { const v = localStorage.getItem("ko_kpillv") || ""; return KPV[v] ? v : ""; } catch { return ""; } }
  function kthPillVSet(v) {
    try { if (KPV[v]) localStorage.setItem("ko_kpillv", v); else localStorage.removeItem("ko_kpillv"); } catch {}
    if (RAW) { useSettings(RAW); applyDesign(); chrome(); } kpkBar(); toast(`💊 الكبسولة: ${KPV[v] || "بلا"}`);
  }
  function kthSport() { try { return localStorage.getItem("ko_ksport") === "gold"; } catch { return false; } }
  function kpPicked() { try { const a = JSON.parse(localStorage.getItem("ko_kpick") || "[]"); return Array.isArray(a) ? Object.keys(KP).filter((k) => a.includes(k)) : []; } catch { return []; } }
  function kthParts(t) { return t === "final" ? kthParts0(t).concat(stPicked().filter((k) => k !== "bnav" /* (v795) صاحب المتجر: «الشريط السفلي متل الحالي بكلشي» */).map((k) => "st-" + k)) : kthParts0(t); }
  // (v711) صاحب المتجر: «اللوغو دايماً بالنص ونفس شكل الصفحة الرئيسية»: كاربون الجملة (يلي بينطبق لحالو عالجملة) بلا جزء اللوغو، فبيضل لوغو الموقع نفسو
  function kthWsAuto() { try { return localStorage.getItem("ko_kth") !== "carbon" || !koOwnRaw() || asCust(); } catch { return true; } }
  function kthParts0(t) { return t === "studio" ? ["sfull", ...Object.keys(STP).map((k) => "st-" + k)] : t === "carbon" ? Object.keys(KP).filter((k) => k !== "logo" || !kthWsAuto()) : t === "mix" ? kpPicked() : t === "final" ? ["klogo", "font", "psmall", "pred", "darkgold", ...(kthCards() ? ["cards"] : []), ...(kthLogo() ? [KLOGO[kthLogo()][0]] : []), ...(kthSport() ? ["ksport"] : []), ...(kthPillV() ? ["kpill", "kpv-" + kthPillV()] : []), ...Object.keys(KOPT).filter((g) => kOpt(g)).map((g) => KOPT[g].pre + kOpt(g))] : []; }
  function kthDesign(d, parts) {
    const has = (k) => parts.includes(k), c = { ...(d.colors || {}) }, o = {};
    if (has("header")) { c.hdrBg = "#111111"; c.hdrFg = ""; o.headerBg = ""; o.headerText = ""; }
    if (has("gold")) Object.assign(c, { btnBg: KGOLD, btnFg: "", btn2Bg: KGOLD, btn2Fg: "", annBg: KGOLD, annFg: "" });
    if (has("dark")) {
      Object.assign(c, { pageBg: "#1B1E22", pageFg: "", cardBg: "#24282B", cardFg: "", heroBg: "#1B1E22", heroFg: "", ftrBg: "#111111", ftrFg: "" });
      Object.assign(o, { background: "#1B1E22", dark: "#111111", darkDefault: "dark", darkBtn: false, bnav: { ...(d.bnav || {}), darkBtn: false },
        darkPal: { bg: "#1B1E22", card: "#24282B", hdr: "#111111", ftr: "#111111" }, textColor: "", footerBg: "", footerText: "", heroBg: "", homeText: "", productText: "" });
      if (has("gold")) o.primary = KGOLD;
    }
    if (has("prices")) { c.price = ""; o.priceColor = ""; }
    if (has("cards")) { o.radius = 18; if (has("dark")) o.cardStyle = "flat"; }
    if (has("font")) Object.assign(o, { headingFont: "Cairo", bodyFont: "Cairo", headingWeight: 800, bodyWeight: 500 });
    if (has("logo") || has("klogo")) Object.assign(o, { logoImage: "", logoRound: false });
    if (has("klogo")) { c.ftrBg = "#111111"; c.ftrFg = ""; o.footerBg = ""; o.footerText = ""; if (o.darkPal || d.darkPal) o.darkPal = { ...(d.darkPal || {}), ...(o.darkPal || {}), ftr: "#111111" }; } // (v698) «أسفل الصفحة دايماً الخلفية سودا»
    return { ...d, ...o, colors: c };
  }
  // (v853) تقرير الفحص رقم 45: آخر شكل للنسخة النهائية محفوظ بالجهاز، وindex.html بيحطو قبل أول رسمة. قبل كان الموقع يبيّن بالتصميم الحالي أول شي وبعدين ينقلب
  function kthSnap() {
    const h = document.documentElement;
    try {
      if (kthId() !== "final" || PV || PREVIEW) { localStorage.removeItem("ko_kths"); return; }
      const a = {}; for (const x of h.attributes) if (/^data-(?!bn-|sdir)/.test(x.name)) a[x.name] = x.value;
      localStorage.setItem("ko_kths", JSON.stringify({ c: h.style.cssText, a, l: (document.querySelector("[data-logo]") || {}).innerHTML || "" }));
    } catch {}
  }
  // تسجيل دخول/خروج، «👁 متل الزبون»، أو تغيير الاختيار: المعاينة بتنطبق أو بتنشال
  function kthSync() {
    vmSync();
    const h = document.documentElement, t = kthId();
    if (RAW && (t !== (h.dataset.kth || "") || kthParts(t).join(" ") !== (h.dataset.kp || ""))) { useSettings(RAW); applyDesign(); chrome(); }
    kpkBar();
  }
  // «👆 اختار بإيدك»: شريط فوق الشريط يلي تحت فيه الأجزاء، وكل كبسة عالموقع بتختار (أو بتشيل) الجزء يلي انكبس عليه
  let kpkPause = false;
  function kpkOn() { try { return localStorage.getItem("ko_kpk") === "1" && !!kthId(); } catch { return false; } }
  function kthCardsSet(c) {
    try { if (c) localStorage.setItem("ko_kcards", "carbon"); else localStorage.removeItem("ko_kcards"); } catch {}
    if (RAW) { useSettings(RAW); applyDesign(); chrome(); } kpkBar(); toast(`🃏 البطاقات: ${c ? "كاربون" : "الحالي"}`);
  }
  function kthLogoSet(v) {
    try { if (KLOGO[v]) localStorage.setItem("ko_klogo", v); else localStorage.removeItem("ko_klogo"); } catch {}
    if (RAW) { useSettings(RAW); applyDesign(); chrome(); } kpkBar(); toast(`🅺 اللوغو: ${KLOGO[v] ? KLOGO[v][1] : "متل هلق"}`);
  }
  function kthSportSet(g) {
    try { if (g) localStorage.setItem("ko_ksport", "gold"); else localStorage.removeItem("ko_ksport"); } catch {}
    if (RAW) { useSettings(RAW); applyDesign(); chrome(); } kpkBar(); toast(`🅺 SPORT بالنهاري: ${g ? "أصفر" : "عادي"}`);
  }
  function stpkUi() {
    let b = document.querySelector("[data-stpk]");
    if (kthId() !== "studio") { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "stpk-chip"; b.dataset.stpk = ""; document.body.appendChild(b); }
    b.textContent = `⭐ انقل للنهائي (${stPicked().length})`;
  }
  function stpkSheet() {
    let sh = document.querySelector(".stpk-sheet"); if (!sh) { sh = document.createElement("div"); sh.className = "stpk-sheet"; document.body.appendChild(sh); }
    const pk = stPicked();
    sh.innerHTML = `<div class="stpk-bg" data-stpk-x></div><div class="stpk-box" role="dialog" aria-label="انقل للنهائي"><b>شو بدك تنقل من ستوديو للنهائي؟</b><small>اكبس على الجزء، ويلي عليه ✓ بينضاف للنسخة النهائية</small>
      <div class="stpk-list">${Object.entries(STP).map(([k, n]) => `<button type="button" data-stpk-t="${k}" class="${pk.includes(k) ? "on" : ""}">${pk.includes(k) ? "✓ " : "+ "}${esc(n)}</button>`).join("")}</div>
      <div class="stpk-act"><button type="button" data-stpk-go>⭐ شوف النهائي (${pk.length})</button><button type="button" data-stpk-x>سكّر</button></div></div>`;
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest) return;
    if (e.target.closest("[data-stpk]")) { stpkSheet(); return; }
    const t = e.target.closest("[data-stpk-t]");
    if (t) { const add = stToggle(t.dataset.stpkT); toast(add ? `✅ «${STP[t.dataset.stpkT]}» انضاف للنهائي` : `↩️ «${STP[t.dataset.stpkT]}» انشال من النهائي`); if (document.querySelector(".stpk-sheet")) stpkSheet(); stpkUi(); if (kthId() === "final" && RAW) { useSettings(RAW); applyDesign(); chrome(); } if (t.closest(".acc-kth")) account(); return; }
    if (e.target.closest("[data-stpk-x]")) { const sh = document.querySelector(".stpk-sheet"); if (sh) sh.remove(); return; }
    if (e.target.closest("[data-stpk-go]")) { const sh = document.querySelector(".stpk-sheet"); if (sh) sh.remove(); kthMode("final"); }
  });
  // (19/12/2026، v708) صاحب المتجر: «حط زر أسفل يمين الشاشة لأقلب بين الحالي والنهائي فوراً من أي صفحة» — بنفس الصفحة، بلا ما يرجع عالرئيسية
  function kfinUi() {
    let b = document.querySelector("[data-kfin]");
    if (!(koOwnRaw() && !asCust() && !ipv())) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "kfin-fab"; b.dataset.kfin = ""; document.body.appendChild(b); b.addEventListener("click", kfinToggle); }
    const fin = kthId() === "final";
    b.classList.toggle("on", fin); b.textContent = fin ? "⭐ النهائي ⇄" : "الحالي ⇄"; kfinHide();
    b.setAttribute("aria-label", fin ? "إنت عالنسخة النهائية، اكبس لترجع عالحالي" : "إنت عالشكل الحالي، اكبس لتشوف النهائي");
  }
  function kfinHide() { const b = document.querySelector("[data-kfin]"); if (b) b.hidden = /^\/(branch|goods|decide)(\/|$)/.test(curRoute()); } // (v831) بصفحات الفرعين كان يغطّي زر «+» تبع العدد، وبالفرز بيغطّي أزرار الأقسام
  function kfinToggle() {
    const to = kthId() === "final" ? "" : "final";
    try { if (to) localStorage.setItem("ko_kth", to); else localStorage.removeItem("ko_kth"); localStorage.removeItem("ko_kpk"); } catch {}
    kpkPause = false;
    try { route(null, true); } catch { if (RAW) { useSettings(RAW); applyDesign(); chrome(); } }
    kpkBar(); toast(to ? "⭐ النسخة النهائية" : "الشكل الحالي");
  }
  function kpkBar() {
    try { stpkUi(); kfinUi(); } catch {}
    let chip = document.querySelector("[data-kcards]"); // (v709) صاحب المتجر: «زر البطاقات شيلو» — ما عاد يطلع
    if (false) {
      if (!chip) { chip = document.createElement("button"); chip.type = "button"; chip.className = "kcards-chip"; chip.dataset.kcards = ""; chip.addEventListener("click", () => kthCardsSet(!kthCards())); document.body.appendChild(chip); }
      chip.textContent = `🃏 البطاقات: ${kthCards() ? "كاربون" : "الحالي"} ⇄`;
    } else if (chip) chip.remove();
    const h = document.documentElement, on = kpkOn(), picked = kpPicked(); let bar = document.querySelector("[data-kpk-bar]");
    h.classList.toggle("kpk", on && !kpkPause);
    for (const k of Object.keys(KP)) h.classList.toggle("kpc-" + k, on && picked.includes(k));
    if (!on) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement("div"); bar.className = "kpk-bar"; bar.dataset.kpkBar = ""; document.body.appendChild(bar); bar.addEventListener("click", kpkBarClick); }
    bar.innerHTML = `<div class="kpk-h"><b>${kpkPause ? "🧭 عم تتصفّح، الكبس بيفتح عادي" : "👆 اكبس على أي شي عجبك"}</b><button type="button" data-kpk-pause>${kpkPause ? "👆 رجوع للاختيار" : "🧭 تصفّح"}</button></div>
      <div class="kpk-chips">${Object.entries(KP).map(([k, n]) => `<button type="button" data-kpk-t="${k}" class="${picked.includes(k) ? "on" : ""}">${picked.includes(k) ? "✓ " : ""}${esc(n)}</button>`).join("")}</div>
      <div class="kpk-act"><button type="button" data-kpk-mix>شوف الدمج (${picked.length})</button><button type="button" data-kpk-end>خلص</button></div>`;
  }
  function kpToggle(k) {
    const a = kpPicked(), i = a.indexOf(k); if (i < 0) a.push(k); else a.splice(i, 1);
    try { localStorage.setItem("ko_kpick", JSON.stringify(a)); } catch {}
    toast(i < 0 ? `✅ اخترت «${esc(KP[k])}»` : `↩️ شلت «${esc(KP[k])}»`); kpkBar();
  }
  function kpkBarClick(e) {
    const t = e.target.closest("[data-kpk-t]"); if (t) { kpToggle(t.dataset.kpkT); return; }
    if (e.target.closest("[data-kpk-pause]")) { kpkPause = !kpkPause; kpkBar(); return; }
    if (e.target.closest("[data-kpk-mix]")) { kthMode("mix"); return; }
    if (e.target.closest("[data-kpk-end]")) { try { localStorage.removeItem("ko_kpk"); } catch {} kpkPause = false; kpkBar(); toast("خلص الاختيار. فوت على «حسابي» واكبس «الدمج»"); }
  }
  // "" الشكل الحالي | carbon | mix | pick
  function kthMode(m) {
    try {
      if (m === "pick") { localStorage.setItem("ko_kth", "carbon"); localStorage.setItem("ko_kpk", "1"); }
      else { localStorage.removeItem("ko_kpk"); if (m) localStorage.setItem("ko_kth", m); else localStorage.removeItem("ko_kth"); }
      localStorage.removeItem("ko_wsth");
    } catch {}
    kpkPause = false;
    if (RAW) { useSettings(RAW); applyDesign(); chrome(); }
    navTo("#/"); kpkBar();
  }
  const KP_HIT = [["logo", ".logo"], ["nav", ".bnav"], ["wholesale", ".wsx-hero"], ["prices", ".price,.pz,.pprice,.wsx-pr"],
    ["gold", ".btn,.add,.buy-now,[data-buy],[data-add]"], ["cards", ".card,.wsx-card"], ["header", ".top"], ["font", "h1,h2,h3,.page-title"]];
  document.addEventListener("click", (e) => {
    if (!document.documentElement.classList.contains("kpk") || !e.target.closest) return;
    if (e.target.closest("[data-kpk-bar],[data-toast],.own-fab,.own-sheet")) return;
    const hit = KP_HIT.find(([, sel]) => e.target.closest(sel));
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    kpToggle(hit ? hit[0] : "dark");
  }, true);
  function koOwnRaw() { const a = acct(); const p = String((a && a.account && a.account.phone) || "").replace(/\D/g, ""); return p.slice(-9) === "938986875"; }
  // (14/12/2026) صاحب المتجر: «التعديلات بس على 0938986875، وإذا تمام بقلّك ارفعها للزباين»، و«زر شوف كيف الزبون شايف الموقع»، و«زر شوف متل آيفون».
  // nui() = التحسينات الجديدة (للتعميم: NUI_ALL = true، وBUNDLES_LIVE = true بـ _worker.js). «👁 متل الزبون» (ko_ascust): بيخفي أدوات صاحب المتجر والتحسينات يلي لسا ما انرفعت.
  var NUI_ALL = true; // (14/12/2026) صاحب المتجر: «ارفعها» — صارت للزباين كلن
  function ipv() { return /^ko-[ia]pv$/.test(window.name) || /[?&][ia]pv=1(&|$)/.test(location.search); } // جوّا إطار الآيفون أو الأندرويد
  function asCust() { try { return localStorage.getItem("ko_ascust") === "1"; } catch { return false; } }
  function koOwn() { return koOwnRaw() && !asCust() && !ipv(); }
  // ---------- (v912) الرفعات الخاصة بصاحب المتجر (1/1/2027: «ما بدي الزباين تتأثر بأي رفع خاص فيني») ----------
  // الرفعة الخاصة ما بتغيّر ولا ملف عند الزباين والتجار (build.mjs وpub/). جهازو هوي بس (وكاشير الفروع) بيسأل /own.json شو الجديد، بينزّل يلي تغيّر بس، وبيشغّلو.
  // ko_own = آخر own.json، وبيمشي بس مع نفس رفعة الزباين (p). index.html بيقرا منو رقم store.full
  const PUBV = +"?v=912".slice(3);
  function ownMap() { try { const o = JSON.parse(localStorage.getItem("ko_own") || "null"); return o && o.p === PUBV ? o : {}; } catch { return {}; } }
  function ownU(f) { return `/assets/${f}?v=${((koOwnRaw() || brMine()) && (ownMap().m || {})[f]) || PUBV}`; }
  let ownAt = 0;
  async function ownUp() {
    if (!(koOwnRaw() || brMine()) || !window.__koFull || PREVIEW || !window.caches || Date.now() - ownAt < 6e5) return; ownAt = Date.now();
    const r0 = await fetch("/own.json", { cache: "no-store" }); if (!r0.ok) return; const j = await r0.json(), o = ownMap(), m = j.m || {}, om = o.m || {}, of = o.f || [0, 0], f = koOwnRaw() ? j.f || [0, 0] : [0, 0], now = { p: j.p, n: j.n, c: j.c, f, m };
    if (j.p !== PUBV || JSON.stringify(now) === localStorage.getItem("ko_own")) return; // p تغيّر = رفعة للكل: sw.js بيتكفّل فيها
    const C = await caches.open("ko-assets"), had = (await C.keys()).map((r) => new URL(r.url)), F = { "store.full.css": f[1], "store.full.js": f[0], ...m }, O = { "store.full.css": of[1], "store.full.js": of[0], ...om };
    // بينزل الجديد كامل أول (يلي تغيّر بس، ومن يلي بيستعملو هالجهاز)، وبعدها بيتبدّل. no-store = جواب من سيرفر لسا ما وصلو الجديد: منرجع نجرّب بعدين
    for (const k in F) if (F[k] && F[k] !== O[k] && (/^store/.test(k) || had.some((u) => u.pathname === "/assets/" + k))) { const r = await fetch(`/assets/${k}?v=${F[k]}`); await r.arrayBuffer(); if (!r.ok || /no-store/.test(r.headers.get("cache-control") || "")) { ownAt = 0; return; } }
    if (!IN_APP && j.c !== o.c && (await caches.has("ko-cash"))) { // صفحة الكاشير واللصاقات المحفوظة: رقمها مكتوب جوّاها
      const K = await caches.open("ko-cash"), h = await K.match("/cash.html"); if (!h || !(await h.text()).includes(j.c)) { const r = await fetch("/ar/branch", { cache: "no-cache" }); if (r.ok && r.headers.get("x-ko-cash")) await K.put("/cash.html", r); else now.c = o.c || 0; }
    }
    localStorage.setItem("ko_own", JSON.stringify(now));
    for (const u of had) { const k = u.pathname.slice(8), v = +u.searchParams.get("v"); if (v >= 1e10 && (k in F || k in O) && v !== F[k]) C.delete(u.href); } // نسخو الخاصة القديمة
    if ((f[0] !== of[0] || f[1] !== of[1]) && !IN_APP && !touched && scrollY < 30 && !/^\/(checkout|done)/.test(curRoute())) location.reload();
  }
  function nui() { return NUI_ALL || (koOwnRaw() && !asCust()); }
  // (v877) صاحب المتجر 28/12/2026: «بدي لما فوت على قسم التجار من الصفحة الرئيسية يظهرلي كأنو زبون، ومن كلشي بالصفحة الرئيسية، لكن لما فوت على أيا قسم من حسابي يظهر متل ما هو لأنو أنا صاحب الموقع».
  // VM = "c": فات من الرئيسية ← متل الزبون (بلا أدواتو ولا أسعارو). "o": فات من «حسابي» أو من صفحة إلو بس أو من رابط مباشر ← كلشي متل ما هو.
  // كل صفحة بسجل المتصفح بتتذكّر كيف انفتحت (history.state.vm)، فالرجوع والتحديث بيضلّو صح. koOwn() = مسموحلو يفوت، ownT() = بتبيّن أدواتو هلق.
  let VM = "";
  function ownT() { return koOwn() && VM !== "c"; }
  function vmSync() {
    if (!koOwnRaw()) return;
    const [, a, b = ""] = curRoute().split("/"), hs = history.state || {}; if (!VM) try { VM = sessionStorage.getItem("ko_vm") || ""; } catch {}
    const v = !a ? "c" : /^(account|branch|goods|decide|idcard)$/.test(a) || (a === "wholesale" && /^~(np|wa|ok|dup|trash|wait)$/.test(b)) || (a === "exlib" && /^(women|review|covers)$/.test(b)) ? "o" : hs.vm || VM || "o";
    if (hs.vm !== v) try { history.replaceState({ ...hs, vm: v }, ""); } catch {}
    if (v === VM) return; VM = v; try { sessionStorage.setItem("ko_vm", v); } catch {}
    WSI = null; WS_OWN = false; WS_MARK = 0; WS_KEEP = null; WS_DIRTY.clear(); exl.selOn = false; exl.sel = new Set(); // قائمة التاجر غير قائمة صاحب المتجر: بتنجاب من جديد
  }
  // (14/12/2026) صاحب المتجر: «الجملة ليش ظاهر للزباين؟»: رقمو مسموحلو بالجملة، فكانت تضل تبيّن بوضع «متل الزبون». هلق بوضع الزبون وبإطار الآيفون الجملة مخفية متل أي زبون عادي
  function wsVis() { return koOwn() || (!asCust() && !ipv() && !!(acct() && acct().account && acct().account.ws)); }
  // (v775) صاحب المتجر 20/12/2026: «بدي موقع الجملة ما يقدر أي مخلوق يعمل سكرين شوت حتى أنا».
  // لقطة الشاشة من نظام الموبايل أو الكمبيوتر، والمتصفح ما بيقدر يمنعها (المنع الحقيقي بس جوّا تطبيق أندرويد إذا انبنى بخيار منع اللقطة).
  // فمنخلّيها بلا فايدة ومنصعّبها: علامة مائية على كل الشاشة باسم ورقم يلي فاتح وتاريخ اليوم (أي لقطة بتبيّن مين سرّبها)، والصفحة بتتغبّش
  // لما الشاشة تفقد التركيز أو تروح عالخلفية أو ينكبس PrintScreen أو اختصار لقطة (Win/Cmd + Shift) أو تنطبع، وما في حفظ صور ولا نسخ ولا كبسة يمين
  // (v778) صاحب المتجر: «ليش عملت كتابة بقسم الجملة؟ بدي لما يجي يعمل لقطة شاشة الموقع يقلو لا يمكنك أخذ لقطة شاشة»: انشالت العلامة المائية،
  // وبدالها شاشة قفل بنفس لون الصفحة فوق كل شي «ما فيك تاخد لقطة شاشة» بتطلع بأي محاولة منقدر نعرفها (مفاتيح اللقطة، الصفحة بتفقد التركيز أو بتروح عالخلفية، الطباعة)
  const WSG = { on: false, el: null, key: false, kt: 0, prt: false };
  const WS_GUARD_LIVE = false; // (v782) صاحب المتجر 20/12: «شيل خيار منع لقطة الشاشة لانو لسا مو شغال» (الكود ضل، true بيرجّعو)
  function wsGuard(on) {
    if (!WS_GUARD_LIVE) on = false;
    const h = document.documentElement;
    if (!on) { if (WSG.on) { WSG.on = false; h.classList.remove("ws-guard", "ws-hide"); if (WSG.el) WSG.el.remove(); WSG.el = null; } return; }
    if (!WSG.on) { WSG.on = true; h.classList.add("ws-guard"); }
    if (!WSG.el || !WSG.el.isConnected) {
      if (WSG.el) WSG.el.remove();
      WSG.el = document.createElement("div"); WSG.el.className = "ws-lock"; WSG.el.setAttribute("role", "alert");
      WSG.el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg><b>ما فيك تاخد لقطة شاشة</b><small>قسم الجملة محمي</small>`;
      document.body.appendChild(WSG.el);
    }
    wsHideUpd();
  }
  // (v780) أي محاولة لقطة واضحة (مفاتيح اللقطة أو الطباعة) بتوصل لصاحب المتجر عالواتساب: الحساب والوقت والمنتج
  let wsShotAt = 0;
  function wsShot(how) {
    if (!WSG.on || Date.now() - wsShotAt < 20000) return; wsShotAt = Date.now();
    const A = acct(); if (!A || !A.token) return;
    const h1 = document.querySelector("[data-wsi] h1"), what = h1 ? h1.textContent.trim() : (document.querySelector(".wsx-vhead .page-title") || {}).textContent || (/^\/cart/.test(curRoute()) ? "سلة الجملة" : "صفحة الجملة الرئيسية");
    try { fetch("/api/wholesale/shot", { method: "POST", keepalive: true, headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: JSON.stringify({ how, what: String(what).trim().slice(0, 120), url: location.pathname }) }).catch(() => {}); } catch {}
  }
  function wsHideUpd() { if (!WSG.on) return; const hide = WSG.key || WSG.prt || document.visibilityState !== "visible" || !document.hasFocus(); document.documentElement.classList.toggle("ws-hide", hide); }
  addEventListener("blur", wsHideUpd); addEventListener("focus", () => setTimeout(wsHideUpd, 60));
  document.addEventListener("visibilitychange", wsHideUpd);
  addEventListener("beforeprint", () => { WSG.prt = true; wsHideUpd(); wsShot("print"); }); addEventListener("afterprint", () => { WSG.prt = false; wsHideUpd(); });
  addEventListener("keydown", (e) => { if (!WSG.on) return;
    if (e.key === "PrintScreen" || (e.metaKey && e.shiftKey) || ((e.ctrlKey || e.metaKey) && /^[ps]$/i.test(e.key))) { WSG.key = true; clearTimeout(WSG.kt); wsHideUpd(); if (e.key === "PrintScreen" || (e.metaKey && e.shiftKey)) wsShot("key"); else wsShot("print"); if (/^[ps]$/i.test(e.key) && (e.ctrlKey || e.metaKey)) e.preventDefault(); } }, true);
  addEventListener("keyup", (e) => { if (!WSG.on || !WSG.key) return;
    if (e.key === "PrintScreen") { wsShot("key"); try { navigator.clipboard && navigator.clipboard.writeText(" ").catch(() => {}); } catch {} }
    clearTimeout(WSG.kt); WSG.kt = setTimeout(() => { WSG.key = false; wsHideUpd(); }, 1500); }, true);
  const wsGuardIn = (t) => WSG.on && t && t.closest && t.closest("#app, .viewer, .sheet-wrap");
  document.addEventListener("contextmenu", (e) => { if (wsGuardIn(e.target)) e.preventDefault(); }, true);
  document.addEventListener("dragstart", (e) => { if (wsGuardIn(e.target)) e.preventDefault(); }, true);
  document.addEventListener("copy", (e) => { if (WSG.on && !(e.target && e.target.closest && e.target.closest("input, textarea"))) e.preventDefault(); }, true);
  function ownTools() {
    document.documentElement.classList.toggle("nui", nui());
    let t = document.querySelector(".own-tools");
    // (14/12/2026) صاحب المتجر: «شيل زر شوف متل الزبون والأندرويد والآيفون» — الأزرار انشالت (الكود باقي إذا رجع طلبها)
    if (true) { if (t) t.remove(); try { localStorage.removeItem("ko_ascust"); } catch {} return; }
    if (!koOwnRaw() || ipv()) { if (t) t.remove(); return; }
    const c = asCust(), key = c ? "c" : "o";
    if (t && t.dataset.k === key) { const h = document.querySelector(".hdr, header"); t.style.top = Math.max(56, Math.round((h ? h.getBoundingClientRect().bottom : 56) + 8)) + "px"; return; }
    if (!t) {
      t = document.createElement("div"); t.className = "own-tools"; document.body.appendChild(t);
      t.addEventListener("click", (e) => {
        const b = e.target.closest("[data-ot]"); if (!b) return;
        if (b.dataset.ot === "cust") { try { if (asCust()) localStorage.removeItem("ko_ascust"); else localStorage.setItem("ko_ascust", "1"); } catch {} location.reload(); }
        else if (b.dataset.ot === "ios") iphoneView();
        else if (b.dataset.ot === "and") iphoneView(true);
      });
    }
    t.dataset.k = key; t.classList.toggle("on", c);
    { const h = document.querySelector(".hdr, header"); t.style.top = Math.max(56, Math.round((h ? h.getBoundingClientRect().bottom : 56) + 8)) + "px"; }
    t.innerHTML = `<button type="button" data-ot="cust">${c ? "👁 هلق متل الزبون · رجوع" : "👁 متل الزبون"}</button><button type="button" data-ot="ios">📱 آيفون</button><button type="button" data-ot="and">🤖 أندرويد</button>`;
  }
  setInterval(ownTools, 1500); setTimeout(ownTools, 300);
  if (ipv()) document.documentElement.classList.add("ipv-in");
  // «📱 آيفون»: نفس الصفحة بإطار آيفون 15 (393×852) مع شريط الساعة وشريط سفاري تحت، والموقع جوّاه بيتصرّف متل آيفون (window.name = ko-ipv)
  // and = true: «🤖 أندرويد» (412×915 متل سامسونج/بيكسل، شريط كروم فوق)، الموقع جوّاه بيتصرّف متل أندرويد (window.name = ko-apv)
  function iphoneView(and) {
    if (document.querySelector(".ipv")) return;
    const u = location.pathname + (location.search ? location.search + "&" : "?") + (and ? "apv=1" : "ipv=1") + location.hash;
    const el = document.createElement("div"); el.className = "ipv" + (and ? " apv" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", and ? "معاينة أندرويد" : "معاينة آيفون");
    el.innerHTML = and
      ? `<div class="ipv-bar"><b>🤖 أندرويد</b><span>تقريبي: نفس المقاس وشريط كروم. الخط والمتصفح الحقيقي ممكن يختلفو شوي.</span><button type="button" data-ipv-x aria-label="إغلاق">✕</button></div>
      <div class="ipv-stage"><div class="ipv-phone"><div class="ipv-screen"><div class="apv-status"><b>9:41</b><i class="apv-cam"></i><span>📶 🔋</span></div><div class="apv-chrome"><span>🔒 ko-sport.online</span><i>⋮</i></div><iframe name="ko-apv" title="الموقع متل ما بيبيّن عالأندرويد" src="${esc(u)}"></iframe><div class="apv-nav"><i></i></div></div></div></div>`
      : `<div class="ipv-bar"><b>📱 آيفون 15</b><span>تقريبي: نفس المقاس وشريط سفاري. الخط والمتصفح الحقيقي ممكن يختلفو شوي.</span><button type="button" data-ipv-x aria-label="إغلاق">✕</button></div>
      <div class="ipv-stage"><div class="ipv-phone"><div class="ipv-screen"><div class="ipv-status"><b>9:41</b><i class="ipv-island"></i><span>📶 🔋</span></div><iframe name="ko-ipv" title="الموقع متل ما بيبيّن عالآيفون" src="${esc(u)}"></iframe><div class="ipv-safari"><span>🔒 ko-sport.online</span></div><i class="ipv-home"></i></div></div></div>`;
    document.body.appendChild(el); document.documentElement.classList.add("ipv-open");
    const PW = and ? 436 : 417, PH = and ? 963 : 900;
    const ph = el.querySelector(".ipv-phone"), fit = () => { const k = Math.min(1, (innerHeight - 64) / PH, (innerWidth - 16) / (PW + 8)); ph.style.transform = `scale(${k})`; ph.parentElement.style.height = Math.round(PH * k) + "px"; };
    fit(); addEventListener("resize", fit);
    el.addEventListener("click", (e) => { if (e.target.closest("[data-ipv-x]")) { removeEventListener("resize", fit); el.remove(); document.documentElement.classList.remove("ipv-open"); } });
  }
  // ---------- مكتبة التمارين الخاصة (صاحب المتجر 21/11/2026) ----------
  // تمارين صاحب المتجر (شاريها): الملفات بالـ KV (/exlib/m/<id>.mp4|jpg)، مو بالريبو، والسيرفر ما بيعطيها إلا لحسابو.
  const EXL_M = { Back: "الظهر", "Back:Lats": "الظهر العريض (المجنص)", "Back:Mid": "وسط وأعلى الظهر", "Back:Traps": "الترابيس", "Back:Lower": "أسفل الظهر", "Back:Rot": "مدوّرات الكتف (ورا الكتف)", "Back:Str": "إطالة ومساج الظهر", Biceps: "الباي (البايسبس)", Calves: "السمانة", Cardio: "كارديو", Chest: "الصدر", Forearms: "الساعد", "Full Body": "الجسم كامل", Hamstrings: "الفخذ الخلفي", Hips: "الورك والمؤخرة", Neck: "الرقبة", Other: "منوعات", Plyometrics: "قفز وانفجار", Quadriceps: "الفخذ الأمامي", Shoulders: "الأكتاف", Stretching: "إطالة", Thighs: "الفخاد", Triceps: "التراي (الترايسبس)", "Upper Arms": "الذراع", Waist: "البطن والخصر", Weightlifting: "رفع أثقال", Yoga: "يوغا" };
  Object.assign(EXL_M, {"Glutes": "المؤخرة (الغلوتس)", "Hips": "الورك (المقرّبة والمبعدة)", "Chest:Upper": "الصدر العلوي", "Chest:Mid": "وسط الصدر", "Chest:Lower": "الصدر السفلي", "Chest:All": "كل الصدر (تمارين شاملة)", "Chest:Serr": "العضلة المنشارية (تحت الإبط)", "Boxing": "🥊 ملاكمة", "Boxing:Punch": "لكمات وتقنيات", "Boxing:Kick": "ركلات (كيك بوكسينغ)", "Boxing:Cardio": "لياقة بالملاكمة", "Boxing:Other": "تمارين تانية للملاكمة", "Chest:Str": "إطالة وتحمية الصدر", "Shoulders:Front": "الكتف الأمامي", "Shoulders:Side": "الكتف الجانبي", "Shoulders:Rear": "الكتف الخلفي", "Shoulders:Rot": "مدوّرات الكتف", "Shoulders:All": "كل الكتف (تمارين شاملة)", "Shoulders:Str": "إطالة وتحمية الكتف", "Back:TrapL": "الترابيس السفلية", "Back:Traps": "الترابيس العلوية", "Back:Mid": "وسط الظهر", "Back:All": "كل الظهر (تمارين شاملة)", "Biceps:Long": "الراس الطويل (برّا)", "Biceps:Short": "الراس القصير (جوّا)", "Biceps:Brach": "العضدية (تحت البايسبس)", "Biceps:All": "كل البايسبس", "Biceps:Str": "إطالة البايسبس", "Triceps:Long": "الراس الطويل", "Triceps:Lat": "الراس الجانبي", "Triceps:Med": "الراس الإنسي", "Triceps:All": "كل الترايسبس (تمارين شاملة)", "Triceps:Str": "إطالة الترايسبس", "Forearms:Flex": "القابضة (جوّا الساعد)", "Forearms:Ext": "الباسطة والتدوير (برّا الساعد)", "Forearms:BR": "العضدية الكعبرية", "Forearms:Grip": "قوة القبضة", "Forearms:Str": "إطالة ومساج الساعد", "Waist:Upper": "البطن العلوي", "Waist:Lower": "البطن السفلي", "Waist:Obl": "الجوانب (المائلة)", "Waist:Core": "الثبات (العرضية)", "Waist:All": "كل البطن", "Waist:Str": "إطالة البطن", "Glutes:Max": "الألوية الكبرى", "Glutes:All": "كل المؤخرة (تمارين شاملة)", "Glutes:Str": "إطالة المؤخرة", "Hips:Abd": "المبعدة + الألوية الوسطى والصغرى", "Hips:Add": "المقرّبة (جوّا الفخذ)", "Hips:Flex": "القابضة (رفع الفخذ)", "Hips:Rot": "مدوّرات الورك", "Hips:Str": "إطالة الورك", "Quadriceps:RF": "المستقيمة الفخذية", "Quadriceps:VM": "الإنسية (الدمعة)", "Quadriceps:All": "كل الرباعي (تمارين شاملة)", "Quadriceps:Str": "إطالة ومساج الرباعي", "Hamstrings:Hip": "من الورك (رومانيان وأخواتو)", "Hamstrings:Knee": "من الركبة (ليغ كيرل)", "Hamstrings:Str": "إطالة الخلفية", "Calves:Gas": "البطة (وقوف)", "Calves:Sol": "النعلية (جلوس)", "Calves:Tib": "قدّام وجنب الساق", "Calves:Str": "إطالة ومساج السمانة", "Neck:Flex": "لقدّام", "Neck:Ext": "لورا", "Neck:Lat": "عالجنب", "Neck:All": "كل الرقبة", "Neck:Str": "إطالة الرقبة"});
  // أجزاء كل عضلة وشرحها (صاحب المتجر 24/11/2026). التمرين بيجي من السيرفر m = «العضلة:الجزء» (EXL_SUB بـ _worker.js)
  const EXL_SUBS = {"Chest": ["Chest:Upper", "Chest:Mid", "Chest:Lower", "Chest:Serr", "Chest:Str"], "Shoulders": ["Shoulders:Front", "Shoulders:Side", "Shoulders:Rear", "Shoulders:Rot", "Shoulders:All", "Shoulders:Str"], "Back": ["Back:Lats", "Back:Mid", "Back:Traps", "Back:TrapL", "Back:Lower", "Back:All", "Back:Rot", "Back:Str"], "Biceps": ["Biceps:Long", "Biceps:Short", "Biceps:Brach", "Biceps:All", "Biceps:Str"], "Triceps": ["Triceps:Long", "Triceps:Lat", "Triceps:Med", "Triceps:All", "Triceps:Str"], "Forearms": ["Forearms:Flex", "Forearms:Ext", "Forearms:BR", "Forearms:Grip", "Forearms:Str"], "Waist": ["Waist:Upper", "Waist:Lower", "Waist:Obl", "Waist:Core", "Waist:All", "Waist:Str"], "Glutes": ["Glutes:Max", "Hips:Abd", "Glutes:All", "Glutes:Str"], "Hips": ["Hips:Abd", "Hips:Add", "Hips:Flex", "Hips:Rot", "Hips:Str"], "Quadriceps": ["Quadriceps:RF", "Quadriceps:VM", "Quadriceps:All", "Quadriceps:Str"], "Hamstrings": ["Hamstrings:Hip", "Hamstrings:Knee", "Hamstrings:Str"], "Calves": ["Calves:Gas", "Calves:Sol", "Calves:Tib", "Calves:Str"], "Boxing": ["Boxing:Punch", "Boxing:Kick", "Boxing:Cardio", "Boxing:Other"], "Neck": ["Neck:Flex", "Neck:Ext", "Neck:Lat", "Neck:All", "Neck:Str"]};
  const EXL_MD = {"Chest": "الصدر عضلة كبيرة (الصدرية الكبرى) إلها 3 أجزاء: علوي (الراس الترقوي)، ووسط، وسفلي. المائل لفوق بيركّز عالعلوي، والمائل لتحت والمتوازي عالسفلي، والمستوي (البنش والضغط العادي) عالوسط. وجنبو العضلة المنشارية تحت الإبط.", "Chest:Upper": "الراس الترقوي تحت الترقوة: الضغط والفتح عالمقعد المائل لفوق (30–45 درجة)، والكابل من تحت لفوق.", "Chest:Mid": "أكبر جزء بالصدر: البنش برس المستوي، الضغط (بوش أب)، جهاز ضغط الصدر، الفتح عالمقعد المستوي، الكروس أوفر، وجهاز الفراشة.", "Chest:Serr": "العضلة المنشارية عالضلوع تحت الإبط: بتشد لوح الكتف لقدّام وبتثبّتو. تمارينها: ضغط لوح الكتف (بوش أب بلس)، زحلقة الإيدين عالحيط، ورفع لوح الكتف لقدّام.", "Chest:Lower": "أسفل الصدر: الضغط المائل لتحت، المتوازي، والكابل من فوق لتحت.", "Chest:All": "بتشغّل كل الصدر سوا: البنش برس المستوي، الضغط (بوش أب)، جهاز ضغط الصدر، ورمي الكرة.", "Shoulders": "الكتف (الدالية) إلها 3 رؤوس: أمامي وجانبي وخلفي، وتحتها 4 عضلات صغيرة بتثبّت المفصل (مدوّرات الكتف). الضغط فوق الراس بيشغّل الأمامي والجانبي سوا.", "Shoulders:Front": "الراس الأمامي: الرفع لقدّام. بيشتغل كمان بكل تمارين الصدر والضغط.", "Shoulders:Side": "الراس الجانبي، يلي بيعطي عرض للكتف: الرفع الجانبي والسحب العمودي (أبرايت رو).", "Shoulders:Rear": "الراس الخلفي: الفتح العكسي، الفيس بول، والرفع وانت منحني.", "Shoulders:Rot": "4 عضلات صغيرة (فوق الشوكة، تحت الشوكة، المدوّرة الصغيرة، تحت الكتف): تدوير الكتف لبرّا ولجوّا. بتحمي الكتف من الإصابة.", "Shoulders:All": "بتشغّل كل الكتف: الضغط فوق الراس، الأرنولد، البوش برس، والوقوف عالإيدين.", "Back": "الظهر فيه: العريضة (المجنص)، ووسط الظهر (المعيّنية والترابيس الوسطى)، والترابيس العلوية والسفلية، وأسفل الظهر (الناصبة للفقرات).", "Back:Lats": "العريضة (المجنص)، يلي بتعطي شكل V: العقلة، السحب لتحت، والبول أوفر.", "Back:Mid": "المعيّنية والترابيس الوسطى: كل أنواع السحب الأفقي (رو) والفتح الخلفي.", "Back:Traps": "الترابيس العلوية: الشراغ (رفع الكتفين)، حمل الأوزان والمشي فيها، والسحب العالي.", "Back:TrapL": "الترابيس السفلية: رفع Y وانت منبطح، وتنزيل لوح الكتف لتحت.", "Back:Lower": "الناصبة للفقرات: الهايبر إكستنشن، السوبرمان، والغود مورنينغ.", "Back:All": "بتشغّل كل الظهر سوا: الديدلفت، الراك بول، والرينيغيد رو.", "Biceps": "البايسبس إلو راسين: طويل (برّا) وقصير (جوّا)، وتحتو العضلة العضدية. مكان الإيد والمسكة بيحددو مين بيشتغل أكتر.", "Biceps:Long": "الراس الطويل: الكيرل والكوع ورا الجسم، متل الكيرل عالمقعد المائل والدراغ كيرل والمسكة الضيقة.", "Biceps:Short": "الراس القصير: الكيرل والكوع قدّام الجسم، متل البريتشر والكونسنتريشن والمسكة العريضة.", "Biceps:Brach": "العضدية تحت البايسبس (وبتشتغل معها العضدية الكعبرية): الهامر كيرل والمسكة المقلوبة.", "Biceps:All": "كيرل عادي بيشغّل الراسين سوا.", "Triceps": "الترايسبس إلو 3 رؤوس: الطويل والجانبي والإنسي، وهوي تلتين حجم الدراع.", "Triceps:Long": "أكبر راس، وبيشتغل أكتر والإيد فوق الراس: الفرنش برس، السكال كراشر، والتمديد فوق الراس.", "Triceps:Lat": "الراس الجانبي (برّا الدراع): البوش داون والكيك باك.", "Triceps:Med": "الراس الإنسي: البوش داون بالمسكة المقلوبة.", "Triceps:All": "بتشغّل كل الترايسبس: البنش بالمسكة الضيقة، المتوازي، والضغط الماسي.", "Forearms": "الساعد فيه عضلات قابضة (جوّا) وباسطة (برّا)، والعضدية الكعبرية فوق، وعضلات القبضة.", "Forearms:Flex": "القابضة: ثني الرسغ لفوق.", "Forearms:Ext": "الباسطة: ثني الرسغ المقلوب، وتدوير الساعد.", "Forearms:BR": "العضدية الكعبرية: الكيرل بالمسكة المقلوبة والهامر.", "Forearms:Grip": "قوة القبضة: التعليق، حمل الأوزان، والقرص.", "Waist": "البطن: المستقيمة (السكس باك، عضلة وحدة، بس في تمارين بتركّز على فوقها أو تحتها)، والمائلة عالجنبين، والعرضية تحتهن بتثبّت الجسم.", "Waist:Upper": "تركيز على فوق المستقيمة: الكرانش والسيت أب.", "Waist:Lower": "تركيز على تحت المستقيمة: رفع الرجلين والركب، والكرانش العكسي.", "Waist:Obl": "المائلة الخارجية والداخلية: اللف، الرشن تويست، الوود تشوب، والانحناء عالجنب.", "Waist:Core": "العرضية والثبات: البلانك، الرول أوت، والفاكيوم.", "Glutes": "المؤخرة فيها 3 عضلات: الكبرى (أكبر عضلة بالجسم، بتمدّ الورك لورا)، والوسطى والصغرى (عالجنب، بتفتح الرجل وبتثبّت الحوض). الوسطى والصغرى بيشتغلو بنفس التمارين.", "Glutes:Max": "الألوية الكبرى: الهيب ثرست، الجسر، والكيك باك.", "Glutes:All": "بتشغّل كل المؤخرة مع الرجلين: الستيب أب، اللانج لورا، والسومو ديدلفت.", "Hips": "عضلات الورك: المبعدة بتفتح الرجل لبرّا، والمقرّبة (5 عضلات جوّا الفخذ) بتسكّرها، والقابضة (الحرقفية القطنية) بترفع الفخذ لقدّام، والمدوّرات بتلف الفخذ.", "Hips:Abd": "الألوية الوسطى والصغرى وموتّرة اللفافة: فتح الرجل، المشي بالمطاط، والكلام شيل.", "Hips:Add": "المقرّبة: سكّر الرجل لجوّا، جهاز التقريب، والسكوات العريض.", "Hips:Flex": "القابضة: رفع الركبة لقدّام، المارش، والركبة العالية.", "Hips:Rot": "مدوّرات الورك: تدوير الفخذ لجوّا ولبرّا.", "Quadriceps": "الرباعي إلو 4 رؤوس: المستقيمة الفخذية (بالنص)، والمتسعة الخارجية، والإنسية (الدمعة جنب الركبة)، والمتوسطة (تحتهن). السكوات والليغ برس بيشغّلو الأربعة سوا، وما في تمرين بيعزل الخارجية أو المتوسطة.", "Quadriceps:RF": "المستقيمة الفخذية: الليغ إكستنشن، السيسي سكوات، ورفع الرجل مفرودة.", "Quadriceps:VM": "الإنسية (الدمعة): تمديد الركبة لآخر درجة.", "Quadriceps:All": "بتشغّل كل الرباعي: السكوات، الليغ برس، اللانج، والهاك سكوات.", "Hamstrings": "الخلفية فيها 3 عضلات: ذات الراسين الفخذية (برّا، إلها راسين)، والنصف وترية والنصف غشائية (جوّا). التمارين من الورك بتشغّل أكتر الراس الطويل والغشائية، وثني الركبة بيشغّل أكتر الراس القصير والوترية.", "Hamstrings:Hip": "من الورك: الرومانيان ديدلفت، الستيف ليغ، الغود مورنينغ، والسوينغ.", "Hamstrings:Knee": "من الركبة: الليغ كيرل، النورديك، والسلايدر كيرل.", "Calves": "السمانة: البطة (إلها راسين، بتشتغل والركبة مفرودة)، والنعلية (تحتها، بتشتغل والركبة مثنية)، وقدّام الساق الظنبوبية.", "Calves:Gas": "البطة: رفع الكعب وانت واقف والرجل مفرودة، والقفز.", "Calves:Sol": "النعلية: رفع الكعب وانت قاعد والركبة مثنية.", "Calves:Tib": "الظنبوبية والشظوية: رفع رؤوس الأصابع، وتدوير القدم لجوّا ولبرّا.", "Boxing": "تمارين الملاكمة والكيك بوكسينغ: اللكمات (جاب، كروس، هوك، أبركت) والصد والتفادي، والركلات، وتمارين لياقة بتجمع اللكمات مع حركة الرجلين.", "Neck": "عضلات الرقبة: لقدّام (القابضة)، لورا (الباسطة)، وعالجنب."};
  const exlDesc = (k) => (EXL_MD[k] ? `<p class="exl-desc">${esc(EXL_MD[k])}</p>` : "");
  const EXL_E = { Assisted: "بمساعدة", Band: "مطاط", Barbell: "بار", "Battling Rope": "حبل المعركة", "Body weight": "وزن الجسم", "Bosu ball": "كرة بوسو", Cable: "كابل", "Cardio machine": "أجهزة كارديو", Dumbbell: "دمبل", "EZ Barbell": "بار EZ", Hammer: "مطرقة", Kettlebell: "كيتل بيل", "Leverage machine": "آلة", "Medicine Ball": "كرة طبية", Massage: "مساج وإطالة", "Olympic barbell": "بار أولمبي", "Power Sled": "زلّاجة دفع", "Resistance Band": "مطاط مقاومة", Roll: "رول", Rollball: "كرة مساج", Rope: "حبل", "Sled machine": "آلة زلّاجة", "Smith machine": "سميث", "Stability ball": "كرة اللياقة", Stick: "عصا", Suspension: "حبال تعليق", "Trap bar": "تراب بار", "Vibrate Plate": "منصة اهتزاز", Weighted: "بأوزان", "Wheel roller": "عجلة البطن" };
  const exl = { L: null, cfg: null, m: "", e: "", q: "", n: 24, io: null, io2: null };
  // الأيقونات (exlib.js) بتنحمّل مرة وحدة لما تنفتح المكتبة
  function exlLoad() {
    if (window.KOExl) return Promise.resolve();
    return new Promise((res) => { const sc = document.createElement("script"); sc.src = ownU("exlib.js"); sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  }
  // قسم التمرين الجديد (gym.js): المجسّم، التنين الأسود، آخر الدراسات، التغذية
  function gymLoad() {
    if (window.KOGym) return Promise.resolve();
    return new Promise((res) => { const sc = document.createElement("script"); sc.src = ownU("gym.js"); sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  }
  const gymH = () => ({ toast, auth: socAuth, sheet: openSheet, closeSheet });
  const exlI = (t, k) => (window.KOExl ? `<i class="exl-ic">${window.KOExl[t](k)}</i>` : "");
  const exlArq = (s) => String(s || "").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
  const EXL_MORD = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms", "Waist", "Glutes", "Hips", "Quadriceps", "Hamstrings", "Calves", "Neck", "Boxing", "Cardio", "Upper Arms", "Thighs", "Full Body", "Plyometrics", "Stretching", "Weightlifting", "Yoga", "Other"];
  const exlN = (v, a, b, d) => Math.min(b, Math.max(a, Math.round(+v) || d));
  // نسبة الصورة/الفيديو (عرض÷ارتفاع) بتنقاس مرة وحدة وبتتثبّت، فالبطاقة ما بتكبر وتصغر وإنت عم تسكرول. بتنحفظ بالجهاز، فالفتحة الجاية بتكون ثابتة من أول لحظة.
  async function exlRatio() {
    const fx = +((exl.cfg || {}).ratio); // نسبة إطار التمرين من لوحة التحكم (0 أو غير موجود = تلقائي)
    let r = fx > 0 ? fx : 0;
    if (!(r > 0)) { try { r = +localStorage.getItem("ko_exar2") || 0; } catch (e) {} }
    if (!(r > 0) && exl.L && exl.L.length) {
      const it = exl.L.find((x) => x.v) || exl.L[0];
      const tm = (f) => new Promise((res) => { let d = 0; const end = (v) => { if (!d) { d = 1; res(v); } }; setTimeout(() => end(0), 3000); f(end); });
      // نسبة الفيديو نفسو أول شي (هي يلي بتبين بالآخر)، وإذا ما انقاست بنقيس الصورة
      if (it.v) r = await tm((end) => { const v = document.createElement("video"); v.muted = true; v.preload = "metadata"; v.onloadedmetadata = () => end(v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 0); v.onerror = () => end(0); v.src = "/exlib/m/" + it.i + ".mp4"; });
      if (!(r > 0)) r = await tm((end) => { const im = new Image(); im.onload = () => end(im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 0); im.onerror = () => end(0); im.src = "/exlib/m/" + it.i + ".jpg"; });
      if (r > 0) try { localStorage.setItem("ko_exar2", String(r)); } catch (e) {}
    }
    r = r > 0 ? Math.min(2.4, Math.max(0.4, r)) : 1;
    document.documentElement.style.setProperty("--exl-ar", r.toFixed(4));
  }
  // المكتبة بـ 3 خطوات: العضلات ← الأدوات ← التمارين. الشكل والأعداد من لوحة التحكم (exlib:cfg)
  // قسم «الفخاد» بيتوزّع على عضلاتو من اسم التمرين (طلب صاحب المتجر 22/11/2026): سمانة، ورك ومؤخرة، فخد خلفي، وغير هيك فخد أمامي
  function exlThigh(n) {
    const t = String(n || "").toLowerCase();
    if (/\bcalf|\bcalves|heel raise|toe raise|tibialis/.test(t)) return "Calves";
    if (/hamstring|leg curl|romanian|stiff.?leg|good.?morning|nordic|glute.?ham|deadlift|\bcurl\b/.test(t)) return "Hamstrings";
    if (/glute|hip thrust|\bbridge|kickback|kick back|donkey|abduct|adduct|hydrant|clam|hip extension|\bhip\b|pull.?through/.test(t)) return "Hips";
    return "Quadriceps";
  }
  // قسم «الظهر» بيتقسّم لعضلاتو من اسم التمرين (طلب صاحب المتجر 23/11/2026). الترتيب مهم: أول قاعدة بتنطبق بتربح.
  // الظهر العريض = سحب لتحت وعقلة وبول أوفر · وسط وأعلى الظهر = كل أنواع السحب الأفقي (Row) والفلاي الخلفي · الترابيس = شراغ
  // أسفل الظهر = هايبر إكستنشن وديدلفت وسوبرمان · مدوّرات الكتف = تدوير الكتف لجوّا ولبرّا · إطالة ومساج = الإطالات والفوم رولر
  const EXL_BACK = ["Back:Lats", "Back:Mid", "Back:Traps", "Back:Lower", "Back:Rot", "Back:Str"];
  function exlBack(n) {
    const t = String(n || "").toLowerCase();
    if (/stretch|mobility|warm.?up|yoga|\bpose\b|\bcat\b|cat cow|hang ?back|slopes towards|toe touch|pendulum|shoulder circle|shoulders rotation|side circle|corn cob|^roll\b|foam|relaxation|massage/.test(t)) return "Back:Str";
    if (/external rotation|internal rotation|external shoulder rotation|internal shoulder rotation|rotator cuff/.test(t)) return "Back:Rot";
    if (/shrug|\btraps?\b(?! bar)|trapezius|high pull|upright row|farmer|\bcarry\b|yoke/.test(t)) return "Back:Traps";
    if (/hyperextension|hyper extension|back extension|good ?morning|superman|deadlift|reverse hyper|bird ?dog|lower back|erector|lumbar|swimmer|rack pull|\bcobra|jefferson|glute ham|\brdl\b|pelvic tilt|locust|sphinx|upward facing dog|hip extension|trunk extensor|\bbridge/.test(t)) return "Back:Lower";
    if (/pull.?ups?\b|chin.?ups?\b|\bchin\b|pull ?down|pushdown|pullover|pull over|\blats?\b|latissimus|muscle.?up|straight.?arm|rope climb|front lever|back lever|\bl.?sit|skin the cat|\bhang\b|rollout|battling/.test(t)) return "Back:Lats";
    return "Back:Mid";
  }
  const exlMG = (k) => String(k).split(":")[0]; // القسم الكبير للعضلة (الصدر العلوي ← الصدر)
  // «الصدر» لحالو = كل أجزائو. «المبعدة» (Hips:Abd) كمان جزء من المؤخرة (الألوية الوسطى والصغرى)
  const exlMIs = (x, m) => x.m === m || exlMG(x.m) === m || (m === "Glutes" && x.m === "Hips:Abd");
  // زر الرجوع: ارجع لنفس مكان السكرول بعد ما ينرسم المحتوى (بعضو بيجي async)، وبنفس عدد التمارين يلي كانت مفتوحة
  const exlRY = () => { try { const k = (history.state || {}).koK; return k != null && scrollMem[k] > 0 ? scrollMem[k] : 0; } catch (e) { return 0; } };
  const exlRest = (y) => { if (y) scrollRestore(y, (history.state || {}).koK); };
  // تحميل المكتبة بسرعة: نسخة محفوظة بالجهاز بتنفتح فوراً وبيتحدّث من النت بالخلفية (stale-while-revalidate)، وبتنحمّل مسبقاً وقت الفراغ
  const EXLC = "ko_exl_cache";
  function exlApply(L, cfg) {
    const c = cfg || {}, hid = Array.isArray(c.hideM) ? c.hideM : ["Other"]; // عضلات مخبّية من المكتبة (من لوحة التحكم)
    // صور النساء (23/11/2026): التمرين يلي عليه sw (بديل مختار لحسابات الرجال) بينشال من التصفّح، وبيضل بـ exl.LA لربط البرامج
    exl.LA = L;
    const A = L.filter((x) => hid.indexOf(x.m) < 0 && !x.sw && !x.mgp); // mgp = الصورة التانية لتمرين مدموج
    A.forEach((x) => { if (String(x.m).indexOf(":") > 0) return; x.m0 = x.m; if (x.m === "Upper Arms") x.m = "Triceps"; else if (x.m === "Thighs") x.m = exlThigh(x.n); else if (x.m === "Back") x.m = exlBack(x.n); }); // «عضلات الدراع» هي نفسها الترايسبس (طلب صاحب المتجر)
    A.forEach((x) => { x.s = exlArq(x.n + " " + (x.a || "") + " " + (EXL_M[x.m] || "") + " " + (EXL_E[x.e] || "")); });
    exl.cfg = c; exl.L = A;
  }
  const exlCnt = (n) => cntAr(n, "تمرين واحد", "تمرينين", "تمارين", "تمرين");
  async function exlLoadData() {
    const me = ((acct() || {}).account || {}).phone || ""; // صور البنات بتختلف حسب الحساب (v858)، فنسخة حساب تاني ما بتنفع
    let cached = null; try { cached = JSON.parse(localStorage.getItem(EXLC) || "null"); if (cached && cached.u !== me) cached = null; } catch (e) {}
    const list = curRoute() === "/exlib/programs"; // لائحة البرامج ما بتستنّى قياس الصور
    const net = (async () => {
      const [r, rc] = await Promise.all([fetch("/api/exlib/list", { headers: socAuth(), credentials: "same-origin" }), fetch("/api/exlib/cfg", { headers: socAuth(), credentials: "same-origin", cache: "no-store" })]);
      if (!r.ok) throw 0;
      const L = await r.json(), cfg = rc.ok ? await rc.json() : {};
      try { localStorage.setItem(EXLC, JSON.stringify({ L, cfg, u: me })); } catch (e) {}
      return { L, cfg };
    })();
    net.catch(() => {});
    if (cached && Array.isArray(cached.L) && cached.L.length) {
      exlApply(cached.L, cached.cfg || {});
      await Promise.all([exlLoad(), list ? 0 : exlRatio()]);
      // بيعيد الرسم إذا تغيّر العدد أو أي اسم عربي أو تصنيف (كان يعيد بس إذا تغيّر العدد، فالترجمة الجديدة ما كانت تبين لحد الفتحة الجاية)
      const sig = (L) => (L || []).length + "|" + (L || []).map((x) => x.i + (x.a || "") + x.m + x.e + (x.n || "") + (x.sw || "")).join("");
      net.then((f) => { const old = sig(cached.L) + JSON.stringify(cached.cfg || {}); exlApply(f.L, f.cfg); if (old !== sig(f.L) + JSON.stringify(f.cfg || {}) && curRoute().indexOf("/exlib") === 0) { exl.prog = null; exlibPage(); } }).catch(() => {});
      return;
    }
    const [f] = await Promise.all([net, exlLoad()]); exlApply(f.L, f.cfg);
    if (!list) await exlRatio();
  }
  let exlWarmed = 0;
  function exlWarm() { // بيتحمّل مسبقاً لحساب المالك بس، بعد ما تهدى الصفحة
    if (exlWarmed || exl.L || !koOwn()) return; exlWarmed = 1;
    const go = () => { if (!exl.L) exlLoadData().catch(() => {}); try { fetch("/predict?embed", { credentials: "same-origin" }).catch(() => {}); } catch (e) {} };
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2500);
  }
  async function exlibPage() {
    const ry = exlRY();
    document.title = "مكتبة التمارين | " + (C.name || "");
    if (curRoute().indexOf("/exlib/programs") === 0) exlProgGet().catch(() => {}); // مع المكتبة سوا، مو بعدها
    if (!exl.L) {
      app.innerHTML = '<div class="loading">جاري التحميل…</div>';
      try { await exlLoadData(); } catch (e) { if (curRoute().indexOf("/exlib") === 0) app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح المكتبة</b>جرّب كمان مرة<a href="#/account">رجوع لحسابي</a></div>'; return; }
      if (curRoute().indexOf("/exlib") !== 0) return;
    }
    if (!exl.L.length) { app.innerHTML = '<div class="empty"><b>المكتبة لسا فاضية</b>ارفع التمارين من صفحة الرفع أول شي<a href="#/account">رجوع لحسابي</a></div>'; return; }
    // الخطوة من العنوان: /exlib ← /exlib/<العضلة> ← /exlib/<العضلة>/<الأداة|*>. كل خطوة خانة بسجل المتصفح، فزر الرجوع بيرجع خطوة وحدة
    const sg = curRoute().split("/"), hm = sg[2] || "", he = sg[3] || "";
    if (hm === "programs") return exlProgPage(he);
    if (hm === "my") return exlMyPage();
    if ((hm === "women" || hm === "review" || hm === "covers") && !koOwn()) { location.replace("#/exlib"); return; } // (v853) هالصفحتين لصاحب المتجر حتى لو انتشر القسم
    if (hm === "women") return exlWomenPage();
    if (hm === "covers") return exlCoversPage();
    if (hm === "review") return exlReviewPage();
    if (hm === "studies" || hm === "nutri") { app.innerHTML = '<div class="loading">جاري التحميل…</div>'; return gymLoad().then(() => { if (window.KOGym && curRoute().indexOf("/exlib/" + hm) === 0) window.KOGym[hm](app, gymH()); }); }
    exl.m = hm && exl.L.some((x) => exlMIs(x, hm)) ? hm : "";
    exl.e = exl.m && he && (he === "*" || exl.L.some((x) => exlMIs(x, exl.m) && x.e === he)) ? he : "";
    exl.q = ""; exl.n = (exl.nm && exl.nm[curRoute()]) || exlPerN();
    const c = exl.cfg || {};
    app.innerHTML = `
      <div class="exl exl-t-${esc(c.theme || "site")} exl-sh-${esc(c.shape || "round")}">
      <div class="crumbs"><a href="#/account">حسابي</a></div>
      <h1 class="page-title">📚 مكتبة التمارين</h1>
      ${ownT() ? '<a class="btn btn-ghost sm exl-wlink" href="#/exlib/women">👩 صور النساء: اختار البديل</a> <a class="btn btn-ghost sm exl-wlink" href="#/exlib/review">🔎 راجع توزيع العضلات</a>' : ""}
      <input type="search" class="exl-q" placeholder="دوّر على تمرين بالعربي أو الإنكليزي" aria-label="بحث">
      <div class="exl-nav" data-exl-nav></div>
      <div data-exl-body></div>
      </div>`;
    exlBody();
    gymLoad().then(() => { if (!window.KOGym || curRoute().indexOf("/exlib") !== 0) return; const sl = app.querySelector("[data-kg-slot]"); if (sl && !sl.firstChild) sl.innerHTML = window.KOGym.map(EXL_M); window.KOGym.dragon(exl.m ? exlMG(exl.m) : "_", !!exl.m); });
    const qi = app.querySelector(".exl-q"); let qt;
    qi.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { const was = !!exl.q; exl.q = qi.value.trim(); exl.n = exlPerN(); if (exl.q && !was) ovOpen("exq", () => { exl.q = ""; qi.value = ""; exl.n = 24; exlBody(); }); else if (!exl.q && was) ovShut("exq"); exlBody(); }, 200); };
    app.onchange = null;
    app.onclick = (ev) => {
      if (ev.target.closest("[data-sel-on]")) { exl.selOn = !exl.selOn; if (!exl.selOn) exl.sel = new Set(); else exl.sel = exl.sel || new Set(); exlBody(); exlSelBar(); return; }
      if (ev.target.closest("[data-sel-all]")) { exlList().forEach((y) => exl.sel.add(y.i)); app.querySelectorAll(".exl-card").forEach((b) => b.classList.add("sel")); exlSelBar(); return; }
      if (exl.selOn) { const cd = ev.target.closest(".exl-card[data-exl-id]"); if (cd) { const id = cd.dataset.exlId; if (exl.sel.has(id)) exl.sel.delete(id); else exl.sel.add(id); cd.classList.toggle("sel", exl.sel.has(id)); exlSelBar(); return; } }
      const mk = ev.target.closest("[data-mk]"); if (mk) { location.hash = exlH(mk.dataset.mk); return; }
      const qn = ev.target.closest("[data-q-nm]"); if (qn) { exlOpen(qn.dataset.qNm); setTimeout(() => { const b = document.querySelector("[data-own-nm]"); if (b) b.click(); }, 80); return; }
      const qm = ev.target.closest("[data-q-mv]"); if (qm) { exlOpen(qm.dataset.qMv); setTimeout(() => { const b = document.querySelector("[data-own-mv]"); if (b) b.click(); }, 80); return; }
      const qd = ev.target.closest("[data-q-del]"); if (qd) {
        if (!qd.dataset.ok) { qd.dataset.ok = "1"; qd.textContent = "اكبس كمان مرة"; setTimeout(() => { if (qd.isConnected) { delete qd.dataset.ok; qd.textContent = "🗑 حذف"; } }, 4000); return; }
        qd.disabled = true; const id = qd.dataset.qDel;
        fetch("/api/exlib/ohide", { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify({ i: id }) }).then((r) => r.json().then((j) => { if (!r.ok) throw new Error(j.error || "ما انحذف");
          exl.L = exl.L.filter((y) => y.i !== id); if (exl.LA) exl.LA = exl.LA.filter((y) => y.i !== id); try { localStorage.removeItem(EXLC); } catch (e) {} exl.prog = null;
          const w = qd.closest(".exl-cw"); if (w) w.remove(); toast("✓ انحذف (بيرجع من لوحة التحكم ← المخفية)"); })).catch((e) => { qd.disabled = false; toast(esc(e.message)); });
        return;
      }
      const t = ev.target.closest("[data-exl-more] button,[data-exl-id]"); if (!t) return;
      if (t.hasAttribute("data-exl-id")) return exlOpen(t.dataset.exlId);
    };
    exlRest(ry);
  }
  // ---------- مراجعة توزيع العضلات (صاحب المتجر 24/11/2026): #/exlib/review ----------
  // التمارين يلي انتقلت لعضلة تانية، ويلي ما انعرف مكانها أكيد من اسمها (sq). كبسة عالتمرين بتفتحو
  function exlReviewPage() {
    document.title = "مراجعة توزيع العضلات | " + (C.name || "");
    const map0 = { "Upper Arms": "Triceps", Thighs: "Quadriceps" };
    const L = exl.L.filter((x) => x.sq || (x.m0 && String(x.m).indexOf(":") > 0 && exlMG(x.m) !== (map0[x.m0] || x.m0) && !(x.m0 === "Hips" && exlMG(x.m) === "Glutes") && x.m0 !== "Thighs"));
    const row = (x) => `<button type="button" class="exl-rv" data-exl-id="${esc(x.i)}"><b dir="auto">${esc(x.a || x.n)}</b><small dir="ltr">${esc(x.n)}</small><span>${esc(EXL_M[x.m0] || x.m0 || "")} ← <b>${esc(EXL_M[exlMG(x.m)] || "")}: ${esc(EXL_M[x.m] || x.m)}</b></span></button>`;
    const un = L.filter((x) => x.sq), mv = L.filter((x) => !x.sq);
    app.innerHTML = `<div class="exl"><div class="crumbs"><a href="#/exlib">المكتبة</a></div><h1 class="page-title">🔎 مراجعة توزيع العضلات</h1>
      <p class="exl-desc">كل تمرين انحط بالجزء يلي بيستهدفو أكتر شي حسب اسمو. هون التمارين يلي انتقلت لعضلة تانية، ويلي لازم تتأكد منها. إذا شي غلط، افتح التمرين وعدّل العضلة من لوحة التحكم.</p>
      ${un.length ? `<h2 class="exl-h">⚠️ لازم تتأكد منها (${un.length})</h2><div class="exl-rvs">${un.map(row).join("")}</div>` : ""}
      <h2 class="exl-h">انتقلت لعضلة تانية (${mv.length})</h2><div class="exl-rvs">${mv.map(row).join("")}</div></div>`;
    app.onclick = (ev) => { const t = ev.target.closest("[data-exl-id]"); if (t) exlOpen(t.dataset.exlId); };
  }
  // ---------- صور النساء (صاحب المتجر 23/11/2026): #/exlib/women، لحسابو بس ----------
  // كل تمرين صورتو لمرا وجنبو لحد 3 بدائل بصورة رجل؛ كبسة على بديل بتختارو. الاختيار بيتطبّق على حسابات الرجال بس (البرامج والتصفّح)،
  // وحساب الأنثى بيشوف الأصلي. «خبّيه عن الرجال» = بلا بديل. البحث بيلاقي أي تمرين تاني كبديل.
  async function exlWomenPage() {
    document.title = "صور النساء | " + (C.name || "");
    app.innerHTML = '<div class="loading">جاري التحميل…</div>';
    let D = null; try { const r = await fetch("/api/exlib/wsw", { headers: socAuth(), credentials: "same-origin", cache: "no-store" }); D = r.ok ? await r.json() : null; } catch (e) {}
    if (curRoute().indexOf("/exlib/women") !== 0) return;
    if (!D || !D.W) { app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح القائمة</b>جرّب كمان مرة<a href="#/exlib">رجوع للمكتبة</a></div>'; return; }
    const all = {}, LL = exl.L || []; (exl.LA || LL).forEach((x) => { all[x.i] = x; });
    const W = D.W, S = D.S || {}, AU = D.A || {}; // AU: التبديل التلقائي (نفس الحركة بالظبط)
    // «نفس الاسم»: البديل اسمو نفس اسم تمرين المرا بالظبط (بلا فرق الأحرف الكبيرة، والرقم أو «VERSION 2» بالآخر) ← بيطلعو أول شي، وفي زر يبدّلهن كلهن
    const key = (n) => String(n || "").toLowerCase().replace(/\(\s*version\s*\d+\s*\)/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+\d+$/, "");
    const same = {}; Object.keys(W).forEach((i) => { if (!all[i]) return; const k = key(all[i].n), m = (W[i] || []).find((a) => all[a] && key(all[a].n) === k); if (m) same[i] = m; });
    const ids = Object.keys(W).filter((i) => all[i]).sort((a, b) => (same[b] ? 1 : 0) - (same[a] ? 1 : 0));
    // البحث عن بديل: بكل التمارين (حتى يلي بالقائمة أو بعضلة مخبّاية)، إلا المخفية من لوحة التحكم
    const pool = Object.values(all).map((y) => ({ y, s: y.s || exlArq(y.n + " " + (y.a || "")) }));
    const st = { f: Object.keys(AU).length ? "auto" : "todo", n: 24, q: {}, ed: {}, mg: {}, mq: {} };
    const nm = (x) => (x ? x.a || x.n : "");
    // متحرّكة: الفيديو إذا موجود (بيشتغل لما يبين، لحد 5 مع بعض)، وإلا الصورة
    const img = (id, cls) => (all[id] ? exlMedia(all[id], cls, true) : `<img class="${cls}" src="/exlib/m/${esc(id)}.jpg" alt="" loading="lazy" decoding="async">`);
    const vids = () => { try { exlVids(app, "iow"); } catch (e) {} };
    // دمج: تمارين تانية بنفس الاسم بالظبط (صورة تانية لنفس التمرين، مثلاً فتح وسكّر)، بلا فيديو، ومو بقائمة النساء
    const byKey = {}; Object.values(all).forEach((z) => { (byKey[key(z.n)] = byKey[key(z.n)] || []).push(z); });
    const partners = (a) => { const y = all[a]; if (!y) return []; return (byKey[key(y.n)] || []).filter((z) => z.i !== a && !W[z.i] && !z.v && !z.mg && !z.mgp).map((z) => z.i); };
    const altBtn = (wid, a, on) => { const y = all[a]; if (!y) return ""; const pa = y.mg ? [] : partners(a);
      return `<div class="exw-ab"><button type="button" class="exw-alt${on ? " on" : ""}" data-wpick="${esc(wid)}" data-alt="${esc(a)}">${img(a, "")}<span dir="auto">${esc(nm(y))}</span>${same[wid] === a ? "<i>نفس الاسم</i>" : W[a] ? "<i>👩 كمان بالقائمة</i>" : ""}${y.mg ? "<i>🔗 مدموج</i>" : ""}${on ? "<b>✓ مختار</b>" : ""}</button>
        <div class="exw-mini"><button type="button" data-wedit="${esc(wid)}" data-id="${esc(a)}">✏️ الاسم</button>${y.mg ? `<button type="button" data-wunmerge="${esc(wid)}" data-id="${esc(a)}">فك الدمج</button>` : !y.v ? `<button type="button" data-wmerge="${esc(wid)}" data-id="${esc(a)}">🔗 دمج${pa.length ? ` (${pa.length})` : ""}</button>` : ""}<button type="button" data-wdel="${esc(wid)}" data-id="${esc(a)}">🗑 احذف</button></div></div>`; };
    const editBox = (wid) => { const id = st.ed[wid], y = all[id]; if (!y) return "";
      return `<div class="exw-ed" data-edbox="${esc(wid)}"><b>✏️ تعديل اسم ${id === wid ? "التمرين الأساسي" : "البديل"}</b>
        <label>بالعربي<input data-ed-a value="${esc(y.a || "")}" maxlength="90" dir="auto"></label><label>بالإنكليزي<input data-ed-n value="${esc(y.n)}" maxlength="120" dir="ltr"></label>
        <div class="exw-acts"><button type="button" class="btn btn-dark sm" data-edsave="${esc(wid)}">حفظ</button><button type="button" class="btn btn-ghost sm" data-edx="${esc(wid)}">إلغاء</button></div></div>`; };
    const mergeBox = (wid) => { const a = st.mg[wid]; if (!a) return ""; const mq = st.mq[wid] || "";
      // أول شي يلي إلهن نفس الاسم بالظبط، وبعدين نتيجة البحث (بكل التمارين يلي ما إلها فيديو)
      const pa = partners(a).concat(mq.length > 1 ? pool.filter((p) => p.y.i !== a && !p.y.v && !p.y.mg && !p.y.mgp && p.s.includes(exlArq(mq))).slice(0, 12).map((p) => p.y.i) : []).filter((z, k, arr) => arr.indexOf(z) === k);
      return `<div class="exw-ed"><b>🔗 ادمج «${esc(nm(all[a]))}» مع صورتو التانية</b><p class="exw-note">بتنحط الصورتين فوق بعض وبيصيرو صورة متحرّكة، والتمرين التاني بينشال من المكتبة.</p>
        <div class="exw-alts">${pa.map((z) => `<button type="button" class="exw-alt" data-wmg="${esc(wid)}" data-p="${esc(a)}" data-s="${esc(z)}"><span class="exl-anim"><img src="/exlib/m/${esc(a)}.jpg" alt=""><img src="/exlib/m/${esc(z)}.jpg" alt=""></span><span dir="auto">${esc(nm(all[z]))}</span><b>اكبس للدمج</b></button>`).join("")}</div>
        ${pa.length ? "" : '<p class="exw-note">ما في صورة تانية بنفس الاسم، دوّر عليها:</p>'}
        <div class="exw-acts"><input type="search" class="exw-q" data-mq="${esc(wid)}" value="${esc(mq)}" placeholder="دوّر على الصورة التانية…" aria-label="بحث"><button type="button" class="btn btn-ghost sm" data-mgx="${esc(wid)}">إلغاء</button></div></div>`; };
    const card = (wid) => {
      const x = all[wid], cur = S[wid] || "", alts = (W[wid] || []).filter((a) => all[a]);
      if (same[wid]) { alts.splice(alts.indexOf(same[wid]), 1); alts.unshift(same[wid]); }
      if (cur && cur !== "-" && alts.indexOf(cur) < 0) alts.unshift(cur);
      const q = st.q[wid] || "", res = q.length > 1 ? pool.filter((p) => p.y.i !== wid && p.s.includes(exlArq(q))).slice(0, 12).map((p) => p.y.i).filter((a) => alts.indexOf(a) < 0) : [];
      return `<div class="exw-card${cur ? " done" : ""}" data-wid="${esc(wid)}">
        <div class="exw-w">${img(wid, "")}<b dir="auto">${esc(nm(x))}</b>${x.a ? `<small dir="ltr">${esc(x.n)}</small>` : ""}<span class="exw-tag">👩 الصورة الحالية</span><button type="button" class="exw-lnk" data-wedit="${esc(wid)}" data-id="${esc(wid)}">✏️ عدّل الاسم</button><button type="button" class="exw-lnk" data-wdel="${esc(wid)}" data-id="${esc(wid)}">🗑 احذف هالتمرين</button></div>
        <div class="exw-r">
          <div class="exw-h">${cur === "-" ? "🚫 مخفي عن الرجال" : cur && AU[wid] === cur ? "🤖 تبدّل تلقائي (نفس الحركة بالظبط): صح أو غلط؟ «↩ تراجع» إذا غلط" : cur ? "✓ اخترت بديل" : alts.length ? "اختار البديل (صورة رجل):" : "ما في بديل مقترح، دوّر على واحد أو خبّيه"}</div>
          <div class="exw-alts">${alts.map((a) => altBtn(wid, a, a === cur)).join("")}${res.map((a) => altBtn(wid, a, false)).join("")}</div>
          ${st.ed[wid] ? editBox(wid) : ""}${st.mg[wid] ? mergeBox(wid) : ""}
          <div class="exw-acts"><input type="search" class="exw-q" data-wq="${esc(wid)}" value="${esc(q)}" placeholder="دوّر على بديل تاني…" aria-label="بحث عن بديل">
            <button type="button" class="btn btn-ghost sm" data-whide="${esc(wid)}"${cur === "-" ? " disabled" : ""}>🚫 خبّيه عن الرجال</button>
            ${cur ? `<button type="button" class="btn btn-ghost sm" data-wundo="${esc(wid)}">↩ تراجع</button>` : ""}</div>
        </div></div>`;
    };
    const list = () => ids.filter((i) => (st.f === "todo" ? !S[i] : st.f === "done" ? !!S[i] : st.f === "same" ? same[i] && !S[i] : st.f === "auto" ? AU[i] && S[i] === AU[i] : true));
    const paint = () => {
      const L = list(), done = ids.filter((i) => S[i]).length;
      app.querySelector("[data-wcnt]").textContent = `اخترت لـ ${done} من ${ids.length} تمرين`;
      const sl = ids.filter((i) => same[i] && !S[i]).length, sb = app.querySelector("[data-wsame]"); sb.hidden = !sl; sb.textContent = `⚡ بدّل كل يلي إلها نفس الاسم (${sl})`;
      app.querySelectorAll("[data-wf]").forEach((b) => b.classList.toggle("on", b.dataset.wf === st.f));
      app.querySelector("[data-wlist]").innerHTML = L.slice(0, st.n).map(card).join("") || '<div class="empty"><b>خلصت كلها 👏</b></div>';
      app.querySelector("[data-wmore]").hidden = L.length <= st.n;
      vids();
    };
    app.innerHTML = `<div class="exl exw"><div class="exl-nav"><a href="#/exlib">المكتبة</a><span class="exl-sep">‹</span><b>صور النساء</b></div>
      <h1 class="page-title">👩 تمارين صورتها لمرا</h1>
      <p class="exw-note">كبسة على البديل بتختارو. التبديل بيصير <b>لحسابات الرجال بس</b> (بالمكتبة والبرامج)، وحساب الأنثى بيضل يشوف التمرين الأصلي.</p>
      <div class="exl-pg-fl"><button type="button" class="chip exl-chip" data-wf="auto">🤖 بدّلها Claude</button><button type="button" class="chip exl-chip" data-wf="todo">لسا ما اخترت</button><button type="button" class="chip exl-chip" data-wf="done">اخترت</button><button type="button" class="chip exl-chip" data-wf="same">نفس الاسم</button><button type="button" class="chip exl-chip" data-wf="all">الكل</button></div>
      <p class="exw-note">«نفس الاسم» = في نفس التمرين بالظبط بصورة رجل، وطالعين أول شي. البدّل بياخد اسم البديل وصورتو والفيديو تبعو.</p>
      <button type="button" class="btn btn-dark exw-bulk" data-wsame hidden></button>
      <div class="exl-count" data-wcnt></div><div data-wlist></div>
      <div class="exl-more" data-wmore><button type="button" class="btn btn-dark" data-wnext>اعرض كمان</button></div></div>`;
    const save = async (wid, a, btn, many) => {
      if (btn) btn.disabled = true;
      try {
        const r = await fetch("/api/exlib/wsw", { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify(many ? { many } : { i: wid, a }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error || "ما انحفظ");
        Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, j.S || {});
        exl.prog = null; exl.L = null; exl.LA = null; try { localStorage.removeItem(EXLC); } catch (e) {} // المكتبة والبرامج بيتحدّثو بالفتحة الجاية
        if (many) { paint(); toast(`✓ تبدّل ${Object.keys(many).length} تمرين`); return; }
        const el = app.querySelector(`[data-wid="${wid}"]`); if (el) el.outerHTML = card(wid);
        vids(); if (st.f !== "all") setTimeout(paint, 900);
        app.querySelector("[data-wcnt]").textContent = `اخترت لـ ${ids.filter((i) => S[i]).length} من ${ids.length} تمرين`;
        toast(a === "-" ? "🚫 انخبّى عن الرجال" : a ? "✓ انحفظ البديل" : "↩ رجع متل ما كان");
      } catch (e) { toast(esc(e.message || "ما انحفظ")); if (btn) btn.disabled = false; }
    };
    app.onclick = (ev) => {
      const f = ev.target.closest("[data-wf]"); if (f) { st.f = f.dataset.wf; st.n = 24; paint(); return; }
      if (ev.target.closest("[data-wnext]")) { st.n += 24; paint(); return; }
      const sb = ev.target.closest("[data-wsame]"); if (sb) { const many = {}; ids.forEach((i) => { if (same[i] && !S[i]) many[i] = same[i]; }); if (!Object.keys(many).length) return; if (!sb.dataset.ok) { sb.dataset.ok = "1"; sb.textContent = `اكبس كمان مرة لتأكّد تبديل ${Object.keys(many).length} تمرين`; setTimeout(() => { delete sb.dataset.ok; paint(); }, 5000); return; } delete sb.dataset.ok; save("", "", sb, many); return; }
      const redraw = (wid) => { const el = app.querySelector(`[data-wid="${wid}"]`); if (el) { el.outerHTML = card(wid); vids(); } };
      const ed = ev.target.closest("[data-wedit]"); if (ed) { st.ed[ed.dataset.wedit] = ed.dataset.id; delete st.mg[ed.dataset.wedit]; return redraw(ed.dataset.wedit); }
      const ex = ev.target.closest("[data-edx]"); if (ex) { delete st.ed[ex.dataset.edx]; return redraw(ex.dataset.edx); }
      const es = ev.target.closest("[data-edsave]"); if (es) { const wid = es.dataset.edsave, id = st.ed[wid], box = es.closest("[data-edbox]"); es.disabled = true;
        (async () => { try { const r = await fetch("/api/exlib/oname", { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify({ i: id, a: box.querySelector("[data-ed-a]").value, n: box.querySelector("[data-ed-n]").value }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || "ما انحفظ");
          all[id].n = j.n; all[id].a = j.a; pool.forEach((p) => { if (p.y.i === id) p.s = exlArq(j.n + " " + (j.a || "")); }); delete st.ed[wid]; exl.L = null; exl.LA = null; exl.prog = null; try { localStorage.removeItem(EXLC); } catch (e) {} redraw(wid); toast("✓ انحفظ الاسم"); } catch (e) { toast(esc(e.message)); es.disabled = false; } })(); return; }
      const mg = ev.target.closest("[data-wmerge]"); if (mg) { st.mg[mg.dataset.wmerge] = mg.dataset.id; delete st.ed[mg.dataset.wmerge]; return redraw(mg.dataset.wmerge); }
      const mx = ev.target.closest("[data-mgx]"); if (mx) { delete st.mg[mx.dataset.mgx]; return redraw(mx.dataset.mgx); }
      const doMerge = async (wid, p2, s2, btn) => { if (btn) btn.disabled = true;
        try { const r = await fetch("/api/exlib/merge", { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify({ p: p2, s: s2 }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || "ما انحفظ");
          Object.values(all).forEach((z) => { delete z.mg; delete z.mgp; }); Object.entries(j.M || {}).forEach(([k, v]) => { if (all[k]) all[k].mg = v; if (all[v]) all[v].mgp = k; });
          delete st.mg[wid]; exl.L = null; exl.LA = null; exl.prog = null; try { localStorage.removeItem(EXLC); } catch (e) {} redraw(wid); toast(s2 ? "🔗 اندمجو، صارت متحرّكة" : "انفك الدمج"); } catch (e) { toast(esc(e.message)); if (btn) btn.disabled = false; } };
      const dl = ev.target.closest("[data-wdel]"); if (dl) { const wid = dl.dataset.wdel, id = dl.dataset.id;
        if (!dl.dataset.ok) { dl.dataset.ok = "1"; dl.textContent = "اكبس كمان مرة للحذف"; setTimeout(() => { if (dl.isConnected) { delete dl.dataset.ok; dl.textContent = "🗑 احذف"; } }, 4000); return; }
        dl.disabled = true;
        (async () => { try { const r = await fetch("/api/exlib/ohide", { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify({ i: id }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || "ما انحذف");
          delete all[id]; for (let k = pool.length - 1; k >= 0; k--) if (pool[k].y.i === id) pool.splice(k, 1); exl.L = null; exl.LA = null; exl.prog = null; try { localStorage.removeItem(EXLC); } catch (e) {}
          if (id === wid) { const k = ids.indexOf(wid); if (k >= 0) ids.splice(k, 1); const el = app.querySelector(`[data-wid="${wid}"]`); if (el) el.remove(); }
          else { if (S[wid] === id) await save(wid, ""); redraw(wid); }
          toast("🗑 انحذف (بيرجع من لوحة التحكم ← المخفية)"); } catch (e) { toast(esc(e.message)); dl.disabled = false; } })(); return; }
      const mm = ev.target.closest("[data-wmg]"); if (mm) return doMerge(mm.dataset.wmg, mm.dataset.p, mm.dataset.s, mm);
      const um = ev.target.closest("[data-wunmerge]"); if (um) return doMerge(um.dataset.wunmerge, um.dataset.id, "", um);
      const p = ev.target.closest("[data-wpick]"); if (p) return save(p.dataset.wpick, p.dataset.alt, p);
      const h = ev.target.closest("[data-whide]"); if (h) return save(h.dataset.whide, "-", h);
      const u = ev.target.closest("[data-wundo]"); if (u) return save(u.dataset.wundo, "", u);
    };
    let qt = 0;
    app.oninput = (ev) => { const mq = ev.target.closest("[data-mq]"); if (mq) { st.mq[mq.dataset.mq] = mq.value; clearTimeout(qt); qt = setTimeout(() => { const el = app.querySelector(`[data-wid="${mq.dataset.mq}"]`); if (!el) return; el.outerHTML = card(mq.dataset.mq); vids(); const nq = app.querySelector(`[data-mq="${mq.dataset.mq}"]`); if (nq) { nq.focus(); const v = nq.value.length; try { nq.setSelectionRange(v, v); } catch (e) {} } }, 300); return; }
      const q = ev.target.closest("[data-wq]"); if (!q) return; st.q[q.dataset.wq] = q.value; clearTimeout(qt); qt = setTimeout(() => { const el = app.querySelector(`[data-wid="${q.dataset.wq}"]`); if (!el) return; const pos = q.selectionStart; el.outerHTML = card(q.dataset.wq); vids(); const nq = app.querySelector(`[data-wq="${q.dataset.wq}"]`); if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} } }, 300); };
    app.onchange = null;
    paint();
  }
  // ---------- برامج التمرين (صاحب المتجر 21/11/2026): #/exlib/programs ← #/exlib/programs/<رقم> ----------
  // البيانات ({EX:[[عضلة،أداة،ملف،اسم]], P:[برامج]}) بـ KV exlib:prog، وأغلفة pcNNN.webp بمخزن ملفات المكتبة؛ لحساب المالك بس. تمارين البرنامج بتنربط بتمارين المكتبة (عضلة+أداة+اسم) وبتعرض فيديوهاتها.
  const EXL_LV = { 1: "مبتدئ", 2: "متوسط", 3: "متقدم" };
  // أقسام الرياضات بصفحة البرامج (صاحب المتجر 22/11/2026): بتنحسب من عنوان البرنامج ووصفو (إنكليزي وعربي)، والبرنامج ممكن يدخل بأكتر من قسم، والقسم الفاضي ما بيبين.
  // للتعديل: `re` كلمات البحث (النص مطبّع بـ exlArq: أحرف صغيرة وبلا همزات)، `no` كلمات بتستثني، و`t:1` = من العنوان بس (للكلمات العامة).
  // تصنيف البرامج (23/11/2026): كل برنامج بتصنيف واحد، انعمل يدوياً لـ 471 برنامج (EXL_PCAT: حرف لكل برنامج بالترتيب).
  // إذا تغيّر ملف البرامج (عدد مختلف) منرجع للتصنيف التلقائي بالكلمات، ويلي ما بينعرف بيروح لـ «غير مصنّف».
  const EXL_CATS = [
    { k: "bb", l: "كمال أجسام", re: /bodybuilding|hypertrophy|muscle (building|mass)|mass gain|bulking|\bppl\b|push[ \/-]?pull[ \/-]?legs|bro split|arnold|upper[ \/-]?lower|كمال اجسام|تضخيم|ضخامه/ },
    { k: "pb", l: "باوربلدنغ (قوة وضخامة)", re: /powerbuild|phul/ },
    { k: "pl", l: "باور ليفتنغ", re: /powerlifting|bench ?press|باورليفتنغ/ },
    { k: "st", l: "قوة ورفع أثقال", re: /starting strength|stronglift|5x5|barbell|رفع اثقال/ },
    { k: "cal", l: "كالستنكس ووزن الجسم", re: /calisthenic|calistenic|bodyweight|body weight|handstand|كالي?س[تث]نكس|وزن الجسم/ },
    { k: "home", l: "تمارين بالبيت", re: /\bhome\b|casa|dumbbells? only|resistance band|kettlebell|\btrx\b|بالبيت|بالمنزل/ },
    { k: "fl", l: "تنشيف وتخسيس", re: /fat loss|weight loss|fat burn|shred|cutting|\bhiit\b|تخسيس|حرق الدهون|تنشيف|تنحيف/ },
    { k: "fit", l: "لياقة عامة ومبتدئين", re: /full ?body|beginner|fundamental/ },
    { k: "core", l: "بطن وكور", re: /\babs\b|core|abdom|بطن/ },
    { k: "mob", l: "مرونة وإطالة", re: /mobility|stretch|pilates|yoga|مرونه|اطاله/ },
    { k: "rh", l: "إعادة تأهيل وإصابات", re: /\bpain\b|rehab|injur|herniat|sciatic|تاهيل|اصاب/ },
    { k: "cf", l: "كروس فت وهايروكس", re: /crossfit|hyrox|\bwod\b/ },
    { k: "ath", l: "أداء رياضي", re: /athlet|plyometric|military|agility|vertical jump/ },
    { k: "fb", l: "كرة القدم", re: /soccer|football|futbol|كره القدم|كره قدم/, no: /american football|nfl|gridiron/ },
    { k: "bk", l: "كرة السلة", re: /basketball|كره السله/ },
    { k: "vb", l: "كرة طائرة", re: /volleyball|كره (ال)?(طائره|طايره)/ },
    { k: "hb", l: "كرة اليد", re: /handball|كره اليد/ },
    { k: "rg", l: "رغبي", re: /rugby/ },
    { k: "tn", l: "تنس", re: /tennis/ },
    { k: "sw", l: "سباحة", re: /swim|سباحه/ },
    { k: "rn", l: "جري", re: /\brun|marathon|جري|ركض/ },
    { k: "bx", l: "ملاكمة", re: /boxing|ملاكمه/ },
    { k: "cb", l: "قتال ومصارعة", re: /\bmma\b|martial|muay thai|kickbox|wrestling|\bbjj\b|jiu[- ]?jitsu|judo|karate|taekwondo|combat/ },
    { k: "oth", l: "رياضات تانية", re: /climb/ },
    { k: "wm", l: "برامج للنساء", re: /female|wom[ae]n|girl|ladies|glute|booty|نساء/ },
    { k: "un", l: "غير مصنّف" },
  ];
  const EXL_PCAT = "hafaadgayhaaahyyaaaaaaaeahyabayfayyefaaiayahfeyfajahnaajfednfyfyggiyaaayahhygibagaaaaaaaafaahyyjfjgkagfyffaageamhuaahaohaefwvykekalafafacaahfacagybbyyyaaogeyagaaihakyayagaaynhfbyeacaayayjjfaaayyaayayanhglhayrflaayyyagoaaghhfteaapyfgyaagyagyeammeohfaaaaaaayynayfzaavffiayylaoayyayfyaeayaayaybaaayaaaaaaeygylgafaaaeadkyfeaaaafpfaakazgmadfyfaaajyhlyaggeayygweaaayaaayysaayyyfayyyayyayjhgybiaaihaaakuaymlfavbagaafeiajavycyhcmayyaaykeeoagaeaffzianzyhaqayaqaaayapyyfxyfduhiagah";
  function exlCatOf(p, i, N) {
    if (N === EXL_PCAT.length) { const c = EXL_CATS[EXL_PCAT.charCodeAt(i) - 97]; if (c) return c.k; }
    const tt = exlArq(p.t + " " + ((exl.progAr && exl.progAr[i]) || ""));
    const c = EXL_CATS.slice().sort((a, b) => (b.k === "wm") - (a.k === "wm")).find((s) => s.re && s.re.test(tt) && !(s.no && s.no.test(tt)));
    return c ? c.k : "un";
  }
  // ممنوع أي كلام فيه كفر بالعناوين والأوصاف (مثلاً «تمارين إلهية» ← «تمارين جبّارة»، «God Split» ← «Beast Split»)
  const exlNoKufr = (v) => String(v == null ? "" : v)
    .replace(/(^|[\s([«"'،.:\-])((?:و|ف)?(?:ب|ل|ك)?(?:ال)?)(إلهي[ةه]|الهي[ةه]|إلهة|آلهة|الهة|إلهي|الهي|إله|اله|لاهي|لاهوتي)(?=$|[\s)\]»"'،.:!؟?\-])/g, (m, a, b, w) => a + b + (w === "آلهة" || w === "الهة" ? "أبطال" : /[ةه]$/.test(w) || w === "إلهة" ? "جبّارة" : "جبّار"))
    .replace(/\b(god|goddess|deity)(ly|like)?\b/gi, (m) => (m[0] === m[0].toUpperCase() ? "Beast" : "beast"))
    .replace(/\bdivine\b/gi, (m) => (m[0] === "D" ? "Elite" : "elite"));
  const exlNm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  // (v858، رقم 35) البرامج وعناوينها وأوصافها بينزلو سوا (كانو ورا بعض: 4 ثواني على موبايل ضعيف). الأوصاف بتستنّاها صفحة البرنامج بس
  function exlProgGet() {
    if (exl.progP) return exl.progP;
    const g = (u) => fetch(u, { headers: socAuth(), credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null));
    exl.progD = g("/api/exlib/progar?d=1").catch(() => null);
    exl.progP = Promise.all([g("/api/exlib/prog"), g("/api/exlib/progar").catch(() => null), g("/api/exlib/pcov").catch(() => null)]);
    exl.progP.catch(() => { exl.progP = null; });
    return exl.progP;
  }
  async function exlProgLoad(desc) {
    if (!exl.prog) {
      const [D, A, V] = await exlProgGet();
      if (!D) { exl.progP = null; return null; }
      D.P.forEach((x) => { x.t = exlNoKufr(x.t); x.d = exlNoKufr(x.d); }); D.EX.forEach((e) => { e[2] = exlNoKufr(e[2]); e[3] = exlNoKufr(e[3]); });
      exl.progAr = A || {}; for (const k in exl.progAr) exl.progAr[k] = exlNoKufr(exl.progAr[k]);
      const LA = exl.LA || exl.L, byId = {}; exl.L.forEach((x) => { byId[x.i] = x; });
      // تمرين بصورة مرا ← البديل يلي اختارو صاحب المتجر، وإذا ما في بديل بلا صورة (لحسابات الرجال)، والاسم بيضل
      const sw = (x) => { if (x && x.mgp) x = LA.find((y) => y.i === x.mgp) || x; return x && x.sw ? byId[x.sw] || null : x; };
      const hit = window.KOExl.link(D.EX, LA);
      exl.pmap = hit.map(sw); exl.pnm = window.KOExl.names(D.EX, hit);
      exl.pmiss = D.P.map((p) => window.KOExl.miss(p, D.EX)); // البرامج الناقصة مخفية لحد ما تكمل (رقم 32)
      if (V && Array.isArray(V.W)) { const has = new Set(D.P.map((x) => x.c)); exl.pcov = { W: V.W.filter((c) => has.has(c)), DR: V.W.slice(V.W.length - (V.D || 0)), S: V.S || {} }; } else exl.pcov = null;
      exl.prog = D;
    }
    if (desc && !exl.progDar) { const d = (await exl.progD) || {}; for (const k in d) d[k] = exlNoKufr(d[k]); exl.progDar = d; }
    return exl.prog;
  }
  // غلاف البرنامج (26/12/2026، صاحب المتجر: «رجّع صور البرامج الأصلية، وشعار الـKO خليه»): الصورة الأصلية، أو 4 صور من تمارينو إذا ما إلو صورة، وتحتها دايماً شريط الـKO وعدد الأيام
  // صورة فيها بنت (pcov.W) ما بتطلع إلا إذا اختار «رجّعها»، وإذا ما وصلت اللائحة ما بيطلع ولا غلاف أصلي (أأمن)
  const exlPc = (c) => `/exlib/m/pc${String(c).padStart(3, "0")}.webp`;
  const exlCovSrc = (c) => { const V = exl.pcov, s = (V && V.S[c]) || {}; if (!c || !V) return ""; if (s.n && s.s === "g") return "/exlib/m/" + s.n; return V.W.includes(c) && s.s !== "o" ? "" : exlPc(c); };
  const exlMix = (p) => {
    const ids = [], pm = exl.pmap || [];
    for (const d of p.w || []) for (const r of d[1] || []) { const x = pm[r[0]]; if (x && x.i && !ids.includes(x.i)) ids.push(x.i); if (ids.length >= 4) break; }
    return ids.slice(0, ids.length >= 4 ? 4 : 1);
  };
  const exlDays = (n) => cntAr(n, "يوم واحد", "يومين", "أيام", "يوم");
  const exlCover = (p) => {
    const src = exlCovSrc(p.c), ids = src ? [] : exlMix(p);
    return `<span class="exl-pgmix${ids.length > 1 ? "" : " one"}">${(src ? `<img src="${esc(src)}" alt="" width="512" height="512" loading="lazy" decoding="async">` : ids.map((id) => `<img src="/exlib/m/${esc(id)}.jpg" alt="" loading="lazy" decoding="async">`).join("")) || `<span class="exl-pgno">${exlI("m", "Full Body")}</span>`}<i><img src="/assets/brand/ko-mono.webp" alt="KO SPORT" width="46" height="20" loading="lazy" decoding="async">${p.dy ? `<b>${exlDays(p.dy)}</b>` : ""}</i></span>`;
  };
  // التكرار والمجموعات: «12/12/12» ← «12 تكرار × 3 مجموعات»؛ إذا مختلفين: «3 مجموعات: 12، 10، 8 تكرار»؛ الوقت (1:00) ← دقيقة
  const exlSecAr = (t) => { t = Math.round(t); if (t < 60) return t + " ثانية"; const m = Math.floor(t / 60), r = t % 60, mm = m === 1 ? "دقيقة" : m === 2 ? "دقيقتين" : m <= 10 ? m + " دقايق" : m + " دقيقة"; return r ? mm + " و" + r + " ثانية" : mm; };
  const exlSetN = (n) => (n === 1 ? "مجموعة وحدة" : n === 2 ? "مجموعتين" : n <= 10 ? n + " مجموعات" : n + " مجموعة");
  function exlSetTxt(sn, reps, rest, tm) {
    sn = +sn || 1;
    const P = String(reps || "").split(/[\/,،]+/).map((v) => v.trim()).filter((v) => v && !/^0+(:0+)?$/.test(v));
    const isT = P.length && P.every((v) => /^\d+:\d{1,2}$/.test(v)), sec = (v) => { const [a, b] = v.split(":").map(Number); return a * 60 + b; };
    const rp = (v) => (/^\d+$/.test(v) ? cntAr(+v, "تكرار واحد", "تكرارين", "تكرارات", "تكرار") : v + " تكرار"), val = (v) => (isT ? exlSecAr(sec(v)) : rp(v));
    let main;
    if (!P.length) main = (sn > 1 ? exlSetN(sn) + (tm ? "، " : "") : tm ? "" : exlSetN(sn)) + (tm ? "الوقت حسب قدرتك" : ""); // كارديو وإطالة وبلانك بلا وقت بالبرنامج
    else if (P.every((v) => v === P[0])) {
      const n = sn;
      main = n === 1 ? esc(val(P[0])) : isT ? esc(val(P[0]) + " × " + exlSetN(n)) : esc(rp(P[0]) + " × " + exlSetN(n));
    } else main = esc(exlSetN(P.length) + ": " + (isT ? P.map((v) => exlSecAr(sec(v))).join("، ") : P.join("، ") + " تكرار"));
    // التكرار والمجموعات بنفس السطر دايماً، والراحة بسطر تحتهن
    const rs = +rest > 0 ? `<span class="exl-nw exl-rs">راحة ${esc(exlSecAr(+rest))}</span>` : "";
    return (main.indexOf(":") < 0 ? `<span class="exl-nw">${main}</span>` : main) + rs;
  }
  const exlPT = (i, p) => (exl.progAr && exl.progAr[i]) || p.t;
  const exlMeta = (p) => [p.dy ? exlDays(p.dy) + " بالأسبوع" : "", p.wk ? cntAr(p.wk, "أسبوع واحد", "أسبوعين", "أسابيع", "أسبوع") : "", EXL_LV[p.lv] || ""].filter(Boolean).join(" · ");
  // «صور البنات بالبرامج» (#/exlib/covers، لصاحب المتجر بس): كل صورة وجنبها شو طالع هلق، و3 خيارات. الاختيارات كلها بتنبعت سوا، وطلب واحد كل مرة
  const EXC_O = [["o", "رجّعها متل ما هي"], ["k", "خلي غلاف KO"], ["g", "بدّلها بـ Gemini"]];
  async function exlCoversPage() {
    document.title = "صور البنات بالبرامج | " + (C.name || ""); app.innerHTML = '<div class="loading">جاري التحميل…</div>';
    let D = null; try { D = await exlProgLoad(false); } catch (e) {}
    if (curRoute().indexOf("/exlib/covers") !== 0) return;
    const V = exl.pcov; if (!D || !V) { app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح القائمة</b>جرّب كمان مرة<a href="#/exlib/programs">رجوع للبرامج</a></div>'; exl.prog = null; exl.progP = null; return; }
    const at = {}; D.P.forEach((p, i) => { if (p.c) at[p.c] = i; });
    const W = V.W, nD = V.DR, S = V.S, st = { f: W.some((c) => !(S[c] || {}).s) ? "todo" : "all", keep: {} };
    const card = (c) => { const i = at[c], p = D.P[i], s = S[c] || {};
      return `<article class="exc${s.s ? " exc-on" : ""}" data-c="${c}"><div class="exc-2"><button type="button" class="exc-im" data-cz="${c}" aria-label="كبّر الصورة"><img src="${exlPc(c)}" alt="" width="512" height="512" loading="lazy" decoding="async"><i>الأصلية</i></button><span class="exc-im"><span class="exl-pg-cv">${exlCover(p)}</span><i>هيك طالعة هلق</i></span></div>
        <b class="exc-t" dir="auto">${c}. ${esc(exlPT(i, p))}</b>${exl.pmiss[i] ? '<small class="exc-s">البرنامج ناقص، ومخفي هلق</small>' : ""}
        <div class="exc-o">${EXC_O.map(([k, t]) => `<button type="button" data-co="${k}" class="${s.s === k ? "on" : ""}" aria-pressed="${s.s === k}">${s.s === k ? "✓ " : ""}${t}</button>`).join("")}</div>
        ${s.s === "g" ? `<label class="exc-g">السكربت لهالصورة<textarea rows="3" maxlength="1500" data-ct placeholder="اكتبو هون، أو ابعتو بالمحادثة مع رقم الصورة">${esc(s.t || "")}</textarea></label>` : ""}</article>`; };
    const paint = () => {
      const left = W.filter((c) => !(S[c] || {}).s).length, g = W.filter((c) => (S[c] || {}).s === "g").length, L = W.filter((c) => st.f === "all" || (st.f === "g" ? (S[c] || {}).s === "g" : !(S[c] || {}).s || st.keep[c]));
      app.querySelector("[data-ccnt]").textContent = left ? `اخترت لـ ${W.length - left} من ${W.length}` : `اخترت لكل الـ${W.length} ✓`;
      app.querySelectorAll("[data-cf]").forEach((b) => b.classList.toggle("on", b.dataset.cf === st.f));
      const all = app.querySelector("[data-call]"); all.hidden = g < 2; app.querySelector("[data-crest]").hidden = !left;
      const real = L.filter((c) => !nD.includes(c)), dr = L.filter((c) => nD.includes(c));
      app.querySelector("[data-clist]").innerHTML = (real.length ? `<div class="exc-grid">${real.map(card).join("")}</div>` : "") + (dr.length ? `<h2 class="exl-h">رسم أو ظل أو مجسّم</h2><div class="exc-grid">${dr.map(card).join("")}</div>` : "") || '<div class="empty"><b>خلصت كلها 👏</b></div>';
    };
    const cnt = () => { const left = W.filter((c) => !(S[c] || {}).s).length, g = W.filter((c) => (S[c] || {}).s === "g").length; app.querySelector("[data-ccnt]").textContent = left ? `اخترت لـ ${W.length - left} من ${W.length}` : `اخترت لكل الـ${W.length} ✓`; app.querySelector("[data-call]").hidden = g < 2; app.querySelector("[data-crest]").hidden = !left; };
    let busy = false, again = false; const say = (t, bad) => { const e = app.querySelector("[data-csv]"); if (e) { e.textContent = t; e.classList.toggle("bad", !!bad); } };
    const dirty = new Set(), mark = (c) => { S[c].a = (S[c].a || 0) + 1; dirty.add(c); }; // a = رقم التعديل: إذا الصفحة مفتوحة على جهازين، الأجدد بيربح لكل صورة لحالها
    const save = async () => { if (busy) { again = true; return; } busy = true; say("عم يحفظ…"); let c = [];
      try { do { again = false; c = [...dirty]; dirty.clear(); const j = await socPost("/api/exlib/pcov", { S, c }), R = (j && j.S) || {}; let nw = 0; for (const k in R) if (!dirty.has(+k) && (R[k].a || 0) > ((S[k] || {}).a || 0)) { S[k] = R[k]; if (!c.includes(+k)) nw = 1; } if (nw && !(document.activeElement && document.activeElement.matches("textarea"))) paint(); } while (again); say("انحفظ ✓"); }
      catch (e) { c.forEach((k) => dirty.add(k)); say("ما انحفظ. تأكد من النت واكبس مرة تانية", 1); toast(esc(e.message || "ما انحفظ")); } busy = false; };
    app.innerHTML = `<div class="exl exw exc-pg"><div class="exl-nav"><a href="#/exlib">المكتبة</a><span class="exl-sep">‹</span><a href="#/exlib/programs">البرامج</a><span class="exl-sep">‹</span><b>صور البنات</b></div>
      <h1 class="page-title">👩 صور فيها بنات</h1><p class="exw-note">اختار لكل صورة. لحد ما تختار، بيضل مكانها غلاف KO. شعار الـKO بيضل تحت كل الصور.</p>
      <div class="exl-pg-fl"><button type="button" class="chip exl-chip" data-cf="todo">لسا ما اخترت</button><button type="button" class="chip exl-chip" data-cf="g">بدها Gemini</button><button type="button" class="chip exl-chip" data-cf="all">الكل</button></div>
      <div class="exc-top"><span class="exl-count" data-ccnt></span><span class="exc-sv" data-csv role="status"></span></div>
      <label class="exc-g exc-all" data-call hidden>نفس السكربت لكل يلي بدها Gemini<textarea rows="3" maxlength="1500" data-cat placeholder="اكتبو مرة وحدة هون"></textarea><button type="button" class="btn btn-dark sm" data-cago>حطّو لكلهن</button></label>
      <div data-clist></div><button type="button" class="btn btn-ghost" data-crest hidden>كل يلي ما اخترتلهن: خلي غلاف KO</button></div>`;
    paint();
    app.onclick = (ev) => { const f = ev.target.closest("[data-cf]"); if (f) { st.f = f.dataset.cf; st.keep = {}; paint(); return; }
      const z = ev.target.closest("[data-cz]"); if (z) { openViewer([exlPc(z.dataset.cz)], 0, exlPT(at[z.dataset.cz], D.P[at[z.dataset.cz]])); return; }
      const o = ev.target.closest("[data-co]"); if (o) { const el = o.closest("[data-c]"), c = +el.dataset.c, x = S[c] || (S[c] = {}); if (x.s === o.dataset.co) { if (dirty.size) save(); return; } x.s = o.dataset.co; mark(c); st.keep[c] = 1; el.outerHTML = card(c); cnt(); save(); if (x.s === "g") { const t = app.querySelector(`[data-c="${c}"] textarea`); if (t) t.focus({ preventScroll: true }); } return; }
      if (ev.target.closest("[data-cago]")) { const t = app.querySelector("[data-cat]").value.trim(); if (!t) { toast("اكتب السكربت أول"); return; } W.forEach((c) => { if ((S[c] || {}).s === "g") { S[c].t = t; mark(c); } }); paint(); save(); toast("انحط لكلهن ✓"); return; }
      const r = ev.target.closest("[data-crest]"); if (r) { if (!r.dataset.ok) { r.dataset.ok = 1; r.textContent = "أكيد؟ اكبس كمان مرة"; setTimeout(() => { if (r.isConnected) { delete r.dataset.ok; r.textContent = "كل يلي ما اخترتلهن: خلي غلاف KO"; } }, 4000); return; } delete r.dataset.ok; W.forEach((c) => { if (!(S[c] || {}).s) { S[c] = { ...S[c], s: "k" }; mark(c); } }); st.f = "all"; paint(); save(); } };
    let tm; app.oninput = (ev) => { const t = ev.target.closest("[data-ct]"); if (!t) return; const c = +t.closest("[data-c]").dataset.c; S[c].t = t.value; mark(c); say(""); clearTimeout(tm); tm = setTimeout(save, 900); };
    app.onchange = (ev) => { if (ev.target.closest("[data-ct]") && dirty.size) { clearTimeout(tm); save(); } }; // طلع من المربّع: بينحفظ فوراً
  }
  async function exlProgPage(idx) {
    const ry = exlRY();
    const c = exl.cfg || {};
    app.innerHTML = '<div class="loading">جاري تحميل البرامج…</div>';
    let D = null; try { D = await exlProgLoad(idx !== ""); if (idx !== "") await exlRatio(); } catch (e) { D = null; }
    if (curRoute().indexOf("/exlib/programs") !== 0) return;
    if (!D) { app.innerHTML = '<div class="empty"><b>ما في برامج لسا</b>ارفع ملف البرامج من لوحة التحكم ← التمارين<a href="#/exlib">رجوع للمكتبة</a></div>'; return; }
    document.title = "برامج التمرين | " + (C.name || "");
    exl.pf = exl.pf || { q: "", lv: 0, dy: 0, sp: "", n: exlPerN() };
    const n = idx === "" ? -1 : +idx, p = n >= 0 ? D.P[n] : null;
    const wrap = (inner) => `<div class="exl exl-t-${esc(c.theme || "site")} exl-sh-${esc(c.shape || "round")}"><div class="crumbs"><a href="#/account">حسابي</a></div>${inner}</div>`;
    const miss = p ? exl.pmiss[n] : 0;
    if (p && miss && !ownT()) { location.replace("#/exlib/programs"); return; } // ناقص = مخفي
    if (p) {
      let tot = 0, hit = 0; const dn = window.KOExl.days(p.w, D.EX);
      const ws = p.w.map((w, k) => `<h2 class="exl-h">${esc(dn[k])}</h2><div class="exl-pg-ex">${w[1].map((x) => {
        const e = D.EX[x[0]], it = exl.pmap[x[0]]; tot++; if (it) hit++;
        const nm = it ? (it.a || it.n) : exl.pnm[x[0]] || e[3], en = it && it.a ? it.n : "";
        const det = exlSetTxt(x[1], x[2], x[3], window.KOExl.timed(e));
        const pic = it ? `<span class="exl-pic exl-pg-pic">${exlMedia(it, "", c.autoplay !== false)}</span>` : `<span class="exl-pic exl-pg-pic exl-pg-no">${exlI("m", String(e[0] || "Full Body").split(":")[0])}</span>`;
        return `<button type="button" class="exl-card exl-pg-row"${it ? ` data-exl-id="${it.i}"` : " disabled"}>${pic}<span class="exl-tx"><b dir="auto">${esc(nm)}</b>${en && c.showEn !== false ? `<small class="exl-en" dir="ltr">${esc(en)}</small>` : ""}<small class="exl-pg-set">${det}</small></span></button>`;
      }).join("")}</div>`).join("");
      app.innerHTML = wrap(`<div class="exl-nav"><a href="#/exlib">المكتبة</a><span class="exl-sep">‹</span><a href="#/exlib/programs">البرامج</a></div>
        <h1 class="page-title exl-pg-t" dir="auto">${esc(exlPT(n, p))}</h1>${exl.progAr[n] && c.showEn !== false ? `<p class="exl-en" dir="ltr">${esc(p.t)}</p>` : ""}
        <div class="exl-pg-hd"><span class="exl-pg-cv">${exlCover(p)}</span><div><p class="exl-pg-m">${esc(exlMeta(p))}</p><p class="exl-pg-m">${exlCnt(tot)}</p>${ownT() && hit < tot ? `<p class="exl-pg-m">${hit} من ${tot} إلهن صورة من المكتبة</p>` : ""}${miss ? `<p class="exl-pg-m exl-pg-bad">ناقص: ${exlCnt(miss)} بلا عدد تكرار. مخفي عن الزباين لحد ما يكمل</p>` : ""}</div></div>
        ${p.d ? `<div class="exl-pg-d"><b>وصف البرنامج</b>${exl.progDar && exl.progDar[n] ? `<p dir="auto">${esc(exl.progDar[n])}</p>${ownT() ? `<details><summary>النص الأصلي (إنكليزي)</summary><p dir="ltr">${esc(p.d)}</p></details>` : ""}` : `<p dir="ltr">${esc(p.d)}</p>`}</div>` : ""}${ws}`);
      app.onchange = null;
      app.onclick = (ev) => { const t = ev.target.closest("[data-exl-id]"); if (t) exlOpen(t.dataset.exlId); };
      exlVids(app, "io3"); exlRest(ry);
      return;
    }
    const f = exl.pf, L0 = D.P, bad = f.bad && ownT(), okP = (i) => (bad ? exl.pmiss[i] > 0 : !exl.pmiss[i]), nBad = exl.pmiss.filter(Boolean).length; // bad: صاحب المتجر بيشوف الناقصة
    // تصنيف البرامج حسب الرياضة مرة وحدة (بعد ما توصل الترجمة العربية)
    if (!exl.psp || exl.psp.length !== L0.length) exl.psp = L0.map((x, i) => [exlCatOf(x, i, L0.length)]);
    const spc = {}; exl.psp.forEach((a, i) => okP(i) && a.forEach((k) => { spc[k] = (spc[k] || 0) + 1; }));
    const sps = EXL_CATS.filter((s) => spc[s.k]);
    if (f.sp && !spc[f.sp]) f.sp = "";
    const pgCard = ([x, i]) => `<a class="exl-pg-card" href="#/exlib/programs/${i}"><span class="exl-pg-cv">${exlCover(x)}</span><b dir="auto">${esc(exlPT(i, x))}</b><small>${esc(exlMeta(x))}</small></a>`;
    const chip = (k, v, label, cur) => `<button type="button" class="chip exl-chip${String(cur) === String(v) ? " on" : ""}" data-pf="${k}" data-v="${v}">${label}</button>`;
    const CV = ownT() && exl.pcov && exl.pcov.W.length ? exl.pcov : null, nCov = CV ? CV.W.filter((c) => !(CV.S[c] || {}).s).length : 0; // صور البنات: كم وحدة لسا ناطرة اختيارو
    // الصفحة بتنرسم مرة وحدة، والبحث والفلاتر بيحدّثو القائمة بس (إعادة رسم المربع كانت تسكّر الكيبورد مع كل حرف)
    app.innerHTML = wrap(`<div class="exl-nav"><a href="#/exlib">المكتبة</a><span class="exl-sep">‹</span><b>البرامج</b></div>
      <h1 class="page-title">📋 برامج التمرين</h1>
      <input type="search" class="exl-q" data-pq placeholder="دوّر على برنامج" value="${esc(f.q)}" aria-label="بحث" enterkeyhint="search" autocomplete="off">
      ${sps.length ? `<div class="exl-pg-fl exl-sp"><span class="exl-pgl">التصنيف</span>${chip("sp", "", "الكل", f.sp)}${sps.map((s) => chip("sp", s.k, `${s.l}<span class="exl-spn">${spc[s.k]}</span>`, f.sp)).join("")}</div>` : ""}
      <div class="exl-pg-fl"><span class="exl-pgl">المستوى</span>${chip("lv", 0, "الكل", f.lv)}${[1, 2, 3].map((v) => chip("lv", v, EXL_LV[v], f.lv)).join("")}</div>
      <div class="exl-pg-fl"><span class="exl-pgl">الأيام</span>${chip("dy", 0, "الكل", f.dy)}${[2, 3, 4, 5, 6, 7].map((v) => chip("dy", v, v === 7 ? "7+" : v, f.dy)).join("")}</div>
      ${nCov ? `<a class="exl-prog-bn exc-bn" href="#/exlib/covers"><span>👩</span><b>صور فيها بنات</b><small>إلك بس: ${cntAr(nCov, "صورة وحدة", "صورتين", "صور", "صورة")} ناطرة اختيارك، وهلق طالع بدالها غلاف KO</small></a>` : ""}
      ${ownT() && (nBad || CV) ? `<div class="exl-pg-fl"><span class="exl-pgl">إلك بس</span>${nBad ? chip("bad", 0, `كاملة<span class="exl-spn">${L0.length - nBad}</span>`, f.bad || 0) + chip("bad", 1, `ناقصة ومخفية<span class="exl-spn">${nBad}</span>`, f.bad || 0) : ""}${CV && !nCov ? `<a class="chip exl-chip" href="#/exlib/covers">صور البنات<span class="exl-spn">${CV.W.length}</span></a>` : ""}</div>` : ""}
      <div class="exl-count" data-pcnt></div>
      <div class="exl-pg-grid"></div>
      <div class="exl-more" data-pmore></div>`);
    // شكل البطاقات من لوحة التحكم + النزول لتحت بيفتح باقي البرامج لحالو
    const pg = app.querySelector(".exl-pg-grid"), cnt = app.querySelector("[data-pcnt]"), more = app.querySelector("[data-pmore]"), qi = app.querySelector("[data-pq]");
    exlLook(pg, c); const pc = exlN(c.pCols, 0, 6, 0); if (pc) pg.style.gridTemplateColumns = `repeat(${pc},minmax(0,1fr))`;
    const paint = () => {
      const q = exlArq(f.q);
      const L = L0.map((x, i) => [x, i]).filter(([x, i]) => okP(i) && (!f.sp || exl.psp[i].indexOf(f.sp) >= 0) && (!f.lv || x.lv === f.lv) && (!f.dy || (f.dy === 7 ? x.dy >= 7 : x.dy === f.dy)) && (!q || exlArq(x.t + " " + ((exl.progAr && exl.progAr[i]) || "")).includes(q)));
      const ph = (x) => (exlCovSrc(x.c) ? 1 : 0); L.sort((a, b) => ph(b[0]) - ph(a[0]) || (b[0].dl || 0) - (a[0].dl || 0)); // يلي طالعة صورتو الأصلية أول (طلب صاحب المتجر 22/11/2026، v374). النجوم وعدد التحميلات من تطبيق تاني: ما بيطلعو لحدا، بس الترتيب بيستفيد منهن
      cnt.textContent = cntAr(L.length, "برنامج واحد", "برنامجين", "برامج", "برنامج");
      if (exl.pio) { exl.pio.disconnect(); exl.pio = null; }
      pg.innerHTML = L.slice(0, f.n).map(pgCard).join("") || '<div class="empty"><b>ما في برامج هيك</b>جرّب كلمة تانية أو شيل الفلتر</div>';
      more.innerHTML = L.length > f.n ? '<div class="exl-sent" data-psent>…</div>' : "";
      const ps = more.querySelector("[data-psent]"); if (!ps) return;
      if (!("IntersectionObserver" in window)) { pg.insertAdjacentHTML("beforeend", L.slice(f.n).map(pgCard).join("")); ps.remove(); return; }
      exl.pio = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        const from = f.n; f.n += exlPerN();
        pg.insertAdjacentHTML("beforeend", L.slice(from, f.n).map(pgCard).join(""));
        if (f.n >= L.length) { ps.remove(); exl.pio.disconnect(); } else { exl.pio.unobserve(ps); exl.pio.observe(ps); }
      }, { rootMargin: "700px" });
      exl.pio.observe(ps);
    };
    paint();
    let qt;
    qi.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { f.q = qi.value.trim(); f.n = exlPerN(); paint(); }, 250); };
    app.onchange = null;
    app.onclick = (ev) => {
      const b = ev.target.closest("[data-pf]"); if (!b) return;
      const k = b.dataset.pf; f[k] = k === "sp" ? b.dataset.v : +b.dataset.v; f.n = exlPerN();
      if (k === "bad") { f.sp = ""; exlProgPage(""); return; }
      app.querySelectorAll(`[data-pf="${k}"]`).forEach((x) => x.classList.toggle("on", x.dataset.v === String(f[k])));
      paint();
    };
    exlRest(ry);
  }
  const exlTile = (href, ic, label, n, c) => `<a class="exl-tile" href="${href}"><span class="exl-ti">${ic}</span><b>${esc(label)}</b>${c.showCount !== false && n != null ? `<small>${exlCnt(n)}</small>` : ""}</a>`;
  const exlH = (...p) => "#/exlib" + p.map((x) => "/" + encodeURIComponent(x)).join("");
  function exlBody() {
    const body = app.querySelector("[data-exl-body]"), nav = app.querySelector("[data-exl-nav]"); if (!body) return;
    const c = exl.cfg || {};
    const skip = (Array.isArray(c.skipE) ? c.skipE : ["Stretching"]).indexOf(exl.m) >= 0; // عضلة بتفتح على التمارين مباشرة بلا اختيار أداة
    if (skip && exl.m && !exl.e) exl.e = "*";
    const step = exl.q ? 3 : !exl.m ? 1 : !exl.e ? 2 : 3;
    if (exl.io) exl.io.disconnect();
    const tr = [];
    if (exl.m) { tr.push(`<a href="${exlH()}">العضلات</a>`); if (exl.m !== exlMG(exl.m)) tr.push(`<a href="${exlH(exlMG(exl.m))}">${esc(EXL_M[exlMG(exl.m)])}</a>`); tr.push(step === 2 || skip ? `<b>${esc(EXL_M[exl.m] || exl.m)}</b>` : `<a href="${exlH(exl.m)}">${esc(EXL_M[exl.m] || exl.m)}</a>`); }
    if (exl.e && !exl.q && !skip) tr.push(`<b>${exl.e === "*" ? "كل الأدوات" : esc(EXL_E[exl.e] || exl.e)}</b>`);
    nav.innerHTML = tr.join('<span class="exl-sep">‹</span>');
    if (step === 1) {
      const cm = {}; exl.L.forEach((x) => { const g = exlMG(x.m); cm[g] = (cm[g] || 0) + 1; });
      const ks = EXL_MORD.filter((k) => cm[k]).concat(Object.keys(cm).filter((k) => EXL_MORD.indexOf(k) < 0));
      body.innerHTML = `<a class="exl-prog-bn" href="#/build"><span>🏋️</span><b>اعمل برنامجك</b><small>جاوب عالأسئلة وبيطلعلك برنامج تمرين وتغذية على قدّك بصور وفيديوهات التمارين</small></a><a class="exl-prog-bn" href="#/exlib/programs"><span>📋</span><b>برامج التمرين</b><small>برامج جاهزة بأيامها وتمارينها، والتمارين مربوطة بالفيديوهات</small></a><div class="exl-duo"><a class="exl-prog-bn" href="#/exlib/nutri"><span>🍽️</span><b>التغذية</b><small>سعراتك وبروتينك وأكلك ووزنك، بالأكل السوري</small></a><a class="exl-prog-bn" href="#/exlib/studies"><span>📰</span><b>آخر الدراسات</b><small>أحدث الأبحاث بالرياضة والتغذية، ملخّصة بالعربي</small></a></div><h2 class="exl-h">كبّس على العضلة بالمجسّم</h2><div data-kg-slot></div><h2 class="exl-h">أو اختار من القائمة</h2><div class="exl-tiles" style="grid-template-columns:repeat(${exlN(c.mCols, 1, 6, 3)},1fr)">${ks.map((k) => exlTile(exlH(k), exlI("m", k), EXL_M[k] || k, cm[k], c)).join("")}</div>`;
    } else if (step === 2 && EXL_SUBS[exl.m]) {
      // العضلة: الشرح، وبعدين اختار الجزء، وبعدها الأداة
      const cp = {}; exl.L.forEach((x) => { cp[x.m] = (cp[x.m] || 0) + 1; }); const tot = exl.L.filter((x) => exlMIs(x, exl.m)).length, ic = exlI("m", exl.m === "Glutes" ? "Hips" : exl.m);
      body.innerHTML = `${exlDesc(exl.m)}<h2 class="exl-h">اختار الجزء</h2><div class="exl-tiles" style="grid-template-columns:repeat(${exlN(c.eCols, 1, 6, 3)},1fr)">${EXL_SUBS[exl.m].filter((k) => cp[k]).map((k) => exlTile(exlH(k), ic, EXL_M[k], cp[k], c)).join("")}${exlTile(exlH(exl.m, "*"), ic, "كل تمارين " + (EXL_M[exl.m] || exl.m), tot, c)}</div>`;
    } else if (step === 2) {
      const sub = exl.L.filter((x) => x.m === exl.m), ce = {}; sub.forEach((x) => { ce[x.e] = (ce[x.e] || 0) + 1; });
      const ks = Object.keys(ce).sort((a, b) => ce[b] - ce[a]);
      body.innerHTML = `${exlDesc(exl.m)}<h2 class="exl-h">اختار الأداة</h2><div class="exl-tiles" style="grid-template-columns:repeat(${exlN(c.eCols, 1, 6, 3)},1fr)">${exlTile(exlH(exl.m, "*"), exlI("m", exlMG(exl.m)), "كل الأدوات", sub.length, c)}${ks.map((k) => exlTile(exlH(exl.m, k), exlI("e", k), EXL_E[k] || k, ce[k], c)).join("")}</div>`;
    } else {
      body.innerHTML = '<div class="exl-count" data-exl-count></div><div class="exl-grid" data-exl-grid></div><div class="exl-more" data-exl-more></div>';
      exlDraw();
    }
  }
  function exlList() {
    const q = exlArq(exl.q).split(/\s+/).filter(Boolean);
    const r = exl.L.filter((x) => (!exl.m || exlMIs(x, exl.m)) && (!exl.e || exl.e === "*" || x.e === exl.e) && q.every((w) => x.s.includes(w)));
    // الفيديوهات (متحركة) فوق، والتمارين بصورة ثابتة بس بالآخر (طلب صاحب المتجر 21/11/2026). الترتيب جوّا كل مجموعة بيضل متل ما هو.
    return r.filter((x) => x.v).concat(r.filter((x) => !x.v));
  }
  // الفيديو متل صورة متحركة: بيشتغل لحالو، بيعيد، بلا صوت، بالسرعة من اللوحة (افتراضي 1.5)، وبيوقف لما يطلع من الشاشة
  function exlVids(root, slot) {
    const sp = Math.min(3, Math.max(0.5, +(exl.cfg && exl.cfg.speed) || 1.5));
    if (exl[slot || "io"]) exl[slot || "io"].disconnect();
    const vs = root.querySelectorAll("video[data-src]"); if (!vs.length) return;
    const rate = (v) => { v.defaultPlaybackRate = v.playbackRate = sp; };
    // سلاسة: الفيديو بيتحمّل مسبقاً قبل ما يوصل بـ400px، بس ما بيشتغل إلا وهو ظاهر فعلياً، وبحد أقصى 5 فيديوهات شغّالة مع بعض (الأقدم بيوقف)
    const ioP = exl[(slot || "io") + "p"]; if (ioP) ioP.disconnect();
    const io = exl[slot || "io"] = new IntersectionObserver((es) => es.forEach((en) => { const v = en.target; if (en.isIntersecting && !v.getAttribute("src")) v.src = v.dataset.src; }), { rootMargin: "400px" });
    const run = exl.run = exl.run || [];
    const stopV = (v) => { try { v.pause(); } catch (e) {} const k = run.indexOf(v); if (k >= 0) run.splice(k, 1); };
    exl[(slot || "io") + "p"] = new IntersectionObserver((es) => es.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) {
        if (!v.getAttribute("src")) v.src = v.dataset.src; rate(v);
        const k = run.indexOf(v); if (k >= 0) run.splice(k, 1); run.push(v);
        while (run.length > 5) stopV(run[0]);
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else stopV(v);
    }), { rootMargin: "0px", threshold: 0.2 });
    vs.forEach((v) => { v.addEventListener("loadedmetadata", () => rate(v)); v.addEventListener("play", () => rate(v)); io.observe(v); exl[(slot || "io") + "p"].observe(v); });
  }
  // الفيديو بيضل مخفي (أبيض) لحد ما يبلّش يشتغل فعلياً، فما بتبين أي لقطة مغبّشة ولا علامة تشغيل قبلو
  document.addEventListener("playing", (ev) => { const v = ev.target; if (v && v.tagName === "VIDEO") v.classList.add("on"); }, true);
  function exlMedia(x, cls, auto) {
    // تمرين مدموج (صورتين لنفس التمرين، صاحب المتجر 23/11/2026): الصورتين فوق بعض بالتناوب ← صورة متحرّكة
    if (x.mg && !x.v) return `<span class="exl-anim ${cls}"><img src="/exlib/m/${x.i}.jpg" alt="" loading="lazy" decoding="async"><img src="/exlib/m/${esc(x.mg)}.jpg" alt="" loading="lazy" decoding="async"></span>`;
    return x.v && auto
      ? `<video class="${cls}" data-src="/exlib/m/${x.i}.mp4" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" muted loop playsinline disablepictureinpicture preload="metadata"></video>`
      : `<img class="${cls}" src="/exlib/m/${x.i}.jpg" alt="" loading="lazy" decoding="async">`;
  }
  const exlPerN = () => exlN((exl.cfg || {}).per, 12, 60, 24);
  function exlLook(g, c) { g.style.setProperty("--exl-gap", exlN(c.gap, 0, 30, 12) + "px"); g.style.setProperty("--exl-r", exlN(c.radius, 0, 30, 14) + "px"); }
  // تحديد أكتر من تمرين (صاحب المتجر 24/11/2026): شريط تحت الشاشة فيه العدد، والعضلة والجزء، والأداة، و«انقل» أو «احذف» للكل دفعة وحدة
  function exlSelBar() {
    let bar = document.getElementById("exl-selbar");
    if (!exl.selOn || curRoute().indexOf("/exlib") !== 0) { if (bar) bar.remove(); return; }
    const n = exl.sel.size;
    if (!bar) {
      const mains = EXL_MORD.filter((k) => k !== "Upper Arms" && k !== "Thighs" && k !== "Other");
      const opts = mains.map((k) => EXL_SUBS[k] ? `<optgroup label="${esc(EXL_M[k] || k)}">${EXL_SUBS[k].filter((s, j, a) => a.indexOf(s) === j && exlMG(s) === k).map((s) => `<option value="${s}">${esc(EXL_M[s] || s)}</option>`).join("")}</optgroup>` : `<option value="${k}">${esc(EXL_M[k] || k)}</option>`).join("");
      const eqs = [...new Set((exl.LA || exl.L).map((y) => y.e))].sort((a, b) => String(EXL_E[a] || a).localeCompare(String(EXL_E[b] || b), "ar"));
      document.body.insertAdjacentHTML("beforeend", `<div id="exl-selbar" class="exl-selbar"><b data-sel-n></b><select data-sel-m aria-label="العضلة والجزء"><option value="">لوين؟ اختار العضلة والجزء</option>${opts}</select><select data-sel-e aria-label="الأداة"><option value="">الأداة متل ما هي</option>${eqs.map((e) => `<option value="${esc(e)}">${esc(EXL_E[e] || e)}</option>`).join("")}</select><div class="exl-selbar-b"><button type="button" class="btn btn-red" data-sel-go>↔️ انقل المحددين</button><button type="button" class="btn btn-ghost" data-sel-del>🗑 احذفهن</button><button type="button" class="btn btn-ghost" data-sel-x>إلغاء</button></div></div>`);
      bar = document.getElementById("exl-selbar");
      const post = async (u, body) => { const r = await fetch(u, { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "ما زبط"); return j; };
      const fin = (msg) => { try { localStorage.removeItem(EXLC); } catch (e) {} exl.prog = null; exl.sel = new Set(); exl.selOn = false; exlSelBar(); toast(msg); if (app.querySelector("[data-exl-body]")) exlBody(); };
      bar.querySelector("[data-sel-x]").onclick = () => { exl.selOn = false; exl.sel = new Set(); exlSelBar(); if (app.querySelector("[data-exl-body]")) exlBody(); };
      bar.querySelector("[data-sel-go]").onclick = async (ev) => {
        const b = ev.currentTarget, m2 = bar.querySelector("[data-sel-m]").value, e2 = bar.querySelector("[data-sel-e]").value, ids = [...exl.sel];
        if (!ids.length) return toast("حدّد تمارين أول شي"); if (!m2) return toast("اختار لوين بدك تنقلهن");
        b.disabled = true;
        try { const j = await post("/api/exlib/omove", { ids, m: m2, e: e2 }); [exl.L, exl.LA].forEach((L) => (L || []).forEach((y) => { if (exl.sel.has(y.i)) { y.m = m2; if (e2) y.e = e2; } })); fin(`✓ انتقلو ${j.n} تمرين لـ ${EXL_M[m2] || m2}`); } catch (e) { b.disabled = false; toast(esc(e.message)); }
      };
      bar.querySelector("[data-sel-del]").onclick = async (ev) => {
        const b = ev.currentTarget, ids = [...exl.sel]; if (!ids.length) return toast("حدّد تمارين أول شي");
        if (!b.dataset.ok) { b.dataset.ok = "1"; b.textContent = `اكبس كمان مرة لحذف ${ids.length}`; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = "🗑 احذفهن"; } }, 4000); return; }
        b.disabled = true;
        try { await post("/api/exlib/ohide", { ids }); exl.L = exl.L.filter((y) => !exl.sel.has(y.i)); if (exl.LA) exl.LA = exl.LA.filter((y) => !exl.sel.has(y.i)); fin(`✓ انحذفو ${ids.length} (بيرجعو من لوحة التحكم ← المخفية)`); } catch (e) { b.disabled = false; toast(esc(e.message)); }
      };
    }
    bar.querySelector("[data-sel-n]").textContent = n ? `${n} محدد` : "كبّس عالتمارين لتحددها";
  }
  window.addEventListener("hashchange", () => { if (curRoute().indexOf("/exlib") !== 0) { exl.selOn = false; exl.sel = new Set(); exlSelBar(); if (window.KOGym) window.KOGym.dragonHide(); } });
  function exlCardHtml(x, auto, en) {
      const ar = x.a || "";
      const main = ar || x.n; // إذا ما في ترجمة بعد، الاسم الإنكليزي هو الأساسي
      const own = ownT() ? `<div class="exl-q"><button type="button" class="btn btn-dark sm" data-q-mv="${x.i}">↔️ نقل</button><button type="button" class="btn btn-ghost sm" data-q-nm="${x.i}">✏️ الاسم</button><button type="button" class="btn btn-ghost sm" data-q-del="${x.i}">🗑 حذف</button></div>` : ""; // صاحب المتجر: الزرين على كل تمرين
      return (own ? '<div class="exl-cw">' : "") + `<button type="button" class="exl-card${exl.sel && exl.sel.has(x.i) ? " sel" : ""}" data-exl-id="${x.i}"><span class="exl-pic">${exlMedia(x, "", auto)}</span><span class="exl-tx"><b${ar ? "" : ' dir="ltr"'}>${esc(main)}</b>${en && ar ? `<small class="exl-en" dir="ltr">${esc(x.n)}</small>` : ""}<span class="exl-tags"><span class="exl-tag">${exlI("m", x.m)}${esc(EXL_M[x.m] || x.m)}</span><span class="exl-tag">${exlI("e", x.e)}${esc(EXL_E[x.e] || x.e)}</span></span></span></button>` + (own ? own + "</div>" : "");
  }
  // النزول لتحت بيفتح باقي التمارين لحالو (بلا زر «عرض المزيد»): دفعة جديدة بتنضاف لما توصل لآخر القائمة تقريباً
  function exlInf() {
    if (exl.sio) { exl.sio.disconnect(); exl.sio = null; }
    const s = app.querySelector("[data-exl-sent]"); if (!s) return;
    if (!("IntersectionObserver" in window)) { exl.n = 1e9; exlDraw(true); return; }
    exl.sio = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { exl.sio.disconnect(); exl.n += exlPerN(); (exl.nm = exl.nm || {})[curRoute()] = exl.n; exlDraw(true); } }, { rootMargin: "700px" });
    exl.sio.observe(s);
  }
  function exlDraw(more) {
    const L = exlList(), g = app.querySelector("[data-exl-grid]"), c = exl.cfg || {};
    if (!g) return;
    const sz = Math.min(320, Math.max(120, +c.size || 240)), list = c.layout === "list";
    g.className = "exl-grid" + (list ? " exl-list" : "");
    g.style.gridTemplateColumns = list ? "" : `repeat(${exlN(c.xCols, 1, 4, 2)},minmax(0,1fr))`;
    g.style.setProperty("--exl-pic", sz + "px"); exlLook(g, c);
    { const ct = app.querySelector("[data-exl-count]"); ct.textContent = exlCnt(L.length); if (ownT()) ct.insertAdjacentHTML("beforeend", `${exl.selOn ? "" : ' <button type="button" class="exl-selfab" data-sel-on>☑️ تحديد</button>'}${exl.selOn ? ' <button type="button" class="btn btn-ghost sm" data-sel-all>حدّد الكل هون</button>' : ""}`); }
    const auto = c.autoplay !== false, en = c.showEn !== false;
    const from = more && g._n ? g._n : 0, to = Math.min(L.length, exl.n);
    const html = L.slice(from, to).map((x) => exlCardHtml(x, auto, en)).join("");
    if (from) g.insertAdjacentHTML("beforeend", html); else g.innerHTML = html || '<div class="empty"><b>ما في تمارين هيك</b>جرّب كلمة تانية أو شيل الفلتر</div>';
    g._n = to;
    app.querySelector("[data-exl-more]").innerHTML = L.length > to ? '<div class="exl-sent" data-exl-sent>…</div>' : "";
    exlVids(g); exlInf();
  }
  // تكبير ملء الشاشة: الصورة أو الفيديو كامل، وبتكبس بأي مكان لتسكّر
  function exlZoom(x) {
    const sp = Math.min(3, Math.max(0.5, +(exl.cfg && exl.cfg.speed) || 1.5));
    const w = document.createElement("div"); w.className = "exl-lb";
    w.innerHTML = '<button type="button" aria-label="إغلاق">✕</button>' + (x.v ? `<video src="/exlib/m/${x.i}.mp4" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" autoplay muted loop playsinline></video>` : `<img src="/exlib/m/${x.i}.jpg" alt="">`);
    const v = w.querySelector("video"); if (v) { const r = () => { v.defaultPlaybackRate = v.playbackRate = sp; }; v.addEventListener("loadedmetadata", r); v.addEventListener("play", r); }
    const shut = () => { w.remove(); ovShut("zoom"); };
    w.onclick = shut;
    document.body.appendChild(w); ovOpen("zoom", () => w.remove());
  }
  function exlOpen(id) {
    const x = exl.L.find((y) => y.i === id); if (!x) return;
    const c = exl.cfg || {}, ar = x.a || "";
    openSheet(ar || x.n, `<div class="exl exl-t-${esc(c.theme || "site")}"><div class="exl-vw">${exlMedia(x, "exl-vid", true)}<button type="button" class="exl-zoom" data-exl-zoom aria-label="تكبير">⤢</button></div>${c.showEn !== false && ar ? `<p class="exl-en exl-en-big" dir="ltr">${esc(x.n)}</p>` : ""}<p class="exl-meta"><span class="exl-tag">${exlI("m", x.m)}${esc(EXL_M[x.m] || x.m)}</span> <span class="exl-tag">${exlI("e", x.e)}${esc(EXL_E[x.e] || x.e)}</span></p></div>`, (root) => {
      const r = root || document; exlVids(r, "io2");
      const m = r.querySelector(".exl-vid");
      if (m) m.onclick = () => { if (m.tagName === "VIDEO") (m.paused ? m.play() : m.pause()); else exlZoom(x); };
      r.querySelector("[data-exl-zoom]").onclick = () => exlZoom(x);
      const bx = r.querySelector(".exl"); if (bx) {
        const dd = exlMyGet(), cnt = exlMyCount();
        bx.insertAdjacentHTML("beforeend", `<div class="exl-add"><select data-my-day aria-label="اليوم">${EXMY_WD.map((d, k) => `<option value="${d}"${d === exlMyLast() ? " selected" : ""}>${d}</option>`).join("")}</select><button type="button" class="btn btn-dark" data-my-add>➕ أضف لبرنامجي</button><a class="exl-add-lk" href="#/exlib/my">${cnt ? "افتح برنامجي (" + cnt + ")" : "افتح برنامجي"}</a></div>`);
        bx.querySelector("[data-my-add]").onclick = () => { exlMyAdd(x.i, bx.querySelector("[data-my-day]").value); toast("انضاف لبرنامجك ✓"); };
      }
      // صاحب المتجر (24/11/2026): «نقل» التمرين الغلط لعضلتو وأداتو الصح، و«حذف» إذا مكرر
      if (bx && ownT()) {
        const mains = EXL_MORD.filter((k) => k !== "Upper Arms" && k !== "Thighs" && k !== "Other");
        const opts = mains.map((k) => EXL_SUBS[k] ? `<optgroup label="${esc(EXL_M[k] || k)}">${EXL_SUBS[k].filter((s, j, a) => a.indexOf(s) === j && exlMG(s) === k).map((s) => `<option value="${s}"${s === x.m ? " selected" : ""}>${esc(EXL_M[s] || s)}</option>`).join("")}</optgroup>` : `<option value="${k}"${k === x.m ? " selected" : ""}>${esc(EXL_M[k] || k)}</option>`).join("");
        const eqs = [...new Set(exl.L.map((y) => y.e))].sort((a, b) => String(EXL_E[a] || a).localeCompare(String(EXL_E[b] || b), "ar"));
        bx.insertAdjacentHTML("beforeend", `<div class="exl-own"><div class="exl-own-b"><button type="button" class="btn btn-dark" data-own-mv>↔️ نقل التمرين</button><button type="button" class="btn btn-ghost" data-own-nm>✏️ عدّل الاسم</button><button type="button" class="btn btn-ghost" data-own-del>🗑 حذف (مكرر)</button></div>
          <div class="exl-own-f" data-own-nf hidden><label>الاسم بالعربي<input data-own-a value="${esc(x.a || "")}" maxlength="90" dir="auto"></label><label>الاسم بالإنكليزي<input data-own-n value="${esc(x.n)}" maxlength="120" dir="ltr"></label><button type="button" class="btn btn-red" data-own-nsave>احفظ الاسم ✓</button></div>
          <div class="exl-own-f" data-own-f hidden><label>العضلة والجزء<select data-own-m>${opts}</select></label><label>الأداة<select data-own-e>${eqs.map((e) => `<option value="${esc(e)}"${e === x.e ? " selected" : ""}>${esc(EXL_E[e] || e)}</option>`).join("")}</select></label><button type="button" class="btn btn-red" data-own-save>انقل ✓</button></div></div>`);
        const post = async (u, body) => { const r = await fetch(u, { method: "POST", headers: Object.assign({ "content-type": "application/json" }, socAuth()), credentials: "same-origin", body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "ما زبط"); return j; };
        const done = () => { try { localStorage.removeItem(EXLC); } catch (e) {} exl.prog = null; closeSheet(); if (curRoute().indexOf("/exlib/review") === 0) exlReviewPage(); else if (app.querySelector("[data-exl-body]")) exlBody(); };
        bx.querySelector("[data-own-mv]").onclick = () => { const f = bx.querySelector("[data-own-f]"); f.hidden = !f.hidden; };
        bx.querySelector("[data-own-nm]").onclick = () => { const f = bx.querySelector("[data-own-nf]"); f.hidden = !f.hidden; if (!f.hidden) f.querySelector("[data-own-a]").focus(); };
        bx.querySelector("[data-own-nsave]").onclick = async (ev) => { const b = ev.currentTarget, a2 = bx.querySelector("[data-own-a]").value.trim(), n2 = bx.querySelector("[data-own-n]").value.trim();
          if (!n2) return toast("الاسم الإنكليزي فاضي"); b.disabled = true;
          try { await post("/api/exlib/oname", { i: x.i, a: a2, n: n2 }); [exl.L, exl.LA].forEach((L) => (L || []).forEach((y) => { if (y.i === x.i) { y.a = a2; y.n = n2; y.s = exlArq(n2 + " " + a2 + " " + (EXL_M[y.m] || "") + " " + (EXL_E[y.e] || "")); } })); toast("✓ انحفظ الاسم"); done(); } catch (e) { b.disabled = false; toast(esc(e.message)); } };
        bx.querySelector("[data-own-save]").onclick = async (ev) => { const b = ev.currentTarget, m2 = bx.querySelector("[data-own-m]").value, e2 = bx.querySelector("[data-own-e]").value; b.disabled = true;
          try { await post("/api/exlib/omove", { i: x.i, m: m2, e: e2 }); [exl.L, exl.LA].forEach((L) => (L || []).forEach((y) => { if (y.i === x.i) { y.m = m2; y.e = e2; } })); toast("✓ انتقل لـ " + (EXL_M[m2] || m2)); done(); } catch (e) { b.disabled = false; toast(esc(e.message)); } };
        bx.querySelector("[data-own-del]").onclick = async (ev) => { const b = ev.currentTarget;
          if (!b.dataset.ok) { b.dataset.ok = "1"; b.textContent = "اكبس كمان مرة للحذف"; setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = "🗑 حذف (مكرر)"; } }, 4000); return; }
          b.disabled = true;
          try { await post("/api/exlib/ohide", { i: x.i }); exl.L = exl.L.filter((y) => y.i !== x.i); if (exl.LA) exl.LA = exl.LA.filter((y) => y.i !== x.i); toast("✓ انحذف (بيرجع من لوحة التحكم ← المخفية)"); done(); } catch (e) { b.disabled = false; toast(esc(e.message)); } };
      }
    });
  }
  // ---------- برنامجي: كل زبون يعمل برنامجو من تمارين المكتبة، وبيصدّرو صور أو PDF (بالصور الثابتة بدل الفيديو) ----------
  const EXMY = "ko_exmy";
  function exlMyGet() { try { const d = JSON.parse(localStorage.getItem(EXMY) || "null"); if (d && Array.isArray(d.days)) return d; } catch (e) {} return { days: [] }; }
  function exlMySave(d) { try { localStorage.setItem(EXMY, JSON.stringify(d)); } catch (e) {} }
  function exlMyCount() { return exlMyGet().days.reduce((a, d) => a + d.ex.length, 0); }
  const EXMY_WD = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const exlMyLast = () => { try { return localStorage.getItem("ko_exmy_last") || EXMY_WD[0]; } catch (e) { return EXMY_WD[0]; } };
  function exlMyAdd(id, day) {
    const d = exlMyGet(); let dy = d.days.find((y) => y.t === day);
    if (!dy) { dy = { t: day, ex: [] }; d.days.push(dy); d.days.sort((a, b) => (EXMY_WD.indexOf(a.t) + 1 || 99) - (EXMY_WD.indexOf(b.t) + 1 || 99)); }
    dy.ex.push({ i: id, s: 3, r: 10 }); exlMySave(d); try { localStorage.setItem("ko_exmy_last", day); } catch (e) {}
  }
  // اختيار تمرين لليوم: عضلة ← أداة ← التمارين (متل المكتبة)، أو بحث. القائمة لحالها بحاوية سكرول خاصة وبتنفتح دفعات
  function exlMySearch(day) {
    const st = { m: "", e: "", q: "", n: 30 }, c = exl.cfg || {};
    const tile = (a, ic, label, n) => `<button type="button" class="exl-tile" ${a}><span class="exl-ti">${ic}</span><b>${esc(label)}</b>${n != null ? `<small>${exlCnt(n)}</small>` : ""}</button>`;
    openSheet("أضف تمرين ليوم " + day, '<div class="exl"><input type="search" class="exl-q" data-pk-q placeholder="دوّر على تمرين بالعربي أو الإنكليزي" aria-label="بحث"><div class="exl-nav" data-pk-nav></div><div class="exl-pk" data-pk></div></div>', (root) => {
      const r = root || document, box = r.querySelector("[data-pk]"), nav = r.querySelector("[data-pk-nav]"), qi = r.querySelector("[data-pk-q]");
      const skip = () => (Array.isArray(c.skipE) ? c.skipE : ["Stretching"]).indexOf(st.m) >= 0;
      const list = () => { const q = exlArq(st.q).split(/\s+/).filter(Boolean); const a = exl.L.filter((x) => (!st.m || exlMIs(x, st.m)) && (!st.e || st.e === "*" || x.e === st.e) && q.every((w) => x.s.includes(w))); return a.filter((x) => x.v).concat(a.filter((x) => !x.v)); };
      const row = (x) => `<button type="button" class="exl-my-row exl-my-pick" data-pick="${esc(x.i)}"><img src="/exlib/m/${esc(x.i)}.jpg" alt="" loading="lazy" width="84" height="84"><b>${esc(x.a || x.n)}</b><span>➕</span></button>`;
      const draw = () => {
        const step = st.q ? 3 : !st.m ? 1 : !st.e ? 2 : 3, tr = [];
        if (st.m && !st.q) { tr.push('<a href="#" data-pk-go="">العضلات</a>'); if (st.m !== exlMG(st.m)) tr.push(`<a href="#" data-pk-go="${exlMG(st.m)}">${esc(EXL_M[exlMG(st.m)])}</a>`); tr.push(step === 2 ? `<b>${esc(EXL_M[st.m] || st.m)}</b>` : `<a href="#" data-pk-go="${esc(st.m)}">${esc(EXL_M[st.m] || st.m)}</a>`); if (step === 3 && !skip()) tr.push(`<b>${st.e === "*" ? "كل الأدوات" : esc(EXL_E[st.e] || st.e)}</b>`); }
        nav.innerHTML = tr.join('<span class="exl-sep">‹</span>');
        if (step === 1) {
          const cm = {}; exl.L.forEach((x) => { const g = exlMG(x.m); cm[g] = (cm[g] || 0) + 1; });
          const ks = EXL_MORD.filter((k) => cm[k]).concat(Object.keys(cm).filter((k) => EXL_MORD.indexOf(k) < 0));
          box.innerHTML = `<div class="exl-tiles" style="grid-template-columns:repeat(${exlN(c.mCols, 1, 6, 3)},1fr)">${ks.map((k) => tile(`data-pk-m="${esc(k)}"`, exlI("m", k), EXL_M[k] || k, cm[k])).join("")}</div>`;
        } else if (step === 2 && EXL_SUBS[st.m]) {
          const cp = {}; exl.L.forEach((x) => { cp[x.m] = (cp[x.m] || 0) + 1; }); const tot = exl.L.filter((x) => exlMIs(x, st.m)).length, ic = exlI("m", st.m === "Glutes" ? "Hips" : st.m);
          box.innerHTML = `<div class="exl-tiles" style="grid-template-columns:repeat(${exlN(c.eCols, 1, 6, 3)},1fr)">${EXL_SUBS[st.m].filter((k) => cp[k]).map((k) => tile(`data-pk-m="${k}"`, ic, EXL_M[k], cp[k])).join("")}${tile('data-pk-e="*"', ic, "كل تمارين " + (EXL_M[st.m] || st.m), tot)}</div>`;
        } else if (step === 2) {
          const sub = exl.L.filter((x) => x.m === st.m), ce = {}; sub.forEach((x) => { ce[x.e] = (ce[x.e] || 0) + 1; });
          const ks = Object.keys(ce).sort((a, b) => ce[b] - ce[a]);
          box.innerHTML = `<div class="exl-tiles" style="grid-template-columns:repeat(${exlN(c.eCols, 1, 6, 3)},1fr)">${tile('data-pk-e="*"', exlI("m", exlMG(st.m)), "كل الأدوات", sub.length)}${ks.map((k) => tile(`data-pk-e="${esc(k)}"`, exlI("e", k), EXL_E[k] || k, ce[k])).join("")}</div>`;
        } else {
          const L = list(); box.innerHTML = `<div class="exl-count">${exlCnt(L.length)}</div><div class="exl-pk-l">${L.slice(0, st.n).map(row).join("") || '<p class="exl-count">ما في نتيجة</p>'}</div>${L.length > st.n ? '<div class="exl-sent" data-pk-s>…</div>' : ""}`;
          const se = box.querySelector("[data-pk-s]");
          if (se && "IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect(); const from = st.n; st.n += 30; box.querySelector(".exl-pk-l").insertAdjacentHTML("beforeend", L.slice(from, st.n).map(row).join("")); if (st.n >= L.length) se.remove(); else io.observe(se); }, { root: box, rootMargin: "300px" }); io.observe(se); }
        }
        box.scrollTop = 0;
      };
      r.addEventListener("click", (ev) => {
        const t = ev.target.closest("[data-pk-m],[data-pk-e],[data-pk-go],[data-pick]"); if (!t) return;
        if (t.dataset.pick) { exlMyAdd(t.dataset.pick, day); toast("انضاف ✓"); closeSheet(); exlMyPage(); return; }
        ev.preventDefault(); st.n = 30;
        if (t.dataset.pkM) { st.m = t.dataset.pkM; st.e = skip() ? "*" : ""; }
        else if (t.dataset.pkE) st.e = t.dataset.pkE;
        else { st.m = t.dataset.pkGo; st.e = ""; if (!st.m) st.e = ""; }
        draw();
      });
      let tm; qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { st.q = qi.value.trim(); st.n = 30; draw(); }, 200); };
      draw();
    });
  }
  const exlMyRest = (e) => (e.rx ? "راحة بعد التمرين " + e.rx + " ث" : "");
  // صورة/فيديو التمرين ببرنامجي (الفيديو بيشتغل لحالو متل المكتبة، والصورة إذا ما في فيديو)
  // تمرين محفوظ صورتو لمرا (لحسابات الرجال): البديل، أو رمز العضلة إذا ما في بديل
  const exlMyIt = (id) => { const at = (k) => (exl.L || []).find((y) => y.i === k), o = at(id) || (exl.LA || []).find((y) => y.i === id); return [o && o.sw ? at(o.sw) || null : o || null, o || null]; };
  const exlMyMedia = (id) => { const [x, o] = exlMyIt(id); return x ? exlMedia(x, "exl-vid", true) : o ? `<span class="exl-pgno">${exlI("m", exlMG(o.m))}</span>` : `<img class="exl-vid" src="/exlib/m/${esc(id)}.jpg" alt="" loading="lazy">`; };
  const exlMyName = (id) => { const x = exlMyIt(id)[1]; return x ? (x.a || x.n) : ""; };
  function exlMyPage() {
    document.title = "برنامجي | " + (C.name || "");
    const d = exlMyGet();
    const days = d.days.map((dy, k) => `<section class="exl-my-day" data-day="${k}"><div class="exl-my-hd"><b class="exl-my-t">${esc(dy.t)}</b><button type="button" class="btn btn-dark sm" data-my-addex="${esc(dy.t)}">➕ أضف تمرين</button><button type="button" data-my-del-day="${k}" aria-label="حذف اليوم">🗑</button></div>${dy.ex.length ? dy.ex.map((e, j) => `<div class="exl-my-row exl-my-big" data-row="${j}"><div class="exl-my-top"><button type="button" class="exl-my-grip" data-my-drag aria-label="اسحب لترتيب التمرين" title="اسحب للترتيب">⠿</button><b>${esc(exlMyName(e.i))}</b><button type="button" class="exl-my-rm" data-my-rm="${k}.${j}" aria-label="حذف">✕</button></div><span class="exl-pic exl-my-pic">${exlMyMedia(e.i)}</span><div class="exl-my-f"><label><small>مجموعات</small><input type="number" inputmode="numeric" min="1" max="20" value="${e.s}" data-my-s="${k}.${j}"></label><label><small>تكرار</small><input type="number" inputmode="numeric" min="1" max="100" value="${e.r}" data-my-r="${k}.${j}"></label></div></div>${j < dy.ex.length - 1 ? `<label class="exl-my-gap"><span>⏱ راحة بعد هالتمرين (ث)</span><input type="number" inputmode="numeric" min="0" max="900" placeholder="اختياري" value="${e.rx || ""}" data-my-rx="${k}.${j}"></label>` : ""}`).join("") : '<p class="exl-count">اليوم فاضي، اكبس «أضف تمرين».</p>'}</section>`).join("");
    app.innerHTML = `<div class="exl exl-t-${esc((exl.cfg || {}).theme || "site")}"><div class="exl-nav"><a href="#/exlib">المكتبة</a><span class="exl-sep">‹</span><a href="#/exlib/my">برنامجي</a></div><h1 class="page-title">🗂 برنامجي</h1>${d.days.length ? `<label class="exl-my-grs"><span>⏱ راحة بين المجموعات (ث)</span><input type="number" inputmode="numeric" min="0" max="600" placeholder="اختياري" value="${d.rs || ""}" data-my-grs></label>` : ""}${d.days.length ? days : '<div class="empty"><b>برنامجك فاضي</b>اختار يوم من تحت وضيف تمارينو، أو افتح أي تمرين بالمكتبة واكبس «أضف لبرنامجي»</div>'}<div class="exl-my-bar">${EXMY_WD.filter((w) => !d.days.some((y) => y.t === w)).map((w) => `<button type="button" class="chip exl-chip" data-my-newday="${w}">+ ${w}</button>`).join("")}</div><div class="exl-my-bar">${d.days.length ? '<button type="button" class="btn btn-dark" data-my-png>🖼 تصدير صور</button><button type="button" class="btn btn-dark" data-my-pdf>📄 PDF</button>' : ""}</div></div>`;
    exlVids(app, "io5");
    app.onchange = (ev) => {
      const t = ev.target, dd = exlMyGet();
      if (t.classList.contains("exl-my-t")) { dd.days[+t.closest("[data-day]").dataset.day].t = t.value.trim() || "يوم"; }
      else if (t.hasAttribute("data-my-grs")) { const v = parseInt(t.value); if (v > 0) dd.rs = Math.min(600, v); else delete dd.rs; t.value = dd.rs || ""; }
      else if (t.dataset.myS || t.dataset.myR || t.dataset.myRx) {
        const f = t.dataset.myS ? "s" : t.dataset.myR ? "r" : "rx", k = t.dataset.myS || t.dataset.myR || t.dataset.myRx, [a, b] = k.split(".").map(Number), e = dd.days[a].ex[b];
        const mx = { s: 20, r: 100, rx: 900 }[f], v = parseInt(t.value);
        if (f === "rx") { if (v > 0) e.rx = Math.min(mx, v); else delete e.rx; t.value = e.rx || ""; }
        else { e[f] = Math.max(1, Math.min(mx, v || 1)); t.value = e[f]; }
      }
      else return;
      exlMySave(dd);
    };
    app.onclick = (ev) => {
      const t = ev.target.closest("button"); if (!t) return; const dd = exlMyGet(), g = (a) => (t.dataset[a] || "").split(".").map(Number);
      if (t.dataset.myNewday) { dd.days.push({ t: t.dataset.myNewday, ex: [] }); dd.days.sort((a, b) => (EXMY_WD.indexOf(a.t) + 1 || 99) - (EXMY_WD.indexOf(b.t) + 1 || 99)); }
      else if (t.dataset.myAddex) return exlMySearch(t.dataset.myAddex);
      else if (t.dataset.myDelDay != null) { if (!confirm("حذف اليوم؟")) return; dd.days.splice(+t.dataset.myDelDay, 1); }
      else if (t.dataset.myRm) { const [a, b] = g("myRm"); dd.days[a].ex.splice(b, 1); }
      else if (t.hasAttribute("data-my-png")) return exlMyPng();
      else if (t.hasAttribute("data-my-pdf")) return exlMyPdf();
      else return;
      exlMySave(dd); exlMyPage();
    };
    // ترتيب التمارين بالضغط والسحب من المقبض ⠿ (جوّا نفس اليوم)
    app.onpointerdown = (ev) => {
      const gp = ev.target.closest("[data-my-drag]"); if (!gp) return;
      const row = gp.closest(".exl-my-row"), sec = row.closest("[data-day]"), di = +sec.dataset.day; ev.preventDefault();
      try { gp.setPointerCapture(ev.pointerId); } catch (e) {}
      row.classList.add("drag"); sec.classList.add("dragging");
      const mv = (e) => {
        if (e.clientY < 70) window.scrollBy(0, -14); else if (e.clientY > innerHeight - 70) window.scrollBy(0, 14);
        const rows = [...sec.querySelectorAll(".exl-my-row")].filter((r) => r !== row);
        let before = null; for (const r of rows) { const b = r.getBoundingClientRect(); if (e.clientY < b.top + b.height / 2) { before = r; break; } }
        let cur = row.nextElementSibling; while (cur && !cur.classList.contains("exl-my-row")) cur = cur.nextElementSibling; if (before !== cur && (before || cur)) { const last = rows[rows.length - 1]; sec.insertBefore(row, before || (last ? last.nextSibling : null)); }
      };
      const up = () => {
        gp.removeEventListener("pointermove", mv); gp.removeEventListener("pointerup", up); gp.removeEventListener("pointercancel", up);
        row.classList.remove("drag"); sec.classList.remove("dragging");
        const order = [...sec.querySelectorAll(".exl-my-row")].map((r) => +r.dataset.row), dd = exlMyGet(), old = dd.days[di].ex;
        if (order.some((o, k) => o !== k)) { dd.days[di].ex = order.map((o) => old[o]); exlMySave(dd); }
        exlMyPage();
      };
      gp.addEventListener("pointermove", mv); gp.addEventListener("pointerup", up); gp.addEventListener("pointercancel", up);
    };
  }
  function exlMyPdf() {
    const d = exlMyGet();
    if (!d.days.length) { toast("أضف تمرين قبل تصدير PDF"); return; }
    toast("عم يجهّز صفحة PDF…");
    const url = "/exlib-print.html?v=912";
    let w = null;
    try { w = window.open(url, "_blank"); } catch (e) {}
    if (!w) {
      if (/; wv\)|appcreator/i.test(navigator.userAgent || "")) {
        location.assign(url);
      } else {
        toast("اسمح بفتح نافذة جديدة لتصدير PDF");
        setTimeout(() => location.assign(url), 700);
      }
    }
  }
  async function exlMyPng() {
    const d = exlMyGet(); toast("عم جهّز الصور…");
    const load = (id) => new Promise((res) => { const [a, b] = exlMyIt(id), i = new Image(); if (b && !a) return res(null); i.onload = () => res(i); i.onerror = () => res(null); i.src = "/exlib/m/" + (a ? a.i : id) + ".jpg"; });
    for (let k = 0; k < d.days.length; k++) {
      const dy = d.days[k]; if (!dy.ex.length) continue;
      const imgs = await Promise.all(dy.ex.map((e) => load(e.i))), W = 1080, RH = 260, H = 130 + RH * dy.ex.length;
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.direction = "rtl"; x.textAlign = "right";
      x.fillStyle = "#a8843f"; x.font = "700 52px system-ui,sans-serif"; x.fillText(dy.t, W - 40, 80);
      if (d.rs) { x.textAlign = "left"; x.font = "500 28px system-ui,sans-serif"; x.fillStyle = "#555"; x.fillText("راحة بين المجموعات: " + d.rs + " ث", 40, 80); x.textAlign = "right"; x.fillStyle = "#a8843f"; } x.fillRect(40, 100, W - 80, 4);
      dy.ex.forEach((e, j) => {
        const y = 130 + j * RH, im = imgs[j];
        if (im) { const sc = Math.min(230 / im.width, 230 / im.height), iw = im.width * sc, ih = im.height * sc; x.drawImage(im, 40 + (230 - iw) / 2, y + 15 + (230 - ih) / 2, iw, ih); }
        x.strokeStyle = "#ddd"; x.strokeRect(40, y + 15, 230, 230);
        x.fillStyle = "#111"; x.font = "700 40px system-ui,sans-serif"; x.fillText(exlMyName(e.i), W - 40, y + 110, W - 340);
        x.fillStyle = "#a8843f"; x.font = "700 44px system-ui,sans-serif"; x.fillText(e.s + " × " + e.r, W - 40, y + 170);
        const rt = exlMyRest(e); if (rt) { x.fillStyle = "#555"; x.font = "500 30px system-ui,sans-serif"; x.fillText(rt, W - 40, y + 220, W - 340); }
      });
      await new Promise((res) => cv.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "برنامجي-" + (k + 1) + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res(); }, "image/png"));
    }
    toast("تم ✓");
  }
  // ---------- البروفايل، التصنيف على سوريا، والتعليقات متل الفيسبوك (صاحب المتجر 18 تشرين التاني 2026) ----------
  // مخفي عن الكل إلا حساب صاحب المتجر (koOwn) لحتى يقول «انشرها». السيرفر كمان مسكّر (SOCIAL_LIVE=false).
  const SOC_LV = [[0, "🥉", "برونزي", "#b87333"], [1000, "🥈", "فضي", "#8e98a3"], [3000, "🥇", "ذهبي", "#c9a227"], [6000, "💠", "بلاتيني", "#2f9fb3"], [10000, "💚", "زمردي", "#1f9d68"], [16000, "💎", "ألماسي", "#5b7cfa"], [25000, "🏆", "ملكي", "#8e44ad"], [40000, "👑", "أسطورة", "#c0392b"]];
  const socLvI = (p) => { let i = 0; SOC_LV.forEach((l, k) => { if ((p || 0) >= l[0]) i = k; }); return i; };
  const socBadge = (p) => { const l = SOC_LV[socLvI(p)]; return `<span class="so-lv" style="--lc:${l[3]}">${l[1]} ${l[2]}</span>`; };
  const socAuth = () => ({ authorization: "Bearer " + ((acct() || {}).token || "") });
  const socNum = (n) => Number(n || 0).toLocaleString("en-US");
  function socAv(av, name, uid, size) {
    const z = size || 40;
    if (av) return `<img class="so-av" src="${esc(imgW(av, z > 60 ? 240 : 120))}" width="${z}" height="${z}" alt="" loading="lazy" decoding="async" style="--z:${z}px">`;
    let h = 0; for (const c of String(uid || name || "?")) h = (h * 31 + c.charCodeAt(0)) % 360;
    const ini = String(name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("");
    return `<span class="so-av so-ini" style="--z:${z}px;--h:${h}">${esc(ini)}</span>`;
  }
  const cntAr = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`); // «يوم»، «يومين»، «3 أيام»، «11 يوم»
  function socAgo(at) {
    const d = (Date.now() - Date.parse(at)) / 1000;
    if (!(d >= 0)) return ""; if (d < 60) return "هلّق"; if (d < 3600) return "من " + cntAr(Math.floor(d / 60), "دقيقة", "دقيقتين", "دقايق", "دقيقة");
    if (d < 86400) return "من " + cntAr(Math.floor(d / 3600), "ساعة", "ساعتين", "ساعات", "ساعة");
    const dd = Math.floor(d / 86400); if (dd === 1) return "مبارح"; if (dd < 7) return `من ${dd} أيام`;
    return new Date(at).toLocaleDateString("ar-SY", { day: "numeric", month: "long" });
  }
  async function socGet(u) { const r = await fetch(u, { headers: socAuth(), cache: "no-store" }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "صار خطأ"); return j; }
  // سرعة: آخر نسخة بتنعرض فوراً من الجهاز وبيتحدّث من النت بالخلفية (ما بيرسم تاني إذا ما تغيّر شي)
  async function socSWR(u, draw, fail) {
    const A = acct(), k = "ko_swr:" + u + ":" + String((A && A.account && A.account.phone) || ""), r0 = curRoute(); let c = null, shown = "";
    try { c = JSON.parse(localStorage.getItem(k) || "null"); } catch (e) {}
    if (c) { shown = JSON.stringify(c); draw(c); }
    // لو الزبون طلع من الصفحة قبل ما يوصل الرد (أو فشل)، ما منكتب فوق الصفحة الجديدة
    try { const d = await socGet(u); try { localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} if (curRoute() !== r0) return; if (JSON.stringify(d) !== shown) { const y = c ? window.scrollY : 0; draw(d); if (y > 0) window.scrollTo(0, y); } }
    catch (e) { if (!c && curRoute() === r0) fail(e); }
  }
  async function socPost(u, body) { const r = await fetch(u, { method: "POST", headers: { "content-type": "application/json", ...socAuth() }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "صار خطأ"); return j; }
  // صورة البروفايل: منصغّرها بالموبايل لـ 320×320 (قص مربع من النص) قبل الرفع
  function socPickAvatar(done) {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try {
        const bmp = await createImageBitmap(f), side = Math.min(bmp.width, bmp.height), c = document.createElement("canvas"); c.width = c.height = 320;
        c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 320, 320);
        const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.85)) || await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
        toast("عم نرفع الصورة…");
        const r = await fetch("/api/social/avatar", { method: "POST", headers: { "content-type": blob.type, ...socAuth() }, body: blob });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "ما زبط الرفع");
        const A = acct(); if (A && A.account) { A.account.av = j.av; try { store.set("ko_acct_av", j.av); } catch {} }
        toast("✓ تغيّرت صورتك"); done && done(j.av);
      } catch (e) { toast(esc(e.message || "ما زبط")); }
    };
    inp.click();
  }
  function socLvBar(p) {
    const i = socLvI(p), c = SOC_LV[i], n = SOC_LV[i + 1];
    return `<div class="so-lvbar">${n ? `<div class="so-bar"><i style="width:${Math.min(100, Math.round(((p - c[0]) / (n[0] - c[0])) * 100))}%;--lc:${c[3]}"></i></div><small>باقيلك <b>${socNum(n[0] - p)}</b> نقطة لتصير ${n[1]} ${n[2]}</small>` : `<small>وصلت لأعلى مستوى 👑</small>`}
      <div class="so-lvrow">${SOC_LV.map((l, k) => `<span class="${k <= i ? "on" : ""}" style="--lc:${l[3]}" title="${l[2]} · ${socNum(l[0])}">${l[1]}</span>`).join("")}</div></div>`;
  }
  function socCard(d, mine) {
    const acc = d.t ? Math.round((d.w / d.t) * 100) : 0;
    return `<section class="so-hero">
        <div class="so-hav">${socAv(d.av, d.n || d.name, d.uid, 96)}${mine ? `<button type="button" class="so-cam" data-so-av aria-label="غيّر الصورة">📷</button>` : ""}</div>
        ${mine ? `<button type="button" class="so-chg" data-so-av>غيّر الصورة</button>` : ""}<h1>${esc(d.n || d.name || "")}</h1>${socBadge(d.tot)}
        ${d.rank ? `<div class="so-rank"><b>#${socNum(d.rank)}</b><small>${SY_FLAG} ${mine ? SY_RK : "على سوريا"}${d.of ? ` من ${socNum(d.of)}` : ""}</small></div>` : `<div class="so-rank0"><small>لسا ما دخلت التصنيف</small>${mine ? socGo() : ""}</div>`}
        <div class="so-stats"><div><b>${socNum(d.tot)}</b><small>نقطة</small></div><div><b>${acc}%</b><small>دقة التوقعات</small></div><div><b>${socNum(d.t)}</b><small>توقّع</small></div><div><b>${socNum(d.c)}</b><small>تعليق</small></div><div><b>${socNum(d.lk)}</b><small>إعجاب</small></div></div>
        ${socLvBar(d.tot)}</section>`;
  }
  const SY_FLAG = `<svg class="fl-sy" viewBox="0 0 90 60" aria-hidden="true"><path d="M0 0h90v60H0z"/><path fill="#fff" d="M0 0h90v40H0z"/><path fill="#007a3d" d="M0 0h90v20H0z"/><path fill="#ce1126" d="M22.5 22l4.702 14.472-12.31-8.944h15.216l-12.31 8.944zM45 22l4.702 14.472-12.31-8.944h15.216l-12.31 8.944zM67.5 22l4.702 14.472-12.31-8.944h15.216l-12.31 8.944z"/></svg>`, SY_RK = "تصنيفك على سوريا";
  // لسا ما عندو نقاط: من وين بيبلّش (صاحب المتجر 25/12/2026، رقم 25)
  const socGo = () => `<a class="btn btn-dark" href="#/predict">توقّع واجمع نقاط</a>`;
  async function mePage() {
    document.title = "بروفايلي | " + (C.name || "");
    app.innerHTML = `<div class="so-page"><div class="loading">لحظة…</div></div>`;
    const draw = (d) => {
      if (!document.body.dataset.page || document.body.dataset.page !== "me") return;
    app.innerHTML = `<div class="so-page">${socCard(d, true)}
      <div class="so-two"><div class="so-box"><small>نقاط التوقعات</small><b>${socNum(d.p)}</b></div><div class="so-box"><small>نقاط التعليقات</small><b>${socNum(d.rv)}</b></div><div class="so-box"><small>هالشهر</small><b>${socNum(d.mpts)}</b>${d.mrank ? `<em>#${socNum(d.mrank)}</em>` : ""}</div><div class="so-box"><small>رصيدك للخصم</small><b>${socNum(Math.max(0, d.tot - (d.s || 0)))}</b></div></div>
      <a class="acc-card acc-pred" href="#/rank"><span class="apr-l"><b>${SY_FLAG} ${SY_RK}</b><small>شوف ترتيبك بين كل الزباين، وأقوى اللاعبين هالشهر</small></span><span class="apr-go">افتح ›</span></a>
      <div class="so-how"><b>كيف بتجمع نقاط؟</b><p>🔮 كل توقّع صح بالتوقعات: من 30 لـ 200 نقطة.<br>💬 تعليق على منتج: 150 نقطة (تعليق واحد على كل منتج، والنقاط لحد 3 تعليقات باليوم).<br>👍 الإعجابات على تعليقاتك بتبيّن ببروفايلك.<br>🎁 كل النقاط سوا بتنحسب للتصنيف، وبتقدر تبدّلها بكود خصم من <a href="#/predict">صفحة التوقعات</a>.</p></div></div>`;
    app.onclick = (e) => { if (e.target.closest("[data-so-av]")) socPickAvatar(() => mePage()); };
    };
    await socSWR("/api/social/me", draw, (e) => { app.innerHTML = `<div class="so-page"><p class="msg">${esc(e.message)}</p></div>`; });
  }
  async function userPage(uid) {
    app.innerHTML = `<div class="so-page"><div class="loading">لحظة…</div></div>`;
    const r0 = curRoute(); // لو الزبون طلع من الصفحة قبل ما يوصل الرد، ما منكتب فوق الصفحة الجديدة
    let d; try { d = await socGet("/api/social/u/" + encodeURIComponent(uid)); } catch (e) { if (curRoute() === r0) app.innerHTML = `<div class="so-page"><p class="msg">${esc(e.message)}</p></div>`; return; }
    if (curRoute() !== r0) return;
    document.title = (d.n || "") + " | " + (C.name || "");
    app.innerHTML = `<div class="so-page">${socCard(d, false)}<a class="btn btn-dark so-back" href="#/rank">‹ ${SY_FLAG} التصنيف على سوريا</a></div>`;
    app.onclick = null;
  }
  // معاينة بأسماء وهمية (صاحب المتجر 18/11: «حطلي كيف لح يطلع التصنيف ولو وهمي بدي شوف المنظر»): بتنرسم بالمتصفح بس، ما بتنحفظ، وما حدا غيرو بيشوفها
  function socDemo(scope) {
    const N = ["أحمد الخطيب", "محمد العلي", "خالد الحسن", "سامر حداد", "رامي الشامي", "يوسف درويش", "عمر النجار", "حسام الأحمد", "فادي سليمان", "مازن العبدالله", "طارق المصري", "باسل يونس", "زياد قاسم", "ماهر الحلبي", "وسيم عيسى", "نور الدين صالح", "إياد شاهين", "غيث الزين", "علاء حمدان", "مهند الرفاعي", "جاد الأيوبي", "قصي بكور", "ليث العمر", "هادي ناصر", "كريم الحمصي", "أنس الخوري", "مجد الساعور", "شادي عباس", "تامر رزق", "بشار المحمد"];
    const base = scope === "month" ? 6200 : 48000, me = (acct() || {}).account || {};
    const top = N.map((n, i) => { const pts = Math.round(base * Math.pow(0.86, i) + (30 - i) * 7), t = 40 + ((i * 37) % 160); return { uid: "demo" + i, n: n, av: "", pts, tot: scope === "month" ? Math.round(pts * 6.5) : pts, w: Math.round(t * (0.78 - i * 0.012)), t, rank: i + 1 }; });
    const mi = 6; top.splice(mi, 0, { uid: "demo-me", n: nm2(me.name) || "إنت", av: me.av || "", pts: Math.round((top[mi - 1].pts + top[mi].pts) / 2), tot: 0, w: 61, t: 88, rank: mi + 1 }); top[mi].tot = scope === "month" ? Math.round(top[mi].pts * 6.5) : top[mi].pts;
    top.forEach((x, i) => (x.rank = i + 1));
    return { scope, of: 1284, top: top.slice(0, 30), me: top[mi], demo: true };
  }
  // ---------- الجملة (1/12/2026) ----------
  // ---------- الجملة (أعيد بناؤها 1/12/2026 v481) ----------
  // صاحب المتجر: «عم اكبس لافتح البطاقة ما عم تفتح». السبب كان متغيّر ما انعرّف (qCustom) فالبطاقة كانت توقع قبل ما ترسم وتضل الصفحة مقفولة.
  // هلق: كل حالة البطاقة بمتغيّرات معرّفة، وأي خطأ بالرسم بيسكّر البطاقة ويفك قفل الصفحة بدل ما تعلق.
  const wsNum = (v) => (v == null || v === "" || !isFinite(+v) ? null : +v);
  const wsSame = (a, b) => String(a == null ? "" : a).trim().toLowerCase() === String(b == null ? "" : b).trim().toLowerCase();
  const wsVar = (x, size) => (size ? (x.vars || []).find((v) => wsSame(v.s, size)) : null) || null;
  const wsMinPrice = (x) => { const L = [wsNum(x.price), ...(x.vars || []).map((v) => wsNum(v.price))].filter((p) => p != null); return L.length ? Math.min(...L) : null; };
  const wsFrom = (x) => { const L = [wsNum(x.price), ...(x.vars || []).map((v) => wsNum(v.price))].filter((p) => p != null); return new Set(L).size > 1; };
  const wsMoney = (p) => "$" + (+(+p).toFixed(2));
  const wsCostMin = (x) => { const L = [wsNum(x.cost), ...(x.vars || []).map((v) => wsNum(v.cost))].filter((p) => p != null); return L.length ? Math.min(...L) : null; }; // (v771) سعر صاحب المتجر
  // (15/12/2026) صاحب المتجر: «أحذية كرة القدم خلّيها سيري: قطعة من كل نمرة، وبيّن مجموع القطع وسعر القطعة الواحدة بس ليعرف؛ بالبطاقة سعر القطعة، بس الشرا لازم بالسيري».
  // السيري = قطعة من كل نمرة محفوظة للحذاء (القياسات، وبتنفهم «41-45» كمان). نفس المنطق بـ _worker.js (wsSerieW) لحتى السيرفر يحسب نفس السعر ويرفض الشرا بالقطعة
  const wsShoe = (x) => { const nm = String((x && x.name) || ""); return /(حذاء|أحذية|احذية|بوط|سبادين)/.test(nm) && /(كرة (ال)?قدم|تارتان|فوتبول|سبادين)/.test(nm); };
  const wsSizesX = (L) => { const out = []; for (const z of Array.isArray(L) ? L : []) { const t = String(z).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim(), r = t.match(/^(\d{2})\s*[-–—]\s*(\d{2})$/); if (r) { const a = +r[1], b = +r[2]; if (b > a && b - a <= 15) for (let k = a; k <= b; k++) out.push(String(k)); } else if (/^\d{2}(\.5)?$/.test(t)) out.push(t); } return [...new Set(out)]; };
  const wsPcs = (n) => `${n} ${n <= 10 ? "قطع" : "قطعة"}`;
  const wsSerie = (x) => { if (!wsShoe(x)) return null; const L = wsSizesX(x.sizes); if (L.length < 2) return null;
    let sp = 0; for (const z of L) { const v = wsVar(x, z), pz = v && wsNum(v.price) != null ? wsNum(v.price) : wsNum(x.price); if (pz == null) { sp = null; break; } sp += pz; }
    const run = L.length > 2 && L.every((z, i) => !i || +z === +L[i - 1] + 1);
    return { sizes: L, n: L.length, label: run ? `${L[0]}-${L[L.length - 1]}` : L.join("، "), price: sp == null ? null : Math.round(sp * 100) / 100 }; };
  function wsCropHtml(x, c, w) { // صورة المنتج، وإذا في لون مختار: منقصّ مكان هاللون من الصورة
    const src = w ? imgW(x.img, w) : x.img;
    const im = `<img src="${esc(src)}" alt="${esc(x.name || "")}" loading="lazy" decoding="async">`;
    if (c && c.img) return `<span class="wsx-im"><img src="${esc(w ? imgW(c.img, w) : c.img)}" alt="${esc((x.name || "") + " " + (c.name || ""))}" decoding="async"></span>`; // (v484) صورة معدّلة لهاللون لحالو
    if (!c || !Array.isArray(c.box) || c.box.length !== 4) return `<span class="wsx-im">${im}</span>`;
    const [y0, x0, y1, x1] = c.box.map((v) => Math.max(0, Math.min(1000, +v || 0)));
    const bw = Math.max(0.08, (x1 - x0) / 1000), bh = Math.max(0.08, (y1 - y0) / 1000);
    // مكان اللون محسوب عالصورة الأصلية، فالقص منها (المعدّلة بالذكاء ممكن يتغيّر فيها التأطير)
    return `<span class="wsx-im wsx-crop" data-bw="${bw}" data-bh="${bh}"><img src="${esc(x.orig || x.img)}" alt="${esc(x.name || "")}" decoding="async" style="width:${(100 / bw).toFixed(3)}%;transform:translate(-${(x0 / 10).toFixed(2)}%,-${(y0 / 10).toFixed(2)}%)" onload="var p=this.parentNode,r=(p.dataset.bw*this.naturalWidth)/(p.dataset.bh*this.naturalHeight);p.style.aspectRatio=r;p.style.setProperty('--wsx-r',r)"></span>`;
  }
  // (v508) صاحب المتجر: «البطاقات تبع الجملة حطها متل تبع المفرق تقريباً، لأنو جداً صعبة، ما عم اقدر قلّب بين الصور، وكمان من برا كتير صغيرة»:
  // الشبكة صارت بطاقات المفرق نفسها (.grid/.card)، وكل منتج إلو صفحة متل صفحة المنتج (#/wholesale/<id>) فيها معرض صور بيتقلّب بالسحب والأسهم والمصغّرات
  let WSI = null, WSI_AT = 0, WS_OWN = false, WS_DUPY = null, WS_KEEP = null; const WS_DIRTY = new Map();
  // (v771) صاحب المتجر: «الأسعار يلي كاتبها هيي سعرها عليي، حط زر زيادة نسبة مئوية (مثلاً 15%) وهاد السعر يلي بيظهر للزباين».
  // السيرفر بيبعت الأسعار بعد الزيادة (للتجار ولصاحب المتجر بالمتجر)، ولصاحب المتجر بس: cost = سعرو، وWS_MARK = النسبة
  let WS_MARK = 0, WS_HOLD = 0, WS_GSEC = [];
  // (v889) أرقام موديلات KO: التاجر بيوصلو رقم KO بس (x.model). ولصاحب المتجر: x.km = رقم KO، وx.model = الأساسي (أو أساسي القياس). wholesale:kom بالسيرفر
  const wsKo = (x) => x.km || (WS_OWN ? "" : x.model) || "", wsOg = (x, m) => (WS_OWN ? m || x.model || "" : "");
  const wsMd = (x, m) => [wsKo(x), wsOg(x, m)].filter(Boolean).join(" · "); // نص: «KO-2001 · 1234»
  const wsMdH = (x, m) => { const k = wsKo(x), o = wsOg(x, m), d = (t) => `<bdi dir="ltr">${esc(t)}</bdi>`; return k && o ? `${d(k)} <span class="wsx-bm">الأساسي ${d(o)}</span>` : k || o ? d(k || o) : ""; };
  const wsMdc = (t) => String(t || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s\-_.#]/g, "").toLowerCase(); // «ko 2001» = «KO-2001»
  const wsMds = (x) => [wsKo(x), wsOg(x), ...(WS_OWN ? (x.vars || []).map((v) => v && v.model) : [])].filter(Boolean); // كل أرقامو، للبحث
  const wsMarkC = (p) => (p == null || p === "" || !isFinite(+p) || !(WS_MARK > 0) ? p : Math.round(+p * (100 + WS_MARK) + 1e-7) / 100); // نفس wsMarkP بالسيرفر
  const wsMkTxt = () => (WS_MARK > 0 ? `+${+WS_MARK}% للتجار` : "بلا زيادة لهلق");
  const wsReMark = () => { // بعد ما تتغيّر النسبة: منحسب الأسعار من سعر صاحب المتجر (cost) بلا ما نستنّى السيرفر
    for (const x of WSI || []) {
      const c = x.cost != null ? x.cost : x.price;
      if (c != null && c !== "") { if (WS_MARK > 0) { x.cost = c; x.price = wsMarkC(c); } else { x.price = c; delete x.cost; } }
      if (Array.isArray(x.vars)) x.vars = x.vars.map((v) => { if (!v || v.price == null || v.price === "") return v; const vc = v.cost != null ? v.cost : v.price, o = { ...v, price: WS_MARK > 0 ? wsMarkC(vc) : vc }; if (WS_MARK > 0) o.cost = vc; else delete o.cost; return o; });
    }
    wsCartSync();
  };
  let WS_REGROUP = null;
  // بأي مجموعة المنتج: wa واتساب، np بلا سعر، ok تم التأكيد (لصاحب المتجر)، "" الكل
  // (v887) ليش المنتج لسا مو ظاهر للتجار (نفس wsWait بـ _worker.js، غيّر التنين سوا): read عم ينقرا · edit ناطر تعديل الصورة · price بلا سعر · box جاهز وناطر «انقل» · "" ظاهر
  const wsWt = (x) => (x.job && !x.rd ? "read" : !x.ed && (x.inbox || x.wa || x.job || x.jobE || x.edw) ? "edit" : !(wsMinPrice(x) > 0) ? "price" : x.inbox ? "box" : "");
  const wsTwinC = (x) => (x.nodup || String(x.model || "").trim() ? null : (WSI || []).find((o) => o.id !== x.id && !o.inbox && norm(o.name) === norm(x.name) && wsMinPrice(o) === wsMinPrice(x))); // بلا رقم موديل ومتلو موجود = يمكن مكرر (نفسها wsSame بالسيرفر)
  const WS_WT = { read: ["عم ينقرا الاسم والسعر من الصورة", "بيخلص لحالو بدقايق"], edit: ["ناطر تعديل الصورة", "افتح إيدج عالكمبيوتر وخلّي إضافة الصور شغّالة، وبيخلصو لحالهن وبيظهرو"], price: ["بلا سعر", "حط السعر وبيظهر فوراً"], box: ["بصندوق الواتساب", "اكبس «انقل للجملة» وبيظهر"] };
  const wsGrp = (x) => (x.inbox ? "wa" : wsMinPrice(x) == null ? "np" : WS_OWN && x.ok ? "ok" : "");
  const wsViewNow = () => { const m = curRoute().match(/^\/wholesale\/~([\w-]+)/), v = m ? m[1] : ""; return v === "dup" || /^sec-/.test(v) ? null : v; };
  // (14/12/2026) صاحب المتجر: «بقسم الجملة حط قسم للملابس، وأدوات الجيم، وكرة القدم، وكرة السلة، والملاكمة — إنت قسّمهن، والتصميم سهل وفخم».
  // التقسيم من اسم المنتج (أول قسم بينطبق بالترتيب)، وكل قسم إلو صفحة #/wholesale/~sec-<id>
  // (15/12/2026) صاحب المتجر: «حدّث الجملة لتصير موقع احترافي»: أيقونات SVG مرسومة بالكود بدل الإيموجي (DESIGN.md)، بنفس خط أيقونات الشريط تحت
  const WS_IC = {
    pkg: '<path d="M21 8 12 3 3 8l9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    wear: '<path d="M8 3 3.5 5.5 5 10l2.5-1V21h9V9l2.5 1 1.5-4.5L16 3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3Z"/>',
    gym: '<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>',
    foot: '<circle cx="12" cy="12" r="9"/><path d="m12 7.5 4 2.9-1.5 4.6h-5L8 10.4Z"/><path d="M12 7.5V3.2M16 10.4l4.2-1.3M14.5 15l2.6 3.6M9.5 15l-2.6 3.6M8 10.4 3.8 9.1"/>',
    basket: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/><path d="M5.6 5.6a9 9 0 0 1 0 12.8M18.4 5.6a9 9 0 0 0 0 12.8"/>',
    box: '<path d="M7 12V8.5A5.5 5.5 0 0 1 12.5 3h.5A5 5 0 0 1 18 8v5a5 5 0 0 1-5 5H9.5A2.5 2.5 0 0 1 7 15.5Z"/><path d="M7 12a2.5 2.5 0 0 1 0-5"/><path d="M8.5 18v3h8v-3.6M11 9.5h4"/>',
    swim: '<path d="M2 15c1.7 0 1.7-1.2 3.3-1.2S7 15 8.7 15s1.6-1.2 3.3-1.2 1.6 1.2 3.3 1.2 1.6-1.2 3.4-1.2S20.3 15 22 15M2 19.5c1.7 0 1.7-1.2 3.3-1.2s1.7 1.2 3.4 1.2 1.6-1.2 3.3-1.2 1.6 1.2 3.3 1.2 1.6-1.2 3.4-1.2 1.6 1.2 3.3 1.2"/><circle cx="16.5" cy="6" r="2"/><path d="m6 11.5 4.5-4 3 2.5"/>',
    misc: '<path d="m12 3 1.9 4.6 4.6 1.9-4.6 1.9L12 16l-1.9-4.6-4.6-1.9 4.6-1.9Z"/><path d="m19 15 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/>',
    np: '<path d="M3 12.2V4a1 1 0 0 1 1-1h8.2a1 1 0 0 1 .7.3l8.1 8.1a1 1 0 0 1 0 1.4l-8.2 8.2a1 1 0 0 1-1.4 0L3.3 12.9a1 1 0 0 1-.3-.7Z"/><circle cx="7.8" cy="7.8" r="1.6"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12.4 2.7 2.7 5.5-5.5"/>',
    wa: '<path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.2-4.3A8.5 8.5 0 1 1 21 12Z"/><path d="M9 10.5h6M9 13.5h4"/>',
    dup: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    wand: '<path d="m4 20 11-11"/><path d="m14 3.5.7 1.8 1.8.7-1.8.7L14 8.5l-.7-1.8-1.8-.7 1.8-.7ZM19 10l.5 1.2 1.2.5-1.2.5-.5 1.3-.5-1.3-1.2-.5 1.2-.5Z"/>',
    edit: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
    hash: '<path d="M9.5 3.5 7.5 20.5M16.5 3.5l-2 17M4.5 9h16M3.5 15h16"/>',
    move: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    more: '<circle cx="5.5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="18.5" cy="12" r="1.5" fill="currentColor"/>',
    pics: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8.5 9"/>',
    sort: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    go: '<path d="m14.5 6-6 6 6 6"/>',
    bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"/>',
    ruler: '<path d="M3 17 17 3l4 4L7 21Z"/><path d="m7.5 12.5 2 2M10.5 9.5l1.5 1.5M13.5 6.5l2 2"/>',
    racket: '<circle cx="9.5" cy="9.5" r="6.5"/><path d="m14.2 14.2 6.3 6.3"/><circle cx="19" cy="5" r="1.6"/>',
    fit: '<circle cx="12" cy="4.8" r="2"/><path d="M12 7.5v6M5.5 10.5 12 12l6.5-1.5M8.5 20.5l3.5-7 3.5 7M3 20.5h18"/>',
    bag: '<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2M3 13h18"/>',
    dart: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><path d="m13.5 10.5 6-6M17.5 4.5h2v2"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5.5H5.5a3 3 0 0 0 3 4.5M16 5.5h2.5a3 3 0 0 1-3 4.5M12 13v4M9 20.5h6M10 17h4v3.5h-4Z"/>',
    volley: '<circle cx="12" cy="12" r="9"/><path d="M12 3c2 3 2 6 0 9M12 12c3.5 0 6.5 1.5 8.4 4M12 12c-1.8 3-4.4 5-7.8 5.6M7.6 4.2C7 8 8.6 10.6 12 12M20.6 9.5c-3-1.6-6-1.4-8.6 2.5"/>',
    up: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    fire: '<path d="M12 21c-4 0-7-2.7-7-6.5 0-3 2-5.3 3.7-7 .4 2 1.6 3.3 2.8 3.8C11 8 12.5 5 15.5 3c-.3 3 1.2 5.2 2.4 6.7 1 1.3 1.6 2.8 1.6 4.4C19.5 18.3 16 21 12 21Z"/>',
    martial: '<path d="M3 9.5h18v3.5H3Z"/><rect x="9.6" y="8.2" width="4.8" height="6" rx="1.2"/><path d="m10.4 14.2-2.6 6.3M13.6 14.2l2.6 6.3"/>',
  };
  const wsIc = (k) => `<svg class="wsi" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${WS_IC[k] || ""}</svg>`;
  // «قبل 3 ساعات» بدل التاريخ الطويل (التاريخ الكامل بيطلع لما توقف عليه)
  const wsN = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`);
  const wsAgo = (t) => { const m = (Date.now() - t) / 60000; if (m < 2) return "هلق"; if (m < 59.5) return "قبل " + wsN(Math.round(m), "دقيقة", "دقيقتين", "دقايق", "دقيقة"); const h = m / 60; if (h < 23.5) return "قبل " + wsN(Math.round(h), "ساعة", "ساعتين", "ساعات", "ساعة"); const d = Math.floor(h / 24); if (d < 2) return "مبارح"; if (d < 30) return "قبل " + wsN(d, "يوم", "يومين", "أيام", "يوم"); try { return new Date(t).toLocaleDateString("ar-SY-u-nu-latn", { day: "numeric", month: "long" }); } catch { return ""; } };
  // ترتيب منتجات الجملة (بينحفظ بالجهاز): الأحدث، الأرخص، الأغلى، الاسم
  let WS_SORT = (() => { try { return localStorage.getItem("ko_wssort") || "new"; } catch { return "new"; } })();
  const wsSortL = (L) => { if (WS_SORT === "new") return L; const a = L.slice();
    if (WS_SORT === "name") return a.sort((p, q) => String(p.name || "").localeCompare(String(q.name || ""), "ar"));
    return a.sort((p, q) => { const A = wsMinPrice(p), B = wsMinPrice(q); if (A == null && B == null) return 0; if (A == null) return 1; if (B == null) return -1; return WS_SORT === "low" ? A - B : B - A; }); };
  // (15/12/2026) صاحب المتجر: «في كتير أقسام مو حاطتها: قسم مضارب بينغ بونغ، قسم ألبسة كرة القدم، وفي كتير شغلات… مو ضروري أنا قلّك».
  // صار في أقسام رئيسية، وكل قسم جوّاه أقسام فرعية (subs: [المعرّف، الاسم، الاسم القصير للبطاقة]). انبنت من أسماء كل منتجات الجملة (666 منتج):
  // كرة القدم 191 (أحذية، ألبسة، كرات، حراسة المرمى، تدريب، إكسسوارات)، الجيم 125، السباحة 80، الملاكمة 58، الملابس 47، تنس وبينغ بونغ 40…
  // وبس 6 منتجات ما إلها قسم (منوعات). أي نوع جديد: زيد قاعدة بـ WS_RULES بمكانها الصح (الترتيب مهم: أول قاعدة بتنطبق بتربح)
  const WS_SECS = [
    { id: "foot", name: "كرة القدم", icon: "foot", subs: [["shoes", "أحذية كرة القدم", "أحذية"], ["kits", "ألبسة كرة القدم", "ألبسة"], ["balls", "كرات القدم", "كرات"], ["gk", "حراسة المرمى", "حراسة مرمى"], ["train", "تدريب وملاعب", "تدريب"], ["acc", "إكسسوارات وتحكيم", "إكسسوارات"]] },
    { id: "gym", name: "أدوات الجيم", icon: "gym", subs: [["weights", "أوزان ودمبلز", "أوزان"], ["machines", "أجهزة وبنشات", "أجهزة"], ["bands", "مطاط ومقاومة", "مقاومة"], ["grip", "تقوية القبضة", "قبضات"], ["supports", "أحزمة ومشدات", "أحزمة"], ["gloves", "قفازات الجيم", "قفازات"], ["ropes", "حبال القفز", "حبال"]] },
    { id: "swim", name: "السباحة", icon: "swim", subs: [["wear", "ملابس السباحة", "ملابس"], ["goggles", "نظارات وطواقي", "نظارات"], ["float", "عوامات وتعليم السباحة", "عوامات"], ["fins", "زعانف وكفوف", "زعانف"]] },
    { id: "box", name: "الملاكمة", icon: "box", subs: [["gloves", "قفازات الملاكمة", "قفازات"], ["bags", "أكياس وأهداف", "أكياس"], ["guards", "الحمايات", "حمايات"], ["wraps", "أربطة ولفافات", "أربطة"], ["wear", "ملابس الملاكمة", "ملابس"]] },
    { id: "wear", name: "الملابس الرياضية", icon: "wear", subs: [["sets", "أطقم وبدلات", "أطقم"], ["tops", "تيشرتات وكنزات", "تيشرتات"], ["bottoms", "شورتات وفيزون", "شورتات"], ["socks", "جوارب وعصابات", "جوارب"], ["shoes", "أحذية رياضية", "أحذية"]] },
    { id: "racket", name: "تنس وبينغ بونغ", icon: "racket", subs: [["tt", "تنس الطاولة (بينغ بونغ)", "بينغ بونغ"], ["tennis", "التنس الأرضي", "تنس"], ["badm", "الريشة الطائرة", "ريشة"]] },
    { id: "fit", name: "اليوغا واللياقة", icon: "fit", subs: [["yoga", "يوغا وبيلاتس", "يوغا"], ["balance", "توازن ورشاقة", "توازن"], ["recovery", "مساج واستشفاء", "مساج"]] },
    { id: "bags", name: "شنط وإكسسوارات", icon: "bag", subs: [["bags", "الشنط", "شنط"], ["bottles", "مطرات وشيكر", "مطرات"], ["towels", "المناشف", "مناشف"], ["tools", "ساعات وأدوات", "ساعات"]] },
    { id: "basket", name: "كرة السلة", icon: "basket", subs: [["balls", "كرات السلة", "كرات"], ["hoops", "شبكات ولوازم", "شبكات"]] },
    { id: "martial", name: "الفنون القتالية", icon: "martial", subs: [["suits", "بدلات وأحزمة", "بدلات"], ["gear", "حمايات وأدوات", "أدوات"]] },
    { id: "games", name: "ألعاب وتزلج", icon: "dart", subs: [["darts", "الدارتس", "دارتس"], ["skate", "التزلج والسكوتر", "تزلج"], ["other", "ألعاب تانية", "ألعاب"]] },
    { id: "trophy", name: "كؤوس وميداليات", icon: "trophy", subs: [] },
    { id: "volley", name: "الطائرة وكرة اليد", icon: "volley", subs: [] },
    { id: "misc", name: "منوعات", icon: "misc", subs: [] },
  ];
  const WS_SEC_ORDER = WS_SECS.map((c) => c.id); // ترتيب العرض
  const WS_B = "(?:^|[\\s\\-/(])"; // بداية كلمة (مشان «تنس» ما تلقط «فتنس»)
  const WS_CLUB = "نادي|منتخب|[أا]ندية|ريال|برشلونة|مانشستر|بايرن|باريس|سان جيرمان|ميلان|[إا]نتر|يوفنتوس|ليفربول|[أا]رسنال|تشيلسي|توتنهام|دورتموند|[أا]تلتيكو|البرازيل|الارجنتين|الأرجنتين|فرنسا|[أا]لمانيا|[إا]سبانيا|البرتغال|[إا]يطاليا|سوريا|المغرب|رونالد|ميسي|نيمار|مبابي|كرة (ال)?قدم";
  // قواعد التقسيم بالترتيب (القسم_الفرعي): الكلمات المميّزة أول، والعامة بالآخر
  const WS_RULES = [
    ["trophy_all", /كأس|كاس |ميدالي|الحذاء الذهبي|الكف الذهبي|مجسم|درع|تكريم/],
    ["games_darts", /دارت|درتس|سهام/], ["games_skate", /تزلج|سكوتر|سكيت/], ["games_other", /بلياردو|ترامبولين|نطاط/],
    ["racket_tt", /تنس (ال)?طاولة|طاولة تنس|بين ?بونغ|بينغ|بينج|شبك طاولة|stiga/i], ["racket_badm", /ريشة|بادمنتون|badminton/i], ["racket_tennis", new RegExp(WS_B + "(تنس|بيكل|بادل|padel)", "i")],
    ["swim_fins", /زعانف|[كک]ف(وف)? سباحة/], ["swim_goggles", /نظار|طاقية سباحة|طواقي|ملقط (ال)?[أا]نف|سدادات/], ["swim_float", /دولاب سباحة|عوام|بلالين|بوري|لوح سباحة|فرشة سباحة|حزام (سباحة|تعلم)|كرت سباحة|سترة نجاة/], ["swim_wear", /سباحة|مايو|بوركيني|شرعي/],
    ["martial_gear", /ننشا|نونشا|مضرب تاي|[كک]ف [كک]ار|واقي (تاي|كار)/], ["martial_suits", /تايكو|تايكوا|كاراتي|[كک]ارتي|جودو|مصارعة|بدلة (تاي|كار|جود)|لباس كار/],
    ["box_wraps", /لفاف|بنداج|باندج|بنادج|[أا]ربطة ملاكمة|رباط ملاكمة/], ["box_wear", /شورت (مواي|كيك|ملاكمة)|شروال|بنطال كيك|مواي/],
    ["box_guards", /واقي(ة)? (ال)?[أا]?سنان|واقية سنان|ميوث|خوذة|واقية (را|ر[أا])س|واق(ي)? فخذ|واقي قصبة قدم|^حمايات$/],
    ["box_bags", /كيس|[أا]كياس|نجاصة|كرة سرعة|كرة ملاكمة|طابة (ملاكمة|سرعة)|كرات ملاكمة|كربة|بوكس|جهاز ملاكمة|تيكي?ت|ميتس|مخدة|وسادة ركل|ركلات|مطاطة? ملاكمة/],
    ["box_gloves", /(^|\s)[كک]ف(\s|$)|[كک]فوف ملاكمة|قفاز(ات)? (ملاكمة|قتال|mma)/i],
    ["bags_bags", /حقيب|شنت|شنط/], ["bags_towels", /منشف|مناشف|بشكير/], ["bags_bottles", /مطرة|زمزمية|شيكر|شكر بروتين|قنينة|غرشة/], ["bags_tools", /ساعة|ميزان|شريط قياس|^منفاخ/],
    ["basket_balls", /^(كرة|طابة|كرات)( كرة)? (ال)?سلة/], ["basket_hoops", /سلة/], ["volley_all", /طائرة|هاند|(كرة|طابة) (ال)?يد/],
    ["foot_shoes", /(حذاء|[أا]حذية|بوط|سبادين).*(كرة (ال)?قدم|تارتان)|(كرة (ال)?قدم|تارتان).*(حذاء|[أا]حذية)/], ["foot_gk", /حارس|حراسة/], ["foot_balls", /^(كرة|طابة|كرات)( كرة)? (ال)?قدم/],
    ["foot_train", /مرمى|قمع|سلم رشاقة|حواجز|[أا]علام|رايات|شبكة مرتدة|هدف تدريب|جدار تدريب|شبكة تدريب|لوحة (خطة|تكتيك|مدرب)|[أا]قواس/],
    ["foot_kits", new RegExp(`(قميص|قمصان|كنزة|طقم|شورت|بدلة|جاكيت|جوارب).*(${WS_CLUB})|طقم (تدريب|[إا]حماء)|جوارب كرة`)], ["foot_acc", /شارة|صفار|حكم|واقي (ال)?ساق|قصبة|كفات حماية|شبك طابة|للكر|كيس كرات|مشبك/],
    ["wear_shoes", /حذاء|[أا]حذية|جزمة|بوط/], ["wear_socks", /جوارب|جرابات|جراب|عصاب|عصبة/], ["wear_sets", /طقم|بدلة|بيجام|جاكيت|سترة|مجموعة (فيزون|صاندو|seamless|ثلاث|رياضية)/i], ["wear_bottoms", /شورت|فيزون|سكليس|بنطال|ليغنز/], ["wear_tops", /قميص|قمصان|كنزة|بلوزة|تيشرت|تي شيرت|بضي|علاقي/],
    ["fit_yoga", /يوغا|يوجا|بلاتيس|بيلاتس|بلوك|حلقات (لياقة|تمارين)/], ["fit_recovery", /(^|\s)رول(\s|$)|رولر|فوم|معالجة|مساج|جهاز تنفس/], ["fit_balance", /توازن|تويست|قرص (تمارين|تدريب)|حاجز قفز|عصا (تمارين|تدريب)/],
    ["gym_weights", /دمبل|دامبل|دنبل|منخل|بار (حديد|وزن|رفع)|^بار|[أا]قراص|طارة|كيتل|[أا]ثقال معصم|تقالة|وصلة|كرة طبية|مجموعة التدريب/], ["gym_bands", /مقاومة|مطاط|trx|عازل/i], ["gym_gloves", /قفاز|كفوف جيم/], ["gym_ropes", /حبل (قفز|نط|لياقة|نلعب)|حبلة/],
    ["gym_grip", /قبض|مقبض|مقابض|مقبيض|حلقة تقوية|جهاز (ذراع|توسيع)|twister|توسيع|[أا]صابع/i], ["gym_machines", /جهاز|حهاز|عقلة|عقبة|بنش|بنص|دولاب|عجل|لوحة تمارين|قضبان|[أا]داة|بكرة|ترايسيبس|حمالة تمارين/],
    ["gym_supports", /حزام|حزمة|مشد|دعم (ال)?ركبة|كوع|حمالة|حمالات|[أا]ربطة|[أا]حزمة|سترابس/],
  ];
  const WS_CATC = new WeakMap(); // التقسيم محفوظ لكل منتج (بيتحسب من جديد إذا تغيّر الاسم)
  const wsCat = (x) => { const n = String((x && x.name) || "").replace(/[ً-ْـ]/g, "").replace(/\s+/g, " ").trim(), c = WS_CATC.get(x); if (c && c.n === n) return c.k;
    let k = "misc_other"; for (const [id, re] of WS_RULES) if (re.test(n)) { k = id; break; } if (x && typeof x === "object") WS_CATC.set(x, { n, k }); return k; };
  const wsSec = (x) => wsCat(x).split("_")[0];
  const wsSubOf = (x) => wsCat(x).split("_")[1] || "";
  const wsSecOf = (id) => WS_SECS.find((c) => c.id === id);
  const wsSubName = (sec, sub) => { const r = sec && sub ? (sec.subs || []).find((q) => q[0] === sub) : null; return r ? r[1] : ""; };
  const WS_VIEWS = { wait: "لسا ما ظهرت", wa: "صور الواتساب", np: "بلا سعر", ok: "تم التأكيد", dup: "المنتجات المكررة", trash: "المحذوف" };
  const WS_VIEW_IC = { wait: "clock", wa: "wa", np: "np", ok: "ok", dup: "dup", trash: "trash" };
  // «🗑 المحذوف» (لصاحب المتجر): يلي انحذف من الجملة بيضل يومين، و«↩ رجّعو» بترجّعو
  async function wsTrash(g) {
    const H = { authorization: "Bearer " + ((acct() || {}).token || "") };
    app.onclick = async (e) => { const b = e.target.closest("[data-wsrest]"); if (!b) return; b.disabled = true;
      try { const r = await fetch("/api/wholesale/own", { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ id: b.dataset.wsrest, act: "restore" }) });
        const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "ما زبط");
        WSI = null; WS_KEEP = null; toast("↩ رجع المنتج للجملة"); const c = b.closest("article"); c.outerHTML = `<article class="card wsx-card wsx-gone" style="min-height:${c.offsetHeight}px"><b>↩ رجع للجملة</b></article>`;
      } catch (err) { b.disabled = false; toast("ما زبط: " + esc(err.message)); } };
    const r = await fetch("/api/wholesale/trash", { headers: H }).catch(() => null), j = r && r.ok ? await r.json().catch(() => ({})) : null;
    if (!app.contains(g)) return;
    if (!j) { g.innerHTML = `<div class="empty"><b>ما قدرنا نجيب المحذوف</b>جرّب كمان مرة.</div>`; return; }
    const L = j.items || [];
    g.innerHTML = L.length ? L.map(({ x, at }) => `<article class="card wsx-card wsx-tr"><img src="${esc(imgW(x.img, 360))}" alt="" loading="lazy" decoding="async"><div class="wsx-trb"><b>${esc(x.name || "منتج")}</b>${wsMd(x) ? `<small>${wsMdH(x)}</small>` : ""}<small>بينمسح نهائياً بعد ${Math.max(1, Math.ceil((+at + 48 * 3600e3 - Date.now()) / 3600e3))} ساعة</small><button type="button" class="wsx-ob okb" data-wsrest="${esc(x.id)}">${wsIc("undo")}<span>رجّعو للجملة</span></button></div></article>`).join("")
      : `<div class="empty"><b>ما في شي محذوف</b>أي منتج بتحذفو بيضل هون يومين، وبترجّعو بكبسة.</div>`;
  }
  const wsBorn = (x) => +x.waAt || Date.parse(x.at || "") || parseInt(String(x.id).slice(1, 9), 36) || 0;
  // (v887) صفحة «لسا ما ظهرت»: كم منتج بكل سبب وشو بينعمل، ومفتاح «الجاهز من الواتساب بينزل لحالو»
  function wsWaitH(L) {
    const n = {}; for (const x of L) { const k = wsWt(x); n[k] = (n[k] || 0) + 1; }
    return `${["edit", "read", "price", "box"].filter((k) => n[k]).map((k) => `<div class="wsx-wtr"><b>${n[k]}</b><span>${WS_WT[k][0]}<small>${WS_WT[k][1]}</small></span></div>`).join("")}<label class="wsx-wtr"><input type="checkbox" data-wsx-pub${WS_PUB ? " checked" : ""}><span>الجاهز من صور الواتساب بينزل للجملة لحالو<small>صورتو معدّلة وإلو اسم وسعر. إذا طفيتو، بيستنى كبسة «انقل»</small></span></label>`;
  }
  // (v890) صور الواتساب يلي انحسبت مكررة (wsRejAdd بالسيرفر): الجديدة جنب المنتج يلي شبّهناها فيه، وبيضيف الغلط بكبسة. بتنجاب لما تفتح الصفحة
  const WS_RJ = { same: "نفس المنتج، والصورة تانية", model: "نفس رقم الموديل", twin: "نفس الاسم والسعر والشكل", side: "انضافت صورة تانية لنفس المنتج", del: "متل منتج حذفتو قبل" };
  async function wsRej() {
    const b = app.querySelector("[data-wsx-rej]"); if (!b) return; let j; try { j = await wsOwnPost({ act: "rejs" }); } catch { return; } if (!b.isConnected) return;
    const im = (u, t) => `<figure><img src="${esc(imgW(u, 240))}" alt="" loading="lazy" decoding="async"><figcaption>${t}</figcaption></figure>`;
    const row = (r) => `<div class="wsx-rjr" data-rji="${esc(r.i)}">${im(r.u, "الجديدة")}${r.o && r.o.im ? im(r.o.im, "الموجودة") : ""}<div><b>${WS_RJ[r.w] || "مكررة"}</b><small>${r.o ? esc(r.o.n || "منتج") + (r.o.km || r.o.m ? ` · ${wsMdH({ km: r.o.km, model: r.o.m })}` : "") : r.n ? esc(r.n) : ""}</small><small><bdi dir="ltr">${new Date(r.at).toLocaleString("en-GB", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</bdi></small><button type="button" class="wsx-ob okb" data-rj="rejadd"><span>${r.w === "side" ? "منتج لحالو، ضيفو" : "مو مكررة، ضيفها"}</span></button><button type="button" class="wsx-ob" data-rj="rejno"><span>${r.w === "side" ? "تمام" : "مكررة، شيلها"}</span></button></div></div>`;
    const box = (L, t, s, k) => (L.length ? `<details class="wsx-rj"><summary class="wsx-wtr"><b>${L.length}</b><span>${t}<small>${s}</small></span></summary>${L.map(row).join("")}<button type="button" class="wsx-ob" data-rj="*" data-k="${k}"><span>شيل الكل من هالقائمة</span></button></details>` : "");
    b.innerHTML = box(j.L.filter((r) => r.w !== "side"), "صور وصلت من الواتساب وانحسبت مكررة", "اكبس لتشوفهن. إذا في وحدة منتج جديد، ضيفها بكبسة", "dup") + box(j.L.filter((r) => r.w === "side"), "صور انضافت لمنتج موجود (قدّام وورا)", "إذا في وحدة منتج لحالو، افصلها بكبسة", "side");
  }
  document.addEventListener("click", async (e) => {
    const t = e.target.closest && e.target.closest("[data-rj]"); if (!t || t.disabled) return; const r = t.closest("[data-rji]"), d = t.closest("details"), all = t.dataset.rj === "*"; if (all && !confirm("شيل كل الصور من هالقائمة؟ المنتجات الموجودة ما بيصير عليها شي.")) return;
    t.disabled = true; try { await wsOwnPost(all ? { act: "rejno", i: "*", k: t.dataset.k } : { act: t.dataset.rj, i: r.dataset.rji }); if (t.dataset.rj === "rejadd") { toast("✅ انضافت، وعم تتجهّز"); WS_KEEP = null; wsFetch(true).then(() => /~wait$/.test(curRoute()) && wholesalePage("~wait").catch(wsOops)); } else if (all) wsRej(); else { r.remove(); const c = d.querySelector("summary b"); if (c) c.textContent = Math.max(0, +c.textContent - 1); if (c && c.textContent === "0") d.remove(); } } catch (er) { t.disabled = false; toast("ما زبط: " + esc(er.message)); }
  });
  document.addEventListener("change", async (e) => {
    const t = e.target.closest && e.target.closest("[data-wsx-pub]"); if (!t) return; t.disabled = true;
    try { const j = await wsOwnPost({ act: "pub", on: t.checked }); WS_PUB = j.on; toast(j.on ? (j.n ? `✅ نزل ${j.n} للجملة` : "✅ الجاهز بينزل لحالو") : "بيستنى كبسة «انقل»"); if (j.n) { WS_KEEP = null; wsFetch(true).then(() => /~wait$/.test(curRoute()) && wholesalePage("~wait").catch(wsOops)); } } catch (er) { t.checked = !t.checked; toast("ما زبط: " + esc(er.message)); } t.disabled = false;
  });
  const WS_GRP_TXT = { np: "انتقل لـ «بلا سعر»", ok: "انتقل لـ «تم التأكيد»", "": "رجع لكل المنتجات", wa: "بصور الواتساب" };
  addEventListener("popstate", () => { let wb = null; try { wb = sessionStorage.getItem("ko_wsback"); } catch {} if (!wb && !/^\/wholesale/.test(curRoute())) WS_KEEP = null; }, true); addEventListener("hashchange", () => { if (!/^\/wholesale/.test(curRoute())) WS_KEEP = null; }, true); const WS_PH = new Map(); // (v526) بصمات صور المكرر. (v527) «ليش كل مرة بيعمل سكان؟»: محفوظة بالجهاز، فبتنحسب مرة وحدة لكل صورة
  let wsPhLoaded = false; const wsPhLoad = () => { if (wsPhLoaded) return; wsPhLoaded = true; // (v530) بتنقرا بس لما تفتح المكرر، مو مع كل فتحة للموقع
    try { const o = JSON.parse(localStorage.getItem("ko_wsph") || "{}"); for (const [u, h] of Object.entries(o)) WS_PH.set(u, h ? [...h].flatMap((c) => { const v = parseInt(c, 16); return [v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1]; }) : null); } catch {} };
  const wsPhSave = () => { try { const o = {}; for (const [u, b] of WS_PH) o[u] = b ? b.reduce((a, _, i) => (i % 4 ? a : a + ((b[i] << 3) | (b[i + 1] << 2) | (b[i + 2] << 1) | b[i + 3]).toString(16)), "") : ""; localStorage.setItem("ko_wsph", JSON.stringify(o)); } catch {} };
  window.addEventListener("hashchange", () => { try { if (sessionStorage.getItem("ko_wsdup") === "1" && /^#?\/?wholesale\/./.test(location.hash.replace(/^#/, ""))) WS_DUPY = WS_DUPY ?? window.scrollY; } catch {} }, true);
  // ---------- (v887) الجملة ما بتوقف أبداً ----------
  // صاحب المتجر 29/12/2026: «لما صار رفع الموقع وقفت الجملة وما عاد أظهر شي، لازم ما توقف نهائياً أثناء الرفع أو التعديل».
  // آخر قائمة سليمة محفوظة بجهازو (مخزن ko-ws، لحسابو بس، وبتنمسح لما يطلع من الحساب أو ما يعود مسموحلو). الصفحة بتفتح منها فوراً، والجديد بيوصل وراها وبيتبدّل بمحلو.
  // السيرفر ما جاوب، أو الموقع عم ينرفع، أو النت قطع؟ الجملة بتضل ظاهرة، ومنضل نجرّب لحالنا لحد ما يرجع
  const WSK = "ko-ws", wsCk = () => "/~ws/" + (((acct() || {}).account || {}).phone || "x") + (VM === "c" ? "/t" : "/o");
  let WS_NET = null, WS_TRY = 0, WS_RT = 0, WS_FT = 0, WS_TXT = "", WS_OLD = 0, WS_SKIP = 0, WS_PUB = true, WS_PT = 0, WS_CHG = new Set();
  const wsKeep = async (t) => { try { const c = await caches.open(WSK), me = wsCk(); for (const r of await c.keys()) if (new URL(r.url).pathname.split("/")[2] !== me.split("/")[2]) await c.delete(r); await c.put(me, new Response(t, { headers: { "content-type": "application/json", "x-at": String(Date.now()) } })); } catch {} };
  const wsSaved = async () => { try { const r = await (await caches.open(WSK)).match(wsCk()); if (!r) return null; const t = await r.text(), j = JSON.parse(t); return Array.isArray(j.items) && j.items.length ? [j, t, +r.headers.get("x-at") || 0] : null; } catch { return null; } };
  // كود الجملة (النسخة الكاملة) كمان لازم يكون بالجهاز من أول زيارة: أول فتحة بتصير قبل ما يشتغل sw.js، فما كان ينحفظ إلا بتاني زيارة
  let wsFiled = 0; const wsFiles = async () => { if (wsFiled++ || !("serviceWorker" in navigator)) return; try { const c = await caches.open("ko-assets"); for (const el of document.querySelectorAll('script[src*="/assets/store.full.js"],link[href*="/assets/store.full.css"]')) { const u = (el.src || el.href).replace(/&r=\d+$/, ""); if (!(await c.match(u))) { const r = await fetch(u); if (r.ok && !/no-store/.test(r.headers.get("cache-control") || "")) await c.put(u, r); } } } catch {} };
  // صاحب المتجر إلو شكلين (متل التاجر من الرئيسية، وكامل من حسابو): الشكل التاني كمان بينحفظ، لحتى يفتح التنين وقت الرفع
  const wsOther = async () => { try { const k = wsCk(), o = k.replace(/.$/, k.endsWith("/t") ? "o" : "t"), c = await caches.open(WSK), h = await c.match(o); if (h && Date.now() - (+h.headers.get("x-at") || 0) < 15 * 60e3) return; const A1 = acct(), r = await fetch("/api/wholesale" + (o.endsWith("/t") ? "?as=t" : ""), { credentials: "same-origin", cache: "no-store", headers: { authorization: "Bearer " + A1.token } }); if (!r.ok) return; const t = await r.text(); if (Array.isArray(JSON.parse(t).items)) await c.put(o, new Response(t, { headers: { "content-type": "application/json", "x-at": String(Date.now()) } })); } catch {} };
  const wsForget = () => { try { caches.delete(WSK).catch(() => {}); } catch {} };
  function wsTake(j, t, at) { // المنتج يلي معروض هلق بيضل نفسو (بيتحدّث من جوّا)، فالبطاقات والأزرار المفتوحة بتضل شغّالة. WS_CHG = يلي تغيّرو
    const was = new Map((WSI || []).map((x) => [x.id, x]));
    WSI = j.items.map((x) => { const o = was.get(x.id); if (!o) { if (was.size) WS_CHG.add(x.id); return x; } if (JSON.stringify(o) !== JSON.stringify(x)) { WS_CHG.add(x.id); for (const k of Object.keys(o)) if (!(k in x)) delete o[k]; Object.assign(o, x); } return o; });
    if (was.size) { const nw = new Set(j.items.map((x) => x.id)); for (const k of was.keys()) if (!nw.has(k)) WS_CHG.add(k); }
    WS_OWN = !!j.own; WSI_AT = at; WS_TXT = t; WS_MARK = WS_OWN ? +j.markup || 0 : 0; WS_PUB = j.pub !== false;
    const o0 = JSON.stringify([WS_OFF, WS_LOYAL]); // n: (v891) النسخة المحفوظة من قبل فيها درجات الخصم القديمة، فما مناخدها منها
    if (j.offers && (at || j.offers.n)) { WS_OFF = j.offers; store.set("ko_wsoff2", WS_OFF); } if (j.loyal) { WS_LOYAL = j.loyal; store.set("ko_wsloyal", WS_LOYAL); } if (JSON.stringify([WS_OFF, WS_LOYAL]) !== o0) WS_OFC = 1; WS_SOLD = j.sold || {}; WS_GSEC = j.secs || []; if (Array.isArray(j.bundles)) { WS_BUN = j.bundles; store.set("ko_wsbun", WS_BUN); }
  }
  function wsNet() { // طلب واحد بنفس الوقت: [القائمة، النص]، أو false = مو مسموح (رفضين ورا بعض، مو رفض عابر)، أو null = ما جاوب
    if (WS_NET && WS_NET.vm === VM) return WS_NET.p; const vm = VM, o = { vm };
    const one = async () => { const A1 = acct(), c = new AbortController(), k = setTimeout(() => c.abort(), 120000);
      try { const r = await fetch("/api/wholesale" + (vm === "c" ? "?as=t" : ""), { credentials: "same-origin", cache: "no-store", signal: c.signal, headers: A1 && A1.token ? { authorization: "Bearer " + A1.token } : {} });
        if (r.status === 403 || r.status === 401) { const j = await r.json().catch(() => null); return j && j.error ? false : null; } /* رفض بلا كلام منا (حماية Cloudflare مثلاً) = ما جاوب */ if (!r.ok) return null; const t = await r.text(), j = JSON.parse(t); return Array.isArray(j.items) ? [j, t] : null; } catch { return null; } finally { clearTimeout(k); } };
    o.p = (async () => { let r = await one(); if (r === false) { await new Promise((ok) => setTimeout(ok, 1500)); r = await one(); } return r; })().finally(() => { if (WS_NET === o) WS_NET = null; });
    WS_NET = o; return o.p;
  }
  function wsGot(r, vm) { // true = وصل، false = ما عاد مسموح، null = ما جاوب (منرجع نجرّب لحالنا)
    if (vm !== VM) return null; if (r === false) { WSI = null; WSI_AT = 0; WS_OLD = 0; wsForget(); return false; } if (!r) { wsAgain(); return null; }
    clearTimeout(WS_RT); WS_TRY = 0; WS_OLD = 0; const same = r[1] === WS_TXT; if (same && WSI) WSI_AT = Date.now(); else wsTake(r[0], r[1], Date.now()); wsKeep(r[1]); wsLate(); setTimeout(wsFiles, 3000); if (koOwnRaw()) setTimeout(wsOther, 6000); return true;
  }
  const wsOnIt = () => /^\/(wholesale|cart)/.test(curRoute()), wsOut = () => { if (/^\/wholesale/.test(curRoute())) location.replace("#/account"); };
  function wsAgain() {
    clearTimeout(WS_RT); const n = WS_TRY++; wsLate();
    WS_RT = setTimeout(async () => { if (!wsOnIt()) { WS_TRY = 0; return; } if (document.hidden) { WS_TRY = Math.max(1, WS_TRY - 1); return wsAgain(); } const vm = VM, x = wsGot(await wsNet(), vm); if (x) wsFresh(); else if (x === false) wsOut(); }, [1500, 2500, 4000, 7000, 12000][Math.min(n, 4)]);
  }
  addEventListener("online", () => { if (WS_TRY && wsOnIt()) { clearTimeout(WS_RT); WS_TRY = 1; wsNet().then((r) => { const x = wsGot(r, VM); if (x) wsFresh(); }); } });
  const wsLate = () => { // سطر صغير بس إذا طوّل (أكتر من 8 ثواني): الأسعار يلي قدامو من آخر نسخة
    const w = app.querySelector(".wsx .wsx-grid"), b = app.querySelector(".wsx-late"), on = WS_TRY > 2 && !!(WSI && WSI.length); if (!on || !w) { if (b) b.remove(); return; }
    if (!b) w.insertAdjacentHTML("beforebegin", `<div class="wsx-late" role="status">${wsIc("clock")}<span>النت ضعيف أو الموقع عم يتحدّث. هي آخر نسخة محفوظة${WS_OLD ? ` (${wsAgo(WS_OLD)})` : ""}، وبتتحدّث لحالها.</span></div>`);
  };
  async function wsFetch(force, need) { // بيرجّع المنتجات، أو null إذا ما زبط وما في نسخة، أو false إذا الرقم مو مسموح. need = رقم منتج لازم يكون بالقائمة
    if (WS_SKIP) { WS_SKIP = 0; if (WSI) return WSI; }
    if (!force && WSI && Date.now() - WSI_AT < 60000) return WSI;
    if (WSI && Date.now() < WS_HOLD) return WSI; // (v771) لحظة بعد تغيير زيادة الأسعار
    const vm = VM, net = wsNet().then((r) => wsGot(r, vm)), has = () => !!(WSI && WSI.length && (!need || WSI.some((o) => o.id === need)));
    if (!WSI) { const s = await wsSaved(); if (s && vm === VM && !WSI) { wsTake(s[0], s[1], 0); WS_OLD = s[2]; WS_CHG.clear(); } }
    if (has()) { // في نسخة: منستنى السيرفر شوي بس، وإذا طوّل بتنعرض والجديد بيتبدّل لحالو
      const r = await Promise.race([net, new Promise((ok) => setTimeout(ok, 700, "late"))]); if (r === false) return false; if (vm !== VM) return wsFetch(true, need);
      if (r !== true) net.then((x) => { if (x) wsFresh(); else if (x === false) wsOut(); }); else WS_CHG.clear();
      return WSI;
    }
    let r = await net; for (let i = 0; r === null && i < 3 && vm === VM && !has(); i++) { await new Promise((ok) => setTimeout(ok, [1200, 2500, 4000][i])); if (has()) break; r = wsGot(await wsNet(), vm); }
    if (vm !== VM) return wsFetch(true, need); WS_CHG.clear(); return r === false ? false : WSI || null;
  }
  // وصل الجديد بعد ما انعرضت النسخة: منبدّل يلي تغيّر بمحلو، بلا ما تنرسم الصفحة من جديد تحت إيد حدا عم ينزّل أو يكتب
  function wsFresh() {
    clearTimeout(WS_FT); const a = curRoute(); if (/^\/cart/.test(a)) { WS_CHG.clear(); if (wsCartSync() || WS_OFC) cartView(); return; } if (!/^\/wholesale/.test(a)) { WS_CHG.clear(); WS_KEEP = null; return; }
    const f = document.activeElement, g = app.querySelector("[data-wsx]"), pid = (a.match(/^\/wholesale\/([^~].*)$/) || [])[1], bare = pid ? !app.querySelector("[data-wsi]") : g && !g.querySelector(".wsx-card");
    if ((!bare && !WS_CHG.size) || /~trash$/.test(a)) { WS_CHG.clear(); return; }
    if (!bare && (Date.now() - lastAct < 1200 || document.querySelector("[data-sheet]") || (f && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)))) { WS_FT = setTimeout(wsFresh, 900); return; }
    WS_KEEP = null; const C = WS_CHG; WS_CHG = new Set();
    if (/~quick$/.test(a)) { if (![...app.querySelectorAll("[data-wsq]")].some((i) => +i.value)) { WS_SKIP = 1; wsQuick().finally(() => (WS_SKIP = 0)); } return; }
    if (pid) { if (bare || (C.has(pid) && lastAct < WS_PT)) { WS_SKIP = 1; const y = scrollY; wsProduct(decodeURIComponent(pid)).catch(wsOops).finally(() => { WS_SKIP = 0; scrollTo(0, y); }); } return; } // بلّش يختار؟ ما منعيد الرسم: المنتج نفسو تحدّث من جوّا، فالسعر الجديد بيطلع مع أول كبسة
    if (bare || (scrollY < 500 && !(app.querySelector("[data-wsx-q]") || {}).value)) { WS_SKIP = 1; const y = scrollY; wholesalePage(a.split("/")[2] || "").catch(wsOops).finally(() => { WS_SKIP = 0; scrollTo(0, y); }); return; }
    for (const c of app.querySelectorAll(".wsx-card[data-pid]")) if (C.has(c.dataset.pid)) { const x = WSI.find((o) => o.id === c.dataset.pid); c.outerHTML = x ? wsCard(x) : `<article class="card wsx-card wsx-gone" style="min-height:${c.offsetHeight}px"><b>ما عاد موجود بالجملة</b></article>`; }
    if (WS_REGROUP) WS_REGROUP();
  }
  // غلط بالكود وقت الرسم (نسخة محفوظة غريبة مثلاً): منمسحها ومنفتح من جديد مرة، بدل صفحة فاضية
  function wsOops(e) {
    try { console.error("[ws]", e); } catch {} if (!/^\/wholesale/.test(curRoute())) return; let n = 0; try { n = Date.now() - (+sessionStorage.getItem("ko_wsoops") || 0) < 60000 ? 1 : 0; sessionStorage.setItem("ko_wsoops", String(Date.now())); } catch { n = 1; }
    WSI = null; WS_KEEP = null; wsForget(); if (!n) { setTimeout(() => location.reload(), 300); return; }
    app.innerHTML = `<div class="empty"><b>صار غلط وقت فتح الجملة</b>جرّب كمان مرة، وإذا ضل احكينا عالواتساب.<br><br><button type="button" class="btn btn-dark" onclick="location.reload()">جرّب كمان مرة</button></div>`;
  }
  const wsCs = (x) => (Array.isArray(x.colors) ? x.colors.filter((c) => c && c.name) : []);
  // (15/12/2026) صاحب المتجر: «المنتج يلي فيه ألوان كتير، حط زر اسمو تشكيلة: التاجر بيحط العدد ونحنا منشكّل الألوان». السيرفر بيقبل «تشكيلة…» بدل لون
  const WS_MIX = { name: "تشكيلة ألوان", mix: 1 };
  function wsPics(x) { // كل صور المنتج بالترتيب: الأساسية، الواقعية، وبعدين كل لون (صورتو المعدّلة، أو قصّة من الصورة الأصلية)
    const L = [{ u: x.img, k: "img" }];
    if (x.img4) L.push({ u: x.img4, k: "img4" }); // (v515) دقة عالية بزاوية تانية
    if (x.img2) L.push({ u: x.img2, k: "img2" });
    if (x.img3) L.push({ u: x.img3, k: "img3" }); // (v515) رياضي عم يستعمل المنتج
    for (const k of ["img5", "img6", "img7"]) if (x[k]) L.push({ u: x[k], k }); // (v690) الجهة التانية (من الواتساب) بعد ما تتعدّل
    wsCs(x).forEach((c, j) => { if (c.img) L.push({ u: c.img, ci: j }); else if (Array.isArray(c.box) && c.box.length === 4 && !(x.orig && x.orig !== x.img)) L.push({ crop: c, ci: j }); }); // (v846) المنتج المعدّل: لون لسا بلا صورة ما منقصّو من صورة المورّد (عليها سعرو)، بيستنى صورتو المعدّلة
    // (14/12/2026) صاحب المتجر بيرتّب الصور (ضغطة مطوّلة على صورة): x.po = ترتيب المعرّفات، وأول صورة هي صورة البطاقة
    const hid = Array.isArray(x.hid) ? x.hid : []; // (v681) صور ألوان انحذفت من المعرض (اللون نفسو بيضل)
    const R = L.filter((p) => p.u || p.crop).map((p) => ({ ...p, id: p.k || "c" + p.ci })).filter((p) => !hid.includes(p.id));
    if (Array.isArray(x.po) && x.po.length) { const ix = (p) => { const i = x.po.indexOf(p.id); return i < 0 ? 999 : i; }; R.sort((a, b) => ix(a) - ix(b)); }
    return R;
  }
  const wsHref = (x) => "#/wholesale/" + encodeURIComponent(x.id);
  // (v525) صاحب المتجر: أزرار على كل بطاقة جملة — انقل للأساسي (لصور الواتساب)، أعد التصميم، قارن القديمة بالجديدة، غيّر الاسم، احذف
  // (15/12/2026) «موقع احترافي»: بالبطاقة زرّين أساسيين بس (السعر والتأكيد، أو النقل لصور الواتساب) وزر «⋯» بيفتح باقي الخيارات بنافذة من تحت.
  // بصفحة المنتج (full) كل الخيارات ظاهرة كقائمة. كل زر ضل بنفس data-wsown فالمعالج تحت ما تغيّر
  const wsOB = (x, act, ic, t, cls = "") => `<button type="button" class="wsx-ob ${cls}" data-wsown="${act}" data-id="${esc(x.id)}">${wsIc(ic)}<span>${t}</span></button>`;
  const wsMore = (x) => [x.ed && !x.job ? wsOB(x, "redesign", "wand", "أعد تصميم الصورة") : "", wsOB(x, "rename", "edit", "غيّر الاسم"), wsOB(x, "model", "hash", "رقم الموديل الأساسي"), wsOB(x, "sizes", "ruler", "النمر / القياسات"), wsOB(x, "delete", "trash", "احذف المنتج", "del")].join("");
  function wsOwnBar(x, full) {
    const wt = wsWt(x); // (v887) السبب بكلمتين، بدل ما يدوّر ليش ما ظهر
    const tags = wt ? `<span class="wsx-tag busy">${wsIc(wt === "price" ? "np" : "clock")}مو ظاهر للتجار: ${wt === "box" && x.dup ? "يمكن مكرر. " + esc(String(x.dup).replace(/\s*—\s*تأكّد.*$/, "")) + ". إذا مو مكرر اكبس «انقل»" : wt === "box" && wsTwinC(x) ? "يمكن مكرر، في متلو بالجملة بنفس الاسم والسعر. إذا مو مكرر اكبس «انقل»" : WS_WT[wt][0]}</span>` : (x.ok && !x.inbox ? `<span class="wsx-tag ok">${wsIc("ok")}متأكَّد: السعر والصور تمام</span>` : "")
      + (x.inbox ? `<span class="wsx-tag wa">${wsIc("wa")}من الواتساب${!x.ed && !x.job ? " · ناطرة التعديل" : ""}</span>` : "")
      + (wsShoe(x) && !wsSerie(x) ? `<span class="wsx-tag busy">${wsIc("ruler")}بلا نمر: عم ينباع بالقطعة</span>` : "")
      + (x.job || x.jobE ? `<span class="wsx-tag busy">${wsIc("clock")}${x.rd ? "عم يتعدّل" : "عم ينقرا الموديل"}…</span>` : x.edw ? `<span class="wsx-tag busy">${wsIc("clock")}ناطر رصيد التعديل</span>` : "");
    const cmp = x.cmp && x.cmp.old && x.ed ? `<div class="wsx-cmp"><b>قارن:</b><span><img src="${esc(imgW(x.cmp.old, 240))}" alt=""><small>القديمة</small></span><span><img src="${esc(imgW(x.img, 240))}" alt=""><small>الجديدة</small></span></div><div class="wsx-acts">${wsOB(x, "keepnew", "ok", "خلّي الجديدة", "okb")}${wsOB(x, "keepold", "undo", "رجّع القديمة")}</div>` : "";
    const pri = (x.inbox && !x.job ? wsOB(x, "move", "move", x.ed ? "انقل للجملة" : "انقل وعدّل", "pri") : "")
      + wsOB(x, "price", "np", wsMinPrice(x) != null ? "السعر" : "حط سعر", x.inbox ? "" : "pri")
      + (x.inbox ? "" : x.ok ? wsOB(x, "unok", "undo", "لغي التأكيد") : wsOB(x, "ok", "ok", "أكّد", "okb"));
    if (full) return `<div class="wsx-own full">${tags}${cmp}<div class="wsx-acts">${pri}</div><div class="wsx-mlist">${wsMore(x)}</div></div>`;
    return `<div class="wsx-own">${tags}${cmp}<div class="wsx-acts">${pri}</div></div>`;
  }
  // زر «⋯» على بطاقة الجملة: نافذة من تحت (openSheet، بتسكّر بزر الرجوع) فيها: أعد التصميم، الاسم، الموديل، احذف
  document.addEventListener("click", (e) => {
    const m = e.target.closest("[data-wsx-menu]"); if (!m) return;
    e.preventDefault(); const x = (WSI || []).find((o) => o.id === m.dataset.wsxMenu); if (!x) return;
    openSheet(x.name || "منتج جملة", `<div class="wsx-msheet">${wsMd(x) ? `<small class="wsx-mmd">${wsMdH(x)}</small>` : ""}<div class="wsx-mlist">${wsMore(x)}</div></div>`);
  });
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-wsown]"); if (!t) return;
    e.preventDefault(); e.stopPropagation(); if (t.disabled) return;
    if (t.closest("[data-sheet]")) closeSheet(); // كبسة من نافذة «⋯»: منسكّرها أول شي
    const act = t.dataset.wsown, id = t.dataset.id, x = (WSI || []).find((o) => o.id === id); if (!x) return;
    const body = { id, act }; if (t.dataset.k) body.k = t.dataset.k;
    if (act === "redopic" && !confirm("رح تنمسح هالصورة والإضافة بتعمل وحدة جديدة مكانها. كمّل؟")) return;
    // (v680) صاحب المتجر: «لما اكبس حذف احذف دغري بدون تأكيد» (المحذوف بيضل بـ «🗑 المحذوف» يومين)
    if (act === "rename") { const nm = prompt("الاسم الجديد:", x.name || ""); if (!nm || !nm.trim()) return; body.name = nm.trim(); }
    if (act === "model") { const md = prompt("رقم الموديل الأساسي (التجار بيشوفو رقم KO بس):", x.model || ""); if (md == null) return; body.model = md.trim(); }
    if (act === "sizes") { const sz = prompt("النمر أو القياسات، افصل بيناتهن بفاصلة (مثلاً: 40-45 أو 40, 41, 42):", (x.sizes || []).join(", ")); if (sz == null) return; body.sizes = sz.trim(); }
    if (act === "price") { const c0 = x.cost != null ? x.cost : x.price, pr = prompt(WS_MARK > 0 ? `سعرك (يلي عليك) بالدولار، والتجار بيشوفو +${+WS_MARK}% (فاضي = بلا سعر):` : "السعر بالدولار (فاضي = بلا سعر):", c0 != null ? String(c0) : ""); if (pr == null) return; const v = pr.trim().replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(",", ".").replace(/[$\s]/g, ""); if (v && !(+v >= 0)) { toast("اكتب رقم، مثلاً 12.5"); return; } body.price = v; }
    if (act === "redesign" && !confirm("رح ينعمل تصميم جديد للصورة، والقديمة بتضل لتقارن وتختار. كمّل؟")) return;
    t.disabled = true;
    try {
      const r = await fetch("/api/wholesale/own", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "ما زبط");
      toast({ delmain: "🗑 انحذفت الصورة", price: "💲 انحفظ السعر", ok: "✅ تأكّد، وانتقل لـ «تم التأكيد»", unok: "↩ انلغى التأكيد", move: x.ed ? "📦 انتقل للجملة الأساسية" : "📦 انقلب — عم يتعدّل وبيطلع للزباين بعد التعديل", delete: "🗑 انحذف", rename: "✏️ تغيّر الاسم", model: "#️⃣ تغيّر رقم الموديل", sizes: "📏 تغيّرت النمر", redesign: "🎨 عم ينعمل تصميم جديد — بيطلع هون للمقارنة", keepnew: "✅ خلّينا الجديدة", keepold: "↩ رجعت القديمة", delpic: "🗑 انحذفت الصورة", delcol: "🗑 انحذفت الصورة", redopic: "🔄 رح تنعمل صورة جديدة مكانها" }[act]);
      // (v533) «لما احذف بينزل سكرول أو بيتغيّر المكان»: كانت الصفحة كلها تنرسم من جديد. هلق منعدّل المنتج بالذاكرة ومنبدّل بطاقتو بس بمحلها،
      // والمحذوف/المنقول بيضل مكانو مربّع صغير، فولا شي بيتحرّك ولا بيصير سكرول
      if (act === "rename") x.name = body.name;
      else if (act === "model") x.model = body.model;
      else if (act === "sizes") x.sizes = [...new Set(String(body.sizes || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).split(/[,،\n]+/).map((z) => z.trim().slice(0, 20)).filter(Boolean))].slice(0, 30);
      else if (act === "redesign") { x.cmp = { old: x.img, at: Date.now() }; delete x.ed; x.job = 1; x.jobE = 1; }
      else if (act === "keepnew") delete x.cmp;
      else if (act === "keepold") { if (x.cmp && x.cmp.old) { x.img = x.cmp.old; x.ed = 1; } delete x.cmp; delete x.job; delete x.jobE; }
      else if (act === "delpic" || act === "redopic") delete x[body.k];
      else if (act === "delcol") { x.hid = [...new Set([...(x.hid || []), body.k])]; if (Array.isArray(x.po)) x.po = x.po.filter((k) => k !== body.k); }
      else if (act === "delmain") { const po = Array.isArray(x.po) ? x.po : [], cand = ["img4", "img2", "img3"].filter((k) => x[k]).sort((a, c) => ((po.indexOf(a) + 1 || 99) - (po.indexOf(c) + 1 || 99))), ci = wsCs(x).findIndex((c) => c && c.img);
        if (cand.length) { x.img = x[cand[0]]; delete x[cand[0]]; x.nox = [...new Set([...(x.nox || []), cand[0]])]; } else if (ci >= 0) x.img = wsCs(x)[ci].img;
        if (Array.isArray(x.po)) x.po = x.po.filter((k) => k !== "img" && k !== cand[0]); }
      else if (act === "move") { delete x.inbox; x.edAt = Date.now(); }
      else if (act === "price") { if (body.price === "") { delete x.price; delete x.cost; } else if (WS_MARK > 0) { x.cost = +body.price; x.price = wsMarkC(+body.price); } else x.price = +body.price; if (j.pub) delete x.inbox; } // (v771)
      else if (act === "ok") x.ok = Date.now();
      else if (act === "unok") delete x.ok;
      else if (act === "delete") { const i = WSI.indexOf(x); if (i >= 0) WSI.splice(i, 1); }
      const pid = (curRoute().match(/^\/wholesale\/([^~].*)$/) || [])[1];
      if (pid) WS_DIRTY.set(id, act);
      if (pid) { if (act === "delete") history.back(); else { const y = window.scrollY; await wholesalePage(decodeURIComponent(pid)); window.scrollTo(0, y); } return; }
      const vw = wsViewNow(), gone = act === "delete" ? "انحذف (بـ «المحذوف» يومين)" : vw === "wait" ? (wsWt(x) ? "" : "✅ صار ظاهر للتجار") : act === "move" && wsViewNow() === "wa" ? "انتقل للجملة" : ["ok", "unok", "price"].includes(act) && vw != null && wsGrp(x) !== vw ? WS_GRP_TXT[wsGrp(x)] : "";
      document.querySelectorAll(`.wsx-card[data-pid="${CSS.escape(id)}"]`).forEach((c) => {
        if (gone) { const h = c.offsetHeight; c.outerHTML = `<article class="card wsx-card wsx-gone" style="min-height:${h}px"><b>${gone}</b></article>`; }
        else c.outerHTML = wsCard(x);
      });
      if (WS_REGROUP) WS_REGROUP();
    } catch (err) { t.disabled = false; toast("ما زبط: " + esc(err.message)); }
  }, true);
  // (v530) «قسم الجملة بطيء جداً وبيعلّق»: 760 بطاقة كانت تنرسم دفعة وحدة. هلق أول 40 فوراً والباقي بدفعات صغيرة بلا ما تجمّد الصفحة
  let wsFillN = 0;
  // (v565) «الجملة صارت بطيئة»: 697 منتج، وكانت كلها تنرسم ورا بعض (60 كل 30ms) وهي عم تتصفّح، فالصفحة تتقّل وتعلّق عالموبايل.
  // هلق بترسم أول 24 بس، وكل ما تقرّب من آخر الصفحة (قبل ~1500px) بتزيد 36 (IntersectionObserver). البحث والواتساب نفس الشي
  function wsFill(el, list, empty) {
    const my = ++wsFillN;
    if (el._io) { el._io.disconnect(); el._io = null; }
    if (!list.length) { el.innerHTML = empty || ""; return; }
    el.innerHTML = list.slice(0, 24).map(wsCard).join("");
    let i = 24; if (i >= list.length) return;
    const sen = document.createElement("div"); sen.className = "wsx-more"; sen.setAttribute("aria-hidden", "true"); el.appendChild(sen);
    const more = () => { if (my !== wsFillN || !el.isConnected) { if (el._io) el._io.disconnect(); return; } sen.insertAdjacentHTML("beforebegin", list.slice(i, i + 36).map(wsCard).join("")); i += 36; if (i >= list.length) { if (el._io) el._io.disconnect(); el._io = null; sen.remove(); return; }
      requestAnimationFrame(() => { if (my === wsFillN && sen.isConnected && sen.getBoundingClientRect().top < innerHeight + 1500) more(); }); }; // لسا قريب من الآخر (شاشة طويلة): كمّل
    if (!("IntersectionObserver" in window)) { const step = () => { if (i < list.length && my === wsFillN && el.isConnected) { more(); setTimeout(step, 120); } }; setTimeout(step, 120); return; }
    el._io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) more(); }, { rootMargin: "0px 0px 1500px 0px" });
    el._io.observe(sen);
  }
  function wsCard(x) {
    const mp = wsMinPrice(x), cs = wsCs(x), pk = wsPics(x), n = pk.length, href = wsHref(x), cov = (pk.find((q) => q.u) || {}).u || x.img, ser = wsSerie(x);
    return `<article class="card wsx-card" data-pid="${esc(x.id)}">
      <a class="pic" href="${href}"><img loading="lazy" decoding="async" width="360" height="360" src="${esc(imgW(cov, 360))}"${imgSet(cov, CARD_W, CARD_SIZES)} alt="${esc(x.name || "")}">${WS_OWN && n > 1 ? `<span class="wsx-n" title="${n} صور">${wsIc("pics")}${n}</span>` : ""}${x.oos ? `<span class="wsx-oosb">خلص</span>` : ""}${WS_OWN && x.orig && x.orig !== x.img ? `<span class="wsx-og" title="الصورة الأصلية قبل التعديل"><img src="${esc(imgW(x.orig, 240))}" alt="" loading="lazy" decoding="async"><small>الأصلية</small></span>` : ""}${x.oos ? "" : (WS_SOLD[x.id] || 0) >= 3 ? `<span class="wsx-badge hot">${wsIc("fire")}الأكثر طلباً</span>` : Date.now() - (Date.parse(x.at) || +x.at || +x.edAt || 0) < 7 * 864e5 ? `<span class="wsx-badge new">جديد</span>` : ""}</a>
      <div class="body">
        ${WS_OWN ? `<div class="wsx-meta">${+x.edAt ? `<small class="wsx-edt" title="${x.ed ? "تعدّلت" : "وصلت"}: ${esc(new Date(+x.edAt).toLocaleString("ar-SY", { dateStyle: "short", timeStyle: "short" }))}">${wsIc(x.ed ? "wand" : "clock")}<span>${wsAgo(+x.edAt)}</span></small>` : `<small class="wsx-edt">${wsIc("wand")}${x.ed ? "تعديل قديم" : "بلا تعديل"}</small>`}<button type="button" class="wsx-mbtn" data-wsx-menu="${esc(x.id)}" aria-label="خيارات أكتر" title="خيارات أكتر">${wsIc("more")}</button></div>` : ""}
        <a class="name" href="${href}" dir="auto">${x.name ? esc(x.name) : x.job ? "⏳ عم ينقرا…" : ""}</a>
        ${wsMd(x) ? `<small class="wsx-mdl">موديل ${wsMdH(x)}</small>` : ""}
        ${WS_OWN ? wsOwnBar(x) : ""}
        ${cs.length ? `<span class="wsx-dots" title="${esc(cs.map((c) => c.name).join("، "))}">${cs.slice(0, 6).map((c) => `<i style="background:${esc(c.hex || "#888")}"></i>`).join("")}${cs.length > 6 ? `<small>+${cs.length - 6}</small>` : ""}</span>` : ""}
        <div class="foot-row"><span class="price-box"><span class="price">${mp != null ? `${wsFrom(x) ? "<small>من</small> " : ""}<bdi dir="ltr">${esc(wsMoney(mp))}</bdi>` : "<small>السعر بيتأكّد</small>"}</span>${mp != null ? `<small class="wsx-unit">${ser ? `للقطعة · سيري ${wsPcs(ser.n)}` : "للقطعة"}</small>` : ""}</span><a class="add" href="${href}"><span class="t1">اختار</span><span class="t2">حدد اختيارك</span></a></div>
        ${mp != null ? `<small class="wsx-prof">${wsIc("up")}<span>ربحك ~<bdi dir="ltr">${esc(wsMoney(wsSug(mp) - mp))}</bdi> بالقطعة</span></small>` : ""}
        ${WS_OWN && WS_MARK > 0 && wsCostMin(x) != null ? `<small class="wsx-cost">سعرك <bdi dir="ltr">${esc(wsMoney(wsCostMin(x)))}</bdi> · <bdi dir="ltr">+${+WS_MARK}%</bdi></small>` : ""}
      </div>
    </article>`;
  }
  // (v534) «برجع من منتج وبيصير تعليق»: الرجوع كان يجيب كل الجملة من السيرفر من جديد ويرسم 760 بطاقة ويعيد المكرر والبحث. هلق لما تفوت على منتج
  // منخبّي صفحة الجملة نفسها (العناصر، الصور المحمّلة، الفلتر، مكانك)، وبالرجوع منرجّعها متل ما هي فوراً. ويلي تغيّر جوّا المنتج بتتحدّث بطاقتو بس
  async function wholesalePage(id) {
    // (14/12/2026) صاحب المتجر: «لما اكبس المكررة أو بلا سعر أو تم التأكيد بدي انتقل لصفحة تانية فيها المنتجات المقصودة»: كل مجموعة إلها صفحة #/wholesale/~np|~ok|~wa|~dup
    if (id === "~quick") return wsQuick(); // (v689) طلب سريع
    const view = id && id[0] === "~" ? id.slice(1) : ""; if (view) id = "";
    const secId = /^sec-/.test(view) ? view.slice(4) : "", secMain = secId.split("_")[0], secSub0 = secId.split("_")[1] || "";
    if (view && !WS_VIEWS[view] && !wsSecOf(secMain)) { location.replace("#/wholesale"); return; }
    if (view && view !== "np" && !secId && !koOwn()) { location.replace("#/wholesale"); return; }
    if (id) {
      try { sessionStorage.setItem("ko_wsback", "1"); } catch {}
      const gl = app.querySelector("[data-wsx]");
      if (gl) WS_KEEP = { nodes: [...app.childNodes], y: window.scrollY, at: Date.now(), onclick: app.onclick, onchange: app.onchange, title: document.title, view: gl.dataset.wsxView || "" };
      return wsProduct(id);
    }
    if (WS_KEEP && WS_KEEP.view !== view) WS_KEEP = null;
    if (WS_KEEP && Date.now() - WS_KEEP.at < 20 * 60_000) {
      const k = WS_KEEP; WS_KEEP = null;
      app.replaceChildren(...k.nodes); app.onclick = k.onclick; app.onchange = k.onchange; document.title = k.title;
      for (const [pid, how] of WS_DIRTY) app.querySelectorAll(`.wsx-card[data-pid="${CSS.escape(pid)}"]`).forEach((c) => {
        const x = (WSI || []).find((o) => o.id === pid);
        const vw = wsViewNow(), moved = x && vw != null && wsGrp(x) !== vw && ["ok", "unok", "price"].includes(how);
        if (how === "delete" || !x || moved) { const h = c.offsetHeight; c.outerHTML = `<article class="card wsx-card wsx-gone" style="min-height:${h}px"><b>${!x || how === "delete" ? "انحذف (بـ «المحذوف» يومين)" : WS_GRP_TXT[wsGrp(x)]}</b></article>`; } else c.outerHTML = wsCard(x);
      });
      WS_DIRTY.clear(); wsCartRender(); if (WS_REGROUP) WS_REGROUP();
      window.scrollTo(0, k.y); requestAnimationFrame(() => window.scrollTo(0, k.y));
      return;
    }
    WS_DIRTY.clear();
    app.onclick = null; app.onchange = null;
    // (15/12/2026) «حدّث الجملة لتصير موقع احترافي»: فوق الصفحة الرئيسية واجهة غامقة بالدهبي (العنوان، البحث، أرقام سريعة)، وتحتها لوحة متابعة
    // لصاحب المتجر (بلا سعر، صور الواتساب، تم التأكيد، المكرر، المحذوف)، والأقسام، وترتيب المنتجات وعددها. صفحات المجموعات والأقسام إلها عنوان بأيقونة
    const sec = secId ? wsSecOf(secMain) : null, secSub = sec && wsSubName(sec, secSub0) ? secSub0 : "", subNm = wsSubName(sec, secSub);
    const vName = sec ? subNm || sec.name : view ? WS_VIEWS[view] : "الجملة", vIc = sec ? sec.icon : view ? WS_VIEW_IC[view] : "pkg";
    document.title = (view ? vName + " | الجملة" : "الجملة") + " | " + (C.name || "KO SPORT");
    const srchBox = `<div class="wsx-search">${wsIc("search")}<input type="search" data-wsx-q placeholder="${sec ? `ابحث بـ «${esc(subNm || sec.name)}»…` : view ? "ابحث بهالمجموعة…" : "ابحث بالاسم أو رقم الموديل…"}" autocomplete="off" aria-label="بحث بالجملة"></div>`;
    const sortSel = `<label class="wsx-sort">${wsIc("sort")}<select data-wsx-sort aria-label="الترتيب">${[["new", "الأحدث"], ["low", "الأرخص"], ["high", "الأغلى"], ["name", "الاسم"]].map(([k, t]) => `<option value="${k}"${WS_SORT === k ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
    const kpi = (k, t) => `<a class="wsx-kpi ${k}" href="#/wholesale/~${k}" data-wsx-v="${k}"><i>${wsIc(WS_VIEW_IC[k])}</i><span><b data-n>…</b><small>${t}</small></span></a>`;
    const kpiX = (k, t, h) => `<a class="wsx-kpi ${k}" href="#/wholesale/~${k}"><i>${wsIc(WS_VIEW_IC[k])}</i><span><b class="t">${t}</b><small>${h}</small></span></a>`;
    const head = view
      ? `<header class="wsx-vhead"><span class="wsx-vic">${wsIc(vIc)}</span><div><h1 class="page-title">${esc(vName)}</h1><small>${sec ? (secSub ? `من قسم «${esc(sec.name)}»` : (sec.subs || []).length ? "اختار شو بدك من تحت، أو شوف كل منتجات القسم" : "كل منتجات القسم تحت") : { wait: "وصلت للموقع، وجنب كل وحدة ليش لسا مو ظاهرة للتجار", np: "منتجات لسا ما إلها سعر", wa: "صور جديدة من مجموعة الواتساب، لسا مو بالجملة", ok: "منتجات أكّدتها: السعر والصور والمنتج تمام", dup: "نفس الصورة أو نفس رقم الموديل، كل مجموعة ورا بعض", trash: "يلي بينحذف بيضل هون يومين، وبترجّعو بكبسة" }[view] || ""}</small></div></header>`
      : `<header class="wsx-hero"><span class="wsx-kick">${wsIc("pkg")}قسم الجملة للتجار</span><h1 class="page-title">كتالوج الجملة</h1><p class="wsx-sub">الأسعار بالدولار، وبكل منتج بتشوف قديش رح تربح.</p><div data-wsx-pk>${wsPerksH()}</div>${srchBox}<div class="wsx-stats" data-wsx-stats></div></header>`;
    const panel = view ? "" : ownT()
      ? `<div class="wsx-panel"><div class="wsx-ph"><b>لوحة المتابعة</b><small>بتبيّن إلك بس</small></div><div class="wsx-kpis"><button type="button" class="wsx-kpi offers mk" data-wsx-markup><i>${wsIc("np")}</i><span><b class="t">زيادة على أسعارك</b><small data-wsx-mk>${esc(wsMkTxt())}</small></span></button>${kpi("wait", "لسا ما ظهرت")}${kpi("np", "بلا سعر")}${kpi("wa", "صور الواتساب")}${kpi("ok", "تم التأكيد")}${kpiX("dup", "المكرر", "قارن الصور")}${kpiX("trash", "المحذوف", "بيضل يومين")}<button type="button" class="wsx-kpi offers" data-wsx-offers><i>${wsIc("up")}</i><span><b class="t">عروض الجملة</b><small>${(WS_OFF.order || []).length ? `${WS_OFF.order.map((x) => x.pct + "%").join(" · ")} للطلبية · ` : ""}${WS_OFF.loyal.pct}% للدائم</small></span></button><button type="button" class="wsx-kpi offers" data-wsx-bunedit><i>${wsIc("pkg")}</i><span><b class="t">🎁 الباقات</b><small>${WS_BUN.length ? WS_BUN.length + " باقة" : "عمول باقة"}</small></span></button><button type="button" class="wsx-kpi offers" data-wsx-news><i>${wsIc("up")}</i><span><b class="t">📢 وصل جديد</b><small>ابعت للتجار</small></span></button><button type="button" class="wsx-kpi offers" data-wsx-report><i>${wsIc("sort")}</i><span><b class="t">📊 تقرير الجملة</b><small>الموديلات والتجار</small></span></button></div></div>`
      : `<div class="wsx-kpis one">${kpi("np", "بلا سعر")}</div>`;
    // (v765) صاحب المتجر 20/12: «فتت على قسم الملاكمة طلعلي سلايدين (كل الأقسام وأقسام الملاكمة)، بدي شي سهل بدواير واسم بيشبه أقسام الرئيسية بس مو متلها، وتحتها كل منتجات القسم»
    const chips = sec ? `${(sec.subs || []).length ? `<nav class="wsx-subs" data-wsx-subs aria-label="أقسام ${esc(sec.name)}"></nav>` : ""}${ownT() ? `<div class="wsx-npnote" data-wsx-npnote hidden></div>` : ""}` : "";
    const listHead = view === "wait" ? `<div class="wsx-why" data-wsx-why></div><div class="wsx-why" data-wsx-rej></div>` : view === "dup" || view === "trash" ? "" : `<div class="wsx-sh${view && !sec ? " sm" : ""}"><h2>${sec ? esc(secSub ? subNm : "كل منتجات " + sec.name) + " " : view ? "" : "كل منتجات الجملة "}<small data-wsx-cnt></small></h2>${sortSel}</div>`;
    app.innerHTML = `<section class="wsx wsx2"><div class="crumbs"><a href="#/">الرئيسية</a> / ${view ? `<a href="#/wholesale">الجملة</a>${secSub ? ` / <a href="#/wholesale/~sec-${secMain}">${esc(sec.name)}</a>` : ""}` : `<a href="#/account">حسابي</a>`}</div>${head}<div class="wsx-cartbar" data-wsx-cart hidden></div>${view ? "" : `<div class="wsx-trader" data-wsx-trader hidden></div><a class="wsx-quick" href="#/wholesale/~quick"><i>${wsIc("bolt")}</i><span><b>طلب سريع</b><small>كل المنتجات بجدول: حط الكمية وابعت</small></span><em>${wsIc("go")}</em></a><div class="wsx-buns" data-wsx-buns hidden></div>`}${view && view !== "trash" ? srchBox : ""}${chips}${panel}${view ? "" : `<div class="wsx-sh"><h2>الأقسام</h2></div><div class="wsx-secs" data-wsx-secs></div>`}${listHead}<div class="grid wsx-grid" data-wsx data-wsx-view="${view}">${!view && WSI && WSI.length ? wsSortL(WSI.filter((x) => !x.inbox && wsMinPrice(x) != null && !(WS_OWN && x.ok))).slice(0, 24).map(wsCard).join("") : `<div class="loading">${view === "dup" ? "عم دوّر عالمكرر…" : "جاري التحميل…"}</div>`}</div></section>`;
    if (view === "trash") return wsTrash(app.querySelector("[data-wsx]"));
    wsMigrate(); wsCartRender();
    let items = await wsFetch(!(secId && WSI && Date.now() - WSI_AT < 60000)); // التنقّل بين الأقسام بيستعمل نفس البيانات إذا جديدة (أقل من دقيقة)
    const g = app.querySelector("[data-wsx]"); if (!g) return; // الزبون راح لصفحة تانية
    if (items === false) { location.replace("#/account"); return; }
    if (items === null) { if (WSI && WSI.length) return; g.innerHTML = `<div class="empty"><b>لحظة، عم نوصل للجملة…</b>النت ضعيف أو الموقع عم يتحدّث. عم نجرّب لحالنا، وبتطلع أول ما يرجع.<a href="#/wholesale" data-wsx-retry>جرّب هلق</a></div>`; g.querySelector("[data-wsx-retry]").onclick = (e) => { e.preventDefault(); wholesalePage(); }; return; }
    if (!items.length) { g.innerHTML = `<div class="empty"><b>لسا ما في منتجات جملة</b>بتنضاف من لوحة التحكم ← الجملة.</div>`; return; }
    items = items.slice().sort((a, b) => (+b.edAt || 0) - (+a.edAt || 0)); // (v522) الأحدث تعديلاً فوق، حتى لو وصلت القائمة بترتيب تاني
    // (v525) صندوق الواتساب لصاحب المتجر: الجديد من مجموعة الجملة بيضل هون لحتى ينقلو للأساسي
    // (v533) «بدي زر اسمو واتساب جنب المكرر»: صور الواتساب بقسمها (زر)، مو فوق الصفحة. والمكرر بيقارن الكل (الواتساب مع الجملة)
    // (14/12/2026) صاحب المتجر: «الجملة متل المفرق مجموعات: يلي بلا سعر بمجموعة لحال، والمكرر لحال، وزر تأكيد بينقل المنتج لمجموعة «تم التأكيد»»
    // المجموعات: الكل (مسعّر ولسا ما تأكّد) · 💲 بلا سعر · ✅ تم التأكيد (لصاحب المتجر) · 📥 واتساب · 🔁 المكرر. regroup بتحسبهن من جديد بعد أي تعديل
    const allItems = items; let inb = [], np = [], okL = [], wtL = [];
    const lists = () => ({ wait: wtL, wa: inb, np, ok: okL, dup: allItems });
    const secList = () => allItems.filter((x) => (WSI || []).includes(x) && !x.inbox && wsMinPrice(x) != null && wsSec(x) === secMain && (!secSub || wsSubOf(x) === secSub));
    const empt = { "": "لسا ما في منتجات جملة", wait: "كل منتجات الجملة ظاهرة للتجار ✅", wa: "ما في صور جديدة من الواتساب", np: "كل منتجات الجملة مسعّرة", ok: "لسا ما أكّدت ولا منتج: اكبس «أكّد» على أي منتج" };
    const regroup = () => {
      { const mk = app.querySelector("[data-wsx-mk]"); if (mk) mk.textContent = wsMkTxt(); } // (v771)
      const live = allItems.filter((x) => (WSI || []).includes(x));
      const hid = (x) => WS_OWN && /^(read|edit)$/.test(wsWt(x)); inb = live.filter((x) => x.inbox); const rest = live.filter((x) => !x.inbox && !hid(x)); // (v887) يلي لسا عم يتجهّز بيبيّن لصاحب المتجر بمجموعتو بس
      wtL = WS_OWN ? live.filter((x) => wsWt(x)).sort((a, b) => ["edit", "read", "price", "box"].indexOf(wsWt(a)) - ["edit", "read", "price", "box"].indexOf(wsWt(b)) || wsBorn(b) - wsBorn(a)) : [];
      { const w = app.querySelector("[data-wsx-why]"); if (w) { w.innerHTML = wsWaitH(wtL); const q = app.querySelector("[data-wsx-rej]"); if (q && !q.dataset.on) { q.dataset.on = "1"; wsRej(); } } }
      np = rest.filter((x) => wsMinPrice(x) == null); const pr = rest.filter((x) => wsMinPrice(x) != null);
      okL = WS_OWN ? pr.filter((x) => x.ok) : []; items = WS_OWN ? pr.filter((x) => !x.ok) : pr;
      const L = lists();
      app.querySelectorAll("[data-wsx-v]").forEach((b) => { const k = b.dataset.wsxV, n = L[k].length, c = b.querySelector("[data-n]"); if (c) c.textContent = n; b.classList.toggle("zero", !n); if (!ownT()) b.hidden = !n; });
      { const pk = app.querySelector("[data-wsx-pk]"); if (pk) pk.innerHTML = wsPerksH(); }
      const stb = app.querySelector("[data-wsx-stats]");
      if (stb) { const pr = live.filter((x) => !x.inbox && wsMinPrice(x) != null), ns = new Set(pr.map(wsSec)).size; let last = 0; for (const x of pr) if (+x.edAt > last) last = +x.edAt;
        stb.innerHTML = `<span><b>${pr.length}</b> منتج</span><span><b>${ns}</b> ${ns <= 10 ? "أقسام" : "قسم"}</span><span><b>$</b> بالدولار</span>${last ? `<span>${wsIc("clock")}آخر تحديث ${wsAgo(last)}</span>` : ""}`; }
      // بطاقات الأقسام: صورة أحدث منتج بالقسم، والاسم، وقديش فيه منتج (المسعّر بس)
      const sb = app.querySelector("[data-wsx-secs]");
      if (sb) {
        const by = {}; for (const x of live) if (!x.inbox && wsMinPrice(x) != null) (by[wsSec(x)] = by[wsSec(x)] || []).push(x);
        sb.innerHTML = WS_SEC_ORDER.map((k) => wsSecOf(k)).filter((c) => (by[c.id] || []).length).map((c) => { const a = by[c.id], cov = (a.find((x) => x.img) || {}).img || "";
          const sc = {}; for (const x of a) sc[wsSubOf(x)] = (sc[wsSubOf(x)] || 0) + 1;
          const top = (c.subs || []).filter((q) => sc[q[0]]).sort((p, q) => sc[q[0]] - sc[p[0]]).map((q) => q[2] || q[1]);
          return `<a class="wsx-sec" href="#/wholesale/~sec-${c.id}" title="${esc(top.slice(0, 4).join(" · "))}">${cov ? `<img loading="lazy" decoding="async" width="240" height="240" src="${esc(imgW(cov, 240))}" alt="">` : `<span class="wsx-sec-ic">${wsIc(c.icon)}</span>`}<b>${esc(c.name)}</b></a>`; }).join("");
      }
      // لصاحب المتجر: كم منتج بهالقسم لسا بلا سعر (ما بيبيّنو بالأقسام، بيضلّو بـ «بلا سعر» لحتى ينحطلن سعر)
      const npn = app.querySelector("[data-wsx-npnote]");
      if (npn && sec) { const k = live.filter((x) => !x.inbox && wsMinPrice(x) == null && wsSec(x) === secMain && (!secSub || wsSubOf(x) === secSub)).length;
        npn.hidden = !k; npn.innerHTML = k ? `${wsIc("np")}<span>في كمان ${k === 1 ? "<b>منتج واحد</b>" : k === 2 ? "<b>منتجين</b>" : `<b>${k}</b> ${k <= 10 ? "منتجات" : "منتج"}`} بهالقسم لسا بلا سعر، فما بيبيّنو هون.</span><a href="#/wholesale/~np">حط سعرن</a>` : ""; }
      // (v765) الأقسام الفرعية للقسم المفتوح: دواير بصورة أحدث منتج والاسم القصير، و«الكل» أول وحدة (بتتحدّث بعد أي تعديل)
      const sbs = app.querySelector("[data-wsx-subs]");
      if (sbs && sec) {
        const inSec = live.filter((x) => !x.inbox && wsMinPrice(x) != null && wsSec(x) === secMain), sc = {}, cov = {};
        for (const x of inSec) { const k = wsSubOf(x); sc[k] = (sc[k] || 0) + 1; if (!cov[k] && x.img) cov[k] = x.img; }
        const subs = (sec.subs || []).filter((q) => sc[q[0]]);
        const dot = (href, on, im, nm, full, cls = "") => `<a class="wsx-subc${cls}${on ? " on" : ""}" href="${href}"${on ? ' aria-current="page"' : ""} title="${esc(full)}"><span class="wsx-subc-im">${im ? `<img loading="lazy" decoding="async" width="160" height="160" src="${esc(imgW(im, 160))}" alt="">` : wsIc(sec.icon)}</span><b>${esc(nm)}</b></a>`;
        sbs.hidden = subs.length < 2; // قسم فرعي واحد بس؟ ما في شي نختار بينو
        sbs.innerHTML = subs.length < 2 ? "" : dot(`#/wholesale/~sec-${secMain}`, !secSub, "", "الكل", "كل منتجات " + sec.name, " all") + subs.map((q) => dot(`#/wholesale/~sec-${secMain}_${q[0]}`, q[0] === secSub, cov[q[0]], q[2] || q[1], q[1])).join("");
      }
    };
    const cur = () => (secId ? secList() : view ? lists()[view] : items);
    WS_REGROUP = regroup; regroup();
    if (!view) { wsTraderFill(); wsBunsFill(); }
    const setCnt = (n) => { app.querySelectorAll("[data-wsx-cnt]").forEach((e) => { e.textContent = n === 1 ? "منتج واحد" : `${n} منتج`; }); };
    if (view !== "dup") { const L0 = cur(); wsFill(g, wsSortL(L0), `<div class="empty"><b>${secId ? "ما في منتجات بهالقسم لهلق" : empt[view]}</b>${secSub ? `<a href="#/wholesale/~sec-${secMain}">كل «${esc(sec.name)}»</a>` : ""}</div>`); setCnt(L0.length); }
    // (v517) بحث الجملة: بالاسم أو الموديل أو اللون أو القياس، والأرقام العربية متل الإنكليزية
    const q = app.querySelector("[data-wsx-q]"); if (!q) return;
    const nz = (t) => normWords(String(t || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))).toLowerCase();
    const srch = view ? cur() : allItems.filter((x) => WS_OWN || !x.inbox), hay = new Map(srch.map((x) => [x, nz([x.name, ...wsMds(x).flatMap((m) => [m, wsMdc(m)]), x.desc, ...(wsCs(x) || []).map((c) => [c && c.name, c && c.model].join(" ")), ...(x.sizes || [])].join(" "))]));
    let wsLast = null;
    q.oninput = () => {
      const w = nz(q.value).split(/\s+/).filter(Boolean);
      const list = w.length ? srch.filter((x) => w.every((t) => hay.get(x).includes(t))) : cur();
      const cq = wsMdc(q.value).replace(/^موديل/, ""), srt = wsSortL(list), ex = cq.length > 2 && /\d/.test(cq) ? srt.filter((x) => wsMds(x).some((m) => { const c = wsMdc(m); return c === cq || c === "ko" + cq; })) : [], out = ex.length ? [...ex, ...srt.filter((x) => !ex.includes(x))] : srt; // كتب رقم موديل كامل (KO أو الأساسي): بيطلع أول واحد
      wsLast = w.length ? out : null;
      wsFill(g, out, `<div class="empty"><b>ما لقينا «${esc(q.value)}»</b>جرّب كلمة تانية أو رقم الموديل.</div>`); setCnt(list.length);
    };
    // (18/12/2026) صاحب المتجر: «زر البحث بقسم الجملة مو شغال، عم اكتب وما عم يصير شي، اعملو متل المفرق».
    // البحث كان عم يفلتر الشبكة، بس الشبكة تحت بعيد (حوالي 1200 بكسل) فما كان يبيّن شي. هلق متل المفرق: شباك تحت المربع فيه المنتجات يلي طلعت،
    // و«شوف كل النتائج» (أو Enter) بينزّلك عالشبكة المفلترة
    {
      const wrap = q.closest(".wsx-search"), box = document.createElement("div"); box.className = "sx wsx-sx"; box.hidden = true; box.setAttribute("role", "listbox");
      wrap.style.position = "relative"; wrap.appendChild(box);
      const hero = () => wrap.closest(".wsx-hero"); // الهيدر فيه overflow:hidden فكان رح يقصّ الشباك
      const close = () => { box.hidden = true; wrap.classList.remove("sx-on"); hero()?.classList.remove("sx-open"); };
      const toGrid = () => { close(); q.blur(); const y = g.getBoundingClientRect().top + window.scrollY - 140; window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); };
      const draw = () => {
        const t = q.value.trim(); if (!t || !wsLast) { close(); return; }
        const L = wsLast;
        box.innerHTML = L.length ? `<div class="sx-row">${L.slice(0, 14).map((x) => { const mp = wsMinPrice(x), cov = (wsPics(x).find((k) => k.u) || {}).u || x.img;
            return `<a class="sx-p" href="${wsHref(x)}"><span class="sx-img"><img src="${esc(imgW(cov, 240))}" width="128" height="128" alt="" loading="lazy" decoding="async"></span><b dir="auto">${esc(x.name || "")}${wsMd(x) ? ` <small>${wsMdH(x)}</small>` : ""}</b><span class="sx-pr">${mp != null ? `${wsFrom(x) ? "من " : ""}<bdi dir="ltr">${esc(wsMoney(mp))}</bdi>` : "السعر بيتأكّد"}</span></a>`; }).join("")}</div>
            <button type="button" class="sx-all" data-wsx-all>شوف كل النتائج (${L.length}) ←</button>`
          : `<p class="sx-none">ما لقينا «${esc(t)}». جرّب كلمة تانية أو رقم الموديل.</p>`;
        box.hidden = false; wrap.classList.add("sx-on"); hero()?.classList.add("sx-open");
      };
      let tm = 0;
      q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(draw, 120); });
      q.addEventListener("focus", () => { if (q.value.trim()) draw(); });
      q.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); toGrid(); } else if (e.key === "Escape") { close(); q.blur(); } });
      box.addEventListener("click", (e) => { if (e.target.closest("[data-wsx-all]")) { toGrid(); return; } if (e.target.closest("a")) close(); });
      const outside = (e) => { if (!wrap.isConnected) { document.removeEventListener("click", outside); return; } if (!wrap.contains(e.target)) close(); };
      document.addEventListener("click", outside);
    }
    const so = app.querySelector("[data-wsx-sort]");
    if (so) so.onchange = () => { WS_SORT = so.value; try { localStorage.setItem("ko_wssort", WS_SORT); } catch {} q.oninput(); };
    if (q.value) q.oninput();
    // (v519) صاحب المتجر بس: زر بيقارن الصور نفسها وبيعرض المنتجات المكررة (كل مجموعة ورا بعض)
    if (view !== "dup") return; const db = { textContent: "", disabled: false };
    let dupOn = false;
    const ph = (u) => new Promise((res) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 16; const x = c.getContext("2d"); x.drawImage(im, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data, v = []; for (let i = 0; i < d.length; i += 4) v.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); const a = v.reduce((m, n) => m + n, 0) / v.length; res(v.map((n) => (n > a ? 1 : 0))); } catch { res(null); } }; im.onerror = () => res(null); im.src = imgW(u, 240); });
    // (v526) «بفوت على بطاقة من المكرر وبرجع، برجعني لقسم الجملة مو للمكرر»: منحفظ إنو المكرر مفتوح، والبصمات بتضل محسوبة، فالرجوع بيرجّعو فوراً
    db.onclick = async () => {
      if (dupOn) { dupOn = false; try { sessionStorage.removeItem("ko_wsdup"); } catch {} db.textContent = "🔁 المنتجات المكررة"; q.value = ""; wsFill(g, items); return; }
      try { sessionStorage.setItem("ko_wsdup", "1"); sessionStorage.removeItem("ko_wsview"); } catch {} app.querySelectorAll("[data-wsx-v].on").forEach((b) => b.classList.remove("on")); regroup();
      db.disabled = true; wsPhLoad(); const hs = []; let n = 0;
      for (let i = 0; i < allItems.length; i += 8) { await Promise.all(allItems.slice(i, i + 8).map(async (x, k) => { const u = x.orig || x.img || (wsPics(x)[0] || {}).u; hs[i + k] = !u ? null : WS_PH.has(u) ? WS_PH.get(u) : (WS_PH.set(u, await ph(u)), WS_PH.get(u)); n++; })); db.textContent = `⏳ عم قارن الصور… ${n}/${allItems.length}`; }
      wsPhSave();
      // (v530) «قسم الجملة بطيء وبيعلّق»: المقارنة كانت 256 خطوة لكل زوج (حوالي 70 مليون خطوة لـ 760 صورة) وبتجمّد الصفحة. هلق كل بصمة 8 أرقام 32-بت، والفرق بـ XOR وعدّ بتات
      const pk = hs.map((h) => { if (!h) return null; const u = new Uint32Array(8); for (let k = 0; k < 256; k++) if (h[k]) u[k >> 5] |= 1 << (k & 31); return u; });
      const pc = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0xF0F0F0F) * 0x1010101) >>> 24; };
      // (v542) «ليش في صور عم تتكرر كتير»: أغلب المكرر نفس المنتج انرفع مرتين بصورتين مختلفتين (110 منتج إلهن نفس رقم الموديل)، فالبصمة ما بتلقطهن.
      // هلق المجموعة = نفس الصورة تقريباً «أو» نفس رقم الموديل
      const par = allItems.map((_, i) => i), fd = (i) => (par[i] === i ? i : (par[i] = fd(par[i]))), un = (i, j) => { par[fd(i)] = fd(j); };
      for (let i = 0; i < allItems.length; i++) { const A = pk[i]; if (!A) continue;
        for (let j = i + 1; j < allItems.length; j++) { const Bq = pk[j]; if (!Bq) continue; let df = 0; for (let k = 0; k < 8 && df <= 12; k++) df += pc(A[k] ^ Bq[k]); if (df <= 12) un(i, j); } }
      const byModel = new Map(); allItems.forEach((x, i) => { const m = String(x.model || "").replace(/[\s\-_.#]/g, "").toLowerCase(); if (m.length >= 2) { if (byModel.has(m)) un(i, byModel.get(m)); else byModel.set(m, i); } });
      const cnt = new Map(); allItems.forEach((_, i) => cnt.set(fd(i), (cnt.get(fd(i)) || 0) + 1));
      const gid = new Map(); let G = 0; const grp = allItems.map((_, i) => (cnt.get(fd(i)) > 1 ? (gid.has(fd(i)) ? gid.get(fd(i)) : (gid.set(fd(i), G), G++)) : -1));
      db.disabled = false;
      const list = allItems.map((x, i) => [x, grp[i]]).filter(([, gg]) => gg >= 0).sort((a, b) => a[1] - b[1]);
      if (!list.length) { g.innerHTML = `<div class="empty"><b>✅ ما في منتجات مكررة</b></div>`; return; }
      dupOn = true; db.textContent = `↩ رجّع الكل (${G} مجموعة مكررة)`;
      if (WS_DUPY != null) { window.scrollTo(0, WS_DUPY); WS_DUPY = null; }
      wsFillN++; g.innerHTML = list.map(([x, gg], i) => (i && list[i - 1][1] !== gg ? `<div class="wsx-dupsep"></div>` : "") + wsCard(x)).join("");
    };
    db.onclick();
  }
  // (15/12/2026) التاجر الدائم: فوق الجملة بيطلعلو قديش ضايل على خصم التاجر الدائم (أو من قديش آخر طلب)، وزر «اطلب نفس طلبك الماضي»
  // بيرجّع يعبّي السلة بنفس المنتجات والألوان والقياسات والكميات (بأسعار هلق، والسيرفر بيحسب العروض)
  // ===== (v689) اقتراحات الجملة: طلب سريع، باقات، وصل جديد، تقرير، خالص/خبّرني =====
  const wsTok = () => ({ "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") });
  const wsOwnPost = async (body) => { const r = await fetch("/api/wholesale/own", { method: "POST", headers: wsTok(), body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "ما زبط"); return j; };
  const wsAddDefault = (x, q) => { // بيضيف منتج للسلة بأبسط خيار: لون واحد أو تشكيلة، وقياس واحد إذا في وحدة بس
    const cs = wsCs(x), c0 = cs.length === 1 ? cs[0] : cs.length > 1 ? WS_MIX : null, ser = wsSerie(x), md = wsKo(x) || x.model || "";
    if (ser) { if (ser.price == null) return false; wsCartAdd(x, c0, "سيري", ser.price, md, q, ser); return true; }
    const sz = (x.sizes || []).filter((t) => String(t).trim()); if (sz.length > 1) return false;
    const size = sz[0] || "", v = wsVar(x, size), pr = v && wsNum(v.price) != null ? wsNum(v.price) : wsNum(x.price); if (pr == null) return false;
    wsCartAdd(x, c0, size, pr, md, q); return true; };
  // الباقات للتجار: فوق المنتجات، «ضيف الباقة» بتحط كل منتجاتها بالكمية بالسلة
  function wsBunsFill() {
    const el = app.querySelector("[data-wsx-buns]"); if (!el) return;
    const L = WS_BUN.map((b) => ({ b, xs: b.items.map((i) => ({ i, x: (WSI || []).find((o) => o.id === i.id) })) })).filter((o) => o.xs.every((q) => q.x && !q.x.oos));
    el.hidden = !L.length;
    el.innerHTML = L.length ? `<div class="wsx-sh"><h2>🎁 باقات بسعر أحسن</h2></div><div class="wsx-bun-row">${L.map(({ b, xs }) => `<div class="wsx-bun"><b>${esc(b.name)}</b><span class="off-pill">خصم ${b.pct}% زيادة</span><div class="wsx-bun-im">${xs.slice(0, 4).map((q) => `<img src="${esc(imgW(q.x.img, 160))}" alt="" loading="lazy">`).join("")}</div><small>${xs.map((q) => `${esc(q.x.name || "منتج")} ×${q.i.q}`).join("، ")}</small><button type="button" class="btn btn-red" data-wsx-bunadd="${esc(b.id)}">ضيف الباقة للسلة</button></div>`).join("")}</div>` : "";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-wsx-bunadd]"); if (!b) return; e.preventDefault();
    const B = WS_BUN.find((o) => o.id === b.dataset.wsxBunadd); if (!B) return; let n = 0, miss = 0;
    for (const i of B.items) { const x = (WSI || []).find((o) => o.id === i.id); if (!x || x.oos) { miss++; continue; } const have = cart.filter((l) => l.id === "ws:" + x.id).reduce((a, l) => a + l.qty, 0); if (have >= i.q) { n++; continue; } if (wsAddDefault(x, i.q - have)) n++; else miss++; }
    renderCount();
    if (miss) toast(`انضاف ${n} من الباقة. ${miss} بدها تختار القياس من صفحتها`); else { toast("🎁 انضافت الباقة للسلة"); navTo("#/cart"); }
  });
  // طلب سريع: جدول بكل المنتجات المسعّرة، التاجر بيكتب الكمية وبيضيف الكل بكبسة
  async function wsQuick() {
    app.onclick = null; app.onchange = null; app.oninput = null; document.title = "طلب سريع | الجملة";
    app.innerHTML = `<div class="loading">جاري التحميل…</div>`;
    const items = await wsFetch(); if (items === false) { location.replace("#/account"); return; }
    if (curRoute() !== "/wholesale/~quick") return;
    const L = (items || []).filter((x) => !x.inbox && wsMinPrice(x) != null).sort((a, b) => String(a.model || a.name || "").localeCompare(String(b.model || b.name || ""), "ar", { numeric: true }));
    const row = (x) => { const sz = (x.sizes || []).filter((t) => String(t).trim()), ser = wsSerie(x), pr = ser ? ser.price : wsMinPrice(x);
      return `<div class="wsq-row${x.oos ? " oos" : ""}" data-q="${esc([x.name, ...wsMds(x).flatMap((m) => [m, wsMdc(m)])].filter(Boolean).join(" "))}"><img src="${esc(imgW(x.img, 120))}" alt="" loading="lazy"><span class="wsq-n"><b>${esc(x.name || "منتج")}</b><small>${wsMdH(x)}</small></span><span class="wsq-p" dir="ltr">${money(pr)}${ser ? "<small> / سيري</small>" : sz.length > 1 ? "<small>+</small>" : ""}</span>${x.oos ? `<em class="wsq-oos">خلص</em>` : sz.length > 1 && !ser ? `<select data-wsq-s="${esc(x.id)}"><option value="">القياس</option>${sz.map((t) => `<option>${esc(t)}</option>`).join("")}</select>` : "<span></span>"}${x.oos ? "<span></span>" : `<input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-wsq="${esc(x.id)}" aria-label="الكمية">`}</div>`; };
    app.innerHTML = `<section class="wsx wsq"><div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/wholesale">الجملة</a></div><header class="wsx-vhead"><span class="wsx-vic">${wsIc("bolt")}</span><div><h1 class="page-title">طلب سريع</h1><small>اكتب الكمية جنب كل منتج بدك ياه، وبعدين «ضيف الكل للسلة». المنتجات يلي إلها ألوان بتنضاف «تشكيلة».</small></div></header>
      <div class="wsx-search">${wsIc("search")}<input type="search" data-wsq-f placeholder="ابحث بالاسم أو رقم الموديل…" autocomplete="off"></div>
      <div class="wsq-list">${L.map(row).join("") || `<div class="empty"><b>ما في منتجات مسعّرة لهلق</b></div>`}</div>
      <div class="wsq-bar"><span data-wsq-sum>ما اخترت شي لسا</span><button type="button" class="btn btn-red" data-wsq-go disabled>ضيف الكل للسلة</button></div></section>`;
    const sum = () => { let n = 0, t = 0; app.querySelectorAll("[data-wsq]").forEach((i) => { const q = Math.max(0, parseInt(i.value) || 0); if (!q) return; const x = L.find((o) => o.id === i.dataset.wsq), ser = x && wsSerie(x); n += q; t += q * ((ser ? ser.price : wsMinPrice(x)) || 0); });
      app.querySelector("[data-wsq-sum]").innerHTML = n ? `<b>${n}</b> ${n === 1 ? "قطعة" : "قطعة/سيري"} · تقريباً <b dir="ltr">${money(t)}</b>` : "ما اخترت شي لسا"; app.querySelector("[data-wsq-go]").disabled = !n; };
    app.oninput = (e) => { if (e.target.matches("[data-wsq]")) sum(); if (e.target.matches("[data-wsq-f]")) { const q = e.target.value.trim().toLowerCase(); app.querySelectorAll(".wsq-row").forEach((r) => { r.hidden = !!q && !r.dataset.q.toLowerCase().includes(q); }); } };
    app.onclick = (e) => { if (!e.target.closest("[data-wsq-go]")) return; let n = 0; const need = [];
      app.querySelectorAll("[data-wsq]").forEach((i) => { const q = Math.max(0, parseInt(i.value) || 0); if (!q) return; const x = L.find((o) => o.id === i.dataset.wsq); if (!x) return;
        const sz = (x.sizes || []).filter((t) => String(t).trim()); if (sz.length > 1 && !wsSerie(x)) { const sv = (app.querySelector(`[data-wsq-s="${CSS.escape(x.id)}"]`) || {}).value; if (!sv) { need.push(x.name || "منتج"); return; } const cs = wsCs(x), c0 = cs.length === 1 ? cs[0] : cs.length > 1 ? WS_MIX : null, v = wsVar(x, sv), pr = v && wsNum(v.price) != null ? wsNum(v.price) : wsNum(x.price); if (pr == null) return; wsCartAdd(x, c0, sv, pr, wsKo(x) || x.model || "", q); n++; return; }
        if (wsAddDefault(x, q)) n++; });
      if (need.length) { toast("اختار القياس لـ: " + need.slice(0, 3).join("، ")); if (!n) return; }
      renderCount(); toast(`✅ انضاف ${n} منتج للسلة`); navTo("#/cart"); };
  }
  // صاحب المتجر: محرّر الباقات
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-wsx-bunedit]"); if (!b) return; e.preventDefault();
    const items = (WSI || []).filter((x) => !x.inbox && wsMinPrice(x) != null); let B = JSON.parse(JSON.stringify(WS_BUN || []));
    const draw = (body) => { body.innerHTML = `<div class="wsb-ed">${B.map((x, bi) => `<div class="wsb-card"><div class="wsb-h"><input data-bn="${bi}" value="${esc(x.name)}" placeholder="اسم الباقة" maxlength="60"><label>خصم <input type="number" min="1" max="30" data-bp="${bi}" value="${x.pct}" dir="ltr">%</label><button type="button" data-bdel="${bi}" class="btn btn-ghost sm">حذف</button></div>
        ${x.items.map((i, ii) => { const it = items.find((o) => o.id === i.id); return `<div class="wsb-it"><span>${esc(it ? it.name + (wsMd(it) ? " #" + wsMd(it) : "") : "منتج انشال")}</span><input type="number" min="1" data-bq="${bi}_${ii}" value="${i.q}" dir="ltr"><button type="button" data-bidel="${bi}_${ii}">✕</button></div>`; }).join("")}
        <select data-badd="${bi}"><option value="">+ ضيف منتج للباقة…</option>${items.map((o) => `<option value="${esc(o.id)}">${esc((o.name || "منتج") + (wsMd(o) ? " #" + wsMd(o) : ""))}</option>`).join("")}</select></div>`).join("")}
        <button type="button" class="btn btn-ghost" data-bnew>+ باقة جديدة</button><small class="wsx-of-note">الباقة لازم يكون فيها منتجين أو أكتر. الخصم بينحسب بس إذا التاجر أخد كل منتجات الباقة بالكمية يلي حاططها (أو أكتر)، وبينضاف فوق باقي العروض.</small><button type="button" class="btn btn-red" data-bsave>حفظ الباقات</button></div>`; };
    openSheet("🎁 باقات الجملة", `<div data-wsb></div>`, (body) => { const box = body.querySelector("[data-wsb]"); draw(box);
      box.oninput = (ev) => { const t = ev.target; if (t.dataset.bn != null) B[+t.dataset.bn].name = t.value; if (t.dataset.bp != null) B[+t.dataset.bp].pct = +t.value || 0; if (t.dataset.bq != null) { const [bi, ii] = t.dataset.bq.split("_").map(Number); B[bi].items[ii].q = Math.max(1, parseInt(t.value) || 1); } };
      box.onchange = (ev) => { const t = ev.target; if (t.dataset.badd != null && t.value) { const L = B[+t.dataset.badd].items; if (!L.some((i) => i.id === t.value)) L.push({ id: t.value, q: 12 }); draw(box); } };
      box.onclick = async (ev) => { const t = ev.target.closest("button"); if (!t) return;
        if (t.dataset.bnew != null) { B.push({ id: "b" + Date.now().toString(36), name: "باقة " + (B.length + 1), pct: 3, items: [] }); draw(box); }
        else if (t.dataset.bdel != null) { B.splice(+t.dataset.bdel, 1); draw(box); }
        else if (t.dataset.bidel != null) { const [bi, ii] = t.dataset.bidel.split("_").map(Number); B[bi].items.splice(ii, 1); draw(box); }
        else if (t.dataset.bsave != null) { const bad = B.find((x) => x.items.length < 2 || !(x.pct > 0)); if (bad) { toast(`«${bad.name}» بدها منتجين عالأقل وخصم أكبر من 0`); return; } t.disabled = true;
          try { const j = await wsOwnPost({ act: "bundles", bundles: B }); WS_BUN = j.bundles; store.set("ko_wsbun", WS_BUN); closeSheet(); toast("✅ انحفظت الباقات"); if (/^\/wholesale/.test(curRoute())) wholesalePage(); } catch (er) { t.disabled = false; toast("ما زبط: " + esc(er.message)); } } };
    });
  });
  // صاحب المتجر: «📢 وصل جديد» ← معاينة، وبعدين بعت للتجار
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-wsx-news]"); if (!b) return; e.preventDefault();
    let j; try { j = await wsOwnPost({ act: "news", dry: 1 }); } catch (er) { toast(esc(er.message)); return; }
    openSheet("📢 وصل جديد للتجار", `<p>رح تنبعت رسالة واتساب لـ <b>${j.to}</b> تاجر جملة، إنو وصل <b>${j.n}</b> منتج جديد بآخر 7 أيام، مع أول 5:</p><pre class="wsn-pre">${esc(j.text)}</pre><small class="wsx-of-note">الرسالة بتنبعت من البوت، وحدة كل ثانية ونص.</small><button type="button" class="btn btn-red" data-wsn-go>ابعت هلق</button>`, (body) => {
      body.querySelector("[data-wsn-go]").onclick = async (ev) => { ev.target.disabled = true; ev.target.textContent = "عم تنبعت…"; try { const r = await wsOwnPost({ act: "news" }); closeSheet(); toast(`✅ انبعتت لـ ${r.sent} تاجر`); } catch (er) { ev.target.disabled = false; ev.target.textContent = "ابعت هلق"; toast("ما زبط: " + esc(er.message)); } };
    });
  });
  // صاحب المتجر: «📊 تقرير الجملة»: أكتر الموديلات انطلبت (60 يوم) + التجار وآخر طلب (يلي وقفو أول)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-wsx-report]"); if (!b) return; e.preventDefault();
    let j; try { j = await wsOwnPost({ act: "report" }); } catch (er) { toast(esc(er.message)); return; }
    const top = Object.entries(WS_SOLD || {}).sort((a, c) => c[1] - a[1]).slice(0, 15).map(([id, n]) => { const x = (WSI || []).find((o) => o.id === id); return `<li><span>${esc(x ? (x.name || "منتج") + (wsMd(x) ? " #" + wsMd(x) : "") : id)}</span><b>${n} طلب</b></li>`; }).join("");
    const ago = (t) => (t ? Math.floor((Date.now() - t) / 864e5) : -1);
    const tr = j.traders.map((t) => { const d = ago(t.last); return `<li class="${d < 0 || d > 30 ? "late" : ""}"><span>${esc(t.name || "تاجر")} <small dir="ltr">${esc(t.phone)}</small></span><b>${d < 0 ? "ما طلب أبداً" : d === 0 ? "طلب اليوم" : "آخر طلب من " + d + " يوم"}</b></li>`; }).join("");
    openSheet("📊 تقرير الجملة", `<h3 class="wsr-h">أكتر الموديلات انطلبت (آخر 60 يوم)</h3><ol class="wsr">${top || "<li>ما في طلبات جملة لسا</li>"}</ol><h3 class="wsr-h">التجار وآخر طلب (يلي وقفو أول)</h3><ul class="wsr">${tr || "<li>ما في تجار</li>"}</ul><small class="wsx-of-note">الأحمر: صرلو أكتر من 30 يوم ما طلب، أو ما طلب أبداً.</small>`);
  });
  // «خلص / رجع» (صاحب المتجر) و«خبّرني لما يرجع» (التاجر) بصفحة منتج الجملة
  document.addEventListener("click", async (e) => {
    const o = e.target.closest("[data-wsx-oos]"), w = e.target.closest("[data-wsx-wait]"); if (!o && !w) return; e.preventDefault();
    if (o) { const on = o.dataset.on === "1"; o.disabled = true; try { const j = await wsOwnPost({ act: "oos", id: o.dataset.wsxOos, on }); const x = (WSI || []).find((q) => q.id === o.dataset.wsxOos); if (x) { if (on) x.oos = 1; else delete x.oos; } toast(on ? "انعلّم «خلص»" : `رجع متوفّر ✓${j.told ? ` وانبعت لـ ${j.told} تاجر` : ""}`); wsProduct(o.dataset.wsxOos); } catch (er) { o.disabled = false; toast("ما زبط: " + esc(er.message)); } return; }
    w.disabled = true; try { const r = await fetch("/api/wholesale/wait", { method: "POST", headers: wsTok(), body: JSON.stringify({ id: w.dataset.wsxWait }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "ما زبط"); w.textContent = "✓ رح نخبّرك عالواتساب لما يرجع"; } catch (er) { w.disabled = false; toast("ما زبط: " + esc(er.message)); }
  });
  async function wsTraderFill() {
    const el = app.querySelector("[data-wsx-trader]"); if (!el) return;
    const L = WS_OFF.loyal, on = wsLoyalOn(), days = WS_LOYAL.last ? Math.floor((Date.now() - WS_LOYAL.last) / 864e5) : -1;
    let last = null;
    if (WS_LOYAL.last) { try { const A = acct(), r = await fetch("/api/acct/orders", { cache: "no-store", headers: A && A.token ? { authorization: "Bearer " + A.token } : {} }), j = await r.json(); last = (j.orders || []).find((o) => o.status !== "cancelled" && (o.items || []).some((it) => /^ws:/.test(it.id))) || null; } catch {} }
    if (!el.isConnected) return;
    const msg = on ? `${wsIc("clock")}<span><b>إنت تاجر دائم:</b> خصمك ${L.pct}% على كل طلبية، بيضل ${wsN(wsLoyalLeft(), "يوم", "يومين", "أيام", "يوم")} كمان</span>`
      : days >= 0 ? `${wsIc("clock")}<span>آخر طلب جملة إلك كان من ${wsN(Math.max(1, days), "يوم", "يومين", "أيام", "يوم")}. جدّد بضاعتك${L.pct > 0 ? `، وبعدها كل طلبية خلال ${L.days} يوم خصمها ${L.pct}%` : ""}</span>` : "";
    const ws = last ? last.items.filter((it) => /^ws:/.test(it.id)) : [];
    el.innerHTML = (msg ? `<div class="wsx-trader-t">${msg}</div>` : "") + (ws.length ? `<button type="button" class="wsx-reorder" data-wsx-reorder>${wsIc("undo")}<span>اطلب نفس طلبك الماضي (${ws.length === 1 ? "منتج واحد" : ws.length === 2 ? "منتجين" : ws.length + (ws.length <= 10 ? " منتجات" : " منتج")})</span></button>` : "");
    el.hidden = !el.innerHTML; el._last = ws;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-wsx-reorder]"); if (!b) return; e.preventDefault();
    const box = b.closest("[data-wsx-trader]"), L = (box && box._last) || []; let n = 0, miss = 0;
    for (const it of L) {
      const x = (WSI || []).find((o) => "ws:" + o.id === it.id); if (!x) { miss++; continue; }
      const parts = String(it.opt || "").split(" · ").map((t) => t.trim()).filter((t) => t && !/^خصم /.test(t));
      const c0 = parts.some((t) => /^تشكيلة/.test(t)) ? WS_MIX : wsCs(x).find((c) => parts.includes(c.name)) || null, ser = wsSerie(x), md = wsKo(x) || x.model || "", q = Math.max(1, +it.qty || 1);
      if (wsCs(x).length && !c0) { miss++; continue; }
      if (ser) { if (ser.price == null) { miss++; continue; } wsCartAdd(x, c0, "سيري", ser.price, md, q, ser); n++; continue; }
      const size = parts.find((t) => (x.sizes || []).some((z) => wsSame(z, t))) || "", v = wsVar(x, size), pr = v && wsNum(v.price) != null ? wsNum(v.price) : wsNum(x.price);
      if (pr == null || ((x.sizes || []).length && !size)) { miss++; continue; }
      wsCartAdd(x, c0, size, pr, md, q); n++;
    }
    renderCount();
    if (!n) { toast("ما قدرنا نرجّع ولا منتج من طلبك الماضي (يمكن تغيّرو أو انشالو)"); return; }
    toast(`رجعنا عبّينا السلة بـ ${n} من طلبك الماضي${miss ? ` (و${miss} ما عاد موجودين)` : ""}`); navTo("#/cart");
  });
  // «عروض الجملة» لصاحب المتجر: الخصم العام على قيمة الطلبية، وأيام ونسبة التاجر الدائم (0 = العرض موقّف)
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-wsx-offers]"); if (!b) return; e.preventDefault(); if (!WSI_AT) await wsFetch(true); // الأرقام من السيرفر، مو من ذاكرة الجهاز
    const L = WS_OFF.loyal, f = (k, lb, v, u) => `<label class="wsx-of"><span>${lb}</span><span class="wsx-of-in"><input type="number" inputmode="decimal" min="0" step="any" dir="ltr" data-of="${k}" value="${v}"><small>${u}</small></span></label>`;
    openSheet("عروض الجملة", `<form class="wsx-ofs" data-wsx-ofs>${f("ldays", "التاجر الدائم: طلب جملة خلال", L.days, "يوم")}${f("lpct", "نسبة التاجر الدائم", L.pct, "%")}<fieldset class="wsx-off"><legend>خصم عام (على قيمة الطلبية كلها)</legend>${[0, 1, 2, 3].map((i) => { const x = (WS_OFF.order || [])[i] || {}; return `<div class="wsx-ofr"><span>من</span><input type="number" inputmode="decimal" min="0" step="any" dir="ltr" data-of="of${i}" value="${x.from || ""}" aria-label="من كم دولار"><span>$ خصم</span><input type="number" inputmode="decimal" min="0" max="60" step="any" dir="ltr" data-of="op${i}" value="${x.pct || ""}" aria-label="نسبة الخصم"><span>%</span></div>`; }).join("")}<label class="wsx-of"><span>تاجر دائم وطلبيتو كبيرة</span><select data-of="mix"><option value="max"${WS_OFF.mix === "sum" ? "" : " selected"}>الخصم الأكبر بس</option><option value="sum"${WS_OFF.mix === "sum" ? " selected" : ""}>بيجتمعو</option></select></label></fieldset><fieldset class="wsx-off"><legend>حماية ربحك (بتبيّن إلك بس)</legend><small class="wsx-of-note">الخصم بيوقف لحالو قبل ما تخسر بالقطعة. إذا تركت كم بتاخدو فاضي، بيوقف عند السعر المكتوب.</small>${f("floor", "أقل ربح بكل قطعة", WS_OFF.floor == null ? "" : WS_OFF.floor, "% (فاضي = بلا حماية)")}${WS_GSEC.map(([k, n, c]) => { const r = (WS_OFF.real || {})[k] || {}; return `<div class="wsx-ofr" data-real="${esc(k)}"><span class="n">${esc(n)} <small>(${c})</small>: بتاخدو أقل من المكتوب بـ</span><input type="number" inputmode="decimal" min="0" max="90" step="any" dir="ltr" data-rp value="${r.p || ""}" aria-label="بالمية"><span>%</span><input type="number" inputmode="decimal" min="0" step="any" dir="ltr" data-ru value="${r.u || ""}" aria-label="بالدولار"><span>$</span></div>`; }).join("")}<div data-oft></div></fieldset>${f("min", "الحد الأدنى لطلب الجملة", +WS_OFF.min || 0, "$ (0 = بلا)")}${f("vpct", "⭐ نسبة التاجر المميّز", +(WS_OFF.vip && WS_OFF.vip.pct) || 0, "%")}<label class="wsx-of"><span>⭐ أرقام التجار المميّزين</span><textarea data-of="vph" rows="2" dir="ltr" placeholder="09xxxxxxxx 09xxxxxxxx">${esc(((WS_OFF.vip && WS_OFF.vip.phones) || []).join(" "))}</textarea></label><small class="wsx-of-note">حط 0 بالنسبة لتوقّف العرض.</small><button type="submit" class="btn btn-red">احفظ العروض</button></form>`, (body) => {
      // (v885) شو بيضلّو ربح: قطعة سعرو المكتوب فيها 5$، بعد كل خصم، لكل قسم (الأحمر = وقفت الحماية الخصم)
      const q = (k) => body.querySelector(`[data-of="${k}"]`), nv = (el) => { const t = String((el && el.value) || "").trim(); return t === "" ? null : +t; };
      const ord = () => [0, 1, 2, 3].map((i) => ({ from: nv(q("of" + i)) || 0, pct: nv(q("op" + i)) || 0 })).filter((x) => x.from > 0 && x.pct > 0).sort((a, z) => a.from - z.from);
      const real = () => Object.fromEntries([...body.querySelectorAll("[data-real]")].map((r) => [r.dataset.real, { p: nv(r.querySelector("[data-rp]")) || 0, u: nv(r.querySelector("[data-ru]")) || 0 }]));
      const calc = () => { const box = body.querySelector("[data-oft]"), R = real(), fl = nv(q("floor")), C = 5, P = wsMarkC(C), L = [...new Set([nv(q("lpct")) || 0, ...ord().map((x) => x.pct)])].filter(Boolean).sort((a, z) => a - z); if (!box || !WS_GSEC.length || !L.length) return;
        box.innerHTML = `<table class="wsx-oft"><caption>قطعة مكتوب سعرها ${wsMoney(C)}: ربحك بعد الخصم</caption><tr><th>خصم</th>${WS_GSEC.map((s) => `<th>${esc(s[1])}</th>`).join("")}</tr>${L.map((d) => `<tr><td>${d}%</td>${WS_GSEC.map(([k]) => { const r = R[k] || { p: 0, u: 0 }, c = Math.max(0, C * (1 - r.p / 100) - r.u), cap = fl == null ? 100 : Math.max(0, Math.floor((1 - (c * (1 + fl / 100)) / P) * 100 + 1e-7)), d1 = Math.min(d, cap), pr = Math.round(P * (100 - d1)) / 100 - c; return `<td class="${pr < -0.004 ? "bad" : d1 < d ? "cut" : ""}"><b dir="ltr">${esc(wsMoney(pr))}</b>${d1 < d ? `<small>وقف عند ${d1}%</small>` : ""}</td>`; }).join("")}</tr>`).join("")}</table>`; };
      calc(); body.querySelector("[data-wsx-ofs]").oninput = calc;
      body.querySelector("[data-wsx-ofs]").onsubmit = async (ev) => {
        ev.preventDefault(); const g = (k) => +body.querySelector(`[data-of="${k}"]`).value, btn = ev.target.querySelector("button[type=submit]"); btn.disabled = true;
        try {
          const r = await fetch("/api/wholesale/own", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") }, body: JSON.stringify({ act: "offers", ov: 2, loyal: { days: g("ldays"), pct: g("lpct") }, order: ord(), mix: q("mix").value, floor: nv(q("floor")), ...(WS_GSEC.length ? { real: { ...(WS_OFF.real || {}), ...real() } } : {}), min: g("min"), vip: { pct: g("vpct"), phones: body.querySelector('[data-of="vph"]').value } }) });
          const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "ما زبط");
          WS_OFF = j.offers; store.set("ko_wsoff2", WS_OFF); closeSheet(); toast("✅ انحفظت عروض الجملة"); setTimeout(() => { if (/^\/wholesale/.test(curRoute())) wholesalePage(); }, 60);
        } catch (err) { btn.disabled = false; toast("ما زبط: " + esc(err.message)); }
      };
    });
  });
  // (v771) «زيادة على أسعارك»: صاحب المتجر بيختار النسبة يلي بتنزاد على أسعارو، والتجار بيشوفو السعر بعد الزيادة وبيطلبو فيه
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-wsx-markup]"); if (!b) return; e.preventDefault();
    openSheet("زيادة على أسعارك للتجار", `<div class="wsx-mk" data-wsx-mkf>
      <p class="wsx-mk-note">الأسعار يلي كاتبها بالجملة هيي سعرك. اختار قديش بدك تزيد عليها، والتجار بيشوفو السعر بعد الزيادة وبيطلبو فيه. إنت بتضل تشوف سعرك تحت سعر التاجر بكل منتج.</p>
      <div class="wsx-mk-chips">${[0, 10, 15, 20, 25, 30].map((n) => `<button type="button" data-mkn="${n}">${n ? n + "%" : "بلا زيادة"}</button>`).join("")}</div>
      <label class="wsx-mk-in"><span>أو اكتب النسبة</span><span class="wsx-mk-box"><input type="number" inputmode="decimal" min="0" max="300" step="0.5" dir="ltr" data-mk value="${+WS_MARK || 0}" aria-label="النسبة"><b>%</b></span></label>
      <div class="wsx-mk-ex" data-mkex></div>
      <button type="button" class="btn btn-red wsx-mk-save" data-mksave>احفظ</button></div>`, (body) => {
      const box = body.querySelector("[data-wsx-mkf]"), inp = box.querySelector("[data-mk]"), ex = box.querySelector("[data-mkex]");
      const val = () => { const t = String(inp.value == null ? "" : inp.value).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim(), n = +t; return t === "" ? 0 : isFinite(n) ? n : NaN; };
      const show = () => { const n = val(), ok = n >= 0 && n <= 300;
        box.querySelectorAll("[data-mkn]").forEach((c) => c.classList.toggle("on", ok && +c.dataset.mkn === n));
        ex.innerHTML = !ok ? "اكتب نسبة من 0 لـ 300" : n > 0 ? `مثلاً: منتج سعرك <bdi dir="ltr">$10</bdi> ← التاجر بيشوفو <b dir="ltr">${esc(wsMoney(Math.round(10 * (100 + n) + 1e-7) / 100))}</b>` : "التجار بيشوفو أسعارك متل ما هيي، بلا زيادة"; };
      show(); box.oninput = show;
      box.onclick = async (ev) => {
        const c = ev.target.closest("[data-mkn]"); if (c) { inp.value = c.dataset.mkn; show(); return; }
        const sv = ev.target.closest("[data-mksave]"); if (!sv) return;
        const n = val(); if (!(n >= 0 && n <= 300)) { toast("اكتب نسبة من 0 لـ 300"); return; }
        sv.disabled = true;
        try {
          const j = await wsOwnPost({ act: "markup", pct: n });
          WS_MARK = +j.markup || 0; wsReMark(); WS_HOLD = Date.now() + 8000; closeSheet();
          toast(WS_MARK > 0 ? `✅ صار التجار يشوفو الأسعار <bdi dir="ltr">+${+WS_MARK}%</bdi>` : "✅ التجار بيشوفو أسعارك بلا زيادة");
          setTimeout(() => { if (/^\/wholesale/.test(curRoute())) { WS_KEEP = null; wholesalePage(); } }, 60);
        } catch (er) { sv.disabled = false; toast("ما زبط: " + esc(er.message)); }
      };
    });
  });
  // (v486) سلة الجملة صارت نفس سلة الموقع: الطلب بيمرق من «إتمام الطلب» وبيطلع بالطلبات باللوحة (صاحب المتجر: «ليش واتساب، خلّي الطلب نظامي متل سلة الموقع»)
  const wsInCart = () => cart.filter((l) => /^ws:/.test(l.id)).reduce((n, l) => n + l.qty * ((l.ws && l.ws.n) || 1), 0); // السيري = عدد قطعو
  function wsCartSync() { // (v771) بيرجع true إذا تغيّر شي
    if (!WSI) return false; let ch = false;
    for (const l of cart) { if (!/^ws:/.test(l.id) || !l.wsp) continue; const x = WSI.find((o) => o.id === l.id.slice(3)); if (!x) continue;
      const ser = wsSerie(x), s = (l.ws && l.ws.s) || "", v = ser ? null : wsVar(x, s), pr = ser ? ser.price : v && wsNum(v.price) != null ? wsNum(v.price) : wsNum(x.price);
      if (pr != null && +pr !== +l.wsp.price) { l.wsp.price = pr; ch = true; } if ((x.cap ?? null) !== (l.wsp.cap ?? null)) { if (x.cap == null) delete l.wsp.cap; else l.wsp.cap = x.cap; ch = true; } const md = wsKo(x) || (WS_OWN ? x.model : "") || ""; if (md !== (l.wsp.model || "")) { l.wsp.model = md; ch = true; } } // (v889) سلة قديمة فيها الرقم الأساسي: بيصير رقم KO
    if (ch) saveCart(); return ch;
  }
  function wsCartAdd(x, c0, size, price, model, qty, ser) {
    const id = "ws:" + x.id, opt = [c0 ? c0.name : "", ser ? `سيري ${ser.label} (${wsPcs(ser.n)})` : size].filter(Boolean).join(" · ");
    const wsp = { name: x.name || "", model: model || "", price: price == null ? 0 : price, image: (c0 && c0.img) || x.img, ...(x.cap != null ? { cap: x.cap } : {}) };
    const line = cart.find((l) => cartKey(l.id, l.opt) === cartKey(id, opt));
    if (line) { line.qty = Math.min(100000, line.qty + qty); line.wsp = wsp; } else cart.push({ id, opt, qty, wsp, ws: { c: c0 ? c0.name : "", s: ser ? "سيري" : size || "", ...(ser ? { n: ser.n } : {}) } });
    setCartMode("w");
    saveCart(); wsCartRender(); fnEv("cart", "", 1);
  }
  function wsMigrate() { // سلة الجملة القديمة (v480–v485، ko_wscart) بتنتقل لسلة الموقع مرة وحدة
    const old = store.get("ko_wscart", null); if (!Array.isArray(old) || !old.length) return;
    for (const l of old) if (l && l.qty > 0 && l.id) { const id = "ws:" + l.id, opt = [l.color, l.size].filter(Boolean).join(" · "); if (!cart.some((c) => cartKey(c.id, c.opt) === cartKey(id, opt))) cart.push({ id, opt, qty: l.qty, wsp: { name: l.name || "", model: l.model || "", price: l.price == null ? 0 : l.price, image: l.img || "" }, ws: { c: l.color || "", s: l.size || "" } }); }
    store.set("ko_wscart", []); saveCart();
  }
  function wsCartRender() {
    const el = app.querySelector("[data-wsx-cart]"); if (!el) return;
    const n = wsInCart(); el.hidden = !n;
    const nd = n ? wsNeed(cart.filter((l) => /^ws:/.test(l.id)).map((l) => ({ ...l, p: wsProd(l) }))) : 0;
    el.innerHTML = n ? `<span>${ICON.cart}<span>بالسلة <b>${n}</b> قطعة جملة${nd ? `<small>ضايلك <bdi dir="ltr">${money(nd)}</bdi> لأقل طلبية</small>` : ""}</span></span><a class="btn btn-red" href="#/cart">كمّل الطلب</a>` : "";
  }
  // صفحة منتج الجملة: متل صفحة منتج المفرق (المعرض يمين/فوق، والخيارات جنبو/تحتو)
  async function wsProduct(id) {
    app.onclick = null; app.onchange = null; app.oninput = null;
    let items = WSI;
    if (!items || !items.some((o) => o.id === id)) { app.innerHTML = `<div class="loading">جاري التحميل…</div>`; items = await wsFetch(true, id); }
    if (items === false) { location.replace("#/account"); return; }
    if (curRoute() !== "/wholesale/" + id) return; // الزبون راح لصفحة تانية (الموقع بيستعمل روابط /ar/… مو #)
    const x = (items || []).find((o) => o.id === id);
    if (!x) { app.innerHTML = `<div class="empty"><b>${items === null ? "ما قدرنا نجيب المنتج" : "هالمنتج مو موجود"}</b>${items === null ? "تأكّد من النت وجرّب كمان مرة." : "يمكن انشال من الجملة."}<a href="#/wholesale">رجوع للجملة</a></div>`; return; }
    document.title = (x.name || "منتج جملة") + " | الجملة"; WS_PT = Date.now();
    const cs = wsCs(x), sz = Array.isArray(x.sizes) ? x.sizes.filter((s) => String(s).trim()) : [], pics = wsPics(x), many = pics.length > 1;
    const ser = wsSerie(x); // حذاء كرة قدم: الشرا بالسيري (قطعة من كل نمرة)، والعدد = كم سيري
    const st = { ci: cs.length === 1 ? 0 : cs.length > 1 ? -2 : -1, /* -2 = «تشكيلة» (مختارة من الأول) */ si: sz.length === 1 && !ser ? 0 : -1, q: ser ? 1 : 12, custom: false, added: "", sell: null }; // (15/12/2026) البداية دزينة
    const slide = (p, i) => `<div class="wsp-sl" data-wsz="${i}">${p.u ? `<img src="${esc(imgW(p.u, 1080))}"${imgSet(p.u, PDP_W, PDP_SIZES)} alt="${esc(x.name || "")} ${i + 1}" ${i ? 'loading="lazy" decoding="async"' : 'fetchpriority="high"'} draggable="false">` : wsCropHtml(x, p.crop)}</div>`;
    app.innerHTML = `<div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/wholesale">الجملة</a></div>
      <div class="pdp wsp">
        <div class="pdp-media"><div class="gal-wrap">
          <div class="wsp-gal" data-wsg>${pics.map(slide).join("")}</div>
          ${many ? `<span class="gal-count" data-wsc dir="ltr">1/${pics.length}</span>
          <button type="button" class="wsp-arrow next" data-wsn="1" aria-label="الصورة التالية">${ICON.chev}</button><button type="button" class="wsp-arrow prev" data-wsn="-1" aria-label="الصورة السابقة">${ICON.chev}</button>` : ""}
        </div>
        ${many ? `<div class="dots" data-wsd>${pics.map((_, i) => `<span class="${i ? "" : "on"}"></span>`).join("")}</div>
        <div class="pdp-thumbs wsp-thumbs">${pics.map((p, i) => `<button type="button" class="${i ? "" : "on"}" data-wst="${i}" aria-label="صورة ${i + 1}">${p.u ? `<img src="${esc(imgW(p.u, 160))}" alt="" loading="lazy" decoding="async">` : `<i style="background:${esc(p.crop.hex || "#888")}"></i>`}${WS_OWN && (p.k !== "img" || pics.length > 1) ? `<span class="wst-x" role="button" aria-label="احذف هالصورة" data-wsown="${p.k === "img" ? "delmain" : p.k ? "delpic" : "delcol"}" data-id="${esc(x.id)}"${p.k === "img" ? "" : ` data-k="${esc(p.k || p.id)}"`}>×</span>` : ""}</button>`).join("")}</div>` : ""}
        ${WS_OWN ? `<div class="wsp-own"><div class="wsp-own-h">${wsIc("gear")}<b>أدوات صاحب المتجر</b></div>${wsShoe(x) && !ser ? `<small class="wso-hint wso-warn">هالحذاء ما إلو نمر كفاية، فعم ينباع بالقطعة. حط النمر من «إعدادات المنتج ← النمر / القياسات» (مثلاً 40-45) وبيصير ينباع بالسيري.</small>` : ""}${many ? `<small class="wso-hint">اضغط مطوّل على صورة صغيرة واسحبها قبل أو بعد لتغيّر الترتيب</small>` : ""}<div class="wsp-cur" data-wspcur></div><details class="wsp-more"><summary>إعدادات المنتج</summary>${wsOwnBar(x, true)}</details></div>` : ""}
        ${WS_OWN && (x.sides || []).length ? `<div class="wsp-orig"><div class="wsp-orig-h"><b>صور تانية لنفس المنتج (من الواتساب)</b><small>انضمّو لهالمنتج لحالهن. بيطلعو للزباين بعد ما يتعدّلو</small></div><div style="display:flex;gap:6px;flex-wrap:wrap">${x.sides.map((u, i) => `<img src="${esc(imgW(u, 240))}" alt="" loading="lazy" style="width:110px;height:110px;object-fit:contain;background:#fff;border-radius:10px">${x["img" + (5 + i)] ? "" : `<small style="align-self:center">⏳</small>`}`).join("")}</div></div>` : ""}
        ${WS_OWN && x.orig && x.orig !== x.img ? `<div class="wsp-orig"><div class="wsp-orig-h"><b>الصورة الأصلية</b><small>قبل التعديل، بتبيّن إلك بس لتقارن</small></div><button type="button" class="wsp-orig-im" data-wsorig><img src="${esc(imgW(x.orig, 720))}" alt="الصورة الأصلية قبل التعديل" loading="lazy" decoding="async"></button></div>` : ""}
        </div>
        <div class="pdp-info wsp-info" data-wsi></div>
      </div>`;
    // (v528) «بكبس على صورة من الصغار، وتحت بيطلعلي حذف / أعد التصميم لهي بس»
    const curBox = app.querySelector("[data-wspcur]");
    const curPic = (i) => { if (!curBox) return; const p = pics[i] || {}, nm = { img: "الصورة الأساسية", img4: "دقة عالية", img2: "واقعية", img3: "رياضي", img5: "الجهة التانية", img6: "الجهة التانية", img7: "الجهة التانية" }[p.k] || "صورة لون";
      const B = (act, t, cls = "") => `<button type="button" class="wsx-ob ${cls}" data-wsown="${act}" data-id="${esc(x.id)}"${p.k && p.k !== "img" ? ` data-k="${p.k}"` : ""}>${wsIc(/del/.test(act) ? "trash" : "wand")}<span>${t}</span></button>`;
      // (14/12/2026) «بدي احذف الصورة يلي كابس عليها بس، مو المنتج كلو»: حذف المنتج صار بـ «⚙️ إعدادات المنتج» بس
      curBox.innerHTML = `<b>${nm}:</b> ` + (p.k === "img" ? (x.ed && !x.job ? B("redesign", "أعد تصميمها") : "<small>عم تتعدّل…</small>") + (pics.length > 1 ? B("delmain", "احذفها", "del") : "")
        : p.k ? B("redopic", "أعد تصميمها") + B("delpic", "احذفها", "del") : p.id ? `<button type="button" class="wsx-ob del" data-wsown="delcol" data-id="${esc(x.id)}" data-k="${esc(p.id)}">${wsIc("trash")}<span>احذفها</span></button>` : ""); };
    curPic(0);
    // (14/12/2026) صاحب المتجر: «اكبس على الصورة المصغّرة بس، مطوّل، واسحبها قبل أو بعد، بلا تعقيدات» — بينحفظ الترتيب فوراً
    if (WS_OWN && many) {
      const strip = app.querySelector(".wsp-thumbs");
      let lt = 0, drag = null, sx = 0, sy = 0, skip = false;
      const pt = (e) => (e.touches ? e.touches[0] || e.changedTouches[0] : e);
      const btns = () => [...strip.querySelectorAll("button[data-wst]")];
      const down = (e) => { const b = e.target.closest("button[data-wst]"); if (!b) return; const q = pt(e); sx = q.clientX; sy = q.clientY; clearTimeout(lt);
        lt = setTimeout(() => { lt = 0; drag = { b, from: btns().indexOf(b), to: null }; b.classList.add("wsd-on"); strip.classList.add("wsd"); try { navigator.vibrate && navigator.vibrate(30); } catch {} }, 450); };
      const move = (e) => { if (!strip.isConnected) return; const q = pt(e);
        if (!drag) { if (lt && Math.abs(q.clientX - sx) + Math.abs(q.clientY - sy) > 10) { clearTimeout(lt); lt = 0; } return; }
        if (e.cancelable) e.preventDefault();
        drag.b.style.transform = `translate(${q.clientX - sx}px,${q.clientY - sy}px)`;
        const tg = btns().find((o) => { if (o === drag.b) return false; const r = o.getBoundingClientRect(); return q.clientX >= r.left && q.clientX <= r.right; });
        btns().forEach((o) => o.classList.toggle("wsd-tg", o === tg)); if (tg) drag.to = btns().indexOf(tg); };
      const up = async () => { clearTimeout(lt); lt = 0; if (!drag) return; const d = drag; drag = null; skip = true; setTimeout(() => { skip = false; }, 350);
        d.b.style.transform = ""; d.b.classList.remove("wsd-on"); strip.classList.remove("wsd"); btns().forEach((o) => o.classList.remove("wsd-tg"));
        if (d.to == null || d.to === d.from) return;
        const order = pics.map((q) => q.id), [m] = order.splice(d.from, 1); order.splice(d.to, 0, m);
        try {
          const r = await fetch("/api/wholesale/own", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") }, body: JSON.stringify({ id: x.id, act: "order", order }) });
          const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "ما زبط");
          x.po = order; WS_DIRTY.set(x.id, "order"); toast("✅ انحفظ ترتيب الصور");
          if (curRoute() === "/wholesale/" + x.id) { const y = window.scrollY; await wholesalePage(x.id); window.scrollTo(0, y); }
        } catch (err) { toast("ما زبط: " + esc(err.message)); } };
      strip.addEventListener("touchstart", down, { passive: true }); strip.addEventListener("touchmove", move, { passive: false }); strip.addEventListener("touchend", up); strip.addEventListener("touchcancel", up);
      strip.addEventListener("mousedown", down); window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
      strip.addEventListener("contextmenu", (e) => e.preventDefault());
      strip.addEventListener("click", (e) => { if (skip) { e.stopPropagation(); e.preventDefault(); } }, true);
    }
    const gal = app.querySelector("[data-wsg]");
    const rtl = () => getComputedStyle(gal).direction === "rtl";
    const cur = () => Math.round(Math.abs(gal.scrollLeft) / Math.max(1, gal.clientWidth));
    const go = (i) => { i = Math.max(0, Math.min(pics.length - 1, i)); gal.scrollTo({ left: (rtl() ? -1 : 1) * i * gal.clientWidth, behavior: document.documentElement.classList.contains("reduce") ? "auto" : "smooth" }); };
    let raf = 0;
    const mark = () => { raf = 0; const i = cur();
      const c = app.querySelector("[data-wsc]"); if (c) c.textContent = `${i + 1}/${pics.length}`;
      app.querySelectorAll("[data-wsd] span").forEach((s, k) => s.classList.toggle("on", k === i));
      app.querySelectorAll("[data-wst]").forEach((b, k) => b.classList.toggle("on", k === i)); curPic(i); };
    gal.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(mark); }, { passive: true });
    const pcs = () => (ser ? st.q * ser.n : st.q); // عدد القطع
    const disc = () => { const b = ser ? ser.price : pick().pr; return b == null ? null : { ...wsDiscOf(b, 0, wsOrdPct(wsOrd0() + b * st.q), x.cap), base: b }; }; // (v885) مع يلي بالسلة: نفس السعر يلي رح يطلعلو فيها
    const tot = () => { const d = disc(); return d ? wsMoney(d.price * st.q) : "—"; };
    const saved = () => { const d = disc(); return d && d.pct ? (d.base - d.price) * st.q : 0; };
    // «احسب ربحك»: سعر بيع مقترح (التاجر بيغيّرو)، وربح القطعة، وربح الكمية كلها بعد العروض
    const pNums = () => { const d = disc(); if (!d) return null; const pc = ser ? (wsNum(x.price) != null ? wsNum(x.price) : d.base / ser.n) : d.base, cost = ser ? d.price / ser.n : d.price; if (st.sell == null) st.sell = wsSug(pc); const p1 = st.sell - cost; return { p1, all: p1 * pcs(), n: pcs() }; };
    const profitH = () => { const P = pNums(); if (!P) return ""; return `<div class="wsx-profit" data-wsprofit><div class="wsx-profit-h">${wsIc("up")}<b>احسب ربحك</b></div><label class="wsx-sell"><span>بتبيع القطعة بـ</span><span class="wsx-sell-in"><b>$</b><input type="number" inputmode="decimal" min="0" step="0.25" dir="ltr" data-sell value="${st.sell}" aria-label="سعر بيعك للقطعة"></span></label><div class="wsx-profit-r"><span>ربحك بالقطعة<b dir="ltr" data-p1>${esc(wsMoney(P.p1))}</b></span><span>ربحك من <i data-pn-l>${esc(wsPcs(P.n))}</i><b dir="ltr" data-pn>${esc(wsMoney(P.all))}</b></span></div><small>السعر المقترح مثال بس، غيّرو حسب سوقك.</small></div>`; };
    const loyalH = () => { const L = WS_OFF.loyal; if (!(L.pct > 0)) return ""; return wsLoyalOn() ? `<div class="wsx-hint ok">${wsIc("clock")}<span>إنت تاجر دائم: خصمك ${L.pct}% على كل طلبية، بيضل ${wsN(wsLoyalLeft(), "يوم", "يومين", "أيام", "يوم")} كمان</span></div>` : `<div class="wsx-hint">${wsIc("clock")}<span>${WS_LOYAL.last ? "اطلب" : "بعد أول طلب جملة، اطلب"} مرة تانية خلال ${L.days} يوم وبيصير خصمك ${L.pct}% على كل طلبية</span></div>`; };
    const ordH = () => { const T = WS_OFF.order || [], d = disc(); if (!T.length || !d) return ""; const t = wsOrd0() + d.base * st.q; return `<div class="wsx-otb"><b>خصم عام على قيمة الطلبية</b>${wsOrdRow(t)}</div>`; };
    const qLbl = () => (ser ? `${st.q} سيري = ${wsPcs(st.q * ser.n)}` : wsPcs(st.q));
    const pick = () => { const c = st.ci >= 0 ? cs[st.ci] : st.ci === -2 ? WS_MIX : null, s = st.si >= 0 ? sz[st.si] : "", v = wsVar(x, s); return { c, s, pr: v && wsNum(v.price) != null ? wsNum(v.price) : wsNum(x.price), md: wsMdH(x, v && v.model) }; };
    const info = app.querySelector("[data-wsi]"); if (ser) info.classList.add("ser");
    const draw = () => {
      const { pr, md } = pick(), mp = wsMinPrice(x), showP = st.si >= 0 || !wsFrom(x) ? pr : mp;
      info.innerHTML = `<h1 dir="auto">${esc(x.name || "منتج جملة")}</h1>
        ${md ? `<div class="wsp-md">الموديل: ${md}</div>` : ""}
        <div class="wsp-price">${showP != null ? `<span class="price">${showP === mp && st.si < 0 && wsFrom(x) ? "<small>من</small> " : ""}<bdi dir="ltr">${esc(wsMoney(showP))}</bdi></span><small>للقطعة</small>` : `<small>السعر بيتأكّد</small>`}</div>
        ${WS_OWN && WS_MARK > 0 ? (() => { const v = st.si >= 0 ? wsVar(x, sz[st.si]) : null, c = st.si >= 0 || !wsFrom(x) ? (v && wsNum(v.cost) != null ? wsNum(v.cost) : wsNum(x.cost)) : wsCostMin(x); return c != null ? `<div class="wsp-cost">${wsIc("np")}<span>سعرك <bdi dir="ltr">${esc(wsMoney(c))}</bdi> · التجار بيشوفو السعر فوق (<bdi dir="ltr">+${+WS_MARK}%</bdi>)</span></div>` : ""; })() : ""}
        ${ser && ser.price != null ? `<div class="wsp-serp"><span>سعر السيري (${wsPcs(ser.n)}):</span><b dir="ltr">${esc(wsMoney(ser.price))}</b><small>الشرا بالسيري بس</small></div>` : ""}
        <div class="wsx-dyn" data-wsdyn>${ordH()}${loyalH()}</div>
        ${cs.length ? `<div class="wsx-row"><span class="wsx-lb">اللون</span><div class="wsx-chips wsp-wrap">${cs.length > 1 ? `<button type="button" class="wsx-c wsx-mix${st.ci === -2 ? " on" : ""}" data-c="mix" aria-pressed="${st.ci === -2}"><i style="background:conic-gradient(${esc(cs.map((k) => k.hex || "#888").join(","))})"></i>تشكيلة</button>` : ""}${cs.map((k, j) => `<button type="button" class="wsx-c${j === st.ci ? " on" : ""}" data-c="${j}" aria-pressed="${j === st.ci}"><i style="background:${esc(k.hex || "#888")}"></i>${esc(k.name)}</button>`).join("")}</div></div>` : ""}
        ${st.ci === -2 ? `<div class="wsx-mixn">${wsIc("misc")}<span>بتحط العدد بس، ونحنا منشكّلك من الألوان المتوفرة (${wsN(cs.length, "لون", "لونين", "ألوان", "لون")})</span></div>` : ""}
        ${ser ? `<div class="wsx-row"><span class="wsx-lb">السيري</span><div class="wsx-ser"><div class="wsx-ser-sz">${ser.sizes.map((z) => `<span dir="ltr">${esc(z)}</span>`).join("")}</div><small>قطعة من كل نمرة · مجموع القطع ${wsPcs(ser.n)}</small></div></div>` : ""}
        ${sz.length && !ser ? `<div class="wsx-row"><span class="wsx-lb">القياس</span><div class="wsx-chips wsp-wrap">${sz.map((k, j) => `<button type="button" class="wsx-s${j === st.si ? " on" : ""}" data-s="${j}" dir="ltr" aria-pressed="${j === st.si}">${esc(k)}</button>`).join("")}</div></div>` : ""}
        <div class="wsx-row"><span class="wsx-lb">${ser ? "كم سيري" : "العدد"}</span><div class="wsx-chips wsp-wrap">${(ser ? [1, 2, 5, 10] : [6, 12, 24, 50, 100]).map((n) => `<button type="button" class="wsx-q${!st.custom && st.q === n ? " on" : ""}" data-qn="${n}" aria-pressed="${!st.custom && st.q === n}">${n}</button>`).join("")}<input class="wsx-qi${st.custom ? " on" : ""}" type="number" min="1" max="100000" inputmode="numeric" dir="ltr" data-qi value="${st.custom ? st.q : ""}" placeholder="عدد تاني" aria-label="عدد تاني"></div></div>
        ${profitH()}
        ${st.added ? `<div class="wsx-added" role="status"><span>${esc(st.added)}</span><a href="#/cart">كمّل الطلب ←</a></div>` : ""}
        <div class="wsx-foot-r wsp-buy"><div class="wsx-tot"><small>المجموع (<span data-qlbl>${esc(qLbl())}</span>)</small><b dir="ltr" data-tot>${esc(tot())}</b><small class="wsx-save" data-save${saved() > 0 ? "" : " hidden"}>وفّرت <bdi dir="ltr">${esc(wsMoney(saved()))}</bdi></small></div>${x.oos ? `<button type="button" class="wsx-add wsx-wait" data-wsx-wait="${esc(x.id)}">🔔 خلص هلق · خبّرني لما يرجع</button>` : `<button type="button" class="wsx-add" data-wsadd>${ICON.cart} أضف للسلة</button>`}</div>${WS_OWN ? `<button type="button" class="wsx-ob" style="margin-top:8px" data-wsx-oos="${esc(x.id)}" data-on="${x.oos ? "0" : "1"}">${x.oos ? "✅ رجع متوفّر (ابعت للي طلبو)" : "⛔ علّمو «خلص»"}</button>` : ""}`;
    };
    draw();
    const live = () => { // بتحديث الأرقام بمحلها (بلا ما تنرسم الخانة يلي عم يكتب فيها)
      const lb = info.querySelector("[data-qlbl]"); if (lb) lb.textContent = qLbl();
      const sm = info.querySelector("[data-tot]"); if (sm) sm.textContent = tot();
      const sv = info.querySelector("[data-save]"); if (sv) { sv.hidden = !(saved() > 0); sv.innerHTML = `وفّرت <bdi dir="ltr">${esc(wsMoney(saved()))}</bdi>`; }
      const dy = info.querySelector("[data-wsdyn]"); if (dy) dy.innerHTML = ordH() + loyalH();
      const P = pNums(); if (P) { const a = info.querySelector("[data-p1]"), b = info.querySelector("[data-pn]"), c = info.querySelector("[data-pn-l]"); if (a) a.textContent = wsMoney(P.p1); if (b) b.textContent = wsMoney(P.all); if (c) c.textContent = wsPcs(P.n); }
    };
    app.oninput = (e) => {
      const sl = e.target.closest("[data-sell]"); if (sl) { st.sell = Math.max(0, +sl.value || 0); live(); return; }
      const qi = e.target.closest("[data-qi]"); if (!qi) return;
      const n = Math.floor(+qi.value); if (!(n >= 1)) return;
      st.q = Math.min(100000, n); st.custom = true;
      info.querySelectorAll(".wsx-q").forEach((b) => b.classList.remove("on")); qi.classList.add("on");
      live();
    };
    app.onclick = (e) => {
      const n = e.target.closest("[data-wsn]"); if (n) { go(cur() + +n.dataset.wsn); return; }
      const t = e.target.closest("[data-wst]"); if (t) { go(+t.dataset.wst); return; }
      if (e.target.closest("[data-wsorig]")) { openViewer([x.orig, ...pics.filter((p) => p.u).map((p) => p.u)], 0, "الأصلية والمعدّلة"); return; }
      const z = e.target.closest("[data-wsz]"); if (z) { openViewer(pics.map((p) => p.u || x.orig || x.img), +z.dataset.wsz, x.name || ""); return; }
      const c = e.target.closest("[data-c]"), s2 = e.target.closest("[data-s]"), qn = e.target.closest("[data-qn]");
      if (c && c.dataset.c === "mix") { st.ci = st.ci === -2 ? -1 : -2; st.added = ""; draw(); go(0); return; }
      if (c) { st.ci = +c.dataset.c === st.ci && cs.length > 1 ? -1 : +c.dataset.c; st.added = ""; draw(); const k = pics.findIndex((p) => p.ci === st.ci); go(k >= 0 ? k : 0); return; }
      if (s2) { st.si = +s2.dataset.s; st.added = ""; draw(); return; }
      if (qn) { st.q = +qn.dataset.qn; st.custom = false; st.added = ""; draw(); return; }
      if (e.target.closest("[data-wsadd]") && !x.oos) {
        if (cs.length && st.ci === -1) return toast("اختار لون، أو «تشكيلة» ونحنا منشكّل الألوان");
        if (sz.length && st.si < 0 && !ser) return toast("اختار القياس أول");
        const { c: c0, s, pr } = pick(), md = wsKo(x) || x.model || "";
        if ((ser ? ser.price : pr) == null) return toast("سعر هالمنتج مو محدد لسا، اسألنا عالواتساب"); // السيرفر كمان بيرفض طلب بلا سعر
        if (ser) wsCartAdd(x, c0, "سيري", ser.price, md, st.q, ser); else wsCartAdd(x, c0, s, pr, md, st.q);
        soundCart(); try { navigator.vibrate && navigator.vibrate(25); } catch {}
        st.added = ser ? `✅ انضاف ${st.q} سيري (${wsPcs(st.q * ser.n)})${c0 ? " " + c0.name : ""} · بالسلة ${wsPcs(wsInCart())}` : `✅ انضافت ${wsPcs(st.q)}${c0 ? " " + c0.name : ""}${s ? " قياس " + s : ""} · بالسلة ${wsPcs(wsInCart())}`;
        draw(); const b = info.querySelector("[data-wsadd]"); if (b) { b.classList.add("wsx-pop"); setTimeout(() => b.classList.remove("wsx-pop"), 400); }
        renderCount();
      }
    };
  }
  async function rankPage(scope) {
    const demo = koOwnRaw() && /^demo/.test(scope || ""); scope = /month/.test(scope || "") ? "month" : "all";
    document.title = SY_RK + " | " + (C.name || "");
    app.innerHTML = `<div class="so-page"><div class="loading">لحظة…</div></div>`;
    const draw = (d) => {
      if (!/^\/rank/.test(curRoute())) return;
    const uh = (x) => d.demo ? "#/rank/demo" : "#/u/" + esc(x.uid);
    const row = (x) => `<a class="so-row${d.me && x.uid === d.me.uid ? " me" : ""}" href="${uh(x)}"><span class="so-n">${x.rank}</span>${socAv(x.av, x.n, x.uid, 40)}<span class="so-nm"><b>${esc(x.n)}</b>${socBadge(x.tot)}</span><span class="so-pt"><b>${socNum(x.pts)}</b><small>${x.t ? Math.round((x.w / x.t) * 100) + "% دقة" : "نقطة"}</small></span></a>`;
    const [a, b, c] = d.top, pod = (x, k) => x ? `<a class="so-pod p${k}" href="${uh(x)}"><span class="so-crown">${["🥇", "🥈", "🥉"][k - 1]}</span>${socAv(x.av, x.n, x.uid, k === 1 ? 76 : 60)}<b>${esc(x.n)}</b><small>${socNum(x.pts)}</small><i></i></a>` : "<span></span>";
    const pre = demo ? "demo-" : "";
    app.innerHTML = `<div class="so-page so-rk"><h1 class="page-title">${SY_FLAG} ${SY_RK}</h1>
      ${demo ? `<div class="so-demo">👁 معاينة بأسماء وهمية، بس إنت بتشوفها وما بتنحفظ · <a href="#/rank">رجوع للتصنيف الحقيقي</a></div>` : ownT() ? `<a class="so-demo-go" href="#/rank/demo">👁 شوف المنظر بأسماء وهمية</a>` : ""}
      <div class="so-tabs"><a href="#/rank${demo ? "/demo" : ""}" class="${scope === "all" ? "on" : ""}">كل الأوقات</a><a href="#/rank/${pre}month" class="${scope === "month" ? "on" : ""}">هالشهر</a></div>
      ${d.top.length ? `<div class="so-podium">${pod(b, 2)}${pod(a, 1)}${pod(c, 3)}</div><div class="so-list">${d.top.slice(3).map(row).join("")}</div>` : `<p class="msg">لسا ما في حدا بالترتيب هالشهر. أول توقّع صح أو تعليق بيحطّك فوق 💪</p>`}
      ${d.me ? `<div class="so-mebar">${row(d.me)}</div>` : `<div class="so-how so-in"><b>${scope === "month" ? "لسا ما دخلت ترتيب هالشهر" : "لسا ما دخلت التصنيف"}</b><p>🔮 كل توقّع صح: من 30 لـ 200 نقطة.<br>💬 كل تعليق على منتج: 150 نقطة.</p>${socGo()}</div>`}
      <p class="so-foot">${socNum(d.of)} لاعب بالترتيب · النقاط من التوقعات والتعليقات</p></div>`;
    app.onclick = null;
    };
    if (demo) draw(socDemo(scope)); else await socSWR("/api/social/rank?scope=" + scope, draw, (e) => { app.innerHTML = `<div class="so-page"><p class="msg">${esc(e.message)}</p></div>`; });
  }
  // التعليقات تحت المنتج متل الفيسبوك (لصاحب المتجر بس هلق)
  function fbComments(p) {
    const sec = app.querySelector("[data-reviews]"); if (!sec) return;
    const A = acct(), me = A && A.account, form = sec.querySelector("[data-rv-form]");
    const myUid = () => (fbComments.uid || "");
    if (!fbComments.uid && me) socGet("/api/social/me").then((d) => { fbComments.uid = d.uid; fbComments.pub = d.n; if (box.__draw && box.isConnected) box.__draw(); }).catch(() => {});
    const box = document.createElement("div"); box.className = "fb"; box.dataset.fbc = "";
    box.innerHTML = `<div class="fb-new">${socAv(me && me.av, me && me.name, "", 38)}<div class="fb-in"><textarea data-fb-text rows="1" maxlength="800" placeholder="${me ? "اكتب تعليق…" : "فوت على حسابك لتعلّق"}"></textarea>
        <div class="fb-tools" data-fb-tools hidden><span class="fb-stars" data-fb-stars>${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-fs="${i}" class="on" aria-label="${i} نجوم">★</button>`).join("")}</span><small data-fb-hint>تعليقك = 150 نقطة 🎁</small><button type="button" class="fb-send" data-fb-send aria-label="إرسال">➤</button></div></div></div>
      <div class="fb-list" data-fb-list><div class="loading">لحظة…</div></div>`;
    if (form) form.replaceWith(box); else sec.appendChild(box);
    const old = sec.querySelector("[data-rv-list]"); if (old) old.hidden = true;
    let rating = 5, list = [];
    const one = (r) => {
      const liked = r.likes.includes(myUid()), lk = r.likes.length;
      return `<article class="fb-c" data-rid="${esc(r.id)}">${socAv(r.av, r.name, r.uid, 36)}<div class="fb-body">
        <div class="fb-bub"><a href="${r.uid ? "#/u/" + esc(r.uid) : "#"}" class="fb-nm">${esc(r.name)}</a>${stars(r.rating, "sm")}${r.text ? `<p>${esc(r.text)}</p>` : ""}${lk ? `<span class="fb-lkc">👍 ${lk}</span>` : ""}</div>
        <div class="fb-meta"><span>${socAgo(r.at)}</span><button type="button" data-fb-like class="${liked ? "on" : ""}">أعجبني</button><button type="button" data-fb-rep>ردّ</button></div>
        ${r.rp.length ? `<div class="fb-reps">${r.rp.map((x) => `<div class="fb-c fb-r">${socAv(x.av, x.n, x.uid, 28)}<div class="fb-body"><div class="fb-bub${x.own ? " own" : ""}"><span class="fb-nm">${esc(x.n)}${x.own ? " · KO SPORT ✓" : ""}</span><p>${esc(x.text)}</p></div><div class="fb-meta"><span>${socAgo(x.at)}</span></div></div></div>`).join("")}</div>` : ""}
        <div class="fb-repbox" data-fb-repbox hidden>${socAv(me && me.av, me && me.name, "", 28)}<div class="fb-in"><textarea rows="1" maxlength="400" placeholder="اكتب ردّ…" data-fb-reptext></textarea><button type="button" class="fb-send" data-fb-repsend aria-label="إرسال">➤</button></div></div></div></article>`;
    };
    // تعليق واحد لكل زبون على المنتج: إذا علّق قبل، منخبّي مربع الكتابة
    const draw = () => { const L = box.querySelector("[data-fb-list]"), nb = box.querySelector(".fb-new"), done = me && (list.some((r) => r.uid && r.uid === myUid()) || fbComments.done === p.id);
      if (nb && done && !nb.classList.contains("fb-done")) nb.outerHTML = `<p class="fb-done fb-new">✓ علّقت على هالمنتج، شكراً إلك</p>`;
      L.innerHTML = list.length ? list.map(one).join("") : `<p class="fb-empty">كون أول واحد بيعلّق على هالمنتج 💬</p>`; };
    box.__draw = () => draw();
    fetch("/api/reviews?id=" + encodeURIComponent(p.id), { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).then((L) => { list = Array.isArray(L) ? L : []; draw(); }).catch(() => { list = []; draw(); });
    const grow = (t) => { t.style.height = "auto"; t.style.height = Math.min(160, t.scrollHeight) + "px"; };
    box.addEventListener("input", (e) => { if (e.target.matches("textarea")) grow(e.target); });
    box.addEventListener("focusin", (e) => { if (e.target.matches("[data-fb-text]")) { if (!me) { e.target.blur(); account(); return; } box.querySelector("[data-fb-tools]").hidden = false; } });
    box.addEventListener("click", async (e) => {
      const fs = e.target.closest("[data-fs]"); if (fs) { rating = +fs.dataset.fs; box.querySelectorAll("[data-fs]").forEach((b) => b.classList.toggle("on", +b.dataset.fs <= rating)); return; }
      const c = e.target.closest("[data-rid]"), r = c && list.find((x) => x.id === c.dataset.rid);
      if (e.target.closest("[data-fb-send]")) {
        const t = box.querySelector("[data-fb-text]"), text = t.value.trim(); if (!text) { t.focus(); return; }
        const btn = e.target.closest("[data-fb-send]"); btn.disabled = true;
        try { const j = await socPost("/api/social/comment", { pid: p.id, text, rating });
          t.value = ""; grow(t); box.querySelector("[data-fb-tools]").hidden = true; fbComments.done = p.id;
          if (!j.pending) { list.unshift({ id: "tmp" + Date.now(), name: fbComments.pub || String(me.name || "").split(" ")[0], rating, text, at: new Date().toISOString(), uid: myUid(), av: me.av || "", likes: [], rp: [] }); draw(); }
          toast(j.pts ? `🎉 +${j.pts} نقطة${j.pending ? " بعد ما ينقبل تعليقك" : ""}` : j.pending ? "وصل تعليقك، بيبيّن بعد المراجعة" + (j.why ? " · " + esc(j.why) : "") : esc(j.why || "✓ انضاف تعليقك"));
          draw();
        } catch (er) { toast(esc(er.message)); } btn.disabled = false; return;
      }
      if (!r) return;
      if (!me && (e.target.closest("[data-fb-like]") || e.target.closest("[data-fb-rep]"))) { account(); return; }
      if (e.target.closest("[data-fb-like]")) { try { const j = await socPost("/api/social/like", { rid: r.id }); const u = myUid(); r.likes = r.likes.filter((x) => x !== u); if (j.on) r.likes.push(u); draw(); } catch (er) { toast(esc(er.message)); } return; }
      if (e.target.closest("[data-fb-rep]")) { const rb = c.querySelector("[data-fb-repbox]"); rb.hidden = !rb.hidden; if (!rb.hidden) rb.querySelector("textarea").focus(); return; }
      if (e.target.closest("[data-fb-repsend]")) { const t = c.querySelector("[data-fb-reptext]"), text = t.value.trim(); if (!text) return;
        try { const j = await socPost("/api/social/reply", { rid: r.id, text }); r.rp.push(j.rp); draw(); } catch (er) { toast(esc(er.message)); } }
    });
  }

  function account() {
    const A = acct();
    if (!A) { authView(() => account(), "سجّل حساب أو ادخل على حسابك لتطلب وتتابع طلباتك.", "login"); return; }
    app.innerHTML = `<h1 class="page-title">حسابي</h1>
      <section class="acc-card acc-me${koOwn() ? " ark-me" : ""}">${koOwn() ? accAv(A.account) : ""}<div><b>${esc(A.account.name)}</b><small dir="ltr">${esc(A.account.phone)}</small><small>${esc(A.account.governorate || "")}</small></div><button type="button" class="btn btn-ghost sm" data-logout>تسجيل خروج</button>${koOwn() ? accRkH() : ""}</section>
${numPend() ? `<section class="acc-card"><h2>أكّد رقمك</h2><small>بكود واحد عالواتساب، لحتى ما حدا يستعمل رقمك غيرك.</small><button type="button" class="btn btn-red" data-num-go style="margin-top:10px">أكّد هلق</button></section>` : ""}
${koOwn() ? "" : myOrdSec()}${prnSetH()}
      <a class="qd-lux" target="_blank" rel="noopener" href="https://t.me/KadmousTransport_bot">
        <span class="qd-top"><span class="qd-ic"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.2-8.3c.4-.4-.1-.6-.6-.2L6 13.4 1.1 11.9c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.4z"/></svg></span><span class="qd-eye">بوت القدموس على تلغرام</span></span>
        <b class="qd-h">مشان ما تعذّب حالك وتنزل عالفاضي</b>
        <span class="qd-p">شوف إذا وصل الطرد على مركز القدموس أو لأ</span>
        <span class="qd-note"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 10.5v6M12 7.4v.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>لازم يكون التلغرام على نفس الرقم المسجّل على الوصل</span>
        <span class="qd-cta"><span>افتح البوت</span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      </a>

${wsVis() ? `<a class="acc-card acc-pred" href="#/wholesale"><span class="apr-l"><b>📦 الجملة</b><small>منتجات الجملة بالأسعار والموديلات</small></span><span class="apr-go">افتح ›</span></a>` : ""}
${koOwn() ? `<a class="acc-card acc-pred" href="#/branch"><span class="apr-l"><b>🏪 مبيعات الفرعين</b><small>فرع قدسيا وفرع المرجة: شو انباع، المصاري، الربح والمخزون</small></span><span class="apr-go">افتح ›</span></a>` : brMine() && !koOwnRaw() ? `<a class="acc-card acc-pred" href="#/branch/${brMine()}"><span class="apr-l"><b>🧾 كاشير ${BR_N[brMine()]}</b><small>اقرا الباركود وسجّل المبيعات</small></span><span class="apr-go">افتح ›</span></a>` : ""}
${lblTile()}
${koOwn() ? `<a class="acc-card acc-pred" href="#/decide/money"><span class="apr-l"><b>📒 دفتر المصاريف</b><small>كل يوم بيومو، ومجموع الشهر بالدولار. إلك بس</small></span><span class="apr-go">افتح ›</span></a>` : ""}
${koOwn() ? `<a class="acc-card acc-pred" href="#/goods"><span class="apr-l"><b>🗂 فرز البضاعة</b><small>الجملة والمفرق سوا، مقسومين متل ما بدك. إلك بس</small></span><span class="apr-go">افتح ›</span></a>` : ""}
${koOwn() ? `<a class="acc-card acc-pred" href="#/decide"><span class="apr-l"><b>👀 بدها نظرتك</b><small data-dcdn>كل خربطة أو شي مو واضح بينزل هون. إلك بس</small></span><span class="apr-go">افتح ›</span></a>` : ""}
<!-- v789: بطاقة تزبيط العملة والليلي انشالت بطلب صاحب المتجر -->
${koOwnRaw() && !asCust() ? `<section class="acc-card acc-kth"><h2>⭐ النسخة النهائية</h2><small>معاينة لحسابك بس، والزباين ما بيشوفو شي. اكبس الزر تشغّلها، واكبسو مرة تانية تطفيها.</small><div class="kth-btns"><button type="button" data-kth-set="final" class="${kthId() === "final" ? "on" : ""}">${kthId() === "final" ? "⭐ شغّالة، اكبس لتطفي" : "⭐ شغّل النسخة النهائية"}</button></div>${stPicked().length ? `<p class="kth-picked">من ستوديو: ${stPicked().map((k) => esc(STP[k])).join("، ")}</p>` : ""}</section>` : ""}


${koOwnRaw() && !asCust() ? `<section class="acc-card acc-kth"><h2>✏️ زر التعديل</h2><small>الزر يلي فوق عاليسار (تعديل المنتجات: موجود / خالص).</small><div class="kth-cards"><span>الزر:</span>${[["1", "ظاهر"], ["", "مخفي"]].map(([k, n]) => `<button type="button" data-ownfab-set="${k}" class="${(ownFabOn() ? "1" : "") === k ? "on" : ""}">${n}</button>`).join("")}</div></section>` : ""}
${koOwn() ? `<a class="acc-card acc-pred" href="#/predict"><span class="apr-l"><b>🔮 توقّعات المباريات</b><small>توقّع نتائج الكورة والسلة والملاكمة واجمع نقاط وخصومات</small></span><span class="apr-go">افتح ›</span></a><a class="acc-card acc-pred" href="#/exlib"><span class="apr-l"><b>📚 مكتبة التمارين</b><small>تمارينك بالعربي بفيديو متحرك حسب العضلة والأداة</small></span><span class="apr-go">افتح ›</span></a>` : ""}
${koOwn() ? myOrdSec() : ""}
      <section class="acc-card acc-links"><a href="#/cart">🛒 السلة</a><a href="https://wa.me/${C.whatsapp}" target="_blank" rel="noopener">💬 تواصل معنا على واتساب</a></section>`;
    if (koOwn()) { decideTile(); accRank(); prnSet(); }
    app.onclick = (e) => {
      if (e.target.closest("[data-ord-all]")) { myOrdAll = true; const box = app.querySelector("[data-myorders]"); if (box) box.innerHTML = myOrdersHtml(myOrdCache); return; }
      if (e.target.closest("[data-relog]")) { acctOut(); route(null, false); return; }
      if (e.target.closest("[data-num-go]")) { numSheet(() => account()); return; }
      const of = e.target.closest("[data-ownfab-set]"); if (of) { try { if (of.dataset.ownfabSet) localStorage.setItem("ko_ownfab", "1"); else { localStorage.removeItem("ko_ownfab"); localStorage.setItem("ko_ownedit", "0"); } } catch {} ownFab(); account(); toast(of.dataset.ownfabSet ? "✏️ زر التعديل ظاهر" : "✏️ زر التعديل مخفي"); return; }
      const st = e.target.closest("[data-st-set]"); if (st) { const k = st.dataset.stSet; kthMode(kthId() === k ? "" : k); return; }
      const th = e.target.closest("[data-kth-set]"); if (th) { const k = th.dataset.kthSet; kthMode(k === "final" && kthId() === "final" ? "" : k); return; }
      const kc = e.target.closest("[data-kcards-set]"); if (kc) { kthCardsSet(!!kc.dataset.kcardsSet); account(); return; }
      const kl = e.target.closest("[data-klogo-set]"); if (kl) { kthLogoSet(kl.dataset.klogoSet); account(); return; }
      const ks = e.target.closest("[data-ksport-set]"); if (ks) { kthSportSet(!!ks.dataset.ksportSet); account(); return; }
      const kv = e.target.closest("[data-kpillv-set]"); if (kv) { kthPillVSet(kv.dataset.kpillvSet); account(); return; }
      const ko = e.target.closest("[data-kopt]"); if (ko) { kOptSet(ko.dataset.kopt, ko.dataset.v); account(); return; }
      if (e.target.closest("[data-logout]")) { askConfirm("بدك تسجّل خروج من حسابك؟", "نعم، اطلع").then((y) => { if (y) { acctOut(); route(null, false); } }); return; }
    };
    app.onchange = null;
    myOrdersLoad().then(() => { const box = app.querySelector("[data-myorders]"); if (box) box.innerHTML = myOrdCache ? myOrdersHtml(myOrdCache) : myOrdLocal().length ? myOrdersHtml(null) : `<p class="acc-empty">ما قدرنا نحمّل طلباتك، جرّب كمان شوي.</p>`; });
  }
  // (v880) صاحب المتجر 28/12/2026: «كتوب تصنيفك على سوريا وحط علم سوريا الجديد بدل تصنيف KO SPORT». العلم مرسوم: رمزو بالأجهزة (الإيموجي) لسا بيطلّع القديم، وبالويندوز بيطلع حرفين
  // (v878) صاحب المتجر 28/12/2026: «شيل التصنيف من الرئيسية، خليه لما يفوت على قسم حسابي يطلع التصنيف بشكل بسيط: كم الرانك وشو هو (ماسي أو شو)، وإذا كبس على الدائرة بيفوت لقسم تاني مشان يغيّر صورة البروفايل»
  function accAv(a) { return `<a class="ark-av" href="#/me" aria-label="غيّر صورة البروفايل">${socAv(a.av, nm2(a.name), "", 62)}<i aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.500-2.500h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.200"/></svg></i></a>`; }
  function accRkH() { return `<a class="ark" href="#/rank" data-ark aria-label="${SY_RK}"><span><small>${SY_FLAG} ${SY_RK}</small><b>…</b></span><span><small>المستوى</small><b>…</b></span><span><small>النقاط</small><b>…</b></span></a>`; }
  function accRank() {
    const box = () => app.querySelector("[data-ark]"), lv = (p) => { const l = SOC_LV[socLvI(p)]; return `<b class="lv" style="--lc:${l[3]}">${l[1]} ${l[2]}</b>`; };
    socSWR("/api/social/me", (d) => { const b = box(); if (!b) return;
      b.innerHTML = `<span><small>${SY_FLAG} ${SY_RK}</small><b>${d.rank ? `<bdi dir="ltr">#${socNum(d.rank)}</bdi>${d.of > 1 ? ` <i>من ${socNum(d.of)}</i>` : ""}` : "<i>لسا ما دخلت</i>"}</b></span><span><small>المستوى</small>${lv(d.tot)}</span><span><small>النقاط</small><b>${socNum(d.tot)}</b></span>`;
      const v = app.querySelector(".ark-av .so-av"); if (v && d.av && v.tagName !== "IMG") v.outerHTML = socAv(d.av, d.n, d.uid, 62);
    }, () => { const b = box(); if (b) b.hidden = true; });
  }
  const myOrdSec = () => `<section class="acc-card"><h2>طلباتي</h2><div data-myorders>${(myOrdOwner(), myOrdersHtml(myOrdCache))}</div></section>`;
  // طلباتي: من الحساب نفسو (بتبيّن من أي جهاز)، وكل طلب بينفتح لحالو
  let myOrdCache = null, myOrdFor = "", myOrdAll = false;
  const myOrdOwner = () => { const p = ((acct() || {}).account || {}).phone || ""; if (p !== myOrdFor) { myOrdFor = p; const k = store.get("ko_ordl", null); myOrdCache = p && k && k.p === p && Array.isArray(k.L) ? k.L : null; } }; // (v845) نسخة الجهاز لآخر طلباتو: بتبيّن فوراً، وبتتحدّث من السيرفر
  const ordDate = (t) => { try { return new Date(t).toLocaleDateString("ar-SY", { year: "numeric", month: "long", day: "numeric" }); } catch { return ""; } };
  // بلا حالة الدفع (التحويل): بانتظار التحويل ← استلمنا طلبك، وصلنا الدفع ← تم تأكيد الطلب
  // (v844) الطلبات الجديدة (o.pay) حالتها حقيقية: شام كاش بيبلّش «بانتظار التحويل»؛ القديمة بتضل متل قبل
  const ordSteps = (o) => { if (o.status === "cancelled") return ""; const sc = !!(o.pay && o.pay.id === "shamcash"), lv = { new: 0, pending_payment: 0, paid: 1, confirmed: 1, shipped: 2, delivered: 3 }[o.status] ?? 0; return `<div class="trk ord-trk"><ol>${["استلمنا طلبك", sc ? "وصل التحويل" : "تأكّد", "انشحن", "وصل"].map((t, i) => `<li class="${i <= lv ? "on" : ""}"><i></i><span>${t}</span></li>`).join("")}</ol></div>`; };
  const ordSt = (o) => { const st = !o.pay && o.status === "pending_payment" ? "new" : !o.pay && o.status === "paid" ? "confirmed" : o.status || "new"; return `<span class="ord-st st-${esc(st)}">${esc(ST_NAMES[st] || ST_NAMES.new)}</span>`; };
  async function myOrdersLoad() {
    myOrdOwner();
    try {
      const mine = [...new Set([...(store.get("ko_orders", []) || []).map((o) => o && o.id), (store.get("ko_last_order", null) || {}).id].filter(Boolean))].slice(0, 40);
      const r = await fetch("/api/acct/orders?ids=" + encodeURIComponent(mine.join(",")), { headers: { authorization: "Bearer " + ((acct() || {}).token || "") }, cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (r.ok && Array.isArray(j.orders)) { myOrdCache = j.orders; myOrdCache.needLogin = !!j.needLogin; if (myOrdFor && !j.needLogin) store.set("ko_ordl", { p: myOrdFor, L: j.orders.slice(0, 12) }); }
      else if (!myOrdCache) myOrdCache = null;
    } catch {}
    return myOrdCache;
  }
  // نسخة الجهاز (متل قبل): إذا السيرفر ما جاوب منعرضها لحتى ما تختفي الطلبات أبداً
  const myOrdLocal = () => (store.get("ko_orders", []) || []).filter((o) => o && o.id).map((o) => ({ id: o.id, createdAt: o.at, total: o.total, n: o.n, items: [], local: true }));
  function myOrdersHtml(L, loading) {
    if (!L && loading !== false) L = null;
    if (!L) { const loc = myOrdLocal(); if (!loc.length) return `<div class="ord-list ord-sk" role="status" aria-label="جاري تحميل طلباتك">${'<span class="ord-row"></span>'.repeat(3)}</div>`; L = loc; }
    const relog = L.needLogin ? `<div class="acc-relog">لتشوف كل طلباتك المسجّلة على رقمك <button type="button" class="btn btn-dark sm" data-relog>ادخل على حسابك من جديد</button></div>` : "";
    if (!L.length) return relog + `<p class="acc-empty">ما عندك طلبات لهلق. <a href="#/all">ابدأ التسوق</a></p>`;
    const more = L.length > 4 && !myOrdAll ? L.length - 3 : 0; if (more) L = L.slice(0, 3); // (v845) آخر 3 طلبات، والباقي بكبسة
    return relog + `<div class="ord-list">${L.map((o) => { const n = o.n || o.items.reduce((a, i) => a + i.qty, 0), th = o.items.slice(0, 3);
      if (o.local) return `<a class="ord-row" href="#/o/${encodeURIComponent(o.id)}"><span class="ord-mid"><b dir="ltr">${esc(o.id)}</b><small>${ordDate(o.createdAt)} · ${n} ${n === 1 ? "قطعة" : "قطع"}</small></span><span class="ord-tot">${money(o.total)}<i aria-hidden="true">‹</i></span></a>`;
    if (!L.length) return `<p class="acc-empty">ما عندك طلبات لهلق. <a href="#/all">ابدأ التسوق</a></p>`;
      return `<a class="ord-row" href="#/account/${encodeURIComponent(o.id)}"><span class="ord-th">${th.map((i) => `<img src="${esc(imgW(img(i.image), 120))}" alt="" loading="lazy">`).join("")}</span>
        <span class="ord-mid"><b dir="ltr">${esc(o.id)}</b><small>${ordDate(o.createdAt)} · ${n} ${n === 1 ? "قطعة" : "قطع"}</small>${ordSt(o)}</span>
        <span class="ord-tot">${oMoney(o)(o.total)}<i aria-hidden="true">‹</i></span></a>`; }).join("")}</div>${more ? `<button type="button" class="btn btn-ghost ord-more" data-ord-all>شوف كل طلباتك (${more + 3})</button>` : ""}`;
  }
  async function myOrder(id) {
    const A = acct();
    if (!A) { authView(() => myOrder(id), "ادخل على حسابك لتشوف طلبك.", "login"); return; }
    myOrdOwner(); let o = (myOrdCache || []).find((x) => x.id === id);
    if (!o) { app.innerHTML = '<div class="loading">جاري التحميل…</div>'; await myOrdersLoad(); o = (myOrdCache || []).find((x) => x.id === id); }
    if (!o) { app.innerHTML = `<div class="empty"><b>ما لقينا هالطلب بحسابك</b><a class="btn btn-dark" href="#/account">طلباتي</a></div>`; return; }
    const d = o.delivery || {}, ship = d.yg ? `${esc(d.carrier || "يلا غو")} · ${esc(d.yg.area)}` : `${esc(d.carrier || "")}${d.branch ? " · " + esc(d.branch) : ""}`;
    app.innerHTML = `<div class="ord-page"><a class="ord-back" href="#/account">› طلباتي</a>
      <div class="ord-head"><div><h1 dir="ltr">${esc(o.id)}</h1><small>${ordDate(o.createdAt)}</small></div>${ordSt(o)}</div>
      ${ordSteps(o)}
      ${orderBox(o)}
      ${o.pay ? `<div class="pay-info"><b>${esc(/^الدفع/.test(o.pay.name) ? o.pay.name : "الدفع: " + o.pay.name)}</b>${["new", "pending_payment"].includes(o.status) ? `\n${esc(o.pay.details)}` : ""}</div>` : ""}
      ${ship.trim() ? `<div class="pay-info"><b>الشحن:</b> ${ship}${o.governorate && !d.yg ? `<br><small>${esc(o.governorate)}</small>` : ""}</div>` : ""}
      <div class="buy-row" style="justify-content:center;margin-top:14px"><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent("مرحبا، بسأل عن طلبي رقم " + o.id)}">اسأل عن هالطلب على واتساب</a><button type="button" class="btn btn-dark" data-inv>🧾 الفاتورة (PDF)</button></div></div>`;
    app.onclick = (e) => { if (e.target.closest("[data-inv]")) ordInvoice(o); }; app.onchange = null;
  }
  // (v689) فاتورة للطلب: صفحة مرتّبة للطباعة ← «حفظ كـ PDF» من نافذة الطباعة (بلا أي خدمة)
  function ordInvoice(o) {
    const M = oMoney(o), d = o.delivery || {}, its = o.items || [], sub = its.reduce((a, i) => a + i.price * i.qty, 0);
    const rows = its.map((i, k) => `<tr><td>${k + 1}</td><td>${esc(i.name)}${i.opt ? `<br><small>${esc(i.opt)}</small>` : ""}</td><td>${i.qty}</td><td dir="ltr">${esc(M(i.price))}</td><td dir="ltr">${esc(M(i.price * i.qty))}</td></tr>`).join("");
    const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>فاتورة ${esc(o.id)}</title><style>body{font-family:system-ui,Tahoma,sans-serif;margin:24px;color:#111}h1{margin:0;font-size:22px}.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #d4a017;padding-bottom:12px;margin-bottom:14px}.br b{font-size:24px;letter-spacing:1px}.br small{display:block;color:#666}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #ddd;padding:7px;text-align:start;vertical-align:top}th{background:#f6f1e1}td small{color:#666}.tot{margin-top:12px;margin-inline-start:auto;width:280px;font-size:14px}.tot div{display:flex;justify-content:space-between;padding:4px 0}.tot .g{border-top:2px solid #111;font-weight:700;font-size:16px}.ft{margin-top:22px;color:#666;font-size:12px;text-align:center}@media print{.np{display:none}}</style></head><body>
      <div class="hd"><div class="br" dir="ltr"><b>KO SPORT</b><small>ko-sport.online</small></div><div><h1>فاتورة</h1><div>رقم الطلب: <b dir="ltr">${esc(o.id)}</b></div><div>التاريخ: ${esc(ordDate(o.createdAt))}</div></div></div>
      <div style="margin-bottom:12px;font-size:14px"><b>الزبون:</b> ${esc((acct() || {}).name || "")} ${(acct() || {}).phone ? `· <span dir="ltr">${esc(acct().phone)}</span>` : ""}<br><b>الشحن:</b> ${esc([o.governorate, d.carrier, d.branch].filter(Boolean).join(" · ") || "—")}</div>
      <table><thead><tr><th>#</th><th>المنتج</th><th>العدد</th><th>سعر القطعة</th><th>المجموع</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="tot"><div><span>المجموع</span><b dir="ltr">${esc(M(sub))}</b></div>${o.discount && o.discount.amount ? `<div><span>خصم</span><b dir="ltr">−${esc(M(o.discount.amount))}</b></div>` : ""}${d.fee != null ? `<div><span>الشحن</span><b dir="ltr">${d.fee ? esc(M(d.fee)) : "مجاني"}</b></div>` : `<div><span>الشحن</span><b>${esc(d.feeText || "بيتحدد بالتأكيد")}</b></div>`}<div class="g"><span>الإجمالي</span><b dir="ltr">${esc(M(o.total))}</b></div></div>
      <div class="ft">شكراً لتسوّقك من KO SPORT 🤍</div><div class="np" style="text-align:center;margin-top:16px"><button onclick="print()" style="padding:10px 20px;font-size:15px">🖨 حفظ PDF / طباعة</button></div><script>setTimeout(function(){print()},400)<\/script></body></html>`;
    const w = window.open("", "_blank"); if (!w) { toast("اسمح بالنوافذ المنبثقة لتطلع الفاتورة"); return; } w.document.open(); w.document.write(html); w.document.close();
  }

  // small confirmation box (instead of the browser's plain confirm)
  function askConfirm(text, ok) {
    return new Promise((res) => {
      const d = document.createElement("dialog"); d.className = "ko-confirm";
      d.innerHTML = `<p>${esc(text)}</p><div class="buy-row"><button type="button" class="btn btn-red" data-yes>${esc(ok || "نعم، احذف")}</button><button type="button" class="btn btn-ghost" data-no>إلغاء</button></div>`;
      document.body.appendChild(d);
      const end = (v) => { d.close(); d.remove(); res(v); };
      d.querySelector("[data-yes]").onclick = () => end(true); d.querySelector("[data-no]").onclick = () => end(false);
      d.addEventListener("cancel", (e) => { e.preventDefault(); end(false); });
      d.addEventListener("click", (e) => { if (e.target === d) end(false); });
      d.showModal();
    });
  }
  // (15/12/2026) عروض الجملة بالسلة: السعر القديم مشطوب جنب الجديد،
  // وبالملخص: عدد القطع، قديش وفّر، حالة التاجر الدائم، والربح المتوقع إذا باع بالأسعار المقترحة
  const wsLineH = (p, qty) => `<span class="pz"><span class="off-pill pz-off">خصم ${p.wsOff}%</span><span class="pz-row"><span class="new-price">${moneyH(p.price * qty)}</span><s class="old-price">${moneyH(p.wsBase * qty)}</s></span></span>`;
  const wsSumH = (lines) => { const W = lines.filter((l) => l.p.ws); if (!W.length) return ""; let pc = 0, sv = 0, pf = 0;
    for (const l of W) { const n = (l.ws && l.ws.n) || 1, q = l.qty * n; pc += q; sv += (l.p.wsBase - l.p.price) * l.qty; pf += (wsSug(l.p.wsBase / n) - l.p.price / n) * q; }
    const L = WS_OFF.loyal;
    return `<div class="wsx-sum"><div class="sum-row"><span>عدد القطع</span><b>${pc}</b></div>${sv > 0.004 ? `<div class="sum-row disc"><span>🏷 وفّرت بعروض الجملة</span><b dir="ltr">−${money(sv)}</b></div>` : ""}${wsOrdH()}${L.pct > 0 ? (wsLoyalOn() ? (W.some((l) => l.p.wsLp) ? `<div class="wsx-hint ok">${wsIc("clock")}<span>خصم التاجر الدائم ${L.pct}% داخل بالأسعار</span></div>` : "") : `<div class="wsx-hint">${wsIc("clock")}<span>اطلب جملة كمان مرة خلال ${L.days} يوم من هالطلب وبيصير خصمك ${L.pct}% على كل طلبية</span></div>`) : ""}${W.some((l) => l.p.wsCut) ? `<div class="wsx-hint">${wsIc("np")}<span>في منتجات إلها حد أعلى للخصم، ونسبتها مكتوبة جنبها</span></div>` : ""}<div class="wsx-profit sm">${wsIc("up")}<span>ربحك المتوقّع إذا بعت بالأسعار المقترحة: <b dir="ltr">~${money(pf)}</b></span></div>${wsMinH(W)}${wsVipPct() ? `<div class="wsx-hint ok">${wsIc("ok")}<span>⭐ إنت تاجر مميّز: ${wsVipPct()}% زيادة داخلة بالأسعار</span></div>` : ""}${W.some((l) => l.p.wsBq) ? `<div class="wsx-hint ok">${wsIc("ok")}<span>🎁 خصم الباقة داخل بالأسعار</span></div>` : ""}</div>`; };
// (v888) أول الجملة: الخصم العام ونسبة التاجر الدائم بس (طلب صاحب المتجر). بترجع تنرسم بعد ما توصل العروض من السيرفر
  const wsPerksH = () => { const L = WS_OFF.loyal, on = wsLoyalOn(); return `<div class="wsx-gd">${(WS_OFF.order || []).length ? `<div class="wsx-gd-a"><div class="wsx-gd-h">${wsIc("np")}<span><b>خصم عام</b><small>لكل التجار، حسب قيمة الطلبية كلها</small></span></div>${wsOrdRow(wsOrd0())}</div>` : ""}${L.pct > 0 ? `<div class="wsx-gd-h wsx-gd-l${on ? " on" : ""}">${wsIc("clock")}<span><b>التاجر الدائم</b><small>${on ? "إنت تاجر دائم: خصمك على كل طلبية" : `إذا طلبت جملة خلال آخر ${L.days} يوم، على كل طلبية`}</small></span><strong>${L.pct}%</strong></div>` : ""}${WS_OFF.min > 0 ? `<div class="wsx-gd-h wsx-gd-l wsx-gd-m">${wsIc("pkg")}<span><b>أقل طلبية</b></span><strong><bdi dir="ltr">$${WS_OFF.min}</bdi></strong></div>` : ""}</div>`; };
  // (v885) خصم قيمة الطلبية: الدرجات، وبالسلة شريط بيتعبّى لحد الخصم الجاي (نفس حساب السيرفر: القيمة قبل أي خصم)
  const wsOrdRow = (t) => { const T = WS_OFF.order || []; return `<div class="wsx-ot">${T.map((x, i) => `<span class="${t >= x.from && !(T[i + 1] && t >= T[i + 1].from) ? "on" : ""}"><b>${x.pct}%</b><small>أكتر من <bdi dir="ltr">$${x.from}</bdi></small></span>`).join("")}</div>`; };
  const wsOrdH = () => { const T = WS_OFF.order || []; if (!T.length) return ""; const t = wsOrd0(), op = wsOrdPct(t), lp = wsLoyalOn() ? WS_OFF.loyal.pct : 0, sum = WS_OFF.mix === "sum", now = sum ? op + lp : Math.max(op, lp), nx = T.find((x) => t < x.from && (sum || x.pct > lp));
    return `<div class="wsx-min wsx-ord${nx ? "" : " ok"}"><div class="wsx-min-t">${now ? `✅ خصمك على هالطلبية <b>${now}%</b>${!sum && lp && lp >= op ? " (تاجر دائم)" : ""}${nx ? ". " : ""}` : ""}${nx ? `زيد <b dir="ltr">${money(nx.from - t)}</b> وبيصير خصمك <b>${sum ? nx.pct + lp : nx.pct}%</b>` : ""}</div><div class="wsx-min-bar"><i style="width:${nx ? Math.min(100, Math.round((t / nx.from) * 100)) : 100}%"></i></div>${wsOrdRow(t)}</div>`; };
  // (v689) أقل طلبية جملة (WS_OFF.min): شريط بيتعبّى + قديش ضايل. (v891) wsNeed = قديش ضايل، بعد الخصم (يلي بيدفعو التاجر، متل السيرفر). 0 = وصل، أو السلة مو جملة
  const wsNeed = (L) => { const mn = +(WS_OFF && WS_OFF.min) || 0, W = L.filter((l) => l.p && l.p.ws); if (!(mn > 0) || !W.length) return 0; return Math.max(0, Math.round((mn - W.reduce((s, l) => s + l.p.price * l.qty, 0)) * 100) / 100); };
  const wsMinH = (W) => { const mn = +(WS_OFF && WS_OFF.min) || 0; if (!(mn > 0)) return ""; const nd = wsNeed(W), pc = Math.min(100, Math.floor(((mn - nd) / mn) * 100));
    return `<div class="wsx-min${nd ? "" : " ok"}"><div class="wsx-min-t">${nd ? `أقل طلبية جملة <b dir="ltr">${money(mn)}</b>، ضايلك <b dir="ltr">${money(nd)}</b>` : `✅ وصلت لأقل طلبية جملة (<bdi dir="ltr">${money(mn)}</bdi>)`}</div><div class="wsx-min-bar"><i style="width:${pc}%"></i></div></div>`; };
  // (14/12/2026) صاحب المتجر: القطع يلي داخلة بعرض الطقم بالسلة بيبيّن عليها «خصم 10%» (مو 5%) وتحتها «🎁 عرض» صغيرة
  const setLineH = (p, qty, n) => {
    const z = pzOf(), net = Math.round((p.price * (100 - SETS_PCT) / 100 * n + netPrice(p) * (qty - n)) * 100) / 100;
    const off = z.txt === "minus" ? `<bdi>-${SETS_PCT}%</bdi>` : z.txt === "save" ? `وفّر ${money(p.price * qty - net)}` : `خصم ${SETS_PCT}%`;
    return `<span class="pz"><span class="off-pill pz-off">${off}</span><span class="pz-row"><span class="new-price">${moneyH(net)}</span><s class="old-price">${moneyH(p.price * qty)}</s></span><small class="set-tag">🎁 عرض${n < qty ? ` (${n} من ${qty})` : ""}</small></span>`;
  };
  // (14/12/2026) صاحب المتجر: «حطلي دايماً عبارة: الشحن بيختلف إذا الحجم كبير أو الوزن تقيل…» ثم «بس بصفحة الدفع»
  const SIZE_NOTE = `<div class="note size-note">📦 سعر الشحن بيختلف إذا كان الغرض حجمو كبير أو وزنو تقيل، متل الأوزان أو كيس الملاكمة.</div>`;
  function cartView() {
    fnEv("cartv", "", 1); WS_OFC = 0;
    if (WSI && cart.some((l) => /^ws:/.test(l.id))) wsCartSync(); // (v771) أسعار الجملة متل الكتالوج هلق (بعد زيادة صاحب المتجر)
    const lines = cartLines();
    if (!lines.length) { // (v845) كانت عنوان وزر بس: هلق آخر شي شافو الزبون والأكثر مبيعاً، مع زر «+ للسلة»
      const seen = store.get("ko_recent", []).map((id) => byId.get(id)).filter((p) => p && p.inStock).slice(0, 10);
      app.innerHTML = `<div class="empty cart-e"><b>السلة فاضية</b><a class="btn btn-dark" href="#/all" style="margin-top:12px">ابدأ التسوق</a></div>${secRow("آخر شي شفتو", seen)}${secRow("الأكثر مبيعاً", bestList(12, new Set(seen.map((p) => p.id))))}`;
      app.onclick = (e) => { if (e.target.closest("[data-add]")) setTimeout(() => { if (/^\/cart/.test(curRoute()) && cartLines().length) cartView(); }, 800); }; // بعد ما تطير الصورة على السلة
      app.onchange = null; return;
    }
    const nW = wsVis() ? cart.filter(isWsL).length : 0, nR = cart.filter((l) => !isWsL(l)).length, both = nW > 0 && nR > 0, isW = lines.some(isWsL), nd = wsNeed(lines); // nd: (v891) قديش ضايل لأقل طلبية جملة
    wsGuard(!!isW); // (v775) سلة الجملة فيها أسعار الجملة: نفس حماية صفحات الجملة
    if (isW && (!WSI || Date.now() - WSI_AT > 60000)) wsFetch().then(() => { if ((wsCartSync() || WS_OFC) && /^\/cart/.test(curRoute())) cartView(); }); // (v771) أسعار الجملة بعد الزيادة
    const tabs = both ? `<div class="cart-tabs" role="tablist"><button type="button" role="tab" data-cmode="r" class="${isW ? "" : "on"}" aria-selected="${!isW}">🛍 سلة المفرق <small>${nR}</small></button><button type="button" role="tab" data-cmode="w" class="${isW ? "on" : ""}" aria-selected="${isW}">📦 سلة الجملة <small>${nW}</small></button></div>` : "";
    app.innerHTML = `<div class="cart-head"><h1 class="page-title">${isW ? "سلة الجملة" : "السلة"}</h1><button type="button" class="clear-cart" data-clear-cart>🗑 ${both ? "فضّي هالسلة" : "حذف كامل السلة"}</button></div>${tabs}${both ? `<small class="note cart-sep">كل سلة إلها طلب لحال.</small>` : ""}<div class="cart-wrap">
      <div class="lines">${(() => { const bu = bundleCalc(lines, autoDiscount(lines)), inSet = {}; for (const id of (bu && bu.ids) || []) inSet[id] = (inSet[id] || 0) + 1; return lines.map((l) => { const i = l.i, n = Math.min(l.qty, inSet[l.p.id] || 0); if (n) inSet[l.p.id] -= n; return `<div class="line">
        <img src="${esc(imgW(l.p.image || l.p.thumb, 240))}" alt="" decoding="async">
        <div><a class="nm" href="${l.p.ws ? "#/wholesale/" + encodeURIComponent(String(l.p.id).replace(/^ws:/, "")) : "#/p/" + encodeURIComponent(l.p.id)}">${l.p.ws ? "📦 جملة: " : ""}${esc(l.p.name)}${l.p.ws && l.p.model ? ` <small dir="ltr">#${esc(l.p.model)}</small>` : ""}</a>${l.opt ? `<div class="op">${esc(l.opt)}</div>` : ""}
          ${l.p.inStock ? "" : `<div class="op" style="color:var(--red)">صار خالص — شيله من السلة</div>`}
          <div class="ctrl"><div class="qty"><button data-lq="${i}" data-d="1">+</button><input value="${l.qty}" readonly aria-label="الكمية"><button data-lq="${i}" data-d="-1">−</button></div><button class="rm" data-rm="${i}" aria-label="حذف المنتج">🗑 حذف</button></div></div>
        <div class="price" style="font-size:18px">${n ? setLineH(l.p, l.qty, n) : l.p.ws && l.p.wsOff ? wsLineH(l.p, l.qty) : priceH(l.p, l.qty)}</div></div>`; }).join(""); })()}</div>
      <div class="summary"><h3>ملخص الطلب</h3>${isW ? wsSumH(lines) : ""}${shipBarH(cartTotal())}
        ${(() => { const live = lines.filter((l) => l.p.inStock), d = autoDiscount(live), amt = d && !d.freeShip ? d.amount : 0, bu = bundleCalc(live, d), ba = bu ? bu.amount : 0, shown = Math.round((amt - (bu ? bu.part : 0)) * 100) / 100;
          return (amt || ba ? `<div class="sum-row"><span>قبل الحسم</span><s>${money(cartTotal())}</s></div>` : "") + (shown > 0 ? `<div class="sum-row disc"><span>🏷 ${esc(d.name)}</span><b dir="ltr">−${money(shown)}</b></div>` : "") + (bu ? `<div class="sum-row disc"><span>🎁 ${esc(bu.name)} (حسم ${bu.pct}%)</span><b dir="ltr">−${money(bu.full)}</b></div>` : "") +
            `<div class="sum-row total"><span>المجموع</span><span>${money(cartTotal() - amt - ba)}</span></div><small class="note">المجموع بدون التوصيل.</small>`; })()}
        ${nd ? `<a class="btn btn-red" href="#/wholesale" data-ws-need><span>زيد منتجات بـ <bdi dir="ltr">${money(nd)}</bdi> لتكمّل الطلب</span></a>` : `<a class="btn btn-red" href="#/checkout">${both ? (isW ? "إتمام طلب الجملة" : "إتمام طلب المفرق") : "إتمام الطلب"}</a>`}
${trustH()}
      </div></div>${nui() ? bunNudgeH(lines) : ""}${upsellH(lines)}`;
    app.onclick = (e) => {
      { const bf = e.target.closest("[data-bun-fill]"); if (bf) { bunAdd(bf.dataset.bunFill.split("|"), {}, () => { const s0 = app.querySelector(".summary"), y0 = s0 ? s0.getBoundingClientRect().top : null; cartView(); const s2 = app.querySelector(".summary"); if (y0 != null && s2) window.scrollBy(0, s2.getBoundingClientRect().top - y0); }); return; } }
      const cm = e.target.closest("[data-cmode]");
      if (cm) { setCartMode(cm.dataset.cmode); cartView(); return; }
      const q = e.target.closest("[data-lq]");
      if (q) { const l = cart[q.dataset.lq]; l.qty = Math.max(1, Math.min(/^ws:/.test(l.id) ? 100000 : 99, l.qty + Number(q.dataset.d))); saveCart(); cartView(); }
      const r = e.target.closest("[data-rm]");
      if (r) { const l = cart[Number(r.dataset.rm)], p = l && (byId.get(l.id) || wsProd(l)); askConfirm(`بدك تحذف «${p ? p.name : "المنتج"}» من السلة؟`).then((y) => { if (y) { cart.splice(Number(r.dataset.rm), 1); saveCart(); cartView(); } }); return; }
      if (e.target.closest("[data-clear-cart]")) { askConfirm(both ? `بدك تفضّي ${isW ? "سلة الجملة" : "سلة المفرق"}؟ السلة التانية بتضل متل ما هي.` : "بدك تفضّي السلة كلها؟ رح تنحذف كل المنتجات.", "نعم، فضّي السلة").then((y) => { if (y) { if (both) cart = cart.filter((l) => isWsL(l) !== isW); else cart = []; saveCart(); cartView(); } }); return; }
      const up = e.target.closest("[data-up]");
      if (up) { kitAdd(up.dataset.up); return; }
    };
    app.onchange = null;
  }

  // heavy things (weights, punching bags…): shipping is priced on confirmation (same rule as the server)
  const HEAVY_DEF = { on: true, cats: ["أوزان"], words: ["دامبل", "دمبل", "دنبل", "طارة", "طارات", "حديد", "كيس ملاكمة", "دبل باغ", "سترة", "سترة اوزان", "سترة أوزان", "بار", "كيتل", "عقلة", "بنش", "أوزان حديد"] };
  const normWords = (t) => " " + String(t || "").replace(/[\-–—_,،.()\[\]/|+:]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  const isHeavy = (p) => { const H = (S.shipping && S.shipping.heavy) || HEAVY_DEF; if (p && p.ws) return true; /* الجملة: الشحن بيتحدد بالتأكيد */ if (!p || H.on === false) return false; if ((H.cats || []).includes(p.category)) return true; const n = normWords(p.name); return (H.words || []).some((w) => w && n.includes(normWords(w))); };
  const flatOf = (c) => (!c || c.flatFee === "" || c.flatFee == null || isNaN(+c.flatFee) ? null : +c.flatFee);
  // how many of Syria's 14 governorates we deliver to (cities like Manbij or Al-Bab are places, not governorates)
  const SY_GOVS = ["دمشق", "ريف دمشق", "حلب", "حمص", "حماة", "اللاذقية", "طرطوس", "إدلب", "درعا", "السويداء", "القنيطرة", "دير الزور", "الرقة", "الحسكة"];
  const govCount = (names) => SY_GOVS.filter((g) => names.some((x) => x === g || (g === "دمشق" && /دمشق/.test(x) && !/^ريف/.test(x)) || (g === "ريف دمشق" && /ريف/.test(x)))).length || names.length;
  // governorates customers can pick (from the shipping companies, or the old simple list)
  function govList() {
    if (C.carriers && C.carriers.length) return [...new Set(C.carriers.flatMap((c) => c.govs.map((g) => g.name)))];
    return C.zones.map((z) => z.gov);
  }
  // ---------- «📍 موقعي الحالي» (صاحب المتجر 6/12/2026، v552): «بس اكبس على موقعي الحالي يفتح اللوكيشن ويحفظ مكاني، حتى بالتطبيق بأي طريقة» ----------
  // 1) GPS من المتصفح. 2) إذا ما زبط: جوّا تطبيق الأندرويد (ما بيعطي الموقع) منفتح المتصفح بصفحة /loc.html برمز لمرة وحدة، والصفحة هون بتاخد
  // الموقع لحالها لما ترجع (loc-wait)، أو خريطة يكبس عليها. برّا التطبيق: الخريطة على طول. 3) الموقع بينحفظ بالجهاز وبحساب الزبون (لكل أجهزتو).
  // الخريطة (Leaflet من عنا + خرائط OpenStreetMap) بتنحمّل بس لما الزبون يطلبها، فما في أي تقل على الموقع.
  const coPh = (x) => { let d = String(x || "").replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.startsWith("963")) d = d.slice(3).replace(/^0/, ""); if (/^9\d{8}$/.test(d)) d = "0" + d; if (/^09\d{8}$/.test(d)) return d; return /^[1-9]\d{9,14}$/.test(d) ? "+" + d : d; };
  const locOk = (l) => !!l && isFinite(+l.lat) && isFinite(+l.lng) && Math.abs(+l.lat) <= 90 && Math.abs(+l.lng) <= 180 && !(+l.lat === 0 && +l.lng === 0);
  function locGet() {
    const c = store.get("ko_customer", {}) || {}, A = acct(), l = locOk(c.loc) ? c.loc : A && A.account && locOk(A.account.loc) ? A.account.loc : null;
    return l ? { lat: +l.lat, lng: +l.lng } : null;
  }
  function locSave(l, toServer) {
    const v = { lat: Math.round(+l.lat * 1e6) / 1e6, lng: Math.round(+l.lng * 1e6) / 1e6 };
    const c = store.get("ko_customer", {}) || {}; c.loc = v; store.set("ko_customer", c);
    const A = acct();
    if (A) { acctSet({ token: A.token, account: { ...A.account, loc: v } }); if (toServer) fetch("/api/acct/me", { method: "PUT", headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: JSON.stringify({ loc: v }) }).catch(() => {}); }
    return v;
  }
  function locClear() {
    const c = store.get("ko_customer", {}) || {}; delete c.loc; store.set("ko_customer", c);
    const A = acct();
    if (A) { const a2 = { ...A.account }; delete a2.loc; acctSet({ token: A.token, account: a2 }); fetch("/api/acct/me", { method: "PUT", headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: JSON.stringify({ loc: null }) }).catch(() => {}); }
  }
  let LEAF = null;
  const leaflet = () => LEAF || (LEAF = new Promise((res, rej) => {
    if (window.L && window.L.map) return res(window.L);
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "/assets/leaflet/leaflet.css"; document.head.appendChild(css);
    const sc = document.createElement("script"); sc.src = "/assets/leaflet/leaflet.js"; sc.onload = () => (window.L && window.L.map ? res(window.L) : rej(new Error("L"))); sc.onerror = () => { LEAF = null; rej(new Error("L")); }; document.head.appendChild(sc);
  }));
  function locDone(l, how, cb) {
    const v = locSave(l, how !== "browser"); // من المتصفح: السيرفر حفظو أصلاً
    toast(how === "map" ? "✅ انحفظ مكانك" : "✅ انحفظ موقعك");
    try { cb && cb(v, how); } catch (e) {}
  }
  function locMap(cb, note, at) {
    const s = at && locOk(at) ? at : locGet(), start = s ? [+s.lat, +s.lng] : [33.513, 36.29];
    openSheet("حدّد مكانك عالخريطة", `${note ? `<p class="loc-note">${esc(note)}</p>` : ""}<p class="sh-sub">كبسة عالمكان يلي بدك يوصل الطلب لعندو. فيك تكبّر وتصغّر بإصبعين.</p><div class="loc-map" data-loc-mapbox>عم تحمل الخريطة…</div><button type="button" class="btn btn-red loc-ok" data-loc-ok ${s ? "" : "disabled"}>اعتمد هالمكان</button>`, (body) => {
      leaflet().then((L) => {
        const el = body.querySelector("[data-loc-mapbox]"); if (!el || !document.contains(el)) return; el.textContent = "";
        const m = L.map(el, { zoomControl: true }).setView(start, s ? 16 : 12);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
        let pt = s ? start : null, mk = s ? L.marker(start).addTo(m) : null;
        const ok = body.querySelector("[data-loc-ok]");
        m.on("click", (e) => { pt = [e.latlng.lat, e.latlng.lng]; if (mk) mk.setLatLng(e.latlng); else mk = L.marker(e.latlng).addTo(m); ok.disabled = false; });
        ok.addEventListener("click", () => { if (!pt) return; closeSheet(); locDone({ lat: pt[0], lng: pt[1] }, "map", cb); });
        setTimeout(() => m.invalidateSize(), 250);
      }).catch(() => { const el = body.querySelector("[data-loc-mapbox]"); if (el) el.textContent = "ما قدرنا نحمّل الخريطة. اكتب عنوانك بالخانة، أو جرّب كمان مرة."; });
    });
  }
  // (v553) صاحب المتجر: «خلّي بس زر واحد: حدّد موقعي الحالي على الخريطة. بس يكبس بتفتح بطاقة بنص الشاشة، لحالها بتطلب الـGPS،
  // وبس يوافق بتاخد الموقع وبتسكّر لحالها وبترجع لصفحة إتمام الطلب». جوّا تطبيق الأندرويد (ما بيعطي الموقع للصفحة) البطاقة بتفتح المتصفح
  // لحالها (صفحة /loc.html بتطلب الـGPS على طول)، وبتضل ناطرة، وأول ما يوصل الموقع بتسكّر لحالها.
  let LOCP = null;
  function locStop() { if (!LOCP) return; clearInterval(LOCP.iv); document.removeEventListener("visibilitychange", LOCP.vis); window.removeEventListener("focus", LOCP.vis); window.removeEventListener("pageshow", LOCP.vis); LOCP = null; }
  function locCard(cb) {
    document.querySelectorAll("[data-loc-card]").forEach((x) => x.remove()); locStop();
    const w = document.createElement("div"); w.className = "loc-card-wrap"; w.setAttribute("data-loc-card", "");
    w.innerHTML = `<div class="loc-card" role="dialog" aria-label="تحديد موقعك"><button type="button" class="loc-card-x" data-lc-x aria-label="إغلاق">✕</button><div class="loc-card-ic" data-lc-ic>📍</div><b class="loc-card-t" data-lc-t>عم نحدد موقعك…</b><p class="loc-card-p" data-lc-p>إذا سألك الموبايل عن الموقع، كبسة «سماح».</p><div class="loc-card-do" data-lc-do></div></div>`;
    document.body.appendChild(w); document.documentElement.classList.add("sheet-lock");
    requestAnimationFrame(() => w.classList.add("open"));
    let shut = false;
    const close = () => { if (shut) return; shut = true; locStop(); clearInterval(w._auto); if (w._vis) document.removeEventListener("visibilitychange", w._vis); w.classList.remove("open"); setTimeout(() => w.remove(), 220); if (!document.querySelector("[data-sheet]")) document.documentElement.classList.remove("sheet-lock"); ovShut("loccard"); };
    ovOpen("loccard", close);
    const ui = (ic, t, p, html) => { if (shut) return; w.querySelector("[data-lc-ic]").textContent = ic; w.querySelector("[data-lc-t]").textContent = t; w.querySelector("[data-lc-p]").textContent = p || ""; w.querySelector("[data-lc-do]").innerHTML = html || ""; };
    const ok = (l, how) => { if (shut || w._done) return; w._done = true; clearInterval(w._auto); ui("✅", "تم! انحفظ موقعك", "عم نرجعك لتكملة الطلب…"); setTimeout(() => { close(); locDone(l, how, cb); }, 400); };
    const manual = `<button type="button" class="link-btn loc-card-man" data-lc-map>أو حدّد مكانك عالخريطة بإيدك</button>`;
    w.addEventListener("click", (e) => {
      if (e.target === w || e.target.closest("[data-lc-x]")) { close(); return; }
      if (e.target.closest("[data-lc-map]")) { close(); setTimeout(() => locMap(cb), 230); return; }
      if (e.target.closest("[data-lc-again]")) { gps(); return; }
    });
    // جوّا التطبيق: المتصفح لحالو (رمز لمرة وحدة ← /loc.html بالمتصفح ← الموقع بيوصل لهون)
    const viaBrowser = async () => {
      const A = acct(); if (!A) { ui("📍", "ما قدرنا نجيب موقعك", "", manual); return; }
      ui("🌐", "عم نفتح المتصفح…", "اسمحلو بالموقع، وارجع لهون. البطاقة بتسكّر لحالها أول ما يوصل موقعك.");
      const code = waNonce();
      try { sessionStorage.setItem("ko_locc", code); } catch (e) {}
      const host = location.hostname === "ko-sport.online" ? "ko-sport.pages.dev" : "ko-sport.online", path = "/loc.html?c=" + code;
      // (v565) صاحب المتجر: «بس يكبس، فوراً ينتقل لصفحة تحديد الموقع». منسجّل الرمز وبنفس اللحظة منفتح الصفحة (بلا ما نستنى السيرفر ولا 400ms)؛
      // الصفحة بتاخد ثانية لتنفتح، والسيرفر بيستنى الرمز شوي إذا وصل الموقع قبلو (loc-put)
      const reg = fetch("/api/acct/loc-req", { method: "POST", keepalive: true, headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: JSON.stringify({ c: code }) });
      try { window.top.location.href = "https://" + host + path; } catch (e) { location.href = "https://" + host + path; }
      try { const r = await reg; if (!r.ok) throw new Error(); }
      catch (e) { ui("📡", "ما في اتصال", "تأكّد من النت وجرّب كمان مرة.", `<button type="button" class="btn btn-dark loc-big" data-lc-again>جرّب كمان مرة</button>${manual}`); return; }
      const intent = (pkg) => `intent://${host}${path}#Intent;scheme=https;${pkg ? "package=" + pkg + ";" : "action=android.intent.action.VIEW;"}end`;
      ui("🌐", "ناطرين موقعك من المتصفح…", "اسمحلو بالموقع، وارجع لهون. البطاقة بتسكّر لحالها أول ما يوصل موقعك.", `<div class="loc-card-wait"></div><p class="loc-hint">ما انفتح المتصفح؟ <a href="${esc(intent("com.android.chrome"))}">افتحو بكروم</a> · <a href="${esc(intent(""))}">بأي متصفح</a></p>${manual}`);
      // (v577) «زر تحديد الموقع كتير بطيء»: منسأل كل ثانية (أول 3 دقايق، بعدين كل 3 ثواني)، وفوراً أول ما يرجع الزبون للتطبيق،
      // وما منبعت سؤالين سوا. وبعد ما يوصل الموقع منبعت للسيرفر قديش طوّل (لحتى نعرف وين البطء إذا ضل)
      const t0 = Date.now(); let polls = 0;
      const tick = async () => {
        if (!LOCP || LOCP.busy || document.hidden || shut) return;
        const el = Date.now() - t0;
        if (el > 15 * 60e3) { locStop(); return; }
        if (el > 3 * 60e3 && LOCP.slow++ % 3) return;
        LOCP.busy = true; polls++;
        try {
          const A2 = acct(); if (!A2) { locStop(); return; }
          const r = await fetch("/api/acct/loc-wait", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + A2.token }, body: JSON.stringify({ c: code }) });
          const j = await r.json().catch(() => ({}));
          if (j && j.loc && LOCP) {
            locStop(); try { sessionStorage.removeItem("ko_locc"); } catch (e) {} ok(j.loc, "browser");
            try { fetch("/api/acct/loc-diag", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ c: code, d: { v: "577", step: "app", ms: Date.now() - t0, msg: "polls=" + polls } }) }).catch(() => {}); } catch (e) {}
          }
          else if (j && j.gone) locStop();
        } catch (e) {} finally { if (LOCP) LOCP.busy = false; }
      };
      locStop(); LOCP = { iv: setInterval(tick, 1000), vis: () => { tick(); }, busy: false, slow: 0 };
      document.addEventListener("visibilitychange", LOCP.vis); window.addEventListener("focus", LOCP.vis); window.addEventListener("pageshow", LOCP.vis);
    };
    const gps = (quiet) => {
      if (quiet === true) {
        // محاولة صامتة (بعد ما قلنالو يشغّل الموقع): بلا ما نغيّر البطاقة إلا إذا نجحت
        w._busy = true;
        try { navigator.geolocation.getCurrentPosition((p) => { w._busy = false; if (shut) return; clearInterval(w._auto); document.removeEventListener("visibilitychange", w._vis); ok({ lat: p.coords.latitude, lng: p.coords.longitude }, "gps"); }, () => { w._busy = false; }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); } catch (e) { w._busy = false; }
        return;
      }
      ui("📍", "عم نحدد موقعك…", "إذا سألك الموبايل عن الموقع، كبسة «سماح».");
      if (!navigator.geolocation) { if (IN_APP) viaBrowser(); else ui("📍", "جهازك ما بيدعم تحديد الموقع", "", manual); return; }
      let fin = false;
      // (v556) «مسموح» بس فشل ← الموقع مطفي بالجهاز (مو القفل). منقلّو يشغّلو ومنجرّب لحالنا كل 3 ثواني وأول ما يرجع
      const fail = (denied) => {
        if (IN_APP) { viaBrowser(); return; }
        const show = (r) => {
          if (shut) return;
          const again = `<button type="button" class="btn btn-dark loc-big" data-lc-again>${r === "off" ? "📍 شغّل الموقع" : "جرّب كمان مرة"}</button>${manual}`;
          if (r === "off") ui("📍", "الموقع مطفي بجهازك", "كبسة «شغّل الموقع» والموبايل بيسألك: كبسة «تمام». ما سألك؟ اسحب الشريط من فوق لتحت ← «الموقع»، ومنكمّل لحالنا.", again);
          else if (r === "denied") ui("🔒", "الموقع مسكّر عن المتجر", "اسمحلو: كبسة عالقفل 🔒 جنب العنوان فوق ← الأذونات ← الموقع ← سماح، وبعدين «جرّب كمان مرة».", again);
          else ui("📍", "لازم تكبس «سماح»", "لما يسألك المتصفح عن الموقع كبسة «سماح». كبسة «جرّب كمان مرة».", again);
          if (r !== "ask" && !w._auto) {
            const t0 = Date.now();
            const retry = () => { if (shut || Date.now() - t0 > 5 * 60e3) { clearInterval(w._auto); document.removeEventListener("visibilitychange", w._vis); return; } if (!document.hidden && !w._busy) gps(true); };
            w._auto = setInterval(retry, 1500); w._vis = retry; document.addEventListener("visibilitychange", retry);
          }
        };
        try {
          if (navigator.permissions && navigator.permissions.query) {
            navigator.permissions.query({ name: "geolocation" }).then((st) => { const x = st && st.state; show(x === "granted" ? "off" : x === "denied" ? "denied" : denied ? "ask" : "off"); }, () => show(denied ? "denied" : "off"));
            return;
          }
        } catch (e) {}
        show(denied ? "denied" : "off");
      };
      const t = setTimeout(() => { if (!fin) { fin = true; fail(false); } }, IN_APP ? 7000 : 16000);
      try {
        navigator.geolocation.getCurrentPosition((p) => { if (fin) return; fin = true; clearTimeout(t); ok({ lat: p.coords.latitude, lng: p.coords.longitude }, "gps"); },
          (er) => { if (fin) return; fin = true; clearTimeout(t); fail(er && er.code === 1); },
          { enableHighAccuracy: true, timeout: IN_APP ? 6000 : 15000, maximumAge: 60000 });
      } catch (e) { if (!fin) { fin = true; clearTimeout(t); fail(false); } }
    };
    if (IN_APP) viaBrowser(); else gps(); // (v565) جوّا التطبيق الموقع ما بيشتغل أصلاً: على طول لصفحة الموقع بلا 7 ثواني انتظار
  }
  // معاينة صغيرة عالخريطة تحت الزر بعد ما ينحفظ الموقع (Leaflet بيتحمّل بس هون). كبسة عليها بتفتح الخريطة الكبيرة للتعديل
  function locPreview(el, l) {
    if (!el) return;
    if (!l) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    if (el._ll === l.lat + "," + l.lng && el._m) return;
    el._ll = l.lat + "," + l.lng; el.innerHTML = "";
    leaflet().then((L) => {
      if (!document.contains(el)) return;
      if (el._m) { try { el._m.remove(); } catch (e) {} }
      const m = L.map(el, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, tap: false, attributionControl: true }).setView([l.lat, l.lng], 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
      L.marker([l.lat, l.lng]).addTo(m); el._m = m;
      setTimeout(() => m.invalidateSize(), 200);
    }).catch(() => { el.hidden = true; });
  }
  // (v575) صاحب المتجر: «حسّن النسخة متل المواقع العالمية، لأنو كتير معجوقة ومشتّتة للنظر ومو سهلة للعميل».
  // واجهة هادية على طريقة صفحات الدفع العالمية (Shopify/Apple): قسمين بس، خيارات بشكل لائحة واضحة مع السعر، تفاصيل بتطلع بس وقت الحاجة،
  // الملاحظة وكود الحسم مطويين، ملخص الطلب مطوي فوق عالموبايل، والمجموع جنب زر التأكيد. نفس الخانات والمنطق (ما في شي جديد بالطلب).
  // متل المرة الماضية: بتبيّن بس لرقم صاحب المتجر لحتى يأكّد. للتعميم: خلّي co3() ترجّع true.
  const co3 = () => true; // (v585) صاحب المتجر: «رفاع التنين» — صفحة الدفع الهادية وتصليح الشريط صارو للكل
  const govFix = (g, L) => { g = String(g || "").trim(); if (!g || L.includes(g)) return g; if (/دمشق/.test(g)) return L.find((x) => /دمشق/.test(x)) || ""; const n = (x) => norm(x).replace(/\s+/g, " "); return L.find((x) => n(x) === n(g)) || ""; };
  // (v844) قرار صاحب المتجر: دمشق (مندوب) عند الاستلام، وشركات الشحن شام كاش قبل الشحن، والجملة بالاتفاق. نفسها PAY_OF بالسيرفر
  const PAYT = { door: ["الدفع عند الاستلام", "بتدفع للمندوب لما توصلك الغراض."], ship: ["الدفع شام كاش قبل الشحن", "منبعتلك رقم الحساب عالواتساب، وأول ما يوصل المبلغ منشحن طلبك."], ws: ["الدفع بالاتفاق", "منتفق على الدفع عالواتساب."] };
  const PAY_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12.5" rx="2.5"/><path d="M2.5 10.5h19M6.5 15h4"/></svg>';
  const CO3_CHEV = '<svg class="co3-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const CO3_IC = {
    door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 17h7M15 6h2.5l2.5 6.5M4 12.5h8.5l2.5-4.5M18 14.5V12"/></svg>',
    branch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6h11v10H2zM13 9h4.5L21 12.5V16h-8"/><circle cx="6" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/></svg>',
  };
  function checkout() {
    const lines = cartLines().filter((l) => l.p.inStock);
    if (!lines.length) { navTo("#/cart"); return; }
    { const nd = wsNeed(lines); if (nd) { toast(`أقل طلبية جملة <b dir="ltr">${money(WS_OFF.min)}</b>، ضايلك <b dir="ltr">${money(nd)}</b>`); navTo("#/cart"); return; } } // (v891)
    const A = acct();
    if (!A) { fnEv("auth", "", 1); authView(() => checkout(), "لتكمّل طلبك، سجّل حساب (مرة وحدة بس) أو ادخل على حسابك."); return; }
    fnEv("co", "", 1);
    const saved = { ...(store.get("ko_customer", {}) || {}), name: A.account.name, phone: A.account.phone };
    if (!saved.governorate) saved.governorate = A.account.governorate;
    const sub = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
    // (16/12/2026) صاحب المتجر: «شيل الحد الأدنى» — ما عاد في حد أدنى للمشتريات مع أي شركة شحن (كان 25$ لمسارات والعودة)
    const freeOver = Number(S.delivery.freeOver) || 0;
    const heavyCart = lines.some((l) => isHeavy(l.p));
    const CO = S.checkout || {};
    const nameLabel = CO.nameMode === "first" ? "الاسم" : CO.nameMode === "first_last" ? "الاسم الأول والأخير" : "الاسم الثلاثي";
    const phoneOn = CO.phoneOn !== false, emailOn = !!CO.emailOn;
    const coNote = CO.note ? `<div class="co-note">${esc(CO.note)}</div>` : "";
    const useCarriers = C.carriers && C.carriers.length;
    // fast home delivery inside Damascus (Yalla Go): its own switch; picking it hides governorate / company / branch
    const YG = useCarriers ? (C.carriers.find((c) => c.type === "door" && /yalla|يلا/i.test(c.id + " " + c.name)) || null) : null;
    const others = useCarriers ? C.carriers.filter((c) => c !== YG) : [];
    let govs = govList();
    if (!govs.length) govs = govList();
    saved.governorate = govFix(saved.governorate, govs) || govFix(A.account.governorate, govs); // (v844) «دمشق» و«ريف دمشق» بالحساب = «دمشق وريفها» بالشحن: بتنختار لحالها
    const fullName = String(saved.name || "").trim();
    app.innerHTML = `<h1 class="page-title">${lines.some(isWsL) ? "إتمام طلب الجملة" : "إتمام الطلب"}</h1><div class="cart-wrap">
      <form class="form" data-checkout novalidate>
        <h3><span class="step">1</span> الشحن على اسم مين؟</h3>
        <!-- (v552) صاحب المتجر: «ليش عم ترجع تطلب الاسم ورقم الهاتف؟ حط خيار شحن على معلوماتي المسجّلة أو معلومات جديدة» -->
        <input type="hidden" name="fullname" value="${esc(fullName)}"><input type="hidden" name="phone" value="${esc(saved.phone)}">
        <div class="field who-field"><div class="pay-opts who-opts who2">
          <label class="pay-opt"><input type="radio" name="who" value="me" checked><span><b>✅ على معلوماتي المسجّلة</b><small>${esc(fullName)} · <bdi dir="ltr">${esc(saved.phone)}</bdi></small></span></label>
          <label class="pay-opt"><input type="radio" name="who" value="new"><span><b>✏️ معلومات جديدة</b><small>إذا بدك تبعت الطلب لشخص تاني أو على رقم تاني</small></span></label>
        </div></div>
        <div class="who-new" data-who-new hidden>
          <div class="field"><label for="f-rname">اسم المستلم الثلاثي (متل الهوية)</label><input id="f-rname" name="rname" autocomplete="off" placeholder="مثلاً: أحمد محمد الحسن" value="${esc((saved.recv || {}).name || "")}"><div class="msg"></div></div>
          <div class="field"><label for="f-rphone">رقم موبايل المستلم</label><input id="f-rphone" name="rphone" type="tel" inputmode="tel" dir="ltr" placeholder="09xxxxxxxx" autocomplete="off" value="${esc((saved.recv || {}).phone || "")}"><div class="msg"></div></div>
          <div class="who-save-row"><button type="button" class="btn btn-dark sm" data-who-save>💾 احفظ هالمعلومات</button><small data-who-saved></small></div>
        </div>
        <h3><span class="step">2</span> التوصيل</h3>
        ${SIZE_NOTE}
        <div class="field" data-gov-field><label for="f-gov">المحافظة</label><select id="f-gov" name="governorate" required><option value="">اختار المحافظة</option>${govs.map((g) => `<option ${saved.governorate === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select><div class="msg"></div></div>
        ${heavyCart ? `<div class="note heavy-note" data-heavy-note hidden>🏋️ طلبك فيه أغراض تقيلة (أوزان، دامبل، كيس ملاكمة…)، فسعر الشحن بيتحدد عند التأكيد.</div>` : ""}
        ${useCarriers ? `<div class="field" data-carrier-field hidden><label>شركة الشحن</label><div class="pay-opts" data-carriers></div><div class="msg"></div><div class="note ship-note" data-ship-note><b>⏱ مدة الشحن من يوم لـ3 أيام</b> حسب المحافظة. منشحن الطلب فور استلامه، والتأخير بيكون من شركة الشحن حسب المحافظة والفرع.</div></div>
        <div class="field" data-branch-field hidden><label data-branch-label>فرع القدموس للشحن</label><select id="f-branch" name="branch" hidden tabindex="-1" aria-hidden="true"></select><button type="button" class="qb-pick" data-branch-pick></button><div class="msg"></div></div>` : ""}
        ${YG ? `<div class="note ship-note" data-yg-note hidden>🚀 <b>يلا غو داخل دمشق:</b> بيوصلك بنفس اليوم أو تاني يوم.</div>` : ""}
        ${YG ? `<div class="field yg-loc" data-yg-loc hidden><label for="f-yga">مكان الاستلام</label><div class="yg-in"><input id="f-yga" data-yg-area autocomplete="off" placeholder="اكتب منطقتك، مثلاً: المزة، باب توما…"><div class="yg-sug" data-yg-sug hidden></div></div><div class="yg-btns"><button type="button" class="btn btn-dark loc-one" data-yg-gps>📍 حدّد موقعي الحالي على الخريطة</button></div><div class="loc-prev" data-yg-prev hidden title="كبسة لتعدّل المكان"></div><div class="yg-res" data-yg-res hidden></div><div class="msg"></div></div>` : ""}
        ${YG ? `<label class="yg-opt" data-yg-card hidden><input type="checkbox" name="yalla" ${saved.yalla ? "checked" : ""}><span class="yg-ic">⚡</span><span><small class="yg-or">أو بدل الشحن بالقدموس:</small><b>توصيل سريع لباب البيت عن طريق يلا غو (ضمن دمشق)</b><small>${esc(YG.note || "اختاره إذا كنت بدمشق، والطلب بيوصل لعندك عالبيت")}</small></span></label>` : ""}
        <div class="field" data-door hidden><label for="f-addr">العنوان (اختياري)</label><input id="f-addr" name="address" placeholder="المنطقة، الشارع، البناء، أقرب نقطة دالة" value="${esc(saved.address)}"><small data-addr-hint>إذا بتحب اكتب العنوان أو أقرب نقطة دالة، وإلا منتواصل معك</small>
          <div class="loc-box" data-loc-box><button type="button" class="btn btn-dark loc-one" data-loc-gps>📍 حدّد موقعي الحالي على الخريطة</button><div class="loc-prev" data-loc-prev hidden title="كبسة لتعدّل المكان"></div><div class="loc-res" data-loc-res hidden></div></div><div class="msg"></div></div>
        ${useCarriers ? "" : `<div class="field" data-qadmous><label for="f-center">اسم مركز القدموس</label><input id="f-center" name="center" value="${esc(saved.center)}"><div class="msg"></div></div>`}
        ${`<div class="field"><label for="f-notes">ملاحظة (اختياري)</label><textarea id="f-notes" name="notes" rows="2" placeholder="أي شي بدك تخبرنا فيه عن الطلب"></textarea></div>`}
        <h3 data-pay-title><span class="step">3</span> الدفع</h3>
        ${CO.notePos !== "below" ? coNote : ""}
        <div class="field" data-pay-field><div class="pay-opts" data-pays></div><div class="msg"></div></div>
        ${CO.notePos === "below" ? coNote : ""}
        <div class="co-pay" data-co-pay hidden></div>
        <div class="note co-net" data-co-net role="alert" hidden></div>
        <button class="btn btn-red" data-submit>تأكيد الطلب</button>${trustH()}
        ${S.delivery.note ? `<div class="note">${esc(S.delivery.note)}</div>` : ""}
      </form>
      <div class="summary co-sum"><h3>🧾 طلبك (${lines.reduce((a, l) => a + l.qty, 0)} قطعة)</h3>
        <div class="co-items">${lines.map((l) => `<div class="co-i"><img src="${esc(imgW(l.p.image || l.p.thumb, 240))}" alt="" loading="lazy"><span class="co-n">${esc(l.p.name)}${l.opt ? `<small>${esc(l.opt)}</small>` : ""}<small>الكمية: ${l.qty}${prodPct(l.p) ? ` · <b class="co-pct">حسم ${prodPct(l.p)}%</b>` : ""}</small></span><span class="co-p">${priceH(l.p, l.qty)}</span></div>`).join("")}</div>
        <div class="sum-row" style="border-top:1px solid var(--line);margin-top:6px;padding-top:10px"><span>المجموع قبل الحسم</span><b>${money(sub)}</b></div>
        <div class="sum-row disc" data-disc-row hidden><span data-disc-name></span><b data-disc-amt dir="auto"></b></div>
        <div class="sum-row disc" data-bun-row hidden><span data-bun-name></span><b data-bun-amt dir="ltr"></b></div>
        <div class="sum-row"><span>التوصيل</span><span data-fee>اختار المحافظة</span></div>
        <div class="sum-row" data-tax-row hidden><span data-tax-name></span><span data-tax-amt></span></div>
        <div class="sum-row total"><span>الإجمالي</span><span data-total>${money(sub)}</span></div>
        <div class="coupon"><div class="coupon-in"><input data-coupon placeholder="كود الخصم" dir="ltr" autocomplete="off" maxlength="20"><button type="button" class="btn btn-dark sm" data-coupon-apply>تطبيق</button></div><small data-coupon-msg></small></div>
        ${freeOver > 0 ? `<div class="note">${sub >= freeOver ? "🎉 توصيلك مجاني!" : `ضيف بـ ${money(freeOver - sub)} كمان وبيصير التوصيل مجاني`}</div>` : ""}
      </div></div>`;
    const f = $("[data-checkout]");
    const CO3 = co3();
    let co3Mini = () => {};
    if (CO3) {
      const wrap = f.closest(".cart-wrap"), q = (x) => f.querySelector(x), sumEl = wrap.querySelector(".co-sum");
      wrap.classList.add("co3"); document.body.classList.add("co3-on");
      { const pt = app.querySelector(".page-title"); if (pt) pt.classList.add("co3-title"); }
      // العناوين: بلا أرقام دوائر وبلا أسئلة طويلة
      const hs = [...f.querySelectorAll(":scope > h3:not([data-pay-title])")];
      // (v579) صاحب المتجر: «حط رموز بالصفحة متل دراجة، لأنو كلو أبيض وأسود»: أيقونة ملوّنة جنب كل قسم
      const hIc = (svg, k) => `<i class="co3-hic co3-hic-${k}" aria-hidden="true">${svg}</i>`;
      if (hs[0]) hs[0].innerHTML = hIc('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>', "me") + "المستلم";
      if (hs[1]) hs[1].innerHTML = hIc(CO3_IC.branch, "ship") + "التوصيل";
      hs.forEach((h) => h.classList.add("co3-h"));
      // المستلم: زرّين صغار جنب بعض (معلوماتي / شخص تاني)، وتحتهن سطر واحد مين المستلم
      { const L = f.querySelectorAll(".who2 .pay-opt b"); if (L[0]) L[0].textContent = "👤 على معلوماتي"; if (L[1]) L[1].textContent = "🎁 لشخص تاني"; }
      q(".who-field").hidden = true; // (v580) صاحب المتجر: «خلص معلوماتي خليها، وحط زر تعديل معلوماتي إذا حب يعدّل»
      q(".who-field").insertAdjacentHTML("afterend", `<div class="co3-me" data-co3-me><span>بينشحن باسم ${fullName ? `<b>${esc(fullName)}</b> · ` : ""}<bdi dir="ltr">${esc(saved.phone)}</bdi></span><button type="button" class="co3-link co3-edit" data-co3-edit>✏️ تعديل معلوماتي</button></div><button type="button" class="co3-link" data-co3-back hidden>↩︎ رجّع معلوماتي المسجّلة</button>`);
      // مدة الشحن: صارت جنب اسم الشركة؛ هون بس جملة صغيرة بتطلع بعد ما يختار شركة بفروع
      { const sn = q("[data-ship-note]"); if (sn) sn.textContent = "منشحن الطلب فور استلامه، وأي تأخير بيكون من شركة الشحن حسب المحافظة والفرع."; }
      // الملاحظة: مطوية لحتى يكبس «أضف ملاحظة»
      const nf = q("#f-notes").closest(".field"); nf.classList.add("co3-note"); nf.hidden = true;
      nf.insertAdjacentHTML("beforebegin", `<button type="button" class="co3-link" data-co3-note>＋ أضف ملاحظة للطلب</button>`);
      const showNote = (focus) => { nf.hidden = false; const b = q("[data-co3-note]"); if (b) b.hidden = true; if (focus) setTimeout(() => { try { f.notes.focus(); } catch (e) {} }, 30); };
      // المجموع جنب زر التأكيد
      q("[data-submit]").insertAdjacentHTML("beforebegin", `<div class="co3-mini" data-co3-mini></div>`);
      // ملخص الطلب: مطوي فوق عالموبايل (كبسة بتفتحو)، وكود الحسم مطوي
      wrap.insertAdjacentHTML("afterbegin", `<button type="button" class="co3-sumbar" data-co3-sumbar aria-expanded="false"><span>ملخص الطلب (${lines.reduce((a, l) => a + l.qty, 0)} قطعة)${CO3_CHEV}</span><b data-co3-bartot></b></button>`);
      { const h = sumEl.querySelector("h3"); if (h) h.textContent = `ملخص الطلب (${lines.reduce((a, l) => a + l.qty, 0)} قطعة)`; }
      const cpn = sumEl.querySelector(".coupon"); cpn.hidden = true;
      cpn.insertAdjacentHTML("beforebegin", `<button type="button" class="co3-link" data-co3-cp>عندك كود خصم؟</button>`);
      const showCp = (focus) => { cpn.hidden = false; const b = sumEl.querySelector("[data-co3-cp]"); if (b) b.hidden = true; if (focus) setTimeout(() => { try { $("[data-coupon]").focus(); } catch (e) {} }, 30); };
      wrap.addEventListener("click", (e) => {
        if (e.target.closest("[data-co3-note]")) { showNote(true); return; }
        if (e.target.closest("[data-co3-cp]")) { showCp(true); return; }
        const sb = e.target.closest("[data-co3-sumbar]");
        if (sb) { const o = !wrap.classList.contains("sum-open"); wrap.classList.toggle("sum-open", o); sb.setAttribute("aria-expanded", o); }
      });
      const setWho = (v) => { const r = f.querySelector(`[name=who][value=${v}]`); if (!r) return; if (v === "new") { if (f.rname && !f.rname.value.trim()) f.rname.value = fullName; if (f.rphone && !f.rphone.value.trim()) f.rphone.value = saved.phone || ""; } r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); if (v === "new") setTimeout(() => { try { f.rname.focus(); } catch (x) {} }, 30); };
      f.addEventListener("click", (e) => { if (e.target.closest("[data-co3-edit]")) setWho("new"); else if (e.target.closest("[data-co3-back]")) setWho("me"); });
      const whoUi = () => { const nw = (f.querySelector("[name=who]:checked") || {}).value === "new", me = q("[data-co3-me]"), bk = q("[data-co3-back]"); if (me) me.hidden = nw; if (bk) bk.hidden = !nw; };
      setTimeout(whoUi, 0);
      f.addEventListener("change", (e) => { if (e.target.matches("[name=who]")) whoUi(); });
      co3Mini = () => {
        const box = q("[data-co3-mini]"); if (!box) return;
        const row = (k, v, cls) => `<div class="co3-r ${cls || ""}"><span>${k}</span><bdi>${v}</bdi></div>`;
        const dr = $("[data-disc-row]"), tot = $("[data-total]"), totTxt = tot ? (tot.firstChild && tot.firstChild.nodeType === 3 ? tot.firstChild.textContent : tot.textContent) : "";
        box.innerHTML = row("المنتجات", money(sub)) + (dr && !dr.hidden ? row(esc($("[data-disc-name]").textContent.replace(/^🏷\s*/, "")), esc($("[data-disc-amt]").textContent), "disc") : "") + (() => { const b = $("[data-bun-row]"); return b && !b.hidden ? row(esc($("[data-bun-name]").textContent), esc($("[data-bun-amt]").textContent), "disc") : ""; })() + row("التوصيل", esc($("[data-fee]").textContent)) + row("الإجمالي", esc(totTxt), "tot");
        const bt = wrap.querySelector("[data-co3-bartot]"); if (bt) bt.textContent = totTxt;
        const sn = q("[data-ship-note]"), ck = f.querySelector("[name=carrier]:checked");
        if (sn) sn.hidden = !ck || !!(YG && ck.value === YG.id);
      };
      setTimeout(() => { if (f.notes && f.notes.value.trim()) showNote(false); const ci = $("[data-coupon]"); if (ci && ci.value.trim()) showCp(false); co3Mini(); }, 0);
    }
    let coupon = null; // {code, discount} from the server
    const auto = autoDiscount(lines);
    const curDisc = () => (coupon && (!auto || coupon.discount.amount >= auto.amount || coupon.discount.freeShip) ? coupon.discount : auto);
    const showDisc = () => {
      const d = curDisc(), row = $("[data-disc-row]");
      row.hidden = !d;
      if (d) { $("[data-disc-name]").textContent = "🏷 " + (d.code ? `${d.name} (${d.code})` : d.name); $("[data-disc-amt]").textContent = d.freeShip && !d.amount ? "شحن مجاني" : "−" + money(d.amount); }
      // (14/12/2026) «عدّة الملاكم»: حصة الحسم العام من قطع العدّة بتنتقل لسطر العدّة (10% كاملة)
      const bu = d ? bundleCalc(lines, d) : null;
      if (d && bu && bu.part && !(d.freeShip && !d.amount)) { const ra = Math.round((d.amount - bu.part) * 100) / 100; $("[data-disc-amt]").textContent = "−" + money(ra); row.hidden = ra <= 0 && !d.freeShip; }
    };
    $("[data-coupon-apply]").addEventListener("click", async () => {
      const inp = $("[data-coupon]"), msg = $("[data-coupon-msg]"), code = inp.value.trim();
      if (!code) { coupon = null; showDisc(); sync(); msg.textContent = ""; return; }
      msg.textContent = "جاري التحقق…"; msg.className = "";
      try {
        const r = await fetch("/api/coupon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, items: lines.map((l) => ({ id: l.id, qty: l.qty })) }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "الكود مو صالح");
        coupon = { code, discount: j.discount };
        msg.textContent = curDisc() === j.discount ? "✓ انطبق الخصم" : "✓ الكود صالح، بس عندك خصم أحسن منه مطبّق";
        msg.className = "ok";
      } catch (err) { coupon = null; msg.textContent = err.message; msg.className = "bad"; }
      showDisc(); sync();
    });
    // abandoned cart: once a phone number is typed, keep a copy so the store can help finish the order
    let sid = store.get("ko_sid", ""); if (!/^[a-z0-9]{8,32}$/.test(sid)) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); store.set("ko_sid", sid); }
    let cartT, cartSent = "";
    f.addEventListener("input", () => {
      clearTimeout(cartT);
      cartT = setTimeout(() => {
        const v = Object.fromEntries(new FormData(f)), ph = String(v.phone || "").replace(/\D/g, "");
        if (ph.length < 9) return;
        const payload = JSON.stringify({ sid, name: v.fullname || "", phone: v.phone, governorate: v.governorate || "", items: lines.map((l) => ({ id: l.id, opt: l.opt, qty: l.qty })) });
        if (payload === cartSent) return; cartSent = payload;
        fetch("/api/carts", { method: "POST", headers: { "content-type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
      }, 1500);
    });
    const zoneOf = (g) => C.zones.find((z) => z.gov === g);
    const ygOn = () => !!(YG && f.yalla && f.yalla.checked);
    const carrierOpts = (g) => (YG ? others : C.carriers || []).filter((c) => c.govs.some((x) => x.name === g));
    const curCarrier = () => (ygOn() ? YG : (C.carriers || []).find((c) => c.id === (f.querySelector("[name=carrier]:checked") || {}).value));
    const govVal = () => (ygOn() ? ((YG.govs || []).find((x) => x.name === f.governorate.value) || YG.govs[0] || {}).name || f.governorate.value : f.governorate.value);
    const curGov = () => { const c = curCarrier(); return c && c.govs.find((x) => x.name === govVal()); };
    function showQr() {} // the Sham Cash barcode is no longer shown
    function renderPays() {
      const all = S.payments.filter((p) => p.enabled), c = curCarrier();
      const allowed = c && (c.payments || []).length ? all.filter((p) => c.payments.includes(p.id)) : [];
      const list = allowed.length ? allowed : all;
      const prev = (f.querySelector("[name=payment]:checked") || {}).value || saved.payment;
      f.querySelector("[data-pay-field]").dataset.n = list.length;
      f.querySelector("[data-pays]").innerHTML = list.map((p, i) => `<label class="pay-opt"><input type="radio" name="payment" value="${esc(p.id)}" ${(list.some((x) => x.id === prev) ? prev === p.id : i === 0) ? "checked" : ""}><span><b>${esc(p.name)}</b>${p.details ? `<small>${esc(p.details)}</small>` : ""}</span></label>`).join("");
      showQr();
    }
    // a branch = name, then the address, then the phones (written after «📞» in the dashboard)
    const brSplit = (a) => { const m = String(a || "").match(/^(.*?)\s*·?\s*📞\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : [String(a || "").trim(), ""]; };
    const brCard = (b) => { const [ad, tel] = brSplit(b.address); return `<b>${esc(b.name)}</b>${ad ? `<span class="qb-ad">📍 ${esc(ad)}</span>` : ""}${tel ? `<span class="qb-tel">📞 ${telLtr(tel)}</span>` : ""}`; };
    const isArea = (L) => !!L.length && !L.some((b) => /^(فرع|مكتب)/.test(b.name)); // e.g. Masarat: Manbij, Azaz, Al-Bab…
    const openBranches = () => {
      const c = curCarrier(), gv = curGov(), L = (gv && gv.branches) || [];
      if (!c || c.type !== "branch" || L.length < 2) return; // one branch: it's picked for the customer
      const cur = f.branch.value, area = isArea(L);
      openSheet((area ? "اختار منطقتك — " : "اختار الفرع — ") + gv.name, `<p class="sh-sub">${esc(c.name)} · ${area ? "كبسة عالمنطقة يلي بدك تستلم فيها" : "كبسة عالفرع يلي بدك تستلم منه"}</p>${L.length > 7 ? `<input class="qb-q" type="search" placeholder="دوّر على فرع أو منطقة…" data-qb-q>` : ""}<div class="qb-list">${L.map((b) => `<button type="button" class="qb-card${b.name === cur ? " on" : ""}" data-qb-name="${esc(b.name)}">${brCard(b)}</button>`).join("")}</div>`, (body) => {
        body.addEventListener("click", (e) => {
          const x = e.target.closest("[data-qb-name]"); if (!x) return;
          f.branch.value = x.dataset.qbName;
          const fl = f.querySelector("[data-branch-field]"); fl.classList.remove("err"); fl.querySelector(".msg").textContent = "";
          f.branch.dispatchEvent(new Event("change", { bubbles: true }));
          closeSheet();
        });
        const q = body.querySelector("[data-qb-q]");
        if (q) q.addEventListener("input", () => { const t = norm(q.value).trim(); body.querySelectorAll(".qb-card").forEach((el) => (el.hidden = !!t && !norm(el.textContent).includes(t))); q.closest("[data-sheet]")?._chk?.(); });
      });
    };
    f.addEventListener("click", (e) => { if (e.target.closest("[data-branch-pick]")) openBranches(); });
    // يلا غو: الأجرة التقريبية حسب منطقة الزبون أو موقعو (الحساب عالسيرفر من ساحة قدسيا)
    let ygQ = null, ygAreas = null, ygBusy = 0;
    const ygBox = () => f.querySelector("[data-yg-loc]");
    const ygShow = (msg) => {
      const r = f.querySelector("[data-yg-res]"); if (!r) return;
      if (msg) { r.hidden = false; r.className = "yg-res bad"; r.textContent = msg; return; }
      if (!ygQ) { r.hidden = true; return; }
      r.hidden = false; r.className = "yg-res ok"; ygPrev();
      r.innerHTML = `🛵 <b>${esc(ygQ.area)}</b> · حوالي ${ygQ.km} كم<br>أجرة التوصيل: <b>${ygQ.syp.toLocaleString("en-US")} ل.س جديدة تقريباً</b>`;
    };
    // (v570) صاحب المتجر: «بس يحدد الموقع حط خريطة مصغّرة ليشوف الزبون وين موقعو»، والموقع المحفوظ بيستعمل لحالو بكل طلب
    const ygPt = () => (ygQ && ygQ.q && isFinite(+ygQ.q.lat) && isFinite(+ygQ.q.lng) ? { lat: +ygQ.q.lat, lng: +ygQ.q.lng } : null);
    function ygPrev() {
      const pv = f.querySelector("[data-yg-prev]"), box = ygBox(), pt = ygPt();
      locPreview(pv, pt && box && !box.hidden ? pt : null);
      const gb = f.querySelector("[data-yg-gps]"); if (gb) gb.textContent = pt ? "📍 غيّر الموقع (حدّد مكان تاني)" : "📍 حدّد موقعي الحالي على الخريطة";
      addrHint();
    }
    const ygAsk = async (q) => {
      const n = ++ygBusy, r = f.querySelector("[data-yg-res]");
      if (r) { r.hidden = false; r.className = "yg-res"; r.textContent = "عم نحسب أجرة التوصيل…"; }
      try {
        const x = await fetch("/api/yg", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q) });
        const j = await x.json().catch(() => ({}));
        if (n !== ygBusy) return;
        if (!x.ok) { ygQ = null; ygShow(j.error || "ما قدرنا نحسب الأجرة"); ygPrev(); sync(); return; }
        ygQ = { ...j, q }; store.set("ko_yg", q); const b = ygBox(); if (b) { b.classList.remove("err"); b.querySelector(".msg").textContent = ""; }
        if (j.gps) f.querySelector("[data-yg-area]").value = j.area;
        ygShow(); sync();
      } catch { if (n === ygBusy) { ygQ = null; ygShow("ما في نت، جرّب كمان مرة"); } }
    };
    const ygSug = () => {
      const inp = f.querySelector("[data-yg-area]"), box = f.querySelector("[data-yg-sug]"); if (!inp || !box) return;
      const t = norm(inp.value).trim();
      if (!ygAreas || !t) { box.hidden = true; return; }
      const strip = (x) => x.replace(/^(حي|منطقه|بلده|قريه|مدينه|مخيم|ساحه)\s+/, "").split(" ").map((w) => w.replace(/^ال(?=..)/, "")).join("");
      const tt = strip(t);
      const R = [];
      ygAreas.forEach((a, i) => {
        const names = [a[0], ...String(a[1] || "").split("|")].map((x) => strip(norm(x).trim()));
        let sc = 0; for (const x of names) { if (!x) continue; const v = x === tt ? 4 : x.startsWith(tt) ? 3 : tt.length >= 2 && x.includes(tt) ? 1 : 0; if (v > sc) sc = v; }
        if (sc) R.push([sc, a[2], i]);
      });
      R.sort((x, y) => y[0] - x[0] || x[1] - y[1]);
      const L = R.slice(0, 10);
      box.hidden = !L.length;
      box.innerHTML = L.map(([, , i]) => `<button type="button" data-yg-pick="${i}">${esc(ygAreas[i][0])}<small> · ${ygAreas[i][2]} كم</small></button>`).join("");
    };
    const ygLoadAreas = () => { if (ygAreas) return; ygAreas = []; fetch("/api/yg").then((r) => r.json()).then((j) => { ygAreas = j.areas || []; if (document.activeElement === f.querySelector("[data-yg-area]")) ygSug(); }).catch(() => { ygAreas = null; }); };
    // (v552) خريطة يلا غو صارت نفس خريطة «📍 موقعي الحالي» (locMap)، والموقع يلي بيختارو الزبون بينحفظ لطلباتو الجاية
    const ygAt = (l) => { if (document.contains(f)) ygAsk({ lat: l.lat, lng: l.lng }); };
    const ygMap = () => locMap(ygAt, "", ygQ && ygQ.lat ? { lat: ygQ.lat, lng: ygQ.lng } : null);
    f.addEventListener("input", (e) => { if (e.target.matches("[data-yg-area]")) { ygLoadAreas(); ygSug(); if (ygQ && e.target.value.trim() !== ygQ.area) { ygQ = null; ygShow(); sync(); } } });
    f.addEventListener("focusin", (e) => { if (e.target.matches("[data-yg-area]")) ygLoadAreas(); });
    f.addEventListener("click", (e) => {
      const pk = e.target.closest("[data-yg-pick]");
      if (pk) { const a = ygAreas[+pk.dataset.ygPick]; if (!a) return; f.querySelector("[data-yg-area]").value = a[0]; f.querySelector("[data-yg-sug]").hidden = true; ygAsk({ area: a[0], at: [a[3], a[4]] }); return; }
      if (e.target.closest("[data-yg-map]") || e.target.closest("[data-yg-prev]")) { ygMap(); return; }
      if (e.target.closest("[data-yg-gps]")) {
        // (v552) بأي مكان: GPS، وإذا ما زبط (التطبيق أو الإذن) خريطة أو المتصفح (locate)
        locCard(ygAt);
      }
    });
    // (v570) «إذا حاطط الموقع، اكتب تحت العنوان إنو يكتب أقرب مكان مشهور عليه (جامع، مشفى، مدرسة، كنيسة…)»
    function addrHint() {
      const h = f.querySelector("[data-addr-hint]"), inp = f.address; if (!h || !inp) return;
      const has = !!(ygOn() ? ygPt() : locGet());
      h.textContent = has ? "📍 موقعك محدّد عالخريطة. اكتب كمان أقرب مكان مشهور عليك (جامع، مشفى، مدرسة، كنيسة…) ليلاقيك المندوب أسرع." : "إذا بتحب اكتب العنوان أو أقرب نقطة دالة، وإلا منتواصل معك";
      h.classList.toggle("addr-hint-on", has);
      inp.placeholder = has ? "مثلاً: جنب جامع…، مقابل مشفى…، قرب مدرسة…" : "المنطقة، الشارع، البناء، أقرب نقطة دالة";
      if (CO3) { const al = f.querySelector("[data-door] > label"); if (al) al.textContent = has ? "أقرب مكان مشهور لعندك (اختياري)" : "العنوان (اختياري)"; if (has) inp.placeholder = "مثلاً: جنب جامع…، مقابل مشفى…"; }
    }
    // (v552) «📍 موقعي الحالي» للتوصيل لباب البيت (غير يلا غو): بينحفظ بحساب الزبون وبيروح مع الطلب كرابط خريطة
    const locShow = (msg) => {
      const r = f.querySelector("[data-loc-res]"); if (!r) return;
      if (msg) { r.hidden = false; r.className = "loc-res"; r.textContent = msg; return; }
      const l = locGet(), gb = f.querySelector("[data-loc-gps]");
      if (gb) gb.textContent = l ? "📍 حدّد موقعي الحالي من جديد" : "📍 حدّد موقعي الحالي على الخريطة";
      { const pv = f.querySelector("[data-loc-prev]"), box = f.querySelector("[data-loc-box]"); locPreview(pv, l && box && !box.hidden && !box.closest("[hidden]") ? l : null); }
      addrHint();
      r.hidden = !l; if (!l) return;
      r.className = "loc-res ok";
      r.innerHTML = `✅ موقعك محفوظ وبيوصل مع الطلب · <button type="button" class="link-btn" data-loc-clear>شيلو</button>`;
    };
    f.addEventListener("click", (e) => {
      if (e.target.closest("[data-loc-gps]")) { locCard(() => { if (document.contains(f)) locShow(); }); return; }
      if (e.target.closest("[data-loc-prev]")) { locMap(() => { if (document.contains(f)) locShow(); }); return; }
      if (e.target.closest("[data-loc-clear]")) { locClear(); locShow(); }
    });
    // (v552) الشحن على معلوماتي المسجّلة / معلومات جديدة (اسم ورقم المستلم)
    const whoNew = () => (f.querySelector("[name=who]:checked") || {}).value === "new";
    const whoSync = (focus) => { const b = f.querySelector("[data-who-new]"); if (!b) return; b.hidden = !whoNew(); if (focus && whoNew()) setTimeout(() => { try { (f.rname.value.trim() ? f.rphone : f.rname).focus({ preventScroll: true }); } catch {} }, 60); };
    f.addEventListener("change", (e) => { if (e.target.matches("[name=who]")) whoSync(true); });
    f.addEventListener("change", (e) => { if (e.target.matches("[data-yg-area]")) { const v = e.target.value.trim(); if (v && (!ygQ || ygQ.area !== v)) setTimeout(() => { const b = f.querySelector("[data-yg-sug]"); if (b) b.hidden = true; if (!ygQ || ygQ.area !== f.querySelector("[data-yg-area]").value.trim()) ygAsk({ area: f.querySelector("[data-yg-area]").value.trim() }); }, 250); } });
    let lastGov;
    const sync = () => {
      let yg = ygOn(), g = govVal();
      // دمشق وريفها: خيارين جنب بعض (القدموس / يلا غو)، الزبون بيختار وما في شي مختار سلفاً
      const damas = /دمشق/.test(f.governorate.value || ""), twoWay = !!(YG && useCarriers && damas), ygc0 = f.querySelector("[data-yg-card]");
      if (ygc0) ygc0.hidden = true;
      if (f.yalla) { const ck0 = f.querySelector("[name=carrier]:checked"), want = twoWay && !!ck0 && ck0.value === YG.id; if (f.yalla.checked !== want) f.yalla.checked = want; }
      yg = ygOn(); g = govVal(); // (Yalla Go → back to Al-Qadmous: the branch shows again straight away)
      { const s1 = f.querySelector("[data-ship-note]"), s2 = f.querySelector("[data-yg-note]"); if (s1) s1.hidden = !!yg; if (s2) s2.hidden = !yg; }
      let fee = 0, feeTxt = "اختار المحافظة", door = true, ready = !!g;
      if (useCarriers) {
        const opts = carrierOpts(twoWay ? f.governorate.value : g).filter((c) => c !== YG).concat(twoWay ? [YG] : []), box = f.querySelector("[data-carriers]");
        f.querySelector("[data-carrier-field]").hidden = !g || (yg && !twoWay);
        box.classList.toggle("ship2", twoWay);
        const ck = (f.querySelector("[name=carrier]:checked") || {}).value, multi = opts.length > 1, gNew = lastGov !== (twoWay ? f.governorate.value : g);
        lastGov = twoWay ? f.governorate.value : g;
        // a new governorate with two companies (Aleppo: Al-Qadmous / Masarat): the customer picks, nothing is chosen for him
        const prev = twoWay ? (gNew ? "" : ck || "") : multi && gNew ? (saved.governorate === g ? saved.carrier : "") : ck || saved.carrier;
        const places = (c) => { const L = ((c.govs || []).find((x) => x.name === g) || {}).branches || []; return multi && !twoWay && L.length && L.length <= 4 ? `<small class="co-places">📍 ${L.map((b) => esc(String(b.name).replace(/^فرع\s+/, ""))).join("، ")}</small>` : ""; };
        // (v575) سعر كل شركة وموعد الوصول جنب اسمها (بيبيّن بالواجهة الهادية بس). (v861) المدة نفس صفحة «الشحن والدفع» يلي وافق عليها صاحب المتجر
        // [السعر بخانة السعر، أو جملة صغيرة تحت الاسم] — للأغراض التقيلة ما منكتب شي لأن الملاحظة فوق بتقول إنو السعر بيتحدد عند التأكيد
        const carFee = (c) => {
          if (heavyCart) return ["", ""];
          if (!(c === YG || c.type === "door")) return ["", ""]; // (14/12/2026) صاحب المتجر: «لا تكتب جنب القدموس أو مسارات 1 أو 2$، بس تحت عند التوصيل حسب الشركة»
          if (freeOver > 0 && sub >= freeOver) return ["مجاني", ""]; if (c !== YG && String(c.feeText || "").trim()) return [String(c.feeText).trim(), ""]; // (14/12/2026) سعر كنص متل 1-2$
          if (c === YG || c.type === "door") return ygQ ? [FXR > 0 ? money(Math.round((ygQ.syp / FXR) * 100) / 100) : ygQ.syp.toLocaleString("en-US") + " ل.س", ""] : ["", "السعر حسب منطقتك"];
          const gx = (c.govs || []).find((x) => x.name === (twoWay ? f.governorate.value : g));
          const v = gx ? gx.fee ?? flatOf(c) ?? (c.flatFee === undefined && c.id === "qadmous" ? 1 : null) : null;
          return v == null ? ["", "السعر بيتحدد عند التأكيد"] : [v ? money(v) : "مجاني", ""];
        };
        const carRow = (c) => { const [fee, fn] = carFee(c); return { fee: fee ? `<em class="co-car-fee"><bdi>${esc(fee)}</bdi></em>` : "", fn: fn ? `<small class="co-car-eta co-car-fn">${esc(fn)}</small>` : "" }; };
        const isOn = (c, i) => (opts.some((x) => x.id === prev) ? prev === c.id : !twoWay && !multi && i === 0);
        box.innerHTML = opts.map((c, i) => `<label class="pay-opt co-car" data-cid="${esc(c.id)}"><input type="radio" name="carrier" value="${esc(c.id)}" ${isOn(c, i) ? "checked" : ""}><i class="co3-cic" aria-hidden="true">${c === YG || c.type === "door" ? CO3_IC.door : CO3_IC.branch}</i>${carRow(c).fee}<span><i class="co-car-ic" aria-hidden="true">${c === YG || c.type === "door" ? "🛵" : "🚚"}</i><b>${esc(c.name).replace(/\s*(\([^()]{1,24}\))\s*$/, ' <span class="nw">$1</span>')}</b><small class="co-car-eta">${c === YG ? "بيوصلك بنفس اليوم أو تاني يوم" : c.type === "door" ? "توصيل لباب البيت" : /دمشق/.test(f.governorate.value) ? "استلام من الفرع بنفس اليوم أو تاني يوم" : "استلام من الفرع خلال يوم لـ3 أيام"}</small>${carRow(c).fn}${lines.some(isWsL) ? "" : `<small class="co-car-pay">${c === YG || c.type === "door" ? "بتدفع لما تستلم" : "الدفع شام كاش قبل الشحن"}</small>`}${places(c)}${c.note ? `<small>${esc(c.note)}</small>` : ""}</span></label>`).join("") || `<div class="note">ما في شحن لهالمحافظة حالياً</div>`;
        if (twoWay && f.yalla) { const ck1 = f.querySelector("[name=carrier]:checked"), want = !!ck1 && ck1.value === YG.id; if (f.yalla.checked !== want) { f.yalla.checked = want; return sync(); } }
        const c = curCarrier(), gv = curGov();
        door = !!c && c.type === "door"; // (no company picked yet: no address box)
        const bf = f.querySelector("[data-branch-field]");
        const noBr = !!(c && c.type === "branch" && gv && !(gv.branches || []).length); // e.g. Al-Awda, Masarat: the shop confirms the pick-up place
        bf.hidden = yg || !c || c.type !== "branch" || noBr;
        const area = isArea((gv && gv.branches) || []);
        { const bl = f.querySelector("[data-branch-label]"); if (bl && c) bl.textContent = area ? "وين بدك تستلم؟" : /القدموس/.test(c.name) ? "فرع القدموس للشحن" : "فرع " + c.name; }
        if (c && c.type === "branch" && gv) {
          const sel = f.branch, prevB = sel.value || saved.branch;
          sel.innerHTML = `<option value="">اختار الفرع</option>` + (gv.branches || []).map((b) => `<option value="${esc(b.name)}" ${prevB === b.name ? "selected" : ""}>${esc(b.name)}</option>`).join("");
          const one = (gv.branches || []).length === 1;
          if (one) sel.value = gv.branches[0].name; // the only branch in this governorate: no need to ask
          const b = (gv.branches || []).find((x) => x.name === sel.value), pk = f.querySelector("[data-branch-pick]");
          pk.classList.toggle("on", !!b); pk.classList.toggle("one", one);
          pk.innerHTML = b ? `<span class="qb-in">${brCard(b)}</span>${one ? "" : `<span class="qb-chg">تغيير</span>`}` : `<span class="qb-ph">📍 ${area ? "اختار المنطقة يلي بدك تستلم فيها" : "اختار الفرع يلي بدك تستلم منه"}</span><span class="qb-chg">اختار</span>`;
        }
        ready = !!gv;
        const gfee = gv ? gv.fee ?? flatOf(c) ?? (c && c.flatFee === undefined && c.id === "qadmous" ? 1 : null) : null;
        if (gv) { if (heavyCart) feeTxt = "بيتحدد عند التأكيد"; else if (freeOver > 0 && sub >= freeOver) feeTxt = "مجاني"; else if (c && c !== YG && String(c.feeText || "").trim()) feeTxt = String(c.feeText).trim(); else if (gfee == null) feeTxt = "بيتحدد عند التأكيد"; else { fee = gfee; feeTxt = gfee ? money(gfee) : "مجاني"; } }
        else if (g) feeTxt = "اختار طريقة الشحن";
      } else {
        const z = zoneOf(g); door = !z || z.method === "door";
        f.querySelector("[data-qadmous]").hidden = !z || z.method !== "qadmous";
        if (z) { if (freeOver > 0 && sub >= freeOver) feeTxt = "مجاني"; else if (z.fee == null) feeTxt = "بيتحدد عند التأكيد"; else { fee = z.fee; feeTxt = z.fee ? money(z.fee) : "مجاني"; } }
      }
      { const yb = ygBox(); if (yb) yb.hidden = !yg; if (yg) ygLoadAreas(); if (YG) ygPrev(); }
      { const lb = f.querySelector("[data-loc-box]"); if (lb) lb.hidden = !!yg; } // يلا غو إلو أزرار الموقع تبعو
      if (yg && !ygQ && !ygBusy) { const sl = locGet(), lq = store.get("ko_yg", null) || (sl ? { lat: sl.lat, lng: sl.lng } : null); if (lq && (lq.area || lq.lat)) { if (lq.area) f.querySelector("[data-yg-area]").value = lq.area; ygAsk(lq); } }
      if (yg && ready) {
        if (heavyCart) feeTxt = "بيتحدد عند التأكيد";
        else if (freeOver > 0 && sub >= freeOver) { fee = 0; feeTxt = "مجاني"; }
        else if (!ygQ) { fee = 0; feeTxt = "حدد منطقتك"; }
        else if (FXR > 0) { fee = Math.round((ygQ.syp / FXR) * 100) / 100; feeTxt = curMode() === "syp" ? `${ygQ.syp.toLocaleString("en-US")} ${cuUnit()} تقريباً` : `${money(fee)} (${ygQ.syp.toLocaleString("en-US")} ل.س) تقريباً`; }
        else { fee = 0; feeTxt = `${ygQ.syp.toLocaleString("en-US")} ل.س تقريباً`; }
      }
      f.querySelector("[data-door]").hidden = !g || !door;
      locShow(); // (v553) معاينة الخريطة بس لما خانة العنوان ظاهرة
      if (ready) renderPays();
      const pf = f.querySelector("[data-pay-field]"), many = +(pf.dataset.n || 0) > 1;
      pf.hidden = f.querySelector("[data-pay-title]").hidden = true; void many; // no payment question: the shop confirms on WhatsApp
      const ygc = f.querySelector("[data-yg-card]"); if (ygc) ygc.classList.toggle("on", yg);
      const d = curDisc();
      if (d && d.freeShip && ready && !heavyCart) { fee = 0; feeTxt = "مجاني 🎉"; }
      const hn = f.querySelector("[data-heavy-note]"); if (hn) hn.hidden = !(heavyCart && ready);
      showDisc(); const bu = bundleCalc(lines, d), brow = $("[data-bun-row]"); if (brow) { brow.hidden = !bu; if (bu) { $("[data-bun-name]").textContent = `🎁 ${bu.name} (حسم ${bu.pct}%)`; $("[data-bun-amt]").textContent = "−" + money(bu.full); } } // (14/12/2026) الباقات: 10% كاملة عالعدّة
      const after = Math.max(0, sub - (d ? d.amount : 0) - (bu ? bu.amount : 0)), TX = S.tax || {};
      const taxAmt = TX.on && +TX.rate > 0 ? Math.round((TX.mode === "included" ? (after * TX.rate) / (100 + +TX.rate) : (after * TX.rate) / 100) * 100) / 100 : 0;
      const tr = $("[data-tax-row]"); if (tr) { tr.hidden = !taxAmt; $("[data-tax-name]").textContent = `${TX.label || "الضريبة"} (${TX.rate}%${TX.mode === "included" ? " ضمن السعر" : ""})`; $("[data-tax-amt]").textContent = money(taxAmt); }
      const tot = after + (TX.mode === "included" ? 0 : taxAmt) + fee;
      $("[data-fee]").textContent = feeTxt;
      const known = ready && fee > 0;
      $("[data-total]").innerHTML = known ? `${money(tot)}<small class="tot-split">${money(tot - fee)} + ${money(fee)} توصيل</small>` : money(tot);
      { const pb = f.querySelector("[data-co-pay]"), c = curCarrier(), k = !c || !ready ? "" : lines.some(isWsL) ? "ws" : c === YG || c.type === "door" ? "door" : "ship"; pb.hidden = !k; if (k && pb.dataset.k !== k) { pb.dataset.k = k; pb.innerHTML = `<i>${PAY_IC}</i><span><b>${PAYT[k][0]}</b><small>${PAYT[k][1]}</small></span>`; } }
      if (!$("[data-submit]").disabled) $("[data-submit]").textContent = `تأكيد الطلب · \u2068${money(tot)}\u2069`; // (v844) \u2068: إشارة الدولار بتضل قبل الرقم
      co3Mini();
    };
    f.addEventListener("change", (e) => {
      if (e.target.matches("[name=governorate],[name=carrier],[name=branch],[name=yalla]")) sync();
      // (Damascus: the customer first picks Al-Qadmous or Yalla Go, then the list comes)
      if (e.target.matches("[name=governorate],[name=carrier]")) { const bf = f.querySelector("[data-branch-field]"), two = e.target.name === "governorate" && f.querySelector("[data-carriers].ship2"); if (bf && !bf.hidden && !f.branch.value && !two) setTimeout(openBranches, 200); }
      if (e.target.matches("[name=payment]")) showQr();
    });
    showDisc(); sync(); locShow(); whoSync(false);
    // (v570) صاحب المتجر: «إذا حطّيت محافظة وكتبت معلوماتي وعملت تحديث، لا تحذف شي وأنا عم كمّل الطلب».
    // مسودة الطلب بتنحفظ بالجهاز (6 ساعات) مع كل كتابة/اختيار، وبترجع لحالها إذا انعادت الصفحة. بتنمسح بعد ما ينبعت الطلب
    const DK = "ko_co_draft";
    const draftSave = () => {
      try {
        const v = { t: Date.now(), gov: f.governorate.value, who: (f.querySelector("[name=who]:checked") || {}).value || "me", rname: f.rname ? f.rname.value : "", rphone: f.rphone ? f.rphone.value : "",
          carrier: (f.querySelector("[name=carrier]:checked") || {}).value || "", branch: f.branch ? f.branch.value : "", address: f.address ? f.address.value : "", notes: f.notes ? f.notes.value : "",
          yga: (f.querySelector("[data-yg-area]") || {}).value || "", coupon: ($("[data-coupon]") || {}).value || "" };
        localStorage.setItem(DK, JSON.stringify(v));
      } catch (e) {}
    };
    let draftT = 0; const draftLater = () => { clearTimeout(draftT); draftT = setTimeout(draftSave, 250); };
    f.addEventListener("input", draftLater); f.addEventListener("change", draftLater); $("[data-coupon]") && $("[data-coupon]").addEventListener("input", draftLater);
    {
      let d = null; try { d = JSON.parse(localStorage.getItem(DK) || "null"); } catch (e) {}
      if (d && Date.now() - (+d.t || 0) < 6 * 3600e3) {
        try {
          if (d.who === "new") { const r = f.querySelector("[name=who][value=new]"); if (r) { r.checked = true; whoSync(false); } }
          if (d.rname && f.rname) f.rname.value = d.rname; if (d.rphone && f.rphone) f.rphone.value = d.rphone;
          if (d.address && f.address) f.address.value = d.address; if (d.notes && f.notes) f.notes.value = d.notes;
          if (d.coupon && $("[data-coupon]")) $("[data-coupon]").value = d.coupon;
          if (d.gov && [...f.governorate.options].some((o) => o.value === d.gov)) { f.governorate.value = d.gov; sync(); }
          if (d.carrier) { const r = f.querySelector(`[name=carrier][value="${CSS.escape(d.carrier)}"]`); if (r && !r.checked) { r.checked = true; sync(); } }
          if (d.branch && f.branch && [...f.branch.options].some((o) => o.value === d.branch)) { f.branch.value = d.branch; sync(); }
          if (d.yga && ygOn() && !ygQ) { const ya = f.querySelector("[data-yg-area]"); if (ya && !ya.value) ya.value = d.yga; }
          locShow();
        } catch (e) {}
      }
    }
    // (v570) «💾 احفظ هالمعلومات»: اسم ورقم المستلم بينحفظو للطلبات الجاية (بلا ما يبعت الطلب)
    f.addEventListener("click", (e) => {
      const b = e.target.closest("[data-who-save]"); if (!b) return;
      const out = f.querySelector("[data-who-saved]"), rn = String(f.rname.value || "").trim().replace(/\s+/g, " "), rp = coPh(f.rphone.value);
      const bad = (el, m) => { const fl = el.closest(".field"); if (fl) { fl.classList.add("err"); fl.querySelector(".msg").textContent = m; } };
      let ok = true;
      if (rn.split(" ").filter((w) => w.length > 1).length < 3) { bad(f.rname, "اكتب اسم المستلم الثلاثي متل الهوية"); ok = false; }
      else if (!/^[\u0600-\u06FF\s]+$/.test(rn)) { bad(f.rname, "اكتب الاسم بالعربي (متل الهوية)"); ok = false; }
      if (!/^(09\d{8}|\+[1-9]\d{9,14})$/.test(rp)) { bad(f.rphone, String(f.rphone.value || "").trim() ? "رقم الموبايل مو صحيح (09xxxxxxxx أو مع رمز الدولة)" : "اكتب رقم موبايل المستلم"); ok = false; }
      if (!ok) { if (out) out.textContent = ""; return; }
      const c0 = store.get("ko_customer", {}) || {}; c0.recv = { name: rn, phone: rp }; store.set("ko_customer", c0);
      if (out) { out.textContent = "✅ انحفظت، بتلاقيها جاهزة بالطلب الجاي"; out.className = "ok"; }
      toast("✅ انحفظت معلومات المستلم");
    });
    { // (v552) رجع من المتصفح (موقعي الحالي من التطبيق) والصفحة انعادت: منجيب الموقع مرة وحدة
      let lc = ""; try { lc = sessionStorage.getItem("ko_locc") || ""; } catch (e) {}
      const A1 = acct();
      if (lc && A1 && !LOCP) fetch("/api/acct/loc-wait", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + A1.token }, body: JSON.stringify({ c: lc }) }).then((r) => r.json()).then((j) => {
        if (j && (j.loc || j.gone)) { try { sessionStorage.removeItem("ko_locc"); } catch (e) {} }
        if (j && j.loc && locOk(j.loc)) { locSave(j.loc, false); if (document.contains(f)) { locShow(); if (ygOn() && !ygQ) ygAsk({ lat: +j.loc.lat, lng: +j.loc.lng }); } }
      }).catch(() => {});
    }
    f.addEventListener("input", (e) => { const fl = e.target.closest(".field.err"); if (fl) { fl.classList.remove("err"); fl.querySelector(".msg").textContent = ""; } });
    app.onclick = null; app.onchange = null;
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); fnEv("sub", "", 1);
      f.querySelectorAll(".field").forEach((x) => { x.classList.remove("err"); const m = x.querySelector(".msg"); if (m) m.textContent = ""; });
      const v = Object.fromEntries(new FormData(f));
      v.name = String(v.fullname || "").trim().replace(/\s+/g, " ");
      if (ygOn()) { v.governorate = govVal(); v.carrier = YG.id; v.branch = ""; }
      const c = curCarrier();
      const door = useCarriers ? !!c && c.type === "door" : (zoneOf(v.governorate) || {}).method === "door";
      const errs = {};
      if (v.name.split(" ").filter(Boolean).length < 3) errs.fullname = "اكتب اسمك الثلاثي كما في الهوية";
      const digits = (v.phone || "").replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 13) errs.phone = digits ? "رقم الموبايل مو صحيح" : "اكتب رقم الموبايل";
      const em = "";
      if (!v.governorate) errs.governorate = "اختار المحافظة";
      else if (useCarriers && !c) errs.carrier = "اختار طريقة الشحن";
      else if (useCarriers && c.type === "branch" && !v.branch && ((c.govs || []).find((x) => x.name === v.governorate) || {}).branches?.length) errs.branch = isArea(((c.govs || []).find((x) => x.name === v.governorate) || {}).branches) ? "اختار المنطقة" : "اختار الفرع";
      if (!useCarriers && v.governorate && !door && (v.center || "").trim().length < 3) errs.center = "اكتب اسم مركز القدموس";
      if (ygOn() && !ygQ) errs.yg = "اكتب منطقتك واختارها من القائمة، أو حدد موقعك";
      // (v552) معلومات جديدة: اسم ورقم المستلم. وإذا معلومات الحساب ناقصة (حسابات قديمة)، منطلب معلومات المستلم بدالها
      if (!whoNew() && (errs.fullname || errs.phone)) { const nw0 = f.querySelector("[name=who][value=new]"); if (nw0) { nw0.checked = true; whoSync(false); } }
      const nw = whoNew(); let rn = "", rp = "";
      if (nw) {
        delete errs.fullname; delete errs.phone;
        rn = String(v.rname || "").trim().replace(/\s+/g, " "); rp = coPh(v.rphone);
        if (rn.split(" ").filter((w) => w.length > 1).length < 3) errs.rname = "اكتب اسم المستلم الثلاثي متل الهوية";
        else if (!/^[؀-ۿ\s]+$/.test(rn)) errs.rname = "اكتب الاسم بالعربي (متل الهوية)";
        if (!/^(09\d{8}|\+[1-9]\d{9,14})$/.test(rp)) errs.rphone = String(v.rphone || "").trim() ? "رقم الموبايل مو صحيح (09xxxxxxxx أو مع رمز الدولة)" : "اكتب رقم موبايل المستلم";
      }
      if (Object.keys(errs).length) {
        for (const k of Object.keys(errs)) fnEv("bad", k, 1);
        for (const [k, m] of Object.entries(errs)) {
          const el = k === "payment" ? f.querySelector("[data-pays]") : k === "carrier" ? f.querySelector("[data-carriers]") : k === "yg" ? f.querySelector("[data-yg-area]") : f[k];
          const fl = el && el.closest && el.closest(".field"); if (fl) { fl.classList.add("err"); fl.querySelector(".msg").textContent = m; }
        }
        const first = f.querySelector(".field.err input:not([hidden]), .field.err select:not([hidden])");
        if (errs.branch && Object.keys(errs).length === 1) { f.querySelector("[data-branch-field]").scrollIntoView({ block: "center", behavior: "smooth" }); openBranches(); return; }
        if (first) first.focus(); return;
      }
      if (numPend() && !f.dataset.numOk) { numSheet(() => { f.dataset.numOk = "1"; f.requestSubmit(); }, true); return; } // (v843) الحساب «غير مؤكد»
      { const old = store.get("ko_customer", {}) || {}; store.set("ko_customer", { ...old, name: v.name, yalla: ygOn(), phone: v.phone, email: v.email, altPhone: v.altPhone, postal: v.postal, governorate: v.governorate, address: v.address, center: v.center, carrier: v.carrier, branch: v.branch, payment: v.payment, ...(nw ? { recv: { name: rn, phone: rp } } : {}) }); } // (v552) الموقع (loc) والمستلم الأخير بيضلّو محفوظين
      const btn = $("[data-submit]"); btn.disabled = true; btn.textContent = "جاري الإرسال…";
      const myLoc = door ? locGet() : null;
      const body = {
        customer: { name: v.name.trim(), phone: (v.phone || "").trim(), email: em, altPhone: (v.altPhone || "").trim(), postal: (v.postal || "").trim(), governorate: v.governorate, address: door ? (v.address || "").trim() : "", center: door ? "" : (v.center || "").trim(), notes: (v.notes || "").trim() },
        ...(nw ? { recv: { name: rn, phone: rp } } : {}), ...(myLoc ? { loc: myLoc } : {}),
        carrier: v.carrier || "", branch: v.branch || "", payment: v.payment, sid, yg: ygOn() && ygQ ? (ygQ.gps ? { lat: ygQ.lat, lng: ygQ.lng } : { area: ygQ.area, at: ygQ.at }) : undefined, cur: FXR > 0 ? curMode() : "usd",
        coupon: coupon && curDisc() === coupon.discount ? coupon.code : "",
        nui: nui(), // (14/12/2026) معاينة صاحب المتجر: السيرفر بيطبّق الباقات بس إذا هو شايفها
        items: lines.map((l) => ({ id: l.id, opt: l.opt, qty: l.qty, ...(l.ws ? { c: l.ws.c, s: l.ws.s } : {}) }))
      };
      { // (v844) رقم لهالسلة: نفس السلة ونفس التوصيل = نفس الرقم لحتى يوصل الطلب، فالسيرفر ما بيعملو مرتين مهما انبعت
        const sg = JSON.stringify([body.items, body.customer, body.recv, body.carrier, body.branch, body.yg && body.yg.area, body.coupon]); let h = 5381; for (let i = 0; i < sg.length; i++) h = ((h * 33) ^ sg.charCodeAt(i)) >>> 0;
        const s = h.toString(36) + "." + sg.length, o = store.get("ko_rid", null);
        if (o && o.s === s && Date.now() - o.at < 864e5 && /^[a-f0-9]{24}$/.test(o.id)) body.rid = o.id;
        else { body.rid = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join(""); store.set("ko_rid", { id: body.rid, s, at: Date.now() }); }
      }
      const net = f.querySelector("[data-co-net]"); net.hidden = true;
      const send = async () => { // النت ضعيف؟ منعيد المحاولة لحالنا بنفس الرقم قبل ما نقول للزبون شي
        for (let k = 0; ; k++) {
          let r = null; const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
          try { r = await fetch("/api/orders", { method: "POST", signal: ac.signal, headers: { "content-type": "application/json", authorization: "Bearer " + ((acct() || {}).token || "") }, body: JSON.stringify(body) }); } catch { r = null; } finally { clearTimeout(t); }
          if (r && r.status < 500) return r;
          if (k >= 3) { if (r) return r; const e = new Error("net"); e.net = 1; throw e; }
          btn.textContent = k ? "لسا عم نحاول…" : "النت ضعيف، عم نتأكّد إذا وصل طلبك…";
          await new Promise((z) => setTimeout(z, [1200, 3000, 6000][k]));
        }
      };
      try {
        const r = await send();
        const j = await r.json().catch(() => ({}));
        if (r.status === 401 && j.needLogin) { fnEv("fail", "انتهت الجلسة وطلبنا يدخل من جديد"); if (j.logout || !acct()) acctOut(); authView(() => checkout(), "انتهت جلستك، ادخل على حسابك من جديد لتكمّل الطلب.", "login"); return; }
        if (j.needId) { fnEv("fail", "الاسم لسا ما تأكّد"); btn.disabled = false; btn.textContent = "تأكيد الطلب"; idRefresh(); return; } // (v829) حسابو انقفل لحتى يتأكّد اسمو
        if (!r.ok) throw new Error(j.error || "صار خطأ");
        { const sentK = new Set(lines.map((l) => cartKey(l.id, l.opt))); cart = cart.filter((l) => !sentK.has(cartKey(l.id, l.opt))); } // بس السلة يلي انطلبت
        if (cart.length) setCartMode(cart.some(isWsL) ? "w" : "r");
        try { localStorage.removeItem("ko_rid"); } catch (e) {}
        saveCart(); store.set("ko_sid", ""); clearTimeout(draftT); try { localStorage.removeItem("ko_co_draft"); } catch (e) {} // (v570) الطلب انبعت: المسودة خلصت
        store.set("ko_last_order", j.order);
        if (j.shot) cartShot(j.order, j.shot).catch(() => {});
        pixel("Purchase", { value: j.order.total, currency: "USD" }); fnEv("ok");
        store.set("ko_orders", [{ id: j.order.id, phone: body.customer.phone, at: j.order.createdAt, total: j.order.total, n: j.order.items.reduce((a, i) => a + i.qty, 0) }, ...store.get("ko_orders", [])].slice(0, 20));
        navTo("#/done/" + encodeURIComponent(j.order.id));
      } catch (err) {
        btn.disabled = false; sync(); fnEv("fail", err && err.message);
        if (err && err.net) { net.innerHTML = `<b>ما قدرنا نتأكّد إنو طلبك وصل، النت عم يقطع.</b> لا تعيدو من الأول: بس يتحسّن النت اكبس «تأكيد الطلب» مرة تانية، وبيضل طلب واحد.`; net.hidden = false; net.scrollIntoView({ block: "center" }); return; }
        toast("ما قدرنا نرسل الطلب: " + esc(err.message) + ` — <a target="_blank" href="https://wa.me/${C.whatsapp}">اطلب على واتساب</a>`);
      }
    });
  }

  // the order in the currency the customer saw when ordering
  const oMoney = (o) => (n) => (o && o.display && o.display.cur === "syp" && o.display.rate > 0 ? `${Math.round(Number(n) * o.display.rate).toLocaleString(LAY.price === "arabic" ? "ar-SY" : "en-US")} ل.س جديدة` : `$${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`);
  function orderBox(o) {
    const m = oMoney(o), fee = o.delivery ? o.delivery.fee : o.fee, disc = o.discount;
    const sub = fee == null ? o.total : o.total - (fee || 0);
    return `<div class="ob">
      <div class="ob-items">${o.items.map((i) => `<a class="ob-i" href="#/p/${encodeURIComponent(i.id)}"><img src="${esc(img(i.image))}" alt="" loading="lazy"><span class="ob-n">${esc(i.name)}${i.om ? `<small>الأساسي: <bdi dir="ltr">${esc(i.om)}</bdi></small>` : ""}${i.opt ? `<small>${esc(i.opt)}</small>` : ""}</span><span class="ob-q">× ${i.qty}</span><b>${m(i.price * i.qty)}</b></a>`).join("")}</div>
      ${disc && disc.amount > 0 ? `<div class="ob-r disc"><span>🏷 الحسم: ${esc(disc.name)}</span><b>−${m(disc.amount)}</b></div>` : ""}${o.bundle ? `<div class="ob-r disc"><span>🎁 ${esc(o.bundle.name)}${o.bundle.pct ? ` (حسم ${o.bundle.pct}%)` : ""}</span><b>−${m(o.bundle.amount)}</b></div>` : ""}
      <div class="ob-r"><span>المجموع (بدون توصيل)</span><b>${m(sub)}</b></div>
      <div class="ob-r sub"><span>التوصيل</span><span>${fee == null ? (o.delivery && o.delivery.feeText ? esc(o.delivery.feeText) + " (بيتأكد مع الطلب)" : "بيتحدد عند التأكيد") : fee === 0 ? "مجاني" : m(fee)}</span></div>
      <div class="ob-r tot"><span>الإجمالي</span><b>${m(o.total)}${fee > 0 ? `<small class="tot-split">${m(sub)} + ${m(fee)} توصيل</small>` : ""}</b></div>
    </div>`;
  }
  // A picture of the order, like the «done» page, for the shop's Telegram. Drawn here (the browser writes Arabic
  // properly), the server only forwards it, once, with the one-time key it gave this order.
  async function cartShot(o, key) {
    const load = (src) => new Promise((res) => {
      const im = new Image(), t = setTimeout(() => res(null), 6000);
      im.onload = () => { clearTimeout(t); res(im); }; im.onerror = () => { clearTimeout(t); res(null); }; im.src = src;
    });
    const thumbs = await Promise.all(o.items.map((it, i) => !it.image ? null
      : load(LOCAL_IMG.test(it.image) ? imgW(it.image, 240) : `/api/order-thumb?id=${encodeURIComponent(o.id)}&i=${i}`)));
    try { if (document.fonts) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2000))]); } catch {}
    const m = oMoney(o), dl = o.delivery || {}, fee = dl.fee, disc = o.discount, sub = fee == null ? o.total : o.total - (fee || 0);
    const W = 600, P = 16, X = 2, R = W - P, L = P, F = getComputedStyle(document.body).fontFamily || "sans-serif";
    const cv = document.createElement("canvas"), c = cv.getContext("2d");
    const font = (px, b) => { c.font = `${b ? "700" : "400"} ${px}px ${F}`; };
    const fit = (t, w) => { t = String(t || ""); if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + "…").width > w) t = t.slice(0, -1); return t + "…"; };
    const wrap = (t, w, max) => { const out = []; let line = ""; for (const wd of String(t || "").split(/\s+/)) { const nx = line ? line + " " + wd : wd; if (line && c.measureText(nx).width > w) { out.push(line); line = wd; } else line = nx; } if (line) out.push(line); return out.length > max ? [...out.slice(0, max - 1), fit(out.slice(max - 1).join(" "), w)] : out; };
    const ship = [dl.carrier ? "الشحن: " + dl.carrier : "", dl.branch ? "الفرع: " + dl.branch + (dl.branchAddress ? " — " + dl.branchAddress : "") : ""].filter(Boolean);
    font(14, true); const shipLines = ship.flatMap((t, i) => (i ? (font(14), wrap(t, R - L - 28, 3)) : [t]));
    const rowH = 56, rows = [disc && disc.amount > 0 ? 1 : 0, o.bundle ? 1 : 0, 1, 1].reduce((a, b) => a + b, 0);
    const cardH = 12 + o.items.length * rowH + rows * 34 + 50 + 8;
    const H = P + 40 + cardH + 24 + 26 + 54 + (shipLines.length ? 20 + shipLines.length * 24 + 24 : 0) + P;
    cv.width = W * X; cv.height = H * X; c.scale(X, X); c.direction = "rtl"; c.textBaseline = "middle";
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const txt = (t, x, y, al, col) => { c.textAlign = al; c.fillStyle = col || "#111"; c.fillText(t, x, y); };
    const dash = (y) => { c.save(); c.strokeStyle = "#e3e3e3"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(L + 12, y); c.lineTo(R - 12, y); c.stroke(); c.restore(); };
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    // header: the shop, the order number, the time
    let y = P + 20;
    font(20, true); txt(`طلب ${o.id}`, R, y, "right");
    font(13); txt(new Date(o.createdAt || Date.now()).toLocaleString("ar-SY", { dateStyle: "short", timeStyle: "short" }), L, y, "left", "#777");
    y += 20;
    // the card: products, discount, totals
    const top = y; rr(L, top, R - L, cardH, 14); c.fillStyle = "#f7f7f7"; c.fill(); c.strokeStyle = "#e2e2e2"; c.lineWidth = 1; c.stroke();
    y = top + 12;
    // price column as wide as the widest price (pounds are longer than dollars), then the quantity, then the name
    font(15, true); const pw = Math.max(...o.items.map((it) => c.measureText(m(it.price * it.qty)).width));
    font(14); const qx = L + 12 + pw + 18 + c.measureText("× 99").width;
    o.items.forEach((it, i) => {
      const cy = y + rowH / 2, tx = R - 12, im = thumbs[i];
      c.save(); rr(tx - 42, cy - 21, 42, 42, 8); c.fillStyle = "#fff"; c.fill(); c.clip();
      if (im) { const s = Math.max(42 / im.naturalWidth, 42 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; try { c.drawImage(im, tx - 21 - w / 2, cy - h / 2, w, h); } catch {} }
      c.restore();
      font(15, true); txt(`${m(it.price * it.qty)}`, L + 12, cy, "left");
      font(14); txt(`× ${it.qty}`, qx, cy, "right", "#777");
      const nw = tx - 42 - 12 - (qx + 14);
      if (it.opt) { font(15); txt(fit(it.name, nw), tx - 54, cy - 9, "right"); font(12); txt(fit(it.opt, nw), tx - 54, cy + 11, "right", "#777"); }
      else { font(15); txt(fit(it.name, nw), tx - 54, cy, "right"); }
      y += rowH;
    });
    const line = (a, b, opt = {}) => { dash(y); const cy = y + 17; font(opt.px || 14, opt.bold); txt(a, R - 12, cy, "right", opt.col); font(opt.px || 14, opt.boldVal !== false); txt(b, L + 12, cy, "left", opt.col); y += 34; };
    if (disc && disc.amount > 0) line("🏷 الحسم: " + disc.name, "−" + m(disc.amount), { col: "#16a34a" });
    if (o.bundle) line("🎁 " + o.bundle.name + (o.bundle.pct ? ` (حسم ${o.bundle.pct}%)` : ""), "−" + m(o.bundle.amount), { col: "#16a34a" });
    line("المجموع (بدون توصيل)", m(sub));
    line("التوصيل", fee == null ? (dl.feeText ? dl.feeText + " (بيتأكد مع الطلب)" : "بيتحدد عند التأكيد") : fee === 0 ? "مجاني" : m(fee), { col: "#777", px: 13, boldVal: false });
    dash(y); font(18, true); txt("الإجمالي", R - 12, y + 25, "right"); txt(m(o.total), L + 12, y + 25, "left");
    y = top + cardH + 24;
    // the order number, like on the page
    font(14); txt("رقم الطلب", W / 2, y + 6, "center", "#333"); y += 26;
    font(24, true); const nw2 = c.measureText(o.id).width + 36;
    rr(W / 2 - nw2 / 2, y, nw2, 44, 10); c.fillStyle = "#efefef"; c.fill(); txt(o.id, W / 2, y + 23, "center"); y += 54;
    // shipping company and branch
    if (shipLines.length) {
      y += 20; const bh = shipLines.length * 24 + 16;
      rr(L, y - 8, R - L, bh, 12); c.fillStyle = "#f1f1f1"; c.fill();
      shipLines.forEach((t, i) => { font(14, i === 0); txt(t, R - 14, y + 12 + i * 24, "right"); });
    }
    const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.9));
    if (!blob) return;
    await fetch(`/api/orders/${encodeURIComponent(o.id)}/shot?k=${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "image/jpeg" }, body: blob });
  }
  function done(id) {
    if (window.KOMedia) KOMedia.sfx("success");
    const o0 = store.get("ko_last_order", null), o = o0 && o0.id === id ? o0 : null;
    const m = oMoney(o);
    const msg = o
      ? `مرحبا، عملت طلب من الموقع رقم ${o.id}\n` + o.items.map((i) => `- ${i.name}${i.opt ? " (" + i.opt + ")" : ""} × ${i.qty}`).join("\n") + `${o.discount ? `\nالحسم: ${o.discount.name}` : ""}\nالمجموع بدون توصيل: ${m(o.delivery && o.delivery.fee ? o.total - o.delivery.fee : o.total)}\nالاسم: ${o.customer.name}${o.recv ? `\nالشحن باسم: ${o.recv.name} · ${o.recv.phone}` : ""}`
      : `مرحبا، عملت طلب من الموقع رقم ${id}`;
    app.innerHTML = `<div class="done">
      ${o ? orderBox(o) : ""}
      <div class="ok">✓</div><h1>تم إرسال طلبك</h1><p class="done-msg">سوف نتواصل معك في أسرع وقت ممكن على واتساب</p>
      <div>رقم الطلب</div><div class="order-no">${esc(id)}</div>
      ${o && o.delivery && o.delivery.carrier ? `<div class="pay-info"><b>الشحن: ${esc(o.delivery.carrier)}</b>${o.delivery.branch ? `\nالفرع: ${esc(o.delivery.branch)}${o.delivery.branchAddress ? " — " + telLtr(o.delivery.branchAddress) : ""}` : ""}</div>` : ""}
      ${o && o.recv ? `<div class="pay-info"><b>📦 الشحن باسم: ${esc(o.recv.name)}</b> · <bdi dir="ltr">${esc(o.recv.phone)}</bdi></div>` : ""}
      ${o && o.loc ? `<div class="pay-info">📍 موقعك وصلنا مع الطلب</div>` : ""}
      ${o && o.payment && o.payment.v ? `<div class="pay-info"><b>${esc(/^الدفع/.test(o.payment.name) ? o.payment.name : "الدفع: " + o.payment.name)}</b>\n${esc(o.payment.details)}</div>` : ""}
      <div class="buy-row" style="justify-content:center"><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}">أرسل الطلب على واتساب</a></div>
      <p class="hint" style="margin-top:16px">بعد ما يوصلك طلبك، رأيك بيفرق معنا كتير: <a href="/review" target="_blank" rel="noopener"><b>قيّمنا على جوجل ⭐</b></a></p></div>`;
    app.onclick = null; app.onchange = null;
  }
  // #/o/ID — what was ordered (the link inside the Telegram message); no personal data
  function orderPage(id) {
    app.innerHTML = '<div class="loading">جاري التحميل…</div>';
    fetch("/api/order-items?id=" + encodeURIComponent(id)).then((r) => r.json()).then((o) => {
      if (!o || !o.items) { app.innerHTML = `<div class="empty"><b>الطلب مو موجود</b></div>`; return; }
      app.innerHTML = `<div class="done"><h1>الطلب ${esc(o.id)}</h1><small class="hint">${new Date(o.createdAt).toLocaleString("ar-SY")}</small>${orderBox(o)}</div>`;
    }).catch(() => { app.innerHTML = `<div class="empty"><b>تعذّر تحميل الطلب</b></div>`; });
  }


  // ---------- search: forgiving (typos, Syrian spellings, Arabic ↔ English brand names) ----------
  // letters people often swap when typing: folded together only for the «close enough» match
  const FOLD = { "ث": "س", "ص": "س", "ذ": "ز", "ظ": "ز", "ض": "د", "ط": "ت", "ق": "ك", "ء": "", "ـ": "" };
  const sxNorm = (x) => norm(x).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const sxFold = (w) => w.replace(/[ثصذظضطقءـ]/g, (c) => FOLD[c]).replace(/(.)\1+/g, "$1");
  const sxBare = (w) => (w.length > 4 ? w.replace(/^(وال|بال|كال|فال|لل|ال)/, "") : w);
  // words that mean the same thing (each line is one group). (v845) زدنا كلمات الناس اليومية (نفس قاموس المجيب وأكتر): جوانتي، خوذة، شنطة، لستك، بوط…
  const SX_SYN = [
    "قفاز قفازات كف كفوف كفه جوانتي جوانتيات غوانتي كوانتي جلوفز جلفز جلافز gloves glove", "ملاكمه بوكس بوكسينغ ملاكم boxing box", "طابه كره كرات طابات ball", "نط نطه قفز jump", "واقي واقيه حامي حمايه protector guard",
    "دمبل دامبل دنبل دمبلز دنابل دمابل دمبلات دامبلات dumbbell dumbbells", "بروتين protein whey واي", "شيكر shaker", "مطاط استيك لستك لاستيك ربره ريسيستنس resistance band bands", "حزام احزمه بيلت قشاط belt", "شورت شورتات شرت short shorts",
    "كنزه تيشيرت تيشرت تشيرت بلوزه بلوز قميص shirt tshirt", "مشد مشدات رباط ضاغط support brace", "اوزان حديد وزن اثقال weights weight", "طاره طارات قرص اقراص plate plates", "سترابس ستراب straps strap", "قصبه ساق شنكار shin", "اسنان سن سنان mouthguard", "راس head", "ركبه knee", "معصم رسغ wrist", "ظهر ضهر back",
    "حقيبه حقايب شنطه شنته شنط شنت شناتي backpack", "مطره مطرات قنينه قناني قنينات زمزميه bottle", "ماء مي ماي مويه water", "حذاء احذيه بوط بوت سبادرين سبادري سكربينه شوز shoes shoe", "فيزون فيزونات ليغينغ ليجن لغنس بنطلون بنطال legging leggings pants", "بدله بدلات كيمونو دوبوك kimono", "ولادي ولاد اطفال صغار للاطفال kids",
    "نظاره نظارات goggles", "سباحه مسبح swim swimming", "عقله بولاب pullup", "تنس tennis", "مضرب مضارب راكيت racket", "بينغ بينج بنغ بنج ping", "بونغ بونج pong", "ريشه badminton", "جيم جم نادي gym", "هاند hand", "غريب جريب قريب grip", "مغنيزيوم مغنيزوم مغنيسيوم ماغنيسيوم مغنيزيا طباشير chalk", "باتيناج تزلج زحليطه رولر سكيت skate", "مقياس ميزان scale", "صفاره صافره whistle", "لاصق تيب tape",
    "اسود سودا سوداء black", "ابيض بيضا بيضاء white", "احمر حمرا حمراء red", "ازرق زرقا زرقاء blue", "زهر زهري بينك وردي pink", "اصفر صفرا yellow", "اخضر خضرا green", "ذهبي دهبي gold", "برتقالي اورانج orange", "بنفسجي purple",
    "فينوم فنوم فينيوم venum venom", "هوتزو hotzo", "ايفرلاست ايفرلست ايفر everlast", "بوكا buka", "فايرتكس فيرتكس fairtex", "توينز twins", "اديداس اديدس adidas", "نايك نايكي nike", "يو اف سي ufc", "ام ام اي mma",
    "ريبوك reebok", "رايفال ريفال rival", "ليوني leone", "تايبان taipan", "يوكاو yokkao", "هايابوسا hayabusa", "كوبو kobo", "بريداتور predator", "رويش reusch", "دنلوب dunlop", "بابولات babolat", "ماتركس ميتركس metrx", "باندج باندجات بنداج بندج رابر راب رابز لفافه bandage wrap wraps",
  ].map((l) => l.split(" ").map(sxNorm));
  // كلمة معناها كلمتين بأسماء المنتجات: «خوذة» = واقية راس، «فوتبول» = كرة قدم
  const SX_PH = { "خوذه": "واقيه راس", "خوذ": "واقيه راس", helmet: "واقيه راس", headgear: "واقيه راس", "فوتبول": "كره قدم", football: "كره قدم", soccer: "كره قدم", "باسكت": "كره سله", "باسكتبول": "كره سله", basketball: "كره سله", "غولر": "حراسه", "كولر": "حراسه", "حارس": "حراسه", goalkeeper: "حراسه", mouthguard: "واقيه اسنان", handgrip: "هاند غريب", "هاندغريب": "هاند غريب" };
  // كلمات ما بتقول شو بدو الزبون (بتنشال إذا في غيرها)
  const SX_STOP = new Set("بدي بدنا عندكن عندكم عندك في فيه شو كم سعر اسعار حق قديش بكم اريد من على مع هل يا لو كل ال و او شي منتج نوع انواع موديل غرض للبيع رياضي رياضيه رياضه سبورت sport the a for".split(" ").map(sxNorm));
  // جذر خفيف: «نظارة/نظارات» و«جوانتي/جوانتيات» كلمة وحدة
  const sxStem = (w) => { const b = sxBare(w); if (!/[\u0600-\u06FF]/.test(b)) return b; const r = b.replace(/(يات|ات|ين|ون|يه|ه|ي)$/, ""); return r.length >= 3 ? r : b; };
  const sxSyn = new Map(); for (const g of SX_SYN) for (const w of g) for (const k of [sxFold(w), sxFold(sxStem(w))]) if (!sxSyn.has(k)) sxSyn.set(k, g);
  // كلمات البحث بعد التنضيف
  function sxTerms(q) {
    let T = sxNorm(String(q || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))).split(" ").filter(Boolean);
    const keep = T.filter((t) => !SX_STOP.has(t)); if (keep.length) T = keep;
    return T.flatMap((t) => (SX_PH[t] || SX_PH[sxBare(t)] || t).split(" ")).slice(0, 6);
  }
  // small «how many letters differ» check (a swap of two letters counts as one)
  function sxDist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = null, p1 = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const c = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c.push(v); if (v < low) low = v;
      }
      if (low > max) return max + 1;
      p2 = p1; p1 = c;
    }
    return p1[b.length];
  }
  const sxIdx = new WeakMap();
  function sxWords(p) {
    let x = sxIdx.get(p); if (x) return x;
    const m = new Map(), add = (txt, k) => { for (const w of sxNorm(txt).split(" ")) if (w) for (const v of [w, sxBare(w)]) if (!m.has(v) || m.get(v) < k) m.set(v, k); };
    add([catLabel(p.category), p.category, ...(p.also || []).map((c) => catLabel(c) + " " + c)].join(" "), 0.6); // the collection's words
    add((p.options || []).join(" "), 0.9); // sizes / colours
    add(p.name, 1); // the product's own name counts most
    x = [...m].map(([w, k]) => ({ w, f: sxFold(w), r: sxFold(sxStem(w)), k })); sxIdx.set(p, x); return x;
  }
  // how well one typed word matches a product word list → [score, sure] (0 = not at all).
  // (v845) sure: 3 = نفس الكلمة أو بدايتها أو مرادفها، 2 = نفس اللفظ أو الجذر، 1 = جوّات كلمة، 0 = غلط إملائي محتمل (بس لما ما يطلع شي غيرو)
  const sxPrep = (t) => {
    const short = t.length < 3, alts = [t, sxBare(t)];
    const g = sxSyn.get(sxFold(sxBare(t))) || sxSyn.get(sxFold(t)) || (short ? null : sxSyn.get(sxFold(sxStem(t))));
    if (g && (!short || g.includes(t))) alts.push(...g); // a 2-letter start only uses a synonym when it IS that word
    return { short, st: sxFold(sxStem(t)), A: [...new Set(alts)].map((a) => ({ a, fa: sxFold(a), syn: a !== t && a !== sxBare(t) })) };
  };
  function sxTok(q, words, partial, guess) {
    const { short, st, A } = q; let best = 0, sure = -1;
    for (const { a, fa, syn } of A) {
      for (const { w, f, r, k } of words) {
        let s = 0, c = 0;
        if (w === a) { s = 10; c = 3; } else if (a.length >= 2 && w.startsWith(a)) { s = 9; c = 3; }
        else if (short || syn) { if (!short && f === fa) { s = 9; c = 3; } } // short starts and synonyms: no «close enough» guessing
        else if (f === fa) { s = 8.4; c = 2; } else if (fa.length >= 2 && f.startsWith(fa)) { s = 7.8; c = 2; }
        else if (st.length >= 3 && r === st) { s = 7.6; c = 2; }
        else if (a.length >= 3 && w.includes(a)) { s = 6; c = 1; }
        else if (guess && fa.length >= 4) {
          const max = fa.length >= 7 ? 2 : 1, d = fa.length === 4 && f.length === 4 && [...fa].sort().join("") !== [...f].sort().join("") ? 9 : sxDist(fa, f, max); // 4 أحرف: تبديل حرف بيعطي كلمة تانية (جودو/جودة)
          if (d <= max) s = 4.8 - d;
          else if (partial && fa.length > 4 && f.length > fa.length) { const d2 = sxDist(fa, f.slice(0, fa.length), max); if (d2 <= max) s = 4 - d2; }
        }
        if (!s) continue;
        if (syn) s = Math.min(s, 9.2);
        s *= k || 1;
        if (s > best) best = s;
        if (c > sure) sure = c;
        if (best >= 10) return [best, sure];
      }
    }
    return [best, sure];
  }
  // نتيجة كل كلمة على كل المنتجات محفوظة: وهو عم يكتب «قفاز ملاكمة فين…» منحسب الكلمة الأخيرة بس
  let sxFor = null; const sxV = new Map();
  function sxRow(t, partial) {
    if (sxFor !== products) { sxV.clear(); sxFor = products; }
    const key = t + (partial ? "~" : ""), hit = sxV.get(key); if (hit) return hit;
    const q = sxPrep(t), run = (guess) => { let top = -1; const V = products.map((p) => { const v = sxTok(q, sxWords(p), partial, guess); if (v[0] && v[1] > top) top = v[1]; return v; }); return { V, top }; };
    let R = run(false); if (R.top < 0) R = run(true); // إذا الكلمة موجودة عنا ما منخمّن كلمات بتشبهها («حذاء» كانت تطلّع أحزمة، و«دمبل» تطلّع مطاط دبل)
    if (sxV.size > 80) sxV.clear(); sxV.set(key, R); return R;
  }
  // products for a typed text, best first. partial = the last word may still be half typed
  function findProducts(q, partial, only) {
    const terms = (only || sxTerms(q)).filter((t, i, a) => t.length > 1 || a.length === 1 || /\d/.test(t)); if (!terms.length) return [];
    const R = terms.map((t, i) => sxRow(t, !!partial && i === terms.length - 1)), nq = sxNorm(q), out = [];
    products.forEach((p, n) => {
      let sum = 0, miss = 0;
      for (const { V, top } of R) { const [v, c] = V[n]; if (!v || c < top) miss++; else sum += v; }
      if (miss > (terms.length >= 3 ? 1 : 0) || !sum) return;
      const nm = nq ? sxNorm(p.name) : "";
      out.push([p, sum - miss * 4 + (nq && nm.startsWith(nq) ? 3 : nq && nm.includes(nq) ? 1.5 : 0) + (p.inStock ? 0.5 : -3)]);
    });
    return out.sort((a, b) => b[1] - a[1] || (b[0].sold || 0) - (a[0].sold || 0) || a[0].name.length - b[0].name.length).map((x) => x[0]);
  }
  // (v845) ما طلع شي بالزبط: أقرب منتجات (منشيل كلمة كلمة: «دامبل 10» ← كل الدمبلز)
  function sxNear(q) {
    const T = sxTerms(q), seen = new Set(), out = [], add = (L) => { for (const p of L) if (!seen.has(p.id)) { seen.add(p.id); out.push(p); } };
    if (T.length > 1) {
      const nums = T.filter((t) => !/\d/.test(t)); if (nums.length && nums.length < T.length) add(findProducts("", false, nums));
      if (!out.length) for (let i = T.length - 1; i >= 0; i--) add(findProducts("", false, T.filter((_, k) => k !== i)).slice(0, 12));
      if (!out.length) for (const t of T) add(findProducts("", false, [t]).slice(0, 8));
    }
    if (!out.length) for (const c of findCats(q).slice(0, 2)) add(products.filter((p) => p.inStock && inCat(p, c.name)).slice(0, 8));
    return out.sort((a, b) => b.inStock - a.inStock).slice(0, 24);
  }
  // collections whose name matches what was typed
  function findCats(q) {
    const terms = sxTerms(q); if (!terms.length) return [];
    const L = cats.filter((c) => c.count && !c.hidden).map((c) => [c, sxNorm(catLabel(c.name) + " " + c.name).split(" ").map((w) => ({ w, f: sxFold(w), r: sxFold(sxStem(w)) }))]);
    const Q = terms.map(sxPrep), pass = (ok) => L.map(([c, words]) => { let s = 0; for (const t of Q) { const [v, k] = sxTok(t, words, true, false); if (!ok(v, k)) return null; s += v; } return [c, s]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]);
    const A = pass((v, k) => k === 3); return A.length ? A : pass((v, k) => k === 2 && (v === 8.4 || v === 7.6)); // نفس اللفظ بإملاء تاني (قفاظ)
  }
  // the little window under a search box: matching collections + a sliding row of products
  function liveSearch(input, form) {
    if (!input || input.dataset.sx) return; input.dataset.sx = "1";
    const box = document.createElement("div"); box.className = "sx"; box.hidden = true; box.setAttribute("role", "listbox");
    form.style.position = form.style.position || "relative"; form.appendChild(box);
    let t = 0, last = "";
    const close = () => { box.hidden = true; form.classList.remove("sx-on"); };
    const draw = () => {
      const q = input.value.trim(); if (q === last && !box.hidden) return; last = q;
      if (q.length < 2) { close(); return; }
      let list = findProducts(q, true).slice(0, 14), near = false; const cs = findCats(q);
      if (!list.length && !cs.length && q.length > 2) { list = sxNear(q).slice(0, 14); near = list.length > 0; }
      box.innerHTML = (near ? `<p class="sx-none">ما لقينا «${esc(q)}» بالزبط، هدول الأقرب:</p>` : "") + (cs.length ? `<div class="sx-cats">${cs.map((c) => `<a href="${cHref(c.name)}">${esc(catLabel(c.name))}</a>`).join("")}</div>` : "")
        + (list.length ? `<div class="sx-row">${list.map((p) => `<a class="sx-p" href="#/p/${encodeURIComponent(p.id)}"><span class="sx-img"><img src="${esc(imgW(p.image || p.thumb, 240))}" width="128" height="128" alt="" loading="lazy" decoding="async"></span><b>${esc(p.name)}</b>${p.inStock && p.price == null ? "" : `<span class="sx-pr">${p.inStock ? priceH(p) : "خالص"}</span>`}</a>`).join("")}</div>
          <a class="sx-all" href="#/search/${encodeURIComponent(q)}">شوف كل النتائج ←</a>`
          : cs.length ? "" : `<p class="sx-none">ما لقينا شي بهالاسم. جرّب كلمة تانية، متل «قفاز» أو «Venum».</p><a class="sx-all" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent("مرحبا، عم دوّر على: " + q)}">💬 اسألنا عنو عالواتساب</a>`);
      fixLinks(box); box.hidden = false; form.classList.add("sx-on");
    };
    input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(draw, 110); });
    input.addEventListener("focus", () => { if (input.value.trim().length >= 2) { last = ""; draw(); } });
    input.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); input.blur(); } });
    box.addEventListener("click", (e) => { if (e.target.closest("a")) { close(); input.blur(); } });
    document.addEventListener("click", (e) => { if (!form.contains(e.target)) close(); });
    addEventListener("hashchange", close); addEventListener("popstate", close);
  }

  function search(q) {
    const items = findProducts(q, false), cs = findCats(q);
    $("[data-search] input").value = q;
    const chips = cs.length ? `<div class="chips sx-ch">${cs.map((c) => `<a class="chip" href="${cHref(c.name)}">${esc(catLabel(c.name))}</a>`).join("")}</div>` : "";
    if (items.length) { listing({ title: `نتائج البحث: ${q}`, crumbs: `<a href="#/">الرئيسية</a>`, items, key: "s:" + q, head: chips }); return; }
    // (v845) ما طلع شي: أقرب منتجات، وزر واتساب مكتوب فيه يلي عم يدوّر عليه
    const near = sxNear(q);
    document.title = `نتائج البحث: ${q} | ${C.name}`;
    app.innerHTML = `<div class="empty nf"><b>ما لقينا «${esc(q)}»${near.length ? " بالزبط" : ""}</b>${near.length ? "بس هدول أقرب شي عنا تحت. " : "جرّب كلمة تانية، متل «قفاز» أو «Venum». "}وإذا ما لقيت يلي بدك، اسألنا وبنشوفلك.
      <div class="nf-b"><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent("مرحبا، عم دوّر على: " + q)}">اسألنا عن «${esc(q.slice(0, 24))}»</a><a class="btn btn-ghost" href="#/all">كل المنتجات</a></div></div>
      ${chips}${near.length ? `<div class="sec-head"><h2>الأقرب ليلي بدك</h2></div><div class="grid">${near.map(card).join("")}</div>` : secRow("الأكثر مبيعاً", bestList(10))}`;
    app.onclick = null; app.onchange = null;
  }

  // ---------- router ----------
  route.n = 0;
  let wsAsked = false;
  let srvOk = false; // السيرفر جاوب بهالفتحة (يعني منعرف إذا الزائر داخل أو لأ)
  // (v845) النت مقطوع أو ضعيف كتير: زر «جرّب كمان مرة»، وبيعيد لحالو أول ما يرجع النت
  function loadFail() {
    app.innerHTML = `<div class="empty"><b>النت ضعيف</b>ما قدرنا نجيب المنتجات لهلق. تأكّد من النت وجرّب كمان مرة.<button type="button" class="btn btn-dark" data-load-re style="margin-top:14px">جرّب كمان مرة</button></div>`;
    app.querySelector("[data-load-re]").onclick = () => location.reload();
    addEventListener("online", () => { if (app.querySelector("[data-load-re]")) location.reload(); }, { once: true });
  }
  // (v845) رابط غلط أو منتج ما عاد موجود: بحث ومنتجات قريبة، بدل صفحة بيضا. q = كلمات من الرابط نفسو (اسم المنتج)
  const secRow = (t, L) => (L.length ? `<div class="sec-head"><h2>${esc(t)}</h2></div><div class="row">${L.map(card).join("")}</div>` : "");
  const bestList = (n, not) => { const L = products.filter((p) => p.inStock && !(not && not.has(p.id))), hot = (S.home.sections || []).find((x) => x.type === "products" && x.cat && /مبيع/.test(x.cat));
    return L.filter((p) => p.sold || (hot && inCat(p, hot.cat))).sort((a, b) => (b.sold || 0) - (a.sold || 0)).concat(L.filter((p) => !p.sold && !(hot && inCat(p, hot.cat)))).slice(0, n); };
  function nfView(t, q) {
    const near = q ? sxNear(q).slice(0, 8) : [];
    document.title = (t || "ما لقينا الصفحة") + " | " + (C.name || "KO SPORT");
    app.innerHTML = `<div class="empty nf"><b>${esc(t || "ما لقينا هالصفحة")}</b>${t ? "يمكن انشال أو الرابط ناقص." : "يمكن الرابط ناقص أو فيه غلط."} دوّر على يلي بدك هون:
      <form class="nf-s" data-nf-s role="search"><input type="search" name="q" placeholder="قفازات، حبل، Venum…" aria-label="دوّر على منتج" autocomplete="off" enterkeyhint="search"><button class="btn btn-dark">دوّر</button></form>
      <div class="nf-b"><a class="btn btn-ghost" href="#/all">كل المنتجات</a><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${C.whatsapp}?text=${encodeURIComponent("مرحبا، فتحت هالرابط وما لقيت شي:\n" + location.href)}">اسألنا عالواتساب</a></div></div>
      ${near.length ? secRow("منتجات قريبة", near) : ""}${secRow("الأكثر مبيعاً", bestList(10, new Set(near.map((x) => x.id))))}`;
    const f = app.querySelector("[data-nf-s]"); liveSearch(f.q, f);
    f.addEventListener("submit", (e) => { e.preventDefault(); const v = f.q.value.trim(); if (v) navTo("#/search/" + encodeURIComponent(v)); });
    app.onclick = null; app.onchange = null;
  }
  try { history.scrollRestoration = "manual"; } catch {}
  // instant jump to the top, even when the owner turned on smooth scrolling (that CSS would otherwise animate it)
  const toTop = () => { const de = document.documentElement, st = de.style; st.setProperty("scroll-behavior", "auto", "important"); void getComputedStyle(de).scrollBehavior; window.scrollTo(0, 0); requestAnimationFrame(() => st.removeProperty("scroll-behavior")); };
  // going back to a page you already saw (e.g. the product list) puts you exactly where you were
  let navK = Date.now() % 1e9, curK = null; const scrollMem = {};
  // الرجوع بيرجّع نفس مكان السكرول بالضبط: لما الصفحة لسا قصيرة (بتنرسم أو بتتحمّل) المتصفح بيقصّ المكان، فما منسجّل المكان الجديد
  // وقت الاسترجاع (وإلا بيكتب فوق المكان الأصلي ويضيع)، ومنعيد المحاولة لحد ما الصفحة تطول أو يلمس المستخدم الشاشة
  const rst = { on: false, t: [], off: null };
  // ما منسجّل إلا إذا خانة السجل الحالية هي نفسها خانة الصفحة المرسومة (بين الكبسة ورسم الصفحة الجديدة بيصير scroll لـ0 وكان يمسح المكان)
  addEventListener("scroll", () => { if (curK != null && !rst.on && history.state && history.state.koK === curK) scrollMem[curK] = window.scrollY; }, { passive: true });
  function scrollRestore(y, k) {
    rst.t.forEach(clearTimeout); rst.t = []; if (rst.off) rst.off();
    if (!(y > 0)) { rst.on = false; return; }
    rst.on = true; const de = document.documentElement.style;
    const done = (keep) => { rst.t.forEach(clearTimeout); rst.t = []; rst.on = false; if (rst.off) { rst.off(); rst.off = null; } if (keep && k != null) scrollMem[k] = y; de.removeProperty("scroll-behavior"); };
    const stop = () => done(false);
    ["touchstart", "wheel", "mousedown", "keydown"].forEach((ev) => addEventListener(ev, stop, { passive: true, once: true, capture: true }));
    rst.off = () => ["touchstart", "wheel", "mousedown", "keydown"].forEach((ev) => removeEventListener(ev, stop, true));
    const go = () => { de.setProperty("scroll-behavior", "auto", "important"); if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y); };
    go(); requestAnimationFrame(go);
    [60, 150, 300, 600, 1000, 1600].forEach((ms) => rst.t.push(setTimeout(go, ms)));
    rst.t.push(setTimeout(() => done(true), 2200));
  }
  // one from each section in turn (the order inside each section is kept)
  // أصوات ناعمة (صاحب المتجر، 16 تشرين التاني 2026): تحذير لما ينكتب حرف إنكليزي بالاسم، ونغمة نجاح لما يخلص التسجيل/الدخول
  let koAC = null, warnAt = 0;
  function koAudio() { try { koAC = koAC || new (window.AudioContext || window.webkitAudioContext)(); if (koAC.state === "suspended") koAC.resume(); } catch { koAC = null; } return koAC; }
  function koTone(freqs, dur, vol) {
    const ac = koAudio(); if (!ac) return;
    try { let t = ac.currentTime + 0.01; for (const fq of freqs) { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = fq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03); t += dur * 0.75; } } catch {}
  }
  function soundWarn() { const n = Date.now(); if (n - warnAt < 700) return; warnAt = n; koTone([392, 294], 0.17, 0.09); }
  function soundOk() { koTone([660, 880, 1175], 0.16, 0.08); }
  // صوت «أضف للسلة» بالجملة (صاحب المتجر 1/12/2026: «زر الإضافة للسلة صوت مختلف»): «بوب» طالع وبعدو رنّة نقود قصيرة، مختلف عن نغمة التسجيل
  function soundCart() {
    const ac = koAudio(); if (!ac) return;
    try {
      const t = ac.currentTime + 0.01;
      const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle";
      o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.08);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.14);
      [[1319, 0.11], [1976, 0.17]].forEach(([fq, at]) => {
        const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = "triangle"; o2.frequency.value = fq;
        g2.gain.setValueAtTime(0.0001, t + at); g2.gain.exponentialRampToValueAtTime(0.09, t + at + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.22);
        o2.connect(g2); g2.connect(ac.destination); o2.start(t + at); o2.stop(t + at + 0.24);
      });
    } catch {}
  }
  // صاحب المتجر (16 تشرين التاني 2026): منعدّ كم مرة الزباين فتحو كل منتج وكل قسم (بيطلع بالتقارير بلوحة التحكم)
  const hitSeen = new Map();
  function koHit(t, id) {
    try {
      const k = t + ":" + id, now = Date.now(); if (now - (hitSeen.get(k) || 0) < 30e3) return; hitSeen.set(k, now);
      const ia = /iphone|ipad|ipod/i.test(navigator.userAgent) && (navigator.standalone || matchMedia("(display-mode: standalone)").matches); // (v688) آيفون من التطبيق
      const body = JSON.stringify({ t, id: String(id).slice(0, 120), ...(ia ? { i: 1 } : {}) });
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/hit", new Blob([body], { type: "application/json" })))) fetch("/api/hit", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
    } catch {}
  }
  function takeTurns(list) {
    const by = new Map();
    for (const p of list) { const k = p.category || ""; if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    const arrs = [...by.values()], out = [];
    for (let i = 0, more = true; more; i++) { more = false; for (const a of arrs) if (i < a.length) { out.push(a[i]); more = true; } }
    return out;
  }
  // (v845) الصفحات المفتوحة للزائر، وكل صفحات الموقع (غيرها = رابط غلط). نفس القائمة بـ pageSeo بالسيرفر
  const R_OPEN = new Set(["", "all", "browse", "c", "g", "grp", "p", "search", "page"]);
  const R_KNOWN = new Set([...R_OPEN, "login", "cart", "checkout", "done", "account", "games", "train", "workout", "exercises", "predict", "me", "rank", "u", "exlib", "goods", "decide", "wholesale", "build", "branch", "o", "idcard"]);
  function route(e, keepScroll) {
    try { if (RAW) kthSync(); } catch {} // (v678) كاربون الجملة بينطبق/بينشال لما تفوت/تطلع من الجملة
    // تحديث خلفي (أسعار/بيانات) وقت ما الزبون عم يكتب بأي مربع بحث: ما منعيد رسم الصفحة (كان يمسح المربع ويسكّر الكيبورد)
    if (keepScroll === true && route.n) { const ae = document.activeElement; if (ae && ae.tagName === "INPUT" && ae.type === "search" && app.contains(ae)) return; }
    if (!keepScroll) scrollRestore(0); // صفحة جديدة: وقّف أي استرجاع سكرول قديم
    let hs = history.state; const revisit = !keepScroll && hs && hs.koK != null && scrollMem[hs.koK] != null;
    if (!hs || hs.koK == null) { hs = { ...(hs || {}), koK: ++navK }; try { history.replaceState(hs, ""); } catch {} }
    curK = null; // don't record while the page is swapped
    const h = curRoute();
    let [, a, b] = h.split("/");
    try { wsGuard(a === "wholesale" && wsVis()); } catch {} // (v775) حماية الجملة من لقطة الشاشة
    const sticky = $("[data-sticky]"); if (sticky) sticky.hidden = true;
    // redraw of the same page (fresh data arrived), or the first draw over the page the server already sent
    // (you may have scrolled it while the shop was starting): stay where you are, and hold the page height meanwhile
    if (!route.n) keepScroll = true;
    const keepY = keepScroll ? window.scrollY : null;
    if (keepY) app.style.minHeight = app.offsetHeight + "px";
    // jump to the top BEFORE the new page is drawn (instantly, even if smooth scrolling is on), so it opens in place
    if (!keepScroll && !revisit) toTop();
    document.documentElement.classList.toggle("ko-own", co3()); // (v581) تجارب بتبيّن بس لصاحب المتجر قبل ما تنرفع للكل
    document.documentElement.classList.toggle("nui", nui()); // (14/12/2026) معاينة التحسينات الجديدة
    document.body.classList.remove("has-sticky", "co3-on"); if (!keepScroll) closeSheet(); // تحديث خلفي (أسعار/بيانات) ما بيسكّر النافذة المفتوحة
    if (route.n++ && !keepScroll) { app.classList.remove("pg"); void app.offsetWidth; app.classList.add("pg"); }
    document.body.dataset.page = a || "home"; LNEW = !keepScroll && !revisit; LREV = revisit ? scrollMem[hs.koK] : 0;
    kthSync();
    const navKey = !a ? "home" : ["all", "c", "g", "grp", "search", "browse"].includes(a) ? "all" : ["cart", "checkout"].includes(a) ? "cart" : a === "account" ? "account" : a === "games" ? "games" : "";
    document.querySelectorAll("[data-nav]").forEach((x) => x.classList.toggle("on", x.dataset.nav === navKey));
    $(".top").classList.remove("so");
    { const T = { cart: "السلة", checkout: "إتمام الطلب", done: "تم إرسال طلبك", account: "حسابي", o: "الطلب" }[a]; document.title = T ? T + " | " + (C.name || "KO SPORT") : C.seoTitle || C.name; }
    const hereHref = routeHref(curRoute()); // curRoute() is decoded, the rendered href is encoded — compare decoded
    const sameHref = (v) => { try { return decodeURIComponent(v || "") === hereHref; } catch (e) { return v === hereHref; } };
    document.querySelectorAll("[data-groups] a").forEach((x) => x.classList.toggle("on", sameHref(x.getAttribute("href"))));
    GATE = false; document.body.classList.remove("login");
    if (a && !R_KNOWN.has(a)) { nfView(); return finishRoute(hs, keepScroll, keepY, revisit); } // (v845) رابط غلط
    if (a === "login" && acct()) { navTo(aftTake() || "#/", true); return; }
    // (v845) صاحب المتجر اختار (25/12/2026): المنتجات والأقسام مفتوحة للكل بلا أسعار. السلة والطلب وحسابي والجملة وباقي الأقسام بدها تسجيل دخول
    if (!acct() && !R_OPEN.has(a || "")) { gateView(); return finishRoute(hs, keepScroll, keepY, revisit); }
    // داخل بس أسعارو لسا ما وصلت: السلة وإتمام الطلب بيستنّوها (لحظة) بدل ما يبيّن مجموع غلط
    if (NOPR && acct() && (a === "cart" || a === "checkout")) {
      app.innerHTML = '<div class="loading">لحظة…</div>'; app.onclick = null;
      pricesGet().then((ok) => { if (!ok && NOPR && /^\/(cart|checkout)/.test(curRoute())) loadFail(); });
      return finishRoute(hs, keepScroll, keepY, revisit);
    }
    // (v535) ضمانة: «زر الرجوع من منتج جملة لازم يرجّع لقسم الجملة». إذا الرجوع (مو كبسة رابط) وصّل لبرّا الجملة، منحوّل لقائمة الجملة
    { let wb = null; try { wb = sessionStorage.getItem("ko_wsback"); sessionStorage.removeItem("ko_wsback"); } catch {}
      const pop = NAV_POP; NAV_POP = false; if (wb && a !== "wholesale" && a !== "goods" && pop) { navTo("/wholesale", true); return; } }
    if (!keepScroll && !KO_BOT) { if (a === "p" && b) koHit("p", b); else if (a === "c" && b) koHit("c", catFromSlug(b)); }
    if (!a) home();
    else if (a === "browse") browse();
    else if (a === "all") listing({ title: "كل المنتجات", crumbs: `<a href="#/">الرئيسية</a>`, items: products, key: "all" });
    else if (a === "c") { b = catFromSlug(b); const g = groupOf(b), mt = catMeta(b), ord = mt.order || [];
      let items = products.filter((p) => inCat(p, b));
      if (ord.length) { const ix = new Map(ord.map((id, i) => [id, i])); items = items.slice().sort((x, y) => (ix.has(x.id) ? ix.get(x.id) : 1e6) - (ix.has(y.id) ? ix.get(y.id) : 1e6)); }
      listing({ title: catLabel(b), desc: mt.desc || "", seoTitle: mt.seoTitle, seoDesc: mt.seoDesc, items, key: "c:" + b, crumbs: `<a href="#/">الرئيسية</a>${g ? ` / <a href="#/g/${encodeURIComponent(g.name)}">${esc(g.name)}</a>` : ""}` }); }
    else if (a === "g") { const g = C.groups.find((x) => x.name === b); listing({ title: b, crumbs: `<a href="#/">الرئيسية</a>`, items: orderBy(products.filter((p) => g && g.cats.some((c) => inCat(p, c))), g && g.cats), key: "g:" + b }); }
    else if (a === "grp") grpPage(b);
    else if (a === "p") product(b);
    else if (a === "cart") cartView();
    else if (a === "checkout") checkout();
    else if (a === "done") done(b);
    else if (a === "search") search(b || "");
    else if (a === "account") (b ? myOrder(b) : account());
    else if (a === "page") page(b || "");
    else if (a === "games" && gamesOn()) gamesPage();
    else if (["train", "workout", "exercises"].includes(a)) { location.replace("#/account"); return; } // انحذفت (20/11/2026)
    else if (["predict", "me", "rank", "u", "exlib", "goods", "decide", "build"].includes(a) && !koOwn()) { location.replace("#/account"); return; } // مخفية عن الزباين
    else if (a === "wholesale") { if (!wsVis()) {
      if (!wsAsked && !asCust()) { wsAsked = true; app.innerHTML = '<div class="loading">لحظة…</div>'; acctRestore().then(() => { if (/^\/wholesale/.test(curRoute())) route(null, true); }); return finishRoute(hs, keepScroll, keepY, revisit); } // (v845) يمكن صار تاجر من بعد آخر دخول
      location.replace("#/account"); return; } if (keepScroll === true && route.n > 1 && app.querySelector(b && b[0] !== "~" ? "[data-wsi]" : `[data-wsx][data-wsx-view="${b ? b.slice(1) : ""}"]`)) return finishRoute(hs, keepScroll, keepY, revisit); wholesalePage(b || "").catch(wsOops); } // (v534) تحديث خلفي لبيانات المتجر ما بيعيد رسم الجملة (كان يعلّق). الجملة: لأرقام محددة بس (السيرفر كمان بيتأكّد)
    else if (a === "me") mePage();
    else if (a === "rank") rankPage(b);
    else if (a === "u" && b) userPage(decodeURIComponent(b));
    else if (a === "predict") predictPage();
    else if (a === "build") buildPage();
    else if (a === "branch") { if (!brOk(b)) { location.replace("#/account"); return; } if (keepScroll === true && route.n > 1 && app.querySelector("[data-brx]")) return finishRoute(hs, keepScroll, keepY, revisit); branchPage(b || ""); }
    else if (a === "goods") { if (keepScroll === true && route.n > 1 && app.querySelector(b === "show" ? "[data-gsw]" : "[data-gds]")) return finishRoute(hs, keepScroll, keepY, revisit); b === "show" ? showPage() : goodsPage(); }
    else if (a === "decide") { if (keepScroll === true && route.n > 1 && app.querySelector(b === "money" ? "[data-mny]" : "[data-dcd]")) return finishRoute(hs, keepScroll, keepY, revisit); b === "money" ? moneyPage() : decidePage(); }
    else if (a === "exlib") exlibPage();
    else if (a === "o" && b) orderPage(b);
    else if (a === "idcard" && koOwn()) { home(); b === "2" ? idWait({}, true) : idCard({ name: "مالك اسم عندي" }, true); } // معاينة بطاقة «تأكيد الاسم» لصاحب المتجر (#/idcard/2 = بعد ما يبعت)
    else nfView();
    if (IN_APP && (a === "account" || a === "branch") && (koOwn() || brMine())) brTicket(); // تذكرة الكاشير جاهزة قبل الكبسة
    if (a !== "exlib") exlWarm(); // خارج سلسلة else-if (v394 حشرها بنصها فصار home() يمسح المكتبة وصفحة الطلب ما تنفتح)
    finishRoute(hs, keepScroll, keepY, revisit);
  }
  function finishRoute(hs, keepScroll, keepY, revisit) {
    if (revisit) scrollRestore(scrollMem[hs.koK], hs.koK);
    else if (!keepScroll && window.scrollY) toTop();
    if (keepY) {
      const de = document.documentElement.style; de.setProperty("scroll-behavior", "auto", "important");
      if (Math.abs(window.scrollY - keepY) > 2) window.scrollTo(0, keepY);
      requestAnimationFrame(() => { if (Math.abs(window.scrollY - keepY) > 2) window.scrollTo(0, keepY); de.removeProperty("scroll-behavior"); });
      clearTimeout(route.mh); route.mh = setTimeout(() => { app.style.minHeight = ""; }, 3000);
    }
    curK = hs.koK;
    closeMenu();
    if (!route.o && window.KOFx) { route.o = 1; KOFx.open(); }
    idCheck(); kfinHide(); requestAnimationFrame(rowNav);
  }

  // ---------- صفحة الدخول ----------
  const KO_BOT = /bot|crawl|spider|slurp|google|bing|yandex|baidu|duckduck|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram|twitter|preview/i.test(navigator.userAgent || ""); // للعدّاد بس (v845: الموقع صار مفتوح للكل، فما عاد في داعي لرابط ?speed=)
  const GATE_WHY = { cart: "ادخل على حسابك لتشوف سلتك وتطلب.", checkout: "ادخل على حسابك لتكمّل طلبك.", wholesale: "قسم الجملة للتجار: ادخل على حسابك وبترجع لنفس المكان.", o: "ادخل على حسابك لتشوف الطلب.", branch: "ادخل على حسابك لتفتح الكاشير." };
  function gateView() {
    const h = curRoute(), a = h.split("/")[1] || "", aft = a === "login" ? (store.get(AFT, null) || {}).r || "" : "";
    GATE = true; document.body.classList.add("login"); document.title = "تسجيل الدخول | " + (C.name || "KO SPORT");
    // رابط رسالة الواتساب بيفوّتو من تبويب تاني: منتذكّر وين كان (منتج جملة، سلة، طلب…)
    if (a !== "login") aftSet(a === "account" && !h.split("/")[2] ? "#/account" : "#" + (CLEAN ? location.pathname.slice(BASE.length) || "/" : h));
    // ما قدرنا نحكي مع السيرفر لهلق (نت ضعيف): يمكن دخولو محفوظ بالسيرفر، فمنجرّب نرجّعو قبل ما نطلب منو يسجّل
    if (!gateView.tried && !srvOk) {
      gateView.tried = 1; app.innerHTML = '<div class="loading">لحظة…</div>';
      (async () => { let r = 0; for (let i = 0; i < 3; i++) { r = await acctRestore(); if (r !== -1) break; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); } if (r === 1 || acct()) return route(null, false); if (GATE) gateView(); if (r === -1) gateRetry(); })();
      return;
    }
    fnEv("auth", "", 1);
    const li = document.querySelector("[data-logo] img"), src = li && (li.currentSrc || li.src);
    const logo = src ? `<img src="${esc(src)}" alt="${esc(C.name || "KO SPORT")}" width="76" height="76" decoding="async">` : `<span class="logo" dir="ltr"><span class="logo-ko">KO</span><span class="logo-sport">SPORT</span></span>`;
    let p = null; try { const m = /^#\/p\/(.+)$/.exec(aft); p = m ? byId.get(decodeURIComponent(m[1])) : null; } catch {}
    authView(async () => {
      if (NOPR) await Promise.race([pricesGet(), new Promise((ok) => setTimeout(ok, 6000))]); // الأسعار بتوصل قبل ما نرجّعو
      GATE = false; document.body.classList.remove("login");
      const r = aftTake(); if (a === "login") navTo(r || "#/", true); else route(null, false);
    }, "", "reg", (box) => {
      if (!box) return; box.classList.add("gate-card");
      box.insertAdjacentHTML("afterbegin", p
        ? `<div class="gate-hero gate-pr"><img src="${esc(imgW(p.image || p.thumb, 240))}" alt="" width="76" height="76" decoding="async"><div><h2>لتشوف سعر هالمنتج</h2><p>${esc(p.name)}</p></div></div><p class="gate-sub">سجّل بثواني، وبترجع لنفس المنتج ومعو سعرو. وبعدها كل الأسعار بتبيّن.</p>`
        : `<div class="gate-hero"><div class="gate-logo${src ? " img" : ""}">${logo}</div><h2>أهلاً فيك بمتجر <span dir="ltr">KO SPORT</span></h2><p>${esc(GATE_WHY[a] || "التسجيل مجاني وبياخد ثواني، وبعدو بتشوف كل الأسعار وبتطلب بسرعة.")}</p></div>`);
      box.insertAdjacentHTML("beforeend", `<div class="gate-trust"><span><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v10H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>بياناتك محمية</span><span><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="1.8" fill="currentColor"/><circle cx="17.5" cy="17.5" r="1.8" fill="currentColor"/></svg>توصيل لكل المحافظات</span></div><p class="gate-back"><a href="#/all">كمّل تصفّح المنتجات ←</a></p>`);
    });
  }
  // ما قدرنا نتأكّد من الدخول المحفوظ (نت ضعيف): منضل نجرّب بالخلفية، وأول ما يزبط بيرجع الزبون لحسابو لحالو
  function gateRetry() {
    let n = 0, id = 0;
    const stop = () => { clearInterval(id); window.removeEventListener("online", go); };
    const go = async () => {
      if (acct() || ++n > 20) return stop();
      const s = await acctRestore();
      if (s === 1) { stop(); toast("✓ رجعت لحسابك"); route(null, !GATE); } else if (s === 0) stop();
    };
    id = setInterval(go, 8000); window.addEventListener("online", go);
  }
  // الجلسة: مرة بالجلسة منتأكد إنو الدخول لسا صالح (وبيتسجّل جهاز الزبون للوحة التحكم)
  try {
    const A0 = acct();
    if (A0 && !sessionStorage.getItem("ko_me_ok")) fetch("/api/acct/me", { credentials: "same-origin", headers: { authorization: "Bearer " + A0.token } }).then((r) => {
      if (r.ok) { sessionStorage.setItem("ko_me_ok", "1"); r.json().then((j) => { if (j && j.token && j.account && acct()) { acctSet({ token: j.token, account: j.account }); idCheck(); } }).catch(() => {}); return; }
      if (r.status === 401) r.json().then((j) => { if (j && j.logout) { if (j.reason === "blocked" && A0.account && A0.account.phone) { try { localStorage.setItem("ko_blk", A0.account.phone); } catch {} } acctOut(); route(null, true); if (j.reason === "blocked") blockedView(); } }).catch(() => {});
    }).catch(() => {});
    const B0 = localStorage.getItem("ko_blk"); // جهاز حسابو محظور: الشاشة بتضل لحد ما ينشال الحظر
    if (B0) { blockedView(); fetch("/api/acct/blk?p=" + encodeURIComponent(B0), { credentials: "same-origin" }).then((r) => r.json()).then((j) => { if (j && j.blocked === false) { localStorage.removeItem("ko_blk"); document.querySelectorAll("[data-blk]").forEach((x) => x.remove()); document.documentElement.classList.remove("sheet-lock"); } }).catch(() => {}); }
  } catch {}
  // ---------- شاشة «الحساب موقوف» (28/11/2026): لما صاحب المتجر يحظر زبون من لوحة التحكم ----------
  function blockedView(preview) {
    if (document.querySelector("[data-blk]")) return;
    const w = document.createElement("div");
    w.className = "idc-wrap"; w.setAttribute("data-blk", ""); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true");
    w.style.cssText = "background:var(--paper,#f5f3ef);backdrop-filter:none;-webkit-backdrop-filter:none;z-index:2147483000"; // ما بيبيّن شي من الموقع ورا
    w.innerHTML = `<div class="idc">
      ${preview ? `<div class="idc-pv">معاينة: هيك بتطلع للزبون المحظور</div>` : ""}
      <div class="blk-logo"><img src="/brand/logo.webp?v=5" alt="KO SPORT" width="92" height="92"></div>
      <h2>⛔ حسابك موقوف</h2>
      <p class="idc-txt">تم إيقاف حسابك بمتجر <bdi dir="ltr">KO&nbsp;SPORT</bdi>، وما فيك تستعمل الموقع حالياً.</p>
      <p class="idc-txt">إذا بتعتقد إنو في غلط، تواصل معنا على واتساب.</p>
      <a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${String(C.whatsapp || "963998676991").replace(/\D/g, "")}">💬 تواصل معنا على واتساب</a>
      ${preview ? `<button class="idc-out" type="button" data-blk-x>سكّر المعاينة</button>` : ""}
    </div>`;
    document.body.appendChild(w); document.documentElement.classList.add("sheet-lock");
    const x = w.querySelector("[data-blk-x]"); if (x) x.onclick = () => { w.remove(); document.documentElement.classList.remove("sheet-lock"); };
    if (!preview) { // المحظور: ما في شي يسكّرها، وإذا حدا شالها من الصفحة بترجع، وما بيمشي التنقّل بالموقع
      document.body.style.overflow = "hidden";
      new MutationObserver(() => { if (!document.querySelector("[data-blk]")) { document.body.appendChild(w); document.documentElement.classList.add("sheet-lock"); } }).observe(document.body, { childList: true });
      window.addEventListener("hashchange", () => { if (!document.querySelector("[data-blk]")) document.body.appendChild(w); }, true);
    }
  }
  if (/[?&]blkpreview=1/.test(location.search)) setTimeout(() => blockedView(true), 800); // معاينة لصاحب المتجر
  if (/[?&]idpreview=1/.test(location.search)) setTimeout(() => idCard({ name: "مالك علاقة علاقتين" }, true), 800); // معاينة بطاقة «تأكيد الاسم»

  // ---------- (v843) «أكّد رقمك»: حساب انعمل والبوت كان طافي (account.nv). منطلب الكود مرة وحدة، والزبون ما بيتعطّل: إذا البوت لسا طافي بيكمّل عادي ----------
  let NV_OFF = 0;
  const numPend = () => { const A = acct(); return !!(A && A.account && A.account.nv) && Date.now() - NV_OFF > 6e5; };
  function numSheet(next, ask) {
    const A = acct(); if (!A) return;
    document.querySelectorAll("[data-num]").forEach((x) => x.remove());
    const w = document.createElement("div"); w.className = "idc-wrap"; w.setAttribute("data-num", ""); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "num-t");
    w.innerHTML = `<div class="idc"><div class="idc-ic" aria-hidden="true">💬</div><h2 id="num-t">أكّد رقمك</h2>
      <p class="idc-txt" data-num-p>عم نبعتلك كود عالواتساب…</p>
      <form class="form" data-num-f novalidate hidden><div class="field"><label for="num-c">الكود (6 أرقام)</label><input id="num-c" name="code" class="otp-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="••••••"><div class="msg" aria-live="polite"></div></div><button class="btn btn-red">تأكيد</button></form>
      <button class="idc-out" type="button" data-num-x style="display:block;margin:12px auto 0">${ask ? "كمّل بلا تأكيد" : "بعدين"}</button></div>`;
    document.body.appendChild(w); document.documentElement.classList.add("sheet-lock");
    const P = w.querySelector("[data-num-p]"), f = w.querySelector("[data-num-f]"), X = w.querySelector("[data-num-x]");
    const close = () => { w.remove(); document.documentElement.classList.remove("sheet-lock"); };
    const go = () => { close(); if (next) next(); };
    const post = async (path, body) => { const r = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: JSON.stringify(body || {}) }); return { ok: r.ok, j: await r.json().catch(() => ({})) }; };
    const okd = (j) => { const B = acct(); if (B && j.account) acctSet({ token: B.token, account: { ...B.account, ...j.account, nv: undefined } }); toast("✅ تأكّد رقمك"); go(); };
    X.onclick = () => { if (ask) { NV_OFF = Date.now(); go(); } else close(); };
    if (ask) { X.hidden = true; setTimeout(() => { X.hidden = false; }, 20000); } // قبل الطلب: منعطيه وقت ليوصلو الكود
    f.code.addEventListener("input", () => { f.code.value = f.code.value.replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/\D/g, "").slice(0, 6); if (f.code.value.length === 6) f.requestSubmit(); });
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); const fl = f.code.closest(".field"), msg = fl.querySelector(".msg"); fl.classList.remove("err"); msg.textContent = "";
      if (!/^\d{6}$/.test(f.code.value)) { fl.classList.add("err"); msg.textContent = "الكود 6 أرقام"; return; }
      try { const { ok, j } = await post("/api/acct/num-check", { code: f.code.value }); if (ok && j.done) return okd(j); fl.classList.add("err"); msg.textContent = j.error || "صار خطأ"; f.code.select(); } catch { toast("ما في اتصال، جرّب كمان مرة"); }
    });
    post("/api/acct/num-code").then(({ ok, j }) => {
      if (j.done) return okd(j);
      if (ok && j.off) { NV_OFF = Date.now(); if (ask) return go(); P.textContent = "الواتساب مو شغّال هلق من عنا. حسابك شغّال عادي، ومنطلب منك التأكيد بعدين."; X.textContent = "تمام"; X.hidden = false; return; }
      if (!ok) { P.textContent = j.error || "ما قدرنا نبعت الكود هلق"; X.hidden = false; return; }
      P.innerHTML = `بعتنالك كود عالواتساب على الرقم <b dir="ltr">${esc(A.account.phone)}</b>. اكتبو هون:`; f.hidden = false; f.code.focus();
    }).catch(() => { NV_OFF = Date.now(); if (ask) return go(); P.textContent = "ما في اتصال، جرّب بعد شوي"; X.hidden = false; });
  }
  // ---------- بطاقة «تأكيد الاسم» (صاحب المتجر 24/11/2026): اسم وهمي ← الاسم الحقيقي + صورة الهوية ----------
  // السيرفر بيقرّر (account.id: 1 = لازم يبعت، 2 = بعت وناطر تأكيد). البطاقة ما بتتسكّر لحتى يوافق صاحب المتجر أو يطلع من الحساب
  // (v829، صاحب المتجر 24/12/2026: «كيف خليتو يفوت على حسابو بدون هوية؟»): الحساب مقفول بالسيرفر كمان (idLocked)، وخلفية البطاقة مسكّرة كلياً، وبعد الإرسال بيضل مقفول لحد الموافقة
  function idCheck() {
    const A = acct(), st = koOwnRaw() ? 0 : +((A && A.account && A.account.id) || 0), el = document.querySelector("[data-idc]"), was = el ? el.dataset.idc : "";
    if (was === "pv" || was === String(st)) return;
    if (!st) { if (el) { idClose(); if (was === "2") { try { soundOk(); } catch {} toast("✅ تأكّدنا من اسمك وانفتح حسابك"); } } return; }
    if (st === 2) idWait(A.account); else idCard(A.account, false);
    setTimeout(idRefresh, 1500); // يمكن صاحب المتجر وافق أو فتح الحساب من قبل
  }
  // منسأل السيرفر عن حالة الحساب (وافق صاحب المتجر؟)
  let idBusy = false;
  function idRefresh() {
    const A = acct(); if (!A || idBusy) return; idBusy = true;
    fetch("/api/acct/me", { credentials: "same-origin", cache: "no-store", headers: { authorization: "Bearer " + A.token } }).then(async (r) => {
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.token && j.account && acct()) { const open = !j.account.id && A.account.id; acctSet({ token: j.token, account: j.account }); idCheck(); if (open) route(null, true); }
      else if (r.status === 401 && j && j.logout) { if (j.reason === "blocked") { try { localStorage.setItem("ko_blk", A.account.phone); } catch {} } acctOut(); idClose(); route(null, true); if (j.reason === "blocked") blockedView(); }
    }).catch(() => {}).finally(() => { idBusy = false; });
  }
  setInterval(() => { if (document.visibilityState === "visible" && document.querySelector('[data-idc="2"]')) idRefresh(); }, 30000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && document.querySelector('[data-idc="2"]')) idRefresh(); });
  const ID_BG = "background:var(--paper,#f5f3ef)"; // ما بيبيّن شي من الموقع ورا البطاقة
  function idOutBtn(w, preview) {
    w.querySelector("[data-idc-out]").onclick = () => {
      if (preview) { idClose(); return; }
      const A = acct(); if (A) fetch("/api/acct/idout", { method: "POST", credentials: "same-origin", keepalive: true, headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: "{}" }).catch(() => {});
      acctOut(); idClose(); route(null, false);
    };
  }
  // بعت وناطر: الحساب مقفول لحتى يوافق صاحب المتجر، والصفحة بتفتح لحالها أول ما يوافق
  function idWait(ac, preview) {
    idClose();
    const w = document.createElement("div");
    w.className = "idc-wrap"; w.setAttribute("data-idc", preview ? "pv" : "2"); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "idc-t"); if (!preview) w.style.cssText = ID_BG;
    w.innerHTML = `<div class="idc">
      ${preview ? `<div class="idc-pv">معاينة: هيك بتطلع للزبون</div>` : ""}
      <div class="idc-ic" aria-hidden="true">⏳</div>
      <h2 id="idc-t">وصلتنا، وعم نتأكّد من اسمك</h2>
      <p class="idc-txt">حسابك بيفتح أول ما نوافق، وبيوصلك خبر عالواتساب. ما في داعي تبعت شي تاني.</p>
      <p class="idc-note" style="margin-bottom:14px">🔒 صورة الهوية بتنحذف نهائياً أول ما نتأكّد منها.</p>
      <a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${String(C.whatsapp || "963998676991").replace(/\D/g, "")}">💬 تواصل معنا على واتساب</a>
      <button class="idc-out" type="button" data-idc-out style="display:block;margin:10px auto 0">${preview ? "سكّر المعاينة" : "اطلع من الحساب"}</button>
    </div>`;
    document.body.appendChild(w); document.documentElement.classList.add("sheet-lock");
    idOutBtn(w, preview);
  }
  function idClose() { document.querySelectorAll("[data-idc]").forEach((x) => x.remove()); if (!document.querySelector("[data-sheet]")) document.documentElement.classList.remove("sheet-lock"); }
  // الصورة بتصغر قبل الرفع (أسرع وأخف): أطول ضلع 1600 بكسل، JPEG
  function idShrink(file) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        try {
          const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.82));
        } catch (e) { URL.revokeObjectURL(u); no(e); }
      };
      im.onerror = () => { URL.revokeObjectURL(u); no(new Error("img")); };
      im.src = u;
    });
  }
  function idCard(ac, preview) {
    idClose();
    const w = document.createElement("div");
    w.className = "idc-wrap"; w.setAttribute("data-idc", preview ? "pv" : "1"); w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "idc-t"); if (!preview) w.style.cssText = ID_BG;
    const UP = "📷 صوّر الوثيقة أو اختار صورة";
    w.innerHTML = `<div class="idc">
      ${preview ? `<div class="idc-pv">معاينة: هيك بتطلع للزبون</div>` : ""}
      <div class="idc-ic" aria-hidden="true">🪪</div>
      <h2 id="idc-t">تأكيد الاسم</h2>
      <p class="idc-lead">🔒 حسابك مقفول لحتى نتأكّد من اسمك</p>
      <p class="idc-txt" style="margin-bottom:6px">ما منقبل أسماء وهمية بحسابات <bdi dir="ltr">KO&nbsp;SPORT</bdi>.</p>
      <p class="idc-txt">اسمك عنا هلق: «<b>${esc(ac.name || "")}</b>». اكتب اسمك الحقيقي متل ما هو بالهوية، وارفع صورة الهوية أو جواز السفر أو رخصة السواقة لنتأكّد.</p>
      ${ac.idRej ? `<p class="idc-err">الاسم يلي بعتّو ما طابق الهوية، جرّب مرة تانية.</p>` : ""}
      <form class="idc-form" data-idc-form novalidate>
        <div class="field"><label for="idc-name">اسمك الثلاثي (متل الهوية)</label><input id="idc-name" name="name" autocomplete="name" maxlength="80" placeholder="الاسم، اسم الأب، الكنية"><div class="msg"></div></div>
        <div class="field"><label>شو رح ترفع؟</label><div class="idc-docs" role="radiogroup">${[["id", "🪪 الهوية"], ["pass", "🛂 جواز السفر"], ["drv", "🚗 رخصة السواقة"]].map(([k, t], i) => `<label class="idc-doc"><input type="radio" name="doc" value="${k}"${i ? "" : " checked"}><span>${t}</span></label>`).join("")}</div></div>
        <div class="field"><label for="idc-file">صورة الوثيقة</label>
          <label class="idc-up"><input id="idc-file" type="file" accept="image/*" data-idc-file><span class="idc-up-t" data-idc-pv>${UP}</span></label>
          <div class="msg"></div></div>
        <p class="idc-note">✏️ فيك تخبّي اسم الأم بالصورة، بس لازم يبيّن <b>الاسم الثلاثي</b> و<b>الرقم الوطني</b> واضحين.</p>
        <p class="idc-note">🔒 الصورة ما بيشوفها غير صاحب المتجر، وبتنحذف نهائياً أول ما يتأكّد منها.</p>
        <p class="idc-warn" style="margin:8px 0 0;padding:8px 10px;border-radius:10px;background:#fdecec;color:#8a1c1c;font-size:13px;font-weight:700;line-height:1.6">⚠️ تنبيه: إذا رفعت اسم أو صورة هوية غلط أو مو إلك، رح ينحظر حسابك.</p>
        <button class="btn btn-red idc-send" type="submit">إرسال</button>
        <button class="idc-out" type="button" data-idc-out>مو حسابي؟ اطلع منو</button>
      </form>
    </div>`;
    document.body.appendChild(w); document.documentElement.classList.add("sheet-lock");
    let img = "";
    const f = w.querySelector("[data-idc-form]"), nameEl = w.querySelector("#idc-name"), fileEl = w.querySelector("[data-idc-file]"), pv = w.querySelector("[data-idc-pv]");
    const setErr = (el, m) => { const fd = el.closest(".field"); fd.classList.toggle("err", !!m); fd.querySelector(".msg").textContent = m || ""; };
    fileEl.addEventListener("change", async () => {
      const file = fileEl.files && fileEl.files[0]; if (!file) return;
      setErr(fileEl, ""); pv.textContent = "⏳ لحظة…";
      try { img = await idShrink(file); pv.innerHTML = `<img src="${img}" alt="صورة الهوية"><small>✓ تمام. اكبس هون لتغيّرها</small>`; }
      catch { img = ""; pv.textContent = UP; setErr(fileEl, "ما قدرنا نفتح الصورة، جرّب صورة تانية"); }
    });
    idOutBtn(w, preview);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nm = nameEl.value.replace(/\s+/g, " ").trim(); let bad = false;
      if (nm.split(" ").filter((x) => x.length > 1).length < 3 || /[0-9٠-٩]/.test(nm)) { setErr(nameEl, "اكتب اسمك الثلاثي متل الهوية"); bad = true; }
      else if (!/^[\u0600-\u06FF\s]+$/.test(nm)) { setErr(nameEl, "اكتب اسمك بالعربي متل الهوية"); bad = true; }
      else setErr(nameEl, "");
      if (!img) { setErr(fileEl, "ارفع صورة الهوية أو الجواز أو الرخصة"); bad = true; }
      if (bad) return;
      if (preview) { toast("هي معاينة بس، ما انبعت شي"); return; }
      const btn = f.querySelector(".idc-send"); btn.disabled = true; btn.textContent = "عم نبعت…";
      try {
        const A = acct(), r = await fetch("/api/acct/id", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", authorization: "Bearer " + (A ? A.token : "") }, body: JSON.stringify({ name: nm, img, doc: (f.querySelector('input[name="doc"]:checked') || {}).value || "id" }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          btn.disabled = false; btn.textContent = "إرسال";
          if (j.field === "img") setErr(fileEl, j.error); else if (j.field === "name") setErr(nameEl, j.error); else toast(esc(j.error || "صار خطأ، جرّب كمان مرة"));
          return;
        }
        if (j.account && A) { acctSet({ token: A.token, account: { ...A.account, ...j.account } }); idCheck(); } // (v829) بطاقة «عم نتأكّد»: الحساب بيضل مقفول لحد الموافقة
      } catch { btn.disabled = false; btn.textContent = "إرسال"; toast("ما في نت؟ جرّب كمان مرة"); }
    });
  }

  // ---------- games ----------
  const gamesOn = () => !!(S.design.games && S.design.games.on);
  // مبيعات الفرعين (24/12/2026، v827): صاحب المتجر بيشوف كلشي، وموظف الفرع (account.br من السيرفر) كاشير فرعو بس. branch.js بيتحمّل بس لما تنفتح الصفحة
  const BR_N = { q: "فرع قدسيا", m: "فرع المرجة" };
  const brMine = () => { const x = acct(), r = (x && x.account && x.account.br) || ""; return BR_N[r] ? r : ""; };
  const brOk = (b) => koOwn() || (!!brMine() && b === brMine());
  // (v835) صاحب المتجر من تطبيق الأندرويد: «انت لحالك افتح صفحة متصفح جوّا التطبيق… أول ما ينكبس على الباركود انقلني أنا أو الموظف». الكاميرا المباشرة والطباعة ما بيشتغلو
  // جوّا التطبيق (WebView)، فالكاشير والباركودات والاختبار بينفتحو فوراً بتبويب المتصفح يلي جوّا التطبيق (التطبيق بيفتح الدومين التاني هيك، متل loc.html)، ومعهن تذكرة
  // دخول 15 دقيقة لحتى ما يطلب تسجيل دخول. ko_brin = «كمّل جوّا التطبيق» إذا المتصفح ما فتح. تقارير الفرعين (#/branch) بتضل بالتطبيق
  // (v838، «فتح الكاشير جداً بطيء، بدي سرعة البرق»): التذكرة بتجهز من أول ما يفتح التطبيق وبتتجدّد لحالها، والكبسة بتفتح المتصفح فوراً. والمتصفح يلي دخل مرة ما بيستنّى تذكرة أبداً (ko_brweb).
  // التطبيق على ko-sport.online ← pages.dev/go.html (بتحوّل من الجهاز، go-sw.js). التطبيق على pages.dev ← صفحة الكاشير دغري
  const BRW = { t: "", at: 0, p: null, ph: "" }, brPh = () => String(((acct() || {}).account || {}).phone || ""), brHas = (ms) => !!BRW.t && BRW.ph === brPh() && Date.now() - BRW.at < ms, brOut = () => { try { return IN_APP && !sessionStorage.getItem("ko_brin"); } catch { return IN_APP; } };
  const brTicket = () => { const A = acct(); if (!A) return Promise.resolve(""); if (brHas(5 * 60e3)) return Promise.resolve(BRW.t); const ph = brPh();
    return (BRW.p = BRW.p || fetch("/api/acct/go", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + A.token }, body: "{}" }).then((r) => r.json()).then((j) => { BRW.t = (j && j.t) || ""; BRW.at = Date.now(); BRW.ph = ph; return BRW.t; }).catch(() => "").then((t) => { BRW.p = null; return t; })); };
  const brUrl = (path, t) => (/\/design$/.test(path) && ((path = path.replace(/design$/, "tags")), (t = (t || ".") + ".d")), /* (v906) «تصميم اللصاقة» بتنفتح برابط اللصاقات ومعها «.d» (cash.js): المتصفح يلي لسا على نسخة قديمة بيفتح اللصاقات بدل ما يضيع */ location.hostname === "ko-sport.online" ? `ko-sport.pages.dev/go.html?to=${encodeURIComponent(path)}&t=${t}` : `ko-sport.online/ar${path}?t=${t}`);
  const brKeep = () => { if (IN_APP && !document.hidden && acct() && (koOwn() || brMine())) brTicket(); };
  if (IN_APP) { setTimeout(brKeep, 1500); setInterval(brKeep, 60e3); document.addEventListener("visibilitychange", brKeep); }
  function brWeb(path) {
    const go = (t) => { let gone = false; const seen = () => { if (document.hidden) { gone = true; if (t) try { localStorage.setItem("ko_brweb", "1"); } catch {} } }, u = "https://" + brUrl(path, t); document.addEventListener("visibilitychange", seen);
      try { window.top.location.href = u; } catch { location.href = u; }
      setTimeout(() => { document.removeEventListener("visibilitychange", seen); if (!gone && !document.hidden) brStuck(path, t); }, 4500); };
    if (brHas(12 * 60e3)) return go(BRW.t); // جاهزة من قبل (brTicket): بينفتح بنفس الكبسة
    let was = false; try { was = localStorage.getItem("ko_brweb") === "1"; } catch {} if (was) { brTicket(); return go(""); } // المتصفح داخل من قبل: ما في داعي نستنّى
    toast("عم نفتح الكاشير…"); Promise.race([brTicket(), new Promise((r) => setTimeout(r, 6000, ""))]).then(go);
  }
  function brStuck(path, t) { // التطبيق ما فتح المتصفح
    const it = (pkg) => esc(`intent://${brUrl(path, t)}#Intent;scheme=https;${pkg ? "package=" + pkg + ";" : "action=android.intent.action.VIEW;"}end`);
    openSheet("ما فتح المتصفح؟", `<div style="display:grid;gap:10px"><button type="button" class="btn btn-dark" data-bw>جرّب كمان مرة</button><a class="btn btn-ghost" href="${it("com.android.chrome")}">افتحو بكروم</a><button type="button" class="btn btn-ghost" data-bin>كمّل جوّا التطبيق (بلا كاميرا، بس كتابة رقم الباركود)</button></div>`, (x) => {
      x.querySelector("[data-bw]").onclick = () => { closeSheet(); brWeb(path); }; x.querySelector("[data-bin]").onclick = () => { try { sessionStorage.setItem("ko_brin", "1"); } catch {} closeSheet(); setTimeout(() => (curRoute() === path ? route(null, false) : navTo(path)), 60); }; });
  }
  if (IN_APP) document.addEventListener("click", (e) => { // كبسة على أي رابط كاشير: المتصفح بينفتح، والصفحة يلي بالتطبيق بتضل مكانها
    const a = e.target.closest && e.target.closest("a[href]"), m = a && /\/branch\/(?:[qm](?:\/(?:tags|design))?|test)$/.exec(a.getAttribute("href") || ""); if (!m || !brOut()) return; e.preventDefault(); e.stopImmediatePropagation(); brWeb(m[0]);
  }, true);
  function branchPage(b) {
    if (b && brOut()) { // فتح الصفحة مباشرة (مو من كبسة رابط)
      const path = curRoute(), w = path !== "/branch/test"; document.title = "كاشير الفرع"; app.onclick = null; app.onchange = null;
      app.innerHTML = `<div class="empty" data-brout><b>${w ? "الكاشير بيفتح بصفحة المتصفح" : "الاختبار بيفتح بصفحة المتصفح"}</b>لأن الكاميرا والطباعة ما بيشتغلو جوّا التطبيق<div style="display:grid;gap:14px;justify-items:center;margin-top:18px"><button type="button" class="btn btn-dark" data-bw>افتحو</button><a href="#/account">رجوع لحسابي</a></div></div>`;
      app.querySelector("[data-bw]").onclick = () => brWeb(path); if (document.readyState === "complete") brWeb(path); else addEventListener("load", () => { if (curRoute() === path) brWeb(path); }, { once: true }); return; // بعد ما تخلص الصفحة: الانتقال بنص التحميل بيوقّفو
    }
    app.innerHTML = '<div class="loading">جاري التحميل…</div>'; app.onclick = null; app.onchange = null;
    const go = () => { if (curRoute().split("/")[1] === "branch" && (curRoute().split("/")[2] || "") === b && window.KOBranch) KOBranch.open({ esc, imgW, toast, acct, openSheet, closeSheet, IN_APP, ovOpen, ovShut, web: brWeb, own: koOwn(), sub: curRoute().split("/")[3] || "" }, app, b); };
    if (window.KOBranch) return go();
    const sc = document.createElement("script"); sc.src = ownU("branch.js"); sc.onload = go; sc.onerror = () => { sc.remove(); app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح الكاشير</b>النت ضعيف، جرّب كمان مرة<a href="#/account">رجوع لحسابي</a></div>'; }; document.head.appendChild(sc);
  }
  // فرز البضاعة (24/12/2026، v839): لصاحب المتجر بس. goods.js بيتحمّل بس لما تنفتح الصفحة، وأسماء الأقسام بتجي من السيرفر (ممنوع تنكتب هون: هالملف بيوصل لكل الزباين)
  function goodsPage() {
    document.title = "فرز البضاعة | " + (C.name || ""); app.innerHTML = '<div class="loading">جاري التحميل…</div>'; app.onclick = null; app.onchange = null;
    const go = () => { if (curRoute().split("/")[1] === "goods" && koOwn() && window.KOGoods) KOGoods.open({ esc, imgW, toast, acct, openSheet, closeSheet, openViewer, ovOpen, ovShut, catLabel, wsCat, wsSecOf, wsSubName }, app); };
    if (window.KOGoods) return go();
    const sc = document.createElement("script"); sc.src = ownU("goods.js"); sc.onload = go; sc.onerror = () => { sc.remove(); app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح الفرز</b>النت ضعيف، جرّب كمان مرة<a href="#/account">رجوع لحسابي</a></div>'; }; document.head.appendChild(sc);
  }
  // عرض قسم من الجملة للزباين (v868): #/goods/show/<قسم>/<جوّاني>، من زر بصفحة الفرز. gshow.js لصاحب المتجر بس
  function showPage() {
    document.title = "اعرض للزباين | " + (C.name || ""); app.innerHTML = '<div class="loading">جاري التحميل…</div>'; app.onclick = null; app.onchange = null;
    const go = () => { if (/^\/goods\/show/.test(curRoute()) && koOwn() && window.KOShow) KOShow.open({ esc, imgW, toast, acct, openSheet, closeSheet, openViewer, catLabel }, app); };
    if (window.KOShow) return go();
    const sc = document.createElement("script"); sc.src = ownU("gshow.js"); sc.onload = go; sc.onerror = () => { sc.remove(); app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح الصفحة</b>النت ضعيف، جرّب كمان مرة<a href="#/goods">رجوع لفرز البضاعة</a></div>'; }; document.head.appendChild(sc);
  }
  // «بدها نظرتك» (v864): كل خربطة أو شي مو واضح بالمنتجات، والقرار لصاحب المتجر. decide.js بيتحمّل بس لما تنفتح الصفحة، والبيانات من السيرفر لحسابو بس
  function decidePage() {
    document.title = "بدها نظرتك | " + (C.name || ""); app.innerHTML = '<div class="loading">جاري التحميل…</div>'; app.onclick = null; app.onchange = null;
    const go = () => { if (curRoute().split("/")[1] === "decide" && koOwn() && window.KODecide) KODecide.open({ esc, imgW, toast, acct, openViewer, catLabel }, app); };
    if (window.KODecide) return go();
    const sc = document.createElement("script"); sc.src = ownU("decide.js"); sc.onload = go; sc.onerror = () => { sc.remove(); app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح الصفحة</b>النت ضعيف، جرّب كمان مرة<a href="#/account">رجوع لحسابي</a></div>'; }; document.head.appendChild(sc);
  }
  // دفتر المصاريف (2/1/2027): بيبعتو من واتسابو للبوت، وبيشوفو هون. money.js بيتحمّل بس لما تنفتح الصفحة
  function moneyPage() {
    document.title = "دفتر المصاريف | " + (C.name || ""); app.innerHTML = '<div class="loading">جاري التحميل…</div>'; app.onclick = app.onchange = app.onsubmit = null;
    const go = () => { if (/^\/decide\/money/.test(curRoute()) && koOwn() && window.KOMoney) KOMoney.open({ esc, toast, acct }, app); };
    if (window.KOMoney) return go();
    const sc = document.createElement("script"); sc.src = ownU("money.js"); sc.onload = go; sc.onerror = () => { sc.remove(); app.innerHTML = '<div class="empty"><b>ما قدرنا نفتح الصفحة</b>النت ضعيف، جرّب كمان مرة<a href="#/account">رجوع لحسابي</a></div>'; }; document.head.appendChild(sc);
  }
  // (v892) «شغّل الطابعة على هالكمبيوتر»: من كمبيوتر ويندوز بس، ولصاحب المتجر بس. الشغل كلو بـ setup.js (بيتحمّل بس هون)
  function prnSetH() { return koOwn() && /Windows NT/.test(navigator.userAgent) ? `<section class="acc-card" data-prnsec><h2>🖨️ طابعة اللصاقات</h2><small style="display:block;margin-bottom:12px">الطابعة موصولة على هالكمبيوتر؟ كبسة وحدة بتظبط القياس وكلشي لحالو.</small><div data-prnset></div></section>` : ""; }
  function prnSet() { const box = app.querySelector("[data-prnset]"); if (!box) return; const go = () => { if (box.isConnected && window.KOSetup) KOSetup({ esc, acc: 1, tok: () => (acct() || {}).token || "" }, box, store.get("ko_brb", "") === "q" ? "q" : "m"); }; if (window.KOSetup) return go(); const sc = document.createElement("script"); sc.src = ownU("setup.js"); sc.onload = go; document.head.appendChild(sc); }
  // (v906) صفحة الكاشير المحفوظة بالجهاز (ko-cash، sw.js) ممكن تكون لسا من إصدار قديم ما بيعرف /design، فكانت تضل تعيد الفتح: منمحيها، والجديدة بتنزل مع الكبسة
  let cashOk = 0; function cashNew() { if (cashOk || IN_APP || !window.caches) return; cashOk = 1; (async () => { if (!(await caches.has("ko-cash"))) return; const c = await caches.open("ko-cash"), r = await c.match("/cash.html"); if (r && !(await r.text()).includes("|design")) await c.delete("/cash.html"); })().catch(() => {}); }
  function lblTile() { if (koOwn()) cashNew(); return koOwn() ? `<a class="acc-card acc-pred" href="#/branch/${store.get("ko_brb", "") === "q" ? "q" : "m"}/tags"><span class="apr-l"><b>🏷️ لصاقات الباركود</b><small>اختار المنتج واكتب كم قطعة، ولصاقاتو بتنطبع لحالها</small></span><span class="apr-go">افتح ›</span></a><a class="acc-card acc-pred" href="#/branch/${store.get("ko_brb", "") === "q" ? "q" : "m"}/design"><span class="apr-l"><b>🎨 تصميم اللصاقة</b><small>وين الاسم والقياس والسعر والرمز، وقديش حجمهن. حرّكهن بإيدك</small></span><span class="apr-go">افتح ›</span></a>` : ""; } // (v892) لصاحب المتجر بس
  async function decideTile() { // العدد على بطاقة «حسابي»
    const el = app.querySelector("[data-dcdn]"); if (!el) return;
    try { const r = await fetch("/api/decide/n", { headers: { authorization: "Bearer " + ((acct() || {}).token || "") }, cache: "no-store" }), j = await r.json(); if (r.ok && j.n > 0 && el.isConnected) el.innerHTML = `${j.n === 1 ? "شغلة وحدة ناطرة" : j.n === 2 ? "شغلتين ناطرين" : `<bdi>${j.n}</bdi> ${j.n <= 10 ? "شغلات ناطرين" : "شغلة ناطرة"}`} قرارك. إلك بس`; } catch {}
  }
  function gamesPage() {
    document.title = ((S.design.games || {}).title || "ألعاب") + " | " + (C.name || "");
    app.innerHTML = '<div class="loading">جاري التحميل…</div>';
    const go = () => { if (curRoute().indexOf("/games") === 0 && window.KOGames) KOGames.mount(app, S.design.games || {}, { name: C.name }); };
    if (window.KOGames) return go();
    if (!document.querySelector("link[data-games]")) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/games.css?v=42"; l.dataset.games = ""; document.head.appendChild(l); }
    const sc = document.createElement("script"); sc.src = "/assets/games.js?v=42"; sc.onload = go; sc.onerror = () => { app.innerHTML = '<div class="empty"><b>تعذّر تحميل الألعاب</b></div>'; }; document.head.appendChild(sc);
  }

  // ---------- bottom bar (phones): fully configurable from the dashboard ----------
  const bnMenuTo = () => { const v = ((S.design || {}).bnav || {}).menuTo; return ["browse", "kx", "drawer"].includes(v) ? v : "browse"; };
  // ---------- #/browse: a fast, app-like page with every group and section ----------
  function browse() {
    document.title = "المتجر | " + (C.name || "");
    const cimg = (c) => { const u = c.image || ((products.find((x) => x.inStock && inCat(x, c.name)) || products.find((x) => inCat(x, c.name)) || {}).image) || ""; return u; };
    const seen = new Set();
    const card = (c, k) => { seen.add(c.name); const u = cimg(c); return `<a class="br-card" href="${cHref(c.name)}" style="--i:${k}">${u ? `<img loading="lazy" decoding="async" src="${esc(imgW(u, 360))}"${imgSet(u, CARD_W, TILE_SIZES)} alt="">` : ""}<span class="br-n"><b>${esc(catLabel(c.name))}</b></span></a>`; };
    const groups = C.groups.map((g, i) => {
      const cs = g.cats.map((n) => cats.find((x) => x.name === n)).filter(Boolean); if (!cs.length) return "";
      return `<section class="br-grp" id="brg-${i}"><div class="br-gh"><span class="br-ic">${esc(gIcon(g, i))}</span><h2>${esc(g.name)}</h2><a href="#/g/${encodeURIComponent(g.name)}">الكل ←</a></div><div class="br-grid">${cs.map(card).join("")}</div></section>`;
    }).join("");
    const rest = cats.filter((c) => !seen.has(c.name) && c.count);
    app.innerHTML = `<div class="browse">
      <div class="br-top"><h1>المتجر</h1><form class="br-search" data-br-search><svg viewBox="0 0 24 24" width="18" height="18"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" placeholder="دوّر على منتج أو قسم…" enterkeyhint="search" data-br-q></form></div>
      ${C.groups.length > 1 ? `<nav class="br-chips">${C.groups.map((g, i) => `<button type="button" data-br-go="${i}">${esc(gIcon(g, i))} ${esc(g.name)}</button>`).join("")}</nav>` : ""}
      <a class="br-all" href="#/all"><span><b>كل المنتجات</b><small>${cats.length} قسم</small></span><i>←</i></a>
      <div data-br-list>${groups}${rest.length ? `<section class="br-grp"><div class="br-gh"><span class="br-ic">✨</span><h2>أقسام تانية</h2></div><div class="br-grid">${rest.map(card).join("")}</div></section>` : ""}</div>
    </div>`;
    { const hd = document.querySelector("header"), ch = app.querySelector(".br-chips"); if (hd && ch) { const ps = getComputedStyle(hd).position; ch.style.top = (ps === "sticky" || ps === "fixed" ? hd.offsetHeight : 0) + "px"; } }
    const q = app.querySelector("[data-br-q]");
    liveSearch(q, app.querySelector("[data-br-search]"));
    q.oninput = () => { const t = q.value.trim().toLowerCase(); app.querySelectorAll(".br-card").forEach((a) => (a.hidden = !!t && !a.textContent.toLowerCase().includes(t))); app.querySelectorAll(".br-grp").forEach((g) => (g.hidden = !!t && !g.querySelector(".br-card:not([hidden])"))); };
    app.querySelector("[data-br-search]").onsubmit = (e) => { e.preventDefault(); const t = q.value.trim(); if (t) navTo("#/search/" + encodeURIComponent(t)); };
    app.querySelectorAll("[data-br-go]").forEach((b) => (b.onclick = () => { const el = document.getElementById("brg-" + b.dataset.brGo); if (el) { const hd = document.querySelector("header"); window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - ((hd && hd.offsetHeight) || 0) - 56, behavior: "smooth" }); } }));
  }
  const BIC = { home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", shop: "M4 9h16l-1-5H5zM5 9v11h14V9M9 20v-6h6v6M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0", cart: "M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 20.5h.01M17 20.5h.01", user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0", menu: "M4 6h16M4 12h16M4 18h16", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5", heart: "M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z", phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z", whatsapp: "M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3zM8.5 8.5c.5 3 2.5 5 5.5 5.5l1.5-1.5-2-1-1 .7a4 4 0 0 1-2-2l.7-1-1-2z", game: "M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15.5 14h-7l-1.1 1.8A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4zM8 10v3M6.5 11.5h3M16 11h.01M18 13h.01", tag: "M3 12V4h8l10 10-8 8zM7.5 8h.01", star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z", bell: "M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4", gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7S9 3 7 5s2 2 5 2zM12 7s3-4 5-2-2 2-5 2z", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", truck: "M2 6h12v10H2zM14 9h4l3 3v4h-7zM6 19.5h.01M17 19.5h.01", info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01", mail: "M3 5h18v14H3zM3 6l9 7 9-7", fire: "M12 3s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z", flash: "M13 2 4 14h7l-1 8 9-12h-7z" };
  const BN_DEF = [["الرئيسية", "home", "#/"], ["متجر", "shop", "#/all"], ["السلّة", "cart", "#/cart"], ["حسابي", "user", "#/account"], ["القائمة", "menu", "menu"]];
  const BN_NAV = { "#/": "home", "#/all": "all", "#/cart": "cart", "#/account": "account", "#/games": "games" };
  // the bottom bar as last shown: put back instantly on the next visit (no flash/jump while the page loads)
  function saveBnSnap(nav) {
    try {
      const de = document.documentElement, cs = de.style, v = {}, a = {};
      ["--bn-h", "--bn-w", "--bn-b", "--bn-r", "--bn-ic", "--bn-fs", "--bn-bg", "--bn-fg", "--bn-ac", "--bn-btn", "--bn-n"].forEach((k) => { const x = cs.getPropertyValue(k); if (x) v[k] = x.trim(); });
      ["data-bn-act", "data-bn-lbl", "data-bn-hide", "data-bn-fx", "data-bn-cur", "data-bn-dark", "data-bn-many", "data-bn-btn", "data-bn-jump", "data-bn-fxhome", "data-l-nav", "data-hdr-start"].forEach((k) => { const x = de.getAttribute(k); if (x != null) a[k] = x; });
      localStorage.setItem("ko_bnav", JSON.stringify({ html: nav.innerHTML.replace(/ class="on"/g, "").replace(/ on"/g, '"'), v, a, dk: de.getAttribute("data-theme") === "dark" }));
    } catch {}
  }
  // (v581) صاحب المتجر: «الشريط يلي تحت لما اكبس في بطء، وفي إطار حوالين الرسمة»: الزر بيتعلّم فوراً عند اللمس (قبل ما تفتح الصفحة)، بلا مربع لمس رمادي. هلق لصاحب المتجر بس (html.ko-own)
  // (v826) صاحب المتجر: «أحياناً عم اكبس على زر حسابي وما عم تنتقل»: الزر كان يضوي عند اللمس، بس الصفحة ما بتفتح إلا إذا الموبايل بعت click،
  // وهاد بيلغيه المتصفح إذا الإصبع زاح شوي، أو إذا الصفحة لسا عم تمشي من السكرول. هلق الكبسة بتتنفّذ أول ما ينرفع الإصبع عن الزر (touch-action:none على الشريط بـ store.css)،
  // وحواف الشريط بتحسب لأقرب زر، وإذا الكبسة انلغت الضو بيرجع لزر الصفحة المفتوحة. الماوس ولوحة المفاتيح متل ما هني.
  let bnT = null, bnG = null;
  const bnBtns = (nav) => [...nav.querySelectorAll("a,button")].filter((x) => !x.closest("[data-bn-pop]"));
  const bnLit = () => { const [, a] = curRoute().split("/"), nk = !a ? "home" : ["all", "c", "g", "grp", "search", "browse"].includes(a) ? "all" : ["cart", "checkout"].includes(a) ? "cart" : ["account", "games"].includes(a) ? a : ""; document.querySelectorAll("[data-nav]").forEach((x) => x.classList.toggle("on", !!nk && x.dataset.nav === nk)); };
  document.addEventListener("pointerdown", (e) => {
    bnG = null; if (e.isPrimary === false) return; bnT = null;
    const nav = e.target.closest && e.target.closest(".bnav"); if (!nav || e.button > 0 || e.target.closest("[data-bn-pop]")) return;
    const L = bnBtns(nav), touch = e.pointerType !== "mouse"; let i = L.indexOf(e.target.closest("a,button"));
    if (i < 0) { if (!touch) return; let best = 1e9; L.forEach((x, k) => { const r = x.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2); if (r.width && d < best) { best = d; i = k; } }); if (i < 0) return; }
    if (touch) bnT = { id: e.pointerId, i, t: Date.now() };
    const it = L[i]; if (!it.dataset.nav) return;
    nav.querySelectorAll("[data-nav].on").forEach((x) => x !== it && x.classList.remove("on")); it.classList.add("on");
  }, { passive: true });
  document.addEventListener("pointerup", (e) => {
    const T = bnT; if (!T || e.pointerId !== T.id) return; bnT = null;
    const nav = document.querySelector("[data-bnav]"), it = nav && bnBtns(nav)[T.i]; if (!it) return; // بالرقم مو بالعنصر: الشريط ممكن ينرسم من جديد بنص الكبسة
    if (it.target) { bnLit(); return; } // رابط برّا الموقع (واتساب): بيضل على كبسة المتصفح
    const r = it.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if (Date.now() - T.t > 900 || e.clientX < r.left - 16 || e.clientX > r.right + 16 || e.clientY < n.top - 40 || e.clientY > n.bottom + 16) { bnLit(); return; }
    tapGhost = 0; bnG = { t: Date.now(), x: e.clientX, y: e.clientY }; it.click();
  });
  document.addEventListener("pointercancel", (e) => { if (bnT && e.pointerId === bnT.id) { bnT = null; bnLit(); } });
  // الـclick يلي بيبعتو المتصفح بعد نفس اللمسة: انعملت خلص، فما منعيدها (بتنمحى مع أي لمسة جديدة)
  window.addEventListener("click", (e) => { if (bnG && e.isTrusted && Date.now() - bnG.t < 700 && Math.abs(e.clientX - bnG.x) < 40 && Math.abs(e.clientY - bnG.y) < 40) { bnG = null; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  // (14/12/2026) صاحب المتجر: «حط زر 3 نقاط، ولما يكبس يطلعو زر العملة والليلي، لأنو كانو كتير صغار»: خانة «المزيد» بتفتح نافذة صغيرة فيها الزرين بحجم كبير
  const bnStack = (a, b) => (a && b ? `<div class="bn-more"><button type="button" class="bn-more-btn" data-action="more" aria-label="المزيد" aria-expanded="false"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.9" fill="currentColor"/><circle cx="12" cy="12" r="1.9" fill="currentColor"/><circle cx="19" cy="12" r="1.9" fill="currentColor"/></svg><span>المزيد</span></button><div class="bn-more-pop" data-bn-pop hidden>${a}${b}</div></div>` : a + b);
  // (v724) صاحب المتجر: «تحت بدّي زر المتجر يكون بالنص، بس زر العملة والليلي بدّي ياهن ظاهرين»: بالمعاينات العملة والليلي بخانة وحدة جنب بعض (ظاهرين، مش بـ «المزيد»)، فبيضلّو 5 خانات والمتجر بالنص
  const bnDuo = (a, z) => (a && z ? `<div class="bn-duo">${a}${z}</div>` : a + z);
  let bnPopY = null;
  const bnPop = (open) => { const p = document.querySelector(".bnav [data-bn-pop]"), b = document.querySelector(".bnav .bn-more-btn"); if (!p) return; p.hidden = !open; if (open) bnPopY = scrollY; if (b) { b.setAttribute("aria-expanded", open ? "true" : "false"); b.classList.toggle("on", open); } };
  // النافذة بتضل مفتوحة بعد تبديل العملة أو الليلي؛ بتتسكّر بس بكبسة برّاها أو إذا راح لصفحة تانية
  document.addEventListener("click", (e) => { const p = document.querySelector(".bnav [data-bn-pop]"); if (p && !p.hidden && !e.target.closest(".bn-more")) bnPop(false); }, true);
  addEventListener("hashchange", () => bnPop(false)); addEventListener("popstate", () => bnPop(false));
  // (15/12/2026) صاحب المتجر: النافذة بتختفي كمان إذا عمل سكرول (أكتر من 12px من مكان ما فتحها)، وبكبسة تانية على «المزيد»
  addEventListener("scroll", () => { const p = document.querySelector(".bnav [data-bn-pop]"); if (!p || p.hidden) { bnPopY = null; return; } if (bnPopY == null) bnPopY = scrollY; else if (Math.abs(scrollY - bnPopY) > 12) { bnPopY = null; bnPop(false); } }, { passive: true });
  function renderBnav(d) {
    const nav = document.querySelector("[data-bnav]"); if (!nav) return;
    const b = d.bnav || {}, root = document.documentElement.style, HX = /^#[0-9a-f]{6}$/i;
    let items = Array.isArray(b.items) && b.items.length ? b.items : BN_DEF.map(([label, icon, link]) => ({ label, icon, link }));
    items = items.slice(0, 6);
    // (14/12/2026) صاحب المتجر: «اضف زر السلة جنب زر المتجر بالشريط تحت»: إذا الشريط ما فيه سلة، منحطها لحالها جنب «متجر» (مع عدد القطع)
    // (v878) صاحب المتجر 28/12/2026: «تحت شيل السلة وخلي زر تبديل العملة والليلي ظاهرين»: بالنسخة النهائية (حسابو بس). السلة فوق بالهيدر، والمتجر بيضل بالنص (3 + العملة + الليلي)
    const kf = kthId() === "final"; if (kf) items = items.filter((it) => it.link !== "#/cart");
    if (!kf && !items.some((it) => it.link === "#/cart")) { let si = items.findIndex((it) => it.link === "#/all" || it.link === "#/browse"); if (si < 0) si = items.findIndex((it) => it.link === "menu" || it.link === "explore"); items = items.slice(); items.splice(si < 0 ? items.length : si + 1, 0, { label: "السلّة", icon: "cart", link: "#/cart" }); }
    const set = (k, v) => (v === "" || v == null ? root.removeProperty(k) : root.setProperty(k, v));
    const n = (v, lo, hi) => (v !== "" && v != null && +v >= lo && +v <= hi ? +v : null);
    set("--bn-h", n(b.height, 44, 120) ? n(b.height, 44, 120) + "px" : ""); set("--bn-w", n(b.width, 50, 100) ? n(b.width, 50, 100) + "%" : "");
    set("--bn-b", n(b.bottom, 0, 40) != null ? n(b.bottom, 0, 40) + "px" : ""); set("--bn-r", n(b.radius, 0, 40) != null ? n(b.radius, 0, 40) + "px" : "");
    set("--bn-ic", n(b.iconSize, 14, 40) ? n(b.iconSize, 14, 40) + "px" : ""); set("--bn-fs", n(b.labelSize, 8, 18) ? n(b.labelSize, 8, 18) + "px" : "");
    // colours: always readable; in dark mode the bar follows the dark header instead of the light colours picked for day
    const dkm = document.documentElement.getAttribute("data-theme") === "dark";
    let hb = getComputedStyle(document.documentElement).getPropertyValue("--c-hdr-bg").trim();
    if (!HX.test(hb)) hb = dkm ? "#16161c" : "#121212";
    const bbg = !dkm && HX.test(b.bg || "") ? b.bg : hb;
    const exact = b.exact === true && !dkm; // «exact»: the colours exactly as picked (no automatic contrast fix)
    set("--bn-bg", bbg); set("--bn-fg", exact && HX.test(b.fg || "") ? b.fg : readable(bbg, dkm ? "" : b.fg, 4.5)); set("--bn-ac", exact && HX.test(b.active || "") ? b.active : readable(bbg, HX.test(b.active || "") ? b.active : d.primary, 3));
    set("--bn-btn", HX.test(b.btnBg || "") ? b.btnBg : ""); document.documentElement.setAttribute("data-bn-btn", HX.test(b.btnBg || "") ? "on" : "off");
    document.documentElement.setAttribute("data-bn-jump", b.jump === false ? "off" : "on"); document.documentElement.setAttribute("data-bn-fxhome", b.fxHome === false ? "off" : "on");
    const de = document.documentElement; de.setAttribute("data-bn-act", ["color", "pill", "dot", "none"].includes(b.activeStyle) ? b.activeStyle : "color");
    de.setAttribute("data-bn-lbl", b.showLabels === false ? "off" : "on"); de.setAttribute("data-bn-hide", b.hideScroll === true ? "on" : "off");
    const fx = ["none", "pulse", "fire", "glow", "bounce", "shine"].includes(b.fx) ? b.fx : b.fx == null ? "fire" : "none", fxOn = ["main", "all", "cart"].includes(b.fxOn) ? b.fxOn : "main";
    de.setAttribute("data-bn-fx", fx);
    // (19/12/2026، v710) صاحب المتجر: «بالستوديو والنسخة النهائية في بس زر العملة، ما في زر الليلي والنهاري، خلّيه دايماً»: بالمعاينات زر الليلي/النهاري دايماً موجود ولحالو (مش جوّا «المزيد»)
    // (v815: النهائي صار متل الزبون، العملة والليلي ضمن «المزيد». v878: رجعو ظاهرين بالنهائي، وبلا سلة)
    const kPrev = kf || kthId() === "studio";
    const darkIn = kPrev || b.darkBtn !== false || (d.darkBtn === true && d.darkPos === "bnav"), toBrowse = bnMenuTo() === "browse", curIn = bnCurOn();
    de.setAttribute("data-bn-cur", curIn ? "on" : "off"); de.setAttribute("data-bn-dark", darkIn ? "on" : "off");
    de.setAttribute("data-hdr-start", (d.hdrStart || "cart") === "cart" && LAY.nav !== "off" ? "cart" : "menu"); // without the bottom bar the menu button has to stay
    // (14/12/2026) صاحب المتجر: «حط زر العملة والليلي فوق بعض لحتى يضل المتجر بالنص»: التنين بخانة وحدة (bn-stack)
    { const tot = items.length + (darkIn && curIn && !kPrev ? 1 : (darkIn ? 1 : 0) + (curIn ? 1 : 0)); /* (v795) بالنهائي: العملة والليلي زرّين عاديين بالشريط */ set("--bn-n", tot); de.setAttribute("data-bn-many", tot - (kPrev && darkIn && curIn ? 1 : 0) > 5 ? "on" : "off"); }
    const key = JSON.stringify(["m1", items, C.whatsapp, gamesOn(), fx, fxOn, darkIn, toBrowse, curIn, dkm, kPrev]); if (nav.dataset.key === key) { renderBnCur(); return; } nav.dataset.key = key;
    let mainI = items.findIndex((it) => it.link === "menu" || it.link === "explore"); if (mainI < 0) mainI = items.findIndex((it) => it.link === "#/all"); if (mainI < 0) mainI = Math.floor(items.length / 2);
    const fxIdx = (i, it) => fx !== "none" && (fxOn === "all" || (fxOn === "cart" ? it.link === "#/cart" : i === mainI));
    const allTaken = items.some((it) => it.link === "#/all" || it.link === "#/browse");
    const popWas = !!(nav.querySelector("[data-bn-pop]") && !nav.querySelector("[data-bn-pop]").hidden);
    queueMicrotask(() => { if (popWas) bnPop(true); }); // الليلي بيعيد رسم الشريط: رجّع نافذة «المزيد» مفتوحة
    nav.innerHTML = items.map((it, i) => {
      const link = String(it.link || "") /* صاحب المتجر (16 تشرين التاني 2026): «متجر» بيفتح كل المنتجات فوراً، وشريط الأقسام فوقها */, path = BIC[it.icon] || BIC.star, label = esc(it.label || ""), fc = (fxIdx(i, it) ? ' class="bn-fx"' : "") + (HX.test(it.color || "") ? ` data-bi style="--bi:${it.color}"` : "");
      const svg = `<svg viewBox="0 0 24 24"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const inner = svg + (label ? `<span>${label}</span>` : "") + (link === "#/cart" ? '<b class="cart-count" data-cart-count hidden>0</b>' : "");
      if (link === "menu" || link === "search" || link === "explore") return `<button type="button"${fc} data-action="${link}"${link === "menu" && toBrowse && !allTaken ? ' data-nav="all"' : ""} aria-label="${label}">${inner}</button>`;
      const href = link === "wa" ? (C.whatsapp ? "https://wa.me/" + C.whatsapp : "#/") : link === "games" ? "#/games" : link || "#/";
      const ext = /^https?:/.test(href) || /^tel:/.test(href);
      return `<a${fc} href="${esc(href)}" data-nav="${BN_NAV[href] || (href === "#/browse" ? "all" : "")}"${ext ? ' target="_blank" rel="noopener"' : ""} aria-label="${label}">${inner}</a>`;
    }).join("") + (kPrev ? (x, y) => x + y : bnStack)((curIn ? `<button type="button" class="bn-cur" data-action="cur" aria-label="تبديل العملة"><i class="bn-cur-ic"><b>$</b></i>${b.showLabels === false ? "" : "<span>العملة</span>"}</button>` : ""), (darkIn ? `<button type="button" class="bn-dark" data-action="dark" aria-label="الوضع الداكن"><svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>${b.showLabels === false ? "" : `<span class="lb-night">ليلي</span><span class="lb-day">نهاري</span>`}</button>` : ""));
    renderCount(); renderBnCur();
    const cur = document.body.dataset.page, nk = !cur || cur === "home" ? "home" : BN_NAV["#/" + cur] || ""; nav.querySelectorAll("[data-nav]").forEach((x) => x.classList.toggle("on", x.dataset.nav === nk && !!nk));
    saveBnSnap(nav);
  }

  // ---------- currency: today's rate + the visitor's switch ----------
  try { const c = JSON.parse(localStorage.getItem("ko_fxr") || "null"); if (c && c.rate > 0) FXR = c.rate; } catch {}
  let fxLoaded = false;
  function loadRate() {
    if (fxLoaded) return; fxLoaded = true;
    fetch("/api/rate").then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j || !(j.rate > 0)) return;
      const changed = Math.abs(j.rate - FXR) > 0.0001; FXR = j.rate;
      try { localStorage.setItem("ko_fxr", JSON.stringify({ rate: j.rate, at: Date.now() })); } catch {}
      if (changed && curMode() === "syp") { renderCurSw(); rerenderPrices(); }
      renderBnav(S.design);
    }).catch(() => {});
  }
  function toggleCur() { const m = curMode() === "syp" ? "usd" : "syp"; try { localStorage.setItem("ko_cur", m); localStorage.setItem("ko_cur_seen", "1"); } catch {} renderCurSw(); rerenderPrices(); renderCount(); renderBnCur();
    document.querySelectorAll(".bnav .bn-cur").forEach((x) => { x.classList.remove("flip"); void x.offsetWidth; x.classList.add("flip"); });
    toast(m === "syp" ? "💱 صارت الأسعار بالليرة السورية (ل.س)" : "💱 صارت الأسعار بالدولار ($)"); }
  const bnCurOn = () => { const f = S.fx || {}, b = (S.design || {}).bnav || {}; return b.curBtn !== false && f.visitor !== false && (FXR > 0 || f.mode === "syp"); };
  function renderBnCur() { const m = curMode(); let seen = false; try { seen = !!localStorage.getItem("ko_cur_seen"); } catch {}
    // until the visitor tries it once, the currency button pulses gently so people notice it
    document.querySelectorAll(".bnav .bn-cur").forEach((x) => { x.querySelector("b").textContent = m === "syp" ? "ل.س" : "$"; x.classList.toggle("syp", m === "syp"); x.classList.toggle("hint", !seen); }); }
  function rerenderPrices() { const keep = window.scrollY; route(null, true); window.scrollTo(0, keep); }
  function renderCurSw() {
    const f = S.fx || {}, want = f.visitor !== false && (FXR > 0 || f.mode === "syp");
    let b = document.querySelector("[data-cur-sw]");
    if (!want) { if (b) { b.remove(); if (window.KOFx) KOFx.toolsTidy(); } return; }
    const host = window.KOFx ? KOFx.tools(S.design.darkBtn === true && S.design.darkPos === "hdr-start") : document.querySelector(".top-in"); if (!host) return;
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "cur-sw"; b.dataset.curSw = ""; b.setAttribute("aria-label", "تغيير العملة"); b.onclick = toggleCur; }
    if (b.parentNode !== host) host.insertBefore(b, host.firstChild);
    const m = curMode(); b.innerHTML = `<span class="${m === "usd" ? "on" : ""}"><b>$</b></span><span class="${m === "syp" ? "on" : ""}"><b>ل.س</b></span>`;
  }

  // ---------- chrome ----------
  // (v845) «يلا غو، القدموس، العودة، مسارات» من شركات الشحن الشغّالة بلوحة التحكم (نفس shipNames بالسيرفر)
  const shipNames = () => (C.carriers || []).map((c) => { const n = String(c.name || "").trim(), m = /\(([^)]+)\)\s*$/.exec(n); return (m ? m[1] : n.replace(/^شركة\s+/, "").replace(/\s+للشحن$/, "")).trim(); }).filter(Boolean);
  function chrome() {
    renderBnav(S.design);
    renderCurSw(); loadRate();
    $("[data-groups]").innerHTML = `<a href="#/">الرئيسية</a>` + C.groups.map((g) => `<a href="#/g/${encodeURIComponent(g.name)}">${esc(g.name)}</a>`).join("") + `${gamesOn() ? `<a href="#/games">🎮 ${esc(S.design.games.title || "ألعاب")}</a>` : ""}<a href="#/all">كل المنتجات</a>`;
    if (LAY.drawer === "accordion") {
      const ics = ["#e5484d", "#3e63dd", "#30a46c", "#f76b15", "#8e4ec6", "#0090ff", "#d6409f"];
      const soc = (href, label, path) => href ? `<a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${label}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="${path}" fill="currentColor"/></svg></a>` : "";
      $("[data-drawer-body]").innerHTML = `<div class="dw-head"><span class="logo">${$("[data-logo]").innerHTML}</span><button type="button" class="dw-x" data-action="close-menu" aria-label="إغلاق">✕</button></div>
        <div class="dw-list">${C.groups.map((g, i) => `<details class="dw-grp"><summary><span class="dw-ic" style="color:${ics[i % ics.length]}"><svg viewBox="0 0 24 24" width="18" height="18"><rect x="4" y="4" width="16" height="16" rx="${[8, 3, 8, 3, 6][i % 5]}" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></span><span class="dw-name">${esc(g.name)}</span><i class="dw-pm" aria-hidden="true"></i></summary>
          <div class="dw-cats">${g.cats.map((c) => cats.find((x) => x.name === c)).filter(Boolean).map((c) => `<a href="${cHref(c.name)}">${esc(catLabel(c.name))}</a>`).join("")}</div></details>`).join("")}
          <a class="dw-all" href="#/all"><span class="dw-ic" style="color:#6e56cf">${ICON.grid}</span><span class="dw-name">جميع المنتجات بصفحة واحدة</span></a></div>
        ${/; wv\)|appcreator/i.test(navigator.userAgent || "") || matchMedia("(display-mode: standalone)").matches || navigator.standalone === true ? "" : `<div class="dw-app"><small>حمّل التطبيق</small><div>${DEV !== "ios" ? `<a class="app-dl-btn sm" href="${APP_AND}" target="_blank" rel="noopener">▶ ${DEV === "android" ? "حمّل من Google Play" : "أندرويد"}</a>` : ""}${DEV !== "android" ? `<a class="app-dl-btn sm" href="${APP_IPH}" data-ios-install> ${DEV === "ios" ? "حمّل على الآيفون" : "آيفون"}</a>` : ""}</div></div>`}
        <div class="dw-social"><small>تابعنا على</small><div>
          ${soc(C.facebook, "فيسبوك", "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8z")}
          ${soc(KO_MAP, "موقعنا عالخريطة", "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zm0-14a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z")}
          ${soc(KO_PLAY, "تطبيقنا على Google Play", "M4 3.5v17l9-8.5-9-8.5zm10.2 7.4 2.6-2.5L6.6 2.6l7.6 8.3zm0 2.2-7.6 8.3 10.2-5.8-2.6-2.5zm3.9-3.6-2.4 2.5 2.4 2.5 2.9-1.6c.8-.5.8-1.3 0-1.8l-2.9-1.6z")}
          ${soc(C.instagram, "إنستغرام", "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm5-9.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3z")}
          ${soc(C.whatsapp ? "https://wa.me/" + C.whatsapp : "", "واتساب", "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1 .1-1.2z")}
        </div></div>`;
    } else $("[data-drawer-body]").innerHTML = `<a href="#/all"><b>كل المنتجات</b></a>` + C.groups.map((g) => `<h4>${esc(g.name)}</h4>` + g.cats.map((c) => cats.find((x) => x.name === c)).filter(Boolean).map((c) => `<a href="${cHref(c.name)}">${esc(catLabel(c.name))}</a>`).join("")).join("");
    const pgs = (S.pages || []).filter((x) => x.on !== false && x.footer !== false);
    const fp = $("[data-foot-pages]"); if (fp) { fp.innerHTML = pgs.map((x) => `<a href="#/page/${encodeURIComponent(x.slug)}">${esc(x.title)}</a>`).join(""); fp.hidden = !pgs.length; }
    const dwl = document.querySelector(".dw-list"); if (dwl && pgs.length) dwl.insertAdjacentHTML("beforeend", `<div class="dw-pages">${pgs.map((x) => `<a href="#/page/${encodeURIComponent(x.slug)}">${esc(x.title)}</a>`).join("")}</div>`);
    let wf = $("[data-wa-float]");
    if (false) { // the floating WhatsApp button was removed on purpose
      if (!wf) { wf = document.createElement("a"); wf.className = "wa-float"; wf.dataset.waFloat = ""; wf.target = "_blank"; wf.rel = "noopener"; wf.setAttribute("aria-label", "راسلنا على واتساب"); wf.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.4 12c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1 .1-1.2z"/></svg>'; document.body.appendChild(wf); }
      wf.href = `https://wa.me/${C.whatsapp}`;
    } else if (wf) wf.remove();
    $("[data-tagline]").textContent = C.tagline;
    $("[data-address]").textContent = C.address;
    { const e = $("[data-ship]"), L = shipNames(); if (e) { e.hidden = !L.length; e.textContent = L.length ? "🚚 منشحن مع: " + L.join("، ") : ""; } }
    $("[data-wa]").href = `https://wa.me/${C.whatsapp}`;
    $("[data-fb]").href = C.facebook;
    $("[data-ig]").href = C.instagram;
    const mp = $("[data-map]"); if (mp) mp.href = KO_MAP;
    document.querySelectorAll("[data-play]").forEach((pl) => (pl.href = KO_PLAY));
    // «حمّل التطبيق»: Google Play لأندرويد، وللآيفون خطوات «إضافة إلى الشاشة الرئيسية» (بيفتح الموقع متل تطبيق)
    { const box = $("[data-app-dl]"), ua = navigator.userAgent || "";
      document.querySelectorAll(".foot-soc [data-app-only]").forEach((x) => { x.hidden = /; wv\)|appcreator/i.test(ua) || matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; });
      document.querySelectorAll(".foot-soc [data-play]").forEach((x) => { x.href = APP_AND; });
      if (box) {
        box.hidden = /; wv\)|appcreator/i.test(ua) || matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
        const pl = box.querySelector("[data-play]"), ib = box.querySelector("[data-ios-install]");
        if (pl) { pl.href = APP_AND; pl.hidden = DEV === "ios"; }
        if (ib) ib.hidden = DEV === "android";
        const t = box.querySelector("b"); if (t) t.textContent = DEV === "ios" ? "حمّل تطبيق KO SPORT على الآيفون" : DEV === "android" ? "حمّل تطبيق KO SPORT لأندرويد" : "حمّل تطبيق KO SPORT";
      } }
    appBanner();
    // جاي من رابط المجيب ko-sport.online/app عالآيفون: منفتحلو خطوات التثبيت لحالها
    try { if (new URLSearchParams(location.search).get("install") === "ios") setTimeout(iosInstall, 700); } catch {}
  }
  // شريط «حمّل تطبيقنا»: بس لزوار أندرويد من المتصفح (مو جوّا التطبيق نفسو)، وبيختفي إذا سكّرو
  function iosInstall() {
    const ua = navigator.userAgent || "", ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const safari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV/i.test(ua);
    const share = `<svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:-4px"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
    const steps = !ios
      ? `<p class="ios-note">هالطريقة للآيفون. افتح موقعنا <b>ko-sport.online</b> من الآيفون بمتصفح <b>Safari</b> واكبس نفس الزر.</p>`
      : `${safari ? "" : `<p class="ios-note">⚠️ افتح الموقع بمتصفح <b>Safari</b> (مو من إنستغرام أو فيسبوك أو كروم)، بعدين اتبع الخطوات.</p>`}
        <ol class="ios-steps">
          <li><span class="n">1</span><span>اكبس زر <b>المشاركة</b> ${share} تحت الشاشة (أو فوق بالآيباد)</span></li>
          <li><span class="n">2</span><span>انزل لتحت واختار <b>«إضافة إلى الشاشة الرئيسية»</b> ➕</span></li>
          <li><span class="n">3</span><span>اكبس <b>«إضافة»</b> فوق، وبيطلع أيقونة <b>KO SPORT</b> على شاشتك، بتفتح متل التطبيق تماماً ✨</span></li>
        </ol>`;
    openSheet("تثبيت KO SPORT على الآيفون", `<div class="ios-install">${steps}</div>`);
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-ios-install]")) { e.preventDefault(); iosInstall(); } });
  function appBanner() {
    try {
      const ua = navigator.userAgent || "";
      // (14/12/2026) صاحب المتجر: الشريط بالرئيسية بس، بكل زيارة، للآيفون والأندرويد لحتى يثبّت التطبيق؛ جوّا التطبيق ما بيطلع أبداً؛
      // «✕» بيسكّرو لهالزيارة بس (sessionStorage)، ولما يطلع من الموقع ويرجع بيرجع يطلع
      if ((DEV !== "android" && DEV !== "ios") || /; wv\)|appcreator|AppCreator24/i.test(ua) || matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) return;
      try { localStorage.removeItem("ko-app-hide"); localStorage.removeItem("ko-app-once"); } catch {} // الإغلاق القديم كان للأبد
      if (sessionStorage.getItem("ko-app-hide") || document.querySelector(".app-bar")) return;
      const b = document.createElement("div");
      b.className = "app-bar";
      b.innerHTML = DEV === "ios"
        ? `<img src="/brand/fav-96.png?v=5" alt="" width="34" height="34"><span><b>تطبيق KO SPORT للآيفون</b><small>تسوّق أسرع من موبايلك</small></span><a href="${APP_IPH}" data-ios-install>حمّل</a><button type="button" aria-label="إغلاق">✕</button>`
        : `<img src="/brand/fav-96.png?v=5" alt="" width="34" height="34"><span><b>تطبيق KO SPORT لأندرويد</b><small>تسوّق أسرع من موبايلك</small></span><a href="${APP_AND}" target="_blank" rel="noopener">حمّل</a><button type="button" aria-label="إغلاق">✕</button>`;
      b.querySelector("button").onclick = () => { b.remove(); try { sessionStorage.setItem("ko-app-hide", "1"); } catch {} };
      document.body.appendChild(b);
    } catch {}
  }
  const closeMenu = () => { $("[data-drawer]").hidden = true; closeExplorer(true); };
  { const dw = $("[data-drawer]"); if (dw && CLEAN) new MutationObserver(() => { if (!dw.hidden) ovOpen("drawer", () => { dw.hidden = true; }); else ovShut("drawer"); }).observe(dw, { attributes: true, attributeFilter: ["hidden"] }); }
  // ---------- products explorer: the page blurs, the main groups pop up; picking one lifts it to the top and its sections appear ----------
  let kx = null;
  const GROUP_IC = ["🥊", "🏋️", "⚽", "🎒", "🏃", "🧤", "🎾", "🏊"];
  const gIcon = (g, i) => { const m = ((S.design.kx || {}).gIcons || {})[g.name]; return m ? String(m).slice(0, 4) : GROUP_IC[i % GROUP_IC.length]; };
  function openExplorer() {
    if (kx) { closeExplorer(); return; }
    const K = (S.design && S.design.kx) || {}, pk = (v, l, d) => (l.includes(v) ? v : d), num = (v, d, lo, hi) => (v === "" || v == null || isNaN(+v) ? d : Math.min(hi, Math.max(lo, +v)));
    const el = document.createElement("div");
    el.className = `kx kg-${pk(K.gStyle, ["cards", "words", "grid", "circles"], "cards")} kc-${pk(K.cStyle, ["tiles", "circles", "list"], "tiles")} ka-${pk(K.anim, ["pop", "slide", "zoom", "fade", "flip", "drop"], "pop")}${K.counts === false ? " no-counts" : ""}${K.icons === false ? " no-icons" : ""}`;
    const sp = { fast: 0.6, normal: 1, slow: 1.6 }[pk(K.speed, ["fast", "normal", "slow"], "normal")];
    el.style.cssText = `--kx-blur:${num(K.blur, 16, 0, 40)}px;--kx-dim:${num(K.dim, 45, 0, 90) / 100};--kx-sp:${sp};--kx-cols:${num(K.cCols, 2, 1, 4)};--kx-cs:${num(K.cStart, 45, 0, 75)};--kx-gpos:${{ top: "flex-start", center: "center", bottom: "flex-end" }[pk(K.gPos, ["top", "center", "bottom"], "center")]}${/^#[0-9a-f]{6}$/i.test(K.tint || "") ? `;--kx-tint:${K.tint}` : ""}`;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "الأقسام");
    el.innerHTML = `<div class="kx-bg" data-kx-close></div><div class="kx-in"><div class="kx-top"><button type="button" class="kx-back" data-kx-back hidden aria-label="رجوع">‹ رجوع</button><span class="kx-title" data-kx-title></span><button type="button" class="kx-x" data-kx-close aria-label="إغلاق">✕</button></div><div class="kx-stage" data-kx-stage></div></div>`;
    document.body.appendChild(el); document.documentElement.classList.add("kx-open"); kx = { el };
    ovOpen("kx", () => closeExplorer());
    showGroups(true);
    el.addEventListener("click", onKx);
  }
  function closeExplorer(now) {
    if (!kx) return; const el = kx.el; kx = null; ovShut("kx");
    document.documentElement.classList.remove("kx-open");
    if (now) { el.remove(); return; }
    el.classList.add("out"); setTimeout(() => el.remove(), 320);
  }
  function showGroups(first) {
    const st = kx.el.querySelector("[data-kx-stage]"); kx.g = null;
    kx.el.querySelector("[data-kx-back]").hidden = true; kx.el.querySelector("[data-kx-title]").textContent = "";
    st.className = "kx-stage kx-groups";
    st.innerHTML = C.groups.map((g, i) => {
      return `<button type="button" class="kx-g" data-kx-g="${i}" style="--i:${i}"><span class="kx-ic">${esc(gIcon(g, i))}</span><b>${esc(g.name)}</b></button>`;
    }).join("") + `<a class="kx-g kx-all" href="#/all" style="--i:${C.groups.length}"><span class="kx-ic">🛍️</span><b>كل المنتجات</b></a>`;
    if (!first) st.querySelectorAll(".kx-g").forEach((x) => x.classList.add("again"));
  }
  function showCats(i, btn) {
    const g = C.groups[i]; if (!g) return; kx.g = i;
    const st = kx.el.querySelector("[data-kx-stage]"), title = kx.el.querySelector("[data-kx-title]");
    // the chosen word flies up to the title, the others fade away
    const from = btn.getBoundingClientRect();
    title.innerHTML = `<span class="kx-ic">${esc(gIcon(g, i))}</span>${esc(g.name)}`;
    const to = title.getBoundingClientRect();
    st.querySelectorAll(".kx-g").forEach((x) => { if (x !== btn) x.classList.add("gone"); });
    if (title.animate && !document.documentElement.classList.contains("reduce")) title.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(1.15)`, opacity: 0.6 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
    btn.classList.add("lift");
    kx.el.querySelector("[data-kx-back]").hidden = false;
    setTimeout(() => {
      if (!kx || kx.g !== i) return;
      const list = g.cats.map((c) => cats.find((x) => x.name === c)).filter(Boolean);
      st.className = "kx-stage kx-cats";
      st.innerHTML = list.map((c, k) => `<a class="kx-c" href="${cHref(c.name)}" style="--i:${k}"><span class="kx-cimg">${c.image ? `<img src="${esc(img(c.image))}" alt="" loading="lazy">` : ""}</span><b>${esc(catLabel(c.name))}</b></a>`).join("") || `<p class="kx-empty">ما في أقسام هون</p>`;
    }, 260);
  }
  function onKx(e) {
    if (e.target.closest("[data-kx-close]")) { closeExplorer(); return; }
    if (e.target.closest("[data-kx-back]")) { showGroups(false); return; }
    const g = e.target.closest("[data-kx-g]"); if (g) { showCats(+g.dataset.kxG, g); return; }
    if (e.target.closest("a[href]")) setTimeout(() => closeExplorer(), 0);
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && kx) closeExplorer(); });
  addEventListener("hashchange", () => { if (kx) closeExplorer(); });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-action=more]")) { const p = document.querySelector(".bnav [data-bn-pop]"); bnPop(!!(p && p.hidden)); return; }
    if (e.target.closest("[data-action=dark]")) { if (window.KOFx) KOFx.toggle(); return; }
    if (e.target.closest("[data-action=cur]")) { toggleCur(); return; }
    if (e.target.closest(".bnav [data-action=menu]") && bnMenuTo() === "browse") { e.preventDefault(); if (kx) closeExplorer(true); closeMenu(); navTo("#/browse"); return; }
    if (e.target.closest(".bnav [data-action=menu]") && bnMenuTo() === "drawer") { e.preventDefault(); if (kx) closeExplorer(true); $("[data-drawer]").hidden = false; return; }
    if (e.target.closest("[data-action=explore]") || (e.target.closest("[data-action=menu]") && (S.design.kx || {}).on !== false)) { e.preventDefault(); openExplorer(); return; }
    if (kx && e.target.closest(".bnav")) closeExplorer();
    if (e.target.closest("[data-action=menu]")) $("[data-drawer]").hidden = false;
    if (e.target.closest("[data-action=search]")) { const t = $(".top"); t.classList.toggle("so"); if (t.classList.contains("so")) $("[data-search] input").focus(); }
    if (e.target.closest("[data-action=close-menu]") || e.target.matches("[data-drawer]")) closeMenu();
    const now = e.target.closest("[data-buynow]");
    if (now) { if (addToCart(now.dataset.buynow, "", 1, true) !== false) navTo("#/checkout"); return; }
    const gp = e.target.closest("[data-gp]"); // (v845) «سجّل لتشوف السعر»: بعد الدخول بيرجع على نفس المنتج
    if (gp) { e.preventDefault(); fnEv("gp", "", 1); loginGo("#/p/" + encodeURIComponent(gp.dataset.gp)); return; }
    if (e.target.closest("[data-ann-close]")) { try { localStorage.setItem("ko_ann_closed", C.announcement || ""); } catch {} $("[data-announce]").hidden = true; return; }
    const add = e.target.closest("[data-add]");
    if (add) { if (addToCart(add.dataset.add, "", 1) !== false) flyToCart(add); }
  });
  liveSearch($("[data-search] input"), $("[data-search]"));
  $("[data-search]").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    if (q) navTo("#/search/" + encodeURIComponent(q));
  });
  // صاحب المتجر (17 تشرين التاني 2026): سرعة رد الصفحة لما الزبون يكبس (INP كان 329). الكبسة بترسم أول (الزر بيضوي فوراً)،
  // ورسم الصفحة الجديدة بيصير بعدها بلحظة بدل ما يصير جوّا الكبسة نفسها. الشاشة المخفية (ما في رسم) بتكمّل بعد 120ms.
  let navRun = null;
  window.addEventListener("hashchange", (e) => {
    try { const [, a] = curRoute().split("/"); const nk = !a ? "home" : ["all", "c", "g", "grp", "search", "browse"].includes(a) ? "all" : ["cart", "checkout"].includes(a) ? "cart" : a === "account" ? "account" : a === "games" ? "games" : ""; document.querySelectorAll("[data-nav]").forEach((x) => x.classList.toggle("on", x.dataset.nav === nk)); } catch {}
    if (navRun) navRun.done = true;
    const job = { done: false }; navRun = job;
    const go = () => { if (job.done) return; job.done = true; if (navRun === job) navRun = null; route(e); };
    requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120);
  });
  // the whole product card opens the product (not only the photo or the name); buttons and links keep their own job
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const c = e.target.closest && e.target.closest(".card[data-pid]");
    if (!c || e.target.closest("a, button, input, select, textarea, label")) return;
    try { if (String(getSelection()).length) return; } catch {}
    // (v776) صاحب المتجر: «بقسم الجملة لما اكبس على اللون بالبطاقة أو السعر عم يقلي المنتج مو موجود»: بطاقة الجملة كانت تفتح صفحة منتج المفرق
    navTo((c.classList.contains("wsx-card") ? "#/wholesale/" : "#/p/") + encodeURIComponent(c.dataset.pid));
  });

  // ---------- full-screen photo viewer: swipe between photos, pinch / double-tap to zoom the photo only ----------
  function openViewer(pics, start, name) {
    const v = document.createElement("div");
    v.className = "viewer"; v.setAttribute("role", "dialog"); v.setAttribute("aria-label", name || "الصور");
    v.innerHTML = `<button class="v-close" aria-label="إغلاق">✕</button>
      ${pics.length > 1 ? `<span class="v-count"></span><button class="v-nav v-prev" aria-label="السابقة">‹</button><button class="v-nav v-next" aria-label="التالية">›</button>` : ""}
      <div class="v-track" dir="ltr">${pics.map((u) => `<div class="v-slide"><img src="${esc(u)}" alt="" draggable="false"></div>`).join("")}</div>
      ${pics.length > 1 ? `<div class="dots v-dots" dir="ltr">${pics.map(() => "<span></span>").join("")}</div>` : ""}`;
    document.body.appendChild(v);
    document.documentElement.classList.add("viewer-open");
    const track = v.querySelector(".v-track");
    let cur = start, z = { s: 1, x: 0, y: 0 };
    const imgOf = (i) => track.children[i].firstElementChild;
    const apply = (anim) => {
      const im = imgOf(cur);
      im.style.transition = anim ? "transform .25s" : "none";
      im.style.transform = `translate(${z.x}px,${z.y}px) scale(${z.s})`;
      track.style.overflowX = z.s > 1 ? "hidden" : "auto";
      v.classList.toggle("zoomed", z.s > 1);
    };
    const reset = () => { z = { s: 1, x: 0, y: 0 }; apply(true); };
    const clamp = () => {
      const im = imgOf(cur), w = im.offsetWidth, h = im.offsetHeight;
      const mx = Math.max(0, (w * z.s - innerWidth) / 2), my = Math.max(0, (h * z.s - innerHeight) / 2);
      z.x = Math.min(mx, Math.max(-mx, z.x)); z.y = Math.min(my, Math.max(-my, z.y));
    };
    const zoomAt = (s, cx, cy) => {
      const im = imgOf(cur), r = im.getBoundingClientRect();
      const ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
      const k = s / z.s;
      z.x += ox * (1 - k); z.y += oy * (1 - k); z.s = s;
      if (s <= 1) z = { s: 1, x: 0, y: 0 }; clamp();
    };
    const show = (i) => {
      cur = Math.max(0, Math.min(pics.length - 1, i));
      const c = v.querySelector(".v-count"); if (c) c.textContent = `${cur + 1}/${pics.length}`;
      v.querySelectorAll(".v-dots span").forEach((d, k) => d.classList.toggle("on", k === cur));
    };
    requestAnimationFrame(() => { track.scrollLeft = start * track.clientWidth; show(start); });
    track.addEventListener("scroll", () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      if (i !== cur) { imgOf(cur).style.transform = ""; z = { s: 1, x: 0, y: 0 }; show(i); }
    }, { passive: true });
    // touch: pinch + pan + double tap
    let pinch = null, pan = null, lastTap = 0;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    track.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        pinch = { d: dist(e.touches), s: z.s, cx: (e.touches[0].clientX + e.touches[1].clientX) / 2, cy: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        pan = null;
      } else if (e.touches.length === 1) {
        const t = e.touches[0], now = Date.now();
        if (now - lastTap < 280) { e.preventDefault(); z.s > 1 ? reset() : (zoomAt(2.5, t.clientX, t.clientY), apply(true)); lastTap = 0; return; }
        lastTap = now;
        if (z.s > 1) pan = { x: t.clientX - z.x, y: t.clientY - z.y };
      }
    }, { passive: false });
    track.addEventListener("touchmove", (e) => {
      if (pinch && e.touches.length === 2) {
        e.preventDefault();
        const s = Math.min(4, Math.max(1, (pinch.s * dist(e.touches)) / pinch.d));
        zoomAt(s, pinch.cx, pinch.cy); apply(false);
      } else if (pan && e.touches.length === 1 && z.s > 1) {
        e.preventDefault();
        z.x = e.touches[0].clientX - pan.x; z.y = e.touches[0].clientY - pan.y; clamp(); apply(false);
      }
    }, { passive: false });
    track.addEventListener("touchend", (e) => { if (e.touches.length < 2) pinch = null; if (!e.touches.length) pan = null; if (z.s < 1.05 && z.s !== 1) reset(); });
    // mouse: click to zoom in/out where you click, drag to move, wheel to zoom
    let drag = null, moved = false;
    track.addEventListener("mousedown", (e) => { if (z.s > 1) { drag = { x: e.clientX - z.x, y: e.clientY - z.y }; moved = false; e.preventDefault(); } });
    addEventListener("mousemove", onMove);
    function onMove(e) { if (drag) { moved = true; z.x = e.clientX - drag.x; z.y = e.clientY - drag.y; clamp(); apply(false); } }
    addEventListener("mouseup", onUp);
    function onUp() { drag = null; }
    track.addEventListener("click", (e) => {
      if (!e.target.closest("img") || moved) { moved = false; return; }
      if ("ontouchstart" in window) return;
      z.s > 1 ? reset() : (zoomAt(2.5, e.clientX, e.clientY), apply(true));
    });
    track.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(Math.min(4, Math.max(1, z.s * (e.deltaY < 0 ? 1.15 : 0.87))), e.clientX, e.clientY); apply(false); }, { passive: false });
    const go = (d) => { reset(); track.scrollTo({ left: (cur + d) * track.clientWidth, behavior: "smooth" }); };
    v.querySelector(".v-prev")?.addEventListener("click", () => go(-1));
    v.querySelector(".v-next")?.addEventListener("click", () => go(1));
    const close = () => {
      v.remove(); document.documentElement.classList.remove("viewer-open");
      removeEventListener("mousemove", onMove); removeEventListener("mouseup", onUp); removeEventListener("keydown", onKey); removeEventListener("hashchange", close);
    };
    function onKey(e) { if (e.key === "Escape") close(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }
    addEventListener("keydown", onKey); addEventListener("hashchange", close);
    v.querySelector(".v-close").addEventListener("click", close);
  }

  // Page itself never zooms (only photos in the viewer do)
  document.addEventListener("gesturestart", (e) => { if (!e.target.closest || !e.target.closest(".viewer")) e.preventDefault(); });
  // (v775) صاحب المتجر: «لسا عم يعلّق، حلها من العمق»: هون كان مستمع touchmove على كل الصفحة مش passive (لمنع تكبير الصفحة بإصبعين).
  // هاد بيجبر المتصفح يستنّى الجافاسكربت مع كل حركة إصبع قبل ما يحرّك أي سحب (يمين/يسار أو فوق/تحت)، فإذا الصفحة مشغولة شوي السحب بيعلّق.
  // بدالو: touch-action بالـCSS (html: pan-x pan-y) بيمنع تكبير الصفحة بلا جافاسكربت، والسحب بيمشي على طول؛ والصور بالعارض بتتكبّر متل قبل (العارض بيكبّر بإيدو)

  // ---------- reveal animations ----------
  const animOn = document.documentElement.classList.contains("anim") && "IntersectionObserver" in window;
  const io = animOn && new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { const el = en.target; el.classList.add("in"); io.unobserve(el); setTimeout(() => { el.classList.remove("rv", "in"); el.style.removeProperty("--i"); el.dataset.rvd = "1"; }, 1100); } }), { rootMargin: "0px 0px -6% 0px" });
  let revealQueued = false;
  function reveal() {
    revealQueued = false;
    const els = app.querySelectorAll(".card:not(.rv):not([data-rvd]),.cat-tile:not(.rv):not([data-rvd]),.sec-head:not(.rv):not([data-rvd]),.page-title:not(.rv):not([data-rvd]),.pdp>*:not(.rv):not([data-rvd]),.lines:not(.rv):not([data-rvd]),.summary:not(.rv):not([data-rvd]),.form:not(.rv):not([data-rvd]),.done:not(.rv):not([data-rvd]),.empty:not(.rv):not([data-rvd])");
    let i = 0; const H = innerHeight, vis = [...els].map((el) => el.getBoundingClientRect().top < H); // (v850) يلي عالشاشة لحظة ما ترسم الصفحة بيبيّن فوراً، والتأثير لـ يلي بينزلّو الزبون
    els.forEach((el, k) => {
      // items inside sideways lists / carousels are moved by their own effect: a fade-in there would pop in late while swiping
      if (vis[k] || el.closest(".car,.row,.spot,.t-row,.slider")) { el.dataset.rvd = "1"; return; }
      el.classList.add("rv"); el.style.setProperty("--i", Math.min(i++, 6)); io.observe(el);
    });
  }
  if (animOn) new MutationObserver(() => { if (!revealQueued) { revealQueued = true; requestAnimationFrame(reveal); } }).observe(app, { childList: true, subtree: true });

  // ---------- boot ----------
  const snapStore = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  // نفس المنتجات للزبون؟ (الاسم والسعر والتوفّر والصورة والترتيب)
  const sameList = (data, old) => { try { const k = (L) => JSON.stringify(L.map(({ sold, rt, rc, ...o }) => o)); return k(data) === k(JSON.parse(old)); } catch { return false; } };
  let booted = false, snapStr = snapStore.get("ko_snap_products");
  const snapSettings = window.__koSnap;
  // if the design saved on this device is older than the one the server just sent, don't paint the old one first
  const srvD = window.__koD;
  const snapStale = !window.__koSh && !!(srvD && snapSettings && Object.keys(srvD).some((k) => JSON.stringify(srvD[k]) !== JSON.stringify((snapSettings.design || {})[k])));
  // the page head may carry only the critical CSS while the full stylesheet is still arriving: draw nothing before it is in
  const cssReady = new Promise((res) => {
    const l = document.querySelector("link[data-kocss]");
    if (!l || window.__koCss || l.media === "all") return res();
    document.addEventListener("ko:css", res, { once: true });
    setTimeout(res, 5000);
  });
  const fresh = fetchFresh(); fresh.catch(() => {}); // the data keeps loading meanwhile
  fnEv("v", "", 1);
  // (1/12/2026 v492) رابط رد البوت بعد «أكّد حسابي بالواتساب»: /?w=<الرمز> ← بيفوّت على الحساب (مرة وحدة) وبيفتح «حسابي»
  (() => {
    let t = ""; try { t = new URLSearchParams(location.search).get("w") || ""; } catch {}
    if (!t) return;
    try { const u = new URL(location.href); u.searchParams.delete("w"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch {}
    if (!/^[A-Za-z0-9]{6}$/.test(t)) return;
    if (acct()) { if (!acct().account.id) toast("✅ إنت داخل على حسابك"); fresh.then(() => navTo(aftTake() || "#/account")).catch(() => {}); return; }
    fetch("/api/acct/wa-link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t }) })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.token) { acctSet(j); try { localStorage.removeItem("ko_wa_pending"); } catch {} if (!j.account.id) { try { soundOk(); } catch {} toast("✅ تأكّد حسابك ودخلت عليه"); } fresh.then(() => navTo(aftTake() || "#/account")).catch(() => {}); return; }
        toast(esc(j.error || "الرابط انتهى، ارجع للموقع وادخل بالواتساب"));
      })
      .catch(() => toast("ما في اتصال، افتح الرابط كمان مرة"));
  })();
  // (1/12/2026 v490) رابط التأكيد من رسالة الكود عالواتساب: /?v=<رقم>-<كود> ← بيأكّد الحساب أو الدخول بكبسة وحدة، وبيفتح «حسابي»
  (() => {
    let v = ""; try { v = new URLSearchParams(location.search).get("v") || ""; } catch {}
    if (!v) return;
    try { const u = new URL(location.href); u.searchParams.delete("v"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch {}
    const m = /^(\+?\d{9,15})-(\d{6})$/.exec(v.trim()); if (!m) return;
    fetch("/api/acct/link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone: m[1], code: m[2] }) })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.token) { acctSet(j); if (!j.account.id) { try { soundOk(); } catch {} toast("✅ تأكّد حسابك ودخلت عليه"); } fresh.then(() => navTo(aftTake() || "#/account")).catch(() => {}); return; }
        toast(esc(j.error || "الرابط انتهى، اطلب كود جديد"));
      })
      .catch(() => toast("ما في اتصال، افتح الرابط كمان مرة"));
  })();
  // (v853) كبسة على زر قبل ما يجهز الكود (index.html بيحفظها بـ __koTap): بتتنفّذ هلق بدل ما تضيع
  const koTap = () => { const t = window.__koTap; window.__koTap = 0; window.__koRdy = 1; if (t && Date.now() - t[1] < 6000) setTimeout(() => { const b = document.querySelector(t[0]); if (b) b.click(); }, 0); };
  cssReady.then(() => {
  if (snapSettings && snapSettings.store && snapStr && !snapStale) {
    try { setData(snapSettings, JSON.parse(snapStr)); chrome(); renderCount(); route(); booted = true; koTap(); } catch {}
  }
  fresh.then(async ([st, data]) => {
    srvOk = true;
    // (v845) السيرفر بعت الأسعار (يعني كوكي الدخول لساتها موجودة) بس الجهاز نسي الحساب (سفاري وإنستغرام بيمسحو التخزين): منرجّع دخولو أول شي، بلا ما يسجّل من جديد
    const wasOut = !acct();
    if (wasOut && data.some((p) => p.price != null)) { const r = await acctRestore(); if (r === -1) gateRetry(); }
    const dataStr = JSON.stringify(data), stStr = JSON.stringify(st);
    const changed = dataStr !== snapStr || stStr !== JSON.stringify(snapSettings) || (wasOut && !!acct());
    snapStore.set("ko_snap_settings", stStr);
    snapStore.set("ko_snap_products", dataStr);
    if (!booted) { setData(st, data); chrome(); renderCount(); route(); koTap(); return; }
    // (v850) الصفحة انفتحت من الجهاز: منعيد رسمها بس إذا تغيّر شي بيبيّن للزبون (مو عدد المبيعات)، وبلا ما نقطع لمستو
    const pend = route.pend; route.pend = 0;
    if (changed) {
      const eq = !(wasOut && acct()) && stStr === JSON.stringify(snapSettings) && sameList(data, snapStr);
      setData(st, data);
      if (eq && !pend) return;
      chrome(); renderCount();
      if (/^\/(checkout|done)/.test(curRoute())) return;
      if (pend) route(null, true); else freshRoute();
    } else if (pend) route(null, true);
  }).catch((err) => {
    try { console.error("KO boot", err && err.stack || err); } catch {}
    if (!booted || route.pend) loadFail();
  });
  });
  // slow connection: the service worker answered from the copy saved on this device, then the real one arrived
  // and it is different (the owner just saved something). Show it now instead of on the next visit.
  let freshT = 0, touched = false;
  // (v773) صاحب المتجر: «لما حرّك (دواير الأقسام) عم يصير تحديث للصفحة وفي خطأ باللمس»: لما توصل بيانات جديدة بالخلفية (بعد كل نشر أو تعديل منتجات)
  // كانت الصفحة تنرسم من جديد فوراً، حتى لو الزبون عم يسحب → السحب بيعلق والكبسة بتروح لعنصر تاني. هلق منستنّى لحد ما يوقف لمس وسحب 2.5 ثانية،
  // ومنرجّع نفس مكان الصفحة ونفس مكان سطور الأقسام الأفقية
  let lastAct = 0;
  ["touchstart", "touchmove", "pointerdown", "scroll", "wheel"].forEach((t) => addEventListener(t, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  let freshWait = 0;
  function freshRoute() {
    clearTimeout(freshWait);
    if (Date.now() - lastAct < 2500) { freshWait = setTimeout(freshRoute, 800); return; }
    const y = scrollY, rows = [...document.querySelectorAll(".all-cats, .cat-tiles")].map((r) => r.scrollLeft);
    route(null, true);
    requestAnimationFrame(() => { try { scrollTo(0, y); document.querySelectorAll(".all-cats, .cat-tiles").forEach((r, i) => { if (rows[i] != null) r.scrollLeft = rows[i]; }); } catch {} });
  }
  ["touchstart", "pointerdown", "keydown", "wheel"].forEach((t) => addEventListener(t, () => { touched = true; }, { passive: true, once: true }));
  setTimeout(() => ownUp().catch(() => {}), 2500);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) ownUp().catch(() => {}); });
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
    // a new version of the shop was published: reload only if the visitor hasn't started using the page yet
    if (e.data && e.data.koBan) { location.reload(); return; } // (v850) الجهاز انحظر: النسخة المحفوظة انمسحت
    // (v850) الزبون بتطلعلو النسخة الجديدة بالفتحة الجاي بلا ما تنعاد الصفحة قدامو. صاحب المتجر بس بيشوفها فوراً
    if (e.data && e.data.koUpgrade) { if (!koOwnRaw() || /; wv\)|appcreator/i.test(navigator.userAgent || "")) return; if (!touched && window.scrollY < 30 && !/^\/(checkout|done)/.test(curRoute())) location.reload(); return; }
    if (!e.data || !e.data.koFresh) return;
    clearTimeout(freshT);
    freshT = setTimeout(async () => {
      // the service worker has just stored the real copy: read it straight from there (no second wait on a slow line)
      const fromSw = async (u) => { try { for (const k of await caches.keys()) if (/^ko-data-/.test(k)) { const r = await (await caches.open(k)).match(location.origin + u); if (r) return await r.json(); } } catch {} return null; };
      const t = "&_t=" + Date.now(), [st, data] = await Promise.all([fromSw("/api/settings").then((x) => x || getJSON("/api/settings?r=1" + t)), fromSw("/api/products").then((x) => x || getJSON("/api/products?r=1" + t))]);
      if (!st || !st.store || !Array.isArray(data)) return;
      const stStr = JSON.stringify(st), dataStr = JSON.stringify(data);
      if (stStr === snapStore.get("ko_snap_settings") && dataStr === snapStore.get("ko_snap_products")) return;
      snapStore.set("ko_snap_settings", stStr); snapStore.set("ko_snap_products", dataStr);
      setData(st, data); chrome(); renderCount(); booted = true;
      if (!/^\/(checkout|done)/.test(curRoute())) freshRoute();
    }, 250);
  });
})();
