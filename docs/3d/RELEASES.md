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
  know as early as possible whether the game moves to Godot (the old 2026-12-06 rule "no model work until 0.72" is gone).
- **1.0 holds all of it** (the user, 2026-12-06): the v2 models everywhere, multiplayer, mounts and boats, and races
  are in 1.0.
- **Added 2026-12-07** (the user): a living world (0.65), models, animations, clothes/hair/garments and the Sculptor
  sculpting anything (0.72–0.75); everything after moved down (RC at 0.80).
- **No land editor** (the user, 2026-12-06: dropped — "it feels complicated"): the land is shaped by Claude from the
  user's screenshots and descriptions. The Sculptor stays: it lets the user fine-tune details that are hard to describe.

## Since 0.59.4 — goes into the next tag (most of the model work now counts toward 0.60)
Done after the plan was written, outside its milestones (added 2026-12-07, the user):
- **Run animation** — both arms swing at a walk and a run, wider at a run; an arm holding something swings less
  (the right arm used to barely move, even with empty hands).
- **The male base is v3** — adult men take v3's shape; the old male kept as `base_male_v2` (a model exception before 0.72).
- **Keyboard and mouse** — the MENU button, the class slot's strip, Left Alt to use it, T to cycle or choose
  (from 0.62's list, done early).

## To 1.0

| Version | Milestone | What is in it (from TODO.md / ROADMAP.md) |
|---|---|---|
| **0.60** | **Models and the Sculptor** *(moved up from 0.72 and 0.75, 2026-12-09: the Sculptor work finished first)* | **The Sculptor**: the hero created in the Forge sent to the Sculptor, the part to edit picked from a menu (body, head, hair, a garment, a weapon…; the hair distinct from the body, edited in the same place), and with that part everything the Sculptor does now (clone, variant, edit, undo, work versions → Apply to game); **the unified library**, one codex of every entity, the Sculptor as its editor (§2b). **The models**: every NPC and creature on the new bodies (§2, §4, §5); the bodies, faces and creatures refined; the 4 new body types fitted to the user's sheets (male/female buffed, **male/female werewolf** — the werewolf body, from 0.78, torn shorts included) |
| **0.61** | **The land** | Roads that wind through valleys with relief along them (TODO ★NEXT); every place's chart baked into the map, nothing painted in-game; the East Road made bigger (its whole roster inside); Duskmeet's arrival camera; the map rebaked |
| **0.62** | **Phone performance** *(right after the land, 2026-12-09: the Godot decision as early as possible)* | Measured with the new models in (they change the triangle counts): the high preset within budget (the East Road's ~690 calls); the last place-build hitch; tick spots (Summit approach, Sanctuary); memory after a long flight; Thomas's Note 10+ and a mid-range phone measured. **Decides Godot**: if the phone is JS-bound below ~30 fps with the budget met → the 2–3 day Godot spike |
| **0.63** | **Trades** | Gathering, cooking, crafting, fishing, chests reviewed as a loop a player lives in (what you gather → what you make → what it is worth); shop prices and the economy balanced; item icons fixed (the fishing rod) |
| **0.64** | **Controls** | The controller mapping screen (§1); the button mappings reviewed together; ~~keyboard for the class slot~~ (done, since 0.59.4); every menu with gamepad and touch; the Tear map with the D-pad |
| 0.65 | *Free slot* | |
| **0.66** | **A living world** *(new, 2026-12-07)* | The world feels alive: townsfolk with daily routines (work, market, tavern, home at night), people on the roads (travellers, carts, patrols), animals and birds about, life in the villages and the wild, sounds of places; to detail with the user |
| **0.67** | **Act I as a player** | Played through on the phone, not headless: pacing, quests, dialogue, the journal's clarity, the Pack-Leader; the first ten minutes for someone new (what to do, where to go) |
| **0.68** | **Acts II–III as a player** | The same for the rest of the campaign, to the end of Eldoria's Prophecy |
| **0.69** | **Nythoria, enough of it** | The Surface's places the story reaches (the Black Well, the Obsidian Citadel), its people and creatures |
| **0.70** | **Canon check** | Phase 10 with the user: the new names, places, creatures approved or renamed; the game's text fixed; DB sync (`origin: "game"`) |
| 0.71 | *Free slot* | |
| **0.72** | **Ready to share** | Save export/import (needed before any signing-key change); save slots; options complete; credits and the manual updated; the repo cleaned (§12); repo visibility decided |
| **0.73** | **Animations** *(new, 2026-12-07)* | Work on the animations: walk, run, idle, jump, combat, casting, carrying; the creatures' gaits; transitions between them |
| **0.74** | **Clothes, hair and garments** *(new, 2026-12-07)* | Clothes, hair and garments added and worked on: more of each, fitted to every body (the 0.60 bodies), moving with it |
| **0.75** | **Multiplayer** | From 6.1's presence and chat to playing together: shared creatures, loot, quests, parties (§3) |
| **0.76** | **Mounts, carts and boats** | Horses; carts (charrettes) to drive; rowing boats and sailboats; carts and boats several players ride together (online, after 0.75); swimming and diving with something to find under water (Phase 13) |
| **0.77** | **Races** | Playable races in New Game, race traits in the rules, dwarves decided, werewolves in play (their body is done in 0.60) (§14) |
| 0.78–0.79 | *Free slots* | |
| **0.80** | **Release candidate** | Feature freeze: only fixes (0.80.1, 0.80.2…) until a whole playthrough on two phones (and together online) has nothing to fix |
| **1.0.0** | **Eldoria's Prophecy** | The complete game: the campaign, a living world, its trades, the models, animations and clothes, the Sculptor, multiplayer, mounts, races |

Music per region (the user's tracks) goes in whichever version it is ready for.

## After 1.0 (order to decide then)
- **1.1 Prophecy of Darkness** — Eldrin and Seraphina in Nythoria (the next album's story).

A move to Godot, if 0.62 calls for it, would be its own major version (or happen before 1.0 if the phone demands it).
