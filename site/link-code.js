/*
 * Reveal Link payload: encode/decode.
 * Scrambled, NOT encrypted: whoever holds a link can open it (see docs/adr/0001).
 * The scrambling only keeps the Recipient from being readable by eye in the URL.
 * Classic script (works from file:// and in Node via module.exports).
 */
(function (root) {
  'use strict';

  var KEY = 'μελομακάρονα-και-κουραμπιέδες';

  function utf8(s) { return new TextEncoder().encode(s); }

  function scramble(bytes, code) {
    var k = utf8(KEY + '|' + code);
    var out = new Uint8Array(bytes.length);
    for (var i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ k[(i * 7 + 3) % k.length] ^ ((i * 31 + 17) & 0xff);
    }
    return out;
  }

  function toB64url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromB64url(str) {
    var s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /** @returns the URL fragment (without '#') for one Reveal Link. */
  function encode(code, data) {
    var json = JSON.stringify({
      v: 1,
      g: [data.giver.nickname, data.giver.name],
      r: [data.recipient.nickname, data.recipient.name],
      b: data.budget,
      t: data.date
    });
    return 'd=' + encodeURIComponent(code) + '&x=' + toB64url(scramble(utf8(json), code));
  }

  /** @returns the decoded Reveal, or null if the link is broken. */
  function decode(fragment) {
    try {
      var params = new URLSearchParams(String(fragment || '').replace(/^#/, ''));
      var code = params.get('d');
      var x = params.get('x');
      if (!code || !x) return null;
      var obj = JSON.parse(new TextDecoder().decode(scramble(fromB64url(x), code)));
      if (!obj || obj.v !== 1) return null;
      return {
        code: code,
        giver: { nickname: obj.g[0], name: obj.g[1] },
        recipient: { nickname: obj.r[0], name: obj.r[1] },
        budget: obj.b,
        date: obj.t
      };
    } catch (e) {
      return null;
    }
  }

  var api = { encode: encode, decode: decode };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LinkCode = api;
})(this);
