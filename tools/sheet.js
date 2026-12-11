// Subbi: draws the art headless into a PNG to look at: node tools/sheet.js portraits|scenes|avatars [out.png]
const fs = require('fs'), Png = require('./png.js'), Pix = require('../js/ui/pix.js'), Figure = require('../js/ui/figure.js');
const what = process.argv[2] || 'avatars', out = process.argv[3] || `.scratch/${what}.png`;
const bg = [236, 222, 196];
function sheet(cells, cw, ch, cols, k) {
  const rows = Math.ceil(cells.length / cols), W = cols * cw, H = rows * ch, img = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { img[i * 4] = bg[0]; img[i * 4 + 1] = bg[1]; img[i * 4 + 2] = bg[2]; img[i * 4 + 3] = 255; }
  cells.forEach((c, i) => Png.blit(img, W, c.data, c.w, c.h, (i % cols) * cw + Math.floor((cw - c.w) / 2), Math.floor(i / cols) * ch + Math.floor((ch - c.h) / 2)));
  const S = Png.scale(img, W, H, k); return Png.encode(S.data, S.w, S.h);
}
const looks = [
  { body: 'f', look: {} },
  { body: 'm', look: { hairStyle: 'short', hair: Figure.HAIRS[0], skin: Figure.SKIN[5], top: '#c85a5a', bottoms: '#3a3a3e' } },
  { body: 'f', look: { hairStyle: 'bob', hair: Figure.HAIRS[6], skin: Figure.SKIN[0], top: '#7aa85a', bottomsStyle: 'skirt', bottoms: '#5a4a42', topStyle: 'long' } },
  { body: 'm', look: { hairStyle: 'ponytail', hair: Figure.HAIRS[4], skin: Figure.SKIN[3], top: '#e8e2d6', bottomsStyle: 'shorts', bottoms: '#4a8a7a' } },
];
let cells = [], cols, cw, ch, k;
if (what === 'avatars') {
  const Avatar = require('../js/ui/avatar.js');
  for (const { body, look } of looks) for (const [facing, pose, frame, flip] of [['front', 'stand', 0], ['front', 'walk', 1], ['front', 'walk', 3], ['front', 'sit', 0], ['front', 'floor', 0], ['back', 'stand', 0], ['back', 'walk', 1], ['back', 'walk', 3], ['front', 'stand', 0, true], ['back', 'stand', 0, true]])
    cells.push(Avatar.draw(look, { body, facing, pose, frame, flip, blush: frame === 0 && pose === 'sit' }));
  cols = 10; cw = 32; ch = 62; k = 5;
} else if (what === 'scenes') {
  const Scene = require('../js/ui/scene.js');
  const mk = { cheekR: 0.5, cheekL: 0.35, sitspotR: 0.7, sitspotL: 0.5, thighsR: 0.3, thighsL: 0.1 };
  const states = [
    { clothes: { top: 'down', bottoms: 'up', under: 'up' }, face: 'defiant', t: 0 },
    { clothes: { top: 'down', bottoms: 'down', under: 'up' }, face: 'wince', swing: { phase: 'hold', t: 0.1 }, t: 0.4, squirm: 0.3 },
    { clothes: { top: 'up', bottoms: 'down', under: 'down' }, face: 'crying', marks: mk, swing: { phase: 'contact', t: 0.05 }, squirm: 0.9, fight: 0.8, t: 1.1, blush: 1 },
    { clothes: { top: 'down', bottoms: 'down', under: 'down' }, face: 'teary', marks: mk, covering: true, glancing: true, t: 2, squirm: 0.5, implement: 'hairbrush', swing: { phase: 'strike', t: 0.05 } },
    { clothes: { top: 'down', bottoms: 'down', under: 'down' }, face: 'gritted', marks: mk, pinned: true, t: 2.4, squirm: 0.7, fight: 1, implement: 'hairbrush', swing: { phase: 'lift', t: 0.3 } },
    { clothes: { top: 'down', bottoms: 'down', under: 'down' }, face: 'shy', marks: mk, soothe: true, t: 3, squirm: 0.05, fight: 0.1 },
  ];
  states.push({ clothes: { top: 'down', bottoms: 'up', under: 'up' }, face: 'calm', soothe: true, t: 1 });
  states.push({ clothes: { top: 'up', bottoms: 'down', under: 'down' }, marks: { cheekR: 0.9, cheekL: 0.8, sitspotR: 0.95, sitspotL: 0.85, thighsR: 0.5, thighsL: 0.4 }, swing: { phase: 'hold', t: 0.1, side: 'L' }, area: 'cheek', squirm: 1, fight: 1, t: 0.3 });
  for (const [i, s] of states.entries()) { const L = looks[i % 4]; cells.push(Scene.frame(L.look, L.body, s)); }
  cols = 4; cw = 196; ch = 164; k = 2;
} else {
  for (const { body, look } of looks.slice(0, 2)) for (const expr of Object.keys(Figure.EXPR)) cells.push(Figure.portrait(look, { body, expr }));
  for (const { body, look } of looks.slice(2)) for (const expr of ['neutral', 'happy', 'crying', 'defiant']) cells.push(Figure.portrait(look, { body, expr }));
  cols = 10; cw = 52; ch = 52; k = 4;
}
fs.mkdirSync(require('path').dirname(out), { recursive: true });
fs.writeFileSync(out, sheet(cells, cw, ch, cols, k)); console.log(out);
