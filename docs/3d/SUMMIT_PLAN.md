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

## Next
1. **The long route** (replaces the zigzag in summit.js).
   - Hand-placed waypoints with heights, about 7% grade, 2–3 km long.
   - South side: from the Approach's notch (2745, −1912) a long ledge west along the Divide's flanks, a hairpin, and back east higher up the faces to the cleft.
   - North side: a long descending traverse west above the river gorge, then back east down to the bridge (`BRIDGE`, x 2768).
   - Carving: cut into the uphill side; a narrow built-up shelf with a sheer drop on the downhill side (an exposed ledge).
   - Check with `trail` (no point over 1.1) and region_map (no trench: cut depth along the route).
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
