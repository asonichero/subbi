// Subbi: their drawings, as they drew them: pencil and crayon on a sheet of paper, 40 by 48 pixels. Each is drawn from its record
// (js/world.js): what it's of, how good it came out, and the part they weren't sure of. The same record always comes out the same.
// The better they've got at it, the steadier the lines, the more of it coloured (and inside the lines), and some shading. Rough, the lines
// wander, the colour's scribbled over the edges and leaves gaps, and the part they weren't sure of has been rubbed out and gone over.
// Still on the go, it's outlined, with only some of the colour in.
//
//   Drawing.paint(canvas, d, { progress? }) (d: { subject, part, q, seed }; progress 0–1)
//   · Drawing.W, Drawing.H · Drawing.SUBJECTS (their names) · Drawing.swatch(d) → [the colour it's mostly, a second] (the fridge's thumbnails)
(function (root) {
'use strict';
const W = 40, H = 48;
const PAPER = '#f4ecd8', PENCIL = '#4a4038', RUBBED = '#c8bea8';
// (a little generator of its own, from the drawing's seed: the same drawing, every time)
function gen(seed) { let x = (seed >>> 0) || 0x9e3779b9; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
// (shapes: what's inside them)
const inEllipse = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const inRect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const inPoly = pts => (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi) c = !c; } return c; };

function paint(cv, d, o) {
  o = o || {};
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const R = gen(d.seed), q = Math.max(0, Math.min(1, d.q == null ? 0.5 : d.q)), progress = o.progress == null ? 1 : Math.max(0.15, Math.min(1, o.progress));
  const wob = q > 0.78 ? 0 : q > 0.45 ? 1 : 2;
  const px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  // (a pencil line: steady, or wandering off and back, the rougher they are)
  const line = (x0, y0, x1, y1, c) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); let dx = 0, dy = 0;
    for (let i = 0; i <= n; i++) {
      if (wob && i % 3 === 0) { dx = Math.max(-wob, Math.min(wob, dx + Math.round((R() - 0.5) * 1.6))); dy = Math.max(-wob, Math.min(wob, dy + Math.round((R() - 0.5) * 1.6))); }
      px(x0 + (x1 - x0) * i / n + dx * 0.6, y0 + (y1 - y0) * i / n + dy * 0.6, c || PENCIL);
    }
  };
  const outline = (pts, c, open) => { for (let i = 0; i < pts.length - (open ? 1 : 0); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; line(a[0], a[1], b[0], b[1], c); } };
  const ring = (cx, cy, rx, ry, c) => { const n = Math.max(10, Math.round((rx + ry) * 2.2)), pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([cx + Math.cos(a) * rx - 0.5, cy + Math.sin(a) * ry - 0.5]); } outline(pts, c); };
  // (crayon: coloured in, with gaps, over the edges the rougher it is; shaded on the far side once they're good)
  const fill = (inside, box, col) => {
    const cover = (0.5 + 0.48 * q) * (0.35 + 0.65 * progress), over = (1 - q) * 0.4, dark = shade(col, 0.78);
    const [x0, y0, x1, y1] = box;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      const inn = inside(x, y);
      if (inn ? R() < cover : (R() < over * 0.5 && (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)))) {
        px(x, y, q > 0.7 && inn && x > x0 + (x1 - x0) * 0.66 ? dark : col);
      }
    }
  };
  const ellipse = (cx, cy, rx, ry, col, edge) => { fill(inEllipse(cx, cy, rx, ry), [Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry)], col); if (edge !== false) ring(cx, cy, rx, ry, edge || PENCIL); };
  const rect = (x0, y0, x1, y1, col, edge) => { if (col) fill(inRect(x0, y0, x1, y1), [x0, y0, x1, y1], col); if (edge !== false) outline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], edge || PENCIL); };
  const poly = (pts, col, edge) => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); if (col) fill(inPoly(pts), [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], col); if (edge !== false) outline(pts, edge || PENCIL); };
  // (the part they weren't sure of: rubbed out underneath, and gone over again on top)
  const parts = SUBJECTS[d.subject] ? SUBJECTS[d.subject].parts : {}, sore = parts[d.part];
  if (sore) { const [x0, y0, x1, y1] = sore; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (R() < 0.18 + 0.35 * (1 - q)) px(x, y, RUBBED); }
  (SUBJECTS[d.subject] || SUBJECTS.plant).draw({ line, outline, ring, ellipse, rect, poly, px, R, q, seed: d.seed });
  if (sore && q < 0.85) { const [x0, y0, x1, y1] = sore; for (let i = 0; i < 2 + Math.round(3 * (1 - q)); i++) line(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), shade(PENCIL, 1.5)); }
  // (their mark in the corner, once they're good enough to sign it)
  if (q > 0.6 && progress >= 1) { line(31, 44, 33, 43); line(33, 43, 35, 45); line(35, 45, 37, 43); }
}

