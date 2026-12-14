// Subbi: the jigsaw, with you, the game itself (the same for the same seed). Sixteen pieces, four by four, one already in; the rest in a
// pile between you. You take turns to put a piece in. Yours: you pick a piece, then where it goes, and it only goes in where it belongs.
// Theirs: they pick one and put it in, sometimes trying it in the wrong place first (the more slapdash, the more often); careful, they
// do the edges first. When the pile's gone, it's done.
//
// Hiding a piece, once, on their turn (js/ui/puzzle.js shows it): brazen (one taken from the pile in plain view, and off the table) or
// subtle (the pile's two down on a turn they put one in). Hands!, before you've put your next piece in: caught, and it's back on the pile.
// Called on a turn when they didn't: you were wrong. Not caught, the picture's finished with a gap; what's said about it is js/world.js's.
//
//   Puzzle.create({ seed, mode: 'fair' | 'playful' | 'malicious', hide: 'brazen' | 'subtle', care (0–1: how careful they are) }) → game
//   Puzzle.place(G, piece, slot) → { ok, wrong } (yours) · Puzzle.theirs(G) → { piece, tries: [wrong slots first], hid: null | { piece, how } }
//   Puzzle.accuse(G) → { caught, how, piece } · Puzzle.done(G)
//   Puzzle.result(G) → { finished, placed, you, them, mode, hidden: null | { piece, how, caught }, gap (the slot left empty), wrong, turns }
//   Puzzle.COLS · Puzzle.ROWS · Puzzle.N · Puzzle.edge(i) · Puzzle.tabs(seed) → { h: [[±1]], v: [[±1]] } (which way each join's knob goes)
(function (root) {
'use strict';
const Rng = root.Rng || (typeof require !== 'undefined' ? require('./rng.js') : null);
const COLS = 4, ROWS = 4, N = COLS * ROWS;
const edge = i => { const r = Math.floor(i / COLS), c = i % COLS; return (r === 0 || r === ROWS - 1 ? 1 : 0) + (c === 0 || c === COLS - 1 ? 1 : 0); };

function create(o) {
  o = o || {};
  const r = Rng.create(o.seed || 1), all = [];
  for (let i = 0; i < N; i++) all.push(i);
  const pile = r.shuffle(all), start = pile.pop(), at = new Array(N).fill(null); at[start] = 'start';
  const mode = o.mode || 'fair', G = {
    at, pile, start, next: 'you', turns: 0, theirTurns: 0, mode, care: o.care == null ? 0.5 : o.care,
    how: mode === 'fair' ? null : o.hide || (mode === 'playful' ? 'brazen' : 'subtle'), plan: -1, hidden: null, window: null, wrong: 0, tries: 0, over: false, rs: 0,
  };
  // (once, on a turn of theirs past the first, while there's still a good pile)
  if (mode !== 'fair') G.plan = r.int(1, 4);
  G.rs = r.state;
  return G;
}
const rng = G => { const r = Rng.create(1); r.state = G.rs; return r; };
const keep = (G, r) => { G.rs = r.state; };
const take = (G, p) => { const k = G.pile.indexOf(p); if (k >= 0) G.pile.splice(k, 1); };

// (yours: the piece, and where you'd put it. It goes in where it belongs; anywhere else, it doesn't, and you try again)
function place(G, piece, slot) {
  if (G.over || G.next !== 'you' || !G.pile.includes(piece)) return null;
  if (slot !== piece) { G.tries++; return { ok: false, wrong: true }; }
  take(G, piece); G.at[piece] = 'you'; G.turns++; G.window = null;
  G.next = 'them'; done(G);
  return { ok: true, piece };
}
// (theirs: careful, an edge or a corner first if there's one; slapdash, whatever's nearest, and tried in the wrong place first, now and then)
function theirs(G) {
  if (G.over || G.next !== 'them' || !G.pile.length) return null;
  const r = rng(G), careful = r.chance(G.care);
  const edges = G.pile.filter(p => edge(p) > 0);
  const piece = careful && edges.length ? r.pick(edges) : r.pick(G.pile);
  const tries = [], empty = () => G.at.map((x, i) => (x == null && i !== piece && !tries.includes(i) ? i : -1)).filter(i => i >= 0);
  if (r.chance(0.55 * (1 - G.care))) { const e = empty(); if (e.length) { tries.push(r.pick(e)); if (G.care < 0.3 && r.chance(0.3)) { const e2 = empty(); if (e2.length) tries.push(r.pick(e2)); } } }
  take(G, piece); G.at[piece] = 'them';
  let hid = null;
  if (G.how && !G.hidden && G.theirTurns >= G.plan && G.pile.length >= 2) { const h = r.pick(G.pile); take(G, h); G.hidden = { piece: h, how: G.how, turn: G.turns, caught: false }; hid = { piece: h, how: G.how }; }
  G.window = { hid: !!hid };
  G.theirTurns++; G.turns++; G.next = 'you';
  keep(G, r); done(G);
  return { piece, tries, hid };
}
// (Hands!: on the turn they've just had, till you put your next piece in. Caught, and the piece is back on the pile.)
function accuse(G) {
  const W = G.window; G.window = null;
  if (!W) return { caught: false, none: true };
  if (W.hid && G.hidden && !G.hidden.caught) { G.hidden.caught = true; G.pile.push(G.hidden.piece); G.over = false; if (G.next !== 'you' && G.next !== 'them') G.next = 'you'; return { caught: true, how: G.hidden.how, piece: G.hidden.piece }; }
  G.wrong++;
  return { caught: false };
}
// (done: the pile's gone. Whose turn it'd be, with nothing left, is nobody's.)
function done(G) { if (!G.pile.length) { G.over = true; G.next = null; } return G.over; }
function result(G) {
  const n = who => G.at.filter(x => x === who).length, H = G.hidden;
  const gap = G.over && H && !H.caught ? H.piece : null;
  return { finished: G.over, placed: G.at.filter(x => x != null).length, you: n('you'), them: n('them'), mode: G.mode,
    hidden: H ? { piece: H.piece, how: H.how, caught: H.caught } : null, gap, wrong: G.wrong, turns: G.turns, total: N };
}
// (the knobs: for each join, which piece's knob goes into which: +1, the left or upper one's; -1, the other's)
function tabs(seed) {
  const r = Rng.create((seed || 1) ^ 0x5bd1e995), h = [], v = [];
  for (let y = 0; y < ROWS; y++) { h.push([]); for (let x = 0; x < COLS - 1; x++) h[y].push(r.chance(0.5) ? 1 : -1); }
  for (let y = 0; y < ROWS - 1; y++) { v.push([]); for (let x = 0; x < COLS; x++) v[y].push(r.chance(0.5) ? 1 : -1); }
  return { h, v };
}

const api = { COLS, ROWS, N, edge, create, place, theirs, accuse, done, result, tabs };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Puzzle = api;
})(typeof window !== 'undefined' ? window : globalThis);
