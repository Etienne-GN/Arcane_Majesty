// The Arcane Majesty Workshop app's build (2026-12-16): the Sculptor alone (workshop.html), into workshop/dist — then
// tools/workshop.mjs names it index.html for Capacitor (workshop/capacitor.config.json) and builds the APK.
import config from './vite.config.js';

export default {
    ...config,
    publicDir: false,   // (the world map and baked land are the game's: not in the Workshop)
    build: { ...config.build, outDir: 'workshop/dist', emptyOutDir: true, rollupOptions: { input: { workshop: 'workshop.html' } } },
};
