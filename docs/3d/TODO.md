# Arcane Majesty 3D — the big TODO list (2026-11-18)

Everything still to do, grouped by area. ★ = the user asked for it. Check items off as they land; the finished
history stays in `ROADMAP.md`. Lore rule: verify against the Neo4j DB before inventing anything, and new
game-only lore gets `origin: "game"`.

**Order (user, 2026-11-26):** canon check → controller mapping → the v2 models everywhere → multiplayer → clothing & the race body (only once every NPC and the Forge are on v2) → creatures → magic → fighting styles → the rest; races last. Music waits for the user's tracks.
## ★ NEXT — asked 2026-12-06 (too much for one session; take them in this order unless the user says otherwise)
- [x] (2026-12-06: content/world/wayside.js — overlay places laid out from the roads; cobbled within ~260 m of a town, field rows in groundColor; see LORE_REVIEW) **Roads and the life of a medieval fantasy world** ★ — real roads between the places (cobbled near towns, dirt
  tracks beyond, waymarks, bridges, milestones, wayside shrines, inns at crossroads), and **remote bandit camps**
  (tents, a fire, palisade, loot, bandits who ambush the roads), plus what such a world has: farms and fields,
  mills, watchtowers, ruins, shepherds' huts, hunters' lodges, gibbets at crossroads, standing stones. New named places
  → LORE_REVIEW pending (canon check before any DB sync).
- [x] (2026-12-06: character.js bodyMotion — treading water at rest, a breaststroke moving, flatter diving; camera.js cam.water lowers the camera to skim the water) **Swimming movement** ★ — a real swim (strokes, treading water at the surface, diving, the camera at the
  waterline), not walking through water.
