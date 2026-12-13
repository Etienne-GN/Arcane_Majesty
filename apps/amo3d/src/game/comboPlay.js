// Playing a saved combo (0.65 Combat styles — the user, 2026-12-13: "one step per press, the timing in the player's
// hands"). A hand's action 'combo:<id>': each press plays the next step —
//   an attack: the library's cut for the weapon (strikes.js), light or charged, with or without a step forward; Vigor;
//   a skill: as the hand would use it;
//   an effect: on from now to the end of the combo, its mana each second, its status on every blow;
//   a cast: the spell, its own mana.
// A press while the last step still plays is kept a moment (tap-tap-tap). Too long between presses (DROP_S), a blow
// taken, or the last step done: the combo ends, the effects with it.
import { combos as CB, movementRules as MR, weapons as weaponRules } from '@rules';
import { attackDir, ATTACKS, attackFor, STEP_S, POWER_S } from '../content/models/strikes.js';

const DROP_S = 2.5, BUFFER_S = 0.4, END_S = 0.5;
const { WEAPON_TYPES } = weaponRules;

export function createComboPlay({ stats, player, skills, hud, hands }) {
    let run = null, idle = 0, queued = null, lastHp = null, endT = 0, demo = null;   /* demo: { combo, gap } — Try it (the training page) */
    const stop = why => { if (run?.effects.size && why) hud.message(why); run = null; queued = null; };

    // A whole run that landed a blow on a foe: practice for a secret combo found at a trainer's (step 6)
    function finish(r) {
        if (r.counted || !r.landed || r.id === '__try') return; r.counted = true;
        const c = CB.comboById(stats, r.id), hid = c && CB.hiddenOf(c), h = hid && stats.hiddenCombos?.[hid];
        if (!h || h.revealed) return;
        if (CB.practise(stats, c)) hud.banner(`${c.name} feels like yours now — a trainer can tell you what it does`);
        else if (h.practice < CB.PRACTICE_NEEDED) hud.message(`${c.name} — practised ${h.practice} / ${CB.PRACTICE_NEEDED}`);
    }

    function play(side, idOrCombo) {
        const c = typeof idOrCombo === 'string' ? CB.comboById(stats, idOrCombo) : idOrCombo; if (!c) return false;
        const id = c.id ?? '__try';
        if (!run || run.id !== id || run.done) { if (run?.done) finish(run); run = { ...CB.startRun({ ...c, id }), side, pair: CB.PAIRS[CB.pairOf(hands.handType('R'), hands.handType('L'))] ?? null, prev: null }; }   /* (step 7) both weapons in hand: the pair's bonus */
        idle = 0;
        const s = CB.nextStep(run); if (!s) return false;
        const other = side === 'R' ? 'L' : 'R', pb = CB.pairBonus(run.pair, run.prev, s); run.prev = s;
        if (s.kind === 'attack') {
            const hand = s.hand === 'L' ? other : side, type = hands.handType(hand) ?? 'fists';
            let aid = attackDir(type, s.dir); if (!ATTACKS[aid]) aid = attackFor(type, 1);
            const two = WEAPON_TYPES[type]?.hands === 2;
            const weak = !MR.spendBlow(stats, (MR.blowCost(type, s.charged ? 1 : 0, two) + (s.lunge ? 2 : 0)) * pb.vigor);
            const r = run, last = c.steps.findLastIndex(x => x.kind === 'attack') === r.i - 1, hid = last ? CB.hiddenEffect(stats, c) : null;   /* a revealed secret: its effect on the last blow */
            player.comboBlow({ aid, hand, dur: s.charged ? POWER_S : STEP_S, lunge: !!s.lunge, charge: s.charged ? 1 : 0, weak, effects: [...run.effects], type, mult: 1 + pb.dmg,
                status: hid ? { id: hid.status, ms: hid.ms } : null, onHit: () => { r.landed = true; } });
        } else if (s.kind === 'skill') skills.useId(s.id, hands.handType(side), side);
        else if (s.kind === 'effect') {
            const e = CB.EFFECTS[s.id];
            if (!e || (stats.mana ?? 0) < e.manaPerS) { run.effects.delete(s.id); hud.message('Not enough mana'); }
            else { hud.floater(player.state.pos.clone().setY(player.state.pos.y + 2.2), e.label, `#${e.colour.toString(16).padStart(6, '0')}`); player.playMove('flourish', 0.4, side); }
        } else if (s.kind === 'cast') { const m0 = stats.mana; player.castNow(s.id, side); if (pb.mana < 1 && stats.mana < m0) stats.mana += (m0 - stats.mana) * (1 - pb.mana); }   /* the Grey: a quarter back */
        hud.message(`${c.name} — ${run.i} / ${c.steps.length}${run.effects.size ? ' · ' + [...run.effects].map(e => CB.EFFECTS[e]?.label).join(', ') : ''}`);
        if (run.done) endT = END_S + (s.kind === 'attack' ? (s.charged ? POWER_S : STEP_S) : 0.4);
        return true;
    }

    return {
        get run() { return run; },
        press(side, id) { if (player.busy) queued = { side, id, t: BUFFER_S }; else play(side, id); },
        /* Try it: every step in turn, each when the last is done */
        demo(combo) { stop(null); demo = { combo: JSON.parse(JSON.stringify({ ...combo, id: '__try' })), gap: 0.5, left: combo.steps.length }; },
        update(dt) {
            if (demo && !player.busy && (demo.gap -= dt) <= 0) { play('R', demo.combo); demo.gap = 0.15; if (--demo.left <= 0) demo = null; }
            const hp = stats.health;
            if (run && lastHp != null && hp < lastHp) stop('The combo is broken');   // a blow taken
            lastHp = hp;
            if (queued && (queued.t -= dt) <= 0) queued = null;
            if (queued && !player.busy) { const q = queued; queued = null; play(q.side, q.id); }
            if (!run) return;
            if (run.effects.size) {   // the effects drain mana while they are on
                let per = 0; for (const e of run.effects) per += (CB.EFFECTS[e]?.manaPerS ?? 0) * (run.pair?.mana ?? 1);
                stats.mana = Math.max(0, (stats.mana ?? 0) - per * dt);
                if (stats.mana <= 0) { run.effects.clear(); hud.message('Out of mana — the effect fades'); }
            }
            if (run.done) { if ((endT -= dt) <= 0) { finish(run); stop(null); } }
            else if ((idle += dt) > DROP_S) stop('The combo is dropped');
        },
        stop,
    };
}
