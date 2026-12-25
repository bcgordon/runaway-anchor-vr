import * as THREE from 'three';
import { K, V, W, G, BR } from './kit.js';
import { nookTools } from './nookkit.js';
import { SHEETS } from '../shelving.js';
import { moods } from '../moods.js';
import { bed } from '../lie.js';

// The Berth: a hidden reading nook. A box bed in the end of a barrel, with one big round window.
// It lies behind the left speaker in the listening room (pit.js), which is a door. Anything marked `shut:` is only there while you are inside, so it is out of the way when you look in from the other room.

// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- berth <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .16, pool: .4, sea: .5, rays: .4 },
  sunrays: { lamps: .3, sea: 3, rays: 1.6, dim: [1, 1, 1] },
  late: { lamps: .08, pool: .28, sea: 1, rays: .45 },
  last: { lamps: .03, pool: .36, sea: .03 }, // pool: the reading lamp, and the little lights round the arch
  blue: { lamps: .3, pool: .24, sea: .75, rays: .4, fill: [.014, .02, .042] },
});
const READ = 4.5; // how bright the reading lamp is when it is on, the same in every lighting
export function berth(mood = 'whiskey') {
  const power = MOODS[mood], t = nookTools(power), { b, kit, RB, L, on, mat } = t, water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1)), R = 1.5, CY = 1.02, Z0 = -2.15, Z1 = 1.75, BED = .52, FRONT = -.42, pale = 0xb98350, HOLE = 1.0, WY = 1.36;
  // the barrel, plank by plank
  const n = 34; for (let i = 0; i < n; i++) { const a = -.72 + (i + .5) / n * (Math.PI + 1.44), w = R * (Math.PI + 1.44) / n; b.add(new THREE.BoxGeometry(.05, w - .006, Z1 - Z0, 1, 1, 26), i % 3 ? 0x8a5a36 : 0x7d4f2e, { ...W, grain: 'z', at: [Math.cos(a) * (R + .025), CY + Math.sin(a) * (R + .025), (Z0 + Z1) / 2, 0, 0, a] }); }
  b.add(new THREE.CylinderGeometry(R + .06, R + .06, Z1 - Z0, 40, 1, true).rotateX(Math.PI / 2).translate(0, CY, (Z0 + Z1) / 2), 0x20140c, { mat: 'leaf' });
  b.span(-1.2, -.1, FRONT, 1.2, 0, Z1, 0x7a5338, { mat: 'floor', step: .06, grain: 'z' }); b.add(new THREE.RingGeometry(.02, R + .05, 48, 9).rotateY(Math.PI), 0x5f3b26, { mat: 'shut:wood', at: [0, CY, Z1] });
  // the way out: the back of the speaker you came through
  { const p = on(mat(0, 0, Z1 - .02, 0, Math.PI)), w = .6, h = 1.42, X = (m) => ({ mat: `shut:${m}` }); p(new THREE.BoxGeometry(w, h, .03, 12, 28, 1), [0, h / 2 + .02, .015], K.walnut, { ...X('wood'), grain: 'y' }); for (const s of [-1, 1]) p(RB(.06, h + .08, .07, .012), [s * (w / 2 + .03), h / 2 + .02, .03], K.mid, { ...X('wood'), grain: 'y' }); p(RB(w + .18, .07, .08, .012), [0, h + .055, .03], K.mid, X('gloss'));
    for (const [yy, r] of [[.33, .38], [.68, .25], [.87, .1]]) { const c = w * r; p(new THREE.CylinderGeometry(c * .45, c, .07, 28, 2).rotateX(Math.PI / 2), [0, h * yy + .02, .065], 0x3a3f42, X('metal')); p(new THREE.CylinderGeometry(c * .55, c * .55, .05, 26).rotateX(Math.PI / 2), [0, h * yy + .02, .12], 0x26231f, X('plain')); p(new THREE.CylinderGeometry(c * .3, c * .3, .02, 22).rotateX(Math.PI / 2), [0, h * yy + .02, .15], K.brass, X('brass')); } p(new THREE.TorusGeometry(.045, .009, 8, 24), [.23, .74, .05], K.brass, X('brass')); }
  // the end wall and its window
  { const s = new THREE.RingGeometry(HOLE, 1.9, 64, 12); b.add(s, 0x8a5a36, { ...W, at: [0, WY, Z0 + .01] }); b.lathe([[HOLE, 0], [HOLE, -.22]], 64, 0x6b4128, { ...W, at: new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, WY, Z0 + .01) });
    b.add(new THREE.TorusGeometry(HOLE + .03, .075, 14, 80), K.brass, { ...BR, at: [0, WY, Z0 + .03] }); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * 6.283; b.add(new THREE.SphereGeometry(.024, 8, 6), 0xf0c46a, { ...BR, at: [Math.cos(a) * (HOLE + .03), WY + Math.sin(a) * (HOLE + .03), Z0 + .105] }); } for (const r of [0, Math.PI / 2]) b.add(new THREE.CylinderGeometry(.016, .016, HOLE * 2, 8, 12), K.brass, { ...BR, at: [0, WY, Z0 - .05, 0, 0, r] }); }
  // brass hoops
  for (const z of [Z0 + .16, 1.62]) b.add(new THREE.TorusGeometry(R - .02, .045, 8, 60, Math.PI + 1.2).rotateZ(-.6), K.brass, { ...BR, at: [0, CY, z] });
  // the arch you climb in through
  { const r0 = 1.17, a0 = -.45; const g = new THREE.RingGeometry(r0, R + .03, 60, 5, a0, Math.PI - a0 * 2); b.add(g, 0x6b4128, { ...G, at: [0, CY, FRONT + .05] }); b.add(new THREE.TorusGeometry(r0, .028, 10, 70, Math.PI - a0 * 2).rotateZ(a0), K.brass, { ...BR, at: [0, CY, FRONT + .06] }); }
  // the platform: drawers under the mattress
  b.span(-1.36, 0, Z0, 1.36, BED - .06, FRONT, 0x6b4128, { ...W, step: .12 }); b.span(-1.24, BED - .07, FRONT - .02, 1.24, BED - .02, FRONT + .07, 0x9a6237, G);
  for (const s of [-1, 1]) { t.soft(s * .57, .235, FRONT + .015, 1.02, .34, .05, .012, 0x7d4f2e, W); for (const x of [-.22, .22]) { b.add(new THREE.TorusGeometry(.035, .008, 7, 18, Math.PI).rotateZ(Math.PI), K.brass, { ...BR, at: [s * .57 + x, .25, FRONT + .05] }); } }
  t.soft(0, .06, FRONT + .3, .8, .12, .3, .02, 0x7d4f2e, G); // a step
  // mattress and covers
  b.span(-1.3, BED - .03, Z0 + .04, 1.3, BED + .14, FRONT - .02, 0xe6d6b4, { mat: 'velvet', step: .07 });
  { const x0 = -1.24, x1 = 1.24, z0 = -1.86, z1 = -1.86 + (FRONT + .03 + 1.86) / .9, nx = 60, nz = 44, pos = [], uv = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, x = x0 + (x1 - x0) * u, fold = Math.max(0, v - .9) / .1, z = z0 + (z1 - z0) * Math.min(v, .9) - .0, puff = .016 * Math.abs(Math.sin(u * Math.PI * 9)) * Math.abs(Math.sin(v * Math.PI * 4.5)) + .012 * Math.sin(u * 5 + v * 4); pos.push(x + Math.sin(v * 9) * .01, BED + .155 + puff - fold * .17 + (v < .08 ? .02 : 0), z + fold * .02); uv.push(u, v); if (i && j) { const q = j * (nx + 1) + i, w = q - nx - 1; idx.push(w - 1, q - 1, w, w, q - 1, q); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); b.add(g, 0xffffff, { mat: 'quilt', ownUV: true }); }
  const P = on(mat(0, 0, 0)), left = on(mat(-1.1, 0, -1.28, 0, Math.PI / 2)), right = on(mat(1.1, 0, -1.28, 0, -Math.PI / 2));
  t.pillow(left, .42, BED + .37, .06, .56, .46, 0xb23a26, [-.3, 0, .05], .2); t.pillow(left, -.1, BED + .36, .05, .52, .44, 0xd9a441, [-.3, 0, -.06], .2); t.pillow(left, .22, BED + .29, .25, .4, .32, 0xf2e6cc, [-.42, .1, .1], .15); t.pillow(right, -.5, BED + .33, .05, .46, .4, 0x2f6a72, [-.3, 0, .08], .18);
  t.open(.22, BED + .185, -.98, .35, 1.25); t.stack(P, .86, BED + .165, -.78, 3);
  // shelves: two over the pillows on each side, and full bookcases either side of the way in. At eye level those hold cases: films on one side, tapes and CDs on the other
  const CASES = { '1 1.36 left': 'film', '1 1.36 right': 'film', '1 1.04 left': 'film', '-1 1.36 left': 'tape', '-1 1.36 right': 'cd' }, stood = { film: 0, tape: 0, cd: 0 }, runs = {};
  for (const s of [-1, 1]) { const at = (z0, x) => on(mat(s * x, 0, z0, 0, -s * Math.PI / 2)), bed = at(-1.25, 1.33), hall = at(.66, 1.27);
    for (const [y, d, x] of [[1.17, .17, 1.32], [1.49, .16, 1.27]]) { if (s < 0 && y < 1.3) continue; const p = at(-1.25, x); p(new THREE.BoxGeometry(1.54, .025, d + .06, 20, 1, 2), [0, y, .02], 0x9a6237, G); t.row(p, -.74, .74, y + .0125, .285, { z: .02, d: .14 }); p(new THREE.CylinderGeometry(.006, .006, 1.52, 8, 12).rotateZ(Math.PI / 2), [0, y + .07, .125], K.brass, BR); }
    const ys = [.06, .4, .72, 1.04, 1.36]; for (const y of [...ys, 1.68]) hall(new THREE.BoxGeometry(1.96, .028, .24, 24, 1, 2), [0, y, .03], 0x9a6237, G); for (const x of [-.97, 0, .97]) hall(new THREE.BoxGeometry(.03, 1.68, .24, 1, 16, 2), [x, .85, .03], 0x7d4f2e, { ...W, grain: 'y' }); hall(new THREE.BoxGeometry(1.96, 1.7, .02, 14, 14, 1), [0, .85, -.09], 0x4a2e1e, W); for (const y of [...ys].reverse()) for (const [a, c] of [[-.95, -.02], [.02, .95]]) { const what = CASES[`${s} ${y} ${a < 0 ? 'left' : 'right'}`]; if (!what) { t.row(hall, a, c, y + .014, .3, { z: .06, d: .15 }); continue; } const [first, room] = SHEETS.cases[what]; const run = runs[what] = (runs[what] ?? -1) + 1; for (const f of t.cases(hall, a, c, y + .014, what, room - stood[what], { z: .06 })) { f.run = run; t.title(f, first + stood[what]++); } }
    for (const y of ys.slice(1).concat(1.68)) hall(new THREE.BoxGeometry(1.9, .008, .012, 16, 1, 1), [0, y - .018, .13], 0xffcf90, { emit: .75 }); for (const z of [-.6, 0, .6]) b.lamp(s * 1.02, 1.5, .66 + z, 0xffb866, .22, { spread: .1 }); hall(new THREE.BoxGeometry(1.98, .03, .3, 24, 1, 3), [0, 1.7, .03], 0xb27a47, G); t.row(hall, -.9, .3, 1.716, .24, { z: .04, d: .15, flat: .2 }); }
  // curtains, drawn back
  for (const s of [-1, 1]) { t.curtain(P, s * 1.2, s * .8, BED + .165, 1.9, FRONT + .0, 0xb8862f, 5, .5); }
  // a lamp to read by, a lantern over the way in, a row of little lights round the arch
  // The first can be switched on and off, whatever the lighting. Each way has light of its own (`plans`), so after a change here also run `npm run bake -- berth <mood> lamp`.
  { const p = on(mat(-1.4, 0, -1.12, 0, Math.PI / 2)), a = [.1, 1.26, .31]; t.reader(p, 0, 1.16, 0, 1, 0); p(new THREE.CylinderGeometry(.0018, .0018, .15, 5), [a[0] + .045, a[1] - .15, a[2] + .035], K.brass, BR); p(new THREE.SphereGeometry(.009, 10, 8), [a[0] + .045, a[1] - .23, a[2] + .035], K.brass, BR); // with a pull chain
    b.lamp(-1.06, 1.12, -1.22, 0xffc27a, 1.1, { spread: .1, pool: true }); // the little light that is always there
    b.within('dark', () => t.bulb(p, a, 0)); b.within('lamp', () => { t.bulb(p, a, 2); b.lamp(-1.04, 1.16, -1.22, 0xffd298, READ, { spread: .07, on: true }); }); }
  for (let i = 0; i < 25; i++) { const a = -.1 + (i + .5) / 25 * (Math.PI + .2), y = CY + Math.sin(a) * 1.1 - .03 * (i % 2), x = Math.cos(a) * 1.1; b.add(new THREE.SphereGeometry(.016, 10, 8), 0xffd28a, { emit: 2, pool: true, at: [x, y, FRONT - .06] }); if (i % 4 === 2) b.lamp(x * .9, y - .05, FRONT - .12, 0xffbe74, .24, { spread: .1 }); }
  t.lantern(0, 2.08, .75, 2.5, 1.5);
  // on the floor
  t.rug(0, .74, 1.15, 1.5, .012); t.stack(P, -.66, 0, .1, 6, 1.15); t.mug(P, -.66, .29, .1, 0x2f6a72); t.stack(P, .78, 0, .3, 3, 1.1);
  { const p = kit(.3, 0, .24, .25); for (const s of [-1, 1]) { p(new THREE.SphereGeometry(.05, 16, 10).scale(1, .75, 1.35), [s * .065, .035, -.05], 0xb23a26, { mat: 'velvet' }); p(RB(.09, .02, .25, .009), [s * .065, .011, .03], 0x5a2a1c); } } // slippers
  // the lights: a brass dial beside the way out
  const dial = { p: [.7, 1.34, Z1 - .058], ry: Math.PI, tip: 0, r: .125 }; b.add(new THREE.CylinderGeometry(dial.r + .022, dial.r + .03, .05, 44).rotateX(Math.PI / 2), K.brass, { mat: 'shut:brass', at: [dial.p[0], dial.p[1], Z1 - .035] });
  b.block(-1.3, 0, Z0, 1.3, BED + .12, FRONT, false); for (const s of [-1, 1]) b.block(s > 0 ? 1.12 : -1.4, 0, -.34, s > 0 ? 1.4 : -1.12, 1.7, Z1);
  const lie = bed(BED + .15, 0, [[-.6, -1.3, [-1.25, .7, -1.94, -.84, 1, -.92]], [.68, -1.5, [.84, .7, -2.02, 1.2, 1, -1.5]]]); // the pillows on the left stop short of the lamp over them
  const seats = [{ lie, x: -.62, z: -1.18, y: BED + .15, face: -1.02, wide: true, look: -.16, bed: { x: .9, z: [-1.8, -.6], edge: [1.2, Z0 + .12, FRONT + .08], boxes: [[-1.28, 0, Z0, 1.28, BED + .17, FRONT + .08], [-1.2, .6, -1.9, -.86, 1.12, -.5], [.86, .6, -1.9, 1.2, 1.08, -.5]] } }]; // up against the pillows, with the window beside you. The whole bed will do, though: `bed` is how far out you can sit, where the bed ends, and what you can point at
  return { ...t, plans: ['dark', 'lamp'], lamp: { p: [-1.2, 1.2, -1.2], size: [.42, .42, .32] }, seats, dial, moods: MOODS, deep: power.deep, parts: { shut: { p: [0, 0, 0] } }, ground: (x, z) => Math.abs(x) < .9 && z > -.1 && z < Z1 - .2 ? 0 : null, size: 1.8, fill: power.fill || [.024, .024, .026], exposure: 1.75, shine: { min: [-1.4, 0, Z0], max: [1.4, 2.5, Z1], eye: [0, 1.3, .3], amount: .8 }, sky: { low: water([.1, .34, .36]), high: water([.3, .62, .6]), sea: water([.03, .12, .14]) }, sun: { dir: V(.25, .62, -1).normalize().toArray(), color: water([.7, 1.05, .95]), soft: .06 },
    aquarium: { p: [0, 1.2, 0], r: 7, dir: V(.2, .9, -.6).normalize().toArray(), shafts: [] }, doors: [{ to: 'pit', at: 'berth', name: 'Back to the listening room', box: [-.36, 0, 1.52, .36, 1.5, Z1] }], spots: { start: [0, 1.25, 0] } };
}
