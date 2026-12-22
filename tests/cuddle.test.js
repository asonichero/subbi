// Come and sit with me (js/world.js): a cuddle side by side on the sofa, for as long as you're there; kisses within their terms, on the lips only with
// the trust for it and once the cuddle's mood is far enough along; stroking, holding and kissing properly, going on till you stop; dozing
// off on you, and carried to bed; asking to get up; and nothing of their own taking them off it meanwhile.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const World = require('../js/world.js'), Sub = require('../js/sub.js');
const { MIN, HOUR } = World;
const T0 = Date.UTC(2026, 0, 5, 8, 0);
const make = (seed, limits) => World.create({ now: T0, tz: 0, seed: seed || 3, title: 'Sir',
  sub: { name: 'Robin', age: 27, pronouns: 'she', style: 'overt', word: 'Lantern', reasons: ['habits'], limits: Object.assign({ consequences: ['warning', 'lines', 'corner', 'spanking'], intimacy: true }, limits) } });
// (warm, trusting, fond: the way in to a kiss on the lips)
const close = S => Object.assign(S.rel, { comfort: 0.8, desire: 0.9, submission: 0.7, resentment: 0, defiance: 0.1 });
// (a while cuddled up, the app open, a couple of seconds at a time)
function sit(S, mins, from) { let t = from; const ev = []; for (; t < from + mins * MIN; t += 20000) ev.push(...World.tick(S, t)); return { t, ev }; }
function start(S, at) { World.tick(S, at); S.pastime = null; const r = World.cuddleStart(S, at); assert.ok(r.ok, JSON.stringify(r)); return r; }

test('asked, they come; sour and wary, they may not; their terms say if there are kisses', () => {
  const S = make(); close(S); const t = T0 + 3 * HOUR;
  start(S, t);
  assert.ok(S.cuddle); assert.equal(World.cuddleStart(S, t + 1000).reason, 'already');
  let no = 0; for (let k = 1; k <= 12; k++) { const W = make(k); Object.assign(W.rel, { resentment: 0.5, desire: 0.2, defiance: 0.8 }); World.tick(W, t); W.pastime = null; if (World.cuddleStart(W, t).reason === 'no') no++; }
  assert.ok(no >= 6, `${no} of 12 said no`);
  const L = make(3, { kisses: false }); assert.equal(L.sub.limits.kisses, false); assert.equal(L.sub.limits.intimacy, false, 'no intimacy without kisses');
  assert.equal(Sub.allows(L.sub, 'kiss', 'cheek'), false); assert.equal(Sub.allows(make().sub, 'kiss', 'lips'), true);
  close(L); start(L, t); assert.equal(World.cuddleDo(L, 'cheek', t + 5000).reason, 'terms'); assert.equal(World.cuddleDo(L, 'forehead', t + 6000).reason, 'terms');
  assert.ok(World.cuddleDo(L, 'hair', t + 7000).ok, 'a cuddle all the same');
});

