/* Дрібні будівельні блоки інтерфейсу та аркуш у клітинку. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};
  QM.lang = 'uk'; QM.en = QM.en || {};
  QM.T = s => (QM.lang === 'en' && QM.en[s] !== undefined ? QM.en[s] : s);
  const T = QM.T;

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c);
    return n;
  }
  const fmt = (v, d = 3) => (Math.abs(v) < 0.5 * 10 ** -d ? (0).toFixed(d) : v.toFixed(d)).replace('-', '−');
  /* Мілкі рівні не повинні виглядати нулем. */
  const fmtE = v => { const a = Math.abs(v); return a >= 0.01 || a === 0 ? fmt(v, 3) : a >= 1e-4 ? fmt(v, 5) : v.toExponential(1).replace(/-/g, '−'); };
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };

  /* Позначення величин курсивом, індекси справді нижні. */
  function sym(s) {
    const m = /^([A-Za-zα-ωΑ-Ω]+?)(\d+|_\w+)?$/.exec(s), n = el('span', { class: 'sym' }, m ? m[1] : s);
    if (m && m[2]) n.append(el('sub', null, m[2].replace('_', '')));
    return n;
  }

  let uid = 0;
  function slider(o) {
    const id = 'r' + (++uid), dec = Math.max(0, -Math.floor(Math.log10(o.step) + 1e-9));
    const r = el('input', { type: 'range', id, min: o.min, max: o.max, step: o.step });
    const n = el('input', { type: 'text', inputmode: 'decimal', class: 'num', 'aria-label': (o.name || o.label) + ', ' + T('точне значення') });
    const show = v => { r.value = v; n.value = String(+(+v).toFixed(dec + 2)); };
    r.addEventListener('input', () => { n.value = String(+(+r.value).toFixed(dec)); o.on(+r.value); });
    n.addEventListener('change', () => {
      const v = parseFloat(n.value.replace(',', '.').replace('−', '-'));
      if (!isFinite(v)) { show(cur); return; }
      const c = Math.min(o.hardMax === undefined ? o.max : o.hardMax, Math.max(o.min, v)); cur = c; show(c); o.on(c);
    });
    let cur = o.value; show(cur);
    r.addEventListener('input', () => { cur = +r.value; });
    const lab = el('label', { for: id }); lab.append(typeof o.label === 'string' ? o.label : o.label);
    const box = el('div', { class: 'slider' }, lab, n, r);
    return { root: box, set: v => { cur = v; show(v); }, get: () => cur, range: r };
  }
  function seg(opts, value, on, label, cls) {
    const box = el('div', { class: 'seg ' + (cls || 'join'), role: 'group', 'aria-label': label });
    const set = v => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };
    for (const [v, name, pic] of opts) box.append(el('button', { type: 'button', 'data-v': v, onclick: () => { set(v); on(v); } }, pic, pic ? el('span', null, name) : name));
    set(value); return { root: box, set };
  }
  /* Рисунок кнопки. Форму потенціалу беремо з самої формули, тож вона не розійдеться з графіком. */
  function pic(d) { const t = document.createElement('template'); t.innerHTML = '<svg viewBox="0 0 64 28" aria-hidden="true"><path d="' + d + '"/></svg>'; return t.content.firstChild; }
  function shapePic(src, params, X, from) {
    const c = QM.compile(src), v = {}; for (const k in params) v[k] = params[k][0];
    const U = x => { v.x = x; return c.fn(v); }, n = 600, at = i => a0 + (X - a0) * i / n, a0 = from === undefined ? -X : from;
    let l = 0, r = n; while (l < n && Math.abs(U(at(l)) - U(a0)) < .02) l++; while (r > 0 && Math.abs(U(at(r)) - U(X)) < .02) r--;
    let p = at(l), q = at(r); if (q < p) [p, q] = [q, p]; const m = Math.max(.35 * (q - p), .6); p = Math.max(a0, p - m); q = Math.min(X, q + m);
    const u = Array.from({ length: 241 }, (_, i) => U(p + (q - p) * i / 240)), lo = Math.min(...u), hi = Math.min(Math.max(...u), lo < 0 ? -.9 * lo : Infinity);
    return pic('M' + u.map((w, i) => (2 + i / 4).toFixed(1) + ' ' + (25 - 22 * (Math.min(w, hi) - lo) / (hi - lo)).toFixed(1)).join('L'));
  }
  /* Звичайний математичний запис формули під полем вводу. */
  function math(box, comp, lhs) { box.hidden = !comp || !!comp.error || !root.katex; if (!box.hidden) root.katex.render(lhs + '=' + comp.tex, box, { throwOnError: false, strict: false }); }
  const group = (title, ...kids) => el('section', { class: 'group' }, title && el('h3', null, title), ...kids);
  const btn = (name, on, cls) => el('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: on }, name);

  /* Рядки з «;» і крапкою стають файлом для Excel тієї мови, якою відкрито сторінку. */
  const csvText = L => (QM.lang === 'en' ? L.map(s => s.split(';').map(c => (/[",]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\r\n') : L.join('\r\n').replace(/\./g, ','));
  function save(name, data, type) {
    const url = data.startsWith && data.startsWith('data:') ? data : URL.createObjectURL(new Blob(['\ufeff' + data], { type }));
    const a = el('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove();
    if (!data.startsWith('data:')) setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  let palette = null;
  function colors() {
    if (palette) return palette;
    const c = getComputedStyle(document.documentElement), g = k => c.getPropertyValue('--' + k).trim();
    palette = { ink: g('ink'), soft: g('soft'), paper: g('paper'), grid: g('grid'), grid2: g('grid2'), pos: g('pos'), neg: g('neg'), lvl: g('lvl'), margin: g('margin'), pencil: g('pencil'), big: document.documentElement.classList.contains('projector') ? 1.35 : 1 };
    return palette;
  }
  QM.resetColors = () => { palette = null; };
  const alpha = (hex, a) => { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };

  function nice(span, n) {
    const r = span / n, p = 10 ** Math.floor(Math.log10(r)), f = r / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }

  /* Аркуш: полотно з клітинкою, прив'язаною до поділок осей. */
  class Sheet {
    constructor(canvas, draw, pad) {
      this.cv = canvas; this.g = canvas.getContext('2d'); this.draw = draw; this.dirty = false;
      this.pad = Object.assign({ l: 46, r: 14, t: 14, b: 30 }, pad); this.x0 = -1; this.x1 = 1; this.y0 = -1; this.y1 = 1;
      new ResizeObserver(() => this.redraw()).observe(canvas);
    }
    redraw() { if (this.dirty) return; this.dirty = true; requestAnimationFrame(() => { this.dirty = false; this.paint(); }); }
    paint() {
      const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return;
      const r = Math.min(2.5, root.devicePixelRatio || 1);
      if (this.cv.width !== Math.round(w * r) || this.cv.height !== Math.round(h * r)) { this.cv.width = Math.round(w * r); this.cv.height = Math.round(h * r); }
      this.w = w; this.h = h; this.k = colors().big;
      this.g.setTransform(r, 0, 0, r, 0, 0); this.g.fillStyle = colors().paper; this.g.fillRect(0, 0, w, h);
      this.draw(this, this.g, colors());
    }
    view(x0, x1, y0, y1) { Object.assign(this, { x0, x1, y0, y1 }); }
    X(x) { return this.pad.l * this.k + (x - this.x0) / (this.x1 - this.x0) * (this.w - this.pad.l * this.k - this.pad.r); }
    Y(y) { return this.h - this.pad.b * this.k - (y - this.y0) / (this.y1 - this.y0) * (this.h - this.pad.t - this.pad.b * this.k); }
    ix(px) { return this.x0 + (px - this.pad.l * this.k) / (this.w - this.pad.l * this.k - this.pad.r) * (this.x1 - this.x0); }
    iy(py) { return this.y0 + (this.h - this.pad.b * this.k - py) / (this.h - this.pad.t - this.pad.b * this.k) * (this.y1 - this.y0); }
    font(px, math) { return (math ? 'italic ' : '') + Math.round(px * this.k) + 'px ' + (math ? 'KaTeX_Math, serif' : 'Inter, system-ui, sans-serif'); }
    axes(xl, yl, o = {}) {
      const { g } = this, c = colors(), L = this.pad.l * this.k, B = this.h - this.pad.b * this.k, Rr = this.w - this.pad.r, Tt = this.pad.t;
      const sx = o.sx || nice(this.x1 - this.x0, Math.max(3, (Rr - L) / (80 * this.k))), sy = o.sy || nice(this.y1 - this.y0, Math.max(3, (B - Tt) / (55 * this.k)));
      const lines = (s, a, b, f) => { for (let i = Math.ceil(a / s - 1e-9); i <= b / s + 1e-9; i++) f(i * s, i); };
      g.lineWidth = 1;
      for (const [d, col] of [[5, c.grid], [1, c.grid2]]) {
        g.strokeStyle = col; g.beginPath();
        lines(sx / d, this.x0, this.x1, x => { const p = Math.round(this.X(x)) + .5; g.moveTo(p, Tt); g.lineTo(p, B); });
        lines(sy / d, this.y0, this.y1, y => { const p = Math.round(this.Y(y)) + .5; g.moveTo(L, p); g.lineTo(Rr, p); });
        g.stroke();
      }
      g.fillStyle = c.soft; g.font = this.font(12); g.textAlign = 'center'; g.textBaseline = 'top';
      const dx = Math.max(0, -Math.floor(Math.log10(sx) + 1e-9)), dy = Math.max(0, -Math.floor(Math.log10(sy) + 1e-9));
      if (!o.noX) lines(sx, this.x0, this.x1, x => { const p = this.X(x); if (p < Rr - 30 * this.k && p > L - 2) g.fillText(fmt(x, dx), p, B + 7); });
      g.textAlign = 'right'; g.textBaseline = 'middle';
      lines(sy, this.y0, this.y1, y => { const p = this.Y(y); if (p > Tt + 16 * this.k && p < B + 2) g.fillText(fmt(y, dy), L - 7, p); });
      g.fillStyle = c.ink; g.font = this.font(16, true); g.textBaseline = 'top'; g.fillText(xl, Rr, B + 4);
      g.textAlign = 'right'; g.fillText(yl, L - 7, Tt - 6);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }
    clip(f) { const { g } = this, L = this.pad.l * this.k; g.save(); g.beginPath(); g.rect(L, this.pad.t, this.w - L - this.pad.r, this.h - this.pad.t - this.pad.b * this.k); g.clip(); f(); g.restore(); }
    line(xs, ys, o) {
      const { g } = this; g.strokeStyle = o.color; g.lineWidth = (o.width || 2) * Math.sqrt(this.k); g.setLineDash(o.dash || []); g.lineJoin = 'round'; g.beginPath();
      for (let i = 0; i < xs.length; i++) g.lineTo(this.X(xs[i]), this.Y(ys[i])); g.stroke(); g.setLineDash([]);
    }
    /* Хвиля, посаджена на рівень y0: додатна частина й від'ємна мають різний колір. */
    wave(xs, f, y0, px, o = {}) {
      const { g } = this, c = colors(), base = this.Y(y0), n = xs.length, lim = this.h * 2;
      const at = v => base - Math.max(-lim, Math.min(lim, v * px));
      for (const s of o.fill === false ? [] : [1, -1]) {
        g.fillStyle = alpha(s > 0 ? o.pos || c.pos : c.neg, o.alpha || .3); g.beginPath(); g.moveTo(this.X(xs[0]), base);
        for (let i = 0; i < n; i++) g.lineTo(this.X(xs[i]), f[i] * s > 0 ? at(f[i]) : base);
        g.lineTo(this.X(xs[n - 1]), base); g.fill();
      }
      g.lineWidth = (o.width || 2) * Math.sqrt(this.k); g.lineJoin = 'round'; g.setLineDash(o.dash || []);
      if (o.color) { g.strokeStyle = o.color; g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(this.X(xs[i]), at(f[i])); g.stroke(); }
      else for (const s of [1, -1]) {
        g.strokeStyle = s > 0 ? c.pos : c.neg; g.beginPath(); let on = false;
        for (let i = 0; i < n; i++) { if (f[i] * s >= 0) { if (!on) { g.moveTo(this.X(xs[i]), at(f[i])); on = true; } else g.lineTo(this.X(xs[i]), at(f[i])); } else on = false; }
        g.stroke();
      }
      g.setLineDash([]);
    }
    /* Підпис із підкладкою, щоб читався поверх кривих. */
    tag(text, x, y, o = {}) {
      const { g } = this, c = colors(); g.font = this.font(o.size || 13, o.math); g.textAlign = o.align || 'left'; g.textBaseline = 'middle';
      const w = g.measureText(text).width, a = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x, h = (o.size || 13) * this.k;
      g.fillStyle = alpha(c.paper, .88); g.fillRect(a - 4, y - h * .75, w + 8, h * 1.5); g.fillStyle = o.color || c.ink; g.fillText(text, x, y);
      if (o.sub) { g.font = this.font((o.size || 13) * .72); g.fillText(o.sub, a + w + 1, y + h * .35); }
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }
    png(name) { this.paint(); save(name, this.cv.toDataURL('image/png')); }
    pos(ev) { const b = this.cv.getBoundingClientRect(); return [ev.clientX - b.left, ev.clientY - b.top]; }
  }
  /* Перетягування мишею й пальцем одним набором подій. */
  function drag(cv, o) {
    let on = false;
    cv.addEventListener('pointerdown', e => { if (e.button) return; if (o.start(e) === false) return; on = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (on) o.move(e); else if (o.hover) o.hover(e); });
    for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { if (on) { on = false; o.end && o.end(e); } });
  }
  const still = () => root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  Object.assign(QM, { el, fmt, fmtE, plural, sym, slider, seg, pic, shapePic, math, group, btn, save, csvText, colors, alpha, nice, Sheet, drag, still });
  QM.tabs = QM.tabs || {};
})(typeof globalThis !== 'undefined' ? globalThis : this);
