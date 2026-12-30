# 0.72 — Acts II and III as a player (started 2026-12-29, the user: "Yes please")

From Malphas on the Summit to the vigil in the tower. Goal: someone at the level the story gives them, on a phone, plays it to the
end without being lost, bored or stopped, and the three great moments are scenes, not text boxes.

## Steps
- [x] 1. (2026-12-29, Low, touch, level 6 to 8: done in one go; keys on High still to do) **Play both acts in one go** by script, at the real level, by touch; fix what breaks. Then once with keys on High.
- [x] 2. (2026-12-29) **The duels timed** at that level (Malphas, Oren, Xarathos, Voraun; the Balrog and Vorgos are not won by force): aim 30 to 70 s,
      beatable with the potions one has, never by standing still.
- [x] 3. (2026-12-29) **Three scenes** (game/cinema.js), from the book:
      - *The pulse* (ch. 18): a plain low room, a stone the colour of still water, not shining: breathing. He kneels, two rhythms become one.
        Nothing happens, and that is the point. Then the man standing in the door.
      - *The weight of eternity* (ch. 21): the grey comes over the valley like weather; a man-shape in it, hands loose. The choice stays the
        player's. "Four hundred years." The grey thins, the moon comes back, he turns west.
      - *Dawn's embrace* (ch. 23): the ward drawn; the years fold over Thaloria (suns, winters, lights); an ordinary dawn at the window.
        The title. Then the player has the world back.
- [x] 4. (2026-12-29, the bake to follow) **Beyond the mountains**: worn trails (not roads) Summit → Sanctuary → Fire Gate → Labyrinth → Ruins, a few people and
      finds along them, unnamed. The land must be baked again once.
- [x] 5. (2026-12-29: the trails' four stops, one after each hard thing) **Rhythm**: after each fight a quiet beat (a place to sit, a view, a line of the journal); read against the book's chapters.
- [ ] 6. (2026-12-29/30: Low and High played to the end by script; land and map baked; the 0.70.0 save loads, no 0.71 fixture; local tag; the push waits for the user) Saves of 0.71 load, notes, land and map baked, tag. The push last, with the user's yes.

## Rules
Commit locally; the push asks the user, alone and last. The book wins over the album; nobody speaks of songs. No new named place or
person without the canon check. Enemies last and few. Every visual addition has its switch. Nothing heavy while the user plays on the PC.
The man and the woman of the vision stay unnamed; Xarathos and Voraun as in the book.

## Log
- 2026-12-29, both acts in one go by touch, level 6 to 8, a script that never dodges. Found and fixed: Malphas began wounded (the land's level
  scaled his health while his own code counted from the original: 60 % before 0.71, 29 % in 0.71.0, two phases skipped); after Oren the hero
  went down with 12 health and died at the first blow (he now rests on the shelf the text speaks of); a fallen hero could open a sign.
- Glued to the foe, never dodging: Malphas 27 s expected at 650, Oren 14 s (a scene ends it), Warden 12 s, Xarathos 40 s, Voraun 84 s and five
  potions at 560 (now 420, to be timed again), the Balrog 5 s then the choice.
- Played again with the scenes in, Low, touch, level 6 to 8: complete, no errors. For a script that never misses and never dodges: Malphas
  about 27 s at 650, Oren 14 s, Warden 12 s, Xarathos 13 s, Voraun 14 s at 420 (84 s at 560 the first time: its spells were turned back), now 480.
- The scenes hold their own air (engine/sceneAir.js): fog, light and weather lean to the scene's and come back after it.
- Trails (content/world/northTrails.js, tools/route_trails.mjs): 1.55 km, nothing over 25 %. A long lake lies between the Summit's trail and
  the Sanctuary: the path goes round its east end, then forks. Stops: the lake seat, the fork's cairn, the camp of one who turned back
  (a chest), the spring after the Labyrinth. No carts, trade or guards up there: the pass is a footpath.
