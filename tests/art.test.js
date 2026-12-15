// The art, headless: the pixel renderer (js/ui/pix.js), the room avatar (js/ui/avatar.js), the close-up across your knee (js/ui/scene.js) and
// the portraits (js/ui/figure.js). They draw into plain RGBA buffers, so they can be checked without a browser.
const test = require('node:test'), assert = require('node:assert/strict');
globalThis.window = globalThis;
const Pix = require('../js/ui/pix.js'), Figure = require('../js/ui/figure.js'), Avatar = require('../js/ui/avatar.js'), Scene = require('../js/ui/scene.js');
const Sub = require('../js/sub.js');
const opaque = img => { let n = 0; for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 0) n++; return n; };
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 4) if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) n++; return n; };
const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;

test('a material’s ramp: outline darkest, then shade, base, light; its own options don’t bend the colours', () => {
  const m = Pix.mat('#5a8ac8', { z: 3, outline: true, shade: 1, light: true });
  const R = m.ramp; assert.ok(lum(R.o) < lum(R.d) && lum(R.d) < lum(R.b) && lum(R.b) < lum(R.l), 'o < d < b < l');
  const plain = Pix.ramp('#5a8ac8'); assert.deepEqual(R, plain, 'the material’s shade/outline/light flags are not ramp numbers');
  assert.ok(lum(R.o) < 0.5 * lum(R.b), 'the outline is properly dark');
});

test('the avatar: every look, body, facing and pose draws, a woman’s the frame’s size and a man’s taller, anchored at the feet', () => {
  const looks = [{}, { hairStyle: 'short', bottomsStyle: 'shorts' }, { hairStyle: 'bob', bottomsStyle: 'skirt', topStyle: 'long' }, { hairStyle: 'ponytail' }];
  for (const look of looks) for (const body of ['f', 'm']) for (const facing of ['front', 'back']) for (const pose of ['stand', 'walk', 'sit', 'floor']) for (const frame of [0, 1, 3]) {
    const A = Avatar.draw(look, { body, facing, pose, frame });
    assert.equal(A.w, Avatar.W); assert.equal(A.h, Avatar.H + Avatar.tall(body, pose)); assert.equal(A.data.length, A.w * A.h * 4);
    assert.equal(A.h - A.ay, Avatar.H - Avatar.AY, 'the feet the same way from the bottom');
    assert.ok(opaque(A) > 250, `${body} ${facing} ${pose} ${frame} draws a figure`);
  }
  const a = Avatar.draw({}, { body: 'f' }), f = Avatar.draw({}, { body: 'f', flip: true });
  assert.equal(opaque(a), opaque(f), 'flipped, it’s the same figure'); assert.equal(f.ax, Avatar.W - Avatar.AX);
  assert.ok(diff(Avatar.draw({}, {}), Avatar.draw({}, { facing: 'back' })) > 40, 'the back differs from the front');
  assert.ok(diff(Avatar.draw({ top: '#c85a5a' }, {}), Avatar.draw({ top: '#5a8ac8' }, {})) > 40, 'the top’s colour shows');
});

test('the avatar: Habbo’s big head and short legs, but an adult’s proportions: about 3½ heads, never chibi', () => {
  for (const body of ['f', 'm']) {
    const A = Avatar.draw({ hairStyle: 'short' }, { body });
    const at = (x, y) => A.data[(y * A.w + x) * 4 + 3] > 0;
    let top = -1, bottom = -1;
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) if (at(x, y)) { if (top < 0) top = y; bottom = y; }
    const height = bottom - top + 1, heads = height / 15;      // (the head's 15 rows, from js/ui/avatar.js)
    assert.ok(heads >= 3.3 && heads <= 4, `${body}: ${heads.toFixed(2)} heads`);
    // (to the room's scale, 3 cm a pixel, the door 1.9 m: a woman 1.5–1.6 m, a man 1.7–1.8 m)
    const m = height * 0.03;
    assert.ok(body === 'f' ? m >= 1.5 && m <= 1.6 : m >= 1.7 && m <= 1.8, `${body}: ${m.toFixed(2)} m`);
    // (shoulders nearly as broad as the head, arms included broader: an adult's build, not a toddler's)
    const row = y => { let n = 0; for (let x = 0; x < A.w; x++) if (at(x, y)) n++; return n; };
    assert.ok(row(Avatar.HEAD.y + 22) >= 17, `${body}: shoulders and arms ${row(Avatar.HEAD.y + 22)} wide`);
  }
});

