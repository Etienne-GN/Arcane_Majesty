# 0.69 A refined and living world — plan (draft, 2026-12-17)

**2026-12-18, the user: "69 and 71 should go together"** — A living world (was 0.71) is part of this milestone: townsfolk
with daily routines (work, market, tavern, home at night), people on the roads, animals and birds, the sounds of places;
and the models left from the Sculptor part 2 (every NPC and creature checked on the new bodies, the buffed and werewolf
body types to their sheets, hair edited on the body). The world is made beautiful and alive together, place by place.

The user (2026-12-17): *"I'd like a point in the roadmap where we try to add details and fine tune the overall look of
the world, I want it refined, its far from what I want now. If we can make this run on a S8 at Medium now, I am
persuaded we can make it run smooth and be much more beautiful than what it is now."*

To be detailed into steps when 0.69 starts (after 0.68 Mounts), with the user. The frame budget stays the rule
(PERF_BUDGET.md: 60 fps target, 30 floor, the S8 at Medium); beauty is bought with better shapes, colours, light and
detail placed where the eye goes, not with more of everything.

## Thaloria — the user's picture of it (2026-12-17, as they would describe it to someone)

> The image depicts a sprawling, sunlit medieval fantasy city inspired by the style of Mushoku Tensei, built across
> tiered cliffs and split by a rushing turquoise river.
>
> In the foreground, a wide cobblestone (pavé) street slopes toward the water, lined with half-timbered buildings
> featuring terracotta roofs, stone foundations, and flower-filled window boxes. Small shops and stalls spill onto the
> street—a bakery with fresh loaves under a striped awning on the left, a produce stand stocked with fruits and
> vegetables on the right, and hanging wooden signs marking inns and blacksmiths. Townsfolk, merchants, a covered
> horse-drawn wagon, and a pair of armed adventurers stroll along the road.
>
> Connecting the districts are grand arched stone bridges spanning the river below, where small boats navigate past
> cascading waterfalls and wooden docks. Further back, a tall aqueduct and higher stone viaducts lead up toward a
> massive, fortified castle perched on the distant hillside against a backdrop of rolling green mountains, fluffy
> cumulus clouds, and soaring birds.

What that asks of the city (to check against Thaloria plan B: the river south of the city to the sea, the Citadel on
its cliff, the Lower Town as the port):
- **Tiers** — the city stepped up cliffs, districts on terraces, streets sloping down to the water.
- **The river** — rushing, turquoise, through the city; waterfalls between the tiers; boats and wooden docks; every fall
  with a source and an outlet (feedback: water coherence).
- **Bridges** — grand arched stone bridges joining the districts; an aqueduct and higher viaducts climbing to the castle.
- **Streets** — wide cobbles (pavé); half-timbered houses, terracotta roofs, stone foundations, flower boxes; awnings,
  stalls (a bakery, a produce stand), hanging signs (inn, smith).
