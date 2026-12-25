import * as THREE from 'three';
import { K, V, W, G, BR } from './kit.js';
import { nookTools } from './nookkit.js';
import { SHEETS } from '../shelving.js';
import { moods } from '../moods.js';
import { SECRET } from '../layout.js';

// The Book Well: a hidden reading nook. A round tower of books with one chair at the bottom and the sea at the top.
// It stands behind the bar's back wall (layout.js), and the little porthole there opens it. Anything marked `shut:` is only there while you are inside, so it is out of the way when you look in from the bar.

// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- well <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .16, pool: .4, sea: .5, rays: .4 },
  sunrays: { lamps: .32, sea: 2.6, rays: 1.8, dim: [1, 1, 1] },
  late: { lamps: .08, pool: .3, sea: .9, rays: .5 },
  last: { lamps: .03, pool: .45, sea: .02 }, // pool: the lamp over the chair
  blue: { lamps: .34, pool: .36, sea: .7, rays: .4, fill: [.014, .02, .042] },
});
export function well(mood = 'whiskey') {
  const power = MOODS[mood], t = nookTools(power), { b, kit, RB, L, on, mat } = t, water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1)), R = 1.72, H = 7.2, TAU = Math.PI * 2, BAYS = 12, step = .345, shelves = 19, y0 = .14, circle = (a, r, y = 0) => V(Math.sin(a) * r, y, Math.cos(a) * r);
  b.add(new THREE.CircleGeometry(R + .2, 64).rotateX(-Math.PI / 2), 0x4a2e1e, W); b.add(new THREE.RingGeometry(.02, R, 72, 26).rotateX(-Math.PI / 2), 0x7a5338, { mat: 'floor', at: [0, .004, 0] });
  { const r = R + .24, D = .27; b.lathe([[r, H], [r, H * .8], [r, H * .55], [r, 2.12]], 72, 0x3b2417, W); b.lathe([[r, 2.12], [r, 1], [r, 0]], 72, 0x3b2417, { ...W, from: D, sweep: TAU - D * 2 }); }
  // bays of shelves all the way round. The one behind you is the door. The three shelves at eye level (EYE) hold the visitor's own books, bay by bay, starting to the left of the door as you come in. Not the few behind the dial and the clock
  const EYE = [5, 4, 3], own = [];
  for (let k = 0; k < BAYS; k++) { const a = k / BAYS * TAU, door = k === 0, w = 2 * R * Math.tan(Math.PI / BAYS), c = circle(a, R), p = on(mat(c.x, 0, c.z, 0, a + Math.PI));
    const e = circle(a + Math.PI / BAYS, R / Math.cos(Math.PI / BAYS)), q = on(mat(e.x, 0, e.z, 0, a + Math.PI / BAYS + Math.PI)); q(new THREE.BoxGeometry(.05, H, .05, 1, 60, 1), [0, H / 2, .012], 0x8a5a36, { ...W, grain: 'y' }); q(new THREE.BoxGeometry(.03, H, .24, 1, 30, 2), [0, H / 2, -.12], 0x5a3420, { ...W, grain: 'y' });
    for (let i = 0; i <= shelves; i++) { const y = y0 + i * step; if (door && y < 2.1) continue; p(new THREE.BoxGeometry(w, .026, .25, 7, 1, 2), [0, y - .013, -.1], 0x9a6237, G); if (i < shelves) { const books = t.row(p, -w / 2 + .03, w / 2 - .03, y, step - .035, { z: -.085, d: .15, flat: i < 5 ? .09 : .03 }); for (const f of books) f.high = y > 2.1; if (EYE.includes(i)) (own[(BAYS - k) * 3 + EYE.indexOf(i)] = books.filter((f) => !((k === 1 || k === BAYS - 1) && i === 3 && Math.abs(f.x) < .26))).forEach((f) => { f.eye = [BAYS - k, [4, 3, 5].indexOf(i)]; }); } if (i && i % 1 === 0) p(new THREE.BoxGeometry(w - .08, .007, .01, 5, 1, 1), [0, y - .031, -.005], 0xffcf90, { emit: i < 8 ? .8 : .45 }); }
    if (!door) p(new THREE.BoxGeometry(w, y0 - .02, .06, 5, 1, 1), [0, (y0 - .02) / 2, .0], 0x5a3420, W); for (const y of [.95, 2.3, 4.0, 5.7]) { const l = circle(a, R - .16, y); b.lamp(l.x, l.y, l.z, 0xffb866, y < 3 ? .17 : .11, { spread: .1 }); } }
  own.flat().slice(0, SHEETS.books.own).forEach(t.title);
  // the way out: the back of the door you came through, with its wheel
  { const p = on(mat(0, 0, R + .08, 0, Math.PI)), X = (m) => ({ mat: `shut:${m}` }); for (let i = 0; i < 6; i++) p(RB(.158, 2.06, .05, .008, 1), [-.4 + i * .16, 1.035, 0], i % 2 ? 0x7d4f2e : 0x86563a, { ...X('wood'), grain: 'y' }); for (const y of [.32, 1.0]) p(RB(.94, .1, .03, .01, 1), [0, y, .035], 0x5a3420, X('wood'));
    p(new THREE.TorusGeometry(.2, .032, 10, 44), [0, 1.52, .045], K.brass, X('brass')); p(new THREE.CircleGeometry(.19, 36), [0, 1.52, .032], 0xffc27a, { ...X('plain'), emit: .9 }); for (let i = 0; i < 4; i++) p(new THREE.CylinderGeometry(.011, .011, .4, 8).rotateZ(i * Math.PI / 4), [0, 1.52, .055], K.brass, X('brass')); p(new THREE.SphereGeometry(.035, 14, 10), [0, 1.52, .065], K.brass, X('brass')); }
  b.lamp(0, 2.0, R + .75, 0xffb866, .9, { spread: .1 }); // for the side you see from the passage
  // brass rails for the ladder, one for each floor's worth
  for (const y of [2.18, 4.6]) b.add(new THREE.TorusGeometry(R - .035, .017, 9, 90).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, y, 0] });
  { const a = Math.PI * .72, foot = circle(a, R - .52, .02), top = circle(a, R - .05, 2.34), side = V(Math.cos(a), 0, -Math.sin(a)); for (const s of [-1, 1]) { const o = side.clone().multiplyScalar(s * .19); t.tube([foot.clone().add(o), foot.clone().lerp(top, .5).add(o), top.clone().add(o)], .022, 0xb27a47, G, 14, 8); b.add(new THREE.SphereGeometry(.034, 14, 10), K.brass, { ...BR, at: foot.clone().add(o).setY(.034).toArray() }); b.add(new THREE.TorusGeometry(.04, .011, 7, 18), K.brass, { ...BR, at: [...top.clone().add(o).setY(2.2).toArray(), 0, a, 0] }); } for (let i = 1; i < 8; i++) { const c = foot.clone().lerp(top, i / 8); t.tube([c.clone().addScaledVector(side, -.19), c, c.clone().addScaledVector(side, .19)], .016, 0xb27a47, G, 4, 8); } }
  // the skylight
  b.add(new THREE.RingGeometry(1.05, R + .3, 72, 6).rotateX(Math.PI / 2), 0x24504a, { at: [0, H, 0] }); b.add(new THREE.TorusGeometry(1.07, .07, 12, 72).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, H, 0] }); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(.018, .018, 2.1, 8, 10).rotateZ(Math.PI / 2).rotateY(i * Math.PI / 4), K.brass, { ...BR, at: [0, H + .02, 0] });
  b.add(new THREE.CircleGeometry(1.05, 40).rotateX(Math.PI / 2), 0x8fe4e0, { mat: 'ghost', emit: 1.5, at: [0, H + .14, 0] }); b.lamp(0, H - .5, 0, 0xa8f0ea, 7, { spread: .7, sea: true }); b.lamp(0, 5.2, 0, 0xa8f0ea, 5.5, { spread: .5, down: 1, sea: true });
  // the chair, high backed, with wings
  { const p = kit(-.16, 0, -.62, .2), c = 0x2f5d4c, c2 = 0x37705a, v = { mat: 'velvet' }, side = (s) => { const q = new THREE.Shape(); q.moveTo(-.33, 0); q.lineTo(.26, 0); q.quadraticCurveTo(.3, .22, .24, .26); q.lineTo(-.02, .28); q.quadraticCurveTo(-.06, .5, -.12, .72); q.quadraticCurveTo(-.24, .8, -.4, .74); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: .09, bevelEnabled: true, bevelSize: .03, bevelThickness: .035, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -.045).rotateY(-Math.PI / 2).translate(s * .345, .3, 0); };
    p(RB(.64, .2, .62, .06, 3), [0, .32, 0], c, v); p(RB(.56, .15, .56, .065, 4), [0, .475, .04], c2, v); const back = new RoundedBack(); p(back, [0, .72, -.27], c, v, [-.15, 0, 0]); for (const s of [-1, 1]) p(side(s), [0, 0, 0], c, v); for (const x of [-.15, 0, .15]) for (const y of [.72, .9, 1.06]) p(new THREE.SphereGeometry(.014, 9, 7), [x, y, -.185 - (y - .72) * .15], c, v);
    for (const x of [-1, 1]) for (const z of [-1, 1]) p(L([[.03, .23], [.022, .12], [.026, .04], [.014, 0]], 14), [x * .29, 0, z * .24], 0x4a2a18, G); t.pillow(on(mat(-.16, 0, -.62, 0, .2)), .02, .72, -.06, .42, .34, 0xc8783a, [-.3, 0, .1], .15);
    const q = kit(.06, 0, .3, .2); q(RB(.5, .17, .36, .07, 4), [0, .32, 0], c2, v); q(RB(.46, .08, .32, .02), [0, .22, 0], c, v); for (const x of [-1, 1]) for (const z of [-1, 1]) q(L([[.024, .19], [.018, .1], [.022, .04], [.012, 0]], 12), [x * .19, 0, z * .13], 0x4a2a18, G);
    // a throw over one arm
    { const w = 14, h = 26, pos = [], uv = [], idx = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const s = j / h * 1.15 - .5, x = Math.abs(s) < .075 ? s : Math.sign(s) * (.075 + (Math.abs(s) - .075) * .16), y = .655 - Math.max(0, Math.abs(s) - .075) * .97 + .012 * Math.cos(s * 9), z = -.12 + i / w * .3 + Math.sin(s * 6) * .012; pos.push(-.36 + x, y + Math.sin(i * 1.2) * .003, z); uv.push(i / w, j / h * 2); if (i && j) { const q = j * (w + 1) + i, a = q - w - 1; idx.push(a - 1, a, q, a - 1, q, q - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); p(g, [0, 0, 0], 0xffffff, { mat: 'quilt', ownUV: true }); } }
  // the lamp that leans over it, and the little table
  { const x = -1.02, z = -.72; b.lathe([[.15, 0], [.15, .025], [.03, .05], [.014, .08], [.014, 1.35]], 24, K.brass, { ...BR, at: [x, 0, z] }); t.tube([V(x, 1.34, z), V(x + .02, 1.62, z), V(x + .24, 1.76, z + .06), V(x + .44, 1.62, z + .1)], .012, K.brass, BR, 26, 8); const sx = x + .44, sz = z + .1; b.lathe([[.17, 1.4], [.15, 1.47], [.06, 1.58], [.03, 1.62], [0, 1.625]], 32, 0x24504a, { at: [sx, 0, sz] }); b.lathe([[.166, 1.402], [.145, 1.465], [.05, 1.57], [0, 1.575]].reverse(), 32, 0xffe0ac, { emit: 1.4, pool: true, at: [sx, 0, sz] }); b.add(new THREE.TorusGeometry(.17, .008, 8, 40).rotateX(Math.PI / 2), K.brass, { ...BR, at: [sx, 1.4, sz] }); b.lamp(sx, 1.36, sz, 0xffc27a, 2.6, { spread: .14, pool: true }); }
  { const x = .72, z = -.5, y = .56; b.lathe([[0, y], [.23, y], [.24, y - .012], [.23, y - .028], [.03, y - .04], [.024, .1], [.15, .03], [.155, 0]].reverse(), 36, 0x7d4f2e, { ...G, at: [x, 0, z] }); b.add(new THREE.TorusGeometry(.237, .007, 6, 44).rotateX(Math.PI / 2), K.brass, { ...BR, at: [x, y - .01, z] }); const p = on(mat(x, 0, z)); t.stack(p, -.05, y, -.08, 3, .85); t.mug(p, .09, y, .08, K.cream); t.open(x - .09, y + .003, z + .12, .5, .8); }
  { const p = on(mat(0, 0, 0)); t.stack(p, 1.02, 0, .52, 7, 1.2); t.stack(p, .78, 0, .86, 3, 1.15); t.stack(p, -1.12, 0, .32, 5, 1.2); t.stack(p, -.98, 0, .72, 2, 1.1); }
  t.rug(0, 0, 2.3, 2.3, .013);
  // the lights: a brass dial on a plaque across one shelf, beside the door and in sight of the chair
  const da = TAU / BAYS, dy = y0 + 3.5 * step - .013, dc = circle(da, R - .035, dy); on(mat(dc.x, dc.y, dc.z, 0, da + Math.PI))(RB(.4, step - .03, .02, .006, 1), [0, 0, 0], K.walnut, { ...W, grain: 'x' }); const dp = circle(da, R - .105, dy), dial = t.dialWall(dp.x, dp.y, dp.z, da + Math.PI);
  b.block(-.62, 0, -1.02, .28, 1.2, -.22); b.block(-.2, 0, .1, .34, .4, .5); b.block(.5, 0, -.72, .94, .56, -.28); b.block(-1.14, 0, -.84, -.9, 1.6, -.6); // chair, footstool, table, lamp
  const seats = [{ x: -.15, z: -.6, y: .56, face: Math.PI + .2, wide: true, look: .06 }];
  return { ...t, seats, dial, moods: MOODS, deep: power.deep, parts: { shut: { p: [0, 0, 0] } }, ground: (x, z) => Math.hypot(x, z) < 1.4 ? 0 : null, size: 1.8, fill: power.fill || [.022, .024, .026], exposure: 1.8, shine: { eye: [0, 1.4, .3], amount: .8 }, sky: { low: water([.2, .5, .52]), high: water([.6, 1, .92]), sea: water([.05, .16, .19]) }, skylight: { r: 1.06, y: H + .1 }, column: { r0: .95, r1: 1.2, y0: .05, y1: H - .05 }, doors: [],
    // the door, from this side (src/main.js). It swings out into the passage on its left-hand edge, and stays as you left it: open, you see the bar through it
    secret: { to: 'bar', at: 'well', ajar: true, flap: { open: 1.38, ms: 1500, hinge: [.47, R + .08], leaf: [.94, 2.06] }, peek: { p: SECRET.well.map((v) => -v), ry: 0 }, way: { p: [0, 1.04, R + .06], ry: 0, size: [.94, 2.08, .1] }, found: 'The door swings open, and there is the bar.' }, spots: { start: [.1, 1.15, 0] } };
}
class RoundedBack extends THREE.ExtrudeGeometry { constructor() { const s = new THREE.Shape(); s.moveTo(-.29, -.3); s.lineTo(.29, -.3); s.lineTo(.3, .38); s.quadraticCurveTo(.22, .47, .12, .46); s.quadraticCurveTo(0, .55, -.12, .46); s.quadraticCurveTo(-.22, .47, -.3, .38); s.closePath(); super(s, { depth: .07, bevelEnabled: true, bevelSize: .035, bevelThickness: .045, bevelSegments: 4, curveSegments: 14 }); } }
