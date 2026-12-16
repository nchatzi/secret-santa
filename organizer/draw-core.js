/*
 * The Draw: assigns every Giver exactly one Recipient, respecting Exclusions.
 * Uniform over all valid Draws (rejection sampling on random permutations).
 * Classic script (works from file:// and in Node via module.exports).
 */
(function (root) {
  'use strict';

  var CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function randomInt(n) {
    var buf = new Uint32Array(1);
    var limit = Math.floor(0x100000000 / n) * n;
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = randomInt(i + 1);
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function validateFamily(family) {
    var ids = family.participants.map(function (p) { return p.id; });
    var known = new Set(ids);
    if (known.size !== ids.length) throw new Error('Duplicate participant id');
    if (ids.length < 3) throw new Error('Need at least 3 participants');
    family.exclusions.forEach(function (pair) {
      if (!known.has(pair[0]) || !known.has(pair[1])) throw new Error('Unknown id in exclusion: ' + pair.join(' -> '));
    });
    family.participants.forEach(function (p) {
      if (p.helper && !known.has(p.helper)) throw new Error('Unknown helper: ' + p.helper);
    });
    if (!known.has(family.organizer)) throw new Error('Unknown organizer: ' + family.organizer);
  }

  function bannedSet(family) {
    return new Set(family.exclusions.map(function (p) { return p[0] + '>' + p[1]; }));
  }

  function isValid(ids, perm, banned) {
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] === perm[i] || banned.has(ids[i] + '>' + perm[i])) return false;
    }
    return true;
  }

  /** @returns Map giverId -> recipientId */
  function drawPairings(family) {
    validateFamily(family);
    var ids = family.participants.map(function (p) { return p.id; });
    var banned = bannedSet(family);
    for (var attempt = 0; attempt < 200000; attempt++) {
      var perm = shuffle(ids.slice());
      if (isValid(ids, perm, banned)) {
        var m = new Map();
        ids.forEach(function (g, i) { m.set(g, perm[i]); });
        return m;
      }
    }
    throw new Error('No valid Draw exists with these Exclusions');
  }

  function newDrawCode() {
    var s = '';
    for (var i = 0; i < 3; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
    return s;
  }

  /** Runs a Draw and returns one Reveal Link per Giver. Never exposes Recipients. */
  function makeDraw(family, LinkCode) {
    var pairings = drawPairings(family);
    var code = newDrawCode();
    var byId = new Map(family.participants.map(function (p) { return [p.id, p]; }));
    var links = family.participants.map(function (giver) {
      var recipient = byId.get(pairings.get(giver.id));
      var fragment = LinkCode.encode(code, {
        giver: { nickname: giver.nickname, name: giver.name },
        recipient: { nickname: recipient.nickname, name: recipient.name },
        budget: family.budget,
        date: family.exchangeDate
      });
      return { giverId: giver.id, url: family.baseUrl + '#' + fragment };
    });
    return { code: code, createdAt: new Date().toISOString(), links: links };
  }

  var api = {
    validateFamily: validateFamily,
    drawPairings: drawPairings,
    newDrawCode: newDrawCode,
    makeDraw: makeDraw,
    _isValid: isValid,
    _bannedSet: bannedSet
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DrawCore = api;
})(this);
