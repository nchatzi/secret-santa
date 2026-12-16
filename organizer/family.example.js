/*
 * Example family. Copy to family.js (gitignored) and fill in the real one.
 */
(function (root) {
  'use strict';
  var FAMILY = {
    baseUrl: 'https://example.github.io/secret-santa/',
    budget: '10€',
    exchangeDate: '2026-12-31',
    organizer: 'a',
    participants: [
      { id: 'a', nickname: 'Ξωτικό',        name: 'Άλκηστις' },
      { id: 'b', nickname: 'Τάρανδος',      name: 'Βασίλης' },
      { id: 'c', nickname: 'Χιονάνθρωπος',  name: 'Γιάννης' },
      { id: 'd', nickname: 'Μπισκοτάκι',    name: 'Δανάη', helper: 'c' }
    ],
    exclusions: [
      ['d', 'c']
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = FAMILY;
  else root.FAMILY = FAMILY;
})(this);
