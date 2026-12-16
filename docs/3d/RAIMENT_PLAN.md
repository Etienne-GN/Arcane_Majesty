# 0.66 "Raiment" — clothes, hair, beards, garments and armour (plan, 2026-12-16)

The user (2026-12-16): clothes, hair and garments, **beards and armours in this too**. The classic models are gone
(done 2026-12-16): everything below is built for the v2 bodies only, fitted to every body type (male/female base, kids,
elders, fat, skinny, buffed, werewolf), moving with it, and editable in the Sculptor (each piece its own layer).

## Where it starts (2026-12-16)
- Hair: 7 styles + bald (v2/base.js). Beards: 6 (stubble, beard, moustache, goatee, muttonchops, chinstrap).
- Clothes: 16 torso, 6 legs, 5 feet, 4 arms (models/parts/*.js = ids, names, colours). On the body most are **paint**
  (v2/wardrobe.js colours the skin's surface); only what hangs (coat tails, robes, skirts, gowns) has a shape of its own.
- Armour: paint too (the plate cuirass, the chain shirt) — only the rigid pieces (helmets, pauldrons, gauntlets, belts)
  have volume.

## R1 — Garments with volume
Every torso, leg and arm garment becomes a shell of its own over the body (as the skirts are): a collar, cuffs, a hem, a
belt that stands out, folds where the cloth gathers. Thickness by kind: linen thin, gambeson padded, coat heavy.

## R2 — Armour
Plate that reads as plate: a cuirass (breast and back), faulds, pauldrons fitted to the deltoid, vambraces, gauntlets,
cuisses, greaves, sabatons; chain mail with its own surface; leather armour (studded, lamellar); helmets fitted to the v2
head. Sets: light (leather), medium (chain, brigandine), heavy (plate) — each a full look, the pieces also alone.

## R3 — Hair
More styles: short crop, curly, wavy shoulder-length, mohawk / shaved sides, warrior braids, long loose, a crown braid,
an undercut, a shaved head with a top tail; women's and men's sets; hair under a hood (a fringe showing) instead of bald.

## R4 — Beards
More beards: a full long beard, a forked beard, braided beard (dwarf-like), short boxed, a mutton chops + moustache,
a long thin moustache, an old man's white beard; each fitted to the v2 jaw and moving with it.

## R5 — New clothes
More of each slot: a cloak with a hood (up/down), a noble's doublet, a peasant dress, a hunter's leathers, a mage's robe
with layers, a priest's vestments, boots and shoes with shape (cuffs, laces), gloves.

## R6 — Fitted everywhere
Every piece checked on every body type (shots per body), the Forge and the Sculptor listing them all, the NPCs and the
cast dressed with the new pieces, the Library's Wearables.

## The user's sheet (2026-12-16): "Arcane Majesty 3D — Character variations"
"Models that I like a lot … the kind of things I want in this game." 20 archetypes, the target for Raiment's looks:
women — knight, sorceress, ranger, rogue, noble, cleric, blacksmith, peasant, barbarian, alchemist; men — paladin, wizard,
hunter, thief, lord, barbarian, blacksmith, villager, monk, mercenary. What they share: steel plate edged in **gold**,
layered pauldrons, mail showing under plate (the knight's skirt, the mercenary's hauberk), leather belts, straps and
pouches everywhere, hoods and cowls, wide-sleeved robes with gold trim, tabards with a sun or a lily, fur trims (barbarian,
lord), aprons, rope belts, patched cloth. Each archetype = one set in the Sculptor (armour_* / outfit_*), built from pieces.
(The image itself: to be saved as docs/3d/characters/character_variations.jpg.)

## Progress
- 2026-12-16 R2 first pass: thickness (shells + rim + smoothing + dark arming layer), plate arms/legs, cops, cuffs,
  gold-edged layered pauldrons, curved tassets; sets plate / brigandine / chain / leather / padded in the Sculptor.
- 2026-12-16 Everything worn is an item (the user: "all items have a 3d model, and when I equip them, they show up"):
  `node apps/amo3d/tools/items_audit.mjs` checks both ways (every wearable item names a piece; every piece is an item;
  every weapon kind is drawn) — 90 items, 0 gaps, 58 weapons. New: quiver slot (small/large/hunter's quiver on the back,
  where the draw reaches), ring + second ring, wrist, plate vambraces / leg harness / paladin's harness, longcoat,
  soldier's armour, linen trousers, belt, necklace, wizard's hat, crown, shoulder bag, eyepatch, earrings (shops stock
  them). Fixed: the hero was only redressed on head/body changes. Eldrin keeps his own model under pieces laid on top;
  a garment or covering hat puts the base body on, dressed by the wardrobe.
  Then (the user: "yes add those slots"): equipment slots neck, waist, wrist, ring1, ring2 of their own (PlayerStats
  accessorySlot); the two accessory slots keep the rest (eyepatch, earrings); an older save's accessories move over on load.

- 2026-12-16 P1 + P2 done: new garments mage_robe (bell sleeves), monk_robe, ranger_jerkin, rogue_vest, doublet (puffed
  sleeves), noble_gown, peasant_dress, patched_tunic, fur_harness (bare chest; a fur band for a woman), hauberk; arms wraps,
  wide_sleeves, puffed_sleeves; fur_boots; pieces hood_down, beads, bone_pauldron, potion_belt, hooded_cloak, goggles — each
  an item (110 shown, 0 gaps). The 20 looks of the sheet: SHEET_ARCHETYPES (models/archetypes.js) — in the Forge's
  archetypes and the Sculptor (Look · Knight (woman)…); contact sheets tools/models/sheet.mjs with SHEET_VIEWS=fqb.
  For P6: goggles sit over the eyes on the game's hero (on the brow in the Sculptor); the lord's fur collar is heavy; the
  hanging cloth (skirts, bell/puff sleeves) has fixed widths — to follow the bases' hips and arms (the user is still
  sculpting the bases).

- 2026-12-16 P3 done: chain shirt with rows of ring scallops (decor, not painted bands), the coif's mail collar over
  the shoulders; leather jerkin's stitched yoke and panels; gambeson's diamond quilting; brigandine's gold rivets in rows
  and plate seams, a gold hem.

- 2026-12-16 P4 done: hair curly, wavy, warrior_braids, crown_braid, undercut, mohawk, top_tail (each a piece of its own:
  the cap's sculpted points untouched; rigid ones merged to one mesh; wavy/braids/undercut editable as hair_v2_<style>);
  a fringe under a hood or veil; the 'bald' style is bald at last (the wardrobe's bald: false hid it). Measured: the bald
  skull's top is y 0.299 in the cap's frame (Yc = y·hk). The user laughed at the first pass ("you are NOT a coiffeur") —
  a hair reference sheet would raise it; Sculptor subjects Hair · <style> (and (woman)), Hair · Fringe under a hood.

- 2026-12-16 P5 done: beards boxed_beard, full_beard (the old man's white: the full beard in white), forked_beard,
  braided_beard (a bronze ring), long_moustache — the patch on the face (as before: follows the face) and below the chin
  volumes of their own, in the beard_v2_<style> layer; the archetypes wear them. Sheet heads lower: SHEET_HEAD_DY / _D.

- 2026-12-16 P6 done: the hanging cloth follows the bodies — bodyFit (wardrobe.js) measures the hips and the arms from the
  body's own points as built (skin.live(): the layers' edits applied) against the plain bases' (FIT_REF): the skirts and
  hems take the hips' difference (added, not multiplied, and a child's flare held to its height), the tabard's flaps sit on
  the hips, the bell and puffed sleeves on the arms. On the plain bases nothing moves; a base or a body type sculpted wider
  or slimmer carries its cloth. Fit sheets per body type: sheet.mjs takes look_<k>@<body type> (Sculptor ?shape=).
  Headgear: the skull fit moves every new child of the head (groups too) — the goggles sit up on the brow, the wizard
  hat's crown with its brim. The fur cloak's collar lighter. Villagers: farmers, miners, fishers, villagers and soldiers
  take turns among the new looks (ROLE_POOL). Library: People › Looks (every archetype), Hair (each style, man and
  woman), Beards. Perf --q low, Thaloria + five towns: 0 flagged (Thaloria 211k tris, 290 calls).
  Body types fat/skinny/elder-fat/kid layers are still empty (your sculpting to come): they fit by the same measure.

- 2026-12-16 P7: released — RELEASES.md row closed, the manual's systems and wearables updated, tagged amo3d-v0.66.0
  (CI builds the APK). The phone test is yours.

- 2026-12-16 after the release (the user: capes "flat and going through the bodies … same with some long hairs … they
  should act like the whip"): capes are cloth (models/cloth.js createCloth) — a grid of points pinned across the back of
  the shoulders, falling and held to their lengths as the whip's lash, pushed out of the body's capsules (measured once
  from the body and its garments: three torso sections, the hips, any skirt or mail hem, the legs, the upper arms);
  running lifts it out behind. Long hair: its fall hangs on a chain of joints from the nape (createChain), swung the same
  way and kept off the back — the sculpted points and the layer untouched. Cost: Thaloria's tick 2.1 ms at --q low.
  Also: the garments' decor rays through the grid caster (a paladin 157 → 27 ms to build) and the Workshop's start no
  longer waits 3–4 s for an absent PC.

## Execution plan (2026-12-16, to run without stopping once approved)
**Rule:** once approved, every step below runs in order, committed and pushed after each, with no stop to report or ask
"what next". Stop only for a real blocker: something only the user can decide or give (listed under each step), a check
that fails twice with no clear cause, or the machine (disk/CPU). Progress is logged in this file as each step lands.
Shots go to the user at the end of each phase, without waiting for an answer.

Every step's checks: `node --check` on changed files; `npx vite build`; `node packages/rules/test_rules.mjs`;
`node apps/amo3d/tools/items_audit.mjs` (0 gaps); `verify_bodies.mjs` (bodies unchanged); renders with `shots.mjs`
(front / three-quarter / side / back, male and female), looked at against the sheet; one headless game run
(`?play=1&q=low`, equip the new items, no errors); one headless Chrome at a time, under the CPU cap.

### P1 — Archetype pieces (R5): the parts the 18 remaining looks need
New garments and rigid pieces, each with real shape (shells with thickness, rims, gold/leather trim):
- Robes: a mage robe with layered collar and wide sleeves (sorceress, wizard), a cleric's vestment with a stole, a monk's
  wrapped robe with a sash.
- Leathers: a ranger/hunter jerkin with a hood up or down, a rogue/thief's strapped vest with wrapped forearms, bracers.
- Noble/lord: a doublet with puffed sleeves, a fur-trimmed mantle, a noblewoman's gown with a bodice.
- Work: a blacksmith's leather apron over bare arms, a peasant dress, a villager's tunic with patches, rope belts.
- Barbarian: fur loincloth and harness straps, fur boots, a bone/fur shoulder.
- Mercenary: a mail hauberk to the knee under a leather surcoat.
- Hood up as a headgear piece; a cloak with a hood; pouches and straps as waist/back pieces.
Each one gets an item (stats, price, shop) — the audit must stay at 0 gaps.

### P2 — The 20 archetype sets
Each archetype on the user's sheet = a set in the Sculptor (`outfit_<archetype>_<sex>`) and a list of items; the 10 women
and 10 men, in the sheet's colours. Shots of all 20 sent as one contact sheet.
Needs from the user: nothing (the sheet is in the conversation); the image saved as
docs/3d/characters/character_variations.jpg when convenient.

### P3 — Armour sets brought up to plate's level (R2)
Chain (a mail surface: rings pattern in the shell's colour, a mail coif with its collar falling on the shoulders),
leather (studs, stitched panels), padded (quilting lines), brigandine (rivets, cloth face). Shots of each set.

### P4 — Hair (R3)
Hair as shapes with volume on the v2 head: short crop, curly, wavy shoulder length, long loose, ponytail (hangs down the
back, seen from behind), warrior braids, crown braid, undercut, mohawk, top knot on a shaved head; a fringe showing under a
hood instead of bald. Every style moving with the head, in the Forge and the Sculptor, and checked from behind.

### P5 — Beards (R4)
Full long, forked, braided (dwarf-like), short boxed, long thin moustache, muttonchops with moustache, an old man's white
beard; on the v2 jaw, moving with it, never through a helmet's face (a covering helm hides what it covers).

### P6 — Fitted everywhere (R6)
Every piece on every body type (male/female base, buff, fat, kid, old, werewolf where it applies): shots per body type,
fixes for clipping and floating; NPCs and the cast given the new pieces where their look calls for it; the Library's
Wearables complete; perf check (`perf_survey.py --q low`: a town full of dressed people stays inside the phone budget).

### P7 — Release
RELEASES.md row, manual, version 0.66.0, tag `amo3d-v0.66.0` (APK by CI). The phone test is the user's.

## Open questions for the user
- None blocking. (Reference sheets for hair and beards would help P4/P5 — without them, WoW Classic's quality bar and
  the character variations sheet.)
