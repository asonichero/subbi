// Subbi: Snap, at the table (js/snap.js plays it). Their face and the score along the top; their cards across the table, the pile in the
// middle, yours nearest you. Tap your cards to turn one; they turn theirs after a beat. Snap! when the two on top match; Cheat! to call
// them out on the turn they've just had, until you turn your next card. Every cheat shows: a peek (the corner of their top card lifts
// toward them before they turn it), two at once (one slid under the pile, its edge showing, and their cards down by two), or a false snap
// (the two cards fanned as they grab the pile: they don't match). Stop ends it where it is.
//
//   SnapView.open({ game, look, body, name, say(key) → line, progress(result) }) → Promise<result> (Snap.result) · SnapView.stop() · SnapView.active
(function (root) {
'use strict';
const { Snap, Figure, Pix, Icons } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };

// ── The cards: 24×32, cream, a picture each; the back red, with a lattice ──
const CW = 24, CH = 32, INK = '#3a2228', FACE = '#f8f0dc';
function card(g, inner) {
  g.clearRect(0, 0, CW, CH); g.fillStyle = INK; g.fillRect(1, 0, CW - 2, CH); g.fillRect(0, 1, CW, CH - 2);
  g.fillStyle = inner; g.fillRect(2, 1, CW - 4, CH - 2); g.fillRect(1, 2, CW - 2, CH - 4);
}
function disc(g, cx, cy, r, c) { g.fillStyle = c; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) g.fillRect(x, y, 1, 1); }
const PICTURE = {
  cup(g) {
    g.fillStyle = '#c8c0b0'; g.fillRect(9, 6, 1, 2); g.fillRect(10, 8, 1, 2); g.fillRect(13, 5, 1, 2); g.fillRect(12, 7, 1, 2);
    g.fillStyle = '#4a78b8'; g.fillRect(7, 12, 9, 11); g.fillRect(16, 14, 2, 1); g.fillRect(18, 15, 1, 4); g.fillRect(16, 19, 2, 1);
    g.fillStyle = '#6a98d8'; g.fillRect(7, 12, 9, 1); g.fillRect(8, 14, 1, 7); g.fillStyle = '#5a3020'; g.fillRect(8, 13, 7, 1);
    g.fillStyle = '#2a4a80'; g.fillRect(5, 23, 13, 1); g.fillRect(15, 14, 1, 9);
  },
  moon(g) {
    disc(g, 12, 16, 7.5, '#f0c840'); disc(g, 15.5, 13.5, 6.5, FACE);
    g.fillStyle = '#d8a828'; g.fillRect(7, 18, 1, 1); g.fillRect(9, 21, 1, 1);
    g.fillStyle = '#f0c840'; g.fillRect(18, 22, 1, 3); g.fillRect(17, 23, 3, 1); g.fillRect(17, 6, 1, 1);
  },
  cat(g) {
    const o = '#e08a3a'; g.fillStyle = o;
    for (let i = 0; i < 4; i++) { g.fillRect(6, 9 + i, 1 + i, 1); g.fillRect(18 - i, 9 + i, 1 + i, 1); }
    disc(g, 12, 17, 6.5, o); g.fillStyle = '#f8c8a0'; g.fillRect(10, 19, 5, 3);
    g.fillStyle = '#2a2a2a'; g.fillRect(9, 15, 1, 2); g.fillRect(15, 15, 1, 2); g.fillStyle = '#c84a5a'; g.fillRect(12, 18, 1, 1);
    g.fillStyle = '#5a3020'; g.fillRect(3, 18, 4, 1); g.fillRect(3, 20, 4, 1); g.fillRect(18, 18, 4, 1); g.fillRect(18, 20, 4, 1);
    g.fillStyle = '#b86a2a'; g.fillRect(11, 11, 1, 2); g.fillRect(13, 11, 1, 2);
  },
  leaf(g) {
    for (let y = 6; y <= 25; y++) { const w = Math.round(Math.sin(Math.PI * (y - 6) / 19) * 6.5), x = Math.round(12 + (16 - y) * 0.25); g.fillStyle = y < 14 ? '#5aaa58' : '#4a9a48'; g.fillRect(x - w, y, 2 * w + 1, 1); }
    g.fillStyle = '#2a6a30'; for (let y = 7; y <= 27; y++) g.fillRect(Math.round(12 + (16 - y) * 0.25), y, 1, 1);
    g.fillRect(9, 15, 2, 1); g.fillRect(14, 12, 2, 1); g.fillRect(9, 20, 2, 1); g.fillRect(14, 18, 2, 1);
  },
};
function paint(cv, kind, o) {
  cv.width = CW; cv.height = CH; const g = cv.getContext('2d');
  if (kind) { card(g, FACE); PICTURE[kind](g); return cv; }
  card(g, '#b03a3a'); g.fillStyle = '#e8c8a0';
  g.fillRect(3, 3, CW - 6, 1); g.fillRect(3, CH - 4, CW - 6, 1); g.fillRect(3, 3, 1, CH - 6); g.fillRect(CW - 4, 3, 1, CH - 6);
  for (let y = 6; y < CH - 5; y += 4) for (let x = 6 + ((y / 4) % 2) * 2; x < CW - 5; x += 4) g.fillRect(x, y, 1, 1);
  // (lifted at the corner: a glimpse of its face)
  if (o && o.peek) { g.fillStyle = FACE; for (let i = 0; i < 6; i++) g.fillRect(1, CH - 2 - i, 6 - i, 1); }
  return cv;
}

