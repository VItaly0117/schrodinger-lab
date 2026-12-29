/* Довільний потенціал U(x, y, z) на сітці: лапласіан 4-го порядку, фільтр Чебишова
   та ітерації підпростору. Ядро — самодостатній генератор: той самий код працює
   у фоновому потоці (через Blob, бо з file:// звичайний Worker заборонено)
   і порціями в основному, якщо потік створити не вдалося. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};

  function kernel() {
    /* Гарячі цикли — окремі функції без замикань: усередині генератора рушій Safari їх майже не оптимізує. */
    function apply(V, x, y, n, d0, d1, d2) {
      const s = n + 4, s2 = s * s;
      for (let k = 2; k < n + 2; k++) for (let j = 2; j < n + 2; j++) {
        let q = (k * s + j) * s + 2; const e = q + n;
        for (; q < e; q++) y[q] = (d0 + V[q]) * x[q] + d1 * (x[q - 1] + x[q + 1] + x[q - s] + x[q + s] + x[q - s2] + x[q + s2]) + d2 * (x[q - 2] + x[q + 2] + x[q - 2 * s] + x[q + 2 * s] + x[q - 2 * s2] + x[q + 2 * s2]);
      }
    }
    /* z = A·(H − cc)·y − B·x за один прохід. */
    function cheb(V, x, y, z, n, d0, d1, d2, A, cc, B) {
      const s = n + 4, s2 = s * s;
      for (let k = 2; k < n + 2; k++) for (let j = 2; j < n + 2; j++) {
        let q = (k * s + j) * s + 2; const e = q + n;
        for (; q < e; q++) z[q] = A * ((d0 + V[q]) * y[q] + d1 * (y[q - 1] + y[q + 1] + y[q - s] + y[q + s] + y[q - s2] + y[q + s2]) + d2 * (y[q - 2] + y[q + 2] + y[q - 2 * s] + y[q + 2 * s] + y[q - 2 * s2] + y[q + 2 * s2]) - cc * y[q]) - B * x[q];
      }
    }
    function dot(a, b) { let r = 0; for (let q = 0, N = a.length; q < N; q++) r += a[q] * b[q]; return r; }
    function axpy(A, B, g) { for (let q = 0, N = A.length; q < N; q++) A[q] -= g * B[q]; }
    function scale(A, g) { for (let q = 0, N = A.length; q < N; q++) A[q] /= g; }
    /* Поворот базису на місці, шматками, щоб не тримати додаткових масивів. */
    function rotate(Q, W, m) {
      const N = Q[0].length, K = 1024, buf = Q.map(() => new Float64Array(K));
      for (let b = 0; b < N; b += K) {
        const len = Math.min(K, N - b);
        for (let p = 0; p < m; p++) { const o = buf[p]; o.fill(0); for (let r = 0; r < m; r++) comb(o, Q[r], W[p][r], b, len); }
        for (let p = 0; p < m; p++) Q[p].set(len === K ? buf[p] : buf[p].subarray(0, len), b);
      }
    }
    function comb(o, a, w, b, len) { for (let i = 0; i < len; i++) o[i] += w * a[b + i]; }
    function resid(H, Q, e) { let r = 0; for (let q = 0, N = H.length; q < N; q++) { const d = H[q] - e * Q[q]; r += d * d; } return r; }
    /* V: внутрішні n³ значень; init: наближення з грубішої сітки. */
    return function* solveGrid({ V: Vin, n, L, want, m, init, tol = 3e-4, maxIt = 26 }) {
      const h = 2 * L / n, s = n + 4, s2 = s * s, N = s * s * s, c = 1 / (2 * h * h), V = new Float64Array(N);
      let vmin = Infinity, vmax = -Infinity;
      const each = f => { for (let k = 0, i = 0; k < n; k++) for (let j = 0; j < n; j++) { let q = ((k + 2) * s + j + 2) * s + 2; for (let x = 0; x < n; x++, q++, i++) f(q, i, x, j, k); } };
      each((q, i) => { const v = Vin[i]; V[q] = v; if (v < vmin) vmin = v; if (v > vmax) vmax = v; });
      const d0 = 7.5 * c, d1 = -4 / 3 * c, d2 = c / 12, top = vmax + 16 * c; // строга верхня межа спектра
      const H = (x, y) => apply(V, x, y, n, d0, d1, d2);
      let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647 - .5;
      const Q = [];
      for (let p = 0; p < m; p++) {
        const v = new Float64Array(N);
        if (init && init.psi[p]) { // трилінійне перенесення з грубої сітки
          const a = init.psi[p], n0 = init.n, r = n0 / n * (L / init.L), G = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= n0 || j >= n0 || k >= n0 ? 0 : a[(k * n0 + j) * n0 + i]);
          const pos = x => (x + .5 - n / 2) * r + n0 / 2 - .5;
          each((q, _, x, y, z) => { const X = pos(x), Y = pos(y), Z = pos(z), i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), u = X - i, w = Y - j, t = Z - k;
            v[q] = (1 - t) * ((1 - w) * ((1 - u) * G(i, j, k) + u * G(i + 1, j, k)) + w * ((1 - u) * G(i, j + 1, k) + u * G(i + 1, j + 1, k))) + t * ((1 - w) * ((1 - u) * G(i, j, k + 1) + u * G(i + 1, j, k + 1)) + w * ((1 - u) * G(i, j + 1, k + 1) + u * G(i + 1, j + 1, k + 1))); });
        } else {
          const w = Array.from({ length: 11 }, rnd), S = 3 / L;
          each((q, _, x, y, z) => { const X = (-L + (x + .5) * h) * S, Y = (-L + (y + .5) * h) * S, Z = (-L + (z + .5) * h) * S, r = X * X + Y * Y + Z * Z;
            v[q] = Math.exp(-r) * (w[0] + w[1] * X + w[2] * Y + w[3] * Z + w[4] * X * Y + w[5] * Y * Z + w[6] * X * Z + w[7] * X * X + w[8] * Y * Y + w[9] * Z * Z) + w[10] * Math.exp(-r / 5) + 1e-3 * rnd(); });
        }
        Q.push(v);
      }
      let HX = Q.map(() => new Float64Array(N)), T = new Float64Array(N), a = init ? init.cut : vmin + .35 * Math.max(vmax - vmin, 0) + 12 / (L * L), e0 = init ? init.E[0] : vmin, ev = [], res = 1, it = 0;
      const deg = 18;
      a = Math.min(a, vmin + .5 * (top - vmin));
      for (; it < maxIt; it++) {
        for (let p = 0; p < m; p++) {
          const e = (top - a) / 2, cc = (top + a) / 2; let x = Q[p], y = HX[p], z = T, sg = e / (e0 - cc); const t = 2 / sg;
          cheb(V, x, x, y, n, d0, d1, d2, sg / e, cc, 0);
          for (let d = 2; d <= deg; d++) { const sn = 1 / (t - sg); cheb(V, x, y, z, n, d0, d1, d2, 2 * sn / e, cc, sg * sn); const o = x; x = y; y = z; z = o; sg = sn; }
          Q[p] = y; HX[p] = x; T = z; yield (it + (p + 1) / m) / 7;
        }
        for (let r = 0; r < 2; r++) for (let p = 0; p < m; p++) {
          for (let o = 0; o < p; o++) axpy(Q[p], Q[o], dot(Q[o], Q[p]));
          let g = Math.sqrt(dot(Q[p], Q[p])); if (!(g > 1e-150)) { each(q => { Q[p][q] = rnd(); }); g = Math.sqrt(dot(Q[p], Q[p])); }
          scale(Q[p], g);
        }
        yield (it + 1) / 7;
        for (let p = 0; p < m; p++) H(Q[p], HX[p]);
        const M = Q.map(() => new Float64Array(m)), W = Q.map((_, i) => Float64Array.from({ length: m }, (_, j) => +(i === j)));
        for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) M[i][j] = M[j][i] = dot(Q[i], HX[j]);
        for (let sw = 0; sw < 40; sw++) { // метод Якобі для матриці m×m
          let off = 0;
          for (let p = 0; p < m; p++) for (let q = p + 1; q < m; q++) {
            off += M[p][q] ** 2; if (Math.abs(M[p][q]) < 1e-15) continue;
            const th = (M[q][q] - M[p][p]) / (2 * M[p][q]), t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.hypot(th, 1)), C = 1 / Math.hypot(t, 1), S = t * C;
            for (const Z of [M, W]) for (let k = 0; k < m; k++) { const A = Z[k][p], B = Z[k][q]; Z[k][p] = C * A - S * B; Z[k][q] = S * A + C * B; }
            for (let k = 0; k < m; k++) { const A = M[p][k], B = M[q][k]; M[p][k] = C * A - S * B; M[q][k] = S * A + C * B; }
          }
          if (off < 1e-22) break;
        }
        const or = Array.from({ length: m }, (_, i) => i).sort((i, j) => M[i][i] - M[j][j]); ev = or.map(i => M[i][i]);
        const WW = or.map(k => Float64Array.from({ length: m }, (_, o) => W[o][k])); rotate(Q, WW, m); rotate(HX, WW, m);
        res = 0; for (let p = 0; p < want; p++) res = Math.max(res, Math.sqrt(resid(HX[p], Q[p], ev[p])));
        a = ev[m - 1] + 1e-3 * Math.max(1e-3, ev[m - 1] - ev[0]); e0 = ev[0];
        if (res < tol) { it++; break; }
      }
      const psi = Q.map(v => { const o = new Float32Array(n * n * n); each((q, i) => { o[i] = v[q]; }); let mx = 0, sg = 1; for (const u of o) if (Math.abs(u) > mx) { mx = Math.abs(u); sg = Math.sign(u); } if (sg < 0) for (let i = 0; i < o.length; i++) o[i] = -o[i]; return o; });
      return { E: ev, psi, n, L, res, iterations: it, cut: a };
    };
  }
  const solveGrid = kernel();

  /* Середнє по комірці там, де U різко змінюється: край ями чи ядро атома. */
  function sample(U, n, L) {
    const V = new Float64Array(n * n * n), h = 2 * L / n, P = Float64Array.from({ length: n + 2 }, (_, i) => -L + (i - .5) * h), G = new Float64Array((n + 2) ** 3), s = n + 2, B = 1e4;
    const cl = v => (v !== v ? 0 : Math.max(-B, Math.min(B, v)));
    for (let k = 0, q = 0; k < s; k++) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++, q++) G[q] = cl(U(P[i], P[j], P[k]));
    let lo = Infinity, hi = -Infinity; for (const v of G) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const tol = .04 * Math.min(hi - lo, 20), K = 6;
    for (let k = 1, o = 0; k <= n; k++) for (let j = 1; j <= n; j++) for (let i = 1; i <= n; i++, o++) {
      const q = (k * s + j) * s + i, v = G[q];
      if (Math.max(Math.abs(G[q - 1] + G[q + 1] - 2 * v), Math.abs(G[q - s] + G[q + s] - 2 * v), Math.abs(G[q - s * s] + G[q + s * s] - 2 * v)) < tol) { V[o] = v; continue; }
      let a = 0; for (let z = 0; z < K; z++) for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) a += cl(U(P[i] + ((x + .5) / K - .5) * h, P[j] + ((y + .5) / K - .5) * h, P[k] + ((z + .5) / K - .5) * h)); V[o] = a / K ** 3;
    }
    let edge = Infinity; for (let k = 0, o = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, o++) if (!i || !j || !k || i === n - 1 || j === n - 1 || k === n - 1) edge = Math.min(edge, V[o]);
    return { V, edge, lo };
  }
  /* Мізерна анізотропія закріплює осі вироджених станів; на енергію впливає менше за похибку сітки. */
  function pin(V, n, amp) { for (let k = 0, o = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { const x = 2 * (i + .5) / n - 1, y = 2 * (j + .5) / n - 1; V[o] += amp * (x * x * .6 + y * y * .25); } return V; }

  let worker = null, broken = false, seq = 0; const wait = {};
  function getWorker() {
    if (worker || broken || typeof Worker === 'undefined') return worker;
    try {
      const src = 'const g=(' + kernel.toString() + ')();onmessage=e=>{const it=g(e.data.job);let r,t=0;while(!(r=it.next()).done){const n=Date.now();if(n-t>80){t=n;postMessage({id:e.data.id,p:r.value})}}postMessage({id:e.data.id,done:r.value},r.value.psi.map(v=>v.buffer))}';
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); worker = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 5000);
      worker.onmessage = e => { const w = wait[e.data.id]; if (!w) return; if (e.data.done) { delete wait[e.data.id]; w.ok(e.data.done); } else w.prog(e.data.p); };
      worker.onerror = () => { broken = true; worker = null; for (const k in wait) { const w = wait[k]; delete wait[k]; slow(w.job, w.prog, w.live).then(w.ok, w.no); } };
    } catch (e) { broken = true; worker = null; }
    return worker;
  }
  function slow(job, prog, live) {
    return new Promise((ok, no) => { const it = solveGrid(job); const go = () => { if (!live()) return no('stop'); const t = performance.now(); let r; do { r = it.next(); } while (!r.done && performance.now() - t < 12); if (r.done) ok(r.value); else { prog(r.value); setTimeout(go, 0); } }; go(); });
  }
  function run(job, prog, live) {
    const w = getWorker(); if (!w) return slow(job, prog, live);
    return new Promise((ok, no) => { const id = ++seq; wait[id] = { ok, no, prog, live, job }; w.postMessage({ id, job }); });
  }
  function cancel() { for (const k in wait) { wait[k].no('stop'); delete wait[k]; } if (worker && seq) { worker.terminate(); worker = null; } }

  /* Наскільки стінки ящика піднімають рівень: dE/dL = −½∮|∂ψ/∂n|² (Адамар), далі ψ ~ exp(−κx). */
  function boxShift(psi, n, L, bind) {
    const h = 2 * L / n, k = Math.sqrt(2 * Math.max(bind, 1e-4)), e = n - 1; let f = 0;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) f += psi[(b * n + a) * n] ** 2 + psi[(b * n + a) * n + e] ** 2 + psi[(b * n) * n + a] ** 2 + psi[(b * n + e) * n + a] ** 2 + psi[b * n + a] ** 2 + psi[(e * n + b) * n + a] ** 2;
    return f / (h * h * h) / (4 * k);
  }

  /* Два проходи: груба сітка дає швидку картину й оцінку похибки, тонка — відповідь. */
  async function solve3D(U, o) {
    const live = o.live || (() => true), want = o.want || 10, m = want + 3, n1 = o.coarse || 32, n2 = o.n || 48; let L = o.L, c, sm, tries = 0;
    for (;;) {
      sm = sample(U, n1, L); pin(sm.V, n1, 2e-4 * Math.min(5, sm.edge - sm.lo + .1)); c = await run({ V: sm.V, n: n1, L, want, m, tol: 1.5e-3 }, p => o.progress && o.progress(Math.min(.3, .3 * p)), live);
      const last = c.E.slice(0, want).filter(e => e < sm.edge).length - 1;
      if (o.fixed || tries++ >= 1 || last < 0 || boxShift(c.psi[last], n1, L, sm.edge - c.E[last]) < .004) break; L *= 1.3;
    }
    if (!live()) throw 'stop';
    const E1 = c.E.slice(), f = sample(U, n2, L); pin(f.V, n2, 2e-4 * Math.min(5, f.edge - f.lo + .1));
    const r = await run({ V: f.V, n: n2, L, want, m, init: c }, p => o.progress && o.progress(.3 + .7 * Math.min(1, 1.6 * p)), live);
    const bound = r.E.slice(0, want).map((e, i) => i).filter(i => r.E[i] < f.edge);
    // Похибка різкого краю спадає як h², тож дві сітки дають уточнене значення (Річардсон).
    const ext = bound.map(i => (r.E[i] - E1[i]) / ((n2 / n1) ** 2 - 1)), wall = bound.map(i => boxShift(r.psi[i], n2, L, f.edge - r.E[i]));
    return { E: bound.map((i, k) => r.E[i] + ext[k] - wall[k]), raw: bound.map(i => r.E[i]), err: bound.map((i, k) => Math.max(Math.abs(ext[k]), .35 * Math.max(...ext.map(Math.abs))) + .7 * wall[k] + 5e-4), psi: bound.map(i => r.psi[i]), n: n2, L, edge: f.edge, lo: f.lo, more: bound.length === want, res: r.res, box: L !== o.L };
  }

  QM.boxShift = boxShift;
  Object.assign(QM, { solveGrid, sample, solve3D, cancel3D: cancel, set3DWorker: v => { broken = !v; if (worker) worker.terminate(); worker = null; } });
  QM.selfTest3D = () => {
    const drain = j => { const it = solveGrid(j); let r; while (!(r = it.next()).done); return r.value; };
    // Те саме уточнення за двома сітками, що й у застосунку.
    const one = (U, L, n, want) => drain({ V: sample(U, n, L).V, n, L, want, m: want + 3 }).E.slice(0, want);
    const go = (U, L, n, want) => { const a = one(U, L, 32, want); return one(U, L, n, want).map((e, i) => e + (e - a[i]) / ((n / 32) ** 2 - 1)); };
    return [
      ['Сітка: осцилятор 3D', go((x, y, z) => (x * x + y * y + z * z) / 2, 5.5, 48, 4), [1.5, 2.5, 2.5, 2.5], 1.5e-3],
      ['Сітка: куля, 10 станів', go((x, y, z) => (x * x + y * y + z * z < 4 ? -3 : 0), 7, 48, 10), [-2.16433, -1.32359, -1.32359, -1.32359, -.32557, -.32557, -.32557, -.32557, -.32557, -.05776], 1e-2],
      ['Сітка: H₂⁺, R=2, 1σg і 1σu', go((x, y, z) => -1 / Math.hypot(x - 1, y, z) - 1 / Math.hypot(x + 1, y, z), 7, 48, 2), [-1.1026, -.6675], 1e-2],
    ];
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
