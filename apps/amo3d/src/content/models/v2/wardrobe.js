// The Forge's wardrobe on the v2 bodies (LAYERS_PLAN step 5, TODO §2, 2026-11-26): any look without a model of its own
// is built on the base body of its sex (and age), its clothes translated here — the garments that cover the body (torso,
// legs, feet, arms) are painted onto its shaped surface, and what hangs (coat tails, skirts, robes, gowns) is a swinging
// skirt of its own, as Eldrin's coat tails; the rigid pieces (headgear, shoulders, belt, neck, cape, back, accessory)
// stay the classic parts, on the same joints (character.js). Not yet: elven ears, the hair styles (the v2 hair for all,
// none under a covering hat), facial hair on v2 faces.
import * as THREE from 'three';
import { softNormals } from '../../../engine/softNormals.js';
import { partDef } from '../parts/index.js';
import { profile, cloth } from './skin.js';
import { buildLayered } from './creatures.js';

// (id: the garment's kind — a clone's base, for its cut; own: the garment worn — its own layer, garment_<slot>_<own>)
const colorsOf = (L, slot) => { const e = L.parts[slot]; if (!e?.id || e.id === 'none') return null; const d = partDef(slot, e.id); return d ? { id: d.cloneOf ?? e.id, own: e.id, c: { ...(d.colors ?? {}), ...(e.colors ?? {}) } } : null; };
const darker = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

// each torso garment: the chest's colour round the body (θ: 0 at the front), and the skirt it hangs below the waist (len:
// as the classic part's, from the hips; open: the opening's half-width at the front, as a fraction of a half turn)
const TORSO = {
    longcoat: c => ({ chest: (y, th) => (Math.abs(th) < 0.42 ? c.vest ?? c.shirt ?? '#1c1714' : c.primary), belt: c.leather ?? '#3e2416', skirt: { len: 0.78, open: 0.11, col: c.primary, trim: c.trim } }),
    robe: c => ({ chest: () => c.primary, skirt: { len: 0.93, open: 0, col: c.primary } }),
    tunic: c => ({ chest: () => c.primary, belt: c.collar, skirt: { len: 0.44, open: 0.02, col: c.primary } }),
    armour: c => ({ chest: (y, th) => (Math.abs(th) < 1.4 && y > 1.2 ? c.steel ?? '#9aa0a8' : c.primary), belt: c.trim, skirt: { len: 0.4, open: 0.02, col: c.primary } }),
    linen: c => ({ chest: () => c.primary }),
    peasant_shirt: c => ({ chest: (y, th) => (Math.abs(th) < 0.08 && y > 1.25 ? c.collar : c.primary), skirt: { len: 0.34, open: 0, col: c.primary } }),
    gambeson: c => ({ chest: () => c.primary, belt: c.collar, skirt: { len: 0.42, open: 0, col: c.primary }, decor: quilting(c) }),   /* (P3: diamond quilting stitched over it) */
    chain_shirt: c => ({ chest: () => c.primary, belt: c.trim, skirt: { len: 0.36, open: 0, col: c.primary }, decor: mailRows(c) }),   /* (0.66 P3: rows of rings, not painted bands) */
    plate_cuirass: c => ({   // (0.66) a ridge down the breastplate, its edge at the neck, the belly's lames (the faulds) below
        chest: (y, th) => { const a = Math.abs(th > Math.PI ? th - 2 * Math.PI : th), v = 1.2 + Math.min(a, 1.2) * 0.12; return y > 1.55 && a < 1.3 ? c.trim ?? c.steel : y > v ? (a < 0.05 ? darker(c.steel, 0.78) : c.steel) : y < 1.17 && (y * 1000 | 0) % 45 < 7 ? c.trim ?? darker(c.steel, 0.62) : darker(c.steel, 0.93); },
        belt: c.trim, skirt: { len: 0.4, open: 0, col: c.mail ?? '#727982' }, decor: plateDecor(c) }),   /* (the mail skirt under it: the user's knight) */
    paladin_plate: c => ({ ...TORSO.plate_cuirass(c), decor: (o) => { plateDecor(c)(o); tabardDecor(c)(o); }, tabard: c }),   // (the paladin: plate under a tabard with a sun)
    leather_jerkin: c => ({ chest: (y, th) => (Math.abs(th) < 0.06 && y > 1.15 ? c.collar : c.primary), skirt: { len: 0.3, open: 0.04, col: c.primary }, decor: both(seams(c), baldric(c)) }),   /* (0.66: a strap across it, the user's ranger and hunter) */
    tabard: c => ({ chest: (y, th) => (Math.abs(th) < 0.75 || Math.abs(th) > Math.PI - 0.75 ? c.primary : c.steel), skirt: { len: 0.55, open: 0.02, col: c.primary } }),
    gown: c => ({ chest: () => c.primary, belt: c.trim, skirt: { len: 1.0, open: 0, col: c.primary } }),
    vest: c => ({ chest: (y, th) => (Math.abs(th) < 0.05 && y > 1.15 && ((y * 1000 | 0) % 75 < 14) ? c.trim : y > 1.5 && Math.abs(th) < 0.5 ? c.shirt : c.primary) }),
    apron: c => ({ chest: (y, th) => (Math.abs(th) < 0.62 && y < 1.5 ? c.primary : c.shirt), belt: c.trim, skirt: { len: 0.52, open: 0, col: c.primary, front: 1.2, out: 0.02 }, over: true }),   /* (a panel in front, over the breeches or the skirt) */
    vestment: c => ({ chest: (y, th) => (Math.abs(Math.abs(th) - 0.3) < 0.1 ? c.stole : c.primary), skirt: { len: 0.95, open: 0, col: c.primary, trim: c.trim } }),
    brigandine: c => ({ chest: () => c.primary, belt: c.trim, skirt: { len: 0.26, open: 0, col: c.primary, trim: c.trim }, decor: rivets(c) }),   /* (P3: the plates' rivets in rows, gold) */
    // (0.66 P1, the user's character variations) — a chest returning null leaves the skin bare
    mage_robe: c => ({ chest: (y, th) => (Math.abs(th) < 0.2 ? c.collar : c.primary), belt: c.trim, skirt: { len: 0.95, open: 0.05, col: c.primary, trim: c.trim }, decor: mageCollar(c), sleeves: 'bell' }),   // the sorceress, the wizard: a layered collar, wide sleeves
    monk_robe: c => ({ chest: () => c.primary, belt: c.sash ?? c.trim, skirt: { len: 0.78, open: 0.03, col: c.primary }, decor: wrapFront(c) }),   // wrapped across the chest, a sash
    ranger_jerkin: c => ({ chest: (y, th) => (Math.abs(th) < 0.05 && y > 1.2 ? c.collar : c.primary), belt: c.collar, skirt: { len: 0.42, open: 0.07, col: c.primary, trim: c.trim }, decor: both(lacing(c), baldric(c)) }),   // laced, split skirts, a strap across
    rogue_vest: c => ({ chest: (y, th) => (y > 1.52 && Math.abs(th) < 0.35 ? c.shirt : c.primary), belt: c.collar, skirt: { len: 0.24, open: 0.05, col: c.primary }, decor: crossStraps(c) }),   // dark, two straps crossed, buckles
    doublet: c => ({ chest: () => c.primary, belt: c.collar, skirt: { len: 0.2, open: 0.02, col: c.primary, trim: c.trim }, decor: both(buttons(c), ({ lay, poly }) => { for (const back of [false, true]) for (const x of [-0.12, -0.075, 0.075, 0.12]) strip(lay, poly, [[x * 0.8, 1.12], [x, 1.3], [x, 1.47]], 0.012, c.trim, 0.003, back); }), sleeves: 'puff' }),   // the noble, the lord: slashed, buttoned, puffed sleeves
    noble_gown: c => ({ chest: () => c.primary, belt: c.trim, skirt: { len: 1.0, open: 0, col: c.primary, trim: c.trim }, decor: both(bodice(c.collar), lacing(c, 0.006)) }),   // a laced bodice, a hem band
    peasant_dress: c => ({ chest: (y, th) => (y > 1.47 ? c.shirt : c.primary), belt: c.trim, skirt: { len: 0.92, open: 0, col: c.primary }, decor: both(bodice(c.collar, 1.45), lacing(c, 0.004)) }),   // a laced bodice over a shirt
    patched_tunic: c => ({ chest: () => c.primary, belt: c.collar, skirt: { len: 0.44, open: 0.02, col: c.primary }, decor: patches(c) }),   // the villager's: patched and mended
    fur_harness: c => ({ chest: y => (c.F && y > 1.27 && y < 1.47 ? c.primary : null),   /* (a woman's: a fur band across the breast) */ belt: c.collar, skirt: { len: 0.42, open: 0.05, col: c.primary }, decor: harness(c) }),   // the barbarian: bare-chested, straps crossed on a ring, a fur kilt
    // (0.66 Armoury: the families' new chest models — docs/3d/ITEMS_PLAN.md)
    hooded_robe: c => ({ ...TORSO.robe(c), belt: c.trim, decor: wrapFront(c), hood: c.collar ?? c.primary }),
    hooded_jerkin: c => ({ ...TORSO.ranger_jerkin(c), hood: c.hood ?? darker(c.primary, 0.8) }),
    studded_coat: c => ({ chest: (y, th) => (Math.abs(th) < 0.05 && y > 1.12 ? c.collar : c.primary), belt: c.collar, skirt: { len: 0.72, open: 0.09, col: c.primary, trim: c.collar }, decor: studs(c) }),
    hooded_mail: c => ({ ...TORSO.chain_shirt(c), hood: c.primary, hoodMail: true }),
    scale_shirt: c => ({ chest: () => darker(c.primary, 0.85), belt: c.trim, skirt: { len: 0.4, open: 0.02, col: c.primary, trim: c.edge }, decor: scales(c) }),
    lamellar: c => ({ chest: () => darker(c.primary, 0.9), belt: c.trim, skirt: { len: 0.42, open: 0.06, col: c.primary, trim: c.lace }, decor: lamellae(c) }),
    plated_jerkin: c => ({ chest: (y, th) => (Math.abs(th) < 0.06 && y > 1.15 ? darker(c.primary, 0.7) : c.primary), belt: c.trim, skirt: { len: 0.32, open: 0.04, col: c.primary }, decor: both(seams(c), jerkinPlates(c)) }),
    half_plate: c => ({ ...TORSO.armour({ ...c, primary: c.mail ?? '#727982' }), decor: both(plateDecor(c), tabardDecor(c)), tabard: c }),
    fluted_plate: c => ({ ...TORSO.plate_cuirass(c), decor: both(plateDecor(c), flutes(c)) }),
    spiked_plate: c => ({ ...TORSO.plate_cuirass(c), decor: both(plateDecor(c), spikeBands(c)), spikes: c }),
    engraved_plate: c => ({ ...TORSO.plate_cuirass(c), decor: both(plateDecor(c), engraving(c)) }),
    hauberk: c => ({ chest: (y, th) => (Math.abs(th) < 0.85 || Math.abs(th) > Math.PI - 0.85 ? c.primary : (y * 1000 | 0) % 35 < 7 ? darker(c.mail, 0.6) : c.mail), belt: c.collar, skirt: { len: 0.6, open: 0.04, col: c.mail, trim: c.primary }, decor: crossStraps(c, true) }),   // the mercenary: mail to the knee under a leather surcoat
};

