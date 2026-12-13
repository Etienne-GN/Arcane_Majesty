# Combat styles — plan (the user's idea, 2026-12-13)

> "A real swordfighter could discover and practise special swordfight combos with special effects, or learn them with a
> master, or just combine magic effects or casts with sword hits." Inspiration: the many sword schools of some fantasy
> worlds — ours are our own (in-world schools, through the canon check).

## Controls (unchanged)
- One active action per hand, as now. **Tap = a single hit**; consecutive hits make the weapon's basic chain — **kept as
  it is today** (the user, 2026-12-13: "keep today's"). Basic chains may be any coherent 3-hit combo.
- **Hold = charge the hit**: it lands harder (and costs more Vigor). Same animation, the wind-up held.
- The 4 actions of a hand: a saved **combo** can be mapped to one, like a spell.

## The pieces (already built in 0.64)
- 9 directional attacks for every weapon family, either hand, plus fist punches and backhands (`strikes.js`).
- A step forward (lunge) on any attack; power steps (wind-up held); combos as step lists (`COMBOS`, `comboAt`).

## Training sessions — building a combo
- **Anywhere**: the player can start a training session and build (map) combos from steps:
  - an **attack**: one of the 9 directions, light or **charged** (with or without a step forward), either hand (two
    weapons: both hands may take part);
  - a **skill** the player has learned;
  - an **effect** (ice, fire, poison, earth ward…) — **a step of its own**: from that step on it is in for the rest of
    the combo, draining mana;
  - a **cast** (a spell): its own mana.
- **Try it**: the hero performs it (on a dummy). **Save it** with a short name. Map it to one of a hand's 4 actions.
- **Training spots** give a bonus, and have **weapon specialists** (trainers): different weapons in different places,
  different people and ways to fight.
- **Mastery rises with a trainer**, at some cost (not always all of it): combo **slots**, **moves** per combo.

## Costs
- Every move has a cost, special actions too: a hit costs **Vigor**, a charged hit more; an effect costs **mana** while
  it lasts; a cast its spell's mana; skills Vigor or mana by their kind.
- **Vigor stays Vigor** (the user, 2026-12-13): the same pool as for sprinting and hopping, its size from **Agility and Stamina**;
  combos spend it. The **Stamina** attribute stays as it is (max health).
- Applies to every class and weapon: a dagger with defensive magic or poison, a shield with an earth ward, fire on the
  blade against ice, the "Grey" style (sword + wand)…

## Hidden combos
- Each weapon has **secret combos**. They are **discovered only at a training spot, with a trainer**: when the combo
  you map matches one, the trainer tells you it looks like it **feels natural — you should practise it**.
- It must then be **used in real fights**; practice is counted (quantified). While practising: no extra damage, no
  better flow, and its coming effect is **unknown**.
- Practised enough, **the trainer reveals its special effect**: confusion, paralysis, knocked out for a few seconds…
- Masters can also teach them outright.

