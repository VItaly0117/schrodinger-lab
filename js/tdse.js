/* Нестаціонарне рівняння. 1D: Кранк–Ніколсон (норма зберігається точно).
   2D: явна схема Вішера, Re і Im рознесені на півкроку. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};

  class Packet1D {
    constructor(U, a, b, n, dt) {
      this.a = a; this.n = n; this.dx = (b - a) / n; this.dt = dt; this.t = 0;
      this.re = new Float64Array(n); this.im = new Float64Array(n);
      this.V = Float64Array.from({ length: n }, (_, i) => {
        // Середнє по комірці: сходинка між вузлами не зсувається.
        let s = 0; for (let j = 0; j < 8; j++) s += U(a + (i - 0.5 + (j + 0.5) / 8) * this.dx); return s / 8;
      });
      const o = this.o = -dt / (4 * this.dx * this.dx), cr = this.cr = new Float64Array(n), ci = this.ci = new Float64Array(n);
      const gr = this.gr = new Float64Array(n), gi = this.gi = new Float64Array(n);
      this.d = this.V.map(v => dt / 2 * (1 / (this.dx * this.dx) + v));
      for (let i = 0; i < n; i++) {
        let mr = 1, mi = this.d[i];
        if (i) { mr += o * ci[i - 1]; mi -= o * cr[i - 1]; }
        const z = mr * mr + mi * mi; gr[i] = mr / z; gi[i] = -mi / z;
        cr[i] = -o * gi[i]; ci[i] = o * gr[i];
      }
      this.wr = new Float64Array(n); this.wi = new Float64Array(n);
    }
    gauss(x0, k0, s) {
      let N = 0; this.t = 0;
      for (let i = 0; i < this.n; i++) {
        const x = this.a + i * this.dx, g = Math.exp(-((x - x0) ** 2) / (4 * s * s));
        this.re[i] = g * Math.cos(k0 * x); this.im[i] = g * Math.sin(k0 * x); N += g * g;
      }
      const f = 1 / Math.sqrt(N * this.dx);
      for (let i = 0; i < this.n; i++) { this.re[i] *= f; this.im[i] *= f; }
    }
    step(m = 1) {
      const { n, o, d, cr, ci, gr, gi, re, im, wr, wi } = this;
      while (m--) {
        for (let i = 0; i < n; i++) {
          const nr = (i ? re[i - 1] : 0) + (i < n - 1 ? re[i + 1] : 0), ni = (i ? im[i - 1] : 0) + (i < n - 1 ? im[i + 1] : 0);
          let br = re[i] + d[i] * im[i] + o * ni, bi = im[i] - d[i] * re[i] - o * nr;
          if (i) { br += o * wi[i - 1]; bi -= o * wr[i - 1]; }
          wr[i] = br * gr[i] - bi * gi[i]; wi[i] = br * gi[i] + bi * gr[i];
        }
        re[n - 1] = wr[n - 1]; im[n - 1] = wi[n - 1];
        for (let i = n - 2; i >= 0; i--) {
          re[i] = wr[i] - cr[i] * re[i + 1] + ci[i] * im[i + 1];
          im[i] = wi[i] - cr[i] * im[i + 1] - ci[i] * re[i + 1];
        }
        this.t += this.dt;
      }
    }
    prob(xa, xb) {
      let s = 0; const { re, im, a, dx, n } = this;
      for (let i = 0; i < n; i++) { const x = a + i * dx; if (x >= xa && x < xb) s += re[i] * re[i] + im[i] * im[i]; }
      return s * dx;
    }
  }

  class Wave2D {
    constructor(nx, ny, h) {
      this.nx = nx; this.ny = ny; this.h = h; const N = nx * ny;
      this.re = new Float32Array(N); this.im = new Float32Array(N); this.V = new Float32Array(N); this.damp = null; this.t = 0;
      this.x0 = -nx * h * 0.36; this.setV(() => 0);
    }
    X(i) { return this.x0 + i * this.h; }
    Y(j) { return (j - this.ny / 2 + 0.5) * this.h; }
    setV(U) {
      let mx = 0; const { nx, ny } = this;
      for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { // Середнє по комірці: товщина стінки не округлюється до кроку сітки.
        const x = this.X(i), y = this.Y(j), a = this.h; let v = 0; for (let k = 0; k < 8; k++) v += U(x + ((k + 0.5) / 8 - 0.5) * a, y + (k % 2 ? 0.25 : -0.25) * a); v /= 8; this.V[q] = v; if (v > mx) mx = v; }
      this.dt = 0.85 * 2 / (4 / (this.h * this.h) + mx);
    }
    /* Поглинання біля країв, щоб хвиля виходила з поля, а не відбивалась від рамки. */
    absorb(width) {
      const { nx, ny } = this, f = i => { const d = width - i; return d > 0 ? 0.06 * (d / width) ** 2 : 0; };
      this.damp = new Float32Array(nx * ny);
      for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) this.damp[q] = 1 - Math.max(f(i), f(nx - 1 - i), f(j), f(ny - 1 - j));
    }
    gauss(x0, y0, k, sx, sy) {
      const { nx, ny } = this; let N = 0; this.t = 0;
      for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
        const x = this.X(i), y = this.Y(j), g = Math.exp(-((x - x0) ** 2) / (4 * sx * sx) - ((y - y0) ** 2) / (4 * sy * sy));
        this.re[q] = g * Math.cos(k * x); this.im[q] = g * Math.sin(k * x - k * k / 4 * this.dt); N += g * g;
      }
      const f = 1 / Math.sqrt(N * this.h * this.h);
      for (let q = 0; q < nx * ny; q++) { this.re[q] *= f; this.im[q] *= f; }
    }
    half(A, B, s) {
      const { nx, ny, V } = this, c = 0.5 / (this.h * this.h), c4 = 4 * c;
      for (let j = 1; j < ny - 1; j++) for (let q = j * nx + 1, e = j * nx + nx - 1; q < e; q++)
        A[q] += s * ((c4 + V[q]) * B[q] - c * (B[q - 1] + B[q + 1] + B[q - nx] + B[q + nx]));
    }
    step(m = 1) {
      while (m--) { this.half(this.re, this.im, this.dt); this.half(this.im, this.re, -this.dt); this.t += this.dt; }
      if (this.damp) { const { re, im, damp } = this; for (let q = 0; q < re.length; q++) { re[q] *= damp[q]; im[q] *= damp[q]; } }
    }
    norm() { let s = 0; for (let q = 0; q < this.re.length; q++) s += this.re[q] ** 2 + this.im[q] ** 2; return s * this.h * this.h; }
  }

  Object.assign(QM, { Packet1D, Wave2D });
})(typeof globalThis !== 'undefined' ? globalThis : this);
