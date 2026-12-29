/* Характер застосунку. Кожен розділ — рівень: у першого одна півхвиля, у другого дві.
   Рух лише один: хвилі тла розходяться, і новий графік креслиться пером. */
(function (root) {
  'use strict';
  const QM = root.QM, { still } = QM, PI = Math.PI;

  /* Півхвилі під назвою розділу: додатні й від'ємні своїм кольором. */
  QM.waveMark = n => {
    const W = 100, H = 12, seg = s => { let d = ''; for (let k = 0; k < n; k++) if ((k % 2 ? -1 : 1) === s) for (let i = 0; i <= 16; i++) d += (i ? 'L' : 'M') + ((k + i / 16) * W / n).toFixed(1) + ' ' + (H / 2 - s * (H / 2 - 1.5) * Math.sin(PI * i / 16)).toFixed(1); return d; };
    const t = document.createElement('template'); t.innerHTML = `<svg class="wave" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="p" d="${seg(1)}"/><path class="n" d="${seg(-1)}"/></svg>`; return t.content.firstChild;
  };

  /* Тло: хвилі від двох щілин. У спокої нерухоме; між розділами хвилі розходяться, а щілини міняють відстань. */
  let field = null, gap = .3, phase = 0, raf = 0;
  function paint() {
    const q = 3, w = Math.ceil(innerWidth / q), h = Math.ceil(innerHeight / q), g = field.getContext('2d'), dark = document.documentElement.classList.contains('projector');
    if (field.width !== w || field.height !== h) { field.width = w; field.height = h; }
    const im = g.createImageData(w, h), D = new Uint32Array(im.data.buffer), k = 2 * PI / (44 / q), y1 = -h * .1, x1 = w * (.46 - gap / 2), x2 = w * (.46 + gap / 2), top = dark ? 9 : 19;
    for (let y = 0, o = 0; y < h; y++) { const d2 = (y - y1) ** 2; for (let x = 0; x < w; x++, o++) { const c = (Math.cos(k * Math.sqrt((x - x1) ** 2 + d2) - phase) + Math.cos(k * Math.sqrt((x - x2) ** 2 + d2) - phase)) / 2; if (c > 0) D[o] = (c * c * top) << 24 | 0xffffff; } }
    g.putImageData(im, 0, 0);
  }
  QM.paintField = () => {
    if (!field) { field = document.createElement('canvas'); field.id = 'field'; field.setAttribute('aria-hidden', 'true'); document.body.prepend(field); let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(paint, 150); }); }
    paint();
  };
  const slit = n => .14 + .066 * n; // шостий розділ: щілини на 0.19 і 0.73 ширини, обидві на екрані
  function flow(n) {
    cancelAnimationFrame(raf); const g0 = gap, p0 = phase, g1 = slit(n), t0 = performance.now(), T = 1300; if (still()) { gap = g1; paint(); return; }
    const go = t => { const u = Math.min(1, Math.max(0, (t - t0) / T)), e = 1 - (1 - u) ** 3; gap = g0 + (g1 - g0) * e; phase = p0 + 4 * PI * e; paint(); if (u < 1) raf = requestAnimationFrame(go); else phase %= 2 * PI; }; raf = requestAnimationFrame(go);
  }

  /* Зміна розділу: старий аркуш гасне, новий проявляється, графік креслить себе сам. */
  let timer = 0;
  QM.travel = (n, box, swap, enter) => {
    clearTimeout(timer); const end = () => { if (box) box.classList.remove('leave'); swap(); flow(n); enter(); };
    if (still() || document.hidden || !box) { end(); return; }
    box.classList.add('leave'); timer = setTimeout(end, 130);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
