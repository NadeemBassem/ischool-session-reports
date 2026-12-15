/* report-view.js — شاشة الريبورت وشاشة الطالب (الداشبورد) */
(function () {
  'use strict';

  var t = I18N.t;
  var esc = Views.esc;
  var archive = false;

  function setArchive(on) { archive = !!on; }

  function copyBtn(id) {
    return '<button class="btn btn-sm copy-btn" type="button" data-action="copy" data-copy-el="' + id + '">' + t('copy') + '</button>';
  }

  function findItem(list, key) {
    if (!Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].key === key) return list[i];
    }
    return null;
  }

  /* ---------- plain text (always English, it goes into the dashboard) ---------- */

  function reportText(report) {
    var d = report.data || {};
    var L = [];
    L.push('STUDENT: ' + report.studentName + (report.studentCode ? ' (' + report.studentCode + ')' : ''));
    L.push('LESSON: ' + (report.lessonCode || '') + (report.lessonTitle ? ' — ' + report.lessonTitle : ''));
    L.push('DATE: ' + Store.formatLong(Store.fromISO(report.date)) + ' (' + report.date + ')');
    L.push('');
    L.push('— FEEDBACK (STUDENT & PARENT) —');
    L.push(d.feedback || '');
    L.push('');
    L.push('— SESSION REFLECTION (tick these) —');
    Views.REFLECTION.forEach(function (r) {
      L.push((d.sessionReflection && d.sessionReflection[r.key] ? '[x] ' : '[ ] ') + r.label);
    });
    L.push('');
    L.push('— GENERAL COMMENT —');
    L.push(d.generalComment || '');
    L.push('');
    L.push('— STUDENT REFLECTION —');
    Views.STUDENT_ROWS.forEach(function (row) {
      var item = findItem(d.studentReflection, row.key);
      L.push((item && item.ticked ? '[x] ' : '[ ] ') + row.label + ': ' + (item ? item.comment : ''));
    });
    L.push('');
    L.push('— SESSION ISSUES —');
    Views.ISSUE_ROWS.forEach(function (row) {
      var item = findItem(d.sessionIssues, row.key);
      L.push((item && item.ticked ? '[x] ' : '[ ] ') + row.label + ': ' + (item ? item.comment : ''));
    });
    L.push('');
    L.push('STUDENT JOINED LATE BY (MINUTES): ' + (Number(d.joinedLateMinutes) || 0));
    L.push('');
    L.push('— GENERAL COMMENT (SESSION ISSUES) —');
    L.push(d.issuesSummary || '');
    return L.join('\n');
  }

  /* ---------- report page ---------- */

  function modeToggle() {
    var m = Cells.mode();
    return '<div class="seg" role="group" aria-label="' + esc(t('fillModeLabel')) + '">' +
      '<button type="button" class="seg-btn' + (m === 'all' ? ' on' : '') + '" data-action="report-mode" data-mode="all">' + t('fillModeAll') + '</button>' +
      '<button type="button" class="seg-btn' + (m === 'cells' ? ' on' : '') + '" data-action="report-mode" data-mode="cells">' + t('fillModeCells') + '</button>' +
      '</div>';
  }

  function reportHead(report) {
    return '<div class="report-head">' +
      '<div class="report-title">' +
      '<h1>' + esc(report.studentName) + '</h1>' +
      '<div class="report-meta">' +
      (report.studentCode ? '<span class="pill">' + esc(report.studentCode) + '</span>' : '') +
      (report.lessonCode ? '<span class="pill">' + esc(report.lessonCode) + '</span>' : '') +
      (report.lessonTitle ? '<span class="pill">' + esc(report.lessonTitle) + '</span>' : '') +
      '<span class="pill">' + esc(Store.formatLong(Store.fromISO(report.date))) + '</span>' +
      (report.cover ? '<span class="pill pill-cover">' + t('coverBadge') + '</span>' : '') +
      '<span class="pill">' + esc(report.model || '') + '</span>' +
      '</div></div>' +
      '<div class="report-actions">' +
      (archive ? '' : modeToggle()) +
      '<button class="btn" type="button" data-action="copy-all">' + t('copyAll') + '</button>' +
      '<a class="btn btn-ghost" href="' + (archive ? '#/archive/student/' : '#/student/') + report.studentRef + '">' + t('studentProfile') + '</a>' +
      '<a class="btn btn-ghost" href="' + (archive ? '#/archive' : '#/week') + '">' + (archive ? t('archiveBack') : t('weekLink')) + '</a>' +
      '</div></div>';
  }

  function report(reportId) {
    var report = Store.getReport(reportId);
    if (!report) {
      return Views.topbar('week') + '<main class="container"><div class="card empty">' + t('reportMissing') + '</div></main>';
    }
    return (!archive && Cells.mode() === 'cells') ? reportCells(report) : reportAll(report);
  }

  function reportAll(report) {
    var d = report.data || {};
    var pid = report.id;

    var ticks = Views.REFLECTION.map(function (r) {
      var on = !!(d.sessionReflection && d.sessionReflection[r.key]);
      return '<div class="tick ' + (on ? 'on' : 'off') + '"><span class="tick-box">' + (on ? Views.icon('check') : '') + '</span><span>' + r.label + '</span></div>';
    }).join('');

    var tickedNames = Views.REFLECTION.filter(function (r) {
      return d.sessionReflection && d.sessionReflection[r.key];
    }).map(function (r) { return r.label; });

    function fieldCard(rows, list, prefix) {
      return rows.map(function (row) {
        var item = findItem(list, row.key) || { ticked: false, comment: '' };
        var id = pid + '-' + prefix + '-' + row.key;
        return '<div class="field-card ' + (item.ticked ? 'ticked' : 'unticked') + '">' +
          '<div class="field-card-head">' +
          '<span class="field-label">' + row.label + '</span>' +
          '<span class="field-tag ' + (item.ticked ? 'tag-on' : 'tag-off') + '">' + (item.ticked ? t('tickedTag') : t('untickedTag')) + '</span>' +
          copyBtn(id) +
          '</div>' +
          '<p class="en" id="' + id + '">' + esc(item.comment) + '</p>' +
          '</div>';
      }).join('');
    }

    return Views.topbar('week') +
      '<main class="container">' +
      reportHead(report) +

      '<div class="report-sections">' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('feedbackTitle') + '</h2>' + copyBtn(pid + '-feedback') + '</div>' +
      '<p class="en lg" id="' + pid + '-feedback">' + esc(d.feedback) + '</p>' +
      '</section>' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('reflectionTitle') + '</h2><span class="count">' + t('tickedCount', { n: tickedNames.length, total: Views.REFLECTION.length }) + '</span>' +
      copyBtn(pid + '-ticks') + '</div>' +
      '<p class="section-note">' + t('tickNote') + '</p>' +
      '<div class="tick-grid">' + ticks + '</div>' +
      '<pre id="' + pid + '-ticks" hidden>' + esc(tickedNames.join('\n')) + '</pre>' +
      '</section>' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('generalCommentTitle') + '</h2>' + copyBtn(pid + '-general') + '</div>' +
      '<p class="en" id="' + pid + '-general">' + esc(d.generalComment) + '</p>' +
      '</section>' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('studentReflectionTitle') + '</h2><span class="count">' + t('studentReflectionNote') + '</span></div>' +
      fieldCard(Views.STUDENT_ROWS, d.studentReflection, 'sr') +
      '</section>' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('issuesTitle') + '</h2><span class="count">' + t('issuesNote') + '</span></div>' +
      fieldCard(Views.ISSUE_ROWS, d.sessionIssues, 'is') +
      '</section>' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('joinedLateTitle') + '</h2>' + copyBtn(pid + '-late') + '</div>' +
      '<p class="en" id="' + pid + '-late">' + (Number(d.joinedLateMinutes) || 0) + '</p>' +
      '</section>' +

      '<section class="card section">' +
      '<div class="section-head"><h2>' + t('issuesCommentTitle') + '</h2>' + copyBtn(pid + '-issues') + '</div>' +
      '<p class="en" id="' + pid + '-issues">' + esc(d.issuesSummary) + '</p>' +
      '</section>' +

      (archive ? '' : '<section class="card section">' +
      '<details class="notes-editor"><summary>' + t('editNotes') + '</summary>' +
      '<textarea class="textarea" id="regen-notes" placeholder="' + t('descPlaceholder') + '">' + esc(report.notes) + '</textarea>' +
      '<div class="row" style="margin-top:10px">' +
      '<button class="btn btn-primary btn-sm" type="button" data-action="regenerate" data-report="' + pid + '">' + t('regen') + '</button>' +
      '<span class="small muted">' + t('regenNote') + '</span>' +
      '</div></details>' +
      '</section>') +

      '</div></main>';
  }


  /* ---------- cell by cell: same report, one cell per dashboard field ---------- */

  function cells(report) {
    var d = report.data || {};
    var out = [];
    out.push({ ref: 'ticks', kind: 'ticks', kicker: 'Session Reflection', label: 'Session Reflection' });
    out.push({ ref: 'general', kind: 'text', kicker: 'General Comment', label: 'General Comment', text: d.generalComment || '' });
    Views.STUDENT_ROWS.forEach(function (row) {
      var it = findItem(d.studentReflection, row.key) || { ticked: false, comment: '' };
      out.push({ ref: 'sr:' + row.key, kind: 'row', kicker: 'Student Reflection', label: row.label, ticked: !!it.ticked, text: it.comment || '' });
    });
    Views.ISSUE_ROWS.forEach(function (row) {
      var it = findItem(d.sessionIssues, row.key) || { ticked: false, comment: '' };
      out.push({ ref: 'is:' + row.key, kind: 'row', kicker: 'Session Issues', label: row.label, ticked: !!it.ticked, text: it.comment || '' });
    });
    out.push({ ref: 'late', kind: 'number', kicker: 'Student Joined Late By (Minutes)', label: 'Student Joined Late By (Minutes)', text: String(Number(d.joinedLateMinutes) || 0) });
    out.push({ ref: 'issues', kind: 'text', kicker: 'General Comment', label: 'General Comment — session issues', text: d.issuesSummary || '' });
    out.push({ ref: 'feedback', kind: 'text', kicker: 'Feedback', label: 'Feedback — Comment', text: d.feedback || '', note: t('fillStarsNote') });
    return out;
  }

  function cellHtml(report, c, i, total) {
    var cls = 'cell kind-' + c.kind + (c.kind === 'row' ? (c.ticked ? ' ticked' : ' unticked') : '');
    var head = '<div class="cell-top">' +
      '<span class="cell-kicker">' + esc(c.kicker) + '</span>' +
      (c.kind === 'row' ? '<span class="field-tag ' + (c.ticked ? 'tag-on' : 'tag-off') + '">' + (c.ticked ? t('tickedTag') : t('untickedTag')) + '</span>' : '') +
      '<span class="cell-step" dir="ltr">' + (i + 1) + ' / ' + total + '</span>' +
      '<span class="cell-done">' + Views.icon('check') + '</span>' +
      '</div>';

    var label = (c.label && c.label !== c.kicker)
      ? '<div class="cell-label" dir="ltr">' + esc(c.label) + '</div>'
      : '';
    var body = '';
    var action = '';

    if (c.kind === 'ticks') {
      var d = report.data || {};
      body = label +
        '<div class="tick-grid cell-ticks">' + Views.REFLECTION.map(function (r) {
          var on = !!(d.sessionReflection && d.sessionReflection[r.key]);
          return '<div class="tick ' + (on ? 'on' : 'off') + '"><span class="tick-box">' + (on ? Views.icon('check') : '') + '</span><span>' + r.label + '</span></div>';
        }).join('') + '</div>' +
        '<div class="cell-instr">' + esc(t('fillInstrTicks')) + '</div>';
      action = '<button class="btn btn-primary" type="button" data-cell-next="1">' + t('fillNext') + '</button>';
    } else if (c.kind === 'row' && !c.ticked) {
      body = label +
        '<div class="cell-text en dim" data-cell-text="1">' + esc(c.text || '—') + '</div>' +
        '<div class="cell-instr">' + esc(t('fillInstrUnticked')) + '</div>';
      action = '<button class="btn" type="button" data-cell-next="1">' + t('fillSkip') + '</button>';
    } else {
      body = label +
        '<div class="cell-text en' + (c.kind === 'number' ? ' cell-num' : '') + '" data-cell-text="1">' + esc(c.text) + '</div>' +
        (c.kind === 'row' ? '<div class="cell-instr">' + esc(t('fillInstrTicked')) + '</div>' : '') +
        (c.note ? '<div class="cell-instr">' + esc(c.note) + '</div>' : '');
      action = '<button class="btn btn-primary" type="button" data-cell-copy="1">' + t('fillCopyNext') + '</button>';
    }

    return '<section class="' + cls + '" data-cell="' + i + '" data-cell-ref="' + c.ref + '">' +
      head + body +
      '<div class="cell-actions">' + action + '</div>' +
      '</section>';
  }

  function reportCells(report) {
    var list = cells(report);
    return Views.topbar('week') +
      '<main class="container">' +
      reportHead(report) +
      '<div class="cells-bar">' +
      '<span class="cells-count" id="cells-count">' + esc(t('fillProgress', { n: 1, total: list.length })) + '</span>' +
      '<span class="cells-hint">' + esc(t('fillHint')) + '</span>' +
      '</div>' +
      '<div class="cells">' + list.map(function (c, i) { return cellHtml(report, c, i, list.length); }).join('') + '</div>' +
      '</main>';
  }

  /* ---------- student page ---------- */

  function chart(progress) {
    if (!progress.length) return '<div class="empty">' + t('noData') + '</div>';
    var W = 340, H = 140, PL = 28, PR = 10, PT = 10, PB = 16;
    var n = progress.length;
    function X(i) { return n === 1 ? PL + (W - PL - PR) / 2 : PL + i * (W - PL - PR) / (n - 1); }
    function Y(v) { return PT + (1 - v / 100) * (H - PT - PB); }

    var grid = '';
    [0, 25, 50, 75, 100].forEach(function (v) {
      grid += '<line x1="' + PL + '" y1="' + Y(v) + '" x2="' + (W - PR) + '" y2="' + Y(v) + '" stroke="var(--chart-grid)" stroke-width="1"/>' +
        '<text x="' + (PL - 5) + '" y="' + (Y(v) + 3) + '" font-size="8.5" fill="var(--chart-label)" text-anchor="end">' + v + '</text>';
    });

    function series(key, color) {
      var segs = [], cur = [];
      progress.forEach(function (p, i) {
        var v = p[key];
        if (v === null || v === undefined) {
          if (cur.length) { segs.push(cur); cur = []; }
        } else {
          cur.push([X(i), Y(v)]);
        }
      });
      if (cur.length) segs.push(cur);
      var out = '';
      segs.forEach(function (seg) {
        out += '<polyline fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="' +
          seg.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>';
        seg.forEach(function (p) {
          out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="var(--card-solid)" stroke="' + color + '" stroke-width="2"/>';
        });
      });
      return out;
    }

    return '<div dir="ltr"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + t('progressTitle') + '">' +
      grid + series('theory', 'var(--chart-theory)') + series('project', 'var(--chart-project)') + '</svg></div>' +
      '<div class="legend"><span><i style="background:var(--chart-theory)"></i>' + t('theory') + '</span><span><i style="background:var(--chart-project)"></i>' + t('project') + '</span></div>';
  }

  function progressTable(progress) {
    if (!progress.length) return '<div class="empty">' + t('noData') + '</div>';
    var rows = progress.slice().reverse().slice(0, 6).map(function (p) {
      return '<div class="list-row"><span class="small">' + Store.formatDay(Store.fromISO(p.date)) + '</span>' +
        '<span class="small muted">' + esc(p.lessonCode || '') + '</span>' +
        '<span class="pill pill-ok">' + (p.theory === null ? '—' : p.theory + '%') + '</span>' +
        '<span class="pill pill-blue">' + (p.project === null ? '—' : p.project + '%') + '</span></div>';
    }).join('');
    return rows;
  }

  function vocabList(items, group, emptyText) {
    if (!items.length) return '<div class="empty">' + emptyText + '</div>';
    var dict = I18N.vocab(group);
    return items.slice(0, 4).map(function (it) {
      return '<div class="list-row"><span>' + esc(dict[it.key] || it.key) + '</span><span class="count-pill">' + it.count + '</span></div>';
    }).join('');
  }

  function student(studentId) {
    var s = Store.getStudent(studentId);
    if (!s) {
      return Views.topbar('students') + '<main class="container"><div class="card empty">' + t('studentMissing') + '</div></main>';
    }
    var agg = Store.aggregate(studentId);
    var mood = agg.latestComfort ? Views.comfortLabel(agg.latestComfort) : '';
    var moodCls = agg.latestComfort ? 'mood-' + agg.latestComfort : '';
    var topWeak = agg.weaknesses[0];
    var advice = topWeak ? I18N.adviceFor(topWeak.key) : '';

    var att = Store.attendanceFor(studentId);
    var sessions = att.items.length
      ? att.items.map(function (e) {
          var st = Store.entryStatus(e);
          var r = e.reportId ? Store.getReport(e.reportId) : null;
          var m = (r && r.data && r.data.metrics) || {};
          var link = '';
          if (r) link = '<a class="btn btn-sm" href="' + (archive ? '#/archive/report/' : '#/report/') + r.id + '">' + t('open') + '</a>';
          else if (!archive && e.id) link = '<a class="btn btn-sm btn-ghost" href="#/session/' + e.id + '">' + t('openSession') + '</a>';
          return '<div class="session-row">' +
            '<div><div class="when">' + esc(Store.formatLong(Store.fromISO(e.date))) + '</div>' +
            '<div class="lesson">' + esc(e.lessonCode || '') + (e.lessonTitle ? ' — ' + esc(e.lessonTitle) : '') + '</div></div>' +
            '<div class="pills">' +
            (e.cover ? '<span class="status-pill badge-cover">' + t('coverBadge') + '</span>' : '') +
            (st !== 'attended' ? '<span class="status-pill st-' + st + '">' + Views.statusLabel(st) + '</span>' : '') +
            (m.theoryCompletion !== null && m.theoryCompletion !== undefined ? '<span class="pill pill-ok">' + t('theory') + ' ' + m.theoryCompletion + '%</span>' : '') +
            (m.projectCompletion !== null && m.projectCompletion !== undefined ? '<span class="pill pill-ok">' + t('project') + ' ' + m.projectCompletion + '%</span>' : '') +
            (m.comfort ? '<span class="pill">' + Views.comfortLabel(m.comfort) + '</span>' : '') +
            '</div>' + link +
            '</div>';
        }).join('')
      : '<div class="empty">' + t('sessionsEmpty') + '</div>';

    return Views.topbar(archive ? 'archive' : 'students') +
      '<main class="container">' +
      '<div class="page-head">' +
      '<div><h1>' + esc(s.name) + '</h1><div class="sub">' +
      (s.studentId ? esc(s.studentId) + ' · ' : '') + t('sessionCount', { n: agg.sessions }) +
      (agg.latestDate ? ' · ' + t('lastSession', { date: Store.formatDay(Store.fromISO(agg.latestDate)) }) : '') +
      '</div>' + Views.photoBlock(s) + '</div>' +
      '<div class="spacer"></div>' +
      '<a class="btn btn-sm btn-ghost" href="' + (archive ? '#/archive' : '#/students') + '">' + (archive ? t('archiveBack') : t('allStudents')) + '</a>' +
      '</div>' +

      '<div class="stats-grid">' +

      '<section class="card stat progress-card"><h2>' + t('progressTitle') + '</h2>' +
      '<div class="progress-split"><div>' + chart(agg.progress) + '</div>' +
      '<div>' + progressTable(agg.progress) + '</div></div>' +
      '</section>' +

      '<section class="card stat"><h2>' + t('attendanceTitle') + '</h2>' +
      (att.total
        ? '<div class="att-last"><span class="status-pill st-' + att.lastStatus + '">' + Views.statusLabel(att.lastStatus) + '</span>' +
          '<span class="small muted">' + esc(t('attLast', { date: Store.formatLong(Store.fromISO(att.lastDate)) })) + '</span></div>' +
          '<div class="att-line">' + esc(t('attSummary', { missed: att.missed, total: att.total })) + '</div>' +
          (att.missedRun > 0
            ? '<div class="att-warn">' + esc(t('attRecurring', { run: att.missedRun })) + '</div>'
            : '<div class="att-ok">' + esc(t('attClean')) + '</div>')
        : '<div class="empty">' + t('noDataYet') + '</div>') +
      '</section>' +

      '<section class="card stat"><h2>' + t('moodTitle') + '</h2>' +
      (mood
        ? '<div class="mood"><span class="mood-dot ' + moodCls + '"></span><span>' + mood + '</span></div>' +
          '<p class="mood-reason" dir="auto">' + esc(agg.latestComfortReason || '') + '</p>'
        : '<div class="empty">' + t('noDataYet') + '</div>') +
      '<div class="mood-split"><span>' + t('comfortSplit', { a: agg.comfort.comfortable, b: agg.comfort.neutral, c: agg.comfort.tired }) + '</span></div>' +
      '</section>' +

      '<section class="card stat"><h2>' + t('strengthsTitle') + '</h2>' +
      vocabList(agg.strengths, 'strengths', t('notEnough')) +
      '</section>' +

      '<section class="card stat"><h2>' + t('weaknessesTitle') + '</h2>' +
      vocabList(agg.weaknesses, 'weaknesses', t('noWeak')) +
      (advice ? '<div class="advice"><span>' + t('advicePrefix') + '</span><span dir="auto">' + esc(advice) + '</span></div>' : '') +
      '</section>' +

      '<section class="card stat"><h2>' + t('complaintsTitle') + '</h2>' +
      vocabList(agg.complaints, 'complaints', t('noComplaints')) +
      '</section>' +

      '</div>' +

      '<section class="card section" style="margin-top:14px">' +
      '<div class="section-head"><h2>' + t('sessionsTitle') + '</h2><span class="count">' + t('newestFirst') + '</span></div>' +
      sessions +
      '</section>' +

      '</main>';
  }

  window.ReportView = {
    report: report,
    student: student,
    reportText: reportText,
    cells: cells,
    setArchive: setArchive
  };
})();