// (forehead, cheek, forehead…: n kisses, every gap ms; → the kiss that opened the lips, if one did)
function kisses(S, t, n, gap) { let opened = null; for (let k = 0; k < n; k++) { const r = World.cuddleDo(S, k % 2 ? 'cheek' : 'forehead', t + (k + 1) * gap); if (r.opened && !opened) opened = Object.assign({ at: k }, r); } return opened; }
test('a peck on the lips any time, unless they’re hurt with you; wanting more, once settled and with the trust for it', () => {
  const S = make(); const t = T0 + 3 * HOUR; Object.assign(S.rel, { comfort: 0.4 }); start(S, t);
  // (a peck from the start, even before there's the trust for more)
  const p0 = World.cuddleDo(S, 'lips', t + 2000); assert.equal(p0.kissed, 'lips'); assert.ok(!p0.turned); assert.equal(p0.first, true);
  assert.equal(kisses(S, t + 2000, 14, 4000), null); assert.equal(S.cuddle.open.lips, false);
  assert.ok(S.cuddle.mood.desire <= World.MOOD.shy, S.cuddle.mood.desire); assert.ok(S.cuddle.mood.comfort >= World.MOOD.lips, S.cuddle.mood.comfort);
  // (hurt with you: a cheek turned to it)
  const H = make(); start(H, t); H.rel.resentment = 0.3;
  const a = World.cuddleDo(H, 'lips', t + 2000); assert.equal(a.turned, true); assert.equal(a.kissed, 'cheek');
  const W = make(); close(W); start(W, t);
  const o = kisses(W, t + 2000, 14, 4000); assert.ok(o && o.opened === 'lips' && o.at <= 10, JSON.stringify(o)); assert.ok(o.text);
  const b = World.cuddleDo(W, 'lips', t + 70000); assert.equal(b.kissed, 'lips'); assert.equal(b.first, true);
  assert.notEqual(World.cuddleDo(W, 'lips', t + 90000).first, true);
  // (too close together, they count for less)
  const Q = make(); close(Q); start(Q, t); kisses(Q, t, 6, 1000); const P = make(); close(P); start(P, t); kisses(P, t, 6, 4000);
  assert.ok(Q.cuddle.mood.comfort < P.cuddle.mood.comfort && Q.cuddle.mood.desire < P.cuddle.mood.desire, JSON.stringify([Q.cuddle.mood, P.cuddle.mood]));
});

test('stroking and holding go on till you stop, and settle them; all the way settled, kissing properly is open, till they come up for air', () => {
  const W = make(5); close(W); const t = T0 + 3 * HOUR; Object.assign(W.needs, { rest: 0.95, fed: 0.95, fun: 0.9 }); start(W, t);
  assert.equal(World.cuddleDo(W, 'deep', t + 1000).reason, 'notYet');
  const h = World.cuddleDo(W, 'hair', t + 2000); assert.equal(h.on, true); assert.ok(W.cuddle.on.hair);
  let { t: t1 } = sit(W, 2, t + 2000); assert.ok(W.cuddle.mood.comfort >= 0.4, W.cuddle.mood.comfort);
  // (stopped: and it fades)
  assert.equal(World.cuddleDo(W, 'hair', t1).on, false); const c0 = W.cuddle.mood.comfort; ({ t: t1 } = sit(W, 3, t1)); assert.ok(W.cuddle.mood.comfort < c0 - 0.05, `${W.cuddle.mood.comfort} < ${c0}`);
  // (the lips opened with kisses, then held and stroked till they're settled all the way)
  for (let k = 0; !W.cuddle.open.lips; k++) { assert.ok(k < 12, 'the lips opened'); World.cuddleDo(W, k % 2 ? 'cheek' : 'forehead', t1 += 4000); }
  assert.equal(W.cuddle.open.deep, false);
  World.cuddleDo(W, 'hair', t1); World.cuddleDo(W, 'hold', t1 + 500);
  // (it may open as you take hold of them, kissed back into it: then there's nothing left to say)
  let open = null; for (let n = 0; n < 40 && !W.cuddle.open.deep; n++) { t1 += 20000; open = World.tick(W, t1).find(e => e.type === 'cuddleOpen'); }
  assert.equal(W.cuddle.open.deep, true); if (open) assert.ok(open.what === 'deep' && open.text, JSON.stringify(open));
  const d = World.cuddleDo(W, 'deep', t1 + 1000); assert.equal(d.on, true); assert.equal(d.kissed, 'deep'); assert.equal(d.expr, 'kiss');
  let air = null; for (let n = 0; n < 12 && !air; n++) { t1 += 20000; air = World.tick(W, t1).find(e => e.type === 'cuddleBreath'); }
  assert.ok(air && air.text); assert.equal(W.cuddle.on.deep, 0); assert.equal(W.cuddle.kisses.deep, 1);
  assert.ok(W.cuddle.on.hair && W.cuddle.on.hold, 'still stroking and holding');
  // (wary of you, it all goes slower)
  const G = make(5); close(G); Object.assign(G.rel, { resentment: 0.6, comfort: 0.2 }); World.tick(G, t); G.pastime = null; assert.ok(World.cuddleStart(G, t, { asked: true }).ok); kisses(G, t, 6, 4000);
  assert.ok(G.cuddle.mood.comfort < 0.5 * W.cuddle.mood.comfort || G.cuddle.mood.comfort < 0.25, G.cuddle.mood.comfort);
});

