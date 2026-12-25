// تجربة الكبسات بنفس اللحظة (25/12/2026):  node tools/race-test.mjs [votes many change reviews social owner redeem fail]
// 50 زبون بيكبسو سوا من 3 مواقع و6 نسخ من السيرفر، على تخزين متل Cloudflare KV الحقيقي: القراية محفوظة 60 ثانية، list بتتأخر، وكتابة وحدة بالثانية لنفس المفتاح (429).
// لازم كل يلي انقلو «انحفظ» يكون محفوظ، والقوائم المجمّعة توصل للعدد الصح. شغّلها بعد أي تعديل على predApi أو socialApi أو reviews. الوقت مسرّع K مرة (20).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import { pathToFileURL } from 'node:url';
const RT = Date, real = () => performance.timeOrigin + performance.now(), t0 = real(), sTO = globalThis.setTimeout;
let K = +process.env.K || 20; const base = Date.now();
const now = () => Math.round(base + (real() - t0) * K);
class FDate extends RT { constructor(...a) { a.length ? super(...a) : super(now()); } static now() { return now(); } }
globalThis.Date = FDate; globalThis.setTimeout = (f, ms, ...a) => sTO(f, (ms || 0) / K, ...a);
AbortSignal.timeout = (ms) => { const c = new AbortController(); sTO(() => c.abort(new DOMException('timeout', 'TimeoutError')), ms / K); return c.signal; };
const nap = (ms) => new Promise((r) => sTO(r, ms / K));
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
function world({ sameLag = 0, otherLag = 60e3, fail = 0 } = {}) {
  const V = new Map(), lastPut = new Map(); let seq = 0; const st = { put: 0, get: 0, list: 0, e429: 0, del: 0 };
  const latest = (k) => { const h = V.get(k); if (!h) return null; const v = h[h.length - 1]; return v.del || (v.exp && v.exp < now()) ? null : v; };
  const enc = (v) => (typeof v === 'string' ? v : v instanceof ArrayBuffer || ArrayBuffer.isView(v) ? Buffer.from(v.buffer || v) : String(v));
  const commit = (k, o) => { if (!V.has(k)) V.set(k, []); const h = V.get(k); h.push({ ...o, t: now(), id: ++seq }); if (h.length > 40) h.splice(0, h.length - 40); return h[h.length - 1]; };
  const raw = { set: (k, v, metadata) => commit(k, { v: typeof v === 'string' ? v : JSON.stringify(v), metadata: metadata || null, loc: -1, t: 0 }), get: (k, t) => { const v = latest(k); return v ? (t === 'json' ? JSON.parse(v.v) : v.v) : null; }, meta: (k) => { const v = latest(k); return v && v.metadata; }, keys: (p = '') => [...V.keys()].filter((k) => k.startsWith(p) && latest(k)), st };
  // موقع: كل المواقع إلها نفس التخزين المركزي، بس كل واحد إلو قراية محفوظة
  const at = (loc) => {
    const C = new Map();
    const read = async (k, o) => { st.get++; await nap(rnd(4, 30)); const ttl = ((o && typeof o === 'object' && o.cacheTtl) || 60) * 1000, c = C.get(k); if (c && now() < c.at + ttl) return c.v; const v = latest(k); C.set(k, { at: now(), v }); return v; };
    const out = (v, o) => { if (!v) return null; const t = typeof o === 'string' ? o : o && o.type; const x = v.v; return t === 'json' ? JSON.parse(x) : t === 'arrayBuffer' ? (Buffer.isBuffer(x) ? x.buffer.slice(x.byteOffset, x.byteOffset + x.length) : new TextEncoder().encode(x).buffer) : x; };
    return {
      async get(k, o) { if (Array.isArray(k)) { const m = new Map(); for (const x of k) m.set(x, out(await read(x, o), o)); return m; } return out(await read(k, o), o); },
      async getWithMetadata(k, o) { const v = await read(k, o); return { value: out(v, o), metadata: v ? v.metadata : null }; },
      async put(k, v, o) {
        st.put++; if (typeof k !== 'string' || Buffer.byteLength(k) > 512) throw new Error('KV PUT failed: 414 key'); if (o && o.metadata && Buffer.byteLength(JSON.stringify(o.metadata)) > 1024) throw new Error('KV PUT failed: 413 metadata'); if (o && o.expirationTtl != null && !(o.expirationTtl >= 60)) throw new Error('KV PUT failed: 400 Invalid expiration_ttl'); if (v === undefined || v === null) throw new TypeError('KV put() accepts only strings, ArrayBuffers…');
        if (v && v.getReader) v = Buffer.from(await new Response(v).arrayBuffer()); await nap(rnd(15, 90));
        if (fail && Math.random() < fail) throw new Error('KV PUT failed: 500');
        const l = lastPut.get(k); if (l != null && now() - l < 1000) { st.e429++; throw new Error('KV PUT failed: 429 Too Many Requests'); } lastPut.set(k, now());
        C.set(k, { at: now(), v: commit(k, { v: enc(v), metadata: (o && o.metadata) || null, exp: o && o.expirationTtl ? now() + o.expirationTtl * 1000 : 0, loc }) });
      },
      async delete(k) { st.del++; await nap(rnd(15, 60)); if (V.has(k)) C.set(k, { at: now(), v: null }), commit(k, { del: 1, loc }); },
      async list(o = {}) {
        st.list++; await nap(rnd(30, 140)); const p = o.prefix || '', lim = Math.min(1000, o.limit || 1000), T = now(), res = [];
        const ks = [...V.keys()].filter((k) => k.startsWith(p)).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b))); let i = o.cursor ? +o.cursor : 0;
        for (; i < ks.length && res.length < lim; i++) { const h = V.get(ks[i]); let v = null; for (let j = h.length - 1; j >= 0; j--) { const lag = h[j].loc === -1 ? 0 : h[j].loc === loc ? sameLag * hash(h[j].id + '|' + loc) : otherLag * hash(h[j].id + '|' + loc); if (h[j].t + lag <= T) { v = h[j]; break; } } if (v && !v.del && !(v.exp && v.exp < T)) res.push({ name: ks[i], ...(v.metadata ? { metadata: v.metadata } : {}), ...(v.exp ? { expiration: v.exp / 1000 | 0 } : {}) }); }
        return i < ks.length ? { keys: res, list_complete: false, cursor: String(i) } : { keys: res, list_complete: true };
      },
    };
  };
  return { at, raw, st };
}

