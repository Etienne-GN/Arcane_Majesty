# Thaloria, the Citadel and the river, after the Eldoria's Prophecy cover — Plan B (2026-12-10)

Reference: the cover, hi-res (the user's upload, 2026-12-10); older copy `apps/amo/public/assets/eldorias_prophecy_cover.jpg`.
Drawings: `docs/3d/world/cover_topdown.png` (the cover read from above), `docs/3d/world/thaloria_planB.png` (plan B on
the world, to scale), `docs/3d/world/thaloria_planB_zoom.png` (the city, the Citadel, the Lower Town).

## Why (the user, 2026-12-10)
The first rework (a stair, a ravine and a headland in the canyon north of the city) was rejected: a floating stream, a
"path from the bridge to a hill without road", trees in the way. Then: "I look at the album cover and think about the map
and it makes no sense … we need to make a top down map from the album cover". The cover read from above:
- the camera stands on a high wooded cliff of one bank, looking **upstream**; the sun low on its left;
- a **wide, navigable river** (a sailing ship, a boat) → it reaches the sea downstream, behind the camera;
- upstream it opens into a calm lake/valley (an isle, fields, a distant spire); a great snowy massif far beyond;
- the Citadel on a **sheer rock headland** (~45–55 m) of the other bank, its front and great arch facing the river;
  a red-roofed hall beside it;
- **Fall 1** pours from under the Citadel (a stream or fountain through it); **Fall 2** is a brook cascading down green
  terraces of the same bank, downstream;
- the city is not seen: behind the Citadel's hill. A port probably at the village (the user).
Today the river runs from a dead-end canyon by the Sanctuary west to Lake Aethera — it never reaches the sea.

## Plan B (chosen by the user, 2026-12-10)
1. **The main river (the Silverrun's lower course)**: from Lake Aethera (kept: Silverrun River at 0,−908) north-east to
   ~(715,−1458), then **east along the south of Thaloria**, bending round the new Citadel's headland (its northernmost
   point under the Citadel), along the Lower Town's docks, **south through a gorge in the glade range's western saddle**
   (between its peaks at ~1370,−1525 and ~1580,−1345 — high cliffs, the cover's left bank), round the range's south
   along the glade road's valley, then **east across the plains to an estuary on the east coast** (~3970,−960).
   Navigable: 70–110 m wide, at sea level (the world's water plane), its bed carved well below it. Flows east.
2. **The new Citadel** on a 45–55 m sheer headland on the river's north bank at ~(1250,−1660), the city behind it; its
   front and great arch face the river (toward the cover camera); its terrace reached by a road from the South Gate
   (the city side), not by a cliff stair. Optional: a water stair down the cliff to a boat landing.
3. **Fall 1**: a spring and a fountain in the Citadel's court, its overflow through the great arch and over the cliff.
   **Fall 2**: a snowmelt brook off the East Road heights (the Summit range's snow), down terraces to the river east of
   the Lower Town. Both are landforms rivers (source → fall → the river).
4. **The Lower Town = Thaloria's river port**: moved ~40 m east/south onto the bank, docks on its south shore, a
   sailing ship and boats (buildSailboat / buildBoat).
5. **The north canyon** (today's river by the city's north wall) becomes a **tributary**: a snowmelt fall at its head
   by the Sanctuary (the Divide's snow), joining the main river west of the city. The old Citadel site north of the city
   goes back to hills; the North Gate's bridge stays (the way north).
6. **Roads**: a bridge where the West Gate → Crossroads road crosses (~880,−1555), one on the glade road (~1460,−1250);
   both high enough for ships. Re-route with tools/route_roads.mjs where needed.
7. **The cover shot**: from the left bank's cliff top (~1395,−1530, ~90 m) looking upstream (west/north-west): the
   Citadel on its headland, the river winding off toward the lake, the northern massif behind.
8. **Canon**: the Citadel is a game place (origin game) — its position changes in the layout and in scarif's DB (x, y);
   the Lower Town's too. The Silverrun reaching the sea (the Silver Coast's name) goes through the canon check before
   any DB sync.

## Stages
- S1 the main river's course, its valley and gorge; the north canyon as a tributary (source fall); the estuary. Check
  with node_world.mjs region maps and roadwater; rebake the map.
- S2 the Citadel's headland, the Citadel moved (citadel_plateau re-stamped), its road; Fall 1.
- S3 the Lower Town as the port (docks, ships); Fall 2; the bridges.
- S4 the cover shot compared with the cover; trees on the cliffs (pines, red shrubs); perf at q=low.
- S5 the world water map (every river and fall: source → outlet); then crisp road ribbons (the blurry roads).

## Superseded
The first rework (thaloriaGorge.js: the canyon round a northern headland, the cliff stair, the stream ravine) is
replaced by this plan; its uncommitted pieces are reused only where they fit (the canyon's carving, a ravine's flat
floor for streams, foam instead of mist puffs, a ribbon always reaching the water).

## Progress (2026-12-10)
- **S1 done**: the main river (eldoria.js `MAIN_EAST`, `mainChannel` — cut after every landform; per-stretch width, depth
  and each bank's steepness; the valley floor held above water) from the junction (715,−1458) along the city's south,
  round the Citadel's headland, past the Lower Town, through the glade range's western saddle, east to an estuary. The
  reach upstream of the junction narrow and fordable. The north canyon is a calm side-arm at the river's level (the user:
  no fall on the Summit's face — "not in the picture"). Stone bridges wherever a road crosses it (West Gate road).
- **S2 done**: the Citadel on its headland (thaloriaGorge.js `CITADEL`, 38 m, sheer river cliff), the region re-stamped
  facing the river (citadel_plateau.json: road from the west, parapet on the cliff, monolith inside), the road from the
  West Gate up the ridge (`CITADEL_ROAD`); Fall 1: fountain → channel → a parabola fall into the river, foam.
- **S3 mostly done**: the Lower Town moved 40 m east, its river port (quay, three piers, boats, a ship at anchor below
  the Citadel); the glade road re-routed up the gorge's east bank (no longer in the river); Fall 2: a spring on the glade
  range's western peak, cascading to the river (eldoria.js `LATE_STREAMS`: streams laid on the finished ground, so no
  floating water).
- Water: no mist puffs (flat foam at a fall's foot, on water only); a ribbon always reaches the water.
- **S4 begun**: the Citadel's ridge follows its road's curve (thaloriaGorge.js `RIDGE`, 12 → 38 m, road ≤10%); the
  cover's camera bluff across the river (`BLUFF`, ~58 m: green and wooded on top, under the tree line; sandstone faces
  sheer to the river; set over the hill that was there, after the lands — `bluffLand`); the river's bend round it rounded.
  The cover view: from the bluff top (~1395,−1528) toward the Citadel.
- **Cliff growth**: small pines and red-leaved shrubs on the ledges and faces of the headland, the bluff and the canyon
  (eldoria.js, after the port; `onCliffs` in thaloriaGorge.js; 560 instances, 280 on low, two draw calls).
- **Paused 2026-12-10** (the user: enough on the Citadel's surroundings for now). Where to pick up:
  1. a ~5 m step where the Citadel road leaves the West Gate (road 8, 61% over 2 m at 1192,−1866);
  2. road 7 dips 34% into the river's west reach (−1050,−680): a ford or a bridge;
  3. the DB positions of the Citadel and the Lower Town (canon check first);
  4. S5: the world water map, crisp road ribbons (the user hates the blurry roads).

## 2026-12-28: the camera, and what is left
The title's camera and the scene's last shot take the cover's framing (highRoadStory.js `COVER_EYE`): the user finds the camera fine for the title, but "we are still far from the view I want.. We'll come back to this later". PARKED until asked. Left to do: dark crags with pines and red bushes at the front left; much more greenery on the Citadel's rock and the second small fall; mist at the cliffs' foot, big golden clouds; the cover's lettering (dark, a glowing green edge; *Arcane Majesty* on top, *Eldoria's Prophecy* bottom right); warm low light.
