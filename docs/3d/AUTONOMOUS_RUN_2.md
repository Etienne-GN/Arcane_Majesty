# Autonomous run 2 — plan & log (started 2026-12-05)

The user (going to a show): "Do everything you can do without me, especially model related, those missing, the maps,
dungeons, interior, shops and all this. GO". One commit per step on main; nothing pushed; no tags; the lore DB not
written; apps/amo never touched; the user's uncommitted Sculptor layers never touched.

Legend: ✅ done · ▶ in progress · ☐ to do

## 1. Missing creatures (v2 bodies, Sculptor layers, Library entries, placed in biomes)
- ✅ 1.1 Animals as data-driven v2 kinds (animals.js KINDS + buildAnimalV2 features): lion, lioness, polar bear, arctic fox,
  elk, corrupted elk, dark deer (+doe), corrupted deer, llama, turkey, stray/hollow cat, field/white mouse, shiba, boar,
  giant rat, corrupted boar/rabbit, void fox, the 9 birds, heron, plague heron, vulture, ash vulture, carrion crow,
  giant/rot frog, fire/ember lizard, glow/blight moth. (cave fish, shark: water creatures — left for later)
- ✅ 1.2 The 10 spider colour variants (giant spider recoloured)
- ✅ 1.3 Human-shaped monsters on v2: skeleton archer, scout, rift walker, mirror shade, soul eater
- ✅ 1.4 Odd shapes: wisps (wisp, will-o'-wisp, resonance wisp, blizzard sprite, shadow sprite), treant, vine horror, bog
  lurker, crystal golem, runic turret, void spawn, void crawler, mushroom & amanita walkers
- ✅ 1.5 Into the world: biome wildlife/creature tables, dungeons, caves

## 2. Bosses — one per campaign act that has none (existing lore only)
## 3. Dungeons & caves — pressure plates, braziers, a moving-wall maze; 2–3 new caves (origin: game)
## 4. Interiors — townsfolk in the 34 town rooms (innkeepers, shopkeepers, residents)
## 5. Clothing (§4) — more garments per Forge slot, metal tints; wearable rules items mapped to 3D parts
## 6. Shops, loot, crafting for the new clothes and weapons
## 7. Library phase 2 — classes (objects, wearables, NPCs), clone, Forge → Library
## 8. Leftovers — Field Notes skill, favourites polish, Oren/Hermit camera moves, TODO housekeeping

## Log
- 1.1+1.2: 41 animals (animals.js KINDS: neck, antlers, mane, eyeC, earK, legK, frog, moth/hover, fanK, cat/none tails — classic and v2), 10 small spiders (bodies2.js SPIDERS, the giant spider's shape at 0.62), every one a Sculptor subject with its own empty layer; placed in the biomes' wildlife/creatures. Checked: tools/models/sheet.mjs (contact sheets), tools/spawn_check.mjs (spawned in the Deep Shaft: fighters engage, the rest wander, all die, no errors).
- 1.3–1.5: 19 monsters in content/actors/bodies3.js — skeleton archer, brigand scout, mirror-shade, rift-walker, soul-eater on the v2 man (humanRig; classic boxes for Classic models); wisps ×5, treant, vine horror, bog lurker, crystal golem, void-spawn, runic turret, void crawler, mushroom & amanita walkers built in code (Sculptor 'Mob · …' shapes them). Shooters (archer, turret, blizzard and shadow sprites) loose bolts that fly at where you stood and back off when you close (beast.js BOLTS, amo keepDistance). Placed in 16 biomes and 6 dungeons. Checked: sheets b1/b2, spawn_check (all engage/wander and die, no errors; arrows 142→132 hp, turret bolts 142→108).
- 3: puzzle kinds in engine/dungeon.js — plates (all held down at once; each rises after `hold` s), braziers (light all before the first gutters out), shifting (corridor blocks rising/sinking in two groups out of step). Three caves (content/dungeons.js, origin: game): the Drowned Grotto off Lake Aethera (lvl 16, braziers + plates, the Mire-Heart), the Rime Caves under the Summit (lvl 21, a new 'ice' theme, braziers + levers, the White Sleeper), the Root Hollows under Whisper-Wood (lvl 24, maze + shifting walls + plates, the Rotting Oak); mouths (mine props, doors, landmarks) in the region files. Checked headless: entrances arrive passable; braziers and plates open their chests; the walls toggle.
- 4: the 34 town rooms have keepers (townInteriors.js roomPeople → interior.js createVillagers): an innkeeper behind the bar who rents a bed (8 gold) and a patron or two in the inns, a shopkeeper whose wares follow the shop's name (tailor → 'tailor', smithy/armoury → 'armourer', books/exchange → 'guild', harbour → 'cartographer', else general), soldiers in the barracks, a chaplain in a chapel, a resident (sometimes a child) in a house; each with a few lines. Checked headless: six rooms, every keeper talks, shops open.
- 5: 14 new Forge garments — torso vest, apron, vestment, brigandine; legs breeches, greaves, kilt; waist rope belt, belt and pouches, tassets; neck amulet, gorget; headgear kettle hat, veil; cape fur cloak, short cape — each translated for the v2 bodies (v2/wardrobe.js TORSO entries; kilt hangs as a skirt, breeches show hose and greaves steel below the knee). 33 wearable items in packages/rules (items.js), with metal finishes as tints (blackened, bronze, gilded cuirasses, greaves, gauntlets, a bronze helm); neck and waist pieces are accessories naming their part (wearSlot; game/wardrobe.js now dresses accessory1/2). A TAILOR_CATALOG (the tailor shops' stock, CATALOGS.tailor) and more for the armourer. Checked headless: the Forge builds every new part on Classic and New models without errors; wornLook dresses all six test sets.
- 6: the new clothes in the economy — 21 crafting recipes (craftingRecipes.js `craft_*`: cloth from reed fibre and hides, steel from ore, the blackened finish with ember stone and corrupted essence, gilded with silver and a pearl); loot on the humanoid enemies (brigand scouts drop hoods, breeches, pouches; cursed knights the blackened pieces; skeleton archers kettle hats; ice revenants fur cloaks; sentinels gorgets, tassets, a bronze helm, rarely a gilded cuirass; dark druids robes and sashes; mirror-shades the glowstone amulet); the shops from step 5 (tailor, armourer). Checked: every recipe, catalog entry and new loot id names an item. (Seen, not mine: four old spider loot ids in worldMap.js name no item — ruby_dust, bone_dust, shadow_essence, spider_silk.)
- 2: the acts checked — Act II has Malphas, the Elemental, Oren, Xarathos; Act III Voraun and the Shadow Balrog; Act I had none. Its boss, from the book (ch. 4, Odyssey's Dawn): the shadow-touched pack's lead creature, "the largest, the one whose eyes burned greenest", ringing the fire in the East Road's Birch Copse — the Pack-Leader, a boss void-stalker (always elite, 1.7×, stays dead) among the copse's three stalkers (eastRoad.js). No new lore. Checked headless: it stands in the open world's East Road and dies. (Also: the kettle hat and veil hide the hair, as hoods and helms do.)
- 7: Library phase 2 was already in place (classes for creatures, people, world objects, weapons and wearables; clones through /api/library and content/clones.js; garment clones listed in the Forge beside their base; body clones in the Forge) — nothing to build; TODO §2b ticked.
- 8: the Field Notes skill (PlayerStats: a passive, level 3 and INT 8 — codex.js already wrote notes straight onto the page when it exists); a first meeting with Oren or the Hermit gets a camera move (main.js cineCamera: an arc round to their face, a beat, then over your shoulder; once each, stats.flags.cineMet); LORE_REVIEW has a new pending section for this run's game names; TODO ticked (§2b, §4, §5, ch. 3–5 camera, §11 CLAUDE.md counts). Not done: the favourites polish (skills in the ⋯ menus, style skills on the hands) — a UI change best made with the user. Checked: rules tests pass (npm test); headless, Oren's first talk shows his face then the shoulder.

