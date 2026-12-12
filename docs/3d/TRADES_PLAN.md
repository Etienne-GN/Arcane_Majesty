# 0.63 — Harvest (the trades)

The release plan's line: *gathering, cooking, crafting, fishing, chests reviewed as a loop a player lives in (what you
gather → what you make → what it is worth); shop prices and the economy balanced; item icons fixed (the fishing rod).*

Started 2026-12-11, right after 0.62 closed. Measure the loop with `node apps/amo3d/tools/trades_audit.mjs`
(`--json out.json` for the numbers): every recipe's ingredients' worth against its result's, gathered things nothing
uses, shop buy-low/sell-high loops, items with the unknown icon, ingredients with no source, things that sell for nothing.

## The trades (scope widened 2026-12-11 — the user: "let's make this update about all those skills")

Decided with the user: the **full set of 12 trades**, **raw materials worked first**, **stations in Thaloria and at the
homestead**.

| Gathering | What it gives | Making | What it makes | Station |
|---|---|---|---|---|
| Herbalism | herbs, mushrooms, berries, reeds | Cooking | dishes | campfire, hearth |
| Mining | ore, crystals, gems | Alchemy | potions, elixirs | cauldron |
| Woodcutting | wood, resin, heartwood | Smithing | ingots (smelting); weapons, armour, tools | forge + anvil |
| Fishing | fish, pearls | Leatherworking | leather (tanning); cloaks, quivers, satchels, belts | tanning rack |
| Skinning | hides, pelts (from slain beasts) | Tailoring | cloth (weaving); clothes, robes, hoods | loom |
| | | Jewelcrafting | rings, amulets, circlets (silver, gems) | jeweller's bench |
| | | Woodworking | bows, staffs, arrows, handles | workbench |

**Every trade has a level** (1–30), rising with use: higher yields and rarer finds when gathering, better quality and
double batches when making, a wider timing window as you practise. Recipes ask for a level (tier 1 → 1, 2 → 8,
3 → 16, 4 → 24). The hero sheet gets a Trades panel (the full menu rework is 0.64).

**Every trade has one moment of skill** (one tap, timed; same widget for all, each with its own look and sound):
gathering — tap as the glint passes the mark (careful picking: more, rarer); mining and woodcutting — three strikes on
the glowing crack (perfect strikes crack out a bonus); skinning — one clean cut; fishing — the bite (done); cooking —
take it off the fire just right (undercooked / charred); alchemy — stir as it turns colour; smelting, tanning,
weaving — one timed step; smithing, leatherworking, tailoring, jewelcrafting, woodworking — a few timed strikes,
stitches, settings or cuts for the item's quality.

**Worked materials**: ore → iron and silver ingots (forge), hides → leather and pelts → fur (tanning rack), reed fibre
→ linen and spider silk → silk cloth (loom). Every gear recipe is re-written to use them, then priced again
(tools/trades_prices.mjs).

**Stations**: in Thaloria — the smithy's forge and anvil, a tanning rack, a loom, a jeweller's bench, a workbench; at
Eldrin's homestead — the pavilion's workbench, a small forge, the cauldron, the hearth (early crafting near home).

### Steps
- **S1 — trade levels**: the 12 trades in the rules (levels, XP, effects), saved; XP from what you already do; recipes
  gated by level; the Trades panel on the hero sheet; cooking and alchemy ranks become their levels.
  **Done 2026-12-11**: rules `tradeSkills.js` (12 trades, levels 1–30, the next level costs 20 × level^1.2: level 8 at
  764 xp, 16 at 3,778, 30 at 15,565; gathering 10 xp a harvest, making 10 + 5 a tier); saved as `stats.trades` (older
  saves' cooking/alchemy counts become xp, ×15); gathering and fishing earn xp, a level gives more rolls and rarer
  finds, a wider bite window; every station shows each recipe's trade and level and locks the rest; the level gives
  the double batch (from level 8, up to 30%); the hero sheet's Trades panel; a banner on each level.
- **S2 — the timed moment** (one widget) and gathering, mining, woodcutting with it; nodes that break apart.
  **Done 2026-12-11**: `game/moment.js` — a bar under the prompt, a glint sweeping, a mark (its bright core = perfect);
  tap G / the bar; three sweeps untouched = a miss; the mark widens with the trade's level. Picking (herbs, mushrooms,
  berries, reeds…): one tap — perfect = one more roll, rarer finds, 1.5× xp. Pickaxe and axe: three strikes, a blow
  each — two perfect = +1 roll, three = +2 ("Flawless!"); chips fly off the node on perfect strikes and when it breaks.
  Walking off leaves it. Sounds `sfx.perfect / good / miss`.
