# Eldrin's days: the opening, the glade, the talks, the vision (0.71, started 2026-12-29)

The user (2026-12-29): the game must open on Eldrin's life (gathering herbs, a potion, the stars, reading and writing), then the
player lives it: hunting, wood, eggs, milk, the garden, study, sleep, another day, learning the controls and the fight on the
way. Then one road only to Thaloria. Talks face to face, with the camera close. The vision (the man at the door, the woman, Vorgos)
becomes a real cinematic. "I want this to be a real game."

## What the book has (chapters 1–3)
One winter night alone in the study (the cores, the journal, the letter) → the voice → the vision → the compass, the Forbidden
Archive, a day of packing, a last evening by the fire → he locks the door at dawn. No farm days in it: the days below are the
game's own, set BEFORE that night. They are ordinary on purpose. Nothing in them foretells the vision, except the small wrongness his second
journal already dates (thin wine, cats at thresholds). The man and the woman stay unnamed; no one speaks of songs.

## Steps
- [ ] D1 One scene player (src/game/cinema.js): shots (camera from → to, look, length), actors' poses, captions, black bars, fades,
      a tap to skip; the controls held; the interface hidden. Every scene below uses it.
- [ ] D2 (BUILT 2026-12-29: src/game/talkStage.js + character.js talkPose; seen on High with two villagers. Left: Low, indoors, shops, the Hermit and Oren, Thaloria.) Talks: the two face each other; the camera goes to the one who speaks, over the other's shoulder, a wide shot for the
      narration; they breathe, move their hands and head while they talk. Every person, not only the story's.
- [ ] D3 The opening (New Game, Eldrin): dawn on the glade, herbs, the cauldron, reading at the desk, the stars from the gallery. Under 70 s.
- [ ] D4 The days ARE the game's tutorial (the user, 2026-12-29): each task teaches one control, in Eldrin's ordinary life; the first hints
      (actOne.js) move into the tasks, no separate tutorial. As quests with the gold star:
      day 1: water, eggs, milk, the garden, wood → a meal → study → bed;
      day 2: herbs and a potion → the hunt (dodge, strike, cast, one at a time) → study → the night of chapter 1.
      Never a wait: sleeping moves the clock. Skippable by choice for someone who has played before.
- [ ] D4b Everyday magic (the user, 2026-12-29), learned during the days and kept for the whole game:
      Dry: he is caught in the rain and is wet (a real status, seen on him), and dries himself;
      Move: lifts and moves an object; the broom sweeps the floor by itself;
      Still: holds an animal in place a few moments, to study it (its page in the journal/codex), unhurt; not a fighting spell.
      They are spells like the others: held in a HAND (the user, 2026-12-29), "everyday" is only their category in the book, not the
      class slot. Dry = Drying Wind, which exists (spells.js) but only strikes; rain does not wet him in 3D yet (the status exists).
      Used in the opening and the days first, then wherever they make sense. Names checked against the lore before they are final.
- [ ] D4c (packages/rules/src/systems/climate.js written and measured, NOT connected to the game; still ~21% rain in the glade, aim ~12%) Real weather (the user, 2026-12-29: "it seems to rain very often"; simulate temperature, wind, precipitation, pressure):
      highs and lows drifting over the map (pressure) → wind, cloud, rain; temperature from the season, the hour, the height, the
      biome and the air mass → rain or snow; mountains wring the rain out on their windward side. Same seed, same weather: a pure
      function of place and time (nothing to save, the same for everyone online). Then what it does to him: wet, cold, hot.
      Rain rare enough to be an event; measured over a game year per biome before it goes in.
- [ ] D5 One road: until the view from the high road has been seen, every other way out of the glade's road is closed by something
      one can see (rockfall, a fallen tree), never by an invisible wall alone.
- [ ] D6 The vision, as a real cinematic: shots, the new models, the shatter, the eye of the storm.
- [ ] D7 Played from New Game to the high road on High and Low, touch and keys; then on the user's phone.

## Rules
Old saves: a hero past chapter 1 never gets the days. Quests are `origin: "game"`. Every scene can be skipped. Chores use the
gathering spots that already exist (well, nest, milking, garden, chopping, herbs); no new buttons on the phone.