test('it gives attention and some trust while you stay; closing the app ends it, at the time you went', () => {
  const S = make(); close(S); S.needs.attention = 0.2; S.rel.comfort = 0.5; const t = T0 + 3 * HOUR;
  start(S, t); const a0 = S.needs.attention;
  const { t: t1 } = sit(S, 20, t);
  assert.ok(S.needs.attention > a0, `${S.needs.attention} > ${a0}`); assert.ok(S.rel.comfort > 0.5 && S.rel.comfort <= 0.5 + World.CUDDLE.comfortMax + 0.01);
  const ev = World.advance(S, t1 + HOUR, { present: false });
  assert.equal(S.cuddle, null); const e = ev.find(x => x.type === 'cuddleEnded'); assert.ok(e && e.how === 'left'); assert.ok(Math.abs(e.mins - 20) <= 1, e.mins);
});

test('cuddled up, nothing of their own takes them off: no pastime, no nap, no fending for themselves; hungry, they ask', () => {
  const S = make(4); close(S); S.schedule.meals.lunch = '14:30'; const t = T0 + 5 * HOUR; S.needs.fed = 0.5; S.needs.fun = 0.9; S.needs.rest = 0.9;
  start(S, t);
  const { ev } = sit(S, 25, t);
  assert.ok(S.cuddle); assert.equal(S.activity.kind, 'idle'); assert.equal(S.pastime, null);
  assert.ok(!ev.some(e => e.type === 'fended' || e.type === 'nap' || e.type === 'brat'), ev.map(e => e.type).join());
  S.needs.fed = 0.2; const w = World.tick(S, S.clock.t + 60000).find(e => e.type === 'cuddleWants');
  assert.ok(w && w.why === 'hungry', JSON.stringify(w)); assert.equal(S.cuddle.wants.why, 'hungry');
  // (a little longer: once; hungry, not twice)
  assert.equal(World.cuddleAnswer(S, false, S.clock.t + 1000).longer, true); assert.equal(S.cuddle.wants, null);
  S.cuddle.quietUntil = 0; World.tick(S, S.clock.t + 60000); assert.equal(S.cuddle.wants.why, 'hungry');
  const up = World.cuddleAnswer(S, false, S.clock.t + 1000); assert.equal(up.how, 'theyUp'); assert.equal(S.cuddle, null);
});

test('tired, they doze off on you; late, carried to bed, it’s for the night and they’re tucked in; by day, a nap', () => {
  const S = make(6); close(S); const eve = Date.UTC(2026, 0, 5, 22, 15);
  World.tick(S, eve); S.needs.rest = 0.1; S.needs.fed = 0.9; S.pastime = null; if (S.activity.kind !== 'idle') S.activity = { kind: 'idle', since: eve };
  assert.ok(World.cuddleStart(S, eve).ok);
  let t = eve; while (S.cuddle && !S.cuddle.dozing && t < eve + 90 * MIN) { t += 20000; World.tick(S, t); }
  assert.ok(S.cuddle && S.cuddle.dozing, 'dozed off');
  assert.equal(World.cuddleDo(S, 'cheek', t + 1000).reason, 'dozing'); assert.ok(World.cuddleDo(S, 'hair', t + 2000).ok); assert.equal(World.cuddleDo(S, 'hold', t + 2500).on, true);
  const r = World.cuddleEnd(S, t + 3000, 'carry');
  assert.equal(r.night, true); assert.equal(S.activity.kind, 'asleep'); assert.ok(!S.activity.nap); assert.equal(S.flags.tuck.done, true);
  const D = make(6); close(D); const day = T0 + 6 * HOUR; World.tick(D, day); D.pastime = null; D.needs.rest = 0.1;
  assert.ok(World.cuddleStart(D, day).ok); D.cuddle.dozing = day;
  World.cuddleEnd(D, day + 1000, 'carry'); assert.equal(D.activity.kind, 'asleep'); assert.equal(D.activity.nap, true);
});