- **S3 — skinning**: slain beasts can be skinned (hides and pelts move from loot to skinning).
  **Done 2026-12-11**: rules `tradeSkills.splitSkins / skinRoll` (Deer Hide, Wolf Pelt); main.js `dropLoot` drops the
  rest and leaves a carcass (`gathering.addCarcass`) for 28 s (beasts and deer now lie that long); "G — Skin" → the
  timed moment, one cut: perfect = sure, sometimes two ("Clean cut!"), good = 1.5× the old drop chance, miss = 0.6×
  (torn); skinning xp; the level's extra roll. The passive deer now gives a hide too (it gave none).
- **S4 — worked materials**: ingots, leather, fur, linen, silk cloth; the recipes rewritten; prices again.
  **Done 2026-12-11**: items Iron Ingot (2 ore), Silver Ingot (2 silver ore), Leather (1 deer hide), Fur (1 wolf pelt),
  Linen (3 reed fibre), Silk Cloth (2 spider silk) — recipes `smelt_* / tan_* / weave_*` (category `material`, their
  trade set); icons itm_ingot, itm_leather, itm_cloth; 74 gear ingredients rewritten (ore ÷2 → ingots, reeds ÷3 →
  linen, silk ÷2 → cloth, hides → leather, pelts → fur; arrows and bolts keep raw ore); trades_prices --apply: 33 sell
  prices up; audit: 129 of 155 recipes earn, no loops, no unknown icons.
