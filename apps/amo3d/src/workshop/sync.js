// The Workshop's Sync: the phone's files exchanged with the dev server on the PC (when it can be reached on the LAN).
// 1. what was saved on the phone since the last sync is sent (the PC keeps what it replaces in its own undo history);
// 2. everything else is taken from the PC (/api/wsync: all the Sculptor's files at once), so the phone has the PC's latest.
// Requests go through the app (CapacitorHttp): the page itself (https://localhost) may not reach the PC's http server.
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import * as S from './store.js';
import { VERSION } from '../game/updates.js';

const ROUTE = { cast: '/api/cast', people: '/api/people', library: '/api/library', npc_notes: '/api/npcnotes', roles: '/api/roles' };
export const DEFAULT_SERVER = 'http://192.168.0.153:5190';
export const serverUrl = () => (localStorage.getItem('workshop.server') || DEFAULT_SERVER).replace(/\/+$/, '');

async function http(method, path, data, timeout = 20000) {
    const url = serverUrl() + path;
    if (Capacitor.isNativePlatform()) {
        const r = await CapacitorHttp.request({ method, url, headers: { 'Content-Type': 'application/json' }, data: data ?? undefined, connectTimeout: Math.min(timeout, 4000), readTimeout: timeout });
        return { status: r.status, data: typeof r.data === 'string' ? (() => { try { return JSON.parse(r.data); } catch { return r.data; } })() : r.data };
    }
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
    try {
        const r = await (window.__realFetch ?? fetch)(url, { method, headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined, signal: ctl.signal });
        return { status: r.status, data: await r.json().catch(() => null) };
    } finally { clearTimeout(t); }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Sync now. → { sent, received, failed: [messages] } — throws when the PC cannot be reached. */
export async function sync({ quick = false } = {}) {
    const first = await http('GET', '/api/wsync', null, quick ? 3000 : 20000);   // (reachable? and the PC's own files)
    if (first.status !== 200 || !first.data?.layers) throw new Error(first.status === 404 ? 'the dev server has no /api/wsync yet (update it)' : `the PC answered ${first.status}`);
    let sent = 0, received = 0; const failed = [];
    for (const [k, f] of S.entries()) {
        if (!f.dirty) continue;
        const [kind, a, b] = k.split(':');
        let r;
        try {
            if (kind === 'L') r = f.deleted ? { status: 200 } : await http('POST', '/api/v2layer', { layer: a, points: f.data });
            else if (kind === 'A') r = f.deleted ? await http('POST', '/api/v2alts', { action: 'delete', layer: a, alt: b }) : await http('POST', '/api/v2layer', { layer: a, alt: b, points: f.data });
            else if (kind === 'J') r = f.deleted ? await http('DELETE', ROUTE[a], { id: b }) : await http('POST', ROUTE[a], f.data);
        } catch (e) { failed.push(`${k}: ${e.message ?? e}`); continue; }
        if (r && (r.status < 300 || (f.deleted && r.status === 404))) { S.clean(k); sent++; }
        else failed.push(`${k.replace(/^.:/, '').replace(':', ' › ')}: ${r?.data?.error ?? r?.status}`);
    }
    const snap = sent ? (await http('GET', '/api/wsync')).data : first.data;
    if (!snap?.layers) throw new Error('the PC stopped answering');
    const theirs = new Map();
    for (const [n, d] of Object.entries(snap.layers)) theirs.set(`L:${n}`, d);
    for (const [n, alts] of Object.entries(snap.alts ?? {})) for (const [a, d] of Object.entries(alts)) theirs.set(`A:${n}:${a}`, d);
    for (const [label, list] of Object.entries(snap.json ?? {})) for (const d of list) if (d?.id) theirs.set(`J:${label}:${d.id}`, d);
    const mine = new Map(S.entries());
    for (const [k, d] of theirs) { const f = mine.get(k); if (f?.dirty) continue; if (!f || !same(f.data, d)) { S.put(k, d, { dirty: false }); received++; } }
    for (const [k, f] of mine) if (!f.dirty && !theirs.has(k)) { S.remove(k, { dirty: false }); received++; }
    S.setMeta('M:lastSync', Date.now());
    return { sent, received, failed };
}

// the Sync button (bottom left) and its panel
export function syncUi({ onReload }) {
    const css = document.createElement('style');
    css.textContent = `#lnkForge,#lnkGame{display:none!important}
#wsBtn{position:fixed;left:8px;bottom:8px;z-index:60;font:500 12px var(--font);padding:6px 11px;border-radius:8px;border:1px solid var(--line2);background:var(--panel);color:var(--text)}
#wsBtn b{display:inline-block;min-width:16px;margin-left:6px;padding:0 4px;border-radius:8px;background:var(--accent);color:#fff;font-weight:600}
#wsPanel{position:fixed;left:8px;bottom:48px;z-index:61;width:min(340px,calc(100vw - 16px));box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid var(--line2);background:var(--panel);color:var(--text);font:13px var(--font);box-shadow:0 12px 32px #0009;display:none}
#wsPanel.on{display:block}#wsPanel input{width:100%;box-sizing:border-box;margin:4px 0 8px;padding:6px;font:13px monospace;background:var(--bg);color:var(--text);border:1px solid var(--line2);border-radius:8px}
#wsPanel button{font:500 13px var(--font);height:34px;padding:0 12px;margin:0 6px 6px 0;border-radius:8px;border:1px solid var(--line2);background:var(--btn);color:var(--text)}#wsPanel #wsSync{background:linear-gradient(color-mix(in srgb, var(--accent) 85%, #fff),color-mix(in srgb, var(--accent) 85%, #000));color:#fff;border-color:color-mix(in srgb, var(--hi) 66%, transparent)}
#top #wsBtn{position:static;height:36px;padding:0 12px;margin-right:6px;flex:none}
#wsPanel{top:58px;right:10px;bottom:auto;left:auto}
#wsPanel .msg{white-space:pre-wrap;font-size:13px;color:var(--dim);max-height:30vh;overflow:auto}`;
    document.head.append(css);
    const btn = document.createElement('button'); btn.id = 'wsBtn';
    const panel = document.createElement('div'); panel.id = 'wsPanel';
    panel.innerHTML = `<div style="font:600 12px var(--font);letter-spacing:.2em;margin-bottom:8px">ARCANE MAJESTY WORKSHOP <span style="font-size:12px;opacity:.7">${VERSION}</span></div>
<div>Your models are kept on this phone. Sync exchanges them with your PC's dev server when it is running and on the same Wi-Fi.</div>
<label style="display:block;margin-top:8px">PC address</label><input id="wsUrl" spellcheck="false" autocapitalize="off">
<button id="wsSync">Sync now</button><button id="wsLive"></button><button id="wsUpd" style="display:none"></button><button id="wsReload" style="display:none">Reload models</button><button id="wsClose">Close</button><div class="msg" id="wsMsg"></div>`;
    document.body.append(btn, panel);
    const $ = id => panel.querySelector(id), msg = $('#wsMsg'), url = $('#wsUrl');
    url.value = serverUrl();
    url.onchange = () => localStorage.setItem('workshop.server', url.value.trim() || DEFAULT_SERVER);
    const ago = t => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(); };
    const refresh = (status = false) => { const n = S.dirtyCount(); btn.innerHTML = `⇅ Sync${n ? `<b>${n}</b>` : ''}`; if (status) msg.textContent = `${n ? `${n} change${n > 1 ? 's' : ''} saved on the phone, not yet on the PC.` : 'Everything saved here is on the PC too.'}\nLast sync: ${ago(S.getMeta('M:lastSync'))}.`; };
    let busy = false;
    btn.onclick = () => { panel.classList.toggle('on'); if (!busy) refresh(true); };
    $('#wsClose').onclick = () => { panel.classList.remove('on'); };
    $('#wsReload').onclick = () => onReload();
    /* (2026-12-17, D5) live: the PC's own Sculptor (its latest code) whenever the PC answers at start — or the app's copy */
    const live = $('#wsLive'), showLive = () => { const on = localStorage.getItem('workshop.live') !== 'off'; live.textContent = on ? 'Live from the PC: on' : 'Live from the PC: off'; live.title = on ? 'At start, when your PC answers, the app opens its Sculptor (the latest code, saving straight there)' : 'The app always uses its own copy'; };
    live.onclick = () => { if (localStorage.getItem('workshop.live') === 'off') { localStorage.removeItem('workshop.live'); showLive(); onReload(); } else { localStorage.setItem('workshop.live', 'off'); showLive(); } };
    showLive();
    $('#wsSync').onclick = async () => {
        if (busy) return; busy = true; msg.textContent = `Syncing with ${serverUrl()}…`;
        try {
            const r = await sync();
            msg.textContent = `Sent ${r.sent}, received ${r.received}.` + (r.failed.length ? `\nNot sent (kept on the phone):\n${r.failed.join('\n')}` : '') + (r.received ? '\nReload the models to see what came from the PC (save your work first).' : '');
            $('#wsReload').style.display = r.received ? '' : 'none';
        } catch (e) { msg.textContent = `Could not reach the PC at ${serverUrl()}: ${e.message ?? e}.\nIs the dev server running, and the phone on the same Wi-Fi?`; }
        busy = false; refresh();
    };
    refresh();
    const offer = (u, go) => { const b = $('#wsUpd'); b.textContent = `Update to ${u.version}`; b.style.display = ''; b.onclick = go; };
    const received = n => { msg.textContent = `${n} file${n > 1 ? 's' : ''} came from the PC after the models were loaded.\nReload the models to see them (save your work first).`; $('#wsReload').style.display = ''; panel.classList.add('on'); };
    return { refresh, offer, received, close: () => { const was = panel.classList.contains('on'); panel.classList.remove('on'); return was; } };
}
