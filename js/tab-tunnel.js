/* Вкладка «Тунелювання»: пакет і бар'єр на прямій, хвиля та щілини на площині. */
(function (root) {
  'use strict';
  const QM = root.QM, T = QM.T, { el, fmt, sym, slider, seg, shapePic, math, group, btn, save, Sheet, drag } = QM;
  const BAR = [
    { id: 'rect', name: 'Прямокутний', src: 'U0*well(x, a)', p: { U0: [5, .1, 15, .1], a: [.6, .1, 4, .05] }, n: { U0: 'Висота бар’єра', a: 'Товщина бар’єра' } },
    { id: 'dbl', name: 'Подвійний', src: 'U0*wells(x, 2, a, b)', p: { U0: [5, .1, 15, .1], a: [.4, .1, 2, .05], b: [1.5, .2, 5, .05] }, n: { U0: 'Висота бар’єрів', a: 'Товщина кожного бар’єра', b: 'Проміжок між бар’єрами' } },
    { id: 'gauss', name: 'Гаусів', src: 'U0*exp(-x^2/a^2)', p: { U0: [5, .1, 15, .1], a: [.6, .1, 4, .05] }, n: { U0: 'Висота в центрі', a: 'Півширина на рівні 1/e' } },
    { id: 'tri', name: 'Трикутний', src: 'if(x>0 && x<a, U0*(1-x/a), 0)', p: { U0: [5, .1, 15, .1], a: [1.5, .1, 6, .05] }, n: { U0: 'Висота крутого краю', a: 'Довжина схилу' } },
    { id: 'step', name: 'Сходинка', src: 'if(x>0, U0, 0)', p: { U0: [2, .1, 15, .1] }, n: { U0: 'Висота сходинки' } },
    { id: 'well', name: 'Яма', src: '-U0*well(x, a)', p: { U0: [5, .1, 15, .1], a: [1.5, .1, 4, .05] }, n: { U0: 'Глибина ями', a: 'Ширина ями' } },
  ];
  const HB = 0.0761996; // ħ²/mₑ, еВ·нм²
  const S = { kind: 'line', bar: 'rect', src: BAR[0].src, P: {}, RG: {}, E: 3, s: 4, re: false, log: false, wk: false, eV: false, scene: 'two', lam: 1, d: 5, w: 1.2, L: 18, ur: 1.1, th: .4, look: 're' };
  let ui = {}, main, curve, plane, comp, pk = null, geo, tc = [], wc = [], ball, raf = 0, on = true, fin = false, inited = false, box_, peak = 1, want = 0;

  /* ---- Пряма ---- */
  const pot = () => { const v = Object.assign({}, S.P), f = comp.fn; return x => { v.x = x; const u = f(v); return u === u ? Math.max(-200, Math.min(200, u)) : 0; }; };
  /* Рівняння розв'язуємо для ħ = m = 1, тож енергії в еВ ділимо на ħ²/mₑ. */
  const sc = () => (S.eV ? HB : 1);
  function build() {
    if (comp.error) return; const U = pot(), X = 15, UL = U(-X), UR = U(X); let mx = Math.max(UL, UR), mn = Math.min(UL, UR); for (let i = 0; i <= 3000; i++) { const u = U(-X + 2 * X * i / 3000); mx = Math.max(mx, u); mn = Math.min(mn, u); }
    const tol = 1e-3 * (mx - mn || 1); let l = 0, r = 0; for (let i = 0; i <= 3000; i++) { const x = -X + 2 * X * i / 3000; if (Math.abs(U(x) - UL) > tol) { l = x; break; } } for (let i = 3000; i >= 0; i--) { const x = -X + 2 * X * i / 3000; if (Math.abs(U(x) - UR) > tol) { r = x; break; } }
    if (r < l) r = l; const q = sc(), J = QM.findJumps(U, l - .3, r + .3), M = QM.mesh(x => U(x) / q, QM.makeNodes(l - .3, r + .3, 260, J)), t = E => QM.transmission(M, E / q, UL / q, UR / q); geo = { U, UL, UR, mx, mn, l, r, M, J, t, peaks: [] }; if (S.E < UL + .05) { S.E = UL + .05; }
    const e0 = Math.max(UL, UR), e1 = Math.max(2.2 * mx, 1.6 * S.E, e0 + 2); tc = []; const n = 700, st = (e1 - UL) / n; for (let i = 0; i <= n; i++) { const E = UL + (i + .02) * st; tc.push([E, t(E)]); }
    const add = []; for (let i = 1; i < n; i++) if (tc[i][1] >= tc[i - 1][1] && tc[i][1] >= tc[i + 1][1] && tc[i][1] < .9999) { let a = tc[i - 1][0], b = tc[i + 1][0]; for (let k = 0; k < 40; k++) { const p = a + (b - a) * .382, q = a + (b - a) * .618; if (t(p) > t(q)) b = q; else a = p; } const c = (a + b) / 2; geo.peaks.push(c); for (const z of [0, ...(S.eV ? [1e-5, 1e-4] : []), 1e-3, 4e-3, .015, .05, .2]) for (const g of [-1, 1]) add.push([c + g * z * st * 5, t(c + g * z * st * 5)]); }
    tc = tc.concat(add).sort((a, b) => a[0] - b[0]); geo.e1 = e1;
    wc = []; if (mx > e0 + tol) for (let i = 1; i <= 100; i++) { const E = e0 + (mx - e0) * i / 100; wc.push([E, wkb(E)]); }
    geo.lg = Math.min(-8, Math.max(-40, 4 * Math.floor(Math.log10(Math.max(t(e0 + .05 * (Math.max(mx, e0 + 1) - e0)), 1e-40)) / 4))); reset();
  }
  const wkb = E => QM.wkbT(x => geo.U(x) / sc(), E / sc(), geo.l - .3, geo.r + .3);
  /* Точне середнє U по комірці сітки: край бар'єра не округлюється, інакше мала T «стрибає» разом із кроком. */
  function cells(a, dx) {
    const { U, J } = geo, q = sc(); let li = null, v = 0;
    return x => { const i = Math.floor((x - a) / dx + .5); if (i !== li) { li = i; const c = a + (i - .5) * dx, p = [c, ...J.filter(z => z > c && z < c + dx), c + dx]; v = 0; for (let j = 1; j < p.length; j++) v += U((p[j] + p[j - 1]) / 2) * (p[j] - p[j - 1]); v /= dx * q; } return v; };
  }
  /* Середнє T(E) за спектром пакета. Біля вузьких резонансів вузли згущено, щоб їх не проминути. */
  function average(k) {
    const w = (S.eV ? 7 : 4.5) / (2 * S.s), m0 = S.eV ? 800 : 400, a = Math.max(1e-6, k - w), b = k + w, K = Array.from({ length: m0 + 1 }, (_, i) => a + (b - a) * i / m0), q = sc(); let n = 0;
    for (const c of geo.peaks) { const p = Math.sqrt(2 * (c - geo.UL) / q); if (p <= a || p >= b || n++ > 4) continue; K.push(p); for (let d = 1e-9; d < b - a; d *= 1.13) for (const z of [p - d, p + d]) if (z > a && z < b) K.push(z); }
    K.sort((x, y) => x - y); let s = 0, m = 0, f0 = 0, g0 = 0; K.forEach((p, i) => { const g = Math.exp(-2 * S.s * S.s * (p - k) ** 2), f = g * geo.t(p * p / 2 * q + geo.UL); if (i) { const h = (p - K[i - 1]) / 2; s += h * (f + f0); m += h * (g + g0); } f0 = f; g0 = g; }); return s / m;
  }
  function reset() {
    if (!geo) return; const q = sc(), { l, r } = geo, rt = d => Math.sqrt(2 * Math.max(0, d) / q), k = rt(S.E - geo.UL), k2 = rt(S.E - geo.UR), km = Math.max(k, rt(S.E - geo.mn), rt(geo.mx - S.E)); let x0, V, H, dt;
    if (S.eV) {
      // Прозорість буває 10⁻⁴ і менша, тому хвіст пакета на старті не має діставати бар'єра.
      x0 = l - 6.5 * S.s; V = Math.max(2 * S.s - x0, (r + 4.5 * S.s) / .8); const t = (.8 * V - x0) / k; dt = .2 / Math.max(Math.abs(S.E), S.E - geo.UL) * q;
      H = Math.max(6.5 * S.s - x0, .8 * V * Math.max(1, k2 / k) + 6.5 * S.s * Math.hypot(1, t / (2 * S.s * S.s)) + 2 * Math.max(-l, r));
    } else { x0 = l - 4 * S.s - 2; V = Math.max(26, -x0 + 2 * S.s + 4); H = 100; dt = Math.min(.02, .12 / Math.max(S.E, 1)); }
    const n = Math.min(40000, Math.max(S.eV ? 8000 : 4000, Math.ceil(2 * H * km / (S.eV ? .075 : .125)))); // щонайменше 50 вузлів на довжину хвилі
    pk = new QM.Packet1D(cells(-H, 2 * H / n), -H, H, n, dt); pk.gauss(x0, k, S.s); ball = { x: x0, d: 1 }; fin = false; Object.assign(geo, { x0, k, view: V, z: S.eV ? V / 30 : 1 });
    peak = 1 / (Math.sqrt(2 * Math.PI) * S.s); want = average(k); wkText(); for (const [a, v] of [['min', geo.UL], ['max', geo.e1], ['now', S.E]]) curve.cv.setAttribute('aria-value' + a, +v.toFixed(2)); curve.cv.setAttribute('aria-valuetext', 'E = ' + fmt(S.E, 2) + ', T = ' + pct(geo.t(S.E))); read(); main.redraw(); curve.redraw(); run();
  }
  function advance() {
    const m = Math.min(70, Math.max(1, Math.round(.28 * geo.z / (geo.k * pk.dt)))); pk.step(m); for (let i = 0; i < m; i++) { const v2 = 2 * (S.E - geo.U(ball.x)) / sc(); if (v2 > 0) { const nx = ball.x + ball.d * Math.sqrt(v2) * pk.dt; if (geo.U(nx) >= S.E) ball.d = -1; else ball.x = nx; } else ball.x -= .02 * geo.z; }
    if (geo.k * pk.t > -geo.x0 + geo.view * .8) { fin = true; }
  }
  const pct = v => (v < 1e-5 && v > 1e-9 ? (100 * v).toExponential(1).replace('-', '−') : fmt(100 * v, v < .001 && v > 1e-9 ? 4 : v < .1 ? 2 : 1)) + '\u00a0%';
  /* Квазікласика має зміст лише там, де під бар'єром є скінченна заборонена ділянка. */
  function wkText() {
    ui.wkT.hidden = !S.wk; if (!S.wk) return; let t;
    if (!wc.length) t = Math.abs(geo.UL - geo.UR) > 1e-3 ? T('Квазікласику не показано: сходинка не має другого краю, тож під нею хвиля згасає повністю.') : T('Квазікласику не показано: заборонених ділянок тут немає, і exp(−2∫κdx) = 1 за будь-якої енергії.');
    else if (S.E >= geo.mx) t = T('Квазікласику показано лише нижче вершини бар’єра: вище від неї exp(−2∫κdx) = 1, а відбиття ця формула не бачить.');
    else if (S.E <= Math.max(geo.UL, geo.UR)) t = T('Праворуч енергії не вистачає, пройти не може ніхто.');
    else { const w = wkb(S.E); t = T('За цієї енергії exp(−2∫κdx) =') + ' ' + pct(w) + ', ' + T('точна T =') + '\u00a0' + pct(geo.t(S.E)) + '. ' + T('Квазікласика годиться для плавного бар’єра, коли 2∫κdx значно більше за 1; тут') + ' 2∫κdx\u00a0=\u00a0' + fmt(-Math.log(w), 1) + '.' + (S.bar === 'dbl' ? ' ' + T('Резонансів між бар’єрами вона не бачить.') : ''); }
    ui.wkT.textContent = t;
  }
  function read() {
    if (S.kind === 'line') {
      const t = pk.prob(geo.r, 1e9), r = pk.prob(-1e9, geo.l), begun = pk.t * geo.k > -geo.x0 - 2.5 * S.s; ui.count.textContent = begun || fin ? T('Пройшло') + ' ' + pct(t) + ', ' + T('відбилося') + ' ' + pct(r) + (fin && 1 - t - r > Math.min(.003, .1 * t + 1e-6) ? ', ' + T('ще всередині') + ' ' + pct(1 - t - r) : '') : T('Пакет летить до бар’єра');
      ui.why.textContent = T('Для цього пакета формула T(E) дає') + ' ' + pct(want) + '. ' + (S.E < geo.mx ? T('Класична кулька з такою енергією завжди відскакує.') : S.E < geo.UR ? T('Праворуч енергії не вистачає, пройти не може ніхто.') : T('Класична кулька з такою енергією завжди пролітає.'));
    } else {
      const F = S.d ** 2 / S.lam / S.L; ui.count.textContent = S.scene === 'wall' ? T('Пройшло') + ' ' + pct(wv.pass) : S.scene === 'one' ? T('Дифракція на щілині') : T('Інтерференція від двох щілин');
      ui.why.textContent = S.scene === 'wall' ? T('Для цього пакета формула T(E) дає') + ' ' + pct(wv.want) + '. ' + (S.ur > 1 ? T('Стінка вища за енергію хвилі. Стоншіть її, і крізь неї пройде більше.') : T('Стінка нижча за енергію хвилі, але частина все одно відбивається.')) : S.scene === 'one' ? T('Перший нуль при sin θ = λ/w =') + ' ' + (S.lam < S.w ? fmt(S.lam / S.w, 2) + '. ' + T('Вужча щілина дає ширшу пляму.') : T('більше за 1, тож нуля немає: щілина світить на всі боки.')) : T('Число Френеля') + ' d²/λL = ' + fmt(F, 2) + '. ' + (S.lam < S.d ? T('Перша смуга за формулою sin θ = λ/d:') + ' y = ' + fmt(S.L * S.lam / Math.sqrt(S.d ** 2 - S.lam ** 2), 2) + ', ' + T('за точною різницею шляхів:') + ' y = ' + fmt(S.lam / 2 * Math.sqrt(1 + S.L ** 2 / ((S.d ** 2 - S.lam ** 2) / 4)), 2) + '. ' + T('Що ближче екран, то більша розбіжність.') : '');
    }
  }
  function drawMain(sh, g, c) {
    if (!pk) return; const top = Math.max(geo.mx, S.E, geo.UL + 1), sp = top - Math.min(geo.mn, geo.UL), V = geo.view; sh.view(-V, V, geo.mn - .12 * sp, S.E + Math.max(1.05 * sp, 1.25 * (top - S.E))); sh.axes('x', 'U');
    sh.clip(() => {
      const xs = [], d = [], q = [], i0 = Math.max(0, Math.floor((-pk.a - V) / pk.dx)), i1 = pk.n - i0, H = sh.Y(sh.y0) - sh.Y(sh.y1), rho = i => pk.re[i] ** 2 + pk.im[i] ** 2, m = Math.max(2, Math.floor((i1 - i0) / 1600)), put = i => { xs.push(pk.a + i * pk.dx); d.push(rho(i)); q.push(pk.re[i]); };
      // Густа сітка: з кожної групи вузлів беремо найменше й найбільше, щоб смуги не «мерехтіли».
      for (let i = i0; i < i1; i += m) { if (m < 6) { put(i); continue; } let a = i, b = i; for (let j = i; j < Math.min(i1, i + m); j++) { if (rho(j) < rho(a)) a = j; if (rho(j) > rho(b)) b = j; } put(Math.min(a, b)); if (a !== b) put(Math.max(a, b)); }
      const jx = [], jy = []; let pu = null; const st = 2 * V / 1600; for (let i = 0; i <= 1600; i++) { const x = -V + i * st, u = geo.U(x); if (pu !== null && Math.abs(u - pu) > .08 * sp) { jx.push(x - st / 2, x - st / 2); jy.push(pu, u); } jx.push(x); jy.push(u); pu = u; }
      const b = sh.Y(sh.y0); g.fillStyle = QM.alpha(c.pencil, .2); g.beginPath(); g.moveTo(sh.X(-V), b); jx.forEach((x, i) => g.lineTo(sh.X(x), sh.Y(jy[i]))); g.lineTo(sh.X(V), b); g.fill(); sh.line(jx, jy, { color: c.ink, width: 2.6 });
      g.strokeStyle = c.lvl; g.lineWidth = 1.5; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(0, sh.Y(S.E)); g.lineTo(sh.w, sh.Y(S.E)); g.stroke(); g.setLineDash([]);
      if (S.re) sh.wave(xs, q, S.E, .2 * H / Math.sqrt(peak), { fill: false, width: 1.2 }); sh.wave(xs, d, S.E, .3 * H / peak, { color: c.pos, width: 2.4 });
      g.beginPath(); g.arc(sh.X(ball.x), sh.Y(S.E), 8 * sh.k, 0, 7); g.fillStyle = c.margin; g.fill(); g.strokeStyle = c.paper; g.lineWidth = 2; g.stroke();
      if (ball.x > -V && ball.x < V) sh.tag(T('кулька'), Math.max(sh.X(-V) + 28 * sh.k, Math.min(sh.X(V) - 28 * sh.k, sh.X(ball.x))), sh.Y(S.E) + 20 * sh.k, { size: 12, align: 'center', color: c.margin });
    });
    sh.tag('E', sh.X(V) + 6 * sh.k, sh.Y(S.E), { math: true, size: 16, color: c.lvl }); if (S.eV) sh.tag(T('x у нм, U в еВ'), sh.X(-V) + 10, sh.pad.t + 12 * sh.k, { size: 12, color: c.soft });
  }
  function drawCurve(sh, g, c) {
    if (!tc.length) return; const lg = S.log, lo = geo.lg, f = v => (lg ? Math.max(lo, Math.log10(Math.max(v, 1e-99))) : v); sh.view(geo.UL, geo.e1, lg ? lo : 0, lg ? -lo / 20 : 1.08); sh.axes('E', lg ? 'lg T' : 'T');
    sh.clip(() => {
      if (geo.mx > geo.UL && geo.mx < geo.e1) { g.strokeStyle = c.pencil; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(sh.X(geo.mx), 0); g.lineTo(sh.X(geo.mx), sh.h); g.stroke(); g.setLineDash([]); }
      g.fillStyle = QM.alpha(c.pos, .2); g.beginPath(); g.moveTo(sh.X(geo.UL), sh.Y(sh.y0)); for (let i = 0; i <= 300; i++) { const E = geo.UL + (geo.e1 - geo.UL) * i / 300, k = Math.sqrt(2 * (E - geo.UL) / sc()); g.lineTo(sh.X(E), sh.Y(sh.y0 + .55 * (sh.y1 - sh.y0) * Math.exp(-2 * S.s ** 2 * (k - geo.k) ** 2))); } g.lineTo(sh.X(geo.e1), sh.Y(sh.y0)); g.fill();
      sh.line(tc.map(p => p[0]), tc.map(p => f(p[1])), { color: c.ink, width: 2.4 }); if (S.wk && wc.length) sh.line(wc.map(p => p[0]), wc.map(p => f(p[1])), { color: c.margin, width: 2.2, dash: [9, 6] }); if (geo.mx > geo.UL && geo.mx < geo.e1) sh.tag('U', maxX(sh, f), lg ? sh.h - (sh.pad.b + 16) * sh.k : sh.pad.t + 12, { math: true, size: 14, sub: 'max' });
      const t = geo.t(S.E), x = sh.X(S.E), y = sh.Y(f(t)); g.strokeStyle = c.lvl; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, sh.h); g.stroke(); g.beginPath(); g.arc(x, y, 7 * sh.k, 0, 7); g.fillStyle = c.lvl; g.fill(); g.strokeStyle = c.paper; g.lineWidth = 2; g.stroke(); const right = x > sh.w * .7; sh.tag('T = ' + pct(t), x + (right ? -14 : 14), Math.max(sh.pad.t + 34, Math.min(sh.h - 50, y)), { size: 14, align: right ? 'right' : 'left' });
      if (S.wk && wc.length) wkLabel(sh, c, f, x, Math.max(sh.pad.t + 34, Math.min(sh.h - 50, y)), right);
    }); if (S.eV) sh.tag(T('E в еВ'), sh.w - sh.pad.r - 8, sh.h - sh.pad.b * sh.k - 12 * sh.k, { size: 12, color: c.soft, align: 'right' });
  }

  /* Підпис вершини: праворуч від риски, а якщо там проходить крива, то ліворуч. */
  const maxX = (sh, f) => { const x = sh.X(geo.mx), k = sh.k; return !S.log && x - 48 * k > sh.X(sh.x0) && tc.some(p => sh.X(p[0]) > x + 4 && sh.X(p[0]) < x + 46 * k && sh.Y(f(p[1])) < sh.pad.t + 28 * k) ? x - 48 * k : x + 6; };
  /* Підпис пунктиру: біля кривої, але не на інших підписах і не на самій T(E). */
  function wkLabel(sh, c, f, x, y, right) {
    const g = sh.g, s = 'exp(−2∫κdx)', k = sh.k; g.font = sh.font(13); const w = g.measureText(s).width + 10, h = 22 * k, busy = [right ? [x - 150 * k, y - h, x + 8, y + h] : [x - 8, y - h, x + 150 * k, y + h], [x - 4, 0, x + 4, sh.h], [sh.X(geo.mx) - 4, 0, sh.X(geo.mx) + 4, sh.h], S.log ? [sh.X(geo.mx), sh.h - (sh.pad.b + 34) * k, sh.X(geo.mx) + 52 * k, sh.h] : [maxX(sh, f) - 6, 0, maxX(sh, f) + 46 * k, sh.pad.t + 30 * k]], L = sh.X(sh.x0), R = sh.w - sh.pad.r, B = sh.h - sh.pad.b * k;
    const pts = tc.map(p => [sh.X(p[0]), sh.Y(f(p[1]))]).concat(wc.map(p => [sh.X(p[0]), sh.Y(f(p[1]))])); let best = null;
    for (let i = 4; i < wc.length; i += 4) for (const d of [16, 30, 48, 70]) for (const [a, b] of [[8, -d], [-w - 4, -d], [8, d], [-w - 4, d]]) { const X = sh.X(wc[i][0]) + a, Y = sh.Y(f(wc[i][1])) + b * k; if (X < L + 4 || X + w > R || Y < sh.pad.t + 12 || Y > B - 12 * k) continue; if (busy.some(q => X < q[2] && X + w > q[0] && Y - h / 2 < q[3] && Y + h / 2 > q[1])) continue; const hit = pts.filter(p => p[0] > X - 4 && p[0] < X + w && Math.abs(p[1] - Y) < h / 2).length, v = hit * 5 + d; if (!best || v < best[0]) best = [v, X, Y]; }
    // На вузькому екрані вільного місця немає: ставимо ліворуч від пунктиру на пів висоти.
    if (!best) { const m = (sh.y0 + sh.y1) / 2, q = wc.find(p => f(p[1]) > m) || wc[wc.length - 1]; best = [0, Math.max(L + 4, sh.X(q[0]) - w - 4), sh.Y(m)]; }
    sh.tag(s, best[1], best[2], { size: 13, color: c.margin });
  }

  /* ---- Площина ---- */
  const NX = 512, NY = 320, h = .08; let wv = null, img = null, ic = null;
  /* Прозорість стінки, усереднена за спектром пакета (σ = 2.2 уздовж x). */
  function spec(k, E) { const M = QM.mesh(x => (x > 0 && x < S.th ? S.ur * E : 0), QM.makeNodes(-.1, S.th + .1, 60, [0, S.th])); let a = 0, b = 0; for (let i = -60; i <= 60; i++) { const q = k + i / 60 * 4 / 4.4, w = Math.exp(-2 * 2.2 ** 2 * (q - k) ** 2); if (q <= .05) continue; a += w * QM.transmission(M, (1 - Math.cos(q * h)) / h ** 2, 0, 0); b += w; } return a / b; }
  function build2() {
    const k = 2 * Math.PI / S.lam, E = (1 - Math.cos(k * h)) / h ** 2, tk = .4, w = wv && wv.w || new QM.Wave2D(NX, NY, h), s = S.w / 2, d = S.d / 2;
    const U = S.scene === 'wall' ? x => (x > 0 && x < S.th ? S.ur * E : 0) : S.scene === 'one' ? (x, y) => (x > 0 && x < tk && Math.abs(y) > s ? 6 * E : 0) : (x, y) => (x > 0 && x < tk && Math.abs(Math.abs(y) - d) > s ? 6 * E : 0);
    w.setV(U); w.absorb(34); w.gauss(-7.2, 0, k, 2.2, 5); wv = { w, k, E, scr: new Float64Array(NY), pass: 0, want: S.scene === 'wall' ? spec(k, E) : 0, a: Math.sqrt(1 / (2 * Math.PI * 2.2 * 5)), n0: w.norm() }; fin = false; read(); plane.redraw(); run();
  }
  function advance2() {
    const w = wv.w, m = 9; for (let q = 0; q < 3; q++) { w.step(m / 3); const i = Math.min(NX - 36, Math.round((S.L - w.x0) / h)); for (let j = 0; j < NY; j++) { const o = j * NX + i; wv.scr[j] += w.re[o] ** 2 + w.im[o] ** 2; } }
    if (S.scene === 'wall') { const i0 = Math.ceil((S.th - w.x0) / h) + 1; let s = 0; for (let j = 0; j < NY; j++) for (let i = i0; i < NX; i++) { const o = j * NX + i; s += w.re[o] ** 2 + w.im[o] ** 2; } wv.pass = Math.max(wv.pass, s * h * h / wv.n0); }
    if (w.t * wv.k > 7.2 + (S.scene === 'wall' ? 16 : S.L * 1.25 + 9)) fin = true;
  }
  function drawPlane(sh, g, c) {
    if (!wv) return; const w = wv.w, xa = w.x0, xb = xa + NX * h, W = sh.w - sh.pad.l * sh.k - sh.pad.r, H = sh.h - sh.pad.t - sh.pad.b * sh.k, hy = (xb - xa) * H / W / 2; sh.view(xa, xb, -hy, hy);
    if (!ic) { ic = document.createElement('canvas'); ic.width = NX; ic.height = NY; img = ic.getContext('2d').createImageData(NX, NY); }
    const rgb = z => { const v = parseInt(z.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, P = rgb(c.pos), M = rgb(c.neg), I = rgb(c.lvl), D = img.data, re = S.look === 're', a = wv.a; let q = 0;
    for (let j = NY - 1; j >= 0; j--) for (let i = 0, o = j * NX; i < NX; i++, o++, q += 4) { const r = w.re[o], m = w.im[o]; let k, A; if (re) { k = r > 0 ? P : M; A = Math.abs(r) / a * 1.6; } else { k = I; A = Math.sqrt(r * r + m * m) / a * 1.4; } D[q] = k[0]; D[q + 1] = k[1]; D[q + 2] = k[2]; D[q + 3] = A > 1 ? 255 : 255 * A; }
    ic.getContext('2d').putImageData(img, 0, 0); sh.axes('x', 'y');
    sh.clip(() => {
      g.drawImage(ic, sh.X(xa), sh.Y(NY * h / 2), sh.X(xb) - sh.X(xa), sh.Y(-NY * h / 2) - sh.Y(NY * h / 2)); g.fillStyle = c.ink; const rect = (y0, y1, x1) => g.fillRect(sh.X(0), sh.Y(y1), sh.X(x1) - sh.X(0), sh.Y(y0) - sh.Y(y1)), s = S.w / 2, d = S.d / 2;
      if (S.scene === 'wall') { g.globalAlpha = Math.min(.85, .25 + .3 * S.ur); rect(-hy, hy, S.th); g.globalAlpha = 1; } else if (S.scene === 'one') { rect(s, hy, .4); rect(-hy, -s, .4); } else { rect(d + s, hy, .4); rect(-hy, -d - s, .4); if (d > s) rect(-d + s, d - s, .4); }
      if (S.scene !== 'wall') {
        const x = sh.X(S.L); g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, sh.h); g.stroke(); let m = 1e-9; const pad = 36; for (let j = pad; j < NY - pad; j++) m = Math.max(m, wv.scr[j]); const wd = Math.max(40, Math.min(110, sh.X(xb) - x - 12)), th = [];
        g.strokeStyle = c.lvl; g.fillStyle = QM.alpha(c.lvl, .25); g.lineWidth = 2.4; if (m > 1e-6 * a * a) { g.beginPath(); for (let j = pad; j < NY - pad; j++) g.lineTo(x + wd * wv.scr[j] / m, sh.Y(w.Y(j))); g.stroke(); g.lineTo(x, sh.Y(w.Y(NY - pad))); g.lineTo(x, sh.Y(w.Y(pad))); g.fill(); }
        if (S.scene === 'two') for (let n = 0; n * S.lam / S.d < .9; n++) { const z = n * S.lam / S.d, y = S.L * z / Math.sqrt(1 - z * z); th.push(y); if (n) th.push(-y); } else if (S.lam < S.w) { const z = S.lam / S.w, y = S.L * z / Math.sqrt(1 - z * z); th.push(y, -y); }
        g.strokeStyle = c.margin; g.lineWidth = 2.5; for (const y of th) if (Math.abs(y) < 10.2) { g.beginPath(); g.moveTo(x - 12, sh.Y(y)); g.lineTo(x, sh.Y(y)); g.stroke(); } sh.tag(T('екран'), x - 6, sh.pad.t + 14, { size: 13, align: 'right' });
      }
    });
  }

  /* ---- Рух ---- */
  let lt = 0, fr = 0; function tick() {
    raf = 0; if (!on || !box_.classList.contains('on')) return; if (fin) { read(); on = false; label(); return; }
    if (S.kind === 'line') { advance(); main.redraw(); } else { advance2(); plane.redraw(); } if (++fr % 6 === 0) read(); raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf && on && !fin) raf = requestAnimationFrame(tick); } const label = () => { ui.play.textContent = fin ? T('Пустити ще раз') : on ? T('Зупинити') : T('Пустити'); };
  function restart() { on = !QM.still(); if (S.kind === 'line') build(); else build2(); label(); }

  function useBar(id) { const b = BAR.find(q => q.id === id); S.bar = id; S.src = b.src; S.P = {}; S.RG = {}; for (const k in b.p) { S.RG[k] = b.p[k]; S.P[k] = b.p[k][0]; } comp = QM.compile(S.src); }
  const note = s => el('p', { class: 'note' }, s);
  function sync(text = true) {
    const L = S.kind === 'line'; ui.kind.set(S.kind); ui.lineT.hidden = !L; ui.planeT.hidden = L; ui.sheetL.hidden = !L; ui.sheetC.hidden = !L; ui.sheetP.hidden = L; ui.bar.set(S.bar); ui.E.set(S.E); ui.s.set(S.s); ui.re.checked = S.re; ui.log.checked = S.log; ui.wk.checked = S.wk; ui.units.set(S.eV ? 1 : 0);
    if (text) { ui.f.value = S.src; ui.err.textContent = ''; ui.f.setAttribute('aria-invalid', 'false'); } math(ui.tex, comp, 'U'); const N = (BAR.find(q => q.id === S.bar) || {}).n || {}; ui.par.replaceChildren(...comp.params.flatMap(k => { const r = S.RG[k] || QM.defaultParam(k); return [slider({ label: el('span', null, sym(k), N[k] && el('small', null, T(N[k]) + (S.eV ? ' (' + T(k === 'U0' ? 'еВ' : 'нм') + ')' : ''))), name: k, value: S.P[k], min: r[1], max: Math.max(r[2], S.P[k]), step: r[3], hardMax: 200, on: v => { S.P[k] = v; restart(); } }).root]; }));
    ui.scene.set(S.scene); ui.look.set(S.look); for (const k of ['lam', 'd', 'w', 'L', 'ur', 'th']) ui[k].set(S[k]); const W = S.scene === 'wall'; ui.d.root.hidden = S.scene !== 'two'; ui.w.root.hidden = W; ui.scrNote.hidden = W; ui.L.root.hidden = W; ui.ur.root.hidden = !W; ui.th.root.hidden = !W;
  }
  function init(box) {
    box_ = box; const a = el('canvas', { role: 'img', 'aria-label': T('Хвильовий пакет і бар’єр') }), b = el('canvas', { role: 'slider', tabindex: 0, 'aria-label': T('Коефіцієнт проходження T(E). Стрілки змінюють енергію') }), p = el('canvas', { role: 'img', 'aria-label': T('Хвиля на площині') });
    ui.count = el('div', { class: 'count' }); ui.why = el('p', { class: 'why' }); ui.play = btn('', () => { if (fin) { restart(); on = true; label(); run(); return; } on = !on; label(); run(); }, 'main');
    ui.kind = seg([['line', T('Бар’єр на прямій')], ['plane', T('Хвиля на площині')]], S.kind, v => { S.kind = v; sync(); restart(); }, T('Дослід')); ui.bar = seg(BAR.map(q => [q.id, T(q.name), shapePic(q.src, q.p, 6)]), S.bar, v => { useBar(v); sync(); restart(); }, T('Форма бар’єра'), 'cards'); ui.tex = el('div', { class: 'tex' });
    ui.f = el('input', { class: 'field', id: 'fb', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', oninput: () => { const c = QM.compile(ui.f.value); ui.err.textContent = c.error || ''; ui.f.setAttribute('aria-invalid', String(!!c.error)); if (c.error) return; comp = c; S.src = ui.f.value; const q = BAR.find(z => z.src === S.src); S.bar = q ? q.id : 'own'; const P = {}; for (const k of c.params) { S.RG[k] = S.RG[k] || QM.defaultParam(k); P[k] = S.P[k] === undefined ? S.RG[k][0] : S.P[k]; } S.P = P; sync(false); restart(); } }); ui.err = el('p', { class: 'err', 'aria-live': 'polite' }); ui.par = el('div', { class: 'group' });
    ui.E = slider({ label: T('Енергія пакета E'), value: S.E, min: .1, max: 15, step: .05, hardMax: 60, on: v => { S.E = v; restart(); } }); ui.s = slider({ label: T('Ширина пакета σ'), value: S.s, min: 1, max: 8, step: .1, on: v => { S.s = v; restart(); } }); ui.re = el('input', { type: 'checkbox', onchange: () => { S.re = ui.re.checked; main.redraw(); } }); ui.log = el('input', { type: 'checkbox', onchange: () => { S.log = ui.log.checked; curve.redraw(); } }); ui.wk = el('input', { type: 'checkbox', onchange: () => { S.wk = ui.wk.checked; wkText(); curve.redraw(); } }); ui.wkT = el('p', { class: 'cap', 'aria-live': 'polite' });
    ui.units = seg([[0, 'ħ = m = 1'], [1, T('електрон, еВ і нм')]], 0, v => { S.eV = !!+v; sync(); restart(); }, T('Одиниці'));
    ui.lineT = el('div', { class: 'group' }, ui.bar.root, el('div', { class: 'formula' }, el('label', { for: 'fb' }, sym('U'), '(', sym('x'), ') ='), ui.f), ui.err, ui.tex, ui.par, ui.E.root, note(T('Середня енергія. У пакеті є й трохи більші, і трохи менші.')), ui.s.root, note(T('Що ширший пакет, то точніше визначена його енергія.')), el('label', { class: 'check' }, ui.re, T('Показати Re Ψ')), el('label', { class: 'check' }, ui.log, T('T(E) у логарифмічній шкалі')), el('label', { class: 'check' }, ui.wk, T('Квазікласика на графіку T(E)')), ui.units.root, note(T('Числа на повзунках лишаються ті самі, змінюється їхній зміст: еВ для енергій, нм для відстаней.')));
    ui.scene = seg([['wall', T('Стінка')], ['one', T('Одна щілина')], ['two', T('Дві щілини')]], S.scene, v => { S.scene = v; sync(); restart(); }, T('Перешкода')); ui.look = seg([['re', 'Re Ψ'], ['rho', '|Ψ|']], S.look, v => { S.look = v; plane.redraw(); }, T('Що показати')); const mk = (k, label, min, max, step, hint) => { ui[k] = slider({ label, value: S[k], min, max, step, on: v => { S[k] = v; restart(); } }); return [ui[k].root, note(hint)]; };
    ui.planeT = el('div', { class: 'group' }, ui.scene.root, ...mk('lam', T('Довжина хвилі λ'), .7, 2.5, .05, T('Що коротша хвиля, то більша енергія частинки.')), ...mk('d', T('Відстань між щілинами d'), 1.5, 9, .1, T('Що далі щілини одна від одної, то тісніші смуги.')), ...mk('w', T('Ширина щілини w'), .3, 5, .1, T('Що вужча щілина, то ширше розходиться хвиля.')), ...mk('L', T('Відстань до екрана L'), 3, 21, .5, T('Що далі екран, то ширша картина на ньому.')), ...mk('ur', T('Висота стінки U₀/E'), .3, 3, .05, T('Якщо більше за 1, класична частинка не пройде.')), ...mk('th', T('Товщина стінки'), .08, 1.5, .04, T('Крізь високу стінку T спадає з товщиною як експонента.')), ui.look.root, ui.scrNote = el('p', null, T('Зелена крива праворуч: скільки ймовірності прийшло в кожну точку екрана. Червоні риски: передбачення формули.')));
    ui.sheetL = el('div', { class: 'sheet mid' }, a); ui.sheetC = el('figure', null, el('div', { class: 'sheet small' }, b), el('figcaption', null, T('T(E): частка, що проходить. Тягніть зелену лінію, щоб змінити енергію. Фіолетовий горб: які енергії є в пакеті.')), ui.wkT); ui.sheetP = el('div', { class: 'sheet plane' }, p);
    box.append(el('div', { class: 'bench' }, el('div', { class: 'sheets' }, el('div', { class: 'readout', 'aria-live': 'off' }, ui.count, ui.why), ui.sheetL, ui.sheetP, el('div', { class: 'row' }, ui.play, btn(T('Спочатку'), restart)), ui.sheetC), el('div', { class: 'tools' }, group(T('Дослід'), ui.kind.root, ui.lineT, ui.planeT), el('div', { class: 'row' }, btn(T('Зберегти PNG'), () => (S.kind === 'line' ? main : plane).png('tuneliuvannia.png')), btn(T('Зберегти CSV'), csv)))));
    main = new Sheet(a, drawMain, { r: 28 }); curve = new Sheet(b, drawCurve); plane = new Sheet(p, drawPlane); const toE = v => { S.E = Math.round(Math.max(geo.UL + .05, Math.min(geo.e1, v)) * 100) / 100; ui.E.set(S.E); on = false; reset(); }, setE = e => toE(curve.ix(curve.pos(e)[0])), go = () => { on = !QM.still(); label(); run(); }; drag(b, { start: setE, move: setE, end: go });
    b.addEventListener('keydown', e => { const d = { ArrowLeft: -.05, ArrowDown: -.05, ArrowRight: .05, ArrowUp: .05, PageDown: -.5, PageUp: .5 }[e.key]; if (!d || comp.error) return; e.preventDefault(); toE(S.E + d); go(); });
    useBar('rect'); inited = true; sync(); restart();
  }
  function csv() { const wk = S.wk && wc.length, L = S.kind === 'line' ? ['E' + (S.eV ? ', ' + T('еВ') : '') + ';T' + (wk ? ';exp(−2∫κdx)' : ''), ...tc.map(p => p[0].toPrecision(8) + ';' + p[1].toPrecision(8) + (wk ? ';' + (p[0] >= wc[0][0] && p[0] < geo.mx ? wkb(p[0]).toPrecision(8) : '') : ''))] : ['y;' + T('інтенсивність'), ...Array.from(wv.scr, (v, j) => wv.w.Y(j).toFixed(3) + ';' + v.toPrecision(6))]; save('tuneliuvannia.csv', QM.csvText(L), 'text/csv'); }
  function get() { if (S.kind === 'plane') return { k: 'plane', sc: S.scene, l: S.lam, d: S.d, w: S.w, L: S.L, u: S.ur, t: S.th, v: S.look }; const o = { k: 'line', f: S.src, E: S.E, s: S.s }; if (S.re) o.re = 1; if (S.log) o.lg = 1; if (S.wk) o.wk = 1; if (S.eV) o.ev = 1; for (const k in S.P) o['p_' + k] = S.P[k]; return o; }
  function set(o) {
    const num = (v, d, a, b) => { const n = parseFloat(v); return isFinite(n) ? Math.min(b, Math.max(a, n)) : d; }; S.kind = o.k === 'plane' ? 'plane' : 'line'; if (S.kind === 'plane') { S.scene = ['wall', 'one', 'two'].includes(o.sc) ? o.sc : 'two'; S.lam = num(o.l, 1, .5, 3); S.d = num(o.d, 5, 1, 10); S.w = num(o.w, 1.2, .2, 6); S.L = num(o.L, 18, 2, 21); S.ur = num(o.u, 1.1, .1, 5); S.th = num(o.t, .4, .08, 3); S.look = o.v === 'rho' ? 'rho' : 're'; }
    else { if (o.f) { const c = QM.compile(o.f); if (c.error) QM.toast(T('Формулу з посилання не вдалося прочитати')); else { const b = BAR.find(q => q.src === o.f); if (b) useBar(b.id); else { S.bar = 'own'; S.src = o.f; comp = c; S.P = {}; S.RG = {}; } for (const k of c.params) { S.RG[k] = S.RG[k] || QM.defaultParam(k); S.P[k] = num(o['p_' + k], S.P[k] === undefined ? S.RG[k][0] : S.P[k], -200, 200); } } } S.E = num(o.E, 3, .05, 60); S.s = num(o.s, 4, .5, 12); S.re = !!o.re; S.log = !!o.lg; S.wk = !!o.wk; S.eV = !!o.ev; } sync(); restart();
  }
  const redraw = () => { main.redraw(); curve.redraw(); plane.redraw(); };
  QM.tabs.tunnel = { name: 'Тунелювання', presets: BAR, init, get, set, show: () => { if (inited) { redraw(); run(); } }, redraw, shot: () => { const z = S.kind === 'line' ? curve : plane; z.paint(); return z.cv.toDataURL('image/png'); }, result: () => ({ S, T: pk && pk.prob(geo.r, 1e9), R: pk && pk.prob(-1e9, geo.l), want, fin, wv, geo, wc, Tof: E => geo.t(E), wkb: E => wkb(E), pk, finish: () => { while (!fin) (S.kind === 'line' ? advance : advance2)(); read(); redraw(); } }) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
