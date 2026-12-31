import * as THREE from 'three';
import { tools, K, V, W, G, BR } from './kit.js';
import { moods } from '../moods.js';
import { recordPlayer } from '../players.js';
import { ring } from '../lie.js';

// The OYM Room: the Own Your Media Club's listening room (pit.js), made bigger so that twenty people can sit in it. It is the only room of its own app, src/oym/main.js.
// The couch in the pit seats seventeen, and each of the four windows has a cushioned sill for three. There are no crates, no hidden way out and no door: that floor is for people.
// What moves in it (sleeves, needle, reels) is worked by records.js.

// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- oym <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .16, spot: .1, sea: .42, rays: .4 },
  sunrays: { lamps: .5, spot: .3, sea: 1, rays: 1, dim: [.9, .95, .96] },
  late: { lamps: .1, spot: .12, sea: .6, rays: .4 },
  last: { lamps: .18, spot: .02, sea: .03 },
  blue: { lamps: .13, spot: .24, sea: .25, rays: .3, fill: [.014, .017, .034] },
  needle: { name: 'Needle down', face: ['#4a4f5c', '#f6f1e4'], lamps: .07, spot: .85, sea: .05, rays: .1, dim: [.27, .33, .45], water: [.7, .9, 1.5] },
});
export const R = 5; const TAU = Math.PI * 2, SILL = .52, HEAD = 2.74, TOP = 2.86, Z = .38 - R; // Z: the middle of the hi-fi
// Going round the room as angles, with where you come in at 0 and the hi-fi at half way: where the windows are, and where the records hang between them.
const both = (list) => [...list, ...list.map((a) => TAU - a).reverse()]; export const WINDOWS = both([.87, 1.98]); const HALF = .28, COLS = both([.302, .403, .504, 1.257, 1.369, 1.481, 1.593, 2.34, 2.452, 2.564]), ROWS = [2.22, 1.71, 1.2], SLEEVE = .44, HIFI = .44, SEATS = 17, BENCH = [4.36, .47];
const on = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);

