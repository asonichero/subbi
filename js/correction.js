// Subbi: a spanking, played. This is the logic of Thorn's js/session.js (after Fenwick Hall's, Project Meridian's and Little Red's Lessons'
// before it) with the three.js posing taken out, so the 2D scene can draw it however it likes. It keeps, unchanged in its workings:
//
// - runs of smacks on a toggle, at the pace and strength set, alternating sides or on one, on the area chosen (cheek, sit spot, thighs),
//   with the swing's own timing, so the hand waits raised (and dread builds) and dwells on contact;
// - the pain model (js/pain.js), marks by implement, clothing that takes the edge off the sting;
// - how they fight it: agitation rising through the bands, and the fight going out of them past the edge until they still;
// - defiance, and what it does: pride holding back what they show, and (across the knee) a hand back over
//   their seat. The first time you tell them to move it; the second time you hold the wrist at the small of their back. Each smack drains
//   defiance into compliance, or into resentment where it's harsh. At the break it goes out of them all at once;
// - their lines, as the bands are crossed (js/lines.js), and their word: past the too-harsh bar it's called and everything stops at once,
//   and nothing can override it;
// - the end: you soothe them, then dress them, then aftercare (the world's: js/world.js); and the result Thorn's summary reads.
//
// Subbi's changes: it's deterministic (an Rng in place of Math.random; delays counted in update() rather than setTimeout); the hand
// back over the seat waits for you by default (opts.coverWaits); implements are limited by their terms (profile.limits); and they blush
// rather than respond (no sexual content).
//
//   const c = Correction.create({ profile, rel, position: 'otk' | 'table' | 'worktop', implement, clothes: { top, bottoms, under }, marks, rng,
//     voice: { react(key) → line | null, you(key) → line | null }, coverWaits, covers (false: no hand back over their seat) })
//   c.run(on?) · c.strike() (one smack) · c.stop() (up they get, as it is) · c.set({ pace, strength, side, area, soothe }) · c.cream(on) (lowering what's in the way first) · c.implement(k) · c.implements() · c.dress({ top, bottoms, under })
//   · c.handDown() · c.takeHand() · c.end() · c.callWord() · c.update(dt) · c.on(fn)
//   events: 'say' { who: 'you' | 'sub', key, text } · 'hit' {…} · 'cover' · 'pin' · 'break' · 'word' · 'end' (the result)
//   read: c.distress() · c.band() · c.phase() → { key, label } · c.face() · c.fight() · c.agitation() · c.squirm() · c.defiance() · c.receptive
//   · c.covering · c.pinned · c.swing · c.clothes · c.marks · c.blush · c.st · c.result
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const r2 = x => Math.round(x * 100) / 100;
const TIMES = { lift: 0.42, hold: 0.14, strike: 0.1, contact: 0.24, back: 0.4 };
const BANDS = ['composed', 'flinching', 'struggling', 'close to the edge of resistance', 'past the edge of resistance', 'too harsh'];
const FACE = ['wince', 'gritted', 'gritted', 'crying'];
const AREAS = ['cheek', 'sitspot', 'thighs'];
const SPOTS = ['cheekL', 'cheekR', 'sitspotL', 'sitspotR', 'thighsL', 'thighsR'];
const POSITIONS = ['otk', 'table', 'worktop'];
// (which implements each position allows. Thorn has the paddle and the belt standing only, over the table or at the worktop; Subbi's one
// view is across your knee, so here every implement goes anywhere, the belt doubled over in your hand)
const WHERE = { hand: POSITIONS, hairbrush: POSITIONS, paddle: POSITIONS, belt: POSITIONS };
// (after a hand back over the seat is dealt with, it can't come back until this many more smacks)
const COVER_GAP = 12;
// (Thorn: what each implement leaves where it lands, per smack at full strength: on the spot struck, on the same area's other side, on the
// other areas of the side struck, and of the other side)
const MARKS = { hand: [0.032, 0, 0.005, 0], hairbrush: [0.05, 0, 0.006, 0], paddle: [0.04, 0.03, 0.012, 0.01], belt: [0.038, 0.036, 0.006, 0.006] };
// (what clothes take off the sting, as Thorn's session has it: trousers or a skirt over it, and underwear, which doesn't reach the thighs)
const CUSHION = { bottoms: 0.4, under: 0.12 };
const DRESS_TIME = 0.9;

