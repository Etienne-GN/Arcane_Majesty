---
name: game-art-direction
description: The game art director's rules for Arcane Majesty (apps/amo3d) — what a place must look like and the logic of where everything goes (paths, water, buildings, farms, props, trees, light, spawns, animals, enemies, gathering spots, interiors), with a sheet per environment. Use BEFORE building, reworking or reviewing any place, interior, prop set, spawn point or layout, and to review one against the checklist.
---

# Game art direction — Arcane Majesty

Asked for by the user on 2026-12-27: "establish standards on visuals and logics of placements for everything … applied
everywhere in the game and will evolved for different environments". First place built to them: Eldrin's glade and tower
(docs/3d/places/GLADE_SHOWCASE.md). Terrain itself: skill world-geography. Bodies and animals: skill character-models.
When the user corrects something, the rule here changes the same day, with the date.

## What the user has decided (not up for debate)
- Soft, rounded shapes. A reference gives proportions, details and mood; never its facets, never its one exact view:
  a place must hold from every angle.
- Quality compared with WoW Classic; BotW is a reference for finish (light, air, grass), not a style to copy.
- Every visual effect has its own switch (Options › Graphics › Look) and Measure can time it.
- Phones first: 30 fps on purpose, judged in ms. Every water has a source and an outlet. No hard edge between grounds.
- Canon first: check the book and the graph before giving a place a purpose. A new NAMED thing goes to the canon check.

## The five questions (answer them in the place's plan before any code)
1. **Who lives here and what did they do this morning?** Every prop is a trace of the answer. No answer: no prop.
2. **What is the hero?** One landmark per place. It is the tallest, or the brightest, or the only warm thing. Nothing else competes.
3. **What does the player see first?** From the arrival point: the hero, a path that leads to it, one thing that moves.
4. **What is there to do, and is it where one would do it?**
5. **What does the story need?** List its stations, spawns, flags. They survive every rework.

## Composition
- Arrival frames the hero in the middle third, with something dark and near at the sides and air behind it.
- Three depths: near (grass, flowers, a prop), middle (the place), far (mountains, mist). A view lacking one is flat.
- **Reveal, do not display:** paths bend; the hero shows, hides and shows again closer. At each bend, a next thing to walk to.
- One warm colour in a cool place (lit windows, a fire), or the reverse. Saturated colours are for things you can use.
- Quiet between the busy: after each cluster, open ground at least as wide as the cluster.

## Paths and circulation
- A path goes where feet go: door to door, door to water, door to work. Everything used daily lies on a path; no path ends at nothing.
- Widths: road 2.7 m and more, daily path 1.6–2 m, trail 1 m. Kept clear 0.6 m either side. Branches leave at an easy angle, never square.
- The way from the arrival to the main door can be walked without thinking: no hop, no gate, no prop in it.
- Gateways: 1.6 m for a person, 3.2 m for a horse or a cart, with 3 m free on both sides.

## Work and home: what stands near what
| Thing | Stands | Never |
|---|---|---|
| Well | on a daily path, level paved ring, 5–25 m from what it serves | in a view of the hero, in a yard with dung |
| Kitchen garden | in the sun, fenced, near the kitchen door or the well | under trees |
| Henhouse | by the garden, its door to the yard, away from the wood's edge | beside the bed's window |
| Paddock | the largest flat piece, shade and trough on its edge, gate onto the cart way | on a slope |
| Shed, tools | between house and field: tools hang or lean where the work is done | scattered on the grass |
| Woodpile, block | under a roof's edge or a wall, chips on the ground, axe in the block | in the open field |
| Dock, boat | deep water at its end, open water to turn (3 boat lengths), a path to it | in a bay narrower than 12 m |
| Campfire | on bare ground, stones and seats round it, sheltered side | on a path, under branches |

## Props
- In **clusters of 3–7** with one big, two middle, the rest small; touching or leaning, turned a few degrees, never in a row or a grid.
- Everything rests on something and is sunk 2–5 cm. Heavy things have worn ground round them. Nothing floats, nothing flickers through another.
- Real sizes: table 0.75, seat 0.45, door 2.0–2.2, rail 0.9–1.1, step 0.17–0.25, bed 2.0 × 1.0 or 1.4.
- Edges worn and rounded. Hollow things are hollow, with what they hold below the rim.
- Collision follows the shape seen. What looks low enough to hop can be hopped.

