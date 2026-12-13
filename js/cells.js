/* cells.js — وضع "خلية خلية": نفس الريبورت كامل، خلية لكل خانة في الفورم،
   والنسخ بينقل التركيز للخلية اللي بعدها. */
(function () {
  'use strict';

  var t = I18N.t;
  var KEY = 'ischool_report_mode';
  var active = 0;

  function mode() {
    try { return localStorage.getItem(KEY) === 'cells' ? 'cells' : 'all'; } catch (e) { return 'all'; }
  }

  function setMode(m) {
    try { localStorage.setItem(KEY, m === 'cells' ? 'cells' : 'all'); } catch (e) { /* ignore */ }
  }

  function list() {
    return Array.prototype.slice.call(document.querySelectorAll('.cells .cell'));
  }

  function counter() {
    var el = document.getElementById('cells-count');
    if (!el) return;
    var n = list().length;
    if (!n) return;
    el.textContent = t('fillProgress', { n: Math.min(active + 1, n), total: n });
  }

  function scrollTo(el) {
    if (!el) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }

  function focusCell(i, scroll) {
    var cells = list();
    if (!cells.length) return;
    if (i < 0) i = 0;
    if (i > cells.length - 1) i = cells.length - 1;
    active = i;
    cells.forEach(function (el, n) { el.classList.toggle('is-active', n === i); });
    counter();
    if (scroll) scrollTo(cells[i]);
  }

  function cellText(el) {
    var box = el && el.querySelector('[data-cell-text]');
    return box ? box.textContent : '';
  }

  function next() {
    var cells = list();
    var el = cells[active];
    if (!el) return;
    el.classList.add('is-done');
    if (active < cells.length - 1) focusCell(active + 1, true);
    else counter();
  }

  function copyAndNext() {
    var cells = list();
    var el = cells[active];
    if (!el) return;
    if (!el.querySelector('[data-cell-copy]')) { next(); return; }
    Views.copyText(cellText(el)).then(function () { next(); });
  }

  function afterRender() {
    if (mode() !== 'cells') return;
    var cells = list();
    if (!cells.length) return;
    cells.forEach(function (el) { el.classList.remove('is-active', 'is-done'); });
    focusCell(0, false);
  }

  document.addEventListener('click', function (ev) {
    var copyBtn = ev.target.closest('[data-cell-copy]');
    if (copyBtn) {
      var c = copyBtn.closest('.cell');
      var i = Number(c && c.getAttribute('data-cell'));
      if (!isNaN(i)) active = i;
      copyAndNext();
      return;
    }
    var nextBtn = ev.target.closest('[data-cell-next]');
    if (nextBtn) {
      var c2 = nextBtn.closest('.cell');
      var i2 = Number(c2 && c2.getAttribute('data-cell'));
      if (!isNaN(i2)) active = i2;
      next();
      return;
    }
    var any = ev.target.closest('.cells .cell');
    if (any) {
      var i3 = Number(any.getAttribute('data-cell'));
      if (!isNaN(i3) && i3 !== active) focusCell(i3, false);
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (mode() !== 'cells' || !document.querySelector('.cells')) return;
    var tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.key === 'Enter') { ev.preventDefault(); copyAndNext(); }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); focusCell(active + 1, true); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); focusCell(active - 1, true); }
  });

  window.Cells = { mode: mode, setMode: setMode, afterRender: afterRender, focus: focusCell };
})();
