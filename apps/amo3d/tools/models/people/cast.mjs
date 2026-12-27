import { createServer } from '/home/etienne/projects/Arcane_Majesty/apps/amo3d/node_modules/vite/dist/node/index.js';
import { writeFileSync } from 'node:fs';
globalThis.innerHeight = 720; globalThis.innerWidth = 1280; globalThis.devicePixelRatio = 1; globalThis.addEventListener ??= () => {}; globalThis.location ??= { search: '' }; globalThis.localStorage ??= { getItem: () => null, setItem() {} }; globalThis.window ??= globalThis;
const v = await createServer({ root: '/home/etienne/projects/Arcane_Majesty/apps/amo3d', configFile: false, resolve: { alias: { '@rules': '/home/etienne/projects/Arcane_Majesty/packages/rules/index.js' } }, server: { middlewareMode: true, watch: null, hmr: false, fs: { strict: false } }, appType: 'custom', logLevel: 'error' });
const { npcCast } = await v.ssrLoadModule('/src/content/castList.js'), P = (await v.ssrLoadModule('/src/content/people.js')).PEOPLE;
const C = npcCast(), ids = new Set(C.map(c => c.id)); for (const c of C) writeFileSync(`${process.argv[2]}/n_${c.id}.json`, JSON.stringify({ look: c.look }));
console.log(C.length, 'people; files with no one:', Object.keys(P).filter(i => !ids.has(i)).join(' ') || 'none'); console.log('no file:', C.filter(c => !P[c.id]).map(c => c.id).join(' '));
await v.close(); process.exit(0);
