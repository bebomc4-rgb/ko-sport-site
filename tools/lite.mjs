// lite.mjs — نسختين من المتجر وقت البناء (v853، تقرير الفحص رقم 32: «كل صفحة بتنزّل يلي بدها ياه بس»):
//   store.js / store.css            = الخفيفة: لكل الزباين
//   store.full.js / store.full.css  = الكاملة: صاحب المتجر، التجار، موظفين الفروع، والصفحات التقيلة (index.html بيقرّر حسب ko_full)
// ما في شي بينكتب مرتين: الكود والتنسيق بيضلو بـ src/assets/store.js و store.css متل ما هنن، وهون بس مننقّي:
//   1) STUB: دوال ما بيحتاجها الزبون بترجع جواب ثابت (أو بتفتح النسخة الكاملة: koFull)
//   2) DROP: مستمعات (addEventListener، setInterval…) إلها علاقة بأدوات صاحب المتجر أو الجملة أو التمارين بس
//   3) كل تصريح ما عاد حدا بيستعملو بينشال لحالو (منمشي من يلي بيشتغل لحالو، ومنلحق كل اسم بيستعملو)
// ما ممكن يطلع اسم ناقص: أي شي بيستعملو كود الزبون بيضل. إذا انزاد كود جديد وما انذكر هون، بيضل بالخفيفة (أتقل شوي، بس ما بينكسر شي).
import { parse } from "./acorn.mjs";

