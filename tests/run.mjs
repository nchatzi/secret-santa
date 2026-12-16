// Run: node tests/run.mjs
// Never prints a Pairing: only pass/fail and counts.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const require = createRequire(import.meta.url);
const LinkCode = require('../site/link-code.js');
const DrawCore = require('../organizer/draw-core.js');
const families = { example: require('../organizer/family.example.js') };
if (existsSync(new URL('../organizer/family.js', import.meta.url))) families.real = require('../organizer/family.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('✓', name);
}

function permutations(arr) {
  if (arr.length <= 1) return [arr];
  return arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map(p => [x, ...p]));
}

test('link round-trips Greek names, budget and date', () => {
  const data = {
    giver: { nickname: 'Τάρανδος', name: 'Βασίλης' },
    recipient: { nickname: 'Ξωτικό', name: 'Άλκηστις' },
    budget: '10€', date: '2026-12-31'
  };
  const frag = LinkCode.encode('K7Q', data);
  assert.match(frag, /^d=K7Q&x=[A-Za-z0-9_-]+$/);
  for (const word of ['Άλκηστις', 'Βασίλης', 'Ξωτικό']) assert.ok(!decodeURIComponent(frag).includes(word));
  const out = LinkCode.decode('#' + frag);
  assert.deepEqual(out, { code: 'K7Q', ...data });
});

test('broken or tampered links decode to null', () => {
  assert.equal(LinkCode.decode(''), null);
  assert.equal(LinkCode.decode('#d=K7Q'), null);
  assert.equal(LinkCode.decode('#d=K7Q&x=!!!'), null);
  const frag = LinkCode.encode('K7Q', { giver: { nickname: 'a', name: 'b' }, recipient: { nickname: 'c', name: 'd' }, budget: '1', date: '2026-12-31' });
  assert.equal(LinkCode.decode(frag.replace('d=K7Q', 'd=ZZZ')), null);
});

for (const [label, family] of Object.entries(families)) {
  const ids = family.participants.map(p => p.id);
  const banned = DrawCore._bannedSet(family);
  const validPerms = permutations(ids).filter(p => DrawCore._isValid(ids, p, banned));

  test(`[${label}] a valid Draw exists (${validPerms.length} possible)`, () => {
    DrawCore.validateFamily(family);
    assert.ok(validPerms.length > 0);
  });

  test(`[${label}] every Draw respects Exclusions and covers all valid Draws`, () => {
    const seen = new Set();
    for (let i = 0; i < 20000; i++) {
      const m = DrawCore.drawPairings(family);
      const perm = ids.map(id => m.get(id));
      assert.equal(new Set(perm).size, ids.length, 'each Participant is a Recipient exactly once');
      assert.ok(DrawCore._isValid(ids, perm, banned));
      seen.add(perm.join(','));
    }
    assert.equal(seen.size, validPerms.length);
  });

  test(`[${label}] makeDraw yields one decodable Reveal Link per Giver, same Draw Code`, () => {
    const draw = DrawCore.makeDraw(family, LinkCode);
    assert.match(draw.code, /^[A-Z2-9]{3}$/);
    assert.equal(draw.links.length, ids.length);
    const recips = new Set();
    for (const link of draw.links) {
      assert.ok(link.url.startsWith(family.baseUrl + '#'));
      const r = LinkCode.decode(link.url.split('#')[1]);
      const giver = family.participants.find(p => p.id === link.giverId);
      assert.equal(r.code, draw.code);
      assert.equal(r.giver.name, giver.name);
      assert.notEqual(r.recipient.name, giver.name);
      assert.equal(r.budget, family.budget);
      recips.add(r.recipient.name);
    }
    assert.equal(recips.size, ids.length);
  });
}

console.log(`\n${passed} passed`);
