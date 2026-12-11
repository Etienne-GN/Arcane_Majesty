# 0.63 — Trades (name to find)

The release plan's line: *gathering, cooking, crafting, fishing, chests reviewed as a loop a player lives in (what you
gather → what you make → what it is worth); shop prices and the economy balanced; item icons fixed (the fishing rod).*

Started 2026-12-11, right after 0.62 closed. Measure the loop with `node apps/amo3d/tools/trades_audit.mjs`
(`--json out.json` for the numbers): every recipe's ingredients' worth against its result's, gathered things nothing
uses, shop buy-low/sell-high loops, items with the unknown icon, ingredients with no source, things that sell for nothing.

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
