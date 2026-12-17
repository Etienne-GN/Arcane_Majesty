# Sculptor: dress and edit — plan (TODO §15, asked 2026-12-16, started 2026-12-17)

The user: pick a model, equip items on it, then choose among its equipped items which to edit, a menu per equipped
item shown or hidden as it is put on or taken off; the archetypes become roles that can be added, removed and edited,
each piece of their equipment editable; today's single-item editing stays; the Workshop syncs everything both ways,
and models new on the PC reach the phone without a new APK.

## What is there already
- The **Outfit** tab (src/sculptor/dressTab.js, the Forge's panels): a hero (cast file) or a person of the game dressed
  part by part, saved into their file.
- Every **garment** worn on a v2 body is its own shell in the Sculptor (base.js setKeepGarments), with its own layer
  `garment_<slot>_<id>` — the point editor picks the shell whose layer it edits (main.js bodyMesh).
- Every **rigid piece** (`piece_<slot>_<id>`) and **weapon** (`weapon_<type>[_<model>]`) is a subject of its own,
  shaped alone, replayed by the game wherever it is worn.
- The **archetypes** (content/models/archetypes.js) are looks in code: the Forge's starting points, the villagers' roles,
  the Library's Looks.

## Steps
| # | What |
|---|---|
| D1 | **Items in the Outfit tab**: every item of the game that shows on a body (armour bases by model and tier, named pieces, clothing, weapons, Uniques, jewellery, cloaks, the hand-made items) — Find, a category, a tier; a tap puts it on as the game would (its part, its colours, its glow; the side asked for; the clothing kept under armour). |
| D2 | **Worn**: the list of what is on the model, each with *Edit* and *Take off*. Edit a garment: the editor opens on that garment where it is worn (the dressed model on stage). Edit a rigid piece or a weapon: its own subject opens, with *Back to the outfit* (the outfit kept). |
| D3 | **Any model dressable**: the base bodies, the body types, the looks, the cast, the people, the roles. Saved into its file (cast, person, role), or as a new character, or as a new role. |
| D4 | **Roles**: the archetypes as data (content/roles/<id>.json over archetypes.js: added, changed, removed), `/api/roles`; each a subject (Library: People › Roles); add, rename, delete, dress, save. The villagers and the Forge follow. |
| D5 | **Sync**: the roles in the Workshop's sync (both ways, as cast and people); the Workshop loading the Sculptor's code from the PC when it is reachable (its own copy otherwise), so new models reach the phone without a new APK. |
| D6 | Checks (headless at phone size), the manual, release (game + Workshop). |

## Progress
All six done on 2026-12-17 (released in 0.66.3):
- **D1** src/sculptor/dressItems.js (catalogue, equip, takeOff, worn) + dressTab.js *Put on*; look.js handSpec keeps a
  weapon's model and glow.
- **D2** *Worn*: Edit a garment → the editor on `garment_<slot>_<id>` where it is worn (the dressed look kept across the
  editor's reload to its work version: sessionStorage `sculptor.dressEdit`); a piece or weapon → its own subject, *Back to
  the outfit* (`sculptor.outfit`).
- **D3** a model subject starts bare; *Save as a new character* keeps the items (checked: the cast file holds them).
- **D4** content/roles/<id>.json (`/api/roles`, history kept): `{ id, label, lore, look }` dresses, renames or adds;
  `{ id, hidden: true }` takes a built-in role away (not the civilian: everyone's fallback). Subjects `role_<id>`
  (Library: Roles); Save, *Save as a new role*, *Take this role away* / *Delete this role*.
- **D5** roles in /api/wsync and the app's store and overlay; the app opens `<PC>/sculptor.html?ws=live` after a clean quick
  sync (capacitor allowNavigation for LAN hosts); *Live from the PC* in the Sync panel; the live page's menu goes back
  to the app's copy (`https://localhost/?live=off`).
- **D6** headless checks at 1280×800 and 412×900 (touch); builds of the game and the Workshop.
Also fixed on the way: the Mirror switch and the twin line before a mirrored add/fuse (pointEditor), Legs/Feet apart,
weapons framed when opened straight into the editor.
