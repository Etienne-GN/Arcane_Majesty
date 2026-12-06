// node tools/spawn_check.mjs <animal|beast> <type> [type…] — the game (?play=1&q=low) in one headless Chrome: each type
// spawned 6 m in front of the player into the current map, the game ticked 6 s (the player walks at them, so fighters
// engage and the shy bolt), then hit to death. Prints, per type, its AI state and errors; a shot of the lot at the end
// (tools/.out/spawn_<first type>.png). For new creatures: no errors, they move, they die.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const app = fileURLToPath(new URL('..', import.meta.url));
const [kind, ...types] = process.argv.slice(2);
if (!types.length) { console.log('usage: node tools/spawn_check.mjs <animal|beast> <type> [type…]'); process.exit(1); }
const mod = kind === 'animal' ? '/src/content/actors/animals.js' : '/src/content/actors/beast.js';
const fn = kind === 'animal' ? 'createAnimals' : 'createBeasts';
const js = `(async () => {
  const P = window.__poc, m = await import('${mod}'), out = {};
  P.enterMap('iron_hollow_shaft_1', 'start'); for (let k = 0; k < 60; k++) { P.tickOnly(1 / 20); await new Promise(r => setTimeout(r, 30)); } out._map = P.map?.id + ' ' + P.map?.hittables?.length; for (const h of [...P.map.hittables]) { if (h.alive) h.hit?.(99999, P.player.pos.clone()); } for (let k = 0; k < 20; k++) P.tickOnly(1 / 20);   /* (a dungeon: its creatures are updated from map.hittables — its own cleared first) */
  const map = P.map, me = P.player.pos, sc = map.scene ?? P.renderer?.scene;
  const scene = (() => { let s = null; P.camera.traverseAncestors?.(a => { if (a.isScene) s = a; }); return s ?? map.scene; })();
  const list = [];
  ${JSON.stringify(types)}.forEach((t, i) => { try { const a = i * 0.7; const made = m.${fn}({ scene: map.scene ?? scene, map, rng: Math.random, type: t, posts: [{ x: me.x + Math.sin(a) * 6, z: me.z + Math.cos(a) * 6 }] }); map.hittables.push(...made); list.push([t, made[0]]); } catch (e) { out[t] = 'BUILD ' + e.message; } });
  const hp0 = P.stats?.health; let nb = 0; for (let k = 0; k < 120; k++) { P.tickOnly(1 / 20); P.map.scene.traverse(o => { if (o.isMesh && o.material?.isMeshBasicMaterial && o.geometry?.type === 'CylinderGeometry' && o.parent === P.map.scene) nb++; }); } out._hp = hp0 + ' -> ' + P.stats?.health + ' (bolt-frames ' + nb + ')';
  for (const [t, h] of list) { const p0 = h.pos.clone(); for (let k = 0; k < 20; k++) P.tickOnly(1 / 20); out[t] = out[t] ?? ((h.debug?.state ?? '?') + ' moved ' + h.pos.distanceTo(p0).toFixed(2)); }
  for (const [t, h] of list) { try { for (let k = 0; k < 40 && h.alive; k++) { h.hit(9999, me.clone()); P.tickOnly(1 / 20); } out[t] += h.alive ? ' ALIVE' : ' dies'; } catch (e) { out[t] += ' HIT ' + e.message; } }
  return out; })().catch(e => 'ERR ' + e.message + ' ' + e.stack?.slice(0, 300))`;
const steps = [['nav', 'http://localhost:5190/?play=1&q=low'], ['wait', 14000], ['eval', js], ['wait', 500], ['shot', `spawn_${types[0]}`]];
const r = spawnSync('node', ['tools/headless.mjs', `${app}/tools/.out`, JSON.stringify(steps)], { cwd: app, encoding: 'utf8', maxBuffer: 64 << 20 });
process.stdout.write((r.stdout ?? '').split('\n').filter(l => /^\[(eval|error|shot)\]/.test(l)).join('\n') + '\n' + (r.stderr ?? ''));
