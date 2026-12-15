/* archive.js — صفحة الأرشيف: بتفتح ملف تصدير وتتعرض للقراءة بس.
   الملف بيتقري في الذاكرة، ومش بيتكتب في localStorage ولا مرة. */
(function () {
  'use strict';

  var t = I18N.t;
  var esc = Views.esc;
  var data = null;
  var error = '';

  function isExport(obj) {
    return !!(obj && typeof obj === 'object' && Array.isArray(obj.students) && Array.isArray(obj.reports));
  }

  function normalize(obj) {
    return {
      schemaVersion: Number(obj.schemaVersion) || 1,
      exportedAt: String(obj.exportedAt || ''),
      tutorName: String(obj.tutorName || ''),
      students: obj.students,
      entries: (Array.isArray(obj.entries) ? obj.entries : []).map(function (e) {
        var copy = {};
        Object.keys(e || {}).forEach(function (k) { copy[k] = e[k]; });
        if (copy.status !== 'absent' && copy.status !== 'frozen') copy.status = 'attended';
        var desc = typeof copy.description === 'string' ? copy.description.trim() : '';
        var notes = typeof copy.notes === 'string' ? copy.notes.trim() : '';
        copy.notes = desc ? (notes ? desc + '\n\n' + notes : desc) : notes;
        delete copy.description;
        return copy;
      }),
      reports: obj.reports
    };
  }

  function load(text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { obj = null; }
    if (!isExport(obj)) {
      error = t('archiveBad');
      return false;
    }
    data = normalize(obj);
    error = '';
    Store.setOverride(data);
    return true;
  }

  function close() {
    data = null;
    error = '';
    Store.setOverride(null);
  }

  function has() { return !!data; }
  function info() { return data; }
  function lastError() { return error; }

  function banner() {
    return '<div class="banner"><span class="banner-icon">' + Views.icon('lock') + '</span><span>' + esc(t('archiveBanner')) + '</span></div>';
  }

  function picker() {
    return '<div class="card card-pad archive-picker" id="archive-drop">' +
      '<h2 class="card-title">' + t('archiveOpenBtn') + '</h2>' +
      '<p class="small muted">' + esc(t('archiveEmpty')) + '</p>' +
      '<input type="file" id="archive-file" class="file-input" accept="application/json,.json">' +
      '<div class="error-text" id="archive-error">' + esc(error) + '</div>' +
      '</div>';
  }

  function summary() {
    var when = '';
    if (data.exportedAt) {
      var d = new Date(data.exportedAt);
      when = isNaN(d.getTime()) ? data.exportedAt : Store.formatFull(d);
    }
    return '<div class="cells-bar archive-summary">' +
      '<span class="cells-count">' + esc(t('archiveLoaded', { students: data.students.length, reports: data.reports.length, date: when || '—' })) + '</span>' +
      (data.tutorName ? '<span class="pill">' + esc(data.tutorName) + '</span>' : '') +
      '<span class="pill">schema ' + data.schemaVersion + '</span>' +
      '</div>';
  }

  function page() {
    var head = Views.topbar('archive') +
      '<main class="container">' +
      '<div class="page-head"><div><h1>' + t('archiveTitle') + '</h1><div class="sub">' + t('archiveSub') + '</div></div>' +
      (data ? '<div class="spacer"></div><button class="btn btn-sm btn-ghost" type="button" data-action="archive-close">' + t('archiveClose') + '</button>' : '') +
      '</div>' +
      banner();

    if (!data) return head + picker() + '</main>';
    return head + summary() + Views.studentsGrid('#/archive/student/') + '</main>';
  }

  function studentPage(id) {
    if (!data) return page();
    return ReportView.student(id);
  }

  function reportPage(id) {
    if (!data) return page();
    return ReportView.report(id);
  }

  window.Archive = {
    load: load,
    close: close,
    has: has,
    info: info,
    lastError: lastError,
    page: page,
    studentPage: studentPage,
    reportPage: reportPage
  };
})();
