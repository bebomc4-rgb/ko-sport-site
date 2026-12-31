// KO SPORT (v828، 24/12/2026) — تجهيز صورة الكاميرا لقراية الباركود الخطّي: منلاقي وين الخطوط المتوازية وشو زاويتها، منقصّها سطر مستقيم ومعدّل (بيشيل التشويش)،
// ومنحدّد حواف الخطوط بدقة أقل من بكسل حتى لو الصورة مغبّشة أو بعيدة.
export function gray(im) { const d = im.data, n = im.width * im.height, y = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) y[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; return y; }

// مناطق فيها خطوط متوازية: [{cx, cy, th (اتجاه القراية بالراديان), lu (الطول باتجاه القراية), lv (طول الخطوط)}]
// الباركود بيتميّز بشغلتين: كل التدرّجات بنفس الاتجاه، وإشارتها بتنقلب كتير (أسود/أبيض/أسود)، بعكس الظل أو حافة العلبة
export function locate(g, W, H, max = 4, B = 16) {
  const bw = Math.floor((W - 2) / B), bh = Math.floor((H - 2) / B), N = bw * bh, F = 5; if (bw < 4 || bh < 3) return [];
  const A = new Float32Array(N * F);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    let xx = 0, yy = 0, xy = 0, sx = 0, sy = 0; const x0 = 1 + bx * B, y0 = 1 + by * B;
    for (let y = y0; y < y0 + B; y += 2) { let p = y * W + x0 + ((y >> 1) & 1); for (let x = 0; x < B; x += 2, p += 2) { const gx = g[p + 1] - g[p - 1], gy = g[p + W] - g[p - W]; xx += gx * gx; yy += gy * gy; xy += gx * gy; sx += gx; sy += gy; } }
    const i = (by * bw + bx) * F; A[i] = xx; A[i + 1] = yy; A[i + 2] = xy; A[i + 3] = sx; A[i + 4] = sy;
  }
  const C = new Float32Array(N), S = new Float32Array(N), D = new Float32Array(N), q = new Float64Array(F), n1 = (B * B) / 4;
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    q.fill(0); let c = 0; for (let y = Math.max(0, by - 1); y <= Math.min(bh - 1, by + 1); y++) for (let x = Math.max(0, bx - 1); x <= Math.min(bw - 1, bx + 1); x++) { const w = (x === bx ? 2 : 1) * (y === by ? 2 : 1), i = (y * bw + x) * F; c += w; for (let k = 0; k < F; k++) q[k] += w * A[i + k]; }
    const n = c * n1, t = q[0] + q[1]; if (t < 70 * n) continue; const dx = q[0] - q[1], dy = 2 * q[2], d = Math.hypot(dx, dy), alt = 1 - (q[3] * q[3] + q[4] * q[4]) / (n * t), v = (d / (t + 60 * n)) * Math.max(0, alt) ; if (v < 0.25) continue;
    const i = by * bw + bx; C[i] = (v * dx) / d; S[i] = (v * dy) / d; D[i] = v;
  }
  const used = new Uint8Array(N), out = [];
  for (let k = 0; k < max * 2 && out.length < max; k++) {
    let best = 0, bi = -1; for (let by = 1; by < bh - 1; by++) for (let bx = 1; bx < bw - 1; bx++) { const i = by * bw + bx; if (used[i] || D[i] < 0.45) continue; let c = 0, s = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const j = i + y * bw + x; if (!used[j]) { c += C[j]; s += S[j]; } } const m = Math.hypot(c, s) * (1.1 - 0.25 * Math.hypot(bx / bw - 0.5, by / bh - 0.5)); if (m > best) { best = m; bi = i; } }
    if (bi < 0 || best < 2.5) break;
    const c0 = C[bi] / D[bi], s0 = S[bi] / D[bi], Q = [bi], L = []; used[bi] = 1;
    while (Q.length) { const i = Q.pop(), bx = i % bw, by = (i / bw) | 0; if (D[i] > 0.35 && (C[i] * c0 + S[i] * s0) / D[i] > 0.82) { L.push(i); for (let y = Math.max(0, by - 1); y <= Math.min(bh - 1, by + 1); y++) for (let x = Math.max(0, bx - 1); x <= Math.min(bw - 1, bx + 1); x++) { const j = y * bw + x; if (!used[j]) { used[j] = 1; Q.push(j); } } } }
    if (L.length < 6) continue;
    // تشذيب: منخلّي قلب المنطقة بس، ومنرمي الذيول (خط إطار أو حافة علبة لازقة بالباركود)
    let M = L, th = 0, ux = 1, uy = 0, u0 = 0, u1 = 0, v0 = 0, v1 = 0;
    for (let pass = 0; pass < 3; pass++) {
      let a = 0, b = 0, c = 0; for (const i of M) { a += A[i * F]; b += A[i * F + 1]; c += A[i * F + 2]; } th = 0.5 * Math.atan2(2 * c, a - b); ux = Math.cos(th); uy = Math.sin(th);
      const P = M.map((i) => { const x = ((i % bw) + 0.5) * B, y = (((i / bw) | 0) + 0.5) * B; return [x * ux + y * uy, -x * uy + y * ux, i]; });
      const cut = (k, f) => { let lo = Infinity, hi = -Infinity; for (const p of P) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; } const n = Math.floor((hi - lo) / B) + 1, h = new Float32Array(n + 2); for (const p of P) { const t = (p[k] - lo) / B, z = Math.floor(t); h[z] += 1 - (t - z); h[z + 1] += t - z; } let m = 0, mi = 0; for (let z = 0; z < n; z++) { const w = h[z] + 0.5 * ((h[z - 1] || 0) + h[z + 1]); if (w > m) { m = w; mi = z; } } m = h[mi]; let p0 = mi, p1 = mi; while (p0 > 0 && (h[p0 - 1] >= f * m || (p0 > 1 && h[p0 - 2] >= f * m))) p0--; while (p1 < n && (h[p1 + 1] >= f * m || h[p1 + 2] >= f * m)) p1++; return [lo + (p0 - 0.5) * B, lo + (p1 + 0.5) * B]; };
      [v0, v1] = cut(1, 0.5); const P2 = P.filter((p) => p[1] >= v0 && p[1] <= v1); P.length = 0; P.push(...P2); [u0, u1] = cut(0, 0.4); const M2 = P.filter((p) => p[0] >= u0 && p[0] <= u1).map((p) => p[2]); if (M2.length === M.length || M2.length < 6) break; M = M2;
    }
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; v0 += B / 2; v1 -= B / 2;
    if (u1 - u0 < 4 * B) continue;
    out.push({ cx: uc * ux - vc * uy, cy: uc * uy + vc * ux, th, lu: u1 - u0, lv: Math.max(B, v1 - v0), n: M.length });
  }
  return out;
}

