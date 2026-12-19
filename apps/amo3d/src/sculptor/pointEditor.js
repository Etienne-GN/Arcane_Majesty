// The point editor (2026-11-23: "make the face editor"): reshape the v2 base bodies by hand, in the browser — no Blender.
// The body is shown still (its rest shape) with every point as a dot; pick a dot and drag it (it moves in the plane facing
// you; its mirror on the other side follows). Saves go into the chosen shape layer (docs/3d/characters/LAYERS_PLAN.md).
//   createPointEditor({ THREE, scene, camera, renderer, getBody(id) → { table, mesh, alt, io, go }, bodies: [{ id, name }],
//   alts, viewRect() → the part of the canvas the edited body is drawn in (the compare splits the screen), onEnter, onExit })
// The layout (2026-11-26: "make it feel like a tool like Krita or Inkscape"): a top bar (body, layer, version, undo, save,
// close), a tool palette on the left (move, add, remove, orbit, pan; the views; the regions), a properties panel on the
// right (what is shown, the reference, the selected point), a navigation pad (pan, zoom, turn — or nudge the point) and the
// reference in a floating window (moved by its title, sized from its corner, or laid over the model as tracing paper).
// The S Pen (or any pen) works the current tool, shows the point it would take as it hovers, and its side button turns the
// view; once a pen has been used, fingers only navigate (one turns, two zoom and pan) so a resting palm moves nothing.
import REF_HAIR from './base_mesh_reference.jpg';
import REF_BALD from './base_mesh_reference_bald.jpg';
// (2026-12-07, the user's sheets, one per sex, with a side view without arms: docs/3d/characters/base_<sex>_reference_bald.jpg;
// the "hair" ones are the same sheets with the old sheet's hair laid on each figure — the female's ponytail too)
import REF_M_BALD from './ref_male_bald.jpg';
import REF_M_HAIR from './ref_male_hair.jpg';
import REF_F_BALD from './ref_female_bald.jpg';
import REF_F_HAIR from './ref_female_hair.jpg';
import REF_HORSE from './ref_horse.jpg';   // (the user's horse sheet, docs/3d/creatures/horse_reference.jpg: front three-quarter above, back below)   // (the hairless sheet: same layout)   // the reference sheet (docs/3d/characters/base_mesh_reference.jpg), 896 × 1200
import REF_COW from './ref_cow.jpg';
import REF_PIG from './ref_pig.jpg';
import REF_WOLF from './ref_wolf.jpg';
import REF_FOX from './ref_fox.jpg';
import REF_CHICKEN from './ref_chicken.jpg';
import REF_RAT from './ref_rat.jpg';
import REF_CAT from './ref_cat.jpg';
import REF_DEER from './ref_deer.jpg';
import REF_CROW from './ref_crow.jpg';
import REF_HAWK from './ref_hawk.jpg';
import REF_SPIDER from './ref_spider.jpg';
import REF_GRIZZLY_BEAR from './ref_grizzly_bear.jpg';
import REF_BLACK_BEAR from './ref_black_bear.jpg';
import REF_GOAT from './ref_goat.jpg';
import REF_SHEEP from './ref_sheep.jpg';
import REF_SQUIRREL from './ref_squirrel.jpg';
import REF_CHIPMUNK from './ref_chipmunk.jpg';
import REF_SNAKE from './ref_snake.jpg';
import REF_CROCODILE from './ref_crocodile.jpg';   // (2026-11-27, the user's animal sheets: docs/3d/creatures/<kind>_reference.jpg — front and three-quarter sitting, side and back standing)
// body-variant reference sheets (assets/references/*.jpeg → copied here), one per variant
import REF_MALE_ELDER from './ref_male_elder.jpg';
import REF_MALE_ELDER_FAT from './ref_male_elder_fat.jpg';
import REF_MALE_ELDER_SKINNY from './ref_male_elder_skinny.jpg';
import REF_MALE_FAT from './ref_male_fat.jpg';
import REF_MALE_KID from './ref_male_kid.jpg';
import REF_MALE_SKINNY from './ref_male_skinny.jpg';
import REF_FEMALE_ELDER from './ref_female_elder.jpg';
import REF_FEMALE_ELDER_FAT from './ref_female_elder_fat.jpg';
import REF_FEMALE_ELDER_SKINNY from './ref_female_elder_skinny.jpg';
import REF_FEMALE_FAT from './ref_female_fat.jpg';
import REF_FEMALE_KID from './ref_female_kid.jpg';
import REF_FEMALE_SKINNY from './ref_female_skinny.jpg';
import { layerFromPositions, faceKey } from '../content/models/v2/skin.js';
import { BODY_TYPES as BODY_TYPE_LIST } from '../content/models/v2/bodyTypes.js';
// (2026-12-09) the newer body types' sheets, picked up when their file is there (sculptor/ref_<id>.jpg) — the buffed bodies
// and the werewolves; their views' boxes start at the base sheet's, until measured
const LATER_REFS = Object.fromEntries(Object.entries(import.meta.glob('./ref_{male,female}_{buff,werewolf}.jpg', { eager: true, import: 'default' })).map(([p, u]) => [p.slice(6, -4), u]));
// Where each view sits on the sheet: [x0, y0, x1, y1] — the whole figure, and its head
const REF = {
    // (2026-12-07: each sex its own sheet — the whole figure, hair and ponytail included, +12 px; noarms: the side without arms)
    male: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    /* (2026-12-14: the user's updated female sheets, 864×1157, with and without hair — the bodies in the same places; their own layout, the female body types keep the old one) */
    female: { front: [[10, 98, 349, 590], [105, 99, 255, 254]], side: [[358, 99, 523, 587], [366, 100, 516, 255]], back: [[524, 98, 862, 585], [617, 99, 767, 254]], noarms: [[356, 642, 521, 1122], [366, 643, 516, 798]] },
    // body-variant sheets (same 896x1200 layout as the base sheets; boxes start at base values — tune with Fit)
    male_elder: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    male_elder_fat: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    male_elder_skinny: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    male_fat: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    male_kid: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    male_skinny: { front: [[18, 80, 359, 608], [113, 75, 263, 230]], side: [[377, 79, 542, 608], [384, 74, 534, 229]], back: [[549, 80, 890, 607], [644, 75, 794, 230]], noarms: [[635, 666, 800, 1157], [642, 661, 792, 816]] },
    female_elder: { front: [[10, 98, 361, 611], [110, 93, 260, 248]], side: [[376, 99, 541, 608], [383, 94, 533, 249]], back: [[543, 94, 894, 608], [643, 89, 793, 244]], noarms: [[376, 660, 541, 1147], [383, 655, 533, 810]] },
    female_elder_fat: { front: [[10, 98, 361, 611], [110, 93, 260, 248]], side: [[376, 99, 541, 608], [383, 94, 533, 249]], back: [[543, 94, 894, 608], [643, 89, 793, 244]], noarms: [[376, 660, 541, 1147], [383, 655, 533, 810]] },
    female_elder_skinny: { front: [[10, 98, 361, 611], [110, 93, 260, 248]], side: [[376, 99, 541, 608], [383, 94, 533, 249]], back: [[543, 94, 894, 608], [643, 89, 793, 244]], noarms: [[376, 660, 541, 1147], [383, 655, 533, 810]] },
    female_fat: { front: [[10, 98, 361, 611], [110, 93, 260, 248]], side: [[376, 99, 541, 608], [383, 94, 533, 249]], back: [[543, 94, 894, 608], [643, 89, 793, 244]], noarms: [[376, 660, 541, 1147], [383, 655, 533, 810]] },
    female_kid: { front: [[10, 98, 361, 611], [110, 93, 260, 248]], side: [[376, 99, 541, 608], [383, 94, 533, 249]], back: [[543, 94, 894, 608], [643, 89, 793, 244]], noarms: [[376, 660, 541, 1147], [383, 655, 533, 810]] },
    female_skinny: { front: [[10, 98, 361, 611], [110, 93, 260, 248]], side: [[376, 99, 541, 608], [383, 94, 533, 249]], back: [[543, 94, 894, 608], [643, 89, 793, 244]], noarms: [[376, 660, 541, 1147], [383, 655, 533, 810]] },
    horse: { front: [[220, 130, 720, 600], [560, 140, 720, 310]], side: [[220, 130, 720, 600], [560, 140, 720, 310]], back: [[350, 660, 550, 1050], [400, 660, 500, 780]] },
    // the animal sheets (measured, +12 px): front (sitting), side (standing), back; the head boxes round each view's head
    cow: { front: [[154, 144, 350, 500], [170, 140, 340, 320]], side: [[46, 656, 462, 980], [40, 640, 210, 800]], back: [[596, 640, 788, 1094], [590, 630, 800, 760]] },
    pig: { front: [[160, 132, 344, 520], [165, 125, 340, 330]], side: [[48, 640, 458, 992], [40, 640, 200, 800]], back: [[608, 630, 776, 1104], [600, 625, 785, 780]] },
    wolf: { front: [[100, 120, 326, 524], [160, 115, 320, 320]], side: [[54, 620, 510, 994], [40, 620, 220, 800]], back: [[600, 615, 790, 1106], [600, 610, 790, 760]] },
    forest_fox: { front: [[92, 112, 342, 522], [150, 105, 330, 300]], side: [[58, 620, 524, 972], [40, 620, 210, 790]], back: [[570, 615, 790, 1110], [570, 610, 790, 760]] },
    // (2026-11-28) the hawk and the spider: the Cinder Hawk's and the Giant Spider's (and the Spider Queen's) sheets for now
    hawk: { front: [[136, 122, 344, 488], [136, 122, 344, 290]], side: [[64, 650, 480, 988], [40, 760, 230, 960]], back: [[604, 642, 788, 1110], [604, 642, 788, 800]] },
    spider: { front: [[54, 156, 430, 506], [150, 280, 340, 470]], side: [[54, 724, 568, 974], [280, 740, 568, 960]], back: [[528, 644, 860, 1084], [600, 720, 790, 900]] },
    // (2026-11-28, the third set: the bears, goat, sheep, squirrel, chipmunk, snake, crocodile — the black bear takes the grizzly's boxes)
    grizzly_bear: { front: [[114, 118, 382, 510], [114, 118, 382, 306]], side: [[36, 680, 470, 988], [36, 680, 218, 849]], back: [[582, 640, 790, 1104], [582, 640, 790, 807]] },
    black_bear: { front: [[114, 118, 382, 510], [114, 118, 382, 306]], side: [[36, 680, 470, 988], [36, 680, 218, 849]], back: [[582, 640, 790, 1104], [582, 640, 790, 807]] },
    goat: { front: [[136, 100, 358, 520], [136, 100, 358, 301]], side: [[30, 602, 492, 996], [30, 602, 224, 818]], back: [[584, 598, 788, 1092], [584, 598, 788, 775]] },
    sheep: { front: [[114, 124, 380, 514], [114, 124, 380, 311]], side: [[32, 654, 490, 982], [32, 654, 224, 834]], back: [[552, 640, 820, 1064], [552, 640, 820, 792]] },
    squirrel: { front: [[140, 102, 350, 514], [140, 102, 350, 299]], side: [[38, 618, 538, 980], [38, 618, 248, 817]], back: [[512, 616, 786, 1102], [512, 616, 786, 790]] },
    chipmunk: { front: [[126, 110, 360, 514], [126, 110, 360, 303]], side: [[30, 718, 556, 968], [30, 718, 250, 855]], back: [[514, 614, 790, 1112], [514, 614, 790, 793]] },
    snake: { front: [[70, 116, 424, 508], [70, 116, 424, 304]], side: [[28, 698, 568, 992], [28, 698, 254, 859]], back: [[526, 612, 842, 1104], [526, 612, 842, 789]] },
    crocodile: { front: [[66, 132, 416, 484], [66, 132, 416, 300]], side: [[20, 746, 532, 968], [20, 746, 235, 868]], back: [[520, 644, 826, 1090], [520, 644, 826, 804]] },
    // (2026-11-27, the second set: chicken, rat, cat, deer, crow — measured, +12 px)
    chicken: { front: [[144, 128, 340, 520], [144, 128, 340, 316]], side: [[84, 642, 426, 996], [84, 642, 227, 819]], back: [[588, 648, 778, 1064], [588, 648, 778, 797]] },
    rat: { front: [[106, 134, 352, 516], [106, 134, 352, 317]], side: [[40, 682, 538, 992], [40, 682, 249, 837]], back: [[512, 634, 824, 1080], [512, 634, 824, 794]] },
    cat: { front: [[114, 132, 342, 524], [114, 132, 342, 320]], side: [[64, 654, 536, 994], [64, 654, 262, 824]], back: [[518, 634, 802, 1104], [518, 634, 802, 803]] },
    deer: { front: [[146, 122, 340, 522], [146, 122, 340, 314]], side: [[62, 642, 444, 990], [62, 642, 222, 816]], back: [[614, 632, 762, 1086], [614, 632, 762, 795]] },
    crow: { front: [[150, 152, 350, 522], [150, 152, 350, 329]], side: [[60, 650, 492, 996], [60, 650, 241, 823]], back: [[592, 656, 790, 1064], [592, 656, 790, 802]] },
};
const REF_IMG = { horse: REF_HORSE, cow: REF_COW, pig: REF_PIG, wolf: REF_WOLF, forest_fox: REF_FOX, chicken: REF_CHICKEN, rat: REF_RAT, cat: REF_CAT, deer: REF_DEER, crow: REF_CROW, hawk: REF_HAWK, spider: REF_SPIDER, grizzly_bear: REF_GRIZZLY_BEAR, black_bear: REF_BLACK_BEAR, goat: REF_GOAT, sheep: REF_SHEEP, squirrel: REF_SQUIRREL, chipmunk: REF_CHIPMUNK, snake: REF_SNAKE, crocodile: REF_CROCODILE,
    male_elder: REF_MALE_ELDER, male_elder_fat: REF_MALE_ELDER_FAT, male_elder_skinny: REF_MALE_ELDER_SKINNY, male_fat: REF_MALE_FAT, male_kid: REF_MALE_KID, male_skinny: REF_MALE_SKINNY,
    female_elder: REF_FEMALE_ELDER, female_elder_fat: REF_FEMALE_ELDER_FAT, female_elder_skinny: REF_FEMALE_ELDER_SKINNY, female_fat: REF_FEMALE_FAT, female_kid: REF_FEMALE_KID, female_skinny: REF_FEMALE_SKINNY, ...LATER_REFS };   // ('cat': the Library's Cat clone — its own id finds it)

