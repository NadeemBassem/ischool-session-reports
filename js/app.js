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
    if (window.Cells) Cells.afterRender();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function toast(msg, isError) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (isError ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = 'toast'; }, 3400);
  }

  function copyText(text) {
    return Views.copyText(text);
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


  /* ---------- export, wipe, archive ---------- */

  function fileSlug(name) {
    var s = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'tutor';
  }

  function exportData() {
    var snap = Store.snapshot();
    var payload = {
      app: 'ischool-session-reports',
      schemaVersion: 4,
      exportedAt: new Date().toISOString(),
      tutorName: snap.tutor.name || '',
      students: snap.students,
      entries: snap.entries,
      reports: snap.reports,
      weekMeta: snap.weekMeta || {}
    };
    var json = JSON.stringify(payload, null, 2);
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'ischool-reports-' + fileSlug(payload.tutorName) + '-' + Store.todayISO() + '.json';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast(t('exportDone'));
  }

  function openWipe() {
    closeWipe();
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.id = 'wipe-modal';
    wrap.innerHTML =
      '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="wipe-title">' +
      '<div class="modal-head"><h2 id="wipe-title">' + t('wipeModalTitle') + '</h2>' +
      '<button class="icon-btn" type="button" data-action="wipe-cancel" aria-label="' + t('wipeCancel') + '">' + Views.icon('close') + '</button></div>' +
      '<div class="modal-body">' +
      '<p class="wipe-warn">' + t('wipeWarn1') + '</p>' +
      '<p class="wipe-warn">' + t('wipeWarn2') + '</p>' +
      '<div class="field"><label for="wipe-pw">' + t('wipePwLabel') + '</label>' +
      '<input class="input" id="wipe-pw" type="password" autocomplete="current-password"></div>' +
      '<div class="error-text" id="wipe-msg"></div>' +
      '</div>' +
      '<div class="modal-foot">' +
      '<button class="btn btn-ghost" type="button" data-action="wipe-cancel">' + t('wipeCancel') + '</button>' +
      '<button class="btn btn-danger" type="button" data-action="wipe-confirm">' + t('wipeConfirm') + '</button>' +
      '</div></div>';
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap) closeWipe(); });
    document.body.appendChild(wrap);
    document.body.classList.add('modal-lock');
    var input = document.getElementById('wipe-pw');
    if (input) input.focus();
  }

  function closeWipe() {
    var el = document.getElementById('wipe-modal');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.body.classList.remove('modal-lock');
  }

  function confirmWipe(btn) {
    var input = document.getElementById('wipe-pw');
    var msg = document.getElementById('wipe-msg');
    if (!input || !msg) return;
    busy(btn, true, t('working'));
    Store.verifyPassword(input.value).then(function (ok) {
      busy(btn, false);
      if (!ok) {
        msg.textContent = t('errPwWrong');
        input.value = '';
        input.focus();
        return;
      }
      closeWipe();
      Store.clearAll();
      toast(t('wipeDone'));
      if (location.hash !== '#/setup') location.hash = '#/setup';
      route();
    });
  }

  function readArchiveFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      if (Archive.load(String(reader.result || ''))) {
        route();
      } else {
        var errEl = document.getElementById('archive-error');
        if (errEl) errEl.textContent = Archive.lastError();
      }
    };
    reader.onerror = function () {
      var errEl = document.getElementById('archive-error');
      if (errEl) errEl.textContent = t('archiveBad');
    };
    reader.readAsText(file);
  }


  /* ---------- delete a student ---------- */

  function openDeleteStudent(entryId) {
    var entry = Store.getEntry(entryId);
    if (!entry) return;
    var studentId = entry.studentRef;
    if (!studentId) {
      var found = Store.findStudent(entry.studentName, entry.studentId);
      studentId = found ? found.id : '';
    }
    if (!studentId) return;
    closeModal();
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.id = 'delete-modal';
    wrap.innerHTML =
      '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="del-title">' +
      '<div class="modal-head"><h2 id="del-title">' + t('delTitle') + '</h2>' +
      '<button class="icon-btn" type="button" data-action="delete-cancel" aria-label="' + t('cancel') + '">' + Views.icon('close') + '</button></div>' +
      '<div class="modal-body">' +
      '<p class="wipe-warn">' + Views.esc(entry.studentName) + (entry.studentId ? ' · ' + Views.esc(entry.studentId) : '') + '</p>' +
      '<p class="wipe-warn">' + t('delWarn') + '</p>' +
      '<div class="field"><label for="del-pw">' + t('wipePwLabel') + '</label>' +
      '<input class="input" id="del-pw" type="password" autocomplete="current-password" data-student="' + studentId + '"></div>' +
      '<div class="error-text" id="del-msg"></div>' +
      '</div>' +
      '<div class="modal-foot">' +
      '<button class="btn btn-ghost" type="button" data-action="delete-cancel">' + t('cancel') + '</button>' +
      '<button class="btn btn-danger" type="button" data-action="delete-confirm">' + t('delConfirm') + '</button>' +
      '</div></div>';
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap) closeModal(); });
    document.body.appendChild(wrap);
    document.body.classList.add('modal-lock');
    var input = document.getElementById('del-pw');
    if (input) input.focus();
  }

  function closeModal() {
    var el = document.getElementById('delete-modal');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.body.classList.remove('modal-lock');
  }

  function confirmDeleteStudent(btn) {
    var input = document.getElementById('del-pw');
    var msg = document.getElementById('del-msg');
    if (!input || !msg) return;
    var studentId = input.getAttribute('data-student');
    busy(btn, true, t('working'));
    Store.verifyPassword(input.value).then(function (ok) {
      busy(btn, false);
      if (!ok) {
        msg.textContent = t('errPwWrong');
        input.value = '';
        input.focus();
        return;
      }
      closeModal();
      Store.deleteStudent(studentId);
      toast(t('delDone'));
      if ((location.hash || '').indexOf('#/student/') === 0) location.hash = '#/students';
      route();
    });
  }

  /* ---------- routes ---------- */

  function route() {
    clearGenStatus();
    var hash = (location.hash || '').replace(/^#\/?/, '');
    var parts = hash.split('/');
    var view = parts[0] || 'week';

    ReportView.setArchive(view === 'archive');
    if (view === 'archive') {
      if (Archive.has()) Store.setOverride(Archive.info());
      else Store.setOverride(null);
      if (parts[1] === 'student' && parts[2]) { render(Archive.studentPage(parts[2])); return; }
      if (parts[1] === 'report' && parts[2]) { render(Archive.reportPage(parts[2])); return; }
      render(Archive.page());
      return;
    }
    Store.setOverride(null);

    if (!Store.isSetup()) {
      if (view !== 'setup') { location.replace('#/setup'); return; }
      render(Views.setup('', setupDraft));
      setupDraft = null;
      return;
    }
    if (view === 'setup') { location.replace('#/week'); return; }

    if (view === 'week') {
      Store.ensureInheritance(weekISO);
      render(Views.week(weekISO));
    } else if (view === 'session' && parts[1]) {
      render(SessionView.session(parts[1]));
    } else if (view === 'students') {
      render(Views.students(studentQuery));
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
      notes: [
        (entry.description || '').trim(),
        (entry.notes || '').trim()
      ].filter(Boolean).join('\n\n'),
      recent: recentReports(entry.studentName.trim(), (entry.studentId || '').trim())
    };
  }

  /* ---------- حالة التوليد: عدّاد وقت، إلغاء، ورسالة خطأ واضحة مع إعادة محاولة ---------- */
  var genTick = null;

  function clearGenStatus() {
    if (genTick) { clearInterval(genTick); genTick = null; }
    genNote = '';
    var box = document.getElementById('gen-status');
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  function clearGenError() {
    var box = document.getElementById('gen-error');
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  var genStarted = 0;
  var genNote = '';

  function paintGen() {
    var el = document.querySelector('#gen-status .gen-text');
    if (!el) return;
    var secs = Math.round((Date.now() - genStarted) / 1000);
    var line = t('genElapsed').replace('{n}', secs);
    if (Date.now() - genStarted >= (Gemini.SLOW_AFTER_MS || 25000)) line += ' ' + t('genSlow');
    if (genNote) line += ' ' + genNote;
    el.textContent = line;
  }

  function showGenStatus(btn, note) {
    if (note !== undefined) genNote = note;
    var existing = document.getElementById('gen-status');
    if (existing) { paintGen(); return; }
    clearGenStatus();
    if (!btn || !btn.parentNode) return;
    var box = document.createElement('div');
    box.className = 'gen-status';
    box.id = 'gen-status';
    box.innerHTML = '<span class="spinner"></span><span class="gen-text"></span>' +
      '<button class="btn btn-sm btn-ghost" type="button" data-action="gen-cancel">' + Views.esc(t('genCancel')) + '</button>';
    btn.insertAdjacentElement('afterend', box);
    genStarted = Date.now();
    if (note) genNote = note;
    paintGen();
    genTick = setInterval(paintGen, 500);
  }

  function modelSwitcher() {
    var current = Store.getTutor().model;
    return '<div class="gen-model-row">' +
      '<span class="gen-model-label">' + Views.esc(t('genSwitchModel')) + '</span>' +
      '<select class="input gen-model-select" data-gen-model>' +
      Gemini.MODELS.map(function (m) {
        return '<option value="' + m.id + '"' + (m.id === current ? ' selected' : '') + '>' + Views.esc(m.label) + '</option>';
      }).join('') +
      '</select></div>';
  }

  function showGenError(btn, err, attrs) {
    clearGenStatus();
    if (!btn || !btn.parentNode) return;
    var box = document.createElement('div');
    box.className = 'gen-error';
    box.id = 'gen-error';
    var msg = (err && err.friendly) || t('toastErr');
    var detail = (err && (err.detail || err.message)) || '';
    box.innerHTML =
      '<div class="gen-error-head">' + Views.esc(t('genErrorTitle')) + '</div>' +
      '<p class="gen-error-msg">' + Views.esc(msg) + '</p>' +
      (detail ? '<details class="gen-error-detail"><summary>' + Views.esc(t('genDetail')) + '</summary><code>' + Views.esc(detail) + '</code></details>' : '') +
      (err && err.transient ? modelSwitcher() : '<p class="gen-error-hint">' + Views.esc(t('genHint')) + '</p>') +
      '<button class="btn btn-sm btn-primary" type="button" data-action="gen-retry" ' + (attrs || '') + '>' + Views.esc(t('genRetry')) + '</button>';
    btn.insertAdjacentElement('afterend', box);
  }

  async function generateForEntry(entryId, btn) {
    var entry = Store.getEntry(entryId);
    if (!entry) return;
    if (Store.entryStatus(entry) !== 'attended') { toast(t('toastSessionOff'), true); return; }
    if (entry.studentName.trim().length < 2) { toast(t('toastWriteName'), true); return; }
    if ((entry.notes || '').trim().length < 10 && (entry.description || '').trim().length < 10) { toast(t('toastWriteNotes'), true); return; }
    var tutor = Store.getTutor();
    if (!tutor.apiKey) { toast(t('toastAddKey'), true); location.hash = '#/settings'; return; }

    clearGenError();
    busy(btn, true, t('working'));
    showGenStatus(btn);
    try {
      var data = await Gemini.generate(entryContext(entry), {
        onNote: function (kind) {
          if (kind === 'thinking-fallback') showGenStatus(btn, t('genThinkingFallback'));
        },
        onRetry: function (info) {
          showGenStatus(btn, t('genRetrying', { n: info.attempt, of: info.of }));
        }
      });
      var student = Store.findOrCreateStudent(entry.studentName, entry.studentId);
      var existing = entry.reportId ? Store.getReport(entry.reportId) : null;
      var report = existing || { id: null, entryId: entry.id, date: entry.date };
      report.studentRef = student.id;
      report.studentName = student.name;
      report.studentCode = (entry.studentId || student.studentId || '').trim();
      report.entryId = entry.id;
      report.date = entry.date;
      report.cover = !!entry.cover;
      report.lessonCode = (entry.lessonCode || '').trim();
      report.lessonTitle = (entry.lessonTitle || '').trim();
      report.notes = entry.notes;
      report.tutorName = tutor.name;
      report.model = tutor.model;
      report.generatedAt = Date.now();
      report.data = data;
      report.data.dateLabel = Store.formatLong(Store.fromISO(report.date));
      Store.saveReport(report);
      Store.updateEntry(entry.id, { reportId: report.id });
      toast(t('toastGenerated'));
      location.hash = '#/report/' + report.id;
    } catch (e) {
      showGenError(btn, e, 'data-entry="' + entry.id + '"');
    } finally {
      busy(btn, false);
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

    clearGenError();
    busy(btn, true, t('working'));
    showGenStatus(btn);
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
      }, {
        onNote: function (kind) {
          if (kind === 'thinking-fallback') showGenStatus(btn, t('genThinkingFallback'));
        },
        onRetry: function (info) {
          showGenStatus(btn, t('genRetrying', { n: info.attempt, of: info.of }));
        }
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
      showGenError(btn, e, 'data-report="' + report.id + '"');
    } finally {
      busy(btn, false);
    }
  }

  /* ---------- استيراد لستة السيشن من صورة ---------- */

  var studentQuery = '';

  function readImageForVision(file) {
    return new Promise(function (resolve, reject) {
      if (!window.Photo || !Photo.isImage(file)) { reject(new Error('notimage')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1600;
        var scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        var w = Math.max(1, Math.round((img.width || 1) * scale));
        var h = Math.max(1, Math.round((img.height || 1) * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
        var out = canvas.toDataURL('image/jpeg', 0.85);
        resolve({ mimeType: 'image/jpeg', base64: out.split(',')[1] });
      };
      img.onerror = function () {
        try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
        reject(new Error('badimage'));
      };
      img.src = url;
    });
  }

  async function importFromFiles(files, dateISO) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length || !dateISO) return;
    var tutor = Store.getTutor();
    if (!tutor.apiKey) { toast(t('toastAddKey'), true); location.hash = '#/settings'; return; }
    var dayEl = document.querySelector('[data-drop="' + dateISO + '"]');
    var btn = dayEl ? dayEl.querySelector('[data-action="import-open"]') : null;
    var label = Store.formatLong(Store.fromISO(dateISO));

    clearGenError();
    busy(btn, true, t('importReading'));
    showGenStatus(btn);
    try {
      var images = [];
      for (var i = 0; i < list.length; i++) images.push(await readImageForVision(list[i]));
      var rows = await Gemini.extractRoster({
        apiKey: tutor.apiKey,
        model: tutor.model,
        images: images,
        dateLabel: label
      }, {
        onNote: function (kind) {
          if (kind === 'thinking-fallback') showGenStatus(btn, t('genThinkingFallback'));
        }
      });
      clearGenStatus();
      if (!rows || !rows.length) { toast(t('importEmpty'), true); return; }
      ImportView.open(rows, dateISO, { dateLabel: label });
    } catch (e) {
      if (e && e.message === 'notimage') { toast(t('photoBad'), true); return; }
      showGenError(btn, e, 'data-import="' + dateISO + '"');
    } finally {
      busy(btn, false);
    }
  }

  function saveImport(dateISO) {
    var rows = ImportView.collect();
    var valid = rows.filter(function (r) { return r.valid; });
    if (!valid.length) { toast(t('importNone'), true); return; }
    var added = 0;
    var full = 0;
    valid.forEach(function (r) {
      var entry = Store.addEntry(dateISO, r.studentName, r.studentId, {
        lessonCode: r.lessonCode,
        lessonTitle: r.lessonTitle,
        language: r.language,
        scheduledTime: r.scheduledTime
      });
      if (entry) added += 1;
      else full += 1;
    });
    ImportView.close();
    toast(full ? t('importSavedSome', { n: added, max: Store.MAX_PER_DAY }) : t('importSaved', { n: added }));
    route();
  }

  function captureSetupDraft() {
    var form = document.getElementById('setup-form');
    if (!form) return;
    setupDraft = {
      name: form.querySelector('[name="name"]').value,
      key: form.querySelector('[name="key"]').value,
      pw: form.querySelector('[name="pw"]') ? form.querySelector('[name="pw"]').value : '',
      pw2: form.querySelector('[name="pw2"]') ? form.querySelector('[name="pw2"]').value : ''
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

    if (action === 'import-open') {
      var importDay = el.closest('[data-drop]');
      var importInput = importDay ? importDay.querySelector('.import-input') : null;
      if (importInput) { importInput.value = ''; importInput.click(); }
      return;
    }

    if (action === 'import-cancel') {
      ImportView.close();
      return;
    }

    if (action === 'imp-remove') {
      ImportView.removeRow(el);
      return;
    }

    if (action === 'import-save') {
      saveImport(el.dataset.date);
      return;
    }

    if (action === 'detach-week') {
      var weekKey = el.dataset.week;
      if (!window.confirm(t('inheritConfirm'))) return;
      Store.detachWeek(weekKey);
      toast(t('inheritDone'));
      route();
      return;
    }

    if (action === 'add-entry') {
      Views.openAdd(el.dataset.date);
      route();
      var addInput = document.querySelector('.add-form input[name="name"]');
      if (addInput) addInput.focus();
      return;
    }

    if (action === 'add-cover') {
      Views.openAdd('cover', true);
      route();
      var coverInput = document.querySelector('.cover-card .add-form input[name="name"]');
      if (coverInput) coverInput.focus();
      return;
    }

    if (action === 'add-cancel') {
      Views.openAdd(null);
      route();
      return;
    }

    if (action === 'mark-absent' || action === 'mark-frozen' || action === 'mark-attended') {
      var markEntry = Store.getEntry(el.dataset.entry);
      if (!markEntry) return;
      var current = Store.entryStatus(markEntry);
      var wanted = action === 'mark-absent' ? 'absent' : (action === 'mark-frozen' ? 'frozen' : 'attended');
      Store.setEntryStatus(markEntry.id, current === wanted ? 'attended' : wanted);
      route();
      return;
    }

    if (action === 'photo-remove') {
      Store.setStudentPhoto(el.dataset.student, null);
      toast(t('photoRemoved'));
      route();
      return;
    }

    if (action === 'delete-student') {
      openDeleteStudent(el.dataset.entry);
      return;
    }

    if (action === 'delete-cancel') {
      closeModal();
      return;
    }

    if (action === 'delete-confirm') {
      confirmDeleteStudent(el);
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

    if (action === 'gen-cancel') {
      Gemini.abort();
      clearGenStatus();
      toast(t('genCancelled'));
      return;
    }

    if (action === 'gen-retry' && el.dataset.import) {
      var retryDay = document.querySelector('[data-drop="' + el.dataset.import + '"]');
      var retryInput = retryDay ? retryDay.querySelector('.import-input') : null;
      clearGenError();
      if (retryInput) { retryInput.value = ''; retryInput.click(); }
      return;
    }

    if (action === 'gen-retry') {
      var target = el.dataset.entry
        ? document.querySelector('[data-action="generate"]')
        : document.querySelector('[data-action="regenerate"]');
      clearGenError();
      if (el.dataset.entry) generateForEntry(el.dataset.entry, target);
      else if (el.dataset.report) regenerate(el.dataset.report, target);
      return;
    }

    if (action === 'generate') {
      var cardEl = el.closest('[data-entry]');
      if (!cardEl) return;
      generateForEntry(cardEl.dataset.entry, el);
      return;
    }

    if (action === 'export') {
      exportData();
      return;
    }

    if (action === 'wipe-open') {
      openWipe();
      return;
    }

    if (action === 'wipe-cancel') {
      closeWipe();
      return;
    }

    if (action === 'wipe-confirm') {
      confirmWipe(el);
      return;
    }

    if (action === 'archive-close') {
      Archive.close();
      Store.setOverride(null);
      route();
      return;
    }

    if (action === 'copy') {
      var src = document.getElementById(el.dataset.copyEl);
      if (!src) return;
      copyText(src.textContent).then(function () { toast(t('copied')); });
      return;
    }

    if (action === 'report-mode') {
      Cells.setMode(el.dataset.mode);
      route();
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
      Views.openAdd(null);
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

  /* سحب صورة على كارت اليوم */
  document.addEventListener('dragover', function (ev) {
    var dayEl = ev.target.closest ? ev.target.closest('[data-drop]') : null;
    if (!dayEl) return;
    ev.preventDefault();
    dayEl.classList.add('is-drop');
  });

  document.addEventListener('dragleave', function (ev) {
    var dayEl = ev.target.closest ? ev.target.closest('[data-drop]') : null;
    if (dayEl) dayEl.classList.remove('is-drop');
  });

  document.addEventListener('drop', function (ev) {
    var dayEl = ev.target.closest ? ev.target.closest('[data-drop]') : null;
    if (!dayEl) return;
    ev.preventDefault();
    dayEl.classList.remove('is-drop');
    var dt = ev.dataTransfer;
    if (!dt || !dt.files || !dt.files.length) return;
    importFromFiles(dt.files, dayEl.getAttribute('data-drop'));
  });

  document.addEventListener('change', function (ev) {
    var sel = ev.target;
    if (!sel || !sel.hasAttribute || !sel.hasAttribute('data-gen-model')) return;
    Store.setTutor({ model: sel.value });
    toast(t('modelSaved'));
    var card = sel.closest('.gen-error');
    var retry = card ? card.querySelector('[data-action="gen-retry"]') : null;
    if (retry) retry.click();
  });

  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'student-search') {
      studentQuery = ev.target.value;
      var results = document.getElementById('students-results');
      var countEl = document.getElementById('search-count');
      var list = Store.searchStudents(studentQuery);
      if (results) {
        results.innerHTML = list.length
          ? Views.studentsGrid('#/student/', list)
          : '<div class="card empty">' + Views.esc(t('searchNone')) + '</div>';
      }
      if (countEl) countEl.textContent = t('searchCount', { n: list.length });
      return;
    }

    var errForm = ev.target.closest && ev.target.closest('form');
    if (errForm) {
      var errBox = errForm.querySelector('.error-text');
      if (errBox && errBox.textContent) errBox.textContent = '';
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

    if (form.classList && form.classList.contains('add-form')) {
      ev.preventDefault();
      var addName = form.querySelector('[name="name"]').value.trim();
      var addId = form.querySelector('[name="sid"]').value.trim();
      if (addName.length < 2) { toast(t('errName'), true); return; }
      var isCover = form.hasAttribute('data-add-cover');
      var created = isCover ? Store.addCoverEntry(addName, addId) : Store.addEntry(form.getAttribute('data-add-date'), addName, addId);
      if (!created) { toast(t('toastDayFull', { max: Store.MAX_PER_DAY }), true); return; }
      Views.openAdd(null);
      if (isCover) weekISO = Store.toISO(Store.weekStart(Store.fromISO(created.date)));
      route();
      return;
    }
    if (form.id === 'setup-form') {
      ev.preventDefault();
      var name = form.querySelector('[name="name"]').value.trim();
      var key = form.querySelector('[name="key"]').value.trim();
      var pw = form.querySelector('[name="pw"]').value;
      var pw2 = form.querySelector('[name="pw2"]').value;
      var errEl = document.getElementById('setup-error');
      var goBtn = form.querySelector('button[type="submit"]');
      if (name.length < 2) { errEl.textContent = t('errName'); return; }
      if (!pw || pw.length < 6) { errEl.textContent = t('errPwShort'); return; }
      if (pw !== pw2) { errEl.textContent = t('errPwMismatch'); return; }
      if (key.length < 20) { errEl.textContent = t('errKey'); return; }
      errEl.textContent = '';
      busy(goBtn, true, t('working'));
      Auth.create(pw).then(function (rec) {
        Store.setPassword(rec);
        Store.setTutor({ name: name, apiKey: key });
        busy(goBtn, false);
        location.hash = '#/week';
        route();
      }).catch(function () {
        busy(goBtn, false);
        errEl.textContent = t('errGeneric');
      });
      return;
    }

    if (form.id === 'password-form') {
      ev.preventDefault();
      var cur = form.querySelector('[name="current"]').value;
      var nxt = form.querySelector('[name="next"]').value;
      var nxt2 = form.querySelector('[name="next2"]').value;
      var pwMsg = document.getElementById('pw-msg');
      if (!nxt || nxt.length < 6) { pwMsg.textContent = t('errPwShort'); return; }
      if (nxt !== nxt2) { pwMsg.textContent = t('errPwMismatch'); return; }
      Store.verifyPassword(cur).then(function (ok) {
        if (!ok) { pwMsg.textContent = t('errPwWrong'); return null; }
        return Auth.create(nxt).then(function (rec) {
          Store.setPassword(rec);
          pwMsg.textContent = '';
          form.reset();
          toast(t('pwSaved'));
        });
      });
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

  document.addEventListener('change', function (ev) {
    var input = ev.target;
    if (input && input.classList && input.classList.contains('import-input')) {
      var importDate = input.getAttribute('data-date');
      var files = input.files;
      importFromFiles(files, importDate);
      input.value = '';
      return;
    }

    if (input && input.classList && input.classList.contains('photo-input')) {
      var studentId = input.getAttribute('data-student');
      var picked = input.files && input.files[0];
      if (!studentId || !picked) return;
      if (!Photo.isImage(picked)) { toast(t('photoBad'), true); input.value = ''; return; }
      Photo.process(picked).then(function (photo) {
        Store.setStudentPhoto(studentId, photo);
        toast(t('photoNote', { kb: Math.max(1, Math.round(photo.bytes / 1024)) }));
        route();
      }).catch(function (e) {
        toast(e && e.message === 'type' ? t('photoBad') : t('photoErr'), true);
      });
      return;
    }
    if (ev.target && ev.target.id === 'archive-file') {
      var file = ev.target.files && ev.target.files[0];
      if (file) readArchiveFile(file);
    }
  });

  document.addEventListener('dragover', function (ev) {
    if (ev.target.closest && ev.target.closest('#archive-drop')) ev.preventDefault();
  });

  document.addEventListener('drop', function (ev) {
    var zone = ev.target.closest && ev.target.closest('#archive-drop');
    if (!zone) return;
    ev.preventDefault();
    var file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (file) readArchiveFile(file);
  });

  window.addEventListener('hashchange', route);

  /* ---------- boot ---------- */

  if (!location.hash) location.replace(Store.isSetup() ? '#/week' : '#/setup');
  route();
})();
