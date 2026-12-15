/* store.js — كل البيانات على الجهاز: localStorage فقط */
(function () {
  'use strict';

  var KEY = 'ischool_session_reports_v1';
  var MAX_PER_DAY = 5;
  var DAY_NAMES = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var WORK_DAYS = [0, 1, 2, 3, 4]; // السبت .. الأربعاء

  var persistent = true;
  var state = load();

  function blank() {
    return {
      version: 1,
      tutor: { name: '', apiKey: '', model: 'gemini-3.8-flash', pw: null },
      students: [],
      entries: [],
      reports: [],
      weekMeta: {}
    };
  }

  function normalize(raw) {
    var s = blank();
    if (!raw || typeof raw !== 'object') return s;
    if (raw.tutor && typeof raw.tutor === 'object') {
      s.tutor.name = String(raw.tutor.name || '');
      s.tutor.apiKey = String(raw.tutor.apiKey || '');
      s.tutor.model = String(raw.tutor.model || 'gemini-3.8-flash');
      if (raw.tutor.pw && typeof raw.tutor.pw === 'object' && raw.tutor.pw.hash) {
        s.tutor.pw = {
          algo: String(raw.tutor.pw.algo || 'sha256-chain'),
          iters: Number(raw.tutor.pw.iters) || 0,
          salt: String(raw.tutor.pw.salt || ''),
          hash: String(raw.tutor.pw.hash || ''),
          at: Number(raw.tutor.pw.at) || 0
        };
      }
    }
    if (Array.isArray(raw.students)) s.students = raw.students.filter(Boolean);
    if (Array.isArray(raw.entries)) s.entries = raw.entries.filter(Boolean);
    if (Array.isArray(raw.reports)) s.reports = raw.reports.filter(Boolean);
    if (raw.weekMeta && typeof raw.weekMeta === 'object' && !Array.isArray(raw.weekMeta)) s.weekMeta = raw.weekMeta;
    /* حقل واحد بقى: أي وصف قديم بيتدمج في الملاحظات مرة واحدة، الوصف الأول */
    s.entries.forEach(function (e) {
      var desc = typeof e.description === 'string' ? e.description.trim() : '';
      var notes = typeof e.notes === 'string' ? e.notes.trim() : '';
      e.notes = desc ? (notes ? desc + '\n\n' + notes : desc) : notes;
      delete e.description;
    });
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var parsed = JSON.parse(raw);
      var hadDescription = !!(parsed && Array.isArray(parsed.entries) && parsed.entries.some(function (e) {
        return e && typeof e.description === 'string' && e.description.trim();
      }));
      var loaded = normalize(parsed);
      /* الهجرة بتتكتب مرة واحدة عشان الشكل القديم مايفضلش في التخزين */
      if (hadDescription) {
        state = loaded;
        save();
      }
      return loaded;
    } catch (e) {
      persistent = false;
      return blank();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      persistent = true;
    } catch (e) {
      persistent = false;
    }
  }

  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- dates ---------- */

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function toISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fromISO(iso) {
    var p = String(iso).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function formatLong(d) {
    return (d.getFullYear ? d : new Date()).toDateString();
  }

  function todayISO() { return toISO(new Date()); }

  function addDays(d, n) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() + n);
    return x;
  }

  function dayIndex(d) { return (d.getDay() + 1) % 7; } // السبت = 0

  function weekStart(d) { return addDays(d, -dayIndex(d)); }

  function dayName(d) { return DAY_NAMES[dayIndex(d)]; }

  function isWorkDay(d) { return WORK_DAYS.indexOf(dayIndex(d)) !== -1; }

  var monthFmt = null;
  try {
    monthFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });
  } catch (e) { monthFmt = null; }

  function formatDay(d) {
    if (monthFmt) return monthFmt.format(d);
    return d.getDate() + '/' + (d.getMonth() + 1);
  }

  function formatFull(d) {
    return dayName(d) + ' ' + formatDay(d);
  }

  function formatRange(start, end) {
    return formatDay(start) + ' – ' + formatDay(end);
  }

  /* ---------- tutor ---------- */

  var override = null;

  function view() { return override || state; }

  function setOverride(data) { override = data || null; }

  function getTutor() { return state.tutor; }

  function setTutor(patch) {
    state.tutor = Object.assign({}, state.tutor, patch);
    save();
    return state.tutor;
  }

  function isSetup() {
    return !!(state.tutor.name && state.tutor.apiKey && state.tutor.pw && state.tutor.pw.hash);
  }

  /* ---------- password (hash only, never the password itself) ---------- */

  function hasPassword() {
    return !!(state.tutor.pw && state.tutor.pw.hash);
  }

  function setPassword(record) {
    state.tutor.pw = record;
    save();
    return record;
  }

  function verifyPassword(pw) {
    if (!hasPassword() || !window.Auth) return Promise.resolve(false);
    return Auth.verify(pw, state.tutor.pw);
  }

  /* ---------- wipe ---------- */

  function clearAll() {
    state = blank();
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem('ischool_report_mode');
    } catch (e) { /* ignore */ }
    persistent = true;
    return true;
  }

  /* ---------- entries ---------- */

  function entriesOn(dateISO) {
    return view().entries
      .filter(function (e) { return e.date === dateISO && !e.cover; })
      .sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  }

  function countOn(dateISO) { return entriesOn(dateISO).length; }

  function addEntry(dateISO, name, studentId, extra) {
    if (countOn(dateISO) >= MAX_PER_DAY) return null;
    var student = findOrCreateStudent(name, studentId);
    var entry = {
      id: uid('entry'),
      date: dateISO,
      studentRef: student.id,
      studentName: String(name || '').trim(),
      studentId: String(studentId || '').trim(),
      lessonCode: '',
      lessonTitle: '',
      language: '',
      scheduledTime: '',
      notes: '',
      status: 'attended',
      statusAt: 0,
      reportId: null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    if (extra) {
      ['lessonCode', 'lessonTitle', 'language', 'scheduledTime'].forEach(function (k) {
        if (extra[k]) entry[k] = String(extra[k]).trim();
      });
      if (extra.inherited) entry.inherited = true;
    }
    state.entries.push(entry);
    save();
    return entry;
  }

  function addCoverEntry(name, studentId) {
    var student = findOrCreateStudent(name, studentId);
    var entry = {
      id: uid('entry'),
      date: todayISO(),
      cover: true,
      studentRef: student.id,
      studentName: String(name || '').trim(),
      studentId: String(studentId || '').trim(),
      lessonCode: '',
      lessonTitle: '',
      notes: '',
      status: 'attended',
      statusAt: 0,
      reportId: null,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    state.entries.push(entry);
    save();
    return entry;
  }

  function coverEntriesForWeek(weekStartISO) {
    var start = weekStartISO;
    var end = toISO(addDays(fromISO(weekStartISO), 6));
    return view().entries
      .filter(function (e) { return e && e.cover && e.date >= start && e.date <= end; })
      .sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  }

  function entryStatus(entry) {
    return entry && (entry.status === 'absent' || entry.status === 'frozen') ? entry.status : 'attended';
  }

  function setEntryStatus(id, status) {
    var entry = getEntry(id);
    if (!entry) return null;
    var next = (status === 'absent' || status === 'frozen') ? status : 'attended';
    entry.status = next;
    entry.statusAt = next === 'attended' ? 0 : Date.now();
    entry.updatedAt = Date.now();
    save();
    return entry;
  }


  function getEntry(id) {
    return view().entries.filter(function (e) { return e.id === id; })[0] || null;
  }

  function updateEntry(id, patch) {
    var entry = getEntry(id);
    if (!entry) return null;
    Object.assign(entry, patch, { updatedAt: Date.now() });
    save();
    return entry;
  }

  function removeEntry(id) {
    state.entries = state.entries.filter(function (e) { return e.id !== id; });
    save();
  }

  /* ---------- students ---------- */

  function normName(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function normId(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }

  function findStudent(name, studentId) {
    var nid = normId(studentId);
    var nname = normName(name);
    if (nid) {
      var byId = state.students.filter(function (s) { return normId(s.studentId) === nid; })[0];
      if (byId) return byId;
    }
    if (!nname) return null;
    return state.students.filter(function (s) { return normName(s.name) === nname; })[0] || null;
  }

  function findOrCreateStudent(name, studentId) {
    var found = findStudent(name, studentId);
    if (found) {
      if (studentId && !found.studentId) { found.studentId = String(studentId).trim(); save(); }
      return found;
    }
    var student = {
      id: uid('stu'),
      name: String(name || '').trim(),
      studentId: String(studentId || '').trim(),
      createdAt: Date.now()
    };
    state.students.push(student);
    save();
    return student;
  }

  function setStudentPhoto(studentId, photo) {
    var student = state.students.filter(function (s) { return s.id === studentId; })[0];
    if (!student) return null;
    if (photo && photo.dataUrl) {
      student.photo = {
        dataUrl: String(photo.dataUrl),
        w: Number(photo.w) || 0,
        h: Number(photo.h) || 0,
        bytes: Number(photo.bytes) || 0,
        at: Number(photo.at) || Date.now()
      };
    } else {
      delete student.photo;
    }
    save();
    return student;
  }

  function getStudent(id) {
    return view().students.filter(function (s) { return s.id === id; })[0] || null;
  }

  function listStudents() {
    return view().students.slice().sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), 'ar');
    });
  }

  /* ---------- reports ---------- */

  function saveReport(report) {
    if (report.id) {
      var i = state.reports.findIndex(function (r) { return r.id === report.id; });
      if (i !== -1) {
        state.reports[i] = report;
        save();
        return report;
      }
    }
    report.id = report.id || uid('report');
    state.reports.push(report);
    save();
    return report;
  }

  function getReport(id) {
    return view().reports.filter(function (r) { return r.id === id; })[0] || null;
  }

  function reportsForStudent(studentId) {
    return view().reports
      .filter(function (r) { return r.studentRef === studentId; })
      .sort(function (a, b) {
        if (a.date === b.date) return (b.generatedAt || 0) - (a.generatedAt || 0);
        return a.date < b.date ? 1 : -1; // الأحدث الأول
      });
  }

  function removeReport(id) {
    state.reports = state.reports.filter(function (r) { return r.id !== id; });
    state.entries.forEach(function (e) { if (e.reportId === id) e.reportId = null; });
    save();
  }

  function entriesForStudent(studentId) {
    var student = getStudent(studentId);
    var list = view().entries.filter(function (e) {
      if (!e) return false;
      if (e.studentRef) return e.studentRef === studentId;
      if (!student) return false;
      if (student.studentId && normId(e.studentId) === normId(student.studentId)) return true;
      return normName(e.studentName) === normName(student.name);
    });
    list.sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); });
    return list;
  }

  function attendanceFor(studentId) {
    var seen = {};
    var items = entriesForStudent(studentId).map(function (e) {
      if (e.reportId) seen[e.reportId] = true;
      return {
        id: e.id,
        date: e.date,
        status: entryStatus(e),
        reportId: e.reportId || null,
        lessonCode: e.lessonCode,
        lessonTitle: e.lessonTitle,
        cover: !!e.cover,
        hasEntry: true
      };
    });

    /* ملفات قديمة أو ريبورتات اتولدت قبل السيشنات: بتظهر كسيشن حاضر */
    reportsForStudent(studentId).forEach(function (r) {
      if (!r || seen[r.id]) return;
      items.push({
        id: '',
        date: r.date,
        status: 'attended',
        reportId: r.id,
        lessonCode: r.lessonCode,
        lessonTitle: r.lessonTitle,
        cover: !!r.cover,
        hasEntry: false
      });
    });

    items.sort(function (a, b) {
      if (a.date === b.date) return 0;
      return a.date < b.date ? 1 : -1;
    });

    var missed = 0;
    var run = 0;
    var counting = true;
    items.forEach(function (it) {
      if (it.status !== 'attended') {
        missed += 1;
        if (counting) run += 1;
      } else {
        counting = false;
      }
    });

    return {
      items: items,
      total: items.length,
      missed: missed,
      missedRun: run,
      lastStatus: items.length ? items[0].status : null,
      lastDate: items.length ? items[0].date : null,
      recurring: missed >= 2
    };
  }


  /* ---------- roster carry-over بين الأسابيع ---------- */

  function weekMeta(weekStartISO) {
    var meta = view().weekMeta || {};
    return meta[weekStartISO] || null;
  }

  function setWeekMeta(weekStartISO, patch) {
    if (!state.weekMeta) state.weekMeta = {};
    state.weekMeta[weekStartISO] = Object.assign({}, state.weekMeta[weekStartISO] || {}, patch);
    save();
    return state.weekMeta[weekStartISO];
  }

  function weekStartOf(iso) { return toISO(weekStart(fromISO(iso))); }

  function weekEntries(weekStartISO) {
    var start = fromISO(weekStartISO);
    var out = [];
    for (var i = 0; i < 7; i++) out = out.concat(entriesOn(toISO(addDays(start, i))));
    return out;
  }

  function previousRosterWeek(weekStartISO) {
    var seen = {};
    (view().entries || []).forEach(function (e) {
      if (e.cover) return;
      var ws = weekStartOf(e.date);
      if (ws < weekStartISO) seen[ws] = true;
    });
    var keys = Object.keys(seen).sort();
    return keys.length ? keys[keys.length - 1] : null;
  }

  function ensureInheritance(weekStartISO) {
    var meta = weekMeta(weekStartISO) || {};
    if (meta.detached) return { inheritedFrom: null, detached: true };
    if (weekEntries(weekStartISO).length) return { inheritedFrom: meta.inheritedFrom || null, detached: false };
    if (meta.inheritedFrom) return { inheritedFrom: meta.inheritedFrom, detached: false };

    var src = previousRosterWeek(weekStartISO);
    if (!src) return { inheritedFrom: null, detached: false };

    var srcStart = fromISO(src);
    var newStart = fromISO(weekStartISO);
    var clones = [];
    for (var i = 0; i < 7; i++) {
      var fromIso = toISO(addDays(srcStart, i));
      var toIso = toISO(addDays(newStart, i));
      entriesOn(fromIso).forEach(function (e) {
        var student = findOrCreateStudent(e.studentName, e.studentId);
        clones.push({
          id: uid('entry'),
          date: toIso,
          studentRef: student.id,
          studentName: e.studentName,
          studentId: e.studentId,
          lessonCode: e.lessonCode || '',
          lessonTitle: e.lessonTitle || '',
          language: e.language || '',
          scheduledTime: '',
          notes: '',
          description: '',
          status: 'attended',
          statusAt: 0,
          reportId: null,
          inherited: true,
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
      });
    }
    if (!clones.length) return { inheritedFrom: null, detached: false };
    state.entries = state.entries.concat(clones);
    setWeekMeta(weekStartISO, { inheritedFrom: src });
    return { inheritedFrom: src, detached: false };
  }

  function detachWeek(weekStartISO) {
    state.entries = state.entries.filter(function (e) {
      return !(e.inherited && weekStartOf(e.date) === weekStartISO);
    });
    setWeekMeta(weekStartISO, { detached: true, inheritedFrom: null });
    return true;
  }

  /* ---------- بحث ---------- */

  function normSearch(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function searchStudents(q) {
    var list = listStudents();
    var needle = normSearch(q);
    if (!needle) return list;
    return list.filter(function (st) {
      return normSearch(st.name).indexOf(needle) > -1 || normSearch(st.studentId).indexOf(needle) > -1;
    });
  }

  function deleteStudent(studentId) {
    var student = getStudent(studentId);
    if (!student) return false;
    var kill = {};
    entriesForStudent(studentId).forEach(function (e) { kill[e.id] = true; });
    state.students = state.students.filter(function (s) { return s.id !== studentId; });
    state.entries = state.entries.filter(function (e) { return !kill[e.id]; });
    state.reports = state.reports.filter(function (r) {
      return r.studentRef !== studentId && !(student.studentId && normId(r.studentCode) === normId(student.studentId));
    });
    save();
    return true;
  }

  /* ---------- aggregation for the student dashboard ---------- */

  function toNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
  }

  function countKeys(lists) {
    var map = {};
    lists.forEach(function (arr) {
      (arr || []).forEach(function (k) {
        if (!k) return;
        map[k] = (map[k] || 0) + 1;
      });
    });
    return Object.keys(map)
      .map(function (k) { return { key: k, count: map[k] }; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  function aggregate(studentId) {
    var reports = reportsForStudent(studentId).slice().reverse(); // الأقدم الأول
    var progress = reports.map(function (r) {
      var m = (r.data && r.data.metrics) || {};
      return {
        reportId: r.id,
        date: r.date,
        lessonCode: r.lessonCode,
        theory: toNum(m.theoryCompletion),
        project: toNum(m.projectCompletion)
      };
    });

    var comfort = { comfortable: 0, neutral: 0, tired: 0 };
    reports.forEach(function (r) {
      var c = r.data && r.data.metrics && r.data.metrics.comfort;
      if (c && comfort[c] !== undefined) comfort[c] += 1;
    });

    var latest = reports[reports.length - 1] || null;
    var latestMetrics = (latest && latest.data && latest.data.metrics) || null;

    return {
      sessions: reports.length,
      progress: progress,
      comfort: comfort,
      latestComfort: latestMetrics ? latestMetrics.comfort : null,
      latestComfortReason: latestMetrics ? latestMetrics.comfortReason : '',
      latestDate: latest ? latest.date : null,
      strengths: countKeys(reports.map(function (r) { return r.data && r.data.metrics && r.data.metrics.strengths; })),
      weaknesses: countKeys(reports.map(function (r) { return r.data && r.data.metrics && r.data.metrics.weaknesses; })),
      complaints: countKeys(reports.map(function (r) { return r.data && r.data.metrics && r.data.metrics.complaints; })),
      reports: reports.slice().reverse()
    };
  }

  window.Store = {
    MAX_PER_DAY: MAX_PER_DAY,
    DAY_NAMES: DAY_NAMES,
    isPersistent: function () { return persistent; },
    getTutor: getTutor,
    setTutor: setTutor,
    isSetup: isSetup,
    todayISO: todayISO,
    toISO: toISO,
    fromISO: fromISO,
    addDays: addDays,
    weekStart: weekStart,
    dayIndex: dayIndex,
    dayName: dayName,
    isWorkDay: isWorkDay,
    formatDay: formatDay,
    formatFull: formatFull,
    formatRange: formatRange,
    formatLong: formatLong,
    entriesOn: entriesOn,
    countOn: countOn,
    addEntry: addEntry,
    addCoverEntry: addCoverEntry,
    coverEntriesForWeek: coverEntriesForWeek,
    getEntry: getEntry,
    entryStatus: entryStatus,
    setEntryStatus: setEntryStatus,
    entriesForStudent: entriesForStudent,
    attendanceFor: attendanceFor,
    deleteStudent: deleteStudent,
    updateEntry: updateEntry,
    weekMeta: weekMeta,
    setWeekMeta: setWeekMeta,
    weekStartOf: weekStartOf,
    weekEntries: weekEntries,
    ensureInheritance: ensureInheritance,
    detachWeek: detachWeek,
    searchStudents: searchStudents,
    removeEntry: removeEntry,
    findOrCreateStudent: findOrCreateStudent,
    getStudent: getStudent,
    setStudentPhoto: setStudentPhoto,
    listStudents: listStudents,
    saveReport: saveReport,
    getReport: getReport,
    reportsForStudent: reportsForStudent,
    removeReport: removeReport,
    aggregate: aggregate,
    hasPassword: hasPassword,
    setPassword: setPassword,
    verifyPassword: verifyPassword,
    clearAll: clearAll,
    setOverride: setOverride,
    view: view,
    raw: function () { return view(); },
    snapshot: function () {
      return {
        tutor: { name: state.tutor.name, model: state.tutor.model },
        students: JSON.parse(JSON.stringify(state.students)),
        entries: JSON.parse(JSON.stringify(state.entries)),
        reports: JSON.parse(JSON.stringify(state.reports)),
        weekMeta: JSON.parse(JSON.stringify(state.weekMeta || {}))
      };
    }
  };
})();
