// فحص أكل صفحة التغذية: node tools/nutri/foods.mjs
// كل مفتاح بـ foods.js لحالو، والسعرات متناسبة مع البروتين والكربو والدهون، ومقادير الكوكتيلات والوجبات موجودة، وكل صورة إلها مصدر (وأي صنف بلا صورة مكتوب بـ ai)
import fs from "node:fs";
const S = (f) => fs.readFileSync(new URL("../../src/assets/" + f, import.meta.url), "utf8"), w = {}; new Function("window", S("foods.js"))(w);
const K = w.KOFood, g = S("gym.js"), i = g.indexOf("var FOODS = ["), F0 = new Function("return " + g.slice(i + 12, g.indexOf("];", i) + 1))(), by = new Map(), bad = [];
const rows = (t) => t.trim().split("\n").map((l) => l.split("|")), add = (k, n, v) => { if (by.has(k)) bad.push("مكرر " + k); if (!/^[a-z][a-z0-9]*$/.test(k)) bad.push("مفتاح غلط " + k); by.set(k, { n, v }); };
F0.forEach((f, j) => add("f" + j, f[0], f.slice(2, 6)));
const old = Object.values(K.old).join(" ").split(" ").map(Number).sort((a, b) => a - b); if (old.length !== F0.length || old.some((x, j) => x !== j)) bad.push("old ناقص أو مكرر");
const names = new Set(F0.map((f) => f[0])), FIB = new Set(["parsley", "mint", "artich", "lemon", "mustard", "vinegar", "cocoa", "f108"]); // ألياف أو حمض: السعرات أقل من الحساب العادي
for (const [c] of K.cats) for (const x of rows(K.add[c])) {
  if (x.length !== 9) bad.push("سطر ناقص " + x[0]); add(x[0], x[1], x.slice(3, 7).map(Number)); if (names.has(x[1])) bad.push("اسم مكرر " + x[1]); names.add(x[1]);
  const [k, p, cb, f] = x.slice(3, 7).map(Number), e = 4 * p + 4 * cb + 9 * f; if (!FIB.has(x[0]) && Math.abs(e - k) > Math.max(8, 0.17 * k)) bad.push(`${x[1]}: ${k} سعرة والحساب ${Math.round(e)}`); if (!(+x[8] > 0)) bad.push("الحصة " + x[0]);
}
const ing = (t, n) => t.split(",").forEach((z) => { const [k, q] = z.split(":"); if (k !== "_w" && !by.has(k)) bad.push(n + ": ما في " + k); if (!(+q > 0)) bad.push(n + ": كمية " + z); });
const ck = rows(K.ck), ml = rows(K.meals); for (const x of ck) { ing(x[3], x[1]); add(x[0], x[1], []); } for (const x of ml) { ing(x[2], x[0]); if (!/^[bldspcgv]+$/.test(x[1])) bad.push("علامات " + x[0]); }
const pics = new Set(fs.readdirSync(new URL("../../src/assets/food/", import.meta.url)).map((f) => f.replace(/\.webp$/, ""))), src = JSON.parse(S("foods-src.json")), ai = new Set((K.ai || "").split(" ").filter(Boolean));
for (const k of by.keys()) { if (!pics.has(k) && !ai.has(k)) bad.push("بلا صورة ومو مكتوبة بـ ai: " + k + " " + by.get(k).n); if (pics.has(k) && ai.has(k)) bad.push("إلها صورة ومكتوبة بـ ai: " + k); if (pics.has(k) && !src[k]) bad.push("صورة بلا مصدر: " + k); }
const DS = JSON.parse(S("foods-ai.json")); if (Object.keys(DS).sort().join() !== [...ai].sort().join()) bad.push("ai بـ foods.js مو نفس foods-ai.json"); for (const k in DS) if (!/^[\x20-\x7e]{8,200}$/.test(DS[k])) bad.push("وصف غلط " + k);
for (const k of pics) if (!by.has(k)) bad.push("صورة بلا صنف: " + k);
console.log(bad.length ? "❌ " + bad.length + "\n" + bad.slice(0, 200).join("\n") : `✅ ${by.size} صنف (منهن ${ck.length} كوكتيل)، ${ml.length} وجبة، ${pics.size} صورة حقيقية، ${ai.size} مرسومة`); process.exit(bad.length ? 1 : 0);