- **Life** — townsfolk, merchants, a covered wagon (0.68's carts), adventurers; birds overhead.
- **The castle** — massive, fortified, on the hillside above everything; green rolling mountains behind.
- **The sky** — sunlit, fluffy cumulus.

## Thaloria — the steps (draft 2026-12-18, to approve with the user)
What the city is now (survey 2026-12-18): a ring-walled city of ~330 houses on a gentle round hill (8–36 m), blue-grey
slate roofs, the north canyon's river skirting it outside the wall, the Silverrun further south, the Citadel on its
headland west. Nothing of the picture's tiers, falls, turquoise water, arched bridges or terracotta.

**Decided with the user (2026-12-18):** the **north stream** (the canyon's, now skirting the wall) is turned to run down
through the city, falling at each tier, into the Silverrun at the Lower Town port; **half-timbered houses, terracotta
roofs and flower boxes** everywhere, the **college and the scholars' quarter stay grey stone and slate** on the crown;
the **Citadel keeps its headland** (Plan B, the cover view), a viaduct and the aqueduct climbing to it from the upper
tier; the plan drawn from the text (no image).

- **R1 — the plan**: a to-scale top-down plan from the picture (feedback: draw it before building) — the tiers, the
  river's course through the city with its falls, the bridges, the aqueduct and viaducts, the castle, the districts
  and the main streets; reviewed with the user before any building.
  **R1 draft (2026-12-18): docs/3d/world/thaloria_069_plan.png** — the city's three tiers stepping down north → south
  (upper ~34–38 m: the college and the scholars' quarter in stone and slate; middle ~22–26 m: the market, temple, guild
  hall; lower ~10–14 m: inns and crafts by the South Gate), cliffs between them; the north stream leaving the canyon
  east of the North Gate and running through the middle of the city, three falls (36→24, 22→12, 10→2 into the port);
  three arched bridges (the middle one the grand bridge by the market); the aqueduct from the north-east heights on
  arches over the stream to the college; the canyon's west reach fed by its own snowmelt spring; a viaduct from the
  West Gate along the ridge to the Citadel's terrace; the Lower Town as the port on the Silverrun.
- **R2 — the land**: the hill recut as terraces with cliffs between them; the river's channel through the city, its
  falls between the tiers, out to the Silverrun at the port (a source and an outlet); turquoise rushing water.
- **R3 — streets and houses**: the street plan regenerated on the tiers (thaloria_plan.py), wide cobbled streets
  sloping to the water, stairs between tiers; houses half-timbered on stone foundations, terracotta roofs, flower boxes.
- **R4 — bridges and the castle**: grand arched stone bridges over the river, the aqueduct, the viaducts climbing to
  the castle; the castle massive and fortified above everything.
- **R5 — life**: the bakery's striped awning, the produce stand, hanging inn and smith signs, docks and boats on the
  river, a covered wagon (0.68), adventurers, townsfolk on routines (work, market, tavern, home), birds overhead.
- **R6 — sky and light**: sunlit, fluffy cumulus, green rolling mountains behind.
- **R7 — the port**: interiors' doors, quests and story positions moved; chart and minimap; the map rebaked; the frame
  budget on the S8 at Medium (perf_survey, q=low and medium).

**Progress (2026-12-18, the user: "Proceed"):**
- R1 plan approved; R2–R4 built (commit 79c2b2e2): three terraces with stone risers; the north stream through the city
  (quays, falls, three arched bridges) into a canal sunk in the Lower Town's plain, under the road on an arched bridge,
  to the Silverrun. **Its source is the aqueduct** (the canyon's water lies ~40 m below the city's top: it can't feed
  it), from the north range over the canyon into a basin at the stream's head. Terracotta, plaster, timber and flower
  boxes outside the slate college quarter.
- The Citadel's viaduct (67a20a3f): the West Gate road on an arcaded causeway, battered stone flanks, parapets.
- R5 (421104bd): the port (stone wharf, three jetties, moored boats, a crane, cargo, a covered wagon, a boatman for
  hire), striped awnings and produce stands round the market, hanging signs (bakery, inn, smith), birds over the city.
  Townsfolk routines were already there (their spots moved into the new city, never in the stream).
- R6 (5ff30c16): cumulus round the horizon in every open-air map.
- R7 (90d0de9a): gates' ways in kept clear, all 16 doors and 26 spawns checked; frame budget on low: Thaloria 337
  calls / 249k tris, the Citadel 300 / 275k (no flag); land and map rebaked.
- Left for the phone: Medium on the S8, and the user's look.

## Then the world everywhere (to list with the user)
**Progress (2026-12-18, the user: "Do 2, 3, 4"):**
- Grass tufts and ferns no longer black spikes (smooth shading, normals leaning up: engine/lib.js tuftGeometry).
- Daylight shade lifted: sky fill 1.1 → 1.4, sun 2.8 → 2.6, a lighter ground bounce (engine/sky.js, outdoor.js).
- Water ripples: the world's water (rivers, lakes, sea) bends its normal and tint with a few moving waves — sun glints,
  no flat slab (engine/stream.js).
- Living world: birds over the open land everywhere (buildWildBirds); the sounds of places — wind, water near you,
  birdsong by day, crickets by night (engine/ambience.js). People on the roads (roadfolk) and the wild animals were
  already there.
- The village day (villagers.js): the working folk walk home at night and come back out in the morning.
- Looked over: trees, cliffs, roads and the view from a height read well in the shots (Whisper-Wood dark on purpose);
  left for the user's eye on the phone. Frame budget on low after all of it: Thaloria 338 calls, Duskmeet 93, Lake
  Aethera 91 (no flag).
- Left: the NPC and creature model checks (with the user's sheets, in the Sculptor), and the S8 at Medium.
Light and colour grading, sky and clouds, water (rivers, falls, the sea), ground and its detail near the eye, trees and
foliage, rocks and cliffs, roads, villages, distant views (the horizon, what is seen from a height) — each tuned on the
phone at Medium, before/after shots side by side.

## The glade trial (2026-12-26)
The user: BotW as a *reference* for the level of finish ("I don't want it to look like botw exactly"), our own style kept;
"1 to 4 ok, make sure everything we add is toggable, so we can see the load it brings". Built in the glade only, each part
switched on its own in **Options › Graphics › Look**, at once, no reload (engine/look.js; `?look=none`, `?look=light,haze`):
- **Light and colour** — warm sun, cool shade, the glade's own colours for dawn, noon, dusk and night (gradeLight).
- **Haze** — distance takes the sky's blue, then the horizon's colour as the dome shows it; warmer toward the sun (fog chunk).
- **Grass and wind** — two fields of blades that follow the player, one draw each (content/gladeGrass.js: only the cells you
  come to are sown again), on green ground only; the same gusts in the trees, bushes and flowers. Off by default on Low.
- **Edge light** — a soft rim of sky light on people and creatures only (the LOOK_RIM define, tagged a body at a time).
They fade out over 90 m round the glade and are 0 elsewhere. **Measure** (same place) times each part off/on in turns; the F3 bar shows
the game's ms and the graphics card's ms, since a phone held at 60 fps hides the load.
Measured in the glade, 1280×720, desktop card, High: grass +1.5 ms and +176k triangles; the other three within the noise (±0.2 ms);
no draw calls added (the blades take the place of the old tufts). The phones decide: S8 and S25 to measure.
The user on it (S25, 2026-12-26): "It's awesome", and four things to put right, done the same day:
- **The road's colour** flipped between tan and near black on the way to the glade (109 jumps over the world's roads): the earth was
  chosen by whether the grass beside it was a hair lighter or darker. Now one tan on green land, darker on pale sand, eased over
  32 m (`roadEarth`, eldoria.js) — it only steps where a town's cobbles begin.
- **The pavilion** hung over the slope: the homestead's levelling had dug 2 m out from under it. It stops short of the tower's
  terrace now (`terraceDist`), and the pavilion has a stone footing.
- **The bridge** is rebuilt from the terrace's edge to a raised far bank, the path running from the tower's door over it.
- **Rocks** (content/rockShapes.js): balls cut by random planes, seated in the lowest ground under them, moss on top, smaller
  stones round the big ones; merged into one mesh. In the glade only so far.
Then, before spreading it ("work on the trees a bit, don't make them too heavy … and the water too"), two more switches:
- **Trees** (content/gladeTrees.js) — the same trees where they stood: leaf masses instead of clean balls, pines in tiers of ragged
  boughs, roots, limbs, birch marks, shade painted into the crown. The meshes swap geometry, so no draw is added: about +40k
  triangles on High, +28k on Low. Off by default on Low.
  Rounder since (the user: the leafy trees and the bushes): leaf masses lit mostly as balls, bushes of three masses under the
  same switch, faces buried in a neighbour left out. Now +64–81k triangles a view on High; on Low +45–85k, about +0.14 ms on the PC.
- **Logs, fences and stones** (content/gladeProps.js; the user: "the props like the big log in the ground needs rounder shapes too") —
  logs with moss, stubs and sawn ends, the stump and woodpile, round posts and rails, the dock's piles, bales, trough, pail, cabbages,
  the standing stones and their altar. Colliders as they were; no draw added; on Low about +14k triangles, +0.09 ms on the PC.
  Since: the henhouse (boards, thatch), the campfire, arches and monolith too — in the glade only, their builders are the world's.
- **Slopes and cliffs** (engine/landLook.js; the user: "do 1-4") — the glade's ground and the world's land round it lit as smooth land,
  steep faces broken into flat facets like the rocks, a ragged line where grass meets rock. Pixels only. The dearest part on Low:
  +0.45 ms on the PC (one set of facets there, two on High).
- **Lighter shadows** (look.js uShade) — a little sky light where a surface is dark, more for dark colours: trunks no longer black. ~0 ms.
- **Animals** (engine/softBeasts.js) — smooth normals but across creases over 65°; one animal at a time within 70 m. No triangle, ~0 ms.
  All eleven parts on Low: 1.9 → 3.5 ms on the PC (lake view, 1280×720).
- **Water** (content/gladeWater.js) — clear at the shore and deep blue farther out by the bed's real depth, a thin lapping foam line,
  slow swells that are gone by 45 m (never 0.69's far ripples), a little sky at a low angle; the stream in smooth threads. No triangle
  or draw added. The falls are as they were.
- **Roads and paths** (engine/pathLook.js; the user: "the road color and how it is splited from grass") — on every road of the
  world, not the glade's only: each pixel is earth or grass by its distance to the edge broken by noise (it was a blur a metre
  wide), darker ruts, stretches of grass between them, patchy earth; at a junction only the earth is drawn. The glade's paths and
  beach the same way, from a small mask over its ground (`userData.ownLook` keeps that ground out of a place's merging). Roads on
  sand are a brown earth, no longer near black (baked). Low, desktop card: about +0.3 ms, no triangles to speak of.

**Spread, step 1 (2026-12-26, the user: "Ok spread the look we'll see"): the glade's road to Thaloria.** `lookAt(x, z)` in
content/world/eldoria.js says how far the look reaches (full within 260 m of the road, gone at 400 m, fading out inside the city's
walls): the next land is one more term there. Light, haze, shadows, edge light, slopes and animals follow it by themselves. New for the open land:
- **Trees** (gladeTrees.js `worldTreeShapes`): the glade's on your own tile, three leaf masses a tile away, one farther.
- **Grass** (gladeGrass.js `createGrass`): the same two fields over the tiles' own ground, none on roads or in places.
- **Haze** thinner in open country (look.open), or Thaloria washed out from the road. **Tile edges**: normals no longer take in the skirts.
- Not carried over: the lake's water (the world's sheet has no depth to go by), props (none along the road).
- PC, 1280×720: High +200–350k triangles a view, +2 draws; Low, all twelve parts 1.03 → 1.55 ms; walking it, +1.5 ms of game time a step.
**Clouds** (engine/clouds.js, tools/bake_clouds.py; the user: "they look like Mario bros clouds lol"): eight clouds worked out as
volumes, their light from three sides kept in one picture (141 KB), lit by the real sun. Everywhere but Nythoria. One draw, ~0 ms; off = no clouds.
**What changed too fast** (the user's three pictures, 2026-12-26): a road's strip was left out inside any place, signposts, milestones and
farms included — now only inside places with a ground of their own, and it runs 5 m under their edge, its ruts fading (`plainAt`). The
glade had no road at its way out: `WAY` (glade.js), from the start through the arch and the pass, trees on it taken out. The glade's grass
goes up to its outline, the land's grass grows on farms, and the land takes the glade's colours point by point (`map.tintAt`), not a sector's average.
Next if the user likes it: Thaloria itself and the East Road, then region by region, one palette each; the slow part after is animation.

### The glade's animals (2026-12-26)
The boar, deer and doe, cow, rabbit, hen, crow (and every small flying bird) and the wolf have their own anatomy after the user's sheets
(`models/v2/wild.js`); the fox got jointed legs and its coat, the horse a falling mane, hanging reins and dark stockings (their
sculpted points kept). The wolf is drawn anew: the user said not to mind his sculpted points, which rest unused in `layers/wolf.json`
(its parts have other names); the jackal and the stalkers keep the first shape. Real gaits for each (`gaits.js`). Birds take off:
crouch, leap, hard beats, glides, a flare and a settle (`flight` in `actors/animals.js`). 750 to 1,850 triangles an animal.
The troughs are hollow (the water's top was level with the block's, and flickered).

Rocks and collisions (2026-12-26): a rock's collider is fitted to what stands out of the ground (`fitCollider` in `content/rockShapes.js`:
a capsule along its longer side, up to its real top), in the glade and the region maps; the stones broken off round a big one and the
tall river stones have their own. Over 120 random rocks: air that blocked you 31% → 8% of the rock's area, rock you could enter 8.1% → 6.6%.

**The horse, after its sheet (2026-12-26, the user: "review the horse", "the head looks too small", "compare with ref the head shape"):**
redrawn in `buildHorseV2`: deeper body, thick arched neck, real knees and hocks, thin cannons, flared hooves, a full tail. The head is
`HORSE_HEAD` (half rings, poll to lips): short and deep, a blunt muzzle, a round jaw, hanging lower, ×1.1 (1.22 was a bit too big). The bridle, reins, saddle,
girth and breast collar are laid on the body's own shape. Shaded soft and round like the other animals (flat planes
tried and turned down: "we keep rounded shapes"). Bay coat lighter (`#6b4a3c`). ~2,160 triangles (was ~1,430), no added draw calls. The user's sculpted leg tops kept.

**The look over all Eldoria (2026-12-26, the user: Thaloria, "then the rest of the worlds"):** `lookAt` = everywhere in Eldoria; each biome has
its `grade` (how far the day's colours go: 1 in meadows, .2 at the Rift). Places too: their trees, slopes, rocks, and grass (`map.grassAt`: regions, the
city, the East Road). Trails, streets and squares inside places are drawn by the distance to their edge (`wayLook` in `pathLook.js`, attribute
`aWay`), as the world's roads. A deep wood (over 600 crowns) takes simpler trees. The East Road's own road and the world's now meet (`joins` in
`eastRoad.js`; paint and trees only, the heights are unchanged). High, off → on: city +220k triangles, East Road 818k → 1,251k, Whisper-Wood 543k → 903k; at most
~10 draw calls more. Left: the Low preset's timing, the walking cost, places S4–S9, New Ravenspire's picture, Nythoria, the map rebake (East Road moved a little).

