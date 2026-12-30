import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { networkInterfaces } from 'node:os';
import { execFileSync } from 'node:child_process';

const rules = fileURLToPath(new URL('../../packages/rules/index.js', import.meta.url));
const castDir = fileURLToPath(new URL('./src/content/cast', import.meta.url));
const regionDir = fileURLToPath(new URL('./src/content/regions', import.meta.url));
const mobNotesDir = fileURLToPath(new URL('./src/content/mob_notes', import.meta.url));   // the Bestiary page's notes
const npcNotesDir = fileURLToPath(new URL('./src/content/npc_notes', import.meta.url));
const libraryDir = fileURLToPath(new URL('./src/content/library', import.meta.url));
const rolesDir = fileURLToPath(new URL('./src/content/roles', import.meta.url));   /* (2026-12-17, Sculptor dressing D4) the roles: the archetypes overridden, renamed, hidden or added, one file each */
const peopleDir = fileURLToPath(new URL('./src/content/people', import.meta.url));   // the character layer of the villagers and story people (content/people.js, 2026-12-09)   // the Library's clones (LIBRARY_PLAN phase 2)
const itemNotesDir = fileURLToPath(new URL('./src/content/item_notes', import.meta.url));   // the Library's notes on world objects and equipment   // the Forge's notes on each NPC
const biomesDir = fileURLToPath(new URL('./src/content/world/biomes', import.meta.url));
const biomeMapsDir = fileURLToPath(new URL('./src/content/world/biome_maps', import.meta.url));

// Dev-only: the map baker (tools/bake_map.mjs → src/game/mapbake.js) saves the world map's pre-rendered tiles here.
const mapDir = fileURLToPath(new URL('./public/map', import.meta.url));
const landDir = fileURLToPath(new URL('./public/land', import.meta.url)), bakedDir = fileURLToPath(new URL('./src/content/world/baked', import.meta.url));
function mapBakeApi() {
    return {
        name: 'map-bake-api',
        configureServer(server) {
            server.middlewares.use('/api/landbake', (req, res) => {   // the baked land (tools/bake_land.mjs → src/game/landbake.js) → public/land/
                if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
                const file = new URL(req.url, 'http://x').searchParams.get('file') ?? '';
                if (!/^[a-z0-9_]+\/[A-Za-z0-9_.-]+\.(land|json)$/.test(file) || file.includes('..')) { res.statusCode = 400; return res.end('bad file'); }
                const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
                    const body = Buffer.concat(chunks), out = file.startsWith('memo/') ? join(bakedDir, file.slice(5)) : join(landDir, file);   // (memo/: results kept with the land, imported by the game: src/content/world/baked/)
                    mkdirSync(join(out, '..'), { recursive: true });
                    writeFileSync(out, body);
                    res.end('ok');
                });
            });
            server.middlewares.use('/api/mapbake', (req, res) => {
                if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
                const file = new URL(req.url, 'http://x').searchParams.get('file') ?? '';
                if (!/^[a-z0-9_]+\/[A-Za-z0-9_./-]+\.(webp|json)$/.test(file) || file.includes('..')) { res.statusCode = 400; return res.end('bad file'); }
                const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
                    const body = Buffer.concat(chunks).toString(), out = join(mapDir, file);
                    mkdirSync(join(out, '..'), { recursive: true });
                    writeFileSync(out, file.endsWith('.json') ? body : Buffer.from(body.replace(/^data:[^,]+,/, ''), 'base64'));
                    res.end('ok');
                });
            });
        },
    };
}

