# The biomes, defined (2026-12-29)

The user: "define the biomes right, what they are, what they contain, the ambient temperature and how they blend with others which can
be side by side, and how this all works; what is the relief profile of each is important."

Measured on the land as it is: `node tools/node_world.mjs biomes` (Eldoria) and `… biomes nythoria`. Run it again after any change to the
land, the biome map or the climate. Temperatures: 5 % of the hours are colder, 5 % warmer, over a year. Relief: height reached by
10 / 50 / 90 % of the land; slope: the middle one / the steepest tenth.

## How it works
| What | Where |
|---|---|
| Colours, trees, animals, creatures, mist | `content/world/biomes/<id>.json` (the Biomes page of the map editor edits them) |
| Where each lies | `content/world/biome_maps/<plane>.json`: places, and round zones |
| Small things on the ground (rocks, logs, ferns, walls, bones) | `LANDS` in `content/world/wildDress.js` |
| Climate | `CLIMATES`, `BIOME_CLIMATE` in `packages/rules/src/systems/climate.js` |
| Scenes along its roads | `content/world/livingRoads.js` |
| Relief | `eldoriaHeight`, `landforms.js`: the land comes first; a biome is laid on a relief that suits it |

**Blending.** Every point holds a share of each land near it. Ground colours, mist, density of trees AND the climate are mixed by those
shares; each tree picks one land, so two woods interleave. A zone with `"edge": "strong"` (snow, sand, canyons, isles, Deepwood) rules its
heart alone and gives way over a band of 300–700 m. Height comes on top: grass → rock near 92 m → snow near 128 m, and 4 °C lost per 100 m.

**Side by side.** Two lands may touch when their mean temperatures are less than ~12 °C apart. If not, one of these must stand between them:
a wall of relief (cliff, crest), water, or a green band at least 300 m wide. Lands that touch today and need their reason:
- Sand Wastes / Lakeshore: the lake's hills hold the rain; the dunes lie behind them. A dry-grass band between.
- Sand Wastes / Deepwood: green band, a road along it.
- Frost Highlands / Lakeshore and meadow: the highlands are two terraces; their cliffs ARE the border.
- Ash lands / Divide, Alpine: the fire mountain warms its own slopes; ash lies over the snow line.

