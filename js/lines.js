// Subbi: what's said. The structure is Thorn's js/lines.js. Each list is dealt like a shuffled pack, so no line comes round again until the
// rest of its list has been said, and never the same one twice running. Lines are filled in for whoever the sub is. The text is written fresh
// for Subbi: the sub talks to you (unseen), in the voice of their style (js/sub.js STYLES), and any gender. Lines can draw on memory: a
// line whose fills can't be made (say, {food} before you've found out their favourite) is passed over for another.
//
// Fills: {name} theirs · {you} what they call you · {word} their safeword · {they} {them} {their} {theirs} {themself} and capitalised, with
// {is} {has} {was} {s} {es} to agree with them · {did}, {Did}: what they did, in their words (ctx.rule) · {rule}: its label · {ago}: when it
// last happened · {food}, {pastime}: once you know them · {chore}: the rule's · any of ctx.fills, and each capitalised ({Together}). What they
// remember comes in ctx.fills from js/world.js (recall), and BACK's lines say it back.
//
//   Lines.say(key, ctx) → a line or null · Lines.fill(text, ctx) → text or null · Lines.voice(ctx) → { react(key), you(key) } (js/correction.js)
//   · Lines.terms(ctx) → steps (js/talk.js) · Lines.after(ctx, outcome, mood) → steps · Lines.did(rule, ctx)
//   ctx: { profile, title, rng?, mem?, now?, rule?, rules?, fills? }
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
// (each list dealt like a shuffled pack: Thorn's pick, with the world's Rng where there is one)
const packs = new WeakMap();
function deal(list, rng) {
  if (list.length < 2) return list[0];
  let P = packs.get(list); if (!P) packs.set(list, (P = { left: [], last: -1 }));
  const rnd = () => (rng ? rng.next() : Math.random());
  if (!P.left.length) { P.left = list.map((_, i) => i).filter(i => i !== P.last); for (let i = P.left.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [P.left[i], P.left[j]] = [P.left[j], P.left[i]]; } }
  P.last = P.left.pop(); return list[P.last];
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// ── What they did, in their own words (for {did}) ──
const DID = {
  bedtime: 'I stayed up', treats: 'I took a treat without asking', tidy: 'I left the room in a state',
  manners: 'I spoke to you like that', telly: 'I had the telly on at a meal', chores: 'I didn’t do the {chore}', shower: 'I skipped my shower', plant: 'I let the plant go dry',
  honesty: 'I lied to you', defied: 'I walked out of my consequence', defiedCorner: 'I came out of the corner before my time was up', bed: 'I didn’t make my bed', told: 'I didn’t do what you asked',
  grounded: 'I had the telly or a game on while I was grounded', playfair: 'I didn’t play fair',
};
const did = (rule, ctx) => (rule ? fill(DID[rule.type] || 'I broke a rule', Object.assign({}, ctx, { rule: null, fills: Object.assign({}, rule.params || {}, ctx && ctx.fills) })) : null);

function fills(ctx) {
  const Sub = use('Sub', './sub.js'), Memory = use('Memory', './memory.js'), Rules = use('Rules', './rules.js');
  const p = ctx.profile, pr = Sub.pronouns(p), F = {};
  F.name = p.name; F.word = p.word; F.you = ctx.title || 'you';
  for (const k in pr) F[k] = pr[k];
  for (const k of ['they', 'them', 'their', 'theirs', 'themself']) F[cap(k)] = cap(pr[k]);
  F.You = cap(F.you);
  const M = ctx.mem;
  if (M && M.known) { if (M.known.food) F.food = M.known.food; if (M.known.pastime) F.pastime = M.known.pastime; }
  if (ctx.rule) {
    if (ctx.rule.params) Object.assign(F, ctx.rule.params);
    F.rule = Rules.label(ctx.rule);
    const d = did(ctx.rule, ctx); if (d) { F.did = d.charAt(0).toLowerCase() + d.slice(1); F.Did = cap(d); }
  }
  if (M && ctx.now != null) { const last = Memory.last(M, 'breach'); if (last) F.ago = Memory.ago(ctx.now - last.t); }
  return given(F, ctx.fills);
}
// (any fill given, capitalised as well, to start a sentence: {Together}, {Streak})
function given(F, X) { X = X || {}; for (const k in X) { const K = cap(k); if (F[K] == null && X[K] == null && typeof X[k] === 'string') F[K] = cap(X[k]); } return Object.assign(F, X); }
// (the text with its fills made, or null if one can't be)
function fill(text, ctx) {
  const F = ctx && ctx.profile ? fills(ctx) : given({}, ctx && ctx.fills);
  let ok = true;
  const out = String(text).replace(/\{(\w+)\}/g, (m, k) => { if (F[k] == null) { ok = false; return m; } return F[k]; });
  return ok ? out : null;
}
// (a list, an entry with a condition: { t: text, if: ctx => bool }, or a single line)
function from(list, ctx) {
  if (list == null) return null;
  if (!Array.isArray(list)) list = [list];
  const ok = list.filter(e => typeof e === 'string' || !e.if || e.if(ctx));
  if (!ok.length) return null;
  // (dealt from the pack, passing over any whose fills can't be made yet)
  for (let tries = 0; tries < ok.length * 2; tries++) {
    const e = ok.length === list.length ? deal(list, ctx.rng) : deal(ok, ctx.rng);
    const t = fill(typeof e === 'string' ? e : e.t, ctx);
    if (t != null) return t;
  }
  for (const e of ok) { const t = fill(typeof e === 'string' ? e : e.t, ctx); if (t != null) return t; }
  return null;
}

// ── The sub's lines, by style; `any` for what's the same for everyone ──
const SUB = {
  any: {
    // (in a spanking, as it goes: Thorn's keys)
    first: ['Oh!', 'Ah—'], plead: ['{You}—', 'Please—'], spent: ['…', 'Mm…', '…'], word: '{word}— {word}, please stop.',
    // (the count done, back across your knee for the hand)
    moved_otk: ['…Okay.', '*a long, shaky breath*', 'Okay— okay. I’m here.'],
    // (in the room)
    greetMorning: ['Morning.', 'Morning, {you}.', 'Is it morning already?'],
    greetDay: ['Hi.', 'Oh— hi.', 'There you are.'],
    greetEvening: ['Evening, {you}.', 'Hi. Long day?', 'You’re back.'],
    greetNight: ['It’s late.', 'Couldn’t sleep either?', 'Hi. Quietly, though.'],
    greetBack: ['You were gone ages.', 'Oh. You’re back. Finally.', 'I wondered when you’d turn up.'],
    greetFond: ['There you are. I was hoping you’d come.', 'Hi. I missed you, a bit.', '{You}. Good.'],
    greetSulk: ['Oh. It’s you.', '…Hi.', 'Hm.'],
    greetMet: ['So. Here we are.', 'Okay. I’m glad it’s you.', '…Right. Where do I start?'],
    greetGuarded: ['Hello, {you}.', 'Oh. You’re here.', '…Hi. Did you need me for something?'],
    need_fed: ['I’m starving.', 'Is there anything to eat?', 'My stomach’s making noises.'],
    need_rest: ['I can barely keep my eyes open.', 'I’m so tired.', '*yawns*'],
    need_clean: ['I could do with a bath.', 'I feel grubby.'],
    need_attention: ['Are you busy? You’re always busy.', 'Talk to me?', 'Hello? I’m here, you know.'],
    need_fun: ['I’m so bored.', 'There’s nothing to do.', 'Can we do something?'],
    need_structure: ['Nobody minds what I do anyway.', 'Does anything I do even matter?', 'I could do anything I liked, couldn’t I.'],
    // (getting by on their own)
    self_fed: ['I’m making {dish}.', 'Just {dish}. It’ll do.', 'I’m starving. {Dish}, I think.', '{Dish}. I can’t face anything more.', 'There’s not much in. {Dish} it is.'],
    self_fedFav: ['I’m making {dish}. My favourite.', '{Dish}. I could eat it every day.', 'I fancy {dish}. I always fancy {dish}.'],
    self_fedQuick: ['No time. {Dish}, on the go.', '{Dish}, quick, before I have to go.'],
    self_fedDesk: ['{Dish} at my desk. Back to it.', 'A quick {dish}, at the desk.', 'Working lunch: {dish}.'],
    self_fedIll: ['Just some soup. In bed.', 'I managed some soup.'],
    self_wash: ['That’s better.', 'I feel human again.', 'Clean, finally.'],
    self_nap: ['Just resting my eyes…', 'Five minutes. Ten, at most.', '*yawns* I’m having a lie down.'],
    care_meal: ['Thank you. That’s lovely.', 'Oh, that smells good.', 'Thank you, {you}.', { t: '{Food}! You remembered.', if: c => c.fav },
      { t: 'Oh, {food}. Proper comfort food.', if: c => c.comfort && !c.fav }, { t: '{Food}. I’ll feel better for that.', if: c => c.good && !c.fav },
      { t: '{Food}, at this time of day? I’m not complaining.', if: c => c.odd }],
    care_mealFav: ['Oh— {food}. That’s my favourite. How did you know?', '{Food}? I love {food}.'],
    care_mealGreens: ['{Food} again? I won’t say no. I could do with something green soon, though.', 'Thank you. …Could we have a vegetable at some point? Just one.'],
    care_full: ['I couldn’t eat another thing.', 'I’m full, honestly.'],
    care_tooMuch: ['I couldn’t manage {food}, not now. Something lighter?', '{Food}? I’d never finish it. I’m not that hungry.'],
    care_snack: ['Ta.', 'Thanks.'],
    care_treat: ['A treat? For me?', 'Oh, thank you!'],
    care_treatSpoilt: ['Ta.', 'Only the one?', '*takes it without looking up*'],
    care_bath: ['Oh, that’s lovely. Thank you.', 'A proper bath. Thank you.'],
    care_talk: ['I like it when you just talk to me.', 'Mm. Tell me about your day.', 'I’m glad you asked.'],
    care_talkReading: ['Mm? Sorry— I was miles away. Hi.', 'Let me mark my page. Okay— hi.', 'I’ll finish the chapter after. What is it?'],
    care_praise: ['…Thank you.', 'Really? You mean it?', 'Oh. That’s nice to hear.'],
    care_praiseSpoilt: ['Mm. Thanks.', 'I know.', '*barely looks up* Thanks.'],
    care_mealSpoilt: ['{Food}. Thanks.', 'Oh. {Food} again. Fine.', '*already eating* Mm.'],
    // (the first evening: testing you, with something small, in front of you)
    firstTest: ['Let’s see if you meant it.', 'Just seeing what you’ll do.', '…What? It’s only a little thing.'],
    firstTest_treats: ['Just the one biscuit. You didn’t see that.', 'Mm? It’s only a biscuit.', 'What? I was hungry.'],
    firstTest_manners: ['Oh, so you’re in charge now, are you?', 'Make me.', 'And what are you going to do about it?'],
    // (their marks: told to show you, they let you, grumble, or won't; offered the cream, they take it; how they look, said as you look; the
    // cream on; and asking for it themselves)
    check_does: ['…Yes, {you}.', '…Okay. Here.', '…Do you have to? …Okay.', '…Be gentle.'],
    check_attitude: ['Fine. Look, then.', 'Is this really necessary?', 'You did it. You know what it looks like.', '…Satisfied?'],
    check_refuse: ['No. You’re not looking.', 'It’s fine. You don’t need to see.', 'No. Leave it.', 'I said it’s fine.'],
    check_offer: ['…Yes please.', 'Would you? Thank you.', '…Please. It still stings.'],
    check_red: ['Is it bad?', '…It still stings.', 'Don’t touch— oh. Okay.', 'I can feel how red it is.'],
    check_pink: ['It’s not so bad now.', 'It only stings when I sit.', '…Is it going down?'],
    check_faint: ['There’s hardly anything there now, is there?', 'It’s nearly gone.', 'It only aches a bit.'],
    check_trace: ['There’s nothing to see, is there?', 'It’s gone. Mostly.', 'You can’t even tell, can you?'],
    salve_cool: ['Oh— that’s cold.', 'Ah— cold. Cold.', '…Mm.', 'Ooh. Okay. Okay.'],
    salve_thanks: ['…That’s better. Thank you.', 'Mm. Thank you, {you}.', 'That’s helping already. Thank you.', '…Thank you for looking after me.'],
    salve_again: ['More? …Okay. Thank you.', 'Mm. Still nice.'],
    askSalve: ['It still stings when I sit down. Would you put some cream on it?', 'Could you… put something on it? It’s still sore.', 'Can I have some cream on it? Sitting down’s no fun.', 'It still smarts, {you}. Would you see to it?'],
    askSalve_no: ['…Okay.', 'Okay. I’ll live.', 'Fine. Later, then.'],
    // (the paddle or the belt, open, and asked the first time it's picked: yes, or not yet)
    trust_yes: ['…Yes. I trust you. All right.', 'I wondered when you’d ask. Yes.', '…Okay. Yes. If it’s you, yes.', 'Yes. I’m scared of it, a bit. But yes.'],
    trust_notYet: ['Not yet. Can we wait a bit longer?', 'I don’t think I’m ready. Ask me again?', '…Can I have a bit longer? I’m not saying never.'],
    // (theirs: a bid as a correction starts, earned; the role's own, said out of character; partway through, an offer; and your answer heard)
    gate_bid: ['I know what I did. …It’s {impl} for this, isn’t it?', 'You don’t have to go easy on me. I could take {impl}. I think I’ve earned it.',
      '…Use {impl}. I mean it. This one deserves it.', 'I’m not going to argue. If it’s {impl}, I’m ready for it.'],
    gate_bidRole: ['*out of it for a moment* It should be {impl} for this, really. I can take it now. If you want.', '*stepping out of it* You could use {impl}. I’m ready for it.',
      '*quietly, out of character* It’s meant to be {impl}, isn’t it? Go on. I’d like it to be.'],
    gate_bidYes: ['*a breath* …Okay. I did ask.', '…Okay. I’m ready.', '*a nod* All right.'],
    gate_bidNo: ['Oh. …Okay. Thank you.', '*a breath out* Another time, then.', '…All right. It’s there, when you want it.'],
    gate_offer: ['*between breaths* …I could take {impl}, you know. If you wanted.', '…You could use {impl}. I think I’m ready for it.', '*quietly* I could take more than this, you know. Even {impl}.'],
    care_praiseHollow: ['You said that already.', 'Mm. Thanks.'],
    care_cuddle: ['…mm. Stay.', 'This is nice.', 'Don’t let go yet.'],
    care_togetherMeal: ['…Thank you. I didn’t know how hungry I was.', 'Warm food, and you across the table. That’s exactly right.', '…This helps. Thank you, {you}.'],
    care_togetherCuddle: ['…This. This is what I needed.', '…Can we stay like this a bit?', 'Mm. Don’t go anywhere yet.'],
    // (tapped while they're at something of their own)
    busy_tv: ['Shh— it’s just getting good.', 'Come and watch with me?', 'Five more minutes. It’s nearly the end.', 'It’s so bad it’s good. Sit down.'],
    busy_games: ['One sec— boss fight.', 'Nearly beat my best. Don’t distract me.', 'Want a go after this level?', 'I’m saving. I’m saving! Okay. Hi.'],
    busy_reading: ['Just let me finish this chapter.', 'Mm? Sorry— miles away. It’s good, this.', 'One more chapter.', 'You can read over my shoulder, if you like.'],
    busy_readingBed: ['Just to the end of the chapter. Promise.', 'Two more pages.', 'I’m nearly asleep anyway. Nearly.'],
    busy_cards: ['Red seven on the black eight… there.', 'This one never comes out. Never.', 'Patience. Ha.'],
    busy_drawing: ['Don’t look yet. It’s not finished.', 'Hold still— no, carry on.', 'I keep going over the same bit.'],
    busy_puzzle: ['I’ve lost a bit of sky. Have you seen it?', 'Edges first. Everyone knows that.', 'It’s nearly a whole cow.'],
    // (at something of their own, when you come over: a drawing shown you; a game, asking you to join)
    show_drawing: ['Look— I drew the window. Is it any good?', 'Don’t laugh. It’s you. Sort of.', 'I’ve been at this all afternoon. What do you think?', 'It’s the plant. Well. It’s meant to be.'],
    join_cards: ['Want a game? I’ll deal you in.', 'Patience is boring on your own. Rummy?', 'Play with me? Just one hand.'],
    join_games: ['Want a go? It’s better two-player.', 'Play with me? You can be the blue one.', 'Take the other joystick. Go on.'],
    join_puzzle: ['Help me with the sky? It’s all the same blue.', 'Do the edges with me?', 'Pull up a chair. There’s loads left.'],
    join_tv: ['Come and watch with me? It’s just starting.', 'Sit with me? There’s room.', 'Watch this with me. Please?'],
    care_play: ['Yes! Let’s.', 'Finally. I’m bored stiff.', { t: '{pastime}? Yes!', if: c => c.fav }],
    care_playFav: ['Oh— {pastime}. That’s my favourite.', 'I love {pastime}. How did you know?'],
    care_playJoined: ['Yes! Budge up.', 'Really? Okay— you’ll lose, you know.', 'Finally, someone to play with.'],
    care_praiseDrawing: ['You think so? I’ll put it on the fridge.', 'Really? I wasn’t sure about {part}.', '…I’ll do you a better one tomorrow.', 'You can keep it. If you want.'],
    care_tidy: ['Okay. Together, though.', 'Fine. It is a mess.'],
    care_refuse: ['Not now.', 'I don’t want to.', 'Leave me alone.'],
    // (chores: asked to do one now, and how they answer; done with you; reminded; the plant, asked about. {thing}, {Thing}: the chore, {want}:
    // what they'd bargain for)
    tell_does_tidy: ['Okay. Okay, I’m doing it.', 'Fine. It is a bit of a tip.', 'Right. Where do I even start.'],
    tell_does_dishes: ['Okay. Rubber gloves on.', 'Fine. I’ll wash, nobody dries.', 'On it.'],
    tell_does_bed: ['Okay. Properly. Corners and everything.', 'Fine. I’ll make it.', '…Yes, {you}. Doing it now.'],
    tell_does_plant: ['Okay. Poor thing. Watering can.', 'Fine. I was going to.', '…Yes, {you}. Doing it now.'],
    tell_deal: ['Deal. Don’t forget.', 'You promise? Okay. Doing it.', 'Shake on it. Right. Off I go.'],
    tell_attitude: ['Fine. FINE.', 'Oh my god. Okay. I’m doing it, aren’t I?', '*sighs, loudly* There. Happy?', 'Yes, your majesty.'],
    tell_later: ['In a minute.', 'I will. Just not this second.', 'Yeah, yeah. After this.', 'Five minutes. I promise.'],
    tell_half: ['Done!', 'There. All done.', 'Sorted.'],
    tell_bargain: ['{Thing}, and then {want}, with you? Deal?', 'I’ll do {thing} if we do {want} after.', 'What do I get? …{want}, after? Then yes.'],
    tell_refuse: ['No. I’m not doing {thing}.', 'Do it yourself.', 'Why is it always me?', 'Not a chance.'],
    help_tidy: ['Okay. Together, though.', 'It’s quicker with two.', 'You do the floor. I’ll do the rest.'],
    help_dishes: ['You wash, I’ll dry?', 'Thanks. It’s nicer with company.', 'I’ll put the radio on.'],
    remind_dishes: ['I know. By {time}. I haven’t forgotten.', 'I know, I know. It’s on my list.', 'Yes, {you}.'],
    remind_plant: ['I know. I keep forgetting it. I’ll do better.', 'Poor thing. I’ll keep it watered.', 'Okay. Every few days. I’ll remember.'],
    remind_sass: ['Yes, thank you, I know how plants work.', 'I’m not five.', 'Wow. Okay. Noted.'],
    plant_owned: ['…No. I forgot. Sorry.', 'Not for a few days. I know.', '…I meant to.'],
    plant_lie: ['Yes. Yesterday.', 'Course I have.', 'It’s just a droopy sort of plant.'],
    plant_dead: ['…It died. I’m sorry. I forgot about it.', 'I know. I killed it. I feel awful.', 'It was a really hard plant to keep alive. …Sorry.'],
    care_playOwed: ['You remembered! Okay. Best deal ever.', 'Yes! You kept your end.', 'Told you it was worth it.'],
    // (woken by you, from their usual time: groggy; more so, worn out; and poorly, they tell you)
    woken: ['Mm. Morning. I’m up. Mostly.', '…Is it that time? Okay. Okay.', 'Morning, {you}. I was nearly awake anyway.', '*stretches* All right, I’m getting up.'],
    nap_woken: ['*stretches* Mm. That was a good nap.', '*blinks up at you* Hi. I feel better.', 'Is it evening? …Thanks for waking me.'],
    nap_wokenGroggy: ['*groans* I’d only just dropped off…', 'Mmf. Why. I was asleep.', '*pulls the pillow over {their} head* Five more minutes.', '*squints at you, cross* I’m up. Don’t talk to me.'],
    woken_lieIn: ['*buries {their} face in the pillow* It was a late one. Five more minutes. Please.', 'Mmf. I only went to bed a few hours ago…', '*groans* I was going to lie in. I earned a lie-in.', '*squints at the clock* No. Too early. Go away. …Sorry. I’m up.'],
    woken_tired: ['Five more minutes. …No? Fine.', 'Mmf. I only just got to sleep.', '*groans into the pillow* I’m up. I’m up.', 'Why is it morning already?'],
    ill_woken: ['…{You}? I don’t feel well. My throat’s all scratchy.', 'I feel awful. Can I stay in bed?', 'Everything aches. I think I’ve got a cold.', '*sniffs* Don’t come too close. I’m full of it.'],
    // (waking with a cold, on their own)
    ill_morning: ['I’m not well. I’m staying in bed.', 'I feel rotten. Head, throat, everything.', '*sneezes* …I think I’m coming down with something.'],
    // (looked after, poorly: soup in bed, a word, a cuddle)
    care_mealIll: ['Soup. In bed. You’re too good to me.', '*sips* That’s helping. Thank you.', 'It’s warm. That’s all I wanted.', 'I can’t taste it, but it’s lovely. Thank you.'],
    care_talkIll: ['Sit with me a bit?', 'I’m so bored of being ill.', 'Talk to me. Take my mind off my head.', 'Thanks for checking on me.'],
    care_cuddleIll: ['You’ll catch it. …Stay anyway.', 'Mm. Better already. A bit.', '*leans in, sniffling* Thank you.'],
    // (cuddled in bed, poorly: you have to get on, and they let you go, glad of it; or they doze off in your arms. Soup, when they're not hungry enough for it yet)
    cuddleIll_getOn: ['Okay. Thank you for staying. I feel a bit more human.', '*sniffles* Go on, then. That helped.', 'Mm. Come back later?', 'Thank you. I needed that.'],
    cuddleIll_dozed: ['*asleep, tucked against you*', '*drifts off, breathing slow*'],
    care_soupLater: ['That’s lovely of you. I’m not hungry just yet, though. Later?', 'Thank you. I couldn’t manage a whole bowl yet. Maybe in a bit?', 'You’re sweet. Not just now, but thank you.'],
    // (over it: looked after, or left to it)
    ill_better: ['I feel human again.', 'I’m better. Thank you for looking after me.', 'Up and about. That was horrible.', 'I can breathe through my nose again!'],
    ill_betterAlone: ['I’m better. No thanks to anyone.', 'Over it. On my own, mostly.', 'I’m fine now. I could have done with some soup.'],
    // (tucked in, and the lamp off)
    goodnight: ['Night, {you}.', 'Goodnight. Thank you for tucking me in.', 'Mm. Night night.', 'Sleep well, {you}.', '*snuggles down* Night.'],
    goodnight_ill: ['Night. Thanks for looking after me.', '*sniffs* Goodnight, {you}.', 'Maybe I’ll be better in the morning. Night.'],
    // (how's your day been: how it's felt; asked if there's anything to tell you, and there isn't, or they say there isn't; reminded to
    // make sure they do what's still to do)
    day_good: ['Good, actually.', 'Really nice, {you}.', 'Better now you’re asking.', 'Pretty good.'],
    day_okay: ['All right.', 'Fine. Ordinary.', 'Not bad.', 'Okay, I think.'],
    day_bad: ['Long.', 'Honestly? Not great.', 'Meh.', 'It’s been a bit rubbish.'],
    day_nothing: ['No. Nothing.', 'Nothing I can think of.', 'No, {you}. Honestly.', 'Nope. All good.'],
    night_nothing: ['No. It was a good day.', 'Nothing. Promise.', 'Mm-mm. Nothing.', 'No, {you}. Night.'],
    confess_yesterday: ['About yesterday. {Did}. I never said.', 'I should have told you yesterday. {Did}.', 'Yesterday… {Did}. I’m sorry.'],
    confess_earlier: ['When you asked earlier, I said nothing. {Did}. I’m sorry.', 'I wasn’t honest before. {Did}.', 'I can’t sleep on it. {Did}.'],
    remind_day: ['I will.', 'I know. I won’t forget.', 'Yes, {you}.', 'It’s on my list.'],
    remind_daySass: ['I know. You don’t have to keep saying.', 'Yes. I can tell the time.', 'Noted. Again.'],
    off_work: ['Right. Work. See you later.', 'Off to work. See you this evening.', 'Bye. Don’t miss me too much.'],
    start_work: ['Right. Work.', 'Computer on. Work time.', 'To the desk, then.'],
    done_work: ['Done for the day!', 'Computer off. Finally.', 'That’s me finished.'],
    // (their pages: up; a mealtime, waiting on you; winding down; in bed, to be tucked in; sat down to a meal while you're at work. Then
    // what they say when you answer: morning, or that they overslept; coming up)
    page_up: ['Morning!', 'Morning, {you}. I’m up.', 'Up. Just about.', 'Morning. Kettle’s on.'],
    page_upLate: ['Overslept. Sorry! Up now.', 'Up! Late, I know.', 'Morning… is it still morning?'],
    page_meal: ['Is it {mealtime}?', 'Is it {mealtime} yet?', 'I’m starving. Is it {mealtime}?', '{Mealtime}? I’m only asking.'],
    page_wind: [{ t: 'Telly off. Book time.', if: c => c.screen && !c.tidying }, { t: 'Computer off. Book time.', if: c => c.games && !c.tidying },
      { t: 'Winding down. Just tidying round first.', if: c => c.tidying }, { t: 'Winding down now. Book, then bed.', if: c => !c.tidying },
      { t: 'Winding down. Nearly bed.', if: c => !c.screen && !c.games && !c.tidying }],
    page_tuck: ['In bed. Tuck me in?', 'In bed. Come and say goodnight?', 'All tucked up. Nearly. Come and finish the job?'],
    page_eating: ['Having my {meal}.', 'Having my {meal}: {dish}.', 'Stopping for {meal}. {Dish}.'],
    page_upReply: ['*smiles* Morning.', 'Mm. Morning to you too.', 'Slept like a log.'],
    // (the morning after you were both up in the night)
    page_upNight: ['We were both terrible last night.', 'Morning. I blame you. And me.', 'Up. Bleary. We have to stop doing that.'],
    // (night: tapped, asleep, they stir; up at two in the morning with their handheld, caught by someone up on their phone)
    night_stir: ['Mm… go to sleep.', '*stirs* …Go to sleep.', 'Mmph. S’late. Go to sleep.', '*burrows into the pillow* …Sleep.'],
    night_you: ['…What are *you* doing up?', '*squints at you over the glow* …What are *you* doing up?', 'I could ask you the same thing.'],
    night_caught: ['And you’re on yours.', '*nods at your phone* Says you.', 'You’re literally holding yours.'],
    night_deal: ['Deal. *the glow goes out* Night.', '…Deal. Night, you.', '*tucks it under the pillow* Night.'],
    // (proud of themselves: the second bottle of water, a proper lunch; and what they say to a well done, or a nod)
    page_proudWater: ['Second bottle done!', 'Two bottles. Both gone. Just saying.', 'That’s my second bottle of water. Gold star?'],
    page_proudLunch: ['Made a proper lunch! {dish}.', 'Proper lunch: {dish}. Not a crisp in sight.', '{dish} for lunch. A real one.'],
    page_proudThanks: ['*beams* Thank you.', 'Hee. Thanks.', '*glows a bit* I’ll keep it up.'],
    page_proudOk: ['Mm. Okay.', 'Right. Yes.', '*a small nod*'],
    // (water: asked how they're doing, owned up, fibbed, short, fine, lots; drinking some now; a glass from you)
    water_owned: ['…Not really. The bottle’s still mostly full.', '*looks at the bottle* …No. Barely.', 'Honestly? Hardly any.'],
    water_fib: ['Loads!', 'Yep, plenty.', 'Tons. I’m practically sloshing.'],
    water_short: ['…Not as much as I should.', 'Some. Not loads.', 'I keep forgetting.'],
    water_fine: ['Yes. A bottle so far.', 'I’m on it. Bottle’s going down.', 'Yep, keeping up.'],
    water_lots: ['Two bottles! Well, nearly three.', 'Loads. I’m very hydrated.', 'Second bottle’s gone. I’m a model citizen.'],
    water_drank: ['*takes a long swig* …Better.', '*drinks* Okay, okay. Happy?', '*gulps half of it* Oh. I needed that.'],
    care_water: ['*sips* Thanks.', 'Thank you. *drinks*', '*drinks it down* Mm.'],
    care_waterThirsty: ['*gulps it all down* …I didn’t know how much I needed that.', 'Oh, thank you. My head’s been pounding.', '*drains the glass* More, please?'],
    // (lunch: scrappy, and said so; asked about it, owned up or fibbed, or the truth)
    lunch_scrappy: ['Crisps and a biscuit. That’s lunch.', '*eats crisps over the sink*', 'Couldn’t be bothered. Crisps.'],
    lunch_scrappyWaited: ['I paged you… so it’s crisps.', 'Nobody came. Crisps it is.', 'I waited. Then I gave up and had crisps.'],
    lunch_owned: ['…Crisps. And a biscuit.', 'Not a proper one. I just grabbed something.', '*sheepish* Crisps.'],
    lunch_fib: ['{dish}! A proper one.', 'Oh, a proper lunch. Obviously.', 'Something healthy. Definitely.'],
    lunch_scrappyHonest: ['Crisps, if I’m honest.', 'Just {dish}. I know.', 'Not much. {dish}.'],
    lunch_fine: ['{dish}. A proper one.', 'I made {dish}.', '{dish}. It was good, actually.'],
    lunch_fineWork: ['{dish}.', 'Just {dish}. It was fine.', '{dish}, at my desk.'],
    // (tucked in, on the handheld under the covers: caught at it, against the rule; or just switched off)
    tuck_screenCaught: ['*the glow goes out, too late* …I was just turning it off.', '*freezes* …Hi. It’s off. It’s off now.', '*shoves it under the pillow* What handheld?'],
    tuck_screenOff: ['Just finishing a level… okay. *switches it off*', 'One sec— okay. Done.', '*clicks it off* Sorry. Hi.'],
    page_upLateReply: ['I know, I know. Sorry.', 'The alarm and I aren’t speaking.', '*sheepish* It won’t happen again. Probably.'],
    page_mealComing: ['Yay.', 'Thank you!', 'I’ll set the table.'],
    self_fedWaited: ['Got fed up waiting. Making {dish}.', 'I paged you… {Dish}, then.', 'I’ll make my own. {Dish}.'],
    home_back: ['Home. What a day.', 'I’m back. Did you miss me?', 'Back. My feet are killing me.', 'Home at last.'],
    tell_does_sleep: ['Okay. Going.', 'Fine. Night, then.', '…Yes, {you}. Going now.'],
    tell_later_sleep: ['Five more minutes. Just to the end of this.', 'I’m going. I’m nearly done.', 'In a minute. Really, a minute.'],
    tell_firm_sleep: ['*huffs* Fine. Going.', 'All right, all right. I’m going.', '…Yes, {you}. Going.'],
    tell_refuse_sleep: ['No. I’m not tired.', 'It’s not even that late.', 'I’m staying up.', 'You can’t make me.'],
    // (worn out in the evening, and offered an early night, kindly: glad of it; at something, the end of it first; sulking, they go, but
    // not with good grace)
    early_yes: ['I won’t argue. I’m shattered.', '*yawns* Yes. Please. I can barely keep my eyes open.', 'Mm. Bed sounds really good right now.', 'Thank you. I’m done in.'],
    early_soon: ['Can I just finish this? Ten minutes, then I’ll go.', 'Let me get to the end of this bit. Then bed, promise.', 'Nearly done. Then I’m going, I swear.'],
    // (a playful swat, in passing, facing away (js/world.js swat): how they take it)
    swat_giggle: ['Hey! *a yelp, then a grin*', 'Oi! Cheeky.', '*jumps* You!', 'Hey! I saw that. Well, felt it.', '*squeaks* Rude!'],
    swat_giggle_busy: ['Oi! Hands full here!', 'Hey! I’m busy!', '*jumps* Careful, you’ll make me drop it.'],
    swat_again: ['Again? *laughing*', 'Hey! That’s two.', 'You’re enjoying this far too much.', 'Okay, okay! I’m moving!'],
    swat_bid: ['Careful. I might take that as an invitation.', '*looks back over {their} shoulder* Was that a hint?', 'Is that all? I’d have thought you’d want to do it properly.', 'Keep that up and I’ll start thinking you mean it.'],
    swat_sore: ['Ow! Still sore, you!', '*hisses* Ow! Not there, not today!', 'Ow ow ow. Mean.'],
    swat_smarts: ['Ow. That’s not funny.', '*flinches* …Don’t. It still hurts.', '…Ow. Really?'],
    swat_startled: ['Oh! …Hi.', '*startles* Oh. Okay.', '…Oh. Hello.'],
    swat_guarded: ['Please don’t.', '*stiffens* …Don’t.', '…I’d rather you didn’t.'],
    swat_sour: ['Don’t.', 'Not now.', '*glares back over {their} shoulder*', 'Hands to yourself.'],
    swat_enough: ['Alright, that’s enough now.', 'Okay, I get it. Enough.', 'Seriously. Stop.'],
    swat_enough_warm: ['Alright, alright! Mercy!', 'Enough! I’ll be black and blue at this rate.', 'Okay, you’ve had your fun.'],
    early_sulk: ['…Fine. Not like there’s anything to stay up for.', 'Whatever. I was going anyway.', '…Okay.'],
    tell_does_shower: ['Okay. Shower. Now.', 'Fine. Going.', 'On my way.'],
    // (an unmade bed, pointed out, before you ask them to make it)
    bed_unmade: ['I was going to.', 'It’s only a bed.', 'I overslept. Sort of.', '…Oh. Yes. That.'],
    bed_half: ['It is made.', 'That counts.', 'What? It’s flat.', 'It’s nearly made.'],
    // (caught at a pastime before the bed's made: on the sofa with the telly on, the duvet in a heap)
    caught_unmade: ['…I only sat down for a minute.', 'I was going to do it after this. Honestly.', 'Oh. Yes. The bed. I know.', 'It’s nearly the end of this one, then I’ll do it.'],
    // (bratting: js/brat.js)
    mischief_mess: ['Oops.', 'What? It’s lived in.', 'I’ll tidy it. Later.'],
    mischief_raid: ['I was hungry.', 'Just one. Or two.', 'What? They were there.'],
    mischief_hide: ['Lost something?', 'No idea where that went.', 'Hm? Haven’t seen it.'],
    mischief_rearrange: ['I prefer it this way.', 'It needed a change.'],
    sulk: ['Fine.', 'Whatever.', 'I’m fine.', 'Don’t.'],
    sulk_spoilt: ['Fine. I didn’t want anything anyway.', '*sighs, loudly, in your direction*', 'Nobody ever lets me have anything.', '*flops onto the sofa with great feeling*'],
    // (bratting in fun: cheek aimed at being caught, from a sub who trusts you; js/world.js's playful)
    play_sass: ['Make me.', 'Or what, {You}?', 'Is that your stern voice? Do it again.', 'Mm, no. Don’t think I will.', 'Bet you won’t do anything about it.', 'You’re very bossy today.'],
    // (Snap: yes to a game; how they take winning, losing or a draw; a run of either; you held back; a cheat in fun, caught or owned up; in
    // earnest, caught and denied. And in the game: their snap, yours, a slip of theirs, a snap of yours on cards that don't match, called out.)
    snap_yes: ['Go on then. Prepare to lose.', 'Snap? You’re on.', 'I’m very fast, I’ll have you know.', 'Deal them, then.'],
    snap_won: ['I won! Good game.', 'Ha! That was close.', 'I won. Again?'],
    snap_gloat: ['Ha! Too slow, {You}.', 'I won. I’d like that noted.', 'And the champion is… me.', 'Did you even want to win?'],
    snap_lost: ['You win. Good game.', 'Fair enough. You were quick.', 'Next time.'],
    snap_sore: ['That doesn’t count. I wasn’t ready.', 'Best of three?', 'Hmph. You were lucky.', 'I let you win. Obviously.'],
    snap_draw: ['A draw! Nobody wins.', 'Even. Rematch?'],
    snap_runWon: ['That’s {n} in a row. Admit it, I’m better at this.', '{N} on the trot. Just saying.'],
    snap_runLost: ['You’ve beaten me {n} times running.', '{N} in a row. How are you so quick?'],
    snap_letWin: ['Were you letting me win?', 'You let me win. Didn’t you.', 'You weren’t even trying for those.'],
    snap_caughtFun: ['Fine. I cheated. {Times}, actually.', 'Okay, okay. I might have cheated. {Times}.', 'It was worth a try. What are you going to do about it?'],
    snap_confess: ['I cheated. {Times}. You didn’t even notice.', 'Confession: I wasn’t playing fair. {Times}.', 'You didn’t catch me. I cheated {times}.'],
    snap_caughtMean: ['I didn’t cheat. You’re just slow.', 'Whatever. It’s only a game.', 'Prove it.'],
    snap_inSnap: ['Snap!', 'Mine!', 'Ha! Snap!'],
    snap_inYours: ['Ugh.', 'Too quick.', 'Hmph.', 'How?'],
    snap_inCaughtFun: ['Ha! Fine. Have them.', 'Worth a try.', 'Caught. Rats.'],
    snap_inCaughtMean: ['I didn’t!', 'Fine. Take them.', 'Whatever.'],
    snap_inWrong: ['I didn’t! Honestly.', 'Hey! I’m playing fair.', 'Rude.'],
    snap_inSlip: ['Oops. They don’t match, do they.', 'Ah. No. Those aren’t the same.'],
    snap_inYourFalse: ['Ha! Those don’t match!', 'Nope! Mine.', 'Too keen, {You}.'],
    // (the jigsaw: yes to one; done; caught hiding a piece, in fun or earnest; at the gap, owning up (in fun, they put it in themselves) or
    // playing dumb; their hands, shown; let go. And in the game: a piece taken brazenly, a wrong try of theirs, Hands! caught or wrong.)
    puzzle_yes: ['Ooh, a new one. Tip them out.', 'Go on, then. Edges first.', 'Yes! I love a jigsaw.', 'Pass me the box.'],
    puzzle_done: ['Done! It’s {picture}.', 'There. {Picture}. Look at that.', 'Finished! We’re good at this.', 'All done. Another one?'],
    puzzle_caughtFun: ['Okay, okay. I hid a piece. You were meant to see.', 'Fine, it was me. I wanted to put the last one in.', 'Caught. What are you going to do about it?'],
    puzzle_caughtMean: ['I was only holding it.', 'Whatever. It’s a stupid puzzle.', 'Fine. Have it.'],
    puzzle_ownFun: ['…Ta-da! It was me. I wanted to do the last bit.', 'Lost? Oh, this one? *puts it in* Ta-da.', 'Fine. It was me. *puts it in* There. {Picture}.'],
    puzzle_ownMean: ['Fine. Here. I took it.', 'It was me. Happy now?', '…I had it. Here.'],
    puzzle_dumbFun: ['Lost? Weird. Maybe it was never in the box.', 'No idea. *sits on hands*', 'Must’ve been the cat. We don’t have a cat.'],
    puzzle_dumbMean: ['Don’t look at me.', 'It must have been missing from the box.', 'How would I know?'],
    puzzle_handsFun: ['…Oh, would you look at that. Ta-da?', 'Fine! Fine. Here. You got me.', '*opens hand* How did that get there?'],
    puzzle_handsMean: ['…Fine. Here.', 'All right. I had it.', '*drops it on the table*'],
    puzzle_letFun: ['Yeah. Lost. Totally.', 'Shame. Oh well.', 'Mm. Must be.'],
    puzzle_letMean: ['Told you.', 'Probably under something.', 'Mm.'],
    puzzle_inHide: ['Mine.', 'I’ll just… keep this one.', '*pockets it, grinning*', 'You didn’t see that.'],
    puzzle_inTry: ['Hm. No.', 'That’s not it.', 'Wait—', 'Nope.'],
    puzzle_inCaughtFun: ['Ha! Fine. Have it back.', 'Rats. Caught.', 'Worth a try.'],
    puzzle_inCaughtMean: ['I was holding it!', 'Fine.', 'Whatever.'],
    puzzle_inWrong: ['*shows empty hands* What?', 'Hands? Look. Nothing.', 'Rude. I’m playing fair.'],
    // (the race game: asked, and the rules; house rules they'd rather not, said kindly; on the board; after; settling up)
    race_yes: ['A board game? Go on, then.', 'Bagsy the red one.', 'You’re going down.', 'Set it up. I’ll get comfy.'],
    race_askHouse: ['Ooh. House rules?', 'Proper rules, or house rules?', 'Only if it’s house rules.', 'House rules, though. Yes?'],
    race_houseYes: ['House rules it is.', 'Oh, it’s on.', 'Be gentle with the forfeits. Or don’t.', 'Deal. Forfeits and everything.'],
    race_houseAsked: ['Yes!', 'Good. I’m feeling lucky.', 'Now it’s a game.'],
    race_plainYes: ['Plain it is.', 'Fair enough. Red or blue?', 'Just the game, then.'],
    race_plainAsked: ['Spoilsport.', 'Plain? Fine. Boring, but fine.', 'Aw. Next time, then.'],
    race_plainPlease_sore: ['Can we keep it plain? I’m still sore.', 'Plain, please. My seat’s had enough today.'],
    race_plainPlease_word: ['Can we just play it plain? After yesterday.', 'Plain, this time. Please.'],
    race_plainPlease_hurt: ['Can we keep it plain tonight?', 'Just the game, please. Not the forfeits.'],
    race_plainPlease_low: ['Plain, tonight? I’m not really up for forfeits.', 'Just the game. I’m a bit flat.'],
    race_plainPlease_sour: ['Plain. I’m not in the mood for your house rules.', 'Just play the game.', 'No forfeits. Don’t push it.'],
    race_askHouseSour: ['House rules. If you want.', 'Make it house rules. I don’t care.', 'House rules. Whatever happens, happens.'],
    race_inRoll: ['Come on, six…', 'Big one. Big one.', 'Here goes.', 'Watch this.'],
    race_inRollManners: ['May I roll, {You}?', 'Please may I have my turn?', 'My turn, please, {You}?', 'May I? Please?'],
    race_inUp: ['Shortcut!', 'Up I go.', 'Ha!', 'Don’t mind me.'],
    race_inDown: ['Noooo.', 'That’s not fair.', 'Down I go.', 'I hate that slide.'],
    race_inYouUp: ['Lucky.', 'Hmph.', 'Jammy.'],
    race_inYouDown: ['Ha! Bye.', 'Oh no. Anyway.', 'Have a nice trip.'],
    race_inCaughtFun: ['Ugh. Fine.', 'You were counting? Rude.', 'Worth a try.'],
    race_inCaughtMean: ['I counted right.', 'Fine. Whatever.', 'You’re so petty.'],
    race_inWrong: ['Count it yourself.', 'I counted right!', 'Check it. I’ll wait.'],
    race_inForfeit: ['Uh-oh.', 'Don’t look at me like that.', 'Oh no.'],
    race_inYouForfeit: ['Ooh. Forfeit!', 'Read it out.', 'Your turn to pay up.'],
    race_inSwats: ['That’s for later, then.', 'You wouldn’t.', '…Noted.', 'Worth it.'],
    race_inMiss: ['Nose to the wall. Fine.', 'Aw.', 'Don’t move my counter.'],
    race_inBack: ['Back three? Seriously?', 'This board hates me.'],
    race_inManners: ['Yes, {You}.', 'Ask properly. Right.', 'I can do manners.'],
    race_inExtra: ['Two more? For luck? Whose luck?', 'That’s not luck.', 'Fine. Add them on.'],
    race_inBare: ['Bare? …Oh, you’re enjoying this.', '*goes pink* That’s a mean card.', 'Who put that card in?'],
    race_inImplement: ['Not that. Anything but that.', '*gulps* Right. Noted.', 'I’m going to win this, then.'],
    race_inCorner: ['The corner? I’ll be good. Ish.', 'Nose to the wall later, then. Noted.', 'I’m not even sorry.', 'You’re going to watch me, aren’t you.'],
    race_inSwap: ['Hey! That was my square.', 'No. No no no. I was winning.', 'That’s daylight robbery.'],
    race_inSwapYou: ['Ha! Thank you very much.', 'I’ll take that.', 'Sorry, not sorry.'],
    race_inBackFive: ['Five? That’s half a row.', 'Back five. Brilliant.', 'This board really hates me.'],
    race_inYouBackFive: ['Bye-bye, five squares.', 'Back you go. Shame.', 'Ha! Five. Count them.'],
    race_inCalledForgot: ['Oh. I didn’t ask, did I.', 'I was going to!', 'Oops. Please? Too late?'],
    race_inCalledWont: ['Worth it.', 'Still not asking.', 'Fine.'],
    race_inPays: ['I was nearly there!', 'Rows? That’s not fair.', 'Fine. I’ll pay.'],
    race_inYouPay: ['Loser pays. Pay up.', 'Rows short! Mine, after.', 'Pay up, {You}.'],
    race_inRollWont: ['I’m not asking.', 'My turn. I’m taking it.', 'Ask nicely? No.'],
    race_stake1: ['Just what the die says. Fine by me.', 'Keep it simple. Okay.', 'Safe. Boring, but safe.'],
    race_stake2: ['Double? You’re on.', 'Double. Ooh.', 'Double it is. Don’t cry when you lose.'],
    race_stake3: ['Treble?! …Fine. You’re on.', 'Treble. You’d better be lucky.', 'Three times over. Okay. Okay.'],
    race_stakeSour: ['If you like.', 'Whatever.', 'Doesn’t matter to me.'],
    race_inKisses: ['Ooh. I’ll be counting those.', '*grins* Pay up later.', 'Write that down. All of them.'],
    race_inLetOff: ['Ooh. Read it again, slowly.', 'Best card in the deck.', 'I knew I liked this game.'],
    race_won: ['Home first!', 'I win! Again!', 'Good game. I won it, but good game.'],
    race_gloat: ['Bow down.', 'Winner. Say it.', 'Too easy.'],
    race_lost: ['Good game.', 'Next time.', 'You were luckier. That’s all.'],
    race_sore: ['The dice hate me.', 'That slide is rigged.', 'I was robbed.'],
    // (another game, asked for: winning, losing, or one each; yours, asked; and why not, if not (none of it naughty))
    // (a scene, asked: you asked, and they'd rather not (none of it naughty); they ask for one; or they'd like the other thing dealt with first)
    scene_no_sore: ['Not today. I’m still sore.', 'Can we not? My seat’s had enough.'],
    scene_no_again: ['We only just did. Give me a bit.', 'Again? Already? Later.'],
    scene_no_word: ['Not today. After yesterday.', 'Can we leave it today? Please.'],
    scene_no_guarded: ['I’m not in the mood for that. Not with you, right now.', 'No. Not today.'],
    scene_no_sour: ['I’m not playing.', 'No. I’m not in the mood.'],
    scene_no_low: ['I’m not up for it. Sorry.', 'Not today. I’m a bit flat.'],
    scene_yes: ['Okay. I’m ready.', 'Yes. Go on, then.', 'Mm. Yes, please.'],
    scene_yesRole: ['Ooh. Yes, let’s.', 'Yes! I’m in.', 'Oh, go on, then. Yes.', 'Mm, yes please. I’ll be good. Ish.'],
    // (your reminder before a scene: their colours. Their answer, green; or, sour underneath, a flat one)
    scene_green: ['Green.', 'Green. All green.', 'Yellow to ease off, red to stop. Got it. Green.', 'Green. I’m ready.'],
    scene_greenSour: ['…Green.', 'Green. Whatever.'],
    scene_yesFav: ['Ooh. This one’s my favourite.', 'Oh, I love this one.', 'Yes! My favourite.'],
    scene_waiting: ['Aren’t we dealing with the other thing first?', 'What about… you know. The other thing?', 'Is this instead of the other thing? Because I’m not complaining.'],
    askMaintenance: ['It’s been a week. Isn’t it time?', 'Are we… doing my maintenance this week?', 'You haven’t forgotten what day it is, have you?'],
    askScene: ['Don’t you think I’m due one? In fun.', 'I’ve been very naughty today. Probably.', 'I think I could do with a spanking. Just for fun.'],
    askSceneImpl: ['I think I could do with {impl} today. In fun.', 'Don’t you think I’m due one? With {impl}, maybe.', 'I’ve been naughty enough for {impl} today. Probably.'],
    askScene_withdrawSore: ['Ow— actually, I’m still a bit sore. Can I take a raincheck?', 'Hm. On second thoughts, my seat says not today. Later?'],
    askScene_withdraw: ['Actually… not now. I’ve gone off the idea. Another time?', 'Hm. Can we leave it? I’m not feeling it now.'],
    // (in fun, their favourite role, hinted at in its own terms)
    askRole_late: ['I might be a bit late tomorrow. Just so you know, {You}.', 'Do you think the boss would mind if I was late again? Asking for a friend.'],
    askRole_speeding: ['I’ve been driving terribly lately. Someone should pull me over.', 'I might have been speeding. If anyone wanted to pull me over.'],
    askRole_library: ['I’ve had those library books out for ages. Someone should do something about it.', 'I think my books are overdue. Very overdue.'],
    askRole_cards: ['Fancy a game of cards? I might cheat.', 'Deal me in? I can’t promise to play fair.'],
    askRole_chef: ['I burnt the toast. Someone should shout at me. In a kitchen voice.', 'Do you ever wish you ran a kitchen? Just asking.'],
    askScene_no: ['Oh. Okay.', 'Spoilsport.'],
    // (their colours, in play: out of character, as themselves. Yellow, and why; green, put right, or asked; red, and it stops)
    light_yellow_fast: ['Yellow— that’s too fast. Slow down a bit?', 'Yellow. Slower, please.', 'Yellow— too quick. Give me a second between them?'],
    light_yellow_hard: ['Yellow— that’s too hard. A bit lighter?', 'Yellow. Ease off a little?', 'Yellow— too hard, too soon.'],
    light_yellow_implement: ['Yellow— not that. It’s not feeling good.', 'Yellow. Can we go back to your hand?', 'Yellow— that’s not working for me today.'],
    light_yellow_much: ['Yellow. It’s getting a lot.', 'Yellow— give me a second?', 'Yellow. I need a breather.'],
    light_green: ['Green. Thank you.', 'Better. Green.', 'Mm. Green. Go on.'],
    light_greenAsked: ['Green.', 'Green. Keep going.', 'Very green.', 'Green. I’m good.'],
    light_red: ['Red. Red.', 'Red— stop. Please.', 'Red.'],
    scene_no_red: ['Not yet. Last time was too much.', 'Can we leave it a bit? After last time.'],
    scene_aside: ['Can we just get this over with?', 'This is stupid. I don’t want to play.', 'Whatever. Do what you want.'],
    scene_attitude: ['What? I was playing along.', 'Fine. Whatever.', 'It’s a stupid game anyway.'],
    scene_called: ['That’s not play any more. That’s attitude.', 'Right. We’re out of the game: that’s real attitude.', 'We’re done playing. That’s attitude, and you’ll answer for it.'],
    race_againWon: ['Best of three? So I can win again?', 'Again. I’m on a roll.', 'Another? I’m feeling lucky.'],
    race_againLost: ['Rematch. Now.', 'Best of three. That one was a warm-up.', 'Again. I want my revenge.'],
    race_againDecider: ['One each. Decider?', 'Decider. Come on.', 'We can’t leave it at one each.'],
    race_againYes: ['Go on, then.', 'You’re on.', 'Set them up again.'],
    race_againDeclined: ['Fine. Settle up, then.', 'Aw. Okay.', 'Chicken.'],
    race_againNo_tired: ['I’m flagging. Another time.', 'I’m too tired for another.', 'Not tonight. I’m done in.'],
    race_againNo_low: ['I’m not really up for another.', 'One was enough, today.'],
    race_againNo_enough: ['That’s plenty for one night.', 'My eyes are going square. Enough.'],
    race_confess: ['You didn’t count my moves, did you? Some were… generous.', 'I may have counted a bit creatively.', 'Four, five, six… seven. I can count. I just didn’t.'],
    race_caughtFun: ['Fine. I miscounted. On purpose. A bit.', 'Okay, I can count. I just chose not to.'],
    race_caughtMean: ['It was a miscount. Prove it wasn’t.', 'Everyone miscounts.', 'Whatever. It’s a stupid game.'],
    race_oweBare: ['Bare. I know. I drew it.', 'Do I really have to…? Yes. Okay.', '*pink* Fair’s fair.'],
    race_oweImpl: ['I was hoping you’d forgotten that card.', 'Gently? It’s only a game.', 'I drew it. I know.'],
    race_owe: ['Do I have to?', 'Fair’s fair, I suppose.', 'Gently?', 'I know. I can count. Sometimes.'],
    race_letOff: ['Lucky me.', 'Phew.', 'I’ll take it.'],
    race_oweCorner: ['The corner. I drew it. I know.', 'Do I have to face the wall the whole time?', 'Can I at least have the nice corner?', 'Fair’s fair. Mostly.'],
    race_oweCornerBare: ['Bare, in the corner? That card was meant for you.', '*goes pink* I know. I drew both.', 'You’re going to enjoy this far too much.'],
    race_cornerGoBare: ['*pink to the ears* Going. Don’t watch me walk.', 'Bare. Hands on my head. Yes, {You}.', 'This is the worst card combination.'],
    race_cornerGo: ['Hands on my head. Yes, {You}.', '*shuffles over* Facing the wall. Happy?', 'Don’t laugh at me.', 'I’m going. I’m going.'],
    race_cornerOff: ['Really? You’re soft.', 'I’ll take that.', 'Best card I never had to pay.'],
    race_cornerDone: ['Can I come out? That was a forfeit and a half.', 'Done. Did I keep still?', '…Is that it? It felt like an hour.'],
    race_cornerDone_cheeky: ['I learnt the wallpaper. Ask me anything about it.', 'Done! I was practically a statue.', 'Rematch. Now. I want revenge.'],
    race_cornerDone_sour: ['Can I come out now, or what?', 'Fine. Done. Happy?', 'That was a stupid card.'],
    race_letOffAw: ['Aw. I mean, phew.', 'Oh. Okay. Lucky me.', 'You’re soft. I like it.'],
    race_swatStart: ['Fair’s fair.', 'Okay, okay.', 'Forfeits are forfeits.'],
    race_swatStartSour: ['Fine. Get it over with.', 'Whatever.', 'Go on, then.'],
    // (the count, a smack at a time; a missed one caught up as the next lands, or on their own after a moment; called out, it doesn't count)
    race_count: ['{Num}.', '{Num}, {You}.', '{Num}!', '{Num}. Ow.'],
    race_countLast: ['{Num}. That’s all of them.', '{Num}! All of them.', '{Num}. Done.'],
    race_countLate: ['…{Missed}. {Num}.', 'Oh! {Missed}. {Num}.', '{Missed}— {num}!'],
    race_countSelf: ['…{Num}. Sorry.', 'Oh. {Num}.', '{Num}. I was counting. Honest.'],
    race_reminded: ['Oops. That one doesn’t count, then.', 'Did I forget? Silly me.', '…Sorry. I’ll count the next one.', 'Must have slipped my mind.'],
    // (sour: counted with attitude, or a mutter instead of a count)
    race_countSour: ['{Num}. Happy now?', '{Num}. Whatever.', '{Num}. Is this fun for you?', '{Num}. Get on with it.'],
    race_skipSour: ['Whatever.', 'This is stupid.', 'I’m not counting.', 'Tch.'],
    race_countLateSour: ['{Missed}. {Num}. Happy?', '{Missed}, {num}. There.'],
    race_countSelfSour: ['{Num}. There.', 'Fine. {Num}.'],
    race_remindedSour: ['Fine. Whatever.', 'Oh, for— fine.', 'Yes, {You}. Sorry, {You}.'],
    // (yours: a missed count, called out; their attitude, called)
    race_remind: ['I didn’t hear a count. That one doesn’t count.', 'No count, no swat. That one’s again.', 'Forgot to count? Then it didn’t happen.'],
    race_called: ['That’s not a forfeit any more. That’s attitude.', 'Right. That’s enough attitude. This is for real now.', 'We’re done playing. That’s attitude, and you’ll answer for it.'],
    race_attitude: ['What? I counted.', 'Fine. Whatever.', 'It’s a stupid game anyway.'],
    // (the paddle and the belt, counted for real: a stroke at a time. A count goes missing when it's too much to keep track of, or with attitude;
    // called out, it doesn't count, and it's one more)
    count_count: ['{Num}.', '{Num}, {You}.', '{Num}… *a sharp breath*', 'Ow— {num}.', '{Num}.'],
    count_countLast: ['{Num}. That’s all of them.', '{Num}… *a shaky breath*', '{Num}. Thank you, {You}.'],
    count_countLate: ['…{Missed}. {Num}.', '{Missed}— {num}. Sorry.', 'Sorry— {missed}. {Num}.'],
    count_countSelf: ['…{Num}. Sorry.', '{Num}. Sorry, I’m counting.', 'Sorry— {num}.'],
    count_lost: ['Ow— *a gasp*', '*a sob*', 'Ah— ow…', '*a sharp cry*'],
    count_reminded: ['Sorry! Sorry. I lost count.', 'I— sorry. I’ll count.', 'Sorry, {You}. I’ll count them.'],
    count_countSour: ['{Num}. Happy now?', '{Num}. Whatever.', '{Num}. Get on with it.', '…{Num}.'],
    count_skipSour: ['Tch.', 'I’m not counting.', 'Whatever.', '*a sullen silence*'],
    count_countLateSour: ['{Missed}. {Num}. There.', 'Fine. {Missed}, {num}.'],
    count_countSelfSour: ['{Num}. There.', 'Fine. {Num}.'],
    count_remindedSour: ['Fine.', 'Yes, {You}. Sorry, {You}.', '…Fine. Counting.'],
    count_remind: ['I didn’t hear a count. That one doesn’t count.', 'Count them. That one’s again.', 'No count, and it doesn’t count.'],
    race_swatEnd: ['Ow. Worth it.', 'Paid in full.', 'Fine. I’ll lose more gracefully.'],
    race_swatEndSour: ['Done? Good.', 'Can I get up now?', 'There. Paid.'],
    race_swatAfter: ['I’m fine. That was… actually quite fun.', 'Yes. Next time, I win.', 'Mm. I’ll live. Cuddle?', 'All paid up.'],
    race_swatMore: ['Worth it.', 'You noticed. Good.', 'I can count. Sometimes.', 'Oops.'],
    race_swatUnnoticed: ['You didn’t notice, did you?', 'I missed one, you know. You weren’t listening.', 'Hmph. You let me off one.'],
    race_swatSour: ['Fine.', 'Can I go now?', 'Whatever. Paid.'],
    race_swatTooHard: ['That was a lot, for a forfeit.', 'Ow. That wasn’t a game any more.', 'That was more than a forfeit.'],
    race_cuddlePaid: ['That’s what you owed me. …You don’t have to let go, though.', 'Paid in full. *doesn’t move*', 'All square. I’m staying put, though.'],
    race_cuddleShort: ['That wasn’t all of it.', 'You still owe me. I was counting.', '*gets up slowly* Short-changed.'],
    race_praised: ['Stop it.', 'Oh. Thank you.', '*hides a smile*', 'Say it again.'],
    race_youSkip: ['You owe me. I’m keeping count.', 'Welsher.', 'I’ll remember that.'],
    // (in fun, and you said later: what they say to it; tapped later, what they say then; and if later never came)
    play_later: ['Promise?', 'I’ll hold you to that.', 'How much later?', 'Is that a threat, {You}?', 'I’ll be waiting.'],
    play_owed: ['Is it later yet?', 'You said later…', 'So. About earlier.', 'I’ve been waiting, you know.'],
    play_lapsed: ['You said later. You forgot.', 'So much for later.', 'I waited all day, you know.'],
    play_deliberate: ['Oops. Look what I did.', 'What are you going to do about it, {You}?', 'I’m sure there was a rule about this.', 'What? I’m not doing anything.', 'Oh no. However did that happen.'],
    play_mischief_raid: ['Didn’t ask. Are you cross?', 'What? It was just sitting there.', 'Mm. Worth it.'],
    play_mischief_hide: ['Lost something? Shame.', 'Warmer… colder…', 'I might know where it is. Might.'],
    play_mischief_rearrange: ['I moved things. Do you like it?', 'Felt like a change. Don’t you dare move it back.'],
    // (something to do, suggested: taken up; their favourite; already at it; in the middle of their own; rather something else; low, and
    // why; wanting you near; asked again after a no; and what they asked for instead, agreed)
    suggest_yes: ['Ooh, {thing}? Okay.', 'Yeah, go on then.', 'That sounds nice, actually.', 'Okay. Good idea.', '{Thing}. Yes, alright.'],
    suggest_yesIll: ['Mm. That’d be nice.', 'Yes please. Something I don’t have to think about.', 'Okay. I can manage that, I think.', 'Mm, go on. Thank you.'],
    suggest_fav: ['Yes! You know me.', 'Ooh, my favourite.', 'You read my mind.', '{Thing}? Yes please.'],
    suggest_already: ['I’m already on it.', 'Way ahead of you.', 'That’s what I’m doing.'],
    suggest_busy: ['I’m in the middle of this.', 'After this, maybe?', 'Let me finish this first.', 'I’ve only just started this.'],
    suggest_rather: ['Mm. I’d rather {thing}, if that’s okay?', 'Not really feeling it. Could I do {thing} instead?', 'Can I do {thing} instead?'],
    suggest_agreed: ['Thank you.', 'Yay. Thanks.', 'Thanks for letting me.'],
    suggest_mood: ['I can’t face anything right now.', 'Not now. I’m just… not up to it.', 'Sorry. I don’t want to do anything.', 'I don’t feel like anything.'],
    suggest_mood_rest: ['I’m shattered. I can’t face anything.', 'Too tired. Sorry.', 'I can barely keep my eyes open.'],
    suggest_mood_fed: ['I’m too hungry to settle to anything.', 'Can’t think about anything till I’ve eaten.', 'My tummy’s rumbling. Not now.'],
    suggest_mood_clean: ['I feel grubby. I can’t settle.', 'I need a wash before I do anything.'],
    suggest_sit: ['I don’t want to do anything. Can we just sit?', 'Could I just sit with you instead?', 'Can I just be with you for a bit?'],
    suggest_pushed: ['I said no.', 'I already said. Please.', 'Still no.', 'You asked. I said no.'],
    // (together, for a while: how long; a little thanks at the end of it, by what it was; five more minutes, asked, and given)
    // (their drawings: all of it from the drawing itself: {subject}, what it is; {part}, the bit they weren't sure of. Brought to you,
    // proud; shown when you ask, shy; on the go; your answer to it; and not now)
    drawing_show: ['I finished it! It’s {subject}. Is it any good?', 'Look— {subject}. I’m actually quite pleased with it.', 'Ta-da. {Subject}. Even {part} came out okay.', 'I did {subject}. I wanted you to see it first.'],
    drawing_showAgain: ['Another one. {Subject}. Fridge-worthy? Only if you want.', 'I did {subject}. I think it’s better than the last one.'],
    drawing_showShy: ['It’s {subject}. It’s not very good.', 'Don’t laugh. It’s meant to be {subject}.', '{Part} went wrong. It’s {subject}, by the way.', 'I finished it. {Subject}. I’m not sure about {part}.'],
    drawing_wip: ['It’s not finished. It’s going to be {subject}.', 'I’m stuck on {part}.', 'Don’t look yet! …Okay, you can look. It’s {subject}.', 'It’s {subject}. Well, it will be.'],
    drawing_wipWithYou: ['That’s as far as I got. It’s going to be {subject}.', 'It’s getting there. {Subject}, see?', 'I’m stuck on {part}. Next time.', 'Not done yet. But look: {subject}, or the start of it.'],
    drawing_doneWithYou: ['Done! {Subject}. Is it any good?', 'Finished. {Subject}. I’m actually quite pleased with it.', 'There. {Subject}. Even {part} came out okay.', 'I finished it with you watching. {Subject}. What do you think?'],
    drawing_praiseProud: ['I know, right?', 'You think so? I worked really hard on {part}.', 'I’m keeping this one forever.', 'Thank you. I think it’s my best.'],
    drawing_praiseShy: ['Really? I wasn’t sure about {part}.', 'You’re just saying that. …Are you?', 'Oh. Thank you. I might do another.', 'Even {part}? Okay. Okay!'],
    drawing_praiseWip: ['You think? I’ll keep going, then.', 'Wait till you see it finished.', 'Okay. I’ll sort out {part}, then it’s done.'],
    drawing_thanks: ['It’s for you. You can keep it.', 'I did it for you, really.', 'You can have it. If you want it.'],
    drawing_fridge: ['On the fridge? Really?', 'The fridge! I’m famous.', 'You’re putting {subject} up? Okay, now I’m blushing.', 'It’s going on the fridge. My drawing. On the fridge.'],
    drawing_later: ['Oh. Okay.', 'Later, then.', 'Fine. It’s not very good anyway.'],
    focus_ask_reading: ['How long shall I read for?', 'Will you sit with me while I read? How long for?', 'How long have I got?'],
    focus_ask_games: ['How long are we playing for?', 'Two-player, then. How long have we got?', 'How long have we got?'],
    focus_ask_drawing: ['Will you sit with me while I draw? How long for?', 'How long can I draw for?', 'Stay while I draw? How long have I got?'],
    focus_ask_tv: ['How long have we got?', 'How long can we watch for?', 'Ooh. How long for?'],
    focus_alone: ['Okay. Thank you.', 'All right. I’ll be here.', 'Mm. I’ll get stuck in.'],
    focus_join: ['Course. Come here.', 'Yes! Sit with me.', 'Budge up, then. I mean, I’ll budge up.', 'I was hoping you would.'],
    focus_done_reading: ['That was nice. Thanks for staying.', 'I got loads read with you there.', 'Thanks for sitting with me.'],
    focus_done_games: ['Good game. Thanks for playing.', 'Did you see that bit? That was all me.', 'That was fun. Same again soon?', 'You’re getting better. Still lost, though.'],
    focus_done_drawing: ['That was nice. Thanks for sitting with me.', 'I like drawing with you there.', 'Pencils down.'],
    focus_done_tv: ['That was nice.', 'Thanks for watching with me.', 'I like this. Us, on the sofa.'],
    focus_done_ill: ['That helped. Thanks for staying with me.', 'I feel a bit less rubbish now.', 'Thanks for keeping me company.', 'Mm. I like being looked after.'],
    focus_more: ['Just five more minutes?', 'Five more minutes? Please?', 'Can we have five more minutes?', 'Aw. Five more minutes?'],
    focus_moreYes: ['Yay.', 'Thank you!', 'Best.'],
    focus_moreNo: ['Okay. Fair enough.', 'Aw. Okay.', 'Worth a try.'],
    // (owning up, or not)
    confess: ['I need to tell you something. {Did}.', 'Can I tell you something? {Did}. I’m sorry.', 'I can’t keep it in. {Did}.'],
    deny: ['What? No. I didn’t.', 'That wasn’t me.', 'I don’t know what you mean.'],
    admit: ['…Okay. I did. I’m sorry I said I didn’t.', '…Yes. It was me. I’m sorry.'],
    caught: ['Oh. You saw that.', '…That wasn’t what it looked like.', 'Ah.'],
    askTreat: ['May I have a treat?', 'Can I have something sweet? Please?', 'I asked first. Can I?'],
    // (a cuddle: wanting you, and saying so; or, spoilt, after one they've no need of; said no to, either way)
    askCuddle: ['Can I come and sit with you?', 'Cuddle? Please?', 'I’ve hardly had you today. Can I have a cuddle?', 'Would you hold me for a bit?'],
    askCuddle_whine: ['Cuddle me. Pleeease?', 'You haven’t cuddled me in *ages*.', '*drapes over the sofa arm* I need a cuddle. I’m wasting away.', 'Just a little one? Go on.'],
    askCuddle_no: ['…Oh. Okay.', 'Okay. Later, then?', '…Right. Okay.'],
    askCuddle_noWhine: ['Hmph.', 'Fine. Be like that.', '*flops back* Fine.'],
    // (grounded: their privileges back, once they've been good; or whined for, long before)
    askBack: ['I’ve been good. Could I have my privileges back?', 'Is there any chance of the telly back? I’ve been really good.', 'Have I been good enough to have my things back yet?'],
    askBack_whine: ['How much longer? This is so boring.', 'Can I have my stuff back? Pleeease?', 'I’ve *learnt my lesson*. Can I have the telly back now?'],
    askBack_no: ['Okay. That’s fair.', '…Okay. Till it’s up, then.', 'Worth asking. Okay.'],
    askBack_noWhine: ['Ugh. Fine.', 'This is so unfair.', '*groans* Fine.'],
    // (given back early: earned, and glad of it; not, and they know it)
    unground_earned: ['Really? Thank you!', 'Oh! Thank you. I did try.', 'Thank you, {you}. I’ll keep it up.'],
    unground: ['Really? …Okay! Thanks!', 'Oh. Already? Thanks!', '*can’t quite believe it* Thank you.'],
    askCorrection: ['Can you… deal with it? I can’t stop thinking about it.', 'I need it to be over. Will you?', '{Did}. I want it dealt with, so I can stop carrying it.'],
    // (consequences, given)
    warned: ['Yes, {you}.', 'Okay. I hear you.', 'I know. Sorry.'],
    excused: ['Thank you.', 'Oh. Okay. Thank you.'],
    // (intimacy: never shown, only the asking and the after. Discreet)
    intim_bid: ['*quietly, against your neck* …Come to bed with me?', '*looks up at you* …Bed?', '*tugs your hand* Come with me. Please?'],
    intim_bidBed: ['*catches your hand before you go* …Stay?', '*holds the covers back* Don’t go yet. Come here.', '*softly* …You could stay a while.'],
    intim_go: ['*takes your hand, pink* Come on, then.', '*smiles, and doesn’t let go of your hand*', '*already up, tugging you after*'],
    intim_yesYours: ['*goes pink* …Yes.', '*smiles against your mouth* I was hoping you’d ask.', '*nods, and takes your hand*'],
    intim_notRightNow: ['*smiles* Not right now. This is nice, though.', 'Mm, not right now. Just stay like this?', '*kisses your cheek* Not now. Later, maybe.'],
    intim_notNow: ['Not now.', '*shakes {their} head gently* Not now.'],
    intim_tired: ['*yawns* I’m shattered. Another time?', 'I’m too tired. Sorry. Tomorrow?'],
    intim_notTonight: ['*sleepy smile* Not tonight. Just goodnight.', 'Not tonight. …Night.', '*snuggles down* Mm, not tonight.'],
    intim_pout: ['*small pout* …Okay.', '*sighs, but stays put* Fine. Later, then.', '*pouts a little* Spoilsport.'],
    intim_night: ['*curled up against you* …Night.', '*half asleep already* Night. Love this.', '*sleepy, warm* …Don’t go anywhere.'],
    intim_againNight: ['*curled up against you* …Again?', '*not sleepy yet* …Again?'],
    intim_again: ['*curled up against you* …Again?', '*catches your hand as you go* …Again?'],
    intim_back: ['*stretches, smiling* That was a nice afternoon.', '*hums, pulling a jumper on*', '*looks very pleased with {themself}*'],
    intim_doze: ['*fast asleep in the tangle of covers*', '*dozing, one arm flung out*'],
    intim_while: ['*leans on you a little longer than usual* It’s been a while…', '*sighs* It’s been a while, you know.', '*restless* …Miss you. You know what I mean.'],
    // (they care back: asking about you)
    askYou_slept: ['Did you sleep all right?', 'Did you sleep okay? You looked tired yesterday.', 'Morning. …Did you sleep?'],
    askYou_eaten: ['Have you eaten?', 'Have you had anything yourself today?', 'Are you eating too? You should.'],
    askYou_sleptYes: ['*smiles* Good.', 'Good. I like it when you sleep.', '*pleased* Okay, good.'],
    askYou_sleptNo: ['Oh no. Early night tonight, then. For you too.', '*frowns* Nap later. I mean it.', 'Have a coffee. And be nice to yourself today.'],
    askYou_eatenYes: ['*smiles* Good.', 'Good. Just checking.', '*nods, satisfied*'],
    askYou_eatenNo: ['Go and have something. I’ll wait.', '*folds arms* Go and eat. I’m not going anywhere.', 'You look after me. Go and look after you.'],
    // (doing it together: tidying, the desk, a walk)
    together_tidy: ['Okay. You do that side, I’ll do this side.', '*rolls up sleeves* Right. Ten minutes.', 'Race you to the last sock.', 'Tidying’s better with two.'],
    together_desk: ['Okay. Heads down.', '*opens the folder* Right. Letters first.', 'Twenty-five minutes. No talking. …Mostly.', '*sits down at the desk, pen ready*'],
    focus_ask_desk: ['How long are we going for?', 'One block, or two?'],
    focus_done_tidy: ['*looks round* That’s so much better. Thank you.', 'Done! It looks like a different room.', '*flops on the sofa* Tidy. Finally.'],
    focus_done_desk: ['*stretches* Done. I actually got through it.', 'That’s the pile gone. Thank you for sitting with me.', '*closes the folder* I feel so much better.'],
    walk_go: ['*already pulling a coat on* Yes! Let’s go.', 'A walk? Okay! Let me get my shoes.', '*grabs a scarf* Ready.'],
    walk_late: ['It’s getting dark. Tomorrow?', 'Bit late for a walk now, isn’t it?'],
    walk_tired: ['*yawns* I’m too tired for a walk.', 'Not now. My legs are done in.'],
    walk_back: ['*pink-cheeked* That was lovely. I needed that.', '*shaking off the cold* Better. Much better.', 'We should do that more.', '*hangs up the coat, smiling*'],
    wind_together: ['*settles in* This is nice.', 'Okay. Slowing down.', '*sighs happily* Just us.'],
    // (the review: their week, looked over together)
    review_ask: ['How was our week?', 'Can we look at the week? …How did I do?', '*hovering by the fridge* How was our week?', '*taps the calendar* Week’s up. How did I do?'],
    review_good: ['*beaming* Not bad, was it?', 'I tried really hard this week.', 'Look. Nearly all green.', '*trying not to look too pleased*'],
    review_mixed: ['Some of it was good… some of it wasn’t.', '*looking at the calendar* …It’s a bit patchy.', 'I know. The red bits.', '*shrugs* Could’ve been better.'],
    review_poor: ['*small* It’s not a good week, is it.', 'That’s a lot of red.', '*not looking at the calendar* …I know.', '*quiet* I didn’t do very well.'],
    review_poorExpect: ['I know it’s been a bad week… *already shifting on the spot*', 'I know what a week like that means.', '*quietly* Bad week. I know what’s coming.'],
    review_praised: ['*glowing* Thank you.', '*grins at the calendar*', 'I’ll do it again next week. Watch.', '*pink, and very pleased*'],
    review_treat: ['A treat? *lights up* Thank you!', '*bounces* Really? Thank you!'],
    review_nod: ['*pleased anyway*', 'Okay. *still smiling*'],
    review_talk: ['*nods* Okay. I’ll try.', 'I know. I will.', '*listening properly*', 'Okay. Next week’s better. Promise.'],
    review_talkExpect: ['*blinks* …That’s it?', 'Oh. *relieved, and a little unsettled*', '…Just a talk? Okay.'],
    review_leave: ['*quiet* Okay.', '…Okay.', '*glances at the calendar, then away*'],
    week_talked: ['I know. I’ve been slipping.', '*looks at the red* …Yeah.', 'Okay. I’ll sort it.', '*nods* I noticed too.'],
    // (told it's a spanking owed, once they've healed)
    deferred: ['*swallows* …Okay.', '…Waiting’s worse, you know.', '*small voice* I know. I’m sorry.', '*nods, not looking at you*'],
    take_lines: ['Fine. Pen and paper.', 'How many?'],
    take_corner: ['…Yes, {you}.', 'Fine.'],
    take_earlyBed: ['But it’s so early.', '…Yes, {you}.'],
    take_privileges: ['All of it? Fine.', '…Okay.'],
    refuse: ['No. I’m not doing it.', 'You can’t make me.', 'I’m done with this.'],
    // (their time up, in the corner or at their lines: how they come out of it is how they are. Quiet, mostly; sorry, after a spanking that
    // reached them; sour, real attitude, which is back-talk; warm and fond after something light, a little cheek, in fun)
    corner_done: ['…Am I done?', 'Can I come out now?', '…Is it time?'],
    // (in the corner, called on it: caught shifting about, hands slipping, looking round, rubbing; caught sat down, or hands down, while you
    // weren't looking; sour, any of them; and, out of the corner while you weren't looking, what they say for it)
    corner_called_fidget: ['Sorry. Standing still.', '…Yes, {You}.', 'Sorry. Feet together.'],
    corner_called_hands: ['Sorry! They slipped.', 'Yes, {You}. Hands on my head.', 'Sorry. Back up.'],
    corner_called_peek: ['I wasn’t looking!', 'Sorry. Eyes on the wall.', 'Just checking you were still there.'],
    corner_called_rub: ['Sorry. I know.', 'Sorry, {You}. Hands on my head.', '…Sorry.'],
    // (caught at it because it's got hard to hold, really, and saying so: quiet, and meaning it. Or, put on, a plea that it's too much:
    // louder, and more of it)
    corner_hurts_arms: ['I’m trying. My arms are shaking.', '*quietly* My arms really ache, {You}.', 'Sorry. I can’t keep them up much longer.', 'They keep dropping. I’m not doing it on purpose.'],
    corner_hurts_seat: ['Sorry. It really stings.', '*sniffs* It’s so sore, {You}.', 'I can’t help it. It throbs.', 'Sorry… it burns, standing still.'],
    corner_hurts_tired: ['Sorry. I’m so tired, I keep swaying.', '*sways* I can hardly stand, {You}.', 'I’m trying. My legs are going.', 'Sorry. I’m wiped out.'],
    corner_plea: ['My arms are going to fall off! It’s been ages!', 'This is way too long, {You}. Seriously.', 'Can I stop now? Please? I can’t do this any more.', 'It huuurts. Can’t I just sit down?',
      'I’ve been here forever. Isn’t that enough?'],
    // (still, and asked how they're holding up)
    corner_check_fine: ['…I’m fine, {You}.', 'I’m okay. Thinking.', '*nods at the wall* Okay.', 'I’m all right.'],
    corner_check_holding: ['I’m okay. My arms are getting heavy.', 'Holding on, {You}.', 'It’s getting harder. I’m all right.', '…Still here. Still sorry.'],
    corner_check_arms: ['My arms are shaking. I’m trying.', '*arms trembling* I don’t know how much longer I can keep them up.', 'They’re so heavy, {You}.'],
    corner_check_seat: ['It really stings, standing here.', '*shifts* It’s so sore.', 'It throbs. I’m trying not to rub it.'],
    corner_check_tired: ['I’m so tired, {You}. I keep swaying.', 'I can hardly keep my eyes open.', '*sways* I’m wiped out.'],
    corner_check_sour: ['What.', 'I’m fine. Obviously.', '*stares at the wall* Is it over yet?', 'Do you want something?'],
    // (what you did about it: a reminder; more time; called a day; back over your knee; and back to the wall after)
    corner_reminded: ['Yes, {You}.', 'Sorry. Still now.', '*straightens up* Yes, {You}.'],
    corner_reminded_sour: ['*huffs* Fine.', 'Yes. I heard you.', '*mutters at the wall*'],
    corner_reminded_hurt: ['I’ll try, {You}.', '*sniffs* Okay. I’ll try.', 'Okay… I’m trying.'],
    corner_extended: ['…Yes, {You}.', 'Sorry. I’ll stay still.', '*groans quietly* Yes, {You}.'],
    corner_extended_sour: ['Oh, come on.', 'That’s not fair.', 'Fine. Whatever.', 'Tch.'],
    corner_extended_hurt: ['*small voice* But it hurts…', '…Okay. *sniffs*', 'But I wasn’t— okay.', 'I really was trying.'],
    corner_eased: ['*lets out a breath* Thank you, {You}.', 'Thank you. I really couldn’t…', '*turns, wobbly* Thank you for noticing.', 'Thank you. Sorry I couldn’t hold it.'],
    corner_eased_attitude: ['Really? *quick turn* Thanks!', 'Oh! Okay. Thanks.', '*grins* That wasn’t so bad.', 'Finally.'],
    corner_eased_fine: ['Oh. Am I done?', 'Already? Okay.', '…Thank you, {You}.'],
    corner_topUp: ['No, please, I’ll stand still!', '*face falls* Yes, {You}.', 'I’m sorry! I’ll stop!', '…Okay. I’m coming.'],
    corner_topUp_sour: ['Seriously?', 'Oh, for— fine.', 'That’s not fair! *stomps over*', 'You’re joking.'],
    corner_topUp_plea: ['But I couldn’t help it!', 'Please, I wasn’t being naughty, it really hurts…', 'No— I was trying!', '*teary* But I wasn’t doing it on purpose.'],
    corner_topUp_race: ['Wait, that’s real? Okay. Okay.', 'Oh. That’s… not play any more, is it.', '*goes quiet* Sorry, {You}.', 'I didn’t mean— okay.'],
    corner_back: ['*sniffs, back to the wall* Yes, {You}.', 'Hands on my head. Yes, {You}.', '*shuffles back* I’ll be still. I promise.'],
    corner_called_sat: ['I was only resting my legs.', 'Oh. How long were you there?', 'Sorry! Up. I’m up.'],
    corner_called_sour: ['Fine.', 'Whatever.', 'I wasn’t doing anything.', 'Tch.'],
    corner_left: ['It was long enough.', 'I was done standing there.', 'My legs hurt. So I stopped.'],
    // (come and sit with me: cuddled up on the sofa. Not wanting to; coming; coming out of a sulk. Warm, or less so (Cool))
    cuddle_no: ['Not right now.', 'I’d rather not.', '…I’m fine where I am.'],
    cuddle_start: ['*tucks in against your side* Hi.', 'Mm. My favourite seat.', '*curls up against you* This is nice.', 'Room for me? …There’s always room for me.'],
    cuddle_startCool: ['…Okay.', '*sits, a little stiffly* Okay.', 'For a bit.'],
    cuddle_startAsked: ['*snuggles straight in* Thank you.', 'Mm. That’s better.', '*burrows in* I needed this.'],
    cuddle_startWhined: ['Knew you would. *settles in*', 'Mm. Good. *wriggles in*', 'See? Easy.'],
    cuddle_startOwed: ['*plonks down beside you* Pay up, then.', '*settles in* I’ll be counting, you know.', 'Mm. Best forfeit. I win twice.'],
    cuddle_startSulk: ['…Fine. *snuggles in anyway*', '*comes, slowly* …I’m still cross. *leans in*', '…Only because you asked.'],
    // (kisses: the forehead, the cheek, the lips; the first on the lips; turned to the cheek, not yet; a flurry)
    cuddle_forehead: ['*eyes close* Mm.', '*a small, happy sigh*', '…I like it when you do that.'],
    cuddle_foreheadCool: ['…Mm.', '*lets you*', '…Thanks.'],
    cuddle_cheek: ['*turns pink* …Hi.', '*giggles* What was that for?', '*hides a smile against your shoulder*'],
    cuddle_cheekCool: ['…Okay.', '*doesn’t pull away*', '…Mm.'],
    cuddle_lips: ['*kisses you back, soft* …Mm.', '*goes pink to the ears* …Again?', '…I could get used to that.'],
    cuddle_lipsCool: ['…Mm.', '*a small smile, despite {themself}*'],
    cuddle_lipsFirst: ['*very still, then a smile* …Oh.', '…I’ve wanted you to do that.', '*pink to the ears* …Hi.'],
    cuddle_turnCheek: ['*turns {their} cheek to it, shy* …Not yet.', '*ducks, so it lands on {their} cheek* …Soon, maybe.', '*a shy smile, cheek offered instead*'],
    cuddle_open_lips: ['*looks at your mouth, then back up* …Is that all I get?', '*tilts {their} face up to yours*', '…You keep missing.'],
    cuddle_open_deep: ['Come here, you.', '*draws you down to {them}* Properly, this time.', '*smiles against your mouth* …More.'],
    cuddle_deepFirst: ['*melts into it*', '…Oh. Hello.', '*a soft sound, and kisses you back*'],
    cuddle_deep: ['*kisses you back*', 'Mm.', '*hums against your mouth*'],
    cuddle_deepStop: ['*a dazed smile* …Hi.', 'Mm. Spoilsport.', '*rests {their} forehead on yours* …Wow.'],
    cuddle_breath: ['*comes up for air, laughing* Breathe. I need to breathe.', '*pulls back, pink* …Wow. Hi.', '*tucks {their} head into your shoulder, grinning*'],
    cuddle_kissMany: ['*giggles* Okay, okay!', 'Hey! *laughing* I can’t breathe.', '*squirms, grinning* You’re ridiculous.'],
    // (their hair stroked; held close)
    cuddle_hair: ['*melts* Mmm.', 'Don’t stop.', '*eyes drift shut* …That’s nice.'],
    cuddle_hairCool: ['…That’s nice.', '*lets {their} head rest on you*'],
    cuddle_hold: ['*squeezes back* Mine.', '*snuggles closer* Mm.', '…Safe.'],
    cuddle_holdCool: ['…Okay.', '*relaxes, a little*'],
    // (asleep on you: their hair stroked, a kiss on the forehead; dropping off; waking on their own)
    cuddle_asleep_hair: ['*sighs in {their} sleep*', '*snuffles, and settles*'],
    cuddle_asleep_hold: ['*nestles in, still asleep*', '*sighs, and sleeps on*'],
    cuddle_asleep_forehead: ['*a little smile, still asleep*', '*mumbles something, and sleeps on*'],
    cuddle_dozed: ['*breathing slows*', '*head heavy on your shoulder* …mm…', '*dozes off*'],
    cuddle_woke: ['*stirs* …Did I fall asleep?', 'Mm… how long was I out?', '*blinks up at you* …Hi.'],
    // (wanting to get up: hungry, restless, their bedtime; told a little longer; up anyway)
    cuddle_wants_hungry: ['My tummy’s rumbling. Can I get something to eat?', '…I’m hungry. Can I get up?', 'Food? Please?'],
    cuddle_wants_restless: ['Can I get up now?', 'My leg’s gone to sleep. Can I move?', 'I’m getting fidgety. Can I get up?'],
    cuddle_wants_bed: ['It’s my bedtime…', 'I should go to bed.', '*yawns* …Is it bedtime?'],
    cuddle_longer_hungry: ['…Okay. A little longer.', 'My tummy disagrees, but okay.'],
    cuddle_longer_restless: ['Okay. *settles back*', 'Five more minutes. Then I’m moving.', '*wriggles, then settles* Okay.'],
    cuddle_longer_bed: ['Okay. A little longer. *yawns*', 'Mm. Five more minutes.'],
    cuddle_upAnyway: ['I really do need to get up. Sorry.', '*wriggles free* Sorry. I have to.'],
    // (up: to eat, restless, to bed; woken gently; carried to bed; told that's enough, warm or less so)
    cuddle_up_hungry: ['Thank you. *kisses your cheek* Food!', 'Back in a bit.'],
    cuddle_up_restless: ['Thanks. That was nice.', '*stretches* That was nice.'],
    cuddle_up_bed: ['Night. Thank you for that.', '*yawns* Night night.'],
    cuddle_woken: ['Mm… sorry, I nodded off.', '*yawns* …I was comfy.', 'Already?'],
    cuddle_carried: ['*mumbles* …thank you…', '*holds on, half asleep*', '*snuggles into the pillow*'],
    cuddle_end: ['Thank you. I needed that.', '*stretches* That was nice.', 'Again later?'],
    cuddle_endCool: ['…Okay.', 'Thanks.', '…That was okay.'],
    // (in front of the telly, cuddled up for it)
    cuddle_noTv: ['I’m fine here, thanks. *eyes on the screen*', '…I’m watching.', 'Maybe in a bit.'],
    cuddle_startTv: ['*shuffles over against you, eyes still on the screen*', 'Mm. Best seat in the house.', '*curls up against you* You’re comfier than the cushions.'],
    cuddle_startTvCool: ['…Okay. *sits, still watching*', '*settles, a little stiffly, eyes on the screen*'],
    cuddle_endTv: ['*sits back up, still watching* Thanks.', 'Mm. Back to it, then.', '*squeezes your hand, and back to the screen*'],
    // (kissed back, nuzzled; unasked, a nuzzle, a kiss stolen)
    cuddle_back_nuzzle: ['*nuzzles into your neck*', '*burrows in closer* Mm.', '*nose in your collar, smiling*'],
    cuddle_back_cheek: ['*kisses your cheek back*', '*returns it, quick, on your cheek* There.', '*pecks your cheek* Fair’s fair.'],
    cuddle_back_lips: ['*kisses you back, and lingers*', '*doesn’t let you go just yet*', '*follows you as you pull away* …Mm.'],
    cuddle_nuzzle: ['*nuzzles into your neck, sighing*', '*rubs {their} cheek against your shoulder*', '*tucks {their} nose under your jaw*'],
    cuddle_steal: ['*steals a kiss* …What? You were taking too long.', '*kisses you, quick, and looks very pleased with {themself}*', '*pulls you down for a kiss* Mine.'],
    // (leaning in, and stopping just short)
    cuddle_tease: ['*pouts* Tease.', '…Tease.', '*huffs* You did that on purpose.'],
    cuddle_teaseAgain: ['Don’t you dare do that again.', '*narrows {their} eyes* Again? Really?', 'Mean. You’re mean.'],
    cuddle_teaseSteal: ['*closes the gap {themself}* Ha.', '*grabs your collar and kisses you* Nice try.', '*doesn’t let you stop short* Got you.'],
    cuddle_teaseFlat: ['*laughs* What are you doing?', '*giggles* You’ve got a funny look on your face.', '…Hi? *amused*'],
    cuddle_teaseCool: ['*looks away*', '…Don’t.', '*turns {their} face away*'],
    // (talking cuddled up)
    cuddle_praised: ['*glows* …You mean that?', '*hides {their} face in your shoulder, pleased*', 'Mm. Say it again.'],
    cuddle_daySoon: ['You asked me that earlier, silly. Nothing’s changed.', 'Same as when you asked before. Quiet.', '*smiles* Still the same day.'],
    // (a kiss in passing, from a tap: the forehead, the cheek, the lips, and cooler; the lips, turned to the cheek; the first on the lips;
    // kissed back, or nuzzled; through a sulk; the lips, sulking; a good many in an hour; asleep)
    kiss_forehead: ['*leans into it* Mm. What was that for?', '*eyes close for a moment* …Hi.', '*smiles up at you*'],
    kiss_foreheadCool: ['…Mm.', '*lets you*', '…Thanks.'],
    kiss_cheek: ['*goes pink* …Hi yourself.', '*giggles* What’s that for?', '*touches {their} cheek after, smiling*'],
    kiss_cheekCool: ['…Okay.', '*doesn’t pull away*'],
    kiss_lips: ['*kisses you back* …Mm. Hello.', '*a dazed smile* …Again?', '*catches your sleeve as you go* …One more.'],
    kiss_lipsCool: ['…Mm.', '*a small smile, despite {themself}*'],
    kiss_lipsFirst: ['*very still, then a smile* …Oh.', '…Out of nowhere, like that?', '*pink to the ears* …Hi.'],
    kiss_turnCheek: ['*turns {their} cheek to it* …Not just now.', '*ducks, so it lands on {their} cheek*'],
    kiss_back_nuzzle: ['*nuzzles into you* Mm.', '*tips {their} face up, smiling* More of those, please.'],
    kiss_back_cheek: ['*kisses your cheek back* There.', '*returns it, quick* Fair’s fair.'],
    kiss_back_lips: ['*kisses you back, and lingers*', '*follows you as you pull away* …Mm.'],
    kiss_sulk: ['…I’m still cross. *leans in a little anyway*', '*grumbles, but doesn’t pull away*', '…Hmph. *the corner of {their} mouth twitches*'],
    kiss_sulkLips: ['*turns {their} face away* Don’t.', '…No. I’m cross with you.', '*pulls back* Not now.'],
    // (asked to add to their terms: yes, or not yet, and why)
    term_yes: ['Okay. Yes. I trust you.', '…Yes. All right.', 'Yes. I think I’d like that, actually.'],
    term_yes_spanking: ['…Yes. If that’s what it takes. I trust you.', 'Okay. Yes. Across your knee, if I’ve earned it.'],
    term_yes_implements: ['…Okay. Yes. Not just your hand, then.', 'Yes. I trust you with that.'],
    term_yes_bare: ['*goes pink* …Yes. If you say so.', 'Okay. Yes. That’s… yes.'],
    term_yes_kisses: ['*smiles* Yes. I’d like that.', 'Yes. Please, even.'],
    term_yes_intimacy: ['*goes pink* …Yes. I’d like that too.', '*can’t quite look at you* Yes. I’ve been wanting that.'],
    term_notYet_cross: ['Not now. Not while I’m cross with you.', 'You’re asking me that *now*? No. Not yet.'],
    term_notYet_trust: ['Not yet. I don’t think I’m ready. Ask me again in a while?', 'I… not yet. I need to trust you a bit more first.'],
    term_notYet_close: ['Not yet. I need to feel closer to you first.', 'Can we wait on that? I’m not there yet.'],
    kiss_lots: ['*laughing* What’s got into you?', 'Okay, okay! *giggles* You’re very kissy today.', '*squirms, grinning* I get it. You like me.'],
    kiss_asleep: ['*a little smile, still asleep*', '*sighs in {their} sleep, and settles*', '*mumbles something, and sleeps on*'],
    // (tucked in with the book still open, and you staying while they read)
    goodnight_read: ['Mm. Just till I get sleepy.', 'Tucked in, and a book, and you. Perfect.', '*shuffles over to make room* Okay.'],
    corner_done_contrite: ['…Can I come out? I’m sorry.', 'I’ve had a think. I’m sorry.', '…I’m ready to say sorry properly.'],
    corner_done_sour: ['Can I come out now, or what?', 'That was pointless.', '…Satisfied?'],
    corner_done_cheeky: ['I know every crack in that wall now. Intimately.', 'Done. I counted the dots on the wallpaper. Twice.'],
    // (after a spanking, before its aftercare: up from your lap, waiting to hear if there's more; then told)
    follow_wait: ['…Is that it?', '…Can I get up?', '…', '…Are we done?'],
    follow_lines: ['…Yes, {you}.', '…Okay. Pen and paper.'],
    follow_corner: ['…Yes, {you}.', '…Okay.'],
    follow_privileges: ['…That’s fair.', '…Okay. I know.'],
    follow_bed: ['…Yes, {you}. Goodnight.', '…Okay. Night.'],
    lines_done: ['Done. Every single one.', 'Finished.', 'That’s all of them.'],
    lines_done_contrite: ['Done. All of them. I’m sorry.', '…Finished. I meant every one.', 'All done. I won’t do it again.'],
    lines_done_sour: ['There. Happy?', 'Done. Not that it changes anything.', 'Fine. Done. Can I go now?'],
    // (lines that aren't what they should be (js/world.js linesOutcome): short, and owning it or not; a scrawl; the line changed. Given up
    // partway. Then, checked: taken, or to be done again)
    lines_done_short: ['That’s enough of those.', 'I’ve done most of them. My hand hurts.', 'That’ll do. I got the point.'],
    lines_done_short_sly: ['Done! All of them.', 'Finished. Every one.', 'All done.'],
    lines_done_sloppy: ['Done.', 'There. Finished.', 'All of them. Done.'],
    lines_done_wrong: ['All done. Every single one.', 'Finished! Read them, if you like.', 'Done. I think you’ll find they’re all there.'],
    lines_quit: ['I’m not doing any more of these.', '*puts the pen down* No. I’m done.', 'This is pointless. I’m stopping.', '*pushes the pad away* That’s it. No more.'],
    lines_taken_done: ['Thank you.', '…Thanks for checking them.', 'Okay.'],
    lines_taken_let: ['…Okay. Thanks.', 'Right. Good.', '*relieved* Okay.'],
    lines_taken_wrong_fun: ['*grins* You didn’t read them properly, did you?', 'Oh. Okay then. *trying not to smile*'],
    lines_again: ['…Fine. Again.', '*sighs* All of them?', '…Okay. Properly, this time.', '…Yes, {you}.'],
    lines_again_fun: ['*laughing* Worth it.', 'Oh, you noticed. Fine. Again.', '*grins* Had to try.'],
    lines_again_refuse: ['No. I’ve done them.', 'I’m not doing them again.', 'I did them. Once is enough.'],
    lines_done_cheeky: ['Done. Neatest handwriting you’ve ever seen, by the way.', 'All done. I only drew one tiny doodle on the last page.'],
    // (when it's not right between you: js/world.js)
    talk_unfair: ['Can we talk? Properly? Some of what’s been happening hasn’t been fair.', 'I need to say something. You’ve been punishing me for things that aren’t things.'],
    talk_harsh: ['Can we talk? It’s been too much. More than I agreed to.', 'I need to say something. It’s gone too far, lately.'],
    talk_neglect: ['Can we talk? I feel like I’m on my own in this.', 'Do you even want to do this any more? You’re never here.'],
    talk_word: ['Can we talk? I’ve had to use my word too often. That scares me.', 'I need to talk about the last few times. I had to stop it.'],
    talk_hurt: ['Can we talk? I don’t think you even like me any more.', 'I need to say something. I keep getting hurt, and you don’t seem to notice. I don’t know what I am to you now.'],
    talk_slack: ['Can we talk? You said you’d hold me to it. You don’t. I need you to.', 'I asked you for this because I can’t do it on my own. And you just… let me.'],
    talk_repaired: ['…Okay. Thank you for hearing me.', 'Okay. Let’s try again. Properly.'],
    // (poorly, with nothing to pass the time: asking for a book, or the telly brought round (grounded, warily); not now; reminded
    // they're grounded; brought it; surprised by it, unasked; grounded, and they know it; the grounding let go, or held over; you with them)
    askIll_book: ['There’s no book by the bed. Would you bring me one? Any one.', 'Could you bring me a book? I’ve nothing to read, and I can’t face getting up.',
      'Would you fetch me something to read? I’m going spare just lying here.'],
    askIll_tv: ['Could you move the telly round, so I can see it from bed? I’m so bored.', 'Would you turn the telly to face the bed? Please? Just while I’m ill.',
      'I can’t see the telly from here. Could you bring it round to the end of the bed?'],
    askIll_tvGrounded: ['I know I’m grounded. I know. But… could I have the telly, just while I’m ill? You can say no.',
      '…Can I ask something? I know I’m not allowed the telly. But I’m so bored, lying here. Could I, just while I’m poorly?',
      'I’m not trying to get out of it. I just… could the telly come round, while I’m ill? It’s fine if not.'],
    illNo: ['Oh. Okay.', '…Okay. Later, maybe.', 'Okay. I’ll just lie here, then.'],
    illNo_grounded: ['…No, I know. That’s fair. I did ask for it.', '…Okay. I knew you’d say that. It was worth asking.', '*small sigh* Okay. I know.'],
    illGot_tv: ['Thank you! Oh, that’s so much better.', 'You’re the best. Thank you.', 'Oh, thank you. I can see it from here now.'],
    illGot_book: ['Thank you. Just what I needed.', 'Oh, thank you. Something to do at last.', 'Thank you. You’re lovely to me.'],
    illSurprise_tv: ['You moved the telly? For me? Oh, that’s lovely.', 'Oh! You brought it round to the bed. You didn’t have to do that.', '*lights up* For me? You went to all that trouble?'],
    illSurprise_book: ['Oh, a book! You thought of me. Thank you.', 'You brought me a book? That’s so thoughtful.', '*smiles* You knew I’d want one. Thank you.'],
    illGuilty: ['You moved it? For me? …But I’m grounded. Aren’t I?', 'Oh, that’s so kind. But… I’m still grounded. Aren’t I?', 'Thank you. I mean it. …Am I still grounded, though?'],
    illGroundAsk: ['Really? Thank you. …And my grounding?', 'Oh, thank you. Thank you. …What about my grounding, though?', 'You’re sure? …What about my grounding?'],
    illGot_lift: ['Really? Thank you. I won’t forget that.', '*eyes wide* Not any more? …Thank you. Really.', 'You’re being so kind to me. Thank you.'],
    illGot_pause: ['That’s fair. Thank you. Really, thank you.', 'Okay. When I’m better, then. Thank you for this.', 'Deal. Thank you for letting it wait.'],
    illJoin_tv: ['Will you watch it with me? Just for a bit?', 'Stay and watch with me?', 'Watch something with me? Please?'],
    illJoin_book: ['Will you sit with me while I read? Just for a bit?', 'Stay with me a while?', 'Sit with me? I like it when you’re here.'],
    // (you asked to join them: yes, and how long can you stay?)
    illJoined_tv: ['Yes! Budge up. How long have we got?', 'Would you? Get in. How long can you stay?', 'Please. How long for?'],
    illJoined_reading: ['I’d like that. How long can you stay?', 'Mm. Yes please. Stay a while?', 'Would you? How long have I got you for?'],
    // (poorly, and you've come to them: how they are, left to it, so-so, or well looked after)
    illOpen_sorry: ['I feel horrible. And nobody’s been near me for ages.', 'Everything aches. And I’m bored. And on my own.', '*sniffs* I’m dying. Slowly. All by myself.', 'Oh. You remembered I’m here.'],
    illOpen_grotty: ['Still grotty. A bit better for seeing you.', 'Bunged up and fed up. Hi.', 'My head’s full of cotton wool. Hello.', 'Meh. Better than this morning. I think.'],
    // (the last stretch, on the mend: bored of the bed; and up, on the sofa with a blanket)
    illOpen_restless: ['I’m so bored. I feel loads better. Can I get up? Just to the sofa?', 'I think I’m on the mend. I’m going stir crazy in here.', 'If I look at this ceiling much longer I’ll scream. I feel better, honest.'],
    illOpen_up: ['Much better out here. Thank you.', 'Sofa. Blanket. This is the life.', 'Out of bed at last. Still a bit wobbly.'],
    askIll_up: ['Can I get up for a bit? Just to the sofa. I’m going round the bend in here.', 'I feel heaps better. The sofa? With a blanket? Please?', 'Can I come and sit on the sofa? I’ll be good. I’ll keep the blanket on.'],
    illUp_yes: ['Freedom! …Slowly. Freedom, slowly.', 'Thank you. Blanket, sofa, me.', 'Oh, thank you. I’ve missed the sofa.'],
    illUp_offered: ['Really? Yes. Yes please.', 'Oh, yes. I’m sick of this bed.', 'Can I? Yes please.'],
    illUp_no: ['Fine. More ceiling, then.', '*flops back* Okay. A bit longer.', 'Okay. But I’m asking again later.'],
    illUp_notYet: ['I don’t think I could. Everything goes swimmy when I sit up.', 'Not yet. I’d only have to come back.', 'Maybe later. My legs feel like string.'],
    // (a hot drink: asked for, and brought)
    illWant_drink: ['Could I have a hot drink? Lemon and honey?', 'Something hot to drink? My throat’s like sandpaper.', 'A hot drink. With honey in. Please?'],
    illDrink: ['Lemon and honey. Mm. Thank you.', '*wraps both hands round the mug* That’s lovely.', 'Warm. Thank you. I can almost taste it.'],
    // (their forehead, felt: how hot they are)
    illFelt_hot: ['Your hand’s so cool. That’s nice.', 'Am I hot? I feel shivery.', 'Leave it there. That’s lovely.'],
    illFelt_warm: ['Am I still warm? I feel a bit better.', 'Mm. Leave your hand there a minute.', 'Warm? I thought I was cooling down.'],
    illFelt_cooler: ['Cooler? I think I am.', 'See? Getting better.', 'I feel a bit more like me.'],
    illFelt_nearly: ['Normal? I told you I was better.', 'See? Fine. Practically.', 'Can I get up, then?'],
    // (some days on, better: remembered)
    remember_nursed: ['I keep thinking about when I was ill. {Thing}. Thank you for that.', 'Do you know what I liked, when I had that cold? {Thing}. I never said.', 'You were so good to me when I was poorly. {Thing}, especially.'],
    remember_nursedAll: ['I never said properly. Thank you for looking after me when I was ill.', 'When I had that cold… you were lovely. I wanted you to know.'],
    remember_leftIll: ['When I was ill… I was on my own a lot. Next time, would you look in on me?', 'That cold was lonely. I’m not having a go. I just wanted you to know.'],
    illOpen_pampered: ['I could get used to being looked after like this.', 'Still poorly. But very well looked after.', 'If I have to be ill, this is the way to do it.', 'Hello, you. I’m being pampered.'],
    // (asked if they'd like the telly brought round, or a book: yes; grounded, reminding you; lying down for the cream)
    illOffer_yes: ['Would you? Yes please.', 'Oh, yes please.', 'Mm. Yes. Please.'],
    illOffer_grounded: ['I’d love that. …I’m grounded, though.', 'Yes please. …Am I allowed? I’m grounded.', 'Could I? I’m still grounded…'],
    illCream_lie: ['*rolls over, slowly* Careful. It’s tender.', 'Mm. Gently, please.', '*face in the pillow* Okay. Ready.'],
    // (asked if there's anything they'd like: the cream, sore; soup; a book; the telly; a cuddle; or just you)
    illWant_cream: ['Could you put some cream on? It’s still sore, lying on it.', 'My bottom’s still tender. Some cream, maybe?', 'Cream? It’s sore, and I can’t get comfy.'],
    illWant_soup: ['Is there any more soup? I’m actually a bit hungry.', 'Soup. I think I could manage some soup.', 'I’m hungry. That’s a good sign, isn’t it? Soup?'],
    illWant_book: ['Something to read? I think I could manage a book.', 'A book would be nice. Anything.', 'Something to read. My head’s clear enough for a book.'],
    illWant_tv: ['Could we have the telly round? Just something on.', 'The telly, round where I can see it? Please?', 'Something to watch. The telly, maybe?'],
    illWant_cuddle: ['A cuddle. Just a cuddle.', 'You. Here. Under the duvet.', 'Can I have a cuddle? I won’t breathe on you.'],
    illWant_you: ['No. Just you popping in. That’s nice.', 'I’ve got everything I need. Stay a minute?', 'Nothing. You’re here. That’s enough.'],
    // (the cream, poorly, on the bed; said you'd bring it, and didn't)
    salve_thanksIll: ['…That’s better. Thank you for looking after me.', 'Mm. Cool. Thank you.', 'That’s so much better. Thank you.'],
    creamLapsed: ['You said you’d bring the cream.', 'I thought you were bringing the cream…', 'Never mind the cream. It’s fine.'],
    // (something tidied for them, quietly, while they were poorly: noticed)
    noticed_tissues: ['You cleared my tissues. You didn’t have to do that.', 'Oh. The tissues have gone. Thank you.', 'Somebody’s been tidying round me. Thank you.'],
    noticed_mess: ['You tidied. While I was lying here. Thank you.', 'The room’s tidy. You did that for me?', 'You tidied up. You didn’t say a word. Thank you.'],
    noticed_telly: ['Did you turn the telly off? I must have nodded off.', 'Oh. The telly’s off. I was asleep, wasn’t I? Thank you.'],
    noticed_mug: ['You took my mug. I was going to do that. Eventually.', 'The mug’s gone. Thank you.'],
    noticed_dishes: ['You did the washing-up. Thank you.', 'The sink’s empty. That was you, wasn’t it? Thank you.'],
    // (talking it through, when they've been upset a while: nothing at first, guarded; what it is; thanks; a promise broken, later)
    through_nothing: ['…It’s nothing. I’m fine.', 'Nothing. Forget it.', '*shrugs* I’m fine. Really.', 'It doesn’t matter.'],
    through_unfair: ['{Thing}. I hadn’t done anything, and you didn’t ask. You just decided.', 'It’s {thing}. It wasn’t fair. I hadn’t done what you thought I had.',
      '{Thing}. You didn’t even ask me first.'],
    through_harsh: ['{Thing}. I know I’d earned something. Not that much.', 'It’s {thing}. It was more than it should have been, for what I did.',
      '{Thing}. It felt like you were cross, not fair.'],
    through_word: ['Last time. I had to use my word, and it scared me that I needed to.', 'I had to stop it. With my word. I keep thinking about why I had to.'],
    through_red: ['When I said red. It had been too much for a while before that.', 'I had to say red. I shouldn’t have had to get that far.'],
    through_leftIll: ['When I was poorly. You left me to it. I felt like I didn’t matter.', 'I was ill, and you hardly came near me. That hurt more than the cold did.'],
    through_dealBroken: ['You promised me {what}, after. I did my part. It never happened.', 'We made a deal. I kept my side of it. You didn’t keep yours.'],
    through_laterLapsed: ['You said we’d deal with it later. Then you never did. It just hung there.', 'You said “later”, and later never came. I kept waiting for it.'],
    through_sulk: ['When I was upset, you just shut me down. Or left me in it. I needed you to come and find me.',
      'I sulked, I know. But I was sulking for a reason, and you didn’t ask what it was.'],
    through_promiseBroken: ['You said you’d do better. And then it happened again.', 'We talked about this. You promised. And it happened again anyway.'],
    through_alone: ['You’re not here. Not really. I feel like I’m doing this on my own.', 'I miss you. You’re around, but you’re not with me.'],
    through_unsure: ['I don’t know. I just feel… off. With us.', 'I can’t put my finger on it. Something’s not right, and I don’t know what.'],
    through_thanks: ['…Thank you. For asking, and for listening.', '…Okay. I believe you. Thank you.', '*small nod* Thank you for asking.'],
    through_thanksUnsure: ['…Thank you for asking, anyway. It helps that you noticed.', '…Okay. Thank you. I’ll tell you if I work it out.'],
    through_broken: ['You promised. You said you’d do better.', 'We talked about this. You said.', '…You said it wouldn’t happen again.'],
    // (a correction you got wrong, owned: straight away, or at the next day's check-in)
    owned_unfair: ['…Thank you. For saying it.', '*lets out a breath* Okay. Thank you. That means a lot.', '…I didn’t think you’d say that. Thank you.'],
    owned_harsh: ['…Thank you. It was a lot.', '*nods* Okay. Thank you for saying so.', '…It helps, you saying that.'],
    ownedLate_unfair: ['…Thank you. I’ve been carrying that since.', '…Okay. I wish you’d said it then. But thank you.'],
    ownedLate_harsh: ['…Thank you. It helps to hear it, even now.', '…Okay. Thank you for saying so.'],
    // (checking in, the day after play: how it sits with them now; still tender; and when you stand by it)
    checkin_fun: ['Good! Really good. I liked it.', '*grins* I’d do it again. Is that the wrong answer?', 'Fine. Better than fine, actually.'],
    checkin_fair: ['…It was fair. I needed it, I think.', 'I’m okay. I knew I had it coming.', 'Better. It’s done, and we’re okay. That’s what matters.'],
    checkin_owned: ['Better. You said sorry, and that helped.', 'I’m okay. It helped, you owning it.'],
    checkin_lot: ['It was a lot. More than I thought it’d be. But I’m okay.', '…It was a lot. I’m glad you asked.'],
    checkin_word: ['I’m okay. I was scared, a bit, having to stop it. But I’m glad I did.', '…Better now. I didn’t like having to stop it. Thank you for asking.'],
    checkin_unfair: ['Honestly? It still feels unfair. I hadn’t done it.', '…I don’t think I deserved it. I still don’t.'],
    checkin_harsh: ['Honestly? It was too much, for what I did.', '…It was more than it should have been. I’ve been thinking about it.'],
    checkin_sore: ['Still a bit tender, sitting down.', '*shifts* Still sore, a little.', 'I can still feel it when I sit.'],
    checkin_stood: ['…Okay. I hear you.', '*quiet* …Okay.', '…If you say so.'],
    // (what they'd like to do, given the choice)
    choose_film: ['Could we watch a film? Together?', 'A film! You and me, on the sofa.'],
    choose_games: ['Video games! You’re on.', 'Could we play something on the computer? Together?'],
    choose_drawing: ['Would you sit with me while I draw?', 'Drawing? You could sit with me.'],
    choose_cards: ['Snap! I’ll beat you this time.', 'Cards? Snap. I’m feeling lucky.'],
    choose_puzzle: ['A puzzle. The two of us.', 'Could we do a jigsaw together?'],
    choose_board: ['A board game! The race one.', 'Could we play a board game?'],
    leave: ['I can’t do this any more. I’m taking it back. All of it.', 'I’m ending it. I’m sorry. I need to look after myself now.'],
  },
  repetition: {
    start: ['I know. {Did}. I know.', 'All right. I did promise.', 'I know. I forgot. I always forget.'],
    flinching: ['I’ll remember— I will—', 'Ow— yes— I hear you—'],
    struggling: ['I wasn’t thinking— I just drifted—', 'Ah! I know, I know—'],
    edge: ['I’m sorry— I’ll remember this time—', 'Please— I’ll pay attention, I promise—'],
    past: ['I’m sorry— I’m sorry, {you}—'],
    accept: ['Yes. I know. You’re right.', 'I know why. I do.'],
    flushed: ['Don’t look at my face.', 'I’m bright red, aren’t I. Don’t say it.'],
    soothe: ['…mm. That’s kind.', 'Oh— that helps.'],
    defy: ['It was only once!', 'I didn’t mean to. That should count.', 'You sound exactly like my mum.', 'I just forgot. That’s not a crime.'],
    yield: ['…All right. You’re right. I don’t think. I never think.', 'All right. All right. I’m listening.'],
    end: ['…I’ll remember. I mean it this time.', '…Can we have tea after?'],
    hairbrush: ['Not the hairbrush—', 'Oh— not the brush—'], spoon: ['The spoon? Oh, that stings—', 'Not the wooden spoon—'], paddle: ['That’s enormous—', 'Oh, no. Not that one.'], belt: ['The belt? {You}—', 'Oh— not the belt—'],
    sass: ['Yeah, yeah.', 'I heard you the first time.', 'Mm-hm. Sure.'],
    tell_later: ['In a minute. Really.', 'I’ll do it after this bit. I won’t forget.', 'Yep. Soon. Definitely.'],
    bed_unmade: ['I got distracted. I meant to.', 'I forgot. I always forget the bed.'],
    caught_unmade: ['Oh— the bed. I completely forgot the bed.', 'I sat down for one minute and then it was this.'],
    deliberate: ['Oops. Did I do that?', 'What? I forgot. Again.', 'You did say something about that, didn’t you.'],
    confess: ['I think I forgot something. {Did}.', 'Don’t be cross. {Did}. I wasn’t thinking.'],
  },
  overt: {
    start: ['Fine. {Did}. Fine.', 'This is so— okay. Okay. I agreed to this.', 'Can I just say, for the record, that this is ridiculous?'],
    first: ['Ow!', 'Oh my god—'],
    flinching: ['Okay— okay, I get it—', 'Ow— that’s— right—'],
    struggling: ['I know I did— I know—', 'Ah— fine— fine, I was wrong—'],
    edge: ['I’m sorry— I make everything a fight— I’m sorry—', 'Please— I’ll stop arguing, I will—'],
    past: ['I’m sorry— I’m so sorry—'],
    accept: ['I know. I needed this.', 'Yeah. I know why.'],
    flushed: ['Don’t look at my face. I’m a tomato.', 'This is not my best angle.'],
    soothe: ['…oh. Okay. That’s nice.', 'Mm. Can you just do that for a bit.'],
    defy: ['This is so unfair.', 'You’re being really dramatic about this.', 'Everyone does it sometimes!', 'I was literally about to. Literally.'],
    yield: ['…Okay. You’re right. I’m listening. I’m actually listening.', 'All right— I hear you. I’ll stop fighting it.'],
    end: ['…Okay. I think I can actually think now.', '…Fine. You win. This time.'],
    hairbrush: ['Not the hairbrush— that’s so—', 'Oh, come on—'], spoon: ['A spoon? Seriously? Ow— okay, seriously.', 'Put the spoon back in the kitchen—'], paddle: ['That has to be a joke.', 'No— that’s enormous—'], belt: ['The belt? Oh my god.', 'Okay— okay. I deserve that.'],
    sass: ['Oh, here we go.', 'You’re not the boss of— okay, you are, but still.', 'Wow. Okay. Rude.', 'Make me.'],
    tell_refuse: ['No. Make me.', 'I’m not your maid.', 'Absolutely not.', 'Do it yourself.'],
    tell_attitude: ['Fine. FINE. Whatever.', 'Oh my god, okay. Watch me do it. Watch.', '*bangs about doing it*'],
    deliberate: ['Watch this.', 'What are you going to do about it?', 'I don’t see why that’s even a rule.'],
    caught_unmade: ['The bed isn’t going anywhere.', 'It’s my morning too, you know.', 'What? I’ll do it in a bit.'],
    deny: ['No! I didn’t! Why do you always think it’s me?', 'That is so unfair. It wasn’t me.'],
  },
  charm: {
    start: ['Okay. Okay. {Did}. You know I did.', 'Can we negotiate? No? No. Okay.', 'What if I said sorry really nicely?'],
    flinching: ['Okay, I’ll do it— I’ll actually do it—', 'Ow— okay— point made—'],
    struggling: ['Ah— I know— I always think I can get away with it—', 'Okay— okay— no more excuses—'],
    edge: ['I’m sorry— I keep trying to talk my way out— I’m sorry—', 'Please— I’ll do it properly, I will—'],
    past: ['I don’t want to just get away with it— I don’t—'],
    accept: ['Yeah. I know. I needed this.', 'I know why.'],
    flushed: ['Don’t look at my face, it’s all blotchy.', 'I am so red right now.'],
    soothe: ['…oh. Okay. That’s really nice.', 'Mm. Five more minutes of that.'],
    defy: ['Can’t we just do a warning?', 'I was going to do it later. Literally later.', 'This is so not fair.', 'What if I make you dinner instead?'],
    yield: ['…Okay. Okay. I’ll stop bargaining.', 'All right— you win. You actually win.'],
    end: ['…Okay. That worked. I hate that it worked.', '…Nobody ever doesn’t let me off.'],
    hairbrush: ['Not the hairbrush— seriously—', 'Oh, that’s so unfair.'], spoon: ['The wooden spoon? That’s for cooking—', 'Oh, not the spoon—'], paddle: ['Is that a paddle? Is that an actual paddle?', 'No— not that one—'], belt: ['The belt? Okay— okay.', 'Oh my god. Okay.'],
    sass: ['You love me really.', 'Is that your stern voice? It’s cute.', 'What if I didn’t, though?'],
    tell_bargain: ['{Thing}? For you? …If we do {want} after.', 'Okay, but then {want}. With you. That’s fair.', 'I’ll do {thing}. You owe me {want}.'],
    deliberate: ['Oops. Are you going to do something about that?', 'I’m sure it’s fine just this once.', 'Bet you won’t.'],
    deny: ['Me? Would I?', 'I have no idea what you’re talking about.'],
    excused: ['You’re the best. Honestly.', 'Knew you’d see it my way.'],
    caught_unmade: ['Come and watch with me first? Then I’ll do it. Promise.', 'Five more minutes, then the bed. Deal?'],
  },
  control: {
    start: ['Right. Okay. I asked for this. I know I did.', 'Okay. I’m not in charge of anything for the next while.', 'Right. {Did}. I know.'],
    first: ['Oh—', 'Ah!'],
    flinching: ['Okay— okay, that’s real—', 'Mm— right— right—'],
    struggling: ['I know— I let it slide— I know—', 'Ah— I’m sorry— I’m trying to hold it together—'],
    edge: ['I’m sorry— I keep trying to hold it all—', 'Please— I can’t keep it all up—'],
    past: ['I don’t have to be in charge— I don’t—', 'I can put it down— I can put it all down—'],
    accept: ['I know. I know why.', 'Yes. Thank you.'],
    flushed: ['Don’t look at me— I’m bright red—', 'Oh god, my face.'],
    soothe: ['…oh. That’s lovely.', 'Mm. Don’t stop that.'],
    defy: ['I’m perfectly capable of managing this myself, thank you.', 'It wasn’t that bad.', 'You don’t know what my week’s been like.', 'I’m fine. I’m always fine.'],
    yield: ['…Okay. Okay. I’ll stop. I’ll let you.', 'All right— you’ve got it. You’ve got it.'],
    end: ['…That’s the first time I’ve breathed out all week.', '…Okay. Okay. I feel lighter.'],
    hairbrush: ['Oh, not the brush—', 'That’s— okay. Okay.'], spoon: ['Oh— the spoon. Okay.', 'That’s— it stings. Okay.'], paddle: ['That’s huge—', 'Oh, that’s not fair.'], belt: ['Oh— okay. Okay.', 'The belt? …All right.'],
    sass: ['I know what I’m doing, thank you.', 'I don’t need managing.', 'Fine. Noted.'],
    tell_half: ['Done. It’s fine.', 'All sorted.', 'There. Done.'],
    bed_half: ['It’s made. Mostly.', 'It’s fine. Nobody’s going to inspect it.'],
    caught_unmade: ['I was just about to do it.', 'I had it planned for after this. It’s fine.'],
    deliberate: ['I’ll do it my way, thanks.', 'It’s fine. I’ve got it under control.'],
    sulk: ['I’m fine. Honestly.', 'It doesn’t matter.', 'Don’t worry about me.'],
    confess: ['I have to tell you. {Did}. I’ve been carrying it all day.', 'I should have said straight away. {Did}.'],
  },
};
// ── Your lines (you're unseen; these are shown as what you say) ──
const YOU = {
  // (come and sit with me; a little longer; that's enough for now; carried to bed; woken gently)
  focus_leave: ['I’ll leave you to it.', 'I’ll leave you to it. Enjoy it.', 'Off you go. I’ve things to do.'],
  term_ask: ['I’d like to add something to your terms: {term}. What do you think?', 'Something for your terms, {name}: {term}. How would you feel about that?'],
  term_yes: ['Thank you. It’s in your terms from now.', 'Good. Thank you for trusting me with it.'],
  term_notYet: ['That’s all right. I’ll ask again another time.', 'Okay. Not yet, then. Thank you for telling me.'],
  cuddle_ask: ['Come and sit with me.', 'Come here, {name}. Sit with me.', 'Come here. Snuggle up.'],
  // (asked for one: yes; not now; and a whine, said no to)
  cuddle_yes: ['Come here, then.', 'Of course. Come here.', 'Come on, then. Snuggle in.'],
  cuddle_owed: ['Come here, then. I owe you.', 'Pay-up time. Come here.', 'Come on, then. Snuggle in: a debt’s a debt.'],
  cuddle_no: ['Not just now, {name}. Later.', 'In a bit. Not now.'],
  cuddle_noWhine: ['You’ve had plenty of cuddles today.', 'Not for whining, no.'],
  // (grounded: their privileges back early; asked, and not yet; whined for, and no)
  unground: ['You’ve been good. You can have your privileges back.', 'That’s enough. You can have your things back.'],
  back_no: ['Not till it’s up, {name}.', 'No. You’ll have them back when it’s up.'],
  back_noWhine: ['Whining won’t make it any shorter.', 'No. And asking like that won’t help.'],
  cuddle_longer: ['A little longer.', 'Stay a bit.', 'Not yet. Stay.'],
  cuddle_up: ['Off you go.', 'Go on, then.', 'All right. Up you get.'],
  cuddle_end: ['That’s enough for now.', 'Up you get.', 'All right, sweetheart. Up you get.'],
  cuddle_wake: ['Hey, sleepyhead.', 'Wake up, {name}.', 'Time to wake up.'],
  cuddle_carry: ['Come on. Bed.', 'Up we go.', 'I’ve got you.'],
  bed_ask: ['Come to bed?', '*quietly* Come to bed with me.', 'Bed?'],
  bed_yes: ['Yes.', 'Come on, then.', '*takes your hand*'],
  bed_no: ['Not now, love. Stay here with me.', 'Not now. This is nice.', 'Later. Just this, for now.'],
  cuddle_askTv: ['Come here. Watch it with me.', 'Come and snuggle up for this.', 'Come here, {name}. Cuddle up.'],
  cuddle_praise: ['You know you’re lovely?', 'I’m lucky to have you.', 'You’re good to me, you know that?'],
  cuddle_day: ['How was your day, then?', 'Tell me about your day.'],
  cuddle_tell: ['Anything you need to tell me?', 'Is there anything you need to tell me?'],
  cuddle_thanks: ['Thank you for telling me.', 'Thank you. I’m glad you told me.'],
  light_ask: ['Colour?', 'What colour are you?', 'Check in: colour?'],
  // (before a scene: their colours, not their word, for in it; red stops it as surely)
  scene_colours: ['Colours, remember. Yellow if anything’s off, red if it’s too much.', 'Before we start: yellow if something’s not right, and I’ll ease off. Red, and it stops.',
    'Use your colours in there. Yellow, I ease off; red, it stops. Where are you now?'],
  'place:otk': ['Across my knee, {name}.', 'Here. Over my lap.', 'Come here. Across my knee.'],
  'place:arm': ['Over the arm of the sofa, {name}.', 'Here. Bend over the arm of the sofa. Hands on the cushions.', 'Over the arm. Feet on the floor, and stay there.'],
  'place:table': ['Over the table, {name}.', 'Bend over the table. Hold the sides.', 'Here. Chest down on the table.'],
  'place:worktop': ['Hands on the worktop, {name}. Step back. Bend.', 'Palms flat on the counter. Feet apart.', 'Over here. Both hands on the worktop, and keep them there.'],
  // (partway: up off your knee and over the arm for the paddle or the belt; the count done, back across your knee)
  'move:arm': ['Up. Over the arm of the sofa.', 'Up you get. Over the arm, hands on the cushions.', 'On your feet. Over the arm of the sofa, and stay there.'],
  'move:otk': ['Up. Back across my knee.', 'Come here. Back over my lap.', 'Back across my knee, {name}.'],
  hands: ['Hand down, {name}.', 'Move the hand.', 'That hand goes back where it was.'],
  pin: ['That’s twice. I’ll hold it for you.', 'Give me your wrist. There.', 'All right. I’ve got it. Stay.'],
  take: ['Give me your wrist. There.', 'I’ll hold that for you.', 'All right. I’ve got it. Stay.'],
  hairbrush: ['The hairbrush now, {name}.', 'Now the brush.', 'I’m using the hairbrush for this.'],
  spoon: ['The wooden spoon now, {name}.', 'Now the spoon.', 'I’m using the wooden spoon for this.'],
  paddle: ['The paddle now. Hold on.', 'Now the paddle. Stay down.', 'Hold on. The paddle.'],
  belt: ['The belt now. Hold on.', 'Now the belt. Stay where you are.', 'Hold on. The belt.'],
  hand: ['Just my hand now.', 'My hand again.'],
  // (their marks: told to show you; offered the cream; asked for it; the cream on; done)
  check_ask: ['Come here. Let me see.', 'Over my lap. I want to see how those marks are doing.', 'Come here, {name}. Let me have a look.'],
  salve_offer: ['Come here. Let me put some cream on that.', 'Over my lap. Some cream will help.'],
  salve_yes: ['Of course. Come here, over my lap.', 'Come here, then. Let’s see to it.'],
  salve_no: ['Not now, {name}.', 'Later. Not now.'],
  salve_on: ['Hold still. This will be cold.', 'Stay there. This will help.', 'Easy. Let me see to it.'],
  check_done: ['There. Up you get.', 'All right. Up you get.', 'That’s you. Up.'],
  // (the paddle or the belt, open, picked for the first time: asked first; and after, whatever they said)
  trust_ask: ['Before I do: {impl}. We haven’t, before. Are you all right with it?', 'I’d like to use {impl}. It’s new. Yes, or not yet?',
    'You agreed to {impl} for later. I think we might be there. What do you think?'],
  trust_thanks: ['Thank you. It doesn’t change how it ends: your word stops it, always.', 'Thank you for trusting me with that. Your word still stops everything.'],
  trust_fine: ['Of course. There’s no hurry. I’ll ask again another time.', 'That’s all right. Not yet is an answer.'],
  warn: ['That’s a warning, {name}. Don’t make me give you another.', 'I saw that. Consider yourself warned.', 'Once. That’s your warning.'],
  give_lines: ['Lines. “I will keep to the rules.” Twenty of them, neatly.', 'Paper and pen. You’ll write it out until you mean it.'],
  give_corner: ['Corner. Nose to the wall, hands on your head.', 'Go and stand in the corner, hands on your head. I’ll tell you when.'],
  // (in the corner: asked how they're holding up; then what you do about what they did: a reminder, more time ({more}), a day called,
  // back over your knee, and after it, back to the wall ({left} still to go), or that's enough)
  corner_check: ['How are you doing over there?', 'How are you holding up?', 'Still with me?'],
  corner_remind: ['Keep still, then. Not again.', 'All right. Hands up, and stay that way.', 'I’ll let that go. Don’t make me tell you again.'],
  corner_extend: ['That’s {more} more, for that.', 'For that, {more} more.', 'And {more} more on your time.'],
  corner_call: ['All right. That’s enough. Come here.', 'Come out of there. That’s enough for now.', 'Hands down. You’re done. Come here.'],
  corner_escalate: ['If you can’t stand still, back over my knee.', 'Right. Over my knee, and then back to that wall.', 'Since you can’t keep still: over my knee.'],
  corner_escalateRace: ['That’s not play any more. That’s attitude, and it gets a real answer.', 'Enough. That’s real attitude. Over my knee.'],
  corner_backTo: ['Back in the corner. Hands on your head. {Left} to go.', 'Back to the wall, and still this time. {Left} left.'],
  corner_enough: ['That’s enough. Come here.', 'No more corner. Come here.'],
  give_cornerBare: ['Into the corner. Once you’re there, lower them. Nose to the wall, hands on your head.', 'Corner. When you get there, bare, and hands on your head. Leave them down.'],
  give_earlyBed: ['Early night for you. Bed at {bedAt}.', 'You’re going to bed early tonight: {bedAt}, and not a minute later.', 'An early night. In bed by {bedAt}.'],
  give_earlyBedNow: ['Early night for you, and it’s already past it. Bed, now.', 'You’re going to bed early tonight. That’s now. Bed.'],
  give_privileges: ['The remote. Hand it over. You’ll get it back when I say.', 'No telly, no games, no treats. Until I say.'],
  review_praise: ['That’s a good week. I’m proud of you.', 'Look at all that green. Well done.', 'A really good week. Come here.'],
  review_treat: ['Good week. You’ve earned a treat.', 'That’s a week worth a treat.'],
  review_nod: ['Good week.', 'Mm. Good week.'],
  review_talk: ['Let’s talk about the red ones.', 'Some of that needs work. Let’s talk about it.', 'Sit with me. Let’s go through it.'],
  review_maint: ['A week like that needs answering. Come here.', 'That’s maintenance, for a week like that.', 'You know what a week like that means. Over my knee.'],
  review_leave: ['We’ll leave it there this week.', 'Let’s leave it at that.'],
  week_talk: ['I’ve been looking at the calendar. We need to talk.', 'That’s the same thing three times this week. Talk to me.'],
  week_maint: ['That’s the same thing again and again this week. It gets answered now.', 'I’ve seen the calendar. Come here.'],
  defer: ['You’re too sore for another one tonight. You’ll get it once you’ve healed.', 'That’s a spanking owed. Once you’ve healed, you’re getting it.', 'Not tonight, you’ve had enough for one day. But it’s owed, and you’ll get it when you’ve healed.'],
  give_spanking: ['Come here.', 'You know what happens now.', 'Right. Come here, {name}.'],
  // (after a spanking, before its aftercare)
  follow_lines: ['Up you get. Table. Twenty lines, neatly, and then we’ll talk.', 'On your feet. Twenty lines, your best handwriting. Then we’re done.'],
  follow_corner: ['Up. Corner, nose to the wall, hands on your head. Ten minutes.', 'On your feet. Into the corner, hands on your head, and stay there till I say.'],
  // (dressed again as it ended: so they're told to bare once they're there, which is when they do)
  follow_cornerBare: ['Up. Into the corner, and lower them when you get there. Hands on your head.', 'On your feet. Corner. Once you’re there, bare, and hands on your head. Ten minutes.'],
  follow_privileges: ['And no telly, no games, no treats. Not till this time tomorrow.', 'You’re grounded, too. Till tomorrow. The remote stays with me.'],
  follow_bed: ['Straight to bed, {name}. We’ll talk in the morning.', 'Bed. Now. We’ll talk when you’ve slept.'],
  // (poorly: the telly brought round, asked or not; a book fetched, asked or not; not now; grounded, reminded; the grounding let go, or held over)
  illTv_move: ['Hang on. I’ll bring it round.', 'Give me a minute. I’ll bring it round to the end of the bed.', 'All right. Let’s get it where you can see it.'],
  illTv_moved: ['There. Now you can see it from bed.', 'There. The telly, where you can see it.'],
  illBook_bring: ['Of course. Let me get you one.', 'Hang on. I’ll fetch one.'],
  illBook_brought: ['Here. Something to read, for when you want it.', 'I brought you a book. For when you feel like it.'],
  illNo: ['Not just now.', 'Not right now. Later, maybe.'],
  illNo_grounded: ['You’re grounded, remember. A book, if you like.', 'You’re still grounded. I’m sorry. Not the telly.'],
  illLift: ['Not any more. Get better.', 'Not any more. You’re poorly; that matters more.'],
  illPause: ['Not today. It can wait till you’re better.', 'Not while you’re ill. We’ll pick it up when you’re better.'],
  // (poorly, you've come to them: the telly, a book, a cuddle, anything they'd like; the cream, now or soon)
  illAsk_tv: ['Fancy something on the telly?', 'How about the telly for a bit?'],
  illAsk_tvMove: ['Would you like the telly brought round?', 'Shall I bring the telly round, so you can see it?'],
  illAsk_read: ['Fancy a read?', 'How about your book for a bit?'],
  illAsk_book: ['Would you like a book?', 'Shall I get you something to read?'],
  illAsk_cuddle: ['Up for a cuddle?', 'Room in there for me?'],
  illAsk_want: ['Is there anything you want?', 'Anything I can get you?'],
  illAsk_bye: ['Rest up. I’ll look in again soon.', 'Get some rest. I’m not far.'],
  illCream_now: ['Of course. Roll over for me.', 'Course. Onto your front, then.'],
  illCream_soon: ['I will. Soon, I promise.', 'In a little while. I won’t forget.'],
  illSoup_now: ['Soup it is. Coming up.', 'I’ll heat some up.'],
  illAsk_joinTv: ['Mind if I watch too?', 'Room for one more? I’ll watch with you.'],
  illAsk_joinRead: ['Mind if I sit with you while you read?', 'Can I keep you company?'],
  illAsk_feel: ['Let me feel your forehead.', 'Come here. Let me see how hot you are.'],
  illFeel_hot: ['You’re burning up. A day or more of this yet, I’d say.', 'Still hot. Another day of it, at least.'],
  illFeel_warm: ['Warm still. Tomorrow, maybe.', 'Still warm. Not long, but not yet.'],
  illFeel_cooler: ['Cooler. You’re on the mend.', 'Much cooler. Hours, not days, I’d say.'],
  illFeel_nearly: ['Hardly warm at all. Not long now.', 'Almost normal. Nearly there.'],
  illAsk_up: ['Up to the sofa for a bit?', 'Fancy the sofa, with a blanket?'],
  illUp_yes: ['Up you get, then. Slowly.', 'Go on. Sofa, blanket, and take it easy.'],
  illUp_no: ['A bit longer in bed. Then we’ll see.', 'Not yet. Another few hours.'],
  illDrink_make: ['Lemon and honey, coming up.', 'I’ll put the kettle on.'],
  illYou: ['I’m here.', 'I’m not going anywhere for a minute.'],
  // (talking it through: asking what's wrong; pressing, gently, when it's 'nothing'; sorry for what it is, and a promise for it; or, when
  // they can't say, thanks for telling you that much)
  through_ask: ['I can tell you’re upset. Can you tell me why?', 'Come and sit with me. You’ve not been yourself. What’s upset you?',
    'Something’s wrong, and I don’t think it’s nothing. Will you tell me what it is?'],
  through_press: ['It isn’t nothing. I’m not cross; I want to know.', 'You’re not in trouble, and I’m not going anywhere. Tell me.', 'Take your time. I’d rather hear it than guess.'],
  through_listen: ['That’s all right. You don’t have to have the words yet. I’m here when you do.', 'Okay. Thank you for telling me that much. If you work it out, I want to hear it.'],
  through_sorry_unfair: ['You’re right. I didn’t ask first, and I should have. {Thing} wasn’t fair, and I’m sorry.', 'I’m sorry. I punished you for something you hadn’t done. That’s on me, not you.'],
  through_sorry_harsh: ['You’re right. {Thing} was more than it should have been. I’m sorry.', 'I’m sorry. You’d earned something, not that much. I got the measure of it wrong.'],
  through_sorry_word: ['I’m sorry. You shouldn’t have had to reach for your word. I took you too far.', 'I’m sorry it went that far. Using your word was right. Needing to was my doing.'],
  through_sorry_red: ['I’m sorry. I should have seen it before you had to say red.', 'You’re right. I wasn’t watching you closely enough. I’m sorry.'],
  through_sorry_leftIll: ['I’m sorry. You were poorly and I left you to it. You deserved better than that.', 'You’re right. I should have been there when you were ill. I’m sorry.'],
  through_sorry_dealBroken: ['You’re right. You kept your side and I didn’t keep mine. I’m sorry.', 'I’m sorry. I said {what}, and I let it slide. That wasn’t fair on you.'],
  through_sorry_laterLapsed: ['You’re right. I said later, and I left it hanging over you. I’m sorry.', 'I’m sorry. Leaving it unsettled wasn’t fair. You should know where you stand.'],
  through_sorry_sulk: ['I’m sorry. You were upset, and I dealt with the sulk, not with you.', 'You’re right. I should have asked what was wrong, not just told you to stop. I’m sorry.'],
  through_sorry_promiseBroken: ['You’re right. I promised, and I let you down again. I’m sorry. Really.', 'I’m sorry. I said I’d do better, and I didn’t. That’s twice I’ve hurt you the same way.'],
  through_sorry_alone: ['I’m sorry. I’ve not been here for you, not properly. You deserve more of me than that.', 'You’re right. I’ve left you on your own too much. I’m sorry.'],
  through_promise_unfair: ['From now on, if I’m not sure, I’ll ask before I do anything. I promise.', 'Next time, I’ll hear you out first. I promise.'],
  through_promise_harsh: ['From now on, it fits what you did. No more than that. I promise.', 'I’ll keep it to what fits. I promise.'],
  through_promise_word: ['I’ll check in more, and ease off sooner. You won’t need to get that far again. I promise.', 'I’ll watch you more closely, and stop sooner. I promise.'],
  through_promise_red: ['I’ll check in more, and listen when you say yellow. I promise.', 'I’ll watch more closely, and ease off sooner. I promise.'],
  through_promise_leftIll: ['If you’re poorly again, I’ll be there. I promise.', 'Next time you’re ill, I’ll look after you. Properly. I promise.'],
  through_promise_dealBroken: ['If I make you a deal, I’ll keep it. I promise.', 'Next time I say we’ll do something, we will. I promise.'],
  through_promise_laterLapsed: ['If I say later, I’ll mean it. I promise.', 'No more leaving things hanging. If I say we’ll deal with it, we will. I promise.'],
  through_promise_sulk: ['Next time you’re upset, I’ll ask what’s wrong first. I promise.', 'I’ll come and find you, and ask. I promise.'],
  through_promise_alone: ['I’ll make more time for you. For us. I promise.', 'I’ll be here more. Properly here. I promise.'],
  // (a correction you got wrong, owned)
  own_unfair: ['I got that wrong. You hadn’t done it, and I should have asked first. I’m sorry.', 'That wasn’t fair of me. I got it wrong, and I’m sorry.'],
  own_harsh: ['I got that wrong. It was more than it should have been. I’m sorry.', 'That was too much, for what you did. I got the measure of it wrong. I’m sorry.'],
  // (checking in, the day after play: asking; your answer to how it sits with them; or standing by it)
  checkin_ask: ['How are you feeling about yesterday?', 'Can we talk about yesterday? How are you feeling about it?'],
  checkin_askBefore: ['How are you feeling about the other day?', 'Can we talk about the other day? How are you feeling about it?'],
  checkin_fun: ['Good. I liked it too. Tell me if that ever changes.', 'Good. If anything ever feels wrong, you tell me.'],
  checkin_fair: ['Good. It’s done, and it stays done.', 'I’m glad. It’s behind us now.'],
  checkin_owned: ['I meant it. I’ll do better.', 'Good. I meant it.'],
  checkin_lot: ['Thank you for telling me. I’ll keep a closer eye next time.', 'I’ll watch you more closely next time. Tell me sooner if it gets too much.'],
  checkin_word: ['Thank you for stopping it. I’d always rather you did.', 'Stopping it was right. I’m proud of you for it.'],
  checkin_standBy: ['I hear you. I still think it was fair. But I’m glad you told me.', 'I thought about it, and I stand by it. I’m glad you said, though.'],
  // (their pages, answered: morning; that they overslept; a meal coming up; or for them to make their own)
  // (up in the night, the two of you: what you say first; seeing the point; asking first; and screens off)
  night_up: ['What are you doing up?', 'Why are you still awake?', 'You should be asleep.'],
  night_fair: ['…Fair point.', '…Okay. Fair.', '…Touché.'],
  night_first: ['I asked first.', 'Don’t change the subject.'],
  night_deal: ['We’re as bad as each other. Screens off, and sleep?', 'Both of us, then. Off, and sleep?', 'Mine down if yours is. Sleep?'],
  // (proud pages: a well done, or a nod)
  page_proudPraise: ['Well done. I’m proud of you.', 'Look at you. Well done.', 'That’s my good one. Well done.'],
  page_proudNod: ['Good.', 'Mm, good.'],
  // (asking about their habits; and telling them to drink some now)
  ask_water: ['Have you been drinking water?', 'How’s the water going today?', 'Drinking enough water?'],
  ask_lunch: ['What did you have for lunch?', 'What was lunch today?'],
  water_drinkNow: ['Drink some now, then.', 'Have some now. Go on.', 'A few big gulps, now.'],
  // (tucking them in, with a glow under the covers)
  tuck_screenRule: ['What’s that glow under the covers?', 'Is that a screen I see?', 'Handheld. Now.'],
  tuck_screen: ['Off now. Bedtime.', 'Time to put that away.'],
  page_morning: ['Morning, sleepyhead.', 'Morning. Sleep well?', 'Morning, you.'],
  page_overslept: ['You overslept.', 'Afternoon, is it?', 'Bit of a lie-in, was it?'],
  page_coming: ['Coming up. Give me a minute.', 'On it.', 'Yes. Coming up.'],
  page_self: ['Make yourself something, would you?', 'Can you make your own today?'],
  // (their choice)
  choose_ask: ['You choose. What would you like to do?', 'Your pick. What would you like to do, the two of us?'],
  choose_yes: ['Then that’s what we’ll do.', 'Done. Come on, then.', 'Good choice. Come on, then.'],
};
// (aftercare: your three ways of answering them, Thorn's: you choose one)
const APPROACH = [
  { id: 'reassure', label: 'Reassure {them}', you: ['It’s done. It stays done. You’re all right, and so are we.', 'Come here. It’s over, and nobody’s going anywhere.'] },
  { id: 'explain', label: 'Say why it mattered' },
  { id: 'ask', label: 'Ask how {they} {is}', you: ['Talk to me. How are you, really?', 'Breathe first. Then tell me where you are.'] },
];
const AFTER = {
  any: {
    open: { done: ['…I’m all right. I’m all right.', '…It’s over.'], word: ['I’m sorry. I had to say it. It was too much.'], unbroken: ['Are we finished?', 'Fine. I heard you.'],
      fond: ['…Stay a minute? Just like this.', '…I like it when you’re like this, after. Steady.', '…Don’t go anywhere yet.'], light: ['Okay.', '…Okay. I know.'],
      guarded: ['…Okay.', '…Right. Can I go?', '…I’m fine. You don’t have to.'],
      morning: ['…Morning. I slept like a stone.', '…Morning. I think I needed that early night more than I knew.', '…Morning. About yesterday— I’m sorry.'],
      back: ['…Are we square now?', '…I’ve got my things back. I think I missed you more.', '…That was a long day. Are we all right?'] },
    reply: { reassure: '…Thank you. I needed to hear you say it.', explain: '…I know. I do know.', ask: 'Sore. Shaky. Better than I was.' },
    replyLight: { reassure: '…Thanks.', explain: 'I know.', ask: 'I’m fine. Honestly.' },
    close: '…Thank you, {you}.', closeFond: '…Thank you. For all of it. Not just— you know. All of it.', closeGuarded: '…I’m going to go and sit on my own for a bit.',
  },
  repetition: { reply: { explain: 'I know. It’s just— I don’t mean to. I just drift.', ask: 'Shaky. Warm. Like after a long walk home.' } },
  overt: { open: { done: ['…That was a lot.', '…Okay. Okay.'], unbroken: ['Can we not do the talking bit?', 'I’m fine. Can I go?'] },
    reply: { reassure: '…Thank you. Nobody tells me I’m all right unless I’ve just been brilliant.', explain: 'I know. It’s just easier to argue than to be sorry.', ask: 'Sore. Quiet inside, for once.' } },
  charm: { open: { done: ['…Okay. That worked. I hate that it worked.', '…Wow. My whole brain’s gone quiet.'], unbroken: ['Are we done? I’ve got a thing.', 'Fine. Lesson learned. Can I go?'] },
    reply: { reassure: '…Thanks. People usually just let me off.', explain: 'I know. It’s just easier to be charming than to do it.', ask: 'Sore. Focused. Weirdly calm.' } },
  control: { open: { done: ['…I didn’t think I could let go like that.', '…Everything’s very quiet in my head.'], unbroken: ['I’m fine. Honestly. I should get on.', 'Can we just leave it there?'] },
    reply: { reassure: '…Thank you. I didn’t know how much I needed someone to say that.', explain: 'I know. Nobody’s ever offered to take it off me before.', ask: 'Sore. Light. Really, really light.' } },
};
// (the terms: why they asked, by reason)
const ASK = {
  guilt: ['When I get something wrong, I carry it for days. I need it dealt with, and then done.', 'I can’t let things go. I need someone to make it be over.'],
  habits: ['I know what I should do. I just don’t do it. I need someone who’ll notice, and mind.', 'I keep saying I’ll change, and then I don’t. I need someone to hold me to it.'],
  behaviour: ['I don’t like how I am sometimes. I can’t change it on my own.', 'I keep doing things I’m not proud of. I want to be better.'],
  release: ['I’m in charge of everything, all the time. I want somewhere I’m not.', 'I need somewhere I don’t have to decide. Where someone else does, and I can let them.'],
};
const CHANGE = { repetition: 'And if I forget why I wanted it?', overt: 'And if I hate it?', charm: 'And if I change my mind?', control: 'And if it stops being what I need?' };
const AGREE = { repetition: '…All right. Yes. I want it to be you.', overt: '…Yes. I want to try it.', charm: '…Okay. Let’s do it. Properly.', control: '…Yes. Please. I want that.' };
const WORD_ASK = 'And if it’s ever more than you can bear, you say a word, and it stops at once. Whatever it is, wherever we are.';
const NAMES = { warning: 'a warning', lines: 'lines', corner: 'corner time', earlyBed: 'an early night', privileges: 'losing your privileges', spanking: 'my hand' };

const style = ctx => (ctx.profile && SUB[ctx.profile.style] ? ctx.profile.style : 'any');
// ── Callbacks: what they remember, said back to you (the fills js/world.js's recall makes: {again} {nth} {streak} {together} {lastImpl}
// {impl} {sameImpl} {harder} {nights} {milestone}). A line here needs its fills, so it's only said when there's something to remember; when there
// is, it's tried first, half the time, before the line as usual. A key found only here (spankBefore, greetAnniv, greetAnnivGuarded) is
// said only as a callback, or not at all. take: any consequence taken (take_lines, take_corner, …). ──
const BACK = {
  caught: ['{Did} again. I know. Same as {again}.', 'Oh no. That’s {nth} this fortnight, isn’t it?', 'Not again. Don’t say it’s {nth}.'],
  confess: ['I have to tell you something. {Did}. Again. I know it was {again} as well.', '{Did}. That’s {nth} now. I don’t know why I keep doing it.'],
  take: ['It’s {nth}, so I suppose I’ve earned it.', 'Same as {again}. Yes. All right.'],
  spankBefore: ['Not {sameImpl} again. Please. I can still remember the last time.', 'Wait— {harder}? Last time it was only {lastImpl}.',
    'I know. It’s {nth}. I knew this was coming.'],
  greetMorning: ['Morning. That’s {milestone} without a rule broken, by the way.'],
  greetDay: ['Hi. It’s been {milestone} since I broke a rule. Not that I’m counting.'],
  greetEvening: ['Evening. That’s {milestone} now, and not a rule broken. Did you notice?'],
  greetFond: ['There you are. {You}, it’s been {milestone} without a rule broken. I wanted you to know.'],
  care_praise: ['Thank you. It’s been {streak}, you know. I’m trying.', 'You noticed? That’s {streak} now, and not a rule broken.'],
  goodnight: ['That’s {nights} nights running. Night, {you}.', 'Night, {you}. That’s {nights} nights in a row you’ve tucked me in.'],
  greetAnniv: ['It’s {together} today, {you}. Since I asked you.', 'Do you know what today is? {Together}. I’m glad it was you.', '{Together} today. It went quickly.'],
  greetAnnivGuarded: ['It’s {together} today. I thought it would feel different by now.', '{Together}, today. I don’t know what I expected.'],
};
const BACK_CHANCE = 0.5;
// A line of theirs (their style's, or everyone's), or now and then one of what they remember.
// (the line they write, by the rule it's for; and, changed (js/world.js linesOutcome 'wrong'), how they slip it)
const SENTENCE = {
  bedtime: ['I will be in bed on time.', 'I will be in bed on time. Ish.'],
  treats: ['I will ask before I help myself.', 'I will ask before I get caught helping myself.'], tidy: ['I will keep my room tidy.', 'I will keep my room tidy-ish.'],
  bed: ['I will make my bed every morning.', 'I will make my bed most mornings.'], manners: ['I will not answer back.', 'I will not answer back out loud.'],
  telly: ['I will not watch telly at meals.', 'I will not get caught watching telly at meals.'], chores: ['I will do the washing-up on time.', 'I will do the washing-up eventually.'],
  shower: ['I will shower every day.', 'I will shower most days.'], plant: ['I will water the plant.', 'I will water the plant before it dies.'], honesty: ['I will tell the truth.', 'I will tell the truth, mostly.'],
  defied: ['I will take what I’m given.', 'I will take what I’m given, under protest.'], grounded: ['I will keep to my grounding.', 'I will keep to my grounding when you’re looking.'],
  told: ['I will do as I’m asked.', 'I will do as I’m asked, eventually.'], playfair: ['I will play fair.', 'I will play fair when I’m winning.'],
  any: ['I will behave.', 'I will behave. Probably.'],
};
const sentence = (type, wrong) => (SENTENCE[type] || SENTENCE.any)[wrong ? 1 : 0];
function say(key, ctx) {
  const S = SUB[style(ctx)] || {}, own = S[key] != null ? S[key] : SUB.any[key], B = BACK[key] || (own != null && /^take_/.test(key) ? BACK.take : null);
  if (B) { const t = from(B, ctx); if (t && (own == null || (ctx.rng ? ctx.rng.next() : Math.random()) < BACK_CHANCE)) return t; }
  return from(own, ctx);
}
const you = (key, ctx) => from(YOU[key], ctx);
// (for js/correction.js)
const voice = ctx => ({ react: key => say(key, ctx), you: key => you(key, ctx) });
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]);
// The terms, the first scene with a new sub (Thorn's): they ask, and say why; you set out the rules and what you'll do, and that none of it is
// owed and it can be taken back; they agree, and say their word, which is red.
function terms(ctx) {
  const Rules = use('Rules', './rules.js'), p = ctx.profile, rules = (ctx.rules || []).map(r => Rules.label(r));
  const asks = p.reasons.map(k => ASK[k] ? from(ASK[k], ctx) : null).filter(Boolean);
  const cons = p.limits.consequences.filter(k => k !== 'spanking').map(k => NAMES[k]);
  const S = (k, t, react) => ({ who: k, text: fill(t, ctx), react });
  const steps = asks.map(t => ({ who: 'sub', text: t }));
  steps.push(S('you', rules.length ? `Then this is how it works. These are the rules: ${rules.join('; ')}.` : 'Then this is how it works. We’ll agree the rules as we go.', 'concerned'));
  steps.push(S('you', `When you break one, I deal with it. It might be ${list(cons)}.` + (p.limits.consequences.includes('spanking') ? ' Or you go across my knee.' : '') + ' And then it’s done, and it stays done.', 'shy'));
  steps.push(S('sub', CHANGE[p.style] || CHANGE.charm));
  steps.push(S('you', 'Then you say so, and it stops, and nothing else changes between us. You don’t owe me this. Not now, not ever.', 'tender'));
  steps.push(S('sub', AGREE[p.style] || AGREE.charm));
  steps.push({ who: 'you', text: WORD_ASK, react: 'concerned' });
  steps.push(S('sub', 'My word’s red.'));
  steps.push(S('you', '{word}, then. Say it and I stop.', 'soft'));
  return steps;
}
// Aftercare, as steps for js/talk.js: their opening (by outcome, or mood: unbroken, fond, guarded when their feelings for you are nearly
// worn away, light for a lighter consequence, the morning after an early night, or back from losing their privileges); then your three ways of answering, of which you choose one; then their last word. ctx.rule gives what you say when
// you say why. Then they're free to get on.
function after(ctx, outcome, mood) {
  const Rules = use('Rules', './rules.js');
  const A = AFTER[style(ctx)] || {}, B = AFTER.any, get = (k, sub) => (A[k] && A[k][sub] != null ? A[k][sub] : B[k][sub]);
  const k = outcome === 'word' ? 'word' : ['unbroken', 'fond', 'guarded', 'light', 'morning', 'back'].includes(mood) ? mood : 'done', light = mood === 'light' || mood === 'guarded' || mood === 'back';
  const why = ctx.rule ? Rules.type(ctx.rule).why : 'It mattered, so I dealt with it. Now it’s done, and it stays done.';
  const said = a => (a.id === 'explain' ? why : deal(a.you, ctx.rng));
  return [
    { who: 'sub', text: from(get('open', k), ctx), expr: k === 'word' || k === 'guarded' ? 'sad' : k === 'unbroken' ? 'defiant' : k === 'fond' ? 'tender' : k === 'morning' || k === 'back' ? 'soft' : 'teary' },
    { choose: APPROACH.map(a => {
      const reply = a.id === 'reassure' ? 'teary' : a.id === 'explain' ? 'concerned' : 'wistful';
      // (react: their face while you speak, before they answer)
      return { label: a.label, approach: a.id, then: [{ who: 'you', text: fill(said(a), ctx), react: reply }, { who: 'sub', text: fill(light ? B.replyLight[a.id] : get('reply', a.id), ctx), expr: reply }] };
    }) },
    { who: 'sub', text: fill(k === 'fond' ? (A.closeFond || B.closeFond) : k === 'guarded' ? B.closeGuarded : (A.close || B.close), ctx), expr: k === 'fond' ? 'tender' : k === 'guarded' ? 'sad' : 'soft' },
  ];
}

