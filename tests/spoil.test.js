// Spoiling: given what they haven't earned, again and again, they take it for granted; holding a line undoes it.
const test = require('node:test'), assert = require('node:assert/strict');
const World = require('../js/world.js'), Lines = require('../js/lines.js');
const T0 = Date.UTC(2026, 0, 5, 10, 0), MIN = 60e3, HOUR = 3600e3;
const make = seed => {
  const S = World.create({ now: T0, tz: 0, seed: seed == null ? 5 : seed, title: 'Sir',
    sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
    rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }, { type: 'treats' }] });
  World.tick(S, T0); Object.assign(S.rel, { defiance: 0.05, resentment: 0 }); return S;
};
const caught = (S, type) => World.force(S, 'breach', { type: type || 'manners', how: 'caught' })[0].breach;

test('praise with nothing to praise spoils them, more so straight after the last; earned praise doesn’t; spoilt, it means less and gets a flat thanks', () => {
  const S = make(); let t = S.clock.t;
  S.needs.attention = 0.3; const first = World.care(S, 'praise', t); assert.ok(World.spoilt(S) > 0, 'unearned');
  const a = World.spoilt(S); World.care(S, 'praise', t + 30 * MIN); assert.ok(World.spoilt(S) - a > 0.05, 'again, straight after: more');
  assert.ok(a < 0.02, 'now and then, barely');
  // (earned: a consequence served, or a rule kept, in the last two hours)
  const E = make(); const b = caught(E); World.consequence(E, [b], 'warning', {}, E.clock.t); const e0 = World.spoilt(E);
  World.care(E, 'praise', E.clock.t + MIN); assert.equal(World.spoilt(E), e0, 'earned');
  // (praise after praise: past the point it shows, said once; then a flat thanks, and less of what it gives)
  for (let i = 0; i < 12 && !S.flags.spoilNoted; i++) { t += 50 * MIN; World.tick(S, t); World.care(S, 'praise', t); }
  assert.ok(S.flags.spoilNoted); assert.equal(S.flags.spoilNews, 'now'); assert.ok(S.memory.log.some(x => x.type === 'spoilt'));
  t += 3 * HOUR; World.tick(S, t); S.needs.attention = 0.3;
  const flat = World.care(S, 'praise', t); assert.ok(Lines.SUB.any.care_praiseSpoilt.includes(flat.text), flat.text);
  assert.ok(flat.effect < first.effect, `${flat.effect} < ${first.effect}`);
});

test('holding a line undoes it: a consequence carried out, a treat said no to, done as told; and it fades over a few days', () => {
  const S = make(); S.flags.spoil = 0.5; S.flags.spoilNoted = true;
  const b = caught(S); const r = World.consequence(S, [b], 'lines', { lines: 10 }, S.clock.t);
  assert.ok(!r.refused); assert.ok(Math.abs(World.spoilt(S) - 0.45) < 1e-9, `${World.spoilt(S)}`);
  // (a treat, asked for: yes spoils, no holds)
  const ask = () => { S.pending.push({ id: 'pt' + S.pending.length, kind: 'request', what: 'treat', t: S.clock.t }); return S.pending[S.pending.length - 1].id; };
  const s0 = World.spoilt(S); World.answer(S, ask(), true, S.clock.t); assert.ok(World.spoilt(S) > s0);
  const s1 = World.spoilt(S); World.answer(S, ask(), false, S.clock.t); assert.ok(World.spoilt(S) < s1);
  // (left be: it fades, and once it's back under a fifth, it's over)
  const s2 = World.spoilt(S); World.advance(S, S.clock.t + 3 * 24 * HOUR, { present: false });
  assert.ok(World.spoilt(S) < s2 * 0.4, `${World.spoilt(S)} from ${s2}`); assert.ok(!S.flags.spoilNoted); assert.equal(S.flags.spoilNews, 'over');
});

test('a second warning for the same thing within two days, with nothing behind the first, spoils; something stronger in between, and it doesn’t; let off again and again, the same', () => {
  const S = make(); let t = S.clock.t;
  World.consequence(S, [caught(S)], 'warning', {}, t); assert.equal(World.spoilt(S), 0, 'once is a warning');
  t += 3 * HOUR; World.tick(S, t); World.consequence(S, [caught(S)], 'warning', {}, t);
  assert.ok(World.spoilt(S) >= 0.049); assert.equal(S.flags.hollowWarning, t);
  // (lines in between: the next warning has something behind it)
  const C = make(); let u = C.clock.t;
  World.consequence(C, [caught(C)], 'warning', {}, u); u += HOUR; World.tick(C, u); World.consequence(C, [caught(C)], 'lines', { lines: 10 }, u);
  u += 2 * HOUR; World.tick(C, u); const c0 = World.spoilt(C); World.consequence(C, [caught(C)], 'warning', {}, u); assert.equal(World.spoilt(C), c0);
  // (let off: once is grace; again within two days, it spoils)
  const L = make(); World.letGo(L, caught(L), L.clock.t); assert.equal(World.spoilt(L), 0);
  World.letGo(L, caught(L), L.clock.t + HOUR); assert.ok(World.spoilt(L) > 0);
});

test('spoilt, they brat more and sulk over nothing; attention rewards a sulk like that, not giving in holds the line', () => {
  const S = make(); const p0 = World.pressure(S); S.flags.spoil = 0.6; assert.ok(World.pressure(S) > p0 + 0.1);
  // (a sulk over nothing: their needs met, nothing to resent)
  S.needs.attention = 0.8; const ev = World.force(S, 'brat', { act: 'sulk' }); const p = S.pending.find(x => x.kind === 'brat' && x.act === 'sulk');
  assert.ok(p.idle); assert.ok(Lines.SUB.any.sulk_spoilt.includes(ev.find(e => e.type === 'brat').text));
  const s0 = World.spoilt(S); World.handleBrat(S, p.id, 'attention', S.clock.t); assert.ok(World.spoilt(S) > s0, 'rewarded');
  World.force(S, 'brat', { act: 'sulk' }); const q = S.pending.find(x => x.kind === 'brat' && x.act === 'sulk'); const r0 = S.rel.resentment, s1 = World.spoilt(S);
  World.handleBrat(S, q.id, 'ignore', S.clock.t); assert.ok(World.spoilt(S) < s1, 'held'); assert.ok(S.rel.resentment - r0 < 0.03, 'not held against you as much');
  // (a sulk with something behind it, answered: no spoiling)
  const N = make(); N.needs.attention = 0.1; World.force(N, 'brat', { act: 'sulk' }); const n = N.pending.find(x => x.kind === 'brat' && x.act === 'sulk');
  assert.ok(!n.idle); World.handleBrat(N, n.id, 'attention', N.clock.t); assert.equal(World.spoilt(N), 0);
});

test('sent to bed, five more minutes: given spoils them a little; not, and they go now', () => {
  const S = make(); S.activity = { kind: 'idle', since: S.clock.t, until: S.clock.t + 10 * MIN };
  World.bedLater(S, true, S.clock.t); assert.ok(World.spoilt(S) > 0);
  const s = World.spoilt(S), r = World.bedLater(S, false, S.clock.t); assert.ok(World.spoilt(S) < s); assert.equal(S.activity.until, S.clock.t); assert.ok(r.text);
});
