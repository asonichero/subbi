// Notifications, worked out ahead (js/notify.js): what's picked from a copy run on as if you'd gone, and what your settings let through.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Notify = require('../js/notify.js');
const { HOUR, MIN } = World;
require('../js/ui/pix.js'); const FACES = Object.keys(require('../js/ui/figure.js').EXPR);
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = seed => World.create({ now: T0, tz: 0, seed, title: 'Sir', sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'] },
  rules: [{ type: 'bedtime', params: { time: '22:30' } }, { type: 'treats' }, { type: 'tidy' }, { type: 'manners' }] });
const ON = { on: true };

test('notifications: off, ended or away, none; on, the next day’s from a copy, and the real one’s left alone', () => {
  const S = make(5); World.advance(S, T0 + 10 * HOUR, { present: true });
  assert.deepEqual(Notify.forecast(S, S.clock.t, {}), []);
  const before = JSON.stringify(S), items = Notify.forecast(S, S.clock.t, ON);
  assert.equal(JSON.stringify(S), before, 'the copy, not them');
  assert.ok(items.length > 0 && items.every(x => x.at > S.clock.t && x.at <= S.clock.t + Notify.HORIZON && x.title === 'Robin' && x.body && x.tag === 'subbi-' + x.kind));
  assert.deepEqual(items.map(x => x.at), items.map(x => x.at).sort((a, b) => a - b));
  const E = JSON.parse(before); E.bond.status = 'ended'; assert.deepEqual(Notify.forecast(E, S.clock.t, ON), []);
  const A = JSON.parse(before); A.clock.away = { since: S.clock.t }; assert.deepEqual(Notify.forecast(A, S.clock.t, ON), []);
});

test('notifications: their pages (up, a mealtime, winding down, tuck me in) and missing you, when they happen; once each, and never a rule broken', () => {
  // (a dozen evenings: staying up past the rule's time is theirs to choose, and some do)
  let paged = 0, tucked = 0, meals = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const S = make(seed); World.advance(S, T0 + 10 * HOUR, { present: true });
    const now = S.clock.t, items = Notify.forecast(S, now, ON);
    assert.ok(items.filter(x => x.kind === 'missing').length <= 1, 'missing you, once');
    assert.ok(items.every(x => Notify.KINDS.some(K => K.k === x.kind)));
    // (what really happens, left alone, is what was forecast)
    const R = JSON.parse(JSON.stringify(S)), ev = World.advance(R, now + Notify.HORIZON, { present: false });
    // (each page as it's sent, a minute early, in their words; tuck me in, as they get into bed, and left untucked after)
    const page = items.find(x => x.kind === 'up');
    if (page) { paged++; assert.ok(ev.some(e => e.type === 'page' && e.what === 'up' && e.t - Notify.LEAD === page.at), 'a minute early'); assert.match(page.body, /^Paged you: “.+”$/); }
    const tuck = items.find(x => x.kind === 'tuck');
    if (tuck) {
      tucked++; const p = ev.find(e => e.type === 'page' && e.what === 'tuck' && e.t - Notify.LEAD === tuck.at); assert.ok(p);
      const bed = ev.filter(e => e.type === 'bed' && e.t <= p.t).pop(); assert.ok(bed && p.t - bed.t <= 15 * MIN, 'as they get into bed'); assert.ok(ev.some(e => e.type === 'untucked'));
    }
    for (const k of ['meal', 'wind']) for (const x of items.filter(y => y.kind === k)) { assert.ok(ev.some(e => e.type === 'page' && e.what === k && e.t - Notify.LEAD === x.at), k); assert.match(x.body, /^Paged you: “.+”$/); }
    assert.ok(!items.some(x => x.kind === 'eating'), 'having their lunch: off, unless you turn it on');
    // (each with the face its conversation opens with: tucking in, soft; the page, as their mood is; missing you, as they'd greet you)
    for (const x of items) assert.ok(FACES.includes(x.face), `${x.kind}: ${x.face}`);
    if (tuck) assert.equal(tuck.face, 'soft');
    if (page) assert.ok(['happy', 'neutral', 'sad'].includes(page.face), page.face);
    if (items.some(x => x.kind === 'meal' || x.kind === 'wind')) meals++;
    const miss = items.find(x => x.kind === 'missing'); if (miss) assert.ok(['happy', 'sad', 'sulk'].includes(miss.face), miss.face);
  }
  assert.ok(paged >= 8 && tucked >= 5 && meals >= 8, `paged ${paged}, tucked ${tucked}, a mealtime or winding down ${meals}`);
  // (missing you: not when they've company enough)
  const S = make(3); World.advance(S, T0 + 10 * HOUR, { present: true }); S.needs.attention = 1;
  const far = Notify.forecast(S, S.clock.t, ON).find(x => x.kind === 'missing');
  assert.ok(!far || far.at - S.clock.t > 6 * HOUR, 'not soon, with plenty of attention');
});

