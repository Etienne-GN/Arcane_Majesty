// The Arcane Majesty Workshop (2026-12-16): the Sculptor as an Android app of its own — workshop.html → this, then the
// Sculptor unchanged. Before the Sculptor loads: the phone's files (store.js) are read, the build's layers / cast /
// people / clones replaced by them (globalThis.__wsOverlay, read by those modules), the dev server's APIs answered
// on the phone (api.js), and a quick sync tried so a PC on the Wi-Fi gives its latest first (offline: skipped).
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { loadStore, overlay } from './store.js';
import { installApi, onStoreChange } from './api.js';
import { sync, syncUi, serverUrl } from './sync.js';
import { checkForUpdate, openDownload } from '../game/updates.js';

const note = document.createElement('div');
note.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:600 13px system-ui,sans-serif;color:#e7e9ef;letter-spacing:.34em;z-index:99;background:#24272e';
note.textContent = 'ARCANE MAJESTY WORKSHOP';
document.body.append(note);

globalThis.__workshop = true;   /* (the Sculptor's Workshop defaults: pointEditor.js) */
/* (2026-12-17, dressing D5: new models reach the phone without a new APK) once the phone's files are synced, the app moves to
   the PC's own Sculptor — its latest code, saving straight there; ?live=off (its menu) keeps the app's copy until turned on */
{ const q = new URLSearchParams(location.search).get('live'); if (q === 'off') localStorage.setItem('workshop.live', 'off'); else if (q === 'on') localStorage.removeItem('workshop.live'); }
export const liveOn = () => localStorage.getItem('workshop.live') !== 'off';
window.__realFetch = window.fetch.bind(window);
await loadStore();
globalThis.__wsOverlay = overlay;
installApi();
// (2026-12-16, the user: "kind of slow to load… feels weird") the quick sync waited up to 3–4 s for an absent PC before the
// Sculptor loaded: now it gets 1.2 s, then goes on in the background (what it brings is offered as a reload)
const quick = sync({ quick: true }).then(r => { if (r.failed.length) console.warn('workshop sync:', r.failed); return r; }).catch(() => null);   /* (offline: the phone's own files) */
const early = await Promise.race([quick, new Promise(res => setTimeout(() => res('late'), 1200))]);

if (Capacitor.isNativePlatform() && liveOn() && early && early !== 'late' && !early.failed?.length) {
    note.textContent = 'ARCANE MAJESTY WORKSHOP · LIVE';
    location.replace(`${serverUrl()}/sculptor.html?ws=live`);
    await new Promise(() => {});   /* (the page is leaving) */
}
const ui = syncUi({ onReload: () => location.reload() });
onStoreChange(() => ui.refresh());
if (Capacitor.isNativePlatform()) {
    // the back button never closes the app (unsaved sculpting stays): it closes the Sync panel, else puts the app aside
    App.addListener('backButton', () => { if (!ui.close()) App.minimizeApp(); });
}
await import('../sculptor/main.js');
/* the Sync button sits in the Sculptor's header, before its menu */
{ const top = document.getElementById('top'), b = document.getElementById('wsBtn'); if (top && b && top.lastElementChild) top.insertBefore(b, top.lastElementChild); }
note.remove();
if (early === 'late') quick.then(r => { if (r?.received) ui.received(r.received); });
// updates from GitHub (the workshop-v… releases, built by .github/workflows/workshop-apk.yml): offered once the Sculptor is up
if (Capacitor.isNativePlatform()) checkForUpdate().then(u => { if (u) { ui.offer(u, () => openDownload(u)); openDownload(u); } });