// Dev-only: the Sculptor's Blender round trip saves points moved by hand here (src/content/models/v2/edits_<sex>.json).
// Writes are accepted when the request is addressed to this machine — localhost or one of its own network addresses (so
// the Lab can be used from another computer on the LAN, Blender there) — never via a foreign hostname (DNS rebinding).
const v2Dir = fileURLToPath(new URL('./src/content/models/v2', import.meta.url));
function v2EditsApi() {
    const own = () => new Set(['localhost', '127.0.0.1', '[::1]', ...Object.values(networkInterfaces()).flat().filter(Boolean).map(i => (i.family === 'IPv6' ? `[${i.address}]` : i.address))]);
    const hostOf = h => (h ?? '').replace(/:\d+$/, '');
    return {
        name: 'v2-edits-api',
        // (2026-11-27, the user: "make the Sculptor reload less often — live"): a layer written by the Sculptor reloads no
        // page — the Sculptor puts it into the running page itself (models/v2/base.js applyLayer)
        handleHotUpdate(ctx) {   // (the layers and the Library's clones: their cached modules refreshed — a later page load gets the new file — but no page reloaded: the Sculptor and the Library apply them themselves)
            if (/[\\/]models[\\/]v2[\\/]layers[\\/].*\.json$/.test(ctx.file) || /[\\/]content[\\/](library|people|cast)[\\/].*\.json$/.test(ctx.file)) {
                const G = ctx.server.moduleGraph, owners = [join(v2Dir, 'base.js'), fileURLToPath(new URL('./src/content/clones.js', import.meta.url)), fileURLToPath(new URL('./src/content/people.js', import.meta.url))];   // (the files that list them: their glob re-read — a new file too)
                for (const m of [...ctx.modules, ...owners.flatMap(f => [...(G.getModulesByFile(f) ?? [])])]) { G.invalidateModule(m); for (const imp of m.importers) G.invalidateModule(imp); }
                return [];
            }
        },
        configureServer(server) {
            server.middlewares.use('/api/v2edits', (req, res) => {
                const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
                const ok = own();
                if (!ok.has(hostOf(req.headers.host))) return send(403, { error: 'only when reached as this machine' });
                if (req.method === 'GET') {
                    const sex = new URL(req.url, 'http://x').searchParams.get('sex');
                    if (!['male', 'female'].includes(sex)) return send(400, { error: 'sex' });
                    return send(200, JSON.parse(readFileSync(join(v2Dir, `edits_${sex}.json`), 'utf8')));
                }
                if (req.method !== 'POST') return send(405, { error: 'GET or POST' });
                const origin = req.headers.origin;
                if (origin && (!ok.has(hostOf(new URL(origin).host)) || new URL(origin).host !== req.headers.host)) return send(403, { error: 'cross-origin write refused' });
                if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(415, { error: 'JSON only' });
                let raw = '';
                req.on('data', c => { raw += c; if (raw.length > 2_000_000) req.destroy(); });
                req.on('end', () => {
                    try {
                        const { sex, edits } = JSON.parse(raw);
                        if (!['male', 'female'].includes(sex) || !edits || typeof edits !== 'object' || Array.isArray(edits)) return send(400, { error: 'bad body' });
                        const keyRe = /^-?\d+\.\d{4},-?\d+\.\d{4},-?\d+\.\d{4}$/, out = {};
                        const entries = Object.entries(edits);
                        if (entries.length > 20000) return send(400, { error: 'too many points' });
                        for (const [k, v] of entries) {
                            if (!keyRe.test(k) || !Array.isArray(v) || v.length !== 3 || !v.every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 10)) return send(400, { error: `bad point ${k}` });
                            out[k] = v;
                        }
                        writeFileSync(join(v2Dir, `edits_${sex}.json`), JSON.stringify(out, null, 0) + '\n');
                        send(200, { ok: true, points: entries.length });
                    } catch { send(400, { error: 'bad JSON' }); }
                });
            });
            // The shape layers (docs/3d/characters/LAYERS_PLAN.md): models/v2/layers/<layer>.json — { structural key: [dx, dy, dz] }
            // the layers: every file in layers/ (the characters' and each creature kind's — LAYERS_PLAN step 6), looked up live
            const LAYER_NAMES = { includes: l => typeof l === 'string' && /^[a-z0-9_]{2,40}$/.test(l) && (existsSync(join(v2Dir, 'layers', `${l}.json`)) || existsSync(join(libraryDir, `${l}.json`)) || /^(prop|weapon|tree|house|mob|piece|hair|beard|ears|garment)_[a-z0-9_]+$/.test(l)),   /* (2026-12-02: a wrapped mob's, a character piece's — SCULPTOR_EVERYTHING_PLAN) */   /* (a prop's or weapon's own layer: made on its first save — LIBRARY_PLAN phase 3) */   /* (or a Library clone's own layer — created on its first save) */ map: f => [...new Set([...readdirSync(join(v2Dir, 'layers')).filter(n => n.endsWith('.json')).map(n => n.slice(0, -5)), ...(existsSync(join(v2Dir, 'layers', 'alt')) ? readdirSync(join(v2Dir, 'layers', 'alt')) : [])])].map(f) },   /* (and a layer with versions but no file of its own yet — a weapon never applied to the game: 2026-12-09, the staff's editor reloaded forever, its work version never listed) */
                ALT_RE = /^[a-z0-9_-]{1,40}$/;
            const layerFile = (layer, alt) => alt ? join(v2Dir, 'layers', 'alt', layer, `${alt}.json`) : join(v2Dir, 'layers', `${layer}.json`);
            // Each save keeps the version it replaces (layers/history/<layer>[~alt]/<time>.json, the last 15; not in git), so the
            // Sculptor can take saves back one by one — /api/v2undo: GET ?layer=&alt= → { count }, POST { layer, alt } restores the last
            const HIST_KEEP = 15;
            const histDir = (layer, alt) => join(v2Dir, 'layers', 'history', alt ? `${layer}~${alt}` : layer);
            const keepHistory = (layer, alt) => {
                try {
                    const f = layerFile(layer, alt); if (!existsSync(f)) return;
                    const d = histDir(layer, alt); mkdirSync(d, { recursive: true });
                    writeFileSync(join(d, `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`), readFileSync(f, 'utf8'));
                    const all = readdirSync(d).filter(n => n.endsWith('.json')).sort();
                    for (const n of all.slice(0, Math.max(0, all.length - HIST_KEEP))) { try { unlinkSync(join(d, n)); } catch {} }
                } catch { /* history is best-effort: never block a save */ }
            };
            const history = (layer, alt) => { const d = histDir(layer, alt); return existsSync(d) ? readdirSync(d).filter(n => n.endsWith('.json')).sort() : []; };
            // (2026-12-16) the Workshop app's Sync: every file the Sculptor keeps, at once — the layers, their work versions, and
            // the cast, people, Library and NPC notes files (src/workshop/sync.js); read only (the app sends its saves through the routes below)
            server.middlewares.use('/api/wsync', (req, res) => {
                const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
                if (!own().has(hostOf(req.headers.host))) return send(403, { error: 'only when reached as this machine' });
                if (req.method !== 'GET') return send(405, { error: 'GET' });
                const read = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
                const jsons = d => (existsSync(d) ? readdirSync(d).filter(n => n.endsWith('.json')) : []);
                const L = join(v2Dir, 'layers'), A = join(L, 'alt'), out = { layers: {}, alts: {}, json: {} };
                for (const n of jsons(L)) { const d = read(join(L, n)); if (d) out.layers[n.slice(0, -5)] = d; }
                for (const l of existsSync(A) ? readdirSync(A) : []) for (const n of jsons(join(A, l))) { const d = read(join(A, l, n)); if (d) (out.alts[l] ??= {})[n.slice(0, -5)] = d; }
                for (const [label, dir] of [['cast', castDir], ['people', peopleDir], ['library', libraryDir], ['npc_notes', npcNotesDir], ['roles', rolesDir]]) out.json[label] = jsons(dir).map(n => read(join(dir, n))).filter(d => d?.id);
                send(200, out);
            });
            server.middlewares.use('/api/v2undo', (req, res) => {
                const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
                const ok = own();
                if (!ok.has(hostOf(req.headers.host))) return send(403, { error: 'only when reached as this machine' });
                if (req.method === 'GET') {
                    const q = new URL(req.url, 'http://x').searchParams, layer = q.get('layer'), alt = q.get('alt') || null;
                    if (!LAYER_NAMES.includes(layer) || (alt && !ALT_RE.test(alt))) return send(400, { error: 'layer' });
                    return send(200, { count: history(layer, alt).length });
                }
                if (req.method !== 'POST') return send(405, { error: 'GET or POST' });
                const origin = req.headers.origin;
                if (origin && (!ok.has(hostOf(new URL(origin).host)) || new URL(origin).host !== req.headers.host)) return send(403, { error: 'cross-origin write refused' });
                if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(415, { error: 'JSON only' });
                let raw = '';
                req.on('data', c => { raw += c; if (raw.length > 10_000) req.destroy(); });
                req.on('end', () => {
                    try {
                        const { layer, alt = null } = JSON.parse(raw);
                        if (!LAYER_NAMES.includes(layer) || (alt && !ALT_RE.test(alt))) return send(400, { error: 'bad body' });
                        const h = history(layer, alt); if (!h.length) return send(404, { error: 'nothing to undo' });
                        const last = join(histDir(layer, alt), h.at(-1));
                        writeFileSync(layerFile(layer, alt), readFileSync(last, 'utf8')); unlinkSync(last);
                        send(200, { ok: true, count: h.length - 1 });
                    } catch { send(400, { error: 'bad JSON' }); }
                });
            });
            server.middlewares.use('/api/v2layer', (req, res) => {
                const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
                const ok = own();
                if (!ok.has(hostOf(req.headers.host))) return send(403, { error: 'only when reached as this machine' });
                if (req.method === 'GET') {
                    const q = new URL(req.url, 'http://x').searchParams, layer = q.get('layer'), alt = q.get('alt');
                    if (!LAYER_NAMES.includes(layer) || (alt && !ALT_RE.test(alt))) return send(400, { error: 'layer' });
                    const f = layerFile(layer, alt); if (!existsSync(f)) return alt ? send(404, { error: 'no such alternate' }) : send(200, {});   /* (a layer not saved yet: empty) */
                    return send(200, JSON.parse(readFileSync(f, 'utf8')));
                }
                if (req.method !== 'POST') return send(405, { error: 'GET or POST' });
                const origin = req.headers.origin;
                if (origin && (!ok.has(hostOf(new URL(origin).host)) || new URL(origin).host !== req.headers.host)) return send(403, { error: 'cross-origin write refused' });
                if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(415, { error: 'JSON only' });
                let raw = '';
                req.on('data', c => { raw += c; if (raw.length > 2_000_000) req.destroy(); });
                req.on('end', () => {
                    try {
                        const { layer, points, alt } = JSON.parse(raw);
                        if (alt != null && !ALT_RE.test(alt)) return send(400, { error: 'bad alternate name' });
                        if (!LAYER_NAMES.includes(layer) || !points || typeof points !== 'object' || Array.isArray(points)) return send(400, { error: 'bad body' });
                        const keyRe = /^[a-z]+\.[A-Za-z0-9.?-]{1,40}$/, out = {}, entries = Object.entries(points);
                        if (entries.length > 20000) return send(400, { error: 'too many points' });
                        for (const [k, v] of entries) {
                            if (k === '@size') {   // a prop's sizes: [width, height, depth] (2026-11-28)
                                if (!Array.isArray(v) || v.length !== 3 || !v.every(n => typeof n === 'number' && n > 0.05 && n < 20)) return send(400, { error: 'bad @size' });
                                out[k] = v; continue;
                            }
                            if (k === '@face') {   // the eyes, brows and mouth moved and sized (2026-12-07): { eyeX…: metres, eyeS…: sizes, noMouth: true/false (2026-12-13) }
                                const OFF = ['eyeX', 'eyeY', 'browX', 'browY', 'mouthY'], K = ['eyeS', 'browS', 'mouthW', 'mouthH'];
                                if (!v || typeof v !== 'object' || Array.isArray(v) || !Object.entries(v).every(([fk, n]) => (fk === 'noMouth' && typeof n === 'boolean') || typeof n === 'number' && ((OFF.includes(fk) && Math.abs(n) < 0.04) || (K.includes(fk) && n > 0.3 && n < 3)))) return send(400, { error: 'bad @face' });
                                out[k] = v; continue;
                            }
                            if (k === '@fist') {   // the hands' grips moved (2026-12-13): { R: [x, y, z], L: [x, y, z] } metres in the forearm's frame
                                if (!v || typeof v !== 'object' || Array.isArray(v) || !Object.entries(v).every(([h, d]) => ['R', 'L'].includes(h) && Array.isArray(d) && d.length === 3 && d.every(n => typeof n === 'number' && Math.abs(n) < 0.25))) return send(400, { error: 'bad @fist' });
                                out[k] = v; continue;
                            }
                            if (k === '@hold') {   // a weapon held in the hand (2026-12-13): { at: [x, y, z] metres, rot: [x, y, z] radians }
                                const ok = (a, lim) => Array.isArray(a) && a.length === 3 && a.every(n => typeof n === 'number' && Math.abs(n) <= lim);
                                if (!v || typeof v !== 'object' || Array.isArray(v) || !ok(v.at ?? [0, 0, 0], 0.3) || !ok(v.rot ?? [0, 0, 0], 3.2) || Object.keys(v).some(x => !['at', 'rot'].includes(x))) return send(400, { error: 'bad @hold' });
                                out[k] = v; continue;
                            }
                            if (k === '@facing') {   // faces turned round (2026-12-14): ['key|key|key'…]
                                if (!Array.isArray(v) || v.length > 20000 || !v.every(fk => typeof fk === 'string' && fk.split('|').length === 3 && fk.split('|').every(t => keyRe.test(t)))) return send(400, { error: 'bad @facing' });
                                out[k] = v; continue;
                            }
                            if (k === '@paint') {   // painted faces: { 'key|key|key': '#rrggbb' | null } (2026-11-27)
                                if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length > 20000 || !Object.entries(v).every(([fk, c]) => fk.split('|').length === 3 && fk.split('|').every(t => keyRe.test(t)) && (c === null || /^#[0-9a-f]{6}$/i.test(c)))) return send(400, { error: 'bad @paint' });
                                out[k] = v; continue;
                            }
                            if (k === '@topo') {   // the added and removed points: [['add' | 'remove', key, key]…]
                                if (!Array.isArray(v) || v.length > 2000 || !v.every(op => Array.isArray(op) && (op.length === 3 || (op.length === 4 && Number.isSafeInteger(op[3]))) && ['add', 'remove', 'flip'].includes(op[0]) && keyRe.test(op[1]) && keyRe.test(op[2]))) return send(400, { error: 'bad @topo' });
                                out[k] = v; continue;
                            }
                            if (!keyRe.test(k) || !Array.isArray(v) || v.length !== 3 || !v.every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 5)) return send(400, { error: `bad point ${k}` });
                            out[k] = v;
                        }
                        if (alt) mkdirSync(join(v2Dir, 'layers', 'alt', layer), { recursive: true });
                        keepHistory(layer, alt);
                        try { writeFileSync(layerFile(layer, alt), JSON.stringify(out) + '\n'); }
                        catch (e) { return send(500, { error: `save failed: ${e.message ?? e}` }); }
                        send(200, { ok: true, points: entries.length });
                    } catch { send(400, { error: 'bad JSON' }); }
                });
            });
            // Alternates (the Sculptor): other versions of a layer to work on — layers/alt/<layer>/<name>.json, never built into
            // the game until made active. GET → { layer: [names] }; POST { action: 'activate' | 'delete', layer, alt }:
            // activate puts the alternate in the layer's place and keeps what was active as an alternate (was_active_<time>);
            // create and apply: below (the Sculptor's work versions, 2026-12-09).
            server.middlewares.use('/api/v2alts', (req, res) => {
                const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
                const ok = own();
                if (!ok.has(hostOf(req.headers.host))) return send(403, { error: 'only when reached as this machine' });
                const list = () => Object.fromEntries(LAYER_NAMES.map(l => { const d = join(v2Dir, 'layers', 'alt', l); return [l, existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), statSync(join(d, f)).mtimeMs]).sort((x, y) => y[1] - x[1]).map(x => x[0]) : []]; }));   /* (newest first: the last worked on opens by default) */
                if (req.method === 'GET') return send(200, list());
                if (req.method !== 'POST') return send(405, { error: 'GET or POST' });
                const origin = req.headers.origin;
                if (origin && (!ok.has(hostOf(new URL(origin).host)) || new URL(origin).host !== req.headers.host)) return send(403, { error: 'cross-origin write refused' });
                if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(415, { error: 'JSON only' });
                let raw = '';
                req.on('data', c => { raw += c; if (raw.length > 10_000) req.destroy(); });
                req.on('end', () => {
                    try {
                        const { action, layer, alt } = JSON.parse(raw);
                        if (!LAYER_NAMES.includes(layer) || !ALT_RE.test(alt ?? '')) return send(400, { error: 'bad body' });
                        const stamp = () => { const t = new Date(), pad = n => String(n).padStart(2, '0'); return `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}_${pad(t.getHours())}${pad(t.getMinutes())}${pad(t.getSeconds())}`; };
                        // (2026-12-09, the user: "the active must NEVER be the edited variant") create: a work version made from what
                        // the game uses (if it has none of that name); apply: the work version COPIED into the game's place (it stays
                        // the work version), the game's previous one kept as game_<time> — every model's history of what the game used
                        if (action === 'create') {
                            const f0 = layerFile(layer, alt); if (existsSync(f0)) return send(200, { ok: true, existed: true, alts: list() });
                            mkdirSync(join(v2Dir, 'layers', 'alt', layer), { recursive: true });
                            writeFileSync(f0, existsSync(layerFile(layer)) ? readFileSync(layerFile(layer), 'utf8') : '{}\n');
                            return send(200, { ok: true, alts: list() });
                        }
                        const f = layerFile(layer, alt); if (!existsSync(f)) return send(404, { error: 'no such alternate' });
                        /* (a weapon's hold, saved from a body's editor into the game's file: kept when a work version without one is applied) */
                        const keepHold = (() => { try { return JSON.parse(readFileSync(layerFile(layer), 'utf8'))['@hold'] ?? null; } catch { return null; } })();
                        const withHold = (txt, H) => { if (!H) return txt; try { const d = JSON.parse(txt); if (d['@hold']) return txt; d['@hold'] = H; return JSON.stringify(d) + '\n'; } catch { return txt; } };
                        if (action === 'apply') {
                            const keep = `game_${stamp()}`;
                            if (existsSync(layerFile(layer))) writeFileSync(layerFile(layer, keep), readFileSync(layerFile(layer), 'utf8'));
                            writeFileSync(layerFile(layer), withHold(readFileSync(f, 'utf8'), keepHold));
                            return send(200, { ok: true, kept: keep, alts: list() });
                        }
                        if (action === 'delete') { unlinkSync(f); return send(200, { ok: true, alts: list() }); }
                        if (action !== 'activate') return send(400, { error: 'action' });
                        const t = new Date(), pad = n => String(n).padStart(2, '0');
                        const keep = `was_active_${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}_${pad(t.getHours())}${pad(t.getMinutes())}${pad(t.getSeconds())}`;
                        writeFileSync(layerFile(layer, keep), readFileSync(layerFile(layer), 'utf8'));
                        writeFileSync(layerFile(layer), withHold(readFileSync(f, 'utf8'), keepHold)); unlinkSync(f);
                        send(200, { ok: true, kept: keep, alts: list() });
                    } catch { send(400, { error: 'bad JSON' }); }
                });
            });
        },
    };
}

