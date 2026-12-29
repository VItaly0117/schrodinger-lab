/* Зміна розділу: старий аркуш швидко гасне, новий проявляється, графік креслить себе сам. */
(function (root) {
  'use strict';
  const QM = root.QM, { still } = QM; let timer = 0;
  QM.travel = (box, swap, enter) => {
    clearTimeout(timer); const end = () => { if (box) box.classList.remove('leave'); swap(); enter(); };
    if (still() || document.hidden || !box) { end(); return; }
    box.classList.add('leave'); timer = setTimeout(end, 110);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