test('the close-up: draws every state; clothes, marks, the hairbrush and the swing all show', () => {
  const base = { t: 0, swing: null, area: 'sitspot', implement: 'hand', clothes: { top: 'down', bottoms: 'up', under: 'up' }, marks: {}, squirm: 0, fight: 1, hits: 0 };
  const F = s => Scene.frame({}, 'f', Object.assign({}, base, s));
  const a = F({});
  assert.equal(a.w, Scene.W); assert.equal(a.h, Scene.H); assert.equal(opaque(a), Scene.W * Scene.H, 'the whole view is drawn');
  assert.ok(diff(a, F({ clothes: { top: 'down', bottoms: 'down', under: 'up' } })) > 300, 'bottoms lowered');
  assert.ok(diff(F({ clothes: { top: 'down', bottoms: 'down', under: 'up' } }), F({ clothes: { top: 'down', bottoms: 'down', under: 'down' } })) > 200, 'underwear lowered');
  const bare = { clothes: { top: 'down', bottoms: 'down', under: 'down' } };
  assert.ok(diff(F(bare), F(Object.assign({ marks: { sitspotR: 0.8, sitspotL: 0.8, cheekR: 0.6, cheekL: 0.6 } }, bare))) > 100, 'marks show on bare skin');
  assert.ok(diff(a, F({ implement: 'hairbrush' })) > 50, 'the hairbrush, not the hand');
  assert.ok(diff(a, F({ implement: 'spoon' })) > 50 && diff(F({ implement: 'hairbrush' }), F({ implement: 'spoon' })) > 30, 'the wooden spoon, not the hand or the brush');
  assert.ok(diff(a, F({ swing: { phase: 'lift', t: 0.3, side: 'R' } })) > 50, 'the hand raised');
  for (const ph of ['lift', 'hold', 'strike', 'contact', 'rise', 'back']) for (const implement of ['hand', 'hairbrush', 'spoon']) F({ swing: { phase: ph, t: 0.05, side: 'L' }, implement });
  F({ covering: true }); F({ pinned: true }); F({ soothe: true, t: 1.2 }); F({ squirm: 1, fight: 0.4, t: 2 });
  for (const bottomsStyle of ['trousers', 'shorts', 'skirt']) for (const body of ['f', 'm']) for (const C of [base.clothes, { top: 'down', bottoms: 'down', under: 'down' }])
    assert.ok(opaque(Scene.frame({ bottomsStyle }, body, Object.assign({}, base, { clothes: C }))) > 0);
});

test('the portraits: every expression draws at 48 by 48', () => {
  for (const expr of Object.keys(Figure.EXPR)) for (const body of ['f', 'm']) {
    const P = Figure.portrait({}, { body, expr });
    assert.equal(P.w, 48); assert.equal(P.h, 48); assert.ok(opaque(P) > 1000, expr);
  }
});

test('a look from outside is cleaned: unknown styles and colours that aren’t colours fall back to the default', () => {
  const L = Sub.look({ hairStyle: 'mohawk', topStyle: 'long', skin: 'red', hair: '#123456', extra: 'x', bottoms: 'url(javascript:1)' });
  assert.equal(L.hairStyle, Sub.LOOK.hairStyle); assert.equal(L.topStyle, 'long'); assert.equal(L.skin, Sub.LOOK.skin); assert.equal(L.hair, '#123456');
  assert.equal(L.bottoms, Sub.LOOK.bottoms); assert.ok(!('extra' in L));
});

test('the room: every spot can be reached, no path walks through the furniture or stops level with the telly, and the way across goes in front of it', () => {
  require('../js/ui/icons.js'); const Room = require('../js/ui/room.js'), { SPOTS, NODES, EDGES, route } = Room;
  // (where the furniture stands on the floor: where feet can't go, unless it's where they're headed, the sofa or a chair)
  const SOLID = { bed: [8, 50, 42, 104], bedside: [44, 59, 58, 72], kitchen: [132, 42, 188, 76], table: [63, 102, 136, 122], tv: [84, 145, 104, 168],
    desk: [165, 130, 189, 164], deskChair: [146, 140, 162, 154], sofa: [4, 126, 32, 192], plant: [170, 188, 186, 202] };
  const inside = ([x, y], [x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1;
  // (a figure across the telly is in front of it, feet nearer than its front edge, or behind it, feet further back than the unit: never level
  // with it, where it would be drawn behind the set while beside it. The figure reaches 11 pixels either side of its feet.)
  const TV = SOLID.tv, half = 11, FRONT = 169;
  const across = ([x]) => x + half > TV[0] && x - half < TV[2];
  const levelWithTV = p => across(p) && p[1] >= TV[1] && p[1] < FRONT;
  const walk = (pts, allowed) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      for (let k = 0; k <= n; k++) {
        const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
        for (const [name, r] of Object.entries(SOLID)) if (!allowed.includes(name)) assert.ok(!inside(p, r), `through the ${name} at ${p.map(Math.round)}`);
        assert.ok(!levelWithTV(p), `level with the telly at ${p.map(Math.round)}`);
      }
    }
  };
  for (const [a, b] of EDGES) walk([NODES[a], NODES[b]], []);
  for (const [name, S] of Object.entries(SPOTS)) {
    const at = [S.x, S.y], own = Object.keys(SOLID).filter(k => inside(at, SOLID[k]));
    for (const from of Object.keys(NODES)) {
      const path = route(from, S.node); assert.equal(path[path.length - 1], S.node, `${name} from ${from}`);
      walk([NODES[S.node]].concat(S.via ? [S.via] : [], [at]), own);
    }
  }
  // (from the sofa to the right of the room, the shortest way is in front of the telly; to the desk from the rug, behind it)
  const pts = path => path.map(k => NODES[k]);
  assert.deepEqual(route('sofa', 'low'), ['sofa', 'near', 'fore', 'low']); assert.ok(pts(route('sofa', 'low')).some(p => across(p) && p[1] >= FRONT));
  assert.deepEqual(route('rug', 'desk'), ['rug', 'aisle', 'desk']);
  // (the mess and what's left behind: on the floor, not in the furniture)
  for (const [, x, y] of Room.MESS) for (const [name, r] of Object.entries(SOLID)) if (name !== 'table') assert.ok(!inside([x + 3, y + 3], r), `mess in the ${name}`);
  // (and each thing lying about can be walked to, to pick it up: from its node, clear of the furniture, stopping beside it)
  assert.equal(Room.PICK.length, Room.MESS.length);
  Room.PICK.forEach(([x, y, node], i) => {
    const [, mx, my] = Room.MESS[i]; assert.ok(Math.hypot(x - mx - 3, y - my - 3) < 10, `next to the mess, ${i}`);
    assert.ok(NODES[node], node); walk([NODES[node], [x, y]], []);
  });
});