// (0.66 Raiment) lines and panels laid on a plate (base.js decor: over the plate's thickness)
const PLATE_LIFT = 0.027;
function strip(lay, poly, pts, w, col, lift, back = false) {   // a band along a polyline, cut every 2 cm so it follows the surface
    for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L * w / 2, ny = (x1 - x0) / L * w / 2, n = Math.max(1, Math.ceil(L / 0.02));
        for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, X = t => x0 + (x1 - x0) * t, Y = t => y0 + (y1 - y0) * t;
            const q = [lay(X(a) - nx, Y(a) - ny, lift, back), lay(X(b) - nx, Y(b) - ny, lift, back), lay(X(b) + nx, Y(b) + ny, lift, back), lay(X(a) + nx, Y(a) + ny, lift, back)];
            poly(back ? q.reverse() : q, col); }
    }
}
function panel(lay, poly, x0, x1, y0, y1, col, lift, back = false) {   // a cloth panel in 4 cm cells, following the surface
    for (let x = x0; x < x1 - 1e-6; x += 0.04) for (let y = y0; y < y1 - 1e-6; y += 0.04) {
        const xa = x, xb = Math.min(x1, x + 0.04), ya = y, yb = Math.min(y1, y + 0.04);
        const q = [lay(xa, ya, lift, back), lay(xb, ya, lift, back), lay(xb, yb, lift, back), lay(xa, yb, lift, back)]; poly(back ? q.reverse() : q, col);
    }
}
const bodice = (col, top = 1.5) => ({ lay, poly }) => { for (let y = 1.1; y < top - 1e-6; y += 0.04) { const w = v => 0.03 + 0.05 * (v - 1.1) / 0.4, b = Math.min(top, y + 0.04), N = 6; for (let i = 0; i < N; i++) { const X = (v, k) => w(v) * (k / N * 2 - 1); poly([lay(X(y, i), y, 0.0025), lay(X(y, i + 1), y, 0.0025), lay(X(b, i + 1), b, 0.0025), lay(X(b, i), b, 0.0025)], col); } } };   // a laced stomacher
// a strap from the right shoulder across to the left hip, front and back, a buckle on the breast (lifted over a jerkin)
const baldric = c => ({ lay, poly }) => {
    const strapC = c.collar ?? '#3e2416', lift = 0.011;
    for (const back of [false, true]) strip(lay, poly, back ? [[0.1, 1.53], [0.02, 1.38], [-0.08, 1.24], [-0.15, 1.12]] : [[-0.1, 1.53], [-0.02, 1.38], [0.08, 1.24], [0.15, 1.12]], 0.034, strapC, lift, back);
    const B = (x, y) => lay(x, y, lift + 0.004);
    poly([B(-0.035, 1.36), B(-0.005, 1.36), B(-0.005, 1.395), B(-0.035, 1.395)], c.trim ?? '#b89a5a');
    poly([B(-0.028, 1.367), B(-0.012, 1.367), B(-0.012, 1.388), B(-0.028, 1.388)], strapC);
};
// (P3) mail: rows of scallops (the rings' lower edges), offset row to row, front and back
const mailRows = c => ({ lay, poly }) => {
    const col = darker(c.primary, 0.55), lift = 0.011;
    for (const back of [false, true]) for (let r = 0, y = 1.1; y < 1.56; y += 0.028, r++) {
        const pts = []; for (let x = -0.17 + (r % 2) * 0.011; x <= 0.171; x += 0.022) pts.push([x, y], [x + 0.011, y - 0.009]);
        strip(lay, poly, pts, 0.0045, col, lift, back);
    }
};
// padded: stitched lines crossing in diamonds
const quilting = c => ({ lay, poly }) => {
    const col = darker(c.primary, 0.66), lift = 0.015;
    for (const back of [false, true]) for (let k = -0.42; k <= 0.42; k += 0.07) {
        for (const s of [1, -1]) {   /* (each line clipped to the body: 1.1–1.54) */
            const y0 = 1.12 + k + s * 0.17, y1 = 1.12 + k - s * 0.17, clip = y => Math.min(1.54, Math.max(1.1, y)), xa = -0.17 + (clip(y0) - y0) / (y1 - y0) * 0.34, xb = -0.17 + (clip(y1) - y0) / (y1 - y0) * 0.34;
            if (xb - xa > 0.02) strip(lay, poly, [[xa, clip(y0)], [xb, clip(y1)]], 0.004, col, lift, back);
        }
    }
};
// leather: stitched seams — a yoke across the chest and two panels down, front and back
const seams = c => ({ lay, poly }) => {
    const col = c.stitch ?? darker(c.primary, 0.55), lift = 0.008;
    for (const back of [false, true]) {
        strip(lay, poly, [[-0.17, 1.45], [-0.08, 1.47], [0.08, 1.47], [0.17, 1.45]], 0.006, col, lift, back);
        for (const x of [-0.09, 0.09]) strip(lay, poly, [[x, 1.46], [x * 1.1, 1.1]], 0.006, col, lift, back);
    }
};
// brigandine: rows of gold rivets over the cloth-faced plates, and the plates' seams
const rivets = c => ({ lay, poly }) => {
    const col = c.trim ?? '#d4a84a', seam = darker(c.primary, 0.6), r = 0.0075;
    for (const back of [false, true]) {
        for (let y = 1.13; y < 1.54; y += 0.055) {
            strip(lay, poly, [[-0.17, y - 0.022], [0.17, y - 0.022]], 0.004, seam, 0.018, back);
            for (let x = -0.15; x <= 0.151; x += 0.05) { const q = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return lay(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.021, back); }); poly(back ? q.reverse() : q, col); }
        }
    }
};
// (P1) a layered collar: two bands down from the shoulders to a point at the breast, gold-edged, front and back
const mageCollar = c => ({ lay, poly }) => {
    const g = c.trim ?? '#d4a84a';
    for (const back of [false, true]) {
        strip(lay, poly, [[-0.13, 1.56], [-0.05, 1.42], [0, 1.33], [0.05, 1.42], [0.13, 1.56]], 0.05, c.collar ?? c.primary, 0.008, back);
        strip(lay, poly, [[-0.155, 1.555], [-0.07, 1.4], [0, 1.3], [0.07, 1.4], [0.155, 1.555]], 0.012, g, 0.01, back);
    }
    strip(lay, poly, [[0, 1.3], [0, 1.08]], 0.012, g, 0.006);   // the gold down the front
};
// laces crossing down the front (a bodice, a laced jerkin)
const lacing = (c, lift = 0.008) => ({ lay, poly }) => {
    const col = c.lace ?? c.trim ?? '#c8b48a';
    for (let y = 1.13; y < 1.46; y += 0.045) { strip(lay, poly, [[-0.025, y], [0.025, y + 0.04]], 0.006, col, lift); strip(lay, poly, [[0.025, y], [-0.025, y + 0.04]], 0.006, col, lift); }
};
// a robe's wrap: the edge of the overlapping side, from the left shoulder down across to the right hip
const wrapFront = c => ({ lay, poly }) => strip(lay, poly, [[0.11, 1.55], [0.04, 1.4], [-0.04, 1.25], [-0.12, 1.08]], 0.02, c.trim ?? darker(c.primary, 0.7), 0.006);
// two straps crossed on the chest and the back, a buckle where they cross (rogue, mercenary)
const crossStraps = (c, low = false) => ({ lay, poly }) => {
    const col = c.strap ?? c.collar ?? '#2a1e16', y0 = low ? 1.08 : 1.12, lift = 0.012;
    for (const back of [false, true]) { strip(lay, poly, [[-0.12, 1.54], [0.13, y0]], 0.03, col, lift, back); strip(lay, poly, [[0.12, 1.54], [-0.13, y0]], 0.03, col, lift, back); }
    const yc = (1.54 + y0) / 2, B = (x, y) => lay(x, y, lift + 0.005);
    poly([B(-0.02, yc - 0.02), B(0.02, yc - 0.02), B(0.02, yc + 0.02), B(-0.02, yc + 0.02)], c.trim ?? '#a8acb4');
};
// buttons down the front
const buttons = c => ({ lay, poly }) => { for (let y = 1.12; y < 1.5; y += 0.05) poly(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return lay(Math.cos(a) * 0.009, y + Math.sin(a) * 0.009, 0.006); }), c.trim ?? '#d4a84a'); };
// mended patches, stitched round (the villager)
const patches = c => ({ lay, poly }) => {
    const P = [[0.07, 1.4, 0.05, 0.045, false], [-0.09, 1.2, 0.045, 0.05, false], [0.02, 1.3, 0.06, 0.05, true]];
    P.forEach(([x, y, w, h, back], i) => {
        const col = i % 2 ? (c.patch ?? darker(c.primary, 0.75)) : (c.patch2 ?? new THREE.Color(c.primary).lerp(new THREE.Color('#c8b896'), 0.35).getStyle());
        panel(lay, poly, x - w / 2, x + w / 2, y - h / 2, y + h / 2, col, 0.004, back);
        strip(lay, poly, [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2]], 0.004, darker(c.primary, 0.5), 0.005, back);
    });
};
// the barbarian's harness: two straps over the shoulders crossing on an iron ring at the breast, the same behind
const harness = c => ({ lay, poly }) => {
    const col = c.strap ?? '#3e2416', lift = 0.01;
    for (const back of [false, true]) { strip(lay, poly, [[-0.11, 1.56], [-0.03, 1.4], [0.1, 1.12]], 0.034, col, lift, back); strip(lay, poly, [[0.11, 1.56], [0.03, 1.4], [-0.1, 1.12]], 0.034, col, lift, back); }
    const R = (x, y) => lay(x, y, lift + 0.006);
    poly(Array.from({ length: 10 }, (_, i) => { const a = -i / 10 * Math.PI * 2; return R(Math.cos(a) * 0.03, 1.4 + Math.sin(a) * 0.03); }), c.trim ?? '#8a8e96');
    poly(Array.from({ length: 10 }, (_, i) => { const a = -i / 10 * Math.PI * 2; return R(Math.cos(a) * 0.016, 1.4 + Math.sin(a) * 0.016); }), col);
};
// (0.66 Armoury) studs in a lattice over a leather coat, front and back
const studs = c => ({ lay, poly }) => {
    const col = c.trim ?? '#a8acb4', r = 0.006;
    for (const back of [false, true]) for (let y = 1.12, i = 0; y < 1.52; y += 0.05, i++) for (let x = -0.15 + (i % 2) * 0.025; x <= 0.151; x += 0.05) {
        if (!back && Math.abs(x) < 0.03) continue;   /* (the opening down the front) */
        const q = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2; return lay(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.012, back); }); poly(back ? q.reverse() : q, col);
    }
};
// scales: overlapping rounded plates in offset rows, each lit at its rounded lower edge
const scales = c => ({ lay, poly }) => {
    const col = c.primary, edge = darker(c.primary, 0.6);
    for (const back of [false, true]) for (let r = 0, y = 1.54; y > 1.1; y -= 0.032, r++) for (let x = -0.165 + (r % 2) * 0.017; x <= 0.166; x += 0.034) {
        const P = [[-0.016, 0.004], [0.016, 0.004], [0.016, -0.016], [0.008, -0.03], [0, -0.034], [-0.008, -0.03], [-0.016, -0.016]].map(([dx, dy]) => lay(x + dx, y + dy, 0.013 + r * 0.0002, back));
        poly(back ? P.reverse() : P, col);
        strip(lay, poly, [[x - 0.016, y - 0.016], [x - 0.008, y - 0.03], [x, y - 0.034], [x + 0.008, y - 0.03], [x + 0.016, y - 0.016]], 0.004, edge, 0.0135, back);
    }
};
// lamellar: bands of small upright plates laced together, a lace row between the bands
const lamellae = c => ({ lay, poly }) => {
    const seam = darker(c.primary, 0.55), lace = c.lace ?? '#6a1a1a';
    for (const back of [false, true]) for (let y = 1.13; y < 1.55; y += 0.06) {
        strip(lay, poly, [[-0.17, y], [0.17, y]], 0.008, lace, 0.016, back);
        for (let x = -0.16; x <= 0.161; x += 0.022) strip(lay, poly, [[x, y + 0.008], [x, y + 0.052]], 0.0035, seam, 0.016, back);
    }
};
// a leather jerkin with steel plates riveted on the breast and the back
const jerkinPlates = c => ({ lay, poly }) => {
    const st = c.steel ?? '#a9afb8', g = c.trim ?? '#c9a24a';
    for (const back of [false, true]) for (const [x0, x1] of [[-0.15, -0.025], [0.025, 0.15]]) for (const [y0, y1] of [[1.36, 1.5], [1.2, 1.33]]) {
        panel(lay, poly, x0, x1, y0, y1, st, 0.012, back);
        for (const [x, y] of [[x0 + 0.012, y0 + 0.012], [x1 - 0.012, y0 + 0.012], [x0 + 0.012, y1 - 0.012], [x1 - 0.012, y1 - 0.012]]) { const q = Array.from({ length: 5 }, (_, k) => { const a = k / 5 * Math.PI * 2; return lay(x + Math.cos(a) * 0.005, y + Math.sin(a) * 0.005, 0.015, back); }); poly(back ? q.reverse() : q, g); }
    }
};
// fluted plate: ridges fanning up from the waist, light and dark, front and back
const flutes = c => ({ lay, poly }) => {
    const hi = new THREE.Color(c.steel ?? '#c4c8d0').lerp(new THREE.Color('#ffffff'), 0.35).getStyle(), lo = darker(c.steel ?? '#c4c8d0', 0.62);
    for (const back of [false, true]) for (let i = -4; i <= 4; i++) { if (!i) continue; const x0 = i * 0.012, x1 = i * 0.034;
        strip(lay, poly, [[x0, 1.16], [x1, 1.5]], 0.005, lo, PLATE_LIFT, back); strip(lay, poly, [[x0 + 0.005, 1.16], [x1 + 0.007, 1.5]], 0.004, hi, PLATE_LIFT, back); }
};
// the spiked plate's dark bands across the breast (the spikes themselves: spikeExtra)
const spikeBands = c => ({ lay, poly }) => { for (const back of [false, true]) for (const y of [1.48, 1.32]) strip(lay, poly, [[-0.16, y], [0, y - 0.02], [0.16, y]], 0.014, c.trim ?? '#8a2a1a', PLATE_LIFT, back); };
// engraved plate: gold scrolls on the breast and down the back, a line round the neck
const engraving = c => ({ lay, poly }) => {
    const g = c.trim ?? '#e0b85a', L = PLATE_LIFT + 0.002;
    for (const back of [false, true]) {
        for (const s of [1, -1]) {
            const pts = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 1.6; pts.push([s * (0.03 + 0.06 * (1 - k / 14) + Math.cos(a) * 0.025 * (1 - k / 20)), 1.42 - k * 0.012 + Math.sin(a) * 0.02]); }
            strip(lay, poly, pts, 0.008, g, L, back);
        }
        strip(lay, poly, [[-0.13, 1.53], [-0.05, 1.5], [0.05, 1.5], [0.13, 1.53]], 0.006, g, L, back);
    }
    strip(lay, poly, [[0, 1.48], [0, 1.28]], 0.006, g, L);
};
const plateDecor = c => ({ lay, poly }) => {
    const g = c.trim ?? '#d4a84a';
    strip(lay, poly, [[-0.15, 1.19], [-0.08, 1.235], [0, 1.27], [0.08, 1.235], [0.15, 1.19]], 0.012, g, PLATE_LIFT);   // the plackart's arched edge
    for (const back of [false, true]) for (const y of [1.15, 1.11]) strip(lay, poly, [[-0.16, y], [0, y - 0.006], [0.16, y]], 0.007, g, PLATE_LIFT, back);   // the faulds' lames
};
const tabardDecor = c => ({ lay, poly }) => {
    const L = PLATE_LIFT + 0.006, g = c.trim ?? '#d4a84a';
    for (const back of [false, true]) {
        panel(lay, poly, -0.085, 0.085, 1.07, 1.5, c.primary, L, back);
        strip(lay, poly, [[-0.085, 1.07], [-0.085, 1.5], [0.085, 1.5], [0.085, 1.07]], 0.01, g, L + 0.002, back);
    }
    const S = (x, y) => lay(x, y, L + 0.003);   // a gold sun on the breast: a disc and eight rays
    poly(Array.from({ length: 10 }, (_, i) => { const a = -i / 10 * Math.PI * 2; return S(Math.cos(a) * 0.026, 1.34 + Math.sin(a) * 0.026); }), g);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = 0.06, w = 0.012; poly([S(Math.cos(a + 0.25) * 0.03, 1.34 + Math.sin(a + 0.25) * 0.03), S(Math.cos(a) * d, 1.34 + Math.sin(a) * d), S(Math.cos(a - 0.25) * 0.03, 1.34 + Math.sin(a - 0.25) * 0.03)].reverse(), g); void w; }
};
// (0.66 Armoury) a hood let down on the back (a hooded robe, jerkin or mail): a cowl round the neck, the crown behind
// spikes on the breastplate and the back, in two arcs (the spiked plate)
function spikeExtra(c) {
    return ({ spine, body, root, V }) => {
        const m = new THREE.MeshStandardMaterial({ color: darker(c.steel ?? '#3a3a40', 1.25), flatShading: true, roughness: 0.4, metalness: 0.5 });
        for (const back of [false, true]) for (const [x, y] of [[-0.11, 1.44], [-0.04, 1.47], [0.04, 1.47], [0.11, 1.44], [-0.08, 1.3], [0, 1.31], [0.08, 1.3]]) {
            const z = back ? -0.185 : 0.265 - (1.47 - y) * 0.25, o = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.075, 6).translate(0, 0.03, 0), m);   /* (out past the plate's thickness) */
            o.position.copy(spine.worldToLocal(root.localToWorld(V(body, x, y, z)))); o.rotation.x = back ? -Math.PI / 2 : Math.PI / 2;
            o.castShadow = true; o.userData.v2 = o.userData.keep = o.userData.bake = true; spine.add(o);
        }
    };
}
// The skirt below the waist: rows from the waist down to the hem, hung from three joints at the waist (a flap following
// each thigh, the back swinging out behind as the body runs) — Eldrin's coat tails made general.
const ROWS = [[1.07, 0.17, 0.115, 0.115, 0], [1.01, 0.19, 0.14, 0.135, 0.35], [0.95, 0.216, 0.17, 0.16, 0.85], [0.75, 0.246, 0.192, 0.193, 1], [0.55, 0.263, 0.2, 0.215, 1], [0.38, 0.274, 0.204, 0.227, 1], [0.24, 0.286, 0.208, 0.24, 1], [0.05, 0.3, 0.215, 0.25, 1]];
const rowAt = y => { for (let i = 0; i < ROWS.length - 1; i++) { const a = ROWS[i], b = ROWS[i + 1]; if (y <= a[0] && y >= b[0]) { const t = (a[0] - y) / (a[0] - b[0]); return a.map((v, j) => v + (b[j] - v) * t); } } return ROWS.at(-1).slice(); };
// (2026-12-16, Raiment P6) the hanging cloth follows the body as sculpted: the hips and the arms measured from the body's
// own points (the layers' edits applied), as ratios to the drawn widths — the skirts, the hems, the bell and puffed sleeves
// scale by them, so a base made wider or slimmer (or a buff, fat or kid body) keeps its cloth on, not inside it
const FITS = new WeakMap();
function bodyFit({ sk, root, V, body, arms, F: fem }) {
    const g = fem ? 1.07 : 1, R = fem ? FIT_REF.female : FIT_REF.male;   /* (a woman's cloth drawn a touch fuller, as before) */
    if (!sk?.live) return { g, x: g, f: g, b: g, fore: 1, upper: 1, waist: null };
    if (FITS.has(sk)) return FITS.get(sk);
    root.updateMatrixWorld(true);
    const P = sk.live(), c = V(body, 0, 1.0, -0.005), y0 = V(body, 0, 0.92, 0).y, y1 = V(body, 0, 1.1, 0).y;
    let hx = 0, hf = 0, hb = 0;
    for (const { t, bone, p } of P) if ((t.startsWith('torso.') || t.startsWith('legs.')) && (bone === 0 || bone === 7 || bone === 9) && p.y > y0 && p.y < y1) { hx = Math.max(hx, Math.abs(p.x - c.x)); hf = Math.max(hf, p.z - c.z); hb = Math.max(hb, c.z - p.z); }
    const u1 = V(body, 0, 1, 0), RY = [1.1, 1.07, 1.04, 1.0, 0.96, 0.92, 0.88], ring = RY.map(h => { const y = V(body, 0, h, 0).y, dy = (u1.y - V(body, 0, 0, 0).y) * 0.034; let x = 0, f = 0, b = 0; for (const { t, bone, p } of P) if ((t.startsWith('torso.') || t.startsWith('legs.')) && (bone < 2 || bone === 7 || bone === 9) && Math.abs(p.y - y) < dy) { x = Math.max(x, Math.abs(p.x - c.x)); f = Math.max(f, p.z - c.z); b = Math.max(b, c.z - p.z); } return [x, f, b]; });
    for (let k = 0; k < 3; k++) { for (let i2 = 1; i2 < RY.length; i2++) if (!ring[i2][k]) ring[i2][k] = ring[i2 - 1][k]; for (let i2 = RY.length - 2; i2 >= 0; i2--) if (!ring[i2][k]) ring[i2][k] = ring[i2 + 1][k]; }   /* (the body's own size from the waist to the seat: what a skirt hangs from) */
    const [, w, df, db] = rowAt(1.0), ux = V(body, 1, 1, 0).x - V(body, 0, 1, 0).x, uz = V(body, 0, 1, 1).z - V(body, 0, 1, 0).z;
    const rad = (bone, j, a, b) => { let s = 0, n = 0; const q = new THREE.Vector3(); for (const o of P) if (o.bone === bone && o.t.startsWith('arms.')) { j.worldToLocal(root.localToWorld(q.copy(o.p))); if (q.y > a && q.y < b) { s += Math.hypot(q.x, q.z); n++; } } return n ? s / n : 0; };
    const fore = rad(4, arms.L.fore, -0.2, -0.08), upper = rad(3, arms.L.upper, -0.12, -0.03);
    const cl = (v, r, k = 1) => k * (v > 0 ? Math.min(1.6, Math.max(0.8, v / r)) : 1);
    const F = { g, x: cl(hx / (w * ux), R.x, g), f: cl(hf / (df * uz), R.f, g), b: cl(hb / (db * uz), R.b, g), fore: cl(fore, R.fore), upper: cl(upper, R.upper), waist: ring[0][0] ? y => { let i = 0; while (i < RY.length - 2 && RY[i + 1] > y) i++; const t = Math.min(1, Math.max(0, (RY[i] - y) / (RY[i] - RY[i + 1]))); return [0, 1, 2].map(k => (ring[i][k] + (ring[i + 1][k] - ring[i][k]) * t) / (k ? uz : ux)); } : null };
    FITS.set(sk, F); return F;
}
// (the plain bases' own ratios as measured 2026-12-16: on them the cloth is as it was drawn)
const FIT_REF = { male: { x: 0.919, f: 0.759, b: 0.992, fore: 0.0529, upper: 0.0897 }, female: { x: 1.087, f: 0.967, b: 0.809, fore: 0.053, upper: 0.0739 } };
// (2026-12-02) a garment of its own in the Sculptor: shaped in its layer garment_skirt_<the torso garment, or 'skirt'>
// (2026-12-27, the user: the skirts "flare like lampshades") it hangs in four quarters, each hinged at the hip and at the knee:
// above the knee a quarter rides on its thigh, below it the cloth falls straight again (pushed out only by the shin), in
// soft pleats that open toward the hem; from the waist up it starts inside the belt, so it never gapes.
// front: an apron's panel, that half-angle wide; out: how far it stands off what is under it; flaps: a tabard's two strips over it
function skirtExtra({ len, open, col, trim, full = 0, front = 0, out = 0, flaps = null, belt = null, thick = 0 }, F, layer) {
    return ctx => {
        const { root, createSkin, V, body, hips, legs } = ctx, fit = bodyFit(ctx), KNEE = 0.52, HIP = 0.95;
        root.updateMatrixWorld(true);
        const pivot = (parent, y) => { const g = new THREE.Group(); parent.updateWorldMatrix(true, false); g.position.copy(parent.worldToLocal(root.localToWorld(V(body, 0, y, -0.005)))); parent.add(g); return g; };
        const hem = Math.max(0.05, 0.99 - len), long = hem < 0.44, Q = {}; for (const k of ['FL', 'FR', 'BL', 'BR']) { const up = pivot(hips, HIP); Q[k] = { up, lo: long ? pivot(up, KNEE) : null }; }
        const joints = [hips, ctx.spine, ...Object.values(Q).flatMap(q => (q.lo ? [q.up, q.lo] : [q.up]))];
        const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
        const hang = y => { const k = 1 - smooth(0.76, 1.07, y), l = long ? 1 - smooth(KNEE - 0.09, KNEE + 0.09, y) : 0; return th => {
            const a = Math.atan2(Math.sin(th), Math.cos(th)), L = smooth(-0.5, 0.5, Math.sin(a)), B = smooth(1.1, 2.05, Math.abs(a)), o = [[hips, 1 - k]];
            for (const [n, w] of [['FL', L * (1 - B)], ['FR', (1 - L) * (1 - B)], ['BL', L * B], ['BR', (1 - L) * B]]) { o.push([Q[n].up, k * w * (1 - l)]); if (l) o.push([Q[n].lo, k * w * l]); }
            const m = o.filter(([, w]) => w > 0.004).sort((x, y2) => y2[1] - x[1]).slice(0, 4), s = m.reduce((t, x) => t + x[1], 0); return m.map(([j, w]) => [j, w / s]); }; };
        const gen = ({ edits = null, dry = false, topo = null } = {}) => {
        const cs = createSkin(root, joints, { edits, dry, topo }); cs.section('skirt');
        const ys = [1.085, 1.05, 1.0, 0.94]; for (let y = 0.84; y > hem + 0.05; y -= long ? 0.115 : 0.1) ys.push(y); ys.push(hem);
        const [, W0, D0, B0] = rowAt(1.0);   /* (the hips' difference carried down the skirt, not multiplied: a wider hip does not flare the hem more) */
        const fk = Math.min(1, (V(body, 0, 1, 0).y - V(body, 0, 0, 0).y) / (V(body, 1, 1, 0).x - V(body, 0, 1, 0).x));   /* (the flare to the height: a child, stockier, not belled out) */
        const OPEN = Math.max(0, open * Math.PI * 1.4), closed = OPEN < 0.01 && !front, A0 = front ? -front : closed ? 0 : OPEN, A1 = front ? front : closed ? Math.PI * 2 : Math.PI * 2 - OPEN, seg = front ? 12 : long ? 24 : 18, slim = 0.62 + full;   /* (slim: how much of the old flare below the hips is kept) */
        const row = (y, i) => { const [, w, df, db] = rowAt(Math.min(1.07, y)); const fl = (v, v0) => (v0 + (v - v0) * (v > v0 ? fk * slim : 1)) * fit.g, fl0 = fl, tuck = i === 0 ? 0.95 : 1, q = fit.waist ? 1 : 0, y9 = Math.max(y, 0.88), [, wq, dq, bq] = rowAt(Math.min(1.07, y9)), Z = [fl0(wq, W0), fl0(dq, D0), fl0(bq, B0)], low = 0.012 * (1 - smooth(1.02, 1.07, y)) + out, at = q ? fit.waist(y9) : null; const mix = (v, k, more, v0) => ((q ? at[k] * 1.03 + 0.007 + v0 - Z[k] : v) * tuck + low + more); return { y, w: mix(fl(w, W0) + W0 * (fit.x - fit.g), 0, 0, fl(w, W0)), df: mix(fl(df, D0) + D0 * (fit.f - fit.g), 1, 0, fl(df, D0)), db: mix(fl(db, B0) + B0 * (fit.b - fit.g), 2, low ? 0.004 : 0, fl(db, B0)), h: hang(y), pl: (long ? 0.034 : 0.024) * (1 + full) * smooth(1.0, hem + 0.05, y) }; }, rows = ys.map(row); for (let i = 2; i < rows.length; i++) for (const k of ['w', 'df', 'db']) rows[i][k] = Math.max(rows[i][k], rows[i - 1][k] * 0.985);   /* (it hangs: never drawn in again under a belly or the hips) */
        const onRows = y => { let i = 0; while (i < rows.length - 2 && rows[i + 1].y > y) i++; const a = rows[i], b = rows[i + 1], t = Math.min(1, Math.max(0, (a.y - y) / (a.y - b.y))), m = k => a[k] + (b[k] - a[k]) * t; return { y, w: m('w'), df: m('df'), db: m('db'), pl: 0, h: hang(y) }; };
        const SQ = 0.12, step = (A1 - A0) / seg, fold = (r, k = 1, d = 0) => { const p = profile(r.w * k, r.df * k, r.db * k); return th => { const n = Math.round((th - A0) / step), q = 1 + (n % 2 ? -1 : 1) * r.pl * (closed || (n > 0 && n < seg) ? 1 : 0.2) + SQ * smooth(0.68, 0.88, r.y) * (1 - smooth(1.0, 1.06, r.y)) * Math.abs(Math.sin(2 * th)), [x, z] = p(th);   /* (SQ: the seat is squarer than an oval) */ return [x * q + Math.sin(th) * d, z * q + Math.cos(th) * d]; }; };
        const C = r => V(body, 0, r.y, -0.005), arc = closed ? { seg, mat: 'double' } : { seg, from: A0, to: A1, mat: 'double' }, dip = r => (r.pl > 0.01 ? th => { const n = Math.round((th - A0) / step); return n % 2 ? 0.004 : -0.004; } : undefined);
        cs.loft(rows.map(r => ({ c: C(r), shape: fold(r), dy: dip(r), w: r.h, col })), arc);
        const last = rows.at(-1); { const c1 = darker(col, 0.6), r = { ...last, y: last.y + 0.05, h: hang(last.y + 0.05) }; cs.loft([{ c: C(last), shape: fold(last), dy: dip(last), w: last.h, col: c1 }, { c: C(last), shape: fold(last, 1, -0.008), dy: dip(last), w: last.h, col: c1 }, { c: C(r), shape: fold({ ...r, pl: last.pl * 0.9 }, 0.985, -0.01), w: r.h, col: c1 }], arc); }   /* (the hem turned under) */
        if (trim) {   // a band at the hem, and down the opening's edges
            const H = (dy, d) => ({ c: V(body, 0, last.y + dy, -0.005), shape: fold(last, 1, d), dy: dip(last), w: hang(last.y + dy), col: trim });
            cs.loft([H(0.042, 0.002), H(0.04, 0.0055), H(-0.002, 0.006), H(-0.004, 0)], arc);
            if (!closed) for (const th of [A0, A1]) cs.loft(rows.slice(1).map(q => { const [x, z] = fold(q, 1, 0.003)(th), c = C(q); return { c: new THREE.Vector3(c.x + x, c.y, c.z + z), shape: profile(0.013, 0.006, 0.006), w: q.h(th), col: trim }; }), { seg: 4, cap: true, capStart: true });
        }
        if (belt) {   // the belt over the seam: a strap round the waist, a buckle in front, standing off a plate or a thick coat
            const B = (y, d) => ({ c: V(body, 0, y, -0.005), shape: fold({ ...onRows(y), ...(y > 1.06 ? { w: Math.max(onRows(1.05).w, onRows(y).w), df: Math.max(onRows(1.05).df, onRows(y).df), db: Math.max(onRows(1.05).db, onRows(y).db) } : {}) }, 1, d + thick), w: [[hips, 0.6], [ctx.spine, 0.4]], col: belt });
            const top = thick > 0.01 ? 1.105 : 1.092; cs.loft([B(top, -0.004), B(top, 0.007), B(1.05, 0.008), B(1.05, -0.004)], { seg: 20, mat: 'double' });
        }
        if (flaps) for (const mid of [0, Math.PI]) {   // a tabard's strips, front and back: they hang from the belt with the skirt under them
            const R = [1.07, 1.02, 0.96, 0.88, 0.79, 0.7, flaps.hem ?? 0.6].map(onRows), half = 0.42;
            const lay = (k, d, c, cut) => cs.loft(R.map((r, i) => ({ c: V(body, 0, i === R.length - 1 ? r.y + cut : r.y, -0.005), shape: fold({ ...r, pl: 0 }, 1, d), dy: i === R.length - 1 ? th => -0.03 * (1 - Math.abs(Math.atan2(Math.sin(th - mid), Math.cos(th - mid))) / half) : undefined, w: r.h, col: c })), { seg: 4, from: mid - half * k, to: mid + half * k, mat: 'double' });
            lay(1, 0.012, flaps.trim, 0); lay(0.86, 0.0155, flaps.col, 0.014);
        }
        if (dry) return { points: cs.build().points, bones: joints };
        return { mesh: cs.build() };
        };
        const made = buildLayered(root, layer, gen, layer); if (made?.mesh) { made.mesh.userData.garment = long ? 'skirt' : 'kilt'; softNormals(made.mesh.geometry); for (const q of [].concat(made.mesh.material)) { q.flatShading = false; q.needsUpdate = true; } }   /* (lit round, as the body) */
        ctx.onLate(({ t = 0, amp = 0, run = 0, air = 0, seated = false }) => {   // (after the legs have their last word: the planted feet, a seat, a climb)
            const sway = Math.sin(t * 3.1) * 0.012, h = hips.rotation.x;   /* (h: the hips' lean — cloth hangs from the world's up, not theirs) */
            for (const s of ['L', 'R']) {
                const th = legs[s].thigh.rotation.x, sh = th + legs[s].shin.rotation.x, f = Q['F' + s], b = Q['B' + s];
                const aF = Math.min(-0.015 - h * 0.5, th * 1.02 - 0.03) - air * 0.12, aB = Math.max(0.02 - h * 0.5, th * 1.02 + 0.03) + run * 0.09 + air * 0.16 + sway;
                f.up.rotation.x = aF; b.up.rotation.x = aB; f.up.rotation.z = b.up.rotation.z = legs[s].thigh.rotation.z * (seated ? 0.8 : 1.1);   /* (a wide stance opens it) */
                if (!f.lo) continue;
                const wF = Math.min(-h - 0.02 + 0.25 * aF * (seated ? 0 : 1), sh - 0.03), wB = Math.max(-h + 0.03 + 0.3 * aB + run * 0.12 + air * 0.2 + sway * 2, Math.min(sh + 0.05, 1.25));
                f.lo.rotation.x = Math.min(1.7, wF - aF); b.lo.rotation.x = Math.max(-1.5, wB - aB);
            }
        });
        return {};
    };
}

