// KO SPORT — محرّك قراية الباركود. (1) الباركود الخطّي بأي زاوية وأي بُعد: locate ← سطور مستقيمة ← قراية ← تأكيد بطريقتين مستقلّتين،
// (2) الـ QR بنص القياس (جزئين من الألف من الثانية)، (3) باقي أنواع العالم بمحرّك ZXing-C++ على الصورة كلها (العامل التاني).
// النتيجة {t: النص، f: النوع، sure}. sure = 0 يعني لازم تنقرا مرتين متل بعض قبل ما تنقبل.
import { gray, half, locate, peaks, row, binar, sharpen, smooth, norm, pack, wiener, conv } from "./core.mjs";
import { readEan, bitsOf, fitEdges } from "./ean.mjs";
const LINE = { formats: ["AllLinear"], tryHarder: true, tryRotate: false, tryInvert: false, tryDownscale: false, maxNumberOfSymbols: 2, minLineCount: 4 };
const FULL = { tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 4 };
const QR = { formats: ["QRCode"], tryHarder: true, tryRotate: true, tryInvert: false, tryDownscale: true, maxNumberOfSymbols: 3 };
const WEAK = /^(ITF|Codabar|Code39|Code32|PZN|Telepen|DXFilm|Other)/i; // بلا رقم تحقق قوي
const SHOP = /EAN|UPC|ISBN/i;
const okay = (q) => q && q.isValid !== false && q.text && (!WEAK.test(q.format) || q.text.replace(/[*\s]/g, "").length >= (/^ITF/i.test(q.format) ? 6 : 4));
const AT = [-0.35, -0.2, -0.05, 0.1, 0.25], CURVE = [[[0, 0], [-0.05, 0], [0.05, 0]], [[0, 0], [0, -0.25], [0, -0.45]], [[0, 0], [-0.12, 0], [0.12, 0]]], CURVES = [[0, 0], [-0.06, 0], [0.06, 0], [0, -0.22], [-0.13, 0], [0.13, 0], [0, -0.45]];
const good = (b) => b && b.votes >= 2 && ((b.cost <= 0.03 && b.gap >= 0.08) || (b.cost <= 0.045 && b.gap >= 0.2));
const same = (t) => String(t).replace(/\D/g, "").replace(/^0(\d{12})$/, "$1");
const mid = (q, W, H) => { const p = q.position; return Math.hypot((p.topLeft.x + p.bottomRight.x) / 2 - W / 2, (p.topLeft.y + p.bottomRight.y) / 2 - H / 2); };

// منطقة وحدة: قراية السطور، والتأكيد
async function one(read, raw, b, up) {
  const q = (await read(pack(b, 3), LINE)).find(okay); if (!q) return null;
  // منتجات المحلات: منتأكّد بطريقتين مستقلّتين (مكان الحواف، ومقارنة الشكل). يلي ما بيتأكّد ما منقبلو أبداً: قراية غلط بالكاشير أسوأ من ولا قراية
  if (!SHOP.test(q.format)) return { t: q.text, f: q.format, sure: WEAK.test(q.format) ? 0 : 1 };
  const f = /8/.test(q.format) ? "ean8" : /UPCE/i.test(q.format) ? "upce" : "ean13", bits = bitsOf(q.text.replace(/\D/g, ""), f), e = bits && fitEdges(b, bits);
  if (e && e.ok >= 2) return { t: q.text, f: q.format, sure: 1 };
  const c = readEan([raw[2], raw[1], raw[3]].filter(Boolean), up, [f], CURVES); return good(c) && (same(c.t) === same(q.text) || c.gap > 0.25) ? { t: c.t, f: c.f, sure: 1 } : null;
}

