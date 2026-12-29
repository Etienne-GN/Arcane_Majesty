// Every tree its own build (2026-12-29, the user: "randomize the size of trees like in a real forest: some thinner but still
// tall, some just smaller"): saplings, slender ones that raced for the light, stout old ones, and the common run. From the
// tree's own place, so it is the same tree every time and nothing is stored with the baked land.
const F = { w: 1, h: 1 };
const hash = (x, z, k) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
/** The tree at x, z: w (its width) and h (its height), times its size. The same object every call: read it at once. */
export function treeForm(x, z, kind) {
    const a = hash(x, z, 1), b = hash(x, z, 2), c = hash(x, z, 3);
    if (kind === 'bush' || kind === 'cactus') { F.w = 0.8 + 0.45 * b; F.h = 0.75 + 0.5 * c; }
    else if (a < 0.24) { F.h = 0.42 + 0.3 * b; F.w = F.h * (0.82 + 0.25 * c); }            /* young */
    else if (a < 0.46) { F.h = 1.08 + 0.3 * b; F.w = 0.6 + 0.16 * c; }                     /* slender and tall */
    else if (a < 0.57) { F.h = 1.08 + 0.22 * b; F.w = 1.2 + 0.24 * c; }                    /* old and stout */
    else { F.h = 0.8 + 0.38 * b; F.w = 0.82 + 0.28 * c; }
    return F;
}
