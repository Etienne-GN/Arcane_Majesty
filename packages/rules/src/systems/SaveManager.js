import { ITEMS } from '../data/items.js';
import { xpForLevel } from './PlayerStats.js';
import { prunedWorldState } from './WorldState.js';
import { pointsFromResonance, ceilingOf, FAMILY, pointsFor, unlockLevel } from './mastery.js';
import { emptyStyles } from './styles.js';
import { talentsFor } from '../data/talents.js';
import { WEAPON_TYPES, typeOf } from './weapons.js';
import { migrateCounts } from '../data/tradeSkills.js';
function saveKey(storyId, characterId) {
    return `amo_save_${storyId}_${characterId}`;
}

// The slot the current game saves to. GameScene.init and load() set it, so a
// save() that omits the ids (Crafting, Campfire, rift-gates…) still lands in
// the right place instead of "amo_save_undefined_undefined".
let _slot = { storyId: null, characterId: null };

export class SaveManager {
    // Combat C1: before two hands an empty weapon slot attacked like a staff. Such a
    // save (no offHand in its equipment) is given a Novice Staff in the main hand.
    static migrateCombatC1(stats, d) {
        if (stats?.equipment && d?.equipment && !('offHand' in d.equipment)) {
            stats.equipment.offHand = null;   // the save had none: never keep one from memory
            if (!stats.equipment.weapon && ITEMS.novice_staff) {
                stats.equipment.weapon = 'novice_staff';
                stats._applyEquipStats?.('novice_staff');   // as a normal equip would
            }
        }
    }

    // Combat C2: saves from before mastery convert their resonance (5 points each,
    // at least the level its gates needed, under the talent ceiling). Known spells
    // are never lowered; spells the new level allows are added.
    static migrateCombatC2(stats, d) {
        if (!stats?.mastery) return;
        if (d?.mastery) { stats.mastery = { weapons: { ...d.mastery.weapons }, elements: { ...d.mastery.elements }, armour: { ...(d.mastery.armour ?? {}) } }; return; }
        stats.mastery = { weapons: {}, elements: {}, armour: {} };
        for (const [el, res] of Object.entries(d?.resonance ?? {})) {
            if (!(res > 0)) continue;
            // 5 points per resonance, but never below the level the old resonance's gates need
            const ceiling = ceilingOf(stats.talents, FAMILY(el));
            stats.mastery.elements[el] = Math.min(pointsFor(ceiling), Math.max(pointsFromResonance(res, ceiling), pointsFor(unlockLevel(res))));
            stats._checkSpellProgress?.(el);   // only adds: spells the new level allows
        }
    }

    // Combat C5: the quiver. The load is restored; a save from before the quiver
    // (no quiver key in its equipment) has its slot emptied, and an archer — a bow or
    // crossbow worn or carried — gets the archer kit once, so they can still shoot.
    static migrateCombatC5(stats, d) {
        if (!stats?.equipment) return;
        stats.quiverLoad = Array.isArray(d?.quiverLoad) ? d.quiverLoad.map(c => ({ id: c?.id ?? null, qty: c?.qty ?? 0 })) : [];
        if (d?.equipment && 'quiver' in d.equipment) return;
        stats.equipment.quiver = null;
        const ids = [stats.equipment.weapon, stats.equipment.offHand, ...(stats.inventory ?? []).map(i => i.id)];
        const types = new Set(ids.map(id => typeOf(ITEMS[id])).filter(t => WEAPON_TYPES[t]?.ammo));
        for (const t of types) stats.giveArcherKit?.(t);
    }

    static setSlot(storyId, characterId) {
        _slot = { storyId: storyId ?? null, characterId: characterId ?? null };
    }

    static slot() { return { ..._slot }; }

