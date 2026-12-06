// Graphics quality: three presets (phones start on 'low', desktops on 'high'; ?q=low|medium|high overrides, F2 cycles),
// and each setting tweakable on its own in Options › Graphics (2026-11-22) — the tweaks are kept per device on top of
// the preset; any tweak makes it "custom". Changes apply on reload.
//   pixelRatio  resolution (× the screen's pixels, capped by the device)
//   fogFar      view distance (× the fog's reach)
//   foliage     vegetation density (trees, bushes, ferns)
//   decor       small decorations' density (flowers, grass tufts, ferns, lupins): 0 none … 1 full
//   shadows / shadowMap / shadowRange   shadow quality
//   particles   particles in the air (rain, ash, motes)
//   lights      lamps that really light at once (the light pool)
//   lite        simple materials (cheaper lighting model)
//   antialias   smooth edges
//   treeDetail  the open world's trees' polygons (0 low-poly, 1 plainer trunks a tile away, 2 full) — never fewer trees:
//               the woods' density is a region's look (2026-12-06, the user)
//   view        how many 128 m tiles of land stream round you (past the fog they are drawn for nothing)
//   fogCap      the fog's far end at most (metres): the land beyond is not there
//   placeR      places farther than this (metres, to their edge) are hidden (at the fog's end: the land is sunk under them)
//   mapBudget   the map's detail painted per frame (height samples)
// (2026-12-06, a Note 10+ at 22–24 fps in the glade and ~15 in Duskmeet on low, an S25 Ultra at 60 on high: low made
// lighter — low-poly trees and bushes (as many as on high: the regions keep their look), fewer flowers and tufts, the land to 4 tiles under a fog ending by 480 m, places hidden past it, the map painted slower —
// and medium set between the two)
export const PRESETS = {
    low: { name: 'low', pixelRatio: 1, antialias: false, shadows: false, shadowMap: 512, shadowRange: 40, foliage: 1, decor: 0.35, particles: 0.4, fogFar: 0.65, lights: 3, lite: true, treeDetail: 0, view: 4, fogCap: 480, placeR: 480, mapBudget: 256 },
    medium: { name: 'medium', pixelRatio: 1.25, antialias: true, shadows: true, shadowMap: 1024, shadowRange: 30, foliage: 1, decor: 0.65, particles: 0.7, fogFar: 0.85, lights: 5, lite: false, treeDetail: 1, view: 5, fogCap: 620, placeR: 620, mapBudget: 768 },
    high: { name: 'high', pixelRatio: 2, antialias: true, shadows: true, shadowMap: 4096, shadowRange: 72, foliage: 1, decor: 1, particles: 1, fogFar: 1, lights: 8, lite: false, treeDetail: 2, view: 6, fogCap: null, placeR: null, mapBudget: 1300 },
};
const ORDER = ['low', 'medium', 'high'];
const KEY = 'amo3d.quality', TWEAKS = 'amo3d.gfx';

export function isMobile() {
    return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 900);
}
export function getTweaks() { try { return JSON.parse(localStorage.getItem(TWEAKS) ?? '{}') ?? {}; } catch { return {}; } }
export function setTweaks(t) { try { localStorage.setItem(TWEAKS, JSON.stringify(t)); } catch { /* storage blocked */ } }
function basePreset() {
    const fromUrl = new URLSearchParams(location.search).get('q');
    if (PRESETS[fromUrl]) return { p: PRESETS[fromUrl], url: true };
    try { const saved = localStorage.getItem(KEY); if (PRESETS[saved]) return { p: PRESETS[saved], url: false }; } catch { /* storage blocked */ }
    return { p: isMobile() ? PRESETS.low : PRESETS.high, url: false };
}
export function pickQuality() {
    const { p, url } = basePreset(), t = url ? {} : getTweaks();
    const q = { ...p, ...t, preset: p.name };
    q.custom = Object.keys(t).some(k => t[k] !== p[k]);
    return q;   // (name stays the preset's: code that asks "low?" still means the preset)
}
export function nextQuality(q) {
    const next = PRESETS[ORDER[(ORDER.indexOf(q.preset ?? q.name) + 1) % ORDER.length]];
    setQualityName(next.name);
    return next;
}
// Choosing a preset clears the tweaks.
export function setQualityName(name) { try { localStorage.setItem(KEY, name); } catch { /* storage blocked */ } setTweaks({}); }
