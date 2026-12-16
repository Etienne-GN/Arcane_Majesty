// npm run workshop — the Arcane Majesty Workshop app (the Sculptor on Android, 2026-12-16): builds workshop.html into
// workshop/dist (vite.workshop.config.js), names it index.html, copies it into the Android project (workshop/android) and
// builds the APK. `npm run workshop -- install` also installs it on the phone over adb (every device attached, or
// ANDROID_SERIAL). The models in the APK are this tree's (your work versions too): the phone starts from them, then Sync.
import { spawnSync } from 'node:child_process';
import { renameSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const app = fileURLToPath(new URL('..', import.meta.url)), ws = `${app}workshop`;
const env = { ...process.env, ANDROID_HOME: process.env.ANDROID_HOME || `${homedir()}/Android/Sdk` };
const run = (cmd, args, cwd) => { const r = spawnSync(cmd, args, { cwd, env, stdio: 'inherit' }); if (r.status !== 0) { console.error(`failed: ${cmd} ${args.join(' ')}`); process.exit(1); } };

run(`${app}node_modules/.bin/vite`, ['build', '-c', 'vite.workshop.config.js', '--logLevel', 'error'], app);
renameSync(`${ws}/dist/workshop.html`, `${ws}/dist/index.html`);
run(`${app}node_modules/.bin/cap`, ['sync', 'android'], ws);
run('./gradlew', ['assembleDebug', '-q'], `${ws}/android`);
const apk = `${ws}/android/app/build/outputs/apk/debug/app-debug.apk`, out = `${app}tools/.out/arcane-majesty-workshop.apk`;
mkdirSync(`${app}tools/.out`, { recursive: true }); copyFileSync(apk, out);
console.log(`APK: ${out}`);
if (process.argv.includes('install') && existsSync(out)) run('adb', ['install', '-r', out], app);
