# The Sculptor edits everything (asked 2026-12-02)

The user: "the sculptor, I want everything that it can load in it to be editable, I want to be able to save clones of
items. I want to be able to save variants, or clone or save to active, same as what I can do with the male model for now,
and I want to be able to do this for all the mobs, the props, the equipments, and the clothings and weapons … include
models, props, weapons, mobs, animals, and also things like ears, hairs, beards, cloths, everything."
Then: "make each body part togglable in the sculptor for human models AND animals and mobs."
Constraint (until further notice): keep the PC quiet — ≤30% CPU (capped test runs, few renders).

## What exists (2026-12-02)
- Layers: `models/v2/layers/<layer>.json`; variants ("alternates") `layers/alt/<layer>/<name>.json`; save history + Undo save;
  "make active" (`/api/v2alts` activate) — all generic on the server, for any layer name `LAYER_NAMES` accepts.
- Editable in the Sculptor: the v2 bodies (bases, cast), animals, wolf, horse, the v2 mobs (frost bear, plague rat, stalkers,
  Cursed Knight, shadow soldier…), props/weapons/trees/houses (wrapped: `buildPropLayered`, keys `prop.<part>.<vertex>`).
- Clones: Library entries `{ id, name, base, colors }` (src/content/library/), creatures only (`CLONE_LAYER_OF`).
- Part toggles: Arms / Head / Legs, humans only.

## Gaps → steps
1. **Part toggles for every body** — built from the loaded body's own sections (head, face, ears, hair, arms, legs, torso,
   tail, wings, mane, horns…; a wrapped object: each piece). Humans, animals, mobs, props.
2. **Variants shown for creatures and objects** — choosing an alternate today only works on character looks (`sculpt.swap`);
   for the rest the alternate's data must be put in place while that side is built.
3. **Clones of anything layered** — the Versions menu gets "Save as a clone…": a new Library entry `{ id, name, base:
   <subject id> }` whose own layer starts as the current work; the Sculptor lists it as a subject (built like its base, shaped
   by its own layer); the Library lists it.
4. **Every mob editable** — the mobs not on a v2 body are wrapped like props (layer `mob_<id>`); in the game their layer is
   replayed onto the original meshes in place (`shapeInPlace`: welded points, same face order) so they keep their animation.
5. **Pieces: hair styles, beards, ears, every Forge part (clothes, headgear, gear)** — Sculptor subjects built on a real
   character (the meshes a part makes are tagged), layer `piece_<slot>_<id>` / `hair_<style>` / `beard_<style>` /
   `ears_elven`; the game replays the layer in place on the character.
6. Limits to state: in the game, in-place pieces/mobs take moved points (not yet added/removed points or paint — those show
   in the Sculptor and the Library); props and weapons take everything (they are rebuilt whole).