// ── Scenes, as play (js/world.js's SCENES): what's said, in and out of character. For each: yours to open (open); an everyday scene's
// answer, theirs, in the manner they're taking it (cheeky, sorry or sulky); in the scene, your line as they go over (place), theirs at the
// start, between (mid), past the edge (edge: it's feeling real, and that's the point, not a stop) and at the end; and after, out of
// character. A role play's manners are the parts they play: contrite (innocent and sorry), stubborn (reluctant) or cheeky. ──
const SCENE = {
  // (maintenance: not play, and not refused: part of the dynamic, as yours to call. Their answer's how they take it, never a no)
  maintenance: {
    open: ['It’s time, {name}. Maintenance.', 'Come here. You know what this is.', 'Maintenance. Over my knee, please.', 'Come here, {name}. It’s been a while.'],
    reply: { cheeky: ['Already? I was hoping you’d forget. I wasn’t really.', 'Oh. Today? Okay.'], sorry: ['Yes, {You}.', 'I know. I’ve been waiting for it.'], sulky: ['Today? …Fine.', 'I know. I know.'] },
    place: ['Across my knee.', 'Over you go.'],
    start: ['Yes, {You}.', 'Ready.', 'Okay. I’m ready.'], end: ['Thank you, {You}.', '…Thank you.', 'Thank you.'],
    edge: ['Ow— ow— okay— okay—', 'Ohh— that’s— mm— okay—'],
    after: ['I feel… settled. Like the week’s been put back where it goes.', 'Thank you. I needed that, I think.'],
  },
  asked: {
    open: ['You’ve been asking for this all day.', 'Is this what you’ve been angling for?', 'Right. You asked for it.'],
    reply: { cheeky: ['Have I? Maybe I have.', 'Finally. I thought you’d never notice.'], sorry: ['…Maybe a bit.', 'Is it that obvious?'], sulky: ['I didn’t ask for anything.', 'Whatever you say.'] },
    place: ['Over my knee, then, since you asked so nicely.', 'Come on. Over you go.'],
    start: ['Finally.', 'Oh, it’s happening.', 'Be gentle. Or don’t.'], end: ['Okay. Okay. Point made.', 'Worth it.', 'Message received.'],
    mid: ['Ow! I asked for this, didn’t I?', 'Mm— ow— okay—', 'Ow. Fair.'],
    edge: ['Okay— okay— I asked for this— I know—', 'Ow— point taken— point taken—'],
    after: ['Mm. That was exactly what I wanted.', 'Worth every one.', 'I’ll be good now. For a bit.'],
    check: ['C’mere. Got what you were after?', 'There. Happy now? You okay?', 'Come here. All right, you?'],
  },
  // (because you want to: the dynamic allows that, and they can say no, as to any play)
  want: {
    open: ['Come here. Over my knee.', 'I feel like putting you over my knee. Come here.', 'Come here, you. No reason. I just want to.'],
    reply: { cheeky: ['What did I do? …Nothing? Oh.', 'Just because? Okay.'], sorry: ['Oh. Yes, {You}.', '…Okay.'], sulky: ['Right now? …Fine.', 'Just like that?'] },
    place: ['Across my knee.', 'Over you go. Just because.'],
    start: ['Just because, then.', 'Mm. Okay.', 'Oh. Okay.'], end: ['Well. That was… something.', '…Thank you, {You}.', 'Mm.'],
    mid: ['Ow— mm—', 'Oh— ow—', 'Mm— ow— okay—'],
    edge: ['Ow— okay— okay—', 'Oh— that’s— ow— mm—'],
    after: ['Mm. I didn’t see that coming.', 'Do you know, I think I needed that.', 'Any time you feel like it. Maybe.'],
    check: ['C’mere. You okay?', 'How was that? Talk to me.', 'Come here. That came out of nowhere, didn’t it? All right?'],
  },
  // (a role play: the charge, with what they did; two exchanges, each theirs then your three ways of answering it (press: the role's own;
  // hear them out; call their bluff), with yours and theirs after; what it comes to (reckon: the warm-up, then the role's part; reckonHand,
  // an ordinary spanking across your knee, when the part's implement isn't in their terms); in it, as above, and the part: you (move) as the
  // lights go down, the implement (part) once they're there, and theirs (there); the count in its own voice, where it has one. Each role has its own
  // implement: the boss, the hairbrush from their work bag; the officer and the pit boss, their belts; the librarian, the paddle kept for
  // persistent late-returners and noisy visitors; the head chef, the wooden spoon. {you}, {You}: what they call you in the role,
  // and a line with it is passed over when it's nothing. The role's facts are its fills, as words.)
  late: {
    open: ['{name}. My office. Close the door.', 'In here, {name}. Now. Shut the door behind you.'],
    charge: ['{Mon} minutes late on Monday. {Wed} on Wednesday. {Today} this morning. That’s {total} minutes of my time.', 'I’ve got your times here. {Mon} minutes on Monday, {wed} on Wednesday, {today} today. {Total} minutes, {name}.'],
    labels: { press: 'Take it apart', hear: 'Hear {them} out', bluff: 'Call {their} bluff' },
    beats: [
      { her: { contrite: ['I’m so sorry, {You}. My alarm didn’t go off.', 'I know. I’m sorry. The bus never came.'], stubborn: ['The trains were cancelled. That’s hardly my fault.', 'There were roadworks. Everyone was late.'],
          cheeky: ['There was a family of ducks crossing the road. I couldn’t just drive through them.', 'I was helping an old lady across the road. Several old ladies, actually.'] },
        press: { you: ['Funny. I checked: everything ran on time this morning. Five more.', 'Three mornings running? Five more for that.', 'I came in the same way. There was nothing. Five more.'],
          her: { contrite: ['…Okay. That wasn’t true. Sorry.', 'Oh. I— yes, {You}.', 'Oh. Sorry.'], stubborn: ['Well, it felt cancelled.', 'That’s not fair. …Fine.'], cheeky: ['They were very slow ducks.', 'Okay, it was one old lady. And she was quite quick.'] } },
        hear: { you: ['Go on. I’m listening.', 'Go on, then. Tell me.'],
          her: { contrite: ['…There wasn’t a reason. I just didn’t get up. I’m sorry, {You}.', 'Honestly? I stayed in bed. I’m sorry.'], stubborn: ['I shouldn’t have to explain ten minutes.', 'Everyone else strolls in whenever they like.'],
            cheeky: ['And then the ducks had more ducks. It was a whole thing.', 'And then I stopped for coffee. For you! Mostly for me.'] } },
        bluff: { you: ['Shall I ring the station and ask?', 'So if I called the bus company, they’d say the same?'],
          her: { contrite: ['…No. Don’t. It was me.'], stubborn: ['…Fine. I overslept.'], cheeky: ['Please don’t call the ducks.'] } } },
      { her: { contrite: ['I’ll stay late tonight. I’ll make it all up, I promise.', 'It won’t happen again. Really.'], stubborn: ['You never say anything to the others.', 'I get my work done. What does it matter when I start?'],
          cheeky: ['Technically I was early. For tomorrow.', 'Have you considered that nine o’clock is too early?'] },
        press: { you: ['Staying late doesn’t start the day on time. Five more.', 'The others aren’t in my office. You are. Five more.', 'Nine o’clock is in your contract. Five more.'],
          her: { contrite: ['…Yes, {You}.', 'I know. Sorry.'], stubborn: ['Fine.', 'Whatever you say.'], cheeky: ['Worth a try.', 'Was that a no?'] } },
        hear: { you: ['Anything else you’d like to say?', 'Go on.'],
          her: { contrite: ['No, {You}. I was late, and I knew it. I’m sorry.', 'Only that I’m sorry. Really.'], stubborn: ['Only that this is a ridiculous fuss over a few minutes.'], cheeky: ['Only that you look very stern when you do that. It suits you.'] } },
        bluff: { you: ['Do you want to keep this job?', 'Shall we ask HR what they think?'],
          her: { contrite: ['Yes! Yes, {You}. Sorry.', 'Yes. Sorry.'], stubborn: ['…Yes. Fine.'], cheeky: ['…Okay, okay. I surrender.'] } } },
    ],
    reckon: ['That comes to {n}. Across my knee first. Then the hairbrush you keep in your work bag, over the desk.', '{N}. You’ll warm up across my knee, and then you’ll fetch that hairbrush out of your bag and bend over the desk.'],
    reckonHand: ['Then we’ll settle it the old-fashioned way. Across my knee.', 'Across my knee, then. Here and now.'],
    reckonReply: { contrite: ['…Yes, {You}.', 'I suppose I’ve earned that.'], stubborn: ['You can’t be serious.', 'This is not in my contract.'], cheeky: ['Is this in the staff handbook?', 'HR is going to hear about this.'] },
    place: ['Across my knee. We’ll start with your punctuality.', 'Over you go. This is your performance review.'],
    start: ['I’ll set two alarms!', 'I’ll be early. I promise.'], mid: ['I’ll be early! I’ll be early!', 'I’ll buy an alarm clock—', 'Nine sharp! Nine sharp!'],
    edge: ['I’ll never be late again— never—', 'First in! Every day! I swear—'],
    end: ['I’ll be on time. Every day.', 'Message received, {You}.', 'Message received.'],
    move: ['Up. The hairbrush in your work bag: fetch it. I know it’s in there. Then over the desk.', 'On your feet. Get the hairbrush out of your bag, and bend over the desk.'],
    part: ['Thank you. Hands flat on the desk. Count them.', 'Your own hairbrush. Count them. Out loud.'],
    there: { contrite: ['*a small gulp* Yes, {You}.', 'I suppose I’ve earned that.'], stubborn: ['My own hairbrush? That’s just mean.', 'That’s a personal item, {You}.'],
      cheeky: ['How did you even know that was in there?', 'Have you been going through my bag?'] },
    after: ['You make a very convincing boss. A bit too convincing.', 'I am never being late again. In there or out here.', 'That was fun. Can I have a raise?'],
  },
  speeding: {
    open: ['Licence and registration, please.', 'Wind the window down, please. Thank you. Licence?'],
    charge: ['{Speed} in a thirty. That’s {over} over.', 'Do you know how fast you were going? {Speed}. In a thirty.'],
    labels: { press: 'Check the radar again', hear: 'Hear {them} out', bluff: 'Out of the car' },
    beats: [
      { her: { contrite: ['I’m so sorry, {You}. I didn’t see the sign.', 'Was I? I’m sorry. I wasn’t watching.'], stubborn: ['It said thirty on my dash. Your thing must be broken.', 'I was keeping up with the traffic.'],
          cheeky: ['{Speed}? I was going for sixty.', 'Is there any way we can sort this out, {You}?', 'Was I? It felt slower. It’s a very smooth car.'] },
        press: { you: ['Let’s just check that again. …{Speed}. Higher, not lower.', 'One more look. …{Speed}, actually.'],
          her: { contrite: ['Oh no.', 'That’s… worse.'], stubborn: ['That can’t be right.', 'You’re making that up.'], cheeky: ['Ooh. Personal best.', 'Is that a record?'] } },
        hear: { you: ['Go on.', 'I’m listening.'],
          her: { contrite: ['…No, you’re right. I was speeding. I knew I was. Sorry.'], stubborn: ['Your radar’s broken. It said thirty on mine. Check it.', 'I wasn’t speeding. Check it again.'],
            cheeky: ['I was late for a very important date. With you, as it happens.'] },
          radar: ['All right. …{Speed}. It’s gone up.', 'Fine. Checked. …{Speed}.'] },
        bluff: { you: ['Step out of the car, please.', 'Out of the car, please.'],
          her: { contrite: ['Yes, {You}.', 'Okay. Okay.'], stubborn: ['…Fine.'], cheeky: ['Do I get to sit in the police car?', 'Can I keep the ticket as a souvenir?'] } } },
      { her: { contrite: ['Please don’t take my licence. I’ll slow down. I promise.'], stubborn: ['Just write the ticket, then.', 'Everyone was doing it.'],
          cheeky: ['Can’t you let me off with a warning? I’ll smile nicely.', 'I’ll slow down if you smile.'] },
        press: { label: 'Read out {their} record', you: ['Second time this month, it says here. Three more.', 'And you’ve had a warning already, it says here. Three more.'],
          her: { contrite: ['That was ages ago… Sorry.', 'I know. Sorry.'], stubborn: ['That one wasn’t my fault either.'], cheeky: ['I’m a regular. Do I get a loyalty card?'] } },
        hear: { you: ['Go on.', 'Anything else?'],
          her: { contrite: ['I’ll take whatever’s fair, {You}.', 'I know I deserve it.'], stubborn: ['It’s a stupid limit on an empty road.'], cheeky: ['Has anyone ever told you the uniform suits you?'] } },
        bluff: { label: 'The ticket, or here', you: ['So: the ticket, or we settle it here?', 'Do you want the ticket, or shall we settle it here?'],
          her: { contrite: ['Here. Please.'], stubborn: ['…Here. Fine.'], cheeky: ['Here. Obviously.'] } } },
    ],
    reckon: ['{N}. That’s what it comes to. Over my knee first; then over the bonnet, and my belt.', 'Here’s how we settle it: {n}. You’ll warm up across my knee, and then it’s the bonnet, and the belt.'],
    reckonHand: ['We’ll settle this at the roadside. Over my knee.', 'Here’s how we settle it: across my knee.'],
    reckonReply: { contrite: ['…Yes, {You}.', 'Okay. Here, then.'], stubborn: ['You’re joking.', 'Is that even allowed?'], cheeky: ['Is this standard procedure?', 'Do I get points on my licence as well?'] },
    place: ['Over my knee. We’ll start on the speed limit.', 'Across my knee. Thirty, from now on.'],
    start: ['I’ll stick to the limit!', 'Thirty. Thirty from now on.'], mid: ['Thirty! Thirty!', 'I’ll slow down! I’ll slow down!', 'I’ll watch the signs—'],
    edge: ['Thirty! I swear! Thirty!', 'I’ll never speed again— never—'],
    end: ['Thirty. I’ve got it.', 'Lesson learned, {You}.', 'Lesson learned.'],
    move: ['Up. Hands on the bonnet. Bend over.', 'On your feet. Over the bonnet.'],
    part: ['*slides the belt out of its loops* Count them for me. Clearly.', '*unbuckles the belt* Count them. Clearly.'],
    there: { contrite: ['*a shaky breath* Yes, {You}.', 'The belt? …Okay.'], stubborn: ['The belt? You can’t be serious.', 'Is that even allowed?'], cheeky: ['Is that standard issue?', 'Do they teach you that at police college?'] },
    after: ['Best ticket I’ve ever had.', 'You make a very strict officer.', 'I’m going to drive like a snail now.'],
  },
  library: {
    open: ['A word. About these books.', 'Excuse me. Over here, please. Quietly.'],
    charge: ['{Books} books. {Days} days overdue.', 'These are {days} days overdue. All {books} of them.'],
    labels: { press: 'Read out the damage', hear: 'Hear {them} out', bluff: 'Shh' },
    beats: [
      { her: { contrite: ['I’m so sorry. I lost track of the days.', 'I meant to bring them back. I really did.'], stubborn: ['They’re library books. They’re meant to be read.', 'It’s a few days. Nobody else wanted them.'],
          cheeky: ['In my defence, it was a really good book.', '{Days} days? Time flies when you’re reading.'] },
        press: { you: null, her: { contrite: ['Oh no. Sorry.', 'I didn’t notice that. Sorry.'], stubborn: ['That was there when I got it.', 'It’s barely a mark.'], cheeky: ['It was a very good bookmark.', 'I improved it, if anything.'] } },
        hear: { you: ['Explain yourself. Quietly.', 'Go on. Quietly.'],
          her: { contrite: ['…I forgot. That’s all. I’m sorry.'], stubborn: ['It’s not a crime to finish a book!', 'IT’S A LIBRARY, NOT A— *catches {themself}*'], cheeky: ['I was reading them to a cat. She’s a slow listener.'] } },
        bluff: { you: ['Shh.', 'Shh. Not another word.'], her: { contrite: ['*nods*'], stubborn: ['*a sulky silence*'], cheeky: ['*mimes zipping {their} lips*'] } } },
      { her: { contrite: ['I’ll pay the fine. Whatever it is.', 'I’ll bring them back early from now on.'], stubborn: ['This is a lot of fuss over some books.'], cheeky: ['Can I renew them? While we’re here?'] },
        press: { you: null, her: { contrite: ['Sorry. Sorry.', '*winces*'], stubborn: ['Oh, come on.'], cheeky: ['That one’s a long story.'] } },
        hear: { you: ['Go on. Quietly.'],
          her: { contrite: ['…I’ll bring them back on time from now on. I promise.'], stubborn: ['I pay my taxes. I paid for those books.'], cheeky: ['I could reshelve the whole section. As a penance.'] } },
        bluff: { you: ['Shh.', 'Shh. Not another word.'], her: { contrite: ['*nods quickly*'], stubborn: ['*folds {their} arms*'], cheeky: ['*whispers* shh yourself'] } } },
    ],
    reckon: ['{N}. Across my knee: my hand first, then the paddle I keep for persistent late-returners. And quietly. Every noise is one more.', '{N}, then. Over my knee, quietly, and then the paddle. It’s kept for late returns and noisy visitors. Make a sound, and I’ll add one.'],
    reckonHand: ['Across my knee, then. Quietly: this is a library.', 'Over my knee. And not a sound.'],
    reckonReply: { contrite: ['…Yes. Quietly.', '*a small nod*'], stubborn: ['You can’t be serious. In the library?'], cheeky: ['Shh. I know. Shh.'] },
    place: ['This is a library. You’ll take it quietly.', 'Over my knee. Silence, please.'],
    start: ['Shh. I know. Shh.', 'I’ll renew them online!'], mid: ['I’ll use a bookmark!', 'Shh— ow— shh—', 'No more coffee! No more coffee!'],
    edge: ['Every book back on time— every one—', 'Shh— ow— I’m sorry— shh—'],
    end: ['Due back on time. Every time.', 'I’ll be very quiet. And very punctual.'],
    part: ['*takes the paddle from under the desk* This is kept for persistent late-returners. Count them. In a whisper.', 'The paddle. For late returns, and noisy visitors. Count them. Quietly.'],
   
    there: { contrite: ['*whispers* oh no', '*whispers* yes. sorry.'], stubborn: ['*whispers* you keep a paddle under the desk?'], cheeky: ['*whispers* is that on loan too?', '*whispers* how many late-returners have there been?'] },
    count: { count: ['*whispers* {num}.', '{Num}… *barely a whisper*', '*whispers* {num}, {you}.'], countLast: ['*whispers* {num}. That’s all of them.', '{Num}… *a shaky whisper*'],
      loud: ['{Num}— OW!', 'Ow! {Num}!', '*a yelp* {Num}!'], shh: ['Shh.', 'Shh! That’s one more.', 'This is a library. One more.'], shhd: ['*whispers* sorry…', 'Sorry— sorry. *whispers*', '*a muffled squeak*'] },
    after: ['I’m going to return everything early now.', 'Shh. That was fun.', 'Strictest librarian I’ve ever had.'],
  },
  cards: {
    open: ['A word, please. Away from the table.', 'You. With me. Now.'],
    charge: ['{Hands} hands in a row. Nobody’s that lucky.', 'You’ve won {hands} hands running. That’s not luck.'],
    labels: { press: 'Empty {their} sleeves', hear: 'Hear {them} out', bluff: 'I saw you' },
    beats: [
      { her: { contrite: ['I’m sorry. I just wanted to win for once.', 'It was only a few hands…'], stubborn: ['Prove it.', 'I’m just good at cards.'], cheeky: ['Lucky deck?', 'Beginner’s luck. Very advanced beginner’s luck.'] },
        press: { you: ['Empty your sleeves.', 'Sleeves. Now. Let’s see.'],
          her: { contrite: ['*slides out an ace* …Just the one.'], stubborn: ['There’s nothing up there. *aces flutter down* …Those aren’t mine.', '*shakes {their} sleeves* See? *aces flutter down*'],
            cheeky: ['*pulls out an ace. And another. And another* …Huh. How did those get there?'] },
          found: ['{Found}. Two for every ace.', 'That’s {found}. Two more for each one.'] },
        hear: { you: ['Go on, then. Explain.', 'Let’s hear it.'],
          her: { contrite: ['…I had one up my sleeve. I’m sorry.'], stubborn: ['Everyone at that table cheats. I’m just better at it.'], cheeky: ['I can explain. …No, I can’t.'] } },
        bluff: { you: ['I watched you do it.', 'The cameras saw everything.'], her: { contrite: ['…All right. It was me.'], stubborn: ['…Fine.'], cheeky: ['Did they get my good side?'] } } },
      { her: { contrite: ['What happens now?', 'Am I in a lot of trouble?'], stubborn: ['So what now?'], cheeky: ['So. Double or nothing?'] },
        cut: { label: 'Have {them} cut the deck', you: ['Cut the deck. High card, I’m lenient. Low, I’m not.', 'Let’s let the cards decide. Cut.'],
          her: ['*cuts* …{Card}.', '*cuts the deck, slowly* {Card}.'],
          high: ['The house is feeling generous. Four off.', 'High. Four off.'], low: ['Unlucky. Four more.', 'Low. Four more.'], mid: ['Nothing doing. It stands.', 'Middling. It stands.'],
          cheat: ['An ace. Of course it is.', 'An ace. What are the chances?'] },
        call: { label: 'Call it', you: ['That ace came out of your sleeve. Five more.', 'Nice try. That’s from your sleeve. Five more.'], her: ['…It’s a lucky deck?', 'Worth a try.'] },
        stand: { label: 'Let it stand', you: ['An ace is an ace. The house keeps its word. Four off.', 'Fine. The house keeps its word. Four off.'], her: ['Told you. Lucky deck.', '*a very innocent smile*'] } },
    ],
    reckon: ['{N}. You’ll warm up across my knee, and then it’s over the table in the back, and my belt.', 'The house settles at {n}. My knee first; then over the table, and the belt.'],
    reckonHand: ['The house settles it across my knee.', 'Over my knee. The house collects.'],
    reckonReply: { contrite: ['…Yes.', 'That’s fair.'], stubborn: ['You wouldn’t.'], cheeky: ['Can I keep my winnings?', 'Is this house rules?'] },
    place: ['Over my knee. This is how the house settles.', 'Across my knee. The house always wins.'],
    start: ['I’ll play it straight!', 'No more aces up my sleeve!'], mid: ['Straight game! Straight game!', 'No more aces!', 'I’ll deal fair! I’ll deal fair!'],
    edge: ['I’ll never cheat again— never—', 'The house wins! The house always wins—'],
    end: ['Straight game from now on.', 'The house wins. The house always wins.'],
    move: ['Up. Over the table.', 'On your feet. Bend over the table.'],
    part: ['*unbuckles the belt* Count them, nice and clear.', '*slides the belt free* The house collects. Count them.'],
    there: { contrite: ['…The belt?', '*a gulp* Okay.'], stubborn: ['Your belt? Over a card game?', 'You wouldn’t.'], cheeky: ['Is the belt part of the house rules?', '*a gulp* …Double or nothing?'] },
    after: ['I’m keeping the ace, though.', 'You make a scary pit boss.', 'Deal me in next time. I’ll play fair. Probably.'],
  },
  chef: {
    open: ['You. The pass. Now.', '{name}! Here. Now.'],
    charge: ['{Plates} plates back from table {table}. Burnt. In my kitchen.', 'Table {table} sent it back. {Plates} plates. Burnt black.'],
    labels: { press: 'Taste it', hear: 'Hear {them} out', bluff: 'What do we say?' },
    beats: [
      { her: { contrite: ['Yes, Chef. Sorry, Chef.', 'I’m sorry, Chef. It won’t happen again.'], stubborn: ['The oven runs hot, Chef. Everyone knows it.', 'It was the tickets. Too many orders at once.'],
          cheeky: ['It’s not burnt, Chef. It’s blackened. It’s a style.', 'Table {table} has no taste, Chef.'] },
        press: { you: ['*tastes it* Charcoal. You’d serve that? Three more.', '*a forkful* That’s not food. Three more.'],
          her: { contrite: ['No, Chef.', 'Sorry, Chef.'], stubborn: ['It’s not that bad…'], cheeky: ['Smoky notes, Chef?'] } },
        hear: { you: ['Go on.', 'I’m listening. Quickly.'],
          her: { contrite: ['I wasn’t watching it, Chef. I’m sorry.'], stubborn: ['If the tickets didn’t come in so fast—'], cheeky: ['To be fair, Chef, table {table} did ask for it well done.'] } },
        bluff: { you: ['What do we say in this kitchen?', 'What do we say?'], her: { contrite: ['Yes, Chef!'], stubborn: ['…Yes, Chef.'], cheeky: ['Yes, Chef! *salutes*'] } } },
      { her: { contrite: ['I’ll remake them, Chef. All of them.'], stubborn: ['Everyone burns something sometimes.'], cheeky: ['Can I at least have the burnt bits? I like the burnt bits.'] },
        press: { label: 'Taste the sauce', you: ['*tastes the sauce* And the sauce has split. Three more.', 'And the garnish is upside down. Three more.'],
          her: { contrite: ['Yes, Chef. Sorry, Chef.'], stubborn: ['The sauce was fine when it left me.'], cheeky: ['The garnish was making a statement.'] } },
        hear: { you: ['Go on.'], her: { contrite: ['It was me, Chef. No excuses.'], stubborn: ['It’s one table.'], cheeky: ['You’re very scary when you whisper, Chef.'] } },
        bluff: { you: ['What do we say?', 'What do we say in this kitchen?'], her: { contrite: ['Yes, Chef!'], stubborn: ['…Yes, Chef.'], cheeky: ['Yes, Chef! Sorry, Chef!'] } } },
    ],
    reckon: ['{N}. Across my knee: my hand, then the wooden spoon. Count them like orders. And what do we say?', '{N}. Over my knee, then the spoon. Every one with a “Chef”.'],
    reckonHand: ['Across my knee. Right here, by the pass.', 'Over my knee. And what do we say?'],
    reckonReply: { contrite: ['Yes, Chef!'], stubborn: ['…Yes, Chef.'], cheeky: ['Yes, Chef! …Sorry, Chef.'] },
    place: ['Across my knee. Service is starting.', 'Over my knee. Now.'],
    start: ['Yes, Chef!', 'Ready, Chef.'], mid: ['Yes, Chef! Yes, Chef!', 'Sorry, Chef!', 'Never again, Chef!'],
    edge: ['Yes— Chef— yes, Chef—', 'I’ll watch the oven— I’ll watch it, Chef—'],
    end: ['Thank you, Chef.', 'Yes, Chef. Understood, Chef.'],
    part: ['*picks up the wooden spoon* Now count them. Like orders.', 'The spoon. Count. And what do we say?'],
    there: { contrite: ['Yes, Chef!', 'Yes, Chef. Sorry, Chef.'], stubborn: ['…Yes, Chef.', 'That spoon’s for the sauce, Chef—'], cheeky: ['Is that the risotto spoon, Chef?', 'Not the spoon, Chef! …Yes, Chef!'] },
    count: { count: ['{Num}, Chef!', '{Num}, Chef.', '{Num}— Chef!'], countLast: ['{Num}, Chef! Thank you, Chef!', '{Num}, Chef. That’s all of them, Chef.'],
      noChef: ['{Num}!', '{Num}.', 'Ow— {num}!'], remindChef: ['What do we say?', 'And?', 'I didn’t hear “Chef”. That one’s again.'], remindedChef: ['Chef! Sorry, Chef!', 'Yes, Chef! Sorry, Chef!'],
      countLate: ['…Chef! {Num}, Chef!', 'Sorry— Chef! {Num}, Chef!'], countSelf: ['…Chef. Sorry, Chef.', '…Chef! Sorry, Chef.'] },
    after: ['I’m never burning anything again. In there or in here.', 'You were terrifying. Five stars.', '“Yes, Chef” is going to be stuck in my head all week.'],
  },
};
// (the library's damage, read out: dealt like a pack, so it's different each time it's pressed)
SCENE.library.beats[0].press.you = SCENE.library.beats[1].press.you = ['A coffee ring. On the cover. Three more.', 'You’ve folded the corners down. On every page. Three more.',
  'There’s a rasher of bacon in this one. As a bookmark. Three more.', 'Someone’s done the crossword. In pen. In a library book. Three more.', 'Sand. Why is there sand in this one? Three more.',
  'The last page has been torn out. Three more.'];
