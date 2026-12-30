// The air of a staged scene (0.72): for as long as a scene holds it, the fog, the sky and the light lean by k (0..1)
// toward the scene's own (a dark that closes in, a grey standing still), and the weather is the scene's.
// Written by content/storyScenes.js, read by engine/outdoor.js and main's clock. free() gives the sky back.
import * as THREE from 'three';
export const AIR = { k: 0, color: new THREE.Color(0x000000), near: 3, far: 20, sun: 1, hemi: 1, weather: null };
export function hold({ k = 1, color, near = 3, far = 20, sun = 1, hemi = 1, weather = null }) { AIR.k = Math.max(0, Math.min(1, k)); if (color != null) AIR.color.set(color); AIR.near = near; AIR.far = far; AIR.sun = sun; AIR.hemi = hemi; AIR.weather = weather; }
export function free() { AIR.k = 0; AIR.weather = null; }
/** After the hour's own light and fog are set, before the haze and the clouds read them. sun, hemi: the strengths aimed at. */
export function applyAir(scene, sun, hemi, top) {
    const k = AIR.k; if (k <= 0) return; const L = (a, b) => a + (b - a) * k;
    sun.intensity = L(sun.intensity, AIR.sun); hemi.intensity = L(hemi.intensity, AIR.hemi);
    scene.fog.color.lerp(AIR.color, k); scene.background.copy(scene.fog.color); top.lerp(AIR.color, k);
    scene.fog.near = L(Math.min(scene.fog.near, 60), AIR.near); scene.fog.far = L(Math.min(scene.fog.far, 260), AIR.far);
}
