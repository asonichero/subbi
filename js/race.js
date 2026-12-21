// Subbi: the race game, the game itself (the same for the same seed). A board of forty-eight squares, six rows of eight, a die, a counter
// each, off the board to start. You take turns to roll and move on that many; past the last is home, and first home wins. Land at the foot
// of a shortcut and you go up it; at the top of a slip and you slide down it. The same board for plain rules and house rules; house rules
// add the forfeit squares, nearly one in three: land on one and you draw a forfeit, from your deck or theirs.
// Theirs: swats, paid after, as many as the die said on the roll that landed them there, or two more for luck; and how what's owed is
// paid: bare, or with an implement their terms allow (the belt, and sometimes the paddle, over the arm of the sofa) (all of these only if
// their terms allow a spanking; bare, only if they allow bare); a turn missed, nose to the wall, back three, swapping places, asking
// properly for every roll till the end, or five minutes in the corner, after, as play (if their terms allow corner time; up to fifteen;
// bare, if bare was drawn). Bare is in their deck if their terms allow it and swats or corner.
// Yours: a cuddle, after, five minutes on your lap (another, five more), kisses in it, as many as the die said or two more (as their swats,
// if their terms allow kisses), something you like about them (once: not while one's owed), letting them off two swats (owed, or the next
// drawn), a turn missed, back three, or swapping places. Back three or five lands you again: a shortcut, a slip, another star (three cards
// at most to a move). Swapping places only works from in front; level or behind, it's back five.
// The stake, chosen before the game (1, 2 or 3): their swats cards and your kisses cards count that many times over. Letting off doesn't:
// it's two, whatever's at stake.
// And outside the cards, house rules only (Race.pay: theirs a swat, or with no swats in their terms a minute in the corner; yours a kiss,
// or with no kisses in their terms a minute of the cuddle): down a slip, one; a miscount caught, two; and the loser pays, one for every
// row of the board they're short of home. Not at stake: these are what they are.
//
// Miscounting, on their turn only (js/ui/race.js shows it): the die says one thing and they move another, to land on a shortcut, or
// clear of a slip or a forfeit. In fun (playful), brazenly, counting out loud, once or twice a game, and sometimes for no reason at all;
// in earnest (malicious), quietly, when they're behind or to dodge a slip, up to three times. Count!, until the next roll: caught, they go
// back to where the die put them (shortcut, slip or forfeit and all), and it costs them. Called on a turn they counted right: you were wrong.
// Asking properly, once it's drawn: they ask (Go on lets them), or forget, or won't, and roll all the same. Not asked, it's yours to
// call, Didn't ask, till your next roll (Race.callAsk): a swat more. Not called, it's let go.
//
//   Race.create({ seed, mode: 'fair' | 'playful' | 'malicious', rules: 'plain' | 'house', stake (1–3), swats (bool: their terms allow a spanking), bare (bool: and
//   bare), implements ([spoon, hairbrush, paddle, belt]: those their terms allow), corner (bool: corner time), kisses (bool), owed? ({ swats,
//   credit (let off, to come), bare, implement, arm, corner (minutes), cuddle (minutes), kisses, praise }: carried over from the game before, in
//   a rematch: it's added to, and settled after the last) }) → game
//   Race.roll(G) → { who, skipped } | { who, roll, from, to (where the move ended), steps, cheat: null | { real, delta, how }, jump, forfeit
//   (and forfeit.then, where a move back landed), jump.pays (down a slip), home, pays (home: the loser's), ask } · Race.ask(G) → null | { how: 'asks' |
//   'forgot' | 'wont' } · Race.callAsk(G) → { none } | { how, pays } (G.unasked: open to call, till your next roll)
//   Race.accuse(G) → { caught, from, to, jump, forfeit, pays } · Race.done(G)
//   Race.result(G) → { finished, winner, you, them, mode, rules, stake, cheats: [{ delta, how, caught }], wrong, turns, owed, forfeits, manners,
//   asks: { forgot, wont, called }, lost (the loser's pays) }
//   pays: { who, swats?, off?, corner?, kisses?, cuddle?, rows?, text }
//   Race.N · Race.ROW · Race.JUMPS · Race.FORFEIT_AT · Race.FORFEITS · Race.STAKES · Race.num(n) (in words)
(function (root) {
'use strict';
const Rng = root.Rng || (typeof require !== 'undefined' ? require('./rng.js') : null);
const N = 48, ROW = 8;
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
  miss: { text: 'Miss a turn: nose to the wall.' }, back: { text: 'Back three squares.' },
  swap: { text: 'In the lead? Swap places. If not, back five squares.' },
  manners: { who: 'them', text: 'Ask properly for every roll, till the end, or it’s a swat more.' },
  cuddle: { who: 'you', text: 'A cuddle, after: five minutes on your lap.' }, praise: { who: 'you', text: 'Tell {them} something you like about {them}, after.' },
  kisses: { who: 'you', kisses: true, text: 'Kisses, after, in a cuddle: as many as the die said.' },
  moreKisses: { who: 'you', kisses: true, text: 'Two more kisses, after, for luck.' },
  letOff: { who: 'you', text: 'Let {them} off two swats, owed or to come.' },
};
const CORNER_MINS = 5, CORNER_MAX = 15, CUDDLE_MINS = 5, CHAIN = 3;
// (the stake: once, twice or three times over; what a slide, a miscount caught and not asking cost)
const STAKES = [1, 2, 3], STAKE_SAID = { 2: 'doubled', 3: 'trebled' }, SLIDE = 1, MISCOUNT = 2, UNASKED = 1;
const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
  'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const num = n => WORD[n] || String(n);
const cap = t => t[0].toUpperCase() + t.slice(1);
const swatsSaid = n => (n === 1 ? 'one swat' : num(n) + ' swats'), kissesSaid = n => (n === 1 ? 'one kiss' : num(n) + ' kisses');
const staked = G => (G.stake > 1 ? ', ' + STAKE_SAID[G.stake] : '');
// (asking properly, once it's drawn: how often they forget, and how often they won't, by how they're playing)
const ASK = { fair: { forget: 0.08, wont: 0 }, playful: { forget: 0.2, wont: 0.05 }, malicious: { forget: 0.1, wont: 0.25 } };
// (their deck: swats three times over, the rest once; what's allowed decides the rest. Yours: kisses three times over, if their terms have
// kisses, and two more once, as theirs; a compliment only while none's owed)
function deck(G, who) {
  if (who === 'you') {
    return ['cuddle', 'miss', 'back', 'swap'].concat(G.owed.praise ? [] : ['praise'], G.swats ? ['letOff'] : [], G.kisses ? ['kisses', 'kisses', 'kisses', 'moreKisses'] : []);
  }
  const corner = G.corner ? ['corner'] : [], manners = G.swats || G.corner ? ['manners'] : [];
  if (!G.swats) return ['miss', 'back', 'swap'].concat(manners, corner, G.bare ? ['bare'] : []);
  return ['swats', 'swats', 'swats', 'extra', 'miss', 'back', 'swap'].concat(manners, G.bare ? ['bare'] : [], G.impls.length ? ['implement'] : [], corner);
}
// (what's owed: carried over from the game before, in a rematch. An older save's list of yours: a cuddle five minutes, a compliment once)
function owedFrom(O) {
  O = O || {};
  const you = Array.isArray(O.you) ? O.you : [];
  return { swats: O.swats || 0, credit: O.credit || 0, bare: !!O.bare, implement: O.implement || null, arm: !!O.arm, corner: O.corner || 0,
    cuddle: (O.cuddle || 0) + CUDDLE_MINS * you.filter(k => k === 'cuddle').length, kisses: O.kisses || 0, praise: !!O.praise || you.includes('praise') };
}

function create(o) {
  o = o || {};
  const r = Rng.create(o.seed || 1), mode = o.mode || 'fair', rules = o.rules === 'house' ? 'house' : 'plain';
  const G = {
    pos: { you: 0, them: 0 }, next: 'you', turns: 0, theirTurns: 0, mode, rules, swats: !!o.swats, over: false, winner: null,
    bare: (!!o.swats || !!o.corner) && !!o.bare, impls: o.swats ? (o.implements || []).filter(k => IMPL[k]) : [], corner: !!o.corner, kisses: !!o.kisses,
    miss: { you: false, them: false }, manners: false, asked: null, unasked: null, asks: { forgot: 0, wont: 0, called: 0 }, decks: { you: [], them: [] }, forfeits: [],
    owed: owedFrom(o.owed), stake: STAKES.includes(o.stake) ? o.stake : 1, lost: null,
    cheats: [], cheatsLeft: mode === 'playful' ? r.int(1, 2) : mode === 'malicious' ? 3 : 0, plan: mode === 'playful' ? r.int(2, 6) : 0, window: null, wrong: 0, rs: 0,
  };
  G.rs = r.state;
  return G;
}
const rng = G => { const r = Rng.create(1); r.state = G.rs; return r; };
const keep = (G, r) => { G.rs = r.state; };
const other = who => (who === 'you' ? 'them' : 'you');
const isForfeit = (G, sq) => G.rules === 'house' && FORFEIT_AT.includes(sq);
// (swats owed: less any let off ahead of time. O: what's owed, or a snapshot's of it)
function addSwats(G, n, O) { O = O || G.owed; const off = Math.min(O.credit || 0, n); O.credit = (O.credit || 0) - off; O.swats += n - off; return off; }
const offSaid = off => (off ? ` (${num(off)} let off)` : '');
// (a cost outside the cards: theirs, swats, or with no swats in their terms minutes in the corner (to fifteen); yours, kisses, or with no
// kisses in their terms minutes of the cuddle. Nothing, if nothing's in their terms. O: as addSwats)
function pay(G, who, n, O) {
  O = O || G.owed;
  if (who === 'them') {
    if (G.swats) { const off = addSwats(G, n, O); return { who, swats: n, off }; }
    if (G.corner) { const was = O.corner || 0; O.corner = Math.min(CORNER_MAX, was + n); return O.corner > was ? { who, corner: O.corner - was } : null; }
    return null;
  }
  if (G.kisses) { O.kisses = (O.kisses || 0) + n; return { who, kisses: n }; }
  O.cuddle = (O.cuddle || 0) + n; return { who, cuddle: n };
}
// (what a cost comes to, said: two swats, a minute in the corner, three kisses, a minute of the cuddle)
function paid(p) {
  if (p.swats) return (p.swats === 1 ? 'a swat' : num(p.swats) + ' swats');
  if (p.corner) return (p.corner === 1 ? 'a minute' : num(p.corner) + ' minutes') + ' in the corner';
  if (p.kisses) return p.kisses === 1 ? 'a kiss' : num(p.kisses) + ' kisses';
  return (p.cuddle === 1 ? 'a minute' : num(p.cuddle) + ' minutes') + ' of the cuddle';
}

// (a forfeit drawn: from the top of their deck, shuffled again when it runs out. Swats: as many as the roll that landed them there. How
// what's owed is paid: bare, or with an implement (the last drawn), the belt over the arm of the sofa, the paddle sometimes. Sent back,
// back three or five: where that lands counts too.)
function draw(G, who, r, roll) {
  if (!G.decks[who].length) G.decks[who] = r.shuffle(deck(G, who));
  const kind = G.decks[who].pop(), F = FORFEITS[kind], out = { who, kind, text: F.text }, die = Math.max(1, Math.min(6, roll || 1));
  if (kind === 'swats') { const n = die * G.stake, off = addSwats(G, n); out.n = n; out.off = off; out.text = `${cap(swatsSaid(n))}, after: what the die said${staked(G)}${offSaid(off)}.`; }
  else if (kind === 'extra') { const n = 2 * G.stake, off = addSwats(G, n); out.n = n; out.off = off; out.text = `${cap(num(n))} more swats, after, for luck${G.stake > 1 ? ': two' + staked(G) : ''}${offSaid(off)}.`; }
  else if (kind === 'bare') G.owed.bare = true;
  else if (kind === 'corner') { G.owed.corner = Math.min(CORNER_MAX, (G.owed.corner || 0) + CORNER_MINS); out.n = G.owed.corner; if (out.n > CORNER_MINS) out.text = `Five more minutes in the corner, after: ${out.n} in all.`; }
  else if (kind === 'implement') {
    const k = r.pick(G.impls), arm = k === 'belt' || (k === 'paddle' && r.chance(0.5));
    Object.assign(G.owed, { implement: k, arm }); out.implement = k; out.arm = arm;
    out.text = `${IMPL[k][0].toUpperCase() + IMPL[k].slice(1)}, for whatever’s owed${arm ? ', over the arm of the sofa' : ''}.`;
  }
  // (let off two, whatever's at stake: from what's owed, and what isn't yet, from the next swats drawn)
  else if (kind === 'letOff') {
    const k = 2, now = Math.min(k, G.owed.swats); G.owed.swats -= now; G.owed.credit = (G.owed.credit || 0) + k - now; out.n = now; out.credit = k - now;
    out.text = `Let {them} off ${num(k)} swats, owed or to come.`;
  }
  // (swap: only from in front; behind or level, it's back five)
  else if (kind === 'swap') {
    const o = other(who);
    if (G.pos[who] > G.pos[o]) { out.swap = { you: [G.pos.you, G.pos.them], them: [G.pos.them, G.pos.you] }; const a = G.pos.you; G.pos.you = G.pos.them; G.pos.them = a; out.text = 'In the lead: swap places with the other player.'; }
    else { out.back = 5; out.from = G.pos[who]; G.pos[who] = Math.max(0, out.from - 5); out.to = G.pos[who]; out.text = 'Not in the lead: back five squares.'; }
  }
  else if (kind === 'miss') G.miss[who] = true;
  else if (kind === 'back') { out.back = 3; out.from = G.pos[who]; G.pos[who] = Math.max(0, out.from - 3); out.to = G.pos[who]; }
  else if (kind === 'manners') { G.manners = true; if (!G.swats) out.text = 'Ask properly for every roll, till the end, or it’s a minute more in the corner.'; }
  else if (kind === 'cuddle') { G.owed.cuddle = (G.owed.cuddle || 0) + CUDDLE_MINS; out.n = G.owed.cuddle; if (out.n > CUDDLE_MINS) out.text = `Five more minutes of cuddling, after: ${out.n} in all.`; }
  else if (kind === 'kisses') { const n = die * G.stake; G.owed.kisses = (G.owed.kisses || 0) + n; out.n = n; out.text = `${cap(kissesSaid(n))}, after, in a cuddle: what the die said${staked(G)}.`; }
  else if (kind === 'moreKisses') { const n = 2 * G.stake; G.owed.kisses = (G.owed.kisses || 0) + n; out.n = n; out.text = `${cap(num(n))} more kisses, after, for luck${G.stake > 1 ? ': two' + staked(G) : ''}.`; }
  else if (kind === 'praise') G.owed.praise = true;
  G.forfeits.push({ who, kind });
  return out;
}
// (where a move ends: home, or up a shortcut or down a slip, or a forfeit; a forfeit that sends them back lands them again, three draws
// at most to a move. House rules: down a slip costs one; home, the loser pays, one for every row they're short of it)
function land(G, who, sq, r, roll, depth) {
  depth = depth || 0;
  const out = { to: sq, jump: null, forfeit: null, home: false };
  if (sq >= N) {
    G.pos[who] = N; out.to = N; out.home = true; G.over = true; G.winner = who;
    if (G.rules === 'house') {
      const lo = other(who), rows = Math.ceil((N - G.pos[lo]) / ROW), p = pay(G, lo, rows);
      if (p) { p.rows = rows; p.text = `Loser pays: ${num(rows)} row${rows === 1 ? '' : 's'} short of home, ${paid(p)}${offSaid(p.off)}.`; out.pays = G.lost = p; }
    }
    return out;
  }
  G.pos[who] = sq;
  if (JUMPS[sq] != null) {
    out.jump = { from: sq, to: JUMPS[sq], up: JUMPS[sq] > sq }; G.pos[who] = out.to = JUMPS[sq];
    if (!out.jump.up && G.rules === 'house') { const p = pay(G, who, SLIDE); if (p) { p.text = `Down the slip: ${paid(p)} more${offSaid(p.off)}.`; out.jump.pays = p; } }
    return out;
  }
  if (isForfeit(G, sq) && depth < CHAIN) {
    const f = out.forfeit = draw(G, who, r, roll);
    if (f.back) f.then = land(G, who, f.to, r, roll, depth + 1);
  }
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
// (asking properly, their turn, once it's been drawn: they ask ('asks': Go on lets them), forget, or won't, and roll all the same. Once a
// turn: asked again, the same answer. Not asked: yours to call, till your next roll (Race.callAsk))
function ask(G) {
  if (G.over || G.next !== 'them' || !G.manners || G.miss.them) return null;
  if (G.asked && G.asked.turn === G.turns) return G.asked;
  const r = rng(G), P = ASK[G.mode] || ASK.fair, x = r.next();
  const how = x < P.wont ? 'wont' : x < P.wont + P.forget ? 'forgot' : 'asks', out = { turn: G.turns, how };
  if (how !== 'asks') G.asks[how]++;
  G.asked = out; keep(G, r);
  return out;
}
// (Didn't ask, called: a swat more, or with no swats in their terms a minute in the corner. A miscount on that move, still open to
// Count!, undoes the move, not this: it's kept in what the move's undone back to, too.)
function callAsk(G) {
  const U = G.unasked; G.unasked = null;
  if (!U) return { none: true };
  G.asks.called++;
  const p = pay(G, 'them', UNASKED), C = G.window && G.window.cheat;
  if (p && C && !C.caught && C.before) pay(G, 'them', UNASKED, C.before.owed);
  if (p) p.text = `${U.how === 'wont' ? 'Wouldn’t ask' : 'Didn’t ask'}: ${paid(p)} more${offSaid(p.off)}.`;
  return { how: U.how, pays: p };
}
// (as it stands, kept, in case it's undone: a miscount, caught)
const snap = G => ({ pos: Object.assign({}, G.pos), miss: Object.assign({}, G.miss), manners: G.manners, owed: Object.assign({}, G.owed),
  decks: { you: G.decks.you.slice(), them: G.decks.them.slice() }, forfeits: G.forfeits.length });

// (a roll, for whoever's turn it is; a turn to miss, missed. Any roll closes the window to call the last one.)
function roll(G) {
  if (G.over) return null;
  const A = ask(G), r = rng(G), who = G.next; G.window = null; G.unasked = null;
  G.next = other(who); G.turns++; if (who === 'them') G.theirTurns++;
  if (G.miss[who]) { G.miss[who] = false; keep(G, r); return { who, skipped: true }; }
  // (not asked: open to Didn't ask, till your next roll)
  if (who === 'them' && A && A.how !== 'asks') G.unasked = { how: A.how, turn: G.turns };
  const n = r.int(1, 6), from = G.pos[who];
  let delta = who === 'them' ? miscount(G, from, n, r) : 0, cheat = null;
  if (delta) {
    G.cheatsLeft--;
    cheat = { real: from + n, delta, how: G.mode === 'playful' ? 'brazen' : 'subtle', caught: false, turn: G.turns, before: snap(G) };
    G.cheats.push(cheat);
  }
  const steps = n + delta, L = land(G, who, from + steps, r, n);
  // (their move, open to Count! till the next roll: a miscount or not)
  if (cheat) cheat.drew = L.forfeit;
  if (who === 'them') G.window = { cheat, from, roll: n };
  keep(G, r);
  return { who, roll: n, from, steps, to: L.to, cheat: cheat && { real: cheat.real, delta, how: cheat.how }, jump: L.jump, forfeit: L.forfeit, home: L.home, pays: L.pays || null, ask: A };
}
// (Count!: caught, back to where the die put them, and everything the miscount drew undone, the card back on the deck; a forfeit they'd
// dodged, drawn now. Home by a miscount isn't home, and the loser doesn't pay. Caught, under house rules, it's two swats more.)
function accuse(G) {
  const W = G.window; G.window = null;
  if (!W) return { caught: false, none: true };
  if (W.cheat && !W.cheat.caught) {
    const r = rng(G), B = W.cheat.before; W.cheat.caught = true;
    if (G.over && G.winner === 'them') { G.over = false; G.winner = null; G.next = 'you'; G.lost = null; }
    if (B) { G.pos.you = B.pos.you; G.miss = B.miss; G.manners = B.manners; G.owed = B.owed; G.decks = B.decks; G.forfeits.length = B.forfeits; }
    const L = land(G, 'them', W.cheat.real, r, W.roll); keep(G, r);
    const p = G.rules === 'house' ? pay(G, 'them', MISCOUNT) : null;
    if (p) p.text = `Miscounted, and caught: ${paid(p)} more${offSaid(p.off)}.`;
    return { caught: true, from: W.from, to: L.to, jump: L.jump, forfeit: L.forfeit, home: L.home, pays: p };
  }
  G.wrong++;
  return { caught: false };
}
function done(G) { return G.over; }
function result(G) {
  return { finished: G.over, winner: G.winner, you: G.pos.you, them: G.pos.them, mode: G.mode, rules: G.rules, stake: G.stake,
    cheats: G.cheats.map(c => ({ delta: c.delta, how: c.how, caught: c.caught })), wrong: G.wrong, turns: G.turns,
    owed: Object.assign({}, G.owed), forfeits: G.forfeits.length, manners: G.manners, asks: Object.assign({}, G.asks), lost: G.lost ? Object.assign({}, G.lost) : null };
}

const api = { N, ROW, JUMPS, FORFEIT_AT, FORFEITS, IMPL, CORNER_MINS, CORNER_MAX, CUDDLE_MINS, STAKES, SLIDE, MISCOUNT, UNASKED, num, create, roll, ask, callAsk, accuse, done, result, owedFrom };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Race = api;
})(typeof window !== 'undefined' ? window : globalThis);
