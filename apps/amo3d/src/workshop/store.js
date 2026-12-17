// The Arcane Majesty Workshop (2026-12-16, the user: "a standalone android app for the sculptor … save local models to
// work on them offline, and that does not refresh when I reply to messenger"): the Sculptor's files kept on the phone.
// Every file the dev server keeps for the Sculptor — the shape layers, their work versions, the cast, people, Library
// and NPC notes files — lives here (IndexedDB), seeded from the build on first launch and exchanged with the PC by Sync
// (sync.js). Keys: L:<layer> · A:<layer>:<alt> · J:<label>:<id>; each { data, mtime, dirty, deleted? }; H:<key> holds
// the last saves of a file (every save undoable, as on the PC: the last 15).
const SEED_L = import.meta.glob('../content/models/v2/layers/*.json', { eager: true, import: 'default' });
const SEED_A = import.meta.glob('../content/models/v2/layers/alt/*/*.json', { eager: true, import: 'default' });
const SEED_J = {
    cast: import.meta.glob('../content/cast/*.json', { eager: true, import: 'default' }),
    people: import.meta.glob('../content/people/*.json', { eager: true, import: 'default' }),
    library: import.meta.glob('../content/library/*.json', { eager: true, import: 'default' }),
    npc_notes: import.meta.glob('../content/npc_notes/*.json', { eager: true, import: 'default' }),
};
export const HIST_KEEP = 15;
const base = p => p.replace(/^.*\/|\.json$/g, '');

const files = new Map(), hist = new Map();
let db = null;
const idb = (mode, fn) => new Promise((res, rej) => { const t = db.transaction('kv', mode); const r = fn(t.objectStore('kv')); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); });
const persist = (k, v) => idb('readwrite', s => (v === undefined ? s.delete(k) : s.put(v, k))).catch(e => console.warn('workshop: not stored', k, e));

export async function loadStore() {
    db = await new Promise((res, rej) => { const r = indexedDB.open('am-workshop', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise((res, rej) => { const t = db.transaction('kv'), s = t.objectStore('kv'), out = []; const c = s.openCursor(); c.onsuccess = () => { const cur = c.result; if (!cur) return res(out); out.push([cur.key, cur.value]); cur.continue(); }; c.onerror = () => rej(c.error); });
    for (const [k, v] of all) (k.startsWith('H:') ? hist : k.startsWith('M:') ? meta : files).set(k, v);
    if (!meta.get('M:seeded')) {   // first launch: the files as they were when the app was built
        const now = Date.now();
        for (const [p, d] of Object.entries(SEED_L)) put(`L:${base(p)}`, d, { dirty: false, mtime: now });
        for (const [p, d] of Object.entries(SEED_A)) { const m = p.match(/alt\/([^/]+)\/([^/]+)\.json$/); if (m) put(`A:${m[1]}:${m[2]}`, d, { dirty: false, mtime: now }); }
        for (const [label, g] of Object.entries(SEED_J)) for (const d of Object.values(g)) if (d?.id) put(`J:${label}:${d.id}`, d, { dirty: false, mtime: now });
        setMeta('M:seeded', now);
    }
}

const meta = new Map();
export const getMeta = k => meta.get(k);
export function setMeta(k, v) { meta.set(k, v); persist(k, v); }

export const get = k => { const f = files.get(k); return f && !f.deleted ? f.data : undefined; };
export function put(k, data, { dirty = true, mtime = Date.now() } = {}) { const f = { data, mtime, dirty }; files.set(k, f); persist(k, f); }
export function remove(k, { dirty = true } = {}) {
    if (!files.has(k)) return;
    if (dirty) { const f = { data: null, mtime: Date.now(), dirty: true, deleted: true }; files.set(k, f); persist(k, f); }
    else { files.delete(k); persist(k, undefined); }
}
export const entries = () => [...files.entries()];
export const dirtyCount = () => [...files.values()].filter(f => f.dirty).length;
export function clean(k) { const f = files.get(k); if (!f) return; if (f.deleted) { files.delete(k); persist(k, undefined); } else { f.dirty = false; persist(k, f); } }

// the saves of a file, oldest first
export function keepHistory(k) {
    const cur = get(k); if (cur === undefined) return;
    const h = [...(hist.get(`H:${k}`) ?? []), JSON.stringify(cur)].slice(-HIST_KEEP);
    hist.set(`H:${k}`, h); persist(`H:${k}`, h);
}
export const historyCount = k => (hist.get(`H:${k}`) ?? []).length;
export function popHistory(k) {
    const h = [...(hist.get(`H:${k}`) ?? [])]; if (!h.length) return undefined;
    const last = JSON.parse(h.pop()); hist.set(`H:${k}`, h); persist(`H:${k}`, h); return last;
}

// the layers and the files of a kind, as the game's modules read them from the build (the hooks in base.js, people.js,
// clones.js and the Sculptor's cast: what the phone has replaces what the app was built with)
export function overlay(kind, obj) {
    if (kind === 'layers') {
        for (const [k, f] of files) if (k.startsWith('L:')) { const n = k.slice(2); if (f.deleted) delete obj[n]; else obj[n] = f.data; }
        return obj;
    }
    const label = { cast: 'cast', people: 'people', clones: 'library', roles: 'roles' }[kind]; if (!label) return obj;
    for (const [k, f] of files) {
        if (!k.startsWith(`J:${label}:`)) continue;
        const id = k.slice(label.length + 3);
        if (f.deleted) { delete obj[id]; continue; }
        if (kind === 'cast' && !f.data?.look) continue;
        if (kind === 'clones' && !f.data?.base) continue;
        obj[id] = f.data;
    }
    return obj;
}