// (v894) باركود مقصوص على شكل رسمة (لصاقة التنين): في شريط واحد بس كل خطوطو كاملة، والباقي رسمة. سطور متقاربة فوق وتحت، ويلي بيضلو متل بعض ورا بعض (وفيهن خطوط باركود كاملة) هنن الشريط
async function strip(read, g, W, H, r, R) { // R = للصعب: سطور الشريط بتنضاف لإلو إذا ما انقرت دغري
  const len = r.lu * 1.7 + 16, up = Math.min(4, Math.max(1, Math.ceil(1000 / len))), N = 41, h0 = Math.round((len / 2 - 0.42 * r.lu) * up), h1 = Math.round((len / 2 + 0.42 * r.lu) * up), st = Math.max(1.3 * r.lv, 0.75 * r.lu) / (N - 1), avg = Math.max(2, Math.min(6, Math.round(st * 0.8))), raw = [], B = [], S = [], NE = []; let q = [];
  const like = (a, b) => { let n = 0; for (let i = h0; i < h1; i++) if (a[i] === b[i]) n++; return n / (h1 - h0); }, end = () => { if (q.length > 2) S.push(q); q = []; };
  for (let k = 0; k < N; k++) { const L = row(g, W, H, r.cx, r.cy, r.th, len, up, (k - (N - 1) / 2) * st, avg, 1), b = binar(L, 0.12, 0); let n = 0; if (b) for (let i = 1; i < b.length; i++) if (b[i] !== b[i - 1]) n++; raw.push(L); B.push(b); NE.push(n); if (n < 32 || n > 100) { end(); continue; } if (q.length && like(B[k - 1], b) < 0.8) end(); q.push(k); }
  end(); S.sort((a, b) => b.length - a.length);
  // (v899) كلمة KO: الحروف فوق الشريط بتشبهو، فأول شي السطور يلي فيها كل الخطوط: 22 خط (8 خانات) أو 30 (13 خانة)، يعني 44 أو 60 حافة. ومناخد من بيناتهن سطور أنعم
  const C = []; for (let k = 0, a = 0, w = 0; k <= N; k++) { const n = NE[k], v = n >= 43 && n <= 47 ? 8 : n >= 59 && n <= 63 ? 13 : 0; if (v !== w) { if (w) C.push([a, k - 1]); a = k; w = v; } } C.sort((x, y) => y[1] - y[0] - x[1] + x[0]);
  for (const [a, z] of C.slice(0, 2)) { const T = [a - 0.35, a + (z - a) * 0.25, (a + z) / 2, z - (z - a) * 0.25, z + 0.35].map((k) => row(g, W, H, r.cx, r.cy, r.th, len, up, (k - (N - 1) / 2) * st, avg, 1)), b = T.map((x) => binar(x, 0.12, 0)).filter(Boolean); if (b.length > 1) { const o = await one(read, T, b, up); if (o && o.sure) return o; } }
  for (const L of S.slice(0, 3)) { const P = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => L[Math.round(f * (L.length - 1))]), U = [...new Set(P)];
    for (const q of [len, r.lu * 2.6 + 16]) { // ما انقرا؟ يمكن المنطقة ناقصة من طرف: نفس السطور أطول
      const lg = q !== len, u = lg ? Math.min(4, Math.max(1, Math.ceil(1000 / q))) : up, T = lg ? U.map((k) => row(g, W, H, r.cx, r.cy, r.th, q, u, (k - (N - 1) / 2) * st, avg, 1)) : P.map((k) => raw[k]), b = lg ? T.map((x) => binar(x, 0.12, 0)).filter(Boolean) : U.map((k) => B[k]);
      if (b.length < 2) continue; const o = await one(read, T, b, u); if (o && o.sure) return o; if (!lg) R.push({ raw: T, up, r: { ...r, lu: len / 1.15 - 14 }, runs: 58 }); } }
  return null;
}

