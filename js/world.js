// Subbi: the world. One sub, one room, your rules, on your clock. Everything here is plain JSON (the save: js/save.js), and everything random
// goes through the save's own Rng, so catching up on time away always plays out the same way for the same save.
//
// Time runs in real time. When you open the app, World.advance() simulates from when it was last saved to now, in steps. The sub's needs
// drain, and their day goes on: they wake, wash, eat if you've left them to fend for themselves, keep or break your rules as they come up,
// act up if the pressure's high, and go to bed (or don't). They get by on their own, after a fashion: something scrappy from the fridge
// when they're hungry (a meal of yours is bigger, comes with you, and is how you find their favourite); a wash in the evening, if they
// skipped the morning's and no rule says they must; an hour's nap in the afternoon, if they're worn out. What happened out of your sight leaves evidence, or doesn't. While you're there
// (World.tick, with present), breaking a rule is mostly caught in the act, bratting can be aimed at you, and guilt can bring a confession.
// Away mode stops the clock.
//
// You answer it with care (World.care), with how you handle their bratting (World.handleBrat), by finding the evidence and asking about it
// (World.find, World.ask, World.press, World.believe), and with consequences that fit (World.consequence, World.spanked, World.letGo). Aftercare
// follows every consequence but a warning, which needs none (World.aftercare): straight after; after an early night, the next morning; after
// privileges lost, once they have them back. In
// it you answer them one way; then they're free, and for a few minutes a meal or a cuddle is eating with you, sitting with you (World.care).
//
// Left to themselves, they find things to do (World.PASTIMES): the telly, from the sofa; a game at the desk; a book from the shelf, read on
// the sofa, the bed or at the table. A book they finish goes back on the shelf; one they don't waits on the bedside table, and they might
// read a little of it in bed before they sleep. Without their privileges, it's only books, unless they're really naughty. While they're at
// something, they get a little fun back, more at their favourite (grounded, at a book, boredom only comes slower). Staying up past bedtime is at one of these too; only a book read in bed keeps the bedtime rule.
//
// The chores: the bed, made within half an hour of getting up (if there's a rule for it, or if they're the tidy sort); the plant, watered
// when its soil's dry, as tidy and as settled as they are; the washing-up, a meal's worth in the sink for every meal, and the mess,
// building up: both kept on top of as they go, as tidy as they are, and more with a rule (whose time is when it's judged, not when it's done). You see to them by looking (World.chore): tell them to do it now, help them,
// remind them, or water a flagging plant yourself. Told, they do it, give you attitude, say "in a minute", do half of it and say it's
// done, bargain, or refuse to your face, by their style and mood. What they said they'd do and didn't breaks "When you're asked, you do
// it" (Rules.TOLD), and what's left undone is the evidence; so is a plant let go dry again after you reminded them.
//
// The arrangement can be taken back. They ask for a serious talk if trust collapses, if they're punished unfairly or too harshly again and
// again, if they need their word too often, if they're left alone too long, if their feelings for you are worn away, or if you never hold
// them to anything (they asked for this).
// Listen and put it right, and it goes on, with a week's probation: only what happens after the talk counts. Dismiss it, ignore it for
// three days, or let it happen again on probation, and they end it.
//
//   World.create({ sub, title, rules, now, tz, seed, schedule: { wake, bed, meals?, wind?, review?, work: null | { from, to, days, mode } } }) → state · World.advance(S, now, { present }) → events · World.tick(S, now)
//   · World.setAway(S, on, now) · World.care(S, action, now, opts?) · World.suggest(S, pastime, now, { kind?, book?, agreed?, together? }) · World.focusStart(S, mins, now, { joined? }) / focusLeave(S, now, at?, stopped?) / focusMore(S, now) · World.handleBrat(S, id, response, now) · World.answer(S, id, yes, now)
//   · World.find(S, evidenceId, now) · World.ask(S, evidenceId, now) · World.press(S, evidenceId, now) · World.believe(S, evidenceId, now)
//   · World.consequence(S, breachIds, kind, opts, now) · World.spanked(S, result, now) · World.cancelScene(S) · World.letGo(S, breachId, now)
//   · World.sceneStart(S, id, now, { asked? }) · World.sceneBeat(S, 'press' | 'hear' | 'bluff' | 'cut' | 'call' | 'stand', now) (a role play's back-and-forth)
//   · World.sceneSettle(S, 'count' | 'spank' | 'attitude' | 'stop', now, { n? }) · World.sceneDone(S, result, now) · World.favRole(S) · World.strangers(S)
//     (a scene, as play: World.SCENES; World.answer on their asking for one gives the scene to start)
//   · World.followUps(S, aftercareId, now) · World.followUp(S, aftercareId, kind, opts, now) (after a spanking, before its aftercare)
//   · World.aftercare(S, { id, approaches }, now) · World.talk(S, response, now) · World.addRule / editRule / removeRule
//   · World.editTerms(S, terms, now) → { ask, removed } · World.askTerm(S, key, now) · World.termWait(S, now) (their terms, changed: out is
//     yours, anything new you ask them about) · World.editYou(S, { title, address, identity, presents, look }, now) (you)
//   · World.editSchedule(S, { wake?, bed?, meals?, wind?, review?, work? }, now) → S.schedule (their day: World.schedule checks it)
//   · World.chore(S, thing, how, now, opts) (thing: 'tidy' | 'dishes' | 'bed' | 'plant'; how: 'tell' | 'help' | 'remind', or for the plant
//     'ask' | 'press' | 'believe' | 'water' | 'replace'; opts.deal answers a bargain) · World.choreState(S) (how each looks)
//   · World.wake(S, now) (from their usual time up) · World.tuckIn(S, now) (their first while in bed for the night) · S.ill: a cold, or null
//   · World.status(S) · World.ctx(S, extra) (for js/lines.js) · World.pressure(S) · World.force(S, what, opts, now) (the sandbox)
//   · S.pastime: { what, at, since, until } or null · S.room.book: { slot, at: 'reading' | 'bedside', read, of } or null (on the shelf)
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const Rng = use('Rng', './rng.js'), Sub = use('Sub', './sub.js'), Needs = use('Needs', './needs.js'), Rules = use('Rules', './rules.js');
const Memory = use('Memory', './memory.js'), Brat = use('Brat', './brat.js'), Discipline = use('Discipline', './discipline.js'), Lines = use('Lines', './lines.js');
const MIN = 60e3, HOUR = 3600e3, DAY = 86400e3, STEP = 5 * MIN;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), c01 = x => clamp(x, 0, 1), r3 = x => Math.round(x * 1000) / 1000;
const V = 8;

// ── Time of day: the save keeps the device's offset (minutes, as Date.getTimezoneOffset gives it) ──
const localMin = (t, tz) => ((((t / MIN - tz) % 1440) + 1440) % 1440);
const dayOf = (t, tz) => Math.floor((t / MIN - tz) / 1440);
const nextAt = (t, tz, m) => { const now = localMin(t, tz); let d = m - now; if (d <= 0) d += 1440; return t + d * MIN; };
// (the minute of the day crossed between two times, wrapping past midnight)
const crossed = (from, to, at) => (to < from ? at > from || at <= to : at > from && at <= to);

const uid = (S, k) => `${k}${(S.seq = (S.seq || 0) + 1).toString(36)}`;

function create(o) {
  const now = o.now == null ? Date.now() : o.now, tz = o.tz == null ? 0 : o.tz;
  const seed = o.seed == null ? Rng.seedOf((o.sub && o.sub.name) + ':' + now) : o.seed >>> 0, rng = Rng.create(seed);
  const sub = Sub.create(o.sub, rng);
  const S = {
    v: V, created: now, seed, rng: rng.state, seq: 0,
    clock: { t: now, tz, away: null },
    player: { title: (o.title || 'Sir').slice(0, 24), address: o.address in ADDRESS ? o.address : undefined },
    schedule: schedule(Object.assign({ wake: '07:30', bed: '23:30', work: null }, o.schedule || {})),
    sub, needs: Needs.create(), rel: Sub.startRel(sub),
    rules: [], breaches: [], evidence: [], pending: [], inbox: [],
    activity: { kind: 'idle', since: now },
    flags: { groundedUntil: 0, earlyBed: null, sulkUntil: 0, washedDay: dayOf(now, tz), willWash: true, lowAttnSince: null, mealDay: null },
    room: { mess: 0.1, hidden: null, moved: false, dishes: 0, tissues: 0, book: null, bed: 'made', plant: freshPlant() }, pastime: null, told: [], ill: null,
    marks: {}, consequence: null, scene: null,
    bond: { status: 'together', reason: null, since: now, probation: 0 },
    memory: Memory.create(), last: {}, coins: 0, termsDone: false,
  };
  for (const r of o.rules || []) addRule(S, r.type, r, now);
  strangers(S); favRole(S);
  Memory.add(S.memory, now, 'met', { name: sub.name }, 1);
  return S;
}
// (the RNG for a call: from the save, and back into it after)
function withRng(S, fn) { const r = Rng.create(1); r.state = S.rng; try { return fn(r); } finally { S.rng = r.state; } }
const ctx = (S, extra) => { const x = extra || {}; return Object.assign({ profile: S.sub, title: S.player.title, mem: S.memory, now: S.clock.t }, x, { fills: Object.assign(recall(S, x), x.fills) }); };
// ── What they remember, for what they say (js/lines.js, its callbacks): the same rule broken before, when, and how often in the last
// fortnight ({again}, {nth}); how long since they broke any ({streak}, from three days; {milestone}, on the days worth remarking on); how
// long you've been together ({together}, from a week); the implement last time, within three weeks, and this time's ({lastImpl}, {impl},
// and {sameImpl} or {harder}); and nights running you've tucked them in ({nights}, on the nights worth remarking on). Each only when there's something to say: a line that needs one that isn't there is passed over. ──
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];
const NTH = ['', 'the first time', 'the second time', 'the third time', 'the fourth time', 'the fifth time', 'the sixth time', 'the seventh time', 'the eighth time', 'the ninth time', 'the tenth time'];
// (a run worth remarking on, not every day of it: three, five, a week, ten days, two weeks, three, four, then each month)
const MILESTONE = n => [3, 5, 7, 10, 14, 21, 28].includes(n) || (n >= 30 && n % 30 === 0);
const IMPL = Sub.IMPL_NAME, IMPL_ORDER = ['hand', 'spoon', 'hairbrush', 'paddle', 'belt'];
// (days in words: three days, a week, two weeks, a month, two months, a year)
function span(d) {
  if (d < 7) return `${NUM[d]} day${d === 1 ? '' : 's'}`;
  if (d < 28) return ['a week', 'two weeks', 'three weeks'][Math.floor(d / 7) - 1];
  if (d < 365) { const m = Math.max(1, Math.round(d / 30.4)); return m === 1 ? 'a month' : m < 12 ? `${NUM[m]} months` : 'a year'; }
  const y = Math.floor(d / 365); return y === 1 ? 'a year' : `${NUM[y] || y} years`;
}
function recall(S, x) {
  const M = S.memory, t = S.clock.t, F = {};
  if (!M || !S.created) return F;
  const rule = x.rule;
  if (rule && rule.type) {
    const same = M.log.filter(e => e.type === 'breach' && e.d.type === rule.type && e.t <= t && t - e.t < 14 * DAY);
    if (same.length >= 2) { const prev = same[same.length - 2]; if (t - prev.t >= HOUR) F.again = Memory.ago(t - prev.t); F.nth = NTH[same.length] || 'the umpteenth time'; }
  }
  let last = S.created; for (const e of M.log) if (e.type === 'breach' && e.t > last && e.t <= t) last = e.t;
  for (const b of S.breaches) if (b.t > last && b.t <= t) last = b.t;
  const clean = Math.floor((t - last) / DAY); if (clean >= 3) F.streak = span(clean); if (MILESTONE(clean)) F.milestone = span(clean);
  const met = dayOf(t, S.clock.tz) - dayOf(S.created, S.clock.tz); if (met >= 7) F.together = span(met);
  const sp = Memory.last(M, 'spanking', e => !!e.d.implement);
  if (sp && t - sp.t < 21 * DAY) {
    F.lastImpl = IMPL[sp.d.implement];
    if (x.implement) { F.impl = IMPL[x.implement]; const a = IMPL_ORDER.indexOf(x.implement), b = IMPL_ORDER.indexOf(sp.d.implement); if (a === b) F.sameImpl = F.impl; else if (a > b) F.harder = F.impl; }
  }
  if (MILESTONE(S.flags.tuckStreak || 0)) F.nights = NUM[S.flags.tuckStreak] || String(S.flags.tuckStreak);
  return F;
}
// (an anniversary of the day you met: a week, two weeks, three, then each month on its date, a year; null on any other day)
function anniversary(S, t) {
  if (!S.created) return null;
  const tz = S.clock.tz, d = dayOf(t, tz) - dayOf(S.created, tz);
  if (d === 7 || d === 14 || d === 21) return span(d);
  const a = new Date(S.created - tz * 60e3), b = new Date(t - tz * 60e3);   // (local dates: tz is minutes behind UTC, as localMin has it)
  if (d > 21 && a.getUTCDate() === b.getUTCDate()) { const m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(); if (m >= 1) return m % 12 === 0 ? (m === 12 ? 'a year' : `${NUM[m / 12] || m / 12} years`) : m === 1 ? 'a month' : `${NUM[m] || m} months`; }
  return null;
}
// (what's said draws on an Rng of its own, so which line comes up never changes what happens: the packs it deals from aren't in the save)
function lineRng(S) { const r = Rng.create(1); r.state = S.lineRng || (S.seed ^ 0x5bd1e995); return r; }
function line(S, key, _rng, extra) { const r = lineRng(S); try { return Lines.say(key, ctx(S, Object.assign({}, extra, { rng: r }))); } finally { S.lineRng = r.state; } }
const ruleById = (S, id) => S.rules.find(r => r.id === id) || Rules.BUILT_IN[id] || null;
const ruleOfType = (S, type) => S.rules.find(r => r.type === type);
const pressure = S => Math.min(1.2, Brat.pressure(S.needs, S.rel, S.sub) + 0.2 * (S.flags.spoil || 0) + withoutPush(S) + (groggy(S) ? 0.1 : 0) + (S.water && S.water.h < HEADACHE ? 0.1 * (HEADACHE - S.water.h) / HEADACHE : 0));
const asleep = S => S.activity.kind === 'asleep';
const busy = S => ['corner', 'lines', 'eating', 'chore'].includes(S.activity.kind);
// (at a meal, or a chore under way: it plays out as long as it takes, and nothing else is taken up, or given, till it's done)
const occupied = S => S.activity.kind === 'eating' || S.activity.kind === 'chore';
// (out at work: on their working days, between the hours you've set, as you are)
const isOut = S => S.activity.kind === 'out';
const weekday = (t, tz) => (((dayOf(t, tz) + 4) % 7) + 7) % 7;      // (0 Sunday … 6 Saturday: the first of January 1970 was a Thursday)
function atWork(S, t) {
  const W = S.schedule.work; if (!W) return false;
  const m = localMin(t, S.clock.tz);
  return W.days.includes(weekday(t, S.clock.tz)) && m >= Rules.minutesOf(W.from) && m < Rules.minutesOf(W.to);
}
const sulking = S => S.flags.sulkUntil > S.clock.t;
const applyRel = (S, d) => { for (const k in d) if (k in S.rel) S.rel[k] = r3(c01(S.rel[k] + d[k])); };
const applyNeeds = (S, d, k) => Needs.apply(S.needs, d, k);
// (their feelings for you, as they show: warm while they keep, as they start; hurt once they've worn some way down; guarded, keeping their
// distance, once they're nearly gone. Below RUN_OUT for two days, they ask for a serious talk)
const WARM = 0.6, GUARDED = 0.35, RUN_OUT = 0.15;
const feeling = S => (S.rel.desire >= WARM ? 'warm' : S.rel.desire >= GUARDED ? 'hurt' : 'guarded');

// ── The rules ──
function addRule(S, type, opts, now) {
  if (ruleOfType(S, type)) throw new Error('That rule’s already in force.');
  const r = Rules.make(type, opts, now == null ? S.clock.t : now); S.rules.push(r);
  Memory.add(S.memory, r.made, 'ruleAdded', { rule: r.id, type }, 0.4);
  return r;
}
// ── Their terms, changed ──
// Taking something out is yours, and done at once. Anything new, you ask them (askTerm): yes, and it's in; not yet, and it can be asked
// again in a week (TERM_AGAIN). Each needs what comes before it (Sub.TERM_NEEDS: corner time before bare, a spanking before implements,
// kisses before intimacy). Off limits is yours alone: ruled out, and it's gone from now and from later; let back in, it's for later, or in
// their terms as it was if they'd said yes to it before.
//   World.editTerms(S, terms, now) → { removed: [key], ask: [key] } · World.askTerm(S, key, now) → { ok, yes, text, expr } · World.termWait(S, now)
const TERM_AGAIN = 7 * DAY;
// (what each takes: their trust in you, as comfort; kisses and intimacy, their feelings warm too, and intimacy, fond of you)
const TERM_TRUST = { lines: 0.2, corner: 0.25, bare: 0.45, earlyBed: 0.2, privileges: 0.25, spanking: 0.4, implements: 0.55, kisses: 0.35, intimacy: 0.6 };
const termsYes = S => Object.keys(S.flags.trust || {});
function editTerms(S, T, now) {
  if (now != null) advance(S, now, { present: true });
  const had = Sub.termKeys(Sub.termsOf(S.sub.limits)), want = Sub.termsOf(Sub.limitsOf(T || {}, termsYes(S))), wanted = Sub.termKeys(want);
  const wait = termWait(S, S.clock.t);
  const ask = Sub.TERMS.filter(k => wanted.includes(k) && !had.includes(k) && !wait[k]), removed = had.filter(k => !wanted.includes(k));
  // (in now: what you've kept or taken out, and off limits as you've set it; what's new waits for them)
  const keep = Object.assign({}, want, { consequences: want.consequences.filter(k => had.includes(k)) });
  for (const k of ['bare', 'implements', 'kisses', 'intimacy']) keep[k] = want[k] && had.includes(k);
  S.sub.limits = Sub.limitsOf(keep, termsYes(S));
  if (removed.length) Memory.add(S.memory, S.clock.t, 'termsLess', { terms: removed }, 0.2);
  return { removed, ask };
}
function termWait(S, now) {
  const A = S.flags.termAsked || {}, out = {};
  for (const k in A) if (now - A[k] < TERM_AGAIN) out[k] = A[k] + TERM_AGAIN - now;
  return out;
}
// (not yet, and why: cross with you; not close enough, for kisses and intimacy; not trusting you enough yet)
function termNotYet(S, k) {
  if (sulking(S) || S.rel.resentment >= 0.3) return 'cross';
  if ((k === 'kisses' || k === 'intimacy') && feeling(S) !== 'warm') return 'close';
  if (k === 'intimacy' && (fondness(S) < 0.35 || S.rel.resentment >= 0.1)) return 'close';
  if (S.rel.comfort < TERM_TRUST[k] || feeling(S) === 'guarded') return 'trust';
  return null;
}
function askTerm(S, k, now) {
  if (!Sub.TERMS.includes(k)) throw new Error('No such term: ' + k);
  if (now != null) advance(S, now, { present: true });
  now = S.clock.t;
  const T = Sub.termsOf(S.sub.limits), has = x => Sub.termKeys(T).includes(x);
  if (has(k)) return { ok: true, yes: true, already: true, term: k };
  if (Sub.TERM_NEEDS[k] && !has(Sub.TERM_NEEDS[k])) return { ok: false, reason: 'needs', term: k };
  if (termWait(S, now)[k]) return { ok: false, reason: 'waiting', term: k };
  return withRng(S, rng => {
    const why = termNotYet(S, k), out = { ok: true, term: k, yes: !why }, A = S.flags.termAsked || (S.flags.termAsked = {});
    if (why) {
      A[k] = now; out.why = why; out.text = line(S, 'term_notYet_' + why, rng); out.expr = why === 'cross' ? 'pout' : 'shy';
      Memory.add(S.memory, now, 'termNotYet', { term: k }, 0.2); return out;
    }
    delete A[k];
    if (k === 'bare' || k === 'implements' || k === 'kisses' || k === 'intimacy') T[k] = true; else T.consequences = T.consequences.concat(k);
    S.sub.limits = Sub.limitsOf(T, termsYes(S));
    Memory.add(S.memory, now, 'termYes', { term: k }, 0.3);
    out.text = line(S, 'term_yes_' + k, rng) || line(S, 'term_yes', rng); out.expr = k === 'kisses' || k === 'intimacy' ? 'shy' : 'tender';
    if (k === 'kisses' || k === 'intimacy') out.blush = 1;
    return out;
  });
}
// ── You ──
// What they call you, and strangers (Sir, Ma'am, or neither: in role play); who you are and how you present; how you look, in a cuddle and
// with your hand in a spanking (skin, hair and its length, and a beard or not); and your work, when you're both out.
//   World.editYou(S, { title?, address?, identity?, presents?, look?, work? }, now) → S.player
const IDENTITY = ['man', 'woman', 'nonbinary'], PRESENTS = ['masc', 'fem', 'andro'];
const YOU_LOOK = { skin: '#d9a982', hair: '#4a3a30', hairStyle: 'short', face: 'none' }, YOU_STYLES = { hairStyle: ['short', 'long', 'shaved'], face: ['none', 'stubble', 'beard'] };
function youLook(P) {
  const l = (P && P.look) || {}, out = Object.assign({}, YOU_LOOK);
  for (const k in l) {
    if (YOU_STYLES[k]) { if (YOU_STYLES[k].includes(l[k])) out[k] = l[k]; }
    else if (k in YOU_LOOK && /^#[0-9a-f]{6}$/i.test(String(l[k]))) out[k] = String(l[k]).toLowerCase();
  }
  return out;
}
function editYou(S, o, now) {
  if (now != null) advance(S, now, { present: true });
  o = o || {};
  const P = S.player;
  if (o.title != null) { const t = String(o.title).trim().slice(0, 24); if (!t) throw new Error('What do {they} call{s} you?'); P.title = t; }
  if (o.address in ADDRESS) P.address = o.address;
  if (o.identity != null) { if (!IDENTITY.includes(o.identity)) throw new Error('No such identity: ' + o.identity); P.identity = o.identity; }
  if (o.presents != null) { if (!PRESENTS.includes(o.presents)) throw new Error('No such presentation: ' + o.presents); P.presents = o.presents; }
  if (o.look) P.look = youLook({ look: Object.assign({}, P.look || {}, o.look) });
  if ('work' in o) S.schedule = schedule(Object.assign({}, S.schedule, { work: o.work }));
  if ('askAboutYou' in o) P.askAboutYou = !!o.askAboutYou;
  return P;
}
// (their day, checked: up; breakfast, lunch and dinner; winding down; in bed; your work, if you work, and while you're at it, them out
// at work too (mode 'out'), working from home ('home') or at home and not working ('free'); and the day and time you look over their week together (review). Each in its order through the
// day from when they're up, past midnight if it runs on: breakfast once they're up, then lunch, then dinner, winding down after dinner,
// and bed after that. What isn't given is filled in (dayDefaults). Work starts once they're up, and finishes an hour or more before
// bed, so there's an evening.)
const HHMM = /^\d{1,2}:\d{2}$/;
const hm = m => { m = ((Math.round(m / 5) * 5 % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
// (what isn't given: breakfast half an hour after they're up, lunch at half twelve, dinner at half six, and winding down an hour before
// bed; or, for a day that doesn't fit those, spread through it the same way)
function dayDefaults(o) {
  const wake = Rules.minutesOf(o.wake), bed = Rules.minutesOf(o.bed), span = ((bed - wake) % 1440 + 1440) % 1440 || 1440, rel = m => ((m - wake) % 1440 + 1440) % 1440;
  let d = { breakfast: wake + 30, lunch: 12 * 60 + 30, dinner: 18 * 60 + 30, wind: bed - 60 };
  if (!(rel(d.breakfast) < rel(d.lunch) && rel(d.lunch) < rel(d.dinner) && rel(d.dinner) <= rel(d.wind) && rel(d.wind) < span))
    d = { breakfast: wake + Math.min(30, span * 0.04), lunch: wake + span * 0.3, dinner: wake + span * 0.65, wind: wake + Math.max(span * 0.85, span - 60) };
  return { breakfast: hm(d.breakfast), lunch: hm(d.lunch), dinner: hm(d.dinner), wind: hm(d.wind) };
}
function schedule(o) {
  for (const k of ['wake', 'bed']) if (!HHMM.test(o[k] || '')) throw new Error('A time is hh:mm.');
  const D = dayDefaults(o), M = o.meals || {}, R = o.review || {};
  const out = { wake: o.wake, bed: o.bed, meals: { breakfast: M.breakfast || D.breakfast, lunch: M.lunch || D.lunch, dinner: M.dinner || D.dinner }, wind: o.wind || D.wind,
    review: { day: Number.isInteger(R.day) && R.day >= 0 && R.day <= 6 ? R.day : 0, time: R.time || '19:00' }, work: null };
  for (const t of [out.meals.breakfast, out.meals.lunch, out.meals.dinner, out.wind, out.review.time]) if (!HHMM.test(t)) throw new Error('A time is hh:mm.');
  const wake = Rules.minutesOf(o.wake), rel = t => ((Rules.minutesOf(t) - wake) % 1440 + 1440) % 1440, span = rel(o.bed) || 1440;
  if (!(rel(out.meals.breakfast) < rel(out.meals.lunch) && rel(out.meals.lunch) < rel(out.meals.dinner) && rel(out.meals.dinner) < span)) throw new Error('Breakfast comes once {theyre} up, then lunch, then dinner, all before bed.');
  if (!(rel(out.meals.dinner) <= rel(out.wind) && rel(out.wind) < span)) throw new Error('Winding down comes after dinner, and before bed.');
  const W = o.work;
  if (!W) return out;
  for (const k of ['from', 'to']) if (!HHMM.test(W[k] || '')) throw new Error('A time is hh:mm.');
  const days = Array.isArray(W.days) ? W.days.filter(d => d >= 0 && d <= 6) : [1, 2, 3, 4, 5];
  if (!days.length) throw new Error('Which days do {they} work{s}?');
  const from = Rules.minutesOf(W.from), to = Rules.minutesOf(W.to), bedM = Rules.minutesOf(o.bed), bed = bedM < 6 * 60 ? bedM + 1440 : bedM;
  if (to <= from) throw new Error('Work has to finish after it starts.');
  if (from < wake) throw new Error('Work can’t start before {theyre} up.');
  if (to > bed - 60) throw new Error('Work has to finish an hour or more before {their} bedtime.');
  out.work = { from: W.from, to: W.to, days: Array.from(new Set(days)).sort(), mode: W.mode === 'home' || W.mode === 'free' ? W.mode : 'out' };
  return out;
}
// (their schedule, changed: checked as a new one is, what isn't changed kept. Out at work, or at it from home, when it changes: they're
// home, or done for the day, when the next step finds them outside it)
function editSchedule(S, o, now) {
  if (now != null) advance(S, now, { present: true });
  o = o || {};
  const cur = S.schedule, next = Object.assign({}, cur, o);
  next.meals = Object.assign({}, cur.meals, o.meals || {}); next.review = Object.assign({}, cur.review, o.review || {});
  if (!('wind' in o) && ('bed' in o) && cur.wind === dayDefaults(cur).wind) next.wind = null;      // (winding down kept an hour before bed, if it was)
  S.schedule = schedule(next);
  return S.schedule;
}
// (at work from home: their working day, while you're at yours; out: both of you gone)
const fromHome = S => !!(S.schedule.work && S.schedule.work.mode === 'home');
const outAt = (S, t) => atWork(S, t) && S.schedule.work.mode === 'out';
function editRule(S, id, opts) {
  const r = S.rules.find(x => x.id === id); if (!r) return null;
  if (opts.params) { const test = Rules.make(r.type, { params: Object.assign({}, r.params, opts.params) }); r.params = test.params; }
  if (opts.strictness && Rules.STRICT[opts.strictness]) r.strictness = opts.strictness;
  if ('label' in opts) r.label = opts.label ? String(opts.label).slice(0, 60) : null;
  return r;
}
function removeRule(S, id) { const i = S.rules.findIndex(x => x.id === id); if (i < 0) return false; S.rules.splice(i, 1); return true; }

// ── Breaches, and the evidence they leave ──
function breach(S, rng, rule, how, t, extra) {
  const b = Object.assign({ id: uid(S, 'b'), rule: rule.id, type: rule.type, t, how, deliberate: false, status: how === 'hidden' || how === 'evidence' ? 'unknown' : 'known' }, extra || {});
  S.breaches.push(b);
  if (!rule.builtIn) rule.broken++;
  calMark(S, t, 'r:' + rule.id, { b: b.id });
  Memory.add(S.memory, t, 'breach', { rule: rule.id, type: rule.type, how, deliberate: b.deliberate }, b.deliberate ? 0.6 : 0.45);
  return b;
}
// (out of your sight: they cover it up, or it leaves evidence. In front of you: mostly caught, unless they're sly about it.)
// (extra.what: what they were doing, where what's left behind depends on it: staying up, at the telly, a game or a book)
function outOfSight(S, rng, rule, t, present, extra) {
  const E = Rules.evidence(rule, extra && extra.what);
  if (present && rng.chance(0.85 - 0.4 * S.sub.resist.covert)) return breach(S, rng, rule, 'caught', t, extra);
  if (!E) return breach(S, rng, rule, 'hidden', t, extra);
  if (rng.chance(Math.min(0.9, E.hide * 1.5 * S.sub.resist.covert))) return breach(S, rng, rule, 'hidden', t, extra);
  return leaveEvidence(S, rng, rule, t, extra);
}
// (broken, and it left something behind)
function leaveEvidence(S, rng, rule, t, extra) {
  const E = Rules.evidence(rule, extra && extra.what), b = breach(S, rng, rule, 'evidence', t, extra);
  const ev = { id: uid(S, 'e'), breach: b.id, rule: rule.id, kind: E.kind, text: Rules.fill(E.text, rule.params), proof: E.proof, t, expires: t + E.hours * HOUR, found: false };
  S.evidence.push(ev); b.evidence = ev.id;
  return b;
}
const known = S => S.breaches.filter(b => b.status === 'known');

// ── The calendar ──
// What you'd see on the fridge: each day, each house rule kept or broken, and their day's two fixed points, up on time and to bed on time.
// Kept as it happens (S.calendar.days[day][row]: kept, the breaches that day, late or on time), twelve weeks of it. What's shown is only what
// you know: a breach you haven't found doesn't show, and one you have shows as it stands now: broken, owned up, owed, dealt with, let go, or
// let slide.
//   World.calendar(S, week) → { from, days: [day…7], rows: [{ key, label }], cells: { [key]: [mark | null ×7] }, today } (week: 0 this week,
//   -1 last week…; days Monday to Sunday) · World.CAL_MARKS
const CAL_KEEP = 84, CAL_MARKS = ['broken', 'owed', 'slid', 'owned', 'excused', 'dealt', 'late', 'kept', 'ill'];
// (an older save: filled in from what's remembered, the breaches and the rules kept)
function calInit(S) {
  if (S.calendar) return S.calendar;
  const C = S.calendar = { days: {} }, put = (t, key) => { const d = dayOf(t, S.clock.tz), D = C.days[d] || (C.days[d] = {}); return D[key] || (D[key] = {}); };
  for (const b of S.breaches) { const x = put(b.t, 'r:' + b.rule); x.b = (x.b || []).concat([b.id]); }
  for (const e of (S.memory && S.memory.log) || []) if (e.type === 'kept' && e.d.rule) { const x = put(e.t, 'r:' + e.d.rule); x.kept = (x.kept || 0) + 1; }
  return C;
}
function calMark(S, t, key, o) {
  const C = calInit(S), d = dayOf(t, S.clock.tz), D = C.days[d] || (C.days[d] = {}), x = D[key] || (D[key] = {});
  if (o.kept) x.kept = (x.kept || 0) + 1;
  if (o.b) x.b = (x.b || []).concat([o.b]);
  if (o.late != null) x.late = !!o.late;
  if (o.ill) x.ill = true;
  for (const k of Object.keys(C.days)) if (+k < d - CAL_KEEP) delete C.days[k];
}
function calStatus(S, id) {
  const b = S.breaches.find(x => x.id === id); if (!b) return null;
  if (b.status === 'unknown' || b.status === 'missed') return null;
  if (b.status === 'known') return b.how === 'owned' || b.confessed || b.ownedAsked ? 'owned' : 'broken';
  return { owed: 'owed', dealt: 'dealt', excused: 'excused', slid: 'slid' }[b.status] || null;
}
function calendar(S, week) {
  const today = dayOf(S.clock.t, S.clock.tz), monday = today - ((today + 3) % 7) + 7 * (week || 0), days = [0, 1, 2, 3, 4, 5, 6].map(i => monday + i);
  return Object.assign({ from: monday, today }, calCells(S, days));
}
function calCells(S, days) {
  const C = calInit(S).days, rows = [{ key: 'up', label: 'Up on time' }];
  if (!ruleOfType(S, 'bedtime')) rows.push({ key: 'bed', label: 'To bed on time' });
  for (const r of S.rules) rows.push({ key: 'r:' + r.id, label: Rules.label(r) });
  // (the rules everyone has, owning up and the like: only in a week they come up)
  for (const id of Object.keys(Rules.BUILT_IN)) { const key = 'r:' + Rules.BUILT_IN[id].id; if (!rows.some(x => x.key === key) && days.some(d => C[d] && C[d][key] && (C[d][key].b || []).some(b => calStatus(S, b)))) rows.push({ key, label: Rules.label(Rules.BUILT_IN[id]) }); }
  const cells = {};
  for (const row of rows) cells[row.key] = days.map(d => {
    const x = C[d] && C[d][row.key]; if (!x) return null;
    const marks = (x.b || []).map(b => calStatus(S, b)).filter(Boolean);
    if (x.late != null) marks.push(x.late ? 'late' : 'kept');
    if (x.kept) marks.push('kept');
    if (x.ill) marks.push('ill');
    return marks.sort((a, b) => CAL_MARKS.indexOf(a) - CAL_MARKS.indexOf(b))[0] || null;
  });
  return { days, rows, cells };
}

// ── The review: looking over their week together ──
// On the review day, at its time (their schedule), awake, home and well, they ask "How was our week?" It keeps for six hours, then lapses
// (a little hurt: you didn't come). Looked over, the last seven days are graded on what wasn't answered for: what's been dealt with, let go
// or owed a spanking doesn't count against them again. Good: praise, a treat too, or a nod. Mixed: a talk, or light maintenance. Poor:
// maintenance, firmer the poorer, or a talk, or leave it (and leaving a poor week costs, as letting things slide does). Maintenance from the
// review settles the week's open breaches as dealt with; what slid is marked looked over. After two poor weeks they expect it at a poor
// review; a talk instead surprises them. Mid-week, a pattern on the calendar (one row missed three times, or three things unanswered in two
// days) opens a talk or maintenance there and then, and maintenance then counts as the week's. More than twice in seven days stays harsh.
//   World.weekReport(S, now) → { grade, kept, lapses, unanswered, ids, worst } · World.reviewOpen(S, now) → { ok, report, opts, expect, text }
//   · World.reviewAnswer(S, how, now) → { ok, say, text, maintenance? } (how: praise | treat | nod | talk | maintenance | leave)
//   · World.weekPattern(S, now) → { label } | null · World.weekTalk(S, how, now) (how: talk | maintenance)
const REVIEW_LAPSE = 6 * HOUR, LAPSE_MARKS = ['broken', 'slid', 'late', 'owned'];
function weekReport(S, now, span) {
  const today = dayOf(now, S.clock.tz), n = span || 7, days = Array.from({ length: n }, (_, i) => today - n + 1 + i), c = calCells(S, days);
  const from = (days[0] * 1440 + S.clock.tz) * MIN, cnt = {}, per = [];
  for (const r of c.rows) { let bad = 0; for (const m of c.cells[r.key]) if (m) { cnt[m] = (cnt[m] || 0) + 1; if (LAPSE_MARKS.includes(m)) bad++; } per.push([r.label, bad]); }
  const open = S.breaches.filter(b => b.t >= from && b.t <= now && ((b.status === 'known' && !b.owed) || (b.status === 'slid' && !b.reviewed)));
  const kept = cnt.kept || 0, lapses = (cnt.broken || 0) + (cnt.slid || 0) + 0.5 * ((cnt.owned || 0) + (cnt.late || 0)), ratio = lapses / Math.max(1, kept + lapses);
  const grade = open.length <= 1 && ratio < 0.15 ? 'good' : open.length >= 5 || ratio >= 0.35 ? 'poor' : 'mixed';
  const worst = per.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  return { grade, kept, lapses: r3(lapses), unanswered: open.length, ids: open.map(b => b.id), worst, most: per.reduce((m, x) => Math.max(m, x[1]), 0) };
}
function reviewStep(S, t1, ev) {
  const P = S.pending.find(p => p.kind === 'review');
  if (P && t1 - P.t > REVIEW_LAPSE) {
    S.pending = S.pending.filter(p => p !== P); S.review = null;
    applyNeeds(S, { attention: -0.05, structure: -0.03 }); Memory.add(S.memory, t1, 'reviewMissed', {}, 0.4);
    ev.push({ t: t1, type: 'reviewLapsed' });
  }
  const R = S.schedule && S.schedule.review; if (!R || S.bond.status !== 'together') return;
  const d = dayOf(t1, S.clock.tz);
  if (S.flags.reviewDay === d || weekday(t1, S.clock.tz) !== R.day || localMin(t1, S.clock.tz) < Rules.minutesOf(R.time)) return;
  if (S.ill || S.scene || ['asleep', 'out', 'poorly'].includes(S.activity.kind)) return;
  S.flags.reviewDay = d;
  // (not their first few days: a week of it to look over)
  const first = Math.min(...Object.keys(calInit(S).days).map(Number).concat([d]));
  if (d - first < 3) return;
  const text = line(S, 'review_ask');
  S.pending.push({ id: uid(S, 'p'), kind: 'review', t: t1, text });
  S.inbox.push({ t: t1, kind: 'review', text });
  ev.push({ t: t1, type: 'page', what: 'review', text });
}
const poorRun = S => { let n = 0; for (const e of S.memory.log.slice().reverse()) if (e.type === 'review') { if (e.d.grade === 'poor') n++; else break; } return n; };
const weekAnswered = (S, now) => S.flags.weekMaint != null && now - S.flags.weekMaint < 6 * DAY;
function reviewOpen(S, now) {
  advance(S, now, { present: true });
  if (!S.pending.some(p => p.kind === 'review')) return { ok: false, reason: 'none' };
  const R = weekReport(S, now), expect = R.grade === 'poor' && poorRun(S) >= 2, answered = weekAnswered(S, now);
  let opts = { good: ['praise', 'treat', 'nod'], mixed: ['talk', 'maintenance', 'leave'], poor: ['maintenance', 'talk', 'leave'] }[R.grade];
  if (answered || !Sub.allows(S.sub, 'spanking') || maintWeek(S, now) >= MAINT_WEEK) opts = opts.filter(o => o !== 'maintenance');
  S.review = { grade: R.grade, ids: R.ids, unanswered: R.unanswered, expect, t: now };
  return withRng(S, rng => ({ ok: true, report: R, opts, expect, answered, text: line(S, R.grade === 'good' ? 'review_good' : expect ? 'review_poorExpect' : 'review_' + R.grade, rng) }));
}
// (how firm, from the review: light for a mixed week; for a poor one, more the more that was left unanswered; less if they've been spanked lately)
function reviewSev(S, grade, unanswered, now) {
  const base = grade === 'poor' ? Math.min(3.4, MAINT_SEV + 0.15 * Math.max(0, unanswered - 4)) : MAINT_LEAST;
  return r3(Math.max(MAINT_LEAST, base - (MAINT_SEV - maintSev(S, now))));
}
function lookedOver(S, ids) { for (const b of S.breaches) if (ids.includes(b.id) && b.status === 'slid') b.reviewed = true; }
function reviewAnswer(S, how, now) {
  const V = S.review; if (!V) return { ok: false, reason: 'none' };
  advance(S, now, { present: true });
  S.pending = S.pending.filter(p => p.kind !== 'review'); S.review = null;
  Memory.add(S.memory, now, 'review', { grade: V.grade, how, unanswered: V.unanswered }, how === 'praise' || how === 'treat' ? 0.6 : 0.45);
  if (how === 'maintenance') { S.flags.reviewMaint = { t: now, sev: reviewSev(S, V.grade, V.unanswered, now), ids: V.ids }; return { ok: true, maintenance: true, say: youLine(S, 'review_maint') }; }
  let key = 'review_' + how;
  if (how === 'praise' || how === 'treat') { applyNeeds(S, { attention: 0.12, structure: 0.05, fun: how === 'treat' ? 0.15 : 0 }); S.sub.resist.covert = r3(c01(S.sub.resist.covert - 0.005)); key = how === 'treat' ? 'review_treat' : 'review_praised'; }
  else if (how === 'nod') applyNeeds(S, { attention: 0.04, structure: 0.03 });
  else if (how === 'talk') { if (V.expect) { applyNeeds(S, { attention: 0.04, structure: -0.02 }); key = 'review_talkExpect'; } else { applyNeeds(S, { attention: 0.06, structure: 0.04 }); applyRel(S, { defiance: -0.02 }); } }
  else if (how === 'leave') { if (V.grade === 'poor') { applyNeeds(S, { structure: -0.06 }); applyRel(S, { defiance: 0.02 }); } }
  if (how !== 'leave') lookedOver(S, V.ids);
  return withRng(S, rng => ({ ok: true, say: youLine(S, 'review_' + (how === 'praise' ? 'praise' : how)), text: line(S, key, rng) }));
}
// (mid-week: a pattern, plain on the calendar)
function weekPattern(S, now) {
  if (S.pending.some(p => p.kind === 'review') || weekAnswered(S, now) || S.bond.status !== 'together') return null;
  const W = weekReport(S, now), two = weekReport(S, now, 2);
  if (W.most >= 3) return { label: W.worst[0], report: W };
  if (two.unanswered >= 3) return { label: two.worst[0] || null, report: W };
  return null;
}
function weekTalk(S, how, now) {
  advance(S, now, { present: true });
  const P = weekPattern(S, now); if (!P) return { ok: false, reason: 'none' };
  Memory.add(S.memory, now, 'weekTalk', { how }, 0.4);
  if (how === 'maintenance') {
    if (!Sub.allows(S.sub, 'spanking')) return { ok: false, reason: 'terms' };
    S.flags.reviewMaint = { t: now, sev: reviewSev(S, P.report.grade === 'good' ? 'mixed' : P.report.grade, P.report.unanswered, now), ids: P.report.ids, mid: true };
    return { ok: true, maintenance: true, say: youLine(S, 'week_maint') };
  }
  applyNeeds(S, { attention: 0.05, structure: 0.04 }); applyRel(S, { defiance: -0.015 }); lookedOver(S, P.report.ids);
  return withRng(S, rng => ({ ok: true, say: youLine(S, 'week_talk'), text: line(S, 'week_talked', rng) }));
}
function kept(S, rule, t, ev) {
  rule.kept++; applyNeeds(S, { structure: 0.03 * Rules.severity(rule) }); calMark(S, t, 'r:' + rule.id, { kept: true });
  Memory.add(S.memory, t, 'kept', { rule: rule.id }, 0.15);
  if (ev) ev.push({ t, type: 'kept', rule: rule.id });
}

// ── Their own time: the telly, a game at the desk, a book from the shelf ──
// Awake, at a loose end (not busy, not sulking), they start something now and then: what they like more often (their favourite pastime, if
// it's a film or video games; a book, the less playful they are, or if they've one on the go). It draws on an Rng of its own, like what's
// said, so the rest of their day plays out as it would have.
// Grounded, it's only books, unless they're really naughty: brat pressure well past where they start acting up (NAUGHTY), and the more
// defiant, the likelier. Then, out of your sight, they take the telly or a game back anyway: a breach of their grounding (Rules.GROUNDED)
// that leaves its trace, or doesn't, and if you come back while it's still on, they're caught at it. In front of you, it's bratting: they
// put it on to see what you'll do (bratAct).
// Staying up past their bedtime is at something of their own, too (stayUp): what they were at, or what they'd choose, the same way. Only a
// book read in bed keeps the rule: that's in bed, as the rule asks.
// Poorly, in bed, they pass the time there (poorlyPastime): a book, or the telly from bed (grounded, only a book), now and then, as at any
// loose end. It keeps them from being bored stiff by the end of a cold, if not quite as well as being up and about. (S.pastime.ill)
const PASTIMES = {
  tv: { at: ['sofa'], mins: [30, 90], privilege: true },
  games: { at: ['desk'], mins: [30, 120], privilege: true },
  reading: { at: ['sofa', 'bed', 'table'], mins: [20, 60] },
  // (at the table: patience with a pack of cards, a drawing, a jigsaw)
  cards: { at: ['table'], mins: [20, 50] },
  drawing: { at: ['table'], mins: [30, 60] },     // (a sitting of their own: about as long as a drawing takes)
  puzzle: { at: ['table'], mins: [40, 120] },
  // (at the desk with you: their own things, letters and forms and a course; only ever started with you, never of their own accord)
  desk: { at: ['desk'], mins: [25, 55], together: true },
};
// (which of their pastimes is the favourite they told you, as you'd play it with them; and back)
const AS_PLAYED = { tv: 'a film', games: 'video games', cards: 'cards', drawing: 'drawing', puzzle: 'a puzzle' };
const BOOKS = ['a detective story', 'a book of sea stories', 'a fantasy novel', 'a book of ghost stories'];     // (the shelf's four, left to right)
const BOOK_MINS = [180, 420], PASTIME_RATE = 1.2, PASTIME_GAP = 15 * MIN;
const IN_BED = ['reading', 'tv'], ILL_PASTIME_RATE = 3;     // (poorly, what they can do from bed, and how soon they take it up)
function pastRng(S, fn) { const r = Rng.create(1); r.state = S.pastRng || (S.seed ^ 0x2545f491); try { return fn(r); } finally { S.pastRng = r.state; } }
const NAUGHTY = 0.8, COMPLIANCE_FADE = 0.1;
const FEND = 0.3, FENDED = 0.35, NAP = 0.35, NAP_MINS = [45, 75], WASH_FROM = 17 * 60;
const sneaks = (S, rng) => { const P = pressure(S); return P > NAUGHTY && rng.chance(Math.min(0.7, 1.5 * (P - NAUGHTY) + 0.5 * S.rel.defiance)); };
// (what they'd choose, and how likely each: with their privileges, or without; or, sneaking, only what's been taken away)
function pastimeOptions(S, privileges, only) {
  const fav = S.sub.prefs.pastime, play = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful;
  const opts = [['reading', 1.2 - 0.6 * play + (S.room.book ? 0.8 : 0)], ['cards', fav === 'cards' ? 1.8 : 0.3 + 0.4 * play],
    ['drawing', fav === 'drawing' ? 1.8 : 0.4], ['puzzle', fav === 'a puzzle' ? 1.8 : 0.5 - 0.2 * play]];
  if (privileges) opts.push(['tv', fav === 'a film' ? 2.2 : 1], ['games', fav === 'video games' ? 2.2 : 0.4 + 0.8 * play]);
  return only ? opts.filter(([k]) => PASTIMES[k].privilege) : opts;
}
// (what they'd pick for themselves: not a drawing while one's waiting to be shown you)
const ownPick = (S, opts) => (S.pending.some(p => p.kind === 'drawing') ? opts.filter(([k]) => k !== 'drawing') : opts);
// (at a loose end: up, free, not sulking (sulkingToo: or sulking), and not waiting on you for aftercare or a talk)
// (with you, for a while (S.focus), they aren't: nothing of their own takes them off it, but bedtime's deadline still comes)
// (anyBond: a talk raised about the arrangement doesn't keep them from bed)
const atLooseEnd = (S, t, sulkingToo, anyBond) => S.activity.kind === 'idle' && (sulkingToo || !(S.flags.sulkUntil > t)) && !S.scene && (anyBond ? S.bond.status !== 'ended' : S.bond.status === 'together') && !S.pending.some(p => p.kind === 'aftercare') && !S.focus && !S.snap && !S.puzzle && !S.race && !S.cuddle;
// (the morning shower, as it comes round: once they're up and free; a day that's gone by without it, it's gone too)
function morningWash(S, t, ev) {
  const at = S.flags.washAt; if (!at || t < at) return;
  if (dayOf(at, S.clock.tz) !== dayOf(t, S.clock.tz) || S.flags.washedDay === dayOf(t, S.clock.tz)) { S.flags.washAt = null; return; }
  if (S.focus || S.cuddle || (!atLooseEnd(S, t) && !(S.activity.kind === 'idle' && S.pastime))) return;
  S.flags.washAt = null; stopPastime(S, t, ev);
  applyNeeds(S, { clean: 0.8 }); today(S).washed = 'morning'; showered(S, t, ev);
  ev.push({ t, type: 'washed', morning: true });
}
// (washed today, however it came about: a shower rule's kept then, once, and not again when its time comes round, when they may be asleep)
function showered(S, t, ev) {
  const day = dayOf(t, S.clock.tz), rule = ruleOfType(S, 'shower');
  S.flags.washedDay = day; S.flags.willWash = true;
  if (rule && S.flags.showerKept !== day) { S.flags.showerKept = day; kept(S, rule, t, ev); }
}
function pastimes(S, t0, t1, present, ev) {
  const P = S.pastime;
  if (P) {
    const late = P.late && S.activity.kind === 'upLate', grounded = S.flags.groundedUntil > t1;
    // (back while they're at what they were grounded from, unbeknown to you: caught at it, and it goes off)
    if (P.sneak && present && grounded) { const b = S.breaches.find(x => x.id === P.sneak); if (b && b.status === 'unknown') { caughtSneaking(S, b, t1, ev); stopPastime(S, t1, ev); return; } }
    // (back while they're at it, sat down to it before making the bed, and it's still not made: caught at it)
    if (P.unmade && present) { delete P.unmade; const rule = bedFirst(S); if (rule) pastRng(S, r => caughtUnmade(S, rule, P.what, t1, r, ev)); }
    const over = P.ill ? S.activity.kind !== 'poorly' : P.at === 'inBed' ? S.activity.kind !== 'asleep' : late || (S.focus && S.activity.kind === 'idle') ? false : !atLooseEnd(S, t1) || (PASTIMES[P.what].privilege && grounded && !P.sneak);
    if (over || t1 >= P.until) { const sat = !over && P.what === 'drawing' && !P.late; stopPastime(S, t1, ev); if (sat) bringDrawing(S, t1, ev); }
    return;
  }
  if (S.activity.kind === 'poorly') return poorlyPastime(S, t0, t1, ev);
  if (!atLooseEnd(S, t1) || t1 - (S.flags.pastimeEnd || 0) < PASTIME_GAP) return;
  const first = bedFirst(S);
  if (first && bedPlan(S).keep) return;
  pastRng(S, rng => {
    if (!rng.chance(1 - Math.exp(-PASTIME_RATE * (t1 - t0) / HOUR))) return;
    const grounded = S.flags.groundedUntil > t1, wind = windingDown(S, t1), sneak = grounded && !present && !wind && sneaks(S, rng);
    const what = rng.weighted(ownPick(S, pastimeOptions(S, (!grounded || sneak) && !wind, sneak))), D = PASTIMES[what];
    startPastime(S, what, rng.pick(D.at), t1, rng.int(D.mins[0], D.mins[1]), rng, ev);
    if (sneak) brokeGrounding(S, what, t1, false, rng, ev);
    if (first) satDownUnmade(S, first, what, t1, present, rng, ev);
  });
}
// (poorly, in bed: a book, or the telly from bed, soon after the last, with nothing else to do; grounded, only a book. Only what's there: the
// telly once it's been brought round to the foot of the bed, a book once there's one by it (illAsk). Not while you're with them, or in the
// gap after one. On the cold's own Rng, so what they'd have taken up once they're better is as it would have been)
function poorlyPastime(S, t0, t1, ev) {
  if (S.focus || S.scene || S.cuddle || t1 - (S.flags.pastimeEnd || 0) < PASTIME_GAP) return;
  healthRng(S, rng => {
    if (!rng.chance(1 - Math.exp(-ILL_PASTIME_RATE * (t1 - t0) / HOUR))) return;
    const opts = pastimeOptions(S, !(S.flags.groundedUntil > t1)).filter(([k]) => IN_BED.includes(k) && illHas(S, k)); if (!opts.length) return;
    const what = rng.weighted(opts), D = PASTIMES[what];
    startPastime(S, what, S.ill.up ? 'sofa' : 'inBed', t1, rng.int(D.mins[0], D.mins[1]), rng, ev); S.pastime.ill = true;
  });
}
// (the bed rule's morning: the bed made first thing, before anything of their own. Meaning to keep it, they don't sit down to a pastime
// till it's made; not, they do, and that's the rule broken: in front of you, caught at it, the bed unmade and them at the telly; out of
// your sight, caught if you're back while they're still at it and it's still not made, and if not, it's the half hour's to find. Once a
// morning: caught, the half hour's up and it isn't counted again (makeBed).)
const bedFirst = S => { const rule = ruleOfType(S, 'bed'); return rule && S.flags.bedBy && S.room.bed !== 'made' && !S.flags.bedBroke && !S.ill ? rule : null; };
const bedPlan = S => S.flags.bedPlan || (S.flags.bedPlan = choreRng(S, r => planBed(S, r)));
function satDownUnmade(S, rule, what, t, present, rng, ev) { if (present) caughtUnmade(S, rule, what, t, rng, ev); else S.pastime.unmade = true; }
function caughtUnmade(S, rule, what, t, rng, ev) {
  const b = breach(S, rng, rule, 'caught', t, { unmade: what }); b.knownAt = t; S.flags.bedBroke = b.id;
  ev.push({ t, type: 'breach', rule: rule.id, how: 'caught', breach: b.id, unmade: what, text: line(S, 'caught_unmade', rng, { rule }), mood: 'shy' });
}
// (their grounding broken: in front of you, on purpose, and caught; out of your sight, it leaves its trace, or they cover it up. quiet: it's
// bratting, which tells you itself)
function brokeGrounding(S, what, t, present, rng, ev, quiet) {
  const b = present ? breach(S, rng, Rules.GROUNDED, 'caught', t, { what, deliberate: true }) : outOfSight(S, rng, Rules.GROUNDED, t, false, { what });
  if (b.status === 'known') b.knownAt = t;
  if (S.pastime) S.pastime.sneak = b.id;
  if (!quiet) ev.push({ t, type: 'breach', rule: Rules.GROUNDED.id, how: b.how, breach: b.id });
  return b;
}
// (caught at it after all: what it left behind goes, and it's known)
function caughtSneaking(S, b, t, ev) {
  b.how = 'caught'; b.status = 'known'; b.knownAt = t;
  S.evidence = S.evidence.filter(e => e.breach !== b.id); b.evidence = null;
  ev.push({ t, type: 'breach', rule: b.rule, how: 'caught', breach: b.id });
}
// (staying up past their bedtime: at what they were at, if it wasn't a book in bed; or at what they'd choose. Grounded, only a book, unless
// they're really naughty: then the telly or a game, and their grounding's broken too. A book, up late, is read on the sofa or at the table.)
// (want: the sandbox's, what they stay up at, whatever the odds)
function stayUp(S, t, mins, present, rng, ev, want) {
  const P = S.pastime, grounded = S.flags.groundedUntil > t;
  let what = null, at = null, sneak = false;
  if (P && P.at !== 'inBed' && P.at !== 'bed' && (!want || want === P.what) && !(PASTIMES[P.what].privilege && grounded && !P.sneak)) { what = P.what; at = P.at; }
  else {
    stopPastime(S, t, ev);
    pastRng(S, r => {
      sneak = want ? grounded && !!PASTIMES[want].privilege : grounded && sneaks(S, r);
      what = want || r.weighted(ownPick(S, pastimeOptions(S, !grounded || sneak, sneak)));
      at = r.pick(PASTIMES[what].at.filter(x => x !== 'bed'));
    });
  }
  S.activity = { kind: 'upLate', since: t, until: t + mins * MIN, what };
  if (P && S.pastime === P) Object.assign(P, { until: S.activity.until, late: true });
  else { startPastime(S, what, at, t, mins, rng, ev); S.pastime.late = true; }
  if (sneak) brokeGrounding(S, what, t, present, rng, ev);
  return what;
}
function startPastime(S, what, at, t, mins, rng, ev) {
  if (what === 'reading') {
    if (!S.room.book) S.room.book = { slot: rng.int(0, BOOKS.length - 1), read: 0, of: rng.int(BOOK_MINS[0], BOOK_MINS[1]) };
    S.room.book.at = 'reading';
  }
  if (what === 'drawing' && !art(S).wip) art(S).wip = newDrawing(S, rng, t);
  S.pastime = { what, at, since: t, until: t + mins * MIN };
  if (S.activity.kind === 'idle' || S.activity.kind === 'poorly') noteDid(S, what);
  if (ev) ev.push({ t, type: 'pastime', what, at });
}
// (stopped, or done: a book finished goes back on the shelf; one that isn't, on the bedside table)
function stopPastime(S, t, ev) {
  const P = S.pastime; if (!P) return; S.pastime = null; S.flags.pastimeEnd = t;
  if (P.what === 'drawing') drew(S, t, Math.max(0, Math.min(t, P.until) - P.since) / MIN, ev);
  if (P.what === 'reading' && S.room.book) {
    const B = S.room.book; B.read = Math.round(B.read + Math.max(0, Math.min(t, P.until) - P.since) / MIN);
    if (B.read >= B.of) { S.room.book = null; Memory.add(S.memory, t, 'book', { title: BOOKS[B.slot] }, 0.25); if (ev) ev.push({ t, type: 'bookDone', title: BOOKS[B.slot] }); }
    else B.at = 'bedside';
  }
  if (ev) ev.push({ t, type: 'pastimeEnd', what: P.what });
}
// (in bed for the night, with a book on the go: a few pages first, now and then)
function readInBed(S, t) {
  const B = S.room.book; if (!B || B.at !== 'bedside') return;
  pastRng(S, rng => { if (rng.chance(0.6)) { B.at = 'reading'; S.pastime = { what: 'reading', at: 'inBed', since: t, until: t + rng.int(10, 35) * MIN }; } });
}

// ── Their drawings ──
// A drawing is a record (S.art.wip while it's on the go, then S.art.list): what it's of, the part they weren't sure of, how good it came
// out (q: their skill, which grows with every minute they draw, and the day's luck), and how proud they are of it. Everything said about it
// comes from the record, and js/ui/drawing.js draws it from the same. It takes a few sittings. Finished and proud of it, they bring it to
// you (a request: S.pending kind 'drawing', for six hours); otherwise it waits till you ask, or tap them: the newest one, for a day, and
// the older ones are put away with the rest, not brought up again. One waiting to be shown you, they don't pick up the pencils again of
// their own accord till you've seen it. Your answer: praise it, thank them for it (it's yours to keep), or put it on the fridge, the most of
// all. The fridge holds three; full, one comes down first. Not now, and they're a little let down.
//   S.art: { skill, n, wip, list: [drawing], fridge: [drawing] } · a drawing: { id, subject, part, q, pride, mins, need, seed, t, status }
//   (status: 'new', then 'praised' | 'given' | 'fridge' | 'declined')
// (m: about how long it takes, in minutes of steady drawing)
const DRAW = {
  plant: { thing: 'the plant', parts: ['the leaves', 'the pot'], w: 1, m: 45 },
  window: { thing: 'the window', parts: ['the curtains', 'the stars'], w: 1, m: 50 },
  cat: { thing: 'a cat', parts: ['its paws', 'the tail'], w: 0.8, m: 40 },
  telly: { thing: 'the telly', parts: ['the aerial', 'the screen'], w: 0.6, m: 35 },
  flowers: { thing: 'some flowers', parts: ['the petals', 'the vase'], w: 0.8, m: 40 },
  house: { thing: 'a house by the sea', parts: ['the waves', 'the roof'], w: 0.7, m: 55 },
};
// (how long one takes: its subject, quicker the better they are at it, and a little luck, settled when they start it; and each sitting, their
// mood: settled, they get on; low or restless, slower. Finished partway through a sitting, they carry on at it, touching it up, till the
// sitting's over, and it's done then: their skill, which every minute adds to, is what it comes out as.)
const FRIDGE = 4, PROUD = 0.6, SHOW_HOURS = 6, SHY_HOURS = 24, SKILL_PER_MIN = 0.0005;
const drawNeed = (S, D, rng) => Math.round(D.m * (1.25 - 0.5 * art(S).skill) * (0.85 + 0.3 * rng.next()));
const drawPace = S => Math.max(0.75, Math.min(1.15, 0.7 + 0.5 * Needs.mood(S.needs)));
function art(S) {
  if (!S.art) { const h = Math.abs(Math.sin((S.seed || 1) * 12.9898) * 43758.5453) % 1; S.art = { skill: r3(0.15 + 0.3 * h), n: 0, wip: null, list: [], fridge: [] }; }
  return S.art;
}
function newDrawing(S, rng, t) {
  const A = art(S), subject = rng.weighted(Object.entries(DRAW).map(([k, D]) => [k, D.w])), D = DRAW[subject];
  return { id: 'd' + (++A.n), subject, part: rng.pick(D.parts), q: null, pride: null, mins: 0, need: drawNeed(S, D, rng), seed: rng.int(1, 2 ** 30), t, status: 'new' };
}
// (drawn for a while: their skill grows with it, and the drawing on the go gets on; done, it's finished)
function drew(S, t, mins, ev) {
  const A = art(S); if (!A.wip || mins <= 0) return;
  A.skill = r3(Math.min(0.95, A.skill + SKILL_PER_MIN * mins)); A.wip.mins = Math.round(A.wip.mins + mins * drawPace(S));
  if (A.wip.mins >= A.wip.need) pastRng(S, rng => finishDrawing(S, t, rng, ev));
}
function finishDrawing(S, t, rng, ev, force) {
  const A = art(S), d = A.wip; if (!d) return null; A.wip = null;
  const play = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful;
  d.q = r3(c01(0.1 + 0.85 * A.skill + (rng.next() - 0.5) * 0.24));
  d.pride = r3(force && force.proud != null ? (force.proud ? 0.85 : 0.3) : c01(d.q + (rng.next() - 0.5) * 0.5 + 0.1 * (S.rel.desire - 0.5) + 0.05 * (play - 0.5)));
  d.done = t; d.mins = Math.max(d.mins, d.need);
  A.list = [d].concat(A.list).slice(0, 8);
  const proud = d.pride >= PROUD && S.bond.status === 'together';
  if (proud) { S.pending = S.pending.filter(p => p.kind !== 'drawing'); S.pending.push({ id: uid(S, 'p'), kind: 'drawing', drawing: d.id, t, text: line(S, A.fridge.length ? 'drawing_showAgain' : 'drawing_show', rng, { fills: drawFills(d) }) }); }
  if (ev) ev.push({ t, type: 'drawingDone', id: d.id, proud, subject: d.subject });
  return d;
}
// (a sitting of their own, done: they bring you what they've drawn, however far it's got, finished and proud of it or not, as they'd hold it
// up at the end of one with you. A proud one's already on its way, in its own words; one to show you at a time.)
function bringDrawing(S, t, ev) {
  if (S.bond.status !== 'together') return;
  const A = art(S), top = A.list[0], d = A.wip || (top && top.done === t && top.status === 'new' ? top : null); if (!d) return;
  const wip = d === A.wip, mine = p => p.kind === 'drawing' && p.drawing === d.id;
  if (S.pending.some(p => p.kind === 'drawing' && !mine(p))) return;
  if (!wip && d.pride >= PROUD && S.pending.some(mine)) return;
  S.pending = S.pending.filter(p => !mine(p));
  S.pending.push({ id: uid(S, 'p'), kind: 'drawing', drawing: d.id, t, text: line(S, wip ? 'drawing_wip' : 'drawing_showShy', null, { fills: drawFills(d) }) });
  const done = ev && ev.find(e => e.type === 'drawingDone' && e.id === d.id);
  if (done) done.shown = true; else if (ev) ev.push({ t, type: 'drawingBrought', id: d.id, subject: d.subject });
}
const drawFills = d => ({ subject: DRAW[d.subject].thing, part: d.part });
// (the one they'd show you now: one they brought you; or, tapped, the one on the go, or one finished and not yet shown you)
// (how far the one on the go has got, with this sitting so far: 1, and it's done but for the touching up)
function drawnSoFar(S) {
  const A = art(S), P = S.pastime, now = P && P.what === 'drawing' ? drawPace(S) * Math.max(0, Math.min(S.clock.t, P.until) - P.since) / MIN : 0;
  return A.wip ? Math.min(1, (A.wip.mins + now) / A.wip.need) : 1;
}
// (given one, that one: the one on the go, or one finished and not yet shown you, as proud of it as they are)
function drawingToShow(S, id) {
  const A = art(S);
  if (id) {
    if (A.wip && A.wip.id === id) return { d: A.wip, mode: 'wip', progress: drawnSoFar(S) };
    const q = A.list.find(x => x.id === id), pp = S.pending.find(x => x.kind === 'drawing' && x.drawing === id);
    return !q || q.status !== 'new' ? null : { d: q, mode: q.pride >= PROUD ? 'proud' : 'shy', text: pp && pp.text };
  }
  // (brought you: finished, proud of it or not; or how far it's got)
  const p = S.pending.find(x => x.kind === 'drawing');
  if (p && A.wip && A.wip.id === p.drawing) return { d: A.wip, mode: 'wip', progress: drawnSoFar(S), text: p.text };
  const d = p && A.list.find(x => x.id === p.drawing);
  if (d) return { d, mode: d.pride >= PROUD ? 'proud' : 'shy', text: p.text };
  if (S.pastime && S.pastime.what === 'drawing' && A.wip) return { d: A.wip, mode: 'wip', progress: drawnSoFar(S) };
  // (one finished and not shown you, shy of it: the newest, for a day. Older ones are put away with the rest)
  const n = A.list.reduce((a, x) => (x.done != null && (!a || x.done > a.done) ? x : a), null);
  return n && n.status === 'new' && S.clock.t - n.done < SHY_HOURS * HOUR ? { d: n, mode: 'shy' } : null;
}
function drawingShown(S, id, how, now, opts) {
  advance(S, now, { present: true });
  const A = art(S), o = opts || {}, wip = A.wip && A.wip.id === id, d = wip ? A.wip : A.list.find(x => x.id === id);
  if (!d) return { ok: false, reason: 'gone' };
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (wip && how !== 'praise' && how !== 'later') throw new Error('It isn’t finished.');
  if (how === 'fridge' && A.fridge.length >= FRIDGE && !A.fridge.some(x => x.id === o.replace)) return { ok: false, reason: 'full' };
  return withRng(S, rng => {
    const out = { ok: true, how, id, subject: d.subject }, fills = drawFills(d), proud = d.pride != null && d.pride >= PROUD;
    S.pending = S.pending.filter(p => !(p.kind === 'drawing' && p.drawing === id));
    if (how === 'later') { if (!wip) d.status = 'declined'; applyNeeds(S, { attention: -0.02 }); out.text = line(S, 'drawing_later', rng); return out; }
    if (how === 'fridge') {
      if (o.replace) { const old = A.fridge.find(x => x.id === o.replace); A.fridge = A.fridge.filter(x => x.id !== o.replace); if (old) out.down = old.subject; }
      A.list = A.list.filter(x => x !== d); d.status = 'fridge'; d.up = now; A.fridge.push(d);
      applyNeeds(S, { attention: 0.12, fun: 0.05, structure: 0.02 }); applyRel(S, { desire: 0.02, comfort: 0.01 });
      Memory.add(S.memory, now, 'drawingFridge', { subject: fills.subject }, 0.4); out.text = line(S, 'drawing_fridge', rng, { fills });
    } else if (how === 'thanks') {
      d.status = 'given'; applyNeeds(S, { attention: 0.08, fun: 0.02 }); applyRel(S, { desire: 0.01 });
      Memory.add(S.memory, now, 'drawingGiven', { subject: fills.subject }, 0.3); out.text = line(S, 'drawing_thanks', rng, { fills });
    } else {
      const since = S.last.praise != null ? (now - S.last.praise) / HOUR : Infinity;
      applyNeeds(S, Needs.CARE.praise.gives, Needs.effect('praise', since)); applyNeeds(S, { attention: 0.06, fun: 0.05 }); applyRel(S, { desire: 0.01 }); S.last.praise = now;
      if (!wip) d.status = 'praised';
      Memory.add(S.memory, now, 'drawingPraised', { subject: fills.subject }, 0.3);
      out.text = line(S, wip ? 'drawing_praiseWip' : proud ? 'drawing_praiseProud' : 'drawing_praiseShy', rng, { fills });
    }
    return out;
  });
}
// (taken down from the fridge: kept, with the rest)
function fridgeDown(S, id) {
  const A = art(S), d = A.fridge.find(x => x.id === id); if (!d) return false;
  A.fridge = A.fridge.filter(x => x !== d); d.status = 'praised'; A.list = [d].concat(A.list).slice(0, 8); return true;
}

// ── Something to do, suggested ──
// You tap the telly (a film, or a show), the computer (a game), the shelf or a book left out (which book), or the table (patience, a
// drawing, the jigsaw): something for them to do, on their own. It's a suggestion, not an order, so no is an answer, and never a breach:
// - low (their mood: their lowest need, mostly), they can't face anything ('mood', with the need that's dragging them down), and sometimes
//   they'd just like you near ('sit');
// - in the middle of something of their own, they'd finish it first ('busy');
// - not fond of what you've picked, they'd rather something else ('rather', with what): yours to agree to (o.agreed), or not;
// - asked again soon after a no, it costs a little: they said no ('pushed').
// Otherwise they take it up, a little pleased you thought of it. Grounded from it, it isn't offered: that's yours to lift.
//   o: { kind: 'film' | 'show' (the telly), book: the shelf's slot (reading), agreed: what they asked for, instead, together: with you (the focus timer) }
const SUGGEST_MINS = { film: [90, 130], show: [25, 45] }, PUSHED_MINS = 30;
const PAST_THING = { tv: 'something on the telly', film: 'a film', show: 'a show', games: 'a game', reading: 'a book', cards: 'patience', drawing: 'some drawing', puzzle: 'the jigsaw' };
const thingOf = (what, o) => (what === 'reading' && o && o.book != null ? BOOKS[o.book] : PAST_THING[(what === 'tv' && o && o.kind) || what]);
function suggest(S, what, now, opts) {
  advance(S, now, { present: true });
  const D = PASTIMES[what], o = opts || {}; if (!D) throw new Error('No such pastime: ' + what);
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (S.scene) return { ok: false, reason: 'scene' };
  if (S.activity.kind === 'upLate') return { ok: false, reason: 'late' };
  // (poorly: a book or the telly, from bed; nothing else)
  const ill = !!S.ill && S.activity.kind === 'poorly';
  if (S.activity.kind !== 'idle' && !ill) return { ok: false, reason: S.activity.kind };
  if (S.ill && !(ill && IN_BED.includes(what))) return { ok: false, reason: 'poorly' };
  // (the telly's to be brought round first, and a book brought; js/world.js's illHelp)
  if (ill && what === 'tv' && !illHas(S, 'tv')) return { ok: false, reason: 'noTv' };
  if (ill && what === 'reading' && !S.room.book) return { ok: false, reason: 'noBook' };
  // (grounded: for them alone, it isn't on offer; with you, it's yours to give, and the app reminds you first)
  if (D.privilege && S.flags.groundedUntil > now && !o.together) return { ok: false, reason: 'grounded', until: S.flags.groundedUntil };
  return withRng(S, rng => {
    const thing = thingOf(what, o), out = { ok: false, what, thing }, fills = { thing };
    const no = reason => { out.reason = reason; S.flags.suggestNo = { t: now, what }; return out; };
    if (sulking(S)) { out.text = line(S, 'care_refuse', rng); return no('sulking'); }
    const P = S.pastime, same = P && P.what === what && (what !== 'reading' || o.book == null || (S.room.book && S.room.book.slot === o.book));
    if (same) { out.reason = 'already'; out.text = line(S, 'suggest_already', rng); return out; }
    // (asked again, so soon after a no)
    const N = S.flags.suggestNo;
    if (N && now - N.t < PUSHED_MINS * MIN && !o.agreed) {
      applyRel(S, { resentment: 0.01, comfort: -0.005 }); S.flags.suggestNo = { t: now, what };
      out.reason = 'pushed'; out.text = line(S, 'suggest_pushed', rng); return out;
    }
    if (!o.agreed) {
      // (low: the need that's dragging them down says why; wanting you near, if they trust you, and it's you they're short of. Poorly, low's
      // the cold, and something to watch from bed is welcome)
      const m = Needs.mood(S.needs), lowest = Needs.NEEDS.reduce((a, k) => (S.needs[k] < S.needs[a] ? k : a), Needs.NEEDS[0]);
      if (!ill && rng.chance(c01((0.42 - m) / 0.2))) {
        out.low = lowest; out.sit = (lowest === 'attention' || S.needs.attention < 0.4) && S.rel.comfort >= 0.4 && rng.chance(0.7);
        out.text = line(S, out.sit ? 'suggest_sit' : ['rest', 'fed', 'clean'].includes(lowest) ? 'suggest_mood_' + lowest : 'suggest_mood', rng);
        return no('mood');
      }
      // (in the middle of something of their own, just begun, or their favourite)
      if (P && !P.suggested && (now - P.since < 20 * MIN || AS_PLAYED[P.what] === S.sub.prefs.pastime) && rng.chance(0.5)) {
        out.doing = P.what; out.text = line(S, 'suggest_busy', rng); return no('busy');
      }
      // (not fond of it: what they'd rather)
      const opts2 = pastimeOptions(S, !(S.flags.groundedUntil > now)).filter(([k]) => !ill || (IN_BED.includes(k) && illHas(S, k))), w = (opts2.find(([k]) => k === what) || [, 0])[1];
      const best = opts2.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
      if (best !== what && rng.chance(0.6 * c01((0.7 - w) / 0.7))) {
        out.rather = best; out.text = line(S, 'suggest_rather', rng, { fills: { thing: PAST_THING[best === 'tv' ? 'film' : best] } }); return no('rather');
      }
    }
    // (taken up: what they were at is put down; a different book from the shelf, and the one on the go goes back)
    stopPastime(S, now, null);
    if (what === 'reading' && o.book != null && (!S.room.book || S.room.book.slot !== o.book)) S.room.book = { slot: o.book, read: 0, of: rng.int(BOOK_MINS[0], BOOK_MINS[1]), at: 'shelf' };
    const span = (what === 'tv' && SUGGEST_MINS[o.kind]) || D.mins;
    startPastime(S, what, ill ? (S.ill.up ? 'sofa' : 'inBed') : rng.pick(D.at.filter(x => x !== 'bed')), now, rng.int(span[0], span[1]), rng, null);
    Object.assign(S.pastime, { suggested: true }, o.kind ? { kind: o.kind } : null, ill ? { ill: true } : null);
    applyNeeds(S, { attention: 0.02 }); S.flags.suggestNo = null;
    const fav = AS_PLAYED[what] && AS_PLAYED[what] === S.sub.prefs.pastime;
    Object.assign(out, { ok: true, fav, at: S.pastime.at, until: S.pastime.until });
    out.text = line(S, o.agreed ? 'suggest_agreed' : fav ? 'suggest_fav' : ill ? 'suggest_yesIll' : 'suggest_yes', rng, { fills });
    // (poorly, in bed: they may ask you to stay and watch, or sit with them; no is fine)
    if (ill && !o.together && rng.chance(c01(0.3 + 0.5 * (1 - S.needs.attention) + (S.rel.comfort > 0.6 ? 0.1 : 0)))) { out.started = what; out.join = line(S, what === 'tv' ? 'illJoin_tv' : 'illJoin_book', rng); }
    return out;
  });
}

// ── Together, for a while: the focus timer ──
// Whatever you start or join at the telly, the computer or a book becomes time together, for as long as you choose: they ask how long
// they'll read or play for (the telly, how long you'll watch with them). While the app's open, you're with them; the idea is you're
// focused on your own thing. They get the share of what a game with you gives that you stayed for: all of it for the whole time, half for
// half (with their favourite's extra, and a deal kept, as a game with you has). Leaving is only less, never naughty: the app closed, or
// another one opened for more than a moment, or stopped. Near the end, enjoying it, they may ask for five more minutes: yours to give or
// not, and it adds nothing. The table's pastimes are games to play with them (mini-games, to come), not this.
// Poorly, at a book or the telly in bed, you can sit with them there: it's looking after them, as soup or a cuddle is (nurse), and it doesn't
// tire them as a game would. Better while you're with them, they get up and carry on on the sofa.
//   S.focus: { what, since, until, mins, joined?, extra?, ill? } (extra: the five more minutes; ill: with them in bed, poorly)
const FOCUS = ['tv', 'games', 'reading', 'drawing', 'desk'], FOCUS_MINS = [15, 25, 45, 60], MORE_MINS = 5;
// ── Doing it together: tidying, the desk, winding down, a walk ──
// Real-world things done side by side on the focus timer, the app left open; whether you joined in for real is never checked, and what you
// get is their thanks. Tidying: ten minutes, the floor (or the washing-up, if the floor's clear) done thing by thing as you go; it counts as
// theirs, done with you. The desk: their own things at the desk, 25 minutes, or two blocks of 25 with a five-minute break between. Winding
// down, in their last hour: reading together, or a cuddle on the sofa (the app's), and it's noted. A walk: you both go out, the room empty
// for half an hour; back, they're refreshed. Nothing checks it, and the app's closed while you walk, which is the point.
//   World.togetherStart(S, what, mins, now) → { ok, what, until, chore? } | { ok: false, reason } (what: 'tidy' | 'desk')
//   · World.walk(S, now) → { ok, until, text } · World.woundDown(S, now) · World.DESK_MINS
const TIDY_TOGETHER = 10, DESK_MINS = [25, 55], DESK_BLOCK = 25, DESK_BREAK = 5, WALK_MINS = 30;
const GIVES = { tidy: { structure: 0.05, attention: 0.06 }, desk: { structure: 0.08, attention: 0.05 } };
function togetherRefused(S, now) {
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (S.ill) return { ok: false, reason: 'ill' };
  if (S.focus || S.scene || S.cuddle || S.snap || S.puzzle || S.race || S.illCuddle) return { ok: false, reason: 'busy' };
  if (S.activity.kind !== 'idle') return { ok: false, reason: 'busy' };
  if (sulking(S)) return withRng(S, rng => ({ ok: false, reason: 'sulking', text: line(S, 'care_refuse', rng) }));
  return null;
}
function togetherStart(S, what, mins, now) {
  advance(S, now, { present: true });
  const no = togetherRefused(S, now); if (no) return no;
  if (what === 'tidy') {
    const chore = choreCount(S, 'tidy') ? 'tidy' : choreCount(S, 'dishes') ? 'dishes' : null;
    if (!chore) return { ok: false, reason: 'tidy' };
    startChore(S, chore, now, {});
    const A = S.activity, m = TIDY_TOGETHER; A.until = now + m * MIN; A.per = m / Math.max(1, A.goal); A.with = true;
    S.focus = { what: 'tidy', own: true, chore, since: now, until: A.until, mins: m, joined: true };
    return withRng(S, rng => ({ ok: true, what, chore, until: A.until, mins: m, text: line(S, 'together_tidy', rng) }));
  }
  if (what === 'desk') {
    const m = DESK_MINS.includes(mins) ? mins : DESK_MINS[0];
    stopPastime(S, now);
    S.pastime = { what: 'desk', at: 'desk', since: now, until: now + m * MIN };
    const r = focusStart(S, m, now, { joined: true });
    if (!r.ok) { S.pastime = null; return r; }
    S.focus.blocks = m > DESK_BLOCK ? 2 : 1;
    return withRng(S, rng => Object.assign(r, { text: line(S, 'together_desk', rng) }));
  }
  throw new Error('Nothing to do together called ' + what);
}
// (the desk's break, between two blocks: where it is, from the start)
const deskBreak = F => F && F.what === 'desk' && F.blocks === 2 ? [F.since + DESK_BLOCK * MIN, F.since + (DESK_BLOCK + DESK_BREAK) * MIN] : null;
function walk(S, now) {
  advance(S, now, { present: true });
  const no = togetherRefused(S, now); if (no) return no;
  // (not after dark, an hour or less before bed, or worn out)
  const m = localMin(now, S.clock.tz), bed = intendedBed(S, now), toBed = (bed - m + 1440) % 1440;
  if (toBed < 60 || toBed > 20 * 60 || m < 6 * 60) return withRng(S, rng => ({ ok: false, reason: 'late', text: line(S, 'walk_late', rng) }));
  if (S.needs.rest < 0.2) return withRng(S, rng => ({ ok: false, reason: 'mood', text: line(S, 'walk_tired', rng) }));
  stopPastime(S, now);
  S.activity = { kind: 'out', since: now, until: now + WALK_MINS * MIN, walk: true };
  Memory.add(S.memory, now, 'walk', {}, 0.35);
  return withRng(S, rng => ({ ok: true, until: S.activity.until, text: line(S, 'walk_go', rng) }));
}
// (winding down: their winding-down time to bed, or, without one, the last hour before bed)
function windTime(S, t) { if (windingDown(S, t)) return true; const to = (intendedBed(S, t) - localMin(t, S.clock.tz) + 1440) % 1440; return to <= 60 && !asleep(S); }
function woundDown(S, now) {
  advance(S, now, { present: true });
  if (!windTime(S, now)) return { ok: false, reason: 'notNow' };
  S.flags.woundDown = dayOf(now - 6 * HOUR, S.clock.tz);
  applyNeeds(S, { structure: 0.03, attention: 0.03 });
  Memory.add(S.memory, now, 'woundDown', {}, 0.3);
  return { ok: true };
}
// (poorly, and at a book or the telly in bed)
const inBedIll = S => !!(S.ill && S.activity.kind === 'poorly' && S.pastime && S.pastime.ill);
// (in bed for the night, the lamp on, with a few pages of their book before sleep)
const readingInBed = S => !!(S.pastime && S.pastime.what === 'reading' && S.pastime.at === 'inBed' && !S.pastime.ill && S.activity.kind === 'asleep' && !S.activity.nap);
// (reading, and you could sit with them: on the sofa, or in bed for the night; not sulking, and not while you're with them at something)
function readJoinable(S, now) {
  const P = S.pastime; if (!P || P.what !== 'reading' || P.ill || sulking(S) || S.focus) return false;
  if (S.scene || S.cuddle || S.snap || S.puzzle || S.race || S.illCuddle || S.bond.status !== 'together') return false;
  return readingInBed(S) || (P.at !== 'inBed' && S.activity.kind === 'idle');
}
// (reading in bed, sat with: they read till they drop off, as they would have, and at least a few pages more; it may well be before your
// time's up, and then it ends)
const BED_READ = [8, 30];
function focusStart(S, mins, now, o) {
  advance(S, now, { present: true }); o = o || {};
  const P = S.pastime;
  if (S.focus) return { ok: false, reason: 'already' };
  if (S.illCuddle) return { ok: false, reason: 'cuddling' };
  const ill = inBedIll(S), bed = !ill && readingInBed(S);
  if (!P || !FOCUS.includes(P.what) || (!ill && !bed && (P.at === 'inBed' || S.activity.kind !== 'idle'))) return { ok: false, reason: 'nothing' };
  if (sulking(S)) return withRng(S, rng => ({ ok: false, reason: 'sulking', text: line(S, 'care_refuse', rng) }));
  const m = Math.max(1, Math.min(120, Math.round(mins || 25)));
  S.focus = { what: P.what, since: now, until: now + m * MIN, mins: m, joined: !!o.joined, extra: !!o.extra, ill, bed };
  if (bed) { if (!o.extra) pastRng(S, rng => { P.until = Math.max(P.until, now + rng.int(BED_READ[0], BED_READ[1]) * MIN); }); }
  else P.until = S.focus.until;
  P.together = true;
  // (reading together: on the sofa, wherever they'd been reading; poorly, or for the night, in bed, where they are)
  if (P.what === 'reading' && !ill && !bed) P.at = 'sofa';
  return { ok: true, what: P.what, until: S.focus.until, mins: m, nursed: ill && !o.extra ? nurse(S, now, 'company') : false };
}
// (what it gave them: the share of a game with you that you stayed for)
function focusGive(S, F, f, t) {
  const as = AS_PLAYED[F.what], out = { fav: false, owed: false };
  if (f < 0.02) return out;
  // (doing it together: steadiness and your company, not play)
  if (GIVES[F.what]) {
    applyNeeds(S, GIVES[F.what], f);
    if (F.what === 'tidy' && f >= 0.9) noteChore(S, F.chore, true);
    Memory.add(S.memory, t, 'focus', { what: F.what, mins: Math.round(f * F.mins) }, 0.25);
    return out;
  }
  const since = S.last.play != null ? (t - S.last.play) / HOUR : Infinity;
  // (poorly, sat with in bed, or a book at bedtime: it doesn't tire them)
  const gives = F.ill || F.bed ? Object.assign({}, Needs.CARE.play.gives, { rest: 0 }) : Needs.CARE.play.gives;
  applyNeeds(S, gives, Needs.effect('play', since) * f); if (f >= 0.25) S.last.play = t;
  if (F.joined) applyNeeds(S, { attention: 0.06 * f });
  if (as && as === S.sub.prefs.pastime) { applyNeeds(S, { fun: 0.1 * f, attention: 0.05 * f }); Memory.learn(S.memory, 'pastime', as, t); out.fav = true; }
  const O = S.flags.owed;
  if (as && O && O.what === as && t <= O.until && f >= 0.5) { S.flags.owed = null; applyNeeds(S, { attention: 0.06, fun: 0.05 }); keptWord(S, t, 'deal', O.what); out.owed = true; }
  if (as) { const T = today(S); if (!T.played.includes(as)) T.played.push(as); }
  Memory.add(S.memory, t, 'focus', { what: F.what, mins: Math.round(f * F.mins) }, 0.2);
  return out;
}
// (over: how: 'done' (the whole time), 'left' (you went), 'stopped' (you stopped it), 'ended' (they had to stop: asleep, called away))
function endFocus(S, t, how, rng, ev) {
  const F = S.focus; if (!F) return null; S.focus = null;
  // (a book at bedtime, and they dropped off with you there: you stayed till they slept, and that's all of it)
  const dropped = !!F.bed && how === 'ended' && !S.pastime && asleep(S);
  const f = F.extra || dropped ? 1 : c01((Math.min(t, F.until) - F.since) / (F.until - F.since)), mins = Math.round((Math.min(t, F.until) - F.since) / MIN);
  const e = { t, type: 'focus', how, what: F.what, f: r3(f), mins, extra: F.extra, ill: !!F.ill, bed: !!F.bed, asleep: dropped };
  if (!F.extra) Object.assign(e, focusGive(S, F, f, t));
  if (how === 'done' && !F.extra) {
    const play = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful;
    e.more = !!(S.pastime && F.what !== 'drawing' && !GIVES[F.what] && rng.chance(Math.min(0.7, 0.15 + (e.fav ? 0.3 : 0) + 0.25 * play + 0.2 * (1 - S.needs.attention))));
    e.text = line(S, e.more ? 'focus_more' : F.ill ? 'focus_done_ill' : 'focus_done_' + F.what, rng);
    // (wanting five more minutes: a little longer at it, in case you say yes)
    if (e.more) S.pastime.until = Math.max(S.pastime.until, t + MORE_MINS * MIN);
  }
  if (S.pastime && S.pastime.together && how !== 'left') delete S.pastime.together;
  // (the desk: done, stopped or left, they put it away)
  if (F.what === 'desk' && S.pastime && S.pastime.what === 'desk') stopPastime(S, t, null);
  // (drawing: with you beside them, they come on twice as fast. Done, or stopped, the sitting's over with it, and what they've drawn is theirs
  // to hold up for you, however far it's got; you gone, they carry on to the end of it, and bring it you then)
  if (F.what === 'drawing' && !F.extra) {
    const A = art(S), id = A.wip && A.wip.id; A.skill = r3(Math.min(0.95, A.skill + SKILL_PER_MIN * mins));
    if ((how === 'done' || how === 'stopped') && S.pastime && S.pastime.what === 'drawing' && id) { stopPastime(S, t, null); e.drawing = id; }
  }
  if (ev) ev.push(e);
  return e;
}
// ── Snap, with you (js/snap.js is the game; js/ui/snap.js, the table) ──
// Asked to play: no from a low mood (not naughty), or sulking; asked to join them at their patience, they've asked, so yes. Yes, and they
// sit down at the table with you, the cards between you. How quick they are comes from how rested and happy they are. Whether they cheat:
// in fun, from the same urge as bratting in fun (and it spends it); in earnest, from resentment and defiance. Over, what it gave them: a
// game with you, as play; left unfinished, half the attention, and the fun by how much of it was played. What's said after: how they take
// winning or losing (the more wilful and playful, the more they gloat, or sulk), a run of either remembered, and, if you held back, whether
// you let them win. A cheat in fun is one breach of Play fair, whatever the count, raised after the game: caught, or owned up to (that was
// the point), and answered like bratting in fun, now or later. In earnest and caught: a breach, in full, and they deny it. Called wrong:
// in fun, they laugh; otherwise it stings a little.
const SNAP_SPEED = [480, 1300], SNAP_CARDS = 24;
const TIMES_SAID = ['no', 'once', 'twice', 'three times', 'four times', 'five times', 'six times'], RUN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
function snapTemper(S) { const m = S.sub.meters || {}, tr = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful; return c01(0.55 * (m.wilfulness == null ? 0.4 : m.wilfulness) + 0.25 * tr + 0.2 * S.rel.defiance); }
// (a game at the table with you, asked: not while they're anywhere else, at anything else, poorly, or at another game with you; sulking, no;
// asked, rather than asking you to join them, no from a low mood (not naughty), and asked again straight after a no, it costs a little)
function tableGameRefused(S, now) {
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (S.scene) return { ok: false, reason: 'scene' };
  if (S.activity.kind === 'upLate') return { ok: false, reason: 'late' };
  if (S.activity.kind !== 'idle') return { ok: false, reason: S.activity.kind };
  if (S.ill) return { ok: false, reason: 'poorly' };
  if (S.focus || S.snap || S.puzzle || S.race || S.cuddle) return { ok: false, reason: 'busy' };
  return null;
}
// (at a game, cards, a jigsaw or the telly: whether they'd have you join them, now. If they wouldn't, they don't ask)
function joinable(S, now) {
  const P = S.pastime; if (!P || !JOINABLE.includes(P.what) || sulking(S)) return false;
  if (inBedIll(S)) return !S.focus && !S.scene && !S.cuddle;
  if (P.at === 'inBed' || S.activity.kind !== 'idle') return false;
  if (P.what === 'cards' || P.what === 'puzzle') return !tableGameRefused(S, now);
  return !S.focus && !S.snap && !S.puzzle && !S.race && !S.scene && !S.cuddle;
}
const JOINABLE = ['cards', 'puzzle', 'tv', 'games'];
function tableGameNo(S, now, o, what, thing, rng) {
  const out = { ok: false, what, thing };
  const no = reason => { out.reason = reason; S.flags.suggestNo = { t: now, what }; return out; };
  if (sulking(S)) { out.text = line(S, 'care_refuse', rng); return no('sulking'); }
  if (o.joined) return null;
  const N = S.flags.suggestNo;
  if (N && now - N.t < PUSHED_MINS * MIN) { applyRel(S, { resentment: 0.01, comfort: -0.005 }); S.flags.suggestNo = { t: now, what }; out.reason = 'pushed'; out.text = line(S, 'suggest_pushed', rng); return out; }
  const m = Needs.mood(S.needs), lowest = Needs.NEEDS.reduce((a, k) => (S.needs[k] < S.needs[a] ? k : a), Needs.NEEDS[0]);
  if (rng.chance(c01((0.42 - m) / 0.2))) {
    out.low = lowest; out.sit = (lowest === 'attention' || S.needs.attention < 0.4) && S.rel.comfort >= 0.4 && rng.chance(0.7);
    out.text = line(S, out.sit ? 'suggest_sit' : ['rest', 'fed', 'clean'].includes(lowest) ? 'suggest_mood_' + lowest : 'suggest_mood', rng, { fills: { thing } });
    return no('mood');
  }
  return null;
}
// (playing fair, or not: in fun, from the same urge as bratting in fun, and it spends it; in earnest, from resentment and defiance)
function gameMode(S, force, rng) {
  const U = S.flags.playUrge || 0, R = S.rel;
  let mode = 'fair';
  if (force) mode = force;
  else if (fondness(S) > 0 && U >= 0.35 && rng.chance(c01((U - 0.3) / 0.4))) mode = 'playful';
  else if (rng.chance(c01(1.2 * R.resentment + 0.8 * R.defiance - 0.45))) mode = 'malicious';
  if (mode === 'playful') S.flags.playUrge = r3(c01(U - 0.25));
  return mode;
}
function snapStart(S, now, o) {
  advance(S, now, { present: true }); o = o || {};
  const refused = tableGameRefused(S, now); if (refused) return refused;
  return withRng(S, rng => {
    const no = tableGameNo(S, now, o, 'cards', 'a game of Snap', rng); if (no) return no;
    const tr = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful, mode = gameMode(S, S.flags.snapForce, rng);
    const speed = Math.round(clamp(1050 - 380 * S.needs.rest - 160 * S.needs.fun + rng.int(-60, 60), SNAP_SPEED[0], SNAP_SPEED[1]));
    stopPastime(S, now); startPastime(S, 'cards', 'table', now, 60, rng, null); S.pastime.together = true; S.pastime.snap = true;
    S.snap = { since: now, turns: 0, mode, cheats: [] };
    return { ok: true, text: line(S, 'snap_yes', rng), game: { seed: rng.int(1, 2 ** 30), speed, mode, slip: r3(0.05 * tr) } };
  });
}
// (the game as it stands, kept as it goes (js/ui/snap.js): if the app's closed mid-game, it's ended where it was)
function snapProgress(S, res) { if (S.snap) { S.snap.turns = res.turns; S.snap.cheats = res.cheats; S.snap.wrong = res.wrong; } }
function snapEnd(S, res, now) {
  if (!S.snap) return null;
  advance(S, Math.max(S.clock.t, now), { present: true });
  if (!S.snap) return null;
  return withRng(S, rng => snapOver(S, res, Math.max(S.clock.t, now), rng, null));
}
function snapOver(S, res, t, rng, ev) {
  const G = S.snap; S.snap = null;
  const fin = !!res.finished, share = fin ? 1 : c01((res.turns || 0) / SNAP_CARDS), half = fin ? 1 : 0.5;
  const since = S.last.play != null ? (t - S.last.play) / HOUR : Infinity, k = Needs.effect('play', since), g = Needs.CARE.play.gives;
  if (share > 0.04) applyNeeds(S, { fun: g.fun * k * share, attention: (g.attention + 0.06) * k * half, rest: g.rest * share });
  if (share >= 0.25) { S.last.play = t; const T = today(S); if (!T.played.includes('cards')) T.played.push('cards'); }
  if (S.pastime && S.pastime.snap) stopPastime(S, t, ev);
  const out = { ok: true, finished: fin, share, winner: fin ? res.winner : null, you: res.you, them: res.them, lines: [], brat: null, breach: null, mean: false };
  const temper = snapTemper(S), rec = S.games || (S.games = {}), Sn = rec.snap || (rec.snap = { played: 0, won: 0, lost: 0, drawn: 0, run: 0 });
  const said = (k, x) => out.lines.push({ key: k, text: line(S, k, rng, x) });
  if (fin) {
    Sn.played++;
    if (res.winner === 'them') { Sn.won++; Sn.run = Sn.run > 0 ? Sn.run + 1 : 1; applyNeeds(S, { fun: 0.04 }); said(temper >= 0.5 ? 'snap_gloat' : 'snap_won'); }
    else if (res.winner === 'you') { Sn.lost++; Sn.run = Sn.run < 0 ? Sn.run - 1 : -1; if (temper >= 0.55) applyNeeds(S, { fun: -0.03 }); said(temper >= 0.55 ? 'snap_sore' : 'snap_lost'); }
    else { Sn.drawn++; Sn.run = 0; said('snap_draw'); }
    if (Math.abs(Sn.run) >= 3) said(Sn.run > 0 ? 'snap_runWon' : 'snap_runLost', { fills: { n: RUN[Math.min(9, Math.abs(Sn.run))] } });
    if (res.winner === 'them' && res.missed >= 2 && rng.chance(0.6)) { out.letWin = true; applyNeeds(S, { attention: 0.02 }); applyRel(S, { comfort: 0.005 }); said('snap_letWin'); Memory.add(S.memory, t, 'letWin', {}, 0.3); }
    Memory.add(S.memory, t, 'snap', { winner: res.winner, you: res.you, them: res.them }, 0.25);
  }
  out.temper = temper; out.run = Sn.run;
  const C = res.cheats || [], caught = C.filter(c => c.caught).length, mode = res.mode || (G && G.mode);
  if (C.length && mode === 'playful') {
    // (in fun: one breach, whatever the count, and it's bratting in fun to answer: now, or later)
    const b = breach(S, rng, Rules.PLAYFAIR, caught ? 'caught' : 'confessed', t, { playful: true, times: C.length }); b.knownAt = t;
    const p = { id: uid(S, 'p'), kind: 'brat', act: 'cheat', playful: true, breach: b.id, t, seen: t, text: line(S, caught ? 'snap_caughtFun' : 'snap_confess', rng, { fills: { times: TIMES_SAID[Math.min(6, C.length)] } }) };
    S.pending.push(p); out.brat = p.id; out.breach = b.id; out.cheats = C.length; out.caught = caught;
    Memory.add(S.memory, t, 'cheated', { playful: true, times: C.length, caught }, 0.3);
  } else if (caught && mode === 'malicious') {
    const b = breach(S, rng, Rules.PLAYFAIR, 'caught', t, { deliberate: true, times: caught }); b.knownAt = t;
    out.breach = b.id; out.mean = true; said('snap_caughtMean'); applyRel(S, { defiance: 0.01 });
  }
  if (res.wrong && mode !== 'playful') applyRel(S, { resentment: 0.01 * Math.min(2, res.wrong) });
  if (ev) ev.push(Object.assign({ t, type: 'snap' }, out));
  return out;
}

// ── The jigsaw, with you (js/puzzle.js is the game; js/ui/puzzle.js, the table) ──
// Asked, as Snap: no from a low mood (not naughty), or sulking; asked to join them at their jigsaw, yes. A new one from the box each time,
// sixteen pieces, a picture they didn't do last time. How careful they are comes from how tidy and mindful they are. Whether they hide a
// piece: as Snap's cheating, in fun or in earnest; in fun, mostly brazen (they want you to see), in earnest, mostly subtle. Over, what it
// gave them: a game with you, as play. Caught hiding it: in fun, a breach of Play fair, raised after, and bratting in fun to answer; in
// earnest, a breach in full. Not caught, the picture's done with a gap, and you say it must be lost: they own up (in fun, they put it in
// themselves, ta-da), or play dumb. Playing dumb, you can ask to see their hands (in fun, caught; in earnest, caught, and a lie as well),
// or let it go: then it turns up later, down the side of the sofa, and finding it shows what they did (and in earnest, that they lied).
const PUZZLE_PICS = { lighthouse: 'a lighthouse', garden: 'a cottage garden', cat: 'a cat at a window', balloon: 'a hot-air balloon' };
function puzzleStart(S, now, o) {
  advance(S, now, { present: true }); o = o || {};
  const refused = tableGameRefused(S, now); if (refused) return refused;
  return withRng(S, rng => {
    const no = tableGameNo(S, now, o, 'puzzle', 'a jigsaw', rng); if (no) return no;
    const mode = gameMode(S, S.flags.puzzleForce, rng), m = S.sub.meters || {};
    const hide = mode === 'fair' ? null : rng.chance(mode === 'playful' ? 0.7 : 0.25) ? 'brazen' : 'subtle';
    const care = r3(c01(0.5 * (S.sub.traits.tidy == null ? 0.5 : S.sub.traits.tidy) + 0.5 * (m.mindfulness == null ? 0.4 : m.mindfulness) + rng.range(-0.1, 0.1)));
    const rec = games(S).puzzle, picture = rng.pick(Object.keys(PUZZLE_PICS).filter(k => k !== rec.last));
    stopPastime(S, now); startPastime(S, 'puzzle', 'table', now, 60, rng, null); S.pastime.together = true; S.pastime.puzzle = true;
    S.puzzle = { since: now, mode, placed: 1, picture }; S.puzzleGap = null;
    return { ok: true, text: line(S, 'puzzle_yes', rng), game: { seed: rng.int(1, 2 ** 30), mode, hide, care, picture } };
  });
}
function games(S) { const G = S.games || (S.games = {}); if (!G.puzzle) G.puzzle = { played: 0, done: 0, last: null }; return G; }
function puzzleProgress(S, res) { if (S.puzzle) S.puzzle.placed = res.placed; }
function puzzleEnd(S, res, now) {
  if (!S.puzzle) return null;
  advance(S, Math.max(S.clock.t, now), { present: true });
  if (!S.puzzle) return null;
  return withRng(S, rng => puzzleOver(S, res, Math.max(S.clock.t, now), rng, null));
}
function puzzleOver(S, res, t, rng, ev) {
  const G = S.puzzle; S.puzzle = null;
  const fin = !!res.finished, share = fin ? 1 : c01(((res.placed || 1) - 1) / 15), half = fin ? 1 : 0.5;
  const since = S.last.play != null ? (t - S.last.play) / HOUR : Infinity, k = Needs.effect('play', since), g = Needs.CARE.play.gives;
  if (share > 0.04) applyNeeds(S, { fun: g.fun * k * share, attention: (g.attention + 0.06) * k * half, rest: g.rest * share });
  if (share >= 0.25) { S.last.play = t; const T = today(S); if (!T.played.includes('a puzzle')) T.played.push('a puzzle'); }
  if (S.pastime && S.pastime.puzzle) stopPastime(S, t, ev);
  const picture = res.picture || (G && G.picture), mode = res.mode || (G && G.mode), H = res.hidden, rec = games(S).puzzle;
  const out = { ok: true, finished: fin, share, picture, lines: [], brat: null, breach: null, mean: false, gap: null, whole: fin && !(H && !H.caught) };
  const said = (key, x) => out.lines.push({ key, text: line(S, key, rng, x) }), fills = { picture: PUZZLE_PICS[picture] || 'the picture' };
  rec.last = picture;
  if (fin) { rec.played++; Memory.add(S.memory, t, 'puzzle', { picture }, 0.25); }
  if (fin && out.whole) { rec.done++; said('puzzle_done', { fills }); }
  if (H && H.caught) {
    // (caught at it: in fun, it's cheek to answer, after; in earnest, a breach in full)
    if (mode === 'playful') { out.brat = pieceBrat(S, rng, t, 'caught', line(S, 'puzzle_caughtFun', rng)); out.breach = S.pending.find(p => p.id === out.brat).breach; }
    else { const b = breach(S, rng, Rules.PLAYFAIR, 'caught', t, { deliberate: true, game: 'puzzle' }); b.knownAt = t; out.breach = b.id; out.mean = true; said('puzzle_caughtMean'); applyRel(S, { defiance: 0.01 }); }
  } else if (H && fin) {
    // (a gap, and you say it must be lost: they own up, or play dumb)
    const own = mode === 'playful' ? rng.chance(0.45) : rng.chance(0.5 * honesty(S));
    out.gap = { own, how: H.how, piece: H.piece };
    if (own && mode === 'playful') { out.brat = pieceBrat(S, rng, t, 'confessed', line(S, 'puzzle_ownFun', rng, { fills })); out.breach = S.pending.find(p => p.id === out.brat).breach; out.whole = true; rec.done++; }
    else if (own) { const b = breach(S, rng, Rules.PLAYFAIR, 'owned', t, { deliberate: true, game: 'puzzle' }); b.knownAt = t; out.breach = b.id; out.mean = true; out.gap.text = line(S, 'puzzle_ownMean', rng); out.whole = true; rec.done++; }
    else { S.puzzleGap = { mode, how: H.how, t, picture }; out.gap.text = line(S, mode === 'playful' ? 'puzzle_dumbFun' : 'puzzle_dumbMean', rng); }
  }
  if (res.wrong && mode !== 'playful') applyRel(S, { resentment: 0.01 * Math.min(2, res.wrong) });
  if (ev) ev.push(Object.assign({ t, type: 'puzzle' }, out));
  return out;
}
// (a piece hidden in fun, caught or owned up to: one breach of Play fair, and bratting in fun to answer, now or later)
function pieceBrat(S, rng, t, how, text) {
  const b = breach(S, rng, Rules.PLAYFAIR, how, t, { playful: true, game: 'puzzle' }); b.knownAt = t;
  const p = { id: uid(S, 'p'), kind: 'brat', act: 'hide', playful: true, breach: b.id, t, seen: t, text };
  S.pending.push(p); Memory.add(S.memory, t, 'hidPiece', { playful: true, how }, 0.3);
  return p.id;
}
// (they played dumb: you ask to see their hands, or let it go. Their hands: there it is. Let go: it turns up later, down the sofa.)
const PIECE_DAYS = 7;
function puzzleGap(S, answer, now) {
  advance(S, now, { present: true });
  const Gp = S.puzzleGap; if (!Gp) return null; S.puzzleGap = null;
  return withRng(S, rng => {
    const fun = Gp.mode === 'playful', out = { ok: true, answer, brat: null, breach: null, mean: false, lie: null, text: null, whole: false };
    if (answer === 'hands') {
      out.whole = true; games(S).puzzle.done++;
      if (fun) { out.brat = pieceBrat(S, rng, now, 'caught', line(S, 'puzzle_handsFun', rng)); out.breach = S.pending.find(p => p.id === out.brat).breach; return out; }
      const b = breach(S, rng, Rules.PLAYFAIR, 'caught', now, { deliberate: true, game: 'puzzle' }); b.knownAt = now;
      const l = breach(S, rng, Rules.HONESTY, 'caught', now, { about: b.id }); l.knownAt = now;
      out.breach = b.id; out.lie = l.id; out.mean = true; out.text = line(S, 'puzzle_handsMean', rng); applyRel(S, { defiance: 0.01 });
      return out;
    }
    // (let go: in fun, a little let down, it wasn't found; either way, it's somewhere for you to find)
    const b = breach(S, rng, Rules.PLAYFAIR, 'evidence', now, fun ? { playful: true, game: 'puzzle' } : { deliberate: true, game: 'puzzle' });
    if (!fun) b.denied = true; else applyNeeds(S, { attention: -0.02 });
    const ev = { id: uid(S, 'e'), breach: b.id, rule: Rules.PLAYFAIR.id, kind: 'piece', text: 'A jigsaw piece, down the side of the sofa cushion. It wasn’t lost: it was put there.', proof: 1, t: now, expires: now + PIECE_DAYS * DAY, found: false };
    S.evidence.push(ev); b.evidence = ev.id;
    out.breach = b.id; out.text = line(S, fun ? 'puzzle_letFun' : 'puzzle_letMean', rng);
    return out;
  });
}
// ── The race game, with you (js/race.js is the game; js/ui/race.js, the board, on the rug) ──
// Asked, as Snap: no from a low mood (not naughty), or sulking. Then the rules: plain, or house rules, yours to choose; playful and fond,
// they may ask for house rules themselves. They can ask to keep it plain, and that isn't naughty: sore, or spanked in the last few hours,
// their word used in the last day, hurt or guarded, or low. House rules add the forfeit squares (js/race.js): some paid there and then (a
// turn missed, back three, asking properly), some after: swats (only if their terms allow a spanking), and yours, a cuddle or something
// you like about them. Miscounting: as Snap's cheating, in fun or in earnest. Over, what it gave them: a game with you, as play; then
// what's owed is settled: their swats over your knee (as play: no verdict, nothing on the list; their word stops it, as ever), or let off;
// yours paid, or not.
const RACE_TURNS = 20;
// (sour: real attitude, not play: resentment, defiance past a new sub's, a mood gone flat. It declines house rules, and pays a forfeit with
// backchat. Sour and hoping a spanking will set them right (short of structure, with spanking in their terms), they'll take house rules all the same.)
const SOUR = 0.3;
const sourness = S => c01(1.6 * S.rel.resentment + 0.4 * Math.max(0, S.rel.defiance - 0.5) + 0.5 * Math.max(0, 0.6 - Needs.mood(S.needs)));
const hopingForIt = S => S.needs.structure < 0.45 && Sub.allows(S.sub, 'spanking') && feeling(S) !== 'guarded';
function racePlainWhy(S, now) {
  if (sore(S, now) && now - (S.flags.markedAt || 0) < 12 * HOUR) return 'sore';
  if (Memory.since(S.memory, 'spanking', now) < 3 * HOUR) return 'sore';
  if (Memory.since(S.memory, 'word', now) < DAY) return 'word';
  if (feeling(S) !== 'warm') return 'hurt';
  if (sourness(S) >= SOUR) return hopingForIt(S) ? null : 'sour';
  if (Needs.mood(S.needs) < 0.45) return 'low';
  return null;
}
function raceStart(S, now, o) {
  advance(S, now, { present: true }); o = o || {};
  const refused = tableGameRefused(S, now); if (refused) return refused;
  return withRng(S, rng => {
    const no = tableGameNo(S, now, o, 'a board game', 'a board game', rng); if (no) return no;
    const mode = gameMode(S, S.flags.raceForce, rng), why = racePlainWhy(S, now), tr = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful;
    // (sour and hoping it'll set them right: they may ask for house rules themselves, flatly)
    const sour = !why && sourness(S) >= SOUR;
    const A = S.flags.raceAsk, ask = !why && (A === true || (A == null && (fondness(S) > 0.15 && rng.chance(c01(0.1 + 0.4 * tr + 0.5 * (S.flags.playUrge || 0))) || sour && rng.chance(0.5))));
    stopPastime(S, now);
    S.race = { since: now, mode, rules: null, asked: ask, turns: 0 };
    S.raceSeries = { games: 0, you: 0, them: 0 };
    return { ok: true, text: line(S, ask ? (sour ? 'race_askHouseSour' : 'race_askHouse') : 'race_yes', rng), ask, sour, plain: why, game: Object.assign({ seed: rng.int(1, 2 ** 30), mode }, raceTerms(S)) };
  });
}
// (the rules, chosen: house rules they'd rather not, and it's plain, said kindly; and it's not naughty)
function raceRules(S, rules, now) {
  if (!S.race) return null;
  return withRng(S, rng => {
    const why = rules === 'house' ? racePlainWhy(S, now) : null, R = S.race;
    R.rules = rules === 'house' && !why ? 'house' : 'plain';
    if (S.raceSeries) S.raceSeries.rules = R.rules;
    const key = why ? 'race_plainPlease_' + why : R.rules === 'house' ? (R.asked ? 'race_houseAsked' : 'race_houseYes') : R.asked ? 'race_plainAsked' : 'race_plainYes';
    if (R.rules === 'house') Memory.add(S.memory, now, 'houseRules', {}, 0.3);
    return { rules: R.rules, declined: why, text: line(S, key, rng) };
  });
}
// (the stake, house rules, chosen after: the swats and kisses cards once, twice or three times over. Kept for a rematch. Sour, they
// don't much care)
function raceStake(S, stake, now) {
  if (!S.race) return null;
  return withRng(S, rng => {
    const n = [1, 2, 3].includes(stake) ? stake : 1; S.race.stake = n; if (S.raceSeries) S.raceSeries.stake = n;
    const sour = sourness(S) >= SOUR;
    return { stake: n, sour, text: line(S, sour ? 'race_stakeSour' : 'race_stake' + n, rng) };
  });
}
// (what their terms allow in the forfeits: swats at all; bare, for the swats or the corner; which implements; corner time)
function raceTerms(S) {
  const swats = Sub.allows(S.sub, 'spanking'), corner = Sub.allows(S.sub, 'corner'), L = S.sub.limits;
  return { swats, bare: (swats || corner) && L.bare !== false, implements: swats ? (L.implements || []).filter(k => k !== 'hand' && Sub.allows(S.sub, 'spanking', k)) : [], corner,
    kisses: Sub.allows(S.sub, 'kiss') };
}
// (what you owe them from a race: a cuddle, so many minutes cuddled up; kisses in it; a compliment. An older save's list of them, read as
// it would be now: a cuddle five minutes, a compliment once)
function raceOwed(S) {
  const O = S.raceOwed;
  if (O && Array.isArray(O.you)) { O.cuddle = (O.cuddle || 0) + 5 * O.you.filter(k => k === 'cuddle').length; O.praise = !!O.praise || O.you.includes('praise'); O.kisses = O.kisses || 0; delete O.you; }
  return O || null;
}
const youOwe = O => !!O && (O.cuddle > 0 || O.kisses > 0 || !!O.praise);
const raceOwes = O => !!O && (O.swats > 0 || O.corner > 0 || youOwe(O));
function raceProgress(S, res) { if (S.race) { S.race.turns = res.turns; S.race.cheats = res.cheats; } }
function raceEnd(S, res, now) {
  if (!S.race) return null;
  advance(S, Math.max(S.clock.t, now), { present: true });
  if (!S.race) return null;
  return withRng(S, rng => raceOver(S, res, Math.max(S.clock.t, now), rng, null));
}
function raceOver(S, res, t, rng, ev) {
  const G = S.race; S.race = null;
  const fin = !!res.finished, share = fin ? 1 : c01((res.turns || 0) / RACE_TURNS), half = fin ? 1 : 0.5;
  const since = S.last.play != null ? (t - S.last.play) / HOUR : Infinity, k = Needs.effect('play', since), g = Needs.CARE.play.gives;
  if (share > 0.04) applyNeeds(S, { fun: g.fun * k * share, attention: (g.attention + 0.06) * k * half, rest: g.rest * share });
  if (share >= 0.25) { S.last.play = t; const T = today(S); if (!T.played.includes('a board game')) T.played.push('a board game'); }
  const mode = res.mode || (G && G.mode), rules = res.rules || (G && G.rules) || 'plain';
  const out = { ok: true, finished: fin, share, winner: fin ? res.winner : null, rules, lines: [], brat: null, breach: null, mean: false, owed: null };
  const said = (key, x) => out.lines.push({ key, text: line(S, key, rng, x) }), temper = snapTemper(S);
  const rec = S.games || (S.games = {}), Rc = rec.race || (rec.race = { played: 0, won: 0, lost: 0, house: 0 });
  if (fin) {
    Rc.played++; if (rules === 'house') Rc.house++;
    if (res.winner === 'them') { Rc.won++; applyNeeds(S, { fun: 0.04 }); said(temper >= 0.5 ? 'race_gloat' : 'race_won'); }
    else { Rc.lost++; if (temper >= 0.55) applyNeeds(S, { fun: -0.03 }); said(temper >= 0.55 ? 'race_sore' : 'race_lost'); }
    Memory.add(S.memory, t, 'race', { winner: res.winner, rules, stake: res.stake || 1 }, 0.25);
  }
  const C = res.cheats || [], caught = C.filter(c => c.caught).length;
  if (C.length && mode === 'playful') {
    // (in fun: one breach, whatever the count, and bratting in fun to answer, now or later)
    const b = breach(S, rng, Rules.PLAYFAIR, caught ? 'caught' : 'confessed', t, { playful: true, times: C.length, game: 'race' }); b.knownAt = t;
    const p = { id: uid(S, 'p'), kind: 'brat', act: 'miscount', playful: true, breach: b.id, t, seen: t, text: line(S, caught ? 'race_caughtFun' : 'race_confess', rng) };
    S.pending.push(p); out.brat = p.id; out.breach = b.id; out.cheats = C.length; out.caught = caught;
    Memory.add(S.memory, t, 'miscounted', { playful: true, times: C.length, caught }, 0.3);
  } else if (caught && mode === 'malicious') {
    const b = breach(S, rng, Rules.PLAYFAIR, 'caught', t, { deliberate: true, times: caught, game: 'race' }); b.knownAt = t;
    out.breach = b.id; out.mean = true; said('race_caughtMean'); applyRel(S, { defiance: 0.01 });
  }
  if (res.wrong && mode !== 'playful') applyRel(S, { resentment: 0.01 * Math.min(2, res.wrong) });
  // (what's owed, to settle now: only with you here, and only under house rules)
  const O = res.owed;
  // (a rematch's game started with what was owed already, so this is all of it; lost: the run of games, so far)
  const Sr = S.raceSeries || (S.raceSeries = { games: 0, you: 0, them: 0 });
  Sr.rules = rules;
  if (fin && !ev) { Sr.games++; Sr[res.winner === 'you' ? 'you' : 'them']++; }
  // (swats let off ahead of time, and none drawn since: kept for the next game of the run, if there is one)
  if (!ev && rules === 'house') Sr.credit = (O && O.credit) || 0;
  if (!ev && rules === 'house' && raceOwes(O)) S.raceOwed = out.owed = { swats: O.swats || 0, bare: !!O.bare && (O.swats > 0 || O.corner > 0), implement: O.swats > 0 && O.implement || null, arm: !!O.arm && O.swats > 0, corner: O.corner || 0,
    cuddle: O.cuddle || 0, kisses: O.kisses || 0, praise: !!O.praise, t, lost: Sr.you > Sr.them, mode };
  else S.raceOwed = null;
  // (another? Finished, with you here, and not tired, low, sulking or near bed, and not all night: they may ask, more if playful, more
  // still as a sore loser, or to settle it at one each; or you can)
  out.series = Object.assign({}, Sr);
  if (fin && !ev && !againNo(S, t)) {
    out.canAgain = true;
    const tr = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful, tied = Sr.games >= 2 && Sr.you === Sr.them;
    if (rng.chance(c01(0.1 + 0.4 * tr + 0.3 * temper + (res.winner === 'you' ? 0.15 : 0) + (tied ? 0.3 : 0) - 0.2 * (Sr.games - 1)))) {
      out.askAgain = true; said(tied ? 'race_againDecider' : res.winner === 'you' ? 'race_againLost' : 'race_againWon');
    }
  }
  if (ev) ev.push(Object.assign({ t, type: 'race' }, out));
  return out;
}
// (why not another game, if not: tired, low, sulking, within half an hour of bed or past it, or five games already)
function againNo(S, now) {
  const toBed = (bedtimeOf(S) - localMin(now, S.clock.tz) + 1440) % 1440;
  if (S.needs.rest < 0.3 || toBed < 30 || toBed > 1440 - 240) return 'tired';
  if (Needs.mood(S.needs) < 0.4 || sulking(S)) return 'low';
  if (S.raceSeries && S.raceSeries.games >= 5) return 'enough';
  return null;
}
// (another game, before settling up: theyAsked, and you said yes; or you ask, and they may say no (that isn't naughty); or no: they asked,
// and you'd rather settle up. The same rules; what's owed comes too, and is added to.)
function raceAgain(S, now, o) {
  o = o || {};
  advance(S, Math.max(S.clock.t, now), { present: true });
  const Sr = S.raceSeries; if (!Sr || S.race || S.scene) return { ok: false, reason: 'none' };
  return withRng(S, rng => {
    if (o.no) { applyNeeds(S, { attention: -0.01 }); return { ok: false, reason: 'no', text: line(S, 'race_againDeclined', rng) }; }
    const why = againNo(S, now);
    if (why) return { ok: false, reason: why, text: line(S, 'race_againNo_' + why, rng) };
    const mode = gameMode(S, S.flags.raceForce, rng), rules = Sr.rules || 'plain', O = raceOwed(S);
    S.race = { since: now, mode, rules, stake: Sr.stake || 1, asked: !!o.theyAsked, turns: 0, again: Sr.games };
    return { ok: true, text: o.theyAsked ? null : line(S, 'race_againYes', rng), rules,
      game: Object.assign({ seed: rng.int(1, 2 ** 30), mode, rules, stake: Sr.stake || 1, owed: O || Sr.credit ? { swats: O ? O.swats : 0, bare: !!O && O.bare, implement: O ? O.implement : null, arm: !!O && O.arm, corner: (O && O.corner) || 0,
        cuddle: (O && O.cuddle) || 0, kisses: (O && O.kisses) || 0, praise: !!O && !!O.praise, credit: Sr.credit || 0 } : null, series: Object.assign({}, Sr) }, raceTerms(S)) };
  });
}
// (settling up: their swats, over your knee (the scene's set up here; World.raceSwatted takes it), or let off; then their time in the corner,
// as play (World.raceCorner's), or let off; yours, paid, or not)
function raceSettle(S, what, now) {
  const O = raceOwed(S); if (!O) return null;
  advance(S, Math.max(S.clock.t, now), { present: true });
  return withRng(S, rng => {
    const out = { ok: true, what, text: null };
    if (what === 'swats') {
      if (!(O.swats > 0) || !Sub.allows(S.sub, 'spanking')) return { ok: false };
      // (how they'll take it. Sour, more so having lost, or after a mean game: attitude, a grumble or more than one, and past two it's yours
      // to call; hoping it'd set them right, a little less. Warm, fond and playful, and not sore: they may want more than the die said, and
      // "forget" to count one, or two.)
      const a = c01(sourness(S) + (O.lost ? 0.2 : 0) + (O.mode === 'malicious' ? 0.15 : 0) - (hopingForIt(S) ? 0.1 : 0));
      let attitude = 0, more = 0;
      if (rng.chance(c01(2 * (a - 0.2)))) attitude = 2 + (rng.chance(a) ? 1 : 0);
      else if (rng.chance(c01(1.5 * (a - 0.1)))) attitude = 1;
      const pl = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful;
      if (!attitude && a < 0.2 && feeling(S) === 'warm' && fondness(S) > 0 && pl > 0.45 && !sore(S, now)) {
        const w = c01(0.2 + 0.6 * fondness(S) + 0.8 * (pl - 0.5) + 0.5 * (S.flags.playUrge || 0));
        if (rng.chance(w)) more = 1 + (O.swats > 2 && rng.chance(w * 0.5) ? 1 : 0);
      }
      // (how: bare, or with an implement their terms allow, over the arm of the sofa for the belt, or the paddle if it said so)
      const impl = O.implement && Sub.allows(S.sub, 'spanking', O.implement) ? O.implement : 'hand', position = positionFor(impl, O.arm ? 'arm' : null), bare = !!O.bare;
      // (as play, with their colours: a warm-up, then what's owed, once they're warm enough for it; more after it is fine by them, and only
      // their colours say otherwise. Red, or their word, stops it)
      S.scene = { kind: 'forfeit', n: O.swats, t: now, implement: impl, position, bare, attitude, more };
      return Object.assign(out, { n: O.swats, attitude, more, profile: S.sub, rel: Object.assign({}, S.rel), marks: Object.assign({}, S.marks), implement: impl, position, bare, lights: true });
    }
    if (what === 'corner') {
      if (!(O.corner > 0) || !Sub.allows(S.sub, 'corner') || busy(S) || S.scene) return { ok: false };
      // (bare, if bare was drawn and their terms allow a bare corner: they get there, then lower them)
      const mins = O.corner, bare = !!O.bare && Sub.allows(S.sub, 'corner', 'bare'); O.corner = 0; O.bare = false; stopPastime(S, now);
      S.activity = { kind: 'corner', since: now, until: now + mins * MIN, play: true }; if (bare) S.activity.bare = true;
      Memory.add(S.memory, now, 'raceCorner', { mins, bare }, 0.2);
      Object.assign(out, { mins, bare, until: S.activity.until, text: line(S, bare ? 'race_cornerGoBare' : 'race_cornerGo', rng) });
    }
    else if (what === 'letOff') { out.text = line(S, S.rel.desire >= WARM && (S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful) > 0.55 ? 'race_letOffAw' : 'race_letOff', rng); Object.assign(O, { swats: 0, bare: O.corner > 0 && O.bare, implement: null, arm: false }); }
    else if (what === 'cornerOff') { O.corner = 0; O.bare = false; out.text = line(S, 'race_cornerOff', rng); }
    // (yours: the compliment, said; the cuddle's World.cuddleStart's, with { owed: true }; or not now, and they mind a little)
    else if (what === 'praise') { if (!O.praise) return { ok: false }; O.praise = false; applyNeeds(S, { attention: 0.05, fun: 0.02 }); applyRel(S, { desire: 0.01 }); out.text = line(S, 'race_praised', rng); }
    else if (what === 'skip' || what === 'praiseSkip' || what === 'cuddleSkip') {
      if (what !== 'cuddleSkip') O.praise = false; if (what !== 'praiseSkip') { O.cuddle = 0; O.kisses = 0; }
      applyNeeds(S, { attention: -0.01 }); out.text = line(S, 'race_youSkip', rng);
    }
    if (!raceOwes(O)) S.raceOwed = null;
    return out;
  });
}
// (the swats given: as play, so no verdict and nothing settled; marks as any spanking leaves them. Red: more than a forfeit, and it stings
// more than the swats. Their word: it stopped, as it always will, and that's all. res.forfeit (js/ui/spank.js): a count missed and called
// out, and it's more, as they wanted; missed and let go, and they noticed you didn't. Attitude let go by, they got away with it, a little;
// called, the forfeit's off, and what's left owed with it, and it went on as a real correction there and then: a rule broken (no back-talk,
// if it's one of yours; else playing fair), answered for by it (calledOut), with its verdict, follow-ups and aftercare.)
function raceSwatted(S, res, now) {
  const sc = S.scene; if (!sc || sc.kind !== 'forfeit') return null;
  const F = res.forfeit || {};
  const word = res.outcome === 'word';
  if (res.called || F.called) { S.raceOwed = null; return calledOut(S, sc, res, now); }
  // (their word, or red: the corner's off too; attitude called, everything left owed is)
  S.scene = null;
  if (S.raceOwed) {
    if (word || res.outcome === 'red') S.raceOwed.corner = 0;
    Object.assign(S.raceOwed, { swats: 0, bare: S.raceOwed.corner > 0 && S.raceOwed.bare, implement: null, arm: false });
    if (F.called || !raceOwes(S.raceOwed)) S.raceOwed = null;
  }
  setMarks(S, res.marks, now);
  if (res.salve && marked(S)) salveOn(S, now, { during: true });
  return withRng(S, rng => {
    const out = { word, tooHard: false, text: null, more: false, unnoticed: false, sour: false, called: false, breach: null };
    if (word) { Memory.add(S.memory, now, 'word', { forfeit: true }, 0.9); return out; }
    out.tooHard = res.outcome === 'red';
    if (out.tooHard) Memory.add(S.memory, now, 'red', { forfeit: true }, 0.7);
    if (out.tooHard) { applyRel(S, { comfort: -0.02, resentment: 0.015 }); out.text = line(S, 'race_swatTooHard', rng); }
    else if (F.attitude > 0) { applyNeeds(S, { attention: 0.03 }); applyRel(S, { defiance: 0.005 * Math.min(3, F.attitude) }); out.sour = true; out.text = line(S, 'race_swatSour', rng); }
    else {
      const x = F.extra || 0;
      applyNeeds(S, { fun: 0.05 + 0.02 * x, attention: 0.05 }); applyRel(S, { submission: 0.005, comfort: 0.005, desire: (feeling(S) === 'warm' ? 0.01 : 0) + 0.005 * x });
      out.more = x > 0; out.unnoticed = !x && F.forgot > 0 && F.missed > 0;
      out.text = line(S, out.more ? 'race_swatMore' : out.unnoticed ? 'race_swatUnnoticed' : 'race_swatAfter', rng);
    }
    noteTaken(S, Memory.add(S.memory, now, 'forfeit', { n: sc.n, hits: res.hits, tooHard: out.tooHard, extra: F.extra || 0, attitude: F.attitude || 0, implement: sc.implement !== 'hand' ? sc.implement : undefined, bare: sc.bare || undefined }, 0.4));
    return out;
  });
}
// ── The dynamic, and role play (js/ui/app.js: Correct, then Dynamic, or Role play) ──
// Not everything is something to answer for. Three, from the dynamic itself. Maintenance: always yours to call, and how much; part of the
// dynamic, so it isn't refused, even with marks still fresh (World.maintain). It plays as a correction does, their word alone stopping it,
// for something modest to answer for (smaller, if they've been spanked lately or often, so the same reads as harsh sooner): a verdict, then
// aftercare, always, and nothing after it. More than twice in a week is harsh however light it is. Once it's been had two weeks running,
// they come to expect it, and ask if it lapses. "You asked for it": they asked (maybe for an implement: one open for them, not theirs yet,
// is their yes to it), and how it's played is yours. "Because I want to": you feel like it, and the dynamic allows that; they can say no, as
// to any play, and that isn't naughty. The two in play, and the role plays, are as play: nothing on the list, no verdict, nothing settled,
// and a check-in after, not aftercare. Five role plays: late for work (you're
// the boss), a speeding ticket (the officer), overdue library books (the librarian), cheating at cards (the pit boss) and a kitchen (the
// head chef). A role play is there to lead to a spanking, so nobody's let off: the charge, then a back-and-forth (two exchanges: press them,
// hear them out, or call their bluff) that builds the count, as they play it innocent and contrite, stubborn and reluctant, or cheeky. All an
// act: they agreed to it. Then a warm-up across your knee with your hand, and the role's own part, counted: its implement, and where (over
// the desk, the bonnet, the back room's table: the arm of the sofa), or the hand, if that isn't in their terms. They call you as the role
// would: Boss, Officer, Chef; Sir or Ma'am, as strangers do (player.address), or nothing. Each sub has a favourite role, found out in play.
// Into character and out of it, clearly; a check-in after, not aftercare. They may say no, which isn't naughty: red last time (within twelve
// hours), sore, only just done, after their word, guarded with you, sour (unless they're hoping it'll set them right) or low. In play, their
// colours (js/correction.js's lights): yellow, with why, to put right; red, if it isn't, and only red is more than play. Past the edge,
// no red, it felt real, and that's what it's for; fond of you and wanting it, they can take a little more in play than in a correction. Real
// attitude isn't play: in a count, it's yours to call; in a role play, it shows before you start, out of character, and you can call that.
// Called, it's a rule broken (no back-talk if that's one of yours, else playing fair). Before it starts, it's on the list; partway, it goes
// on as a real correction there and then, answered for by it (calledOut). Their word stops it, as ever.
const SCENES = {
  maintenance: { group: 'dynamic', label: 'Maintenance', correction: true },
  asked: { group: 'dynamic', label: 'You asked for it' },
  want: { group: 'dynamic', label: 'Because I want to' },
  late: { group: 'role', label: 'Late for work', address: 'Boss', part: { implement: 'hairbrush', position: 'arm', where: 'Over the desk' } },
  speeding: { group: 'role', label: 'A speeding ticket', address: 'Officer', part: { implement: 'belt', position: 'arm', where: 'Over the bonnet' } },
  library: { group: 'role', label: 'Overdue books', address: 'honour', part: { implement: 'paddle', position: 'otk', where: 'Across my knee, quietly', shh: true } },
  cards: { group: 'role', label: 'Cheating at cards', address: 'honour', part: { implement: 'belt', position: 'arm', where: 'In the back room' } },
  chef: { group: 'role', label: 'In the kitchen', address: 'Chef', part: { implement: 'spoon', position: 'otk', where: 'Across my knee', chef: true } },
};
const ROLES = Object.keys(SCENES).filter(k => SCENES[k].group === 'role');
const SCENE_ASK_LAPSE = 3 * HOUR, SCENE_GAP = 2 * HOUR, RED_HOURS = 12, MAINT_DAYS = 7, MAINT_ASK = 0.6, ASK_SCENE_AT = 0.5, ASK_SCENE_AGAIN = 6 * HOUR;
// (a role play's count: from what they did, then the back-and-forth; never fewer than four, nor more than thirty. Two exchanges. Heard out,
// they play their part: owning up takes some off, digging in or a cheeky answer adds)
const ROLE_N = [4, 30], BEATS = 2, HEAR = { contrite: -3, stubborn: 2, cheeky: 3 };
// (what strangers call you: Sir, Ma'am, or neither; an older save's, from what they call you)
const ADDRESS = { sir: 'Sir', maam: 'Ma’am', neither: null };
function strangers(S) {
  const P = S.player;
  if (!(P.address in ADDRESS)) { const t = String(P.title || '').trim().toLowerCase().replace(/[’'.]/g, ''); P.address = t === 'sir' ? 'sir' : ['maam', 'madam', 'miss'].includes(t) ? 'maam' : 'neither'; }
  return P.address;
}
// (what they call you in the role: its own title, or Sir or Ma'am as strangers do, or nothing)
const roleAddress = (S, id) => { const a = SCENES[id] && SCENES[id].address; return a === 'honour' ? ADDRESS[strangers(S)] : a || null; };
// (their favourite role: decided from the start, without touching the save's dice, and found out when they ask for it or play it)
function favRole(S) {
  const P = S.sub.prefs;
  if (!ROLES.includes(P.role)) P.role = ROLES[(Math.imul((S.seed >>> 0) ^ 0x9e3779b9, 2654435761) >>> 0) % ROLES.length];
  return P.role;
}
// (why not, if not)
function sceneNo(S, now) {
  if (Memory.since(S.memory, 'red', now) < RED_HOURS * HOUR) return 'red';
  // (tender: cream eases sitting on it, not another spanking)
  if (tender(S) && now - (S.flags.markedAt || 0) < 12 * HOUR) return 'sore';
  if (Memory.since(S.memory, 'spanking', now) < 3 * HOUR) return 'sore';
  if (Math.min(Memory.since(S.memory, 'scene', now), Memory.since(S.memory, 'forfeit', now)) < SCENE_GAP) return 'again';
  if (Memory.since(S.memory, 'word', now) < DAY) return 'word';
  if (feeling(S) === 'guarded') return 'guarded';
  if (sourness(S) >= SOUR && !hopingForIt(S)) return 'sour';
  if (Needs.mood(S.needs) < 0.4) return 'low';
  return null;
}
// (a line of the scene's own: js/lines.js scene(); in a role play, they call you as the role would, and its facts fill in, as words)
function sceneFills(S, sc) {
  if (!SCENES[sc.id] || SCENES[sc.id].group !== 'role') return {};
  const a = roleAddress(S, sc.id), F = { you: a, You: a, n: Lines.words(sc.n), N: Lines.words(sc.n, true) };
  for (const k in sc.facts || {}) F[k] = typeof sc.facts[k] === 'number' ? Lines.words(sc.facts[k]) : sc.facts[k];
  return F;
}
function sceneSay(S, sc, part, manner) { const r = lineRng(S); try { return Lines.scene(sc.id, part, ctx(S, { rng: r, fills: sceneFills(S, sc) }), null, manner || sc.manner); } finally { S.lineRng = r.state; } }
function sceneOutSay(S, part, plain) { const r = lineRng(S); try { return Lines.sceneOut(part, ctx(S, { rng: r }), plain); } finally { S.lineRng = r.state; } }
// (how they'll play it; and, under that, how they really are: attitude, as a forfeit's, or wanting more than you said. A role play: innocent
// and contrite, stubborn and reluctant, or cheeky; playful and in good spirits, cheekier, the more so in their favourite)
function sceneManner(S, id, rng) {
  const pl = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful, U = S.flags.playUrge || 0, sour = sourness(S) >= SOUR;
  if (id === 'maintenance') return sour ? 'sulky' : rng.weighted([['sorry', 2], ['cheeky', 0.4 + pl], ['sulky', 0.2]]);
  if (SCENES[id].group === 'role') {
    const fav = id === favRole(S), mood = Needs.mood(S.needs);
    return rng.weighted([['cheeky', 0.3 + pl + U + 0.5 * (mood - 0.5) + (fav ? 0.4 : 0)], ['contrite', 0.5 + 0.8 * (1 - pl) + 0.4 * fondness(S)], ['stubborn', 0.4 + 0.8 * S.rel.defiance + (sour ? 0.8 : 0)]]);
  }
  return rng.weighted([['cheeky', 0.5 + pl + U], ['sorry', 0.8], ['sulky', 0.2 + (sour ? 1.2 : 0) + 0.5 * S.rel.defiance]]);
}
// (a role play's facts, and the count they make: minutes late this week; miles an hour over; days overdue; hands won running; plates sent back)
function roleFacts(id, rng) {
  if (id === 'late') { const m = [rng.int(2, 5), rng.int(3, 6), rng.int(6, 10)], n = m[0] + m[1] + m[2]; return { n, facts: { mon: m[0], wed: m[1], today: m[2], total: n } }; }
  if (id === 'speeding') { const over = rng.int(8, 16); return { n: over, facts: { over, speed: 30 + over } }; }
  if (id === 'library') { const days = rng.int(8, 14); return { n: days, facts: { days, books: rng.int(2, 4) } }; }
  if (id === 'cards') { const hands = rng.int(6, 10); return { n: hands, facts: { hands, aces: 0 } }; }
  const plates = rng.int(3, 5); return { n: plates * 3, facts: { plates, table: rng.int(2, 12) } };
}
const roleN = n => clamp(Math.round(n), ROLE_N[0], ROLE_N[1]);
function sceneStart(S, id, now, o) {
  o = o || {};
  advance(S, now, { present: true });
  const D = SCENES[id]; if (!D || D.correction) return { ok: false, reason: 'none' };
  const refused = tableGameRefused(S, now); if (refused) return refused;
  if (!Sub.allows(S.sub, 'spanking')) return { ok: false, reason: 'terms' };
  return withRng(S, rng => {
    if (sulking(S)) return { ok: false, reason: 'sulking', text: line(S, 'care_refuse', rng) };
    const why = sceneNo(S, now);
    if (why) return { ok: false, reason: why, text: line(S, 'scene_no_' + why, rng) };
    const manner = sceneManner(S, id, rng), pl = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful, role = D.group === 'role';
    const a = c01(sourness(S) - (hopingForIt(S) ? 0.1 : 0) + (S.rel.defiance > 0.5 ? 0.1 : 0));
    let attitude = 0, more = 0;
    if (rng.chance(c01(2 * (a - 0.2)))) attitude = 2 + (rng.chance(a) ? 1 : 0);
    else if (rng.chance(c01(1.5 * (a - 0.1)))) attitude = 1;
    if (!attitude && a < 0.2 && feeling(S) === 'warm' && pl > 0.4 && !role) {
      const w = c01(0.2 + 0.6 * fondness(S) + 0.8 * (pl - 0.5) + 0.5 * (S.flags.playUrge || 0) + (id === 'asked' ? 0.25 : 0));
      if (rng.chance(w)) more = 1 + (rng.chance(w * 0.5) ? 1 : 0);
    }
    stopPastime(S, now);
    // (they'd asked for it, and you've taken them up on it: that's their answer)
    if (id === 'asked' && S.pending.some(p => p.kind === 'request' && p.what === 'scene')) { S.pending = S.pending.filter(p => !(p.kind === 'request' && p.what === 'scene')); o = Object.assign({}, o, { asked: true }); }
    const sc = S.scene = { kind: 'play', id, variant: null, manner, attitude, more, t: now, implement: 'hand', asked: !!o.asked, n: null };
    // (their favourite: they say so, and now you know)
    const fav = role && id === favRole(S);
    if (fav) Memory.learn(S.memory, 'role', id, now);
    if (role) { const f = roleFacts(id, rng); sc.n = f.n; sc.facts = f.facts; sc.beat = 0; sc.said = []; }
    // (something real still to answer for: they may wonder aloud whether this is instead of it)
    const waiting = !o.asked && known(S).length > 0 && rng.chance(0.6) ? line(S, 'scene_waiting', rng) : null;
    const say = part => sceneSay(S, sc, part);
    // (yes, out of character, and clearly: it's play, and they want it. A role play, sour underneath: that's their answer instead, out of
    // character, before anything starts; yours to call. Then your reminder: their colours, and their answer, green)
    const aside = role && attitude >= 2 ? line(S, 'scene_aside', rng) : null;
    const out = { ok: true, id, manner, attitude, more, fav, role, address: role ? roleAddress(S, id) : null, aside,
      yes: o.asked || aside ? null : line(S, fav ? 'scene_yesFav' : role ? 'scene_yesRole' : 'scene_yes', rng), waiting,
      colours: Lines.you('scene_colours', ctx(S, { rng })), green: line(S, aside ? 'scene_greenSour' : 'scene_green', rng),
      open: say('open'), charge: role ? say('charge') : null, reply: role ? null : say('reply') };
    if (role) { out.n = sc.n; out.beat = beatOut(S, sc); }
    return out;
  });
}
// (an exchange in a role play: what they say, and your three ways of answering it; in the back room, the second is the cut of the deck)
function beatOut(S, sc) {
  const i = sc.beat, P = 'beats.' + i;
  if (sc.cut === 'cheat') return { i, her: null, opts: ['call', 'stand'].map(v => ({ v, label: sceneSay(S, sc, `${P}.${v}.label`) })) };
  const kinds = sc.id === 'cards' && i === 1 ? ['cut'] : ['press', 'hear', 'bluff'];
  return { i, her: sceneSay(S, sc, P + '.her'), opts: kinds.map(v => ({ v, label: sceneSay(S, sc, `${P}.${v}.label`) || sceneSay(S, sc, 'labels.' + v) })) };
}
// (pressed: what it adds, the role's own way. An excuse taken apart; the radar read again, and it's higher, then their record read out;
// the damage read out; their sleeves searched, and every ace in them; the plate tasted, then the sauce)
function rolePress(S, sc, rng) {
  const F = sc.facts;
  if (sc.id === 'late') return 5;
  if (sc.id === 'speeding') { if (sc.beat > 0) return 3; const d = rng.int(2, 5); F.speed += d; F.over += d; return d; }
  if (sc.id === 'library') return 3;
  if (sc.id === 'cards') { const n = sc.manner === 'contrite' ? 1 : sc.manner === 'stubborn' ? rng.int(2, 3) : rng.int(3, 4); F.aces += n; F.found = n; return 2 * n; }
  return 3;
}
const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'], RANKS = { 11: 'jack', 12: 'queen', 13: 'king', 14: 'ace' };
// (an exchange answered: yours, then theirs, and the count as it stands. Their bluff called, and that's the back-and-forth done)
function sceneBeat(S, how, now) {
  const sc = S.scene; if (!sc || sc.kind !== 'play' || sc.beat == null || sc.beat >= BEATS) return null;
  const i = sc.beat, P = 'beats.' + i, kinds = sc.cut === 'cheat' ? ['call', 'stand'] : sc.id === 'cards' && i === 1 ? ['cut'] : ['press', 'hear', 'bluff'];
  if (!kinds.includes(how)) return null;
  return withRng(S, rng => {
    const was = sc.n; let d = 0, after = null;
    if (how === 'press') { d = rolePress(S, sc, rng); if (sc.id === 'cards') after = 'found'; }
    else if (how === 'hear') {
      d = HEAR[sc.manner] || 0;
      // (arguing with the radar: you read it again, and it's higher)
      if (sc.id === 'speeding' && sc.manner === 'stubborn') { d = rng.int(2, 5); sc.facts.speed += d; sc.facts.over += d; after = 'radar'; }
    } else if (how === 'cut') {
      // (high, and the house is lenient; low, it isn't. Cheeky, they may cut themselves an ace: yours to call, or let stand)
      const cheat = sc.manner === 'cheeky' && rng.chance(0.6), rank = cheat ? 14 : rng.int(2, 14);
      sc.facts.card = `the ${RANKS[rank] || Lines.words(rank)} of ${rng.pick(SUITS)}`;
      if (cheat) { sc.cut = 'cheat'; after = 'cheat'; } else { d = rank >= 11 ? -4 : rank <= 5 ? 4 : 0; after = rank >= 11 ? 'high' : rank <= 5 ? 'low' : 'mid'; }
    } else if (how === 'call') d = 5;
    else if (how === 'stand') d = -4;
    sc.n = roleN(sc.n + d); sc.said.push(how);
    const you = sceneSay(S, sc, `${P}.${how}.you`), text = sceneSay(S, sc, `${P}.${how}.her`), then = after ? sceneSay(S, sc, `${P}.${how}.${after}`) : null;
    if (how === 'call' || how === 'stand') sc.cut = 'done';
    if (sc.cut !== 'cheat') sc.beat = how === 'bluff' ? BEATS : i + 1;
    return { ok: true, you, text, then, d: sc.n - was, n: sc.n, cheat: sc.cut === 'cheat', next: sc.beat < BEATS ? beatOut(S, sc) : null };
  });
}
// (the role's own part: its implement, and where. If that isn't in their terms, there's no part: an ordinary spanking across your knee
// (fallback), in the role's voice)
function rolePart(S, sc) {
  const p = SCENES[sc.id].part, ok = p.implement === 'hand' || Sub.allows(S.sub, 'spanking', p.implement);
  return Object.assign({ n: sc.n }, p, ok ? {} : { implement: 'hand', position: 'otk', where: 'Across my knee', fallback: true });
}
// (a scene settled: as it comes, and how it's played is yours; a role play, the count it's come to, warmed up across your knee, then its own
// part. Or their attitude, called (a role play's, as it showed, before anything starts), and it's on the list.)
function sceneSettle(S, how, now, o) {
  const sc = S.scene; if (!sc || sc.kind !== 'play') return null;
  o = o || {};
  // (in play, wanting it and fond of you, they can take a little more: it's meant to feel real; a little more again in their favourite)
  const tol = S.sub.pain && S.sub.pain.tolerance != null ? S.sub.pain.tolerance : 0.5, lift = sc.attitude >= 2 ? 0 : 0.04 + 0.1 * fondness(S) + (sc.id === favRole(S) ? 0.04 : 0);
  const base = { profile: Object.assign({}, S.sub, { pain: Object.assign({}, S.sub.pain, { tolerance: r3(c01(tol + lift)) }) }), rel: Object.assign({}, S.rel), marks: Object.assign({}, S.marks), implement: 'hand', lights: true };
  if (how === 'spank' && SCENES[sc.id].group !== 'role') return Object.assign(base, { ok: true, attitude: sc.attitude, more: sc.more, place: sceneSay(S, sc, 'place') });
  if (how === 'spank') {
    const part = rolePart(S, sc); sc.part = part;
    // (its implement not theirs yet, but open: the role calls for it, and they may say so, out of character, before it's given)
    const k = SCENES[sc.id].part.implement, bid = part.fallback && gateOpen(S, now).includes(k) && sc.attitude < 2 && withRng(S, rng => rng.chance(c01(0.5 + 0.4 * fondness(S) - sourness(S))))
      ? { implement: k, text: withRng(S, rng => line(S, 'gate_bidRole', rng, { fills: { impl: IMPL[k] } })) } : null;
    if (bid) sc.bid = k;
    return Object.assign(base, { ok: true, part, bid, attitude: sc.attitude, address: roleAddress(S, sc.id), you: sceneSay(S, sc, part.fallback ? 'reckonHand' : 'reckon'), text: sceneSay(S, sc, 'reckonReply') });
  }
  S.scene = null;
  if (how === 'attitude') return withRng(S, rng => sceneCalled(S, sc, now, rng));
  return { ok: true };      // (stopped before it started: nothing more)
}
function sceneCalled(S, sc, now, rng) {
  const m = ruleOfType(S, 'manners'), b = breach(S, rng, m || Rules.PLAYFAIR, 'caught', now, { deliberate: true, scene: sc.id, forfeit: true }); b.knownAt = now;
  applyRel(S, { defiance: 0.01 }); Memory.add(S.memory, now, 'scene', { id: sc.id, called: true }, 0.4);
  return { ok: true, called: true, breach: b.id, rule: b.rule, text: line(S, 'scene_attitude', rng) };
}
// (their attitude, called partway through play, a race's forfeit or a scene: play no more. It went on as a real correction there and then,
// their word alone stopping it, so it's settled as one: the rule broken (no back-talk, if it's one of yours; else playing fair), and the
// spanking as what it was given for it, all of it, with its verdict, follow-ups and aftercare (World.spanked))
function calledOut(S, sc, res, now) {
  const b = withRng(S, rng => breach(S, rng, ruleOfType(S, 'manners') || Rules.PLAYFAIR, 'caught', now, sc.kind === 'forfeit' ? { deliberate: true, game: 'race', forfeit: true } : { deliberate: true, scene: sc.id, forfeit: true }));
  b.knownAt = now; applyRel(S, { defiance: 0.01 });
  Memory.add(S.memory, now, sc.kind === 'forfeit' ? 'forfeit' : 'scene', { id: sc.id, called: true, hits: res.hits }, 0.4);
  S.scene = { kind: 'spanking', ids: [b.id], sev: combined(S, [b]), rule: b.rule, t: sc.t, implement: 'hand', position: 'otk', from: sc.kind };
  return Object.assign(spanked(S, res, now), { called: true, breach: b.id, rule: b.rule });
}
// (what it'll be remembered for: the heaviest thing it was given with, if not the hand)
function heaviestOf(res) { const k = (res.implements || []).reduce((a, j) => ((Discipline.IMPL[j] || 0) > (Discipline.IMPL[a] || 0) ? j : a), 'hand'); return k !== 'hand' ? k : undefined; }
// (it's done: js/correction.js's result. Marks as any spanking leaves them; nothing settled. Then out of character, and how it was. Their
// attitude, called partway: it went on as a real correction, and it's settled as one (calledOut).)
function sceneDone(S, res, now) {
  const sc = S.scene; if (!sc || sc.kind !== 'play') return null;
  const F = res.forfeit || {};
  if (res.called || F.called) return Object.assign(calledOut(S, sc, res, now), { id: sc.id });
  S.scene = null;
  const word = res.outcome === 'word', role = SCENES[sc.id].group === 'role', fav = role && sc.id === favRole(S);
  setMarks(S, res.marks, now);
  if (res.salve && marked(S)) salveOn(S, now, { during: true });
  return withRng(S, rng => {
    const out = { id: sc.id, word, tooHard: false, called: false, sour: false, more: false, unnoticed: false, fav: false, breach: null, you: null, text: null };
    out.role = role;
    if (word) { Memory.add(S.memory, now, 'word', { scene: sc.id }, 0.9); Memory.add(S.memory, now, 'scene', { id: sc.id, word: true }, 0.4); return out; }
    // (only red is more than a scene: past the edge, and no red, is what it's for; yellow, put right, is trust)
    const Lt = res.lights || {};
    out.tooHard = out.red = res.outcome === 'red';
    out.real = !out.red && (res.peak || 0) >= 1; out.heeded = Math.min(2, Lt.heeded || 0); out.yellows = Lt.yellows || 0;
    const x = F.extra || 0, sour = F.attitude > 0 && !out.tooHard;
    if (out.tooHard) { applyRel(S, { comfort: -0.03, resentment: 0.02 }); Memory.add(S.memory, now, 'red', { scene: sc.id, why: Lt.whys && Lt.whys[Lt.whys.length - 1] }, 0.7); }
    else {
      if (out.heeded) applyRel(S, { comfort: 0.006 * out.heeded });
      if (Lt.checks) applyRel(S, { comfort: 0.003 * Math.min(2, Lt.checks) });
      if (out.real) { applyNeeds(S, { fun: 0.04 }); applyRel(S, { desire: 0.005 }); }
      // (what it was for: asked, what they were after; because you wanted to, or a role play, fun together, closer, and their favourite,
      // more so)
      applyNeeds(S, { fun: 0.08 + 0.02 * x, attention: 0.06, structure: 0.05 }); applyRel(S, { desire: feeling(S) === 'warm' ? 0.01 : 0.005 }); S.flags.playUrge = r3(c01((S.flags.playUrge || 0) - (sc.id === 'asked' ? 1 : 0.3)));
      if (sc.id === 'want') { applyNeeds(S, { attention: 0.04 }); applyRel(S, { comfort: 0.004, desire: 0.004 }); }
      if (fav && !sour) { applyNeeds(S, { fun: 0.05 }); applyRel(S, { desire: 0.005 }); out.fav = true; }
      if (sour) { applyRel(S, { defiance: 0.005 * Math.min(3, F.attitude) }); out.sour = true; }
      // (more: theirs, wanting it; a role play's extras (a Shh, a count without "Chef") are the play itself)
      out.more = x > 0 && !role; out.unnoticed = !x && F.forgot > 0 && F.missed > 0;
    }
    // (a role play: out of character, back to us. An everyday one had no character to leave: a check-in all the same, in its own words)
    const plain = !role, O = part => sceneOutSay(S, part, plain);
    out.you = role ? O('you') : sceneSay(S, sc, 'check');
    out.text = out.tooHard ? O('tooHard') : out.sour ? O('sour') : out.more ? O('more') : out.unnoticed ? O('unnoticed')
      : out.heeded && out.yellows ? O('heeded') : out.fav && rng.chance(0.6) ? O('fav') : out.real ? O('real') : sceneSay(S, sc, 'after');
    noteTaken(S, Memory.add(S.memory, now, 'scene', { id: sc.id, hits: res.hits, peak: res.peak, red: out.red, yellows: out.yellows, extra: x, attitude: F.attitude || 0,
      n: sc.n || undefined, implement: heaviestOf(res), fav: fav || undefined }, 0.4));
    return out;
  });
}
// (they ask: maintenance, once they've come to expect it (two weeks running) and a week's gone by, more as things feel slack; or a spanking
// in fun, from the same urge as bratting in fun, warm and fond, now and then naming an implement: theirs, or one open for them, which is
// their yes to it. With you there, free, and not if they'd say no to it. A draw of its own, as asking for cream is.)
function askScene(S, hours, t, present, ev) {
  // (asked, and not answered: it lapses after a while, or, in fun, once it couldn't be, after all (sore, say, or low))
  const lapsed = p => p.kind === 'request' && (p.what === 'scene' || p.what === 'maintenance') && (t - p.t > SCENE_ASK_LAPSE || (p.what === 'scene' && sceneNo(S, t)));
  if (S.pending.some(lapsed)) S.pending = S.pending.filter(p => !lapsed(p));
  if (!present || asleep(S) || busy(S) || isOut(S) || S.ill || S.scene || sulking(S) || S.bond.status !== 'together' || !Sub.allows(S.sub, 'spanking')) return;
  if (!atLooseEnd(S, t) || S.pending.some(p => p.kind === 'request' || p.kind === 'aftercare' || p.kind === 'brat') || (S.flags.afterWake || []).length) return;
  if (t - (S.flags.askedScene || 0) < ASK_SCENE_AGAIN || sceneNo(S, t)) return;
  const L = S.flags.lastMaintenance, maint = L != null && t - L >= MAINT_DAYS * DAY && maintExpected(S, t);
  const U = S.flags.playUrge || 0, fun = U >= ASK_SCENE_AT && fondness(S) > 0.2 && feeling(S) === 'warm';
  if (!maint && !fun) return;
  const what = maint ? 'maintenance' : 'scene', rate = maint ? 0.4 * (0.3 + S.rel.comfort) * (1 + Math.max(0, MAINT_ASK - S.needs.structure)) : 0.25 * (U - ASK_SCENE_AT + 0.2) / 0.2;
  const r = Rng.create(((S.seed >>> 0) ^ Math.imul(Math.floor(t / STEP), 2246822519)) >>> 0);
  if (!r.chance(1 - Math.exp(-rate * hours))) return;
  S.flags.askedScene = t;
  // (in fun, now and then, it's their favourite role they're after: they hint at it, in its terms, and now you know)
  const role = !maint && r.chance(Memory.count(S.memory, 'scene') ? 0.4 : 0.2) ? favRole(S) : null;
  if (role) Memory.learn(S.memory, 'role', role, t);
  const can = maint || role ? [] : S.sub.limits.implements.filter(k => k !== 'hand').concat(gateOpen(S, t)), impl = can.length && r.chance(0.35) ? r.pick(can) : null;
  const p = { id: uid(S, 'p'), kind: 'request', what, t, role: role || undefined, implement: impl || undefined,
    text: line(S, maint ? 'askMaintenance' : role ? 'askRole_' + role : impl ? 'askSceneImpl' : 'askScene', r, { fills: role ? { you: roleAddress(S, role), You: roleAddress(S, role) } : impl ? { impl: IMPL[impl] } : undefined }) };
  S.pending.push(p); ev.push({ t, type: 'request', what, id: p.id, text: p.text, role: role || undefined, implement: impl || undefined });
}
// (maintenance, expected: had two weeks running, the last two five to ten days apart, the latest within three weeks. An older save's, from
// the maintenance it had as play)
function maintTimes(S) {
  return S.memory.log.filter(e => (e.type === 'maintenance' && !(e.d && e.d.word)) || (e.type === 'scene' && e.d && e.d.id === 'maintenance' && !e.d.word && !e.d.called && !e.d.red)).map(e => e.t).sort((a, b) => a - b);
}
function maintExpected(S, t) {
  const T = maintTimes(S); if (T.length < 2) return false;
  const a = T[T.length - 2], b = T[T.length - 1];
  return b - a >= 5 * DAY && b - a <= 10 * DAY && t - b < 21 * DAY;
}
// (asked for, in fun: they asked, or have been angling for it, or asked a while ago and you said not now)
function askedFor(S, t) {
  return S.pending.some(p => p.kind === 'request' && p.what === 'scene' && !p.role) || (S.flags.playUrge || 0) >= 0.35 || t - (S.flags.askedScene || -1e15) < 6 * HOUR
    || S.breaches.some(b => b.playful && b.status === 'known');
}
// ── A playful swat: a smack on the seat in passing, while they stand with their back to you (js/ui/room.js finds it: a tap on their
// seat or legs, facing away; never the head, the body or a thought). It's on no menu. Nothing's said when it can't be one: in the corner
// or at their lines, up late, out, asleep, poorly, in a scene, or if a spanking isn't in their terms, it's an ordinary tap (ok: false).
// How they take it is how they are. Warm: a yelp and a grin, and if they're in the mood to play they may take it as an invitation (a
// request for a spanking in fun, as they'd ask for one themselves). Still tender from a spanking: it stings; warm, they tell you off for
// it, otherwise it smarts in more ways than one. Hurt feelings: startled, no more. Sour, sulking or guarded: it's not welcome. Over and
// over (SWAT_ENOUGH in SWAT_WINDOW), it wears thin. ──
const SWAT_WINDOW = 10 * MIN, SWAT_ENOUGH = 4;
// (implements given a stroke at a time, counted: js/ui/spank.js's counted correction)
const COUNTED_WITH = ['paddle', 'belt'];
// (where it's given: across your knee; the paddle over the arm of the sofa if you'd rather; the belt over the arm, always)
const positionFor = (impl, want) => impl === 'belt' ? 'arm' : impl === 'paddle' && want === 'arm' ? 'arm' : 'otk';
function swat(S, now) {
  advance(S, now, { present: true });
  const a = S.activity.kind;
  if (S.bond.status !== 'together' || asleep(S) || isOut(S) || S.ill || S.scene || S.focus || S.cuddle || ['corner', 'lines', 'upLate'].includes(a) || !Sub.allows(S.sub, 'spanking')) return { ok: false };
  return withRng(S, rng => {
    const F = feeling(S), U = S.flags.playUrge || 0, sour = sourness(S) >= SOUR || sulking(S), occupied = a !== 'idle';
    const recent = (S.flags.swats || []).filter(x => now - x < SWAT_WINDOW).concat([now]), n = recent.length; S.flags.swats = recent;
    const free = !occupied && !S.pending.some(p => p.kind === 'request' || p.kind === 'aftercare' || p.kind === 'brat') && !sceneNo(S, now);
    let how;
    if (n >= SWAT_ENOUGH) how = 'enough';
    else if (sour) how = 'sour';
    else if (F === 'guarded') how = 'guarded';
    else if (tender(S)) how = F === 'warm' ? 'sore' : 'smarts';
    else if (F === 'hurt') how = 'startled';
    else if (n === 1 && free && fondness(S) > 0.25 && rng.chance(c01(2 * (U - 0.25)))) how = 'bid';
    else how = n > 1 ? 'again' : 'giggle';
    const E = {
      giggle: [{ fun: 0.04, attention: 0.03 }, { desire: 0.005 }, 0.05], again: [{ fun: 0.02, attention: 0.02 }, {}, 0.03],
      bid: [{ fun: 0.03, attention: 0.03 }, { desire: 0.005 }, 0], sore: [{ fun: 0.01, attention: 0.02 }, {}, 0],
      smarts: [{}, { resentment: 0.02, desire: -0.005 }, 0], startled: [{ attention: 0.02 }, {}, 0],
      guarded: [{}, { resentment: 0.02, desire: -0.01 }, 0], sour: [{}, { resentment: 0.02 + 0.01 * (n - 1) }, 0],
      enough: [{ fun: -0.02 }, { resentment: 0.02 * (n - SWAT_ENOUGH + 1) }, 0] }[how];
    applyNeeds(S, E[0]); applyRel(S, E[1]); if (E[2]) S.flags.playUrge = r3(c01(U + E[2]));
    const key = how === 'giggle' && occupied ? 'swat_giggle_busy' : how === 'enough' && F === 'warm' && !sour ? 'swat_enough_warm' : 'swat_' + how;
    const out = { ok: true, how, text: line(S, key, rng) };
    if (how === 'bid') {
      S.flags.askedScene = now;
      const p = { id: uid(S, 'p'), kind: 'request', what: 'scene', t: now, text: out.text, swat: true };
      S.pending.push(p); out.request = p.id;
    }
    return out;
  });
}
function focusStep(S, t0, t1, present, rng, ev) {
  const F = S.focus;
  if (F.own) {
    if (!present) endFocus(S, Math.max(F.since, t0), 'left', rng, ev);
    else if (!['idle', 'chore'].includes(S.activity.kind)) endFocus(S, t0, 'ended', rng, ev);
    else if (t1 >= F.until) endFocus(S, F.until, 'done', rng, ev);
    return;
  }
  if (!present) endFocus(S, Math.max(F.since, t0), 'left', rng, ev);
  else if (!S.pastime || S.pastime.what !== F.what || (S.activity.kind !== 'idle' && !inBedIll(S) && !(F.bed && readingInBed(S)))) endFocus(S, t0, 'ended', rng, ev);
  else if (t1 >= F.until) endFocus(S, F.until, 'done', rng, ev);
}
// (you went, or stopped it: at, when you went, if it was a while ago: the last moment the app was with them)
function focusLeave(S, now, at, stopped) {
  if (!S.focus) return null;
  const F = S.focus, when = Math.max(F.since, Math.min(at == null ? now : at, now));
  // (time up to when you went counts as with them; after it, not)
  advance(S, Math.max(S.clock.t, Math.min(now, when)), { present: true });
  return withRng(S, rng => endFocus(S, when, stopped ? 'stopped' : 'left', rng, null));
}
// (five more minutes, as they asked: with them still at it; it adds nothing)
function focusMore(S, now) {
  advance(S, now, { present: true });
  const P = S.pastime; if (!P || S.focus || (S.activity.kind !== 'idle' && !inBedIll(S) && !readingInBed(S))) return { ok: false, reason: 'nothing' };
  return withRng(S, rng => {
    const r = focusStart(S, MORE_MINS, now, { extra: true });
    if (r.ok) r.text = line(S, 'focus_moreYes', rng);
    return r;
  });
}

// ── Poorly, and you go to them: how they are, and what they'd like ──
// Tapping them, poorly, they say how they are, from sorry for themselves (left to it: little care, long since, attention low) through
// grotty to pampered (looked after well and lately). Then what you can do: the telly (watch it, or bring it round to the bed first, asked if
// they'd like it), a book (read, or one brought), a cuddle in bed, or ask if there's anything they want. They say what they'd most like: the
// cream, sore; soup, hungry enough for it; a book, or the telly; a cuddle; or just you, there. Once in a while (ILL_WANT_GAP).
// The cream, asked for: now (on their front on the bed: js/ui/check.js, position 'bed'), or soon (S.flags.creamOwed, CREAM_SOON to keep
// it: kept, a little trust; let go by, a little let-down; no longer sore, it's dropped).
//   World.illTalk(S, now) → { ok, mood, text, want } · World.illWant(S, now) → { ok, what, text } · World.creamSoon(S, now)
const ILL_WANT_GAP = 90 * MIN, CREAM_SOON = 2 * HOUR, SOUP_FILL = (Sub.dish('soup') || { fill: 0.35 }).fill;
function illMood(S, now) {
  const I = S.ill, since = (now - (I.last || I.since)) / HOUR;
  if (I.up) return 'up';
  if (onTheMend(S, now)) return 'restless';
  const score = 0.35 * Math.min(1, I.cared / 3) + 0.35 * S.needs.attention + 0.3 * c01(1 - since / 4) + (S.illCuddle ? 0.2 : 0);
  return score >= 0.62 ? 'pampered' : score >= 0.35 ? 'grotty' : 'sorry';
}
const canIllTalk = S => S.bond.status === 'together' && !!S.ill && S.activity.kind === 'poorly' && !S.scene;
function illTalk(S, now) {
  advance(S, now, { present: true });
  if (!canIllTalk(S)) return { ok: false, reason: S.ill ? S.activity.kind : 'notIll' };
  return withRng(S, rng => { const mood = illMood(S, now); return { ok: true, mood, text: line(S, 'illOpen_' + mood, rng), want: now - (S.ill.wantAt || -Infinity) >= ILL_WANT_GAP,
    mending: onTheMend(S, now), up: !!S.ill.up, drinking: !!S.room.mug && now - S.room.mug.t < DRINK_MINS * MIN }; });
}
function illWant(S, now) {
  advance(S, now, { present: true });
  if (!canIllTalk(S)) return { ok: false, reason: S.ill ? S.activity.kind : 'notIll' };
  const I = S.ill; if (now - (I.wantAt || -Infinity) < ILL_WANT_GAP) return { ok: false, reason: 'asked' };
  I.wantAt = now;
  return withRng(S, rng => {
    const P = S.pastime, grounded = S.flags.groundedUntil > now;
    const what = sore(S, now) && !S.flags.creamOwed ? 'cream' : 1 - S.needs.fed >= SOUP_FILL ? 'soup' : now - (I.drinkAt || -Infinity) >= DRINK_GAP ? 'drink'
      : !S.room.book && !(P && P.what === 'tv') ? 'book' : !illHas(S, 'tv') && !grounded && !(P && P.what === 'reading') ? 'tv'
      : !S.illCuddle && S.needs.attention < 0.7 ? 'cuddle' : 'you';
    applyNeeds(S, { attention: what === 'you' ? 0.06 : 0.02 });
    return { ok: true, what, text: line(S, 'illWant_' + what, rng) };
  });
}
function creamSoon(S, now) {
  if (!S.ill || !marked(S)) return { ok: false, reason: 'noMarks' };
  S.flags.creamOwed = { t: now, until: now + CREAM_SOON };
  return { ok: true, until: S.flags.creamOwed.until };
}
// (each step: the cream you said you'd bring soon, still owed; no longer sore, or better, it's dropped)
function creamOwed(S, t, ev) {
  const C = S.flags.creamOwed; if (!C) return;
  if (!S.ill || !sore(S, t)) { S.flags.creamOwed = null; return; }
  if (t < C.until) return;
  S.flags.creamOwed = null; if (asleep(S)) return;     // (slept through it: no harm done)
  applyRel(S, { comfort: -0.01 }); applyNeeds(S, { attention: -0.03 });
  ev.push({ t, type: 'creamLapsed', text: line(S, 'creamLapsed', null) });
}

// ── Poorly: a hot drink; their forehead; on the mend, and up to the sofa; dozing off; remembered ──
// A hot drink (lemon and honey), when they'd like one (not again for DRINK_GAP): it's looking after them, and the mug's left by the bed,
// drunk in DRINK_MINS, for clearing away (World.clearUp 'mug'). Their forehead felt: how hot, and roughly how long's left (FEEL, hours).
// The last MEND_HOURS, they're on the mend: restless, bored of the bed, and they ask to get up to the sofa (a request, 'illUp'), or you
// can offer it; too soon, they're not up to it. Up, they're on the sofa with a blanket, still poorly (the telly back on its unit, and
// theirs from there), till they go back to bed for a nap or the night. By day they drop off now and then (an hour or so; more readily at
// the telly, and in your arms most of all); dozing at the telly, it's left on, for someone to switch off (World.clearUp 'telly'). Better,
// they remember it: some days on, a word about how you looked after them, and what they liked best; left alone, that it was lonely.
//   World.illDrink(S, now) · World.illFeel(S, now) → { band, left } · World.illUp(S, now, { no }) · World.onTheMend(S, t)
const MEND_HOURS = 8, DRINK_GAP = 3 * HOUR, DRINK_MINS = 20, FEEL_GAP = 30 * MIN;
const FEEL = [[20, 'hot'], [10, 'warm'], [4, 'cooler'], [-Infinity, 'nearly']];
const ILL_NAP = 0.22, ILL_NAP_GAP = 90 * MIN, ILL_NAP_MINS = [30, 90], REMEMBER_DAYS = [2, 5];
const onTheMend = (S, t) => !!S.ill && S.ill.until - t <= MEND_HOURS * HOUR;
function illDrink(S, now) {
  advance(S, now, { present: true });
  if (!canIllTalk(S)) return { ok: false, reason: S.ill ? S.activity.kind : 'notIll' };
  const I = S.ill; if (now - (I.drinkAt || -Infinity) < DRINK_MINS * MIN) return { ok: false, reason: 'drinking' };
  I.drinkAt = now; S.room.mug = { t: now };
  const nursed = nurse(S, now, 'drink');
  applyNeeds(S, { attention: 0.04, fed: 0.03 }); applyRel(S, { comfort: 0.005 });
  Memory.add(S.memory, now, 'care', { action: 'drink' }, 0.2);
  return withRng(S, rng => ({ ok: true, nursed, text: line(S, 'illDrink', rng) }));
}
function illFeel(S, now) {
  advance(S, now, { present: true });
  if (!canIllTalk(S)) return { ok: false, reason: S.ill ? S.activity.kind : 'notIll' };
  const I = S.ill, left = (I.until - now) / HOUR, band = FEEL.find(([h]) => left > h)[1];
  if (now - (I.feltAt || -Infinity) >= FEEL_GAP) applyNeeds(S, { attention: 0.02 });
  I.feltAt = now;
  return withRng(S, rng => ({ ok: true, band, left, text: line(S, 'illFelt_' + band, rng) }));
}
function illUp(S, now, o) {
  advance(S, now, { present: true }); o = o || {};
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (!S.ill) return { ok: false, reason: 'notIll' };
  if (S.activity.kind !== 'poorly') return { ok: false, reason: S.activity.kind };
  if (S.ill.up) return { ok: false, reason: 'already' };
  const p = S.pending.find(x => x.kind === 'request' && x.what === 'illUp'); if (p) S.pending = S.pending.filter(x => x !== p);
  return withRng(S, rng => {
    const I = S.ill;
    if (o.no) { I.no = I.no || {}; I.no.up = now; applyNeeds(S, { fun: -0.02 }); return { ok: true, no: true, text: line(S, 'illUp_no', rng) }; }
    if (!onTheMend(S, now)) return { ok: false, reason: 'notYet', text: line(S, 'illUp_notYet', rng) };
    // (at the telly or a book, they carry on with it on the sofa, and you with them if you were)
    I.up = now; if (S.pastime && S.pastime.ill) S.pastime.at = 'sofa'; else stopPastime(S, now, null);
    const tvBack = bedTv(S); if (tvBack) S.room.tv = null;
    const nursed = nurse(S, now, 'sofa');
    applyNeeds(S, { fun: 0.05, attention: 0.03 }); applyRel(S, { comfort: 0.005 });
    Memory.add(S.memory, now, 'illUp', { asked: !!p }, 0.2);
    return { ok: true, asked: !!p, tvBack, nursed, text: line(S, p ? 'illUp_yes' : 'illUp_offered', rng) };
  });
}
// (poorly, by day, after nine and not near bedtime, a while after they last woke: drop off for an hour or so)
function illNapNow(S, t, hours) {
  const I = S.ill; if (!I || S.activity.kind !== 'poorly' || S.focus || S.scene || S.bond.status !== 'together') return false;
  const m = localMin(t, S.clock.tz), bed = intendedBed(S, t), bedM = bed < 6 * 60 ? bed + 1440 : bed;
  if (m < 9 * 60 || m > bedM - 120 || t - Math.max(S.activity.since, I.wokeAt || 0) < ILL_NAP_GAP) return false;
  const P = S.pastime, k = (P && P.what === 'tv' ? 1.8 : 1) * (S.illCuddle ? 2 : 1) * (1.4 - S.needs.rest);
  return healthRng(S, r => r.chance(1 - Math.exp(-ILL_NAP * k * hours)));
}
function illNap(S, t, ev) {
  const P = S.pastime, tv = !!(P && P.what === 'tv'), cuddled = !!S.illCuddle, up = !!S.ill.up;
  const mins = healthRng(S, r => r.int(ILL_NAP_MINS[0], ILL_NAP_MINS[1]));
  stopPastime(S, t, null); if (tv) S.room.tvOn = true;
  S.ill.up = null;
  S.activity = { kind: 'asleep', since: t, wakeAt: t + mins * MIN, nap: true, ill: true };
  ev.push({ t, type: 'illNap', tv, cuddled, up });
}
// (better, some days on: what they remember of it)
const NURSED_THING = { soup: 'all that soup', cuddle: 'the cuddles in bed', drink: 'the hot drinks', cream: 'the cream', tidied: 'clearing up round me',
  tv: 'bringing the telly round', book: 'the books', sofa: 'letting me up onto the sofa', company: 'sitting with me', tucked: 'tucking me in', talk: 'the chats' };
function toRemember(S, I, t) {
  const did = I.did || {}, top = Object.keys(did).sort((a, b) => did[b] - did[a])[0];
  const days = healthRng(S, r => r.range(REMEMBER_DAYS[0], REMEMBER_DAYS[1]));
  S.flags.remember = { due: t + days * DAY, until: t + (REMEMBER_DAYS[1] + 5) * DAY, kind: I.cared >= 2 ? 'nursed' : !I.cared ? 'leftIll' : null, thing: NURSED_THING[top] || null };
  if (!S.flags.remember.kind) S.flags.remember = null;
}
function remembered(S, t, present, ev) {
  const R = S.flags.remember;
  if (t > R.until || S.ill) { if (t > R.until) S.flags.remember = null; return; }
  if (t < R.due || !present || S.activity.kind !== 'idle' || S.scene || S.cuddle || S.focus || sulking(S) || S.bond.status !== 'together') return;
  S.flags.remember = null;
  const thing = R.thing || 'everything', fills = { thing, Thing: thing[0].toUpperCase() + thing.slice(1) };
  if (R.kind === 'nursed') applyRel(S, { comfort: 0.01 });
  Memory.add(S.memory, t, 'rememberedIll', { kind: R.kind }, 0.3);
  ev.push({ t, type: 'remembered', kind: R.kind, text: line(S, R.kind === 'nursed' && R.thing ? 'remember_nursed' : R.kind === 'nursed' ? 'remember_nursedAll' : 'remember_leftIll', null, { fills }) });
}

// ── Tidied for them, quietly ──
// Poorly, the used tissues pile up by the bed (TISSUE_RATE an hour, awake in bed), and whatever mess and washing-up there was lingers.
// Tapped, you clear it yourself, and leave the tissue box: nothing's said. They notice, a few minutes on (or once they're awake): a word of
// thanks, a little warmth, and it counts as looking after them. The tissues, left after they're better, the same; their own tidying takes
// them too.
//   World.clearUp(S, what, now) (what: 'tissues' | 'mess' | 'dishes') → { ok, what, n } · S.flags.tidiedFor: { t, at, what: [] }
const TISSUE_RATE = 1.2, TISSUE_MAX = 8, NOTICE_MINS = [3, 20];
function clearUp(S, what, now) {
  advance(S, now, { present: true });
  const R = S.room;
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (!['tissues', 'mess', 'dishes', 'mug', 'telly'].includes(what)) throw new Error('Nothing to tidy: ' + what);
  if ((what === 'mess' || what === 'dishes') && !S.ill) return { ok: false, reason: 'notIll' };
  if (what === 'mug' && R.mug && now - R.mug.t < DRINK_MINS * MIN) return { ok: false, reason: 'drinking' };
  const n = what === 'tissues' ? Math.floor(R.tissues || 0) : what === 'dishes' ? R.dishes || 0 : what === 'mug' ? (R.mug ? 1 : 0) : what === 'telly' ? (R.tvOn ? 1 : 0) : R.mess >= 0.2 ? 1 : 0;
  if (!n) return { ok: false, reason: 'tidy' };
  if (what === 'tissues') R.tissues = 0; else if (what === 'dishes') R.dishes = 0; else if (what === 'mug') R.mug = null; else if (what === 'telly') R.tvOn = false; else R.mess = 0.05;
  return withRng(S, rng => {
    const F = S.flags.tidiedFor;
    S.flags.tidiedFor = { t: now, at: F ? F.at : now + rng.int(NOTICE_MINS[0], NOTICE_MINS[1]) * MIN, what: (F ? F.what.filter(w => w !== what) : []).concat([what]) };
    return { ok: true, what, n };
  });
}
// (noticed: awake, in, and not in the middle of anything with you; asleep, when they wake)
function noticeTidy(S, t, rng, ev) {
  const F = S.flags.tidiedFor;
  if (t < F.at || S.bond.status !== 'together' || asleep(S) || isOut(S) || S.scene || S.cuddle) return;
  S.flags.tidiedFor = null;
  applyRel(S, { comfort: 0.015 }); applyNeeds(S, { attention: 0.03 }); const nursed = S.ill ? nurse(S, t, 'tidied') : false;
  Memory.add(S.memory, t, 'tidiedForThem', { what: F.what.slice() }, 0.3);
  const key = ['tissues', 'telly', 'mug'].find(k => F.what.includes(k)) || (F.what.length > 1 ? 'mess' : F.what[0]);
  ev.push({ t, type: 'noticedTidy', what: F.what.slice(), nursed, text: line(S, 'noticed_' + key, rng) });
}

// ── Poorly: a cuddle in bed, for as long as you're there ──
// No scene and nothing to do: you're cuddled up with them in bed while the app's open (the screen kept on), and it's looking after them as
// soup is (nurse; an hour of it, and again). Attention and a little fun come while it lasts. "I need to get on" ends it kindly, and that's
// the cuddle's care, given; the app closed, or away for more than a moment, ends it there, without. Asleep, or better, and it's over.
//   S.illCuddle: { since } · World.illCuddleStart(S, now) · World.illCuddleEnd(S, now, 'getOn'|'left', at)
const ILL_CUDDLE = { attention: 0.3, fun: 0.08 };      // (an hour's worth, while it lasts)
function illCuddleStart(S, now) {
  advance(S, now, { present: true });
  if (!S.ill) return { ok: false, reason: 'notIll' };
  if (S.activity.kind !== 'poorly') return { ok: false, reason: S.activity.kind };
  if (S.illCuddle) return { ok: false, reason: 'already' };
  if (S.focus) return { ok: false, reason: 'busy' };
  return withRng(S, rng => {
    // (sulking: closeness reaches them, and ends it)
    if (sulking(S)) { const s = S.pending.find(p => p.kind === 'brat' && p.act === 'sulk'); if (s) resolveBrat(S, s, 'attention', now); S.flags.sulkUntil = 0; }
    S.illCuddle = { since: now };
    return { ok: true, nursed: nurse(S, now, 'cuddle'), text: line(S, 'care_cuddleIll', rng) };
  });
}
function illCuddleStep(S, t0, t1, present, rng, ev) {
  const C = S.illCuddle;
  if (!present) return endIllCuddle(S, Math.max(C.since, t0), 'left', rng, ev);
  if (!S.ill || S.activity.kind !== 'poorly') return endIllCuddle(S, t0, S.ill ? 'ended' : 'better', rng, ev);
  const h = (t1 - t0) / HOUR; applyNeeds(S, { attention: ILL_CUDDLE.attention * h, fun: ILL_CUDDLE.fun * h });
  nurse(S, t1);      // (an hour on, it's looking after them again)
}
function endIllCuddle(S, t, how, rng, ev) {
  const C = S.illCuddle; if (!C) return null; S.illCuddle = null;
  const mins = Math.max(0, Math.round((t - C.since) / MIN)), e = { t, type: 'illCuddle', how, mins };
  if (how === 'getOn') {
    const since = S.last.cuddle != null ? (t - S.last.cuddle) / HOUR : Infinity;
    applyNeeds(S, Needs.CARE.cuddle.gives, Needs.effect('cuddle', since)); S.last.cuddle = t; applyRel(S, { comfort: 0.01 });
    e.text = line(S, 'cuddleIll_getOn', rng);
  } else if (how === 'ended') e.text = line(S, 'cuddleIll_dozed', rng);
  Memory.add(S.memory, t, 'cuddle', { ill: true, mins }, 0.3);
  if (ev) ev.push(e);
  return e;
}
function illCuddleEnd(S, now, how, at) {
  const C = S.illCuddle; if (!C) return null;
  const when = Math.max(C.since, Math.min(at == null ? now : at, now));
  advance(S, Math.max(S.clock.t, Math.min(now, when)), { present: true });
  if (!S.illCuddle) return null;
  return withRng(S, rng => endIllCuddle(S, when, how === 'getOn' ? 'getOn' : 'left', rng, null));
}

// ── Come and sit with me: a cuddle, side by side on the sofa, for as long as you're there or till you end it ──
// Asked, they come, unless they're sour or their feelings for you have worn thin: then they may not want to. Sulking, it reaches them, as a
// cuddle does. While they're with you nothing of their own takes them off: no pastime, no chore, no nap, no bratting. It gives attention,
// most at first; a little fun and rest; and some trust, up to so much a time. Stroking their hair and holding them close go on till you
// stop (C.on), and settle them as they do. Kisses, if their terms allow (Sub.KISSES): the forehead, the cheek and the lips, a peck on the
// lips any time, unless they're hurt with you (feelings not warm, or a grudge): then it lands on a cheek turned to it. The cuddle has a mood
// of its own (C.mood, MOOD): how settled they are, and how much they want more of you. Kisses raise both; once both are far enough along,
// with the trust for it (warm, trusting, fond, no resentment), they want more (C.open.lips); without it, wanting more stops short. All the
// way settled, or wanting more all the way, and kissing properly is open too (C.open.deep): like stroking and holding it goes on till you
// stop, or till they come up for air. Kisses too close together, or the same one over and over, count for less, and a flurry of them is a joke; and
// the mood fades with nothing keeping it up.
// They're not only on the receiving end. Warm with you, a kiss may be given back (on the cheek, the lips, lingering) or answered with a
// nuzzle into your neck; and now and then, unasked, they nuzzle in, settled enough, or, wanting more, steal a kiss (C.stolen: theirs, not
// yours, so not owed). Lean in and stop just short (tease): wanting more, they pout ("Tease."), and want more still; wanting it enough,
// they close the gap themselves; not wanting anything much, they laugh at you; hurt with you, they look away. Talk, there cuddled up:
// praise (as Care's, a little more for being close), or "How was your day?", their day told, and anything they need to tell you likelier
// to come out than it would be across the room (cuddleTalk).
// Watching the telly together (the focus timer), you can have them cuddled up for it (o.tv): their pastime carries on, the timer with it,
// and up again, they're back to watching; they're slower to get restless with something on.
// Tired, or late, they may doze off on you: then you can let them sleep, wake them gently, or carry them to bed (a nap by day; for the
// night, tucked in). From their side: hungry, restless after a good while, or their bedtime come, they ask to get up. Let them, or ask for a
// little longer (once more, and they'll stay; hungry, not twice). Their bedtime's deadline, passed cuddled up, isn't theirs to answer for.
// Leaving the app ends it, at the time you went; and work, when it's time to go. Each minute's doing is worked out on its own generator.
//   S.cuddle: { since, mins, dozing, wants: { why, t } | null, longer, quietUntil, kisses: { forehead, cheek, lips, deep }, recent: [t], comfort, hairAt,
//     on: { hair, hold, deep } (since when, or 0), mood: { comfort, desire }, open: { lips, deep }, lastKiss, lastWhere, breathAt,
//     tv?, stolen, gestureAt, teaseAt }
const KISS = { forehead: { comfort: 0.004, attention: 0.02 }, cheek: { attention: 0.025, desire: 0.003 }, lips: { attention: 0.03, desire: 0.006, comfort: 0.003 } };
const CUDDLE = { comfortMax: 0.03, desireMax: 0.02, quiet: 10 * MIN, restless: 30, dozeAfter: 5, wakeRest: 0.95, dozeMax: 90 };
// (the cuddle's mood: what a kiss gives it; a minute of stroking, holding, or kissing properly; what it fades by in a minute with nothing
// keeping it up for half a minute; how far along both must be for a kiss on the lips, and where wanting more stops without the trust for
// it; kisses closer than three seconds, a flurry (three in six), seconds of kissing properly before they come up for air; and how much of
// it their feelings let through)
const MOOD = { kiss: { forehead: { comfort: 0.1, desire: 0.04 }, cheek: { comfort: 0.05, desire: 0.08 }, lips: { comfort: 0.04, desire: 0.12 } },
  hair: { comfort: 0.25 }, hold: { comfort: 0.2, desire: 0.04 }, deep: { comfort: 0.05, desire: 0.3 },
  fade: { comfort: 0.04, desire: 0.1 }, still: 30 * 1000, lips: 0.4, shy: 0.35, quick: 3000, flurry: 6000, breath: [90, 180],
  feel: { warm: 1, hurt: 0.6, guarded: 0.35 },
  // (kissed back or nuzzled; a kiss stolen, a nuzzle unasked, and how long between their doing so; teased: how much more they want, and
  // how much less settled; how much wanting more they need to pout, to close the gap; a second tease within a minute counts for less)
  back: { kiss: { desire: 0.04 }, nuzzle: { comfort: 0.05 } }, steal: { desire: 0.06, comfort: 0.02 }, nuzzle: { comfort: 0.04 }, gap: [45, 110], stealAt: 0.7, nuzzleAt: 0.5,
  tease: { desire: 0.1, comfort: -0.03 }, teasePout: 0.25, teaseSteal: 0.6, teaseAgain: MIN };
const cuddleRng = (S, C, n) => Rng.create(((S.seed >>> 0) ^ Math.imul(((Math.floor(C.since / 1000) >>> 0) + Math.imul(n, 104729)) >>> 0, 2246822519)) >>> 0);
// (with the trust for a kiss on the lips)
const lipsReady = S => S.rel.comfort >= 0.55 && feeling(S) === 'warm' && fondness(S) >= 0.35 && S.rel.resentment < 0.2;
const lipsOk = S => Sub.allows(S.sub, 'kiss', 'lips') && lipsReady(S);
// (intimacy in their terms: kissing properly, and wanting more. Without it, wanting more goes no further than a kiss on the lips needs, and
// nothing of it comes up: no kissing properly, no kiss stolen, no stopping just short)
const intimate = S => Sub.allows(S.sub, 'intimacy');
// (an older cuddle, from before the mood: the rest of it, at nothing)
function cuddleOf(C) {
  if (!C.on) C.on = { hair: 0, hold: 0, deep: 0 };
  if (!C.mood) C.mood = { comfort: 0, desire: 0 };
  if (!C.open) C.open = { lips: false, deep: false };
  if (C.kisses.deep == null) C.kisses.deep = 0;
  if (C.stolen == null) C.stolen = 0;
  if (C.gestureAt == null) C.gestureAt = C.since + 60 * 1000;
  return C;
}
// (the mood raised, as far as their feelings let it, and wanting more no further than they're ready for)
function moodBy(S, C, d, k) {
  const f = MOOD.feel[feeling(S)] || 1, M = C.mood;
  M.comfort = r3(c01(M.comfort + (d.comfort || 0) * f * k));
  M.desire = r3(c01(M.desire + (d.desire || 0) * f * k * (intimate(S) && (d.desire || 0) > 0 ? 0.6 + 0.8 * driveOf(S).v : 1)));
  if (!lipsOk(S)) M.desire = Math.min(M.desire, MOOD.shy);
  else if (!intimate(S)) M.desire = Math.min(M.desire, MOOD.lips);
}
// (what that's opened: a kiss on the lips, once both are far enough along; then, all the way settled or wanting more, kissing properly)
function moodOpens(S, C) {
  if (!C.open.lips && lipsOk(S) && C.mood.comfort >= MOOD.lips && C.mood.desire >= MOOD.lips) { C.open.lips = true; return 'lips'; }
  if (C.open.lips && !C.open.deep && lipsOk(S) && intimate(S) && (C.mood.comfort >= 1 || C.mood.desire >= 1)) { C.open.deep = true; return 'deep'; }
  return null;
}
// (late: within the hour before they'd turn in, or after)
function lateFor(S, t) { const m = localMin(t, S.clock.tz), bed = intendedBed(S, t); return eveMin(m) >= eveMin(bed) - 60; }
// (whether to offer it: up, free, and not waiting on aftercare)
const canCuddle = S => S.bond.status === 'together' && S.activity.kind === 'idle' && !S.ill && !S.cuddle && !S.scene && (!S.focus || tvTogether(S)) && !S.snap && !S.puzzle && !S.race
  && !S.pending.some(p => p.kind === 'aftercare') && !(S.pastime && S.pastime.at === 'inBed');
// (watching the telly together, on the sofa: a cuddle can be had in front of it)
const tvTogether = S => !!(S.focus && S.focus.what === 'tv' && !S.focus.ill && S.pastime && S.pastime.what === 'tv');
function cuddleStart(S, now, o) {
  advance(S, now, { present: true });
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (S.cuddle) return { ok: false, reason: 'already' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (S.ill) return { ok: false, reason: 'poorly' };
  if (S.activity.kind !== 'idle') return { ok: false, reason: S.activity.kind };
  const tv = !!(o && o.tv) && tvTogether(S);
  if (S.scene || (S.focus && !tv) || S.snap || S.puzzle || S.race) return { ok: false, reason: 'busy' };
  if (S.pending.some(p => p.kind === 'aftercare')) return { ok: false, reason: 'aftercare' };
  // (they'd asked for one: it's that, however you came to it. Owed from a race: so many minutes cuddled up, and kisses, and they won't say no)
  const ask = S.pending.find(p => p.kind === 'request' && p.what === 'cuddle'), whined = ask ? !!ask.whine : !!(o && o.whine);
  const R = o && o.owed ? raceOwed(S) : null, owed = R && (R.cuddle > 0 || R.kisses > 0) ? { mins: R.cuddle || 0, kisses: R.kisses || 0, paid: 0 } : null, asked = !!(o && o.asked) || !!ask || !!owed;
  if (ask) cuddleAsked(S, ask);
  return withRng(S, rng => {
    const sulk = sulking(S), f = feeling(S);
    // (sour, or wary of you: they may not want to; not when they asked)
    const no = sulk || asked ? 0 : c01(1.5 * (sourness(S) - 0.25) + (f === 'guarded' ? 0.4 : f === 'hurt' ? 0.15 : 0));
    if (rng.chance(no)) { Memory.add(S.memory, now, 'cuddleNo', {}, 0.2); return { ok: false, reason: 'no', text: line(S, tv ? 'cuddle_noTv' : 'cuddle_no', rng) }; }
    // (the telly: they carry on watching it, cuddled up)
    if (!tv) stopPastime(S, now);
    // (what a cuddle gives, as one does; a sulk reached; and just after aftercare, sitting with you)
    const since = S.last.cuddle != null ? (now - S.last.cuddle) / HOUR : Infinity;
    applyNeeds(S, Needs.CARE.cuddle.gives, Needs.effect('cuddle', since)); S.last.cuddle = now;
    let key = owed ? 'cuddle_startOwed' : asked ? (whined ? 'cuddle_startWhined' : 'cuddle_startAsked') : 'cuddle_start' + (tv ? 'Tv' : '') + (f === 'warm' ? '' : 'Cool');
    if (owed) { R.cuddle = 0; R.kisses = 0; if (!raceOwes(R)) S.raceOwed = null; }
    if (sulk) { const s = S.pending.find(p => p.kind === 'brat' && p.act === 'sulk'); if (s) resolveBrat(S, s, 'attention', now); S.flags.sulkUntil = 0; key = 'cuddle_startSulk'; }
    const tg = S.flags.together;
    if (tg && now <= tg.until && tg.left.includes('cuddle')) { applyNeeds(S, Discipline.TOGETHER.cuddle); tg.left = tg.left.filter(x => x !== 'cuddle'); key = 'care_togetherCuddle'; Memory.add(S.memory, now, 'together', { action: 'cuddle' }, 0.3); }
    S.cuddle = { since: now, mins: 0, dozing: null, wants: null, longer: 0, quietUntil: 0, kisses: { forehead: 0, cheek: 0, lips: 0, deep: 0 }, recent: [], comfort: 0, hairAt: null,
      on: { hair: 0, hold: 0, deep: 0 }, mood: { comfort: 0, desire: 0 }, open: { lips: false, deep: false }, lastKiss: 0, lastWhere: null, breathAt: 0, from: owed ? 'race' : (o && o.from) || (asked ? 'asked' : tv ? 'tv' : 'care'),
      stolen: 0, gestureAt: now + rng.int(MOOD.gap[0], MOOD.gap[1]) * 1000, teaseAt: 0 };
    if (owed) S.cuddle.owed = owed;
    if (tv) S.cuddle.tv = true;
    if (intimate(S) && lipsOk(S)) S.cuddle.mood.desire = r3(0.35 * driveOf(S).v);
    return { ok: true, text: line(S, key, rng), sulk, together: key === 'care_togetherCuddle', owed, tv };
  });
}
// (owed from a race, and now paid: the minutes sat, the kisses given)
const kissed = C => C.kisses.forehead + C.kisses.cheek + C.kisses.lips + (C.kisses.deep || 0);
function cuddlePaid(S, C, t, rng) {
  const P = C.owed; if (!P || P.paid || C.mins < P.mins - 1e-6 || kissed(C) < P.kisses) return null;
  P.paid = t; applyNeeds(S, { attention: 0.03 }); applyRel(S, { comfort: 0.004 });
  Memory.add(S.memory, t, 'raceCuddle', { mins: P.mins, kisses: P.kisses }, 0.3);
  return line(S, 'race_cuddlePaid', rng);
}
// (a minute or so cuddled up: what it gives; dozing off, or waking; wanting to get up)
function cuddleStep(S, t0, t1, present, rng, ev) {
  const C = cuddleOf(S.cuddle);
  if (!present) return endCuddle(S, Math.max(C.since, t0), 'left', rng, ev);
  if (S.activity.kind !== 'idle' || S.bond.status !== 'together') return endCuddle(S, t0, 'ended', rng, ev);
  const dt = Math.max(0, (t1 - Math.max(t0, C.since)) / MIN); if (!dt) return;
  C.mins += dt;
  const k = 1 / (1 + C.mins / 30), O = C.on;
  applyNeeds(S, { attention: 0.03 * dt * k, fun: 0.004 * dt * k, rest: (C.dozing ? 0.0028 : 0.0015) * dt });
  // (going on while you keep on: their hair stroked, held close, kissing properly)
  if (O.hair) { applyNeeds(S, { rest: 0.006 * dt }); C.hairAt = t1; moodBy(S, C, MOOD.hair, dt); }
  if (O.hold) { applyNeeds(S, { attention: 0.01 * dt }); moodBy(S, C, MOOD.hold, dt); }
  if (O.deep) {
    applyNeeds(S, { attention: 0.02 * dt, fun: 0.015 * dt }); moodBy(S, C, MOOD.deep, dt); if (intimate(S)) driveBy(S, DRIVE.deep * dt, t1);
    C.dacc = Math.min((C.dacc || 0) + 0.004 * dt, Math.max(0, CUDDLE.desireMax - (C.desire || 0)));
    if (C.dacc >= 0.001) { const d = Math.floor(C.dacc * 1000) / 1000; applyRel(S, { desire: d }); C.desire = (C.desire || 0) + d; C.dacc -= d; }
  }
  // (and fading, with nothing keeping it up)
  const still = !C.lastKiss || t1 - C.lastKiss > MOOD.still;
  if (still && !O.hair && !O.hold) C.mood.comfort = r3(c01(C.mood.comfort - MOOD.fade.comfort * dt));
  if (still && !O.deep && !O.hold) C.mood.desire = r3(c01(C.mood.desire - MOOD.fade.desire * dt * (intimate(S) ? 1.4 - 0.8 * driveOf(S).v : 1)));
  // (trust, a little at a time: gathered till it's a thousandth, which is as fine as it's kept)
  C.acc = Math.min((C.acc || 0) + 0.0015 * dt * k, Math.max(0, CUDDLE.comfortMax - C.comfort));
  if (C.acc >= 0.001) { const d = Math.floor(C.acc * 1000) / 1000; applyRel(S, { comfort: d }); C.comfort += d; C.acc -= d; }
  const r = cuddleRng(S, C, Math.floor(t1 / STEP) + Math.round(C.mins));
  const opened = moodOpens(S, C); if (opened) { ev.push({ t: t1, type: 'cuddleOpen', what: opened, text: line(S, 'cuddle_open_' + opened, r) }); return; }
  // (wanting more, full a while, and drive enough: they ask. Once a cuddle, and only if it could be)
  if (intimate(S) && !C.bid && !C.dozing && !C.wants && !C.owed && C.mood.desire >= 0.99 && driveOf(S).v >= DRIVE.bidAt) {
    const v = Math.min(0.8, driveOf(S).v), wait = DRIVE.bidWait[0] + (DRIVE.bidWait[1] - DRIVE.bidWait[0]) * (0.8 - v) / (0.8 - DRIVE.bidAt);
    if (!C.fullAt) C.fullAt = t1;
    else if ((t1 - C.fullAt) / 1000 >= wait && !intimacyReady(S, t1)) {
      C.bid = t1; C.wants = { why: 'more', t: t1 }; O.deep = 0; ev.push({ t: t1, type: 'cuddleWants', why: 'more', text: line(S, 'intim_bid', r) }); return;
    }
  } else if (C.mood.desire < 0.99) C.fullAt = 0;
  // (kissing properly a good while: they come up for air)
  if (O.deep && t1 >= C.breathAt) { O.deep = 0; C.lastKiss = t1; ev.push({ t: t1, type: 'cuddleBreath', text: line(S, 'cuddle_breath', r) }); return; }
  if (C.owed && !C.owed.paid && !C.dozing) { const said = cuddlePaid(S, C, t1, r); if (said) { ev.push({ t: t1, type: 'cuddlePaid', text: said }); return; } }
  if (C.dozing) {
    if (S.needs.rest >= CUDDLE.wakeRest || t1 - C.dozing > CUDDLE.dozeMax * MIN) { C.dozing = null; ev.push({ t: t1, type: 'cuddleWoke', text: line(S, 'cuddle_woke', r) }); }
    return;
  }
  if (C.wants) return;
  // (the telly over (the time you gave it, or turned off): it's an ordinary cuddle now)
  if (C.tv && !tvTogether(S)) C.tv = false;
  // (unasked: wanting more, a kiss stolen; settled, a nuzzle into your neck; warm with you, and not mid-kiss)
  if (t1 >= C.gestureAt && !O.deep) {
    C.gestureAt = t1 + r.int(MOOD.gap[0], MOOD.gap[1]) * 1000;
    const M = C.mood, steal = M.desire >= MOOD.stealAt && lipsOk(S) && intimate(S), nuzzle = M.comfort >= MOOD.nuzzleAt;
    if (feeling(S) === 'warm' && S.rel.resentment < 0.2 && (steal || nuzzle) && r.chance(c01(0.25 + 0.6 * Math.max(M.comfort, M.desire)))) {
      if (steal && (!nuzzle || r.chance(0.6))) {
        C.stolen++; C.lastKiss = t1; moodBy(S, C, MOOD.steal, 1); applyNeeds(S, { attention: 0.02 }); applyRel(S, { desire: 0.002 });
        const first = !S.flags.firstKiss; if (first) { S.flags.firstKiss = t1; Memory.add(S.memory, t1, 'firstKiss', { stolen: true }, 0.6); }
        if (C.stolen === 1) Memory.add(S.memory, t1, 'kissStolen', {}, 0.3);
        ev.push({ t: t1, type: 'cuddleSteal', text: line(S, 'cuddle_steal', r) });
      } else { moodBy(S, C, MOOD.nuzzle, 1); ev.push({ t: t1, type: 'cuddleNuzzle', text: line(S, 'cuddle_nuzzle', r) }); }
      return;
    }
  }
  // (dozing off: tired, or late, the more so after their hair's been stroked a while, or settled all the way; not while you're kissing)
  if (C.mins >= CUDDLE.dozeAfter && !O.deep) {
    const p = 0.25 * Math.max(0, 0.45 - S.needs.rest) + (lateFor(S, t1) ? 0.03 : 0) + (C.hairAt && t1 - C.hairAt < 5 * MIN ? 0.02 : 0) + (C.mood.comfort >= 0.8 ? 0.01 : 0);
    if (p > 0 && r.chance(1 - Math.exp(-p * dt))) { C.dozing = t1; Memory.add(S.memory, t1, 'cuddleDozed', {}, 0.3); ev.push({ t: t1, type: 'cuddleDozed', text: line(S, 'cuddle_dozed', r) }); return; }
  }
  if (t1 < C.quietUntil) return;
  // (wanting to get up: hungry; restless after a good while, the more playful and the less needy; their bedtime come)
  const T = S.sub.traits, why = S.needs.fed < FEND - 0.05 ? 'hungry'
    : crossed(localMin(t0, S.clock.tz), localMin(t1, S.clock.tz), intendedBed(S, t1)) ? 'bed'
    : C.mins > CUDDLE.restless && !O.deep && !(C.owed && !C.owed.paid) && r.chance(1 - Math.exp(-(0.01 + 0.02 * (1 - S.needs.fun) + 0.02 * T.playful - 0.01 * T.needy) * (C.tv ? 0.5 : 1) * dt)) ? 'restless' : null;
  if (why) { C.wants = { why, t: t1 }; O.deep = 0; ev.push({ t: t1, type: 'cuddleWants', why, text: line(S, 'cuddle_wants_' + why, r) }); }
}
// (a kiss; or their hair stroked, held close, or kissing properly, each on till you stop: tapped again, it stops)
const CUDDLE_ON = ['hair', 'hold', 'deep'];
function cuddleDo(S, what, now) {
  advance(S, now, { present: true });
  if (!S.cuddle) return { ok: false, reason: 'gone' };
  const C = cuddleOf(S.cuddle), kiss = !!KISS[what], O = C.on;
  if (what === 'tease') return cuddleTease(S, C, now);
  if (what === 'bed') return cuddleBed(S, C, now);
  if (!kiss && !CUDDLE_ON.includes(what)) throw new Error('No such thing to do: ' + what);
  if ((kiss && !Sub.allows(S.sub, 'kiss', what)) || (what === 'deep' && !intimate(S))) return { ok: false, reason: 'terms' };
  if (C.dozing && (what === 'cheek' || what === 'lips' || what === 'deep')) return { ok: false, reason: 'dozing' };
  if (what === 'deep' && !O.deep && !C.open.deep) return { ok: false, reason: 'notYet' };
  return withRng(S, rng => {
    const out = { ok: true, what }, f = feeling(S), cool = f !== 'warm';
    C.recent = C.recent.filter(t => now - t < MIN);
    const k = 1 / (1 + C.recent.length);
    // (on, or off again)
    if (!kiss) {
      if (O[what]) {
        O[what] = 0; out.on = false;
        if (what === 'deep') { C.lastKiss = now; out.text = line(S, 'cuddle_deepStop', rng); out.expr = 'tender'; out.blush = 1; } else out.expr = C.dozing ? 'sleepy' : 'soft';
        return out;
      }
      O[what] = now; out.on = true; C.recent.push(now);
      if (C.dozing) {
        if (what === 'hair') { applyNeeds(S, { rest: 0.01 }); C.hairAt = now; }
        out.text = line(S, 'cuddle_asleep_' + what, rng); out.expr = 'sleepy'; return out;
      }
      if (what === 'hair') {
        applyNeeds(S, { rest: 0.008 * k }); applyRel(S, { comfort: 0.002 * k }); C.hairAt = now;
        out.text = line(S, 'cuddle_hair' + (cool ? 'Cool' : ''), rng); out.expr = S.needs.rest < 0.4 ? 'sleepy' : 'soft';
      } else if (what === 'hold') {
        applyNeeds(S, { attention: 0.02 * k }); applyRel(S, { comfort: 0.003 * k });
        out.text = line(S, 'cuddle_hold' + (cool ? 'Cool' : ''), rng); out.expr = cool ? 'soft' : 'content';
      } else {
        // (kissing properly: a kiss, and it goes on; they'll come up for air in a minute or three)
        C.kisses.deep++; C.lastKiss = now; C.lastWhere = 'deep'; if (!S.flags.kissedProperly) S.flags.kissedProperly = now; C.breathAt = now + rng.int(MOOD.breath[0], MOOD.breath[1]) * 1000;
        applyNeeds(S, { attention: 0.03 * k }); out.kissed = 'deep';
        out.text = line(S, C.kisses.deep === 1 ? 'cuddle_deepFirst' : 'cuddle_deep', rng); out.expr = 'kiss'; out.blush = 2;
        const paid = C.owed && !C.owed.paid ? cuddlePaid(S, C, now, rng) : null; if (paid) { out.paid = true; out.text = paid; }
      }
      return out;
    }
    if (C.dozing) { applyRel(S, { comfort: 0.002 }); C.kisses.forehead++; out.text = line(S, 'cuddle_asleep_forehead', rng); out.expr = 'sleepy'; return out; }
    // (a kiss while kissing properly: that's stopped, for this)
    if (O.deep) O.deep = 0;
    let w = what;
    // (on the lips, hurt with you: they turn their cheek to it)
    if (w === 'lips' && (feeling(S) !== 'warm' || S.rel.resentment >= 0.2)) { w = 'cheek'; out.turned = true; }
    const flurry = C.recent.filter(t => now - t < MOOD.flurry).length >= 2 && C.lastKiss && now - C.lastKiss < MOOD.flurry;
    const D = KISS[w]; applyNeeds(S, { attention: D.attention * k }); applyRel(S, { comfort: (D.comfort || 0) * k, desire: (D.desire || 0) * k });
    // (the mood: less for one too soon after the last, or the same as the last)
    const km = (C.lastKiss && now - C.lastKiss < MOOD.quick ? 0.35 : 1) * (C.lastWhere === w ? 0.6 : 1);
    moodBy(S, C, MOOD.kiss[w], km);
    C.kisses[w]++; C.recent.push(now); C.lastKiss = now; C.lastWhere = w; out.kissed = w;
    if (w === 'lips' && !S.flags.firstKiss) { S.flags.firstKiss = now; Memory.add(S.memory, now, 'firstKiss', {}, 0.6); out.first = true; }
    out.text = line(S, flurry ? 'cuddle_kissMany' : out.turned ? 'cuddle_turnCheek' : 'cuddle_' + w + (out.first ? 'First' : cool ? 'Cool' : ''), rng);
    out.expr = flurry ? 'happy' : out.turned ? 'shy' : w === 'lips' ? 'tender' : w === 'cheek' ? 'shy' : 'soft';
    if (cool && !out.turned && !flurry) out.expr = 'soft';
    out.blush = w === 'lips' ? 2 : w === 'cheek' || out.turned ? 1 : 0;
    // (warm with you: kissed back, or a nuzzle into your neck; the likelier the more they want of you)
    if (!flurry && !out.turned && !out.first && !cool && S.rel.resentment < 0.2 && rng.chance(c01(0.1 + 0.45 * C.mood.desire + 0.15 * fondness(S)))) {
      out.back = w === 'forehead' ? 'nuzzle' : w; moodBy(S, C, out.back === 'nuzzle' ? MOOD.back.nuzzle : MOOD.back.kiss, 1);
      out.text = line(S, 'cuddle_back_' + out.back, rng); out.expr = out.back === 'nuzzle' ? 'content' : 'tender'; out.blush = Math.max(out.blush, 1);
    }
    // (and what that's opened, said)
    const opened = moodOpens(S, C); if (opened) { out.opened = opened; out.text = line(S, 'cuddle_open_' + opened, rng); out.expr = 'tender'; out.blush = Math.max(out.blush, 1); }
    // (the last kiss owed, the time sat too: it's paid)
    const paid = C.owed && !C.owed.paid ? cuddlePaid(S, C, now, rng) : null; if (paid) { out.paid = true; out.text = paid; out.expr = 'happy'; }
    return out;
  });
}
// (leaning in, and stopping just short: a pout, wanting more; wanting it enough, they close the gap; not much, a laugh; hurt, they look away)
function cuddleTease(S, C, now) {
  if (!intimate(S)) return { ok: false, reason: 'terms' };
  if (C.dozing) return { ok: false, reason: 'dozing' };
  return withRng(S, rng => {
    const out = { ok: true, what: 'tease' }, again = C.teaseAt && now - C.teaseAt < MOOD.teaseAgain, M = C.mood;
    if (C.on.deep) C.on.deep = 0;
    C.teaseAt = now;
    if (feeling(S) !== 'warm' || S.rel.resentment >= 0.2) { out.text = line(S, 'cuddle_teaseCool', rng); out.expr = 'neutral'; return out; }
    // (wanting it enough: they close the gap themselves; a kiss stolen)
    if (M.desire >= MOOD.teaseSteal && lipsOk(S) && rng.chance(c01(0.4 + M.desire - (again ? 0 : 0.2)))) {
      C.stolen++; C.lastKiss = now; C.lastWhere = 'lips'; moodBy(S, C, MOOD.steal, 1); applyNeeds(S, { attention: 0.02 });
      if (!S.flags.firstKiss) { S.flags.firstKiss = now; Memory.add(S.memory, now, 'firstKiss', { stolen: true }, 0.6); }
      Object.assign(out, { stolen: true, kissed: 'lips', text: line(S, 'cuddle_teaseSteal', rng), expr: 'tender', blush: 2 });
      return out;
    }
    if (M.desire < MOOD.teasePout) { moodBy(S, C, { desire: MOOD.tease.desire / 2 }, 1); Object.assign(out, { text: line(S, 'cuddle_teaseFlat', rng), expr: 'happy' }); return out; }
    moodBy(S, C, MOOD.tease, again ? 0.4 : 1);
    Object.assign(out, { pout: true, text: line(S, again ? 'cuddle_teaseAgain' : 'cuddle_tease', rng), expr: 'pout', blush: 1 });
    return out;
  });
}
// (talking, there cuddled up: praise, as Care's and a little more for being close; or their day, and anything they need to tell you,
// likelier to come out than across the room (confide, lap))
function cuddleTalk(S, what, now) {
  advance(S, now, { present: true });
  const C0 = S.cuddle; if (!C0) return { ok: false, reason: 'gone' };
  const C = cuddleOf(C0);
  if (C.dozing) return { ok: false, reason: 'dozing' };
  if (C.on.deep) C.on.deep = 0;
  if (what === 'praise') {
    const r = care(S, 'praise', now);
    if (!r.ok) return r;
    applyNeeds(S, { attention: 0.02 }); moodBy(S, C, { comfort: 0.08, desire: 0.03 }, 1);
    if (r.key === 'care_praise') r.text = withRng(S, rng => line(S, 'cuddle_praised', rng));
    return Object.assign(r, { expr: r.key === 'care_praise' ? 'happy' : 'neutral' });
  }
  if (what !== 'day') throw new Error('No such talk: ' + what);
  if (!canDayTalk(S, now)) return withRng(S, rng => ({ ok: false, reason: 'soon', text: line(S, 'cuddle_daySoon', rng) }));
  const d = dayTalk(S, now); if (!d.ok) return d;
  const c = confide(S, now, { lap: true });
  moodBy(S, C, { comfort: 0.05 }, 1);
  return Object.assign(d, { owned: c.ok ? c.owned : [], nothing: c.ok ? c.text : null });
}
// (they asked to get up: let them (yes), or a little longer)
function cuddleAnswer(S, yes, now) {
  advance(S, now, { present: true });
  const C = S.cuddle; if (!C || !C.wants) return { ok: false, reason: 'nothing' };
  return withRng(S, rng => {
    const why = C.wants.why;
    // (theirs, to come to bed: yes, and it's the fade; not now, a small pout)
    if (why === 'more') {
      C.wants = null; C.quietUntil = now + CUDDLE.quiet;
      if (yes) { const e = endCuddle(S, now, 'bed', rng, null); e.text = line(S, 'intim_go', rng); return Object.assign(e, { why }); }
      const n = intimacyNo(S, now); return { ok: true, longer: true, why, text: n.text, expr: 'pout' };
    }
    if (yes) return Object.assign(endCuddle(S, now, 'up', rng, null), { why });
    // (a little longer: once more, and they stay; hungry, not twice, and a third time not at all)
    if ((why === 'hungry' && C.longer >= 1) || C.longer >= 2) { const e = endCuddle(S, now, 'theyUp', rng, null); e.text = line(S, 'cuddle_upAnyway', rng); return Object.assign(e, { why }); }
    C.longer++; C.wants = null; C.quietUntil = now + CUDDLE.quiet;
    if (feeling(S) !== 'warm') applyRel(S, { resentment: 0.005 });
    return { ok: true, longer: true, why, text: line(S, 'cuddle_longer_' + why, rng) };
  });
}
// (you end it: up you get ('you'); dozing, woken gently ('wake') or carried to bed ('carry'))
function cuddleEnd(S, now, how) {
  advance(S, now, { present: true });
  if (!S.cuddle) return { ok: false, reason: 'gone' };
  return withRng(S, rng => endCuddle(S, now, how || 'you', rng, null));
}
function endCuddle(S, t, how, rng, ev) {
  const C = S.cuddle; if (!C) return null; S.cuddle = null;
  const mins = Math.round(C.mins), dozing = !!C.dozing, out = { ok: true, how, mins, kisses: Object.assign({}, C.kisses), dozed: dozing, stolen: C.stolen || 0, tv: !!C.tv && tvTogether(S) };
  // (owed, and not all of it given: up before the time, or short of kisses. They mind, a little)
  if (C.owed) { out.owed = Object.assign({}, C.owed); if (!C.owed.paid) { out.short = true; applyNeeds(S, { attention: -0.01 }); } }
  S.last.cuddle = t;
  if (intimate(S) && kissed(C)) driveBy(S, DRIVE.kiss, t);
  Memory.add(S.memory, t, 'cuddle', { mins, kisses: kissed(C), how }, 0.3);
  if (how === 'carry' && dozing) {
    // (carried to bed: for the night, tucked in, if it's late; by day, a nap)
    if (lateFor(S, t)) { goToSleep(S, t, rng); S.flags.tuck.done = true; S.flags.tuckStreak = (S.flags.tuckStreak || 0) + 1; applyNeeds(S, { attention: 0.1, structure: 0.02 }); applyRel(S, { comfort: 0.005 }); S.activity.wakeAt = tuckedWake(S); out.night = true; }
    else S.activity = { kind: 'asleep', since: t, wakeAt: t + rng.int(30, 60) * MIN, nap: true, doze: true };
    out.text = line(S, 'cuddle_carried', rng);
  } else if (how === 'up' || how === 'theyUp') out.text = line(S, 'cuddle_up_' + ((C.wants && C.wants.why) || 'restless'), rng);
  else if (how === 'wake' || (how === 'you' && dozing)) out.text = line(S, 'cuddle_woken', rng);
  else if (how === 'you') out.text = line(S, out.short ? 'race_cuddleShort' : out.tv ? 'cuddle_endTv' : 'cuddle_end' + (feeling(S) === 'warm' ? '' : 'Cool'), rng);
  if (ev) ev.push(Object.assign({ t, type: 'cuddleEnded' }, out));
  return out;
}

// ── Intimacy: drive, bids, and the fade ──
// Under the Intimacy term only: with it off, none of this exists, drive included. A cuddle can go further than kissing, and the game never
// shows it: a fade to black, and back. By day, an afternoon in bed together: the curtains drawn, about 45 minutes (the room's left to
// itself, as on a walk), then up, or a doze if it's tired them, and the bed left unmade (a chore, not a breach of the bed rule). By night,
// it leads into being tucked in. Each time is a bid, theirs or yours, and either of you can say not now: your no costs nothing, theirs to
// you a small pout. Never tied to discipline (not after a correction till aftercare's done, nor in a scene or game), and it never clears a grudge.
// Their drive is hidden (S.drive.v, 0 to 1): it builds through the day (half as fast asleep, faster well rested, slower tired), with their
// drive trait, and with what they've come to expect (how often lately, a half-life of a week; once a day is the top). Kisses and cuddles
// nudge it; each time spends a quarter of it, and a fifth of their rest. With drive, wanting more starts higher in a cuddle, climbs faster
// and fades slower; full of it, they ask (in a cuddle, wanting more full a minute to three; at tuck-in, now and then). After, with drive and
// energy left, they may ask to go again. Left full and unmet for a day: their feelings dip a little (capped), and it pushes them to act up,
// in fun if they're fond of you, or a sulk if you'd just said no; both end the next time.
//   S.drive: { v, since (full since, or 0), times: [t], turned (t of your last no), dipped, said }
//   World.intimacyReady(S, now, o?) → null | reason · cuddleDo(S, 'bed', now) · cuddleAnswer for wants.why 'more'
//   World.intimacy(S, now, { from }) → { ok, night, until?, text, again? } · World.intimacyAsk(S, now) (at tuck-in) · World.intimacyNo(S, now)
//   World.intimacyAgain(S, id, yes, now) · World.expectation(S, t)
const DRIVE = { rate: 0.025, spend: 0.25, rest: 0.2, bidAt: 0.4, bidWait: [60, 180], bedBid: 0.5, again: { v: 0.5, rest: 0.4, p: 0.6 }, tired: 0.3, doze: 0.5,
  half: 7 * DAY, daily: 1 / (1 - Math.pow(2, -1 / 7)), without: 24 * HOUR, dip: 0.01, dipMax: 0.08, push: [0.05, 0.15, 72 * HOUR], abed: 45, kiss: 0.02, deep: 0.01, askAgain: 10 * MIN };
const driveTrait = S => (S.sub.traits.drive == null ? 0.5 : S.sub.traits.drive);
function driveOf(S) {
  if (!S.drive) S.drive = { v: 0.5, since: 0, times: [], turned: 0, dipped: 0, said: 0 };
  return S.drive;
}
function expectation(S, t) {
  const D = driveOf(S); let n = 0;
  for (const x of D.times) n += Math.pow(2, -(t - x) / DRIVE.half);
  return Math.min(1, n / DRIVE.daily);
}
// (going without: full, and unmet, for a day or more; hours past that)
const without = (S, t) => { if (!intimate(S)) return -1; const D = driveOf(S); return D.since ? (t - D.since - DRIVE.without) / HOUR : -1; };
function withoutPush(S) {
  const h = without(S, S.clock.t); if (h < 0) return 0;
  return DRIVE.push[0] + (DRIVE.push[1] - DRIVE.push[0]) * Math.min(1, h / ((DRIVE.push[2] - DRIVE.without) / HOUR));
}
function driveBy(S, d, t) {
  const D = driveOf(S); D.v = c01(D.v + d);
  if (D.v >= 0.99) { if (!D.since) D.since = t; } else if (D.v < 0.95) D.since = 0;
}
function driveStep(S, t0, t1, hours, present, rng, ev) {
  if (!intimate(S) || S.bond.status !== 'together') return;
  const D = driveOf(S), rest = S.needs.rest;
  const k = asleep(S) ? 0.5 : rest >= 0.6 ? 1.2 : rest < 0.3 ? 0.5 : 1;
  driveBy(S, DRIVE.rate * (0.5 + driveTrait(S)) * (0.4 + 0.6 * expectation(S, t1)) * k * hours, t1);
  D.times = D.times.filter(x => t1 - x < 60 * DAY);
  const h = without(S, t1); if (h < 0) return;
  // (going without: their feelings dip a little, capped)
  if (D.dipped < DRIVE.dipMax) {
    D.dacc = (D.dacc || 0) + Math.min(DRIVE.dipMax - D.dipped, DRIVE.dip * hours / 24);
    if (D.dacc >= 0.001) { const d = Math.floor(D.dacc * 1000) / 1000; applyRel(S, { desire: -d }); D.dipped += d; D.dacc -= d; }
  }
  // (and now and then, they say so)
  if (present && atLooseEnd(S, t1) && !S.cuddle && t1 - (D.said || 0) > 18 * HOUR && rng.chance(1 - Math.exp(-0.15 * hours))) {
    D.said = t1; ev.push({ t: t1, type: 'driveSay', text: line(S, 'intim_while', rng) });
  }
}
// (whether it can happen now, or why not. o.night: at tuck-in, in bed for the night already)
function intimacyReady(S, t, o) {
  if (!intimate(S)) return 'terms';
  if (S.bond.status !== 'together') return 'gone';
  if (S.ill) return 'poorly';
  const night = !!(o && o.night);
  if (isOut(S) || (!night && asleep(S)) || S.scene || S.focus || S.snap || S.puzzle || S.race || S.illCuddle || ['corner', 'lines', 'chore', 'eating', 'working'].includes(S.activity.kind)) return 'busy';
  if (S.pending.some(p => p.kind === 'aftercare')) return 'aftercare';
  if (sulking(S) || !lipsReady(S)) return 'close';
  if (S.needs.rest < DRIVE.tired) return 'tired';
  return null;
}
// (your bid: yes, gladly, with drive; middling, if they're wanting more; low, not right now)
function bidYes(S, desire) { const v = driveOf(S).v; return v >= 0.6 || (v >= DRIVE.bidAt && desire >= 0.5); }
// (the fade: what it gives and takes, and by night, tucked in; by day, the afternoon in bed)
function intimacy(S, now, o) {
  advance(S, now, { present: true });
  const from = (o && o.from) || 'cuddle', night = from === 'tuck' || (asleep(S) && !S.activity.nap) || lateFor(S, now);
  const why = intimacyReady(S, now, { night: night && asleep(S) }); if (why && !(from === 'again' && why === 'tired' && S.needs.rest >= DRIVE.tired - 0.05)) return { ok: false, reason: why };
  if (S.cuddle) S.cuddle = null;
  return withRng(S, rng => {
    const D = driveOf(S), first = !S.flags.firstNight;
    D.v = r3(c01(D.v - DRIVE.spend)); D.since = 0; D.turned = 0; D.dipped = 0; D.times.push(now);
    applyNeeds(S, { rest: -DRIVE.rest, attention: 0.15 }); applyRel(S, { comfort: 0.004, desire: 0.01 });
    if (first) { S.flags.firstNight = now; Memory.add(S.memory, now, 'firstNight', { night }, 0.6); }
    Memory.add(S.memory, now, 'intimacy', { night }, 0.3);
    stopPastime(S, now);
    const again = D.v >= DRIVE.again.v && S.needs.rest >= DRIVE.again.rest && rng.chance(DRIVE.again.p);
    if (night) {
      if (!asleep(S)) goToSleep(S, now, rng);
      if (S.flags.tuck) S.flags.tuck.done = true;
      S.flags.tuckStreak = (S.flags.tuckStreak || 0) + (from === 'tuck' || from === 'again' ? 0 : 1);
      S.activity.wakeAt = tuckedWake(S);
      return { ok: true, night: true, first, text: line(S, again ? 'intim_againNight' : 'intim_night', rng), again };
    }
    // (by day: the bed left unmade; made already this morning, the bed rule's been kept, and this doesn't undo it)
    if (S.room.bed === 'made' && S.flags.bedBy) S.flags.bedBy = null;
    S.room.bed = 'unmade';
    const until = now + DRIVE.abed * MIN;
    S.activity = { kind: 'out', since: now, until, abed: true };
    return { ok: true, night: false, first, until };
  });
}
// (back up after an afternoon in bed: dozing if it's tired them; or, with drive and energy left, wanting to go again)
function abedBack(S, t, present, rng, ev) {
  const D = driveOf(S), tired = S.needs.rest < DRIVE.doze;
  if (tired) S.activity = { kind: 'asleep', since: t, wakeAt: t + rng.int(30, 60) * MIN, nap: true, doze: true };
  else S.activity = { kind: 'idle', since: t };
  const again = !tired && present && D.v >= DRIVE.again.v && S.needs.rest >= DRIVE.again.rest && rng.chance(DRIVE.again.p);
  let id = null;
  if (again) { id = uid(S, 'p'); S.pending.push({ id, kind: 'request', what: 'again', t, text: line(S, 'intim_again', rng) }); }
  // (the bed: tidy sorts it soon; others maybe not)
  if (rng.chance(0.2 + 0.6 * tidyOf(S))) S.flags.remake = t + rng.int(20, 120) * MIN;
  ev.push({ t, type: 'abedBack', dozed: tired, again: id, text: tired ? line(S, 'intim_doze', rng) : again ? S.pending[S.pending.length - 1].text : line(S, 'intim_back', rng) });
}
// (the bed, made again after: theirs to do)
function remakeStep(S, t, ev) {
  if (S.pending.some(p => p.kind === 'request' && p.what === 'again' && t - p.t > 15 * MIN)) S.pending = S.pending.filter(p => !(p.kind === 'request' && p.what === 'again' && t - p.t > 15 * MIN));
  const at = S.flags.remake; if (!at || t < at) return;
  if (S.room.bed === 'made') { S.flags.remake = null; return; }
  if (S.activity.kind !== 'idle' || S.cuddle || S.focus || S.scene) return;
  S.flags.remake = null; S.room.bed = 'made'; noteChore(S, 'bed'); ev.push({ t, type: 'madeBed' });
}
// (their ask to go again, answered; or lapsed)
function intimacyAgain(S, id, yes, now) {
  advance(S, now, { present: true });
  const p = S.pending.find(x => x.id === id && x.kind === 'request' && x.what === 'again'); if (!p) return { ok: false, reason: 'gone' };
  S.pending = S.pending.filter(x => x !== p);
  if (!yes) return intimacyNo(S, now);
  return intimacy(S, now, { from: 'again' });
}
// (their bid turned down: fine, a small pout; wanting more falls back. Full of drive, it counts towards going without)
function intimacyNo(S, now) {
  advance(S, now, { present: true });
  driveOf(S).turned = now;
  if (S.cuddle) { const C = cuddleOf(S.cuddle); C.mood.desire = Math.min(C.mood.desire, 0.3); }
  return withRng(S, rng => ({ ok: true, text: line(S, 'intim_pout', rng), expr: 'pout' }));
}
// (yours at tuck-in: in bed for the night already)
function intimacyAsk(S, now) {
  advance(S, now, { present: true });
  const why = intimacyReady(S, now, { night: true }); if (why) return withRng(S, rng => ({ ok: false, reason: why, text: why === 'tired' ? line(S, 'intim_tired', rng) : null }));
  if (!bidYes(S, 0.5)) return withRng(S, rng => ({ ok: true, yes: false, text: line(S, 'intim_notTonight', rng) }));
  return withRng(S, rng => ({ ok: true, yes: true, text: line(S, 'intim_yesYours', rng) }));
}
// (yours, in a cuddle: Come to bed. Not ready, or not wanting to: said so, and not again for ten minutes)
function cuddleBed(S, C, now) {
  if (!intimate(S)) return { ok: false, reason: 'terms' };
  if (C.dozing) return { ok: false, reason: 'dozing' };
  if (C.bedNo && now - C.bedNo < DRIVE.askAgain) return { ok: false, reason: 'soon' };
  if (C.on.deep) C.on.deep = 0;
  return withRng(S, rng => {
    const why = intimacyReady(S, now);
    if (why || !bidYes(S, C.mood.desire)) {
      C.bedNo = now;
      return { ok: true, what: 'bed', no: true, text: line(S, why === 'tired' ? 'intim_tired' : why ? 'intim_notNow' : 'intim_notRightNow', rng), expr: why === 'tired' ? 'sleepy' : 'soft' };
    }
    const e = endCuddle(S, now, 'bed', rng, null);
    return Object.assign(e, { what: 'bed', bed: true, text: line(S, 'intim_yesYours', rng), expr: 'tender', blush: 2 });
  });
}
// (whether to offer Come to bed in a cuddle: wanting more half up, and not just turned down)
const canBidBed = (S, C, t) => intimate(S) && !!C && C.mood.desire >= 0.5 && !(C.bedNo && t - C.bedNo < DRIVE.askAgain) && !C.dozing;
// (at tuck-in, now and then, theirs: from drive 0.5, up to one evening in two at full; likelier after an evening cuddle)
function tuckBid(S, now, rng) {
  if (intimacyReady(S, now, { night: true })) return null;
  const v = driveOf(S).v; if (v < DRIVE.bedBid) return null;
  const p = Math.min(0.5, (v - DRIVE.bedBid) + (S.last.cuddle && now - S.last.cuddle < 2 * HOUR ? 0.15 : 0));
  return rng.chance(p) ? line(S, 'intim_bidBed', rng) : null;
}

// ── Spoiling ──
// Given what they haven't earned, again and again, they come to take it for granted (S.flags.spoil, 0 to 1). What spoils them: praise
// with nothing to praise (a little now and then; much more within three hours of the last, and more again within the hour); treats, more than one a day, or whenever they ask; their favourite meal every time; a second warning for the
// same thing within two days, with nothing behind the first; let off again within two days; a sulk with nothing behind it, answered with attention; their bargains
// taken; giving in to "five more minutes" at bedtime; privileges back before they've earned them; a cuddle whenever they whine for one. What undoes it is holding a line: a consequence carried out, a treat or a deal
// said no to, a chore done when they were told, bed when you said; and it fades of itself over a few days (SPOIL.fade, hours).
// Spoilt, they brat a little more (brat pressure), value praise, treats, games and their favourites less, ask for treats and bargain
// more, and sulk over nothing; praise and treats get a flat thanks. Past SPOIL.noted it shows (a note in the app, and in Lately), and
// it stops showing once it's back under SPOIL.over. S.flags.spoilNews: 'now' or 'over', for the app to say, once.
const SPOIL = { fade: 72, noted: 0.4, over: 0.2,
  give: { praise: 0.015, praiseOften: 0.04, treat: 0.02, treatAsked: 0.02, favMeals: 0.02, warning: 0.05, letGo: 0.03, sulk: 0.04, deal: 0.02, bedLater: 0.03, cuddle: 0.02, unground: 0.04 },
  hold: { consequence: 0.05, treatNo: 0.03, told: 0.02, sulk: 0.03, deal: 0.02, bed: 0.03, cuddle: 0.02, back: 0.03 } };
const spoilt = S => S.flags.spoil || 0;
function spoil(S, d, t) {
  const F = S.flags; F.spoil = c01(spoilt(S) + d);
  if (!F.spoilNoted && F.spoil >= SPOIL.noted) { F.spoilNoted = true; F.spoilNews = 'now'; Memory.add(S.memory, t, 'spoilt', {}, 0.4); }
  else if (F.spoilNoted && F.spoil < SPOIL.over) { F.spoilNoted = false; F.spoilNews = 'over'; Memory.add(S.memory, t, 'unspoilt', {}, 0.3); }
  return F.spoil;
}
// (how much what you give means to them, spoilt: down to 60%)
const valued = S => 1 - 0.4 * spoilt(S);
// (sent to bed, they asked for five more minutes: given, or not; not, and they go now)
function bedLater(S, yes, now) {
  if (yes) { spoil(S, SPOIL.give.bedLater, now); return { ok: true }; }
  spoil(S, -SPOIL.hold.bed, now);
  const A = S.activity; if (A.until && A.until > now) { A.until = now; if (S.pastime) S.pastime.until = now; }
  if (S.flags.bedSoon != null && S.flags.bedSoon > now) S.flags.bedSoon = now;
  return { ok: true, text: withRng(S, rng => line(S, 'tell_firm_sleep', rng)) };
}
function spoilFade(S, hours, t) { if (S.flags.spoil > 0) spoil(S, spoilt(S) * (Math.exp(-hours / SPOIL.fade) - 1), t); }

// ── Their day: pages ──
// They page you from the phone on the wall (S.inbox, and a notification of its kind, js/notify.js): up in the morning (late, and they
// overslept); a mealtime, waiting on you; winding down; in bed, to be tucked in; and, while you're at work, as they sit down to a meal of
// their own. They never forget one, or decide not to. The morning's and a meal's wait for an answer (S.pending, kind 'page':
// World.answerPage); the morning's, left three hours unanswered, goes, and they feel it a little (UNPAGED). Back from time away, they're let
// go without a word.
//   World.answerPage(S, id, how, now) → { ok, say, text } how: 'morning' | 'overslept' (the morning's); 'coming' | 'self' (a meal's)
// (a day kept to its times is a routine: up on time (late, half), your answer to it, and winding down at its time, each settle them a
// little (ROUTINE, structure), as a check-in kept used to)
const PAGES = ['up', 'meal', 'wind', 'tuck', 'eating', 'proud'], UP_LAPSE = 3 * HOUR, UNPAGED = 0.03, LATE_UP = 30, COMING_MINS = 20, ROUTINE = 0.025;
function page(S, what, t, text, ev, o) {
  S.inbox.push({ t, kind: what, text });
  if (what === 'up' || what === 'meal' || what === 'proud') {
    S.pending = S.pending.filter(p => !(p.kind === 'page' && p.what === what));
    S.pending.push(Object.assign({ id: uid(S, 'p'), kind: 'page', what, t, text }, o));
  }
  ev.push(Object.assign({ t, type: 'page', what, text }, o));
}
// (late: half an hour or more past their time up)
function upPage(S, t, ev) {
  const late = (localMin(t, S.clock.tz) - wakeMin(S) + 1440) % 1440, over = late >= LATE_UP && late < 12 * 60;
  applyNeeds(S, { structure: over ? ROUTINE / 2 : ROUTINE });
  const night = S.flags.lateNight != null && t - S.flags.lateNight < 12 * HOUR && nightRng(S, r => r.chance(NIGHT_SAID));
  page(S, 'up', t, line(S, night ? 'page_upNight' : over ? 'page_upLate' : 'page_up'), ev, { late: over });
}
// ── They care back: now and then, answering a page, they ask about you ──
// At the up page, "Did you sleep all right?"; at a mealtime, "Have you eaten?" A yes makes them smile; a no gets "Go and have something.
// I'll wait." No score, no streak; about a third of the time, not more than once in eight hours, and off with the setting on the You page
// ("{They} ask about you", on to start).
//   answerPage's result may carry ask: { key: 'slept' | 'eaten', text } · World.youAnswer(S, key, yes, now) → { ok, text }
const ASK_YOU = 0.33, ASK_YOU_GAP = 8 * HOUR;
function askAboutYou(S, key, now) {
  if (S.player && S.player.askAboutYou === false) return null;
  if (S.flags.askedYouAt != null && now - S.flags.askedYouAt < ASK_YOU_GAP) return null;
  if (sulking(S) || S.bond.status !== 'together') return null;
  return withRng(S, rng => {
    if (!rng.chance(ASK_YOU)) return null;
    S.flags.askedYouAt = now;
    return { key, text: line(S, 'askYou_' + key, rng) };
  });
}
function youAnswer(S, key, yes, now) {
  advance(S, now, { present: true });
  Memory.add(S.memory, now, 'askedYou', { key, yes: !!yes }, 0.25);
  applyNeeds(S, { attention: yes ? 0.03 : 0.02 });
  return withRng(S, rng => ({ ok: true, text: line(S, 'askYou_' + key + (yes ? 'Yes' : 'No'), rng) }));
}
function answerPage(S, id, how, now) {
  advance(S, now, { present: true });
  const p = S.pending.find(x => x.id === id && x.kind === 'page'); if (!p) return { ok: false, reason: 'gone' };
  S.pending = S.pending.filter(x => x !== p);
  if (p.what === 'up') {
    applyNeeds(S, { attention: 0.08, structure: ROUTINE }); applyRel(S, { comfort: 0.005 });
    const late = how === 'overslept' && p.late;
    return { ok: true, say: youLine(S, late ? 'page_overslept' : 'page_morning'), text: line(S, late ? 'page_upLateReply' : 'page_upReply'), ask: askAboutYou(S, 'slept', now) };
  }
  // (proud of themselves: a well done means a lot; a nod, a little)
  if (p.what === 'proud') {
    const well = how === 'praise';
    applyNeeds(S, well ? { attention: 0.08, structure: 0.02 } : { attention: 0.02 }); if (well) applyRel(S, { comfort: 0.005 });
    if (well) Memory.add(S.memory, now, 'praisedHabit', { about: p.about }, 0.3);
    return { ok: true, say: youLine(S, well ? 'page_proudPraise' : 'page_proudNod'), text: line(S, well ? 'page_proudThanks' : 'page_proudOk') };
  }
  const W = S.flags.meal;
  // (their own, now: told to, they get on with it; not free to, they will be)
  if (how === 'self') {
    const say = youLine(S, 'page_self');
    if (!W || !canCook(S)) { if (W) { W.wait = false; W.coming = null; } return { ok: true, say, text: null }; }
    const ev = []; mealRng(S, r => fend(S, now, true, r, ev, W.k, {})); endMeal(S);
    return { ok: true, say, text: ev.length ? ev[ev.length - 1].text : null, until: S.activity.kind === 'eating' ? S.activity.until : null, ask: askAboutYou(S, 'eaten', now) };
  }
  // (coming up: they'll wait a while longer for it)
  if (W) W.coming = now + COMING_MINS * MIN;
  applyNeeds(S, { attention: 0.03 });
  return { ok: true, say: youLine(S, 'page_coming'), text: line(S, 'page_mealComing'), ask: askAboutYou(S, 'eaten', now) };
}

// ── Their day: mealtimes ──
// At each mealtime (S.schedule.meals): you at work and them home, they make their own then, and page you as they sit down to it; you
// home, they wait for you to make it: a quarter of an hour on they page you ("Is it lunchtime?"), and half an hour on (or a while after
// you say it's coming, if that's later) they make something themselves. Asleep, out at work (there's lunch there), poorly (soup, yours
// or theirs, as before), or just eaten: nothing (breakfast slept through comes once they're up). A meal you make them in the while is the
// one. Hungry between meals, they still go to the fridge, but only once they're really hungry with a meal coming up or waited on. Their
// meals draw on an Rng of their own, so the rest of the day plays out as it would have.
const MEAL_KIND = { breakfast: 'breakfast', lunch: 'light', dinner: 'main' }, MEAL_WORD = { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner' },
  MEAL_TIME = { breakfast: 'breakfast time', lunch: 'lunchtime', dinner: 'dinnertime' }, MEAL_PAGE = 15, MEAL_SELF = 30, MEAL_SOON = 90, ATE_RECENT = 90, MEAL_DROP = 3 * HOUR;
const lastAte = S => Math.max(S.last.meal || 0, S.flags.ateAt || 0);
const mealSoon = (S, t) => { const M = S.schedule.meals, m = localMin(t, S.clock.tz); return !!M && Object.keys(MEAL_KIND).some(k => (Rules.minutesOf(M[k]) - m + 1440) % 1440 <= MEAL_SOON); };
const canCook = S => (S.activity.kind === 'idle' || S.activity.kind === 'working') && !S.scene && !S.cuddle && !S.focus && S.bond.status === 'together';
const endMeal = S => { S.flags.meal = null; S.pending = S.pending.filter(p => !(p.kind === 'page' && p.what === 'meal')); };
function mealRng(S, fn) { const r = Rng.create(1); r.state = S.mealRng || (S.seed ^ 0x3c6ef372); try { return fn(r); } finally { S.mealRng = r.state; } }
function mealDue(S, k, t) {
  if (S.bond.status === 'together' && k === 'lunch' && S.activity.kind === 'out' && !S.activity.walk && !S.ill) { workLunch(S, t); return; }
  if (S.bond.status !== 'together' || isOut(S) || S.ill) return;
  if (asleep(S)) { if (k === 'breakfast' && !S.activity.nap) S.flags.mealWake = k; return; }
  if (t - lastAte(S) < ATE_RECENT * MIN) return;
  S.flags.meal = { k, t, wait: !atWork(S, t), paged: false };
}
function mealtimes(S, m0, m1, t, present, ev) {
  const M = S.schedule.meals;
  if (M) for (const k of Object.keys(MEAL_KIND)) if (crossed(m0, m1, Rules.minutesOf(M[k]))) mealDue(S, k, t);
  const W = S.flags.meal; if (!W) return;
  if (lastAte(S) >= W.t || isOut(S) || S.ill || S.bond.status !== 'together' || (asleep(S) && !S.activity.nap) || t - W.t > MEAL_DROP) { endMeal(S); return; }
  if (asleep(S) || !canCook(S)) return;
  const mins = (t - W.t) / MIN;
  if (W.wait && !W.paged && mins >= MEAL_PAGE) { W.paged = true; page(S, 'meal', t, line(S, 'page_meal', null, { fills: { mealtime: MEAL_TIME[W.k] } }), ev, { meal: W.k }); }
  if (!W.wait || (mins >= MEAL_SELF && !(W.coming > t))) {
    const wait = W.wait;
    mealRng(S, r => {
      const info = {}, D = fend(S, t, present, r, ev, W.k, { waited: wait && W.paged, info });
      if (info.proud) page(S, 'proud', t, line(S, 'page_proudLunch', null, { fills: { dish: D.name } }), ev, { about: 'lunch' });
      else if (!wait) page(S, 'eating', t, line(S, 'page_eating', null, { fills: { meal: MEAL_WORD[W.k], dish: D.name } }), ev, { meal: W.k });
    });
    endMeal(S);
  }
}
// (something of their own: k, the meal it is (or null: whatever suits the time). Up and free, they cook it and sit down to it, and the
// plate goes in the sink after; at the desk, up late, poorly in bed, or with work due before it'd be eaten, it's eaten where they are, the
// quickest there is (poorly, soup). o.waited: they paged you for it, and gave up waiting)
function fend(S, t, present, rng, ev, k, o) {
  const poorly = S.activity.kind === 'poorly', kind = k ? MEAL_KIND[k] : mealNow(S, t);
  // (lunch: a proper one, or crisps and a biscuit, eaten stood up)
  const L = k === 'lunch' && !poorly ? lunchHow(S) : null, scrappy = !!(L && L.scrappy);
  let D = poorly ? Sub.dish('soup') : scrappy ? SCRAPPY : ownDish(S, kind, rng, false);
  const eat = eatMins(D, rng), cook = cookMins(D, rng);
  const rushed = !poorly && outAt(S, t + (eat + cook) * MIN), sat = S.activity.kind === 'idle' && !rushed && !scrappy;
  if (!sat && !poorly && !scrappy) D = ownDish(S, kind, rng, true);
  applyNeeds(S, { fed: D ? D.fill : FENDED, attention: -0.03 }); ate(S, D, 1); S.flags.ateAt = t;
  if (sat) startMeal(S, t, eat, true, cook, D.name); else S.room.dishes = Math.min(DISHES_MAX, (S.room.dishes || 0) + 1);
  // (their favourite, and you're there: they say so, and now you know)
  const fav = D.name === tastes(S)[D.kind], learned = fav && present && Memory.learn(S.memory, FAV_KEY[D.kind], D.name, t);
  if (learned) S.memory.known.food = D.name;
  const waited = !!(o && o.waited);
  const key = scrappy ? (waited ? 'lunch_scrappyWaited' : 'lunch_scrappy') : poorly ? 'self_fedIll' : S.activity.kind === 'working' ? 'self_fedDesk' : !sat ? 'self_fedQuick' : waited ? 'self_fedWaited' : fav && present ? 'self_fedFav' : 'self_fed';
  Memory.add(S.memory, t, 'fended', { food: D.name }, 0.35); today(S).fended++;
  if (L) {
    S.flags.lunchToday = { day: dayOf(t, S.clock.tz), dish: D.name, scrappy };
    // (with the rule: scrappy, broken, and for less if you left them waiting; proper, kept, and now and then, proud, they page you)
    if (L.rule && scrappy) habitRng(S, r => { const b = outOfSight(S, r, L.rule, t, present, { what: 'crisps', light: waited || undefined }); ev.push({ t, type: 'breach', rule: L.rule.id, breach: b.id, how: b.how }); });
    else if (L.rule) kept(S, L.rule, t, ev);
    if (!scrappy && !present && !waited && o && o.info && D.good >= 0) o.info.proud = habitRng(S, r => r.chance(0.12 + 0.35 * S.sub.traits.needy));
  }
  ev.push({ t, type: 'fended', food: D.name, fav, learned: !!learned, meal: k || null, text: line(S, key, rng, { fills: { dish: D.name } }) });
  return D;
}

// ── Their day: winding down ──
// At its time: the telly or the computer off, and a book, or a tidy round first if the room wants it and they're tidy; from then till
// bed, no screens of their own (with you, it's yours to say). Up and home only; they page you.
const SCREENS = ['tv', 'games'];
function windingDown(S, t) {
  const w = S.schedule.wind; if (!w) return false;
  const e = eveMin(localMin(t, S.clock.tz)), from = eveMin(Rules.minutesOf(w)), to = eveMin(intendedBed(S, t));
  return e >= from && e < Math.max(to, from + 60);
}
function windDown(S, m0, m1, t, ev) {
  const w = S.schedule.wind;
  if (!w || !crossed(m0, m1, Rules.minutesOf(w)) || S.bond.status !== 'together' || asleep(S) || isOut(S) || S.ill || S.activity.kind === 'upLate') return;
  const P = S.pastime, was = P && SCREENS.includes(P.what) && !P.late && !S.cuddle && !S.focus ? P.what : null;
  if (was) stopPastime(S, t, ev);
  let tidying = false;
  if (atLooseEnd(S, t) && !S.pastime) pastRng(S, r => {
    tidying = messItems(S.room.mess) >= 2 && r.chance(tidyOf(S));
    if (tidying) startChore(S, 'tidy', t, {}, ev);
    else { const D = PASTIMES.reading; startPastime(S, 'reading', r.pick(['sofa', 'bed']), t, r.int(D.mins[0], D.mins[1]), r, ev); }
  });
  applyNeeds(S, { structure: ROUTINE });
  page(S, 'wind', t, line(S, 'page_wind', null, { screen: was === 'tv', games: was === 'games', tidying }), ev);
}

// ── Habits: water, a proper lunch, screens in bed ──
// Water. How well they're keeping up (S.water.h) is hidden, as it would be: it shows in them, not on a meter. Awake, it falls, more slowly
// at work; they sip from their bottle when they think to (more the more mindful, more still once they're thirsty, more meaning to keep a
// rule, more once you've reminded them), and refill it when it's done. Under the headache line (HEADACHE) they're headachy, a little more
// tired, a little brattier, and it shows in their thoughts. What they've drunk today (S.water.drunk, in bottles) is what a rule checks: a
// bottle by lunch, another by dinner (waterCheck). The second bottle done, they sometimes page you proudly, the needier the likelier.
//   World.water(S) → { h, bottle, drunk } · World.drinkNow(S, now) · World.askHabit(S, 'water' | 'lunch', now) · World.canAsk(S, what, now)
const WATER = { drain: 0.065, drainOut: 0.035, drainAsleep: 0.008, sip: 0.25, gives: 0.17, glass: 0.3, thirsty: 0.55 }, HEADACHE = 0.3;
const SCRAPPY = { name: 'crisps and a biscuit', kind: 'light', fill: 0.15, cook: 0, eat: 4, good: -1 }, WORK_LUNCH = ['soup from the canteen', 'a sandwich and some fruit', 'a salad from the café'], WORK_SCRAPPY = 'crisps from the machine';
function habitRng(S, fn) { const r = Rng.create(1); r.state = S.habitRng || (S.seed ^ 0x6a09e667); try { return fn(r); } finally { S.habitRng = r.state; } }
function water(S) {
  if (!S.water) S.water = { h: 0.8, bottle: 1, drunk: 0, day: null, keep: false };
  return S.water;
}
const headache = S => !!S.water && S.water.h < HEADACHE && !asleep(S);
function sip(S, W) {
  if (W.bottle <= 0) return false;
  W.bottle = Math.max(0, r3(W.bottle - WATER.sip)); W.drunk = r3(W.drunk + WATER.sip); W.h = c01(W.h + WATER.gives);
  return true;
}
// (a fresh day: what's drunk counts from now; meaning to keep a rule, or not, as they wake)
function waterDay(S, t, r) {
  const W = water(S), rule = ruleOfType(S, 'water'), first = W.day == null;
  W.day = dayOf(t, S.clock.tz); W.drunk = 0; W.proud = !!first;
  // (the very first day, met or brought up to date part way through it: taken as on track, and not checked, not held to a bottle they'd no chance to drink)
  if (first) { const m = localMin(t, S.clock.tz), M = S.schedule.meals; W.drunk = M && m >= Rules.minutesOf(M.dinner) ? 2 : M && m >= Rules.minutesOf(M.lunch) ? 1 : 0; W.grace = W.day; }
  W.keep = !!rule && !r.chance(Rules.chance(rule, ruleCtx(S)));
}
function waterStep(S, t0, t1, hours, m0, m1, present, ev) {
  const W = water(S);
  if (asleep(S)) { W.h = c01(W.h - WATER.drainAsleep * hours); return; }
  habitRng(S, r => {
    if (W.day !== dayOf(t1, S.clock.tz)) waterDay(S, t1, r);
    W.h = c01(W.h - (isOut(S) ? WATER.drainOut : WATER.drain) * hours);
    if (S.bond.status !== 'together' || S.scene || S.activity.kind === 'corner') return;
    const mind = S.sub.meters.mindfulness, day = dayOf(t1, S.clock.tz);
    const rate = 0.2 + 0.5 * mind + 1.0 * clamp((WATER.thirsty - W.h) / WATER.thirsty, 0, 1) + (W.keep ? 0.7 : 0) + (reminded(S, 'water', day) ? 0.4 : 0);
    const was = W.drunk;
    if (W.bottle <= 0) { if (r.chance(1 - Math.exp(-(0.6 + 0.4 * mind + (W.keep ? 0.5 : 0)) * hours))) W.bottle = 1; }
    else if (r.chance(1 - Math.exp(-rate * hours))) sip(S, W);
    // (headachy: a little more tired)
    if (W.h < HEADACHE) applyNeeds(S, { rest: -0.02 * hours });
    // (the second bottle done: sometimes, proud, they page you)
    if (was < 2 && W.drunk >= 2 && !W.proud && S.bond.status === 'together') {
      W.proud = true;
      if (r.chance(0.15 + 0.4 * S.sub.traits.needy)) page(S, 'proud', t1, line(S, 'page_proudWater'), ev, { about: 'water' });
    }
    const rule = ruleOfType(S, 'water'), M = S.schedule.meals;
    if (!rule || !M || S.ill || isOut(S) || W.grace === W.day) return;
    for (const [k, need] of [['lunch', 1], ['dinner', 2]]) {
      if (!crossed(m0, m1, Rules.minutesOf(M[k]))) continue;
      if (W.drunk >= need - 0.25) { kept(S, rule, t1, ev); continue; }
      const b = outOfSight(S, r, rule, t1, present, { what: k });
      ev.push({ t: t1, type: 'breach', rule: rule.id, breach: b.id, how: b.how });
    }
  });
}
// (asked, "Drink some now, then": a long swig, two sips' worth; and they'll think of it more today)
function drinkNow(S, now) {
  advance(S, now, { present: true });
  if (asleep(S) || isOut(S)) return { ok: false, reason: asleep(S) ? 'asleep' : 'out' };
  const W = water(S); if (W.bottle <= 0) W.bottle = 1;
  sip(S, W); sip(S, W);
  S.flags.reminded = Object.assign({}, S.flags.reminded, { water: dayOf(now, S.clock.tz) });
  return withRng(S, rng => ({ ok: true, say: youLine(S, 'water_drinkNow'), text: line(S, 'water_drank', rng) }));
}
// Lunch: with the rule, proper or scrappy as the rule decides (lunchHow); without it, whatever they make, lazier the more tired (ownDish). Both of you out at work, it's had at work
// (workLunch), and scrappy, they come home starving (cameHomeHungry).
function lunchHow(S) {
  const rule = ruleOfType(S, 'lunch');
  if (!rule) return { scrappy: false, rule: null };
  return habitRng(S, r => ({ scrappy: r.chance(Rules.chance(rule, ruleCtx(S))), rule }));
}
function workLunch(S, t) {
  const L = lunchHow(S);
  const dish = L.scrappy ? WORK_SCRAPPY : habitRng(S, r => r.pick(WORK_LUNCH));
  S.flags.lunchToday = { day: dayOf(t, S.clock.tz), dish, scrappy: L.scrappy, work: true };
  if (L.scrappy) S.flags.workLunch = { t, rule: L.rule ? L.rule.id : null };
  else if (L.rule) kept(S, L.rule, t, []);
}
function cameHomeHungry(S, t, present, ev) {
  const WL = S.flags.workLunch; S.flags.workLunch = null;
  if (!WL || dayOf(WL.t, S.clock.tz) !== dayOf(t, S.clock.tz)) return;
  applyNeeds(S, { fed: -0.15 });
  const rule = WL.rule && ruleById(S, WL.rule); if (!rule) return;
  habitRng(S, r => {
    // (starving: into the biscuits, more often than not, and that gives it away)
    const b = r.chance(0.65) ? (applyNeeds(S, { fed: 0.1 }), leaveEvidence(S, r, rule, t, { what: 'snacks' })) : breach(S, r, rule, 'hidden', t, { what: 'snacks' });
    ev.push({ t, type: 'breach', rule: rule.id, breach: b.id, how: b.how });
  });
}
// Asking: "Have you been drinking water?", "What did you have for lunch?", once a day each, with you and awake. A rule broken today and not
// yet known: they own up, or fib, by how honest they are (honesty), a little more honest for being asked straight; a fib the bottle shows up
// is a lie. Nothing to hide: the truth, short or fine. Short on water, you can tell them to drink some now (drinkNow).
function canAsk(S, what, now) {
  if (!awakeWithYou(S) || S.ill || S.scene || S.cuddle) return false;
  const day = dayOf(now, S.clock.tz);
  if ((S.flags.asked || {})[what] === day) return false;
  if (what === 'water') return localMin(now, S.clock.tz) >= 11 * 60 && water(S).day === day;
  return !!(S.flags.lunchToday && S.flags.lunchToday.day === day);
}
function askHabit(S, what, now) {
  advance(S, now, { present: true });
  if (!canAsk(S, what, now)) return { ok: false, reason: 'notNow' };
  return withRng(S, rng => {
    const day = dayOf(now, S.clock.tz); S.flags.asked = Object.assign({}, S.flags.asked, { [what]: day });
    const rule = ruleOfType(S, what), b = rule && S.breaches.find(x => x.rule === rule.id && x.status === 'unknown' && !x.denied && dayOf(x.t, S.clock.tz) === day);
    const ask = youLine(S, 'ask_' + what), L = S.flags.lunchToday, fills = { dish: L ? L.dish : 'lunch' };
    applyNeeds(S, { attention: 0.03 });
    if (b) {
      if (rng.chance(clamp(honesty(S) + 0.1, 0.05, 0.95))) {
        b.status = 'known'; b.how = 'owned'; b.ownedAsked = true; b.knownAt = now;
        S.evidence = S.evidence.filter(e => e.breach !== b.id); b.evidence = null;
        Memory.add(S.memory, now, 'ownedAsked', { rule: b.rule }, 0.5);
        return { ok: true, ask, answer: 'owned', text: line(S, what + '_owned', rng, { fills }), drink: what === 'water' };
      }
      b.denied = true;
      return { ok: true, ask, answer: 'fib', text: line(S, what + '_fib', rng, { fills }) };
    }
    if (what === 'water') {
      const W = water(S), m = localMin(now, S.clock.tz), M = S.schedule.meals, by = M && m >= Rules.minutesOf(M.dinner) ? 2 : M && m >= Rules.minutesOf(M.lunch) ? 1 : 0.5;
      const short = W.drunk < by - 0.25 || W.h < WATER.thirsty;
      return { ok: true, ask, answer: short ? 'short' : 'fine', text: line(S, short ? 'water_short' : W.drunk >= 2 ? 'water_lots' : 'water_fine', rng), drink: short };
    }
    return { ok: true, ask, answer: L.scrappy ? 'short' : 'fine', text: line(S, L.scrappy ? 'lunch_scrappyHonest' : L.work ? 'lunch_fineWork' : 'lunch_fine', rng, { fills }) };
  });
}
// Screens in bed: once they're in bed, waiting to be tucked in, they're on their handheld under the covers or they're not (screenInBed):
// with the rule, as it decides; without, now and then, the more playful. You come to tuck them in, and the glow gives them away (tuckIn);
// asleep before you come, it's left on the pillow, switched on, for the morning.
function screenInBed(S, TK, t1) {
  const rule = ruleOfType(S, 'screens');
  habitRng(S, r => {
    TK.screen = r.chance(rule ? Rules.chance(rule, ruleCtx(S)) : 0.12 + 0.25 * S.sub.traits.playful);
    TK.rule = rule ? rule.id : null;
  });
  if (TK.screen) applyNeeds(S, { rest: -0.02 });
}

// ── Night ──
// Lights out: asleep for the night, nothing's theirs to see to (tapped, they stir, and tell you to go to sleep: js/ui/app.js). Opened in
// the small hours (World.nightOpen, as the app comes back), now and then they're awake in bed with their handheld game, its screen
// glowing under the covers: about one night in four that you look (NIGHT_CHANCE), never within a fortnight of the last (NIGHT_GAP), and
// decided once a night however often you look. It isn't a rule broken: you're up on a screen too. Talked about (World.nightTalk), it's
// screens off, both of you, with nothing to settle; it's remembered, and the morning's page may say so (NIGHT_SAID). Left, they put it
// away themselves a while later (NIGHT_UP).
//   World.nightOpen(S, now) → { caught } · World.nightTalk(S, how: 'fair' | 'first', now) → { ok, caught, say, text }
const NIGHT_FROM = 60, NIGHT_TO = 4 * 60 + 30, NIGHT_CHANCE = 0.25, NIGHT_GAP = 14 * DAY, NIGHT_ASLEEP = HOUR, NIGHT_UP = [20, 45], NIGHT_REST = 0.04, NIGHT_SAID = 0.6;
function nightRng(S, fn) { const r = Rng.create(1); r.state = S.nightRng || (S.seed ^ 0x5bd1e995); try { return fn(r); } finally { S.nightRng = r.state; } }
const smallHours = (S, t) => { const m = localMin(t, S.clock.tz); return m >= NIGHT_FROM && m < NIGHT_TO; };
function nightOpen(S, now) {
  if (S.flags.nightOwl) return { caught: true, already: true };
  const A = S.activity, night = dayOf(now - 12 * HOUR, S.clock.tz);
  if (S.bond.status !== 'together' || A.kind !== 'asleep' || A.nap || S.ill || S.flags.tuck || S.cuddle || !smallHours(S, now) || now - A.since < NIGHT_ASLEEP) return { caught: false };
  if (S.flags.nightLooked === night) return { caught: false };
  S.flags.nightLooked = night;
  if (S.flags.nightOwlAt && now - S.flags.nightOwlAt < NIGHT_GAP) return { caught: false };
  const mins = nightRng(S, r => (r.chance(NIGHT_CHANCE) ? r.int(NIGHT_UP[0], NIGHT_UP[1]) : 0));
  if (!mins) return { caught: false };
  nightOwl(S, now, mins);
  return { caught: true };
}
function nightOwl(S, t, mins) {
  S.flags.nightOwl = { t, until: t + mins * MIN }; S.flags.nightOwlAt = t; applyNeeds(S, { rest: -NIGHT_REST });
  // (up in the small hours: a lie-in for it, as a late night earns)
  const W = S.schedule.work, working = !!(W && asleep(S) && W.days.includes(weekday(usualWake(S), S.clock.tz)));
  if (asleep(S) && !S.activity.nap && !working) { const add = Math.min(LIE_IN.max - (S.activity.lie || 0), Math.round(mins * LIE_IN.per)); if (add > 0) { S.activity.lie = (S.activity.lie || 0) + add; S.activity.wakeAt += add * MIN; } }
}
function nightTalk(S, how, now) {
  advance(S, now, { present: true });
  if (!S.flags.nightOwl) return { ok: false, reason: 'asleep' };
  S.flags.nightOwl = null; S.flags.lateNight = now;
  applyNeeds(S, { attention: 0.03 }); applyRel(S, { comfort: 0.01 });
  Memory.add(S.memory, now, 'lateNight', { how }, 0.4);
  return { ok: true, caught: how === 'first' ? line(S, 'night_caught') : null, say: youLine(S, 'night_deal'), text: line(S, 'night_deal') };
}

// ── A step of the day ──
function ruleCtx(S) { return { sub: S.sub, rel: S.rel, needs: S.needs, brat: pressure(S) }; }
// (up by their usual time: the minute of the day)
function wakeMin(S) { return Rules.minutesOf(S.schedule.wake); }
// (in bed for the night: up at their time, later if they went to bed worn out; and for the first while, awake, the lamp on, there to be
// tucked in)
const LIE_IN = { per: 0.75, max: 150, from: 15 };
const lieFor = past => (past > LIE_IN.from && past < 12 * 60 ? Math.round(Math.min(LIE_IN.max, past * LIE_IN.per)) : 0);
// (tucked in: they sleep soundly, up at their time, plus whatever lie-in a late night's earned)
const tuckedWake = S => Math.min(S.activity.wakeAt, usualWake(S) + (S.activity.lie || 0) * MIN);
function goToSleep(S, t, rng) {
  stopPastime(S, t);
  // (a late night, a lie-in: three quarters of the time past their bed, up to two and a half hours (LIE_IN), kept even if tucked in;
  // worn out besides, up to an hour more that tucking in does away with)
  // (a work morning: an alarm, and no lie-in; only the shorter night)
  const up = nextAt(t, S.clock.tz, wakeMin(S)), W = S.schedule.work, working = !!(W && W.days.includes(weekday(up, S.clock.tz)));
  const past = (localMin(t, S.clock.tz) - intendedBed(S, t) + 1440) % 1440, lie = working ? 0 : lieFor(past);
  const over = rng && S.needs.rest < 0.4 ? rng.int(0, 60) : 0;
  S.activity = { kind: 'asleep', since: t, wakeAt: up + (lie + over) * MIN, lie };
  // (to bed on time, or not, on the calendar: the evening's day)
  calMark(S, t - 6 * HOUR, 'bed', { late: past > 15 && past < 12 * 60 });
  S.flags.earlyBed = null; S.flags.stayingUp = null; S.flags.bedSoon = null; S.flags.tuck = { from: t, until: t + TUCK_MINS * MIN, done: false };
}
// (dropping off, worn out: by day, two or three hours on the bed, like a nap; in the evening, for the night)
function doze(S, t, rng) {
  const m = localMin(t, S.clock.tz), bed = intendedBed(S, t), bedM = bed < 6 * 60 ? bed + 1440 : bed;
  // (by day, it's the day's nap: no other after it)
  if (m >= 6 * 60 && m <= bedM - 180) { stopPastime(S, t); S.activity = { kind: 'asleep', since: t, wakeAt: t + rng.int(120, 200) * MIN, nap: true, doze: true }; S.flags.napDay = dayOf(t, S.clock.tz); }
  else { goToSleep(S, t, rng); S.flags.tuck = null; }
}
// (their usual time up, after the night they're in: from then, you can wake them)
const usualWake = S => nextAt(S.activity.since, S.clock.tz, wakeMin(S));
function wakeUp(S, t, rng, ev, woken) {
  S.activity = { kind: 'idle', since: t }; if (S.pastime) delete S.pastime.late;
  S.room.bed = 'unmade'; S.flags.bedBy = t + BED_MINS * MIN; S.flags.bedPlan = null; S.flags.bedBroke = null; S.flags.tuck = null;
  const day = dayOf(t, S.clock.tz), shower = ruleOfType(S, 'shower');
  // (run down, they wake with a cold, or still have one: poorly, they stay in bed, unwashed, the bed theirs)
  const fell = fallIll(S, t, ev, woken);
  if (S.ill) { calMark(S, t, 'up', { ill: true }); S.activity.kind = 'poorly'; S.flags.lateNight = null; S.flags.bedBy = null; S.flags.willWash = false; S.flags.washAt = null; S.today = freshDay(t); ev.push({ t, type: 'wake', washed: false, ill: true, fellIll: fell, woken: !!woken }); }
  else {
    // (whether they'll wash today: with a shower rule, as the rule decides; without, most days)
    S.flags.willWash = shower ? !rng.chance(Rules.chance(shower, ruleCtx(S))) : rng.chance(0.85);
    // (the shower's part of getting up: not the moment they wake, but a little after. Whether it's before the bed's made or after, the bed
    // decides: js/world.js's planBed)
    S.flags.washAt = S.flags.willWash ? t + 10 * MIN : null;
    S.today = freshDay(t);
    ev.push({ t, type: 'wake', woken: !!woken });
    // (up: they page you, unless it was you who woke them. Breakfast, come and gone while they slept: now they're up)
    if (!woken) upPage(S, t, ev);
    { const lt = (localMin(t, S.clock.tz) - wakeMin(S) + 1440) % 1440; calMark(S, t, 'up', { late: !woken && lt >= LATE_UP && lt < 12 * 60 }); }
    S.flags.lateNight = null;
    if (S.flags.mealWake) { const k = S.flags.mealWake; S.flags.mealWake = null; if (S.bond.status === 'together') S.flags.meal = { k, t, wait: !atWork(S, t), paged: false }; }
  }
  // (an early night's aftercare: the morning after it)
  for (const a of S.flags.afterWake || []) { a.t = t; a.morning = true; S.pending.push(a); ev.push({ t, type: 'aftercareDue', aftercare: a.id }); }
  S.flags.afterWake = null;
}
// (an afternoon nap, worn out: an hour or so in bed, and up again. Once a day, and not too near bedtime.)
function napTime(S, t) {
  if (S.needs.rest >= NAP || !atLooseEnd(S, t) || S.flags.napDay === dayOf(t, S.clock.tz)) return false;
  const m = localMin(t, S.clock.tz), bed = intendedBed(S, t), bedM = bed < 6 * 60 ? bed + 1440 : bed;
  return m >= 12 * 60 && m <= bedM - 180;
}
function nap(S, t, rng, ev) {
  stopPastime(S, t, ev);
  S.activity = { kind: 'asleep', since: t, wakeAt: t + rng.int(NAP_MINS[0], NAP_MINS[1]) * MIN, nap: true };
  S.flags.napDay = dayOf(t, S.clock.tz); today(S).nap = true;
  ev.push({ t, type: 'nap', text: line(S, 'self_nap', rng) });
}
function napEnd(S, t, ev) {
  S.activity = { kind: S.ill ? 'poorly' : 'idle', since: t };
  // (poorly: awake again, the telly they dozed off in front of, if it's still on, switched off)
  if (S.ill) S.ill.wokeAt = t; if (S.room.tvOn) S.room.tvOn = false;
  ev.push({ t, type: 'napEnd', ill: !!S.ill });
}
// (when they turn in: at their own time, or, with a rule, a little before its time, the more mindful and tidy the sooner, whichever's
// earlier; worn out, sooner still (tiredBed). An early night you gave them, at its time.)
const eveMin = m => (m - 360 + 1440) % 1440;      // (minutes on from six in the morning: bedtimes run past midnight)
const conscientious = S => (S.sub.meters.mindfulness + tidyOf(S)) / 2;
function intendedBed(S, t) {
  if (S.flags.earlyBed != null && S.flags.earlyBedDay === dayOf(t - 6 * HOUR, S.clock.tz)) return S.flags.earlyBed;
  return usualBed(S);
}
// (their usual night: their own time, or a little before the rule's)
function usualBed(S) {
  const own = Rules.minutesOf(S.schedule.bed), rule = ruleOfType(S, 'bedtime');
  if (!rule) return own;
  const aim = (Rules.minutesOf(rule.params.time) - 5 * Math.round((5 + 25 * conscientious(S)) / 5) + 1440) % 1440;
  return eveMin(own) < eveMin(aim) ? own : aim;
}
// (past the later of their time and the rule's, and before six in the morning or their time up, whichever's first: their night. The day you
// met, a couple of hours' grace, whenever you met)
const FIRST_NIGHT = 2 * HOUR;
function pastBed(m, bed, dl, wake) {
  const late = eveMin(dl != null && eveMin(dl) > eveMin(bed) ? dl : bed), e = eveMin(m), w = eveMin(wake);
  return e > late && (w <= late || e < w);
}
// (the rule's time, and its grace: still up past it, they've broken it)
function bedDeadline(S) { const r = ruleOfType(S, 'bedtime'); return r && S.flags.earlyBed == null ? (Rules.minutesOf(r.params.time) + Rules.grace(r)) % 1440 : null; }
// (worn right out in the evening, in the two hours before they'd turn in: the more tired, the likelier they go now. Only really worn
// out: run down is run down, and a sub left to it still gets there.)
const TIRED = 0.15;
// (tired by their own day: from when they're up (wakeMin) to when they'd usually turn in, a quiet day leaves them at BED_REST, however long
// the day (twelve to twenty hours). Games, a big meal, a short night or up past it, and they're more tired than that; a nap or a lie-down
// gives some back.)
const BED_REST = 0.4;
function restRate(S) {
  const hrs = ((usualBed(S) - wakeMin(S) + 1440) % 1440) / 60;
  return (1 - BED_REST) / Math.max(12, Math.min(20, hrs || 16));
}
function tiredBed(S, m, bed, hours, rng) {
  if (S.needs.rest >= TIRED || S.flags.earlyBed != null) return false;
  const until = eveMin(bed) - eveMin(m);
  return until > 0 && until <= 120 && rng.chance(1 - Math.exp(-4 * (TIRED - S.needs.rest) / TIRED * hours));
}
// (a game at the table with you doesn't outlast you: not here, it ended where it was, and anything owed from it is let go)
function dropGames(S, t, rng, ev) {
  if (S.snap) snapOver(S, { finished: false, turns: S.snap.turns, cheats: S.snap.cheats, wrong: S.snap.wrong, mode: S.snap.mode }, t, rng, ev);
  if (S.puzzle) puzzleOver(S, { finished: false, placed: S.puzzle.placed, mode: S.puzzle.mode, picture: S.puzzle.picture }, t, rng, ev);
  if (S.race) raceOver(S, { finished: false, turns: S.race.turns, mode: S.race.mode, rules: S.race.rules, cheats: [] }, t, rng, ev);
  if (S.raceOwed) S.raceOwed = null;
}
function step(S, t0, t1, present, rng, ev) {
  const hours = (t1 - t0) / HOUR, tz = S.clock.tz, m0 = localMin(t0, tz), m1 = localMin(t1, tz), day = dayOf(t1, tz);
  S.clock.t = t1;
  if (S.focus) focusStep(S, t0, t1, present, rng, ev);
  if (S.illCuddle) illCuddleStep(S, t0, t1, present, rng, ev);
  creamOwed(S, t1, ev);
  if (S.cuddle) cuddleStep(S, t0, t1, present, rng, ev);
  driveStep(S, t0, t1, (t1 - t0) / HOUR, present, rng, ev); remakeStep(S, t1, ev);
  if (!present) dropGames(S, t0, rng, ev);
  // (privileges lost: their aftercare once they're back, and they're up and about)
  if ((S.flags.afterGrounded || []).length && !(S.flags.groundedUntil > t1) && S.activity.kind === 'idle' && S.bond.status === 'together') {
    for (const a of S.flags.afterGrounded) { a.t = t1; a.back = true; S.pending.push(a); ev.push({ t: t1, type: 'aftercareDue', aftercare: a.id, back: true }); }
    S.flags.afterGrounded = null;
  }
  // (lines handed over and never checked: taken as they are)
  for (const p of S.pending.filter(x => x.kind === 'lines' && t1 - x.t > LINES_CHECK)) {
    S.pending = S.pending.filter(x => x !== p); S.pending.push(Object.assign(p.after, { t: t1 }));
    if (p.how !== 'done') { applyRel(S, { compliance: -0.03 }); Memory.add(S.memory, t1, 'letSlide', { what: 'lines', how: p.how, unchecked: true }, 0.3); }
  }
  // (their morning page, three hours unanswered: it goes, and they feel it a little)
  for (const p of S.pending.filter(x => x.kind === 'page' && x.what === 'up' && t1 - x.t > UP_LAPSE)) { S.pending = S.pending.filter(x => x !== p); applyNeeds(S, { attention: -UNPAGED }); }
  if (S.pending.length && S.pending.some(p => p.kind === 'drawing' && t1 - p.t > SHOW_HOURS * HOUR)) S.pending = S.pending.filter(p => !(p.kind === 'drawing' && t1 - p.t > SHOW_HOURS * HOUR));
  // 1. their day: sleep and waking
  const A = S.activity;
  if (A.kind === 'asleep') { if (t1 >= A.wakeAt) { if (A.nap) napEnd(S, t1, ev); else wakeUp(S, t1, rng, ev); } }
  else if (A.kind === 'upLate') { if (t1 >= A.until) goToSleep(S, t1, rng); }
  else if (A.kind === 'out') { if (t1 >= A.until) comeHome(S, t1, present, rng, ev); }
  else if (A.kind === 'working') { if (t1 >= A.until || !fromHome(S) || !atWork(S, t1)) workDone(S, t1, present, rng, ev); }
  else if (A.kind === 'eating') { if (t1 >= A.until) finishMeal(S, t1, present, rng, ev); }
  else if (A.kind === 'chore') choreStep(S, t1, present, rng, ev);
  else if (A.kind === 'lines') linesStep(S, t0, t1, present, rng, ev);
  else if (A.kind === 'corner') cornerStep(S, t0, t1, present, rng, ev);
  else if (busy(S)) { if (t1 >= A.until) finishConsequence(S, t1, rng, ev, present); }
  else {
    const bed = intendedBed(S, t1), dl = bedDeadline(S), meaning = S.flags.stayingUp != null && t1 - S.flags.stayingUp < 6 * HOUR;
    // (to work on a working day; not the day you met: they took that one off)
    if (atWork(S, t1) && S.schedule.work.mode !== 'free' && !S.ill && !S.scene && S.bond.status !== 'ended' && dayOf(t1, S.clock.tz) !== dayOf(S.created, S.clock.tz)) { if (S.cuddle) endCuddle(S, t1, 'work', rng, ev); if (fromHome(S)) goWork(S, t1, present, rng, ev); else goOut(S, t1, present, rng, ev); }
    // (turning in, at their time or worn out; still up at the rule's time, meaning to be or not, it's decided then)
    // (an early night you offered, and they finished what they were at first: now)
    // (cuddled up: bedtime comes as asking to get up (js/world.js's cuddleStep), and its deadline isn't theirs to answer for)
    else if (S.cuddle) {}
    else if (S.flags.bedSoon != null && t1 >= S.flags.bedSoon && !S.focus) earlyTurnIn(S, t1, rng, ev);
    else if (!meaning && !S.focus && (crossed(m0, m1, bed) || tiredBed(S, m1, bed, hours, rng))) turnIn(S, t1, present, rng, ev);
    else if (dl != null && crossed(m0, m1, dl)) bedtime(S, t1, present, rng, ev, meaning);
    // (still up past their time and the rule's, with nothing keeping them: back from time away, which doesn't count against either of you,
    // or kept busy till late. They turn in now, sulking or not, with no rule kept or broken; meaning to stay up, it's decided now, as at the
    // rule's time)
    else if (!S.focus && pastBed(m1, bed, dl, wakeMin(S)) && atLooseEnd(S, t1, true, true) && t1 - (S.created || 0) > FIRST_NIGHT) {
      if (meaning && dl != null) bedtime(S, t1, present, rng, ev, true);
      else { goToSleep(S, t1, rng); ev.push({ t: t1, type: 'bed', late: true }); readInBed(S, t1); }
    }
    else if (A.kind === 'poorly' && illNapNow(S, t1, hours)) illNap(S, t1, ev);
    else if (S.needs.rest < 0.05) { doze(S, t1, rng); ev.push({ t: t1, type: 'dozed' }); }
    else if (napTime(S, t1)) pastRng(S, r => { if (r.chance(1 - Math.exp(-1.5 * hours))) nap(S, t1, r, ev); });
  }
  // (a cold, run its course; the night's first while in bed gone by, untucked)
  if (S.ill && t1 >= S.ill.until) recover(S, t1, ev);
  const TK = S.flags.tuck;
  if (TK && !TK.paged && !TK.done && t1 <= TK.until && asleep(S) && !S.activity.nap && S.bond.status === 'together') { TK.paged = true; page(S, 'tuck', t1, line(S, 'page_tuck'), ev); }
  if (TK && TK.screen == null && !TK.done && t1 <= TK.until && asleep(S) && !S.activity.nap && !readingInBed(S) && S.bond.status === 'together') screenInBed(S, TK, t1);
  if (TK && t1 > TK.until) {
    S.flags.tuck = null;
    if (!TK.done) { applyNeeds(S, { attention: -UNTUCKED }); S.flags.tuckStreak = 0; ev.push({ t: t1, type: 'untucked' }); }
    // (asleep playing it, the rule broken: left on the pillow, or put away first thing)
    const sr = TK.screen && !TK.done && TK.rule && ruleById(S, TK.rule);
    if (sr) habitRng(S, r => { const b = outOfSight(S, r, sr, t1, false, { what: 'handheld' }); ev.push({ t: t1, type: 'breach', rule: sr.id, breach: b.id, how: b.how }); });
  }
  // (up in the night with their handheld, left to it: put away, and back to sleep)
  const NO = S.flags.nightOwl; if (NO && (t1 >= NO.until || !asleep(S))) S.flags.nightOwl = null;
  // 1b. their own time
  morningWash(S, t1, ev);
  pastimes(S, t0, t1, present, ev);
  // 2. needs
  { const P = S.pastime, at = P && (P.at !== 'inBed' || P.ill);
    Needs.drain(S.needs, S.sub, hours, { asleep: asleep(S), restRate: restRate(S), present: present && !asleep(S), out: isOut(S), working: S.activity.kind === 'working', grounded: S.flags.groundedUntil > t1 && !(P && P.sneak),
      amused: at ? (AS_PLAYED[P.what] && AS_PLAYED[P.what] === S.sub.prefs.pastime ? 'fav' : true) : false }); }
  const poorly = S.activity.kind === 'poorly';
  spoilFade(S, hours, t1);
  // (poorly: resting gets them better rested; bored, at nothing, no more than any other time)
  if (poorly) applyNeeds(S, { rest: 0.04 * hours });
  else if (!S.ill) S.flags.rundown = (S.flags.rundown || 0) + hours * rundown(S);
  if (!asleep(S) && !poorly && !isOut(S)) S.room.mess = c01(S.room.mess + 0.03 * hours * (1.2 - S.sub.traits.tidy));
  // (poorly, awake in bed: the used tissues pile up by it, till someone clears them; and anything you've cleared for them, noticed)
  if (S.ill && S.ill.up && !poorly) S.ill.up = null;
  if (S.flags.remember) remembered(S, t1, present, ev);
  if (poorly && S.ill && !S.ill.up) S.room.tissues = Math.min(TISSUE_MAX, (S.room.tissues || 0) + TISSUE_RATE * hours);
  if (S.flags.tidiedFor) noticeTidy(S, t1, rng, ev);
  reviewStep(S, t1, ev);
  waterStep(S, t0, t1, hours, m0, m1, present, ev);
  // 3. their mealtimes (S.schedule.meals: who makes it, by who's home), winding down, and fending for themselves, getting hungry:
  // something of their own, and the dishes left. Only once they're really hungry with a meal coming up, or waiting on you for one; poorly,
  // only once they're really hungry.
  mealtimes(S, m0, m1, t1, present, ev);
  windDown(S, m0, m1, t1, ev);
  if (!asleep(S) && !busy(S) && !isOut(S) && !S.scene && !S.cuddle && S.needs.fed < (poorly || S.flags.meal || mealSoon(S, t1) ? FEND / 2 : FEND)) fend(S, t1, present, rng, ev, null);
  // 3b. a wash in the evening, if they skipped the morning's and feel it; not when they're skipping it against your rule
  if (S.flags.washedDay !== day && !S.flags.willWash && !ruleOfType(S, 'shower') && S.needs.clean < 0.5 && m1 >= WASH_FROM && atLooseEnd(S, t1) && !S.pastime) {
    pastRng(S, r => {
      if (!r.chance(1 - Math.exp(-(0.3 + 0.6 * (S.sub.traits.tidy == null ? 0.5 : S.sub.traits.tidy)) * hours))) return;
      applyNeeds(S, { clean: 0.8 }); showered(S, t1, ev); today(S).washed = 'evening';
      ev.push({ t: t1, type: 'washed', text: line(S, 'self_wash', r) });
    });
  }
  // 3c. the chores: the bed, the plant, the washing-up without a rule, and what you've asked of them
  chores(S, t1, hours, present, ev);
  // 4. the rules, as they come up
  // (poorly, the rules wait till they're better, and so does bratting)
  if (!['upLate'].includes(S.activity.kind) && !S.ill) dailyRules(S, m0, m1, t1, day, present, rng, ev);
  if (!S.ill && !isOut(S) && !S.cuddle) hazardRules(S, hours, t1, present, rng, ev);
  // 5. bratting (not at work: nobody to brat at)
  if (!asleep(S) && S.activity.kind !== 'upLate' && !S.ill && !isOut(S) && !occupied(S) && !S.cuddle) brat(S, hours, t1, present, rng, ev);
  if (!S.cuddle) playful(S, hours, t1, present, rng, ev);
  // 6. owning up, while you're there
  if (present && !asleep(S) && !isOut(S) && !S.cuddle) confessions(S, hours, t1, rng, ev);
  // 6b. sore and not seen to, with you there: they may ask you to put something on it
  if (!S.cuddle) askSalve(S, hours, t1, present, ev);
  // 6b'. poorly, with nothing to pass the time: a book brought, the telly brought round
  illAsk(S, hours, t1, ev);
  // 6c. a scene, as play: maintenance once it's a habit, or a spanking in fun; they ask
  if (!S.cuddle) askScene(S, hours, t1, present, ev);
  // 6d. wanting your attention, a cuddle; and grounded, once it's earned, their privileges back
  askCuddle(S, hours, t1, present, ev);
  if (!S.cuddle) askBack(S, hours, t1, present, ev);
  // 7. evidence nobody found in time: they got away with it
  for (const e of S.evidence) if (!e.found && t1 >= e.expires) {
    e.gone = true; const b = S.breaches.find(x => x.id === e.breach);
    if (b && b.status === 'unknown') gotAway(S, b, t1, ev);
  }
  S.evidence = S.evidence.filter(e => !e.gone);
  for (const b of S.breaches) if (b.status === 'unknown' && b.how === 'hidden' && t1 - b.t > 2 * DAY) gotAway(S, b, t1, ev);
  // (owed a spanking once they've healed (World.defer): healed, it's back on the list to answer for, a day to give it from then)
  if (!tender(S)) for (const b of S.breaches) if (b.status === 'owed') { b.status = 'known'; b.knownAt = t1; b.dueAt = t1; ev.push({ t: t1, type: 'owedDue', breach: b.id }); }
  // (known, and left without an answer for a day: let slide)
  for (const b of S.breaches) if (b.status === 'known' && !S.ill && t1 - (b.knownAt || b.t) > DAY) { b.status = 'slid'; const r = ruleById(S, b.rule); if (r && !r.builtIn) Rules.slid(r); applyNeeds(S, { structure: -0.08 }); applyRel(S, { defiance: 0.03 }); Memory.add(S.memory, t1, 'slid', { rule: b.rule }, 0.4); }
  // (a brat act never answered, an hour after you've seen it: ignored. What they got up to while you were away waits for you.)
  if (present) for (const p of S.pending) if (p.seen == null) p.seen = t1;
  for (const p of S.pending.filter(x => x.kind === 'brat' && !x.later && x.seen != null && t1 - x.seen > HOUR)) resolveBrat(S, p, 'ignore', t1);
  // (in fun, and you said later: owed a day, then it's let lapse: a let-down, as if ignored, and a little more, since you said you would)
  for (const p of S.pending.filter(x => x.kind === 'brat' && x.later && !S.ill && t1 >= x.owed)) {
    resolveBrat(S, p, 'ignore', t1); applyRel(S, { comfort: -0.01 }); Memory.add(S.memory, t1, 'laterLapsed', { act: p.act }, 0.35);
    ev.push({ t: t1, type: 'laterLapsed', act: p.act, text: line(S, 'play_lapsed') });
  }
  // 8. marks fade over the day (faster while there's cream on them); resentment fades over days; so does doing as they're told, without correction (about a tenth a day: a
  // week left alone, and it's halved); defiance drifts toward what their needs and nature make it
  // (and the tenderness, sooner, on its own clock: twice as fast under the cream too)
  if (marked(S) && S.flags.tenderH == null) S.flags.tenderH = tenderLeft(S);
  const healed = hours + (SALVE_HEAL - 1) * creamHours(S, t0, t1);
  if (S.flags.tenderH > 0) S.flags.tenderH = Math.max(0, S.flags.tenderH - healed);
  const fade = Math.exp(-healed / MARK_FADE); for (const k in S.marks) { S.marks[k] *= fade; if (S.marks[k] < MARK_GONE) delete S.marks[k]; }      // (not rounded: a step's fade is smaller than the rounding)
  if (!marked(S)) delete S.flags.tenderH;
  const forgive = S.sub.feelings ? S.sub.feelings.rate : 1;
  S.rel.resentment = mending(S, 0.03 * forgive * hours / 24, hours);
  S.rel.compliance = c01((S.rel.compliance || 0) * Math.exp(-COMPLIANCE_FADE * hours / 24));
  // (trust follows everyday attention, slowly: kept up, it grows a little; left to run out, it wears away)
  if (!asleep(S)) S.rel.comfort = c01(S.rel.comfort + (S.needs.attention > 0.6 ? 0.012 : S.needs.attention < 0.2 ? -0.03 : 0) * hours / 16);
  feelings(S, hours, forgive);
  holding(S, 'resentSince', S.rel.resentment > RESENT, t1); promised(S, t1, ev);
  const defTo = c01(S.sub.meters.wilfulness + 0.25 * (1 - S.needs.structure) - 0.3 * S.rel.submission);
  S.rel.defiance = c01(S.rel.defiance + (defTo - S.rel.defiance) * Math.min(1, 0.08 * hours / 24));
  // 9. whether the arrangement still holds
  bond(S, t1, rng, ev);
  if (localMin(t1, tz) < localMin(t0, tz)) tidyUp(S, t1);
}
// (once a day: the memory pruned, settled breaches more than a fortnight old let go, the inbox kept to its last fifty)
function tidyUp(S, t) {
  Memory.prune(S.memory, t, 400);
  S.breaches = S.breaches.filter(b => ['unknown', 'known'].includes(b.status) || t - b.t < 14 * DAY);
  if (S.inbox.length > 50) S.inbox.splice(0, S.inbox.length - 50);
}
// (turning in. With a rule, whether they mean to keep it is decided now: if not, they carry on with whatever they're at, and the rule's
// time finds them still up (bedtime). Without one, or an early night, they just go.)
function turnIn(S, t, present, rng, ev) {
  const rule = ruleOfType(S, 'bedtime'), early = S.flags.earlyBed != null, dl = bedDeadline(S);
  if (rule && !early && !S.ill && dl != null && eveMin(dl) > eveMin(localMin(t, S.clock.tz)) && rng.chance(Rules.chance(rule, ruleCtx(S)))) { S.flags.stayingUp = t; return; }
  if (rule && !early) kept(S, rule, t, ev);
  goToSleep(S, t, rng); ev.push({ t, type: 'bed' });
  if (!early) readInBed(S, t);
}
// (the rule's time, and its grace, and they're still up: meaning to be, or kept from bed till now (with you, at something), it's decided
// now: they stay up a good while longer, at something of their own, or go)
function bedtime(S, t, present, rng, ev, meaning) {
  const rule = ruleOfType(S, 'bedtime'), early = S.flags.earlyBed != null;
  S.flags.stayingUp = null;
  if (rule && !early && !S.ill && (meaning || rng.chance(Rules.chance(rule, ruleCtx(S))))) {
    const what = stayUp(S, t, rng.int(40, 150), present, rng, ev);
    const b = outOfSight(S, rng, rule, t, present, { deliberate: present, what });
    ev.push({ t, type: 'upLate', breach: b.id, what, text: present ? line(S, 'deliberate', rng, { rule }) : null });
    return;
  }
  if (rule && !early) kept(S, rule, t, ev);
  goToSleep(S, t, rng); ev.push({ t, type: 'bed' });
  if (!early) readInBed(S, t);
}
function dailyRules(S, m0, m1, t, day, present, rng, ev) {
  for (const rule of S.rules) {
    const T = Rules.TYPES[rule.type];
    if (T.when !== 'daily' || rule.type === 'bedtime' || !Rules.due(rule, m0, m1)) continue;
    if (isOut(S)) { S.flags.dueOut = (S.flags.dueOut || []).concat([rule.id]); continue; }
    judge(S, rule, t, day, present, rng, ev);
  }
}
// (a daily rule, come due: kept, or broken)
function judge(S, rule, t, day, present, rng, ev) {
    const c = ruleCtx(S);
    switch (rule.type) {
      case 'tidy': case 'chores': {
        // (nothing in the sink, or tidy enough: kept. The more that's piled up, the less they want to start; reminded today, they can't
        // have forgotten)
        const what = rule.type === 'tidy' ? 'tidy' : 'dishes', A = S.activity;
        if (what === 'dishes' ? !S.room.dishes : S.room.mess < 0.35) { nextTime(S, rule, t, rng); kept(S, rule, t, ev); break; }
        // (at it as its time comes: something you told them to do goes on, and isn't held against them; their own, started too late, they
        // carry on and go over, or leave it there)
        if (A.kind === 'chore' && A.what === what) {
          nextTime(S, rule, t, rng);
          if (A.told) break;
          if (goesOver(S, present, rng)) { A.late = rule.id; ev.push({ t, type: 'goingOver', what }); break; }
          leaveChore(S, t); const b = outOfSight(S, rng, rule, t, present); ev.push({ t, type: 'breach', rule: rule.id, breach: b.id, left: what }); break;
        }
        // (cuddled up as its time comes: kept from starting, as below)
        const broke = !S.cuddle && meant(S, rule, t, rng);
        if (broke) { outOfSight(S, rng, rule, t, present); ev.push({ t, type: 'breach', rule: rule.id }); break; }
        // (meaning to, and kept from starting (with you, at something, out): it isn't held against them; they see to it once they're free)
        S.flags.choreDue = Object.assign({}, S.flags.choreDue, { [what]: { t, rule: rule.id } });
        break;
      }
      case 'shower':
        // (washed today: kept when they washed, or now if it wasn't)
        // (asleep by then, it counts, but there's nothing to tell: they didn't shower in their sleep)
        if (S.flags.washedDay === day) { if (S.flags.showerKept !== day) { S.flags.showerKept = day; kept(S, rule, t, asleep(S) ? [] : ev); } }
        // (reminded of it today, and up and free: they can still have it, just in time; or choose not to)
        else if (reminded(S, 'shower', day) && S.activity.kind === 'idle' && !rng.chance(Rules.chance(rule, c, { reminded: true }))) {
          applyNeeds(S, { clean: 0.8 }); showered(S, t, ev); today(S).washed = 'evening';
          ev.push({ t, type: 'washed', text: line(S, 'self_wash', rng) });
        } else { outOfSight(S, rng, rule, t, present); ev.push({ t, type: 'breach', rule: rule.id }); }
        break;
    }
}
// (off to work: whatever they were at put down; back when work's over)
function goOut(S, t, present, rng, ev, till) {
  stopPastime(S, t, ev);
  const W = S.schedule.work, until = till || t + (Rules.minutesOf(W.to) - localMin(t, S.clock.tz)) * MIN;
  S.activity = { kind: 'out', since: t, until }; today(S).work = true;
  ev.push({ t, type: 'out', until, text: present ? line(S, 'off_work', rng) : null });
}
// (working from home, while you're at work: at the desk, the computer on, till their day's done; whatever they were at put down. Their
// rules come due as on any day at home, and a quick bite at the desk, a wash or a chore are fitted round it)
function goWork(S, t, present, rng, ev, till) {
  stopPastime(S, t, ev);
  const W = S.schedule.work, until = till || t + (Rules.minutesOf(W.to) - localMin(t, S.clock.tz)) * MIN;
  S.activity = { kind: 'working', since: t, until }; today(S).work = true;
  ev.push({ t, type: 'working', until, text: present ? line(S, 'start_work', rng) : null });
}
function workDone(S, t, present, rng, ev) {
  S.activity = { kind: 'idle', since: t };
  ev.push({ t, type: 'workDone', text: present ? line(S, 'done_work', rng) : null });
}
// (home: and what came due while they were out is seen to now, as it would have been)
function comeHome(S, t, present, rng, ev) {
  if (S.activity.abed) return abedBack(S, t, present, rng, ev);
  const walked = !!S.activity.walk;
  S.activity = { kind: 'idle', since: t };
  // (back from a walk with you: refreshed, and glad of it)
  if (walked) { applyNeeds(S, { fun: 0.15, attention: 0.1, structure: 0.02 }); ev.push({ t, type: 'walkBack', text: line(S, 'walk_back', rng) }); }
  else ev.push({ t, type: 'home', text: present ? line(S, 'home_back', rng) : null });
  cameHomeHungry(S, t, present, ev);
  const due = S.flags.dueOut || []; S.flags.dueOut = null;
  for (const id of due) { const r = ruleById(S, id); if (r && !S.ill) judge(S, r, t, dayOf(t, S.clock.tz), present, rng, ev); }
}
function hazardRules(S, hours, t, present, rng, ev) {
  const rule = ruleOfType(S, 'treats');
  if (!rule || asleep(S) || busy(S)) return;
  const c = ruleCtx(S); if (!Rules.TYPES.treats.tempted(c)) return;
  if (rng.chance(1 - Math.exp(-Rules.chance(rule, c) * hours))) {
    applyNeeds(S, { fed: 0.1, fun: 0.1 });
    const b = outOfSight(S, rng, rule, t, present);
    ev.push({ t, type: 'breach', rule: rule.id, how: b.how });
  } else if (present && !S.pending.some(p => p.kind === 'request') && rng.chance(1 - Math.exp(-0.3 * (1 + 2 * spoilt(S)) * hours))) {
    // (keeping it, with you there: they ask)
    const p = { id: uid(S, 'p'), kind: 'request', what: 'treat', t, text: line(S, 'askTreat', rng) };
    S.pending.push(p); kept(S, rule, t, ev); ev.push({ t, type: 'request', id: p.id, text: p.text });
  }
}
function brat(S, hours, t, present, rng, ev) {
  if (busy(S)) return;
  const P = pressure(S), rate = Brat.rate(P);
  if (!(rate > 0) || !rng.chance(1 - Math.exp(-rate * hours))) return;
  let kind = Brat.choose(rng, S.needs, S.rel, S.sub, present); if (!kind) return;
  // (spoilt: a sulk, over nothing, to get their way)
  if (kind !== 'sulk' && spoilt(S) > 0.25 && !sulking(S) && rng.chance(spoilt(S) - 0.25)) kind = 'sulk';
  // (going without, and just turned down: a sulk likelier)
  if (kind !== 'sulk' && without(S, t) >= 0 && driveOf(S).turned && t - driveOf(S).turned < DAY && rng.chance(0.4)) kind = 'sulk';
  if (kind === 'sulk' && sulking(S)) return;
  if (S.pending.some(p => p.kind === 'brat' && p.act === kind)) return;      // (one of each at a time)
  bratAct(S, kind, t, present, rng, ev);
}
// ── Bratting in fun ──
// A sub who trusts you, minds you and loves you hardly ever brats for real, and that can leave things flat. So there's a playfulness,
// hidden (S.flags.playUrge), fed by those three together and by how playful they are, that builds over a day or two, and fades without
// them. Past PLAY_AT, with you there and nothing else going on, it comes out as cheek aimed at being caught: back-talk with a grin, a rule
// broken in front of you to see what you'll do, something hidden or moved. What they're after is your answer (Brat.PLAYFUL): firm, or a
// fair consequence for it, is what they wanted, and the urge is spent; playing along, nearly; ignored, it isn't, and they'll try again.
// A rule broken this way is less serious than one broken in earnest (Discipline.severity), so what's fair for it is lighter. Not while
// they're bratting for real.
const PLAY_AT = 0.6, LATER_HOURS = 24;
const fondness = S => { const R = S.rel, f = (v, a, b) => c01((v - a) / (b - a)); return Math.cbrt(f(R.comfort, 0.4, 0.85) * f(R.submission, 0.3, 0.75) * f(R.desire, WARM, 0.95)); };
function playful(S, hours, t, present, rng, ev) {
  if (S.bond.status !== 'together') return;
  const F = fondness(S), tr = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful, U = S.flags.playUrge || 0;
  S.flags.playUrge = r3(c01(U + (F > 0 ? F * (0.5 + tr) / 36 + (without(S, t) >= 0 ? F * withoutPush(S) / 6 : 0) : -1 / 48) * hours));
  if (!present || S.flags.playUrge < PLAY_AT || !atLooseEnd(S, t) || pressure(S) > Brat.THRESHOLD || S.pending.some(p => p.kind === 'brat')) return;
  if (!rng.chance(1 - Math.exp(-1.5 * (S.flags.playUrge - PLAY_AT) / (1 - PLAY_AT) * hours))) return;
  const canDefy = playOptions(S, t).length > 0;
  const kind = rng.weighted([['sass', 1], ['deliberate', canDefy ? 1.2 : 0], ['mischief', 0.6]]);
  S.flags.playUrge = r3(c01(S.flags.playUrge - 0.25));
  bratAct(S, kind, t, present, rng, ev, true);
}
// (a rule to break in fun, in front of you: one that can be, and bedtime only late on)
function playOptions(S, t) {
  const evening = localMin(t, S.clock.tz) > intendedBed(S, t) - 90 || localMin(t, S.clock.tz) < 180;
  return S.rules.filter(r => Rules.TYPES[r.type].defiable && (r.type !== 'bedtime' || evening) && r.type !== 'telly');
}
// (an act of bratting, of the kind given: what it does, and what they say. playful: in fun, to be caught)
function bratAct(S, kind, t, present, rng, ev, playful) {
  const act = { id: uid(S, 'p'), kind: 'brat', act: kind, t }, how = playful ? { playful: true } : { deliberate: true };
  if (playful) act.playful = true;
  const say = k => line(S, (playful ? 'play_' : '') + k, rng);
  if (kind === 'sass') {
    act.text = say('sass');
    const m = ruleOfType(S, 'manners'); if (m) act.breach = breach(S, rng, m, 'caught', t, how).id;
  } else if (kind === 'deliberate') {
    const options = playOptions(S, t);
    // (grounded, and really naughty: the telly or a game, put on in front of you)
    if (!playful && S.flags.groundedUntil > t && present && atLooseEnd(S, t) && pressure(S) > NAUGHTY) options.push(Rules.GROUNDED);
    const r = options.length ? rng.pick(options) : null;
    if (!r) { act.act = 'sass'; act.text = say('sass'); }
    else if (r === Rules.GROUNDED) {
      stopPastime(S, t, ev);
      const what = pastRng(S, pr => pr.weighted(pastimeOptions(S, true, true))), D = PASTIMES[what];
      startPastime(S, what, D.at[0], t, rng.int(D.mins[0], D.mins[1]), rng, ev);
      act.breach = brokeGrounding(S, what, t, true, rng, ev, true).id; act.rule = r.id; act.text = line(S, 'deliberate', rng, { rule: r });
    } else {
      act.breach = breach(S, rng, r, 'caught', t, how).id; act.rule = r.id; act.text = line(S, (playful ? 'play_' : '') + 'deliberate', rng, { rule: r });
      if (r.type === 'treats') applyNeeds(S, { fed: 0.1, fun: 0.1 });
      if (r.type === 'tidy') S.room.mess = c01(S.room.mess + (playful ? 0.15 : 0.3));
      if (r.type === 'bedtime') { const b = S.breaches.find(x => x.id === act.breach); b.what = stayUp(S, t, playful ? rng.int(20, 40) : rng.int(30, 90), true, rng, ev); }
    }
  } else if (kind === 'mischief') {
    // (in fun: something hidden or moved, or a treat taken where you can see; not a mess made)
    const k = rng.weighted(Object.entries(Brat.MISCHIEF).filter(([n]) => !playful || n !== 'mess').map(([n, M]) => [n, M.weight]));
    const M = Brat.MISCHIEF[k]; act.mischief = k; applyNeeds(S, M.needs);
    if (M.mess) S.room.mess = c01(S.room.mess + M.mess);
    if (M.hides) S.room.hidden = rng.pick(['your keys', 'your Walkman', 'the remote', 'your favourite mug']);
    if (k === 'rearrange') S.room.moved = true;
    if (M.rule) { const r = ruleOfType(S, M.rule); if (r) act.breach = (playful ? breach(S, rng, r, 'caught', t, how) : outOfSight(S, rng, r, t, present)).id; }
    act.text = say('mischief_' + k);
  } else if (kind === 'sulk') {
    // (over nothing: their needs met, and nothing to resent; spoilt, they sulk to get their way)
    act.idle = S.needs.attention >= 0.45 && S.rel.resentment < 0.15;
    stopPastime(S, t, ev); S.flags.sulkUntil = t + rng.int(2, 6) * HOUR; act.text = line(S, act.idle && spoilt(S) >= 0.25 ? 'sulk_spoilt' : 'sulk', rng);
  }
  if (present) act.seen = t;
  S.pending.push(act); Memory.add(S.memory, t, 'brat', playful ? { act: act.act, playful: true } : { act: act.act }, 0.35);
  ev.push({ t, type: 'brat', act: act.act, id: act.id, text: act.text, playful: !!playful });
  return act;
}
// (what they own up to, in their words: the rule, or out of the corner early, for that one)
const saidOf = (S, b) => { const r = ruleById(S, b.rule); return r && b.rule === 'defied' && b.what === 'corner' ? Object.assign({}, r, { type: 'defiedCorner' }) : r; };
function confessions(S, hours, t, rng, ev) {
  const R = S.rel, p = S.sub, guilt = p.reasons.includes('guilt');
  const c = clamp(0.15 + 0.5 * R.comfort + (guilt ? 0.3 : 0) + 0.2 * p.meters.mindfulness - 0.4 * R.resentment - 0.3 * p.resist.covert - 0.2 * R.defiance, 0, 1);
  for (const b of S.breaches.filter(x => x.status === 'unknown' && !x.denied)) {
    if (!rng.chance(1 - Math.exp(-0.6 * c * hours))) continue;
    const rule = saidOf(S, b); b.status = 'known'; b.how = 'confessed'; b.knownAt = t; b.asks = guilt && rng.chance(0.5);
    const ev_ = S.evidence.find(e => e.breach === b.id); if (ev_) ev_.gone = true;
    Memory.add(S.memory, t, 'confessed', { rule: b.rule }, 0.55);
    ev.push({ t, type: 'confess', breach: b.id, text: line(S, b.asks ? 'askCorrection' : 'confess', rng, { rule }) });
  }
  S.evidence = S.evidence.filter(e => !e.gone);
}
function gotAway(S, b, t, ev) {
  b.status = 'missed'; const r = ruleById(S, b.rule); if (r && !r.builtIn) Rules.missed(r);
  // (and they'd said there was nothing, or that it wasn't them: the lie worked, and they learn that it can)
  if (b.denied) { Memory.add(S.memory, t, 'lieWorked', {}, 0.5); S.sub.resist.covert = r3(c01(S.sub.resist.covert + 0.01)); }
  applyNeeds(S, { structure: -0.05 }); applyRel(S, { defiance: 0.02 });
  Memory.add(S.memory, t, 'gotAway', { rule: b.rule }, 0.3); ev.push({ t, type: 'gotAway', breach: b.id });
}
// ── Bedtime, waking them, and being poorly ──
// Bedtime: for the first three quarters of an hour in bed for the night, they're awake with the lamp on, to be tucked in: attention, a
// little structure (a routine), and they sleep soundly, up on time; poorly, it's looking after them. Left untucked, a little attention goes.
// Waking them: from their usual time up, if they're still asleep (a nap's let be). A cold: run down, grubby or worn out, they wake with
// one (now and then without), and stay in bed with it a day and a half or two, sooner better for being looked after (soup, a talk, a
// cuddle, tucked in, keeping them company at the telly or a book in bed; once an hour counts). Poorly, the rules wait, and so does
// bratting, and so does answering for what they've done; you can't correct them, and they're not up to a bath, a game or a chore, only a
// book or the telly in bed (poorlyPastime). Got over, they remember whether you looked after them.
// A week's grace after, before the next. On an Rng of its own, so the rest of the day plays out as it would have.
const TUCK_MINS = 45, UNTUCKED = 0.03, ILL_HOURS = [30, 54], NURSED = 3, WELL_DAYS = 7;
// (the chance of a cold, waking: a little, and more by the hour they've spent run down)
const ILL_BASE = 0.01, ILL_RUN = 0.03;
function healthRng(S, fn) { const r = Rng.create(1); r.state = S.healthRng || (S.seed ^ 0x2c1b3c6d); try { return fn(r); } finally { S.healthRng = r.state; } }
// (run down, by the hour: grubby, and worn out; a little for going hungry)
function rundown(S) {
  const N = S.needs;
  return clamp((0.3 - N.clean) / 0.3, 0, 1) + clamp((0.25 - N.rest) / 0.25, 0, 1) + 0.5 * clamp((0.15 - N.fed) / 0.15, 0, 1);
}
function fallIll(S, t, ev) {
  if (S.ill) return false;
  const run = S.flags.rundown || 0, sure = !!S.flags.illNext; S.flags.rundown = 0; S.flags.illNext = null;
  if (S.flags.wellAt && t - S.flags.wellAt < WELL_DAYS * DAY && !sure) return false;
  return healthRng(S, rng => {
    if (!sure && !rng.chance(1 - Math.exp(-(ILL_BASE + ILL_RUN * run)))) return false;
    startIll(S, t, rng.int(ILL_HOURS[0], ILL_HOURS[1]));
    ev.push({ t, type: 'fellIll', text: line(S, 'ill_morning', rng) });
    return true;
  });
}
function startIll(S, t, hours) {
  S.ill = { since: t, until: t + hours * HOUR, cared: 0, last: 0 };
  S.told = []; stopPastime(S, t);
  Memory.add(S.memory, t, 'fellIll', {}, 0.5);
}
// (looked after, poorly: an hour apart, each brings it to an end sooner. what: what you did, kept, for what they remember of it after)
function nurse(S, now, what) {
  const I = S.ill; if (!I) return false;
  if (what) { I.did = I.did || {}; I.did[what] = (I.did[what] || 0) + 1; }
  if (now - I.last < HOUR) return false;
  I.cared++; I.last = now; I.until = Math.max(I.since + 18 * HOUR, I.until - NURSED * HOUR); applyRel(S, { comfort: 0.01 });
  return true;
}
function recover(S, t, ev) {
  const I = S.ill, up = S.activity.kind === 'poorly'; S.ill = null; S.flags.wellAt = t; S.room.tvOn = false;
  toRemember(S, I, t);
  // (the telly back on its unit; a grounding held over till they were better picks up where it left off)
  const tvBack = S.room.tv === 'bed'; S.room.tv = null;
  const regrounded = S.flags.groundPaused || 0; if (regrounded) { S.flags.groundedUntil = Math.max(S.flags.groundedUntil || 0, t + regrounded); S.flags.groundPaused = null; }
  S.pending = S.pending.filter(p => !(p.kind === 'request' && ILL_REQ.includes(p.what)));
  if (up) { S.activity = { kind: 'idle', since: t }; S.flags.bedBy = t + BED_MINS * MIN; S.flags.bedPlan = null; }
  // (at a book or the telly in bed: up, and they carry on with it on the sofa, with you too if you're there)
  if (S.pastime && S.pastime.ill) { delete S.pastime.ill; S.pastime.at = 'sofa'; if (S.focus) S.focus.ill = false; }
  // (what they'd done before, or while: a day from now to answer for it)
  for (const b of S.breaches) if (b.status === 'known') b.knownAt = t;
  let key = 'ill_better';
  if (I.cared >= 2) { applyRel(S, { comfort: 0.03, desire: 0.02 }); Memory.add(S.memory, t, 'nursed', { cared: I.cared }, 0.6); }
  else if (!I.cared) { applyRel(S, { resentment: 0.04, comfort: -0.02, desire: -0.05 }); Memory.add(S.memory, t, 'leftIll', {}, 0.6); key = 'ill_betterAlone'; }
  ev.push({ t, type: 'better', cared: I.cared, up, tvBack, regrounded: regrounded ? S.flags.groundedUntil : null, text: line(S, key, null) });
}
// (poorly in bed, what's there to pass the time: the telly, once it's been brought round to the foot of the bed, facing them; a book, once
// there's one on the bedside table. Without, they ask you: a book soon after they wake; the telly after a while, and grounded, a good while
// later, and warily. One thing at a time. Not now, and not again for a few hours; reminded they're grounded, they take it, and don't ask
// for the telly again while they are. Asleep, or better, and the asking's dropped; awake again, they ask again.)
const ILL_ASK = { book: [15, 1.5], tv: [45, 0.6], tvGrounded: [180, 0.2], up: [20, 0.7] }, ILL_ASK_AGAIN = 3, ILL_REQ = ['illTv', 'illBook', 'illUp'];
const ILL_REQ_OF = { tv: 'illTv', book: 'illBook', up: 'illUp' };
const bedTv = S => S.room.tv === 'bed';
// (up on the sofa, on the mend, the telly's the one on its unit)
const illHas = (S, k) => (k === 'tv' ? (S.ill && S.ill.up ? !bedTv(S) : bedTv(S)) : k === 'reading' ? !!S.room.book : false);
function illAsk(S, hours, t, ev) {
  const mine = p => p.kind === 'request' && ILL_REQ.includes(p.what), I = S.ill;
  if (!I || S.activity.kind !== 'poorly') { if (S.pending.some(mine)) S.pending = S.pending.filter(p => !mine(p)); return; }
  S.pending = S.pending.filter(p => !(mine(p) && (p.what === 'illTv' ? illHas(S, 'tv') : p.what === 'illUp' ? !!I.up : !!S.room.book)));
  // (with you at the telly or a book, or cuddled up, they still ask: what they're asking for waits till after, or comes along)
  if (S.scene || S.bond.status !== 'together' || S.pending.some(p => p.kind === 'request' || p.kind === 'aftercare')) return;
  const grounded = S.flags.groundedUntil > t, no = I.no || {}, again = k => !(t - (no[k] || -1e15) < ILL_ASK_AGAIN * HOUR);
  const what = onTheMend(S, t) && !I.up && again('up') ? 'up' : !S.room.book && again('book') ? 'book' : !illHas(S, 'tv') && again('tv') && !(grounded && no.tvGrounded) ? 'tv' : null; if (!what) return;
  const [after, rate] = ILL_ASK[what === 'tv' && grounded ? 'tvGrounded' : what];
  if (t - S.activity.since < after * MIN) return;
  // (a draw of its own for each step, as for the cream, so that whether they ask leaves the rest of their day as it would have been)
  const r = Rng.create(((S.seed >>> 0) ^ Math.imul(Math.floor(t / STEP), 2246822519)) >>> 0);
  if (!r.chance(1 - Math.exp(-rate * hours))) return;
  const p = { id: uid(S, 'p'), kind: 'request', what: ILL_REQ_OF[what], t, grounded: what === 'tv' && grounded || undefined,
    text: line(S, what === 'book' ? 'askIll_book' : what === 'up' ? 'askIll_up' : grounded ? 'askIll_tvGrounded' : 'askIll_tv', r) };
  S.pending.push(p); ev.push({ t, type: 'request', what: p.what, id: p.id, text: p.text });
}
// (seen to: the telly brought round, or a book from the shelf (o.book) put by the bed. It's looking after them. Asked for, they take it up
// there and then, and would like you with them (join); not asked, it's a lovely surprise, and it waits till they want it. Grounded, the
// telly's yours to give: o.grounding 'lift' ends the grounding, 'pause' holds what's left of it over till they're better. o.no: not now;
// or, grounded, reminded that they are: they take it, disappointed, and with no grudge)
function illHelp(S, what, now, o) {
  advance(S, now, { present: true }); o = o || {};
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (!S.ill) return { ok: false, reason: 'notIll' };
  if (S.activity.kind !== 'poorly') return { ok: false, reason: S.activity.kind };
  if (what === 'tv' ? bedTv(S) && !o.no : false) return { ok: false, reason: 'already' };
  // (o.offered: you asked if they'd like it, and they said yes: as good as asked for)
  const p = S.pending.find(x => x.kind === 'request' && x.what === (what === 'tv' ? 'illTv' : 'illBook')), asked = !!p || !!o.offered, grounded = what === 'tv' && S.flags.groundedUntil > now;
  if (p) S.pending = S.pending.filter(x => x !== p);
  return withRng(S, rng => {
    const I = S.ill;
    if (o.no) {
      I.no = I.no || {};
      if (grounded) { I.no.tvGrounded = true; applyNeeds(S, { fun: -0.02, structure: 0.02 }); spoil(S, -SPOIL.hold.treatNo, now); return { ok: true, no: true, grounded, text: line(S, 'illNo_grounded', rng) }; }
      I.no[what] = now; applyNeeds(S, { fun: -0.02, attention: -0.01 }); return { ok: true, no: true, text: line(S, 'illNo', rng) };
    }
    if (what === 'tv') S.room.tv = 'bed';
    else {
      const b = o.book != null ? o.book : S.room.book ? S.room.book.slot : rng.int(0, BOOKS.length - 1);
      if (!S.room.book || S.room.book.slot !== b) S.room.book = { slot: b, read: 0, of: rng.int(BOOK_MINS[0], BOOK_MINS[1]) };
      S.room.book.at = 'bedside';
    }
    let grounding = null;
    if (grounded) {
      grounding = o.grounding === 'lift' ? 'lift' : 'pause';
      if (grounding === 'pause') S.flags.groundPaused = (S.flags.groundPaused || 0) + (S.flags.groundedUntil - now);
      else spoil(S, SPOIL.give.letGo, now);
      S.flags.groundedUntil = now;
    }
    const nursed = nurse(S, now, what);
    applyNeeds(S, { attention: 0.05, fun: 0.04 }); applyRel(S, asked ? { comfort: 0.01 } : { comfort: 0.01, desire: 0.01 });
    Memory.add(S.memory, now, 'illHelp', { what, asked, grounding }, 0.4);
    const key = grounding ? 'illGot_' + grounding : (asked ? 'illGot_' : 'illSurprise_') + what;
    const out = { ok: true, what, asked, grounded, grounding, nursed, text: line(S, key, rng) };
    // (asked for: they take it up now, and would like you with them; with you at something else already, or cuddled up, it's for after)
    if (asked && (S.focus || S.illCuddle)) out.later = true;
    else if (asked) {
      const k = what === 'tv' ? 'tv' : 'reading', D = PASTIMES[k];
      stopPastime(S, now, null); startPastime(S, k, I.up ? 'sofa' : 'inBed', now, rng.int(D.mins[0], D.mins[1]), rng, null); Object.assign(S.pastime, { ill: true, suggested: true });
      out.started = k; out.join = line(S, what === 'tv' ? 'illJoin_tv' : 'illJoin_book', rng);
    }
    return out;
  });
}
function wake(S, now) {
  advance(S, now, { present: true });
  if (S.bond.status === 'ended') return { ok: false, reason: 'gone' };
  if (!asleep(S)) return { ok: false, reason: 'awake' };
  if (S.activity.nap) return { ok: false, reason: 'nap' };
  const due = usualWake(S); if (now < due) return { ok: false, reason: 'early', at: due };
  return withRng(S, rng => {
    // (woken from a lie-in they'd earned with a late night: groggy and grumbling, and brattier for an hour, as a nap woken too soon)
    const lieIn = !!S.activity.lie && now < S.activity.wakeAt - 10 * MIN;
    const ev = [], tired = S.needs.rest < 0.45; wakeUp(S, now, rng, ev, true);
    if (lieIn && !S.ill) { S.flags.groggyUntil = now + GROGGY; applyNeeds(S, { fun: -0.05 }); }
    Memory.add(S.memory, now, 'woken', { lieIn }, 0.2);
    return { ok: true, ill: !!S.ill, lieIn: lieIn && !S.ill, events: ev, text: line(S, S.ill ? 'ill_woken' : lieIn ? 'woken_lieIn' : tired ? 'woken_tired' : 'woken', rng) };
  });
}
// (a nap, woken gently: rested enough (NAP_WAKE), up and glad of it; woken too soon, groggy and cranky for an hour, a little sore
// with you, and brattier for it. Poorly, they're left to sleep)
const NAP_WAKE = 0.4, GROGGY = HOUR;
const groggy = S => (S.flags.groggyUntil || 0) > S.clock.t;
function wakeNap(S, now) {
  advance(S, now, { present: true });
  if (S.bond.status === 'ended') return { ok: false, reason: 'gone' };
  if (!asleep(S) || !S.activity.nap) return { ok: false, reason: 'notNap' };
  if (S.ill || S.activity.ill) return { ok: false, reason: 'poorly' };
  return withRng(S, rng => {
    const tooSoon = S.needs.rest < NAP_WAKE, ev = [];
    napEnd(S, now, ev);
    if (tooSoon) { S.flags.groggyUntil = now + GROGGY; applyNeeds(S, { fun: -0.05 }); applyRel(S, { resentment: 0.01 }); }
    else { applyNeeds(S, { attention: 0.03 }); applyRel(S, { comfort: 0.002 }); }
    Memory.add(S.memory, now, 'napWoken', { groggy: tooSoon }, 0.15);
    return { ok: true, groggy: tooSoon, text: line(S, tooSoon ? 'nap_wokenGroggy' : 'nap_woken', rng) };
  });
}
function tuckIn(S, now, o) {
  advance(S, now, { present: true });
  const T = S.flags.tuck, reading = !!(o && o.reading) && readingInBed(S);
  if (!asleep(S) || S.activity.nap || !T || T.done || now > T.until) return { ok: false, reason: 'notNow' };
  return withRng(S, rng => {
    T.done = true; S.flags.tuckStreak = (S.flags.tuckStreak || 0) + 1;
    // (on the handheld under the covers: the glow gives them away. Against the rule, that's it broken in front of you; without, just switched off)
    let screen = null;
    if (T.screen) {
      T.screen = false;
      const sr = T.rule && ruleById(S, T.rule);
      if (sr) { const b = breach(S, rng, sr, 'caught', now); b.knownAt = now; screen = { breach: b.id, say: youLine(S, 'tuck_screenRule'), text: line(S, 'tuck_screenCaught', rng) }; }
      else screen = { say: youLine(S, 'tuck_screen'), text: line(S, 'tuck_screenOff', rng) };
    }
    // (o.reading: tucked in with their book still open, the lamp on, for you to sit with them while they read)
    if (!reading) stopPastime(S, now);
    applyNeeds(S, { attention: 0.1, structure: 0.02 }); applyRel(S, { comfort: 0.005 });
    // (tucked in, they sleep soundly: up at their time, not after)
    S.activity.wakeAt = tuckedWake(S);
    const nursed = nurse(S, now, 'tucked');
    Memory.add(S.memory, now, 'tucked', {}, 0.25);
    const bid = !reading && !screen ? tuckBid(S, now, rng) : null;
    return { ok: true, streak: S.flags.tuckStreak, nursed, lateChore: T.lateChore || null, reading, screen, bid, text: bid || line(S, S.ill ? 'goodnight_ill' : reading ? 'goodnight_read' : 'goodnight', rng) };
  });
}
// (reading in bed, tucked in already: the book down, the lamp off, and sleep)
function bookDown(S, now) {
  advance(S, now, { present: true });
  if (!readingInBed(S) || S.focus) return { ok: false, reason: 'notNow' };
  return withRng(S, rng => { stopPastime(S, now); return { ok: true, text: line(S, 'goodnight', rng) }; });
}

// ── A kiss, in passing ──
// Tap them, and A kiss: on the forehead, the cheek, or the lips, as their terms allow (one each, not a cuddle). A little attention and
// warmth, as a kiss in a cuddle gives and half as much again; a few in an hour count for less each, and past five, for nothing (they
// laugh). On the lips, hurt with you, they turn their cheek to it, as in a cuddle. Sulking: the forehead or the cheek gets through, and the
// sulk's half as long; the lips, they turn away from. Asleep (for the night, or a nap): the forehead only, and they don't wake; a little,
// once a night. Warm and fond, now and then they kiss you back, or nuzzle in.
const KISS_TAP = 1.5, KISS_HOUR = 5;
// (where a kiss could be now: 'awake', 'asleep' (the forehead only), or null)
function canKiss(S, now) {
  if (S.bond.status !== 'together' || S.clock.away || isOut(S) || S.ill) return null;
  if (!Sub.allows(S.sub, 'kiss')) return null;
  if (S.scene || S.cuddle || S.snap || S.puzzle || S.race || S.illCuddle) return null;
  if (S.activity.kind === 'asleep' && !readingInBed(S)) return Sub.allows(S.sub, 'kiss', 'forehead') && !(S.flags.tuck && !S.flags.tuck.done && !S.activity.nap && now <= S.flags.tuck.until) ? 'asleep' : null;
  return S.activity.kind === 'idle' || readingInBed(S) ? 'awake' : null;
}
function kiss(S, where, now) {
  if (!KISS[where]) throw new Error('No such kiss: ' + where);
  advance(S, now, { present: true });
  if (!Sub.allows(S.sub, 'kiss', where)) return { ok: false, reason: 'terms' };
  const can = canKiss(S, now);
  if (!can) return { ok: false, reason: 'notNow' };
  if (can === 'asleep' && where !== 'forehead') return { ok: false, reason: 'asleep' };
  return withRng(S, rng => {
    const F = S.flags, out = { ok: true, where, asleep: can === 'asleep' };
    F.kissed = (F.kissed || []).filter(t => now - t < HOUR);
    const n = F.kissed.length, k = 1 / (1 + n); F.kissed.push(now);
    if (out.asleep) {
      if (!(F.sleepKiss && now - F.sleepKiss < 10 * HOUR)) applyRel(S, { comfort: 0.003 });
      F.sleepKiss = now; out.kissed = 'forehead'; out.text = line(S, 'kiss_asleep', rng); out.expr = 'sleepy';
      return out;
    }
    const sulk = sulking(S), cool = feeling(S) !== 'warm' || S.rel.resentment >= 0.2;
    if (where === 'lips' && sulk) { out.refused = true; out.text = line(S, 'kiss_sulkLips', rng); out.expr = 'sulk'; return out; }
    let w = where; if (w === 'lips' && cool) { w = 'cheek'; out.turned = true; }
    out.kissed = w;
    if (n >= KISS_HOUR) { out.lots = true; out.text = line(S, 'kiss_lots', rng); out.expr = 'happy'; return out; }
    const D = KISS[w];
    applyNeeds(S, { attention: D.attention * KISS_TAP * k }); applyRel(S, { comfort: (D.comfort || 0) * KISS_TAP * k, desire: (D.desire || 0) * KISS_TAP * k });
    if (sulk) { F.sulkUntil = now + Math.max(0, F.sulkUntil - now) / 2; out.softened = true; out.text = line(S, 'kiss_sulk', rng); out.expr = 'pout'; return out; }
    if (w === 'lips' && !F.firstKiss) { F.firstKiss = now; Memory.add(S.memory, now, 'firstKiss', { passing: true }, 0.6); out.first = true; }
    if (!cool && !out.turned && !out.first && S.rel.resentment < 0.2 && rng.chance(c01(0.1 + 0.4 * fondness(S)) * k)) out.back = w === 'forehead' ? 'nuzzle' : w;
    out.text = line(S, out.turned ? 'kiss_turnCheek' : out.first ? 'kiss_lipsFirst' : out.back ? 'kiss_back_' + out.back : 'kiss_' + w + (cool ? 'Cool' : ''), rng);
    out.expr = out.turned ? 'shy' : cool ? 'soft' : out.back ? 'content' : w === 'lips' ? 'tender' : w === 'cheek' ? 'shy' : 'soft';
    return out;
  });
}
// ── An early night, kindly: worn out in the evening, and you suggest they turn in. Not a consequence: nothing's owed, and going before the
// rule's time keeps it. Glad of it, mostly; at something of their own, they finish it first (ten minutes or so); sulking, they go, without
// good grace. Then it's bed as any night: the lamp off, and yours to tuck them in. ──
const EARLY_REST = 0.3, EARLY_FROM = 18 * 60;
function canEarlyNight(S, t) {
  if (S.bond.status !== 'together' || S.clock.away || S.ill || S.scene || S.focus || S.snap || S.puzzle || S.race || S.cuddle) return false;
  if (S.activity.kind !== 'idle' || S.needs.rest >= EARLY_REST || S.flags.bedSoon != null) return false;
  const e = eveMin(localMin(t, S.clock.tz));
  return e >= eveMin(EARLY_FROM) && e < eveMin(intendedBed(S, t));
}
function earlyTurnIn(S, t, rng, ev) {
  const rule = ruleOfType(S, 'bedtime');
  if (rule) kept(S, rule, t, ev);
  goToSleep(S, t, rng); ev.push({ t, type: 'bed', early: true });
}
// ── An early night as a consequence, its time already come (o.hours early of their bedtime, this evening) ──
function earlyDue(S, o, now) {
  const bed = Rules.minutesOf(ruleOfType(S, 'bedtime') ? ruleOfType(S, 'bedtime').params.time : S.schedule.bed);
  const e = eveMin(localMin(now, S.clock.tz));
  return e >= eveMin(EARLY_FROM) && e >= eveMin((bed - 60 * (o.hours || 1) + 1440) % 1440);
}
// (bed, now: answered as being told to is (answerOf), by their mood and their manner. They go, or go with attitude (the manners rule, if
// there is one); "five more minutes", and they go in a few, unless you say now (bedLater); or they refuse to your face, which is bratting,
// and Rules.TOLD broken there and then. No half of it, and no deal. Its shape is a told chore's, for js/ui/app.js's answer)
function toldBed(S, now, rng) {
  let a = ANSWERS.includes(S.flags.nextAnswer) ? S.flags.nextAnswer : answerOf(S, rng, true);
  S.flags.nextAnswer = null; if (a === 'half' || a === 'bargain' || a === 'deal') a = 'later';
  const out = { ok: true, what: 'sleep', answer: a }, fills = { thing: THING.sleep, Thing: 'Bed', want: S.sub.prefs.pastime || 'a film' };
  if (a === 'does' || a === 'attitude') {
    doChore(S, 'sleep', false, rng); out.did = true; Memory.add(S.memory, now, 'didAsked', { what: 'sleep' }, 0.25);
    applyNeeds(S, { structure: 0.02 }); spoil(S, -SPOIL.hold.told, now);
    out.text = line(S, a === 'attitude' ? 'tell_attitude' : 'tell_does_sleep', rng, { fills });
    if (a === 'attitude') { const m = ruleOfType(S, 'manners'); if (m) { const b = breach(S, rng, m, 'caught', now, { deliberate: true }); b.knownAt = now; out.breach = b.id; } }
  } else if (a === 'later') {
    S.flags.bedSoon = now + rng.int(5, 15) * MIN; out.until = S.flags.bedSoon;
    out.text = line(S, 'tell_later_sleep', rng, { fills });
  } else {
    const b = breach(S, rng, Rules.TOLD, 'caught', now, { deliberate: true, what: 'sleep' }); b.knownAt = now;
    const p = { id: uid(S, 'p'), kind: 'brat', act: 'deliberate', t: now, seen: now, breach: b.id, rule: Rules.TOLD.id, chore: 'sleep', text: line(S, 'tell_refuse_sleep', rng, { fills }) };
    S.pending.push(p); Memory.add(S.memory, now, 'brat', { act: 'deliberate' }, 0.35); out.brat = p.id; out.text = p.text;
  }
  return out;
}
function earlyNight(S, now) {
  advance(S, now, { present: true });
  if (!canEarlyNight(S, now)) return { ok: false, reason: S.activity.kind === 'idle' ? 'notTired' : S.activity.kind };
  return withRng(S, rng => {
    const sulk = sulking(S), P = S.pastime, soon = !sulk && P && P.at !== 'inBed' && S.needs.rest > 0.12 && rng.chance(0.45);
    const ev = [], out = { ok: true, answer: sulk ? 'sulk' : soon ? 'soon' : 'yes' };
    if (!sulk) { applyNeeds(S, { attention: 0.06, structure: 0.02 }); applyRel(S, { comfort: 0.005 }); }
    Memory.add(S.memory, now, 'earlyNight', { answer: out.answer }, 0.2);
    out.text = line(S, sulk ? 'early_sulk' : soon ? 'early_soon' : 'early_yes', rng);
    if (soon) { S.flags.bedSoon = now + rng.int(8, 15) * MIN; out.until = S.flags.bedSoon; }
    else earlyTurnIn(S, now, rng, ev);
    out.events = ev;
    return out;
  });
}
// ── Talking it over: their day, and anything they need to tell you ──
// "How's your day been?": three hours apart, up and free, not sulking or poorly. It's talking, so it's attention, as a talk is. They run
// through what they've done (only what's true and to their credit: what they've let slip isn't in it), then what's still to do today: a
// rule yet to come due (the room by its time, the washing-up, a shower), what they said they'd do, the bed, the plant. Asked if there's
// anything they need to tell you (confide), each thing you haven't found out gets a chance of being owned up to, likelier than owning up
// unprompted; said there's nothing, it stays said. Owned up when asked, it's less serious (Discipline.severity), and they trust you a
// little more for hearing it. Said nothing, and it's found for certain, that's a lie as well (find); never found, the lie worked (gotAway).
// Tucked in at bedtime, the same question, likelier still, and more so the more nights running you've tucked them in; and something
// they said nothing about earlier can come out then (half as likely), and isn't held against them as a lie.
// Still to do, you can tell them to do it now (a told chore: the shower's one too) or to make sure they do (remindDay: reminded of a rule
// today, they can't forget it, only choose not to; reminded of a shower, they can still have it in time).
const DAY_TALK_GAP = 3 * HOUR, TALK_WINDOW = 15 * MIN;
function freshDay(t) { return { since: t, washed: null, meals: 0, fended: 0, did: [], played: [], chores: [], nap: false }; }
function today(S) { if (!S.today) S.today = freshDay(S.clock.t); return S.today; }
function noteDid(S, what) { const T = today(S); if (!T.did.includes(what)) T.did.push(what); }
function noteChore(S, what, withYou) { const T = today(S), c = T.chores.find(x => x.what === what); if (c) { if (withYou) c.with = true; } else T.chores.push({ what, with: !!withYou }); }
const reminded = (S, what, day) => !!(S.flags.reminded && S.flags.reminded[what] === day);
// (a few hours on from the last time you asked, or from when you met: there's a day to talk about)
function canDayTalk(S, t) {
  const D = S.flags.dayTalk;
  return S.bond.status === 'together' && S.activity.kind === 'idle' && !sulking(S) && !S.ill && !S.scene && t - (D ? D.at : S.created) >= DAY_TALK_GAP;
}
// (a time as they'd say it: nine, half seven, quarter to ten)
const NUMS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function spoken(hhmm) {
  const m = Rules.minutesOf(hhmm), h = Math.floor(m / 60), mm = m % 60;
  if (m === 0) return 'midnight'; if (m === 720) return 'midday';
  return mm === 0 ? NUMS[h % 12] : mm === 30 ? 'half ' + NUMS[h % 12] : mm === 15 ? 'quarter past ' + NUMS[h % 12] : mm === 45 ? 'quarter to ' + NUMS[(h + 1) % 12]
    : `${h % 12 || 12}:${String(mm).padStart(2, '0')}`;
}
const SAID = {
  wash: { morning: 'I had a shower first thing', evening: 'I had a wash', told: 'I had my shower', bath: 'You ran me a bath' },
  chore: { bed: ['I made the bed', 'I made the bed'], dishes: ['I did the washing-up', 'We did the washing-up'], tidy: ['I tidied up', 'We tidied up'], plant: ['I watered the plant', 'I watered the plant'] },
  did: { reading: 'I read for a bit', tv: 'I watched some telly', games: 'I played on the computer', cards: 'I played patience', drawing: 'I did some drawing', puzzle: 'I did some of the jigsaw' },
  played: { cards: 'We played cards', drawing: 'You sat with me while I drew', 'a film': 'We watched a film', 'a puzzle': 'We did a puzzle', 'video games': 'We played video games', 'a board game': 'We played a board game' },
  told: { tidy: 'I said I’d tidy up', dishes: 'I said I’d do the washing-up', bed: 'I said I’d make the bed', plant: 'I said I’d water the plant', shower: 'I said I’d have a shower' },
};
const chunk = (xs, n) => { const out = []; for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n).join(' ')); return out; };
function doneToday(S, now) {
  const T = today(S), out = [];
  if (T.work) out.push('I went to work');
  if (T.washed) out.push(SAID.wash[T.washed]);
  for (const c of T.chores) out.push(SAID.chore[c.what][c.with ? 1 : 0]);
  if (T.meals) out.push(T.meals === 1 ? 'You made me a meal' : `You made me ${NUMS[Math.min(T.meals, 11)]} meals`);
  if (T.fended) out.push('I got myself something from the fridge');
  for (const p of T.played) out.push(SAID.played[p] || 'We played something together');
  for (const d of T.did) out.push(SAID.did[d]);
  if (T.nap) out.push('I had a nap');
  out.splice(6);
  if (!out.length) out.push(now - T.since < 45 * MIN ? 'I’ve only just got up' : 'Not much, really. It’s been quiet');
  return out.map(x => x + '.');
}
function stillToDo(S, now) {
  const m = localMin(now, S.clock.tz), day = dayOf(now, S.clock.tz), out = [];
  // (a rule still to come due today: its time, and the grace it allows, within the next seventeen hours)
  const due = r => { if (!r) return null; let d = (Rules.minutesOf(r.params.time) + Rules.grace(r)) % 1440 - m; if (d <= 0) d += 1440; return d < 17 * 60 ? r : null; };
  for (const x of S.told || []) out.push({ what: x.what, tell: x.what, remind: x.what === 'plant' ? 'plant' : null, text: SAID.told[x.what] + '.' });
  const has = w => out.some(x => x.what === w);
  const tidy = due(ruleOfType(S, 'tidy')), dishes = due(ruleOfType(S, 'chores')), shower = due(ruleOfType(S, 'shower'));
  if (S.flags.bedBy && S.room.bed !== 'made' && ruleOfType(S, 'bed') && !has('bed')) out.push({ what: 'bed', tell: 'bed', remind: null, text: 'I still need to make the bed.' });
  if (tidy && S.room.mess >= 0.35 && !has('tidy')) out.push({ what: 'tidy', tell: 'tidy', remind: 'tidy', text: `The room needs tidying by ${spoken(tidy.params.time)}.` });
  if (dishes && S.room.dishes > 0 && !has('dishes')) out.push({ what: 'dishes', tell: 'dishes', remind: 'dishes', text: `The washing-up’s still to do, by ${spoken(dishes.params.time)}.` });
  if (shower && S.flags.washedDay !== day && !has('shower')) out.push({ what: 'shower', tell: 'shower', remind: 'shower', text: `I haven’t had my shower yet. That’s by ${spoken(shower.params.time)}.` });
  const P = S.room.plant;
  if (!P.dead && P.water < 0.34 && !has('plant')) out.push({ what: 'plant', tell: 'plant', remind: 'plant', text: 'The plant looks thirsty.' });
  return out;
}
function dayTalk(S, now) {
  advance(S, now, { present: true });
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (busy(S)) return { ok: false, reason: S.activity.kind };
  if (S.ill) return { ok: false, reason: 'poorly' };
  if (!canDayTalk(S, now)) return { ok: false, reason: sulking(S) ? 'sulking' : 'soon', at: S.flags.dayTalk ? S.flags.dayTalk.at + DAY_TALK_GAP : null };
  return withRng(S, rng => {
    S.flags.dayTalk = { at: now, asked: false };
    const since = S.last.talk != null ? (now - S.last.talk) / HOUR : Infinity;
    applyNeeds(S, Needs.CARE.talk.gives, Needs.effect('talk', since)); S.last.talk = now;
    Memory.add(S.memory, now, 'dayTalk', {}, 0.2);
    const mood = Needs.mood(S.needs), todo = stillToDo(S, now);
    return { ok: true, opener: line(S, mood > 0.6 ? 'day_good' : mood < 0.35 ? 'day_bad' : 'day_okay', rng), done: chunk(doneToday(S, now), 3), todo, todoText: chunk(todo.map(x => x.text), 2) };
  });
}
function confide(S, now, o) {
  advance(S, now, { present: true });
  const bedtime = !!(o && o.bedtime), D = S.flags.dayTalk, T = S.flags.tuck;
  if (bedtime ? !(T && T.done && !T.asked && asleep(S)) : !(D && !D.asked && now - D.at <= TALK_WINDOW)) return { ok: false, reason: 'notNow' };
  if (bedtime) T.asked = true; else D.asked = true;
  return withRng(S, rng => {
    // (cuddled up, it comes out more easily: more so the more settled they are)
    const lap = !!(o && o.lap) && S.cuddle, h = honesty(S), p = bedtime ? h + 0.15 + 0.02 * Math.min(7, S.flags.tuckStreak || 0) : h + (lap ? 0.25 + 0.1 * ((S.cuddle.mood && S.cuddle.mood.comfort) || 0) : 0.1), owned = [];
    for (const b of S.breaches.filter(x => x.status === 'unknown')) {
      const before = !!b.denied; if (before && !bedtime) continue;
      if (!rng.chance(clamp(before ? p / 2 : p, 0.05, 0.95))) { b.denied = true; continue; }
      b.status = 'known'; b.how = 'owned'; b.ownedAsked = true; b.knownAt = now; b.denied = false;
      S.evidence = S.evidence.filter(e => e.breach !== b.id); b.evidence = null;
      Memory.add(S.memory, now, 'ownedAsked', { rule: b.rule }, 0.5);
      const older = dayOf(b.t, S.clock.tz) < dayOf(now, S.clock.tz);
      owned.push({ breach: b.id, rule: b.rule, text: line(S, before ? 'confess_earlier' : older ? 'confess_yesterday' : 'confess', rng, { rule: saidOf(S, b) }) });
    }
    if (owned.length) applyRel(S, { comfort: Math.min(0.02, 0.01 * owned.length) });
    return { ok: true, owned, text: owned.length ? null : line(S, bedtime ? 'night_nothing' : 'day_nothing', rng) };
  });
}
function remindDay(S, whats, now) {
  advance(S, now, { present: true });
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S) || busy(S)) return { ok: false, reason: asleep(S) ? 'asleep' : S.activity.kind };
  const day = dayOf(now, S.clock.tz);
  return withRng(S, rng => {
    for (const w of whats) {
      if (w === 'plant') S.room.plant.reminded = now;
      else if (['tidy', 'dishes', 'shower'].includes(w)) { S.flags.reminded = Object.assign({}, S.flags.reminded, { [w]: day }); if (w === 'dishes') S.flags.remindedDishes = day; thinkAgain(S, w); }
    }
    const sass = rng.chance(clamp(0.3 * S.rel.defiance + 0.4 * Math.max(0, pressure(S) - 0.45), 0, 0.5) * (S.sub.style === 'overt' ? 1.5 : 1));
    const out = { ok: true, sass, text: line(S, sass ? 'remind_daySass' : 'remind_day', rng) };
    if (sass) { const m = ruleOfType(S, 'manners'); if (m) { const b = breach(S, rng, m, 'caught', now, { deliberate: true }); b.knownAt = now; out.breach = b.id; } }
    return out;
  });
}
// ── Chores: the bed, the plant, the washing-up, the mess; and what you've asked of them ──
// Left to themselves they keep up, after a fashion. The bed: made within half an hour of getting up, if there's a rule for it, as the rule
// decides (made badly, the duvet thrown over, it isn't made); without one, as tidy as they are. The plant: three days to dry out, then
// it droops, yellows and dies over four more; they water it as the soil dries (the tidy before it's dry), as tidy as they are and
// far more as settled (structure, squared: a plant let die says things have gone slack), more as it droops, and more for a week after
// you've reminded them. The washing-up: a meal's worth in the sink
// for every meal, yours or theirs; they wash up as they go, and tidy, as tidy as they are, and more with a rule for it (as far as they
// mean to keep it); the rule's time is when it's judged. These draw on an Rng of their own, so the rest of the day plays out as it would have.
const BED_MINS = 30, TOLD_MINS = 30, REMIND_DAYS = 7, OWED_HOURS = 6, DISHES_MAX = 12;
// ── How long things take ──
// A meal you give them takes a quarter of an hour or so to eat (MEAL_MINS); one of their own, they cook first: from the fridge, then a
// while at the hob (COOK_MINS), then as long to eat. The plate goes in the sink when they've done. The washing-up takes two minutes a dish (DISH_MINS); tidying, a minute and a half for each thing lying about (TIDY_MINS: over
// to it, picked up, and put away), as many as the room shows, by how messy it is (messItems: up to eight). Under way, the sink empties and
// the floor clears as they go. It plays out as long as it takes, and it isn't interrupted: nothing else is taken up, or given, till it's done
// (busy). Done late in the evening, past their time, they turn in after; at something you told them to do, they just go to bed, and it
// isn't held against them, past the rule's time or not (S.flags.tuck.lateChore: you say so as you tuck them in).
const MEAL_MINS = [15, 25], COOK_MINS = [10, 20], DISH_MINS = 2, TIDY_MINS = 1.5, MESS_N = 8;
const messItems = m => clamp(Math.round(clamp(m || 0, 0, 1) * MESS_N * 1.1 - 1.2), 0, MESS_N), messOf = k => (k <= 0 ? 0.05 : (k + 1.2) / (MESS_N * 1.1));
const choreCount = (S, what) => (what === 'dishes' ? S.room.dishes || 0 : messItems(S.room.mess));
const choreMins = (S, what, half) => { const n = choreCount(S, what); return Math.max(1, half ? Math.ceil(n / 2) : n) * (what === 'dishes' ? DISH_MINS : TIDY_MINS); };
// (cook: minutes at the hob first, for a meal of their own; cooked: when it's on the table; food: what it is)
function startMeal(S, t, mins, own, cook, food) {
  stopPastime(S, t); const c = t + (cook || 0) * MIN;
  S.activity = { kind: 'eating', since: t, until: c + mins * MIN, own: !!own, cooked: c, food: food || null };
}
// ── What's for breakfast ──
// Meals come in three kinds, by the time of day: breakfast in the morning, a proper meal in the evening, something light at lunch or late
// (mealKind). They have a favourite of each, found out one at a time (FAV_KEY, in what you know). A dish fills them by its own measure, and
// takes its own time to eat, and to cook, when it's their own (js/sub.js's DISHES). What it does for them, lightly: something good for them
// keeps them well (less run down, so less likely to wake with a cold); comfort food is a treat, and a little fun, but a run of it (diet,
// over the last few meals) leaves them run down, and a heavy meal leaves them sleepy. They don't lecture: after a run of it, they might
// say they could do with something green. Full up, they turn down a heavy one. Their own meals, hungry, are what suits the time and
// doesn't take long (nothing that's an hour at the hob), their favourite as often as not; late for work, the quickest, on the go.
const FAV_KEY = { breakfast: 'foodBreakfast', main: 'foodMain', light: 'foodLight' }, OWN_COOK_MAX = 45;
const mealKind = m => (m >= 5 * 60 && m < 11 * 60 ? 'breakfast' : m >= 16.5 * 60 && m < 21 * 60 ? 'main' : 'light');
const mealNow = (S, t) => mealKind(localMin(t, S.clock.tz));
// (their favourites: an older save's one favourite kept as its kind's, and what you'd found out of it)
function tastes(S) {
  const P = S.sub.prefs, K = S.memory.known;
  if (!P.foods || Sub.MEAL_KINDS.some(k => !Sub.dish(P.foods[k]))) {
    P.foods = Sub.favFoods(P, S.seed);
    const d = Sub.dish(K.food); if (d && P.foods[d.kind] === K.food && !K[FAV_KEY[d.kind]]) { K[FAV_KEY[d.kind]] = K.food; K[FAV_KEY[d.kind] + 'At'] = K.foodAt; }
  }
  return P.foods;
}
const eatMins = (D, rng) => (D ? rng.int(Math.round(D.eat * 0.9), Math.round(D.eat * 1.2)) : rng.int(MEAL_MINS[0], MEAL_MINS[1]));
const cookMins = (D, rng) => (D ? rng.int(Math.max(2, Math.round(D.cook * 0.9)), Math.round(D.cook * 1.25)) : rng.int(COOK_MINS[0], COOK_MINS[1]));
// (what they make themselves: k, the kind; quick, the quickest of it)
function ownDish(S, kind, rng, quick) {
  const list = Sub.DISHES.filter(d => d.kind === kind && d.cook <= OWN_COOK_MAX);
  if (quick) return list.reduce((a, b) => (b.cook < a.cook ? b : a));
  const fav = Sub.dish(tastes(S)[kind]);
  if (fav && fav.cook <= OWN_COOK_MAX && rng.chance(0.4)) return fav;
  const lazy = 1 + clamp(0.6 - S.needs.rest, 0, 0.6) * 2;
  return rng.weighted(list.map(d => [d, Math.exp(-lazy * d.cook / 25)]));
}
// (eaten: what it does for them, at k of its full effect)
function ate(S, D, k) {
  if (!D) return;
  const F = S.flags; F.diet = r3((F.diet || 0) * 0.7 + D.good * 0.3);
  if (D.good > 0) F.rundown = Math.max(0, (F.rundown || 0) - 0.5 * k);
  if (D.good < 0) { applyNeeds(S, { fun: 0.04 * k }); F.rundown = (F.rundown || 0) + (F.diet <= -0.4 ? 1 : 0.5) * k; }
  if (D.fill >= 0.7) applyNeeds(S, { rest: -0.03 * k });
}
function finishMeal(S, t, present, rng, ev) {
  const A = S.activity; S.room.dishes = Math.min(DISHES_MAX, (S.room.dishes || 0) + 1);
  doneWith(S, t, present, rng, ev, null); ev.push({ t, type: 'ate', own: !!A.own });
}
// (o: { told, half, rule }; a chore of their own for a rule (o.rule) can run into its time)
function startChore(S, what, t, o, ev) {
  stopPastime(S, t);
  const n = choreCount(S, what), goal = o.half ? Math.ceil(n / 2) : n, per = what === 'dishes' ? DISH_MINS : TIDY_MINS;
  S.activity = { kind: 'chore', what, since: t, until: t + Math.max(1, goal) * per * MIN, n0: n, goal, per, told: !!o.told, half: !!o.half, rule: o.rule || null, keep: !!o.keep, late: null, upLate: !!o.upLate };
  if (ev) ev.push({ t, type: 'choreStart', what, told: !!o.told });
}
// (as it goes: the sink emptying a dish at a time, the floor clearing a thing at a time)
function choreProgress(S, t) {
  const A = S.activity, R = S.room, done = Math.min(A.goal, Math.floor((Math.min(t, A.until) - A.since) / (A.per * MIN) + 1e-9));
  if (A.what === 'dishes') R.dishes = Math.max(0, A.n0 - done); else R.mess = Math.min(R.mess, messOf(A.n0 - done));
  return done;
}
function choreStep(S, t, present, rng, ev) { choreProgress(S, t); if (t >= S.activity.until) finishChore(S, t, present, rng, ev); }
function finishChore(S, t, present, rng, ev) {
  const A = S.activity, R = S.room, what = A.what;
  if (what === 'dishes') R.dishes = A.half ? Math.max(0, A.n0 - A.goal) : 0; else R.mess = A.half ? Math.min(R.mess, messOf(A.n0 - A.goal)) : 0.05;
  if (!A.half) noteChore(S, what);
  if (A.told) {
    Memory.add(S.memory, t, 'didAsked', { what }, 0.2); ev.push({ t, type: 'didAsked', what, half: A.half });
    if (A.half) { const b = leaveEvidence(S, rng, Rules.TOLD, t, { what }); ev.push({ t, type: 'breach', rule: Rules.TOLD.id, how: 'evidence', breach: b.id }); }
  } else ev.push({ t, type: what === 'dishes' ? 'washedUp' : 'tidied' });
  // (carried on past the rule's time to finish it: done, but late. Seen at it, you know; not, it's theirs to own up to)
  // (meaning to keep the rule, and kept from it at its time: seen to once they were free, it's kept)
  const owed = A.keep && S.rules.find(r => r.id === A.rule); if (owed) kept(S, owed, t, ev);
  const rule = A.late && S.rules.find(r => r.id === A.late);
  if (rule) { const b = breach(S, rng, rule, present ? 'caught' : 'hidden', t, { late: true }); if (present) b.knownAt = t; ev.push({ t, type: 'breach', rule: rule.id, breach: b.id, late: true }); }
  doneWith(S, t, present, rng, ev, A);
}
// (stopped where it is, as the rule's time comes: what's done stays done, and what's left is the proof)
function leaveChore(S, t) { choreProgress(S, t); S.activity = { kind: 'idle', since: t }; }
// (a meal or a chore done: free again. Late in the evening, past their time, they turn in: told to do it, straight to bed, and it isn't held
// against them; past the rule's time, as when they're still up for nothing of their own doing; otherwise, as they would at their time)
function doneWith(S, t, present, rng, ev, A) {
  S.activity = { kind: 'idle', since: t };
  const m = localMin(t, S.clock.tz), bed = intendedBed(S, t), dl = bedDeadline(S), w = eveMin(wakeMin(S)), e = eveMin(m);
  if (!(e > eveMin(bed) && (w <= eveMin(bed) || e < w)) || S.bond.status !== 'together') return;
  const rule = ruleOfType(S, 'bedtime'), given = A && (A.told || (A.kind === 'eating' && !A.own)), late = () => { ev.push({ t, type: 'bed', late: true }); readInBed(S, t); };
  // (at what you gave them: no rule kept or broken. Told to do it, past the rule's time (and not up late of their own doing already), you
  // say so as you tuck them in)
  if (given) { goToSleep(S, t, rng); if (A.told && rule && !A.upLate && e > eveMin(Rules.minutesOf(rule.params.time))) S.flags.tuck.lateChore = A.what; late(); }
  // (at something of their own, past the rule's time and its grace: kept from bed till now, it's decided now (bedtime), as with you)
  else if (pastBed(m, bed, dl, wakeMin(S))) {
    const meaning = S.flags.stayingUp != null && t - S.flags.stayingUp < 6 * HOUR;
    if (dl != null && !(A && A.upLate)) bedtime(S, t, present, rng, ev, meaning); else { goToSleep(S, t, rng); late(); }
  }
  else turnIn(S, t, present, rng, ev);
}
// (a chore's rule, meaning to keep it: they start in time to have it done by then, give or take. When, from how much there is to do and how
// conscientious they are, settled as they make up their minds (lead, minutes to spare: a careless sub can leave it too late). Free, they
// put down what they're at for it, sulking or not; not free, it waits till they are.)
function leadOf(S, rng) { return rng.int(0, 30) + Math.round(20 * (conscientious(S) - 0.5)); }
function chorePlan(S, t, rng, ev) {
  if (S.activity.kind !== 'idle' || S.scene || S.focus || S.snap || S.puzzle || S.race || S.cuddle || S.ill || S.bond.status !== 'together' || S.pending.some(p => p.kind === 'aftercare')) return;
  for (const type of ['chores', 'tidy']) {
    const rule = ruleOfType(S, type), what = type === 'tidy' ? 'tidy' : 'dishes'; if (!rule) continue;
    if (what === 'dishes' ? !S.room.dishes : S.room.mess < 0.35) continue;
    if ((S.told || []).some(x => x.what === what) || owing(S, type, what) || !intends(S, rule, t, rng)) continue;
    const I = S.flags.intent[type]; if (I.lead == null) I.lead = leadOf(S, rng);
    // (in the step it falls in: not left till the next)
    if (t + STEP > I.due - (choreMins(S, what) + I.lead) * MIN && t < I.due) { startChore(S, what, t, { rule: rule.id }, ev); return; }
  }
}
// (its time come, and they're at it: carry on and go over, or leave it there. Conscientious, compliant, rested, or with you watching, they
// see it through)
function goesOver(S, present, rng) {
  const R = S.rel;
  return rng.chance(clamp(0.35 + 0.35 * (R.compliance || 0) + 0.3 * conscientious(S) - 0.4 * R.defiance - 0.25 * (1 - S.needs.rest) + (present ? 0.15 : 0), 0.1, 0.95));
}
const tidyOf = S => (S.sub.traits.tidy == null ? 0.5 : S.sub.traits.tidy);
function choreRng(S, fn) { const r = Rng.create(1); r.state = S.choreRng || (S.seed ^ 0x68e31da4); try { return fn(r); } finally { S.choreRng = r.state; } }
function freshPlant() { return { water: 1, health: 1, dead: 0, reminded: 0 }; }
function chores(S, t, hours, present, ev) {
  const R = S.room, awake = !asleep(S) && S.activity.kind !== 'upLate' && !isOut(S);
  choreRng(S, rng => {
    // (the bed: made when they meant to, once they're free, and with a rule, by the half hour after they're up at the latest)
    if (S.flags.bedBy) {
      const P = S.flags.bedPlan || (S.flags.bedPlan = planBed(S, rng));
      if (t >= P.at && !S.scene && !asleep(S) && !isOut(S) && (atLooseEnd(S, t) || t >= S.flags.bedBy)) { S.flags.bedBy = null; S.flags.bedPlan = null; makeBed(S, t, rng, ev, P.make); }
    }
    plantStep(S, t, hours, awake, rng, ev);
    chorePlan(S, t, rng, ev);
    const CD = S.flags.choreDue;
    if (CD && S.activity.kind === 'idle' && !S.scene && !S.focus && !S.snap && !S.puzzle && !S.race && !S.cuddle && !S.ill && S.bond.status === 'together') {
      for (const w of Object.keys(CD)) {
        const x = CD[w]; delete CD[w];
        if (t - x.t > 12 * HOUR || choreDone(S, w)) continue;
        startChore(S, w, t, { rule: x.rule, keep: true }, ev); break;
      }
    }
    keepUp(S, t, hours, rng, ev);
    toldStep(S, t, hours, rng, ev);
  });
  // (a deal made, for doing what they were asked: not kept by the time they hoped, and they remember it)
  const O = S.flags.owed;
  if (O && t >= O.until) { S.flags.owed = null; applyRel(S, { resentment: 0.03, desire: -0.02 }); Memory.add(S.memory, t, 'dealBroken', { what: O.what }, 0.4); ev.push({ t, type: 'dealBroken', what: O.what }); }
}
// (keeping on top of things as they go: the washing-up and the mess, as tidy as they are. With a rule for it, once a day they make up
// their minds whether they'll keep it (intends): meaning to, they keep on top of it all the more; not, they leave it, and you can see it
// pile up till the rule's time, when it's broken. Its time is when it's judged, not when it's done. Not while what's left is the proof of
// a rule broken and not yet settled, or something you told them to do (that's theirs to do as asked); not while they're bratting, at
// something of their own, or not free.)
const KEEP_MESS = td => 0.12 + 0.3 * (1 - td);
function keepUp(S, t, hours, rng, ev) {
  if (!atLooseEnd(S, t) || S.pastime || S.ill || S.pending.some(p => p.kind === 'brat')) return;
  const R = S.room, td = tidyOf(S), told = w => (S.told || []).some(x => x.what === w);
  // (with a rule: only meaning to keep it, and then twice as readily)
  const mean = type => { const r = ruleOfType(S, type); return !r ? 1 : intends(S, r, t, rng) ? 2 : 0; };
  const n = R.dishes || 0;
  if (n && !told('dishes') && !owing(S, 'chores', 'dishes')) {
    const k = mean('chores');
    if (k && rng.chance(1 - Math.exp(-(0.05 + 0.9 * td * td) * (1 + 0.2 * Math.min(n - 1, 5)) * k * hours))) { startChore(S, 'dishes', t, {}, ev); return; }
  }
  const over = R.mess - KEEP_MESS(td);
  if (over > 0 && !told('tidy') && !owing(S, 'tidy', 'tidy')) {
    const k = mean('tidy');
    if (k && rng.chance(1 - Math.exp(-(0.1 + 0.8 * td) * (1 + 3 * over) * k * hours))) startChore(S, 'tidy', t, {}, ev);
  }
}
// (whether they mean to keep a chore's rule, this time round. Each time it comes round, how they feel about it then, as they'd have
// decided then whether to do it or not (slack), sets how they'll go about it till the next time: kept on top of, or let pile up, and
// broken. The first time, or reminded, they make up their minds there and then.)
const ruleDue = (S, rule, t) => nextAt(t - MIN, S.clock.tz, (Rules.minutesOf(rule.params.time) + Rules.grace(rule)) % 1440);
function slack(S, rule, t) {
  const day = dayOf(t, S.clock.tz), c = ruleCtx(S);
  if (rule.type === 'chores') return Math.min(0.92, Rules.chance(rule, c, { reminded: S.flags.remindedDishes === day }) * (1 + 0.15 * Math.max(0, (S.room.dishes || 0) - 2)));
  return Rules.chance(rule, c, { reminded: reminded(S, rule.type, day) });
}
function intends(S, rule, t, rng) {
  const I = S.flags.intent || (S.flags.intent = {}), due = ruleDue(S, rule, t);
  if (!I[rule.type] || I[rule.type].due !== due) I[rule.type] = { due, keep: !rng.chance(slack(S, rule, t)) };
  return I[rule.type].keep;
}
// (come its time: what they made up their minds to, this time round, or, not yet decided, as they decide now; and how they feel about
// it now sets the next time round)
function meant(S, rule, t, rng) {
  const I = S.flags.intent || (S.flags.intent = {}), x = I[rule.type];
  const broke = x && x.due <= t && t - x.due < DAY ? !x.keep : rng.chance(slack(S, rule, t));
  nextTime(S, rule, t, rng);
  return broke;
}
function nextTime(S, rule, t, rng) { const I = S.flags.intent || (S.flags.intent = {}); I[rule.type] = { due: ruleDue(S, rule, t + 10 * MIN), keep: !rng.chance(slack(S, rule, t)) }; }
const thinkAgain = (S, w) => { if (S.flags.intent) delete S.flags.intent[w === 'dishes' ? 'chores' : w]; };
// (a breach over it not yet settled, of the rule or of doing what you asked: what's left undone is its proof)
const owing = (S, type, what) => S.breaches.some(b => ['unknown', 'known'].includes(b.status) && (b.type === type || (b.rule === Rules.TOLD.id && b.what === what)));
// (as they get up: whether they'll make the bed, and when. With a rule, keeping it, a tidy, mindful sub sees to it in five or ten minutes, a
// careless one nearer the half hour; meaning to let it go, it's left till the half hour's up. Without one, the tidier they are, the likelier
// and the sooner. Made early, it's done before the shower, which waits for it; later, after the shower.)
function planBed(S, rng) {
  const rule = ruleOfType(S, 'bed'), up = S.flags.bedBy - BED_MINS * MIN, at = k => up + 5 * k * MIN;
  let P;
  if (rule) P = !rng.chance(Rules.chance(rule, ruleCtx(S)))
    ? { make: 'made', keep: true, at: at(clamp(1 + Math.round(4 * (1 - conscientious(S))) + rng.int(-1, 1), 1, 5)) }
    : { make: rng.chance(0.3 + 0.4 * (1 - tidyOf(S))) ? 'half' : null, at: S.flags.bedBy };
  else {
    const make = rng.chance(0.2 + 0.6 * tidyOf(S)) ? 'made' : rng.chance(0.4) ? 'half' : null;
    P = { make, at: make ? at(clamp(1 + Math.round(8 * (1 - tidyOf(S))) + rng.int(-1, 1), 1, 9)) : S.flags.bedBy };
  }
  const w = S.flags.washAt;
  if (w && P.make) {
    if (P.at <= up + 15 * MIN) { if (P.at > w - 5 * MIN) S.flags.washAt = P.at + 5 * MIN; }
    else if (P.at < w + 15 * MIN) P.at = w + 15 * MIN;
  }
  return P;
}
function makeBed(S, t, rng, ev, make) {
  const R = S.room, rule = ruleOfType(S, 'bed');
  const ok = rule && !S.flags.bedBroke;
  if (R.bed === 'made') { if (ok) kept(S, rule, t, ev); return; }
  if (make === 'made') { R.bed = 'made'; if (ok) kept(S, rule, t, ev); noteChore(S, 'bed'); ev.push({ t, type: 'madeBed' }); return; }
  if (make === 'half') { R.bed = 'half'; ev.push({ t, type: 'madeBed', half: true }); }
  if (ok) { const b = leaveEvidence(S, rng, rule, t, { what: R.bed }); ev.push({ t, type: 'breach', rule: rule.id, how: 'evidence', breach: b.id }); }
}
// (not rounded: a step's change is smaller than the rounding)
// (with a rule for it: once the soil's this dry, whether they mean to see to it this time is settled, once; meaning to, they do, well
// before it's bone dry. Bone dry, it's broken, once, till it's watered again)
const PLANT_DUE = 0.4;
function plantStep(S, t, hours, awake, rng, ev) {
  const P = S.room.plant; if (!P || P.dead) return;
  if (P.water >= PLANT_DUE) { P.keep = null; P.broke = false; }
  P.water = c01(P.water - hours / 72);
  P.health = c01(P.health + (P.water > 0 ? 0.15 : -0.25) * hours / 24);
  const reminded = !!P.reminded && t - P.reminded < REMIND_DAYS * DAY, rule = ruleOfType(S, 'plant');
  if (rule && P.keep == null && P.water < PLANT_DUE) P.keep = !rng.chance(Rules.chance(rule, ruleCtx(S)));
  const keeping = !!(rule && P.keep);
  if (awake && atLooseEnd(S, t) && (P.water < 0.2 + 0.3 * tidyOf(S) || (keeping && P.water < PLANT_DUE))) {
    const st = S.needs.structure, rate = keeping ? 0.6 : (0.05 + 0.1 * tidyOf(S)) * (0.1 + 0.9 * st ** 1.5) * (1 + 3 * (1 - P.health)) * (reminded ? 2.5 : 1);
    if (rng.chance(1 - Math.exp(-rate * hours))) {
      P.water = 1; noteChore(S, 'plant'); ev.push({ t, type: 'watered' });
      if (rule && !P.broke) kept(S, rule, t, ev);
      return;
    }
  }
  if (rule && P.water === 0 && !P.broke) {
    P.broke = true; const b = leaveEvidence(S, rng, rule, t, {});
    ev.push({ t, type: 'breach', rule: rule.id, how: 'evidence', breach: b.id });
  }
  // (reminded to keep it watered, and they let it go dry again, a day or more after: they were asked)
  if (reminded && P.water === 0 && t - P.reminded > DAY) {
    P.reminded = 0; const b = leaveEvidence(S, rng, Rules.TOLD, t, { what: 'plantReminded' });
    ev.push({ t, type: 'breach', rule: Rules.TOLD.id, how: 'evidence', breach: b.id });
  } else if (P.reminded && !reminded) P.reminded = 0;
  if (P.health <= 0) { P.dead = t; P.reminded = 0; applyNeeds(S, { fun: -0.05 }); Memory.add(S.memory, t, 'plantDied', {}, 0.5); ev.push({ t, type: 'plantDied' }); }
}
// (what they said they'd do: done in the half hour, or not, and what's left undone is the evidence)
function toldStep(S, t, hours, rng, ev) {
  if (S.ill) return;
  for (const x of (S.told || []).slice()) {
    const drop = () => { S.told = S.told.filter(y => y !== x); };
    if (choreDone(S, x.what)) { drop(); continue; }
    if (!asleep(S) && !busy(S) && !isOut(S) && !S.scene && rng.chance(1 - Math.exp(-toldRate(S) * hours))) {
      drop(); if (doTold(S, x.what, t, false, ev)) continue;
      Memory.add(S.memory, t, 'didAsked', { what: x.what }, 0.2); ev.push({ t, type: 'didAsked', what: x.what }); continue;
    }
    // (at a meal, or another chore, as the half hour's up: once they're done)
    if (t >= x.due && occupied(S)) { x.due = t + 10 * MIN; continue; }
    if (t >= x.due) { drop(); const b = leaveEvidence(S, rng, Rules.TOLD, t, { what: x.what }); ev.push({ t, type: 'breach', rule: Rules.TOLD.id, how: 'evidence', breach: b.id }); }
  }
}
function toldRate(S) {
  const R = S.rel, p = clamp(0.25 + 0.5 * (R.compliance || 0) + 0.3 * tidyOf(S) - 0.3 * R.defiance - 0.2 * (1 - S.needs.rest), 0.1, 0.9);
  return -Math.log(1 - p) / (TOLD_MINS / 60);
}
function choreDone(S, what) {
  const R = S.room;
  return what === 'tidy' ? R.mess < 0.2 : what === 'dishes' ? !R.dishes : what === 'bed' ? R.bed === 'made' : what === 'plant' ? !!R.plant.dead || R.plant.water > 0.5
    : what === 'shower' ? S.flags.washedDay === dayOf(S.clock.t, S.clock.tz) : true;
}
// (told to do it, and doing it: the washing-up and the tidying take their time (startChore), and what you're told when it's done comes
// then; the rest is done there and then. true: under way)
function doTold(S, what, t, half, ev) {
  if ((what !== 'dishes' && what !== 'tidy') || !choreCount(S, what)) { doChore(S, what, half); return false; }
  startChore(S, what, t, { told: true, half, upLate: S.activity.kind === 'upLate' }, ev); return true;
}
// (done, or half done: the mess shoved about, half the washing-up, the duvet thrown over)
function doChore(S, what, half, rng, ev) {
  const R = S.room;
  // (sent to bed, up past their bedtime: they go)
  if (what === 'sleep') { goToSleep(S, S.clock.t, rng); return; }
  if (what === 'tidy') { R.mess = half ? Math.min(R.mess, 0.3) : 0.05; if (!half) { R.tissues = 0; R.mug = null; } }
  else if (what === 'dishes') R.dishes = half ? Math.floor(R.dishes / 2) : 0;
  else if (what === 'bed') R.bed = half ? 'half' : 'made';
  else if (what === 'plant' && !R.plant.dead) R.plant.water = 1;
  else if (what === 'shower') { applyNeeds(S, { clean: 0.8 }); showered(S, S.clock.t, ev || []); today(S).washed = 'told'; }
  if (!half && what !== 'shower') noteChore(S, what);
  stopPastime(S, S.clock.t);
}
// How they answer being told to do it now, by their style and their mood: they do it; do it with attitude (back-talk, if there's a rule
// against it); say "in a minute" (Drifts, mostly; tired, bored); do half and say it's done (Manages it, mostly); bargain for something
// (Bargains); or refuse to your face (Argues, mostly; defiant, past bratting), which is bratting, and breaks Rules.TOLD there and then.
const ANSWERS = ['does', 'attitude', 'later', 'half', 'bargain', 'refuses'];
const THING = { tidy: 'the room', dishes: 'the washing-up', bed: 'the bed', plant: 'the plant', shower: 'my shower', sleep: 'bed' };
function answerOf(S, rng, noBargain) {
  const R = S.rel, st = S.sub.style, P = pressure(S), c = R.compliance || 0;
  const w = [
    ['does', 0.35 + 0.5 * c + 0.3 * R.submission + 0.1 * R.comfort],
    ['attitude', clamp(0.35 * R.defiance + 0.15 * S.sub.meters.wilfulness, 0, 0.4) * (st === 'overt' ? 1.6 : 0.8)],
    ['later', clamp(0.08 + 0.3 * (1 - S.needs.rest) + 0.25 * (1 - S.needs.fun) - 0.25 * c, 0.02, 0.5) * (st === 'repetition' ? 1.8 : 1)],
    ['half', (0.04 + 0.3 * S.sub.resist.covert) * (st === 'control' ? 1.6 : 0.5) * (1 - 0.5 * c)],
    ['bargain', noBargain ? 0 : (st === 'charm' ? 0.3 : 0) + 0.4 * spoilt(S)],
    ['refuses', clamp(0.4 * R.defiance + 0.6 * Math.max(0, P - 0.45) - 0.25 * R.submission - 0.4 * c, 0, 0.5) * (st === 'overt' ? 1.4 : st === 'repetition' ? 0.5 : 0.9)],
  ];
  return rng.weighted(w.filter(([, v]) => v > 0));
}
function tell(S, what, now, o) {
  return withRng(S, rng => {
    const out = { ok: true, what }, fills = { thing: THING[what], Thing: THING[what][0].toUpperCase() + THING[what].slice(1), want: S.sub.prefs.pastime || 'a film' };
    if (sulking(S)) { out.ok = false; out.reason = 'sulking'; out.text = line(S, 'care_refuse', rng); return out; }
    let a = o.deal === true ? 'deal' : ANSWERS.includes(S.flags.nextAnswer) ? S.flags.nextAnswer : answerOf(S, rng, o.deal === false);
    S.flags.nextAnswer = null; if (a === 'bargain' && o.deal === false) a = 'does';
    if (a === 'half' && (what === 'shower' || what === 'plant')) a = 'later';
    // (sent to bed: there's no half of it, and no deal to be had; "five more minutes" is as near as they get)
    if (what === 'sleep' && (a === 'half' || a === 'bargain' || a === 'deal')) a = 'later';
    out.answer = a;
    if (a === 'does' || a === 'deal' || a === 'attitude') {
      S.told = (S.told || []).filter(x => x.what !== what);
      if (what === 'sleep' || !doTold(S, what, now, false)) { if (what === 'sleep') doChore(S, what, false, rng); out.did = true; Memory.add(S.memory, now, 'didAsked', { what }, 0.25); }
      else { out.started = true; out.until = S.activity.until; }
      applyNeeds(S, { structure: 0.02 });
      // (a deal taken spoils them a little; no deals, or just done as they were told, holds the line)
      spoil(S, a === 'deal' ? SPOIL.give.deal : -(o.deal === false ? SPOIL.hold.deal : SPOIL.hold.told), now);
      out.text = line(S, a === 'deal' ? 'tell_deal' : a === 'attitude' ? 'tell_attitude' : 'tell_does_' + what, rng, { fills });
      if (a === 'deal') S.flags.owed = { what: fills.want, until: now + OWED_HOURS * HOUR };
      if (a === 'attitude') { const m = ruleOfType(S, 'manners'); if (m) { const b = breach(S, rng, m, 'caught', now, { deliberate: true }); b.knownAt = now; out.breach = b.id; } }
    } else if (a === 'later' && what === 'sleep') {
      // (to the end of what they're at, and no further: a few minutes, then bed)
      const A = S.activity; A.until = Math.min(A.until, now + rng.int(5, 15) * MIN); if (S.pastime) S.pastime.until = A.until;
      out.text = line(S, 'tell_later_sleep', rng, { fills });
    } else if (a === 'later') {
      S.told = (S.told || []).filter(x => x.what !== what).concat([{ id: uid(S, 'k'), what, t: now, due: now + TOLD_MINS * MIN }]);
      out.text = line(S, 'tell_later', rng, { fills });
    } else if (a === 'half') {
      out.half = true;
      if (doTold(S, what, now, true)) { out.started = true; out.until = S.activity.until; }
      else { out.did = true; const b = leaveEvidence(S, rng, Rules.TOLD, now, { what }); out.breach = b.id; }
      out.text = line(S, 'tell_half', rng, { fills });
    } else if (a === 'bargain') {
      out.want = fills.want; out.text = line(S, 'tell_bargain', rng, { fills });
    } else {
      const b = breach(S, rng, Rules.TOLD, 'caught', now, { deliberate: true, what }); b.knownAt = now;
      const p = { id: uid(S, 'p'), kind: 'brat', act: 'deliberate', t: now, seen: now, breach: b.id, rule: Rules.TOLD.id, chore: what, text: line(S, what === 'sleep' ? 'tell_refuse_sleep' : 'tell_refuse', rng, { fills }) };
      S.pending.push(p); Memory.add(S.memory, now, 'brat', { act: 'deliberate' }, 0.35); out.brat = p.id; out.text = p.text;
    }
    return out;
  });
}
// (doing it with them: what tidying together has always been, attention and structure, wearing off if it's done again soon)
function help(S, what, now) {
  if (what === 'bed' || what === 'plant' || what === 'shower' || what === 'sleep') throw new Error('That one’s {theirs} to do.');
  return withRng(S, rng => {
    if (sulking(S)) return { ok: false, reason: 'sulking', text: line(S, 'care_refuse', rng) };
    const since = S.last.tidy != null ? (now - S.last.tidy) / HOUR : Infinity, k = Needs.effect('tidy', since);
    applyNeeds(S, Needs.CARE.tidy.gives, k); S.last.tidy = now;
    doChore(S, what); noteChore(S, what, true); S.told = (S.told || []).filter(x => x.what !== what);
    Memory.add(S.memory, now, 'care', { action: 'tidy', what }, 0.2);
    return { ok: true, what, effect: k, text: line(S, 'help_' + what, rng) };
  });
}
// (reminded: of the washing-up rule, today, so it can't slip their mind; of the plant, to keep it watered, which is asking them)
function remind(S, what, now) {
  if (what !== 'dishes' && what !== 'plant') throw new Error('Nothing to remind {them} of.');
  return withRng(S, rng => {
    if (what === 'dishes') { S.flags.remindedDishes = dayOf(now, S.clock.tz); thinkAgain(S, 'dishes'); } else S.room.plant.reminded = now;
    const sass = rng.chance(clamp(0.3 * S.rel.defiance + 0.4 * Math.max(0, pressure(S) - 0.45), 0, 0.5) * (S.sub.style === 'overt' ? 1.5 : 1));
    const out = { ok: true, what, sass, text: line(S, sass ? 'remind_sass' : 'remind_' + what, rng, { rule: what === 'dishes' ? ruleOfType(S, 'chores') : null }) };
    if (sass) { const m = ruleOfType(S, 'manners'); if (m) { const b = breach(S, rng, m, 'caught', now, { deliberate: true }); b.knownAt = now; out.breach = b.id; } }
    return out;
  });
}
// (the plant: asked about, they own up or say they watered it; the soil says otherwise. Watered by you, if it's come to that; replaced, a
// day after it died)
function plantDo(S, how, now) {
  const P = S.room.plant;
  return withRng(S, rng => {
    if (how === 'ask') {
      if (P.dead) return { dead: true, text: line(S, 'plant_dead', rng) };
      if (rng.chance(honesty(S))) return { answer: 'owned', text: line(S, 'plant_owned', rng) };
      S.flags.plantLie = now; return { answer: 'lied', text: line(S, 'plant_lie', rng) };
    }
    if (how === 'press') {
      if (!S.flags.plantLie) return { shown: false }; S.flags.plantLie = null;
      const lie = breach(S, rng, Rules.HONESTY, 'caught', now, { about: 'plant' }); lie.knownAt = now;
      return { shown: true, lie: lie.id, text: line(S, 'admit', rng) };
    }
    if (how === 'believe') {
      if (S.flags.plantLie) { S.flags.plantLie = null; Memory.add(S.memory, now, 'lieWorked', {}, 0.5); S.sub.resist.covert = r3(c01(S.sub.resist.covert + 0.01)); }
      return { ok: true };
    }
    if (how === 'water') { if (P.dead) return { ok: false, reason: 'dead' }; P.water = 1; Memory.add(S.memory, now, 'wateredForThem', {}, 0.3); return { ok: true }; }
    if (how === 'replace') { if (!P.dead || now - P.dead < DAY) return { ok: false, reason: 'notYet' }; S.room.plant = freshPlant(); return { ok: true }; }
    throw new Error('Nothing to do with the plant: ' + how);
  });
}
function chore(S, thing, how, now, opts) {
  advance(S, now, { present: true });
  if (!THING[thing]) throw new Error('No such chore: ' + thing);
  if (S.bond.status === 'ended') return { ok: false, reason: 'gone' };
  const o = opts || {};
  if (['tell', 'help', 'remind', 'ask', 'press'].includes(how)) {
    if (asleep(S)) return { ok: false, reason: 'asleep' };
    if (isOut(S)) return { ok: false, reason: 'out' };
    if (busy(S)) return { ok: false, reason: S.activity.kind };
    if (S.ill && how !== 'ask' && how !== 'press') return { ok: false, reason: 'poorly' };
  }
  if (thing === 'sleep' && (how !== 'tell' || S.activity.kind !== 'upLate')) return { ok: false, reason: 'notLate' };
  if (how === 'tell') return tell(S, thing, now, o);
  if (how === 'help') return help(S, thing, now);
  if (how === 'remind') return remind(S, thing, now);
  if (thing === 'plant') return plantDo(S, how, now);
  throw new Error('Nothing to do: ' + how);
}
// (how each looks, in words the room and the app share)
function choreState(S) {
  const R = S.room, P = R.plant, m = R.mess, n = R.dishes || 0;
  return { dishes: n, sink: !n ? 'clear' : n <= 2 ? 'some' : n <= 5 ? 'full' : 'overflowing',
    mess: m < 0.2 ? 'tidy' : m < 0.45 ? 'some' : m < 0.7 ? 'cluttered' : 'tip', bed: R.bed,
    plant: P.dead ? 'dead' : P.health < 0.25 ? 'dying' : P.health < 0.5 ? 'yellowing' : P.health < 0.75 ? 'drooping' : P.water < 0.34 ? 'dry' : 'fine',
    replaceable: !!P.dead && S.clock.t - P.dead >= DAY, told: (S.told || []).map(x => x.what), owed: S.flags.owed ? S.flags.owed.what : null,
    rule: { bed: !!ruleOfType(S, 'bed'), dishes: !!ruleOfType(S, 'chores'), tidy: !!ruleOfType(S, 'tidy'), plant: !!ruleOfType(S, 'plant') } };
}

// ── Their feelings for you ──
// They came with them: they start high (Sub.FEELINGS_START), and what you do decides whether they keep. Unfairness and harshness hurt them
// at once (js/discipline.js), as does leaving them ill on their own or going back on a deal. A grudge carried wears them down day by day,
// and so does being left without attention. Kept steady, with no grudge, they mend back to where they began, as fast as they forgive
// (Sub.FEELINGS); aftercare, and nursing them when they're poorly, can take them past it.
function feelings(S, hours, forgive) {
  const R = S.rel, start = Sub.FEELINGS_START, awake = !asleep(S), attn = S.needs.attention;
  let d = -0.06 * Math.max(0, R.resentment - 0.2) * hours / 24;
  if (awake && attn < 0.2) d -= 0.02 * hours / 16;
  if (awake && attn > 0.5 && R.resentment < 0.1 && R.desire < start) d += Math.min(start - R.desire, 0.02 * forgive * hours / 16);
  R.desire = c01(R.desire + d);      // (not rounded: a step's change is smaller than the rounding)
}

// ── Whether the arrangement holds ──
// (how long a condition has held, in flags[key]: set when it starts, cleared when it stops)
const holding = (S, key, on, t) => { if (on) { if (S.flags[key] == null) S.flags[key] = t; return t - S.flags[key]; } S.flags[key] = null; return 0; };
function bond(S, t, rng, ev) {
  const B = S.bond; if (B.status === 'ended') return;
  const from = Math.max(t - 7 * DAY, B.fresh || 0), M = S.memory;
  const neglect = holding(S, 'lowAttnSince', S.needs.attention < 0.05, t), collapse = holding(S, 'collapseSince', S.rel.comfort < 0.12 && S.rel.resentment > 0.6, t);
  const slack = holding(S, 'slackSince', S.needs.structure < 0.1, t), hurt = holding(S, 'hurtSince', S.rel.desire < RUN_OUT, t);
  const why = neglect > 2 * DAY ? 'neglect'
    : collapse > DAY ? 'harsh'
    : Memory.count(M, 'unfair', from) >= 3 ? 'unfair'
    : Memory.count(M, 'harsh', from) >= 3 ? 'harsh'
    : Memory.count(M, 'word', from) >= 3 ? 'word'
    : hurt > 2 * DAY ? 'hurt'
    : slack > 3 * DAY ? 'slack' : null;
  if (B.status === 'talk') { if (t - B.since > 3 * DAY) end(S, t, B.reason, ev, rng); return; }
  if (!why) return;
  if (B.probation > t) { end(S, t, why, ev, rng); return; }
  B.status = 'talk'; B.reason = why; B.since = t;
  const text = line(S, 'talk_' + why, rng);
  S.pending.push({ id: uid(S, 'p'), kind: 'talk', t, reason: why, text });
  Memory.add(M, t, 'talkRaised', { reason: why }, 0.9); ev.push({ t, type: 'talk', reason: why, text });
}
function end(S, t, why, ev, rng) {
  S.bond = { status: 'ended', reason: why, since: t, probation: 0 };
  S.pending = []; S.activity = { kind: 'gone', since: t };
  const text = line(S, 'leave', rng); Memory.add(S.memory, t, 'ended', { reason: why }, 1); if (ev) ev.push({ t, type: 'ended', reason: why, text });
  return text;
}
// ── Talking it through: upset with you for a day and more ──
// A grudge that's lasted a full day (resentment over RESENT the whole of it) is something to ask about, in Talk: you say you can see
// they're upset, and ask why. Guarded (trust low, or the grudge deep), it's "nothing" at first, till you say you'd rather hear it. What they
// tell you is what's actually upsetting them most: the thing they hold against you that's strongest in their memory over the last week (a
// correction they thought unfair or too harsh, having to use their word or call red, being left alone ill, a deal or a later you didn't
// keep, a sulk you left them in, a promise you broke), or, with none, that you're not around enough, or that they can't say. You say sorry
// for that, and promise to do better. They trust you more for being asked, and the grudge starts to mend: a quarter a day (0.35 down to
// 0.1 in a day), till it's down to MEND_TO, and then it's yours to see off, as it always is, by doing better. Anything that adds to it
// again while it's mending ends the mend there. With nothing they can put a finger on, you thank them for telling you, and it's a little
// trust (and the same mend: being listened to is what eases it). The promise is for a week: the same
// again in it, and it's broken, which costs more than the talk gave, and they'll bring it up the next time; kept to the end, a little more
// trust. Once asked, it's a full day before it can be asked again.
//   World.canTalkThrough(S, now) · World.talkThrough(S, now) → { ok, cause, ask, nothing?, press?, why, sorry, promise?, thanks }
//   S.flags.promise: { cause, t, until } · S.flags.mend: { t, last } (the grudge where the mend last left it)
const RESENT = 0.35, THROUGH_DAYS = 7, THROUGH_TRUST = 0.04, PROMISE_BROKEN = { comfort: -0.05, resentment: 0.04, desire: -0.02 }, PROMISE_KEPT = 0.02;
const MEND_RATE = 0.25, MEND_TO = 0.1;
// (a step's fading of the grudge: as it always fades, or, mending, a quarter a day down to MEND_TO; added to since the last step, and the
// mend's over; at MEND_TO, it's done)
function mending(S, fade, hours) {
  const r = S.rel.resentment, M = S.flags.mend;
  if (M && (r > M.last + 0.001 || r <= MEND_TO)) S.flags.mend = null;
  if (!S.flags.mend) return c01(r - fade);
  const to = Math.max(MEND_TO, r - Math.max(fade, MEND_RATE * hours / 24));
  if (to <= MEND_TO) S.flags.mend = null; else S.flags.mend.last = to;
  return to;
}
// (what they can hold against you, by how much each weighs; type and is: how it's remembered, when it's not under its own name)
const GRIEF = {
  promiseBroken: { w: 1.2 }, unfair: { w: 1 }, word: { w: 0.9 }, harsh: { w: 0.8 }, red: { w: 0.7 }, leftIll: { w: 0.6 }, dealBroken: { w: 0.5 },
  sulk: { w: 0.45, type: 'bratHandled', is: e => e.d.act === 'sulk' && !e.d.playful && (e.d.response === 'firm' || e.d.response === 'ignore') }, laterLapsed: { w: 0.35 },
};
const griefIs = (k, e) => e.type === (GRIEF[k].type || k) && !(e.d && e.d.owned) && (!GRIEF[k].is || GRIEF[k].is(e));     // (owned up to: not held against you)
// (what they'd call the correction: "that spanking")
const GRIEF_THING = { warning: 'that warning', lines: 'those lines', corner: 'that corner time', earlyBed: 'that early night', privileges: 'losing my privileges', spanking: 'that spanking' };
function grievance(S, now) {
  let best = null, top = 0.03;
  for (const e of Memory.recent(S.memory, now, THROUGH_DAYS * DAY)) for (const k in GRIEF) {
    if (!griefIs(k, e)) continue;
    const v = GRIEF[k].w * Memory.strength(e, now); if (v > top) { top = v; best = { cause: k, e }; }
  }
  return best;
}
function canTalkThrough(S, now) {
  return S.bond.status === 'together' && S.rel.resentment > RESENT && S.flags.resentSince != null && now - S.flags.resentSince >= DAY && !asleep(S) && !isOut(S) && !S.scene && !S.cuddle;
}
function youLine(S, key, extra) { const r = lineRng(S); try { return Lines.you(key, ctx(S, Object.assign({}, extra, { rng: r }))); } finally { S.lineRng = r.state; } }
function talkThrough(S, now) {
  advance(S, now, { present: true });
  if (!canTalkThrough(S, now)) return { ok: false, reason: 'notNow' };
  return withRng(S, rng => {
    const g = grievance(S, now), cause = g ? g.cause : S.needs.attention < 0.35 ? 'alone' : 'unsure', d = g ? g.e.d : {};
    // (a promise broken: it's that they bring up, and what you promise again is what you promised before)
    const about = cause === 'promiseBroken' ? d.cause : cause, guarded = S.rel.comfort < 0.45 || S.rel.resentment > 0.6;
    const fills = { thing: GRIEF_THING[d.kind] || 'that', what: d.what || 'it' };
    const out = { ok: true, cause, ask: youLine(S, 'through_ask'), why: line(S, 'through_' + cause, rng, { fills }), thanks: line(S, cause === 'unsure' ? 'through_thanksUnsure' : 'through_thanks', rng),
      sorry: youLine(S, cause === 'unsure' ? 'through_listen' : 'through_sorry_' + cause, { fills }), promise: cause === 'unsure' ? null : youLine(S, 'through_promise_' + about, { fills }) };
    if (guarded) Object.assign(out, { nothing: line(S, 'through_nothing', rng), press: youLine(S, 'through_press') });
    // (asked again while a promise still stands: a little less, as you've said sorry before)
    applyRel(S, { comfort: THROUGH_TRUST * (cause === 'unsure' ? 0.5 : 1) * (S.flags.promise ? 0.5 : 1) }); applyNeeds(S, { attention: 0.1 });
    S.flags.resentSince = now; S.flags.promise = cause === 'unsure' ? null : { cause: about, t: now, until: now + THROUGH_DAYS * DAY };
    S.flags.mend = { t: now, last: S.rel.resentment }; out.mend = true;
    Memory.add(S.memory, now, 'talkedThrough', { cause }, 0.6);
    return out;
  });
}
// (a promise made talking it through: the same again within the week, and it's broken (not being there, attention run right down); kept
// to the end of the week, a little more trust)
function promised(S, t, ev) {
  const P = S.flags.promise; if (!P) return;
  const broke = GRIEF[P.cause] ? S.memory.log.some(e => e.t > P.t && griefIs(P.cause, e)) : P.cause === 'alone' && S.needs.attention < 0.1 && !asleep(S);
  if (broke) {
    S.flags.promise = null; applyRel(S, PROMISE_BROKEN); Memory.add(S.memory, t, 'promiseBroken', { cause: P.cause }, 0.8);
    ev.push({ t, type: 'promiseBroken', cause: P.cause, text: line(S, 'through_broken', null) });
  } else if (t >= P.until) {
    S.flags.promise = null; applyRel(S, { comfort: PROMISE_KEPT, resentment: -KEPT_WORD.promise }); Memory.add(S.memory, t, 'promiseKept', { cause: P.cause }, 0.4);
    ev.push({ t, type: 'promiseKept', cause: P.cause });
  }
}
// ── Keeping your word ──
// A deal kept (playing what you owed them, in time), and a later you came back to: they count in your favour, a little trust and a little
// less grudge. So does a promise kept to the end of its week (above).
const KEPT_WORD = { deal: 0.02, later: 0.015, promise: 0.02 };
function keptWord(S, t, what, of) {
  applyRel(S, { comfort: what === 'later' ? 0.01 : 0.015, resentment: -KEPT_WORD[what] });
  Memory.add(S.memory, t, what === 'later' ? 'laterKept' : 'dealKept', { what: of }, 0.3);
}
// ── Owning a mistake ──
// A correction they thought unfair, or too harsh (the verdict says which), within the hour: "I got that wrong", in Talk. It takes back most
// of the grudge it added (OWN_BACK), and some of the trust it cost, and it isn't held against you after (talking it through, a promise). Left
// till the next day's check-in (below), owning it takes back less (OWN_LATE): they've carried it a night.
//   World.canOwnUp(S, now) · World.ownUp(S, now, { late }) → { ok, was: 'unfair'|'harsh', kind, say, text }
const OWN_WITHIN = HOUR, OWN_BACK = 0.75, OWN_LATE = 0.4;
const ownable = e => !e.d.owned && (e.d.res != null || e.d.kind);
function wrongOne(S, now, within) {
  const es = Memory.recent(S.memory, now, within || OWN_WITHIN, ['unfair', 'harsh']).filter(ownable);
  return es.length ? es[es.length - 1] : null;
}
const awakeWithYou = S => S.bond.status === 'together' && !asleep(S) && !isOut(S) && !S.scene && !S.cuddle;
const canOwnUp = (S, now) => awakeWithYou(S) && !!wrongOne(S, now);
function ownUp(S, now, o) {
  advance(S, now, { present: true });
  const late = !!(o && o.late), C = S.flags.checkIn;
  const e = late ? (C && C.wrong && now - C.at <= TALK_WINDOW ? S.memory.log.find(x => x.t === C.wrong.t && x.type === C.wrong.type && ownable(x)) : null) : canOwnUp(S, now) && wrongOne(S, now);
  if (!e) return { ok: false, reason: 'notNow' };
  if (late) C.wrong = null;
  return withRng(S, rng => {
    const d = e.d, k = late ? OWN_LATE : OWN_BACK, res = d.res != null ? d.res : e.type === 'unfair' ? 0.15 : 0.04;
    applyRel(S, { resentment: -r3(k * res), comfort: r3(k * (d.com || 0) * 0.67 + 0.01) });
    d.owned = now; Memory.add(S.memory, now, 'ownedMistake', { was: e.type, kind: d.kind, late }, 0.5);
    const fills = { thing: GRIEF_THING[d.kind] || 'that' };
    return { ok: true, was: e.type, kind: d.kind, late, say: youLine(S, 'own_' + e.type, { fills }), text: line(S, (late ? 'ownedLate_' : 'owned_') + e.type, rng, { fills }) };
  });
}
// ── Checking in, the day after ──
// After impact play (a spanking, a scene, forfeit swats), the next day, in Talk: "How are you feeling about yesterday?". It's a little trust
// for asking, whatever they say, and they tell you how it sits with them now: fine, and what grudge is left of it eases; a lot, or their word
// used, or red called, and it eases more, for being asked; unfair, or too harsh, and they say so, and you can own it (World.ownUp late) or
// stand by it (World.standBy); owned already, they say that helped. Still tender, they say that too. Once asked, it's asked: the next play after it is the next to ask about.
// (a day counts from five in the morning: a spanking late at night was last night, and it's not "yesterday" till they've slept on it)
//   World.canCheckIn(S, now) → 'yesterday' | 'before' | null · World.checkIn(S, now) → { ok, how, when, ask, text, sore?, wrong?, reply? }
const IMPACT = ['spanking', 'scene', 'forfeit'], CHECK_DAYS = 2, CHECK_DAY = 5 * HOUR;
const CHECK = { fun: { comfort: 0.02, resentment: -0.02, desire: 0.01 }, fair: { comfort: 0.02, resentment: -0.04 }, owned: { comfort: 0.02, resentment: -0.03 }, lot: { comfort: 0.025, resentment: -0.04 },
  word: { comfort: 0.03, resentment: -0.05 }, unfair: { comfort: 0.015 }, harsh: { comfort: 0.015 } };
const playDay = (S, t) => dayOf(t - CHECK_DAY, S.clock.tz);
function toCheck(S, now) {
  const from = S.flags.checkedIn || 0, today = playDay(S, now);
  return Memory.recent(S.memory, now, CHECK_DAYS * DAY, IMPACT).filter(e => e.t > from && playDay(S, e.t) < today && !(e.d.called && !e.d.hits && !e.d.word));
}
function canCheckIn(S, now) {
  if (!awakeWithYou(S) || S.ill) return null;
  const es = toCheck(S, now); if (!es.length) return null;
  return playDay(S, es[es.length - 1].t) === playDay(S, now) - 1 ? 'yesterday' : 'before';
}
function checkIn(S, now) {
  advance(S, now, { present: true });
  const when = canCheckIn(S, now); if (!when) return { ok: false, reason: 'notNow' };
  const es = toCheck(S, now), from = es[0].t - 1;
  // (what it was like for them: the worst of it, if there was more than one)
  const wrongs = Memory.recent(S.memory, now, now - from, ['unfair', 'harsh']).filter(e => e.t > from && e.d.kind === 'spanking'), wrong = wrongs.filter(ownable);
  const has = f => es.some(f);
  const how = wrong.some(e => e.type === 'unfair') ? 'unfair' : wrong.length ? 'harsh'
    : has(e => e.d.word || e.d.red || e.d.outcome === 'word' || e.d.verdict === 'word') ? 'word'
    : wrongs.length ? 'owned'
    : has(e => (e.d.yellows || 0) >= 2 || e.d.tooHard) ? 'lot'
    : has(e => e.type === 'spanking') ? 'fair' : 'fun';
  return withRng(S, rng => {
    applyRel(S, CHECK[how]); applyNeeds(S, { attention: 0.05 });
    S.flags.checkedIn = now;
    const W = wrong.length ? wrong.find(e => e.type === how) || wrong[0] : null;
    S.flags.checkIn = { at: now, wrong: W ? { t: W.t, type: W.type } : null };
    Memory.add(S.memory, now, 'checkedIn', { how }, 0.4);
    const sore = marked(S) && S.flags.tenderH > 0;
    return { ok: true, how, when, ask: youLine(S, when === 'yesterday' ? 'checkin_ask' : 'checkin_askBefore'), text: line(S, 'checkin_' + how, rng),
      sore: sore ? line(S, 'checkin_sore', rng) : null, wrong: !!W, reply: W ? null : youLine(S, 'checkin_' + how) };
  });
}
// (you stand by it: said kindly, and that's all; it was fair, as far as you're concerned)
function standBy(S, now) {
  const C = S.flags.checkIn; if (!(C && C.wrong && now - C.at <= TALK_WINDOW)) return { ok: false, reason: 'notNow' };
  C.wrong = null;
  return withRng(S, rng => ({ ok: true, say: youLine(S, 'checkin_standBy'), text: line(S, 'checkin_stood', rng) }));
}
// ── Their choice ──
// "What would you like to do?", in Talk, once a day: they choose something to do with you (their favourite, more often than not, and now
// you know it), and you do it with them. A little trust, for being asked; after a strict week (STRICT corrections in it, a spanking counting
// as two), a little less grudge too. Not while grounded, for what they've lost (the telly, video games).
//   World.canChoose(S, now) · World.letChoose(S, now) → { ok, what, fav, strict, ask, text }
const CHOOSE_GAP = 20 * HOUR, STRICT = 4;
const CHOOSE = [['a film', 'film', 1, true], ['video games', 'games', 0.6, true], ['drawing', 'drawing', 0.5], ['cards', 'cards', 0.6], ['a puzzle', 'puzzle', 0.5], ['a board game', 'board', 0.6]];
function canChoose(S, now) {
  return awakeWithYou(S) && !S.ill && !sulking(S) && !busy(S) && !S.focus && !S.snap && !S.puzzle && !S.race && !['upLate', 'poorly'].includes(S.activity.kind)
    && !S.pending.some(p => p.kind === 'aftercare') && now - (S.flags.chose || -Infinity) >= CHOOSE_GAP;
}
function strictWeek(S, now) {
  const es = Memory.recent(S.memory, now, 7 * DAY, ['consequence', 'spanking']).filter(e => e.d.kind !== 'warning');
  return es.reduce((n, e) => n + (e.type === 'spanking' ? 2 : 1), 0) >= STRICT;
}
function letChoose(S, now) {
  advance(S, now, { present: true });
  if (!canChoose(S, now)) return { ok: false, reason: 'notNow' };
  return withRng(S, rng => {
    const fav = S.sub.prefs.pastime, play = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful, grounded = S.flags.groundedUntil > now;
    const opts = CHOOSE.filter(c => !(grounded && c[3])).map(([k, key, w]) => [k, (k === fav ? 3 : w) + (['games', 'cards', 'board'].includes(key) ? 0.4 * play : 0)]);
    const what = rng.weighted(opts), key = CHOOSE.find(c => c[0] === what)[1], strict = strictWeek(S, now), isFav = what === fav;
    applyRel(S, { comfort: 0.02, resentment: strict ? -0.04 : 0 }); applyNeeds(S, { attention: 0.04 });
    if (isFav) Memory.learn(S.memory, 'pastime', what, now);
    S.flags.chose = now; Memory.add(S.memory, now, 'herChoice', { what }, 0.3);
    return { ok: true, what, fav: isFav, strict, grounded, ask: youLine(S, 'choose_ask'), text: line(S, 'choose_' + key, rng) };
  });
}
function talk(S, response, now) {
  advance(S, now, { present: true });
  const B = S.bond; if (B.status !== 'talk') return { ok: false };
  S.pending = S.pending.filter(p => p.kind !== 'talk');
  if (response !== 'listen') { const text = withRng(S, rng => end(S, now, B.reason, null, rng)); return { ok: true, ended: true, text }; }
  applyRel(S, { resentment: -0.15, comfort: 0.05 }); applyNeeds(S, { attention: 0.3 });
  if (B.reason === 'neglect') applyNeeds(S, { attention: 0.4 });
  if (B.reason === 'slack') applyNeeds(S, { structure: 0.3 });
  if (B.reason === 'hurt') applyRel(S, { desire: 0.1 });
  S.bond = { status: 'together', reason: null, since: now, probation: now + 7 * DAY, fresh: now };
  S.flags.lowAttnSince = S.flags.collapseSince = S.flags.slackSince = null;
  Memory.add(S.memory, now, 'talk', { reason: B.reason }, 0.9);
  return withRng(S, rng => ({ ok: true, ended: false, text: line(S, 'talk_repaired', rng) }));
}

// ── Time passing ──
function advance(S, now, opts) {
  const present = !!(opts && opts.present), ev = [];
  // (back after the app was closed: a game left open ends, even with no time gone by, as in the sandbox with the clock stopped)
  if (!present && S.bond.status !== 'ended' && (S.snap || S.puzzle || S.race || S.raceOwed)) withRng(S, rng => dropGames(S, S.clock.t, rng, ev));
  if (S.clock.away || S.bond.status === 'ended') { if (!S.clock.away) S.clock.t = Math.max(S.clock.t, now); return ev; }
  if (!(now > S.clock.t)) return ev;
  withRng(S, rng => {
    let t = S.clock.t;
    while (t < now) { const t1 = Math.min(now, t + STEP); step(S, t, t1, present, rng, ev); t = t1; if (S.bond.status === 'ended') break; }
  });
  if (S.bond.status === 'ended') S.clock.t = now;
  return ev;
}
const tick = (S, now) => advance(S, now, { present: true });
function setAway(S, on, now) {
  if (on) { advance(S, now, { present: true }); if (S.focus) focusLeave(S, now, now, true); if (S.illCuddle) illCuddleEnd(S, now, 'left'); S.clock.away = { since: now }; Memory.add(S.memory, now, 'awayStart', {}, 0.2); return true; }
  if (!S.clock.away) return false;
  const since = S.clock.away.since, gap = now - since, days = gap / DAY; S.clock.away = null; S.clock.t = now;
  // (time away doesn't count against you: what was under way picks up where it left off, and asleep, they wake at the next morning)
  if (S.activity.nap) S.activity.wakeAt += gap;
  else if (S.activity.wakeAt && S.activity.wakeAt < now) S.activity.wakeAt = nextAt(now, S.clock.tz, wakeMin(S));
  if (S.ill) S.ill.until += gap;
  if (S.flags.tuck) S.flags.tuck = null;
  S.pending = S.pending.filter(p => p.kind !== 'page'); S.flags.meal = null; S.flags.mealWake = null;
  if (S.activity.until) S.activity.until += gap;
  // (at a meal or a chore, it's where it was: the sink and the floor clear from there)
  if (occupied(S)) { S.activity.since += gap; if (S.activity.cooked) S.activity.cooked += gap; }
  if (S.flags.choreDue) for (const w in S.flags.choreDue) S.flags.choreDue[w].t += gap;
  if (S.pastime) { S.pastime.since += gap; S.pastime.until += gap; }
  for (const e of S.evidence) e.expires += gap;
  if (S.flags.groundedUntil > since) S.flags.groundedUntil += gap;
  if (S.flags.sulkUntil > since) S.flags.sulkUntil += gap;
  if (S.flags.bedBy > since) S.flags.bedBy += gap;
  if (S.flags.bedPlan && S.flags.bedPlan.at > since) S.flags.bedPlan.at += gap;
  if (S.flags.washAt > since) S.flags.washAt += gap;
  for (const x of S.told || []) x.due += gap;
  if (S.room.plant && S.room.plant.reminded) S.room.plant.reminded += gap;
  if (S.flags.owed) S.flags.owed.until += gap;
  Memory.add(S.memory, now, 'awayEnd', { days: r3(days) }, 0.3);
  return true;
}

// ── Care ──
function care(S, action, now, opts) {
  advance(S, now, { present: true });
  const C = Needs.CARE[action]; if (!C) throw new Error('No such care: ' + action);
  if (S.bond.status === 'ended') return { ok: false, reason: 'gone' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (busy(S)) return { ok: false, reason: S.activity.kind };
  if (S.ill && ['bath', 'play', 'tidy'].includes(action)) return { ok: false, reason: 'poorly' };
  return withRng(S, rng => {
    const o = opts || {}, out = { ok: true, action };
    // (sulking: talking and closeness reach them, and end it; anything else, they won't have)
    if (sulking(S)) {
      const s = S.pending.find(p => p.kind === 'brat' && p.act === 'sulk');
      if (action === 'talk' || action === 'cuddle') { if (s) resolveBrat(S, s, 'attention', now); S.flags.sulkUntil = 0; }
      else if (action !== 'meal') { out.ok = false; out.reason = 'sulking'; out.text = line(S, 'care_refuse', rng); return out; }
    }
    if (action === 'meal' && S.needs.fed > 0.9) { out.ok = false; out.reason = 'full'; out.text = line(S, 'care_full', rng); return out; }
    // (a meal: what you make them, or whatever suits the time; poorly, soup. Fairly full, they'd rather not face a heavy one)
    const D = action === 'meal' ? Sub.dish(S.ill ? 'soup' : o.food) || (o.food ? null : rng.pick(Sub.DISHES.filter(d => d.kind === mealNow(S, now)))) : null;
    if (D && D.fill >= 0.65 && S.needs.fed > 0.6) { out.ok = false; out.reason = 'tooMuch'; out.text = line(S, 'care_tooMuch', rng, { fills: { food: D.name } }); return out; }
    // (poorly, and not hungry enough for a bowl of soup (it'd fill more than they're missing): grateful, but not just now)
    if (S.ill && D && D.fill > 1 - S.needs.fed) { applyNeeds(S, { attention: 0.02 }); out.ok = false; out.reason = 'soupLater'; out.text = line(S, 'care_soupLater', rng); return out; }
    // (their drawing, shown you and praised: it means more than praise out of nowhere, and they carry on with it)
    const work = action === 'praise' && o.work && S.pastime && S.pastime.what === 'drawing';
    // (asked to join them, and you did: a game with you, of what they were at, in its place)
    const joined = action === 'play' && o.joined && S.pastime && AS_PLAYED[S.pastime.what] === o.pastime ? S.pastime.what : null;
    // (a meal, a bath, a game with you, tidying: they leave what they were at)
    if (['meal', 'bath', 'play', 'tidy'].includes(action)) stopPastime(S, now);
    const since = S.last[action] != null ? (now - S.last[action]) / HOUR : Infinity;
    let k = Needs.effect(action, since), key = 'care_' + action;
    if (action === 'praise' && since < 0.5) key = 'care_praiseHollow';
    if (work) { key = 'care_praiseDrawing'; out.work = true; }
    if (joined) { key = 'care_playJoined'; out.joined = joined; }
    const cause = action === 'praise' && Memory.recent(S.memory, now, 2 * HOUR, ['served', 'kept', 'didAsked']).length > 0, earned = work || cause;
    if (cause) k *= 1.5;
    // (spoiling: praise with nothing to praise, more so straight after the last; more than one treat a day)
    if (action === 'praise' && !earned) spoil(S, since < 3 ? SPOIL.give.praiseOften * (since < 1 ? 1.5 : 1) : SPOIL.give.praise, now);
    if (action === 'treat' && since < 20) spoil(S, SPOIL.give.treat, now);
    // (spoilt: what you give means less)
    if (['praise', 'treat', 'play'].includes(action)) k *= valued(S);
    const diet = S.flags.diet || 0;
    applyNeeds(S, D ? Object.assign({}, C.gives, { fed: D.fill }) : C.gives, k); S.last[action] = now; ate(S, D, k);
    // (a bath you give them is their wash for the day: it keeps a shower rule as well as one they take themselves)
    if (action === 'bath') { showered(S, now, []); today(S).washed = 'bath'; }
    // (a glass of water: drunk down, more gratefully the more they needed it)
    if (action === 'water') { const Wt = water(S); if (Wt.h < WATER.thirsty) key = 'care_waterThirsty'; Wt.h = c01(Wt.h + WATER.glass); }
    if (action === 'meal') { today(S).meals++; endMeal(S); }
    if (work) { applyNeeds(S, { attention: 0.06, fun: 0.05 }); applyRel(S, { desire: 0.01 }); Memory.add(S.memory, now, 'drawingPraised', {}, 0.3); }
    if (joined) applyNeeds(S, { attention: 0.06 });
    // (their favourite food (of its kind), or pastime: found out, and better)
    const favKey = action === 'meal' ? 'food' : action === 'play' ? 'pastime' : null;
    if (favKey) {
      const chosen = action === 'meal' ? (D ? D.name : o.food) : o.pastime || rng.pick(Sub.PASTIMES);
      out[favKey] = chosen;
      if (action === 'meal' ? D && chosen === tastes(S)[D.kind] : chosen === S.sub.prefs.pastime) {
        applyNeeds(S, { fun: 0.1 * valued(S), attention: 0.05 * valued(S) });
        const isNew = Memory.learn(S.memory, action === 'meal' ? FAV_KEY[D.kind] : favKey, chosen, now);
        if (action === 'meal') S.memory.known.food = chosen;
        key = isNew ? (action === 'meal' ? 'care_mealFav' : 'care_playFav') : key;
        out.fav = true;
      }
    }
    // (after a run of comfort food, another: they'd not say no, but they could do with something green)
    if (D && !out.fav && D.good < 0 && diet <= -0.4 && key === 'care_meal') key = 'care_mealGreens';
    if (D) { out.kind = D.kind; out.good = D.good; }
    // (their favourite every time: three of the last four meals you made them)
    if (D) { const fm = S.flags.favMeals = (S.flags.favMeals || []).concat([out.fav ? 1 : 0]).slice(-4); if (out.fav && fm.reduce((a, b) => a + b, 0) >= 3) spoil(S, SPOIL.give.favMeals, now); }
    // (spoilt: a flat thanks for praise, a treat, the favourite they've come to expect)
    if (spoilt(S) >= SPOIL.noted && (key === 'care_praise' || key === 'care_treat' || (key === 'care_meal' && out.fav))) key = key === 'care_meal' ? 'care_mealSpoilt' : key + 'Spoilt';
    // (just after aftercare: a meal is eating with you, a cuddle sitting with you; once each)
    const tg = S.flags.together;
    if (tg && now <= tg.until && tg.left.includes(action)) {
      applyNeeds(S, Discipline.TOGETHER[action]); tg.left = tg.left.filter(x => x !== action); out.together = true;
      if (key === 'care_' + action) key = action === 'meal' ? 'care_togetherMeal' : 'care_togetherCuddle';
      Memory.add(S.memory, now, 'together', { action }, 0.3);
    }
    if (action === 'meal') {
      // (up and about, they sit down to it, and the plate goes in the sink when they've done; poorly, soup in bed, and the bowl's in the sink)
      if (S.activity.kind === 'idle' && !S.ill) { startMeal(S, now, eatMins(D, rng), false, 0, out.food); out.until = S.activity.until; }
      else S.room.dishes = Math.min(DISHES_MAX, (S.room.dishes || 0) + 1);
      const tv = ruleOfType(S, 'telly'); if (tv && !S.ill) tellyAtMeal(S, tv, now, rng, out);
    }
    // (poorly: soup in bed, a word, a cuddle, looking after them)
    if (S.ill && ['meal', 'talk', 'cuddle'].includes(action)) { out.nursed = nurse(S, now, action === 'meal' ? 'soup' : action); key = 'care_' + action + 'Ill'; }
    // (what they bargained for, doing as they were asked: given, in time)
    const O = S.flags.owed;
    if (action === 'play' && O && out.pastime === O.what && now <= O.until) { S.flags.owed = null; applyNeeds(S, { attention: 0.06, fun: 0.05 }); keptWord(S, now, 'deal', O.what); out.owed = true; key = 'care_playOwed'; }
    if (action === 'tidy') S.room.mess = c01(S.room.mess - 0.6);
    if (action === 'play' && out.pastime) { const T = today(S); if (!T.played.includes(out.pastime)) T.played.push(out.pastime); }
    // (answering bratting through care: play for mischief)
    if (action === 'play') { const m = S.pending.find(p => p.kind === 'brat' && p.act === 'mischief'); if (m) { resolveBrat(S, m, 'play', now); S.room.hidden = null; S.room.moved = false; } }
    const odd = D && ((D.kind === 'breakfast' && mealNow(S, now) === 'main') || (D.kind === 'main' && mealNow(S, now) === 'breakfast'));
    out.text = out.text || line(S, key, rng, { fav: out.fav, comfort: !!(D && D.good < 0), good: !!(D && D.good > 0), odd, fills: work && art(S).wip ? drawFills(art(S).wip) : favKey && out[favKey] ? { [favKey]: out[favKey] } : {} });
    out.effect = k; out.key = key;
    Memory.add(S.memory, now, 'care', action === 'meal' && out.food ? { action, food: out.food } : { action }, 0.2);
    return out;
  });
}
function tellyAtMeal(S, rule, t, rng, out) {
  if (rng.chance(Rules.chance(rule, ruleCtx(S)))) { const b = breach(S, rng, rule, 'caught', t); b.knownAt = t; out.breach = b.id; if (S.activity.kind === 'eating') S.activity.tv = true; }
  else { kept(S, rule, t); out.kept = rule.id; }
}

// ── Bratting, answered ──
function resolveBrat(S, p, response, now) {
  const H = Brat.handle(p.act, response, p.playful);
  applyNeeds(S, H.needs); applyRel(S, H.rel);
  if (p.playful) S.flags.playUrge = r3(c01((S.flags.playUrge || 0) + H.urge));
  if (p.act === 'sulk' && H.ends) S.flags.sulkUntil = 0;
  // (a sulk over nothing: attention rewards it; not giving in holds the line, and isn't held against you as much)
  if (p.act === 'sulk' && p.idle) {
    if (response === 'attention') spoil(S, SPOIL.give.sulk, now);
    else if (response === 'ignore' || response === 'firm') { spoil(S, -SPOIL.hold.sulk, now); applyRel(S, { resentment: -0.03 }); }
  }
  S.pending = S.pending.filter(x => x !== p);
  Memory.add(S.memory, now, 'bratHandled', { act: p.act, response, right: H.right, playful: !!p.playful }, 0.3);
  return H;
}
function handleBrat(S, id, response, now) {
  advance(S, now, { present: true });
  const p = S.pending.find(x => x.id === id && x.kind === 'brat'); if (!p) return null;
  // (in fun: later. It stays, owed a day (what it broke stays on the list as long), and they know it's coming. Once only.)
  if (response === 'later') {
    if (!p.playful || p.later) return null;
    const E = Brat.handle(p.act, 'later', true); applyNeeds(S, E.needs); S.flags.playUrge = r3(c01((S.flags.playUrge || 0) + E.urge));
    p.later = now; p.owed = now + LATER_HOURS * HOUR;
    const b = p.breach && S.breaches.find(x => x.id === p.breach); if (b && b.status === 'known') b.knownAt = now;
    Memory.add(S.memory, now, 'bratLater', { act: p.act }, 0.2);
    return { right: true, later: true, breach: p.breach || null, playful: true, text: line(S, 'play_later') };
  }
  const followed = !!p.later;
  const H = resolveBrat(S, p, response, now);
  // (later, and you came back to it: you meant it)
  if (followed && response !== 'ignore') keptWord(S, now, 'later', p.act);
  // (a mischief answered at all: what was hidden comes back and the furniture goes back; firmness has them clear up the mess too)
  if (response !== 'ignore' && p.act === 'mischief') { S.room.hidden = null; S.room.moved = false; if (response === 'firm' && p.mischief === 'mess') S.room.mess = c01(S.room.mess - 0.3); }
  // (the telly or a game put on in front of you, grounded: firmness, and it goes off)
  if (response === 'firm' && p.rule === Rules.GROUNDED.id && S.pastime && S.pastime.sneak === p.breach) stopPastime(S, now);
  // (a chore refused to your face: firmness, and they go and do it)
  const started = response === 'firm' && p.chore ? (S.told = (S.told || []).filter(x => x.what !== p.chore), doTold(S, p.chore, now, false)) : false;
  return { right: H.right, breach: p.breach || null, did: response === 'firm' && p.chore && !started ? p.chore : null, started: started ? p.chore : null,
    until: started ? S.activity.until : null, playful: !!p.playful, followed };
}
// (a request of theirs, answered: a treat, asked for properly)
function answer(S, id, yes, now) {
  const p = S.pending.find(x => x.id === id && x.kind === 'request'); if (!p) return null;
  S.pending = S.pending.filter(x => x !== p);
  // (the cream: yes is seeing to it, World.checkMarks then World.salve; not now, and they feel brushed off, a little, and don't ask again soon)
  if (p.what === 'salve') { if (!yes) { applyRel(S, { comfort: -0.01 }); S.flags.askedSalve = now; } return { ok: true, what: 'salve' }; }
  // (a scene: yes is the scene, there and then (World.sceneStart, asked); not now, and it's fine, a little flat, and not again for a while)
  if (p.what === 'maintenance' || p.what === 'scene') {
    // (yes, but in fun it can't be now, after all: they take it back themselves, and that's all. Maintenance is maintenance)
    const no = yes && p.what === 'scene' && sceneNo(S, now);
    if (no) return { ok: true, what: p.what, withdrawn: no, text: withRng(S, rng => line(S, no === 'sore' ? 'askScene_withdrawSore' : 'askScene_withdraw', rng)) };
    // (an implement named: one open for them, not theirs yet, and asking for it is their yes to it)
    const k = p.implement, bid = yes && k && !Sub.allows(S.sub, 'spanking', k) && gateOpen(S, now).includes(k) && consent(S, k, now, { by: 'bid' }).yes;
    if (yes) return { ok: true, what: p.what, scene: p.what === 'maintenance' ? 'maintenance' : SCENES[p.role] ? p.role : 'asked', implement: k && Sub.allows(S.sub, 'spanking', k) ? k : undefined, bid: !!bid };
    applyNeeds(S, { attention: -0.01 }); if (p.what === 'maintenance') applyRel(S, { comfort: -0.005 }); S.flags.askedScene = now;
    return { ok: true, what: p.what, text: withRng(S, rng => line(S, 'askScene_no', rng)) };
  }
  // (a cuddle: yes, and it's one (World.cuddleStart, asked); a need, met, never spoils, and a whine given in to does. Not now: a whine,
  // and that's a line held; a real need, and they feel brushed off)
  if (p.what === 'cuddle') {
    if (yes) { cuddleAsked(S, p); return { ok: true, what: 'cuddle', cuddle: true, whine: !!p.whine }; }
    if (p.whine) { spoil(S, -SPOIL.hold.cuddle, now); applyRel(S, { defiance: 0.005 }); } else { applyNeeds(S, { attention: -0.02 }); applyRel(S, { comfort: -0.01 }); }
    return { ok: true, what: 'cuddle', whine: !!p.whine, text: withRng(S, rng => line(S, p.whine ? 'askCuddle_noWhine' : 'askCuddle_no', rng)) };
  }
  // (their privileges back: yes, and they're back (World.unground); not yet, and earned, they take it; whined for, it's a line held)
  if (p.what === 'privileges') {
    if (yes) return Object.assign(unground(S, now, { asked: true }), { what: 'privileges' });
    if (p.whine) { spoil(S, -SPOIL.hold.back, now); applyRel(S, { defiance: 0.005 }); } else applyNeeds(S, { structure: 0.02 });
    return { ok: true, what: 'privileges', whine: !!p.whine, text: withRng(S, rng => line(S, p.whine ? 'askBack_noWhine' : 'askBack_no', rng)) };
  }
  if (yes) { applyNeeds(S, { fed: 0.08, fun: 0.1, attention: 0.04 }, valued(S)); applyNeeds(S, { structure: 0.02 }); spoil(S, SPOIL.give.treatAsked, now); }
  else { applyRel(S, { defiance: 0.01 }); spoil(S, -SPOIL.hold.treatNo, now); }
  return { ok: true, what: 'treat' };
}

// ── Evidence, found and asked about ──
function find(S, evId, now) {
  advance(S, now, { present: true });
  const e = S.evidence.find(x => x.id === evId); if (!e) return null;
  e.found = true; const b = S.breaches.find(x => x.id === e.breach);
  let lie = null;
  if (e.proof >= 1 && b && b.status === 'unknown') {
    b.status = 'known'; b.knownAt = now;
    // (asked if there was anything to tell you, they said there wasn't: that's a lie, shown up)
    if (b.denied) { const l = breach(S, null, Rules.HONESTY, 'caught', now, { about: b.id }); l.knownAt = now; lie = l.id; }
  }
  return { evidence: e, known: !!(b && b.status === 'known'), lie };
}
// (asked: they own up, or deny it. Honesty rises with trust and submission; it falls with slyness, defiance and resentment, and once
// their feelings for you are hurt)
function honesty(S) {
  const R = S.rel, p = S.sub;
  return clamp(0.35 + 0.4 * R.comfort + 0.2 * R.submission - 0.4 * p.resist.covert - 0.3 * R.defiance - 0.3 * R.resentment - 0.3 * Math.max(0, WARM - R.desire)
    + (p.reasons.includes('guilt') ? 0.15 : 0), 0.05, 0.95);
}
function ask(S, evId, now) {
  advance(S, now, { present: true });
  const e = S.evidence.find(x => x.id === evId); if (!e) return null;
  const b = S.breaches.find(x => x.id === e.breach), rule = ruleById(S, b.rule);
  return withRng(S, rng => {
    const honest = honesty(S);
    e.found = true;
    if (rng.chance(honest)) { b.status = 'known'; b.how = 'owned'; b.knownAt = now; e.gone = true; S.evidence = S.evidence.filter(x => !x.gone); return { answer: 'owned', text: line(S, 'confess', rng, { rule }) }; }
    b.denied = true; return { answer: 'denied', text: line(S, 'deny', rng, { rule }) };
  });
}
// (pressed on a denial: the evidence shows it, as surely as it's proof; a lie shown up is its own breach)
function press(S, evId, now) {
  advance(S, now, { present: true });
  const e = S.evidence.find(x => x.id === evId); if (!e) return null;
  const b = S.breaches.find(x => x.id === e.breach);
  return withRng(S, rng => {
    if (!b.denied) return { shown: false };
    if (!rng.chance(e.proof)) return { shown: false, text: line(S, 'deny', rng) };
    b.status = 'known'; b.how = 'evidence'; b.knownAt = now; e.gone = true; S.evidence = S.evidence.filter(x => !x.gone);
    const lie = breach(S, rng, Rules.HONESTY, 'caught', now, { about: b.id }); lie.knownAt = now;
    return { shown: true, lie: lie.id, text: line(S, 'admit', rng) };
  });
}
// (taken at their word: if they lied, it worked, and they learn that it can)
function believe(S, evId, now) {
  const e = S.evidence.find(x => x.id === evId); if (!e) return null;
  const b = S.breaches.find(x => x.id === e.breach);
  S.evidence = S.evidence.filter(x => x !== e);
  if (b && b.status === 'unknown') gotAway(S, b, now, []);
  return { ok: true };
}

// ── Consequences ──
// (how serious what's being answered is, together: the worst, and a third of each other's, up to one and a half more; never more than a
// firm spanking within the usual terms can answer)
const SEV_MAX = 3.3, SEV_REST = 1 / 3, SEV_REST_MAX = 1.5;
// (the same rule broken again within a day of being dealt with for it, in earnest, fairly: when, and what it was given. Their word, or a
// consequence for nothing, isn't dealing with it.)
function againOf(S, b) {
  if (!b || b.playful) return null;
  let A = null;
  for (const x of S.breaches) {
    const D = x.dealt;
    if (x === b || x.rule !== b.rule || x.status !== 'dealt' || !D || x.playful || D.verdict === 'word' || D.verdict === 'unwarranted') continue;
    if (D.t <= b.t && b.t - D.t < Discipline.AGAIN.hours * HOUR && (!A || D.t > A.t)) A = D;
  }
  return A;
}
const again = (S, id) => againOf(S, S.breaches.find(b => b.id === id));
function combined(S, bs) {
  const sev = bs.map(b => Discipline.severity(b, ruleById(S, b.rule), { repeats: S.breaches.filter(x => x !== b && !x.playful && x.rule === b.rule && x.t < b.t && b.t - x.t < 7 * DAY && x.status !== 'unknown').length, again: againOf(S, b) })).sort((a, b) => b - a);
  return sev.length ? Math.min(SEV_MAX, sev[0] + Math.min(SEV_REST_MAX, SEV_REST * sev.slice(1).reduce((a, b) => a + b, 0))) : 0;
}
// (what a correction you got wrong cost: before it, their grudge and trust; after it, how much more grudge, and how much less trust, for
// owning up to it (World.ownUp))
const took = (S, was) => (was ? { res: r3(Math.max(0, S.rel.resentment - was.res)), com: r3(Math.max(0, was.com - S.rel.comfort)) } : { res: S.rel.resentment, com: S.rel.comfort });
// (for the menu: how serious the known breaches given are together)
const severity = (S, ids) => r3(combined(S, (ids || []).map(id => S.breaches.find(b => b.id === id && b.status === 'known')).filter(Boolean)));
function consequence(S, ids, kind, opts, now) {
  advance(S, now, { present: true });
  if (S.ill) throw new Error('{Theyre} poorly. It’ll keep till {theyre} better.');
  if (isOut(S)) throw new Error('{Theyre} at work. It’ll keep till {theyre} home.');
  if (occupied(S)) throw new Error(S.activity.kind === 'eating' ? '{Theyre} eating. It’ll keep till {theyre} done.' : '{Theyre} in the middle of a chore. It’ll keep till {theyre} done.');
  if (!Sub.allows(S.sub, kind)) throw new Error('That isn’t in your terms with {them}.');
  if (kind !== 'warning') stopPastime(S, now);
  const o = opts || {}, bs = (ids || []).map(id => S.breaches.find(b => b.id === id && b.status === 'known')).filter(Boolean);
  const sev = combined(S, bs), mainRule = bs.length ? ruleById(S, bs[0].rule) : null;
  if (kind === 'spanking') {
    if (o.implement && !Sub.allows(S.sub, 'spanking', o.implement)) throw new Error('That isn’t in your terms with {them}.');
    // (the paddle and the belt: counted, a stroke at a time, as many as you set; with attitude in the count, the more sour or defiant they are)
    // (attitude: how much of it there'd be in a count, now or once it's moved over the arm partway)
    const impl = o.implement || 'hand', R = Discipline.DETAILS.spanking.strokes, attitude = Math.round(3 * c01(sourness(S) + 0.5 * Math.max(0, S.rel.defiance - 0.5)));
    const counted = COUNTED_WITH.includes(impl) ? { n: Math.round(clamp(o.strokes || R[2], R[0], R[1])), attitude } : null;
    const position = positionFor(impl, o.position);
    S.scene = { kind, ids: bs.map(b => b.id), sev, rule: mainRule ? mainRule.id : null, t: now, implement: impl, position, counted };
    // (open for them: their bid for it, as it starts; or, this one taking them past one, their offer partway through. And what you could
    // pick partway, asking first)
    const { bid, offer } = withRng(S, rng => { const b = bidFor(S, impl, sev, rng); return { bid: b, offer: b ? null : offerFor(S, impl, now, rng) }; });
    if (bid) S.scene.bid = bid.implement;
    return { scene: { profile: S.sub, rel: Object.assign({}, S.rel), marks: Object.assign({}, S.marks), implement: impl, position, rule: mainRule, counted, attitude, bid, offer, open: gateOpen(S, now) } };
  }
  return withRng(S, rng => {
    const w = Discipline.weight(kind, o), F = Discipline.fit(w, sev);
    // (refused: the consequence isn't taken, and refusing it is a breach of its own. An early night already due is told as bed, now, and
    // answered as that is, refusal and all (toldBed))
    const due = kind === 'earlyBed' && earlyDue(S, o, now);
    if (!due && rng.chance(Discipline.defyChance(S.rel, kind))) {
      const d = breach(S, rng, Rules.DEFIED, 'caught', now); d.knownAt = now;
      Memory.add(S.memory, now, 'refused', { kind }, 0.6);
      return { refused: true, breach: d.id, text: line(S, 'refuse', rng) };
    }
    const E = Discipline.effects(F.verdict, sev, F.diff), was = took(S);
    applyNeeds(S, E.needs); applyRel(S, E.rel); settle(S, bs, now, F.verdict, kind, w);
    if (F.verdict === 'unwarranted') Memory.add(S.memory, now, 'unfair', Object.assign({ kind }, took(S, was)), 0.8);
    if (F.verdict === 'harsh') Memory.add(S.memory, now, 'harsh', Object.assign({ kind }, took(S, was)), 0.6);
    Memory.add(S.memory, now, 'consequence', { kind, verdict: F.verdict }, 0.5);
    const out = { verdict: F.verdict, diff: F.diff, weight: r3(w), severity: r3(sev), text: line(S, 'take_' + kind, rng, { rule: mainRule }) || line(S, 'warned', rng) };
    const after = { id: uid(S, 'p'), kind: 'aftercare', t: now, consequence: kind, weight: w, rule: mainRule ? mainRule.id : null, outcome: 'done', compliance: E.rel.compliance || 0, sev: r3(sev), ids: bs.map(b => b.id) };
    switch (kind) {
      case 'warning': break;      // (said, and left there: no aftercare, and none needed)
      case 'privileges':
        // (and its aftercare once they have them back, when they're up and about)
        ground(S, now, now + (o.hours || 24) * HOUR); S.flags.afterGrounded = (S.flags.afterGrounded || []).concat([after]); out.aftercareBack = S.flags.groundedUntil; break;
      case 'earlyBed': {
        // (and its aftercare the morning after, when they wake)
        const bed = Rules.minutesOf(ruleOfType(S, 'bedtime') ? ruleOfType(S, 'bedtime').params.time : S.schedule.bed);
        S.flags.earlyBed = (bed - 60 * (o.hours || 1) + 1440) % 1440; S.flags.earlyBedDay = dayOf(now - 6 * HOUR, S.clock.tz);
        S.flags.afterWake = (S.flags.afterWake || []).concat([after]); out.aftercareMorning = true; out.bedAt = S.flags.earlyBed;
        // (its time come already: bed, now, as they'd answer being told to; else they go at its time)
        if (due) { out.bedNow = toldBed(S, now, rng); out.text = out.bedNow.text; }
        break;
      }
      case 'corner': case 'lines': {
        const mins = kind === 'corner' ? (o.minutes || 10) : Math.ceil((o.count || 20) * 0.5);
        S.activity = { kind, since: now, until: now + mins * MIN, after }; if (kind === 'lines') S.activity.count = o.count || 20;
        if (kind === 'corner' && o.bare && Sub.allows(S.sub, 'corner', 'bare')) S.activity.bare = true;
        out.until = S.activity.until; break;
      }
    }
    return out;
  });
}
// (dealt with: when, with what, and how it fitted; the same rule again within a day weighs more for it)
function settle(S, bs, now, verdict, kind, w) {
  for (const b of bs) { b.status = 'dealt'; b.dealt = { t: now, kind, weight: r3(w || 0), verdict }; const r = ruleById(S, b.rule); if (r && !r.builtIn) Rules.dealt(r); }
  Memory.add(S.memory, now, 'served', { n: bs.length }, 0.3);
  // (a consequence carried out holds the line; a second warning for the same thing within two days, with nothing behind the first, spoils)
  if (kind !== 'warning') spoil(S, -SPOIL.hold.consequence, now);
  else if (bs.some(b => S.breaches.some(x => !bs.includes(x) && x.rule === b.rule && x.dealt && now - x.dealt.t < 48 * HOUR && x.dealt.kind === 'warning')
    && !S.breaches.some(x => x.rule === b.rule && x.dealt && x.dealt.kind !== 'warning' && now - x.dealt.t < 48 * HOUR))) { spoil(S, SPOIL.give.warning, now); S.flags.hollowWarning = now; }
  // (cheek answered with a consequence that fits it, or a lighter one: what they were after, all along)
  if (bs.some(b => b.playful) && (verdict === 'fair' || verdict === 'lenient')) {
    applyNeeds(S, { attention: 0.06, fun: 0.06 }); applyRel(S, { desire: 0.01 }); S.flags.playUrge = 0;
    Memory.add(S.memory, now, 'playAnswered', {}, 0.3);
  }
}
function finishConsequence(S, t, rng, ev, present, o) {
  if (S.activity.play) return finishPlayCorner(S, t, rng, ev, present, o);
  const A = S.activity; S.activity = { kind: 'idle', since: t };
  // (lines or corner time after a spanking: what it does, once it's done)
  if (A.follow) { const E = Discipline.follow(A.follow, S.rel); applyNeeds(S, E.needs); applyRel(S, E.rel); }
  // (lines: handed to you to check, and aftercare once you have (World.checkLines). Corner time: aftercare now.)
  const L = A.kind === 'lines' ? linesOutcome(S, A, rng) : null;
  if (L) { const p = Object.assign({ id: uid(S, 'p'), kind: 'lines', t, after: A.after }, L); S.pending.push(p); }
  else S.pending.push(A.after);
  // (how they come out of it: js/world.js's servedMood. Sour, to your face, is back-talk: the manners rule broken, if it's a rule)
  // (called a day early, or after a top-up: as you left it, said as it was)
  const mood = (o && o.mood) || servedMood(S, A, rng), e = { t, type: 'served', kind: A.kind, mood, aftercare: A.after.id };
  e.text = o && o.key ? line(S, o.key, rng) : line(S, (A.kind === 'corner' ? 'corner_done' : 'lines_done') + (L && L.how !== 'done' ? '_' + L.how + (L.how === 'short' && !L.owned ? '_sly' : '') : mood === 'quiet' ? '' : '_' + mood), rng);
  if (L) e.lines = { how: L.how, written: L.written, count: L.count };
  if (A.kind === 'corner') e.corner = { calls: A.calls || 0, added: Math.round((A.added || 0) / MIN), bare: !!A.bare, topUps: A.topUps || 0 };
  if (mood === 'sour') {
    applyRel(S, { defiance: 0.01 });
    const m = present !== false && ruleOfType(S, 'manners');
    if (m) { const b = breach(S, rng, m, 'caught', t, { deliberate: true }); b.knownAt = t; e.breach = b.id; }
  }
  Memory.add(S.memory, t, 'served', { kind: A.kind, mood }, 0.3);
  ev.push(e);
}
// (a race forfeit's corner time, done: play, so no aftercare and nothing on the list. They come out of it quiet, cheeky if they're warm and
// playful, or grumbling if they're sour, and that's only a grumble. Not here, it ends when you go, as a game at the table does.)
function finishPlayCorner(S, t, rng, ev, present, o) {
  const A = S.activity; S.activity = { kind: 'idle', since: t };
  const pl = S.sub.traits.playful == null ? 0.5 : S.sub.traits.playful;
  const mood = o && o.mood ? (o.mood === 'contrite' ? 'quiet' : o.mood) : sourness(S) >= SOUR && rng.chance(0.6) ? 'sour' : feeling(S) === 'warm' && rng.chance(c01(0.25 + 0.6 * (pl - 0.4) + 0.4 * (S.flags.playUrge || 0))) ? 'cheeky' : 'quiet';
  if (present !== false) { applyNeeds(S, { attention: 0.03, structure: 0.02 }); applyRel(S, { submission: 0.005 }); }
  const e = { t, type: 'served', kind: 'corner', play: true, mood, early: present === false && t < A.until, corner: { calls: A.calls || 0, added: Math.round((A.added || 0) / MIN), bare: !!A.bare } };
  e.text = present === false ? null : line(S, o && o.key ? o.key : 'race_cornerDone' + (mood === 'quiet' ? '' : '_' + mood), rng);
  ev.push(e);
}
// ── Lines, not always as they should be ──
// They write them out on their own, and you check the page when they hand it over. How likely they are to fall short is how they are: sour,
// defiant or wilful, likelier; compliant and giving way to you, less; after a spanking that reached them, much less. Watched, it's a quarter as
// likely; unwatched, as likely as it gets. Their nature says how: outright (overt), they stop short, or give up partway and down tools, which is
// refusing a consequence (Rules.DEFIED); on the quiet (covert), a scrawl, or the line changed. Checked, you take them, or have them done again,
// properly: taken as they are, they got away with it; again, they learn you look (World.checkLines). Unchecked in LINES_CHECK, they're taken.
const LINES_QUIT = 0.25, LINES_CHECK = HOUR;
function linesRisk(S, A) {
  const R = S.rel, spent = A.follow && !(A.after && A.after.mood === 'unbroken') ? 0.4 : 1, rs = S.sub.resist;
  const r = c01(0.12 + 0.7 * sourness(S) + 0.5 * Math.max(0, R.defiance - 0.3) + 0.25 * ((S.sub.meters.wilfulness || 0.4) - 0.4) - 0.45 * (R.compliance || 0) - 0.2 * R.submission) * spent * (A.again ? 0.5 : 1);
  return { all: r, overt: r * (0.4 + rs.overt), covert: r * (0.4 + rs.covert) };
}
// (a generator of its own, so the rest of the day plays out as it would have)
const linesRng = (S, t) => Rng.create(((S.seed >>> 0) ^ Math.imul(Math.floor(t / STEP) + 7919, 2654435761)) >>> 0);
function linesStep(S, t0, t1, present, rng, ev) {
  const A = S.activity, dt = Math.max(0, Math.min(t1, A.until) - Math.max(t0, A.since)) / MIN;
  if (present) A.watched = (A.watched || 0) + dt;
  if (t1 < A.until) { const r = linesRng(S, t1); if (r.chance(LINES_QUIT * linesRisk(S, A).overt * (present ? 0.35 : 1) * dt / 10)) quitLines(S, t1, present, r, ev); return; }
  finishConsequence(S, t1, rng, ev, present);
}
// (given up partway: the pen down, the pad pushed away. Refusing a consequence, on the list; after a spanking, its aftercare still stands)
function quitLines(S, t, present, rng, ev) {
  const A = S.activity, count = A.count || 20, written = Math.max(0, Math.floor(count * (t - A.since) / (A.until - A.since)));
  S.activity = { kind: 'idle', since: t };
  const d = breach(S, rng, Rules.DEFIED, 'caught', t); d.knownAt = t;
  applyRel(S, { defiance: 0.01 }); Memory.add(S.memory, t, 'refused', { kind: 'lines' }, 0.6);
  if (A.follow) S.pending.push(A.after);
  ev.push({ t, type: 'linesQuit', written, count, present: present !== false, breach: d.id, text: line(S, 'lines_quit', rng) });
}
// (how the page comes out: done; short (and whether they own it); sloppy; or the line changed)
function linesOutcome(S, A, _rng) {
  const rng = linesRng(S, A.until + 1), count = A.count || 20, total = Math.max(1, (A.until - A.since) / MIN), w = c01((A.watched || 0) / total), R = linesRisk(S, A), rs = S.sub.resist;
  const rule = A.after && A.after.rule ? ruleById(S, A.after.rule) : null, base = { count, written: count, rule: rule ? rule.type : null, again: !!A.again };
  if (!rng.chance(c01((R.overt + R.covert) / 2 * (1 - 0.75 * w)))) return Object.assign(base, { how: 'done' });
  const how = rng.weighted([['short', 0.4 + rs.overt], ['sloppy', 0.5 + rs.covert], ['wrong', 0.2 + rs.covert + (feeling(S) === 'warm' && (S.flags.playUrge || 0) > 0.4 ? 0.4 : 0)]]);
  return Object.assign(base, { how, written: how === 'short' ? Math.max(1, Math.round(count * (0.45 + 0.4 * rng.next()))) : count, owned: how === 'short' && rng.chance(0.3 + 0.7 * rs.overt - 0.5 * rs.covert),
    playful: how === 'wrong' && feeling(S) === 'warm' && (S.flags.playUrge || 0) > 0.4 });
}
// (you've looked at the page: 'accept', or 'again' (only if they're not right). Taken, aftercare's next; again, they do them again, or refuse)
function checkLines(S, id, answer, now) {
  advance(S, now, { present: true });
  const p = S.pending.find(x => x.id === id && x.kind === 'lines'); if (!p) return { ok: false, reason: 'gone' };
  if (answer === 'again' && p.how === 'done') return { ok: false, reason: 'done' };
  if (answer === 'again' && (asleep(S) || isOut(S) || busy(S))) return { ok: false, reason: S.activity.kind };
  return withRng(S, rng => {
    S.pending = S.pending.filter(x => x !== p);
    if (answer !== 'again') {
      S.pending.push(Object.assign(p.after, { t: now }));
      if (p.how === 'done') { applyNeeds(S, { structure: 0.02 }); Memory.add(S.memory, now, 'linesGood', {}, 0.2); }
      else { applyRel(S, { compliance: -0.03 }); Memory.add(S.memory, now, 'letSlide', { what: 'lines', how: p.how }, 0.3); }
      return { ok: true, taken: true, text: line(S, 'lines_taken_' + (p.how === 'done' ? 'done' : p.playful ? 'wrong_fun' : 'let'), rng) };
    }
    // (again, properly: refused, that's refusing a consequence; done, it's held the line)
    if (rng.chance(Math.min(0.6, 1.2 * Discipline.defyChance(S.rel, 'lines')))) {
      const d = breach(S, rng, Rules.DEFIED, 'caught', now); d.knownAt = now; Memory.add(S.memory, now, 'refused', { kind: 'lines' }, 0.6);
      return { ok: true, refused: true, breach: d.id, text: line(S, 'lines_again_refuse', rng) };
    }
    applyNeeds(S, { structure: 0.04 }); applyRel(S, { compliance: 0.03 });
    if (p.playful) { S.flags.playUrge = r3(c01((S.flags.playUrge || 0) - 0.3)); applyRel(S, { desire: 0.01 }); }
    stopPastime(S, now);
    const mins = Math.ceil(p.count * 0.5);
    S.activity = { kind: 'lines', since: now, until: now + mins * MIN, after: p.after, count: p.count, again: true };
    Memory.add(S.memory, now, 'linesAgain', { how: p.how }, 0.3);
    return { ok: true, until: S.activity.until, text: line(S, p.playful ? 'lines_again_fun' : 'lines_again', rng) };
  });
}
// ── Corner time, done properly ──
// Hands on their head, facing the wall, and bare if you said so (and their terms allow it). Watched, they don't keep perfectly still, for
// one of two reasons, and it looks the same either way. Their attitude: the sourer, more defiant, less compliant or more restless for play
// they are, the more they fidget, less after a spanking that reached them and less each time you've had to say something. Or it's got hard
// to hold (cornerStrain): their arms tire the longer they've had them up, a sore seat wants rubbing, and tiredness tells. Either way they
// shift their weight, let their hands slip, look back over their shoulder, or, sore, rub; on the sprite, for a few seconds. Caught at it
// (World.cornerCall), they answer: sorry; sour; it's hard, really (their arms, their seat, tired out); or, put on, a plea that it's too much.
// What they say hints at which it was; it's yours to read, and to answer (World.cornerChoose): a reminder; more time (two minutes, three if
// they'd relaxed while you weren't looking, ten more at most); call it a day; or, the second time or more, back over your knee for a
// top-up, then back to finish their time, or that's enough. It's the same thing they're there for, not a new one, weighed together with
// what it's had already (World.spanked): attitude, and it's fair; hard to hold, really, and it's harsh, however short. More time for what
// they couldn't help is unkind; calling it a day for it is kind, and they trust you more; calling it a day for attitude teaches them it
// works. Still as they should be, a tap is a check-in instead (World.cornerCheck): how they're holding up, and yours to leave them to it or
// call it a day.
// Unwatched, they may relax: hands down, or sat on the floor. Back in sight, they may hear you coming and be as they should be; else it's
// there to see, till they notice you. Or they slip off out of the corner altogether: refusing a consequence, on the list, as giving up on
// lines is. Each fifteen seconds' doing is worked out on its own, by its own generator, so it's the same however often it's asked, and the
// rest of the day plays out as it would have.
// A race forfeit's corner time is play: the same, with a minute more for more time (two, caught relaxing), five at most; back over your knee
// is their attitude called, a rule broken, and a real correction there and then, as with a forfeit (or on the list, if a spanking isn't in
// their terms); and it ends when you go.
const CORNER = { bucket: 15000, add: 2 * MIN, caught: 3 * MIN, addMax: 10 * MIN, quiet: 45000, seen: 30000, leave: 0.2, again: 2, topUps: 2, hard: 0.5, check: 2 * MIN, pend: 3 * MIN, hold: 30 * MIN,
  play: { add: MIN, caught: 2 * MIN, addMax: 5 * MIN } };
const cornerRng = (S, A, n) => Rng.create(((S.seed >>> 0) ^ Math.imul(((Math.floor(A.since / 1000) >>> 0) + Math.imul(n, 7919)) >>> 0, 2654435761)) >>> 0);
// (how hard it's got to hold, 0..1, and what tells most: arms tiring the longer they've had them up (from the start, or since they last had
// them down, or came back from a top-up), little for the first two minutes and real by a quarter of an hour; a sore seat (tender), less with
// cream on; and tiredness)
function cornerStrain(S, A, t) {
  const held = Math.max(0, t - (A.armsFrom || A.since)) / MIN, arms = c01((held - 2) / 12);
  const seat = tender(S) ? c01(0.3 + 0.8 * marksTop(S)) * (salved(S, t) ? 0.5 : 1) : 0, tired = c01((0.4 - S.needs.rest) / 0.3);
  const P = { arms: 0.55 * arms, seat: 0.35 * seat, tired: 0.25 * tired }, part = Object.keys(P).reduce((a, k) => (P[k] > P[a] ? k : a), 'arms');
  return { strain: r3(c01(P.arms + P.seat + P.tired)), arms: r3(arms), seat: r3(seat), tired: r3(tired), part };
}
// (how much they're fighting it: sour, defiant, not one to comply, restless for play; less after a spanking that reached them, less each
// time you've called them on it, and less again after a top-up)
function cornerAttitude(S, A) {
  const R = S.rel, spent = A.follow && !(A.after && A.after.mood === 'unbroken') ? 0.6 : 1;
  const r = 0.05 + 0.35 * sourness(S) + 0.2 * Math.max(0, R.defiance - 0.4) + 0.1 * (1 - (R.compliance || 0)) + 0.1 * (S.flags.playUrge || 0);
  return clamp(r * spent * Math.max(0.3, 1 - 0.15 * (A.calls || 0) - 0.3 * (A.topUps || 0)), 0, 0.45);
}
const strainPart = St => 0.35 * St.strain * St.strain;
// (what they're doing in the corner just now: null, still with their hands on their head; or { act: 'fidget' | 'hands' | 'peek' | 'rub', n,
// cause: 'attitude' | 'strain', part } for a few seconds; or, relaxed while you weren't watching, { act: 'hands' | 'sat', relaxed: true }
// till they're called on it or notice you. Nothing while they're over your knee for a top-up.)
function cornerAct(S, now) {
  const A = S.activity; if (A.kind !== 'corner' || !(now >= A.since) || A.held) return null;
  if (A.relaxed) return { act: A.relaxed, relaxed: true, n: -1, cause: A.relaxedWhy || 'attitude', part: A.relaxed === 'sat' ? 'tired' : 'arms' };
  const n = Math.floor((now - A.since) / CORNER.bucket);
  if (n < 1 || (A.quietUntil && now < A.quietUntil) || A.calledN === n) return null;
  // (as things stood as this fifteen seconds began, so it holds for all of it)
  const r = cornerRng(S, A, n), St = cornerStrain(S, A, A.since + n * CORNER.bucket), att = cornerAttitude(S, A), str = strainPart(St);
  if (!r.chance(Math.min(0.6, att + str))) return null;
  const t0 = A.since + n * CORNER.bucket + r.next() * 6000, t1 = t0 + 5000 + r.next() * 4000;
  if (now < t0 || now >= t1) return null;
  // (why, in proportion: hard to hold, it's what's hardest that shows; attitude, anything, and a rub if they're sore)
  if (r.chance(str / (att + str))) {
    const part = r.weighted([['arms', 0.55 * St.arms], ['seat', 0.35 * St.seat], ['tired', 0.25 * St.tired]]) || 'arms';
    const act = r.weighted(part === 'arms' ? [['hands', 3], ['fidget', 1]] : part === 'seat' ? [['rub', 3], ['fidget', 1]] : [['fidget', 2], ['hands', 1]]);
    return { act, n, cause: 'strain', part };
  }
  const rs = S.sub.resist, sore = tender(S) || !!A.follow;
  return { act: r.weighted([['fidget', 1], ['hands', 0.5 + rs.overt], ['peek', 0.4 + rs.covert]].concat(sore ? [['rub', 0.6]] : [])), n, cause: 'attitude', part: null };
}
// (what's yours to do about it: a reminder, more time if there's more to give, call it a day; and, the second time or more, back over your
// knee: for a race's corner, their attitude called; else a top-up, if a spanking's in their terms, twice at most)
const cornerCan = (S, A) => ['remind'].concat((A.added || 0) < (A.play ? CORNER.play : CORNER).addMax ? ['extend'] : [], ['call'],
  (A.calls || 0) >= CORNER.again && (A.play || (Sub.allows(S.sub, 'spanking') && (A.topUps || 0) < CORNER.topUps)) ? ['escalate'] : []);
// (how they answer being caught at it. Hard to hold, really: they say so, the more they trust you, else just sorry. Attitude: sour, if they
// are; else sorry, or, the more covert they are, a plea that it's too much, put on)
function cornerAnswer(S, x, rng) {
  if (x.cause === 'strain') return rng.chance(c01(0.45 + 0.5 * S.rel.comfort)) ? 'hurts' : 'sorry';
  if (sourness(S) >= SOUR && rng.chance(0.6)) return 'sour';
  return rng.chance(c01(0.1 + 0.5 * S.sub.resist.covert)) ? 'plea' : 'sorry';
}
// (you've called them on it: what they say, and what's yours to do about it (World.cornerChoose). Still as they should be, nothing: that's
// a check-in (World.cornerCheck))
function cornerCall(S, now) {
  advance(S, now, { present: true });
  const A = S.activity; if (A.kind !== 'corner') return { ok: false, reason: 'gone' };
  if (A.held) return { ok: false, reason: 'held' };
  const x = cornerAct(S, now); if (!x) return { ok: false, reason: 'still' };
  return withRng(S, rng => {
    A.calls = (A.calls || 0) + 1; A.quietUntil = now + CORNER.quiet; A.calledN = x.n;
    if (x.cause === 'attitude') A.attCalls = (A.attCalls || 0) + 1;
    if (x.relaxed) { A.relaxed = null; A.relaxedWhy = null; A.armsFrom = now; Memory.add(S.memory, now, 'cornerCaught', { how: x.act }, 0.4); }
    applyNeeds(S, { attention: 0.01 });
    const answer = cornerAnswer(S, x, rng);
    if (answer === 'sour') applyRel(S, { defiance: 0.005 });
    A.pend = { kind: 'call', t: now, act: x.act, relaxed: !!x.relaxed, cause: x.cause, part: x.part, answer };
    const key = answer === 'sour' ? 'corner_called_sour' : answer === 'hurts' ? 'corner_hurts_' + x.part : answer === 'plea' ? 'corner_plea' : 'corner_called_' + (x.relaxed && x.act === 'sat' ? 'sat' : x.act);
    return { ok: true, act: x.act, relaxed: !!x.relaxed, calls: A.calls, answer, sour: answer === 'sour', can: cornerCan(S, A), play: !!A.play, text: line(S, key, rng) };
  });
}
// (tapped, still as they should be: how they're holding up, in a line (fine; holding; their arms, their seat, tired out; or sour), and
// yours to leave them to it or call it a day. A little attention, once in a while.)
function cornerCheck(S, now) {
  advance(S, now, { present: true });
  const A = S.activity; if (A.kind !== 'corner') return { ok: false, reason: 'gone' };
  if (A.held) return { ok: false, reason: 'held' };
  if (cornerAct(S, now)) return { ok: false, reason: 'acting' };
  return withRng(S, rng => {
    const St = cornerStrain(S, A, now), sour = sourness(S) >= SOUR && rng.chance(0.6), hard = St.strain >= CORNER.hard;
    const how = sour ? 'sour' : hard ? St.part : St.strain >= 0.25 ? 'holding' : 'fine';
    if (!(now - (A.checkedAt == null ? -Infinity : A.checkedAt) < CORNER.check)) applyNeeds(S, { attention: 0.01 });
    A.checkedAt = now; A.pend = { kind: 'check', t: now, cause: sour ? 'attitude' : hard ? 'strain' : null, part: St.part, answer: how };
    return { ok: true, how, strain: St.strain, left: Math.max(1, Math.ceil((A.until - now) / MIN)), can: ['on', 'call'], play: !!A.play, text: line(S, 'corner_check_' + how, rng) };
  });
}
// (your answer, to what they did or said just now. 'on': left to it. 'remind': a word, and they settle. 'extend': more time; unkind, if it
// had got too much for them. 'call': a day, and its aftercare next (none for a race's); kind, if it had got too much, and it's worked, if
// it was attitude. 'escalate': back over your knee (World.spanked, then World.cornerBack); for a race's corner, their attitude called.)
function cornerChoose(S, how, now) {
  advance(S, now, { present: true });
  const A = S.activity; if (A.kind !== 'corner') return { ok: false, reason: 'gone' };
  const P = A.pend; if (!P || now - P.t > CORNER.pend || A.held) return { ok: false, reason: 'stale' };
  if (how !== 'on' && !(P.kind === 'check' ? ['call'] : cornerCan(S, A)).includes(how)) return { ok: false, reason: 'not' };
  const genuine = P.cause === 'strain', attitude = P.cause === 'attitude', C = A.play ? CORNER.play : CORNER;
  A.pend = null;
  return withRng(S, rng => {
    const out = { ok: true, how, genuine, play: !!A.play };
    if (how === 'on') return out;
    if (how === 'remind') {
      A.quietUntil = now + CORNER.quiet; applyNeeds(S, { structure: 0.01 }); if (attitude) applyRel(S, { compliance: 0.01 });
      return Object.assign(out, { text: line(S, 'corner_reminded' + (P.answer === 'sour' ? '_sour' : genuine ? '_hurt' : ''), rng) });
    }
    if (how === 'extend') {
      const more = Math.min(P.relaxed ? C.caught : C.add, Math.max(0, C.addMax - (A.added || 0)));
      A.until += more; A.added = (A.added || 0) + more; A.quietUntil = now + CORNER.quiet; applyNeeds(S, { structure: 0.01 });
      // (more time for what they couldn't help: it stings, and they mind)
      if (genuine) { applyRel(S, A.play ? { resentment: 0.015 } : { resentment: 0.03, comfort: -0.02 }); Memory.add(S.memory, now, 'cornerHard', { how: 'extended', play: A.play || undefined }, 0.3); }
      else applyRel(S, { compliance: 0.01 });
      return Object.assign(out, { added: Math.round(more / MIN), until: A.until, text: line(S, 'corner_extended' + (genuine ? '_hurt' : P.answer === 'sour' ? '_sour' : ''), rng) });
    }
    if (how === 'call') {
      // (a day called: kind, for what had got too much; for attitude, it's worked, and they'll remember that; for nothing much, a little slack)
      if (genuine) { applyRel(S, { comfort: 0.02, resentment: -0.01 }); Memory.add(S.memory, now, 'cornerEased', { play: A.play || undefined }, 0.4); }
      else if (attitude) { applyRel(S, { compliance: -0.03 }); spoil(S, SPOIL.give.letGo, now); Memory.add(S.memory, now, 'letSlide', { what: 'corner' }, 0.3); }
      else applyRel(S, { compliance: -0.01 });
      const ev = [], key = 'corner_eased' + (genuine ? '' : attitude ? '_attitude' : '_fine');
      finishConsequence(S, now, rng, ev, true, { mood: genuine ? 'contrite' : 'quiet', key });
      const e = ev[ev.length - 1]; if (e) e.early = true;
      return Object.assign(out, { served: e, aftercare: A.play ? null : A.after.id, text: e && e.text });
    }
    // (back over your knee)
    if (A.play) return raceCornerCalled(S, A, genuine, now, rng, out);
    A.held = now; A.topUps = (A.topUps || 0) + 1;
    const p = A.after, sev0 = p.sev != null ? p.sev : p.weight || 1, ids = (p.ids || []).filter(id => S.breaches.some(b => b.id === id));
    const sev = sev0 + (attitude ? 0.5 + 0.15 * Math.min(2, Math.max(0, (A.attCalls || 1) - 1)) : 0), rule = p.rule ? ruleById(S, p.rule) : null;
    S.scene = { kind: 'spanking', ids, sev: r3(sev), rule: p.rule || null, t: now, implement: 'hand', position: 'otk', topUp: { w0: p.weight || 0, follow: !!A.follow, genuine } };
    Memory.add(S.memory, now, 'cornerTopUp', { genuine: genuine || undefined, n: A.topUps }, 0.4);
    return Object.assign(out, { held: true, topUps: A.topUps, scene: { profile: S.sub, rel: Object.assign({}, S.rel), marks: Object.assign({}, S.marks), implement: 'hand', position: 'otk', rule,
      attitude: Math.round(3 * c01(sourness(S) + 0.5 * Math.max(0, S.rel.defiance - 0.5))), warm: A.follow ? 0.75 : 0, open: gateOpen(S, now) },
      text: line(S, 'corner_topUp' + (P.answer === 'sour' ? '_sour' : genuine || P.answer === 'hurts' || P.answer === 'plea' ? '_plea' : ''), rng) });
  });
}
// (a race's corner, their attitude called, the second time or more: play no more. A rule broken (no back-talk, if it's one of yours; else
// playing fair), and a real correction for it there and then, from cold, as with a forfeit: or on the list, if a spanking isn't in their
// terms. It had got too much for them, really: that's unfair, and it's a spanking they didn't earn)
function raceCornerCalled(S, A, genuine, now, rng, out) {
  S.activity = { kind: 'idle', since: now };
  const b = breach(S, rng, ruleOfType(S, 'manners') || Rules.PLAYFAIR, 'caught', now, { deliberate: true, game: 'race', forfeit: true }); b.knownAt = now;
  applyRel(S, { defiance: 0.01 }); Memory.add(S.memory, now, 'raceCorner', { called: true }, 0.3);
  Object.assign(out, { called: true, breach: b.id, rule: b.rule, text: line(S, 'corner_topUp_race', rng) || line(S, 'scene_attitude', rng) });
  if (!Sub.allows(S.sub, 'spanking')) {
    if (genuine) { const was = took(S); applyRel(S, { resentment: 0.05, comfort: -0.03, desire: -0.02 }); Memory.add(S.memory, now, 'unfair', Object.assign({ kind: 'corner' }, took(S, was)), 0.6); }
    return Object.assign(out, { listed: true });
  }
  S.scene = { kind: 'spanking', ids: [b.id], sev: combined(S, [b]), rule: b.rule, t: now, implement: 'hand', position: 'otk', from: 'raceCorner', unfounded: genuine || undefined };
  return Object.assign(out, { scene: { profile: S.sub, rel: Object.assign({}, S.rel), marks: Object.assign({}, S.marks), implement: 'hand', position: 'otk', rule: ruleById(S, b.rule),
    attitude: Math.round(3 * c01(sourness(S) + 0.5 * Math.max(0, S.rel.defiance - 0.5))), warm: 0, open: gateOpen(S, now) } });
}
// (a top-up done (World.spanked): back to the corner, to finish their time from where they left it, arms fresh; or that's enough, and its
// aftercare next. After their word in it, that's enough, always.)
function cornerBack(S, back, now) {
  advance(S, now, { present: true });
  const A = S.activity; if (A.kind !== 'corner' || !A.held || S.scene) return { ok: false };
  const gap = Math.max(0, now - A.held); A.held = null;
  return withRng(S, rng => {
    if (back && !A.word) {
      A.until += gap; A.armsFrom = now; A.quietUntil = now + CORNER.quiet; A.calledN = null;
      return { ok: true, back: true, until: A.until, left: Math.max(1, Math.round((A.until - now) / MIN)), text: line(S, 'corner_back', rng) };
    }
    A.until = now; const ev = [];
    finishConsequence(S, now, rng, ev, true, A.word ? { mood: 'quiet', key: 'corner_done' } : { mood: 'contrite', key: 'corner_done_contrite' });
    return { ok: true, back: false, aftercare: A.after.id, served: ev[ev.length - 1], text: ev.length ? ev[ev.length - 1].text : null };
  });
}
// (you away, a corner as play or not: they stay in it, or slip out of it, by how they are (linesRisk). Slipped out, it's on the list, but only
// if you find out: back before their time's up, you find them out of it (caughtOut); after, it looks served, and it's theirs to own up to
// when asked (the tuck-in, "anything to tell me"), or not)
function cornerStep(S, t0, t1, present, rng, ev) {
  const A = S.activity;
  // (over your knee for a top-up: their time waits. Never brought back to it (the app gone partway), it ends where it was)
  if (A.held) { if (S.scene || t1 - A.held < CORNER.hold) return; A.until = Math.min(A.until, A.held); A.held = null; }
  const dt = Math.max(0, Math.min(t1, A.until) - Math.max(t0, A.since)) / MIN;
  if (present && A.slipped && t0 < A.until) return caughtOut(S, t0, rng, ev);
  if (present) {
    A.watched = (A.watched || 0) + dt;
    // (back in sight, relaxed: they may hear you first; else it's there to see, till they notice you. Either way their arms have had a rest)
    if (A.relaxed && !A.seenAt) { if (cornerRng(S, A, -1 - Math.floor(t0 / STEP)).chance(0.25 + 0.5 * S.sub.resist.covert)) { A.relaxed = null; A.armsFrom = t0; } else A.seenAt = t0; }
    else if (A.relaxed && t1 > A.seenAt + CORNER.seen) { A.relaxed = null; A.armsFrom = t1; A.missed = (A.missed || 0) + 1; }
    if (!A.relaxed) { A.seenAt = null; A.relaxedWhy = null; }
  } else if (t1 < A.until && !A.slipped) {
    A.seenAt = null;
    const r = cornerRng(S, A, 100000 + Math.floor(t1 / STEP)), att = cornerAttitude(S, A), str = strainPart(cornerStrain(S, A, t1)), risk = Math.min(0.6, att + str);
    if (r.chance(CORNER.leave * linesRisk(S, A).overt * dt / 10)) return slipOut(S, t1, r);
    if (!A.relaxed && r.chance(c01(0.2 + 1.5 * risk) * dt / 5)) {
      A.relaxed = r.chance(c01(0.15 + 1.2 * Math.max(0, 0.5 - S.needs.rest))) ? 'sat' : 'hands';
      A.relaxedWhy = r.chance(str / Math.max(1e-6, att + str)) ? 'strain' : 'attitude';
    }
  }
  if (t1 >= A.until) finishConsequence(S, t1, rng, ev, present);
}
// (out of the corner while you weren't looking: refusing a consequence, out of sight, so not yet known)
function slipOut(S, t, rng) {
  const A = S.activity; A.slipped = t; A.relaxed = null; A.seenAt = null;
  const d = breach(S, rng, Rules.DEFIED, 'hidden', t, { what: 'corner', left: Math.max(1, Math.round((A.until - t) / MIN)) });
  A.slipBreach = d.id; applyRel(S, { defiance: 0.01 });
}
// (back before their time's up, and they're not in it: refusing a consequence, on the list; after a spanking, its aftercare still stands)
function caughtOut(S, t, rng, ev) {
  const A = S.activity, d = S.breaches.find(b => b.id === A.slipBreach), left = Math.max(1, Math.round((A.until - t) / MIN));
  S.activity = { kind: 'idle', since: t };
  if (d && d.status === 'unknown') { d.how = 'caught'; d.status = 'known'; d.knownAt = t; }
  Memory.add(S.memory, t, 'refused', { kind: 'corner' }, 0.6);
  if (A.follow) S.pending.push(A.after);
  ev.push({ t, type: 'cornerLeft', left, play: !!A.play, breach: d && d.id, text: line(S, 'corner_left', rng) });
}
// (their time up, in the corner or at their lines, how they are as they come out of it. After a spanking that reached them, sorry; one that
// didn't (unbroken), and sour's likelier. Real attitude comes of resentment, defiance well up, a mood gone flat, and a spanking just had takes
// most of it out of them; the more compliant, the less. Otherwise sorry, the more submissive and compliant; or quiet. Fond of you, after
// something light and in a playful mood, a little cheek, in fun.)
function servedMood(S, A, rng) {
  const R = S.rel, spanked = !!A.follow, unbroken = !!(A.after && A.after.mood === 'unbroken');
  const sour = c01(sourness(S) + 0.6 * Math.max(0, R.defiance - 0.4) + (unbroken ? 0.25 : 0) - (spanked && !unbroken ? 0.35 : 0) - 0.3 * (R.compliance || 0));
  if (rng.chance(c01(1.2 * (sour - 0.25)))) return 'sour';
  if (spanked && !unbroken) return rng.chance(0.8) ? 'contrite' : 'quiet';
  if (rng.chance(c01(0.2 + 0.5 * R.submission + 0.4 * (R.compliance || 0) - R.defiance))) return 'contrite';
  if (!spanked && feeling(S) === 'warm' && fondness(S) > 0.4 && (S.flags.playUrge || 0) > 0.4 && rng.chance(0.4)) return 'cheeky';
  return 'quiet';
}
// ── The first evening: they test you, once, with something small, in front of you (js/ui/app.js's guide: after you've looked after them,
// they see whether you meant it). A treat taken without asking, if that's a rule; else back-talk, the room, the bed or the washing-up. Caught,
// it's on the list to answer for, like any other. Never twice, and not at all if they're not free or none of those is a rule. ──
const FIRST_TEST = ['treats', 'manners', 'tidy', 'bed', 'chores'];
const firstTestRule = S => FIRST_TEST.map(k => ruleOfType(S, k)).find(Boolean) || null;
function firstTest(S, now) {
  advance(S, now, { present: true });
  const rule = firstTestRule(S);
  if (!rule || S.flags.firstTest || S.bond.status !== 'together' || asleep(S) || isOut(S) || busy(S) || S.ill || S.scene) return [];
  return withRng(S, rng => {
    S.flags.firstTest = now;
    const b = breach(S, rng, rule, 'caught', now, { deliberate: false }); b.knownAt = now;
    return [{ t: now, type: 'breach', rule: rule.id, how: 'caught', breach: b.id, first: true, text: line(S, 'firstTest_' + rule.type, rng) || line(S, 'firstTest', rng) }];
  });
}
// ── Implements, opening: the paddle and the belt ──
// Agreed in their terms for later (Sub.LATER: S.sub.limits.later), each opens from them alone: what they've taken, and how they are. A
// ladder: the paddle opens once they've taken the rung below it (the hairbrush or the spoon) well GATE_TIMES times, the belt once they've
// taken the paddle well as often; with a rung missing from their terms, as many again for each (the belt straight from the hairbrush is
// eight), and one still for later below it waits for that one first. Taken well: a correction that was fair or light, a scene or a
// forfeit, seen through without their word or red (S.flags.took, counted as they happen; an older save's, from what they remember). With
// that, their trust in you (comfort) high enough, their feelings warm and no grudge to speak of, and a fortnight without their word, red,
// or anything unfair or too harsh.
// Past it, either of you can raise it. They may bid for it as a correction starts (bidFor), because they've earned it, or because the role
// calls for it (sceneSettle); or partway through the one that takes them past it, they offer it (offerFor, js/ui/spank.js). Their bid or
// their offer is their yes, whatever you say to it. Otherwise it's yours to pick, and the first time, you ask them (consent): yes, or not
// yet, and it can be asked again in a week. Once yes, it's in their terms, and it's never asked again: their word with it stops everything,
// as ever, and that's all. gates(S) gives where each stands.
const GATE = { paddle: { comfort: 0.6 }, belt: { comfort: 0.75 } }, TIER = { hand: 0, spoon: 1, hairbrush: 1, paddle: 2, belt: 3 };
const GATE_TIMES = 4, GATE_CALM = 14 * DAY, GATE_AGAIN = 7 * DAY;
// (a memory of impact, taken well: what it was taken with; or nothing)
function tookWell(e) {
  const d = e.d || {};
  if (e.type === 'spanking') return d.outcome !== 'word' && d.outcome !== 'red' && (d.verdict === 'fair' || d.verdict === 'lenient') ? d.implement || 'hand' : null;
  if (e.type === 'scene') return !d.word && !d.red && !d.called && d.hits ? d.implement || 'hand' : null;
  if (e.type === 'forfeit') return !d.tooHard && !d.called && d.hits ? d.implement || 'hand' : null;
  return null;
}
// (how often each has been taken well: counted from what they remember the first time it's needed, then as it happens)
function tookOf(S) {
  if (S.flags.took) return S.flags.took;
  const T = {}; for (const e of S.memory.log) { const k = tookWell(e); if (k) T[k] = (T[k] || 0) + 1; }
  return (S.flags.took = T);
}
function noteTaken(S, ev) { if (!S.flags.took) { tookOf(S); return; } const k = tookWell(ev); if (k) S.flags.took[k] = (S.flags.took[k] || 0) + 1; }
function gateSteps(S, k, t) {
  const L = S.sub.limits, T = tookOf(S), tier = TIER[k];
  const agreed = [...new Set(['hand'].concat(L.implements))].filter(j => TIER[j] != null && TIER[j] < tier), h = Math.max(...agreed.map(j => TIER[j]));
  const on = agreed.filter(j => TIER[j] === h), need = GATE_TIMES * (tier - h), have = on.reduce((n, j) => n + (T[j] || 0), 0);
  const calm = !['word', 'red', 'unfair', 'harsh'].some(type => Memory.since(S.memory, type, t) < GATE_CALM);
  // (one for later below it: that one first, and how many it'll take is counted from there)
  const first = (L.later || []).find(j => GATE[j] && TIER[j] < tier);
  const steps = first ? [{ what: 'after', of: first, ok: false }] : [{ what: 'taken', of: on, need, have: Math.min(have, need), ok: have >= need }];
  return steps.concat([{ what: 'trust', ok: S.rel.comfort >= GATE[k].comfort }, { what: 'warm', ok: feeling(S) === 'warm' && S.rel.resentment < 0.2 }, { what: 'calm', ok: calm }]);
}
function gates(S, t) {
  t = t == null ? S.clock.t : t;
  const L = S.sub.limits, A = S.flags.trustAsked || {}, F = S.flags.trust || {};
  const ahead = (L.later || []).filter(k => GATE[k]).map(k => {
    const steps = gateSteps(S, k, t), waiting = !!A[k] && t - A[k] < GATE_AGAIN;
    return { implement: k, steps, waiting, ready: S.flags.gateForce === k || (!waiting && steps.every(x => x.ok)) };
  });
  return ahead.concat(L.implements.filter(k => GATE[k]).map(k => ({ implement: k, have: true, since: F[k] || null })));
}
// (open, and theirs to say yes to: the ones you could pick now, asking first)
const gateOpen = (S, t) => (S.sub.limits.consequences.includes('spanking') ? gates(S, t).filter(x => x.ready).map(x => x.implement) : []);
// Yes, or not yet. Asked by you, the first time you pick it; or theirs, a bid or an offer (by), which is a yes. A yes puts it in their terms
// for good. (force: their offer, taken up partway through the spanking that took them past it, before it's been counted)
function consent(S, k, now, o) {
  o = o || {};
  const L = S.sub.limits;
  if (L.implements.includes(k)) return { ok: true, yes: true, implement: k, already: true };
  if (!GATE[k] || !(L.later || []).includes(k) || (!o.force && !gateOpen(S, now).includes(k))) return { ok: false, reason: 'notReady' };
  const fills = { impl: IMPL[k] }, theirs = o.by === 'bid' || o.by === 'offer', asked = S.flags.trustAsked || (S.flags.trustAsked = {});
  S.flags.gateForce = null;
  return withRng(S, rng => {
    const R = S.rel, yes = theirs || rng.chance(Math.max(0.15, Math.min(0.95, 0.65 + 2 * (R.comfort - GATE[k].comfort) + 0.25 * R.submission - R.resentment - 0.3 * R.defiance)));
    if (yes) {
      L.later = L.later.filter(x => x !== k); L.implements.push(k);
      (S.flags.trust || (S.flags.trust = {}))[k] = now; delete asked[k]; delete asked[k + 'Why'];
      applyRel(S, { comfort: 0.02, submission: 0.02 }); Memory.add(S.memory, now, 'trusted', { implement: k, by: o.by || 'you' }, 0.9);
      return { ok: true, yes: true, implement: k, text: theirs ? null : line(S, 'trust_yes', rng, { fills }) };
    }
    asked[k] = now; asked[k + 'Why'] = 'notYet'; Memory.add(S.memory, now, 'notYet', { implement: k }, 0.5);
    return { ok: true, yes: false, implement: k, text: line(S, 'trust_notYet', rng, { fills }) };
  });
}
// (as a correction starts: open, heavier than what's in your hand, and the next rung up, they may ask for it: more readily the more they
// mind you and the more serious it was, less the sourer or more defiant they are)
function bidFor(S, impl, sev, rng) {
  const k = gateOpen(S).filter(j => TIER[j] > TIER[impl]).sort((a, b) => TIER[a] - TIER[b])[0];
  if (!k || !rng.chance(c01(0.2 + 0.35 * S.rel.submission + 0.25 * Math.min(1, sev / 2) - 0.4 * S.rel.defiance - sourness(S)))) return null;
  return { implement: k, text: line(S, 'gate_bid', rng, { fills: { impl: IMPL[k] } }) };
}
// (partway through: this one, taken well, would take them past one, everything else there already; with what's in your hand the rung
// below it. Then they may offer it, once they're into it and taking it well (js/ui/spank.js's gate.offer))
function offerFor(S, impl, now, rng) {
  const A = gates(S, now).find(x => !x.have && !x.ready && !x.waiting && x.steps.every(y => y.ok || (y.what === 'taken' && y.have === y.need - 1 && y.of.includes(impl))));
  if (!A || !rng.chance(c01(0.4 + 0.4 * S.rel.submission - 0.4 * S.rel.defiance - sourness(S)))) return null;
  return { implement: A.implement, on: A.steps[0].of, text: line(S, 'gate_offer', rng, { fills: { impl: IMPL[A.implement] } }) };
}
// (their bid, answered: it's their yes either way; taken up, it's what the spanking's given with: a role play's part, or a correction)
function bidAnswer(S, yes, now) {
  const sc = S.scene; if (!sc || !sc.bid) return null;
  const k = sc.bid; sc.bid = null;
  consent(S, k, now, { by: 'bid' });
  return withRng(S, rng => {
    const out = { ok: true, implement: k, yes: !!yes, text: line(S, yes ? 'gate_bidYes' : 'gate_bidNo', rng, { fills: { impl: IMPL[k] } }) };
    if (!yes || !Sub.allows(S.sub, 'spanking', k)) return Object.assign(out, { yes: false });
    if (sc.kind === 'play') { sc.part = out.part = rolePart(S, sc); out.you = sceneSay(S, sc, 'reckon'); out.reply = sceneSay(S, sc, 'reckonReply'); return out; }
    sc.implement = k; sc.position = out.position = positionFor(k, sc.position);
    return out;
  });
}
// ── Maintenance: yours to call, and how much; part of the dynamic, so it isn't refused (only what can't be: asleep, out, poorly, busy), even
// with marks still fresh. Played as a correction is, their word alone stopping it, for something modest to answer for: smaller, if they've
// been spanked lately or often, so the same reads as harsh sooner. More than twice in a week is harsh, however light (World.spanked). ──
const MAINT_SEV = 2.4, MAINT_LEAST = 1.4, MAINT_WEEK = 2;
// (what it stands for, now: less if the last was within a day or two, or there have been more than a couple this week)
function maintSev(S, now) {
  const L = S.memory.log.filter(e => now - e.t < 7 * DAY && (e.type === 'spanking' || ((e.type === 'scene' || e.type === 'forfeit') && e.d && e.d.hits)));
  const since = L.length ? now - Math.max(...L.map(e => e.t)) : Infinity;
  const recent = since < DAY ? 0.5 : since < 2 * DAY ? 0.3 : since < 4 * DAY ? 0.1 : 0, often = Math.min(0.4, 0.1 * Math.max(0, L.length - 2));
  return r3(Math.max(MAINT_LEAST, MAINT_SEV - recent - often));
}
const maintWeek = (S, now) => S.memory.log.filter(e => e.type === 'maintenance' && now - e.t < 7 * DAY && !(e.d && e.d.word)).length;
function maintain(S, now) {
  advance(S, now, { present: true });
  if (!Sub.allows(S.sub, 'spanking')) return { ok: false, reason: 'terms' };
  const refused = tableGameRefused(S, now); if (refused) return refused;
  stopPastime(S, now);
  // (a request for it, waiting: this is the answer)
  S.pending = S.pending.filter(p => !(p.kind === 'request' && p.what === 'maintenance'));
  // (from the review, or a pattern mid-week: as firm as the week calls for, and it answers for the week's open breaches)
  const RV = S.flags.reviewMaint && now - S.flags.reviewMaint.t < HOUR ? S.flags.reviewMaint : null; S.flags.reviewMaint = null;
  const sev = RV ? RV.sev : maintSev(S, now), week = maintWeek(S, now);
  return withRng(S, rng => {
    const manner = sceneManner(S, 'maintenance', rng);
    const sc = S.scene = { kind: 'maintenance', id: 'maintenance', ids: [], sev, rule: null, t: now, implement: 'hand', position: 'otk', manner, week, review: RV ? RV.ids : undefined, mid: RV && RV.mid ? true : undefined };
    // (partway, their offer, if this one'd take them past one: with the heaviest of theirs below it in hand)
    const top = S.sub.limits.implements.filter(k => TIER[k] != null).sort((a, b) => TIER[b] - TIER[a])[0] || 'hand', offer = offerFor(S, top, now, rng);
    return { ok: true, manner, sev, week, often: week >= MAINT_WEEK, profile: S.sub, rel: Object.assign({}, S.rel), marks: Object.assign({}, S.marks), offer, open: gateOpen(S, now),
      attitude: Math.round(3 * c01(sourness(S) + 0.5 * Math.max(0, S.rel.defiance - 0.5))), you: sceneSay(S, sc, 'open'), text: sceneSay(S, sc, 'reply'), place: sceneSay(S, sc, 'place') };
  });
}
// (a spanking's done: js/correction.js's result. A correction, maintenance, or play gone over to a correction (World.calledOut))
function spanked(S, result, now) {
  const sc = S.scene; if (!sc) throw new Error('No spanking under way.');
  S.scene = null;
  const bs = sc.ids.map(id => S.breaches.find(b => b.id === id)).filter(Boolean), T = sc.topUp;
  const word = result.outcome === 'word', maint = sc.kind === 'maintenance';
  // (a top-up in the corner: the same thing, weighed together with what it's had already. After a spanking, that, and a little of this;
  // after corner time on its own, this, and a little of that)
  let w = Discipline.weight('spanking', { result }); if (T) w = T.follow ? T.w0 + 0.3 * w : w + 0.3 * T.w0;
  let F = word ? { verdict: 'word', diff: 0 } : Discipline.fit(w, sc.sev);
  // (maintenance: how much is yours to say, so light is fine; more than twice in a week is too much, however light, and it costs)
  if (maint && !word) F = sc.week >= MAINT_WEEK ? { verdict: 'harsh', diff: r3(Math.max(F.diff, 1.2)), often: true } : F.verdict === 'lenient' ? { verdict: 'fair', diff: F.diff } : F;
  // (it had got too much to hold, really: a top-up for it is harsh, however short; a race's corner called as attitude for it, unfair)
  if (T && T.genuine && !word) F = { verdict: 'harsh', diff: r3(Math.max(F.diff, 1.2)) };
  if (sc.unfounded && !word) F = { verdict: 'unwarranted', diff: r3(w) };
  // (maintenance for the week: its open breaches answered for, what slid looked over; mid-week, it's the week's)
  if (maint && sc.review && !word) { settle(S, S.breaches.filter(b => sc.review.includes(b.id) && b.status === 'known'), now, F.verdict, 'spanking', w); lookedOver(S, sc.review); if (sc.mid) S.flags.weekMaint = now; }
  setMarks(S, result.marks, now);
  const was = took(S);
  applyRel(S, Discipline.afterSpanking(result).rel);
  // (cream on, as it ended: seen to)
  if (result.salve && marked(S)) salveOn(S, now, { during: true });
  // (a top-up that fits: half again what a fair one does, as it's the same thing)
  if (!word) { const E = Discipline.effects(F.verdict, sc.sev, F.diff), k = T && (F.verdict === 'fair' || F.verdict === 'lenient') ? 0.5 : 1, by = o => Object.fromEntries(Object.entries(o).map(([key, v]) => [key, r3(v * k)]));
    applyNeeds(S, by(E.needs)); applyRel(S, by(E.rel)); }
  if (maint && !word) { applyNeeds(S, { attention: 0.05 }); if (F.often) applyRel(S, { resentment: 0.03, comfort: -0.02 }); S.flags.lastMaintenance = now; }
  if (maint) Memory.add(S.memory, now, 'maintenance', { verdict: F.verdict, word: word || undefined, often: F.often || undefined }, 0.5);
  settle(S, bs, now, F.verdict, 'spanking', w);
  if (word) Memory.add(S.memory, now, 'word', {}, 0.9);
  if (F.verdict === 'unwarranted') Memory.add(S.memory, now, 'unfair', Object.assign({ kind: 'spanking' }, took(S, was)), 0.9);
  if (F.verdict === 'harsh') Memory.add(S.memory, now, 'harsh', Object.assign({ kind: 'spanking' }, took(S, was)), 0.7);
  const C = result.forfeit ? { counted: result.forfeit.counted, total: result.forfeit.total, extra: result.forfeit.extra, attitude: result.forfeit.attitude } : undefined;
  // (what it'll be remembered for: the heaviest thing it was actually given with, not what was chosen for it, if it never came to hand)
  const used = result.implements && result.implements.length ? result.implements : [sc.implement || 'hand'], heaviest = used.reduce((a, k) => ((Discipline.IMPL[k] || 0) > (Discipline.IMPL[a] || 0) ? k : a), 'hand');
  noteTaken(S, Memory.add(S.memory, now, 'spanking', { verdict: F.verdict, hits: result.hits, peak: result.peak, outcome: result.outcome, implement: heaviest, counted: C, moved: (result.moves || []).length || undefined, maintenance: maint || undefined, called: sc.from || undefined, topUp: T ? true : undefined }, 0.7));
  // (their offer, partway through: taken up, it's theirs already (js/ui/spank.js asked World.consent); let go by, it's their yes all the same,
  // once this one's taken them past it)
  const offered = result.gate && result.gate.offered;
  if (offered && !word && !S.sub.limits.implements.includes(offered)) consent(S, offered, now, { by: 'offer' });
  // (a top-up: its aftercare is the corner's, still to come (World.cornerBack); their word in it, and that's enough)
  const A = S.activity, opened = offered && S.sub.limits.implements.includes(offered) ? offered : null;
  if (T && A.kind === 'corner' && A.held) {
    if (word) A.word = true;
    return { verdict: F.verdict, diff: F.diff, weight: r3(w), severity: r3(sc.sev), aftercare: A.after.id, opened, topUp: true, genuine: !!T.genuine, word };
  }
  const after = { id: uid(S, 'p'), kind: 'aftercare', t: now, consequence: 'spanking', weight: w, rule: sc.rule, outcome: result.outcome, compliance: result.compliance || 0,
    mood: word ? null : result.defiance.to > 0.35 ? 'unbroken' : null, maintenance: maint || undefined, sev: r3(sc.sev), ids: sc.ids.slice() };
  S.pending.push(after);
  return { verdict: F.verdict, diff: F.diff, weight: r3(w), severity: r3(sc.sev), aftercare: after.id, opened,
    maintenance: maint || undefined, often: F.often || undefined, word };
}
// After a spanking, before its aftercare: lines or corner time (aftercare when they're done), privileges lost, straight to bed if it's within
// two hours of their bedtime (aftercare in the morning), or end it there. Only what their terms allow, and nothing more after their word.
function bedtimeOf(S) { const rule = ruleOfType(S, 'bedtime'); return Rules.minutesOf(rule ? rule.params.time : S.schedule.bed); }
function nearBedtime(S, now) { const d = Math.abs(localMin(now, S.clock.tz) - bedtimeOf(S)); return Math.min(d, 1440 - d) <= 120; }
function followUps(S, id, now) {
  const p = S.pending.find(x => x.kind === 'aftercare' && x.id === id);
  if (!p || p.consequence !== 'spanking' || p.outcome === 'word' || p.maintenance) return ['end'];
  const L = S.sub.limits.consequences, out = ['lines', 'corner', 'privileges'].filter(k => L.includes(k));
  if (L.includes('earlyBed') && nearBedtime(S, now)) out.push('bed');
  return out.concat('end');
}
function followUp(S, id, kind, opts, now) {
  const p = S.pending.find(x => x.kind === 'aftercare' && x.id === id); if (!p) return null;
  if (!followUps(S, id, now).includes(kind)) throw new Error('Not on offer now: ' + kind);
  const o = opts || {}, out = { kind };
  if (kind === 'end') return out;
  Memory.add(S.memory, now, 'followUp', { kind }, 0.4);
  const E = Discipline.follow(kind, S.rel); out.stings = E.stings;
  switch (kind) {
    case 'lines': case 'corner': {
      // (its aftercare waits till it's done; what it does comes then)
      S.pending = S.pending.filter(x => x !== p);
      const mins = kind === 'corner' ? (o.minutes || 10) : Math.ceil((o.count || 20) * 0.5);
      S.activity = { kind, since: now, until: now + mins * MIN, after: p, follow: kind }; if (kind === 'lines') S.activity.count = o.count || 20;
      if (kind === 'corner' && o.bare && Sub.allows(S.sub, 'corner', 'bare')) S.activity.bare = true;
      out.until = S.activity.until; break;
    }
    case 'privileges':
      // (its aftercare waits till they have them back)
      ground(S, now, now + (o.hours || 24) * HOUR); applyNeeds(S, E.needs); applyRel(S, E.rel);
      S.pending = S.pending.filter(x => x !== p); S.flags.afterGrounded = (S.flags.afterGrounded || []).concat([p]); out.back = S.flags.groundedUntil; break;
    case 'bed':
      S.pending = S.pending.filter(x => x !== p); S.flags.afterWake = (S.flags.afterWake || []).concat([p]);
      applyNeeds(S, E.needs); applyRel(S, E.rel); withRng(S, rng => goToSleep(S, now, rng)); out.morning = true; break;
  }
  return out;
}
// (a spanking that never finished: the app closed mid-scene. Nothing's settled, and the breaches stay to be answered)
// (a top-up in the corner that never finished: their corner time ends where it was, and its aftercare's next)
function cancelScene(S) {
  if (!S.scene) return false;
  if (S.scene.kind === 'forfeit') S.raceOwed = null;
  const A = S.activity; if (S.scene.topUp && A.kind === 'corner' && A.held) { A.until = Math.min(A.until, A.held); A.held = null; }
  S.scene = null; return true;
}
// Owed: caught out while still tender from a spanking, a spanking for it once they've healed, said to them now. It doesn't slide while they're
// sore; healed, it's back on the list to answer for (b.owed), with a day to give it, as anything known has. Holding the line, not letting it
// go: they know it's coming, and the waiting is part of it.
//   World.defer(S, ids, now) → { ok, say, text } | { ok: false, reason: 'notTender' | 'nothing' }
function defer(S, ids, now) {
  advance(S, now, { present: true });
  if (!tender(S)) return { ok: false, reason: 'notTender' };
  const bs = (ids || []).map(id => S.breaches.find(b => b.id === id && b.status === 'known')).filter(Boolean);
  if (!bs.length) return { ok: false, reason: 'nothing' };
  for (const b of bs) { b.status = 'owed'; b.owed = now; }
  applyNeeds(S, { structure: 0.04, attention: 0.02 });
  Memory.add(S.memory, now, 'deferred', { n: bs.length }, 0.4);
  return withRng(S, rng => ({ ok: true, n: bs.length, say: youLine(S, 'defer'), text: line(S, 'deferred', rng) }));
}
function letGo(S, id, now) {
  const b = S.breaches.find(x => x.id === id && x.status === 'known'); if (!b) return null;
  const E = Discipline.excuse(b); applyNeeds(S, E.needs); applyRel(S, E.rel);
  b.status = 'excused'; const r = ruleById(S, b.rule); if (r && !r.builtIn) Rules.slid(r);
  // (let off once is grace; let off again within two days, and they're learning they'll be let off)
  if (Memory.recent(S.memory, now, 48 * HOUR, ['excused', 'ungrounded']).length) spoil(S, SPOIL.give.letGo, now);
  Memory.add(S.memory, now, 'excused', { rule: b.rule }, 0.3);
  return withRng(S, rng => ({ ok: true, text: line(S, 'excused', rng) }));
}
// ── Their marks: looked at, and seen to ──
// Marks fade as they always have (an eighth of what's left, each hour), and sitting on them stings till they're gone, a couple of hours after
// they've faded from sight: the ouch shows. You can tell them to let you see (World.checkMarks): looking is yours, as much as giving them. Most of the time they let you, shy; some grumble
// (back-talk, if there's a rule against it); defiant enough, they refuse to your face (Rules.TOLD), as they would anything else you told them.
// Looked at once in a while, it settles them; again and again, it's just fuss. Seen, you can put some cream on (World.salve), there or as a
// spanking ends: for four hours it eases sitting on them, and the marks fade twice as fast; the tenderness is what's left of them once
// they've faded from sight, so it goes sooner too; and being looked after counts. More before it's worn off keeps it working four hours
// from then. Sore, and not seen to, with you there, they may ask you for it (a request: World.answer).
// (seen till they're under MARK_SEEN, and then gone. Tender to sit on for less: the evening, not the next day. Tender only if they were left
// at MARK_SORE or more: lighter (a handful of swats over their clothes), it's a flush that fades, and that's all: no sitting gingerly, no
// asking for cream. Tender for TENDER_FADE·ln(top / TENDER_MIN) hours from the marks at their reddest: about two hours just past MARK_SORE,
// four and a half from pink, six from red, seven at most; the cream takes it twice as fast while it's working)
const MARK_SORE = 0.25;
const MARK_FADE = 8, MARK_SEEN = 0.05, MARK_GONE = MARK_SEEN, TENDER_FADE = 4, TENDER_MIN = 0.16, SALVE_HOURS = 4, SALVE_HEAL = 2, ASK_SALVE = 0.2, CHECK_AGAIN = 4, ASK_AGAIN = 3;
const MARK_AREAS = { cheek: 'cheeks', sitspot: 'sit spots', thighs: 'thighs' };
const marked = S => Object.keys(S.marks || {}).length > 0;
const marksTop = S => Object.values(S.marks || {}).reduce((m, v) => Math.max(m, v), 0);
const salved = (S, t) => { const v = S.flags.salve; return v != null && v >= (S.flags.markedAt || 0) && t - v < SALVE_HOURS * HOUR; };
// (tender: set as they're marked (flags.tender: it reached MARK_SORE; flags.tenderH: hours of it left, without cream). A save from before
// the hours: from the marks as they are now, at least as long as MARK_SORE's; from before the line, tender while marked)
const tenderFor = top => (top >= MARK_SORE ? Math.max(0, TENDER_FADE * Math.log(top / TENDER_MIN)) : 0);
const tenderLeft = S => !marked(S) || S.flags.tender === false ? 0 : S.flags.tenderH != null ? S.flags.tenderH : tenderFor(Math.max(MARK_SORE, marksTop(S)));
const tender = S => tenderLeft(S) > 0;
const sore = (S, t) => tender(S) && !salved(S, t);
// (marked by a spanking: what's left of any before, with these. Tender if these reach MARK_SORE, for as long as these are worth, or as long
// as what was there before still had)
function setMarks(S, marks, now) {
  const was = tenderLeft(S);
  S.marks = Object.assign({}, marks); for (const k in S.marks) if (!(S.marks[k] >= MARK_GONE)) delete S.marks[k];
  if (marked(S)) S.flags.markedAt = now;
  S.flags.tenderH = marked(S) ? Math.max(was, tenderFor(marksTop(S))) : 0;
  S.flags.tender = S.flags.tenderH > 0;
}
// (how much of a step the cream was working for, in hours: from when it went on, if that was since they were marked, for four hours)
const creamHours = (S, t0, t1) => { const v = S.flags.salve; if (v == null || v < (S.flags.markedAt || 0)) return 0; return Math.max(0, Math.min(t1, v + SALVE_HOURS * HOUR) - Math.max(t0, v)) / HOUR; };
// (hours from now till this many hours' healing is done: twice as fast for what's left of the cream, then as ever. A mark at v fading to x)
function healHours(S, now, need) {
  if (!(need > 0)) return 0;
  const c = salved(S, now) ? (S.flags.salve + SALVE_HOURS * HOUR - now) / HOUR : 0;
  return need <= SALVE_HEAL * c ? need / SALVE_HEAL : c + need - SALVE_HEAL * c;
}
const fadeHours = (S, now, v, x) => (v > x ? healHours(S, now, MARK_FADE * Math.log(v / x)) : 0);
// (how they look: red, pink, faint, or only a trace you'd have to know was there; where; and till when, from how they fade)
function marksReport(S, now) {
  const M = S.marks || {}, top = marksTop(S);
  if (!(top > 0)) return { level: 'none', where: [], top: 0, salved: false };
  const level = top >= 0.6 ? 'red' : top >= 0.3 ? 'pink' : top >= MARK_SEEN ? 'faint' : 'trace';
  const where = Object.keys(MARK_AREAS).filter(a => Math.max(M[a + 'L'] || 0, M[a + 'R'] || 0) >= Math.max(MARK_SEEN, 0.4 * top) || (top < MARK_SEEN && (M[a + 'L'] || M[a + 'R']))).map(a => MARK_AREAS[a]);
  return { level, where, top: r3(top), tender: tender(S), light: S.flags.tender === false, seenTill: now + fadeHours(S, now, top, MARK_SEEN) * HOUR, tenderTill: now + healHours(S, now, tenderLeft(S)) * HOUR,
    salved: salved(S, now), salvedTill: salved(S, now) ? S.flags.salve + SALVE_HOURS * HOUR : null };
}
// (told to show you; offered the cream, from Care; or asked for it themselves and you said yes)
function checkMarks(S, now, o) {
  advance(S, now, { present: true });
  const x = o || {};
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  if (busy(S)) return { ok: false, reason: S.activity.kind };
  if (S.scene) return { ok: false, reason: 'scene' };
  if (!marked(S)) return { ok: false, reason: 'noMarks' };
  return withRng(S, rng => {
    let a;
    if (x.asked) a = 'asked';
    else if (x.offer) { if (sulking(S)) return { ok: false, reason: 'sulking', text: line(S, 'care_refuse', rng) }; a = 'offer'; }
    else {
      a = ANSWERS.includes(S.flags.nextAnswer) ? S.flags.nextAnswer : answerOf(S, rng, true); S.flags.nextAnswer = null;
      a = a === 'refuses' ? 'refuses' : a === 'attitude' || sulking(S) ? 'attitude' : 'does';
    }
    const out = { ok: true, answer: a };
    if (a === 'refuses') {
      const b = breach(S, rng, Rules.TOLD, 'caught', now, { deliberate: true, what: 'marks' }); b.knownAt = now;
      const p = { id: uid(S, 'p'), kind: 'brat', act: 'deliberate', t: now, seen: now, breach: b.id, rule: Rules.TOLD.id, text: line(S, 'check_refuse', rng) };
      S.pending.push(p); Memory.add(S.memory, now, 'brat', { act: 'deliberate' }, 0.35); out.brat = p.id; out.text = p.text;
      return out;
    }
    if (a === 'attitude') { const m = ruleOfType(S, 'manners'); if (m) { const b = breach(S, rng, m, 'caught', now, { deliberate: true }); b.knownAt = now; out.breach = b.id; } }
    out.text = a === 'asked' ? null : line(S, 'check_' + a, rng);
    if (a === 'does' || a === 'attitude') {
      if (!(now - S.flags.checkedAt < CHECK_AGAIN * HOUR)) { applyNeeds(S, { structure: 0.08, attention: 0.04 }); applyRel(S, { submission: 0.01, defiance: -0.01 }); }
      S.flags.checkedAt = now;
    }
    out.report = marksReport(S, now); out.said = line(S, 'check_' + out.report.level, rng);
    Memory.add(S.memory, now, 'marksCheck', { level: out.report.level, how: a }, 0.3);
    return out;
  });
}
// (the cream on: looked after; once until it's worn off, more of it's only more of it)
function salveOn(S, now, x) {
  const again = salved(S, now); S.flags.salve = now;
  if (!again) { applyNeeds(S, { attention: 0.12 }); applyRel(S, { comfort: 0.02, resentment: -0.02 }); }
  S.pending = S.pending.filter(p => !(p.kind === 'request' && p.what === 'salve'));
  Memory.add(S.memory, now, 'salve', { asked: !!x.asked, during: !!x.during }, 0.35);
  return again;
}
function salve(S, now, o) {
  advance(S, now, { present: true });
  const x = o || {};
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (!marked(S)) return { ok: false, reason: 'noMarks' };
  const owed = !!S.flags.creamOwed; S.flags.creamOwed = null;
  if (owed) applyRel(S, { comfort: 0.01 });     // (as you said you would)
  const again = salveOn(S, now, x);
  if (S.ill) nurse(S, now, 'cream');
  return withRng(S, rng => ({ ok: true, again, owed, until: now + SALVE_HOURS * HOUR, text: line(S, again ? 'salve_again' : S.ill ? 'salve_thanksIll' : 'salve_thanks', rng) }));
}
// (sore, not seen to, with you there, a while after: some ask, more readily the more they trust you, less the prouder or more defiant they
// are. Not before their aftercare; not again for a few hours, if you said not now. Seen to, or gone, and the asking's dropped.)
function askSalve(S, hours, t, present, ev) {
  if (!sore(S, t) && S.pending.some(p => p.kind === 'request' && p.what === 'salve')) S.pending = S.pending.filter(p => !(p.kind === 'request' && p.what === 'salve'));
  if (!present || !sore(S, t) || marksTop(S) < ASK_SALVE || asleep(S) || busy(S) || isOut(S) || S.ill || S.scene || sulking(S) || S.bond.status !== 'together') return;
  if (S.pending.some(p => p.kind === 'request' || p.kind === 'aftercare') || (S.flags.afterWake || []).length) return;
  if (t - (S.flags.markedAt || 0) < 45 * MIN || t - (S.flags.askedSalve || 0) < ASK_AGAIN * HOUR) return;
  const R = S.rel, rate = 0.8 * (0.3 + R.comfort) * (1 - 0.7 * R.defiance) * (['overt', 'control'].includes(S.sub.style) ? 0.6 : 1);
  // (a draw of its own for each step, so that whether they ask leaves the rest of their day as it would have been)
  const r = Rng.create(((S.seed >>> 0) ^ Math.imul(Math.floor(t / STEP), 2654435761)) >>> 0);
  if (!r.chance(1 - Math.exp(-rate * hours))) return;
  S.flags.askedSalve = t;
  const p = { id: uid(S, 'p'), kind: 'request', what: 'salve', t, text: line(S, 'askSalve', r) };
  S.pending.push(p); ev.push({ t, type: 'request', what: 'salve', id: p.id, text: p.text });
}
// ── Privileges back early ──
// Grounded (S.flags.groundedUntil), you can give them back before it's up (World.unground): from the talk menu, or when they ask. Earned
// (half of it served, nothing broken since it started, and no bratting going on), it's a kindness, and the first is grace; again within two
// days of letting something go, it spoils, as a second let-off does. Not earned, it spoils whenever: the grounding came to nothing. Its
// aftercare comes as it would have at the end (S.flags.afterGrounded). They ask for them back now and then, once they've earned it; spoilt,
// they whine for them sooner, and never once they've broken a rule since.
const ASK_BACK_AGAIN = 4 * HOUR, BACK_HALF = 0.5;
// (grounded till `until`, or for longer if it's that already: when it started, and how long it is in all, kept for what's served)
function ground(S, now, until) {
  const F = S.flags;
  if (!(F.groundedUntil > now)) { F.groundedFrom = now; F.groundedFor = 0; F.groundedUntil = now; }
  if (until > F.groundedUntil) { F.groundedFor = (F.groundedFor || 0) + until - F.groundedUntil; F.groundedUntil = until; }
}
function groundServed(S, now) {
  const F = S.flags, total = F.groundedFor || DAY, from = F.groundedFrom != null ? F.groundedFrom : F.groundedUntil - total;
  const served = c01((total - Math.max(0, F.groundedUntil - now)) / total), broke = S.breaches.some(b => b.t > from);
  const bratting = pressure(S) > Brat.THRESHOLD || S.pending.some(p => p.kind === 'brat' && !p.playful);
  return { served, broke, bratting, earned: served >= BACK_HALF && !broke && !bratting };
}
function unground(S, now, o) {
  advance(S, now, { present: true });
  const F = S.flags;
  if (S.bond.status !== 'together') return { ok: false, reason: 'gone' };
  if (!(F.groundedUntil > now)) return { ok: false, reason: 'notGrounded' };
  if (asleep(S)) return { ok: false, reason: 'asleep' };
  if (isOut(S)) return { ok: false, reason: 'out' };
  const G = groundServed(S, now), asked = !!(o && o.asked), again = Memory.recent(S.memory, now, 48 * HOUR, ['excused', 'ungrounded']).length > 0;
  S.pending = S.pending.filter(p => !(p.kind === 'request' && p.what === 'privileges'));
  F.groundedUntil = now; F.groundPaused = null;
  // (earned: glad, and a little closer to you; not earned, it didn't hold, and they've learnt that)
  if (G.earned) { applyRel(S, { comfort: 0.01 }); applyNeeds(S, { fun: 0.03 }); if (again) spoil(S, SPOIL.give.letGo, now); }
  else { applyNeeds(S, { structure: -0.03, fun: 0.03 }); spoil(S, SPOIL.give.unground, now); }
  Memory.add(S.memory, now, 'ungrounded', { earned: G.earned, asked }, 0.3);
  const spoils = !G.earned || again;
  return withRng(S, rng => ({ ok: true, earned: G.earned, served: r3(G.served), broke: G.broke, bratting: G.bratting, asked, spoils,
    text: line(S, G.earned ? 'unground_earned' : 'unground', rng) }));
}
function askBack(S, hours, t, present, ev) {
  const F = S.flags, grounded = F.groundedUntil > t, mine = p => p.kind === 'request' && p.what === 'privileges';
  if (!grounded && S.pending.some(mine)) S.pending = S.pending.filter(p => !mine(p));
  if (!present || !grounded || asleep(S) || busy(S) || isOut(S) || S.ill || S.scene || sulking(S) || S.bond.status !== 'together') return;
  if (!atLooseEnd(S, t) || S.pending.some(p => p.kind === 'request' || p.kind === 'aftercare' || p.kind === 'brat') || (F.afterWake || []).length) return;
  if (t - (F.askedBack || 0) < ASK_BACK_AGAIN) return;
  const G = groundServed(S, t), sp = spoilt(S);
  const rate = G.earned ? 0.25 * (0.3 + S.rel.comfort) * (1 - 0.5 * S.rel.defiance) : !G.broke && sp > 0.2 ? 0.8 * (sp - 0.2) : 0;
  if (!(rate > 0)) return;
  // (a draw of its own, as asking for cream is)
  const r = Rng.create(((S.seed >>> 0) ^ Math.imul(Math.floor(t / STEP), 3266489917)) >>> 0);
  if (!r.chance(1 - Math.exp(-rate * hours))) return;
  F.askedBack = t;
  const p = { id: uid(S, 'p'), kind: 'request', what: 'privileges', t, whine: G.earned ? undefined : true, text: line(S, G.earned ? 'askBack' : 'askBack_whine', r) };
  S.pending.push(p); ev.push({ t, type: 'request', what: 'privileges', id: p.id, text: p.text, whine: p.whine });
}
// ── Come and sit with me, asked for ──
// Wanting your attention (S.needs.attention low), with you there and free, and not sour with you, they ask for a cuddle. Given, it's a
// cuddle (World.cuddleStart), and a need met never spoils. Spoilt, they whine for one when they've had plenty: given in to, that
// spoils them a little, and a no holds the line. A real need said no to, and they feel brushed off. Not again for a while; unanswered, it lapses.
const ASK_CUDDLE_AT = 0.35, ASK_CUDDLE_AGAIN = 3 * HOUR, CUDDLE_ASK_LAPSE = HOUR;
function askCuddle(S, hours, t, present, ev) {
  const mine = p => p.kind === 'request' && p.what === 'cuddle', lapsed = p => mine(p) && (t - p.t > CUDDLE_ASK_LAPSE || asleep(S) || isOut(S) || S.ill);
  if (S.pending.some(lapsed)) S.pending = S.pending.filter(p => !lapsed(p));
  if (!present || asleep(S) || busy(S) || isOut(S) || S.ill || S.scene || S.cuddle || sulking(S) || S.bond.status !== 'together') return;
  if (!atLooseEnd(S, t) || S.pending.some(p => p.kind === 'request' || p.kind === 'aftercare' || p.kind === 'brat') || (S.flags.afterWake || []).length) return;
  if (t - (S.flags.askedCuddle || 0) < ASK_CUDDLE_AGAIN) return;
  const f = feeling(S); if (f === 'guarded' || sourness(S) > 0.4) return;
  const A = S.needs.attention, need = A < ASK_CUDDLE_AT, sp = spoilt(S);
  const dv = intimate(S) && f === 'warm' ? driveOf(S).v : 0;
  const rate = need ? 0.5 * (0.3 + S.rel.comfort) * (1 + 2 * (ASK_CUDDLE_AT - A)) * (f === 'hurt' ? 0.5 : 1) : A < 0.8 && sp > 0.2 ? 0.8 * (sp - 0.2) : dv >= 0.7 ? 0.6 * (dv - 0.6) : 0;
  if (!(rate > 0)) return;
  const r = Rng.create(((S.seed >>> 0) ^ Math.imul(Math.floor(t / STEP), 2869860233)) >>> 0);
  if (!r.chance(1 - Math.exp(-rate * hours))) return;
  S.flags.askedCuddle = t;
  const p = { id: uid(S, 'p'), kind: 'request', what: 'cuddle', t, whine: need ? undefined : true, text: line(S, need ? 'askCuddle' : 'askCuddle_whine', r) };
  S.pending.push(p); ev.push({ t, type: 'request', what: 'cuddle', id: p.id, text: p.text, whine: p.whine });
}
// (asked for, and given: the ask's done with; a whine given in to spoils them a little; a need met, they're glad you came)
function cuddleAsked(S, p) {
  S.pending = S.pending.filter(x => x !== p);
  if (p.whine) spoil(S, SPOIL.give.cuddle, S.clock.t); else applyRel(S, { comfort: 0.005 });
}
// ── Aftercare: after a consequence (not a warning) ──
// You answer them one way; then they're free, and for a few minutes after, a meal or a cuddle is eating with you, sitting with you (care).
function aftercare(S, info, now) {
  const p = S.pending.find(x => x.kind === 'aftercare' && (!info.id || x.id === info.id)); if (!p) return null;
  S.pending = S.pending.filter(x => x !== p);
  const approaches = (info.approaches || []).slice(0, 1);
  const A = Discipline.aftercare(S.sub, S.rel, { weight: p.weight, outcome: p.outcome, compliance: p.compliance, approaches });
  S.rel = Object.assign(S.rel, A.rel);
  if (A.learned) Memory.learn(S.memory, 'approach', A.learned.approach, now);
  S.flags.together = { until: now + Discipline.TOGETHER.minutes * MIN, left: ['meal', 'cuddle'] };
  Memory.add(S.memory, now, 'aftercare', { approaches }, 0.5);
  return { delta: A.delta, learned: A.learned, together: S.flags.together.until };
}
// (the conversation for it: js/lines.js after(), with what you'd say about the rule)
function aftercareSteps(S, id) {
  const p = S.pending.find(x => x.kind === 'aftercare' && (!id || x.id === id)); if (!p) return null;
  // (warm, they open fondly more often than not; guarded, they keep you at arm's length)
  const r = lineRng(S), warm = r.chance(clamp(2 * (S.rel.desire - 0.5), 0, 0.6));
  const mood = p.mood || (p.morning ? 'morning' : p.back ? 'back' : feeling(S) === 'guarded' ? 'guarded' : p.weight < 1.5 ? 'light' : warm ? 'fond' : null);
  try { return Lines.after(ctx(S, { rng: r, rule: p.rule ? ruleById(S, p.rule) : null }), p.outcome, mood); } finally { S.lineRng = r.state; }
}
function termsSteps(S) { const r = lineRng(S); try { return Lines.terms(ctx(S, { rng: r, rules: S.rules })); } finally { S.lineRng = r.state; } }

// ── The sandbox (js/ui/app.js, ?sandbox): make something happen now, whatever the odds, the way it would have happened ──
//   World.force(S, what, opts, now) → events. what: 'breach' { type, how: 'caught' | 'evidence' | 'confess' | 'hidden', deliberate }
//   · 'gate' { implement: 'paddle' | 'belt', near } (open now; or near: their offer partway through the next one taken well)
//   · 'brat' { act: 'sass' | 'deliberate' | 'mischief' | 'sulk', present } · 'request' { what: 'treat' | 'salve' } · 'talk' { reason } · 'sleep' · 'wake'
//   · 'upLate' { what: 'tv' | 'games' | 'reading' (or what they'd choose) } · 'sneak' { what: 'tv' | 'games', present } (grounded, taken back)
//   · 'out' { on: false, or hours, present } (off out, as if to work; or home)
//   · 'page' { what: 'up' | 'meal' | 'wind' | 'tuck' | 'eating', meal } (they page you from the phone on the wall; a meal, waited on)
//   · 'needs' { fed, … } · 'rel' { comfort, … } · 'marks' { cheekL, … } (or {} to clear) · 'mess' { mess }
//   · 'chores' { bed: 'made' | 'half' | 'unmade', dishes: n, mess, plant: 'fine' | 'dry' | 'drooping' | 'yellowing' | 'dying' | 'dead' }
//   · 'answer' { next: 'does' | 'attitude' | 'later' | 'half' | 'bargain' | 'refuses' } (how they'll answer the next thing you tell them)
const FORCE_HOW = ['caught', 'evidence', 'confess', 'hidden'];
function force(S, what, opts, now) {
  const o = opts || {}, t = now == null ? S.clock.t : now, ev = [];
  if (S.bond.status === 'ended') return ev;
  withRng(S, rng => {
    switch (what) {
      // (intimacy: drive full; full and unmet a day; tired)
      case 'driveFull': { const D = driveOf(S); D.v = 1; D.since = t; break; }
      case 'driveDay': { const D = driveOf(S); D.v = 1; D.since = t - DRIVE.without - HOUR; break; }
      case 'tired': S.needs.rest = 0.25; break;
      case 'breach': {
        const rule = ruleOfType(S, o.type); if (!rule) throw new Error('No such rule in force: ' + o.type);
        const how = FORCE_HOW.includes(o.how) ? o.how : 'caught', extra = { deliberate: !!o.deliberate };
        if (how === 'caught') { const b = breach(S, rng, rule, 'caught', t, extra); b.knownAt = t; ev.push({ t, type: 'breach', rule: rule.id, how: 'caught', breach: b.id }); }
        else if (how === 'evidence' && Rules.TYPES[rule.type].evidence) {
          // (what it leaves shows in the room: the bed not made, the washing-up in the sink, the mess)
          const R = S.room;
          if (rule.type === 'bed') { if (R.bed === 'made') R.bed = 'unmade'; extra.what = R.bed; }
          if (rule.type === 'chores') R.dishes = Math.max(1, R.dishes || 0);
          if (rule.type === 'tidy') R.mess = Math.max(0.5, R.mess);
          const b = leaveEvidence(S, rng, rule, t, extra); ev.push({ t, type: 'breach', rule: rule.id, how: 'evidence', breach: b.id });
        }
        else {
          const b = breach(S, rng, rule, 'hidden', t, extra);
          if (how === 'confess') {
            const guilt = S.sub.reasons.includes('guilt'); b.status = 'known'; b.how = 'confessed'; b.knownAt = t; b.asks = guilt && rng.chance(0.5);
            Memory.add(S.memory, t, 'confessed', { rule: b.rule }, 0.55);
            ev.push({ t, type: 'confess', breach: b.id, text: line(S, b.asks ? 'askCorrection' : 'confess', rng, { rule }) });
          } else ev.push({ t, type: 'breach', rule: rule.id, how: 'hidden', breach: b.id });
        }
        break;
      }
      case 'brat': {
        const act = Brat.KINDS.includes(o.act) ? o.act : 'sass';
        S.pending = S.pending.filter(p => !(p.kind === 'brat' && p.act === act));
        if (act === 'sulk') S.flags.sulkUntil = 0;
        if (o.playful && act === 'sulk') throw new Error('Sulking isn’t done in fun.');
        bratAct(S, act, t, o.present !== false, rng, ev, !!o.playful); break;
      }
      case 'snap': S.flags.snapForce = ['fair', 'playful', 'malicious'].includes(o.mode) ? o.mode : null; break;
      case 'puzzle': S.flags.puzzleForce = ['fair', 'playful', 'malicious'].includes(o.mode) ? o.mode : null; break;
      case 'race':
        if ('mode' in o) S.flags.raceForce = ['fair', 'playful', 'malicious'].includes(o.mode) ? o.mode : null;
        if ('ask' in o) S.flags.raceAsk = o.ask === true ? true : o.ask === false ? false : null;
        break;
      case 'drawing': {
        const A = art(S); if (o.skill != null) A.skill = c01(o.skill); if (o.skillOnly) break;
        if (!A.wip) A.wip = newDrawing(S, rng, t); if (o.subject && DRAW[o.subject]) { A.wip.subject = o.subject; A.wip.part = rng.pick(DRAW[o.subject].parts); }
        A.wip.mins = A.wip.need; finishDrawing(S, t, rng, ev, { proud: o.proud }); break;
      }
      case 'request': {
        S.pending = S.pending.filter(p => p.kind !== 'request');
        const w = ['salve', 'maintenance', 'scene', 'illTv', 'illBook', 'illUp', 'cuddle', 'privileges'].includes(o.what) ? o.what : 'treat';
        // (a cuddle or their privileges back, as a need, or earned; or whined for)
        if (w === 'cuddle' || w === 'privileges') {
          if (w === 'privileges' && !(S.flags.groundedUntil > t)) throw new Error('{Theyre} not grounded.');
          if (w === 'cuddle' && (S.ill || S.cuddle)) throw new Error(S.ill ? '{Theyre} poorly: a cuddle in bed is on the Poorly menu.' : '{Theyre} cuddled up with you already.');
          const whine = o.whine ? true : undefined, p = { id: uid(S, 'p'), kind: 'request', what: w, t, whine,
            text: line(S, (w === 'cuddle' ? 'askCuddle' : 'askBack') + (whine ? '_whine' : ''), rng) };
          if (w === 'cuddle') S.flags.askedCuddle = t; else S.flags.askedBack = t;
          S.pending.push(p); ev.push({ t, type: 'request', what: w, id: p.id, text: p.text, whine }); break;
        }
        if (w === 'salve' && !marked(S)) throw new Error('No marks to put cream on.');
        if (ILL_REQ.includes(w) && !(S.ill && S.activity.kind === 'poorly')) throw new Error('{Theyre} not poorly in bed.');
        if (w === 'illTv' && illHas(S, 'tv')) throw new Error('{They} can see the telly already.');
        if (w === 'illUp' && (S.ill.up || !onTheMend(S, t))) throw new Error(S.ill.up ? '{Theyre} up already.' : '{Theyre} not on the mend yet.');
        if ((w === 'maintenance' || w === 'scene') && !Sub.allows(S.sub, 'spanking')) throw new Error('A spanking isn’t in {their} terms.');
        const p = { id: uid(S, 'p'), kind: 'request', what: w, t, text: line(S, { salve: 'askSalve', maintenance: 'askMaintenance', scene: 'askScene', treat: 'askTreat', illBook: 'askIll_book', illUp: 'askIll_up',
          illTv: S.flags.groundedUntil > t ? 'askIll_tvGrounded' : 'askIll_tv' }[w], rng) };
        if (w === 'maintenance' && S.flags.lastMaintenance == null) S.flags.lastMaintenance = t - MAINT_DAYS * DAY;
        S.pending.push(p); ev.push({ t, type: 'request', what: w, id: p.id, text: p.text }); break;
      }
      case 'talk': {
        if (S.bond.status !== 'together') break;
        const why = ['neglect', 'harsh', 'unfair', 'word', 'hurt', 'slack'].includes(o.reason) ? o.reason : 'harsh';
        S.bond = Object.assign({}, S.bond, { status: 'talk', reason: why, since: t });
        const text = line(S, 'talk_' + why, rng);
        S.pending.push({ id: uid(S, 'p'), kind: 'talk', t, reason: why, text });
        Memory.add(S.memory, t, 'talkRaised', { reason: why }, 0.9); ev.push({ t, type: 'talk', reason: why, text }); break;
      }
      // (thirsty: a headache coming on, the bottle drunk dry; and on the handheld in bed, waiting to be tucked in)
      case 'thirst': { const Wt = water(S); Wt.h = 0.15; Wt.bottle = 0; break; }
      case 'review': { S.pending = S.pending.filter(p => p.kind !== 'review'); const text = line(S, 'review_ask'); S.pending.push({ id: uid(S, 'p'), kind: 'review', t, text }); ev.push({ t, type: 'page', what: 'review', text }); break; }
      case 'handheld': {
        if (!asleep(S) || S.activity.nap) { stopPastime(S, t); goToSleep(S, t, null); }
        const TK = S.flags.tuck || (S.flags.tuck = { from: t, until: t + TUCK_MINS * MIN, done: false });
        TK.screen = true; TK.rule = (ruleOfType(S, 'screens') || {}).id || null; break;
      }
      // (awake in the night with their handheld, as if you'd looked in at two in the morning: in bed for the night first, if they're not)
      case 'nightOwl': {
        if (!asleep(S) || S.activity.nap) { stopPastime(S, t); goToSleep(S, t, null); S.flags.tuck = null; }
        nightOwl(S, t, o.mins || 30); break;
      }
      case 'page': {
        const w = PAGES.includes(o.what) ? o.what : 'up', k = MEAL_KIND[o.meal] ? o.meal : 'lunch';
        if (w === 'up') upPage(S, t, ev);
        else if (w === 'meal') { S.flags.meal = { k, t: t - MEAL_PAGE * MIN, wait: true, paged: true }; page(S, 'meal', t, line(S, 'page_meal', null, { fills: { mealtime: MEAL_TIME[k] } }), ev, { meal: k }); }
        else if (w === 'wind') page(S, 'wind', t, line(S, 'page_wind', null, {}), ev);
        else if (w === 'tuck') page(S, 'tuck', t, line(S, 'page_tuck'), ev);
        else page(S, 'eating', t, line(S, 'page_eating', null, { fills: { meal: MEAL_WORD[k], dish: 'a sandwich' } }), ev, { meal: k });
        break;
      }
      case 'sleep': if (!asleep(S)) { goToSleep(S, t, rng); ev.push({ t, type: 'bed' }); } break;
      case 'wake': if (S.activity.nap) napEnd(S, t, ev); else if (asleep(S) || S.activity.kind === 'upLate') wakeUp(S, t, rng, ev); break;
      case 'nap': if (S.activity.kind !== 'idle') throw new Error('{Theyre} not free.'); nap(S, t, rng, ev); break;
      // (the washing-up or the tidying, of their own accord, now: for the sandbox, and to see the rule's time come mid-way)
      case 'chore': {
        const w = o.what === 'tidy' ? 'tidy' : 'dishes', rule = ruleOfType(S, w === 'tidy' ? 'tidy' : 'chores');
        if (S.activity.kind !== 'idle') throw new Error('{Theyre} not free.');
        if (!choreCount(S, w)) throw new Error(w === 'tidy' ? 'The room’s tidy.' : 'The sink’s empty.');
        startChore(S, w, t, { rule: rule ? rule.id : null }, ev); break;
      }
      case 'upLate': {
        const rule = ruleOfType(S, 'bedtime');
        const what = stayUp(S, t, rng.int(40, 90), true, rng, ev, PASTIMES[o.what] ? o.what : null);
        const b = rule ? breach(S, rng, rule, 'caught', t, { deliberate: true, what }) : null; if (b) b.knownAt = t;
        ev.push({ t, type: 'upLate', breach: b && b.id, what, text: rule ? line(S, 'deliberate', rng, { rule }) : null }); break;
      }
      // (grounded for a day, so much of it served already (o.served, 0 to 1); or not grounded, with nothing to it (o.off))
      case 'ground': {
        if (o.off) { S.flags.groundedUntil = t; S.flags.groundPaused = null; break; }
        const H = (o.hours || 24) * HOUR, from = t - c01(o.served || 0) * H;
        S.flags.groundedUntil = 0; ground(S, from, from + H); break;
      }
      // (grounded, and the telly or a game taken back: in front of you, on purpose; or out of your sight. Grounds them first, if they aren't.)
      case 'sneak': {
        const what = o.what === 'games' ? 'games' : 'tv', D = PASTIMES[what];
        if (!(S.flags.groundedUntil > t)) ground(S, t, t + DAY);
        stopPastime(S, t, ev); S.activity = { kind: 'idle', since: t };
        startPastime(S, what, D.at[0], t, rng.int(D.mins[0], D.mins[1]), rng, ev);
        const b = brokeGrounding(S, what, t, !!o.present, rng, ev, !!o.present);
        if (o.present) { const p = { id: uid(S, 'p'), kind: 'brat', act: 'deliberate', t, breach: b.id, rule: b.rule, text: line(S, 'deliberate', rng, { rule: Rules.GROUNDED }) }; S.pending.push(p); ev.push({ t, type: 'brat', act: 'deliberate', id: p.id, text: p.text }); }
        break;
      }
      case 'needs': for (const k of Needs.NEEDS) if (typeof o[k] === 'number') S.needs[k] = r3(c01(o[k])); break;
      case 'rel': for (const k of Object.keys(S.rel)) if (typeof o[k] === 'number') S.rel[k] = r3(c01(o[k])); if (typeof o.play === 'number') S.flags.playUrge = r3(c01(o.play)); break;
      case 'marks': { const M = {}; for (const k in o) if (typeof o[k] === 'number' && o[k] > 0) M[k] = Math.min(1, o[k]); setMarks(S, M, t); break; }
      case 'mess': S.room.mess = c01(+o.mess || 0); break;
      case 'chores': {
        const R = S.room;
        if (['made', 'half', 'unmade'].includes(o.bed)) R.bed = o.bed;
        if (typeof o.dishes === 'number') R.dishes = Math.max(0, Math.min(DISHES_MAX, Math.round(o.dishes)));
        if (typeof o.mess === 'number') R.mess = c01(o.mess);
        const PL = { fine: { water: 1, health: 1 }, dry: { water: 0.2, health: 1 }, drooping: { water: 0, health: 0.6 }, yellowing: { water: 0, health: 0.4 }, dying: { water: 0, health: 0.12 }, dead: { water: 0, health: 0, dead: t } };
        if (PL[o.plant]) R.plant = Object.assign(freshPlant(), PL[o.plant], { reminded: R.plant.reminded });
        break;
      }
      // (off out, as if to work, for so many hours; or home now)
      case 'out':
        if (o.on === false) { if (isOut(S)) comeHome(S, t, !!o.present, rng, ev); }
        else if (o.on === false && S.activity.kind === 'working') workDone(S, t, !!o.present, rng, ev);
        else if (S.activity.kind === 'idle' && !S.ill) (fromHome(S) ? goWork : goOut)(S, t, !!o.present, rng, ev, t + (o.hours || 8) * HOUR);
        else throw new Error('{Theyre} not free.');
        break;
      case 'answer': S.flags.nextAnswer = ANSWERS.includes(o.next) ? o.next : null; break;
      // (the paddle or the belt, open now: agreed for later first, if it wasn't. Or near: one more taken well with the rung below it, and
      // their trust and feelings where they need to be, for their offer partway through)
      case 'gate': {
        const k = o.implement, L = S.sub.limits; if (!GATE[k]) throw new Error('No such implement: ' + k);
        if (!L.consequences.includes('spanking')) throw new Error('A spanking isn’t in {their} terms.');
        if (L.implements.includes(k)) throw new Error('That’s already in {their} terms.');
        if (!(L.later || []).includes(k)) L.later = (L.later || []).concat(k);
        if (!o.near) { S.flags.gateForce = k; break; }
        S.flags.gateForce = null; if (S.flags.trustAsked) delete S.flags.trustAsked[k];
        const st = gateSteps(S, k, t), tk = st[0], T = tookOf(S);
        if (st.some(x => x.what === 'after')) throw new Error('The one below it first.');
        T[tk.of[tk.of.length - 1]] = (T[tk.of[tk.of.length - 1]] || 0) + Math.max(0, tk.need - 1 - tk.have);
        applyRel(S, { comfort: Math.max(0, GATE[k].comfort + 0.02 - S.rel.comfort), resentment: -Math.max(0, S.rel.resentment - 0.1) });
        if (feeling(S) !== 'warm') applyRel(S, { desire: Math.max(0, 0.7 - S.rel.desire) });
        break;
      }
      // (a cold now, as if they'd woken with it; or over it)
      // (the sandbox's clean slate, for when something's gone wrong between you that you didn't mean: the bad memories forgotten (SCRUB), and
      // what they left: no grudge, their feelings back where they began if they'd fallen, any sulk over, and a serious talk called off, with
      // no probation after it. Their terms stay as they are.)
      case 'scrub': {
        const M = S.memory, gone = M.log.filter(e => SCRUB.includes(e.type));
        M.log = M.log.filter(e => !SCRUB.includes(e.type));
        for (const e of gone) if (!(M.counts[e.type] = Math.max(0, (M.counts[e.type] || 1) - 1))) { delete M.counts[e.type]; delete M.firsts[e.type]; }
        S.rel.resentment = 0; S.rel.desire = Math.max(S.rel.desire, Sub.FEELINGS_START);
        S.flags.sulkUntil = 0; S.flags.hurtSince = S.flags.collapseSince = S.flags.resentSince = S.flags.promise = S.flags.mend = null;
        const talked = S.bond.status === 'talk';
        if (S.bond.status !== 'ended') S.bond = { status: 'together', reason: null, since: talked ? t : S.bond.since, probation: 0, fresh: t };
        if (talked) S.pending = S.pending.filter(p => p.kind !== 'talk');
        ev.push({ t, type: 'scrubbed', n: gone.length, talk: talked });
        break;
      }
      // (a cold: now; or (next) on waking for the day, as colds come, whatever the time; or over it, and none to come)
      case 'ill':
        if (o.on === false) { S.flags.illNext = null; if (S.ill) recover(S, t, ev); }
        else if (o.next) { if (!S.ill) S.flags.illNext = true; }
        // (the last stretch: on the mend, MEND_HOURS left at most)
        else if (o.mend) { if (S.ill) S.ill.until = Math.min(S.ill.until, t + (MEND_HOURS - 2) * HOUR); }
        else if (!S.ill) {
          startIll(S, t, rng.int(ILL_HOURS[0], ILL_HOURS[1]));
          if (S.activity.kind === 'idle') S.activity = { kind: 'poorly', since: t };
          S.flags.bedBy = null; S.flags.bedPlan = null; ev.push({ t, type: 'fellIll', text: line(S, 'ill_morning', rng) });
        }
        break;
      case 'pastime': {
        stopPastime(S, t, ev);
        if (!o.what) break;
        const D = PASTIMES[o.what]; if (!D) throw new Error('No such pastime: ' + o.what);
        if (D.privilege && S.flags.groundedUntil > t) throw new Error('Not without {their} privileges.');
        // (poorly: a book or the telly, in bed)
        const ill = S.activity.kind === 'poorly';
        if (ill && !IN_BED.includes(o.what)) throw new Error('{Theyre} poorly: only a book or the telly, in bed.');
        if (S.activity.kind !== 'idle' && !ill) throw new Error('{Theyre} not free.');
        const first = !ill && bedFirst(S);
        if (ill && o.what === 'tv' && !(S.ill && S.ill.up)) S.room.tv = 'bed';
        pastRng(S, r => { startPastime(S, o.what, ill ? (S.ill && S.ill.up ? 'sofa' : 'inBed') : D.at.includes(o.at) ? o.at : r.pick(D.at), t, o.mins || r.int(D.mins[0], D.mins[1]), r, ev); if (ill) S.pastime.ill = true; if (first) satDownUnmade(S, first, o.what, t, true, r, ev); });
        break;
      }
      default: throw new Error('Nothing to force: ' + what);
    }
  });
  return ev;
}

// (the bad memories the sandbox's clean slate forgets: a correction unfair or harsh, their word or a red, left on their own ill, a deal
// or a later let lapse, and a serious talk raised)
const SCRUB = ['unfair', 'harsh', 'word', 'red', 'leftIll', 'dealBroken', 'laterLapsed', 'talkRaised', 'promiseBroken'];
// ── For the room's display ──
// A reminder to praise them: only once you've not praised them in a while (eight hours), and then for a rule kept, or something done as you
// asked, in the last two hours (praise then counts for half as much again). Put away (World.hushPraise), it's not shown for as long again.
// Not while there's something they still have to answer for, or bratting to deal with: one rule kept doesn't outweigh that. Not asked for a
// treat (answering is its own thing) or gone to bed on time (they're asleep); not while they're asleep, poorly or sulking.
const PRAISE_WHILE = 8;
function praiseDue(S, now) {
  if (S.bond.status !== 'together' || S.ill || asleep(S) || sulking(S) || S.activity.kind !== 'idle') return null;
  if (now < (S.flags.praiseHush || 0)) return null;
  if (S.last.praise != null && now - S.last.praise < PRAISE_WHILE * HOUR) return null;
  if (S.breaches.some(b => b.status === 'known') || S.pending.some(p => p.kind === 'brat')) return null;
  const log = S.memory.log;
  for (let i = log.length - 1; i >= 0; i--) {
    const e = log[i]; if (now - e.t > 2 * HOUR) break;
    if (e.type === 'didAsked') return { what: e.d.what, t: e.t };
    if (e.type === 'kept') { const r = ruleById(S, e.d.rule); if (r && !['treats', 'bedtime'].includes(r.type)) return { rule: r.id, type: r.type, t: e.t }; }
  }
  return null;
}
// (the prompt put away: not this time, and nothing more for a while)
function hushPraise(S, now) { S.flags.praiseHush = now + PRAISE_WHILE * HOUR; return { until: S.flags.praiseHush }; }
// (at a meal or a chore: what, from when till when, and for a chore, how many there were (n0), how many they'll see to (goal), and how
// long each takes (per, minutes): for the room to show it as it goes)
function task(S) {
  const A = S.activity;
  if (A.kind === 'eating') return { kind: 'eating', since: A.since, until: A.until, cooked: A.cooked || A.since, own: A.own, tv: !!A.tv };
  if (A.kind === 'chore') return { kind: 'chore', what: A.what, since: A.since, until: A.until, n0: A.n0, goal: A.goal, per: A.per, told: A.told, late: !!A.late };
  return null;
}
function status(S) {
  const P = pressure(S);
  const DV = intimate(S) ? driveOf(S) : null;
  return { drive: DV ? { v: r3(DV.v), expect: r3(expectation(S, S.clock.t)), without: r3(without(S, S.clock.t)) } : null, abed: !!S.activity.abed, canBed: canBidBed(S, S.cuddle, S.clock.t),
    t: S.clock.t, away: !!S.clock.away, bond: S.bond.status, activity: S.activity.kind, sulking: sulking(S), talkThrough: canTalkThrough(S, S.clock.t), mending: !!S.flags.mend, ownUp: canOwnUp(S, S.clock.t), checkIn: canCheckIn(S, S.clock.t), choose: canChoose(S, S.clock.t),
    grounded: S.flags.groundedUntil > S.clock.t, needs: Object.assign({}, S.needs), mood: r3(Needs.mood(S.needs)), pressure: r3(P), bratty: P > Brat.THRESHOLD,
    rel: Object.assign({}, S.rel), known: known(S).map(b => b.id), evidence: S.evidence.filter(e => !e.gone).map(e => ({ id: e.id, kind: e.kind, found: e.found })),
    pending: S.pending.map(p => ({ id: p.id, kind: p.kind, act: p.act, what: p.what })), marks: marked(S), sore: sore(S, S.clock.t), tender: tender(S), owed: S.breaches.filter(b => b.status === 'owed').length, salved: marked(S) && salved(S, S.clock.t), room: Object.assign({}, S.room),
    pastime: S.pastime ? { what: S.pastime.what, at: S.pastime.at, until: S.pastime.until } : null, task: task(S),
    book: S.room.book ? { slot: S.room.book.slot, at: S.room.book.at, title: BOOKS[S.room.book.slot], read: S.room.book.read / S.room.book.of } : null,
    ill: !!S.ill, tuck: !!(S.flags.tuck && !S.flags.tuck.done && asleep(S) && S.clock.t <= S.flags.tuck.until), nightOwl: !!S.flags.nightOwl,
    handheld: !!(S.flags.tuck && S.flags.tuck.screen && !S.flags.tuck.done && asleep(S) && S.clock.t <= S.flags.tuck.until), headache: headache(S),
    bottle: S.water ? S.water.bottle : 1, askWater: canAsk(S, 'water', S.clock.t), askLunch: canAsk(S, 'lunch', S.clock.t),
    wakeAt: asleep(S) && !S.activity.nap ? usualWake(S) : null, out: isOut(S) ? S.activity.until : null, dayTalk: canDayTalk(S, S.clock.t), earlyNight: canEarlyNight(S, S.clock.t), bedSoon: S.flags.bedSoon || null, feeling: feeling(S) };
}

const api = { wakeNap, NAP_WAKE, LIE_IN, canBidBed, intimacyReady, intimacy, intimacyAsk, intimacyNo, intimacyAgain, expectation, DRIVE, youAnswer, ASK_YOU, ASK_YOU_GAP, windTime, togetherStart, walk, woundDown, deskBreak, DESK_MINS, WALK_MINS, weekReport, reviewOpen, reviewAnswer, weekPattern, weekTalk, calendar, CAL_MARKS, defer, answerPage, nightOpen, nightTalk, water, drinkNow, askHabit, canAsk, HEADACHE, WATER, PAGES, UP_LAPSE, MEAL_PAGE, MEAL_SELF, COMING_MINS, windingDown, unground, groundServed, BACK_HALF, ASK_BACK_AGAIN, ASK_CUDDLE_AT, ASK_CUDDLE_AGAIN, illDrink, illFeel, illUp, onTheMend, illHas, MEND_HOURS, DRINK_GAP, DRINK_MINS, clearUp, TISSUE_RATE, TISSUE_MAX, illTalk, illWant, illMood, creamSoon, ILL_WANT_GAP, CREAM_SOON, illCuddleStart, illCuddleEnd, ILL_CUDDLE, canTalkThrough, talkThrough, RESENT, MEND_RATE, MEND_TO, KEPT_WORD, canOwnUp, ownUp, OWN_WITHIN, canCheckIn, checkIn, standBy, canChoose, letChoose, strictWeek, illHelp, ILL_ASK, again, V, MIN, HOUR, DAY, STEP, WARM, GUARDED, RUN_OUT, PASTIMES, AS_PLAYED, BOOKS, ANSWERS, PAST_THING, create, advance, tick, setAway, care, suggest, art, DRAW, FRIDGE, drawingToShow, drawingShown, fridgeDown, joinable, focusStart, focusLeave, focusMore, FOCUS, FOCUS_MINS, canCuddle, tvTogether, readingInBed, readJoinable, bookDown, canKiss, kiss, KISS_TAP, KISS_HOUR, cuddleStart, cuddleDo, cuddleTalk, cuddleAnswer, cuddleEnd, KISS, CUDDLE, MOOD, tastes, mealKind, mealNow, FAV_KEY, SPOIL, spoilt, bedLater, snapStart, snapProgress, snapEnd, puzzleStart, puzzleProgress, puzzleEnd, puzzleGap, PUZZLE_PICS, raceStart, raceRules, raceStake, raceProgress, raceEnd, raceAgain, raceSettle, raceSwatted, raceOwed, youOwe, raceOwes, SCENES, ROLES, ADDRESS, ROLE_N, strangers, roleAddress, favRole, sceneNo, sceneStart, sceneBeat, sceneSettle, sceneDone, calledOut, maintain, maintSev, maintWeek, maintExpected, askedFor, MAINT_SEV, MAINT_WEEK, chore, choreState, wake, tuckIn, earlyNight, EARLY_REST, dayTalk, confide, remindDay, canDayTalk, handleBrat, answer, find, ask, press, believe, consequence, spanked, cancelScene, letGo, force,
  aftercare, aftercareSteps, followUps, followUp, termsSteps, talk, addRule, editRule, removeRule, editSchedule, dayDefaults, fromHome, editTerms, askTerm, termWait, TERM_AGAIN, TERM_TRUST, editYou, youLook, IDENTITY, PRESENTS, YOU_LOOK, schedule, status, praiseDue, hushPraise, atWork, recall, anniversary, consent, gates, gateOpen, bidAnswer, GATE, TIER, firstTest, firstTestRule, checkMarks, salve, marksReport, swat, SWAT_ENOUGH, checkLines, LINES_CHECK, COUNTED_WITH, positionFor, cornerAct, cornerCall, cornerCheck, cornerChoose, cornerBack, cornerStrain, cornerCan, CORNER, MARK_SORE, SALVE_HOURS, SALVE_HEAL, TENDER_FADE, TENDER_MIN, tenderFor, ctx, pressure, severity, localMin, dayOf, nextAt, known, feeling };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.World = api;
})(typeof window !== 'undefined' ? window : globalThis);
