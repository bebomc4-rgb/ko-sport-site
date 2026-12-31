// KO SPORT — قارئ EAN-13 / UPC-A / EAN-8 / UPC-E للصور المغبّشة والبعيدة: بدل ما يقيس عرض كل خط (بيفشل لما الخطوط تدوب ببعضها)،
// بيقارن سطر الصورة بالشكل المتوقّع لكل رقم بعد ما يغبّشو بنفس الدرجة، وبيختار التسلسل الأقرب (برمجة ديناميكية)، وبيجمع كم سطر سوا.
// ما بيقبل إلا إذا رقم التحقق صح، والتطابق قوي، وكل رقم أحسن بوضوح من يلي بعدو.
const LP = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const inv = (t) => t.replace(/./g, (q) => (q === "1" ? "0" : "1")), rev = (t) => [...t].reverse().join("");
const RP = LP.map(inv), GP = RP.map(rev), PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
const PARE = ["GGGLLL", "GGLGLL", "GGLLGL", "GGLLLG", "GLGGLL", "GLLGGL", "GLLLGG", "GLGLGL", "GLGLLG", "GLLGLG"]; // UPC-E رقم التحقق لنظام 0
const SPM = 4, SIG = [0.3, 0.45, 0.6, 0.8, 1.0]; // عينات لكل خط، ودرجات الضباب (بعرض خط)
// قالب: خط سياق قبل + الشكل + خط سياق بعد، مغبّش
function tpl(ctx0, pat, ctx1, sig) { const s = ctx0 + pat + ctx1, o = ctx0.length, n = pat.length * SPM, T = new Float32Array(n), z = sig * Math.SQRT2; const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
  for (let i = 0; i < n; i++) { const x = o + (i + 0.5) / SPM; let v = 0; for (let j = -1; j <= s.length; j++) { const bit = s[Math.min(s.length - 1, Math.max(0, j))]; if (bit === "1") v += 0.5 * (erf((j === s.length ? 1e3 : j + 1 - x) / z) - erf((j === -1 ? -1e3 : j - x) / z)); } T[i] = 1 - v; } return T; }
const mk = (sig) => ({ S: [tpl("00", "101", "00", sig)], C: [tpl("11", "01010", "11", sig)], E: [tpl("00", "101", "00", sig)], F: [tpl("11", "010101", "00", sig)], LG: [...LP, ...GP].map((p) => tpl("01", p, "01", sig)), L: LP.map((p) => tpl("01", p, "01", sig)), R: RP.map((p) => tpl("10", p, "10", sig)) });
let TT = null;
const SYM = { ean13: ["S", "LG", "LG", "LG", "LG", "LG", "LG", "C", "R", "R", "R", "R", "R", "R", "E"], ean8: ["S", "L", "L", "L", "L", "C", "R", "R", "R", "R", "E"], upce: ["S", "LG", "LG", "LG", "LG", "LG", "LG", "F"] }, LEN = { S: 3, C: 5, E: 3, F: 6, LG: 7, L: 7, R: 7 };
export const MODS = { ean13: 95, ean8: 67, upce: 51 };
export const TT_ = () => (TT = TT || SIG.map(mk));
const OFF = 5, NO = 2 * OFF + 1, STEP = 0.17, JMP = 2; // حركة كل رقم عن مكانو المتوقع، بعرض خط

// تسوية الإضاءة: 0 = أسود، 1 = أبيض، حسب أغمق وأفتح نقطة قريبة
export function level(L, w) { const n = L.length, ext = (sgn) => { const o = new Float32Array(n), q = new Int32Array(n); let h = 0, t = 0; for (let i = 0; i < n + w; i++) { if (i < n) { while (t > h && sgn * L[q[t - 1]] <= sgn * L[i]) t--; q[t++] = i; } const c = i - w; if (c >= 0) { while (q[h] < c - w) h++; o[c] = L[q[h]]; } } return o; }, hi = ext(1), lo = ext(-1);
  const bl = (A) => { const P = new Float64Array(n + 1), o = new Float32Array(n), r = w >> 1; for (let i = 0; i < n; i++) P[i + 1] = P[i] + A[i]; for (let i = 0; i < n; i++) { const a = Math.max(0, i - r), b = Math.min(n, i + r + 1); o[i] = (P[b] - P[a]) / (b - a); } return o; }, H = bl(hi), B = bl(lo), N = new Float32Array(n); for (let i = 0; i < n; i++) { const d = H[i] - B[i]; N[i] = d < 6 ? 1 : Math.max(-0.15, Math.min(1.15, (L[i] - B[i]) / d)); } return N; }

