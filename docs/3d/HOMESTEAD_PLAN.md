# Eldrin's homestead — glade & tower rework (asked 2026-11-28)

The user (French, verbatim gist): remove the shadow soldiers from the glade (they belong elsewhere); reshape the glade a bit
to fit the horse paddock near Eldrin's Tower; a dock on the lake with a rowboat; a garden; a small henhouse with 4 hens and
a cow; realistic trees (many overlap); enlarge the small lake so you can fish from the rowboat; things to do — pick
vegetables (provisions), collect eggs and milk, a well to draw water; a few animals, not many — a wolf pack OK but far from
the tower. "Make it cool: Eldrin is self-sufficient most of the time." A chopping block to split his wood. A bed in his
tower — a floor is missing: give him a bedroom.

## Done (commit b549341c)
- packages/rules items: carrot, cabbage, potato, fresh_egg, fresh_milk, well_water; dishes vegetable_stew, baked_potato,
  herb_omelette, honeyed_milk, farmhouse_breakfast, travel_provisions, fishermans_stew (COOKING_RECIPES, unlocked).
- gathering NODE_TYPES garden / nest / milking / well / chopping (no tool) + YIELD_TABLES garden, eggs, milk, well_water, firewood.
- icons itm_carrot/cabbage/potato/egg/milk/water (src/game/itemIcons.js).
- apps/amo3d/start.sh (starts the amo3d-dev service).

## To do
1. ~~drop the shadow soldiers~~ DONE 2026-11-28 (wolf den now >50 m from the tower, >14 m off the road).
2. DONE 2026-11-28 — **Farm pocket** (surveyed): left of the tower stairs, tower-local u −32…−20, v −12…+10, flat at h≈0.7 (u,v from
   eldrinVale toLocal; u = right seen from the start, v = away). Widen by flattening in heightAt to ~u −34…−19, v −12…8
   (blend ≥6 m: the rim rises fast beyond d≈90). Lay out paddock (~10×8, fenced, `map.spawns.paddock`; main.js placeHorse
   default → `m.spawns['outdoor:paddock']`), garden (beds → `garden` spots), henhouse + yard (`nest` spot; ANIMALS.outdoor
   `['chicken',4,'Henhouse',4]`, `['cow',1,'Henhouse',7]`, `milking` spot by the cow). Add all to `reserved()` and landmarks.
3. DONE 2026-11-28 — **Well** by the stair foot (≈u −8, v −12.5, off the road ≥2.4 m; buildProp('well') exists) → `well` spot.
   **Chopping block** + woodpile on the plateau behind the pavilion (≈u −12.5, v 3) → `chopping` spot.
4. DONE 2026-11-28 (LAKE {x:-25,z:-33,r:32}, ~44×50 m) — **Lake**: the tower lake is mostly the vale's (valeHeight: v<−24 → −4.5); grow the raw LAKE east/south, e.g.
   `{x:-28,z:-30,r:26}` (road/start/campfire stay clear — check). Update the "The Lake" landmark.
5. DONE 2026-11-28 — **Dock + rowboat**: dock from the shore at ≈u −10, v −13.5 out 8 m (deck ≈ WATER+0.6); make it walkable via
   map.deckAt/groundAt (like bridgeDeck) and not blocked by deep water. A tackle chest on the dock: station
   `{mode:'chest', seed:['fishing_rod'], restock:true}`. Vessel `glade_boat` in main.js VESSELS (find via stamp
   'outdoor'; boat y = m.waterAt(x,z) − 0.05, not the fixed −2.05). `fishing` spots (yields `lake_fish`) out on the lake +
   one off the dock end; gathering.js: a `fishing` node look (ripples at waterAt), reach ~3.2 m for it; main.js: when
   in the boat and a fishing spot is near, G fishes instead of "Step ashore".
6. Trees DONE 2026-11-28 — crowns no longer overlap (fewer trees, ~400, none re-added: the user wants it so), trunks taller and crowns lifted so the hero stands clear under them.
7. ~~fewer animals~~ DROPPED — the user (2026-11-28): the current number is fine. Only the henhouse ones (step 2) get added.
   wolf den > ~45 m from ELDRIN.T and the farm.
8. DONE 2026-11-28 — **Tower bedroom** (eldrinTower.js): LEVEL y 10 "The Bedchamber"; floor at 10 with a hole over a new ramp study→bed
   (x 0.5→6.6, z −3.9…−2.3, y 5→10); remove the study bookshelf at angle 5.75; railings; levelOf y>9.5 → 3; wooden floor
   li≥2; bed, rug, wardrobe, candle light. A `bed` station: campfire.js MODES.bed (rest + "Sleep until morning" → 7:00,
   restore) + STATION_PROMPT.bed.
9. DONE (headless: each piece rendered, the game loads with them all) — Headless-test the glade (open world, stamp `outdoor`) and the tower, render views, commit.

## Next time (the user, 2026-11-28)
- **The hill round the farm looks too square**: the levelled field (glade.js `FARM` rect + `farmDist`, 5 m blend) cuts a
  boxy terrace into the slope. Rework: a rounded/irregular outline (noise on the edge distance, rounded corners, a wider,
  uneven blend), so the field sits naturally in the hillside.
- **Sculptor: cloning a sword fails** — the user tried to clone the sword in the Sculptor to make a new one and could not.
  Weapons (`weapon_<id>` layers, Library phase 3) have no clone path yet (clones exist for creatures only:
  src/content/clones.js, /api/library). Investigate and add weapon/prop clones.
