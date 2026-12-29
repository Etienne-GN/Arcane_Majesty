// The climate (2026-12-29, the user: "simulate weather realistically: temperature, wind, precipitation, pressure"; it rained 40% of
// the time before: a roll of dice every few hours). A pure function of the place and the time, from the save's seed: nothing
// is stored, everyone online has the same sky, and any hour can be asked for in advance.
//   pressure   highs and lows ~3 km across drift east with the west wind: the sum of a few waves, sharpened so that lows
//              are deep and short, highs broad and long
//   front      where the pressure FALLS, air rises: cloud, then rain; after the low has passed it clears
//   wind       along the pressure's lines (turned a little toward the low), stronger where they crowd; more on the heights
//   humidity   the biome's, the sea's nearness, the air mass (a warm wet one, a cold dry one) and the hour (mist at dawn)
//   temp       °C: the biome, the season, the height (−6.5 °C a km: ×6 here, a mountain in this small world is 200 m high), the hour, cloud
//   precip     0…1; rain above +1 °C, snow below; thunder in a deep low over warm ground, in the afternoon
// Pure: no three.js, no DOM.
const TAU = Math.PI * 2, DAY = 1440;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const YEAR_DAYS = 96;   /* (four seasons of 24 days) */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

/** What the land adds: t mean °C at sea level, swing day/night, year summer/winter, hum 0…1, rain = how readily cloud rains. */
export const CLIMATES = {
    temperate: { t: 14, swing: 5, year: 7, hum: 0.5, rain: 1 },
    forest:    { t: 13, swing: 4, year: 6, hum: 0.58, rain: 1.04 },
    snow:      { t: -7, swing: 4, year: 5, hum: 0.55, rain: 1.15 },
    arid:      { t: 27, swing: 11, year: 6, hum: 0.16, rain: 0.8 },
    coast:     { t: 17, swing: 3, year: 5, hum: 0.68, rain: 1.05 },
    ash:       { t: 24, swing: 6, year: 3, hum: 0.2, rain: 0.4 },
    umbral:    { t: 2, swing: 3, year: 2, hum: 0.5, rain: 1.1 },   /* (Nythoria: black rain, or ash falling when it is cold) */
};
/** The climate of each biome (apps/amo3d src/content/world/biomes/*.json). */
export const BIOME_CLIMATE = {
    temperate_meadow: 'temperate', tended_country: 'temperate', emerald_meadow: 'temperate', lush_vale: 'forest', sylvan_spring: 'forest', deep_forest: 'forest', east_forest: 'forest',
    whisper_forest: 'forest', divide_wilds: 'forest', iron_hills: 'temperate', ruined_moor: 'temperate', marsh: 'coast', lakeshore: 'coast', coastland: 'coast', sunward_isles: 'coast',
    alpine: 'snow', frost_highlands: 'snow', sand_waste: 'arid', red_canyons: 'arid', oasis: 'arid', scarland_heath: 'ash', ash_lands: 'ash', inferno: 'ash', rift_scar: 'ash',
    umbral_ash: 'umbral', umbral_twin: 'umbral', umbral_vale: 'umbral', umbral_well: 'umbral',
};

/** The climate where lands meet: mix = [[biome, share]…] (the world's biomeAt().mix) → one CLIMATES-like object, so the
    air changes over the same wide band as the ground and the trees do (never 30° at a step). */
export function climateOfMix(mix, fallback = 'temperate') {
    const out = { t: 0, swing: 0, year: 0, hum: 0, rain: 0 }; let sum = 0;
    for (const [B, w] of mix ?? []) { const C = CLIMATES[BIOME_CLIMATE[B?.id] ?? fallback]; sum += w; for (const k in out) out[k] += C[k] * w; }
    if (!sum) return CLIMATES[fallback];
    for (const k in out) out[k] /= sum; return out;
}

function rngOf(seed) { let s = (seed >>> 0) || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507); s = Math.imul(s ^ (s >>> 13), 3266489909); s ^= s >>> 16; return (s >>> 0) / 4294967296; }; }