    static save(stats, storyId = _slot.storyId, characterId = _slot.characterId) {
        const data = {
            storyId,
            characterId,
            level:         stats.level,
            xp:            stats.xp,
            xpToNextLevel: stats.xpToNextLevel,
            // the temporary food/tonic max-HP bonus is not saved
            health:        Math.min(stats.health, stats.maxHealth - (stats._tempMaxHp ?? 0)),
            maxHealth:     stats.maxHealth - (stats._tempMaxHp ?? 0),
            mana:          stats.mana,
            maxMana:       stats.maxMana,
            gold:          stats.gold  ?? 50,
            skillPoints:   stats.skillPoints,
            attributePoints: stats.attributePoints ?? 0,
            satchelTier:   stats.satchelTier ?? 1,
            attributes:    { ...stats.attributes },
            equipment:     { ...stats.equipment },
            moveSlots:     { ...stats.moveSlots },
            quiverLoad:    (stats.quiverLoad ?? []).map(c => ({ id: c.id ?? null, qty: c.qty ?? 0 })),   // Combat C5
            mastery:       JSON.parse(JSON.stringify(stats.mastery ?? { weapons: {}, elements: {} })),
            styles:        JSON.parse(JSON.stringify(stats.styles ?? emptyStyles())),
            combos:        JSON.parse(JSON.stringify(stats.combos ?? [])),          // (0.65) combat styles: saved combos
            comboTraining: { ...(stats.comboTraining ?? {}) },                     // (0.65) a trainer's levels, by weapon
            armourTraining: { ...(stats.armourTraining ?? {}) },                   // (0.66) a trainer's ceiling, by armour family
            hiddenCombos:  JSON.parse(JSON.stringify(stats.hiddenCombos ?? {})),   // (0.65) secrets found: practice, revealed
            spellLessons:   { ...(stats.spellLessons ?? {}) },     // Combat C4
            spellLessonDay: { ...(stats.spellLessonDay ?? {}) },
            skills:        Object.fromEntries(
                               Object.entries(stats.skills).map(([k, v]) => [k, { level: v.level }])
                           ),
            spells:        { ...stats.spells },
            resonance:     { ...stats.resonance },
            spellCooldowns: { ...stats.spellCooldowns },
            skillSlots:    [...(stats.skillSlots ?? [])],
            hotbar:        [...(stats.hotbar ?? [null, null, null, null])],
            attunedGates:   [...(stats.attunedGates   ?? [])],
            exploredChunks: [...(stats.exploredChunks ?? [])],
            questLog:          JSON.parse(JSON.stringify(stats.questLog ?? {})),
            recoveredMemories: JSON.parse(JSON.stringify(stats.recoveredMemories ?? [])),
            inventory:         stats.inventory.map(i => ({ ...i })),
            resonanceInsights: stats.resonanceInsights ?? 0,
            masteries:         { ...(stats.masteries ?? {}) },
            codexEchoes:       JSON.parse(JSON.stringify(stats.codexEchoes ?? [])),
            killedEnemyTypes:  [...(stats.killedEnemyTypes ?? [])],
            seenItems:         [...(stats.seenItems ?? [])],
            campaign:          stats.campaign ? JSON.parse(JSON.stringify(stats.campaign)) : null,
            chestContents:     JSON.parse(JSON.stringify(stats.chestContents ?? {})),
            weaponEnchants:    { ...(stats.weaponEnchants ?? {}) },
            craftCounts:       { cooking: 0, alchemy: 0, ...(stats.craftCounts ?? {}) },
            trades:            { ...(stats.trades ?? {}) },
            knownRecipes:      [...(stats.knownRecipes ?? [])],
            gearUpgrades:      { ...(stats.gearUpgrades ?? {}) },
            flags:             { ...(stats.flags ?? {}) },
            generatedQuests:   JSON.parse(JSON.stringify(stats.generatedQuests ?? {})),
            bounties:          JSON.parse(JSON.stringify(stats.bounties ?? {})),
            gameMinutes:       stats.gameMinutes ?? 480,
            interiorReturn:    (stats.interiorReturn ?? []).map(e => ({ mapId: e.mapId, x: e.x, y: e.y })),
            explored:          { ...(stats.explored ?? {}) },
            charted:           { ...(stats.charted ?? {}) },
            discovered:        { ...(stats.discovered ?? {}) },
            location:          stats.location ? { ...stats.location } : null,
            respawnPoint:      stats.respawnPoint ? { ...stats.respawnPoint } : null,
            worldState:        prunedWorldState(stats, Date.now()),
            seenEnemyTypes:    [...(stats.seenEnemyTypes ?? [])],
            killCounts:        { ...(stats.killCounts ?? {}) },
            timestamp:     Date.now(),
        };
        try {
            localStorage.setItem(saveKey(storyId, characterId), JSON.stringify(data));
            return true;
        } catch { return false; }
    }