test('they give back: kissed back or a nuzzle, likelier the more they want; unasked, a nuzzle, or a kiss stolen, which isn’t one you owe', () => {
  const t = T0 + 3 * HOUR;
  let back = 0, cool = 0;
  for (let k = 1; k <= 8; k++) {
    const W = make(k); close(W); start(W, t); W.cuddle.mood.desire = 0.8;
    for (let n = 0; n < 4; n++) { const r = World.cuddleDo(W, ['forehead', 'cheek', 'lips', 'cheek'][n], t + (n + 1) * 8000); if (r.back) { back++; assert.ok(r.text); assert.equal(r.back === 'nuzzle', n === 0); } }
    const H = make(k); close(H); start(H, t); H.rel.resentment = 0.4;
    for (let n = 0; n < 4; n++) if (World.cuddleDo(H, n % 2 ? 'cheek' : 'forehead', t + (n + 1) * 8000).back) cool++;
  }
  assert.ok(back >= 8, `${back} of 32 given back`); assert.equal(cool, 0, 'hurt with you, nothing given back');
  // (wanting more, held close: a kiss stolen before long; not counted as one of yours)
  const S = make(8); close(S); start(S, t); World.cuddleDo(S, 'hold', t + 1000); S.cuddle.mood.desire = 0.95; S.cuddle.mood.comfort = 0.9;
  const { ev } = sit(S, 8, t + 1000), kinds = ev.map(e => e.type);
  assert.ok(kinds.includes('cuddleSteal') || kinds.includes('cuddleNuzzle'), kinds.join());
  if (kinds.includes('cuddleSteal')) { assert.ok(S.cuddle.stolen >= 1); assert.equal(S.cuddle.kisses.lips, 0); assert.ok(S.flags.firstKiss); }
  // (not warm: neither)
  const G = make(8); close(G); start(G, t); G.rel.resentment = 0.4; World.cuddleDo(G, 'hold', t + 1000); G.cuddle.mood.comfort = 0.9;
  assert.ok(!sit(G, 8, t + 1000).ev.some(e => e.type === 'cuddleSteal' || e.type === 'cuddleNuzzle'));
});

test('stopping just short: a laugh, wanting little; a pout, wanting more (and more still); wanting it enough, they close the gap; hurt, they look away', () => {
  const t = T0 + 3 * HOUR, S = make(); close(S); start(S, t);
  const flat = World.cuddleDo(S, 'tease', t + 2000); assert.ok(flat.ok && !flat.pout && flat.text);
  World.tick(S, t + 89000); S.cuddle.mood.desire = 0.4; const d0 = S.cuddle.mood.desire;
  const p = World.cuddleDo(S, 'tease', t + 90000); assert.equal(p.pout, true); assert.equal(p.expr, 'pout'); assert.ok(S.cuddle.mood.desire > d0);
  assert.ok(p.text);
  const again = World.cuddleDo(S, 'tease', t + 100000); assert.equal(again.pout, true); assert.notEqual(again.text, undefined);
  World.tick(S, t + 199000); S.cuddle.mood.desire = 1; const s0 = S.cuddle.stolen, st = World.cuddleDo(S, 'tease', t + 200000);
  assert.equal(st.stolen, true); assert.equal(st.kissed, 'lips'); assert.equal(S.cuddle.stolen, s0 + 1);
  const H = make(); close(H); start(H, t); H.rel.resentment = 0.3; const h = World.cuddleDo(H, 'tease', t + 2000); assert.ok(!h.pout && !h.stolen && h.text);
  const L = make(3, { intimacy: false }); close(L); start(L, t); assert.equal(World.cuddleDo(L, 'tease', t + 2000).reason, 'terms', 'stopping short is intimacy’s');
  // (without intimacy: kissing properly is never open)
  L.cuddle.mood.desire = 1; L.cuddle.mood.comfort = 1; assert.equal(World.cuddleDo(L, 'deep', t + 5000).reason, 'terms');
});

