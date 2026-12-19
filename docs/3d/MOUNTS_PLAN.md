# 0.68 Mounts, carts and boats — plan (2026-12-17)

RELEASES.md: *Horses; carts (charrettes) to drive; rowing boats and sailboats; carts and boats several players ride
together (online, after 0.67); swimming and diving with something to find under water (Phase 13).*

## What is there already
- **Eldrin's horse** (Phase 13, first pass, main.js `horse`): waits where you left it (`stats.flags.horse`, his paddock
  in a new game); G beside it to ride (2.4× as fast), G to get down; not into deep water; the open world only. Model:
  content/models/horse.js on the v2 body (`buildHorseV2`, layer `horse`, editable in the Sculptor), walk/gallop by speed.
- **Boats**: a rowboat on Lake Aethera, Eldrin's rowboat at his dock, a sailing boat at Port Silver (`VESSELS`); G to
  board, G at a shore to step off; fishing from a boat.
- **Swimming and diving** (player.js): the hop dives in deep water, 15 s of breath, then it hurts.
- **Online (0.67)**: a rider's pose says *seated*, but the others see no horse or boat under them.

## Decided (the user, 2026-12-17)
1. **Horses: stables.** Buy one at a stable (Thaloria, the villages): several coats and breeds; a horse you own can be
   called from any stable. Eldrin keeps his own.
2. **Carts: all four** — a cart carries goods (a big extra store drawn by your horse); passengers online (up to 3 ride
   in your cart, and in your boat); townsfolk's covered wagons travel the roads between towns; hire a carter in a town
   to drive you to another (slow, scenic travel).
3. **Fighting: dismount to fight.** Riding and sailing are for travel: a creature's blow or your own attack puts you down
   beside the horse.
4. **Under water: all four** — treasure and wrecks (sunken chests, a shipwreck or two off the coast and in Lake Aethera,
   pearls and lost things), gathering under water (seaweed, shells, river pearls, underwater ore for the trades),
   breath upgrades (a potion, a skill), water creatures (fish to see; eels and a lake creature to avoid or fight).

