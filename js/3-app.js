/* app.js — الراوتر والأحداث والتوليد */
(function () {
  'use strict';

  var t = I18N.t;
  var appEl = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var weekISO = Store.toISO(Store.weekStart(new Date()));
  var toastTimer = null;
  var setupDraft = null;

  /* ---------- helpers ---------- */

  function autoGrow(el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = Math.min(Math.max(el.scrollHeight, 96), 260) + 'px';
  }

  function growNotes() {
    var list = document.querySelectorAll('[data-field="notes"]');
    for (var i = 0; i < list.length; i++) autoGrow(list[i]);
  }

  function render(html) {
    appEl.innerHTML = html;
    growNotes();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function toast(msg, isError) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (isError ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 3400);
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-2000px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    fallback();
    return Promise.resolve();
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) {
      btn.dataset.label = btn.innerHTML;
      btn.disabled = true;
      btn.classList.add('is-busy');
      btn.innerHTML = '<span class="spinner"></span> ' + (label || '…');
    } else {
      btn.disabled = false;
      btn.classList.remove('is-busy');
      if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
    }
  }

  function recentReports(name, code, skipId) {
    var norm = function (s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); };
    var list = Store.raw().reports.filter(function (r) {
      if (skipId && r.id === skipId) return false;
      if (code && r.studentCode) return norm(r.studentCode) === norm(code);
      return norm(r.studentName) === norm(name);
    });
    list.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : (b.generatedAt || 0) - (a.generatedAt || 0)); });
    return list.slice(0, 3).map(function (r) {
      var d = r.data || {};
      return {
        date: r.date,
        lessonCode: r.lessonCode,
        lessonTitle: r.lessonTitle,
        feedback: d.feedback,
        generalComment: d.generalComment,
        issuesSummary: d.issuesSummary
      };
    });
  }

  /* ---------- routes ---------- */

  function route() {
    var hash = (location.hash || '').replace(/^#\/?/, '');
    var parts = hash.split('/');
    var view = parts[0] || 'week';

    if (!Store.isSetup()) {
      if (view !== 'setup') { location.replace('#/setup'); return; }
      render(Views.setup('', setupDraft));
      setupDraft = null;
      return;
    }
    if (view === 'setup') { location.replace('#/week'); return; }

    if (view === 'week') {
      render(Views.week(weekISO));
    } else if (view === 'students') {
      render(Views.students());
    } else if (view === 'student' && parts[1]) {
      render(ReportView.student(parts[1]));
    } else if (view === 'report' && parts[1]) {
      render(ReportView.report(parts[1]));
    } else if (view === 'settings') {
      render(Views.settings());
    } else {
      render(Views.week(weekISO));
    }
  }

  /* ---------- generation ---------- */

  function entryContext(entry) {
    var tutor = Store.getTutor();
    return {
      apiKey: tutor.apiKey,
      model: tutor.model,
      tutorName: tutor.name,
      studentName: entry.studentName.trim(),
      studentId: (entry.studentId || '').trim(),
      lessonCode: (entry.lessonCode || '').trim(),
      lessonTitle: (entry.lessonTitle || '').trim(),
      dateISO: entry.date,
      notes: entry.notes.trim(),
      recent: recentReports(entry.studentName.trim(), (entry.studentId || '').trim())
    };
  }

  async function generateForEntry(entryId, btn) {
    var entry = Store.getEntry(entryId);
    if (!entry) return;
    if (entry.studentName.trim().length < 2) { toast(t('toastWriteName'), true); return; }
    if (entry.notes.trim().length < 10) { toast(t('toastWriteNotes'), true); return; }
    var tutor = Store.getTutor();
    if (!tutor.apiKey) { toast(t('toastAddKey'), true); location.hash = '#/settings'; return; }

    busy(btn, true, t('working'));
    try {
      var data = await Gemini.generate(entryContext(entry));
      var student = Store.findOrCreateStudent(entry.studentName, entry.studentId);
      var existing = entry.reportId ? Store.getReport(entry.reportId) : null;
      var report = existing || { id: null, entryId: entry.id, date: entry.date };
      report.studentRef = student.id;
      report.studentName = student.name;
      report.studentCode = (entry.studentId || student.studentId || '').trim();
      report.entryId = entry.id;
      report.date = entry.date;
      report.lessonCode = (entry.lessonCode || '').trim();
      report.lessonTitle = (entry.lessonTitle || '').trim();
      report.notes = entry.notes;
      report.tutorName = tutor.name;
      report.model = tutor.model;
      report.generatedAt = Date.now();
      report.data = data;
      Store.saveReport(report);
      Store.updateEntry(entry.id, { reportId: report.id });
      toast(t('toastGenerated'));
      location.hash = '#/report/' + report.id;
    } catch (e) {
      busy(btn, false);
      toast(e && e.friendly ? e.friendly : t('toastErr'), true);
    }
  }

  async function regenerate(reportId, btn) {
    var report = Store.getReport(reportId);
    if (!report) return;
    var notesEl = document.getElementById('regen-notes');
    var notes = notesEl ? notesEl.value.trim() : report.notes;
    if (notes.length < 10) { toast(t('toastNotesShort'), true); return; }
    var tutor = Store.getTutor();
    if (!tutor.apiKey) { toast(t('toastAddKey'), true); return; }

    busy(btn, true, t('working'));
    try {
      var data = await Gemini.generate({
        apiKey: tutor.apiKey,
        model: tutor.model,
        tutorName: tutor.name,
        studentName: report.studentName,
        studentId: report.studentCode,
        lessonCode: report.lessonCode,
        lessonTitle: report.lessonTitle,
        dateISO: report.date,
        notes: notes,
        recent: recentReports(report.studentName, report.studentCode, report.id)
      });
      report.notes = notes;
      report.data = data;
      report.model = tutor.model;
      report.generatedAt = Date.now();
      Store.saveReport(report);
      var entry = report.entryId ? Store.getEntry(report.entryId) : null;
      if (entry) Store.updateEntry(entry.id, { notes: notes, reportId: report.id });
      toast(t('toastUpdated'));
      route();
    } catch (e) {
      busy(btn, false);
      toast(e && e.friendly ? e.friendly : t('toastErr'), true);
    }
  }

  function captureSetupDraft() {
    var form = document.getElementById('setup-form');
    if (!form) return;
    setupDraft = {
      name: form.querySelector('[name="name"]').value,
      key: form.querySelector('[name="key"]').value
    };
  }

  /* ---------- events ---------- */

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var action = el.dataset.action;

    if (action === 'set-lang') {
      captureSetupDraft();
      I18N.setLang(el.dataset.lang);
      route();
      return;
    }

    if (action === 'set-theme') {
      captureSetupDraft();
      I18N.setTheme(I18N.getTheme() === 'dark' ? 'light' : 'dark');
      route();
      return;
    }

    if (action === 'add-entry') {
      var entry = Store.addEntry(el.dataset.date);
      if (!entry) { toast(t('toastDayFull', { max: Store.MAX_PER_DAY }), true); return; }
      route();
      var nameInput = document.querySelector('[data-entry="' + entry.id + '"] .entry-name');
      if (nameInput) nameInput.focus();
      return;
    }

    if (action === 'delete-entry') {
      var wrap = el.closest('[data-entry]');
      if (!wrap) return;
      var id = wrap.dataset.entry;
      var item = Store.getEntry(id);
      if (!item) return;
      var hasReport = !!(item.reportId && Store.getReport(item.reportId));
      if (!window.confirm(hasReport ? t('confirmDeleteReport') : t('confirmDelete'))) return;
      Store.removeEntry(id);
      route();
      return;
    }

    if (action === 'generate') {
      var cardEl = el.closest('[data-entry]');
      if (!cardEl) return;
      generateForEntry(cardEl.dataset.entry, el);
      return;
    }

    if (action === 'copy') {
      var src = document.getElementById(el.dataset.copyEl);
      if (!src) return;
      copyText(src.textContent).then(function () { toast(t('copied')); });
      return;
    }

    if (action === 'copy-all') {
      var m = (location.hash || '').match(/report\/(.+)$/);
      if (!m) return;
      var rep = Store.getReport(m[1]);
      if (!rep) return;
      copyText(ReportView.reportText(rep)).then(function () { toast(t('copyAllDone')); });
      return;
    }

    if (action === 'regenerate') {
      regenerate(el.dataset.report, el);
      return;
    }

    if (action === 'week-prev' || action === 'week-next' || action === 'week-today') {
      if (action === 'week-today') {
        weekISO = Store.toISO(Store.weekStart(new Date()));
      } else {
        var d = Store.fromISO(weekISO);
        weekISO = Store.toISO(Store.addDays(d, action === 'week-prev' ? -7 : 7));
      }
      if (location.hash !== '#/week') location.hash = '#/week';
      else route();
      return;
    }
  });

  document.addEventListener('input', function (ev) {
    var field = ev.target.closest('[data-field]');
    if (!field) return;
    var card = field.closest('[data-entry]');
    if (!card) return;
    var patch = {};
    patch[field.dataset.field] = field.value;
    Store.updateEntry(card.dataset.entry, patch);
    if (field.dataset.field === 'notes') autoGrow(field);

    if (field.dataset.field === 'studentName' || field.dataset.field === 'notes') {
      var btn = card.querySelector('[data-action="generate"]');
      var item = Store.getEntry(card.dataset.entry);
      if (btn && item) {
        var ready = item.studentName.trim().length > 1 && item.notes.trim().length > 10;
        btn.disabled = !ready;
        btn.title = ready ? '' : t('needNameNotes');
      }
    }
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    if (form.id === 'setup-form') {
      ev.preventDefault();
      var name = form.querySelector('[name="name"]').value.trim();
      var key = form.querySelector('[name="key"]').value.trim();
      var errEl = document.getElementById('setup-error');
      if (name.length < 2) { errEl.textContent = t('errName'); return; }
      if (key.length < 20) { errEl.textContent = t('errKey'); return; }
      Store.setTutor({ name: name, apiKey: key });
      location.hash = '#/week';
      route();
      return;
    }
    if (form.id === 'settings-form') {
      ev.preventDefault();
      var n = form.querySelector('[name="name"]').value.trim();
      var k = form.querySelector('[name="key"]').value.trim();
      var model = form.querySelector('[name="model"]').value;
      var msg = document.getElementById('settings-msg');
      if (n.length < 2) { msg.textContent = t('errName'); return; }
      if (k.length < 20) { msg.textContent = t('errKey'); return; }
      Store.setTutor({ name: n, apiKey: k, model: model });
      msg.textContent = '';
      toast(t('saved'));
      route();
      return;
    }
  });

  document.addEventListener('click', function (ev) {
    var test = ev.target.closest('#setup-test, #settings-test');
    if (!test) return;
    var isSetup = test.id === 'setup-test';
    var form = test.closest('form');
    var key = form.querySelector('[name="key"]').value.trim();
    var model = isSetup ? Store.getTutor().model : form.querySelector('[name="model"]').value;
    var msg = document.getElementById(isSetup ? 'setup-error' : 'settings-msg');
    if (key.length < 20) { msg.textContent = t('errPasteKey'); return; }
    busy(test, true, t('working'));
    msg.textContent = '';
    Gemini.testKey(key, model).then(function () {
      busy(test, false);
      msg.textContent = '';
      toast(t('keyOk'));
    }).catch(function (e) {
      busy(test, false);
      msg.textContent = (e && e.friendly) ? e.friendly : t('keyBad');
    });
  });

  window.addEventListener('hashchange', route);

  /* ---------- boot ---------- */

  if (!location.hash) location.replace(Store.isSetup() ? '#/week' : '#/setup');
  route();
})();
