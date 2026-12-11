// Renders the opening sequence (extras/intro/intro.js) into extras/intro/intro.mp4: every frame drawn by a headless Chrome on
// the GPU, then encoded by ffmpeg (H.264, plays on every phone's WebView). Dev server up; under the CPU cap.
//   node extras/intro/render.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url)), FPS = 30, DURATION = 6.6, W = 1440, H = 720;
const out = mkdtempSync(join(tmpdir(), 'intro-'));
const steps = [['nav', 'http://localhost:5190/extras/intro/intro.html'], ['wait', 6000], ['eval', 'window.introReady']];
const n = Math.round(DURATION * FPS);
for (let i = 0; i <= n; i++) steps.push(['eval', `renderAt(${(i / FPS).toFixed(4)})`], ['shot', `f${String(i).padStart(4, '0')}`]);
const r = spawnSync('systemd-run', ['--user', '--scope', '-q', '-p', 'CPUQuota=400%', 'nice', '-n', '19', 'node', 'tools/headless.mjs', out, JSON.stringify(steps)],
    { cwd: root, encoding: 'utf8', env: { ...process.env, HL_GPU: '1', HL_W: String(W), HL_H: String(H), HL_MAX_MS: '600000' } });
if (r.status) { console.error(r.stdout, r.stderr); process.exit(1); }
const dest = join(root, 'extras/intro/intro.mp4');
const f = spawnSync('nice', ['-n', '19', 'ffmpeg', '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(out, 'f%04d.png'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-threads', '4', dest], { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true });
if (f.status) process.exit(1);
console.log(`extras/intro/intro.mp4: ${n + 1} frames, ${(statSync(dest).size / 1e6).toFixed(2)} MB`);
