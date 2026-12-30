// فحص مؤقت لملف الطباعة على ويندوز حقيقي: الموقع نفسو محلياً، وتخزين بالذاكرة
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const R = process.argv[2], PORT = 8820, O = "0938986875"; process.env.KO_WK = path.join(R, "new.mjs");
const { HTMLRewriter: RW } = createRequire(path.join(R, "node_modules", "x.js"))("html-rewriter-wasm");
globalThis.HTMLRewriter = class { constructor() { this.h = []; } on(s, h) { this.h.push([s, h]); return this; } transform(res) { const h = this.h; const p = (async () => { const b = Buffer.from(await res.arrayBuffer()), out = [], rw = new RW((c) => out.push(Buffer.from(c))); const fix = (e) => new Proxy(e, { get(t, k) { const v = t[k]; return typeof v === "function" ? (...a) => v.apply(t, a.map((z) => (z === undefined ? "undefined" : z))) : v; } }); for (const [s, x] of h) rw.on(s, { element: (e) => x.element(fix(e)) }); try { await rw.write(new Uint8Array(b)); await rw.end(); } finally { rw.free(); } return Buffer.concat(out); })();
  return new Response(new ReadableStream({ async start(c) { try { c.enqueue(new Uint8Array(await p)); c.close(); } catch (e) { c.error(e); } } }), res); } };
globalThis.fetch = async () => new Response("{}", { status: 503 });
const M = new Map(); globalThis.caches = { default: { async match(r) { const v = M.get(r.url || r); return v ? v.clone() : undefined; }, async put(r, v) { const b = await v.arrayBuffer(); M.set(r.url || r, new Response(b, { status: v.status, headers: v.headers })); }, async delete(r) { return M.delete(r.url || r); } } };
const { boot } = await import(pathToFileURL(path.join(R, "tools", "lab-boot.mjs")).href), { STORE: S, env, ctx, w, acct, tok } = await boot();
const CT = { ".wasm": "application/wasm", ".js": "application/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8" };
env.ASSETS = { fetch: async (r) => { const p = new URL(r.url || r).pathname; try { return new Response(fs.readFileSync(path.join(R, "new.mjs.d", p)), { headers: { "content-type": CT[path.extname(p)] || "application/octet-stream" } }); } catch { return new Response("", { status: 404 }); } } };
await acct(O, "صاحب المتجر الكريم"); const T = await tok(O), A = { token: T, account: { name: "صاحب المتجر الكريم", phone: O, governorate: "دمشق" } };
await S.put("products", [{ id: "a1", name: "حبل قفز", price: 5, category: "حبال", inStock: true, options: [], images: [] }, { id: "a2", name: "قفاز ملاكمة", price: 20, category: "قفازات", inStock: true, options: ["أسود / 12oz", "أحمر / 14oz"], images: [] }]);
const LOG = []; const own = (act, body) => w.fetch(new Request(`http://localhost:${PORT}/api/branch/` + act, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", authorization: "Bearer " + T, "cf-connecting-ip": "10.0.0.9" }, body: body && JSON.stringify(body) }), env, ctx).then((r) => r.json());
http.createServer(async (q, s) => { try {
  const u = new URL("http://localhost:" + PORT + q.url), ch = []; for await (const c of q) ch.push(c); const body = Buffer.concat(ch);
  if (u.pathname === "/__log") { s.end(LOG.join("\n")); return; }
  if (u.pathname === "/__kv") { s.end(JSON.stringify([...S.mem].filter(([k]) => k.startsWith(u.searchParams.get("p"))).map(([k, v]) => [k, String(v.value).slice(0, 3000), v.metadata]))); return; }
  if (u.pathname === "/__own") { s.setHeader("content-type", "application/json; charset=utf-8"); s.end(JSON.stringify(await own(u.searchParams.get("a"), body.length ? JSON.parse(body) : null))); return; }
  if (u.pathname === "/__login") { s.writeHead(200, { "content-type": "text/html; charset=utf-8", "set-cookie": [`ko_sess=${encodeURIComponent(T)}; Path=/`] }); s.end(`<meta charset=utf-8><script>localStorage.setItem("ko_acct",${JSON.stringify(JSON.stringify(A))});localStorage.setItem("ko_pwa_x",String(Date.now()+9e9));localStorage.setItem("ko_push_x",String(Date.now()+9e9));location.replace("/ar/account")</script>`); return; }
  LOG.push(new Date().toISOString().slice(11, 19) + " " + q.method + " " + q.url.slice(0, 160) + (/st-log/.test(q.url) ? " " + body.toString("utf8") : ""));
  const h0 = { ...q.headers }; delete h0.connection; h0["cf-connecting-ip"] = "10.0.0.7";
  const r = await w.fetch(new Request("http://localhost:" + PORT + q.url, { method: q.method, headers: h0, body: body.length ? body : undefined, redirect: "manual" }), env, ctx), h = Object.fromEntries(r.headers), sc = r.headers.getSetCookie(); delete h["content-length"]; delete h["content-encoding"]; if (sc.length) h["set-cookie"] = sc;
  let b = Buffer.from(await r.arrayBuffer()); if (u.pathname === "/assets/print-setup.txt") b = Buffer.from(b.toString("utf8").replace("https://ko-sport.online", "http://localhost:" + PORT));
  LOG[LOG.length - 1] += " → " + r.status; s.writeHead(r.status, h); s.end(q.method === "HEAD" ? undefined : b);
} catch (e) { LOG.push("ERR " + q.url + " " + e.stack); try { s.writeHead(500); s.end(String(e)); } catch {} } }).listen(PORT, () => console.log("up"));
