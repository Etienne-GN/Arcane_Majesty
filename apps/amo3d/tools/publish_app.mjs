// Build the phone app and put it on the game server, for phones set to "Updates come from: My server" (2026-12-30).
//   npm run publish-app        (then the server must run: systemctl --user start amo3d-server)
// Writes server/app/latest.apk and latest.json (gitignored); server/index.js serves them on /app/. Nothing leaves this PC.
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url)), out = `${app}server/app/`, built = `${app}android/app/build/outputs/apk/debug/`;
const build = Date.now();
const r = spawnSync('npm', ['run', 'android'], { cwd: app, stdio: 'inherit', timeout: 480000, env: { ...process.env, AMO_BUILD: String(build) } });
if (r.status !== 0) { console.error('The build failed: nothing published.'); process.exit(1); }
if (statSync(`${built}app-debug.apk`).mtimeMs < build) { console.error('No new APK was written: nothing published.'); process.exit(1); }
const git = (...a) => execFileSync('git', a, { cwd: app, encoding: 'utf8' }).trim();
const tag = git('describe', '--tags', '--abbrev=0', '--match', 'amo3d-v*');
const subjects = git('log', '-12', '--format=%s', `${tag}..HEAD`, '--', '.', '../../packages/rules').split('\n').filter(Boolean);
const apk = readFileSync(`${built}app-debug.apk`), code = JSON.parse(readFileSync(`${built}output-metadata.json`, 'utf8')).elements[0].versionCode;
mkdirSync(out, { recursive: true });
const file = `${app}docs/release_notes/${tag.replace('amo3d-v', '')}.md`;   // nothing since the release: its own notes
const notes = subjects.length ? subjects.map(s => `- ${s}`).join('\n') : existsSync(file) ? readFileSync(file, 'utf8').replace(/\*\*/g, '') : '';
copyFileSync(`${built}app-debug.apk`, `${out}latest.apk.tmp`);
writeFileSync(`${out}latest.json.tmp`, JSON.stringify({ build, code, version: tag.replace('amo3d-v', ''), size: apk.length, sha256: createHash('sha256').update(apk).digest('hex'), notes }, null, 1));
renameSync(`${out}latest.apk.tmp`, `${out}latest.apk`); renameSync(`${out}latest.json.tmp`, `${out}latest.json`);
console.log(`Published build ${new Date(build).toLocaleString()} (${(apk.length / 1e6).toFixed(1)} MB, code ${code}).`);
