# Arcane Majesty 3D — release plan to 1.0 (DRAFT for the user's review, 2026-12-06)

## The rules (agreed 2026-12-06)
- **x.y.z**: **z** = fixes only (bugs, perf, a model that needs a patch) · **y** = a milestone of new features ·
  **x** = 0 until the game is complete; **1.0 = Eldoria's Prophecy playable start to finish, on a phone**.
- One minor version = one named milestone with a fixed list (below). Done when its list is done → tag `x.y.0`.
- **Fewer tags**: between tags, builds go straight onto the user's phone over wireless adb (`npm run android`, then
  `adb install -r`, phone found with `adb mdns services`). A tag is for a finished milestone or a fix worth sharing
  (Thomas, the in-app update).
- **Free slots** are the user's: whatever they want then (an idea, a detour, a place), numbered when it happens.
- **Models and the Sculptor first** (the user, 2026-12-09): 0.72's models and 0.75's Sculptor moved to 0.60, with the
  werewolf body from Races; everything else moved down one; phone performance right after the land (0.62) to
  know as early as possible whether the game moves to Godot; 0.60 released as it stood (2026-12-09), the part menu, the
  unified library and the NPC/creature review moved to 0.65 (the old 2026-12-06 rule "no model work until 0.72" is gone).
- **1.0 holds all of it** (the user, 2026-12-06): the v2 models everywhere, multiplayer, mounts and boats, and races
  are in 1.0.
- **Added 2026-12-07** (the user): a living world (0.65), models, animations, clothes/hair/garments and the Sculptor
  sculpting anything (0.72–0.75); everything after moved down (RC at 0.80).
- **Reordered 2026-12-12** (the user: "73, 74, 75 and 76, I want them done now, don't wait on a play"): animations,
  clothes/hair/garments, multiplayer and mounts/carts/boats moved up to 0.64–0.67, right after Harvest; menus and
  everything after moved down four (Races stays 0.77, RC 0.80). Claude tests them itself; the user's playthrough comes later.
- **Combat styles added 2026-12-13** (the user: "I want this soon, I'll want to try it"): 0.65, right after Animations;
  clothes to the canon check moved down one (into the free 0.75; Races stays 0.77, RC 0.80).
- **Review of 2026-12-17** (the user): 0.61 and 0.63 ticked; what was done ahead of its slot (from Menus, the Sculptor
  part 2, Ready to share) gathered under 0.65, with the Armoury and the Workshop's additions; the Sculptor part 2 dissolved —
  its rest (NPC and creature check, the 4 body types, hair on the body) joins A living world, now 0.70; everything after
  moved up one (Races 0.76, free 0.77–0.79, RC 0.80). Next: **0.67 Multiplayer** (0.66 is taken: 0.66.0–0.66.3 tagged).
- **A refined world** (the user, 2026-12-17, after 0.67): a new **0.69** for the world's details and overall look, Thaloria
  first to the user's picture (WORLD_LOOK_PLAN.md) — "if we can make this run on a S8 at Medium now, it can run smooth and
  be much more beautiful"; Menus to 0.70, A living world 0.71, the Acts 0.72–0.73, Nythoria 0.74, Canon 0.75, Ready to
  share 0.76, Races 0.77, free 0.78–0.79, RC 0.80.
- **A refined and living world** (the user, 2026-12-18: "69 and 71 should go together"): A living world joined 0.69;
  the Acts 0.71–0.72, Nythoria 0.73, Canon 0.74, Ready to share 0.75, Races 0.76, free 0.77–0.79, RC 0.80.
- **Graphics v2 is 0.70** (the user, 2026-12-27: too big for a 0.69.1): Menus 0.71, the Acts 0.72–0.73, Nythoria 0.74, Canon 0.75,
  Ready to share 0.76, Races 0.77, free 0.78–0.79, RC 0.80. Offered, not decided: the Acts before Menus.
- **The campaign before the menus** (the user, 2026-12-28): Act I 0.71, Acts II–III 0.72, Menus 0.73; the rest as it was. Playing the
  story shows which menus need the work.
