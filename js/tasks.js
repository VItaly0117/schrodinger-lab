/* Практикум: числа залежать від варіанта, перевірка рахує те саме ядро. Викладач може лишити в посиланні лише частину завдань. */
(function (root) {
  'use strict';
  const QM = root.QM, T = QM.T, { el, fmt, btn, sym } = QM, KEY = 'qm-work';
  let W = { v: 1, name: '', group: '', a: {}, n: {}, ok: {}, c: {}, t: null }, shots = {}, box_, ask = null;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.a) W = Object.assign(W, s); } catch (e) { /* немає збереженого */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(W)); } catch (e) { /* приватний режим */ } };
  const num = s => parseFloat(String(s).replace(',', '.').replace('−', '-')), pick = (v, k, n) => (v * k + (v * v) % 7) % n;
  const box = (U0, a) => QM.solve1D(x => (Math.abs(x) < a / 2 ? -U0 : 0), -20, 20, { breaks: [-a / 2, a / 2], noPsi: true }).E;
  const twin = (U0, a, b) => QM.solve1D(x => { const y = Math.abs(x); return y > b / 2 && y < b / 2 + a ? -U0 : 0; }, -25, 25, { breaks: [-b / 2 - a, -b / 2, b / 2, b / 2 + a], noPsi: true }).E;
  const Tr = (U0, a, E) => QM.transmission(QM.mesh(x => (Math.abs(x) < a / 2 ? U0 : 0), QM.makeNodes(-a / 2 - .2, a / 2 + .2, 100, [-a / 2, a / 2])), E, 0, 0);
  const near = (x, y, r) => Math.abs(x - y) <= r * Math.abs(y);

  const pair = (U0, a, b) => { const l = b / 2 + a, M = QM.mesh(x => { const y = Math.abs(x); return y > b / 2 && y < l ? U0 : 0; }, QM.makeNodes(-l - .3, l + .3, 260, [-l, -b / 2, b / 2, l])); return E => QM.transmission(M, E, 0, 0); };
  const spread = p => { const r = QM.solve1D(x => (Math.abs(x) < p.a / 2 ? -p.U : 0), -5, 5, { breaks: [-p.a / 2, p.a / 2], max: 3 }); return r.psi.map(w => QM.observe(w, r)); };
  const peak = p => QM.firstPeak(pair(p.U, p.a, p.b), .02, p.U);
  /* Допуски перевірки. t1, t8: частка від глибини; t2, t5, t7: енергія; t3: частка від розщеплення; t4: частка від T; t6: добуток. */
  const TOL = { t1: .025, t2: .02, t3: .06, t4: .08, t5: .04, t6: .003, t7: .02, t8: .025 };

  /* sol(p) дає еталон [поле, значення, знаків]; з нього нижче складено ans(p) для сторінки викладача. */
  const TASKS = [
    { id: 't1', title: 'Поріг глибини', shot: 'states', set: v => ({ a: +(1 + .1 * pick(v, 7, 16)).toFixed(1) }),
      text: p => [T('Зліва від ями стоїть стінка, ширина ями') + ' a = ' + p.a + '. ' + T('Зменшуйте глибину U₀ і знайдіть найменшу, за якої рівень ще є. Потім поверніть вільний край і перевірте, чи є поріг тепер.')],
      go: p => ['states', { f: '-U0*well(x, a)', p_U0: 4, p_a: p.a, X: 5, w: 'a' }], fields: [['U', 'Найменша глибина U₀'], ['q', 'Чи є поріг без стінки?', ['так', 'ні']]],
      hint: 'Увімкніть карту рівнів і ведіть точку вниз до межі між 0 і 1. Точне значення глибини вписуйте в поле біля повзунка.',
      sol: p => [['U', Math.PI ** 2 / 8 / p.a ** 2, 3], ['q', 'ні']],
      check: (p, a) => { const e = Math.PI ** 2 / 8 / p.a ** 2, x = num(a.U); return [near(x, e, TOL.t1) && a.q === 'ні', !near(x, e, TOL.t1) ? (box2(x, p.a) ? T('За такої глибини рівень є. Спробуйте меншу.') : T('За такої глибини рівня немає. Спробуйте більшу.')) : a.q !== 'ні' ? T('Глибину знайдено. Тепер зменшуйте глибину ями з вільним краєм: чи зникає рівень?') : T('Так: поріг дорівнює π²/(8a²), а без стінки рівень є завжди.')]; } },
    { id: 't2', title: 'Рівень власноруч', shot: 'states', set: v => ({ U: 4 + .5 * pick(v, 5, 11), a: +(1.2 + .1 * pick(v, 3, 8)).toFixed(1) }),
      text: p => [T('Яма') + ' U = −U₀·exp(−x²/a²), U₀ = ' + p.U + ', a = ' + p.a + '. ' + T('Програма сховала енергії. Рухайте лінію E і знайдіть другий рівень: у його ψ рівно один нуль.')],
      go: p => ['states', { f: '-U0*exp(-x^2/a^2)', p_U0: p.U, p_a: p.a, X: 6, m: 'hand', q: 1, E: -p.U * .97 }], fields: [['E', 'Енергія другого рівня E₂']],
      hint: 'Стежте, куди тікає ψ праворуч. Коли вона міняє напрям утечі, ви щойно пройшли рівень.',
      sol: p => [['E', QM.solve1D(x => -p.U * Math.exp(-x * x / p.a / p.a), -9, 9, { noPsi: true }).E[1], 3]],
      check: (p, a) => { const E = QM.solve1D(x => -p.U * Math.exp(-x * x / p.a / p.a), -9, 9, { noPsi: true }).E, x = num(a.E); return [Math.abs(x - E[1]) < TOL.t2, Math.abs(x - E[1]) < TOL.t2 ? T('Так, це другий рівень.') : Math.abs(x - E[0]) < .03 ? T('Це перший рівень: його ψ не має нулів. Підніміть E вище.') : T('Тут рівня немає: ψ росте без меж.')]; } },
    { id: 't3', title: 'Дві ями і розщеплення', shot: 'states', set: v => ({ U: 5 + .5 * pick(v, 3, 7), a: +(1 + .1 * pick(v, 5, 6)).toFixed(1), g: +(.1 + .02 * pick(v, 7, 11)).toFixed(2) }),
      text: p => [T('Дві однакові ями: U₀ =') + ' ' + p.U + ', a = ' + p.a + '. ' + T('Підберіть відстань b між ними так, щоб різниця E₂ − E₁ дорівнювала') + ' ' + p.g + '.'],
      go: p => ['states', { f: '-U0*wells(x, 2, a, b)', p_U0: p.U, p_a: p.a, p_b: 1.5, X: 5 }], fields: [['b', 'Відстань між ямами b']], hint: 'Розщеплення спадає приблизно як exp(−κb): кожен однаковий крок по b зменшує його в однакову кількість разів.',
      sol: p => { const f = b => { const E = twin(p.U, p.a, b); return Math.log((E[1] - E[0]) / p.g); }; let b = .5, c = 1, u = f(b), v = f(c); for (let i = 0; i < 12 && Math.abs(v) > 1e-6; i++) { const z = Math.max(.02, c - v * (c - b) / (v - u)); b = c; u = v; c = z; v = f(c); } return [['b', c, 3]]; }, // ln розщеплення майже лінійний за b, тож січні збігаються за кілька кроків
      check: (p, a) => { const b = num(a.b); if (!(b > .01 && b < 10)) return [false, T('Відстань має бути додатною.')]; const E = twin(p.U, p.a, b), g = E[1] - E[0]; return [near(g, p.g, TOL.t3), near(g, p.g, TOL.t3) ? T('Так, розщеплення') + ' ' + fmt(g, 3) + '.' : T('За такої відстані розщеплення') + ' ' + fmt(g, 3) + '.']; } },
    { id: 't4', title: 'Прозорість бар’єра', shot: 'tunnel', set: v => ({ U: 4 + .5 * pick(v, 5, 9), E: +(1 + .2 * pick(v, 3, 8)).toFixed(1), T: [.01, .02, .05, .1][pick(v, 3, 4)] }),
      text: p => [T('Прямокутний бар’єр: U₀ =') + ' ' + p.U + ', ' + T('енергія частинки E =') + ' ' + p.E + '. ' + T('За якої товщини a крізь нього проходить частка T(E) =') + ' ' + 100 * p.T + ' %?'],
      go: p => ['tunnel', { k: 'line', f: 'U0*well(x, a)', p_U0: p.U, p_a: .5, E: p.E, s: 5 }], fields: [['a', 'Товщина бар’єра a']], hint: 'Дивіться на нижній графік: там T саме для цієї енергії. Пакет містить різні енергії, тож у нього частка трохи інша.',
      sol: p => { let l = .02, h = 6; for (let i = 0; i < 40; i++) { const m = (l + h) / 2; if (Tr(p.U, m, p.E) > p.T) l = m; else h = m; } return [['a', (l + h) / 2, 3]]; },
      check: (p, a) => { const x = num(a.a); if (!(x > 0 && x < 20)) return [false, T('Товщина має бути додатною.')]; const t = Tr(p.U, x, p.E); return [near(t, p.T, TOL.t4), near(t, p.T, TOL.t4) ? T('Так, T =') + ' ' + fmt(100 * t, 2) + ' %.' : T('За такої товщини T =') + ' ' + fmt(100 * t, 2) + ' %.']; } },
    { id: 't5', title: 'Таємнича яма', shot: 'states', set: v => { let U = 5 + .5 * pick(v, 7, 13), a = +(1.6 + .1 * pick(v, 5, 9)).toFixed(1); return { U, a, E: box(U, a) }; },
      text: p => [T('Прямокутна яма з вільними краями має такі рівні:') + ' ' + p.E.map(e => fmt(e, 3)).join('; ') + '. ' + T('Знайдіть її глибину U₀ та ширину a.')],
      go: () => ['states', { f: '-U0*well(x, a)', p_U0: 4, p_a: 1, X: 5 }], fields: [['U', 'Глибина U₀'], ['a', 'Ширина a']], hint: 'Глибина більша за |E₁|. Ширина керує відстанню між рівнями. Вгадайте глибину, підженіть шириною E₁, подивіться на E₂ і виправте глибину.',
      sol: p => [['U', p.U, 1], ['a', p.a, 1]],
      check: (p, a) => { const U = num(a.U), w = num(a.a); if (!(U > 0 && w > 0 && U < 200 && w < 30)) return [false, T('Обидва числа мають бути додатними.')]; const E = box(U, w), ok = E.length === p.E.length && E.every((e, i) => Math.abs(e - p.E[i]) < TOL.t5); return [ok, ok ? T('Так, спектр збігається.') : T('Ваша яма має рівні:') + ' ' + (E.length ? E.slice(0, 8).map(e => fmt(e, 3)).join('; ') : T('жодного')) + '.']; } },
    { id: 't6', title: 'Невизначеність', shot: 'states', set: v => ({ U: 5 + .5 * pick(v, 5, 11), a: +(2.1 + .05 * pick(v, 3, 9)).toFixed(2) }),
      text: p => [T('Прямокутна яма з вільними краями: U₀ =') + ' ' + p.U + ', a = ' + p.a + '. ' + T('Відкрийте таблицю величин і знайдіть добуток Δx·Δp для першого та третього рівнів. Лишайте три знаки після крапки.')],
      go: p => ['states', { f: '-U0*well(x, a)', p_U0: p.U, p_a: p.a, X: 5, tb: 1 }], fields: [['x1', 'Δx·Δp першого рівня'], ['x3', 'Δx·Δp третього рівня'], ['q', 'Чи може добуток бути меншим за ½?', ['так', 'ні']]],
      hint: 'Множте Δx і Δp того самого рівня, в одиницях ħ. Потім змініть форму, глибину чи ширину ями й подивіться, до якого числа добуток можна наблизити.',
      sol: p => { const o = spread(p); return [['x1', o[0].xp, 3], ['x3', o[2].xp, 3], ['q', 'ні']]; },
      check: (p, a) => {
        const o = spread(p), x = num(a.x1), z = num(a.x3), is = (u, w) => Math.abs(u - w) <= TOL.t6, one = is(x, o[0].xp), three = is(z, o[2].xp), part = (u, w) => is(u, w.dx) || is(u, w.dp);
        if (one && three) return [a.q === 'ні', a.q === 'ні' ? T('Так. Рівно ½ дає лише гаусова ψ, як у першого рівня осцилятора, а менше не буває.') : T('Обидва добутки знайдено. Тепер змініть форму ями: до якого числа можна наблизити добуток першого рівня?')];
        if (Math.abs(x - o[0].xp) < .01 && Math.abs(z - o[2].xp) < .01) return [false, T('Майже правильно. Впишіть обидва добутки з трьома знаками після крапки.')];
        return [false, !one && part(x, o[0]) || !three && part(z, o[2]) ? T('Це лише один множник. Потрібен добуток Δx на Δp.') : one ? (is(z, o[1].xp) ? T('Перший рівень правильно. Друге число належить другому рівню: у його ψ один нуль, а в третього їх два.') : T('Перший рівень правильно. Перевірте третій.')) : three ? T('Третій рівень правильно. Перевірте перший.') : is(x, o[2].xp) && is(z, o[0].xp) ? T('Рівні переплутано місцями.') : T('Обидва добутки інші. Перевірте, чи в ями саме ці глибина й ширина.')];
      } },
    { id: 't7', title: 'Резонанс двох бар’єрів', shot: 'tunnel', set: v => ({ U: 5 + .5 * pick(v, 3, 7), a: +(.3 + .05 * pick(v, 2, 3)).toFixed(2), b: +(1.2 + .1 * pick(v, 5, 8)).toFixed(1) }),
      text: p => [T('Два однакові бар’єри: U₀ =') + ' ' + p.U + ', a = ' + p.a + ', ' + T('відстань між ними') + ' b = ' + p.b + '. ' + T('На графіку T(E) знайдіть енергію першого максимуму: там пара бар’єрів стає прозорою.')],
      go: p => ['tunnel', { k: 'line', f: 'U0*wells(x, 2, a, b)', p_U0: p.U, p_a: p.a, p_b: p.b, E: 3, s: 8 }], fields: [['E', 'Енергія першого максимуму E'], ['q', 'Чому там прозоро?', ['енергія вища за бар’єри', 'відбиті хвилі гасять одна одну', 'на цій енергії бар’єри тонші'], 'wide']],
      hint: 'Ведіть зелену лінію на нижньому графіку до першої вершини зліва. Вершина вузька, тому соті частки вписуйте в поле біля повзунка енергії. Щоб зрозуміти причину, порівняйте з одним бар’єром: у нього нижче за U₀ вершин немає.',
      sol: p => [['E', peak(p), 3], ['q', 'відбиті хвилі гасять одна одну']],
      check: (p, a) => {
        const t = pair(p.U, p.a, p.b), e = peak(p), x = num(a.E); if (!(x > 0 && x < 100)) return [false, T('Енергія має бути додатною.')];
        if (Math.abs(x - e) <= TOL.t7) return [a.q === 'відбиті хвилі гасять одна одну', a.q === 'відбиті хвилі гасять одна одну' ? T('Так: між бар’єрами вміщується стояча хвиля, а хвилі, відбиті від двох бар’єрів, гасять одна одну.') : a.q === 'енергія вища за бар’єри' ? T('Енергію знайдено. Порівняйте її з висотою бар’єрів.') : T('Енергію знайдено. Але форма бар’єрів від енергії не залежить. Подумайте, що робить хвиля між ними.')];
        let low = 1; for (let i = 1; i < 80; i++) low = Math.min(low, t(e + (x - e) * i / 80)); const T0 = T('За такої енергії T =') + ' ' + fmt(100 * t(x), 1) + ' %. ';
        return [false, T0 + (x > e && low < .8 * t(x) ? T('Це вже інша частина кривої. Перша вершина лежить лівіше.') : Math.abs(x - e) < .15 ? T('Вершина зовсім поруч. Змінюйте E на соті частки.') : T('Це не вершина.'))];
      } },
    { id: 't8', title: 'Коли з’являється p-рівень', shot: 'space', set: v => ({ R: +(1 + .05 * pick(v, 9, 41)).toFixed(2) }),
      text: p => [T('Сферична яма радіуса') + ' R = ' + p.R + '. ' + T('Змінюйте глибину U₀ і знайдіть найменшу, за якої з’являється перший рівень з l = 1. У програмі він називається 1p.')],
      go: p => ['space', { k: 'ball', R: p.R, U: +(1.6 / p.R ** 2).toFixed(2) }], fields: [['U', 'Глибина U₀, за якої з’являється 1p'], ['k', 'Скільки станів має цей рівень?']],
      hint: 'Під хмарою є список рівнів: літера s означає l = 0, літера p означає l = 1. Зловіть глибину, за якої 1p щойно з’явився, а точне значення вписуйте в поле біля повзунка. Кількість станів видно з форм хмари для однієї енергії.',
      sol: p => [['U', Math.PI ** 2 / 2 / p.R ** 2, 3], ['k', 3, 0]],
      check: (p, a) => { const e = Math.PI ** 2 / 2 / p.R ** 2, x = num(a.U), ok = near(x, e, TOL.t8); return [ok && num(a.k) === 3, !ok ? (near(x, e / 4, TOL.t8) ? T('За такої глибини з’являється 1s, а в нього l = 0. Шукайте 1p.') : x < e ? T('За такої глибини рівня 1p ще немає. Спробуйте більшу.') : T('За такої глибини рівень 1p уже є. Спробуйте меншу.')) : num(a.k) === 3 ? T('Так: поріг дорівнює π²/(2R²), а m набуває трьох значень: −1, 0 і 1.') : T('Глибину знайдено. Тепер зробіть яму трохи глибшою, оберіть 1p і порахуйте різні форми хмари з цією енергією.')]; } },
  ];
  for (const t of TASKS) t.ans = p => t.sol(p).map(([k, v, d]) => ({ k, name: t.fields.find(f => f[0] === k)[1], v, text: typeof v === 'number' ? fmt(v, d) : v }));
  const box2 = (U0, a) => U0 > 0 && QM.countBound(x => (x < a ? -U0 : 0), 0, 8, 0) > 0;

  /* ---- Набір завдань: null означає всі ---- */
  const active = () => TASKS.map((t, i) => i + 1).filter(n => !W.t || W.t.includes(n));
  const parse = s => { const L = [...new Set(String(s || '').split('.').map(Number))].filter(n => Number.isInteger(n) && n > 0 && n <= TASKS.length).sort((a, b) => a - b); return L.length && L.length < TASKS.length ? L : null; };
  const variant = s => Math.min(99, Math.max(1, parseInt(s, 10) || 1));
  W.v = variant(W.v); W.t = Array.isArray(W.t) ? parse(W.t.join('.')) : null;
  const begun = () => Object.values(W.a).some(a => Object.values(a).some(Boolean)) || Object.values(W.c).some(Boolean) || Object.values(W.n).some(Boolean);
  /* Адреса з параметрами має йти за сторінкою, інакше після оновлення повернеться старий варіант. */
  const keep = () => { if (root.location && /^#tasks\?/.test(root.location.hash) && QM.linkOf) root.history.replaceState(null, '', QM.linkOf('tasks')); };
  const turn = n => { W.v = n; W.a = {}; W.n = {}; W.ok = {}; W.c = {}; shots = {}; ask = null; store(); render(); keep(); };
  async function copy(url, done) {
    try { await navigator.clipboard.writeText(url); QM.toast(done); }
    catch (e) { const a = el('textarea', { style: 'position:fixed;opacity:0' }); a.value = url; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); QM.toast(ok ? done : T('Не вдалося скопіювати. Виділіть кінець адреси й скопіюйте самі.')); }
  }

  function card(n) {
    const t = TASKS[n - 1], p = t.set(W.v), A = W.a[t.id] = W.a[t.id] || {}, res = el('p', { 'aria-live': 'polite' }), show = (ok, m) => { res.className = ok ? 'ok' : 'no'; res.textContent = m; };
    // Змінена відповідь ще не перевірена, тож залік за стару знімаємо.
    const put = (k, v) => { A[k] = v; if (W.ok[t.id]) { W.ok[t.id] = false; total(); } res.textContent = ''; store(); };
    const ins = t.fields.map(([k, name, opts, cls]) => {
      const id = t.id + k; let f; if (opts) f = el('select', { class: 'field', id, onchange: () => put(k, f.value) }, el('option', { value: '' }, '…'), opts.map(o => el('option', { value: o }, T(o)))); else f = el('input', { class: 'field', id, inputmode: 'decimal', autocomplete: 'off', oninput: () => put(k, f.value), onkeydown: e => { if (e.key === 'Enter') go(); } }); f.value = A[k] || ''; return el('div', { class: 'ans ' + (cls || '') }, el('label', { for: id }, T(name)), f);
    });
    const go = () => { if (t.fields.some(([k, , opts]) => !A[k] || (!opts && !isFinite(num(A[k]))))) { show(false, t.fields.some(f => f[2]) ? T('Впишіть числа й оберіть відповідь зі списку.') : T('Впишіть відповідь числом у кожне поле.')); return; } const [ok, m] = t.check(p, A); W.n[t.id] = (W.n[t.id] || 0) + 1; W.ok[t.id] = ok; store(); show(ok, m); total(); };
    const note = el('textarea', { class: 'field', rows: 2, id: t.id + 'c', oninput: () => { W.c[t.id] = note.value; store(); } }); note.value = W.c[t.id] || ''; if (W.ok[t.id]) show(true, T('Зараховано.'));
    const pic = el('div', { class: 'shot' }), draw = () => pic.replaceChildren(...(shots[t.id] ? [el('img', { src: shots[t.id], alt: T('Графік до завдання') + ' ' + n })] : [])); draw();
    return el('section', { class: 'task' }, el('h2', null, n + '. ' + T(t.title)), t.text(p).map(s => el('p', null, s)), el('div', { class: 'row' }, btn(T('Відкрити дослід'), () => { const [id, o] = t.go(p); QM.visit(id, o); }, 'main'), QM.tabs[t.shot].shot && btn(T('Додати графік до звіту'), () => { const z = QM.tabs[t.shot]; const R = document.documentElement.classList, dark = R.contains('projector'), tab = document.getElementById('tab-' + t.shot).classList; try { R.remove('projector'); tab.add('on'); QM.resetColors(); // схований аркуш не має розміру й не перемалюється
       shots[t.id] = z.shot(); draw(); } catch (e) { QM.toast(T('Спершу відкрийте дослід.')); } finally { tab.remove('on'); R.toggle('projector', dark); QM.resetColors(); if (z.redraw && shots[t.id]) z.redraw(); } })), el('div', { class: 'anss' }, ins, btn(T('Перевірити'), go)), res, el('details', null, el('summary', null, T('Підказка')), el('p', null, T(t.hint))), el('label', { for: t.id + 'c' }, T('Висновок')), note, pic);
  }
  const score = () => T('Зараховано') + ' ' + active().filter(n => W.ok[TASKS[n - 1].id]).length + ' ' + T('з') + ' ' + active().length;
  let sum; const total = () => { if (sum) sum.textContent = score(); };
  function report() {
    const R = document.getElementById('report') || document.body.appendChild(el('div', { id: 'report' })), d = new Date();
    R.replaceChildren(el('h1', null, T('Рівняння Шредінгера: звіт')), el('p', null, [W.name, W.group, T('варіант') + ' ' + W.v, d.toLocaleDateString(QM.lang === 'en' ? 'en-GB' : 'uk-UA')].filter(Boolean).join(', ')), el('p', null, (W.t ? T('Набір: завдання') + ' ' + W.t.join(', ') : T('Набір: усі завдання')) + '. ' + score() + '.'),
      ...active().map(n => { const t = TASKS[n - 1], p = t.set(W.v), A = W.a[t.id] || {}; return el('section', null, el('h2', null, n + '. ' + T(t.title)), t.text(p).map(s => el('p', null, s)), el('p', null, t.fields.map(([k, f]) => T(f) + (/\?$/.test(f) ? ' ' : ': ') + (A[k] ? T(A[k]).replace(/^-/, '−') : '—')).join('; ') + '. ' + (W.ok[t.id] ? T('Зараховано.') : T('Не зараховано.')) + ' ' + T('Спроб:') + ' ' + (W.n[t.id] || 0) + '.'), W.c[t.id] && el('p', null, T('Висновок') + ': ' + W.c[t.id]), shots[t.id] && el('img', { src: shots[t.id], alt: '' })); }));
    setTimeout(() => window.print(), 80);
  }

  /* Клітинка CSV. Число лишається числом (з комою, як чекає Excel), а текст, схожий на формулу, стає просто текстом. */
  function cell(s) {
    s = String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim();
    if (/^[−+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) { const v = s.replace('−', '-').replace('+', ''); return QM.lang === 'en' ? v.replace(',', '.') : v.replace('.', ','); }
    if (/^[=+\-−@＝＋－＠]/.test(s)) s = "'" + s;
    return /[;,"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  /* Стовпці однакові за будь-якого набору, щоб рядки різних студентів складалися в одну таблицю. */
  function csv() {
    const H = [T('Прізвище та ім’я'), T('Група'), T('Варіант')], L = [W.name, W.group, W.v], A = active();
    TASKS.forEach((t, i) => { const on = A.includes(i + 1), a = W.a[t.id] || {}, h = (i + 1) + '. '; for (const [k, name] of t.fields) { H.push(h + T(name)); L.push(on && a[k] ? T(a[k]) : ''); } H.push(h + T('зараховано'), h + T('спроб')); L.push(on ? (W.ok[t.id] ? T('так') : T('ні')) : '', on ? W.n[t.id] || 0 : ''); });
    return [H, L].map(r => r.map(cell).join(QM.lang === 'en' ? ',' : ';')).join('\r\n') + '\r\n';
  }
  const saveCsv = () => QM.save(['praktykum', W.v, W.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')].filter(Boolean).join('-') + '.csv', csv(), 'text/csv');

  /* Блок викладача: галочки лише складають посилання, сторінка від них не змінюється. */
  function teacher() {
    const on = new Set(active()), tail = el('code'), fix = el('input', { type: 'checkbox', onchange: () => upd() }), hash = () => '#tasks?' + new URLSearchParams(Object.assign({ t: [...on].sort((a, b) => a - b).join('.') }, fix.checked ? { v: W.v } : {}));
    const upd = () => { tail.textContent = on.size ? hash() : '…'; go.disabled = !on.size; }, go = btn(T('Скопіювати посилання на набір'), () => copy(location.href.split('#')[0] + hash(), T('Посилання на набір скопійовано')), 'main');
    const box = el('details', { class: 'kit' }, el('summary', null, T('Для викладача: зібрати набір')), el('p', null, T('Позначте завдання й надішліть посилання. Студент побачить тільки їх.')),
      el('div', { class: 'kit-list' }, TASKS.map((t, i) => { const c = el('input', { type: 'checkbox', onchange: () => { if (c.checked) on.add(i + 1); else on.delete(i + 1); upd(); } }); c.checked = on.has(i + 1); return el('label', { class: 'check' }, c, (i + 1) + '. ' + T(t.title)); })),
      el('label', { class: 'check' }, fix, T('Задати всім варіант') + ' ' + W.v), el('div', { class: 'row' }, go), el('p', { class: 'soft' }, T('Якщо в студентів своя копія програми, їм досить дописати це в адресі після index.html:') + ' ', tail)); upd(); return box;
  }
  function render() {
    if (!box_) return; sum = el('p', { class: 'count' }); const v = el('input', { class: 'field', id: 'var', type: 'number', min: 1, max: 99, onchange: () => { const n = variant(v.value); if (n !== W.v) turn(n); else v.value = n; } }); v.value = W.v;
    const tx = (k, id, name) => { const f = el('input', { class: 'field', id, autocomplete: 'off', oninput: () => { W[k] = f.value; store(); } }); f.value = W[k]; return el('div', { class: 'ans' }, el('label', { for: id }, name), f); };
    box_.replaceChildren(el('div', { class: 'prose' }, el('h2', null, T('Практикум')),
      ask !== null && el('div', { class: 'kit-ask', role: 'alert' }, el('p', null, T('У посиланні варіант') + ' ' + ask + ', ' + T('а тут уже є відповіді до варіанта') + ' ' + W.v + '. ' + T('Перехід їх зітре.')), el('div', { class: 'row' }, btn(T('Лишити варіант') + ' ' + W.v, () => { ask = null; render(); keep(); }, 'main'), btn(T('Перейти до варіанта') + ' ' + ask, () => turn(ask)))),
      el('p', null, T('Числа в завданнях залежать від варіанта, тож у кожного вони свої. Відповідь перевіряє той самий розрахунок, що малює графіки.')), teacher(),
      el('div', { class: 'anss' }, tx('name', 'nm', T('Прізвище та ім’я')), tx('group', 'gr', T('Група')), el('div', { class: 'ans' }, el('label', { for: 'var' }, T('Варіант')), v)), el('p', { class: 'soft' }, T('Дані лишаються в цьому браузері й нікуди не надсилаються. Новий варіант стирає відповіді.')),
      W.t && el('div', { class: 'row kit-now' }, el('p', null, T('Набір викладача: завдання') + ' ' + W.t.join(', ') + '.'), btn(T('Показати всі завдання'), () => { W.t = null; store(); render(); keep(); })),
      active().map(card), el('div', { class: 'row end' }, sum, btn(T('Надрукувати звіт або зберегти PDF'), report, 'main'), btn(T('Зберегти результат CSV'), saveCsv)))); total();
  }
  /* v без t — уся робота, t без v — варіант лишається студентові. */
  const get = () => Object.assign({ v: ask === null ? W.v : ask }, W.t ? { t: W.t.join('.') } : {});
  function set(o) {
    if (o.v === undefined && o.t === undefined) return; W.t = parse(o.t); ask = null; const n = parseInt(o.v, 10) > 0 ? variant(o.v) : W.v;
    if (n !== W.v && begun()) ask = n; else if (n !== W.v) { turn(n); return; } store(); render(); keep();
  }
  QM.tabs.tasks = { name: 'Практикум', init: b => { box_ = b; render(); }, get, set, tasks: TASKS, tol: TOL, work: () => W, csv };
})(typeof globalThis !== 'undefined' ? globalThis : this);
