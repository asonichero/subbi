// Subbi: the house rules. A library of rule types the engine can simulate; you choose which apply and set their times and how strict each
// is. Each rule remembers how consistently its breaches have been dealt with: the more consistent you are, the less it's broken.
//
// How a rule comes up (`when`):
//   daily: once a day, at its time (bedtime, the morning check-in, chores, a shower, the room tidy by evening).
//   meal: at each meal (no telly through it).
//   hazard: any time they're tempted, at a rate per hour (a treat without asking).
//   speech: in what they say to you (no back-talk: js/brat.js's sass).
// When it's broken out of your sight, it leaves evidence (or nothing, if they cover it up). `obvious`: the evidence is plain to see. Staying
// up leaves what they stayed up at: the telly on standby, the computer left on, a cold mug by a book (`evidence` by pastime: Rules.evidence).
// `defiable`: a rule they can break in front of you on purpose, to see what you'll do (js/brat.js).
//
//   Rules.TYPES · Rules.make(type, { params, strictness, label }, t) · Rules.label(rule) · Rules.severity(rule) · Rules.chance(rule, ctx)
//   · Rules.due(rule, fromMin, toMin) · Rules.temptation(rule, ctx) · Rules.dealt(rule) · Rules.slid(rule) · Rules.missed(rule)
//   · Rules.evidence(rule, what) · Rules.HONESTY · Rules.DEFIED · Rules.GROUNDED · Rules.BUILT_IN (by id)
(function (root) {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), c01 = x => clamp(x, 0, 1);
const STRICT = { relaxed: { k: 0.7, grace: 30 }, firm: { k: 1, grace: 15 }, strict: { k: 1.3, grace: 0 } };
// base: the chance it's broken on purpose at a neutral moment (a daily or meal rule), or per hour while tempted (hazard).
// forget: how easily it slips the mind (0: it can't). severity: 1 minor, 2 moderate, 3 serious, before strictness.
// temptation(ctx): how tempting breaking it is now (about 0.5–1.5), from their needs. why: what you say in aftercare, when you say why it mattered.
const TYPES = {
  bedtime: { label: 'In bed by {time}', params: { time: '23:00' }, when: 'daily', base: 0.3, forget: 0.2, severity: 2, defiable: true,
    temptation: c => 0.4 + 0.7 * c.needs.rest + 0.4 * (1 - c.needs.fun),
    evidence: {
      tv: { kind: 'lateTelly', text: 'A blanket on the sofa, the telly on standby: they were up long after {time}.', proof: 0.95, hours: 18, hide: 0.1 },
      games: { kind: 'lateGame', text: 'The computer’s been left on, a game paused: they were up playing long after {time}.', proof: 0.9, hours: 18, hide: 0.2 },
      reading: { kind: 'lateBook', text: 'A mug of cocoa gone cold on the table, and the bookmark well on: they were up reading long after {time}.', proof: 0.75, hours: 18, hide: 0.3 },
      cards: { kind: 'lateCards', text: 'A game of patience laid out on the table, half done, and a cold mug by it: they were up long after {time}.', proof: 0.7, hours: 18, hide: 0.35 },
      drawing: { kind: 'lateDrawing', text: 'Pencils all over the table, and a drawing that wasn’t there at {time}: they were up drawing long after.', proof: 0.75, hours: 18, hide: 0.3 },
      puzzle: { kind: 'latePuzzle', text: 'The jigsaw on the table’s a good deal further on than it was at {time}: they were up doing it long after.', proof: 0.75, hours: 18, hide: 0.3 } },
    why: 'When you stay up, the whole next day goes wrong, and you know it. Sleep is part of looking after yourself. That’s what you asked me to hold you to.' },
  checkin: { label: 'Check in with me by {time}', params: { time: '09:00' }, when: 'daily', base: 0.1, forget: 0.7, severity: 1.5,
    temptation: c => 0.6 + 0.6 * (1 - c.needs.rest) + 0.3 * (1 - c.needs.attention),
    evidence: { kind: 'noCheckin', text: 'The pager’s been quiet all morning: no check-in.', proof: 1, hours: 30, hide: 0 }, obvious: true,
    why: 'A page takes a minute. It tells me you’re all right, and it tells you someone’s paying attention.' },
  treats: { label: 'Ask before treats', params: {}, when: 'hazard', base: 0.06, forget: 0.2, severity: 1, defiable: true,
    tempted: c => c.needs.fed < 0.45 || c.needs.fun < 0.35,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.fed) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'wrapper', text: 'A sweet wrapper, half-hidden.', proof: 0.75, hours: 20, hide: 0.6 },
    why: 'It isn’t about the biscuit. It’s about asking. You asked me to help you stop grabbing whatever you want the moment you want it.' },
  tidy: { label: 'Room tidy by {time}', params: { time: '21:00' }, when: 'daily', base: 0.2, forget: 0.3, severity: 1, defiable: true, mess: true,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.rest) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'mess', text: 'The room’s a mess.', proof: 1, hours: 36, hide: 0 }, obvious: true,
    why: 'A tidy room is ten minutes a day. Leave it, and it becomes something you avoid. Little things, done every day. That’s the whole of it.' },
  manners: { label: 'No back-talk', params: {}, when: 'speech', base: 0, forget: 0, severity: 1.5, defiable: true,
    why: 'You can disagree with me. You can tell me I’m wrong. You don’t speak to me like that, and you don’t speak to yourself like that either.' },
  telly: { label: 'No telly at meals', params: {}, when: 'meal', base: 0.25, forget: 0.4, severity: 1, defiable: true,
    temptation: c => 0.5 + 0.6 * (1 - c.needs.attention) + 0.4 * (1 - c.needs.fun),
    why: 'When we eat, we’re together. The telly can wait twenty minutes. You can.' },
  chores: { label: 'Do the {chore} by {time}', params: { chore: 'washing-up', time: '19:00' }, when: 'daily', base: 0.25, forget: 0.35, severity: 1.5, defiable: true,
    temptation: c => 0.5 + 0.7 * (1 - c.needs.rest) + 0.4 * (1 - c.needs.fun),
    evidence: { kind: 'chore', text: 'The {chore}’s still waiting.', proof: 1, hours: 24, hide: 0 }, obvious: true,
    why: 'You said you’d do it, so you do it. That’s how you start trusting yourself again.' },
  shower: { label: 'Shower every day by {time}', params: { time: '22:00' }, when: 'daily', base: 0.15, forget: 0.35, severity: 1,
    temptation: c => 0.5 + 0.8 * (1 - c.needs.rest) + 0.3 * (1 - c.needs.fun),
    evidence: { kind: 'dryTowel', text: 'The towel’s bone dry.', proof: 0.8, hours: 16, hide: 0.3 },
    why: 'Looking after yourself starts with the basics. When the basics go, everything else follows.' },
};
// (two rules that are always in force, and can't be taken out: telling the truth, and taking a consequence once it's given)
const HONESTY = { id: 'honesty', type: 'honesty', label: 'Tell the truth', severity: 3, builtIn: true,
  why: 'You lied to me. Whatever you’d done, that’s worse. I can’t look after you if I can’t believe you.' };
