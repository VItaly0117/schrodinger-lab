/* Вкладка «Стани»: будь-який одновимірний потенціал → рівні та ψ. */
(function (root) {
  'use strict';
  const QM = root.QM, T = QM.T, { el, fmt, fmtE, plural, sym, slider, seg, shapePic, math, group, btn, save, Sheet, drag, nice } = QM;
  const HB = 0.0761996; // ħ²/mₑ, еВ·нм²
  const S = { src: '', shape: 'box', P: {}, R: {}, X: 5, wall: false, wallX: null, mode: 'psi', drawn: null, E: null, sel: [0, 1], eV: false, focus: -1, look: '', par: '', table: false, file: false, bands: false, re: false, quiz: false };
  let res = null, ui = {}, sheet, mapSheet, scanSheet, old = null, comp = null, view = null, tm = { on: true, t: 0, last: 0, raf: 0, speed: 1 }, bandList = [];
  const PTS = 241;
  /* Перо самописця: спершу U(x), потім рівні, потім ψ. За зміни форми — лише рівні та ψ. */
  let pen1 = 1, pen2 = 1, gr = 1, gf = 0; const part = (u, a, b) => { const v = Math.max(0, Math.min(1, (u - a) / (b - a))); return v * v * (3 - 2 * v); };
  const drawn = () => { cancelAnimationFrame(gf); pen1 = pen2 = gr = 1; };
  function trace(ms, from_) { drawn(); if (QM.still()) return; const t0 = performance.now(), go = t => { const u = from_ + (1 - from_) * Math.min(1, Math.max(0, (t - t0) / ms)); pen1 = part(u, 0, .5); pen2 = part(u, .35, .7); gr = part(u, .55, 1); sheet.redraw(); if (u < 1) gf = requestAnimationFrame(go); }; go(t0); }

  const sc = () => (S.eV ? HB : 1);
  const ready = () => (S.drawn ? null : QM.shapes.find(s => s.id === S.shape)), memo = {}, val = e => (memo[e] = memo[e] || QM.compile(e, []).fn)(S.P);
  const from = () => { const p = ready(); return p && p.from !== undefined ? p.from : -S.X; };
  /* Рахуємо не лише на видимому аркуші: готова яма мусить уміститися вся, інакше край U і число рівнів будуть хибні. */
  function dom() {
    const p = ready(), a = from(), b = S.X; if (!p) return [a, b];
    const z = p.size ? val(p.size) + .5 : 0; return p.tail ? [Math.min(a, val(p.tail[0])), Math.max(b, val(p.tail[1]))] : [Math.min(a, -z), Math.max(b, z)];
  }
  function potential() {
    if (S.drawn) { const a = -S.X, h = 2 * S.X / (PTS - 1), D = S.drawn; return x => { const u = Math.min(PTS - 1 - 1e-9, Math.max(0, (x - a) / h)), i = u | 0; return D[i] + (D[i + 1] - D[i]) * (u - i); }; }
    const v = Object.assign({}, S.P), f = comp.fn; return x => { v.x = x; return f(v); };
  }
  /* Стінка: число від користувача або край ями з опису форми. */
  function wallPos() {
    if (!S.wall) return null;
    if (S.wallX !== null) return Math.max(from(), Math.min(S.X - Math.min(.1, S.X / 20), S.wallX));
    const p = ready(); if (p && p.wall) return Math.max(dom()[0], val(p.wall));
    const U = potential(), e = U(from() + 1e-6); let lo = 0; for (let i = 0; i <= 200; i++) lo = Math.min(lo, U(-S.X + S.X * i / 100) - e);
    for (let i = 0; i <= 400; i++) { const x = from() + (S.X - from()) * i / 400; if (U(x) - e < lo * 0.05 - 1e-9) return x; }
    return 0;
  }

  /* Розв'язок для поточних S.P: ним користуються і головний графік, і графік від параметра. */
  function compute(o) {
    const U = potential(), k = sc(), [a, b] = dom(), w = wallPos(), opt = Object.assign({ wallAt: w }, o); opt.n = Math.min(1600, Math.round(o.n * (b - a) / (S.X - from())));
    if (S.drawn) opt.breaks = Array.from({ length: 60 }, (_, i) => a + (b - a) * (i + 1) / 61);
    const r = QM.solve1D(x => U(x) / k, a, b, opt), d = 0.01 * (b - a), rise = (x, s) => { const g = (U(x - s * d) - U(x)) / d, m = x - s * (b - a) / 4, q = (U(m - s * d) - U(m)) / d; return U(x) === Infinity || g < 0 && g < .55 * q; };
    r.wall = w; r.E = r.E.map(e => e * k); r.umin *= k; r.top = r.hard ? (r.E.length ? r.E[Math.min(8, r.E.length - 1)] : r.umin + 1) : r.top * k;
    // Нахил на краю не слабшає — U росте далі й рівнів нескінченно багато; −1/|x| так не проходить.
    r.grows = r.hard || (w !== null || rise(a, -1)) && rise(b, 1) && r.top > r.umin + 1e-9;
    r.sing = [0, w === null ? 0 : w].some(x => x >= (w === null ? a : w) && (w === null || x > w) && !(U(x + 1e-9 * (b - a)) > -1e5 * k));
    return r;
  }
  const withP = (P, f) => { const o = S.P; S.P = Object.assign({}, o, P); try { return f(); } finally { S.P = o; } };
  function solve(fast) {
    if (!S.drawn && comp.error) return;
    const k = sc(), g = res && res.grows; res = compute({ max: 40, n: fast ? 500 : 700 }); if (g !== res.grows && S.look === 'graph' && !S.quiz) look();
    S.sel = S.sel.filter(i => i < res.E.length); if (!S.sel.length) S.sel = res.E.length > 1 ? [0, 1] : res.E.length ? [0] : [];
    if (S.focus >= res.E.length) S.focus = -1;
    bandList = [];
    if (S.bands && S.shape === 'row' && !S.drawn) {
      const p = S.P.a + S.P.b, M = QM.mesh(x => (Math.abs(x) < S.P.a / 2 ? -S.P.U0 / k : 0), QM.makeNodes(-p / 2, p / 2, 120, [-S.P.a / 2, S.P.a / 2]));
      bandList = QM.bands(M, -S.P.U0 / k + 1e-6, 0, 1200).map(z => z.map(e => e * k));
    }
    scale(); readout(); sheet.redraw(); if (S.look && !S.quiz) lookSheet().redraw(); values(fast);
  }

  /* Межі по енергії змінюються сходинками, щоб рівні не «пливли» разом із повзунком. */
  function scale(force) {
    if (drawing && !force) return;
    let lo = res.umin, hi = res.top; if (old && !S.quiz) { lo = Math.min(lo, old.res.umin); if (!old.res.grows) hi = Math.max(hi, Math.min(old.res.top, lo + 3 * (hi - lo))); }
    if (res.grows || res.E.length > 12) { const n = Math.min(res.E.length, 9); hi = Math.min(hi, res.E[n - 1] + (n > 1 ? res.E[n - 1] - res.E[n - 2] : 1)); }
    // Крута гілка Морзе йде далеко вгору: показуємо лише її початок, інакше рівні стиснуться в смужку.
    const U = potential(), q = ready(), cap = q && q.tail ? lo + 2.2 * (hi - lo) : Infinity; if (!res.grows) for (let i = 0; i <= 60; i++) hi = Math.min(cap, Math.max(hi, Math.min(U(from() + (S.X - from()) * i / 60), lo + 3 * Math.max(hi - lo, 1e-6))));
    let span = Math.max(hi - lo, 0.5 * sc()); const st = nice(span, 4);
    view = { y0: Math.floor((lo - 0.05 * span) / st) * st, y1: Math.ceil((hi + 0.12 * span) / st) * st };
    if (S.E === null || S.E < view.y0 || S.E > view.y1) S.E = lo + 0.45 * (hi - lo);
  }

  /* Надто тісні рівні: разом їхні ψ зливаються в пляму, тож показуємо обрану. */
  const dense = () => { const h = sheet.h || 500; let n = 0; for (let i = 1; i < res.E.length && res.E[i] < view.y1; i++) if ((res.E[i] - res.E[i - 1]) / (view.y1 - view.y0) * h < 9) n++; return n > 2; };
  const visible = () => res.E.filter(e => e < view.y1).length;
  function readout() {
    const n = res.total, shown = res.E.length;
    if (res.grows) ui.count.textContent = T('Рівнів нескінченно багато');
    else ui.count.textContent = n ? n + ' ' + plural(n, T('рівень'), T('рівні'), T('рівнів')) : T('Жодного рівня');
    let why = '';
    if (res.grows) why = T('Яма не має верхнього краю, тому показано найнижчі рівні.');
    else if (!n) why = res.top - res.umin < 1e-9 ? T('Тут немає ями: частинку ніщо не втримує.') : T('Яма замала: хвиля в ній не вміщається. Зробіть її глибшою або ширшою.');
    else if (res.sing) why = T('U прямує до −∞ в точці, де ψ не дорівнює нулю. Найнижчий рівень тут залежить від сітки, вірити йому не можна. Поставте стінку в цій точці.');
    else if (n === 1 && res.wall === null && res.E[0] > res.umin + 0.8 * (res.top - res.umin)) why = T('Без стінки один рівень лишається за будь-якої глибини. Увімкніть стінку, щоб побачити поріг.');
    else if (S.mode === 'time') why = T('Оберіть рівні, з яких складено стан.') + (S.sel.length === 2 ? ' ' + T('Період') + ' T = ' + periodText() + '.' : '');
    else why = S.wall ? T('Зліва стінка, ψ на ній дорівнює нулю. Так само влаштована радіальна задача в просторі.') : T('Натисніть на рівень, щоб лишити тільки його ψ.');
    if ((S.mode === 'psi' || S.mode === 'rho') && dense() && S.focus < 0) why = T('Рівні лежать щільно. Натисніть на рівень, щоб побачити його ψ.');
    { const p = ready(); if (p && p.size && val(p.size) > S.X + 1e-9) why = T('Яма ширша за аркуш. Збільшіть ширину аркуша, щоб побачити її всю.'); }
    if (S.shape === 'box' && !S.drawn && S.wall && S.wallX === null) why = T('Поріг: рівень з’являється, коли') + ' U₀ > π²ħ²/8ma² = ' + fmt(Math.PI ** 2 / 8 / S.P.a ** 2 * sc(), 3) + '.';
    if (S.quiz) { ui.count.textContent = T('Знайдіть рівень самі'); why = T('Енергії сховано до кінця завдання. Рухайте E, доки ψ не заспокоїться з обох боків.'); }
    ui.why.textContent = why; ui.chips.hidden = S.quiz; ui.was.hidden = !old || S.quiz; if (old) ui.was.textContent = T('Було:') + ' ' + (old.res.grows ? T('рівнів нескінченно багато') : old.res.total + ' ' + plural(old.res.total, T('рівень'), T('рівні'), T('рівнів')));
    period();
    ui.chips.replaceChildren(...res.E.slice(0, res.grows ? visible() : 16).map((e, i) => {
      const on = S.mode === 'time' ? S.sel.includes(i) : S.focus === i;
      const s = sym('E' + (i + 1)); return el('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => pick(i) }, s, fmtE(e));
    }), ...(shown > 16 && !res.grows ? [el('span', null, '…')] : []));
    sheet.cv.setAttribute('aria-label', ui.count.textContent + (shown && !S.quiz ? ': ' + res.E.slice(0, 9).map(fmtE).join('; ') : ''));
  }
  function pick(i) {
    if (S.mode === 'time') { S.sel = S.sel.includes(i) ? S.sel.filter(k => k !== i) : [...S.sel, i].sort((a, b) => a - b).slice(-5); if (!S.sel.length) S.sel = [i]; tm.t = 0; }
    else { S.focus = S.focus === i ? -1 : i; if (S.mode === 'hand') { S.E = res.E[i]; S.focus = -1; } }
    readout(); sheet.redraw();
  }

  function draw(sh, g, c) {
    if (!res || !view) return;
    const a = from(); sh.pad.r = 38 * sh.k; sh.view(a, S.X, view.y0, view.y1);
    sh.axes('x', 'U', {});
    const U = potential();
    sh.clip(() => {
      const xs = [], ys = [], n = Math.max(400, sh.w | 0), top = view.y1 + 5 * (view.y1 - view.y0);
      for (let i = 0; i <= n; i++) { const x = a + (S.X - a) * i / n; xs.push(x); let u = U(x); ys.push(isFinite(u) ? Math.min(top, u) : top); }
      if (res.wall !== null) {
        const p = sh.X(res.wall); g.fillStyle = QM.alpha(c.margin, .08); g.fillRect(0, 0, p, sh.h);
      }
      for (const [e0, e1] of bandList) { g.fillStyle = QM.alpha(c.lvl, .13); g.fillRect(sh.X(a), sh.Y(e1), sh.X(S.X) - sh.X(a), sh.Y(e0) - sh.Y(e1)); }
      // Стрибки малюємо вертикально: крива йде сходинкою, а не навскіс.
      const jx = [], jy = []; for (let i = 0; i <= n; i++) { if (i && !S.drawn && Math.abs(ys[i] - ys[i - 1]) > .2 * (view.y1 - view.y0)) { const m = (xs[i] + xs[i - 1]) / 2; jx.push(m, m); jy.push(ys[i - 1], ys[i]); } jx.push(xs[i]); jy.push(ys[i]); }
      const nv = visible(), px = sh.Y(view.y0) - sh.Y(view.y1);
      let gap = Infinity; for (let i = 1; i < nv; i++) gap = Math.min(gap, res.E[i] - res.E[i - 1]);
      const amp = Math.max(16, Math.min(.15 * px, nv > 1 ? 1.1 * gap / (view.y1 - view.y0) * px : .22 * px));
      const lvl = (e, i, o) => { g.strokeStyle = QM.alpha(c.pencil, o || .75); g.lineWidth = 1; g.beginPath(); g.moveTo(sh.X(Math.max(a, res.wall === null ? a : res.wall)), sh.Y(e)); g.lineTo(sh.X(Math.max(a, res.wall === null ? a : res.wall) + (S.X - Math.max(a, res.wall === null ? a : res.wall)) * pen2), sh.Y(e)); g.stroke(); };

      if (old && !S.quiz) was(sh, g, c, xs);
      if (S.mode === 'psi' || S.mode === 'rho') res.E.forEach((e, i) => {
        if (e > view.y1) return; const dim = S.focus >= 0 ? S.focus !== i : dense(); lvl(e, i, dim ? .35 : .8);
        if (!dim && gr > 0) { g.globalAlpha = Math.min(1, 2 * gr); const w = res.psi[i], f = S.mode === 'psi' ? w.y : w.y.map(v => v * v); let m = 0; for (const v of f) m = Math.max(m, Math.abs(v)); sh.wave(w.x, f, e, (S.focus === i ? Math.max(amp, .2 * px) : amp) / m * gr); g.globalAlpha = 1; }
      });
      if (S.mode === 'hand') hand(sh, g, c, U, px);
      if (S.mode === 'time') time(sh, g, c, px);
      const jn = Math.ceil(jx.length * pen1); sh.line(jn < jx.length ? jx.slice(0, jn) : jx, jy, { color: c.ink, width: 2.6 }); if (sh.after) { sh.after(); sh.after = null; }
    });
    if ((S.mode === 'psi' || S.mode === 'rho') && pen2 >= 1) { let ly = Infinity; res.E.forEach((e, i) => { const y = sh.Y(e); if (e <= view.y1 && ly - y > 19 * sh.k) { label(sh, i, y, S.focus === i ? c.lvl : c.ink); ly = y; } }); }
    if (sh.late) { sh.late(); sh.late = null; }
    margin(sh, g, c);
  }

  /* Запам'ятована яма: блідий слід, щоб порівняти «до» і «після». */
  function was(sh, g, c, xs) {
    const top = view.y1 + (view.y1 - view.y0), Y = xs.map(x => Math.min(top, old.U(x))), a = old.res.wall === null ? from() : Math.max(from(), old.res.wall), col = QM.alpha(c.soft, .75);
    for (const e of old.res.E) if (e < view.y1) sh.line([a, S.X], [e, e], { color: col, width: 1.2, dash: [3, 5] });
    sh.line(xs, Y, { color: col, width: 2, dash: [8, 6] }); let m = 0; Y.forEach((y, i) => { if (y < Y[m] - 1e-9) m = i; }); let q = m; while (q < Y.length - 1 && Y[q + 1] < Y[m] + 1e-9) q++;
    const y = sh.Y(Y[m]) + 13 * sh.k; sh.tag(T('було'), sh.X((xs[m] + xs[q]) / 2), y > sh.h - (sh.pad.b + 8) * sh.k ? y - 27 * sh.k : y, { align: 'center', color: c.soft });
  }
  function remember() { const U = S.drawn ? (() => { const D = S.drawn; S.drawn = D.slice(); const f = potential(); S.drawn = D; return f; })() : potential(); old = { U, res, eV: S.eV }; sync(false); scale(); readout(); sheet.redraw(); }
  function forget() { old = null; sync(false); scale(); readout(); sheet.redraw(); }

  const label = (sh, i, y, color) => sh.tag('E', sh.X(S.X) + 7 * sh.k, y, { math: true, size: 16, sub: String(i + 1), color });
  /* Поле зошита: бліда лінія на краю аркуша, а перетягнута на графік стає стінкою. */
  const marginX = () => sheet.X(S.wall && res.wall !== null ? res.wall : from());
  function margin(sh, g, c) {
    const on = S.wall && res.wall !== null, x = Math.max(sh.X(from()), marginX()), k = sh.k, w = 11 * k, h = 34 * k, y = (sh.pad.t + sh.h - sh.pad.b * k) / 2 - h / 2;
    g.fillStyle = on ? c.margin : QM.alpha(c.margin, .5); g.fillRect(x - (on ? 3 : 1.5) * k, 0, (on ? 3 : 1.5) * k, sh.h);
    g.fillStyle = on ? c.margin : c.paper; g.strokeStyle = c.margin; g.lineWidth = 1.2; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, [0, 4 * k, 4 * k, 0]); else g.rect(x, y, w, h); g.fill(); g.stroke();
    g.strokeStyle = on ? c.paper : c.margin; g.lineWidth = 1.6 * k; g.beginPath(); const m = y + h / 2; g.moveTo(x + 4 * k, m - 4.5 * k); g.lineTo(x + 7.5 * k, m); g.lineTo(x + 4 * k, m + 4.5 * k); g.stroke();
  }
  function moveWall(px) {
    const a = from(), q = S.X < 2 ? 200 : 20, x = Math.round(sheet.ix(px) * q) / q; S.wall = x > a + .03 * (S.X - a); S.wallX = null;
    if (S.wall && Math.abs(sheet.X(wallPos()) - px) > 9) S.wallX = Math.min(S.X - Math.min(.1, S.X / 20), x); // біля краю ями лінія «прилипає»
    ui.wall.set(S.wall ? 1 : 0); ui.wallS.root.hidden = !S.wall; if (S.wall) ui.wallS.set(+wallPos().toFixed(3)); solve(true);
  }

  /* Ручна енергія: добираємо E, доки ψ не перестане тікати. */
  function hand(sh, g, c, U, px) {
    const tol = (view.y1 - view.y0) * .006; let hit = res.E.findIndex(e => Math.abs(e - S.E) < tol), y, x = res.M.x;
    const E = hit >= 0 ? res.E[hit] : S.E;
    if (hit >= 0) y = res.psi[hit].y; else y = QM.shoot(res.M, E / sc(), res.L);
    let m = 0, last = 0; for (let i = 0; i < x.length; i++) if (U(x[i]) < E) last = i; if (!last) last = x.length - 1;
    for (let i = 0; i <= last; i++) m = Math.max(m, Math.abs(y[i])); m = m || 1;
    const col = hit >= 0 ? c.lvl : c.margin;
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(hit >= 0 ? [] : [7, 5]); g.beginPath(); g.moveTo(0, sh.Y(E)); g.lineTo(sh.w, sh.Y(E)); g.stroke(); g.setLineDash([]);
    sh.wave(x, y, E, .2 * px / m, { color: col, width: 2.6 });
    const up = y[x.length - 1] > 0;
    sh.after = () => sh.tag(hit >= 0 ? T('Це рівень: ψ згасає з обох боків') : up ? T('Не рівень: ψ тікає вгору') : T('Не рівень: ψ тікає вниз'), sh.X(from()) + 14, sh.pad.t + 22, { size: 16, color: col });
    ui.handE.set(+E.toFixed(4)); ui.handNote.textContent = hit >= 0 ? T('Знайдено рівень') + ' ' + (hit + 1) + '.' : T('Рівнів нижче цієї енергії:') + ' ' + res.E.filter(e => e < E).length + '.';
  }

  function time(sh, g, c, px) {
    if (!S.sel.length) return; const sel = S.sel, x = res.psi[0].x, n = x.length, re = new Float64Array(n), im = new Float64Array(n), nr = 1 / Math.sqrt(sel.length);
    for (const i of sel) { const f = res.psi[i].y, ph = res.E[i] / sc() * tm.t, C = Math.cos(ph) * nr, D = -Math.sin(ph) * nr; for (let j = 0; j < n; j++) { re[j] += C * f[j]; im[j] += D * f[j]; } }
    let mx = 0; for (const i of sel) { let m = 0; for (const v of res.psi[i].y) m = Math.max(m, Math.abs(v)); mx += m * nr; }
    const y0 = view.y0 + .06 * (view.y1 - view.y0), rho = re.map((v, j) => v * v + im[j] * im[j]);
    for (const [i, e] of res.E.entries()) if (e < view.y1) { g.strokeStyle = QM.alpha(sel.includes(i) ? c.lvl : c.pencil, sel.includes(i) ? .9 : .4); g.lineWidth = sel.includes(i) ? 1.5 : 1; g.beginPath(); g.moveTo(sh.X(from()), sh.Y(e)); g.lineTo(sh.X(S.X), sh.Y(e)); g.stroke(); }
    sh.wave(x, rho, y0, .55 * px / (mx * mx), { color: c.ink, pos: c.lvl, alpha: .28, width: 2.2 });
    if (S.re) { const mid = view.y0 + .62 * (view.y1 - view.y0); sh.wave(x, re, mid, .2 * px / mx, { fill: false, color: c.pos }); sh.wave(x, im, mid, .2 * px / mx, { fill: false, color: c.neg, dash: [7, 5] }); }
    // Стрілки фаз: кожен рівень обертається зі своєю частотою E/ħ.
    const r = 13 * sh.k, tags = []; let ly = Infinity;
    for (const i of sel) { let y = Math.min(sh.Y(res.E[i]), ly - 2.3 * r); ly = y; const X = sh.X(S.X) - 1.6 * r, ph = -res.E[i] / sc() * tm.t; g.beginPath(); g.arc(X, y, r, 0, 7); g.fillStyle = c.paper; g.fill(); g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.moveTo(X, y); g.lineTo(X + r * Math.cos(ph), y - r * Math.sin(ph)); g.strokeStyle = c.lvl; g.lineWidth = 3; g.stroke(); tags.push([i, y]); }
    sh.late = () => tags.forEach(([i, y]) => label(sh, i, y, c.lvl));
    // Середнє положення: точка на осі густини; риска показує, між якими межами вона ходить.
    const m = mean(), py = sh.Y(y0), X0 = sh.X(m.at(tm.t)); if (sel.length === 2 && m.amp > 0) { g.strokeStyle = QM.alpha(c.ink, .55); g.lineWidth = 1.5; g.beginPath(); for (const s of [-1, 1]) { const q = sh.X(m.mid + s * m.amp); g.moveTo(q, py - 6 * sh.k); g.lineTo(q, py + 6 * sh.k); } g.moveTo(sh.X(m.mid - m.amp), py); g.lineTo(sh.X(m.mid + m.amp), py); g.stroke(); }
    g.beginPath(); g.arc(X0, py, 6 * sh.k, 0, 7); g.fillStyle = c.margin; g.fill(); g.lineWidth = 2; g.strokeStyle = c.paper; g.stroke();
    sh.after = () => { sh.tag('⟨x⟩', X0, py - 19 * sh.k, { align: 'center', size: 14, color: c.margin }); };
  }
  /* ⟨x⟩(t) = (1/N)·Σ⟨i|x|j⟩cos((Eᵢ − Eⱼ)t/ħ). */
  function mean() {
    const key = S.sel.join(); if (!res.mean || res.mean.key !== key) { const s = S.sel, N = s.length, M = QM.xmat(res, s), W = s.map(i => res.E[i] / sc()); let mid = 0; for (let i = 0; i < N; i++) mid += M[i][i] / N; res.mean = { key, mid, amp: N === 2 ? Math.abs(M[0][1]) : 0, at: t => { let v = mid; for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) v += 2 / N * M[i][j] * Math.cos((W[i] - W[j]) * t); return v; } }; if (res.mean.amp < 1e-6 * S.X) res.mean.amp = 0; }
    return res.mean;
  }
  const low = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]), T0 = 8.638; // mₑ·нм²/ħ, фс
  function periodText() { const [i, j] = S.sel, P = 2 * Math.PI / (res.E[j] - res.E[i]) * sc() * (S.eV ? T0 : 1); return '2πħ/(E' + low(j + 1) + ' − E' + low(i + 1) + ') = ' + (P < 1e4 ? fmt(P, P < 100 ? 2 : 0) : P.toExponential(2)) + (S.eV ? ' ' + T('фс') : ''); }
  function period() {
    if (S.mode !== 'time' || !res.E.length) return; const two = S.sel.length === 2;
    ui.per.textContent = (two ? T('Через період T картина повторюється.') + ' ' : '') + T('Червона точка: середнє положення ⟨x⟩.') + (two && !mean().amp ? ' ' + T('Для цієї пари рівнів воно не рухається: густина дихає симетрично.') : '');
  }
  function tick(now) {
    tm.raf = 0; if (S.mode !== 'time' || !tm.on || !root_.classList.contains('on')) return;
    const dt = Math.min(.05, (now - tm.last) / 1000); tm.last = now;
    if (S.sel.length) { const E = S.sel.map(i => res.E[i] / sc()), w = S.sel.length > 1 ? Math.max(1e-6, Math.min(...E.slice(1).map((e, i) => e - E[i]))) : Math.max(1e-6, Math.abs(E[0])); tm.t += dt * tm.speed * 1.6 / w; }
    sheet.redraw(); tm.raf = requestAnimationFrame(tick);
  }
  const run = () => { if (!tm.raf && S.mode === 'time' && tm.on) { tm.last = performance.now(); tm.raf = requestAnimationFrame(tick); } };

  /* Карта: скільки рівнів вміщає яма за кожної пари «ширина, глибина». */
  let mapKey = '', cells = null, job = 0; const MX = 60, MY = 44;
  function mapAxes() { const n = comp && !comp.error ? comp.params : []; const y = n.find(p => /^[UVD]/.test(p)), x = n.find(p => p !== y && !/^N/.test(p)); return x && y && !S.drawn ? [x, y] : null; }
  function drawMap(sh, g, c) {
    const ax = mapAxes(); if (!ax) return;
    const [xn, yn] = ax, rx = S.R[xn], ry = S.R[yn], x1 = Math.min(rx[2], S.X * 1.6);
    sh.view(0, x1, 0, ry[2]);
    const fixed = Object.assign({}, S.P); delete fixed[xn]; delete fixed[yn];
    const key = JSON.stringify([S.src, fixed, S.wall, S.wallX, S.X, x1, ry[2], S.eV]);
    if (key !== mapKey) { mapKey = key; cells = new Int16Array(MX * MY).fill(-1); const id = ++job; let q = 0;
      const chunk = () => { if (id !== job) return; const t = performance.now(), save_ = S.P;
        while (q < MX * MY && performance.now() - t < 10) { const i = q % MX, j = q / MX | 0; S.P = Object.assign({}, save_, { [xn]: (i + .5) / MX * x1, [yn]: (j + .5) / MY * ry[2] }); const U = potential(), k = sc(); cells[q++] = QM.countBound(x => U(x) / k, ...dom(), wallPos()); }
        S.P = save_; mapSheet.redraw(); if (q < MX * MY) requestAnimationFrame(chunk); }; requestAnimationFrame(chunk); }
    const w = (sh.X(x1) - sh.X(0)) / MX, h = (sh.Y(0) - sh.Y(ry[2])) / MY, mx = Math.max(3, ...cells), at = (i, j) => (i < 0 || j < 0 || i >= MX || j >= MY ? null : cells[j * MX + i]);
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const v = at(i, j); if (v > 0) { g.fillStyle = QM.alpha(c.pos, .1 + .75 * Math.min(1, v / mx)); g.fillRect(sh.X(0) + i * w, sh.Y(0) - (j + 1) * h, w + .6, h + .6); } }
    g.strokeStyle = c.ink; g.lineWidth = 1.2; g.beginPath();
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const v = at(i, j), x = sh.X(0) + i * w, y = sh.Y(0) - j * h; if (i && at(i - 1, j) !== v) { g.moveTo(x, y); g.lineTo(x, y - h); } if (j && at(i, j - 1) !== v) { g.moveTo(x, y); g.lineTo(x + w, y); } } g.stroke();
    const seen = {}; for (let j = MY - 1; j >= 0; j--) for (let i = 0; i < MX; i++) { const v = at(i, j); if (v < 0) continue; (seen[v] = seen[v] || [0, 0, 0]); seen[v][0] += i; seen[v][1] += j; seen[v][2]++; }
    for (const v in seen) { const [a, b, n] = seen[v]; if (n < 30) continue; let bi = null, bd = 1e9; for (let j = 1; j < MY - 1; j++) for (let i = 1; i < MX - 1; i++) if (at(i, j) == v && at(i - 1, j) == v && at(i + 1, j) == v && at(i, j - 1) == v && at(i, j + 1) == v) { const d = (i - a / n) ** 2 + (j - b / n) ** 2; if (d < bd) { bd = d; bi = [i, j]; } } if (bi) sh.tag(v, sh.X(0) + (bi[0] + .5) * w, sh.Y(0) - (bi[1] + .5) * h, { align: 'center', size: 15 }); }
    mapFrame(sh, g, c, xn, yn);
    const px = sh.X(S.P[xn]), py = sh.Y(S.P[yn]); g.beginPath(); g.arc(px, py, 7 * sh.k, 0, 7); g.fillStyle = c.lvl; g.fill(); g.lineWidth = 2.5; g.strokeStyle = c.paper; g.stroke();
  }
  function mapFrame(sh, g, c, xn, yn) {
    const sx = nice(sh.x1, 6), sy = nice(sh.y1, 5); g.fillStyle = c.soft; g.font = sh.font(12); g.textAlign = 'center'; g.textBaseline = 'top';
    for (let x = 0; x <= sh.x1 * .94; x += sx) g.fillText(fmt(x, sx < 1 ? 1 : 0), sh.X(x), sh.Y(0) + 7); g.textAlign = 'right'; g.textBaseline = 'middle';
    for (let y = 0; y <= sh.y1 * .94; y += sy) g.fillText(fmt(y, sy < 1 ? 1 : 0), sh.X(0) - 7, sh.Y(y));
    g.strokeStyle = c.pencil; g.lineWidth = 1; g.strokeRect(sh.X(0), sh.Y(sh.y1), sh.X(sh.x1) - sh.X(0), sh.Y(0) - sh.Y(sh.y1));
    QM.axisName(sh, g, c, xn, sh.X(sh.x1), sh.Y(0) + 4); QM.axisName(sh, g, c, yn, sh.X(0) - 7, sh.pad.t - 4);
  }

  /* Рівні від параметра. Крива рахується один раз, далі зелену лінію можна тягнути без перерахунку. */
  const lookSheet = () => (S.look === 'map' ? mapSheet : scanSheet), scanPar = () => (S.drawn || !comp || comp.error || !comp.params.length ? null : comp.params.includes(S.par) ? S.par : comp.params[0]);
  let scan = null, prev = null, scanKey = '', scanJob = 0, maxOf = {};
  const isInt = k => S.R[k][3] === 1 && /^N/.test(k), limit = k => (maxOf[k] = Math.max(maxOf[k] || S.R[k][2], S.P[k]));
  function drawScan(sh, g, c) {
    const k = scanPar(); if (!k || !res) return; const x1 = limit(k), x0 = S.R[k][1], int = isInt(k), rest = Object.assign({}, S.P); delete rest[k];
    const kind = JSON.stringify([k, S.src, S.eV]), key = JSON.stringify([kind, rest, S.wall, S.wallX, S.X, x1]);
    if (key !== scanKey) {
      if (scan && scan.rough) prev = scan; if (prev && prev.kind !== kind) prev = null; scanKey = key; const id = ++scanJob;
      const s = scan = QM.levelScan({ lo: x0, hi: x1, int, solve: (v, bare) => withP({ [k]: v }, () => { const r = compute({ max: bare ? 1 : 60, n: 260, noPsi: true }); return { E: r.E, total: r.total, umin: r.umin, top: r.top, grows: r.grows }; }), count: v => withP({ [k]: v }, () => { const U = potential(), q = sc(); return QM.countBound(x => U(x) / q, ...dom(), wallPos()); }) }); s.kind = kind;
      const go = () => { if (id !== scanJob || S.look !== 'graph') { if (id === scanJob) scanKey = ''; return; } const end = s.step(10); scanSheet.redraw(); if (!end) requestAnimationFrame(go); }; requestAnimationFrame(go);
    }
    const s = scan.rough ? scan : prev; if (!s) return;
    QM.drawScan(sh, g, c, s, { par: k, v: S.P[k], E: res.grows ? res.E.slice(0, 8) : res.E, x0: int ? x0 - .5 : x0 < .15 * x1 ? 0 : x0, x1: int ? x1 + .5 : x1 });
  }
  function setP(k, v) { const r = S.R[k]; v = Math.max(r[1], Math.min(limit(k), v)); S.P[k] = +(Math.round(v / r[3]) * r[3]).toFixed(4); if (ui.sl[k]) ui.sl[k].set(S.P[k]); hideHint(); }
  function scanAria() { const k = scanPar(), n = scanSheet.cv; if (!k) return; for (const [a, v] of [['label', T('Рівні від параметра') + ' ' + k], ['valuemin', S.R[k][1]], ['valuemax', limit(k)], ['valuenow', S.P[k]], ['valuetext', k + ' = ' + S.P[k] + ', ' + ui.count.textContent]]) n.setAttribute('aria-' + a, v); }

  /* Таблиця величин. Під час руху повзунка оновлюємо її рідше: правило Бора–Зоммерфельда рахується довше за рівні. */
  function theory(n) {
    const k = sc(), p = ready(), w = res.wall, u = w === null ? 0 : potential()(w + 1e-6); let ex = null, bo = null;
    if (p && !(S.wall && S.wallX !== null)) { const P = {}; for (const q in S.P) P[q] = /E|K/.test(p.about[q][1]) ? S.P[q] / k : S.P[q]; ex = QM.exact(p.id, P, S.wall, n); if (ex) ex = ex.map(e => e * k); }
    // Стінка дає ¾ лише там, де вона обриває класичний рух; якщо вона стоїть далеко в хвості, лишається ½.
    if (!res.hard && !res.sing && res.E.length && (w === null || u < res.E[0] || u >= res.top)) { const [a, b] = dom(), far = w !== null && u >= res.top; bo = QM.bohr(res.U, far ? w : a, b, far ? null : w, res.umin / k, res.top / k, n); if (bo) bo = bo.map(e => e * k); }
    return QM.valueTable(res, k, n, ex && ex.length ? ex : null, bo && bo.length ? bo : null);
  }
  let vt = 0, vnext = 0;
  function values(soon) {
    if (!S.table || S.quiz) return; clearTimeout(vt); const wait = soon ? Math.max(0, vnext - performance.now()) : 0; if (wait) { vt = setTimeout(values, wait); return; } vnext = performance.now() + 140;
    const none = !res.E.length, t = none ? null : theory(12), show = (v, j) => { const c = t.cols[j], a = Math.abs(v); return j === 0 ? v : v === undefined ? '' : c[3] === 2 ? fmt(v, 2) : c[0] === 'E' && a > 0 && a < 1e-3 ? v.toExponential(2).replace(/-/g, '−') : fmt(v, c[0] === 'E' ? 4 : 3); };
    ui.tbl.replaceChildren(...(none ? [] : [el('thead', null, el('tr', null, t.cols.map(([h, name, u]) => el('th', { scope: 'col' }, el('b', null, h), el('small', null, name + (u ? ', ' + u : '')))))), el('tbody', null, t.rows.map(r => el('tr', null, r.map((v, j) => el(j ? 'td' : 'th', j ? null : { scope: 'row' }, show(v, j))))))]));
    ui.tnote.textContent = none ? T('Рівнів немає, тож і таблиця порожня.') : (res.E.length > 12 ? T('Показано перші 12 рівнів.') + ' ' : '') + T('Добуток Δx·Δp не буває меншим за ½: це співвідношення невизначеностей. Поза ямою: з якою ймовірністю частинка опиниться там, де U більше за E, куди класична частинка не потрапляє.') + (t.cols.some(c => c[1] === T('Бор–Зоммерфельд')) ? ' ' + T('Правило Бора–Зоммерфельда наближене: що вищий рівень, то воно зазвичай точніше.') : ''); ui.tcopy.disabled = none;
  }
  const headRow = t => t.cols.map(([h, name, u]) => (h === 'n' ? 'n' : h + ' ' + name + (u ? ', ' + u : '')));
  async function copyText(s, done) {
    try { await navigator.clipboard.writeText(s); QM.toast(done); }
    catch (e) { const a = el('textarea', { style: 'position:fixed;opacity:0' }); a.value = s; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); QM.toast(ok ? done : T('Браузер не дозволив копіювати. Збережіть CSV.')); }
  }

  /* U(x) з файлу стає тією самою намальованою ямою: її можна далі правити пером. */
  function readFile(f) {
    const bad = t => { ui.fmsg.className = 'err'; ui.fmsg.textContent = t; QM.toast(t); }, form = T('Потрібні два стовпці чисел, x та U, по одній парі в рядку і щонайменше три рядки. Наприклад: −1; 0.5');
    if (!f) return; if (f.size > 2e7) { bad(T('Файл завеликий: достатньо кількох тисяч рядків.')); return; }
    const r = new FileReader(); r.onerror = () => bad(T('Файл не вдалося прочитати.'));
    r.onload = () => {
      let w; try { w = QM.tableToWell(QM.readTable(QM.decode(r.result)), PTS); } catch (e) { w = null; } if (!w) { bad(T('У файлі не знайдено таблиці U(x).') + ' ' + form); return; }
      if (!(w.X >= .05 && w.X <= 200)) { bad(T('Відрізок x у файлі завширшки') + ' ' + (2 * w.X).toPrecision(3).replace(/-/g, '−') + '. ' + T('Переведіть x в інші одиниці, щоб ширина була від 0.1 до 400.')); return; }
      S.X = +w.X.toPrecision(6); S.drawn = w.D; S.file = true; S.quiz = false; S.focus = -1; S.bands = false; S.E = null; S.wallX = null; hideHint(); sync(); solve(); trace(520, 0);
      const n = v => String(+v.toPrecision(4)).replace('-', '−'), t = T('U(x) взято з файлу.') + (w.shift ? ' ' + T('Середину даних, x =') + ' ' + n(w.shift) + ', ' + T('поставлено в нуль аркуша. Енергії від цього не змінюються.') : '');
      ui.fmsg.className = 'soft'; ui.fmsg.textContent = t; QM.toast(t);
    };
    r.readAsArrayBuffer(f);
  }

  /* ---- Керування ---- */
  function useShape(id) {
    const p = QM.shapes.find(s => s.id === id); S.shape = id; S.quiz = false; S.drawn = null; S.file = false; S.src = p.src; S.X = p.X; S.P = {}; S.R = {}; S.wallX = null; S.focus = -1; S.E = null; if (id !== 'row') S.bands = false;
    for (const k in p.params) { S.P[k] = p.params[k][0]; S.R[k] = p.params[k]; }
    comp = QM.compile(S.src); sync(); solve();
  }
  function useFormula(src) {
    const c = QM.compile(src); ui.err.textContent = c.error || ''; ui.formula.setAttribute('aria-invalid', String(!!c.error)); if (c.error) return false;
    comp = c; S.src = src; S.drawn = null; S.file = false; const same = QM.shapes.find(s => s.src === src); S.shape = same ? same.id : 'own';
    const P = {}, R = {}; for (const k of c.params) { R[k] = S.R[k] || QM.defaultParam(k); P[k] = S.P[k] === undefined ? R[k][0] : S.P[k]; } S.P = P; S.R = R; S.focus = -1; S.E = null; sync(false); solve(); return true;
  }
  function sync(text = true) {
    if (old && old.eV !== S.eV) old = null;
    if (text) { ui.formula.value = S.drawn ? '' : S.src; ui.formula.placeholder = S.drawn ? (S.file ? T('дані з файлу') : T('намальовано від руки')) : ''; ui.err.textContent = ''; ui.fmsg.textContent = ''; ui.formula.setAttribute('aria-invalid', 'false'); }
    ui.shape.set(S.drawn ? 'none' : S.shape); ui.wall.set(S.wall ? 1 : 0); ui.mode.set(S.mode); ui.units.set(S.eV ? 1 : 0);
    math(ui.tex, S.drawn ? null : comp, 'U'); ui.params.replaceChildren(); ui.sl = {}; maxOf = {};
    if (!S.drawn) for (const k of comp.params) { const r = S.R[k], s = slider({ label: el('span', null, sym(k), meaning(k)), name: k, value: S.P[k], min: r[1], max: Math.max(r[2], S.P[k]), step: r[3], hardMax: 1e4, on: v => { S.P[k] = v; hideHint(); solve(true); scanAria(); } }); ui.sl[k] = s; ui.params.append(s.root); }
    ui.X.set(S.X); ui.handBox.hidden = S.mode !== 'hand'; ui.timeBox.hidden = S.mode !== 'time'; ui.wallS.root.hidden = !S.wall; ui.bandBox.hidden = S.shape !== 'row' || !!S.drawn; ui.band.checked = S.bands; ui.re.checked = S.re;
    const w = S.wall && (S.drawn || !comp.error) ? wallPos() : 0; ui.wallS.set(+w.toFixed(3)); ui.remember.hidden = S.quiz; ui.forget.hidden = !old || S.quiz; ui.remember.textContent = old ? T('Запам’ятати цю') : T('Запам’ятати яму'); look();
  }
  const UNIT = { E: 'еВ', L: 'нм', K: 'еВ/нм²', '1/L': '1/нм' };
  function meaning(k) { const p = ready(), a = p && p.about[k]; return a && el('small', null, T(a[0]) + (S.eV && UNIT[a[1]] ? ' (' + T(UNIT[a[1]]) + ')' : '')); }
  /* Другий графік і таблиця. У завданні зі схованими енергіями їх немає зовсім. */
  function look() {
    const on = S.look && !S.quiz, map = S.look === 'map', k = scanPar(), ok = map ? !!mapAxes() : !!k; ui.study.hidden = S.quiz; ui.look.set(S.look); ui.lookBox.hidden = !on; ui.sheets.classList.toggle('two', !!on);
    ui.mapCv.hidden = !map || !ok; ui.scanCv.hidden = map || !ok; ui.lookNo.hidden = ok; ui.lookSay.hidden = !ok; ui.key.hidden = map || !ok; ui.par.replaceChildren();
    if (!ok) ui.lookNo.textContent = map ? T('Для карти потрібна формула з глибиною та шириною, наприклад з U0 і a. Оберіть готову форму або допишіть параметри.') : S.drawn ? T('Ця яма задана точками, у неї немає параметра. Оберіть готову форму або введіть формулу з буквою, наприклад k*x^2/2.') : T('У формулі немає параметра. Поставте замість числа букву, наприклад U0 або a.');
    else if (map) ui.lookSay.textContent = T('Число на карті показує, скільки рівнів має яма. Тягніть точку.');
    else { const inf = res && res.grows; ui.keyTop.hidden = inf; ui.lookSay.textContent = inf ? T('Тягніть зелену лінію. Верхнього краю в цієї ями немає, тому показано лише перші рівні.') : T('Тягніть зелену лінію. Числа вгорі: скільки рівнів має яма.'); if (comp.params.length > 1) ui.par.append(seg(comp.params.map(q => [q, sym(q)]), k, v => { S.par = v; look(); }, T('Параметр'), 'join').root); scanAria(); scanSheet.redraw(); }
    ui.tBox.hidden = !S.table || S.quiz; ui.tBtn.textContent = S.table ? T('Сховати таблицю') : T('Таблиця величин'); ui.tBtn.setAttribute('aria-expanded', String(S.table));
  }
  const showBox = n => n.scrollIntoView({ block: 'nearest', behavior: QM.still() ? 'auto' : 'smooth' });
  const hideHint = () => { ui.hint.hidden = true; };

  let drawing = false, pen = null, wd = 0;
  const nearWall = e => { const d = sheet.pos(e)[0] - marginX(), t = e.pointerType === 'touch' ? 14 : 5; return d > -t && d < t + 11 * sheet.k; };
  function pointer(cv) {
    const put = e => {
      const [px, py] = sheet.pos(e), x = sheet.ix(px), y = Math.max(view.y0, Math.min(view.y1, sheet.iy(py))), i = Math.round((x + S.X) / (2 * S.X) * (PTS - 1));
      if (pen) { const [i0, y0] = pen, n = Math.max(1, Math.abs(i - i0)); for (let j = 0; j <= n; j++) { const q = Math.round(i0 + (i - i0) * j / n); if (q >= 0 && q < PTS) S.drawn[q] = y0 + (y - y0) * j / n; } }
      pen = [i, y];
    };
    drag(cv, {
      start: e => {
        if (!res) return false; hideHint(); const [px, py] = sheet.pos(e); if (nearWall(e)) { wd = 1; pointer.at = [px, py]; return; }
        if (S.mode === 'hand') { S.E = Math.max(view.y0, Math.min(view.y1, sheet.iy(py))); sheet.redraw(); return; }
        pointer.at = [px, py]; drawing = false; pen = null;
      },
      hover: e => { cv.style.cursor = res && nearWall(e) ? 'ew-resize' : S.mode === 'hand' ? 'ns-resize' : 'crosshair'; },
      move: e => {
        const [px, py] = sheet.pos(e); if (wd) { if (wd > 1 || Math.abs(px - pointer.at[0]) > 4) { wd = 2; moveWall(px); } return; }
        if (S.mode === 'hand') { S.E = Math.max(view.y0, Math.min(view.y1, sheet.iy(py))); sheet.redraw(); return; }
        if (!drawing) {
          if (Math.hypot(px - pointer.at[0], py - pointer.at[1]) < 5) return; drawing = true;
          if (!S.drawn) { const U = potential(), D = new Float64Array(PTS); for (let i = 0; i < PTS; i++) { const x = -S.X + 2 * S.X * i / (PTS - 1), u = U(x); D[i] = isFinite(u) ? Math.max(view.y0, Math.min(view.y1, u)) : view.y1; } S.drawn = D; S.file = false; S.focus = -1; S.bands = false; sync(); }
        }
        put(e); solve(true);
      },
      end: e => {
        if (wd) { if (wd < 2 && !S.wall) { S.wall = true; S.wallX = null; } wd = 0; sync(false); solve(); return; }
        if (S.mode === 'hand') return; if (drawing) { drawing = false; pen = null; solve(); scale(true); sheet.redraw(); QM.touch && QM.touch(); return; }
        const y = sheet.pos(e)[1]; let b = -1, d = 12; res.E.forEach((v, i) => { const q = Math.abs(sheet.Y(v) - y); if (q < d) { d = q; b = i; } }); if (b >= 0) pick(b); else if (S.focus >= 0) { S.focus = -1; readout(); sheet.redraw(); }
      },
    });
  }

  /* Формула стоїть в одній клітинці й не починається з мінуса, інакше Excel спробує її обчислити. */
  function csv() {
    const sep = QM.lang === 'en' ? ',' : ';', N = QM.cellNum, q = t => (/[";,\t]/.test(t) && (t.includes(sep) || t.includes('"')) ? '"' + t.replace(/"/g, '""') + '"' : t), L = [], row = a => L.push(a.map(v => (typeof v === 'number' ? N(v) : v === undefined ? '' : q(v))).join(sep));
    row(['U(x) = ' + (S.drawn ? (S.file ? T('дані з файлу') : T('намальовано від руки')) : S.src)]); if (!S.drawn) for (const k in S.P) row([k, S.P[k]]); if (res.wall !== null) row([T('Стінка при x ='), res.wall]); row([T('Одиниці'), S.eV ? T('електрон, еВ і нм') : 'ħ = m = 1']); L.push('');
    const n = S.quiz ? 0 : Math.min(res.E.length, 12), U = potential(), x = res.M.x; if (S.quiz) row([T('Енергії сховано до кінця завдання.')]); else if (res.E.length) { const t = theory(40); row(headRow(t)); t.rows.forEach(row); } L.push('');
    row(['x', 'U', ...res.E.slice(0, n).map((_, i) => 'psi' + (i + 1))]); for (let j = 0; j < x.length; j++) row([x[j], U(x[j]), ...res.psi.slice(0, n).map(w => w.y[j])]);
    save('stany.csv', L.join('\r\n'), 'text/csv');
  }

  let root_;
  function init(box) {
    root_ = box;
    const cv = el('canvas', { role: 'img', tabindex: 0 }), mcv = ui.mapCv = el('canvas', { role: 'img', 'aria-label': T('Карта кількості рівнів') }), scv = ui.scanCv = el('canvas', { role: 'slider', tabindex: 0 });
    ui.count = el('div', { class: 'count' }); ui.was = el('div', { class: 'was', hidden: true }); ui.why = el('p', { class: 'why' }); ui.chips = el('div', { class: 'chips' });
    ui.hint = el('div', { class: 'hint' }, T('Намалюйте тут свою яму'));
    ui.formula = el('input', { class: 'field', id: 'fx', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-describedby': 'fxe', oninput: () => { hideHint(); if (ui.formula.value.trim() || !S.drawn) useFormula(ui.formula.value); } });
    ui.err = el('p', { class: 'err', id: 'fxe', 'aria-live': 'polite' }); ui.params = el('div', { class: 'group' });
    ui.shape = seg(QM.shapes.map(s => [s.id, T(s.name), shapePic(s.src, s.params, s.X, s.from)]), 'box', v => { hideHint(); useShape(v); trace(520, .5); }, T('Форма ями'), 'cards'); ui.tex = el('div', { class: 'tex' });
    ui.fmsg = el('p', { 'aria-live': 'polite' }); const pickF = el('input', { type: 'file', accept: '.csv,.txt,.dat,.tsv,text/plain,text/csv', hidden: true, onchange: () => { readFile(pickF.files[0]); pickF.value = ''; } });
    ui.remember = btn('', remember); ui.forget = btn(T('Забути'), forget);
    ui.wall = seg([[0, T('Вільний край')], [1, T('Стінка')]], 0, v => { S.wall = !!v; S.wallX = null; sync(false); solve(); }, T('Лівий край'));
    ui.wallS = slider({ label: T('Стінка при x ='), value: 0, min: -8, max: 8, step: .05, on: v => { S.wallX = v; solve(true); } });
    ui.X = slider({ label: T('Ширина аркуша, ± x'), value: 5, min: 2, max: 20, step: .5, on: v => { if (S.drawn) { const U = potential(), o = S.X, D = new Float64Array(PTS); for (let i = 0; i < PTS; i++) { const x = -v + 2 * v * i / (PTS - 1); D[i] = U(Math.max(-o, Math.min(o, x))); } S.drawn = D; } S.X = v; solve(true); } });
    ui.mode = seg([['psi', 'ψ'], ['rho', '|ψ|²'], ['hand', T('E вручну')], ['time', T('Рух у часі')]], 'psi', v => { S.mode = v; S.quiz = false; tm.t = 0; if (v === 'hand') hideHint(); sync(false); readout(); sheet.redraw(); run(); }, T('Що показати'));
    ui.handE = slider({ label: sym('E'), name: 'E', value: 0, min: -1e4, max: 1e4, step: .001, on: v => { S.E = v; sheet.redraw(); } }); ui.handE.range.hidden = true;
    ui.handNote = el('p'); ui.handBox = group(null, el('p', null, T('Тягніть лінію енергії по аркушу. Коли E збіжиться з рівнем, ψ заспокоїться і лінія стане зеленою.')), ui.handE.root, ui.handNote);
    const pl = btn(QM.still() ? T('Пустити') : T('Зупинити'), () => { tm.on = !tm.on; pl.textContent = tm.on ? T('Зупинити') : T('Пустити'); run(); }); tm.on = !QM.still();
    ui.re = el('input', { type: 'checkbox', onchange: () => { S.re = ui.re.checked; sheet.redraw(); } });
    ui.timeBox = group(null, el('p', null, T('Один рівень стоїть на місці: обертається лише фаза. Два рівні разом змушують |Ψ|² рухатися.')), el('div', { class: 'row' }, pl, btn(T('Спочатку'), () => { tm.t = 0; sheet.redraw(); })), slider({ label: T('Швидкість'), value: 1, min: .1, max: 4, step: .1, on: v => { tm.speed = v; } }).root, el('label', { class: 'check' }, ui.re, T('Показати Re Ψ та Im Ψ')), ui.per = el('p'));
    ui.band = el('input', { type: 'checkbox', onchange: () => { S.bands = ui.band.checked; solve(); } }); ui.bandBox = el('label', { class: 'check' }, ui.band, T('Зони нескінченного ряду'));
    ui.units = seg([[0, 'ħ = m = 1'], [1, T('електрон, еВ і нм')]], 0, v => { S.eV = !!v; S.E = null; if (old) QM.toast(T('Попередню яму забуто: в інших одиницях її не порівняти.')); sync(false); solve(); }, T('Одиниці'));
    ui.look = seg([['graph', T('Від параметра'), QM.pic('M3 4H61M9 4Q25 19 61 24M24 4Q36 13 61 17M41 4Q48 8 61 10')], ['map', T('Карта рівнів'), QM.pic('M6 3V25H60M10 7C13 16 24 21 57 22M20 3C24 12 34 16 57 17M33 3C37 8 44 11 57 11')], ['', T('Без графіка'), QM.pic('M20 22L44 6')]], '', v => { S.look = v; look(); if (v) { solve(); requestAnimationFrame(() => showBox(ui.lookBox)); } }, T('Скільки рівнів у ямі'), 'cards');
    ui.tBtn = btn('', () => { S.table = !S.table; look(); values(); if (S.table) requestAnimationFrame(() => showBox(ui.tBox)); }); ui.study = group(T('Скільки рівнів у ямі'), ui.look.root, ui.tBtn);
    ui.par = el('div'); ui.lookSay = el('p'); ui.lookNo = el('p', { class: 'none' }); ui.keyTop = el('span', { class: 'top-edge' }, T('край ями')); ui.key = el('div', { class: 'keys' }, ui.keyTop, el('span', { class: 'low-edge' }, T('дно ями')), el('span', { class: 'lvls' }, T('рівні')));
    ui.lookBox = el('div', { class: 'sheet small look', hidden: true }, el('div', { class: 'look-head' }, ui.par, ui.lookSay, ui.key), ui.lookNo, mcv, scv);
    ui.tbl = el('table'); ui.tnote = el('p'); ui.tcopy = btn(T('Скопіювати таблицю'), () => { const t = theory(12); copyText([headRow(t), ...t.rows.map(r => r.map(v => (v === undefined ? '' : QM.cellNum(v))))].map(r => r.join('\t')).join('\r\n'), T('Таблицю скопійовано. Вставте її в Excel.')); });
    ui.tBox = el('div', { class: 'sheet small values', hidden: true }, el('div', { class: 'wide', tabindex: 0, role: 'region', 'aria-label': T('Таблиця величин') }, ui.tbl), el('div', { class: 'under' }, ui.tnote, ui.tcopy));
    box.append(el('div', { class: 'bench' },
      ui.sheets = el('div', { class: 'sheets' }, el('div', { class: 'readout', 'aria-live': 'polite' }, ui.count, ui.was, ui.why), ui.main = el('div', { class: 'sheet' }, cv, ui.hint), ui.chips, ui.lookBox, ui.tBox),
      el('div', { class: 'tools' },
        group(T('Потенціал'), ui.shape.root, el('div', { class: 'formula' }, el('label', { for: 'fx' }, sym('U'), '(', sym('x'), ') ='), ui.formula), ui.err, ui.tex, ui.params, ui.bandBox, el('div', { class: 'row' }, ui.remember, ui.forget, btn(T('U(x) з файлу'), () => pickF.click()), pickF), ui.fmsg),
        ui.study,
        group(T('Лівий край'), ui.wall.root, ui.wallS.root, el('p', null, T('Стінку можна тягнути просто на аркуші за червону лінію.'))),
        group(T('Що показати'), ui.mode.root, ui.handBox, ui.timeBox),
        group(T('Аркуш'), ui.X.root, ui.units.root, el('div', { class: 'row' }, btn(T('Зберегти PNG'), () => sheet.png('stany.png')), btn(T('Зберегти CSV'), csv))))));
    sheet = new Sheet(cv, draw); mapSheet = new Sheet(mcv, drawMap, { t: 18 }); scanSheet = new Sheet(scv, drawScan); pointer(cv);
    cv.addEventListener('keydown', e => { if (S.mode !== 'hand' || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); S.E += (e.key === 'ArrowUp' ? 1 : -1) * (view.y1 - view.y0) * (e.shiftKey ? .001 : .01); sheet.redraw(); });
    const toMap = e => { const ax = mapAxes(); if (!ax) return false; const [px, py] = mapSheet.pos(e); setP(ax[0], mapSheet.ix(px)); setP(ax[1], mapSheet.iy(py)); solve(true); }, rest = () => solve();
    drag(mcv, { start: toMap, move: toMap, end: rest });
    const toScan = e => { const k = scanPar(); if (!k || !scan) return false; scv.classList.add('ptr'); scv.focus({ preventScroll: true }); const v = S.P[k]; setP(k, scanSheet.ix(scanSheet.pos(e)[0])); if (S.P[k] !== v) { solve(true); scanAria(); } };
    drag(scv, { start: toScan, move: toScan, end: rest });
    scv.addEventListener('blur', () => scv.classList.remove('ptr')); scv.addEventListener('keydown', e => { scv.classList.remove('ptr'); const k = scanPar(), d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10, Home: -1e9, End: 1e9 }[e.key]; if (!k || !d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); setP(k, S.P[k] + d * S.R[k][3]); solve(); scanAria(); });
    // Файл можна кинути на будь-яке місце вкладки: повз аркуш браузер відкрив би його замість лабораторії.
    const has = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files'), mark = on => ui.main.classList.toggle('drop', on);
    box.addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); mark(true); } }); box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) mark(false); }); box.addEventListener('drop', e => { mark(false); if (has(e)) { e.preventDefault(); readFile(e.dataTransfer.files[0]); } });
    useShape('box');
  }

  const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function get() {
    const o = { m: S.mode, X: S.X }; if (S.wall) o.w = S.wallX === null ? 'a' : S.wallX; if (S.eV) o.ev = 1; if (S.look === 'map') o.map = 1; if (S.look === 'graph') o.gr = scanPar() || S.par || 1; if (S.table) o.tb = 1; if (S.bands) o.z = 1; if (S.re) o.re = 1; if (S.quiz) o.q = 1; if (S.mode === 'hand') o.E = +S.E.toFixed(5); if (S.mode === 'time') o.s = S.sel.join('.');
    if (S.drawn) { let lo = Infinity, hi = -Infinity; for (const v of S.drawn) { lo = Math.min(lo, v); hi = Math.max(hi, v); } let s = ''; const M = S.file ? 262143 : 4095; for (let i = 0; i < PTS; i++) { const q = Math.round((S.drawn[i] - lo) / (hi - lo || 1) * M); s += (S.file ? b64[q >> 12] : '') + b64[q >> 6 & 63] + b64[q & 63]; } o.d = s; o.lo = +lo.toFixed(5); o.hi = +hi.toFixed(5); } // файл може мати високий бар'єр, тож йому точніший запис
    else { o.f = S.src; for (const k in S.P) o['p_' + k] = S.P[k]; } return o;
  }
  function set(o) {
    const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
    if (o.f) { const c = QM.compile(o.f); if (c.error) QM.toast(T('Формулу з посилання не вдалося прочитати')); else { const same = QM.shapes.find(s => s.src === o.f); S.R = {}; S.P = {}; if (same) for (const k in same.params) { S.R[k] = same.params[k]; S.P[k] = same.params[k][0]; } for (const k of c.params) if (o['p_' + k] !== undefined) S.P[k] = num(o['p_' + k], 1); comp = c; S.src = o.f; S.shape = same ? same.id : 'own'; S.drawn = null; for (const k of c.params) { S.R[k] = S.R[k] || QM.defaultParam(k); if (S.P[k] === undefined) S.P[k] = S.R[k][0]; } } }
    S.X = Math.min(200, Math.max(.05, num(o.X, S.X)));
    if (o.d && [2 * PTS, 3 * PTS].includes(o.d.length) && /^[\w-]+$/.test(o.d)) { const D = new Float64Array(PTS), z = o.d.length / PTS, lo = num(o.lo, -5), hi = num(o.hi, 0); for (let i = 0; i < PTS; i++) { let q = 0; for (let j = 0; j < z; j++) q = q * 64 + b64.indexOf(o.d[z * i + j]); D[i] = lo + (hi - lo) * q / (64 ** z - 1); } S.drawn = D; S.file = z === 3; }
    S.wall = o.w !== undefined; S.wallX = !S.wall || o.w === 'a' ? null : num(o.w, 0); S.eV = !!o.ev; S.look = o.gr !== undefined ? 'graph' : o.map ? 'map' : ''; S.par = o.gr || ''; S.table = !!o.tb; S.bands = !!o.z; S.re = !!o.re; S.mode = ['psi', 'rho', 'hand', 'time'].includes(o.m) ? o.m : 'psi'; S.E = o.E !== undefined ? num(o.E, null) : null; if (o.s) S.sel = o.s.split('.').map(Number).filter(n => n >= 0); S.focus = -1; S.quiz = !!o.q;
    hideHint(); const E = S.E; sync(); solve(); if (E !== null) S.E = E; run();
  }
  QM.tabs.states = { name: 'Стани', init, get, set, show: () => { sheet.redraw(); mapSheet.redraw(); scanSheet.redraw(); run(); }, enter: () => trace(1150, 0), shot: () => { drawn(); sheet.paint(); return sheet.cv.toDataURL('image/png'); }, redraw: () => { sheet.redraw(); mapSheet.redraw(); scanSheet.redraw(); }, result: () => ({ E: res.E, total: res.total, S, top: res.top }) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
