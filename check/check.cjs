/* Звірка ядра з точними розв'язками: node check/check.cjs */
require('../js/solver.js'); require('../js/tdse.js');
const fs = require('fs'), path = require('path');
for (const f of ['solver3d.js', 'expr.js']) if (fs.existsSync(path.join(__dirname, '../js', f))) require('../js/' + f);
const QM = globalThis.QM;
let bad = 0;
const row = (name, got, ref, tol) => {
  const g = [].concat(got), r = [].concat(ref), err = Math.max(...r.map((v, i) => Math.abs(g[i] - v))), ok = g.length === r.length && err <= tol;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(44)} похибка ${err.toExponential(1).padStart(8)} (допуск ${tol.toExponential(0)})${ok ? '' : '  ' + g + ' | ' + r}`);
};
const root = (f, a, b) => { for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; } return (a + b) / 2; };
const box = (d, a) => x => Math.abs(x) < a / 2 ? -d : 0;
function wellExact(U0, a) {
  const out = [], kmax = Math.sqrt(2 * U0);
  for (let n = 0; ; n++) {
    const F = k => k * a - n * Math.PI - 2 * Math.atan(Math.sqrt(Math.max(0, kmax * kmax - k * k)) / k);
    if (F(kmax) < 0) return out; out.push(root(F, 1e-12, kmax) ** 2 / 2 - U0);
  }
}
console.log('— Одновимірні ями');
row('Прямокутна яма U0=5, a=2', QM.solve1D(box(5, 2), -5, 5).E, wellExact(5, 2), 1e-10);
row('Та сама, стрибок не на вузлі: a=2.0137', QM.solve1D(box(5, 2.0137), -5, 5).E, wellExact(5, 2.0137), 1e-9);
row('Дуже глибока U0=400, a=3 (перші 27)', QM.solve1D(box(400, 3), -5, 5, { n: 1200 }).E, wellExact(400, 3), 1e-8);
row('Мілка вільна яма U0=0.001: рівень є', QM.solve1D(box(1e-3, 2), -5, 5).E, wellExact(1e-3, 2), 1e-12);
row('Осцилятор, 8 рівнів', QM.solve1D(x => x * x / 2, -9, 9, { max: 8 }).E, [...Array(8)].map((_, i) => i + .5), 1e-6);
row('Пешль–Теллер U0=10', QM.solve1D(x => -10 / Math.cosh(x) ** 2, -12, 12).E, [-8, -4.5, -2, -.5], 2e-6);
{ const m = QM.solve1D(x => 10 * (1 - Math.exp(-.5 * x)) ** 2, -3, 40, { n: 1600 }), w = .5 * Math.sqrt(20); row('Морзе D=10, α=0.5, 9 рівнів', m.E, [...Array(9)].map((_, n) => w * (n + .5) - (n + .5) ** 2 / 8), 1e-6); }
{ const has = s => QM.solve1D(box(s, 1), -3, 3, { wallAt: -.5, noPsi: true }).total; let a = .5, b = 3; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (has(m)) b = m; else a = m; } row('Поріг зі стінкою, π²/8', b, Math.PI ** 2 / 8, 1e-5); }
{ const r = QM.solve1D(x => Math.abs(Math.abs(x) - 3) < 1 ? -60 : 0, -8, 8, { max: 4 }); let o = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) { let s = 0; const { x, y } = r.psi[i], z = r.psi[j].y; for (let q = 1; q < x.length; q++) s += (x[q] - x[q - 1]) * (y[q] * z[q] + y[q - 1] * z[q - 1]) / 2; o = Math.max(o, Math.abs(s)); } row('Вироджена подвійна яма: ортогональність ψ', o, 0, 1e-4); }
{ const p = 1.6, one = QM.mesh(box(6, 1), QM.makeNodes(-p / 2, p / 2, 200, [-.5, .5])), bs = QM.bands(one, -6, 0), w8 = QM.solve1D(x => { const c = Math.round(x / p + 3.5); return c >= 0 && c < 8 && Math.abs(x - (c - 3.5) * p) < .5 ? -6 : 0; }, -9, 9).E; row('Зони: краї першої', bs[0], [-4.451, -3.669], 1e-3); row('8 ям: 8 рівнів усередині першої зони', w8.filter(e => e > bs[0][0] && e < bs[0][1]).length, 8, 0); }
console.log('— Тривимірні сферичні задачі');
{ const U = r => r < 2 ? -3 : 0, s = l => QM.solveRadial(U, l, { R: 40, breaks: [2] }).E; row('Куля R=2, U0=3: 1s, 2s', s(0), [-2.1643321, -.0577575], 1e-5); row('                1p', s(1), [-1.3235934], 1e-5); row('                1d', s(2), [-.3255744], 1e-5); row('                l=3 рівнів немає', s(3).length, 0, 0); }
row('Водень, n = 1…4 (l=0)', QM.solveRadial(r => -1 / r, 0, { R: 120, Z: 1, max: 4 }).E, [1, 2, 3, 4].map(n => -.5 / n / n), 1e-6);
row('Водень, l = 1 і 2', [QM.solveRadial(r => -1 / r, 1, { R: 120, Z: 1, max: 1 }).E[0], QM.solveRadial(r => -1 / r, 2, { R: 120, Z: 1, max: 1 }).E[0]], [-1 / 8, -1 / 18], 1e-6);
row('Гелій, Хартрі–Фок', QM.heliumLike(2).E, -2.8616800, 2e-5);
row('Li⁺, Хартрі–Фок', QM.heliumLike(3).E, -7.2364152, 5e-5);
console.log('— Тунелювання');
{ const M = QM.mesh(box(-2, 2), QM.makeNodes(-1.5, 1.5, 300, [-1, 1])), ex = E => { const K = Math.sqrt(2 * Math.abs(2 - E)), s = E < 2 ? Math.sinh(2 * K) : Math.sin(2 * K); return 1 / (1 + 4 * s * s / (4 * E * Math.abs(2 - E))); }; row('T(E) прямокутного бар’єра', [.5, 1.5, 3].map(E => QM.transmission(M, E, 0, 0)), [.5, 1.5, 3].map(ex), 1e-12);
  const P = new QM.Packet1D(box(-2, 2), -100, 100, 4000, .02); P.gauss(-30, 1.7, 4); P.step(2000); let a = 0, b = 0; for (let k = .01; k < 4; k += .002) { const w = Math.exp(-2 * 16 * (k - 1.7) ** 2); a += w * QM.transmission(M, k * k / 2, 0, 0); b += w; } row('Пакет: T проти спектрального T(E)', P.prob(1, 101), a / b, 5e-4); row('Пакет: збереження норми', P.prob(-101, 101), 1, 1e-10); }
if (QM.selfTest3D) for (const t of QM.selfTest3D()) row(...t);
if (QM.compile) { const f = (s, v = {}) => { const c = QM.compile(s, ['x']); return c.error ? c.error : c.fn(Object.assign({}, v)); }; row('Формули', [f('-2^2'), f('2x', { x: 3 }), f('-U0*exp(-x²/a²)', { x: 1, U0: 2, a: 1 }), f('if(abs(x)<1, -5, 0)', { x: .5 }), f('1/2x', { x: 4 }), f('2^3^2')], [-4, 6, -2 / Math.E, -5, 2, 512], 1e-12); }
{ // Усі готові форми та приклади мають читатися й давати числа.
  for (const f of ['potentials.js', 'ui.js', 'volume3d.js', 'tab-space.js', 'tab-tunnel.js']) require('../js/' + f);
  const bad = []; const go = (list, vars, key) => { for (const p of list) { const c = QM.compile(p.src, vars); if (c.error) { bad.push(p.id + ': ' + c.error); continue; } const v = {}; for (const k of c.params) if (p[key][k]) v[k] = p[key][k][0]; else bad.push(p.id + ': ' + k); for (const x of [-1.3, .4, 2.7]) { Object.assign(v, { x, y: .3, z: -.7 }); if (!isFinite(c.fn(v))) bad.push(p.id + ': NaN'); } } };
  go(QM.shapes, ['x'], 'params'); go(QM.tabs.space.presets, ['x', 'y', 'z'], 'p'); go(QM.tabs.tunnel.presets, ['x'], 'p'); if (bad.length) console.log(bad.join('\n')); row('Готові форми та приклади', bad.length, 0, 0);
}
{ const t = 2 * Math.PI / 1.2, h = .08, w = new QM.Wave2D(512, 96, h), E = (1 - Math.cos(t * h)) / h ** 2; w.setV(x => (x > 0 && x < .3 ? 1.1 * E : 0)); w.gauss(-6, 0, t, 1.6, 40); // широкий фронт = одновимірна задача
  const M = QM.mesh(x => (x > 0 && x < .3 ? 1.1 * E : 0), QM.makeNodes(-.1, .4, 60, [0, .3])); let a = 0, b = 0; for (let i = -80; i <= 80; i++) { const q = t + i / 80 * 1.3, g = Math.exp(-2 * 1.6 ** 2 * (q - t) ** 2); a += g * QM.transmission(M, (1 - Math.cos(q * h)) / h ** 2, 0, 0); b += g; }
  const n = w.norm(); w.step(Math.round(12 / t / w.dt)); let s = 0; for (let j = 40; j < 56; j++) for (let i = 0; i < 512; i++) if (w.X(i) > .4) s += w.re[j * 512 + i] ** 2 + w.im[j * 512 + i] ** 2; let r = 0; for (let j = 40; j < 56; j++) for (let i = 0; i < 512; i++) r += w.re[j * 512 + i] ** 2 + w.im[j * 512 + i] ** 2; void n; row('2D-хвиля: T стінки проти T(E)', s / r, a / b, 2e-2); }
console.log('— Величини й квазікласика');
{ require('../js/observe.js'); const os = QM.solve1D(x => x * x / 2, -9, 9, { max: 5 }), ob = os.psi.map(w => QM.observe(w, os)); row('Осцилятор: Δx·Δp = n + ½', ob.map(o => o.xp), [.5, 1.5, 2.5, 3.5, 4.5], 1e-6); row('Осцилятор: ⟨T⟩ = E/2 (віріал)', ob.map((o, i) => o.T), [.25, .75, 1.25, 1.75, 2.25], 1e-6); row('Осцилятор: поза ямою, erfc(1)', ob[0].out, .1572992, 1e-4);
  const sh = (id, P, X, from, wall) => { const p = QM.shapes.find(s => s.id === id), f = QM.compile(p.src).fn, v = Object.assign({}, P), U = x => { v.x = x; return f(v); }; return [U, QM.solve1D(U, from, X, { wallAt: wall, n: 1400 })]; };
  for (const [id, P, X, from, wall] of [['box', { U0: 6, a: 2 }, 5, -5, null], ['box', { U0: 6, a: 2 }, 5, -5, -1], ['pt', { U0: 6, a: 1 }, 14, -14, null], ['pt', { U0: 6, a: 1 }, 14, -14, 0], ['osc', { k: 2 }, 9, -9, null], ['osc', { k: 2 }, 9, -9, 0], ['morse', { D: 8, c: .5 }, 40, -4, null], ['step', { U0: 5, a: 2, U1: 3 }, 6, -6, null]]) { const [, r] = sh(id, P, X, from, wall), e = QM.exact(id, P, wall !== null, 40), n = Math.min(4, r.E.length); row('Точна формула: ' + id + (wall !== null ? ' зі стінкою' : ''), r.E.slice(0, n), e.slice(0, n), 2e-5); if (id !== 'osc') row('            рівнів стільки ж', r.total, e.length, 0); }
  { const w = QM.solve1D(box(6, 2), -5, 5), o = QM.observe(w.psi[2], w), k = Math.sqrt(-2 * w.E[2]), y = w.psi[2], i = y.x.findIndex(v => v >= 1 - 1e-9); row('Яма: частка поза краями', o.out, y.y[i] ** 2 / k, 1e-5); }
  row('Бор–Зоммерфельд: осцилятор точно', QM.bohr(x => x * x / 2, -9, 9, null, 0, 40, 4), [.5, 1.5, 2.5, 3.5], 1e-5); row('Бор–Зоммерфельд: осцилятор зі стінкою', QM.bohr(x => x * x / 2, -9, 9, 0, 0, 40, 3), [1.5, 3.5, 5.5], 1e-5);
  row('Квазікласична T: exp(−2κa)', QM.wkbT(x => (Math.abs(x) < 1 ? 5 : 0), 3, -2, 2), Math.exp(-8), 1e-5); row('Таблиця з файлу', [].concat(...QM.readTable('x;U\n1,5;-2\n-1;0,25\n')), [-1, .25, 1.5, -2], 0); }
console.log('— Практикум, варіанти 1…99');
{ require('../js/tasks.js'); const X = QM.tabs.tasks, bad = [], all = new Set(); let peak = 1, thr = 0;
  for (let v = 1; v <= 99; v++) { const key = [];
    for (const t of X.tasks) { const p = t.set(v), A = t.ans(p), good = Object.fromEntries(A.map(q => [q.k, q.text])), miss = (k, w) => { if (t.check(p, Object.assign({}, good, { [k]: w }))[0]) bad.push(`${t.id}, варіант ${v}: зараховано ${k} = ${w}`); }; key.push(p);
      if (!t.check(p, good)[0]) bad.push(`${t.id}, варіант ${v}: еталон ${JSON.stringify(good)} не зараховано`);
      if (v % 9 === 0) for (const q of A) if (typeof q.v === 'number') miss(q.k, String(q.v * 1.12)); else for (const o of t.fields.find(f => f[0] === q.k)[2]) if (o !== q.v) miss(q.k, o);
      if (t.id === 't7') { const l = p.b / 2 + p.a, M = QM.mesh(x => (Math.abs(x) > p.b / 2 && Math.abs(x) < l ? p.U : 0), QM.makeNodes(-l, l, 300, [-p.b / 2, p.b / 2])); peak = Math.min(peak, QM.transmission(M, A[0].v, 0, 0)); }
      if (t.id === 't8' && v % 9 === 0) { const n = U => QM.solveRadial(r => (r < p.R ? -U : 0), 1, { R: 40, breaks: [p.R], n: 900, noPsi: true }).total; let a = .1, b = 12; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (n(m)) b = m; else a = m; } thr = Math.max(thr, Math.abs(b / A[0].v - 1)); } }
    all.add(JSON.stringify(key)); }
  if (bad.length) console.log(bad.slice(0, 20).join('\n')); row(`Еталон зараховано, хибне ні (завдань: ${X.tasks.length})`, bad.length, 0, 0); row('Різних варіантів', all.size, 99, 0); row('Резонанс: T у першому максимумі', peak, 1, 1e-6); row('Поріг рівня 1p: ядро проти π²/(2R²)', thr, 0, 2e-4);
  Object.assign(X.work(), { v: 7, name: '=1+1;"x"', group: '@КН-21', t: null, a: { t2: { E: '-2.5' }, t3: { b: '+cmd' } }, ok: { t2: true }, n: { t2: 2 } }); const c = X.csv().split('\r\n')[1]; row('CSV: формула стає текстом, число числом', Number(c.startsWith(`"'=1+1;""x""";'@КН-21;7;`) && c.includes(';-2,5;так;2;') && c.includes(";'+cmd;ні;0;")), 1, 0); }
{ const t = process.hrtime.bigint(); for (let i = 0; i < 20; i++) QM.solve1D(box(10 + i * .01, 4), -6, 6); console.log(`\nЯма з 6 рівнями: ${(Number(process.hrtime.bigint() - t) / 2e7).toFixed(1)} мс на розрахунок`); }
console.log(bad ? `\nНе збіглося: ${bad}` : '\nУсе збіглося'); process.exit(bad ? 1 : 0);
