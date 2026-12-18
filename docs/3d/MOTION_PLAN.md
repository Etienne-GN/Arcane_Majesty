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
Done (2026-12-12/13):
- [x] The attack library (strikes.js): 9 directions × every weapon family × either hand; fists punch (and backhands); the
  step forward (lunge) with any attack; combos; two-handed grips held by IK (no sliding hands).
- [x] Ranged: the bow's shot and reload, the crossbow's crank and new bolt, the throw; small rocks (stack, gather, throw
  to distract).
- [x] A5 Hurt: the flinch from the side of the hit, the limp under 25% health (death fall: reviewed in step 3 below).
- [x] Part of A1/A2: the lean into acceleration, banking into turns, the head turned to a near person; kneeling to pick.
- [x] The Sculptor plays every animation (anims.js); review sheets (tools/anim_sheet.mjs); the wolf, every animal and the
  horse animated there by the game's own functions.

Left:
1. [x] The other creatures in the Sculptor: deer, werewolf, beasts, the Balrog, shadow soldiers (Malphas later, with his fight).
2. [x] A6 Creature gaits (models/gaits.js: the footfall orders, blended by speed): the horse's four-beat walk, diagonal trot, canter, gallop (blended by speed); the wolf's trot and
   lope; the deer's bound.
3. [x] The hero's other animations reviewed on sheets and fixed (the dodge a low duck-and-dash — a somersault fails in the long coat; the cast drawn in and pushed out with both hands; Cleave, Sweep and Sidelong play the library's flat cuts; Raise and Channel hold the staff the right way up): style moves, finishers, cast, block, roll, jump, swim,
   death, idle, walk (A1–A3 finished there).
4. [x] A4 Work: the pickaxe lands low on the ore, the axe chops, the sickle reaps low (its own move), the rod is cast (back over the shoulder, flicked out, the tip up); the anvil and the cauldron wait — a station's menu pauses the game, nothing would show (later, if crafting moves out of the menu). The Sculptor's Work group shows them all.
5. [x] A7 NPCs: the townsfolk get the new idle and walk (they share the hero's rig: idle and fidgets, walk, limp; work gestures at their posts wait for 0.69, A refined and living world).
6. [x] Close (2026-12-13): the plan ticked, build, headless check, release notes (no tag until asked).

Release notes (0.64 "Motions" — never tagged, shipped in 0.65.0; motions to be revisited later):
- Nine attacks per weapon (four straight, four diagonals, a poke), either hand, each with a step forward; combos;
  punches and backhands for bare hands; no grip slide on maces and axes.
- Bow: shot and reload; crossbow: shot, crank, a new bolt; throwing — small rocks to distract creatures (gathered
  from loose stones, stackable).
- Real gaits: the horse's walk, trot, canter and gallop; the wolf's walk, trot, lope and gallop; the deer's walk,
  trot and bound.
- The dodge a low duck-and-dash; the cast drawn in and pushed out; the flat style blows cut flat; staffs held the
  right way up; the pickaxe, sickle and fishing cast reworked.
- The Sculptor: every creature animates as in the game (big ones framed whole); a Compare button; Work moves.
- Sprint is a skill (the class slot): running costs no Vigor, Sprint is faster and drains it; milk gives no Vigor.

## 0.66 — Clothes, hair and garments (was 0.65)
- [ ] C1 Every Forge hair style on v2 (map the classic list to the v2 set; new v2 styles where none fits).
- [ ] C2 Elven ears on v2 (the race look); hair under hats (cropped under a covering hat, kept under a brim).
- [ ] C3 Motion: capes swing and trail (a spring on the cape joint, by speed and turns), long hair and ponytails sway,
  skirts lag a little.
- [ ] C4 New garments: hood, travelling cloak, dress, breeches, scarf, gloves… as items (shops, tailoring recipes) and
  parts on every body.
- [ ] C5 Fit check on every body (male, female, kid, elder, fat, buff) with the shot tool.

## 0.67 — Multiplayer
- [ ] M1 Parties: invite (near a player, or /invite name), accept, leave; a party frame (names, health); party members on
  the map.
- [ ] M2 Shared credit: a party member's kill counts for the others near (quests, bounties, xp split), gathering stays
  personal.
- [ ] M3 Loot: each player rolls their own drop from a shared kill (no stealing).
- [ ] M4 Together: emotes (wave, bow, cheer, sit), trading items between two players (both confirm), helping up a downed
  ally.
- [ ] M5 Tested with the server and two headless clients (a bot), including a disconnect mid-party.

## 0.68 — Mounts, carts and boats
- [ ] R1 The horse: called with a whistle (it comes to you in the open world), gaits from A6, a gallop that spends Vigor,
  a jump in the saddle.
- [ ] R2 Carts: a cart to drive (the horse between the shafts), at the homestead and Thaloria; one passenger seat.
- [ ] R3 Riding together online: board another player's boat or cart as a passenger (the server relays who rides what).
- [ ] R4 Under water: things to find diving — pearl beds (a node), sunken chests, a wreck; the Sunken Temple's approach.
- [ ] R5 Tested headless: ride, drive, row, sail, dive, find.
