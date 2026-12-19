// Subbi: the race game, on the rug (js/race.js plays it). Their face along the top, where you both are, and what's owed; the board, forty-
// eight squares, six rows of eight, winding up from the bottom left, the shortcuts (green arrows up) and slips (red arrows down), and under house rules the forfeit
// squares (gold, starred); the die under it. Yours: Roll. Theirs, after a beat: the die (a rattle), and their counter moves a square at a
// time, a tap a square, so the taps are the count. Asking first, if a forfeit's told them to: Go on lets them; forgotten, or not asked,
// they roll all the same, and Count! reads Didn't ask till your next roll: yours to notice and call. Miscounting shows: the die says one
// thing and the counter goes another; in fun they count it out loud. Count!, till your next roll; home on their own move, it waits on
// you, Count! or Good game, as a miscount home isn't home. A forfeit landed on: its card, held up a moment; so too what a slide, a
// miscount caught, not asking and losing cost. Stop ends it where it is.
//
//   RaceView.open({ game, look, body, name, say(key) → line, progress(result) }) → Promise<result> (Race.result) · RaceView.stop() · RaceView.active
(function (root) {
'use strict';
const { Race, Figure, Pix, Icons } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const INK = '#3a2228', Q = 14, COLS = 8, ROWS = 6, LEFT = 11, TOP = 2, W = LEFT + COLS * Q + 2, H = TOP + ROWS * Q + 2;
const COLOUR = { you: '#3a6ad8', them: '#d84a4a' };
const WORDS = ['', 'One', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const STAKE_NAME = { 2: 'double', 3: 'treble' };
// (so many swats, said: one swat, five swats)
const swatsSaid = n => (n === 1 ? 'one swat' : `${NUM[n] || n} swats`), minsSaid = n => (n === 1 ? 'a minute' : `${NUM[n] || n} minutes`);
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

// ── The board: square n (1–40), winding up from the bottom left; 0 is off it, by the first ──
function at(n) {
  if (n <= 0) return [1 + 4, TOP + (ROWS - 1) * Q + 7];
  const i = Math.min(Race.N, n) - 1, row = Math.floor(i / COLS), c = row % 2 ? COLS - 1 - (i % COLS) : i % COLS;
  return [LEFT + c * Q + 7, TOP + (ROWS - 1 - row) * Q + 7];
}
// (a 3×5 figure for the numbers on the squares)
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
function digits(g, n, x, y, c) {
  g.fillStyle = c; const s = String(n);
  for (let k = 0; k < s.length; k++) { const D = DIG[+s[k]]; for (let j = 0; j < 15; j++) if (D[j] === '1') g.fillRect(x + k * 4 + (j % 3), y + Math.floor(j / 3), 1, 1); }
}
function star(g, x, y, c) { g.fillStyle = c; g.fillRect(x + 2, y, 1, 5); g.fillRect(x, y + 2, 5, 1); g.fillRect(x + 1, y + 1, 3, 3); }
function paintBoard(g, house) {
  g.fillStyle = '#c89a62'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e8d8b0'; g.fillRect(LEFT - 1, TOP - 1, COLS * Q + 2, ROWS * Q + 2);
  for (let n = 1; n <= Race.N; n++) {
    const [cx, cy] = at(n), x = cx - 7, y = cy - 7, J = Race.JUMPS[n];
    let fill = (n % 2) ? '#f4ecd8' : '#e6d6ac';
    if (J != null) fill = J > n ? '#b8dca0' : '#ecb0a8';
    if (house && Race.FORFEIT_AT.includes(n)) fill = '#f0d070';
    if (n === Race.N) fill = '#f8c850';
    g.fillStyle = fill; g.fillRect(x + 1, y + 1, Q - 1, Q - 1);
    digits(g, n, x + 2, y + 2, n === Race.N ? '#7a4a10' : '#8a6a48');
    if (house && Race.FORFEIT_AT.includes(n)) star(g, x + 8, y + 8, '#b05a10');
  }
  // (the start, off the board by the first square)
  g.fillStyle = '#e8d8b0'; g.fillRect(1, TOP + (ROWS - 1) * Q, 9, Q); g.fillStyle = '#8a6a48'; g.fillRect(3, TOP + (ROWS - 1) * Q + 12, 5, 1);
  // (the shortcuts and slips: dotted arrows, green up, red down)
  for (const k in Race.JUMPS) {
    const a = at(+k), b = at(Race.JUMPS[k]), up = Race.JUMPS[k] > +k, c = up ? '#2a7a3a' : '#a83030', d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.fillStyle = c;
    for (let s = 0; s <= d; s += 2) g.fillRect(Math.round(a[0] + (b[0] - a[0]) * s / d), Math.round(a[1] + (b[1] - a[1]) * s / d), 1, 1);
    const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, px = -uy, py = ux;
    for (let s = 1; s <= 3; s++) for (const side of [-1, 1]) g.fillRect(Math.round(b[0] - ux * s + px * side * s * 0.8), Math.round(b[1] - uy * s + py * side * s * 0.8), 1, 1);
  }
  // (home: a roof on the last square)
  const [hx, hy] = at(Race.N); g.fillStyle = '#a83030'; for (let i = 0; i < 3; i++) g.fillRect(hx - 1 - i, hy - 2 + i, 3 + 2 * i, 1);
}
function pawn(g, x, y, c) {
  x = Math.round(x); y = Math.round(y);
  g.fillStyle = INK; g.fillRect(x - 2, y - 5, 5, 4); g.fillRect(x - 3, y - 1, 7, 4); g.fillRect(x - 1, y - 6, 3, 1);
  g.fillStyle = c; g.fillRect(x - 1, y - 5, 3, 3); g.fillRect(x - 2, y, 5, 2); g.fillRect(x - 1, y - 1, 3, 1);
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - 1, y - 5, 1, 1);
}
// (the die: a face of pips)
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
function paintDie(cv, n) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, 13, 13);
  g.fillStyle = INK; g.fillRect(1, 0, 11, 13); g.fillRect(0, 1, 13, 11); g.fillStyle = '#fbf6ec'; g.fillRect(1, 1, 11, 11);
  g.fillStyle = '#d8ccb4'; g.fillRect(1, 11, 11, 1); g.fillRect(11, 1, 1, 11);
  g.fillStyle = INK; for (const [a, b] of PIPS[n] || []) g.fillRect(3 + a * 3, 3 + b * 3, 2, 2);
}