const GO = "return koFull()";
export const STUB = {
  // صفحات كاملة ← النسخة الكاملة
  wholesalePage: GO, exlibPage: GO, goodsPage: GO, decidePage: GO, moneyPage: GO, showPage: GO, branchPage: GO, buildPage: GO, predictPage: GO, rankPage: GO, userPage: GO, mePage: GO,
  // تصميمات صاحب المتجر (النسخة النهائية، ستوديو، «اختار بإيدك»): بلا أي أثر عند الزبون
  kthId: 'return ""', kthParts: "return []", kthDesign: "return arguments[0]", kthStudio: "return arguments[0]", kthSnap: "", kthSync: "", kpkBar: "", kfinHide: "", studioHome: 'return ""', startStRows: "", stLogoOffsets: "",
  // أدوات صاحب المتجر
  ownFabOn: "return false", ownEdit: "return false", ownFab: "", ownTools: "", exlWarm: "", decideTile: "", lblTile: 'return ""', prnSetH: 'return ""', prnSet: "", accAv: 'return ""', accRkH: 'return ""', accRank: "",
  // الجملة: سلة التاجر وحماية الشاشة (التاجر دايماً على النسخة الكاملة)
  wsFetch: "return Promise.resolve(null)", wsCartSync: "return false", wsGuard: "", wsSumH: 'return ""', wsNeed: "return 0",
};
// أول سطر من المستمع أو السطر يلي بيشتغل لحالو
export const DROP = [
  /data-bnc|data-stdr|data-stlg|^try \{ (stdrApply|bncApply|stlgApply)\(|^addEventListener\("resize", \(\) => \{ try \{ (stLogoOffsets\(\)|app\.querySelectorAll\("\[data-st-crow\]"\))/, // لوغو وشريط الستوديو
  /^if \(PREVIEW\) window\.addEventListener\("message"/, // معاينة اللوحة (دايماً كاملة)
  /\bownUp\(\)|\[data-ownst\]|^set(Interval|Timeout)\((ownFab|ownTools)\b|\[data-stpk\]|classList\.contains\("kpk"\)/,
  /wsHideUpd|wsShot\(|\bWSG\.|wsGuardIn/, // حماية الجملة
  /^Object\.assign\(EXL_M|curRoute\(\)\.indexOf\("\/exlib"\)/, // التمارين
  /ko_wsback"\); \} catch \{\} if \(!wb|\bWS_KEEP = null|\bWS_TRY &&|ko_wsdup|\[data-wsx-|\[data-wsown\]/, // الجملة
];

// ---------- مين بيستعمل شو (مع مراعاة الأسماء المحلية) ----------
export function patNames(p, out = []) { if (!p) return out; switch (p.type) { case "Identifier": out.push(p.name); break; case "ObjectPattern": for (const q of p.properties) patNames(q.type === "RestElement" ? q.argument : q.value, out); break; case "ArrayPattern": for (const q of p.elements) patNames(q, out); break; case "AssignmentPattern": patNames(p.left, out); break; case "RestElement": patNames(p.argument, out); break; } return out; }
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
function kids(n) { const o = []; for (const k in n) { if (k === "type" || k === "start" || k === "end") continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === "string") o.push(x); } else if (v && typeof v.type === "string") o.push(v); } return o; }
function vars(n, out, top = true) { if (!n || (!top && isFn(n))) return; if (n.type === "VariableDeclaration" && n.kind === "var") for (const d of n.declarations) patNames(d.id, out); for (const c of kids(n)) vars(c, out, false); }
function blockDecl(list, out) { for (const s of list) { if (s.type === "VariableDeclaration" && s.kind !== "var") for (const d of s.declarations) patNames(d.id, out); else if ((s.type === "FunctionDeclaration" || s.type === "ClassDeclaration") && s.id) out.push(s.id.name); } }
export function free(node) {
  const used = new Set(), S = (n, p) => ({ n: new Set(n), p }), has = (sc, x) => { for (let s = sc; s; s = s.p) if (s.n.has(x)) return true; return false; };
  const pat = (p, sc) => { if (!p) return; switch (p.type) { case "Identifier": if (!has(sc, p.name)) used.add(p.name); return; case "ObjectPattern": for (const q of p.properties) { if (q.type === "RestElement") pat(q.argument, sc); else { if (q.computed) walk(q.key, sc); pat(q.value, sc); } } return; case "ArrayPattern": for (const q of p.elements) pat(q, sc); return; case "AssignmentPattern": pat(p.left, sc); walk(p.right, sc); return; case "RestElement": pat(p.argument, sc); return; default: walk(p, sc); } };
  const walk = (n, sc) => {
    if (!n) return;
    switch (n.type) {
      case "Identifier": if (!has(sc, n.name)) used.add(n.name); return;
      case "MemberExpression": walk(n.object, sc); if (n.computed) walk(n.property, sc); return;
      case "Property": case "PropertyDefinition": case "MethodDefinition": if (n.computed) walk(n.key, sc); walk(n.value, sc); return;
      case "LabeledStatement": walk(n.body, sc); return; case "BreakStatement": case "ContinueStatement": return;
      case "FunctionDeclaration": case "FunctionExpression": case "ArrowFunctionExpression": {
        const N = n.type === "ArrowFunctionExpression" ? [] : ["arguments"]; if (n.type === "FunctionExpression" && n.id) N.push(n.id.name);
        for (const p of n.params) patNames(p, N); if (n.body.type === "BlockStatement") { vars(n.body, N); blockDecl(n.body.body, N); }
        const s = S(N, sc); for (const p of n.params) pat(p, s); if (n.body.type === "BlockStatement") for (const b of n.body.body) walk(b, s); else walk(n.body, s); return;
      }
      case "BlockStatement": case "StaticBlock": { const v = []; blockDecl(n.body, v); const s = S(v, sc); for (const b of n.body) walk(b, s); return; }
      case "SwitchStatement": { walk(n.discriminant, sc); const v = []; for (const c of n.cases) blockDecl(c.consequent, v); const s = S(v, sc); for (const c of n.cases) { walk(c.test, s); for (const b of c.consequent) walk(b, s); } return; }
      case "ForStatement": case "ForInStatement": case "ForOfStatement": { const v = [], i = n.type === "ForStatement" ? n.init : n.left; if (i && i.type === "VariableDeclaration" && i.kind !== "var") for (const d of i.declarations) patNames(d.id, v); const s = S(v, sc); for (const c of kids(n)) walk(c, s); return; }
      case "CatchClause": { const s = S(patNames(n.param), sc); if (n.param) pat(n.param, s); walk(n.body, s); return; }
      case "VariableDeclarator": pat(n.id, sc); walk(n.init, sc); return;
      default: for (const c of kids(n)) walk(c, sc);
    }
  };
  walk(node, null); return used;
}
// تصريح بلا أثر جانبي: بينشال إذا ما حدا استعملو
const PURE_CALL = /^(map|split|join|filter|concat|slice|freeze|entries|keys|values|fromEntries|trim|replace|test|toLowerCase)$/;
function pure(e) {
  if (!e) return true;
  switch (e.type) {
    case "Literal": case "Identifier": case "ArrowFunctionExpression": case "FunctionExpression": return true;
    case "TemplateLiteral": return e.expressions.every(pure);
    case "ArrayExpression": return e.elements.every((x) => pure(x && x.type === "SpreadElement" ? x.argument : x));
    case "ObjectExpression": return e.properties.every((p) => (p.type === "SpreadElement" ? pure(p.argument) : (!p.computed || pure(p.key)) && pure(p.value)));
    case "UnaryExpression": return pure(e.argument);
    case "BinaryExpression": case "LogicalExpression": return pure(e.left) && pure(e.right);
    case "ConditionalExpression": return pure(e.test) && pure(e.consequent) && pure(e.alternate);
    case "MemberExpression": return pure(e.object) && (!e.computed || pure(e.property));
    case "NewExpression": return e.callee.type === "Identifier" && /^(Map|Set|WeakMap|WeakSet|RegExp)$/.test(e.callee.name) && e.arguments.every(pure);
    case "CallExpression": return e.callee.type === "MemberExpression" && !e.callee.computed && PURE_CALL.test(e.callee.property.name) && pure(e.callee.object) && e.arguments.every(pure);
    default: return false;
  }
}
const names = (n) => (n.type === "FunctionDeclaration" ? [n.id.name] : n.type === "VariableDeclaration" ? n.declarations.flatMap((d) => patNames(d.id)) : []);
function closure(src) {
  for (const n of parse(src, { ecmaVersion: 2022, sourceType: "script" }).body) { const c = n.type === "ExpressionStatement" && n.expression.type === "CallExpression" ? n.expression.callee : null; if (c && isFn(c) && c.body.body && c.body.body.length > 100) return c.body.body; }
  throw new Error("store.js: ما لقيت جسم المتجر");
}

export function liteJs(src) {
  const T = closure(src).map((n) => ({ n, d: names(n), code: src.slice(n.start, n.end) })), own = new Map();
  for (const t of T) for (const d of t.d) own.set(d, t);
  for (const k of Object.keys(STUB)) { const t = own.get(k); if (!t) throw new Error("STUB: ما في «" + k + "» بـ store.js"); if (t.d.length > 1) throw new Error("STUB: «" + k + "» مو لحالو بالسطر"); t.stub = STUB[k]; }
  const hit = DROP.map(() => 0);
  for (const t of T) if (!t.d.length) { const i = DROP.findIndex((re) => re.test(t.code)); if (i >= 0) { t.drop = 1; hit[i]++; } }
  if (hit.some((x) => !x)) throw new Error("DROP: نمط ما لقى ولا سطر (رقم " + (hit.indexOf(0) + 1) + ")");
  for (const t of T) t.u = [...free(t.n)].filter((x) => own.has(x) && own.get(x) !== t);
  const keep = new Set(), add = (t) => { if (keep.has(t)) return; keep.add(t); if (t.stub == null) for (const x of t.u) add(own.get(x)); };
  for (const t of T) if (!t.drop && t.stub == null && (!t.d.length || (t.n.type === "VariableDeclaration" && !t.n.declarations.every((d) => pure(d.init) && (d.id.type === "Identifier" || !d.init))))) add(t);
  const body = T.filter((t) => keep.has(t)).map((t) => (t.stub == null ? t.code : `function ${t.d[0]}() { ${t.stub} }`));
  // فحص أخير: ولا اسم ناقص
  const code = "(() => {\n" + LITE_HEAD + body.slice(/^"use strict"/.test(body[0]) ? 1 : 0).join("\n") + "\n})();\n", decl = new Set(["koFull", "koNeed"]);
  const B = closure(code); for (const n of B) for (const d of names(n)) decl.add(d);
  for (const n of B) for (const x of free(n)) if (own.has(x) && !decl.has(x)) throw new Error("اسم ناقص بالنسخة الخفيفة: " + x);
  return { code, all: T.length, kept: keep.size, stubs: T.filter((t) => keep.has(t) && t.stub != null).map((t) => t.d[0]), dropped: T.filter((t) => t.drop).length, gone: T.filter((t) => !keep.has(t)).flatMap((t) => t.d) };
}
// أول الخفيفة: إذا الكاملة اشتغلت (index.html طلبها) منوقف. وإذا هالجهاز بدو الكاملة ولسا ما انطلبت (أول مرة)، منجيبها هون دغري بلا إعادة فتح. وإذا ما نزلت (نت مقطوع) منكمّل بالخفيفة.
// koFull = بنص الاستعمال (كبس على الجملة، أو طلع تاجر): منعلّم الجهاز ومنرجع نفتح الصفحة
const LITE_HEAD = `"use strict";
if (window.__koS) return;
function koNeed() { try { const a = JSON.parse(localStorage.getItem("ko_acct") || "null"), c = (a && a.account) || {}; return String(c.phone || "").replace(/\\D/g, "").slice(-9) === "938986875" || !!c.ws || !!c.br || (JSON.parse(localStorage.getItem("ko_cart") || "[]") || []).some((l) => /^ws:/.test(l.id)); } catch { return false; } }
// (v887) الكاملة انطلبت وما وصلت (الموقع عم ينرفع، أو النت قطع)، والصفحة ما بتمشي بلاها (الجملة وأخواتها): منرجع نطلبها 5 مرات خلال 9 ثواني قبل ما نكمّل بالخفيفة
if (window.__koFull && !window.__koTry && /^\\/ar\\/(wholesale|exlib|goods|branch|build|predict|me|rank|u|idcard)(\\/|$)/.test(location.pathname)) {
  window.__koTry = 1; const me = document.currentScript, src = (me && me.src) || "/assets/store.js", q = src.includes("?") ? "&" : "?", put = (tag, o) => document.head.appendChild(Object.assign(document.createElement(tag), o));
  const css = [...document.querySelectorAll('link[href*="store.full.css"]')].some((l) => l.sheet), go = (k) => {
    if (!css && k < 3) put("link", { rel: "stylesheet", href: src.replace("store.js", "store.full.css") + q + "r=" + k });
    put("script", { src: src.replace("store.js", "store.full.js") + q + "r=" + k, onerror: () => (k < 5 ? setTimeout(go, k * 900, k + 1) : put("script", { src: src + q + "r=9" })) });
  };
  setTimeout(go, 500, 1); return;
}
if (!window.__koFull) {
  let need = koNeed(); try { need = need || localStorage.getItem("ko_full") === "1"; } catch {}
  if (need) {
    const me = document.currentScript, src = (me && me.src) || "/assets/store.js", mk = (tag, o) => Object.assign(document.createElement(tag), o), put = (x) => document.head.appendChild(x);
    window.__koFull = 1; try { localStorage.setItem("ko_full", "1"); } catch {}
    const go = () => put(mk("script", { src: src.replace("store.js", "store.full.js"), onerror: () => put(mk("script", { src: src + (src.includes("?") ? "&" : "?") + "r=1" })) }));
    put(mk("link", { rel: "stylesheet", href: src.replace("store.js", "store.full.css"), onload: go, onerror: go }));
    return;
  }
}
function koFull() {
  if (window.__koFull) { // (v887) لسا ما وصل كود هالقسم: منضل نجرّب، وبينفتح لحالو أول ما يوصل (كان بيوقف على «النت ضعيف»)
    const el = document.querySelector("#app"), me = document.querySelector('script[src*="/assets/store.js"]'), u = ((me && me.src) || "/assets/store.js").replace("store.js", "store.full.js").replace(/([?&])r=\\d+/, "$1r=0"), at = location.pathname; let n = 0, rl = 0;
    try { rl = +sessionStorage.getItem("ko_frl") || 0; } catch {}
    if (el) el.innerHTML = '<div class="empty"><b>لحظة، عم نفتح هالقسم…</b>النت ضعيف أو الموقع عم يتحدّث. بينفتح لحالو.<br><br><button type="button" class="btn btn-dark" onclick="location.reload()">جرّب هلق</button></div>';
    const t = async () => { if (location.pathname !== at) return; try { const r = await fetch(u, { cache: "reload" }); if (r.ok && rl < 4) { try { sessionStorage.setItem("ko_frl", rl + 1); } catch {} location.reload(); return; } } catch {} if (++n < 60) setTimeout(t, 2000); };
    setTimeout(t, 1200); return;
  }
  let ok = false; try { localStorage.setItem("ko_full", "1"); ok = localStorage.getItem("ko_full") === "1"; } catch {}
  if (ok) location.reload(); else { const u = new URL(location.href); u.searchParams.set("full", "1"); location.replace(u.href); }
}
window.__koLite = () => { if (!window.__koFull && koNeed() && !/\\/(checkout|done)(\\/|$)/.test(location.pathname)) koFull(); };
`;
export const fullJs = (src) => { closure(src); return "window.__koS=1;" + src; };

// ---------- التنسيق ----------
import { parseCss, splitTop } from "../critical.mjs";
// القاعدة بتضل إذا كل كلاس وid فيها إلو أثر بكود الزبون (الجافاسكربت الخفيف، index.html، قوالب السيرفر، fx، media، promo، pwa). الشك = بتضل
export function liteCss(css, sources) {
  const words = new Set(), pre = new Set();
  for (const s of sources) {
    for (const m of s.matchAll(/[A-Za-z_][\w-]*/g)) words.add(m[0]);
    for (const m of s.matchAll(/([A-Za-z_][\w-]*-)(?=\$\{|["'\`]\s*\+)/g)) pre.add(m[1]); // «car-fx-\${fx}» أو "pg-" + x
  }
  const PRE = [...pre], known = (w) => words.has(w) || PRE.some((p) => w.startsWith(p));
  const OWN = /\[data-(kp|kth|kown)\b/; // تصميمات صاحب المتجر: الزبون ما بيكون عندو هالخانات أبداً
  const live = (sel) => {
    let out = "", d = 0, br = 0, q = "", at = "";
    for (let i = 0; i < sel.length; i++) { const c = sel[i]; if (q) { if (c === q) q = ""; at += br && !d ? c : ""; continue; } if (c === '"' || c === "'") { q = c; at += br && !d ? c : ""; continue; } if (c === "(") d++; else if (c === ")") { d--; out += " "; continue; } if (!d) { if (c === "[") br++; if (br) at += c; else out += c; if (c === "]") { br--; out += " "; } } }
    if (OWN.test(at)) return false;
    for (const m of out.matchAll(/([.#])(-?[_a-zA-Z\u00A0-\uFFFF][\w\u00A0-\uFFFF-]*)/g)) if (!known(m[2])) return false;
    return true;
  };
  const filter = (L) => L.flatMap((n) => {
    if (n.type === "rule") { const p = splitTop(n.sel, ",").filter(live); return p.length ? [{ ...n, sel: p.join(",") }] : []; }
    if (n.children) { const ch = filter(n.children); return ch.length ? [{ ...n, children: ch }] : []; }
    return [n];
  });
  const kept = filter(parseCss(css)), text = (L) => L.map((n) => (n.type === "rule" ? `${n.sel}{${n.body}}` : n.type === "stmt" ? n.text : n.children ? `${n.prelude}{${text(n.children)}}` : `${n.prelude}{${n.body}}`)).join("");
  // حركات ما عاد حدا بيستعملها (الاسم مو مكتوب ولا بقاعدة ولا بالكود)
  const flat = text(kept.filter((n) => !/^@(-webkit-)?keyframes\s/i.test(n.prelude || "")));
  const use = new Set(flat.match(/[A-Za-z_][\w-]*/g));
  return text(kept.filter((n) => { const m = /^@(?:-webkit-)?keyframes\s+["']?([\w-]+)/i.exec(n.prelude || ""); return !m || use.has(m[1]) || known(m[1]); }));
}