## Log
- 2026-12-02 — steps 1–5 landed:
  - **Parts**: the Show panel's Arms/Head/Legs became a **Parts** section built from the loaded body (humans, animals,
    mobs, objects, pieces); objects' pieces by name, a big mob's unnamed pieces in tens; All / None.
  - **Variants** of any layer shown (creatures, mobs, objects, pieces): the variant stands in while that side is built.
  - **Save as a clone** (Versions ⋯ → 4) for any one-layer body: a Library entry `{ id, name, base, sculpt, cls }` + its own
    layer (the current work); the Sculptor lists it as "<name> (clone)", the Library shows it in its own shape (props,
    weapons, trees, houses, mobs take a clone's layer); a monster clone is a beast kind of its own in the game.
  - **Every mob editable**: the 29 beasts not on v2 wrapped (`mob_<kind>`), the deer (`mob_deer`, `mob_doe`), the
    werewolves (`mob_werewolf`, `mob_werewolf_pack`), the Balrog (`mob_balrog`); Malphas, the Shadow-man and the v2 beasts
    through their v2 bodies. Game: `shapeInPlace` in beast.js, deer.js, werewolf.js, balrog.js (checked: the Sculptor and
    the game move the very same point).
  - **Pieces**: 4 hair styles (`hair_*`), 4 beards (`beard_*`), the elven ears (`ears_elven`), the 48 Forge parts
    (`piece_<slot>_<id>`: headgear, shoulders, belt, neck, cape, back, accessory as on the new bodies; torso, legs, feet,
    arms as the classic models wear them). Game: character.js shapes each piece in place before the rig is baked.
  - Server: layer names `mob_*`, `piece_*`, `hair_*`, `beard_*`, `ears_*` accepted.
  - Mobs no longer get a stray "override" layer (only cast characters have one).
- 2026-12-02 (later) — the two limits busted (the user: "I want them busted"):
  - **Added/removed points and paint in the game** for mobs and pieces: a layer with `@topo` or `@paint` rebuilds the
    pieces from the Sculptor's own build, each triangle back on the piece its corners came from (its own joint: it still
    animates), vertex-coloured (props.js rebuildPieces; cached per layer and seating; a v2 body keeps showing a rebuilt
    piece). Checked: a removed point and a painted face come out the same in the Sculptor and the game (mob, hair in both
    model modes).
  - **Human body clones**: Versions ⋯ → 4 on a base body (man, woman, boy, girl, old man, old woman, v3) makes a body shape
    — a Library entry `{ id, name, body: { preset, v2, sex } }` and its layer (its id), stacked on top of the base's layers
    (`look.body.shape`, v2/base.js and v3/body.js layerNames) so the base's later changes still reach it. The Sculptor lists
    it as "<name> (body)" (edited in its own layer, the base's reference sheet); the Forge shows a **Shape** row for the
    body's clones; any character or NPC look with `body.shape` wears it in the game.
- 2026-12-02 (later) — **every garment on its own** (the user chose it: "edit all the clothes and garments individually"):
  the Forge's clothes on the new bodies (torso garments, trousers, boots/shoes, sleeves/gloves/bracers/gauntlets) are no
  longer paint on the skin: skin.js keeps per face which garment coloured it and the plain colour under it (`cloth()`,
  wardrobe.js), and base.js `garmentShells` lifts each garment off as a thin skinned shell (6 mm out along the body's smooth
  normals, same joints and weights, keyed by the body's points — it follows every body shape and clone), shaped in its own
  layer `garment_<slot>_<id>` (moves, added/removed points, paint, variants, make active); the body under it is plain, so a
  shortened sleeve shows skin. Skirts and coat tails: `garment_skirt_<torso id | skirt>`. Sculptor: a "Garment · …" subject
  for each, worn on the male base (the body shown, never edited from a garment subject). In the body editor the Dress menu
  stays a painted preview only. Cost: about +1,100 triangles per fully dressed character — and no draw call: in the game the
  garments are merged into the body mesh as the character is built (base.js mergeShells; a change of clothes rebuilds and
  merges again); only the Sculptor keeps them apart (setKeepGarments). Measured: undressed 20 draw calls, fully dressed 20
  (a skirt or coat tails: +1, as before).
- 2026-12-02 (later) — **garment clones**: Versions ⋯ → 4 on a Garment subject makes a new garment — a Library entry
  `{ id, name, garment: { slot, base } }` registered as a Forge part beside its base (parts/index.js: built and cut like it),
  its own layer `garment_<slot>_<id>` (the work done), a torso garment's skirt shape copied to `garment_skirt_<id>`; the
  Sculptor lists it as "Garment · <name> (clone)", the Forge and the Library list it with the other parts, the game wears it.
- **Body clones in the Library**: a "Body shapes" group (shown in their shape with New models on; ✎ opens the Sculptor).
- Checked with throwaway entries (deleted after): the cloned tunic worn with its own shell and skirt layers, the body shape
  stacked on the male layers, both listed and editable in the Sculptor.
