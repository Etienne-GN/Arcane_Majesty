// Boatmen (0.68 Mounts, H6, 2026-12-17): a boatman on the shore at Port Silver's harbour and at Lake Aethera hires out
// a rowboat for the day (5 gold): it waits on the water beside him; board it with G, row where you like, and when you
// step ashore it goes back to him (main.js `hiredBoat`).
import * as THREE from 'three';
import { createCharacter } from '../content/models/character.js';
import { ARCHETYPES } from '../content/models/archetypes.js';
import { personLook } from '../content/people.js';

export const HIRE_PRICE = 5;
const PLACES = ['port_silver', 'lake_aethera', 'thaloria_lower'];   /* (0.69: Thaloria's port, on the Silverrun) */

/** A shore spot with rowable water just beside it, near a place. */
function findSite(m, st) {
    for (let r = 30; r < 320; r += 10) for (let a = 0; a < 6.28; a += 0.15) {
        const x = st.ox + Math.cos(a) * r, z = st.oz + Math.sin(a) * r;
        if (!m.swimming?.(x, z)) continue;
        for (let b = 0; b < 6.28; b += 0.5) { const sx = x + Math.cos(b) * 7, sz = z + Math.sin(b) * 7; if (m.heightAt(sx, sz) > -1.2 && !m.swimming?.(sx, sz)) return { boat: { x, z }, shore: { x: sx, z: sz }, face: Math.atan2(x - sx, z - sz) }; }
    }
    return null;
}

export function createBoatmen({ stats, hud, dialogue, save, onHire }) {
    let mapRef = null, sites = [];
    function update(m, pos, dt, inWorld) {
        if (!inWorld || !m?.stamps) return;
        if (mapRef !== m) { mapRef = m; sites = PLACES.map(id => ({ id, st: m.stamps.find(s => s.id === id), site: undefined, built: null })).filter(q => q.st); }
        for (const s of sites) {
            const d = Math.hypot(s.st.ox - pos.x, s.st.oz - pos.z); if (d > 600) { if (s.built?.man) s.built.man.root.visible = false; continue; }
            if (s.site === undefined) { s.site = findSite(m, s.st); continue; }   /* (one search a frame) */
            if (!s.site) continue;
            if (!s.built) {
                let man = null; try { const A = ARCHETYPES.villager ?? ARCHETYPES.peasant; man = createCharacter(personLook(`boatman_${s.id}`, JSON.parse(JSON.stringify(A.look ?? A)))); } catch { man = null; }
                const p = new THREE.Vector3(s.site.shore.x, m.heightAt(s.site.shore.x, s.site.shore.z), s.site.shore.z);
                if (man) { man.root.position.copy(p); man.root.rotation.y = s.site.face; m.scene.add(man.root); }
                const station = { mode: 'boatman', title: 'Boatman', site: s.site, pos: p }; m.stations.push(station);
                s.built = { man, station };
            }
            const near = Math.hypot(s.site.shore.x - pos.x, s.site.shore.z - pos.z);
            if (s.built.man) { s.built.man.root.visible = near < 200; if (near < 80) s.built.man.update?.(dt, { speed: 0 }); }
        }
    }
    function use(station) {
        dialogue.start([{ speaker: 'Boatman', text: `A boat for the day? ${HIRE_PRICE} gold, and bring her back to me when you're done — she finds her own way if you leave her.`, choices: [
            { text: `Hire a rowboat — ${HIRE_PRICE} gold`, onPick: () => {
                if ((stats.gold ?? 0) < HIRE_PRICE) { hud.message(`Not enough gold — ${HIRE_PRICE} needed`); return; }
                stats.gold -= HIRE_PRICE; onHire(station.site.boat); hud.banner('The rowboat is yours for the day — G beside it to board'); save();
            } },
            { text: 'Farewell' }] }]);
    }
    return { update, use, get sites() { return sites; } };
}
