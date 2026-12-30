// Saving goes through amo's own SaveManager: the whole PlayerStats sheet, plus where the hero stands in 3D
// (stats.location = { map, x, y, z, facing }). Saves are a free list (amo3d.saves: [{ id, label }], in the
// player's order): add, copy, label, reorder, delete. A save with no label shows its id. The first save keeps
// the original key 'eldrin', and the old fixed slots ('slot2', 'slot3') join the list if they hold a save.
import { SaveManager as SM } from '@rules';

const { SaveManager } = SM;
const STORY = '3d', LIST_KEY = 'amo3d.saves', ACTIVE_KEY = 'amo3d.slot';
const keyOf = id => `amo_save_${STORY}_${id}`;
const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
    del: k => { try { localStorage.removeItem(k); } catch { /* storage blocked */ } },
};

export function listSaves() {
    let list = null;
    try { list = JSON.parse(store.get(LIST_KEY) ?? 'null'); } catch { list = null; }
    if (!Array.isArray(list) || !list.length) {   // first run of the list: one save, plus any old slot that holds a game
        list = [{ id: 'eldrin', label: '' }];
        for (const id of ['slot2', 'slot3']) if (store.get(keyOf(id))) list.push({ id, label: '' });
        writeList(list);
    }
    return list;
}
const writeList = list => store.set(LIST_KEY, JSON.stringify(list));
const newId = () => Math.random().toString(36).slice(2, 7);

export function activeSlot() {
    const list = listSaves(), fromUrl = new URLSearchParams(location.search).get('save');
    if (fromUrl && list.some(s => s.id === fromUrl)) return fromUrl;
    const id = store.get(ACTIVE_KEY);
    return list.some(s => s.id === id) ? id : list[0].id;
}
export function setActiveSlot(id) { store.set(ACTIVE_KEY, id); }

export function hasSave(id = activeSlot()) { return !!store.get(keyOf(id)); }
export function loadGame(stats) {
    keepBeforeUpdate();
    const id = activeSlot(), raw = store.get(keyOf(id));
    let ok = false;
    try { ok = SaveManager.load(stats, STORY, id); } catch { ok = false; }
    if (raw && !ok) {   // (2026-12-10) a save this version cannot read: copied aside before an autosave can write over it
        store.set(`amo3d.unreadable.${id}`, raw);
        console.error(`[save] the save "${id}" could not be read by this version — kept as amo3d.unreadable.${id}`);
    }
    return ok ? stats.location ?? null : null;
}
// The first start of a new version: every save copied as it was (amo3d.beforeUpdate.<id>, one per save, the previous
// version's) — an update never loses a game, even one this version gets wrong. Local builds ('dev') skip it.
const VERSION_KEY = 'amo3d.saveVersion';
function keepBeforeUpdate() {
    const v = import.meta.env.VITE_APP_VERSION;
    if (!v || store.get(VERSION_KEY) === v) return;
    for (const { id } of listSaves()) { const raw = store.get(keyOf(id)); if (raw) store.set(`amo3d.beforeUpdate.${id}`, raw); }
    store.set(VERSION_KEY, v);
}
export function saveGame(stats, location) {
    stats.location = location;
    try { return SaveManager.save(stats, STORY, activeSlot()); } catch { return false; }
}

// Has a hero's origin story been finished in any save? (New Game's locks.) Remembered by itself, so that deleting the save does not
// lock the next story again. A save already in Eldoria's Prophecy opens it too: it was playable before Eldrin's Campaign existed.
const DONE_KEY = 'amo3d.storiesDone';
export function finishStory(id) { let d = []; try { d = JSON.parse(store.get(DONE_KEY) ?? '[]'); } catch { d = []; } if (!d.includes(id)) store.set(DONE_KEY, JSON.stringify([...d, id])); }
export function storyDone(id) {
    try { if (JSON.parse(store.get(DONE_KEY) ?? '[]').includes(id)) return true; } catch { /* unreadable: look at the saves */ }
    if (id !== 'youth') return false;
    const done = listSaves().some(s => {
        try { const raw = JSON.parse(store.get(keyOf(s.id)) ?? 'null'); if (!raw) return false; const f = (raw.flags ?? raw.stats?.flags ?? raw.data?.flags) ?? {}; return f.story === 'youth' ? !!f.youth_chapter : !f.hero || f.hero.id === 'eldrin'; } catch { return false; }
    });
    if (done) finishStory(id);
    return done;
}

// ---- managing the list ----
export function addSave(label = '') {
    const list = listSaves(), entry = { id: newId(), label };
    list.push(entry); writeList(list);
    return entry.id;
}
export function copySave(id) {
    const list = listSaves(), i = list.findIndex(s => s.id === id);
    if (i < 0) return null;
    const entry = { id: newId(), label: list[i].label ? `${list[i].label} (copy)` : `${id} (copy)` };
    const raw = store.get(keyOf(id));
    if (raw) store.set(keyOf(entry.id), raw.replace(/"characterId":"[^"]*"/, `"characterId":"${entry.id}"`));
    list.splice(i + 1, 0, entry); writeList(list);
    return entry.id;
}
export function labelSave(id, label) {
    const list = listSaves(), s = list.find(x => x.id === id);
    if (s) { s.label = String(label ?? '').trim().slice(0, 40); writeList(list); }
}
export function moveSave(id, dir) {
    const list = listSaves(), i = list.findIndex(s => s.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]]; writeList(list);
}
/** Does any save hold this story flag? */
export const anySaveFlag = f => listSaves().some(s => { try { return !!JSON.parse(store.get(keyOf(s.id)) ?? 'null')?.flags?.[f]; } catch { return false; } });
export function deleteSave(id = activeSlot(), { keepEntry = false } = {}) {
    store.del(keyOf(id));
    if (keepEntry) return;
    let list = listSaves().filter(s => s.id !== id);
    if (!list.length) list = [{ id: newId(), label: '' }];   // there is always one save in the list
    writeList(list);
    if (store.get(ACTIVE_KEY) === id) setActiveSlot(list[0].id);
}
export const firstEmptySlot = () => listSaves().find(s => !hasSave(s.id))?.id ?? null;

// A save's summary for the list: its name (label or id), who, how far, where, when.
const PLACES = { outdoor: 'Thaloria Glade', tower: "Eldrin's Tower", thaloria: 'Thaloria', east_road: 'The Thalorian Wilds', east_road_cave: 'The Hollow',
    summit_of_despair: 'Summit of Despair — the Approach', the_summit: 'Summit of Despair', sylvan_sanctuary: 'The Sylvan Sanctuary', whisper_wood: 'Whisper-Wood',
    thaloria_inn: 'Thaloria — the Inn', thaloria_house_noble_c: 'Your house' };
export function slotInfo(id) {
    const entry = listSaves().find(s => s.id === id), name = entry?.label || id;
    try {
        const raw = store.get(keyOf(id));
        if (!raw) return { name, empty: true };
        const d = JSON.parse(raw), map = d.location?.map;
        const place = PLACES[map] ?? (map ? map.replace(/^thaloria_/, 'Thaloria — ').replace(/_/g, ' ') : 'the beginning');
        const date = d.timestamp ? new Date(d.timestamp) : null;
        return { name, hero: d.flags?.hero?.name ?? 'Eldrin', level: d.level ?? 1, place, when: date ? date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '' };
    } catch { return { name, empty: true }; }
}
