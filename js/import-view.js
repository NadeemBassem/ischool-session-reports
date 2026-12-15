/* import-view.js — مراجعة الطلاب المستخرجين من صورة الداشبورد قبل الحفظ */
(function () {
  'use strict';

  var t = I18N.t;
  var esc = Views.esc;

  var ID_RE = /(?:^|\s)[Ss5\u0665]\s*[-\u2013\u2014:]\s*(\d{4,7})/;

  /* اسم الطالب والـID في نص واحد في الشيت، وبنفصلهم وقت الحفظ بس */
  function splitNameId(text) {
    var v = String(text || '').replace(/[@\u00B7\u2022]+/g, ' ').replace(/\s+/g, ' ').trim();
    var m = v.match(ID_RE);
    var id = m ? 'S-' + m[1] : '';
    var name = (m ? v.replace(ID_RE, ' ') : v).replace(/\s+/g, ' ').trim();
    return { name: name, id: id };
  }

  function rowHtml(row, index) {
    var combined = String(row.studentName || '').replace(/[@\u00B7\u2022]+$/g, '').replace(/\s+/g, ' ').trim();
    var reasons = [];
    if (row.unsure && row.unsureReason) reasons.push(row.unsureReason);
    if (combined.length < 2) reasons.push(t('importNoName'));
    var flagged = reasons.length > 0;

    return '<div class="imp-row' + (flagged ? ' is-flagged' : '') + '" data-row="' + index + '">' +
      '<div class="imp-row-head">' +
      '<span class="imp-num">' + (index + 1) + '</span>' +
      (flagged ? '<span class="imp-flag">' + esc(reasons.join(' · ')) + '</span>' : '<span class="imp-ok">' + esc(t('importClean')) + '</span>') +
      '<button class="icon-btn imp-del" type="button" data-action="imp-remove" aria-label="' + t('cancel') + '">' + Views.icon('close') + '</button>' +
      '</div>' +
      '<div class="imp-fields imp-fields-4">' +
      '<label class="imp-f imp-f-name"><span>' + t('importNameId') + '</span>' +
      '<input class="input" name="name" dir="auto" autocomplete="off" value="' + esc(combined) + '"></label>' +
      '<label class="imp-f imp-f-code"><span>' + t('lectureNo') + '</span>' +
      '<input class="input" name="lessonCode" dir="ltr" autocomplete="off" value="' + esc(row.lessonCode || '') + '"></label>' +
      '<label class="imp-f imp-f-title"><span>' + t('lessonTitle') + '</span>' +
      '<input class="input" name="lessonTitle" dir="auto" autocomplete="off" value="' + esc(row.lessonTitle || '') + '"></label>' +
      '<label class="imp-f imp-f-time"><span>' + t('scheduledTime') + '</span>' +
      '<input class="input" name="time" dir="ltr" autocomplete="off" value="' + esc(row.time || '') + '"></label>' +
      '</div></div>';
  }

  function open(rows, dateISO, info) {
    close();
    var list = (rows || []).slice();
    var flagged = list.filter(function (r) {
      var text = String(r.studentName || '').replace(/[@\u00B7\u2022]+$/g, '').trim();
      var parts = splitNameId(text);
      return r.unsure || !parts.name || !parts.id;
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
      var combined = get('name');
      var parts = splitNameId(combined);
      rows.push({
        combined: combined,
        /* لو الاسم نفسه مش مقروء، بنحط الـID في خانة الاسم عشان الكارت مايفضلش فاضي */
        studentName: parts.name || parts.id,
        studentId: parts.id,
        lessonCode: get('lessonCode'),
        lessonTitle: get('lessonTitle'),
        scheduledTime: get('time'),
        valid: combined.length > 1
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

  window.ImportView = { open: open, close: close, collect: collect, removeRow: removeRow, has: has, splitNameId: splitNameId };
})();
