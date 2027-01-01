// متغيّر بينكتب فيه وما إلو تعريف (v909): بملفات "use strict" بيوقف الصفحة بنص الشغل، و`node --check` ما بيشوفو. smoke.mjs بيشغّلو على كل ملفات المتصفح.
// صارت بـ v908: «; hd = …» بدل «, hd = …» بـ lbledit.js، والصورة ما عادت تنرسم. لحالو: node tools/undef.mjs src/assets/*.js
import fs from "node:fs"; import { pathToFileURL } from "node:url"; import { parse } from "./acorn.mjs";
export function undef(code) {
  const ast = parse(code, { ecmaVersion: "latest", sourceType: "script", locations: true, allowReturnOutsideFunction: true }), has = new Set(), put = [];
  const pat = (n) => { if (!n) return; if (n.type === "Identifier") has.add(n.name); else if (n.type === "ObjectPattern") n.properties.forEach((p) => pat(p.value || p.argument)); else if (n.type === "ArrayPattern") n.elements.forEach(pat); else if (n.type === "AssignmentPattern") pat(n.left); else if (n.type === "RestElement") pat(n.argument); };
  const set = (n) => { if (!n) return; if (n.type === "Identifier") put.push(n); else if (n.type === "ObjectPattern") n.properties.forEach((p) => set(p.value || p.argument)); else if (n.type === "ArrayPattern") n.elements.forEach(set); else if (n.type === "AssignmentPattern") set(n.left); };
  (function go(n) { if (!n || typeof n !== "object") return; if (Array.isArray(n)) return n.forEach(go); if (n.type === "VariableDeclarator") pat(n.id); else if (/Function/.test(n.type)) { if (n.id) has.add(n.id.name); n.params.forEach(pat); } else if (n.type === "ClassDeclaration" && n.id) has.add(n.id.name); else if (n.type === "CatchClause") pat(n.param); else if (n.type === "AssignmentExpression") set(n.left); else if (n.type === "UpdateExpression") set(n.argument); for (const k in n) if (k !== "loc" && k !== "type") go(n[k]); })(ast);
  return put.filter((n) => !has.has(n.name)).map((n) => n.name + ":" + n.loc.start.line);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const f of process.argv.slice(2)) { try { const r = undef(fs.readFileSync(f, "utf8")); if (r.length) console.log(f, r.slice(0, 12)); } catch (e) { console.log(f, "PARSE", e.message); } }
