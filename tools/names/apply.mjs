// أسماء المنتجات المكررة (25/12/2026). ولا اسم بيتغيّر قبل موافقة صاحب المتجر.
// الاقتراحات بـ tools/names/list.json: [رقم بالصفحة، رابط المنتج، الاسم هلق، الاسم المقترح، (المكرر: رقم أصلو)]
// الموافقة: صفحة «أسماء المنتجات المكرّرة» بمحادثتو بتحفظها بـ names/approval: { count, edits:[{k,name}], skip:[k], hide:[k], fix }
//   1) node tools/names/apply.mjs approval.json   ← بيكتب شغلة «مرة وحدة» بـ src/_worker.js (بتمشي مع نبض الموقع)
//   2) node build.mjs && node tools/names/test.mjs && node smoke.mjs، وبعدين الرفع
//   3) لازم توصل رسالة «تغيّرت الأسماء» لصاحب المتجر بعد 4 دقايق. بعد أسبوعين: node tools/names/apply.mjs --clean   ← بيشيل اللائحة من كود السيرفر (وبعدها رفع)
import fs from 'node:fs';
const D = new URL('.', import.meta.url), W = new URL('../../src/_worker.js', D), A = '// <names-once>', Z = '// </names-once>', CALL = '  await namesOnce(env, request).catch(() => {});\n', AT = '// نبض الموقع: البوت بيدق على /api/studies/tick', HK = '  await hkOnce(env, request).catch(() => {});\n', CUT = '    if (cut > Math.max(5, byId.size * 0.2)) return json(', KEEP = '    namesKeep(list, old);\n';
let s = fs.readFileSync(W, 'utf8'); const die = (t) => { console.error('❌ ' + t); process.exit(1); };
if (s.includes(A)) { s = s.slice(0, s.indexOf(A)) + s.slice(s.indexOf(Z) + Z.length + 1); s = s.replace(CALL, '').replace(KEEP, ''); }
if (process.argv[2] === '--clean') { fs.writeFileSync(W, s); console.log('✅ انشالت اللائحة من كود السيرفر'); process.exit(0); }
const L = JSON.parse(fs.readFileSync(new URL('list.json', D), 'utf8')), by = new Map(L.map((r) => [r[0], r])), ap = JSON.parse(fs.readFileSync(process.argv[2] || die('وين ملف الموافقة؟'), 'utf8'));
if (ap.ok !== true || !Array.isArray(ap.skip) || !Array.isArray(ap.edits) || !Array.isArray(ap.hide)) die('ما في موافقة بهالملف');
// اسم كتبو بإيدو بيضل متل ما كتبو، بس الشرطة بتصير بفراغ من الجهتين متل باقي المتجر («لتر-R3» = «لتر - R3»)
const tidy = (t) => String(t || '').replace(/([\u0600-\u06ff])-(?=[A-Za-z])/g, '$1 - ').replace(/\s+-(?=\S)/g, ' - ').replace(/(\S)-\s+/g, '$1 - ').replace(/\s+/g, ' ').trim();
const own = new Map(ap.edits.map((e) => [e.k, tidy(e.name)])), skip = new Set(ap.skip), nz = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
for (const k of [...own.keys(), ...skip, ...ap.hide]) if (!by.has(k)) die('رقم مو باللائحة: ' + k);
const ch = L.filter((r) => r[3] && !skip.has(r[0])).map((r) => [r[1], r[2], own.get(r[0]) || r[3]]).filter((r) => r[1] !== r[2]), hide = ap.hide.map((k) => by.get(k)).map((r) => (r[4] ? [r[1], r[2], by.get(r[4])[1]] : die('مو من المكررين: ' + r[0])));
if (ch.length !== ap.count) console.log(`انتبه: وافق على ${ap.count} وطلع ${ch.length}`);
const seen = new Map(); for (const r of ch) { const z = nz(r[2]); if (r[2].length < 4) die('اسم قصير: ' + r[0]); if (seen.has(z)) die(`اسمين متل بعض: ${r[2]}`); seen.set(z, 1); }
const block = `${A} أسماء المنتجات المكررة يلي وافق عليها صاحب المتجر: مرة وحدة، بعد نسخة احتياطية، والروابط متل ما هي
const NM_L = ${JSON.stringify(ch)};
const NM_H = ${JSON.stringify(hide)}, NM_FIX = ${ap.fix === false ? 0 : 1};
let nmDone = false; const was = (x) => String((x && x.name) || "").trim();
// لوحة تحكم كانت مفتوحة من قبل التغيير بتحفظ كل الأسماء القديمة سوا: منخلّي الجديدة (تغيير اسم أو كذا اسم بالإيد بينحفظ عادي)
function namesKeep(list, old) {
  const M = new Map(NM_L.map((r) => [r[0], r])), S = new Set((Array.isArray(old) ? old : []).map((o) => o && o.id + "|" + was(o))), back = list.filter((p) => { const r = p && M.get(p.id); return r && was(p) === r[1] && S.has(p.id + "|" + r[2]); });
  if (back.length < 10) return; for (const p of back) p.name = M.get(p.id)[2];
  for (const [id] of NM_H) { const p = list.find((x) => x && x.id === id); if (p && old.some((o) => o && o.id === id && o.hidden)) p.hidden = true; }
}
async function namesOnce(env, request) {
  if (nmDone) return; if (await env.STORE.get("mig:names1")) { nmDone = true; return; }
  const raw = await env.STORE.get("products"); if (!raw) return;
  // إذا حدا عم يعدّل المنتجات هلق منستنى: لازم القائمة تضل نفسها بين دقّتين
  const h = await sha(raw), [h0, at] = String((await env.STORE.get("mig:names1:h")) || "").split("|"); if (h0 !== h) { await env.STORE.put("mig:names1:h", h + "|" + Date.now(), { expirationTtl: 86400 }); return; }
  if (Date.now() - +at < 100e3) return;
  const list = JSON.parse(raw), miss = []; if (!Array.isArray(list) || !list.length) return;
  await env.STORE.put("bak:pre-names1:products", raw, { metadata: { ts: new Date().toISOString() } });
  let n = 0, hid = 0, fx = 0;
  for (const [id, a, b] of NM_L) { const p = list.find((x) => x && x.id === id && was(x) === a); if (p) { p.name = b; n++; } else miss.push(id); }
  // المكرر بيتخبّى، ورابطو القديم بيفتح الأصل (aliases)
  for (const [id, a, to] of NM_H) { const p = list.find((x) => x && x.id === id && was(x) === a), o = list.find((x) => x && x.id === to); if (p && o) { p.hidden = true; o.aliases = [...new Set([...(o.aliases || []), id])]; hid++; } else miss.push(id); }
  // منتجين إلهن نفس الرابط: التاني كان يفتح الأول، فبياخد رابط لحالو
  if (NM_FIX) { const p = list.find((x) => x && x.id === "كفوف-جيم-1" && was(x) === "كفوف جيم - GOLDS GYM"); if (p && list.filter((x) => x && x.id === p.id).length > 1 && !list.some((x) => x && x.id === "كفوف-جيم-golds-gym")) { p.id = "كفوف-جيم-golds-gym"; fx = 1; } }
  if (n || hid || fx) { await env.STORE.put("products", JSON.stringify(list)); await purgeEdge("products"); }
  await env.STORE.put("mig:names1", JSON.stringify({ at: Date.now(), n, hid, fx, miss, L: NM_L })); nmDone = true;
  await ownerNotify(env, request, \`✅ تغيّرت الأسماء: \${n} منتج صار إلهن أسماء بتفرّقهن\${hid ? \`، وتخبّى \${hid} مكرر\` : ""}.\${miss.length ? \` (\${miss.length} كنت مغيّرهن إنت قبل، فما لمستهن)\` : ""}\\nإذا لوحة التحكم مفتوحة عندك، سكّرها وافتحها من جديد.\`).catch(() => {});
}
${Z}
`;
for (const t of [AT, HK, CUT]) if (s.split(t).length !== 2) die('ما لقيت المكان بـ _worker.js: ' + t.trim());
s = s.replace(AT, () => block + AT).replace(HK, () => HK + CALL).replace(CUT, () => KEEP + CUT); fs.writeFileSync(W, s);
console.log(`✅ انكتبت بـ src/_worker.js: ${ch.length} اسم، ${hide.length} تخباية${ap.fix === false ? '' : '، وتصليح رابط واحد'}`);
