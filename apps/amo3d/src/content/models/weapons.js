// Weapon models, built in code — one per amo weapon type. Each is a group whose grip sits at the
// origin and whose length runs along +y (the hand mounts tilt it). `tip` marks where spells leave.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shapedProp } from './v2/props.js';

const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.6, ...opts });
const STEEL = () => mat(0xc9ccd2, { metalness: 0.75, roughness: 0.3 });
const DARK = () => mat(0x2a2422, { metalness: 0.3 });
const LEATHER = () => mat(0x5a3520);
const WOOD = () => mat(0x6b4a2b);
const GOLD = () => mat(0xd4a84a, { metalness: 0.7, roughness: 0.35 });

function part(group, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.castShadow = true;
    group.add(o);
    return o;
}

// accent: the item's colour (amo item.color), used for gems, wraps and trims.
export function buildWeapon(type, { accent = 0x8855ff, crystalMat = null, raw = false, model = null } = {}) {
    const g = new THREE.Group();
    const tip = new THREE.Object3D();
    g.add(tip);
    const glow = crystalMat ?? new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.6, flatShading: true });
    let crystal = null, rope = null;   /* rope: a whip's lash or a flail's chain, swung by the character (models/character.js) */
    const V = model && model !== type ? VARIANTS[`${type}:${model}`] : null;   /* (0.66 Armoury I6: the type's other models and the Uniques) */
    if (V) { const r = V(g, tip, { accent, glow }) ?? {}; return { group: raw ? g : shapedProp(`weapon_${type}_${model}`, g), tip, crystal: r.crystal ?? null, rope: r.rope ?? null }; }

    switch (type) {
        case 'staff': {
            part(g, new THREE.CylinderGeometry(0.022, 0.03, 1.75, 6), WOOD(), 0, 0.2, 0);
            part(g, new THREE.TorusGeometry(0.06, 0.012, 4, 8), GOLD(), 0, 1.06, 0);
            crystal = part(g, new THREE.OctahedronGeometry(0.075), glow, 0, 1.18, 0);
            crystal.scale.y = 1.6;
            tip.position.set(0, 1.18, 0);
            break;
        }
        case 'wand': {
            part(g, new THREE.CylinderGeometry(0.012, 0.02, 0.42, 6), WOOD(), 0, 0.14, 0);
            part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.06, 6), GOLD(), 0, 0.02, 0);
            crystal = part(g, new THREE.OctahedronGeometry(0.035), glow, 0, 0.38, 0);
            tip.position.set(0, 0.38, 0);
            break;
        }
        case 'bo': {
            part(g, new THREE.CylinderGeometry(0.024, 0.024, 1.9, 6), WOOD(), 0, 0.15, 0);
            for (const y of [-0.75, 1.05]) part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6), mat(accent), 0, y, 0);
            tip.position.set(0, 1.1, 0);
            break;
        }
        case 'spear': {
            part(g, new THREE.CylinderGeometry(0.02, 0.024, 2.0, 6), WOOD(), 0, 0.3, 0);
            part(g, new THREE.ConeGeometry(0.05, 0.28, 4), STEEL(), 0, 1.44, 0).scale.z = 0.35;
            part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), mat(accent), 0, 1.27, 0);
            tip.position.set(0, 1.55, 0);
            break;
        }
        case 'dagger': {
            part(g, new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6), LEATHER(), 0, 0, 0);
            part(g, new THREE.BoxGeometry(0.11, 0.022, 0.03), GOLD(), 0, 0.065, 0);
            part(g, new THREE.BoxGeometry(0.035, 0.24, 0.01), STEEL(), 0, 0.19, 0);
            part(g, new THREE.ConeGeometry(0.025, 0.07, 4), STEEL(), 0, 0.34, 0).scale.z = 0.3;
            part(g, new THREE.SphereGeometry(0.02, 6, 4), mat(accent), 0, -0.06, 0);
            tip.position.set(0, 0.34, 0);
            break;
        }
        case 'sword': case 'greatsword': {
            const big = type === 'greatsword' ? 1.45 : 1;
            part(g, new THREE.CylinderGeometry(0.018, 0.018, 0.16 * big, 6), LEATHER(), 0, 0, 0);
            part(g, new THREE.SphereGeometry(0.028, 6, 4), mat(accent), 0, -0.09 * big, 0);
            part(g, new THREE.BoxGeometry(0.22 * big, 0.03, 0.045), GOLD(), 0, 0.09 * big, 0);
            part(g, new THREE.BoxGeometry(0.055 * big, 0.78 * big, 0.012), STEEL(), 0, 0.5 * big, 0);
            part(g, new THREE.ConeGeometry(0.04 * big, 0.12 * big, 4), STEEL(), 0, 0.95 * big, 0).scale.z = 0.3;
            part(g, new THREE.BoxGeometry(0.012, 0.6 * big, 0.014), mat(accent, { emissive: accent, emissiveIntensity: 0.4 }), 0, 0.45 * big, 0);
            tip.position.set(0, 0.95 * big, 0);
            break;
        }
        case 'mace': {
            part(g, new THREE.CylinderGeometry(0.02, 0.022, 0.6, 6), WOOD(), 0, 0.2, 0);
            part(g, new THREE.DodecahedronGeometry(0.09, 0), DARK(), 0, 0.56, 0);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                part(g, new THREE.ConeGeometry(0.025, 0.08, 4), STEEL(), Math.cos(a) * 0.09, 0.56, Math.sin(a) * 0.09, 0, 0, -Math.cos(a) * Math.PI / 2).rotation.x = Math.sin(a) * Math.PI / 2;
            }
            tip.position.set(0, 0.6, 0);
            break;
        }
        case 'halberd': {
            // A two-metre polearm, gripped a third of the way up like the spear: ash shaft and iron butt-cap; at the
            // top a broad crescent axe blade, a back hook and a long top spike, bound on with iron langets.
            part(g, new THREE.CylinderGeometry(0.021, 0.025, 2.1, 7), WOOD(), 0, 0.3, 0);
            part(g, new THREE.CylinderGeometry(0.03, 0.026, 0.07, 7), DARK(), 0, -0.73, 0);                       // butt-cap
            for (const sx of [1, -1]) part(g, new THREE.BoxGeometry(0.008, 0.3, 0.03), STEEL(), sx * 0.024, 1.22, 0);   // langets
            const blade = new THREE.Shape();
            blade.moveTo(0.02, 1.25); blade.lineTo(0.12, 1.17); blade.quadraticCurveTo(0.24, 1.2, 0.25, 1.33);
            blade.quadraticCurveTo(0.26, 1.46, 0.17, 1.55); blade.lineTo(0.02, 1.47); blade.closePath();
            const axeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: false }); axeGeo.translate(0, 0, -0.006);
            part(g, axeGeo, STEEL());
            const hook = new THREE.Shape();
            hook.moveTo(-0.02, 1.33); hook.lineTo(-0.15, 1.36); hook.lineTo(-0.19, 1.46); hook.lineTo(-0.11, 1.41); hook.lineTo(-0.02, 1.42); hook.closePath();
            const hookGeo = new THREE.ExtrudeGeometry(hook, { depth: 0.012, bevelEnabled: false }); hookGeo.translate(0, 0, -0.006);
            part(g, hookGeo, STEEL());
            const spike = part(g, new THREE.ConeGeometry(0.035, 0.36, 4), STEEL(), 0, 1.66, 0); spike.scale.z = 0.4;
            part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.05, 7), mat(accent), 0, 1.06, 0);                   // a coloured binding below the head
            tip.position.set(0, 1.84, 0);
            break;
        }
        case 'claymore': {
            // A great two-handed sword: a long leather grip for both hands, a pommel, a crossguard whose arms slope up
            // toward the blade and end in four-ball clusters, and a long tapering blade with a fuller.
            part(g, new THREE.CylinderGeometry(0.019, 0.021, 0.3, 7), LEATHER(), 0, 0.03, 0);
            part(g, new THREE.SphereGeometry(0.034, 7, 5), mat(accent), 0, -0.14, 0);                             // pommel
            part(g, new THREE.BoxGeometry(0.07, 0.04, 0.045), GOLD(), 0, 0.2, 0);                                // guard block
            for (const sx of [1, -1]) {
                const arm = part(g, new THREE.BoxGeometry(0.17, 0.026, 0.03), GOLD(), sx * 0.11, 0.24, 0, 0, 0, sx * 0.55);
                arm.castShadow = true;
                for (const [dx, dy] of [[0, 0], [0.025, 0.012], [-0.012, 0.028], [0.012, -0.022]]) part(g, new THREE.SphereGeometry(0.013, 6, 4), GOLD(), sx * (0.185 + dx), 0.3 + dy, 0);
            }
            const bl = new THREE.Shape();
            bl.moveTo(-0.032, 0.22); bl.lineTo(0.032, 0.22); bl.lineTo(0.026, 1.28); bl.lineTo(0, 1.4); bl.lineTo(-0.026, 1.28); bl.closePath();
            const blGeo = new THREE.ExtrudeGeometry(bl, { depth: 0.012, bevelEnabled: false }); blGeo.translate(0, 0, -0.006);
            part(g, blGeo, STEEL());
            part(g, new THREE.BoxGeometry(0.012, 0.8, 0.014), DARK(), 0, 0.68, 0);                                // fuller
            tip.position.set(0, 1.4, 0);
            break;
        }
        case 'whip': {
            // (2026-12-13, the user's whip sheet: for enemies) a braided leather handle with a knob; the lash itself is a rope
            // the character swings — it trails on the ground at rest and cracks out straight in a blow
            part(g, new THREE.CylinderGeometry(0.018, 0.022, 0.3, 7), LEATHER(), 0, 0.08, 0);
            part(g, new THREE.SphereGeometry(0.03, 6, 4), DARK(), 0, -0.08, 0);
            part(g, new THREE.CylinderGeometry(0.02, 0.02, 0.025, 7), mat(accent), 0, 0.2, 0);
            const anchor = new THREE.Object3D(); anchor.position.set(0, 0.23, 0); g.add(anchor);
            rope = { anchor, n: 12, seg: 0.14, r0: 0.012, r1: 0.004, color: 0x6a4428, crack: true };
            tip.position.set(0, 0.23, 0);
            break;
        }
        case 'flail': {
            // (the user's flail sheet: for enemies) a short haft with an iron ring at the top, a chain of five links and a
            // spiked iron ball that swings at its end
            part(g, new THREE.CylinderGeometry(0.02, 0.024, 0.46, 7), WOOD(), 0, 0.13, 0);
            part(g, new THREE.CylinderGeometry(0.025, 0.025, 0.12, 7), LEATHER(), 0, -0.02, 0);
            part(g, new THREE.TorusGeometry(0.022, 0.007, 4, 8), DARK(), 0, 0.38, 0);
            const anchor = new THREE.Object3D(); anchor.position.set(0, 0.39, 0); g.add(anchor);
            const ball = new THREE.Group(), iron = DARK();
            ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), iron));
            for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.6, 0.6, 0.5], [-0.6, -0.5, 0.6]]) {
                const v = new THREE.Vector3(...d).normalize(), sp = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), STEEL());
                sp.position.copy(v).multiplyScalar(0.085); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); ball.add(sp);
            }
            rope = { anchor, n: 5, seg: 0.075, r0: 0.009, r1: 0.009, color: 0x3a3634, metal: true, ball };
            tip.position.set(0, 0.39, 0);
            break;
        }
        case 'battleaxe': {
            // (2026-12-13, the user's battle-axe sheet) a long ash haft (the grip a third of the way up, the other hand near the
            // butt), at the top an iron socket with a crescent bit each side and a short spike above, honed edges bright
            part(g, new THREE.CylinderGeometry(0.022, 0.026, 1.24, 7), WOOD(), 0, 0.3, 0);
            part(g, new THREE.CylinderGeometry(0.03, 0.022, 0.05, 7), DARK(), 0, -0.33, 0);                       // butt cap
            for (const y of [0.0, -0.28]) part(g, new THREE.CylinderGeometry(0.027, 0.027, 0.13, 7), LEATHER(), 0, y, 0);   // the two grips
            part(g, new THREE.BoxGeometry(0.07, 0.2, 0.06), DARK(), 0, 0.84, 0);                                 // socket
            part(g, new THREE.ConeGeometry(0.025, 0.12, 4), STEEL(), 0, 1.0, 0);                                 // spike
            for (const sd of [1, -1]) {
                const bit = new THREE.Shape();
                bit.moveTo(0, 0.08); bit.quadraticCurveTo(0.1, 0.07, 0.19, 0.17);                                  // the upper horn
                bit.quadraticCurveTo(0.25, 0, 0.19, -0.17);                                                        // the crescent edge
                bit.quadraticCurveTo(0.1, -0.07, 0, -0.08); bit.closePath();
                const geo = new THREE.ExtrudeGeometry(bit, { depth: 0.018, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 });
                geo.translate(0.03, 0, -0.009); if (sd < 0) geo.scale(-1, 1, 1);
                part(g, geo, STEEL(), 0, 0.84, 0);
                const hone = new THREE.CatmullRomCurve3([new THREE.Vector3(0.22 * sd, 0.17, 0), new THREE.Vector3(0.27 * sd, 0, 0), new THREE.Vector3(0.22 * sd, -0.17, 0)]);
                part(g, new THREE.TubeGeometry(hone, 8, 0.006, 4), mat(0xf2f4f8, { metalness: 0.9, roughness: 0.15 }), 0, 0.84, 0);
            }
            part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.025, 7), mat(accent), 0, 0.71, 0);                 // a coloured band under the head
            tip.position.set(0.27, 0.84, 0);
            break;
        }
        case 'axe': {
            // A bearded war axe: an ash haft flaring to a knob at the butt; at the top an iron socket round the haft,
            // a flat poll behind it, and the blade — narrow at the cheek, flaring to a straight cutting edge with a
            // toe up and a beard sweeping down — with a bright honed strip along the edge.
            part(g, new THREE.CylinderGeometry(0.019, 0.023, 0.74, 7), WOOD(), 0, 0.27, 0);
            part(g, new THREE.CylinderGeometry(0.027, 0.02, 0.05, 7), WOOD(), 0, -0.11, 0);                     // butt knob
            part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.14, 7), LEATHER(), 0, 0.02, 0);                  // grip wrap
            part(g, new THREE.BoxGeometry(0.055, 0.1, 0.05), DARK(), 0, 0.6, 0);                                // socket
            part(g, new THREE.BoxGeometry(0.035, 0.06, 0.042), DARK(), -0.04, 0.6, 0);                          // poll
            const bit = new THREE.Shape();
            bit.moveTo(0.026, 0.635); bit.lineTo(0.09, 0.645); bit.lineTo(0.17, 0.69);                         // top of the cheek up to the toe
            bit.quadraticCurveTo(0.185, 0.6, 0.165, 0.5);                                                       // the cutting edge
            bit.quadraticCurveTo(0.12, 0.52, 0.08, 0.575); bit.lineTo(0.026, 0.57); bit.closePath();             // the beard back to the socket
            const bitGeo = new THREE.ExtrudeGeometry(bit, { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); bitGeo.translate(0, 0, -0.008);
            bitGeo.translate(-0.026, -0.6, 0); bitGeo.scale(1.25, 1.25, 1); bitGeo.translate(0.026, 0.6, 0);   // a proper war axe head, not a hatchet
            part(g, bitGeo, STEEL());
            const sc = (x, y) => new THREE.Vector3(0.026 + (x - 0.026) * 1.25, 0.6 + (y - 0.6) * 1.25, 0);
            const hone = new THREE.CatmullRomCurve3([sc(0.17, 0.69), sc(0.181, 0.6), sc(0.165, 0.5)]);
            part(g, new THREE.TubeGeometry(hone, 8, 0.005, 4), mat(0xf2f4f8, { metalness: 0.9, roughness: 0.15 }));
            part(g, new THREE.CylinderGeometry(0.025, 0.025, 0.02, 7), mat(accent), 0, 0.53, 0);               // a coloured band under the head
            tip.position.set(0.22, 0.6, 0);
            break;
        }
        case 'shield': {
            const kite = new THREE.Shape();
            kite.moveTo(0, 0.3); kite.quadraticCurveTo(0.22, 0.28, 0.22, 0.1); kite.quadraticCurveTo(0.18, -0.2, 0, -0.38);
            kite.quadraticCurveTo(-0.18, -0.2, -0.22, 0.1); kite.quadraticCurveTo(-0.22, 0.28, 0, 0.3);
            const face = part(g, new THREE.ExtrudeGeometry(kite, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), mat(accent), 0, 0, 0, 0, Math.PI / 2, 0);
            face.position.x = -0.02;
            const boss = part(g, new THREE.SphereGeometry(0.05, 8, 5), GOLD(), 0.04, 0.02, 0);
            boss.scale.x = 0.6;
            tip.position.set(0.05, 0, 0);
            break;
        }
        case 'bow': {
            // A recurve bow gripped at the middle: the wrapped grip in the hand, the limbs sweeping back toward the
            // archer and flicking forward at the tips, the string behind the grip at brace height.
            const limb = sy => new THREE.CatmullRomCurve3([new THREE.Vector3(0, sy * 0.07, 0.0), new THREE.Vector3(0, sy * 0.32, -0.06),
                new THREE.Vector3(0, sy * 0.58, -0.15), new THREE.Vector3(0, sy * 0.7, -0.15), new THREE.Vector3(0, sy * 0.76, -0.1)]);
            for (const sy of [1, -1]) part(g, new THREE.TubeGeometry(limb(sy), 16, 0.016, 6), WOOD());
            part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.16, 7), LEATHER(), 0, 0, 0.0);                          // grip
            part(g, new THREE.CylinderGeometry(0.026, 0.026, 0.02, 7), mat(accent), 0, 0.09, 0);
            part(g, new THREE.CylinderGeometry(0.026, 0.026, 0.02, 7), mat(accent), 0, -0.09, 0);
            const string = part(g, new THREE.CylinderGeometry(0.0025, 0.0025, 1.36, 3), mat(0xece4d0), 0, 0, -0.135);   // from tip to tip
            string.name = 'bowString';   /* (character.js draws it back to the hand: the user's bow sheet, 03) */
            string.scale.y = 1;
            tip.position.set(0, 0.05, 0.05);
            break;
        }
        case 'crossbow': {
            // A crossbow carried by its grip: the wooden stock running forward, a steel prod across the front with its
            // string drawn back to the nut, the trigger under the stock and a stirrup at the nose.
            part(g, new THREE.BoxGeometry(0.05, 0.06, 0.66), WOOD(), 0, 0.03, 0.2);                                   // stock
            part(g, new THREE.BoxGeometry(0.055, 0.1, 0.16), WOOD(), 0, -0.01, -0.17);                                // butt
            part(g, new THREE.BoxGeometry(0.012, 0.05, 0.02), DARK(), 0, -0.03, 0.02);                                // trigger
            const prod = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 0.07, 0.42), new THREE.Vector3(-0.14, 0.07, 0.5), new THREE.Vector3(0, 0.07, 0.53),
                new THREE.Vector3(0.14, 0.07, 0.5), new THREE.Vector3(0.3, 0.07, 0.42)]);
            part(g, new THREE.TubeGeometry(prod, 14, 0.013, 5), STEEL());
            for (const sx of [1, -1]) {   // the string, from each prod tip back to the nut
                const a = new THREE.Vector3(sx * 0.3, 0.07, 0.42), b = new THREE.Vector3(0, 0.07, 0.24), m = a.clone().add(b).multiplyScalar(0.5);
                const str = part(g, new THREE.CylinderGeometry(0.0025, 0.0025, a.distanceTo(b), 3), mat(0xece4d0), m.x, m.y, m.z);
                str.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
            }
            part(g, new THREE.TorusGeometry(0.04, 0.008, 4, 10, Math.PI), STEEL(), 0, 0.03, 0.56, 0, 0, Math.PI);      // stirrup
            part(g, new THREE.BoxGeometry(0.03, 0.03, 0.03), mat(accent), 0, 0.075, 0.24);                            // nut
            tip.position.set(0, 0.08, 0.55);
            break;
        }
        // Tools (gathering, game/gathering.js) and the torch.
        case 'pickaxe': {   // an ash haft with a two-pointed iron head
            part(g, new THREE.CylinderGeometry(0.018, 0.022, 0.7, 7), WOOD(), 0, 0.25, 0);
            part(g, new THREE.CylinderGeometry(0.023, 0.023, 0.13, 7), LEATHER(), 0, 0.0, 0);
            part(g, new THREE.BoxGeometry(0.05, 0.07, 0.05), DARK(), 0, 0.6, 0);
            const pick = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.24, 0.52, 0), new THREE.Vector3(-0.1, 0.61, 0), new THREE.Vector3(0.1, 0.61, 0), new THREE.Vector3(0.24, 0.52, 0)]);
            part(g, new THREE.TubeGeometry(pick, 10, 0.016, 5), STEEL());
            part(g, new THREE.ConeGeometry(0.017, 0.06, 5), STEEL(), 0.26, 0.5, 0, 0, 0, Math.PI * 0.75);
            part(g, new THREE.ConeGeometry(0.017, 0.06, 5), STEEL(), -0.26, 0.5, 0, 0, 0, -Math.PI * 0.75);
            tip.position.set(0.25, 0.5, 0);
            break;
        }
        case 'sickle': {   // a short wooden grip and a crescent blade
            part(g, new THREE.CylinderGeometry(0.018, 0.02, 0.2, 6), WOOD(), 0, 0.05, 0);
            const arc = new THREE.TorusGeometry(0.14, 0.012, 4, 14, Math.PI * 1.15);
            part(g, arc, STEEL(), 0.12, 0.2, 0, 0, 0, -0.3);
            tip.position.set(0.24, 0.3, 0);
            break;
        }
        case 'rod': {   // a long, thin rod, a reel near the grip, a line from the tip
            part(g, new THREE.CylinderGeometry(0.006, 0.016, 1.7, 5), WOOD(), 0, 0.75, 0);
            part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), DARK(), 0.03, 0.1, 0, 0, 0, Math.PI / 2);
            part(g, new THREE.CylinderGeometry(0.0015, 0.0015, 0.9, 3), mat(0xeeeeee), 0, 1.15, 0.05, 0.4, 0, 0);
            tip.position.set(0, 1.6, 0);
            break;
        }
        case 'torch': {   // a stick, pitch-soaked rags at its head, a flame
            part(g, new THREE.CylinderGeometry(0.018, 0.022, 0.5, 6), WOOD(), 0, 0.15, 0);
            part(g, new THREE.CylinderGeometry(0.035, 0.028, 0.1, 7), mat(0x3a2a1a), 0, 0.42, 0);
            const flame = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
            const f1 = part(g, new THREE.ConeGeometry(0.05, 0.16, 7), flame, 0, 0.54, 0); f1.castShadow = false;
            const f2 = part(g, new THREE.ConeGeometry(0.03, 0.11, 6), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.53, 0); f2.castShadow = false;
            g.userData.flame = [f1, f2];
            tip.position.set(0, 0.56, 0);
            break;
        }
        default: // fists: nothing in hand
            break;
    }
    return { group: raw ? g : shapedProp(`weapon_${type}`, g), tip, crystal, rope };   // (its layer from the Sculptor, if it has one)
}

