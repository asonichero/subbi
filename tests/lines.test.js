// What's said (js/lines.js), bratting (js/brat.js) and consequences (js/discipline.js).
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const Lines = require('../js/lines.js'), Sub = require('../js/sub.js'), Rng = require('../js/rng.js'), Rules = require('../js/rules.js'), Memory = require('../js/memory.js');
const Talk = require('../js/talk.js'), Brat = require('../js/brat.js'), Discipline = require('../js/discipline.js'), Needs = require('../js/needs.js');
const profile = o => Sub.create(Object.assign({ name: 'Robin', age: 25, word: 'Lantern', style: 'overt', pronouns: 'she' }, o), Rng.create(3));

test('every line fills, for every style and pronouns, with nothing left in braces', () => {
  const M = Memory.create(); Memory.learn(M, 'food', 'soup', 0); Memory.learn(M, 'pastime', 'cards', 0);
  for (const style of Object.keys(Sub.STYLES)) for (const pronouns of ['she', 'he', 'they']) {
    const p = profile({ style, pronouns }), rule = Rules.make('chores', {});
    const ctx = { profile: p, title: 'Sir', rng: Rng.create(1), mem: M, now: 0, rule, fav: true, fills: { term: 'corner time', thing: 'the washing-up', Thing: 'The washing-up', want: 'cards', impl: 'the paddle', subject: 'the plant', part: 'the pot', n: 'three', times: 'twice', picture: 'a lighthouse', num: 'four', missed: 'three', dish: 'a stir-fry', food: 'pancakes', bedAt: '22:00', more: 'two minutes', left: 'five minutes', meal: 'lunch', mealtime: 'lunchtime' } };   // (a chore told: what it is, what they'd bargain for; the paddle, raised; a drawing, and the bit they weren't sure of; a forfeit's count)
    const keys = new Set(Object.keys(Lines.SUB.any).concat(Object.keys(Lines.SUB[style])));
    for (const k of keys) for (let i = 0; i < 6; i++) {
      const t = Lines.say(k, ctx); assert.ok(t, `${style}/${pronouns}: ${k}`); assert.doesNotMatch(t, /[{}]/, `${style}/${k}: ${t}`);
    }
    for (const k of Object.keys(Lines.YOU)) assert.doesNotMatch(Lines.you(k, ctx), /[{}]/, k);
  }
});

