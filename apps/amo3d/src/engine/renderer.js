// WebGL renderer + perspective camera, sized to the window and set up from a quality preset.
import * as THREE from 'three';
import { installFogCull } from './fogCull.js';

export function createRenderer(quality) {
    const renderer = new THREE.WebGLRenderer({ antialias: quality.antialias, powerPreference: 'high-performance' });
    // (2026-11-28: a big screen drew every one of its pixels even on low — a 4K one, 8 million a frame) the low preset draws at
    // most ~2 million (1080p), the medium ~3.7 million (1440p); the picture is scaled up to fill the screen
    const CAP = { low: 2.1e6, medium: 3.7e6 }[quality.name] ?? Infinity;
    const fit = () => { const r = Math.min(devicePixelRatio, quality.pixelRatio), k = Math.min(1, Math.sqrt(CAP / (innerWidth * innerHeight * r * r))); renderer.setPixelRatio(r * k); renderer.setSize(innerWidth, innerHeight); };
    fit();
    renderer.debug.checkShaderErrors = /[?&]shaderdebug/.test(location.search);   // (its check after each compile is a synchronous wait on the driver: it stalls the frame and spoils parallel compiling — 2026-12-10; ?shaderdebug to see errors)
    // (2026-12-10) a warm-up compile counts the scene's lights itself, without the light pool (engine/lightPool.js): it saw every
    // lamp (20 in the open world) where the frames draw 3 or 4 — every warm-up built shaders no frame used, and the first frames
    // compiled them all again. Compiling a pooled scene hides its lamps as the pool does
    const compile = renderer.compile.bind(renderer);
    renderer.compile = (scene, cam, target = null) => {
        const into = target ?? scene;
        if (!into?.userData?.lightPool) return compile(scene, cam, target);
        const hid = [], hide = o => { if (o.isPointLight && o.visible && !o.userData.pooled) { o.visible = false; hid.push(o); } };
        into.userData.adoptLights?.(); if (target) scene.traverse(hide);   /* (the scene's own lamps: taken into the pool now; a piece not in it yet: hidden while it compiles) */
        try { return compile(scene, cam, target); } finally { for (const o of hid) o.visible = true; }
    };
    installFogCull(renderer);
    renderer.localClippingEnabled = true;   // the open world clips a stamped place's ground to its footprint
    renderer.shadowMap.enabled = quality.shadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    document.body.prepend(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1200);
    addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        fit();
    });
    return { renderer, camera };
}