// ── (0.66 Armoury I6) each weapon type's other two models, and the eight Uniques — grip at the origin, along +y, as above ──
const extrude = (shape, depth = 0.012, bevel = 0) => { const geo = new THREE.ExtrudeGeometry(shape, bevel ? { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 } : { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2); return geo; };
const shape = pts => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (const p of pts.slice(1)) sh.lineTo(...p); sh.closePath(); return sh; };
const EMIT = (c, k = 1.4) => mat(c, { emissive: c, emissiveIntensity: k });
const shaft = (g, len, y, r0 = 0.022, r1 = 0.026, m = WOOD()) => part(g, new THREE.CylinderGeometry(r0, r1, len, 7), m, 0, y, 0);
function bowLimbs(g, m, reach = 0.76, back = 0.15, flick = 0.05, r = 0.016) {   /* (a bow's limbs and its string, named for character.js's draw) */
    const limb = sy => new THREE.CatmullRomCurve3([new THREE.Vector3(0, sy * 0.07, 0), new THREE.Vector3(0, sy * reach * 0.42, -back * 0.4),
        new THREE.Vector3(0, sy * reach * 0.76, -back), new THREE.Vector3(0, sy * reach * 0.92, -back), new THREE.Vector3(0, sy * reach, -back + flick)]);
    for (const sy of [1, -1]) part(g, new THREE.TubeGeometry(limb(sy), 16, r, 6), m);
    const string = part(g, new THREE.CylinderGeometry(0.0025, 0.0025, reach * 1.79, 3), mat(0xece4d0), 0, 0, -back + flick - 0.04); string.name = 'bowString';
}
// A round-lit tube along points [x, y, z, radius, colour]: smooth from ring to ring (Eldrin's staff).
function limb(pts, seg, n = 7) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), F = cv.computeFrenetFrames(seg), pos = [], col = [], idx = [], v = new THREE.Vector3(), c = new THREE.Color(), c2 = new THREE.Color();
    for (let i = 0; i <= seg; i++) {
        const u = i / seg, q = u * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(q)), f = q - k, r = pts[k][3] + (pts[k + 1][3] - pts[k][3]) * f;
        cv.getPoint(u, v); c.set(pts[k][4]).lerp(c2.set(pts[k + 1][4]), f);
        for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, N = F.normals[i], B = F.binormals[i]; pos.push(v.x + N.x * x + B.x * y, v.y + N.y * x + B.y * y, v.z + N.z * x + B.z * y); col.push(c.r, c.g, c.b); }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
    for (const [e, up] of [[0, 0], [seg, 1]]) { cv.getPoint(e / seg, v); const m = pos.length / 3; pos.push(v.x, v.y, v.z); col.push(...col.slice(e * n * 3, e * n * 3 + 3)); for (let j = 0; j < n; j++) { const a = e * n + j, b = e * n + (j + 1) % n; idx.push(...(up ? [m, a, b] : [m, b, a])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const VARIANTS = {
    // Eldrin's own (the user, 2026-12-27: "give Eldrin a new staff"): ash wood bound in old silver, its head three living
    // branches closing round a pale crystal; a long leather grip, so the hand can slide up it to walk with it as a cane.
    'staff:eldrin': (g, tip, { glow }) => {
        const A = '#8a6c4a', D = '#5e4630', L = '#4a2c1c', L2 = '#6a4228', R = '#8c1a22', S = [];
        S.push(limb([[0, -0.72, 0, 0.021, D], [0.006, -0.55, 0.003, 0.024, A], [-0.005, -0.38, 0.004, 0.022, A], [0.004, -0.2, -0.003, 0.025, D], [0, 0, 0, 0.022, A], [0, 0.3, 0, 0.022, A], [0, 0.55, 0, 0.023, A], [0.007, 0.7, -0.003, 0.027, D], [-0.004, 0.84, 0.004, 0.024, A], [0, 0.98, 0, 0.034, D]], 30));
        const wrap = []; for (let i = 0; i <= 20; i++) wrap.push([0, -0.1 + i * 0.031, 0, i % 2 ? 0.0295 : 0.0265, i % 2 ? L2 : L]); S.push(limb(wrap, 20));
        S.push(limb([[0, 0.535, 0, 0.0305, R], [0, 0.55, 0, 0.033, R], [0, 0.565, 0, 0.0305, R]], 2));
        for (let k = 0; k < 3; k++) {
            const at = (a, r, y, w, c) => [Math.cos(k * 2.094 + a) * r, y, Math.sin(k * 2.094 + a) * r, w, c];
            S.push(limb([at(0, 0.014, 0.94, 0.02, D), at(0.35, 0.05, 1.02, 0.017, A), at(0.8, 0.082, 1.1, 0.015, A), at(1.25, 0.082, 1.2, 0.012, A), at(1.7, 0.052, 1.29, 0.009, D), at(2.3, 0.04, 1.36, 0.006, D), at(3.0, 0.058, 1.41, 0.003, D)], 14, 6));
        }
        S.push(limb([[0.018, 0.72, 0.008, 0.013, D], [0.05, 0.77, 0.018, 0.008, A], [0.062, 0.82, 0.014, 0.003, D]], 4, 5));   /* (a twig cut short) */
        const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), silver = new THREE.MeshStandardMaterial({ color: 0x8f949a, metalness: 0.7, roughness: 0.38 });
        part(g, mergeGeometries(S), wood);
        const ring = (y, r, h) => { const q = new THREE.LatheGeometry([[r - 0.004, -h], [r + 0.003, -h * 0.8], [r, -h * 0.4], [r, h * 0.4], [r + 0.003, h * 0.8], [r - 0.004, h]].map(p => new THREE.Vector2(...p)), 9); q.translate(0, y, 0); return q; };
        const foot = new THREE.LatheGeometry([[0, -0.79], [0.012, -0.785], [0.02, -0.76], [0.025, -0.7], [0.029, -0.66], [0.022, -0.655]].map(p => new THREE.Vector2(...p)), 9);
        part(g, mergeGeometries([foot, ring(-0.125, 0.029, 0.018), ring(0.6, 0.029, 0.014), ring(0.955, 0.04, 0.03)]), silver);
        const c = part(g, new THREE.LatheGeometry([[0, -0.085], [0.03, -0.045], [0.04, 0.02], [0.027, 0.07], [0, 0.115]].map(p => new THREE.Vector2(...p)), 6), glow, 0, 1.14, 0);
        tip.position.set(0, 1.15, 0); g.userData.foot = -0.79; return { crystal: c };
    },
    'wand:rod': (g, tip, { glow }) => { part(g, new THREE.CylinderGeometry(0.01, 0.014, 0.44, 6), STEEL(), 0, 0.15, 0); part(g, new THREE.TorusGeometry(0.026, 0.006, 4, 10), GOLD(), 0, 0.34, 0, Math.PI / 2);
        part(g, new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6), LEATHER(), 0, 0.0, 0); const c = part(g, new THREE.SphereGeometry(0.022, 6, 4), glow, 0, 0.39, 0); tip.position.set(0, 0.4, 0); return { crystal: c }; },
    'wand:branch': (g, tip, { glow }) => { const w = WOOD(); [[0, 0.06, 0, 0.1], [0.008, 0.2, 0, -0.12], [-0.004, 0.32, 0, 0.1]].forEach(([x, y, z, rz]) => part(g, new THREE.CylinderGeometry(0.011, 0.015, 0.15, 5), w, x, y, z, 0, 0, rz));
        for (const s of [1, -1]) part(g, new THREE.ConeGeometry(0.008, 0.07, 4), w, s * 0.018, 0.42, 0, 0, 0, -s * 0.35);
        const c = part(g, new THREE.OctahedronGeometry(0.026), glow, 0, 0.42, 0); tip.position.set(0, 0.42, 0); return { crystal: c }; },
    'staff:crook': (g, tip, { glow }) => { shaft(g, 1.75, 0.2, 0.022, 0.03); part(g, new THREE.TorusGeometry(0.1, 0.02, 5, 12, Math.PI * 1.25), WOOD(), -0.1, 1.07, 0, 0, 0, -Math.PI * 0.12);
        part(g, new THREE.CylinderGeometry(0.004, 0.004, 0.1, 3), DARK(), -0.19, 1.03, 0); const c = part(g, new THREE.OctahedronGeometry(0.05), glow, -0.19, 0.95, 0); c.scale.y = 1.5; tip.position.set(-0.19, 0.95, 0); return { crystal: c }; },
    'staff:orb': (g, tip, { glow }) => { shaft(g, 1.75, 0.2, 0.022, 0.03); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, p = part(g, new THREE.TorusGeometry(0.07, 0.008, 3, 8, Math.PI), GOLD(), 0, 1.16, 0, 0, a, Math.PI / 2); p.scale.set(1, 1.25, 1); }
        part(g, new THREE.TorusGeometry(0.05, 0.012, 4, 10), GOLD(), 0, 1.08, 0, Math.PI / 2); const c = part(g, new THREE.SphereGeometry(0.06, 10, 7), glow, 0, 1.16, 0); tip.position.set(0, 1.16, 0); return { crystal: c }; },
    'bo:iron_bo': (g, tip, { accent }) => { shaft(g, 1.9, 0.15, 0.024, 0.024); for (const y of [-0.78, -0.62, 0.92, 1.08]) part(g, new THREE.CylinderGeometry(0.029, 0.029, 0.05, 7), STEEL(), 0, y, 0);
        part(g, new THREE.CylinderGeometry(0.027, 0.027, 0.16, 7), mat(accent), 0, 0.15, 0); tip.position.set(0, 1.1, 0); },
    'bo:ringed': (g, tip) => { shaft(g, 1.9, 0.15, 0.024, 0.024); part(g, new THREE.TorusGeometry(0.075, 0.009, 4, 14), DARK(), 0, 1.17, 0);
        for (const a of [0.5, 1.6, 2.7]) part(g, new THREE.TorusGeometry(0.024, 0.005, 3, 8), GOLD(), Math.cos(a) * 0.075, 1.17 + Math.sin(a) * 0.075 - 0.02, 0); tip.position.set(0, 1.24, 0); },
    'spear:winged': (g, tip, { accent }) => { shaft(g, 2.0, 0.3, 0.02, 0.024); const h = part(g, new THREE.ConeGeometry(0.055, 0.34, 4), STEEL(), 0, 1.46, 0); h.scale.z = 0.35;
        for (const s of [1, -1]) part(g, new THREE.BoxGeometry(0.09, 0.018, 0.016), STEEL(), s * 0.05, 1.28, 0, 0, 0, s * 0.35); part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), mat(accent), 0, 1.22, 0); tip.position.set(0, 1.62, 0); },
    'spear:glaive': (g, tip, { accent }) => { shaft(g, 2.0, 0.3, 0.021, 0.025); part(g, extrude(shape([[0.02, 1.28], [0.06, 1.3], [0.11, 1.42], [0.1, 1.58], [0.03, 1.72], [0.035, 1.52], [-0.02, 1.4], [-0.02, 1.3]]), 0.012, 0.003), STEEL());
        part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), mat(accent), 0, 1.24, 0); tip.position.set(0.03, 1.72, 0); },
    'dagger:curved': (g, tip, { accent }) => { part(g, new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6), LEATHER()); part(g, new THREE.BoxGeometry(0.09, 0.02, 0.028), GOLD(), 0, 0.065, 0);
        const bl = new THREE.Shape(); bl.moveTo(-0.018, 0.07); bl.lineTo(0.018, 0.07); bl.quadraticCurveTo(0.03, 0.2, -0.04, 0.33); bl.quadraticCurveTo(-0.005, 0.2, -0.018, 0.07);
        part(g, extrude(bl, 0.01, 0.002), STEEL()); part(g, new THREE.SphereGeometry(0.02, 6, 4), mat(accent), 0, -0.06, 0); tip.position.set(-0.04, 0.33, 0); },
    'dagger:stiletto': (g, tip, { accent }) => { part(g, new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6), LEATHER()); part(g, new THREE.TorusGeometry(0.03, 0.007, 4, 10), STEEL(), 0, 0.07, 0);
        part(g, new THREE.ConeGeometry(0.014, 0.32, 4), STEEL(), 0, 0.23, 0); part(g, new THREE.SphereGeometry(0.018, 6, 4), mat(accent), 0, -0.065, 0); tip.position.set(0, 0.39, 0); },
    'sword:broad': (g, tip, { accent }) => { part(g, new THREE.CylinderGeometry(0.019, 0.019, 0.17, 6), LEATHER()); part(g, new THREE.TorusGeometry(0.03, 0.012, 5, 10), mat(accent), 0, -0.1, 0);
        for (const s of [1, -1]) part(g, new THREE.BoxGeometry(0.13, 0.028, 0.04), GOLD(), s * 0.07, 0.085, 0, 0, 0, -s * 0.25);
        part(g, extrude(shape([[-0.042, 0.1], [0.042, 0.1], [0.036, 0.86], [0, 0.98], [-0.036, 0.86]]), 0.013, 0.003), STEEL()); part(g, new THREE.BoxGeometry(0.014, 0.6, 0.016), DARK(), 0, 0.45, 0); tip.position.set(0, 0.98, 0); },
    'sword:runed': (g, tip, { accent }) => { part(g, new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), mat(0x2a2030)); part(g, new THREE.OctahedronGeometry(0.03), EMIT(accent), 0, -0.1, 0);
        part(g, new THREE.BoxGeometry(0.2, 0.03, 0.04), DARK(), 0, 0.09, 0); part(g, extrude(shape([[-0.03, 0.1], [0.03, 0.1], [0.04, 0.55], [0.02, 0.9], [0, 1.0], [-0.02, 0.9], [-0.04, 0.55]]), 0.012, 0.002), STEEL());
        for (let i = 0; i < 6; i++) part(g, new THREE.BoxGeometry(i % 2 ? 0.02 : 0.012, 0.03, 0.016), EMIT(accent, 1.8), 0, 0.2 + i * 0.11, 0); tip.position.set(0, 1.0, 0); },
    'greatsword:claymore': (g, tip, H) => { const w = buildWeapon('claymore', { accent: H.accent, raw: true }); for (const c of [...w.group.children]) g.add(c); tip.position.copy(w.tip.position); },
    'greatsword:flamberge': (g, tip, { accent }) => { part(g, new THREE.CylinderGeometry(0.02, 0.022, 0.3, 7), LEATHER(), 0, 0.03, 0); part(g, new THREE.SphereGeometry(0.034, 7, 5), mat(accent), 0, -0.14, 0);
        part(g, new THREE.BoxGeometry(0.34, 0.03, 0.04), GOLD(), 0, 0.2, 0); for (const s of [1, -1]) part(g, new THREE.SphereGeometry(0.02, 6, 4), GOLD(), s * 0.17, 0.2, 0);
        const L = [], R = []; for (let i = 0; i <= 12; i++) { const y = 0.22 + i * 0.09, w = (0.034 - i * 0.0012) * (1 + 0.35 * Math.sin(i * Math.PI / 1.5)); L.push([-w, y]); R.unshift([w, y]); }
        part(g, extrude(shape([...L, [0, 1.44], ...R]), 0.012), STEEL()); part(g, new THREE.BoxGeometry(0.01, 0.4, 0.014), DARK(), 0, 0.45, 0); tip.position.set(0, 1.44, 0); },
    'battleaxe:double': (g, tip, { accent }) => { shaft(g, 1.24, 0.3); part(g, new THREE.CylinderGeometry(0.03, 0.022, 0.05, 7), DARK(), 0, -0.33, 0); part(g, new THREE.BoxGeometry(0.07, 0.22, 0.06), DARK(), 0, 0.84, 0);
        for (const sd of [1, -1]) { const geo = extrude(shape([[0.03, 0.06], [0.12, 0.12], [0.2, 0.22], [0.25, 0.0], [0.2, -0.22], [0.12, -0.12], [0.03, -0.06]]), 0.018, 0.005); if (sd < 0) geo.scale(-1, 1, 1); part(g, geo, STEEL(), 0, 0.84, 0); }
        part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.025, 7), mat(accent), 0, 0.71, 0); tip.position.set(0.25, 0.84, 0); },
    'battleaxe:bearded': (g, tip, { accent }) => { shaft(g, 1.24, 0.3); part(g, new THREE.CylinderGeometry(0.03, 0.022, 0.05, 7), DARK(), 0, -0.33, 0); part(g, new THREE.BoxGeometry(0.07, 0.2, 0.06), DARK(), 0, 0.86, 0);
        part(g, new THREE.BoxGeometry(0.05, 0.07, 0.05), DARK(), -0.05, 0.88, 0); part(g, extrude(shape([[0.03, 0.95], [0.14, 0.98], [0.26, 1.04], [0.28, 0.82], [0.24, 0.62], [0.12, 0.7], [0.03, 0.8]]), 0.018, 0.005), STEEL());
        part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.025, 7), mat(accent), 0, 0.74, 0); tip.position.set(0.28, 0.84, 0); },
    'mace:flanged': (g, tip, { accent }) => { shaft(g, 0.6, 0.2, 0.02, 0.022, DARK()); part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.14, 6), LEATHER(), 0, 0.0, 0);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; part(g, extrude(shape([[0, -0.08], [0.07, -0.04], [0.075, 0.06], [0, 0.1]]), 0.012), STEEL(), Math.cos(a) * 0.012, 0.56, Math.sin(a) * 0.012, 0, -a, 0); }
        part(g, new THREE.ConeGeometry(0.02, 0.06, 6), STEEL(), 0, 0.68, 0); part(g, new THREE.SphereGeometry(0.02, 6, 4), mat(accent), 0, -0.1, 0); tip.position.set(0, 0.66, 0); },
    'mace:morningstar': (g, tip, { accent }) => { shaft(g, 0.66, 0.22, 0.02, 0.024); part(g, new THREE.CylinderGeometry(0.025, 0.025, 0.14, 7), LEATHER(), 0, 0.0, 0);
        const ball = part(g, new THREE.IcosahedronGeometry(0.075, 0), DARK(), 0, 0.6, 0); for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.6, 0.6, 0.5], [-0.6, 0.6, -0.5], [0.6, -0.3, -0.6], [-0.6, -0.3, 0.6]]) {
            const v = new THREE.Vector3(...d).normalize(), sp = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.07, 4), STEEL()); sp.position.copy(v).multiplyScalar(0.09); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); ball.add(sp); }
        part(g, new THREE.CylinderGeometry(0.026, 0.026, 0.02, 7), mat(accent), 0, 0.5, 0); tip.position.set(0, 0.66, 0); },
    'axe:hatchet': (g, tip, { accent }) => { shaft(g, 0.6, 0.2, 0.018, 0.022); part(g, new THREE.CylinderGeometry(0.023, 0.023, 0.12, 7), LEATHER(), 0, 0.0, 0); part(g, new THREE.BoxGeometry(0.05, 0.08, 0.045), DARK(), 0, 0.47, 0);
        part(g, extrude(shape([[0.025, 0.5], [0.1, 0.52], [0.13, 0.54], [0.135, 0.42], [0.1, 0.43], [0.025, 0.44]]), 0.014, 0.004), STEEL()); part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.02, 7), mat(accent), 0, 0.41, 0); tip.position.set(0.13, 0.48, 0); },
    'axe:tomahawk': (g, tip, { accent }) => { shaft(g, 0.62, 0.21, 0.016, 0.019); for (const y of [-0.02, 0.06]) part(g, new THREE.CylinderGeometry(0.021, 0.021, 0.03, 7), mat(accent), 0, y, 0);
        part(g, new THREE.BoxGeometry(0.04, 0.06, 0.04), DARK(), 0, 0.5, 0); part(g, new THREE.ConeGeometry(0.018, 0.08, 4), STEEL(), -0.05, 0.5, 0, 0, 0, Math.PI / 2);
        part(g, extrude(shape([[0.02, 0.52], [0.09, 0.56], [0.15, 0.6], [0.15, 0.42], [0.09, 0.45], [0.02, 0.48]]), 0.012, 0.003), STEEL()); tip.position.set(0.15, 0.5, 0); },
    'shield:round': (g, tip, { accent }) => { const f = part(g, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16), mat(accent), -0.02, 0, 0, 0, 0, Math.PI / 2);
        part(g, new THREE.TorusGeometry(0.3, 0.014, 4, 20), DARK(), 0, 0, 0, 0, Math.PI / 2, 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; part(g, new THREE.SphereGeometry(0.012, 4, 3), STEEL(), 0.005, Math.cos(a) * 0.26, Math.sin(a) * 0.26); }
        const b = part(g, new THREE.SphereGeometry(0.07, 8, 5), STEEL(), 0.02, 0, 0); b.scale.x = 0.6; tip.position.set(0.05, 0, 0); },
    'shield:kite': (g, tip, { accent }) => { const k = new THREE.Shape(); k.moveTo(0, 0.34); k.quadraticCurveTo(0.2, 0.33, 0.2, 0.2); k.quadraticCurveTo(0.16, -0.25, 0, -0.56); k.quadraticCurveTo(-0.16, -0.25, -0.2, 0.2); k.quadraticCurveTo(-0.2, 0.33, 0, 0.34);
        part(g, extrude(k, 0.035, 0.012), mat(accent), -0.02, 0.06, 0, 0, Math.PI / 2, 0); part(g, new THREE.BoxGeometry(0.012, 0.8, 0.04), GOLD(), 0.008, -0.04, 0); part(g, new THREE.BoxGeometry(0.012, 0.04, 0.32), GOLD(), 0.008, 0.2, 0); tip.position.set(0.05, 0, 0); },
    'bow:longbow': (g, tip, { accent }) => { bowLimbs(g, WOOD(), 0.98, 0.1, 0.0, 0.015); part(g, new THREE.CylinderGeometry(0.023, 0.023, 0.16, 7), LEATHER()); part(g, new THREE.CylinderGeometry(0.025, 0.025, 0.02, 7), mat(accent), 0, 0.09, 0); tip.position.set(0, 0.05, 0.05); },
    'bow:shortbow': (g, tip, { accent }) => { bowLimbs(g, WOOD(), 0.6, 0.12, 0.03, 0.015); part(g, new THREE.CylinderGeometry(0.022, 0.022, 0.13, 7), LEATHER()); part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.02, 7), mat(accent), 0, -0.075, 0); tip.position.set(0, 0.05, 0.05); },
    'crossbow:arbalest': (g, tip, { accent }) => { part(g, new THREE.BoxGeometry(0.06, 0.07, 0.78), WOOD(), 0, 0.03, 0.24); part(g, new THREE.BoxGeometry(0.065, 0.12, 0.18), WOOD(), 0, -0.01, -0.2); part(g, new THREE.BoxGeometry(0.012, 0.05, 0.02), DARK(), 0, -0.03, 0.02);
        part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.36, 0.08, 0.5], [-0.17, 0.08, 0.6], [0, 0.08, 0.63], [0.17, 0.08, 0.6], [0.36, 0.08, 0.5]].map(p => new THREE.Vector3(...p))), 14, 0.018, 5), DARK());
        for (const sx of [1, -1]) { const a = new THREE.Vector3(sx * 0.36, 0.08, 0.5), b = new THREE.Vector3(0, 0.08, 0.26), m = a.clone().add(b).multiplyScalar(0.5); const st = part(g, new THREE.CylinderGeometry(0.003, 0.003, a.distanceTo(b), 3), mat(0xece4d0), m.x, m.y, m.z); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
        part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), DARK(), 0, 0.03, -0.08, 0, 0, Math.PI / 2); part(g, new THREE.BoxGeometry(0.035, 0.035, 0.035), mat(accent), 0, 0.085, 0.26); tip.position.set(0, 0.08, 0.64); },
    'crossbow:light': (g, tip, { accent }) => { part(g, new THREE.BoxGeometry(0.04, 0.05, 0.52), WOOD(), 0, 0.03, 0.16); part(g, new THREE.BoxGeometry(0.045, 0.08, 0.12), WOOD(), 0, -0.005, -0.14); part(g, new THREE.BoxGeometry(0.01, 0.04, 0.018), DARK(), 0, -0.025, 0.02);
        part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.22, 0.06, 0.34], [-0.1, 0.06, 0.4], [0, 0.06, 0.42], [0.1, 0.06, 0.4], [0.22, 0.06, 0.34]].map(p => new THREE.Vector3(...p))), 12, 0.01, 5), WOOD());
        for (const sx of [1, -1]) { const a = new THREE.Vector3(sx * 0.22, 0.06, 0.34), b = new THREE.Vector3(0, 0.06, 0.2), m = a.clone().add(b).multiplyScalar(0.5); const st = part(g, new THREE.CylinderGeometry(0.0022, 0.0022, a.distanceTo(b), 3), mat(0xece4d0), m.x, m.y, m.z); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
        part(g, new THREE.BoxGeometry(0.026, 0.026, 0.026), mat(accent), 0, 0.065, 0.2); tip.position.set(0, 0.07, 0.43); },

    // the Uniques: each its own make and glow
    'staff:u_concord_staff': (g, tip) => { shaft(g, 1.8, 0.22, 0.022, 0.028, mat(0xe8e2d4, { roughness: 0.4 })); for (const y of [-0.5, 0.5, 0.95]) part(g, new THREE.TorusGeometry(0.03, 0.008, 4, 10), GOLD(), 0, y, 0, Math.PI / 2);
        for (let i = 0; i < 3; i++) part(g, new THREE.TorusGeometry(0.08, 0.008, 4, 16), GOLD(), 0, 1.2, 0, Math.PI / 2 + 0.6, i * Math.PI / 3 * 2, 0);
        const c = part(g, new THREE.OctahedronGeometry(0.055), EMIT(0xffe8a0, 2.2), 0, 1.2, 0); c.scale.y = 1.5; tip.position.set(0, 1.2, 0); return { crystal: c }; },
    'staff:u_heartwood': (g, tip) => { const w = mat(0x5a3a22); shaft(g, 1.7, 0.18, 0.024, 0.032, w); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; part(g, new THREE.CylinderGeometry(0.008, 0.014, 0.22, 5), w, Math.cos(a) * 0.05, 1.1, Math.sin(a) * 0.05, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); }
        for (let i = 0; i < 6; i++) { const a = i * 1.1; part(g, new THREE.ConeGeometry(0.02, 0.06, 4), mat(0x4a8a3a), Math.cos(a) * 0.1, 1.18 + (i % 2) * 0.04, Math.sin(a) * 0.1, 0, a, 1.2); }
        const c = part(g, new THREE.IcosahedronGeometry(0.055, 0), EMIT(0x60e080, 2), 0, 1.14, 0); tip.position.set(0, 1.14, 0); return { crystal: c }; },
    'sword:u_concord_blade': (g, tip) => { part(g, new THREE.CylinderGeometry(0.019, 0.019, 0.17, 6), mat(0xe8e2d4)); part(g, new THREE.OctahedronGeometry(0.03), EMIT(0xffe8a0, 2), 0, -0.1, 0);
        for (const s of [1, -1]) part(g, extrude(shape([[0, 0.07], [0.16, 0.14], [0.12, 0.1], [0.04, 0.06]]), 0.03), GOLD(), 0, 0, 0, 0, 0, 0).scale.x = s;
        part(g, extrude(shape([[-0.036, 0.1], [0.036, 0.1], [0.03, 0.9], [0, 1.04], [-0.03, 0.9]]), 0.012, 0.002), mat(0xf4f0e4, { metalness: 0.8, roughness: 0.2 })); part(g, new THREE.BoxGeometry(0.012, 0.72, 0.016), EMIT(0xffd860, 1.6), 0, 0.5, 0); tip.position.set(0, 1.04, 0); },
    'sword:u_cleaver': (g, tip) => { part(g, new THREE.CylinderGeometry(0.022, 0.022, 0.2, 6), LEATHER()); part(g, new THREE.SphereGeometry(0.032, 6, 4), DARK(), 0, -0.12, 0); part(g, new THREE.BoxGeometry(0.16, 0.04, 0.05), DARK(), 0, 0.11, 0);
        part(g, extrude(shape([[-0.03, 0.12], [0.03, 0.12], [0.12, 0.3], [0.13, 0.92], [0.06, 0.96], [0.0, 0.9], [-0.03, 0.6]]), 0.018, 0.004), mat(0x3a3a42, { metalness: 0.6, roughness: 0.4 }));
        part(g, new THREE.BoxGeometry(0.008, 0.64, 0.02), EMIT(0xe03020, 1.8), 0.12, 0.6, 0); tip.position.set(0.12, 0.92, 0); },
    'dagger:u_dusk_fang': (g, tip) => { part(g, new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6), mat(0x2a2030)); part(g, new THREE.TorusGeometry(0.03, 0.008, 4, 10, Math.PI), DARK(), 0, 0.07, 0, 0, 0, Math.PI);
        const bl = new THREE.Shape(); bl.moveTo(-0.02, 0.07); bl.lineTo(0.02, 0.07); bl.quadraticCurveTo(0.04, 0.22, -0.03, 0.36); bl.quadraticCurveTo(-0.008, 0.2, -0.02, 0.07); part(g, extrude(bl, 0.01, 0.002), mat(0x4a3a6a, { metalness: 0.7, roughness: 0.3 }));
        part(g, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.02, 0.07, 0), new THREE.Vector3(0.042, 0.22, 0), new THREE.Vector3(-0.03, 0.36, 0)), 8, 0.004, 3), EMIT(0xb080ff, 2)); tip.position.set(-0.03, 0.36, 0); },
    'dagger:u_void_dagger': (g, tip) => { part(g, new THREE.CylinderGeometry(0.016, 0.016, 0.11, 6), DARK()); part(g, new THREE.TorusGeometry(0.035, 0.009, 4, 12), mat(0x1a1420, { metalness: 0.6 }), 0, 0.075, 0);
        part(g, extrude(shape([[-0.024, 0.08], [0.024, 0.08], [0.016, 0.3], [0, 0.38], [-0.016, 0.3]]), 0.012, 0.002), mat(0x0e0c14, { metalness: 0.8, roughness: 0.2 })); part(g, new THREE.BoxGeometry(0.008, 0.24, 0.016), EMIT(0x8a3aff, 2.4), 0, 0.22, 0);
        part(g, new THREE.OctahedronGeometry(0.022), EMIT(0x8a3aff, 2.4), 0, -0.07, 0); tip.position.set(0, 0.38, 0); },
    'bow:u_eternal_draw': (g, tip) => { bowLimbs(g, GOLD(), 0.8, 0.16, 0.06, 0.017); part(g, new THREE.CylinderGeometry(0.024, 0.024, 0.16, 7), mat(0xe8e2d4)); part(g, new THREE.OctahedronGeometry(0.03), EMIT(0xffe8a0, 2.2), 0, 0, 0.03);
        for (const sy of [1, -1]) part(g, new THREE.SphereGeometry(0.016, 6, 4), EMIT(0xffe8a0, 2), 0, sy * 0.8, -0.1); tip.position.set(0, 0.05, 0.05); },
    'bow:u_void_piercer': (g, tip) => { bowLimbs(g, mat(0x1a1420, { metalness: 0.5 }), 0.92, 0.12, 0.02, 0.016); part(g, new THREE.CylinderGeometry(0.023, 0.023, 0.16, 7), DARK());
        for (const sy of [1, -1]) { part(g, new THREE.ConeGeometry(0.014, 0.08, 4), EMIT(0x8a3aff, 2.2), 0, sy * 0.95, -0.1, sy > 0 ? 0 : Math.PI, 0, 0); part(g, new THREE.ConeGeometry(0.01, 0.06, 4), mat(0x3a3a42), 0, sy * 0.45, -0.02, Math.PI / 2, 0, 0); }
        part(g, new THREE.OctahedronGeometry(0.026), EMIT(0x8a3aff, 2.4), 0, 0, 0.03); tip.position.set(0, 0.05, 0.05); },
};
/** Every model a weapon type has (the Sculptor and the Library): its own first, then the variants and Uniques. */
export const WEAPON_VARIANT_KEYS = Object.keys(VARIANTS);
