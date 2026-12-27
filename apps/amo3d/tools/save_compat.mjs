// Does the last version's save still load? (2026-12-10, the user: "check if the savegames are compatible through upgrades of the game")
// tools/save_fixtures/<version>.json = the browser storage of a game saved by that release (made by playing the release's
// own build: a walk, gold, a flag, potions, a spot in Thaloria). Each is put in the dev server's storage, the game started
// on it, and what was saved checked against what the game now holds: level, gold, flags, quests, items, equipment, where
// you stand (the same spot, on the ground), and no page error. Run by tools/release.mjs before tagging.
//   node tools/save_compat.mjs        (dev server up; one headless Chrome, under the CPU cap)
// A new fixture after a release that changed the save: play that release's build, save, copy its storage (amo3d.* and
// amo_save_*) into tools/save_fixtures/<version>.json.
import { readdirSync, readFileSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), dir = join(root, 'tools/save_fixtures');
const out = mkdtempSync(join(tmpdir(), 'savecompat-'));
const CHECK = `(()=>{const s=__poc.stats, p=__poc.player.pos, m=__poc.map, g=m?.groundAt?.(p.x,p.z,p.y) ?? m?.heightAt?.(p.x,p.z);
  return {level:s.level, gold:s.gold, flags:s.flags, quests:Object.keys(s.questLog||{}).sort(), inv:s.inventory.map(i=>i.id+'x'+(i.qty??1)).sort(),
  equip:Object.values(s.equipment||{}).filter(Boolean).map(e=>e.id??e).sort(), map:m?.id, pos:[p.x,p.y,p.z], ground:g};})()`;
let bad = 0;
/* (2026-12-12, the user: only the last version's save matters — a new version must not break it; older saves are not
   checked any more) the newest fixture only */
const ver = n => n.replace(/\.json$/, '').split('.').map(Number), cmp = (a, b) => { const x = ver(a), y = ver(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
for (const f of readdirSync(dir).filter(n => n.endsWith('.json')).sort(cmp).slice(-1)) {
    const store = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const slot = Object.keys(store).find(k => k.startsWith('amo_save_3d_')), save = JSON.parse(store[slot]);
    const inject = `(()=>{localStorage.clear(); const d=${JSON.stringify(store)}; for (const k in d) localStorage.setItem(k, d[k]); localStorage.setItem('amo3d.slot', ${JSON.stringify(slot.slice(12))}); return 1})()`;
    const steps = [['nav', 'http://localhost:5190/?q=low'], ['wait', 2000], ['eval', inject], ['nav', 'http://localhost:5190/?play=1&q=low'], ['wait', 25000], ['eval', CHECK]];
    const run = gpu => spawnSync('systemd-run', ['--user', '--scope', '-q', '-p', 'CPUQuota=400%', 'nice', '-n', '19', 'node', 'tools/headless.mjs', out, JSON.stringify(steps)],
        { cwd: root, encoding: 'utf8', env: { ...process.env, HL_GPU: gpu, HL_MAX_MS: '120000' } });
    let r = run('1');
    if (/Error creating WebGL context/.test(r.stdout ?? '')) { console.log('  (the graphics card gave no WebGL context — again on the software renderer)'); r = run('0'); }   /* (2026-12-17: the card refused all day) */
    const lines = (r.stdout ?? '').split('\n'), errors = lines.filter(l => l.startsWith('[error]'));
    const last = lines.filter(l => l.startsWith('[eval]')).at(-1);
    const problems = [];
    let got = null; try { got = JSON.parse(last.slice(7)); } catch { problems.push('the game did not start on it'); }
    if (got) {
        const same = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) problems.push(`${what}: saved ${JSON.stringify(b)}, now ${JSON.stringify(a)}`); };
        same('level', got.level, save.level);
        same('gold', got.gold, (save.gold ?? 50) + (save.glint ?? 0));   /* (glint merged into gold, 0.63) */
        const holds = (a, b) => b && typeof b === 'object' ? !!a && typeof a === 'object' && Object.keys(b).every(k => holds(a[k], b[k])) : JSON.stringify(a) === JSON.stringify(b);   /* (the game may add to what was saved, never lose it) */
        const grazed = (k, a, b) => k === 'horse' && Number.isFinite(a?.x) && Number.isFinite(a?.z) && Math.hypot(a.x - b.x, a.z - b.z) < 20;   /* (2026-12-27: at home the horse grazes and goes in at night: a few metres, never lost) */
        for (const [k, v] of Object.entries(save.flags ?? {})) if (!grazed(k, got.flags?.[k], v) && !holds(got.flags?.[k], v)) problems.push(`flag ${k}: saved ${JSON.stringify(v)}, now ${JSON.stringify(got.flags?.[k])}`);
        same('quests', got.quests, Object.keys(save.questLog ?? {}).sort());
        const savedInv = (save.inventory ?? []).map(i => i.id + 'x' + (i.qty ?? 1)).sort();
        for (const it of savedInv) if (!got.inv.includes(it)) problems.push(`item ${it} lost`);
        same('equipment', got.equip, Object.values(save.equipment ?? {}).filter(Boolean).map(e => e.id ?? e).sort());
        const loc = save.location;
        if (loc && got.map !== loc.map && !(loc.map !== 'eldoria' && got.map === 'eldoria')) problems.push(`map: saved ${loc.map}, now ${got.map}`);
        if (!got.pos.every(Number.isFinite)) problems.push('position not a number');
        else if (loc && loc.map === got.map && Math.hypot(got.pos[0] - loc.x, got.pos[2] - loc.z) > 30) problems.push(`moved ${Math.round(Math.hypot(got.pos[0] - loc.x, got.pos[2] - loc.z))} m from the saved spot`);
        if (Number.isFinite(got.ground) && (got.pos[1] < got.ground - 1.5 || got.pos[1] > got.ground + 12)) problems.push(`not on the ground (y ${got.pos[1].toFixed(1)}, ground ${got.ground.toFixed(1)})`);
    }
    for (const e of errors) problems.push(e);
    console.log(`${problems.length ? '✗' : '✓'} save from ${f.replace('.json', '')}${problems.length ? '\n    ' + problems.join('\n    ') : ''}`);
    if (problems.length) bad++;
}
process.exit(bad ? 1 : 0);
