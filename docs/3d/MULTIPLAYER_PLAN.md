# 0.67 Multiplayer — plan (asked 2026-12-17)

From the roadmap: *from 6.1's presence and chat to playing together: shared creatures, loot, quests, parties (TODO §3).*
The user tests on phones (S25 Ultra, Note 10+, S8); Claude tests itself first (a node bot as the second player, one
headless Chrome at a time).

## What is there already (server/index.js 232 lines, src/game/net.js 218 lines)
- **Presence:** a room per map; moves ~12 a second (position, facing, speed, sprint, hop, cast, strike, dead), eased;
  nameplates; the hero's look and weapon; level. Up to 32 players; every message checked and rate-limited.
- **Chat** per map (Enter / MENU › Chat).
- **Shared creatures by zone:** each built place is a zone; its host (whoever has had it longest) runs its creatures and
  streams snapshots; others' hits go to the host; kill credit to everyone who hit (`enemy:credit`); creatures can hurt
  any player. Malphas and the animals shared; one sky (world clock and weather seed).
- **Servers:** Options › Online, a server list (players, ping); TLS by AMO3D_TLS_KEY / AMO3D_TLS_CERT.
- **Missing:** others are drawn with one weapon type and a generic strike — none of 0.64–0.66 (the 9-direction attacks,
  combos, charged blows, bows and arrows, the off hand, shields, armour items and their glow); no parties, no shared
  loot or quests, no trading; the server's look limit (4 kB) is too small for an armoured hero.

## Steps
| # | What |
|---|---|
| M0 | **Check what works today** with the game as it is (0.66.3): the server, the game in headless and a node bot (`tools/netbot.mjs`: joins, walks, fights, chats) — presence, chat, shared creatures in the open world and in places, hits, deaths. Fix what broke since 2026-11-26. |
| M1 | **Others drawn as they are:** the full look (armour, clothing, jewellery, cloaks, items' glow; the look limit raised, sent once and on change, not with moves); both hands (weapon models, shields, bows, off hand); the attacks as played (direction, light or charged, combo steps, skills), casts and their spells, arrows and thrown things seen flying, dodge, block, sprint, death and rising; an HP bar on the nameplate. Distance LODs so ten players cost little on a phone. |
| M2 | **Parties:** tap a player (or their name in the chat) → *Invite to party*, *Whisper*; up to 4; a party frame under the HUD (name, level, HP, where), the party's chat, members shown on the map and the compass even in another place; leave, kick, the leader passes on. Folded into the existing MENU and taps — no new buttons (touch UI rule). |
| M3 | **Fighting together:** a kill's XP for every party member near it (shared, with a small bonus), loot by a shared roll (Need / Greed / Pass), elites and bosses scaled to the players fighting them (HP), revive a fallen party member (hold beside them) before they respawn. |
| M4 | **Quests together:** kill and gather objectives count for every party member near who has the quest; *share a quest* with the party (offered, accepted); story moments (dialogue, cutscenes, chapters) stay each player's own — a member waits or watches; bounties shared. |
| M5 | **Trading:** a trade window between two players (items and gold both sides, both confirm), through the server so neither side can cheat the other's save by a dropped message. |
| M6 | **A server to play on (LAN):** kept running on your PC (a user service, like the dev server), a status page; the game's default server list pointing at it; what happens on a dropped connection (rejoin in place, the zone's creatures handed to another host). |
| M7 | **Checks and release:** two and three clients (the game + bots) in every kind of place (open world, town, a place with a boss, the Tear); phone performance with others near (calls, triangles); the manual's Online chapter; release notes; tag amo3d-v0.67.0. |

## Decided (the user, 2026-12-17)
1. **Loot: a shared roll.** A kill's drops are rolled among everyone who took part (the party, or strangers who fought it):
   each item shown to all with *Need*, *Greed* or *Pass* (a short timer; Need beats Greed, the highest roll wins; a
   piece nobody wants stays on the ground for anyone). (No gold: creatures drop none — the user, 2026-12-17.) Alone, nothing changes.
2. **Party size: 4.**
3. **Quests: objectives shared** — kill and gather steps count for every member near who has the quest; a quest can be
   offered to the party; dialogue, choices and story moments stay each player's own.
