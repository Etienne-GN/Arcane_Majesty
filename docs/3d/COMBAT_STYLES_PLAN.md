# Combat styles — plan (the user's idea, 2026-12-13)

> "A real swordfighter could discover and practise special swordfight combos with special effects, or learn them with a
> master, or just combine magic effects or casts with sword hits." Inspiration: the many sword schools of some fantasy
> worlds — ours are our own (in-world schools, through the canon check).

## Controls (unchanged)
- One active action per hand, as now. **Tap = a single hit**; consecutive hits make the weapon's basic chain — **kept as
  it is today** (the user, 2026-12-13: "keep today's"). Basic chains may be any coherent 3-hit combo.
- **Hold = charge the hit**: it lands harder (and costs more stamina). Same animation, the wind-up held.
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
- Every move has a cost, special actions too: a hit costs **stamina**, a charged hit more; an effect costs **mana** while
  it lasts; a cast its spell's mana; skills stamina or mana by their kind.
- **Stamina** (Vigor renamed — one pool for sprinting, hopping and fighting) depends on the player's stats: a
  stamina-focused build affords heavy (charged) steps.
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
3. Yes — Vigor becomes Stamina, one pool.
4. Soon: **0.65 Combat styles**, right after 0.64 Animations. It will need refinement once tried.

## Steps (draft)
1. Vigor → Stamina (one pool, from stats); the charged hit (hold); every move's cost.
2. The combo model: steps (attack / skill / effect / cast), costs, mastery caps; played from a hand's action slot.
3. The training session: the builder (phone-first step cards), try on a dummy, save + name, slots by mastery; training
   spots with trainers (weapon specialists by place), mastery raised with them at a cost.
4. Effects and casts in combos (mana); weapon pairs (both hands in one combo, pair bonuses).
5. Hidden combos: per-weapon secrets, the trainer's "feels natural" hint, practice counted in fights, the reveal; masters.
