// node tools/models/portrait.mjs <out.png> <cast id | file.json>[,<another>…] [set] [low] — characters drawn on one sheet, in seconds.
// sets: body (front, three-quarter, side, back) · face (front, three-quarter, side, from behind) · all (both) · move (walk, run, sprint, strike, cast)
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, basename } from 'node:path';
const [out, who, set = 'all', low] = process.argv.slice(2), app = new URL('../..', import.meta.url).pathname, looks = {};
for (const w of who.split(',')) { const f = existsSync(w) ? w : `${app}src/content/cast/${w}.json`; looks[basename(w, '.json')] = JSON.parse(readFileSync(f, 'utf8')).look; }
const B = [0, 0.6, Math.PI / 2, Math.PI], ids = Object.keys(looks), eye = +(process.env.EYE ?? 1.66);
const body = w => B.map(yaw => ({ who: w, yaw })), face = w => [0, 0.55, Math.PI / 2, 2.5].map(yaw => ({ who: w, yaw, at: [0, eye - 0.03, 0.02], dist: 1.75, fov: 15, pitch: 0.02 }));
const move = w => [[{ speed: 1.6 }, 47], [{ speed: 4 }, 44], [{ speed: 6.6, sprinting: true }, 50], [{ strikeK: 0.5 }, 12], [{ castK: 0.5 }, 12]].map(([pose, n]) => ({ who: w, yaw: 1.1, pose, n }));
const views = ids.flatMap(w => (set === 'body' ? body(w) : set === 'face' ? face(w) : set === 'move' ? move(w) : [...body(w), ...face(w)])), cols = set === 'move' ? 5 : 4, W = cols * 480, H = Math.ceil(views.length / cols) * (set === 'face' ? 480 : 640);
const f = join(mkdtempSync(join(tmpdir(), 'portrait-')), 's.json');
writeFileSync(f, JSON.stringify([['nav', `http://localhost:5190/tools/models/portrait.html${low ? '?q=low' : '?q=high'}`], ['eval', `import('/tools/models/portrait_page.js').then(m=>m.sheet(${JSON.stringify(looks)},${JSON.stringify(views)},${W},${H},${cols})).catch(e=>'ERR '+e.stack)`], ['shot', basename(out, '.png')]]));
const r = spawnSync('systemd-run', ['--user', '--scope', '-q', '-p', 'CPUQuota=400%', 'nice', '-n', '19', 'node', `${app}tools/headless.mjs`, dirname(out), `@${f}`], { cwd: app, encoding: 'utf8', env: { ...process.env, HL_GPU: '1', HL_W: String(W), HL_H: String(H), HL_MAX_MS: '55000' } });
console.log((r.stdout + r.stderr).split('\n').filter(l => /eval|rror/.test(l)).join('\n').slice(0, 1800));