- [x] (2026-12-06: a flailing fall pose past a short drop; landings by height — a soft crouch, a heavy landing with a hand down and a moment to rise, a roll when running that takes 3 m off; momentum carried through the air with light steering; 'A hard/brutal landing', a camera jolt. Jump momentum is still the hop's own) **Falling and jump physics** ★ — a falling pose and its animation, a landing (a roll / a heavy land by height),
  momentum carried into a jump and a fall, air control, falling damage that reads.
- [x] ~~A second class slot~~ → **one class slot with four favourites** (2026-12-06, the user's change of plan; game/classSlot.js):
  gamepad — D-pad ↑ → ↓ ← use the 1st…4th at once (a cross by the hands shows them), the hotbar moved to HOLDING the
  D-pad; touch — the class button + an arch (tap: next, hold: all four); the books "Add to class slot" / "Remove".
  - [ ] **Keyboard for the class slot's four** (the user: "we'll deal with keyboard controls later") — H uses the one shown.
- [ ] **Controller button mappings: review together** ★ — every action, both layouts (the D-pad is now the class slot).
- [x] (2026-12-09, 0.61: tools/route_roads.mjs routes each long road over the land — round hills, along valleys, shared beds; roads_routed.json; the land eases off less beside them; map rebaked. Open: the dirt road hard to see on the canyons' sand) **Roads less boring** ★ (the user, 2026-12-06) — the roads are long straight lines in a star across the whole map,
  which makes no sense: they need detours and bends (winding, "sinueuses"), and more relief along them — around hills
  and through valleys rather than straight over the land, while keeping the grade walkable (world-geography: roads
  follow valleys, ≤ ~10–15% grade; data/scripts/world_layout.py + content/world/eldoria.js).
- [ ] **Review item icons** (game/itemIcons.js) — every item's icon matches the item:
  - the fishing rod shows what looks like a wand (the user, 2026-12-06).
- [ ] **After 0.59.0 (2026-12-06), still open:**
  - The user tests 0.59.0 on the phone: the loading screen (no HUD / old buttons / plates, no creature attacking before
    the world shows — checked headless on a reloaded save among the East Road's creatures), the Tear on the map, the
    zoom levels. Thomas: fps on the Note 10+ (New Ravenspire, Duskmeet, the East Road, rain).
  - The Tear on the map with a gamepad: the D-pad's ◀ ▶ and A while the Tear map is open (keys and touch work).
  - [x] (2026-12-09, 0.61: mapbake.js draws every place — its roads, paving, buildings, walls, trees — into the tiles, plus a 2 px/m level where places are; the map view paints nothing) The map: each place's own chart (stamps — the pale disc of trees and red creature dots round the East Road) is still
    painted in-game over the baked land — **the user (2026-12-06): every place's chart goes INTO the bake, for the next
    version** (mapbake.js paints the stamps' land, trees, landmarks into the tiles; the map view stops drawing them —
    creature dots stay live). Then nothing is painted in-game.
  - [x] (2026-12-09, 0.61: every region's monolith stands in a 12 m clearing; gateSpawn checks crowns along the camera's line) Duskmeet's monolith: tree crowns between the camera and you on arrival.
  - Game-tick spots near the 12 ms budget (headless, noisy): the Summit approach (~14 ms), the Sylvan Sanctuary (~12).
  - Rebake the map after any change to the land (`npm run bake-map`, world-geography step 5).
- [ ] **Godot — later (the user, 2026-12-06: "godot project will be later")**: evaluate moving from Three.js +
  Capacitor (WebView) to Godot 4. First measure on the phone (Chrome remote debugging over USB): CPU (JS) or GPU bound?
  If the frame budget holds and the phone still drops under ~30 fps because of JS, a 2–3 day spike: the East Road built
  in Godot from our data (regions JSON, packages/rules), fps compared on the Note 10+. Cost of a move: every code-built
  model (v2 bodies, skin.js), the Sculptor / Library / Forge (web tools the user sculpts with on the phone), the shared
  rules and server, the headless tools, CI. Godot gives for free: mesh LOD, visibility ranges, occlusion culling, native
  code. What the perf work taught (docs/3d/PERF_BUDGET.md) applies in any engine.
- [ ] **Aether Drift, what is left** — the story gate (Whisperer of Doubt done) and the restriction at the story
  places (the drift sets you down, no invisible wall) are in; NOT yet tested in play: flying to a closed story place
  (Fire Gate, Inferno Labyrinth) sets you down outside. A place built as you fly near it is now built in steps and
  hidden until its shaders compile (0.59.4: old Ravenspire 2 s in one frame → ~65 frames); one ~0.3 s step is left
  to split (stream.js st.stepMax names it). Places built stay built: a flight across the whole world builds them all
  (watch memory on the phone).
- [x] (2026-12-09, 0.61: the place ×1.6 — EAST_ROAD_SCALE in eastRoad.js, its road to Thaloria held to 10%, the whole roster inside; batch.js no longer splits a place's instanced blocks a second time in the world frame (they were cut in four): at its middle low 281 calls / 371k tris, high 678 calls / 1.18M (was 983) — high, and the glade's full-detail ground seen ~530 m off (116 calls / 340k tris on high), go to 0.62) **The East Road, bigger** (the user, 2026-12-06: "we'll probably make the zone bigger later"): 0.59.4 kept 22
  creatures in the place and spread the other 22 round it as haunts (eldoria.js, 110–280 m out); later the place itself
  grows so the whole roster fits inside. On high it still draws ~690 calls / ~1M triangles where it is thickest (mostly
  shadows and full trees) — and 24 animals live in it (thin them?).
- [ ] **Look**: the drift's light vs shadow look (Eldrin bright, brighter in Nythoria; a Nythorian shade, subtle in
  Nythoria, plain in daylight) — check in game.

## 0. ⚠️ CANON CHECK PENDING ★★ (decided 2026-11-19 — must be done before any lore DB sync)
- [x] **The book: Eldrin's age** — DONE 2026-12-02 (34 at the start; every passage revised, REVIEW.md #12) (user, 2026-11-26) — Eldrin is in his thirties during Eldoria's Prophecy, not ~60. Revise `books/eldorias_prophecy/canon/characters.md` ("~60 at the start of the quest") and every passage that ages him: ch. 3 ("thirty years" with the Archive's key; the staff "worn smooth by thirty years of stairs"), ch. 14 ("sixty years being right"), the "forty years" of strata and journals, the Hermit's lines that assume an old scholar, and the game's texts that do (Mana Dart / spell lore "years", the 2D Hermit's "forty years" is gone with the 2D quests). He is **34** at the beginning (born ~467 AGD — decided 2026-11-26).
- [x] 2026-11-26: the check is done, approved and applied — written up in `docs/3d/CANON_CHECK.md` — 8 decisions for the user (§A), proposed verdicts for every section (§B); apply after the user answers (§C).
- [x] Run a canon check on every item of `docs/3d/LORE_REVIEW.md` (226 items: what the game has that the lore DB doesn't) against the DB, the album XMLs / ACC, the book canon and `world_lore.md`. **First the 4 possible conflicts** (Vorgos called "the warlord" on the Cleaver of Vorgos; the Arcane Covenant vs the DB's Crimson Covenant; Voraun as a duelist in the Ruins; the Shadow Balrog's look), then the new names (Valdric, the Asran Academy, the Arcane Covenant, the Twilight Order, the Rift-Gates, the Border Watch, 0 GD, the Star-Guard, Silvara…), then the rest. Our decisions must stay coherent with the established lore; the user approves each verdict before the DB sync (`origin: "game"`) and the game fixes.

## 1. Controller mapping screen (asked 2026-11-26)
- [x] (2026-11-26: engine/padmap.js + Options → Controls → Gamepad buttons) Options → Controls → a "map buttons" screen for the gamepad: every action (hop, the hands / cast and strike, cycle, Blink-Step, Aether Sight, satchel, sheet, hotbar, camera cycle, sprint…) listed with its button; press a row then a button to rebind; conflicts shown; reset to defaults; saved per device (engine/settings.js). engine/input.js reads the map instead of fixed indices (today: A hop, X/RT right hand, LT left hand, LB/RB cycle, B Blink-Step, Y tap Aether Sight / hold satchel, Start sheet, Back Blink-Step, D-pad hotbar, L3 sprint, R3 camera / hold change).

## 2. The v2 character models everywhere (asked 2026-11-25 — once the v2 models are polished)
- [x] (2026-11-26: steps 1-4 — the six bodies, the Sculptor) **First: character layers** (`docs/3d/characters/LAYERS_PLAN.md`, decided 2026-11-26) — man, woman, boy, girl, old man, old woman; layers Common → Sex → Age → Character override, for the model's shape (body and face — not clothes or hair, which dress the shape); edits in design space so they land on every proportion; the Lab's layer picker and a "dress the model" view (basic clothes and hair while sculpting).
- [x] (2026-11-26, first pass, behind Options › Character models: New) Replace every NPC (townsfolk, villagers, cast, story people) with the v2 skinned models.
- [x] (2026-11-26: the Model: Classic / New button; Boy, Girl, Old man, Old woman) Refactor the Forge (forge.html / forge/main.js) onto the v2 models.
- [x] (2026-11-26: v2/wardrobe.js; pauldrons and mantle fitted) Make every Forge item (garments, armour, hair, beards, handhelds, wardrobe.js equipment) compatible with the v2 bodies.
- [ ] **The user:** review the NPCs on New; sculpt the boy, girl, old man and old woman layers; decide when New becomes the default.
- [x] A v2 hair and beard set (2026-12-02): every hair style drawn by the new head — long (a fall down the back, locks over the shoulders), braids, a ponytail for men too; beards laid on the face (stubble a shadow, full beard, moustache, goatee); each its own Sculptor piece (hair_v2_*, beard_v2_*), merged into the body in the game (no draw call). The classic styles stay for the classic models (Sculptor: "Hair · … (classic)").

## 3. Multiplayer (parked 2026-11-14 — don't forget)
- [x] (2026-11-26) Test the shared wolves and shadow soldiers — tested with the game and a bot; found and fixed: in the open world the creature lists differed per player (now shared by zone: each built place), place creatures chased a shifted point (players given in world coordinates), a duelist's missing snapshot threw on the host.
- [x] (2026-11-26) Share Malphas (he fights everyone on the pass; his retreat completes the quest for each) and the deer (all animals); one sky per server (world clock and weather seed while online).
- [x] (2026-11-26) 6.4: a server list in Options › Online (live players and response time, use / add / remove); you appear as the hero of the save you play (Saves on the title screen picks it).
- [x] (2026-11-26) TLS: AMO3D_TLS_KEY / AMO3D_TLS_CERT serve https/wss (tested with a self-signed certificate); the game connects securely to an https:// address or from an https page. Still to do for release: a real certificate on a public host.

## 2b. ★ The unified library with its editor (asked 2026-11-27 — for later)
The user: "like the Bestiary, but unified for everything, by classes — with an editor". One library ("the codex") of every
entity, browsed by class, each opening in the Sculptor:
- [x] **Classes:** (in the Library, checked 2026-12-05) mobs, animals, bosses; world objects (trees, chests, fences, houses…); weapons and armour, everything
  wearable; NPCs (townsfolk, cast, story people).
- [x] **Forge → library:** (cast files are Library people; garment and body clones listed in the Forge — checked 2026-12-05) a character made in the Forge appears in the library and opens in the Sculptor, with all its
  accessories editable.
- [x] **Clone:** (content/clones.js, /api/library — checked 2026-12-05) copy any item or mob, change it, save it as a new entry of its own.
- [ ] Builds on: the Bestiary (src/bestiary), the Sculptor (subjects, layers, alternates), the Forge's cast files, the
  Sculptor's Mob subjects; props and wearables need a Sculptor path (today: bodies and creatures only).

## 4. Characters & clothing ★ — ONLY after §2 (every NPC and the Forge on the v2 models): no clothing work before the model
- [x] (2026-12-05, autonomous run 2: vest, apron, vestment, brigandine, breeches, greaves, kilt, rope belt, pouches, tassets, amulet, gorget, kettle hat, veil, fur cloak, short cape) **More garments in every Forge slot** (today ~1–4 each). Torso: gambeson, chain shirt, plate cuirass, leather jerkin, tabard, gown/dress, vest, apron, priest's vestment. Legs: skirts, kilts, greaves, breeches, hose. Feet: sandals, riding boots, sabatons. Arms: gloves, gauntlets, vambraces. Shoulders: mantle, fur collar, plate pauldrons. Waist: pouches, tassets, rope belt. Neck: amulets, scarves, gorget. Head: circlet, crown, coif, great helm, kettle hat, feathered cap, veils. Back: quiver, cloak variants, banner pole, backpack.
- [x] Patterns and finishes: trim, embroidery, studs, wear and dirt, ~~metal tints (iron, steel, bronze, gold, blackened)~~ (2026-12-05: as item colours — blackened, bronze, gilded). (2026-12-06: a torso garment's `finish` — trimmed, embroidered, studded, worn — Forge › Torso › Finish; v2 bodies only (wardrobe.js finishDecor + base.js outfit.decor), the classic body ignores it; townsfolk: nobles embroidered/trimmed, some guards studded, the poor worn.)
- [x] (2026-12-06: the Forge's Face — brows normal/thick/thin/none, scars (over the eye, cheek, lip, crossed), age (lined, weathered), glowing eyes; hair bun and topknot; beards muttonchops and chinstrap — v2/base.js) More hair, beard and face options (brows, scars, eye glow, age lines). Left for the user: polish the female, child and elder bodies (their layers).
- [x] (2026-12-05: 33 new items with `wear`, neck/waist pieces as accessories with `wearSlot`, the tailor's stock, recipes, loot) Wear what you equip: every wearable item in `packages/rules` maps to a 3D part (`game/wardrobe.js`); new items for the new parts, sold in shops and dropped as loot.
- [x] (2026-12-06: townsfolk.js garmentsFor — aprons at the smithy, inn and stalls, vests and pouches on traders, breeches and rope belts on labourers, the sergeant's brigandine/gorget/kettle hat/tassets, gorgets and kettle hats on the watch, the priest's vestment, the lady in a gown, capes and amulets on the nobility) Townsfolk built from the archetypes and new parts, so Thaloria's 41 residents look varied (guards, nobles, traders, children).
- [ ] Phase 8 from the roadmap: more shapes, colours and parts for heroes in `forge.html`.
- [x] (look.js RACES and the Forge's Body chips were there for the classic body; 2026-12-06: the v2 body draws them too — elven ear points, the glow, the Fallen's Void-veins) A race slot on the body: ears, skin and eye tones, build, glow (Aurorian light, Nythorian shadow), horns or marks for the Fallen.

## 5. Creatures
- [ ] **v2 models for every kind, shaped in the Sculptor** (LAYERS_PLAN step 6) — done: the wolf, the horse (after the user's sheet), the animals, the shadow soldiers (2026-11-27: the v2 male body in the shadow material under their armour, sharing the Male layer; a Sculptor subject). 2026-11-27: every mob is a Sculptor subject ('Mob · …': the 29 beasts, the Guardian of the Wild, the Shadow-man, Malphas, the Shadow Balrog, the deer — built as the game builds them; the Cursed Knight and the shadow soldiers shaped through the Male layer, the rest shown until each has its own v2 body). Next: the beasts — the human-shaped first (Cursed Knight, Grave-Wraith, Frost-Shade, the casters), then the four-legged, then the odd shapes; the werewolves when they come.
- [x] (0.19.0) 14 more bodies (content/actors/bodies2.js): Giant Spider and the Spider Queen (a boss in Whisper-Wood), Frost Bear, Ice Revenant, Glacier Crab and Wendigo (the Summit), Ash Crawler and Cinder Hawk (the Fire Gate), Forge Daemon (the Inferno halls), Plague Rat (Graywatch), Rot Toad (Whisper-Wood, Lake Aethera), Dark Druid and Mushroom Shaman (Whisper-Wood, casters), Arcane Sentinel (the Keepers' Vaults); spiders in the Deep Shaft too.
- [x] 2026-12-02: the characters from the user's sheets as cast files (Forge parts on the new bodies): Kael, Valhen, Acheron, Nychtoros, Anya (battle), Anya (robed) — looks only, no lore (Valhen, Acheron, Nychtoros are not in the DB). Nychtoros got his own model the same day (models/v2/nychtoros.js: cowl, void face, violet eyes, tattered robe, shreds; rags in the layer 'nychtoros', Sculptor 'Nychtoros · rags'); stubble on the new heads draws as a block (Valhen goes without).
- [x] 2026-12-02: v2 bodies for the Giant Spider and Spider Queen (after the tarantula sheet), the Cinder Hawk and Gloom-Beak (after the hawk sheet), the Dark Druid (the v2 man in the game's robe — robed.js; the see-through ghosts stay classic) and the deer (its own joints); layers giant_spider, spider_queen, cinder_hawk, gloom_beak, deer; their sheets in the Sculptor's reference window.
- [x] (2026-12-05: 70 bodies added — 41 animals, 10 spiders, 19 monsters (AUTONOMOUS_RUN_2.md); 2026-12-06: the water creatures — bodies4.js shark and cave fish, a 'swim' kind that keeps to deep water; sharks off the southern coasts (they bite only swimmers), pale fish in Lake Aethera. Left: the codex sketches) ~70 creature types still without a body (birds, small animals, the swamp and arcane families' rest, skeleton archers…); their own codex sketches (today a body plan per family).
- [x] (2026-12-05) More bosses, one per campaign act — Act I's Pack-Leader in the Birch Copse (Acts II and III already had theirs).
- [ ] Codex: ~~a Field Notes skill~~ (done 2026-12-05: a passive in the skill list), more sketch body plans.

## 6. Magic
- [x] Enemy magic (0.18.0, content/actors/enemyMagic3d.js on amo's ENEMY_KITS): casters shape spells (a ring fills at their feet, they stand still; a stun, silence or hush breaks it), bolts fly at you (dodge, block, parry, deflect), hexes (curse, silence — no spells — and Unweave, which strips your buffs), wards, empowerment, quickening and mending on their allies (bubbles, embers, sparks); dungeon bosses raise the Void Aegis (blows do a third) at half and a quarter health.
- [x] Dispels (0.18.0): Unravel and Purifying Sweep tear away wards and the Void Aegis (Unravel hurts again for each); Counterspell and Unravel break a spell being shaped.
- [x] Aetheric Sight's active use (2026-11-25: L · SIGHT button · gamepad Y).
- [x] Set-pieces for the remaining area spells (2026-11-25); the incantation for the big ones among them (2026-11-26: Riptide, Water Conjure, Vine Grasp, Petal Storm, Spore Cloud, Purifying Sweep, Quagmire — the quick ones and the dispels stay quick).
- [x] Targeting polish: an aim line for bolts, the ring snapping to enemies (2026-11-25).

## 7. Fighting styles & moves ★
- [x] **The 14 style skills that said "not in 3D yet"** (2026-11-19, 0.15.0): Shadowstep, Piercing Lunge, Leaping Strike, Run Through, Flurry of Blows, Taunt, Aimed Shot, Snare, Mark Prey, Headshot, Pierce, Snap Cast, Chain, Release.
- [x] **Every style skill has its own move and effect** (2026-11-19, 0.17.0): a pose per skill in `models/character.js` (`move`: parry, riposte, guard, cleave, overhead, sidelong, chop, stab, haymaker, grab, headbutt, roar, wall, twirl, channel, raise, flourish, aim, vanish, beckon, spinhigh, land, cross); the blow lands on the move's impact frame; `game/skillFx.js` draws bursts, shock-waves, ground cracks, sweep arcs, stance auras (Rage embers, the Shield Wall pane, Deflect's whirling ring, Channel's gathering motes, Echo's orbiting sparks, Taunt's pulse) and marks on creatures (dazed stars, blood, roots, the hunter's mark, cracked armour, a limp). New sounds: parry, whoosh, roar, smash, puff.
- [x] **The stances do what they say** (0.17.0): Perfect Block (every blow nothing, attacker dazed), Shield Wall (front blows ×0.15), Deflect Arrows (nothing from range), Parry dazes the attacker and opens a 2 s Riposte window (×1.5), Backstab ×3 from behind, Vanish hides you (creatures lose you) and doubles the next hit, Echo repeats a spell at half power, Overload ×1.4 spell damage for ×1.5 mana; knockback for Haymaker, Grab & Throw (to the side), Windmill, Release, Snap Cast (`enemyCore.shove`, heavier creatures go less far, a stagger).
- [x] **Combat feel** (0.17.0): three-blow combos — the second comes back the other way, the third is the weapon's finisher (sword lunge, greatsword/halberd cleave, dagger stab, axe chop, mace/staff overhead slam, spear long lunge, bo spin, fists haymaker; ×1.6, throws them back); every blow makes them flinch; a press during recovery is kept 0.35 s.
- [x] Per-weapon attacks (0.17.0): spear and bo thrusts levelled at the foe (they pointed at the sky), greatsword and claymore swung with both hands; shield **Block** (0.15.0).
- [x] Dual-wielding (0.17.0): a weapon in each hand — the strike key alternates hands, the finisher is a cross-cut with both blades.
- [x] (0.18.0) Bow loosed from full draw, crossbow kick and crank; a dodge (hop with the stick held while something hunts you within 7 m: a low dive, untouchable all the way); hit-stop on finishers, parries and perfect blocks (engine/hitstop.js); a red tell-fan on the ground under every creature winding up a blow; the left hand keeps its own favourites when both hands hold the same kind of weapon.
- [x] Dual-wand overpower (2026-11-25).
- [x] (2026-12-05) Favourites polish: skills in the Spellbook-style ⋯ menus, and style skills on the hands — the Styles page's ready skills have the ⋯ menu and hand badges, as the spells do (style skills already went on the hands from In My Hands).

## 8. Campaign ★
- [ ] ★ **The title on the road to Thaloria** (the user, 2026-12-27; with 0.71, Act I): early in Eldrin's campaign the story
  sends him down the road to Thaloria; where the view of the Citadel opens (the Eldoria's Prophecy cover, once its rework
  is done) the title and the name come up over it, as the Final Fantasy VII games do: it marks the campaign's
  beginning, or a step in it. Decided 2026-12-27: on chapter 3's trip to the Citadel; seeing it **unlocks
  this view for the game's title screen** (main.js coverShot, TITLE_COVER), and the other campaigns get the same: their
  own title moment, their own title view. To settle: the exact spot and hour.
  The palace is built only within 450 m: the view from the road needs a far stand-in.
  **The high road, agreed by the user 2026-12-27 ("yes we need a new road to Thaloria"):** leaves the river road south of the bluff,
  crosses the river on a bridge, climbs between dark cliffs with little to see, and opens on the whole view at the top (river, Citadel, fall,
  mountains): the title there. Then down by a second bridge to the Lower Town. A rockfall shuts the river road until the view is seen; after that
  both are open. Changes the land: rebake. Right after 0.70.0 is tagged.
  **Built 2026-12-28:** content/world/highRoad.js (the route, its land, the bridges' landings), game/highRoadStory.js (the rockfall, the
  title scene, the title-screen view, `flags.high_road_view`). Scene: at the lookout, 13 s, a tap skips it after 2 s.
- [x] Phase 9, one chapter per pass (built 2026-11-19; played through and filled in from the book 2026-11-25 — see ROADMAP) (from the book, the beat sheet and the lore DB): 6 Treachery's Bite (the Fire Gate, Oren's betrayal), 7 The Solitary Path (the Descent), 8 Inferno's Trial (the Inferno Labyrinth), 9 Eldoria's Heartbeat (the Ruins of Eldoria), 10 Heart of War (the Heartstone Chamber, the Ancient Door), 11 The Weight of Eternity, 12 Dawn's Embrace (Eldrin's Tower).
- [x] Chapters 1–5 reviewed in 3D (2026-11-19). Found: chapters 1 and 2 were not built (ch. 1's quest never started; ch. 2 a placeholder), and nothing led from one chapter to the next. Done: **ch. 1 Echoes of Stone** in the tower's study (the strata cores, the second journal, the letter from Silverrun — book ch. 1), **ch. 2 Dreamweaver's Call** (content/vision.js + content/prologue.js: the candle flattens, the bell rings every hour, the vision — the violet sky, the city out of true, the man who holds a door without a frame and breaks, the woman's silent vigil, the storm's eye: Vorgos's lines from the book; Eldrin wakes on the floor with the Compass), and the threads: each chapter now opens the next (3 Odyssey's Dawn → 4 Whisperer of Doubt → 5 The Elemental's Trial → 6 Treachery's Bite) with a "Next:" banner. Checked: the Sanctuary → Fire Gate way opens with Aether Sight.
- [x] The book's ch. 3, The Scholar's Life (2026-11-19): the compass tested at the study's window, the three fragments in the Forbidden Archive (a manifest, a canticle, a physician's note — Eldrin has held the Archive's key for thirty years, as in the book: the Library's register now says so), home to pack and lock the tower ("The scholar's life is mine to live no more.") — then Odyssey's Dawn.
- [x] (2026-12-05) Still in chapters 3–5: a cutscene feel for Oren's first meeting and the Hermit (camera moves) — the first talk arcs round to their face, then over the shoulder (main.js cineCamera).
- [ ] Lore DB sync owed for game-only places: the Corrupted Rim, the Hermit's camp (`origin: "game"`).

## 9. Skills, items & economy
- [x] (2026-12-05) Field Notes skill in the Skills book.
- [x] Tools (0.18.0): gathering takes out the tool the node needs (pickaxe, axe, sickle, rod) and works it, or kneels to pick; the Torch (merchant, 6 gold) held in the left hand lights the dark (a light every scene keeps at zero, so lighting it never rebuilds shaders). Lantern: not yet.
- [x] The claymore draws as the claymore (0.18.0).
- [x] Story rewards (0.18.0): chapters 6–12 give the Umbral Dagger, Manual: Shadow, a Crystalline Rod, a Heartwood Bracer, the Arcane Sceptre, a Void Pendant and the Staff of the First Covenant, with glint.
- [x] Werewolf change animation (0.18.0): doubled over and shaking, dark smoke and fur as the body turns, up with a roar (or a long breath).
- [x] (2026-12-05 autonomous run 2 step 6; 2026-12-06: spider silk/dusts made real items with recipes, bandit chests carry the new clothes, farmers sell produce — FARM_CATALOG) Shops and loot for the new clothes and weapons; crafting recipes for them.
- [x] ★ **A checkout step at merchants** (2026-11-18) (and other traders): put several items in a basket to buy or sell, review the total, then confirm — no more one-click purchases.

## 10. World & maps ★
- [x] **Map and minimap refresh** (2026-11-18): a parchment chart (ink shorelines, watercolour water, inked trees, hatched rock, blank parchment where unexplored; towns show streets, buildings and walls), a leather frame, a compass and a scale, drawn icons, labelled exits, pan and zoom, tap-to-set waypoints; the minimap is a bronze ring with N, turns with the camera (Options: north up), and shows the waypoint or a rim arrow with the distance.
- [x] Maps for the other places (found done 2026-11-25): let each region give the chart its roads and buildings, as Thaloria does (`mapInfo.groundAt`, `buildings`, `walls`).
- [x] (2026-11-25: every Eldorian DB place is in the open world; the Sanguine Vaults' inside added) **New regions from the lore** (38 DB locations; built so far: Thaloria Glade, Eldrin's Tower, Thaloria city and its interiors, the East Road and the Hollow, the Summit and the mountain, the Sylvan Sanctuary, Whisper-Wood). Missing: the Emerald Fields and the Weeping Stones, the Heartlands (Lake Aethera, Silverrun River, the Crossroads, the Sunken Temple), the Scarlands (Graywatch, New Ravenspire, the Obsidian Gate), the Silver Coast and Port Silver, the Sanguine Vaults, Iron Hollow, the Forbidden Archive, Nythoria, the Great Rift.
- [x] Dungeons and caves with puzzles; interiors for the new towns (2026-12-02):
  - Puzzles in the dungeon engine (def.puzzles): **levers** (iron bars across every way into the boss's room, raised when every lever in the other rooms is pulled; a tablet at the way in) and **rune stones** (each crowned with its own glowing sign; a tablet's riddle gives the order; right → a hidden chest, wrong → they go dark). Every dungeon has one now; the Keepers' Vaults both.
  - A new cave, **the Undercroft beneath Graywatch** (theme 'cave': boulders, glowing mushrooms; levers + runes; the Cistern Mother — a spider queen), its mouth at the edge of Graywatch's clearing. Game-only (origin: game).
  - **34 town rooms** (content/townInteriors.js — inns, houses, barracks, shops, chapels, sized from each building, seeded): a building with "interior" in its region file gets a door on its front wall — Duskmeet, Graywatch, Iron Hollow, Port Silver, the Crossroads, the Emerald Fields, Lake Aethera, New Ravenspire, Thaloria's lower town.
- [x] (2026-12-05 autonomous run 2 steps 3–4; 2026-12-06: an innkeeper and a traveller at the wayside inns) More: townsfolk inside the new rooms; more puzzle kinds (pressure plates, light the braziers, a moving-wall maze); more caves.
- [x] ~~Region editor: painting tools, place props, test spawns.~~ Dropped (the user, 2026-12-06): the land is shaped by Claude from screenshots and descriptions.

## 11. Release, platform & housekeeping
- [ ] Repo visibility: stay public, or go private plus a public releases-only repo (the app needs no key that way).
- [ ] A proper release signing key (today's is the debug key), and a store listing later.
- [x] PC build (2026-11-19, user choice: a downloadable desktop app): `apps/amo3d/desktop` (Electron) — CI builds a portable Windows .exe and a Linux AppImage on every release tag and attaches them to the release; Linux starts it once on a virtual screen and keeps a screenshot.
- [ ] A test on a mid-range phone.
- [ ] Release signing key: keep the debug key until a store release (user, 2026-11-19); switching means one uninstall on phones (saves lost) — add a save export first.
- [x] The player manual for 3D (2026-11-19): `apps/amo3d/manual.html`, shipped in the game (title → HOW TO PLAY): controls for keyboard, gamepad and touch, the hands, combat, styles, magic, enemies, the world, living there, the story, menus, options, the Workshop.
- [x] CI: actions/setup-java v5 (the deprecation warning).
- [x] CLAUDE.md: the DB counts are outdated (7 races now, not 6). (Done: CLAUDE.md has the 2026-11-26 counts, 7 races.)

## 12. Repo cleanup (later — asked 2026-11-25)
- [ ] Move the old 2D assets and unused related stuff (apps/amo, apps/tool_suite, LPC sheets, 2D-only tools and data) out of this repo to an archive, and clean the repo — plan it with the user first.

## 13. Waiting on the user
- [ ] Music per region — the user's tracks (not made yet; comes later).

## 14. Races ★
The lore DB already has 7: **Werewolf** (Guardians of the Wild, the Emerald Fields pack), **Aurorian** (elven, of light), **Nythorian** (elven kin of the Underworld: Seraphina, Malakar, Valen), **Fallen Aurorian** (Xarathos, Acheron), **Human**, **Shapeshifter** (Vexis), **Ancient Entity**.
- [ ] Decide: **dwarves are not in the lore yet** — add them as new canon (DB + world_lore), or leave them out?
- [x] Werewolves (2026-11-18): the Guardians of the Wild in the Emerald Fields (content/actors/werewolf.js) — upright wolf-men on digitigrade legs, an Alpha; neutral, they warn you off their ground, hunt Void-corruption, and the whole pack turns on you if you strike one. Codex entry 'Guardian of the Wild'.
- [ ] Werewolves, later: playable (the human ↔ wolf change), the Vexis story beat (he turns the pack against Kael), werewolf townsfolk or a pack village.
- [ ] Race traits in the rules (affinities, small stat leanings), playable races in New Game, race-specific NPCs and places.

## 15. Sculptor: dress and edit (asked 2026-12-16, after the items review)
- [x] Pick a model (base, body type, cast character), then **equip items on it** from the item list.
- [x] From the equipped items, choose which one to edit; a menu per equipped item, shown or hidden as it is equipped or taken off.
- [x] **Archetypes as roles** (content/models/archetypes.js: knight, monk, archer…): add, remove and rename roles; open one and edit each piece of its equipment.
- [x] Keep today's way of editing a single item as it is.
- [x] **Sync everything both ways** (the Workshop app ↔ the PC): today /api/wsync carries the layers, their alternates, cast, people, Library and NPC notes. To add: the roles (archetypes), the items' looks and any new editable file; and **models new on the PC** (new subjects, new pieces — today code, shipped only with a new Workshop APK) reach the phone without a new release (the app loading the Sculptor's code from the PC when it is reachable, its own copy otherwise).
  Done 2026-12-17 (0.66.3): docs/3d/SCULPTOR_DRESS_PLAN.md.


## Next, after the characters (the user, 2026-12-27)
- Back to the open world's look: some places still have the OLD trees, not the round ones — find every place (regions, stamps, Nythoria, far trees) that still builds them and move them to the new shapes. — Eldoria DONE 2026-12-27; Nythoria not looked at yet
- **The bar for 1.0's look (the user, 2026-12-27):** once the three things below are done and approved, the visuals are good enough for 1.0 and work moves to the CAMPAIGN (Acts I–III); not the end of the visual work, and other work remains before 1.0.
- [x] **Eldrin's new staff** (2026-12-27): ash, old silver, a pale crystal; walked with as a cane, carried low at a run. Weapons held in the middle of the fist on every body.
- **The user's order, 2026-12-27:** (1) clothes and armour, "especially hats and helmets, is a must"; (2) the glade's rim: white summits only if higher and steeper (an old volcano's or a meteor's crater), else no snow; (3) the open land must feel like the glade: "once I get out of it, it suddenly feels cheap" — rock piles, clumps of trees, props, irregular ground on the plains, coherent with each biome. — ALL THREE BUILT 2026-12-27, waiting for the user's look (WORLD_LOOK_PLAN.md, last section).
- Clothes (seen 2026-12-27, everyone but the heroes): skirts, robes and long coats flare like lampshades when walking or running and gape at the waist; sleeves that don't match the garment and bare calves on some Thalorians; plate cuirass holes; ragged waists on a belly; no real collars.
