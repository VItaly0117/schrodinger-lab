/* Хмара точок: густина точок = |ψ|², колір = знак ψ. WebGL, а без нього звичайне 2D-полотно. */
(function (root) {
  'use strict';
  const QM = root.QM, { colors, drag } = QM;
  const VS = 'attribute vec4 p;uniform mat3 m;uniform vec2 a;uniform float s,d;varying float g,f;void main(){vec3 v=m*p.xyz;float w=4.5/(4.5-v.z);gl_Position=vec4(v.xy*a*w,-v.z*.2,1.);gl_PointSize=s*d*w;g=p.w;f=clamp(.5+.42*v.z,0.,1.);}';
  const FS = 'precision mediump float;varying float g,f;uniform vec3 cp,cn,bg;uniform float al;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q);if(r>.25)discard;vec3 c=g>0.?cp:cn;gl_FragColor=vec4(mix(bg,c,.45+.55*f),al*(1.-smoothstep(.16,.25,r)));}';
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };

  class Cloud {
    constructor(gl, over, o = {}) {
      this.cv = gl; this.ov = over; this.yaw = .6; this.pitch = .35; this.zoom = 1; this.pts = new Float32Array(0); this.R = 1; this.lines = []; this.dirty = false; this.o = o; this.max = 60000;
      const at = { antialias: true, alpha: false, failIfMajorPerformanceCaveat: true };
      this.gl = gl.getContext('webgl', at);
      if (!this.gl) { at.failIfMajorPerformanceCaveat = false; const c = document.createElement('canvas').getContext('webgl', at) ? gl.getContext('webgl', at) : null; this.gl = c; this.max = c ? 22000 : 9000; }
      if (this.gl) this.setup(); else this.g2 = gl.getContext('2d');
      gl.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      gl.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.points(this.pts, this.R); });
      let last; drag(over, { start: e => { last = [e.clientX, e.clientY]; this.stop(); }, move: e => { this.turn((e.clientX - last[0]) * .008, (e.clientY - last[1]) * .008); last = [e.clientX, e.clientY]; } });
      over.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { e.preventDefault(); this.stop(); this.turn(...k); } });
      new ResizeObserver(() => this.redraw()).observe(gl);
    }
    setup() {
      const g = this.gl, mk = (t, s) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); return h; }, p = g.createProgram();
      g.attachShader(p, mk(g.VERTEX_SHADER, VS)); g.attachShader(p, mk(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p); this.u = {}; for (const k of ['m', 'a', 's', 'd', 'cp', 'cn', 'bg', 'al']) this.u[k] = g.getUniformLocation(p, k);
      this.buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.buf); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 4, g.FLOAT, false, 0, 0); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    }
    /* pts: x, y, z у частках R та знак. */
    points(pts, R, lines) { this.pts = pts; this.R = R; if (lines) this.lines = lines; if (this.gl && !this.lost) this.gl.bufferData(this.gl.ARRAY_BUFFER, pts, this.gl.STATIC_DRAW); this.redraw(); }
    turn(a, b) { this.yaw += a; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch + b)); this.redraw(); }
    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
    /* Короткий поворот після зміни стану: без руху хмара читається як пласка. */
    nudge() { this.stop(); if (QM.still()) return; const t0 = performance.now(), y0 = this.yaw; const go = t => { const u = Math.min(1, (t - t0) / 1600), e = 1 - (1 - u) ** 3; this.yaw = y0 + .7 * e; this.redraw(); this.raf = u < 1 ? requestAnimationFrame(go) : 0; }; this.raf = requestAnimationFrame(go); }
    mat() { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), C = Math.cos(this.pitch), S = Math.sin(this.pitch); return [[-s, c, 0], [-S * c, -S * s, C], [C * c, C * s, S]]; } // z угору
    proj(x, y, z) { const M = this.m, v = M.map(r => (r[0] * x + r[1] * y + r[2] * z) / this.R), w = 4.5 / (4.5 - v[2] * this.zoom), k = Math.min(this.w, this.h) / 2 * .86 * this.zoom; return [this.w / 2 + v[0] * k * w, this.h / 2 - v[1] * k * w, v[2]]; }
    redraw() { if (this.dirty) return; this.dirty = true; requestAnimationFrame(() => { this.dirty = false; this.paint(); }); }
    paint() {
      const w = this.w = this.cv.clientWidth, h = this.h = this.cv.clientHeight; if (!w || !h || this.lost) return;
      const r = Math.min(2, root.devicePixelRatio || 1), W = Math.round(w * r), H = Math.round(h * r), c = colors(); for (const v of [this.cv, this.ov]) if (v.width !== W || v.height !== H) { v.width = W; v.height = H; }
      const M = this.m = this.mat(), n = this.pts.length / 4, k = .86 * this.zoom, dark = document.documentElement.classList.contains('projector'), size = Math.max(1.6, Math.min(w, h) / 230) * (n < 25000 ? 1.35 : 1) * c.big;
      if (this.gl) {
        const g = this.gl, u = this.u, mn = Math.min(W, H); g.viewport(0, 0, W, H); g.clearColor(...rgb(c.paper), 1); g.clear(g.COLOR_BUFFER_BIT);
        const z = this.zoom; g.uniformMatrix3fv(u.m, false, [M[0][0] * z, M[1][0] * z, M[2][0] * z, M[0][1] * z, M[1][1] * z, M[2][1] * z, M[0][2] * z, M[1][2] * z, M[2][2] * z]); g.uniform2f(u.a, .86 * mn / W, .86 * mn / H);
        g.uniform1f(u.s, size); g.uniform1f(u.d, r); g.uniform3f(u.cp, ...rgb(c.pos)); g.uniform3f(u.cn, ...rgb(c.neg)); g.uniform3f(u.bg, ...rgb(c.paper)); g.uniform1f(u.al, dark ? .5 : .42); if (n) g.drawArrays(g.POINTS, 0, n);
      } else {
        const g = this.g2, P = this.pts; g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = c.paper; g.fillRect(0, 0, w, h); g.globalAlpha = .55;
        for (const s of [1, -1]) { g.fillStyle = s > 0 ? c.pos : c.neg; for (let i = 0; i < P.length; i += 4) if (P[i + 3] * s > 0) { const q = this.proj(P[i] * this.R, P[i + 1] * this.R, P[i + 2] * this.R); g.fillRect(q[0], q[1], 1.8, 1.8); } } g.globalAlpha = 1;
      }
      const g = this.ov.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); void k;
      const path = (P, col, wd, dash) => { g.strokeStyle = col; g.lineWidth = wd; g.setLineDash(dash || []); g.beginPath(); for (const p of P) { const q = this.proj(...p); g.lineTo(q[0], q[1]); } g.stroke(); g.setLineDash([]); };
      const A = this.R, st = QM.nice(2 * A, 5), m = Math.floor(A / st + 1e-9) * st;
      [['x', [1, 0, 0]], ['y', [0, 1, 0]], ['z', [0, 0, 1]]].forEach(([nm, d]) => {
        path([d.map(v => -v * A), d.map(v => v * A)], c.pencil, 1); const e = this.proj(...d.map(v => v * A * 1.07)); g.fillStyle = c.ink; g.font = 'italic ' + 17 * c.big + 'px KaTeX_Math, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, e[0], e[1]);
        g.fillStyle = c.pencil; for (let t = -m; t <= m + 1e-9; t += st) if (Math.abs(t) > 1e-9) { const q = this.proj(...d.map(v => v * t)); g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
      });
      for (const l of this.lines) path(l.p, c[l.c || 'ink'], l.w || 1.4, l.dash);
      g.fillStyle = c.soft; g.font = 13 * c.big + 'px Inter, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'bottom'; if (this.o.note) g.fillText(this.o.note(st), 12, h - 9);
    }
    png(name) { this.paint(); const t = document.createElement('canvas'); t.width = this.cv.width; t.height = this.cv.height; const g = t.getContext('2d'); g.drawImage(this.cv, 0, 0); g.drawImage(this.ov, 0, 0); QM.save(name, t.toDataURL('image/png')); }
  }

  /* Дійсні сферичні гармоніки. m > 0 — cos mφ, m < 0 — sin |m|φ. */
  function Ylm(l, m) {
    const a = Math.abs(m); let f = 1; for (let i = l - a + 1; i <= l + a; i++) f *= i; const N = Math.sqrt((2 * l + 1) / (4 * Math.PI) / f * (a ? 2 : 1));
    return (x, y, z) => { const r = Math.hypot(x, y, z) || 1e-12, c = z / r, s = Math.sqrt(Math.max(0, 1 - c * c)); let p = 1; for (let i = 1; i <= a; i++) p *= (2 * i - 1) * s; let q = c * (2 * a + 1) * p, L = p; if (l > a) { L = q; for (let k = a + 2; k <= l; k++) { const t = ((2 * k - 1) * c * q - (k + a - 1) * p) / (k - a); p = q; q = t; L = t; } } const ph = Math.atan2(y, x); return N * L * (m > 0 ? Math.cos(a * ph) : m < 0 ? Math.sin(a * ph) : 1); };
  }
  let sd = 1; const rnd = () => { sd = (sd * 48271) % 2147483647; return sd / 2147483647; };
  /* Випадкові точки з густиною |ψ|² для стану u(r)/r · Y. */
  function sampleRadial(r, u, l, m, n, R) {
    sd = 12345; const Y = Ylm(l, m), N = r.length, C = new Float64Array(N); for (let i = 1; i < N; i++) C[i] = C[i - 1] + (u[i] ** 2 + u[i - 1] ** 2) / 2 * (r[i] - r[i - 1]);
    let mx = 0; for (let i = 0; i < 4000; i++) { const c = 2 * rnd() - 1, p = 2 * Math.PI * rnd(), s = Math.sqrt(1 - c * c); mx = Math.max(mx, Y(s * Math.cos(p), s * Math.sin(p), c) ** 2); } mx *= 1.05;
    const P = new Float32Array(4 * n);
    for (let k = 0; k < n;) {
      const c = 2 * rnd() - 1, p = 2 * Math.PI * rnd(), s = Math.sqrt(1 - c * c), x = s * Math.cos(p), y = s * Math.sin(p), v = Y(x, y, c); if (rnd() * mx > v * v) continue;
      const t = rnd() * C[N - 1]; let a = 0, b = N - 1; while (b - a > 1) { const q = (a + b) >> 1; if (C[q] < t) a = q; else b = q; } const w = (t - C[a]) / (C[b] - C[a] || 1), q = r[a] + w * (r[b] - r[a]), U = u[a] + w * (u[b] - u[a]);
      P[4 * k] = q * x / R; P[4 * k + 1] = q * y / R; P[4 * k + 2] = q * c / R; P[4 * k + 3] = v * U >= 0 ? 1 : -1; k++;
    }
    return P;
  }
  function trilinear(psi, n, L) {
    const h = 2 * L / n, G = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= n || j >= n || k >= n ? 0 : psi[(k * n + j) * n + i]);
    return (x, y, z) => { const X = (x + L) / h - .5, Y = (y + L) / h - .5, Z = (z + L) / h - .5, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), u = X - i, v = Y - j, w = Z - k; return (1 - w) * ((1 - v) * ((1 - u) * G(i, j, k) + u * G(i + 1, j, k)) + v * ((1 - u) * G(i, j + 1, k) + u * G(i + 1, j + 1, k))) + w * ((1 - v) * ((1 - u) * G(i, j, k + 1) + u * G(i + 1, j, k + 1)) + v * ((1 - u) * G(i, j + 1, k + 1) + u * G(i + 1, j + 1, k + 1))); };
  }
  function sampleGrid(psi, n, L, N, R) {
    sd = 54321; const C = new Float64Array(psi.length), f = trilinear(psi, n, L), h = 2 * L / n; let s = 0; for (let i = 0; i < psi.length; i++) C[i] = s += psi[i] ** 2; const P = new Float32Array(4 * N);
    for (let k = 0; k < N; k++) { const t = rnd() * s; let a = -1, b = psi.length - 1; while (b - a > 1) { const q = (a + b) >> 1; if (C[q] < t) a = q; else b = q; } const x = -L + (b % n + rnd()) * h, y = -L + ((b / n | 0) % n + rnd()) * h, z = -L + ((b / (n * n) | 0) + rnd()) * h; P[4 * k] = x / R; P[4 * k + 1] = y / R; P[4 * k + 2] = z / R; P[4 * k + 3] = f(x, y, z) >= 0 ? 1 : -1; }
    return P;
  }
  Object.assign(QM, { Cloud, Ylm, sampleRadial, sampleGrid, trilinear });
})(typeof globalThis !== 'undefined' ? globalThis : this);
