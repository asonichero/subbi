# Subbi

An adult virtual pet: a submissive you create and look after, who needs care, play and discipline, keeps (or breaks) the rules you set, and remembers. It's a mobile-first installable web app in a Stardew-like pixel-art style, with its correction engine ported from [Thorn](https://github.com/asonichero/Thorn). 18+ only.

The design brief is [`docs/design.md`](docs/design.md).

## Where it's got to

Milestone 1, the engine, is done: everything the game decides, with no screen yet. Milestone 2 is the vertical slice you can play on a phone: the creator, the terms, the room, care, the discipline menu and the spanking scene in pixel art.

## Run it

```
npm test              # every module, a headless spanking, the world over weeks, and the balance across ways of looking after them
npm run sim           # the balance harness: npm run sim -- <policy> <days> <style> <seed>
```

No build step and no dependencies. Each file in `js/` works from a `<script>` tag and from `require` in Node, as Thorn's do.

## The engine

| File | What it is |
|---|---|
| `js/world.js` | The world: one sub, one room, your rules, on your clock. Catches up on time away in five-minute steps, the same way every time for the same save. Their day (sleep, waking, washing, fending for themselves), rules coming up and being kept or broken, bratting, evidence, confessions, consequences, aftercare, and whether the arrangement holds. Away mode stops the clock. |
| `js/sub.js` | The sub, as the creator makes them (Thorn's `cast.js` as a profile). Adults only: it refuses anyone under 18. Thorn's four ways of resisting as styles (*Drifts*, *Argues*, *Bargains*, *Manages it*), their reasons, their word, the limits they agreed to, hidden likes, and Thorn's `grow`. |
| `js/needs.js` | Fed, rest, clean, attention, structure and fun, draining in real time, and the care that puts them back (with diminishing returns). |
| `js/rules.js` | The rule library: bedtime, the morning check-in, asking before treats, a tidy room, no back-talk, no phone at meals, chores, a daily shower; and the two always in force, telling the truth and taking a consequence once it's given. The chance each is broken, the evidence it leaves, and how consistency holds it. |
| `js/brat.js` | Brat pressure, and the four ways it comes out (sass, deliberate rule-breaking, mischief, sulking); what each responds to. |
| `js/discipline.js` | Consequences and whether they fit: severity against weight; fair, harsh, lenient or unwarranted; letting a breach slide; aftercare's gains. |
| `js/correction.js` | A spanking: Thorn's `session.js` logic without the 3D. Runs, pace, strength, side and area; the pain model, marks and clothes; agitation and the fight going out of them; defiance, covering and the wrist held; the break; their lines; their word, which stops it at once and can't be overridden; soothing, dressing, and the result. |
| `js/lines.js` | What's said: line packs by style, filled for the sub (any pronouns) and from memory, dealt like Thorn's. The terms, aftercare (for `talk.js`), the room, bratting, confessions and denials, the serious talk. |
| `js/memory.js` | The event log, with salience that fades; counts and firsts; what you've found out about them. |
| `js/save.js` | The save as versioned JSON, on the device, exported and imported (an import is refused unless the sub is an adult). |
| `js/rng.js` | The seeded RNG the save carries. |
| `js/pain.js`, `js/talk.js` | Thorn's, unchanged. |
| `tools/simulate.js` | The balance harness: plays a sub's life against a way of looking after them (attentive, busy on weekdays, neglectful, lenient, harsh, unfair) and prints it day by day. |

## How it plays out

From the harness, over 28 days, across the four styles and twenty seeds each:

| Way of looking after them | Outcome |
|---|---|
| Attentive: four visits a day, fair consequences, full aftercare | Together in every run; bratting low; trust near its top by the end of the month. |
| Busy on weekdays: two visits, four at weekends | Together in every run. |
| Neglect: never there | A talk by about day 3; they end it by about day 6. |
| Lenient: there, but never holds them to anything | Structure gone; a talk (*you said you'd hold me to it*), and they end it. |
| Harsh: the hairbrush, past the edge, every time | Resentment fills within days; a talk, dismissed; ended. |
| Unfair: consequences for nothing | A talk; put right; it happens again on probation; ended. |
