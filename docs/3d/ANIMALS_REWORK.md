# The animals' rework (list made 2026-12-28; the user: "make a list of animals that need rework")

**Done** (2026-12-26/27, models/v2/wild.js): horse, cow, wolf, stag and doe, feral / wild / corrupted boar, foxes (red, arctic, void),
rabbits, hen, and every small or soaring bird (crows, sparrow, robin, eagle, vultures…: one bird body, their own colours).

| # | To rework | Sheet | Notes |
|---|---|---|---|
| 1 | Pig | yes | first |
| 2 | Crocodile | yes | **the current one is kept** as an Easter egg |
| 3 | Lizards: fire, ember | no | **the current ones are kept** as Easter eggs; new ones made |
| 4 | Sheep, goat | yes | farm |
| 5 | Dog, shiba | no | |
| 6 | Black, grizzly, polar and frost bears | black, grizzly | one bear body |
| 7 | Cats: stray, hollow | yes | |
| 8 | Elk, corrupted elk, dark stag and doe, corrupted deer | deer | on the new deer's body |
| 9 | Squirrel, chipmunk | yes | |
| 10 | Rat, giant rat, plague rat, field and white mouse | rat | one rodent body |
| 11 | Lion, lioness | no | |
| 12 | Snake | yes | |
| 13 | Heron, plague heron, turkey | no | |
| 14 | Frogs: giant, rot | no | |
| 15 | Llama | no | |
| 16 | Moths: glow, blight | no | last |

Easter eggs: the old bodies live on under their own ids; where they hide is to be settled with the user.
Rules: the sheet gives proportions and details, the game keeps round soft shapes; legs never inside-out; look at every one from four sides.

## Done since
- 2026-12-28: pig, crocodile, fire lizard, ember lizard (wild.js `pig`, `croc`, `lizard`; a jaw that opens, a tail in three lengths). The old bodies are kept as `crocodile_old`, `fire_lizard_old`, `ember_lizard_old` ("Goofy …") for Easter eggs; in the world since the same day: the crocodile on Lake Aethera's smallest island (−1495, −402), the lizards on a rock of the sand wastes (−1006, 1509). The attack windup keeps a reptile level.

## Second batch, 2026-12-28 (the user: "do all the animals you can")
Every kind left in the list above has its own body now: `apps/amo3d/src/content/models/v2/wild2.js` (sheep, goat, dog and shiba, one
bear body for four, one cat body for two, lion and lioness, llama, the elk / dark deer / corrupted on the deer's body, one rodent body
for seven, snake, herons, turkey, frogs, moths). The stray cat is the sheet's orange tabby.
- **Seen** (test scene): standing from four sides; walking or running in sequence, at least one of each body.
- **Not seen that day** (checked on 2026-12-29, below): the attack poses, the herons and moths in flight, the Frost Bear and the Plague Rat (monsters on these bodies: icicles and glowing
  eyes moved by calculation), any of them in the game itself, their load near the player, the phone.
- Known: the shiba's hind paw brushes through its flank at a full gallop; the sheep's fleece is smoother than the sheet's.

### Checked, 2026-12-29 (what the second batch had left)
- Attack poses (bear, lion, dog, snake, giant rat, hollow cat, rot frog), herons and moths in flight, and the kinds never pictured
  (plague heron, blight moth, field mouse, dark stag, polar bear): right.
- Frost Bear: its glowing eyes floated under its chin. The glow of the Frost Bear and the Plague Rat now sits on the body's own
  eyes (`d.eyeSpots`, kept by `buildShaped`), so it follows any change to the head.
- In the game (the glade, High and Low): six animals and the two monsters chase, wind up, strike, hurt, die, can be skinned; no error.
- Load of 18 animals round the player, on the PC: High +74 draw calls, +52k triangles, +0.8 ms game, +1.8 ms drawing;
  Low +18 calls, +26k triangles, +0.8 ms, +0.5 ms. Not timed on a phone.
- Still there: the shiba's hind paw brushes its flank at full gallop; the sheep's fleece is smoother than the sheet's.
