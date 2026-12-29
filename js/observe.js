/* Величини, які порівнюють з теорією: середні, точні рівні, квазікласика. ħ = m = 1. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {}, PI = Math.PI;

  /* Середні за станом. Хвости поза аркушем — точні експоненти, їх додано аналітично. */
  function observe(w, res) {
    const { x, y, p, kL, kR, E } = w, U = res.U, n = x.length - 1; let s0 = 0, s1 = 0, s2 = 0, pp = 0, out = 0;
    for (let i = 0; i < n; i++) {
      const h = x[i + 1] - x[i], a = x[i], b = x[i + 1], ya = y[i], yb = y[i + 1], pa = p[i], pb = p[i + 1], ua = U(a + 1e-9 * h) - E, ub = U(b - 1e-9 * h) - E;
      const I = (fa, fb, da, db) => h / 2 * (fa + fb) + h * h / 12 * (da - db), d = I(ya * ya, yb * yb, 2 * ya * pa, 2 * yb * pb);
      s0 += d; s1 += I(a * ya * ya, b * yb * yb, ya * ya + 2 * a * ya * pa, yb * yb + 2 * b * yb * pb);
      s2 += I(a * a * ya * ya, b * b * yb * yb, 2 * a * ya * ya + 2 * a * a * ya * pa, 2 * b * yb * yb + 2 * b * b * yb * pb);
      pp += I(pa * pa, pb * pb, 4 * pa * ua * ya, 4 * pb * ub * yb);
      if (ua > 0 && ub > 0) out += d; else if (ua > 0 || ub > 0) { const t = ua / (ua - ub), c = (ya * ya * (1 - t) + yb * yb * t); out += ua > 0 ? h * t * (ya * ya + c) / 2 : h * (1 - t) * (yb * yb + c) / 2; }
    }
    for (const [k, X, f, s] of [[kL, x[0], y[0] ** 2, -1], [kR, x[n], y[n] ** 2, 1]]) if (k > 0) { const e = f / (2 * k); s0 += e; out += e; s1 += e * X + s * e / (2 * k); s2 += e * X * X + 2 * s * X * e / (2 * k) + e / (2 * k * k); pp += k * k * e; }
    s1 /= s0; s2 /= s0; pp /= s0; const dx = Math.sqrt(Math.max(0, s2 - s1 * s1)), dp = Math.sqrt(pp);
    return { x: s1, dx, dp, xp: dx * dp, T: pp / 2, U: E - pp / 2, out: out / s0 };
  }

  const bis = (f, a, b) => { for (let i = 0; i < 90; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
  /* Точні рівні для форм, які розв'язують на папері. wall — стінка на місці за замовчуванням. */
  function exact(id, P, wall, max = 40) {
    const E = [];
    if (id === 'osc') { for (let n = wall ? 1 : 0; E.length < max; n += wall ? 2 : 1) E.push(Math.sqrt(P.k) * (n + .5)); return E; }
    if (id === 'pt') { const s = (Math.sqrt(1 + 8 * P.U0 * P.a ** 2) - 1) / 2; for (let n = wall ? 1 : 0; n < s; n += wall ? 2 : 1) E.push(-((s - n) ** 2) / 2 / P.a ** 2); return E; }
    if (id === 'morse' && !wall) { const w = P.c * Math.sqrt(2 * P.D); for (let n = 0; n + .5 < Math.sqrt(2 * P.D) / P.c; n++) E.push(w * (n + .5) - (P.c * (n + .5)) ** 2 / 2 - P.D); return E; }
    if (id === 'box' || id === 'step' && !wall) {
      // k·a = nπ − arcsin(k/k₁) − arcsin(k/k₂); яма зі стінкою — непарні стани вдвічі ширшої.
      const a = wall ? 2 * P.a : P.a, k2 = Math.sqrt(2 * P.U0), k1 = id === 'step' ? Math.sqrt(2 * (P.U0 + P.U1)) : k2, km = Math.min(k1, k2);
      for (let n = 1; E.length < max; n++) { const f = k => k * a - n * PI + Math.asin(Math.min(1, k / k1)) + Math.asin(Math.min(1, k / k2)); if (f(km) <= 0) break; if (!wall || n % 2 === 0) E.push(bis(f, 0, km) ** 2 / 2 - P.U0); }
      return E;
    }
    return null;
  }

  /* ∫√(2|E − U|)dx між точками повороту; заміна x = c + h·sin θ прибирає корінь на краях. */
  function action(U, E, a, b, sign) { const c = (a + b) / 2, h = (b - a) / 2, n = 400; let s = 0; for (let i = 0; i < n; i++) { const t = -PI / 2 + PI * (i + .5) / n; s += Math.sqrt(Math.max(0, 2 * sign * (E - U(c + h * Math.sin(t))))) * h * Math.cos(t); } return s * PI / n; }
  const cross = (g, a, b) => { const s = g(a) > 0; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (g(m) > 0 === s) a = m; else b = m; } return (a + b) / 2; };
  function regions(U, E, a, b, sign, n = 500) { const g = x => sign * (E - U(x)), R = []; let on = g(a) > 0 ? a : null; for (let i = 1; i <= n; i++) { const x0 = a + (b - a) * (i - 1) / n, x1 = a + (b - a) * i / n, v = g(x1) > 0; if (v && on === null) on = cross(g, x0, x1); else if (!v && on !== null) { R.push([on, cross(g, x0, x1)]); on = null; } } if (on !== null) R.push([on, b]); return R; }

  /* Правило Бора–Зоммерфельда: ∫p dx = (n + ½)πħ, біля стінки (n + ¾)πħ. Лише для однієї гладкої ями. */
  function bohr(U, a, b, wall, umin, top, count) {
    const A = wall === null ? a : wall, out = []; if (!(top > umin)) return null;
    if (QM.findJumps(U, A + 1e-6, b - 1e-6, 400).length) return null;
    for (const f of [.15, .5, .85]) if (regions(U, umin + f * (top - umin), A, b, 1).length !== 1) return null;
    const S = E => regions(U, E, A, b, 1).reduce((s, [p, q]) => s + action(U, E, p, q, 1), 0), g = wall === null ? .5 : .75, hi = top - 1e-9 * (top - umin);
    for (let n = 0; n < count; n++) { const t = (n + g) * PI; if (S(hi) < t) break; let p = umin, q = hi; for (let i = 0; i < 34; i++) { const m = (p + q) / 2; if (S(m) < t) p = m; else q = m; } out.push((p + q) / 2); }
    return out;
  }
  /* Квазікласична прозорість: exp(−2∫κdx) під бар'єром. */
  function wkbT(U, E, a, b) { return Math.exp(-2 * regions(U, E, a, b, -1).reduce((s, [p, q]) => s + action(U, E, p, q, -1), 0)); }

  /* Перший максимум T(E) подвійного бар'єра. */
  function firstPeak(T, a, b, n = 900) { let p = T(a), q = T(a + (b - a) / n); for (let i = 2; i <= n; i++) { const r = T(a + (b - a) * i / n); if (q > p && q >= r) { let l = a + (b - a) * (i - 2) / n, h = a + (b - a) * i / n; for (let k = 0; k < 60; k++) { const u = l + (h - l) * .382, v = l + (h - l) * .618; if (T(u) > T(v)) h = v; else l = u; } return (l + h) / 2; } p = q; q = r; } return null; }

  /* Матричні елементи ⟨i|x|j⟩ разом із хвостами: з них ⟨x⟩(t) виходить точно для будь-якого t. */
  function xmat(res, sel) {
    return sel.map(i => sel.map(j => {
      const { x, y: f, p, kL, kR } = res.psi[i], { y: g, p: q, kL: l, kR: r } = res.psi[j], n = x.length - 1; let s = 0;
      for (let m = 0; m < n; m++) { const h = x[m + 1] - x[m], v = m + 1, d = u => f[u] * g[u] + x[u] * (p[u] * g[u] + f[u] * q[u]); s += h / 2 * (x[m] * f[m] * g[m] + x[v] * f[v] * g[v]) + h * h / 12 * (d(m) - d(v)); }
      for (const [k, u, z] of [[kL + l, 0, -1], [kR + r, n, 1]]) if (k > 0) s += f[u] * g[u] * (x[u] / k + z / (k * k));
      return s;
    }));
  }

  /* Таблиця з файлу: пари x, U у рядках. Крапка з комою або табуляція дозволяють десяткову кому.
     У файлі, збереженому звідси, U(x) починається після рядка «x;U»: числа над ним — рівні, а не потенціал. */
  function readTable(text) {
    const L = text.replace(/^\ufeff/, '').split(/\r?\n/), at = L.findIndex(s => /^\s*"?x[^;,\t]*[;,\t]\s*"?U/i.test(s));
    const P = []; for (const line of at < 0 ? L : L.slice(at + 1)) { const c = /[;\t]/.test(line) ? line.split(/[;\t]+/).map(s => s.trim().replace(',', '.')) : line.trim().split(/[\s,]+/), x = Number(c[0]), u = Number(c[1]); if (c.length > 1 && c[0] !== '' && c[1] !== '' && isFinite(x) && isFinite(u)) P.push([x, u]); }
    P.sort((a, b) => a[0] - b[0]); return P.filter((v, i) => !i || v[0] > P[i - 1][0]);
  }
  /* Excel зберігає «Текст Юнікод» у UTF-16, решта програм — в UTF-8. */
  const decode = buf => { const b = new Uint8Array(buf), t = b[0] === 255 && b[1] === 254 ? 'utf-16le' : b[0] === 254 && b[1] === 255 ? 'utf-16be' : 'utf-8'; return new TextDecoder(t).decode(buf); };
  /* Пари x, U → n значень на аркуші від −X до X. Середину даних ставимо в нуль: енергій це не змінює. */
  function tableToWell(P, n) {
    if (P.length < 3) return null; const a = P[0][0], b = P[P.length - 1][0], X = (b - a) / 2, mid = (a + b) / 2, D = new Float64Array(n); let j = 0;
    for (let i = 0; i < n; i++) { const x = a + (b - a) * i / (n - 1); while (j < P.length - 2 && P[j + 1][0] < x) j++; const [p, u] = P[j], [q, w] = P[j + 1]; D[i] = u + (w - u) * Math.max(0, Math.min(1, (x - p) / (q - p))); }
    return { X, D, a, b, shift: Math.abs(mid) > .002 * X ? mid : 0 };
  }

  /* Рівні як функція параметра. Спершу рідка сітка по всьому відрізку, потім густіша: картину видно одразу.
     Наприкінці поділом навпіл уточнюємо, де саме рівень відщеплюється від краю ями. */
  function levelScan({ lo, hi, int, solve, count, n = 128 }) {
    const xs = int ? Array.from({ length: Math.round(hi - lo) + 1 }, (_, i) => lo + i) : Array.from({ length: n + 1 }, (_, i) => lo + (hi - lo) * i / n);
    const todo = [0, xs.length - 1], seen = new Set(todo); for (let s = 16; s; s >>= 1) for (let i = 0; i < xs.length; i += s) if (!seen.has(i)) { seen.add(i); todo.push(i); }
    const s = { xs, int, rows: new Array(xs.length), births: [], rough: false, full: false, done: false }, first = Math.min(todo.length, int ? 2 : 9); let q = 0, gaps = null;
    s.step = ms => {
      const t = performance.now();
      while (!s.done && performance.now() - t < ms) {
        if (q < todo.length) { const i = todo[q++]; s.rows[i] = solve(xs[i]); if (q >= first) s.rough = true; if (q === todo.length) { s.full = true; gaps = []; if (!int) for (let i = 1; i < xs.length; i++) { const p = s.rows[i - 1], r = s.rows[i]; if (p.grows || r.grows) continue; for (let k = Math.min(p.total, r.total); k < Math.max(p.total, r.total); k++) gaps.push([i, k, r.total > p.total]); } } }
        else if (gaps.length) { const [i, k, up] = gaps.shift(); let a = xs[i - 1], b = xs[i]; for (let j = 0; j < 14; j++) { const m = (a + b) / 2; if (count(m) > k === up) b = m; else a = m; } const v = (a + b) / 2; s.births.push({ i, k, v, e: solve(v, true).top }); }
        else s.done = true;
      }
      return s.done;
    };
    /* Крива k-го рівня: шматки від появи до зникнення. */
    s.path = k => {
      const out = []; let cur = null, last = -1; const at = i => { const b = s.births.find(b => b.i === i && b.k === k); return b && [b.v, b.e]; };
      for (let i = 0; i < xs.length; i++) { const r = s.rows[i]; if (!r) continue; if (r.E.length > k) { if (!cur) { out.push(cur = []); const b = last === i - 1 && at(i); if (b) cur.push(b); } cur.push([xs[i], r.E[k]]); } else if (cur) { const b = last === i - 1 && at(i); if (b) cur.push(b); cur = null; } last = i; }
      return out;
    };
    /* Відрізки параметра зі сталою кількістю рівнів. */
    s.spans = () => { const out = []; let a = xs[0], n = s.rows[0].total; for (let i = 1; i < xs.length; i++) { const m = s.rows[i].total; if (m === n) continue; const up = m > n, B = s.births.filter(b => b.i === i).sort((p, q) => p.v - q.v); for (const b of B) { out.push([a, b.v, n]); a = b.v; n += up ? 1 : -1; } n = m; } out.push([a, xs[xs.length - 1], n]); return out; };
    return s;
  }

  /* Підпис параметра під віссю: індекс справді нижній, вирівняно праворуч. */
  function axisName(sh, g, c, t, x, y) { const m = /^(\D+)(\d*)$/.exec(t) || [0, t, '']; g.fillStyle = c.ink; g.textBaseline = 'top'; g.textAlign = 'right'; g.font = sh.font(11); const w = m[2] ? g.measureText(m[2]).width : 0; if (m[2]) g.fillText(m[2], x, y + 8 * sh.k); g.font = sh.font(16, true); g.fillText(m[1], x - w - 1, y); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }

  /* Графік «рівні від параметра»: o = { par, v, E, x0, x1 }. */
  function drawScan(sh, g, c, s, o) {
    const R = s.rows.filter(Boolean), k = sh.k, grows = R.some(r => r.grows), FEW = 8, tops = R.map(r => (r.grows ? r.E[Math.min(FEW, r.E.length) - 1] : r.top)).filter(isFinite);
    let lo = Math.min(...R.map(r => r.umin)), hi = Math.max(lo, ...tops); if (!(hi - lo > 1e-9)) hi = lo + 1;
    const H = sh.h - sh.pad.t - sh.pad.b * k, strip = (grows ? 8 : 25) * k, y0 = lo - .05 * (hi - lo); sh.pad.r = 38 * k; sh.view(o.x0, o.x1, y0, y0 + (hi - y0) * H / (H - strip));
    const few = sh.w / k < 520; sh.axes('', 'E', s.int ? { sx: few && s.xs.length > 8 ? 2 : 1 } : {}); axisName(sh, g, c, o.par, sh.w - sh.pad.r, sh.h - sh.pad.b * k + 4);
    const Tt = sh.pad.t, B = sh.h - sh.pad.b * k, I = s.xs.map((x, i) => i).filter(i => s.rows[i]), L = I.map(i => s.xs[i]), low = I.map(i => s.rows[i].umin), edge = I.map(i => (s.rows[i].grows ? NaN : s.rows[i].top));
    const fill = (ys, to) => { g.fillStyle = QM.alpha(c.pencil, .13); g.beginPath(); g.moveTo(sh.X(L[0]), to); ys.forEach((y, i) => g.lineTo(sh.X(L[i]), sh.Y(y))); g.lineTo(sh.X(L[L.length - 1]), to); g.fill(); };
    const most = Math.max(0, ...R.map(r => Math.min(r.E.length, r.grows ? FEW : 60)));
    sh.clip(() => {
      fill(low, B); if (!grows) fill(edge, Tt + strip * .8);
      sh.line(L, low, { color: c.pencil, width: 2 }); if (!grows) sh.line(L, edge, { color: c.ink, width: 2.6 });
      if (s.done && !grows && !s.int) { g.strokeStyle = QM.alpha(c.pencil, .6); g.lineWidth = 1; g.beginPath(); for (const b of s.births) { const x = Math.round(sh.X(b.v)) + .5; g.moveTo(x, Tt); g.lineTo(x, sh.Y(b.e)); } g.stroke(); }
      if (s.int) { g.fillStyle = c.lvl; for (const i of I) for (const e of s.rows[i].E) { g.beginPath(); g.arc(sh.X(s.xs[i]), sh.Y(e), 3 * k, 0, 7); g.fill(); } }
      else for (let q = 0; q < most; q++) for (const p of s.path(q)) sh.line(p.map(v => v[0]), p.map(v => v[1]), { color: c.lvl, width: most > 14 ? 1.3 : 2 });
      if (!grows && !s.int) { g.fillStyle = c.lvl; for (const b of s.births) { g.beginPath(); g.arc(sh.X(b.v), sh.Y(b.e), 3 * k, 0, 7); g.fill(); } }
    });
    /* Скільки рівнів на кожному відрізку: числа над краєм ями. */
    if (s.done && !grows) { const S = s.int ? s.xs.map((x, i) => [x, x, s.rows[i].total]) : s.spans(), y = Tt + 9 * k; let end = -Infinity;
      for (const [a, b, n] of S) { const here = s.int ? Math.abs(o.v - a) < .5 : o.v >= a && (o.v < b || b === s.xs[s.xs.length - 1]), x = (sh.X(a) + sh.X(b)) / 2, w = 5 * k * (1 + String(n).length); if (!s.int && sh.X(b) - sh.X(a) < 2 * w || s.int && x - w * .8 < end) continue; end = x + w * .8; g.font = sh.font(here ? 15 : 13).replace(/^/, here ? '600 ' : ''); g.fillStyle = here ? c.lvl : c.soft; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, y); } g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
    const last = s.rows[s.xs.length - 1]; let ly = Infinity; if (last) last.E.slice(0, most).forEach((e, i) => { const y = sh.Y(e); if (y > Tt + 4 && ly - y > 19 * k) { sh.tag('E', sh.w - sh.pad.r + 7 * k, y, { math: true, size: 16, sub: String(i + 1) }); ly = y; } });
    const x = sh.X(Math.max(o.x0, Math.min(o.x1, o.v))); g.strokeStyle = c.lvl; g.lineWidth = 2 * Math.sqrt(k); g.beginPath(); g.moveTo(x, Tt + (grows ? 0 : strip * .8)); g.lineTo(x, B); g.stroke();
    const dot = (y, r) => { g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fillStyle = c.lvl; g.fill(); g.lineWidth = 2; g.strokeStyle = c.paper; g.stroke(); };
    for (const e of o.E) if (sh.Y(e) > Tt) dot(sh.Y(e), 4.5); dot(B, 8);
  }

  /* Величини для порівняння з теорією. k переводить енергію з одиниць ħ = m = 1 у ті, що на аркуші. */
  function valueTable(res, k, n, ex, bo) {
    const T = QM.T, ev = k !== 1, eV = ev ? T('еВ') : '', nm = ev ? T('нм') : '', C = [['n', T('номер'), '', 0], ['E', T('енергія'), eV]];
    if (ex) C.push(['E', T('точна формула'), eV]); if (bo) C.push(['E', T('Бор–Зоммерфельд'), eV]);
    C.push(['⟨x⟩', T('середнє x'), nm], ['Δx', T('розкид x'), nm], ['Δp', T('розкид p'), ev ? T('ħ/нм') : ''], ['Δx·Δp', T('в одиницях ħ'), ''], ['⟨T⟩', T('кінетична'), eV], ['⟨U⟩', T('потенціальна'), eV], ['P', T('поза ямою'), '%', 2]);
    return { cols: C, rows: res.E.slice(0, n).map((E, i) => { const o = observe(res.psi[i], res), r = [i + 1, E]; if (ex) r.push(ex[i]); if (bo) r.push(bo[i]); return r.concat(o.x, o.dx, o.dp, o.xp, o.T * k, o.U * k, 100 * o.out); }) };
  }
  /* Числа для електронної таблиці: українська чекає десяткову кому, англійська — крапку. */
  const cellNum = v => { if (typeof v !== 'number' || !isFinite(v)) return ''; const s = String(+(Math.abs(v) < 1e-12 ? 0 : v).toPrecision(8)); return QM.lang === 'en' ? s : s.replace('.', ','); };

  Object.assign(QM, { observe, exact, bohr, wkbT, firstPeak, readTable, xmat, decode, tableToWell, levelScan, drawScan, axisName, valueTable, cellNum });
})(typeof globalThis !== 'undefined' ? globalThis : this);
