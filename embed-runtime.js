// ملفات الموقع (v853): يلي بيحتاجو الزبون بأول لحظة (__EMB) مكتوب جوّا _worker.js نفسو، فما في أي انتظار.
// والباقي (لوحة التحكم، الكاشير، التمارين، الصور الكبيرة…) ملفات عادية جنبو بمجلد النشر (__EXT ← /assets/x/<بصمة>.bin)، ومنجيبها وقت الطلب بنفس الشكل بالضبط.
// قبل كانت كلها جوّا _worker.js (6.5 ميغا)، والسيرفر بيقراهن كلهن مع كل تشغيلة جديدة قبل ما يجاوب أول زبون
const __EMB_CACHE = new Map();
function __embPath(M, p) {
  if (M[p]) return p;
  if (p.endsWith("/") && M[p + "index.html"]) return p + "index.html";
  return !/\.[a-z0-9]+$/i.test(p) && M[p + ".html"] ? p + ".html" : "";
}
function __embGet(p0) {
  const p = __embPath(__EMB, p0); if (!p) return null;
  const e = __EMB[p]; let bytes = __EMB_CACHE.get(p);
  if (!bytes) { if (e[3]) { const s = atob(e[0]); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); } else bytes = new TextEncoder().encode(e[0]); __EMB_CACHE.set(p, bytes); }
  return { bytes, type: e[1], etag: e[2] };
}
async function __extGet(real, url, key) {
  for (const ms of [0, 120, 350, 800, 1400]) { // (v887) أول لحظات النشر الملف ممكن يتأخّر: منعيد لحد 5 مرات (كان مرتين بلا انتظار، فكود الجملة ما كان يوصل)
    if (ms) await new Promise((r) => setTimeout(r, ms));
    try { const r = await real.fetch(new Request(new URL("/assets/x/" + key + ".bin", url.origin))); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch (e) {}
  }
  return null;
}
function __embAssets(real) {
  return {
    async fetch(req, init) {
      const r = typeof req === "string" || req instanceof URL ? new Request(req, init) : req;
      const m = r.method || "GET", url = new URL(r.url);
      if (url.pathname.startsWith("/assets/x/")) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
      if (m === "GET" || m === "HEAD") {
        // (v912) النسخة الكاملة الخاصة بصاحب المتجر: رقمها من محتواها (1e10 وطالع). التجار برقم الرفعة العادي، وبياخدو يلي عندهن
        let pn = url.pathname; if (+url.searchParams.get("v") >= 1e10 && /^\/assets\/store\.full\.(js|css)$/.test(pn)) { const o = pn.replace("store.full", "store.full.own"); if (__EXT[o]) pn = o; }
        let f = __embGet(pn);
        if (!f && real && real.fetch) {
          const p = __embPath(__EXT, pn), x = p && __EXT[p];
          if (x) {
            if (r.headers.get("if-none-match") === x[2]) return new Response(null, { status: 304, headers: { "content-type": x[1], etag: x[2] } });
            const bytes = __EMB_CACHE.get(p) || (await __extGet(real, url, x[0]));
            if (!bytes) return new Response("Try again", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "2" } });
            if (bytes.length < 65536) __EMB_CACHE.set(p, bytes); // الصغار (أيقونات) بيضلو بالذاكرة
            f = { bytes, type: x[1], etag: x[2] };
          }
        }
        if (f) {
          const h = { "content-type": f.type, etag: f.etag };
          if (r.headers.get("if-none-match") === f.etag) return new Response(null, { status: 304, headers: h });
          // فيديوهات التمارين: آيفون/سفاري ما بيشغّل الفيديو إلا إذا السيرفر بيدعم Range (206)
          h["accept-ranges"] = "bytes";
          const rg = /^bytes=(\d*)-(\d*)$/.exec(r.headers.get("range") || ""), n = f.bytes.length;
          if (rg && (rg[1] || rg[2])) {
            let a = rg[1] ? +rg[1] : n - +rg[2], b = rg[1] && rg[2] ? Math.min(+rg[2], n - 1) : n - 1; if (a < 0) a = 0;
            if (a >= n || a > b) return new Response(null, { status: 416, headers: { ...h, "content-range": `bytes */${n}` } });
            return new Response(m === "HEAD" ? null : f.bytes.subarray(a, b + 1), { status: 206, headers: { ...h, "content-range": `bytes ${a}-${b}/${n}`, "content-length": String(b - a + 1) } });
          }
          return new Response(m === "HEAD" ? null : f.bytes, { status: 200, headers: h });
        }
      }
      if (real && real.fetch) return real.fetch(req, init);
      return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    },
  };
}
