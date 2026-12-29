// What the weather does to you (2026-12-29, the user: "wet or cold or hot come with those"): rain soaks you, the sun, a fire
// and a dry wind dry you; being wet makes the cold bite. Mild on purpose: a reason to look for a fire or some shade.
// Two numbers, wet 0…1 and warm −1…1, kept with the save (stats.flags.comfort); the statuses follow from them.
import { WX } from '../engine/weatherNow.js';
export function createComfort({ stats, hud, player }) {
    const S = () => (stats.flags.comfort ??= { wet: 0, warm: 0 });
    let told = {}, gap = 0, soaked = false;
    const tell = (id, text) => { if (told[id] > 0) return; told[id] = 240; hud.message(text); };
    return {
        get wet() { return S().wet; }, get warm() { return S().warm; },
        /** The drying spell, a towel, a bed: dry at once. */
        dry() { S().wet = 0; delete player.state.buffs.wet; },
        /** Hours gone by at once (sleep, a journey): dry again, warm again. */
        pass(min) { const c = S(); c.wet *= Math.exp(-min / 70); c.warm *= Math.exp(-min / 40); },
        soak(k = 1) { S().wet = Math.max(S().wet, k); },
        /** s: { outdoor, roof, swimming, fire, hour } — once a frame, cheap. */
        update(dt, s) {
            const c = S(), p = player.state; for (const k in told) told[k] -= dt;
            const rain = s.outdoor && !s.roof ? WX.fall * (1 - WX.snow) : 0, snow = s.outdoor && !s.roof ? WX.fall * WX.snow : 0, feels = s.outdoor ? WX.feels : Math.max(15, Math.min(24, WX.feels + 8));
            if (s.swimming) c.wet = 1;
            else if (rain > 0.05 || snow > 0.05) c.wet = Math.min(rain > 0.05 ? 1 : 0.45, Math.max(c.wet, 0) + dt * (rain / 28 + snow / 120));
            else c.wet = Math.max(0, c.wet - dt * (s.fire ? 1 / 12 : 1 / 95 * Math.max(0.35, Math.min(2.2, (feels + 4) / 16)) * (1 + WX.wind * 0.05)));
            /* comfortable from 4 to 27 °C, wet through from 14 */
            const cold = Math.max(0, (4 + 10 * c.wet - feels) / 14), hot = s.outdoor && s.hour > 9 && s.hour < 18 ? Math.max(0, (feels - 29) / 10) * (1 - c.wet) : 0;
            const aim = s.fire ? Math.max(0, hot) : Math.max(-1, Math.min(1, hot - cold)); c.warm += (aim - c.warm) * Math.min(1, dt / (s.fire ? 6 : 30));
            if ((gap -= dt) > 0) return; gap = 0.5;
            if (c.wet > 0.4) player.addBuff('wet', 1e9); else if (soaked) delete player.state.buffs.wet; soaked = c.wet > 0.4;   /* (as long as he is wet: no countdown; another's spell keeps its own) */
            if (c.warm < -0.5) { player.addBuff('chilled', 1500); tell('cold', c.wet > 0.4 ? 'Wet and cold: a fire would dry you.' : 'The cold gets into you: a fire would help.'); }
            else if (c.warm > 0.5) { player.addBuff('overheated', 1500); tell('hot', 'The heat is heavy: find shade or water, or travel by night.'); }
        },
    };
}
