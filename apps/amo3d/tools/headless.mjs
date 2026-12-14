// Headless Chrome driver for checks: node tools/headless.mjs <outdir> <script-json>
// Drive headless Chrome over CDP: load the POC, hold keys, take screenshots.
// usage: node shoot.mjs <outdir> <script-json>
// script: [["wait",ms],["down","KeyW"],["up","KeyW"],["shot","name"],["eval","js"]]
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [outDir, scriptJson] = process.argv.slice(2);
const script = JSON.parse(scriptJson.startsWith('@') ? (await import('node:fs')).readFileSync(scriptJson.slice(1), 'utf8') : scriptJson);   /* (@file: steps too long for a command line) */
// HL_ATTACH=<port>: drive a browser already open instead (a phone's Chrome over USB: adb forward tcp:<port>
// localabstract:chrome_devtools_remote) — its tab on the game (localhost:5190) is used as it is: no launch, no resize.
const ATTACH = +(process.env.HL_ATTACH ?? 0);
const port = ATTACH || 9333;
// HL_W / HL_H / HL_DPR / HL_TOUCH=1: emulate a phone (the S25 Ultra in landscape is ~915×412 at DPR 3.5).
const W = +(process.env.HL_W ?? 1280), H = +(process.env.HL_H ?? 720), DPR = +(process.env.HL_DPR ?? 1), TOUCH = process.env.HL_TOUCH === '1';
const profile = mkdtempSync(join(tmpdir(), 'amo3d-prof-'));   // outside the watched tree; removed at the end
// The browser: HL_BROWSER, else the first of google-chrome / chromium found on the PATH (exegol has Chromium, Naboo had Chrome).
const browser = process.env.HL_BROWSER ?? ['google-chrome', 'chromium', 'chromium-browser'].find(b => spawnSync('which', [b]).status === 0);
if (!browser) { console.error('No Chrome or Chromium found (set HL_BROWSER)'); process.exit(1); }
const chrome = ATTACH ? null : spawn(browser, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${W},${H}`, ...(process.env.HL_GPU === '1' ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu', '--enable-gpu-rasterization'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist',   // (HL_GPU=1: the real graphics card — frame times like a player's)
    'about:blank',
], { stdio: 'ignore', detached: true });   // (its own process group: killed whole, renderers and GPU process too)
// Chrome never outlives this script (2026-11-28, the user: stray headless Chromes left spinning — a run that threw
// before the end never killed it): on any exit, crash or signal, and after HL_MAX_MS (3 min) at most.
let reaped = false;
function reap() { if (reaped) return; reaped = true; if (!chrome) return; try { process.kill(-chrome.pid, 'SIGKILL'); } catch { try { chrome.kill('SIGKILL'); } catch {} } try { rmSync(profile, { recursive: true, force: true }); } catch {} }
process.on('exit', reap);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { reap(); process.exit(130); });
process.on('uncaughtException', e => { console.error('[error]', e?.stack ?? e); reap(); process.exit(1); });
process.on('unhandledRejection', e => { console.error('[error]', e?.stack ?? e); reap(); process.exit(1); });
setTimeout(() => { console.error('[error] headless run over its time limit — Chrome killed'); reap(); process.exit(2); }, +(process.env.HL_MAX_MS ?? 180000)).unref();

const sleep = ms => new Promise(r => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try { const ts = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(t => t.type === 'page'); target = (ATTACH && ts.find(t => /:5190/.test(t.url))) || ts[0]; } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map(), snapChunks = [];
ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'HeapProfiler.addHeapSnapshotChunk') snapChunks.push(m.params.chunk);
    if (m.method === 'Runtime.consoleAPICalled') console.log('[console]', m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails, st = d.stackTrace?.callFrames?.slice(0, 4).map(f => `${f.functionName || '?'} ${f.url.replace(/^.*\/src\//, '')}:${f.lineNumber + 1}`).join(' <- '); console.log('[error]', (d.exception?.description ?? d.text).split('\n')[0], st ? `@ ${st}` : (d.url ? `@ ${d.url.replace(/^.*\/src\//, '')}:${d.lineNumber + 1}` : '')); }
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send('Runtime.enable');
await send('Page.enable');
if (!ATTACH) await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: TOUCH });
if (TOUCH) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
if (TOUCH) await send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
if (!ATTACH) { await send('Page.navigate', { url: `http://localhost:5190/${TOUCH ? '?touch=1' : ''}` }); await sleep(4000); }

const keyInfo = code => ({ code, key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code, windowsVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : code === 'Space' ? 32 : code.startsWith('Shift') ? 16 : 0 });
for (const [op, arg, opt] of script) {
    if (op === 'wait') await sleep(arg);
    else if (op === 'nav') { await send('Page.navigate', { url: arg }); await sleep(4000); }
    else if (op === 'down') await send('Input.dispatchKeyEvent', { type: 'keyDown', ...keyInfo(arg) });
    else if (op === 'up') await send('Input.dispatchKeyEvent', { type: 'keyUp', ...keyInfo(arg) });
    else if (op === 'eval') console.log('[eval]', JSON.stringify((await send('Runtime.evaluate', { expression: arg, returnByValue: true, awaitPromise: true })).result?.result?.value));
    else if (op === 'profile') {   // ["profile", ms]: a CPU profile of the page for ms → <outDir>/cpu.json; the top self-time functions printed
        /* (opt "reload": the page reloaded once the profiler runs — a startup's profile; a phone: sampled every 1 ms, not 0.2) */
        await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: ATTACH ? 1000 : 200 }); await send('Profiler.start'); if (opt === 'reload') await send('Page.reload'); await sleep(arg);
        const prof = (await send('Profiler.stop')).result.profile; writeFileSync(join(outDir, 'cpu.json'), JSON.stringify(prof));
        const dt = prof.timeDeltas, self = new Map(), byId = new Map(prof.nodes.map(n => [n.id, n]));
        prof.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, k = `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/(src|node_modules)\//, '')}:${f.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + (dt[i] ?? 0)); });
        const tot = [...self.values()].reduce((a, b) => a + b, 0);
        for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log('[profile]', (v / tot * 100).toFixed(1).padStart(5) + '%', k);
    }
    else if (op === 'heap') {   // ["heap", name]: a heap snapshot (after a full GC) → <outDir>/<name>.heapsnapshot (compare two with tools/heap_diff.py)
        await send('HeapProfiler.enable'); await send('HeapProfiler.collectGarbage'); snapChunks.length = 0;
        await send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
        writeFileSync(join(outDir, `${arg}.heapsnapshot`), snapChunks.join('')); snapChunks.length = 0;
        console.log('[heap]', join(outDir, `${arg}.heapsnapshot`));
    }
    else if (op === 'allocs') {   // ["allocs", ms]: where the page allocates (garbage included) for ms → <outDir>/allocs.json; the top allocating functions printed
        await send('HeapProfiler.enable'); await send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
        await sleep(arg);
        const prof = (await send('HeapProfiler.stopSampling')).result.profile; writeFileSync(join(outDir, 'allocs.json'), JSON.stringify(prof));
        const self = new Map(); let tot = 0;
        const walk = n => { const f = n.callFrame, k = `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/(src|node_modules)\//, '')}:${f.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + n.selfSize); tot += n.selfSize; (n.children ?? []).forEach(walk); };
        walk(prof.head);
        console.log('[allocs]', (tot / 1e6).toFixed(1), 'MB in', arg, 'ms');
        for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log('[allocs]', (v / 1e6).toFixed(2).padStart(7) + ' MB', k);
    }
    else if (op === 'shot') {
        const r = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(outDir, `${arg}.png`), Buffer.from(r.result.data, 'base64'));
        console.log('[shot]', join(outDir, `${arg}.png`));
    }
}
ws.close();
reap();
process.stdout.write('', () => process.exit(0));   // (after stdout is flushed: a long result piped out was cut at 64 KB)