test('notifications: your settings: the kinds, quiet hours (a talk or a cold waits; the rest are let go), the most a day, one of a kind at a time', () => {
  const s = Notify.settings({ on: true, cap: 3, quiet: { on: true, from: 22 * 60, to: 7 * 60 } });
  const at = (h, m) => T0 - 8 * HOUR + h * HOUR + (m || 0) * MIN;      // (T0's day, midnight, plus)
  const found = [
    { kind: 'missing', at: at(12) }, { kind: 'ask', at: at(13), what: 'scene' }, { kind: 'ask', at: at(13, 10), what: 'salve' },
    { kind: 'tuck', at: at(22, 40) }, { kind: 'talk', at: at(23) }, { kind: 'drawing', at: at(14) }, { kind: 'up', at: at(9) },
  ];
  const out = Notify.choose(found, at(8), at(8) + 24 * HOUR, s, 0);
  // (drawing off by default; the tuck in quiet hours, let go; the talk, moved to seven; the second ask within the half hour, the same news)
  assert.ok(!out.some(x => x.kind === 'drawing' || x.kind === 'tuck'));
  const talk = out.find(x => x.kind === 'talk'); assert.equal(talk.at, at(31) - Notify.LEAD, 'seven, queued a minute early');
  assert.equal(out.filter(x => x.kind === 'ask').length, 1);
  // (three a day: all of that day's, in time order; the talk's on the next day. Two: the more pressing kept, the morning's page and the ask over missing you)
  assert.deepEqual(out.map(x => x.kind), ['up', 'missing', 'ask', 'talk']);
  const two = Notify.choose(found, at(8), at(8) + 24 * HOUR, Object.assign({}, s, { cap: 2 }), 0);
  assert.deepEqual(two.map(x => x.kind), ['up', 'ask', 'talk']);
  // (saved before the morning page was a page: the check-in's choice carries over; and eight a day, unless you've said)
  assert.equal(Notify.settings({ kinds: { checkin: false } }).kinds.up, false); assert.ok(!('checkin' in Notify.settings({ kinds: { checkin: true } }).kinds));
  assert.equal(Notify.settings({}).cap, 8); assert.equal(Notify.settings({ cap: 6 }).cap, 6);
  const noAsk = Notify.choose(found, at(8), at(8) + 24 * HOUR, Notify.settings({ on: true, kinds: { ask: false }, quiet: { on: false } }), 0);
  assert.ok(!noAsk.some(x => x.kind === 'ask') && noAsk.some(x => x.kind === 'tuck'));
  assert.ok(Notify.inQuiet({ on: true, from: 1380, to: 420 }, 30) && !Notify.inQuiet({ on: true, from: 1380, to: 420 }, 600) && !Notify.inQuiet({ on: false, from: 1380, to: 420 }, 30));
});

test('notifications: what’s said on a lock screen: plain unless you’ve said to show it', () => {
  assert.equal(Notify.words('ask', { what: 'scene' }, false), 'Asking for something.');
  assert.equal(Notify.words('ask', { what: 'scene' }, true), 'Asking for a spanking, in fun.');
  assert.equal(Notify.words('ask', { what: 'illTv' }, false), 'Asking for the telly.');
  assert.equal(Notify.words('aftercare', {}, false), 'Could do with you.');
  assert.equal(Notify.words('lines', {}, false), 'Has something for you to check.');
  for (const K of Notify.KINDS) assert.ok(Notify.words(K.k, {}, false), K.k);
  // (the times sent: to the minute, once each)
  assert.deepEqual(Notify.times([{ at: 90000 }, { at: 110000 }, { at: 30000 }]), [60000, 120000]);
});

test('notifications: corner time over, as play, a minute early, so you can leave them to it', () => {
  const S = make(4); World.advance(S, T0 + 10 * HOUR, { present: true });
  S.activity = { kind: 'idle', since: S.clock.t }; S.pending = [];
  const t = S.clock.t; S.raceOwed = { swats: 0, bare: false, implement: null, arm: false, corner: 10, t, lost: false, mode: 'fair' };
  assert.ok(World.raceSettle(S, 'corner', t).ok); const until = S.activity.until;
  const c = Notify.forecast(S, t, ON).find(x => x.kind === 'corner');
  assert.ok(c, 'corner time over'); assert.equal(c.at, until - Notify.LEAD); assert.ok(FACES.includes(c.face));
  assert.match(c.body, /waiting for you/);
});