- **No land editor** (the user, 2026-12-06: dropped — "it feels complicated"): the land is shaped by Claude from the
  user's screenshots and descriptions. The Sculptor stays: it lets the user fine-tune details that are hard to describe.

## Release names (the user, 2026-12-11: "a name for it, à la Ubuntu / No Man's Sky")
Every minor release gets one word, Arcane Majesty in tone, chosen with the user; it heads its notes
(apps/amo3d/docs/release_notes/<version>.md).
- **0.62 — "Awakening"**: the opening sequence, a faster start, far places unloaded, the S8 as the minimum
- **0.63 — Harvest** (Trades)
- **0.64 — Motions** · **0.65 — Combos**
- **0.66 — Raiment** (clothes, hair and garments; named 2026-12-16)
  — and the **Armoury** (2026-12-17, the user: it goes with the clothing): clothing under armour, five families × five
  models in every armour slot, rarity up to Unique, rolled stats, proficiency; released as 0.66.x (docs/3d/ITEMS_PLAN.md) — tagged amo3d-v0.66.2 on 2026-12-17
  (armour, clothing, weapons, Uniques, jewellery, cloaks, trainers, glow).
  — 0.66.3 (2026-12-17): the Sculptor dresses — items in the Outfit tab, Worn with Edit / Take off, roles editable,
  the Workshop live from the PC (docs/3d/SCULPTOR_DRESS_PLAN.md).

## The release protocol (2026-12-10)

`cd apps/amo3d && npm run release -- 0.62.0` (dev server up). It refuses with uncommitted changes (the model layers
excepted), fetches the baked land if missing, checks it against the land (`node tools/land.mjs check`), and if the land
changed: bakes the land (`npm run bake-land`), uploads it (`node tools/land.mjs upload`), bakes the map
(`npm run bake-map`), commits both and pushes — then tags. CI fetches the bake whose fingerprint the commit names
(`src/content/world/baked/eldoria_land.json`) and fails if the release holds another.

The baked land lives on the GitHub release `amo3d-land` (one archive, replaced at each rebake), not in git.

## Since 0.59.4 — in 0.60
Done after the plan was written, outside its milestones (added 2026-12-07, the user):
- **Run animation** — both arms swing at a walk and a run, wider at a run; an arm holding something swings less
  (the right arm used to barely move, even with empty hands).