// (v899) زاوية الخطوط بالزبط. برسمة (تنين، لوغو KO) الحدود المايلة بتجرّ المعدّل لعندها كم درجة، فمناخد أقوى زاويتين قراب منو: خطوط الباركود كلها بنفس الزاوية. بترجّع الفروقات بالراديان
export function peaks(g, W, H, r) {
  const h = new Float32Array(65), ux = Math.cos(r.th), uy = Math.sin(r.th), a = r.lu * 0.6, b = Math.max(r.lv * 0.7, r.lu * 0.25), st = Math.max(1, Math.sqrt((4 * a * b) / 9000)), K = 180 / Math.PI;
  for (let v = -b; v <= b; v += st) for (let u = -a; u <= a; u += st) { const x = Math.round(r.cx + u * ux - v * uy), y = Math.round(r.cy + u * uy + v * ux); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
    const p = y * W + x, gx = 2 * (g[p + 1] - g[p - 1]) + g[p + 1 - W] - g[p - 1 - W] + g[p + 1 + W] - g[p - 1 + W], gy = 2 * (g[p + W] - g[p - W]) + g[p + W - 1] - g[p - W - 1] + g[p + W + 1] - g[p - W + 1], m = gx * gx + gy * gy; if (m < 4000) continue; let d = Math.atan2(gy, gx) - r.th; d = (d - Math.PI * Math.round(d / Math.PI)) * K; if (d > -30 && d < 30) h[Math.round(d) + 32] += Math.sqrt(m); }
  const w = h.map((_, i) => (i < 2 || i > 62 ? 0 : h[i - 2] + 2 * h[i - 1] + 3 * h[i] + 2 * h[i + 1] + h[i + 2])), O = []; let top = 0;
  for (let k = 0; k < 2; k++) { let bi = 0; for (let i = 2; i < 63; i++) if (w[i] > w[bi] && !O.some((o) => Math.abs(o - i) < 6)) bi = i; if (!bi || w[bi] < 0.35 * top) break; top = top || w[bi]; O.push(bi); }
  return O.map((bi) => { let n = 0, c = 0; for (let i = Math.max(0, bi - 2); i <= Math.min(64, bi + 2); i++) { n += h[i]; c += h[i] * (i - 32); } return n ? c / n / K : 0; });
}

