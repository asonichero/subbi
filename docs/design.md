# Subbi: design brief

An adult virtual pet. You look after a submissive you created. They need regular care, play and discipline, and they must follow house rules you set. When they're neglected, under-stimulated or left without structure, they turn into a brat. When they break a rule, you choose a consequence. Spankings play through the correction engine from [Thorn](https://github.com/asonichero/Thorn). The sub remembers what happens between you, and their behaviour changes as a result.

This brief records the decisions made so far. The open questions are at the end.

## Decisions

| Area | Decision |
|---|---|
| Name | Subbi: settled as the product's name. |
| The sub | Made only in the creator (no presets). Any gender: separate base bodies for women and men, with pronouns chosen. Who they are is theirs once they're made: name, age, gender, looks, how they resist, what they're like, why they asked and their day are fixed (hair and clothes may come back through the shop). Their **terms** can be changed later (*Their terms*, on their sheet and in the menu; see Their terms, changed). |
| You | Your own page (*You*, in the menu): what they call you, what strangers call you, who you are and how you present, your hair, facial hair and skin (in a cuddle, and your hand in a spanking), and your work hours. |
| You | Unseen, as on a Tamagotchi. Your taps are your hands. The sub addresses you by the name or title you choose. |
| Memory | Scripted and offline. An event log and traits that change over time feed written line packs. Built so a Claude layer could be added later. |
| Platform | An installable web app (PWA), mobile first, with no build step (as in Thorn). |
| Time | Real time, on your clock, including while the app is closed. An away mode pauses it. |
| Rules | A library of rules the engine can simulate. Times and strictness are adjustable. |
| Catching | All four ways: caught in the act, evidence, confession, and lies or cover-ups (a lie is its own breach). |
| Discipline | A menu of consequences. Spankings are interactive and play as a 2D port of Thorn's correction. The other consequences are short scenes. |
| Needs | Physical (hunger, energy, hygiene), attention and affection, structure, and fun. |
| Bratting | Sass, deliberate rule-breaking, mischief in the room, and sulking. |
| Fail state | The relationship takes damage but can recover. If it collapses, the sub ends the arrangement. |
| Play | Mini-games, talk, dress-up, and decorating the room. |
| Look | Stardew-like pixel art from a 3/4 top-down view: characters about 16×32 px, scaled up with nearest-neighbour. Discipline and aftercare cut to close-up pixel scenes. |
| Content | As in Thorn: clothes are lowered for discipline and marks are shown. No sexual content. |
| Audience | Public release, so it needs an 18+ gate, terms and a privacy note. |
| World | One room to start: a studio flat. |
| Economy | A household budget (planned, `docs/economy-plan.md`); implements open from how they've taken the ones below. |
| Notifications | In-app catch-up in the first version, then web push in the following milestone. |
| Feelings | Every sub comes with feelings for you: it's an arrangement you agreed on together. They start high, and the game is keeping them. How readily they forgive depends on their personality. |

## Ground rules (from Thorn's premise)

These are fixed parts of the design, not settings:

- **Adults only.** The creator enforces an age of 18 or over and adult body proportions. The art never uses chibi or childlike styling. An 18+ gate appears before anything else.
- **Terms first.** A new sub's first scene is Thorn's terms conversation. You set out the rules and what you'll do, and they agree. Their word is **Red**, always ("My word's red."), for everyone: there's no word to choose. They also set their **limits**, meaning which consequences and implements they agree to. Terms can be renegotiated later (adding a term asks them), and some limits only open as trust grows.
- **The safeword always works.** When distress passes Thorn's `TOO_HARSH` bar, or when the sub chooses to use it, the scene stops at once. Nothing the player does can override it.
- **Aftercare always happens**, after every consequence but a warning, which needs none. The game always goes there; the player's choices decide how good it is.
  - **When.** Straight after the consequence; after lines or corner time, once they're done; after an early night, the next morning when they wake; after lost privileges, once they have them back and they're up and about.
  - **After a spanking, first:** you can add lines or corner time (aftercare waits till they're done), take their privileges (aftercare once they have them back), send them straight to bed if it's within two hours of their bedtime (aftercare in the morning), or end it there. Only what their terms allow, and never after their word. The effects follow fairy-shoe's: lines and corner time help the lesson settle; corner time and lost privileges sting, and are resented, when they don't feel cared for. None of it changes whether the spanking fitted.
  - **Done with lines or the corner,** how they come out of it is how they are. After a spanking that reached them, mostly sorry ("Done. All of them. I'm sorry."), sometimes quiet; one that didn't (unbroken), and sour is likelier. On their own, quiet, or sorry the more submissive and compliant they are. Sour (resentment, defiance well up, a mood gone flat; a spanking just had takes most of it out of them) is real attitude: "There. Happy?" is back-talk, to your face, and breaks the manners rule if it's one, on the list to answer for. Fond of you, after something light and in a playful mood, a little cheek, in fun, and nothing on the list. Over forty fresh subs of each style doing lines on their own, only one that argues is sour much (about one in five); after a spanking, none of twenty.
  - **In it,** you answer them one of three ways: reassure them, say why it mattered, or ask how they are. The way they most need counts in full; any other, partly. It can take a few corrections to learn which.
  - **Afterwards** they're free again. For five minutes, a meal is eating with you and a cuddle is sitting with you, and each gives more than usual.
- **Conversations** sit centred over the room: their card on top, staying while you speak, their face reacting to what you say; your card, or the choices, beneath it in the same place.
- **Consent can be withdrawn.** This is the fail state. The sub asks for a serious talk if trust collapses, if they're punished unfairly or too harshly again and again, if they need their safeword too often, if they're left alone too long, if their feelings for you are worn away, or if you never hold them to anything (they asked for this, after all). Listen and put it right, and it goes on with a week's probation, in which only new incidents count. Dismiss the talk, leave it for three days, or let it happen again on probation, and they end the arrangement.

## What comes from Thorn

| Thorn | In Subbi |
|---|---|
| `js/pain.js` | Ported with its workings unchanged: sting and ache, the distress bands, receptivity, the safeword bar, and soothing. Implement weights are kept. |
| `js/talk.js` | Ported unchanged. It runs every conversation: terms, aftercare, check-ins and confessions. |
| `js/cast.js` `grow()` and the subject schema | The relationship tracks (defiance, submission, comfort, desire, resentment, compliance) and the per-character fields: `resist` style and amounts, `pain` tolerance and resilience, `feelings.rate`, `agreed.reasons` and `word`. The creator fills these in. |
| `js/lines.js` | Its structure: shuffled-pack line lists, `{name}`/`{word}` fills, and per-style reactions, terms and aftercare. The text is written fresh for a second-person "you" and any gender. |
| `js/session.js` | Its **logic**, taken out of the three.js posing: runs of smacks, pace, strength, side and area, the phases (defiance, covering, pride, breaking, receptive, spent), covering and pinning, soothing, the word, and the result summary. It drives 2D sprites instead of the 3D rig. |
| Resistance styles | Thorn's four become personality presets in the creator. **Repetition** (Rose) drifts and forgets. **Overt** (Niamh) argues. **Charm** (Saskia) bargains and jokes. **Control** (Bethan) manages it and holds herself together. |
| Thorn's `REASONS` | Why the sub asked for this arrangement: to relieve guilt, to build habits, to improve their behaviour, or to set responsibility down for a while. The reasons set how they respond to discipline (for example, guilt makes confession more likely). |

The ported files keep Thorn's pattern: an IIFE that sets a global in the browser and uses `module.exports` in Node, so they work from `<script>` tags and in `node --test` with no build step. Each file says where it came from, so it stays diffable against Thorn.

## The simulation

### Clock and catch-up
The game state is plain JSON, saved to the device's local storage with an option to export and import a backup. When the app opens, the engine simulates from the last saved time to now in five-minute steps, with a seeded random-number generator kept in the save. Which line gets said draws on a separate generator, so dialogue can never change what happens. It produces the same events it would have produced live: needs drain, rules come due, breaches and bratting happen, evidence is left behind. Then a short "while you were away" summary plays. Away mode stops the clock.

### Needs
Each need runs from 0 to 1 and drains at its own rate, adjusted by personality:
- **Hunger, energy, hygiene.** Restored through meals, sleep and bathing. Some of these are tied to rules (a bedtime, meal times). Left grubby (hygiene under a quarter), they feel it, and it adds a little to brat pressure.
- **Tiredness follows their own day.** Awake, rest drains at a rate set by how long their day is, from when they're up (their own time) to when they'd usually turn in (their own bedtime, or a little before the rule's): a quiet day leaves them at 0.4 at bedtime however early they rise or late they go (`restRate`, for days of twelve to twenty hours). Before, it was a flat 0.045 an hour, so a long day wore them out well before bed: up at half five and to bed at half twelve, they were tired by eight. What tires them more: games with you (0.02 a game, half what it was), a big meal (0.03), a short night, staying up past their time. What gives some back: a nap, a doze, a cuddle (stroking their hair most), being poorly in bed, a bath. Asleep, it comes back at 0.15 an hour, so a usual night fills it.
- **Attention.** Drains faster while you're away. Restored by talk, praise and closeness.
- **Structure.** Restored when rules are kept and when breaches are caught and dealt with *consistently*. A breach you notice and let slide drains structure hard.
  - **Owed, once they've healed.** Something known left a day unanswered slides. Caught out while they're still tender from a spanking, the Correct sheet offers *A spanking, once they've healed*: said to them now, it won't slide while they're sore. Once the tenderness has gone it's back on the list to answer for, a spanking lined up, with a day to give it. Waiting, it shows in their thoughts now and then.
- **Fun.** Restored by play, mini-games and new things. At something of their own it rises instead: slowly, faster at their favourite, and only to about two-thirds (0.65). Past that takes you. Grounded at a book, it still falls, at half the rate.

Tapping the bar of needs opens **Their needs**: each one's meter, a word for how it stands (full, fine, getting low, low), and what fills it, in the sub's own pronouns. Structure says the most, since it's the one that isn't obvious: what raises it (a rule kept; praise; tucking them in; a chore asked for; tidying together; answering bratting firmly; a fair correction) and what lowers it (something left unanswered for a day; bratting ignored).

### Their own time
Left to themselves (awake, free, not sulking, and not waiting on you for aftercare or a talk), they find things to do. About half their free time goes on these:
- **Watching TV**, from the sofa: the old CRT on its unit throws its flickering light toward them.
- **Video games** at the desk: the cream monitor's light on their face. The desk is where working from home or coursework could go later.
- **Cards, drawing or a jigsaw**, at the table: a game of patience laid out, a drawing and its pencils, or a jigsaw that takes a few sittings. Cards are likelier the more playful they are, a jigsaw the less.
- **Reading** a book from the shelf by the door, on the sofa, on the bed, or at the table. A book takes three to seven hours, read a sitting at a time. Finished, it goes back on the shelf (and into the diary); not, it waits on the bedside table, and on most nights they read a few pages of it in bed before they sleep, by the lamp.

They pick what they like more often: their favourite pastime if it's a film, video games, cards, drawing or a puzzle (more than four times as likely as otherwise: a sub who loves drawing spends about a quarter of their own time at it, where others spend about a tenth); a book if they're less playful or have one on the go. Without their privileges it's books only, unless they're really naughty: brat pressure well past where they start acting up (0.8, where 0.5 is the start), and then the more defiant they are, the likelier they are to take the telly or a game back anyway. Out of your sight, that breaks a rule that's always in force, "No telly or games while grounded" (severity 2, like walking out of a consequence). It leaves its trace (the remote down the side of the sofa, the joystick moved on the desk) or they cover it up, and if you come back while it's still on, they're caught at it and it goes off. In front of you, it's bratting: they put it on to see what you'll do, and firmness turns it off.

Staying up past bedtime is at something of their own too: what they were already at, or what they'd choose (a book on the sofa or at the table; the telly or a game only with their privileges, or if they're really naughty, which breaks their grounding as well). It leaves the signs of what: a blanket on the sofa and the telly on standby, the computer left on with a game paused, a cold mug on the table and the bookmark well on, a game of patience half done, pencils and a new drawing, or the jigsaw a good deal further on. Only a book read in bed keeps the bedtime rule. Up late at the telly or a game, the room's lights are out and the screen's the only light; with a book, the lights are on.

#### Suggesting something
You can suggest something for them to do by tapping it in the room:
- **the telly**, to watch it with them, or to suggest a film or something to watch on their own;
- **the computer**, for a game with you, or a game on their own;
- **the shelf**, for one of its four books, or **the book on the bedside table**, to carry on with it (how far through it they are is shown);
- **the table**, for patience, some drawing, or the jigsaw.

If they're already at the telly, a game or a book, the same tap offers to join them.

**Reading, joined.** Tapping them while they read, on the sofa or in bed for the night, offers *Sit with them while they read*. On the sofa it's time together, like any. In bed, still waiting to be tucked in, you tuck them in first (the same talk, then the lamp left on for their book, not turned off); then it's time together, for as long as you choose, but they may drop off before then (8 to 30 minutes in, settled once): that ends it, and you put the book on the bedside table and turn the lamp off. Reading in bed there's no rest from it, as there's no rest from a poorly day in bed. Tapping them in bed also offers *Book down: time to sleep*, which ends the book and the night's reading there.

**Suggested, not stayed for.** You don't have to stay for it. The telly and the computer offer it on their own as well as with you (*Suggest a film, on her own*); grounded, those aren't on offer, only time with you. A book or some drawing suggested from the room asks how long, as ever, with one more answer: *Leave her to it*. They go to it by themselves for as long as it takes them, like a pastime of their own, and it isn't time together. From *Play*, Watch TV, video games and drawing are always with you.

It's a suggestion, not an order, so no is an answer, and never a breach:
- **Low.** The lower their mood (mostly their lowest need), the likelier they can't face anything. They say why: worn out, hungry, feeling grubby, or just not up to it. If it's you they're short of and they trust you, they may ask to just sit with you instead: sitting with them is a cuddle.
- **Busy.** In the middle of something of their own that they've only just started, or their favourite, they'd sometimes rather finish it first.
- **Something else.** If it's not something they're fond of, they may ask to do what they'd rather. Agreeing starts it, and they're grateful.
- **Pushed.** Asking again within half an hour of a no costs a little (resentment up, trust down), and they say they've said no.

Taken up, whatever they were at is put down and they go to it; a different book from the shelf replaces the one on the go. While they're asleep, out, in the corner, writing lines or up past bedtime, the sheet says so instead. The table's pastimes they do on their own (they're to become mini-games to play with them).

#### Together, for a while (the focus timer)
The telly, a game, a book or a drawing, started or joined by you, is time together, for as long as you choose, unless you suggested it on their own or left them to it: the idea is that you're focused on your own thing, with them, the way a focus timer works. It's the same from the room, from *Play* (Watch TV, video games or drawing), and when they ask you to join them. A book read together is read on the sofa, wherever they'd been reading it.

The *Play* sheet is in two rows of icons, like Feed and Care: along the top, time together (Watch TV, video games, drawing); below, the games, played there and then (Snap, a puzzle, a board game). Their favourite is starred once you know it.
- **How long.** They ask how long they'll read or draw for, or how long you'll play (a video game with you is two-player) or watch the telly with them: 15, 25 or 45 minutes, or an hour. A film's too long to keep the app open for, so the telly's for a set time too.
- **The bar.** The room dims and a bar along its foot fills as the time passes, with the time left and a *Stop* button. The screen's kept on where the browser allows it (the Screen Wake Lock API: Android, Safari, and iPhone home-screen apps from iOS 18.4); it's asked for again whenever you come back.
- **What it gives.** The share of a game with you that you stayed for: all of it for the whole time, half for half. Their favourite's extra and a deal kept count as they do for a game with you, the deal only if you stayed at least half.
- **Leaving.** Stopping, closing the app, or another app opened for more than ten seconds ends it, at the time you went. They carry on by themselves, and it isn't naughty: it's only less. Come back to the app, and it says how far you got.
- **With you, they stay.** Nothing of their own takes them off it (a nap, a wash, turning in early), but bedtime's deadline still comes, and if they go to bed or stay up then, it ends there.
- **The end.** A chime, and their thanks; drawing, they hold up what they've done instead (their drawings, below). Enjoying it, they may ask for five more minutes (not at a drawing) (likelier with their favourite, the more playful they are, or the more they've missed you). Saying no is fine, and staying on adds nothing.
- **Grounded.** A film or a game with you is still yours to give: you're reminded first.

While they're grounded, giving them a treat, or a film or video game to play with you, asks you first: a short reminder of when the grounding ends and what it took away, with no warning attached. It's still yours to give. When they ask you for a treat, the same reminder sits over yes and no. A meal, a bath, a game with you, tidying, or any consequence but a warning stops what they're at, and a book they were reading goes on the bedside table. These choices draw on a generator of their own, so the rest of the day plays out as it would have.

**Privileges back early.** While they're grounded, the talk menu has *You can have your privileges back*. It's yours to give whenever, but it lands differently by how they've done:
- **Earned:** at least half of it served, no rule broken since it started (the breach it was for doesn't count), and no bratting going on. They're glad, and it's a little trust. The first time is grace. Again within two days of letting something go (or another early return), it spoils them, as a second let-off does.
- **Not earned:** it spoils them (0.04), and a little of the structure it was meant to give goes with it.
- **They ask, too.** Once it's earned, now and then, with you there and them free: "I've been good. Could I have my privileges back?" Spoilt, they whine for them sooner, earned or not ("How much longer? This is so boring."), but never once they've broken a rule since. *Yes, have them back*, or *Not till it's up*: earned, they take that, and it's structure; whined for, saying no holds the line. Not again for four hours either way.
- Its aftercare, if it was a consequence's, comes once they're free, as it would have at the end. Lately notes it (*Privileges back early*, and *{they} earned it* if they did).

Tapping them while they're at something:
- **Cards, a video game, a jigsaw or the telly**: they ask you to join them. That's all it is: join (play, where the game is, and their own game ends there: at cards it's Snap, at the jigsaw a jigsaw with you), or don't. It isn't talk, and it isn't care unless you join. They only ask when they'd say yes: not sulking, not busy with anything else, and not at a game with you already. A game with you left open when the app closed (in the sandbox, even with the clock stopped) ends on the way back in, so it can't stand in the way of the next.
- **A drawing**: they show it to you, held up, as far as it's got. Praise it so far and it's praise, and a little more (they remember it); they carry on drawing. Finished drawings are below.
- **A book**: they put it down where they are, without getting up, say a word to you (it's talk, and care), and pick it back up after.
- **Up late, at anything**: it's past their bedtime, and the rule's broken (on the list). They say so ("Five more minutes. It's nearly the end."); then **Bed. Now.**, as tapping the bed, and they answer as they would any chore you tell them to do now, or leave them to it.
- **Nothing of their own**: they come over and talk, as any time. Three hours or more since you last asked, you can ask how their day's been instead (below).

### Come and sit with me
A cuddle of its own: cuddled up on the sofa, for as long as you're there or till you end it. *Cuddle*, on the Care sheet, asks them; it's the only way in. (Poorly, in bed, it's a cuddle where they are, with no scene: see "Being poorly".) "Sit with them", when they're too low for what you suggested, asks them too.
- **They ask, too.** Wanting your attention (it's under 0.35), with you there and them free, and not sour with you or guarded, they ask for one ("Can I come and sit with you?"). *Come here* is the cuddle, and a need met never spoils them. *Not now*, and they feel a little brushed off. Spoilt, they whine for one when they've had plenty ("You haven't cuddled me in *ages*."): given in to, it spoils them a little (0.02); *Not now* holds the line ("Not for whining, no."). Not again for three hours; unanswered, it lapses after an hour. Cuddling them from Care while they're asking counts as yes.
- **Asked.** They come, unless they're sour or their feelings for you have worn thin: then they may not want to ("Not right now."), and that isn't naughty. Sulking, it reaches them, as a cuddle does, and ends the sulk. Just after aftercare, it's sitting with you.
- **The picture.** The two of you side by side on the sofa, cuddled up, seen from the front and close, from your heads to your waists (js/ui/cuddle.js). Both of you are drawn at the room's proportions (js/ui/avatar.js), scaled up to the portrait's head: shoulders a head and a half across, a waist, forearms in proportion, and hands with fingers and a thumb. Heads sit on their shoulders as in the portrait: a short neck, the collar just under the chin. You sit up on the left, in the jumper the spanking scene gives you. They sit on your right, leaning into your side, their head tipped onto your shoulder, so it's lower than yours and the panel in the top corner (the time and the two meters) sits above it, clear of them. Their arms are down by them; your arm's round them, down your side and behind them, your hand on their far arm. Long hair falls behind each of you, under everything else, so it's never over a neck. Their body leans in with their head (from the collar, none at the waist), so the collar stays under the chin and the neck's never stretched across to it; in a kiss too.
  Both faces are portraits, looking out warmly at rest, eyes open and smiling. Theirs blinks, goes pink at a kiss, and closes its eyes when they doze off; tipped onto your shoulder, the head turns but the face on it is only moved, not turned, so it stays crisp. Yours is drawn as you've set yourself on your page: skin, hair (short, long or shaved), a beard or stubble, and a squarer jaw or a softer one as you present. It blinks. You close your eyes holding them close, look down at them asleep, and smirk when they pout.
  Each thing you do has its pose. Held close, all of them comes closer, tucked into your side, and your other arm comes across you both, your hand at their waist. Stroking their hair, the arm round them comes up behind their head and your hand goes to and fro on it. Nuzzling, their face goes into your neck; asleep, their head slides down onto your chest, and the z's drift out to the side, under the panel. Kissing, the two of you turn to each other, in profile, your mouths meeting: you bow your head to theirs and lean in a little, and they sit up and reach up to you, their face turned up. Sat down they're always a head shorter than you, whoever they are, so they're always the one reaching. A kiss on the lips shows it for a moment. The screen's kept on while they're cuddled up with you, as time together keeps it.
- **What it gives.** Attention, most at first and less as it goes on; a little fun and rest; and trust, up to 0.03 a time (`CUDDLE` in js/world.js).
- **What you can do**, top to bottom: *Stroke their hair* and *Hold them close*, each on till you tap it again (it reads *Stroking their hair*, lit, while it's on, and both can be on at once); then *A kiss*: the forehead, the cheek and the lips; then *Kiss them properly*, once that's open; then *That's enough for now*.
- **Stroke their hair** settles them (rest, a minute at a time, and it helps them doze); **hold them close** is trust and attention. Both go on as long as they're on, asleep too.
- **The cuddle's mood.** Two meters by the time, top right: *Settled* (comfort) and *Wanting more* (desire), each 0 to 1, for this cuddle only (`MOOD` in js/world.js). A kiss on the forehead settles them most (0.1, and 0.04 wanting more); on the cheek, the other way (0.05 and 0.08); on the lips, wanting more most (0.12). Stroking settles them, 0.25 a minute; holding, 0.2 a minute, and a little wanting more. Kisses closer together than three seconds count for a third, the same kiss as the last for 0.6, and three in six seconds is a flurry ("Okay, okay!"). With nothing keeping it up for half a minute, settled fades 0.04 a minute and wanting more 0.1. Hurt, everything counts for 0.6; guarded, 0.35.
- **Kisses**, if their terms allow: one switch, *Kisses*, on the forehead, the cheek and the lips. Under it, **Intimacy** ("Kissing properly, and wanting more"), off to start: without it there's a peck on the lips but *Wanting more* stays at 0.4 or under, kissing properly never opens, and there's no stopping just short or closing the gap. On the forehead it's trust; on the cheek and the lips, their feelings for you. **A peck on the lips** is there from the start; only hurt with you (feelings not warm, or resentment at 0.2 or more) do they turn their cheek to it. The first on the lips is remembered. **Wanting more** goes past 0.35 only with the trust for it (warm, trusting you at 0.55 or more, fond of you, no resentment to speak of); once they're settled and wanting more, both at 0.4, they say so ("…Is that all I get?"). More, off screen and behind a fade to black, is planned in `docs/intimacy-plan.md`.
- **Kissing properly** opens once they've said they want more, and they're settled or wanting more all the way ("Come here, you."). It goes on till you tap it again ("Mm. Spoilsport."), a kiss elsewhere, a talk or *That's enough for now* (the kissing stops there and then, before anything's said), or till they come up for air after a minute and a half to three ("Breathe. I need to breathe."); then you can start again. It's attention, fun and wanting more, and a little of their feelings for you (up to 0.02 a cuddle); they don't doze or get restless while you're at it, and it counts as a kiss owed. Nothing more than kissing.
- **They give back.** Warm with you and no grudge, a kiss may come back: on the cheek, on the lips and lingering, or, for one on the forehead, a nuzzle into your neck; the likelier the more they want of you (from 0.1, up with *Wanting more* and fondness). Unasked, every minute or two: settled (0.5), they nuzzle in; wanting more (0.7, with the trust for the lips), they **steal a kiss** ("*steals a kiss* …What? You were taking too long."). A stolen kiss is theirs: it isn't one of the kisses owed from a race. Their first kiss on the lips can be one they stole.
- **Stop just short.** Lean in as if to kiss them on the lips, and stop. Wanting little, they laugh at you ("What are you doing?"); wanting more (0.25), a pout ("Tease.") and they want more still, a little less settled (again within a minute, "Mean. You're mean.", for less); wanting it enough (0.6), they close the gap themselves, a kiss stolen; hurt with you, they look away. It needs the lips in their terms.
- **Talk**, cuddled up: *Praise them* is Care's praise (spoiling and all), and a little more for being close; *How was your day?* is the day talk (three hours apart), what they've done, then you ask if there's anything they need to tell you, and it comes out more easily than across the room (honesty +0.25, and up to +0.1 more the more settled they are, against +0.1), then what's still to do. Owned up to there, it's on the list, as when asked anywhere else. Asked again too soon: "Still the same day." The controls stay where they are while you talk: stroking their hair and holding them close go on under it, and anything else (a kiss, another talk, that's enough) cuts the rest of it short; what's said has counted already.
- **In front of the telly.** Watching the telly together (the focus timer), the timer's bar has *Cuddle up*: they cuddle up with you for it, eyes on the screen, and their pastime and the timer carry on. The telly's light flickers over the two of you (steady, with less movement). With something on, they're half as quick to get restless. *That's enough for now* (or up they get) and it's back to the telly, the timer still running ("Back to the telly, the two of you."). The time up while they're cuddled up: it's an ordinary cuddle from then on, and the timer's end (five more minutes?) is seen to once they're up again.
- **Dozing off.** Tired, or within the hour before they'd turn in, they may fall asleep on you. Then: let them sleep (a kiss on the forehead, their hair stroked or holding them doesn't wake them), wake them gently, or **carry them to bed**: late, it's for the night, and they're tucked in; by day, a nap. They wake on their own once rested.
- **From their side.** Hungry, restless after half an hour or so (the more playful and the less needy, the sooner), or their bedtime come, they ask to get up. Let them, or ask for a little longer: once more and they stay; hungry, not twice; a third time, they get up anyway. Keeping them when they're not warm toward you costs a little.
- **While they're with you**, nothing of their own takes them off: no pastime, no nap, no fending for themselves, no bratting, no chore started (one that comes due waits till they're up, and isn't held against them), and a check-in's kept by being there. Their bedtime's deadline, passed cuddled up, isn't theirs to answer for: once they're up, they go to bed. Work, when it's time to go, ends it.
- **Leaving.** Closing the app, or another app for more than ten seconds, ends it at the time you went. In the sandbox, its clock runs on under it, at its speed, and paused, at the real time: a cuddle is time spent.
- Lately notes each one (how long, how many kisses), a first kiss, falling asleep on you, and not wanting one.

### A kiss, in passing
Tapping them, with kisses in their terms, you there and them up and free, the menu has *A kiss*: on the forehead, the cheek or the lips. It gives what a kiss in a cuddle does, half as much again, less for each kiss in the hour (`KISS_TAP`, `KISS_HOUR` in js/world.js), and nothing after five in the hour ("Okay, okay! You're very kissy today.").
- **Cool with you** (not warm, or resentment 0.2 or more), they turn a kiss on the lips to the cheek.
- **Sulking**, a kiss on the forehead or the cheek gets through: it halves what's left of the sulk, and softens it, but doesn't end it. The lips, they turn down.
- **Asleep** (for the night, tucked in, or napping), only the forehead, and it doesn't wake them: a little comfort, once a night.
- **Kissed back.** The fonder they are, the likelier they kiss you back: a nuzzle for a kiss on the forehead, a kiss for a kiss.
- The first kiss on the lips is remembered, as it is in a cuddle.

### Snap, with you
Tap the table and choose *Play Snap with them*, pick cards from the Play sheet, or join them at their patience. They can say no from a low mood or a sulk, and that isn't naughty; when they've asked you to join, it's yes.

The game (`js/snap.js`, and `js/ui/snap.js` for the table): twenty-four picture cards, six each of a cup, the moon, a cat and a leaf, dealt twelve each. You tap your cards to turn one onto the pile; they turn theirs after a beat. When the top two match, the first to snap takes the pile; snap on two that don't and the pile's theirs. When the cards are all turned, whoever's taken more wins. How quick they are comes from how they are: about 0.6 s rested and happy (a fair match for a person), slower tired (an easy win). A playful sub now and then snaps on two that don't match, by mistake.

**Cheating.** Each game they play fair, cheat in fun, or cheat in earnest:
- **In fun** comes from the same urge as bratting in fun, and spends it, so it isn't extra cheek: once or twice a game, whatever the score. Getting caught is the point.
- **In earnest** comes from resentment and defiance: when they're behind, up to three times.

Every cheat shows, so catching it is up to you: a **peek** (the corner of their top card lifts toward them before they turn it, and they snap at once), **two at once** (the first slid under the pile, its edge showing, their cards down by two, so the second lands on a match), or a **false snap** (the two cards fanned as they grab the pile: they don't match). *Cheat!* calls out the turn they've just had, until you turn your next card. Caught, what they took by it comes back to you. Called on a fair turn, you were wrong: in fun they laugh it off; otherwise it stings a little (resentment).

**After.** What it gave them: a game with you, as play. Left unfinished (Stop, or the app closed for more than a few seconds), half the attention, and the fun by how much was played. Then what they say: how they take winning or losing (the more wilful and playful, the more they gloat or sulk: "Best of three?"), a run of three or more either way ("You've beaten me four times running"), and, if you held back on matches you had time for and they won, whether you let them win.

**A cheat in fun** is one breach of *Play fair* (always in force, severity 1), whatever the count, raised after the game: caught ("Fine. I cheated. Twice, actually."), or owned up to if you missed it ("You didn't catch me."). It's bratting in fun to answer: firm, play along, deal with it later, or ignore; and lightly, as anything in fun is. **A cheat in earnest, caught**, is a breach in full, on the list, and they deny it ("Prove it."). Not caught, they've got away with it.

In the sandbox, the panel sets how they'll play the next game: as they are, fair, cheeky or mean.

### The jigsaw, with you
Tap the table and choose *Do a jigsaw with them*, pick a puzzle from the Play sheet, or join them at their own jigsaw. They can say no as they can to Snap.

The game (`js/puzzle.js`, and `js/ui/puzzle.js` for the table): four by four, sixteen pieces, of one of four pictures (a lighthouse, a cottage garden, a cat at a window, a hot-air balloon; never the same one twice running), each piece cut with knobs and notches where it joins the next. One's in the frame to start; the rest are a shared pile under it. You take turns: tap a piece, then where it goes (it only goes in where it belongs; tried elsewhere, it shows red a moment). They pick theirs after a beat, and their manner shows: a careful sub does the edges first and takes a moment; a slapdash one tries it in the wrong place first, now and then twice. Sixteen pieces is about as long as a game of Snap. The picture fills in as you go, and finished, it's held a moment.

**Hiding a piece.** Each game they play fair, or hide a piece, in fun or in earnest (from the same places as cheating at Snap: the urge to brat in fun; resentment and defiance). Once a game, a few turns in, on their turn:
- **brazenly** (most often in fun): it's lifted off the pile in plain view and taken, with a grin;
- **subtly** (most often in earnest): it's gone from the pile, along with the piece they put in.

*Hands!* calls it, until you put your next piece in: caught, it goes back on the pile ("Rats. Caught."). Called when they haven't, you were wrong ("*shows empty hands* What?"): in fun they laugh it off; otherwise it stings a little.

**The gap.** Not caught, there's a hole at the end. You say it must be lost, and they own up, or play dumb:
- **owning up** in fun is a ta-da ("Lost? Oh, this one? *puts it in* Ta-da."), and it's one breach of *Play fair*, bratting in fun to answer, now or later; in earnest, it's a breach in full, on the list;
- **playing dumb**, they don't know where it went. Then **Show me your hands**: there it is. In fun, it's cheek to answer, as owning up; in earnest, the hiding's a breach, and playing dumb was a lie as well (Honesty), both on the list. Or **Never mind, it'll turn up**: it does, down the side of the sofa cushion, as evidence (a glint by the sofa, for a week). Found, it's proof: the breach is known, and, in earnest, they denied it, so that's a lie too. Let go in fun, it's a little let-down: they wanted to be caught.

Caught in the game, in fun, it's cheek to answer after; in earnest, it's a breach in full, and they're not sorry ("I was holding it!").

**After.** As Snap: a game with you, as play; stopped or left partway, half the attention and the fun by how much was done. They remember the pictures they've done and the pieces they've hidden.

In the sandbox, the panel sets how they'll do the next jigsaw: as they are, fair, cheeky or mean (cheeky or mean, they hide a piece).

### The race game, with you
Pick *A board game* from the Play sheet. They can say no as they can to Snap. You sit on the rug with the board between you.

The game (`js/race.js`, and `js/ui/race.js` for the board): our own race board of forty-eight squares, back and forth in six rows of eight, with five green shortcuts up and five red slips back, and a die. You roll, they roll; first home wins. About twenty-five turns.

**Plain or house rules.** Before you start, you choose. Some days they ask for house rules themselves ("House rules, though. Yes?"), from fondness and playfulness, and you can still say plain. Under house rules, fifteen squares carry a star (nearly one in three, none on a shortcut or a slip): land on one and you draw a forfeit, read out on a card.

**The stake.** House rules chosen, you set the stake: *As the die says*, *Double* or *Treble*. Their swats cards and your kisses cards count that many times over ("Eight swats, after: what the die said, doubled"), and so do two more for luck. Letting off doesn't: it's two, whatever's at stake, so a stake never lets them off everything. They answer it ("Double? You're on." "Treble?! …Fine. You're on."; sour, "Whatever."). It stands for a rematch, and the board says so ("Stakes: double"). Simulated over 3,000 games with every card in, the swats come to about 4 a game at the die's stake and 8 doubled; the costs below add about 2 more.

**Costs, outside the cards** (house rules only; not at stake): theirs a swat, or with no spanking in their terms a minute in the corner, to fifteen; yours a kiss, or with no kisses in their terms a minute more of the cuddle. Each shows on a card, *Owed*.
- **Down a slip:** one ("Down the slip: a swat more.").
- **A miscount caught:** two ("Miscounted, and caught: two swats more.").
- **Not asking**, when they've to ask properly and it's called: one (below).
- **The loser pays**, one for every row of the board they're short of home, rows of eight: one to six ("Loser pays: three rows short of home, three swats."). Her line, losing: "I was nearly there!"; yours: "Loser pays. Pay up." A miscount home, caught, isn't home, so nobody pays.
- **Theirs:** swats, after, as many as the die said on the roll that landed them there (one to six), three times in the deck; two more, for luck; and how whatever's owed is paid: **bare** ("Bare? …Oh, you're enjoying this."), or with **an implement** their terms allow, the wooden spoon, the hairbrush, the paddle or the belt (the last drawn stands; the belt over the arm of the sofa, the paddle half the time); miss a turn; back three; swap places; **ask properly** before every roll till the end; or **five minutes in the corner**, after, if their terms include corner time ("The corner? I'll be good. Ish."): drawn again, it's five more, to fifteen at most. That one's in their deck whether or not a spanking is, and so is bare, if their terms allow it: bare goes for the corner too.
- **Yours:** a cuddle, after, five minutes cuddled up, and another drawn is five more; kisses, after, in that cuddle, as many as the die said, three times in the deck, and two more for luck, once (as their swats are, so as often and as many, if their terms allow kisses at all); something you like about them, after (once: not in the deck while one's owed, and it doesn't stack over a rematch); let them off two swats ("Best card in the deck."); miss a turn; back three; or swap places.
- **Sent back.** Back three, or five, lands you again: a shortcut, a slip, or another star and another card (three cards at most to a move).
- **Swap places** only works from in front: in the lead, you swap with the other player ("Hey! That was my square."); level or behind, it's back five squares instead.
- **Ask properly.** From the card on, they ask before each roll ("Please may I have my turn?"), and *Go on* lets them. Or they forget, and just roll, saying nothing of it; or, playing it mean, won't ("I'm not asking."), and roll anyway. It's yours to notice and call: until your next roll, *Count!* reads **Didn't ask**, and calling it is a swat more (with no spanking in their terms, a minute more in the corner, to fifteen; "Oh. I didn't ask, did I." or "Worth it."). Not called, it's let go. Called, the button's *Count!* again, for the move itself. Fair, they rarely forget; in fun, more often; in earnest, they may just refuse. (It used to cost the swat by itself, and said so.)
- **Let off two** comes off what's owed; with less than two owed, the rest comes off the next swats drawn ("Four swats, after: what the die said (two let off)"), and carries over to a rematch. Left over at the end, it's gone.
- **No swats** if their terms don't include a spanking: their deck has none, nor an implement, and yours has no letting off; bare's there only for the corner, if that's in their terms. Bare only if their terms allow it (as for the corner); an implement only one their terms allow, at the time it's paid, or it's the hand.
- Owed so far shows under their name, how it's to be paid included ("Alex owes five swats, bare, with the wooden spoon"), and yours ("you owe a cuddle, ten minutes, four kisses and a compliment"). Settling up says it too, and opens the count as drawn: bare from the start, the implement in your hand, over the arm (*Over the arm, then*) or across your knee. A miscount caught takes back everything it drew, a swap or how it's paid as well, and the card goes back on top of the deck: landing on a star after all, they draw it again.

They can turn house rules down, and that isn't naughty: it's them telling you how they are. They do if they're sore (marked, or spanked in the last few hours), if they used their word in the last day, if they're hurt rather than warm, if they're sour, or if they're low.

**Sour** is real attitude, not play: resentment, defiance past a new sub's, and a mood gone flat. Sour, they'd keep it plain ("Plain. I'm not in the mood for your house rules."), unless they're hoping a spanking will set them right: short of structure, with spanking in their terms, and not guarded with you. Then they take house rules all the same, and may ask for them, flatly ("House rules. Whatever happens, happens.").

**Miscounting.** As Snap and the jigsaw, they play fair, in fun or in earnest. They cheat by counting their move wrong:
- **in fun** (brazenly): they count aloud, one square at a time, and the last number's a fib ("One, two, three… four!"), to land on a shortcut or dodge a slip or a star;
- **in earnest** (subtly): only when they're behind or about to slip, the counter just goes one too far.

*Count!* calls it, until your next roll: caught, the counter goes back where it should be, and lands there properly, and under house rules it's two swats more.

**Following the count.** Each square moved is a tap, and only that, so the taps are the count: the die has a sound of its own, a low rattle as it rolls, where it used to tap as it stopped, which made a three sound like four. Called on a fair move, you were wrong: in fun they laugh; otherwise it stings a little. Home on their own move, the game waits on you (*Count it?*): Count! or *Good game*. A miscount home isn't home, so caught, they go back and the game goes on.

**After.** As Snap: a game with you, as play; stopped partway, half the attention. They remember wins and losses, and whether it was house rules. A miscount in fun is one breach of *Play fair*, raised after (caught, or owned up to with a grin) and answered like bratting in fun, now or later; in earnest and caught, a breach in full.

**Yours, paid last.** After their swats and their corner time, the compliment, then the cuddle: cuddled up on the sofa, as long as the cards said and the kisses in it ("3 of 10 min · 2 of 5 kisses" under the picture). They won't ask to get up till it's paid (hungry or bedtime aside), and say so when it is ("Paid in full. *doesn't move*"); you can stay on. Up before it's paid, they notice ("You still owe me. I was counting."). *Not now* lets it go, and they mind a little.

**Another game.** After a finished game, before anything's settled, there can be another. They ask now and then, more if playful, more still having lost ("Rematch. Now.", "Best of three. That one was a warm-up."), more again at one each ("One each. Decider?"), and less each game. You say *Go on, then* or not (turned down, they mind a little: "Chicken."). Or you ask (*Another game?*), and they may not be up for it: tired, low or sulking, within half an hour of bed or past it, or five games already. That isn't naughty. Another game keeps the same rules, and what's owed comes too: the board starts with it ("Alex owes six swats; you owe a compliment") and adds to it, and it's all settled after the last. The board shows the run ("Game 2: you 1, Alex 0"), and so does the toast after each game. A sour sub's forfeit counts as lost if they lost more of the games than they won.

**Settling up.** Under house rules, what's owed is paid after, theirs first:
- **Swats:** "Settling up. That's six swats you owe me." A warm-up across your knee first, with the full controls and what's owed at the top, then *Settle what's owed* when you like, and the swats owed, where and with what the cards said, bare if they said so, counted. As play: no verdict, nothing on the list, no aftercare. Or let them off.
  - **Smack:** one smack a tap, and only once the last has landed and been counted. They count each aloud ("Three. Ow.", "Five, Sir."). The count made, it's back to as it comes: swats past what's owed are fine, and only their colours say otherwise.
  - **Wanting more.** Warm, fond and playful, not sore, and not sour, they may want more than the die said, and "forget" to count one, or two: nothing's said after the smack. *Call out the count* ("I didn't hear a count. That one doesn't count.") and that one doesn't count, so it's one more ("Counted 2 of 5 · one added back"); they grin ("Did I forget? Silly me."), and after, they've had what they wanted. Let it go by, with the next smack or a few seconds' quiet, and they catch it up themselves ("…Three. Four."): the total stands, and after, they mention you didn't notice. *Call out the count* is greyed out while they keep the count.
  - **Sour.** Sour, more so having lost the game or after playing it mean, and less so hoping it'd help, they pay it with attitude: a count with a dig ("Four. Happy now?"), or a mutter instead of a count ("I'm not counting."), which you can call out like any missed count, and which they answer with more ("Fine. Whatever."). A grumble's just that. After two, *That's attitude* appears: play no more. Their colours go, the count's dropped, and it carries on there and then as a real correction, their word alone stopping it, settled as one: a breach of *No back-talk* if that's one of your rules, else of *Play fair*, answered for by the whole spanking, with its verdict, follow-ups and aftercare. Whatever else was owed goes with it. Let the attitude go by, and they got away with it, a little (defiance).
  - **That's enough** ends it sooner. Their word stops it, as ever, and nothing more is owed.
  - **Their colours.** A forfeit is play, so it has their traffic light, as a role play does (below): yellow to put right, red only if it isn't, and red stops it as their word does.
- **The corner:** after the swats ("And five minutes in the corner."), or on its own if there were none. *The corner, then* or let them off. Facing the wall, hands on their head, as a corner time is, bare if the bare card was drawn and their terms allow a bare corner (covered after the swats, they lower them once they're there; the swats let off, it still stands for the corner), but as play: nothing on the list, and no aftercare. Tap them when they fidget, peek or let their hands slip and it's the same answers and choices as any corner time (below), but more time is a minute (two, caught relaxing), five at most; and the second time or more, *That's real attitude* calls it: a rule broken (no back-talk, if it's one of yours; else playing fair), and a real correction there and then, from cold, as with a forfeit; or on the list, if a spanking isn't in their terms. Called for what they couldn't help, the spanking's unwarranted. Done, they come out of it quiet, cheeky if warm and playful ("I learnt the wallpaper. Ask me anything about it."), or grumbling if sour, and that's only a grumble: not back-talk. Their word or red during the swats takes the corner off too, and attitude called takes it with everything else. If you go, it runs its time as any corner time does (below): they stay, or slip out of it, and slipping out is on the list. Its time up while you're away, there's a ping.
- **Yours:** the cuddle, or something you like about them (three to choose from), or *Not now*, which they mind a little. After corner time, once they're out.

Anything still owed is let go if you leave, or the app closes.

In the sandbox, the panel sets how they'll play the next race (as they are, fair, cheeky or mean) and whether they ask for house rules (as they are, they ask, or they don't).

### The dynamic, and role play

Correct opens on a choice of three: **Something to answer for (n)**, the Correct sheet as it always was (greyed, saying "Nothing to answer for right now", when there's nothing); **Dynamic**; and **Role play** (each greyed, saying so, if a spanking isn't in their terms). A request skips the choice and goes straight to it.

**One spanking screen, two ways.** Every spanking is the same screen, with the same controls: soothing, cream, the pace and how hard, where and which side, their clothes, the row of implements, *Count them*, and *That's enough*. A correction and maintenance have their word alone, *Red*. A race's forfeit, a role play, "you asked for it" and "because I want to" have their colours too (below). Only their word, or red, ends one before you do.

**Warmed up first, in every spanking.** It starts across your knee, with your hand. They warm up over the first couple of dozen smacks, quicker while they're not yet struggling. The hairbrush and the wooden spoon come to hand from halfway warm, the paddle and the belt from three-quarters: till then they're greyed in the row ("Hairbrush: once she's warm"). What you chose on the Correct sheet is there once they're warm, not before (the sheet says "Once she's warmed up."); where you give it is yours then (*Over the sofa*). *Count them* opens from halfway warm.

**Dynamic.** Three, from the dynamic itself:
- **Maintenance.** Through their week only (see *The review*): at the review, or when a pattern shows on the calendar mid-week. Correct's Dynamic points to the calendar. How much is yours. Part of the dynamic, so they don't say no to it, even with marks still fresh: your line ("Maintenance. Over my knee, please.") and their answer ("Oh. Today? Okay."), never a no. Only what can't be stops it (asleep, out, poorly, busy). It's played as a correction is, their word alone stopping it, for a modest something to answer for (2.4, less if they've been spanked within the last few days or several times this week, down to 1.4, so the same reads as harsh sooner). Light is fine: it's yours to say how much, so lenient counts as fair. More than twice in seven days is harsh, however light, and it costs resentment and trust ("That's more maintenance than she can take in a week. It felt like too much."); harsh, like any, resets the calm the implement ladder waits for. Then aftercare, always, and nothing after it. Two weeks running, a week or so apart, and they come to expect it: past a week since the last, they ask ("It's been a week. Isn't it time?"), more readily the more they trust you and the less structure they've had.
- **You asked for it.** Greyed till they have ("Once she's asked for one."): a request waiting, the urge to play high, asked within the last few hours, or a breach in fun. They ask now and then, warm and fond, from the urge to play that also drives bratting in fun ("I think I could do with a spanking. Just for fun."), sometimes naming an implement ("Don't you think I'm due one? With the hairbrush, maybe."): theirs, or one open on the ladder and not yet theirs, and then asking is their yes to it. How you play it is yours. They may want more, and "forget" a count. It spends the urge to play entirely.
- **Because I want to.** You feel like it, and the dynamic allows that. As play: they can say no, for the same reasons they'd turn down a role play, and that isn't naughty. Going past what they can take (red) counts against you.

The two in play, and the role plays, are spankings that aren't corrections: nothing goes on the list, there's no verdict and nothing's settled. Marks are left as any spanking leaves them. Out of character after, it's a check-in, not aftercare.

- **Role play.** Five roles, each a scene that's there to lead to a spanking, so nobody's let off:
  - **Late for work.** You're the boss, and they call you Boss. The count starts at the minutes they were late this week ("Three minutes on Monday. Six on Wednesday. Seven today."). Each excuse you take apart is five more. Then over the desk (the arm of the sofa), with the hairbrush they keep in their work bag: the boss knows it's in there, and has them fetch it.
  - **A speeding ticket.** You're the officer: Officer. The count starts at how far over the limit they were (forty-two in a thirty is twelve). Check the radar again and it reads higher; argue with it and you check it anyway. Their record read out is three more. Then over the bonnet (the arm), with your belt, slid out of its loops.
  - **Overdue books.** You're the librarian. The count starts at the days overdue, and each piece of damage you read out (a coffee ring, a rasher of bacon as a bookmark) is three more. Then the paddle the librarian keeps under the desk for persistent late-returners and noisy visitors, across your knee, and it's taken quietly: past the edge, a count may come out as a cry, and *Shh!* is one more (up to six).
  - **Cheating at cards.** You're the pit boss. The count starts at the hands they've won running. Empty their sleeves and every ace is two more: one if they're contrite, more if not. Then they cut the deck: a high card is four off, a low one four more. Cheeky, they may cut themselves an ace, yours to call (five more) or let stand (four off). Then the back room (the arm), with your belt.
  - **In the kitchen.** You're the head chef: Chef. The count is three for every plate sent back. Tasting the plate, then the sauce, is three more each. Then across your knee, with the wooden spoon, counted, and every count ends in "Chef": a number without it, and *What do we say?* is that one again, and one more.

  The librarian and the pit boss are Sir or Ma'am, as strangers call you, a choice in set-up beside what they call you (*Strangers call you: Sir · Ma'am · Neither*). An older save takes it from what they call you: Sir is Sir, Ma'am or Miss is Ma'am, anything else is neither. With neither, it's left out.

  **The back-and-forth.** After the charge, two exchanges: each, they say their piece, and you choose how to answer. **Press them** (the role's own way, above), and the count goes up. **Hear them out**, and they play their part: owning up takes three off, digging in adds two, cheek adds three. **Call their bluff** ("Shall I ring the station and ask?", "Shh.", "What do we say?"), and they give in, and that's the back-and-forth done. The count shows as it builds, and stays between four and thirty.

  **The parts they play**, all an act, since they agreed to the scene and want how it ends: **contrite**, innocent and sorry ("I'm so sorry, Boss. My alarm didn't go off."); **stubborn**, digging in and reluctant ("The trains were cancelled. That's hardly my fault."); or **cheeky** ("There was a family of ducks crossing the road."). Playful, in good spirits and keen to play, cheekier; less playful and fond of you, contrite; defiant or sour, stubborn.

  **Then.** What it comes to ("That comes to twenty-six. Across my knee first. Then the hairbrush you keep in your work bag, over the desk."), and their answer. Every role play starts across your knee, with your hand and the full controls, to warm up. The role's part is a button ("Over the desk: the hairbrush, 26"), there from the start but only to be pressed once they're warm enough for its implement (halfway for the hairbrush and the wooden spoon, three-quarters for the paddle and the belt) and past fighting it (their defiance broken, or never much to begin with); the guide under the bar says which it's waiting for. Pressed, the view fades to black, and over the dark comes the usual dialogue card, read at your own pace and tapped on: the role's word as they get up (the boss has them fetch the brush from their bag), the implement in your hand (the officer and the pit boss have taken off their belts), and how they take it. Everything holds still while it's open. Then it comes up again with them in place. In the dark, time has gone by: the sting's gone, and their bar has come down to leave room for the count (`c.part`: the ache that's left is as much as lets the whole count, a stroke at a time with a wait between, come to about the edge and no further, tried out on a copy of their pain, marks building as it goes; never raised). It's given slowly: the pace goes to Slow. Nothing is greyed out between strokes, How hard included: the wait between them is yours to give, and a Stroke pressed while the last is still in the air goes as soon as it's done. Too quick isn't a colour: it shows only in how fast it builds, less of the sting gone before the next. Then it's a stroke a tap, and they count, as a counted correction is, in the role's voice ("Six, Chef!", a whisper in the library). Counting, the guidance under the bar is gone: the count's enough to go on. The count done, it's back to as it comes, where they are, with what's in your hand, till you say *That's enough*. A counted stroke of the hairbrush or the wooden spoon carries as much as one of the paddle's (2.4 times a quick smack), so the count means much the same whichever role it is. If the role's implement isn't in their terms, it isn't fixed: it's an ordinary spanking across your knee, in the role's voice ("Across my knee. Right here, by the pass."), with the usual row of implements, and the role play sheet says so. The count it came to still stands. Its button ("The count: 18") opens once they're warm enough and past fighting it. There's no fade, and the count is given with whatever's in your hand, where they are. Every count in a role play, the free *Count them* included, is in character: they count with the role's address ("Nine, Officer."), not what they call you. The row of implements is there as in any spanking. The role's own implement is never the one they've gone off for the day.

  In the scene, they speak in character at the start, between and at the end ("Thirty! Thirty!", "I'll use a bookmark!"). Their real distress, and their word, they say as themselves.

- **Their favourite.** Every sub has a favourite role, there from the start and found out in play: they say so when it's picked ("Ooh. This one's my favourite."), or they ask for it in fun, in its own terms ("I've been driving terribly lately. Someone should pull me over."), and say yes, and it's that scene. Once you know, the role play sheet marks it. In it, they're cheekier, can take a little more (another 0.04 of tolerance), and get more out of it (fun and feeling for you), and may tell you after ("That one's my favourite. You know that, right?").

**Before it starts.** Asked, they say yes, cleanly and out of character, so it's clear they want it, whatever part they're about to play: "Ooh. Yes, let's." for a role play, their favourite with delight. Then you remind them of their colours, for in it ("Colours, remember. Yellow if anything's off, red if it's too much."), and they answer: "Green." Only then into character. If they're sour underneath, a role play gets no clean yes: their answer is the sour one, out of character (below), yours to call or carry on, and their green is flat ("…Green.").

**Into character and out of it.** A toast marks each ("Into the scene: A speeding ticket.", "Out of the scene."). Going into a role play, it says how they'll play it ("She'll play it stubborn."), so a sorry face or a sulky one reads as the part. After, you check in ("Back to us. How was that?"), and they answer as themselves. "You asked for it" and "because I want to" had no character to step out of, so there's no "back to us" and no toast: it's still a check-in, in their own words ("C’mere. You okay?", "C’mere. Got what you were after?"), and the answers don't mention a game or a scene ("That was a lot. More than I wanted."). They might say:
- it felt real ("That felt real. In a good way.");
- you listened ("Thanks for easing off when I said.");
- it was too much, only after red ("I said yellow. I needed you to hear it.");
- they're sour ("Whatever. Done.");
- they got the extra they wanted ("Worth it. You noticed.");
- or something in character about how it went ("Officer, I think you enjoyed that.").

**It's meant to feel real.** Made up or not, the consequence should land, and a sub in play generally wants that too. So past the edge of resistance (the distress bar's middle mark) isn't too much: it's where a scene lands, and they stay in character there ("I'll never be late again— never—"). Fond of you and wanting it, they can take a little more in play than in a correction: their tolerance is lifted by 0.04, plus up to 0.1 more with fondness, but not if they're sour.

**Their colours.** In play (a race's forfeit, a role play, "you asked for it", "because I want to"), they have a traffic light, shown beside the band, with *Colour?* to check in.
- **Warming up.** As in every spanking, over the first couple of dozen smacks. From the start, Steady and Firm are comfortable; once warm, up to Fast and Very hard. Implements come to hand as they warm (above). Over clothes, pace and strength are felt less. Now and then they've gone off an implement for the day, and that one never sits right.
- **Yellow.** Each smack over what's comfortable builds a strain, and enough of it and they call yellow, with why:
  - too fast ("Yellow— too quick. Give me a second between them?"), the pace (not how soon a stroke follows the last, a stroke at a time);
  - too hard ("Yellow— too hard, too soon.");
  - the implement ("Yellow. Can we go back to your hand?");
  - or, near their limit (1.75, short of the word's 2), too much ("Yellow. I need a breather.").

  It pauses there. A banner says what's wrong and what would put it right, with a button for it (*Slower*, *Lighter*, *Back to the hand*; *Soothe* or *That's enough* for too much). Put it right and they say green ("Green. Thank you.").
- **Red.** Carry on as you were for three smacks, or get a third yellow for the same thing, and it's red. It stops at once, as their word does, and nothing overrides it. Red is the only thing that makes a scene "more than a scene": comfort down, resentment up, a scene off the table for twelve hours ("Not yet. Last time was too much."), and they tell you so after.
- **Asking.** *Colour?* pauses it and asks. They say green ("Green. I'm good."), or yellow early, before it's built. A yellow given when asked doesn't count towards red.
- **On screen.** A line of guidance runs under the bar:
  - "Warm up first: steady and firm, then build.";
  - "Warming up: you can build a little now.";
  - "Warmed up: build as you like. The edge is the bar's middle mark.";
  - "Past the edge: this is where it feels real. Check in now and then.";
  - "Near her limit: ease off, soothe, or bring it to an end."

  There's none while they're counting.

In play, at the too-harsh bar, it's red, as they were reminded before it started, not their word: it stops at once just the same. In practice yellow and red come well before it. Their word is still theirs, as ever, and nothing overrides it. A correction has no colours: there it's their word alone.

**How they play it.** Cheeky, sorry or sulky, drawn from how playful they are and their urge to play, and from sourness for sulky. That's in character, and it's what they say.

**They can say no, and it isn't naughty:** still tender (cream or not: it eases sitting, not another spanking), or a spanking in the last three hours; a scene or forfeit in the last two; within a day of their word; guarded with you; sour (unless they're hoping a spanking would set them right); or low. Sulking, they won't. With something real still to answer for, they may wonder aloud: "Is this instead of the other thing? Because I'm not complaining."

**Real attitude isn't play.** Sour underneath (as for a forfeit, and a little more if they're defiant), it shows:
- In a count, as a forfeit's does: a dig with the count, or a mutter instead of one. After two, *That's attitude* is yours to call ("That's not play any more. That's attitude."), and their answer, as themselves ("Fine. Whatever."). Play no more: their colours go, the count and anything set are dropped, and it carries on there and then as a real correction, their word alone stopping it. It's settled as one: a breach of *No back-talk* if that's one of your rules, else *Play fair*, answered for by the whole spanking, with its verdict, follow-ups and aftercare.
- In a role play, it's their answer when you ask, in place of a yes, out of character ("Can we just get this over with?"): *Carry on*, or *That's real attitude*. Called there, before anything's started, it's the same breach, on the list, and the Correct sheet opens with it. Carried on, it shows in their count.

Let go by, they got away with it a little (defiance).

**What it does.**
- Maintenance: as a correction does, by its verdict, and a little attention. Harsh (or a third in a week), resentment, and less trust.
- You asked for it, because I want to, and the role plays: fun and attention, a little structure, and their feelings for you. You asked for it spends the urge to play entirely; the others, some of it. Because I want to is attention, and a little more trust and feeling for you.
- Past the edge without red: it felt real: a little more fun and feeling for you.
- Yellow called and put right, or a check-in: a little trust (comfort), up to twice.
- Red: comfort down, resentment up, they say so, and no scene for twelve hours.
- Their word: it stops, as ever, and a scene's off the table for a day.

A Shh or a count without "Chef" is the scene, not wanting more. If the app closes mid-scene, it's let go ("it was only play").

In the sandbox, the panel can have them ask for maintenance or for a spanking in fun.

### Their drawings
Each drawing is a record: what it's of, the part they weren't sure of, how good it is and how proud they are, and everything they say about it comes from that record ("It's the plant. I couldn't get the pot right."). They draw what's around them (the plant, the window, the telly) or what they imagine (a cat, some flowers, a house by the sea), never people: you're unseen. It's drawn on screen as they'd draw it: a hidden skill, from a little to a fair bit by the seed, rises with time spent drawing, so early ones wobble, the crayon misses the lines and leaves gaps, and later ones are steadier, shaded and signed. The part they weren't sure of is rubbed out and gone over.

How long a drawing takes isn't fixed. It's settled when they start it: the subject (the telly's quickest, about thirty-five minutes; a house by the sea the longest, about fifty-five), quicker the better they've got, and a little luck; about twenty-five minutes to an hour and a quarter in all. And each sitting goes at their mood: settled, they get on; low or restless, slower. What's done stays done: one not finished is carried on at the next sitting, theirs or with you, however short. Finished partway through a sitting, they carry on at it, touching it up, until the sitting's over; it's finished then, and what it comes out as is their skill by the end. At the end of a sitting they show you what they've drawn, however far it's got. Finished, they're proud of it or not (how good it is, give or take, and more so the more they want you and the more playful they are), and that's how they show it: "Is it any good?", or "Don't laugh."
- **On their own**: a sitting's half an hour to an hour. At the end of it they bring it to you: a chip, "A drawing to show you", for six hours (one at a time). A sitting cut short (you fed them, say) isn't brought, unless it got finished and they're proud of it. Tap them while they're at it and they show you how far it's got, and you can sit with them.
  - While one's waiting to be shown you, they don't start drawing again of their own accord; they pick something else till you've seen it, or the six hours are up. You can still suggest some drawing, or sit with them at it.
  - One finished that they never brought you (it lapsed, or they drew it up late) comes up when you tap them, shy of it: only the newest, and only for a day. Older ones are put away with the rest and don't come up again, so there's never a backlog to get through.
- **With you** (time together, from Play, the table, or tapping them while they draw): they draw, and you're with them, for as long as you choose. With you beside them, their skill comes on twice as fast. When the time's up, or you stop it, they hold it up there and then. If you leave, they carry on to the end of the sitting by themselves, and bring it to you then.

Not finished, you can praise it so far, or not now. Finished, what you can say:
- **Praise it**: it's praise, and a little more.
- **Thank them for it**: it's yours now; attention, and a little warmth.
- **Put it on the fridge**: the most of the three. The fridge holds four; full, you choose which comes down (the oldest first in the list, with when each went up), or leave it as it is. Tap the fridge to see what's on it, and take one down.
- **Not now**: they pout, and that's all. It isn't a breach, and they don't hold it against you.

The fridge's drawings show on its door in the room, each a scrap of paper with a magnet. What they remember of it (your praise, the fridge) comes back in Lately. In the sandbox, the panel finishes a drawing (proud of it or not) and sets their skill (rough, middling or good).

### Getting by on their own
Without you, they look after themselves a little, never as well as you would:
- **Something from the fridge** when they're hungry enough (fed under 0.3), which leaves a dish in the sink.
- **A wash** in the evening (from five) on a day they skipped it in the morning, if they need it (hygiene under half), likelier the tidier they are. Where there's a shower rule, they keep to that instead, or break it. A bath you give them counts as their wash for the day, so it keeps the shower rule too.
- **A nap** some afternoons when they're tired enough (rest under 0.35; it was a quarter), at a loose end (not busy, not with you, nothing owed to see to), between noon and three hours before bedtime, at most once a day: three-quarters of an hour to an hour and a quarter, on the bed. Once all that holds, it's likely within half an hour. Away mode holds the nap where it is. Run right down (rest under 0.05), they doze off wherever they are: two to three hours, by day, and that's the day's nap; in the evening, it's bed for the night. Poorly, they nap more readily (see "Being poorly"), and cuddled up they can doze off on you.
- **A talk raised** about the arrangement doesn't keep them from bed: busy at their usual time (a meal, say), they still go once they're free. Before, a sub who'd raised one and missed the moment stayed up all night.
- **Fun** from their own pastimes, as above.

Each draws on the pastimes' generator, so the rest of the day plays out as it would have. The morning shower, most days, is part of getting up, not the moment they wake: ten minutes or so after, or once the bed's made if they make it first (`washAt`). They go off through the wall to have it, and it's then, not at the shower rule's time, that the rule counts as kept. Asleep by the rule's time on a day they'd washed some other way, it still counts, but the summary doesn't say they had a shower in their sleep.

### Their schedule
Set in the creator (*{Their} day*) and changed later from *{Their} schedule*, below *{Their} terms* in About them. A sheet of the same fields, saved together once it's right (`World.editSchedule`, checked as a new one is).
- **Their day:** up at, breakfast, lunch, dinner, winding down from, and in bed by. In order through their day from when they're up, past midnight if it runs on: breakfast once they're up, then lunch, then dinner, winding down after dinner, and bed after that ("Breakfast comes once she's up, then lunch, then dinner, all before bed."; "Winding down comes after dinner, and before bed.").
- **Filled in** when not set (`World.dayDefaults`): breakfast half an hour after they're up, lunch at 12:30, dinner at 18:30, winding down an hour before bed; a day that doesn't fit those (up in the afternoon, say) has them spread through it the same way. A time not set yet follows when they're up, or bed, till it's set.
- **Your work,** if you work: from and till, and the days (weekdays to start). While you're at work, they're one of three: **out at work too** (below), **working from home** (below), or **at home** with their own day.
- **Looking over their week:** a day and a time, Sunday at 19:00 to start. Kept for the review (`docs/wellbeing-plan.md`, not built yet).
- **Older saves** (v6) have their day filled in from when they're up and in bed, and work out, as before.
- The mealtimes and winding down are what their pages go by (below); the review is for the calendar (`docs/wellbeing-plan.md`, not built yet).

### Pages
They always send these, from the phone on the wall by the door: never forgotten, never decided against. Each lands on the pager (About them), with a chip till it's answered where there's an answer to give, and each is a notification kind (below). With the app open, the pager goes off (a sound) and, at a loose end, they're at the phone.
- **Up:** as they get up ("Morning!"). Half an hour or more past their time, it's a late one ("Overslept. Sorry! Up now."). Answered (*Morning*, or *You overslept* when it's late), a hello back, a little attention, and a little structure. Left three hours, it lapses, and a little attention with it. Poorly, there's the cold instead.
- **Mealtime:** "Is it lunchtime?", a quarter of an hour after the time, when they're waiting on you (below). *Coming up* gives you twenty minutes more and opens Feed; *Make yourself something* and they get on with it.
- **Winding down:** at its time. The telly or the computer goes off (not if they're staying up past bedtime, or cuddled up, or in time together), and they pick up a book, on the sofa or in bed, or tidy round if there's mess about and they're the sort; then they page you ("Telly off. Book time."). Till bed, the telly and the computer aren't theirs to start, and nor is sneaking off with them.
- **Tuck me in:** as they get into bed for the night, while there's time to tuck them in.
- **Having my lunch:** while you're at work and they're home, as they sit down to eat ("Having my lunch: a cheese toastie."). Nothing to answer.
- **A routine:** up on time (late, half), your answer to it, and winding down at its time each settle them a little (structure), as the morning check-in did when it was a rule.
- **The check-in rule's gone.** The up page does its job. In older saves (v7) the rule is taken out, with anything broken under it, and their check-in pages on the pager are the morning's.

### Meals by who's home
At breakfast, lunch and dinner, who makes it depends on who's home (`mealtimes`, on a generator of its own so the rest of the day plays out as it would have):
- **You're home:** they wait for you to make it. A quarter of an hour on, they page you; half an hour on (or twenty minutes after *Coming up*), they make something of their own ("Got fed up waiting. Making pasta."). Feeding them, any time, is the meal.
- **You're at work and they're home** (working from home, or a day of their own): they make their own at the time, and page you that they're having it.
- **You're both out at work:** lunch is had at work; nothing at home.
- **Not at a mealtime:** asleep at breakfast, it's when they're up; ill, out, or having eaten in the last hour and a half, there's none; left three hours, it's dropped.
- **Hunger between meals** still sends them to the fridge, but only once they're really hungry, and hungrier still with a meal coming within the hour and a half.

### Night
Lights out means lights out: asleep for the night, there's nothing of theirs to see to. Tapped before their wake time, they stir and mumble ("Mm… go to sleep."), and the forehead kiss is still there to give.

Now and then, opening the app in the small hours (01:00 to 04:30), you find them awake in bed with their handheld game, the screen glowing under the covers. It's a handheld rather than a phone because they have no phone in the nineties. `World.nightOpen` decides as the app opens or comes back:
- **How often:** about one night in four that you look, decided once a night however often you look, and never within a fortnight of the last time.
- **When it can't happen:** not while napping, poorly, or waiting to be tucked in, and not in their first hour asleep.

Tap them or the chip ("A glow under their covers"):
- **The talk:** You: "What are you doing up?" They: "…What are *you* doing up?" You've your phone in your hand. *Fair point* or *I asked first* ("And you're on yours."), then screens off, both of you, and "Night."
- **Nothing to settle:** it isn't a breach and can't be corrected. It's remembered, and the next morning's page may be sheepish ("We were both terrible last night.").
- **Left alone:** they put it away themselves 20 to 45 minutes later. It costs them a little rest either way.

The sandbox has *Up at 2am* to try it.

### Intimacy
- **Under the Intimacy term only.** With it off, none of this exists. Never shown or described: a fade to black, and what comes after. Never tied to discipline, and their word stops anything.
- **Bids:** theirs in a cuddle (wanting more full a minute to three, with drive) or at tuck-in (now and then, with drive); yours in a cuddle (*Come to bed?*) or at tuck-in (*Stay with {them}*). Either of you can say not now: yours costs nothing, theirs a small pout. Not when they're tired, poorly, not close to you, waiting on aftercare, or busy.
- **The fade:** by day, an afternoon in bed (45 minutes, the bed left unmade, then up or a doze); by night, tucked in after. It tops up attention and warms them a little; tiring, it costs a fifth of their rest.
- **Drive,** hidden: builds through the day, with their drive trait and what they've come to expect; each time spends a quarter. With drive left, they may ask to go again. Full and unmet a day: their feelings dip a little, and it pushes them to act up (in fun if they're fond of you; a sulk if you just said no). Both end the next time.
- See docs/intimacy-plan.md for the numbers.

### They care back
- **Now and then, answering a page,** they ask about you: at the up page, "Did you sleep all right?"; at a mealtime, "Have you eaten?"
  - **Yes** (*Like a log*, *Yes, I have*) makes them smile.
  - **No** (*Not really*, *Not yet*) gets "Go and have something. I'll wait.", or an early night for you too.
- **About a third of the time,** never more than once in eight hours, and not while they're sulking. No score, no streak for you.
- **The You page** has "{They} ask about you", on to start; off, they never do.

### Doing it together
- **Play → Doing it together:** real things done side by side, on the same timer as time together, with the app kept open. Whether you joined in for real is never checked; what you get is their thanks.
  - **Tidy up:** ten minutes. The floor clears thing by thing as you go, or the washing-up if the floor's clear. It counts as their chore, done with you. If there's nothing to tidy, it says so.
  - **At the desk:** their own things (letters, forms, a course). 25 minutes, or two blocks of 25 with a five-minute break between; the bar says *Break: stretch your legs*. It gives steadiness and your company, not play, and there's no "five more minutes".
  - **Wind down:** in their winding-down time, or the last hour before bed. Read together (the usual reading timer) or a cuddle on the sofa.
  - **A walk:** you both go out for half an hour and the room's empty. Close the app and go; nothing checks it. When you're back they're refreshed (fun, attention, a little steadiness). Not after dark (an hour or less before bed), and not when they're worn out.
- **Leaving early** gives that share of it and isn't naughty, as with any time together. Sulking, they say no.

### The calendar
- **On the fridge's top door**, a calendar with this week: a dot a day for the rows with most on them. Her drawings go on the bottom door.
- **Tapped, the week in full:** up on time, to bed on time (when there's no bedtime rule; with one, the rule's row says it), each house rule, and the rules everyone has, such as owning up, in a week they come up. The days run Monday to Sunday.
- **Each day is marked:** kept, late, broken (still to answer for), owned up to, a spanking owed, dealt with, let go, let slide, or poorly. Where a day has more than one, the worst shows.
- **Only what you know of:** a breach you haven't found doesn't show. One you've found shows as it stands now, so answering it changes the day from broken to dealt with.
- **Twelve weeks are kept,** with *Week before* and *Week after* to look back. An older save is filled in from the breaches and rules kept it remembers.

### The review
- **On the review day, at its time** (their schedule), awake, home and well, they ask "How was our week?" A chip says so, and the calendar offers *Look over the week together*. It keeps for six hours, then lapses, which hurts a little: you didn't come. It's a notification too ("Looking over the week"). Not in their first few days.
- **The last seven days are graded** on what wasn't answered for. Anything dealt with, let go or owed a spanking doesn't count against them again. Breaks and things let slide count fully; owning up and lateness count half.
  - **Good** (one thing open at most, and few lapses): *Praise*, *Praise, and a treat*, or *A nod*. Their pride, attention and steadiness.
  - **Mixed:** *Talk it over*, light *Maintenance*, or *Leave it there*.
  - **Poor** (five or more open, or a third of the week lapsed): *Maintenance*, firmer the more that was left open; *Talk it over*; or *Leave it there*, which costs, as letting things slide does.
- **Maintenance from the review** answers for the week. Its open breaches are settled as dealt with by it, and what slid is marked looked over. A spanking lately softens how firm it is. More than twice in seven days is still harsh, so then it isn't offered.
- **After two poor weeks** they expect it at a poor review ("I know it's been a bad week…"). A talk instead leaves them relieved but a little unsettled.
- **Mid-week, a pattern:** one row missed three times in the last seven days, or three things left open in two days. The calendar then offers *Talk about it* or *Maintenance, now*. Maintenance now counts as the week's, and the review won't offer it again.

### Habits
Three house rules for looking after themselves: water, a proper lunch, and no screens in bed. Each is a rule like any other: off unless you set it, broken out of sight, and given away by what's left lying about.

**Water** takes cleanliness's place among what you see. Cleanliness is still there under the hood, for the shower rule and for colds, but it's off the bar of needs, which now shows five.
- **Hidden:** how well they're keeping up (`S.water.h`) has no meter. It falls while they're awake (more slowly at work, hardly at all asleep), and they sip from their bottle when they think to: more the more mindful they are, more once they're thirsty, more if they mean to keep a rule that day, and more once you've reminded them. An empty bottle gets refilled.
- **The bottle** stands on the table while they're home, full, half or empty. Tap it to see how it's going.
- **Short of water:** under the headache line they're a little more tired and a little brattier, and "A headache." shows in their thoughts.
- **The rule** ("Drink water through the day") is checked at lunch and at dinner: a bottle by lunch, two by dinner, near enough. Short, it's broken. Usually the untouched bottle is the evidence; sometimes they pour it away first. The first day is taken as on track, so a new sub isn't held to water they'd no chance to drink.
- **Proud of it:** the second bottle done, they sometimes page you ("Second bottle done!"), the needier the likelier. *Well done* means a lot more than *Good*.
- **Feed** has *Water*: a glass, gulped down gratefully if they needed it.
- **Talk**, once a day from eleven: "Have you been drinking water?" With the rule broken today and not yet known, they own up or fib, by how honest they are. A fib the bottle then shows up is a lie. With nothing to hide, it's the truth, and if they're short you can tell them to drink some now.

**A proper lunch** only matters with the rule; without it, lunch is whatever they'd make.
- **You home:** they wait and page you as for any meal. Left unanswered, they make their own at half an hour, and if it's crisps and a biscuit it breaks the rule but counts for less: they paged you ("I paged you… so it’s crisps."), and a correction for it is lighter.
- **You at work, them home:** a proper lunch or crisps, as the rule decides. Crisps leave the empty packet on the table. A proper one sometimes earns a proud page ("Made a proper lunch! Soup.").
- **Both out at work:** had at work. If it was crisps from the machine, they come home starving, and most often the open biscuits on the table give it away.
- **Talk:** "What did you have for lunch?", once a day after lunch. Owning up, fibbing and the truth work as for water.

**No screens in bed** covers getting into bed until you tuck them in, and no later (2am is Night's).
- **On it or not:** once they're in bed waiting for you, they're on their handheld under the covers or not, as the rule decides (without the rule, now and then, the more playful the likelier). The glow shows in the room.
- **Tucked in:** the glow gives them away. With the rule, that's it broken in front of you ("What’s that glow under the covers?" … "What handheld?"); without, they just switch it off.
- **Asleep before you come:** with the rule, it's broken out of sight. In the morning the handheld's on the pillow, switched on and flat, unless they put it away first.

The sandbox has *Thirsty* and *Handheld in bed* to try them.

### Working from home
While you're at work, at the desk with the computer on, the screen pale, till you're both done ("Right. Work."; "Done for the day!"). The status line says "Working till 17:00", and Feed, Care, Play and Correct say it'll keep till they're done. Their rules come due as on any day at home; hungry, they have a quick bite at the desk; a wash or a chore can be fitted round it. They miss you more slowly (attention at about a third of the rate), get bored at half the rate, and a working day is a routine of its own (structure at 0.7), but lunch is theirs to make. Thoughts at the desk: busy with work, a tricky bit, getting through it, a long afternoon of it.

### Out at work
If you set it, they work as you do: out on the days you give, from and till the times you give. Work starts once they're up, and finishes an hour or more before their bedtime. They're home the day you meet, having taken it off.
- **Going and coming home.** At the time, they stop what they're at, say so ("Right. Work. See you later."), walk to the front door and out of it. When the day's over they come back in at it, with a word ("Home. What a day."). While they're out the status line says "At work till 17:00", and opening the app shows the room empty.
- **Nothing happens at home** while they're out: no mess, no meals of their own, no rules kept or broken, no bratting, no owning up, and the plant's no thirstier. Feed, Care, Play and Correct, the chips and a chore asked for all say it'll keep till they're home. A chore you do yourself still gets done.
- **Their needs** drain slower: attention at about a third of the rate it does left at home, fun at half; hunger at 0.4 (there's lunch there), structure at 0.7 (a working day is a routine of its own).
- **Rules that come due while they're out** (a chore by noon, say) are seen to when they're home, as kept or broken then. Their up page goes before they leave.
- **Asked how their day's been,** work comes first ("I went to work").

### Chores
There's no chores menu. You see to them by tapping things in the room, and what you find there can be a rule broken. Left to themselves, they keep up after a fashion, on a generator of their own (so the rest of the day plays out as it would have):
- **The bed** is unmade when they get up. With the bed rule (on by default), it's made within half an hour, or it isn't: left, or the duvet thrown over it, which isn't made either, and either is evidence. Without the rule, they make it as tidy as they are. When, as they get up, is how they are (`planBed`): meaning to keep the rule, a tidy, mindful sub makes it in five or ten minutes and a careless one nearer the half hour; meaning to let it go, it's left till the half hour's up. Without the rule, the tidy sort make it in five or ten minutes, the untidy (if at all) after three quarters of an hour. Made early, it's done before the shower; later, after it. And with the rule, it's first thing (`bedFirst`): meaning to keep it, they don't sit down to the telly, a game, a book or anything else of their own till the bed's made; not meaning to, they might, and that's the rule broken. In front of you, they're caught at it ("Caught: Robin has the telly on, and the bed's not made"), with a sheepish line by their style, and it's on the list as the telly on before the bed was made. Out of your sight, it's caught if you're back while they're still at it and the bed's still not made; if not, it's the half hour's to find, as ever. Once a morning: caught, the half hour's up and the unmade bed isn't counted again. A pastime you suggest isn't theirs to answer for. Tap an unmade bed once the half hour's up and, with the rule, you've found the breach (it goes on the tally); then a word with them, and you can tell them to make it properly. You don't make it for them.
- **The washing-up** is a dish in the sink for every meal, yours or theirs, up to twelve. They wash up as they go, when they're free (not at something of their own), as tidy as they are: the tidy sort soon after a meal, the untidy letting a few pile up. With the washing-up rule (off by default; its time is yours), its time is when it's judged, not when it's done (see "Keeping on top of it"). Tap the sink: how many, and remind them of the rule (it can't slip their mind today), tell them to wash up now, or help.
- **The mess** builds up as it always has, and they tidy it as it gets to them: the tidy sort before it shows, the untidy once it's well on its way. Tap it: help them tidy (what tidying with them always was, care) or tell them to. The tidy rule is still there, off by default, and works as the washing-up rule does.
- **The plant** dries out over three days, then droops, yellows and dies over about four more. They water it as the soil dries (the tidy before it's properly dry), as tidy as they are and far more as settled (structure, squared), more as it flags, and more for a week after you've reminded them. So a dead plant means things have gone slack: kept to the rules, even an untidy sub rarely lets it die; with structure gone, even a tidy one might. Tap it for how it's doing; ask them about it (they own up, or say they watered it, and the soil says otherwise: press them, and it's a lie; let it go, and it worked), remind them to keep it watered, or water it yourself if it's near dying. Or tell them to water it now: there's no half of watering a plant, so they do it, say later, bargain, or refuse, as with any chore, and said later and not done in the half hour, the dry soil is the evidence of a thing you asked. A dead plant can be replaced a day on. Without a rule, a dead plant isn't a breach by itself, but it says things have gone slack; and if you reminded them and they let it go dry again a day or more after, that's a thing you asked of them, not done.
  - **With a rule** (*Keep the plant watered*, off by default): as the soil gets dry (under 0.4), whether they mean to see to it this time is settled, once, as any rule's chance is. Meaning to, they water it well before it's bone dry, and that's the rule kept. Not, and it goes bone dry: that's the rule broken, once, till it's watered again, and the soil and the drooping leaves are the evidence.

**Keeping on top of it.** They used to leave the washing-up and the mess for a rule's time, and do it then or not, so a sub who'd keep to it looked as untidy all day as one who wouldn't. Now, each time the washing-up or tidy rule comes round, how they feel about it then (the same chance they'd have had then of breaking it) sets how they go about it till the next time. Meaning to keep it, they keep on top of it twice as readily as their tidiness alone would, and by its time there's nothing to judge: it's kept. Not, they leave it, and you can see it pile up, and at its time it's broken, as before. The first time, or once you've reminded them, they make up their minds there and then (reminded, it can't slip their mind). They leave alone what's the proof of a rule broken and not yet settled, and what you've told them to do (that's theirs to do as asked). Over twelve runs of each style, brat pressure, breaches and corrections came out as before (0.24 against 0.25; 16–19 breaches a run).

Told to do one now, they answer by their style and mood:
- **They do it.**
- **With attitude**: done, with back-talk, which breaks the manners rule if there is one (mostly *Argues*).
- **In a minute** (mostly *Drifts*; tired, bored): it's on their list, and done in the half hour, or not, and what's left is the evidence.
- **Half of it**, said to be done (mostly *Manages it*): the mess shoved about, half the washing-up, the duvet thrown over. What's left is the evidence.
- **For something** (*Bargains*): a game with you of what they like. Agree, and they do it, and it's owed: play that with them within six hours and it's kept; don't, and they remember it, and hold it against you a little. Refuse the deal, and they answer again, without one.
- **Not at all**, to your face (mostly *Argues*; defiant, or past bratting): it's bratting, and it breaks the rule there and then. Firmness, and they go and do it.

All of it answers to a rule always in force, like telling the truth: **When you're asked, you do it**. A save from before the chores (version 3) opens with the sink a count, the bed made, a fresh plant, and nothing asked of them.

In the room, a chore is done where it's done. Told (or helped) to make the bed or water the plant, they walk over, and it shows as it was till they've got there and seen to it. Tidying with you, the screen goes to black and comes back on a tidy room, the two of them on the rug. Said later, refused, or talked out of it, nothing changes in the room.

**What's for breakfast.** Meals come in three kinds, by the time of day: breakfast (five till eleven), something light (lunch, and late in the evening), and a proper meal (half past four till nine). They have a favourite of each, found out one at a time, and *What you know* lists all three. Feed → Meal opens on the kind for the time of day, with the other two a tab away. Each dish says how filling it is (light, filling or hearty) and whether it's good for them or comfort food, and their favourite is starred once you know it. Breakfast in the evening is fine; they might remark on it.
- **How filling.** Every dish has its own measure: toast and jam or yoghurt meets less of their hunger than porridge, porridge less than pancakes, pancakes less than a fry-up. A roast dinner is the most filling of all. Fairly full already, they'll turn down a heavy one and ask for something lighter.
- **How long.** Every dish has its own time to eat, and their own meals their own time at the hob: a sandwich is four minutes to make, a curry forty. Hungry, they won't start on anything that's an hour at the hob, so a stew or a roast is only ever one you make. With work due, they make the quickest thing there is and eat it on the go.
- **What it does for them**, lightly. Food that's good for them (porridge, a salad, soup, a stir-fry, a stew) keeps them well: it takes a little off the day's run-down hours, so a cold is a little less likely. Comfort food (a bacon sandwich, a fry-up, a cheese toastie, pizza) is a treat, a little fun each time; a run of it leaves them more run down. A hearty meal leaves them a little sleepy. They never lecture: after a run of comfort food, they might say they could do with something green.
- **Their own.** Hungry, they make what suits the time of day, quicker things when they're tired, and their favourite of that kind four times in ten. If you're there when they make their favourite, they say so, and now you know it. Poorly, it's soup.
- Older saves keep their one favourite as the favourite of its kind (a curry, say, as their favourite proper meal), and what you'd found out of it; the other two are picked for them.

**How long things take.** A meal, the washing-up and tidying take as long as they would, and play out that long:
- **A meal** you give them takes as long as that dish takes to eat (8 minutes for toast, 25 for a roast dinner; see "What's for breakfast"), sat at the table (the telly on, if they put it on against the rule); one they make themselves takes longer: to the fridge first, then the dish's time at the hob (a pan on, steam rising; the status line says *Cooking*, and tapping them says what), then its time to eat at the table, like one of yours. With work due before they'd have eaten, they grab something quick instead. The plate goes in the sink when they've finished. Poorly, or up late, it's eaten where they are, as before.
- **The washing-up** is two minutes a dish, at the sink, the pile going down a plate at a time.
- **Tidying** is a minute and a half for each thing lying about (up to eight): they go round them nearest first, pick each up, and take it where it goes (a shirt to the bed, a sock to the wash, a book to the shelf, a mug, the paper and the crisps to the kitchen).
- While they're at it, nothing else can be started: no talk, care, play or correction, and tapping them or a chore says what they're at and how long it'll be. It isn't interrupted. The status line says what it is, with the minutes left.
- **Their own chore, and a rule's time.** Meaning to keep the washing-up or tidy rule, they start in time to be done by it, give or take (the conscientious with time to spare, the careless cutting it fine). If the rule's time comes while they're still at it, they choose: carry on and go over (done, but late: a breach, lighter than not doing it at all, seen if you're there), or stop where they are and leave the rest (a breach, and what's left is the proof). Kept from starting by something else, it's seen to once they're free, and it's kept.
- **Told to do it.** Told to wash up or tidy, they get on with it there and then, and it takes as long as it takes; said to be done by half, it's half the time, and half's left. If it takes them past bedtime, it isn't a breach: they go straight to bed when they've finished, and as you tuck them in, you tell them it doesn't count against them.

### Talking it over: their day, and anything to tell you
Tap them when they're free (or reading) and it's been three hours since you last asked, and you choose: **How's your day been?** or **Just a chat** (as before). Either is talk, and attention.
- **What they've done.** A run-through from the day itself, since they got up: washed (a shower, a wash, or the bath you ran them), the chores they did (or did with you), the meals you made them or what they got from the fridge, a game with you, what they did with their own time, a nap. Only what's true and to their credit: what they've let slip isn't in it.
- **Anything they need to tell you.** You ask, and each thing you haven't found out gets one chance of being owned up to. It's likelier than owning up unprompted: a trusting sub about 70% of the time against about 25% in an hour in the same room; a wary one about 15% against almost never. Owned up when asked, it's on the list, a little less serious (0.3, against 0.5 for owning up unprompted; let go, it costs what owning up unprompted does), and they trust you a little more for hearing it. Said there was nothing, it stays said: asked again later in the day, they won't change their story. If evidence then proves it, that's a lie as well ("Tell the truth", the most serious rule). If it's never found, the lie worked: they remember it, and they're a little slyer.
- **Still to do.** A rule yet to come due today (the room by its time, the washing-up, a shower), something they said they'd do, the bed, a thirsty plant, with the time as they'd say it ("by half seven"). Tell them to do one now (a chore like any, the shower included, answered as chores are: a shower can't be half had, so that's "in a minute"), or **make sure you do**: reminded of a rule today, they can't forget it, only choose not to; reminded of a shower, they can still have one just in time.

**At bedtime**, once you've tucked them in: **Anything to tell me about today?**, or just goodnight. It's the likeliest time for them to own up (a trusting sub about 80%, over 90% with a week of nights tucked in; a wary one about 20%, a third with the week). Something they said nothing about earlier can come out then, at half the chance, and it isn't held against them as a lie. What they own up to waits on the list for the morning.

### Talking it through: when they're upset with you
Upset with you (resentment over 0.35) for a full day, and awake, in, and not in a scene or cuddled up, the Talk menu leads with **Talk it through** (their sheet says so too, under *Between you*). It's not a blanket apology: you ask first, and say sorry for what they tell you.
- **You ask.** "I can tell you're upset. Can you tell me why?" Guarded (trust under 0.45, or resentment over 0.6), it's "…It's nothing. I'm fine." first, and you ask again, gently ("It isn't nothing. I'm not cross; I want to know.").
- **They tell you** the thing that weighs most of what they're holding against you from the last week, by how much each counts and how fresh it is: a promise you broke (most), a consequence for nothing ("That spanking. You didn't even ask me first."), needing their word, one too harsh, a red, being left on their own through a cold, a deal you went back on, a sulk you shut down or left them in, a "later" that never came. With none of those, and you've not been around (attention under 0.35), it's that ("You're around, but you're not with me."); with nothing at all, they can't say ("Something's not right, and I don't know what.").
- **You say sorry for that, and promise to do better** at it, in so many words ("From now on, if I'm not sure, I'll ask before I do anything. I promise."). When they can't say, you thank them for telling you that much, and there's nothing to promise.
- **What it does.** Trust, +0.04 (+0.02 when they couldn't say; half again while an earlier promise still stands), and a little attention. And the grudge starts to mend: down a quarter a day (0.35 to 0.1 in a day; their usual slow fade is folded into it), till it reaches 0.1. Anything that adds to it while it's mending (another consequence they think unfair, a deal broken, a sulk shut down) ends the mend there. The last 0.1 is yours to see off with everything else that eases it (below). Their sheet says it's easing. Once asked, it's another full day before it comes up again.
- **The promise runs a week.** The same again in it (another consequence for nothing, another cold left alone, attention right down for the lonely), and it's broken: trust −0.05, resentment +0.04, a little of their feelings, and they say so ("You promised. You said you'd do better."). It's what they bring up the next time, and you promise the same again. Kept to the end of the week, trust +0.02. Their sheet shows the promise and the days left.
- The sandbox's clean slate forgets broken promises, the promise standing and the mend.

### Owning a mistake, checking in, and their choice
More in Talk, each in its own window; tapping them opens the menu while any is open.
- **I got that wrong.** For an hour after a correction they thought unfair or too harsh (the verdict says which), the menu leads with it. You say so ("That wasn't fair of me. I got it wrong, and I'm sorry."); it takes back three-quarters of the grudge that correction added, and some of the trust it cost (each is remembered with it), and it's never what they bring up talking it through, nor what breaks a promise after.
- **How are you feeling about yesterday?** The day after impact play (a spanking, a scene, forfeit swats: a day counting from five in the morning, so last night's isn't "yesterday" till they've slept on it; or *the other day*, a day later), you ask. It's trust for asking, whatever they say, and they tell you how it sits now: fine, or good in fun (+0.02 trust, the grudge −0.02 to −0.04); a lot, or their word or red used (more for asking: up to +0.03 trust, −0.05 grudge); owned at the time, and that helped; still tender, they say so, and you're pointed to the cream. Unfair, or too harsh, and not owned, they say so, and you choose: **I got that wrong** (two-fifths of what it added back, as they've carried it a night) or **I stand by it** (said kindly; nothing more). Once asked, it covers everything up to then.
- **What would you like to do?** Once a day (twenty hours apart), up and free, not poorly or sulking: they choose something from Play (their favourite three times as often, and you learn it), and you do it there and then (time together, or the game). Trust +0.02 for asking; after a strict week (four corrections in seven days, a spanking counting two, a warning none), the grudge −0.04 too. Grounded, they don't pick the telly or video games.
- **Keeping your word.** A deal kept (playing what you owed, in time): trust +0.015, the grudge −0.02. A "later" you came back to: trust +0.01, the grudge −0.015. A promise kept its week: the grudge −0.02 as well as the trust.

### Bedtime, waking them, and being poorly
- **Turning in.** At their own bedtime, or, with the bedtime rule, a little before its time (five to thirty minutes, the more mindful and tidy the sooner), whichever's earlier; worn right out (rest under 0.15), up to two hours sooner. With the rule, whether they mean to keep it is decided as they'd turn in: meaning to, they go; not, they carry on with whatever they're at, and its time (and its grace) finds them still up: a breach, and up a good while longer, at something of their own (never on the bed). They used to go at the rule's time and its grace, to the minute.
- **Still up, late.** Away mode stops the clock, so back after their bedtime, they'd missed the moment they turn in and stayed up till they dropped. The same could happen kept busy past it (the corner till late, say). Now, still up and at a loose end past the later of their own time and the rule's, before six in the morning (or their time up, if that's sooner), they turn in there and then, sulking or not, and wait to be tucked in. It's no one's fault, so no rule is kept or broken; but meaning to stay up, it's decided then, as at the rule's time. Not waiting on aftercare, at a game with you or in time together. The day you met, they have a couple of hours first, whatever the hour.
- **An early night, as a consequence.** One or two hours before their bedtime (the rule's, or their own). Its time still to come, you say when ("Early night for you. Bed at 22:00."), they take it or refuse it as any consequence, and they turn in at that time. Its time already past, it's bed, now ("Early night for you, and it's already past it. Bed, now."), answered as being told to go to bed is: they go, or go with attitude (the manners rule, if there is one); "five more minutes", and they go in a few, or now if you say so; or they refuse to your face, which is bratting, and the told rule broken. Either way, its aftercare is the next morning.
- **An early night, kindly.** Worn out (rest under 0.3) in the evening, from six till they'd turn in, Care has *Early night* (and tapping the made bed offers it too, asking first, *Suggest an early night* or *Leave it*, since a tap on the bed is easily a slip). It's a kindness, not a consequence: nothing goes on the list, there's no aftercare, and going before the rule's time keeps the bedtime rule. Mostly they're glad of it and go now; at something of their own, they may ask to finish it first (ten minutes or so) and then go by themselves; sulking, they go, without good grace, and it does nothing for how they feel about you. Then it's bed as any night: the lamp off, and yours to tuck them in.
- **Asleep, the chips wait.** While they're asleep, for the night or a nap, the chips about them (a drawing to show you, bratting, a request, something found, things to answer for, praise, a talk) are hidden; only tucking them in shows. It all keeps, and shows again when they're up. The badge on Correct still counts what's to answer for.
- **Tucked in.** For the first three quarters of an hour in bed for the night they're awake, lamp on, waiting to be tucked in (a chip says so, and the bed's tappable). Tucking them in puts the book down and the lamp off (or, sitting with them while they read, leaves both for the book), after you've asked if there's anything they want to tell you about today, if you do: attention (0.1), a little structure (a routine), a little comfort, and they sleep soundly, up at their usual time rather than after it. Nights running are counted. Left untucked, a little attention goes (0.03) and the count starts again.
- **Sent to bed.** Up past their bedtime, tap the bed and you tell them to go. They answer as they would a chore (see "Chores"): they go, or go with back-talk (your manners rule broken); "five more minutes", which is a quarter of an hour at most, then bed (there's no half of going to bed, and no deal to be had, so those are "five more minutes" too); or, naughty enough, they refuse to your face. That's bratting, and the rule on doing as they're told broken: firmness sends them. Sulking, they won't, as with a chore: answer the sulk first. A good sub (no defiance, some submission and compliance) never refused in forty tries. Of forty defiant ones (defiance 0.9, no compliance) at half eleven, sixteen were sulking; of the rest, seven refused, seven went with back-talk, seven asked for five more minutes, and three just went. Gone, they're there to be tucked in as usual. Staying up was already a breach of the bedtime rule, and still is.
- **Waking them.** From their usual time up, a sub still asleep can be woken by tapping the bed. Before it, the bed tells you when they're usually up. A nap's let be. Woken, they're a little groggy if they're short of sleep, and it's remembered.
- **Why they sleep in.** Two things can keep them in bed past their time: going to bed worn out (rest under 0.4), which adds up to an hour; and, before this, dropping off in the day, which put them down for the night and so kept them till the next morning. Dropping off in the day is now a doze of two to three hours. Away mode also woke them at the schedule's time rather than the check-in; it now uses the check-in.
- **A cold.** Every hour they spend run down (grubby, worn out, or, half as much, hungry) adds to the chance of waking with a cold; there's a small chance anyway. Cared for, it's about one in two months; neglected, about one a week. Poorly, they stay in bed, sitting up, tissues on the bedside table, for a day and a half to two days. The rules wait, bratting waits, and anything they have to answer for keeps till they're better; you can't correct them, and they're not up to a bath, a game or a chore. A meal is soup. Soup, a cuddle, keeping them company, the cream, tidying round them, or tucking them in, an hour apart, each bring the end three hours nearer (never under eighteen hours in all).
- **The bottom row, poorly.** *Feed* reads *Soup* and brings it straight away; *Care* reads *Cuddle* and starts one straight away; *Play* is *Keep them company*; *Correct* is gone till they're better. Soup that would fill more than they're missing (a bowl's 0.35 of fed), they turn down, gratefully ("I couldn't manage a whole bowl yet. Maybe in a bit?"), and it isn't looking after them. There's no bath or praise while they're poorly, and no lap for cream: getting them out of bed for it would be unkind, so it's done on the bed (below). Said you'd bring the cream soon, a *Cream* button waits where *Correct* was.
- **Going to them.** Tapping them, poorly, opens a talk of its own (no marks check, no day talk), with a line from them first, by how looked after they feel: sorry for themselves when they've been left to it (little care, long since, short of attention: "I'm dying. Slowly. All by myself."), grotty in between ("Bunged up and fed up. Hi."), pampered when it's been plenty and lately, or you're cuddled up with them ("If I have to be ill, this is the way to do it."). Asking to get up, or for the telly or a book, already, that comes first. Then:
  - *Mind if I watch too?* or *Mind if I sit with you?*, while they're at the telly or a book (and you're not already with them, or cuddled up): they'd love that ("Yes! Budge up. How long have we got?"), and it's the focus timer, keeping them company.
  - *Fancy the telly?* or *Fancy a read?*, if it's there: suggested, as from the room, and sometimes they ask you to stay and watch, or sit with them (more often the shorter of attention they are). *Not just now* costs nothing.
  - *Want the telly round?* or *Would you like a book?*, if it isn't: asked like that, they say yes, and it's as good as their asking: brought, taken up there and then, and perhaps *Stay and watch with me?*. Grounded, they remind you ("I'd love that. …I'm grounded, though."): *Not any more*, *Not today*, or *Best leave it*, which they take, with no grudge.
  - *Up for a cuddle?*: the cuddle in bed, below.
  - *Let me feel your forehead*: how hot they are says roughly how long they've got of it (`World.illFeel`): burning up with more than twenty hours left ("Still hot. Another day of it, at least."), warm with ten to twenty, cooler with four to ten ("Cooler. You're on the mend."), hardly warm at all under four. A little attention (+0.02), once in half an hour.
  - *Up to the sofa?*, on the mend (below).
  - *Anything you want?*, once every hour and a half: what they'd most like, in this order. The cream, if they're sore; soup, if they're hungry enough for a bowl; a hot drink, lemon and honey, three hours on from the last (*Coming up*: attention +0.04, fed +0.03, a little comfort, and it's looking after them; the mug's left on the bedside table); a book, with none by the bed; the telly, if it isn't round and they're not grounded; a cuddle, short of attention; or nothing but you ("Nothing. You're here. That's enough."), which is a little attention itself. Each has a yes (soup's made, the cuddle starts, the telly or book's brought, as offered) or *In a bit*.
  - The cream: *Now*, on the bed (they roll onto their front; the duvet's turned back to their knees, and there's nothing on below but their underwear, which is all that comes down; js/ui/check.js, position *bed*), and it's looking after them; or *Soon, I promise*, and a *Cream* button takes *Correct*'s place in the bottom row for two hours. Brought in time, they're glad you did as you said (comfort +0.01); let the two hours go by, and they're a little let down ("You said you'd bring the cream."; comfort −0.01, attention −0.03), unless they'd fallen asleep. No longer sore, or better, and nothing's owed.
  - *Rest up*: you leave them to it.
- **On the mend.** The last eight hours of a cold, they're restless: bored of the bed, sure they're better ("If I look at this ceiling much longer I'll scream. I feel better, honest."), and they ask to get up to the sofa (a chip, twenty minutes on, then about 0.7 an hour): *Up you get*, or *A bit longer in bed* (a little fun lost; they'll ask again later). Or offer it from the talk; any sooner, they're not up to it ("Not yet. I'd only have to come back."). Up (`World.illUp`), they're on the sofa under a blanket, the telly back on its unit and watched from there, a book read there; it's looking after them, a little fun and attention, and the status line says *Poorly, on the sofa*. The tissues stop piling up by an empty bed. A nap takes them back to bed.
- **Naps.** Poorly, they doze off in the day (`World.illNapNow`): about 0.22 an hour, nearly twice that in front of the telly, twice in a cuddle, more the more tired they are; from nine in the morning, not in the two hours before bed, and not within an hour and a half of taking something up or waking. Thirty to ninety minutes, the status line *Poorly, dozing*. At the telly, it's left on: tap it to switch it off quietly, and let them sleep.
- **Cleared quietly, the telly and the mug as well.** The telly left on as they dozed off, and the mug once they've drunk it (twenty minutes; before that, they're still drinking it), clear like the tissues, and they notice in the same way.
- **Remembered.** Better, two to five days on, at a quiet moment with you (idle, not sulking), they bring it up (`World.remembered`): looked after, what they liked best of it ("Do you know what I liked, when I had that cold? All that soup. I never said."; comfort +0.01), by whatever you did most: the soup, the cuddles, the hot drinks, the cream, clearing up, the telly or books brought, letting them up, sitting with them, tucking them in, the chats; left to it, that it was lonely ("That cold was lonely. I'm not having a go. I just wanted you to know."). Either way it's a memory. The sandbox can bring the mend on.
- **Tissues, and tidying round them.** Poorly and awake in bed, the used tissues pile up by the bed, a little over one an hour, up to eight on the floor round the bedside table, by the box. Tap them and you clear them away yourself, leaving the box: nothing's said, no talk. Poorly, the mess and the washing-up are the same: tapped, you do them, quietly, rather than ask. They notice, three to twenty minutes on (or when they're next awake): a word of thanks ("You cleared my tissues. You didn't have to do that."), a little warmth (comfort +0.015, attention +0.03), and it counts as looking after them. Tissues still there once they're better clear the same way, or go when they next tidy.
- **A cuddle in bed.** No scene and nothing to do: you're cuddled up with them while the app's open, the screen kept on and the room dimmed, with a bar counting the time. It's looking after them when it starts, and again each hour it goes on; while it lasts, attention (0.3 an hour) and a little fun. *I need to get on* ends it kindly: a cuddle's care, given, and they let you go glad of it. Closing the app (or away for more than a moment, or Away) ends it there, without that. They doze off in your arms if they fall asleep, and it's over when they're better. No time together at the telly or a book till it's done.
- **Passing the time in bed.** Poorly, they read or watch the telly from bed (once it's there: see below), picking something up again soon after putting the last thing down (grounded, it's only a book). The status line says *Poorly, reading in bed* or *Poorly, watching TV in bed*, and the screen glows across the room. It keeps boredom off as any pastime does, so a cold no longer leaves them bored stiff: left to themselves through a day of it, fun goes from 0.6 to about 0.45, where before it ran out by evening. Lying there at nothing, they get bored no faster than any other time. These pastimes draw on the cold's own generator, so what they'd have taken up once they're better is as it would have been.
- **The telly and a book, seen to.** The telly faces the sofa, so from bed they can't see it till it's brought round to the foot of the bed, onto a stool, facing them; and they can only read with a book by the bed. Till then, there's nothing to pass the time, and they ask you (a chip, as any request, and while you're keeping them company or cuddled up too): for a book soon after they wake without one (fifteen minutes on, then about 1.5 an hour), for the telly after a while (three quarters of an hour on, then about 0.6 an hour), one thing at a time. Grounded, they wait longer to ask for the telly (three hours, then about 0.2 an hour), and ask warily ("I know I'm grounded. I know. But… could I have the telly, just while I'm ill? You can say no.").
  - **Asked:** bring it (a book, of the shelf's four, your choice), and they take it up there and then, and would like you with them ("Will you watch it with me?"): stay, as keeping them company, or not just now. With you already at the telly or a book with them, or cuddled up, it's for after, and what you're doing together goes on. Let up to the sofa while you're watching or reading with them, they carry on with it there, and you with them. Not now, and they won't ask again for three hours. Grounded, you can remind them they are: they take it ("…No, I know. That's fair. I did ask for it."), disappointed and with no grudge, and don't ask for the telly again while they are. Or bring it round, and they ask about their grounding: *Not any more* ends it (and spoils them a little, as letting things go does); *Not today* holds what's left of it till they're better.
  - **Unasked:** the Poorly sheet reads *Move the telly to where they can see it* and *Bring them a book* till they're there (tapping the telly or the shelf offers the same). It only brings it: they're touched you went to the trouble (their feelings for you, a little), and take it up when they want it. Grounded, a check first that you meant to; then they're grateful, and guilty ("…But I'm grounded. Aren't I?"), and it's *Not any more* or *Not today* again.
  - Either way it's looking after them (once an hour counts, as the rest), with a little attention, fun and trust. Better, the telly goes back on its unit, and a grounding held over picks up where it left off, the toast saying till when. The sandbox can make them ask for either, and put the telly back.
- **Keeping them company.** While they're poorly, *Play* becomes *Keep them company*: the telly or a book, in bed, for as long as you choose with the app open (the focus timer), and the poorly chip's sheet offers the same. Tapping the telly, the shelf or their book works too, for a suggestion on their own or with you; the computer and the table wait till they're better. Already at the telly, they ask you to join them, as on the sofa. Too low to face things otherwise, they don't turn the telly down when they're poorly. Sitting with them counts as looking after them (once an hour, as the rest), and gives what time together always gives, without the tiredness a game costs. Better while you're with them, they get up and carry on with it on the sofa, you still with them. Over it, they remember whether you looked after them: twice or more, and they're glad of it (trust, and their feelings for you deepen a little); not at all, and they mind (resentment, and it hurts their feelings). A week's grace follows before the next. It draws on a generator of its own, so the rest of the day plays out as it would have.


A nap can be woken gently, any time (tap them: Wake them gently, a kiss on the forehead, or let them sleep). Rested enough (rest 0.4 or more, about halfway through a nap that was needed) they come round glad of it. Sooner, they're groggy and cranky for an hour: a little less fun, a touch of resentment, and more likely to act up. Poorly, they're left to doze.

A late night earns a lie-in: three quarters of the time they went to bed past their bedtime (more than a quarter of an hour late), up to two and a half hours; up in the small hours with the handheld adds to it the same way. Tucking them in keeps it (it only does away with the worn-out extra). Not before a work day: an alarm, and only the shorter night. You can still wake them from their usual time, but woken from a lie-in they're groggy and cranky for an hour, as from a nap woken too soon.

### Sound
Short square-wave bleeps, made on the spot by the browser (no sound files): a tap on any button, the pager, being caught at something, bratting, a request, care and meals, a chore done, waking, goodnight, falling ill and getting better. In a correction, each smack is heard as it lands (besides the taps on its controls). There are no voices, ever. It's made the same way, from a burst of noise shaped to the implement with a low thump under it:
- the hand, a broad, fleshy slap;
- the hairbrush, sharper, with the wood's knock;
- the wooden spoon, a lighter, higher tap;
- the paddle, flat and deep, and the loudest;
- the belt, a thin, high crack with little body.

It's louder the harder you go, and muffled through clothes (duller, and quieter). Each one's a touch different, so a run doesn't sound like a loop.

It all starts with your first tap (browsers insist). The speaker on the top row, next to the menu, turns it off and on (crossed out when it's off). In a correction the same switch sits beside their state, in the top right. The choice is kept on the device.

### Brat pressure
Brat pressure is a score built from the need deficits (mostly structure, attention and fun), plus defiance and resentment, minus submission and comfort. Left grubby adds up to 0.12 more. When it crosses a threshold, the sub starts bratting. Their personality weights which kind:
- **Sass** comes mostly from defiance.
- **Deliberate rule-breaking** comes from low structure and attention together. It's testing whether you'll hold the line.
- **Mischief** comes from low fun: mess, raiding the snacks, moving the furniture, hiding things.
- **Sulking** comes from resentment and neglect.

Bratting that's handled well, whether by firmness, attention or play depending on its cause, brings the pressure down. Handling it with the wrong tool doesn't.

### Spoiling
Give them what they haven't earned, again and again, and they come to take it for granted. *Spoilt* is a slow measure from 0 to 1.

**What spoils them:**
- **Praise with nothing to praise.** Now and then, it barely counts. Within three hours of the last praise it counts much more, and within the hour more again. Praise with a reason (a drawing, a consequence served, a rule kept, something done as asked, in the last two hours) never spoils.
- **Treats:** more than one a day, or one whenever they ask.
- **Their favourite meal every time:** three of the last four meals you made them.
- **Warnings with nothing behind them:** a second warning for the same rule within two days, with nothing stronger in between. The app says so as you give it.
- **Let off again and again:** letting something go once is grace; again within two days, it spoils. Privileges given back early count as a let-off; given back before they've earned them, they spoil whatever (see "Privileges back early").
- **A cuddle whenever they whine for one:** a cuddle they need never spoils; one they're whining for, given in to, does.
- **A sulk over nothing, rewarded with attention.** A sulk over nothing is one that comes while their needs are met and there's nothing to resent.
- **Their bargains:** taking the deal when they bargain over a chore.
- **Five more minutes:** giving in when they ask for it at bedtime. Sent to bed, they ask, and it's yours to give or not: *Five minutes, then* or *No. Now.*

**What undoes it** is holding a line: a consequence carried out (anything but a warning); a treat they asked for, said no to; a whine for a cuddle, or for their privileges back, said no to; *No deals*; a chore done as they were told; bed now, not in five minutes; a sulk over nothing left alone, which isn't held against you as much as usual. It also fades by itself over a few days.

**What it does:**
- They brat a little more: up to 0.2 more brat pressure.
- Praise, treats, games and their favourites mean less to them, down to 60%.
- They ask for treats more often, and bargain over chores whatever their style.
- They sulk over nothing, to get their way.
- Praise, a treat, or the favourite they've come to expect gets a flat thanks ("Mm. Thanks.").

**What you see.** Past 0.4 it shows: the app says *{Name}'s starting to take things for granted*, the sub's sheet carries a note, and Lately has it. Once it's back under 0.2, the app says they've stopped.

**Balance.** In simulated play over three weeks, an attentive player's sub stays at zero. One who lets everything go ends up spoilt.

### Bratting in fun
A sub who trusts you, minds you and loves you hardly ever brats for real, which can leave things flat. So there's a hidden playfulness (`playUrge`, `js/world.js`'s `playful`):
- **Fed by those three together** (trust from 0.4, giving way to you from 0.3, feelings from warm), and by how playful they are. All three high, it fills in about a day; middling, in two or three. Without them, it fades.
- **Past 0.6, with you there** and nothing else going on, it comes out as cheek aimed at being caught: back-talk with a grin ("Make me."), a rule broken in front of you to see what you'll do (staying up twenty minutes or so, a treat taken where you can see it), or something hidden or moved. Never a mess, never sulking, and not while they're bratting for real. The chip and the thought say it's in fun (a note, ♪).
- **What they're after is your answer.** Firm is what they wanted, and playing along nearly as much: either spends most of it, and they're glad of it ("Promise?"). Attention is nice, but not it. Ignored, it's a let-down ("Spoilsport."), and they'll try again.
- **What's fair is lighter.** A rule broken in fun is less serious than one broken by accident, let alone on purpose: its severity, less 0.3, and it doesn't count toward a rule broken again (`Discipline.severity`). Back-talk in fun is 1.2 where on purpose it's 2.1, so lines, the corner or a light spanking with the hand fit it, and a hard one is too much. A consequence that fits it, or a lighter one, is what they were after all along: a little attention, fun and warmth, and the urge is spent.
- **Or later.** In fun, "Deal with it later" is an answer too: "You'll answer for that later." They know it's coming ("Promise?"), which is a little of what they wanted now, and it's owed for a day: a chip, *Later: being cheeky*, and what it broke stays on the list as long. Come back to it and deal with it now (straight into Correct, if it broke a rule), play along, or let it go; coming back at all shows you meant it. Let it lapse and it's a let-down, as if ignored and a little more ("You said later. You forgot."), and what it broke slides as anything left a day does. Only once, and only in fun: bratting in earnest is answered there and then.
- About once in two evenings with a sub at their fondest, once in three or four when it's middling, never with a new one.

### A playful swat (hidden)
It's on no menu and not in the help, so it's there to be found. While they're **standing with their back to you** (at the hob, the sink, the fridge, or walking away), a tap on their **seat or legs** is a playful smack in passing (`World.swat`). A tap on their head or body, or the space round a thought, is an ordinary tap. Your hand lands a moment, there's a soft smack, and they hop. Where it can't be a swat, it's an ordinary tap and nothing is said: in the corner, at their lines, up late, out, asleep, poorly, in a scene, or if a spanking isn't in their terms.
- **How they take it depends on how they are.**
  - Warm: a yelp and a grin ("Oi! Cheeky."). With their hands full, they say so.
  - Warm and in the mood to play: it may read as an invitation ("Careful. I might take that as an invitation."). The more playful they feel (`playUrge` from 0.25, all but certain by 0.75), the likelier. That's their request for a spanking in fun, answered as one: *Come here, then* or *Not now*. It only happens when they're free and would say yes to a scene.
  - Still tender from a spanking and warm: they tell you off for it ("Ow! Still sore, you!"). Tender and not warm, it smarts in more ways than one (a little resentment).
  - Hurt feelings: startled, no more.
  - Guarded: "Please don't."
  - Sour or sulking: "Don't." More resentment each time.
- **A few is fine.** The second and third within ten minutes are laughed off. The fourth is enough ("Alright, alright! Mercy!" if warm), with resentment for each one after.
- A warm swat gives a little fun and attention and feeds their playfulness. It's never a correction and never on the list.

### Rules
Each rule in the library is a type the engine can simulate, with settings you choose:
- Bedtime at a set time.
- The bed made first thing, within half an hour of getting up: nothing of their own before it.
- Ask before treats.
- Keep the room tidy (off by default).
- Manners, so no back-talk.
- No telly at meals.
- The washing-up done by a set time (off by default).
- Shower daily.
- Keep the plant watered (off by default): broken when the soil's bone dry.
- More to come.

Each rule tracks its own **consistency**, meaning how reliably breaches have been dealt with. The chance of a breach rises with low needs, brat pressure, defiance and the rule's strictness, and falls with consistency, submission, comfort and **doing as they're told** (compliance).

Compliance is the short-term one. A sub starts at half the compliance in their nature (their style's), and correction that fits raises it: a fair consequence, and most of all a spanking that brings a defiant sub down. Without correction it fades, about a tenth a day, so a week left alone halves it. It counts for more than their nature in how often they break a rule, so a sub corrected fairly and lately keeps the rules better than one who hasn't been. Submission is the slow, deep one: built over weeks, mostly through aftercare. A save from before this (version 2) opens with compliance at least where a new sub's would start.

### Catching
- **In the act.** The breach happens on screen while the app is open.
- **Evidence.** A sign is left in the room or the log. If you don't find it within a time window, the sub got away with it: structure drops and defiance rises.
- **Confession.** The sub owns up. This is likelier with high comfort and the guilt reason.
- **Lies.** When you ask, the sub may deny it. A lie that's later shown up is a breach of its own.

### Discipline
Each consequence has a weight: a warning, lines, corner time, early bed, lost privileges or a spanking. Fit decides the outcome:
- A consequence that fits the breach builds compliance and submission and restores structure.
- One that's too harsh for the breach, or given for nothing, builds resentment.
- One that's too lenient fails to restore structure.

**Several at once.** Answered together, it's the most serious of them, and a third of each of the others on top, up to one and a half more (capped at 3.3, below). Four small things (one on purpose and caught, another on purpose and owned up to when asked, a tidy room missed and telly at a meal) come to about 2.8: an early night or a day's privileges is light for that, and a hand spanking, or one to the edge with the paddle, fits. Before, the others counted a fifth, up to one more, and four small things came to about 2.3.

**The same rule again.** Each time it's broken in the last week adds a little (0.2, up to 0.6). Broken again within a day of being dealt with for it, it's more serious: what they were given didn't hold. It's 0.6 more, and at least a step (0.5) past the weight of what it was dealt with. Telly at breakfast, the morning after twelve hours' grounding for telly at dinner, is 2.1 where it was 1.2. A spanking with the hand fits it now, where it would have been too harsh. The Correct sheet marks it: "again, within a day of being dealt with for it". In fun doesn't count, and nor does a consequence they used their word in, or one given for nothing.

**Lines, checked.** They write the line for the rule they broke (*I will not answer back.*), on their own, and hand you the pad when they're done. A chip, *Check {their} lines*, shows the page. It isn't always right:
- **Who falls short.** It's likelier the more sour, defiant or wilful they are, and less likely the more compliant and giving way to you. After a spanking that reached them, it's much less likely, and second time round, half as likely.
- **Watching helps.** With you there the whole time, it's a quarter as likely. Unwatched, it's as likely as it gets.
- **How it goes wrong is their nature.** Outright, they stop short ("That's enough of those.", or "Done! All of them." when it isn't), or give up partway and put the pen down. That's refusing a consequence, on the list, with no aftercare (after a spanking, its aftercare still stands). On the quiet, it's a scrawl, or the line slipped partway down the page (*I will not answer back out loud.*). Warm and playful, a slipped line is cheek in fun.
- **What you do with it.** If they're right, thank them. If not, take them as they are (they got away with it: a little less compliance) or have them done *again, properly* (they may refuse, which is on the list; done, they learn you look). Aftercare comes once they're taken. Left unchecked for an hour, they're taken as they are.
- Lines draw on a generator of their own, so the rest of the day plays out as it would have.

**Corner time.** Facing the wall, hands on their head. While it lasts, the screen's kept on, as time together keeps it, so you can watch them at it. **Bare** if you say so (a toggle on the Correct sheet's corner card, and *Corner time, bare, then aftercare* after a spanking), and only if their terms allow it: *Bare, if you say so* under corner time when they're made, on to start. Bare, they're told to lower them once they're in the corner (a spanking ends with them dressed again), and that's when they do: their bottoms are lowered and bunched above the knees (a skirt tucked up at the waist), and their seat shows as red as it's been made, a little pink even unmarked; marks hidden in their terms, it's pink only. Bare weighs a little more (0.2). What they do there (`CORNER` in js/world.js):
- **Watched.** They don't keep perfectly still, for one of two reasons, and it looks the same either way. Every quarter-minute there's a chance of something lasting a few seconds, shown on the sprite rather than in a thought: shifting their weight, hands slipping off their head, a look back over their shoulder, or a hand down to rub their seat. Nothing in the first quarter-minute.
  - **Attitude.** Likelier the sourer, more defiant, less compliant or more restless for play they are; less after a spanking that reached them, less each time you've called them on it, and less again after a top-up. Hands slipping are likelier the more openly they push back, a look round the more they push back on the quiet.
  - **Or it's got hard to hold** (`World.cornerStrain`). Their arms tire the longer they've had them up: little for the first two minutes, real by a quarter of an hour, and fresh again after they've had them down (relaxed, or a top-up). A sore seat (tender) wants rubbing, less with cream on. Tiredness tells: they sway. What's hardest is what shows: hands slipping, a rub, shifting about. A calm, compliant sub keeps still early on and fidgets for it later all the same.
- **Calling it out.** Tap them while it's happening: "Hands back up, please." They answer, and what they say hints at which it was:
  - **sorry** ("Sorry! They slipped."), either way;
  - **sour** ("I wasn't doing anything."), if they are;
  - **it's hard, really** ("I'm trying. My arms are shaking."; "It throbs."; "I'm so tired, I keep swaying."), quietly, the more they trust you;
  - or **a plea, put on**, the more they push back on the quiet ("My arms are going to fall off! It's been ages!"): louder, and more of it.
- **Then it's yours** (`World.cornerChoose`), and they settle for at least 45 seconds either way:
  - **Remind them.** Nothing added; a little structure, and compliance if it was attitude.
  - **More time.** Two minutes (three, caught relaxing), ten more at most all told. For attitude it's fair. For what they couldn't help, it stings: resentment, a little trust.
  - **Call it a day.** Out of the corner now, and aftercare next. For what had got too much, it's kind: they trust you more ("Thank you for noticing."). For attitude, it's worked, and they'll remember that: less compliance, and it spoils them. For nothing much, a little slack.
  - **Back over my knee**, the second time or more, if a spanking's in their terms, twice at most: "If you can't stand still, back over my knee." The corner waits. It's a top-up for the same thing, not a new breach, weighed together with what it's had already: after a spanking, that spanking and a third of this; after corner time on its own, this and a third of the corner. For attitude, how serious it was goes up (half a point, more for each time it was attitude), so a short top-up is fair, and does half what a fair one does. For what they couldn't help it's harsh however short: resentment, the verdict, and the implement gates' calm fortnight starts again. Still warm from a spanking just before, everything's to hand; after corner time alone, it's warmed up first. Then **back to the corner**, to finish their time from where they left it, arms fresh; or **that's enough**, and aftercare. After their word in it, it's always enough. The app closed partway through one, the corner's over where it was, and aftercare's next.
- **A check-in.** Tap them while they're still and you ask how they're holding up: "I'm all right.", "Holding on.", their arms, their seat, tired out, or sour ("Is it over yet?"). *Leave them to it*, or *Call it a day*, read as above: kind if it had got too much, it's worked if they're sour. A little attention, once every couple of minutes at most.
- **Not watched** (the app closed). They may **relax**: hands down, or sat on the floor if they're tired. Back in sight, they may hear you coming and be as they should be by the time you look (likelier the more they push back on the quiet); else it's there to see for half a minute, till they notice you. Caught relaxing, they answer as above; more time is three minutes. Relaxing rested their arms.
- **Or they slip out** of the corner altogether, a fifth as likely as giving up on lines, by how they are (sour, defiant, wilful, likelier; compliant, less). That's refusing a consequence, on the list, but only if you find out. Back before their time's up, you find them out of it ("I wasn't standing there all night."): it's known, and after a spanking, its aftercare still stands. Back after, it looks served, and it's theirs to own up to, at the tuck-in or when you ask if there's anything they need to tell you ("I came out of the corner before my time was up."), or not. Watched, they never do.
- When their time's up, the end of it says how often you called them on it and how much was added. Each quarter-minute's doing is worked out on its own generator, so it's the same however often it's asked, and the rest of the day plays out as it would have.

**Counted: Count them.** No implement is counted of itself: the paddle and the belt are given as they come, as the hand, the hairbrush and the wooden spoon are. *Count them*, a button of its own above *That's enough* in every spanking, opens from halfway warm, and opens the count over the controls: how many (4 to 30, 12 to start, in twos; a race's forfeit and a role's part have their number already, under a button of their own), then *Go on* or *Not now*. It's counted where they are, with what's in your hand: a stroke a tap, and they count each aloud, as the forfeit swats are. The Correct sheet's scale still weighs the paddle and the belt as it did (a dozen comes to about 3.0, thirty to about 3.6). In the scene, *Stroke* gives one, once the last has landed and been counted (pressed while the last is in the air, it goes as soon as that one's done, but never past the count); the count made, it's back to as it comes, whatever's in your hand still in it, in every spanking. How hard, where, which side and their clothes are yours as ever, and a hand back over their seat still waits for you; there's no pace and no *Spank* to run it. Each stroke is a full, deliberate one, so it carries more than one of the quick run's smacks (`COUNTED` in js/correction.js: the hairbrush, the wooden spoon and the paddle 2.4 times, the belt 3.8; the hand's counted strokes are as its smacks): a dozen at Firm, bare, takes a sub of middling tolerance to about the edge. The count:
- Their count: "Three… *a sharp breath*", "Seven, Sir.", and at the last, "Twelve. Thank you, Sir."
- **Lost:** past the edge, a count can go missing ("*a sob*", "Ah— ow…"), more the further past it, up to about one in four. *Call out the count* ("Count them. That one's again.") and that one doesn't count, so it's one more ("Sorry! Sorry. I lost count."). Let it go by, and they catch up on the next, or on their own after a moment.
- **Sour:** some of the count comes with attitude, more the sourer or more defiant they are ("Nine. Happy now?"), or a mutter in place of a number ("Tch."), which you can call out the same way. There's no *That's attitude* here: it's already a correction.
- No "forgetting" to get more in a correction. That's play: in play, they may.
- The correction test counts them too (*Strokes, counted*: 6, 12, 18 or 24), and its result says how many were counted of how many.

**Moved partway.** A spanking isn't fixed to how it started:
- **What's in your hand.** Under the controls, a row: an icon for each implement, your hand first, as many as fit the row, and *…* for all of them, over the controls, each with its picture and name. One agreed for later and not yet theirs (the paddle or the belt, before there's trust) is there but greyed. Tapped, it's in your hand straight away. Beside them, where: *Over the sofa* across your knee, *Over your lap* over the arm, whichever they're not. The belt is over the sofa only: picked across your knee, up they get; back over your lap with it in your hand, it's your hand. Asked for mid-swing, the move goes once that one's landed. The Correct sheet's spanking card has *Hand* and *Implement…* (a list over the sheet) for what you'll give it with: to hand once they're warm.
- **Moved.** "Up. Over the arm of the sofa." The view goes dark as they get up and comes up again with them over the arm (about two and a half seconds; nothing lands meanwhile, and their clothes stay as they are), then "The belt now. Hold on.", and it carries on as before; counted only if you say so.
- **What's built stays built.** The heat, the marks, how far it's taken them and how much fight's left all carry over, so a warm-up across your knee makes the first strokes tell. The count's attitude is as sour as they are, unless the warm-up's already broken them, and then there's none.
- **The count done.** It doesn't end itself at the last stroke: it's back to as it comes, where they are, with what's in your hand: *Spank*, the pace, the row, *Count them* again if you like, or *That's enough*. So it is after a race's forfeit and a role's part.
- **What it counts as.** As ever, by how it went: the heaviest thing it was given with and how far it took them. It's remembered as the heaviest (moved from the hand to the paddle, it's the paddle). Their word with the paddle in your hand sends the paddle back to later, whatever it started with. Every count in it is added up for what's remembered.
- **In play.** A forfeit starts across your knee with your hand, as a warm-up ("A warm-up first. Then six, and you count them."), with their colours. A role play has its own part (above).
- **Settling up after a race.** What's owed sits at the top throughout, warm-up and count ("Owed: six swats, bare, with the hairbrush, over the arm of the sofa; then five minutes in the corner. You owe her a cuddle, ten minutes."). *Count them* is *Settle what's owed* instead: once they're warm enough for what it's owed with, it goes straight to it, no panel and no choosing: bare if it's owed bare (even if you've covered them meanwhile), where and with what it's owed, and the count begins. Then it's back to as it comes: swats past what's owed are fine, and only their colours say otherwise. Their attitude, called, makes it a real correction (above): nothing more's owed.
- **Clothes, in every spanking.** The clothes buttons are there in every spanking, the count included, in the warm-up and the count alike (not while they're moving or it's ending). The correction test can move too, and its result says where it went.

Spankings are across your knee, or, for the paddle and the belt, **over the arm of the sofa**. Both are seen from above. Across your knee: your lap, them across it, and your hand, or whatever's in it, hovering over them. They run the ported correction with the hand, the hairbrush or the wooden spoon to start. The engine keeps Thorn's other positions (over the table, bent over the worktop), but the game doesn't offer them. Thorn keeps the paddle and the belt for standing positions; here everything but the belt goes across your knee or over the arm (in the scene, *Over the sofa* and *Over your lap*), and the belt goes over the arm, always. The paddle is held by its short handle, the belt doubled over in your fist.
- **Over the arm** (`arm`, js/ui/scene.js): the sofa runs across the picture, its back along the top, and they're bent over its rolled arm, which runs front to back under their seat, along the middle of it, so they're in the middle of the picture. Their head and chest are down on the seat cushions, as across your knee, and their legs go down the far side to the floor: shorter from up here, darker as they drop, their shadow on the boards, their heels on the floor. You stand at the front, your left hand on the small of their back. A hand back over their seat can come here too. Lowered trousers bunch at their knees, nearer than across your knee; the backs of the thighs are struck nearer too.
- **The belt lands across both cheeks at once**: the strap across the line between, as much on each (`BOTH` in js/correction.js), and as tender as the sorer of the two. There's no *Which side* for it.
- The hand, the hairbrush, the wooden spoon and the paddle go across your knee or over the arm; the belt over the arm. Partway through a spanking you can change between them and move them (above). The correction test has *Where* for the paddle too. Each comes only once there's trust (below). Marks fade over real hours. If they were left pink or more (0.25, `MARK_SORE`), they're tender while they last, and the sub's room sprite sits gingerly, unless there's cream on (below). Lighter, a handful of swats over their clothes (eight from a forfeit come to about 0.09), and it's a flush that fades: no sitting gingerly, no asking for cream, no keeping the next game plain for it. Light on top of marks that were tender, and they still are. The sub may also **ask** for a correction, to set guilt down. That's Thorn's guilt reason.

### Implements, opening: the paddle and the belt
In their terms, the paddle and the belt can be agreed **for later**. Neither is there from the start. Whether one opens depends only on them: how they're doing, and the spankings and implements they've already taken (`gates` in `js/world.js`). The hand, the hairbrush and the wooden spoon are the ones owned from the start; the paddle may move to the shop.
- **A ladder.** The hand is the bottom rung; the hairbrush and the wooden spoon one up; the paddle two; the belt three. An implement opens once they've taken the rung below it well four times for each rung it climbs: four with the hairbrush or the wooden spoon for the paddle, or eight with the hand if neither is in their terms; four with the paddle for the belt, or eight with the hairbrush or the wooden spoon if the paddle's off limits.
  - **Taken well:** a spanking not stopped by their word or a red, and fair or lenient; a scene or a forfeit seen through, not called off or too hard.
  - **And how they're doing:** their trust in you (comfort) at 0.6 for the paddle, 0.75 for the belt; their feelings for you warm, resentment under 0.2; and a fortnight without their word, a red, or anything unfair or too harsh.
  - If the paddle is agreed for later too, the belt waits for it: About them says "the paddle first".
- **Once it's open,** either of you can raise it.
  - **They ask, as a correction starts.** A spanking for something they've done: they may ask for the next one up instead of what you picked, because they've earned it ("Shouldn't it be the paddle, for that?"). Likelier the more they give way to you and the worse it was; less, the more defiant or sour they are. "The paddle, then" or "Not today".
  - **The role calls for it.** In a role play whose own implement is open but not yet agreed, they may step out of it for a moment and ask for it, rather than going across your knee. Yes, and the role's part goes as it would with the implement.
  - **They offer, partway through.** If one more spanking taken well would open it, ten to fifteen strokes into one with the rung below, they may say they could take more ("…You could use the paddle. I think I'm ready for it."). Take it, and it's in your hand; or not today. If they use their word in that spanking, the offer is withdrawn.
  - **You ask them.** If they don't ask, it can be picked: in the Correct sheet ("New to them: you'll ask first") or the row of implements partway through. You ask first ("Before I do: the paddle. We haven't, before. Are you all right with it?"), and they say yes or not yet. Yes is likelier the more they trust you and give way to you, and the less defiant or resentful they are. Not yet, and it can be asked again in a week; meanwhile, you choose another.
- **Yes is for good.** It comes into their terms, with a little trust and submission, and the conversation never happens again. Their word stops that spanking, as it always does, but doesn't take the implement back.
- **Where each stands** isn't shown: what opens them is left to find. Lately notes each yes, whether they asked, offered or were asked, and each not yet.
- **Bought implements** (with the economy, not built yet): they arrive the next day, and you open them together; how they take it depends on whether they're ready for it (`docs/economy-plan.md`).
- **Sandbox:** Implements: *Open: the paddle* opens it now; *Nearly: the paddle* sets them one spanking short, with the trust and the warmth it needs, to try the offer.
- **Measured** (42 days, two seeds of each style; asked as soon as it's open): attentive, absent on weekdays and working players reach the paddle at 5–40 days (mostly 11–21), and most say yes the first time; some say not yet once or twice. The belt waits on the paddle being used. Unkind play never gets there: trust stays low, their feelings aren't warm, and there's never a calm fortnight.

### Their terms, changed

*Their terms* (on their sheet, and in the menu) is the creator's terms page on its own: Cancel, or Save.

- **The page.** Lines, corner time and, indented under it, *Bare, if you say so*; an early night; losing privileges; a spanking and, under it, *With implements* (the hairbrush and the wooden spoon; the paddle and the belt for later); under that, **Off limits**, which you rule out (paddles, belts), each saying where it stands ("she said yes", "later, once she's ready"); *Kisses* and, under it, *Intimacy*. A warning is always there. Their word is Red, and isn't on the page to change.
- **Taking something out is yours,** done at once, and remembered. What hangs on it goes with it (no kisses, no intimacy).
- **Anything new, you ask them** (`World.editTerms`, then `World.askTerm` for each): "I'd like to add something to your terms: corner time. What do you think?", one at a time, in the page's order. Each needs the one above it (`Sub.TERM_NEEDS`), so if they say not yet to corner time, bare isn't asked.
  - **Yes** if they trust you enough for it (comfort, `TERM_TRUST`: 0.2 for lines up to 0.55 for implements and 0.6 for intimacy) and aren't guarded with you.
  - **Not yet** if they're cross (sulking, or resentment at 0.3 or more), don't trust you enough yet, or, for kisses and intimacy, their feelings for you aren't warm (intimacy also needs them fond of you, and no grudge at all). Not yet waits a week (`TERM_AGAIN`): the page greys it, with how long to go.
  - Asleep, out or busy, it isn't asked: add it again when they're free.
- **Off limits is yours alone.** Ruled out, the paddle or the belt is gone from now and from later, and nothing is asked. With the paddle off limits, the belt needs eight times taken well with the hairbrush or the wooden spoon. Let back in, it's for later, or straight into their terms if they'd said yes to it before.
- **Older saves** (v5) have Red for their word, and kisses as one switch (on if any kiss was). Intimacy is on if they'd been kissed on the lips, since kissing properly wasn't recorded. With any implement agreed, the hairbrush and the spoon are both in, and a paddle or belt neither agreed nor for later is off limits.

### Their marks: looked at, and seen to
Marks last a good while after a hard spanking, and that's kept: left alone, they fade as they always have, and red ones are still to be seen the next day. The tenderness doesn't last that long. The cream shortens both, by looking after them, and the marks check lets you see how they're doing without putting them back over your knee.
- **Sore.** Tender for the evening, not the next day: the tenderness goes on its own clock, well before the marks do. It lasts `TENDER_FADE`·ln(top ÷ `TENDER_MIN`) hours (4 and 0.16) from the marks at their reddest: about two hours just past `MARK_SORE`, four and a half from pink (0.5), six from red (0.8), and never more than seven and a half. Marked again while tender, it's whichever lasts longer. While they're tender and there's no cream on, they're sore: they sit gingerly in the room, and the wince's tooltip says some cream would ease it. Faded from sight (under 0.05), the marks are gone.
- **The cream.** Cream on works for four hours (`World.salve`, `SALVE_HOURS`): sitting down is eased, and the marks fade twice as fast (`SALVE_HEAL`), so each time it goes on while they're still to be seen, they fade from sight four hours sooner. The tenderness goes twice as fast under it too: on as a spanking ends, it's over in half the time, and on partway, what's left of it is. More before it's worn off keeps it working four hours from then, so kept up, it can take the reddest marks, a day or so without it, down to twelve to eighteen hours. The first time since they were marked it's being looked after (attention, a little trust, a little less resentment); more while it's still working is only more of it. Marked again, they're sore again, and the cream's gone. The check's caption gives both times, counting in what's left of the cream: "With the cream still working, tender to sit on till about 21:30; they should have faded from sight by about 06:30 tomorrow." To the half hour, so the difference shows.
- **During a spanking.** Once the first smack has landed, **Cream** sits beside Spank and Soothe. It's a hand that soothes with cream on (your bare hand, as soothing is: whatever the spanking was given with is put down for it): a cool word from them, a sheen over the skin, and the next smack takes most of it off. As it ends, cream on bare skin for a second and a half or more counts (`result.salve`), and the toast says sitting down will be easier for a few hours. In the ending it's only offered while they're still bare.
- **A marks check.** While they're marked and up and about, tapping them always offers "Let me see your marks", whatever they're at: alongside a chat or how their day's been, and beside joining them at a game or the telly. (Not with a drawing they're showing you, and not up late, in bed, in the corner, at their lines or out.) It's asking, not correcting:
  - They may do as they're told, do it with attitude (a manners breach, if you have the rule), or refuse (a told-rule breach, and bratting to answer).
  - Done, it's the dynamic kept up without a correction: structure, attention and a little submission, once every four hours.
  - Over your knee for a look: clothes lowered, and a caption that says how the marks stand, when they'll stop being tender and when they'll have faded ("Still red across her cheeks and sit spots. Tender to sit on till about 23:30; they should have faded from sight by about 10:30 tomorrow."): red, pink, faint, or gone; if it was light, when it'll have faded and that there's nothing tender after; and once the tenderness has gone, that it has. Then **Put some cream on**, or **That's all**.
- **From Care.** While they're marked, Care has **Cream**: the same look, cream on, without the asking. Not while they're sulking.
- **They ask.** If you don't catch the winces, they may ask for some cream: a while after they were marked (45 minutes at least), while you're there and they're sore, readier the more they trust you and the less defiant they are, and less so for an overt or control brat. "Yes, come here" takes them over your knee for the look and the cream; "Not now" stings a little, and they won't ask again for three hours. Once seen to, or once the marks have gone, the asking's dropped.
- Lately notes each check and each time cream went on, and *How to play* has a row on their marks.

### Doing well, shown
Keeping a rule used to change only a number. Now:
- **Kept rules are events** (`kept`, with the rule), as well as memories.
- **The summary** on coming back has a line for the rules they kept while you were away ("Robin kept to the rules: checked in on time, made the bed and kept on top of the washing-up (twice)").
- **A reminder to praise them.** Only once you've not praised them for eight hours: then, for two hours after a rule kept or something done as you asked, a chip suggests it ("Checked in on time: praise her?", `World.praiseDue`). Its ✕ puts it away, and no reminder comes for another eight hours (`World.hushPraise`). One rule kept isn't the whole picture, so there's no reminder while they have something to answer for or bratting to deal with. Praise counts for half as much again just then, whether the chip is showing or not, after a rule kept or something done as asked. Not for asking before a treat (answering them is the response) or going to bed on time (they're asleep); not while they're asleep, busy, poorly or sulking. Kept in front of you, a sparkle shows over them for a moment, and its tooltip says which rule.
- **Lately**, in About them, gathers the rules kept into one line for each half a day or so ("Kept to the rules: checked in on time and made the bed."), and shows things done as you asked.
- **A hint at evidence.** While there's something in the room that gives away a rule broken, and you haven't spotted it, the summary on coming back says "Something’s not quite right in here. Have a look around." It doesn't say what.

### Memory
- **The event log.** Typed, timestamped events, each with a salience that fades over time: breaches, consequences, praise, gifts, neglect, firsts, a safeword used.
- **Traits.** The personality sliders shift slowly with experience. Consistent care lowers defiance. Unfairness raises resentment, and resentment takes a long time to fade.
- **What you learn about them.** Likes and dislikes (foods, activities, outfits) are revealed over time.
- **Lines.** Each line can carry conditions and use fills from memory (`{ago}`, `{food}`, `{pastime}`), so dialogue refers back to what actually happened.
- **What they say back to you** (`recall` in `js/world.js`, `BACK` in `js/lines.js`). When there's something to remember, a line that says it is tried first, half the time, ahead of the usual one. A line that needs something that isn't there is passed over.
  - **The same rule again.** When they last broke it, and which time this is in the last fortnight. Said when they're caught, when they own up, when they take a consequence, and before a spanking: "Not again. Don't say it's the fourth time."
  - **A run without a rule broken.** Said in a greeting on the days worth remarking on (three, five, a week, ten days, two weeks, three, four, then each month): "It's been five days since I broke a rule. Not that I'm counting." When you praise them, any run from three days counts.
  - **How long you've been together.** On the anniversary of the day you met (a week, two, three, then each month on its date, and a year), the first greeting that day says so, once. A toast goes with it. Guarded, it's a sadder line.
  - **The implement last time,** within three weeks. Before a spanking with the same one: "Not the hairbrush again. Please." With a harder one: "Wait— the hairbrush? Last time it was only your hand."
  - **Nights running tucked in,** at goodnight, on the nights worth remarking on.
  - Any fill can open a sentence, capitalised (`{Together}`).

### Feelings
Thorn's `desire` track, turned round. In Thorn it grows from nothing. Here the arrangement is one you agreed on together, so the sub comes with feelings for you, at 80%. What you do decides whether they keep. It's the one track that tells you how much harm you've done, apart from trust (`comfort`), which is earned and grows: trust can rise while feelings wear away, and a sub can do as they're told and still not like you much.
- **What hurts them, at once:**
  - a consequence for nothing, −0.06 each;
  - one too harsh for what they did, up to about −0.03;
  - being left on their own through a cold, −0.05;
  - a deal you went back on, −0.02.
- **What wears them down, day by day:**
  - a grudge carried: resentment over 0.2 costs 0.06 × the excess a day (0.03 a day at 0.7);
  - being left without attention while they're awake (attention under 0.2): 0.02 every 16 waking hours.
- **What mends them.** Kept steady (attention over half, no grudge to speak of), they mend back to where they began, 0.02 every 16 waking hours, scaled by how readily they forgive. That's about two weeks from 0.5. Their grudges fade at that rate too. Mending alone stops at 80%. Aftercare done well and nursing them through a cold can take them past it, so a well-kept sub's feelings deepen a little, to about 95% in two months.
- **How readily they forgive** is the creator's setting (slowly, in time, easily: 0.7×, 1×, 1.3×). It's the old "how readily their feelings grow", and keeps its values.
- **How it shows** (`World.feeling`):
  - **Warm (60% and up).** Hearts now and then. About a third of greetings are glad you've come. Aftercare opens fondly more often than not: 60% of the time at 80%, less as feelings fall.
  - **Hurt (35–60%).** No hearts. Now and then a cloud: "Still hurt by how you've treated them." The meter turns to a warning, labelled "Feelings for you: hurt".
  - **Guarded (under 35%).** They greet you coolly ("Hello, Sir."), keep you at arm's length in aftercare ("…Right. Can I go?", "…Okay."), and keep their distance in the room.
  - **Honesty.** Below 60%, they own up less: honesty loses 0.3 × the shortfall. For an overt sub asked about evidence, that's 26% warm, 19% hurt, 12% guarded.
- **Run out.** Under 15% for two days, they ask for a serious talk ("I don't think you even like me any more"). Listen, and it puts 0.1 back, with the week's probation that follows any talk; dismiss it, and they go.

There's no sexual content.

## Notifications
Off until turned on, from Notifications in the menu's Settings. A ping on the phone when something's waiting on you while you're away; never a rule broken, which is yours to find.
- **What for**, each its own switch, in this order of importance:
  - a serious talk;
  - waking up poorly;
  - up in the morning (their page);
  - tuck me in, as they get into bed;
  - asking for something, while they're home and awake;
  - aftercare due (corner time over among them);
  - corner time over, as play, a forfeit's, with no aftercare to it;
  - lines to check;
  - a mealtime, when they're waiting on you for it;
  - winding down;
  - missing you, once, when their attention runs low;
  - and, off to start with: having their lunch while you're at work, a drawing to show you, and home from work.
- **Their pages** say what they paged you ("Paged you: “Is it lunchtime?”"). A saved choice for the old check-in page is kept for the morning's.
- **Never while you're there**, asleep or out at work. Nothing while the app's open; a ping already showing is put away when you come back.
- **Worked out on leaving.** The page copies the save and plays the next 24 hours forward, as away (`World.advance` with `present: false`; the same every time for the same save), and picks out what would want you (`js/notify.js`). Coming back calls it all off, and it's worked out again the next time you leave. What it says will happen, happens, unless you come back first.
- **A minute early.** The server looks once a minute, and the phone takes a moment more, so each is queued a minute ahead of its time and comes about on time rather than late.
- **Quiet hours** (23:30 to 07:00 to start with): a serious talk or falling poorly waits till they end; anything else in them is let go. **At most eight a day** (one to twelve; six, in settings saved before the pages), the most important kept. The same kind twice within half an hour is one.
- **The picture** is your sub's face, head and shoulders, in the expression the conversation it leads to opens with, as they'll be then:
  - up, by their mood; a mealtime, soft (wistful if they're low); winding down, calm; tuck me in, soft; having their lunch, content;
  - asking, shy (smug for a scene; wistful for the telly while grounded, or for their privileges back; a pout when they're whining);
  - a serious talk, concerned;
  - poorly, sad;
  - aftercare, as it opens (fond, guarded, the morning after);
  - lines, by how they've done them;
  - missing you and home from work, as they'd greet you;
  - a drawing, happy if proud, otherwise shy.

  It's drawn on the phone as you leave and kept with the words. The app's own icon is generic: a pixel heart on the night plum, full bleed, so Android fills its circle with it. The status bar gets the heart's outline alone.
- **On the lock screen**, discreetly: "Asking for something.", "Could do with you." for aftercare, "Has something for you to check." for lines. A switch shows what they're asking for, and says aftercare and lines plainly.
- **What leaves the phone.** Only the times to ping it and the phone's push address, to Subbi's push server (`server/`, a Cloudflare Worker with a D1 table and a cron each minute, which keeps nothing else and forgets a time once it's sent). The server sends an empty push at each time; the words stay on the phone, kept for the service worker in IndexedDB (`js/notestore.js`), which shows the ones that are due. A ping always shows something, or the phone may stop letting them through: one early by the phone's clock shows the next to come. Leaving sends the times as a beacon; coming back sends a cancel.
- **On an iPhone or iPad**, only once Subbi's been added to the Home Screen and opened from there (iOS 16.4 or later).
- **The sandbox** never sends any; its sheet shows what one looks like.

## Look and art
- **The room** is a 3/4 top-down studio, 192×220 art pixels. It's scaled to the screen in whole-number steps, so the pixels stay square and crisp.
- **The UI's pixel** (`--u`, `fit()` in `js/ui/app.js`) is whole device pixels too, so the pixel font stays crisp. It's as big as the width allows (196 across), but never at the room's expense: the room keeps the biggest scale it could have with the smallest UI, and the UI grows only while it does. The room gets the height that's left once the top row, the needs and the buttons have had theirs, measured on the screen.

  | Screen | UI pixel | Text | Room |
  |---|---|---|---|
  | iPhone SE, as an app (320×568) | 1.5 px (was 1) | 15 px | 288×330, as before |
  | iPhone SE in Safari, bars showing (320×460) | 1 px | 10 px | 288×330: a bigger UI would have cost it a step |
  | iPhone 13 (390×664) | 1.67 px | 17 px | 384×440 |
  | Pixel 7 (412×839) | 1.9 px | 19 px | 366×419 |
- **Tap targets.** Buttons are at least 22 UI pixels tall (24 for the choices in a conversation, 28 for Feed, Care, Play and Correct), chips 19, the creator's colour swatches 18 (from 14). The icon buttons (the top row, and Rules and Look around in the room's corner) are drawn at 18, but a tap a little beyond them still counts (26 tall, 22 wide). On an iPhone 13 that's 37–47 px; on the SE as an app, 33–42.
  - The scale: 3 cm a pixel, upright. The front door is 1.9 m (63 pixels). The worktop is 90 cm, the fridge 1.65 m, the table 75 cm, the chairs' seats 45 cm, the desk 72 cm, the bed and the bedside table about 50–55 cm, and the sofa's arm 54 cm. Against that a woman stands about 1.6 m and a man about 1.77 m. Depth across the floor is foreshortened; heights aren't. The sofa's near arm is drawn in depth order with whoever's sat on it.
  - The layout: the bed and bedside table top left, the window (its curtains tied back, clear of the lamp), the shelf of books, the front door (its spyhole, letterbox and mat) and the kitchen along the back wall; the bathroom out of sight through the right-hand wall, between the desk and the kitchen, with no door drawn: they go off through the wall and come back the same way, and while they're in the bath or having a wash, steam drifts back into the room and the status says so; the table, its middle level with the foot of the bed; the sofa on the left wall, with the rug close to it and level with its middle; the TV on a unit toward the rug's right side, facing the sofa, with rug behind it; the desk on the right wall, halfway down; the plant in the corner. They take the shortest way across: in front of the TV (the way from the sofa to the right of the room, and the spot where they stand for care), or behind it, between it and the table (from the rug to the desk). Each piece of furniture they can pass is drawn in depth order with them, by its front edge, and a screen that's off is drawn with its set, so whatever's nearer covers whatever's further. A test keeps every walking path out of the furniture and never level with the TV, beside it, where neither would be right.
  - The setting is the nineties: the sub has no mobile phone. There's a push-button phone on the wall by the door, under the shelf, with its handset on a coiled cord; when they page you they go to it, the handset at their ear. A clock radio stands on the bedside table. Staying up past bedtime means the late film on the telly, a game at the desk, or a book on the sofa, and the evidence it leaves is what they were at. The rule at meals is no telly. The pager keeps their check-ins. A save from before (version 1) moves forward: its phone rule becomes the telly rule, and the phone's evidence becomes the telly's.
  - Thoughts: now and then what they're thinking shows over their head, in a speech bubble (a heart, a cloud, a question mark...). Each carries what it means in that moment: sulking, sore from a spanking, feeling low (with the need that's lowest), enjoying the telly or a book, pleased with a treat, cheeky and testing you, owning up. A thought lasts at least three and a half seconds. One that comes from something happening (asking you something, owning up, a rule kept, caught in the act, falling asleep) lasts five, and its meaning shows by itself, so there's no need to catch it: on a phone there's nothing to point at. Tap the bubble, or point at it with a mouse, and a tooltip says so; the bubble holds while it's read. For fifteen seconds after a thought has gone, tapping their head reads it back ("Just now: …").
  - The light: daylight through the window by day; the room's lights on after dark; in bed, lights out (only dimmer by day), moonlight through the window, and the bedside lamp's glow close round the bed while they're awake in it, reading; up late at the telly or a game, the lights out too, and the screen the only light; up late with a book, the lights on.
- **The sub** is a Habbo-style avatar, 28×58 pixels for a woman. A man is drawn on the same frame, then lengthened by repeating rows where nothing crosses them: six rows standing (two in the body, four in the legs), so he stands 59 pixels to her 53. Sat down, only his body is longer (two rows), so a chair's seat meets him where it meets her. It's built from hand-drawn parts layered front and back, with skin, hair, eyes and clothes coloured from ramps. It has four poses: standing, walking, sitting and sitting on the floor. Sitting sideways (on the sofa or at the table) it turns side on: a narrower torso, the near arm forward to the hands, and the thighs out in front, the far one just behind.
  - Proportions are Habbo's big head and short legs, kept adult: about 3½ heads, with eyes at the middle of the head, a jaw, shoulders wider than the head, and an adult's build. Never chibi. A test holds it there (`tests/art.test.js`).
- **The discipline close-up** is 192×120 pixels, seen from above across your lap, cropped to the sofa's cushions.
  - The lap: your thighs and shoes; your hips are below the bottom edge.
  - Them across your lap: their head off to one side, a long back, their seat over the middle of your lap, and short thighs.
  - The seat: each cheek about as long as it's wide, rounder than the hips and thighs, and ending in a visible curve where the thighs begin. Lowered underwear sits on the thighs, well below that curve. A man's is flatter and a little shorter.
  - Their top comes down to just above the seat, untucked over the waistband, which sits just above the seat too.
  - Your hand, or whatever's in it (the hairbrush, the wooden spoon, the paddle, the belt), hovering. Its shadow and size show the height as it rises and lands.
  - Clothes: up, or lowered to the knees; a skirt is lifted and rolled into a band at the waist. The top stays down, ending just above the seat.
  - Marks: by area and side, each a soft patch centred where the smacks land there; a cheek's fills the cheek, edge to edge. The patches blend, with no edge between areas, and the red deepens slowly, mottled so it never becomes one flat block.
  - The legs: each its own shape, with a line between them; thighs tapering to the knees; the lower legs lying past the edge of the picture, bending up at the knee toward you when they kick.
- **Faces** are 48×48 portraits in about twenty expressions, for conversations, the speech bubble and the spanking.
- **Everything is drawn in code**, through one renderer (`js/ui/pix.js`): no image files.
- **The UI** uses chunky pixel panels with notched corners and a pixel font. It's sized in whole UI pixels and laid out for one-thumb use.
  - Full-screen moments (a spanking, a forfeit, a marks check and cream, Snap, the jigsaw, the board game) are centred on the screen when they fit, and scroll from the top when they don't. What grows and shrinks as a line or a panel comes and goes holds its tallest, so the picture doesn't shift (`SceneView.steady`).
  - In a spanking or a marks check, the picture is as wide as the controls under it, edge to edge with the buttons, and as tall as that makes it. The controls are packed tight, and the side, the implement and their clothes have no heading of their own (the buttons say what they're for; a screen reader hears it), so a correction's full controls fit on a phone without scrolling, down to an iPhone SE. A play scene's colours take one more line, which fits all but the smallest; yellow's panel, while it's up, can make them scroll.
  - Along the top: who they are, the time, away, the sound and the menu. In the sandbox, away's place is taken by its clock (play, fast, pause), and it has no button of its own: its controls are in the menu.
  - In the room's top corner, over the fridge: your rules, and Look around (the magnifying glass). The first note over the room stops short of them.
  - The menu is in sections. *Sandbox* (only in the sandbox, which only its address reaches; the real game never mentions it): Sandbox controls, Correction test, Leave sandbox. *About*: About Subbi, How to play, Tutorial (the first-evening guide again; not in the sandbox), and Install on your phone (not once it's installed). *Settings*: Their terms, Marks, Less movement, Bigger text. *Save*: when a copy was last saved, then Save a copy (export), Open a saved copy (import), Start over.
  - **Keeping them safe.** Everything is in the browser's storage, and Safari clears a website's after a week or so without a visit unless it's on the home screen. So: *Install on your phone* says how, for iPhone, Android and a computer (with Android's own install button when the browser offers one); the game asks the browser to keep its storage (`navigator.storage.persist`); the Save section says when a copy was last saved; and a week after the last one (or after you met), a note over the room asks if you'd like to save one, put off for three days by its ✕. Not in the sandbox.
  - **Settings**, kept on the device, not in the save (`subbi.prefs`):
    - *Their terms* opens their terms page: what can be given, and with what (the paddle and the belt for later, or off limits). That's where what's on the table is set; it isn't a setting of its own.
    - *You* opens your page.
    - *Marks*, shown or hidden: hidden, the spanking and the marks check draw their skin without them. The marks are still there (they're still sore, the cream still helps, the check still says when they'll be gone); you just don't see them.
    - *Less movement* (on by default when the device asks for reduced motion): nothing nudges, slides or fades in the interface, and in the spanking they don't wriggle or jolt, and there's no burst where a smack lands.
    - *Bigger text*: the font a quarter bigger, kept to whole device pixels so it stays crisp (each of its pixels at least one device pixel bigger).
  - Along the bottom: Feed (a meal, a snack, a treat), Care (a bath, praise, a cuddle, cream while they're marked, and an early night while they're worn out in the evening), Play (whatever they like, where it's played) and Correct.
  - Talking to them is tapping them, not a button. So are the chores: the bed, the sink, the mess and the plant. Their thought bubble is its own tap, for what it means.

## Milestones
1. **The engine.** *Done.* Port `pain`, `talk`, `grow` and the line structure. Take the correction logic out of `session.js`. Write the needs, rules, brat and memory systems, and the clock with catch-up. All of it tested headless with `node --test`, plus a balance harness (`tools/simulate.js`) that plays each way of looking after them over weeks.
2. **A vertical slice.** *Done.* The 18+ gate, the creator, the terms conversation, the studio room, needs and care actions, about five rules, all four ways of catching, all four kinds of bratting, the discipline menu with an interactive spanking (hand and hairbrush), aftercare, memory-driven lines, save and export, away mode, and installing as a PWA.
3. **Notifications.** *Done.* Web push through a small server (`server/`, a Cloudflare Worker) that sends what the app has scheduled. See "Notifications" above.
4. **Play and economy.** Coins and trust milestones, a shop, dress-up, decorating, and the first mini-games.
5. **Release.** More rules, consequences and implements; hosting; the terms and privacy pages; polish.

## Tuning notes from milestone 1
- With attentive care, trust gets near its top within a month, and feelings reach about a third. Playtesting in milestone 2 should decide whether that's too fast for a pet you keep for months. (Feelings now start high and wear down instead: see "Tuning: feelings".)
- The severity of several breaches answered together is capped at what a firm spanking within the default limits can match (3.3), so a fair answer is always possible.
- Thorn's pain model reaches the edge in about a minute only when it's firm and steady (strength 1.5, pace 1.5, bare). At ordinary pace and strength, half a minute reaches about 0.2 distress. The scene's controls in milestone 2 should make pace and strength easy to reach.

## Tuning notes from milestone 2
- **Spanking pace.** Thorn's pain model is unchanged. At the default steady pace and firm strength, distress builds slowly:
  - about "flinching" after a minute;
  - "struggling" after two;
  - the hairbrush on bare skin only a little faster than the hand over trousers.

  That's Thorn's pacing for a long scene. On a phone it may want to be quicker, through higher defaults or a stronger implement weight. Playtesting should decide.
- **Scene restore.** A spanking cut off by the app closing is cancelled when the app next opens, and the breaches stay to be answered. It isn't resumed.

## Tuning after milestone 2
- **Spanking pace, quicker.** Playtesting found Thorn's pacing too slow for a phone. Three changes, each marked in `js/pain.js` with Thorn's value beside it:
  - the hairbrush is firmer, with a bigger share of ache: base 1.4 and sting 0.6 (Thorn: 1.15 and 0.68);
  - clothes take half as much off the ache as off the sting (Thorn: none off the ache);
  - the capacity is lower: 30 (Thorn: 70).

  At a steady pace and firm strength, the hand over trousers is "flinching" at about 35 seconds, "struggling" at about a minute, and at the edge at about two. The hairbrush on bare skin reaches the edge in under a minute. A test holds both (`tests/correction.test.js`).
  - The hand back over their seat comes more often (`js/correction.js`: 0.25 a second at full defiance; Thorn: 0.1), so it still shows up in a shorter scene.
- **The sandbox and the correction test** are for trying all this out (see the README). In the sandbox, `World.force` (`js/world.js`) makes anything happen through the engine's own paths: breaches, evidence, confessions, bratting, requests, talks, sleep and waking, the chores as they stand, and how they'll answer being told. So what you see there is what the game would do. A breach of the bed or washing-up rule left as evidence shows in the room: the bed unmade, a dish in the sink. Its clock is paused when it opens, and while it's paused the sub holds still where they are, whatever they're at; the button by the time plays it in real time, at 5×, 10× or 20×, and they carry on. The status line under their name says what they're at, as it does for real: the blue and the clock button are what show it's the sandbox. The sandbox's save is its own (`Save.SANDBOX`) and never touches the real one. Its cold comes as colds do, on waking for the day: asked for in the night they sleep on, and asked for by day they're up and about till the next morning (and *Get better now* calls it off). *Scrub bad memories*, for when something went wrong that you didn't mean, forgets corrections they thought unfair or harsh, their word or a red, being left alone ill, a deal or a later let lapse, and any serious talk; it clears their grudge and any sulk, and puts their feelings for you back where they began if they'd fallen. A talk it calls off leaves no probation. Their terms stay as they are, a withdrawn implement included: the Trust controls are for that.

## Tuning: getting by on their own
- **The balance test** used to check the brat pressure at the very end of a 28-day run. With pastimes keeping them up later, that moment can land at midnight while they're up late, when pressure is briefly at its highest. The test then checked the mean of the last week's daily readings (under 0.4) instead. (It's changed again since: see "Tuning: the harness's presence".)
- Across ten seeds and four styles under the attentive policy, breaches totalled 294, against 313 before they got by on their own. It isn't worse.

## Tuning: colds
- Over six runs of up to four weeks each (`tools/simulate.js`): attentive, 3 colds in 166 days (about one every eight weeks); busy on weekdays, 3 in 166; neglected, 4 in the 34 days before they ended it (about one a week). Mostly it's being left grubby and worn out that does it.
- While they're poorly, neither the harness nor the game holds them to the rules, so a cold costs a day or two of rules being kept, and nothing broken.
- Being poorly used to cost fun as well (a hundredth an hour on top, with nothing to do): an attentive player's sub came out of a cold with fun near zero. Now, at a book or the telly in bed about 60% of their waking hours and at nothing the rest, a day of it alone costs about 0.15. Over sixteen seeds of three weeks, attentive, the last week's bratting pressure is unchanged (0.16–0.29 by style, either way, within the runs' own spread).

## Tuning: feelings
Over eight runs per way of looking after them (`tools/simulate.js`, four seeds by two styles, with the harness counting you present only while you're there: see "Tuning: the harness's presence"):

| How they're looked after | Feelings for you |
|---|---|
| Attentive | Keep and deepen: about 85% at a week, 89% at three weeks, all the way up by eight. |
| Busy on weekdays | Hold where they started, at about 81%, for all eight weeks. |
| Unfair now and then (`unkind`: a consequence for nothing about one visit in ten, under 1.5 a week) | Wear slowly: 77% at a week, 64% at three weeks, 38% at eight (the worst run 20%). Two runs in eight ended, one on unfairness and one on slack. That's the case this track is for. |
| Unfair (three in ten visits) | 63% at a week, 52% at three weeks. Every run ends on unfairness, between 8 and 23 days in, with feelings at 32–47%. |
| Neglected | They leave on neglect at about six days, with feelings at 64–70%. |
| Harsh | Four in eight end on harshness within three to six days, at about 70%, and one at eleven days. The other three last three weeks or so, worn down to 5–13%, and one of those ends on hurt. |
| Lenient | They end it on slack at 8–11 days, feelings untouched at 80%. |

## Tuning: the harness's presence
- **What was wrong.** The harness used to run the whole time between visits as if you were in the room (`World.tick`). So attention drained at the present rate all day, and nothing broken while you were out was left for you to find. It wasn't what playing looks like.
- **Now** it catches up between visits the way the app does when it's opened (`World.advance` with `present: false`), and counts you present only for the ten minutes before each visit (`ARRIVE` in `tools/simulate.js`).
- **What playing looks like, measured that way** (eight seeds, four weeks, visits at four times a day, plus evenings only):
  - 0.3–0.7 breaches a day, and a correction about every other day;
  - 68–95% of breaches dealt with;
  - brat pressure at 0.1–0.3 a day with attentive care, 0.5–1.1 with evenings only.
- **The balance test** now runs each style over three seeds. Every week's mean pressure must be under the brat threshold (0.5), and the overall mean under 0.35. A harsh run can end on hurt as well as harshness.

## Tuning: out at work
Out at work against left at home, 28 days, six seeds for each of the three styles. The visits are the same for both: 8:00 and 21:30 on weekdays, and 12:30 and 18:00 as well at weekends (the `absent-weekdays` and `working` policies). Then again with an 18:00 visit on weekdays, as when you get home from work.

| | Attention at 18:00 | Attention at 21:30 | Structure at 21:30 | Brat pressure at midnight | Bratting a week | Breaches a week | Feelings at day 28 |
|---|---|---|---|---|---|---|---|
| Left at home, visits 8:00 and 21:30 | – | 0.00 | 0.59 | 0.25 | 3.1 | 2.6 | 81% |
| Out at work, the same | – | 0.19 | 0.75 | 0.19 | 0.8 | 2.0 | 88% |
| Left at home, home at 18:00 too | 0.09 | 0.45 | 0.68 | 0.22 | 1.4 | 1.9 | 86% |
| Out at work, home at 18:00 too | 0.47 | 0.62 | 0.75 | 0.19 | 0.5 | 1.5 | 89% |

A working player who comes home at six finds them a little short of attention, not starved of it, and they brat about as often as for the attentive player who looks in four times a day (0.5 a week). None of the runs ended. Structure first drained at the full rate while they were out, with none of the rules kept at home to put it back, so it ran lower than for a sub left at home (0.55). At 0.4 of the rate it ran high (0.85) and they hardly bratted (0.3 a week), which made too quiet a game. At 0.7 it sits in between.

## After the review
- **Times** are picked from an hour and a minute list (in fives), not the browser's time box, which some locales cut off on a phone ("11:0…").
- **Greetings** follow the time of day, with a night one from 22:00 to 05:00. While they're sulking there's no fond greeting. Just after you've met they open with one of their own ("So. Here we are.").
- **"How’s your day been?"** waits until a few hours after you've met, as it already did after the last time you asked.
- **The greeting card** sits low in the room if, at the top, it would cover the buttons.
- **The status line** uses shorter words so it isn't cut off on a phone ("Waiting to be tucked in", "Up late with the telly").

## The first evening, guided
A new player meets a sub with no idea what to do. So the first evening, after the terms, has a guide: a chip over the room, one step at a time, each done by doing it, not by reading about it.
1. **Talk:** tap them.
2. **Needs:** tap the bars along the top.
3. **Care:** praise them, or a cuddle (or anything from Feed, Care or Play).
4. **Rules:** your rules are the list at the top of the room, and they'll test them.
5. **The test:** about twenty seconds later (once they're free: not asleep, out, busy or ill), they break a small rule in front of you, in their own words. It's the treats rule if you have one (a treat taken without asking, and seen eaten); if not, manners, tidiness, the bed or a chore. With none of those, this step is skipped. It happens only once per sub (`World.firstTest`).
6. **Correct:** deal with it. The step ends once nothing is left to answer for, which letting it go also does.
7. **After:** a last chip says they live on while you're away; tapping it opens *How to play*.

The ✕ on the chip skips the guide. The menu has the guide again (*Tutorial*), and *How to play*: one sheet that covers real time and Away, talking, their needs, the room, rules and catching, correcting and fit, their marks, their word, the notes over the room, and About them. While they're asleep or out at work, the chip says the guide carries on when they're up, or home. The guide isn't in the sandbox, and saves from before it don't start it.

## Open questions
- **Art.** By default I'll draw the sprites in code as palette-indexed data. The pipeline will also take PNG sprite sheets (for example, Aseprite exports) if you'd rather bring in an artist later.
- **Hosting.** Some static hosts' acceptable-use policies restrict adult content with nudity. Choose a host before the public release, including where the push server will run.
