// Movement rules (W1): Vigor, sprint speed, hop landing, hoppable decorations.
// Pure — tools/test_movement.mjs. Player and GameScene consume it.

export const MOVE = {
    SPRINT_MULT: 1.6,       // running (Shift / the stick past its ring): free since 2026-12-13
    FAST_MULT: 1.9,         // the Sprint skill (the class slot, a toggle): a bit faster than running, and it drains Vigor
    SPRINT_DRAIN_PER_S: 20,
    VIGOR_REGEN_PER_S: 25,
    VIGOR_REGEN_DELAY_MS: 800,
    WINDED_RESUME: 30,      // a winded player sprints again once Vigor is back to this
    HOP_COST: 25,
    HOP_MS: 450,
    HOP_IFRAME_MS: 250,     // the dodge: invulnerable for the start of the hop
    HOP_MAX_DIST: 64,       // two tiles
    HOP_LIFT: 10,           // px the sprite rises at the top of the arc
};

/* Vigor's size: from Agility and Stamina (the user, 2026-12-13 — combos spend it too); 100 at the start (AGI ≤ 10, STA ≤ 5) */
export const vigorMax = (agility, stamina = 0) => 100 + 2 * Math.max(0, (agility ?? 0) - 10) + 2 * Math.max(0, (stamina ?? 0) - 5);

// s: { vigor, maxVigor, vigorWinded, _vigorIdleMs }. Only the Sprint skill spends (the user, 2026-12-13: running is
// free); winded, the Sprint is just a run, and Vigor keeps recovering.
export function tickVigor(s, dtMs, sprinting) {
    const spending = sprinting && canSprint(s);
    if (spending) {
        s.vigor = Math.max(0, s.vigor - MOVE.SPRINT_DRAIN_PER_S * dtMs / 1000);
        s._vigorIdleMs = 0;
        if (s.vigor <= 0) s.vigorWinded = true;
        return;
    }
    s._vigorIdleMs = (s._vigorIdleMs ?? 0) + dtMs;
    const regenMs = Math.min(dtMs, s._vigorIdleMs - MOVE.VIGOR_REGEN_DELAY_MS);
    if (regenMs > 0) s.vigor = Math.min(s.maxVigor, s.vigor + MOVE.VIGOR_REGEN_PER_S * regenMs / 1000);
    if (s.vigorWinded && s.vigor >= MOVE.WINDED_RESUME) s.vigorWinded = false;
}

export const canSprint = s => !s.vigorWinded && s.vigor > 0;

export function spendHop(s) {
    if (s.vigor < MOVE.HOP_COST) return false;
    s.vigor -= MOVE.HOP_COST;
    s._vigorIdleMs = 0;
    if (s.vigor <= 0) s.vigorWinded = true;
    return true;
}

/* (0.65 Combat styles, the user 2026-12-13: "every move has a cost") a blow's Vigor: a tap HIT_COST, a charged blow up to
   CHARGE_COST more, by the weapon's weight (two-handed ×1.5, a dagger or bare hands ×0.7); winded you still swing —
   slower (WINDED_SWING) and weaker (WINDED_HIT) */
export const BLOW = { HIT_COST: 5, CHARGE_COST: 10, CHARGE_S: 0.9, CHARGE_DMG: 0.9, CHARGE_REACH: 0.45, WINDED_SWING: 1.4, WINDED_HIT: 0.7 };
const LIGHT = new Set(['dagger', 'fists', 'wand']);
export const blowCost = (type, charge = 0, twoHanded = false) =>
    (BLOW.HIT_COST + BLOW.CHARGE_COST * Math.min(1, Math.max(0, charge))) * (twoHanded ? 1.5 : LIGHT.has(type) ? 0.7 : 1);
/* spends a blow's Vigor; false if winded (the blow lands weaker) — what is left is spent */
export function spendBlow(s, cost) {
    s._vigorIdleMs = 0;
    if (s.vigorWinded || s.vigor <= 0) return false;
    s.vigor = Math.max(0, s.vigor - cost * (s.gear?.().vigorMult ?? 1));   // (0.66: armour you are not trained in costs Vigor)
    if (s.vigor <= 0) s.vigorWinded = true;
    return true;
}

/* pace: false (walk), true (run) or 'fast' (the Sprint skill) */
export function moveSpeed(base, fatigue, statusMult, pace) {
    return Math.floor(base * (1 - fatigue * 0.75) * statusMult * (pace === 'fast' ? MOVE.FAST_MULT : pace ? MOVE.SPRINT_MULT : 1));
}

// Longest hop (in 16 px steps, up to maxDist) whose landing is open and whose
// path crosses only open or hoppable ground. 0 = hop in place.
// blockedAt(x, y) → 'wall' | 'hop' | null for the player's feet at (x, y).
export function hopLanding(from, dir, blockedAt, maxDist = MOVE.HOP_MAX_DIST) {
    const len = Math.hypot(dir?.x ?? 0, dir?.y ?? 0);
    if (!len) return 0;
    const ux = dir.x / len, uy = dir.y / len;
    for (let d = maxDist; d >= 16; d -= 16) {
        if (blockedAt(from.x + ux * d, from.y + uy * d) !== null) continue;
        let clear = true;
        for (let s = 8; s < d; s += 8) {
            if (blockedAt(from.x + ux * s, from.y + uy * s) === 'wall') { clear = false; break; }
        }
        if (clear) return d;
    }
    return 0;
}

// Low things a hop clears. Tall fences (iron), big stumps and barrels stay walls.
export const HOPPABLE_NAME = /^(fence_wood_|wood_post_fence|log_|stump_small|rock_small|small_stone_nub|crate_|market_crate_)/;

export function isHoppableDecoration(placement, entry, hopCells = null) {
    if (typeof placement.hoppable === 'boolean') return placement.hoppable;
    if (entry?.hoppable === true) return true;
    if (hopCells?.has(`${placement.x},${placement.y}`)) return true;
    return HOPPABLE_NAME.test(placement.name ?? '');
}
