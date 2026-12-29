// The weather as it is this moment, easing from one hour's to the next (2026-12-29): the sky, the clouds, the rain and
// snow, the wind in the grass and the sound all read these numbers, so a shower builds, passes and clears together.
// The numbers come from the climate (packages/rules systems/climate.js); a weather forced by name (the editor, a scene,
// the high road's view) has its own in FORCED.
export const WX = { id: null, grey: 0, fall: 0, snow: 0, storm: 0, fog: 0, dust: 0, cloud: 0.3, wind: 3, temp: 14, feels: 14 };
const FORCED = {
    clear: { grey: 0, fall: 0, cloud: 0.35, wind: 3 }, cloudy: { grey: 0.42, fall: 0, cloud: 0.85, wind: 4 }, fog: { grey: 0.4, fall: 0, fog: 1, cloud: 0.6, wind: 1 },
    rain: { grey: 0.6, fall: 0.6, cloud: 0.9, wind: 6 }, storm: { grey: 0.85, fall: 1, storm: 1, cloud: 1, wind: 12 },
    snow: { grey: 0.5, fall: 0.75, snow: 1, cloud: 0.9, wind: 3, temp: -4, feels: -6 }, snowstorm: { grey: 0.85, fall: 1, snow: 1, cloud: 1, wind: 13, temp: -10, feels: -18 },
    sandstorm: { grey: 0, fall: 0, dust: 1, cloud: 0.3, wind: 13, temp: 34, feels: 34 },
};
const KEYS = ['grey', 'fall', 'snow', 'storm', 'fog', 'dust', 'cloud', 'wind', 'temp', 'feels'];
const sm = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** The climate's answer (or a name) as the numbers above. */
export function targetOf(v) {
    if (typeof v === 'string') return { storm: 0, fog: 0, dust: 0, snow: 0, temp: 14, feels: 14, ...(FORCED[v] ?? FORCED.clear) };
    return { grey: Math.min(0.85, 0.42 * sm(0.5, 0.95, v.cloud) + 0.36 * v.precip + 0.16 * v.thunder), fall: v.precip > 0.08 ? 0.25 + 0.75 * v.precip : 0, snow: v.temp < 1 ? 1 : 0,
        storm: v.thunder, fog: v.fog, dust: v.dust, cloud: v.cloud, wind: v.wind, temp: v.temp, feels: v.feels };
}
let was = null;
/** One frame. v: the climate's answer or a name; id: its name; skip: at once (a sleep, another land). */
export function stepWX(dt, v, id, skip = false) {
    const T = targetOf(v), k = skip || was === null ? 1 : 1 - Math.exp(-dt * 0.35); was = id; WX.id = id;
    for (const n of KEYS) { if (n === 'snow') { if (WX.fall < 0.03 || k === 1) WX.snow = T.snow; else WX.snow += (T.snow - WX.snow) * k; } else WX[n] += (T[n] - WX[n]) * k; }
}
/** How grey the sky is for a weather's name: the moment's own when it is the one going on, a fixed one otherwise (the title). */
export const greyOf = w => (w === WX.id ? WX.grey : FORCED[w]?.grey ?? 0);
export const fogOf = w => (w === WX.id ? WX.fog : w === 'fog' ? 1 : 0);
export const dustOf = w => (w === WX.id ? WX.dust : w === 'sandstorm' ? 1 : 0);
