// «وين هالشي بالكود؟»: node tools/where.mjs "كلمة من الشاشة أو من الكود" [كم سطر]
// بيدوّر بكل ملفات src، وبيقلّك الملف والسطر والدالة يلي جوّاها. الأسرع: انسخ جملة من الشاشة متل ما هي
import fs from "node:fs"; import path from "node:path";
const [q, n = "25"] = process.argv.slice(2); if (!q) { console.log('مثال: node tools/where.mjs "إتمام الطلب"'); process.exit(1); }
const root = new URL("../src/", import.meta.url).pathname, files = []; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(js|css|html|txt)$/.test(f.name) && fs.statSync(p).size < 3e6) files.push(p); } })(root);
const norm = (s) => s.toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"), Q = norm(q); let hits = 0;
for (const f of files.sort((a, b) => (/_worker|store\.js/.test(b) ? 1 : 0) - (/_worker|store\.js/.test(a) ? 1 : 0))) {
  const L = fs.readFileSync(f, "utf8").split("\n"), d = /\.js$/.test(f) && !/_worker/.test(f) ? 2 : 0, RE = new RegExp(`^\\s{${d}}(?:async )?function ([\\w$]+)|^\\s{${d}}(?:const|let) ([\\w$]+) = (?:async )?(?:\\([^)]*\\)|[\\w$]+) =>`); let fn = "";
  for (let i = 0; i < L.length; i++) {
    const m = RE.exec(L[i]); if (m) fn = m[1] || m[2];
    const at = norm(L[i]).indexOf(Q); if (at < 0) continue; if (hits++ < +n) console.log(`${path.relative(root, f)}:${i + 1}${fn ? "  [" + fn + "]" : ""}\n    ${L[i].slice(Math.max(0, at - 60), at + 110).trim()}`);
  }
}
console.log(hits ? `\n${hits} مكان${hits > +n ? ` (بيّنّا أول ${n})` : ""}` : "ما لقينا شي. جرّب كلمة أقصر");