// (2026-12-06, TODO §4 "Patterns and finishes") a torso garment's finish, laid over its own colours: trimmed (bands of the
// trim colour at the collar, the waist and down the front), embroidered (a lattice of small diamonds across the chest),
// studded (rows of metal studs), worn (dark patches of wear and dirt, heavier toward the hem)
export const FINISHES = ['plain', 'trimmed', 'embroidered', 'studded', 'worn'];
const fr = v => v - Math.floor(v), noise = (a, b) => fr(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453);
function finished(chest, finish, c) {
    if (finish !== 'trimmed') return chest;   /* (the others are pieces: finishDecor) */
    const trim = c.trim ?? c.collar ?? '#c8a050';
    return (y, th) => {
        const base = chest(y, th);
        if (base == null) return base;
        if (finish === 'trimmed') return (y > 1.555 || (y < 1.1 && y > 1.065) || Math.abs(Math.abs(th) - 0.04) < 0.035) ? trim : base;
        return base;
    };
}

// studs and embroidery: small pieces laid on the body (base.js outfit.decor: lay(x, y, lift, back) → a point on the surface)
function finishDecor(finish, c) {
    if (finish === 'studded') {   // rows of round metal studs, front and back
        const col = c.steel ?? '#b8b8b0', r = 0.009;
        return ({ lay, poly }) => {
            for (const back of [false, true]) for (let y = 1.14; y < 1.53; y += 0.06) for (let x = -0.12; x <= 0.121; x += 0.04) {
                const xx = x + ((Math.round((y - 1.14) / 0.06) % 2) ? 0.02 : 0); if (Math.abs(xx) > 0.13) continue;
                poly(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return lay(xx + Math.cos(a) * r, y + Math.sin(a) * r, 0.004, back); }), col);
            }
        };
    }
    if (finish === 'embroidered') {   // a band of diamonds across the breast and a line of them down the front, in the trim's colour
        const col = c.trim ?? c.collar ?? '#c8a050', d = 0.011;
        const dia = (lay, poly, x, y, s = 1) => poly([lay(x, y + d * s, 0.003), lay(x + d * 0.8 * s, y, 0.003), lay(x, y - d * s, 0.003), lay(x - d * 0.8 * s, y, 0.003)], col);
        return ({ lay, poly }) => {
            for (let x = -0.11; x <= 0.111; x += 0.0275) dia(lay, poly, x, 1.47);
            for (let x = -0.0975; x <= 0.098; x += 0.0275) dia(lay, poly, x, 1.445, 0.55);
            for (let y = 1.41; y > 1.1; y -= 0.032) dia(lay, poly, 0, y, 0.8);
        };
    }
    if (finish === 'worn') {   // patches of wear and dirt: darker, ragged, more of them low on the garment; a few faded
        const base = c.primary ?? '#6a5a4a', dirt = darker(base, 0.62), fade = new THREE.Color(base).lerp(new THREE.Color('#c8bca8'), 0.16).getStyle();
        return ({ lay, poly }) => {
            for (let k = 0; k < 22; k++) {
                const back = k % 3 === 2, y = 1.1 + Math.pow(noise(k, 1), 1.6) * 0.42, x = (noise(k, 2) - 0.5) * 0.24, R = 0.014 + noise(k, 3) * 0.02, n = 7;
                poly(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, rr = R * (0.6 + noise(k, i + 9) * 0.6); return lay(x + Math.cos(a) * rr * 1.3, y + Math.sin(a) * rr, 0.0015, back); }), k % 5 === 4 ? fade : dirt);
            }
        };
    }
    return null;
}

