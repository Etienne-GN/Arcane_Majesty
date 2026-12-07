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