// ── What they draw ──
// (each: its name, as said ("the plant"), its parts, by where they are on the paper, and how it's drawn)
const SUBJECTS = {
  plant: { thing: 'the plant', parts: { 'the leaves': [7, 4, 33, 30], 'the pot': [10, 30, 30, 45] }, swatch: ['#5a9a48', '#c8643c'],
    draw({ line, ellipse, poly }) {
      line(20, 32, 20, 12, '#3a6a2a'); line(20, 24, 14, 20, '#3a6a2a'); line(20, 20, 26, 16, '#3a6a2a'); line(20, 27, 25, 26, '#3a6a2a');
      for (const [x, y, rx, ry] of [[13, 19, 5, 3], [27, 15, 5, 3], [16, 10, 4, 3], [26, 25, 5, 3], [20, 8, 3, 4]]) ellipse(x, y, rx, ry, '#5a9a48');
      poly([[11, 32], [29, 32], [26, 44], [14, 44]], '#c8643c'); line(12, 34, 28, 34, '#7a3a20');
    } },
  window: { thing: 'the window', parts: { 'the curtains': [2, 3, 38, 42], 'the stars': [8, 7, 32, 21] }, swatch: ['#2a3a6a', '#c04a4a'],
    draw({ rect, line, px, ellipse, poly, R }) {
      rect(8, 7, 32, 35, '#2a3a6a'); line(20, 7, 20, 35); line(8, 21, 32, 21);
      for (let i = 0; i < 7; i++) px(10 + R() * 20, 9 + R() * 10, '#e8d060');
      ellipse(27, 12, 2.6, 2.6, '#f0e8b0');
      poly([[4, 4], [11, 4], [10, 40], [3, 41]], '#c04a4a'); poly([[29, 4], [36, 4], [37, 41], [30, 40]], '#c04a4a');
      rect(6, 36, 34, 38, '#8a5a3a');
    } },
  cat: { thing: 'a cat', parts: { 'its paws': [9, 36, 30, 45], 'the tail': [27, 14, 38, 34] }, swatch: ['#d88a3a', '#4a4038'],
    draw({ ellipse, poly, line, px }) {
      line(30, 32, 33, 26, '#a85a20'); line(33, 26, 35, 18, '#a85a20'); line(31, 32, 34, 26, '#a85a20');
      ellipse(21, 32, 10, 7, '#d88a3a'); ellipse(13, 22, 6, 5.5, '#d88a3a');
      poly([[8, 19], [9, 12], [13, 17]], '#d88a3a'); poly([[14, 17], [18, 12], [18, 19]], '#d88a3a');
      px(11, 21, '#2a2a2a'); px(15, 21, '#2a2a2a'); px(13, 23, '#c85a6a');
      ellipse(14, 40, 3, 2, '#d88a3a'); ellipse(25, 40, 3, 2, '#d88a3a');
    } },
  telly: { thing: 'the telly', parts: { 'the aerial': [10, 3, 30, 16], 'the screen': [12, 18, 28, 33] }, swatch: ['#7a7a80', '#5a8ac8'],
    draw({ rect, line, px }) {
      line(20, 16, 13, 5); line(20, 16, 27, 6);
      rect(9, 16, 31, 35, '#7a7a80'); rect(12, 19, 27, 32, '#5a8ac8'); px(14, 21, '#d8e8f8'); px(15, 21, '#d8e8f8');
      rect(7, 36, 33, 44, '#8a5a3a');
    } },
  flowers: { thing: 'some flowers', parts: { 'the petals': [5, 4, 35, 24], 'the vase': [12, 29, 28, 46] }, swatch: ['#d85a7a', '#5a7ac8'],
    draw({ line, ellipse, px }) {
      for (const [x, y] of [[11, 12], [20, 8], [29, 13], [15, 21], [26, 22]]) line(20, 31, x, y, '#3a6a2a');
      const cols = ['#d85a7a', '#e8c040', '#c85ad8', '#e87a4a', '#d85a7a'];
      [[11, 12], [20, 8], [29, 13], [15, 21], [26, 22]].forEach(([x, y], i) => { ellipse(x, y, 3.2, 3.2, cols[i]); px(x, y, '#f0e080'); });
      ellipse(20, 38, 7, 8, '#5a7ac8');
    } },
  house: { thing: 'a house by the sea', parts: { 'the waves': [1, 34, 39, 47], 'the roof': [6, 9, 30, 23] }, swatch: ['#4a7ac8', '#b04a3a'],
    draw({ rect, poly, line, ellipse, R }) {
      ellipse(33, 8, 4, 4, '#e8c040');
      rect(2, 37, 38, 46, '#4a7ac8', false);
      for (let y = 37; y < 47; y += 3) for (let x = 1; x < 39; x += 5) { line(x, y, x + 2, y - 1, '#2a4a8a'); line(x + 2, y - 1, x + 4, y, '#2a4a8a'); }
      rect(10, 23, 26, 36, '#e8d8b0'); poly([[7, 23], [18, 12], [29, 23]], '#b04a3a');
      rect(16, 29, 19, 36, '#6a4a2a'); rect(21, 26, 24, 29, '#8ab8d8');
    } },
};
const swatch = d => (SUBJECTS[d.subject] || SUBJECTS.plant).swatch;
const api = { paint, swatch, W, H, SUBJECTS: Object.keys(SUBJECTS), THING: Object.fromEntries(Object.entries(SUBJECTS).map(([k, v]) => [k, v.thing])), PARTS: Object.fromEntries(Object.entries(SUBJECTS).map(([k, v]) => [k, Object.keys(v.parts)])) };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Drawing = api;
})(typeof window !== 'undefined' ? window : globalThis);
