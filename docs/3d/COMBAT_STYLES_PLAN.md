# Combat styles — plan (the user's idea, 2026-12-13)

> "A real swordfighter could discover and practise special swordfight combos with special effects, or learn them with a
> master, or just combine magic effects or casts with sword hits." Inspiration: the many sword schools of some fantasy
> worlds — ours are our own (in-world schools, through the canon check).

## Controls (unchanged)
- One active action per hand, as now. **Tap = a single hit.** Consecutive hits make the basic chain:
  **↙ (top right → down left), → (left → right), ↓ (top → down)**.
- **Hold = charge the hit**: it lands harder (and costs more stamina). Same animation, the wind-up held.
- The 4 actions of a hand: a saved **combo** can be mapped to one, like a spell.

## The pieces (already built in 0.64)
- 9 directional attacks for every weapon family, either hand, plus fist punches and backhands (`strikes.js`).
- A step forward (lunge) on any attack; power steps (wind-up held); combos as step lists (`COMBOS`, `comboAt`).

## Training sessions — building a combo
- The player starts a training session and builds a combo from steps:
  - an **attack**: one of the 9 directions, light or **charged** (with or without a step forward), either hand (two
    weapons: both hands may take part);
  - a **skill** the player has learned;
  - an **effect** (ice, fire, poison, earth ward…): from that step on it is **in for the rest of the combo**, draining mana;
  - a **cast** (a spell): its own mana.
- **Try it**: the hero performs it there (on a dummy). **Save it** with a short name.
- **Mastery** of the weapon gives: more moves per combo, more stamina to spend in one, more combo slots (unlockable).

## Costs
- A hit costs **stamina**; a charged hit more. An effect costs **mana** while it lasts; a cast its spell's mana.
- Skills cost stamina or mana by their kind. A stamina-focused build can afford heavy (charged) steps.
- Applies to every class and weapon: a dagger with defensive magic or poison, a shield with an earth ward, fire on the
  blade against ice, the "Grey" style (sword + wand)…

## Hidden combos
- Each weapon has **secret combos**. Building one by chance unlocks nothing outright: a notification says it **feels
  natural — you should practise it**.
- It must then be **used in real fights** to practise it. While practising: no extra damage, no better flow, and its
  coming effect is **unknown**.
- Practised enough, it reveals its **special effect**: confusion, paralysis, knocked out for a few seconds…
- They can also be **learned from a master**.

## Open questions (for the user)
1. The training session: anywhere (menu + a summoned dummy), or at training spots (Citadel yard, homestead, masters)?
2. The ↙ → ↓ basic chain: every weapon, or swords (and blades) only? (Today the 3rd blow is each weapon's finisher;
   fists would keep cross → hook → uppercut.)
3. Vigor → **Stamina**: one pool for sprinting, hopping and fighting?
4. Roadmap: its own milestone after 0.68 Menus ("Combat styles")? The basic chain and the charged hit could come in 0.64.

## Steps (draft)
1. Basic chain ↙ → ↓ and the charged hit (hold), stamina costs.
2. The combo model: steps (attack / skill / effect / cast), costs, mastery caps; played from a hand's action slot.
3. The training session: the builder (phone-first step cards), try on a dummy, save + name, slots by mastery.
4. Effects and casts in combos (mana); weapon pairs (both hands in one combo, pair bonuses).
5. Hidden combos: per-weapon secrets, the "feels natural" hint, practice counters in fights, the reveal; masters.
