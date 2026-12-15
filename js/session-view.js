/* session-view.js — شاشة سيشن الطالب: الملاحظات، الغياب/التجميد، والتوليد */
(function () {
  'use strict';

  var t = I18N.t;
  var esc = Views.esc;

  function session(entryId) {
    var entry = Store.getEntry(entryId);
    if (!entry) {
      return Views.topbar('week') + '<main class="container"><div class="card empty">' + t('dayEmpty') + '</div></main>';
    }

    var st = Store.entryStatus(entry);
    var report = entry.reportId ? Store.getReport(entry.reportId) : null;
    var dateLabel = Store.formatLong(Store.fromISO(entry.date));
    var hasText = (entry.notes || '').trim().length > 10 || (entry.description || '').trim().length > 10;
    var ready = entry.studentName.trim().length > 1 && hasText && st === 'attended';

    var marks =
      '<div class="session-marks">' +
      '<button class="btn mark-btn' + (st === 'absent' ? ' is-on' : '') + '" type="button" data-action="mark-absent" data-entry="' + entry.id + '">' +
      (st === 'absent' ? t('markAbsentOn') : t('markAbsent')) + '</button>' +
      '<button class="btn mark-btn' + (st === 'frozen' ? ' is-on' : '') + '" type="button" data-action="mark-frozen" data-entry="' + entry.id + '">' +
      (st === 'frozen' ? t('markFrozenOn') : t('markFrozen')) + '</button>' +
      '</div>';

    var offRow = st === 'attended' ? '' :
      '<div class="session-off">' +
      '<span class="status-pill st-' + st + '">' + Views.statusLabel(st) + '</span>' +
      '<span class="session-off-note">' + esc(t('genOffNote')) + '</span>' +
      '<button class="btn btn-sm btn-ghost" type="button" data-action="mark-attended" data-entry="' + entry.id + '">' + t('markUndo') + '</button>' +
      '</div>';

    var actions = st === 'attended'
      ? '<div class="session-actions">' +
        '<button class="btn btn-primary" type="button" data-action="generate"' + (ready ? '' : ' disabled title="' + t('needNameNotes') + '"') + '>' +
        (report ? t('btnRegenerate') : t('btnGenerate')) + '</button>' +
        (report ? '<a class="btn" href="#/report/' + report.id + '">' + t('btnOpenReport') + '</a>' : '') +
        '</div>'
      : '';

    return Views.topbar('week') +
      '<main class="container">' +
      '<div class="page-head session-head">' +
      '<div>' +
      '<div class="session-date">' + esc(dateLabel) + '</div>' +
      '<h1>' + esc(entry.studentName) + '</h1>' +
      '<div class="sub">' + (entry.studentId ? esc(entry.studentId) + ' · ' : '') +
      (entry.cover ? '<span class="status-pill badge-cover">' + t('coverBadge') + '</span> ' : '') +
      '<span class="status-pill st-' + st + '">' + Views.statusLabel(st) + '</span></div>' +
      '</div>' +
      '<div class="spacer"></div>' +
      '<a class="btn btn-sm btn-ghost" href="#/week">' + t('backToWeek') + '</a>' +
      '</div>' +

      '<div class="card card-pad session-card" data-entry="' + entry.id + '">' +
      Views.photoBlock(entry.studentRef ? Store.getStudent(entry.studentRef) : null) +
      '<div class="session-pair">' +
      '<div class="field"><label for="s-code">' + t('lessonCode') + '</label>' +
      '<input class="input" id="s-code" data-field="lessonCode" value="' + esc(entry.lessonCode) + '" placeholder="L9" dir="ltr"></div>' +
      '<div class="field"><label for="s-title">' + t('lessonTitle') + '</label>' +
      '<input class="input" id="s-title" data-field="lessonTitle" value="' + esc(entry.lessonTitle) + '"></div>' +
      '</div>' +
      '<div class="field session-desc"><div class="field-head"><label for="s-desc">' + t('sessionDesc') + '</label>' +
      '<span class="field-hint">' + t('descHint') + '</span></div>' +
      '<textarea class="textarea" id="s-desc" data-field="description" placeholder="' + t('descPlaceholder') + '">' + esc(entry.description || '') + '</textarea></div>' +
      '<div class="field session-notes"><label for="s-notes">' + t('sessionNotes') + '</label>' +
      '<textarea class="textarea" id="s-notes" data-field="notes" placeholder="' + t('notesPlaceholder') + '">' + esc(entry.notes) + '</textarea></div>' +
      marks +
      offRow +
      actions +
      '</div>' +
      '</main>';
  }

  window.SessionView = { session: session };
})();
