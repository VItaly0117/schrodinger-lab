/* Вкладка «Простір»: атоми, сферична яма, довільний U(x, y, z). */
(function (root) {
  'use strict';
  const QM = root.QM, T = QM.T, { el, fmt, fmtE, sym, slider, seg, pic, math, group, btn, save, Sheet, drag, plural } = QM;
  const EH = 27.2114, LET = 'spdfghik';
  const PRE = [
    { id: 'ell', pic: 'M32 3a9 11 0 1 0 .01 0M23 14a9 3 0 0 0 18 0', name: 'Еліпсоїд', src: 'if((x^2+y^2)/a^2 + z^2/c^2 < 1, -U0, 0)', p: { a: [2, .8, 4, .05], c: [2.8, .8, 4, .05], U0: [3, .5, 8, .05] }, n: { a: 'Півосі вздовж x та y', c: 'Піввісь уздовж z', U0: 'Глибина ями' }, L: 5.5, why: 'Зробіть c рівним a: вийде куля, і рівні зіллються. Розтягніть її, і вони розійдуться.' },
    { id: 'h2', pic: 'M2 3Q21 3 23 25M27 25Q29 12 32 12T37 25M41 25Q43 3 62 3', name: 'Йон H₂⁺', src: '-1/sqrt((x-R/2)^2+y^2+z^2) - 1/sqrt((x+R/2)^2+y^2+z^2)', p: { R: [2, .5, 6, .1] }, n: { R: 'Відстань між ядрами в радіусах Бора' }, L: 6, why: 'Один електрон на два ядра. Парна хвиля зв’язує ядра, непарна розштовхує.' },
    { id: 'cube', pic: 'M23 9h14v16h-14zM23 9l5-6h14l-5 6M42 3v16l-5 6', name: 'Куб', src: 'if(max(abs(x),abs(y),abs(z)) < a/2, -U0, 0)', p: { a: [3, 1, 6, .05], U0: [4, .5, 8, .05] }, n: { a: 'Ребро куба', U0: 'Глибина ями' }, L: 5, why: 'У куба три однакові напрямки, тому другий рівень потрійний.' },
    { id: 'two', pic: 'M20 5a9 9 0 1 0 .01 0M44 5a9 9 0 1 0 .01 0', name: 'Дві кулі', src: 'if((abs(x)-d/2)^2+y^2+z^2 < a^2, -U0, 0)', p: { d: [3.2, 0, 6, .05], a: [1.3, .6, 2.5, .05], U0: [5, .5, 8, .05] }, n: { d: 'Відстань між центрами куль', a: 'Радіус кулі', U0: 'Глибина ями' }, L: 5.5, why: 'Два однакові стани розщеплюються на парний і непарний. Відсувайте кулі й стежте за відстанню між рівнями.' },
    { id: 'osc', pic: 'M16 3Q32 47 48 3', name: 'Осцилятор', src: '(x^2+y^2+k*z^2)/2', p: { k: [1, .3, 4, .05] }, n: { k: 'Жорсткість уздовж z; уздовж x та y вона дорівнює 1' }, L: 5.5, why: 'За k = 1 рівні 3/2, 5/2, 7/2 мають кратність 1, 3, 6.' },
  ];
  const S = { kind: 'atom', atom: 'H', R: 2, U0: 3, src: PRE[0].src, pre: 'ell', P: {}, RG: {}, L: 5.5, lv: 0, m: 0, plane: 'xz', off: 0, zoom: 1, sp: false, tb: false };
  let ui = {}, cloud, cut, side, strip, set_ = [], cur = null, comp, job = 0, timer = 0, gridRes = null, box_, inited = false;
  const kindOf = () => ({ atom: 'atom', ball: 'ball', free: 'free' })[S.kind];
  const names = l => (l === 0 ? [[0, 's']] : l === 1 ? [[1, 'x'], [-1, 'y'], [0, 'z']] : l === 2 ? [[0, 'z²'], [1, 'xz'], [-1, 'yz'], [2, 'x²−y²'], [-2, 'xy']] : Array.from({ length: 2 * l + 1 }, (_, i) => [i - l, 'm = ' + (i - l < 0 ? '−' : '') + Math.abs(i - l)]));

  /* ---- Розрахунки: set_ = [{E, k — кратність, name, l?, r?, u?, psi?[], err?}] ---- */
  function solve() {
    clearTimeout(timer); job++; ui.prog.hidden = true;
    if (S.kind === 'atom') solveAtom(); else if (S.kind === 'ball') solveBall(); else { if (comp.error) return; ui.prog.hidden = false; ui.bar.style.width = '0'; ui.count.textContent = T('Рахую…'); timer = setTimeout(solveFree, 300); return; }
    done();
  }
  function solveAtom() {
    if (S.atom === 'H') { set_ = []; for (let l = 0; l < 4; l++) { const s = QM.solveRadial(r => -1 / r, l, { R: 110, Z: 1, max: 4 - l, n: 900 }); s.E.forEach((E, i) => set_.push({ E, l, n: i + l + 1, k: 2 * l + 1, name: (i + l + 1) + LET[l], r: s.M.x, u: s.u[i].y, w: s.u[i] })); } set_.sort((a, b) => a.n - b.n || a.l - b.l); }
    else { const h = QM.heliumLike(S.atom === 'He' ? 2 : 3); set_ = [{ E: h.eps, l: 0, n: 1, k: 1, name: '1s²', r: h.r, u: h.u, atom: h }]; }
  }
  function solveBall() {
    set_ = []; const U = r => (r < S.R ? -S.U0 : 0);
    for (let l = 0; l < 8; l++) { const s = QM.solveRadial(U, l, { R: Math.max(40, 8 * S.R), breaks: [S.R], max: 8, n: 900 }); if (!s.E.length) break; s.E.forEach((E, i) => set_.push({ E, l, k: 2 * l + 1, name: (i + 1) + LET[l], r: s.M.x, u: s.u[i].y, w: s.u[i] })); }
    set_.sort((a, b) => a.E - b.E);
  }
  const Ufree = () => { const v = Object.assign({}, S.P), f = comp.fn; return (x, y, z) => { v.x = x; v.y = y; v.z = z; return f(v); }; };
  async function solveFree() {
    const id = ++job; QM.cancel3D();
    try {
      const r = await QM.solve3D(Ufree(), { L: S.L, want: 10, live: () => id === job, progress: p => { if (id === job) ui.bar.style.width = Math.round(100 * p) + '%'; } }); if (id !== job) return;
      gridRes = r; set_ = [];
      r.E.forEach((E, i) => { const g = set_[set_.length - 1], raw = r.raw[i]; if (g && raw - g.raw < Math.max(1e-3, .25 * r.err[i])) { g.psi.push(r.psi[i]); g.k++; g.E += (E - g.E) / g.k; g.err = Math.max(g.err, r.err[i]); g.raw = raw; } else set_.push({ E, raw, err: r.err[i], k: 1, psi: [r.psi[i]], n3: r.n, L: r.L, name: '' }); });
      set_.forEach((s, i) => { s.name = 'E' + (i + 1); }); ui.prog.hidden = true; done();
    } catch (e) { if (e !== 'stop') { ui.prog.hidden = true; ui.count.textContent = T('Розрахунок не вдався'); ui.why.textContent = T('Перевірте формулу: у якійсь точці вона не має числового значення.'); } }
  }

  function done() { if (S.lv >= set_.length) S.lv = 0; pick(S.lv, true); }
  function pick(i, keep) { S.lv = i; const s = set_[i]; if (s) { if (s.l !== undefined) { const N = names(s.l).map(v => v[0]); if (!keep || !N.includes(S.m)) S.m = N[s.l === 1 ? 2 : 0]; } else if (!keep || S.m >= s.k || S.m < 0) S.m = 0; } show(!keep); }

  function extent(s) {
    if (s.psi) { const n = s.n3, h = 2 * s.L / n; let tot = 0; const by = new Float64Array(n); for (const p of s.psi) for (let k = 0, o = 0; k < n; k++) for (let j = 0; j < n; j++) for (let x = 0; x < n; x++, o++) { const w = p[o] * p[o]; tot += w; by[Math.min(n - 1, Math.hypot(k + .5 - n / 2, j + .5 - n / 2, x + .5 - n / 2) | 0)] += w; } let c = 0, i = 0; while (i < n - 1 && c < .985 * tot) c += by[i++]; return Math.max(i * h, .2 * s.L); }
    let t = 0; for (let i = 1; i < s.r.length; i++) t += (s.u[i] ** 2 + s.u[i - 1] ** 2) / 2 * (s.r[i] - s.r[i - 1]); let c = 0; for (let i = 1; i < s.r.length; i++) { c += (s.u[i] ** 2 + s.u[i - 1] ** 2) / 2 * (s.r[i] - s.r[i - 1]); if (c > .985 * t) return s.r[i]; } return s.r[s.r.length - 1];
  }
  function show(turn) {
    const s = set_[S.lv]; chips(); readout(); extras();
    if (!s) { cur = null; cloud.points(new Float32Array(0), S.kind === 'ball' ? 1.6 * S.R : S.L, outline()); cut.redraw(); side.redraw(); return; }
    const R = extent(s); let pts, f;
    if (s.psi) { const p = s.psi[S.m]; pts = QM.sampleGrid(p, s.n3, s.L, cloud.max, R); f = QM.trilinear(p, s.n3, s.L); }
    else { const Y = QM.Ylm(s.l, S.m), r = s.r, u = s.u, N = r.length; pts = QM.sampleRadial(r, u, s.l, S.m, cloud.max, R); f = (x, y, z) => { const q = Math.max(r[1], Math.hypot(x, y, z)); if (q >= r[N - 1]) return 0; let a = 0, b = N - 1; while (b - a > 1) { const c = (a + b) >> 1; if (r[c] < q) a = c; else b = c; } return (u[a] + (u[b] - u[a]) * (q - r[a]) / (r[b] - r[a])) / q * Y(x, y, z); }; }
    cur = { f, R, s }; S.off = Math.max(-R, Math.min(R, S.off)); const old = ui.off.range; old.min = -R; old.max = R; old.step = R / 50; ui.off.set(+S.off.toFixed(2)); cloud.points(pts, R, outline()); if (turn) cloud.nudge(); cut.redraw(); side.redraw();
  }
  function outline() {
    const L = [], ring = (f, c, dash, w) => L.push({ p: Array.from({ length: 73 }, (_, i) => f(Math.cos(i * Math.PI / 36), Math.sin(i * Math.PI / 36))), c, dash, w });
    const ell = (a, c, X = 0) => { ring((p, q) => [X + a * p, a * q, 0], 'ink'); ring((p, q) => [X + a * p, 0, c * q], 'ink'); ring((p, q) => [X, a * p, c * q], 'ink'); };
    if (S.kind === 'ball') ell(S.R, S.R); if (S.kind === 'free') { const P = S.P; if (S.pre === 'ell') ell(P.a, P.c); if (S.pre === 'two') { ell(P.a, P.a, P.d / 2); ell(P.a, P.a, -P.d / 2); } if (S.pre === 'cube') { const a = P.a / 2; for (const z of [-a, a]) L.push({ p: [[-a, -a, z], [a, -a, z], [a, a, z], [-a, a, z], [-a, -a, z]] }); for (const x of [-a, a]) for (const y of [-a, a]) L.push({ p: [[x, y, -a], [x, y, a]] }); } if (S.pre === 'h2') for (const x of [-P.R / 2, P.R / 2]) for (const q of [.02, .05]) ell(q * 3, q * 3, x); }
    if (cur || set_.length) { const R = cur ? cur.R : 1, o = S.off; L.push({ p: [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([u, v]) => at3(u * R * .8, v * R * .8, o)), c: 'pencil', dash: [4, 5], w: 1 }); } return L;
  }
  const at3 = (u, v, o) => (S.plane === 'xz' ? [u, o, v] : S.plane === 'xy' ? [u, v, o] : [o, u, v]);

  /* ---- Величини для таблиці ---- */
  function mean(s) {
    if (s.w) return QM.observe(s.w, { U: () => 0 }).x; // хвіст за сіткою враховано точно
    let a = 0, n = 0; for (let i = 1; i < s.r.length; i++) { const h = (s.r[i] - s.r[i - 1]) / 2, p = s.u[i] ** 2, q = s.u[i - 1] ** 2; n += h * (p + q); a += h * (p * s.r[i] + q * s.r[i - 1]); } return a / n;
  }
  /* Вершина |u|²: парабола через три вузли довкола найбільшого. */
  function likely(s) {
    let k = 1; for (let i = 1; i < s.u.length - 1; i++) if (Math.abs(s.u[i]) > Math.abs(s.u[k])) k = i; const [a, b, c] = [k - 1, k, k + 1].map(i => s.r[i]), [A, B, C] = [k - 1, k, k + 1].map(i => s.u[i] ** 2);
    const p = (B - A) / (b - a), q = ((C - B) / (c - b) - p) / (c - a); return (a + b) / 2 - p / (2 * q);
  }
  function nodes(s) { const m = Math.max(...s.u.map(Math.abs)); let n = 0, l = 0; for (const v of s.u) if (Math.abs(v) > 1e-7 * m) { if (l * v < 0) n++; l = Math.sign(v); } return n; }
  const exactR = s => (3 * s.n * s.n - s.l * (s.l + 1)) / 2, isH = () => S.kind === 'atom' && S.atom === 'H';

  /* ---- Спектр водню: рівні до n = 6 дає той самий радіальний розрахунок. ---- */
  const HC = 1239.84; let hyd = null;
  const SER = [[1, 'Серія Лаймана', 'на рівень n = 1, ультрафіолет', 5], [2, 'Серія Бальмера', 'на рівень n = 2, видиме світло', 4], [3, 'Серія Пашена', 'на рівень n = 3, інфрачервоне', 3]];
  function lines() {
    if (!hyd) { const E = QM.solveRadial(r => -1 / r, 0, { R: 180, Z: 1, max: 6, n: 1600, noPsi: true }).E; hyd = []; for (const [a] of SER) for (let b = a + 1; b <= 6; b++) { const d = (E[b - 1] - E[a - 1]) * EH; hyd.push({ a, b, d, nm: HC / d }); } } return hyd;
  }
  /* Наближений колір видимого світла за довжиною хвилі, нм. */
  function light(w) {
    const c = w < 440 ? [(440 - w) / 60, 0, 1] : w < 490 ? [0, (w - 440) / 50, 1] : w < 510 ? [0, 1, (510 - w) / 20] : w < 580 ? [(w - 510) / 70, 1, 0] : w < 645 ? [1, (645 - w) / 65, 0] : [1, 0, 0], k = w < 420 ? .4 + .6 * (w - 380) / 40 : w > 700 ? .4 + .6 * (740 - w) / 40 : 1;
    return 'rgb(' + c.map(v => Math.round(255 * (Math.max(0, v) * k) ** .8)).join(',') + ')';
  }
  const HN = { 3: 'Hα', 4: 'Hβ', 5: 'Hγ', 6: 'Hδ' };
  function drawStrip(sh, g, c) {
    const k = sh.k, a = 380, b = 740, L = 10, W = sh.w - 20, X = w => L + (w - a) / (b - a) * W, y0 = 24 * k, y1 = sh.h - 24 * k; g.fillStyle = document.documentElement.classList.contains('projector') ? c.grid : c.ink; g.fillRect(L, y0, W, y1 - y0);
    const f = g.createLinearGradient(L, 0, L + W, 0); for (let i = 0; i <= 72; i++) f.addColorStop(i / 72, light(a + i / 72 * (b - a))); g.globalAlpha = .28; g.fillStyle = f; g.fillRect(L, y0, W, y1 - y0); g.globalAlpha = 1; g.textAlign = 'center';
    for (const q of lines()) if (q.a === 2) { g.fillStyle = light(q.nm); g.fillRect(X(q.nm) - 1.5, y0, 3, y1 - y0); g.fillStyle = c.ink; g.font = sh.font(13); g.textBaseline = 'bottom'; g.fillText(HN[q.b], X(q.nm), y0 - 4); }
    g.fillStyle = c.soft; g.font = sh.font(12); g.textBaseline = 'top'; for (let w = 400; w <= 700; w += 50) { if (w % 100 && W < 420 * k) continue; g.fillRect(X(w) - .5, y1, 1, 5); g.fillText(String(w), X(w), y1 + 7); } g.textAlign = 'right'; g.fillText(T('нм'), L + W, y1 + 7); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  const table = (cap, head, rows) => el('table', null, cap && el('caption', null, cap), el('thead', null, el('tr', null, head.map(h => el('th', { scope: 'col' }, h)))), el('tbody', null, rows));
  function extras() {
    const h = isH(), rad = S.kind !== 'free'; ui.exB.hidden = !rad; ui.spB.hidden = !h; for (const [b, v] of [[ui.spB, S.sp], [ui.tbB, S.tb]]) b.setAttribute('aria-expanded', String(v)); ui.sp.hidden = !(h && S.sp); ui.tb.hidden = !(rad && S.tb);
    if (!ui.sp.hidden) {
      if (!ui.ser.firstChild) ui.ser.append(...SER.map(([a, name, what]) => table([el('b', null, T(name)), el('span', { class: 'soft' }, T(what))], [T('Перехід'), 'λ, ' + T('нм'), 'ΔE, ' + T('еВ')], lines().filter(q => q.a === a).map(q => el('tr', null, el('td', null, q.b + ' → ' + q.a, a === 2 && el('i', { class: 'hue', style: 'background:' + light(q.nm), 'aria-hidden': 'true' }), a === 2 && HN[q.b]), el('td', null, fmt(q.nm, 1)), el('td', null, fmt(q.d, 3)))))));
      strip.redraw();
    }
    if (!ui.tb.hidden) {
      const n = set_.length, u = S.kind === 'ball' ? '' : ', Eₕ'; ui.tbl.replaceChildren(n ? table(null, [T('Рівень'), 'E' + u, T('кратність'), '⟨r⟩', h && T('⟨r⟩ точно'), T('найімовірніше r'), T('вузлів у ψ(r)')].filter(Boolean), set_.map((s, i) => el('tr', { 'aria-current': i === S.lv ? 'true' : null }, el('th', { scope: 'row' }, s.name), el('td', null, fmt(s.E, 5)), el('td', null, String(s.k)), el('td', null, fmt(mean(s), 3)), h && el('td', null, fmt(exactR(s), 1)), el('td', null, fmt(likely(s), 3)), el('td', null, String(nodes(s)))))) : el('p', null, T('Жодного рівня')));
      ui.tbN.textContent = h ? T('⟨r⟩ точно = (3n² − l(l + 1))/2 радіусів Бора. Найімовірніше r: вершина графіка розподілу.') : S.kind === 'atom' ? T('E: енергія одного електрона в середньому полі іншого. Відстані в радіусах Бора.') : T('⟨r⟩: середня відстань від центра. Найімовірніше r: вершина графіка розподілу.');
    }
  }

  function chips() {
    ui.chips.replaceChildren(...set_.slice(0, 24).map((s, i) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(i === S.lv), onclick: () => pick(i) }, s.l !== undefined ? el('b', null, s.name) : sym(s.name), el('span', null, fmtE(s.E)), s.k > 1 && el('span', { class: 'soft' }, '×' + s.k))));
    const s = set_[S.lv]; ui.or.replaceChildren(); if (s && s.k > 1) ui.or.append(el('span', { class: 'soft' }, T('Однакова енергія, різна форма:')), seg(s.l !== undefined ? names(s.l) : s.psi.map((_, i) => [i, String(i + 1)]), S.m, v => { S.m = v; show(true); }, T('Форма хмари'), 'wrap').root);
  }
  function readout() {
    const s = set_[S.lv], c = ui.count, w = ui.why;
    if (S.kind === 'atom') {
      if (S.atom === 'H') { c.textContent = s.name + ':  E = ' + fmt(s.E, 5) + ' Eₕ = ' + fmt(s.E * EH, 2) + ' ' + T('еВ'); w.textContent = T('Точна відповідь') + ' −1/(2n²) = ' + fmt(-.5 / s.n ** 2, 5) + ' Eₕ. ' + T('Енергія залежить лише від n, тому 2s і 2p збігаються.'); }
      else { const h = s.atom, He = S.atom === 'He', ex = He ? -2.9037 : -7.2799; c.textContent = T(He ? 'Гелій' : 'Йон Li⁺') + ':  E = ' + fmt(h.E, 4) + ' Eₕ = ' + fmt(h.E * EH, 1) + ' ' + T('еВ'); w.textContent = T('Точне значення') + ' ' + fmt(ex, 4) + ' Eₕ. ' + T('Кожен електрон рухається в середньому полі іншого. Відштовхування додає') + ' ' + fmt(h.repulsion, 3) + ' Eₕ; ' + T('решту різниці дає узгоджений рух двох електронів, якого це наближення не бачить.'); }
      return;
    }
    if (S.kind === 'ball') { const n = set_.length, k = set_.reduce((a, q) => a + q.k, 0), t = Math.PI ** 2 / 8 / S.R ** 2; c.textContent = n ? n + ' ' + plural(n, T('рівень'), T('рівні'), T('рівнів')) + ', ' + k + ' ' + plural(k, T('стан'), T('стани'), T('станів')) : T('Жодного рівня'); w.textContent = T('Поріг: перший рівень з’являється, коли') + ' U₀ > π²ħ²/8mR² = ' + fmt(t, 3) + '. ' + (n ? '' : T('Зараз яма мілкіша за поріг.')); return; }
    if (!s) { c.textContent = T('Жодного рівня'); w.textContent = T('Яма замала, щоб утримати частинку. У просторі, на відміну від прямої, поріг є завжди.'); return; }
    const pr = PRE.find(p => p.id === S.pre); c.replaceChildren(sym(s.name), ' = ' + fmtE(s.E) + ' ± ' + fmt(s.err, 3)); let t = pr ? T(pr.why) : T('Похибка оцінена порівнянням двох сіток і впливом стінок ящика.');
    if (S.pre === 'h2') t = T('Повна енергія разом із відштовхуванням ядер:') + ' ' + fmt(set_[0].E + 1 / S.P.R, 3) + ' Eₕ. ' + t; if (gridRes && gridRes.box) t += ' ' + T('Ящик розширено до') + ' ±' + fmt(gridRes.L, 1) + '.'; w.textContent = t;
  }

  /* ---- Зріз ---- */
  function drawCut(sh, g, c) {
    const R = cur ? cur.R : S.L, W = sh.w - (sh.pad.l + 0) * sh.k - sh.pad.r, H = sh.h - sh.pad.t - sh.pad.b * sh.k, q = W / H, a = q > 1 ? R * q : R, b = q > 1 ? R : R / q; sh.view(-a, a, -b, b);
    if (cur) {
      const nx = 180, ny = Math.max(20, Math.round(nx / q)), v = new Float32Array(nx * ny); let m = 1e-12; for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) { const p = at3(-a + (i + .5) / nx * 2 * a, b - (j + .5) / ny * 2 * b, S.off); v[o] = cur.f(...p); m = Math.max(m, Math.abs(v[o])); }
      if (!cur.m || S.off === 0) cur.m = m; const im = g.createImageData(nx, ny), hex = h => { const z = parseInt(h.slice(1), 16); return [z >> 16, z >> 8 & 255, z & 255]; }, P = hex(c.pos), N = hex(c.neg); for (let i = 0; i < v.length; i++) { const k = v[i] > 0 ? P : N, z = Math.min(1, Math.sqrt(Math.abs(v[i]) / Math.max(m, .1 * cur.m))); im.data[4 * i] = k[0]; im.data[4 * i + 1] = k[1]; im.data[4 * i + 2] = k[2]; im.data[4 * i + 3] = 255 * Math.max(0, z * 1.05 - .05); }
      const t = document.createElement('canvas'); t.width = nx; t.height = ny; t.getContext('2d').putImageData(im, 0, 0); sh.axes(S.plane[0], S.plane[1]); g.imageSmoothingEnabled = true; g.drawImage(t, sh.X(-a), sh.Y(b), sh.X(a) - sh.X(-a), sh.Y(-b) - sh.Y(b));
    } else sh.axes(S.plane[0], S.plane[1]);
    if (S.kind === 'atom' || S.kind === 'free' && comp.error) return;
    const U = S.kind === 'ball' ? (x, y, z) => (x * x + y * y + z * z < S.R ** 2 ? -S.U0 : 0) : Ufree(), n = 120, V = []; let lo = Infinity, hi = -Infinity; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const z = Math.max(-1e3, Math.min(1e3, U(...at3(-a + 2 * a * i / n, -b + 2 * b * j / n, S.off)))); V.push(z); lo = Math.min(lo, z); hi = Math.max(hi, z); }
    const s = set_[S.lv], lev = S.kind === 'free' && s && (S.pre === 'h2' || S.pre === 'osc') ? s.E : (lo + hi) / 2; if (!(hi > lo)) return; g.strokeStyle = c.ink; g.lineWidth = 1.5; g.beginPath();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, q4 = [V[o], V[o + 1], V[o + n + 2], V[o + n + 1]], C = [[0, 0], [1, 0], [1, 1], [0, 1]], e = []; for (let k = 0; k < 4; k++) { const A = q4[k], B = q4[(k + 1) % 4]; if ((A < lev) !== (B < lev)) { const p = C[k], r = C[(k + 1) % 4]; let t = 0, t1 = 1; for (let z = 0; z < 9; z++) { const w = (t + t1) / 2, X = i + p[0] + w * (r[0] - p[0]), Y = j + p[1] + w * (r[1] - p[1]); if ((U(...at3(-a + 2 * a * X / n, -b + 2 * b * Y / n, S.off)) < lev) === (A < lev)) t = w; else t1 = w; } e.push([i + p[0] + t * (r[0] - p[0]), j + p[1] + t * (r[1] - p[1])]); } } for (let k = 0; k + 1 < e.length; k += 2) { g.moveTo(sh.X(-a + 2 * a * e[k][0] / n), sh.Y(-b + 2 * b * e[k][1] / n)); g.lineTo(sh.X(-a + 2 * a * e[k + 1][0] / n), sh.Y(-b + 2 * b * e[k + 1][1] / n)); } } g.stroke(); g.setLineDash([]);
  }

  /* ---- Радіальний розподіл або сходинки рівнів ---- */
  function drawSide(sh, g, c) {
    if (!cur || !set_.length) { sh.view(0, 1, -1, 0); sh.axes('r', 'U'); return; } const s = cur.s;
    if (!s.psi) {
      const R = Math.min(s.r[s.r.length - 1], 1.35 * cur.R), d = s.u.map(v => v * v); let m = 0; for (const v of d) m = Math.max(m, v); sh.view(0, R, 0, 1.12 * m); sh.axes('r', '|u|²'.replace('|u|²', '')); sh.clip(() => { if (S.kind === 'ball') { g.fillStyle = QM.alpha(c.pencil, .14); g.fillRect(sh.X(0), 0, sh.X(S.R) - sh.X(0), sh.h); } sh.wave(s.r, d, 0, (sh.Y(0) - sh.Y(1)), { color: c.lvl, pos: c.lvl, alpha: .25, width: 2.4 }); const a = mean(s); g.strokeStyle = c.ink; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(sh.X(a), sh.h); g.lineTo(sh.X(a), sh.Y(1.02 * m)); g.stroke(); g.setLineDash([]); sh.tag('⟨r⟩ = ' + fmt(a, 2), sh.X(a) + 6, sh.pad.t + 14, { size: 14 }); }); return;
    }
    const lo = gridRes.lo > -50 ? Math.min(gridRes.lo, set_[0].E) : set_[0].E * 1.25, hi = S.pre === 'osc' ? set_[set_.length - 1].E * 1.1 : Math.max(gridRes.edge, set_[set_.length - 1].E), sp = hi - lo || 1; sh.view(0, 1, lo - .06 * sp, hi + .08 * sp); sh.axes('', 'E', { noX: true });
    sh.clip(() => { let ly = Infinity; set_.forEach((q, i) => { const y = sh.Y(q.E), on = i === S.lv, w = Math.min(.09, .6 / q.k); g.fillStyle = QM.alpha(c.lvl, .16); const e = sh.Y(q.E - q.err) - y; g.fillRect(sh.X(.1), y - e, sh.X(.72) - sh.X(.1), 2 * e); g.strokeStyle = on ? c.lvl : c.ink; g.lineWidth = on ? 4 : 2; for (let k = 0; k < q.k; k++) { g.beginPath(); g.moveTo(sh.X(.41 + (k - q.k / 2) * w + .008), y); g.lineTo(sh.X(.41 + (k + 1 - q.k / 2) * w - .008), y); g.stroke(); } if (ly - y > 15 * sh.k) { sh.tag('E', sh.X(.76), y, { math: true, size: 15, sub: String(i + 1) + (q.k > 1 ? '  ×' + q.k : '') }); ly = y; } }); });
  }

  /* ---- Керування ---- */
  function usePre(id) { const p = PRE.find(q => q.id === id); S.pre = id; S.src = p.src; S.RG = {}; S.P = {}; for (const k in p.p) { S.RG[k] = p.p[k]; S.P[k] = p.p[k][0]; } S.L = p.L; S.lv = 0; S.m = 0; comp = QM.compile(S.src, ['x', 'y', 'z']); }
  function sync(text = true) {
    ui.kind.set(S.kind); ui.atomB.hidden = S.kind !== 'atom'; ui.ballB.hidden = S.kind !== 'ball'; ui.freeB.hidden = S.kind !== 'free'; ui.atom.set(S.atom); ui.R.set(S.R); ui.U0.set(S.U0); ui.pre.set(S.pre); ui.L.set(S.L); ui.plane.set(S.plane); ui.zoom.set(S.zoom); cloud.zoom = S.zoom; ui.off.set(+S.off.toFixed(2));
    if (text) { ui.f.value = S.src; ui.err.textContent = ''; ui.f.setAttribute('aria-invalid', 'false'); }
    math(ui.tex, comp, 'U'); const N = (PRE.find(p => p.id === S.pre) || {}).n || {}; ui.par.replaceChildren(...comp.params.flatMap(k => { const r = S.RG[k] || QM.defaultParam(k); return [slider({ label: el('span', null, sym(k), N[k] && el('small', null, T(N[k]))), name: k, value: S.P[k], min: r[1], max: Math.max(r[2], S.P[k]), step: r[3], hardMax: 100, on: v => { S.P[k] = v; solve(); } }).root]; }));
  }
  const note = s => el('p', { class: 'note' }, s);
  function csv() {
    const rad = S.kind !== 'free', L = [T('Рівень') + ';E;' + T('кратність') + (rad ? ';⟨r⟩;' + T('найімовірніше r') + ';' + T('вузлів у ψ(r)') : ''), ...set_.map(s => [s.name, s.E, s.k, ...(rad ? [mean(s).toPrecision(7), likely(s).toPrecision(6), nodes(s)] : [])].join(';'))]; if (isH() && S.sp) L.push('', T('Перехід') + ';λ, ' + T('нм') + ';ΔE, ' + T('еВ'), ...lines().map(q => q.b + ' → ' + q.a + ';' + q.nm.toPrecision(6) + ';' + q.d.toPrecision(6))); if (cur && !cur.s.psi) { L.push('', 'r;u(r)'); cur.s.r.forEach((r, i) => L.push(r.toPrecision(7) + ';' + cur.s.u[i].toPrecision(7))); } save('prostir.csv', QM.csvText(L), 'text/csv');
  }
  function init(box) {
    box_ = box; const a = el('canvas'), b = el('canvas', { class: 'over', tabindex: 0, role: 'img', 'aria-label': T('Хмара ймовірності. Обертайте мишею або стрілками.') }), cc = el('canvas', { role: 'img', 'aria-label': T('Зріз ψ площиною') }), sc = el('canvas', { role: 'img', 'aria-label': T('Рівні та розподіл') });
    ui.count = el('div', { class: 'count' }); ui.why = el('p', { class: 'why' }); ui.chips = el('div', { class: 'chips' }); ui.or = el('div', { class: 'row' }); ui.bar = el('i'); ui.prog = el('div', { class: 'prog', hidden: true, role: 'progressbar', 'aria-label': T('Розрахунок') }, ui.bar);
    ui.kind = seg([['atom', T('Атом')], ['ball', T('Сферична яма')], ['free', T('Своя U(x, y, z)')]], S.kind, v => { S.kind = v; S.lv = 0; S.m = 0; set_ = []; sync(); solve(); }, T('Задача'));
    ui.atom = seg([['H', T('Водень')], ['He', T('Гелій')], ['Li', 'Li⁺']], S.atom, v => { S.atom = v; S.lv = 0; solve(); }, T('Атом')); ui.R = slider({ label: sym('R'), name: 'R', value: S.R, min: .3, max: 5, step: .05, on: v => { S.R = v; solve(); } }); ui.U0 = slider({ label: sym('U0'), name: 'U0', value: S.U0, min: .05, max: 10, step: .05, on: v => { S.U0 = v; solve(); } });
    ui.pre = seg(PRE.map(p => [p.id, T(p.name), pic(p.pic)]), S.pre, v => { usePre(v); sync(); solve(); }, T('Приклади'), 'cards'); ui.tex = el('div', { class: 'tex' });
    ui.f = el('textarea', { class: 'field', id: 'fxyz', rows: 2, spellcheck: 'false', autocapitalize: 'off', oninput: () => { const c = QM.compile(ui.f.value.replace(/\n/g, ' '), ['x', 'y', 'z']); ui.err.textContent = c.error || ''; ui.f.setAttribute('aria-invalid', String(!!c.error)); if (c.error) return; comp = c; S.src = ui.f.value; const pr = PRE.find(p => p.src === S.src); S.pre = pr ? pr.id : 'own'; const P = {}; for (const k of c.params) { S.RG[k] = S.RG[k] || QM.defaultParam(k); P[k] = S.P[k] === undefined ? S.RG[k][0] : S.P[k]; } S.P = P; sync(false); solve(); } });
    ui.err = el('p', { class: 'err', 'aria-live': 'polite' }); ui.par = el('div', { class: 'group' }); ui.L = slider({ label: T('Пів ребра ящика'), value: S.L, min: 2, max: 15, step: .5, on: v => { S.L = v; solve(); } });
    ui.atomB = group(null, ui.atom.root, el('p', null, T('Відстань у радіусах Бора, енергія в Гартрі (27.21 еВ).'))); ui.ballB = group(null, ui.R.root, note(T('Радіус ями') + '.'), ui.U0.root, note(T('Глибина ями') + '. ' + T('Зменшуйте її, доки не зникне останній рівень.'))); ui.freeB = group(null, ui.pre.root, el('label', { for: 'fxyz' }, sym('U'), '(', sym('x'), ', ', sym('y'), ', ', sym('z'), ') ='), ui.f, ui.err, ui.tex, ui.par, ui.L.root, note(T('Хвиля має згаснути раніше, ніж дійде до стінок ящика.')));
    ui.plane = seg([['xz', 'xz'], ['xy', 'xy'], ['yz', 'yz']], S.plane, v => { S.plane = v; if (cur) cur.m = 0; cloud.lines = outline(); cloud.redraw(); cut.redraw(); }, T('Площина')); ui.off = slider({ label: T('Зсув площини'), value: 0, min: -5, max: 5, step: .1, on: v => { S.off = v; cloud.lines = outline(); cloud.redraw(); cut.redraw(); } }); ui.zoom = slider({ label: T('Наближення'), value: 1, min: .5, max: 4, step: .1, on: v => { S.zoom = v; cloud.zoom = v; cloud.redraw(); } });
    const tog = (k, name) => { const b = btn(name, () => { S[k] = !S[k]; extras(); }); b.setAttribute('aria-controls', 'sp-' + k); return b; }, st = el('canvas', { role: 'img', 'aria-label': T('Видимі лінії водню на шкалі довжин хвиль') });
    ui.exB = el('div', { class: 'row' }, ui.spB = tog('sp', T('Спектральні лінії')), ui.tbB = tog('tb', T('Таблиця рівнів'))); ui.ser = el('div', { class: 'series' }); ui.tbl = el('div', { class: 'wide', tabindex: 0, role: 'region', 'aria-label': T('Таблиця рівнів') }); ui.tbN = el('p', { class: 'soft' });
    ui.sp = el('div', { class: 'plate', id: 'sp-sp', hidden: true }, el('div', { class: 'strip' }, st), ui.ser, el('p', { class: 'soft' }, T('λ = hc/ΔE, де hc = 1239.84 еВ нм. Ядро вважаємо нерухомим: через його рух справжні λ більші приблизно на 0.05 %.'))); ui.tb = el('div', { class: 'plate', id: 'sp-tb', hidden: true }, ui.tbl, ui.tbN);
    box.append(el('div', { class: 'bench' }, el('div', { class: 'sheets' }, el('div', { class: 'readout', 'aria-live': 'polite' }, ui.count, ui.why), el('div', { class: 'sheet cloud' }, a, b, ui.prog), ui.chips, ui.or, ui.exB, ui.sp, ui.tb, el('div', { class: 'pair' }, el('figure', null, el('div', { class: 'sheet small' }, cc), ui.capA = el('figcaption', null, T('Зріз ψ площиною. Лінія: край ями або межа, до якої дійшла б класична частинка.'))), el('figure', null, el('div', { class: 'sheet small' }, sc), ui.capB = el('figcaption')))),
      el('div', { class: 'tools' }, group(T('Задача'), ui.kind.root, ui.atomB, ui.ballB, ui.freeB), group(T('Зріз'), ui.plane.root, ui.off.root), group(T('Хмара'), ui.zoom.root, el('p', null, T('Де точок більше, там частинку частіше знаходять. Фіолетові: ψ > 0, помаранчеві: ψ < 0.')), el('div', { class: 'row' }, btn(T('Зберегти PNG'), () => cloud.png('khmara.png')), btn(T('Зберегти CSV'), csv))))));
    cloud = new QM.Cloud(a, b, { note: st => T('поділка') + ' ' + st + (S.kind === 'atom' || S.pre === 'h2' && S.kind === 'free' ? ' a₀' : '') }); cut = new Sheet(cc, drawCut); side = new Sheet(sc, (sh, g, c) => { drawSide(sh, g, c); const t = cur && cur.s.psi ? T('Рівні. Кількість рисок: кратність, смуга: похибка.') : T('Імовірність знайти частинку на відстані r від центра.'); if (ui.capB.textContent !== t) ui.capB.textContent = t; });
    strip = new Sheet(st, drawStrip); usePre('ell'); inited = true; sync(); solve();
  }
  function get() { const o = { k: kindOf(), lv: S.lv, n: S.m, pl: S.plane }; if (S.off) o.o = +S.off.toFixed(3); if (S.zoom !== 1) o.zm = S.zoom; if (S.sp) o.sp = 1; if (S.tb) o.tb = 1; if (S.kind === 'atom') o.a = S.atom; if (S.kind === 'ball') { o.R = S.R; o.U = S.U0; } if (S.kind === 'free') { o.f = S.src; o.L = S.L; for (const k in S.P) o['p_' + k] = S.P[k]; } return o; }
  function set(o) {
    const num = (v, d, a, b) => { const n = parseFloat(v); return isFinite(n) ? Math.min(b, Math.max(a, n)) : d; }; S.kind = ['atom', 'ball', 'free'].includes(o.k) ? o.k : 'atom'; S.atom = ['H', 'He', 'Li'].includes(o.a) ? o.a : 'H'; S.R = num(o.R, 2, .1, 10); S.U0 = num(o.U, 3, .01, 50); S.plane = ['xz', 'xy', 'yz'].includes(o.pl) ? o.pl : 'xz'; S.off = num(o.o, 0, -50, 50); S.zoom = num(o.zm, 1, .5, 4); S.sp = !!o.sp; S.tb = !!o.tb;
    if (o.f) { const c = QM.compile(o.f, ['x', 'y', 'z']); if (c.error) QM.toast(T('Формулу з посилання не вдалося прочитати')); else { const pr = PRE.find(p => p.src === o.f); if (pr) usePre(pr.id); else { S.pre = 'own'; S.src = o.f; comp = c; S.P = {}; S.RG = {}; } for (const k of c.params) { S.RG[k] = S.RG[k] || QM.defaultParam(k); S.P[k] = num(o['p_' + k], S.P[k] === undefined ? S.RG[k][0] : S.P[k], -1e3, 1e3); } } S.L = num(o.L, S.L, 1, 30); }
    S.lv = num(o.lv, 0, 0, 40) | 0; S.m = num(o.n, 0, -9, 20) | 0; set_ = []; sync(); solve();
  }
  QM.tabs.space = { name: 'Простір', shot: () => { cloud.paint(); const t = el('canvas', { width: cloud.cv.width, height: cloud.cv.height }), g = t.getContext('2d'); g.drawImage(cloud.cv, 0, 0); g.drawImage(cloud.ov, 0, 0); return t.toDataURL('image/png'); }, init, get, set, enter: () => cloud.nudge(), show: () => { if (inited) { cloud.redraw(); cut.redraw(); side.redraw(); strip.redraw(); } }, redraw: () => { cloud.redraw(); cut.redraw(); side.redraw(); strip.redraw(); }, presets: PRE, result: () => ({ set: set_, S, box: gridRes, lines, mean, likely, nodes }) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
