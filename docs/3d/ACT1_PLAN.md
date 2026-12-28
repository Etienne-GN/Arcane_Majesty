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
- [ ] A1 First hints: one line each, when first needed, gone once done, never again in that save (flags); off in Options. Touch, keys, gamepad.
- [ ] A2 The way: the active step's place on the map and minimap (gold), at its edge when far. After the vision it is Eldrin's own
      needle ("a compass whose needle has been nailed to the page"). Steps → places in one table, checked against the maps.
- [ ] A3 A first small fight near home, by choice, before the Citadel: from creatures already in the glade; no new lore.
- [ ] A4 The fortieth year → his age.
- [ ] A5 Play Act I from New Game to Oren, every step by the hints alone: time it, note every place one is lost.
- [ ] A6 The user plays it on the phone.

Rules: book and lore DB first; no one speaks of songs; nothing under apps/amo; saves of 0.70 keep loading.
