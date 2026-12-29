# Frame budget — every place, every preset

The game must hold its frame rate everywhere, not only where someone last looked. The target is the **low preset on a
Galaxy Note 10+** (Thomas's phone, 2026-12-06: 22–24 fps in the glade, ~15 in Duskmeet, 11 in New Ravenspire before
the fixes below). Medium and high scale up from there; a place that passes on low and keeps the rules below holds on the
others.

## The budget (low preset, the busiest view of a place)
| Measure | Budget | Why |
|---|---|---|
| Triangles | ≤ 400k | the Note 10+'s GPU at 1× pixel ratio |
| Draw calls | ≤ 350 | each call costs CPU on the phone's browser |
| One mesh | ≤ 60k triangles | a mesh is drawn whole if any of it is in view: a big sheet costs everywhere you look |
| Game tick | ≤ 12 ms headless | the CPU side: AI, people, streaming |

## Measuring: `tools/perf_survey.py`
```
cd apps/amo3d
systemd-run --user --scope -p CPUQuota=400% --quiet nice -n 19 python3 tools/perf_survey.py <outdir> --q low
#   --places "New Ravenspire,Duskmeet"   only those · --at x,z   one spot · --q medium / high
```
For every place (`place:` markers of the open world): it sets you down, streams the land round you, looks N/E/S/W and
keeps the worst view. It prints the triangles, draw calls, tick and render, plus the heaviest single meshes and their
owner (`stamp id`, `/ground` for a terrain sheet, `/inst` for an instanced mesh). It also flags TRIS, CALLS, MESH and
TICK against the budget, and writes `perf_<q>.json` to compare runs. Headless renders in software (swiftshader):
compare its milliseconds between runs, not with a phone. Triangles and draw calls are the same as on the phone.

