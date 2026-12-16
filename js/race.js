// Subbi: the race game, the game itself (the same for the same seed). A board of forty-eight squares, six rows of eight, a die, a counter
// each, off the board to start. You take turns to roll and move on that many; past the last is home, and first home wins. Land at the foot
// of a shortcut and you go up it; at the top of a slip and you slide down it. The same board for plain rules and house rules; house rules
// add the forfeit squares, nearly one in three: land on one and you draw a forfeit, from your deck or theirs.
// Theirs: swats, paid after, as many as the die said on the roll that landed them there, or two more for luck; and how what's owed is
// paid: bare, or with an implement their terms allow (the belt, and sometimes the paddle, over the arm of the sofa) (all of these only if
// their terms allow a spanking; bare, only if they allow bare); a turn missed, nose to the wall, back three, asking properly for every roll
// till the end, something nice said about you, swapping places with you, or five minutes in the corner, after, as play (if their terms allow
// corner time; up to fifteen; bare, if bare was drawn). Bare is in their deck if their terms allow it and swats or corner time.
// Yours: a cuddle, after, something you like about them, after, letting them off two of what they owe, a turn missed, back three, or
// swapping places with them.
//
// Miscounting, on their turn only (js/ui/race.js shows it): the die says one thing and they move another, to land on a shortcut, or
// clear of a slip or a forfeit. In fun (playful), brazenly, counting out loud, once or twice a game, and sometimes for no reason at all;
// in earnest (malicious), quietly, when they're behind or to dodge a slip, up to three times. Count!, until the next roll: caught, they go
// back to where the die put them (shortcut, slip or forfeit and all). Called on a turn they counted right: you were wrong.
//
//   Race.create({ seed, mode: 'fair' | 'playful' | 'malicious', rules: 'plain' | 'house', swats (bool: their terms allow a spanking), bare (bool: and
//   bare), implements ([spoon, hairbrush, paddle, belt]: those their terms allow), corner (bool: corner time), owed? ({ swats, you, bare, implement,
//   arm, corner (minutes) }: carried over from
//   the game before, in a rematch: it's added to, and settled after the last) }) → game
//   Race.roll(G) → { who, skipped } | { who, roll, from, to (where the move ended), steps, cheat: null | { real, delta, how }, jump, forfeit, home }
//   Race.accuse(G) → { caught, from, to, jump, forfeit } · Race.done(G)
//   Race.result(G) → { finished, winner, you, them, mode, rules, cheats: [{ delta, how, caught }], wrong, turns, owed: { swats, you: [...] }, forfeits }
//   Race.N · Race.JUMPS · Race.FORFEIT_AT · Race.FORFEITS
(function (root) {
'use strict';
const Rng = root.Rng || (typeof require !== 'undefined' ? require('./rng.js') : null);
const N = 48;
// (shortcuts up, slips down: the board's own, the same every game; and the forfeit squares, clear of them)
const JUMPS = { 3: 13, 9: 22, 20: 30, 27: 38, 34: 44, 16: 6, 25: 12, 32: 19, 41: 29, 46: 35 };
const FORFEIT_AT = [5, 8, 11, 14, 17, 21, 24, 26, 28, 31, 33, 36, 39, 42, 45];
const IMPL = { spoon: 'the wooden spoon', hairbrush: 'the hairbrush', paddle: 'the paddle', belt: 'the belt' };
const FORFEITS = {
  swats: { who: 'them', swats: true, text: 'Swats, after: as many as the die said.' },
  extra: { who: 'them', swats: true, text: 'Two more swats, after, for luck.' },
  bare: { who: 'them', how: true, text: 'Bare: whatever’s owed is taken bare.' },
  implement: { who: 'them', how: true, text: 'An implement, for whatever’s owed.' },
  corner: { who: 'them', text: 'Five minutes in the corner, after.' },
  miss: { text: 'Miss a turn: nose to the wall.' }, back: { text: 'Back three squares.' }, swap: { text: 'Swap places with the other player.' },
  manners: { who: 'them', text: 'Ask properly for every roll, till the end.' }, nice: { who: 'them', text: 'Say something nice about the other player.' },
  cuddle: { who: 'you', text: 'A cuddle, after.' }, praise: { who: 'you', text: 'Tell {them} something you like about {them}, after.' },
  letOff: { who: 'you', text: 'Let {them} off two of what {they} owe{s}.' },
};
const CORNER_MINS = 5, CORNER_MAX = 15;
const COUNT = ['', 'One swat', 'Two swats', 'Three swats', 'Four swats', 'Five swats', 'Six swats'];
// (their deck: swats three times over, the rest once; what's allowed decides the rest)
function deck(G, who) {
  if (who === 'you') return ['cuddle', 'praise', 'miss', 'back', 'swap'].concat(G.swats ? ['letOff'] : []);
  const corner = G.corner ? ['corner'] : [];
  if (!G.swats) return ['miss', 'back', 'manners', 'nice', 'swap'].concat(corner, G.bare ? ['bare'] : []);
  return ['swats', 'swats', 'swats', 'extra', 'miss', 'back', 'manners', 'nice', 'swap'].concat(G.bare ? ['bare'] : [], G.impls.length ? ['implement'] : [], corner);
}

function create(o) {
  o = o || {};
  const r = Rng.create(o.seed || 1), mode = o.mode || 'fair', rules = o.rules === 'house' ? 'house' : 'plain';
  const G = {
    pos: { you: 0, them: 0 }, next: 'you', turns: 0, theirTurns: 0, mode, rules, swats: !!o.swats, over: false, winner: null,
    bare: (!!o.swats || !!o.corner) && !!o.bare, impls: o.swats ? (o.implements || []).filter(k => IMPL[k]) : [], corner: !!o.corner,
    miss: { you: false, them: false }, manners: false, decks: { you: [], them: [] }, forfeits: [],
    owed: { swats: (o.owed && o.owed.swats) || 0, you: ((o.owed && o.owed.you) || []).slice(), bare: !!(o.owed && o.owed.bare), implement: (o.owed && o.owed.implement) || null, arm: !!(o.owed && o.owed.arm), corner: (o.owed && o.owed.corner) || 0 },
    cheats: [], cheatsLeft: mode === 'playful' ? r.int(1, 2) : mode === 'malicious' ? 3 : 0, plan: mode === 'playful' ? r.int(2, 6) : 0, window: null, wrong: 0, rs: 0,
  };
  G.rs = r.state;
  return G;
}
const rng = G => { const r = Rng.create(1); r.state = G.rs; return r; };
const keep = (G, r) => { G.rs = r.state; };
const other = who => (who === 'you' ? 'them' : 'you');
const isForfeit = (G, sq) => G.rules === 'house' && FORFEIT_AT.includes(sq);

// (a forfeit drawn: from the top of their deck, shuffled again when it runs out. Swats: as many as the roll that landed them there. How
// what's owed is paid: bare, or with an implement (the last drawn), the belt over the arm of the sofa, the paddle sometimes. As it was
// before, kept, in case it's undone: a miscount, caught)
const snap = G => ({ pos: Object.assign({}, G.pos), miss: Object.assign({}, G.miss), manners: G.manners, owed: Object.assign({}, G.owed, { you: G.owed.you.slice() }) });
function draw(G, who, r, roll) {
  const D = G.decks[who];
  if (!D.length) G.decks[who] = r.shuffle(deck(G, who));
  const kind = G.decks[who].pop(), F = FORFEITS[kind], out = { who, kind, text: F.text, before: snap(G) };
  if (kind === 'swats') { const n = Math.max(1, Math.min(6, roll || 1)); G.owed.swats += n; out.n = n; out.text = `${COUNT[n]}, after: what the die said.`; }
  else if (kind === 'extra') { G.owed.swats += 2; out.n = 2; }
  else if (kind === 'bare') G.owed.bare = true;
  else if (kind === 'corner') { G.owed.corner = Math.min(CORNER_MAX, (G.owed.corner || 0) + CORNER_MINS); out.n = G.owed.corner; if (out.n > CORNER_MINS) out.text = `Five more minutes in the corner, after: ${out.n} in all.`; }
  else if (kind === 'implement') {
    const k = r.pick(G.impls), arm = k === 'belt' || (k === 'paddle' && r.chance(0.5));
    Object.assign(G.owed, { implement: k, arm }); out.implement = k; out.arm = arm;
    out.text = `${IMPL[k][0].toUpperCase() + IMPL[k].slice(1)}, for whatever’s owed${arm ? ', over the arm of the sofa' : ''}.`;
  }
  else if (kind === 'letOff') { out.n = Math.min(2, G.owed.swats); G.owed.swats -= out.n; }
  else if (kind === 'swap') { out.swap = { you: [G.pos.you, G.pos.them], them: [G.pos.them, G.pos.you] }; const a = G.pos.you; G.pos.you = G.pos.them; G.pos.them = a; }
  else if (kind === 'miss') G.miss[who] = true;
  else if (kind === 'back') { out.from = G.pos[who]; G.pos[who] = Math.max(0, G.pos[who] - 3); out.to = G.pos[who]; }
  else if (kind === 'manners') G.manners = true;
  else if (kind === 'cuddle' || kind === 'praise') G.owed.you.push(kind);
  G.forfeits.push({ who, kind });
  return out;
}
// (where a move ends: home, or up a shortcut or down a slip, or a forfeit)
function land(G, who, sq, r, roll) {
  const out = { to: sq, jump: null, forfeit: null, home: false };
  if (sq >= N) { G.pos[who] = N; out.to = N; out.home = true; G.over = true; G.winner = who; return out; }
  G.pos[who] = sq;
  if (JUMPS[sq] != null) { out.jump = { from: sq, to: JUMPS[sq], up: JUMPS[sq] > sq }; G.pos[who] = out.to = JUMPS[sq]; return out; }
  if (isForfeit(G, sq)) out.forfeit = draw(G, who, r, roll);
  out.to = G.pos[who];
  return out;
}
// (how good a square is to land on, for them: home or a shortcut good, a slip bad, a forfeit not wanted)
function worth(G, sq) {
  if (sq >= N) return 4;
  const j = JUMPS[sq]; if (j != null) return (j - sq) / 3;
  if (isForfeit(G, sq)) return -1;
  return 0;
}
// (whether they miscount this turn, and by how much: in fun, for a shortcut or a slip dodged, or now and then for nothing; in earnest,
// only when it helps and they're behind, or to dodge a slip)
function miscount(G, from, roll, r) {
  if (!G.cheatsLeft || G.mode === 'fair') return 0;
  const real = from + roll, w0 = worth(G, real);
  let best = 0, bw = w0;
  for (const d of [1, 2, -1]) { if (roll + d < 1) continue; const w = worth(G, from + roll + d) - 0.15 * Math.abs(d); if (w > bw + 0.5) { best = d; bw = w; } }
  if (G.mode === 'playful') {
    if (best && r.chance(0.7)) return best;
    if (G.theirTurns >= G.plan && r.chance(0.3)) return 1;
    return 0;
  }
  const behind = G.pos.them < G.pos.you, slip = JUMPS[real] != null && JUMPS[real] < real;
  return best && (behind || slip) && r.chance(0.75) ? best : 0;
}

// (a roll, for whoever's turn it is; a turn to miss, missed. Any roll closes the window to call the last one.)
function roll(G) {
  if (G.over) return null;
  const r = rng(G), who = G.next; G.window = null;
  G.next = other(who); G.turns++; if (who === 'them') G.theirTurns++;
  if (G.miss[who]) { G.miss[who] = false; keep(G, r); return { who, skipped: true }; }
  const n = r.int(1, 6), from = G.pos[who];
  let delta = who === 'them' ? miscount(G, from, n, r) : 0, cheat = null;
  if (delta) {
    G.cheatsLeft--;
    cheat = { real: from + n, delta, how: G.mode === 'playful' ? 'brazen' : 'subtle', caught: false, turn: G.turns };
    G.cheats.push(cheat);
  }
  const steps = n + delta, L = land(G, who, from + steps, r, n);
  // (their move, open to Count! till the next roll: a miscount or not)
  if (cheat) cheat.drew = L.forfeit;
  if (who === 'them') G.window = { cheat, from, roll: n };
  keep(G, r);
  return { who, roll: n, from, steps, to: L.to, cheat: cheat && { real: cheat.real, delta, how: cheat.how }, jump: L.jump, forfeit: L.forfeit, home: L.home };
}
// (Count!: caught, back to where the die put them; a forfeit they'd dodged, drawn now. Home by a miscount isn't home.)
function accuse(G) {
  const W = G.window; G.window = null;
  if (!W) return { caught: false, none: true };
  if (W.cheat && !W.cheat.caught) {
    const r = rng(G); W.cheat.caught = true;
    // (undo what the miscount drew: a forfeit's swats or turn, and home)
    if (G.over && G.winner === 'them') { G.over = false; G.winner = null; G.next = 'you'; }
    const d = W.cheat.drew; if (d) { const B = d.before; G.pos.you = B.pos.you; G.miss = B.miss; G.manners = B.manners; G.owed = B.owed; G.forfeits.pop(); }
    const L = land(G, 'them', W.cheat.real, r, W.roll); keep(G, r);
    return { caught: true, from: W.from, to: L.to, jump: L.jump, forfeit: L.forfeit, home: L.home };
  }
  G.wrong++;
  return { caught: false };
}
function done(G) { return G.over; }
function result(G) {
  return { finished: G.over, winner: G.winner, you: G.pos.you, them: G.pos.them, mode: G.mode, rules: G.rules,
    cheats: G.cheats.map(c => ({ delta: c.delta, how: c.how, caught: c.caught })), wrong: G.wrong, turns: G.turns,
    owed: { swats: G.owed.swats, you: G.owed.you.slice(), bare: G.owed.bare, implement: G.owed.implement, arm: G.owed.arm, corner: G.owed.corner || 0 }, forfeits: G.forfeits.length, manners: G.manners };
}

const api = { N, JUMPS, FORFEIT_AT, FORFEITS, IMPL, CORNER_MINS, CORNER_MAX, create, roll, accuse, done, result };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Race = api;
})(typeof window !== 'undefined' ? window : globalThis);