function create(opts) {
  const Pain = use('Pain', './pain.js'), Sub = use('Sub', './sub.js'), Rng = use('Rng', './rng.js');
  const o = opts || {}, profile = o.profile, rng = o.rng || Rng.create(1);
  const V = Object.assign({ react: () => null, you: () => null }, o.voice || {});
  const listeners = [], emit = (type, data) => listeners.forEach(f => f(type, data));
  const position = POSITIONS.includes(o.position) ? o.position : 'otk';
  const st = { phase: 'turn', running: false, pace: 1, strength: 1, side: 'alt', nextSide: 'R', area: 'cheek', soothe: false, cream: false, creamNext: false, position,
    implement: 'hand', word: false, swing: null, ending: null, act: null, t: 0 };
  const coverWaits = o.coverWaits !== false, covers = o.covers !== false;

  // ── Who: their pain, where they are with you, and what they bring to it (Thorn's setRel) ──
  const c01 = x => clamp(+x || 0, 0, 1), rel0 = o.rel || {};
  const rel = { submission: c01(rel0.submission), desire: c01(rel0.desire), comfort: c01(rel0.comfort),
    defiance: rel0.defiance == null ? profile.meters.wilfulness : c01(rel0.defiance), resentment: c01(rel0.resentment) };
  const wrig0 = Sub.wriggle(profile);
  const P = { pain: Pain.createPain(profile.pain), rel, hits: 0, peak: 0, said: {}, bandSeen: 0, blush: 0,
    wrig: wrig0 + (1 - wrig0) * 0.5 * rel.comfort, def0: clamp(rel.defiance + 0.5 * rel.resentment, 0, 1), def: 0, gain: { compliance: 0, resentment: 0 },
    rx: { fight: 1, ff: 1, A: 0, pride: 0, cover: null, coverEnd: null, pinOn: false, cool: 0, broke: 0, afterStill: 0, flick: 0, n: { covers: 0 } } };
  P.def = P.def0; P.cream = 0; P.creamT = 0;      // (the cream: how much is on, for the sheen; and how long it's been worked in since the last smack)
  const clothes = Object.assign({ top: 'down', bottoms: 'up', under: 'up' }, o.clothes || {});
  const marks = {}; for (const k of SPOTS) marks[k] = c01(o.marks && o.marks[k]);
  const used = new Set();

  // ── Delays, counted in update() ──
  const timers = [];
  const later = (sec, fn) => timers.push({ at: st.t + sec, fn });
  let sayCool = 0;
  function say(who, key, text) { if (!text) return; emit('say', { who, key, text }); sayCool = 2.2; }
  const sayYou = key => say('you', key, V.you(key));
  const saySub = key => say('sub', key, V.react(key));

  // ── What it's given with, within their terms and the position ──
  const allowed = k => !!(WHERE[k] && WHERE[k].includes(st.position) && Sub.allows(profile, 'spanking', k));
  function implement(k, quiet) {
    if (!allowed(k) || st.implement === k || st.phase !== 'turn' || st.ending || st.word) return false;
    st.implement = k;
    if (!quiet) { sayYou(k); if (k !== 'hand') later(1.5, () => { if (st.phase === 'turn' && !st.word) saySub(k); }); }
    emit('state'); return true;
  }
  if (o.implement) implement(o.implement, true);

  // ── How they fight it (Thorn's react, without the springs: agitation and the fight in them, for the sprite to draw) ──
  function react(dt) {
    const R = P.rx, D = P.pain.distress();
    const sub = P.rel.submission, com = P.rel.comfort, still = Pain.PAIN.STILL - 0.12 * sub;
    const tgt = 1 - sm(still - 0.4, still, D);
    R.fight += (tgt - R.fight) * (tgt < R.fight ? 1 - Math.exp(-dt * 2) : dt * (1 + 2 * com) / 45);
    R.fight = clamp(R.fight, 0, 1); R.ff = R.fight;
    R.A = sm(0.15, 0.95, D) * lerp(0.05, 1, R.ff);
    defy(dt, D);
  }
  // ── Defiance: what they do on purpose, until it breaks (Thorn's defy) ──
  const coverReady = () => (P.rx.coverEnd == null || P.hits - P.rx.coverEnd >= COVER_GAP) && sayCool <= 0;
  function startCover() {
    const R = P.rx; R.cover = { t: 0, dur: 1.3 + 0.6 * rng.next(), said: false, held: coverWaits, done: false, take: false }; R.n.covers++;
    if (coverWaits) st.running = false;
    emit('cover', { n: R.n.covers, held: coverWaits });
  }
  function defy(dt, D) {
    const R = P.rx, dfy = P.def, otk = st.position === 'otk', sub = P.rel.submission;
    R.pride = dfy * (1 - sm(0.7, 1.05, D));
    R.cool -= dt; R.broke -= dt;
    const free = !st.ending && !st.act && st.phase === 'turn' && !st.word && R.ff > 0.4 && R.cool <= 0 && !R.cover;
    const w = dfy * (1 - 0.6 * sub);
    // (Subbi; Thorn: 0.1 a second. The scene's quicker here, so the window for it is shorter, and they reach back sooner in it.)
    if (covers && free && dfy > 0.25 && D > 0.3 && otk && !R.pinOn && coverReady() && rng.chance(dt * 0.25 * w)) startCover();
    if (R.cover) {
      const c = R.cover; c.t += dt;
      if (!c.said && !c.held && c.t > 0.5) { c.said = true; sayYou(R.n.covers >= 2 ? 'pin' : 'hands'); }
      if (!c.held && c.t >= c.dur) {
        R.cover = null; R.cool = 2.5; R.coverEnd = P.hits;
        if (c.take || (!coverWaits && R.n.covers >= 2)) { R.pinOn = true; emit('pin'); }
      }
    }
    if (st.ending || st.phase !== 'turn') R.pinOn = false;
  }
  // (your two ways with a hand over the seat: tell them to move it, or take the wrist and hold it from then on)
  function handDown() {
    const c = P.rx.cover; if (!c || c.done) return false;
    c.done = true; c.held = false; if (!c.said) { c.said = true; sayYou('hands'); } c.dur = c.t + 0.6; emit('state'); return true;
  }
  function takeHand() {
    const c = P.rx.cover; if (!c || c.done) return false;
    c.done = true; c.held = false; c.said = true; sayYou('take'); c.dur = c.t + 0.6; c.take = true; emit('state'); return true;
  }
  // What a smack takes out of their defiance, and what that becomes (Thorn's drain, unchanged). It can't fall further than how much it hurts
  // allows; each smack takes a share of what's left. Drained inside the edge it becomes compliance; drained by going well past it, or by
  // main force (full strength), resentment. Smacks run on long after they've stilled are resented too.
  function drain(r) {
    const R = P.rx, D = P.pain.distress(), was = P.def;
    const brk = 0.85 + 0.35 * P.def0 - 0.3 * P.rel.submission, tgt = P.def0 * (1 - sm(0.3, brk, D));
    if (tgt < P.def) P.def += (tgt - P.def) * 0.4;
    const x = was - P.def, h = Math.max(sm(1.1, 1.6, D), 0.5 * sm(1.25, 1.5, st.strength));
    P.gain.compliance += x * (1 - h); P.gain.resentment += x * h;
    if (P.def < 0.05 && R.ff < 0.35) { if (++R.afterStill > 5) P.gain.resentment += 0.012 * r; } else R.afterStill = 0;
    if (P.def0 >= 0.35 && was >= 0.2 && P.def < 0.2 && !P.said.yield) { P.said.yield = 1; R.broke = 2.4; emit('break'); return true; }
    return false;
  }

  // ── Smacks ──
  const canRun = () => st.phase === 'turn' && !st.word && !P.pain.tooHarsh && !st.act && !st.ending && !(P.rx.cover && P.rx.cover.held);
  const canStrike = () => canRun() && !P.rx.cover;
  function pickSide() { const s = st.side === 'alt' ? st.nextSide : st.side; if (st.side === 'alt') st.nextSide = st.nextSide === 'R' ? 'L' : 'R'; return s; }
  function startSwing() { if (!canStrike() || st.swing) return false; st.swing = { phase: 'lift', t: 0, side: pickSide(), waited: 0 }; return true; }
  const cushion = () => { let left = 1; if (clothes.bottoms === 'up') left *= 1 - CUSHION.bottoms; if (clothes.under === 'up' && st.area !== 'thighs') left *= 1 - CUSHION.under; return 1 - left; };
  const mark = (k, amt) => { marks[k] = clamp(marks[k] + amt, 0, 1); };
  function impact(sw) {
    const key = st.area + sw.side, tender = marks[key], imp = st.implement, cu = cushion();
    const hit = P.pain.hit({ implement: imp, strength: st.strength, speed: st.pace, raised: sw.waited * (1 - 0.6 * P.rel.comfort), tender, cushion: cu });
    used.add(imp);
    const mk = MARKS[imp] || MARKS.hand, other = sw.side === 'L' ? 'R' : 'L', km = st.strength * (1 - 0.6 * cu);
    mark(key, mk[0] * km); if (mk[1]) mark(st.area + other, mk[1] * km);
    for (const a of AREAS) if (a !== st.area) { mark(a + sw.side, imp === 'hand' ? mk[2] * st.strength : mk[2] * km); if (mk[3]) mark(a + other, mk[3] * km); }
    P.hits++; P.peak = Math.max(P.peak, P.pain.distress()); P.rx.flick = 0.45; P.cream *= 0.4; P.creamT = 0;
    P.blush = Math.min(1, P.blush + 0.01 * st.strength * (0.5 + P.rel.desire) * (1 - 0.5 * cu));
    const broke = drain(hit.reaction);
    emit('hit', { side: sw.side, area: st.area, implement: imp, strength: st.strength, pain: hit.pain, reaction: hit.reaction, cushion: cu, distress: P.pain.distress(), band: BANDS[bandIndex()], hits: P.hits, broke });
    scripted();
  }
  function advance(dt) {
    const sw = st.swing; if (!sw) { if (st.running && canStrike()) startSwing(); return; }
    sw.t += dt * st.pace;
    const go = ph => { sw.phase = ph; sw.t = 0; };
    switch (sw.phase) {
      case 'lift': if (sw.t >= TIMES.lift) go('hold'); break;
      case 'hold': sw.waited = sw.t; if (sw.t >= TIMES.hold) go(canStrike() ? 'strike' : 'back'); break;
      case 'strike': if (sw.t >= TIMES.strike) { go('contact'); impact(sw); } break;
      case 'contact': if (sw.t >= TIMES.contact) { if (st.running && canStrike()) { sw.side = pickSide(); sw.waited = 0; go('rise'); } else go('back'); } break;
      case 'rise': if (sw.t >= TIMES.lift) go('hold'); break;
      case 'back': if (sw.t >= TIMES.back) st.swing = null; break;
    }
  }
  const bandIndex = () => { const d = P.pain.distress(); return d < 0.3 ? 0 : d < 0.6 ? 1 : d < 0.9 ? 2 : d < 1 ? 3 : d < Pain.PAIN.TOO_HARSH ? 4 : 5; };

  // ── Their words, as it goes (Thorn's scripted) ──
  function scripted() {
    const b = bandIndex(), dfy = P.def > 0.4;
    if (P.said.yield === 1) { P.said.yield = 2; saySub('yield'); return; }
    if (P.hits === 1 && !P.said.first) { P.said.first = 1; saySub(dfy ? 'defy' : 'first'); return; }
    const keys = [null, 'flinching', 'struggling', 'edge', 'past'];
    if (b > P.bandSeen && b <= 4) { P.bandSeen = b; if (keys[b] && !P.said[keys[b]]) { P.said[keys[b]] = 1; saySub(dfy && b <= 2 ? 'defy' : keys[b]); return; } }
    if (dfy) { if (b >= 1 && sayCool <= 0 && rng.chance(0.16 * P.def)) saySub('defy'); return; }
    if (P.rx.ff < 0.5) { if (sayCool <= 0 && rng.chance(0.05)) saySub('spent'); return; }
    const often = 0.12 * (0.4 + 0.6 * P.rx.ff) * (1 + P.rel.comfort);
    if (!P.said.flushed && P.rel.desire > 0.3 && P.blush > 0.25 && sayCool <= 0) { P.said.flushed = 1; if (V.react('flushed')) { saySub('flushed'); return; } }
    if (b >= 2 && sayCool <= 0 && rng.chance(often)) saySub(rng.chance(0.7 * P.rel.submission) ? 'accept' : 'plead');
  }

  // ── Clothes: each layer changed takes a moment, and stops a run. Under can't come down with the bottoms still up, nor the bottoms go up
  // over it lowered. ──
  function dress(want) {
    if (st.phase !== 'turn' || st.word || (st.ending && st.ending.stage !== 'dress')) return false;
    const w = want || {}, next = Object.assign({}, clothes, w);
    if (next.under === 'down' && next.bottoms === 'up') { if (w.bottoms === 'up') next.under = 'up'; else next.bottoms = 'down'; }
    const layers = ['top', 'bottoms', 'under'].filter(k => next[k] !== clothes[k]);
    if (!layers.length) return false;
    st.running = false; st.act = { t: 0, dur: DRESS_TIME * layers.length, to: next };
    emit('state'); return true;
  }
  function acting(dt) { const A = st.act; if (!A) return; A.t += dt; if (A.t >= A.dur) { Object.assign(clothes, A.to); st.act = null; if (st.creamNext) { st.creamNext = false; if (bare()) creamOn(); } emit('state'); } }
  // ── The cream: on bare skin (lowering what's in the way first), rubbed in as soothing is; it takes the sting down faster. Worked in after the
  // last smack, they're seen to (result.salve: World.salve's four hours' ease). ──
  const bare = () => clothes.bottoms === 'down' && clothes.under === 'down';
  function creamOn() { st.cream = true; st.soothe = false; st.running = false; if (!P.said.cream) { P.said.cream = 1; sayYou('salve_on'); later(1.2, () => { if (st.cream) saySub('salve_cool'); }); } }
  function cream(on) {
    if (st.phase !== 'turn' || st.word || (st.ending && st.ending.stage !== 'soothe')) return false;
    if (!on) { st.cream = false; st.creamNext = false; emit('state'); return true; }
    if (!P.hits) return false;
    if (st.ending && !bare()) return false;
    st.running = false; st.soothe = false;
    if (bare()) creamOn(); else { st.creamNext = true; dress({ bottoms: 'down', under: 'down' }); }
    emit('state'); return true;
  }

  // ── The end: yours (you put down whatever's in your hand, soothe them with it, then dress them), or their word (it stops at once) ──
  function end() {
    if (st.phase !== 'turn' || st.ending || st.word) return false;
    const put = st.implement !== 'hand';
    st.running = false; st.ending = { t: 0, stage: put ? 'put' : 'soothe' }; st.soothe = !put && !st.cream; emit('state'); return true;
  }
  function ending(dt) {
    const E = st.ending; E.t += dt;
    if (E.stage === 'put' && E.t > 0.6 && !st.swing) {
      st.implement = 'hand'; E.stage = 'soothe'; E.t = 0; st.soothe = !st.cream; emit('state');
    } else if (E.stage === 'soothe' && E.t > 2.8 && !st.swing && !st.creamNext && !st.act) {
      st.soothe = false; st.cream = false; E.stage = 'dress';
      if (!dress({ top: 'down', bottoms: 'up', under: 'up' })) { st.ending = null; finish('done'); }
    } else if (E.stage === 'dress' && !st.act) { st.ending = null; finish('done'); }
  }
  function callWord() {
    if (st.word || st.phase !== 'turn') return false;
    st.word = true; st.running = false; st.soothe = false; st.cream = false; st.creamNext = false; st.ending = null; st.act = null;
    P.gain.resentment += 0.12;      // (taken past what they could bear: over-correction is resented)
    emit('word', { word: profile.word }); saySub('word');
    later(0.9, () => finish('word'));
    return true;
  }
  let result = null;
  function finish(outcome) {
    if (result) return;
    st.running = false; st.soothe = false; st.cream = false; st.phase = 'done';
    if (outcome === 'done') saySub('end');
    const pk = P.peak;
    result = { outcome, hits: P.hits, peak: r2(pk), band: BANDS[pk < 0.3 ? 0 : pk < 0.6 ? 1 : pk < 0.9 ? 2 : pk < 1 ? 3 : pk < Pain.PAIN.TOO_HARSH ? 4 : 5], position: st.position,
      defiance: { from: r2(P.def0), to: r2(P.def) }, compliance: r2(P.gain.compliance), resentment: r2(Math.min(1, P.gain.resentment)),
      implements: [...used], marks: Object.assign({}, marks), duration: r2(st.t), covers: P.rx.n.covers, broke: !!P.said.yield, salve: outcome === 'done' && P.creamT >= 1.5 };
    emit('end', result);
  }

  // ── Each frame ──
  function update(dt) {
    st.t += dt; sayCool -= dt;
    for (let i = 0; i < timers.length; i++) if (timers[i].at <= st.t) { const T = timers.splice(i--, 1)[0]; T.fn(); }
    if (st.phase !== 'turn') return;
    acting(dt); if (st.ending) ending(dt);
    advance(dt);
    const onSkin = !!(st.swing && st.swing.phase === 'contact');
    P.pain.update(dt, onSkin);
    if (st.soothe && !st.swing) P.pain.soothe(dt * (1 + P.rel.comfort) * (1 - 0.5 * P.def));
    if (st.cream && !st.swing) { P.pain.soothe(1.5 * dt * (1 + P.rel.comfort) * (1 - 0.5 * P.def)); P.cream = Math.min(1, P.cream + dt / 2); P.creamT += dt; }
    P.blush *= Math.exp(-dt / 150);
    P.rx.flick -= dt;
    react(dt);
    if (P.pain.tooHarsh && !st.word) callWord();
    if (st.soothe && !st.swing && !P.said.soothe && sayCool <= 0 && !st.word) { P.said.soothe = 1; saySub('soothe'); }
  }
  // (placed: what you say, and their way in, unless they're far more defiant than usual)
  later(0.3, () => { sayYou('place:' + st.position); later(1.6, () => saySub(P.def0 > 0.5 ? 'defy' : 'start')); });

  // ── Where it's got to (Thorn's HUD), and the face to draw ──
  function phase() {
    const R = P.rx;
    if (st.phase === 'done') return result && result.outcome === 'word' ? { key: 'word', label: `Stopped: ${profile.word}` } : { key: 'over', label: 'Over' };
    if (st.word) return { key: 'word', label: `Stopped: ${profile.word}` };
    if (st.ending) return { key: 'ending', label: st.ending.stage === 'put' ? `Ending: the ${st.implement} down` : st.ending.stage === 'soothe' ? (st.cream ? 'Ending: the cream' : 'Ending: soothing') : 'Ending: dressing' };
    if (st.cream) return { key: 'cream', label: 'The cream' };
    if (st.act) return { key: 'dressing', label: 'Clothes' };
    if (!P.hits) return { key: 'placed', label: 'Placed' };
    if (R.cover && !R.cover.done) return { key: 'covering', label: 'Covering: a hand back over {their} seat' };
    if (R.broke > 0) return { key: 'breaking', label: 'Breaking' };
    if (P.def0 > 0.05 && P.def >= 0.2) return R.pride > 0.35 ? { key: 'pride', label: 'Pride: holding it in' } : { key: 'defiance', label: 'Defiance' };
    if (R.fight < 0.3) return { key: 'spent', label: 'Spent: time to wind down' };
    if (P.pain.distress() >= 0.6) return { key: 'receptive', label: 'Receptive' };
    return { key: 'settling', label: 'Settling' };
  }
  function face() {
    const b = bandIndex(), D = P.pain.distress(), R = P.rx;
    if (st.word) return 'crying';
    let e = b === 0 ? 'calm' : FACE[Math.min(3, b - 1)];
    if (R.flick > 0) e = FACE[Math.min(3, b)];
    if (D >= Pain.PAIN.EDGE) e = R.flick > 0 || D >= Pain.PAIN.CRYING ? 'crying' : 'teary';
    if ((st.soothe || st.cream) && !st.swing && b <= 2) e = b === 0 || P.rel.desire > 0.35 ? 'shy' : 'teary';
    if (P.def > 0.35 && b <= 3) e = (st.soothe || st.cream) && !st.swing ? 'pout' : R.flick > 0 ? (b >= 2 ? 'gritted' : 'wince') : b >= 2 ? 'gritted' : 'defiant';
    if (R.broke > 0) e = 'crying';
    return e;
  }

  return {
    st, on: f => listeners.push(f), update, end, callWord, implement: k => implement(k), dress, handDown, takeHand,
    implements: () => Object.keys(WHERE).filter(allowed),
    run(on) { if (on == null) on = !st.running; if (on && (!canRun() || st.soothe || st.cream || st.creamNext)) return false; st.running = !!on; emit('state'); return true; },
    // (one smack, on its own: lifted, held, and brought down, then the hand back)
    strike() { if (st.running || st.swing || st.soothe || st.cream || st.creamNext || !canStrike()) return false; return startSwing(); },
    // (stopped where it is, and up they get: no soothing, no dressing; the outcome is 'stopped')
    stop() { if (st.phase !== 'turn' || st.word || result) return false; st.ending = null; st.act = null; st.swing = null; finish('stopped'); return true; },
    cream,
    set(v) {
      if (st.phase !== 'turn') return;
      if ('pace' in v) st.pace = clamp(+v.pace, 0.5, 2);
      if ('strength' in v) st.strength = clamp(+v.strength, 0.5, 1.5);
      if (['alt', 'L', 'R'].includes(v.side)) st.side = v.side;
      if (AREAS.includes(v.area)) st.area = v.area;
      if ('soothe' in v && !st.ending && !st.word) { st.soothe = !!v.soothe; if (st.soothe) { st.running = false; st.cream = false; st.creamNext = false; } }
      emit('state');
    },
    distress: () => P.pain.distress(), band: () => BANDS[bandIndex()], harshAt: Pain.PAIN.TOO_HARSH, phase, face,
    fight: () => P.rx.fight, agitation: () => P.rx.A, squirm: () => P.rx.A * P.wrig, defiance: () => P.def,
    get receptive() { return P.def < 0.2; }, get covering() { return !!(P.rx.cover && !P.rx.cover.done); }, get pinned() { return P.rx.pinOn; },
    get swing() { return st.swing ? { phase: st.swing.phase, t: st.swing.t, side: st.swing.side } : null; },
    get clothes() { return Object.assign({}, clothes); }, get marks() { return Object.assign({}, marks); }, get blush() { return P.blush; },
    get hits() { return P.hits; }, get creamed() { return P.cream; }, get result() { return result; }, gains: () => Object.assign({}, P.gain),
  };
}

const api = { create, TIMES, BANDS, AREAS, SPOTS, POSITIONS, WHERE, MARKS, CUSHION, COVER_GAP };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Correction = api;
})(typeof window !== 'undefined' ? window : globalThis);