test('fills: their name, your title, their word, what they did; and a line whose fills can’t be made yet is passed over', () => {
  const p = profile(), rule = Rules.make('chores', { params: { chore: 'hoovering' } }), rng = Rng.create(2);
  assert.equal(Lines.fill('{name}, {You}: {word}.', { profile: p, title: 'Miss' }), 'Robin, Miss: Red.');
  assert.equal(Lines.did(rule, { profile: p }), 'I didn’t do the hoovering');
  assert.match(Lines.fill('{Did}.', { profile: p, rule }), /^I didn’t do the hoovering\.$/);
  assert.equal(Lines.fill('{food}', { profile: p, mem: Memory.create() }), null, 'not known yet');
  const they = profile({ pronouns: 'they' }); assert.equal(Lines.fill('{They} {is} here and {has} {their} tea.', { profile: they }), 'They are here and have their tea.');
  // (care_mealFav needs {food}: before you know it, the plain thanks)
  for (let i = 0; i < 5; i++) assert.doesNotMatch(Lines.say('care_meal', { profile: p, rng, mem: Memory.create() }), /\{|soup/);
});

test('the deck: no line twice running, and every line said before any comes round again', () => {
  const list = ['a', 'b', 'c', 'd'], rng = Rng.create(4), seen = [];
  for (let i = 0; i < 12; i++) seen.push(Lines.deal(list, rng));
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  assert.deepEqual(seen.slice(0, 4).sort(), list);
});

test('the terms: they ask, you set out the rules and what you’ll do, it can be taken back, and they give their word', async () => {
  const p = profile({ reasons: ['guilt', 'release'], limits: { consequences: ['lines', 'corner', 'spanking'] } });
  const rules = [Rules.make('bedtime', {}), Rules.make('treats', {})];
  const steps = Lines.terms({ profile: p, title: 'Sir', rng: Rng.create(1), rules }), text = steps.map(s => s.text).join('\n');
  assert.equal(steps[0].who, 'sub'); assert.equal(steps[1].who, 'sub', 'one line for each reason');
  assert.match(text, /In bed by 23:00; Ask before treats/); assert.match(text, /a warning, lines or corner time\. Or you go across my knee/);
  assert.match(text, /it stops, and nothing else changes between us/); assert.match(text, /My word’s red/); assert.match(text, /Red, then\. Say it and I stop/);
  const said = []; await Talk.play(steps, { line: async s => said.push(s.text), choose: async () => null, took: () => {} });
  assert.equal(said.length, steps.length);
});

test('aftercare plays through the talk engine: their opening by outcome, one of your three answers, their last word', async () => {
  const p = profile({ style: 'control' }), rule = Rules.make('bedtime', {}), ctx = { profile: p, title: 'Sir', rng: Rng.create(1), rule };
  const steps = Lines.after(ctx, 'done'), said = [], took = [], offered = [];
  await Talk.play(steps, { line: async s => said.push(s.text), choose: async opts => { offered.push(opts.map(o => o.label)); return opts.find(o => o.label === 'Say why it mattered'); }, took: o => took.push(o.approach || 'end') });
  assert.deepEqual(offered, [['Reassure {them}', 'Say why it mattered', 'Ask how {they} {is}']], 'one choice of three, and nothing after it');
  assert.deepEqual(took, ['explain']);
  assert.ok(said.some(t => /whole next day goes wrong/.test(t)), 'why it mattered: the rule’s own reason');
  assert.ok(said.some(t => /Nobody’s ever offered to take it off me/.test(t)), 'their reply, in their style');
  assert.match(said[said.length - 1], /Thank you/, 'their last word');
  assert.ok(steps[1].choose.every(o => o.then[0].who === 'you' && o.then[0].react), 'their face reacts while you speak');
  assert.match(Lines.after(ctx, 'word')[0].text, /had to say it/);
  assert.match(Lines.after(ctx, 'done', 'morning')[0].text, /Morning/, 'after an early night, the next morning');
});

test('brat pressure: low when they’re looked after, high when they’re not; sass and testing only aimed at you', () => {
  const p = profile(), R = Sub.startRel(p);
  const cared = Needs.create({ fed: 0.8, rest: 0.8, clean: 0.8, attention: 0.85, structure: 0.9, fun: 0.8 }), left = Needs.create({ fed: 0.3, rest: 0.5, clean: 0.5, attention: 0.1, structure: 0.1, fun: 0.2 });
  assert.ok(Brat.pressure(cared, R, p) < Brat.THRESHOLD && Brat.pressure(left, R, p) > Brat.THRESHOLD);
  assert.equal(Brat.rate(0.3), 0); assert.ok(Brat.rate(1.1) > Brat.rate(0.7));
  const w = Brat.weights(left, R, p, false); assert.equal(w.sass, 0); assert.equal(w.deliberate, 0); assert.ok(w.mischief > 0);
  const bored = Brat.weights(Needs.create({ fun: 0, structure: 0.9, attention: 0.9 }), R, p, true), sore = Brat.weights(cared, Object.assign({}, R, { resentment: 0.9 }), p, true);
  assert.ok(bored.mischief > bored.sulk); assert.ok(sore.sulk > bored.sulk);
  const ctl = Brat.weights(left, R, profile({ style: 'control' }), true), ovt = Brat.weights(left, R, profile({ style: 'overt' }), true);
  assert.ok(ctl.sulk / ctl.sass > ovt.sulk / ovt.sass, 'those who manage it sulk; those who argue, sass');
});

test('bratting answered the right way helps: firmness for testing, play for boredom, attention for a sulk; punishing a sulk is resented', () => {
  assert.ok(Brat.handle('deliberate', 'firm').right); assert.ok(Brat.handle('mischief', 'play').right); assert.ok(Brat.handle('sulk', 'attention').right);
  assert.ok(Brat.handle('sulk', 'attention').ends); assert.ok(!Brat.handle('sulk', 'play').ends);
  assert.ok(Brat.handle('sulk', 'firm').rel.resentment > 0); assert.ok(Brat.handle('deliberate', 'ignore').needs.structure < 0);
});

test('consequences: weights in order; severity up when it’s on purpose or keeps happening, down when they own up; fit decides the effect', () => {
  const W = Discipline.WEIGHT; assert.ok(W.warning < W.lines && W.lines < W.corner && W.corner < W.earlyBed && W.earlyBed < W.privileges && W.privileges < W.spanking);
  assert.ok(Discipline.weight('corner', { minutes: 20 }) > Discipline.weight('corner', { minutes: 5 }));
  assert.ok(Discipline.weight('spanking', { result: { peak: 1.5, hits: 100, implements: ['hairbrush'] } }) > Discipline.weight('spanking', { result: { peak: 0.5, hits: 30, implements: ['hand'] } }));
  const r = Rules.make('bedtime', {});
  const plain = Discipline.severity({ how: 'caught' }, r), onPurpose = Discipline.severity({ how: 'caught', deliberate: true }, r);
  const again = Discipline.severity({ how: 'caught' }, r, { repeats: 2 }), owned = Discipline.severity({ how: 'confessed' }, r);
  assert.equal(plain, 2); assert.ok(onPurpose > plain && again > plain && owned < plain);
  assert.equal(Discipline.fit(2, 2).verdict, 'fair'); assert.equal(Discipline.fit(2.6, 1).verdict, 'harsh'); assert.equal(Discipline.fit(0.5, 2).verdict, 'lenient');
  assert.equal(Discipline.fit(1, 0).verdict, 'unwarranted');
  assert.ok(Discipline.effects('fair', 2, 0).needs.structure > Discipline.effects('lenient', 2, -1).needs.structure);
  assert.ok(Discipline.effects('harsh', 1, 1.6).rel.resentment > 0); assert.ok(Discipline.effects('unwarranted', 0, 1).rel.resentment >= 0.15);
  assert.ok(Discipline.excuse({ how: 'confessed' }).needs.structure > Discipline.excuse({ how: 'caught' }).needs.structure, 'letting an honest confession go costs less');
});

test('aftercare: Thorn’s gains, more for a heavier consequence, slower near the top; what helps them most is found out', () => {
  const p = profile({ prefs: { approach: 'explain' } }), rel = Sub.startRel(p);
  const big = Discipline.aftercare(p, rel, { weight: 2.6, outcome: 'done', approaches: ['reassure'] });
  const small = Discipline.aftercare(p, rel, { weight: 1, outcome: 'done', approaches: ['reassure'] });
  assert.ok(big.delta.comfort > 3 * small.delta.comfort); assert.equal(big.learned, null);
  const met = Discipline.aftercare(p, rel, { weight: 2.6, outcome: 'done', approaches: ['explain'] });
  assert.deepEqual(met.learned, { approach: 'explain' });
  assert.ok(met.delta.comfort > big.delta.comfort * 1.3 && met.delta.desire > big.delta.desire, 'the way they need counts for more than another');
  const high = Discipline.aftercare(p, Object.assign({}, rel, { comfort: 0.9 }), { weight: 2.6, outcome: 'done', approaches: ['reassure'] });
  assert.ok(high.delta.comfort < big.delta.comfort / 2);
  assert.equal(Discipline.TOGETHER.minutes, 5); assert.ok(Discipline.TOGETHER.meal.fed > 0 && Discipline.TOGETHER.cuddle.attention > 0);
});

test('what the app says about them, in their pronouns: she, he or they, the verb agreeing', () => {
  const Sub = require('../js/sub.js'), t = '{Theyre} asleep. {They} need{s} you; {they} {dont} mind. {Their} word is {theirs}. {They} go{es} to bed when {they} {is} tired, and {theyve} been up. {name} stays.';
  assert.equal(Sub.pn(t, { pronouns: 'she' }), 'She’s asleep. She needs you; she doesn’t mind. Her word is hers. She goes to bed when she is tired, and she’s been up. {name} stays.');
  assert.equal(Sub.pn(t, { pronouns: 'he' }), 'He’s asleep. He needs you; he doesn’t mind. His word is his. He goes to bed when he is tired, and he’s been up. {name} stays.');
  assert.equal(Sub.pn(t, { pronouns: 'they' }), 'They’re asleep. They need you; they don’t mind. Their word is theirs. They go to bed when they are tired, and they’ve been up. {name} stays.');
});
