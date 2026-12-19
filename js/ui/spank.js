// Subbi: the spanking, played: js/correction.js (Thorn's session, in 2D) with the close-up from above (js/ui/scene.js), their face beside it
// (we can't see it from up here), what's said, and your controls: start and stop, soothe, the cream, the pace and how hard, which side, where, the hand
// or an implement (a row of icons, as many as fit, and … for all of them; one agreed for later greyed, till it's open: then picked, you ask
// them first), over the sofa or over your lap (the belt
// over the sofa only), their clothes, Count them, and ending it. A hand back over their seat waits for you: tell them to move it, or hold the
// wrist. Their word stops everything at once, and nothing here can override it.
//
//   Spank.open({ look, body, profile, rel, marks, implement, position? ('otk', or 'arm': over the arm of the sofa), clothes?, rng, voice, name, word, forfeit?, counted? })
//   → Promise<result> (js/correction.js's result)
//   (forfeit { n, more, attitude, say(key, fills) → line, label?, warmup?, owed? }: a forfeit from the race game, or a counted scene (label: its name),
//   as play: one smack a tap, and they count each one aloud. More than the die said, and they may "forget" one (more: how many times); it only
//   sticks if you call it out, and then that one doesn't count, and it's one more. Sour, and they count with attitude, or mutter instead of
//   counting (attitude: how many times); after two, you can call that, and stop: it's a real correction now. The result has forfeit { counted,
//   total, extra, forgot, missed, attitude, called }. warmup: a warm-up first, across your knee with the hand and the full controls; once
//   they're warm (a dozen smacks), Count them, when you like: up, and over the arm, or the implement in your hand, as the forfeit said, and the
//   count; never of itself. Without it, the count from the start. owed: what's owed, in words, kept at the top of the controls all through)
//   (counted { n, attitude, say, label }: a real correction counted from the start, the same way: a stroke a tap, and their count, but with how
//   hard, where, which side and their clothes still yours, and a hand back still to deal with. No "forgetting" for more: a count goes missing
//   when it's too much to keep track of, or with attitude, when they're sour. The result has forfeit, as above. The correction test's)
//   (moves { attitude, say, strokes: [fewest, most, usual] }: a real correction, as it comes, with Count them for a counted stretch, as many as
//   you say, where they are with what's in your hand; the count done, back to as it comes. What's built stays built. The result has forfeit for
//   the counts, together, and moves)
//   (part { n, implement, position, where, label, say(key, fills), attitude, shh?, chef?, fallback? }: a role play's own part, once they're
//   warmed up across your knee: up, and its implement where it's had (or the hand, counted), as many as the back-and-forth came to, a stroke
//   at a time, and they count. The library's taken quietly: a count cried out, and Shh is one more. The kitchen's counted "Chef": a number
//   without it, and What do we say? is that one again, and one more. The count done, back across your knee, or that's enough. With lights.)
//   (clothes: how they start; dressed unless it says otherwise: the correction test's)
//   (lights: play (a scene, a forfeit): their colours (js/correction.js), shown beside where it's got to, with Colour? to check in; a line of
//   guidance under it, for warming up and building; yellow, with why, and what would put it right; red, and it stops, as their word does)
//   (gate { open: [k], ask(k) → { you, text, yes }, offer?: { implement, on: [k], text }, take(k) }: implements open for them (js/world.js's
//   gates), not theirs yet. Picked, you ask them first (ask: your line, their answer); yes, it's in your hand, not yet, it's greyed again.
//   Their offer: once they're into it with the rung below (on) and taking it well, they say they could take it; take it up (take), and it's
//   in your hand. The result has gate { asked: { k: yes }, offered, taken })
(function (root) {
'use strict';
const { Correction, SceneView, Figure, Pix, Icons, Sub } = root;
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = pn(text); return e; }
// (the sub's pronouns in what's shown: js/sub.js's Sub.pn)
const pn = t => (root.Sub && root.Sub.pn ? root.Sub.pn(t) : t);
const btn = (label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const AREAS = [['cheek', 'Cheeks'], ['sitspot', 'Sit spots'], ['thighs', 'Thighs']];
const SIDES = [['alt', 'Both'], ['L', 'Left'], ['R', 'Right']];
const IMPL = root.Sub.IMPL_LABEL, NAME = root.Sub.IMPL_NAME, COUNTED = ['paddle', 'belt'];
// (under the bar, what the band's called: short enough to sit on one line beside their colour)
const BAND_SHORT = { composed: 'Composed', flinching: 'Flinching', struggling: 'Struggling', 'close to the edge of resistance': 'Close to the edge', 'past the edge of resistance': 'Past the edge', 'too harsh': 'Too harsh' };

function open(o) {
  return new Promise(resolve => {
    // (play: a forfeit, or a counted scene, with the hand. Otherwise a real correction, counted (the paddle, the belt) or not, and maybe moved
    // partway from one to the other)
    const PLAY = !!o.forfeit, MOVES = !PLAY && !o.lights && o.moves ? o.moves : null, PART = !PLAY && o.lights && o.part ? o.part : null;
    // (a warm-up first, for a forfeit or a counted scene: across your knee, with the hand, as it comes; then, once they're warm, the count,
    // when you say so (Now the six owed), and never of itself: up, if it's over the arm, the implement in your hand, and a stroke at a time,
    // their ache settled to leave room for the count, as a role play's part is)
    // (owed: where, with what, and bare if it said so (forfeit.bare, or how they started))
    const bareOwed = o.forfeit && (o.forfeit.bare != null ? !!o.forfeit.bare : !!(o.clothes && o.clothes.under === 'down'));
    const WARM = PLAY && !!o.forfeit.warmup, READY_HITS = 12, OWED = WARM ? { position: o.position || 'otk', implement: o.implement || 'hand', clothes: bareOwed ? { bottoms: 'down', under: 'down' } : null } : null;
    // (a race's forfeit settled: Settle what's owed, at once, as it was owed: no choosing)
    const SETTLE = WARM && !!o.forfeit.owed;
    let FF = o.forfeit || o.counted || null, counting = !!FF && !WARM, warmHits = 0, switching = false;
    const newF = ff => ({ total: Math.max(1, ff.n | 0), counted: 0, extra: 0, forgot: 0, missed: 0, lost: 0, attitude: 0, called: false, done: false, pending: null, since: 9, q: [],
      attLeft: ff.attitude | 0, moreLeft: PLAY ? ff.more | 0 : 0, face: null, faceT: 0, loud: false, shh: 0 });
    // (the count under way; and those done before it, in the same spanking)
    let F = FF && !WARM ? newF(FF) : null; const rounds = [];
    // (their lines: a forfeit's, or a correction's)
    const K = k => (PLAY ? 'race_' : 'count_') + k;
    const c = Correction.create({ profile: o.profile, rel: o.rel, position: WARM ? 'otk' : o.position || 'otk', implement: WARM ? 'hand' : o.implement || 'hand', clothes: Object.assign({ top: 'down', bottoms: 'up', under: 'up' }, o.clothes),
      marks: o.marks, rng: o.rng, voice: o.voice, coverWaits: true, covers: !PLAY, lights: !!o.lights, counted: !!o.counted, keep: PART ? PART.implement : null });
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
    // (a forfeit settled: what's owed, kept in sight all through it)
    const owedL = o.forfeit && o.forfeit.owed ? el('div', 'owed', o.forfeit.owed) : null;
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
      const fix0 = counting && why === 'much' ? 'Give {them} a moment, and {they}’ll say green.' : FIX[why];
      yelT.textContent = pn(`Yellow: ${WHY[why] || 'yellow'}.`); yelS.textContent = pn(fix0 + ' Carry on as you were, and it’s red.'); yelB.innerHTML = '';
      const fix = (label, fn) => yelB.appendChild(btn(label, 'big', () => { fn(); sync(); }));
      if (!counting) {
        if (why === 'fast') fix('Slower', () => c.set({ pace: Math.max(0.5, c.st.pace - 0.5) }));
        if (why === 'hard') fix('Lighter', () => c.set({ strength: Math.max(0.5, c.st.strength - 0.25) }));
        if (why === 'implement') fix('Back to the hand', () => c.implement('hand'));
        if (why === 'much') { fix('Soothe', () => c.set({ soothe: true })); fix('That’s enough', () => c.end()); }
      }
    }
    function guideText() {
      const L = c.lights, D = c.distress(), k = c.phase().key;
      // (counting: no tips; the count's enough to be going on with)
      if (!L || L.color !== 'green' || counting || ['ending', 'over', 'word', 'red'].includes(k)) return '';
      if (!c.hits) return 'Warm up first: steady and firm, then build. {They}’ll call yellow if something’s off, and red stops it.';
      if (D >= 1.5) return 'Near {their} limit: ease off, soothe, or bring it to an end.';
      if (D >= 1) return 'Past the edge: this is where it feels real. Check in now and then.';
      if (PART && !partDone && L.warm >= WARMED) return c.receptive ? `Past fighting it: ${NAME[PART.implement]}, when you’re ready.` : `Warmed up. Keep on till {they} stop{s} fighting it; then ${NAME[PART.implement]}.`;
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
    // ── With: your hand, or an implement, an icon each, as many as fit the row, and … for all of them; one agreed for later, not yet
    // theirs, greyed. And where, beside them: over the sofa, or over your lap, whichever they're not. The belt's over the sofa only: picked
    // across your lap, up they get; back over your lap with it, it's the hand. A move asked for mid-swing goes once that one's landed.
    // Nothing's counted of itself: Count them, for that. A role play has its own, so none here ──
    const LATER = o.profile.limits.later || [], GATE = o.gate || null, OPEN = new Set((GATE && GATE.open) || []), opened = new Set(), refused = new Set();
    const allowed = k => k === 'hand' || Sub.allows(o.profile, 'spanking', k) || opened.has(k);
    // (open for them, not theirs yet: picked, you ask first. Not yet, and it's greyed again)
    const askable = k => !allowed(k) && OPEN.has(k) && !refused.has(k), locked = k => !allowed(k) && !askable(k);
    const gateRes = { asked: {}, offered: null, taken: null };
    const TOOLS = PART ? [] : Object.keys(IMPL).filter(k => allowed(k) || LATER.includes(k));
    const icon = k => { const i = el('img'); i.src = Icons.url(k === 'hand' ? 'spanking' : k, 1); i.alt = ''; return i; };
    const toolRow = PART ? null : el('div', 'tools'), toolB = {};
    for (const k of TOOLS) { const b = btn('', 'tool', () => tool(k)); b.append(icon(k)); b.title = pn(IMPL[k] + (locked(k) ? ': not yet' : '')); b.setAttribute('aria-label', b.title); toolB[k] = b; }
    const moreB = btn('…', 'tool more', () => openTools()); moreB.title = 'Everything to hand'; moreB.setAttribute('aria-label', 'Everything to hand');
    const posB = btn('Over the sofa', 'pos', () => flip());
    if (toolRow) toolRow.append(...TOOLS.map(k => toolB[k]), moreB, posB);
    let want = null, fitKey = '';
    function tool(k) {
      if (askable(k) && !c.st.act) return openAsk(k);
      if (locked(k) || c.st.act) return;
      if (k !== c.st.implement) { if (k === 'belt' && c.st.position !== 'arm') { want = ['arm', 'belt']; goWant(); } else c.implement(k); }
      sync();
    }
    function flip() {
      if (c.st.act) return;
      const to = c.st.position === 'arm' ? 'otk' : 'arm';
      want = [to, to === 'otk' && c.st.implement === 'belt' ? 'hand' : c.st.implement]; goWant(); sync();
    }
    function goWant() { if (want && !c.st.swing) { c.move(want[0], want[1], { counted: false }); want = null; } }
    // (as many as fit: the one in your hand always among them)
    function fitTools() {
      if (!toolRow || !toolRow.isConnected || !toolRow.clientWidth) return;
      const key = c.st.implement + posB.textContent + toolRow.clientWidth; if (key === fitKey) return; fitKey = key;
      for (const k of TOOLS) toolB[k].style.display = '';
      const shown = TOOLS.slice();
      while (shown.length > 1 && toolRow.scrollWidth > toolRow.clientWidth + 1) {
        const i = shown[shown.length - 1] === c.st.implement ? shown.length - 2 : shown.length - 1;
        toolB[shown[i]].style.display = 'none'; shown.splice(i, 1);
      }
    }
    const refit = () => { fitKey = ''; fitTools(); };
    window.addEventListener('resize', refit);
    // (… : all of them, with what each is)
    const toolBox = el('div', 'cover panel move pick hide'); let toolsOpen = false;
    function openTools() { if (c.st.act) return; c.run(false); toolsOpen = true; drawTools(); sync(); }
    function drawTools() {
      toolBox.innerHTML = '';
      toolBox.append(el('b', null, 'What with'));
      for (const k of TOOLS) {
        const b = btn('', 'wide item' + (c.st.implement === k ? ' on' : ''), () => { toolsOpen = false; tool(k); }), t = el('span', 'grow');
        t.append(el('span', null, IMPL[k]), el('small', null, askable(k) ? 'New: ask {them} first' : locked(k) ? 'Not yet' : c.st.implement === k ? 'In your hand' : k === 'belt' && c.st.position !== 'arm' ? 'Over the sofa for it' : 'Into your hand'));
        b.append(icon(k), t); b.disabled = locked(k); toolBox.appendChild(b);
      }
      toolBox.appendChild(btn('Not now', 'big wide', () => { toolsOpen = false; sync(); }));
    }
    // ── New to them: asked first. And their offer, partway through: what's next up, once they're into it with the rung below it and
    // taking it well ──
    const askBox = el('div', 'cover panel move pick hide'); let askOpen = null, askWait = false;
    const Cap = k => NAME[k][0].toUpperCase() + NAME[k].slice(1);
    function openAsk(k) {
      toolsOpen = false; c.run(false); askOpen = k; askBox.innerHTML = '';
      askBox.append(el('b', null, `${IMPL[k]}: new to {them}`), el('small', null, 'You haven’t used it with {them} before. Ask first: yes, or not yet.'),
        btn('Ask {them}', 'go big wide', () => ask(k)), btn('Not now', 'big wide', () => { askOpen = null; sync(); }));
      sync();
    }
    function ask(k) {
      askOpen = null; askWait = true; const r = GATE.ask(k) || {};
      showSaid('you', r.you || `${Cap(k)}: are you all right with it?`); sync();
      setTimeout(() => {
        askWait = false; if (result) return;
        gateRes.asked[k] = !!r.yes;
        if (r.text) showSaid('sub', r.text);
        if (r.yes) { opened.add(k); setTimeout(() => { if (!result) { tool(k); sync(); } }, 1600); } else refused.add(k);
        drawTools(); sync();
      }, 1500);
    }
    const OFFER = GATE && GATE.offer && !PART && !PLAY ? GATE.offer : null, offerAt = 10 + Math.floor((o.rng ? o.rng.next() : Math.random()) * 6);
    const offerBox = el('div', 'cover panel move pick hide'); let offerHits = 0, offerState = null;
    const offerReady = () => OFFER && !offerState && !result && !counting && offerHits >= offerAt && OFFER.on.includes(c.st.implement) && c.st.phase === 'turn' && !c.st.ending
      && !c.st.word && !c.st.red && !c.covering && !c.st.act && ['composed', 'flinching', 'struggling'].includes(c.band());
    function offerNow() {
      offerState = 'open'; c.run(false); toolsOpen = false; cntOpen = false; const k = OFFER.implement;
      showSaid('sub', OFFER.text); offerBox.innerHTML = '';
      offerBox.append(el('b', null, `{They}’d take ${NAME[k]}`), el('small', null, '{Theyre} offering. Take it up, or not today: either way, it’s {their} yes.'),
        btn(`${Cap(k)}, then`, 'go big wide', () => { offerState = 'done'; gateRes.offered = gateRes.taken = k; if (GATE.take) GATE.take(k); opened.add(k); showSaid('you', `${Cap(k)}, then.`); tool(k); drawTools(); sync(); }),
        btn('Not today', 'big wide', () => { offerState = 'done'; gateRes.offered = k; showSaid('you', 'Not today. But thank you.'); sync(); }));
      sync();
    }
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
    const countL = el('div', 'count'), smackB = btn(PLAY && (o.implement || 'hand') === 'hand' ? 'Smack' : 'Stroke', 'go big wide', () => { if (c.strike()) sync(); else if (PART && partDone && F && c.swing) F.next = true; });
    const callB = btn(PART && PART.chef ? 'What do we say?' : 'Call out the count', 'big wide', () => callOut()), attB = btn('That’s attitude', 'big wide', () => callAttitude());
    if (PART && PART.chef) callB.title = '“Chef” with every count: a number without it doesn’t count, and it’s one more';
    // (the library: a count cried out, and Shh is one more)
    const shhB = PART && PART.shh ? btn('Shh!', 'big wide', () => shh()) : null; if (shhB) shhB.title = pn('Too loud: this is a library. One more');
    if (!(PART && PART.chef)) callB.title = !PLAY ? 'No count: it doesn’t count, and it’s one more' : 'No count, no swat: it doesn’t count, and it’s one more'; attB.title = pn('Stop the forfeit there: {their} attitude is a real correction now');
    const attBox = el('div', 'att hide'); attBox.append(attB, el('small', null, 'Stop the forfeit there. It’s a real correction now.'));
    // (counted, for real: a stroke and the call side by side, and how hard, where, which side and their clothes as ever)
    const strokeRow = el('div', 'two'); if (!PLAY) strokeRow.append(smackB, callB);
    // ── Count them: a stroke a tap, and they count each one, where they are, with what's in your hand; how many, yours to say. A forfeit's
    // or a counted scene's is as it was set, and how, and comes once they're warm (a dozen smacks): up, and over the arm, or the implement in
    // your hand, as the forfeit said. The count done, it's back to as it comes (a forfeit's ends there) ──
    const SR = (MOVES && MOVES.strokes) || [4, 30, 12];
    const M = { n: SR[2] };
    let cntOpen = false;
    const countB = PART || !(PLAY || MOVES) ? null : SETTLE ? btn('Settle what’s owed', 'wide', () => goOwed()) : btn('Count them', 'wide', () => openCount());
    if (countB) countB.title = pn(SETTLE ? 'Once {theyre} warmed up: as it was owed, and {they} count{s} each one' : PLAY ? 'Once {theyre} warmed up: a stroke at a time, and {they} count{s} each one' : 'A stroke at a time, and {they} count{s} each one');
    const cntBox = el('div', 'cover panel move hide');
    const countReady = () => !counting && !switching && c.st.phase === 'turn' && !c.st.ending && !c.st.word && !c.st.red && !c.covering && !c.st.act && (!WARM || warmHits >= READY_HITS) && (!c.lights || c.lights.color === 'green');
    function openCount() {
      if (!countReady()) return;
      if (c.st.cream || c.st.creamNext) c.cream(false);
      c.run(false); c.set({ soothe: false }); cntOpen = true; drawCount(); sync();
    }
    function drawCount() {
      cntBox.innerHTML = '';
      const no = btn('Not now', 'big wide', () => { cntOpen = false; sync(); });
      if (PLAY) {
        const k = OWED.implement, how = `${NAME[k][0].toUpperCase() + NAME[k].slice(1)}, ${OWED.position === 'arm' ? 'over the arm of the sofa' : 'across your knee'}`;
        cntBox.append(el('b', null, `${FF.label || 'The forfeit'}: ${num(FF.n)}, counted`), el('small', null, `${how}: a stroke at a time, and {they} count{s} each one.`),
          btn('Go on', 'go big wide', () => { cntOpen = false; goOwed(); }), no);
        return;
      }
      cntBox.append(el('b', null, `${IMPL[c.st.implement]}: counted, a stroke at a time`), el('small', null, '{They} count{s} each one. What’s built stays built.'));
      const n = el('div', 'step');
      n.append(btn('−', '', () => { M.n = Math.max(SR[0], M.n - 2); drawCount(); }), el('span', 'v', String(M.n)), btn('+', '', () => { M.n = Math.min(SR[1], M.n + 2); drawCount(); }));
      cntBox.append(el('div', 'lab', 'How many'), n, btn('Go on', 'go big wide', () => goCount()), no);
    }
    // (counted, as they are now: broken, there's no attitude in it)
    function goCount() {
      if (!c.count(true)) return;
      cntOpen = false; if (F) rounds.push(F);
      FF = { n: M.n, attitude: c.receptive ? 0 : MOVES.attitude | 0, say: MOVES.say, label: IMPL[c.st.implement] };
      F = newF(FF); counting = true; layout(); sync();
    }
    // (the count done: back to as it comes, what's in your hand still in it)
    function uncount() { rounds.push(F); F = null; counting = false; c.count(false); layout(); sync(); }
    // ── A role play's own part: once they're warmed up and past fighting it, the view fades to black; in the dark, a card over it, read at
    // your own pace (the role's word as they get up for it, its implement in your hand, and how they take it), all of it held still till
    // you've read it; then it comes up again with them where it's given, their bar settled to leave room for the count (js/correction.js's
    // part), as many as it came to: slow, a stroke at a time. Nothing's greyed out between strokes: the wait between them is yours to give, and
    // too little of it shows only in how it builds ──
    const WARMED = 0.75; let partDone = false, PF = null;
    const partB = PART ? btn(`${PART.where}: ${NAME[PART.implement]}, ${PART.n}`, 'wide', () => goPart()) : null;
    if (partB) partB.title = pn('Once {they}’re warmed up and past fighting it: up {they} get{s}, and a stroke at a time, {them} counting');
    const partReady = () => !partDone && !PF && c.lights && c.lights.warm >= WARMED && c.receptive && c.lights.color === 'green' && !c.covering && !c.st.act;
    function goPart() {
      if (!partReady()) return;
      if (c.st.cream || c.st.creamNext) c.cream(false);
      c.run(false); c.set({ soothe: false });
      PF = { stage: 'out', t: 0, op: 1, from: c.st.position }; sync();
    }
    // (in the dark: there, with it, and the card; or, if that can't be now, back up as they were)
    function partIn() {
      if (!c.part(PART.position, PART.implement, PART.n, { quiet: true })) { PF.stage = 'in'; PF.t = 0; sync(); return; }
      shownAt = c.st.position; partDone = true; if (F) rounds.push(F);
      FF = { n: PART.n, attitude: PART.attitude | 0, say: PART.say, label: PART.label || IMPL[PART.implement] };
      F = newF(FF); counting = true; layout(); sync();
      PF.stage = 'talk'; partTalk(PF.from);
    }
    async function partTalk(from) {
      const k = PART.implement, f = c.face(), L = [];
      const move = PART.position !== from && PART.say('move'); if (move) L.push({ who: 'you', text: move, react: f });
      const you = o.voice && o.voice.you(k); if (you) L.push({ who: 'you', text: you, react: f });
      const her = o.voice && o.voice.react(k); if (her) L.push({ who: 'sub', text: her, expr: f });
      if (L.length && root.Dialogue && wrap.isConnected) {
        const D = root.Dialogue.create({ name: o.name, look: o.look, body: o.body });
        try { for (const l of L) await D.line(l); } finally { D.close(); }
      }
      if (PF) { PF.stage = 'dark'; PF.t = 0; }
    }
    function partFade(dt) {
      PF.t += dt;
      if (PF.stage === 'out') { PF.op = Math.max(0, 1 - PF.t / 0.7); if (PF.t >= 0.7) { PF.stage = 'dark0'; PF.t = 0; PF.op = 0; partIn(); } }
      else if (PF.stage === 'talk') PF.op = 0;
      else if (PF.stage === 'dark') { if (PF.t >= 0.3) { PF.stage = 'in'; PF.t = 0; } }
      else { PF.op = Math.min(1, PF.t / 0.9); if (PF.t >= 0.9) { PF = null; sync(); } }
    }
    function goOwed() {
      if (!countReady()) return;
      if (c.st.cream || c.st.creamNext) c.cream(false);
      c.run(false); c.set({ soothe: false }); cntOpen = false;
      switching = true; owedStep(); sync();
    }
    // (bare, if it's owed bare; up, and over the arm, or the implement in your hand; once that's all done, the count)
    function owedStep() {
      const C = c.clothes, W = OWED.clothes;
      if (W && (C.bottoms !== W.bottoms || C.under !== W.under) && c.dress(W)) return;
      if ((OWED.position !== c.st.position || OWED.implement !== c.st.implement) && c.move(OWED.position, OWED.implement, { counted: false })) return;
      startOwed();
    }
    function startOwed() {
      switching = false;
      c.part(OWED.position, OWED.implement, FF.n, { quiet: true });
      F = newF(FF); counting = true; layout(); sync();
    }
    const afterBox = el('div', 'after hide'), backB = btn('Back across my knee', 'big wide', () => goBack());
    afterBox.append(el('small', null, 'That’s the count.'), backB);
    function goBack() {
      if ((c.st.position !== 'otk' || c.st.implement !== 'hand') && !c.move('otk', 'hand', { counted: false })) return;
      rounds.push(F); F = null; counting = false; layout(); sync();
    }
    // (the controls for what it is now: counted for real, a forfeit, or as it comes; the belt lands across both at once, so no side to choose)
    function layout() {
      ctl.innerHTML = '';
      smackB.textContent = c.st.implement === 'hand' && !(OWED && OWED.implement !== 'hand' && counting) ? 'Smack' : 'Stroke';
      if (counting && !PLAY) ctl.append(...[dist, bandRow, guide, yel, countL, strokeRow, shhB, hard.box, areaS, c.st.implement === 'belt' || (c.st.act && c.st.act.move && c.st.act.move.implement === 'belt') ? null : sideS, clothes, PART ? afterBox : null, endB].filter(Boolean));
      else if (counting) ctl.append(...[owedL, dist, bandRow, guide, yel, countL, smackB, callB, attBox, clothes, endB].filter(Boolean));
      // (How hard was lent to the count: back beside the pace. Count them just above That's enough. Their clothes are yours in all of it: a
      // forfeit's start as the cards said, and a scene's as they came)
      else { two2.append(pace.box, hard.box); ctl.append(...[owedL, dist, bandRow, guide, yel, two, two2, areaS, sideS, toolRow, partDone ? null : partB, clothes, countB, endB].filter(Boolean)); }
      if (!o.lights) { guide.remove(); yel.remove(); }
    }
    layout();
    // ── A hand back over their seat: the choice covers the controls (it's all you can do till it's dealt with), and leaves the view clear
    // to see it; their word, over the view ──
    const cover = el('div', 'cover panel hide');
    cover.append(el('b', null, 'A hand back over {their} seat.'), el('small', null, 'It waits for you.'),
      btn('Tell {them} to move it', 'go big wide', () => { c.handDown(); sync(); }), btn('Hold {their} wrist', 'big wide', () => { c.takeHand(); sync(); }));
    const word = el('div', 'word panel hide'); view.append(word);
    const deck = el('div', 'deck'); deck.append(ctl, cover, cntBox, toolBox, askBox, offerBox);
    wrap.append(view, deck); document.body.appendChild(wrap);
    // (centred on the screen: the controls hold their tallest, so the view stays put as a line or a panel comes and goes)
    const unsteady = SceneView.steady(ctl);

    // ── What's said ──
    let saidT = 0;
    function showSaid(who, text) { said.textContent = pn(text); said.className = 'said panel' + (who === 'you' ? ' you' : ''); saidT = 2.6 + text.length / 40; }
    c.on((type, d) => {
      if (type === 'say') { said.textContent = pn(d.text); said.className = 'said panel' + (d.who === 'you' ? ' you' : ''); saidT = 2.6 + d.text.length / 40; }
      if (type === 'word') { word.innerHTML = ''; word.append(el('div', null, `“${o.word}.”`), el('small', null, 'Everything stops.')); word.classList.remove('hide'); }
      if (type === 'red') { word.innerHTML = ''; word.append(el('div', null, '“Red.”'), el('small', null, 'Everything stops.')); word.classList.remove('hide'); }
      if (type === 'light') { if (d.color === 'yellow') drawYellow(d.why); sync(); }
      if (type === 'end') { result = d; setTimeout(close, d.outcome === 'word' || d.outcome === 'red' ? 2600 : 1400); }
      if (type === 'hit' && root.Sound) root.Sound.impact(d.implement, { strength: d.strength, cushion: d.cushion });
      if (type === 'hit' && F) counted();
      if (type === 'hit' && WARM && !counting) warmHits++;
      if (type === 'hit' && OFFER && OFFER.on.includes(d.implement)) offerHits++;
      if (type === 'state' || type === 'cover' || type === 'pin' || (type === 'hit' && d.hits === 1)) sync();
    });
    let result = null, raf = 0, last = performance.now(), faceKey = '', T = 0, lightsT = 0, shownAt = c.st.position, fadeIn = 0;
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
      } else if (!PLAY && left > 1 && R() < LOSE(c.distress())) {
        // (too much to keep track of: no number, only the sound of it)
        F.lost++; F.pending = { sour: false, lost: true }; speak('sub', 'count_lost', {}, null, 'hurt');
      } else if (PART && PART.chef && left > 1 && R() < CHEF_MISS(c.distress())) {
        // (the kitchen: a number, and no "Chef")
        F.pending = { sour: false, chef: true }; speak('sub', 'count_noChef', { num: num(F.counted + 1) });
      } else if (PART && PART.shh && F.shh < SHH_MAX && c.distress() >= 0.9 && R() < 0.5) {
        // (the library: counted, but cried out)
        F.counted++; F.loud = true; F.loudAt = F.since; speak('sub', 'loud', { num: num(F.counted) }, null, 'hurt');
      } else { F.counted++; speak('sub', F.counted >= F.total ? K('countLast') : K('count'), { num: num(F.counted) }); }
      sync();
    }
    const CHEF_MISS = d => Math.min(0.35, 0.12 + 0.2 * Math.max(0, d - 0.5)), SHH_MAX = 6;
    // (Shh: it's a library. One more)
    function shh() {
      if (!F || !F.loud || F.done) return;
      F.loud = false; F.total++; F.extra++; F.shh++;
      speak('you', 'shh', {}, 0); speak('sub', 'shhd', {}, 1.0, 'hurt'); sync();
    }
    // (you call out the missed count: that one doesn't count, so it's one more; in fun they grin at it, sour they mutter)
    function callOut() {
      if (!F.pending || F.since < 0.6 || F.done) return;
      const m = F.pending; F.pending = null; F.total++; F.extra++;
      speak('you', m.chef ? 'count_remindChef' : K('remind'), {}, 0); speak('sub', m.chef ? 'count_remindedChef' : K(m.sour ? 'remindedSour' : 'reminded'), {}, 1.1, m.sour ? 'defiant' : !PLAY ? 'hurt' : 'smug');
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
      if (F.next && !c.swing) { F.next = false; if (!F.done && c.strike()) sync(); }
      if (F.loud && F.since > 3) { F.loud = false; sync(); }
      if (F.q.length && (F.q[0].t -= dt) <= 0) { show(F.q.shift()); sync(); }
      // (a missed count you let go by: they catch up on their own, after a moment)
      if (F.pending && F.since > 4 && !c.swing && !F.called && !c.st.red) {
        const m = F.pending; F.pending = null; F.missed++; F.counted++;
        speak('sub', K(m.sour ? 'countSelfSour' : 'countSelf'), { num: num(F.counted) }, 0, m.sour ? 'defiant' : null); sync();
      }
      // (the count done: that's it; or, where it can move, yours to say: back across your knee, or that's enough)
      if (!F.done && !F.called && !c.st.red && F.counted >= F.total && !F.pending && !F.loud && !F.q.length && !c.swing) { F.done = true; if (PART) sync(); else if (MOVES) setTimeout(() => { if (F && F.done && !result) uncount(); }, 900); else setTimeout(() => { c.end(); sync(); }, 600); }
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
      if (counting && !PLAY) {
        syncF(); hard.draw(); segs.forEach(f => f()); drawClothes();
        const off = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red || F.done || !!(c.st.act && c.st.act.move) || !!PF;
        // (how hard keeps its buttons, so it's set as it is now, not left as it was; the rest are drawn afresh, with their own reasons to be off)
        for (const b of hard.box.querySelectorAll('button')) b.disabled = off;
        for (const b of [areaS, sideS, clothes].filter(x => x.isConnected).flatMap(x => [...x.querySelectorAll('button')])) b.disabled = b.disabled || off;
        const after = !!(MOVES || PART) && F.done && !F.called && c.st.phase === 'turn' && !c.st.ending && !c.st.word && !c.st.red;
        afterBox.classList.toggle('hide', !after); backB.textContent = c.st.position !== 'otk' ? 'Back across my knee' : c.st.implement !== 'hand' ? 'Finish with my hand' : 'Carry on with my hand';
        cntBox.classList.add('hide'); toolBox.classList.add('hide');
        return;
      }
      if (counting) {
        drawClothes();
        const off = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red || F.done || F.called || !!c.st.act;
        for (const b of cl.querySelectorAll('button')) b.disabled = b.disabled || off;
        return syncF();
      }
      runB.textContent = c.st.running ? 'Stop' : 'Spank'; runB.classList.toggle('on', c.st.running);
      sootheB.classList.toggle('on', !!c.st.soothe); creamB.classList.toggle('on', !!(c.st.cream || c.st.creamNext));
      const busy = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red;
      for (const b of ctl.querySelectorAll('button')) b.disabled = busy;
      askB.disabled = busy || !c.lights || c.lights.color !== 'green';
      pace.draw(); hard.draw(); segs.forEach(f => f()); drawClothes();
      if (!c.hits) creamB.disabled = true;
      if (busy || (c.st.act && c.st.act.move)) for (const b of ctl.querySelectorAll('button')) b.disabled = true;
      if (toolRow) {
        const off = busy || c.covering || !!c.st.act;
        for (const k of TOOLS) {
          toolB[k].classList.toggle('on', c.st.implement === k); toolB[k].classList.toggle('locked', locked(k)); toolB[k].disabled = off || locked(k);
          const tt = pn(IMPL[k] + (askable(k) ? ': new, ask first' : locked(k) ? ': not yet' : '')); if (toolB[k].title !== tt) { toolB[k].title = tt; toolB[k].setAttribute('aria-label', tt); }
        }
        posB.textContent = c.st.position === 'arm' ? 'Over your lap' : 'Over the sofa'; posB.disabled = moreB.disabled = off;
        fitTools();
      }
      if (partB) partB.disabled = busy || !partReady();
      if (countB) countB.disabled = busy || !countReady();
      if (PF) for (const b of ctl.querySelectorAll('button')) b.disabled = true;
      if (cntOpen && (busy || c.covering)) cntOpen = false;
      cntBox.classList.toggle('hide', !cntOpen);
      if (toolsOpen && (busy || c.covering || c.st.act)) toolsOpen = false;
      toolBox.classList.toggle('hide', !toolsOpen);
      if (askOpen && (busy || c.covering || c.st.act)) askOpen = null;
      askBox.classList.toggle('hide', !askOpen);
      if (offerState === 'open' && (busy || c.covering)) offerState = 'done';
      offerBox.classList.toggle('hide', offerState !== 'open');
      if (askWait || offerState === 'open') for (const b of ctl.querySelectorAll('button')) b.disabled = true;
      cover.classList.toggle('hide', !c.covering);
    }
    function syncF() {
      const busy = c.st.phase !== 'turn' || !!c.st.ending || c.st.word || c.st.red, off = busy || F.done || F.called;
      // (Smack: one at a time, when the last has landed and been counted; calling out the count: only for one they didn't count)
      // (the role's part: never greyed between strokes; one pressed mid-swing goes as soon as the last is done. How soon is yours to judge)
      smackB.disabled = off || !!c.st.act || !!PF || (!(PART && partDone) && (!!c.swing || F.q.length > 0 || (!!F.pending && F.since < 0.6)));
      callB.disabled = off || !F.pending || F.since < 0.6;
      if (shhB) shhB.disabled = off || !F.loud;
      attBox.classList.toggle('hide', F.attitude < 2); attB.disabled = off;
      endB.disabled = busy || F.called;
      const t = `Counted ${F.counted} of ${F.total}` + (F.extra ? ` · ${F.extra === 1 ? 'one' : num(F.extra)} added back` : '');
      if (countL.textContent !== t) countL.textContent = t;
      cover.classList.toggle('hide', !c.covering);
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      // (the card over the dark, before the role's part: held still till it's read)
      if (!result && !(PF && PF.stage === 'talk')) { c.update(dt); if (counting) forfeitStep(dt); }
      if (switching && !c.st.act && !result) { owedStep(); sync(); }
      if (want && !c.st.swing && !result) { goWant(); sync(); }
      if (countB && !counting && !switching && !cntOpen && countB.disabled === countReady()) sync();
      if (offerReady()) offerNow();
      if (counting && !result) syncF();
      if (o.lights && !result && (lightsT -= dt) <= 0) { lightsT = 0.25; syncLights(); }
      const D = c.distress(); fill.style.width = Math.min(100, D / MAX * 100) + '%'; const bt = BAND_SHORT[c.band()] || c.band(); if (bandLab.textContent !== bt) bandLab.textContent = bt;
      const ph = c.phase(), live = !['over', 'word', 'ending', 'red', 'moving'].includes(ph.key);
      phase.textContent = pn(counting && live ? (F.called ? 'Attitude' : `${FF.label || 'Forfeit'}: ${F.counted} of ${F.total}`) : WARM && live && !counting ? `${FF.label || 'Forfeit'}: warming up` : ph.label);
      const f = counting && F.face && !c.st.word && !c.st.red ? F.face : c.face(), bl = c.blush > 0.3 ? 1 : 0, key = f + bl;
      // (moved: the view goes dark as they get up, and comes up again with them where they're going)
      const A = c.st.act, away = A && A.move && A.move.from !== A.move.position;
      if (c.st.position !== shownAt) { shownAt = c.st.position; fadeIn = 0.5; }
      if (PF) partFade(dt);
      const op = PF ? PF.op : away ? Math.max(0, 1 - A.t / 0.5) : fadeIn > 0 ? 1 - (fadeIn = Math.max(0, fadeIn - dt)) / 0.5 : 1;
      cv.style.opacity = op < 1 ? String(op) : '';
      if (key !== faceKey) { faceKey = key; const P = Figure.portrait(o.look, { body: o.body, expr: f, blush: !!bl }); Pix.toCanvas(P.data, P.w, P.h, face); }
      if (saidT > 0) { saidT -= dt; if (saidT <= 0) said.classList.add('gone'); }
      V.draw({ t: T, position: c.st.position, swing: c.swing, area: c.st.area, implement: c.st.implement, soothe: (c.st.soothe || c.st.cream) && !c.swing, salve: c.creamed, clothes: c.clothes, marks: c.marks,
        squirm: c.squirm(), fight: c.fight(), covering: c.covering, pinned: c.pinned, hits: c.hits });
      raf = requestAnimationFrame(frame);
    }
    function close() {
      cancelAnimationFrame(raf); unsteady(); window.removeEventListener('resize', refit); wrap.remove();
      // (every count in it, together)
      const all = rounds.concat(F ? [F] : []), sum = k => all.reduce((a, x) => a + (x[k] || 0), 0);
      if (all.length && result) result.forfeit = { counted: sum('counted'), total: sum('total'), extra: sum('extra'), forgot: sum('forgot'), missed: sum('missed'), lost: sum('lost'), attitude: sum('attitude'), shh: sum('shh'), called: all.some(x => x.called) };
      if (result && PART) result.part = { done: partDone, n: PART.n, implement: PART.implement };
      if (result && GATE) result.gate = gateRes;
      resolve(result);
    }
    sync(); raf = requestAnimationFrame(frame);
  });
}
root.Spank = { open };
})(typeof window !== 'undefined' ? window : globalThis);