let current = null;
// (a rematch: which game, and how it stands)
// (what you owe them: a cuddle, so long; kisses; a compliment)
function youOwe(O) {
  const b = [];
  if (O.cuddle > 0) b.push(`a cuddle, ${minsSaid(O.cuddle)}`);
  if (O.kisses > 0) b.push(O.kisses === 1 ? 'a kiss' : `${NUM[O.kisses] || O.kisses} kisses`);
  if (O.praise) b.push('a compliment');
  return b.length > 1 ? b.slice(0, -1).join(', ') + ' and ' + b[b.length - 1] : b[0] || '';
}
const series = o => { const R = o.game && o.game.series; return R && R.games ? ` Game ${R.games + 1}: you ${R.you}, ${o.name} ${R.them}.` : ''; };
function open(o) {
  return new Promise(resolve => {
    const G = Race.create(o.game), say = o.say || (() => ''), house = G.rules === 'house';
    const wrap = el('div'); wrap.id = 'raceview';
    const top = el('div', 'top'), face = el('canvas', 'face'), who = el('div', 'who'), score = el('div', 'score'), owed = el('small', 'owed'), status = el('small', 'status');
    face.width = 48; face.height = 48; who.append(el('b', null, o.name), score, owed, status);
    const snd = btn('', 'ibtn', () => { const Sd = root.Sound; if (Sd) Sd.set(!Sd.on()); sndIcon(); }); snd.dataset.a = 'Sound';
    function sndIcon() { const Sd = root.Sound, on = !!(Sd && Sd.on()); snd.innerHTML = ''; const i = el('img'); i.src = Icons.url(on ? 'sound' : 'mute', 1); i.alt = ''; snd.appendChild(i); snd.title = on ? 'Sound on' : 'Sound off'; }
    sndIcon();
    top.append(face, who, snd, btn('Stop', 'quiet', () => finish()));
    const said = el('div', 'said panel gone');
    const table = el('div', 'table'), board = el('canvas', 'board'), under = el('div', 'under'), die = el('canvas', 'die'), rules = el('small', 'rules', (house ? 'House rules: land on a star, draw a forfeit.' + (G.stake > 1 ? ` Stakes: ${STAKE_NAME[G.stake]}.` : '') : 'Plain rules.') + series(o));
    board.width = W; board.height = H; die.width = 13; die.height = 13; under.append(die, rules);
    const card = el('div', 'fcard panel hide');
    table.append(board, under, card);
    const ctl = el('div', 'ctl'), rollB = btn('Roll', 'roll', () => yours()), countB = btn('Count!', 'cheat', () => (G.unasked ? callAsk() : accuse()));
    // (Roll makes no tap of its own: the taps are the squares moved)
    rollB.dataset.quiet = '1'; ctl.append(rollB, countB);
    wrap.append(top, said, table, ctl);
    document.body.appendChild(wrap);
    // (centred on the screen: the top, what's said and the buttons hold their tallest, so the table stays put)
    const unsteady = [top, said, ctl].map(x => SceneView.steady(x));

    const base = document.createElement('canvas'); base.width = W; base.height = H; paintBoard(base.getContext('2d'), house);
    const V = { pos: { you: 0, them: 0 }, fly: null, face: 1 };
    // (homeWait: they're home, and their last move's still open to Count!: it's yours to call, or to call it a game)
    let closed = false, busy = false, waitGo = false, homeWait = false, turnT = null, saidT = null, cardT = null, faceNow = null, held = 0;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const play = k => { const Sd = root.Sound; if (Sd) Sd.play(k); };
    function setFace(e) { if (e === faceNow) return; faceNow = e; const F = Figure.portrait(o.look, { body: o.body, expr: e }); Pix.toCanvas(F.data, F.w, F.h, face); }
    function line(text, e, ms) {
      if (e) setFace(e); if (!text) return;
      said.textContent = pn(text); said.classList.remove('gone'); clearTimeout(saidT); saidT = setTimeout(() => said.classList.add('gone'), ms || 1800);
    }
    function draw() {
      const g = board.getContext('2d'); g.drawImage(base, 0, 0);
      const spot = w => (V.fly && V.fly.who === w ? V.fly.xy : at(V.pos[w]));
      const a = spot('you'), b = spot('them'), same = !V.fly && V.pos.you === V.pos.them;
      pawn(g, a[0] - (same ? 3 : 0), a[1] + (same ? 1 : 0), COLOUR.you); pawn(g, b[0] + (same ? 3 : 0), b[1], COLOUR.them);
    }
    function render() {
      draw(); paintDie(die, V.face);
      score.textContent = `You: ${V.pos.you} · ${o.name}: ${V.pos.them}`;
      const O = G.owed, bits = [];
      const how = [O.bare ? 'bare' : null, O.implement ? 'with ' + Race.IMPL[O.implement] : null, O.arm ? 'over the arm' : null].filter(Boolean).join(', ');
      if (O.swats) bits.push(`${o.name} owes ${swatsSaid(O.swats)}${how ? ', ' + how : ''}`);
      else { const h = O.corner ? how.replace(/^bare(, )?/, '') : how; if (h) bits.push(`anything ${o.name} owes: ${h}`); }
      if (O.corner) bits.push(`${O.swats ? 'then' : o.name + ' owes'} ${minsSaid(O.corner)} in the corner${O.bare ? (O.swats ? ', bare too' : ', bare') : ''}`);
      const yours = youOwe(O); if (yours) bits.push(`you owe ${yours}`);
      if (O.credit) bits.push(`${NUM[O.credit] || O.credit} swat${O.credit === 1 ? '' : 's'} let off, to come`);
      owed.textContent = bits.length ? bits.join('; ') + '.' : '';
      const mine = G.next === 'you' && !busy && !closed && !G.over;
      rollB.disabled = !(mine || waitGo || (homeWait && !busy)); rollB.textContent = homeWait ? 'Good game' : waitGo ? 'Go on' : 'Roll';
      // (not asked: Didn't ask, till your next roll; then, or after, Count!)
      countB.textContent = G.unasked ? 'Didn’t ask' : 'Count!'; countB.disabled = !(G.unasked || G.window) || closed || busy;
      status.textContent = closed ? '' : homeWait ? `${o.name}’s home. Count it?` : G.over ? '' : waitGo ? `${o.name} asks to roll.` : mine ? 'Your roll.' : `${o.name}’s roll.`;
    }
    const sync = () => { render(); if (o.progress) o.progress(Race.result(G)); };
    function showCard(f, head) {
      card.innerHTML = ''; card.append(el('small', null, (head || 'Forfeit') + (f.who === 'you' ? ', for you' : `, for ${o.name}`)), el('b', null, f.text));
      card.classList.remove('hide'); clearTimeout(cardT); cardT = setTimeout(() => card.classList.add('hide'), 2600);
    }
    // (a cost outside the cards: a slide, a miscount caught, not asking, the loser's rows)
    async function owing(p, ms) { if (!p || closed) return; showCard(p, 'Owed'); render(); await wait(ms || 1400); }
    // (a counter moved: a square at a time, counted out loud if it's a brazen miscount; then up or down an arrow)
    async function walk(who, from, steps, count) {
      const dir = steps < 0 ? -1 : 1;
      for (let s = 1; s <= Math.abs(steps); s++) {
        V.pos[who] = Math.max(0, Math.min(Race.N, from + dir * s)); play('tap');
        if (count) line(WORDS.slice(1, s + 1).join(', ') + (s === Math.abs(steps) ? '!' : '…'), s === Math.abs(steps) ? 'smug' : null, 1400);
        render(); await wait(count ? 330 : 190); if (closed) return;
      }
    }
    async function fly(who, from, to) {
      const a = at(from), b = at(to), T0 = performance.now(), dur = 520;
      while (true) {
        const k = Math.min(1, (performance.now() - T0) / dur); V.fly = { who, xy: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }; draw();
        if (k >= 1 || closed) break; await new Promise(r => requestAnimationFrame(r));
      }
      V.fly = null; V.pos[who] = to; render();
    }
    async function rolling(n) {
      // (the die's own sound, a rattle, not a tap: the taps are the squares moved)
      play('dice');
      for (let i = 0; i < 7; i++) { V.face = 1 + ((n + i * 4) % 6); paintDie(die, V.face); await wait(70); if (closed) return; }
      V.face = n; paintDie(die, n);
    }
    // (what a move came to: up, down, a forfeit (its card), home)
    async function after(r) {
      const them = r.who === 'them';
      if (r.jump) {
        if (Date.now() > held) line(say(them ? (r.jump.up ? 'race_inUp' : 'race_inDown') : (r.jump.up ? 'race_inYouUp' : 'race_inYouDown')), them ? (r.jump.up ? 'happy' : 'pout') : (r.jump.up ? 'pout' : 'smug'));
        play(r.jump.up ? 'done' : 'caught'); await fly(r.who, r.jump.from, r.jump.to); if (closed) return;
        if (r.jump.pays) await owing(r.jump.pays, 1600); if (closed) return;
      }
      if (r.forfeit) await forfeit(r.forfeit);
      if (r.home) {
        line('Home!', them ? 'happy' : 'pout'); play('done');
        // (the loser pays: a row short, one)
        if (r.pays) { await wait(900); if (closed) return; showCard(r.pays, 'Owed'); render(); line(say(r.pays.who === 'them' ? 'race_inPays' : 'race_inYouPay'), r.pays.who === 'them' ? 'pout' : 'smug', 2200); await wait(2000); }
      }
    }
    // (a forfeit: its card, what they say to it, and any move it makes: back three, or five, and where that lands, or places swapped)
    async function forfeit(f) {
      showCard(f); play('brat'); render();
      const five = f.back === 5, mine = f.who === 'you';
      const k = mine ? (f.swap ? 'race_inSwapYou' : five ? 'race_inYouBackFive' : { letOff: 'race_inLetOff', kisses: 'race_inKisses', moreKisses: 'race_inKisses' }[f.kind] || 'race_inYouForfeit')
        : f.swap ? 'race_inSwap' : five ? 'race_inBackFive'
        : { swats: 'race_inSwats', extra: 'race_inExtra', bare: 'race_inBare', implement: 'race_inImplement', corner: 'race_inCorner', miss: 'race_inMiss', back: 'race_inBack', manners: 'race_inManners' }[f.kind];
      await wait(600); if (closed) return;
      line(say(k), mine ? (['letOff', 'kisses', 'moreKisses', 'cuddle', 'praise'].includes(f.kind) || f.swap ? 'happy' : 'smug') : ['swats', 'extra', 'bare', 'implement'].includes(f.kind) ? 'shy' : 'pout', 2200);
      if (f.back) { await wait(500); V.pos[f.who] = f.from; await walk(f.who, f.from, f.to - f.from, false); if (closed) return; }
      // (places swapped: both counters cross the board)
      if (f.swap && f.swap.you[0] !== f.swap.you[1]) { await wait(400); V.pos.you = f.swap.you[0]; V.pos.them = f.swap.them[0]; await fly('you', f.swap.you[0], f.swap.you[1]); if (closed) return; await fly('them', f.swap.them[0], f.swap.them[1]); }
      await wait(1300); if (closed) return;
      // (sent back onto a shortcut, a slip or another star: that too)
      if (f.then) await after(Object.assign({ who: f.who }, f.then));
    }
    async function yours() {
      if (closed) return;
      if (homeWait) { if (!busy) { homeWait = false; finish(); } return; }
      if (waitGo) { waitGo = false; render(); return turn(true); }
      if (busy || G.next !== 'you' || G.over) return;
      busy = true; render();
      const r = Race.roll(G);
      if (r.skipped) { line('You miss a turn.', 'smug'); await wait(900); busy = false; sync(); return next(); }
      await rolling(r.roll); if (closed) return;
      await walk('you', r.from, r.steps, false); if (closed) return;
      await after(r); if (closed) return;
      busy = false; sync(); next();
    }
    // (theirs: asked first, if they've to ask properly; the die; the move, a miscount counted out loud if it's brazen)
    async function turn(asked) {
      if (closed || busy || G.next !== 'them' || G.over) return;
      // (asking properly: they ask, and Go on lets them; or they forget, and just roll, or won't, and say so, and roll: Didn't ask is yours to call)
      if (G.manners && !asked && !G.miss.them) {
        const A = Race.ask(G);
        if (A && A.how === 'asks') { waitGo = true; line(say('race_inRollManners'), 'shy', 2400); render(); return; }
        if (A && A.how === 'wont') { busy = true; line(say('race_inRollWont'), 'defiant', 2000); render(); await wait(1200); busy = false; if (closed) return; }
      }
      busy = true; render();
      const r = Race.roll(G);
      if (r.skipped) { line(`${o.name} misses a turn.`, 'pout'); await wait(1000); busy = false; sync(); return next(); }
      if (Math.random() < 0.25 && !(G.unasked && G.unasked.how === 'wont')) line(say('race_inRoll'), 'happy', 1200);
      await rolling(r.roll); if (closed) return;
      await wait(250);
      await walk('them', r.from, r.steps, r.cheat && r.cheat.how === 'brazen'); if (closed) return;
      if (r.cheat && r.cheat.how === 'subtle') setFace('neutral');
      await after(r); if (closed) return;
      busy = false; sync(); next();
    }
    // (Count!: caught, back to where the die put them; called on a fair move, you were wrong)
    async function accuse() {
      if (closed || busy || !G.window) return;
      const mean = G.mode === 'malicious', a = Race.accuse(G), home = homeWait; held = Date.now() + 1800; homeWait = false;
      // (wrong: it counted; home, it's theirs, and the game's over)
      if (!a.caught) { line(say('race_inWrong'), 'pout'); render(); if (home) { clearTimeout(turnT); turnT = setTimeout(() => finish(), 1800); } return; }
      // (back where the die put them: and if that's an arrow or a forfeit, that too)
      play('caught'); line(say(mean ? 'race_inCaughtMean' : 'race_inCaughtFun'), mean ? 'defiant' : 'shy');
      busy = true; clearTimeout(turnT); render();
      await wait(500); if (closed) return;
      await fly('them', V.pos.them, a.jump ? a.jump.from : a.to); if (closed) return;
      if (a.jump) { await wait(200); await fly('them', a.jump.from, a.jump.to); if (closed) return; }
      if (a.forfeit) await forfeit(a.forfeit);
      if (a.pays) await owing(a.pays, 1800); if (closed) return;
      busy = false; sync(); next();
    }
    // (Didn't ask, called: a swat more; their move stands, open to Count! still)
    function callAsk() {
      if (closed || busy || !G.unasked) return;
      const a = Race.callAsk(G); if (a.none) return; held = Date.now() + 1800;
      play('caught'); line(say(a.how === 'wont' ? 'race_inCalledWont' : 'race_inCalledForgot'), a.how === 'wont' ? 'defiant' : 'shy', 2200);
      if (a.pays) showCard(a.pays, 'Owed');
      sync();
    }
    function next() {
      if (closed) return;
      clearTimeout(turnT); render();
      // (home on their own move: it waits on you, Count! or call it a game, as a miscount home isn't home)
      if (G.over && G.winner === 'them' && G.window) { homeWait = true; return render(); }
      if (G.over) { turnT = setTimeout(() => finish(), G.winner === 'them' ? 1800 : 1300); return; }
      if (G.next === 'them') turnT = setTimeout(() => turn(false), 700 + 500 * Math.random());
    }
    async function finish() {
      if (closed) return; closed = true; clearTimeout(turnT); current = null;
      const res = Race.result(G);
      if (res.finished) { render(); status.textContent = res.winner === 'you' ? 'You’re home first!' : `${o.name}’s home first.`; await wait(900); }
      clearTimeout(saidT); clearTimeout(cardT); unsteady.forEach(u => u()); wrap.remove(); resolve(res);
    }
    current = { stop: finish };
    setFace('happy'); sync(); next();
  });
}
const api = { open, stop: () => (current ? (current.stop(), true) : false), get active() { return !!current; }, NUM, youOwe, swatsSaid, minsSaid };
root.RaceView = api;
})(typeof window !== 'undefined' ? window : globalThis);
