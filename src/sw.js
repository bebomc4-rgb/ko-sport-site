/* KO SPORT service worker — fast repeat visits + offline fallback.
   Products/prices are always fetched fresh from the network first. */
const V = "ko-v894";
// الصور وملفات assets (أسماءها فيها ?v=) ما بتتغيّر بين النسخ: منخليها محفوظة بعد كل تحديث، لحتى الزبون ما يرجع ينزّلها كلها من جديد (كان كل تحديث يبطّئ أول فتحة)
const SHELL = "ko-shell-" + V, ASSET = "ko-assets", IMG = "ko-img", DATA = "ko-data-" + V;
// (v838) كاشير الفروع: صفحتو الخفيفة (cash.html) وقارئ الباركود محفوظين لحالهن، فبيفتح فوراً بلا نت. ما بينوجد هالمخزن إلا بجهاز فتح الكاشير (الزباين ما بيتأثّرو)
const CASH = "ko-cash", CASHP = "/cash.html", inApp = /; wv\)|appcreator/i.test((self.navigator && self.navigator.userAgent) || "");
const KEEP = [SHELL, ASSET, IMG, DATA, CASH, "ko-ws"]; // ko-ws: نسخة الجملة عند التاجر (store.js، v887)
const offline = () => new Response("<!doctype html><html lang=ar dir=rtl><meta charset=utf-8><meta name=viewport content='width=device-width'><title>KO SPORT</title><body style='font-family:system-ui,Tahoma,sans-serif;text-align:center;padding:3rem 1rem;background:#121212;color:#fff'><h2>ما في نت</h2><p>تأكّد من النت وجرّب كمان مرة.</p><button onclick='location.reload()' style='margin-top:14px;padding:12px 26px;border:0;border-radius:12px;background:#f5ba13;color:#111;font:700 17px system-ui'>جرّب كمان مرة</button><script>addEventListener('online',function(){location.reload()})</script>", { status: 503, headers: { "content-type": "text/html;charset=utf-8" } });
// (v850) فتح فوري للي فات قبل (صاحب المتجر اختار 25/12/2026: «بيفتحلو الموقع من موبايلو فوراً وبعدها بيتحدّث لحالو»).
// منحفظ نسختين بس: الرئيسية (/ar) وقالب فاضي لباقي الصفحات (/ar/~shell). الصفحة بترسم حالها حسب الرابط من بيانات الجهاز، والأسعار بتتحدّث بعدها بلحظة.
// النسخة بتتجدّد بالخلفية بعد كل فتحة، فالمرة الجاي بتكون جديدة. حفظ من لوحة التحكم بنفس الجهاز بيمسحها (admin.js)
const PAGES = /^\/ar(\/?|\/(all|browse|c|g|grp|p|page|search|login|cart|checkout|done|account|o|wholesale|games|exlib|goods|decide|me|rank|u|predict|build)(\/.*)?)$/;
const ROOT = "/ar", TPL = "/ar/~shell", shellOf = (p) => (/^\/ar\/?$/.test(p) ? ROOT : TPL), wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function shellPut(key) {
  const r = await fetch(key, { cache: "no-cache", credentials: "same-origin" });
  if (r.status === 403) { await caches.delete(SHELL); for (const w of await self.clients.matchAll({ type: "window" })) w.postMessage({ koBan: 1 }); return ""; } // جهاز محظور: ما بيضل يفتح من النسخة المحفوظة
  if (!r.ok || r.redirected || !/text\/html/.test(r.headers.get("content-type") || "")) return "";
  const t = await r.text(), h = { "content-type": "text/html; charset=utf-8" }, csp = r.headers.get("content-security-policy"); if (csp) h["content-security-policy"] = csp;
  await (await caches.open(SHELL)).put(key, new Response(t.replace(/<head>/i, "<head><script>window.__koSh=1</script>"), { headers: h }));
  return t;
}
// النسختين + ملفات الكود يلي بدهن ياها، لحتى الفتحة الجاي تكون كلها من الجهاز
async function shellAll() {
  const t = (await shellPut(TPL)) + (await shellPut(ROOT)), c = await caches.open(ASSET), L = new Set([...t.matchAll(/(?:src|href)="(\/assets\/[\w.-]+\.(?:js|css)\?v=\d+)"/g)].map((m) => m[1]));
  // (v853) جهاز بياخد النسخة الكاملة (صاحب المتجر، تاجر، موظف): الإصدار الجديد منها كمان بينزل سلف
  const v = (/store\.js\?v=(\d+)/.exec(t) || [])[1]; if (v && (await c.keys()).some((r) => /\/store\.full\.js/.test(r.url))) for (const x of ["js", "css"]) L.add(`/assets/store.full.${x}?v=${v}`);
  for (const u of L) { try { if (!(await c.match(u))) { const r = await fetch(u); if (keepOk(r)) await c.put(u, r); } } catch (x) {} }
  trim(ASSET, 120);
  if (await (await caches.open(SHELL)).match(TPL)) for (const k of await caches.keys()) if (/^ko-shell-/.test(k) && k !== SHELL) await caches.delete(k); // (v887) النسخة القديمة من الصفحة بتنمسح بس لما توصل الجديدة
}
async function shellOld(key) { for (const k of (await caches.keys()).filter((x) => /^ko-shell-/.test(x)).reverse()) { const c = await caches.open(k), r = (await c.match(key)) || (await c.match(TPL)); if (r) return r; } return null; }
// طلب صفحة: مع accept، لأن الطلب يلي منعملو هون بيطلع بلاه، والسيرفر ما كان يعرف إنو بدنا صفحة، فالرابط الغلط (متل /zzz) كان يفتح أبيض بدل «ما لقينا هالصفحة»
const docReq = (u) => new Request(u, { cache: "no-cache", credentials: "same-origin", redirect: "manual", headers: { accept: "text/html,application/xhtml+xml,*/*;q=0.8" } });
async function shellNav(e, req, key) {
  const c = await caches.open(SHELL), hit = await c.match(key);
  if (hit) { e.waitUntil(wait(2500).then(() => shellPut(key)).catch(() => {})); return hit; }
  try {
    // أول مرة (أو بعد إصدار جديد): من النت متل قبل، وإذا في نسخة وطوّل النت 3.5 ثانية منستعملها
    // (v887) 5xx، أو 404 من Cloudflare نفسو (بلا رؤوسنا)، أو طوّل 5 ثواني = الموقع عم ينرفع: منفتح من النسخة القديمة يلي عالجهاز
    const net = fetch(docReq(req.url)), old = shellOld(key); net.catch(() => {}); e.waitUntil(wait(4000).then(shellAll).catch(() => {}));
    const r = await Promise.race([net, wait(5000).then(async () => (await old) || net)]);
    if (r.status >= 500 || (r.status === 404 && !r.headers.get("content-security-policy"))) return (await old) || r;
    return r;
  } catch (x) { return (await shellOld(key)) || offline(); }
}
async function cashGet() { const r = await fetch("/ar/branch", { cache: "no-cache", credentials: "same-origin" }); if (r.ok && r.headers.get("x-ko-cash")) await (await caches.open(CASH)).put(CASHP, r); }
async function cashNav(e, req) { // من الجهاز فوراً، والنسخة الجديدة بتنزل بالخلفية للمرة الجاي
  const hit = await (await caches.open(CASH)).match(CASHP);
  if (hit) { e.waitUntil(new Promise((r) => setTimeout(r, 3000)).then(cashGet).catch(() => {})); return hit; }
  let r; try { r = await fetch(docReq(req.url)); } catch (x) { return offline(); }
  if (r.ok && r.headers.get("x-ko-cash")) { const c = r.clone(); e.waitUntil(caches.open(CASH).then((x) => x.put(CASHP, c)).catch(() => {})); }
  return r;
}
async function cashTool(req) { // قارئ الباركود (ميغا تقريباً): كان بينمحى من ko-assets لما يمتلي، وبيرجع ينزل من النت
  const c = await caches.open(CASH), hit = (await c.match(req)) || (await (await caches.open(ASSET)).match(req)); if (hit) { if (!(await c.match(req))) c.put(req, hit.clone()).catch(() => {}); return hit; }
  const r = await fetch(req); if (r && r.ok) { const p = new URL(req.url).pathname, k = r.clone(); (async () => { for (const o of await c.keys()) if (new URL(o.url).pathname === p) await c.delete(o); await c.put(req, k); })().catch(() => {}); } return r;
}