// كلفة كل (عنصر، بداية، نهاية، شكل) لسطر واحد ← أحسن مسار
export function dp(N, x0, m, sym, T, acc) {
  const el = SYM[sym], K = el.length; let pos = 0; let best = new Float32Array(NO).fill(0), back = []; const buf = new Float32Array(7 * SPM);
  const all = [];
  for (let k = 0; k < K; k++) {
    const len = LEN[el[k]], ns = len * SPM, TP = T[el[k]], nb = new Float32Array(NO).fill(1e9), bk = new Int16Array(NO).fill(-1), C = new Float32Array(NO * NO * TP.length).fill(1e9);
    for (let a = 0; a < NO; a++) { if (best[a] > 1e8) continue; const sa = x0 + (pos + (a - OFF) * STEP) * m;
      for (let b = Math.max(0, a - JMP); b <= Math.min(NO - 1, a + JMP); b++) { const sb = x0 + (pos + len + (b - OFF) * STEP) * m, st = (sb - sa) / ns; let x = sa + st / 2; for (let i = 0; i < ns; i++, x += st) { const xi = x < 0 ? 0 : x >= N.length - 1 ? N.length - 2 : x | 0; buf[i] = N[xi] + (N[xi + 1] - N[xi]) * (x - xi); }
        let bc = 1e9; for (let p = 0; p < TP.length; p++) { const t = TP[p]; let e = 0; for (let i = 0; i < ns; i++) { const d = buf[i] - t[i]; e += d * d; } e /= SPM; C[(a * NO + b) * TP.length + p] = e; if (e < bc) bc = e; }
        const v = best[a] + bc + 0.02 * (b - a) * (b - a); if (v < nb[b]) { nb[b] = v; bk[b] = a; } } }
    all.push(C); back.push(bk); best = nb; pos += len;
  }
  let e = 0; for (let i = 1; i < NO; i++) if (best[i] < best[e]) e = i; const cost = best[e] / pos; let b = e; const path = new Array(K);
  for (let k = K - 1; k >= 0; k--) { const a = back[k][b]; if (a < 0) return null; path[k] = [a, b]; b = a; }
  // كلفة كل شكل على المسار المختار
  const digs = []; for (let k = 0; k < K; k++) { const n = T[el[k]].length; if (n < 2) continue; const o = (path[k][0] * NO + path[k][1]) * n; digs.push(all[k].slice(o, o + n)); }
  return { cost, digs };
}
const chk = (d) => { let s = 0; for (let i = d.length - 1, w = 3; i >= 0; i--, w = 4 - w) s += +d[i] * w; return String((10 - (s % 10)) % 10); };
export function finish(sym, digs) { // digs: كلفة مجموعة لكل خانة ← النص أو null + أضعف فرق
  let gap = 1e9; const pick = digs.map((c) => { let a = 0; for (let i = 1; i < c.length; i++) if (c[i] < c[a]) a = i; let s = 1e9; for (let i = 0; i < c.length; i++) if (i !== a && c[i] < s) s = c[i]; gap = Math.min(gap, s - c[a]); return a; });
  if (sym === "ean13") { const par = pick.slice(0, 6).map((p) => (p < 10 ? "L" : "G")).join(""), f = PAR.indexOf(par); if (f < 0) return null; const t = f + pick.slice(0, 6).map((p) => p % 10).join("") + pick.slice(6).join(""); return chk(t.slice(0, 12)) === t[12] ? { t: f === 0 ? t.slice(1) : t, f: f === 0 ? "UPCA" : "EAN13", gap } : null; }
  if (sym === "ean8") { const t = pick.join(""); return chk(t.slice(0, 7)) === t[7] ? { t, f: "EAN8", gap } : null; }
  const par = pick.map((p) => (p < 10 ? "L" : "G")).join(""), c = PARE.indexOf(par), d = pick.map((p) => p % 10); if (c < 0) return null; const l = d[5]; const x = l < 3 ? `0${d[0]}${d[1]}${l}0000${d[2]}${d[3]}${d[4]}` : l === 3 ? `0${d[0]}${d[1]}${d[2]}00000${d[3]}${d[4]}` : l === 4 ? `0${d[0]}${d[1]}${d[2]}${d[3]}00000${d[4]}` : `0${d[0]}${d[1]}${d[2]}${d[3]}${d[4]}0000${l}`; return chk(x) === String(c) ? { t: x + c, f: "UPCE", gap } : null;
}
// بداية ونهاية الخطوط بالسطر: منجمع الحواف بمجموعات، ومنجرّب كل مقطع جوّاتو ما في فراغ أكبر من 4 خطوط وحواليه فراغ أبيض
export function clusters(L, up) { const n = L.length, g = new Float32Array(n), w = Math.max(2, Math.round(up)); for (let i = w; i < n - w; i++) g[i] = Math.abs(L[i + w] - L[i - w]); const s = Float32Array.from(g).sort(), th = Math.max(5, s[(n * 0.8) | 0] * 0.3), O = [], gap = Math.max(3, n * 0.012); let a = -1, last = -1; for (let i = 0; i < n; i++) if (g[i] > th) { if (a < 0) a = i; else if (i - last > gap) { O.push([a, last]); a = i; } last = i; } if (a >= 0) O.push([a, last]); return O; }
export function spans(C, L, up, mods) { const n = L.length, w = Math.max(2, Math.round(up)), O = [];
  for (let i = 0; i < C.length; i++) for (let j = C.length - 1; j >= i; j--) { const a = C[i][0], b = C[j][1], m = (b - a) / mods; if (b - a < n * 0.22 || m < 0.85 * up * 0.9) continue; let ok = 1; for (let k = i; k < j; k++) if (C[k + 1][0] - C[k][1] > 4.7 * m) { ok = 0; break; } if (!ok) continue; if (i > 0 && a - C[i - 1][1] < 3.5 * m) continue; if (j < C.length - 1 && C[j + 1][0] - b < 2.5 * m) continue;
    const refine = (p, d) => { let q = p, v = 0; for (let t = Math.max(1, p - 2 * w); t <= Math.min(n - 2, p + 2 * w); t++) { const x = d * (L[t + 1] - L[t - 1]); if (x > v) { v = x; q = t; } } return q; }; O.push([refine(a + w, -1), refine(b - w, 1)]); }
  return O.slice(0, 3); }