// (the Sculptor's garment subjects: the torso garments drawn on the new bodies, and those that hang a skirt)
// (0.66 Raiment, 2026-12-16) how far each garment stands off the body (m) — plate, mail, padding, a boot's leather; it is
// lifted off as a shell with a rim round its edges (base.js garmentShells). Cloth not listed lies on the skin (6 mm).
const THICK = {
    torso: { hauberk: 0.008, plate_cuirass: 0.02, paladin_plate: 0.02, armour: 0.016, brigandine: 0.014, gambeson: 0.011, chain_shirt: 0.007, leather_jerkin: 0.006,
        hooded_jerkin: 0.006, studded_coat: 0.007, hooded_mail: 0.007, scale_shirt: 0.01, lamellar: 0.012, plated_jerkin: 0.008, half_plate: 0.016, fluted_plate: 0.02, spiked_plate: 0.02, engraved_plate: 0.02 },
    arms: { plate_arms: 0.014, gauntlets: 0.012, bracers: 0.008 },   // (the plate part only: a sleeve above it is cloth)
    legs: { plate_legs: 0.016, greaves: 0.014 },   // (the plates only: greaves the knee and shin)
    feet: { sabatons: 0.012, riding_boots: 0.006, boots: 0.005, fur_boots: 0.012 },
};
// how many smoothing passes a plate gets: the muscles under it smoothed away (base.js garmentShells)
const SMOOTH = { plate_cuirass: 10, paladin_plate: 10, half_plate: 6, fluted_plate: 10, spiked_plate: 10, engraved_plate: 10, lamellar: 4, armour: 6, brigandine: 4, plate_arms: 6, gauntlets: 4, plate_legs: 6, greaves: 6, sabatons: 3 };
// the plates' edges in gold (the user's sheet, 2026-12-16: the knight and the paladin) — the faces along a plate's border
const EDGE = { plate_cuirass: 'trim', paladin_plate: 'trim', half_plate: 'trim', fluted_plate: 'trim', spiked_plate: 'trim', engraved_plate: 'trim', plate_arms: 'trim', plate_legs: 'trim', greaves: 'trim', armour: 'trim' };
const edgeOf = (id, c) => (EDGE[id] ? c[EDGE[id]] ?? '#c9a24a' : undefined);
// (0.66 Armoury I4) the arm models: what each covers ('hand' the glove, 'bracer' the forearm, 'gauntlet' forearm and hand,
// 'arm' sleeve to the wrist, 'all' to the fingers), its paint (rows of mail, scales, lames, engraved lines, finger
// lames), its pieces (studs, laces, splints, flutes, spikes, a band, cops and cuffs) and its stand-off; 'as' borrows a kind.
const ARM_KIND = {
    cloth_gloves: { cover: 'hand' }, cuffs: { cover: 'cuff', deco: { band: 1 } },
    fingerless: { cover: 'palm' }, archer_bracer: { cover: 'bracer', deco: { laces: 1 }, thick: 0.008 }, studded_gauntlet: { cover: 'gauntlet', deco: { studs: 1 }, thick: 0.008 },
    mail_mittens: { cover: 'all', pat: 'mail', thick: 0.006, smooth: 2 }, mail_sleeves: { cover: 'arm', pat: 'mail', thick: 0.006, smooth: 2 }, mail_gloves: { cover: 'gauntlet', pat: 'mail', thick: 0.006, smooth: 2 },
    scale_bracer: { cover: 'bracer', pat: 'scale', thick: 0.009, smooth: 2 }, mail_gauntlets: { cover: 'all', pat: 'mailUpper', thick: 0.01, smooth: 4, deco: { cuff: 1 } },
    lamellar_vambrace: { cover: 'gauntlet', thick: 0.012, smooth: 4, deco: { rings: 4 } }, splinted_vambrace: { cover: 'gauntlet', thick: 0.01, smooth: 4, deco: { splints: 1 } },
    hourglass_gauntlet: { cover: 'gauntlet', thick: 0.012, smooth: 4, deco: { cuff: 1 } }, couter_vambrace: { cover: 'fore', thick: 0.012, smooth: 4, deco: { elbow: 1 } },
    fluted_arms: { as: 'plate_arms', deco: { flutes: 1 } }, spiked_arms: { as: 'plate_arms', deco: { spikes: 1 } }, engraved_arms: { as: 'plate_arms', deco: { rings: 3, gilt: 1 } }, fingered_arms: { as: 'plate_arms', pat: 'fingers' },
};
const ARM_PAT = {
    mail: (part, y, c) => ((-y * 1000 | 0) % 24 < 12 ? c : darker(c, 0.82)),
    mailUpper: (part, y, c) => (part === 'upper' ? ARM_PAT.mail(part, y, c) : c),
    scale: (part, y, c) => ((-y * 1000 | 0) % 30 < 15 ? c : darker(c, 0.75)),
    fingers: (part, y, c) => (part === 'fore' && y < -0.3 && (-y * 1000 | 0) % 26 < 6 ? darker(c, 0.6) : c),
};
// (0.66 Armoury I4) the leg models, as the arms': the kind each draws as, its paint, a skirt of its own (len, m), its pieces
const ARMING0 = '#3a3430';   /* (under a plate: the arming doublet's dark cloth) */
const LEG_KIND = {
    padded_leggings: { as: 'trousers', pat: 'quilt' }, leg_wraps: { as: 'breeches', pat: 'wraps' }, quilted_chausses: { as: 'trousers', pat: 'quilt', deco: { rings: 1 } },
    sash_skirt: { as: 'skirt', skirt: 0.5 }, gaiters: { as: 'breeches', low: 'trim', deco: { laces: 1 } },
    leather_leggings: { as: 'trousers' }, chaps: { as: 'trousers', deco: { straps: 1 } }, studded_leggings: { as: 'trousers', deco: { studs: 1 } },
    laced_guards: { as: 'breeches', low: 'primary', deco: { laces: 1 } }, fur_leggings: { as: 'trousers', deco: { fur: 1 } },
    mail_chausses: { as: 'plate_legs', pat: 'mail', thick: 0.006, smooth: 2, edge: 0 }, mail_skirt: { as: 'kilt', skirt: 0.42 }, mail_padded: { as: 'plate_legs', pat: 'mail', thick: 0.011, smooth: 3, edge: 0 },
    scale_skirt: { as: 'kilt', skirt: 0.44 }, mail_knee: { as: 'plate_legs', pat: 'mail', thick: 0.007, smooth: 2, edge: 0, knees: 1 },
    tassets: { as: 'greaves', skirt: 0.22 }, splinted_greaves: { as: 'greaves', deco: { splints: 1 } }, lamellar_skirt: { as: 'kilt', skirt: 0.38, deco: { greave: 1 } }, knee_greaves: { as: 'greaves', cuisse: 1 },
    fluted_legs: { as: 'plate_legs', deco: { flutes: 1 } }, spiked_legs: { as: 'plate_legs', deco: { spikes: 1 } }, engraved_legs: { as: 'plate_legs', deco: { rings: 3, gilt: 1 } }, tasseted_legs: { as: 'plate_legs', skirt: 0.24 },
};
const LEG_PAT = {
    quilt: (part, y, c) => ((-y * 1000 | 0) % 60 < 12 ? darker(c, 0.82) : c),
    wraps: (part, y, c) => (part === 'shin' && (-y * 1000 | 0) % 40 < 12 ? darker(c, 0.72) : c),
    mail: (part, y, c) => ((-y * 1000 | 0) % 24 < 12 ? c : darker(c, 0.82)),
};
// (0.66 Armoury I4) the foot models: the kind each draws as, its top (shin y), paint, stand-off, and pieces (legDeco's on the
// shin, and on the foot: a toe cap, a pointed toe, a cuff at the top, a band at the ankle)
const FOOT_KIND = {
    slippers: { as: 'shoes', deco: { ankle: 1 } }, wrapped: { as: 'shoes', top: -0.28, pat: 'wraps' }, felt_boots: { as: 'boots', top: -0.15, thick: 0.01 },
    laced_boots: { as: 'riding_boots', deco: { laces: 1 } }, cuffed_boots: { as: 'boots', top: -0.17, deco: { cuff: 1 } },
    mail_shod: { as: 'boots', pat: 'mail' }, mail_sabatons: { as: 'sabatons', pat: 'mail', thick: 0.007, smooth: 2 }, mail_leather: { as: 'riding_boots', pat: 'mailTop', foot: '#3a2418' },
    scale_boots: { as: 'boots', pat: 'scale', thick: 0.008 }, mail_gaiters: { as: 'boots', top: -0.08, pat: 'mail', thick: 0.006 },
    plated_boots: { as: 'boots', deco: { greave: 1, toe: 1 } }, splinted_boots: { as: 'riding_boots', deco: { splints: 1 } }, lamellar_boots: { as: 'boots', deco: { rings: 3 } },
    greave_boots: { as: 'riding_boots', deco: { greave: 1, straps: 1 } }, steel_toe: { as: 'boots', deco: { toe: 1 } },
    fluted_sabatons: { as: 'sabatons', top: -0.24, deco: { flutes: 1 } }, spiked_sabatons: { as: 'sabatons', top: -0.24, deco: { spikes: 1 } }, engraved_sabatons: { as: 'sabatons', top: -0.24, deco: { rings: 2, gilt: 1 } }, pointed_sabatons: { as: 'sabatons', deco: { point: 1 } },
};
const FOOT_PAT = {
    wraps: (y, c) => ((-y * 1000 | 0) % 40 < 12 ? darker(c, 0.72) : c),
    mail: (y, c) => ((-y * 1000 | 0) % 24 < 12 ? c : darker(c, 0.82)),
    mailTop: (y, c) => (y > -0.22 ? FOOT_PAT.mail(y, c) : '#3a2418'),
    scale: (y, c) => ((-y * 1000 | 0) % 30 < 15 ? c : darker(c, 0.75)),
};
// the leg models' pieces on each thigh and shin (the joints at the hip and the knee, the leg down -y)
function legDeco(d) {
    return ctx => {
        const { legs } = ctx;
        const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide, ...o });
        const add = (parent, geo, mat, x, y, z, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; o.userData.v2 = o.userData.keep = o.userData.bake = true; parent.add(o); return o; };
        const o = d.off ?? 0.004, RT = y => 0.108 + y * 0.06 + o, RS = y => 0.08 + y * 0.07 + o;   /* (the base's own widths, out past a plate's stand-off) */   /* (thigh, shin radius out to the plate) */
        const m = flat(d.col), g = flat(d.trim), dark = flat('#2a1e16', { metalness: 0, roughness: 0.9 });
        const ring = (j, y, r, tube, mat, sc = 1) => add(j, new THREE.TorusGeometry(r, tube, 3, 16), mat, 0, y, 0, [Math.PI / 2, 0, 0]).scale.set(1, sc, 1);
        for (const [sd, sx] of [['L', 1], ['R', -1]]) {
            const { shin } = legs[sd], thigh = d.shinOnly ? new THREE.Group() : legs[sd].thigh;   /* (the feet's pieces: the shin's only) */
            if (d.studs) { for (const [k, y] of [-0.12, -0.22, -0.32].entries()) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55 + k * 0.27; add(thigh, new THREE.SphereGeometry(0.01, 4, 3), g, Math.sin(a) * RT(y), y, Math.cos(a) * RT(y)); }
                for (const [k, y] of [-0.12, -0.24].entries()) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55 + k * 0.27; add(shin, new THREE.SphereGeometry(0.009, 4, 3), g, Math.sin(a) * RS(y), y, Math.cos(a) * RS(y)); } }
            if (d.laces) for (let i = 0; i < 4; i++) ring(shin, -0.1 - i * 0.06, RS(-0.1 - i * 0.06) + 0.002, 0.004, dark);
            const Y0 = d.shinOnly ? -0.26 : -0.12, YS = d.shinOnly ? 0.1 : 0.24;   /* (the feet's: round the ankle) */
            if (d.rings) for (let i = 0; i < d.rings; i++) { const y = Y0 - i * (YS / d.rings); ring(shin, y, RS(y) + 0.006, d.gilt ? 0.0045 : 0.006, d.gilt ? g : dark); ring(thigh, y - 0.04, RT(y - 0.04) + 0.008, d.gilt ? 0.0045 : 0.006, d.gilt ? g : dark); }
            if (d.straps) for (const y of d.shinOnly ? [-0.12, -0.25] : [-0.1, -0.3]) d.shinOnly ? ring(shin, y, RS(y) + 0.012, 0.007, dark) : ring(thigh, y, RT(y) + 0.004, 0.008, dark);
            if (d.fur) ring(shin, -0.03, RS(-0.03) + 0.01, 0.026, flat(d.fur === 1 ? '#8a7a64' : d.fur, { roughness: 1, metalness: 0 }));
            if (d.splints) for (let i = -2; i <= 2; i++) { const a = i * 0.45; add(shin, new THREE.BoxGeometry(0.016, 0.2, 0.006), m, Math.sin(a) * (RS(-0.19) - (d.shinOnly ? 0.008 : 0)), -0.19, Math.cos(a) * (RS(-0.19) - (d.shinOnly ? 0.008 : 0)), [0, a, 0]); }
            if (d.flutes) for (let i = -1; i <= 1; i++) { const a = i * 0.5, fy = d.shinOnly ? -0.3 : -0.2, fh = d.shinOnly ? 0.11 : 0.26; add(shin, new THREE.BoxGeometry(0.008, fh, 0.008), g, Math.sin(a) * (RS(fy) + 0.008), fy, Math.cos(a) * (RS(fy) + 0.008), [0, a, 0]); add(thigh, new THREE.BoxGeometry(0.008, 0.24, 0.008), g, Math.sin(a) * (RT(-0.22) + 0.016), -0.22, Math.cos(a) * (RT(-0.22) + 0.016), [0, a, 0]); }
            if (d.spikes) for (const [j, y, a, r] of (d.shinOnly ? [[shin, -0.28, 0, RS(-0.28)], [shin, -0.3, sx * Math.PI / 2, RS(-0.3)]] : [[shin, 0.0, 0, 0.11], [shin, -0.2, sx * Math.PI / 2, RS(-0.2) + 0.012], [thigh, -0.25, sx * Math.PI / 2, RT(-0.25) + 0.014]])) add(j, new THREE.ConeGeometry(0.013, 0.065, 6).translate(0, 0.032, 0), g, Math.sin(a) * r, y, Math.cos(a) * r, [Math.cos(a) * Math.PI / 2, 0, -Math.sin(a) * Math.PI / 2]);
            if (d.toe || d.point || d.ankle || d.cuff) {
                const { root, V } = ctx; root.updateMatrixWorld(true);
                const a = V(shin, 0, -0.4, 0), fl = shin.worldToLocal(root.localToWorld(new THREE.Vector3(a.x, 0, a.z))).y;   /* (the floor in the shin's frame, as base.js) */
                if (d.toe) add(shin, new THREE.SphereGeometry(0.056, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, fl + 0.004, 0.125, [0, 0, 0]).scale.set(0.95, 0.85, 1.15);
                if (d.point) add(shin, new THREE.ConeGeometry(0.032, 0.11, 6), m, 0, fl + 0.022, 0.2, [Math.PI / 2, 0, 0]).scale.set(1, 1, 0.55);
                if (d.ankle) ring(shin, fl + 0.07, RS(-0.33) - 0.004, 0.005, g);
                if (d.cuff) add(shin, new THREE.CylinderGeometry(RS(-0.16) + 0.022, RS(-0.17) + 0.004, 0.06, 12, 1, true), m, 0, -0.155, 0);
            }
            if (d.greave) add(shin, new THREE.CylinderGeometry(RS(-0.12) + 0.01, RS(-0.34) + 0.01, 0.26, 10, 1, true, -Math.PI * 0.45, Math.PI * 0.9), m, 0, -0.22, 0);
        }
    };
}
// the arm models' pieces, on each forearm (fitted to its width)
function armDeco(sides) {
    return ctx => {
        const { arms } = ctx, kf = bodyFit(ctx).fore;
        const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide, ...o });
        const add = (parent, geo, mat, x, y, z, rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; o.userData.v2 = o.userData.keep = o.userData.bake = true; parent.add(o); return o; };
        const R = y => (0.05 + (y + 0.2) * 0.06) * kf + 0.012;   /* (the forearm's radius out to its plate, thinning to the wrist at -0.4) */
        const ring = (fore, y, tube, mat) => add(fore, new THREE.TorusGeometry(R(y) + 0.002, tube, 3, 14), mat, 0, y, 0, [Math.PI / 2, 0, 0]);
        for (const [sd, sx] of [['L', 1], ['R', -1]]) {
            const d = sides[sd]; if (!d) continue;
            const fore = arms[sd].fore, m = flat(d.col), g = flat(d.trim), dark = flat('#2a1e16', { metalness: 0, roughness: 0.9 });
            if (d.studs) for (const [k, y] of [-0.22, -0.29, -0.36].entries()) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + k * Math.PI / 6; add(fore, new THREE.SphereGeometry(0.009, 4, 3), g, Math.sin(a) * R(y), y, Math.cos(a) * R(y)); }
            if (d.laces) for (let i = 0; i < 4; i++) ring(fore, -0.2 - i * 0.05, 0.004, dark);
            if (d.rings) for (let i = 0; i < d.rings; i++) ring(fore, -0.2 - i * (0.17 / d.rings), d.gilt ? 0.0045 : 0.006, d.gilt ? g : dark);
            if (d.splints) for (let i = -2; i <= 2; i++) { const a = sx * Math.PI / 2 + i * 0.42; add(fore, new THREE.BoxGeometry(0.014, 0.17, 0.006), m, Math.sin(a) * (R(-0.29) + 0.004), -0.29, Math.cos(a) * (R(-0.29) + 0.004), [0, a, 0]); }
            if (d.flutes) for (let i = -1; i <= 1; i++) { const a = sx * Math.PI / 2 + i * 0.5; add(fore, new THREE.BoxGeometry(0.008, 0.26, 0.008), g, Math.sin(a) * (R(-0.27) + 0.003), -0.27, Math.cos(a) * (R(-0.27) + 0.003), [0, a, 0]); }
            if (d.spikes) for (const [y, a] of [[-0.06, Math.PI], [-0.24, sx * Math.PI / 2], [-0.32, sx * Math.PI / 2]]) add(fore, new THREE.ConeGeometry(0.012, 0.06, 6).translate(0, 0.03, 0), g, Math.sin(a) * R(y), y, Math.cos(a) * R(y), [Math.cos(a) * Math.PI / 2, 0, -Math.sin(a) * Math.PI / 2]);
            if (d.band) { add(fore, new THREE.CylinderGeometry(R(-0.37) + 0.002, R(-0.37) + 0.004, 0.05, 12, 1, true), m, 0, -0.365, 0); ring(fore, -0.34, 0.004, g); }
        }
    };
}
// the cops (0.66): a plate over the elbow and the knee, riding the forearm's and the shin's joints
function armourExtra({ elbows, knees, cuffs, col, trim = '#c9a24a' }) {
    return ({ arms, legs }) => {
        const flat = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide });
        const m = flat(col), g = flat(trim);
        const add = (parent, geo, mat, x, y, z, sc = [1, 1, 1], rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(...sc); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; o.userData.v2 = o.userData.keep = o.userData.bake = true; parent.add(o); return o; };   /* (keep: not merged away by bakeRig, which would drop the mark) */
        // a cop: a dome over the joint with a gold rim, and a fan on the outer side
        const cop = (parent, sx, z, r, dir) => {
            add(parent, new THREE.SphereGeometry(r, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), m, 0, 0, z, [1, 1.1, 0.8], [dir * Math.PI / 2, 0, 0]);
            add(parent, new THREE.TorusGeometry(r * 0.99, 0.006, 4, 12), g, 0, 0, z - dir * r * 0.08, [1, 1.1, 1]);
            add(parent, new THREE.SphereGeometry(r * 1.05, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), m, sx * r * 0.85, 0, z * 0.3, [0.32, 1.05, 0.9], [0, 0, -sx * Math.PI / 2]);
        };
        for (const [sd, sx] of [['L', 1], ['R', -1]]) {
            if (elbows?.[sd]) cop(arms[sd].fore, sx, -0.045, 0.052, -1);
            if (knees) cop(legs[sd].shin, sx, 0.062, 0.06, 1);
            if (cuffs?.[sd]) {   // the gauntlet's flared cuff, edged in gold
                add(arms[sd].fore, new THREE.CylinderGeometry(0.058, 0.044, 0.06, 9, 1, true), m, 0, -0.2, 0);
                add(arms[sd].fore, new THREE.TorusGeometry(0.058, 0.006, 4, 12), g, 0, -0.17, 0, [1, 1, 1], [Math.PI / 2, 0, 0]);
            }
        }
    };
}
// (P1) pieces on the limbs: a bell sleeve flaring from the elbow, a puffed upper sleeve slashed in its trim, a fur roll at a
// boot's top (on the joints, moving with them)
function limbExtra({ bell: bells, puff: puffs, fur, trim, bootTop }) {
    return ctx => {
        const { arms, legs } = ctx, fit = bodyFit(ctx), kf = fit.fore, ku = fit.upper;
        const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9, side: THREE.DoubleSide, ...o });
        const add = (parent, geo, mat, x, y, z, rot = [0, 0, 0], sc = [1, 1, 1]) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(...rot); o.scale.set(...sc); o.castShadow = o.receiveShadow = true; o.userData.v2 = o.userData.keep = o.userData.bake = true; parent.add(o); return o; };
        for (const [sd, sx] of [['L', 1], ['R', -1]]) {
            const bell = bells?.[sd], puff = puffs?.[sd];   /* (0.66: each arm its own) */
            if (bell) {   // from just below the elbow to past the wrist, wide and open, edged
                const m = flat(bell), g = flat(trim ?? bell, { roughness: 0.5, metalness: 0.3 });
                add(arms[sd].fore, new THREE.CylinderGeometry(0.06 * kf, 0.125 * kf, 0.24, 12, 2, true), m, 0, -0.16, -0.01, [0.12, 0, 0]);
                add(arms[sd].fore, new THREE.TorusGeometry(0.124 * kf, 0.007, 4, 16), g, 0, -0.279, -0.025, [Math.PI / 2 + 0.12, 0, 0]);
            }
            if (puff) {   // a full puffed upper sleeve, three slashes showing the lining
                const m = flat(puff.col), g = flat(puff.lining ?? trim ?? puff.col);
                add(arms[sd].upper, new THREE.SphereGeometry(0.072 * ku, 10, 7), m, sx * 0.008, -0.07, 0, [0, 0, 0], [1, 1.3, 1.05]);
                for (let i = 0; i < 3; i++) { const a = sx * Math.PI / 2 + (i - 1) * 0.6, sl = add(arms[sd].upper, new THREE.BoxGeometry(0.012, 0.11, 0.012), g, Math.sin(a) * 0.075 * ku, -0.07, Math.cos(a) * 0.077 * ku); sl.rotation.y = a; }
            }
            if (fur) add(legs[sd].shin, new THREE.TorusGeometry(0.066, 0.03, 5, 12), flat(fur, { roughness: 1 }), 0, bootTop ?? -0.12, 0.005, [Math.PI / 2, 0, 0], [1, 1.1, 1]);
        }
    };
}
const both = (a, b) => (a && b ? ctx => { const r = a(ctx), q = b(ctx); return r?.update && q?.update ? { update(x) { r.update(x); q.update(x); } } : r?.update ? r : q; } : a ?? b);
export const GARMENT_KINDS = { torso: Object.keys(TORSO), skirted: Object.keys(TORSO).filter(k => TORSO[k]({}).skirt), arms: ['sleeves', 'bracers', 'gloves', 'gauntlets', 'wraps', 'wide_sleeves', 'puffed_sleeves', ...Object.keys(ARM_KIND)] };
/** A look's clothes as an outfit for buildBase (null: nothing worn on the body). */
const BELTED = new Set(['belt', 'sash', 'rope_belt', 'pouches', 'tassets', 'potion_belt']);   /* (a belt of its own is worn) */
const SLEEVELESS = new Set(['vest', 'apron', 'leather_jerkin', 'rogue_vest', 'plated_jerkin', 'peasant_dress', 'brigandine']);
const STEEL = new Set(['armour', 'plate_cuirass', 'paladin_plate', 'half_plate', 'fluted_plate', 'spiked_plate', 'engraved_plate', 'tabard', 'lamellar']);
// each garment's collar (v2/collar.js): its kind, and which of its colours
const COLLARS = {
    fold: { vest: 'shirt', apron: 'shirt', peasant_shirt: 'collar', linen: 'primary', leather_jerkin: 'shirt', ranger_jerkin: 'collar', rogue_vest: 'shirt', plated_jerkin: 'shirt', peasant_dress: 'shirt' },
    stand: { longcoat: 'collar', doublet: 'collar', gambeson: 'collar', studded_coat: 'collar', brigandine: 'primary', mage_robe: 'collar' },
    band: { tunic: 'collar', patched_tunic: 'collar', robe: 'collar', monk_robe: 'sash', gown: 'trim', noble_gown: 'trim', vestment: 'trim' },
    gorget: { armour: 'steel', plate_cuirass: 'steel', paladin_plate: 'steel', half_plate: 'steel', fluted_plate: 'steel', spiked_plate: 'steel', engraved_plate: 'steel' },
    mail: { chain_shirt: 'primary', hauberk: 'mail', scale_shirt: 'primary', lamellar: 'lace', tabard: 'steel' },
};
export function collarOf(L) {
    const T = colorsOf(L, 'torso'); if (!T || !TORSO[T.id]) return null;
    const t = TORSO[T.id](T.c); if (t.hood) return { kind: t.hoodMail ? 'mail' : 'cowl', col: t.hood };
    for (const [kind, m] of Object.entries(COLLARS)) if (m[T.id]) return { kind, col: T.c[m[T.id]] ?? darker(T.c.primary ?? '#6a5a4a', 0.8), trim: kind === 'gorget' ? T.c.trim : null };
    return null;
}
export function wardrobeOutfit(L, F) {
    const T = colorsOf(L, 'torso'), G = colorsOf(L, 'legs'), Ft = colorsOf(L, 'feet');
    // (0.66 Armoury) each arm its own piece (arm_l / arm_r), else the pair (arms)
    const AS = { L: L.parts.arm_l ? colorsOf(L, 'arm_l') : colorsOf(L, 'arms'), R: L.parts.arm_r ? colorsOf(L, 'arm_r') : colorsOf(L, 'arms') }, A = AS.L ?? AS.R;
    for (const a of [AS.L, AS.R]) if (a && !a.K) { a.K = ARM_KIND[a.id] ?? null; a.k = a.K?.as ?? a.id; }   /* (k: the kind it draws as; K: an Armoury model's rules) */
    for (const [a, sl] of [[AS.L, L.parts.arm_l ?? L.parts.arms], [AS.R, L.parts.arm_r ?? L.parts.arms]]) if (a) a.c.sleeve = sl?.colors?.sleeve === '#a3141f' && T && T.c.primary !== '#a3141f' ? undefined : sl?.colors?.sleeve;   /* (only a sleeve colour someone chose: the pieces' stock one is a red coat's) */
    const armThick = A => A.K?.thick ?? THICK.arms[A.k];
    // (0.66 Armoury) the clothing under the armour: the shirt shows where the armour leaves the body (its front, the
    // arms of a sleeveless jerkin, under the plates), the trousers above a greave.
    const shirtCol = L.parts.torso?.under ? L.parts.torso.under.colors?.primary ?? '#d8ccb0' : null, hoseCol = L.parts.legs?.under ? L.parts.legs.under.colors?.primary ?? '#6a5a4a' : null;
    const tor0 = T && TORSO[T.id] ? TORSO[T.id]({ ...T.c, ...(shirtCol ? { shirt: shirtCol, vest: shirtCol } : {}), F }) : null, fin = L.parts.torso?.finish;
    const tor = tor0 && fin && fin !== 'plain' ? { ...tor0, chest: finished(tor0.chest, fin, T.c), skirt: tor0.skirt && fin === 'trimmed' ? { ...tor0.skirt, trim: tor0.skirt.trim ?? T.c.trim ?? T.c.collar } : tor0.skirt } : tor0;
    if (!tor && !G && !Ft && !A) return null;
    if (G && !G.K) { G.K = LEG_KIND[G.id] ?? null; G.k = G.K?.as ?? G.id; }   /* (as the arms: k the kind it draws as) */
    const legSkirt = G?.K?.skirt ? { len: G.K.skirt, open: 0, col: G.c.primary, trim: G.c.trim ?? darker(G.c.primary, 0.7) } : G?.k === 'skirt' ? { len: 0.62, open: 0, col: G.c.primary, trim: G.c.trim } : G?.k === 'kilt' ? { len: 0.4, open: 0, col: G.c.primary, trim: G.c.trim } : null;
    const legCol = G && !legSkirt ? (G.k === 'greaves' ? hoseCol ?? G.c.dark : G.c.primary) : hoseCol && legSkirt ? hoseCol : G?.K?.skirt && (G.k === 'greaves' || G.k === 'plate_legs') ? G.c.dark ?? ARMING0 : null;   /* (plate legs: steel all down) */
    const legLow = G?.K?.low ? G.c[G.K.low] ?? G.c.primary : G?.k === 'breeches' ? G.c.hose : G?.k === 'greaves' || G?.k === 'plate_legs' ? G.c.primary : null;   // (below the knee: hose, or the shin greave)
    const skirt = tor?.skirt && tor0?.tabard ? { ...tor.skirt, flaps: { col: T.c.primary, trim: T.c.trim ?? '#d4a84a' } } : tor?.skirt ?? legSkirt;
    const under = tor0?.over ? legSkirt ?? (F ? { len: 0.9, open: 0, col: darker(T.c.shirt ?? T.c.primary, 0.62) } : null) : null;   /* (what an apron is worn over) */
    const tp = L.parts.torso?.colors?.primary ?? T?.c.primary ?? '#a3141f';   // (the classic parts' rule: plain sleeves take their own colour, the others their sleeve colour)
    const ownSleeve = T?.id === 'fur_harness' ? 'none' : T && SLEEVELESS.has(T.id) ? T.c.shirt ?? '#d8ccb0' : T && STEEL.has(T.id) ? T.c.mail ?? ARMING0 : tp;   /* (no sleeve colour given: the shirt under a vest, the mail or the arming doublet under a plate, else the garment's own) */
    const sleeveOf = A => { const s0 = A ? (A.id === 'sleeves' ? A.c.sleeve ?? A.c.primary ?? tp : (shirtCol ?? A.c.sleeve ?? ownSleeve)) : null; return s0 === 'none' ? null : s0; };   /* ('none': bare above the bracer — the barbarian) */
    const foot = Ft && Ft.id !== 'bare' ? FOOT_KIND[Ft.id]?.foot ?? Ft.c.primary : null;
    if (Ft && !Ft.K) { Ft.K = FOOT_KIND[Ft.id] ?? null; Ft.k = Ft.K?.as ?? Ft.id; }
    const bootTop = Ft?.K?.top ?? (Ft?.k === 'boots' ? -0.2 : Ft?.k === 'riding_boots' ? -0.04 : Ft?.k === 'sabatons' ? -0.36 : Ft?.k === 'fur_boots' ? -0.16 : null);
    const bootCol = y => (Ft.K?.pat ? FOOT_PAT[Ft.K.pat](y, Ft.c.primary) : Ft.c.primary);
    // (2026-12-02) each garment's faces tagged — 1 torso, 2 legs, 3 feet, 4 arms — with the plain colour under them: the
    // body lifts each off as a piece of its own (base.js garmentShells), shaped in its layer garment_<slot>_<id>
    const skin = L.body?.skin ?? '#e2b590', Wc = (hex, slot, under) => (hex == null ? hex : cloth(hex, slot, under));
    const garments = {}; if (tor) garments[1] = { slot: 'torso', id: T.own, thick: THICK.torso[T.id], smooth: SMOOTH[T.id], edge: edgeOf(T.id, T.c) }; if (legCol) garments[2] = { slot: 'legs', id: G.own }; if (Ft && Ft.id !== 'bare') garments[3] = { slot: 'feet', id: Ft.own, thick: Ft.K?.thick ?? THICK.feet[Ft.k], smooth: Ft.K?.smooth ?? SMOOTH[Ft.k] }; if (A && A.id !== 'bare') garments[4] = { slot: 'arms', id: A.own };
    /* (the armour parts of the arms and legs: slots of their own — 5 the gauntlet or bracer, 6 the greave — standing off) */
    const armG = A => ({ slot: 'arms', id: A.own, part: 'plate', thick: armThick(A), smooth: A.K?.smooth ?? SMOOTH[A.k], edge: A.K?.cover ? undefined : edgeOf(A.k, A.c) });
    if (AS.L && armThick(AS.L)) garments[5] = armG(AS.L);
    if (AS.R && armThick(AS.R)) { if (garments[5]?.id === AS.R.own) { /* the same piece: one shell */ } else if (garments[5]) garments[7] = armG(AS.R); else garments[5] = armG(AS.R); }
    const armTag = sd => (sd === 'R' && garments[7] ? 7 : 5);
    if (G && (G.K?.thick ?? THICK.legs[G.k])) garments[6] = { slot: 'legs', id: G.own, part: 'plate', thick: G.K?.thick ?? THICK.legs[G.k], smooth: G.K?.smooth ?? SMOOTH[G.k], edge: G.K?.edge === 0 ? undefined : edgeOf(G.k, { trim: '#c9a24a', ...G.c }) };
    const plateLeg = (part, y) => G?.k === 'plate_legs' || (G?.k === 'greaves' && (part === 'thigh' ? G.K?.cuisse || y < -0.04 : y < -0.09));
    const ARMING = shirtCol ?? ARMING0;   // (under a plate: the arming doublet's dark cloth, not skin, where the plates part)
    const plateArm = (c, A) => c != null && A && armThick(A) && c === A.c.primary;
    const armCol = (part, y, A) => {
        const sleeve = sleeveOf(A);
        if (!A && tor0?.sleeves) return part === 'fore' && y < -0.29 ? null : T.c.primary;   /* (a robe or doublet with its own sleeves) */
        if (!A && shirtCol) return part === 'fore' && y < -0.29 ? null : shirtCol;   /* (the shirt's sleeves under a sleeveless piece) */
        if (!A || A.id === 'bare') return null;
        const hand = part === 'fore' && y < -0.29, cv = A.K?.cover, P = A.c.primary;
        if (cv) return cv === 'hand' ? (hand ? P : sleeve) : cv === 'palm' ? (hand ? (y > -0.36 ? P : null) : sleeve) : cv === 'cuff' ? (hand ? null : part === 'fore' && y < -0.2 ? P : sleeve)
            : cv === 'bracer' ? (part === 'upper' || y > -0.14 ? sleeve : hand ? null : P) : cv === 'gauntlet' ? (part === 'upper' || y > -0.12 ? sleeve : P)
            : cv === 'fore' ? (part === 'upper' ? sleeve : P) : cv === 'arm' ? (hand ? null : P) : P;
        if (A.k === 'plate_arms') return P;
        if (A.id === 'sleeves') return hand ? null : sleeve;
        if (A.id === 'bracers') return part === 'upper' || y > -0.14 ? sleeve : hand ? null : A.c.primary;
        if (A.id === 'gloves') return hand ? A.c.primary : sleeve;
        if (A.id === 'gauntlets') return part === 'upper' ? sleeve : y > -0.12 ? sleeve : A.c.primary;
        if (A.id === 'plate_arms') return A.c.primary;
        if (A.id === 'wraps') return part === 'upper' ? null : hand ? null : y < -0.1 && ((-y * 1000 | 0) % 40 < 30) ? A.c.primary : y < -0.1 ? darker(A.c.primary, 0.7) : null;   // (P1) cloth wound round the forearm, bare above (the rogue, the monk)
        if (A.id === 'wide_sleeves' || A.id === 'puffed_sleeves') return hand ? null : A.c.primary;   // (rerebrace, vambrace and gauntlet: steel to the fingers; the cuffs and cops are pieces: armourExtra)
        return null;
    };
    const bellOf = A => (A?.id === 'wide_sleeves' ? A.c.primary : !A && tor0?.sleeves === 'bell' ? T.c.primary : null), puffOf = A => (A?.id === 'puffed_sleeves' ? { col: A.c.primary, lining: A.c.trim } : !A && tor0?.sleeves === 'puff' ? { col: T.c.primary, lining: T.c.trim } : null);
    const bell = { L: bellOf(AS.L), R: bellOf(AS.R) }, puff = { L: puffOf(AS.L), R: puffOf(AS.R) };   /* (per side) */
    const limbs = bell.L || bell.R || puff.L || puff.R || Ft?.k === 'fur_boots' ? limbExtra({ bell, puff, fur: Ft?.k === 'fur_boots' ? Ft.c.trim ?? '#8a7a64' : null, trim: (A ?? T)?.c.trim, bootTop }) : undefined;
    const copsOf = A => (!A ? null : A.k === 'plate_arms' ? { e: true, c: true } : A.K?.deco?.elbow || A.K?.deco?.cuff ? { e: !!A.K.deco.elbow, c: !!A.K.deco.cuff } : null);
    const decoOf = A => (A?.K?.deco && Object.keys(A.K.deco).some(k => k !== 'elbow' && k !== 'cuff') ? { ...A.K.deco, col: A.c.primary, trim: A.c.trim ?? '#c9a24a' } : null);
    const kneeCops = (G?.k === 'plate_legs' && !G.K?.pat) || G?.k === 'greaves' || !!G?.K?.knees;
    const copsL = copsOf(AS.L), copsR = copsOf(AS.R), decoL = decoOf(AS.L), decoR = decoOf(AS.R);
    const legLat = (part, y, c) => (G?.K?.pat && !garments[6] && c === G.c.primary ? LEG_PAT[G.K.pat](part, y, c) : c);   /* (a cloth leg's paint) */
    const footD = Ft?.K?.deco ? legDeco({ ...Ft.K.deco, shinOnly: true, col: Ft.c.primary, trim: Ft.c.trim ?? '#c9a24a', off: (Ft.K.thick ?? THICK.feet[Ft.k] ?? 0.005) + 0.004 }) : undefined;
    const legD0 = G?.K?.deco ? legDeco({ ...G.K.deco, col: G.c.primary, trim: G.c.trim ?? '#c9a24a', off: (G.K.thick ?? THICK.legs[G.k] ?? 0) + 0.004 }) : undefined;
    const chest = (y, th, base) => { const c = tor.chest(y, th) ?? shirtCol; return c == null ? base : Wc(c, 1, garments[1]?.thick ? ARMING : base); };   /* (null: bare skin, the barbarian) */
    return {
        torso: (y, th, base) => (y > 1.6 ? base : y >= 1.065 ? (tor ? chest(y, th, base) : base) : y >= 1.03 ? (tor?.belt ? Wc(tor.belt, 1, base) : legCol ? Wc(legCol, 2, base) : tor ? chest(y, th, base) : base) : (legCol ? Wc(legCol, 2, base) : (tor && skirt ? chest(y, th, base) : base))),
        arm: (part, y, side = 'L') => { const A = AS[side], c0 = armCol(part, y, A), pat = A?.K?.pat && c0 === A.c.primary ? ARM_PAT[A.K.pat] : null, c = pat ? pat(part, y, c0, A.c.trim ?? '#c9a24a') : c0; return plateArm(c0, A) ? Wc(c, armTag(side), ARMING) : Wc(c, 4, skin); },
        leg: (part, y, base) => (bootTop != null && part === 'shin' && y < bootTop ? Wc(bootCol(y), 3, base) : garments[6] && plateLeg(part, y) ? Wc(G.K?.pat ? LEG_PAT[G.K.pat](part, y, G.c.primary) : G.c.primary, 6, hoseCol ?? ARMING) : legLow && part === 'shin' && y < -0.09 ? Wc(legLat(part, y, legLow), 2, base) : legCol ? Wc(legLat(part, y, legCol), 2, base) : base),
        foot: foot ? Wc(foot, 3, darker(foot, 0.55)) : foot,   /* (under a boot's shell: its own shadow, not skin showing between the plates) */
        extra: both(tor0?.spikes ? spikeExtra(tor0.spikes) : undefined, both(limbs, both(under ? skirtExtra(under, F, 'garment_skirt_under') : undefined, both(skirt ? skirtExtra({ ...skirt, belt: tor?.skirt && !BELTED.has(L.parts.waist?.id) ? tor.belt ?? (garments[1]?.thick ? darker(skirt.col, 0.7) : null) : null, thick: garments[1]?.thick ?? 0 }, F, `garment_skirt_${tor?.skirt ? T.own : G.own}`) : undefined, both(copsL || copsR || kneeCops ? armourExtra({ elbows: { L: copsL?.e, R: copsR?.e }, cuffs: { L: copsL?.c, R: copsR?.c }, knees: kneeCops, col: (kneeCops ? G : copsL ? AS.L : AS.R).c.primary }) : undefined, both(decoL || decoR ? armDeco({ L: decoL, R: decoR }) : undefined, both(legD0, footD))))))),
        decor: both(tor0?.decor, tor0 && fin ? finishDecor(fin, T.c) ?? undefined : undefined),
        garments,
    };
}

/** The rigid slots kept as the classic parts on a v2 body. */
export const RIGID_SLOTS = ['headgear', 'shoulders', 'shoulder_l', 'shoulder_r', 'waist', 'neck', 'cape', 'back', 'accessory', 'ring', 'ring2', 'wrist', 'wrist_l', 'wrist_r', 'quiver'];