- **S5 — stations**: Thaloria and the homestead; each station makes its trade's recipes.
  **Done 2026-12-11**: `content/craftStations.js` (code-built forge, anvil, tanning rack, loom, jeweller's bench,
  workbench); campfire.js modes forge (smithing, 28 recipes), small_forge (smithing tier 1, 6), tanning
  (leatherworking, 11), loom (tailoring, 14), jeweller (jewelcrafting, 8), workbench (woodworking + tier-1 leather and
  cloth, 29); the header shows each trade's level. Thaloria: a crafters' row in the open band south of the market hall
  (tanning rack, forge + anvil, loom, jeweller's bench) and a workbench north of it, beside the hearth and cauldron
  already there. Homestead: a small forge beside the pavilion (its workbench and cauldron stay; the tower's hearth).
- **S6 — cooking and alchemy** moments and quality.
  **Done 2026-12-11**: the bar is one for the whole game (`createMoment()`), on the game's clock for gathering and on
  its own (`raf`) in a station's menu (the game pauses there; G / Space / Enter / the pad's A on the same button tap it).
  Campfire, hearth, cauldron: the ingredients go in, then "take it off the fire" / "stir as it turns" — perfect: one
  more, 1.5× xp ("done to a turn", "a clear brew"); good: as before; before the mark: undercooked / a thin brew (made,
  half the xp); after it or no tap: charred / a murky brew (lost, 0.3× xp). onDone gives each strike's side.
- **S7 — the making moments** for smithing, leatherworking, tailoring, jewelcrafting, woodworking.
  **Done 2026-12-11**: campfire.js `work()` — gear: three strikes (smithing "strike while it glows", leather and cloth
  "stitch on the mark", woodworking "cut to the line"), two for the jeweller ("set the stone true"); a worked material
  one ("pour as it runs clear", "scrape it clean", "beat the weft"). All perfect: a material gives one more ("a fine
  batch"), gear gives half its ingredients back ("masterwork, nothing wasted"); mostly missed: "rough work" (made, half
  the xp); xp × (0.5 + score). Gear is never lost. A sound per strike (the hammer rings at the forge).
- **More (2026-12-12, approved run)**: specialists (armourer: ingots, leather; tailor: linen, silk cloth, fur; each
  pays 25% more for its own trade's work); silver seams, gem veins, old spider webs (Iron Hollow, Graywatch, the Summit,
  Whisper-Wood, Duskmeet); Steel Pickaxe (silver and gems need it) and Steel Axe, a Skinning Knife; the crafters'
  requests (Smith: ingots, Trader: leather and linen, Merchant: a silver ring, Innkeeper: supper); stations on the map;
  Options › Timed moments (off = always good); 17 worn pieces dearer so making them breaks even (147 of 158 recipes
  earn); the manual's Trades section, the stations in the Library; perf at low: Thaloria 211k tris / 289 calls,
  Iron Hollow 18k / 127, Whisper-Wood 9k / 37 — no flag.
- **S8 — balance and play**: the audit, the loop on a phone, release notes.

## What the audit found (2026-12-11)

| Finding | Numbers | Why it matters |
|---|---|---|
| **Making things loses money** | 104 of 147 recipes give a result worth *less* than its ingredients sold raw (soups ~½, potions ~½, gear ~⅔) | The loop rewards selling raw: cooking, brewing and crafting only pay for their effects, never in coin |
| **The feasts could never be cooked** | Hearty Stew, Hunter's Feast, Grand Feast (several inputs in a list the campfire read as one id) | A bug — **fixed** (campfire.js `needs`) |
| **An endless money loop** | Honeyberry: 4 gold at the farm (3 favoured), sells for 6; the farm's carrot, cabbage, potato, egg, milk sell for one less than their favoured price | Buy, sell, repeat |
| **57 items draw the unknown icon** | the Fishing Rod, Mana Potion, Empty Bottle, most armour pieces, rings and amulets, several potions and dishes | Their `icon` names a glyph itemIcons.js has not got |
| **Things that sell for nothing** | Stick, Feather, every arrow and bolt | Fine for arrows maybe; a crafted stack of broadheads worth 0 is not |
| **Fishing is a plain gather** | press G at a spot, get a fish | The plan names fishing as part of the loop: no bite, no catch, no feel |

Nothing gathered goes unused (every gathered thing is in some recipe), and every ingredient has a source.

## One currency (2026-12-11)
The user: "merge is fine and it's the way". Glint (the arcane coin) was game-only — not in the lore DB, not in the book —
so it is merged into gold at 1:1: catalogues, quest and chapter rewards, bounties in gold; an older save's glint is added
to its gold on load (SaveManager; tools/save_compat.mjs checks it); the shop and satchel show one coin. The arcane
flavour stays as a bias: outskirt merchants sell arcane goods (economy.isArcane) 20% off, rural ones mundane goods.

## The plan

1. **T1 — bugs and loops** — the feasts (done); the farm loop (no shop sells below what it buys back); arrows, sticks and
   feathers worth a little.
2. **T2 — icons** — a glyph for every item: armour by slot (helm, chest, gloves, boots, legs, cloak…), rings, amulets,
   bottles, potions by colour, dishes, the fishing rod. The audit's unknown list goes to 0.
3. **T3 — prices** — one rule for what made things are worth: a result sells for its ingredients' worth × a margin by
   effort (campfire ~1.3, hearth/alchemy ~1.5, forge ~1.4, rank-locked or scroll recipes more), raw goods unchanged.
   Shop prices kept above sell prices (≥ 2× for most). Written as a tool that proposes the numbers; the audit shows
   none under 1×.
   **Done 2026-12-11** (`tools/trades_prices.mjs`): 118 sell prices raised, 21 shop prices raised (worn gear only, at
   most ×2: the Smith's Apron 38 → 76, the Fur Cloak 60 → 120, the Silk Gown 120 → 182…). Now 132 of 147 recipes pay
   1×–4× their ingredients. Left at a loss on purpose — staples whose shop price must not move: the Health and Mana
   Potions, the starter tools (axe, pickaxe, sickle, rod), the cheapest reed-fibre clothes and the silk sash; basic
   arrows, bolts, sticks and feathers stay worth nothing (any price would be a loop with the shop's ten for 8).
4. **T4 — fishing** — a bite to wait for and a catch to time (touch: one tap, gamepad: one button), fish by water
   (river, lake, sea, cave pool), the rod's cast and line drawn.
   **Done 2026-12-11**: G casts (the rod stays out, a red-and-white float on the water, a line to the rod's tip); the
   float dips after 2.5–7 s ("!", a buzz on phones) and G within 0.9 s pulls the fish in; too soon scares them off
   (12 s), too late and it gets away (cast again); walking off reels in. Facing the fish with a rod, G fishes even by the
   dock's boat or a person (it used to board the boat). Waters: lakes (glade, Lake Aethera), the river (a spot ~2 m off
   the nearer bank every ~400 m where it runs deep), the sea (two new fish, Silver Herring and Sea Bream, with Grilled
   Herring and Salt-Crusted Bream; off the Sunward Isles' pier and at Port Silver). Region fishing spots are now placed
   in the water near the shore (they were on dry land). Tested headless: cast → bite → catch, lake and sea.
5. **T5 — the loop played** — a gathering round on the phone from the glade: gather → cook/brew/craft → sell in
   Thaloria, timed; chests' contents checked against the economy (no chest worth more than an hour's work early on);
   the Library's item notes processed.

Each step: the audit run, the game's tests (`tools/test_phase3_economy.mjs` and friends), committed on main.

**T5 so far (2026-12-11):** the Library's item notes — none yet. Chests priced at the new sell prices: Thaloria's houses
8–28 gold, the Hollow / hermit / tower 45–75, early dungeon chests ~20–60, late ones ~60–180, a bandit camp ~150–250,
the reliquary 115 — the richest is ~10–15 min of gathering (~1,000–1,800 gold an hour, a rough estimate): none too rich.
Late boss chests may be stingy for their depth — to judge in play. Left: the loop played on a phone.
