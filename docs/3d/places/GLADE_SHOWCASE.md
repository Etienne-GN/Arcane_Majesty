# The glade and Eldrin's Tower as a showcase (asked 2026-12-27)

The user: make the glade and the tower "a game demo like zone": nice, beautiful, coherent, user friendly, awesome; take the
time; set standards for the visuals and for the logic of where everything goes. The whole glade and the tower's interior
may be reworked; what canon needs stays.

Asked for, one by one:
- [ ] The glade's overall map reviewed
- [ ] The small pond the river ends in joined to the other water: one larger lake, room to manoeuvre the rowboat and fish
- [ ] Eldrin's spawn points reviewed
- [ ] The animals' and the creatures' spawn points reviewed
- [ ] The stone arches: still needed, or left over from before the open world?
- [ ] The farm area reworked
- [ ] The tools, the cave
- [ ] The tower's interior, the bedroom
- [ ] A "game art director" skill: the rules, applied everywhere later, growing for other environments

Standing: rounded soft shapes; every effect with its switch; the painting's feel round the tower (ELDRIN_TOWER.md); light on phones.

## Audit (2026-12-27)
**Must stay (story, saves):** chapter 1 in the study: strata cores, second journal, letter, candle at the desk (`ch1_*`), spawn `study_floor`; the
eastern window (`ch3_compass`); the packing on entering (`ch3_seal`), then out by the door; chapter 12: the ward-lines (`ch12_ward`, station
`ch12_sanctum`, now by the hall's hearth). Stations hearth, bed, `eldrin_tower_hall` chest, pavilion's workbench and cauldron, `eldrin_dock_tackle`,
`glade_monolith`, gathering (well, chopping, garden, nest, milking, fishing). Spawns `start`, `door`, `paddock`, `dock_boat`.

**Book (ch. 1, 22, 23):** a cold round room with a fire; a desk that is "a spine of stone", the cores in slots; journals on shelves; a map of the world in
violet ink on the wall; narrow windows; an iron door with blue runes. Under the deepest cellar, behind a wall that is a door, **the keepers' chamber**:
older than the tower, runes along its wall, where he takes the Stone and keeps the vigil. No tomb, no bones.

**Found wrong:**
1. Water: the river ends in a small pool; the lake (r 24) is small for a boat; the two do not read as one water.
2. Arches: both lead to places now reached on foot. Their exits are already dropped in the open world. Leftovers.
3. Start: the middle of a lawn, with a pen and logs that serve nothing.
4. Deer and wolf den placed by chance (den 24–50 m from the start; the rule is over 50 m); other animals scattered over the whole glade.
5. Gathering spots scattered by chance over 70 m.
6. Farm: three fenced boxes apart from each other, no shed, no tools, the well now across the river from the garden.
7. Tower inside: a bare cylinder of radius 8; three straight stairs crossing the middle of each floor; furniture of plain boxes; the crypt
   has a sarcophagus, a skull and a violet rune circle the book knows nothing of; the weapon-test chest stands in the hall.

## The plan
**The glade, one story:** one scholar lives here alone and feeds himself.
1. **One lake.** The river runs into it by a visible mouth; the pool goes. About 60 × 45 m, an islet with a willow, one deep half for the boat and
   the fish, one shallow half with reeds; an outlet by the rim. The road and the tower's glen stay dry.
2. **Arrival.** On the road at the wood's edge, facing the tower over the water. The empty pen goes. A log seat and the fire on bare ground beside it.
3. **Arches.** Whisper-Wood's goes. At the pass to Thaloria, two old mossy gateposts with a lantern say "Eldrin's land": no veil, no exit.
4. **Farm, one yard:** paddock, garden and henhouse open on one shared yard with a tool shed (tools on its wall, barrow, woodpile under its eave) and a
   rain barrel by the beds; the cow under her roof; one cart gate to the road. The well stays over the bridge, as the user asked.
5. **Life by habitat:** deer at the wood's edge by the lake; rabbits at the garden; crows on the paddock's rail; boars in the oaks; the wolf
   den under the rim, over 50 m from start, tower and farm, read by bones and scratched trunks.
6. **Gathering by habitat,** in small groups.
7. **The tower inside,** four floors, the stair along the wall:
   - *Cellar:* stores, barrels, roots and apples, the tools' overflow; at the back a rune-cut wall that is a door.
   - *The keepers' chamber* behind it: round, bare, older stone, blue runes, a cradle for the Stone. Shut until chapter 12; then the ward is drawn there.
   - *Hall:* hearth and kitchen, table, bench, cloak and staff by the iron door, his chest.
   - *Study:* the stone desk with its cores, shelves all round, the violet map on the wall, the eastern window with its telescope.
   - *Bedchamber:* bed under the window, quilt, trunk, washstand, a chair with a book, the gallery's door.
**Order:** water and land → arrival and arches → farm → life and gathering → tower inside → checks → one bake for all → S25.
**Kept apart for the user:** moving the ward (ch. 12) from the hall to the chamber follows the book; the hall's lines stay until it is built and tested.

## Where it stands (2026-12-27, paused: the user has an idea)
- **Done, in the game, not baked yet:** one lake with an islet and its way out by a cave; the arrival (fire, log seats, bare
  ground); gateposts instead of the two arches; the wolves' den; reeds and lilies; the farmyard and its tool shed; animals and
  gathering by habitat; **the horse's stable** (he goes in at dusk and in bad weather, the cow under her lean-to, the hens to
  their house); the birches' bark; only the grass that grows is drawn (about 300k triangles fewer in the glade on High).
- **Left:** the tower inside (cellar, keepers' chamber, hall, study, bedchamber); boat, well and chopping tried by hand;
  triangles on High still up to ~1.37 M in the widest views (the aim: 1.2 M).
- **Before the next land bake:** the height packing (stream.js packH, tools/bake_far.mjs cm) must hold 967 m, today 577 m.

## Next, in this order (the user, 2026-12-27)

1. Finish the glade and the tower's inside.
2. A new Eldrin: the current male base cloned, a face of his own after his reference image, then the "rounding" (soft
   shading) on him. Show him; the user then decides whether every model gets it (probably yes).
3. The look per biome, starting with what each biome is (contents, temperature, neighbours, blending, relief).

## The tower's inside (2026-12-27)

The size it has outside (the user: the first try, 16 m wide, was "too big for the actual tower"; "the cave can be big … ladder
rather than stairs"). `content/eldrinTower.js`: hall 8 m across (hearth, the ward-lines in the floor, his chest), an arch to the
kitchen in the cottage's place, study and bedchamber 7 m, a wide cellar with its old rune wall; three ladders with a climb
(`player.climb`, stations `ladder_up` / `ladder_down`, the pose in models/character.js). The story reads its places from the map
(`map.desk`, `compassAt`, `sanctum`). Known gap: outside, the shaft has room for two more storeys than the three inside.
