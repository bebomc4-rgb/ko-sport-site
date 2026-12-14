// خادم تجريبي: Google Flow مزيّف + موقع KO SPORT مزيّف + remote.json — كلو على 127.0.0.1:8443 (HTTPS)
import https from "node:https";
import fs from "node:fs";
const D = new URL(".", import.meta.url).pathname;
const cfg = JSON.parse(process.env.MOCK_CFG || "{}");
const C = { quota: { nb3: 2, nb21: 2, lite: 99 }, uploadAutoAdd: true, pickerCloseOnSelect: false, uploadMs: 1200, genMs: 4000, clearMs: 1200, blockAt: 0, ...cfg };
const accounts = (C.accounts || ["acc0@gmail.com", "acc1@gmail.com"]).map((email) => ({ email, projects: [], library: [], gallery: [], used: {}, set: { model: "nb21", ratio: "16:9", count: 4 } }));
const blobs = new Map(); let nid = 1; const newId = () => "b" + (nid++);
const ev = { uploads: {}, picks: {}, submits: [], setEd: [], notify: [], extlog: [] };
const img = (f) => ({ type: f.endsWith(".png") ? "image/png" : "image/jpeg", buf: fs.readFileSync(D + f) });
blobs.set("p1", img("product.jpg")); blobs.set("p2", img("product2.jpg")); blobs.set("p2e", img("product2.jpg"));
const items = [
  { id: "p1", name: "قفاز ملاكمة أحمر", rd: 1, img: "/img/p1", colors: [] },
  { id: "p2", name: "كرة زرقا", rd: 1, ed: 1, img: "/img/p2e", orig: "/img/p2", img2: "/img/p2e", img4: "/img/p2e" },
];
const prompt = C.prompt || "عدّل صورة المنتج لتكون صورة إعلانية احترافية، ضع شعاري يسار الصورة بشكل صغير وضع خط طولي بين شعاري و شعار المنتج, ابعاد الصورة 4:5 , ضع المنتج منتصف الصورة";
const remote = JSON.parse(fs.readFileSync(D + "remote-test.json", "utf8"));
const send = (res, code, body, type = "application/json") => { res.writeHead(code, { "content-type": type, "cache-control": "no-store", "access-control-allow-origin": "*" }); res.end(type === "application/json" ? JSON.stringify(body) : body); };
const body = (req) => new Promise((r) => { const b = []; req.on("data", (c) => b.push(c)); req.on("end", () => r(Buffer.concat(b))); });
const fromData = (d) => { const m = String(d).match(/^data:([^;]+);base64,(.*)$/); return { type: m[1], buf: Buffer.from(m[2], "base64") }; };
const ERR_LIMIT = "لقد بلغت الحد الأقصى للاستخدام. يُرجى إعادة المحاولة لاحقاً أو الترقية لرفع سقف الاستخدام. لم يتم تحصيل رسوم منك مقابل عملية الإنشاء هذه.";
const ERR_BLOCK = "لاحظنا بعض الأنشطة غير المعتادة. يُرجى العلم أنّ إضافات المتصفّح التي تعدّل الصفحة قد تتسبب في حدوث مشاكل.";
let submitsN = 0;

