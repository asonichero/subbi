# Intimacy: the plan

**Built** (js/world.js, "Intimacy: drive, bids, and the fade"; tests/intimacy.test.js). The plan as it was agreed, kept for reference; how it was built and the decisions taken are at the end.

## The idea
Under the Intimacy term, a cuddle can go further than kissing. The game never shows it: the screen fades to black and comes back afterwards. It can happen at any time of day. It's tiring, and by day it leaves the bed unmade. Each sub has a hidden **drive** that works with *Wanting more* and with what they've come to expect. With drive and energy left over, they may ask to go again, with no daily limit. Left full for a day, an unmet drive makes them likelier to act up.

What it isn't:
- **Never shown or described.** It's only ever a fade to black and what comes after. The lines stay discreet.
- **Never without a yes.** Each time is a bid, theirs or yours, and either of you can say not now. A no to your bid costs you nothing. Turning theirs down costs only a small pout.
- **Never tied to discipline.** It's never offered as a reward, a forfeit, a race card, a settling up or a consequence. It's not available after a correction until aftercare is done, or during role play. It never clears a grudge: talking it through does that, as now.
- **Their word.** Red stops anything, right up to the fade.

## What's there now (built)
- **The Intimacy term**, indented under Kisses ("Kissing properly, and wanting more"), is off to start. Adding it asks them, and they say yes only with trust (`TERM_TRUST` 0.6), warm feelings, fondness and no grudge.
- **Behind it:**
  - *Wanting more* past 0.4;
  - kissing properly;
  - stopping just short, and closing the gap;
  - stolen kisses.
- Everything below sits behind the same term. With Intimacy off, none of it exists, drive included, and nothing mentions it.

## When it can happen
At any time of day, when you're both home and they're awake. They say not now if any of these apply:
- **Out or busy:** they're at work or out; in a game, a scene or role play; or in corner time or lines.
- **Unwell:** they're poorly.
- **Not warm with you:** hurt or guarded, sulking, or holding a grudge. These are the same tests as a kiss on the lips: warm, trusting, fond, resentment under 0.2.
- **After a correction:** there's been one that day and aftercare isn't done yet.
- **Too tired:** rest under 0.3 ("I'm shattered").

## Bids
- **Theirs, in a cuddle.** They ask once *Wanting more* has been full for a while. The higher their drive, the sooner: about a minute at high drive, two or three at middling, and not at all below 0.4. For example: "…Come to bed with me?"
- **Theirs, at bedtime.** Sometimes, when you tap the bed to tuck them in, they ask instead of settling down. This doesn't happen below drive 0.5, and gets up to about one evening in two at full drive. It's likelier after an evening cuddle that left *Wanting more* high.
- **Theirs, from drive alone.** With high drive they ask for a cuddle more often (the existing ask, `ASK_CUDDLE_AT`), and in it *Wanting more* climbs quickly.
- **Yours.** In a cuddle, once *Wanting more* is up, there's a *Come to bed* option, and the same at tuck-in. Their answer depends on their drive:
  - high (0.6 or more): yes, gladly;
  - middling: yes if *Wanting more* is at half or more;
  - low: "Not right now."
  A no is never a cost to either of you, and you can't press or ask again straight away.
- **Turning theirs down.** "Not now" is fine. It costs a small pout and *Wanting more* falls back. It only counts towards going without if their drive stays full.

