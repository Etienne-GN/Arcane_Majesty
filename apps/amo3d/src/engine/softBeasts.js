// Softer animals (2026-12-26, the user: "do 1-4" — the boar looked very angular beside the new trees): the same bodies and the
// same triangles, lit as round flesh. A corner is smoothed only with the faces that turn less than ~65° from its own, so ears,
// hooves and jaws keep their edges. One animal at a time near you; Options › Graphics › Look › Animals turns them back.
// Which bodies: userData.beast (content/models/v2/creatures.js — wolf, horse, the animals, birds, deer, spiders).
import { softNormals } from './softNormals.js';
import { look, forcedLook } from './look.js';

export { softNormals };
function dress(root, want) {
    let any = false;
    root.traverse(o => {
        if (!o.userData.beast || !!o.userData.soft === want) return;
        o.userData.soft = want; any = true;
        if (want) softNormals(o.geometry);
        for (const m of [].concat(o.material)) if ('flatShading' in m && !m.isMeshBasicMaterial) { m.flatShading = !want; m.needsUpdate = true; }
    });
    return any;
}
let t = 0;
export function stepBeasts(dt, roots, P) {
    if ((t -= dt) > 0) return; t = 0.15;
    const want = look.on('beasts'); if (want && look.k <= 0) return;
    const all = !!forcedLook();   /* (a test or the measure: everything at once) */
    for (const r of roots) if (r?.visible && Math.hypot(r.matrixWorld.elements[12] - P.x, r.matrixWorld.elements[14] - P.z) < 70 && dress(r, want) && !all) return;
}