// انحناء بعرض الخطوط: [k, c] — k = تصوير من جنب (النص مزاح)، c = علبة مدوّرة (الخطوط بالنص أعرض من الأطراف)
function warp(N, x0, x1, q) { const k = q[0], c = q[1]; if (!k && !c) return N; const n = N.length, o = new Float32Array(n), w = x1 - x0; for (let i = 0; i < n; i++) { const u = (i - x0) / w, x = u <= 0 || u >= 1 ? i : x0 + w * (u + u * (1 - u) * (k + c * (1 - 2 * u))), a = x < 0 ? 0 : x > n - 2 ? n - 2 : x | 0; o[i] = N[a] + (N[a + 1] - N[a]) * (x - a); } return o; }
export const guard = (N, x0, m, t, at) => { let e = 1e9; for (let s = -0.35; s <= 0.36; s += 0.175) { let v = 0; for (let i = 0; i < t.length; i++) { const x = x0 + (at + s + (i + 0.5) / SPM) * m, a = x < 0 ? 0 : x > N.length - 2 ? N.length - 2 : x | 0, d = N[a] + (N[a + 1] - N[a]) * (x - a) - t[i]; v += d * d; } if (v < e) e = v; } return e / t.length; };

// rows: سطور (Float32Array) من نفس المنطقة، up: التكبير، curve: انحناءات للتجربة ← {t, f, cost, gap, n} أو null
export function readEan(rows, up, syms = ["ean13", "ean8", "upce"], curve = [[0, 0]], dbg) {
  TT = TT || SIG.map(mk); let out = null;
  const pre = rows.map((r0) => { const C = clusters(r0, up); return C.length > 60 ? null : { r0, C }; }).filter(Boolean); if (!pre.length) return null;
  for (const sym of syms) {
    // أول سطرين: بحث كامل (الاتجاه، درجة الضباب، الانحناء)، والباقي على نفس الاختيار
    let best = null; const S = pre.map(({ r0, C }) => spans(C, r0, up, MODS[sym]));
    for (let ri = 0; ri < Math.min(2, pre.length); ri++) { if (best && best.cost < 0.02) break; for (const [x0, x1] of S[ri]) { if (best && best.cost < 0.012) break; const r0 = pre[ri].r0, n = r0.length, m = (x1 - x0) / MODS[sym], N = level(r0, Math.round(m * 12));
      if (guard(N, x0, m, TT[1].S[0], 0) > 0.16 || guard(N, x0, m, TT[1].E[0], MODS[sym] - 3) > 0.16) continue;
      for (const k of curve) { if (best && best.cost < 0.02) break; const A = warp(N, x0, x1, k), R = Float32Array.from(A).reverse(); let d0 = null; for (const dir of [0, 1]) { const r = dp(dir ? R : A, dir ? n - 1 - x1 : x0, m, sym, TT[1]); if (r && (!d0 || r.cost < d0.cost)) d0 = { cost: r.cost, dir, si: 1, k, m }; } if (!d0) continue;
        for (const si of [0, 2, 3, 4]) { if (d0.cost < 0.006) break; if (si === 3 && d0.si !== 2) break; if (si === 4 && d0.si !== 3) break; const r = dp(d0.dir ? R : A, d0.dir ? n - 1 - x1 : x0, m, sym, TT[si]); if (r && r.cost < d0.cost) { d0.cost = r.cost; d0.si = si; } } if (!best || d0.cost < best.cost) best = d0; } } }
    if (!best || best.cost > 0.08) continue;
    let cost = 0, cnt = 0, digs = null; const votes = new Map();
    pre.forEach(({ r0 }, ri) => { let b = null; const n = r0.length; for (const [x0, x1] of S[ri]) { const m = (x1 - x0) / MODS[sym]; if (Math.abs(m / best.m - 1) > 0.06) continue; const N = warp(level(r0, Math.round(m * 12)), x0, x1, best.k), r = dp(best.dir ? N.reverse() : N, best.dir ? n - 1 - x1 : x0, m, sym, TT[best.si]); if (r && (!b || r.cost < b.cost)) b = r; }
      if (!b || b.cost > 0.09) return; cost += b.cost; cnt++; const f = finish(sym, b.digs); if (f) votes.set(f.t, (votes.get(f.t) || 0) + 1); if (!digs) digs = b.digs.map((d) => Float32Array.from(d, (v) => Math.min(v, 1.2))); else b.digs.forEach((d, i) => { for (let j = 0; j < d.length; j++) digs[i][j] += Math.min(d[j], 1.2); }); });
    if (!cnt) continue; const f = finish(sym, digs); if (!f) continue; const c = { t: f.t, f: f.f, cost: cost / cnt, gap: f.gap / cnt, n: cnt, votes: votes.get(f.t) || 0, blur: SIG[best.si], m: best.m / up }; if (!out || c.cost < out.cost) out = c;
  }
  return out;
}

