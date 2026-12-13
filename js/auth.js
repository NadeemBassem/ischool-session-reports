/* auth.js — كلمة سر التوتر: بتتخزن كهاش بس، ومبتتبعتش لأي مكان.
   PBKDF2 من WebCrypto لو المتصفح بيسمح، وإلا سلسلة SHA-256 بنفس الملح. */
(function () {
  'use strict';

  var PBKDF2_ITER = 150000;
  var CHAIN_ITER = 20000;
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256(msg) {
    var l = msg.length;
    var total = Math.ceil((l + 9) / 64) * 64;
    var buf = new Uint8Array(total);
    buf.set(msg, 0);
    buf[l] = 0x80;
    var dv = new DataView(buf.buffer);
    var bitLen = l * 8;
    dv.setUint32(total - 8, Math.floor(bitLen / 4294967296), false);
    dv.setUint32(total - 4, bitLen >>> 0, false);

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    for (var i = 0; i < total; i += 64) {
      for (var t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false);
      for (t = 16; t < 64; t++) {
        var a15 = w[t - 15], a2 = w[t - 2];
        var s0 = rotr(a15, 7) ^ rotr(a15, 18) ^ (a15 >>> 3);
        var s1 = rotr(a2, 17) ^ rotr(a2, 19) ^ (a2 >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32);
    var odv = new DataView(out.buffer);
    for (i = 0; i < 8; i++) odv.setUint32(i * 4, H[i] >>> 0, false);
    return out;
  }

  function utf8(s) { return new TextEncoder().encode(String(s)); }

  function toB64(u8) {
    var s = '';
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s);
  }

  function fromB64(b64) {
    var s = atob(String(b64 || ''));
    var u8 = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  }

  function randomBytes(n) {
    var a = new Uint8Array(n);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
    else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return a;
  }

  function hasSubtle() {
    return !!(window.crypto && window.crypto.subtle && window.crypto.subtle.importKey && window.crypto.subtle.deriveBits);
  }

  async function pbkdf2(pw, salt, iters) {
    var key = await window.crypto.subtle.importKey('raw', utf8(pw), { name: 'PBKDF2' }, false, ['deriveBits']);
    var bits = await window.crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt, iterations: iters, hash: 'SHA-256' }, key, 256
    );
    return new Uint8Array(bits);
  }

  function chain(pw, salt, iters) {
    var pwBytes = utf8(pw);
    var seed = new Uint8Array(salt.length + pwBytes.length);
    seed.set(salt, 0);
    seed.set(pwBytes, salt.length);
    var out = sha256(seed);
    for (var i = 1; i < iters; i++) {
      var buf = new Uint8Array(salt.length + out.length);
      buf.set(salt, 0);
      buf.set(out, salt.length);
      out = sha256(buf);
    }
    return out;
  }

  function derive(pw, salt, iters, algo) {
    if (algo === 'pbkdf2' && hasSubtle()) {
      return pbkdf2(pw, salt, iters).catch(function () { return chain(pw, salt, CHAIN_ITER); });
    }
    return Promise.resolve(chain(pw, salt, iters));
  }

  function create(pw) {
    var salt = randomBytes(16);
    var algo = hasSubtle() ? 'pbkdf2' : 'sha256-chain';
    var iters = algo === 'pbkdf2' ? PBKDF2_ITER : CHAIN_ITER;
    return derive(pw, salt, iters, algo).then(function (hash) {
      return { algo: algo, iters: iters, salt: toB64(salt), hash: toB64(hash), at: Date.now() };
    });
  }

  function verify(pw, rec) {
    if (!rec || !rec.salt || !rec.hash) return Promise.resolve(false);
    var algo = rec.algo === 'pbkdf2' ? 'pbkdf2' : 'sha256-chain';
    var iters = Number(rec.iters) || (algo === 'pbkdf2' ? PBKDF2_ITER : CHAIN_ITER);
    return derive(String(pw == null ? '' : pw), fromB64(rec.salt), iters, algo).then(function (got) {
      return toB64(got) === rec.hash;
    });
  }

  window.Auth = {
    create: create,
    verify: verify,
    hasSubtle: hasSubtle,
    _sha256: sha256,
    _toB64: toB64
  };
})();