// Dev-only APIs: the Forge's cast (src/content/cast) and the editor's regions (src/content/regions).
// GET lists the JSON files, POST saves one as <id>.json.
// (2026-12-09) the cast and people files keep their saves' history too (a character's own sculpting and dress — every save
// undoable): .history/<label>/<id>/<time>.json, the last 15, not in git; GET <route>?history=<id> → { count }, POST <route>/undo { id }
const JSON_HIST_KEEP = 15;
function jsonDirApi(route, dir, label, { keepHistory = false } = {}) {
    const hdir = id => fileURLToPath(new URL(`./.history/${label}/${id}`, import.meta.url));
    const hist = id => (existsSync(hdir(id)) ? readdirSync(hdir(id)).filter(n => n.endsWith('.json')).sort() : []);
    return {
        name: `json-api-${label}`,
        configureServer(server) {
            server.middlewares.use(route, (req, res) => {
                const send = (code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
                if (req.method === 'GET' && keepHistory && /[?&]history=/.test(req.url)) {
                    const id = new URL(req.url, 'http://x').searchParams.get('history'); if (!/^[a-z0-9_]{1,40}$/.test(id ?? '')) return send(400, { error: 'bad id' });
                    return send(200, { count: hist(id).length });
                }
                if (req.method === 'GET') {
                    const list = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')));
                    return send(200, list);
                }
                if (req.method === 'POST' || req.method === 'DELETE') {
                    // Only our own pages may write: a JSON body (cross-site forms can't send that without a
                    // CORS preflight, which this server doesn't answer) from this server's own origin.
                    const origin = req.headers.origin;
                    // Only when reached as this machine (blocks DNS-rebinding pages, whose Host is their own name).
                    // (this machine by any of its own names — localhost or its LAN addresses, so the Forge and the editor save from a
                    // phone on the LAN too, 2026-11-26 — never a foreign hostname: DNS rebinding)
                    const own = new Set(['localhost', '127.0.0.1', '[::1]', ...Object.values(networkInterfaces()).flat().filter(Boolean).map(i => (i.family === 'IPv6' ? `[${i.address}]` : i.address))]);
                    const local = h => own.has((h ?? '').replace(/:\d+$/, ''));
                    if (!local(req.headers.host)) return send(403, { error: 'writes only to this machine' });
                    if (origin && !local(new URL(origin).host)) return send(403, { error: 'cross-origin write refused' });
                    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return send(415, { error: 'JSON only' });
                    if (req.method === 'DELETE') {   // (2026-11-27: the Library deletes its clones) — a JSON body { id }
                        if (origin && new URL(origin).host !== req.headers.host) return send(403, { error: 'cross-origin write refused' });
                        let rawD = ''; req.on('data', c => { rawD += c; if (rawD.length > 1000) req.destroy(); });
                        req.on('end', () => { try { const { id } = JSON.parse(rawD); if (!/^[a-z0-9_]{1,40}$/.test(id ?? '')) return send(400, { error: 'bad id' }); const f = join(dir, `${id}.json`); if (!existsSync(f)) return send(404, { error: 'no such file' }); unlinkSync(f); send(200, { deleted: id }); } catch (e) { send(400, { error: String(e.message) }); } });
                        return;
                    }
                    if (origin && new URL(origin).host !== req.headers.host) return send(403, { error: 'cross-origin write refused' });
                    if (keepHistory && /^\/undo\b/.test(req.url)) {   // the last save taken back
                        let rawU = ''; req.on('data', c => { rawU += c; if (rawU.length > 1000) req.destroy(); });
                        req.on('end', () => { try { const { id } = JSON.parse(rawU); if (!/^[a-z0-9_]{1,40}$/.test(id ?? '')) return send(400, { error: 'bad id' }); const h = hist(id); if (!h.length) return send(404, { error: 'nothing to undo' }); const last = join(hdir(id), h.at(-1)); writeFileSync(join(dir, `${id}.json`), readFileSync(last, 'utf8')); unlinkSync(last); send(200, { ok: true, count: h.length - 1 }); } catch (e) { send(400, { error: String(e.message) }); } });
                        return;
                    }
                    let raw = '';
                    req.on('data', c => { raw += c; if (raw.length > 100_000) req.destroy(); });
                    req.on('end', () => {
                        try {
                            const def = JSON.parse(raw);
                            if (!/^[a-z0-9_]{1,40}$/.test(def.id ?? '')) return send(400, { error: 'id must be lowercase letters, digits or _' });
                            const file = join(dir, `${def.id}.json`);
                            if (keepHistory && existsSync(file)) try {   // (best-effort: never blocks a save)
                                mkdirSync(hdir(def.id), { recursive: true }); writeFileSync(join(hdir(def.id), `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.json`), readFileSync(file, 'utf8'));
                                const all = hist(def.id); for (const n of all.slice(0, Math.max(0, all.length - JSON_HIST_KEEP))) { try { unlinkSync(join(hdir(def.id), n)); } catch {} }
                            } catch { /* no history this time */ }
                            writeFileSync(file, `${JSON.stringify(def, null, 2)}\n`);
                            send(200, { saved: `src/content/${label}/${def.id}.json` });
                        } catch (e) { send(400, { error: String(e.message) }); }
                    });
                    return;
                }
                send(405, { error: 'GET, POST or DELETE' });
            });
        },
    };
}

// The release a local build was made after ('' without git tags, as in CI): it is not offered older ones, which Android would refuse.
const baseTag = (() => { try { return execFileSync('git', ['describe', '--tags', '--abbrev=0', '--match', 'amo3d-v*'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } })();

export default defineConfig({
    define: { 'import.meta.env.VITE_BASE_TAG': JSON.stringify(baseTag), 'import.meta.env.VITE_APP_BUILD': JSON.stringify(process.env.AMO_BUILD ?? String(Date.now())) },   // when this app was built: what an update from the server is compared with (game/updates.js)
    base: './',   // relative paths, so the build also runs from a phone's file system (Capacitor)
    resolve: {
        // amo's engine-free rules, shared through packages/rules — no copies.
        alias: { '@rules': rules },
    },
    plugins: [v2EditsApi(), mapBakeApi(), jsonDirApi('/api/cast', castDir, 'cast', { keepHistory: true }), jsonDirApi('/api/region', regionDir, 'regions'), jsonDirApi('/api/mobnotes', mobNotesDir, 'mob_notes'), jsonDirApi('/api/npcnotes', npcNotesDir, 'npc_notes'), jsonDirApi('/api/itemnotes', itemNotesDir, 'item_notes'), jsonDirApi('/api/library', libraryDir, 'library'), jsonDirApi('/api/people', peopleDir, 'people', { keepHistory: true }), jsonDirApi('/api/roles', rolesDir, 'roles', { keepHistory: true }), jsonDirApi('/api/biomes', biomesDir, 'biomes'), jsonDirApi('/api/biomemaps', biomeMapsDir, 'biome_maps')],
    build: {
        target: 'es2022',   // (top-level await: the Library page loads its notes and clones before it lists — WebView/Chrome 89+)
        // (the Sculptor, the Land Editor and its biomes page: dev server only — not in the phone or desktop builds)
        rollupOptions: { input: { main: 'index.html', forge: 'forge.html', bestiary: 'bestiary.html', library: 'library.html', manual: 'manual.html' } },
    },
    server: {
        port: 5190,
        strictPort: true,
        fs: { allow: ['../..'] },
        watch: { ignored: ['**/tools/.out/**', '**/android/**'] },   // screenshots and test browser profiles
    },
});
