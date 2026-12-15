/* import-view.js — مراجعة الطلاب المستخرجين من صورة الداشبورد قبل الحفظ */
(function () {
  'use strict';

  var t = I18N.t;
  var esc = Views.esc;

  var ID_RE = /^s\s*-?\s*\d{3,}$/i;

  function looksLikeId(v) { return ID_RE.test(String(v || '').replace(/\u200f|\u200e/g, '').trim()); }

  /* الاسم والـID ساعات بيتقروا متبدلين في الصورة. بنصلحهم هنا وبنقول للمستخدم. */
  function fixSwap(row) {
    var name = String(row.studentName || '').trim();
    var sid = String(row.studentId || '').trim();
    if (looksLikeId(name) && sid && !looksLikeId(sid)) {
      return { name: sid, sid: name, swapped: true };
    }
    return { name: name, sid: sid, swapped: false };
  }

  function rowHtml(row, index) {
    var fixed = fixSwap(row);
    var flagged = !!(row.unsure || fixed.swapped || !fixed.name || !fixed.sid || !looksLikeId(fixed.sid));
    var reasons = [];
    if (row.unsure && row.unsureReason) reasons.push(row.unsureReason);
    if (fixed.swapped) reasons.push(t('importSwapped'));
    if (!fixed.sid) reasons.push(t('importNoId'));
    else if (!looksLikeId(fixed.sid)) reasons.push(t('importBadId'));
    if (!fixed.name) reasons.push(t('importNoName'));

    var langs = ['Arabic', 'English', 'Other'];
    var lang = langs.indexOf(row.language) > -1 ? row.language : 'Arabic';

    return '<div class="imp-row' + (flagged ? ' is-flagged' : '') + '" data-row="' + index + '">' +
      '<div class="imp-row-head">' +
      '<span class="imp-num">' + (index + 1) + '</span>' +
      (flagged ? '<span class="imp-flag">' + esc(reasons.join(' · ')) + '</span>' : '<span class="imp-ok">' + esc(t('importClean')) + '</span>') +
      '<button class="icon-btn imp-del" type="button" data-action="imp-remove" aria-label="' + t('cancel') + '">' + Views.icon('close') + '</button>' +
      '</div>' +
      '<div class="imp-fields">' +
      '<label class="imp-f"><span>' + t('studentName') + '</span>' +
      '<input class="input" name="name" dir="auto" autocomplete="off" value="' + esc(fixed.name) + '"></label>' +
      '<label class="imp-f"><span>' + t('studentIdLabel') + '</span>' +
      '<input class="input" name="sid" dir="ltr" autocomplete="off" value="' + esc(fixed.sid) + '"></label>' +
      '<label class="imp-f imp-f-code"><span>' + t('lessonCode') + '</span>' +
      '<input class="input" name="lessonCode" dir="ltr" autocomplete="off" value="' + esc(row.lessonCode || '') + '"></label>' +
      '<label class="imp-f imp-f-title"><span>' + t('lessonTitle') + '</span>' +
      '<input class="input" name="lessonTitle" dir="auto" autocomplete="off" value="' + esc(row.lessonTitle || '') + '"></label>' +
      '<label class="imp-f imp-f-time"><span>' + t('scheduledTime') + '</span>' +
      '<input class="input" name="time" dir="ltr" autocomplete="off" value="' + esc(row.time || '') + '"></label>' +
      '<label class="imp-f imp-f-lang"><span>' + t('language') + '</span>' +
      '<select class="input" name="language">' +
      langs.map(function (l) {
        return '<option value="' + l + '"' + (l === lang ? ' selected' : '') + '>' + l + '</option>';
      }).join('') + '</select></label>' +
      '</div></div>';
  }

  function open(rows, dateISO, info) {
    close();
    var list = (rows || []).slice();
    var flagged = list.filter(function (r) {
      var f = fixSwap(r);
      return r.unsure || f.swapped || !f.name || !f.sid || !looksLikeId(f.sid);
    }).length;

    var el = document.createElement('div');
    el.className = 'modal';
    el.id = 'import-modal';
    el.innerHTML =
      '<div class="modal-panel import-modal" role="dialog" aria-modal="true" aria-labelledby="imp-title">' +
      '<div class="imp-head">' +
      '<h2 id="imp-title">' + esc(t('importTitle')) + '</h2>' +
      '<p class="imp-sub">' + esc(t('importSub', { date: (info && info.dateLabel) || '', n: list.length })) + '</p>' +
      (flagged ? '<p class="imp-warn">' + esc(t('importWarn', { n: flagged })) + '</p>' : '') +
      '</div>' +
      (list.length
        ? '<div class="imp-list">' + list.map(rowHtml).join('') + '</div>'
        : '<p class="imp-empty">' + esc(t('importEmpty')) + '</p>') +
      '<div class="imp-foot">' +
      '<button class="btn btn-primary" type="button" data-action="import-save" data-date="' + esc(dateISO) + '"' + (list.length ? '' : ' disabled') + '>' + esc(t('importAdd')) + '</button>' +
      '<button class="btn btn-ghost" type="button" data-action="import-cancel">' + esc(t('cancel')) + '</button>' +
      '<span class="imp-note">' + esc(t('importNote')) + '</span>' +
      '</div></div>';
    document.body.appendChild(el);
    document.body.classList.add('modal-lock');
  }

  function close() {
    var el = document.getElementById('import-modal');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.body.classList.remove('modal-lock');
  }

  /* بيرجع الصفوف من الفورم زي ما المستخدم عدلها */
  function collect() {
    var rows = [];
    var nodes = document.querySelectorAll('#import-modal .imp-row');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var get = function (name) {
        var input = n.querySelector('[name="' + name + '"]');
        return input ? String(input.value || '').trim() : '';
      };
      var name = get('name');
      var sid = get('sid');
      var lang = n.querySelector('[name="language"]');
      rows.push({
        studentName: name,
        studentId: sid,
        lessonCode: get('lessonCode'),
        lessonTitle: get('lessonTitle'),
        scheduledTime: get('time'),
        language: lang ? lang.value : 'Arabic',
        valid: name.length > 1 && !!sid
      });
    }
    return rows;
  }

  function removeRow(btn) {
    var row = btn && btn.closest ? btn.closest('.imp-row') : null;
    if (row && row.parentNode) row.parentNode.removeChild(row);
    var rows = document.querySelectorAll('#import-modal .imp-row');
    for (var i = 0; i < rows.length; i++) {
      var num = rows[i].querySelector('.imp-num');
      if (num) num.textContent = String(i + 1);
    }
  }

  function has() { return !!document.getElementById('import-modal'); }

  window.ImportView = { open: open, close: close, collect: collect, removeRow: removeRow, has: has, looksLikeId: looksLikeId };
})();