const HUMAN = s => s === 'male' || s === 'female' || /^(male|female)_/.test(s);   // (the characters' bodies, including the body variants; anything else is a creature, framed by its own size)   // (a kind's own sheet; the characters share the base sheet)
// The palette's icons (2026-11-26: "a small stickman to preview the view"): a stick figure seen from each view, and one
// lit where each region is (the rest dim) — inline SVG, in the button's own colour
const svg = body => `<svg viewBox="0 0 24 32" width="22" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const DIM = 'opacity=".3"';
const ICON = {
    front: svg('<circle cx="12" cy="6" r="4"/><circle cx="10.5" cy="5.5" r=".6" fill="currentColor" stroke="none"/><circle cx="13.5" cy="5.5" r=".6" fill="currentColor" stroke="none"/><path d="M12 10v10M6 13l6-1 6 1M5 19l1-6M19 19l-1-6M12 20l-4 9M12 20l4 9"/>'),
    quarter: svg('<circle cx="13" cy="6" r="4"/><circle cx="14.5" cy="5.5" r=".6" fill="currentColor" stroke="none"/><circle cx="16.6" cy="6" r=".5" fill="currentColor" stroke="none"/><path d="M12 10v10M8 13l4-1 5 1M7 19l1-6M18 19l-1-6M12 20l-3 9M12 20l4 9"/>'),
    side: svg('<circle cx="12" cy="6" r="4"/><path d="M16 6.5l1.8 1"/><circle cx="14.2" cy="5.3" r=".6" fill="currentColor" stroke="none"/><path d="M12 10v10M12 13l1 6M12 20l-1 9M12 20l2 9"/>'),
    back: svg('<circle cx="12" cy="6" r="4" fill="currentColor" fill-opacity=".35"/><path d="M12 10v10M6 13l6-1 6 1M5 19l1-6M19 19l-1-6M12 20l-4 9M12 20l4 9"/>'),
    below: svg('<circle cx="12" cy="4.5" r="3"/><path d="M12 7.5v7M7.5 10l4.5-1 4.5 1M12 14.5l-3 6M12 14.5l3 6"/><path d="M12 31v-6M9.5 27.5L12 25l2.5 2.5"/>'),
    r_head: svg(`<circle cx="12" cy="6" r="4.6" stroke-width="2.6"/><path ${DIM} d="M12 10v10M6 13l6-1 6 1M5 19l1-6M19 19l-1-6M12 20l-4 9M12 20l4 9"/>`),
    r_upper: svg(`<circle cx="12" cy="6" r="4" stroke-width="2.4"/><path stroke-width="2.4" d="M12 10v10M6 13l6-1 6 1M5 19l1-6M19 19l-1-6"/><path ${DIM} d="M12 20l-4 9M12 20l4 9"/>`),
    r_all: svg('<circle cx="12" cy="6" r="4" stroke-width="2.4"/><path stroke-width="2.4" d="M12 10v10M6 13l6-1 6 1M5 19l1-6M19 19l-1-6M12 20l-4 9M12 20l4 9"/>'),
    move: svg('<path d="M12 4v24M2 16h20M12 4l-3 3M12 4l3 3M12 28l-3-3M12 28l3-3M2 16l3-3M2 16l3 3M22 16l-3-3M22 16l-3 3"/>'),
    add: svg('<circle cx="8" cy="20" r="3" fill="currentColor"/><circle cx="20" cy="20" r="3" fill="currentColor"/><path d="M11 20h6"/><path d="M14 6v8M10 10h8" stroke-width="2.4"/>'),
    edge: svg('<path d="M4 26L20 6M4 6l16 20" stroke-dasharray="2 3"/><path d="M4 26L20 6" stroke-width="2.6"/><circle cx="4" cy="26" r="2.6" fill="currentColor"/><circle cx="20" cy="6" r="2.6" fill="currentColor"/>'),
    group: svg('<rect x="3" y="8" width="18" height="16" rx="2" stroke-dasharray="3 2"/><circle cx="9" cy="14" r="2.2" fill="currentColor"/><circle cx="15" cy="18" r="2.2" fill="currentColor"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/>'),
    facing: svg('<path d="M3 27L17 27L10 13Z"/><path d="M13 6a8 8 0 0 1 8 8" /><path d="M21 14l-3.5-1.5M21 14l1.5-3.5"/>'),
    fuse: svg('<circle cx="5" cy="10" r="2.6" fill="currentColor"/><circle cx="19" cy="10" r="2.6" fill="currentColor"/><path d="M7 12l4 8M17 12l-4 8"/><circle cx="12" cy="24" r="3.4" fill="currentColor"/>'),
    paint: svg('<path d="M14 4l6 6-9 9-6-6z"/><path d="M5 13c-2 2-3 5-2 9 4 1 7 0 9-2" fill="currentColor" fill-opacity=".5"/>'),
    remove: svg('<circle cx="12" cy="20" r="3.5" fill="currentColor"/><path d="M8 9h8" stroke-width="2.4"/>'),
    orbit: svg('<path d="M20 12a8.5 8.5 0 1 0 1 7"/><path d="M21 6v6h-6"/><circle cx="12" cy="16" r="2" fill="currentColor"/>'),
    polish: svg('<path d="M2 16c3-6 7-9 10-9s7 3 10 9c-3 6-7 9-10 9s-7-3-10-9z"/><circle cx="12" cy="16" r="3.5" fill="currentColor"/>'),
    hair: svg('<path d="M6 13a6 6 0 0 1 12 0" stroke-width="3"/><path d="M5 12c0-5 3-8 7-8s7 3 7 8" fill="currentColor" fill-opacity=".5"/><circle cx="12" cy="15" r="6"/><path d="M12 21v6"/>'),
    pan: svg('<path d="M8 17V8a1.8 1.8 0 0 1 3.6 0v7M11.6 15V5.5a1.8 1.8 0 0 1 3.6 0V15M15.2 15V7.5a1.8 1.8 0 0 1 3.6 0V19a8 8 0 0 1-8 8h-1a7 7 0 0 1-5.5-2.8L3 19a1.8 1.8 0 0 1 2.9-2.2L8 19"/>'),
};
// The bars' icons (2026-11-27: one line style instead of emoji that each phone draws its own way)
const ic = body => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const UI = {
    brush: ic('<path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12c-3 0-5 2-5 5 0 1-1 3-2 3 4 1 8 0 9-3 1-2 0-4-2-5z" fill="currentColor" fill-opacity=".5"/>'),
    erase: ic('<path d="M16 3l5 5-11 11H5l-3-3z"/><path d="M9 10l5 5M10 21h11"/>'),
    dropper: ic('<path d="M14 4l6 6-2 2-6-6z"/><path d="M13 7l-9 9-1 5 5-1 9-9"/><path d="M5 19l2-2"/>'),
    undo: ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: ic('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    save: ic('<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>'),
    unsave: ic('<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7.5V12l3 2"/>'),
    image: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
    panel: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/><path d="M17.5 8h1M17.5 11h1M17.5 14h1"/>'),
    close: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
    more: ic('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>'),
    see: ic('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>'),
    pad: ic('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'),
};
const PREFS_KEY = 'amo3d.sculptor.ui';
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') ?? {}; } catch { return {}; } };
const savePrefs = p => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* storage blocked */ } };

export function createPointEditor({ refAlias = {}, hairless = false, THREE, scene, camera, renderer, getBody, bodies = [], alts = {}, viewRect = null, onEnter, onExit, dresses = [], dressOf = () => null, subjects = [], slotOf = () => '', bodyTypes = [], onDress = null, onCompare = null }) {
    let mirrorFull = [];   /* (the twins found; mirrorOf is them, or none with the Mirror switch off) */
    const applyMirror = () => { mirrorOf = prefs.mirror === false ? mirrorFull.map(() => -1) : mirrorFull; };
    let loaded = null, bodyMesh = null, on = false, sex = 'male', who = bodies[0]?.id, layer = null, T = null, geo = null, mesh = null, wire = null, dots = null, sel = -1, hover = -1, mirrorOf = [], drag = null;
    let region = 'head', yaw = 0, pitch = 0.05, dist = 0.55, target = new THREE.Vector3(0, 1.66, 0);
    const orbitQ = new THREE.Quaternion(), orbitE = new THREE.Euler(), orbitV = new THREE.Vector3(), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
    // (2026-11-27, the user: "I can't dezoom more on the model, nor expand the ref further, so I can superpose them")
    const MAX_DIST = 12, MAX_REF = 4000;
    const SHEET_OF = { mob_cinder_hawk: 'hawk', mob_giant_spider: 'spider', mob_spider_queen: 'spider', mob_gloom_beak: 'hawk', cinder_hawk: 'hawk', gloom_beak: 'hawk', giant_spider: 'spider', spider_queen: 'spider', mob_deer: 'deer', mob_doe: 'deer' };   /* (2026-12-02: their v2 bodies' layers too) */   // (a mob drawn after an animal's sheet)
    const rk = () => { const k = refKey ?? sex; if (REF_IMG[k] || REF[k]) return k; return (REF[sex] ? sex : refAlias[sex] ?? SHEET_OF[sex] ?? sex); };   // (whose sheet: a body variant uses its own; else base/alias)
    const refBoxKey = () => { const k = rk(); if (REF[k]) return k; if (/^male_/.test(k)) return 'male'; if (/^female_/.test(k)) return 'female'; if (REF[sex]) return sex; return k; };
    // which figure of the sheet: front, back or side by the view's turn — the side seen from the other side mirrored (the
    // sheet's side faces left: seen from +x); with the arms hidden, the side without arms (2026-12-07, the user)
    const refView = () => {
        const a = ((yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), v = a < 0.9 || a > 5.4 ? 'front' : a > 2.3 && a < 4.0 ? 'back' : 'side';
        const noArms = v === 'side' && showPart.arms === false && !!REF[refBoxKey()]?.noarms;
        return { view: noArms ? 'noarms' : v, mirror: v === 'side' && a > Math.PI };
    };
    const bald = () => hairless || !hairOn;
    const sheetHair = () => hairOn && rk() !== 'female';   /* (2026-12-14: the female fitted on her body, with or without the hair shown — her hair and the sheet's need not be as tall) */
    const refUrl = () => {
        const k = rk();
        if (REF_IMG[k]) return REF_IMG[k];   // (a variant / creature with its own sheet image)
        if (k === 'male') return bald() ? REF_M_BALD : REF_M_HAIR;
        if (k === 'female') return bald() ? REF_F_BALD : REF_F_HAIR;
        return REF_IMG[k] ?? (hairless ? REF_BALD : REF_HAIR);
    };
    let lens = null;   // (Fit's lens shift, screen px: the picture moved, not the camera)
    const redo = [];   // (2026-11-27, the user: "we have undo, we'd need redo")
    const undo = [], group = new THREE.Group(); scene.add(group); group.visible = false;
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmpM = new THREE.Matrix4(), col = new THREE.Color();
    const keyPos = k => k.split(',').map(Number);
    const COARSE = matchMedia('(pointer: coarse)').matches, NARROW = innerWidth < 760;
    const prefs = { tool: 'move', panel: !NARROW && innerHeight >= 560, padMin: false, refOn: true, refOpacity: 1, refLine: false, liveOn: false, liveColor: '#36c8ff', liveAlpha: 0.6, refSize: NARROW ? 220 : 300, refX: null, refY: null, padMode: 'view', wireOn: true, ...loadPrefs() };
    // (2026-11-27, the user: "add a transparency slider to replace the Trace button" — one value now: the reference's
    // opacity; below 1 it lies over the model, see-through, touches passing through it. An old 'trace: off' is opacity 1.)
    if ('trace' in prefs) { if (!prefs.trace) prefs.refOpacity = 1; delete prefs.trace; }
    // (2026-11-27, the user: "mobile GUI is too charged, unusable"): on a phone, once, a clear screen to start from — the
    // reference, the pad and the panel closed, a smaller reference; what is opened after is remembered as always
    const PHONE = COARSE || NARROW || innerHeight < 500;
    prefs.padOn ??= !PHONE;
    if (PHONE && !prefs.phone2) { Object.assign(prefs, { refOn: false, padOn: false, panel: false, refSize: Math.min(prefs.refSize ?? 220, 180), phone2: true }); try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* storage blocked */ } }
    if (globalThis.__workshop && !prefs.ws1) { prefs.padOn = true; prefs.ws1 = true; try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* (private mode) */ } }   /* (the Workshop app, 2026-12-16, the user: the move pad shown bottom right — on by default there) */
    const seeThrough = () => prefs.refOpacity < 0.99;
    const keep = () => savePrefs(prefs);
    renderer.domElement.style.touchAction = 'none';
    let B = null;   // (what getBody gave: the alternate this body shows, and how to reload the page)
    const LAYER_LABEL = { boar: 'Wild Boar', corrupted_boar: 'Corrupted Boar', giant_rat: 'Giant Rat', stray_cat: 'Stray Cat', hollow_cat: 'Hollow Cat', lion: 'Lion', lioness: 'Lioness', field_mouse: 'Field Mouse', white_mouse: 'White Mouse', shiba: 'Shiba', turkey: 'Turkey', llama: 'Llama', polar_bear: 'Polar Bear', arctic_fox: 'Arctic Fox', void_fox: 'Void Fox', elk: 'Elk', corrupted_elk: 'Corrupted Elk', dark_deer: 'Dark Stag', dark_deer_doe: 'Dark Doe', corrupted_deer: 'Corrupted Deer', corrupted_rabbit: 'Corrupted Rabbit', bird_bluejay: 'Blue Jay', bird_sparrow: 'Sparrow', bird_robin: 'Robin', bird_cardinal: 'Cardinal', bird_eagle: 'Eagle', bird_brown: 'Thrush', bird_black: 'Blackbird', bird_blue: 'Bluebird', bird_white: 'Dove', carrion_crow: 'Carrion Crow', heron: 'Heron', plague_heron: 'Plague Heron', vulture: 'Vulture', ash_vulture: 'Ash Vulture', giant_frog: 'Giant Frog', rot_frog: 'Rot Frog', fire_lizard: 'Fire Lizard', ember_lizard: 'Ember Lizard', glow_moth: 'Glow Moth', blight_moth: 'Blight Moth', giant_spider: 'Giant Spider', spider_queen: 'Spider Queen', cinder_hawk: 'Cinder Hawk', gloom_beak: 'Gloom-Beak', deer: 'Deer', squirrel: 'Squirrel', chipmunk: 'Chipmunk', rat: 'Rat', dog: 'Dog', snake: 'Snake', crocodile: 'Crocodile', plague_rat: 'Plague Rat', frost_bear: 'Frost Bear', male_base: 'Male base', female_base: 'Female base', wolf: 'Wolf', horse: 'Horse', forest_fox: 'Fox', feral_boar: 'Feral boar', black_bear: 'Black bear', grizzly_bear: 'Grizzly bear', rabbit: 'Rabbit', sheep: 'Sheep', cow: 'Cow', pig: 'Pig', goat: 'Goat', chicken: 'Chicken', crow: 'Crow', override: 'This character', common: 'Common', male: 'Male', female: 'Female', boy: 'Boy', girl: 'Girl', old_man: 'Old man', old_woman: 'Old woman' };
    for (const [id, name] of BODY_TYPE_LIST) LAYER_LABEL[id] ??= `${name} (body type)`;   /* (the body types: one list, bodyTypes.js) */
    const stackOf = () => [...(bodyMesh?.userData.layers ?? [sex]), ...(B?.io ? ['override'] : [])];   // (a cast character: its own override on top)

    // ---- the look of the tool ----
    const css = document.createElement('style');
    css.textContent = `
    /* (2026-11-27, the user: "make our tool bars and interface more ergonomic and neat"): one set of colours, radii and
       sizes for every part; a toggle's state (.on), the main action (.primary) and a risky one (.danger) look different */
    .pe { font: 13px var(--font); color: var(--text); box-sizing: border-box; }
    .pe *, .pe *::before, .pe *::after { box-sizing: border-box; }
    .pe-b { font: 500 13px/1 var(--font); min-width: 36px; height: 36px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--btn); color: var(--text); cursor: pointer; flex: none;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px; touch-action: manipulation; white-space: nowrap; -webkit-tap-highlight-color: transparent; transition: background .12s, border-color .12s; }
    @media (hover: hover) { .pe-b:hover:not(:disabled) { background: var(--btn-h); border-color: var(--line2); } }
    .pe-b:active:not(:disabled) { background: var(--btn-a); }
    .pe-b:focus-visible { outline: 2px solid var(--hi); outline-offset: 1px; }
    .pe-b.on { background: var(--on); border-color: var(--accent); color: #ffffff; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hi) 20%, transparent); }
    .pe-b.primary { background: linear-gradient(color-mix(in srgb, var(--accent) 85%, #fff), color-mix(in srgb, var(--accent) 85%, #000)); border-color: color-mix(in srgb, var(--hi) 66%, transparent); color: #ffffff; font-weight: 650; box-shadow: 0 2px 10px color-mix(in srgb, var(--accent) 33%, transparent); }
    @media (hover: hover) { .pe-b.primary:hover:not(:disabled) { background: linear-gradient(color-mix(in srgb, var(--accent) 72%, #fff), var(--accent)); } }
    .pe-b.danger { color: var(--danger); border-color: #ff8f8055; }
    .pe-b:disabled { opacity: .4; cursor: default; }
    .pe-b svg { flex: none; pointer-events: none; }
    .pe-b .n { min-width: 18px; padding: 2px 5px; border-radius: 9px; background: #00000055; font-size: 11px; }
    .pe-sep { width: 1px; height: 24px; background: var(--line); margin: 0 4px; flex: none; }
    .pe-grow { flex: 1 1 0; min-width: 4px; }
    .pe-break { display: none; }
    @media (pointer: coarse) { .pe-b { height: 40px; min-width: 40px; } }

    /* the top bar */
    .pe-bar { position: fixed; top: 0; left: 0; right: 0; height: 48px; display: none; align-items: center; gap: 4px; padding: 0 8px; background: var(--bg); border-bottom: 1px solid var(--line2); z-index: 8; overflow-x: auto; overflow-y: hidden; white-space: nowrap; scrollbar-width: none; }
    .pe-bar select { font: 13px var(--font); height: 36px; padding: 0 6px; border-radius: 8px; background: var(--btn); color: var(--text); border: 1px solid var(--line2); max-width: 150px; flex: 0 1 auto; min-width: 0; }
    .pe-bar .pe-b.primary { padding: 0 14px; }
    .pe-bar.wrap { height: auto; flex-wrap: wrap; padding: 6px; row-gap: 6px; overflow: visible; }
    .pe-bar.wrap .pe-break { display: block; flex-basis: 100%; height: 0; }
    .pe-bar.wrap .pe-sep { display: none; }
    .pe-bar.wrap select { flex: 1 1 0; max-width: none; }
    .pe-bar.wrap .lbl { display: none; }
    @media (pointer: coarse) { .pe-bar select { height: 40px; } }

    /* the tool palette: captioned groups; its columns fitted to the height (1, 2 or 3) */
    .pe-tools.compact:not(.more) .pe-x { display: none; }
    .pe-bar.compact { gap: 4px; padding: 4px 6px; } .pe-bar.compact .lbl, .pe-bar.compact .pe-sep, .pe-bar.compact .pe-grow { display: none; } .pe-bar.compact .pe-b { min-width: 40px; padding: 0 8px; }
    .pe-tools:not(.compact) .pe-more { display: none; }
    .pe-file { display: none; flex-direction: column; gap: 6px; margin-bottom: 4px; }
    .pe-paintbox { position: fixed; left: 8px; bottom: 40px; z-index: 6; display: none; padding: 5px 6px 6px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; }
    .pe-paintbox .pe-row { grid-template-columns: 44px 44px; gap: 4px; } .pe-paintbox .pe-b { min-width: 0; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; }
    .pe-swatch { -webkit-appearance: none; appearance: none; width: 34px; height: 34px; margin: auto; padding: 0; border: 2px solid var(--hi); border-radius: 50%; background: none; cursor: pointer; }
    .pe-swatch::-webkit-color-swatch-wrapper { padding: 0; } .pe-swatch::-webkit-color-swatch { border: none; border-radius: 50%; } .pe-swatch::-moz-color-swatch { border: none; border-radius: 50%; }
    .pe-panel .pe-row .pe-swatch { width: 36px; height: 36px; }
    .pe-file select { font: 13px var(--font); height: 40px; padding: 0 6px; border-radius: 8px; background: var(--btn); color: var(--text); border: 1px solid var(--line2); width: 100%; }
    .pe-file .pe-b { align-self: flex-start; }
    .pe-panel.compact .pe-file { display: flex; }
    .pe-tools { position: fixed; top: 56px; left: 8px; display: none; grid-template-columns: repeat(var(--cols, 1), 44px); gap: 4px; padding: 6px; background: var(--panel); border: 1px solid var(--line2); border-radius: 12px; z-index: 7;
        overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain; touch-action: pan-y; }
    .pe-tools .pe-b { width: 44px; height: 42px; min-width: 0; padding: 0; }
    .pe-tools .pe-b.on { box-shadow: inset 3px 0 0 var(--hi); }
    .pe-cap { grid-column: 1 / -1; font: 600 9px/1 var(--font); letter-spacing: .12em; text-transform: uppercase; color: var(--accent); text-align: center; padding: 6px 0 2px; border-top: 1px solid var(--line); margin-top: 2px; }
    .pe-cap:first-child { border-top: 0; margin-top: 0; padding-top: 1px; }
    @media (pointer: coarse) { .pe-tools .pe-b { height: 44px; } }

    /* the properties panel */
    .pe-panel { position: fixed; top: 56px; right: 8px; width: 256px; display: none; flex-direction: column; gap: 4px; padding: 4px 12px 12px; background: var(--panel); border: 1px solid var(--line2); border-radius: 12px; z-index: 7;
        overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #ffffff30 transparent; box-shadow: 0 8px 24px #0006; }
    .pe-panel h4 { margin: 10px 0 4px; font: 600 10px var(--font); letter-spacing: .16em; color: var(--hi); text-transform: uppercase; display: flex; align-items: center; gap: 8px; }
    .pe-panel h4::after { content: ''; flex: 1; height: 1px; background: var(--line); }
    .pe-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .pe-dc { grid-template-columns: 1fr; }
    .pe-cmp { display: grid; gap: 6px; } .pe-find { font: 13px var(--font); height: 32px; padding: 0 8px; border-radius: 8px; background: var(--btn); color: var(--text); border: 1px solid var(--line2); min-width: 0; }
    .pe-pick { display: grid; grid-template-columns: 76px 1fr; align-items: center; gap: 6px; font: 12px var(--font); color: var(--text); }
    .pe-pick select { font: 13px var(--font); height: 34px; padding: 0 6px; border-radius: 8px; background: var(--btn); color: var(--text); border: 1px solid var(--line2); min-width: 0; }
    @media (pointer: coarse) { .pe-pick select { height: 40px; } }
    .pe-panel .pe-b { height: 34px; font-size: 12.5px; justify-content: flex-start; padding: 0 8px; }
    .pe-panel .pe-b.wide { grid-column: 1 / -1; justify-content: center; }
    @media (pointer: coarse) { .pe-panel .pe-b { height: 40px; } }
    /* a toggle: its state as a small switch at its end */
    .pe-sw { justify-content: space-between !important; }
    .pe-sw::after { content: ''; flex: none; width: 22px; height: 12px; border-radius: 6px; background: #00000066 radial-gradient(circle at 6px 50%, var(--dim) 3.5px, transparent 4px); border: 1px solid var(--line2); }
    .pe-b.pe-sw.on { background: #262a3a; border-color: color-mix(in srgb, var(--accent) 40%, transparent); box-shadow: none; }
    .pe-sw.on::after { background: var(--accent) radial-gradient(circle at 15px 50%, #ffffff 3.5px, transparent 4px); border-color: var(--hi); }
    .pe-slider { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: var(--dim); margin-top: 4px; }
    .pe-slider b { font-weight: 600; color: var(--text); font-variant-numeric: tabular-nums; }
    .pe-panel input[type=range] { width: 100%; height: 28px; margin: 0; accent-color: var(--gold); touch-action: none; }
    .pe-help { font-size: 12px; color: var(--dim); line-height: 1.45; }
    .pe-panel details summary { cursor: pointer; list-style: none; }
    .pe-panel details summary::-webkit-details-marker { display: none; }
    .pe-panel details summary h4::before { content: '▸'; font-size: 10px; transition: transform .15s; }
    .pe-panel details[open] summary h4::before { transform: rotate(90deg); }

    /* the status line */
    .pe-status { position: fixed; left: 0; right: 0; bottom: 0; height: 28px; display: none; align-items: center; padding: 0 12px; font: 12px var(--font); color: var(--dim); background: var(--panel); border-top: 1px solid var(--line); z-index: 8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* the navigation pad: a View / Point switch, the nine keys, and a fold to a single button */
    .pe-partsbox { position: fixed; right: 12px; top: 56px; display: none; width: 200px; overflow: auto; padding: 6px 8px 8px; background: var(--panel); border: 1px solid var(--line2); border-radius: 12px; z-index: 7; box-shadow: 0 8px 24px #0008; scrollbar-width: thin; }
    .pe-pbh { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; font: 600 10px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--accent); }
    .pe-partsbox .pe-parts { display: flex; flex-wrap: wrap; gap: 4px; }
    .pe-partsbox .pe-parts .pe-b { height: 32px; padding: 0 9px; font-size: 12px; }
    .pe-partsbox .pe-b.pe-fold { width: 28px; height: 28px; min-width: 0; padding: 0; }
    .pe-partsbox.min { width: auto; padding: 4px; border-radius: 22px; overflow: visible; }
    .pe-partsbox.min .pe-parts, .pe-partsbox.min .pe-pbh span { display: none; } .pe-partsbox.min .pe-pbh { margin: 0; }
    .pe-partsbox.min .pe-b.pe-fold { width: 40px; height: 40px; border-radius: 20px; }
    .pe-pad { position: fixed; right: 12px; bottom: 40px; display: none; grid-template-columns: repeat(3, 40px); gap: 4px; padding: 6px; background: var(--panel); border: 1px solid var(--line2); border-radius: 12px; z-index: 7; touch-action: none; user-select: none; -webkit-user-select: none; box-shadow: 0 6px 18px #0005; }
    .pe-pad .pe-b { width: 40px; height: 38px; min-width: 0; padding: 0; font-size: 17px; }
    .pe-pad .pe-b.t { font-size: 11px; }
    .pe-padh { grid-column: 1 / -1; display: flex; gap: 4px; }
    .pe-seg { flex: 1; display: flex; padding: 2px; gap: 2px; border-radius: 8px; background: #00000055; border: 1px solid var(--line); }
    .pe-pad .pe-seg .pe-b { flex: 1; width: auto; height: 26px; font-size: 11.5px; border-color: transparent; background: transparent; border-radius: 6px; }
    .pe-pad .pe-seg .pe-b.on { background: var(--on); border-color: var(--accent); }
    .pe-pad .pe-b.pe-fold { width: 30px; height: 30px; font-size: 13px; }
    .pe-pad.min { grid-template-columns: auto; padding: 4px; border-radius: 22px; }
    .pe-pad.min > :not(.pe-padh), .pe-pad.min .pe-seg { display: none; }
    .pe-pad.min .pe-b.pe-fold { width: 40px; height: 40px; border-radius: 20px; }
    @media (pointer: coarse) { .pe-pad { grid-template-columns: repeat(3, 44px); } .pe-pad .pe-b { width: 44px; height: 42px; } .pe-pad .pe-seg .pe-b { height: 30px; } .pe-pad .pe-b.pe-fold { width: 34px; height: 34px; } .pe-pad.min .pe-b.pe-fold { width: 44px; height: 44px; border-radius: 22px; } }

    /* the reference: a floating window — title, then its tools (the see-through slider on its own row when narrow) */
    .pe-ref { position: fixed; display: none; flex-direction: column; background: var(--panel); border: 1px solid var(--line2); border-radius: 10px; z-index: 6; overflow: hidden; box-shadow: 0 8px 24px #0006; }
    .pe-ref .pe-reft { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 4px; cursor: move; touch-action: none; background: var(--bg2); border-bottom: 1px solid var(--line); }
    .pe-ref .pe-reft span { flex: 1 1 40px; min-width: 0; padding-left: 4px; color: var(--hi); font: 12.5px var(--font), serif; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pe-ref .pe-b { height: 30px; min-width: 30px; padding: 0 7px; font-size: 12.5px; }
    @media (pointer: coarse) { .pe-ref .pe-b { height: 36px; min-width: 36px; } }
    .pe-opw { flex: 1 1 90px; display: flex; align-items: center; gap: 4px; min-width: 80px; color: var(--dim); }
    .pe-ref.narrow .pe-opw { order: 9; flex-basis: 100%; padding: 0 4px; }
    .pe-ref .pe-op { flex: 1; min-width: 0; height: 24px; margin: 0; accent-color: var(--gold); touch-action: none; }
    .pe-ref .pe-pic { background-repeat: no-repeat; background-color: #3b3b3b; touch-action: none; cursor: move; }
    .pe-ref .pe-grip { position: absolute; right: 0; bottom: 0; width: 28px; height: 28px; cursor: nwse-resize; touch-action: none; background: linear-gradient(135deg, transparent 55%, var(--accent) 55%, var(--accent) 62%, transparent 62%, transparent 72%, var(--accent) 72%, var(--accent) 79%, transparent 79%); }
    .pe-ref .pe-line { position: absolute; pointer-events: none; }
    .pe-ref .pe-swatch { width: 26px; height: 26px; padding: 0; border: 1px solid var(--line); border-radius: 4px; background: none; cursor: pointer; }
    .pe-ref.trace { background: transparent; border-style: dashed; box-shadow: none; }
    .pe-ref.trace .pe-pic { pointer-events: none; background-color: transparent; }
    `;
    document.head.append(css);
    const make = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent?.append(e); return e; };
    const button = (parent, text, fn, title = '') => { const b = make('button', 'pe-b', parent); b.innerHTML = text; b.title = title; b.onclick = e => { e.stopPropagation(); fn(e); }; return b; };
    const sep = parent => make('div', 'pe-sep', parent);

    // ---- the top bar: what is edited, where it is saved, the file's actions ----
    const bar = make('div', 'pe pe-bar', document.body);
    const bodySel = make('select', '', bar); bodySel.title = 'The body edited';
    for (const b of bodies) { const o = make('option', '', bodySel, b.name); o.value = String(b.id); }
    bodySel.onchange = () => load(bodies.find(b => String(b.id) === bodySel.value)?.id ?? who);
    const layerSel = make('select', '', bar); layerSel.title = 'Save into this layer (only the difference from the others is written)';
    layerSel.onchange = () => { if (layerSel.value.startsWith('piece:')) { const at = layerSel.value.slice(6); layerSel.value = layer; B?.onPiece?.(at); return; } layer = layerSel.value; showLayers(); describe(); showFace(); toWork(); };
    const verSel = make('select', '', bar); verSel.title = 'The version of the layer: the active one, or an alternate';
    verSel.onchange = () => { if (verSel.value && !/^(game|was_active)_/.test(verSel.value)) try { localStorage.setItem(`sculptor.wip.${layer}`, verSel.value); } catch {} B.go({ alt: verSel.value ? `${layer}:${verSel.value}` : null, edit: who, layer, view: verSel.value ? null : layer }); };
    const verMenu = button(bar, UI.more, () => versionMenu(), 'Versions: save as new, make active, delete');
    const barAnchor = sep(bar); make('div', 'pe-break', bar);   // (a phone: the file's actions on a second row)
    button(bar, UI.undo, () => doUndo(), 'Undo move (Ctrl+Z)');
    button(bar, UI.redo, () => doRedo(), 'Redo move (Ctrl+Shift+Z or Ctrl+Y)');
    const saveBtn = button(bar, `${UI.save}<span>Save</span>`, () => save(), 'Save into the layer'); saveBtn.classList.add('primary');
    const undoSave = button(bar, `${UI.unsave}<span class="lbl">Undo save</span><span class="n">0</span>`, () => undoLastSave(), 'Undo last save (each save keeps the version it replaced)');
    // Apply to game (2026-12-09, the user: "the active must NEVER be the edited variant"): the work version copied into the
    // game's place — it stays the work version; what the game used before is kept (game_<time>, in the version list)
    const applyBtn = button(bar, `<b style="font-size:15px">⇧</b><span class="lbl">Apply to game</span>`, () => applyToGame(), 'Apply this work version to the game (the game\'s current version is kept in the version list)');
    make('div', 'pe-grow', bar);
    const refBtn = button(bar, UI.image, () => { prefs.refOn = !prefs.refOn; keep(); layoutRef(); }, 'Show or hide the reference');
    const panelBtn = button(bar, UI.panel, () => { prefs.panel = !prefs.panel; keep(); layout(); }, 'Properties panel');
    sep(bar);
    button(bar, UI.close, () => exit(), 'Close the editor');

    // ---- the tool palette ----
    const tools = make('div', 'pe pe-tools', document.body);
    const cap = (parent, text) => make('div', 'pe-cap', parent, text);   // (a group's name: Tool, View, Frame, Show)
    const TOOLS = [['move', ICON.move, 'Move points (V): pick a dot and drag it (its mirror follows)'], ['add', ICON.add, 'Add a point (A): pick a dot, then a neighbour — a new point halfway between them'], ['remove', ICON.remove, 'Remove a point (X): it merges into its nearest neighbour'], ['fuse', ICON.fuse, 'Fuse (F): pick a point, then the point it joins — the two become one, the faces between them go (its mirror too)'], ['edge', ICON.edge, 'Turn a line (E): pick the two ends of a line between two triangles — it turns to join their other two corners (its mirror too, where it is the same line)'], ['facing', ICON.facing, 'Turn a face (T): tap a face drawn from its wrong side (you see through it, or its inside) — it turns round (its mirror too), saved at once'], ['paint', ICON.paint, 'Paint (B): tap or drag over faces to paint them the colour chosen in the panel (Paint section: brush, eraser, eyedropper) — the fox\'s tail tip'], ['group', ICON.group, 'Group (G): tap points to add or remove them, or drag a box round them; drag any of them to move them all (their mirrors follow). Esc clears the group'], ['orbit', ICON.orbit, 'Turn the view (O)'], ['pan', ICON.pan, 'Move the view (P): strafe, up and down']];
    const toolBtns = {};
    cap(tools, 'Tool');
    for (const [id, icon, title] of TOOLS) toolBtns[id] = button(tools, icon, () => setTool(id), title);
    cap(tools, 'View');
    for (const [k, y, p, title] of [['front', 0, 0.05, 'Front'], ['quarter', 0.7, 0.1, 'Three-quarter'], ['side', Math.PI / 2, 0.05, 'Side'], ['back', Math.PI, 0.05, 'Back'], ['below', 0.3, -0.6, 'From below']]) button(tools, ICON[k], () => { yaw = y; pitch = p; }, `View: ${title.toLowerCase()}`);
    cap(tools, 'Frame');
    const regBtns = {};
    for (const [id, title] of [['head', 'The head'], ['upper', 'The upper body'], ['all', 'The whole body']]) regBtns[id] = button(tools, ICON[`r_${id}`], () => setRegion(id), `Frame and edit: ${title.toLowerCase()}`);
    cap(tools, 'Show');
    // Polish (2026-11-27, the user: "a polish option to preview the in-game model, hiding dots and lines"): the points and
    // the wireframe hidden, no point picked by a touch — the model as the game draws it. The reference (its picture and its
    // outline) stays as it is (the user: "polish should NOT remove the reference")
    let polish = false;
    const setPolish = v => { polish = v; if (dots) dots.visible = !v; if (wire) wire.visible = prefs.wireOn && !v; if (gripGroup) gripGroup.visible = (prefs.gripOn ?? true) && !v; if (v) { sel = -1; hover = -1; } polishBtn.classList.toggle('on', v); toggles.polish?.(); describe?.(); };
    const polishBtn = button(tools, ICON.polish, () => setPolish(!polish), 'Polish: preview the model as in the game — no points, no wireframe; the reference stays (press again to edit)');
    const hairBtn = button(tools, ICON.hair, () => { hairOn = !hairOn; applyHair(); toggles.hair?.(); hairBtn.classList.toggle('on', hairOn); }, 'Show or hide the hair (hidden: its points can\'t be picked; the scalp shows)');
    function setTool(id) { prefs.tool = id; keep(); addFrom = -1; edgeFrom = -1; fuseFrom = -1; if (typeof layout === 'function' && on) layout(); for (const [k, b] of Object.entries(toolBtns)) b.classList.toggle('on', k === id); describe(); }

    // ---- the properties panel ----
    const panel = make('div', 'pe pe-panel', document.body);
    // the palette on a phone: only the editing tools — the views, the frames, Show and the orbit/pan tools (fingers do that)
    // behind ⋯ at its foot
    { const firstExtra = [...tools.children].findIndex(c => c.classList.contains('pe-cap') && c.textContent === 'View');
      [...tools.children].forEach((c, n) => { if (n >= firstExtra) c.classList.add('pe-x'); });
      toolBtns.orbit?.classList.add('pe-x'); toolBtns.pan?.classList.add('pe-x');
      const more = button(tools, UI.more, () => { prefs.toolsMore = !prefs.toolsMore; keep(); more.classList.toggle('on', !!prefs.toolsMore); layout(); }, 'More: the views, the frames, Show');
      more.classList.add('pe-more'); more.classList.toggle('on', !!prefs.toolsMore); }
    // the top bar's choices of what is edited go into the panel on a phone (the bar keeps one row of actions)
    const fileRow = make('div', 'pe-file', panel);
    make('h4', '', panel, 'Show');
    const showRow = make('div', 'pe-row', panel);
    const toggles = {};
    const toggle = (id, label, get, set, title = '') => { const b = button(showRow, label, () => { set(!get()); b.classList.toggle('on', get()); }, title); b.classList.add('pe-sw'); toggles[id] = () => b.classList.toggle('on', get()); return b; };
    let cmpMode = 'off',   /* (off by default — the user, 2026-11-27; 2026-12-09: off, beside, or over it) */ hairOn = true, eyesOn = true, mouthOn = true, faceMesh = null, mouthMesh = null;
    toggle('ref', 'Reference', () => prefs.refOn, v => { prefs.refOn = v; keep(); layoutRef(); }, 'The reference window');
    // Compare (2026-12-09, "more convenient"): off → beside it (the split view) → over it (a see-through ghost on the model
    // being shaped, the same pose and angle) — the button cycles, C on a keyboard; what is compared is picked below, live
    const CMP_LABEL = { off: 'Compare', beside: 'Compare: beside', over: 'Compare: over' };
    const cmpBtn = button(showRow, CMP_LABEL[cmpMode], () => setCompare({ off: 'beside', beside: 'over', over: 'off' }[cmpMode]), 'Compare with another body (or this one as saved): beside it, then over it as a ghost, then off — C');
    cmpBtn.classList.add('pe-sw');
    function setCompare(m) { cmpMode = m; cmpBtn.innerHTML = CMP_LABEL[m]; cmpBtn.classList.toggle('on', m !== 'off'); showDress?.(); layout?.(); }
    toggles.cmp = () => { cmpBtn.innerHTML = CMP_LABEL[cmpMode]; cmpBtn.classList.toggle('on', cmpMode !== 'off'); };
    toggle('hair', 'Hair', () => hairOn, v => { hairOn = v; applyHair(); hairBtn.classList.toggle('on', hairOn); });
    toggle('eyes', 'Eyes', () => eyesOn, v => { eyesOn = v; if (faceMesh) faceMesh.visible = v && headShown(); });
    toggle('mouth', 'Mouth', () => mouthOn, v => { mouthOn = v; if (mouthMesh) mouthMesh.visible = v && headShown(); });
    toggle('wire', 'Wireframe', () => prefs.wireOn, v => { prefs.wireOn = v; keep(); if (wire) wire.visible = v && !polish; });
    toggle('partsbox', 'Parts box', () => prefs.partsBox ?? true, v => { prefs.partsBox = v; keep(); layout(); }, 'The body parts\' switches floating at the top right — off: in the panel');
    toggle('paintbox', 'Paint box', () => prefs.paintBox ?? true, v => { prefs.paintBox = v; keep(); layout(); }, 'The paint box (colour, brush, eraser, eyedropper) floating at the bottom left with the Paint tool — off: in the panel');
    toggle('pad', 'Pad', () => prefs.padOn, v => { prefs.padOn = v; keep(); layout(); }, 'The navigation pad (turn, move, zoom with buttons)');
    toggle('polish', 'Polish', () => polish, v => setPolish(v), 'The model as in the game: no points, no wireframe');
    /* (2026-12-17, the user: "adding a point does not add the mirror point … it should be optional, on weapons I'll need no
       mirror point sometimes") on: moves, added points, fused points and turned lines go to both sides; off: this side only */
    toggle('mirror', 'Mirror', () => prefs.mirror !== false, v => { prefs.mirror = v; keep(); applyMirror(); placeDots(); }, 'Edit both sides at once (moves, new points, fusing, turning lines) — off: one side only');
    /* the hands' grips and a weapon held (2026-12-13, the user: "work on the hands … see how it holds a sword, the points
       where items attach, and preview holding a dagger"): a marker on each grip (gold: the right hand, violet: the left; its
       stick the way the blade goes), seen through the fingers; Hold puts a weapon in the right hand as the game does */
    let gripGroup = null, heldGroup = null;
    toggle('grips', 'Grips', () => prefs.gripOn ?? true, v => { prefs.gripOn = v; keep(); if (gripGroup) gripGroup.visible = v && !polish; }, 'Where the hands hold a weapon: gold the right, violet the left — the stick points the way the blade goes');
    const holdRow = make('div', 'pe-pick', panel); make('span', '', holdRow, 'Hold');
    const holdSel = make('select', '', holdRow); holdSel.title = 'A weapon in the right hand, as the game holds it (the stage too) — to shape the hand round its handle';
    button(holdRow, 'Reset grips', () => resetGrips(), 'The grips back where the builder puts them (then Save)');
    holdSel.onchange = () => { prefs.hold = holdSel.value; keep(); if (!B?.hold?.(holdSel.value)) info.textContent = 'This model holds nothing.'; };
    /* the weapon in the hand, per weapon (2026-12-13, the user: "change the grip per weapon — the axe is not held ok"): moved and
       turned here, Save hold writes the weapon layer's "@hold" (every body holds that weapon so) */
    const holdBox = make('div', 'pe-dc', panel), holdIn = {};
    for (const [k, i, label, min, max, step] of [['at', 1, 'Along the handle', -0.15, 0.15, 0.002], ['at', 0, 'Sideways', -0.1, 0.1, 0.002], ['at', 2, 'Forward / back', -0.1, 0.1, 0.002], ['rot', 1, 'Turn round the handle', -180, 180, 1], ['rot', 0, 'Tilt forward / back', -90, 90, 1], ['rot', 2, 'Tilt sideways', -90, 90, 1]]) {
        const lab = make('div', 'pe-slider', holdBox); make('span', '', lab, label); const val = make('b', '', lab);
        const inp = make('input', '', holdBox); Object.assign(inp, { type: 'range', min, max, step, value: 0 });
        const show = () => { val.textContent = k === 'at' ? `${(+inp.value * 100).toFixed(1)} cm` : `${(+inp.value).toFixed(0)}°`; };
        inp.oninput = () => { show(); if (!holdNow) return; holdNow[k][i] = k === 'at' ? +inp.value : (+inp.value * Math.PI) / 180; holdDirty = true; placeGrips(); describe(); };
        holdIn[`${k}${i}`] = { inp, show, k, i };
    }
    const holdBtns = make('div', 'pe-row', holdBox);
    button(holdBtns, 'Save hold', () => saveHold(), "Save how this weapon sits in the hand, into the weapon's own layer (every body holds it so; Undo last save on the weapon takes it back)");
    button(holdBtns, 'Reset', () => { if (!holdNow) return; holdNow.at = [0, 0, 0]; holdNow.rot = [0, 0, 0]; holdDirty = true; fillHold(); placeGrips(); }, 'The weapon as the builder holds it (then Save hold)');
    let holdNow = null, holdDirty = false;
    function fillHold() { holdBox.style.display = holdNow ? '' : 'none'; if (!holdNow) return; for (const f of Object.values(holdIn)) { f.inp.value = f.k === 'at' ? holdNow.at[f.i] : (holdNow.rot[f.i] * 180) / Math.PI; f.show(); } }
    const holdMat = (at, rot) => { const H = T.hold; return new THREE.Matrix4().compose(new THREE.Vector3(...H.P0).add(new THREE.Vector3(...at)), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)).multiply(new THREE.Quaternion(...H.Q0)), new THREE.Vector3(...H.S)); };
    async function saveHold(rehold = true) {   /* (also by the main Save: 2026-12-13, the user's slider changes were lost when Save reloaded the editor) */
        if (!holdNow || !T.hold) return false; const name = `weapon_${T.hold.type}`;
        const L = await fetch(`/api/v2layer?layer=${name}`).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
        const r6 = a => a.map(v => +v.toFixed(4)), zero = [...holdNow.at, ...holdNow.rot].every(v => Math.abs(v) < 1e-4);
        if (zero) delete L['@hold']; else L['@hold'] = { at: r6(holdNow.at), rot: r6(holdNow.rot) };
        info.textContent = `Saving how the ${T.hold.type} is held…`;
        const r = await writeL(name, L, null);
        if (!r.ok) { info.textContent = `Save refused: ${(await r.json().catch(() => ({}))).error ?? r.status}`; return false; }
        holdDirty = false; await B.refreshGame?.(name); const type = T.hold.type; if (rehold) { B.hold?.(type); info.textContent = `Saved: every body holds the ${type} so.`; } return true;
    }
    function showHeld() {
        const list = B?.weapons ?? []; holdRow.style.display = B?.hold ? '' : 'none'; if (!B?.hold) return;
        if (holdSel.options.length !== list.length + 1) { holdSel.innerHTML = ''; for (const [v, t] of [['', '— nothing —'], ...list.map(w => [w, w[0].toUpperCase() + w.slice(1)])]) { const o = document.createElement('option'); o.value = v; o.textContent = t; holdSel.append(o); } }
        const now = B.held?.(); holdSel.value = now && now !== 'fists' ? now : '';
        gripGroup = new THREE.Group(); gripGroup.visible = (prefs.gripOn ?? true) && !polish; grips = {}; gripDirty = false;
        for (const G of T.grips ?? []) {
            const col = G.hand === 'R' ? 0xffc040 : 0xb070ff, mat = new THREE.MeshBasicMaterial({ color: col, depthTest: false, transparent: true, opacity: 0.9 });
            const g = new THREE.Group(); g.matrixAutoUpdate = false;
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), mat), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.1, 6), mat);
            stick.position.y = 0.05; ball.renderOrder = stick.renderOrder = 10; g.add(ball, stick); gripGroup.add(g);
            grips[G.hand] = { ...G, off0: [...G.off], off: [...G.off], marker: g, inv: new THREE.Matrix3().setFromMatrix4(G.fore).invert() };
        }
        heldGroup = new THREE.Group(); heldGroup.matrixAutoUpdate = false; for (const c of T.held ?? []) heldGroup.add(c);
        holdNow = T.hold ? { at: [...T.hold.at], rot: [...T.hold.rot] } : null; holdDirty = false; fillHold();
        group.add(gripGroup, heldGroup); placeGrips();
    }
    /* moving the grips (2026-12-13, the user: "I want to be able to move those grip dots"): Move drags a grip ball like a
       point, its mirror following; Save writes them into the layer's "@grip" (the game's hands hold there) */
    let grips = {}, gripDirty = false;
    const gripAt = (G, off = G.off) => new THREE.Vector3(G.base[0] + off[0], G.base[1] + off[1], G.base[2] + off[2]).applyMatrix4(G.fore);
    function placeGrips() {
        for (const G of Object.values(grips)) { const p = new THREE.Vector3(...G.base).add(new THREE.Vector3(...G.off)); G.marker.matrix.copy(G.fore).multiply(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)).multiply(new THREE.Matrix4().makeRotationX(G.turn)); }
        if (!heldGroup) return;   /* the weapon held: turned and moved as its hold says, then following the right grip */
        const M = new THREE.Matrix4(); if (grips.R) { const d = gripAt(grips.R).sub(gripAt(grips.R, grips.R.off0)); M.makeTranslation(d.x, d.y, d.z); }
        if (holdNow && T.hold) { const pre = T.hold.pre, C = pre.clone().multiply(holdMat(holdNow.at, holdNow.rot)).multiply(holdMat(T.hold.at, T.hold.rot).invert()).multiply(pre.clone().invert()); M.multiply(C); }
        heldGroup.matrix.copy(M);
    }
    function moveGrip(h, d) {   // d: a world move; the other hand moves mirrored (across the centre line)
        for (const [k, w] of [[h, d], [h === 'R' ? 'L' : 'R', new THREE.Vector3(-d.x, d.y, d.z)]]) {
            const G = grips[k]; if (!G) continue; const l = w.clone().applyMatrix3(G.inv);
            G.off = G.off.map((v, i) => Math.max(-0.24, Math.min(0.24, v + l.getComponent(i))));
        }
        gripDirty = true; placeGrips(); describe();
    }
    function resetGrips() { for (const G of Object.values(grips)) G.off = [0, 0, 0]; gripDirty = Object.values(grips).some(G => G.off0.some(v => v)); placeGrips(); describe(); }
    function pickGrip(e, reach) {
        if (!gripGroup?.visible) return null; const r = area(); let best = null;
        for (const [h, G] of Object.entries(grips)) { const v = gripAt(G).project(camera); if (v.z > 1) continue; const d = Math.hypot(r.left + (v.x + 1) / 2 * r.width - e.clientX, r.top + (1 - v.y) / 2 * r.height - e.clientY); if (d < Math.max(reach, 12) && (!best || d < best[0])) best = [d, h]; }
        return best?.[1] ?? null;
    }
    // Spotlight (2026-12-10, the user: "a 'my face is a spotlight' option — the back of the crotch is really dark"): a light
    // that sits on the camera and shines where it looks, no shadow — whatever is in view is lit, under the legs included
    const headlight = new THREE.PointLight(0xffffff, 0, 0, 0);
    scene.add(headlight);
    const prevBR = scene.onBeforeRender;
    scene.onBeforeRender = (...a) => { prevBR?.(...a); if (headlight.intensity) headlight.position.copy(a[2]?.isCamera ? a[2].getWorldPosition(new THREE.Vector3()) : camera.position); };
    const setHeadlight = v => { headlight.intensity = v ? 2.4 : 0; };
    setHeadlight(!!prefs.headlight);
    toggle('headlight', 'Spotlight', () => !!prefs.headlight, v => { prefs.headlight = v; keep(); setHeadlight(v); }, 'My face is a spotlight: a light on the camera, shining where you look (dark corners like under the legs)');
    // Parts (2026-12-02, the user: "make each body part togglable — human models AND animals and mobs"): one switch per
    // part the loaded body is built from (its sections: head, face, ears, arms, legs, tail, wings…; an object: each piece),
    // rebuilt whenever another body is loaded (fillParts) — a hidden part's points can't be picked
    const partsH4 = make('h4', '', panel, 'Parts');
    const partRow = make('div', 'pe-row pe-parts', panel);
    // (2026-12-16, the user: "a floating panel for body parts displaying that can be minimized like the view panel, top
    // right") the same switches in a box of their own, top right, folded to a round button; Show › Parts box off: in the panel
    const partsBox = make('div', 'pe pe-partsbox', document.body), partsHead = make('div', 'pe-pbh', partsBox);
    make('span', '', partsHead, 'Parts');
    const PARTS_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2.5"/><path d="M12 8v7M6.5 10.5h11M8.5 22l3.5-7 3.5 7"/></svg>';
    const partsFold = button(partsHead, '▾', () => { prefs.partsMin = !prefs.partsMin; keep(); layout(); }, 'Fold or unfold the parts');
    partsFold.classList.add('pe-fold');
    // Dress & compare (2026-11-27, the user: "test dress my model in the sculptor, and display it in the compare too"): the
    // edited body's dress (painted on: every edit still lands), and what the Compare shows — any subject, its own dress
    make('h4', '', panel, 'Dress & compare');
    const dcRow = make('div', 'pe-row pe-dc', panel);
    const picker = (label, opts, value, onChange, title) => { const l = make('label', 'pe-pick', dcRow); make('span', '', l, label); const sl = make('select', '', l); sl.title = title; for (const [v, t] of opts) { const o = make('option', '', sl, t); o.value = v; } sl.value = value; sl.onchange = () => onChange(sl.value); return l; };
    const keepGo = ch => { if (sessionMoves() > 0 && !confirm('Unsaved moves will be lost. Continue?')) return false; B.go({ alt: B.alt ? `${B.alt.layer}:${B.alt.name}` : null, edit: who, layer, dress: null, ...ch }); return true; };
    const DRESS_OPTS = [['', 'Undressed'], ...dresses];
    let dressPick = null, cmpPick = null, cmpDressPick = null;
    function showDress() {
        dcRow.replaceChildren(); if (!B) return;
        const other = 1 - who;
        dressPick = picker('Dress', DRESS_OPTS, dressOf(who) ?? '', v => keepGo({ [`dress${who}`]: v || null, [`dress${other}`]: dressOf(other) }), 'Dress the model being shaped (a basic outfit painted on it)');
        // what is compared — changed live (no reload: the unsaved moves stay); quick picks, and a search over the long list
        const swap = async (v, dress) => { if (!onCompare) { keepGo({ [other ? 'b' : 'a']: v, [other ? 'a' : 'b']: slotOf(who), [`alt${other}`]: null, [`dress${who}`]: dressOf(who), [`dress${other}`]: dress ?? dressOf(other) }); return; }
            info.textContent = 'Changing the compare…'; if (cmpMode === 'off') setCompare('beside'); const ok = await onCompare(other, v, dress === undefined ? dressOf(other) : dress); info.textContent = ok ? `Comparing with ${subjects.find(o => o[0] === v)?.[1] ?? v}.` : 'That one cannot be compared.'; showDress(); };
        const cmpBox = make('div', 'pe-cmp', dcRow);
        const mine = slotOf(who), baseOf = sex === 'female' ? 'base_female:new' : 'base_male:new', typeLayer = (bodyMesh?.userData.layers ?? []).find(n => /^(male|female)_/.test(n) && !/_base$/.test(n));
        const quick = [[mine, B.alt ? 'The game\'s version' : 'This one, as saved', B.alt ? 'The same body as the game has it: what your work version changes shows as the difference' : 'The same body built from its saved layers: your unsaved moves show as the difference'], [baseOf, 'The base', 'The base body of its sex'],
            ...(typeLayer && subjects.some(o => o[0] === `${typeLayer}:new`) ? [[`${typeLayer}:new`, 'Its body type', 'Its body type alone, as saved']] : [])].filter(([v], i, a) => subjects.some(o => o[0] === v) && a.findIndex(q => q[0] === v) === i);
        const qRow = make('div', 'pe-row', cmpBox); for (const [v, t, tt] of quick) { const b = button(qRow, t, () => swap(v), tt); b.classList.add('pe-sw'); b.classList.toggle('on', slotOf(other) === v); }
        const find = make('input', 'pe-find', cmpBox); Object.assign(find, { type: 'search', placeholder: 'Find a body, a creature, a character…' });
        cmpPick = picker('Compare', subjects, slotOf(other), v => swap(v), 'What stands in the Compare view'); cmpBox.append(cmpPick);
        find.oninput = () => { const q = find.value.trim().toLowerCase(), sl = cmpPick.querySelector('select'); let first = null; for (const o of sl.options) { const hit = !q || o.textContent.toLowerCase().includes(q); o.hidden = !hit; if (hit && !first) first = o; } if (q && first && sl.selectedOptions[0]?.hidden) sl.value = first.value; };
        find.onkeydown = e => { if (e.key === 'Enter') { const sl = cmpPick.querySelector('select'), o = [...sl.options].find(x => !x.hidden); if (o) swap(o.value); } };
        cmpDressPick = picker('Its dress', DRESS_OPTS, dressOf(other) ?? '', v => swap(slotOf(other), v || null), 'Dress the compared model'); cmpBox.append(cmpDressPick);
        cmpBox.style.display = cmpMode !== 'off' ? '' : 'none';
        // a character's body type (2026-12-09, the user: "a fat merchant is male_base, with male_fat, with the merchant on
        // it"): saved in the character's own file (look.body.shape) — the page rebuilt with it
        if (B.io?.setShape) {
            const types = bodyTypes.filter(([, , sx]) => sx === sex).map(([id, name]) => [id, name]), l = picker('Body type', [['', 'The base (none)'], ...types], '', async v => {
                if (sessionMoves() > 0 && !confirm('Unsaved moves will be lost. Change the body type anyway?')) { l.querySelector('select').value = cur; return; }
                const r = await B.io.setShape(v || null); if (!r?.ok) { info.textContent = 'The body type was not saved.'; return; }
                info.textContent = `Body type: ${v ? types.find(t => t[0] === v)?.[1] : 'none'} — rebuilding…`; cur = v ?? '';
                if (B.reshape) { await B.reshape(v || null); info.textContent = `Body type: ${v ? types.find(t => t[0] === v)?.[1] : 'the base'}.`; } else setTimeout(() => B.go({ alt: null, edit: who, layer: 'override' }), 500);
            }, 'The body type this character is built on (the base, then this, then the character\'s own)');
            let cur = ''; B.io.shape().then(v => { cur = v ?? ''; l.querySelector('select').value = cur; }).catch(() => {});
            dcRow.prepend(l);
        }
        if (B.io && onDress) {   // (the clothes, hair, face colours: the Dress tab — the Forge's panels, 2026-12-09)
            const b = make('button', 'pe-sw wide', dcRow, 'Dress this character…'); b.title = 'Clothes, hair, eyes, skin, body: dressed live, saved in the character\'s file';
            b.onclick = () => { if (sessionMoves() > 0 && !confirm('Unsaved moves will be lost. Dress anyway?')) return; onDress(who); };
        }
    }
    make('h4', '', panel, 'Reference');
    const refRow = make('div', 'pe-row', panel);
    const lineBtn = button(refRow, 'Outline', () => { prefs.refLine = !prefs.refLine; keep(); drawLine(); }, 'A red line round the reference figure, over the model: move the points until the model meets it (lower the opacity to keep only the line)');
    const sheetBtn = button(refRow, 'Whole sheet', () => { refMode = refMode === 'sheet' ? 'auto' : 'sheet'; sheetBtn.classList.toggle('on', refMode === 'sheet'); drawRef(true); }, 'The whole reference sheet instead of the view\'s figure');
    lineBtn.classList.add('pe-sw'); sheetBtn.classList.add('pe-sw');
    const opLab = make('div', 'pe-slider', panel); make('span', '', opLab, 'Opacity'); const opVal = make('b', '', opLab);
    const opacity = make('input', '', panel); Object.assign(opacity, { type: 'range', min: 0, max: 1, step: 0.05, value: prefs.refOpacity, title: 'The reference: solid (right) to see-through over the model (left); at 0 only its outline, if on' });
    opacity.oninput = () => { prefs.refOpacity = +opacity.value; if (seeThrough()) prefs.refOn = true; keep(); layoutRef(); };
    const liveRow = make('div', 'pe-row', panel);
    const liveBtn2 = button(liveRow, 'Model in the reference', () => { prefs.liveOn = !prefs.liveOn; keep(); showLive(); }, 'Draw the model you are editing in the reference window, in its colour, fitted to the figure — live as you move points'); liveBtn2.classList.add('pe-sw', 'wide');
    const lvLab = make('div', 'pe-slider', panel); make('span', '', lvLab, 'Model opacity'); const lvVal = make('b', '', lvLab);
    const lvOp = make('input', '', panel); Object.assign(lvOp, { type: 'range', min: 0.1, max: 1, step: 0.05, value: prefs.liveAlpha, title: 'How solid the model is drawn over the reference' });
    lvOp.oninput = () => { prefs.liveAlpha = +lvOp.value; lvVal.textContent = `${Math.round(prefs.liveAlpha * 100)}%`; keep(); refLive.style.opacity = String(prefs.liveAlpha); }; lvVal.textContent = `${Math.round(prefs.liveAlpha * 100)}%`;
    const fitRow = make('div', 'pe-row', panel);
    button(fitRow, 'Fit the view to the reference', () => fitToRef(), 'Move the view so the model stands exactly on the reference figure (its height, its feet, its middle)').classList.add('wide');
    // ---- Paint (2026-11-27, the user: "a way for me to paint the models, like the fox's tail tips") ----
    // (on a phone, 2026-11-27, the user: "colour picker and mode in their own floating toolbox, bottom left, with a toggle in
    // Show"): the same controls move into a floating box; on a desktop they stay here in the panel
    const paintH4 = make('h4', '', panel, 'Paint');
    const paintRow = make('div', 'pe-row', panel);
    const paintBox = make('div', 'pe pe-paintbox', document.body); make('div', 'pe-cap', paintBox, 'Paint');
    const paintCol = make('input', '', paintRow); Object.assign(paintCol, { type: 'color', value: prefs.paintColor ?? '#ffffff', title: 'The colour the brush paints' });
    paintCol.className = 'pe-swatch';   // (a small colour circle — tap it for the picker)
    paintCol.oninput = () => { prefs.paintColor = paintCol.value; keep(); };
    let paintMode = 'brush';
    const modeBtns = {};
    for (const [m, t, title] of [['brush', UI.brush, 'Brush: paint the faces you touch'], ['erase', UI.erase, 'Eraser: give the faces you touch back their own colour'], ['pick', UI.dropper, 'Eyedropper: take the colour of the face you touch']]) {
        modeBtns[m] = button(paintRow, t, () => { paintMode = m; for (const [k, b] of Object.entries(modeBtns)) b.classList.toggle('on', k === m); if (prefs.tool !== 'paint') setTool('paint'); }, title);
    }
    modeBtns.brush.classList.add('on');
    // ---- Size (2026-11-28, LIBRARY_PLAN phase 3: a prop's or weapon's sizes — width, height, depth — saved as its layer's "@size") ----
    const sizeH4 = make('h4', '', panel, 'Size'), sizeBox = make('div', 'pe-dc', panel), sizeIn = {};
    for (const [k, label] of [['w', 'Width'], ['h', 'Height'], ['d', 'Depth']]) {
        const lab = make('div', 'pe-slider', sizeBox); make('span', '', lab, label); const val = make('b', '', lab);
        const inp = make('input', '', sizeBox); Object.assign(inp, { type: 'range', min: 0.3, max: 3, step: 0.05, value: 1 });
        inp.oninput = () => { val.textContent = `×${(+inp.value).toFixed(2)}`; }; sizeIn[k] = { inp, val };
    }
    const sizeRow = make('div', 'pe-row', sizeBox);
    button(sizeRow, 'Apply size', async () => { const v = ['w', 'h', 'd'].map(k => +sizeIn[k].inp.value); info.textContent = 'Saving the size…'; await saveTo(B?.alt?.layer === layer ? B.alt.name : null, null, { '@size': v }); }, 'Save these sizes into its layer (the game builds it so)');
    button(sizeRow, 'Reset', () => { for (const k of ['w', 'h', 'd']) { sizeIn[k].inp.value = 1; sizeIn[k].inp.oninput(); } }, 'Back to its own sizes (then Apply)');
    const isProp = () => /^(prop|weapon|tree|house|piece|hair|beard|ears|garment)_/.test(layer ?? '');   // (framed whole: an object, a piece of a character)
    const hasSize = () => /^(prop|weapon|tree|house)_/.test(layer ?? '');   // (the size sliders: the objects rebuilt whole in the game)
    async function showSize() {
        sizeH4.style.display = sizeBox.style.display = hasSize() ? '' : 'none'; if (!hasSize() || !B) return;
        const L = await readL(layer).catch(() => ({})), v = Array.isArray(L?.['@size']) ? L['@size'] : [1, 1, 1];
        ['w', 'h', 'd'].forEach((k, i) => { sizeIn[k].inp.value = v[i]; sizeIn[k].inp.oninput(); });
    }
    // ---- Face (2026-12-07, the user: "move and resize eyes, eyebrows and mouth on human models"): the eyes, brows and mouth
    // are laid on the face by the builder (v2/base.js), not points — moved and sized here, saved as the layer's "@face" ----
    const faceH4 = make('h4', '', panel, 'Face'), faceBox = make('div', 'pe-dc', panel), faceIn = {};
    const FACE_SL = [['eyeY', 'Eyes: up / down', -0.02, 0.02, 0.0005, 0], ['eyeX', 'Eyes: apart', -0.012, 0.012, 0.0005, 0], ['eyeS', 'Eyes: size', 0.5, 2, 0.05, 1],
        ['browY', 'Brows: up / down', -0.02, 0.02, 0.0005, 0], ['browX', 'Brows: apart', -0.012, 0.012, 0.0005, 0], ['browS', 'Brows: size', 0.5, 2, 0.05, 1],
        ['mouthY', 'Mouth: up / down', -0.02, 0.02, 0.0005, 0], ['mouthW', 'Mouth: width', 0.5, 2, 0.05, 1], ['mouthH', 'Mouth: lips', 0.5, 2.5, 0.05, 1]];
    for (const [k, label, min, max, step, def] of FACE_SL) {
        const lab = make('div', 'pe-slider', faceBox); make('span', '', lab, label); const val = make('b', '', lab);
        const inp = make('input', '', faceBox); Object.assign(inp, { type: 'range', min, max, step, value: def });
        inp.oninput = () => { const v = +inp.value; val.textContent = def ? `×${v.toFixed(2)}` : `${v > 0 ? '+' : ''}${(v * 1000).toFixed(1)} mm`; }; faceIn[k] = { inp, val, def };
    }
    /* the drawn mouth on or off (2026-12-13, the user: "remove the drawn mouth, or make it savable that it is removed"): saved with the face */
    let noMouth = false, offBelow = false;
    const mouthRow = make('div', 'pe-row', faceBox), mouthSw = button(mouthRow, 'Mouth drawn', () => { noMouth = !noMouth; mouthSw.classList.toggle('on', !noMouth); if (mouthMesh) mouthMesh.visible = !noMouth && mouthOn && headShown(); }, 'The lip line drawn on the face — off: no mouth on this layer\'s bodies (Apply face saves it)');
    mouthSw.classList.add('pe-sw', 'wide', 'on');
    const faceRow = make('div', 'pe-row', faceBox);
    button(faceRow, 'Apply face', async () => {
        const v = {}; for (const [k, { inp, def }] of Object.entries(faceIn)) if (Math.abs(+inp.value - def) > 1e-6) v[k] = +(+inp.value).toFixed(4);
        if (noMouth) v.noMouth = true; else if (offBelow) v.noMouth = false;   /* (a layer below hides it: this one brings it back) */
        info.textContent = 'Saving the face…'; await saveTo(B?.alt?.layer === layer ? B.alt.name : null, null, { '@face': Object.keys(v).length ? v : null });
    }, 'Save the eyes, brows and mouth into this layer (every body that stacks it; Undo last save takes it back)');
    button(faceRow, 'Reset', () => { for (const f of Object.values(faceIn)) { f.inp.value = f.def; f.inp.oninput(); } noMouth = false; mouthSw.classList.add('on'); }, "Back to the builder's places and sizes, the mouth drawn (then Apply)");
    const hasFace = () => layer !== 'override' && ['common', 'male_base', 'female_base'].includes(stackOf()[0]);   // (the human bodies' stacks)
    async function showFace() {
        faceH4.style.display = faceBox.style.display = hasFace() ? '' : 'none'; if (!hasFace() || !B) return;
        const F = (await readL(layer).catch(() => ({})))?.['@face'] ?? {};
        for (const [k, f] of Object.entries(faceIn)) { f.inp.value = Number.isFinite(F[k]) ? F[k] : f.def; f.inp.oninput(); }
        offBelow = typeof F.noMouth !== 'boolean' && !T?.mouthGeo; noMouth = F.noMouth === true || offBelow; mouthSw.classList.toggle('on', !noMouth);
    }
    make('h4', '', panel, 'Point');
    const ptRow = make('div', 'pe-row', panel);
    button(ptRow, 'Fuse overlapping points', () => fuseOverlapping(), 'Every pair of points within 3 mm of each other becomes one point (the faces between them go): fewer polygons, the same shape').classList.add('wide');
    button(ptRow, 'Reset point', () => resetSel(), 'Put the selected point (and its mirror) back where it was built');
    button(ptRow, 'Reset all moves', () => { if (sessionMoves() === 0 || confirm('Reset every unsaved move?')) resetAll(); }, 'Put every point back (unsaved moves are lost)').classList.add('danger');
    const helpBox = make('details', '', panel); helpBox.open = !NARROW;
    make('h4', '', make('summary', '', helpBox), 'Help');
    make('div', 'pe-help', helpBox, COARSE
        ? 'Pen: the tool on the left (Move, Add, Remove…); hovering shows the point it would take; the side button turns the view. Fingers: one turns (or moves, with ✋), two zoom and move. The pad bottom right moves the view, or nudges the point.'
        : 'Left button: the tool. Right or middle drag: move the view. Wheel: zoom. Arrows: nudge the point (Shift: in/out, Alt: fine). Ctrl+Z: undo a move, Ctrl+Shift+Z / Ctrl+Y: redo. Esc: cancel Add.');

    // ---- the status line ----
    const status = make('div', 'pe pe-status', document.body);
    const info = { set textContent(t) { status.textContent = t; }, get textContent() { return status.textContent; } };

    // ---- the navigation pad: move the view, or nudge the selected point ----
    const pad = make('div', 'pe pe-pad', document.body);
    // its head: what the keys work on — the view or the selected point — and a fold (folded: one round button)
    const padHead = make('div', 'pe-padh', pad), seg = make('div', 'pe-seg', padHead);
    const setPadMode = m => { prefs.padMode = m; keep(); labelPad(); };
    const segView = button(seg, 'View', () => setPadMode('view'), 'The pad moves the view: turn, pan, zoom, re-frame');
    const segPoint = button(seg, 'Point', () => setPadMode('point'), 'The pad nudges the selected point (Out/In: towards you or away; fine: small steps)');
    const foldBtn = button(padHead, '▾', () => { prefs.padMin = !prefs.padMin; keep(); labelPad(); }, 'Fold or unfold the pad');
    foldBtn.classList.add('pe-fold');
    const PAD = [['tl', '⟲'], ['up', '↑'], ['tr', '⟳'], ['left', '←'], ['mid', '⌂'], ['right', '→'], ['bl', '−'], ['down', '↓'], ['br', '+']];
    const padBtns = {};
    for (const [id, t] of PAD) {
        const b = make('button', 'pe-b', pad); b.textContent = t; padBtns[id] = b;
        let timer = null;   // (held: it repeats)
        const stop = () => { clearInterval(timer); clearTimeout(timer); timer = null; };
        b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); padAct(id, true); timer = setTimeout(() => { timer = setInterval(() => padAct(id, false), 60); }, 350); });
        for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, stop);
    }
    function labelPad() {
        const P = prefs.padMode === 'point';
        segView.classList.toggle('on', !P); segPoint.classList.toggle('on', P);
        pad.classList.toggle('min', !!prefs.padMin); foldBtn.innerHTML = prefs.padMin ? UI.pad : '▾'; foldBtn.title = prefs.padMin ? 'Unfold the navigation pad' : 'Fold the navigation pad';
        const L = P ? { tl: 'Out', tr: 'In', mid: '·', bl: 'fine', br: '' } : { tl: '⟲', tr: '⟳', mid: '⌂', bl: '−', br: '+' };
        const TT = P ? { tl: 'Nudge towards you', tr: 'Nudge away', up: 'Nudge up', down: 'Nudge down', left: 'Nudge left', right: 'Nudge right', bl: 'Fine steps', mid: '', br: '' }
            : { tl: 'Turn left', tr: 'Turn right', up: 'Pan up', down: 'Pan down', left: 'Pan left', right: 'Pan right', mid: 'Re-frame the region', bl: 'Zoom out', br: 'Zoom in' };
        for (const [k, v] of Object.entries(L)) { padBtns[k].textContent = v; padBtns[k].classList.toggle('t', v.length > 1); }
        for (const [k, v] of Object.entries(TT)) padBtns[k].title = v;
        padBtns.bl.classList.toggle('on', P && fine); padBtns.br.disabled = P; padBtns.mid.disabled = P;
    }
    let fine = false;
    function padAct(id, first) {
        if (prefs.padMode === 'point') {
            if (id === 'bl') { if (first) { fine = !fine; labelPad(); } return; }
            const k = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', tl: 'out', tr: 'in' }[id]; if (k) nudge(k, fine); return;
        }
        const s = dist * 0.04;
        if (id === 'left' || id === 'right' || id === 'up' || id === 'down') { const [r, u] = camAxes(); const d = new THREE.Vector3(); if (id === 'left') d.addScaledVector(r, -s); if (id === 'right') d.addScaledVector(r, s); if (id === 'up') d.addScaledVector(u, s); if (id === 'down') d.addScaledVector(u, -s); target.add(d); }
        else if (id === 'tl') yaw += 0.08; else if (id === 'tr') yaw -= 0.08;
        else if (id === 'bl') dist = Math.min(MAX_DIST, dist * 1.08); else if (id === 'br') dist = Math.max(0.15, dist / 1.08);
        else if (id === 'mid' && first) setRegion(region);
    }
    const camAxes = () => { const f = camera.getWorldDirection(new THREE.Vector3()), r = new THREE.Vector3().crossVectors(f, camera.up).normalize(), u = new THREE.Vector3().crossVectors(r, f).normalize(); return [r, u, f]; };

    // ---- the reference: a floating window — its title moves it, its corner sizes it; Trace lays it over the model ----
    const refBox = make('div', 'pe pe-ref', document.body);
    const refHead = make('div', 'pe-reft', refBox), refLabel = make('span', '', refHead);
    const opWrap = make('div', 'pe-opw', refHead); opWrap.innerHTML = UI.see; opWrap.title = 'See-through';
    const refOp = make('input', 'pe-op', opWrap); Object.assign(refOp, { type: 'range', min: 0, max: 1, step: 0.05, value: prefs.refOpacity, title: 'See-through: drag left to lay the reference over the model' });
    refOp.oninput = () => { prefs.refOpacity = +refOp.value; keep(); layoutRef(); };
    button(refHead, '−', () => { prefs.refSize = Math.max(140, prefs.refSize - 50); keep(); drawRef(true); }, 'Smaller');
    button(refHead, '+', () => { prefs.refSize = Math.min(MAX_REF, prefs.refSize + 50); keep(); drawRef(true); }, 'Larger');
    const liveBtn = button(refHead, 'Model', () => { prefs.liveOn = !prefs.liveOn; keep(); showLive(); }, 'Draw the model you are editing in the reference, in its colour, fitted to the figure — live as you move points');
    const liveCol = make('input', 'pe-swatch', refHead); Object.assign(liveCol, { type: 'color', value: prefs.liveColor, title: "The model's colour in the reference" });
    liveCol.oninput = () => { prefs.liveColor = liveCol.value; keep(); liveKey = ''; };
    button(refHead, 'Fit', () => fitToRef(), 'Move the view so the model stands exactly on the reference figure (its height, its feet, its middle)');
    button(refHead, UI.close, () => { prefs.refOn = false; keep(); layoutRef(); }, 'Hide the reference');
    const REF_URL = hairless ? REF_BALD : REF_HAIR;
    const refPic = make('div', 'pe-pic', refBox); refPic.style.backgroundImage = `url(${REF_URL})`;
    const refLine = make('canvas', 'pe-line', refBox);
    const refLive = make('canvas', 'pe-line', refBox);   // (the model drawn in the reference: drawLive)
    const grip = make('div', 'pe-grip', refBox);
    let refMode = 'auto';
    const dragWin = (handle, onMove) => {
        handle.addEventListener('pointerdown', e => {
            if (e.target.closest('button, input')) return;
            e.preventDefault(); e.stopPropagation(); handle.setPointerCapture(e.pointerId);
            let x = e.clientX, y = e.clientY;
            const move = ev => { onMove(ev.clientX - x, ev.clientY - y); x = ev.clientX; y = ev.clientY; };
            const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); keep(); };
            handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
        });
    };
    // moved by its title or by the picture itself (2026-12-07, the user: "movable by clicking the image, so it can move out of
    // the view" — laid over the model at will); a corner of it always stays on screen, and showing it again brings it back
    const moveRef = (dx, dy) => { prefs.refX = Math.max(-(refBox.offsetWidth - 60), Math.min(innerWidth - 60, (prefs.refX ?? refBox.offsetLeft) + dx)); prefs.refY = Math.max(-(refBox.offsetHeight - 60), Math.min(innerHeight - 40, (prefs.refY ?? refBox.offsetTop) + dy)); placeRef(true); };
    dragWin(refHead, moveRef); dragWin(refPic, moveRef);
    dragWin(grip, dx => { prefs.refSize = Math.max(140, Math.min(MAX_REF, prefs.refSize + dx)); drawRef(true); });
    const placeRef = (free = false) => {   // (by default just right of the palette, under the top bar; dragged: anywhere)
        const minY = (on ? bar.offsetHeight : 48) + 6, x0 = on && tools.offsetWidth ? tools.offsetLeft + tools.offsetWidth + 8 : 70;
        if (!free && prefs.refY != null && prefs.refY < minY) prefs.refY = null;   /* (shown again: its title back in reach) */
        if (!free && prefs.refX != null && (prefs.refX < 0 || prefs.refX > innerWidth - 120)) prefs.refX = null;
        refBox.style.left = `${prefs.refX ?? x0}px`; refBox.style.top = `${free && prefs.refY != null ? prefs.refY : Math.max(minY, prefs.refY ?? minY + 2)}px`;
    };
    // Fit (2026-11-27): each sheet figure's head top, sole and centre line (sheet px; with and without hair) — the view is
    // turned square to the reference's view and moved so the model's top, feet and middle land on the figure's
    const FIG = {
        /* (2026-12-17, the user: the female sheet's side with and without arms did not align) her no-arms figure is drawn at the side
           view's scale (same head, shoulders, hips) but stops above the ankles: its soles are where the side's would be, 458 px
           under the head (1118, below the drawing), not the legs' cut-off end (1093) — that squashed her 5.5% in that view */
        /* (2026-12-14, the user: the female drawn left of her figure — re-measured: her front's centre 186.0, not 185.5; a 4th value,
           the head's own centre on the sheet, for the head's framing: the sheets' heads sit up to 1.5 px off their bodies' line) */
        hair: { male: { front: [92, 596, 188.5, 188.0], side: [91, 596, 459.5], back: [92, 595, 719.5, 720.5], noarms: [679, 1147, 717.5] }, female: { front: [116, 578, 179.5, 179.5], side: [117, 575, 441.0], back: [116, 573, 692.5, 692.0], noarms: [660, 1118, 441.0] }, female_v1: { front: [110, 599, 186.0, 187.0], side: [111, 596, 458], back: [106, 595, 718.5, 717.0], noarms: [672, 1134, 458.6] } },
        bald: { male: { front: [95, 596, 188.5, 188.5], side: [95, 596, 459.5], back: [96, 595, 719.5, 720.0], noarms: [682, 1147, 717.5] }, female: { front: [116, 578, 179.5, 179.5], side: [117, 575, 441.0], back: [116, 573, 692.5, 692.0], noarms: [660, 1118, 441.0] }, female_v1: { front: [122, 599, 186.0, 186.5], side: [123, 596, 458], back: [122, 595, 718.5, 718.0], noarms: [684, 1134, 458.6] } },
    };
    const cxOf = fig => (region === 'head' && fig[3] != null ? fig[3] : fig[2]);   /* (the centre line: the head's own when the head is framed) */
    const figKey = () => { const k = rk(); if (FIG.hair[k]) return k; if (/^male_/.test(k)) return 'male'; if (/^female_/.test(k)) return 'female_v1'; if (FIG.hair[sex]) return sex; return k; };   /* (the female body types: the old sheet's layout) */
    /* (2026-12-13, the user: "over usage the model desaligns with the ref, I have to refresh") — Fit's shift is in screen px:
       the panel opening, the bars re-laid, the phone's address bar or the reference moved left it behind. While the view is
       still the fitted one (not turned, zoomed or panned since), Fit is done again whenever the layout moves */
    let fitSig = null;
    const viewSig = () => [yaw, pitch, dist, ...target.toArray()].map(v => v.toFixed(5)).join();
    const rectSig = () => { const p = refPic.getBoundingClientRect(), r = area(); return [p.left, p.top, p.width, p.height, r.left, r.top, r.width, r.height].map(Math.round).join(); };
    function refitIfMoved() {
        if (!lens || !fitSig || !prefs.refOn) return;
        if (viewSig() !== fitSig.view) { fitSig = null; return; }   /* (the view moved by hand: no longer the fitted one) */
        if (rectSig() !== fitSig.rect) fitToRef(true);
    }
    function fitToRef(quiet = false) {
        if (!T || !REF[refBoxKey()] || refMode === 'sheet') { if (quiet) { fitSig = null; return; } info.textContent = 'Fit works on a body with its reference figure shown (not the whole sheet).'; return; }
        const { view, mirror } = refView();
        const fig = FIG[bald() ? 'bald' : 'hair'][figKey()]?.[view]; if (!fig) return;
        if (!quiet && !prefs.refOn) { prefs.refOn = true; layoutRef(); }
        if (!quiet && !seeThrough()) { prefs.refOpacity = 0.5; keep(); layoutRef(); }
        yaw = view === 'front' ? 0 : view === 'back' ? Math.PI : mirror ? 1.5 * Math.PI : Math.PI / 2; pitch = 0;   // (the sheet's side view faces left: seen from +x)
        const pos = geo.attributes.position; let top = 0;
        for (let i = 0; i < pos.count; i++) if ((sheetHair() || !T.hair?.[i]) && pos.getY(i) > top) top = pos.getY(i);
        const box = REF[refBoxKey()][view][region === 'head' ? 1 : 0], pr = refPic.getBoundingClientRect(), k = pr.width / (box[2] - box[0]);
        const figTop = pr.top + (fig[0] - box[1]) * k, figSole = pr.top + (fig[1] - box[1]) * k, figCx = pr.left + (mirror ? box[2] - cxOf(fig) : cxOf(fig) - box[0]) * k;   /* (mirrored: from the other edge) */
        const r = area(), tanH = Math.tan(camera.fov * Math.PI / 360), pxPerM = (figSole - figTop) / top;
        const dk = r.height / (2 * tanH * pxPerM), stretch = Math.max(1, 0.8 / camera.aspect);
        dist = Math.min(MAX_DIST, dk / stretch);
        // (2026-11-27: the camera stays square in front of the model — its middle — and the picture is shifted like a lens
        // shift, to where the figure is: moving the camera sideways instead looked at the model from an angle when the
        // reference sat off the screen's middle, and the faces could not be compared)
        // (aimed at what is framed — the head, the chest, the middle — so that part is seen without a perspective drift)
        const ay = region === 'head' ? top - 0.16 : region === 'upper' ? top - 0.45 : top / 2;
        target.set(0, ay, 0);
        lens = { x: figCx - (r.left + r.width / 2), y: (figSole - (ay / top) * (figSole - figTop)) - (r.top + r.height / 2) };
        fitSig = { view: viewSig(), rect: rectSig() };
        if (!quiet) info.textContent = `Fitted to the ${sex}'s ${view} figure: the model's ${top.toFixed(2)} m over its height on the sheet. Drag or size the reference and Fit again.`;
    }
    function layoutRef() {
        const showing = on && prefs.refOn && refBox.style.display === 'none';   /* (shown again: brought back in reach if it was dragged away) */
        refBox.style.display = on && prefs.refOn ? 'flex' : 'none';
        refBox.classList.toggle('trace', seeThrough());
        refPic.style.opacity = String(prefs.refOpacity);
        refOp.value = opacity.value = prefs.refOpacity; opVal.textContent = `${Math.round(prefs.refOpacity * 100)}%`;
        toggles.ref?.(); refBtn.classList.toggle('on', prefs.refOn); placeRef(!showing); if (prefs.refOn) drawRef(true);
    }
    let lastRef = '';
    /* each sheet's own size (2026-12-14, the user: the model off the figure on the new female sheets — the picture was drawn
       as 896×1200, the old sheets' size; the new ones, the buff and the werewolf are 864 wide): read once it has loaded */
    const SHEET_SIZE = new Map();
    const sheetSize = url => { if (!SHEET_SIZE.has(url)) { SHEET_SIZE.set(url, [896, 1200]); const im = new Image(); im.onload = () => { SHEET_SIZE.set(url, [im.naturalWidth, im.naturalHeight]); drawRef(true); liveKey = ''; drawLine?.(); }; im.src = url; } return SHEET_SIZE.get(url); };
    function drawRef(force = false) {
        const { view, mirror } = refView(), url = refUrl();
        const key = `${sex}|${view}|${mirror}|${url}|${region}|${refMode}|${prefs.refSize}`; if (key === lastRef && !force) return; lastRef = key;
        const flip = mirror && refMode !== 'sheet' ? 'scaleX(-1)' : ''; refPic.style.transform = refLine.style.transform = flip;
        refBox.style.width = `${prefs.refSize + 2}px`; refBox.classList.toggle('narrow', prefs.refSize < 330);   // (the window as wide as its picture: a narrow one puts its slider on a row of its own)
        if (!REF[refBoxKey()] && refMode !== 'sheet') { refPic.style.width = `${prefs.refSize}px`; refPic.style.height = '60px'; refPic.style.backgroundImage = 'none'; refLabel.textContent = `No reference sheet for the ${sex} yet`; return; }   // (a creature: none yet)
        refPic.style.backgroundImage = `url(${url})`;
        const box = refMode === 'sheet' ? [0, 0, 896, 1200]  : REF[refBoxKey()][view][region === 'head' ? 1 : 0], [x0, y0, x1, y1] = box, k = prefs.refSize / (x1 - x0);
        Object.assign(refPic.style, { width: `${prefs.refSize}px`, height: `${Math.round((y1 - y0) * k)}px`, backgroundSize: `${Math.round(sheetSize(url)[0] * k)}px ${Math.round(sheetSize(url)[1] * k)}px`, backgroundPosition: `${-Math.round(x0 * k)}px ${-Math.round(y0 * k)}px` });
        refLabel.textContent = (refMode === 'sheet' ? 'The sheet' : `${sex}, ${view === 'noarms' ? 'side, no arms' : view}${mirror ? ' (mirrored)' : ''}`) + (bald() ? ' (no hair)' : '');
        drawLine(box);
    }
    // The reference figure's outline (2026-11-27, the user: "can I have this red outline in the sculptor?"): the figure found
    // by filling the sheet's background in from the box's edges — pixel to like pixel, stopped by the figure's own dark
    // contour (the dark shorts are close to the background's colour: a plain colour test loses them) — and its edge drawn
    // in red over the model, at full strength whatever the picture's opacity
    const OUTLINES = new Map();
    function figureEdge(url, box) {
        const key = `${url}|${box.join(',')}`; if (OUTLINES.has(key)) return OUTLINES.get(key);
        OUTLINES.set(key, null);
        const img = new Image();
        img.onload = () => {
            const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0, c = document.createElement('canvas'); c.width = w; c.height = h;
            const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, -x0, -y0);
            const d = g.getImageData(0, 0, w, h).data, bg = new Uint8Array(w * h), q = [];
            // the backdrop's colour: on the characters' sheet a known spot of it (a box's corner can be the figure — the head
            // box's lower corner is the shoulder's skin, and only the skin was outlined); elsewhere the box's lower corner
            const s1 = document.createElement('canvas'); s1.width = s1.height = 1; const g1 = s1.getContext('2d', { willReadFrequently: true });
            g1.drawImage(img, -(HUMAN(sex) ? 8 : x0 + 2), -(HUMAN(sex) ? 300 : y1 - 3));   /* (the sheets' left edge: backdrop) */ const bgc = g1.getImageData(0, 0, 1, 1).data;
            const corner = w * h * 4; const D = new Uint8ClampedArray(d.length + 4); D.set(d); D.set([bgc[0], bgc[1], bgc[2], 255], d.length);
            const diff = (a, b) => Math.abs(D[a] - D[b]) + Math.abs(D[a + 1] - D[b + 1]) + Math.abs(D[a + 2] - D[b + 2]);
            const seed = i => { if (!bg[i] && diff(i * 4, corner) <= 40) { bg[i] = 1; q.push(i); } };
            for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
            for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
            while (q.length) {
                const i = q.pop(), x = i % w;
                for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
                    if (j < 0 || j >= w * h || bg[j]) continue;
                    if (diff(i * 4, j * 4) <= 24 && diff(j * 4, corner) <= 60) { bg[j] = 1; q.push(j); }
                }
            }
            const edge = [];
            for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!bg[i] && (bg[i - 1] || bg[i + 1] || bg[i - w] || bg[i + w])) edge.push(x, y); }
            OUTLINES.set(key, { w, h, edge: Float32Array.from(edge) }); drawLine();
        };
        img.src = url;
        return null;
    }
    let lineBox = null;
    function drawLine(box = lineBox) {
        lineBox = box; lineBtn.classList.toggle('on', prefs.refLine);
        const show = prefs.refLine && prefs.refOn && refMode !== 'sheet' && box && REF[refBoxKey()];
        refLine.style.display = show ? '' : 'none'; if (!show) return;
        const E = figureEdge(refUrl(), box); if (!E) return;
        const W = refPic.offsetWidth, H = refPic.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1);
        Object.assign(refLine.style, { left: `${refPic.offsetLeft}px`, top: `${refPic.offsetTop}px`, width: `${W}px`, height: `${H}px` });
        refLine.width = Math.round(W * dpr); refLine.height = Math.round(H * dpr);
        const g = refLine.getContext('2d'), kx = refLine.width / E.w, ky = refLine.height / E.h, r = Math.max(1.2 * dpr, kx * 0.9);
        g.clearRect(0, 0, refLine.width, refLine.height); g.fillStyle = '#ff2a2a';
        for (let n = 0; n < E.edge.length; n += 2) g.fillRect(E.edge[n] * kx, E.edge[n + 1] * ky, r, r);
    }

    // ---- the model in the reference (2026-12-07, the user: "a layer in the reference that is the model I'm editing, live,
    // in a distinct colour — only in the reference window, fitted to the figure"): the edited body's faces projected
    // flat onto the view's plane (front, side — mirrored with the picture — back), scaled so its top, feet and middle land
    // on the figure's (as Fit does, the other way round), painted far to near with a little shading; redrawn when a point
    // moves, the view turns or the window changes (at most ~15 times a second) ----
    let liveVer = 0, liveKey = '', liveAt = 0;
    function showLive() { for (const b of [liveBtn, liveBtn2]) b.classList.toggle('on', prefs.liveOn); liveKey = ''; drawLive(); }
    function drawLive() {
        const { view, mirror } = refView(), fig = FIG[bald() ? 'bald' : 'hair'][figKey()]?.[view];
        const show = on && prefs.liveOn && prefs.refOn && refMode !== 'sheet' && !!REF[refBoxKey()] && !!fig && !!geo?.attributes.position;
        refLive.style.display = show ? '' : 'none'; if (!show) return;
        const box = REF[refBoxKey()][view][region === 'head' ? 1 : 0], W = refPic.offsetWidth, H = refPic.offsetHeight;
        const key = [liveVer, view, mirror, region, W, H, refPic.offsetLeft, refPic.offsetTop, prefs.liveColor, geo.index?.count, hairOn, bald()].join('|');
        if (key === liveKey) return; const now = performance.now(); if (now - liveAt < 66) return; liveKey = key; liveAt = now;
        const dpr = Math.min(2, devicePixelRatio || 1);
        Object.assign(refLive.style, { left: `${refPic.offsetLeft}px`, top: `${refPic.offsetTop}px`, width: `${W}px`, height: `${H}px`, opacity: String(prefs.liveAlpha) });
        refLive.width = Math.round(W * dpr); refLive.height = Math.round(H * dpr);
        const g = refLive.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        const pos = geo.attributes.position, n = pos.count; let top = 0;
        for (let i = 0; i < n; i++) if ((sheetHair() || !T.hair?.[i]) && pos.getY(i) > top) top = pos.getY(i);
        if (!(top > 0)) return;
        const k = W / (box[2] - box[0]), pxPerM = (fig[1] - fig[0]) * k / top;
        const sx = (mirror ? box[2] - cxOf(fig) : cxOf(fig) - box[0]) * k, sy = (fig[1] - box[1]) * k;
        const yw = view === 'front' ? 0 : view === 'back' ? Math.PI : mirror ? 1.5 * Math.PI : Math.PI / 2;
        const rx = Math.cos(yw), rz = -Math.sin(yw), dx = Math.sin(yw), dz = Math.cos(yw);   // (the screen's right; toward the eye)
        const X = new Float32Array(n), Y = new Float32Array(n), D = new Float32Array(n);
        for (let i = 0; i < n; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); X[i] = sx + (x * rx + z * rz) * pxPerM; Y[i] = sy - y * pxPerM; D[i] = x * dx + z * dz; }
        const idx = geo.index ? geo.index.array : null, nt = (idx ? idx.length : n) / 3, order = new Uint32Array(nt), dep = new Float32Array(nt), lit = new Float32Array(nt);
        const vtx = j => (idx ? idx[j] : j);
        for (let t = 0; t < nt; t++) {
            const a = vtx(t * 3), b = vtx(t * 3 + 1), c = vtx(t * 3 + 2); order[t] = t; dep[t] = D[a] + D[b] + D[c];
            const ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), vx = pos.getX(c) - pos.getX(a), vy = pos.getY(c) - pos.getY(a), vz = pos.getZ(c) - pos.getZ(a);
            const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
            lit[t] = 0.5 + 0.5 * Math.abs(nx * dx + nz * dz) / L + 0.12 * ny / L;   // (facing the eye: light; a touch from above)
        }
        order.sort((p, q) => dep[p] - dep[q]);
        const base = new THREE.Color(prefs.liveColor), cc = new THREE.Color(); g.lineJoin = 'round'; g.lineWidth = 0.6;
        for (const t of order) {
            const a = vtx(t * 3), b = vtx(t * 3 + 1), c = vtx(t * 3 + 2);
            cc.copy(base).multiplyScalar(Math.max(0.35, Math.min(1.15, lit[t]))); const st = `#${cc.getHexString()}`;
            g.fillStyle = g.strokeStyle = st; g.beginPath(); g.moveTo(X[a], Y[a]); g.lineTo(X[b], Y[b]); g.lineTo(X[c], Y[c]); g.closePath(); g.fill(); g.stroke();
        }
    }

    function layout() {
        const narrow = innerWidth < 760;   // (measured each time: a phone turned changes it)
        const compact = narrow || innerHeight < 500;   // (a phone, held either way)
        bar.style.display = on ? 'flex' : 'none'; tools.style.display = on ? 'grid' : 'none'; status.style.display = on ? 'flex' : 'none'; pad.style.display = on && prefs.padOn ? 'grid' : 'none';
        tools.classList.toggle('compact', compact); bar.classList.toggle('compact', compact); tools.classList.toggle('more', !!prefs.toolsMore); panel.classList.toggle('compact', compact);
        { const boxed = prefs.paintBox ?? true, home = boxed ? paintBox : panel;   /* (the floating box on a computer too, 2026-12-14, the user; off: the controls in the panel) */
          if (paintRow.parentNode !== home) { if (boxed) paintBox.append(paintRow); else paintH4.after(paintRow); } paintH4.style.display = boxed ? 'none' : '';
          paintBox.style.display = on && boxed && prefs.tool === 'paint' ? 'block' : 'none';
          // (bottom left — beside the palette when the palette reaches down that far: a phone held sideways)
          if (paintBox.style.display === 'block') { const tb = tools.getBoundingClientRect(), bh = paintBox.offsetHeight || 112, top = innerHeight - 40 - bh; paintBox.style.left = `${tb.bottom > top - 6 ? tb.right + 6 : 8}px`; } }   // (shown while painting)
        for (const el of [bodySel, layerSel, verSel, verMenu]) { const home = compact ? fileRow : bar; if (el.parentNode !== home) { if (compact) home.append(el); else bar.insertBefore(el, barAnchor); } }
        panel.style.display = on && prefs.panel ? 'flex' : 'none'; panelBtn.classList.toggle('on', prefs.panel);
        bar.classList.toggle('wrap', narrow && !compact);   // (a phone: the bar on two rows — what is edited, then the file's actions)
        const topPx = (on ? bar.offsetHeight : 48) + 8, room = Math.max(120, innerHeight - topPx - 36);   // (down to the status line)
        tools.style.top = panel.style.top = `${topPx}px`; tools.style.maxHeight = panel.style.maxHeight = `${room}px`;
        // the palette: as few columns as let it all show (a phone held either way: 2 or 3); it still scrolls if not
        if (on) for (const c of [1, 2, 3]) { tools.style.setProperty('--cols', c); if (tools.scrollHeight <= room + 1) break; }
        const toolsRight = on ? tools.offsetLeft + tools.offsetWidth : 60;
        if (narrow) { panel.style.left = `${toolsRight + 6}px`; panel.style.width = 'auto'; } else { panel.style.left = ''; panel.style.width = ''; }
        // the pad: beside the panel when both fit, else hidden under the open panel (a phone)
        const pw = on && prefs.panel ? panel.offsetWidth + 8 : 0, padW = pad.offsetWidth || 160;
        const beside = !prefs.panel || (!narrow && innerWidth - pw - padW - 20 > toolsRight + 160);
        pad.style.right = `${pw && beside ? pw + 12 : 12}px`; pad.style.bottom = beside ? '40px' : '-999px';
        { const boxed = prefs.partsBox ?? true, home = boxed ? partsBox : panel;   /* (the parts' box: top right, left of an open panel) */
          if (partRow.parentNode !== home) { if (boxed) partsBox.append(partRow); else partsH4.after(partRow); } partsH4.style.display = boxed ? 'none' : '';
          partsBox.style.display = on && boxed && partRow.children.length ? 'block' : 'none';
          partsBox.classList.toggle('min', !!prefs.partsMin); partsFold.innerHTML = prefs.partsMin ? PARTS_ICON : '▾'; partsFold.title = prefs.partsMin ? 'Show the body parts' : 'Fold the body parts';
          partsBox.style.top = `${topPx}px`; partsBox.style.right = `${pw ? pw + 12 : 12}px`; partsBox.style.maxHeight = `${Math.max(120, room - 200)}px`; }
        layoutRef();
    }

    addEventListener('resize', () => { if (on) layout(); });   // (the phone turned: the palette refitted)
    // ---- the layers and versions (the top bar's selects) ----
    function showLayers() {
        layerSel.replaceChildren(); for (const n of stackOf()) { const o = make('option', '', layerSel, `→ ${LAYER_LABEL[n] ?? n}`); o.value = n; }
        if (B?.pieces?.length) { const g = make('optgroup', '', layerSel); g.label = 'Its parts'; for (const [at, label] of B.pieces) { const o = make('option', '', g, label); o.value = `piece:${at}`; } }   /* (an armour set: every piece it wears) */
        layerSel.value = layer;
        verSel.replaceChildren();
        const noVer = !B || layer === 'override'; verSel.style.display = verMenu.style.display = noVer ? 'none' : '';
        if (!noVer) {   // the work versions, the game's own (view only), then what the game used before (newest first)
            const all = alts[layer] ?? [], old = all.filter(a => /^(game|was_active)_/.test(a)).sort().reverse(), work = all.filter(a => !old.includes(a));
            for (const a of work) { const o = make('option', '', verSel, `${a} (work)`); o.value = a; }
            { const o = make('option', '', verSel, 'In the game (view only)'); o.value = ''; }
            if (old.length) { const g = make('optgroup', '', verSel); g.label = 'The game before'; for (const a of old) { const o = make('option', '', g, a.replace(/^(game|was_active)_(\d{4})(\d\d)(\d\d)_(\d\d)(\d\d)\d*$/, '$2-$3-$4 $5:$6')); o.value = a; } }
            verSel.value = B.alt?.layer === layer ? B.alt.name : '';
        }
        applyBtn.style.display = !noVer && B.alt?.layer === layer ? '' : 'none';
        countSaves();
    }
    async function versionMenu() {
        const cur = B?.alt?.layer === layer ? B.alt.name : '';
        const nm = LAYER_LABEL[layer] ?? layer, canClone = !!B?.clone && layer !== 'override';   // (a base body: cloned as a new body shape, whatever layer is chosen)
        const what = prompt(`Versions of the ${nm} layer${cur ? ` (showing the variant "${cur}")` : ''}:\n1 — save the work as a new variant${cur ? '\n2 — apply this version to the game (it stays your work version; the game\'s current one is kept)\n3 — delete this variant' : ''}${canClone ? (B.clone.body ? '\n4 — clone this body (a new body shape — fat, skinny… — of its own, on top of this one)' : '\n4 — save the work as a clone (a new thing of its own, in the Library)') : ''}`, '1');
        if (what === '1') { const name = (prompt('Name of the new variant (a-z, 0-9, _ or -):') ?? '').trim().toLowerCase(); if (name) await saveTo(name); }
        else if (what === '4' && canClone) await saveAsClone();
        else if (what === '2' && cur) { await applyToGame();
        } else if (what === '3' && cur && confirm(`Delete the alternate "${cur}"?`)) {
            const r = await fetch('/api/v2alts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', layer, alt: cur }) });
            if (r.ok) B.go({ alt: null, edit: who, layer });
        }
    }
    // Work versions (2026-12-09, the user: "if I mess up male_base, don't break the game's models — the active must NEVER be
    // the variant edited by default"): a shared layer opens on a work version — the last one worked on, else "wip" (made
    // from the game's if missing); the game's own is shown only when asked for (?view=game) and never saved into
    function toWork() {
        if (!B?.go || layer === 'override' || B.alt?.layer === layer || B.viewGame?.(layer)) return false;
        let name = (alts[layer] ?? []).find(a => !/^(game|was_active)_/.test(a)) ?? 'wip'; try { const p = localStorage.getItem(`sculptor.wip.${layer}`); if (p && (alts[layer] ?? []).includes(p)) name = p; } catch {}
        if (decodeURIComponent(location.search).includes(`${layer}:${name}`)) { info.textContent = `The work version "${name}" did not open — saving is off (reload the page; tell Claude if it stays so).`; return false; }   /* (never a reload loop: already sent here once) */
        info.textContent = `Opening the work version "${name}" (the game's stays as it is)…`;
        fetch('/api/v2alts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create', layer, alt: name }) })
            .then(r => { if (r.ok) B.go({ alt: `${layer}:${name}`, edit: who, layer, view: null }); else info.textContent = 'No work version could be made: this layer is the game\'s — saving is off.'; });
        return true;
    }
    async function applyToGame() {
        const cur = B?.alt?.layer === layer ? B.alt.name : null; if (!cur) return;
        if (sessionMoves() > 0) { if (!confirm('Save your unsaved moves first, then apply?')) return; await save(); }
        if (!confirm(`Put "${cur}" in the game as the ${LAYER_LABEL[layer] ?? layer} layer?\nEvery model built on it changes. What the game uses now is kept in the version list.`)) return;
        const r = await fetch('/api/v2alts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'apply', layer, alt: cur }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { info.textContent = `Not applied: ${j.error ?? r.status}`; return; }
        if (j.alts) Object.assign(alts, j.alts);
        await B.refreshGame?.(layer); showLayers();
        info.textContent = `"${cur}" is in the game now — the game's previous version is kept (${j.kept}). You are still on "${cur}".`;
    }
    // Undo last save: every save keeps the version it replaced on the dev server; this puts it back, one save at a time
    async function undoLastSave() {
        if (layer === 'override') {   // a character's own (its cast or people file): that file's history (2026-12-09)
            if (!B?.io?.undo) { info.textContent = 'No save history for this character.'; return; }
            if (sessionMoves() > 0 && !confirm('Unsaved moves will be lost. Undo the last save anyway?')) return;
            const r = await B.io.undo(), j = await r.json().catch(() => ({}));
            info.textContent = r.ok ? `This character is back as before its last save (${j.count} more to undo) — rebuilding…` : `Nothing to undo: ${j.error ?? r.status}`;
            if (r.ok) { if (await B.live?.('override')) { info.textContent = `This character is back as before its last save (${j.count} more to undo).`; countSaves(); } else setTimeout(() => B.go({ alt: null, edit: who, layer }), 600); }
            return;
        }
        const alt = B?.alt?.layer === layer ? B.alt.name : null;
        if (sessionMoves() > 0 && !confirm('Unsaved moves will be lost. Undo the last save anyway?')) return;
        const r = await fetch('/api/v2undo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layer, alt }) });
        const j = await r.json().catch(() => ({}));
        info.textContent = r.ok ? `The ${LAYER_LABEL[layer] ?? layer} layer is back as it was before its last save (${j.count} more to undo).` : `Nothing to undo: ${j.error ?? r.status}`;
        if (r.ok) { if (await (alt ? B.liveAlt?.(layer, alt) : B.live?.(layer))) countSaves(); else setTimeout(() => B.go({ edit: who, layer, alt: alt ? `${layer}:${alt}` : null }), 700); }
    }
    async function countSaves() {
        if (layer === 'override' && B?.io?.saves) { const n = await B.io.saves(); undoSave.querySelector('.n').textContent = String(n); undoSave.disabled = !n; undoSave.title = `Undo this character's last save (${n} kept)`; return; }
        if (!B || layer === 'override') { undoSave.disabled = true; undoSave.querySelector('.n').textContent = '–'; return; }
        const alt = B.alt?.layer === layer ? B.alt.name : '';
        const j = await fetch(`/api/v2undo?layer=${layer}${alt ? `&alt=${alt}` : ''}`).then(r => r.json()).catch(() => ({ count: 0 }));
        undoSave.querySelector('.n').textContent = String(j.count ?? 0); undoSave.disabled = !j.count; undoSave.title = `Undo last save (${j.count ?? 0} kept: each save keeps the version it replaced)`;
    }

    // ---- what is shown ----
    // (2026-11-27, the user: "remove arms, remove head, remove legs — so I can make sure the body looks like I want"): each
    // point's part, from the section it was built in (its structural key: 'arms.…', 'legs.…', 'head.…'); a face goes when
    // all its corners are in a hidden part (the faces joining a part to the torso stay: no holes in the body)
    const PART_LABEL = { torso: 'Torso', body: 'Body', legs: 'Legs', feet: 'Feet', arms: 'Arms', hands: 'Hands', head: 'Head', face: 'Face', ears: 'Ears', hair: 'Hair', nose: 'Nose', mouth: 'Mouth', eyes: 'Eyes', brows: 'Brows', tail: 'Tail', wings: 'Wings', mane: 'Mane', horns: 'Horns', neck: 'Neck' };
    const showPart = {};   // part id → false when hidden (missing: shown)
    let partOf = [], partList = [];
    const partId = t => { const s2 = (t ?? '').split('.'); return s2[0] === 'prop' ? `prop.${s2[1]}` : s2[0] === 'ponytail' ? 'hair' : s2[0] || null; };   /* (the ponytail is the hair's) */
    const hiddenPt = i => (!hairOn && T.hair?.[i]) || (partOf[i] && showPart[partOf[i]] === false);
    const headShown = () => showPart.head !== false && showPart.face !== false;
    function fillParts() {   // the switches for the parts of the body now loaded
        partRow.replaceChildren();
        const names = bodyMesh?.userData.partNames ?? [];
        const label = id => (id.startsWith('prop.') ? (names[+id.slice(5)] || `Piece ${+id.slice(5) + 1}`) : PART_LABEL[id] ?? id.replace(/^./, c => c.toUpperCase()));
        // one switch per label (pieces of the same name together); unnamed pieces, when there are many (a big mob), in tens
        const groups = new Map(), unnamed = partList.filter(id => id.startsWith('prop.') && !names[+id.slice(5)]);
        for (const id of partList) {
            let lb = label(id);
            if (unnamed.length > 24 && unnamed.includes(id)) { const k = Math.floor(unnamed.indexOf(id) / 10); lb = `Pieces ${k * 10 + 1}–${Math.min(unnamed.length, k * 10 + 10)}`; }
            if (!groups.has(lb)) groups.set(lb, []); groups.get(lb).push(id);
        }
        for (const [lb, ids] of groups) { const shown = () => ids.some(id => showPart[id] !== false); const b = button(partRow, lb, () => { const v = !shown(); for (const id of ids) showPart[id] = v; b.classList.toggle('on', shown()); applyHair(); }, `Show or hide: ${lb} (hidden: its points can't be picked)`); b.classList.add('pe-sw'); b.classList.toggle('on', shown()); }
        if (partList.length > 2) for (const [t, v] of [['All', true], ['None', false]]) { const b = button(partRow, t, () => { for (const id of partList) showPart[id] = v; fillParts(); applyHair(); }, v ? 'Show every part' : 'Hide every part'); b.classList.add('pe-sw'); }
        if (on) layout();   /* (the parts' box shown once it has switches) */
    }
    function applyHair() {
        if (!T) return;
        const pm = bodyMesh.userData.points; partOf = T.keys.map(k => { const r = pm?.get(k); return r?.show ?? partId(r?.t); });
        // an added point belongs to the part round it — the most of its face-neighbours' (2026-12-09, the user: "I can't remove
        // the head" — points added in the face were their own part, "Add", and kept every face touching them shown)
        for (let pass = 0; pass < 4 && partOf.includes('add'); pass++) {
            const votes = new Map();
            for (let n = 0; n < T.idx.length; n += 3) for (let j = 0; j < 3; j++) { const a = T.idx[n + j]; if (partOf[a] !== 'add') continue; for (let k = 1; k < 3; k++) { const p = partOf[T.idx[n + (j + k) % 3]]; if (p && p !== 'add') { const m = votes.get(a) ?? new Map(); m.set(p, (m.get(p) ?? 0) + 1); votes.set(a, m); } } }
            if (!votes.size) break;
            for (const [a, m] of votes) partOf[a] = [...m].sort((x, y) => y[1] - x[1])[0][0];
        }
        const list = [...new Set(partOf.filter(Boolean))]; if (list.join() !== partList.join()) { partList = list; fillParts(); }
        const any = !hairOn || partList.some(id => showPart[id] === false);
        const idx = !any ? T.idx : T.idx.filter((_, n, a) => { const b = n - (n % 3); return !(hiddenPt(a[b]) && hiddenPt(a[b + 1]) && hiddenPt(a[b + 2])); });
        geo.setIndex(idx); if (sel >= 0 && hiddenPt(sel)) sel = -1;
        if (faceMesh) faceMesh.visible = eyesOn && headShown(); if (mouthMesh) mouthMesh.visible = mouthOn && headShown();
        if (wire) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', geo.attributes.position); wg.setIndex(idx); wire.geometry = wg; }   // (the wireframe keeps its own copy of the faces: a new one, without the hair's)
        buildDots(); describe();
    }
    function setRegion(r) {
        lens = null;   // (a new frame: no Fit shift)
        region = r; for (const [k, b] of Object.entries(regBtns)) b.classList.toggle('on', k === r);
        const top = T ? Math.max(...T.P.filter((_, j) => j % 3 === 1)) : 1.85;   // (the crown's height: frame from it)
        if (T && !HUMAN(sex)) {   // a creature: framed from its own size — the head is its front end (+z), the upper body its front half
            const b = new THREE.Box3().setFromArray(T.P), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), big = Math.max(z.x, z.y, z.z);
            if (isProp()) { target.copy(c); dist = big * (r === 'head' ? 2.0 : r === 'upper' ? 2.4 : 3.0); }   // (a prop or a weapon: framed whole — it has no head)
            else if (r === 'head') { target.set(c.x, c.y + z.y * 0.25, b.max.z - z.z * 0.12); dist = big * 0.75; } else if (r === 'upper') { target.set(c.x, c.y, c.z + z.z * 0.25); dist = big * 1.2; } else { target.copy(c); dist = big * 2; }
        } else if (r === 'head') { target.set(0, top - 0.19, 0.02); dist = 0.78; } else if (r === 'upper') { target.set(0, top - 0.45, 0); dist = 1.3; } else { target.set(0, top / 2, 0); dist = 3.6; }
        if (T) buildDots();
        drawRef(true);
    }
    const inRegion = i => {
        if (!HUMAN(sex)) { if (region === 'all' || isProp()) return true;   /* (a prop: every point, whatever the frame) */ const zs = T.P.filter((_, j) => j % 3 === 2), z0 = Math.min(...zs), z1 = Math.max(...zs), z = T.P[i * 3 + 2]; return region === 'head' ? z > z1 - (z1 - z0) * 0.3 : z > (z0 + z1) / 2; }   // (a creature: by its length)
        const y = T.P[i * 3 + 1], top = T.P.reduce((m, v, j) => (j % 3 === 1 && v > m ? v : m), 0); return region === 'all' || (region === 'head' ? y > top - 0.42 : y > top - 0.9);
    };

    // (2026-11-27, the user: "I lose my camera position and editing settings on a reload — reload it like it was"): kept
    // for this tab across the reload (a version, a dress, the compare, an alternate…), for ten minutes
    function stashView() {
        try { sessionStorage.setItem('sculptor.view', JSON.stringify({ t: Date.now(), who, n: T?.keys.length ?? 0, yaw, pitch, dist, target: target.toArray(), region, hairOn, eyesOn, mouthOn, cmpMode, polish, showPart, sel, group: [...groupSel] })); } catch { /* storage blocked */ }
    }
    function takeView(s) {
        try { const v = JSON.parse(sessionStorage.getItem('sculptor.view') ?? 'null'); sessionStorage.removeItem('sculptor.view'); return v && v.who === s && Date.now() - v.t < 600000 ? v : null; } catch { return null; }
    }
    let framed = null;   /* (the body whose view was set here: only its view is kept across a reload) */
    let refKey = null;   // subject id for reference selection (body variants have their own ref sheets)
    function load(s, keepView = false) {   // (keepView: a live rebuild — the view, the region and the layer stay as they were)
        who = s; B = getBody(s); T = B.table;
        { const go0 = B.go; B.go = ch => { if (framed === s) stashView(); go0(ch); }; }   /* (2026-12-17: not before it was framed — a weapon opened straight to its work version came back framed on nothing) */   /* (every reload keeps the view and the settings: restored below) */ bodyMesh = B.mesh; sex = bodyMesh.userData.editSex ?? 'male'; refKey = B.refKey ?? sex; sel = -1; hover = -1; undo.length = 0; redo.length = 0; paintEdits = {};
        bodySel.value = String(s); showDress();
        const Ls = stackOf(); if (!Ls.includes(layer)) layer = Ls.at(-1); showLayers(); showSize(); showFace();   // (by default the body's own: its age layer, else its sex)
        if (toWork()) return;   /* (on its way to the work version: the page reloads with it) */
        group.clear();
        geo = new THREE.BufferGeometry();
        bind = Float32Array.from(T.P); loaded = Float32Array.from(T.P);   // (loaded: as it came — what was moved here, at saving)   // the rest shape (what is saved); the view shows it posed (T.L, T.t: the A-pose)
        Linv = T.keys.map((_, i) => { const m = new THREE.Matrix3().fromArray(T.L.slice(i * 9, i * 9 + 9)); return m.determinant() ? m.clone().invert() : new THREE.Matrix3(); });
        geo.setAttribute('position', new THREE.Float32BufferAttribute(T.P.slice(), 3));
        for (let i = 0; i < T.keys.length; i++) refresh(i);
        geo.setAttribute('color', new THREE.Float32BufferAttribute(T.C, 3)); geo.setIndex(T.idx);
        mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }));
        wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, wireframe: true, transparent: true, opacity: 0.18 })); wire.visible = prefs.wireOn && !polish;
        group.add(mesh, wire);
        const feature = g => (g ? new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, side: THREE.DoubleSide })) : null);
        faceMesh = feature(T.faceGeo); mouthMesh = feature(T.mouthGeo);
        if (faceMesh) { faceMesh.visible = eyesOn; group.add(faceMesh); }
        if (mouthMesh) { mouthMesh.visible = mouthOn; group.add(mouthMesh); }
        showHeld();
        if (prefs.hold && B.hold && B.held?.() !== prefs.hold && B.hold(prefs.hold)) return;   /* (the weapon held last time, or before a rebuild: held again) */
        // mirrors: the point at (−x, y, z)
        const by = new Map(); T.keys.forEach((k, i) => by.set(k, i));
        mirrorOf = T.keys.map(k => { const [x, y, z] = keyPos(k); if (Math.abs(x) < 1e-4) return -2; const m = by.get(`${(-x).toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`); return m ?? -1; });
        // (2026-12-02, the user: "moving a dot on the horse's rear right leg should move the left one too") a body built a
        // little unevenly (the horse's hind legs stand differently) has no exact twin at (−x, y, z): the twin is then the
        // nearest point on the other side in the same section and ring (its structural key: section.shape.ring.place)
        {
            const pmap = bodyMesh.userData.points, ring = new Map(), tOf = i => pmap?.get(T.keys[i])?.t ?? '';
            T.keys.forEach((k, i) => { const [sec, , rg] = tOf(i).split('.'); if (!sec || rg === undefined) return; const g = `${sec}|${rg}`; if (!ring.has(g)) ring.set(g, []); ring.get(g).push(i); });
            T.keys.forEach((k, i) => {
                if (mirrorOf[i] !== -1) return;
                const [x, y, z] = keyPos(k), [sec, shape, rg] = tOf(i).split('.'), list = ring.get(`${sec}|${rg}`) ?? [];
                let best = -1, bd = 0.25;
                for (const j of list) { if (j === i || mirrorOf[j] >= 0 || tOf(j).split('.')[1] === shape) continue; const [jx, jy, jz] = keyPos(T.keys[j]); if (Math.sign(jx) === Math.sign(x)) continue; const d = Math.hypot(jx + x, jy - y, jz - z); if (d < bd) { bd = d; best = j; } }
                if (best >= 0) { mirrorOf[i] = best; mirrorOf[best] = i; }
            });
            T.keys.forEach((k, i) => {   // then a shape that is its own mirror (a mane, a tail: one tube whose rings are not quite even) — closer twins only
                if (mirrorOf[i] !== -1) return;
                const [x, y, z] = keyPos(k), [sec, , rg] = tOf(i).split('.'), list = ring.get(`${sec}|${rg}`) ?? [];
                let best = -1, bd = 0.1;
                for (const j of list) { if (j === i || mirrorOf[j] >= 0) continue; const [jx, jy, jz] = keyPos(T.keys[j]); if (Math.sign(jx) === Math.sign(x)) continue; const d = Math.hypot(jx + x, jy - y, jz - z); if (d < bd) { bd = d; best = j; } }
                if (best >= 0) { mirrorOf[i] = best; mirrorOf[best] = i; }
            });
        }
        mirrorFull = mirrorOf; applyMirror();
        const st = keepView ? null : takeView(s);
        if (st?.region) region = st.region;
        if (keepView) { buildDots(); drawRef(true); } else setRegion(region);
        if (st) {   // back from a reload: the view and the settings as they were
            yaw = st.yaw; pitch = st.pitch; dist = st.dist; target.fromArray(st.target);
            hairOn = st.hairOn; eyesOn = st.eyesOn; mouthOn = st.mouthOn; cmpMode = st.cmpMode ?? (st.cmpOn ? 'beside' : 'off'); toggles.cmp?.(); Object.assign(showPart, st.showPart ?? {});
            if (st.n === T.keys.length) { if (st.sel >= 0 && st.sel < T.keys.length) sel = st.sel; for (const i of st.group ?? []) if (i < T.keys.length) groupSel.add(i); }
        }
        framed = s;
        applyHair(); show(); drawPaint(); if (st?.polish) setPolish(true); if (st) { showDress(); placeDots(); describe(); }   // (the hair and the hidden parts as they were set)
    }
    let dotIds = [];
    function buildDots() {
        if (dots) { group.remove(dots); dots.geometry.dispose(); }
        dotIds = T.keys.map((_, i) => i).filter(i => inRegion(i) && !hiddenPt(i));
        const r = (region === 'head' ? 0.0028 : region === 'upper' ? 0.005 : 0.008) * (HUMAN(sex) ? 1 : 1.4);
        dots = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ depthTest: true }), dotIds.length);
        dots.renderOrder = 5; dots.visible = !polish; group.add(dots); placeDots();
    }
    // painted faces: what the layers give (the body's userData.paint) and what is painted here, not saved yet (paintEdits:
    // face key → colour, or null for erased); drawn over the model as their own faces (the model's points are shared
    // between faces: one face's colour cannot show on them)
    let paintEdits = {}, paintMesh = null;
    const facePts = f => { const I = geo.index.array; return [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]]; };
    const keyOfFace = ids => { const pm = bodyMesh.userData.points, ts = ids.map(i => pm?.get(T.keys[i])?.t); return ts.every(Boolean) ? faceKey(ts) : null; };
    function paintNow() { const P = { ...(bodyMesh?.userData.paint ?? {}) }; for (const [k, v] of Object.entries(paintEdits)) { if (v === null) delete P[k]; else P[k] = v; } return P; }
    function drawPaint() {
        if (paintMesh) { group.remove(paintMesh); paintMesh.geometry.dispose(); paintMesh = null; }
        if (!geo?.index) return; const P = paintNow(); if (!Object.keys(P).length) return;
        const pos = geo.attributes.position, I = geo.index.array, vp = [], vc = [], c = new THREE.Color();
        for (let f = 0; f < I.length / 3; f++) { const ids = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]], k = keyOfFace(ids), hex = k && P[k]; if (!hex) continue; c.set(hex); for (const i of ids) { vp.push(pos.getX(i), pos.getY(i), pos.getZ(i)); vc.push(c.r, c.g, c.b); } }
        if (!vp.length) return;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3));
        paintMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
        group.add(paintMesh);
    }
    let paintStroke = null;   // (one undo step per stroke)
    function paintAt(e) {
        const r = area(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(mesh, false)[0]; if (!hit) return;
        const ids = facePts(hit.faceIndex), k = keyOfFace(ids); if (!k) return;
        if (paintMode === 'pick') { const cur = paintNow()[k]; const C = T.C, avg = [0, 1, 2].map(j => ids.reduce((a, i) => a + C[i * 3 + j], 0) / 3); paintCol.value = cur ?? `#${new THREE.Color(avg[0], avg[1], avg[2]).getHexString()}`; prefs.paintColor = paintCol.value; keep(); info.textContent = `Eyedropper: ${paintCol.value}`; return; }
        const want = paintMode === 'erase' ? null : paintCol.value;
        const mk = mirrorFace(ids);   // (its mirror too, as the points)
        for (const fk of [k, mk].filter(Boolean)) {
            if ((paintNow()[fk] ?? null) === want) continue;
            if (paintStroke && !paintStroke.has(fk)) paintStroke.set(fk, Object.hasOwn(paintEdits, fk) ? paintEdits[fk] : undefined);
            paintEdits[fk] = want;
        }
        drawPaint(); describe();
    }
    function mirrorFace(ids) { const m = ids.map(i => (mirrorOf[i] === -2 ? i : mirrorOf[i])); return m.every(i => i >= 0) ? keyOfFace(m) : null; }
    function setPaintEdit(k, v) { if (v === undefined) delete paintEdits[k]; else paintEdits[k] = v; }
    function placeDots() {
        if (paintMesh || Object.keys(paintEdits).length || Object.keys(bodyMesh?.userData.paint ?? {}).length) drawPaint();   // (the painted faces follow the points)
        const p = geo.attributes.position;
        dotIds.forEach((i, n) => {
            const big = i === hover || i === sel || (sel >= 0 && i === mirrorOf[sel]) || i === addFrom || i === edgeFrom || i === fuseFrom || groupSel.has(i);
            tmpM.makeTranslation(p.getX(i), p.getY(i), p.getZ(i)); if (big) tmpM.scale(new THREE.Vector3(1.8, 1.8, 1.8)); dots.setMatrixAt(n, tmpM);
            const isSel = i === sel || (sel >= 0 && i === mirrorOf[sel]);
            dots.setColorAt(n, col.set(i === addFrom || i === edgeFrom || i === fuseFrom ? 0x60ff80 : isSel ? 0xff3030 : groupSel.has(i) ? 0xff70ff : i === hover ? 0xffa040 : mirrorOf[i] === -2 ? 0xffe070 : moved(i) ? 0x60d0ff : 0xffffff));
        });
        dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    }
    let bind = null, Linv = [];
    const view = (i, x, y, z) => { const L = T.L, o = i * 9; return [L[o] * x + L[o + 3] * y + L[o + 6] * z + T.t[i * 3], L[o + 1] * x + L[o + 4] * y + L[o + 7] * z + T.t[i * 3 + 1], L[o + 2] * x + L[o + 5] * y + L[o + 8] * z + T.t[i * 3 + 2]]; };
    function refresh(i) { geo.attributes.position.setXYZ(i, ...view(i, bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2])); liveVer++; }   /* (liveVer: the model in the reference redraws) */
    const moved = i => { const [x, y, z] = keyPos(T.keys[i]); return Math.hypot(bind[i * 3] - x, bind[i * 3 + 1] - y, bind[i * 3 + 2] - z) > 1e-4; };   // (keys hold 4 decimals: under 0.1 mm is 'not moved')
    function setPoint(i, x, y, z) { bind[i * 3] = x; bind[i * 3 + 1] = y; bind[i * 3 + 2] = z; refresh(i); }   // (rest-shape coordinates)
    function movePoint(i, dx, dy, dz, quiet = false) {
        const p = geo.attributes.position, d = new THREE.Vector3(dx, dy, dz).applyMatrix3(Linv[i]);   // the drag (posed) → the rest shape
        if (mirrorOf[i] === -2) d.x = 0;   // a point on the centre line stays on it
        setPoint(i, bind[i * 3] + d.x, bind[i * 3 + 1] + d.y, bind[i * 3 + 2] + d.z);
        const m = mirrorOf[i]; if (m >= 0) setPoint(m, bind[m * 3] - d.x, bind[m * 3 + 1] + d.y, bind[m * 3 + 2] + d.z);
        if (!quiet) { p.needsUpdate = true; geo.computeBoundingSphere(); placeDots(); describe(); }   // (quiet: a group's points, refreshed once after all)
    }
    function snapshotIds(ids) { const all = new Set(); for (const i of ids) { all.add(i); if (mirrorOf[i] >= 0) all.add(mirrorOf[i]); } undo.push([...all].map(i => [i, bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2]])); if (undo.length > 200) undo.shift(); redo.length = 0; }
    function snapshot() { const ids = [sel, mirrorOf[sel]].filter(i => i >= 0); undo.push(ids.map(i => [i, bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2]])); if (undo.length > 200) undo.shift(); redo.length = 0; }   // (a new move: nothing left to redo)
    const stateOf = s => s.map(([i]) => [i, bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2]]);
    function doRedo() { const s0 = redo.at(-1); if (s0?.paint) { redo.pop(); undo.push({ paint: s0.paint.map(([k]) => [k, Object.hasOwn(paintEdits, k) ? paintEdits[k] : undefined]) }); for (const [k, v] of s0.paint) setPaintEdit(k, v); drawPaint(); describe(); return; }
        const s = redo.pop(); if (!s) { info.textContent = 'Nothing to redo.'; return; } undo.push(stateOf(s)); for (const [i, x, y, z] of s) setPoint(i, x, y, z); geo.attributes.position.needsUpdate = true; placeDots(); describe(); }
    function doUndo() { const s0 = undo.at(-1); if (s0?.paint) { undo.pop(); redo.push({ paint: s0.paint.map(([k]) => [k, Object.hasOwn(paintEdits, k) ? paintEdits[k] : undefined]) }); for (const [k, v] of s0.paint) setPaintEdit(k, v); drawPaint(); describe(); return; }
        const s = undo.pop(); if (!s) { info.textContent = 'No unsaved move to undo (⤺ Save takes back a save).'; return; } redo.push(stateOf(s)); for (const [i, x, y, z] of s) setPoint(i, x, y, z); geo.attributes.position.needsUpdate = true; placeDots(); describe(); }
    function resetSel() { if (sel < 0) return; snapshot(); for (const i of [sel, mirrorOf[sel]].filter(i => i >= 0)) { const [x, y, z] = keyPos(T.keys[i]); setPoint(i, x, y, z); } geo.attributes.position.needsUpdate = true; placeDots(); describe(); }
    function resetAll() { for (let i = 0; i < T.keys.length; i++) { const [x, y, z] = keyPos(T.keys[i]); setPoint(i, x, y, z); } geo.attributes.position.needsUpdate = true; undo.length = 0; redo.length = 0; placeDots(); describe(); }
    function describe() {
        if (!T) return;
        const n = sessionMoves(), toolName = { move: 'Move', add: addFrom >= 0 ? 'Add — now pick a neighbour' : 'Add — pick a point', remove: 'Remove — pick a point', fuse: fuseFrom >= 0 ? 'Fuse — now the point it joins' : 'Fuse — pick the point that goes', edge: edgeFrom >= 0 ? 'Turn a line — now its other end' : 'Turn a line — pick one end', facing: 'Turn a face — tap the face seen from its wrong side', group: `Group — ${groupSel.size} points`, paint: `Paint — ${paintMode === 'erase' ? 'eraser' : paintMode === 'pick' ? 'eyedropper' : `brush ${paintCol.value}`}`, orbit: 'Orbit', pan: 'Pan' }[prefs.tool] ?? prefs.tool;
        const where = `${bodies.find(b => b.id === who)?.name ?? sex} → ${LAYER_LABEL[layer] ?? layer}`;
        if (sel < 0) { info.textContent = `${toolName} · ${where} · ${n} unsaved`; return; }
        info.textContent = `${toolName} · point ${sel}${mirrorOf[sel] === -2 ? ' (centre)' : ''} x ${bind[sel * 3].toFixed(3)} y ${bind[sel * 3 + 1].toFixed(3)} z ${bind[sel * 3 + 2].toFixed(3)} · ${where} · ${n} unsaved`;
    }
    const sessionMoves = () => { let c = Object.keys(paintEdits).length + (gripDirty ? 1 : 0) + (holdDirty ? 1 : 0); for (let i = 0; i < (T?.keys.length ?? 0); i++) if (Math.hypot(bind[i * 3] - loaded[i * 3], bind[i * 3 + 1] - loaded[i * 3 + 1], bind[i * 3 + 2] - loaded[i * 3 + 2]) > 1e-6) c++; return c; };
    // a layer read and written: the shared layers through /api/v2layer; 'override' (the character's own) through getBody's io
    const readL = n => (n === 'override' ? B.io.read() : fetch(`/api/v2layer?${src(n)}`).then(r => r.json()));
    const writeL = (n, points, alt) => (n === 'override' ? B.io.write(points) : fetch('/api/v2layer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layer: n, points, ...(alt ? { alt } : {}) }) }));
    const src = n => `layer=${n}` + (B?.alt?.layer === n ? `&alt=${B.alt.name}` : '');   // (the layer as this body is built from it: its alternate if it shows one)
    const save = () => saveTo(B?.alt?.layer === layer ? B.alt.name : null);
    const neighbours = i => { const s = new Set(), I = T.idx; for (let f = 0; f < I.length; f += 3) { const a = I[f], b = I[f + 1], c = I[f + 2]; if (a === i || b === i || c === i) for (const v of [a, b, c]) if (v !== i) s.add(v); } return [...s]; };
    // adding and removing points (saved into the chosen layer as its "@topo": skin.js) — each on the mirror too, saved at once
    let addFrom = -1, edgeFrom = -1, fuseFrom = -1;
    const groupSel = new Set();   // (2026-11-27, the user: "select and move a group of points — the feet of an animal, to make its legs longer")
    function topoOp(kind, i, j) {   // (with the mirror: the centre line maps to itself; a point with no mirror, none)
        const pm = bodyMesh.userData.points, t = k => pm.get(T.keys[k])?.t, m = k => (mirrorOf[k] === -2 ? k : mirrorOf[k]), g = Date.now();
        if (!t(i) || !t(j)) return;
        const ops = [[kind, t(i), t(j), g]], mi = m(i), mj = m(j);
        if (mi >= 0 && mj >= 0 && !(new Set([mi, mj]).size === 2 && [mi, mj].every(x => x === i || x === j)) && t(mi) && t(mj)) {
            /* (2026-12-17, the user's left foot: the mirror side's line ran the other way — the lofts split their quads alike on
               both sides, so a twin line may not exist and the mirrored op did nothing) no twin line: for a turn, the mirror already
               looks like the result (nothing to do); for a new or fused point, the twin line is turned first, then the op made */
            const nb = neighbours(mi);
            if (nb.includes(mj)) ops.push([kind, t(mi), t(mj), g]);
            else if (kind !== 'flip') {
                const both = neighbours(mj).filter(x => nb.includes(x)), pair = both.length === 2 && neighbours(both[0]).includes(both[1]) ? both : null;
                if (pair && t(pair[0]) && t(pair[1])) ops.push(['flip', t(pair[0]), t(pair[1]), g], [kind, t(mi), t(mj), g]);
            }
        }
        info.textContent = kind === 'remove' && prefs.tool === 'fuse' ? `Fusing ${ops.length > 1 ? 'two points and their mirrors' : 'two points'} — saving…` : kind === 'flip' ? `Turning the line${ops.length > 1 ? ' (and its mirror, where it is the same line)' : ''} — saving…` : `${kind === 'add' ? 'Adding' : 'Removing'} ${ops.length > 1 ? 'a point and its mirror' : 'a point'} — saving…`;
        saveTo(B?.alt?.layer === layer ? B.alt.name : null, ops);
    }
    // turning a face round (2026-12-14, the user: "a triangle renders on the wrong face, can I fix it myself"): the face under
    // the pen, whichever way it looks, its corners' order reversed — the layer's "@facing" (skin.js applyFacing), its mirror too
    async function turnFaceAt(e) {
        const r = area(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
        const side = mesh.material.side; mesh.material.side = THREE.DoubleSide; const hit = ray.intersectObject(mesh, false)[0]; mesh.material.side = side;
        if (!hit?.face) { info.textContent = 'Turn a face: no face there.'; return; }
        const ids = [hit.face.a, hit.face.b, hit.face.c], k = keyOfFace(ids); if (!k) { info.textContent = 'This face cannot be turned (a corner has no key).'; return; }
        const mo = i => (mirrorOf[i] === -2 ? i : mirrorOf[i]), mids = ids.map(mo), mk = mids.every(i => i >= 0) ? keyOfFace(mids) : null;
        const points = await readL(layer).catch(() => ({})), list = new Set(Array.isArray(points?.['@facing']) ? points['@facing'] : []);
        for (const x of new Set([k, mk].filter(Boolean))) { if (list.has(x)) list.delete(x); else list.add(x); }
        info.textContent = `Turning ${mk && mk !== k ? 'a face and its mirror' : 'a face'} — saving…`;
        await saveTo(B?.alt?.layer === layer ? B.alt.name : null, null, { '@facing': list.size ? [...list] : null });
    }
    // every pair of points lying on each other (within 3 mm, as they are now — moves not yet saved included) fused at once
    function fuseOverlapping() {
        const pm = bodyMesh.userData.points, tk = k => pm.get(T.keys[k])?.t, n = T.keys.length, gone = new Set(), ops = [], g = Date.now();
        const cell = new Map(), C = 0.003, at = i => [bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2]];
        for (let i = 0; i < n; i++) { const [x, y, z] = at(i), key = `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`; (cell.get(key) ?? cell.set(key, []).get(key)).push(i); }
        for (let i = 0; i < n; i++) {
            if (gone.has(i) || !tk(i)) continue; const [x, y, z] = at(i);
            for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of cell.get(`${Math.floor(x / C) + dx},${Math.floor(y / C) + dy},${Math.floor(z / C) + dz}`) ?? []) {
                if (j <= i || gone.has(j) || !tk(j)) continue; const [a, b, c] = at(j);
                if (Math.hypot(a - x, b - y, c - z) <= C) { ops.push(['remove', tk(j), tk(i), g]); gone.add(j); }
            }
        }
        if (!ops.length) { info.textContent = 'No points lie on each other (within 3 mm).'; return; }
        if (!confirm(`Fuse ${ops.length} overlapping point${ops.length > 1 ? 's' : ''} into ${ops.length > 1 ? 'their' : 'its'} neighbour? (⤺ Save takes it back)`)) return;
        info.textContent = `Fusing ${ops.length} overlapping points — saving…`;
        saveTo(B?.alt?.layer === layer ? B.alt.name : null, ops);
    }
    function removeAt(i) {
        const nb = neighbours(i); if (!nb.length) return;
        const d = j => Math.hypot(bind[j * 3] - bind[i * 3], bind[j * 3 + 1] - bind[i * 3 + 1], bind[j * 3 + 2] - bind[i * 3 + 2]);
        if (!confirm('Remove this point (and its mirror)? It merges into its nearest neighbour; ⤺ Save takes it back.')) return;
        topoOp('remove', i, nb.reduce((a, j) => (d(j) < d(a) ? j : a)));
    }
    // Save as a clone (2026-12-02, the user: "save clones of items … for all the mobs, the props, the equipment, the clothing
    // and weapons"): a new Library entry built like this one, its own layer starting as this layer with the work done here
    async function saveAsClone() {
        const C = B?.clone; if (!C) { info.textContent = 'A person is cloned in the Library (a new cast member).'; return; }
        const name = (prompt(`A name for the clone of ${C.name}:`, `${C.name} (copy)`) ?? '').trim(); if (!name) return;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 34) || 'clone';
        const lib = await fetch('/api/library').then(r => (r.ok ? r.json() : [])).catch(() => []);
        const taken = new Set([...lib.map(c => c.id), ...Object.keys(alts), ...subjects.map(([v]) => v.split(':')[0])]);
        let id = /^[a-z]/.test(slug) ? slug : `c_${slug}`, n = 2; while (taken.has(id)) id = `${slug.slice(0, 30)}_${n++}`;
        // a base body: a new body shape — its own layer on top of the base's, starting empty (the moves not yet saved stay
        // with the base: save them first, or they are left behind)
        if (C.body && sessionMoves() > 0 && !confirm('Unsaved moves stay behind (save them into the base first if you want them). Make the clone anyway?')) return;
        const entry = { id, name, base: C.base, sculpt: C.sculpt, cls: C.cls, scale: 1, created: new Date().toISOString(), ...(C.body ? { body: C.body } : {}), ...(C.garment ? { garment: C.garment } : {}) };
        const into = (C.layerPrefix ?? '') + id;   // (its own layer: a garment's is garment_<slot>_<id>)
        const r = await fetch('/api/library', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) });
        if (!r.ok) { info.textContent = `Clone refused: ${(await r.json().catch(() => ({}))).error ?? r.status}`; return; }
        if (C.body) { const w = await writeL(id, {}, null); if (!w.ok) { info.textContent = `Clone made, but its layer was refused: ${w.status}`; return; } }
        else if (!await saveTo(null, null, null, into)) return;
        if (C.skirtFrom) { const sk = await readL(C.skirtFrom).catch(() => ({})); if (sk && Object.keys(sk).length) await writeL(`garment_skirt_${id}`, sk, null); }   // (its skirt or coat tails as the original's)
        info.textContent = `"${name}" saved as a clone (${id}) — opening it…`;
        setTimeout(() => B.go({ [B.slotKey]: `${into}:new`, edit: who, layer: into }), 700);
    }
    async function saveTo(alt, topoAdd = null, replace = null, into = null) {   // (into: another layer to write the result to — a new clone's own)   // alt: the alternate to write (null: the active layer); topoAdd: points added/removed; replace: entries to set as they are
        // (2026-11-26: saved into the chosen shape layer, as offsets in each point's bone frame, so they land on every body
        // that stacks it whatever its proportions.) The body's total offset from its plain build, less what the other layers
        // of its stack already give, is the chosen layer's entry. Merged into the layer as this body has it (a new alternate
        // starts as a copy of it): entries the table cannot show (the chin's hidden corners) stay, and only what was moved
        // in this session is written — a point derived from others (the chin's rounded tip) keeps following unless moved.
        let heldType = null; if (!into && holdDirty) { heldType = T.hold?.type; if (!await saveHold(false)) return false; if (!sessionMoves()) { B.hold?.(heldType); info.textContent = `Saved how the ${heldType} is held (every body holds it so).`; return true; } }
        if (!alt && !into && layer !== 'override') { info.textContent = 'This is the game\'s version (view only) — pick a work version to save into; Apply to game puts it in the game.'; return false; }
        const stack = stackOf(), others = {};
        for (const n of stack) if (n !== layer) others[n] = await readL(n);
        const points = await readL(layer), pm = bodyMesh.userData.points;
        let changed = 0;
        for (let i = 0; i < T.keys.length; i++) {
            const k = T.keys[i], r0 = pm?.get(k); if (!r0) continue;
            const here = Math.hypot(bind[i * 3] - loaded[i * 3], bind[i * 3 + 1] - loaded[i * 3 + 1], bind[i * 3 + 2] - loaded[i * 3 + 2]) > 1e-6;
            if (!here) continue;
            const tot = layerFromPositions(bodyMesh, { [k]: [bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2]] })[r0.t] ?? [0, 0, 0];
            const v = tot.map((x, j) => Object.values(others).reduce((a, L) => a - (L[r0.t]?.[j] ?? 0), x));
            if (Math.hypot(...v) < 1e-6) delete points[r0.t]; else points[r0.t] = v.map(x => +x.toFixed(6));
            changed++;
        }
        if (Object.keys(paintEdits).length) { const P = { ...(points['@paint'] ?? {}) }; for (const [k, v] of Object.entries(paintEdits)) { if (v === null && !Object.values(others).some(L => L?.['@paint']?.[k])) delete P[k]; else P[k] = v; } if (Object.keys(P).length) points['@paint'] = P; else delete points['@paint']; changed += Object.keys(paintEdits).length; paintEdits = {}; }   // (painted faces: into this layer; erasing a face another layer paints keeps a null that clears it)
        if (gripDirty) {   /* (the grips: this layer's own share changed by what was moved here) */
            const own = points['@grip'] ?? {}, out = {};
            for (const [h, G] of Object.entries(grips)) { const v = [0, 1, 2].map(i => +((own[h]?.[i] ?? 0) + G.off[i] - G.off0[i]).toFixed(4)); if (v.some(x => Math.abs(x) > 1e-4)) out[h] = v; }
            if (Object.keys(out).length) points['@grip'] = out; else delete points['@grip']; changed++; gripDirty = false;
        }
        if (topoAdd) points['@topo'] = [...(points['@topo'] ?? []), ...topoAdd];
        if (replace) { Object.assign(points, replace); for (const [k, v] of Object.entries(replace)) if (v === null) delete points[k]; }   /* (null: the entry goes) */
        if (Array.isArray(points['@topo']) && !points['@topo'].length) delete points['@topo'];
        const r = await writeL(into ?? layer, points, into ? null : alt);
        if (into) { if (!r.ok) info.textContent = `Save refused: ${(await r.json().catch(() => ({}))).error ?? r.status}`; return r.ok; }
        const where = `the ${LAYER_LABEL[layer] ?? layer} layer` + (alt ? ` (variant "${alt}")` : '');
        info.textContent = r.ok ? `Saved ${changed} moved points into ${where}…` : `Save refused: ${(await r.json().catch(() => ({}))).error ?? r.status}`;
        if (r.ok && heldType) B.hold?.(heldType);   /* (the weapon rebuilt with its new hold) */
        if (r.ok) { if (await (alt ? B.liveAlt?.(layer, alt) : B.live?.(layer))) { info.textContent = `Saved ${changed} moved points into ${where} — applied live.`; countSaves(); } else setTimeout(() => B.go({ edit: who, layer, alt: alt ? `${layer}:${alt}` : null }), 700); }
    }

    // ---- input ----
    // pen and mouse: the tool; the pen's side button (or the mouse's right/middle): orbit / pan. Fingers: navigation, and —
    // until a pen has been used — the tool too (a tap picks within a finger's reach). A touch while the pen is down is a palm.
    const canvas = renderer.domElement;
    const area = () => viewRect?.() ?? canvas.getBoundingClientRect();
    let penSeen = false, penDown = false;
    function pick(e, reach) {
        const r = area(); if (polish || e.clientX > r.left + r.width) return -1;   // (the compare's half: no point; Polish: none)
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(dots, false)[0];
        if (hit) return dotIds[hit.instanceId];
        if (!reach) return -1;
        // the nearest dot on screen within reach that is not hidden behind the surface
        const p = geo.attributes.position, v = new THREE.Vector3(), cand = [];
        for (const i of dotIds) { v.set(p.getX(i), p.getY(i), p.getZ(i)).project(camera); if (v.z > 1) continue; const sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height, d = Math.hypot(sx - e.clientX, sy - e.clientY); if (d < reach) cand.push([d, i]); }
        cand.sort((a, b) => a[0] - b[0]);
        const eye = camera.getWorldPosition(new THREE.Vector3());
        for (const [, i] of cand.slice(0, 8)) {
            const at = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)), dir = at.clone().sub(eye), len = dir.length(); ray.set(eye, dir.normalize());
            const h = ray.intersectObject(mesh, false)[0]; if (!h || h.distance > len - 0.006) return i;
        }
        return -1;
    }
    const reachOf = e => (e.pointerType === 'touch' ? 28 : e.pointerType === 'pen' ? 14 : 8);
    const touches = new Map(); let pinch = null;
    function useTool(e) {   // a pen, a mouse's left button, or a finger before any pen: the current tool
        const t = prefs.tool;
        if (t === 'orbit' || t === 'pan') return { kind: t, x: e.clientX, y: e.clientY };
        const i = pick(e, reachOf(e));
        if (t === 'remove') { if (i >= 0) removeAt(i); return null; }
        if (t === 'paint') { paintStroke = new Map(); paintAt(e); return { kind: 'paint' }; }
        if (t === 'fuse') {   // (2026-11-27, the user: "attach points together, fuse some of them — cut some polygons") the point that goes, then the one it joins
            if (i < 0) return null;
            if (fuseFrom < 0) { fuseFrom = i; sel = i; placeDots(); info.textContent = 'Fuse: now the point it joins.'; return null; }
            const from = fuseFrom; fuseFrom = -1; if (i === from) { placeDots(); return null; }
            const gap = Math.hypot(bind[i * 3] - bind[from * 3], bind[i * 3 + 1] - bind[from * 3 + 1], bind[i * 3 + 2] - bind[from * 3 + 2]);
            if (gap > 0.06 && !confirm(`These points are ${(gap * 100).toFixed(0)} cm apart — fuse them anyway?`)) { placeDots(); return null; }
            topoOp('remove', from, i);
            return null;
        }
        if (t === 'move') { const h = pickGrip(e, reachOf(e)); if (h) { const at = gripAt(grips[h]); return { kind: 'grip', h, plane: new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), at), last: at.clone() }; } }
        if (t === 'facing') { turnFaceAt(e); return null; }
        if (t === 'edge') return { kind: 'tap', x0: e.clientX, y0: e.clientY, pt: e.pointerType };   /* (2026-12-10, the user: turn the model with this tool — a tap picks a line's end, a drag turns the view: edgeTap on lift) */
        return useTool2(e, t, i);
    }
    function edgeTap(e) {
        const i = pick(e, reachOf(e));
        {   // turn a line: its two ends, one after the other
            if (i < 0) return null;
            if (edgeFrom < 0) { edgeFrom = i; sel = i; placeDots(); info.textContent = 'Turn a line: now the point at its other end.'; return null; }
            const from = edgeFrom; edgeFrom = -1; let shared = 0;
            for (let f = 0; f < T.idx.length; f += 3) { const tri = [T.idx[f], T.idx[f + 1], T.idx[f + 2]]; if (tri.includes(from) && tri.includes(i)) shared++; }
            if (i !== from && shared === 2) topoOp('flip', from, i); else { info.textContent = shared ? 'That line borders only one face — it cannot turn. Pick its first end again.' : 'No line joins these two points — pick the first end again.'; placeDots(); }
            return null;
        }
    }
    function useTool2(e, t, i) {
        if (t === 'group') {
            if (i < 0) return { kind: 'box', x0: e.clientX, y0: e.clientY };   // a box round the points to take
            const had = groupSel.has(i); groupSel.add(i); sel = i; snapshotIds([...groupSel]);
            const p = geo.attributes.position, at = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
            placeDots(); describe();
            return { kind: 'gpoint', i, had, plane: new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), at), last: at.clone(), x0: e.clientX, y0: e.clientY, live: false };
        }
        if (t === 'add') {
            if (i < 0) return null;
            if (addFrom < 0) { addFrom = i; sel = i; placeDots(); describe(); return null; }
            const from = addFrom; addFrom = -1;
            if (i !== from && neighbours(from).includes(i)) topoOp('add', from, i); else { info.textContent = 'Not a neighbour of the first point (they must share an edge) — pick the first point again.'; placeDots(); }
            return null;
        }
        if (i < 0) return e.pointerType === 'mouse' ? { kind: 'orbit', x: e.clientX, y: e.clientY } : null;   // (empty space: the mouse turns the view; the pen does nothing)
        sel = i; snapshot();
        const p = geo.attributes.position, at = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
        placeDots(); describe();
        return { kind: 'point', plane: new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), at), last: at.clone(), x0: e.clientX, y0: e.clientY, live: e.pointerType === 'mouse' };
    }
    canvas.addEventListener('pointerdown', e => {
        if (!on) return; e.stopImmediatePropagation();
        if (e.pointerType === 'pen') { penSeen = true; penDown = true; }
        if (e.pointerType === 'touch') {
            if (penDown) return;   // (a palm)
            touches.set(e.pointerId, [e.clientX, e.clientY]);
            if (touches.size === 2) { if (drag?.kind === 'point' && drag.live) doUndo(); const [a, b2] = [...touches.values()]; pinch = { d: Math.hypot(a[0] - b2[0], a[1] - b2[1]), dist, cx: (a[0] + b2[0]) / 2, cy: (a[1] + b2[1]) / 2 }; drag = null; return; }
            if (touches.size > 2) return;
            drag = penSeen ? { kind: prefs.tool === 'pan' ? 'pan' : 'orbit', x: e.clientX, y: e.clientY } : useTool(e) ?? { kind: prefs.tool === 'pan' ? 'pan' : 'orbit', x: e.clientX, y: e.clientY };
        } else if (e.button === 2 || e.button === 1 || (e.pointerType === 'pen' && (e.buttons & 2))) {   // (the pen's side button, the mouse's right or middle: navigate)
            drag = { kind: e.button === 1 || e.shiftKey ? 'pan' : e.pointerType === 'pen' ? 'orbit' : 'pan', x: e.clientX, y: e.clientY };
        } else drag = useTool(e);
        canvas.setPointerCapture(e.pointerId);
    }, true);
    canvas.addEventListener('contextmenu', e => { if (on) e.preventDefault(); });
    canvas.addEventListener('pointermove', e => {
        if (!on) return;
        if (e.pointerType === 'touch' && touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (pinch && touches.size === 2) {   // two fingers: zoom, and move the view with their middle
            e.stopImmediatePropagation(); const [a, b2] = [...touches.values()]; const d = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
            dist = Math.max(0.15, Math.min(MAX_DIST, pinch.dist * pinch.d / Math.max(1, d)));
            const cx = (a[0] + b2[0]) / 2, cy = (a[1] + b2[1]) / 2; panBy(cx - pinch.cx, cy - pinch.cy); pinch.cx = cx; pinch.cy = cy; return;
        }
        if (!drag) {   // a pen hovering (or a mouse): the point it would take
            if ((e.pointerType === 'pen' || e.pointerType === 'mouse') && !e.buttons && ['move', 'add', 'remove', 'fuse', 'edge', 'group'].includes(prefs.tool) && prefs.tool !== 'paint' && dots) { const h = pick(e, reachOf(e)); if (h !== hover) { hover = h; placeDots(); } }
            return;
        }
        e.stopImmediatePropagation();
        if (drag.kind === 'tap') { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < (e.pointerType === 'touch' ? 8 : 4)) return; drag = { kind: 'orbit', x: drag.x0, y: drag.y0 }; }   /* (moved: it turns the view, nothing picked) */
        if (drag.kind === 'paint') { paintAt(e); return; }
        if (drag.kind === 'box') { showBox(drag.x0, drag.y0, e.clientX, e.clientY); return; }
        if (drag.kind === 'gpoint' && !drag.live) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < (e.pointerType === 'pen' ? 3 : 8)) return; drag.live = true; }
        if (drag.kind === 'point' && !drag.live) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < (e.pointerType === 'pen' ? 3 : 8)) return; drag.live = true; }   // (a tap selects; the point moves once the pen or finger does)
        if (drag.kind === 'orbit') { yaw -= (e.clientX - drag.x) * 0.01; yaw += Math.cos(pitch) < 0 ? 2 * (e.clientX - drag.x) * 0.01 : 0; pitch = wrapA(pitch + (e.clientY - drag.y) * 0.01);   /* (all the way round, over the top and under: upside down the left-right turn keeps its feel) */ drag.x = e.clientX; drag.y = e.clientY; return; }
        if (drag.kind === 'pan') { panBy(e.clientX - drag.x, e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; return; }
        const r = area(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera); const hit = new THREE.Vector3();
        if (ray.ray.intersectPlane(drag.plane, hit)) { const d = hit.clone().sub(drag.last); drag.last.copy(hit); if (drag.kind === 'grip') moveGrip(drag.h, d); else if (drag.kind === 'gpoint') moveGroup(d.x, d.y, d.z); else movePoint(sel, d.x, d.y, d.z); }
    }, true);
    function panBy(dx, dy) {   // screen pixels → the view's target moves with the drag (the model follows the pen or finger)
        const r = area(), [ri, u] = camAxes(), k = (2 * dist * Math.tan(camera.fov * Math.PI / 360)) / r.height;
        target.addScaledVector(ri, -dx * k).addScaledVector(u, dy * k);
    }
    // the group: moved together (each point once — its mirror follows it), taken by a box, shown in magenta
    const boxEl = make('div', '', document.body); boxEl.style.cssText = 'position:fixed;border:1.5px dashed #ff70ff;background:#ff70ff18;pointer-events:none;display:none;z-index:7';
    function showBox(x0, y0, x1, y1) { Object.assign(boxEl.style, { display: 'block', left: `${Math.min(x0, x1)}px`, top: `${Math.min(y0, y1)}px`, width: `${Math.abs(x1 - x0)}px`, height: `${Math.abs(y1 - y0)}px` }); }
    function moveGroup(dx, dy, dz) {
        const done = new Set();
        for (const i of groupSel) { if (done.has(i)) continue; movePoint(i, dx, dy, dz, true); done.add(i); if (mirrorOf[i] >= 0) done.add(mirrorOf[i]); }
        geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); placeDots(); describe();
    }
    function endGroupDrag(e) {
        if (drag?.kind === 'gpoint' && !drag.live && drag.had) { groupSel.delete(drag.i); placeDots(); describe(); }   // (a tap on a grouped point: out of the group)
        if (drag?.kind === 'box') {
            boxEl.style.display = 'none';
            const x0 = Math.min(drag.x0, e.clientX), x1 = Math.max(drag.x0, e.clientX), y0 = Math.min(drag.y0, e.clientY), y1 = Math.max(drag.y0, e.clientY);
            if (x1 - x0 < 6 && y1 - y0 < 6) groupSel.clear();   // (a tap on nothing: the group let go)
            else { const r = area(), p = geo.attributes.position, v = new THREE.Vector3(); for (const i of dotIds) { v.set(p.getX(i), p.getY(i), p.getZ(i)).project(camera); const sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height; if (v.z < 1 && sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) groupSel.add(i); } }
            info.textContent = groupSel.size ? `Group: ${groupSel.size} points — drag any of them to move them all (Esc lets go).` : 'Group cleared.';
            placeDots();
        }
    }
    const lift = e => {
        if (on && paintStroke) { if (paintStroke.size) { undo.push({ paint: [...paintStroke] }); redo.length = 0; } paintStroke = null; }
        if (on) endGroupDrag(e);
        if (on && drag?.kind === 'tap' && e.type === 'pointerup') edgeTap({ clientX: drag.x0, clientY: drag.y0, pointerType: drag.pt });
        if (e.pointerType === 'pen') penDown = false;
        touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
        if (on) { e.stopImmediatePropagation(); drag = null; }
    };
    canvas.addEventListener('pointerup', lift, true); canvas.addEventListener('pointercancel', lift, true);
    canvas.addEventListener('pointerleave', () => { if (hover >= 0 && dots) { hover = -1; placeDots(); } });
    canvas.addEventListener('wheel', e => { if (!on) return; e.preventDefault(); dist = Math.max(0.15, Math.min(MAX_DIST, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
    addEventListener('keydown', e => {
        if (!on || e.target.closest?.('input, select, textarea')) return;
        if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyY' || (e.code === 'KeyZ' && e.shiftKey))) { e.preventDefault(); doRedo(); return; }
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); doUndo(); return; }
        if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey && !e.altKey) { setCompare({ off: 'beside', beside: 'over', over: 'off' }[cmpMode]); return; }
        if (e.code === 'Escape' && addFrom >= 0) { addFrom = -1; placeDots(); info.textContent = 'Add cancelled.'; return; }
        if (e.code === 'Escape' && fuseFrom >= 0) { fuseFrom = -1; placeDots(); info.textContent = 'Fuse cancelled.'; return; }
        if (e.code === 'Escape' && edgeFrom >= 0) { edgeFrom = -1; placeDots(); info.textContent = 'Turn cancelled.'; return; }
        if (e.code === 'Escape' && groupSel.size) { groupSel.clear(); placeDots(); info.textContent = 'Group cleared.'; return; }
        const key = { KeyV: 'move', KeyA: 'add', KeyX: 'remove', KeyF: 'fuse', KeyB: 'paint', KeyE: 'edge', KeyT: 'facing', KeyG: 'group', KeyO: 'orbit', KeyP: 'pan' }[e.code]; if (key && !e.ctrlKey && !e.metaKey) { setTool(key); return; }
        if (sel < 0 || !/^Arrow/.test(e.code)) return;
        e.preventDefault();
        nudge(e.shiftKey ? (e.code === 'ArrowUp' ? 'in' : e.code === 'ArrowDown' ? 'out' : null) : e.code, e.altKey);
    });
    function nudge(code, fineStep) {
        if (sel < 0 || !code) { if (sel < 0) info.textContent = 'Select a point first.'; return; }
        const step = fineStep ? 0.0005 : 0.002, [right, up, fwd] = camAxes(), d = new THREE.Vector3();
        if (code === 'in') d.copy(fwd).multiplyScalar(-step); else if (code === 'out') d.copy(fwd).multiplyScalar(step);
        else if (code === 'ArrowLeft') d.copy(right).multiplyScalar(-step); else if (code === 'ArrowRight') d.copy(right).multiplyScalar(step);
        else if (code === 'ArrowUp') d.copy(up).multiplyScalar(step); else if (code === 'ArrowDown') d.copy(up).multiplyScalar(-step);
        snapshot(); movePoint(sel, d.x, d.y, d.z);
    }

    function show() { on = true; group.visible = true; setTool(prefs.tool); showLive(); labelPad(); for (const f of Object.values(toggles)) f(); hairBtn.classList.toggle('on', hairOn); sheetBtn.classList.toggle('on', refMode === 'sheet'); layout(); onEnter?.(); describe(); }
    function exit() { framed = null; camera.up.set(0, 1, 0); on = false; lens = null; if (camera.view?.enabled) camera.clearViewOffset(); group.visible = false; layout(); onExit?.(); }
    return {
        enter: (s, l, keepView = false) => { if (l) layer = l; load(s ?? who, keepView); }, exit, get on() { return on; }, get unsaved() { return sessionMoves(); }, get showCompare() { return cmpMode === 'beside'; }, get ghostCompare() { return cmpMode === 'over'; }, setCompare, group,
        frame() {
            if (!on) return; drawRef(); refitIfMoved(); drawLive(); const dk = dist * Math.max(1, 0.8 / camera.aspect);   // (a tall narrow screen: further back, so the region fits across)
            // (2026-12-09, the user: "make it possible to fully turn 360 degrees what I edit") the view turned by a yaw then a
            // pitch as one rotation — no pole to stop at: over the top and under, a sword seen point down
            orbitQ.setFromEuler(orbitE.set(-pitch, yaw, 0, 'YXZ')); camera.quaternion.copy(orbitQ); camera.up.set(0, 1, 0).applyQuaternion(orbitQ);
            camera.position.copy(target).add(orbitV.set(0, 0, dk).applyQuaternion(orbitQ));
            if (lens) { const r = area(); camera.setViewOffset(r.width, r.height, -lens.x, -lens.y, r.width, r.height); } else if (camera.view?.enabled) camera.clearViewOffset();
        },
        state: () => ({ who, sex, layer, sel, region, tool: prefs.tool, points: T?.keys.length ?? 0 }), _grip: (h, x, y, z) => { moveGrip(h, new THREE.Vector3(x, y, z)); return Object.fromEntries(Object.entries(grips).map(([k, G]) => [k, G.off])); }, _move: (i, dx, dy, dz) => { sel = i; snapshot(); movePoint(i, dx, dy, dz); }, _mirror: () => ({ mirrorOf, keys: T?.keys ?? [], t: (T?.keys ?? []).map(k => bodyMesh?.userData.points?.get(k)?.t ?? '') }), _save: save, _saveAs: saveTo, _topo: topoOp, _neighbours: i => neighbours(i), _pad: padAct, _target: () => target.toArray(), _paintAround: (i, hex) => { const I = geo.index.array; let n = 0; for (let f = 0; f < I.length / 3; f++) { const ids = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]]; if (!ids.includes(i)) continue; const k = keyOfFace(ids); if (k) { paintEdits[k] = hex; n++; } } drawPaint(); describe(); return n; },
    };
}
