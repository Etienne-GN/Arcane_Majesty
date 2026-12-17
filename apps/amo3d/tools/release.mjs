// The release protocol (2026-12-10, the user: "if we tag a version, we regen the land if it was touched, same with the
// map"): node tools/release.mjs 0.62.0   — with the dev server up (systemctl --user start amo3d-dev).
//   1. the baked land here (fetched from the release amo3d-land if this checkout has none)
//   2. is it still the land? (tools/land.mjs check) — if not: bake the land, upload it, bake the map, commit both, push
//   then: old saves still load (tools/save_compat.mjs, the fixtures in tools/save_fixtures)
//   3. tag amo3d-v<version> and push the tag (CI builds the APK with that bake)
// Nothing is tagged while the work tree has changes outside the user's model layers, or the bake and the land differ.
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ver = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(ver ?? '')) { console.log('usage: node tools/release.mjs <major.minor.patch>'); process.exit(1); }
const root = fileURLToPath(new URL('..', import.meta.url)), tag = `amo3d-v${ver}`;
const sh = (cmd, args, opt = {}) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8', ...opt });
const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit' }); return r.status ?? 1; };
const capped = args => run('systemd-run', ['--user', '--scope', '-q', '-p', 'CPUQuota=400%', 'nice', '-n', '19', ...args]);   // (the PC stays usable: one headless Chrome, a quarter of the CPU)

if (sh('git', ['tag', '-l', tag]).trim()) { console.error(`${tag} exists already`); process.exit(1); }
try { sh('curl', ['-s', '-o', '/dev/null', '--max-time', '5', 'http://localhost:5190/']); } catch { console.error('the dev server is not up: systemctl --user start amo3d-dev'); process.exit(1); }
const dirty = sh('git', ['status', '--porcelain']).split('\n').filter(l => l.trim() && !/models\/v2\/layers\//.test(l) && !/^\?\? apps\/amo3d\/(animlab\.html|src\/animlab\/)/.test(l));   // (the user's sculpting is never part of a release; nor their untracked Anim Lab, 2026-12-17)
if (dirty.length) { console.error('uncommitted changes — commit them first:\n' + dirty.join('\n')); process.exit(1); }

console.log('· 1/3 the baked land'); if (run('node', ['tools/land.mjs', 'fetch'])) process.exit(1);
console.log('· 2/3 is the bake still the land?');
const check = capped(['node', 'tools/land.mjs', 'check']);
if (check === 2) process.exit(1);
if (check === 1) {
    console.log('  the land changed: baking the land, then the map (~15 min)');
    if (capped(['npm', 'run', 'bake-land'])) process.exit(1);
    if (run('node', ['tools/land.mjs', 'upload'])) process.exit(1);
    if (capped(['npm', 'run', 'bake-map'])) process.exit(1);
    sh('git', ['add', 'src/content/world/baked', 'public/map']);
    sh('git', ['commit', '-q', '-m', `bake: the land and the map baked again for ${ver}`]);
    sh('git', ['push', '-q', 'origin', 'HEAD']);
}
console.log('· do old saves still load? (tools/save_compat.mjs)');
if (capped(['node', 'tools/save_compat.mjs'])) { console.error('an old save no longer loads as it was — not tagged'); process.exit(1); }
console.log(`· 3/3 tag ${tag}`);
sh('git', ['tag', tag]); sh('git', ['push', '-q', 'origin', tag]);
console.log(`${tag} pushed — CI builds the APK (~3 min): https://github.com/Etienne-GN/Arcane_Majesty/releases/tag/${tag}`);