https.createServer({ key: fs.readFileSync(D + "key.pem"), cert: fs.readFileSync(D + "cert.pem") }, async (req, res) => {
  const host = (req.headers.host || "").split(":")[0], u = new URL(req.url, "https://" + host), p = u.pathname;
  try {
    if (p === "/__ev") return send(res, 200, { ev, items, accounts: accounts.map((a) => ({ email: a.email, used: a.used, projects: a.projects, library: a.library.map((x) => x.name), set: a.set })) });
    if (host === "raw.githubusercontent.com") return send(res, 200, remote);
    if (host === "flow.google.com") {
      if (p.startsWith("/asb/")) { const b = blobs.get(p.slice(5)); return b ? send(res, 200, b.buf, b.type) : send(res, 404, {}); }
      if (p.startsWith("/mock/")) {
        const j = req.method === "POST" ? JSON.parse((await body(req)).toString() || "{}") : {}; const uix = +(j.u ?? u.searchParams.get("u") ?? 0); const A = accounts[uix];
        if (p === "/mock/state") return A ? send(res, 200, { acct: A, cfg: C }) : send(res, 200, { redirect: 0 });
        if (p === "/mock/newproject") { const id = "pj" + Math.random().toString(36).slice(2, 8); A.projects.push(id); return send(res, 200, { id }); }
        if (p === "/mock/save") { A.set = j.set; return send(res, 200, { ok: 1 }); }
        if (p === "/mock/upload") { const id = newId(); blobs.set(id, fromData(j.data)); A.library.push({ id, name: j.name }); A.gallery.push({ kind: "img", thumb: id, full: id, name: j.name }); ev.uploads[j.name] = (ev.uploads[j.name] || 0) + 1; console.log(`[flow] upload ${j.name} (acct ${uix})`); return send(res, 200, { id, acct: A }); }
        if (p === "/mock/event") { ev.picks[j.name] = (ev.picks[j.name] || 0) + 1; console.log(`[flow] pick from library ${j.name}`); return send(res, 200, {}); }
        if (p === "/mock/submit") {
          submitsN++; const rec = { acct: A.email, chips: j.chips, text: j.text, set: j.set, trusted: j.trusted }; ev.submits.push(rec);
          console.log(`[flow] SUBMIT acct=${A.email} model=${j.set.model} ratio=${j.set.ratio} x${j.set.count} chips=${JSON.stringify(j.chips)} text=${j.text}`);
          if (C.blockAt && submitsN >= C.blockAt) { A.gallery.push({ kind: "err", why: ERR_BLOCK }); return send(res, 200, { blocked: true, acct: A }); }
          if ((A.used[j.set.model] || 0) >= (C.quota[j.set.model] ?? 99)) { A.gallery.push({ kind: "err", why: ERR_LIMIT }); return send(res, 200, { limit: true, acct: A }); }
          A.used[j.set.model] = (A.used[j.set.model] || 0) + 1; const gid = newId(); A.gallery.push({ kind: "pending", gid }); return send(res, 200, { gid, acct: A });
        }
        if (p === "/mock/result") { const f = newId(), t = newId(); blobs.set(f, fromData(j.full)); blobs.set(t, fromData(j.thumb)); const g = A.gallery.find((x) => x.gid === j.gid); if (g) Object.assign(g, { kind: "img", full: f, thumb: t }); return send(res, 200, { acct: A }); }
        return send(res, 404, {});
      }
      return send(res, 200, fs.readFileSync(D + "mock-flow.html"), "text/html; charset=utf-8");
    }
    if (host === "ko-sport.online") {
      if (p === "/admin.html") return send(res, 200, `<!doctype html><title>admin</title><script>localStorage.setItem("ko_admin","testtok")</script>admin`, "text/html");
      if (p === "/brand/ws-logo.png") return send(res, 200, fs.readFileSync(D + "logo.png"), "image/png");
      if (p.startsWith("/img/")) { const b = blobs.get(p.slice(5)); return b ? send(res, 200, b.buf, b.type) : send(res, 404, {}); }
      const raw = req.method === "POST" ? await body(req) : Buffer.alloc(0);
      if (p === "/api/images") { const id = newId(); blobs.set(id, { type: req.headers["content-type"], buf: raw }); return send(res, 200, { url: "/img/" + id }); }
      const j = raw.length ? JSON.parse(raw.toString()) : {};
      if (p === "/api/wholesale/extkey") return send(res, 200, { key: "ek-test" });
      if (p === "/api/wholesale" && req.method === "GET") return send(res, 200, { items, cfg: { prompt } });
      if (p === "/api/wholesale/claim") return send(res, 200, { ok: true });
      if (p === "/api/wholesale/set-ed") { ev.setEd.push(j); const x = items.find((o) => o.id === j.id); if (x) { if (!j.extra) { x.ed = 1; x.img = j.img; x.orig = j.orig; } for (const k of ["img2", "img3", "img4"]) if (j[k]) x[k] = j[k]; } console.log(`[site] SET-ED ${j.id} ${JSON.stringify(j).slice(0, 200)}`); return send(res, 200, { ok: true }); }
      if (p === "/api/wholesale/extlog") { ev.extlog.push(j); const o = { ...j }; delete o.v; delete o.flow; if (o.p) o.p = "(probe)"; if (o.log) o.log = o.log.slice(0, 1); console.log("[log] " + JSON.stringify(o).slice(0, 300)); return send(res, 200, { ok: true }); }
      if (p === "/api/wholesale/notify") { ev.notify.push(j); console.log("[notify] " + j.text); return send(res, 200, { ok: true }); }
      if (p === "/__ev") return send(res, 200, { ev, items, accounts: accounts.map((a) => ({ email: a.email, used: a.used, projects: a.projects, library: a.library.map((x) => x.name), set: a.set })) });
    }
    send(res, 404, { error: "no route " + host + p });
  } catch (e) { console.error("ERR", e); send(res, 500, { error: String(e) }); }
}).listen(8443, "127.0.0.1", () => console.log("mock on 8443", JSON.stringify(C).slice(0, 200)));