let current = null;
function open(o) {
  return new Promise(resolve => {
    const G = Snap.create(o.game), say = o.say || (() => '');
    const wrap = el('div'); wrap.id = 'snapview';
    // the top: their face, who's taken what, the sound, and stopping
    const top = el('div', 'top'), face = el('canvas', 'face'), who = el('div', 'who'), score = el('div', 'score'), status = el('small', 'status');
    face.width = 48; face.height = 48; who.append(el('b', null, o.name), score, status);
    const snd = btn('', 'ibtn', () => { const Sd = root.Sound; if (Sd) Sd.set(!Sd.on()); sndIcon(); }); snd.dataset.a = 'Sound';
    function sndIcon() { const Sd = root.Sound, on = !!(Sd && Sd.on()); snd.innerHTML = ''; const i = el('img'); i.src = Icons.url(on ? 'sound' : 'mute', 1); i.alt = ''; snd.appendChild(i); snd.title = on ? 'Sound on' : 'Sound off'; }
    sndIcon();
    top.append(face, who, snd, btn('Stop', 'quiet', () => finish()));
    const said = el('div', 'said panel gone');
    // the table: their cards, the pile, yours
    const table = el('div', 'table');
    const theirs = el('div', 'stack theirs'), theirBase = el('canvas', 'card base'), theirTop = el('canvas', 'card top'), theirN = el('small', 'n');
    theirs.append(theirBase, theirTop, theirN);
    const pile = el('div', 'pile'), tuck = el('canvas', 'card tuck'), under = el('canvas', 'card under'), over = el('canvas', 'card over');
    pile.append(tuck, under, over);
    const yours = el('button', 'stack yours'), yourBase = el('canvas', 'card base'), yourTop = el('canvas', 'card top'), yourN = el('small', 'n');
    yours.type = 'button'; yours.setAttribute('aria-label', 'Turn your card'); yours.append(yourBase, yourTop, yourN);
    paint(theirBase); paint(yourBase); paint(yourTop); paint(tuck);
    table.append(theirs, pile, yours);
    const ctl = el('div', 'ctl'), snapB = btn('Snap!', 'snap', () => yourSnap()), cheatB = btn('Cheat!', 'cheat', () => accuse());
    ctl.append(snapB, cheatB);
    wrap.append(top, said, table, ctl);
    document.body.appendChild(wrap);
    // (centred on the screen: the top, what's said and the buttons hold their tallest, so the table stays put)
    const unsteady = [top, said, ctl].map(x => SceneView.steady(x));

    // what's shown: their cards (lifted, for a peek), the pile (two on top; one tucked under; fanned as a false snap's grabbed)
    const V = { pile: [], peek: false, tucked: false, fan: false, expr: 'happy' };
    let closed = false, busy = false, turnT = null, raceT = null, saidT = null, faceNow = null;
    function setFace(e) { if (e === faceNow) return; faceNow = e; const P = Figure.portrait(o.look, { body: o.body, expr: e }); Pix.toCanvas(P.data, P.w, P.h, face); }
    function line(text, e) {
      if (e) setFace(e); if (!text) return;
      said.textContent = pn(text); said.classList.remove('gone'); clearTimeout(saidT); saidT = setTimeout(() => said.classList.add('gone'), 1800);
    }
    function render() {
      const nt = G.them.length, ny = G.you.length;
      theirs.classList.toggle('empty', !nt); theirBase.style.visibility = nt > 1 ? '' : 'hidden'; theirTop.style.visibility = nt ? '' : 'hidden';
      paint(theirTop, null, { peek: V.peek }); theirs.classList.toggle('peek', V.peek); theirN.textContent = nt;
      yourBase.style.visibility = ny > 1 ? '' : 'hidden'; yourTop.style.visibility = ny ? '' : 'hidden'; yourN.textContent = ny;
      const [a, b] = V.pile.length >= 2 ? V.pile.slice(-2) : [null, V.pile[0] || null];
      under.style.visibility = a ? '' : 'hidden'; over.style.visibility = b ? '' : 'hidden'; if (a) paint(under, a); if (b) paint(over, b);
      tuck.style.visibility = V.tucked ? '' : 'hidden'; pile.classList.toggle('fan', V.fan);
      score.textContent = `${o.name}: ${G.won.them} · You: ${G.won.you}`;
      const mine = G.next === 'you' && !G.race && !busy && !closed && ny > 0;
      yours.classList.toggle('go', mine); yours.disabled = !mine;
      cheatB.disabled = !G.window || closed;          // (callable the moment the clue shows, mid-move or not)
      status.textContent = closed ? '' : G.race ? 'Quick!' : mine ? 'Your turn: tap your cards.' : G.next === 'them' && nt ? `${o.name}’s turn.` : '';
    }
    const sync = () => { V.pile = G.pile.slice(-2); render(); if (o.progress) o.progress(Snap.result(G)); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const play = k => { const Sd = root.Sound; if (Sd) Sd.play(k); };

    async function turn() {
      if (closed || busy || G.race) return;
      busy = true; render();
      const f = Snap.flip(G); if (!f) { busy = false; return next(); }
      if (f.who === 'you') V.tucked = false;
      // (a peek: the corner of their top card lifts toward them, then they turn it)
      if (f.cheat === 'peek') { V.peek = true; render(); await wait(800); V.peek = false; if (closed) return; }
      if (f.tucked) V.tucked = true;
      play('tap'); busy = false; sync();
      if (G.race) race(); else next();
    }
    function race() {
      const R = G.race;
      raceT = setTimeout(() => { raceT = null; if (closed || G.race !== R) return; claimed('them'); }, R.them);
    }
    function yourSnap() {
      if (closed || busy) return;
      if (!G.race && !G.pile.length) return;
      clearTimeout(raceT); raceT = null; claimed('you');
    }
    async function claimed(whom) {
      const shown = G.pile.slice(-2), R = G.race, c = Snap.claim(G, whom);
      busy = true; clearTimeout(turnT);
      if (whom === 'you') { if (c.ok) { play('found'); line(say('snap_inYours'), 'pout'); } else { play('brat'); line(say('snap_inYourFalse'), 'smug'); } }
      else if (c.slip) { line(say('snap_inSlip'), 'shy'); play('found'); }
      else { play('brat'); line(say('snap_inSnap'), R && R.cheat ? 'smug' : 'happy'); }
      // (the pile, a moment, before it's swept up: fanned, if they grabbed it on two that don't match)
      V.pile = shown; V.fan = !!(R && !R.real && R.cheat); render();
      await wait(V.fan ? 1100 : 650); V.fan = false; if (closed) return;
      busy = false; sync(); next();
    }
    function accuse() {
      if (closed || !G.window) return;
      const mean = G.mode === 'malicious', a = Snap.accuse(G);
      if (a.caught) { play('caught'); line(say(mean ? 'snap_inCaughtMean' : 'snap_inCaughtFun'), mean ? 'defiant' : 'shy'); clearTimeout(raceT); raceT = null; }
      else line(say('snap_inWrong'), 'pout');
      sync(); if (a.caught && !G.race) next();
    }
    function next() {
      if (closed) return;
      if (Snap.done(G)) return finish();
      if (G.race || busy) return render();
      clearTimeout(turnT);
      if (G.next === 'them') turnT = setTimeout(turn, 650 + Math.random() * 350);
      render();
    }
    yours.addEventListener('click', () => { if (G.next === 'you') turn(); });
    async function finish() {
      if (closed) return; closed = true; clearTimeout(turnT); clearTimeout(raceT); current = null;
      const res = Snap.result(G);
      if (res.finished) {
        play('done'); render(); status.textContent = res.winner === 'draw' ? 'A draw.' : res.winner === 'you' ? 'You win.' : `${o.name} wins.`;
        setFace(res.winner === 'them' ? 'happy' : res.winner === 'you' ? 'pout' : 'surprised'); await wait(1400);
      }
      clearTimeout(saidT); unsteady.forEach(u => u()); wrap.remove(); resolve(res);
    }
    current = { stop: finish };
    setFace('happy'); sync(); next();
  });
}
const api = { open, stop: () => (current ? (current.stop(), true) : false), get active() { return !!current; }, paint, PICTURE };
root.SnapView = api;
})(typeof window !== 'undefined' ? window : globalThis);
