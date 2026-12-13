# 0.64–0.67 — animations, clothes, multiplayer, mounts (plan, 2026-12-12)

The user, 2026-12-12: "73, 74, 75 and 76, I want them done now, don't wait on a play to proceed, if you want tests, do
them yourself, I'll test a real playthrough later." (RELEASES.md reordered: these are now 0.64–0.67.)

Each step: build, `node --check`, rules tests, a headless check of what it touches (one Chrome, CPU cap), commit on main.
Names for the releases are chosen with the user later. No tags until asked.

## What exists (surveyed 2026-12-12)
- **Animation**: models/character.js `update()` — procedural: walk/run (stride, counter-swing, bob), hop, roll, cast
  (plain + incantation), strike per weapon kind (slash, chop, thrust, jab), ~25 style moves, block, swim/tread/dive,
  fall, landing, seated. Creatures each animate themselves (wolf.js, horse.js, animals.js, beast.js, deer.js).
- **Clothes**: v2 wardrobe (wardrobe.js) paints torso/legs/feet/arms garments onto the body; skirts swing; rigid parts
  (hat, cape, shoulders, belt) are the classic parts. v2 hair: short, ponytail, long, braids, bun, topknot, bald; beards
  (stubble, beard, moustache, goatee, muttonchops, chinstrap). Missing (wardrobe.js header): elven ears, every Forge hair
  style on v2, hair under hats.
- **Multiplayer**: server/index.js — presence, moves, looks, chat, one sky, shared creatures by zone (host streams
  snapshots), hits and kill credit relayed, player hurt. Missing: parties, shared quest credit, loot rules, player-to-
  player trade, emotes, helping a downed ally.
- **Mounts & boats**: the horse (G to ride, 2.4×, waits where left), the Lake Aethera rowboat, the Port Silver sailboat,
  Eldrin's rowboat; diving exists. Missing: carts, riding together online, things to find under water, horse gaits by
  speed, calling the horse.

## 0.64 — Animations
- [ ] A1 Locomotion: pelvis sway and roll, the step's weight (double bob), a deeper lean at a run, arms bent more at a
  run; start/stop (a lean into the acceleration, a settle on stopping); banking into turns.
- [ ] A2 Idle: weight shifts from foot to foot, breathing; fidgets after a while still (a look round, shoulders rolled,
  the weapon checked); the head turns toward a near person.
- [ ] A3 Jump: a crouch to spring, a tuck at the top, the air pose from the vertical speed.
- [ ] A4 Work: the gathering and crafting moves (a pick or axe swung, kneeling to pick and skin, the rod cast, a hammer at
  the anvil, stirring at the cauldron) — checked against what hands.js / workNode already do.
- [ ] A5 Hurt: a flinch on a hit (from the side it came from), a limp under 25% health, a fall on death.
- [ ] A6 Creature gaits: the horse's walk / trot / canter / gallop by speed (four-beat walk, diagonal trot); the wolf's
  trot and lope; the deer's bound; blended by speed.
- [ ] A7 NPCs: the townsfolk and villagers get the idle and locomotion changes (they share character.js where they can).

## 0.65 — Clothes, hair and garments
- [ ] C1 Every Forge hair style on v2 (map the classic list to the v2 set; new v2 styles where none fits).
- [ ] C2 Elven ears on v2 (the race look); hair under hats (cropped under a covering hat, kept under a brim).
- [ ] C3 Motion: capes swing and trail (a spring on the cape joint, by speed and turns), long hair and ponytails sway,
  skirts lag a little.
- [ ] C4 New garments: hood, travelling cloak, dress, breeches, scarf, gloves… as items (shops, tailoring recipes) and
  parts on every body.
- [ ] C5 Fit check on every body (male, female, kid, elder, fat, buff) with the shot tool.

## 0.66 — Multiplayer
- [ ] M1 Parties: invite (near a player, or /invite name), accept, leave; a party frame (names, health); party members on
  the map.
- [ ] M2 Shared credit: a party member's kill counts for the others near (quests, bounties, xp split), gathering stays
  personal.
- [ ] M3 Loot: each player rolls their own drop from a shared kill (no stealing).
- [ ] M4 Together: emotes (wave, bow, cheer, sit), trading items between two players (both confirm), helping up a downed
  ally.
- [ ] M5 Tested with the server and two headless clients (a bot), including a disconnect mid-party.

## 0.67 — Mounts, carts and boats
- [ ] R1 The horse: called with a whistle (it comes to you in the open world), gaits from A6, a gallop that spends Vigor,
  a jump in the saddle.
- [ ] R2 Carts: a cart to drive (the horse between the shafts), at the homestead and Thaloria; one passenger seat.
- [ ] R3 Riding together online: board another player's boat or cart as a passenger (the server relays who rides what).
- [ ] R4 Under water: things to find diving — pearl beds (a node), sunken chests, a wreck; the Sunken Temple's approach.
- [ ] R5 Tested headless: ride, drive, row, sail, dive, find.