## The fade
- **By day:** the curtains are drawn (the room's lights-out look by day), the screen fades to black, and it comes back about 45 minutes later on the same afternoon. The clock moves on by that much. Nothing skips to night.
- **By night:** the fade leads into the tuck-in conversation as usual, opened by a soft line from them, for example: "*curled up against you* …Night."
- **Afterwards by day:** if it's left them tired (rest under about 0.5), they doze off in the bed for a while, using the day's nap. Otherwise they get up after a few minutes.
- **What it gives:** attention topped up, a little trust and warmth in their feelings for you, and *Wanting more* settled.
- **The day log stays discreet:** "An afternoon in bed together." by day; "An early night together." by night.
- **The first time is remembered**, as the first kiss is.

## Tiring
- Each time costs as much rest as four or five hours awake.
- At night they fall asleep soon after the tuck-in talk.
- Low rest is the natural limit: below 0.3 they say no. Going again needs a bit more (see below).

## The bed, by day
- By day it leaves the bed unmade, drawn rumpled, and it stays that way through any going again.
- It's a chore like the morning's bed: they may make it themselves (tidy sorts soon, others maybe not), or you can tell them, help, or remind them.
- It's not a breach of the bed rule, which is about the morning.
- At night it's no extra mess: the bed is made in the morning anyway.

## Drive
- **Hidden.** A level from 0 to full, like their needs, but never shown as a meter: you see it in how they act. The sandbox shows the number.
- **A trait.** A new trait, *drive*, alongside needy, playful, appetite and tidy in the creator and in *Change {name}*. Middling by default.
- **How it builds.** Slowly through the day, half as fast asleep, faster when they're well rested and slower when tired. Kisses and cuddles nudge it up, kissing properly most.
- **What they've come to expect.** How often it's happened lately, averaged over about two weeks (a half-life of about a week), scaled so that once a day is the top. The more they've come to expect, the faster their drive builds. Expectation follows whatever the pattern is, up or down, so a quieter fortnight leaves them expecting less.
- **With Wanting more.** The higher their drive, the higher *Wanting more* starts in a cuddle, the faster it climbs and the slower it fades. With low drive they enjoy the cuddle without pushing for more.
- **Spent.** Each time takes about a quarter of their drive.

## Going again
- Afterwards, if they've drive left (half or more) and energy (rest 0.4 or more), a few minutes later they may ask to go again, for example: "*curled up against you* …Again?" You can say yes or not now.
- There's no daily limit. Each time takes drive and rest, so it stops on its own. From full drive and well rested, it's about three times before they're shattered. A night's sleep brings the energy back.
- It works the same at night: going again comes before the tuck-in talk.

## Going without
Both of these only start when their drive has been full and unmet for a day or more, because bids were turned down or nothing happened. Both end the next time it happens, and both stay gentle.
- **Their feelings.** Their feelings for you dip slowly, with a cap, and they mention it now and then: "It's been a while…"
- **Acting out.** It adds to brat pressure, as being spoilt does. The push grows slowly the longer it's left, then levels off. How it comes out depends on how things are between you:
  - **Warm and fond:** mostly cheeky bratting in fun, after your attention and wanting to be caught.
  - **Otherwise:** restless sass and mischief.
  - **Recently turned down:** a sulk is likelier.

  Each act is answered as now: firmness for sass, play for boredom, attention for a sulk. Answering an act well settles that act, but the extra push from drive stays until their drive is met, or until their expectations settle to the new pattern over a couple of weeks.
- **Never the answer to acting up.** Intimacy isn't offered as a way to deal with it, and after a correction it waits until aftercare is done.

## Numbers to start with
To be tuned by simulation, as other balance was.

| What | Start at |
|---|---|
| Drive built an hour, awake | 0.025 × (0.5 + trait) × (0.4 + 0.6 × expectation) |
| Asleep / well rested (rest 0.6+) / tired (under 0.3) | × 0.5 / × 1.2 / × 0.5 |
| From a cuddle with kisses / a minute kissing properly | +0.02 / +0.01 |
| Drive spent each time | 0.25 |
| Rest spent each time | 0.2 |
| Their bid in a cuddle | *Wanting more* full for 60 s (drive 0.8+) to 180 s (drive 0.4); none below 0.4 |
| Their bid at bedtime | none under drive 0.5; up to one in two at full |
| Going again | drive 0.5+, rest 0.4+, a few minutes after |
| Too tired to want to | rest under 0.3 |
| Doze after, by day | rest under 0.5 |
| Expectation | weighted count, half-life 7 days; once a day = 1 |
| Going without starts | drive full for 24 h, unmet |
| Feelings dip while going without | −0.01 a day, at most −0.08 |
| Brat pressure while going without | +0.05 at 24 h, rising to +0.15 by 72 h |
| The fade, by day | about 45 minutes |

## Sandbox
- Drive and expectation shown in the panel.
- Buttons: *Drive full*, *Drive full for a day*, and *Tired*, to try the bids, going again, going without and saying no.

## Older saves
- Drive starts at middling, and expectation at nothing. The drive trait is middling, and can be changed in *Change {name}*.

## Still to decide
1. **The term's wording.** "Kissing properly, and wanting more" doesn't say it can go further. Suggested: "Kissing properly, and more (never shown)". Older saves with Intimacy on would be covered by the bid each time; or they could be asked again once.
2. **Your bid's place.** In a cuddle once *Wanting more* is up, and at tuck-in. Is anywhere else wanted, such as tapping them in the room?
3. **The bed rule.** Should a daytime unmade bed ever count against it (for example, still unmade at bedtime)? Suggested: no.

## As built
- **The decisions:**
  1. The term now reads "Kissing properly, and more. Never shown: the screen fades to black." Older saves with Intimacy on aren't asked again: every time is a bid either of you can say not now to.
  2. Your bid is in a cuddle (*Come to bed?*, once *Wanting more* is half up) and at tuck-in (*Stay with {them}*). Nowhere else.
  3. A daytime unmade bed never counts against the bed rule. Made that morning, the rule's been kept; unmade by day, it's a chore they see to (tidy sooner).
- **Drive** is set on the terms page, under Intimacy, as a slider (middling to start), in the creator and in Change their terms. There's no separate Change page for traits.
- **By day** the screen goes black for the afternoon in bed (45 minutes, real time), with a line saying when you'll both be up; the app can be closed meanwhile. The room is left as on a walk. After, they doze if it's tired them, or are up; with drive and energy left, a chip and a question, *Again?*, open for 15 minutes.
- **By night** it's black a moment ("Later."), then their line, maybe *Again?*, and they're tucked in.
- **Sandbox:** Drive full, Drive full a day, and Tired (only with Intimacy on); the drive, what they expect, and hours going without, under In fun.
- **Balance** (a fortnight, needs kept up): left alone, drive fills by day three and going without starts on day four. Together most evenings, it sits between 0.65 and 0.85 while their expectation climbs past a half.
