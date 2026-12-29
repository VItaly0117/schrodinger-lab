/* Ядро: стаціонарне рівняння Шредінгера ψ'' = 2(U − E)ψ, ħ = m = 1.
   Пропагатор Магнуса 4-го порядку по комірках; поза сіткою потенціал сталий,
   тому хвости ψ враховано точно, а не обрізано стінкою ящика.
   Номер рівня визначає кількість вузлів ψ, тож пропустити рівень неможливо. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};
  const G = Math.sqrt(3) / 6;
  const BIG = 1e6;

  const clamp = v => (v !== v ? 0 : v > BIG ? BIG : v < -BIG ? -BIG : v);

  /* Стрибки U мають лежати на межах комірок, інакше порядок точності падає до першого. */
  function findJumps(U, a, b, samples = 1500) {
    const out = [], h = (b - a) / samples;
    let x0 = a + 1e-9 * h, u0 = clamp(U(x0)), lo = u0, hi = u0;
    const pts = [[x0, u0]];
    for (let i = 1; i <= samples; i++) {
      const x = i === samples ? b - 1e-9 * h : a + i * h + 1.7e-7 * h, u = clamp(U(x));
      pts.push([x, u]); lo = Math.min(lo, u); hi = Math.max(hi, u);
    }
    const tol = 2e-3 * (hi - lo);
    if (!(tol > 0)) return out;
    for (let i = 1; i < pts.length; i++) {
      let [xa, ua] = pts[i - 1], [xb, ub] = pts[i];
      const d0 = Math.abs(ub - ua);
      if (d0 < tol) continue;
      for (let j = 0; j < 40; j++) {
        const m = (xa + xb) / 2, um = clamp(U(m));
        if (Math.abs(um - ua) > Math.abs(ub - um)) { xb = m; ub = um; } else { xa = m; ua = um; }
      }
      if (Math.abs(ub - ua) > 0.5 * d0) out.push((xa + xb) / 2);
    }
    return out.length > 200 ? [] : out;
  }

  function makeNodes(a, b, n, breaks = []) {
    const eps = (b - a) * 1e-9;
    const pts = [a, ...breaks.filter(x => x > a + eps && x < b - eps).sort((p, q) => p - q), b];
    const out = [a];
    for (let i = 1; i < pts.length; i++) {
      const len = pts[i] - pts[i - 1];
      if (len < eps) continue;
      const m = Math.max(2, Math.round(n * len / (b - a)));
      for (let j = 1; j <= m; j++) out.push(j === m ? pts[i] : pts[i - 1] + len * j / m);
    }
    return Float64Array.from(out);
  }

  function mesh(U, nodes) {
    const n = nodes.length - 1, h = new Float64Array(n), q = new Float64Array(n), al = new Float64Array(n);
    let umin = Infinity;
    for (let i = 0; i < n; i++) {
      const hi = nodes[i + 1] - nodes[i], c = (nodes[i] + nodes[i + 1]) / 2;
      const u1 = clamp(U(c - G * hi)), u2 = clamp(U(c + G * hi));
      h[i] = hi; q[i] = u1 + u2; al[i] = Math.sqrt(3) / 6 * hi * hi * (u1 - u2);
      if (u1 < umin) umin = u1; if (u2 < umin) umin = u2;
    }
    return { n, x: nodes, h, q, al, umin };
  }

  /* Матриця комірки [[c+a·s, h·s], [h·q·s, c−a·s]] у глобальних змінних: без виділення пам'яті. */
  let m11 = 0, m12 = 0, m21 = 0, m22 = 0;
  function cell(M, i, E) {
    const h = M.h[i], q = M.q[i] - 2 * E, a = M.al[i], d2 = a * a + h * h * q;
    let c, s;
    if (d2 > 1e-10) { const d = Math.sqrt(d2), e = Math.exp(d), f = 1 / e; c = (e + f) / 2; s = (e - f) / (2 * d); }
    else if (d2 < -1e-10) { const d = Math.sqrt(-d2); c = Math.cos(d); s = Math.sin(d) / d; }
    else { c = 1 + d2 / 2; s = 1 + d2 / 6; }
    m11 = c + a * s; m12 = h * s; m21 = h * q * s; m22 = c - a * s;
  }

  /* Межа: {wall:true} | {U:значення потенціалу зовні} | {log:ψ'/ψ} (регулярність у центрі). */
  const kap = (side, E) => Math.sqrt(2 * Math.max(0, side.U - E));
  function start(L, E) {
    if (L.wall) return [0, 1];
    if (L.log !== undefined) return [1, L.log];
    return [1, kap(L, E)];
  }

  /* Кількість рівнів, нижчих за E. */
  function count(M, E, L, R) {
    let [y, p] = start(L, E), N = 0, s = 1;
    for (let i = 0; i < M.n; i++) {
      cell(M, i, E);
      const z = m11 * y + m12 * p; p = m21 * y + m22 * p; y = z;
      if (y * s < 0) { N++; s = -s; }
      const k = Math.abs(y) + Math.abs(p);
      if (k > 1e100) { y /= k; p /= k; }
    }
    if (!R.wall && (p + kap(R, E) * y) * s < 0) N++;
    return N;
  }

  const threshold = (L, R) => Math.min(L.U === undefined ? Infinity : L.U, R.U === undefined ? Infinity : R.U);

  function levels(M, L, R, opt = {}) {
    const top = Math.min(threshold(L, R), opt.top === undefined ? Infinity : opt.top);
    const max = opt.max || 40, span = Math.max(1e-12, top - M.umin);
    const hiE = top - 1e-13 * Math.max(1, span);
    if (!(top > M.umin)) return { E: [], total: 0 };
    const total = count(M, hiE, L, R), N = Math.min(total, max);
    const lo = new Array(N).fill(M.umin), hi = new Array(N).fill(hiE), E = [];
    for (let k = 0; k < N; k++) {
      if (k && lo[k] < lo[k - 1]) lo[k] = lo[k - 1];
      let a = lo[k], b = hi[k];
      for (let j = 0; j < 80; j++) {
        const m = (a + b) / 2;
        if (m === a || m === b || b - a < 1e-14 * Math.max(1e-6, Math.abs(m))) break;
        const c = count(M, m, L, R);
        for (let r = k; r < N; r++) { if (c > r) { if (m < hi[r]) hi[r] = m; } else if (m > lo[r]) lo[r] = m; }
        if (c > k) b = m; else a = m;
      }
      E.push((a + b) / 2);
    }
    return { E, total };
  }

  function sweep(M, E, side, left) {
    const n = M.n, y = new Float64Array(n + 1), p = new Float64Array(n + 1), sc = new Float64Array(n + 1);
    let [a, b] = start(side, E), S = 0;
    if (!left) b = side.wall ? -1 : -b;
    const at = left ? 0 : n; y[at] = a; p[at] = b;
    for (let j = 0; j < n; j++) {
      const i = left ? j : n - 1 - j; cell(M, i, E);
      let z;
      if (left) { z = m11 * a + m12 * b; b = m21 * a + m22 * b; } else { z = m22 * a - m12 * b; b = -m21 * a + m11 * b; }
      a = z;
      const k = Math.abs(a) + Math.abs(b);
      if (k > 1e50 || k < 1e-50) { a /= k; b /= k; S += Math.log(k); }
      const o = left ? i + 1 : i; y[o] = a; p[o] = b; sc[o] = S;
    }
    return { y, p, sc };
  }

  /* Власна функція: розв'язки зліва й справа зшиваємо там, де |ψL·ψR| найбільше.
     Вронскіан сталий, тому саме там відносна нев'язка найменша. */
  function wave(M, E, L, R, parity) {
    const n = M.n, A = sweep(M, E, L, true), B = sweep(M, E, R, false);
    let m = 0, best = -Infinity;
    for (let i = 0; i <= n; i++) {
      const v = Math.log(Math.abs(A.y[i]) + 1e-300) + A.sc[i] + Math.log(Math.abs(B.y[i]) + 1e-300) + B.sc[i];
      if (v > best) { best = v; m = i; }
    }
    const y = new Float64Array(n + 1), p = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) {
      const S = i <= m ? A : B, f = Math.exp(Math.max(-700, Math.min(700, S.sc[i] - S.sc[m]))) / S.y[m];
      y[i] = S.y[i] * f; p[i] = S.p[i] * f;
    }
    if (parity) for (let i = 0; i <= n >> 1; i++) {
      const j = n - i, u = (y[i] + parity * y[j]) / 2, v = (p[i] - parity * p[j]) / 2;
      y[i] = u; y[j] = parity * u; p[i] = v; p[j] = -parity * v;
    }
    const kL = L.U === undefined ? 0 : kap(L, E), kR = R.U === undefined ? 0 : kap(R, E);
    let s = (kL > 0 ? y[0] * y[0] / (2 * kL) : 0) + (kR > 0 ? y[n] * y[n] / (2 * kR) : 0);
    for (let i = 0; i < n; i++) s += quad(M.h[i], y[i] * y[i], y[i + 1] * y[i + 1], 2 * y[i] * p[i], 2 * y[i + 1] * p[i + 1]);
    let sign = 1;
    for (let i = 0, mx = Math.max(...y.map(Math.abs)); i <= n; i++) if (Math.abs(y[i]) > 0.05 * mx) { sign = Math.sign(y[i]); break; }
    const f = sign / Math.sqrt(s);
    for (let i = 0; i <= n; i++) { y[i] *= f; p[i] *= f; }
    return { x: M.x, y, p, kL, kR, E };
  }

  /* Трапеції з поправкою на похідні, 4-й порядок. */
  const quad = (h, f0, f1, d0, d1) => h / 2 * (f0 + f1) + h * h / 12 * (d0 - d1);

  /* Розв'язок, що згасає зліва, для довільного E: показує, як ψ «тікає», коли E не є рівнем. */
  function shoot(M, E, L) {
    const S = sweep(M, E, L, true), y = new Float64Array(M.n + 1), ref = S.sc[M.n];
    for (let i = 0; i <= M.n; i++) y[i] = S.y[i] * Math.exp(Math.max(-700, S.sc[i] - ref));
    return y;
  }

  function isEven(U, X) {
    for (let i = 1; i < 60; i++) { const x = X * i / 60.37, d = Math.abs(U(x) - U(-x)); if (d > 1e-9 * (1 + Math.abs(U(x)))) return false; }
    return true;
  }

  /* Повний розв'язок одновимірної задачі: потенціал-функція → рівні та ψ. */
  /* U = ∞ біля краю — це непроникна стінка: шукаємо, де вона починається. */
  function hardEdge(U, a, b) {
    if (U(a + 1e-7 * (b - a)) !== Infinity) return null;
    let i = 1; while (i < 2000 && U(a + (b - a) * i / 2000) === Infinity) i++; if (i === 2000) return null;
    let lo = a + (b - a) * (i - 1) / 2000, hi = a + (b - a) * i / 2000; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (U(m) === Infinity) lo = m; else hi = m; } return hi;
  }
  function solve1D(U, a, b, opt = {}) {
    let left = opt.wallAt;
    if (left === undefined || left === null) left = hardEdge(U, a, b); const right = hardEdge(U, b, a); if (right !== null) b = right;
    const wall = left !== undefined && left !== null;
    const A = wall ? Math.max(a, left) : a, X = b - A, br = opt.breaks || findJumps(U, A, b);
    const nodes = makeNodes(A, b, opt.n || 700, br);
    const M = mesh(U, nodes);
    const d = 1e-7 * X;
    const L = wall ? { wall: true } : { U: clamp(U(a + d)) }, R = right !== null ? { wall: true } : { U: clamp(U(b - d)) };
    // Між двома стінками рівнів безліч: рахуємо найнижчі.
    const lv = levels(M, L, R, threshold(L, R) === Infinity && opt.top === undefined ? Object.assign({}, opt, { top: M.q.reduce((m, v) => Math.max(m, v / 2), -Infinity) + (12.5 * Math.PI / X) ** 2 / 2 }) : opt);
    const even = (!wall || opt.wallAt === undefined || opt.wallAt === null) && !(wall && right === null) && Math.abs(A + b) < 1e-9 * X && isEven(U, b * (1 - 1e-9)) && symmetricNodes(nodes);
    const res = { M, L, R, E: lv.E, total: lv.total, top: threshold(L, R), hard: threshold(L, R) === Infinity, umin: M.umin, U };
    res.psi = opt.noPsi ? [] : lv.E.map((e, k) => wave(M, e, L, R, even ? (k % 2 ? -1 : 1) : 0));
    return res;
  }
  /* Лише кількість зв'язаних станів: один прохід без пошуку енергій, для карти рівнів. */
  function countBound(U, a, b, wallAt, n = 260) {
    const wall = wallAt !== undefined && wallAt !== null, A = wall ? Math.max(a, wallAt) : a, d = 1e-7 * (b - A);
    const M = mesh(U, makeNodes(A, b, n, findJumps(U, a, b, 400)));
    const L = wall ? { wall: true } : { U: clamp(U(a + d)) }, R = { U: clamp(U(b - d)) }, top = threshold(L, R);
    return top > M.umin ? count(M, top - 1e-13 * Math.max(1, top - M.umin), L, R) : 0;
  }
  function symmetricNodes(x) {
    const n = x.length - 1, t = 1e-7 * (x[n] - x[0]);
    for (let i = 0; i <= n; i += 7) if (Math.abs(x[i] + x[n - i]) > t) return false;
    return true;
  }

  /* Коефіцієнт проходження T(E) для довільного бар'єра. */
  function transmission(M, E, UL, UR) {
    if (E <= UL || E <= UR) return 0;
    const k1 = Math.sqrt(2 * (E - UL)), k2 = Math.sqrt(2 * (E - UR));
    let A = 1, B = 0, C = 0, D = 1, S = 0;
    for (let i = 0; i < M.n; i++) {
      cell(M, i, E);
      const a = m11 * A + m12 * C, b = m11 * B + m12 * D, c = m21 * A + m22 * C, d = m21 * B + m22 * D;
      A = a; B = b; C = c; D = d;
      const k = Math.abs(A) + Math.abs(B) + Math.abs(C) + Math.abs(D);
      if (k > 1e50) { A /= k; B /= k; C /= k; D /= k; S += Math.log(k); }
    }
    const den = (k2 * A + k1 * D) ** 2 + (C - k1 * k2 * B) ** 2;
    return Math.min(1, 4 * k1 * k2 / den * Math.exp(-2 * S));
  }

  /* Слід матриці періоду: |Tr| ≤ 2 — дозволена зона нескінченного ряду. */
  function trace(M, E) {
    let A = 1, B = 0, C = 0, D = 1;
    for (let i = 0; i < M.n; i++) {
      cell(M, i, E);
      const a = m11 * A + m12 * C, b = m11 * B + m12 * D, c = m21 * A + m22 * C, d = m21 * B + m22 * D;
      A = a; B = b; C = c; D = d;
    }
    return A + D;
  }
  function bands(M, lo, hi, steps = 1500) {
    const out = []; let open = null, prev = lo;
    const inside = E => Math.abs(trace(M, E)) <= 2;
    const edge = (a, b, va) => { for (let j = 0; j < 40; j++) { const m = (a + b) / 2; if (inside(m) === va) a = m; else b = m; } return (a + b) / 2; };
    let was = inside(lo); if (was) open = lo;
    for (let i = 1; i <= steps; i++) {
      const E = lo + (hi - lo) * i / steps, v = inside(E);
      if (v !== was) { const e = edge(prev, E, was); if (v) open = e; else { out.push([open, e]); open = null; } was = v; }
      prev = E;
    }
    if (open !== null) out.push([open, hi]);
    return out;
  }

  /* Радіальна задача: u(r) = r·R(r), сітка r ~ s² згущується біля ядра. */
  function radialMesh(U, l, R, n, breaks = []) {
    const r0 = R / (n * n), nodes = [];
    for (let i = 1; i <= n; i++) nodes.push(R * (i / n) ** 2);
    nodes[0] = r0;
    for (const b of breaks) if (b > r0 && b < R) nodes.push(b);
    nodes.sort((p, q) => p - q);
    const uniq = nodes.filter((v, i) => !i || v - nodes[i - 1] > 1e-12 * R);
    const c = l * (l + 1) / 2;
    return mesh(r => U(r) + c / (r * r), Float64Array.from(uniq));
  }
  function solveRadial(U, l, opt = {}) {
    const R = opt.R || 40, n = opt.n || 1200, Z = opt.Z || 0;
    const M = radialMesh(U, l, R, n, opt.breaks), r0 = M.x[0];
    const L = { log: (l + 1) / r0 - Z / (l + 1) };
    const top = opt.top === undefined ? U(R) : opt.top;
    const Rt = top === Infinity ? { wall: true } : { U: top };
    const lv = levels(M, L, Rt, { max: opt.max || 6, top: opt.cap });
    return { M, l, E: lv.E, total: lv.total, u: opt.noPsi ? [] : lv.E.map(e => wave(M, e, L, Rt)) };
  }

  /* Два електрони в полі ядра Z: самоузгоджене поле Гартрі–Фока. */
  function heliumLike(Z, opt = {}) {
    const R = 32 / Z, n = opt.n || 1200, N = n;
    const r = Float64Array.from({ length: N }, (_, i) => R * ((i + 1) / N) ** 2);
    let J = new Float64Array(N), dJ = new Float64Array(N), old = 0, res = null;
    const at = x => {
      let i = Math.min(N - 2, Math.max(0, Math.floor(Math.sqrt(x / R) * N) - 1));
      const h = r[i + 1] - r[i], t = (x - r[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * J[i] + (t3 - 2 * t2 + t) * h * dJ[i] + (3 * t2 - 2 * t3) * J[i + 1] + (t3 - t2) * h * dJ[i + 1];
    };
    const hist = [];
    for (let it = 1; it <= 80; it++) {
      const M = mesh(x => -Z / x + at(x), r), L = { log: 1 / r[0] - Z }, Rt = { U: 0 };
      const eps = levels(M, L, Rt, { max: 1 }).E[0], w = wave(M, eps, L, Rt), u = w.y, p = w.p;
      const Q = new Float64Array(N), W = new Float64Array(N), nJ = new Float64Array(N), nD = new Float64Array(N);
      Q[0] = u[0] * u[0] * r[0] / 3;
      const f = i => u[i] * u[i], g = i => f(i) / r[i], df = i => 2 * u[i] * p[i], dg = i => df(i) / r[i] - f(i) / r[i] ** 2;
      for (let i = 1; i < N; i++) Q[i] = Q[i - 1] + quad(r[i] - r[i - 1], f(i - 1), f(i), df(i - 1), df(i));
      for (let i = N - 2; i >= 0; i--) W[i] = W[i + 1] + quad(r[i + 1] - r[i], g(i), g(i + 1), dg(i), dg(i + 1));
      let ej = 0;
      for (let i = 0; i < N; i++) { nJ[i] = Q[i] / r[i] + W[i]; nD[i] = -Q[i] / (r[i] * r[i]); }
      for (let i = 1; i < N; i++) ej += quad(r[i] - r[i - 1], f(i - 1) * nJ[i - 1], f(i) * nJ[i], df(i - 1) * nJ[i - 1] + f(i - 1) * nD[i - 1], df(i) * nJ[i] + f(i) * nD[i]);
      const E = 2 * eps - ej, mix = it === 1 ? 1 : 0.6;
      for (let i = 0; i < N; i++) { J[i] += mix * (nJ[i] - J[i]); dJ[i] += mix * (nD[i] - dJ[i]); }
      hist.push(E); res = { E, eps, r, u, J: nJ, iterations: it, history: hist, repulsion: ej };
      if (it > 3 && Math.abs(E - old) < 1e-10) break;
      old = E;
    }
    return res;
  }

  Object.assign(QM, { findJumps, makeNodes, mesh, count, levels, wave, shoot, solve1D, countBound, transmission, trace, bands, solveRadial, heliumLike });
})(typeof globalThis !== 'undefined' ? globalThis : this);