export function oym(mood = 'whiskey') {
  const t = tools(), { b, L, kit, RB } = t, seats = [], power = MOODS[mood], shine = .12 + 1.25 * power.lamps, ink = 0x24211f, add = (g, c, o = {}) => b.add(g, c, o);
  b.hue = power.hue; const lamp = (x, y, z, c, p, o) => b.lamp(x, y, z, c, p * power.lamps, o), water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1));
  const arc = (a0, a1, r, y, w, c = K.brass, o = BR) => t.tube(Array.from({ length: 9 }, (_, i) => on(a0 + (a1 - a0) * i / 8, r, y)), w, c, o, Math.max(6, Math.round((a1 - a0) * 26)), 7);
  // a round wall seen from inside, with gaps where hole(angle, height) says so
  const shell = (r, y0, y1, a0, a1, step, c, o, hole) => { const cuts = (lo, hi, s, extra) => [...new Set([...Array.from({ length: Math.ceil((hi - lo) / s) + 1 }, (_, i, n = Math.ceil((hi - lo) / s)) => lo + (hi - lo) * i / n), ...extra.filter((v) => v > lo && v < hi)].map((v) => +v.toFixed(5)))].sort((p, q) => p - q), as = cuts(a0, a1, .07, hole ? WINDOWS.flatMap((w) => [w - HALF, w + HALF]) : []), ys = cuts(y0, y1, step, hole ? [SILL, HEAD] : []), n = ys.length, pos = [], nor = [], idx = [];
    for (const a of as) for (const y of ys) { pos.push(Math.sin(a) * r, y, Math.cos(a) * r); nor.push(-Math.sin(a), 0, -Math.cos(a)); }
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (hole?.((as[i] + as[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)) continue; const p = i * n + j; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); add(g, c, o); };
  const glass = (a, y) => y > SILL && y < HEAD && WINDOWS.some((w) => Math.abs(a - w) < HALF);

  // ---- the room: floor, walls with four tall windows, and a ribbed ceiling with a glass eye
  add(new THREE.RingGeometry(3.05, R + .1, 80, 10).rotateX(-Math.PI / 2), 0x6d4a35, { mat: 'floor' }); add(L([[3.05, -.5], [3.05, 0]].reverse(), 80), K.walnut, W); add(new THREE.CircleGeometry(3.1, 64).rotateX(-Math.PI / 2).translate(0, -.5, 0), 0x34302c); t.rug(0, 0, 4.5, 4.5, -.488);
  shell(R, .4, TOP, 0, TAU, .2, 0x25525c, {}, glass); shell(R - .03, 0, .9, 0, TAU, .23, K.walnut, { ...W, grain: 'y' }, glass);
  add(L([[R, TOP], [4.55, 3.42], [3.6, 3.98], [2.6, 4.28], [1.75, 4.36], [1.75, 4.5]].reverse(), 80), 0x2d626b);
  for (const [r, y, w] of [[R - .02, TOP, .05], [1.77, 4.34, .06]]) add(new THREE.TorusGeometry(r, w, 8, 90).rotateX(Math.PI / 2).translate(0, y, 0), K.brass, BR); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26; t.tube([[R - .03, TOP], [4.5, 3.4], [3.56, 3.95], [2.57, 4.25], [1.77, 4.33]].map(([r, y]) => on(a, r, y)), .03, K.brass, BR, 20); }
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.022, .022, 3.5, 8).rotateZ(Math.PI / 2).rotateY(i * Math.PI / 6).translate(0, 4.37, 0), K.brass, BR);
  { const e = [0, ...WINDOWS.flatMap((w) => [w - HALF, w + HALF]), TAU]; for (let i = 0; i < e.length; i += 2) arc(e[i], e[i + 1], R - .03, .93, .028); }
  for (const w of WINDOWS) { const r = R - .02, a0 = w - HALF, a1 = w + HALF; for (const y of [SILL, HEAD]) arc(a0, a1, r, y, .045); for (const a of [a0, a1]) { t.tube([on(a, r, SILL), on(a, r, 1.5), on(a, r, HEAD)], .045, K.brass, BR, 8, 8); for (const y of [SILL, HEAD]) add(new THREE.SphereGeometry(.062, 12, 10), K.brass, { ...BR, at: on(a, r, y).toArray() }); } for (const a of [w - HALF / 3, w + HALF / 3]) t.tube([on(a, r, SILL), on(a, r, 1.5), on(a, r, HEAD)], .018, K.brass, BR, 8, 7); }
  // daylight from the glass eye, and four small spots round its rim that all point at the record player
  b.lamp(0, 3.6, 0, 0xa8f0ea, 12.5 * Math.min(1, power.sea * 1.3), { spread: 1, down: .5 }); add(new THREE.CircleGeometry(1.75, 40).rotateX(Math.PI / 2), 0x8fe4e0, { mat: 'ghost', emit: 1.6 * power.sea, at: [0, 4.55, 0] });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, p = on(a, 1.66, 4.2), o = { at: [p.x, p.y, p.z, 0, a, 0] }; add(new THREE.CylinderGeometry(.045, .06, .16, 16).rotateX(.34), K.brass, { ...BR, ...o }); add(new THREE.CircleGeometry(.05, 16).rotateX(Math.PI / 2).translate(0, -.083, 0).rotateX(.34), 0xffe2b0, { emit: .3 + power.spot, ...o }); }
  b.lamp(0, 2.7, 0, 0xffcd92, 7 * power.spot, { spread: .12, down: 1 }); b.lamp(0, 1.5, 0, 0xffd39a, 1 * power.spot, { spread: .1 });

  // ---- the records: three rows between the windows, each group under its own brass light
  const slots = []; COLS.forEach((a, i) => { const p = kit(...on(a, R - .035, 0).toArray(), a + Math.PI); ROWS.forEach((y, k) => { const n = i * ROWS.length + k; t.sleeve(p, [0, y, 0], [0, 0, 0], SLEEVE, n); slots.push({ n, a, p: on(a, R - .035, y).toArray(), ry: a + Math.PI, s: SLEEVE }); }); });
  for (const [m, h] of both([.403, 1.425, 2.452]).map((a) => [a, Math.abs(Math.sin(a)) > .98 ? .224 : a > 5 || a < 1 ? .15 : .168])) { for (const y of ROWS) arc(m - h, m + h, R - .045, y - SLEEVE / 2 - .014, .012, K.walnut, G);
    arc(m - h * .8, m + h * .8, R - .2, 2.62, .017); arc(m - h * .77, m + h * .77, R - .2, 2.604, .011, 0xffe0ac, { emit: shine }); for (const s of [-.55, .55]) t.tube([on(m + h * s, R - .01, 2.59), on(m + h * s, R - .09, 2.66), on(m + h * s, R - .2, 2.63)], .008, K.brass, BR, 10, 6); for (const s of [-.5, .5]) { const q = on(m + h * s, R - .36, 2.52); lamp(q.x, q.y, q.z, 0xffcf98, 1, { spread: .15 }); } }

  // ---- the couch in the pit, open towards where you come in, with a glow along its foot. One cushion each
  const f = .4, s = TAU - f * 2, v = { mat: 'velvet' }; add(L([[2.12, -.5], [2.1, -.2], [2.12, -.12], [2.2, -.08], [2.7, -.08], [2.72, .3], [2.8, .38], [3.0, .38], [3.05, .3], [3.05, 0], [3.05, -.5]].reverse(), 80, f, s), K.red, v); for (let i = 0; i < SEATS; i++) { const a0 = f + .015 + i * (s - .03) / SEATS, da = (s - .03) / SEATS - .008; add(L([[2.1, -.1], [2.12, -.03], [2.22, .01], [2.56, .01], [2.62, -.05]].reverse(), 6, a0, da), 0xd04e30, v); add(L([[2.58, 0], [2.5, .12], [2.54, .3], [2.64, .36], [2.74, .3]].reverse(), 6, a0, da), 0xd04e30, v); seats.push({ x: Math.sin(a0 + da / 2) * 2.28, z: Math.cos(a0 + da / 2) * 2.28, y: .02, face: a0 + da / 2, foot: -.5, wide: true }); }
  const ends = (pts, angles, c, o) => { const shape = new THREE.Shape(pts.map(([r, y]) => new THREE.Vector2(r, y))); for (const e of angles) add(new THREE.ExtrudeGeometry(shape, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 3 }).translate(0, 0, -.05).rotateY(e - Math.PI / 2), c, o); };
  ends([[2.1, -.5], [2.08, -.02], [2.2, .02], [2.5, .02], [2.53, .3], [2.62, .37], [3.0, .39], [3.06, .3], [3.06, -.5]], [f, f + s], K.red, v);
  arc(f + .05, f + s - .05, 2.092, -.455, .012, 0xff9a40, { emit: .15 + .75 * power.lamps + .3 * power.spot }); for (let i = 0; i < 16; i++) { const q = on(f + .2 + i * (s - .4) / 15, 1.92, -.27); b.lamp(q.x, q.y, q.z, 0xffa552, .12 * power.lamps + .035 * power.spot, { spread: .08 }); }
  for (let i = 0; i < 2; i++) b.span(-1.1, -.5, 2.65 + i * .2, 1.1, -.33 + i * .17, 3.05, K.walnut, G);
  // ---- a cushioned sill in each window, for three, with the sea at your back
  const [IN, SIT] = BENCH; for (const w of WINDOWS) { const a0 = w - HALF + .03, da = HALF * 2 - .06; add(L([[IN + .03, 0], [IN + .03, .33], [R - .04, .33]].reverse(), 14, a0, da), K.walnut, { ...W, grain: 'y' }); ends([[IN + .05, .02], [IN + .05, SIT - .02], [R - .1, SIT - .02], [R - .1, .02]], [a0, a0 + da], K.walnut, G); arc(a0 + .02, a0 + da - .02, IN + .022, .3, .01);
    for (let i = 0; i < 3; i++) { const p = a0 + .015 + i * (da - .03) / 3, d = (da - .03) / 3 - .006; add(L([[IN, .335], [IN - .02, .4], [IN + .04, SIT], [R - .12, SIT], [R - .06, .42]].reverse(), 6, p, d), 0x2f6a72, v); seats.push({ x: Math.sin(p + d / 2) * (IN + .22), z: Math.cos(p + d / 2) * (IN + .22), y: SIT, face: p + d / 2, foot: 0 }); } }
  // little drink tables, each between two seats
  for (const i of [1, 5, 11, 15]) { const q = on(f + .015 + i * (s - .03) / SEATS, 1.86, 0); b.lathe([[0, .03], [.125, .03], [.135, .022], [.125, .01], [.02, .006], [.014, -.02], [.014, -.46], [.1, -.482], [.105, -.495]].reverse(), 28, K.walnut, { ...G, at: [q.x, 0, q.z] }); add(new THREE.TorusGeometry(.133, .006, 6, 36).rotateX(Math.PI / 2), K.brass, { ...BR, at: [q.x, .02, q.z] }); b.block(q.x - .12, -.5, q.z - .12, q.x + .12, .03, q.z + .12); }

  // ---- the record player on its own drum in the middle. The needle's arm turns, so it is a part of its own.
  const S = 1.45, T = .22; b.lathe([[0, T], [.6, T], [.63, T - .02], [.63, .15], [.56, .12], [.5, -.42], [.56, -.46], [.58, -.5]].reverse(), 56, K.walnut, G); for (const [r, y] of [[.63, .175], [.55, -.44]]) add(new THREE.TorusGeometry(r, .012, 8, 60).rotateX(Math.PI / 2).translate(0, y, 0), K.brass, BR); const player = recordPlayer(t, 'oym', 0, T, 0, 0, S);
  { const p = kit(0, T, -.475); p(RB(.34, .024, .05, .006), [0, .012, 0], K.walnut, G); for (const q of [-1, 1]) p(RB(.34, .034, .012, .004, 1), [0, .035, q * .017], K.walnut, G); } // where the sleeve of what's playing stands
  // the controls, on a brass rail round the drum. They slide round to wherever you are.
  add(new THREE.TorusGeometry(.9, .011, 8, 72).rotateX(Math.PI / 2).translate(0, .06, 0), K.brass, BR); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; t.tube([on(a, .52, .02), on(a, .74, .02), on(a, .9, .06)], .008, K.brass, BR, 8, 6); }
  const screen = { p: [0, .2, 1.12], rx: -.72, w: .62, h: .422 }; { const p = kit(0, 0, 0, 0), o = { mat: 'desk:gloss' }, r = [screen.rx, 0, 0], back = (d) => [0, .2 - Math.sin(.72) * d, 1.12 - Math.cos(.72) * d]; p(RB(screen.w + .04, screen.h + .04, .03, .012), back(.02), K.walnut, o, r); p(RB(screen.w + .012, screen.h + .012, .01, .004, 1), back(.006), K.brass, { mat: 'desk:brass' }, r); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .06, .9), V(0, .05, .98), V(0, .16, 1.09)]), 10, .016, 8), [0, 0, 0], K.brass, { mat: 'desk:brass' }); p(RB(.09, .045, .05, .012), [0, .06, .9], K.brass, { mat: 'desk:brass' }); }

  // ---- the hi-fi, on a wall of walnut slats under the sign
  shell(R - .04, .9, TOP - .04, Math.PI - HIFI, Math.PI + HIFI, .2, 0x3f2718, { ...W, grain: 'y' }); for (let i = 0; i < 31; i++) { const a = Math.PI - HIFI + .01 + i * (HIFI * 2 - .02) / 30; add(new THREE.BoxGeometry(.045, 1.88, .035, 1, 7, 1), K.walnut, { ...W, grain: 'y', at: [...on(a, R - .055, 1.88).toArray(), 0, a, 0] }); }
  { const p = kit(0, 0, Z), M = { mat: 'metal' }, w = 1.06; for (const y of [.13, .585]) p(RB(w * 2, .03, .44, .008, 1), [0, y, 0], K.walnut, G); for (const x of [-w + .015, -.45, .45, w - .015]) p(RB(.03, .43, .42, .006, 1), [x, .357, 0], K.walnut, W); p(new THREE.BoxGeometry(w * 2, .44, .02, 8, 3, 1), [0, .357, -.2], 0x4a2e1e, W); for (const x of [-1, 1]) for (const z of [-1, 1]) p(new THREE.CylinderGeometry(.018, .012, .12, 10), [x * (w - .1), .06, z * .15], K.brass, BR);
    for (const x of [-1, 1]) { p(RB(.555, .41, .02, .006, 1), [x * .747, .357, .2], 0x7b4c30, W); p(new THREE.SphereGeometry(.014, 10, 8), [x * .51, .4, .22], K.brass, BR); } t.spines(0, .147, Z + .02, .86, .33, .36); b.block(-1.1, 0, Z - .25, 1.1, .62, Z + .24);
    // valves
    p(RB(.46, .09, .3, .012), [-.76, .65, 0], 0x8f959c, M); p(RB(.12, .13, .1, .01), [-.76, .76, -.08], ink); for (const [x, z, k] of [[-.92, .03, 1], [-.82, .05, .8], [-.7, .05, .8], [-.6, .03, 1]]) { p(new THREE.CylinderGeometry(.024 * k, .026 * k, .02, 14), [x, .703, z], ink); p(L([[.02, 0], [.024, .02], [.024, .07], [.014, .092], [0, .097]].map(([r, y]) => [r * k, y * k]).reverse(), 16), [x, .713, z], 0xff9a4a, { emit: .35 + .75 * power.lamps + .3 * power.spot }); }  b.lamp(-.76, .84, Z + .12, 0xff8a3a, .1 + .14 * power.lamps, { spread: .1 });
    // the amplifier, with its two meters (drawn in pictures.js, needles in records.js)
    p(RB(.68, .2, .34, .014), [-.1, .71, 0], K.walnut, G); p(RB(.64, .165, .012, .004, 1), [-.1, .71, .172], 0xb9b2a2, M); for (const [i, x] of [-.36, .1, .17].entries()) p(new THREE.CylinderGeometry(i ? .017 : .034, i ? .019 : .037, .03, 20).rotateX(Math.PI / 2), [x, .71, .193], K.brass, BR); t.pics.push({ kind: 'meters', w: .31, h: .1, p: [-.13, .712, Z + .1795], r: [0, 0, 0] });
    // the tape deck: its reels turn
    p(RB(.54, .6, .2, .014), [.7, .9, -.02], K.walnut, G); p(RB(.5, .56, .012, .004, 1), [.7, .9, .082], 0xaeb0ac, M); for (const [name, x, c] of [['reelA', .58, .072], ['reelB', .82, .05]]) { const q = (g, c, m, z) => p(g.rotateX(Math.PI / 2), [x, 1.03, z], c, { mat: `${name}:${m}` }); q(new THREE.CylinderGeometry(c, c, .016, 32), 0x4a2a1c, 'plain', .102); const face = new THREE.Shape().absarc(0, 0, .108, 0, TAU); for (let i = 0; i < 3; i++) face.holes.push(new THREE.Path().absarc(Math.cos(i * TAU / 3) * .064, Math.sin(i * TAU / 3) * .064, .029, 0, TAU)); p(new THREE.ExtrudeGeometry(face, { depth: .003, bevelEnabled: false, curveSegments: 20 }), [x, 1.03, .112], 0xd2d4d0, { mat: `${name}:metal` }); q(new THREE.CylinderGeometry(.018, .018, .022, 16), K.brass, 'brass', .112); }
    p(RB(.12, .06, .04, .01), [.7, .82, .1], ink); for (let i = 0; i < 5; i++) p(RB(.05, .022, .02, .005, 1), [.56 + i * .07, .69, .094], i === 4 ? K.red : K.cream); for (const x of [-1, 1]) p(new THREE.CylinderGeometry(.012, .012, .03, 12).rotateX(Math.PI / 2), [.7 + x * .12, .85, .1], K.steel, M); t.tube([V(.655, .985, Z + .104), V(.62, .87, Z + .104), V(.7, .818, Z + .124), V(.78, .87, Z + .104), V(.79, .985, Z + .104)], .0025, 0x3a2218, {}, 20, 5); }
  for (const x of [-1, 1]) { const a = Math.PI + x * .372, q = on(a, R - .62, 0); t.speaker(q.x, 0, q.z, a + Math.PI, 1.62, K.walnut); b.block(q.x - .34, 0, q.z - .32, q.x + .34, 1.62, q.z + .32); }
  t.pics.push({ kind: 'oym', w: 1.24, h: 1.24, p: [0, 2.04, -R + .22], r: [0, 0, 0] }); add(new THREE.CylinderGeometry(.68, .68, .06, 48), K.brass, { ...BR, at: [0, 2.04, -R + .185, Math.PI / 2] }); add(new THREE.TorusGeometry(.66, .014, 8, 60), 0xffc680, { emit: shine * 1.3, at: [0, 2.04, -R + .135] });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; lamp(Math.cos(a) * .8, 2.04 + Math.sin(a) * .76, -R + .24, 0xffbc74, .16, { spread: .06 }); } lamp(0, 2.4, 1.05 - R, 0xffcf98, 1.4, { spread: .2 });

  // ---- a lamp beside two of the windows
  for (const a of [1.183, TAU - 1.183]) { const { x, z } = on(a, R - .34, 0); b.lathe([[.16, 0], [.16, .02], [.015, .04], [.015, 1.35]], 20, K.brass, { ...BR, at: [x, 0, z] }); b.lathe([[.2, 1.3], [.13, 1.58]], 24, 0xffdca0, { emit: shine, at: [x, 0, z] }); lamp(x, 1.25, z, 0xffc98a, 1.1, { spread: .2 }); lamp(x, 1.68, z, 0xffc98a, .7, { spread: .2 }); b.block(x - .14, 0, z - .14, x + .14, 1.6, z + .14); }

  // ---- behind you as you come in: the board that says who is here (src/oym/board.js), and the lights' brass dial beside it
  const board = { p: [0, 1.62, R - .1], ry: Math.PI, w: 1.36, h: .9 }; { const p = kit(...board.p, board.ry); p(RB(board.w + .12, board.h + .12, .06, .014), [0, 0, -.036], K.walnut, G); p(RB(board.w + .02, board.h + .02, .012, .004, 1), [0, 0, -.008], K.brass, BR); p(RB(board.w * .6, .035, .05, .012), [0, board.h / 2 + .13, .08], K.brass, BR); p(new THREE.BoxGeometry(board.w * .56, .006, .03), [0, board.h / 2 + .11, .08], 0xffe0ac, { emit: shine }); for (const x of [-.3, .3]) p(new THREE.CylinderGeometry(.007, .007, .12, 8).rotateX(Math.PI / 2), [x, board.h / 2 + .13, .02], K.brass, BR); }
  for (const x of [-.4, .4]) lamp(x, 2.3, R - .3, 0xffcf98, .6, { spread: .12 }); lamp(0, 2.6, R - .95, 0xffcf98, .9, { spread: .15 });
  const dial = t.dialWall(...on(.205, R - .06, 1.46).toArray(), .205 + Math.PI);

  b.block(-.6, -.5, -.6, .6, T, .6); { const n = 14, w = 2.58, d = .47; for (let i = 0; i < n; i++) { const q = on(f + (i + .5) * s / n, w, 0); b.block(q.x - d, -.5, q.z - d, q.x + d, .38, q.z + d, false); } }
  for (const s of seats.slice(SEATS)) { const q = on(s.face, R - .32, 0); b.block(q.x - .3, 0, q.z - .3, q.x + .3, SIT, q.z + .3, false); }
  const sill = (x, z) => { const a = (Math.atan2(x, z) + TAU) % TAU; return WINDOWS.some((w) => Math.abs(a - w) < HALF + .04); }, ground = (x, z) => { const r = Math.hypot(x, z); if (r < 1.98) return -.5; if (z > 0 && Math.abs(x) < .6 && r < 3.3) return -.5 + .5 * THREE.MathUtils.smoothstep(z, 2.25, 3); return r > 3.22 && r < (sill(x, z) ? IN - .2 : R - .3) ? 0 : null; };
  return { ...t, seats, ground, size: R, deep: power.deep, fill: power.fill || [.03, .045, .05].map((f) => f * (mood === 'needle' ? .3 : 1)), shine: { min: [-4.9, 0, -4.9], max: [4.9, 4.2, 4.9], eye: [0, 1.7, 0] }, sky: { low: water([.2, .5, .52]), high: water([.6, 1.0, .92]), sea: water([.05, .16, .19]) },
    parts: { arm: player.arm, desk: { p: [0, 0, 0] }, reelA: { p: [.58, 1.03, Z + .11] }, reelB: { p: [.82, 1.03, Z + .11] } },
    record: player.record, stand: [0, T + .024 + .158, -.475], drum: [-.61, -.5, -.61, .61, T + .03, .61], slots, crates: [], screen, board, meters: [[-.2075, .678, Z + .182], [-.0525, .678, Z + .182]], skylight: { y: 4.45, r: 1.8 },
    aquarium: { p: [0, .7, 0], r: 10, span: 1.97, dir: V(.1, 1, -.05).normalize().toArray(), shafts: [[-.1, .1, .9], [-.9, -.5, .5], [.7, .6, .55], [.4, -.9, .4]] },
    moods: MOODS, dial, doors: [], spots: { start: [0, 3.95, 0] } };
}