// (out of character: yours, then theirs, as it went: well, real, put right when they said yellow, too much (red), or sour)
const SCENE_OUT = {
  you: ['And… back to us. All right?', 'Out of character. You okay?', 'Back to us. How was that?'],
  tooHard: ['That was a lot. More than a scene.', 'Ow. That stopped being a game for a bit.', 'I said yellow. I needed you to hear it.'],
  real: ['That felt real. In a good way.', 'Okay. I felt every one of those. Thank you.', 'I believed that. All of it.'],
  heeded: ['Thanks for easing off when I said.', 'You listened when I said yellow. That helps.'],
  sour: ['Fine. Can I go now?', 'Whatever. Done.'],
  more: ['Worth it. You noticed.', 'Oops. Again.'], unnoticed: ['You didn’t notice I missed one, did you?'],
  fav: ['That one’s my favourite. You know that, right?', 'My favourite. Can we do that one again sometime?', 'Mm. That one. Every time.'],
  // (an everyday one, yours or asked for: there was no character to step out of, so no "back to us"; still a check-in)
  plain: {
    tooHard: ['That was a lot. More than I wanted.', 'Ow. That got too much for a bit.', 'I said yellow. I needed you to hear it.'],
    real: ['Okay. I felt every one of those. Thank you.', 'Mm. That landed. All of it.', 'Ow. Good ow, though.'],
  },
};
// (a scene's line: its part, the variant's if it has them, the manner's if it's split by manner)
// (part: a path, as 'beats.0.press.you')
function scene(id, part, ctx, variant, manner) {
  const base = SCENE[id] || {}, S = variant && base[variant] ? base[variant] : base;
  const at = o => String(part).split('.').reduce((x, k) => (x == null ? null : x[k]), o);
  let L = at(S); if (L == null && S !== base) L = at(base);
  if (L && !Array.isArray(L) && typeof L === 'object') L = L[manner] || L.sorry || L.contrite;
  return from(L, ctx);
}
// (a number, in words: a role play's facts, and its count)
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words(n, capital) {
  n = Math.round(n); const w = n < 0 || n > 99 ? String(n) : n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  return capital ? cap(w) : w;
}
const sceneOut = (part, ctx, plain) => from((plain && SCENE_OUT.plain[part]) || SCENE_OUT[part], ctx);
const api = { SUB, YOU, APPROACH, AFTER, ASK, DID, BACK, SCENE, SCENE_OUT, SENTENCE, say, you, voice, terms, after, fill, did, deal, scene, sceneOut, sentence, words };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Lines = api;
})(typeof window !== 'undefined' ? window : globalThis);