// تأكيد تاني: مكان كل حافة بالسطر الأبيض/الأسود لازم يطابق الرقم المقروء (بعد ما نسمح بانحناء ناعم). بيرجّع أحسن خطأ وسطي بعرض الخط، وكم سطر طابق
export function bitsOf(t, f) {
  if (f === "ean8") return "101" + [...t.slice(0, 4)].map((d) => LP[+d]).join("") + "01010" + [...t.slice(4)].map((d) => RP[+d]).join("") + "101";
  if (f === "upce") { const c = PARE[+t[t.length - 1]], d = t.length === 8 ? t.slice(1, 7) : null; return d ? "101" + [...d].map((x, i) => (c[i] === "L" ? LP : GP)[+x]).join("") + "010101" : ""; }
  const s = t.length === 12 ? "0" + t : t, p = PAR[+s[0]]; return "101" + [...s.slice(1, 7)].map((d, i) => (p[i] === "L" ? LP : GP)[+d]).join("") + "01010" + [...s.slice(7)].map((d) => RP[+d]).join("") + "101";
}
export function fitEdges(B, bits) {
  const E = [0]; for (let i = 1; i < bits.length; i++) if (bits[i] !== bits[i - 1]) E.push(i); E.push(bits.length); const n = E.length, M = bits.length, Er = E.map((x) => M - x).reverse(); let ok = 0, best = 9;
  for (const b of B) { const X = []; for (let i = 1; i < b.length; i++) if (b[i] !== b[i - 1]) X.push(b[i] ? -i : i); let rb = 9; // موجب = بداية أسود
    for (let s = 0; s + n <= X.length; s++) { if (X[s] < 0) continue; for (const e of [E, Er]) { // ملاءمة تكعيبية بأقل المربعات
        const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], y = [0, 0, 0, 0], x0 = Math.abs(X[s]), w = Math.abs(X[s + n - 1]) - x0; for (let i = 0; i < n; i++) { const u = (2 * e[i]) / M - 1, v = (Math.abs(X[s + i]) - x0) / w, P = [1, u, u * u, u * u * u]; for (let a = 0; a < 4; a++) { y[a] += P[a] * v; for (let c = 0; c < 4; c++) A[a][c] += P[a] * P[c]; } }
        for (let i = 0; i < 4; i++) { let p = i; for (let j = i + 1; j < 4; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; [y[i], y[p]] = [y[p], y[i]]; for (let j = i + 1; j < 4; j++) { const f = A[j][i] / A[i][i]; for (let c = i; c < 4; c++) A[j][c] -= f * A[i][c]; y[j] -= f * y[i]; } } const k = [0, 0, 0, 0]; for (let i = 3; i >= 0; i--) { let t = y[i]; for (let c = i + 1; c < 4; c++) t -= A[i][c] * k[c]; k[i] = t / A[i][i]; }
        let r = 0; for (let i = 0; i < n; i++) { const u = (2 * e[i]) / M - 1, d = k[0] + u * (k[1] + u * (k[2] + u * k[3])) - (Math.abs(X[s + i]) - x0) / w; r += d * d; } r = Math.sqrt(r / n) * M; if (r < rb) rb = r; } }
    if (rb < 0.16) ok++; if (rb < best) best = rb; }
  return { rms: best, ok };
}
