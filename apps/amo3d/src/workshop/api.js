// The Workshop's stand-in for the dev server's Sculptor APIs (vite.config.js): the same routes and answers, kept in the
// phone's store (store.js) — the Sculptor runs unchanged, offline. Only /api/… requests are answered here.
import * as S from './store.js';

const JSON_ROUTES = { '/api/cast': 'cast', '/api/people': 'people', '/api/library': 'library', '/api/npcnotes': 'npc_notes', '/api/roles': 'roles' };
const KEEPS_HISTORY = new Set(['cast', 'people', 'roles']);
const ID_RE = /^[a-z0-9_]{1,40}$/, ALT_RE = /^[a-z0-9_-]{1,40}$/, LAYER_RE = /^[a-z0-9_]{2,40}$/;
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const stamp = () => { const t = new Date(), p = n => String(n).padStart(2, '0'); return `${t.getFullYear()}${p(t.getMonth() + 1)}${p(t.getDate())}_${p(t.getHours())}${p(t.getMinutes())}${p(t.getSeconds())}`; };
const lkey = (layer, alt) => (alt ? `A:${layer}:${alt}` : `L:${layer}`);
let onChange = () => {};
export const onStoreChange = f => { onChange = f; };

function altList() {
    const out = {}, times = {};
    for (const [k, f] of S.entries()) {
        if (f.deleted) continue;
        if (k.startsWith('L:')) out[k.slice(2)] ??= [];
        else if (k.startsWith('A:')) { const [, layer, alt] = k.split(':'); (out[layer] ??= []).push(alt); times[k] = f.mtime; }
    }
    for (const [layer, l] of Object.entries(out)) l.sort((a, b) => (times[`A:${layer}:${b}`] ?? 0) - (times[`A:${layer}:${a}`] ?? 0));
    return out;
}

function handle(method, url, body) {
    const u = new URL(url, 'http://x'), q = u.searchParams, path = u.pathname;
    if (path === '/api/v2layer') {
        if (method === 'GET') {
            const layer = q.get('layer'), alt = q.get('alt');
            if (!LAYER_RE.test(layer ?? '') || (alt && !ALT_RE.test(alt))) return reply(400, { error: 'layer' });
            const d = S.get(lkey(layer, alt));
            return d === undefined ? (alt ? reply(404, { error: 'no such alternate' }) : reply(200, {})) : reply(200, d);
        }
        const { layer, points, alt } = body ?? {};
        if ((alt != null && !ALT_RE.test(alt)) || !LAYER_RE.test(layer ?? '') || !points || typeof points !== 'object' || Array.isArray(points)) return reply(400, { error: 'bad body' });
        const k = lkey(layer, alt); S.keepHistory(k); S.put(k, points);
        return reply(200, { ok: true, points: Object.keys(points).length });
    }
    if (path === '/api/v2undo') {
        const { layer, alt = null } = method === 'GET' ? { layer: q.get('layer'), alt: q.get('alt') || null } : (body ?? {});
        if (!LAYER_RE.test(layer ?? '') || (alt && !ALT_RE.test(alt))) return reply(400, { error: 'layer' });
        const k = lkey(layer, alt);
        if (method === 'GET') return reply(200, { count: S.historyCount(k) });
        const last = S.popHistory(k); if (last === undefined) return reply(404, { error: 'nothing to undo' });
        S.put(k, last); return reply(200, { ok: true, count: S.historyCount(k) });
    }
    if (path === '/api/v2alts') {
        if (method === 'GET') return reply(200, altList());
        const { action, layer, alt } = body ?? {};
        if (!LAYER_RE.test(layer ?? '') || !ALT_RE.test(alt ?? '')) return reply(400, { error: 'bad body' });
        const ka = lkey(layer, alt), kl = lkey(layer);
        if (action === 'create') {
            if (S.get(ka) !== undefined) return reply(200, { ok: true, existed: true, alts: altList() });
            S.put(ka, structuredClone(S.get(kl) ?? {})); return reply(200, { ok: true, alts: altList() });
        }
        const d = S.get(ka); if (d === undefined) return reply(404, { error: 'no such alternate' });
        const hold = S.get(kl)?.['@hold'] ?? null, withHold = x => (hold && !x['@hold'] ? { ...x, '@hold': hold } : x);
        if (action === 'apply') {   // the work version copied into the game's place, the game's previous one kept as game_<time>
            const keep = `game_${stamp()}`;
            if (S.get(kl) !== undefined) S.put(lkey(layer, keep), S.get(kl));
            S.keepHistory(kl); S.put(kl, withHold(structuredClone(d)));
            return reply(200, { ok: true, kept: keep, alts: altList() });
        }
        if (action === 'delete') { S.remove(ka); return reply(200, { ok: true, alts: altList() }); }
        if (action !== 'activate') return reply(400, { error: 'action' });
        const keep = `was_active_${stamp()}`;
        S.put(lkey(layer, keep), S.get(kl) ?? {}); S.put(kl, withHold(d)); S.remove(ka);
        return reply(200, { ok: true, kept: keep, alts: altList() });
    }
    const route = Object.keys(JSON_ROUTES).find(r => path === r || path === `${r}/undo`);
    if (route) {
        const label = JSON_ROUTES[route], jk = id => `J:${label}:${id}`;
        if (method === 'GET' && q.has('history')) { const id = q.get('history'); return ID_RE.test(id) ? reply(200, { count: S.historyCount(jk(id)) }) : reply(400, { error: 'bad id' }); }
        if (method === 'GET') return reply(200, S.entries().filter(([k, f]) => k.startsWith(`J:${label}:`) && !f.deleted).map(([, f]) => f.data));
        const id = body?.id; if (!ID_RE.test(id ?? '')) return reply(400, { error: 'id must be lowercase letters, digits or _' });
        if (method === 'DELETE') { if (S.get(jk(id)) === undefined) return reply(404, { error: 'no such file' }); S.remove(jk(id)); return reply(200, { deleted: id }); }
        if (path.endsWith('/undo')) { const last = S.popHistory(jk(id)); if (last === undefined) return reply(404, { error: 'nothing to undo' }); S.put(jk(id), last); return reply(200, { ok: true, count: S.historyCount(jk(id)) }); }
        if (KEEPS_HISTORY.has(label)) S.keepHistory(jk(id));
        S.put(jk(id), body); return reply(200, { saved: `src/content/${label}/${id}.json` });
    }
    return reply(404, { error: 'not in the Workshop' });
}

export function installApi() {
    const real = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
        const url = typeof input === 'string' ? input : input?.url ?? String(input);
        const path = url.startsWith('/') ? url : (() => { try { const u = new URL(url, location.href); return u.origin === location.origin ? u.pathname + u.search : null; } catch { return null; } })();
        if (!path?.startsWith('/api/')) return real(input, init);
        const method = (init.method ?? (typeof input === 'object' ? input.method : null) ?? 'GET').toUpperCase();
        let body = null;
        if (init.body != null) { try { body = JSON.parse(init.body); } catch { return reply(400, { error: 'bad JSON' }); } }
        const r = handle(method, path, body);
        if (method !== 'GET') onChange();
        return r;
    };
}