test('talk cuddled up: praise; their day, and what they’ve not told you more likely to come out', () => {
  const t = T0 + 3 * HOUR, S = make(); close(S); start(S, t);
  const pr = World.cuddleTalk(S, 'praise', t + 2000); assert.ok(pr.ok && pr.text); assert.ok(S.cuddle.mood.comfort > 0);
  // (a rule broken that you don't know about: owned up to while cuddled up more often than across the room)
  let lap = 0, room = 0;
  for (let k = 1; k <= 30; k++) {
    for (const onLap of [true, false]) {
      const W = make(k); W.created = t - 6 * HOUR; Object.assign(W.rel, { comfort: 0.5, resentment: 0.1, defiance: 0.4 }); World.tick(W, t); W.pastime = null; W.activity = { kind: 'idle', since: t };
      World.addRule(W, 'treats'); World.force(W, 'breach', { type: 'treats', how: 'evidence' }, t);
      if (onLap) { start(W, t); const d = World.cuddleTalk(W, 'day', t + 2000); assert.ok(d.ok, JSON.stringify(d)); assert.ok(d.done.length); if (d.owned.length) lap++; }
      else { assert.ok(World.dayTalk(W, t + 2000).ok); if (World.confide(W, t + 3000).owned.length) room++; }
    }
  }
  assert.ok(lap > room, `${lap} cuddled up, ${room} across the room`);
  // (asked again too soon: the same day still)
  const Z = make(); close(Z); Z.created = t - 6 * HOUR; start(Z, t); assert.ok(World.cuddleTalk(Z, 'day', t + 1000).ok);
  const z = World.cuddleTalk(Z, 'day', t + 60000); assert.equal(z.ok, false); assert.equal(z.reason, 'soon'); assert.ok(z.text);
});

test('in front of the telly: cuddled up for it, the timer running on; up again, it’s back to the telly', () => {
  const t = T0 + 10 * HOUR, S = make(2); close(S); World.advance(S, t, { present: true }); S.activity = { kind: 'idle', since: t }; S.pastime = null; S.pending = []; S.flags.sulkUntil = 0;
  for (const k in S.needs) S.needs[k] = 0.7;
  assert.ok(World.suggest(S, 'tv', t, { agreed: true }).ok); assert.ok(World.focusStart(S, 30, t).ok);
  assert.equal(World.tvTogether(S), true); assert.equal(World.canCuddle(S), true);
  assert.equal(World.cuddleStart(S, t + 1000).reason, 'busy', 'only for the telly, asked as such');
  const r = World.cuddleStart(S, t + 1000, { tv: true }); assert.ok(r.ok && r.tv && r.text, JSON.stringify(r));
  assert.equal(S.cuddle.tv, true); assert.equal(S.pastime.what, 'tv'); assert.ok(S.focus);
  sit(S, 5, t + 1000); assert.ok(S.cuddle && S.focus, 'both going on');
  const e = World.cuddleEnd(S, t + 6 * MIN, 'you'); assert.equal(e.tv, true); assert.ok(e.text);
  assert.ok(S.focus && S.pastime && S.pastime.what === 'tv', 'back to the telly, the timer with it');
  // (the time up while cuddled up: an ordinary cuddle from then on)
  assert.ok(World.cuddleStart(S, t + 7 * MIN, { tv: true }).ok);
  const ev = sit(S, 26, t + 7 * MIN).ev; assert.ok(ev.some(x => x.type === 'focus'), ev.map(x => x.type).join());
  if (S.cuddle) assert.equal(S.cuddle.tv, false);
});
