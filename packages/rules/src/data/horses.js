// Horses (0.68 Mounts, H1, 2026-12-17): the breeds a stable sells, their coats, and what owning one means.
// speed: the gallop's multiple of a walker's pace (Eldrin's own bay is the yardstick, 2.4); stamina: how long it
// gallops (seconds of Sprint, used from H2); price in gold (the one currency). A horse you own is kept in the save
// (flags.horses: [{ id, breed, coat, name }]) and comes to any stable when called.

export const BREEDS = {
    eldrins_bay: { name: "Eldrin's bay", speed: 2.4, stamina: 40, price: 0, sold: false, coats: ['bay'],
        lore: 'The tower\'s horse — steady, patient, and fond of the paddock by the lake.' },
    cob: { name: 'Heartland cob', speed: 2.1, stamina: 60, price: 120, coats: ['bay', 'chestnut', 'dun', 'piebald'],
        lore: 'A stocky farm horse of the Heartlands: slow, tireless, never frightened.' },
    palfrey: { name: 'Silver Coast palfrey', speed: 2.35, stamina: 45, price: 260, coats: ['grey', 'palomino', 'chestnut'],
        lore: 'A smooth-gaited riding horse bred along the coast, light on the road.' },
    courser: { name: 'Thalorian courser', speed: 2.7, stamina: 30, price: 480, coats: ['black', 'bay', 'grey'],
        lore: 'The messengers\' horse of the capital: the fastest on a road, quick to tire.' },
    destrier: { name: 'Scarlands destrier', speed: 2.45, stamina: 50, price: 650, coats: ['black', 'dapple', 'dun'],
        lore: 'A war horse of the Legion\'s country: big, heavy-boned, unshaken by fire or shadow.' },
};

// Coats: the body, the mane and tail, and the lower legs (socks) — hex colours for the 3D model.
export const COATS = {
    bay: { name: 'Bay', coat: '#6b4a3c', mane: '#1e1e24', legs: '#2a1e18' },   /* (Eldrin's horse; lighter 2026-12-26, the brown of its sheet) */
    chestnut: { name: 'Chestnut', coat: '#8a4e2a', mane: '#6a3a1e', legs: '#8a4e2a' },
    black: { name: 'Black', coat: '#24201e', mane: '#121010', legs: '#24201e' },
    grey: { name: 'Grey', coat: '#a8a6a0', mane: '#5e5c58', legs: '#7a7874' },
    dapple: { name: 'Dapple grey', coat: '#8e8c86', mane: '#3e3c3a', legs: '#4e4c48' },
    dun: { name: 'Dun', coat: '#b08e60', mane: '#2e2620', legs: '#3a3028' },
    palomino: { name: 'Palomino', coat: '#c8a060', mane: '#efe4c8', legs: '#c8a060' },
    piebald: { name: 'Piebald', coat: '#ece6dc', mane: '#1c1a18', legs: '#ece6dc' },
};

// What each stable has for sale (the town's own horses; every stable sells the cob).
export const STABLES = {
    thaloria: ['cob', 'palfrey', 'courser'],
    the_crossroads: ['cob', 'palfrey'],
    emerald_fields: ['cob'],
    duskmeet: ['cob'],
    port_silver: ['cob', 'palfrey'],
    graywatch: ['cob', 'destrier'],
    new_ravenspire: ['cob', 'destrier', 'courser'],
    coldhearth: ['cob'],
};

export const MAX_HORSES = 6;

/** The horses for sale at a stable: [{ breed, coat, price, name }], one per breed and coat. */
export function forSale(stable) {
    const out = [];
    for (const b of STABLES[stable] ?? ['cob']) { const B = BREEDS[b]; if (!B || B.sold === false) continue; for (const c of B.coats) out.push({ breed: b, coat: c, price: B.price, name: `${B.name} (${COATS[c].name.toLowerCase()})` }); }
    return out;
}

/** The horses of a save, Eldrin's own first (a made hero starts with none). */
export function owned(flags, { eldrin = true } = {}) {
    const list = [...(flags?.horses ?? [])];
    if (eldrin && !list.some(h => h.id === 'eldrin')) list.unshift({ id: 'eldrin', breed: 'eldrins_bay', coat: 'bay', name: 'Bay' });
    return list;
}

export const speedOf = h => BREEDS[h?.breed]?.speed ?? 2.4;
export const staminaOf = h => BREEDS[h?.breed]?.stamina ?? 40;   /* (seconds of full gallop before the horse is blown) */