const DEFIED = { id: 'defied', type: 'defied', label: 'Take a consequence once it’s given', severity: 2, builtIn: true,
  why: 'When I give you a consequence, you take it. If you could just walk away from it, none of this would mean anything.' };
// (and while they're grounded: no telly, no games. Only a really naughty sub takes them back (js/world.js); out of your sight, it leaves
// its trace, by what they had on)
const GROUNDED = { id: 'grounded', type: 'grounded', label: 'No telly or games while grounded', severity: 2, builtIn: true,
  evidence: {
    tv: { kind: 'remote', text: 'The remote’s down the side of the sofa, and the telly’s still warm: they had it on, grounded or not.', proof: 0.85, hours: 12, hide: 0.5 },
    games: { kind: 'joystick', text: 'The joystick’s been moved, and the computer’s still warm: they played, grounded or not.', proof: 0.85, hours: 12, hide: 0.5 } },
  why: 'When I take something away, it stays away till I give it back. Sneaking it back is the same as walking out of the corner.' };
const BUILT_IN = { honesty: HONESTY, defied: DEFIED, grounded: GROUNDED };

let seq = 0;
function make(type, opts, t) {
  const T = TYPES[type]; if (!T) throw new Error('No such rule: ' + type);
  const o = opts || {};
  const params = Object.assign({}, T.params, o.params || {});
  for (const k of ['time']) if (k in params && !/^\d{1,2}:\d{2}$/.test(params[k])) throw new Error('A rule’s time is hh:mm.');
  return { id: o.id || `${type}-${(t || 0).toString(36)}-${(seq++).toString(36)}`, type, label: o.label || null, params,
    strictness: STRICT[o.strictness] ? o.strictness : 'firm', consistency: 0.5, kept: 0, broken: 0, made: t || 0 };
}
const fill = (s, params) => String(s).replace(/\{(\w+)\}/g, (m, k) => (params && params[k] != null ? params[k] : m));
const label = r => (r.builtIn ? r.label : fill(r.label || TYPES[r.type].label, r.params));
const type = r => (r.builtIn ? r : TYPES[r.type]);
const severity = r => (r.builtIn ? r.severity : TYPES[r.type].severity * STRICT[r.strictness].k);
const grace = r => (r.builtIn ? 0 : STRICT[r.strictness].grace);
// (what breaking it leaves behind, if anything: for a rule whose evidence depends on what they were doing, by that, or the first)
const evidence = (r, what) => { const E = (r.builtIn ? r : TYPES[r.type] || {}).evidence; if (!E || E.kind) return E || null; return E[what] || E[Object.keys(E)[0]]; };
const minutesOf = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return ((h * 60 + m) % 1440 + 1440) % 1440; };
// (a daily rule comes up when the clock passes its time, plus the grace its strictness allows: between fromMin and toMin, local minutes of
// the day, toMin after fromMin, wrapping past midnight)
function due(r, fromMin, toMin) {
  const T = TYPES[r.type]; if (!T || T.when !== 'daily') return false;
  const at = (minutesOf(r.params.time) + grace(r)) % 1440;
  if (toMin < fromMin) return at > fromMin || at <= toMin;
  return at > fromMin && at <= toMin;
}
const temptation = (r, c) => { const T = TYPES[r.type]; return T && T.temptation ? clamp(T.temptation(c), 0.2, 2) : 1; };
// The chance they break it, this time (or this hour, for a hazard). ctx: { sub, rel, needs, brat (pressure, 0–1) }.
// Two ways: on purpose, which their will against their restraint decides; and simply forgetting, which their style and mindfulness decide.
// Their restraint: how far they give way to you, how consistently this rule's been held, trust, and doing as they're told: a little of it
// their nature (the style's compliance), most of it how lately and how fairly they've been corrected (rel.compliance, which fades).
function chance(r, c) {
  const T = TYPES[r.type]; if (!T) return 0;
  const S = c.sub, R = c.rel;
  const will = 0.5 * S.meters.wilfulness + 0.6 * R.defiance + 0.4 * R.resentment + 0.8 * Math.max(0, (c.brat || 0) - 0.3);
  const restraint = 0.6 * R.submission + 0.7 * (r.consistency - 0.5) + 0.25 * R.comfort + 0.2 * S.meters.compliance + 0.6 * (R.compliance || 0);
  const f = 1 / (1 + Math.exp(-3.5 * (will - restraint)));
  const onPurpose = T.base * temptation(r, c) * 2 * f;
  const styleForget = (root.Sub || require('./sub.js')).STYLES[S.style].forget;
  const forget = T.when === 'hazard' ? 0 : styleForget * T.forget * (1 - S.meters.mindfulness) * (1.3 - c.needs.rest);
  return clamp(1 - (1 - onPurpose) * (1 - forget), 0, 0.9);
}
// (and after: dealt with, it holds better; let slide, or never found out, it holds worse)
const dealt = r => { r.consistency = c01(r.consistency + (1 - r.consistency) * 0.25); return r; };
const slid = r => { r.consistency = c01(r.consistency * 0.7); return r; };
const missed = r => { r.consistency = c01(r.consistency * 0.88); return r; };

const api = { TYPES, STRICT, HONESTY, DEFIED, GROUNDED, BUILT_IN, evidence, make, label, type, severity, grace, minutesOf, due, temptation, chance, dealt, slid, missed, fill };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
