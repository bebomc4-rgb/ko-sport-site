// KO SPORT — قارئ الباركود، عامل بالخلفية (الصفحة ما بتعلّق). ZXing-C++ عن طريق zxing-wasm 3.1.9 (MIT / Apache-2.0) + engine.mjs.
// البناء (بمجلد فاضي): npm i zxing-wasm@3.1.9 esbuild@0.27.2، وانسخ tools/scan/*.mjs جنبو، وبعدين:
//   npx esbuild worker.mjs --bundle --minify --format=iife --target=es2020 --outfile=scan-worker.js   ← src/assets/scan-worker.js
//   cp node_modules/zxing-wasm/dist/reader/zxing_reader.wasm                                           ← src/assets/zxing_reader.wasm (build.mjs بينسخو لـ dist/assets)
//   ومع كل تغيير هون: زيد رقم scan-worker.js?v= بـ branch.js
/*! KO SPORT scan-worker: zxing-wasm 3.1.9 (MIT, (c) Ze-Zheng Wu) + ZXing-C++ (Apache-2.0) */
import { readBarcodes, prepareZXingModule } from "zxing-wasm/reader";
import { scan } from "./engine.mjs";
// المحرّك (wasm) ملف لحالو بمجلد النشر (مو جوّا الـ worker تبع الموقع، لحتى ما يتقّل على الزباين). وإذا ما وصل: نفس الملف من jsDelivr
const get = async () => { for (const u of ["/assets/zxing_reader.wasm?v=319", "https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/reader/zxing_reader.wasm"]) try { const r = await fetch(u); if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 5e5) return b; } } catch {} throw new Error("wasm"); };
const ready = get().then((wasmBinary) => prepareZXingModule({ overrides: { wasmBinary }, fireImmediately: true }));
ready.then(() => self.postMessage({ ready: 1 }), (e) => self.postMessage({ fail: String((e && e.message) || e) }));
let n = 0;
self.onmessage = async (e) => {
  const { id, w, h, buf, mode, lin } = e.data, t0 = performance.now(), info = {}; let r = null, err;
  try { await ready; r = await scan(readBarcodes, { width: w, height: h, data: new Uint8ClampedArray(buf), colorSpace: "srgb" }, mode, lin, n++, info); } catch (x) { err = String((x && x.message) || x); }
  self.postMessage({ id, r, err, info, ms: performance.now() - t0 });
};