// نسخة من dist بالقسم الاجتماعي مفتوح (بالتجربة بس)
const only = process.argv.slice(2), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ko-race-')), FILE = path.join(DIR, '_worker.js');
{ const src = fs.readFileSync(new URL('../src/_worker.js', import.meta.url), 'utf8'), t = src.replace(/^const SOCIAL_LIVE = false;/m, 'const SOCIAL_LIVE = true;'); if (t === src) throw new Error('SOCIAL_LIVE?'); fs.writeFileSync(FILE, t); }
globalThis.fetch = async () => { throw new Error('no net'); };
console.warn = () => {}; const SECRET = 'local-secret-local-secret-1234567';
const tok = (ph) => { const b = `${ph}.${Date.now() + 1e12}.aaaaaaaa`; return b + '.' + crypto.createHmac('sha256', SECRET).update(b).digest('base64url'); };
const PH = (i) => '09' + String(40000000 + i), OWN = '0938986875';
let seq = 0; const NODES = []; // كل عقدة = نسخة لحالها من السيرفر (isolate) بموقع
// (v853) كود السيرفر الأصلي من src (بـ dist صار مصغّر، فما بينفتح فيه SOCIAL_LIVE)، وملفات الموقع من src كمان
const ASSETS = { fetch: async (r) => { try { return new Response(fs.readFileSync(new URL('../src' + new URL(r.url || r).pathname, import.meta.url))); } catch { return new Response('', { status: 404 }); } } };
async function nodes(W, n = 6, locs = 3) { const out = []; for (let i = 0; i < n; i++) { const store = W.at(i % locs); if (i >= locs) store.__ = 1; const mod = (await import(pathToFileURL(FILE).href + '?n=' + ++seq)).default; out.push({ mod, loc: i % locs, env: { STORE: out[i % locs] && i >= locs ? out[i % locs].env.STORE : store, ADMIN_PASSWORD: 'test-admin-local', AI: { run: async () => ({ response: '' }) }, ASSETS } }); } return out; }
const bg = new Set();
async function call(node, path, { m = 'GET', b, ph, admin, ip } = {}) {
  const h = { 'cf-connecting-ip': ip || (ph ? '10.' + (+ph.slice(-6) >> 16 & 255) + '.' + (+ph.slice(-6) >> 8 & 255) + '.' + (+ph.slice(-6) & 255) : '9.9.9.9'), 'content-type': 'application/json' };
  if (ph) h.authorization = 'Bearer ' + tok(ph); if (admin) h.authorization = 'Bearer test-admin-local';
  const ctx = { waitUntil: (p) => { const q = Promise.resolve(p).catch(() => {}).finally(() => bg.delete(q)); bg.add(q); }, passThroughOnException() {} };
  let r; try { r = await node.mod.fetch(new Request('https://ko-sport.online' + path, { method: m, headers: h, body: b ? JSON.stringify(b) : undefined }), node.env, ctx); } catch (e) { return { s: 500, j: { error: String(e && e.message || e) } }; }
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 200) }; } return { s: r.status, j };
}
const settle = async (N, ms = 200e3) => { const T = now() + ms; while (now() < T) { for (const n of N) await call(n, '/api/settings').catch(() => {}); await call(N[0], '/api/studies/tick', { ip: '1.1.1.' + (now() / 1000 | 0) % 250 }); await nap(20e3); } while (bg.size) await Promise.all([...bg]); };
let bad = 0, good = 0; const ok = (c, m, x = '') => { if (c) good++; else bad++; console.log((c ? '✅ ' : '❌ ') + m + (x !== '' ? '  ' + x : '')); return c; };
const seed = (W, { reviews = [], board = {}, matches = [], picks = {}, cnt = {}, u = {} } = {}) => {
  W.raw.set('acct:secret', SECRET); W.raw.set('acct:secrets', [SECRET]);
  for (const p of [OWN, ...Array.from({ length: 240 }, (_, i) => PH(i))]) W.raw.set('acct:' + p, { name: p === OWN ? 'صاحب المتجر' : 'زبون رقم ' + 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'[+p.slice(-4) % 28] + ' ' + p.slice(-4), phone: p, governorate: 'دمشق', hash: 'aaaaaaaa', salt: 'x', verified: true, at: '2026-01-01T00:00:00Z', idOk: 1 });
  W.raw.set('settings', { design: { reviewsAuto: true } }); W.raw.set('products', Array.from({ length: 12 }, (_, i) => ({ id: 'p' + i, name: 'منتج ' + i, price: 100, category: 'x', in_stock: true, image: '/img/a' })));
  for (const k of ['mig:2026-10-27-a', 'mig:2026-10-27-b', 'mig:2026-10-28-a', 'mig:2026-10-28-b', 'mig:2026-10-28-c', 'mig:2026-10-29-a', 'mig8-about-page-2026-11-08-d', 'mig9-home-title-syria-2026-11-08', 'mig7-home-title-2026-10-31']) W.raw.set(k, { at: 1 });
  W.raw.set('reviews', reviews); W.raw.set('pred:board', board); W.raw.set('pred:matches', matches); W.raw.set('pred:cnt', cnt); W.raw.set('pred:cfg', { testers: Array.from({ length: 240 }, (_, i) => PH(i)) }); W.raw.set('pred:sync', String(Date.now() + 1e9));
  for (const [k, v] of Object.entries(picks)) W.raw.set('pred:picks:' + k, v); for (const [k, v] of Object.entries(u)) W.raw.set('pred:u:' + k, v);
};
const M = (id, o = {}) => ({ id, sport: 'football', league: 'تجربة', a: 'فريق أ', b: 'فريق ب', ai: '/img/a', bi: '/img/b', at: Date.now() + 3 * 3600e3, draw: true, pts: 100, res: '', ...o });
const S = {};

S.votes = async () => {
  const W = world(); seed(W, { matches: [M('m1')] }); const N = await nodes(W);
  const R = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % N.length], '/api/pred/pick', { m: 'POST', ph: PH(i), b: { id: 'm1', sa: i % 3, sb: 1 } })));
  ok(R.every((r) => r.s === 200), '50 تصويت بنفس اللحظة: الكل رجّع «انحفظ»', R.filter((r) => r.s !== 200).length + ' فشلو ' + JSON.stringify((R.find((r) => r.s !== 200) || {}).j || ''));
  const G = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % N.length], '/api/pred', { ph: PH(i) })));
  const own = G.filter((g, i) => { const x = g.j.matches && g.j.matches[0]; return x && x.mine && x.mine.sa === i % 3 && x.counts[x.mine.k] >= 1; }).length;
  ok(own === 50, 'كل واحد بيشوف توقّعو فوراً بعد ما يكبس', own + ' من 50');
  await settle(N); const F = await Promise.all(N.map((n, i) => call(n, '/api/pred', { ph: PH(i) }))); while (bg.size) await Promise.all([...bg]);
  const F2 = await Promise.all(N.map((n, i) => call(n, '/api/pred', { ph: PH(i) }))), sum = F2.map((f) => { const c = f.j.matches[0].counts; return c.a + c.b + c.d; });
  ok(sum.every((x) => x === 50), 'العدد بعد كم دقيقة = 50 بكل المواقع', sum.join(','));
  const r = await call(N[0], '/api/pred/admin', { m: 'POST', admin: 1, b: { action: 'result', id: 'm1', res: 'a', ra: 2, rb: 1 } }); while (bg.size) await Promise.all([...bg]);
  const B = W.raw.get('pred:board', 'json'), t = Object.entries(B).filter(([, x]) => x.t === 1).length, win = Object.entries(B).filter(([, x]) => x.w === 1).length, pts = Object.values(B).reduce((a, x) => a + x.p, 0);
  ok(r.s === 200 && t === 50 && win === 16 && pts === 16 * 200, 'النقاط: الـ 50 محسوبين والـ 16 يلي صابو أخدو نقاطهن', `${t} محسوب، ${win} ربحو، ${pts} نقطة`);
};
S.many = async () => {
  const W = world({ sameLag: 3000 }); seed(W, { matches: Array.from({ length: 10 }, (_, i) => M('m' + i)) }); const N = await nodes(W);
  const R = await Promise.all(Array.from({ length: 10 }, (_, i) => call(N[0], '/api/pred/pick', { m: 'POST', ph: PH(7), b: { id: 'm' + i, sa: 2, sb: i % 3 } })));
  ok(R.every((r) => r.s === 200), 'زبون واحد كبس على 10 مباريات سوا: الكل رجّع «انحفظ»', String(R.filter((r) => r.s !== 200).length) + ' فشلو');
  const a = (await call(N[3], '/api/pred', { ph: PH(7) })).j.matches.filter((x) => x.mine).length; await settle(N, 90e3); const b = (await call(N[1], '/api/pred', { ph: PH(7) })).j.matches.filter((x) => x.mine && x.counts.a + x.counts.b + x.counts.d === 1).length;
  ok(b === 10, 'الـ 10 محفوظين بصفحتو', `فوراً ${a}، بعد شوي ${b}`);
  await Promise.all([0, 1, 2, 3].map((k) => Promise.all(Array.from({ length: 50 }, (_, i) => call(N[(i + k) % 6], '/api/pred/pick', { m: 'POST', ph: PH(10 + i), b: { id: 'm' + k, sa: 1, sb: 0 } }))))); await settle(N);
  const X = (await call(N[2], '/api/pred', { ph: PH(8) })).j.matches; while (bg.size) await Promise.all([...bg]); const Y = (await call(N[2], '/api/pred', { ph: PH(8) })).j.matches.slice(0, 4).map((x) => x.counts.a + x.counts.b + x.counts.d);
  ok(Y.every((x) => x === 51), '200 تصويت بنفس اللحظة على 4 مباريات (+ القديم)', Y.join(','));
};
S.change = async () => {
  const old = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [PH(i), { k: i % 2 ? 'a' : 'b', sa: i % 2 ? 1 : 0, sb: i % 2 ? 0 : 1, n: 'قديم ' + i, at: Date.now() - 864e5 }]));
  const W = world(); seed(W, { matches: [M('m1')], picks: { m1: old }, cnt: { m1: { a: 10, b: 10, d: 0 } }, u: { [PH(1)]: { k: { m1: { k: 'a', sa: 1, sb: 0 } } } } }); const N = await nodes(W);
  const g0 = (await call(N[0], '/api/pred', { ph: PH(1) })).j.matches[0]; ok(g0.counts.a === 10 && g0.counts.b === 10 && g0.mine && g0.mine.k === 'a', 'القديم بيبيّن متل ما هو', JSON.stringify(g0.counts) + JSON.stringify(g0.mine));
  await Promise.all(Array.from({ length: 30 }, (_, i) => call(N[i % 6], '/api/pred/pick', { m: 'POST', ph: PH(100 + i), b: { id: 'm1', sa: 2, sb: 0 } })));
  await call(N[0], '/api/pred/pick', { m: 'POST', ph: PH(1), b: { id: 'm1', sa: 1, sb: 1 } }); await nap(1500); const g1 = (await call(N[0], '/api/pred', { ph: PH(1) })).j.matches[0]; ok(g1.mine.k === 'd' && g1.counts.d === 1, 'غيّر توقّعو القديم: بيبيّن الجديد فوراً', JSON.stringify(g1.counts));
  await nap(1500); await call(N[0], '/api/pred/pick', { m: 'POST', ph: PH(1), b: { id: 'm1', sa: 0, sb: 1 } }); await settle(N); await call(N[1], '/api/pred', { ph: PH(2) }); while (bg.size) await Promise.all([...bg]);
  const g2 = (await call(N[1], '/api/pred', { ph: PH(2) })).j.matches[0].counts; ok(g2.a === 39 && g2.b === 11 && g2.d === 0, 'القديم (20) + الجديد (30) = 50، والتغيير ما انحسب مرتين', JSON.stringify(g2));
  await call(N[0], '/api/pred/admin', { m: 'POST', admin: 1, b: { action: 'result', id: 'm1', res: 'b', ra: 0, rb: 1 } }); const B = W.raw.get('pred:board', 'json'); ok(Object.values(B).filter((x) => x.t === 1).length === 50 && B[PH(1)].w === 1 && Object.values(B).filter((x) => x.w === 1).length === 11, 'النقاط على آخر توقّع لكل زبون');
  await nap(1500); await call(N[0], '/api/pred/admin', { m: 'POST', admin: 1, b: { action: 'result', id: 'm1', res: 'a', ra: 2, rb: 0 } }); const B2 = W.raw.get('pred:board', 'json'); ok(Object.values(B2).every((x) => x.t === 1) && Object.values(B2).filter((x) => x.w === 1).length === 39 && B2[PH(1)].p === 0, 'صاحب المتجر صحّح النتيجة: النقاط انعادت صح');
};
const rvOld = (n) => Array.from({ length: n }, (_, i) => ({ id: 'old' + String(i).padStart(9, '0'), pid: 'p' + (i % 3), pname: 'منتج', name: 'قديم ' + i, rating: 5, text: 'تعليق قديم ' + i, at: new Date(Date.now() - (n - i) * 3600e3).toISOString(), ok: i % 4 !== 3, ...(i === 0 ? { ph: PH(200), uid: 'u', likes: ['x1', 'x2'], rp: [{ id: 'r1', uid: 'x1', n: 'رد', av: '', text: 'رد قديم', at: '2026-12-01T00:00:00Z' }], paid: true, payDay: '2026-12-01', earn: true } : {}) }));
S.reviews = async () => {
  const W = world({ sameLag: 2000 }); seed(W, { reviews: rvOld(24) }); const N = await nodes(W);
  const R = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % 6], '/api/reviews', { m: 'POST', ph: PH(i), b: { pid: 'p' + (i % 4), name: 'زبون ' + i, rating: 1 + (i % 5), text: 'تعليق ' + i } })));
  ok(R.every((r) => r.s === 201), '50 تقييم بنفس اللحظة: الكل رجّع «انحفظ»', R.filter((r) => r.s !== 201).length + ' فشلو ' + JSON.stringify((R.find((r) => r.s !== 201) || {}).j || ''));
  await settle(N); const L = W.raw.get('reviews', 'json'), nw = L.filter((r) => /^تعليق \d+$/.test(r.text)).length, od = L.filter((r) => /قديم/.test(r.text)).length;
  ok(nw === 50, 'الـ 50 موجودين بالقائمة', nw + ' من 50'); ok(od === 24, 'القديم كلو موجود', od + ' من 24');
  const A = (await call(N[1], '/api/reviews', { admin: 1 })).j; ok(A.length === 74 && A.filter((r) => r.acc).length >= 50, 'لوحة التحكم بتشوف الكل مع الحسابات', A.length + ''); ok(L.every((r, i) => !i || L[i - 1].at <= r.at), 'مرتّبين حسب الوقت');
  const pr = (await call(N[2], '/api/products', { ph: PH(1) })).j; const p1 = Array.isArray(pr) && pr.find((x) => x.id === 'p1'), want = L.filter((r) => r.ok && r.pid === 'p1'); ok(p1 && p1.rc === want.length, 'نجوم المنتج محسوبة عالكل', p1 ? `${p1.rc} من ${want.length}` : 'ما في');
};
S.social = async () => {
  const W = world({ sameLag: 1500 }); seed(W, { reviews: rvOld(8), board: { [PH(200)]: { n: 'قديم', p: 500, w: 3, t: 5, rv: 150, c: 1, lk: 2, m: { '2026-12': 650 } } } }); const N = await nodes(W), rid = 'old000000000';
  let R = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % 6], '/api/social/like', { m: 'POST', ph: PH(i), b: { rid } }))); ok(R.every((r) => r.s === 200 && r.j.on), '50 إعجاب بنفس اللحظة: الكل رجّع «تمام»', R.filter((r) => r.s !== 200).length + ' فشلو'); await settle(N);
  let r = W.raw.get('reviews', 'json').find((x) => x.id === rid); ok(r.likes.length === 52, '50 إعجاب + 2 قديمين = 52', r.likes.length + '');
  const u = (await call(N[0], '/api/social/me', { ph: PH(200) })).j; ok(u.lk === 52 && u.rv === 150 && u.p === 500, 'نقاط صاحب التعليق والإعجابات يلي وصلتو', JSON.stringify({ lk: u.lk, rv: u.rv, p: u.p }));
  R = await Promise.all(Array.from({ length: 20 }, (_, i) => call(N[i % 6], '/api/social/like', { m: 'POST', ph: PH(i), b: { rid } }))); ok(R.every((x) => x.j.on === false), '20 شالو إعجابهن سوا'); await settle(N); r = W.raw.get('reviews', 'json').find((x) => x.id === rid); ok(r.likes.length === 32, 'ضل 32', r.likes.length + '');
  R = await Promise.all(Array.from({ length: 20 }, (_, i) => call(N[i % 6], '/api/social/reply', { m: 'POST', ph: PH(i), b: { rid, text: 'رد ' + i } }))); await settle(N); r = W.raw.get('reviews', 'json').find((x) => x.id === rid); ok(r.rp.length === 21, '20 رد بنفس اللحظة + رد قديم = 21', r.rp.length + '');
  R = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % 6], '/api/social/comment', { m: 'POST', ph: PH(i), b: { pid: 'p5', text: 'حلو كتير ' + i, rating: 5 } }))); ok(R.every((x) => x.s === 201 && x.j.pts === 150), '50 تعليق من 50 حساب بنفس اللحظة', R.filter((x) => x.s !== 201).length + ' فشلو');
  await settle(N); const L = W.raw.get('reviews', 'json').filter((x) => x.pid === 'p5'); ok(L.length === 50, 'الـ 50 موجودين', L.length + ''); const rk = (await call(N[4], '/api/social/rank?scope=month', { ph: PH(3) })).j; ok(rk.of === 51 && rk.me && rk.me.pts === 150, 'كل واحد أخد 150 نقطة بالترتيب', JSON.stringify({ of: rk.of, me: rk.me && rk.me.pts }));
  R = await Promise.all([0, 1, 2].map((k) => call(N[k], '/api/social/comment', { m: 'POST', ph: PH(60), ip: '7.7.7.' + k, b: { pid: 'p6', text: 'كبسة مكررة', rating: 5 } }))); await settle(N); ok(W.raw.get('reviews', 'json').filter((x) => x.pid === 'p6').length === 1, 'كبس «إرسال» 3 مرات: تعليق واحد', W.raw.get('reviews', 'json').filter((x) => x.pid === 'p6').length + '');
  const m60 = (await call(N[0], '/api/social/me', { ph: PH(60) })).j; ok(m60.rv === 150, 'و150 نقطة مرة وحدة', m60.rv + '');
};
S.owner = async () => {
  const W = world({ sameLag: 1500 }); seed(W, { reviews: rvOld(16), board: { [PH(200)]: { n: 'قديم', p: 500, w: 3, t: 5, rv: 150, c: 1, lk: 2, m: { '2026-12': 650 } } } }); W.raw.set('settings', { design: { reviewsAuto: false } }); const N = await nodes(W);
  await Promise.all(Array.from({ length: 10 }, (_, i) => call(N[i % 6], '/api/social/comment', { m: 'POST', ph: PH(i), b: { pid: 'p7', text: 'ناطر ' + i, rating: 4 } }))); const A = (await call(N[0], '/api/reviews', { admin: 1 })).j.filter((r) => r.pid === 'p7'); await nap(65e3);
  const A2 = (await call(N[0], '/api/reviews', { admin: 1 })).j.filter((r) => r.pid === 'p7'); ok(A2.length === 10 && A2.every((r) => !r.ok), '10 تعليقات ناطرين موافقة', `فوراً ${A.length}، بعد دقيقة ${A2.length}`);
  await Promise.all([...A2.map((r) => call(N[0], '/api/reviews/' + r.id, { m: 'PATCH', admin: 1, b: { ok: true } })), ...Array.from({ length: 20 }, (_, i) => call(N[i % 6], '/api/reviews', { m: 'POST', ph: PH(30 + i), b: { pid: 'p8', name: 'زبون', rating: 5, text: 'جديد ' + i } })), call(N[0], '/api/reviews/old000000000', { m: 'DELETE', admin: 1 }), ...Array.from({ length: 10 }, (_, i) => call(N[(i + 1) % 6], '/api/social/like', { m: 'POST', ph: PH(60 + i), b: { rid: 'old000000004' } }))]);
  const now1 = (await call(N[0], '/api/reviews', { admin: 1 })).j; ok(now1.filter((r) => r.pid === 'p7' && r.ok).length === 10 && !now1.some((r) => r.id === 'old000000000'), 'صاحب المتجر نشر 10 وحذف واحد: بيبيّنو فوراً بلوحتو', now1.filter((r) => r.pid === 'p7' && r.ok).length + '');
  await settle(N); const L = W.raw.get('reviews', 'json'); ok(L.filter((r) => r.pid === 'p7' && r.ok).length === 10 && L.filter((r) => r.pid === 'p8').length === 20 && !L.some((r) => r.id === 'old000000000') && L.find((r) => r.id === 'old000000004').likes.length === 10, 'كلن سوا وما ضاع شي', `منشور ${L.filter((r) => r.pid === 'p7' && r.ok).length}، جديد ${L.filter((r) => r.pid === 'p8').length}، إعجاب ${(L.find((r) => r.id === 'old000000004').likes || []).length}`);
  const v = (await call(N[1], '/api/social/me', { ph: PH(3) })).j, d = (await call(N[1], '/api/social/me', { ph: PH(200) })).j; ok(v.rv === 150 && d.rv === 0 && d.p === 500, 'النقاط: 150 للي انقبل، ورجعت من يلي انحذف', `${v.rv} / ${d.rv}`);
  await call(N[0], '/api/reviews/' + A2[0].id, { m: 'PATCH', admin: 1, b: { ok: false } }); await nap(1500); await call(N[0], '/api/reviews/' + A2[0].id, { m: 'PATCH', admin: 1, b: { ok: true } }); await settle(N); const ph0 = PH(+A2[0].text.split(' ')[1]); ok((await call(N[2], '/api/social/me', { ph: ph0 })).j.rv === 150, 'إخفاء ونشر من جديد: النقاط مرة وحدة'); 
  await call(N[0], '/api/reviews/' + A2[0].id, { m: 'DELETE', admin: 1 }); await settle(N, 300e3); ok((await call(N[2], '/api/social/me', { ph: ph0 })).j.rv === 0 && !W.raw.get('reviews', 'json').some((r) => r.id === A2[0].id), 'حذف: النقاط رجعت والتعليق ما رجع');
  const again = await call(N[3], '/api/social/comment', { m: 'POST', ph: ph0, b: { pid: 'p7', text: 'من جديد', rating: 5 } }); await settle(N); ok(again.s === 201 && W.raw.get('reviews', 'json').some((r) => r.text === 'من جديد'), 'بعد الحذف بيقدر يعلّق من جديد');
};
S.redeem = async () => {
  const W = world(); seed(W, { matches: [M('m1')], board: { [PH(1)]: { n: 'أ', p: 6000, w: 9, t: 9, s: 0, m: {} }, [PH(2)]: { n: 'ب', p: 9000, w: 9, t: 9, s: 3000, cp: [], m: {} } }, picks: { m1: { [PH(1)]: { k: 'a', sa: 1, sb: 0, n: 'أ', at: 1 }, [PH(2)]: { k: 'a', sa: 1, sb: 0, n: 'ب', at: 1 } } } }); const N = await nodes(W);
  const R = await Promise.all([0, 1, 2].map((i) => call(N[i], '/api/pred/redeem', { m: 'POST', ph: PH(1), ip: '6.6.6.' + i, b: { pts: 3000 } }))); const codes = [...new Set(R.filter((r) => r.s === 200).map((r) => r.j.code))]; ok(codes.length === 1, 'كبس «بدّل» من 3 أجهزة بنفس اللحظة: كود واحد', codes.join(','));
  await Promise.all([call(N[1], '/api/pred/redeem', { m: 'POST', ph: PH(2), ip: '5.5.5.5', b: { pts: 3000 } }), call(N[0], '/api/pred/admin', { m: 'POST', admin: 1, b: { action: 'result', id: 'm1', res: 'a', ra: 1, rb: 0 } })]); await nap(70e3);
  const g = (await call(N[2], '/api/pred', { ph: PH(2) })).j.me, g1 = (await call(N[2], '/api/pred', { ph: PH(1) })).j.me; ok(g.p === 9200 && g.s === 6000 && g.cp.length === 1, 'بدّل نقاط بنفس لحظة توزيع النتيجة: التنين محفوظين', JSON.stringify({ p: g.p, s: g.s })); ok(g1.p === 6200 && g1.s === 3000, 'والأول كمان', JSON.stringify({ p: g1.p, s: g1.s }));
  const c = await call(N[0], '/api/coupon', { m: 'POST', ph: PH(1), b: { code: codes[0], items: [{ id: 'p1', qty: 1 }] } }); console.log('   كود الخصم بالسلة:', c.s, JSON.stringify(c.j).slice(0, 160));
};
S.fail = async () => { // التخزين عم يفشل 1 من كل 4 كتابات: كل يلي انقلو «انحفظ» لازم يكون محفوظ
  const W = world({ sameLag: 1000, fail: 0.25 }); seed(W, { matches: [M('m1'), M('m2')], reviews: rvOld(24) }); const N = await nodes(W);
  const V = await Promise.all(Array.from({ length: 100 }, (_, i) => call(N[i % 6], '/api/pred/pick', { m: 'POST', ph: PH(i), b: { id: 'm' + (1 + i % 2), sa: 1, sb: 0 } }))), okV = V.filter((r) => r.s === 200).length;
  const C = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % 6], '/api/reviews', { m: 'POST', ph: PH(i), b: { pid: 'p1', name: 'زبون ' + i, rating: 5, text: 'تعليق ' + i } }))), okC = C.filter((r) => r.s === 201).length;
  const K1 = await Promise.all(Array.from({ length: 50 }, (_, i) => call(N[i % 6], '/api/social/like', { m: 'POST', ph: PH(i), b: { rid: 'old000000004' } }))), okL = K1.filter((r) => r.s === 200).length;
  await settle(N, 400e3); const L = W.raw.get('reviews', 'json'), sv = W.raw.keys('pred:pick:').length, sc = L.filter((r) => /^تعليق \d+$/.test(r.text)).length, sl = (L.find((r) => r.id === 'old000000004').likes || []).length;
  ok(sv >= okV && okV >= 97, 'التصويت: كل يلي انقلو «انحفظ» محفوظ', `${okV} قلنالهن انحفظ، ${sv} محفوظ`); ok(sc >= okC && okC >= 48, 'التقييمات كمان', `${okC} / ${sc}`); ok(sl >= okL && okL >= 48, 'والإعجابات', `${okL} / ${sl}`); ok(L.filter((r) => /قديم/.test(r.text)).length === 24, 'والقديم ما نقص');
};
for (const [n, f] of Object.entries(S)) { if (only.length && !only.includes(n)) continue; console.log(`— ${n}`); try { await f(); } catch (e) { bad++; console.log('❌ ' + n + ' انهار: ' + (e && e.stack || e)); } }
console.log(bad ? `❌ ${bad} غلط، ${good} صح` : `✅ ${good} فحص`); fs.rmSync(DIR, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
