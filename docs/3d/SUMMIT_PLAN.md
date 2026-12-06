# The Summit of Despair, rebuilt (started 2026-12-06)

## What the user asked
- The horn west of Thaloria, behind the Citadel (`WEST_PEAKS` in eldoria.js), is THE mountain look. The user called it "fucking awesome".
- The Summit of Despair should look like it, but even bigger.
- The mountains around the Summit should look the same and be **unclimbable**. Only the pass through the Summit lets anyone through.
- The old pass (the hand-built `content/mountain.js` map, 190 m across) is disliked, so start from scratch.
- **The route is long and winding.** A medieval way over the mountains takes long detours. It should feel like the Fellowship crossing the mountains in LOTR: long ledges along cliff faces, hairpins, snow, exposure. A quick zigzag up a valley is not it.
- No invisible walls for flying (the drift restriction stands). For walking, steep rock that you slide down is the "wall".

## Done (stage 1, 2026-12-06)
- `content/world/summit.js`:
  - `HORNS`: the Summit at about 950 m (`SUMMIT_PEAK`), plus a chain of 420–720 m horns along the Divide (RIDGE, SPUR, DIVIDE_EAST), shaped with the `WEST_PEAKS` formula.
  - `KEEP`: the places nearby stay clear; so does the Sanctuary → Fire Gate vale, and the river runs in a gorge at the Divide's foot.
  - A cleft over the Summit's west shoulder (`PASS`, about 175 m) with valleys south and north.
  - Colours: snow above about 250 m, grey-violet rock bands, a trail colour.
- eldoria.js:
  - The old ridge, its dip and `SUMMIT_HORNS` are gone; `summitLand()` runs after the river.
  - The old `the_summit` stamp (mountain.js) is **removed**.
  - The crest wall's gap is at the new `PASS`.
  - The Approach stamp has `ringMax: 90` (stream.js), so the massif stands close behind it.
  - `keepWater` keeps the trail's own grade through the Approach's ring.
- Unclimbable ground: `createStreamWorld({ steep: 1.1 })`.
  - stream.js `slopeAt` and `passable(x, z, y)`: you can't walk up ground steeper than 1.1 outside a place.
  - player.js: on such ground you slide down, as on the old mountain. This doesn't apply when swimming or mounted.
- Tools:
  - `node tools/node_world.mjs region x0,z0,x1,z1 step out.bin` then `python3 tools/region_map.py out.bin out.png name:x,z…`: a top-down map with contours, and red where the slope is over 1.
  - `node tools/node_world.mjs trail`: the trail's length and the steep points on it.
  - `node tools/node_world.mjs stamps` and `river a,b`.

## Done (stage 1b, 2026-12-06): the long road
- summit.js `ROUTE`: waypoints with heights.
- `laidRoute()`: a walker lays the road on the massif as it stands (`CARVE.on = false`). It steers within ±60° of each waypoint toward rock at the road's height, so it builds ledges, not trenches.
- Grade: 12% (21% at worst, at one hairpin).
- Spacing: legs keep apart by 11 m + 0.6 × their height difference. The road never runs within 45 m of the river except at the bridge.
- `nearTrail()`: a cut bank above the road and a narrow shelf below it. The cleft opens to ~17 m wide near the pass.
- The route, 3.5 km:
  - Approach notch → west to a hairpin under the western horns.
  - A long ledge east above the Approach, onto the Summit's south face.
  - A hairpin, then west to the cleft → the pass (175 m).
  - North: a long traverse west above the gorge, a hairpin, then a long descent east to the bridge (x 3000, deck 9 m), into the Sanctuary ↔ Fire Gate vale.
- The road always walks: `steepOff` in stream.js. Through the Approach's ring it keeps its own height: `stampHeights(…, forceAt)`.
- Check with `node tools/node_world.mjs trail`: no point over 1.1. `trailpts f,f…` gives viewpoints along it.
- Seen in game: the north traverse is the LOTR look (a ledge on a sheer cliff, the forest far below). Elsewhere the cut reads as a U-shaped trench. The terrain grid is 2.7 m, so banks blur; the road was widened to 7 m.

## Done (stage 2, 2026-12-06): the story on the mountain
- `content/world/summitPass.js`: overlay places (engine/stream.js `st.overlay`: set on the land as it stands, no ground
  of their own — also the vehicle for roads' waymarks, camps and farms):
  - `the_summit` — the ring of old stones on the pass ledge, Malphas in it (the quest starts there, main.js
    placeStory), a gate of flame across the road north of the pass until `malphas_retreated`; the gusts on exposed
    ledges high up (warned, they push toward the drop). Old saves at `the_summit` land on the road below the pass.
  - `summit_cairn_0…5` — cairns along the road (touch: you come back there after a fall), Gloom-Beaks, a Crag-Fiend,
    Frost-Shades.
- The road narrowed to ~5 m (TRAIL_HALF 2.4), trodden snow on it above ~215 m. Falls hurt in the open world
  (`world.fallDamage`; a slide counts a bit under half its drop).

## Next
0. **Steep and dangerous** (the user, 2026-12-06: "the summit has to be a snowy mountain with a steep and dangerous path").
   The road as laid (7 m wide, 12% grade) reads as a safe mule track. Make it narrow (2–3 m) on the exposed stretches,
   steeper in places (steps cut in the rock, short scrambles), with sheer drops and no parapet; snow on it high up; gusts
   and falls that hurt (`fallDamage` on the mountain stretch).
1. **The road's look.**
   - Sharper ledges: a finer terrain mesh along the road, or rock-wall meshes along the cut.
   - Fewer trench stretches: more waypoints where the walker had to cut through a spur.
   - Cairns on the exposed stretches (no parapet: it should feel dangerous); snow on the road high up.
2. **The pass place** (a new `the_summit` stamp on the world's own ground: `heightAt` = the land, `oy` 0).
   - Malphas and the ring of old stones on the `PASS` ledge.
   - Cairns as respawn points along the route.
   - The bridge deck (`deckAt`).
   - A gate of flame across the route north of the pass, until `malphas_retreated`.
   - Beasts: Gloom-Beaks on exposed stretches, Frost-Shades, a Crag-Fiend.
   - `onPlace('the_summit')` starts `main_whisperer_of_doubt` (main.js `placeStory`).
   - Old saves at `the_summit` land on the route.
3. **Atmosphere:**
   - Gusts on exposed ledges, a cloud band, falls that hurt on the mountain.
   - Caves through shoulders and a rope bridge as set pieces (as in mountain.js, which stays as a reference until then).
4. **Check:** in-game views from the East Road and the Approach, a walk up the whole route (headless), phone perf.