Run it **under the CPU cap** (25%, the user's machine; one headless Chrome at a time).

## Rules for building a place (the fixes so far, kept)
1. **Ground in chunks.** A terrain is 64 m chunks (`engine/region.js` buildRegion does it), never one sheet across
   the place (New Ravenspire's 410 m sheet was 277k triangles drawn whole). Low uses a coarser grid (1.8 m, not 1.2 m).
   Hand-built places (glade, Thaloria, East Road, the Summit) must do the same.
2. **Flat colours merge.** Static pieces with a plain colour (Standard or Lambert — low is Lambert) are merged per
   64 m block when the place is stamped into the world (`stream.js` staticBatch). Everything else merges per look and
   per 128 m block: no city-wide meshes. Don't put a texture or glow on a piece that doesn't need it: it stops merging.
3. **People.** Region people (`createVillagers`) hide their small gear (belts, blades…) beyond 30 m and stop animating
   beyond 120 m. Townsfolk keep their NEAR 24 / FAR 160 m figures. Never build a crowd as separate full bodies at all
   distances.
4. **Trees: as many on every preset** (the user: the density is a region's look). Low draws them low-poly
   (`flora.js` treeLods), never fewer.
5. **Lights:** only the K nearest are real (`lightPool.js`: 3 low, 5 medium, 8 high).
6. **Far is free.** Places past the fog are hidden; sleeping places (beyond 220 m) neither draw nor update their life.
   Small props and gathering nodes only near. A place must not run anything every frame while asleep.
7. **Weather is cheap** (rain/snow: a few hundred line segments, +1 draw call). Don't add full-screen transparent
   layers.

## The process — new place, reworked place, or a review
1. Build it (world-geography / region recipes).
2. `npx vite build --logLevel error`.
3. `tools/world_survey.py` — the look (relief, edges, ground).
4. **`tools/perf_survey.py --places "<the place>,<its neighbours>" --q low`** — no flag. Then `--q medium` once.
5. Fix the flags before committing: MESH → chunk it; CALLS → merge (plain colours, fewer materials), cull small
   things by distance; TRIS → low-poly forms on low (never fewer trees); TICK → sleep far life, skip far updates.
6. Before a release: the whole survey on low (`perf_survey.py <outdir> --q low`, no `--places`) — no flag anywhere.
   Keep the `perf_low.json` of the release to compare with the next one.

## Hunting stutters — the hitch pass (2026-12-10; run it again after adding content)
The frame budget above is about a steady view. This is about the **single long frames** when something new streams in
(drifting toward a big place, a place finishing its build). The user's bar: **60 fps target, 30 fps floor**, no stutter
drifting over Thaloria, the East Road, the towns. When to run it: after adding a place, people, creatures, props, a new
kind of thing built in a place, or before a release.

**1. Measure: `tools/hitch_probe.py`.** It drifts the player in real time from 650 m out to the middle of each place and
records every frame (`globalThis.__hitch`, engine/loop.js + stream.js), then prints the median, the p95, the max, and
the worst frames with what happened in them:
```
cd apps/amo3d   # dev server on :5190; one headless Chrome at a time
HL_GPU=1 systemd-run --user --scope -q -p CPUQuota=400% nice -n 19 python3 tools/hitch_probe.py <outdir> \
    --places "new_ravenspire,duskmeet,port_silver,the_crossroads,citadel_plateau,whisper_wood,emerald_fields"
```
`HL_GPU=1` uses the real graphics card (render times like a player's; without it, software rendering: compare runs only
with each other). Reading a worst frame:
- `tick` = CPU (game + streaming), `render` = drawing. `prog+N` = N shaders compiled that frame, `geo+N` = N buffers
  sent to the graphics card.
- `slow:<place>:<ms>:<from>><to>` = one build step that took over 8 ms, between the yields labelled `from` and `to` —
  find the labels in the code (`yield 'r397'` in region.js, `'villager'`, `'nav'`, `'actor'`…).
- `tail:<place>.<part>:<ms>` = the end of a place's build (links, shaders, freeze, tiles, life, onStampBuilt, hold).
  A tail's ms runs across yields, so a big number there may be spread over frames: trust the frame's own tick.
- `progsrc` = where shaders were compiled; `warm (main.js…) < maps.js step` is a map change (a door), behind the
  black loading screen — not felt.
- A frame with **no event** but a big tick: profile it (step 3).
- Always run the same probe **without your change** to compare (`git stash push -- <your files>` only, never the
  user's uncommitted model layers), so you know whether a spike is new.

**2. Fix by kind** (the causes found so far; the fix kept as a rule):
| What the probe shows | Cause found | Fix |
|---|---|---|
| `slow:…` with a build label | one piece of a place built in one go | split it: a generator that yields every ~1.5–4 ms (`tileGeometryGen`, `tileFloraGen`, `staticBatch`/`splitBigSteps`, `integrateSteps`, `createVillagersSteps`, `populateSteps`) |
| `tail:<place>.onStampBuilt` big | the place's animals all created at once | `populateSteps`: an animal a step (`map.onStampBuiltSteps`) |
| `geo+200…` on the frame a place shows | hundreds of buffers uploaded at once | its pieces held and given back ~2.5 MB **and ~40 buffers** a frame (`st.hold`); things added outside the place's group too (gather nodes: three a frame, gathering.js) |
| `prog+10…` | shaders compiled on first draw | compiled one a step while the place is hidden (`map.warmOne`), never at show time; a light count that never changes (lightPool, torchLight) |
| every place built → a fixed cost | a system rebuilt whole each time (gathering.setMap rebuilt every node, ~21 ms) | incremental: keep what is there, add only the new |
| villagers / townsfolk ticks | everyone routed or updated each frame | time-budget the update (~3 ms) with a rotating start (townsfolk.js) |
| no event, big tick | — | CPU profile (step 3); found this way: skin.js weights normalised per vertex (cached per weight list), sound starting mid-drift |

Rule kept for every new builder: **no piece of work over a few ms in one frame** — anything that builds a place's
content is a generator, or is given back over several frames.

**3. Profile a spike with no label.** The probe takes a CPU profile of the whole drift (one place):
```
HL_GPU=1 systemd-run … python3 tools/hitch_probe.py <outdir> --places whisper_wood --profile 60000
python3 tools/cpu_spikes.py <outdir>/cpu.json 3       # the 3 longest busy runs (= long frames) and what was on the stack
python3 tools/cpu_under.py <outdir>/cpu.json createCharacter   # inside a known culprit: self and inclusive time
```
In `cpu_spikes.py` read from the top: the frame loop, then the system (`world.update`, `stream.js update`), then the
function that ate the frame.

**4. Check the look didn't break** (a stepped build can leave a place half done): the probe's `build N ms over M frames`
must print for each place (a missing build time = the build never finished); look at the place
(`tools/world_survey.py --place <id>`), and `perf_survey.py` for the steady budget.

**5. Confirm on the phone** — the probe is a PC: a phone is ~3–5× slower on the CPU. Wireless adb build, drift over the
big places, walk a town.

**Results, 2026-12-10** (probe, `HL_GPU=1`, low): before, multi-second hangs near towns; after, median 5–7 ms, p95
~13 ms, worst frames 24–34 ms over New Ravenspire, Duskmeet, Port Silver, the Crossroads, the Citadel, Whisper-Wood,
Emerald Fields (Whisper-Wood 65–78 → 30 ms). The user drifted Thaloria and the East Road: "0 stutter, flawless".
Then (0.61.1): a person or a shadow soldier built over several steps (`createCharacterSteps` → `buildBaseSteps` →
`genBaseSteps`), the nav grid yielding by time, shaped weapons reused (props.js `SHAPED`), topo ops touching only the
faces they change — worst build step 14–18 ms, worst frames 18–28 ms. Check after such a change: the meshes byte-identical
(a hash of every villager's geometry before and after, built in Node through Vite — `createVillagers` and the stepped
path). **Next targets:** the wayside farms (`farm_4`: `start>i1` ~32 ms, built in one go); the phone not yet measured.

## Garbage and memory (2026-12-10, 0.61.3: a phone slowing down after travel)

A phone that is fast after a restart and slow after playing a while: measure **what grows** and **how much garbage
the frame makes**, not only draws.

- `node tools/headless.mjs <out> '<script>'` with `["heap", "a"]` … `["heap", "b"]` → snapshots after a full GC;
  `python3 tools/heap_diff.py a.heapsnapshot b.heapsnapshot` → what grew, by constructor. Flat after a second trip =
  nothing piles up (0.61.3: 265 → 271 → 271.5 MB).
- `["allocs", 5000]` → MB allocated in 5 s (garbage included) and the functions making it. 0.61.3: 125 → 20 MB/s.
- Rules that came out of it, for anything called per frame or per lookup (ground height, roads, collisions, camera):
  no string keys (`i + ',' + j`) — number keys `(i + 4096) * 8192 + j + 4096`; no new array or object per call
  (return a shared scratch, read at once; build the answer once at the end); no `?? []` in a hot function (hoist it);
  indexed loops, no array destructuring; cache what never changes (a mote's ground); give the camera walls only.
- Then check the land is unchanged: hash `map.heightAt` over the world with and without the change (`git stash push --
  <files>`), and count `blockedAt` / `camBlockedAt` hits over Thaloria.

## What has been reviewed, and what is next (2026-12-10)

Reviewed: draw calls and triangles (budgets, perf_survey); build stutters (stepped builds, shader warm-up); CPU per frame
(animals, villagers, nav, ground lookups); lighting, partly (the glade's light leak and second shadow pass); memory and
garbage (0.61.3).

Next, in order (agreed with the user, starting 2026-12-11):
1. **Profile on a real phone** — the user's Galaxy S8 (about half a Note 10+, 4 GB RAM, Android 9) over USB with
   chrome://inspect: is the frame waiting on the CPU or the GPU? Every PC number so far is a guess for the phone.
2. **Fill rate / overdraw** — see-through layers (water, mist, particles, fog) and the pixel ratio.
3. **Shader cost per pixel** — the water and waterfall shaders, fog, how cheap "Simple" (lite) materials really are.
4. **Lighting in full** — shadow cost on medium/high, lamps still lit in places left behind.
5. **Unloading far places** — memory is flat today but grows with each new place visited; first check a rebuilt place
   keeps its opened chests, kills and story scenes.
6. Small: startup (Thaloria, the open world, the East Road, the Sanctuary built at start), the map/HUD updated every
   frame (mapview markers), a 30 fps cap option (cooler phone).

## The S8 pass (started 2026-12-10, the user: "if we get something acceptable on the S8 we go on, else we look at our options, including Godot")

S8 (Snapdragon 835, Adreno 540, 4 GB, Android 9, Chrome 138; no KHR_parallel_shader_compile — every shader compile
blocks): launch → land ready 84 s → 57 s (land baked) → 36 s (+ trees, water spots). In order:
1. [ ] the big places (Thaloria, East Road, Sanctuary, glade) built as you come, not at start (~10 s) — IN RESERVE (the user: only if really needed)
2. [x] the rest of the start's land work kept with the bake: `landMemo` in eldoria.js → src/content/world/baked/eldoria_memo.json
   (places' levels oy_*, road beds, late streams, water spots, and every height the wayside asks while choosing its spots,
   rounded to the mm in every build). DEV recomputes and warns when stale; the bake (npm run bake-land) rewrites it
3. [ ] fewer distinct shaders (82 programs in the Labyrinth trip) and all compiled during loading
4. [x] pixel load measured on the S8 (tools/gpu_groups.js, attached): NOT the bottleneck — half the pixels saves ~10% (41→35 ms,
   Thaloria 29→30). The cost is draws: East Road 237 calls / 45 ms (~20 fps, the user saw ~18) vs Thaloria 147 / 29 ms. Simple preset:
   scattered things and trees in blocks twice as wide (batch.js) → East Road 205 calls, the same forest; other presets untouched.
   Minimum Android requirement (the user, 2026-12-11): a Galaxy S8 or better
5. [x] a 30 fps cap option (Options › Graphics › Frame rate; settings.fpsCap, engine/loop.js skips whole frames)
6. [x] far places unloaded (stream.js unloadStamp): a rebuildable place 1.1 km away for 20 s; chests/gathering/flags are in the save,
   creatures respawn anyway, a killed boss is held by the stamp. Tour of 8 places: 5–10 places built, ~590 geometries (level) vs
   45 places, 1026 geometries and climbing without (globalThis.__noUnload = true to compare)
7. [x] the opening sequence: media/intro.mp4 (6.6 s, rendered by tools/intro/render.mjs from tools/intro/intro.js), played by
   index.html before the game's code loads; a tap skips; it fades onto the title's logo (or the loading logo)
Then the S8 again (debuggable APK: npm run android, adb install; attach: HL_ATTACH, tools/headless.mjs).

## Results
(the latest whole-world survey; update after each release)

**2026-12-06, low preset, headless** — the whole world (32 places): 25 within budget at first. The 7 flagged were all
fixed but one, and re-measured:
| Place (worst view) | Before | After |
|---|---|---|
| The East Road | 659k tris · 410 calls · tick 46 ms | 483k · 464 · 12 ms — **still over** |
| Thaloria Glade / Eldrin's Tower (looking N, at the East Road) | 593k · 269 | 391k · 313 |
| Heartstone Chamber | 592k · 266 | 111k · 169 |
| Summit approach | 164k · 341 · tick 15 ms | 158k · 341 · 11 ms |
| The Citadel of Thaloria | 310k · 444 | 244k · 305 |
| The Weeping Stones | 196k · 421 | 191k · 303 |
| New Ravenspire (Thomas: 11 fps) | 426k · 496 · tick 23 ms | 241k · 242 · 4 ms |

What fixed them: map grounds and merged pieces by block (bakeStatic, splitBig); a place's forest near / far
(stream.js treeLod, flora.js FAR); low-poly trees and bushes in the hand-built places; colliders by grid cell
(lib.js collGrid — the East Road's tick); creatures drawn to 80 m on low.
**Still to do:** the East Road (its forest fills 30% of its metre cells: ~3,400 pines within reach; 72 creatures'
draws; a 61k-triangle ground at 1 m) — needs its own pass.

**2026-12-11 — 0.62 closed: the phones decide.** On the real phones, after the S8 pass (0.62.0–0.62.2):
| Phone | Preset | Result |
|---|---|---|
| Galaxy S8 (the minimum) | Low | ~30 fps in most places, the East Road ~18 before its LITE merge pass; start 84 s (0.61.3) → ~36 s (dev, before the memo/shader fixes) |
| Galaxy Note 10+ (Thomas) | Medium | **30 fps and more** (was 22–24 in the glade, 11 in New Ravenspire on 2026-12-06) |
| Galaxy S25 Ultra | High | 60 fps target, unchanged looks |

**Godot: not needed.** The test was "JS-bound below ~30 fps with the budget met → a 2–3 day Godot spike"; a mid-range
phone holds 30+ on Medium, so the game stays on Three.js. Still open, no hurry: the S8 before/after on a standalone APK
(0.61.3's 84 s start vs now); the 4 big places built lazily stays in reserve, only if a phone needs it.

## 2026-12-26 — draw calls in the glade, measured on the S25 Ultra
High, by the lake: ~1,000 draws, 11 ms of game code and draw calls (31.7 ms in the phone's low power mode). 932 on the PC, now 416 (Low: ~295 → 212):
- **Gathering spots** (game/gathering.js `mergeNode`): a herb was ten meshes, each drawn again in the shadows. One mesh a spot (one more
  for a shiny material), its shadow only within 32 m: −405.
- **What the fog hides whole** (engine/fogCull.js): inside three's own in-view test, a thing wholly past the fog's far end that does not
  rise above the horizon is not drawn (Thaloria's harbour and boats from the glade). Follows the weather. The land itself always is: it
  draws the horizon. Compared pixel by pixel on and off, clear and storm, four ways round at two places: ≤ 90 faint pixels of 920k.
  `__poc.fogCull.on = false` turns it off.
- Measure: off/on in alternating order, the card's time read at the quarter mark (a phone changes its own clock).

## 2026-12-29 (0.71): shadows cast by a lighter shape
- `engine/liteShadow.js`: an instanced crown carries a light twin at the end of its own geometry (past its drawRange); the
  shadow pass draws that one. No extra object or draw call. Trees and bushes that are instanced only — never a shape that is
  merged with others afterwards (a merge would copy both). Shadows were 20–45% of a wooded view's triangles.
- The glade's trees and bushes have their far shapes on every preset (`userData.lod`), not on Low alone; a place's trees turn
  simple at 180 m (High), 140 m (Medium), 100 m (Low).
- The rocks across the ways to Thaloria: a group a place, drawn within 300 m.
- High, before → after: (2386,-1782) 1,497k → 1,307k; glade entrance 1,298k → 1,167k; East Road's wood 1,435k → 1,200k.
  Medium: meadow west of the glade's road 1,329k → 1,121k. (Counted on the PC; not timed on a phone.)

