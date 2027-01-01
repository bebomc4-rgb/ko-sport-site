// HTMLRewriter تبع Cloudflare جوّا Node (html-rewriter-wasm: نفس المحرّك). بلاه السيرفر محلياً بيرجّع index.html متل ما هي، بلا أول شاشة والألوان يلي بيرسمهن للزبون.
// بينزل لحالو من npm أول مرة (متل esbuild بـ build.mjs)، وبيستعملو tools/pub.mjs بس
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execSync } from "node:child_process"; import { createRequire } from "node:module";
export function rewriter() {
  const d = path.join(os.tmpdir(), "ko-hrw-0.4.1"), f = path.join(d, "node_modules", "html-rewriter-wasm");
  if (!fs.existsSync(path.join(f, "package.json"))) { fs.mkdirSync(d, { recursive: true }); execSync(`npm i --no-save --no-audit --no-fund --silent --prefix "${d}" html-rewriter-wasm@0.4.1`, { stdio: "pipe" }); }
  const { HTMLRewriter: RW } = createRequire(import.meta.url)(f);
  return class HTMLRewriter {
    constructor() { this.L = []; }
    on(s, h) { this.L.push([s, h]); return this; }
    transform(res) {
      const L = this.L;
      return new Response(new ReadableStream({ async start(c) { const rw = new RW((x) => { if (x.length) c.enqueue(x.slice()); }); try { for (const [s, h] of L) rw.on(s, h); await rw.write(new Uint8Array(await res.arrayBuffer())); await rw.end(); c.close(); } catch (e) { c.error(e); } finally { rw.free(); } } }), { status: res.status, headers: res.headers });
    }
  };
}
