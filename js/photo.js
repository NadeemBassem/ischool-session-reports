/* photo.js — صورة الطالب: بتتصغّر وبتتعاد كتابتها قبل التخزين.
   الملف الأصلي مش بيتخزن، بس نسخة صغيرة (أقصى ضلع 240px) كـ data URL. */
(function () {
  'use strict';

  var MAX = 240;
  var QUALITY = 0.8;

  function isImage(file) {
    if (!file) return false;
    if (/^image\//i.test(file.type || '')) return true;
    if (!file.type && /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || '')) return true;
    return false;
  }

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  function dataUrlBytes(url) {
    var i = url.indexOf(',');
    if (i === -1) return 0;
    return Math.round((url.length - i - 1) * 3 / 4);
  }

  function process(file) {
    if (!isImage(file)) return Promise.reject(new Error('type'));
    return loadImage(file).then(function (img) {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (!w || !h) throw new Error('decode');
      var scale = Math.min(1, MAX / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * scale));
      var ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      var ctx = canvas.getContext('2d');
      if (ctx.imageSmoothingEnabled !== undefined) ctx.imageSmoothingEnabled = true;
      if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, cw, ch);

      var url = canvas.toDataURL('image/webp', QUALITY);
      if (url.indexOf('data:image/webp') !== 0) url = canvas.toDataURL('image/jpeg', QUALITY);
      if (url.indexOf('data:image/jpeg') !== 0 && url.indexOf('data:image/webp') !== 0) url = canvas.toDataURL('image/png');

      return { dataUrl: url, w: cw, h: ch, bytes: dataUrlBytes(url), at: Date.now() };
    });
  }

  window.Photo = { process: process, isImage: isImage, MAX: MAX };
})();
