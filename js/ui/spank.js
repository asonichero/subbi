// Subbi: the spanking, played: js/correction.js (Thorn's session, in 2D) with the close-up from above (js/ui/scene.js), their face beside it
// (we can't see it from up here), what's said, and your controls: start and stop, soothe, the cream, the pace and how hard, which side, where, the hand
// or the hairbrush, their clothes, and ending it. A hand back over their seat waits for you: tell them to move it, or hold the wrist. Their
// word stops everything at once, and nothing here can override it. Across your knee only.
//
//   Spank.open({ look, body, profile, rel, marks, implement, position? ('otk', or 'arm': over the arm of the sofa), clothes?, rng, voice, name, word, forfeit?, counted? })
//   → Promise<result> (js/correction.js's result)
//   (forfeit { n, more, attitude, say(key, fills) → line, label? }: a forfeit from the race game, or a counted scene (label: its name), as play, with none of the controls above: one smack a tap,
//   with the hand, and they count each one aloud. More than the die said, and they may "forget" one (more: how many times); it only sticks if you
//   call it out, and then that one doesn't count, and it's one more. Sour, and they count with attitude, or mutter instead of counting (attitude:
//   how many times); after two, you can call that, and stop: it's a real correction now. The result has forfeit { counted, total, extra, forgot,
//   missed, attitude, called })
//   (counted { n, attitude, say, label }: a real correction with the paddle or the belt, counted the same way: a stroke a tap, and their count,
//   but with how hard, where, which side and their clothes still yours, and a hand back still to deal with. No "forgetting" for more: a count
//   goes missing when it's too much to keep track of, or with attitude, when they're sour. The result has forfeit, as above)
//   (clothes: how they start; dressed unless it says otherwise: the correction test's)
//   (lights: play (a scene, a forfeit): their colours (js/correction.js), shown beside where it's got to, with Colour? to check in; a line of
//   guidance under it, for warming up and building; yellow, with why, and what would put it right; red, and it stops, as their word does)
(function (root) {
'use strict';
const { Correction, SceneView, Figure, Pix, Icons } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const AREAS = [['cheek', 'Cheeks'], ['sitspot', 'Sit spots'], ['thighs', 'Thighs']];
const SIDES = [['alt', 'Both'], ['L', 'Left'], ['R', 'Right']];
const IMPL = { hand: 'Hand', hairbrush: 'Hairbrush', paddle: 'Paddle', belt: 'Belt' }, COUNTED = ['paddle', 'belt'];

function open(o) {
  return new Promise(resolve => {
    const REAL = !!o.counted, FF = o.forfeit || o.counted || null;
    const F = FF ? { total: Math.max(1, FF.n | 0), counted: 0, extra: 0, forgot: 0, missed: 0, lost: 0, attitude: 0, called: false, done: false, pending: null, since: 9, q: [],
      attLeft: FF.attitude | 0, moreLeft: REAL ? 0 : FF.more | 0, face: null, faceT: 0 } : null;
    // (their lines: a forfeit's, or a correction's)
    const K = k => (REAL ? 'count_' : 'race_') + k;
    const c = Correction.create({ profile: o.profile, rel: o.rel, position: o.position || 'otk', implement: FF && !REAL ? 'hand' : o.implement || 'hand', clothes: Object.assign({ top: 'down', bottoms: 'up', under: 'up' }, o.clothes),
      marks: o.marks, rng: o.rng, voice: o.voice, coverWaits: true, covers: !FF || REAL, lights: !!o.lights, counted: REAL });
    const skirt = (o.look && o.look.bottomsStyle) === 'skirt';
    // ── The view ──
    const wrap = el('div'); wrap.id = 'scene';
    const view = el('div', 'view'), cv = el('canvas', 'main'), face = el('canvas', 'face'), phase = el('div', 'phase panel'), said = el('div', 'said panel gone');
    face.width = 48; face.height = 48;
    // (their state, top right, and the sound switch beside it: the smacks are heard, nothing else is, and never a voice)
    const corner = el('div', 'corner'), snd = btn('', 'ibtn', () => { const S = root.Sound; if (S) S.set(!S.on()); sndIcon(); });
    snd.dataset.a = 'Sound';
    function sndIcon() {
      const S = root.Sound, on = !!(S && S.on()); snd.innerHTML = ''; const i = el('img'); i.src = Icons.url(on ? 'sound' : 'mute', 1); i.alt = ''; snd.appendChild(i);
      snd.title = on ? 'Sound’s on (tap to turn it off)' : 'Sound’s off (tap to turn it on)'; snd.setAttribute('aria-label', snd.title); snd.setAttribute('aria-pressed', String(on));
    }
    sndIcon(); corner.append(phase, snd);
    view.append(cv, face, corner, said);
    // (as wide as the controls under it: css/app.css)
    const V = SceneView.create(cv, { look: o.look, body: o.body, hideMarks: !!o.hideMarks, still: !!o.still });
    // ── The controls ──
    const ctl = el('div', 'ctl');
    const dist = el('div', 'dist'), bar = el('div', 'bar'), fill = el('i'), bandLab = el('span', null, '');
    const MAX = c.harshAt * 1.05;
    for (const at of [0.3, 0.6, 0.9, 1]) { const b = el('b'); b.style.left = (at / MAX * 100) + '%'; bar.appendChild(b); }
    const hb = el('b', 'harsh'); hb.style.left = (c.harshAt / MAX * 100) + '%'; bar.append(hb, fill);
    dist.append(el('span', null, '{Them}'), bar);
    const bandRow = el('div', 'lab'); bandRow.appendChild(bandLab);
    // ── Their colours (play): where they are, Colour? to ask, a line of guidance, and yellow's what-for and what'd put it right ──
    const LIGHT = { green: 'Green', yellow: 'Yellow', red: 'Red' }, WHY = { fast: 'too fast', hard: 'too hard', implement: 'not that', much: 'it’s a lot' };
    const FIX = { fast: 'Slow the pace, and {they}’ll say green.', hard: 'Go lighter, and {they}’ll say green.', implement: 'Back to your hand (or something else), and {they}’ll say green.', much: 'Let {them} breathe: soothe, or bring it to an end.' };
    const lightL = el('span', 'light green'), askB = btn('Colour?', 'ask', () => { c.checkIn(); sync(); }), guide = el('div', 'guide');
    askB.title = pn('Ask {them} {their} colour: green, or yellow before it builds');
    const yel = el('div', 'yellow panel hide'), yelT = el('b'), yelS = el('small'), yelB = el('div', 'fixes');
    yel.append(yelT, yelS, yelB);
    if (o.lights) { bandRow.classList.add('lights'); bandRow.append(lightL, askB); }
    function drawYellow(why) {
      yelT.textContent = pn(`Yellow: ${WHY[why] || 'yellow'}.`); yelS.textContent = pn((FF && why === 'much' ? 'Give {them} a moment, and {they}’ll say green.' : FIX[why]) + ' Carry on as you were, and it’s red.'); yelB.innerHTML = '';
      const fix = (label, fn) => yelB.appendChild(btn(label, 'big', () => { fn(); sync(); }));
      if (!FF) {
        if (why === 'fast') fix('Slower', () => c.set({ pace: Math.max(0.5, c.st.pace - 0.5) }));
        if (why === 'hard') fix('Lighter', () => c.set({ strength: Math.max(0.5, c.st.strength - 0.25) }));
        if (why === 'implement') fix('Back to the hand', () => c.implement('hand'));
        if (why === 'much') { fix('Soothe', () => c.set({ soothe: true })); fix('That’s enough', () => c.end()); }
      }
    }
    function guideText() {
      const L = c.lights, D = c.distress(), k = c.phase().key;
      if (!L || L.color !== 'green' || ['ending', 'over', 'word', 'red'].includes(k)) return '';
      if (!c.hits) return FF ? (REAL ? 'A stroke at a time, and {they} count{s} each.' : 'One at a time.') + ' {They}’ll call yellow if something’s off, and red stops it.' : 'Warm up first: steady and firm, then build. {They}’ll call yellow if something’s off, and red stops it.';
      if (D >= 1.5) return 'Near {their} limit: ease off, soothe, or bring it to an end.';
      if (D >= 1) return 'Past the edge: this is where it feels real. Check in now and then.';
      if (FF) return '';
      if (L.warm < 0.5) return 'Warming up: keep it steady and firm for now.';
      if (L.warm < 1) return 'Warming up: you can build a little now.';
      return 'Warmed up: build as you like. The edge is the bar’s middle mark.';
    }
    const runB = btn('Spank', 'go big run', () => { if (c.st.soothe) c.set({ soothe: false }); if (c.st.cream) c.cream(false); c.run(); sync(); });
    const sootheB = btn('Soothe', 'big', () => { c.set({ soothe: !c.st.soothe }); sync(); });
    // (the cream: on bare skin, so it lowers what's in the way; worked in after the last smack, it eases sitting on it for hours)
    const creamB = btn('Cream', 'big', () => { c.cream(!(c.st.cream || c.st.creamNext)); sync(); }); creamB.title = pn('Some cream on {their} marks');
    const two = el('div', 'two three'); two.append(runB, sootheB, creamB);
    const stepper = (label, key, lo, hi, step, fmt) => {
      const box = el('div'), lab = el('div', 'lab', label), row = el('div', 'step'), v = el('span', 'v');
      const set = d => { c.set({ [key]: Math.round(Math.min(hi, Math.max(lo, c.st[key] + d)) * 100) / 100 }); sync(); };
      row.append(btn('−', '', () => set(-step)), v, btn('+', '', () => set(step))); box.append(lab, row);
      return { box, draw: () => { v.textContent = fmt(c.st[key]); } };
    };
    const pace = stepper('Pace', 'pace', 0.5, 2, 0.25, x => x <= 0.75 ? 'Slow' : x <= 1.25 ? 'Steady' : x <= 1.75 ? 'Brisk' : 'Fast');
    const hard = stepper('How hard', 'strength', 0.5, 1.5, 0.25, x => x <= 0.75 ? 'Light' : x <= 1.0 ? 'Firm' : x <= 1.25 ? 'Hard' : 'Very hard');
    const two2 = el('div', 'two'); two2.append(pace.box, hard.box);
    const segs = [];
    // (quiet: no heading over it, the buttons say what they're for; it's there for a screen reader. Fewer lines, so it all fits a phone)
    const seg = (label, opts, get, set, quiet) => {
      const box = el('div'), d = el('div', 'seg'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', pn(label));
      if (quiet) box.append(d); else box.append(el('div', 'lab', label), d);
      const draw = () => { d.innerHTML = ''; for (const [v, l] of opts()) d.appendChild(btn(l, v === get() ? 'on' : '', () => { set(v); sync(); })); };
      segs.push(draw); return box;
    };
    const areaS = seg('Where', () => AREAS, () => c.st.area, v => c.set({ area: v }));
    const sideS = seg('Which side', () => SIDES, () => c.st.side, v => c.set({ side: v }), true);
    // (the paddle and the belt aren't picked up partway: they're counted, chosen before it starts)
    const implS = seg('With', () => c.implements().filter(k => !COUNTED.includes(k)).map(k => [k, IMPL[k]]), () => c.st.implement, v => c.implement(v), true);
    // (clothes: the bottoms and the underwear, as they are; the underwear can't come down with the bottoms still up. The top stays down: it
    // comes to just above their seat)
    const clothes = el('div'), cl = el('div', 'seg'); cl.setAttribute('role', 'group'); cl.setAttribute('aria-label', pn('{Their} clothes')); clothes.append(cl);
    const drawClothes = () => {
      const C = c.clothes; cl.innerHTML = '';
      cl.appendChild(btn(C.bottoms === 'up' ? (skirt ? 'Lift skirt' : 'Lower bottoms') : (skirt ? 'Skirt down' : 'Pull bottoms up'), '', () => { c.dress({ bottoms: C.bottoms === 'up' ? 'down' : 'up' }); sync(); }));
      const u = btn(C.under === 'up' ? 'Lower underwear' : 'Underwear up', '', () => { c.dress({ under: C.under === 'up' ? 'down' : 'up' }); sync(); });
      if (C.under === 'up' && C.bottoms === 'up') u.disabled = true;
      cl.appendChild(u);
    };
    const endB = btn('That’s enough', 'good wide', () => { c.end(); sync(); });
    // (a forfeit: one smack a tap, and their count; calling out a missed one; their attitude, once it's more than a grumble; and enough)
    const countL = el('div', 'count'), smackB = btn(REAL ? 'Stroke' : 'Smack', 'go big wide', () => { if (c.strike()) sync(); });
    const callB = btn('Call out the count', 'big wide', () => callOut()), attB = btn('That’s attitude', 'big wide', () => callAttitude());
    callB.title = REAL ? 'No count: it doesn’t count, and it’s one more' : 'No count, no swat: it doesn’t count, and it’s one more'; attB.title = pn('Stop the forfeit there: {their} attitude is a real correction now');
    const attBox = el('div', 'att hide'); attBox.append(attB, el('small', null, 'Stop the forfeit there. It’s a real correction now.'));
    // (counted, for real: a stroke and the call side by side, and how hard, where, which side and their clothes as ever)
    const strokeRow = el('div', 'two'); if (REAL) strokeRow.append(smackB, callB);
    // (the belt lands across both at once: no side to choose)
    if (REAL) ctl.append(...[dist, bandRow, guide, yel, countL, strokeRow, hard.box, areaS, c.st.implement === 'belt' ? null : sideS, clothes, endB].filter(Boolean));
    else if (F) ctl.append(dist, bandRow, guide, yel, countL, smackB, callB, attBox, endB);
    else ctl.append(dist, bandRow, guide, yel, two, two2, areaS, sideS, implS, clothes, endB);
    if (!o.lights) { guide.remove(); yel.remove(); }
    // ── A hand back over their seat: the choice covers the controls (it's all you can do till it's dealt with), and leaves the view clear
    // to see it; their word, over the view ──
    const cover = el('div', 'cover panel hide');
    cover.append(el('b', null, 'A hand back over {their} seat.'), el('small', null, 'It waits for you.'),
      btn('Tell {them} to move it', 'go big wide', () => { c.handDown(); sync(); }), btn('Hold {their} wrist', 'big wide', () => { c.takeHand(); sync(); }));
    const word = el('div', 'word panel hide'); view.append(word);
    const deck = el('div', 'deck'); deck.append(ctl, cover);
    wrap.append(view, deck); document.body.appendChild(wrap);
    // (centred on the screen: the controls hold their tallest, so the view stays put as a line or a panel comes and goes)
    const unsteady = SceneView.steady(ctl);

    // ── What's said ──
    let saidT = 0;
    c.on((type, d) => {
      if (type === 'say') { said.textContent = pn(d.text); said.className = 'said panel' + (d.who === 'you' ? ' you' : ''); saidT = 2.6 + d.text.length / 40; }
      if (type === 'word') { word.innerHTML = ''; word.append(el('div', null, `“${o.word}.”`), el('small', null, 'Everything stops.')); word.classList.remove('hide'); }
      if (type === 'red') { word.innerHTML = ''; word.append(el('div', null, '“Red.”'), el('small', null, 'Everything stops.')); word.classList.remove('hide'); }
      if (type === 'light') { if (d.color === 'yellow') drawYellow(d.why); sync(); }
      if (type === 'end') { result = d; setTimeout(close, d.outcome === 'word' || d.outcome === 'red' ? 2600 : 1400); }
      if (type === 'hit' && root.Sound) root.Sound.impact(d.implement, { strength: d.strength, cushion: d.cushion });
      if (type === 'hit' && F) counted();
      if (type === 'state' || type === 'cover' || type === 'pin' || (type === 'hit' && d.hits === 1)) sync();
    });
    let result = null, raf = 0, last = performance.now(), faceKey = '', T = 0, lightsT = 0;
    // ── The count ──
    const NUM = ['nought', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
      'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'].concat(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].map(w => 'twenty-' + w), ['thirty']);
    const num = n => NUM[n] || String(n);
    const R = () => (o.rng ? o.rng.next() : Math.random());
    // (a line, a beat after: theirs or yours; and the face it's said with, for a moment)
    const speak = (who, key, fills, after, face) => F.q.push({ who, key, fills, t: after == null ? 0.35 : after, face });
    function show(x) {
      const text = x.text || FF.say(x.key, x.fills || {}); if (!text) return;
      said.textContent = pn(text); said.className = 'said panel' + (x.who === 'you' ? ' you' : ''); saidT = 2.2 + text.length / 40;
      if (x.face) { F.face = x.face; F.faceT = 1.8; }
    }
    function sour() { F.attitude++; }
    // (counted, for real: how likely a count goes missing, as it gets to be too much: none short of the edge, then more, to about one in four)
    const LOSE = d => Math.min(0.25, Math.max(0, (d - 0.9) * 0.4));
    // (each smack as it lands: their count; or the one before, caught up, if it went uncounted and you let it; or attitude; or, wanting more, nothing)
    function counted() {
      F.since = 0;
      const left = F.total - F.counted;
      if (F.pending) {
        const m = F.pending; F.pending = null; F.missed++; F.counted = Math.min(F.total, F.counted + 2);
        speak('sub', K(m.sour ? 'countLateSour' : 'countLate'), { missed: num(F.counted - 1), num: num(F.counted) }, null, m.sour ? 'defiant' : null);
        if (m.sour) sour();
      } else if (F.attLeft > 0 && R() < F.attLeft / left) {
        F.attLeft--; sour();
        if (left > 1 && R() < 0.5) { F.pending = { sour: true }; speak('sub', K('skipSour'), {}, null, 'defiant'); }
        else { F.counted++; speak('sub', K('countSour'), { num: num(F.counted) }, null, 'defiant'); }
      } else if (F.moreLeft > 0 && (F.counted > 0 || F.total === 1) && c.distress() < 0.6 && R() < F.moreLeft / left) {
        F.moreLeft--; F.forgot++; F.pending = { sour: false }; F.face = 'smug'; F.faceT = 2.5;
      } else if (REAL && left > 1 && R() < LOSE(c.distress())) {
        // (too much to keep track of: no number, only the sound of it)
        F.lost++; F.pending = { sour: false, lost: true }; speak('sub', 'count_lost', {}, null, 'hurt');
      } else { F.counted++; speak('sub', F.counted >= F.total ? K('countLast') : K('count'), { num: num(F.counted) }); }
      sync();
    }
    // (you call out the missed count: that one doesn't count, so it's one more; in fun they grin at it, sour they mutter)
    function callOut() {
      if (!F.pending || F.since < 0.6 || F.done) return;
      const m = F.pending; F.pending = null; F.total++; F.extra++;
      speak('you', K('remind'), {}, 0); speak('sub', K(m.sour ? 'remindedSour' : 'reminded'), {}, 1.1, m.sour ? 'defiant' : REAL ? 'hurt' : 'smug');
      if (m.sour) sour();
      sync();
    }
    // (their attitude, called: it stops there, as it is, and it's a real correction now)
    function callAttitude() {
      if (F.attitude < 2 || F.called || F.done) return;
      F.called = true; F.q = []; show({ who: 'you', key: 'race_called' });
      setTimeout(() => { c.stop(); sync(); }, 900); sync();
    }
    function forfeitStep(dt) {
      F.since += dt; if (F.faceT > 0 && (F.faceT -= dt) <= 0) F.face = null;
      if (F.q.length && (F.q[0].t -= dt) <= 0) { show(F.q.shift()); sync(); }
      // (a missed count you let go by: they catch up on their own, after a moment)
      if (F.pending && F.since > 4 && !c.swing && !F.called && !c.st.red) {
        const m = F.pending; F.pending = null; F.missed++; F.counted++;
        speak('sub', K(m.sour ? 'countSelfSour' : 'countSelf'), { num: num(F.counted) }, 0, m.sour ? 'defiant' : null); sync();
      }
      if (!F.done && !F.called && !c.st.red && F.counted >= F.total && !F.pending && !F.q.length && !c.swing) { F.done = true; setTimeout(() => { c.end(); sync(); }, 600); }
    }
    function syncLights() {
      const L = c.lights; if (!L) return;
      lightL.className = 'light ' + L.color; lightL.textContent = LIGHT[L.color] + (L.color === 'yellow' && L.why ? `: ${WHY[L.why]}` : '');
      askB.disabled = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red || L.color !== 'green';
      yel.classList.toggle('hide', L.color !== 'yellow');
      const g = pn(guideText()); if (guide.textContent !== g) guide.textContent = g; guide.classList.toggle('hide', !g);
    }
    function sync() {
      syncLights();
      if (REAL) {
        syncF(); hard.draw(); segs.forEach(f => f()); drawClothes();
        const off = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red || F.done;
        for (const b of [hard.box, areaS, sideS, clothes].filter(x => x.isConnected).flatMap(x => [...x.querySelectorAll('button')])) b.disabled = b.disabled || off;
        return;
      }
      if (F) return syncF();
      runB.textContent = c.st.running ? 'Stop' : 'Spank'; runB.classList.toggle('on', c.st.running);
      sootheB.classList.toggle('on', !!c.st.soothe); creamB.classList.toggle('on', !!(c.st.cream || c.st.creamNext));
      const busy = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red;
      for (const b of ctl.querySelectorAll('button')) b.disabled = busy;
      askB.disabled = busy || !c.lights || c.lights.color !== 'green';
      pace.draw(); hard.draw(); segs.forEach(f => f()); drawClothes();
      if (!c.hits) creamB.disabled = true;
      if (busy) for (const b of ctl.querySelectorAll('button')) b.disabled = true;
      cover.classList.toggle('hide', !c.covering);
    }
    function syncF() {
      const busy = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red, off = busy || F.done || F.called;
      // (Smack: one at a time, when the last has landed and been counted; calling out the count: only for one they didn't count)
      smackB.disabled = off || !!c.swing || F.q.length > 0 || (!!F.pending && F.since < 0.6);
      callB.disabled = off || !F.pending || F.since < 0.6;
      attBox.classList.toggle('hide', F.attitude < 2); attB.disabled = off;
      endB.disabled = busy || F.called;
      const t = `Counted ${F.counted} of ${F.total}` + (F.extra ? ` · ${F.extra === 1 ? 'one' : num(F.extra)} added back` : '');
      if (countL.textContent !== t) countL.textContent = t;
      cover.classList.toggle('hide', !c.covering);
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      if (!result) { c.update(dt); if (F) forfeitStep(dt); }
      if (F && !result) syncF();
      if (o.lights && !result && (lightsT -= dt) <= 0) { lightsT = 0.25; syncLights(); }
      const D = c.distress(); fill.style.width = Math.min(100, D / MAX * 100) + '%'; bandLab.textContent = c.band()[0].toUpperCase() + c.band().slice(1);
      const ph = c.phase(); phase.textContent = pn(F && !['over', 'word', 'ending', 'red'].includes(ph.key) ? (F.called ? 'Attitude' : `${FF.label || 'Forfeit'}: ${F.counted} of ${F.total}`) : ph.label);
      const f = F && F.face && !c.st.word && !c.st.red ? F.face : c.face(), bl = c.blush > 0.3 ? 1 : 0, key = f + bl;
      if (key !== faceKey) { faceKey = key; const P = Figure.portrait(o.look, { body: o.body, expr: f, blush: !!bl }); Pix.toCanvas(P.data, P.w, P.h, face); }
      if (saidT > 0) { saidT -= dt; if (saidT <= 0) said.classList.add('gone'); }
      V.draw({ t: T, position: c.st.position, swing: c.swing, area: c.st.area, implement: c.st.implement, soothe: (c.st.soothe || c.st.cream) && !c.swing, salve: c.creamed, clothes: c.clothes, marks: c.marks,
        squirm: c.squirm(), fight: c.fight(), covering: c.covering, pinned: c.pinned, hits: c.hits });
      raf = requestAnimationFrame(frame);
    }
    function close() {
      cancelAnimationFrame(raf); unsteady(); wrap.remove();
      if (F && result) result.forfeit = { counted: F.counted, total: F.total, extra: F.extra, forgot: F.forgot, missed: F.missed, lost: F.lost, attitude: F.attitude, called: F.called };
      resolve(result);
    }
    sync(); raf = requestAnimationFrame(frame);
  });
}
root.Spank = { open };
})(typeof window !== 'undefined' ? window : globalThis);
