/* views.js — الشاشات الأساسية: الإعداد، الأسبوع، الطلاب، الإعدادات (عربي/إنجليزي) */
(function () {
  'use strict';

  var t = I18N.t;
  var MAX = 5;

  var REFLECTION = [
    { key: 'taskReview', label: 'Task review' },
    { key: 'theoreticalPart', label: 'Theoretical part' },
    { key: 'studentProjectImplementation', label: 'Student project implementation' },
    { key: 'qaPart', label: 'Q&A part' },
    { key: 'recapPart', label: 'Recap part' },
    { key: 'explainProjectPart', label: 'Explain the project part' },
    { key: 'studentPresentation', label: 'Student presentation performing' }
  ];

  var STUDENT_ROWS = [
    { key: 'taskFinishing', label: 'Task finishing' },
    { key: 'previousContent', label: "Understanding the previous session's content" },
    { key: 'theoreticalPart', label: 'Understanding the theoretical part' },
    { key: 'sessionProject', label: "Finishing Session's Project" },
    { key: 'presentation', label: 'Performance of the presentation part' },
    { key: 'qa', label: 'Answering the Q&A Part' }
  ];

  var ISSUE_ROWS = [
    { key: 'system', label: 'System issues (dashboard, zoom, etc.)' },
    { key: 'technical', label: 'Technical issue (laptop, software, update, etc.)' },
    { key: 'curriculum', label: 'Curriculum issue' },
    { key: 'sessionTime', label: 'Increasing session time' },
    { key: 'setup', label: 'Setup issue (Mic, Camera, Environment, etc.)' },
    { key: 'studentSide', label: 'Student side issue' },
    { key: 'joiningTime', label: 'Joining time issue' }
  ];

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var ICONS = {
    close: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" focusable="false"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" focusable="false"><rect x="4.2" y="8.6" width="11.6" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 8.6V6.6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    check: '<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true" focusable="false"><path d="M4.5 10.6l3.6 3.6 7.4-8.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function icon(name) { return ICONS[name] || ''; }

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

  function comfortLabel(key) {
    if (!key) return '';
    return t('mood' + key.charAt(0).toUpperCase() + key.slice(1));
  }

  function topbar(active) {
    var tabs = [
      { href: '#/week', label: t('navWeek'), key: 'week' },
      { href: '#/students', label: t('navStudents'), key: 'students' },
      { href: '#/archive', label: t('navArchive'), key: 'archive' },
      { href: '#/settings', label: t('navSettings'), key: 'settings' }
    ];
    return '' +
      '<header class="topbar"><div class="topbar-inner">' +
      '<div class="brand"><div class="brand-mark">iS</div><div class="brand-text">' +
      '<span class="brand-title">' + t('appTitle') + '</span><span class="brand-sub">' + t('appSub') + '</span></div></div>' +
      '<nav class="nav">' +
      tabs.map(function (tab) {
        return '<a href="' + tab.href + '" class="' + (active === tab.key ? 'active' : '') + '">' + tab.label + '</a>';
      }).join('') +
      I18N.toggle() + I18N.themeToggle() +
      '<span class="who">' + esc(Store.getTutor().name || '') + '</span>' +
      '</nav></div></header>';
  }

  /* ---------- setup ---------- */

  function setup(err, draft) {
    var tutor = Store.getTutor();
    var name = draft && draft.name !== undefined ? draft.name : tutor.name;
    var key = draft && draft.key !== undefined ? draft.key : tutor.apiKey;
    var pw = draft && draft.pw !== undefined ? draft.pw : '';
    var pw2 = draft && draft.pw2 !== undefined ? draft.pw2 : '';
    var link = '<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">' + t('setupKeyLink') + '</a>';
    var hint = t('setupKeyHint').split('{link}').join(link);

    return '' +
      '<div class="setup-wrap"><div class="card setup-card">' +
      '<div class="setup-lang">' + I18N.toggle() + I18N.themeToggle() + '</div>' +
      '<div class="setup-logo"><div class="brand-mark">iS</div><div>' +
      '<h1>' + t('setupTitle') + '</h1><div class="small muted">' + t('setupSub') + '</div></div></div>' +
      '<p class="lede">' + t('setupLede') + '</p>' +
      '<form id="setup-form" class="stack" novalidate>' +
      '<div class="field"><label for="setup-name">' + t('setupNameLabel') + '</label>' +
      '<input class="input" id="setup-name" name="name" autocomplete="name" placeholder="' + t('setupNamePlaceholder') + '" value="' + esc(name) + '"></div>' +
      '<div class="field"><label for="setup-pw">' + t('setupPwLabel') + '</label>' +
      '<input class="input" id="setup-pw" name="pw" type="password" autocomplete="new-password" value="' + esc(pw) + '">' +
      '<span class="hint">' + t('setupPwHint') + '</span></div>' +
      '<div class="field"><label for="setup-pw2">' + t('setupPwConfirm') + '</label>' +
      '<input class="input" id="setup-pw2" name="pw2" type="password" autocomplete="new-password" value="' + esc(pw2) + '"></div>' +
      '<div class="field"><label for="setup-key">' + t('setupKeyLabel') + '</label>' +
      '<input class="input" id="setup-key" name="key" type="password" dir="ltr" autocomplete="off" spellcheck="false" placeholder="AIza..." value="' + esc(key) + '">' +
      '<span class="hint">' + hint + '</span></div>' +
      '<div class="setup-note"><span class="note-icon">' + icon('lock') + '</span><span>' + t('setupNote') + '</span></div>' +
      '<div class="error-text" id="setup-error">' + esc(err || '') + '</div>' +
      '<div class="setup-foot"><button class="btn btn-primary" type="submit">' + t('setupStart') + '</button>' +
      '<button class="btn" type="button" id="setup-test">' + t('setupTest') + '</button></div>' +
      '</form></div></div>';
  }

  /* ---------- week ---------- */

  var addDay = null;
  var addCover = false;

  function openAdd(iso, cover) {
    addDay = iso || null;
    addCover = !!cover;
  }

  function statusLabel(st) {
    return st === 'absent' ? t('stAbsent') : (st === 'frozen' ? t('stFrozen') : t('stAttended'));
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    var out = (parts[0] ? parts[0].charAt(0) : '') + (parts[1] ? parts[1].charAt(0) : '');
    return out ? out.toUpperCase() : '?';
  }

  function avatar(student, size) {
    var photo = student && student.photo && student.photo.dataUrl;
    var cls = 'avatar' + (size ? ' avatar-' + size : '');
    if (photo) return '<span class="' + cls + '"><img src="' + esc(photo) + '" alt=""></span>';
    return '<span class="' + cls + ' avatar-empty">' + esc(initials(student && student.name)) + '</span>';
  }

  function photoBlock(student) {
    if (!student || !student.id) return '';
    var photo = student.photo;
    var kb = photo ? Math.max(1, Math.round((photo.bytes || 0) / 1024)) : 0;
    var big = !!(photo && (photo.bytes || 0) > 60 * 1024);
    return '<div class="photo-block">' +
      avatar(student, 'lg') +
      '<div class="photo-side">' +
      '<div class="photo-actions">' +
      '<label class="btn btn-sm photo-pick">' + (photo ? t('photoChange') : t('photoAdd')) +
      '<input type="file" class="photo-input" accept="image/*" data-student="' + student.id + '" hidden></label>' +
      (photo ? '<button class="btn btn-sm btn-ghost" type="button" data-action="photo-remove" data-student="' + student.id + '">' + t('photoRemove') + '</button>' : '') +
      '</div>' +
      (photo ? '<span class="photo-note' + (big ? ' is-big' : '') + '">' + esc(big ? t('photoBig', { kb: kb }) : t('photoNote', { kb: kb })) + '</span>' : '') +
      '</div></div>';
  }

  function studentCard(entry) {
    var st = Store.entryStatus(entry);
    var report = entry.reportId ? Store.getReport(entry.reportId) : null;
    var chip = st !== 'attended'
      ? '<span class="status-pill st-' + st + '">' + statusLabel(st) + '</span>'
      : (report
          ? '<span class="status-pill status-generated">' + t('statusGenerated') + '</span>'
          : '<span class="status-pill status-draft">' + t('statusDraft') + '</span>');

    var student = (entry.studentRef && Store.getStudent(entry.studentRef)) ||
      { id: entry.studentRef || '', name: entry.studentName, studentId: entry.studentId };

    return '<article class="stu-card' + (st !== 'attended' ? ' is-' + st : '') + '" data-entry="' + entry.id + '">' +
      '<a class="stu-main" href="#/session/' + entry.id + '">' +
      avatar(student, 'sm') +
      '<span class="stu-text">' +
      '<span class="stu-name">' + esc(entry.studentName || t('studentName')) + '</span>' +
      '<span class="stu-id">' + (entry.studentId ? esc(entry.studentId) : '—') + '</span>' +
      '</span>' +
      '</a>' +
      '<div class="stu-foot">' + (entry.cover ? '<span class="status-pill badge-cover">' + t('coverBadge') + '</span>' : '') + chip +
      '<button class="icon-btn stu-del" type="button" data-action="delete-student" data-entry="' + entry.id + '" title="' + t('deleteStudent') + '" aria-label="' + t('deleteStudent') + '">' + icon('close') + '</button>' +
      '</div></article>';
  }

  function addForm(iso, cover) {
    return '<form class="add-form" data-add-date="' + iso + '"' + (cover ? ' data-add-cover="1"' : '') + ' novalidate>' +
      '<input class="input" name="name" placeholder="' + t('studentName') + '" aria-label="' + t('studentName') + '" autocomplete="off">' +
      '<input class="input" name="sid" placeholder="' + t('studentIdLabel') + '" aria-label="' + t('studentIdLabel') + '" autocomplete="off" dir="ltr">' +
      '<div class="add-actions">' +
      '<button class="btn btn-primary btn-sm" type="submit">' + t('addConfirm') + '</button>' +
      '<button class="btn btn-sm btn-ghost" type="button" data-action="add-cancel">' + t('cancel') + '</button>' +
      '</div></form>';
  }

  function importControls(iso) {
    return '<button class="btn btn-sm btn-ghost import-btn" type="button" data-action="import-open" data-date="' + iso + '">' + t('importBtn') + '</button>' +
      '<input type="file" class="import-input" accept="image/*" multiple hidden data-date="' + iso + '">';
  }

  function day(dayDate) {
    var iso = Store.toISO(dayDate);
    var list = Store.entriesOn(iso);
    var isWork = Store.isWorkDay(dayDate);
    var canAdd = list.length < MAX;
    var adding = addDay === iso && canAdd;

    return '' +
      '<section class="day card' + (isWork ? '' : ' is-off') + '" data-day="' + iso + '" data-drop="' + iso + '">' +
      '<div class="day-head">' +
      '<span class="day-name">' + Store.dayName(dayDate) + '</span>' +
      '<span class="day-date">' + Store.formatDay(dayDate) + '</span>' +
      '<span class="day-badge ' + (isWork ? 'badge-work' : 'badge-off') + '">' + (isWork ? t('dayWork') : t('dayOff')) + '</span>' +
      '<span class="day-count">' + t('dayCount', { n: '<b>' + list.length + '</b>', max: MAX }) + '</span>' +
      '</div>' +
      (list.length
        ? '<div class="stu-list">' + list.map(studentCard).join('') + '</div>'
        : '') +
      (adding
        ? addForm(iso, false)
        : (canAdd
            ? (list.length
                ? '<div class="day-foot"><button class="btn btn-sm" type="button" data-action="add-entry" data-date="' + iso + '">' + t('addStudent') + '</button>' + importControls(iso) + '</div>'
                : '<div class="day-empty-row"><p class="day-empty">' + t('dayEmpty') + '</p>' +
                  '<button class="btn btn-sm" type="button" data-action="add-entry" data-date="' + iso + '">' + t('addStudent') + '</button>' + importControls(iso) + '</div>')
            : '<div class="day-foot"><span class="limit-note">' + t('limitNote', { max: MAX }) + '</span>' + importControls(iso) + '</div>')) +
      '</section>';
  }

  function coverCard(weekStartISO) {
    var list = Store.coverEntriesForWeek(weekStartISO);
    var adding = addDay === 'cover' && addCover;

    return '<section class="day card cover-card" data-cover="1">' +
      '<div class="day-head">' +
      '<span class="day-name">' + t('coverTitle') + '</span>' +
      '<span class="day-badge badge-cover">' + t('coverBadge') + '</span>' +
      '<span class="day-count">' + t('coverCount', { n: '<b>' + list.length + '</b>' }) + '</span>' +
      '</div>' +
      '<p class="cover-sub">' + t('coverSub') + '</p>' +
      (list.length ? '<div class="stu-list">' + list.map(studentCard).join('') + '</div>' : '') +
      (adding
        ? addForm('cover', true)
        : '<div class="day-foot"><button class="btn btn-sm" type="button" data-action="add-cover">' + t('addStudent') + '</button></div>') +
      '</section>';
  }

  function inheritBar(weekStartISO) {
    var meta = Store.weekMeta(weekStartISO);
    if (!meta) return '';
    if (meta.detached) {
      return '<div class="inherit-bar is-detached">' +
        '<span class="inherit-text">' + t('inheritDetached') + '</span>' +
        '</div>';
    }
    if (!meta.inheritedFrom) return '';
    return '<div class="inherit-bar">' +
      '<span class="inherit-badge">' + t('inheritBadge') + '</span>' +
      '<span class="inherit-text">' + esc(t('inheritNote', { date: Store.formatDay(Store.fromISO(meta.inheritedFrom)) })) + '</span>' +
      '<button class="btn btn-sm btn-ghost" type="button" data-action="detach-week" data-week="' + weekStartISO + '">' + t('inheritDetach') + '</button>' +
      '</div>';
  }

  function week(weekStartISO) {
    var start = Store.fromISO(weekStartISO);
    var days = [];
    for (var i = 0; i < 7; i++) days.push(Store.addDays(start, i));
    var end = days[6];
    var thisWeek = Store.toISO(Store.weekStart(new Date())) === weekStartISO;

    return topbar('week') +
      '<main class="container">' +
      '<div class="page-head">' +
      '<div><h1>' + t('weekTitle') + '</h1><div class="sub">' + t('weekSub') + '</div></div>' +
      '<div class="spacer"></div>' +
      '<div class="week-bar">' +
      '<button class="btn btn-sm" type="button" data-action="week-prev">' + t('weekPrev') + '</button>' +
      '<div><div class="week-range">' + Store.formatRange(start, end) + '</div>' +
      '<div class="week-sub">' + (thisWeek ? t('weekCurrent') : t('weekOther')) + '</div></div>' +
      '<button class="btn btn-sm" type="button" data-action="week-next">' + t('weekNext') + '</button>' +
      (thisWeek ? '' : '<button class="btn btn-sm btn-ghost" type="button" data-action="week-today">' + t('weekThis') + '</button>') +
      '</div></div>' +
      inheritBar(weekStartISO) +
      '<div class="week-days">' + days.map(day).join('') + '</div>' +
      coverCard(weekStartISO) +
      '</main>';
  }

  /* ---------- students ---------- */

  function studentsGrid(base, listIn) {
    base = base || '#/student/';
    var list = listIn || Store.listStudents();
    if (!list.length) return '<div class="card empty">' + t('noStudents') + '</div>';
    return '<div class="students-grid">' + list.map(function (s) {
      var reports = Store.reportsForStudent(s.id);
      var last = reports[0];
      return '<article class="card student-card">' +
        '<div class="name">' + esc(s.name) + '</div>' +
        '<div class="meta">' + (s.studentId ? esc(s.studentId) + ' · ' : '') +
        t('sessionCount', { n: reports.length }) +
        (last ? ' · ' + t('lastSession', { date: Store.formatDay(Store.fromISO(last.date)) }) : '') + '</div>' +
        '<a class="btn btn-sm" href="' + base + s.id + '">' + t('openProfile') + '</a>' +
        '</article>';
    }).join('') + '</div>';
  }

  function students(query) {
    var q = String(query || '');
    var list = Store.searchStudents(q);
    var grid = !list.length
      ? '<div class="card empty">' + esc(q ? t('searchNone') : t('noStudents')) + '</div>'
      : studentsGrid('#/student/', list);
    return topbar('students') +
      '<main class="container">' +
      '<div class="page-head"><div><h1>' + t('studentsTitle') + '</h1><div class="sub">' + t('studentsSub') + '</div></div></div>' +
      '<div class="search-bar">' +
      '<input class="input search-input" id="student-search" type="search" dir="auto" autocomplete="off" placeholder="' + t('searchPlaceholder') + '" value="' + esc(q) + '" aria-label="' + t('searchPlaceholder') + '">' +
      '<span class="search-count" id="search-count">' + esc(t('searchCount', { n: list.length })) + '</span>' +
      '</div>' +
      '<div id="students-results">' + grid + '</div></main>';
  }

  /* ---------- settings ---------- */

  function settings() {
    var tutor = Store.getTutor();
    var link = '<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">' + t('setupKeyLink') + '</a>';

    return topbar('settings') +
      '<main class="container">' +
      '<div class="page-head"><div><h1>' + t('settingsTitle') + '</h1><div class="sub">' + t('settingsSub') + '</div></div></div>' +
      '<div class="card card-pad" style="max-width:640px">' +
      '<form id="settings-form" class="stack" novalidate>' +
      '<div class="field"><label for="set-name">' + t('settingsNameLabel') + '</label>' +
      '<input class="input" id="set-name" name="name" value="' + esc(tutor.name) + '"></div>' +
      '<div class="field"><label for="set-key">' + t('settingsKeyLabel') + '</label>' +
      '<input class="input" id="set-key" name="key" type="password" dir="ltr" autocomplete="off" spellcheck="false" value="' + esc(tutor.apiKey) + '">' +
      '<span class="hint">' + t('settingsKeyHint').split('{link}').join(link) + '</span></div>' +
      '<div class="field"><label for="set-model">' + t('modelLabel') + '</label>' +
      '<select class="select" id="set-model" name="model">' +
      Gemini.MODELS.map(function (m) {
        return '<option value="' + m.id + '"' + (tutor.model === m.id ? ' selected' : '') + '>' + m.label + ' — ' + (I18N.getLang() === 'en' ? (m.noteEn || m.note) : m.note) + '</option>';
      }).join('') +
      '</select><span class="hint">' + t('modelHint') + '</span></div>' +
      '<div class="error-text" id="settings-msg"></div>' +
      '<div class="row">' +
      '<button class="btn btn-primary" type="submit">' + t('save') + '</button>' +
      '<button class="btn" type="button" id="settings-test">' + t('setupTest') + '</button>' +
      '</div></form></div>' +

      '<div class="card card-pad settings-card">' +
      '<h2 class="card-title">' + t('pwTitle') + '</h2>' +
      '<form id="password-form" class="stack" novalidate>' +
      '<div class="field"><label for="pw-current">' + t('pwCurrent') + '</label>' +
      '<input class="input" id="pw-current" name="current" type="password" autocomplete="current-password"></div>' +
      '<div class="field"><label for="pw-new">' + t('pwNew') + '</label>' +
      '<input class="input" id="pw-new" name="next" type="password" autocomplete="new-password">' +
      '<span class="hint">' + t('setupPwHint') + '</span></div>' +
      '<div class="field"><label for="pw-new2">' + t('setupPwConfirm') + '</label>' +
      '<input class="input" id="pw-new2" name="next2" type="password" autocomplete="new-password"></div>' +
      '<div class="error-text" id="pw-msg"></div>' +
      '<div class="row"><button class="btn btn-primary" type="submit">' + t('pwSave') + '</button></div>' +
      '</form></div>' +

      '<div class="card card-pad settings-card">' +
      '<h2 class="card-title">' + t('dataTitle') + '</h2>' +
      '<p class="small muted">' + t('dataSub') + '</p>' +
      '<div class="row" style="margin-top:14px">' +
      '<button class="btn btn-primary" type="button" data-action="export">' + t('exportBtn') + '</button>' +
      '<a class="btn btn-ghost" href="#/archive">' + t('archiveBrowseBtn') + '</a>' +
      '</div>' +
      '<div class="danger-zone">' +
      '<div><strong>' + t('wipeTitle') + '</strong><div class="small muted">' + t('wipeSub') + '</div></div>' +
      '<button class="btn btn-danger" type="button" data-action="wipe-open">' + t('wipeBtn') + '</button>' +
      '</div>' +
      '</div>' +

      (Store.isPersistent() ? '' : '<p class="small" style="margin-top:14px;color:var(--warn)">' + t('storageWarn') + '</p>') +
      '</main>';
  }

  window.Views = {
    MAX: MAX,
    REFLECTION: REFLECTION,
    STUDENT_ROWS: STUDENT_ROWS,
    ISSUE_ROWS: ISSUE_ROWS,
    esc: esc,
    icon: icon,
    copyText: copyText,
    comfortLabel: comfortLabel,
    topbar: topbar,
    setup: setup,
    week: week,
    entryCard: studentCard,
    studentCard: studentCard,
    openAdd: openAdd,
    statusLabel: statusLabel,
    avatar: avatar,
    photoBlock: photoBlock,
    initials: initials,
    students: students,
    studentsGrid: studentsGrid,
    settings: settings
  };
})();
