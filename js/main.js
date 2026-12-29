/* Перемикання розділів, режим проєктора, мова, стан у посиланні. */
(function () {
  'use strict';
  const QM = window.QM, T = QM.T, { el } = QM, store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* приватний режим */ } } };
  const order = ['home', 'states', 'space', 'tunnel', 'labs', 'tasks', 'theory'].filter(k => QM.tabs[k]), $ = id => document.getElementById(id), box = {}, ready = {};
  let cur = null, base = '';
  QM.lang = store.get('qm-lang') === 'en' && Object.keys(QM.en).length ? 'en' : 'uk'; document.documentElement.lang = QM.lang;

  function parse() {
    const h = location.hash.slice(1), i = h.indexOf('?'), id = i < 0 ? h : h.slice(0, i), o = {};
    if (i >= 0) for (const [k, v] of new URLSearchParams(h.slice(i + 1))) o[k] = v;
    return { id: order.includes(id) ? id : order[0], o: i >= 0 ? o : null };
  }
  const link = id => { const t = QM.tabs[id], o = t.get ? t.get() : null; return '#' + id + (o ? '?' + new URLSearchParams(o) : ''); };
  /* На телефоні меню ширше за екран: поточний розділ тримаємо посередині. */
  const center = () => { const n = $('nav'), a = n.querySelector('[aria-current]'); if (a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; };
  function open(id, o) {
    // Кнопка, яку натиснули, сховається разом зі старим розділом: передаємо фокус новому, а не початку сторінки.
    const lost = cur && cur !== id && box[cur].contains(document.activeElement);
    if (cur && cur !== id) { box[cur].classList.remove('on'); QM.tabs[cur].hide && QM.tabs[cur].hide(); }
    cur = id; box[id].classList.add('on'); document.title = id === 'home' ? base : T(QM.tabs[id].name) + ' | ' + base; if (id === 'home') $('home').setAttribute('aria-current', 'page'); else $('home').removeAttribute('aria-current'); if (lost) $('main').focus({ preventScroll: true });
    if (!ready[id]) { ready[id] = true; QM.tabs[id].init(box[id]); }
    if (o && QM.tabs[id].set) QM.tabs[id].set(o);
    for (const a of $('nav').children) if (a.dataset.id === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); center();
    QM.tabs[id].show && QM.tabs[id].show();
  }
  /* Місце на сторінці пам'ятає запис історії: «Назад» повертає до того самого досліду чи терміна. */
  const stamp = () => { const y = Math.round(scrollY); if ((history.state && history.state.y || 0) !== y) try { history.replaceState({ y }, ''); } catch (e) { /* забагато змін поспіль */ } };
  let st; history.scrollRestoration = 'manual'; addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(stamp, 250); }, { passive: true }); document.addEventListener('click', stamp, true);
  QM.go = (id, o) => { clearTimeout(st); history.pushState(null, '', '#' + id); window.scrollTo(0, 0); open(id, o); };
  /* Той самий перехід, але зі згасанням старого аркуша: для кліків, де далі нічого не залежить від нового розділу. */
  const ride = (id, act) => { if (id === cur) act(); else QM.travel(box[cur], act, () => enter(id)); };
  const enter = id => { if (cur === id && QM.tabs[id].enter) QM.tabs[id].enter(); };
  QM.visit = (id, o) => ride(id, () => QM.go(id, o));
  QM.linkOf = link;
  let tt; QM.toast = s => { $('toast').textContent = s; clearTimeout(tt); tt = setTimeout(() => { $('toast').textContent = ''; }, 3500); };
  const redrawAll = () => { QM.resetColors(); for (const k in ready) QM.tabs[k].redraw && QM.tabs[k].redraw(); };

  document.querySelectorAll('[data-t]').forEach(n => { n.textContent = T(n.textContent); }); base = T(document.title);
  for (const id of order) { box[id] = el('div', { class: 'tab', id: 'tab-' + id }); $('main').append(box[id]); if (id !== 'home') $('nav').append(el('a', { href: '#' + id, 'data-id': id, onclick: e => { e.preventDefault(); QM.visit(id); } }, T(QM.tabs[id].name))); }
  $('home').onclick = e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); QM.visit('home'); };
  $('projector').onclick = () => { const on = document.documentElement.classList.toggle('projector'); $('projector').setAttribute('aria-pressed', String(on)); store.set('qm-proj', on ? '1' : ''); redrawAll(); };
  if (store.get('qm-proj')) $('projector').click();
  if (!Object.keys(QM.en).length) $('lang').hidden = true;
  const other = QM.lang === 'en' ? 'Українська' : 'English'; $('lang').setAttribute('aria-label', other); $('lang').title = other; $('lang').lang = QM.lang === 'en' ? 'uk' : 'en'; $('lang').querySelector(`[data-l=${QM.lang}]`).className = 'now';
  for (const k of ['share', 'projector']) $(k).title = $(k).textContent.trim();
  $('lang').onclick = () => { store.set('qm-lang', QM.lang === 'en' ? 'uk' : 'en'); location.hash = link(cur); location.reload(); };
  QM.copy = async (url, done) => {
    try { await navigator.clipboard.writeText(url); QM.toast(done); }
    catch (e) { const a = el('textarea', { style: 'position:fixed;opacity:0' }), f = document.activeElement; a.value = url; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (f) f.focus({ preventScroll: true }); QM.toast(ok ? done : T('Скопіюйте адресу з рядка браузера')); }
  };
  $('share').onclick = () => {
    history.replaceState(history.state, '', link(cur)); QM.copy(location.href, T(['states', 'space', 'tunnel'].includes(cur) ? 'Посилання на цей дослід скопійовано' : 'Посилання на цю сторінку скопійовано'));
  };
  window.addEventListener('popstate', e => { const p = parse(), y = e.state && e.state.y; clearTimeout(st); ride(p.id, () => { window.scrollTo(0, y || 0); open(p.id, p.o); if (y) window.scrollTo(0, y); }); });
  $('skip').onclick = e => { e.preventDefault(); $('main').focus(); $('main').scrollIntoView(); };
  const p = parse(), start = () => open(p.id, p.o), fonts = document.fonts ? Promise.all(['italic 16px KaTeX_Math', '16px Inter', '600 16px Inter'].map(f => document.fonts.load(f, 'Eψя'))) : Promise.resolve();
  start(); if (history.state && history.state.y) window.scrollTo(0, history.state.y); fonts.then(() => { redrawAll(); center(); }, () => {});
  if (QM.counter) QM.counter();
  QM.travel(null, () => {}, () => enter(p.id));
})();
