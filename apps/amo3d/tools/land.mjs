// The baked land outside git (2026-12-10: 24 MB of gzipped blocks would grow the repository at every rebake): it lives
// as one archive on the GitHub release `amo3d-land` (replaced at each rebake, never kept twice), and git keeps only its
// fingerprint (src/content/world/baked/eldoria_land.json) — so a commit names exactly the bake it goes with.
//   node tools/land.mjs fingerprint   after npm run bake-land: write the fingerprint of public/land/eldoria
//   node tools/land.mjs upload        pack public/land/eldoria and put it on the release (gh, your login)
//   node tools/land.mjs fetch         download the archive into public/land/eldoria and check it (CI does this)
//   node tools/land.mjs check         is the bake still the land? (dev server up; exit 1 = rebake)
// The archive: for each file (sorted) its name length (u16), name, size (u32), bytes — the same files give the same bytes.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ID = 'eldoria', DIR = join(root, 'public/land', ID), FP = join(root, `src/content/world/baked/${ID}_land.json`);
const REPO = 'Etienne-GN/Arcane_Majesty', REL = 'amo3d-land', ASSET = `land-${ID}.pak`;
const sha = b => createHash('sha256').update(b).digest('hex');

function pack() {
    const files = readdirSync(DIR).filter(f => /\.(land|json)$/.test(f)).sort(), parts = [];
    for (const f of files) {
        const name = Buffer.from(f), body = readFileSync(join(DIR, f)), h = Buffer.alloc(6);
        h.writeUInt16LE(name.length, 0); h.writeUInt32LE(body.length, 2);
        parts.push(h.subarray(0, 2), name, h.subarray(2), body);
    }
    return { pak: Buffer.concat(parts), files: files.length };
}
function unpack(pak) {
    rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
    let o = 0, n = 0;
    while (o < pak.length) { const nl = pak.readUInt16LE(o); o += 2; const name = pak.subarray(o, o + nl).toString(); o += nl; const sz = pak.readUInt32LE(o); o += 4; if (name.includes('/') || name.includes('..')) throw new Error('bad name ' + name); writeFileSync(join(DIR, name), pak.subarray(o, o + sz)); o += sz; n++; }
    return n;
}
const want = () => (existsSync(FP) ? JSON.parse(readFileSync(FP, 'utf8')) : null);

const cmd = process.argv[2];
if (cmd === 'fingerprint') {
    const { pak, files } = pack();
    writeFileSync(FP, JSON.stringify({ sha256: sha(pak), bytes: pak.length, files, asset: `${REL}/${ASSET}` }, null, 1) + '\n');
    console.log(`fingerprint ${sha(pak).slice(0, 12)} · ${files} files · ${(pak.length / 1e6).toFixed(1)} MB → ${FP}`);
} else if (cmd === 'upload') {
    const { pak } = pack(), w = want();
    if (!w || w.sha256 !== sha(pak)) { console.error('the bake on disk is not the fingerprint in git — run: node tools/land.mjs fingerprint'); process.exit(1); }
    const tmp = join(root, 'tools/.out', ASSET); mkdirSync(join(root, 'tools/.out'), { recursive: true }); writeFileSync(tmp, pak);
    if (spawnSync('gh', ['release', 'view', REL, '-R', REPO], { stdio: 'ignore' }).status !== 0)
        execFileSync('gh', ['release', 'create', REL, '-R', REPO, '--prerelease', '--title', 'Baked land (not a release)', '--notes', 'The open world\'s baked land, read by the APK build (apps/amo3d/tools/land.mjs). Replaced at each rebake; git keeps its fingerprint.'], { stdio: 'inherit' });
    execFileSync('gh', ['release', 'upload', REL, tmp, '-R', REPO, '--clobber'], { stdio: 'inherit' });
    console.log(`uploaded ${ASSET} (${(pak.length / 1e6).toFixed(1)} MB, ${w.sha256.slice(0, 12)})`);
} else if (cmd === 'fetch') {
    const w = want(); if (!w) { console.log('no baked land for this commit — the game works the land out'); process.exit(0); }
    if (existsSync(DIR) && sha(pack().pak) === w.sha256) { console.log('the baked land is here already'); process.exit(0); }
    const tmp = join(root, 'tools/.out'); mkdirSync(tmp, { recursive: true });
    execFileSync('gh', ['release', 'download', REL, '-R', REPO, '-p', ASSET, '-D', tmp, '--clobber'], { stdio: 'inherit' });
    const pak = readFileSync(join(tmp, ASSET));
    if (sha(pak) !== w.sha256) { console.error(`the baked land on the release (${sha(pak).slice(0, 12)}) is not this commit's (${w.sha256.slice(0, 12)}) — rebake and upload: node tools/release.mjs`); process.exit(1); }
    console.log(`baked land: ${unpack(pak)} files, ${w.sha256.slice(0, 12)}`);
} else if (cmd === 'check') {
    const here = fileURLToPath(new URL('.', import.meta.url));
    const js = `(async()=>{const P=window.__poc;P.enterMap('eldoria','outdoor:start');const {checkLand}=await import('/src/game/landbake.js');return JSON.stringify(await checkLand(P.map,'eldoria'))})()`;
    const steps = [['nav', 'http://localhost:5190/?new=1'], ['wait', 3500], ['eval', 'window.__poc.title.start?.()'], ['wait', 4000], ['eval', js]];
    const r = spawnSync('node', [here + 'headless.mjs', here + '.out/landcheck', JSON.stringify(steps)], { encoding: 'utf8', env: { ...process.env, HL_MAX_MS: '900000' } });
    const line = (r.stdout ?? '').split('\n').filter(l => l.startsWith('[eval]')).pop() ?? '';
    let res = null; try { res = JSON.parse(JSON.parse(line.slice(7))); } catch { /* no answer */ }
    if (!res) { console.error('the check did not answer (dev server up?)\n' + (r.stdout ?? '').slice(-800)); process.exit(2); }
    console.log(res.fresh ? `the bake is the land (${res.tiles} tiles checked)` : `the land changed since the bake: ${res.why}`);
    process.exit(res.fresh ? 0 : 1);
} else {
    console.log('usage: node tools/land.mjs fingerprint | upload | fetch | check');
    process.exit(1);
}
