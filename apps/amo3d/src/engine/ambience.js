// The sounds of places (0.69, a living world): wind, water near you, birdsong by day and crickets by night, made like
// the effects (Web Audio noise and oscillators, no recorded files) and kept low under them. Volume: Options › Sound ›
// Effects. Indoors and underground: silence; Nythoria: wind only.
import { WX } from './weatherNow.js';
import { audioCore } from './sfx.js';

let beds = null, gap = 0, chirpAt = 0;
const clamp01 = v => Math.max(0, Math.min(1, v));

function makeBeds(A) {
    const { c, master, noiseBuf } = A;
    const bed = (type, f, q) => {
        const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0;
        s.connect(fl).connect(g).connect(master); s.start(0, Math.random()); return { g, fl };
    };
    return { c, master, wind: bed('lowpass', 420, 0.6), water: bed('bandpass', 750, 0.5), rain: bed('highpass', 2600, 0.3) };
}
function chirp(B, t, f0, f1, d, peak) {
    const o = B.c.createOscillator(), g = B.c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(B.master); o.start(t); o.stop(t + d + 0.02);
}
/** One frame: s = { outdoor, umbral, x, y, z, hour, weather, wet(x, z), swimming }. */
export function updateAmbience(dt, s) {
    const A = audioCore();
    if (!A) { if (beds) { beds.wind.g.gain.value = 0; beds.water.g.gain.value = 0; beds.rain.g.gain.value = 0; } return; }
    beds ??= makeBeds(A);
    gap -= dt; if (gap > 0) return; gap = 0.25;
    const t = beds.c.currentTime, out = s.outdoor, storm = clamp01((WX.wind - 3) / 9), falling = WX.fall > 0.05;
    /* wind: a breath everywhere outside, stronger up high and in bad weather, gusting slowly */
    const gust = 0.75 + 0.25 * Math.sin(t * 0.21) * Math.sin(t * 0.07 + 1);
    const wind = out ? (0.025 + 0.07 * clamp01((s.y - 15) / 90) + 0.05 * storm) * gust : 0;
    beds.wind.g.gain.setTargetAtTime(wind, t, 0.6); beds.wind.fl.frequency.setTargetAtTime(320 + 260 * gust + 300 * storm, t, 0.8);
    beds.rain.g.gain.setTargetAtTime(out ? 0.075 * WX.fall * (1 - WX.snow) : 0, t, 0.8);
    /* water: how much of the ring round you (12 and 26 m) is water */
    let wet = 0;
    if (out && s.wet) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (s.wet(s.x + Math.cos(a) * 12, s.z + Math.sin(a) * 12)) wet += 0.09; if (s.wet(s.x + Math.cos(a) * 26, s.z + Math.sin(a) * 26)) wet += 0.035; } }
    if (s.swimming) wet = 1;
    beds.water.g.gain.setTargetAtTime(out ? 0.09 * clamp01(wet) : 0, t, 0.5);
    /* life: birds by day, crickets by night (none in Nythoria, none in the rain) */
    if (!out || s.umbral || falling || t < chirpAt) return;
    const h = s.hour ?? 12, day = h > 5.5 && h < 19.5;
    if (day) {
        const n = 2 + (Math.random() * 4 | 0), f = 2400 + Math.random() * 1800, pk = 0.012 + Math.random() * 0.02;
        for (let i = 0; i < n; i++) chirp(beds, t + i * (0.09 + Math.random() * 0.06), f * (1 + (Math.random() - 0.4) * 0.3), f * (0.8 + Math.random() * 0.6), 0.07 + Math.random() * 0.06, pk);
        chirpAt = t + 1.5 + Math.random() * 5;
    } else {
        for (let i = 0; i < 6; i++) chirp(beds, t + i * 0.055, 4300, 4100, 0.03, 0.008);
        chirpAt = t + 0.6 + Math.random() * 1.6;
    }
}