// No pre-caching of the home page: a stored copy of "/" is what used to keep showing an old
// shop after the owner saved. The home page is only kept as an offline fallback, after a real visit.
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil((async () => { try { if (!inApp && (await caches.has(CASH))) await cashGet(); } catch (x) {} })()); }); // نسخة جديدة من الموقع: صفحة الكاشير المحفوظة بتتحدّث معها
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    let upgraded = false;
    for (const k of await caches.keys()) if (!KEEP.includes(k)) { upgraded = true; if (!/^ko-shell-/.test(k)) await caches.delete(k); }
    await self.clients.claim();
    // An open page (also inside the Android app) may still be an old copy: the page reloads itself only if the visitor has not started scrolling or tapping (never yanks them back to the top).
    // Never in the middle of checkout or the dashboard, so nobody loses what they typed.
    // جوّا تطبيق الأندرويد: ولا مرة (التطبيق بيرمي إعادة التحميل على كروم). هاد بيحمي كمان الزباين يلي لسا عندهن نسخة قديمة من الصفحة
    const inApp = /; wv\)|appcreator/i.test((self.navigator && self.navigator.userAgent) || "");
    // (v850) الزبون ما عاد تنعاد الصفحة قدامو مع كل إصدار: النسخة الجديدة بتتجهّز بالخلفية وبتطلعلو بالفتحة الجاي (الصفحة بتقرّر: صاحب المتجر بس بيشوفها فوراً)
    // (مو await: طول ما الـ activate شغّال، طلبات الصفحة بتوقف وتنطر)
    (async () => {
      await wait(2500); await shellAll().catch(() => {});
      if (upgraded && !inApp) for (const w of await self.clients.matchAll({ type: "window" })) {
        try { if (!/\/(checkout|done)|admin/.test(new URL(w.url).pathname)) w.postMessage({ koUpgrade: 1 }); } catch (e) {}
      }
    })().catch(() => {});
  })());
});

