/* ocr.js — قراءة لستة السيشن من صورة الداشبورد محليًا بمحرك Tesseract، من غير أي API ولا مفتاح */
(function () {
  'use strict';

  var LANGS = 'ara+eng';
  var workerPromise = null;

  var ID_RE = /(?:^|\s)[Ss5\u0665]\s*[-\u2013\u2014:\u060C]\s*(\d{4,7})/;
  var ID_BARE_RE = /(?:^|\s)(\d{5,7})(?:\s|$)/;
  var TIME_RE = /(\d{1,2}[:.]\d{2}\s*(?:AM|PM|am|pm|ص|م)?)/;
  var CODE_RE = /(?:^|\s)[Ll1I|]\s*(\d{1,3})\s*[:.\-]/;

  function clean(text) {
    return String(text || '')
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* أيقونة الكرة الأرضية جنب الاسم بتطلع @ أو . في آخر النص */
  function stripEdges(text) {
    return clean(text).replace(/^[@.\u00B7\u2022]+/, '').replace(/[@.\u00B7\u2022]+$/, '').replace(/\s+/g, ' ').trim();
  }

  function hasArabic(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }
  var LANG_RE = /\b(Arabic|English|عربي|عربى|انجليزي|إنجليزي|انجليزى)\b/gi;

  function base() { return new URL('vendor/tesseract/', document.baseURI).href; }

  function ensureWorker(onProgress) {
    if (workerPromise) return workerPromise;
    workerPromise = Tesseract.createWorker(LANGS, 1, {
      workerPath: base() + 'worker.min.js',
      corePath: base() + 'core/6-tesseract-core-simd.wasm.js',
      langPath: base() + 'lang',
      gzip: true,
      logger: function (m) {
        if (onProgress && m && m.status) onProgress(m);
      }
    });
    return workerPromise;
  }

  function toCanvas(file, maxSide) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || '')) { reject(new Error('notimage')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = maxSide || 2800;
        var longest = Math.max(img.width || 1, img.height || 1);
        var scale = Math.min(max / longest, longest < 1800 ? 2 : 1);
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
        canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
        resolve(canvas);
      };
      img.onerror = function () {
        try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
        reject(new Error('badimage'));
      };
      img.src = url;
    });
  }

  /* حدود الصفوف من خطوط الفصل في الصورة نفسها */
  function findSeparators(canvas) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var data = ctx.getImageData(0, 0, w, h).data;
    var hits = [];
    for (var y = 0; y < h; y++) {
      var count = 0, samples = 0;
      for (var x = 0; x < w; x += 2) {
        samples++;
        var i = (y * w + x) * 4;
        var r = data[i], g = data[i + 1], b = data[i + 2];
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (mx - mn <= 22 && mx >= 160 && mx <= 252) count++;
      }
      if (samples && count / samples >= 0.55) hits.push(y);
    }
    var groups = [];
    hits.forEach(function (y) {
      var last = groups[groups.length - 1];
      if (last && y - last[last.length - 1] <= 4) last.push(y);
      else groups.push([y]);
    });
    return groups.filter(function (g) { return g.length <= 6; })
      .map(function (g) { return Math.round((g[0] + g[g.length - 1]) / 2); });
  }

  function wordsOf(data) {
    var out = [];
    function push(w) {
      if (!w || !w.text || !String(w.text).trim()) return;
      var b = w.bbox || {};
      if (typeof b.x0 !== 'number') return;
      out.push({
        text: String(w.text).trim(),
        conf: typeof w.confidence === 'number' ? w.confidence : 0,
        x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1
      });
    }
    if (data.blocks && data.blocks.length) {
      data.blocks.forEach(function (blk) {
        (blk.paragraphs || []).forEach(function (p) {
          (p.lines || []).forEach(function (ln) {
            (ln.words || []).forEach(push);
          });
        });
      });
    } else if (data.words && data.words.length) {
      data.words.forEach(push);
    }
    return out;
  }

  function groupLines(words) {
    var sorted = words.slice().sort(function (a, b) { return (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2; });
    var lines = [];
    sorted.forEach(function (w) {
      var cy = (w.y0 + w.y1) / 2;
      var hgt = Math.max(6, w.y1 - w.y0);
      var line = null;
      for (var i = lines.length - 1; i >= 0 && i >= lines.length - 5; i--) {
        var l = lines[i];
        if (Math.abs((l.y0 + l.y1) / 2 - cy) <= Math.max(hgt, l.y1 - l.y0) * 0.6) { line = l; break; }
      }
      if (!line) { line = { y0: w.y0, y1: w.y1, words: [] }; lines.push(line); }
      line.words.push(w);
      line.y0 = Math.min(line.y0, w.y0);
      line.y1 = Math.max(line.y1, w.y1);
    });
    lines.sort(function (a, b) { return a.y0 - b.y0; });
    lines.forEach(function (l) {
      l.words.sort(function (a, b) { return a.x0 - b.x0; });
    });
    return lines;
  }

  function lineText(line) {
    var raw = line.words.map(function (w) { return w.text; }).join(' ');
    var words = line.words.slice();
    if (hasArabic(raw)) words.reverse();
    return clean(words.map(function (w) { return w.text; }).join(' '));
  }

  function avgConf(lines) {
    var sum = 0, n = 0;
    lines.forEach(function (l) {
      l.words.forEach(function (w) { sum += w.conf; n += 1; });
    });
    return n ? sum / n : 0;
  }

  function buildRow(lines) {
    var texts = lines.map(lineText).filter(Boolean);
    if (!texts.length) return null;

    var joined = clean(texts.join(' | '));
    var idMatch = joined.match(ID_RE);
    var bareMatch = !idMatch && joined.match(ID_BARE_RE);
    var sid = idMatch ? 'S-' + idMatch[1] : (bareMatch ? 'S-' + bareMatch[1] : '');
    var idPartial = !idMatch && !!bareMatch;
    var time = (joined.match(TIME_RE) || [])[1] || '';
    var codeMatch = joined.match(CODE_RE);
    var code = codeMatch ? 'L' + codeMatch[1] : '';

    /* سطر قصير فوق عنوان الدرس = هيدر الصفحة، مش اسم طالب */
    if (texts.length >= 3 && texts[0].indexOf(':') === -1 && texts[0].split(' ').filter(Boolean).length <= 3 &&
        (texts[1].indexOf(':') > -1 || CODE_RE.test(texts[1]))) {
      texts.shift();
    }

    /* السطر اللي فيه عنوان الدرس (نقطتين أو كود الدرس) بيتشال من الاسم */
    var nameLines = texts.slice();
    var lessonTitle = '';
    for (var i = 0; i < nameLines.length; i++) {
      if (nameLines[i].indexOf(':') > -1 || CODE_RE.test(nameLines[i])) {
        lessonTitle = clean(nameLines[i])
          .replace(/^[\s]*[Ll1I|]?\s*\d{1,3}\s*[:.\-]\s*/, '')
          .replace(/^[\s:\-\u2013]+/, '')
          .trim();
        nameLines.splice(i, 1);
        break;
      }
    }

    var name = stripEdges(nameLines.join(' '))
      .replace(new RegExp(ID_RE.source, 'g'), ' ')
      .replace(ID_BARE_RE, ' ')
      .replace(TIME_RE, ' ')
      .replace(LANG_RE, ' ')
      .replace(new RegExp(CODE_RE.source, 'g'), ' ')
      .replace(/[|:]/g, ' ')
      .split(' ')
      .filter(function (tok) { return /[A-Za-z\u0600-\u06FF]/.test(tok) || /[Ss5]\s*[-\u2013]/.test(tok); })
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    name = stripEdges(name.replace(/@/g, ' '));
    var combined = stripEdges([name, sid].filter(Boolean).join(' '));

    var conf = avgConf(lines);
    var reasons = [];
    if (!sid) reasons.push('مفيش ID مقروء');
    else if (idPartial) reasons.push('الـID من غير حرف S');
    if (name.length < 2) reasons.push('الاسم مش واضح');
    if (conf && conf < 60) reasons.push('قراءة ضعيفة');

    return {
      lessonCode: code,
      lessonTitle: lessonTitle,
      studentName: combined || name,
      nameOnly: name,
      studentId: sid,
      language: hasArabic(name) ? 'Arabic' : 'English',
      time: time,
      unsure: reasons.length > 0,
      unsureReason: reasons.join(' · '),
      confidence: Math.round(conf)
    };
  }

  /* الهيدر فوق اللستة: صف قصير من غير ID وفوق صفوف فيها IDs */
  function dropHeader(rows) {
    if (rows.length > 2 && !rows[0].studentId && rows[1].studentId &&
        rows[0].studentName.split(' ').filter(Boolean).length <= 3) {
      rows.shift();
    }
    return rows;
  }

  function rowsFromData(data, canvas) {
    var words = wordsOf(data);
    if (!words.length) return [];
    var lines = groupLines(words);
    var seps = findSeparators(canvas);
    var grouped = [];

    if (seps.length) {
      var edges = [0].concat(seps).concat([canvas.height]);
      var bands = [];
      for (var i = 0; i < edges.length - 1; i++) {
        var top = edges[i], bottom = edges[i + 1];
        if (bottom - top >= 30) bands.push({ top: top, bottom: bottom, lines: [] });
      }
      lines.forEach(function (l) {
        var cy = (l.y0 + l.y1) / 2;
        for (var k = 0; k < bands.length; k++) {
          if (cy >= bands[k].top && cy < bands[k].bottom) { bands[k].lines.push(l); break; }
        }
      });
      grouped = bands.filter(function (b) { return b.lines.length; });
    } else {
      var heights = lines.map(function (l) { return l.y1 - l.y0; }).sort(function (a, b) { return a - b; });
      var med = heights.length ? heights[Math.floor(heights.length / 2)] : 20;
      lines.forEach(function (l) {
        var last = grouped[grouped.length - 1];
        if (last && l.y0 - last.bottom <= med * 1.2) {
          last.lines.push(l);
          last.bottom = l.y1;
        } else {
          grouped.push({ top: l.y0, bottom: l.y1, lines: [l] });
        }
      });
    }

    var rows = [];
    grouped.forEach(function (g) {
      var row = buildRow(g.lines);
      if (row && (row.studentName || row.studentId)) rows.push(row);
    });

    return dropHeader(rows);
  }

  function scaleCanvas(canvas, factor) {
    var out = document.createElement('canvas');
    out.width = Math.round(canvas.width * factor);
    out.height = Math.round(canvas.height * factor);
    var ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0, out.width, out.height);
    return out;
  }

  function cropCanvas(canvas, top, bottom) {
    var h = Math.max(1, bottom - top);
    var out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = h;
    var ctx = out.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, top, canvas.width, h, 0, 0, canvas.width, h);
    return out;
  }

  /* قراءة كل صف لوحده: أدق بكتير على النص العربي من قراءة الصفحة كلها */
  async function rowsByBand(canvas, worker, onProgress) {
    var seps = findSeparators(canvas);
    if (!seps.length) return null;
    var edges = [0].concat(seps).concat([canvas.height]);
    var bands = [];
    for (var i = 0; i < edges.length - 1; i++) {
      if (edges[i + 1] - edges[i] >= 30) bands.push([edges[i], edges[i + 1]]);
    }
    if (!bands.length) return null;

    var rows = [];
    for (var b = 0; b < bands.length; b++) {
      if (onProgress) onProgress({ status: 'recognizing text', progress: (b + 1) / bands.length });
      var crop = cropCanvas(canvas, bands[b][0], bands[b][1]);
      var res = await worker.recognize(crop, {}, { blocks: true, text: false, hocr: false, tsv: false });
      var lines = groupLines(wordsOf(res.data || {}));
      if (!lines.length) continue;
      var row = buildRow(lines);
      if (row && (!row.studentName || row.studentName.length < 2)) {
        try {
          var big = scaleCanvas(crop, 1.7);
          var res2 = await worker.recognize(big, {}, { blocks: true, text: false, hocr: false, tsv: false });
          var lines2 = groupLines(wordsOf(res2.data || {}));
          var row2 = buildRow(lines2);
          if (row2 && row2.studentName && row2.studentName.length >= (row.studentName || '').length) {
            row = {
              lessonCode: row.lessonCode || row2.lessonCode,
              lessonTitle: row.lessonTitle || row2.lessonTitle,
              studentName: row2.studentName,
              studentId: row.studentId || row2.studentId,
              language: row2.language,
              time: row.time || row2.time,
              confidence: Math.max(row.confidence || 0, row2.confidence || 0)
            };
            var why = [];
            if (!row.studentId) why.push('مفيش ID مقروء');
            if (row.studentName.length < 2) why.push('الاسم مش واضح');
            if (row.confidence && row.confidence < 60) why.push('قراءة ضعيفة');
            row.unsure = why.length > 0;
            row.unsureReason = why.join(' · ');
          }
        } catch (e) { /* سيب القراءة الأولى */ }
      }
      if (row && (row.studentName || row.studentId)) rows.push(row);
    }
    return rows;
  }

  async function extract(file, onProgress) {
    if (!window.Tesseract) throw new Error('no-engine');
    var canvas = await toCanvas(file, 2800);
    var worker = await ensureWorker(onProgress);

    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    var banded = null;
    try { banded = await rowsByBand(canvas, worker, onProgress); } catch (e) { banded = null; }
    await worker.setParameters({ tessedit_pageseg_mode: '3' });
    if (banded && banded.length) return dropHeader(banded);

    if (onProgress) onProgress({ status: 'recognizing text', progress: 0 });
    var res = await worker.recognize(canvas, {}, { blocks: true, text: false, hocr: false, tsv: false });
    return dropHeader(rowsFromData(res.data || {}, canvas));
  }

  async function extractMany(files, onProgress) {
    var all = [];
    for (var i = 0; i < files.length; i++) {
      var rows = await extract(files[i], function (m) {
        if (onProgress) onProgress(m, i, files.length);
      });
      all = all.concat(rows);
    }
    return all;
  }

  window.OCR = {
    extract: extract,
    extractMany: extractMany,
    rowsFromData: rowsFromData,
    _findSeparators: findSeparators,
    _groupLines: groupLines
  };
})();