    static load(stats, storyId, characterId) {
        SaveManager.setSlot(storyId, characterId);
        const raw = localStorage.getItem(saveKey(storyId, characterId));
        if (!raw) return false;
        try {
            const d = JSON.parse(raw);
            stats.level           = d.level;
            stats.xp              = d.xp;
            // Always from the current curve: saves made under the old ×1.5
            // curve would otherwise keep their huge next-level requirement.
            stats.xpToNextLevel   = xpForLevel(d.level ?? 1);
            stats.health          = d.health;
            stats.maxHealth       = d.maxHealth;
            stats.mana            = d.mana;
            stats.maxMana         = d.maxMana;
            stats.gold            = (d.gold ?? 50) + (d.glint ?? 0);   /* an older save's glint becomes gold (merged, 0.63) */
            stats.skillPoints     = d.skillPoints;
            stats.attributePoints = d.attributePoints ?? 0;
            stats.satchelTier     = d.satchelTier ?? 1;
            stats.inventory       = d.inventory ?? [];
            if (d.equipment) { Object.assign(stats.equipment, d.equipment); stats.sortAccessories?.(); stats.sortClothing?.(); }
            stats.moveSlots = { attack: null, second: null, ...d.moveSlots };
            Object.assign(stats.attributes, d.attributes);
            Object.entries(d.skills ?? {}).forEach(([k, v]) => {
                if (stats.skills[k]) stats.skills[k].level = v.level;
            });
            SaveManager.migrateCombatC1(stats, d);   // after the saved attributes, so the staff's stats stay
            if (d.spells)         stats.spells         = { ...(stats.spells ?? {}), ...d.spells };
            if (d.resonance)      stats.resonance       = { ...(stats.resonance ?? {}), ...d.resonance };
            stats.setTalents?.(talentsFor(characterId));
            SaveManager.migrateCombatC2(stats, d);
            stats.styles = { ...emptyStyles(), ...(d.styles ? JSON.parse(JSON.stringify(d.styles)) : {}) };   // Combat C3
            stats.combos = d.combos ? JSON.parse(JSON.stringify(d.combos)) : [];   // (0.65)
            stats.comboTraining = { ...(d.comboTraining ?? {}) };
            stats.armourTraining = { ...(d.armourTraining ?? {}) };
            stats.hiddenCombos = d.hiddenCombos ? JSON.parse(JSON.stringify(d.hiddenCombos)) : {};
            stats.spellLessons = { ...(d.spellLessons ?? {}) };       // Combat C4 (a load always replaces them)
            stats.spellLessonDay = { ...(d.spellLessonDay ?? {}) };
            if (d.spellCooldowns) stats.spellCooldowns  = { ...(stats.spellCooldowns ?? {}), ...d.spellCooldowns };
            if (d.skillSlots)     stats.skillSlots  = [...d.skillSlots];
            stats.hotbar = Array.isArray(d.hotbar) ? [...d.hotbar, null, null, null, null].slice(0, 4) : [null, null, null, null];
            if (d.attunedGates)    stats.attunedGates    = [...d.attunedGates];
            if (d.exploredChunks)  stats.exploredChunks  = [...d.exploredChunks];
            if (d.questLog)            stats.questLog          = JSON.parse(JSON.stringify(d.questLog));
            if (d.recoveredMemories)   stats.recoveredMemories = JSON.parse(JSON.stringify(d.recoveredMemories));
            if (d.resonanceInsights != null) stats.resonanceInsights = d.resonanceInsights;
            if (d.masteries)           stats.masteries         = { ...(stats.masteries ?? {}), ...d.masteries };
            if (d.codexEchoes)      stats.codexEchoes      = JSON.parse(JSON.stringify(d.codexEchoes));
            if (d.killedEnemyTypes) stats.killedEnemyTypes = [...d.killedEnemyTypes];
            stats.campaign = d.campaign ? JSON.parse(JSON.stringify(d.campaign)) : null;
            stats.chestContents = d.chestContents ? JSON.parse(JSON.stringify(d.chestContents)) : {};
            stats.weaponEnchants = { ...(d.weaponEnchants ?? {}) };
            stats.craftCounts = { cooking: 0, alchemy: 0, ...(d.craftCounts ?? {}) };
            stats.trades = { ...(d.trades ?? {}) };
            migrateCounts(stats);   /* an older save's cooking/alchemy counts become experience (0.63) */
            stats.knownRecipes = [...(d.knownRecipes ?? [])];
            stats.gearUpgrades = { ...(d.gearUpgrades ?? {}) };
            stats.flags           = { ...(d.flags ?? {}) };
            SaveManager.migrateCombatC5(stats, d);   // after the inventory, equipment and flags (it may owe arrows)
            stats.generatedQuests = d.generatedQuests ? JSON.parse(JSON.stringify(d.generatedQuests)) : {};
            stats.bounties        = d.bounties ? JSON.parse(JSON.stringify(d.bounties)) : {};
            stats.gameMinutes     = Number.isFinite(d.gameMinutes) ? d.gameMinutes : 480;
            stats.interiorReturn  = Array.isArray(d.interiorReturn) ? d.interiorReturn.map(e => ({ mapId: e.mapId, x: e.x, y: e.y })) : [];
            const keep = (o, valid) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => valid(v)));
            stats.explored   = keep(d.explored, v => typeof v === 'string');
            stats.charted    = keep(d.charted, v => v === true);
            stats.discovered = keep(d.discovered, v => v === true);
            stats.vigor        = stats.maxVigor;   // Vigor is not saved: a load starts full
            stats.vigorWinded  = false;
            stats._vigorIdleMs = 0;
            stats.location     = d.location ? { ...d.location } : null;
            stats.respawnPoint = d.respawnPoint ? { ...d.respawnPoint } : null;
            stats.worldState   = d.worldState ? JSON.parse(JSON.stringify(d.worldState)) : {};
            stats.seenEnemyTypes = [...(d.seenEnemyTypes ?? [])];
            stats.killCounts     = { ...(d.killCounts ?? {}) };
            // Seed seenItems from save; fall back to current inventory for old saves
            stats.seenItems = d.seenItems
                ? new Set(d.seenItems)
                : new Set(stats.inventory.map(i => i.id));
            return true;
        } catch { return false; }
    }

    static hasSave(storyId, characterId) {
        return !!localStorage.getItem(saveKey(storyId, characterId));
    }

    static deleteSave(storyId, characterId) {
        localStorage.removeItem(saveKey(storyId, characterId));
    }

    static getSaveInfo(storyId, characterId) {
        const raw = localStorage.getItem(saveKey(storyId, characterId));
        if (!raw) return null;
        try {
            const d = JSON.parse(raw);
            const date = new Date(d.timestamp);
            const timeStr = `${date.getMonth()+1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2,'0')}`;
            return { level: d.level, time: timeStr };
        } catch { return null; }
    }
}
