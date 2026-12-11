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

test('the avatar: every look, body, facing and pose draws, the same size, anchored at the feet', () => {
  const looks = [{}, { hairStyle: 'short', bottomsStyle: 'shorts' }, { hairStyle: 'bob', bottomsStyle: 'skirt', topStyle: 'long' }, { hairStyle: 'ponytail' }];
  for (const look of looks) for (const body of ['f', 'm']) for (const facing of ['front', 'back']) for (const pose of ['stand', 'walk', 'sit', 'floor']) for (const frame of [0, 1, 3]) {
    const A = Avatar.draw(look, { body, facing, pose, frame });
    assert.equal(A.w, Avatar.W); assert.equal(A.h, Avatar.H); assert.equal(A.data.length, A.w * A.h * 4);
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
  assert.ok(diff(a, F({ swing: { phase: 'lift', t: 0.3, side: 'R' } })) > 50, 'the hand raised');
  for (const ph of ['lift', 'hold', 'strike', 'contact', 'rise', 'back']) for (const implement of ['hand', 'hairbrush']) F({ swing: { phase: ph, t: 0.05, side: 'L' }, implement });
  F({ covering: true }); F({ pinned: true }); F({ glancing: true }); F({ soothe: true, t: 1.2 }); F({ squirm: 1, fight: 0.4, t: 2 });
  for (const bottomsStyle of ['trousers', 'shorts', 'skirt']) for (const body of ['f', 'm']) for (const C of [base.clothes, { top: 'up', bottoms: 'down', under: 'down' }])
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