// سطر مستقيم من الصورة باتجاه القراية: معدّل avg سطر جنب بعض، مكبّر up مرة
export function row(g, W, H, cx, cy, th, len, up, off, avg, stp) {
  const n = Math.round(len * up), ux = Math.cos(th) / up, uy = Math.sin(th) / up, vx = -Math.sin(th), vy = Math.cos(th), L = new Float32Array(n);
  for (let k = 0; k < avg; k++) { const o = off + (k - (avg - 1) / 2) * stp; let x = cx + vx * o - (ux * n) / 2, y = cy + vy * o - (uy * n) / 2;
    for (let i = 0; i < n; i++, x += ux, y += uy) { const xi = x < 0 ? 0 : x > W - 2 ? W - 2 : x | 0, yi = y < 0 ? 0 : y > H - 2 ? H - 2 : y | 0, fx = Math.min(1, Math.max(0, x - xi)), fy = Math.min(1, Math.max(0, y - yi)), p = yi * W + xi; L[i] += (g[p] * (1 - fx) + g[p + 1] * fx) * (1 - fy) + (g[p + W] * (1 - fx) + g[p + W + 1] * fx) * fy; } }
  for (let i = 0; i < n; i++) L[i] /= avg; return L;
}
// شحذ: بيرجّع حدّة الخطوط المغبّشة. w نصف عرض النافذة بالبكسل المكبّر
export function sharpen(L, w, k) { const n = L.length, P = new Float64Array(n + 1), T = new Float32Array(n); for (let i = 0; i < n; i++) P[i + 1] = P[i] + L[i]; for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); T[i] = L[i] + k * (L[i] - (P[b] - P[a]) / (b - a)); } return T; }
export function smooth(L, w) { if (w < 1) return L; const n = L.length, P = new Float64Array(n + 1), T = new Float32Array(n); for (let i = 0; i < n; i++) P[i + 1] = P[i] + L[i]; for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); T[i] = (P[b] - P[a]) / (b - a); } return T; }
// أبيض وأسود حسب القمم والقيعان المحلّية: mode 0 = نص المسافة بين القمة والقاع، 1 = مكان أسرع تغيّر
export function binar(L, frac, mode) {
  const n = L.length, out = new Uint8Array(n).fill(255); const s = Float32Array.from(L).sort(), rng = s[(n * 0.95) | 0] - s[(n * 0.05) | 0], dl = Math.max(4, rng * frac); if (rng < 12) return null;
  const E = []; let mn = Infinity, mx = -Infinity, mnp = 0, mxp = 0, look = 0; // 0: ما منعرف، 1: عم ندوّر على قمة، -1: قاع
  for (let i = 0; i < n; i++) { const v = L[i]; if (v > mx) { mx = v; mxp = i; } if (v < mn) { mn = v; mnp = i; } if (look >= 0 && v < mx - dl) { E.push([mxp, mx, 1]); mn = v; mnp = i; look = -1; } else if (look <= 0 && v > mn + dl) { E.push([mnp, mn, 0]); mx = v; mxp = i; look = 1; } }
  if (look > 0) E.push([mxp, mx, 1]); else if (look < 0) E.push([mnp, mn, 0]); // آخر قمة/قاع (الفراغ الأبيض بالنهاية)
  if (E.length < 8) return null;
  let p = 0, col = E[0][2] ? 255 : 0;
  for (let e = 0; e + 1 < E.length; e++) { const [a, va, t] = E[e], [b, vb] = E[e + 1]; let x = a; if (mode) { let g = -1; for (let i = a; i < b; i++) { const d = Math.abs(L[i + 1] - L[i]); if (d > g) { g = d; x = i + 1; } } } else { const m = (va + vb) / 2; if (t) while (x < b && L[x] > m) x++; else while (x < b && L[x] < m) x++; } out.fill(t ? 255 : 0, p, x); p = x; }
  out.fill(E[E.length - 1][2] ? 255 : 0, p, n); return out;
}
export function norm(L) { const n = L.length, s = Float32Array.from(L).sort(), lo = s[(n * 0.02) | 0], hi = s[(n * 0.98) | 0], q = 255 / Math.max(12, hi - lo), o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = Math.max(0, Math.min(255, (L[i] - lo) * q)); return o; }
// صورة من سطور (كل سطر rep مرات)
export function pack(R, rep) { const n = R[0].length, h = R.length * rep, u = new Uint32Array(n * h); let p = 0; for (const r of R) for (let t = 0; t < rep; t++) for (let i = 0; i < n; i++) { const v = r[i]; u[p++] = 0xff000000 | (v << 16) | (v << 8) | v; } return { width: n, height: h, data: new Uint8ClampedArray(u.buffer), colorSpace: "srgb" }; }