## Nature
- A wood has an edge: big trees, then bushes, then ferns and tall grass, then grass. Never trunk to lawn.
- Trees by kind and need: willows, alders and reeds at water; oaks and birches on low ground; pines up the slopes. Crowns do not overlap.
- Rocks come from somewhere: below cliffs, in streams, breaking through slopes; big ones half buried, their small pieces round them.
- Flowers in drifts of one or two kinds, not sprinkled.
- Water: a shore changes along its length (beach, reeds, rocks, bank). A river enters and leaves a lake visibly.

**Open land between places** (`content/world/wildDress.js`, 2026-12-27)
- Never an empty plain nor one flat colour: within any view something stands up close by (stone, bush, fern), something at 30–60 m (outcrop, clump
  of trees, knoll) and something far. But in groups with bare room between, never sprinkled evenly.
- Each thing has its reason: rock shows where the ground breaks, thickets along a wood's edge, logs and ferns in the wood, walls in tended country.
- Nothing lies on a cliff (slope over 0.8); big stones are half sunk; a stone resting on another touches it.
- Each land its own things and trees; near a border the ruling land's only. A new biome gets its line in `LANDS`.
- Snow needs height (~104–128 m) or a winter land. A white summit low down looks wrong.

## Light and air
- Every lit thing has its cause (window, lantern, fire) and falls on something worth seeing. Shadow keeps its colour, never black.
- Light says where to go: a lantern at the door, at the bridge, at the end of the dock.
- Indoors: one key light, one small warm light per place where one sits or works, daylight from real windows. Four lights a floor at most.

## Spawns and life
- **Player:** level ground, 4 m clear, facing the next thing to do; never against a wall, never within 25 m of an enemy. Leaving a
  building: on its step, facing out. A return point stands on the path one would have come by.
- **Animals:** by hand, in a habitat, with a reason (deer at the wood's edge near water, rabbits by bushes, crows by the
  field, boar in the oaks). Never at random over the whole place. Livestock stays in its yard.
- **Enemies:** a home that can be read from afar (bones, scratched trees, a cave). Over 50 m from an arrival or a home, over 15 m from a road.
- **Gathering:** where the thing grows; each kind has its spot of 2–4, so the player learns the place. None on a path or in a yard.
- **Fast travel, signs:** beside the way in, seen from the path, never in the hero's view.

## Interiors
- The inside agrees with the outside: door on the same side, windows where they are seen from outside, the right number of floors. A
  room is the size of its shell: measure the building first, then draw the room; at most 1.2 times it, never of another shape
  (the user, 2026-12-27, on Eldrin's Tower: "the interior seems too big for the actual tower… it is coherence"). What does
  not fit goes into the building's other volumes (a cottage, a wing), where they stand outside. Only what is underground
  (a cellar, a cave) may be wide.
- One floor, one use, said by its largest piece. Zones along the walls, the middle left free: 1.2 m round everything used.
- The camera looks down from behind: nothing taller than 1.2 m in the middle; tall things against walls (they are cut away).
- Under about 9 m across: ladders through hatches, no stair (it would eat the room); each on its own side of the last. In a larger
  house the stairs stay on one side, one above another, and leave the floor whole.
- A small room is seen like a doll's house: the walls, posts and tall things on the camera's side hide with everything hung on them.
- What can be used is lit, stands alone, and looks like what it does.
- Lived in: a cup by the chair, a book left open, a cloak on a hook. Three such traces a room, not thirty.

## Budgets (High / Low, seen from the arrival)
Outdoors 1.2 M / 350 k triangles, 450 / 250 draws. Interior 150 k / 60 k triangles, 120 / 80 draws. Static things merged by material; no real
light without need; a repeated prop is instanced. A rework may not cost more than what it replaces without saying so.

## Environments (each adds to the rules above; a new one is written before its first place)
- **Green vale, homestead** (Eldrin's glade): cool misty greens, warm windows; moss, ferns, ivy; hand-made timber and pale stone; quiet, tended, one man's.
- *To write when their turn comes:* golden city (Thaloria), forest deep (Whisper-Wood), winter heights, ash and iron (the Scarlands),
  coast and harbour, old ruins, underground, Nythoria.

## Review checklist (a place is not done until each has a yes, looked at in the game)
- [ ] The five questions are answered in its plan. The story's list still works.
- [ ] Arrival picture: hero, path, something moving; three depths. Then eight pictures round the place at eye height: none empty, none cluttered.
- [ ] Walked: arrival to door, door to every station, every gate, with the game's own collision (`map.resolve`).
- [ ] No prop floating, buried, flickering, or without a reason. No random spawn. No path to nothing.
- [ ] Day, dusk, night, rain. High and Low. Numbers noted against the budget.
- [ ] Pictures taken with the player standing where the camera is (grass and small life follow the player).
