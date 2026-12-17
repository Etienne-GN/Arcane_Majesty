# Items plan — slots, families, rarity, models (2026-12-16)

The user's ask (2026-12-16): underwear in the body; clothing (shirt, trousers) under armour; armour in five families,
a few models each; named items share those models and differ by stats and colours; rarity classes like WoW, the icon's
colour shows them; effects on the high end; uniques with their own name, stats and model. The same for **every** item.

## Decisions (the user, 2026-12-16)
1. **Clothing and armour are separate slots**: shirt and trousers under, armour over.
2. **Five families, five models each, in every armour slot** (head, shoulders, chest, arms, legs, feet: 6 × 25 = 150)
   + the uniques (the user, 2026-12-17: "5 families 5 models, not only for chest").
3. **Anyone wears anything.** A family you are not trained in has drawbacks; wearing it (and a trainer) trains it:
   smaller drawbacks, a bigger bonus.
4. **Rarity names**: Common · Uncommon · Rare · Epic · Legendary · **Unique** (new).
5. **Tier and rarity both stay**: tier = item level (1–5, the material), rarity = how good this one is.
6. **Common, Uncommon and Rare roll their stats** (random within a range); **Epic, Legendary and Unique are fixed**.
7. **The 8 legendary weapons become Uniques** with their own models; more uniques later.
8. **Done now, in 0.66 Raiment** (2026-12-17: armoury goes with the clothing): released as 0.66.x; Multiplayer stays 0.67.
10. **Left and right apart** (2026-12-17: "right and left shoulders, independent, same with wrist and arms for bracers"):
   each shoulder, arm and wrist is a slot of its own; a piece is worn on one side (half a pair's armour and stats);
   mantles and collars cover both shoulders. (Eldrin's one pauldron.)
9. **Suffixes fit the stats** (2026-12-17): *of the Hare* gives speed, *of the Bear* armour, and so on (§3).

## 1. Slots
Base body: underwear drawn in (never an item).

| Group | Slots |
|---|---|
| Clothing (under) | **Shirt** (sleeves come from it), **Trousers** (a dress or a robe-length gown fills both) |
| Armour (over) | Head, Shoulders, **Chest**, Arms (hands and forearms), **Legs**, Feet |
| Worn | Back (cloak, cape, pack), Neck, Waist, Wrist, Ring ×2, Accessory ×2 |
| Hands | Right hand, Left hand, Quiver |

20 slots (two more than today). Today's `body` becomes `chest`, and today's `legs` becomes the legs armour; shirts and
trousers move to their new slots. Saves: the previous version's save loads, its body/legs items going to the right
slot by their family.

## 2. Families and their models
✓ = exists today (a piece in models/parts), **new** = to model.

| Family | Chest models (5) | Drawback untrained |
|---|---|---|
| **Cloth** | robe ✓ · hooded robe **new** · vestment ✓ · gambeson (padded) ✓ · longcoat ✓ | none |
| **Leather** | sleeveless jerkin ✓ · sleeved jerkin ✓ (ranger) · hooded jerkin **new** · studded coat **new** · strapped harness ✓ (rogue vest / fur harness) | slight (−5% spell speed) |
| **Mail** | chain shirt ✓ · hauberk and surcoat ✓ · mail and tabard ✓ · mail with hood **new** · scale shirt **new** | −10% spell speed, +10% Vigor costs |
| **Light plate** | brigandine ✓ · breastplate over mail ✓ (soldier's armour) · lamellar **new** · plated jerkin **new** · half-plate and tabard **new** | −5% speed, −15% spell speed, +20% Vigor |
| **Heavy plate** | full cuirass ✓ · plate and tabard ✓ (paladin) · fluted plate **new** · spiked dark plate **new** · engraved plate **new** | −10% speed, −25% spell speed and mana regen, +35% Vigor, louder |

11 new chest models. **The other five armour slots, five models per family too** (✓ exists, the rest new):

| Slot | Cloth | Leather | Mail | Light plate | Heavy plate |
|---|---|---|---|---|---|
| Head | hood ✓ · wizard hat ✓ · circlet ✓ · veil ✓ · cowl and mask | leather cap · feathered cap ✓ · wide-brim hat ✓ · fur hat · ranger's hood and mask | coif ✓ · kettle hat ✓ · nasal helm · spangenhelm with aventail · coif and circlet | helmet ✓ · sallet · barbute · morion · open bascinet | great helm ✓ · visored bascinet · armet · horned helm · crowned helm |
| Shoulders | fur mantle ✓ · embroidered stole · cloth mantle · shoulder cape · padded shoulders | pauldron ✓ · bone pauldron ✓ · double pauldrons · studded pauldrons · fur-trimmed pauldrons | mail mantle · mail spaulders · mail collar · scale spaulders · mail with rims | steel pauldrons ✓ · lamellar spaulders · round pauldrons · ridged pauldrons · layered lames | great pauldrons · spiked · fluted · engraved · winged |
| Arms | wraps ✓ · wide sleeves ✓ · puffed sleeves ✓ · cloth gloves · embroidered cuffs | gloves ✓ · bracers ✓ · fingerless gloves · archer's bracer · studded gauntlets | mail mittens · mail sleeves · mail gloves with cuffs · scale bracers · mail-backed gauntlets | gauntlets ✓ · lamellar vambraces · splinted vambraces · hourglass gauntlets · couters and vambraces | plate arms ✓ · fluted · spiked · engraved · finger gauntlets |
| Legs | padded leggings · leg wraps · quilted chausses · sash skirt · embroidered gaiters | leggings · chaps · studded leggings · laced guards · fur leggings | mail chausses · mail skirt · mail over padding · scale skirt · mail with knee cops | greaves ✓ · tassets and greaves · splinted · lamellar skirt · knee-cop greaves | plate legs ✓ · fluted · spiked · engraved · tasseted |
| Feet | shoes ✓ · sandals ✓ · slippers · wrapped shoes · felt boots | boots ✓ · riding boots ✓ · fur boots ✓ · laced high boots · cuffed boots | mail-shod boots · mail sabatons · mail and leather boots · scale boots · mail gaiters | plated boots · splinted boots · lamellar boots · strapped greave-boots · steel-toed boots | sabatons ✓ · fluted · spiked · engraved · pointed |

150 armour models, ~45 exist, **~107 new**. To keep it doable and coherent, a family's models share code: the heavy
plate's *fluted / spiked / engraved* are decor options on one plate shape, slot by slot, so a family reads as a set.
Goggles and the crown stay outside the families (an accessory-like head piece, and a unique).
Hats that are not armour (feathered cap, wide hat, veil, goggles, crown) stay in Head as Cloth.
**Clothing models** (not in the 25): shirts — linen shirt, peasant shirt, tunic, patched tunic, doublet, vest; dresses —
peasant dress, gown, noble gown, monk robe; trousers — trousers, linen trousers, breeches, kilt, skirt. All exist.
The apron moves to Waist.

**Layering in the model**: the armour paints where it covers; elsewhere the shirt and trousers show (their colours,
their sleeves) — today's armour pieces paint a fixed `shirt` colour there.

## 3. Stats
- **Armour** (new stat; today armour gives only stamina): family base (Cloth 1 · Leather 2 · Mail 3 · Light 4 · Heavy 5)
  × slot share (chest 40%, legs 20%, head 12%, shoulders 10%, arms 9%, feet 9%) × tier × rarity.
  Damage taken × `K / (K + armour)`, K rising with the attacker's level.
- **Stat budget**: tier × rarity (Common 1 · Uncommon 1.25 · Rare 1.5 · Epic 1.8 · Legendary 2.1 · Unique 2.4).
- **Rolls** (Common / Uncommon / Rare): 1 / 2 / 3 lines drawn from the family's pool (Cloth leans INT, Leather AGI,
  plate STR/STA), each ±20% around the budget. The item keeps its roll (an item instance in the satchel, not stackable).
  Its name takes a suffix that fits its roll (the biggest line, or the pair):

  | Suffix | Gives | Suffix | Gives |
  |---|---|---|---|
  | of the Bear | armour + stamina | of the Hare | move speed |
  | of the Bull | strength | of the Fox | agility |
  | of the Owl | intelligence | of the Boar | stamina |
  | of the Tortoise | armour | of the Stag | Vigor (max and regen) |
  | of the Wolf | strength + agility | of the Eagle | crit chance |
  | of the Serpent | mana regen | of the Raven | intelligence + agility |
  | of the Badger | strength + stamina | of the Lynx | agility + crit |

  New secondary stats for it: armour, move speed, Vigor, mana regen, crit (crit exists).
- **Fixed** (Epic / Legendary / Unique): hand-written stats + an effect line (like the weapons' enchantments) from Epic up.
- **Proficiency per family** (as weapon mastery, mastery.js): levels 1–10 from being hit and fighting in it, capped by
  talent (untrained 3 · trained 6 · gifted 10); trainers raise the cap (Citadel barracks: mail and plate; the rangers:
  leather; the College: cloth). Each level −10% of the drawbacks and +2% armour.

## 4. Names and tiers
A base item = a model + a tier; the tier names the material:

| Family | T1 | T2 | T3 | T4 | T5 |
|---|---|---|---|---|---|
| Cloth | Homespun | Woven | Silken | Spellwoven | Starweave |
| Leather | Worn | Tanned | Hardened | Reinforced | Shadowhide |
| Mail | Rusted | Iron | Steel | Riveted | Mithral-linked |
| Light plate | Bronze | Iron | Steel | Tempered | Dawnsteel |
| Heavy plate | Iron | Steel | Blackened | Tempered | Dawnsteel |

Common to Rare drop/sell as rolled bases (made by a generator, not written by hand). Epic and Legendary are named, fixed:
**per family 4 Epic + 2 Legendary** pieces over its slots (30 named), each a model + its own colours + an effect.

## 5. Rarity in the interface and the world
- Colours (kept): Common grey `#a49a86` · Uncommon green `#6ab84a` · Rare blue `#4a9ae8` · Epic purple `#b06ae8` ·
  Legendary orange `#f0a830` · **Unique gold `#ffd860`**.
- The whole icon tile tinted by rarity (not only a thin frame); the name in its colour everywhere (satchel, tooltips,
  shop, loot, chat).
- **Effects on the model**: Epic — a faint shimmer on the trim; Legendary — a glow and a few motes; Unique — its own.
  Only on characters near the camera; off on Low.

## 6. Weapons and the rest
- **Weapons**: 3 models per weapon type (e.g. sword: arming, broad, runed; dagger: plain, curved, stiletto), the same
  tiers, rolls and rarity. Weapon enchantments stay as the Rare roll's extra line.
- **The 8 Uniques** (own model and effect): Staff of the First Concord, Heartwood Resonator, Blade of the Concord, The
  Warlord's Cleaver, The Dusk-Fang, Dagger of the Void, The Eternal Draw, The Void-Piercer. New Legendaries fill
  their place (named, fixed, on the shared models).
- **Jewellery**: a few models (band, signet, gem ring; pendant, torc, chain), rolled affixes. **Cloaks and capes**:
  the existing cloth capes, by family colours, rolled.

## Phases
| # | What |
|---|---|
| I1 | Rules: the slots, families, armour and damage, drawbacks, proficiency, Unique, item instances and rolls, the base generator. Tests. Previous save loads. |
| I2 | The model: clothing under armour (v2 wardrobe), the new slots in game/wardrobe.js, the effects (Epic, Legendary). |
| I3 | Chest: the 11 new models. |
| I4 | Head, shoulders, arms, legs, feet: the ~96 new models, family by family (a family's set at a time, shown as a sheet). |
| I5 | Item tables: bases, the 30 named Epic/Legendary pieces, clothing items; existing items mapped (ids kept). |
| I6 | Weapons: models per type, tiers, the 8 Uniques' models and effects, new Legendaries. |
| I7 | Jewellery and cloaks. |
| I8 | Interface: the equip screen's new slots, rarity tiles and names, tooltips (armour, rolls, drawbacks), loot that rolls, trainers. |
| I9 | Checks (items_audit, perf), the Library, the manual; release. |


## Progress
- 2026-12-16: review done with the user, decisions 1–7 recorded; plan written.
- 2026-12-17: 5 × 5 in every slot, done in 0.66, suffixes by stat (decisions 8–9).
- 2026-12-17: I1 (rules) and I2 (clothing drawn under the armour) done; left/right shoulders, arms and wrists (decision 10): 23 slots.
- 2026-12-17: I3 done — the 11 new chest models (hooded robe; hooded jerkin, studded coat; hooded mail, scale shirt; lamellar, plated jerkin, half-plate and tabard; fluted, spiked, engraved plate): parts/torso.js + v2 wardrobe (paint, decor, hoods, spikes, thickness); made items take metal colours on the metal, a surcoat colour on cloth-faced pieces.
- 2026-12-17: I4 heads — the 15 new helms and hats (cowl, leather cap, fur hat, ranger’s hood, nasal helm, spangenhelm, coif and circlet, sallet, barbute, morion, open and visored bascinet, armet, horned and crowned helm) in parts/headgear.js, each hiding the hair.
- 2026-12-17: I4 shoulders — the 21 new pieces in parts/shoulders.js: a pauldron builder on the upper arm (rim, ridge, flutes, spikes, engraving, studs, fur, scales or lamellae on the dome, a haute-piece) for each worn side, and a mantle builder for the both-shoulder pieces (stole, mantle, shoulder cape, mail mantle and collar).
- 2026-12-17: I4 arms — the 18 new arm models (cloth gloves, embroidered cuffs; fingerless, archer’s bracer, studded gauntlet; mail mittens, sleeves, gloves, scale bracer, mail-backed gauntlet; lamellar, splinted, hourglass, couter and vambrace; fluted, spiked, engraved, fingered harness): v2 wardrobe ARM_KIND (what each covers, its paint, its stand-off) and armDeco (studs, laces, rings, splints, flutes, spikes, a cuff band), cops and cuffs per side.
- 2026-12-17: I4 legs — the 23 new leg models (padded leggings, leg wraps, quilted chausses, sash skirt, gaiters; leggings, chaps, studded, laced guards, fur; mail chausses, skirt, over padding, scale skirt, knee cops; tassets, splinted, lamellar skirt, knee-cop greaves with cuisses; fluted, spiked, engraved, tasseted harness): v2 wardrobe LEG_KIND (kind drawn as, paint, a skirt of its own, cuisses, knee cops) and legDeco on thigh and shin.
- 2026-12-17: I4 feet — the 19 new foot models (slippers, wrapped shoes, felt boots; laced high, cuffed; mail-shod, mail sabatons, mail and leather, scale, mail gaiters; plated, splinted, lamellar, greave-boots, steel-toed; fluted, spiked, engraved, pointed sabatons): v2 wardrobe FOOT_KIND (kind, top, paint, a foot colour of its own) and legDeco's shin and foot pieces (toe cap, pointed toe, ankle band, cuff); under a boot's shell its shadow, not skin. **I4 done: every armour model has its own part (no stand-ins).**
- 2026-12-17: I5 done — the 30 named pieces (armoury.js NAMED, ids `n.<key>`: per family 4 Epic at tier 4, 2 Legendary at tier 5; names from the lore DB's places; fixed stats as shares of the budget, their own colours, an effect line and its mods — castSpeed, vigorCost, armourPct, speed, crit, manaRegen — read by gearMods); the satchel card shows the effect in the rarity's colour; armourers sell the metal bases (tiers 1–2), tailors the cloth and leather bases and every shirt and trousers; slain creatures now and then drop a rolled piece of their level's tier (elites often, and luckier), elites of level 30+ rarely a named Epic, 40+ a Legendary (armourDrop).
- 2026-12-17: I6 done — weapons as made items (armoury.js WEAPON_MODELS: 13 types × 3 models, ids `w.<type>.<model>.<tier>[~roll]`, 195 bases; wood or metal tier names, a lean of stats per type, a Rare roll adds an enchant); 26 new weapon models and the 8 Uniques' own (weapons.js VARIANTS, layer `weapon_<type>_<model>`, in the Sculptor and the Library); the 8 old legendaries are Uniques (own model, an effect); 8 new named Legendaries (`n.<key>`) on the shared models; the merchant sells tiers 1–2 of two models a type; slain creatures now and then drop a rolled weapon (elites more often), a high elite's Legendary may be a weapon.
- 2026-12-17: I7 done — jewellery and cloaks as made items (armoury.js JEWELS, CLOAKS): rings (band, signet, gem ring) and neck pieces (pendant, torc, chain), ids `j.<ring|neck>.<model>.<tier>[~roll]`, metal by tier (Copper → Starmetal), any stat may roll, the stone's colour follows the biggest line; cloaks (cloak, short cape, hooded, fur), ids `k.<family>.<model>.<tier>[~roll]`, in the family's colours and leaning to its stats, no armour and no drawback; six new part models (parts/jewellery.js, parts/neck.js); the merchant sells jewels, the tailor cloaks; creatures now and then drop one. Fixed on the way: gems and glass on worn pieces (amulets, circlets, rings, flasks) were hidden on v2 bodies — they now use ctx.mat.
- 2026-12-17: I8 done — the satchel: a rim in the rarity's colour round every tile (worn and carried), the tier on the card, a Rare weapon's enchant line, what a piece would replace and the armour it changes; armour trainers (`trainsArmour` on townsfolk: the Sergeant — leather to 4, mail and both plates to 6; the Priest — cloth to 6), a session raising proficiency by one (dialogue.js armourChoices); Epic pieces shimmer, Legendary and Unique ones glow on the model, their weapons too (character.js glowPiece / glowWeapon: their own materials lit and breathing — no lights). Chest, legs, arms and feet are drawn into the body, so they don't glow yet.
- 2026-12-17: I9 done — checks: items_audit clean (every piece has an item, every weapon a model), rules tests, build; the manual's Armoury chapter (tools/gen_manual.mjs, from armoury.js); draw calls: a fully geared hero cost +69, now +45 (spikes, studs and rings on worn armour merge per joint — bakeRig `bake`; one material per colour within a piece). Released as amo3d-v0.66.2.
