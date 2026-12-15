// Subbi: the jigsaw, at the table (js/puzzle.js plays it). Their face along the top; the frame, four by four, one piece in; the pile of
// pieces under it, each cut with its knobs and notches. Yours: tap a piece, then where it goes in the frame (it only goes in where it
// belongs). Theirs, after a beat: the piece they pick lifts, sometimes tried in the wrong place first, then in. A piece hidden: brazen,
// it's lifted off the pile in plain view and taken, with a grin; subtle, it's gone from the pile on a turn they put another in. Hands!
// until you put your next piece in: caught, it's back on the pile. Stop ends it where it is.
//
//   PuzzleView.open({ game, look, body, name, say(key) → line, progress(result) }) → Promise<result> (Puzzle.result, and the picture)
//   PuzzleView.stop() · PuzzleView.active · PuzzleView.picture(name, { gap }) → canvas (the whole picture, or with a piece out)
(function (root) {
'use strict';
const { Puzzle, Figure, Pix, Icons } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const W = 64, P = 16, M = 3, INK = '#3a2228', BOARD = '#c8a878', SEAM = '#b08e62';

// ── The pictures: 64×64, each part different enough to tell where it goes ──
function paintPicture(g, name) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disc = (cx, cy, r, c) => { g.fillStyle = c; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) g.fillRect(x, y, 1, 1); };
  const cloud = (x, y) => { disc(x, y, 3, '#fbf6ec'); disc(x + 4, y - 1, 4, '#fbf6ec'); disc(x + 8, y, 3, '#fbf6ec'); R(x - 2, y + 1, 13, 2, '#fbf6ec'); };
  const bird = (x, y) => { R(x, y, 1, 1, INK); R(x + 1, y + 1, 1, 1, INK); R(x + 2, y, 1, 1, INK); R(x + 3, y + 1, 1, 1, INK); R(x + 4, y, 1, 1, INK); };
  if (name === 'lighthouse') {
    R(0, 0, 64, 12, '#7ab8e8'); R(0, 12, 64, 12, '#9acaf0'); R(0, 24, 64, 12, '#bcdcf4');
    disc(52, 9, 5, '#f8e070'); cloud(4, 8); cloud(34, 20); bird(38, 10); bird(44, 14);
    R(0, 36, 64, 28, '#3a78b8'); R(0, 50, 64, 14, '#2a5a98');
    for (let y = 38; y < 64; y += 4) for (let x = (y * 7) % 9; x < 64; x += 11) R(x, y, 4, 1, '#6aa8e0');
    // (the rock, and the lighthouse on it: red and white, its lamp lit)
    disc(20, 46, 11, '#7a6a5a'); R(6, 46, 30, 6, '#7a6a5a'); disc(15, 42, 4, '#9a8a78'); R(6, 51, 30, 2, '#5a4a3e');
    for (let y = 14; y < 40; y++) { const w = 4 + Math.floor((y - 14) / 7); R(21 - w, y, 2 * w, 1, Math.floor((y - 14) / 5) % 2 ? '#f8f0e8' : '#d84a4a'); }
    R(15, 12, 12, 2, INK); R(17, 7, 8, 5, '#f8e070'); R(19, 7, 1, 5, '#fbf6ec'); R(17, 7, 8, 1, INK); R(16, 4, 10, 3, '#d84a4a'); R(19, 2, 4, 2, '#d84a4a'); R(20, 1, 2, 1, INK);
    R(19, 34, 4, 6, INK);
    // (a boat, out at sea)
    R(44, 46, 12, 3, '#a05a30'); R(45, 49, 10, 1, '#6a3a20'); R(49, 36, 1, 10, INK); for (let i = 0; i < 9; i++) R(50, 37 + i, Math.floor(i * 0.6) + 1, 1, '#fbf6ec');
  } else if (name === 'garden') {
    R(0, 0, 64, 30, '#9ad0f0'); cloud(30, 7); cloud(6, 14);
    // (the tree, on the right)
    R(52, 22, 4, 22, '#6a4a30'); disc(54, 16, 9, '#4a9a48'); disc(50, 20, 6, '#3a8a3a'); disc(58, 12, 5, '#5aaa58');
    R(0, 40, 64, 24, '#6ab05a'); R(0, 40, 64, 2, '#5aa04a');
    // (the cottage: thatch, chimney, two windows and a door)
    R(8, 22, 34, 22, '#f0e0c0'); for (let i = 0; i < 12; i++) R(4 + i, 22 - i, 42 - 2 * i, 1, i % 3 ? '#c89a50' : '#a87a38');
    R(32, 6, 5, 8, '#a05a40'); R(31, 5, 7, 2, '#7a3a2a');
    R(11, 27, 8, 7, INK); R(12, 28, 6, 5, '#9ad0f0'); R(14, 28, 1, 5, INK); R(12, 30, 6, 1, INK);
    R(31, 27, 8, 7, INK); R(32, 28, 6, 5, '#9ad0f0'); R(34, 28, 1, 5, INK); R(32, 30, 6, 1, INK);
    R(21, 31, 8, 13, '#7a3a2a'); R(27, 37, 1, 1, '#f0c850');
    // (the path, a fence, flowers)
    for (let y = 44; y < 64; y++) { const w = 4 + Math.floor((y - 44) / 2); R(25 - w, y, 2 * w, 1, '#d8c8a0'); }
    for (let x = 1; x < 64; x += 4) if (x < 14 || x > 36) R(x, 41, 2, 7, '#fbf6ec'); R(0, 43, 14, 1, '#fbf6ec'); R(37, 43, 27, 1, '#fbf6ec');
    const F = ['#d84a4a', '#f08aa0', '#f0c850', '#9a6ac8', '#fbf6ec'];
    for (let i = 0; i < 26; i++) { const x = (i * 23) % 62 + 1, y = 50 + (i * 7) % 13; if (Math.abs(x - 25) < 6 + (y - 44) / 2) continue; R(x, y + 1, 1, 2, '#3a7a3a'); R(x, y, 2, 1, F[i % F.length]); R(x, y - 1, 1, 1, F[(i + 2) % F.length]); }
  } else if (name === 'cat') {
    // (the wall, a window at night, curtains, the cat on the sill, a plant)
    R(0, 0, 64, 64, '#d8b890'); for (let y = 2; y < 64; y += 6) for (let x = (y % 12 ? 3 : 0); x < 64; x += 6) R(x, y, 1, 1, '#c8a478');
    R(9, 5, 46, 42, '#f8f0e0'); R(11, 7, 42, 38, '#2a3a6a'); R(11, 7, 42, 12, '#1e2c58');
    disc(43, 16, 6, '#f0e0a0'); disc(46, 14, 5, '#1e2c58');
    for (const [x, y] of [[15, 10], [24, 14], [33, 9], [19, 22], [50, 28], [28, 25], [40, 32]]) { R(x, y, 1, 1, '#f8f0c0'); }
    R(31, 7, 2, 38, '#f8f0e0'); R(11, 25, 42, 2, '#f8f0e0');
    R(3, 3, 10, 46, '#b04a5a'); R(51, 3, 10, 46, '#b04a5a'); for (let x = 5; x < 12; x += 3) R(x, 3, 1, 46, '#8a3040'); for (let x = 53; x < 60; x += 3) R(x, 3, 1, 46, '#8a3040');
    R(0, 1, 64, 3, '#6a4a30');
    R(6, 45, 52, 4, '#c8a878'); R(6, 49, 52, 1, '#8a6a4a');
    // (the cat: sat on the sill, its back to the room, looking out; its tail over the edge)
    disc(26, 38, 7, '#3a3040'); R(19, 38, 15, 7, '#3a3040'); disc(26, 28, 5, '#3a3040');
    for (let i = 0; i < 3; i++) { R(22 + i, 21 + i, 1, 3 - i, '#3a3040'); R(30 - i, 21 + i, 1, 3 - i, '#3a3040'); }
    R(33, 44, 2, 1, '#3a3040'); R(34, 45, 2, 5, '#3a3040'); R(35, 50, 2, 3, '#3a3040'); R(36, 53, 2, 1, '#3a3040');
    // (the plant)
    R(42, 40, 8, 5, '#c86a3a'); R(41, 39, 10, 2, '#a85a2a'); disc(44, 35, 3, '#4a9a48'); disc(48, 34, 3, '#5aaa58'); R(46, 31, 1, 4, '#3a7a3a');
    R(0, 50, 64, 14, '#a8744a'); for (let x = 0; x < 64; x += 8) R(x, 50, 1, 14, '#8a5a38');
  } else {
    // (a hot-air balloon over the hills)
    R(0, 0, 64, 64, '#8ac8f0'); R(0, 20, 64, 20, '#a8d8f4'); R(0, 40, 64, 24, '#c8e8f8');
    cloud(4, 6); cloud(46, 30); cloud(48, 9); bird(8, 24); bird(14, 28);
    const S = ['#d84a4a', '#f0c850', '#3a78b8', '#f0c850'];
    for (let y = 6; y <= 36; y++) {
      const w = y < 22 ? Math.round(Math.sqrt(Math.max(0, 15 * 15 - (22 - y) ** 2))) : Math.round(15 - (y - 22) * 0.62);
      for (let x = -w; x < w; x++) R(32 + x, y, 1, 1, S[Math.floor((x + 16) / 4) % 4]);
    }
    R(23, 36, 1, 9, INK); R(40, 36, 1, 9, INK); R(28, 36, 1, 9, INK); R(35, 36, 1, 9, INK);
    R(26, 45, 12, 6, '#a07040'); R(26, 45, 12, 1, '#6a4a30'); R(26, 48, 12, 1, '#8a5a30');
    // (the hills, a house and trees)
    for (let x = 0; x < 64; x++) { const h = Math.round(54 + 4 * Math.sin(x / 7) + 2 * Math.sin(x / 3)); R(x, h, 1, 64 - h, '#6ab05a'); const h2 = Math.round(59 + 3 * Math.sin(x / 5 + 2)); R(x, h2, 1, 64 - h2, '#4a9a48'); }
    R(8, 52, 7, 5, '#f0e0c0'); for (let i = 0; i < 4; i++) R(7 + i, 51 - i, 9 - 2 * i, 1, '#d84a4a'); R(11, 54, 2, 3, '#7a3a2a');
    disc(52, 55, 3, '#3a7a3a'); R(52, 57, 1, 3, '#6a4a30'); disc(58, 53, 3, '#3a7a3a'); R(58, 55, 1, 3, '#6a4a30');
  }
}
const cache = {};
function pictureData(name) {
  if (cache[name]) return cache[name];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = W; const g = cv.getContext('2d'); paintPicture(g, name);
  return (cache[name] = { cv, data: g.getImageData(0, 0, W, W).data });
}
// (the whole picture, or with a piece out: for the end, held up)
function picture(name, o) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = W; const g = cv.getContext('2d');
  g.drawImage(pictureData(name).cv, 0, 0);
  if (o && o.gap != null) { const x = (o.gap % 4) * P, y = Math.floor(o.gap / 4) * P; g.fillStyle = BOARD; g.fillRect(x, y, P, P); g.fillStyle = SEAM; g.fillRect(x, y, P, 1); g.fillRect(x, y, 1, P); }
  return cv;
}