## Every tree round (2026-12-27, the user: "some places still have old trees not round")
- `content/wildTrees.js`: palms, banana plants, cacti, tropical shrubs, dead trees; `cliffShapes` (gladeTrees.js): the Citadel's cliffs (`world.addTrees`).
- A place's far trees are round too (they were the old diamonds); far cacti and dead trees no longer cones.
- Deep woods (> 600 trees: East Road, Whisper-Wood): the trees within 20 / 26 / 32 m (Low / Medium / High) wear the full shape, the others the light one (stream.js closeTrees).
- Bushes: East Road (userData.bush); the Sanctuary's arches and Elemental have round leaves (no switch).
- Heaviest spot on the East Road, High: 1.36 M triangles plain, 1.62 M with the trees. Low: trees still off by default.

## The glade's crater and the open land (2026-12-27, the user: "the glade feels awesome, but once I get out of it, it suddenly feels cheap")
- **Crater** (`content/craterRim.js`, one function for the glade and the world round it): the bed of an old volcano, one broken wall, high in the
  north behind the tower, low and wooded in the south where the road leaves. Snow only above the height where the rest of the world has it.
- **Open land** (`content/world/wildDress.js`, Look › Rocks, logs and thickets): outcrops, stones, thickets, logs, stumps, ferns, flowers, field walls,
  basalt, bones; a table a biome (`LANDS`). One mesh a tile for the big things, one for the small (seen to 75 m, 45 m on Low), no collisions under 0.4 m.
  Clumps of trees in the open (`copses`). The ground: knolls up to 4 m and banks up to 3 m (`lumps`, eldoria.js), bare earth and light and dark patches
  (stream.js). `lumps` and patches are baked: they stay when the switch is off.
- Snow and desert keep to their own trees where they rule (38% or more of the mix): no green oak in the snow.
- High, eight regions: 0.5–1.3 M triangles, 185–310 draw calls; Low (four regions): 251–425k, 115–226. A tile's slice at most 2.6 ms on the PC.
- Left: Nythoria; phone timing; the biome plan (which lands may touch, temperature, relief a land).
