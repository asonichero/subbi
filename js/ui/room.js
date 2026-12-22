// Subbi: the room, drawn. A studio flat in a 3/4 top-down view, 192×220: the bed and its lamp, the kitchen, the table (level with the foot
// of the bed), the sofa against the left wall, the rug close to it and level with it, an old CRT telly on a low unit on the rug, facing the
// sofa, with rug behind it, a desk on the right wall with a cream monitor, keyboard and mouse, a shelf of books by the front door (its mat,
// its letterbox, its chain), a window that shows the sky as the day goes, a clock with the time on it, a clock radio by the bed, and a phone
// on the wall by the door, under the shelf: no mobiles here, it's the nineties. The bathroom's off to the right, out of sight: they go
// through the right wall, between the kitchen and the desk, for a bath or a wash, and the steam comes out after them. The room shows what's going on: the mess, the dishes, what's been moved, what's been left
// behind (the evidence, which you can tap), the chores (the bed made, half made or not; the plant, watered or wilting, or dead; the
// washing-up piling up in the sink, a meal at a time: each of them tapped), and the sub, going about their day as the world has it (js/world.js): asleep, up late
// (at the telly, a game, a book, or something at the table), reading in bed, in the corner, writing lines, sulking, watching TV, at a game,
// reading (the book taken from the shelf, or the bedside table, and put back), at the table with patience, a drawing or a jigsaw, napping, or pottering about: a wash in the morning, something from the fridge when they're
// hungry. The care you give plays out here too (eating, a bath, playing on the rug), and so do their pages: up, a mealtime, winding down, tuck me in, from the wall phone. After dark the room's lights are on; in bed, they're out, and only
// the bedside lamp is lit, close round it, while they're awake; up late at the telly or a game, the screen's the only light. What they stayed up
// at, or took back while grounded, shows where it was left: the telly on standby, the computer left on with a game paused, a cold mug on
// the table, patience laid out on it, pencils and a drawing, the jigsaw further on, the remote down the side of the sofa, the joystick moved.
// Playing with you happens where the game is: a film on the sofa, the computer at the desk, cards, drawing or a jigsaw at the table, a
// board game on the rug.
//
// The scale: 3 cm a pixel, upright, and the door's 1.9 m (63 pixels). The worktop's 90 cm, the fridge 1.65 m, the table 75 cm, its chairs'
// seats 45, the desk 72, the bed and the sofa's seat about 50, the sofa's arm and the bedside table about 55; the sub's a woman of about
// 1.6 m or a man of about 1.77 (js/ui/avatar.js). Up and down the picture, a pixel's further across the floor than it is up a wall: depth
// is foreshortened, heights aren't. The room's own coordinates have the top of the wall as it was at 0 and the floor's line at 64; the
// canvas reaches TOP pixels higher than that, for the wall above the door, and R.hit takes the canvas's own pixels.
//
// What they're thinking shows over their head, in a bubble, now and then, and each thought carries what it means just then: tap it (or
// point at it) and R.hit gives that back, for a tooltip; R.hold keeps the bubble up while it's read.
//
//   const R = RoomView.create(canvas) · R.set({ look, body }) · R.update(dt, view) · R.draw() · R.hit(x, y) (the canvas's pixels) → { kind, id }
//   | { kind: 'emote', why, x, y } (the bubble's top middle, in the canvas's pixels) | null · R.act(kind, secs, { at, tv, pc, prop }) (a bit of care, played: where, with the telly on,
//   the computer, or something on the table; or 'call': paging you; or 'wash', 'fend': their own)
//   · R.emote(name, secs, why?) (from something happening: five seconds, and its meaning shows by itself, R.told() → { why, x, y } once)
//   · R.hold(on) · R.SPOTS · R.NODES, R.EDGES, R.route (where they can walk) · RoomView.W, .H (the canvas),
//   .TOP (how far above the room's 0 it reaches)
//   R.hit also gives { kind: 'thing', id: 'bed'|'plant'|'sink'|'mess' }: a chore, tapped (with its evidence, if it's left any); or
//   { kind: 'thing', id: 'tv'|'computer'|'shelf'|'book'|'table' }: something to suggest they do (the book: one left on the bedside table).
//   A chore played (R.act 'makeBed', 'washUp', 'water', 'tidy') shows as it was till they've got there and done it: the mess, picked up a
//   thing at a time. R.keep(thing, on?) holds one as it is before the world changes it ('bed' | 'dishes' | 'mess' | 'plant'; false lets it
//   go, unplayed); R.fade() goes to black and back on a tidy room (tidying together).
//   view: { activity ('poorly': a cold, in bed, awake, or up on the sofa (illUp); 'out': at work, out of the front door, and back in at it), sulking, marks, sore (marks, not eased by cream), mess, dishes, bed, plant, moved, illUp, tvOn (left on as they dozed off), mug (by the bed), evidence: [{ id, kind, found }],
//           localMin, gone, scene, doing, doingAt, readingInBed, tuckWait (in bed, the lamp on, to be tucked in), ill, book: { slot, at },
//           mood, low (their lowest need, if it's low), feeling (their feelings for you: 'warm', 'hurt' or 'guarded'),
//           task (activity 'eating' or 'chore': { kind: 'eating', own, cooking (at the hob still), f, tv } | { kind: 'chore', what: 'dishes'|'tidy', n0, goal, f, done }:
//           how far on, by the clock; the room plays it out as long as it takes), paused (the sandbox's clock stopped: they hold still) }
(function (root) {
'use strict';
const Pix = root.Pix, Avatar = root.Avatar, Icons = root.Icons;
// (the canvas, W by H; the room's own 0 is TOP pixels down it, and its floor reaches BOT)
const W = 192, TOP = 12, BOT = 208, H = BOT + TOP;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hexA = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${Math.max(0, a).toFixed(3)})`;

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
def('door', '#b07c56', { z: 4 }); def('doorFrame', '#7a4e36', { z: 3 }); def('metal', '#e0c060', { flat: true }); def('spy', '#3a2a2a', { flat: true });
def('mat', '#b8955e', { z: 2, shade: 0 }); def('matLine', '#9a7646', { flat: true });
def('counterTop', '#d8d0c4', { z: 6, tone: 'l' }); def('cabinet', '#7a9a8a', { z: 5 }); def('tile', '#eae6dc', { z: 2, shade: 0, outline: false }); def('tileLine', '#cfc8bc', { flat: true });
def('sink', '#9aa4ae', { z: 7, shade: 0 }); def('stove', '#3a3a42', { z: 7, shade: 0 }); def('ring', '#6a6a72', { flat: true }); def('fridge', '#e4ecee', { z: 5, light: true }); def('fridgeTop', '#e4ecee', { z: 6, tone: 'l' });
def('table', '#a8784e', { z: 5 }); def('tableTop', '#a8784e', { z: 6, tone: 'l' }); def('chair', '#8a5a3a', { z: 7 });
def('sofa', '#6a8a5a', { z: 5 }); def('sofaTop', '#6a8a5a', { z: 6, tone: 'l' }); def('cushion', '#86a874', { z: 7, light: true });
def('pot', '#b06a4a', { z: 5 }); def('leaves', '#5a9a5a', { z: 6, light: true }); def('leaves2', '#4a8250', { z: 7 });
// (the plant, going: yellowing, browning, dead; its stalks; and the sheet's creases, the bed slept in)
def('leavesYellow', '#b8b04a', { z: 6, light: true }); def('leavesBrown', '#9a7444', { z: 7 }); def('stalk', '#7a5a34', { flat: true });
def('crease', '#d6cdc0', { flat: true });
def('clockRim', '#5a3a2a', { z: 4 }); def('clockFace', '#fbf4e4', { z: 5, shade: 0 });
def('shelf', '#8a5a3a', { z: 4 }); def('book1', '#c85a5a', { z: 5, shade: 0 }); def('book2', '#5a8ac8', { z: 5, shade: 0 }); def('book3', '#e8c85a', { z: 5, shade: 0 });
def('bookFlat1', '#c85a5a', { z: 8, tone: 'l' }); def('bookFlat2', '#5a8ac8', { z: 8, tone: 'l' }); def('bookFlat3', '#e8c85a', { z: 8, tone: 'l' }); def('pages', '#f4ecd8', { flat: true });
// (the telly, on its unit; the desk, the computer, and its chair)
def('unit', '#5a4030', { z: 5 }); def('unitTop', '#5a4030', { z: 6, tone: 'l' });
def('tv', '#4a4a52', { z: 7 }); def('tvTop', '#4a4a52', { z: 8, tone: 'l' }); def('tvBack', '#3e3e46', { z: 7 }); def('tvBackTop', '#3e3e46', { z: 8, tone: 'l' });
def('aerial', '#a8acb4', { flat: true });
def('desk', '#b08458', { z: 5 }); def('deskTop', '#b08458', { z: 6, tone: 'l' });
def('cream', '#e6dcc2', { z: 8 }); def('creamTop', '#e6dcc2', { z: 9, tone: 'l' }); def('creamBack', '#d8cdb0', { z: 8 }); def('creamBackTop', '#d8cdb0', { z: 9, tone: 'l' });
def('keys', '#e6dcc2', { z: 7, tone: 'l' }); def('keyDot', '#b8ac90', { flat: true }); def('led', '#7ad05a', { flat: true }); def('slot', '#5a5448', { flat: true });
def('office', '#4a5a7a', { z: 6 }); def('officeTop', '#4a5a7a', { z: 7, tone: 'l' }); def('stem', '#5a5a62', { z: 5 });
// (the phone on the wall, its handset; the clock radio by the bed)
def('landline', '#efe5cc', { z: 5 }); def('handset', '#d2bf96', { z: 6 }); def('key', '#8a7a5a', { flat: true }); def('cord', '#a8946a', { flat: true });
def('radio', '#4a4048', { z: 7 }); def('radioTop', '#4a4048', { z: 8, tone: 'l' }); def('digits', '#e84a3a', { flat: true });

// (the way to the bathroom, through the right wall: the wall's line, and the stretch of it they go through, unseen)
const BATH = { x: W - 3, y0: 80, y1: 101 };
// (their seat, from behind: SEAT_UP rows above their feet is the top of the seat, where a playful swat starts counting (to the feet: their
// legs count too); SEAT_ROW, the row of the frame where your hand lands)
const SEAT_UP = 23, SEAT_ROW = 35;
// Where things are, and where the sub goes: feet at x, y; facing; pose. (bathroom: through the doorway, out of sight)
const SPOTS = {
  bedSit: { x: 25, y: 112, view: 'down', pose: 'sit', node: 'bed' }, bedside: { x: 50, y: 80, view: 'up', pose: 'stand', node: 'left' },
  window: { x: 76, y: 80, view: 'up', pose: 'stand', node: 'back' }, shelf: { x: 100, y: 70, view: 'up', pose: 'stand', node: 'back' },
  corner: { x: 102, y: 69, view: 'up', pose: 'stand', node: 'back' }, door: { x: 122, y: 68, view: 'up', pose: 'stand', node: 'back' },
  phone: { x: 88, y: 70, view: 'down', pose: 'stand', node: 'back' },
  kitchen: { x: 150, y: 90, view: 'up', pose: 'stand', node: 'kitchen' }, fridge: { x: 179, y: 92, view: 'up', pose: 'stand', node: 'kitchen' },
  table: { x: 68, y: 120, view: 'right', pose: 'sit', node: 'bed', via: [54, 122] }, sofa: { x: 22, y: 172, view: 'right', pose: 'sit', node: 'sofa', via: [40, 176] },
  desk: { x: 156, y: 154, view: 'right', pose: 'sit', node: 'desk' },
  rug: { x: 62, y: 152, view: 'down', pose: 'stand', node: 'rug' }, rugSit: { x: 64, y: 158, view: 'down', pose: 'floor', node: 'rug' },
  front: { x: 96, y: 190, view: 'down', pose: 'stand', node: 'fore' }, plant: { x: 160, y: 198, view: 'right', pose: 'stand', node: 'low' },
  bathroom: { x: 210, y: 92, view: 'right', pose: 'stand', node: 'bath' }, bedMake: { x: 47, y: 97, view: 'left', pose: 'stand', node: 'left' },
  hob: { x: 151, y: 90, view: 'up', pose: 'stand', node: 'kitchen' },
};
// (past the telly, they go in front of it or behind it, between it and the table; never level with it, beside it, where it's neither)
const NODES = { bed: [36, 122], left: [50, 94], back: [98, 82], kitchen: [148, 98], mid: [142, 112], desk: [146, 168], rug: [60, 146], aisle: [120, 138], sofa: [42, 168],
  near: [66, 182], fore: [96, 190], low: [132, 194], bath: [178, 92] };
const EDGES = [['bed', 'left'], ['left', 'back'], ['bed', 'rug'], ['bed', 'sofa'], ['sofa', 'rug'], ['sofa', 'near'], ['rug', 'near'], ['near', 'fore'], ['fore', 'low'],
  ['rug', 'aisle'], ['aisle', 'low'], ['aisle', 'desk'], ['back', 'kitchen'], ['kitchen', 'mid'], ['mid', 'desk'], ['desk', 'low'],
  ['kitchen', 'bath'], ['mid', 'bath']];
// (the shortest way, by distance)
function route(from, to) {
  const d = { [from]: 0 }, prev = { [from]: null }, done = new Set(), len = (a, b) => Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
  for (;;) {
    let a = null; for (const k in d) if (!done.has(k) && (a === null || d[k] < d[a])) a = k;
    if (a === null || a === to) break; done.add(a);
    for (const [x, y] of EDGES) for (const [p, r] of [[x, y], [y, x]]) if (p === a && !done.has(r) && (d[r] == null || d[a] + len(a, r) < d[r])) { d[r] = d[a] + len(a, r); prev[r] = a; }
  }
  if (!(to in prev)) return [];
  const path = []; for (let c = to; c != null; c = prev[c]) path.unshift(c); return path;
}
const nearestNode = (x, y) => Object.keys(NODES).reduce((a, k) => (Math.hypot(NODES[k][0] - x, NODES[k][1] - y) < Math.hypot(NODES[a][0] - x, NODES[a][1] - y) ? k : a), 'rug');

// (a buffer the whole canvas tall, drawn on in the room's own coordinates; and it, rendered)
function buffer() {
  const B = Pix.buffer(W, H), d = y => y + TOP;
  return { B, px: (x, y, id, o) => B.px(x, d(y), id, o), rect: (x, y, w, h, id, o) => B.rect(x, d(y), w, h, id, o),
    ellipse: (x, y, rx, ry, id, o) => B.ellipse(x, d(y), rx, ry, id, o), line: (x0, y0, x1, y1, id, o) => B.line(x0, d(y0), x1, d(y1), id, o),
    poly: (pts, id, o) => B.poly(pts.map(([x, y]) => [x, d(y)]), id, o) };
}
const render = P => Pix.render(P.B, mats);

// ── The room itself, drawn once (and again when the furniture's been moved) ──
// (the shelf's four books, left to right: where each stands, and its colour)
const SHELF = [[97, 1, 2, 7, 1], [99, 2, 2, 6, 2], [101, 0, 2, 8, 3], [103, 3, 2, 5, 1]];
function build(moved, book, calling, bed, plant) {
  const P = buffer();
  // wall: stripes, the crown, the skirting
  P.rect(0, -TOP, W, 64 + TOP, M.wall); for (let x = 6; x < W; x += 8) P.rect(x, 3 - TOP, 1, 55 + TOP, M.stripe);
  P.rect(0, -TOP, W, 3, M.trim); P.rect(0, 58, W, 6, M.skirting);
  // floor: planks, staggered
  P.rect(0, 64, W, BOT - 64, M.floor);
  for (let r = 0, y = 64; y < BOT; r++, y += 8) { P.rect(0, y, W, 1, M.plank); for (let x = (r * 29) % 52; x < W; x += 52) P.rect(x, y, 1, 8, M.plank); }
  // the rug
  const rx = moved ? 50 : 42, ry = moved ? 129 : 135;
  P.rect(rx, ry, 70, 44, M.rug); P.rect(rx + 3, ry + 3, 64, 2, M.rugBorder); P.rect(rx + 3, ry + 39, 64, 2, M.rugBorder); P.rect(rx + 3, ry + 3, 2, 38, M.rugBorder); P.rect(rx + 65, ry + 3, 2, 38, M.rugBorder);
  for (let x = rx + 10; x < rx + 62; x += 8) for (let y = ry + 10; y < ry + 36; y += 8) P.px(x + ((y / 8) % 2) * 4, y, M.rugDot);
  // the clock
  P.ellipse(30, 1, 7, 7, M.clockRim); P.ellipse(30, 1, 5.4, 5.4, M.clockFace);
  // bed, against the wall: headboard, mattress, pillow, blanket
  P.rect(8, 104, 34, 3, M.floorShade);
  P.rect(8, 28, 34, 22, M.bedFrame); P.rect(10, 31, 30, 2, M.wood);
  P.rect(8, 47, 34, 40, M.sheet); P.rect(8, 87, 34, 17, M.bedFrame);
  bedding(P, bed);
  // the bedside table and its lamp
  P.rect(44, 72, 14, 2, M.floorShade);
  P.rect(44, 46, 14, 8, M.woodTop); P.rect(44, 54, 14, 18, M.wood); P.rect(46, 60, 10, 1, M.trim); P.px(51, 57, M.metal);
  P.rect(46, 40, 5, 6, M.lampBase); P.poly([[43, 41], [54, 41], [52, 32], [45, 32]], M.lampShade);
  P.rect(52, 42, 6, 2, M.radioTop); P.rect(52, 44, 6, 4, M.radio); P.rect(53, 45, 4, 1, M.digits);
  // (the book they're reading, waiting on it)
  if (book && book.at === 'bedside') { const c = SHELF[book.slot][4]; P.rect(45, 48, 9, 4, M['bookFlat' + c]); P.rect(45, 52, 9, 1, M.pages); }
  // the window, its curtains
  P.rect(58, -4, 34, 34, M.frame); P.rect(61, -1, 28, 28, M.glass); P.rect(74, -1, 2, 28, M.frame); P.rect(61, 12, 28, 2, M.frame);
  P.rect(56, 29, 38, 3, M.frame);
  P.line(50, -7, 100, -7, M.rod);
  // (tied back, clear of the lamp)
  P.poly([[51, -6], [60, -6], [60, 34], [56, 34], [58, 15], [55, 12]], M.curtain); P.poly([[90, -6], [99, -6], [95, 12], [92, 15], [94, 34], [90, 34]], M.curtain);
  P.rect(56, 13, 4, 2, M.rod); P.rect(90, 13, 4, 2, M.rod);
  // the front door: its spyhole, letterbox and chain, and the mat in front of it
  P.rect(108, -1, 28, 65, M.doorFrame); P.rect(110, 1, 24, 63, M.door); P.rect(113, 5, 18, 21, M.wood); P.rect(113, 37, 18, 23, M.wood); P.rect(130, 30, 2, 1, M.metal);
  P.px(122, 12, M.spy); P.rect(118, 29, 8, 3, M.metal); P.rect(119, 30, 6, 1, M.spy);
  P.rect(130, 18, 2, 1, M.metal); for (let i = 0; i < 4; i++) P.px(129 - i, 19 + (i % 2), M.metal); P.rect(124, 19, 2, 2, M.metal);
  P.rect(110, 65, 24, 6, M.mat); for (let x = 112; x < 133; x += 3) P.rect(x, 66, 1, 4, M.matLine);
  // the kitchen: wall cupboards, tiles, the counter with its sink and hob, the fridge
  P.rect(137, 17, 33, 17, M.tile); for (let x = 137; x < 170; x += 6) P.rect(x, 17, 1, 17, M.tileLine); P.rect(137, 23, 33, 1, M.tileLine); P.rect(137, 29, 33, 1, M.tileLine);
  P.rect(137, -5, 33, 22, M.cabinet); P.rect(153, -5, 1, 22, M.trim); P.px(150, 12, M.metal); P.px(156, 12, M.metal);
  P.rect(137, 76, 33, 2, M.floorShade);
  P.rect(137, 34, 33, 12, M.counterTop); P.rect(137, 46, 33, 30, M.cabinet); P.rect(148, 48, 1, 26, M.trim); P.rect(159, 48, 1, 26, M.trim);
  P.px(145, 54, M.metal); P.px(151, 54, M.metal); P.px(162, 54, M.metal);
  P.rect(139, 37, 12, 6, M.sink); P.line(145, 31, 145, 37, M.rod);
  P.rect(155, 37, 13, 7, M.stove); P.px(158, 39, M.ring); P.px(165, 39, M.ring); P.px(158, 42, M.ring); P.px(165, 42, M.ring);
  P.rect(170, 76, 18, 2, M.floorShade);
  P.rect(170, 9, 18, 12, M.fridgeTop); P.rect(170, 21, 18, 55, M.fridge); P.rect(170, 40, 18, 1, M.sink); P.rect(172, 25, 1, 10, M.sink); P.rect(172, 44, 1, 14, M.sink);
  // a shelf of books over the bed's foot of the wall
  P.rect(96, 8, 10, 2, M.shelf);
  SHELF.forEach(([x, y, w, h, c], i) => { if (!book || book.slot !== i) P.rect(x, y, w, h, M['book' + c]); });
  // the phone on the wall under it: the handset on its hook, its coiled cord hanging (off the hook, while they're on it)
  P.rect(99, 14, 9, 15, M.landline); for (let y = 17; y < 26; y += 2) { P.px(103, y, M.key); P.px(105, y, M.key); }
  if (calling) { P.px(100, 17, M.key); P.px(100, 18, M.key); }
  else { P.rect(98, 15, 3, 13, M.handset); P.rect(97, 13, 5, 4, M.handset); P.rect(97, 26, 5, 4, M.handset);
    for (let y = 30; y < 37; y++) P.px(99 + (y % 2), y, M.cord); P.px(101, 37, M.cord); for (let y = 36; y > 29; y--) P.px(103 + (y % 2), y, M.cord); }
  // the sofa, against the left wall, facing into the room
  const sx = moved ? 10 : 4, sy = moved ? 136 : 140;
  P.rect(sx, sy + 52, 28, 3, M.floorShade);
  P.rect(sx, sy - 12, 10, 60, M.sofa); P.rect(sx, sy - 17, 28, 9, M.sofaTop); P.rect(sx + 10, sy - 8, 18, 3, M.sofa); P.rect(sx + 10, sy - 5, 18, 44, M.cushion);
  P.rect(sx + 10, sy + 17, 18, 1, M.sofa);
  // the table's near chair, and the desk's, behind whoever sits in them
  P.rect(63, 92, 4, 30, M.chair); P.rect(63, 107, 13, 4, M.chair); P.rect(73, 111, 2, 11, M.chair);
  P.rect(146, 154, 16, 2, M.floorShade); P.rect(148, 152, 12, 2, M.stem); P.px(148, 154, M.stem); P.px(159, 154, M.stem); P.rect(153, 144, 2, 8, M.stem);
  P.rect(146, 120, 5, 24, M.office); P.rect(146, 140, 15, 4, M.officeTop);
  // the plant
  P.rect(170, 202, 16, 2, M.floorShade); P.rect(171, 190, 14, 12, M.pot); P.rect(170, 190, 16, 3, M.pot);
  leaves(P, plant);
  // the room's edges
  P.rect(0, -TOP, 3, H, M.trim); P.rect(W - 3, -TOP, 3, H, M.trim); P.rect(0, BOT - 3, W, 3, M.trim);
  return render(P);
}
// (the bed: made, the pillow square and the duvet turned down; the duvet thrown over it, rucked, the pillow skewed; or left as they got up,
// the duvet in a heap at the foot, the sheet creased)
function bedding(P, bed) {
  if (bed === 'unmade') {
    P.poly([[11, 49], [34, 50], [33, 58], [10, 57]], M.pillow);
    for (const [x, y, w] of [[14, 61, 9], [24, 64, 12], [11, 67, 8], [19, 70, 10]]) P.rect(x, y, w, 1, M.crease);
    P.poly([[8, 75], [15, 71], [24, 73], [33, 69], [42, 71], [42, 87], [8, 87]], M.blanket);
    P.rect(12, 77, 11, 2, M.blanketFold); P.rect(27, 75, 10, 2, M.blanketFold); P.rect(18, 81, 13, 2, M.blanketFold); P.rect(33, 82, 7, 1, M.blanketFold);
    P.poly([[26, 87], [42, 87], [42, 100], [36, 98], [31, 93]], M.blanket);
    return;
  }
  if (bed === 'half') {
    P.poly([[12, 50], [36, 48], [38, 56], [13, 58]], M.pillow);
    P.poly([[8, 59], [19, 56], [31, 60], [42, 57], [42, 87], [8, 87]], M.blanket);
    P.rect(13, 66, 11, 2, M.blanketFold); P.rect(27, 72, 11, 2, M.blanketFold); P.rect(16, 79, 8, 1, M.blanketFold);
    P.poly([[8, 87], [42, 87], [42, 95], [31, 92], [19, 96], [8, 92]], M.blanket);
    return;
  }
  P.rect(12, 48, 26, 9, M.pillow);
  P.rect(8, 57, 34, 30, M.blanket); P.rect(8, 57, 34, 4, M.blanketFold); P.rect(8, 87, 34, 6, M.blanket);
}
// (the plant: green and full; drooping over the pot; yellowing; nearly gone, a few brown leaves; dead, bare stalks and the leaves on the floor)
function leaves(P, stage) {
  if (stage === 'dead') {
    P.line(178, 190, 177, 176, M.stalk); P.line(178, 190, 172, 180, M.stalk); P.line(178, 189, 184, 179, M.stalk); P.line(177, 182, 181, 177, M.stalk);
    P.ellipse(167, 201, 2.5, 1.5, M.leavesBrown); P.ellipse(188, 203, 2.5, 1.5, M.leavesBrown); P.ellipse(173, 177, 2, 2, M.leavesBrown);
    return;
  }
  if (stage === 'dying') {
    P.line(178, 190, 176, 180, M.stalk); P.line(178, 190, 184, 182, M.stalk);
    P.ellipse(175, 184, 5, 4, M.leavesBrown); P.ellipse(183, 186, 4, 3, M.leavesYellow); P.ellipse(171, 189, 3, 2, M.leavesBrown);
    P.ellipse(168, 202, 2.5, 1.5, M.leavesBrown);
    return;
  }
  if (stage === 'drooping' || stage === 'yellowing') {
    const y = stage === 'yellowing';
    P.ellipse(178, 184, 9, 6, y ? M.leavesYellow : M.leaves); P.ellipse(171, 189, 5, 4, M.leaves2); P.ellipse(185, 188, 5, 4, y ? M.leavesBrown : M.leaves2);
    if (y) P.ellipse(176, 182, 4, 2.5, M.leaves);
    return;
  }
  P.ellipse(178, 180, 8, 9, M.leaves); P.ellipse(173, 184, 5, 6, M.leaves2); P.ellipse(183, 177, 5, 6, M.leaves2);
}
// (the table and its far chair, the telly on its unit, the desk and the computer: each drawn apart, so the sub can be in front, or behind)
function buildTable() {
  const P = buffer();
  P.rect(77, 122, 44, 2, M.floorShade);
  P.rect(79, 97, 3, 25, M.table); P.rect(116, 97, 3, 25, M.table);
  P.rect(77, 81, 44, 16, M.tableTop); P.rect(77, 97, 44, 4, M.table);
  P.rect(123, 107, 13, 4, M.chair); P.rect(132, 92, 4, 30, M.chair); P.rect(123, 111, 2, 11, M.chair);
  return render(P);
}
// (an old telly, a deep one, on a low unit, its screen to the sofa: the side of it is what you see, the screen's edge, the aerial)
const TV = { x: 84, y: 132, w: 3, h: 19 };        // (the screen's edge, lit when it's on)
// (where each piece of furniture stands in depth, by its front edge on the floor: feet nearer than that, and they're in front of it)
const TABLE_AT = 122, DESK_AT = 166, TV_AT = 169;
// (the sofa's near arm, in front of whoever's sat on it: by its front edge, where the sofa stands, moved or not)
const ARM_AT = moved => (moved ? 136 : 140) + 52;
function buildTV(unitOnly) {
  const P = buffer();
  P.rect(84, 168, 20, 2, M.floorShade);
  P.rect(84, 140, 20, 13, M.unitTop); P.rect(84, 153, 20, 15, M.unit); P.rect(86, 159, 16, 1, M.trim); P.rect(85, 168, 2, 1, M.trim); P.rect(101, 168, 2, 1, M.trim);
  if (unitOnly) return render(P);
  // (the tube's back, tapering away from the screen)
  P.poly([[93, 136], [102, 139], [102, 149], [93, 151]], M.tvBack); P.poly([[93, 134], [102, 137], [102, 139], [93, 136]], M.tvBackTop);
  P.rect(86, 130, 8, 4, M.tvTop); P.rect(86, 134, 8, 17, M.tv); P.rect(87, 147, 5, 1, M.trim); P.px(92, 149, M.led);
  P.line(89, 129, 86, 121, M.aerial); P.line(90, 129, 94, 122, M.aerial); P.rect(88, 129, 3, 1, M.trim);
  return render(P);
}
// (poorly, the telly brought round to the foot of the bed, on a stool, its screen to them: from here, its back, the tube's bulge toward you,
// the aerial; lit, its light thrown up the bed. Its front edge on the floor, for depth: in front of them in bed.)
const TV_BED_AT = 121, TV_BED = [16, 84, 34, 121];
function buildBedTV() {
  const P = buffer();
  P.rect(16, 119, 18, 2, M.floorShade);
  // (the stool: its seat, its rail, four legs, two seen)
  P.rect(17, 108, 16, 3, M.unitTop); P.rect(17, 111, 16, 2, M.unit); P.rect(18, 113, 2, 7, M.unit); P.rect(30, 113, 2, 7, M.unit); P.rect(20, 116, 10, 1, M.unit);
  // (the cabinet, its screen away from you: the top, and the rim of its back)
  P.rect(17, 91, 16, 4, M.tvTop); P.rect(17, 95, 16, 9, M.tv);
  // (the tube's back, nearer, narrower, down to the stool; vents)
  P.rect(20, 97, 10, 3, M.tvBackTop); P.rect(20, 100, 10, 8, M.tvBack);
  for (let x = 22; x < 29; x += 2) P.rect(x, 102, 1, 4, M.trim);
  P.line(21, 91, 18, 83, M.aerial); P.line(28, 91, 32, 84, M.aerial); P.rect(21, 90, 8, 1, M.trim);
  return render(P);
}
// (a wooden desk against the right wall: a cream monitor, its screen to the chair, the keyboard and mouse, the tower beneath)
const MONITOR = { x: 172, y: 111, w: 2, h: 15 };
function buildDesk() {
  const P = buffer();
  P.rect(165, 164, 24, 2, M.floorShade);
  P.rect(171, 149, 11, 15, M.cream); P.rect(173, 152, 6, 1, M.slot); P.rect(173, 155, 6, 1, M.slot); P.px(180, 160, M.led);
  P.rect(166, 144, 3, 20, M.desk); P.rect(185, 144, 3, 20, M.desk);
  P.rect(165, 106, 24, 34, M.deskTop); P.rect(165, 140, 24, 4, M.desk);
  // (the monitor: its deep back to the wall)
  P.poly([[180, 114], [187, 116], [187, 126], [180, 128]], M.creamBack); P.poly([[180, 112], [187, 114], [187, 116], [180, 114]], M.creamBackTop);
  P.rect(174, 108, 7, 4, M.creamTop); P.rect(174, 112, 7, 17, M.cream); P.rect(175, 127, 4, 1, M.slot); P.px(179, 127, M.led);
  // (the keyboard, the mouse, its lead)
  P.rect(166, 114, 5, 16, M.keys); for (let y = 115; y < 129; y += 2) { P.px(167, y, M.keyDot); P.px(169, y, M.keyDot); }
  P.rect(167, 133, 3, 4, M.keys); P.line(168, 132, 170, 130, M.slot);
  return render(P);
}
// (the sofa's near arm: its top, and its front, 54 cm)
function buildArm(moved) {
  const P = buffer(), sx = moved ? 10 : 4, sy = moved ? 136 : 140;
  P.rect(sx, sy + 30, 28, 6, M.sofaTop); P.rect(sx, sy + 36, 28, 16, M.sofa);
  return render(P);
}
// (the blanket over someone in bed)
function buildCovers(sitting) {
  const P = buffer();
  if (sitting) { P.rect(8, 68, 34, 19, M.blanket); P.ellipse(25, 72, 15, 6, M.blanket); P.rect(8, 87, 34, 6, M.blanket); }
  else { P.ellipse(25, 72, 14, 11, M.blanket); P.rect(8, 61, 34, 26, M.blanket); P.rect(10, 59, 30, 4, M.blanketFold); P.rect(8, 87, 34, 6, M.blanket); }
  return render(P);
}

// ── Little things: the mess, a sweet wrapper, dishes, a blanket, a handset, paper for lines, a plate, cards ──
const T = { k: '#3a2228', w: '#fbf6ec', W: '#e0d8cc', r: '#c85a5a', R: '#8a3a3a', b: '#5a8ac8', B: '#3a5a90', y: '#f0c850', Y: '#c8902a', g: '#7ab05a', n: '#a8744a', N: '#6a4a30', s: '#c8c4c0', S: '#8a8488', p: '#e88aa0', c: '#9ad0f0', o: '#e8904a', l: '#5a5a62', L: '#2a2a30', e: '#d2bf96' };
const BITS = {
  shirt: ['.kk.kk.', 'kbbkbbk', 'kbbbbbk', '.kbbbk.', '.kBBBk.', '..kkk..'], sock: ['.kk...', '.kwk..', '.kwk..', '.kwwkk', '.kwwwk', '..kkk.'],
  book: ['kkkkkk', 'krrrrk', 'kRRRRk', 'kkkkkk'], mug: ['.kkk..', 'kwwwkk', 'kwwwk.k', 'kwwwkk', '.kkk..'], paper: ['.kkk.', 'kwWwk', 'kWwWk', '.kkk.'],
  crisps: ['.kkkk.', 'kyyyyk', 'kyrryk', 'kyyyyk', '.kkkk.'],
  // (their water bottle on the table: full, half, empty; an empty crisp packet, scrunched; the biscuits, open; the handheld left on the pillow)
  bottle2: ['.kk.', '.kk.', 'kcck', 'kcck', 'kcck', 'kcck', 'kkkk'], bottle1: ['.kk.', '.kk.', 'kwwk', 'kwwk', 'kcck', 'kcck', 'kkkk'], bottle0: ['.kk.', '.kk.', 'kwwk', 'kwwk', 'kwwk', 'kWWk', 'kkkk'],
  packet: ['kk.kk', 'kyryk', '.kyk.', 'kyyyk', '.kkk.'], snacks: ['.kkkkk.', 'knNnNnk', 'knnnnnk', '.kkkkk.', '..kNk..', '.knnnk.', '..kkk..'],
  handheld: ['kkkkk', 'kgggk', 'kgwgk', 'kSSSk', 'kSrSk', 'kkkkk'],
  wrapper: ['k.kkk.k', 'kkpppkk', 'k.kkk.k'],
  dishes: ['.kkkkk.', 'kwwwwwk', 'kWkkkWk', '.kwwwk.'], plate: ['.kkkkk.', 'kwooowk', '.kkkkk.'],
  // (the washing-up: a plate on the pile, a mug, a pan left on the hob)
  dish: ['.kkkkk.', 'kwWwWwk', '.kkkkk.'], pan: ['kkkkk....', 'kLlLkkkkk', 'kLLLk....', '.kkk.....'],
  // (a blanket left on the sofa's arm; the handset, at their ear)
  blanket: ['.kkkkkk.', 'kbBbBbbk', 'kbbbbBbk', 'kBbbbbbk', '.kbBbbk.', '..kkkk..'], handset: ['kkk', 'eek', 'kek', 'kek', 'kek', 'eek', 'kkk'],
  // (left behind: the remote down the side of the sofa, the joystick moved on the desk)
  remote: ['kkkkkk', 'kLrLlk', 'kkkkkk'], joystick: ['.kk..', '.krk.', '..k..', 'kkkkk', 'kLlLk', 'kkkkk'],
  // (at the table: patience laid out, a drawing and its pencil, a jigsaw half done)
  patience: ['kkk.kkk.kkk', 'kwk.krk.kwk', 'krk.kwk.kLk', 'kkk.kkk.kkk', '.kkk...kkk.', '.kLk...kwk.', '.kwk...krk.', '.kkk...kkk.'],
  drawing: ['kkkkkkk...', 'kwwwwwk...', 'kwbbwwk..k', 'kwbwgwk.kY', 'kwwggwkkyk', 'kwwwwwk.k.', 'kkkkkkk...'],
  jigsaw: ['kkkkkkkk..', 'kccccgkk.k', 'kcccggkkgk', 'kggggokkkk', 'kgoggokk..', 'kkkkkkk.kk', '.......kok', '.......kkk'],
  lines: ['kkkkkkk', 'kwWwWwk', 'kWwWwWk', 'kwWwWwk', 'kkkkkkk'], cards: ['kkk.kkk', 'kwk.krk', 'krk.kwk', 'kkk.kkk'], keys: ['.kk..', 'kyyk.', '.kkkk', '...kY'],
  // (poorly: the tissues by the bed, and the used ones)
  tissues: ['..kk..', '.kwwk.', 'kkwWkk', 'kbBbBk', 'kkkkkk'], tissue: ['.kk.', 'kwWk', '.kk.'],
  // (a book, open in their hands, in each of the shelf's colours)
  open1: ['.kk.kk.', 'kwwkwwk', 'kWwkwWk', 'kwwkwwk', 'krrkrrk', '.kk.kk.'], open2: ['.kk.kk.', 'kwwkwwk', 'kWwkwWk', 'kwwkwwk', 'kbbkbbk', '.kk.kk.'],
  open3: ['.kk.kk.', 'kwwkwwk', 'kWwkwWk', 'kwwkwwk', 'kyykyyk', '.kk.kk.'],
};
const bit = {};
const bitCanvas = name => bit[name] || (bit[name] = Pix.toCanvas(Pix.art(BITS[name], T).data, Pix.art(BITS[name], T).w, Pix.art(BITS[name], T).h));
// (how many of them are lying about, by how messy it is)
const messShown = m => clamp(Math.round(clamp(m || 0, 0, 1) * MESS_N * 1.1 - 1.2), 0, MESS_N);
const MESS_N = 8;
const MESS = [['shirt', 46, 128], ['book', 150, 180], ['mug', 80, 194], ['sock', 40, 142], ['paper', 156, 92], ['crisps', 100, 114], ['shirt', 66, 184], ['paper', 136, 192]];
// (where they stand to pick each up, and the way there: from a node of the floor's paths; the crisps, from in front of the table)
const PICK = [[49, 134, 'bed'], [153, 186, 'desk'], [83, 199, 'fore'], [43, 148, 'rug'], [159, 97, 'kitchen'], [103, 126, 'aisle'], [69, 190, 'near'], [139, 198, 'low']];
// (where evidence is found, and what you tap)
const EVIDENCE_AT = { wrapper: [34, 198], dryTowel: null, lateTelly: [22, 171], lateGame: [170, 116], lateBook: [110, 83], remote: [20, 142], joystick: [177, 131],
  lateCards: [79, 85], lateDrawing: [80, 88], latePuzzle: [80, 85], piece: [15, 166],
  fullBottle: [112, 80], crisps: [100, 86], snacks: [90, 83], handheld: [26, 43],
  chore: [140, 36], mess: [46, 128],
  unmadeBed: [24, 70], halfBed: [24, 70], toldBed: [24, 70], toldPlant: [176, 180], dryPlant: [176, 180], toldDishes: [140, 36], toldTidy: [46, 128], toldShower: null };
// (the evidence a chore leaves: found by tapping the chore itself)
const THING_OF = { fullBottle: 'bottle', unmadeBed: 'bed', halfBed: 'bed', toldBed: 'bed', toldPlant: 'plant', dryPlant: 'plant', chore: 'sink', toldDishes: 'sink', mess: 'mess', toldTidy: 'mess' };
// (where the chores are, to be tapped: the bed, the plant, the sink and the worktop by it)
const THINGS = { bed: [8, 28, 42, 104], plant: [166, 166, 189, 205], sink: [136, 22, 156, 48],
  // (and what there is to do: the telly, the computer, the shelf of books, the table)
  tv: [82, 119, 106, 170], computer: [164, 104, 190, 165], shelf: [92, 0, 110, 15], table: [76, 80, 122, 104],
  // (and the fridge: the calendar on its top door, their drawings on the bottom one)
  calendar: [170, 20, 189, 41], fridge: [170, 9, 189, 76] };
const BEDSIDE_BOOK = [43, 44, 57, 57];
// (their water bottle, on the table, while they're home)
const BOTTLE_AT = [112, 80], BOTTLE_HIT = [108, 76, 118, 90];
// (the used tissues, a few an hour while they're poorly: by the bedside table, then on the floor round the bed; and the box)
const MUG_AT = [51, 48];
const TISSUE_AT = [[53, 79], [38, 106], [48, 84], [57, 89], [44, 108], [51, 97], [60, 108], [58, 100]], TISSUE_BOX = [44, 72, 52, 78];
// (where their drawings go on the fridge: the bottom door, two high and two low; the top door has the calendar)
const FRIDGE_AT = [[174, 44], [181, 47], [174, 59], [181, 63]];
// (the calendar on the fridge's top door: this week, a dot a day for each of a few rows, coloured as it went)
const CAL_AT = [173, 22], CAL_COL = { kept: '#5a9a4a', late: '#e08a2a', broken: '#c83232', slid: '#8a2a4a', owed: '#d89a1a', owned: '#d8b83a', dealt: '#4a72b8', excused: '#9a9a9a', ill: '#7aa8c8' };
// (where each pastime happens; a book's read on the sofa, the bed, or at the table) and how it shows, now and then, over their head
const DO_AT = { tv: () => 'sofa', games: () => 'desk', work: () => 'desk', reading: at => (at === 'bed' ? 'bedSit' : at === 'table' ? 'table' : 'sofa'),
  cards: () => 'table', drawing: () => 'table', puzzle: () => 'table' };
// (what's on the table while they're at it; lit, up late, by the room's lights, not a screen)
const ON_TABLE = { cards: ['patience', 79, 85], drawing: ['drawing', 80, 88], puzzle: ['jigsaw', 80, 85] }, LIT = ['reading', 'cards', 'drawing', 'puzzle'];
const LEFT_ON_TABLE = { lateCards: 'cards', lateDrawing: 'drawing', latePuzzle: 'puzzle' };
const DO_EMOTES = {
  tv: { e_note: 'Enjoying the telly.', e_heart: 'Loving this programme.', e_dots: 'Following the plot.', e_exclaim: 'Something’s happened on the telly!' },
  work: { e_dots: 'Busy with work.', e_sweat: 'A tricky bit of work.', e_note: 'Getting through it.', e_cloud: 'A long afternoon of it.' },
  games: { e_exclaim: 'A tricky bit of the game.', e_sparkle: 'Winning!', e_note: 'Getting into the game.', e_anger: 'Losing, and cross about it.', e_sweat: 'Nearly there…' },
  reading: { e_dots: 'Lost in the book.', e_heart: 'A lovely bit of the book.', e_question: 'A twist {they} didn’t see coming.', e_sweat: 'A tense chapter.' },
  cards: { e_dots: 'Working out the next move.', e_sparkle: 'It’s coming out!', e_anger: 'Stuck again.', e_note: 'Laying out another game.' },
  drawing: { e_dots: 'Concentrating on the drawing.', e_heart: 'Pleased with how it’s going.', e_sweat: 'Stuck on a tricky bit.', e_sparkle: 'Nearly finished.' },
  puzzle: { e_question: 'Hunting for a piece.', e_sparkle: 'Found the piece!', e_dots: 'Sorting the edges.', e_sweat: 'All this sky looks the same.' },
};
// (what a thought means, when nothing more particular is known; and feeling low, by the need that's lowest)
const MEANING = { e_heart: 'Happy with you.', e_anger: 'Cross.', e_dots: 'Thinking.', e_exclaim: 'Surprised.', e_question: 'Wondering about something.', e_zzz: 'Sleepy.',
  e_note: 'Content.', e_sweat: 'Flustered.', e_tear: 'Upset.', e_sparkle: 'Pleased.', e_cloud: 'Gloomy.', e_ouch: 'Sore.', e_munch: 'Eating.', e_sick: 'Feeling poorly.' };
const LOW = { fed: 'Feeling low: {theyre} hungry.', rest: 'Feeling low: {theyre} tired.', clean: 'Feeling low: {they} could do with a wash.',
  attention: 'Feeling low: {theyre} missing you.', structure: 'Feeling low: things feel slack, and {they} need{s} you to hold {them} to something.', fun: 'Feeling low: {theyre} bored.' };
// (the book in their hands: where, from their feet, by where they're reading)
const HOLD = { sofa: [6, -22], table: [6, -22], bedSit: [-3, -25] };
// (what the screens show: the telly's colours, the game's)
const TV_GLOW = ['#a8d8f8', '#d8f0ff', '#88b8e8', '#f0e8d0', '#a8e0c8', '#c8c0f0'], GAME_GLOW = ['#7ad05a', '#f0c850', '#5a8ad8', '#e85a5a', '#a0e8ff'], WORK_GLOW = ['#e8eef4', '#dfe8f0'], HANDHELD = ['#9bd88a', '#a8e0a0', '#8fd0c0', '#b8e890'];

function create(cv) {
  const g = cv.getContext('2d'); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  const bgCanvas = Pix.canvas(W, H), coversLie = Pix.toCanvas(buildCovers(false), W, H), coversSit = Pix.toCanvas(buildCovers(true), W, H);
  // (the furniture the sub can be in front of or behind: by the line of its front edge)
  // (with each, its screen, while it's off: dark glass, in its place among the furniture)
  // (the computer left on overnight, a game paused: its screen dim blue, the pause blinking)
  const arms = [false, true].map(m => Pix.toCanvas(buildArm(m), W, H));
  const props = [[TABLE_AT, Pix.toCanvas(buildTable(), W, H)], [DESK_AT, Pix.toCanvas(buildDesk(), W, H), () => { if (!pcOn()) { darkScreen(MONITOR, st.lateGame ? '#34507e' : '#3a4038');
      if (st.lateGame && Math.floor(st.t * 1.4) % 2) { g.fillStyle = '#a0c0f0'; g.fillRect(MONITOR.x, MONITOR.y + 6, 1, 3); } } }]];
  // (the telly on its unit; or, poorly, the unit bare and the telly at the foot of the bed)
  const tvAt = [[TV_AT, Pix.toCanvas(buildTV(), W, H), () => { if (!tvOn()) { darkScreen(TV, '#2a3436', '#4a5a5c'); if (st.lateTelly) { g.fillStyle = '#e84a3a'; g.fillRect(92, 149, 1, 1); } } }]];
  const tvBed = [[TV_AT, Pix.toCanvas(buildTV(true), W, H)], [TV_BED_AT, Pix.toCanvas(buildBedTV(), W, H)]];
  let built = null;
  const figs = new Map();
  const st = { look: null, body: 'f', x: 88, y: 152, dir: 'down', hx: 1, pose: 'stand', path: [], spot: 'rug', t: 0, walkT: 0, wait: 2, act: null, emote: null, blink: 0, sparkle: 0, view: {},
    errand: null, lastBook: undefined, emoteBox: null, hold: {}, drawn: {}, picked: new Set(), fade: null, task: null };
  // (their figure, Habbo's way: three-quarters on, facing you or away, and to the right or (mirrored) the left)
  // (x: in the corner, { arms, bare, peek }: js/ui/avatar.js)
  function fig(facing, flip, pose, frame, eyes, blush, x) {
    const X = x || {}, bare = X.bare == null ? null : Math.round(X.bare * 10) / 10;
    const key = [facing, flip ? 1 : 0, pose, frame, eyes, blush ? 1 : 0, X.arms || '', bare == null ? '' : bare, X.peek ? 1 : 0].join();
    let c = figs.get(key);
    if (!c) { const F = Avatar.draw(st.look, { body: st.body, facing, flip, pose, frame, eyes, blush, arms: X.arms, bare, peek: X.peek }); c = Pix.toCanvas(F.data, F.w, F.h); c.ay = F.ay; figs.set(key, c); }
    if (figs.size > 120) figs.delete(figs.keys().next().value);
    return c;
  }
  function set(o) { if (o.look) st.look = o.look; if (o.body) st.body = o.body; figs.clear(); }
  // (how much taller than the frame they are, as they are now: a man, a little more standing than sat)
  const lift = () => Avatar.tall(st.body, st.pose);

  // ── What they're doing: where to be, by the world's state ──
  function goTo(name) {
    const S = SPOTS[name]; if (!S || st.spot === name) return;
    const nodes = route(nearestNode(st.x, st.y), S.node).map(k => NODES[k]);
    st.path = nodes.concat(S.via ? [S.via] : [], [[S.x, S.y]]); st.spot = name; st.pose = 'stand';
  }
  function placed(name) { const S = SPOTS[name]; return st.spot === name && !st.path.length && Math.hypot(st.x - S.x, st.y - S.y) < 1; }
  const IDLE = ['window', 'kitchen', 'sofa', 'table', 'rug', 'bedSit', 'fridge', 'plant', 'front', 'shelf'];
  function behave(dt) {
    const V = st.view, A = st.act;
    st.wait -= dt;
    if (V.gone || V.scene) return;
    // (a meal or a chore over, whatever's next: the room as the world has it again)
    if (st.task && V.activity !== 'eating' && V.activity !== 'chore') endTask();
    // (out at work: to the front door, and out of it; there already, out of sight, if they'd gone when the room was first drawn. Home: in at it.)
    if (V.activity === 'out') {
      if (st.outside) return;
      if (st.act) endAct(); st.errand = null; st.emote = null;
      if (st.t < 1) { const D = SPOTS.door; st.spot = 'door'; st.path = []; st.x = D.x; st.y = D.y; st.outside = true; return; }
      goTo('door'); if (placed('door')) { st.leave = (st.leave || 0) + dt; if (st.leave > 0.6) { st.outside = true; st.leave = 0; } }
      return;
    }
    if (st.outside) { const D = SPOTS.door; st.outside = false; st.spot = 'door'; st.path = []; st.x = D.x; st.y = D.y + 2; st.dir = 'down'; st.wait = 1.5; }
    if (V.activity === 'asleep' || (V.activity === 'poorly' && !V.illUp)) { if (st.act) endAct(); st.spot = 'bed'; st.path = []; st.x = 30; st.y = 118; st.errand = null; return; }
    // (poorly, on the mend, up: on the sofa, under a blanket, at the telly or a book or nothing)
    if (V.activity === 'poorly') { if (st.act) endAct(); st.errand = null; return goTo('sofa'); }
    if (V.activity === 'corner') return goTo('corner');
    if (V.activity === 'lines') return goTo('table');
    // (a meal, the washing-up, tidying: played out by the clock, as long as it takes)
    if (V.activity === 'eating' || V.activity === 'chore') return taskStep(dt);
    if (A) {
      // (their own errands, a wash, something from the fridge, a chore, give way to anything else they're about: a new pastime too)
      const own = ['wash', 'fend', 'makeBed', 'washUp', 'water'].includes(A.kind);
      if (own && (V.activity !== 'idle' || (V.doing && V.doing !== A.was))) return endAct();
      // (a chore: done once they're there, and what it was shows till then; the mess, picked up a thing at a time)
      if (A.chore) {
        A.limit -= dt; if (A.limit <= 0) return endAct();
        if (A.kind === 'tidy') return tidyStep(dt);
        goTo(A.spot); if (placed(A.spot)) { A.t -= dt; if (A.t <= 0) { A.done = true; endAct(); } }
        return;
      }
      A.t -= dt; if (A.t <= 0) return endAct();
      return goTo(A.spot);
    }
    if (V.sulking) return goTo('bedSit');
    // (a book to fetch, put back, or leave by the bed: that first)
    const E = st.errand;
    if (E) { goTo(E.spot); if (placed(E.spot)) { E.t -= dt; if (E.t <= 0) { st.errand = null; st.wait = 1; } } return; }
    // (up past their bedtime, at something of their own: the telly, a game, a book; in front of the telly, if it isn't known what)
    if (V.activity === 'upLate') return goTo(V.doing && DO_AT[V.doing] ? DO_AT[V.doing](V.doingAt) : 'sofa');
    // (their own time: the telly, a game, a book)
    if (V.doing && DO_AT[V.doing]) return goTo(DO_AT[V.doing](V.doingAt));
    if (st.wait <= 0 && !st.path.length) {
      // (marked: they'd rather stand)
      const pool = V.sore ? ['window', 'kitchen', 'fridge', 'rug', 'plant', 'front', 'shelf'] : IDLE;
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
  // (to a point on the floor, by the paths: the nearest node to it, then straight there)
  function goPoint(x, y, node, tag) {
    if (st.spot === tag) return;
    st.path = route(nearestNode(st.x, st.y), node).map(k => NODES[k]).concat([[x, y]]); st.spot = tag; st.pose = 'stand';
  }
  function endAct() {
    const A = st.act; st.act = null; st.wait = 3; if (!A) return;
    if (A.chore) { delete st.hold[A.chore]; if (A.chore === 'mess') st.picked.clear(); if (A.done) emote('e_sparkle', 1.6, 'Done.'); }
  }
  // (tidying on their own: to each thing lying about, nearest first; down for it, and it's gone)
  function tidyStep(dt) {
    const A = st.act;
    if (!A.items) {
      const to = messShown(st.view.mess), from = st.hold.mess != null ? st.hold.mess : to, left = [];
      for (let i = to; i < from; i++) left.push(i);
      A.items = []; let x = st.x, y = st.y;
      while (left.length) { left.sort((a, b) => Math.hypot(PICK[a][0] - x, PICK[a][1] - y) - Math.hypot(PICK[b][0] - x, PICK[b][1] - y)); const i = left.shift(); A.items.push(i); [x, y] = PICK[i]; }
    }
    if (!A.items.length) { A.done = true; return endAct(); }
    const i = A.items[0], [px, py, node] = PICK[i];
    goPoint(px, py, node, 'pick' + i);
    if (st.path.length) return;
    st.dir = 'down'; A.pick = (A.pick || 0) + dt;
    st.pose = A.pick < 0.9 ? 'floor' : 'stand';
    if (A.pick > 0.5) st.picked.add(i);
    if (A.pick > 1.2) { A.items.shift(); A.pick = 0; }
  }
  // (at a meal or a chore that takes as long as it takes (view.task: what, and how far on by the clock). A meal: of their own making,
  // something from the fridge first; then sat at the table till it's eaten, the telly on if they put it on. The washing-up: at the sink,
  // the pile going down a plate at a time. Tidying: round what they'll see to, nearest first: down for each, and away with it to where it
  // goes, then on to the next as the clock comes round to it; behind, they catch up at once.)
  const AWAY = { shirt: 'bedMake', sock: 'bathroom', book: 'shelf', mug: 'kitchen', paper: 'kitchen', crisps: 'kitchen' };
  function taskStep(dt) {
    const V = st.view, T = V.task || { kind: V.activity === 'eating' ? 'eating' : 'chore' }, key = T.kind + (T.what || '');
    if (!st.task || st.task.key !== key) {
      if (st.task) endTask();
      if (st.act) endAct(); st.errand = null; st.wait = 0;
      const K = st.task = { key, fridge: T.kind === 'eating' && T.own ? 2.5 : 0, at: 0, stage: 'go', pick: 0, put: 0, carry: null, items: [] };
      if (T.kind === 'eating') st.pendingEmote = T.own ? ['e_munch', 'Making {themself} something to eat.'] : ['e_munch', 'Eating.'];
      else st.pendingEmote = ['e_sweat', T.what === 'tidy' ? 'Tidying up.' : 'Washing up.'];
      if (T.what === 'tidy') {
        // (the ones they'll see to: the last of what's lying about, as the world has it, in the order they'll go round them)
        const n0 = Math.min(MESS_N, T.n0 || 0), left = [];
        for (let i = n0 - 1; i >= Math.max(0, n0 - (T.goal || 0)); i--) left.push(i);
        st.picked.clear(); st.hold.mess = n0;
        let x = st.x, y = st.y;
        while (left.length) { left.sort((a, b) => Math.hypot(PICK[a][0] - x, PICK[a][1] - y) - Math.hypot(PICK[b][0] - x, PICK[b][1] - y)); const i = left.shift(); K.items.push(i); [x, y] = PICK[i]; }
      }
    }
    const K = st.task;
    if (T.kind === 'eating') {
      // (their own: from the fridge, then at the hob till it's cooked; then sat down to it)
      if (K.fridge > 0 && T.cooking) { goTo('fridge'); if (placed('fridge')) K.fridge -= dt; return; }
      if (T.cooking) { if (!K.hob) { K.hob = true; st.pendingEmote = ['e_munch', 'Cooking.']; } return goTo('hob'); }
      if (!st.act || st.act.kind !== 'meal') { st.act = { kind: 'meal', spot: 'table', t: 1e9, tv: false, pc: false, prop: null, was: null, chore: null, limit: 1e9, task: true }; if (T.own) st.pendingEmote = ['e_munch', 'Eating.']; }
      st.act.tv = !!T.tv;
      return goTo('table');
    }
    if (T.what === 'dishes') {
      // (the sink as the clock has it: a plate fewer as each is done)
      if (T.n0 != null) st.hold.dishes = Math.max(0, T.n0 - Math.floor((T.done || 0) + 1e-6));
      return goTo('kitchen');
    }
    if (T.what === 'tidy') return tidyTask(dt, T);
    return goTo('kitchen');
  }
  function tidyTask(dt, T) {
    const K = st.task, done = Math.floor((T.done || 0) + 1e-6);
    // (more than one behind the clock: what's done, done at once)
    if (done > K.at + 1 || (done > K.at && K.stage === 'wait')) {
      for (let j = 0; j < Math.min(done, K.items.length); j++) st.picked.add(K.items[j]);
      K.at = done; K.stage = 'go'; K.carry = null; K.pick = 0; K.put = 0;
    }
    if (K.at >= K.items.length) { K.carry = null; return; }
    const i = K.items[K.at], [px, py, node] = PICK[i], thing = MESS[i][0];
    if (K.stage === 'go') { goPoint(px, py, node, 'pick' + i); if (!st.path.length) { K.stage = 'pick'; K.pick = 0; } return; }
    if (K.stage === 'pick') {
      st.dir = 'down'; K.pick += dt; st.pose = K.pick < 0.9 ? 'floor' : 'stand';
      if (K.pick > 0.5 && !st.picked.has(i)) { st.picked.add(i); K.carry = thing; }
      if (K.pick > 1.2) { K.stage = 'carry'; K.put = 0; }
      return;
    }
    if (K.stage === 'carry') {
      const to = AWAY[thing] || 'kitchen'; goTo(to);
      if (placed(to)) { K.put += dt; if (K.put > 0.6) { K.carry = null; K.stage = 'wait'; } }
    }
  }
  function endTask() {
    st.task = null;
    if (st.act && st.act.task) st.act = null;
    delete st.hold.mess; delete st.hold.dishes; st.picked.clear(); st.wait = 2;
  }
  // (tidying with you: the screen goes to black, and comes back on a tidy room, them on the rug)
  function fade() { st.fade = { t: 0, mid: false }; }
  function keep(thing, on) { if (on === false) { delete st.hold[thing]; if (thing === 'mess') st.picked.clear(); } else if (st.hold[thing] == null && st.drawn[thing] != null) st.hold[thing] = st.drawn[thing]; }
  function update(dt, view) {
    st.view = view || {}; st.t += dt; st.sparkle += dt; if (st.swatT > 0) st.swatT -= dt;
    if (st.fade) {
      const F = st.fade; F.t += dt;
      if (!F.mid && F.t >= 0.7) {
        F.mid = true; delete st.hold.mess; st.picked.clear(); if (st.act && st.act.chore === 'mess') st.act = null;
        const R = SPOTS.rug; st.spot = 'rug'; st.path = []; st.x = R.x; st.y = R.y; st.pose = 'stand'; st.dir = 'down'; st.wait = 4;
      }
      if (F.t >= 1.7) { st.fade = null; emote('e_sparkle', 1.8, 'All tidy, together.'); }
    }
    // (the book: taken down, put back, or left by the bed, while you watch: they go and do it, and it shows where it was till they have)
    const V0 = st.view, bk = V0.book ? V0.book.at : 'shelf';
    if (st.lastBook !== undefined && bk !== st.lastBook && !V0.scene && !V0.gone && V0.activity !== 'asleep' && V0.activity !== 'poorly') {
      const was = st.lastBookObj;
      st.errand = { spot: bk === 'reading' ? (st.lastBook === 'bedside' ? 'bedside' : 'shelf') : bk === 'bedside' ? 'bedside' : 'shelf', t: 1.2, show: was };
    }
    st.lastBook = bk; st.lastBookObj = V0.book ? { slot: V0.book.slot, at: V0.book.at } : null;
    // (the sandbox's clock paused: they hold still where they are, mid-step or not, till time runs again)
    if (!st.view.paused) { behave(dt); move(dt); }
    st.blink -= dt; if (st.blink < -4 - Math.random() * 3) st.blink = 0.14;
    if (st.emote && !st.emote.held) { st.emote.t -= dt; if (st.emote.t <= 0) { st.lastEmote = { why: st.emote.why, until: st.t + AFTER }; st.emote = null; } }
    // (now and then, how they feel shows)
    if (!st.emote && !st.path.length && !st.outside && Math.random() < dt / 9) {
      const V = st.view, coin = Math.random() < 0.5;
      const where = V.illUp ? 'on the sofa' : 'in bed';
      if (V.activity === 'poorly' && V.doing) emote(coin ? 'e_sick' : 'e_dots', 2, coin ? `Poorly, ${where}.` : V.doing === 'tv' ? (V.illUp ? 'Watching the telly under a blanket.' : 'Watching the telly from bed.') : `Reading ${where}, to pass the time.`);
      else if (V.activity === 'poorly') emote(coin ? 'e_sick' : 'e_cloud', 2, coin ? `Poorly, ${where}.` : V.illUp ? 'On the mend, and glad to be up.' : 'Fed up of being ill.');
      else if (V.tuckWait) emote(coin ? 'e_dots' : 'e_heart', 1.8, 'In bed, waiting for you to say goodnight.');
      else if (V.sulking) emote('e_cloud', 2.2, 'Sulking: {they} want{s} you to notice.');
      else if (V.sore && st.pose === 'sit') emote('e_ouch', 1.2, 'Still sore from {their} spanking, sitting down. Some cream would ease it.');
      else if (V.headache && Math.random() < 0.5) emote('e_cloud', 1.8, 'A headache.');
      else if (V.owed && Math.random() < 0.25) emote('e_sweat', 1.8, 'A spanking still owed, once {theyve} healed.');
      else if (V.activity === 'corner') { /* (in the corner, what they're up to shows on them, not in a thought) */ }
      else if (V.activity === 'lines') emote(coin ? 'e_dots' : 'e_sweat', 1.8, coin ? 'Working through {their} lines.' : '{Their} hand’s getting tired.');
      else if (V.activity === 'eating' && st.spot === 'table') emote('e_munch', 1.6, 'Eating.');
      else if (V.activity === 'eating' && st.spot === 'hob') emote('e_munch', 1.6, 'Cooking.');
      else if (V.activity === 'chore' && !st.path.length && Math.random() < 0.5) emote('e_sweat', 1.6, V.task && V.task.what === 'tidy' ? 'Tidying up.' : 'Washing up.');
      else if (V.mood != null && V.mood < 0.25) emote(coin ? 'e_dots' : 'e_cloud', 1.8, LOW[V.low] || 'Feeling low.');
      else if (V.doing && DO_EMOTES[V.doing] && !st.errand && Math.random() < 0.45) { const E = Object.entries(DO_EMOTES[V.doing]), [n, why] = E[Math.floor(Math.random() * E.length)]; emote(n, 1.6, why); }
      else if (V.feeling === 'warm' && Math.random() < 0.3) emote('e_heart', 1.6, 'Fond of you.');
      else if (V.feeling === 'hurt' && Math.random() < 0.25) emote('e_cloud', 1.6, 'Still hurt by how you’ve treated {them}.');
      else if (V.feeling === 'guarded' && Math.random() < 0.3) emote('e_dots', 1.6, 'Keeping {their} distance from you.');
    }
  }
  // (long enough to catch: three and a half seconds at least; five for one that comes of something happening, whose meaning shows by
  // itself (R.told). Gone, it can still be read for a while by tapping where it was.)
  const AFTER = 15;
  function emote(name, secs, why, told) {
    const d = Math.max(told ? 5 : 3.5, secs || 1.6);
    st.emote = { name, t: d, max: d, why: why || MEANING[name] || '', told: !!told }; st.lastEmote = null;
  }
  // (a thought that came of something happening, once it's up where it can be seen: what it means, and where, once)
  function told() { const E = st.emote, B = st.emoteBox; if (!E || !E.told || !B || !E.why) return null; E.told = false; return { why: E.why, x: B[0] + B[2] / 2, y: B[1] + TOP }; }
  // (held up while you read what it means; let go, it fades as it would have, but not before a moment more)
  function hold(on) { if (st.emote) { st.emote.held = !!on; if (!on) st.emote.t = Math.max(st.emote.t, 0.6); } }
  // (a bit of care, played out: where it happens, for how long, and what they think of it)
  const ACTS = { meal: ['table', 24, 'e_munch', 'Eating.'], snack: ['front', 6, 'e_munch', 'Having a snack.'], treat: ['front', 6, 'e_heart', 'Pleased with the treat.'],
    bath: ['bathroom', 22, 'e_note', 'Enjoying the bath.'], wash: ['bathroom', 12, 'e_note', 'Having a wash.'],
    fend: ['fridge', 8, 'e_munch', 'Making {themself} something to eat.'], talk: ['front', 8, 'e_dots', 'Talking with you.'], praise: ['front', 5, 'e_sparkle', 'Glowing from your praise.'],
    cuddle: ['front', 7, 'e_heart', 'Happy in your arms.'], play: ['rugSit', 22, 'e_note', 'Having fun with you.'], tidy: ['rug', 12, 'e_sweat', 'Tidying up.'],
    makeBed: ['bedMake', 6, 'e_sweat', 'Making the bed.'], washUp: ['kitchen', 8, 'e_sweat', 'Washing up.'], water: ['plant', 3, 'e_note', 'Watering the plant.'],
    call: ['phone', 9, 'e_dots', 'Paging you.'], glass: ['front', 4, 'e_sparkle', 'A glass of water.'] };
  // (o.tv: a meal with the telly on, against the rule)
  const CHORE_OF = { makeBed: 'bed', washUp: 'dishes', water: 'plant', tidy: 'mess' };
  // (talking, praise, a cuddle, a snack or a treat: where they are, sitting or standing, no need to come over. Walking, they stop where they
  // are; out of sight in the bathroom, they come out to the front.)
  const HERE = { talk: 1, praise: 1, cuddle: 1, snack: 1, treat: 1, glass: 1 };
  function here() {
    if (st.spot === 'bathroom' || st.x > BATH.x - 12) return 'front';
    if (st.path.length) { st.path = []; st.spot = 'here'; st.pose = 'stand'; st.dir = 'down'; }
    return st.spot;
  }
  function act(kind, secs, o) {
    const a = ACTS[kind], O = o || {}; if (!a) return;
    const spot = SPOTS[O.at] ? O.at : HERE[kind] ? here() : a[0], chore = CHORE_OF[kind] || null;
    if (st.act && st.act.chore && st.act.chore !== chore) endAct();
    if (chore) keep(chore);
    st.act = { kind, spot, t: secs || a[1], tv: !!O.tv, pc: !!O.pc, prop: BITS[O.prop] ? O.prop : null, was: (st.view && st.view.doing) || null, chore, limit: 90 };
    if (st.spot === spot && !st.path.length) emote(a[2], 2, a[3]); else st.pendingEmote = [a[2], a[3]];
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
    const shown = st.errand ? st.errand.show : V.book, calling = !!(st.act && st.act.kind === 'call' && placed('phone')) && !V.scene && !V.gone;
    // (in bed, it's their bed as it is under them: made. A chore they're on their way to see to is drawn as it was, till they've done it.)
    const Hd = st.hold, inBed = V.activity === 'asleep' || (V.activity === 'poorly' && !V.illUp);
    const bed = Hd.bed != null ? Hd.bed : inBed ? 'made' : V.bed || 'made', plant = Hd.plant != null ? Hd.plant : V.plant || 'fine';
    const messN = Hd.mess != null ? Hd.mess : messShown(V.mess), dishes = Hd.dishes != null ? Hd.dishes : V.dishes || 0;
    st.drawn = { bed: inBed ? (V.bed || 'made') : bed, plant, mess: messN, dishes };
    const key = (V.moved ? 'm' : '') + (shown ? shown.slot + shown.at : '') + (calling ? 'c' : '') + bed + plant;
    if (built !== key) { built = key; Pix.toCanvas(build(!!V.moved, shown, calling, bed, plant), W, H, bgCanvas); }
    // (the room drawn in its own coordinates, its 0 TOP pixels down the canvas; anything the canvas's size drawn from -TOP)
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(bgCanvas, 0, 0); g.setTransform(1, 0, 0, 1, 0, TOP);
    // the sky in the window
    const m = V.localMin || 720, [s1, s2] = sky(m);
    g.fillStyle = s2; g.fillRect(61, -1, 13, 13); g.fillRect(76, -1, 13, 13); g.fillStyle = s1; g.fillRect(61, 14, 13, 13); g.fillRect(76, 14, 13, 13);
    if (m < 300 || m >= 1290) { g.fillStyle = '#f8f0c8'; g.fillRect(82, 2, 3, 3); g.fillRect(65, 4, 1, 1); g.fillRect(70, 17, 1, 1); g.fillRect(86, 20, 1, 1); }
    // the calendar on the top door: a sheet with a red band, the days across, a dot each, today's column marked underneath
    if (V.cal) {
      const [x, y] = CAL_AT, rows = V.cal.rows;
      g.fillStyle = '#c8c0b0'; g.fillRect(x + 1, y + 1, 15, 17); g.fillStyle = '#f8f2e2'; g.fillRect(x, y, 15, 17); g.fillStyle = '#c84040'; g.fillRect(x, y, 15, 3);
      g.fillStyle = '#3a3a42'; g.fillRect(x + 4, y - 1, 1, 2); g.fillRect(x + 10, y - 1, 1, 2);
      rows.forEach((row, j) => row.forEach((m, i) => { g.fillStyle = m ? CAL_COL[m] || '#9a9a9a' : '#e4dccb'; g.fillRect(x + 1 + 2 * i, y + 5 + 2 * j, 1, 1); }));
      if (V.cal.today >= 0) { g.fillStyle = '#3a2228'; g.fillRect(x + 1 + 2 * V.cal.today, y + 15, 1, 1); }
    }
    // their drawings on the fridge, each held up by a magnet: a scrap of paper, the colours it's mostly
    (V.fridge || []).forEach(([c1, c2], i) => {
      const [x, y] = FRIDGE_AT[i]; g.fillStyle = '#c8c0b0'; g.fillRect(x + 1, y + 1, 6, 7); g.fillStyle = '#f4ecd8'; g.fillRect(x, y, 6, 7);
      g.fillStyle = c1; g.fillRect(x + 1, y + 2, 3, 3); g.fillRect(x + 2, y + 1, 2, 1); g.fillStyle = c2; g.fillRect(x + 2, y + 5, 3, 1); g.fillRect(x + 4, y + 3, 1, 2);
      g.fillStyle = '#d04040'; g.fillRect(x + 2, y - 1, 2, 2);
    });
    // the clock's hands
    const hr = (m / 60) % 12, a1 = hr / 12 * Math.PI * 2 - Math.PI / 2, a2 = (m % 60) / 60 * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = '#3a2228'; for (let r = 0; r <= 3; r += 0.5) g.fillRect(Math.round(30 + Math.cos(a1) * r - 0.5), Math.round(1 + Math.sin(a1) * r - 0.5), 1, 1);
    for (let r = 0; r <= 4.5; r += 0.5) g.fillRect(Math.round(30 + Math.cos(a2) * r - 0.5), Math.round(1 + Math.sin(a2) * r - 0.5), 1, 1);
    // what's lying about
    for (let i = 0; i < messN; i++) { if (st.picked.has(i)) continue; const [k, x, y] = MESS[i]; g.drawImage(bitCanvas(k), x, y); }
    // (poorly: the box of tissues by the bed, and the used ones, piling up till someone clears them)
    if (V.mug) g.drawImage(bitCanvas('mug'), MUG_AT[0], MUG_AT[1]);
    if (V.ill || V.tissues) { if (V.ill) g.drawImage(bitCanvas('tissues'), 45, 73); for (let i = 0; i < Math.min(V.tissues || 0, TISSUE_AT.length); i++) g.drawImage(bitCanvas('tissue'), TISSUE_AT[i][0], TISSUE_AT[i][1]); }
    const ev = (V.evidence || []).filter(e => !e.found);
    const has = k => ev.some(e => e.kind === k);
    st.lateTelly = has('lateTelly'); st.lateGame = has('lateGame');
    sink(dishes || (has('chore') && Hd.dishes == null ? 1 : 0));
    // (cooking: a pan on the hob, steaming)
    if (V.task && V.task.cooking) {
      // (on the right-hand ring, clear of them stood at it)
      g.drawImage(bitCanvas('pan'), 160, 34);
      for (let i = 0; i < 4; i++) { const f = (st.t * 0.45 + i / 4) % 1; g.fillStyle = `rgba(255,255,255,${(0.95 * (1 - f)).toFixed(3)})`; g.fillRect(Math.round(161 + (i % 3) + Math.sin(st.t * 2 + i * 2)), Math.round(33 - f * 14), 1, 2); }
    }
    // (a blanket on the sofa's arm: drawn with the arm)
    const onSofa = (V.activity === 'upLate' && (!V.doing || (V.doing && DO_AT[V.doing] && DO_AT[V.doing](V.doingAt) === 'sofa'))) || (V.activity === 'poorly' && V.illUp);
    const blanket = has('lateTelly') || onSofa;
    if (has('wrapper')) g.drawImage(bitCanvas('wrapper'), 32, 197);
    if (has('remote')) g.drawImage(bitCanvas('remote'), 20, 142);
    // the sub, and the furniture, in depth order: behind whatever's in front of their feet (in a chair, that's the table, or the desk)
    let drawn = false;
    const arm = [ARM_AT(!!V.moved), arms[V.moved ? 1 : 0], () => { if (blanket) g.drawImage(bitCanvas('blanket'), 22, 171); }];
    for (const [y, c, screen] of props.concat(V.tvBed ? tvBed : tvAt, [arm]).sort((a, b) => a[0] - b[0])) { if (!drawn && st.y < y) { sub(); drawn = true; } g.drawImage(c, 0, -TOP); if (screen) screen(); }
    if (!drawn) sub();
    if (calling) handset();
    if (V.activity === 'lines') g.drawImage(bitCanvas('lines'), 80, 85);
    if (st.act && st.act.kind === 'meal' && placed('table')) g.drawImage(bitCanvas('plate'), 80, 87);
    if (st.act && st.act.kind === 'play' && placed('rugSit')) g.drawImage(bitCanvas('cards'), 60, 160);
    if (st.act && st.act.prop && placed('table')) { const T = Object.values(ON_TABLE).find(x => x[0] === st.act.prop) || [st.act.prop, 86, 85]; g.drawImage(bitCanvas(T[0]), T[1], T[2]); }
    // (at the table, at something of their own; or left there, up late)
    const OT = ON_TABLE[V.doing];
    if (OT && placed('table') && free(V) && !st.act && !st.errand) g.drawImage(bitCanvas(OT[0]), OT[1], OT[2]);
    for (const k in LEFT_ON_TABLE) if (has(k) && !(OT && V.doing === LEFT_ON_TABLE[k] && placed('table'))) { const L = ON_TABLE[LEFT_ON_TABLE[k]]; g.drawImage(bitCanvas(L[0]), L[1], L[2]); }
    // (on the table and the desk, so over them: a cold mug, the joystick)
    if (has('lateBook')) g.drawImage(bitCanvas('mug'), 110, 82);
    if (has('joystick')) g.drawImage(bitCanvas('joystick'), 175, 129);
    // (their water bottle, home with them: as full as it is, or untouched if it's been left that way; lunch's crisp packet, the biscuits)
    if (V.bottle != null && V.activity !== 'out' && !V.gone) g.drawImage(bitCanvas(has('fullBottle') || V.bottle > 0.66 ? 'bottle2' : V.bottle > 0.2 ? 'bottle1' : 'bottle0'), BOTTLE_AT[0], BOTTLE_AT[1]);
    if (has('crisps')) g.drawImage(bitCanvas('packet'), 100, 86);
    if (has('snacks')) g.drawImage(bitCanvas('snacks'), 90, 83);
    if (has('handheld') && V.activity !== 'asleep') g.drawImage(bitCanvas('handheld'), 26, 43);
    // (a book, open in their hands)
    if (V.doing === 'reading' && V.book && !st.errand && !st.act && !V.sulking && (V.activity === 'idle' || V.activity === 'upLate' || (V.activity === 'poorly' && V.illUp))) {
      const at = DO_AT.reading(V.doingAt), o = HOLD[at];
      if (o && placed(at)) g.drawImage(bitCanvas('open' + SHELF[V.book.slot][4]), Math.round(st.x + o[0] * st.hx) - 3, Math.round(st.y + o[1]));
    }
    // (the bath run, or a wash: steam from the bathroom)
    if (st.act && (st.act.kind === 'bath' || st.act.kind === 'wash') && placed('bathroom')) steam();
    // light, and the screens
    light(m); screens(m);
    if (st.fade) { const t = st.fade.t, a = t < 0.7 ? t / 0.7 : t < 1.1 ? 1 : Math.max(0, 1 - (t - 1.1) / 0.6); g.fillStyle = `rgba(10,6,12,${a.toFixed(3)})`; g.fillRect(0, -TOP, W, H); }
    // a glint on what's been left behind, now and then, so it can be found
    const phase = st.sparkle % 3.2;
    if (phase < 0.5) for (const e of ev) { const at = EVIDENCE_AT[e.kind]; if (!at) continue; const I = Icons.canvas('e_sparkle'); g.globalAlpha = phase < 0.25 ? 1 : 0.5; g.drawImage(I, at[0] - 2, at[1] - 5); g.globalAlpha = 1; }
    // the emote over their head (and where it is, to be tapped)
    st.emoteBox = null; st.headBox = null;
    const awakeInBed = (V.activity === 'poorly' && !V.illUp) || !!V.tuckWait || !!V.readingInBed;
    if (!V.gone && !V.scene && !st.outside && ((st.spot !== 'bed' && V.activity !== 'asleep') || awakeInBed)) {
      // (out of sight in the bathroom: their thought comes out of the doorway; in bed, over the pillow)
      // (in bed, as they're drawn: by what they're doing, even before the room's caught up with where they are, as in the sandbox paused)
      const away = st.x > BATH.x, bedded = st.spot === 'bed' || (V.activity === 'poorly' && !V.illUp) || (V.activity === 'asleep' && !st.outside);
      const ex = bedded ? 18 : away ? BATH.x - 12 : st.x - 5, ey = bedded ? 18 : away ? BATH.y0 - 24 : st.y - lift() - (st.pose === 'sit' ? 58 : st.pose === 'floor' ? 48 : 66);
      // (where a thought would be: tapped there just after one's gone, it can still be read)
      st.headBox = [Math.round(ex) - 1, Math.round(ey) - 2, 12, 12];
      if (st.emote) {
      const I = Icons.canvas(st.emote.name); if (I) { const bob = st.emote.held ? 0 : Math.round(Math.sin(st.t * 6) * 0.6), x = Math.round(ex), y = Math.round(ey + bob);
        g.fillStyle = '#fbf6ec'; g.fillRect(x - 1, y - 1, I.width + 4, I.height + 2); g.fillRect(x, y - 2, I.width + 2, I.height + 4); g.fillStyle = '#3a2228';
        g.fillRect(x - 1, y - 2, 1, 1); g.drawImage(I, x + 1, y);
        st.emoteBox = [x - 1, y - 2, I.width + 4, I.height + 4]; }
      }
    }
  }
  function sub() {
    const V = st.view; if (V.gone || V.scene || !st.look || st.outside) return;
    const eyes = st.blink > 0 ? 'closed' : 'open';
    // (in bed: asleep, the zeds over them; awake, reading, sat up with the book; poorly, sat up; waiting to be tucked in, lying awake; up in
    // the night with their handheld, lying awake, the game's glow under the covers: js/ui/room.js's screens)
    if (V.activity === 'asleep' || (V.activity === 'poorly' && !V.illUp)) {
      const up = V.readingInBed || V.activity === 'poorly', awake = up || V.tuckWait || V.nightOwl || V.handheld;
      if (up) { g.drawImage(fig('front', false, 'sit', 0, eyes, false), 0, 8, Avatar.W, 30, 11, 29, Avatar.W, 30); g.drawImage(coversSit, 0, -TOP); }
      else { const c = fig('front', false, 'stand', 0, awake ? eyes : 'closed', false); g.drawImage(c, Avatar.HEAD.x - 1, Avatar.HEAD.y, 20, 16, 15, 36, 20, 16); g.drawImage(coversLie, 0, -TOP); }
      if (V.readingInBed) g.drawImage(bitCanvas('open' + SHELF[V.book ? V.book.slot : 0][4]), 21, 52);
      else if (!awake && Math.floor(st.t * 1.2) % 3 !== 0) { const z = Icons.canvas('e_zzz'); g.drawImage(z, 36, 36 - Math.round((st.t * 3) % 6)); }
      return;
    }
    // (sat sideways, on a chair or the sofa: side on)
    let frame = st.pose === 'walk' ? Math.floor(st.walkT * 7) % 4 : 0, pose = st.pose, sway = 0;
    const flip = st.hx < 0, facing = st.dir === 'up' ? 'back' : st.pose === 'sit' && (st.dir === 'right' || st.dir === 'left') ? 'side' : 'front';
    // (in the corner: hands on their head, and bare if they're to be; what they're up to shows on them: shifting their weight from foot to
    // foot, hands slipped to their shoulders, a look back over their shoulder, a hand rubbing their seat; relaxed while you weren't watching,
    // hands down, or sat on the floor. Paused, they hold as they are)
    const K = V.corner && st.spot === 'corner' && !st.path.length && facing === 'back' ? V.corner : null;
    let X = null;
    if (K) {
      const tt = V.paused ? 0 : st.t;
      X = { bare: K.bare, arms: K.relaxed ? null : K.act === 'hands' ? 'nape' : K.act === 'rub' ? 'rub' : 'head', peek: !K.relaxed && K.act === 'peek' };
      if (K.relaxed && K.act === 'sat') { pose = 'floor'; X.bare = null; }
      if (!K.relaxed && K.act === 'fidget') { pose = 'walk'; frame = Math.floor(tt * 2.5) % 2 ? 1 : 3; sway = frame === 1 ? 1 : 0; }
      if (!K.relaxed && K.act === 'rub') frame = Math.floor(tt * 6) % 2;
    }
    const c = fig(facing, flip, pose, frame, eyes, V.blush, X);
    const hop = st.swatT > 0.22 && facing === 'back' ? 1 : 0, x = Math.round(st.x - Avatar.AX) + sway, y = Math.round(st.y - c.ay) - hop;
    // (through the bathroom doorway, the wall hides them: nothing of them past its line)
    const through = st.spot === 'bathroom' || st.x > 180; if (through) { g.save(); g.beginPath(); g.rect(0, -TOP, BATH.x, H); g.clip(); }
    sprite(c, x, y);
    // (tidying: what they've picked up, in their hands, on the way to where it goes)
    if (st.task && st.task.carry && st.pose !== 'floor') g.drawImage(bitCanvas(st.task.carry), Math.round(st.x + st.hx * 4 - 3), Math.round(st.y - 26 - lift()));
    // (a playful swat: your hand, in from your side, on their seat a moment; a tick of movement either side as it lands)
    if (st.swatT > 0 && facing === 'back') {
      const sx = Math.round(st.x) + 1, sy = y + SEAT_ROW + (st.body === 'm' ? 2 : 0);
      g.fillStyle = '#6a7a9a'; g.fillRect(sx + 1, sy + 4, 4, 5); g.fillStyle = '#5a6a8a'; g.fillRect(sx + 1, sy + 3, 4, 1);
      g.fillStyle = yourSkin; g.fillRect(sx, sy - 1, 5, 4); g.fillRect(sx + 1, sy - 2, 3, 1); g.fillStyle = yourShade; g.fillRect(sx, sy + 2, 5, 1);
      if (st.swatT > 0.25) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(sx - 3, sy - 1, 2, 1); g.fillRect(sx - 3, sy + 1, 2, 1); g.fillRect(sx + 6, sy - 1, 2, 1); g.fillRect(sx + 6, sy + 1, 2, 1); }
    }
    if (through) g.restore();
    if (st.pendingEmote && !st.path.length) { emote(st.pendingEmote[0], 2, st.pendingEmote[1]); st.pendingEmote = null; }
  }
  function sprite(c, x, y) {
    // (a shadow at their feet)
    g.fillStyle = 'rgba(60,30,20,0.25)'; g.fillRect(Math.round(st.x) - 7, Math.round(st.y) - 1, 14, 2); g.fillRect(Math.round(st.x) - 5, Math.round(st.y) + 1, 10, 1);
    g.drawImage(c, x, y);
  }
  // (the bathroom in use: steam, drifting out of the doorway and up)
  function steam() {
    for (let i = 0; i < 6; i++) {
      const f = (st.t * 0.3 + i / 6) % 1, x = BATH.x - 4 - f * 22 + Math.sin(st.t * 1.5 + i * 2) * 1.5, y = BATH.y0 + 6 + (i % 3) * 5 - f * 14;
      g.fillStyle = `rgba(255,255,255,${(0.95 * (1 - f) * Math.min(1, f * 6)).toFixed(3)})`; g.fillRect(Math.round(x), Math.round(y), 3, 2); g.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1);
    }
  }
  // (the handset at their ear, and its cord, coiled, down to the phone on the wall)
  function handset() {
    const hx = Math.round(st.x - Avatar.AX) + Avatar.HEAD.x + Avatar.HEAD.w - 2, hy = Math.round(st.y - Avatar.AY - lift()) + Avatar.HEAD.y + 7;
    g.drawImage(bitCanvas('handset'), hx, hy);
    const x0 = hx + 1, y0 = hy + 7, x1 = 103, y1 = 29, n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) * 1.3));
    g.fillStyle = '#a8946a';
    // (a coil, hanging in a curve)
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 6; g.fillRect(Math.round(x + (i % 2 ? 0.6 : -0.6)), Math.round(y), 1, 1); }
  }
  // (the washing-up, a meal's worth at a time: plates piling up in the sink, a mug; more than five, the pile over the top and a pan on the hob)
  function sink(n) {
    if (!n) return;
    for (let i = 0; i < Math.min(n, 6); i++) g.drawImage(bitCanvas('dish'), 141 + (i % 2), 39 - 2 * i);
    if (n >= 3) g.drawImage(bitCanvas('mug'), 146, 36);
    if (n >= 6) g.drawImage(bitCanvas('pan'), 156, 34);
    if (n >= 8) g.drawImage(bitCanvas('mug'), 150, 33);
  }
  // (the telly's on: they're watching it, up late or not, or poorly, from bed, or it's on through a meal; the computer, while they play)
  const free = V => V.activity === 'idle' || V.activity === 'upLate' || V.activity === 'working';
  function tvOn() {
    const V = st.view;
    if (V.tvBed) return (V.activity === 'poorly' && V.doing === 'tv') || !!V.tvOn;
    return placed('sofa') && ((V.doing === 'tv' && free(V)) || (V.activity === 'upLate' && !V.doing)) || (V.activity === 'poorly' && V.doing === 'tv') || !!V.tvOn || !!(st.act && st.act.tv && placed(st.act.spot));
  }
  function pcOn() { const V = st.view; return (V.doing === 'games' || V.doing === 'work') && placed('desk') && free(V) || !!(st.act && st.act.pc && placed(st.act.spot)); }
  function darkScreen(S, col, glint) { g.fillStyle = col; g.fillRect(S.x, S.y, S.w, S.h); if (glint) { g.fillStyle = glint; g.fillRect(S.x + 1, S.y + 2, 1, 6); } }
  // (the light in the room: daylight; the room's lights in the evening; and in bed, the lights out, with only the lamp, if they're awake;
  // up late at the telly or a game, the lights out too, and the screen the only light; up late with a book, or at the table, the lights on)
  function light(m) {
    const V = st.view, h = m / 60, night = h < 6 || h >= 22.5, evening = h >= 18 && !night, day = !night && !evening;
    const inBed = V.activity === 'asleep', awake = !!V.readingInBed || !!V.tuckWait, late = V.activity === 'upLate' && !day && !LIT.includes(V.doing);
    if (inBed || late) {
      // (lights out: by day, only dimmer, the curtains drawn; after dark, dark, but for the moon through the window, and the lamp)
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = day ? 'rgba(150,140,170,0.45)' : 'rgba(34,42,100,0.74)'; g.fillRect(0, -TOP, W, H);
      g.globalCompositeOperation = 'lighter';
      if (!day) { g.fillStyle = 'rgba(60,80,140,0.10)'; g.beginPath(); g.moveTo(61, 64); g.lineTo(89, 64); g.lineTo(100, 108); g.lineTo(66, 108); g.closePath(); g.fill(); }
      if (inBed && awake) lamp(day ? 0.5 : 1.4);
      g.globalCompositeOperation = 'source-over';
      return;
    }
    if (day) {
      g.globalAlpha = 0.12; g.fillStyle = '#fff6d8';
      g.beginPath(); g.moveTo(61, 64); g.lineTo(89, 64); g.lineTo(104, 112); g.lineTo(70, 112); g.closePath(); g.fill(); g.globalAlpha = 1; return;
    }
    // (up, after dark: the room's lights on, and the lamp)
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = night ? 'rgba(96,92,150,0.36)' : 'rgba(150,130,170,0.22)'; g.fillRect(0, -TOP, W, H);
    g.globalCompositeOperation = 'lighter'; lamp(0.6); g.globalCompositeOperation = 'source-over';
  }
  // (the bedside lamp's glow, close round it: the shade lit, the pillow and the wall beside it warm)
  function lamp(k) {
    for (let r = 34; r > 0; r -= 5) { g.fillStyle = `rgba(120,78,28,${(0.085 * k).toFixed(3)})`; g.beginPath(); g.arc(44, 43, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = `rgba(255,214,140,${(0.55 * k).toFixed(3)})`; g.beginPath(); g.moveTo(44, 41); g.lineTo(53, 41); g.lineTo(51, 33); g.lineTo(46, 33); g.closePath(); g.fill();
  }
  // (the telly, on while they watch it; the monitor, while they play: the screen's edge lit, and its light thrown toward them. Lit, it
  // shines through the dark, so it's drawn after the light; it's only ever on while they're sat at it, never with them in front of it. Off,
  // it's dark glass, drawn with the set, in its place among the furniture.)
  function screens(m) {
    const V = st.view, h = m / 60, dark = h < 6.5 || h >= 18, k = V.activity === 'upLate' && dark && !LIT.includes(V.doing) ? 1.9 : dark ? 1 : 0.5;
    const glow = (S, col, y1, y2, x0, a) => {
      g.fillStyle = col; g.fillRect(S.x, S.y, S.w, S.h);
      g.globalCompositeOperation = 'lighter';
      const grd = g.createLinearGradient(S.x, 0, x0, 0); grd.addColorStop(0, hexA(col, a * k)); grd.addColorStop(1, hexA(col, 0));
      g.fillStyle = grd; g.beginPath(); g.moveTo(S.x, S.y); g.lineTo(x0, y1); g.lineTo(x0, y2); g.lineTo(S.x, S.y + S.h); g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-over';
    };
    const tvCol = TV_GLOW[Math.floor(st.t * 1.7 + Math.sin(st.t * 5) * 0.6 + 8) % TV_GLOW.length];
    if (tvOn() && V.tvBed) {
      // (at the foot of the bed: the screen's rim, past the cabinet's top, and its light thrown up the bed to them)
      g.fillStyle = tvCol; g.fillRect(18, 90, 14, 1);
      g.globalCompositeOperation = 'lighter';
      const grd = g.createLinearGradient(0, 90, 0, 38); grd.addColorStop(0, hexA(tvCol, 0.3 * k)); grd.addColorStop(1, hexA(tvCol, 0));
      g.fillStyle = grd; g.beginPath(); g.moveTo(17, 90); g.lineTo(33, 90); g.lineTo(42, 38); g.lineTo(8, 38); g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-over';
    } else if (tvOn()) glow(TV, tvCol, 116, 194, 28, 0.28);
    if (pcOn()) { const G = st.view.doing === 'work' ? WORK_GLOW : GAME_GLOW; glow(MONITOR, G[Math.floor(st.t * (st.view.doing === 'work' ? 0.5 : 4)) % G.length], 94, 138, 142, 0.3); }
    // (up in the night with their handheld game, under the covers: a little screen at their chin, its light on their face and the covers)
    if ((V.nightOwl || V.handheld) && V.activity === 'asleep' && !st.outside && !V.gone && !V.scene) {
      const col = HANDHELD[Math.floor(st.t * 2.5) % HANDHELD.length];
      g.globalCompositeOperation = 'lighter';
      const grd = g.createRadialGradient(25, 52, 1, 25, 48, 16); grd.addColorStop(0, hexA(col, 0.5)); grd.addColorStop(1, hexA(col, 0));
      g.fillStyle = grd; g.fillRect(8, 34, 34, 28);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = col; g.fillRect(22, 51, 6, 3); g.fillStyle = '#e8ffe0'; g.fillRect(23, 52, 2, 1);
    }
  }
  // (what's under a tap, at the canvas's pixels: the evidence, or the sub)
  function hit(px, cy) {
    const py = cy - TOP;
    // (the thought over their head, with room round it for a finger)
    const B = st.emoteBox, pad = 8, inside = b => b && px > b[0] - pad && px < b[0] + b[2] + pad && py > b[1] - pad && py < b[1] + b[3] + pad;
    if (st.emote && inside(B)) return { kind: 'emote', why: st.emote.why, x: B[0] + B[2] / 2, y: B[1] + TOP };
    const L = st.lastEmote, H = st.headBox;
    if (!st.emote && L && L.why && st.t < L.until && inside(H)) return { kind: 'emote', why: `Just now: ${L.why}`, x: H[0] + H[2] / 2, y: H[1] + TOP, past: true };
    // (what's been left behind; a chore's own evidence is found by tapping the chore)
    for (const e of (st.view.evidence || []).filter(x => !x.found)) {
      const at = EVIDENCE_AT[e.kind]; if (!at || THING_OF[e.kind]) continue;
      if (Math.abs(px - at[0] - 3) < 10 && Math.abs(py - at[1] - 3) < 10) return { kind: 'evidence', id: e.id };
    }
    if ((st.spot === 'bed' || (st.view.activity === 'poorly' && !st.view.illUp) || st.view.activity === 'asleep') && px > 8 && px < 44 && py > 36 && py < 96) return { kind: 'sub' };
    // (a mug on the bedside table)
    if (st.view.mug && Math.abs(px - MUG_AT[0] - 3) < 6 && Math.abs(py - MUG_AT[1] - 2) < 6) return { kind: 'thing', id: 'mug' };
    // (their water bottle, on the table)
    if (st.view.bottle != null && st.view.activity !== 'out') { const [x0, y0, x1, y1] = BOTTLE_HIT; if (px >= x0 && px < x1 && py >= y0 && py < y1) return { kind: 'thing', id: 'bottle' }; }
    // (the telly, brought round to the foot of the bed)
    if (st.view.tvBed) { const [x0, y0, x1, y1] = TV_BED; if (px >= x0 && px < x1 && py >= y0 && py < y1) return { kind: 'thing', id: 'tv' }; }
    // (their seat or legs, while they stand with their back to you: a playful swat. Their head, their body or a thought is an ordinary tap;
    // and whether it's a swat at all is the engine's to say (World.swat): in the corner, say, it's an ordinary tap)
    if (!st.outside && st.dir === 'up' && (st.pose === 'stand' || st.pose === 'walk') && Math.abs(px - st.x) < 7 && py >= st.y - SEAT_UP - (st.body === 'm' ? 4 : 0) && py < st.y + 2) return { kind: 'swat' };
    if (!st.outside && Math.abs(px - st.x) < 11 && py > st.y - 56 - lift() && py < st.y + 2) return { kind: 'sub' };
    // (the chores: the mess where it's lying, the bed, the plant, the sink)
    const shown = st.drawn.mess != null ? st.drawn.mess : messShown(st.view.mess);
    for (let i = 0; i < shown; i++) { if (st.picked.has(i)) continue; const [, x, y] = MESS[i]; if (Math.abs(px - x - 3) < 8 && Math.abs(py - y - 3) < 8) return { kind: 'thing', id: 'mess' }; }
    if ((st.view.evidence || []).some(e => !e.found && THING_OF[e.kind] === 'mess')) { const [x, y] = EVIDENCE_AT.mess; if (Math.abs(px - x - 3) < 10 && Math.abs(py - y - 3) < 10) return { kind: 'thing', id: 'mess' }; }
    if (st.view.book && st.view.book.at === 'bedside') { const [x0, y0, x1, y1] = BEDSIDE_BOOK; if (px >= x0 && px < x1 && py >= y0 && py < y1) return { kind: 'thing', id: 'book' }; }
    // (the used tissues, or their box)
    { const n = Math.min(st.view.tissues || 0, TISSUE_AT.length), [bx0, by0, bx1, by1] = TISSUE_BOX;
      if (n || st.view.ill) { if (px >= bx0 && px < bx1 && py >= by0 && py < by1) return { kind: 'thing', id: 'tissues' }; for (let i = 0; i < n; i++) if (Math.abs(px - TISSUE_AT[i][0] - 2) < 6 && Math.abs(py - TISSUE_AT[i][1] - 1) < 6) return { kind: 'thing', id: 'tissues' }; } }
    for (const [id, [x0, y0, x1, y1]] of Object.entries(THINGS)) if (px >= x0 && px < x1 && py >= y0 && py < y1) return { kind: 'thing', id };
    return null;
  }
  return { set, update, draw, hit, act, emote: (n, s, w) => emote(n, s, w, true), told, hold, keep, fade, st, goTo, W, H, TOP, swat: () => { st.swatT = 0.4; } };
}

// (your hand, at a playful swat: in your skin tone, from your page)
let yourSkin = '#d9a982', yourShade = '#b8876a';
function youSkin(c) {
  if (!c || !/^#[0-9a-f]{6}$/i.test(c)) return;
  const n = parseInt(c.slice(1), 16), d = v => Math.round(v * 0.82).toString(16).padStart(2, '0');
  yourSkin = c; yourShade = '#' + d(n >> 16) + d((n >> 8) & 255) + d(n & 255);
}
const api = { create, youSkin, SPOTS, NODES, EDGES, route, W, H, TOP, EVIDENCE_AT, THING_OF, MESS, PICK };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.RoomView = api;
})(typeof window !== 'undefined' ? window : globalThis);