export async function lines(read, g0, W0, H0, tick = 0, deep = false, info = {}) {
  // عالموبايل البطيء: الإطار ما بياخد أكتر من ربع ثانية (المناطق مرتّبة من النص، فالمهم بينقرا أول)
  const t0 = performance.now(), past = (ms) => !deep && performance.now() - t0 > ms;
  const LV = [[g0, W0, H0, 1]]; while (LV.length < 3 && LV[LV.length - 1][1] > 260 && LV[LV.length - 1][2] > 160) { const [g, W, H, z] = LV[LV.length - 1]; LV.push([half(g, W, H), W >> 1, H >> 1, z * 2]); }
  // كل المناطق بكل القياسات، والأقرب لنص الصورة أول (إذا في باركودين عالعلبة بيربح يلي بالنص)
  const Z = []; LV.forEach(([g, W, H, z], k) => { for (const r of locate(g, W, H)) Z.push({ g, W, H, z, r, o: Math.round((Math.hypot(r.cx * z - W0 / 2, r.cy * z - H0 / 2) / Math.min(W0, H0)) * 7) * 3 + [1, 0, 2][k] }); }); Z.sort((a, b) => a.o - b.o);
  const R = []; let late = null; info.k = 0;
  for (const { g, W, H, z, r: r0 } of Z) { if (past(130)) break; let r = r0, D = null;
    for (let t = 0; t < 3; t++) { // t > 0: رسمة، نفس المنطقة بزاوية الخطوط بالزبط (إطار إي وإطار لأ، لحتى ما يبطّئ باقي الباركودات)
      if (t) { if (tick % 2 && !deep) break; D = D || peaks(g, W, H, r0).filter((d) => Math.abs(d) >= 0.03); if (t > D.length || past(110)) break; r = { ...r0, th: r0.th + D[t - 1] }; }
      const len = r.lu * 1.15 + 16, up = Math.min(4, Math.max(1, Math.ceil(1000 / len))), avg = Math.max(3, Math.min(10, Math.round(r.lv / 8))), raw = AT.map((k) => row(g, W, H, r.cx, r.cy, r.th, len, up, k * r.lv, avg, 1)), b = raw.map((L) => binar(L, 0.12, 0)).filter(Boolean);
      let runs = 0, few = 1e9; for (const L of b) { let n = 0; for (let i = 1; i < L.length; i++) if (L[i] !== L[i - 1]) n++; runs = Math.max(runs, n); few = Math.min(few, n); } const ok = b.length > 1 && runs >= 16; if (!ok && !t) continue;
      if (runs >= 24 && !t) { info.k++; info.m = Math.max(info.m || 0, (r.lu * z) / Math.max(W0, H0)); }
      if (ok) { const o = await one(read, raw, b, up); if (o && o.sure) return o; late = late || o; R.push({ raw, up, r, runs }); }
      // رسمة (سطورو مو متل بعض، أو زاويتو مجرورة)، مو باركود عادي مغبّش: ما منضيّع وقت
      if ((t || (runs > 28 && (runs - few > 5 || b.length < 5))) && !past(110)) { const o2 = await strip(read, g, W, H, r, R); if (o2) return o2; }
    }
  }
  if (late) return late;
  // الصعب (مغبّش، بعيد، مهزوز): مقارنة شكل الخطوط للـ EAN/UPC، وشحذ لباقي الأنواع
  R.sort((a, b) => Math.abs(a.runs - 58) - Math.abs(b.runs - 58)); const top = R.slice(0, deep ? 8 : 3);
  // خطوط بيضا على أسود (نادر، بس موجود)
  if (deep || tick % 3 === 1) for (const { raw, up } of top) { if (past(160)) break; const I = raw.map((L) => L.map((v) => 255 - v)), b = I.map((L) => binar(L, 0.12, 0)).filter(Boolean), o = b.length > 1 && (await one(read, I, b, up)); if (o) return o; }
  for (const { raw, up } of top) { if (past(200)) break; const b = readEan(raw, up, undefined, deep ? CURVES : CURVE[tick % 3]); if (good(b)) return { t: b.t, f: b.f, sure: b.cost <= 0.025 && b.gap >= 0.12 ? 1 : 0 }; }
  const V = [(L, u) => norm(sharpen(L, Math.round(u * 3), 1.5)), (L, u, m) => norm(conv(L, wiener(Math.max(1.2, 0.7 * m * u), 0.003))), (L, u) => binar(smooth(L, Math.round(u * 0.4)), 0.08, 1)];
  for (const v of deep ? V : [V[tick % 3]]) for (const { raw, up, r } of top) { if (past(230)) return null; const b = raw.map((L) => v(L, up, Math.max(1, (r.lu - 24) / 95))).filter(Boolean); if (b.length < 2) continue; const q = (await read(pack(b, 3), LINE)).find((x) => okay(x) && !SHOP.test(x.format)); if (q) return { t: q.text, f: q.format, sure: 0 }; }
  return null;
}
const rgba = (g, W, H) => { const u = new Uint32Array(W * H); for (let i = 0; i < u.length; i++) u[i] = 0xff000000 | (g[i] << 16) | (g[i] << 8) | g[i]; return { width: W, height: H, data: new Uint8ClampedArray(u.buffer), colorSpace: "srgb" }; };
// EAN/UPC من محرّك الصورة الكاملة ممكن يطلعو غلط (حتى من سطور كتيرة إذا الصورة مغبّشة)، فما منقبلهن إلا إذا تأكّدو بطريقتنا من مكانهن بالصورة
function sureShop(g, W, H, q) {
  const p = q.position, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lu = (d(p.topLeft, p.topRight) + d(p.bottomLeft, p.bottomRight)) / 2, lv = Math.max(10, (d(p.topLeft, p.bottomLeft) + d(p.topRight, p.bottomRight)) / 2); if (lu < 40) return false;
  const cx = (p.topLeft.x + p.topRight.x + p.bottomLeft.x + p.bottomRight.x) / 4, cy = (p.topLeft.y + p.topRight.y + p.bottomLeft.y + p.bottomRight.y) / 4, th = Math.atan2(p.topRight.y + p.bottomRight.y - p.topLeft.y - p.bottomLeft.y, p.topRight.x + p.bottomRight.x - p.topLeft.x - p.bottomLeft.x);
  const f = /8/.test(q.format) ? "ean8" : /UPCE/i.test(q.format) ? "upce" : "ean13", bits = bitsOf(q.text.replace(/\D/g, ""), f); if (!bits) return false;
  for (const k of [1.12, 1.25]) {
    const len = lu * k + 16, up = Math.min(4, Math.max(1, Math.ceil(1000 / len))), avg = Math.max(2, Math.min(8, Math.round(lv / 8))), raw = [-0.3, 0, 0.3].map((t) => row(g, W, H, cx, cy, th, len, up, t * lv, avg, 1)), b = raw.map((L) => binar(L, 0.12, 0)).filter(Boolean);
    const e = b.length > 1 && fitEdges(b, bits); if (e && e.ok >= 2) return true;
    const c = readEan(raw, up, [f], CURVES); if (good(c) && same(c.t) === same(q.text)) return true;
  }
  return false;
}
const pick = (L, W, H, g) => { for (const q of L.filter(okay).sort((a, b) => mid(a, W, H) - mid(b, W, H))) { if (SHOP.test(q.format)) { if (g && sureShop(g, W, H, q)) return { t: q.text, f: q.format, sure: 1 }; continue; } return { t: q.text, f: q.format, sure: WEAK.test(q.format) ? 0 : 1 }; } return null; };
const full = async (read, im, lin) => { const L = await read(im, lin ? { ...FULL, formats: ["AllLinear"] } : FULL); return pick(L, im.width, im.height, L.some((q) => SHOP.test(q.format)) ? gray(im) : null); };
function enlarge(g, W, H, s) { const w = Math.round(W * s), h = Math.round(H * s), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const fy = Math.min(H - 1.001, Math.max(0, (y + 0.5) / s - 0.5)), y0 = fy | 0, b = fy - y0; for (let x = 0; x < w; x++) { const fx = Math.min(W - 1.001, Math.max(0, (x + 0.5) / s - 0.5)), x0 = fx | 0, a = fx - x0, p = y0 * W + x0; o[y * w + x] = (g[p] * (1 - a) + g[p + 1] * a) * (1 - b) + (g[p + W] * (1 - a) + g[p + W + 1] * a) * b; } } return [o, w, h]; }

// mode: fast = إطار كاميرا بالعامل السريع | full = كل الأنواع بالعامل التاني | deep = صورة وحدة، خود وقتك. lin = خطّي بس (الكاشير)
export async function scan(read, im, mode, lin, tick = 0, info = {}) {
  let W = im.width, H = im.height; if (mode === "full") return full(read, im, lin);
  let g = gray(im); if (!(tick % 8)) { let s = 0; for (let i = 0; i < g.length; i += 997) s += g[i]; info.lum = Math.round(s / Math.ceil(g.length / 997)); }
  if (mode === "deep") { const a = await full(read, im, lin); if (a && a.sure) return a; if (Math.max(W, H) < 500) [g, W, H] = enlarge(g, W, H, 2); return (await lines(read, g, W, H, 0, true, info)) || a; }
  if (!lin && Math.min(W, H) > 120) { const h = half(g, W, H), r = pick(await read(rgba(h, W >> 1, H >> 1), QR), W >> 1, H >> 1); if (r) return r; }
  const r = await lines(read, g, W, H, tick, false, info); if (r || lin || !(tick & 1)) return r;
  return pick(await read(im, { ...QR, tryDownscale: false }), W, H);
}
