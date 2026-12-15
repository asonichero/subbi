// Lines not always done as they should be (js/world.js linesOutcome, linesStep, checkLines): likelier unwatched and the worse they are;
// handed over to be checked; taken, or done again; unchecked, taken.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js');
const { HOUR, MIN } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, style) => World.create({
  now: T0, tz: 0, seed: seed || 5, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: style || 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '23:00' } }, { type: 'manners' }],
});
// (lines for back-talk, written out watched or not; what comes of it)
function lines(seed, rel, present, style) {
  const S = make(seed, style); S.needs.fed = 1; World.advance(S, T0 + 2 * HOUR); S.activity = { kind: 'idle', since: S.clock.t }; S.flags.sulkUntil = 0;
  Object.assign(S.rel, rel);
  const r = S.rules.find(x => x.type === 'manners'); S.breaches.push({ id: 'bl', rule: r.id, type: r.type, t: S.clock.t, how: 'caught', status: 'known', knownAt: S.clock.t });
  const c = World.consequence(S, ['bl'], 'lines', { count: 30 }, S.clock.t);
  if (c.refused) return { refused: true };
  Object.assign(S.rel, rel);
  const ev = World.advance(S, c.until + MIN, { present });
  return { S, quit: ev.find(e => e.type === 'linesQuit'), served: ev.find(e => e.type === 'served'), p: S.pending.find(x => x.kind === 'lines') };
}
const tally = (rel, present, style) => { const n = { done: 0, bad: 0, quit: 0 }; for (let s = 1; s <= 40; s++) { const o = lines(s, rel, present, style); if (o.refused) continue; if (o.quit) n.quit++; else if (o.p.how === 'done') n.done++; else n.bad++; } return n; };

test('sour and wilful, unwatched: lines fall short or are given up; watched, much less; good, hardly ever', () => {
  const sour = { resentment: 0.35, defiance: 0.55, compliance: 0, submission: 0.3 }, good = { resentment: 0, defiance: 0.1, compliance: 0.8, submission: 0.8 };
  const alone = tally(sour, false), watched = tally(sour, true), well = tally(good, false);
  assert.ok(alone.bad + alone.quit >= 12, `alone ${JSON.stringify(alone)}`);
  assert.ok(watched.bad + watched.quit < (alone.bad + alone.quit) / 2, `watched ${JSON.stringify(watched)} vs ${JSON.stringify(alone)}`);
  assert.ok(well.bad + well.quit <= 3, `good ${JSON.stringify(well)}`);
});

test('given up partway: refusing a consequence, on the list; the rest written, counted', () => {
  let q = null;
  for (let s = 1; s <= 60 && !q; s++) { const o = lines(s, { resentment: 0.5, defiance: 0.7, compliance: 0, submission: 0.2 }, false); if (o.quit) q = o; }
  assert.ok(q, 'someone gave up');
  assert.ok(q.quit.written < q.quit.count && q.quit.text);
  const b = q.S.breaches.find(x => x.id === q.quit.breach); assert.equal(b.rule, 'defied'); assert.equal(b.status, 'known');
  assert.equal(q.S.activity.kind, 'idle'); assert.ok(!q.S.pending.some(x => x.kind === 'aftercare' || x.kind === 'lines'), 'no aftercare for lines given up');
});

test('checked: taken, aftercare next (let slide, they learn it); again, properly, and they do them again; unchecked an hour, taken', () => {
  let bad = null;
  for (let s = 1; s <= 60 && !bad; s++) { const o = lines(s, { resentment: 0.3, defiance: 0.5, compliance: 0, submission: 0.3 }, false); if (o.p && o.p.how !== 'done') bad = o; }
  assert.ok(bad, 'a page not right'); const { S, p } = bad;
  assert.ok(['short', 'sloppy', 'wrong'].includes(p.how) && p.count === 30 && p.after);
  if (p.how === 'short') assert.ok(p.written < 30); else assert.equal(p.written, 30);
  assert.equal(World.checkLines(S, p.id, 'again', S.clock.t + 1000).ok, true);
  const again = S.activity; assert.ok(again.kind === 'lines' || S.breaches.some(b => b.rule === 'defied'));
  if (again.kind === 'lines') { assert.ok(again.again && again.count === 30); }
  // (taken: aftercare next, and compliance a little down for a page not right)
  const T = lines(7, { resentment: 0, defiance: 0.1, compliance: 0.8, submission: 0.8 }, true);
  assert.equal(T.p.how, 'done'); assert.equal(World.checkLines(T.S, T.p.id, 'again', T.S.clock.t).ok, false, 'not again, when they’re right');
  const tk = World.checkLines(T.S, T.p.id, 'accept', T.S.clock.t); assert.ok(tk.taken && tk.text);
  assert.ok(T.S.pending.some(x => x.kind === 'aftercare') && !T.S.pending.some(x => x.kind === 'lines'));
  const U = lines(7, { resentment: 0, defiance: 0.1, compliance: 0.8, submission: 0.8 }, true);
  World.advance(U.S, U.S.clock.t + World.LINES_CHECK + 10 * MIN, { present: true });
  assert.ok(U.S.pending.some(x => x.kind === 'aftercare') && !U.S.pending.some(x => x.kind === 'lines'), 'unchecked: taken');
});
