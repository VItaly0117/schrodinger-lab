/* Розділ «Досліди»: готові досліди для заняття й пошук по дослідах, термінах і теорії.
   Числа в реченнях «Побачите» пораховано тим самим ядром. */
(function (root) {
  'use strict';
  const QM = root.QM, T = QM.T, { el, btn } = QM, NS = 'http://www.w3.org/2000/svg', PI = Math.PI;
  const src = id => QM.shapes.find(s => s.id === id).src, at = (id, P) => { const f = QM.compile(src(id)).fn, v = Object.assign({}, P); return x => { v.x = x; return f(v); }; };

  /* ---- Рисунки. Кожен малює справжні U, рівні та ψ цього досліду, а не умовну ямку. ---- */
  const W = 96, H = 44, frame = (a, b, lo, hi) => [x => 2 + (x - a) / (b - a) * (W - 4), y => H - 3 - (Math.min(y, hi) - lo) / (hi - lo) * (H - 6)];
  const path = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  function curve(f, a, b, F, n = 480) { const P = []; let q = null; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, X = F[0](x), Y = F[1](f(x)); if (q !== null && Math.abs(Y - q) > 6) { const m = X - (W - 4) / n / 2; P.push([m, q], [m, Y]); } P.push([X, Y]); q = Y; } return path(P); }
  /* Рівень видно лише там, де U < E: так на папері позначають межі руху. */
  function inside(U, E, a, b, F, n = 480) { let d = '', on = false; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, v = U(x) < E; if (v !== on || v && i === n) { d += (v && !on ? 'M' : 'L') + F[0](x).toFixed(1) + ' ' + F[1](E).toFixed(1); on = v; } } return d; }
  function svg(parts) { const n = QM.pic(parts[0][1]); n.setAttribute('viewBox', `0 0 ${W} ${H}`); n.replaceChildren(...parts.map(([c, d]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); p.setAttribute('d', d); return p; })); return n; }
  function well(U, a, b, lo, hi, o = {}) {
    const F = frame(a, b, lo, hi), r = QM.solve1D(U, o.a === undefined ? a : o.a, o.b || b, { wallAt: o.wall, max: o.max || 12, noPsi: !o.psi }), L = r.E.filter(e => e < hi).map(e => ['l', inside(U, e, o.wall === undefined ? a : o.wall, b, F)]);
    const P = [...L, ['u', curve(U, a, b, F)]]; if (o.wall !== undefined) P.push(['m', path([[F[0](o.wall), 1], [F[0](o.wall), H - 1]])]); if (o.psi) P.unshift(...o.psi(r, F)); return svg(P);
  }
  const rho = (r, k, base, s, F) => { const { x, y } = r.psi[0], z = r.psi[1].y; return path(Array.from(x, (v, i) => [F[0](v), F[1](base + s * (y[i] + k * z[i]) ** 2 / 2)]).filter((_, i) => i % 6 === 0)); };
  const bar = (U, E, a, b, hi) => { const F = frame(a, b, 0, hi); return svg([['l', path([[2, F[1](E)], [W - 2, F[1](E)]])], ['u', curve(U, a, b, F)]]); };
  const oval = (a, c) => { const k = 9, X = W / 2, Y = H / 2, A = (a * k).toFixed(1), C = (c * k).toFixed(1), l = (X - a * k).toFixed(1), arc = (r, s) => `M${l} ${Y}A${A} ${r} 0 0 ${s} ${(X + a * k).toFixed(1)} ${Y}`; return svg([['u', arc(C, 1) + arc(C, 0)], ['s', arc((a * k * .28).toFixed(1), 0)]]); };
  function slits() { // хвилі в масштабі досліду: λ = 1, d = 5, ширина щілин 1.2
    const k = 3.4, X = 20, Y = H / 2, d = 2.5 * k, s = .6 * k, r = [d + s, d - s]; let p = '', n = '';
    for (const c of [-d, d]) for (let i = 1; i <= 9; i++) { const R = i * k * 1.8, q = R * .62, y0 = Y + c - q, y1 = Y + c + q, x = X + Math.sqrt(R * R - q * q), a = `M${x.toFixed(1)} ${y0.toFixed(1)}A${R.toFixed(1)} ${R.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y1.toFixed(1)}`; if (i % 2) p += a; else n += a; }
    return svg([['p', p], ['n', n], ['u', `M${X} 1V${Y - r[0]}M${X} ${Y - r[1]}V${Y + r[1]}M${X} ${Y + r[0]}V${H - 1}`]]);
  }

  /* ---- Досліди: група, термін-тег, куди веде, рисунок, [назва, що зробити, що видно] двома мовами. ---- */
  const GROUPS = [['well', 'Яма й рівні'], ['time', 'Час'], ['space', 'Простір'], ['tunnel', 'Тунелювання'], ['wave', 'Хвилі й щілини']];
  const LABS = [
    { id: 'count', g: 'well', tag: 'riven', go: ['states', { f: src('box'), p_U0: 6, p_a: 1, X: 5 }], pic: () => well(at('box', { U0: 6, a: 3 }), -3, 3, -6.6, 1),
      uk: ['Скільки рівнів вміщає яма', 'Ведіть ширину a від 1 до 4 і лічіть рівні.', 'За a = 1, 2, 3, 4 рівнів стає 2, 3, 4, 5. Кожен новий з’являється біля верхнього краю ями.'],
      en: ['How many levels a well holds', 'Move the width a from 1 to 4 and count the levels.', 'At a = 1, 2, 3, 4 there are 2, 3, 4, 5 levels. Each new one appears at the top edge of the well.'] },
    { id: 'wall', g: 'well', tag: 'porih', go: ['states', { f: src('box'), p_U0: .5, p_a: 2, X: 5, w: 'a', map: 1 }], pic: () => well(at('box', { U0: .8, a: 2 }), -2, 4, -.95, .3, { wall: -1, b: 9 }),
      uk: ['Поріг ями біля стінки', 'Зліва стоїть стінка. Зменшуйте глибину U₀ від 0.5, доки рівень не зникне.', 'За U₀ = 0.35 рівень ще є, за 0.30 його вже немає. Формула π²ħ²/8ma² дає 0.308.'],
      en: ['Threshold of a well next to a wall', 'There is a wall on the left. Lower the depth U₀ from 0.5 until the level vanishes.', 'At U₀ = 0.35 the level is still there, at 0.30 it is gone. The formula π²ħ²/8ma² gives 0.308.'] },
    { id: 'shallow', g: 'well', tag: 'zviaz', go: ['states', { f: src('box'), p_U0: .5, p_a: 2, X: 5 }], pic: () => well(at('box', { U0: .5, a: 2 }), -5, 5, -.62, .35),
      uk: ['Мілка яма без порога', 'Та сама яма, але обидва краї вільні. Зменшіть U₀ до 0.05.', 'Рівень лишається: E₁ = −0.0044, зовсім близько до краю ями. На прямій без стінки один рівень є за будь-якої глибини.'],
      en: ['A shallow well without a threshold', 'The same well with both edges free. Lower U₀ to 0.05.', 'The level stays: E₁ = −0.0044, very close to the edge of the well. On a line without a wall there is a level at any depth.'] },
    { id: 'depth', g: 'well', tag: 'porih', go: ['states', { f: src('box'), p_U0: 6, p_a: 2, X: 5, gr: 'U0' }], pic: () => { const F = frame(0, 20, -20, 1), L = [[], [], [], []]; for (let i = 0; i <= 80; i++) { const U = 20 * i / 80 + .01; QM.exact('box', { U0: U, a: 2 }, false, 4).forEach((e, n) => L[n].push([F[0](U), F[1](e)])); } return svg([...L.map(p => ['l', path(p)]), ['u', path([[F[0](0), F[1](0)], [F[0](20), F[1](-20)]])], ['s', path([[2, F[1](0)], [W - 2, F[1](0)]])]]); },
      uk: ['Рівні від глибини', 'Ширина стала, a = 2. На нижньому графіку тягніть зелену лінію від малих U₀ до 20.', 'Другий, третій і четвертий рівні з’являються за U₀ = 1.23, 4.93 і 11.10. Ці числа відносяться як 1 : 4 : 9.'],
      en: ['Levels against depth', 'The width is fixed, a = 2. On the lower plot drag the green line from small U₀ up to 20.', 'The second, third and fourth levels appear at U₀ = 1.23, 4.93 and 11.10. These numbers are in the ratio 1 : 4 : 9.'] },
    { id: 'row', g: 'well', tag: 'zona', go: ['states', { f: src('row'), p_N: 2, p_U0: 6, p_a: 1, p_b: .6, X: 8, z: 1 }], pic: () => well(at('row', { N: 5, U0: 6, a: 1, b: .6 }), -5, 5, -6.6, 1),
      uk: ['Від рівня до зони', 'Збільшуйте кількість ям N від 1 до 8. Зелена смуга показує зону нескінченного ряду.', 'Нижній рівень ділиться на N рівнів, і всі вони лежать між −4.451 і −3.669. Ям більшає, а краї смуги стоять на місці.'],
      en: ['From a level to a band', 'Raise the number of wells N from 1 to 8. The green strip is the band of an endless row.', 'The lowest level splits into N levels, all between −4.451 and −3.669. The number of wells grows, but the edges of the band stay put.'] },
    { id: 'osc', g: 'well', tag: 'hw', go: ['states', { f: src('osc'), p_k: 1, X: 6 }], pic: () => well(at('osc', { k: 1 }), -3.6, 3.6, -.3, 5.4, { a: -6, b: 6 }),
      uk: ['Осцилятор: однакові сходинки', 'Подивіться на відстані між рівнями, потім змініть жорсткість k з 1 на 4.', 'Сусідні рівні розділяє ħω: 1 за k = 1 і 2 за k = 4, бо ω = √(k/m). Найнижчий рівень лежить на висоті ħω/2, а не на дні.'],
      en: ['Oscillator: equal steps', 'Look at the distances between levels, then change the stiffness k from 1 to 4.', 'Neighbouring levels are ħω apart: 1 at k = 1 and 2 at k = 4, because ω = √(k/m). The lowest level is ħω/2 above the bottom, not at the bottom.'] },
    { id: 'morse', g: 'well', tag: 'dysots', go: ['states', { f: src('morse'), p_D: 8, p_c: .5, X: 20 }], pic: () => well(at('morse', { D: 8, c: .5 }), -2, 11, -8.8, 2.2, { a: -3, b: 20 }),
      uk: ['Морзе: як рветься молекула', 'Порівняйте проміжки між рівнями знизу вгору.', 'Рівнів вісім, проміжки між ними 1.75, 1.50, 1.25 і далі до 0.25. Щоб розірвати зв’язок із найнижчого рівня, треба 7.03, а не вся глибина 8.'],
      en: ['Morse: how a molecule breaks', 'Compare the gaps between levels from the bottom up.', 'There are eight levels with gaps 1.75, 1.50, 1.25 and so on down to 0.25. Breaking the bond from the lowest level takes 7.03, not the full depth 8.'] },
    { id: 'heis', g: 'well', tag: 'nevyzn', go: ['states', { f: src('osc'), p_k: 1, X: 6, tb: 1 }], pic: () => { const F = frame(-3.2, 3.2, 0, .62), g = x => Math.exp(-x * x) / Math.sqrt(PI), s = Math.SQRT1_2; return svg([['p', curve(g, -3.2, 3.2, F)], ['l', path([[F[0](-s), F[1](g(s))], [F[0](s), F[1](g(s))]])], ['s', path([[2, F[1](0)], [W - 2, F[1](0)]])]]); },
      uk: ['Невизначеність', 'У таблиці величин під графіком знайдіть Δx, Δp та їхній добуток. Потім змініть k з 1 на 4.', 'У першого рівня Δx зменшується з 0.707 до 0.500, а Δp росте з 0.707 до 1.000. Добуток лишається 0.5, у наступних рівнів 1.5 і 2.5.'],
      en: ['Uncertainty', 'In the table of quantities below the plot find Δx, Δp and their product. Then change k from 1 to 4.', 'For the first level Δx drops from 0.707 to 0.500 while Δp grows from 0.707 to 1.000. The product stays 0.5, and for the next levels it is 1.5 and 2.5.'] },
    { id: 'beat', g: 'time', tag: 'bytia', go: ['states', { f: src('box'), p_U0: 6, p_a: 2, X: 5, m: 'time', s: '0.1' }], pic: () => well(at('box', { U0: 6, a: 2 }), -2.2, 2.2, -6.5, .8, { a: -5, b: 5, psi: (r, F) => [['p', rho(r, 1, -6, 3.6, F)], ['n', rho(r, -1, -6, 3.6, F)]] }),
      uk: ['Биття двох станів', 'Складено перший і другий рівні. Подивіться на рух, потім натисніть на E₂, щоб лишити один рівень.', 'Два рівні разом: |Ψ|² ходить від краю до краю з періодом 2πħ/(E₂ − E₁) = 2.99. Один рівень: |Ψ|² стоїть.'],
      en: ['Beating of two states', 'Levels one and two are added together. Watch the motion, then press E₂ to leave one level.', 'Two levels together: |Ψ|² goes from side to side with period 2πħ/(E₂ − E₁) = 2.99. One level: |Ψ|² stands still.'] },
    { id: 'double', g: 'time', tag: 'rozshch', go: ['states', { f: src('two'), p_U0: 6, p_a: 1.4, p_b: .6, X: 5, m: 'time', s: '0.1' }], pic: () => well(at('two', { U0: 6, a: 1.4, b: .6 }), -2.8, 2.8, -6.5, .8, { a: -5, b: 5, max: 2, psi: (r, F) => [['p', rho(r, 1, -6, 3.2, F)]] }),
      uk: ['Подвійна яма й розщеплення', 'Частинка починає в одній ямі. Подивіться, куди вона дінеться, і розсувайте ями: b = 0.6, 0.9, 1.2.', 'Вона перетікає в сусідню яму й назад. Різниця E₂ − E₁ дорівнює 0.194, 0.077, 0.031: кожні +0.3 до b зменшують її у 2.5 раза, і в стільки ж разів довшає період.'],
      en: ['Double well and splitting', 'The particle starts in one well. See where it goes, then move the wells apart: b = 0.6, 0.9, 1.2.', 'It flows into the other well and back. The difference E₂ − E₁ is 0.194, 0.077, 0.031: each +0.3 in b makes it 2.5 times smaller, and the period grows by the same factor.'] },
    { id: 'hydrogen', g: 'space', tag: 'orbital', go: ['space', { k: 'atom', a: 'H', lv: 2 }], pic: () => { const F = frame(-11, 11, -.62, .08), U = x => -1 / Math.max(.2, Math.abs(x)); return svg([...[1, 2, 3].map(n => ['l', inside(U, -.5 / n / n, -11, 11, F)]), ['u', curve(x => Math.max(-.62, U(x)), -11, 11, F)]]); },
      uk: ['Атом водню', 'Відкрито 2p. Натисніть 2s, потім 3s, 3p і 3d. Порівняйте енергії та форми хмар.', 'У 2s і 2p енергія однакова, −0.125 Eₕ (−3.40 еВ), хоча хмари зовсім різні. Енергія залежить лише від n.'],
      en: ['Hydrogen atom', '2p is open. Press 2s, then 3s, 3p and 3d. Compare the energies and the shapes of the clouds.', '2s and 2p have the same energy, −0.125 Eₕ (−3.40 eV), though the clouds look quite different. The energy depends only on n.'] },
    { id: 'ball', g: 'space', tag: 'vyrodzhennia', go: ['space', { k: 'free', f: 'if((x^2+y^2)/a^2 + z^2/c^2 < 1, -U0, 0)', p_a: 2, p_c: 2, p_U0: 3, L: 5.5, lv: 1 }], pic: () => oval(2, 1.4),
      uk: ['Сплющена куля', 'Почніть із кулі, a = c = 2: другий рівень потрійний. Сплюсніть її, c = 1.4.', 'Замість одного рівня −1.31 стає два: подвійний −1.10 і одинарний −0.66. Напрямок z перестав бути рівноправним. Похибка сітки тут близько 0.01.'],
      en: ['A squashed ball', 'Start with a ball, a = c = 2: the second level is triple. Squash it to c = 1.4.', 'One level at −1.31 becomes two: a double one at −1.10 and a single one at −0.66. The z direction is no longer equal to the others. The grid error here is about 0.01.'] },
    { id: 'h2', g: 'space', tag: 'parnist', go: ['space', { k: 'free', f: '-1/sqrt((x-R/2)^2+y^2+z^2) - 1/sqrt((x+R/2)^2+y^2+z^2)', p_R: 2, L: 6, lv: 0 }], pic: () => { const U = x => -1 / Math.max(.12, Math.abs(x - 1)) - 1 / Math.max(.12, Math.abs(x + 1)), F = frame(-4.2, 4.2, -4.6, .3); return svg([['l', inside(U, -1.1026, -4.2, 4.2, F)], ['u', curve(x => Math.max(-4.6, U(x)), -4.2, 4.2, F)]]); },
      uk: ['Йон H₂⁺: як тримається зв’язок', 'Змінюйте відстань між ядрами: R = 1, 2, 4. Стежте за повною енергією.', 'Вона дорівнює −0.45, −0.60, −0.54 Eₕ, тобто найнижча біля R = 2. Це нижче, ніж −0.5 Eₕ в окремого атома водню, тому йон не розпадається.'],
      en: ['The H₂⁺ ion: what holds the bond', 'Change the distance between the nuclei: R = 1, 2, 4. Watch the total energy.', 'It is −0.45, −0.60, −0.54 Eₕ, so it is lowest near R = 2. That is below the −0.5 Eₕ of a separate hydrogen atom, so the ion does not fall apart.'] },
    { id: 'helium', g: 'space', tag: 'scf', go: ['space', { k: 'atom', a: 'He', lv: 0 }], pic: () => { const F = frame(-3.4, 3.4, -4.6, .3), U = x => -2 / Math.max(.2, Math.abs(x)); return svg([['l', inside(U, -.918, -3.4, 3.4, F)], ['u', curve(x => Math.max(-4.6, U(x)), -3.4, 3.4, F)]]); },
      uk: ['Гелій: два електрони', 'Порівняйте пораховану енергію з точною. Потім натисніть Li⁺.', 'Середнє поле дає −2.8617 Eₕ, точне значення −2.9037. Без відштовхування було б −4. У Li⁺ різниця майже така сама: −7.2364 проти −7.2799.'],
      en: ['Helium: two electrons', 'Compare the computed energy with the exact one. Then press Li⁺.', 'The average field gives −2.8617 Eₕ, the exact value is −2.9037. Without repulsion it would be −4. For Li⁺ the gap is almost the same: −7.2364 against −7.2799.'] },
    { id: 'thick', g: 'tunnel', tag: 'kappa', go: ['tunnel', { k: 'line', f: 'U0*well(x, a)', p_U0: 5, p_a: .5, E: 3, s: 5, lg: 1 }], pic: () => bar(x => (Math.abs(x) < .5 ? 5 : 0), 3, -3, 3, 6),
      uk: ['Тунель і товщина', 'Енергія E = 3 нижча за бар’єр U₀ = 5. Збільшуйте товщину: a = 0.5, 1, 1.5, 2.', 'T дорівнює 41 %, 6.8 %, 0.95 %, 0.13 %. Для товстого бар’єра кожні +0.5 зменшують T приблизно в e² ≈ 7.4 раза.'],
      en: ['Tunnelling and thickness', 'The energy E = 3 is below the barrier U₀ = 5. Raise the thickness: a = 0.5, 1, 1.5, 2.', 'T is 41%, 6.8%, 0.95%, 0.13%. For a thick barrier each +0.5 lowers it by about e² ≈ 7.4 times.'] },
    { id: 'reson', g: 'tunnel', tag: 'rezonans', go: ['tunnel', { k: 'line', f: 'U0*wells(x, 2, a, b)', p_U0: 5, p_a: .4, p_b: 1.5, E: 1, s: 8 }], pic: () => bar(x => (Math.abs(x) > .75 && Math.abs(x) < 1.15 ? 5 : 0), 1, -3, 3, 6),
      uk: ['Резонанс двох бар’єрів', 'На нижньому графіку проведіть зелену лінію через гострий пік біля E = 1.', 'На піку два бар’єри пропускають майже 100 %, хоча один такий бар’єр пропускає 25 %. За E = 1.6 лишається 9 %.'],
      en: ['Resonance of two barriers', 'On the lower plot drag the green line across the sharp peak near E = 1.', 'At the peak two barriers let through almost 100%, though one such barrier lets through 25%. At E = 1.6 only 9% is left.'] },
    { id: 'wkb', g: 'tunnel', tag: 'wkb', go: ['tunnel', { k: 'line', f: 'U0*exp(-x^2/a^2)', p_U0: 5, p_a: 1, E: 2, s: 5, lg: 1, wk: 1 }], pic: () => bar(x => 5 * Math.exp(-x * x), 2, -3, 3, 6),
      uk: ['Квазікласика проти точного T', 'На нижньому графіку порівняйте точну криву T(E) з червоною штриховою за E = 2. Потім розширте бар’єр: a = 1.5.', 'За a = 1 точно 0.129 %, квазікласика дає 0.098 %. За a = 1.5 відношення ближче до одиниці: 0.84 замість 0.76. Що ширший і плавніший бар’єр, то краще наближення.'],
      en: ['Quasi-classics against exact T', 'On the lower plot compare the exact curve T(E) with the red dashed one at E = 2. Then widen the barrier: a = 1.5.', 'At a = 1 the exact value is 0.129%, the quasi-classical one 0.098%. At a = 1.5 their ratio is closer to one: 0.84 instead of 0.76. The wider and smoother the barrier, the better the approximation.'] },
    { id: 'slits', g: 'wave', tag: 'interf', go: ['tunnel', { k: 'plane', sc: 'two', l: 1, d: 5, w: 1.2, L: 18 }], pic: slits,
      uk: ['Дві щілини', 'Дочекайтеся картини на екрані. Потім зблизьте щілини: d = 4.', 'Сусідня смуга стоїть за 3.7 від середини, а за d = 4 за 4.7. Що ближче щілини, то ширше розходяться смуги.'],
      en: ['Two slits', 'Wait for the pattern on the screen. Then bring the slits closer: d = 4.', 'The next fringe is 3.7 away from the middle, and 4.7 at d = 4. The closer the slits, the wider the fringes spread.'] },
  ];
  const say = x => (QM.lang === 'en' ? x.en : x.uk), href = (id, o) => '#' + id + (o ? '?' + new URLSearchParams(o) : '');
  const full = (id, o) => location.href.split('#')[0] + href(id, o);

  /* ---- Пошук: обидві мови одразу; регістр, апострофи та діакритика не важать. ---- */
  const fold = s => String(s).normalize('NFKD').toLowerCase().replace(/[\p{M}'’ʼ`´]/gu, '').replace(/є/g, 'е').replace(/ґ/g, 'г').replace(/[^\p{L}\p{N}+]+/gu, ' ');
  let base = null;
  function index() {
    return base = base || [
      ...LABS.map(x => ({ kind: 'Дослід', name: say(x)[0], text: say(x)[1], go: () => QM.visit(...x.go), href: href(...x.go), t: fold(' ' + x.uk[0] + ' ' + x.en[0]), b: fold([' ', ...x.uk, ...x.en, ...QM.glossary.find(w => w.id === x.tag).names].join(' ')) })),
      ...QM.glossary.map(w => ({ kind: 'Термін', name: w.name, text: w.text, href: href('theory', { s: 'slovnyk', w: w.id }), t: fold(' ' + w.names.join(' ')), b: fold(' ' + w.all) })),
      ...QM.theorySections().map(h => ({ kind: 'Теорія', name: h.name, text: h.text, href: href('theory', { s: 'teoriia', h: h.id }), t: fold(' ' + h.names.join(' ')), b: fold(' ' + h.all) })),
    ];
  }
  function find(q) {
    const words = fold(q).split(/\s+/).filter(Boolean); if (!words.length) return null;
    const list = index(), run = ws => list.map(r => { let p = 0; for (const w of ws) { const i = r.t.indexOf(w); if (i >= 0 && (w[0] === ' ' || r.t[i - 1] === ' ')) p += 3; else if (i > 0) p += 2; else if (r.b.includes(w)) p += 1; else return null; } return { r, p: p / ws.length }; }).filter(Boolean).sort((a, b) => b.p - a.p).map(z => z.r);
    // Без закінчень «тунелю» знаходить і «тунель»; такі збіги йдуть після точних.
    const hit = run(words), stem = w => (/\d/.test(w) || w.length < 3 ? w : ' ' + w.slice(0, w.length > 5 ? -2 : -1)); return [...hit, ...run(words.map(stem)).filter(r => !hit.includes(r))];
  }

  /* ---- Розділ ---- */
  let ui = {}, q = '';
  const chain = () => QM.pic('M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.6 1.6M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.6-1.6');
  function link(x) { const s = chain(); s.setAttribute('viewBox', '0 0 24 24'); return el('button', { type: 'button', class: 'btn quiet copy', 'aria-label': T('Скопіювати посилання на дослід') + ': ' + say(x)[0], title: T('Скопіювати посилання на дослід'), onclick: () => QM.copy(full(...x.go), T('Посилання на цей дослід скопійовано')) }, s, el('span', null, T('Посилання'))); }
  function row(x) {
    const [name, act, see] = say(x).map(QM.tie), w = QM.glossary.find(g => g.id === x.tag), b = btn(T('Відкрити'), () => QM.visit(...x.go)); b.setAttribute('aria-label', T('Відкрити дослід') + ': ' + name);
    return el('li', { class: 'lab', id: 'lab-' + x.id }, x.pic(), el('div', { class: 'lab-text' }, el('h3', null, name), el('p', null, act), el('p', { class: 'see' }, el('b', null, T('Побачите:') + ' '), see), el('p', { class: 'tag' }, T('Термін:') + ' ', el('a', { href: href('theory', { s: 'slovnyk', w: w.id }) }, w.name))), el('div', { class: 'lab-go' }, b, link(x)));
  }
  function show() {
    const r = find(q); ui.list.hidden = !!r; ui.found.hidden = !r; ui.clear.hidden = !q; if (!r) { ui.note.textContent = ''; return; }
    ui.note.textContent = r.length ? T('Знайдено:') + ' ' + r.length : T('Нічого не знайдено. Спробуйте коротше слово, наприклад «яма» або «поріг».');
    ui.found.replaceChildren(...r.map(z => el('li', null, el('span', { class: 'kind' }, T(z.kind)), el('div', null, el('a', { href: z.href, onclick: e => { if (!z.go || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); z.go(); } }, z.name), el('p', null, z.text)))));
  }
  function init(box) {
    ui.q = el('input', { type: 'text', class: 'field', id: 'labq', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', placeholder: T('поріг, тунель, орбіталь…'), oninput: () => { q = ui.q.value; show(); }, onkeydown: e => { if (e.key === 'Escape' && q) { e.preventDefault(); put(''); } if (e.key === 'Enter') { const a = ui.found.querySelector('a'); if (!ui.found.hidden && a) a.click(); } } });
    ui.clear = btn(T('Очистити'), () => { put(''); ui.q.focus(); }); ui.note = el('p', { class: 'soft', 'aria-live': 'polite' }); ui.found = el('ul', { class: 'found', hidden: true });
    ui.list = el('div', null, GROUPS.map(([g, name]) => el('section', { class: 'labs-group' }, el('h2', null, T(name)), el('ol', { class: 'labs' }, LABS.filter(x => x.g === g).map(row)))));
    box.append(el('div', { class: 'prose journal' }, el('h2', null, T('Досліди')), el('p', null, T('Готові досліди для заняття. Кожен відкривається одразу з потрібними числами, далі їх можна міняти. Посилання відкриває той самий дослід.')), el('div', { class: 'finder', role: 'search' }, el('label', { for: 'labq' }, T('Пошук у дослідах, словнику й теорії')), ui.q, ui.clear), ui.note, ui.found, ui.list));
    let n = 0; for (const x of ui.list.querySelectorAll('.lab')) x.style.setProperty('--n', '"' + (++n) + '"');
    show();
  }
  function put(v) { q = v; ui.q.value = v; show(); }
  QM.labs = LABS; QM.findAll = find;
  QM.tabs.labs = { name: 'Досліди', init, get: () => (q ? { q } : null), set: o => put(String(o.q || '').slice(0, 80)) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
