/* Налаштування для версії на сайті.
   author: ім'я для сторінки «Про програму», порожній рядок лишає тільки «студент кафедри фізики».
   counter: лічильник відвідувань. Створіть його на flagcounter.com, знайдіть у виданому коді адресу виду
   s05.flagcounter.com/count/XXXX/ або /count2/XXXX/ і впишіть XXXX у counter, а s05 у server. Порожній рядок вимикає лічильник.
   З папки (file://) і з localhost програма до мережі не звертається за будь-яких налаштувань. */
(function (root) {
  'use strict';
  const QM = root.QM = root.QM || {};
  QM.site = { author: '', counter: '', server: 's05' };

  QM.counterOn = () => { const l = root.location, s = QM.site; return !!l && /^https?:$/.test(l.protocol) && !/^(localhost|.+\.localhost|127(\.\d+){3}|\[::1\])$/i.test(l.hostname) && /^[A-Za-z0-9]+$/.test(s.counter) && /^s\d+$/.test(s.server); };
  QM.counter = () => {
    if (!QM.counterOn()) return; const { counter: c, server: s } = QM.site, f = document.getElementById('counter'), { el, T } = QM;
    f.replaceChildren(el('a', { href: 'https://info.flagcounter.com/' + c, target: '_blank', rel: 'noopener noreferrer' }, el('img', { referrerpolicy: 'no-referrer', loading: 'lazy', alt: T('Лічильник відвідувань за країнами'), src: `https://${s}.flagcounter.com/count/${c}/bg_FFFFFF/txt_16213A/border_C3CFDF/columns_3/maxflags_12/viewers_0/labels_1/pageviews_1/flags_0/percent_0/` }))); f.hidden = false;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
