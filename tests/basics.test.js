// The small pieces: the seeded RNG, the sub's profile (adults only; their word; their terms), needs, memory and the rules.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const Rng = require('../js/rng.js'), Sub = require('../js/sub.js'), Needs = require('../js/needs.js'), Memory = require('../js/memory.js'), Rules = require('../js/rules.js');
const make = o => Sub.create(Object.assign({ name: 'Robin', age: 25, word: 'Lantern', style: 'overt', pronouns: 'she' }, o), Rng.create(3));

test('the RNG: the same seed gives the same numbers, and its state resumes where it left off', () => {
  const a = Rng.create(42), b = Rng.create(42);
  const xs = Array.from({ length: 20 }, () => a.next()), ys = Array.from({ length: 20 }, () => b.next());
  assert.deepEqual(xs, ys); assert.ok(xs.every(x => x >= 0 && x < 1));
  const c = Rng.create(1); c.state = a.state; assert.equal(c.next(), a.next());
  const r = Rng.create(9), n = { x: 0, y: 0 }; for (let i = 0; i < 2000; i++) n[r.weighted([['x', 3], ['y', 1]])]++;
  assert.ok(n.x > 2.4 * n.y && n.x < 3.6 * n.y, 'in proportion to the weights');
  assert.equal(r.weighted([['x', 0]]), null);
  for (let i = 0; i < 100; i++) { const k = r.int(2, 5); assert.ok(k >= 2 && k <= 5 && Number.isInteger(k)); }
});

test('a sub must be an adult, with a name and a word of their own', () => {
  assert.throws(() => make({ age: 17 }), /adult/); assert.throws(() => make({ age: 'eighteen' }), /adult/); assert.throws(() => make({ age: undefined }), /adult/);
  assert.equal(make({ age: 18 }).age, 18);
  assert.throws(() => make({ name: '  ' }), /name/); assert.throws(() => make({ word: '' }), /safeword/); assert.throws(() => make({ word: 'robin' }), /name/);
});

test('each style gives Thorn’s numbers for the one it’s after, and the creator can choose any gender and pronouns', () => {
  const rose = make({ style: 'repetition' }), niamh = make({ style: 'overt' }), sas = make({ style: 'charm' }), beth = make({ style: 'control' });
  assert.deepEqual(rose.meters, { wilfulness: 0.3, compliance: 0.45, mindfulness: 0.3 }); assert.equal(niamh.resist.overt, 0.6);
  assert.equal(sas.resist.covert, 0.5); assert.equal(beth.meters.mindfulness, 0.65);
  const he = make({ pronouns: 'he', body: 'm' }), they = make({ pronouns: 'they' });
  assert.equal(he.body, 'm'); assert.equal(Sub.pronouns(he).them, 'him'); assert.equal(Sub.pronouns(they).is, 'are');
  assert.equal(make({ pronouns: 'nonsense' }).pronouns, 'they', 'unknown pronouns: they');
});

test('their terms: a warning always, the hand with any spanking, and nothing they didn’t agree to', () => {
  const p = make({ limits: { consequences: ['lines', 'spanking'], implements: ['belt'] } });
  assert.deepEqual(p.limits.consequences, ['warning', 'lines', 'spanking']); assert.deepEqual(p.limits.implements, ['hand', 'belt']);
  assert.ok(Sub.allows(p, 'spanking', 'belt')); assert.ok(!Sub.allows(p, 'spanking', 'paddle')); assert.ok(!Sub.allows(p, 'corner'));
  const q = make({ limits: { consequences: ['corner'] } }); assert.deepEqual(q.limits.implements, [], 'no spanking, no implements');
  assert.deepEqual(make().limits.implements, ['hand', 'hairbrush'], 'the paddle and the belt aren’t agreed to at first');
});

test('everyone’s feelings can grow; how readily is theirs', () => {
  for (const k of ['slowly', 'usual', 'easily']) assert.ok(make({ feelings: k }).feelings.rate > 0);
  assert.ok(make({ feelings: 0 }).feelings.rate >= 0.5, 'never nothing');
});

test('grow is Thorn’s: trust most, feelings slower, submission from what they took to heart; resentment holds it back; the word builds only trust', () => {
  const p = make(), rel = Sub.startRel(p);
  const full = Sub.grow(p, rel, { outcome: 'done', compliance: 0.3, approaches: ['reassure', 'explain', 'ask'] });
  const none = Sub.grow(p, rel, { outcome: 'done', compliance: 0.3, approaches: [] });
  assert.ok(full.delta.comfort > none.delta.comfort && full.delta.desire > none.delta.desire);
  assert.equal(full.delta.comfort, 0.06); assert.ok(full.delta.desire > 0 && full.delta.desire < full.delta.comfort);
  const sore = Sub.grow(p, Object.assign({}, rel, { resentment: 0.8 }), { outcome: 'done', compliance: 0.3, approaches: ['reassure'] });
  assert.ok(sore.delta.comfort < none.delta.comfort + 0.02 && sore.delta.desire < none.delta.desire);
  const word = Sub.grow(p, rel, { outcome: 'word', compliance: 0.3, approaches: ['reassure'] });
  assert.equal(word.delta.comfort, 0.03); assert.equal(word.delta.desire, 0); assert.equal(word.delta.submission, 0);
});

