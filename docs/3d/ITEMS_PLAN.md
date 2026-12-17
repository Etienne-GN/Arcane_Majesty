# Items plan — slots, families, rarity, models (2026-12-16)

The user's ask (2026-12-16): underwear in the body; clothing (shirt, trousers) under armour; armour in five families,
a few models each; named items share those models and differ by stats and colours; rarity classes like WoW, the icon's
colour shows them; effects on the high end; uniques with their own name, stats and model. The same for **every** item.

## Decisions (the user, 2026-12-16)
1. **Clothing and armour are separate slots**: shirt and trousers under, armour over.
2. **Five families, five chest models each** (25) + the uniques.
3. **Anyone wears anything.** A family you are not trained in has drawbacks; wearing it (and a trainer) trains it:
   smaller drawbacks, a bigger bonus.
4. **Rarity names**: Common · Uncommon · Rare · Epic · Legendary · **Unique** (new).
5. **Tier and rarity both stay**: tier = item level (1–5, the material), rarity = how good this one is.
6. **Common, Uncommon and Rare roll their stats** (random within a range); **Epic, Legendary and Unique are fixed**.
7. **The 8 legendary weapons become Uniques** with their own models; more uniques later.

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

11 new chest models. **Other armour slots: 2 models per family per slot** (proposal), 50 in all, about 28 already:

| Slot | Have | New |
|---|---|---|
| Head | hood, wizard hat, circlet, coif, kettle hat, helmet, great helm | leather cap, sallet, visored bascinet |
| Shoulders | pauldron, bone pauldron, steel pauldrons, fur mantle | embroidered stole, mail mantle, great plate pauldrons, spiked pauldrons |
| Arms | wraps, wide sleeves, bracers, gloves, gauntlets, plate arms | mail sleeves and mittens, lamellar vambraces |
| Legs | greaves, plate legs | padded leggings, leather leggings, chaps, mail chausses, tassets and greaves |
| Feet | shoes, sandals, boots, riding boots, fur boots, sabatons | mail-shod boots, plated boots |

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
  Its name takes a suffix from its biggest line: *Hardened Leather Jerkin of the Fox*.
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
| I3 | The 11 new chest models. |
| I4 | The other slots' new pieces (~22). |
| I5 | Item tables: bases, the 30 named Epic/Legendary pieces, clothing items; existing items mapped (ids kept). |
| I6 | Weapons: models per type, tiers, the 8 Uniques' models and effects, new Legendaries. |
| I7 | Jewellery and cloaks. |
| I8 | Interface: the equip screen's new slots, rarity tiles and names, tooltips (armour, rolls, drawbacks), loot that rolls, trainers. |
| I9 | Checks (items_audit, perf), the Library, the manual; release. |

## Open (to confirm)
- 2 models per family per slot for head/shoulders/arms/legs/feet?
- A milestone of its own: **0.67 "Armoury"**, Multiplayer and the rest moved down one?
- Suffix names for rolled items ("… of the Fox")?

## Progress
- 2026-12-16: review done with the user, decisions 1–7 recorded; plan written.