## Steps
| # | What |
|---|---|
| H0 | **Check what works today** — riding (speed, slopes, water, the streaming at a gallop: hitches and the phone budget), the boats, diving; fix what broke. The horse in every mode (title, cut-scenes, travel, death while riding). |
| H1 | **Horses for everyone** — horse breeds and coats in the rules (`packages/rules`: price, speed, stamina, the coat/mane colours as Sculptor clones of `horse`); stables in Thaloria and the villages (a stablehand, a paddock, *Buy*, *Call your horse here*, *Rename*); your horses in the save; the horse comes when called at a stable; riding everywhere outdoors (the places too, not only the open world). |
| H2 | **Riding better** — a mounted hero who looks seated on every body (both sexes, the four body types, clothes over the saddle); gallop on Sprint (draining the horse's own stamina, not your Vigor); jump on Hop; the horse refuses cliffs and deep water; **dismount to fight**: a blow or your own attack puts you down beside it; the horse waits, and comes to a whistle (one key, the same tap on a phone — no new button, folded into the existing G/hold). |
| H3 | **Carts** — a cart (charrette) hitched to your horse at a stable or a carter's: drive it on roads and fields (wide turns, it does not climb steep slopes); its load: a big store of its own (opened beside it, like a chest; kept in the save); unhitch it anywhere, it stays there. |
| H4 | **Townsfolk on the roads** — merchants' covered wagons and riders travelling between towns along the roads at their hours (the living world's people, LOD'd like townsfolk); **hire a carter** in a town to drive you to another (pay, sit in the cart, the road goes by — skip ahead or get off). |
| H5 | **Under water** — wrecks and sunken chests (off the coast, the harbour, Lake Aethera), pearls and lost things; gathering under water (seaweed, shells, river pearls, underwater ore — the trades' new materials and what they make); breath: a Water-Breathing potion and a swimming skill that lengthens it; light and colour under water (deeper is darker); fish to see; eels and a lake creature, with their drops (no gold). |
| H6 | **Boats** — the sailing boat sails with the wind (sails trimmed by the heading); rowboats for hire at lakes and the harbour; boats moored where you left them; boats seen by others online. |
| H7 | **Together (online)** — your horse, cart or boat seen by the others under you (who rides what goes with the move); **passengers**: up to 3 others board your cart or boat (G beside it → *Ride with …*), sit in it and travel with it; the driver steers, a passenger steps off with G. |
| H8 | **Checks and release** — the phone at a gallop and on the cart (streaming hitches, calls, triangles), a cart and three passengers online, diving to every wreck; the manual's chapter; release notes; tag amo3d-v0.68.0. |

## Rules kept
- Touch UI: no new buttons — mounting, hitching, boarding and the whistle fold into G (tap / hold) and the menu.
- Creatures drop no gold (2026-12-17): water creatures drop materials only.
- New places, wrecks or named things get `origin: "game"` and go through the canon check before any DB sync.
- Phone budget (PERF_BUDGET.md): wagons and riders on the roads are LOD'd like townsfolk; the open world streams ahead
  of a gallop without a hitch.

## Progress
- **H0** (2026-12-17, in progress): riding, boats and diving work (headless: mounted, ×2.4 → 16.8 m/s, boats board and
  step off). Fixed: a door or a journey while riding (or rowing) now leaves the horse or the boat where you were
  (maps.js `onLeave` → main.js `leaveMount`), and so does falling in the saddle — before, you stayed seated indoors.
  `__poc.mounts` for tests. Still to do: the gallop measured on the S8 (the phone was locked behind its PIN).
- **H1** (2026-12-17): horses in the rules (packages/rules horses.js: five breeds — Eldrin's bay, the Heartland cob,
  the Silver Coast palfrey, the Thalorian courser, the Scarlands destrier — eight coats, what each town sells, at most
  6 horses). A stable outside each town on flat ground beside a road coming in, clear of every place (src/game/stables.js):
  a six-stall barn on a stone footing, a fenced paddock, the town's horses in the stalls and loose, the stable master at
  the gate (G: bring your horse here, buy, ride another of yours, rename). The horse you ride takes its coat and its
  gallop (×2.1 … ×2.7). The yard is cleared of trees at run time (stream.js `addClearing`). New Ravenspire had no stable
  site (no road point in range) until its roads came, 2026-12-18. Still to do: riding in the places' own maps (H2 with the seat).

- **H2** (2026-12-17): riding better. A canter by default (×0.7 of the breed's gallop: ~9.8 m/s on Eldrin's bay);
  Sprint (or the Sprint skill's toggle) gallops (~14.5 m/s) on the horse's own wind — its breed's stamina in seconds,
  back at half speed; at nothing it is blown until a third is back. No Vigor in the saddle; a jump costs none and is never
  a roll. A blow throws you down beside the horse, and an attack or a cast puts you down first (dismount to fight). The
  horse refuses deep water and a cliff (slope over ~48°; a bridge's deck is fine). The whistle: standing still with
  nothing to use and the horse over 25 m away, G (or tap the prompt) whistles — it gallops to you, and from beyond
  200 m comes in from 45 m behind you, out of sight.
- **H3** (2026-12-17): the cart (src/game/cart.js). Bought at any stable (150 gold) or brought round there ("Have my cart
  brought here"): it waits outside the gate, hitched. A trailer on its shafts (the axle follows the hitch at 2.7 m), wheels
  turning with the ground covered, tilted with the land; with it the horse goes at 0.8×, turns wide, will not take
  ground steeper than ~24° and does not jump. G beside it: *Open the load* (a store of its own, stats.chestContents.cart,
  no limit), *Unhitch it here* / *Hitch your horse to it* (the horse within 14 m — whistle first). It stays where it was
  left (stats.flags.cart). The stables' fences and barn walls now stop you; the gate is the way in.
- **H4** (2026-12-17): townsfolk on the roads and the carters (src/game/roadfolk.js). Every town's road runs in to the
  Crossroads; on each, two merchants' covered wagons (a horse, a carter on the bench, a canvas hood) and a rider go
  back and forth by day (5:30–21:00), keeping to the right, pitched with the land. Where one is depends only on the
  game's clock, so nothing far is simulated: built within 300 m (one a frame), drawn within 340 m, animated within 130 m.
  *Hire a carter* at any stable master: to each other town with a stable, 1 gold per 100 m (10 at least); you sit on the
  bench beside the carter and the road goes by at 7 m/s (stable → road → the Crossroads → road → the other stable);
  G speaks to the carter: *Go on ahead* (skip to the end), *Let me down here*, *Drive on*. A door, a journey or a fall
  ends the ride.
- **H5** (2026-12-17): under water (src/game/underwater.js). Deep water (the sea, the harbour, Lake Aethera, any lake deep
  enough) fills in 100 m cells as you come near on or in it, the same each visit: kelp (seaweed, shells), oyster beds
  (shells, river pearls, the odd black pearl) or mussel beds in a lake, seams of sea-iron (an iron pickaxe), wrecks with
  a sunken chest (shells, a pearl, ingots, bottles; opened only diving), eels in their dens; in Lake Aethera's deepest
  water the great pike. Eels and the pike dart at a diver and bite (5 / 11), and die to your blows (3 / 8 hits): eel
  meat and skin, pike scales and maybe a pearl — never gold. Diving goes to the floor (14 m at most). Breath: 15 s,
  +2 s a Swimming level (time spent under, up to +30 s), +60 s for five minutes on a Water-Breathing potion (3 seaweed,
  a shell, a bottle). A breath bar while under; deeper is darker; a school of fish round you. New: Smelt Sea-Iron
  (3 → 2 iron ingots), Tan Eel Skin, Grilled Eel, the Black Pearl Ring.
- **H6** (2026-12-17): boats. The wind blows where the clock takes it (a storm harder, fog barely); the sailing boat's
  speed follows its point of sail — running 0.8, abeam 1.0, close-hauled 0.55, in irons (within ~40° of the wind's
  eye) 0.12 — and its sails swing out to leeward; a small vane over the screen shows the wind against your heading
  and the point of sail. Boatmen on the shore at Port Silver and Lake Aethera hire out a rowboat for the day (5 gold):
  it waits on the water beside them, and when you step ashore (or a door or a journey takes you) it goes back to them.
  The boats you own stay moored where you leave them (H0). Seen by others online: H7.
- **H7** (2026-12-17): together online. A rider's pose carries what they ride (`mt`: a horse with its coat and cart, a
  rowboat, the sailing boat, a carter's bench, a seat in another's) and the seat's height (`sd`); the server checks both
  (server/index.js cleanPose — restart the game server). Others draw the horse on the ground under them (its cart
  trailing as yours does), or the boat on the water, and seat them on it. **Passengers:** beside another's cart or boat,
  G — *Ride with …* takes one of its three seats (the cart's bed, the rowboat's thwarts, the sailing boat's deck); you
  are carried with it (net.js passengerStep, before your step) and G steps you off (a shore needed from a boat; if the
  ride goes away you are set down). Tested with `tools/netbot.mjs --ride cart|boat`: boarded, carried 18 m in 12 s, the
  driver received the passenger's seat.
- **H8** (2026-12-17): the manual's *Horses, carts and boats* chapter (tools/gen_manual.mjs), release notes
  (docs/release_notes/0.68.0.md), tagged amo3d-v0.68.0. Near the Crossroads with the travellers out: 95 calls, 16.5k
  triangles. **Still to do:** the gallop on the S8 (it was locked behind its PIN all day); a stable for New Ravenspire (done 2026-12-18: its roads to Graywatch and the Obsidian Gate, its stable by the east road).