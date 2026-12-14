# Play: notes for the next stretch

Planning notes, not yet built. Your ideas, with additions.

## Three kinds of play
- **Pastimes:** things they do alone or alongside you (TV, games, reading, drawing, cards, puzzles). Fun rises slowly; attention barely moves. Started by them, or by you tapping the room:
  - the TV: a film (about 2 hours) or a show (about 30 minutes);
  - the computer: a game (they play and you watch, or you play together);
  - a book, out or on the shelf: you read to them, or they read to you (depends on their mood and confidence).
- **Active play:** with you. Mini-games, reading together, a film side by side. Better for attention, closeness and fun.
- **Dynamic play:** the power exchange. Its own menu, limited by their terms. Their safeword works throughout.

## Saying no without being naughty
- Low mood can turn down any pastime, and their needs or stats can turn down any dynamic play, with no penalty.
- Show it differently from defiance: a tired face, "can't face it tonight", and no breach.
- A low sub could offer something smaller instead: "Can we just sit?"
- Asking again after a no builds a little resentment, so taking no for an answer is rewarded.

## Joining them: a focus timer (built)
Settled: the focus timer is every pastime you start or join at the telly, the computer or a book. The table's pastimes stay as mini-games: left unfinished, they give half the attention.

Suggesting a pastime (built) has them do it on their own. Joining them is a focus session, like Hank Green's Focus Friend: the time you spend with them in the app is time you're focused.
- **Reading or a game:** they ask how long they'll read or play for, and your answer is the session's length.
- **The telly:** a film is too long to keep the app open for, so it's a prompt to watch the telly together for a set time that you choose.
- **Already at it:** joining them works the same way.
- **The bar:** a progress bar on screen fills as the time passes. When you leave, they get that share of the attention that joining them gives now (half the time, half the attention).
- **Five more minutes:** near the end they may ask for "just five more minutes", to keep you focused. Saying no has no effect, and staying doesn't raise the score past the full amount.

My additions, to settle when it's built:
- **The screen:** kept on with the Screen Wake Lock API, asked for by the tap that starts the session. It works on Android, in Safari, and in iPhone home-screen apps from iOS 18.4. It lets go whenever the app is left, so ask again on return. Battery saver may refuse it.
- **Leaving:** the browser says when the page goes out of view, so switching apps can end the session. A grace of a few seconds would forgive an accidental swipe.
- **The view:** a calm, dimmed room during the session, to save battery.
- **The end:** the timer keeps to the clock even if the phone sleeps. A chime plays at the end, but only with the app open: a web app can't alert you when it's closed without a server, and Subbi sends nothing anywhere.
- **Not possible in a web app:** blocking other apps, or a countdown on the lock screen.

## Mini-games
Snap is built (docs/design.md, *Snap, with you*): fair, in fun or in earnest; a clue for every cheat; one in-fun breach per game, raised after, and answerable later like any bratting in fun.

The jigsaw is built (docs/design.md, *The jigsaw, with you*): four by four, turns from a shared pile; a piece hidden, brazenly or subtly, in fun or in earnest; *Hands!* to catch it; at the end, owned up to or played dumb (show me your hands, or let it go and find it down the sofa later).

The race game is built (docs/design.md, *The race game, with you*): our own board of forty squares, shortcuts and slips; plain or house rules, with forfeit squares (swats, missed turns, asking nicely; a cuddle or a compliment owed to them); miscounting, brazen or subtle, and *Count!* to catch it; settling up after, the swats as play.

- Snap and Go Fish, plus:
  - **Cheat** ("I Doubt It"): the game is lying, so catching them is the game;
  - **Pairs**: easy to draw, and peeking is the natural cheat;
  - **Higher or lower**: quick, for a low mood.
- Cheating is fair play, playful or malicious:
  - hiding a puzzle piece, sneaking a look at your cards, lying about their own;
  - playful cheating reuses the bratting-in-fun urge (`playUrge`): getting caught is the point;
  - malicious cheating comes from resentment or defiance and is a real breach (perhaps a new "play fair" rule).
- Each cheat leaves a clue on screen (a glance at your hand, a count that doesn't add up), so catching it is your skill, not a dice roll.
- Traits show in winning and losing: a competitive sub as a sore loser or a gloating winner. You can choose to let them win.
- They remember results ("you beat me at Snap three times running").
- Left unfinished, a mini-game gives half the attention a finished one does.

## Drawings (built)
- Each drawing is a record: what it's of, how good it is, the part they're unsure of, and how proud they are. Every line about it comes from that record (they draw the plant, so they don't fret about the hands).
- A proud sub brings it to you when it's finished, instead of waiting until you check on them.
- Drawings are drawn on screen. Your answers: praise, thank them, or put it on the fridge.
- The fridge holds three. When it's full you choose which comes down, with the oldest suggested.
- A hidden skill improves with practice, so early drawings are rough and later ones better. They remember ("the one you put on the fridge").
- Never people: you have no avatar, so they draw what's around them (the plant, the window, the telly) or what they imagine (a cat, some flowers, a house by the sea).

## Dynamic play
- **Maintenance:** a regular slot set as a ritual alongside the rules (say, Sunday evening). It meets their need for structure and is never scored as punishment; aftercare still follows. Subs who need structure get restless if it's skipped.
- **Impact play for fun:** no fairness verdict. Instead you're judged on reading them: did you stop when they wanted, and match their mood? Sore marks make them say no.
- **Trialling new implements:** could become how the paddle and belt unlock, rather than trust alone.
- **They can ask:** a playful sub asks for a spanking for fun; one needing structure asks for maintenance.
- **Role play:** basic for now, expandable with outfits and shopping. Adult scenarios only (boss and late employee, officer and speeder, captured spy). No school, age or family themes, and nothing sexual.

## Building it
- One shared framework for every activity: who can start it, which needs it meets, its mood limit, how it's refused, how long it lasts, its room animation, its conversation, and what they remember.
- Order:
  1. tapping the TV, computer and bookshelf, and saying no from low mood (done);
  2. drawings and the fridge (done);
  2a. joining them as a focus timer (done);
  3. Snap, with cheating (done);
  3a. the jigsaw, with a hidden piece (done);
  3b. the race game, plain or house rules (done);
  4. the dynamic play menu, with maintenance;
  5. role play last.