/** One world's climate. seed: a number (the save's); startDay: the day of the year the clock begins on. */
export function createClimate({ seed = 1, startDay = 18 } = {}) {
    const r = rngOf(seed * 2654435761 + 97);
    /* waves [kx, kz (1/m), w (1/min), amplitude, phase]: long ones cross in ~5 days, short ones in ~1½ */
    const W = []; for (let i = 0; i < 6; i++) { const L = 5200 - i * 620 + r() * 500, a = (r() - 0.5) * 1.1, days = 4.6 - i * 0.62 + r() * 0.6; W.push([Math.cos(a) * TAU / L, Math.sin(a) * TAU / L, TAU / (days * DAY), 1 - i * 0.1, r() * TAU]); }
    const B = []; for (let i = 0; i < 4; i++) { const L = 1500 - i * 230, a = (r() - 0.5) * 1.6, hrs = 9.5 - i * 1.7 + r(); B.push([Math.cos(a) * TAU / L, Math.sin(a) * TAU / L, TAU / (hrs * 60), r() * TAU]); }   /* the bands of showers inside a low, a few hours each */
    const norm = Math.sqrt(W.reduce((s, w) => s + w[3] ** 2 / 2, 0));
    const M = [[TAU / (11.3 * DAY), r() * TAU], [TAU / (17.9 * DAY), r() * TAU]];   /* the air masses: warm and wet, cold and dry */
    const raw = (x, z, m) => { let s = 0; for (const w of W) s += w[3] * Math.sin(w[0] * x + w[1] * z - w[2] * m + w[4]); return s / norm; };

    const band = (x, z, m) => { let s = 0; for (const b of B) s += Math.sin(b[0] * x + b[1] * z - b[2] * m + b[3]); return s / 1.41; };

    const seasonOf = m => (((m / DAY + startDay) % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS / YEAR_DAYS;   /* 0 the first day of spring */
    /** x, z in metres; h the ground's height; climate a CLIMATES key (or an object); m the game minute. */
    function at(x, z, h, climate, m) {
        const C = typeof climate === 'object' ? climate : CLIMATES[climate] ?? CLIMATES.temperate;
        const p0 = raw(x, z, m), was = raw(x, z, m - 360);
        const gx = (raw(x + 60, z, m) - raw(x - 60, z, m)) / 120, gz = (raw(x, z + 60, m) - raw(x, z - 60, m)) / 120, shower = band(x, z, m);
        const hPa = 1014 + 9 * p0 - (p0 < 0 ? 5 * p0 * p0 : 0), fall = was - p0;
        const mass = (Math.sin(m * M[0][0] + M[0][1]) + Math.sin(m * M[1][0] + M[1][1])) / 2;   /* +1 warm and wet */
        const hour = ((m % DAY) + DAY) % DAY / 60, sun = Math.cos((hour - 15) / 24 * TAU), S = seasonOf(m), summer = Math.sin((S - 0.02) * TAU);
        /* wind: round the lows, 25° toward them; gusty as the pressure falls */
        const g = Math.hypot(gx, gz) * 1500, a0 = Math.atan2(-gz, -gx) + 1.13, wind = (0.4 + 1.75 * g) * (1 + 0.0025 * Math.max(0, h)) * (0.8 + 0.2 * sun) * (1 + 0.5 * sm(-0.6, -1.8, p0));
        const dir = { x: Math.cos(a0), z: Math.sin(a0) };
        const lift = sm(0.15, 1.15, -p0 + 0.55 * fall + 0.12 * Math.max(0, h) / 100);
        const hum = cl(C.hum + 0.2 * mass + 0.25 * lift - 0.07 * sun);
        const cloud = cl(sm(0.28, 0.95, lift * 0.75 + hum * 0.45) + 0.12 * Math.max(0, mass));
        const precip = cl((lift * (0.45 + hum) * C.rain + 0.3 * shower - 1.18) / 0.34);
        const temp = C.t + C.year * summer + C.swing * sun * (1 - 0.6 * cloud) + 4 * mass - 0.039 * Math.max(0, h - 10) - 3 * precip;
        const thunder = precip > 0.45 && temp > 11 ? cl((precip - 0.45) * 2.2) * sm(-0.4, 0.8, sun + 0.05 * (temp - 15)) : 0;
        const fog = temp > -2 && precip === 0 ? sm(0.62, 0.8, hum) * sm(3, 1.4, wind) * sm(9.5, 7, hour) * sm(2.5, 5, hour) : 0;
        const dust = C.hum < 0.25 && precip === 0 ? sm(6.5, 9, wind) * sm(-0.6, 0.2, sun) : 0;
        const id = dust > 0.4 ? 'sandstorm' : precip > 0.08 ? (temp < 1 ? (precip > 0.6 && wind > 6 ? 'snowstorm' : 'snow') : thunder > 0.35 ? 'storm' : 'rain') : fog > 0.45 ? 'fog' : cloud > 0.62 ? 'cloudy' : 'clear';
        return { id, temp, feels: temp - (temp < 12 ? wind * 0.6 : 0), hPa, wind, dir, hum, cloud, precip, thunder, fog, dust, season: SEASONS[Math.floor(S * 4) % 4] };
    }
    return { at, seasonOf };
}
