// Dialogue — amo's DIALOGUES lines ({ speaker, text, ifFlag?, unlessFlag?, choices?: [{ text, setFlag?,
// startQuest?, next? }] }) shown at the bottom of the screen, letter by letter. G / E / Space / Enter /
// click: finish the line, then the next one; choices are buttons (or 1–4). The game pauses meanwhile.
// talk(person) follows amo's GameScene._talkToNpc: first the greeting, afterwards the after-dialogue;
// shops greet once, then open (onShop); teachers offer their style; anyone else answers with a bark.
import { dialogues as D, barks as B, styleData, styles as ST, spellLearning as SL, spells as SP, weapons as WP, combos as CB, quests as QD, armoury as AR } from '@rules';

const { DIALOGUES } = D;

export function createDialogue({ stats, hud, onShop, onQuest, onTeach, onTalked, day = () => 0, save }) {
    const css = document.createElement('style');
    css.textContent = `
#dlg { position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%); width: min(760px, 94vw); z-index: 9; display: none;
    padding: 16px 20px 14px; border: 1px solid #f3d88b66; border-radius: 10px; background: linear-gradient(180deg, #1a1620f2, #0e0b12f6);
    font: calc(19px * var(--ui, 1))/1.5 Georgia, serif; color: #eee6d2; box-shadow: 0 8px 30px #000b; cursor: pointer; }
#dlg.open { display: block; }
body.touch-mode #dlg { width: min(680px, 78vw); bottom: 12px; padding: 10px 18px 12px; font-size: calc(16px * var(--ui, 1)); line-height: 1.4; }
body.touch-mode #dlg .who { font-size: calc(15px * var(--ui, 1)) !important; margin-bottom: 2px; }
body.touch-mode #dlg .more { font-size: calc(12px * var(--ui, 1)); right: 12px; bottom: 4px; }
#dlg .who { color: #f3d88b; letter-spacing: .12em; font-size: calc(16px * var(--ui, 1)); text-transform: uppercase; margin-bottom: 6px; }
#dlg .more { position: absolute; right: 14px; bottom: 8px; font-size: calc(14px * var(--ui, 1)); opacity: .6; animation: blink 1.2s infinite; }
@keyframes blink { 50% { opacity: .15; } }
#dlg .choices { margin-top: 10px; display: grid; gap: 6px; }
#dlg .choices button { text-align: left; font: calc(17px * var(--ui, 1)) Georgia, serif; color: #eee6d2; background: #2a1c10; border: 1px solid #f3d88b55; border-radius: 6px; padding: 7px 10px; cursor: pointer; }
#dlg .choices button:hover { border-color: #f3d88b; }
.bubble { position: fixed; left: 0; top: 0; z-index: 5; pointer-events: none; max-width: 240px; padding: 6px 10px; border-radius: 9px;
    background: #f6efe0; color: #2a2018; font: calc(16px * var(--ui, 1)) Georgia, serif; box-shadow: 0 3px 10px #0008; transition: opacity .4s; }`;
    document.head.append(css);
    const root = document.createElement('div');
    root.id = 'dlg';
    const who = document.createElement('div'); who.className = 'who';
    const text = document.createElement('div');
    const choicesEl = document.createElement('div'); choicesEl.className = 'choices';
    const more = document.createElement('div'); more.className = 'more'; more.textContent = '▸ continue';
    root.append(who, text, choicesEl, more);
    document.body.append(root);

    let lines = [], i = 0, shown = 0, open = false, onDone = null, full = '', pages = [''], page = 0;
    const lastPage = () => page >= pages.length - 1;
    const flags = () => (stats.flags ??= {});
    // A teacher's or shopkeeper's request is offered on one talk, the lesson or the shop on the next (a "Not now" must not
    // lock them away): asked = the ones whose last talk was an offer.
    const asked = new Set();
    const requestFirst = (npc, name) => {
        const offer = asked.has(npc.id) ? null : lines => { asked.add(npc.id); start(lines); };
        if (onTalked?.(npc.id, name, offer)) return true;
        asked.delete(npc.id);
        return false;
    };
    const fits = l => (!l.ifFlag || flags()[l.ifFlag]) && (!l.unlessFlag || !flags()[l.unlessFlag]);

    function start(key, done = null) {
        lines = (Array.isArray(key) ? key : DIALOGUES[key] ?? []).filter(fits);
        if (!lines.length) { done?.(); return; }
        i = 0; onDone = done; open = true;
        root.classList.add('open');
        show();
    }
    // A long text comes in pages of three lines (four on a big screen), each ending with a sentence where it can
    // (2026-12-29, the user: "this is a too big text box": the study's readings hid the room).
    function paginate(t) {
        const max = parseFloat(getComputedStyle(text).lineHeight) * (document.body.classList.contains('touch-mode') ? 3 : 4) + 3, out = [];
        const fit = s => { text.textContent = s; return text.offsetHeight <= max; };
        let rest = t.trim();
        while (rest && !fit(rest)) {
            const words = rest.split(' '); let lo = 1, hi = words.length;
            while (lo < hi) { const m = (lo + hi + 1) >> 1; if (fit(words.slice(0, m).join(' '))) lo = m; else hi = m - 1; }
            let cut = words.slice(0, lo).join(' ');
            const ends = re => { let k = -1; for (const m of cut.matchAll(re)) k = m.index + m[0].length; return k; };
            const s = ends(/[.!?…]["'”’)]*(?=\s|$)/g), c = ends(/[;:,—](?=\s|$)/g);
            if (s > cut.length * 0.4) cut = cut.slice(0, s); else if (c > cut.length * 0.6) cut = cut.slice(0, c);
            out.push(cut); rest = rest.slice(cut.length).trim();
        }
        text.textContent = '';
        return rest || !out.length ? [...out, rest] : out;
    }
    function show() {
        const l = lines[i];
        who.textContent = l.speaker ?? '';
        choicesEl.textContent = '';
        more.style.display = 'none';
        pages = paginate(l.text ?? ''); page = 0; full = pages[0]; shown = 0;
    }
    function showChoices() {
        const l = lines[i];
        if (!l.choices || !lastPage()) { more.style.display = ''; return; }
        l.choices.forEach((c, n) => {
            const b = document.createElement('button');
            b.textContent = `${n + 1}. ${c.text}`;
            b.onclick = e => { e.stopPropagation(); choose(c); };
            choicesEl.append(b);
        });
    }
    function choose(c) {
        if (c.setFlag) flags()[c.setFlag] = true;
        if (c.startQuest) onQuest?.(c.startQuest);
        c.onPick?.();
        if (c.next) { const done = onDone; close(false); start(c.next, done); return; }
        advance(true);
    }
    function advance(fromChoice = false) {
        if (!open) return;
        if (shown < full.length) { shown = full.length; text.textContent = full; showChoices(); return; }
        if (!lastPage()) { full = pages[++page]; shown = 0; text.textContent = ''; more.style.display = 'none'; return; }
        if (lines[i].choices && !fromChoice) return;   // pick one
        i++;
        if (i >= lines.length) close(true); else show();
    }
    function close(finished) {
        open = false;
        root.classList.remove('open');
        const done = onDone; onDone = null;
        if (finished) done?.();
    }
    root.addEventListener('pointerdown', () => advance());
    addEventListener('keydown', e => {
        if (!open) return;
        e.stopImmediatePropagation();   // the dialogue owns the keys while it is open
        if (['KeyG', 'KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); advance(); }
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0 && lines[i]?.choices?.[n] && lastPage() && shown >= full.length) choose(lines[i].choices[n]);
        if (e.code === 'Escape') close(false);
    }, true);

    // Speech bubbles for barks.
    const bubbles = [];
    function say(person, line) {
        const el = document.createElement('div');
        el.className = 'bubble'; el.style.opacity = 0;   // (shown once placed: never a flash in the corner)
        el.textContent = line;
        document.body.append(el);
        bubbles.push({ el, person, t: 0 });
    }

    // (0.66 Armoury) a trainer of armour (`trainsArmour: { <family>: <highest level taught> }`): a session raises your
    // proficiency in the family by one — smaller drawbacks, a little more armour (armoury.js trainArmour)
    function armourChoices(npc, name) {
        if (!npc.trainsArmour) return [];
        const rel = CB.relationOf(stats, npc.id, QD.QUESTS), out = [];
        for (const [f, cap] of Object.entries(npc.trainsArmour)) {
            const c = AR.armourTrainCheck(stats, f, cap, rel), label = AR.FAMILIES[f]?.name.toLowerCase() ?? f;
            if (c.reason === 'cap' || c.reason === 'max') continue;
            const h = c.hours === 1 ? 'an hour' : `${c.hours} hours`;
            const choice = { text: `Train in ${label} (${c.price} gold, ${h})`, onPick: () => {
                const r = AR.trainArmour(stats, f, cap, rel);
                if (r.reason === 'gold') { choice.next = [{ speaker: name, text: `That is ${r.price} gold. Come back when you have it.` }]; return; }
                hud.banner(`${label[0].toUpperCase() + label.slice(1)} proficiency ${r.next} — lighter to wear`);
                save?.();
                choice.next = [{ speaker: name, text: `${h[0].toUpperCase() + h.slice(1)} of running, rolling and getting up again in it. It will sit easier on you now.` }];
            } };
            out.push(choice);
        }
        if (out.length < 2) return out;
        return [{ text: 'Train in armour…', next: [{ speaker: name, text: 'Which armour? Wear it often and it gets lighter; a session with me, quicker.', choices: [...out, { text: 'Not now' }] }] }];
    }

    function trainChoices(npc, name) {
        const armour = armourChoices(npc, name);
        if (!npc.trains) return armour;
        return [...armour, ...weaponChoices(npc, name)];
    }
    function weaponChoices(npc, name) {   /* (and a secret combo's reveal) */
        const rel = CB.relationOf(stats, npc.id, QD.QUESTS), out = [];
        for (const [w, cap] of Object.entries(npc.trains)) {
            const c = CB.trainCheck(stats, w, cap, rel), label = (WP.WEAPON_TYPES[w]?.label ?? w).toLowerCase();
            if (c.reason === 'cap' || c.reason === 'max') continue;
            const h = c.hours === 1 ? 'an hour' : `${c.hours} hours`;
            const choice = { text: `Train combos with the ${label} (${c.price} gold, ${h})`, onPick: () => {   /* its reply: the choice's next lines */
                const r = CB.train(stats, w, cap, rel);
                if (r.reason === 'gold') { choice.next = [{ speaker: name, text: `That is ${r.price} gold. Come back when you have it.` }]; return; }
                hud.banner(`${label[0].toUpperCase() + label.slice(1)} training ${r.next} — ${r.slots} combo${r.slots > 1 ? 's' : ''}, ${r.steps} steps each`);
                save?.();
                choice.next = [{ speaker: name, text: rel ? `${h[0].toUpperCase() + h.slice(1)} of drills. For a friend, a fair price.` : `${h[0].toUpperCase() + h.slice(1)} of drills. You'll feel it tomorrow.` }];
            } };
            out.push(choice);
        }
        // (step 6) a secret practised enough: the trainer tells what it does
        const reveals = Object.keys(npc.trains).flatMap(w => CB.readyToReveal(stats, w)).map(id => {
            const hc = CB.HIDDEN[id], mine = (stats.combos ?? []).find(c => CB.hiddenOf(c) === id);
            const choice = { text: `Ask about ${mine?.name ?? hc.name}`, onPick: () => {
                const e = CB.reveal(stats, id); save?.();
                hud.banner(`${hc.name}: the last blow — ${e.label.toLowerCase()}`);
                choice.next = [{ speaker: name, text: `You've worked at it, I can see. The old masters called that one ${hc.name}. Land the last blow clean and they'll be ${e.label.toLowerCase()} for a few breaths.` }];
            } };
            return choice;
        });
        if (out.length < 2) return [...reveals, ...out];
        const priceOf = t => t.match(/\((.*)\)/)?.[1];   /* the weapon list: "The sword (40 gold, an hour)" */
        for (const c of out) c.text = `The ${c.text.replace(/^Train combos with the /, '').replace(/ \(.*$/, '')} (${priceOf(c.text)})`;
        return [...reveals, { text: 'Train combos…', next: [{ speaker: name, text: 'Which weapon? A session is a few drills, longer as you get better.', choices: [...out, { text: 'Not now' }] }] }];
    }

    function talk(person, ctx) {
        const r = person.r, npc = r.npc;
        if (!npc) {
            const line = B.pickBark(r.role, { hour: ctx.hour ?? 12, weather: ctx.weather ?? 'clear', flags: flags() });
            say(person, line ?? '…');
            return;
        }
        const talkedKey = `talked_${npc.id}`;
        const name = npc.name.replace(/^./, c => c.toUpperCase());
        // Teachers — amo's lessons: one a day, each dearer than the last, only during working hours.
        if (npc.teaches || npc.teachesElement) {
            if (requestFirst(npc, name)) return;   /* (Harvest: a teacher may have a request first) */
            if (person.activity && person.activity !== 'work') { say(person, `I teach during working hours.`); return; }
            // (0.65) a trainer's combo training: one choice per weapon still to teach, beside the lesson
            const training = trainChoices(npc, name);
            const line = (text, choices) => { const ch = choices ? [...choices.slice(0, -1), ...training, choices.at(-1)] : training.length ? [...training, { text: 'Not now' }] : null; start([{ speaker: name, text, ...(ch ? { choices: ch } : {}) }]); };
            const d = day();
            if (npc.teaches) {
                const st = styleData.STYLES[npc.teaches], weapon = WP.WEAPON_TYPES[st.weapon].label.toLowerCase();
                const c = ST.lessonCheck(stats.styles, st.id, d, stats.gold);
                if (c.reason === 'known') return line(`You know all I can teach you of ${st.name}. Now go and use it.`);
                if (c.reason === 'today') return line('Enough for today. Come back tomorrow.');
                if (c.reason === 'gold') return line(`A lesson in ${st.name} is ${c.price} gold. Come back when you have it.`);
                return line(`I can teach you the ${st.name} style of the ${weapon}. ${st.blurb} A lesson is ${c.price} gold.`, [
                    { text: `Take a lesson (${c.price} gold)`, onPick: () => {
                        stats.gold -= ST.takeLesson(stats.styles, st.id, d);
                        hud.banner(`${st.name} +35% (now ${Math.floor(stats.styles.progress[st.id])}%)`);
                        save?.();
                    } },
                    { text: 'Not now' },
                ]);
            }
            const el = npc.teachesElement;
            stats.spellLessons ??= {}; stats.spellLessonDay ??= {};
            const c = SL.spellLessonCheck(stats.spellLessons, stats.spellLessonDay, el, d, stats.gold, stats.spells);
            if (c.reason === 'none') return line(`I have taught you every ${el} spell I know.`);
            if (c.reason === 'today') return line('Enough for today. Come back tomorrow.');
            if (c.reason === 'gold') return line(`A lesson is ${c.price} gold. Come back when you have it.`);
            const spellName = SP.SPELLS[c.spell].name;
            return line(`I can teach you ${spellName}, a spell of ${el} magic. A lesson is ${c.price} gold.`, [
                { text: `Take a lesson (${c.price} gold)`, onPick: () => {
                    stats.gold -= c.price;
                    stats.spellLessons[el] = (stats.spellLessons[el] ?? 0) + 1;
                    stats.spellLessonDay[el] = d;
                    stats.learnSpell(c.spell);
                    hud.banner(`${spellName} learned`);
                    save?.();
                } },
                { text: 'Not now' },
            ]);
        }
        if (npc.isShop) {
            if (person.activity && person.activity !== 'work') { say(person, 'Closed — come back in the morning.'); return; }   // amo: only while working
            if (flags()[talkedKey] && requestFirst(npc, name)) return;   /* (Harvest: a shopkeeper may have a request) */
            if (!flags()[talkedKey]) { flags()[talkedKey] = true; start(npc.dialogue, () => onShop?.(npc, person)); }
            else onShop?.(npc, person);
            return;
        }
        const key = flags()[talkedKey] ? npc.afterDialogue ?? npc.dialogue : npc.dialogue;
        flags()[talkedKey] = true;
        start(key ?? [{ speaker: name, text: '…' }], () => onTalked?.(npc.id, name, lines => start(lines)));
    }

    return {
        talk, start, say,
        get open() { return open; },
        /* (for the talk stage: who speaks, whether the words are still coming, which line, whether it waits for a choice) */
        get cast() { return lines.map(l => l.speaker).filter(Boolean); }, get speaker() { return lines[i]?.speaker ?? ''; }, get typing() { return open && shown < full.length; }, get line() { return i; }, get choosing() { return !!lines[i]?.choices && lastPage() && shown >= full.length; },
        update(dt, camera, project) {
            if (open && shown < full.length) {
                shown = Math.min(full.length, shown + dt * 55);
                text.textContent = full.slice(0, Math.floor(shown));
                if (shown >= full.length) showChoices();
            }
            for (let k = bubbles.length - 1; k >= 0; k--) {
                const b = bubbles[k];
                b.t += dt;
                const P = b.person.pos, s = project(P.x, (P.y ?? 0) + (b.person.height ?? 2) + 0.4, P.z);   // (above the speaker's head, on the ground where they stand: the open world's land is high — at y≈2.4 the bubble was underground, hidden after one frame in the corner)
                b.el.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -100%)`;
                b.el.style.opacity = s.visible && b.t < 3.6 ? 1 : 0;
                if (b.t > 4) { b.el.remove(); bubbles.splice(k, 1); }
            }
        },
    };
}