// ── A piece: its square of the picture, with a knob out or a notch in on each side that joins another ──
function shape(i, T) {
  const r = Math.floor(i / 4), c = i % 4;
  return { right: c < 3 ? T.h[r][c] : 0, left: c > 0 ? -T.h[r][c - 1] : 0, down: r < 3 ? T.v[r][c] : 0, up: r > 0 ? -T.v[r - 1][c] : 0 };
}
// (a bump 4 across, 3 deep, its far corners off: out from the side, or the same cut in)
function bump(a, d) { return a >= 6 && a < 10 && d >= 0 && d < 3 && !(d === 2 && (a === 6 || a === 9)); }
function inside(x, y, s) {
  const core = x >= 0 && x < P && y >= 0 && y < P;
  if (core) {
    if (s.right < 0 && bump(y, P - 1 - x)) return false; if (s.left < 0 && bump(y, x)) return false;
    if (s.down < 0 && bump(x, P - 1 - y)) return false; if (s.up < 0 && bump(x, y)) return false;
    return true;
  }
  return (s.right > 0 && bump(y, x - P)) || (s.left > 0 && bump(y, -1 - x)) || (s.down > 0 && bump(x, y - P)) || (s.up > 0 && bump(x, -1 - y));
}
function pieceCanvas(name, i, T) {
  const cv = document.createElement('canvas'), S = P + 2 * M; cv.width = S; cv.height = S;
  const g = cv.getContext('2d'), img = g.createImageData(S, S), src = pictureData(name).data, sh = shape(i, T);
  const ox = (i % 4) * P, oy = Math.floor(i / 4) * P;
  for (let y = -M; y < P + M; y++) for (let x = -M; x < P + M; x++) {
    if (!inside(x, y, sh)) continue;
    const edgePx = !inside(x + 1, y, sh) || !inside(x - 1, y, sh) || !inside(x, y + 1, sh) || !inside(x, y - 1, sh);
    const k = ((y + M) * S + (x + M)) * 4;
    if (edgePx) { img.data[k] = 0x3a; img.data[k + 1] = 0x22; img.data[k + 2] = 0x28; img.data[k + 3] = 255; continue; }
    const j = ((oy + y) * W + (ox + x)) * 4; img.data[k] = src[j]; img.data[k + 1] = src[j + 1]; img.data[k + 2] = src[j + 2]; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

let current = null;
function open(o) {
  return new Promise(resolve => {
    const G = Puzzle.create(o.game), say = o.say || (() => ''), name = o.game.picture, T = Puzzle.tabs(o.game.seed);
    const wrap = el('div'); wrap.id = 'puzzleview';
    // the top: their face, how far along, the sound, and stopping
    const top = el('div', 'top'), face = el('canvas', 'face'), who = el('div', 'who'), count = el('div', 'score'), status = el('small', 'status');
    face.width = 48; face.height = 48; who.append(el('b', null, o.name), count, status);
    const snd = btn('', 'ibtn', () => { const Sd = root.Sound; if (Sd) Sd.set(!Sd.on()); sndIcon(); }); snd.dataset.a = 'Sound';
    function sndIcon() { const Sd = root.Sound, on = !!(Sd && Sd.on()); snd.innerHTML = ''; const i = el('img'); i.src = Icons.url(on ? 'sound' : 'mute', 1); i.alt = ''; snd.appendChild(i); snd.title = on ? 'Sound on' : 'Sound off'; }
    sndIcon();
    top.append(face, who, snd, btn('Stop', 'quiet', () => finish()));
    const said = el('div', 'said panel gone');
    // the table: the frame, and the pile under it
    const table = el('div', 'table'), board = el('canvas', 'board'), pile = el('div', 'pile');
    board.width = W; board.height = W; table.append(board, pile);
    const ctl = el('div', 'ctl'), handsB = btn('Hands!', 'cheat', () => accuse());
    ctl.append(handsB);
    wrap.append(top, said, table, ctl);
    document.body.appendChild(wrap);
    // (centred on the screen: the top, what's said and the buttons hold their tallest, so the table stays put)
    const unsteady = [top, said, ctl].map(x => SceneView.steady(x));

    // what's shown: the pile as it stands on screen (a step behind the game, while their turn plays out), the piece you've picked, theirs
    const V = { pile: G.pile.slice(), sel: null, lift: null, taking: null, ghost: null }, slots = G.pile.slice();
    const pieces = {}; for (let i = 0; i < Puzzle.N; i++) pieces[i] = pieceCanvas(name, i, T);
    let closed = false, busy = false, turnT = null, saidT = null, faceNow = null, held = 0;
    function setFace(e) { if (e === faceNow) return; faceNow = e; const F = Figure.portrait(o.look, { body: o.body, expr: e }); Pix.toCanvas(F.data, F.w, F.h, face); }
    function line(text, e) {
      if (e) setFace(e); if (!text) return;
      said.textContent = pn(text); said.classList.remove('gone'); clearTimeout(saidT); saidT = setTimeout(() => said.classList.add('gone'), 1800);
    }
    function drawBoard() {
      const g = board.getContext('2d'), src = pictureData(name).cv;
      g.fillStyle = BOARD; g.fillRect(0, 0, W, W);
      for (let i = 0; i < Puzzle.N; i++) {
        const x = (i % 4) * P, y = Math.floor(i / 4) * P;
        if (G.at[i] != null && !(V.lift === i)) g.drawImage(src, x, y, P, P, x, y, P, P);
        else { g.fillStyle = SEAM; g.fillRect(x, y, P, 1); g.fillRect(x, y, 1, P); }
      }
      // (a piece tried where it doesn't go: there a moment, reddened)
      if (V.ghost) { const { piece, slot } = V.ghost, x = (slot % 4) * P, y = Math.floor(slot / 4) * P; g.globalAlpha = 0.8; g.drawImage(src, (piece % 4) * P, Math.floor(piece / 4) * P, P, P, x, y, P, P); g.globalAlpha = 0.3; g.fillStyle = '#d84a4a'; g.fillRect(x, y, P, P); g.globalAlpha = 1; }
    }
    function drawPile() {
      // (each piece where it was dealt; one taken leaves its place empty, and one caught comes back to it)
      pile.innerHTML = '';
      for (const i of slots) {
        if (!V.pile.includes(i)) { pile.appendChild(el('div', 'piece out')); continue; }
        const b = el('button', 'piece' + (V.sel === i ? ' sel' : '') + (V.lift === i ? ' lift' : '') + (V.taking === i ? ' taking' : ''));
        b.type = 'button'; b.dataset.i = i; b.style.rotate = `${((i * 37) % 11) - 5}deg`; b.setAttribute('aria-label', 'A piece'); b.appendChild(pieces[i]); b.addEventListener('click', () => pick(i));
        pile.appendChild(b);
      }
    }
    function render() {
      drawBoard(); drawPile();
      const done = G.at.filter(x => x != null).length, mine = G.next === 'you' && !busy && !closed;
      count.textContent = `${done} of ${Puzzle.N} in`;
      pile.classList.toggle('go', mine); board.classList.toggle('go', mine && V.sel != null);
      handsB.disabled = !G.window || closed;
      status.textContent = closed ? '' : mine ? (V.sel == null ? 'Your turn: pick a piece.' : 'Now tap where it goes.') : G.next === 'them' ? `${o.name}’s turn.` : '';
    }
    const sync = () => { if (!busy) V.pile = G.pile.slice(); render(); if (o.progress) o.progress(Puzzle.result(G)); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const play = k => { const Sd = root.Sound; if (Sd) Sd.play(k); };

    function pick(i) {
      if (closed || busy || G.next !== 'you') return;
      V.sel = V.sel === i ? null : i; render();
    }
    board.addEventListener('click', e => {
      if (closed || busy || G.next !== 'you' || V.sel == null) return;
      const r = board.getBoundingClientRect(), slot = Math.min(3, Math.floor((e.clientY - r.top) / r.height * 4)) * 4 + Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4));
      if (G.at[slot] != null) return;
      const p = V.sel, res = Puzzle.place(G, p, slot);
      if (!res) return;
      if (!res.ok) { V.ghost = { piece: p, slot }; render(); setTimeout(() => { V.ghost = null; if (!closed) render(); }, 450); return; }
      V.sel = null; play('tap'); sync(); next();
    });
    // (their turn: the piece they pick lifts; a brazen hide, taken off the pile in plain view first; tried wrong, a moment; then in)
    async function turn() {
      if (closed || busy || G.next !== 'them') return;
      busy = true; V.pile = G.pile.slice(); render();
      const t = Puzzle.theirs(G); if (!t) { busy = false; return next(); }
      const slow = 1 - G.care;
      if (t.hid && t.hid.how === 'brazen') {
        V.taking = t.hid.piece; render(); line(say('puzzle_inHide'), G.mode === 'malicious' ? 'defiant' : 'smug'); play('brat');
        await wait(1100); if (closed) return; if (!G.hidden.caught) V.pile = V.pile.filter(x => x !== t.hid.piece); V.taking = null;
      }
      V.lift = t.piece; render(); await wait(500 + 300 * (1 - slow)); if (closed) return;
      for (const s of t.tries) { V.ghost = { piece: t.piece, slot: s }; render(); if (Date.now() > held && Math.random() < 0.6) line(say('puzzle_inTry'), 'surprised'); await wait(600); if (closed) return; V.ghost = null; }
      // (in: a subtle hide goes with it, the pile two down)
      // (their face as it goes in: unless you've just called Hands!, and it's that on their face)
      V.lift = null; busy = false; play('tap'); if (Date.now() > held) setFace(t.hid && t.hid.how === 'subtle' && !G.hidden.caught ? 'smug' : 'happy');
      if (t.hid && t.hid.how === 'subtle') setTimeout(() => { if (!closed && faceNow === 'smug') setFace('happy'); }, 700);
      sync(); next();
    }
    function accuse() {
      if (closed || !G.window) return;
      const mean = G.mode === 'malicious', a = Puzzle.accuse(G); held = Date.now() + 1800;
      if (a.caught && V.taking === a.piece) V.taking = null;
      if (a.caught) { play('caught'); line(say(mean ? 'puzzle_inCaughtMean' : 'puzzle_inCaughtFun'), mean ? 'defiant' : 'shy'); }
      else line(say('puzzle_inWrong'), 'pout');
      if (!busy) sync(); else render();
    }
    function next() {
      if (closed) return;
      if (Puzzle.done(G)) return finish();
      clearTimeout(turnT);
      if (G.next === 'them') turnT = setTimeout(turn, 700 + 900 * G.care * Math.random() + 300);
      render();
    }
    async function finish() {
      if (closed) return; closed = true; clearTimeout(turnT); current = null;
      const res = Object.assign(Puzzle.result(G), { picture: name });
      if (res.finished) {
        render();
        if (res.gap != null) { status.textContent = 'One piece missing.'; setFace(G.mode === 'malicious' ? 'neutral' : 'smug'); await wait(1600); }
        else { play('done'); status.textContent = 'Done!'; setFace('happy'); await wait(1600); }
      }
      clearTimeout(saidT); unsteady.forEach(u => u()); wrap.remove(); resolve(res);
    }
    current = { stop: finish };
    setFace('happy'); sync(); next();
  });
}
const api = { open, stop: () => (current ? (current.stop(), true) : false), get active() { return !!current; }, picture, PICTURES: ['lighthouse', 'garden', 'cat', 'balloon'] };
root.PuzzleView = api;
})(typeof window !== 'undefined' ? window : globalThis);