async function trim(name, max) {
  const c = await caches.open(name), ks = await c.keys();
  for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]);
}
async function networkFirst(req, name, timeout, clientId) {
  // Ask the network first. If it is slow, show the last saved copy (when there is one) and let the
  // fresh copy land in the cache; with no saved copy, just keep waiting for the network.
  const c = await caches.open(name);
  let putP = null;
  const net = fetch(req).then((r) => { if (r && r.ok) putP = c.put(req, r.clone()); return r; });
  net.catch(() => {});
  let timer;
  const slow = new Promise((res) => { timer = setTimeout(() => res("slow"), timeout || 3000); });
  try {
    const first = await Promise.race([net, slow]);
    if (first !== "slow") { clearTimeout(timer); return first; }
    const hit = await c.match(req);
    // the page got the saved copy: as soon as the real one arrives and is different, tell the page so it
    // shows the new prices/design right away (before, it waited for the next visit)
    if (hit && clientId) {
      const oldTxt = hit.clone().text();
      net.then(async (r) => {
        if (!r || !r.ok) return;
        const [a, b] = await Promise.all([oldTxt, r.clone().text()]);
        if (a === b) return;
        if (putP) await putP.catch(() => {});
        const cl = await self.clients.get(clientId); if (cl) cl.postMessage({ koFresh: 1 });
      }).catch(() => {});
    }
    return hit || (await net);
  } catch (err) {
    clearTimeout(timer);
    const hit = await c.match(req);
    if (hit) return hit;
    throw err;
  }
}
const keepOk = (r) => !!r && r.ok && !/no-store/.test(r.headers.get("cache-control") || ""); // (v876) جواب من سيرفر لسا قديم (نص النشر) ما بينحفظ
async function cacheFirst(req, name, max) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  let r = null; try { r = await fetch(req); } catch (x) {}
  if (r && r.ok) { if (keepOk(r)) { c.put(req, r.clone()); if (max) trim(name, max); } return r; }
  return (await prevOf(c, req)) || r || Response.error();
}
// (v887) صاحب المتجر 29/12/2026: «لما صار رفع الموقع وقفت الجملة». أول لحظات النشر ملف الإصدار الجديد ممكن ما يكون وصل، وكود الجملة (store.full) بالذات مو جوّا السيرفر.
// هلق إذا ما وصل، آخر نسخة منو عالجهاز بتشغّل الصفحة، والجديد بيجي بالفتحة الجاي
async function prevOf(c, req) {
  const p = new URL(req.url).pathname; let best = null, bv = -1;
  for (const k of await c.keys()) { const u = new URL(k.url); if (u.pathname !== p) continue; const v = +u.searchParams.get("v") || 0; if (v > bv) { bv = v; best = k; } }
  return best ? c.match(best) : null;
}
// (v850) الصور: كل صورة إلها عنوان ما بيتغيّر أبداً، فالمحفوظ بيكفي بلا ما نرجع نسأل عنو. كنا مع كل صورة نرجع نجيبها ونعدّ الـ200 المحفوظين، فالصور كانت تتأخّر
let imgC = null, imgT = 0;
async function imgGet(req) {
  const c = await (imgC = imgC || caches.open(IMG)), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req);
  if (r && r.ok) { c.put(req, r.clone()).catch(() => {}); clearTimeout(imgT); imgT = setTimeout(() => trim(IMG, 200).catch(() => {}), 5000); }
  return r;
}
async function swr(req, name, max) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = fetch(req).then((r) => { if (r && r.ok) { c.put(req, r.clone()); trim(name, max); } return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const p = url.pathname;
  if (p.startsWith("/admin") || p.startsWith("/id/") || p.startsWith("/media/") || p.startsWith("/assets/food/") || p.startsWith("/exlib") || p.startsWith("/api/exlib") || p === "/sw.js" || p === "/reset" || p === "/review" || p === "/map" || p === "/loc.html" || p === "/go.html" || p === "/go-sw.js" || p === "/labels.html" || p === "/locdiag.txt" || p === "/brdiag.txt" || p === "/wsdiag.txt" || p === "/wadiag.txt" || p.startsWith("/api/diag") || req.headers.has("range") || p.endsWith(".mp4")) return;

  // pages: network first, fall back to the last cached home page
  if (req.mode === "navigate") {
    if (!inApp && /^\/ar\/branch(\/|$)/.test(p)) { e.respondWith(cashNav(e, req)); return; }
    if (p === "/") { e.respondWith(Response.redirect(url.origin + "/ar" + url.search, 302)); return; } // بلا ما ننطر السيرفر يحوّلها
    if (PAGES.test(p) && !url.searchParams.has("preview") && !url.searchParams.has("crit")) { e.respondWith(shellNav(e, req, shellOf(p))); return; }
    e.respondWith((async () => {
      try {
        // On a slow connection (no answer in 3.5 s) the last saved copy of this page opens at once,
        // and the fresh one is stored for next time. Always ask the server (cache:"no-cache"), never a page the browser stored earlier, so a visitor never sees an old design
        const r = await networkFirst(docReq(req.url), SHELL, 3500);
        trim(SHELL, 25); // every /ar/… address is its own entry now
        return r;
      } catch {
        const c = await caches.open(SHELL);
        return (await c.match(req)) || (await c.match(TPL)) || (await c.match(ROOT)) || offline();
      }
    })());
    return;
  }
  if (p.startsWith("/api/")) {
    // only the shop's own public catalogue/settings reads are cached; everything else goes straight to the network.
    // Never the dashboard's reads (signed in, or the full list): a cached shop copy there hid what was just saved,
    // and a short shop list saved back from the dashboard would wipe descriptions.
    if ((p === "/api/products" || p === "/api/settings") && !req.headers.has("authorization") && !url.searchParams.has("full"))
      // cache:"no-store" = straight to the server, never the browser's own cache: phones that visited while the old
      // Cloudflare «cache everything 31 days» rule was on still keep a month-old copy of these two addresses there
      e.respondWith(networkFirst(new Request(url.origin + p, { credentials: "same-origin", cache: "no-store" }), DATA, 4000, e.clientId));
    return;
  }
  if (p === "/assets/scan-worker.js" || p === "/assets/zxing_reader.wasm") { e.respondWith(cashTool(req)); return; }
  if (p.startsWith("/assets/")) { e.respondWith(url.searchParams.has("v") ? cacheFirst(req, ASSET, 120) : swr(req, ASSET, 120)); return; }
  if (p.startsWith("/img/") || p.startsWith("/imgs/") || p.startsWith("/cdn-cgi/image/")) { e.respondWith(imgGet(req)); return; }
  if (/\.(png|svg|webmanifest|woff2?)$/.test(p)) e.respondWith(swr(req, ASSET, 120));
});

// ---- push notifications ----
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  const opt = {
    body: d.body || "", icon: "/assets/icons/icon-192.png", badge: "/assets/icons/badge-96.png",
    dir: "rtl", lang: "ar", data: { url: d.url || "/" }, timestamp: d.ts || Date.now(),
  };
  if (d.image) opt.image = d.image;
  if (d.tag) { opt.tag = d.tag; opt.renotify = true; }
  e.waitUntil((async () => {
    try { const st = await (await fetch("/api/settings")).json(); if (st && st.design && st.design.appIcon192) opt.icon = st.design.appIcon192; } catch {}
    return self.registration.showNotification(d.title || "KO SPORT", opt);
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const to = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) {
        try { await c.focus(); if ("navigate" in c) await c.navigate(to); return; } catch {}
      }
    }
    await self.clients.openWindow(to);
  })());
});
