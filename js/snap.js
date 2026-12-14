// Subbi: Snap, the game itself (the same for the same seed). Twenty-four picture cards, six each of four, dealt twelve each, face down.
// You take turns to turn your top card onto the pile in the middle; when it matches the one under it, the first to snap takes the pile.
// Snap on cards that don't match and the pile goes to the other. When the cards are all turned, whoever's taken more has won.
// How quick they are is given (js/world.js, from how rested and happy they are). Now and then, a slip: they snap on a near thing.
//
// Cheating, on their turn only, and each with a clue on screen (js/ui/snap.js shows it): a peek (their top card's corner lifts toward
// them before they turn it: they know it matches, and snap at once), two turned at once (the first slid under the pile, its edge showing,
// their pile down by two, to get to a match), or a false snap (they grab the pile fast on cards that don't match, and the two are fanned as they
// do). In fun (playful), once or twice a game, whatever the score; in earnest (malicious), when they're behind, up to three times.
// Caught (Cheat!, before you turn your next card): what they took by it comes back to you. Called on a turn that was fair: you were wrong.
//
//   Snap.create({ seed, speed (ms, how long they take to snap), mode: 'fair' | 'playful' | 'malicious', slip (chance of a slip) }) → game
//   Snap.flip(G) → { who, cards, match, cheat, them (ms till they snap, or null), slip } (whoever's turn it is)
//   Snap.claim(G, who) → { who, ok, took, real, cheat, slip } (a snap: you, or them when their time's up) · Snap.accuse(G) → { caught, kind }
//   Snap.done(G) · Snap.result(G) → { you, them, winner, mode, cheats: [{ kind, caught }], wrong, missed, slips, finished, turns, total }
//   Snap.KINDS · Snap.TOTAL
(function (root) {
'use strict';
const Rng = root.Rng || (typeof require !== 'undefined' ? require('./rng.js') : null);
const KINDS = ['cup', 'moon', 'cat', 'leaf'], COPIES = 6, TOTAL = KINDS.length * COPIES, HAND = TOTAL / 2;
// (how long you had, if they took a real one: a person snaps well inside this)
const MISSED_MS = 650;

function create(o) {
  const r = Rng.create((o && o.seed) || 1), cards = [];
  for (const k of KINDS) for (let i = 0; i < COPIES; i++) cards.push(k);
  const deck = r.shuffle(cards);
  const mode = (o && o.mode) || 'fair', G = {
    you: deck.slice(0, HAND), them: deck.slice(HAND), pile: [], won: { you: 0, them: 0 }, next: 'you', turns: 0, theirTurns: 0,
    speed: (o && o.speed) || 800, slip: (o && o.slip) || 0, mode, plan: [], cheats: [], wrong: 0, missed: 0, slips: 0,
    race: null, window: null, over: false, rs: r.state,
  };
  // (in fun: once or twice, on turns of their own picking, past the first couple)
  if (mode === 'playful') { const n = r.chance(0.5) ? 2 : 1; while (G.plan.length < n) { const t = r.int(2, HAND - 1); if (!G.plan.includes(t)) G.plan.push(t); } }
  G.rs = r.state;
  return G;
}
const rng = G => { const r = Rng.create(1); r.state = G.rs; return r; };
const keep = (G, r) => { G.rs = r.state; };
const top2 = G => G.pile.length >= 2 && G.pile[G.pile.length - 1] === G.pile[G.pile.length - 2];
// (how long they take, this time: their speed, give or take a fifth)
const their = (G, r) => Math.round(G.speed * r.range(0.8, 1.2));

function flip(G) {
  if (G.over || G.race) return null;
  const who = G.next, hand = G[who]; if (!hand.length) return null;
  const r = rng(G), out = { who, cards: [], match: false, cheat: null, them: null, slip: false };
  if (who === 'you') G.window = null;          // (your turn closes the last of theirs to being called)
  let cheat = null;
  if (who === 'them') {
    const planned = G.mode === 'playful' && G.plan.includes(G.theirTurns);
    const mean = G.mode === 'malicious' && G.cheats.length < 3 && G.won.them < G.won.you && r.chance(0.45);
    if (planned || mean) {
      const t = G.pile[G.pile.length - 1];
      cheat = t && hand[0] === t ? 'peek' : t && hand.length >= 2 && hand[1] === t ? 'double' : 'false';
    }
    G.theirTurns++;
  }
  // (two at once: the first slid under the pile, out of sight but for its edge, so the second lands on the one it matches)
  if (cheat === 'double') { G.pile.unshift(hand.shift()); G.turns++; out.tucked = true; }
  const c = hand.shift(); G.pile.push(c); out.cards.push(c); G.turns++;
  out.match = top2(G); out.cheat = cheat;
  if (cheat) G.cheats.push({ kind: cheat, turn: G.turns, caught: false });
  if (out.match) G.race = { real: true, cheat, them: cheat ? r.int(200, 320) : their(G, r) };
  else if (cheat === 'false') G.race = { real: false, cheat, them: r.int(250, 380) };
  else if (r.chance(G.slip)) { G.race = { real: false, slip: true, them: their(G, r) }; out.slip = true; }
  if (G.race) out.them = G.race.them;
  if (who === 'them') G.window = { cheat, took: 0 };
  // (whose turn next: the other's, unless they've none left)
  const other = who === 'you' ? 'them' : 'you';
  G.next = G[other].length ? other : who;
  keep(G, r); done(G);
  return out;
}
function take(G, who) { const n = G.pile.length; G.won[who] += n; G.pile = []; return n; }
function claim(G, who) {
  const R = G.race, out = { who, ok: false, took: 0, real: !!(R && R.real), cheat: R ? R.cheat || null : null, slip: !!(R && R.slip) };
  G.race = null;
  if (who === 'you') {
    // (a real one: yours. Anything else: the pile's theirs)
    if (R && R.real) { out.ok = true; out.took = take(G, 'you'); } else out.took = -take(G, 'them');
  } else if (R) {
    if (R.real) { out.ok = true; out.took = take(G, 'them'); if (!R.cheat && R.them >= MISSED_MS) G.missed++; }
    else if (R.slip) { G.slips++; out.took = -take(G, 'you'); }
    else { out.ok = true; out.took = take(G, 'them'); }
    if (R.cheat && G.window) G.window.took = out.took;
  }
  done(G);
  return out;
}
function accuse(G) {
  const W = G.window; G.window = null;
  if (!W) return { caught: false, none: true };
  if (W.cheat) {
    const c = G.cheats[G.cheats.length - 1]; if (c) c.caught = true;
    // (caught before they'd grabbed it: a match they cheated their way to is yours; a false snap's just stopped)
    if (G.race && G.race.cheat) { if (G.race.real) { const n = take(G, 'you'); W.took = 0; G.race = null; return { caught: true, kind: W.cheat, back: n }; } G.race = null; }
    if (W.took > 0) { G.won.them -= W.took; G.won.you += W.took; }
    return { caught: true, kind: W.cheat, back: Math.max(0, W.took) };
  }
  G.wrong++;
  return { caught: false, kind: null };
}
function done(G) { if (!G.race && !G.you.length && !G.them.length) G.over = true; return G.over; }
function result(G) {
  const w = G.won;
  return { you: w.you, them: w.them, winner: !G.over ? null : w.you > w.them ? 'you' : w.them > w.you ? 'them' : 'draw', mode: G.mode,
    cheats: G.cheats.map(c => ({ kind: c.kind, caught: c.caught })), wrong: G.wrong, missed: G.missed, slips: G.slips, finished: G.over, turns: G.turns, total: TOTAL };
}

const api = { KINDS, TOTAL, MISSED_MS, create, flip, claim, accuse, done, result };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Snap = api;
})(typeof window !== 'undefined' ? window : globalThis);