4. **The server: LAN now** (your PC, the dev server's machine), a public host decided in 0.75 Ready to share (renumbered 2026-12-17 and 2026-12-18). M6 is
   reduced to: the server as a service on your PC, rejoining after a dropped connection, a zone handed to another host.
5. **No duels** for now.

## Progress
- **M0 done (2026-12-17).** `tools/netbot.mjs` (`--hit`: strikes the nearest shared creature hard; `--bait`: walks up to one
  and stays) against the game headless online: presence (nameplate, "2 here"), chat, the world clock, shared creatures
  (the bot takes the zones the others have and gets ~10 snapshots a second of 5 zones), hits (19 blows → 19 kills on the
  host, 19 kill credits back), creatures hurting the other player (checked by the server: within 6 m, one blow per 0.4 s).
  Fixed: the game joined on its map but cleared everyone the server had just listed on its first frame (a "map change");
  the server pinned positions to ±2 km (the open world is ~8.4 km across) — now ±6 km, heights up to 2 km.
- **M1 done (2026-12-17).** Others drawn as they are: both hands as held (weapon models, shields, bows, glow — `hands`
  on join/update, checked by the server); the pose sent with each move in short keys, only what is on (strike with its
  hand, combo step and thrust, charged moves and skills `mv`, block, cast hand and incantation, roll, plunge, hurt and
  its side, limp, swim, landing, seated) and played on their model as on yours; arrows and bolts seen flying (harmless
  copies); an HP bar on the nameplate; a new look rebuilds the model, a weapon or level change does not; the look limit
  4 → 16 kB. LODs: past 60 m a remote is posed ~10 times a second and its nameplate hidden, past 160 m not drawn.
- **M2 done (2026-12-17).** Parties of 4, kept by the server (`party:invite/answer/leave/kick/lead`, the state to every
  member once a second: name, level, HP, map, place). Tap a player's nameplate → *Invite to party*, *Whisper*; the party
  frame top left (★ the leader, HP bar, distance or the map they are on) — tap a row: whisper, party chat, and for the
  leader *Make leader*, *Remove*; your own row: *Leave the party*. An invitation shows *Join* / *Decline* (declined after
  30 s). Chat: `/p text` to the party (green), `/w Name text` to whisper (pink). Party members on the minimap (a blue dot,
  on the rim when further) and the world map (named). The leader passes on when they leave; a party of one ends.
  UI in `src/game/netParty.js`; `netbot.mjs --invite` tests it.
- **M3 done (2026-12-17).** A shared creature's death: the zone's host rolls its drops once and tells the server who
  fought it; the takers are the fighters and their party members within 80 m (same map). XP: alone all of it, n
  takers 1/n + 25% each (two: 75%) — the kill counts for each taker's quests too. Drops: alone, on the ground for
  them; several, a Need / Greed / Pass roll (`src/game/netLoot.js`, 20 s, unanswered = pass; Need beats Greed, the higher
  d100 wins, the winner's drop lands where the creature fell, or in their satchel if they are elsewhere; nobody: lost).
  Elites and bosses fought by several take 1/(1 + 0.6·(n−1)) of each blow. A fallen party member lies on the ground;
  stand beside them 3 s and they rise with half their health (the server checks the party and the distance); while a
  member is near, the fallen wait 25 s before waking at their place of rest. The server no longer believes a blow
  from further than 90 m. **Gold:** creatures never drop gold (the user, 2026-12-17: "I never saw anyone killing a wolf and getting gold out of it — if he gets the fur and sells it, OK"); the old `goldDrop` fields were removed from the rules. Gold comes from selling, quests, bounties and trading.
  `AMO3D_DEBUG=1 node server/index.js` logs each kill and its takers; `netbot.mjs --die S` tests the rising.
- **M4 done (2026-12-17).** Kill objectives (and bounties) count for every taker of a kill (M3's credit fires each
  one's quest hook). A gather or a pickup is passed to the party members within 80 m on the same map, who advance
  their own *gather* / *collect* steps with it — no item changes hands (no quest uses those steps yet; ready for them).
  The journal (J) shows *share with my party* under an active side quest while in a party; the others get *Accept* /
  *Decline* (not offered to anyone who already has or did it; the main road is never shared — story moments stay each
  player's own). `netbot.mjs --share QUEST` tests it.
- **M5 done (2026-12-17).** Trading: *Trade* in a player's nameplate menu (or a party row, within 20 m) → they get
  *Trade* / *Decline* → a window on both sides (`src/game/netTrade.js`): your satchel to tap from, what you give (tap to
  take back), gold, what they give; *Accept* on both (any change takes the acceptances back). Then each game checks it
  still has its side and room for the other's, sets its side aside and says so; only when both have does the server
  hand each the other's side (and the game saves). A failure, a cancel or a drop before that gives each side back what
  it set aside; goods sent to someone who drops before receiving them wait under their name until they join again.
  (Known edge, LAN: a game that loses its connection in the instant between both being ready and the goods arriving
  gets its own side back as well as, on rejoining, theirs.) The game's controls pause while the window is open.
- **M6 done (2026-12-17).** The game server as a user service on your PC (`apps/amo3d/server/amo3d-server.service`,
  installed in ~/.config/systemd/user, not at boot: `systemctl --user start amo3d-server`; `/status` on :3003).
  Options → Online: *Find servers on this network* asks 192.168.0.*, 192.168.1.* and 10.0.0.* for a game server and
  adds what answers (it found your PC). In the phone app a bare address means plain http (the app allows a LAN server;
  it used to turn into https and fail). A dropped connection: the game reconnects on its own and joins again; a party
  member who drops keeps their place a minute (shown *away*, the lead passes to someone still there) and is put back on
  joining under the same name; a trade is undone. Zone hand-off when a host leaves: the next player who has the zone
  becomes its host (as since 6.3); their copies already follow the last snapshots, so the creatures carry on.
- **M7 (2026-12-17).** Checks: the game and up to three bots in the open world (Eldoria's places and the town
  zones) and in Nythoria (presence, the shared zone); on a phone-sized screen (915×412, touch) three others cost +6 draws
  and ~1k triangles; the party frame moved under the HUD's bars on the phone (the chat follows below it) and the loot
  roll to the top middle, clear of the buttons. The manual's *Playing together (online)* chapter (tools/gen_manual.mjs);
  release notes 0.67.0.
