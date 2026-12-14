# Subbi

An adult virtual pet: a submissive you create and look after, who needs care, play and discipline, keeps (or breaks) the rules you set, and remembers. It's a mobile-first installable web app in a Stardew-like pixel-art style, with its correction engine ported from [Thorn](https://github.com/asonichero/Thorn). 18+ only.

The design brief is [`docs/design.md`](docs/design.md).

## Where it's got to

Milestone 1, the engine, is done: everything the game decides.

Milestone 2, the vertical slice, is playable on a phone:
- the 18+ gate and the creator;
- a guided first evening (talk, needs, care, then a small rule broken in front of you to correct), and *How to play* in the menu;
- the terms conversation;
- the room in real time: their day, needs and care, the rules being kept and broken, all four ways of catching and all four kinds of bratting, and bratting in fun from a sub who trusts, minds and loves you (cheek to be caught, where what's fair is lighter, and which you can say they'll answer for later: owed a day);
- getting up: the bed made and a shower, in the order and as soon as how tidy they are has it;
- suggesting something to do, by tapping it in the room: the telly, a game on the computer, a book from the shelf (or the one on the bedside table), or patience, drawing or the jigsaw at the table; a suggestion they can turn down without being naughty (low, busy with their own, or they'd rather something else), and asking again straight after a no costs a little;
- Snap at the table: a game with you, tap to turn, Snap! to take the pile; they may cheat in fun (to be caught: one breach in fun, answered now or later) or in earnest (behind, and a breach if you catch it), and every cheat shows a clue; they gloat or sulk, remember a run, and notice if you let them win;
- a jigsaw at the table: four by four, turns from a shared pile, one piece in to start; they may hide a piece, brazenly or subtly, in fun or in earnest; Hands! to catch it, and if you don't, at the end they own up or play dumb (show me your hands, or let it go, and it turns up down the side of the sofa);
- their drawings: drawn on screen, better with practice, each with the bit they weren't sure of; a proud one brought to you to praise, keep, or put on the fridge (three at a time, shown on its door); how long a drawing takes goes by its subject, their skill, a little luck and their mood, and it's carried on over sittings (theirs, or time together with you), and at the end of each they show you how far it's got;
- time together as a focus timer: the telly, a game, a book or a drawing, started or joined, for as long as you choose; a bar fills while you stay in the app (the screen kept on), they get the share of it you stayed for, leaving is only less, and at the end they may ask for five more minutes;
- the chores, kept on top of as they go, as tidy as they are (with a rule, as they mean to keep it, and let pile up when they don't), and seen to by tapping things in the room: the bed, the sink, the mess and the plant; done where they're done, item by item for the mess, or through a fade to black when you tidy together;
- doing well, shown: the rules they kept while you were away in the summary, a reminder to praise them, if you haven't for a while, after a rule kept or something done as you asked (praise counts for more just then; an ✕ puts it away), and kept rules in Lately; and a hint, on coming back, that something in the room isn't right;
- their needs explained: tap the bar of needs to see what each one is and what fills it;
- talking it over: how their day's been (what they've done, anything they need to tell you, and what's still to do), and at bedtime, anything to tell you before they sleep; owning up when asked counts in their favour, and saying nothing that's later proved is a lie;
- bedtime (they turn in a little before the rule's time, or sooner worn out; tuck them in, and they sleep soundly), sending them to bed by tapping it when they're up past their bedtime (they can still refuse, if they're naughty enough), waking them from their usual time by tapping the bed, and colds (run down, they wake poorly, and get over it sooner for being looked after);
- out at work, if you set it: on weekdays, from and till the times you give, they walk out of the front door and back in at it; nothing happens at home meanwhile, they miss you more slowly, and a rule that came due is seen to when they're home;
- sound: short bleeps, made in the browser, and in a correction the smacks as they land (each implement its own, muffled through clothes; never a voice), with a switch next to the menu, and beside their state in a correction;
- the discipline menu, with an interactive spanking across your knee, seen from above, with the hand or a hairbrush, and the paddle and the belt once there's trust: agreed for later in their terms, raised when it's earned, and taken back if they use their word with one; About them shows what's ahead;
- what they remember, said back to you: the same rule broken again and how often, a run without breaking one, the anniversary of the day you met, the implement last time, nights running tucked in;
- their feelings for you: they come with them, start high, and wear down with unfairness, harshness, grudges, neglect and being left ill; kept steady, they mend; hurt, it shows, and nearly gone, they keep their distance;
- their marks, looked at and seen to: a marks check over your knee (they may do as told, with attitude, or refuse) that says how the marks stand, when they'll have faded and when they'll stop being tender; cream from Care, or as a spanking ends, eases sitting down for four hours, and they heal twice as fast meanwhile, the marks and the tenderness after them; and, sore, they may ask for some;
- aftercare, the serious talk, and the ending;
- save, export and import, away mode, and installing as an app (PWA).

For trying things out there's a **sandbox** and a **correction test**. Neither is mentioned in the game itself: the sandbox is reached by its address, and both are in its menu, under *Sandbox*:
- **The sandbox** (`?sandbox`) has a sub of its own, with a save kept apart from the real one. Time stands still there until you play it: the button by the time plays it in real time, at 5×, 10× or 20×, or pauses it. It's paused whenever the sandbox opens, and it keeps running while a sheet is open. You can also skip it: by 5 minutes up to a day, or to a time of day, with you in the room or out. Its panel (Sandbox controls, in the menu) does three things:
  - it sets their needs and where things stand between you;
  - it makes anything happen now: a rule broken (caught, leaving evidence, owned up, or got away with), any of the four kinds of bratting, a request (or asking for some cream), a serious talk for any reason, bed, a nap, waking, staying up late (at whatever they'd choose, or the telly, a game, a book, cards, drawing or a jigsaw), taking the telly or a game back while grounded (in front of you, or not), paging you, mess and marks, what they do with their own time (TV, a game, a book, patience, drawing, a jigsaw, or stop), the chores (the bed made, half made or not, the dishes in the sink, how the plant's doing) and how they'll answer the next time you tell them to do one (or send them to bed), and a cold (or getting over it);
  - it opens the correction test.
- **The correction test** (`?sandbox&test`) goes straight into a spanking of the sandbox's sub. You set how they resist, their defiance, trust and pain tolerance, the hand or the hairbrush, how they start dressed, and any marks. When it's over you see how it went, and nothing is kept.

## Run it

```
npm run serve         # then open http://localhost:8124 (?sandbox for the sandbox, ?sandbox&test for the correction test, ?dev=1 to skip real time)
npm test              # every module, the art headless, a headless spanking, the world over weeks, and the balance
npm run sim           # the balance harness: npm run sim -- <policy> <days> <style> <seed>
npm run sheet         # the art into .scratch/<what>.png to look at: npm run sheet -- avatars|scenes|portraits
```

No build step and no runtime dependencies. Each file in `js/` works from a `<script>` tag and from `require` in Node, as Thorn's do. The service worker caches everything, so once opened it works offline; the save never leaves the device.

## The engine

| File | What it is |
|---|---|
| `js/world.js` | The world: one sub, one room, your rules, on your clock. Catches up on time away in five-minute steps, the same way every time for the same save. Their day (sleep, being tucked in, waking or being woken, colds, washing, a nap some afternoons, getting by on their own when you're not there: something from the fridge, a wash in the evening, their own time: TV, games at the desk, a book from the shelf, read in bed some nights, or cards, drawing or a jigsaw at the table), the chores (the bed, the washing-up, the mess, the plant) and what they say when you tell them to do one, rules coming up and being kept or broken, bratting, evidence, confessions, consequences, aftercare, and whether the arrangement holds; their marks: how they stand, a check, the cream (which eases them, and fades them faster, for four hours) and asking for it. Away mode stops the clock. |
| `js/sub.js` | The sub, as the creator makes them (Thorn's `cast.js` as a profile). Adults only: it refuses anyone under 18. Thorn's four ways of resisting as styles (*Drifts*, *Argues*, *Bargains*, *Manages it*), their reasons, their word, the limits they agreed to, hidden likes, and Thorn's `grow`. |
| `js/needs.js` | Fed, rest, clean, attention, structure and fun, draining in real time, and the care that puts them back (with diminishing returns). Their own pastimes keep fun up, to a point. |
| `js/rules.js` | The rule library: bedtime, the morning check-in, asking before treats, the bed made, a tidy room, no back-talk, no telly at meals, the washing-up, a daily shower; and those always in force: telling the truth, taking a consequence once it's given, keeping to a grounding, and doing what you're asked. The chance each is broken, the evidence it leaves, and how consistency holds it. |
| `js/brat.js` | Brat pressure (left grubby adds a little), and the four ways it comes out (sass, deliberate rule-breaking, mischief, sulking); what each responds to. |
| `js/discipline.js` | Consequences and whether they fit: severity against weight; fair, harsh, lenient or unwarranted; letting a breach slide; aftercare's gains. |
| `js/correction.js` | A spanking: Thorn's `session.js` logic without the 3D. Runs, pace, strength, side and area; the pain model, marks and clothes; agitation and the fight going out of them; defiance, covering and the wrist held; the break; their lines; their word, which stops it at once and can't be overridden; it starts on the cheeks; ending it puts the hairbrush down, then soothes with the hand, then dresses them; cream, soothed on while they're bare, and whether it counts; and the result. |
| `js/lines.js` | What's said: line packs by style, filled for the sub (any pronouns) and from memory, dealt like Thorn's. The terms, aftercare (for `talk.js`), the room, bratting, confessions and denials, the serious talk. |
| `js/memory.js` | The event log, with salience that fades; counts and firsts; what you've found out about them. |
| `js/save.js` | The save as versioned JSON, on the device, exported and imported (an import is refused unless the sub is an adult). An older save is moved forward a version at a time. |
| `js/rng.js` | The seeded RNG the save carries. |
| `js/pain.js`, `js/talk.js` | Thorn's, unchanged. |
| `js/snap.js`, `js/puzzle.js` | The games at the table, as rules alone: Snap (the deal, the turns, snapping, the three cheats and calling them) and the jigsaw (the pile, the turns, their manner, hiding a piece and Hands!). Their screens are `js/ui/snap.js` and `js/ui/puzzle.js` (the four pictures, and the pieces cut from them). |
| `tools/simulate.js` | The balance harness: plays a sub's life against a way of looking after them (attentive, busy on weekdays, neglectful, lenient, harsh, unfair) and prints it day by day. |

## The screen

All the art is drawn in code at a low resolution and scaled up in whole-number steps, so it stays crisp: no image files apart from the app icons.

| File | What it is |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | The page, the install manifest, and the offline cache. |
| `js/ui/app.js` | The app:<br>• the gate, the creator and the terms;<br>• the first-evening guide (a chip, step by step) and *How to play*;<br>• the room screen: their needs, what they're doing, what needs you (as chips); along the top, who they are, the time, away, the sound and the menu; in the room's corner, your rules and Look around; the menu in sections (Sandbox, in the sandbox only; About, with how to install it; Settings: their terms, marks shown or hidden, less movement, bigger text; Save, with when a copy was last saved, and a reminder a week on); along the bottom, Feed, Care, Play and Correct;<br>• tapping them: talking to them, which is care, or, a few hours on from the last, asking how their day's been (what they've done, anything to tell you, what's still to do: do it now, or make sure they do); at cards, a game, a jigsaw or the telly, they ask you to join them instead (joining is play); at a drawing, they show it to you to praise, and you can sit with them; at a book, they put it down where they are, talk, and go back to it; up late, at anything, it's past bedtime: Bed. Now. (as tapping the bed), or leave them to it;<br>• the flows for evidence, bratting, requests, consequences, the spanking, what follows it (lines, corner time, privileges, bed, or end it there), aftercare (one answer of three; none after a warning; after an early night, the next morning) and the serious talk;<br>• the chores, by tapping the bed, the sink, the mess or the plant: what it shows (and any rule it breaks), then what to do about it (tell them to do it now, help, remind them, ask about the plant or water it yourself), and how they answer (they do it, with attitude, later, by half, for a game with you, or not at all);<br>• bedtime and mornings by tapping the bed: tucking them in, in their first while in bed, and asking if there's anything they want to tell you about today; waking them, from their usual time; and, poorly, what helps (soup, a talk, a cuddle);<br>• their marks: "Let me see your marks" whenever you tap them while they're marked and up and about, whatever they're at (a chat, a game to join; not a drawing they're showing you, up late, or in bed), Cream in Care, and their asking for it, each through the marks check;<br>• the sheets for feeding them, care (a bath, praise, a cuddle, and cream while they're marked), play (two rows of icons: time together along the top, Watch TV, video games or drawing; the games below, Snap, a jigsaw or a board game; where the game is: the sofa, the desk, the table or the rug; with a reminder, while they're grounded, before a treat, a film or a video game), rules, what you know of them (and changing who they are), away, and save/export;<br>• catching up when you come back;<br>• the sandbox (a sub outside time, with its own save and a panel that makes anything happen) and the correction test. |
| `js/ui/pix.js` | The pixel renderer. Shapes are drawn into a buffer of materials, then rendered with outlines, shading, light and cast shadows from each colour's ramp. |
| `js/ui/avatar.js` | The sub in the room, Habbo-style:<br>• hand-drawn parts layered front and back;<br>• standing, walking, sitting (facing you, or side on, with their legs out in front) and sitting on the floor;<br>• four hairstyles, tops, trousers, shorts or a skirt;<br>• Habbo's big head and short legs, kept to an adult's proportions (about 3½ heads, with a jaw), never chibi;<br>• to the room's scale (3 cm a pixel, the door 1.9 m): a woman about 1.6 m, a man about 1.77 m. |
| `js/ui/room.js` | The studio, in the nineties, at 3 cm a pixel (the door 1.9 m):<br>• bed, kitchen, table, sofa and rug, a CRT TV on its unit, a desk with a computer, a shelf of books, the front door (spyhole, letterbox and mat), a phone on the wall by it (they page you from it), a clock radio;<br>• the bathroom, out of sight through the right-hand wall between the desk and the kitchen: they go off through it, steam drifts back while they're in the bath or having a wash, and the status says so;<br>• the sky, the clock, and the light (the room's lights after dark; lights out in bed, with the bedside lamp while they're awake; up late at the telly or a game, only the screen);<br>• where they go and what they do there (paths kept out of the furniture);<br>• evidence lying about, mess, the chores as they stand (the bed made, half made or not; the sink filling a meal at a time; the plant drooping, yellowing and dying) and done (the bed made, the washing-up, the plant watered), what you can tap (the bed, the sink, the mess, the plant), a chore shown as it was till they've walked over and done it (the mess a thing at a time; tidying with you, through black), in bed waiting to be tucked in (the lamp on, awake) or poorly (sitting up, tissues by the bed), and care played out (talking, praise, a cuddle, a snack or a treat where they are, sitting or standing; a game played with them where it's played: the sofa, the desk, or cards, a drawing or a jigsaw on the table);<br>• what they're thinking, in a bubble over their head: tap it (or point at it with a mouse) and a tooltip says what it means just then; a thought from something happening says so by itself, and tapping their head just after a thought has gone reads it back. |
| `js/ui/scene.js` | The close-up across your knee, seen from above:<br>• your lap and shoes;<br>• them across it;<br>• your hand or the hairbrush hovering, rising and landing;<br>• clothes up or lowered (a skirt lifted and rolled at the waist), and marks by area and side;<br>• cream: a sheen over the skin as it's soothed on;<br>• squirming, kicking, a hand back over their seat, the wrist held. |
| `js/ui/spank.js` | The spanking, played:<br>• the close-up and their face;<br>• what's said and a distress bar;<br>• controls for running and stopping, soothing, cream, pace, how hard, where, which side, with what, their clothes, and ending it;<br>• a cover prompt;<br>• their word, which always stops it. |
| `js/ui/check.js` | The marks check: them over your knee for a look, in the same close-up; clothes lowered, a caption that says how the marks stand, when they'll have faded and when they'll stop being tender, what they say, cream soothed on if you choose, and dressed again. |
| `js/ui/sound.js` | The sound: short square-wave tunes, and the smacks (shaped noise and a thump, one per implement), made with the Web Audio API, started by the first tap, with an on/off switch kept on the device. |
| `js/ui/figure.js` | The portraits: their face in every expression, for conversations and the speech bubble. |
| `js/ui/creator.js`, `js/ui/dialogue.js`, `js/ui/icons.js` | The creator (who they are, how they look, the rules, their terms and word), and the same again on one page, from their sheet, to change who they are later, terms and word included (all but the rules, which have their own sheet); the conversation box, centred over the room (their card on top, reacting while you speak; yours or the choices under it); the small icons. |
| `css/app.css`, `fonts/subbi-pixel.otf` | The look: pixel panels with notched corners, sized in whole UI pixels, and a pixel font built by `tools/font.js`. |
| `tools/sheet.js`, `tools/icons.js`, `tools/png.js`, `tools/font.js` | Tools for the art:<br>• `sheet.js` renders it headless to look at;<br>• `icons.js` makes the app icons;<br>• `png.js` is a small PNG writer;<br>• `font.js` builds the font. |

## How it plays out

From the harness, over 28 days, across the four styles and twenty seeds each:

| Way of looking after them | Outcome |
|---|---|
| Attentive: four visits a day, fair consequences, aftercare that learns what helps them | Together in every run; bratting low; trust near its top by the end of the month. |
| Busy on weekdays: two visits, four at weekends | Together in every run. |
| Neglect: never there | A talk by about day 3; they end it by about day 6. |
| Lenient: there, but never holds them to anything | Structure gone; a talk (*you said you'd hold me to it*), and they end it. |
| Harsh: the hairbrush, past the edge, every time | Resentment fills within days; a talk, dismissed; ended. |
| Unfair: consequences for nothing | A talk; put right; it happens again on probation; ended. |