## Answers (the user, 2026-12-13)
1. Map combos anywhere; discover hidden ones only at a training spot with a trainer; trainers reveal effects after practice.
2. Keep today's basic chains.
3. Vigor stays Vigor (same pool, same use, sized by Agility and Stamina); combos consume it. The Stamina attribute is unchanged.
5. A mapped combo plays **one step per press** (timing in the player's hands).
6. Training with a trainer costs **gold and in-game time**; the price depends on your **relationship** with the trainer —
   doing their quests earns discounts.
4. Soon: **0.65 Combat styles**, right after 0.64 Animations. It will need refinement once tried.

## Steps
1. [x] Every move's Vigor cost; the charged hit (hold: the wind-up held and trembling, harder, more reach, more Vigor).
   Done 2026-12-13: a tap 5 Vigor, a full charge 15 (two-handed ×1.5, dagger/fists/wand ×0.7; movementRules BLOW); held
   0.15 s before it counts, full in 0.9 s, up to +90% damage, +0.45 m reach, a bigger shove; the finisher half a charge;
   physical skills about 0.6 of a charge (refused when out of breath); winded, a blow still goes — slower, weaker.
2. [x] The combo model in the rules (tested — packages/rules/src/systems/combos.js; saved as stats.combos and
   stats.comboTraining; a hand's action 'combo:<id>'): steps (attack / skill / effect / cast), costs, mastery caps; saved in the save;
   mapped to one of a hand's 4 actions.
3. [x] Playing a combo in a fight (game/comboPlay.js; dropped after 2.5 s without a press): one step per press, costs paid per step, an effect on for the rest of it, casts fired,
   broken by a hit.
4. [x] The training session (game/comboBook.js — a Combos page in the book of Skills, N): the saved combos for the
   weapon in hand (Edit, Right/Left hand, Delete) and the builder — a name, step cards (tap one to take it out), Charged /
   Step forward / Other hand, a 3×3 pad of directions, chips for skills, effects and casts, the cost, Try it (plays every
   step in turn, the book closed) and Save.
5. [x] Trainers (a resident's `trains: { weapon: highest level }` — the Smith: mace, axe, greatsword; the Sergeant: sword,
   shield, spear, dagger, fists; the Priest: staff, wand): "Train combos…" beside their lesson raises the weapon's training
   by one (more combos, more steps) for gold (40 + 45 a level) and in-game time (1 h + ½ h a level); each of their quests
   done takes 15% off (45% at most). The Combos page names who trains the weapon in hand.
   (A training spot's bonus comes with step 6: hidden combos are found only there, beside a trainer.)
6. [x] Hidden combos (combos.js HIDDEN — ten, a secret or two a weapon: a run of blows, direction and charged, in order;
   effects, casts and skills between them don't count): built (saved or tried) within 8 m of a trainer of the weapon at
   work, the trainer says it "feels natural — practise it"; each whole run that lands a blow on a foe counts (12); the
   Combos page shows the practice, then "ask a trainer"; the trainer's "Ask about <your name>" reveals its old name and
   effect — confused, paralysed or knocked out (3–4.5 s, statuses.js: each stops the foe, by its length and tint) — on the
   combo's last blow from then on. (Confusion stops the foe like the others: a wandering, mistaken foe would need each
   creature's AI — later, if wanted.)
7. [x] Weapon pairs (combos.js PAIRS; a combo's blows already take either hand — "Other hand"): with both weapons in
   hand — Twin Fangs (two daggers: a blow from the other hand than the last +20%, a quarter less Vigor), Twin Blades (two
   swords: +15%, less Vigor), the Grey (sword + wand: casts and effects a quarter less mana, the blow after a cast +25%).
   The Combos page names the pair held; the cost shown counts it.
8. [x] Self-test (headless, 2026-12-13): a tap 5 Vigor, a full charge 15; a 3-step combo with fire kept on; the Combos
   page at phone size (build, save, a hand, Try it); a session with the Sergeant (40 gold, an hour, sword 1); a secret
   practised 10 → 12, revealed, then its last blow knocks out a real feral boar; Twin Blades 22 → 25 damage and 15 → 13.5
   Vigor on alternate hands; combos, training and secrets survive a save and reload.
   Balance as it stands: 100 Vigor ≈ 20 taps or 6–7 charged blows; regen waits 0.8 s after a blow (25/s), so a combo pays
   in full and the bar is back ~4 s after you stop; a blow taken breaks the combo (the effects end); training 40 gold
   (level 1) to 445 (level 10). Ready for the user's play — numbers to tune from the phone.

## Release notes — 0.65 Combat styles
- **Blows cost Vigor** — a tap 5, a held hit (the wind-up held, trembling) up to 15 and harder, farther; winded, slower and weaker.
- **Combos**: build them in the book of Skills (N → Combos) from the 9 directions (light, charged, a step forward, either
  hand), your skills, effects (fire, ice, storm, poison, earth ward — on to the end, draining mana) and casts; Try it,
  Save with a name, put it on a hand; one step per press, dropped after 2.5 s or a blow taken.
- **Trainers** — the Smith, the Sergeant, the Priest: "Train combos…" for gold and an hour or more; their quests make it cheaper.
- **Secret combos** — built beside a trainer, one may "feel natural": practise it in fights, then ask what it does
  (confusion, paralysis, a knockout on its last blow).
- **Weapon pairs** — Twin Fangs, Twin Blades, the Grey (sword + wand).
