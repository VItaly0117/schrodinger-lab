/* Головна сторінка: жива яма, перелік розділів, коротка звірка. Усі рисунки й числа рахує те саме ядро. */
(function (root) {
  'use strict';
  const QM = root.QM, T = QM.T, { el, sym, slider, btn, fmt, fmtE, plural, colors, alpha, Sheet } = QM;
  const A = 2, TOP = 13, WIDE = 3.4;
  let sheet, say, res, depth = 8;

  function solve() {
    res = QM.solve1D(x => (Math.abs(x) < A / 2 ? -depth : 0), -5, 5, { breaks: [-A / 2, A / 2] });
    const n = res.E.length;
    say.replaceChildren(el('b', null, n + ' ' + T(plural(n, 'рівень', 'рівні', 'рівнів'))), el('span', null, 'E = ' + res.E.map(fmtE).join(';  ')));
    sheet.cv.setAttribute('aria-label', T('Прямокутна яма, її рівні та хвильові функції') + '. ' + say.textContent); sheet.redraw();
  }
  function draw(s, g, c) {
    if (!res) return;
    s.view(-WIDE, WIDE, -TOP, 2.2); s.axes('x', 'E');
    const X = x => s.X(x), Y = y => s.Y(y), pen = (col, w) => { g.strokeStyle = col; g.lineWidth = w * s.k; };
    s.clip(() => {
      res.E.forEach((E, i) => {
        const w = res.psi[i], big = w.y.reduce((m, v) => Math.max(m, Math.abs(v)), 0), amp = .95 / big;
        for (const [sg, col] of [[1, c.pos], [-1, c.neg]]) {
          g.beginPath(); g.moveTo(X(w.x[0]), Y(E)); w.x.forEach((x, j) => g.lineTo(X(x), Y(E + amp * Math.max(0, sg * w.y[j]) * sg))); g.lineTo(X(w.x[w.x.length - 1]), Y(E)); g.closePath();
          g.fillStyle = alpha(col, .2); g.fill(); pen(col, 1.8); g.stroke();
        }
        pen(c.lvl, 1.4); g.beginPath(); g.moveTo(X(-WIDE), Y(E)); g.lineTo(X(WIDE), Y(E)); g.stroke();
      });
      pen(c.ink, 2.4); g.beginPath(); g.moveTo(X(-WIDE), Y(0)); g.lineTo(X(-A / 2), Y(0)); g.lineTo(X(-A / 2), Y(-depth)); g.lineTo(X(A / 2), Y(-depth)); g.lineTo(X(A / 2), Y(0)); g.lineTo(X(WIDE), Y(0)); g.stroke();
    });
  }

  const go = (id, o) => () => QM.visit(id, o);
  const PARTS = [
    ['states', 'depth', 'Рівні та хвильові функції в будь-якій ямі: за формулою, готовою формою, рисунком від руки чи файлом.'],
    ['space', 'hydrogen', 'Водень, гелій, сферична яма й довільний U(x, y, z). Хмара ймовірності обертається мишею.'],
    ['tunnel', 'reson', 'Хвильовий пакет і бар’єр, крива T(E), порівняння з квазікласикою, хвиля крізь щілини.'],
    ['labs', 'double', '18 готових дослідів: що зробити і що має вийти. Кожен має власне посилання.'],
    ['tasks', 'wall', 'Вісім завдань, 99 варіантів, перевірка відповідей і звіт для друку.'],
    ['theory', 'osc', 'Виведення формул, метод розрахунку, словник термінів, джерела.'],
  ];
  const art = (id, i) => { const L = QM.labs; return (L.find(l => l.id === id) || L[i]).pic(); };

  function init(box) {
    const cv = el('canvas', { role: 'img' }), eq = el('div', { class: 'lead-eq' }), table = el('div', { class: 'wide' }); say = el('div', { class: 'say', 'aria-live': 'off' });
    root.katex.render('-\\frac{\\hbar^2}{2m}\\,\\psi\'\'(x)+U(x)\\,\\psi(x)=E\\,\\psi(x)', eq, { throwOnError: false });
    const U0 = slider({ label: el('span', null, sym('U0'), el('small', null, T('Глибина ями'))), name: T('Глибина ями'), value: depth, min: .5, max: 12, step: .1, hardMax: 12, on: v => { depth = v; solve(); } });
    box.append(el('div', { class: 'home' },
      el('section', { class: 'lead' },
        el('div', { class: 'lead-text' }, el('h2', null, T('Рівняння Шредінгера для практичних занять')), eq,
          el('p', null, T('Задайте потенціал, і програма знайде рівні енергії та хвильові функції. Працює у браузері, без встановлення.')),
          el('div', { class: 'row' }, btn(T('Задати свою яму'), go('states'), 'main'), btn(T('Відкрити досліди'), go('labs')))),
        el('div', { class: 'live' }, cv, el('div', { class: 'under' }, say, U0.root))),
      el('section', null, el('h2', null, T('Розділи')),
        el('ul', { class: 'parts' }, PARTS.map(([id, pic, text], i) => el('li', null, art(pic, i), el('a', { href: '#' + id, onclick: e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); QM.visit(id); } }, T(QM.tabs[id].name)), el('p', null, T(text)))))),
      el('section', { class: 'proof' },
        el('div', null, el('h2', null, T('Звірено з точними розв’язками')), el('p', null, T('Ці числа щойно порахував ваш браузер. Праворуч точне значення з формули або з літератури.')),
          el('div', { class: 'row', style: 'margin-top:1.1rem' }, btn(T('Уся таблиця звірки'), go('theory', { s: 'teoriia', h: 'zvirka' })))), table),
      el('p', { class: 'home-end' }, T('Навчальна програма для занять із квантової механіки.') + ' ', el('a', { href: '#theory?s=pro', onclick: e => { e.preventDefault(); QM.visit('theory', { s: 'pro' }); } }, T('Про програму')))));
    sheet = new Sheet(cv, draw, { l: 40, t: 12, b: 28 }); solve();
    // Таблиця рахується десятки мілісекунд: спершу показуємо сторінку.
    setTimeout(() => {
      const all = QM.tabs.theory.rows(), pick = [0, 3, 6, 8, 9, 10].map(i => all[i]).filter(Boolean);
      table.append(el('table', null, el('thead', null, el('tr', null, [T('Задача'), T('Програма'), T('Точно')].map(h => el('th', { scope: 'col' }, h)))), el('tbody', null, pick.map(([n, a, b]) => el('tr', null, el('th', { scope: 'row' }, QM.tie(n)), el('td', null, fmt(a, 5)), el('td', null, fmt(b, 5)))))));
    }, 60);
  }
  QM.tabs.home = { name: 'Головна', init, get: () => null, redraw: () => sheet && sheet.redraw() };
})(typeof globalThis !== 'undefined' ? globalThis : this);