- **The male base is v3** — adult men take v3's shape; the old male kept as `base_male_v2` (a model exception before 0.72).
- **Keyboard and mouse** — the MENU button, the class slot's strip, Left Alt to use it, T to cycle or choose
  (from 0.62's list, done early).

## To 1.0

| Version | Milestone | What is in it (from TODO.md / ROADMAP.md) |
|---|---|---|
| **0.60** | **Models and the Sculptor** *(moved up from 0.72, 2026-12-09; released as it stood, the rest in 0.65)* | One base per sex (male_base / female_base) with body types on top (kids, elders, fat/skinny, buffed, werewolf — the game's wolf form); every character editable on its own layer (villagers, Thaloria's residents, the story's people; Nychtoros on the male base); one workshop — the Sculptor dresses everyone (Dress tab: name, lore, notes, a new character from any look), the Forge creates heroes only; the Sculptor: Face panel, references drawn with the live model, compare beside/over, live body types, every save undoable, **work versions** (the game's version never edited; Apply to game keeps a history); the run animation; keyboard and mouse. |
| **0.61** ✓ | **The land** | Roads that wind through valleys with relief along them (TODO ★NEXT); every place's chart baked into the map, nothing painted in-game; the East Road made bigger (its whole roster inside); Duskmeet's arrival camera; the map rebaked |
| **0.62** ✓ | **Phone performance** *(closed 2026-12-11: S8 = minimum, Note 10+ 30+ fps on Medium → no Godot; PERF_BUDGET.md › Results)* *(right after the land, 2026-12-09: the Godot decision as early as possible)* | Measured with the new models in (they change the triangle counts): the high preset within budget (the East Road's ~690 calls); the last place-build hitch; tick spots (Summit approach, Sanctuary); memory after a long flight; Thomas's Note 10+ and a mid-range phone measured. **Decides Godot**: if the phone is JS-bound below ~30 fps with the budget met → the 2–3 day Godot spike |
| **0.63** ✓ | **Harvest** (Trades) *(never tagged on its own: shipped in 0.65.0, as 0.64)* | Gathering, cooking, crafting, fishing, chests reviewed as a loop a player lives in (what you gather → what you make → what it is worth); shop prices and the economy balanced; item icons fixed (the fishing rod) |
| **0.64** ✓ | **Motions** *(new, 2026-12-07 as "Animations"; renamed and closed 2026-12-13, never tagged — shipped in 0.65.0; the user: we'll come back to the motions later — notes in MOTION_PLAN.md)* | Work on the animations: walk, run, idle, jump, combat, casting, carrying; the creatures' gaits; transitions between them |
| **0.65** ✓ | **Combos** *(new, 2026-12-13 as "Combat styles", the user: "I want this soon"; tagged amo3d-v0.65.0 on 2026-12-13 — notes in COMBAT_STYLES_PLAN.md)* | Your own fighting style: combos built in training sessions from the 9 directional attacks (light or charged), skills, effects and casts; stamina and mana costs; mastery raised with trainers (combo slots, moves per combo); hidden combos found at training spots, practised in real fights, revealed by the trainer (docs/3d/COMBAT_STYLES_PLAN.md) |
| **0.65–0.66** ✓ | *Done ahead of its slot (2026-12-17, the user: gathered here — "a mix and match of all we did"; shipped in 0.66.0–0.66.3)* | **From Menus (was 0.69):** the satchel's figure in three columns of slots (neck, waist, wrists, two rings, left and right apart), item cards with rarity rims, tier, enchant and *In place of…*; armour trainers. **From the Sculptor part 2 (was 0.70):** the part to edit picked from a menu — the Outfit tab's *Worn* list (a garment shaped where it is worn, an armour piece or a weapon alone, *Back to the outfit*), the game's items put on any model, roles (the archetypes) editable; the unified Library with its clones; the Parts switches (Legs and Feet apart); the Forge's *Sculpt this character*. **From Ready to share (was 0.76):** the manual's Armoury chapter. **Not planned:** the Armoury (clothing under armour, 5 families × 5 models per slot, rarities to Unique, rolled stats, proficiency, jewellery, cloaks, 26 weapon models, Uniques and Legendaries); the Workshop live from the PC; the editor's Mirror switch |
| **✓** | **Arcane Majesty Workshop** *(the user, 2026-12-14; built 2026-12-16: `npm run workshop` → tools/.out/arcane-majesty-workshop.apk, src/workshop/)* | The Sculptor as its own Android app: models saved on the phone to work on offline (synced with the dev server's layers when reached), and no reload when switching to another app (Messenger) and back, as the browser does now |
| **0.66** ✓ | **Raiment** — clothes, hair and garments *(new, 2026-12-07; named 2026-12-16; tagged amo3d-v0.66.0 on 2026-12-16 — notes in RAIMENT_PLAN.md)* | ✓ the classic models removed (2026-12-16, the user: "none of them are required"): the classic bodies, hair, beards and garment shapes, and the Character models option — the v2 bodies are the only ones. Then (docs/3d/RAIMENT_PLAN.md): clothes, hair, **beards and armour** (added 2026-12-16, the user) — garments with volume instead of paint, real armour (plate, chain, leather), more hair styles and beards, more clothes; each fitted to every body type, moving with it, editable in the Sculptor |
| **0.67** ✓ | **Multiplayer** *(2026-12-17; tagged amo3d-v0.67.0 — notes in MULTIPLAYER_PLAN.md)* | ✓ others drawn as they are, parties of 4 (frame, chat, map), shared XP and a Need/Greed/Pass roll, raising the fallen, quests shared, trading through the server, the server as a service on your PC (LAN; a public host in 0.75, Ready to share) |
| **0.68** ✓ | **Mounts, carts and boats** *(2026-12-17; tagged amo3d-v0.68.0 — notes in MOUNTS_PLAN.md)* | Horses; carts (charrettes) to drive; rowing boats and sailboats; carts and boats several players ride together (online, after 0.67); swimming and diving with something to find under water (Phase 13) |
| **0.69** ✓ | **A refined and living world** *(new, 2026-12-17, the user: "I want it refined, it's far from what I want now" — plan in WORLD_LOOK_PLAN.md; A living world joined to it on 2026-12-18, the user: "69 and 71 should go together")* | **The look:** Details and the overall look tuned until the world is beautiful, and still smooth on the S8 at Medium: Thaloria first, to the user's picture (tiered cliffs, a turquoise river with arched stone bridges, waterfalls, boats and docks, cobbled streets of half-timbered houses with terracotta roofs and flower boxes, shops and stalls, an aqueduct and viaducts up to the castle); then the light, sky, clouds, water, ground and trees everywhere; looks parked in polish_backlog.md taken up here **The life:** The world feels alive: townsfolk with daily routines (work, market, tavern, home at night), people on the roads (travellers, carts, patrols), animals and birds about, life in the villages and the wild, sounds of places; to detail with the user. **And the models left from the Sculptor part 2:** every NPC and creature checked on the new bodies and refined; the 4 body types fitted to the user's reference sheets (male/female buffed, male/female werewolf, the werewolf's torn shorts); the hair edited in place on the body |
| **0.70** | **Graphics v2** *(the user, 2026-12-27: "the current graphic complete overhaul will be 0.70, it's too big for a .1"; notes in WORLD_LOOK_PLAN.md, apps/amo3d/docs/release_notes/0.70.0.md)* | The refined look over all Eldoria (light, haze, grass, water, clouds, roads, round trees, the open land dressed), the glade and Eldrin's Tower, the Citadel, new bodies, faces, clothes and hats for everyone, new Eldrin, Seraphina Rebel and Anya, the animals, the walk and run |
| **0.71** | **Eldrin's life** *(the user, 2026-12-29: BIG_PLAN_071.md)* | A new opening, two days in the glade as the tutorial, the vision as a scene, everyday spells, the high road, talks face to face, a real climate, the living world on both planes, Nythoria's new look (brought forward from 0.74), New Ravenspire, Act I played by script from New Game to Oren. Left: the user's own playthrough on the phone, the title view after the album cover |
| **0.72** | **Acts II–III as a player** | The same for the rest of the campaign, to the end of Eldoria's Prophecy |
| **0.73** | **Menus and controls** *(menus added 2026-12-11, the user: "a dedicated version to all the menus"; the satchel's slots and item cards done in 0.66)* | Every menu and interface reworked together, one style: shop, campfire/hearth/alchemy, crafting, chests, codex, journal, hero sheet, options, map, the satchel's lists — clear on a phone, with touch and gamepad; the controller mapping screen (§1); the button mappings reviewed together; every menu with gamepad and touch; the Tear map with the D-pad |
| **0.74** | **Nythoria, enough of it** *(its look done in 0.71)* | The Surface's places the story reaches (the Black Well, the Obsidian Citadel), its people and creatures |
| **0.75** | **Canon check** | Phase 10 with the user: the new names, places, creatures approved or renamed; the game's text fixed; DB sync (`origin: "game"`) |
| **0.76** | **Ready to share** | Save export/import (needed before any signing-key change); save slots; options complete; credits and the rest of the manual (its Armoury chapter done in 0.66); the repo cleaned (§12); repo visibility decided |
| **0.77** | **Races** | Playable races in New Game, race traits in the rules, dwarves decided, werewolves in play (their body is done in 0.60) (§14) |
| 0.78–0.79 | *Free slots* | |
| **0.80** | **Release candidate** | Feature freeze: only fixes (0.80.1, 0.80.2…) until a whole playthrough on two phones (and together online) has nothing to fix |
| **1.0.0** | **Eldoria's Prophecy** | The complete game: the campaign, a living world, its trades, the models, animations and clothes, the Sculptor, multiplayer, mounts, races |

Music per region (the user's tracks) goes in whichever version it is ready for.

## After 1.0 (order to decide then)
- **1.1 Prophecy of Darkness** — Eldrin and Seraphina in Nythoria (the next album's story).

A move to Godot, if 0.62 calls for it, would be its own major version (or happen before 1.0 if the phone demands it).