test('needs drain awake, rest comes back asleep, traits and your being there change the rates', () => {
  const p = make(), N = Needs.create({ fed: 1, rest: 1, clean: 1, attention: 1, structure: 1, fun: 1 });
  Needs.drain(N, p, 10, {});
  assert.ok(N.fed < 0.1 && N.rest > 0.5 && N.attention < 0.4);
  const n2 = Needs.create({ rest: 0.1 }); Needs.drain(n2, p, 7, { asleep: true }); assert.ok(n2.rest > 0.95, 'a night’s sleep puts rest back');
  const alone = Needs.create({ attention: 1 }), withYou = Needs.create({ attention: 1 });
  Needs.drain(alone, p, 4, {}); Needs.drain(withYou, p, 4, { present: true }); assert.ok(withYou.attention > alone.attention);
  const needy = make({ traits: { needy: 1 } }), easy = make({ traits: { needy: 0 } }), a = Needs.create({ attention: 1 }), b = Needs.create({ attention: 1 });
  Needs.drain(a, needy, 4, {}); Needs.drain(b, easy, 4, {}); assert.ok(a.attention < b.attention);
  const g = Needs.create({ fun: 1 }), f = Needs.create({ fun: 1 }); Needs.drain(g, p, 4, { grounded: true }); Needs.drain(f, p, 4, {}); assert.ok(g.fun < f.fun);
});

test('care gives less the sooner it’s repeated', () => {
  assert.equal(Needs.effect('praise', Infinity), 1);
  assert.ok(Needs.effect('praise', 0.05) < 0.3 && Needs.effect('praise', 5) > 0.9);
  const N = Needs.create({ fed: 0.95 }); Needs.apply(N, { fed: 0.5 }); assert.equal(N.fed, 1, 'never past full');
});

test('memory: events fade by salience, pruning keeps counts and firsts, and what you learn stays', () => {
  const M = Memory.create(), D = Memory.DAY;
  Memory.add(M, 0, 'breach', { rule: 'x' }, 0.9); for (let i = 1; i <= 50; i++) Memory.add(M, i * 1000, 'care', {}, 0.1);
  assert.equal(Memory.last(M, 'breach').d.rule, 'x'); assert.equal(Memory.since(M, 'breach', D), D); assert.equal(Memory.since(M, 'nothing', 0), Infinity);
  assert.ok(Memory.strength(M.log[0], 7 * D) > Memory.strength(M.log[1], 7 * D), 'the strong memory outlasts the passing ones');
  Memory.prune(M, 10 * D, 10); assert.equal(M.log.length, 10); assert.ok(Memory.last(M, 'breach'), 'the strong one kept');
  assert.equal(M.counts.care, 50); assert.equal(M.firsts.breach, 0);
  assert.equal(Memory.learn(M, 'food', 'soup', 5), true); assert.equal(Memory.learn(M, 'food', 'soup', 6), false); assert.equal(M.known.food, 'soup');
  assert.equal(Memory.ago(2 * 3600e3), 'earlier'); assert.equal(Memory.ago(D), 'yesterday'); assert.equal(Memory.ago(3 * D), 'three days ago');
});

test('rules: labels, times and strictness; a daily rule comes up as its time passes, past midnight too', () => {
  const r = Rules.make('bedtime', { params: { time: '23:30' }, strictness: 'strict' }, 0);
  assert.equal(Rules.label(r), 'In bed by 23:30'); assert.equal(Rules.severity(r), 2 * 1.3); assert.equal(Rules.grace(r), 0);
  assert.equal(Rules.label(Rules.make('chores', { params: { chore: 'hoovering' } })), 'Do the hoovering by 19:00');
  assert.throws(() => Rules.make('bedtime', { params: { time: 'late' } }), /hh:mm/); assert.throws(() => Rules.make('nope'), /No such rule/);
  const c = Rules.make('checkin', { params: { time: '00:10' }, strictness: 'relaxed' });      // (comes up at 00:40, with its grace)
  assert.ok(Rules.due(c, 1430, 50)); assert.ok(!Rules.due(c, 41, 60)); assert.ok(Rules.due(c, 39, 41));
  assert.equal(Rules.label(Rules.HONESTY), 'Tell the truth');
});

test('the chance a rule’s broken: up with defiance, brat pressure and temptation; down with consistency and submission', () => {
  const p = make(), r = Rules.make('bedtime', {}), N = Needs.create({ rest: 0.8, fun: 0.5 });
  const base = { sub: p, rel: Sub.startRel(p), needs: N, brat: 0.2 };
  const at = (rel, extra) => Rules.chance(Object.assign({}, r, extra || {}), Object.assign({}, base, { rel: Object.assign({}, base.rel, rel) }));
  const c0 = at({});
  assert.ok(at({ defiance: 0.9 }) > c0); assert.ok(Rules.chance(r, Object.assign({}, base, { brat: 0.9 })) > c0);
  assert.ok(at({ submission: 0.8 }) < c0); assert.ok(at({}, { consistency: 0.95 }) < c0);
  assert.ok(c0 > 0 && c0 < 0.9);
  // (and dealt with consistently, it holds better; let slide, worse)
  const x = Rules.make('treats'); Rules.dealt(x); assert.ok(x.consistency > 0.5); const y = Rules.make('treats'); Rules.slid(y); assert.ok(y.consistency < 0.5);
});