## Eldoria
| Land | Share | Relief | Slope | Air | Falls from the sky | Grows | Lives (wild · dangerous) | On the ground |
|---|---|---|---|---|---|---|---|---|
| **Temperate meadow** (the base) | 34.5 % | 9 / 39 / 89 m, rolling | 16 / 79 % | 2..22 °C | rain 11 % | oaks, pines in copses | rabbits, deer, crows, foxes · scouts | flowers, old walls, outcrops |
| **Tended country** (Thaloria) | 1.5 % | 5 / 19 / 69 m, broad steps | 20 / 125 % | -4..22 °C | rain 11 % | few trees, orchards, hedges | sheep, cows, turkeys, cats · none | walls, stones, fields |
| **Emerald meadow** | 2.7 % | 5 / 24 / 35 m, the flattest green | 11 / 28 % | 5..23 °C | rain 10 % | birch groves, tall grass | deer, rabbits · void stalkers, rare | many flowers |
| **Lush vale** (the glade) | 0.7 % | 9 / 50 / 121 m, a crater's bowl | 40 / 115 % | 2..20 °C | rain 14 % | broadleaves, birches | rabbits, foxes, boars · wisps, treants | moss, ferns |
| **Eastern forest** | 1.0 % | 35 / 59 / 185 m, a closed vale | 47 / 272 % | -4..17 °C | rain 13 %, snow 4 % | the thickest mixed wood | boars, bears, foxes · spiders, scouts | logs, stumps, moss |
| **Deepwood** | 8.1 % | 6 / 18 / 43 m, low and folded | 15 / 66 % | 5..21 °C | rain 13 % | old oaks and pines, few clearings | elk, boars, squirrels · treants, spiders, druids | logs, ferns everywhere |
| **Whisper forest** | 0.9 % | 23 / 45 / 71 m, hollows | 44 / 116 % | 4..21 °C | rain 13 %, mist | close pines, dead trunks | crows, moths, a grizzly · spiders, mushroom folk | logs, pale flowers |
| **Lakeshore** | 3.8 % | 2 / 15 / 35 m, down to the water | 15 / 56 % | 5..24 °C | rain 14 %, dawn mist | birches, broadleaves, reeds | deer, herons, frogs · rot toads | reeds |
| **Reed marsh** | 0.2 % | 8 / 36 / 41 m, flat pools | 16 / 45 % | 7..22 °C | rain 15 %, the most | reeds, drowned trees | herons, frogs, moths · bog lurkers | reeds, stumps |
| **Coastland** | 1.2 % | 0 / 4 / 13 m, the lowest | 8 / 29 % | 9..24 °C | rain 13 % | wind-bent mixed trees | gulls, sparrows, herons · none | pebbles, brush |
| **Sunward Isles** | 1.6 % | -1 / 9 / 33 m, islands | 18 / 63 % | 11..25 °C | rain 9 %, short showers | palms, bananas | crocodile, white birds · spiders | bright flowers |
| **Sylvan spring** (Sanctuary) | <0.1 % | a bowl at 11 m | gentle | 5..21 °C | rain 13 % | broadleaves of an impossible green | deer, rabbits, robins · wisps | flowers of every colour |
| **Iron hills** | 1.3 % | 18 / 31 / 274 m, foot of the range | 23 / 249 % | 2..22 °C | rain 11 % | dark pines, dead ones | crows, goats, vultures · crag fiends | outcrops, scree |
| **Alpine** (the Summit) | 0.5 % | 14 / 48 / 190 m and horns above | 60 / 331 % | -12..5 °C | snow 14 % | pines, then nothing | goats, arctic foxes, eagles · frost creatures | rock, scree |
| **Frost Highlands** | 14.8 % | 14 / 63 / 154 m, two terraces | 23 / 112 % | -18..2 °C | snow 18 % | frosted pines | arctic foxes, elk, a polar bear · wendigos | snowed rocks |
| **Beyond the Divide** | 3.4 % | 13 / 68 / 234 m, broken | 51 / 247 % | -3..21 °C | rain 11 %, heavy mist | dark pines, dead trees, heath | crows, elk · blight, root wraiths | outcrops |
| **Sand Wastes** | 4.9 % | 14 / 20 / 44 m, dunes and buttes | 22 / 84 % | 12..39 °C | rain 2 %, sandstorms | cacti, bleached trees | snakes, lions, vultures · yellow spiders | slabs, bones |
| **Oasis** | one | a pool in the dunes | gentle | as the sand | nothing | palms, bananas, reeds | herons, a frog · none | ferns |
| **Red Canyons** | 8.7 % | 8 / 24 / 62 m, terraced mesas | 19 / 118 % | 13..39 °C | rain 1 % | cacti, scrub on shelves | vultures, goats, llamas · archers, fiends | slabs, bones |
| **Scarland heath** | 7.9 % | 12 / 38 / 81 m, scarred ridges | 29 / 99 % | 14..30 °C | almost nothing, dry | dead trees, thorn, few pines | crows, boars (some corrupted) · plague rats | brush, shards |
| **The Rift's scar** | 0.1 % | 5 / 29 / 43 m, a chasm's lip | 33 / 49 % | 15..30 °C | nothing | dead trees | corrupted deer · void things | black glass |
| **Ash lands** | 1.9 % | 26 / 107 / 401 m, a fire mountain | 80 / 441 % | -7..25 °C (by height) | ash, rain 1 % | charred trees | lizards, ash vultures · fire creatures | basalt |
| **Inferno** | <0.1 % | a caldera at 28 m | 91 % | 10..25 °C, burning by the lava | ash | nothing alive | ember lizards · daemons | basalt |
| **Ruined moor** | 0.3 % | 20 / 135 / 274 m, high and torn | 125 / 301 % | -3..23 °C | rain 5 %, snow 3 % | stunted pines, dead trees | crows, a hollow cat · wraiths, knights | walls, shards |

## Nythoria
Cold and dim everywhere: 2 °C on average, small differences between day and night. What falls is black rain, or ash-dark snow when it freezes.
| Land | Share | Relief | Slope | Air | Falls | Grows | Lives | On the ground |
|---|---|---|---|---|---|---|---|---|
| **Umbral wilds** (the base) | 88.9 % | 8 / 32 / 93 m | 18 / 96 % | -6..6 °C | rain 3 %, snow 12 % | black bark, violet and silver leaves, silver grass | dark deer, void foxes · stalkers, soul eaters | glowing fungi, gems |
| **The Shadow-Vale** | 6.4 % | 5 / 19 / 44 m, an open plain | 20 / 69 % | -3..6 °C | rain 4 %, snow 8 % | silver groves | rabbits, deer · sprites only | the most flowers |
| **The Black Lake's shore** | 0.3 % | 1 / 7 / 31 m | 14 / 57 % | -4..6 °C | rain 5 %, snow 9 % | half its trees dead | blight moths, rats · things of the deep | fungi, reeds |
| **The Obsidian wastes** | 4.3 % | 11 / 65 / 298 m | 71 / 327 % | -13..5 °C | snow 13 % | dead trees | carrion crows · Void horrors | basalt, black glass |

## Rules for a new or reworked land
1. Its relief first (a profile unlike its neighbours'), then its water, then its trees; last the small things.
2. Three animals you see by day, one by night, one that is rare. Dangers where they make sense, never along a whole road.
3. One thing on its horizon, one sound, one colour that no other land has.
4. Nothing from another climate: no leafy green in the snow, no pines among cacti's sand, no llamas in the iron hills.
5. Its climate is in `BIOME_CLIMATE`, or it gets the meadow's.

## Names
"The Shadow-Vale" and "The Silver Coast" are in the lore DB. Frost Highlands, Red Canyons, Sand Wastes, Deepwood, Sunward Isles and
Reed marsh are NOT (checked 2026-12-29): working names of the game, `origin: "game"`, to be settled in 0.75 (the canon check).
