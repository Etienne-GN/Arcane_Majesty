# Eldrin's Tower — the painting, in words
`eldrin_tower_reference.jpg` (given 2026-12-26). The user: the tower itself is the nicest part; do NOT chase the exact same view, it never fits
from every angle; "we are not that far", but the well, the river, the lake and the forest around should feel like the painting.

**In one line:** a tall, thin, lived-in tower, alone in a deep dark wood at the foot of a mountain, its lit windows the only warm thing in a cool misty valley.

1. **Tower:** over five times as tall as wide. Rough pale stones, ivy on its edges and between the windows. A flared foot. An open timber gallery with
   flower boxes; a steep mossy slate cone with a dormer; a smoking chimney on the left. Arched door under a small gabled porch, a lantern by it.
   A stone cottage on its left with an upper wing, a small lean-to on its right.
2. **Knoll:** it stands on a rocky mound, moss and ferns spilling over it. Uneven stone steps wind down in two flights.
3. **Pavilion:** a small open timber shelter full of books, left of the steps, half in the trees.
4. **River:** the painting's second subject. A tall narrow fall, then a wide broken one over a ledge, then a lively rocky stream with white water,
   running toward you past the tower's foot. Boulders on both banks. No tidy banks.
5. **Bridge:** one long low arch of old stone over the stream, below the tower.
6. **Lake:** none to be seen: only river and wood.
7. **Forest:** close on every side. Big dark leafy trees near you, framing the view; tall slender ones by the pavilion; rows of pines climbing the
   mountain behind, fading into mist. Undergrowth everywhere: ferns, bushes, purple flowers, mossy rocks.
8. **Light:** cool and dim, a pale shaft from the upper right behind the falls. Warm orange only at the windows and the door.
9. **Not in it:** farm, fences, well, open lawn.

## Built (2026-12-27)
`content/towerShape.js` (the tower, cottage, porch, lean-to, ivy: three meshes, ~24k triangles on High, ~14k on Low), placed by `eldrinVale.js`. The river runs on
through the wood to a smaller lake off to the right (`STREAM`, glade.js `LAKE`); the road comes straight through the wood with a clear view of the tower
(`ROADS`, `sight`); the well is by the farm path, the dock on the new shore. Tower, falls, bridge, pavilion and farm did not move.
Not done: the painting's upper stair flight, a shingled pavilion roof.
