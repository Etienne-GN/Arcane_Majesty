// Rift gates' surroundings: where you arrive beside a monolith, and the quiet ring round each stone (the maps' monoliths, beast.js).
// Where the Tear (or a gate) sets you down (2026-12-06, the user: "be sure we spawn in decent locations"): beside the
// stone on the side toward the place's middle (its map's origin), facing on — the camera a little off the line, so the
// stone never stands between it and you (it used to: you arrived east of the stone, the camera west of you, behind it)
// free(x, z, r): nothing solid there (a map's colliders: walls, houses, trees) — then the side is picked among twelve
// round the stone, the nearest to the middle's where you stand clear and the camera's line back to you is open
// (New Ravenspire's monolith stands at a lane's mouth between two houses: you arrived in one, the camera in the other)
// view(x, z): open air there for the camera (no tree's crown) — checked along the camera's line out to its 9 m and a
// little past (Duskmeet, 0.61: you arrived with the camera inside the pines round the monolith's clearing)
export function gateSpawn(g, toward = { x: 0, z: 0 }, free = null, view = null) {
    const far = Math.hypot(toward.x - g.x, toward.z - g.z) > 6, a0 = far ? Math.atan2(toward.x - g.x, toward.z - g.z) : Math.PI / 2;
    const at = a => ({ x: g.x + Math.sin(a) * 2.2, z: g.z + Math.cos(a) * 2.2, facing: a, camYaw: a + Math.PI + 0.55 });
    if (!free) return at(a0);
    const ok = s => { if (!free(s.x, s.z, 0.7)) return false; for (let d = 1.5; d <= 8; d += 1.3) if (!free(s.x + Math.sin(s.camYaw) * d, s.z + Math.cos(s.camYaw) * d, 0.35)) return false; if (view) for (let d = 2; d <= 11; d += 1.5) if (!view(s.x + Math.sin(s.camYaw) * d, s.z + Math.cos(s.camYaw) * d)) return false; return true; };
    for (let k = 0; k <= 12; k++) for (const sg of k && k < 12 ? [1, -1] : [1]) { const s = at(a0 + sg * k * Math.PI / 12); if (ok(s)) return s; }
    if (view) { const v0 = view; view = null; for (let k = 0; k <= 12; k++) for (const sg of k && k < 12 ? [1, -1] : [1]) { const s = at(a0 + sg * k * Math.PI / 12); if (ok(s)) return s; } view = v0; }   /* (nowhere clear of crowns: clear of walls at least) */
    return at(a0);
}
// No hostile post within QUIET_R of a rift gate: one closer is moved out to that ring (the East Road's root wraith and
// void stalker waited 7–8 m from its monolith — a Tear set you down in their fight)
export const QUIET_R = 26;
export function clearOfGates(posts, gates) {
    if (!gates?.length) return posts;
    return posts.map(p => {
        for (const g of gates) {
            const dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz);
            if (d < QUIET_R) { const k = d > 0.1 ? QUIET_R / d : 0, a = Math.atan2(g.x, g.z) + Math.PI; return { ...p, x: d > 0.1 ? g.x + dx * k : g.x + Math.sin(a) * QUIET_R, z: d > 0.1 ? g.z + dz * k : g.z + Math.cos(a) * QUIET_R }; }
        }
        return p;
    });
}
