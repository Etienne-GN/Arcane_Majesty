// Trades (0.63): experience into the 12 trades (rules: tradeSkills.js), a banner when one rises a level.
import { tradeSkills as T } from '@rules';

export function tradeGain(stats, hud, trade, xp) {
    const up = T.gainXp(stats, trade, xp);
    if (up) hud.banner(`${T.TRADES[trade].label} — level ${up}`);
    return up;
}
export const tradeLevel = (stats, trade) => T.tradeLevel(stats, trade);
export { T as tradeRules };
