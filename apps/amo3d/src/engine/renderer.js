// WebGL renderer + perspective camera, sized to the window and set up from a quality preset.
import * as THREE from 'three';

export function createRenderer(quality) {
    const renderer = new THREE.WebGLRenderer({ antialias: quality.antialias, powerPreference: 'high-performance' });
    // (2026-11-28: a big screen drew every one of its pixels even on low — a 4K one, 8 million a frame) the low preset draws at
    // most ~2 million (1080p), the medium ~3.7 million (1440p); the picture is scaled up to fill the screen
    const CAP = { low: 2.1e6, medium: 3.7e6 }[quality.name] ?? Infinity;
    const fit = () => { const r = Math.min(devicePixelRatio, quality.pixelRatio), k = Math.min(1, Math.sqrt(CAP / (innerWidth * innerHeight * r * r))); renderer.setPixelRatio(r * k); renderer.setSize(innerWidth, innerHeight); };
    fit();
    renderer.debug.checkShaderErrors = /[?&]shaderdebug/.test(location.search);   // (its check after each compile is a synchronous wait on the driver: it stalls the frame and spoils parallel compiling — 2026-12-10; ?shaderdebug to see errors)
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
