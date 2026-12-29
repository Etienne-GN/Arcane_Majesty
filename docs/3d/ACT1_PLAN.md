# 0.71 — Act I as a player (started 2026-12-28)

Act I = chapters 1–3: Echoes of Stone (the study), Dreamweaver's Call (the vision), The Scholar's Life (the Forbidden Archive, on the
Citadel) and Odyssey's Dawn (the East Road, Oren). Goal: someone new, on a phone, always knows what to do and where to go, and wants to go on.

## Found on paper (2026-12-28, before playing it through)
1. **Nothing teaches the controls**: no hint for moving, looking, using a thing, hitting, casting, hopping.
2. **Nothing points the way**: the map's markers (mapview.js `markers()`) hold places, doors and stations — never the quest's next step.
   The step's text says where in words only ("the study, top of the tower"; "below the Citadel's Great Library").
3. **No fight is planned before the East Road** (three void-stalkers, chapter 3's end): four quests of reading and walking first.
4. **Age slip**: prologue.js `compass` says "for your fortieth year"; Eldrin is 34 (book ch. 4).
5. The high road's view (game/highRoadStory.js) falls on chapter 3's trip to the Archive: the title of the act. Built.

## To do
- [x] A1 (DONE 2026-12-28: src/game/actOne.js (move, look, gold mark, use, fight, dodge, sprint, journal); only a hero just begun; Options › Controls › First hints.) First hints: one line each, when first needed, gone once done, never again in that save (flags); off in Options. Touch, keys, gamepad.
- [x] A2 (DONE 2026-12-28: a gold star on the minimap (on the rim with the distance), on the world map, and floating over the spot when near; in the tower it leads by the ladders; before the view is seen it leads to the high road. Options › Controls › Next step.) The way: the active step's place on the map and minimap (gold), at its edge when far. After the vision it is Eldrin's own
      needle ("a compass whose needle has been nailed to the page"). Steps → places in one table, checked against the maps.
- [x] A3 (DONE 2026-12-28: "Boars under the Oaks" (2 boars, 60 XP), offered on stepping out after the vision.) A first small fight near home, by choice, before the Citadel: from creatures already in the glade; no new lore.
- [x] A4 (DONE in the game ("thirtieth year"). The book's ch. 3 corrected too (the user's OK, 2026-12-28).) The fortieth year → his age.
- [ ] A5 Play Act I from New Game to Oren, every step by the hints alone: time it, note every place one is lost.
- [ ] A6 The user plays it on the phone.

Rules: book and lore DB first; no one speaks of songs; nothing under apps/amo; saves of 0.70 keep loading.

## Played by script on the PC (2026-12-28)
Followed by the gold star alone, warping along the way: start → tower → ladder → cores → letter → vision → study; the boars (6 s, no damage: easy);
Citadel → Great Library → Archive → three fragments → out → tower, the packing → stalkers → monolith → Oren's prompt. Every step completes.
Not covered: walking the whole distance on foot (the high road was walked before), three real stalker fights at level 2, the talk with Oren, the time it takes.

## Played from New Game to Oren (2026-12-29, by a script that follows the gold star with real keys or taps)

High with keys and both days; Low, phone screen, taps only, straight to the night. Found and fixed:
- **Oren could not be reached at all**: a `//` in the middle of a line (main.js, since 0.56) swallowed `onAttune`: touching the East Road's monolith never told the quest. A save already attuned goes on by touching it again.
- The telescope of day two worked on day one and ended the days.
- Day two: the hand held four favourites, Stilling was announced and was not in it. A lesson's spell now takes the last lesson's place.
- The satchel (ten kinds) filled with the farm's goods and the herbs could not be picked: they go to his chest downstairs.
- Behind the black between two places you could pick, use or cast; a fallen hero could open a gate's menu, which held his return.
- The second boar quest came right after the boars of day two; the star stood by the lean-to instead of over Oren; the pause menu had two ways to the title on PC.
Not judged by the script: the walking (it steps from star to star), the pace, and how hard the three stalkers are (it was healed between them).
