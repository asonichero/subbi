// Subbi: the room, drawn. A studio flat in a 3/4 top-down view, 192×208: the bed, the kitchen, a table, the sofa, a window that shows the
// sky as the day goes, a clock with the time on it. The room shows what's going on: the mess, the dishes, what's been moved, what's been left
// behind (the evidence, which you can tap), and the sub, going about their day as the world has it (js/world.js): asleep, up late on their
// phone, in the corner, writing lines, sulking, or pottering about. The care you give plays out here too (eating, a bath, playing on the rug).
//
//   const R = RoomView.create(canvas) · R.set({ look, body }) · R.update(dt, view) · R.draw() · R.hit(x, y) → { kind, id } | null
//   · R.act(kind, secs) (a bit of care, played) · R.emote(name, secs) · R.SPOTS
//   view: { activity, sulking, marks, mess, dishes, moved, evidence: [{ id, kind, found }], localMin, gone, scene }
(function (root) {
'use strict';
const Pix = root.Pix, Avatar = root.Avatar, Icons = root.Icons;
const W = 192, H = 208;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ── The furniture's materials ──
const M = {}, mats = [];
let n = 0;
function def(name, base, o) { M[name] = ++n; mats[n] = Pix.mat(base, o); }
def('floor', '#b8845a', { z: 1, outline: false, shade: 0 }); def('plank', '#9c6c48', { z: 1, flat: true, tone: 'b' }); def('floorShade', '#8a5e40', { flat: true });
def('wall', '#e0c4ae', { z: 1, outline: false, shade: 0 }); def('stripe', '#d4b49e', { flat: true }); def('skirting', '#f2e6d4', { z: 2, shade: 1 });
def('trim', '#7a4e42', { z: 2, outline: false, shade: 0 });
def('rug', '#8e4e62', { z: 2, shade: 0 }); def('rugBorder', '#d8a070', { z: 3, shade: 0, outline: false }); def('rugDot', '#e8c08a', { flat: true });
def('bedFrame', '#8a5a3a', { z: 5 }); def('sheet', '#efe8de', { z: 6 }); def('blanket', '#5a7ab0', { z: 7, light: true }); def('blanketFold', '#7a9ad0', { z: 8 });
def('pillow', '#fbf8f2', { z: 8, light: true }); def('wood', '#9a6a44', { z: 5 }); def('woodTop', '#9a6a44', { z: 6, tone: 'l' });
def('lampBase', '#d8b060', { z: 7 }); def('lampShade', '#f2dca8', { z: 8, light: true });
def('frame', '#f2ead8', { z: 4 }); def('glass', '#9ad0f0', { flat: true }); def('curtain', '#c8706a', { z: 6, light: true }); def('rod', '#5a3a2a', { flat: true });
def('door', '#b07c56', { z: 4 }); def('doorFrame', '#7a4e36', { z: 3 }); def('metal', '#e0c060', { flat: true });
def('counterTop', '#d8d0c4', { z: 6, tone: 'l' }); def('cabinet', '#7a9a8a', { z: 5 }); def('tile', '#eae6dc', { z: 2, shade: 0, outline: false }); def('tileLine', '#cfc8bc', { flat: true });
def('sink', '#9aa4ae', { z: 7, shade: 0 }); def('stove', '#3a3a42', { z: 7, shade: 0 }); def('ring', '#6a6a72', { flat: true }); def('fridge', '#e4ecee', { z: 5, light: true }); def('fridgeTop', '#e4ecee', { z: 6, tone: 'l' });
def('table', '#a8784e', { z: 5 }); def('tableTop', '#a8784e', { z: 6, tone: 'l' }); def('chair', '#8a5a3a', { z: 7 });
def('sofa', '#6a8a5a', { z: 5 }); def('sofaTop', '#6a8a5a', { z: 6, tone: 'l' }); def('cushion', '#86a874', { z: 7, light: true });
def('pot', '#b06a4a', { z: 5 }); def('leaves', '#5a9a5a', { z: 6, light: true }); def('leaves2', '#4a8250', { z: 7 });
def('clockRim', '#5a3a2a', { z: 4 }); def('clockFace', '#fbf4e4', { z: 5, shade: 0 });
def('shelf', '#8a5a3a', { z: 4 }); def('book1', '#c85a5a', { z: 5, shade: 0 }); def('book2', '#5a8ac8', { z: 5, shade: 0 }); def('book3', '#e8c85a', { z: 5, shade: 0 });

// Where things are, and where the sub goes: feet at x, y; facing; pose.
const SPOTS = {
  bedSit: { x: 25, y: 112, view: 'down', pose: 'sit', node: 'bed' }, window: { x: 74, y: 80, view: 'up', pose: 'stand', node: 'back' },
  corner: { x: 102, y: 69, view: 'up', pose: 'stand', node: 'back' }, door: { x: 120, y: 72, view: 'up', pose: 'stand', node: 'back' },
  kitchen: { x: 148, y: 90, view: 'up', pose: 'stand', node: 'kitchen' }, fridge: { x: 178, y: 92, view: 'up', pose: 'stand', node: 'kitchen' },
  table: { x: 119, y: 154, view: 'right', pose: 'sit', node: 'rug', via: [104, 152] }, sofa: { x: 22, y: 172, view: 'right', pose: 'sit', node: 'sofa', via: [40, 176] },
  rug: { x: 98, y: 140, view: 'down', pose: 'stand', node: 'rug' }, rugSit: { x: 98, y: 146, view: 'down', pose: 'floor', node: 'rug' },
  front: { x: 96, y: 182, view: 'down', pose: 'stand', node: 'low' }, plant: { x: 164, y: 190, view: 'right', pose: 'stand', node: 'low' },
};
const NODES = { bed: [32, 124], rug: [98, 128], back: [98, 84], kitchen: [148, 100], sofa: [42, 168], low: [110, 184], mid: [124, 106] };
const EDGES = [['bed', 'rug'], ['bed', 'sofa'], ['rug', 'back'], ['rug', 'low'], ['rug', 'mid'], ['back', 'mid'], ['mid', 'kitchen'], ['back', 'kitchen'], ['sofa', 'low'], ['sofa', 'rug']];
function route(from, to) {
  if (from === to) return [from];
  const prev = { [from]: null }, q = [from];
  while (q.length) { const a = q.shift(); for (const [x, y] of EDGES) for (const [p, r] of [[x, y], [y, x]]) if (p === a && !(r in prev)) { prev[r] = a; q.push(r); } }
  const path = []; for (let c = to; c != null; c = prev[c]) path.unshift(c); return path;
}
const nearestNode = (x, y) => Object.keys(NODES).reduce((a, k) => (Math.hypot(NODES[k][0] - x, NODES[k][1] - y) < Math.hypot(NODES[a][0] - x, NODES[a][1] - y) ? k : a), 'rug');

// ── The room itself, drawn once (and again when the furniture's been moved) ──
function build(moved) {
  const P = Pix.buffer(W, H);
  // wall: stripes, the crown, the skirting
  P.rect(0, 0, W, 64, M.wall); for (let x = 6; x < W; x += 8) P.rect(x, 3, 1, 55, M.stripe);
  P.rect(0, 0, W, 3, M.trim); P.rect(0, 58, W, 6, M.skirting);
  // floor: planks, staggered
  P.rect(0, 64, W, H - 64, M.floor);
  for (let r = 0, y = 64; y < H; r++, y += 8) { P.rect(0, y, W, 1, M.plank); for (let x = (r * 29) % 52; x < W; x += 52) P.rect(x, y, 1, 8, M.plank); }
  // the rug
  const rx = moved ? 54 : 64, ry = moved ? 120 : 112;
  P.rect(rx, ry, 70, 44, M.rug); P.rect(rx + 3, ry + 3, 64, 2, M.rugBorder); P.rect(rx + 3, ry + 39, 64, 2, M.rugBorder); P.rect(rx + 3, ry + 3, 2, 38, M.rugBorder); P.rect(rx + 65, ry + 3, 2, 38, M.rugBorder);
  for (let x = rx + 10; x < rx + 62; x += 8) for (let y = ry + 10; y < ry + 36; y += 8) P.px(x + ((y / 8) % 2) * 4, y, M.rugDot);
  // the clock
  P.ellipse(30, 19, 7, 7, M.clockRim); P.ellipse(30, 19, 5.4, 5.4, M.clockFace);
  // bed, against the wall: headboard, mattress, pillow, blanket
  P.rect(8, 104, 34, 3, M.floorShade);
  P.rect(8, 32, 34, 22, M.bedFrame); P.rect(10, 35, 30, 2, M.wood);
  P.rect(8, 51, 34, 40, M.sheet); P.rect(8, 91, 34, 13, M.bedFrame);
  P.rect(12, 52, 26, 9, M.pillow);
  P.rect(8, 61, 34, 30, M.blanket); P.rect(8, 61, 34, 4, M.blanketFold); P.rect(8, 91, 34, 6, M.blanket);
  // the bedside table and its lamp
  P.rect(44, 72, 14, 2, M.floorShade);
  P.rect(44, 51, 14, 8, M.woodTop); P.rect(44, 59, 14, 13, M.wood); P.rect(46, 64, 10, 1, M.trim); P.px(51, 62, M.metal);
  P.rect(48, 45, 5, 6, M.lampBase); P.poly([[45, 46], [56, 46], [54, 37], [47, 37]], M.lampShade);
  // the window, its curtains
  P.rect(58, 12, 34, 34, M.frame); P.rect(61, 15, 28, 28, M.glass); P.rect(74, 15, 2, 28, M.frame); P.rect(61, 28, 28, 2, M.frame);
  P.rect(56, 45, 38, 3, M.frame);
  P.line(50, 9, 100, 9, M.rod);
  P.poly([[51, 10], [60, 10], [58, 30], [60, 50], [50, 50]], M.curtain); P.poly([[90, 10], [99, 10], [100, 50], [90, 50], [92, 30]], M.curtain);
  // the bathroom door
  P.rect(108, 16, 24, 48, M.doorFrame); P.rect(110, 18, 20, 46, M.door); P.rect(113, 22, 14, 16, M.wood); P.rect(113, 42, 14, 18, M.wood); P.px(127, 42, M.metal); P.px(115, 28, M.metal);
  // the kitchen: wall cupboards, tiles, the counter with its sink and hob, the fridge
  P.rect(134, 28, 38, 14, M.tile); for (let x = 134; x < 172; x += 6) P.rect(x, 28, 1, 14, M.tileLine); P.rect(134, 35, 38, 1, M.tileLine);
  P.rect(134, 8, 38, 20, M.cabinet); P.rect(152, 8, 1, 20, M.trim); P.px(149, 22, M.metal); P.px(155, 22, M.metal);
  P.rect(132, 76, 40, 2, M.floorShade);
  P.rect(132, 42, 40, 10, M.counterTop); P.rect(132, 52, 40, 24, M.cabinet); P.rect(145, 54, 1, 20, M.trim); P.rect(158, 54, 1, 20, M.trim);
  P.px(142, 60, M.metal); P.px(148, 60, M.metal); P.px(161, 60, M.metal);
  P.rect(136, 44, 13, 6, M.sink); P.line(142, 38, 142, 44, M.rod);
  P.rect(154, 44, 14, 7, M.stove); P.px(157, 46, M.ring); P.px(164, 46, M.ring); P.px(157, 49, M.ring); P.px(164, 49, M.ring);
  P.rect(172, 76, 16, 2, M.floorShade);
  P.rect(172, 16, 16, 12, M.fridgeTop); P.rect(172, 28, 16, 48, M.fridge); P.rect(172, 44, 16, 1, M.sink); P.rect(174, 32, 1, 8, M.sink); P.rect(174, 48, 1, 12, M.sink);
  // a shelf of books over the bed's foot of the wall
  P.rect(96, 24, 10, 2, M.shelf); P.rect(97, 17, 2, 7, M.book1); P.rect(99, 18, 2, 6, M.book2); P.rect(101, 16, 2, 8, M.book3); P.rect(103, 19, 2, 5, M.book1);
  // the sofa, against the left wall, facing into the room
  const sx = moved ? 10 : 4, sy = moved ? 136 : 140;
  P.rect(sx, sy + 52, 28, 3, M.floorShade);
  P.rect(sx, sy - 12, 10, 60, M.sofa); P.rect(sx, sy - 14, 28, 9, M.sofaTop); P.rect(sx + 10, sy - 5, 18, 44, M.cushion);
  P.rect(sx + 10, sy + 17, 18, 1, M.sofa); P.rect(sx, sy + 36, 28, 6, M.sofaTop); P.rect(sx, sy + 42, 28, 10, M.sofa);
  // the table's near chair, behind whoever sits in it
  P.rect(114, 122, 4, 34, M.chair); P.rect(114, 138, 13, 4, M.chair); P.rect(124, 142, 2, 14, M.chair);
  // the plant
  P.rect(170, 196, 16, 2, M.floorShade); P.rect(171, 184, 14, 12, M.pot); P.rect(170, 184, 16, 3, M.pot);
  P.ellipse(178, 174, 8, 9, M.leaves); P.ellipse(173, 178, 5, 6, M.leaves2); P.ellipse(183, 171, 5, 6, M.leaves2);
  // the room's edges
  P.rect(0, 0, 3, H, M.trim); P.rect(W - 3, 0, 3, H, M.trim); P.rect(0, H - 3, W, 3, M.trim);
  return Pix.render(P, mats);
}
// (the table and its chairs: drawn apart, so the sub can be at the table, or behind it)
function buildTable() {
  const P = Pix.buffer(W, H);
  P.rect(128, 156, 44, 2, M.floorShade);
  P.rect(130, 136, 3, 20, M.table); P.rect(167, 136, 3, 20, M.table);
  P.rect(128, 120, 44, 16, M.tableTop); P.rect(128, 136, 44, 4, M.table);
  P.rect(174, 138, 13, 4, M.chair); P.rect(183, 122, 4, 34, M.chair); P.rect(174, 142, 2, 14, M.chair);
  return Pix.render(P, mats);
}
// (the blanket over someone in bed)
function buildCovers(sitting) {
  const P = Pix.buffer(W, H);
  if (sitting) { P.rect(8, 72, 34, 19, M.blanket); P.ellipse(25, 76, 15, 6, M.blanket); P.rect(8, 91, 34, 6, M.blanket); }
  else { P.ellipse(25, 76, 14, 11, M.blanket); P.rect(8, 65, 34, 26, M.blanket); P.rect(10, 63, 30, 4, M.blanketFold); P.rect(8, 91, 34, 6, M.blanket); }
  return Pix.render(P, mats);
}

// ── Little things on the floor: the mess, a sweet wrapper, a towel, dishes, a phone, paper for lines, a plate, cards ──
const T = { k: '#3a2228', w: '#fbf6ec', W: '#e0d8cc', r: '#c85a5a', R: '#8a3a3a', b: '#5a8ac8', B: '#3a5a90', y: '#f0c850', Y: '#c8902a', g: '#7ab05a', n: '#a8744a', N: '#6a4a30', s: '#c8c4c0', S: '#8a8488', p: '#e88aa0', c: '#9ad0f0', o: '#e8904a', l: '#5a5a62', L: '#2a2a30' };
const BITS = {
  shirt: ['.kk.kk.', 'kbbkbbk', 'kbbbbbk', '.kbbbk.', '.kBBBk.', '..kkk..'], sock: ['.kk...', '.kwk..', '.kwk..', '.kwwkk', '.kwwwk', '..kkk.'],
  book: ['kkkkkk', 'krrrrk', 'kRRRRk', 'kkkkkk'], mug: ['.kkk..', 'kwwwkk', 'kwwwk.k', 'kwwwkk', '.kkk..'], paper: ['.kkk.', 'kwWwk', 'kWwWk', '.kkk.'],
  crisps: ['.kkkk.', 'kyyyyk', 'kyrryk', 'kyyyyk', '.kkkk.'],
  wrapper: ['k.kkk.k', 'kkpppkk', 'k.kkk.k'], towel: ['kkkkk', 'kpppk', 'kpwpk', 'kpppk', 'kpwpk', 'kpppk', 'kkkkk'], towelDamp: ['kkkkk', 'kRRRk', 'kRrRk', 'kRRRk', 'kRrRk', 'kRRRk', 'kkkkk'],
  dishes: ['.kkkkk.', 'kwwwwwk', 'kWkkkWk', '.kwwwk.'], plate: ['.kkkkk.', 'kwooowk', '.kkkkk.'], phone: ['kkkk', 'kcck', 'kcck', 'kkkk'], phoneDark: ['kkkk', 'kLLk', 'kLLk', 'kkkk'],
  lines: ['kkkkkkk', 'kwWwWwk', 'kWwWwWk', 'kwWwWwk', 'kkkkkkk'], cards: ['kkk.kkk', 'kwk.krk', 'krk.kwk', 'kkk.kkk'], keys: ['.kk..', 'kyyk.', '.kkkk', '...kY'],
};
const bit = {};
const bitCanvas = name => bit[name] || (bit[name] = Pix.toCanvas(Pix.art(BITS[name], T).data, Pix.art(BITS[name], T).w, Pix.art(BITS[name], T).h));
const MESS = [['shirt', 60, 128], ['book', 144, 172], ['mug', 88, 192], ['sock', 44, 132], ['paper', 160, 106], ['crisps', 110, 98], ['shirt', 70, 182], ['paper', 128, 190]];
// (where evidence is found, and what you tap)
const EVIDENCE_AT = { wrapper: [34, 198], dryTowel: [114, 26], phoneLog: [52, 50], chore: [136, 42], mess: [60, 126], noCheckin: null };

function create(cv) {
  const g = cv.getContext('2d'); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  const bgCanvas = Pix.canvas(W, H), tableCanvas = Pix.toCanvas(buildTable(), W, H), coversLie = Pix.toCanvas(buildCovers(false), W, H), coversSit = Pix.toCanvas(buildCovers(true), W, H);
  let builtMoved = null;
  const figs = new Map();
  const st = { look: null, body: 'f', x: 98, y: 140, dir: 'down', hx: 1, pose: 'stand', path: [], spot: 'rug', t: 0, walkT: 0, wait: 2, act: null, emote: null, blink: 0, sparkle: 0, view: {} };
  // (their figure, Habbo's way: three-quarters on, facing you or away, and to the right or (mirrored) the left)
  function fig(facing, flip, pose, frame, eyes, blush) {
    const key = [facing, flip ? 1 : 0, pose, frame, eyes, blush ? 1 : 0].join();
    let c = figs.get(key);
    if (!c) { const F = Avatar.draw(st.look, { body: st.body, facing, flip, pose, frame, eyes, blush }); c = Pix.toCanvas(F.data, F.w, F.h); figs.set(key, c); }
    return c;
  }
  function set(o) { if (o.look) st.look = o.look; if (o.body) st.body = o.body; figs.clear(); }

  // ── What they're doing: where to be, by the world's state ──
  function goTo(name) {
    const S = SPOTS[name]; if (!S || st.spot === name) return;
    const nodes = route(nearestNode(st.x, st.y), S.node).map(k => NODES[k]);
    st.path = nodes.concat(S.via ? [S.via] : [], [[S.x, S.y]]); st.spot = name; st.pose = 'stand';
  }
  function placed(name) { const S = SPOTS[name]; return st.spot === name && !st.path.length && Math.hypot(st.x - S.x, st.y - S.y) < 1; }
  const IDLE = ['window', 'kitchen', 'sofa', 'table', 'rug', 'bedSit', 'fridge', 'plant', 'front'];
  function behave(dt) {
    const V = st.view, A = st.act;
    st.wait -= dt;
    if (V.gone || V.scene) return;
    if (V.activity === 'asleep' || V.activity === 'upLate') { st.spot = 'bed'; st.path = []; st.x = 30; st.y = 118; return; }
    if (V.activity === 'corner') return goTo('corner');
    if (V.activity === 'lines') return goTo('table');
    if (A) {
      A.t -= dt; if (A.t <= 0) { st.act = null; st.wait = 3; return; }
      return goTo(A.spot);
    }
    if (V.sulking) return goTo('bedSit');
    if (st.wait <= 0 && !st.path.length) {
      // (marked: they'd rather stand)
      const pool = V.marks ? ['window', 'kitchen', 'fridge', 'rug', 'plant', 'front'] : IDLE;
      let next = pool[Math.floor(Math.random() * pool.length)]; if (next === st.spot) next = pool[(pool.indexOf(next) + 1) % pool.length];
      goTo(next); st.wait = 8 + Math.random() * 14;
    }
  }
  function move(dt) {
    if (!st.path.length) { const S = SPOTS[st.spot]; if (S) { st.dir = S.view; st.pose = S.pose; if (S.view === 'left') st.hx = -1; if (S.view === 'right') st.hx = 1; } return; }
    const [tx, ty] = st.path[0], dx = tx - st.x, dy = ty - st.y, d = Math.hypot(dx, dy), sp = 32 * dt;
    if (d <= sp) { st.x = tx; st.y = ty; st.path.shift(); } else { st.x += dx / d * sp; st.y += dy / d * sp; }
    st.pose = 'walk'; st.walkT += dt;
    st.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (Math.abs(dx) > 0.2) st.hx = dx > 0 ? 1 : -1;
  }
  function update(dt, view) {
    st.view = view || {}; st.t += dt; st.sparkle += dt;
    behave(dt); move(dt);
    st.blink -= dt; if (st.blink < -4 - Math.random() * 3) st.blink = 0.14;
    if (st.emote) { st.emote.t -= dt; if (st.emote.t <= 0) st.emote = null; }
    // (now and then, how they feel shows)
    if (!st.emote && !st.path.length && Math.random() < dt / 9) {
      const V = st.view;
      if (V.sulking) emote('e_cloud', 2.2); else if (V.marks && st.pose === 'sit') emote('e_ouch', 1.2);
      else if (V.activity === 'corner' || V.activity === 'lines') emote(Math.random() < 0.5 ? 'e_dots' : 'e_sweat', 1.8);
      else if (V.mood != null && V.mood < 0.25) emote(Math.random() < 0.5 ? 'e_dots' : 'e_cloud', 1.8);
      else if (V.fond && Math.random() < 0.3) emote('e_heart', 1.6);
    }
  }
  function emote(name, secs) { st.emote = { name, t: secs || 1.6, max: secs || 1.6 }; }
  // (a bit of care, played out: where it happens and for how long)
  const ACTS = { meal: ['table', 24, 'e_munch'], snack: ['front', 6, 'e_munch'], treat: ['front', 6, 'e_heart'], bath: ['door', 22, 'e_note'], talk: ['front', 8, 'e_dots'],
    praise: ['front', 5, 'e_sparkle'], cuddle: ['front', 7, 'e_heart'], play: ['rugSit', 22, 'e_note'], tidy: ['rug', 12, 'e_sweat'] };
  function act(kind, secs) {
    const a = ACTS[kind]; if (!a) return; st.act = { kind, spot: a[0], t: secs || a[1] };
    if (st.spot === a[0] && !st.path.length) emote(a[2], 2); else st.pendingEmote = a[2];
  }

  // ── Drawing ──
  function sky(m) {
    const h = m / 60;
    if (h < 5 || h >= 21.5) return ['#1a2448', '#2a3a6a'];
    if (h < 7) return ['#e8a070', '#6a7ab8'];
    if (h < 18) return ['#9ad0f0', '#c8e8f8'];
    if (h < 20) return ['#f0a080', '#a07ab8'];
    return ['#4a3a7a', '#2a3a6a'];
  }
  function draw() {
    const V = st.view;
    if (builtMoved !== !!V.moved) { builtMoved = !!V.moved; Pix.toCanvas(build(builtMoved), W, H, bgCanvas); }
    g.clearRect(0, 0, W, H); g.drawImage(bgCanvas, 0, 0);
    // the sky in the window
    const m = V.localMin || 720, [s1, s2] = sky(m);
    g.fillStyle = s2; g.fillRect(61, 15, 13, 13); g.fillRect(76, 15, 13, 13); g.fillStyle = s1; g.fillRect(61, 30, 13, 13); g.fillRect(76, 30, 13, 13);
    if (m < 300 || m >= 1290) { g.fillStyle = '#f8f0c8'; g.fillRect(82, 18, 3, 3); g.fillRect(65, 20, 1, 1); g.fillRect(70, 33, 1, 1); g.fillRect(86, 36, 1, 1); }
    // the clock's hands
    const hr = (m / 60) % 12, a1 = hr / 12 * Math.PI * 2 - Math.PI / 2, a2 = (m % 60) / 60 * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = '#3a2228'; for (let r = 0; r <= 3; r += 0.5) g.fillRect(Math.round(30 + Math.cos(a1) * r - 0.5), Math.round(19 + Math.sin(a1) * r - 0.5), 1, 1);
    for (let r = 0; r <= 4.5; r += 0.5) g.fillRect(Math.round(30 + Math.cos(a2) * r - 0.5), Math.round(19 + Math.sin(a2) * r - 0.5), 1, 1);
    // what's lying about
    const mess = Math.round(clamp(V.mess || 0, 0, 1) * MESS.length * 1.1 - 1.2);
    for (let i = 0; i < Math.min(MESS.length, mess); i++) { const [k, x, y] = MESS[i]; g.drawImage(bitCanvas(k), x, y); }
    const ev = (V.evidence || []).filter(e => !e.found);
    const has = k => ev.some(e => e.kind === k);
    if (V.dishes || has('chore')) g.drawImage(bitCanvas('dishes'), 137, 43);
    g.drawImage(bitCanvas(has('dryTowel') ? 'towel' : 'towelDamp'), 113, 25);
    g.drawImage(bitCanvas(V.activity === 'upLate' || has('phoneLog') ? 'phone' : 'phoneDark'), 52, 49);
    if (has('wrapper')) g.drawImage(bitCanvas('wrapper'), 32, 197);
    // the sub, and the table, in depth order
    const subY = st.y;
    const drawSub = () => sub();
    if (subY < 156 || st.spot === 'table') { drawSub(); g.drawImage(tableCanvas, 0, 0); } else { g.drawImage(tableCanvas, 0, 0); drawSub(); }
    if (V.activity === 'lines') g.drawImage(bitCanvas('lines'), 130, 124);
    if (st.act && st.act.kind === 'meal' && placed('table')) g.drawImage(bitCanvas('plate'), 130, 126);
    if (st.act && st.act.kind === 'play' && placed('rugSit')) g.drawImage(bitCanvas('cards'), 94, 148);
    // light
    light(m);
    // a glint on what's been left behind, now and then, so it can be found
    const phase = st.sparkle % 3.2;
    if (phase < 0.5) for (const e of ev) { const at = EVIDENCE_AT[e.kind]; if (!at) continue; const I = Icons.canvas('e_sparkle'); g.globalAlpha = phase < 0.25 ? 1 : 0.5; g.drawImage(I, at[0] - 2, at[1] - 5); g.globalAlpha = 1; }
    // the emote over their head
    if (st.emote && !V.gone && !V.scene && st.spot !== 'bed') {
      const I = Icons.canvas(st.emote.name); if (I) { const bob = Math.round(Math.sin(st.t * 6) * 0.6), x = Math.round(st.x - 5), y = Math.round(st.y - (st.pose === 'sit' ? 58 : st.pose === 'floor' ? 48 : 66) + bob);
        g.fillStyle = '#fbf6ec'; g.fillRect(x - 1, y - 1, I.width + 4, I.height + 2); g.fillRect(x, y - 2, I.width + 2, I.height + 4); g.fillStyle = '#3a2228';
        g.fillRect(x - 1, y - 2, 1, 1); g.drawImage(I, x + 1, y); }
    }
  }
  function sub() {
    const V = st.view; if (V.gone || V.scene || !st.look) return;
    const eyes = st.blink > 0 ? 'closed' : 'open';
    if (V.activity === 'asleep' || V.activity === 'upLate') {
      const up = V.activity === 'upLate';
      if (up) { g.drawImage(fig('front', false, 'sit', 0, 'open', false), 0, 8, Avatar.W, 30, 11, 33, Avatar.W, 30); g.drawImage(coversSit, 0, 0); }
      else { const c = fig('front', false, 'stand', 0, 'closed', false); g.drawImage(c, Avatar.HEAD.x - 1, Avatar.HEAD.y, 20, 16, 15, 40, 20, 16); g.drawImage(coversLie, 0, 0); }
      if (up) { g.globalAlpha = 0.3 + 0.1 * Math.sin(st.t * 3); g.fillStyle = '#9ad0f0'; g.fillRect(20, 46, 10, 8); g.globalAlpha = 1; g.fillStyle = '#2a2a30'; g.fillRect(23, 58, 3, 4); g.fillStyle = '#9ad0f0'; g.fillRect(24, 59, 1, 2); }
      else if (Math.floor(st.t * 1.2) % 3 !== 0) { const z = Icons.canvas('e_zzz'); g.drawImage(z, 36, 40 - Math.round((st.t * 3) % 6)); }
      return;
    }
    const frame = st.pose === 'walk' ? Math.floor(st.walkT * 7) % 4 : 0, facing = st.dir === 'up' ? 'back' : 'front', flip = st.hx < 0;
    const c = fig(facing, flip, st.pose, frame, eyes, V.blush);
    const x = Math.round(st.x - Avatar.AX), y = Math.round(st.y - Avatar.AY);
    // (a shadow at their feet)
    g.fillStyle = 'rgba(60,30,20,0.25)'; g.fillRect(Math.round(st.x) - 7, Math.round(st.y) - 1, 14, 2); g.fillRect(Math.round(st.x) - 5, Math.round(st.y) + 1, 10, 1);
    // (in the bath: behind the door)
    if (st.act && st.act.kind === 'bath' && placed('door') && st.act.t > 3) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(118 + Math.round(Math.sin(st.t * 2) * 2), 12, 3, 3); return; }
    g.drawImage(c, x, y);
    if (st.pendingEmote && !st.path.length) { emote(st.pendingEmote, 2); st.pendingEmote = null; }
  }
  // (the light in the room, by the time of day, and whether the lamp's on)
  function light(m) {
    const V = st.view, h = m / 60, night = h < 6 || h >= 22.5, evening = h >= 18 && !night, asleep = V.activity === 'asleep';
    if (!night && !evening) {
      g.globalAlpha = 0.12; g.fillStyle = '#fff6d8';
      g.beginPath(); g.moveTo(61, 64); g.lineTo(89, 64); g.lineTo(104, 112); g.lineTo(70, 112); g.closePath(); g.fill(); g.globalAlpha = 1; return;
    }
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = night && asleep ? 'rgba(52,60,120,0.62)' : night ? 'rgba(80,80,140,0.42)' : 'rgba(150,130,170,0.25)';
    g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    if (!(night && asleep)) {
      g.globalCompositeOperation = 'lighter';
      for (let r = 46; r > 0; r -= 6) { g.fillStyle = `rgba(90,60,20,${0.05})`; g.beginPath(); g.arc(51, 44, r, 0, Math.PI * 2); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    }
  }
  // (what's under a tap: the evidence, or the sub)
  function hit(px, py) {
    for (const e of (st.view.evidence || []).filter(x => !x.found)) {
      const at = EVIDENCE_AT[e.kind]; if (!at) continue;
      const r = e.kind === 'mess' ? 999 : 10;
      if (e.kind === 'mess') { for (const [, x, y] of MESS) if (Math.abs(px - x - 3) < 8 && Math.abs(py - y - 3) < 8) return { kind: 'evidence', id: e.id }; continue; }
      if (Math.abs(px - at[0] - 3) < r && Math.abs(py - at[1] - 3) < r) return { kind: 'evidence', id: e.id };
    }
    if (st.spot === 'bed' && px > 8 && px < 44 && py > 40 && py < 100) return { kind: 'sub' };
    if (Math.abs(px - st.x) < 11 && py > st.y - 56 && py < st.y + 2) return { kind: 'sub' };
    return null;
  }
  return { set, update, draw, hit, act, emote, st, goTo, W, H };
}

const api = { create, SPOTS, W, H, EVIDENCE_AT };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.RoomView = api;
})(typeof window !== 'undefined' ? window : globalThis);
