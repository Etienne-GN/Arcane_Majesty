# The big plan: 0.71 "Eldrin's life, and a world that lives" (2026-12-29)

The user (2026-12-29): the living open world "in the whole map, both planes, and the other points, and a tagged version, that'll be your
to-do, with a plan and the auto mode". So: worked through alone, no approval between steps, each step committed so it can be undone,
a build on the S25 when it can be reached, and the tag `amo3d-v0.71.0` at the end.
Details: ELDRINS_DAYS_PLAN.md (the story side), LIVING_ROADS_PLAN.md (the open world), ACT1_PLAN.md.

## Order (each step: built → seen in the game on High and Low → committed → ticked here)
- [x] 1. **Talks**: Low, indoors, shops, the Hermit, Oren, Thaloria's people.
- [x] 2. **Weather**: the simulation drives both planes' skies; rain ~12% in green lands; wind on trees, grass and clouds;
      wet, cold, hot, shelter and fire; the forecast readable in the sky before it comes. Nythoria keeps its own (ash, black rain).
- [x] 3. (names checked 2026-12-29: "Guiding Hand" and "Stilling" are free) **Everyday spells**, held in a hand: dry, move an object, still an animal (its study page). Names checked against the lore DB.
- [x] 4. **The scene player** (cinema.js), shared by 6, 7 and the discoveries.
- [x] 5. **The glade days** (the tutorial) and **the only road** to Thaloria until the view has been seen.
- [x] 6. **The opening** (Eldrin's life, about a minute).
- [x] 7. **The vision** as a real cinematic.
- [x] 8. **The biomes defined** (BIOMES.md): one sheet for each (what grows, lives, falls from the sky; temperature; relief; what may lie beside it),
      from the lore DB and what the game holds. Both planes. The base for 9 and 10.
- [x] 9. **The living world, Eldoria**: the glade → Thaloria first, then every road, then the land between.
      a rhythm along the roads · landmarks ahead · local relief · animals that live · people with a reason · discoveries · few enemies · sounds.
- [x] 10. **Nythoria**: the new look (its own ground cover, trees, rocks), then the same living world, in its own mood.
- [x] 11. (done 2026-12-29; the clothes were already right, checked in pictures) **Leftovers**: New Ravenspire's streets, clothes, the shiba's paw, the sheep's wool, the crack at the glade's entrance.
- [x] 12. (done 2026-12-29: 1.31M → 1.12M on Medium at the glade's meadow, 1.44M → 1.25M on High at the heaviest view) **Performance**: the heavy views back under the budget (PERF_BUDGET.md) with all of the above in.
- [x] 13. **Act I played** from New Game to Oren by script, on High and Low, touch and keys; the save of 0.70 loads.
- [x] 14. Land and map baked again, release notes, **tag 0.71.0**, installed on the S25 (2026-12-29; not opened on the phone by Claude).

After the plan (2026-12-29, "do all you can"), also in 0.71.0:
- [x] Acts II-III played by script to "campaign complete", in pieces, with a level 30 hero on Low; the star shows every step.
- [x] The story's places follow the hero's level (+2 at most, `STORY.over` in bands.js) until the campaign ends; duels fitted (duelist.js `fit`).
- [x] The walks measured (`node tools/node_world.mjs walks "a>b"`): 99 to 164 m at most with nothing on 7 roads. No roads beyond the Divide.
- [x] Menus at a phone's size.
- [ ] Timings on the S25 (it was locked): the glade, the high road, New Ravenspire, Nythoria.
- [ ] For 0.72: the later acts in one go at a real level and on touch; Voraun and Oren's duels timed at that level.

Left out, waiting for the user: the title view after the album cover; Thomas's numbers on the Note 10+.

## Decisions already made
- The glade days ARE the tutorial; they can be skipped by someone who has played; a save past chapter 1 never gets them.
- Everyday spells go in a hand like the others; "everyday" is only a category in the book.
- Enemies come last and few. Quiet stretches are wanted.
- Mobs never drop gold. No new buttons on the phone. The land keeps its great shapes; only local relief is added.

## Rules
**Commit locally only; the push and the tag come last, together** (a push asks the user: it blocked the night of 2026-12-29).
Lore DB first; new content is `origin: "game"`; no new named place without the canon check (unnamed ones are free); no one speaks of songs.
Every visual addition has its switch. The phone's budget holds: things appear near you and go away behind you. One headless browser
at a time, the PC's CPU cap, and nothing heavy while the user plays.
