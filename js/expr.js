/* Розбір формул власним парсером (без eval): вираз → функція від {x, параметри}. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};
  const T = s => (QM.T ? QM.T(s) : s);
  const CONST = { pi: Math.PI, 'π': Math.PI, e: Math.E };
  const F = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sinh: Math.sinh, sh: Math.sinh, cosh: Math.cosh, ch: Math.cosh, tanh: Math.tanh, th: Math.tanh,
    exp: Math.exp, ln: Math.log, log: Math.log, lg: Math.log10, sqrt: Math.sqrt, abs: Math.abs, sign: Math.sign, floor: Math.floor, round: Math.round,
    min: [0, Math.min], max: [0, Math.max], // 0 — скільки завгодно аргументів
     if: [3, (c, a, b) => (c ? a : b)],
    well: [2, (x, a) => (Math.abs(x) < a / 2 ? 1 : 0)],
    wells: [4, (x, N, a, b) => {
      const p = a + b, n = Math.round(N), c = Math.round(x / p + (n - 1) / 2);
      return c >= 0 && c < n && Math.abs(x - (c - (n - 1) / 2) * p) < a / 2 ? 1 : 0;
    }],
  };
  const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6 };
  const SUB = '₀₁₂₃₄₅₆₇₈₉';

  function lex(src) {
    const s = src.replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/÷/g, '/').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/[₀-₉]/g, c => SUB.indexOf(c)), out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      let m;
      if ((m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i)))) { out.push({ k: 'n', v: parseFloat(m[0]), i }); i += m[0].length; continue; }
      if ((m = /^[A-Za-zΑ-Ωα-ω_][A-Za-z0-9Α-Ωα-ω_]*/.exec(s.slice(i)))) { out.push({ k: 'id', v: m[0], i }); i += m[0].length; continue; }
      if (c in SUP) { out.push({ k: '^', i }, { k: 'n', v: SUP[c], i }); i++; continue; }
      if ((m = /^(<=|>=|&&|\|\||\*\*)/.exec(s.slice(i)))) { out.push({ k: m[0] === '**' ? '^' : m[0], i }); i += 2; continue; }
      if ('+-*/^(),<>|&;'.includes(c)) { out.push({ k: c === ';' ? ',' : c, i }); i++; continue; }
      if (/[а-яіїєґ]/i.test(c)) throw { msg: T('Літера з кирилиці у формулі. Перейдіть на латинську розкладку'), i };
      throw { msg: T('Незрозумілий символ') + ' «' + c + '»', i };
    }
    out.push({ k: 'end', i: s.length });
    return out;
  }

  /* Поруч із функцією кожен вузол несе запис для KaTeX (t) і пріоритет (p). */
  const N = (f, t, p, more) => Object.assign(f, { t, p }, more);
  const wrap = (a, p) => (a.p < p ? '\\left(' + a.t + '\\right)' : a.t);
  const texId = s => { const m = /^([A-Za-zΑ-Ωα-ω]+)_?(\w*)$/.exec(s); return !m ? s : (m[1].length > 1 ? '\\mathrm{' + m[1] + '}' : m[1]) + (m[2] ? '_{' + m[2] + '}' : ''); };
  const cases = (rows, last) => '\\begin{cases}' + rows.map(r => r[0] + ',&' + r[1]).join('\\\\') + '\\\\' + last + ',&\\text{' + T('інакше') + '}\\end{cases}';
  const scaled = (w, f) => { const r = [[f(w[0]), w[1]]]; return { t: cases(r, '0'), p: 9, well: r[0] }; };
  const NAMES = { tan: 'tg', sinh: 'sh', cosh: 'ch', tanh: 'th', asin: 'arcsin', acos: 'arccos', atan: 'arctg', log: 'ln', floor: 'floor', round: 'round', sign: 'sgn' };
  function texCall(name, a) {
    const t = a.map(q => q.t), op = '\\operatorname{' + (NAMES[name] || name) + '}';
    if (name === 'sqrt') return { t: '\\sqrt{' + t[0] + '}', p: 9 };
    if (name === 'abs') return { t: '\\left|' + t[0] + '\\right|', p: 9 };
    if (name === 'exp') return { t: 'e^{' + t[0] + '}', p: 8 };
    if (name === 'if') { const rows = [[t[1], t[0]]].concat(a[2].rows || []), last = a[2].rows ? a[2].last : t[2]; return { t: cases(rows, last), p: 9, rows, last }; }
    if (name === 'well') return scaled(['1', '\\left|' + t[0] + '\\right|<' + wrap(a[1], 5) + '/2'], v => v);
    if (name === 'wells') return scaled(['1', '\\text{' + T('у смугах') + ' }' + t[1] + '\\times ' + t[2] + '\\text{, ' + T('проміжок') + ' }' + t[3]], v => v);
    return { t: op + '\\left(' + t.join(',\\,') + '\\right)', p: 9, head: [op, t.join(',\\,')] };
  }
  const times = (l, r) => { const R = r.p < 5 || r.t[0] === '-' ? '\\left(' + r.t + '\\right)' : r.t; return wrap(l, 5) + (/^\d/.test(R) ? '\\cdot ' : '\\,') + R; };
  const over = (l, r) => (l.t[0] === '-' && l.p === 5 ? '-\\frac{' + l.t.slice(1) : '\\frac{' + l.t) + '}{' + r.t + '}';

  function compile(src, vars = ['x']) {
    const params = [];
    try {
      const t = lex(String(src)); let p = 0;
      const peek = () => t[p].k, next = () => t[p++];
      const need = k => { if (peek() !== k) throw { msg: k === ')' ? T('Не вистачає дужки )') : T('Очікувалось') + ' «' + k + '»', i: t[p].i }; return next(); };
      const SIGN = { '<=': '\\le ', '>=': '\\ge ', '&&': ',\\ ', '&': ',\\ ' };
      const bin = (sub, ops, p) => () => { let a = sub(); while (ops[peek()]) { const k = next().k, f = ops[k], l = a, r = sub(); a = N(v => f(l(v), r(v)), wrap(l, p) + (SIGN[k] || (k[0] === '|' ? '\\text{ ' + T('або') + ' }' : k)) + (r.t[0] === '-' && p === 4 ? '\\left(' + r.t + '\\right)' : wrap(r, k === '-' ? 5 : p)), p); } return a; };
      const starts = () => ['n', 'id', '('].includes(peek());
      function atom() {
        const k = next();
        if (k.k === 'n') return N(() => k.v, String(k.v), 9);
        if (k.k === '(') { const a = or(); need(')'); return a; }
        if (k.k === 'id') {
          if (Object.prototype.hasOwnProperty.call(F, k.v)) {
            const f = F[k.v], n = Array.isArray(f) ? f[0] : 1, g = Array.isArray(f) ? f[1] : f;
            if (peek() !== '(') throw { msg: T('Після назви функції потрібні дужки:') + ' ' + k.v + '(…)', i: k.i };
            next(); const a = [or()]; while (peek() === ',') { next(); a.push(or()); } need(')');
            if (n && a.length !== n) throw { msg: k.v + ': ' + T('потрібно аргументів —') + ' ' + n, i: k.i };
            const X = texCall(k.v, a), M = f => Object.assign(f, X);
            if (!n) return M(a.length === 2 ? v => g(a[0](v), a[1](v)) : v => g(...a.map(f => f(v))));
            const [A, B, C, D] = a;
            return M(n === 1 ? v => g(A(v)) : n === 2 ? v => g(A(v), B(v)) : n === 3 ? v => g(A(v), B(v), C(v)) : v => g(A(v), B(v), C(v), D(v)));
          }
          if (Object.prototype.hasOwnProperty.call(CONST, k.v)) return N(() => CONST[k.v], k.v === 'e' ? 'e' : '\\pi', 9);
          if (peek() === '(' && /^[A-Za-z]{2,}$/.test(k.v)) throw { msg: T('Невідома функція') + ' ' + k.v, i: k.i };
          const id = k.v; if (!vars.includes(id) && !params.includes(id)) params.push(id);
          return N(v => v[id], texId(id), 9);
        }
        if (k.k === 'end') throw { msg: T('Формула обривається'), i: k.i };
        throw { msg: T('Тут має бути число, змінна або дужка'), i: k.i };
      }
      function pow() { const a = atom(); if (peek() === '^') { next(); const b = unary(); return N(v => Math.pow(a(v), b(v)), a.head ? a.head[0] + '^{' + b.t + '}\\left(' + a.head[1] + '\\right)' : wrap(a, 9) + '^{' + b.t + '}', 8); } return a; }
      function unary() { if (peek() === '-') { next(); const a = unary(), f = v => -a(v); return a.well ? Object.assign(f, scaled(a.well, s => '-' + s)) : N(f, '-' + wrap(a, 5), 5); } if (peek() === '+') { next(); return unary(); } return pow(); }
      function mult(l, r) { const f = v => l(v) * r(v); return r.well ? Object.assign(f, scaled(r.well, s => (s === '1' ? l.t : times(l, { t: s, p: 5 })))) : N(f, times(l, r), 5); }
      function mul() {
        let a = unary();
        for (;;) {
          const l = a;
          if (peek() === '*') { next(); a = mult(l, unary()); }
          else if (peek() === '/') { next(); const r = unary(); a = N(v => l(v) / r(v), over(l, r), 7); }
          else if (starts()) { a = mult(l, pow()); }
          else return a;
        }
      }
      const add = bin(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b }, 4);
      const cmp = bin(add, { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b }, 3);
      const and = bin(cmp, { '&&': (a, b) => a && b, '&': (a, b) => a && b }, 2);
      const or = bin(and, { '||': (a, b) => a || b, '|': (a, b) => a || b }, 1);
      if (peek() === 'end') throw { msg: T('Введіть формулу'), i: 0 };
      const f = or();
      if (peek() !== 'end') throw { msg: peek() === ',' ? T('Кома тут зайва. Дріб пишіть через крапку: 0.5') : T('Зайвий символ у формулі'), i: t[p].i };
      return { fn: v => +f(v), params, tex: f.t };
    } catch (e) {
      if (e && e.msg) return { error: e.msg, at: e.i, params: [] };
      throw e;
    }
  }
  QM.compile = compile;
})(typeof globalThis !== 'undefined' ? globalThis : this);
