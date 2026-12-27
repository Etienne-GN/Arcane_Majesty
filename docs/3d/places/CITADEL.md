# Thaloria's Citadel, after the Eldoria's Prophecy cover

Reference: `citadel_reference.jpg` (the album cover, given 2026-12-27). As with Eldrin's Tower: not the exact view, which
never holds from every angle, but each part built to feel like the painting's.

## In one line
A towering gothic palace of warm golden stone, thin and crowded with spires, standing on a sheer headland over a
blue-green river, water pouring from the great arches under its feet.

## The palace
- **One great tower** in the middle, about two thirds of the whole height: slender tiers, each narrower than the last,
  tall arched openings on every tier, small pinnacles on every shoulder, then a very tall needle spire of stone.
- **A crowd of turrets** round it at stepping heights, thin, eight-sided, with pointed stone caps: the outline climbs
  like a mountain, never a flat roof line.
- **The great door**: at ground level, front left, a deep round arch under a steep pointed gable.
- **The walls**: rows of tall arched windows, open arcades at the foot, string courses, buttresses. Little is lit.
- **Colour**: golden stone, darker and browner in the recesses; caps of the same stone, not slate.

## Under it
- The terrace stands on **huge arches let into the cliff**, dark inside, two or three storeys high.
- A **waterfall** comes out of one of them and falls to the river.
- A **red-tiled open hall** on the terrace's right corner, on its own masonry, pines behind it.

## Round it
- Cliffs with bushes and small pines, a second brook down green steps on the right, red shrubs on the near bluff, a ship
  on the river, low mist, a snowy massif, a low sun from the left. (Built with Plan B, 2026-12-10: CITADEL_COVER_PLAN.md.)

## What the game had
The palace stood on a dark arched base *on top of* the terrace, its great door ten metres up a wall; box tiers, few
turrets, slate caps, every window lit; plain cliff below.

## Kept as it was
The palace's footprint (44 × 30 m), the Great Library's door, the fountain, its channel and its fall, the road, the monolith.

## Asked with it (the user, 2026-12-27)
The view opens early in Eldrin's campaign on the road to Thaloria, with the title over it: TODO.md §8.

## Built 2026-12-27
- `content/models/citadelShape.js`: `citadelShape()` (the palace: ~36k triangles High, ~18k Low, two meshes) and `citadelArches()` (the five
  great bays under the terrace, its paved floor, balustrade, two bastions). `mason()` holds the shared stonework.
- The arches belong to the land (`content/world/eldoria.js`, Fall 1): the spring's channel ends in a drain and the water comes
  out of the middle bay. The floor over them is walked on; swimmers can't go under. They need their own materials: a
  place's are trimmed to its outline.
- Left: the palace is built only within 450 m, so the title's view from the road (TODO.md §8) needs a far stand-in.