// فك ضبابية العدسة: ضبابية العدسة قرص، وبعد معدّل السطور بتصير نص دائرة عرضها 2r باتجاه القراية. فلتر Wiener بيعكسها (r بالبكسل المكبّر)
const WF = new Map();
export function wiener(r, nsr) {
  const key = r.toFixed(1) + "|" + nsr; if (WF.has(key)) return WF.get(key);
  const N = 256, h = new Float64Array(N); let s = 0; for (let i = -Math.ceil(r); i <= Math.ceil(r); i++) { let v = 0; for (let k = 0; k < 8; k++) { const x = (i + (k + 0.5) / 8 - 0.5) / r; if (Math.abs(x) < 1) v += Math.sqrt(1 - x * x); } h[(i + N) % N] = v; s += v; }
  const F = new Float64Array(N / 2 + 1); for (let f = 0; f <= N / 2; f++) { let c = 0; for (let i = 0; i < N; i++) if (h[i]) c += (h[i] / s) * Math.cos((2 * Math.PI * f * i) / N); F[f] = c / (c * c + nsr); }
  const R = Math.min(N / 2 - 1, Math.ceil(r * 5)), w = new Float32Array(2 * R + 1); let t = 0; for (let i = -R; i <= R; i++) { let c = F[0] + F[N / 2] * Math.cos(Math.PI * i); for (let f = 1; f < N / 2; f++) c += 2 * F[f] * Math.cos((2 * Math.PI * f * i) / N); w[i + R] = (c / N) * (0.5 + 0.5 * Math.cos((Math.PI * i) / (R + 1))); t += w[i + R]; }
  for (let i = 0; i < w.length; i++) w[i] /= t; if (WF.size > 200) WF.clear(); WF.set(key, w); return w;
}
export function conv(L, w) { const n = L.length, R = (w.length - 1) / 2, o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = -R; k <= R; k++) { const j = i + k; s += w[k + R] * L[j < 0 ? 0 : j >= n ? n - 1 : j]; } o[i] = s; } return o; }
// نص القياس (للباركود القريب والكبير)
export function half(g, W, H) { const w = W >> 1, h = H >> 1, o = new Uint8Array(w * h); for (let y = 0, p = 0; y < h; y++) { let a = 2 * y * W; for (let x = 0; x < w; x++, a += 2) o[p++] = (g[a] + g[a + 1] + g[a + W] + g[a + W + 1] + 2) >> 2; } return o; }
