import * as THREE from 'three';
import { tools, K, V, W, G, BR } from './kit.js';
import { moods } from '../moods.js';
import { recordPlayer } from '../players.js';
import { ring } from '../lie.js';

// The Own Your Media Club listening room: a round room under the sea, a sunken couch, and a record player in the middle.
// What moves in it (sleeves, crates, needle, reels) is worked by records.js.

// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- pit <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .16, spot: .1, sea: .42, rays: .4 },
  sunrays: { lamps: .5, spot: .3, sea: 1, rays: 1, dim: [.9, .95, .96] },
  late: { lamps: .1, spot: .12, sea: .6, rays: .4 },
  last: { lamps: .18, spot: .02, sea: .03 },
  blue: { lamps: .13, spot: .24, sea: .25, rays: .3, fill: [.014, .017, .034] },
  needle: { name: 'Needle down', face: ['#4a4f5c', '#f6f1e4'], lamps: .07, spot: .85, sea: .05, rays: .1, dim: [.27, .33, .45], water: [.7, .9, 1.5] },
});
const R = 4.1, TAU = Math.PI * 2, SILL = .46, HEAD = 2.6;
// Going round the room as angles, with the door at 0 and the hi-fi at half way: where the windows are, and where the records hang between them.
const both = (list) => [...list, ...list.map((a) => TAU - a).reverse()]; export const WINDOWS = both([.87, 1.98]); const HALF = .28, COLS = both([.302, .403, .504, 1.257, 1.369, 1.481, 1.593, 2.34, 2.452, 2.564]), ROWS = [2.12, 1.68, 1.24], SLEEVE = .36, HIFI = .44, CRATE = 1.425;
const SECRET = Math.PI + .425, GAP = .0725, gap = (a, y) => Math.abs(a - SECRET) < GAP && y < 1.4; // where the wall is open behind the left speaker
const on = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);

export function pit(mood = 'whiskey') {
  const t = tools(), { b, L, kit, RB } = t, seats = [], power = MOODS[mood], shine = .12 + 1.25 * power.lamps, ink = 0x24211f, add = (g, c, o = {}) => b.add(g, c, o);
  b.hue = power.hue; const lamp = (x, y, z, c, p, o) => b.lamp(x, y, z, c, p * power.lamps, o), water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1));
  const arc = (a0, a1, r, y, w, c = K.brass, o = BR) => t.tube(Array.from({ length: 9 }, (_, i) => on(a0 + (a1 - a0) * i / 8, r, y)), w, c, o, Math.max(6, Math.round((a1 - a0) * 26)), 7);
  // a round wall seen from inside, with gaps where hole(angle, height) says so
  const shell = (r, y0, y1, a0, a1, step, c, o, hole) => { const cuts = (lo, hi, s, extra) => [...new Set([...Array.from({ length: Math.ceil((hi - lo) / s) + 1 }, (_, i, n = Math.ceil((hi - lo) / s)) => lo + (hi - lo) * i / n), ...extra.filter((v) => v > lo && v < hi)].map((v) => +v.toFixed(5)))].sort((p, q) => p - q), as = cuts(a0, a1, .07, hole ? [SECRET - GAP, SECRET + GAP, ...WINDOWS.flatMap((w) => [w - HALF, w + HALF])] : []), ys = cuts(y0, y1, step, hole ? [SILL, HEAD, 1.4] : []), n = ys.length, pos = [], nor = [], idx = [];
    for (const a of as) for (const y of ys) { pos.push(Math.sin(a) * r, y, Math.cos(a) * r); nor.push(-Math.sin(a), 0, -Math.cos(a)); }
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (hole?.((as[i] + as[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)) continue; const p = i * n + j; idx.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); add(g, c, o); };
  const glass = (a, y) => gap(a, y) || y > SILL && y < HEAD && WINDOWS.some((w) => Math.abs(a - w) < HALF);

  // ---- the room: floor, walls with four tall windows, and a ribbed ceiling with a glass eye
  add(new THREE.RingGeometry(2.55, R + .1, 72, 10).rotateX(-Math.PI / 2), 0x6d4a35, { mat: 'floor' }); add(L([[2.55, -.5], [2.55, 0]].reverse(), 72), K.walnut, W); add(new THREE.CircleGeometry(2.6, 64).rotateX(-Math.PI / 2).translate(0, -.5, 0), 0x34302c); t.rug(0, 0, 3.7, 3.7, -.488);
  shell(R, .4, 2.7, 0, TAU, .2, 0x25525c, {}, glass); shell(R - .03, 0, .9, 0, TAU, .23, K.walnut, { ...W, grain: 'y' }, glass);
  add(L([[R, 2.7], [3.7, 3.2], [2.9, 3.7], [2.1, 3.95], [1.45, 4.02], [1.45, 4.15]].reverse(), 80), 0x2d626b);
  for (const [r, y, w] of [[R - .02, 2.7, .05], [1.47, 4.0, .06]]) add(new THREE.TorusGeometry(r, w, 8, 90).rotateX(Math.PI / 2).translate(0, y, 0), K.brass, BR); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26; t.tube([[R - .03, 2.7], [3.66, 3.18], [2.87, 3.67], [2.08, 3.92], [1.47, 4.0]].map(([r, y]) => on(a, r, y)), .028, K.brass, BR, 24); }
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.022, .022, 2.9, 8).rotateZ(Math.PI / 2).rotateY(i * Math.PI / 6).translate(0, 4.03, 0), K.brass, BR);
  { const e = [0, ...WINDOWS.flatMap((w) => [w - HALF, w + HALF]), TAU]; for (let i = 0; i < e.length; i += 2) if (e[i] < SECRET && e[i + 1] > SECRET) { arc(e[i], SECRET - GAP, R - .03, .93, .028); arc(SECRET + GAP, e[i + 1], R - .03, .93, .028); } else arc(e[i], e[i + 1], R - .03, .93, .028); }
  for (const w of WINDOWS) { const r = R - .02, a0 = w - HALF, a1 = w + HALF; for (const y of [SILL, HEAD]) arc(a0, a1, r, y, .045); for (const a of [a0, a1]) { t.tube([on(a, r, SILL), on(a, r, 1.5), on(a, r, HEAD)], .045, K.brass, BR, 8, 8); for (const y of [SILL, HEAD]) add(new THREE.SphereGeometry(.062, 12, 10), K.brass, { ...BR, at: on(a, r, y).toArray() }); } for (const a of [w - HALF / 3, w + HALF / 3]) t.tube([on(a, r, SILL), on(a, r, 1.5), on(a, r, HEAD)], .018, K.brass, BR, 8, 7); }
  // daylight from the glass eye, and four small spots round its rim that all point at the record player
  b.lamp(0, 3.3, 0, 0xa8f0ea, 9 * Math.min(1, power.sea * 1.3), { spread: 1, down: .5 }); add(new THREE.CircleGeometry(1.45, 40).rotateX(Math.PI / 2), 0x8fe4e0, { mat: 'ghost', emit: 1.6 * power.sea, at: [0, 4.2, 0] });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, p = on(a, 1.36, 3.86), o = { at: [p.x, p.y, p.z, 0, a, 0] }; add(new THREE.CylinderGeometry(.045, .06, .16, 16).rotateX(.34), K.brass, { ...BR, ...o }); add(new THREE.CircleGeometry(.05, 16).rotateX(Math.PI / 2).translate(0, -.083, 0).rotateX(.34), 0xffe2b0, { emit: .3 + power.spot, ...o }); }
  b.lamp(0, 2.5, 0, 0xffcd92, 5.2 * power.spot, { spread: .12, down: 1 }); b.lamp(0, 1.5, 0, 0xffd39a, .7 * power.spot, { spread: .1 });

  // ---- the records: three rows between the windows, each group under its own brass light
  const slots = []; COLS.forEach((a, i) => { const p = kit(...on(a, R - .035, 0).toArray(), a + Math.PI); ROWS.forEach((y, k) => { const n = i * ROWS.length + k; t.sleeve(p, [0, y, 0], [0, 0, 0], SLEEVE, n); slots.push({ n, a, p: on(a, R - .035, y).toArray(), ry: a + Math.PI, s: SLEEVE }); }); });
  for (const [m, h] of both([.403, 1.425, 2.452]).map((a) => [a, Math.abs(Math.sin(a)) > .98 ? .224 : a > 5 || a < 1 ? .15 : .168])) { for (const y of ROWS) arc(m - h, m + h, R - .045, y - SLEEVE / 2 - .014, .012, K.walnut, G);
    arc(m - h * .8, m + h * .8, R - .2, 2.5, .017); arc(m - h * .77, m + h * .77, R - .2, 2.484, .011, 0xffe0ac, { emit: shine }); for (const s of [-.55, .55]) t.tube([on(m + h * s, R - .01, 2.47), on(m + h * s, R - .09, 2.54), on(m + h * s, R - .2, 2.51)], .008, K.brass, BR, 10, 6); for (const s of [-.5, .5]) { const q = on(m + h * s, R - .34, 2.4); lamp(q.x, q.y, q.z, 0xffcf98, .75, { spread: .15 }); } }

  // ---- the couch in the pit, open towards the door, with a glow along its foot
  const f = .42, s = TAU - .84, v = { mat: 'velvet' }; add(L([[1.62, -.5], [1.6, -.2], [1.62, -.12], [1.7, -.08], [2.2, -.08], [2.22, .3], [2.3, .38], [2.5, .38], [2.55, .3], [2.55, 0], [2.55, -.5]].reverse(), 80, f, s), K.red, v); for (let i = 0; i < 11; i++) { const a0 = f + .02 + i * (s - .04) / 11, da = (s - .04) / 11 - .012; add(L([[1.6, -.1], [1.62, -.03], [1.72, .01], [2.06, .01], [2.12, -.05]].reverse(), 9, a0, da), 0xd04e30, v); add(L([[2.08, 0], [2.0, .12], [2.04, .3], [2.14, .36], [2.24, .3]].reverse(), 9, a0, da), 0xd04e30, v); }
  { const end = new THREE.Shape([[1.6, -.5], [1.58, -.02], [1.7, .02], [2.0, .02], [2.03, .3], [2.12, .37], [2.5, .39], [2.56, .3], [2.56, -.5]].map(([r, y]) => new THREE.Vector2(r, y))); for (const e of [f, f + s]) add(new THREE.ExtrudeGeometry(end, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 3 }).translate(0, 0, -.05).rotateY(e - Math.PI / 2), K.red, v); }
  arc(f + .05, f + s - .05, 1.592, -.455, .012, 0xff9a40, { emit: .15 + .75 * power.lamps + .3 * power.spot }); for (let i = 0; i < 12; i++) { const q = on(f + .2 + i * (s - .4) / 11, 1.42, -.27); b.lamp(q.x, q.y, q.z, 0xffa552, .12 * power.lamps + .035 * power.spot, { spread: .08 }); }
  for (const [a, c] of [[1.1, K.gold], [2.6, K.cream], [3.7, K.teal], [5.0, K.gold]]) t.cushion(Math.sin(a) * 1.95, 0, Math.cos(a) * 1.95, a + Math.PI, c);
  for (let i = 0; i < 2; i++) b.span(-.93, -.5, 2.15 + i * .2, .93, -.33 + i * .17, 2.55, K.walnut, G);
  const lie = ring(1.68, .02, -.5, [[1.1, 1], [2.6, -1], [3.7, 1], [5.0, -1]]);
  for (let i = 0; i < 9; i++) { const a = .85 + i * (TAU - 1.7) / 8; seats.push({ x: Math.sin(a) * 1.78, z: Math.cos(a) * 1.78, y: .02, face: a, foot: -.5, wide: true, lie }); }
  // little drink tables, each between two seats
  const drinks = [.5, 2.5, 5.5, 7.5].map((i) => { const q = on(.85 + i * (TAU - 1.7) / 8, 1.4, 0); b.lathe([[0, .03], [.125, .03], [.135, .022], [.125, .01], [.02, .006], [.014, -.02], [.014, -.46], [.1, -.482], [.105, -.495]].reverse(), 28, K.walnut, { ...G, at: [q.x, 0, q.z] }); add(new THREE.TorusGeometry(.133, .006, 6, 36).rotateX(Math.PI / 2), K.brass, { ...BR, at: [q.x, .02, q.z] }); b.block(q.x - .12, -.5, q.z - .12, q.x + .12, .03, q.z + .12); return [q.x, .031, q.z]; });

  // ---- the record player on its own drum in the middle. The needle's arm turns, so it is a part of its own.
  const S = 1.45, T = .22; b.lathe([[0, T], [.6, T], [.63, T - .02], [.63, .15], [.56, .12], [.5, -.42], [.56, -.46], [.58, -.5]].reverse(), 56, K.walnut, G); for (const [r, y] of [[.63, .175], [.55, -.44]]) add(new THREE.TorusGeometry(r, .012, 8, 60).rotateX(Math.PI / 2).translate(0, y, 0), K.brass, BR); const player = recordPlayer(t, 'oym', 0, T, 0, 0, S);
  { const p = kit(0, T, -.475); p(RB(.34, .024, .05, .006), [0, .012, 0], K.walnut, G); for (const q of [-1, 1]) p(RB(.34, .034, .012, .004, 1), [0, .035, q * .017], K.walnut, G); } // where the sleeve of what's playing stands
  // the controls, on a brass rail round the drum. They slide round to wherever you are.
  add(new THREE.TorusGeometry(.7, .011, 8, 72).rotateX(Math.PI / 2).translate(0, .06, 0), K.brass, BR); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; t.tube([on(a, .52, .02), on(a, .62, .02), on(a, .7, .06)], .008, K.brass, BR, 8, 6); }
  const screen = { p: [0, .16, .87], rx: -.78, w: .47, h: .32 }; { const p = kit(0, 0, 0, 0), o = { mat: 'desk:gloss' }, r = [screen.rx, 0, 0], back = (d) => [0, .16 - Math.sin(.78) * d, .87 - Math.cos(.78) * d]; p(RB(screen.w + .04, screen.h + .04, .03, .012), back(.02), K.walnut, o, r); p(RB(screen.w + .012, screen.h + .012, .01, .004, 1), back(.006), K.brass, { mat: 'desk:brass' }, r); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .06, .7), V(0, .05, .76), V(0, .13, .84)]), 10, .016, 8), [0, 0, 0], K.brass, { mat: 'desk:brass' }); p(RB(.09, .045, .05, .012), [0, .06, .7], K.brass, { mat: 'desk:brass' }); }

  // ---- the hi-fi, across from the door, on a wall of walnut slats under the sign
  shell(R - .04, .9, 2.66, Math.PI - HIFI, Math.PI + HIFI, .2, 0x3f2718, { ...W, grain: 'y' }, gap); for (let i = 0; i < 26; i++) { const a = Math.PI - HIFI + .012 + i * (HIFI * 2 - .024) / 25; const cut = Math.abs(a - SECRET) < GAP + .01; add(new THREE.BoxGeometry(.045, cut ? 1.24 : 1.72, .035, 1, 7, 1), K.walnut, { ...W, grain: 'y', at: [...on(a, R - .055, cut ? 2.04 : 1.8).toArray(), 0, a, 0] }); }
  { const Z = -3.72, p = kit(0, 0, Z), M = { mat: 'metal' }, w = 1.06; for (const y of [.13, .585]) p(RB(w * 2, .03, .44, .008, 1), [0, y, 0], K.walnut, G); for (const x of [-w + .015, -.45, .45, w - .015]) p(RB(.03, .43, .42, .006, 1), [x, .357, 0], K.walnut, W); p(new THREE.BoxGeometry(w * 2, .44, .02, 8, 3, 1), [0, .357, -.2], 0x4a2e1e, W); for (const x of [-1, 1]) for (const z of [-1, 1]) p(new THREE.CylinderGeometry(.018, .012, .12, 10), [x * (w - .1), .06, z * .15], K.brass, BR);
    for (const x of [-1, 1]) { p(RB(.555, .41, .02, .006, 1), [x * .747, .357, .2], 0x7b4c30, W); p(new THREE.SphereGeometry(.014, 10, 8), [x * .51, .4, .22], K.brass, BR); } t.spines(0, .147, Z + .02, .86, .33, .36); b.block(-1.1, 0, Z - .25, 1.1, .62, Z + .24);
    // valves
    p(RB(.46, .09, .3, .012), [-.76, .65, 0], 0x8f959c, M); p(RB(.12, .13, .1, .01), [-.76, .76, -.08], ink); for (const [x, z, k] of [[-.92, .03, 1], [-.82, .05, .8], [-.7, .05, .8], [-.6, .03, 1]]) { p(new THREE.CylinderGeometry(.024 * k, .026 * k, .02, 14), [x, .703, z], ink); p(L([[.02, 0], [.024, .02], [.024, .07], [.014, .092], [0, .097]].map(([r, y]) => [r * k, y * k]).reverse(), 16), [x, .713, z], 0xff9a4a, { emit: .35 + .75 * power.lamps + .3 * power.spot }); }  b.lamp(-.76, .84, Z + .12, 0xff8a3a, .1 + .14 * power.lamps, { spread: .1 });
    // the amplifier, with its two meters (drawn in pictures.js, needles in records.js)
    p(RB(.68, .2, .34, .014), [-.1, .71, 0], K.walnut, G); p(RB(.64, .165, .012, .004, 1), [-.1, .71, .172], 0xb9b2a2, M); for (const [i, x] of [-.36, .1, .17].entries()) p(new THREE.CylinderGeometry(i ? .017 : .034, i ? .019 : .037, .03, 20).rotateX(Math.PI / 2), [x, .71, .193], K.brass, BR); t.pics.push({ kind: 'meters', w: .31, h: .1, p: [-.13, .712, Z + .1795], r: [0, 0, 0] });
    // the tape deck: its reels turn
    p(RB(.54, .6, .2, .014), [.7, .9, -.02], K.walnut, G); p(RB(.5, .56, .012, .004, 1), [.7, .9, .082], 0xaeb0ac, M); for (const [name, x, c] of [['reelA', .58, .072], ['reelB', .82, .05]]) { const q = (g, c, m, z) => p(g.rotateX(Math.PI / 2), [x, 1.03, z], c, { mat: `${name}:${m}` }); q(new THREE.CylinderGeometry(c, c, .016, 32), 0x4a2a1c, 'plain', .102); const face = new THREE.Shape().absarc(0, 0, .108, 0, TAU); for (let i = 0; i < 3; i++) face.holes.push(new THREE.Path().absarc(Math.cos(i * TAU / 3) * .064, Math.sin(i * TAU / 3) * .064, .029, 0, TAU)); p(new THREE.ExtrudeGeometry(face, { depth: .003, bevelEnabled: false, curveSegments: 20 }), [x, 1.03, .112], 0xd2d4d0, { mat: `${name}:metal` }); q(new THREE.CylinderGeometry(.018, .018, .022, 16), K.brass, 'brass', .112); }
    p(RB(.12, .06, .04, .01), [.7, .82, .1], ink); for (let i = 0; i < 5; i++) p(RB(.05, .022, .02, .005, 1), [.56 + i * .07, .69, .094], i === 4 ? K.red : K.cream); for (const x of [-1, 1]) p(new THREE.CylinderGeometry(.012, .012, .03, 12).rotateX(Math.PI / 2), [.7 + x * .12, .85, .1], K.steel, M); t.tube([V(.655, .985, Z + .104), V(.62, .87, Z + .104), V(.7, .818, Z + .124), V(.78, .87, Z + .104), V(.79, .985, Z + .104)], .0025, 0x3a2218, {}, 20, 5); }
  for (const x of [-1, 1]) { const q = on(Math.PI + x * .425, 3.5, 0); if (x < 0) t.speaker(q.x, 0, q.z, Math.PI + x * .425 + Math.PI, 1.42, K.walnut); b.block(q.x - .32, 0, q.z - .3, q.x + .32, 1.42, q.z + .3); if (x > 0) b.blocks[b.blocks.length - 1] = [q.x - .2, 0, q.z - .3, q.x + .2, 1.38, q.z + .17]; } // a smaller one for pointing at, so it never covers the way through
  // The left one is hollow. Its front (`flap:`) swings open, and you duck through the box and the wall into the hidden nook (berth.js).
  const face = SECRET + Math.PI, HI = 1.42, WI = .6, DOOR = .27, hinge = { p: [0, 0, 0] }; { const q = on(SECRET, 3.5, 0), p = kit(q.x, 0, q.z, face), back = -.8, front = DOOR - .03, m = (back + front) / 2, D = front - back, F = (m) => ({ mat: `flap:${m}` }), f = (g, at, c, o, r) => p(g, [at[0], at[1], at[2] + DOOR], c, o, r);
    for (const s of [-1, 1]) p(new THREE.BoxGeometry(.03, HI, D, 1, 10, 6), [s * (WI / 2 - .015), HI / 2, m], K.walnut, W); for (const y of [.015, HI - .015]) p(new THREE.BoxGeometry(WI, .03, D, 4, 1, 6), [0, y, m], K.walnut, W); p(new THREE.BoxGeometry(WI - .06, .012, .012), [0, HI - .04, front - .03], 0xffcf90, { emit: 1 }); b.lamp(...on(SECRET, 3.75, 1.2).toArray(), 0xffb866, .12, { spread: .06 });
    f(new THREE.BoxGeometry(WI, HI, .03, 12, 28, 1), [0, HI / 2, -.015], K.walnut, F('wood')); f(RB(WI * .88, HI * .93, .02, .01, 1), [0, HI / 2, 0], K.ink, F('plain'));
    for (const [yy, r] of [[.33, .38], [.68, .25], [.87, .1]]) { const c = WI * r, y = HI * yy; f(L([[0, .3], [.28, .26], [.3, .1], [.8, .45], [.9, .52], [1, .5], [1.05, .3]].map(([a, q]) => [a * c, q * c * .5]).reverse(), 28), [0, y, .005], 0x3a3632, F('plain'), [Math.PI / 2, 0, 0]); f(new THREE.TorusGeometry(c * 1.05, .007, 6, 30), [0, y, .014], K.brass, F('brass'));
      f(new THREE.CylinderGeometry(c * .45, c, .07, 28, 2).rotateX(-Math.PI / 2), [0, y, -.065], 0x3a3f42, F('metal')); f(new THREE.CylinderGeometry(c * .55, c * .55, .05, 26).rotateX(Math.PI / 2), [0, y, -.12], ink, F('plain')); f(new THREE.CylinderGeometry(c * .3, c * .3, .02, 22).rotateX(Math.PI / 2), [0, y, -.15], K.brass, F('brass')); }
    const c = Math.cos(face), s = Math.sin(face); hinge.p = [q.x - c * WI / 2 + s * front, 0, q.z + s * WI / 2 + c * front]; }
  // the nook from outside: the end of a barrel, out in the water past the wall
  { const o = on(SECRET, 6.2, 1.02), add2 = (g, c, m) => add(g.rotateY(face), c, { ...m, at: o.toArray() }); add2(new THREE.CylinderGeometry(1.6, 1.6, 3.9, 44, 12, true).rotateX(Math.PI / 2), 0x3d5a55, W); for (const z of [-1.8, -.6, .7]) add2(new THREE.TorusGeometry(1.61, .05, 8, 52).translate(0, 0, z), K.brass, {}); }
  t.pics.push({ kind: 'oym', w: 1.1, h: 1.1, p: [0, 1.95, -R + .22], r: [0, 0, 0] }); add(new THREE.CylinderGeometry(.6, .6, .06, 48), K.brass, { ...BR, at: [0, 1.95, -R + .185, Math.PI / 2] }); add(new THREE.TorusGeometry(.585, .014, 8, 60), 0xffc680, { emit: shine * 1.3, at: [0, 1.95, -R + .135] });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; lamp(Math.cos(a) * .72, 1.95 + Math.sin(a) * .68, -R + .24, 0xffbc74, .16, { spread: .06 }); } lamp(0, 2.35, -3.1, 0xffcf98, 1, { spread: .2 });

  // ---- a crate of records to flip through on each side, below the wall ones, and a lamp by each
  const crates = [CRATE, TAU - CRATE].map((a) => { const r = 3.5, c = on(a, r, 0), ry = a + Math.PI, p = kit(c.x, 0, c.z, ry), D = .46, w = .4; for (const i of [-1, 1]) for (const j of [-1, 1]) p(RB(.03, .64, .03, .005, 1), [i * (w / 2 - .02), .32, j * (D / 2 - .03)], K.walnut, W); p(RB(w, .02, D, .005, 1), [0, .65, 0], K.mid, W); for (const x of [-1, 1]) for (let i = 0; i < 2; i++) p(RB(.014, .1, D, .004, 1), [x * w / 2, .72 + i * .12, 0], K.mid, W); for (let i = 0; i < 2; i++) p(RB(w, .1, .014, .004, 1), [0, .72 + i * .12, -D / 2], K.mid, W); p(RB(w + .014, .12, .016, .004, 1), [0, .72, D / 2], K.mid, W);
    for (let i = 0; i < 9; i++) t.sleeve(p, [0, .825, .06 - i * .026], [-.3, 0, 0], .315); const at = (x, y, z) => [c.x + x * Math.cos(ry) + z * Math.sin(ry), y, c.z - x * Math.sin(ry) + z * Math.cos(ry)]; t.pics.push({ kind: 'flip', w: .36, h: .09, p: at(0, .72, D / 2 + .0095), r: [0, ry, 0] });
    { const h = .24, [x0, , z0] = at(0, 0, 0); b.block(x0 - h, 0, z0 - h, x0 + h, .66, z0 + h); } return { p: at(0, .67, .118), ry, tip: -.3, plate: at(0, .72, D / 2 + .012) }; });
  for (const a of [1.13, TAU - 1.13]) { const { x, z } = on(a, 3.72, 0); b.lathe([[.16, 0], [.16, .02], [.015, .04], [.015, 1.35]], 20, K.brass, { ...BR, at: [x, 0, z] }); b.lathe([[.2, 1.3], [.13, 1.58]], 24, 0xffdca0, { emit: shine, at: [x, 0, z] }); lamp(x, 1.25, z, 0xffc98a, 1.1, { spread: .2 }); lamp(x, 1.68, z, 0xffc98a, .7, { spread: .2 }); b.block(x - .14, 0, z - .14, x + .14, 1.6, z + .14); }

  // ---- the lights: the same brass dial as the other rooms, on the wall beside the door
  const dial = t.dialWall(...on(.213, R - .06, 1.46).toArray(), .213 + Math.PI);

  // ---- the way out, behind you as you come in
  b.box(0, 1.1, R - .07, 1.24, 2.24, .1, K.walnut, W); b.box(0, 1.08, R - .11, 1.06, 2.12, .08, 0x1e3f5c, { step: .2 }); for (const x of [-.6, .6]) b.box(x, 1.1, R - .13, .07, 2.24, .1, K.brass, BR); b.box(0, 2.22, R - .13, 1.27, .07, .1, K.brass, BR); add(new THREE.TorusGeometry(.2, .03, 8, 36), K.brass, { ...BR, at: [0, 1.6, R - .16] }); add(new THREE.SphereGeometry(.04, 12, 10), K.brass, { ...BR, at: [.4, 1.02, R - .18] }); lamp(0, 2.5, 3.3, 0xffcf98, .9, { spread: .15 });

  b.block(-.6, -.5, -.6, .6, T, .6); b.block(-1.6, -.5, -2.55, 1.6, .38, -1.62, false); for (const q of [-1, 1]) b.block(q > 0 ? 1.62 : -2.55, -.5, -1.6, q > 0 ? 2.55 : -1.62, .38, 1.6, false);
  const ground = (x, z) => { const r = Math.hypot(x, z); if (r < 1.5) return -.5; if (z > 0 && Math.abs(x) < .48 && r < 2.78) return -.5 + .5 * THREE.MathUtils.smoothstep(z, 1.75, 2.5); return r > 2.72 && r < R - .3 ? 0 : null; };
  return { ...t, seats, ground, size: R, deep: power.deep, fill: power.fill || [.03, .045, .05].map((f) => f * (mood === 'needle' ? .3 : 1)), shine: { min: [-4, 0, -4], max: [4, 3.9, 4], eye: [0, 1.7, 0] }, sky: { low: water([.2, .5, .52]), high: water([.6, 1.0, .92]), sea: water([.05, .16, .19]) },
    secret: { to: 'berth', flap: { open: -1.95, ms: 1500 }, peek: { p: on(SECRET, 5.95, 0).toArray(), ry: face }, way: { p: on(SECRET, 3.5 - DOOR - .02, HI / 2).toArray(), ry: face, size: [WI + .02, HI, .08] }, found: 'The speaker swings open. There is a way through.' },
    parts: { flap: hinge, arm: player.arm, desk: { p: [0, 0, 0] }, reelA: { p: [.58, 1.03, -3.61] }, reelB: { p: [.82, 1.03, -3.61] } },
    record: player.record, stand: [0, T + .024 + .158, -.475], drum: [-.61, -.5, -.61, .61, T + .03, .61], slots, crates, screen, drinks, meters: [[-.2075, .678, -3.538], [-.0525, .678, -3.538]], skylight: { y: 4.1, r: 1.5 },
    aquarium: { p: [0, .7, 0], r: 8.9, clear: [SECRET, .34], span: 1.97, dir: V(.1, 1, -.05).normalize().toArray(), shafts: [[-.1, .1, .9], [-.75, -.4, .5], [.55, .5, .55], [.35, -.75, .4]] },
    lookouts: [{ p: [0, 1.6, R - .18], ry: Math.PI, r: .2, bend: 0, door: 0xb23a22 }], moods: MOODS, dial, doors: [{ to: 'landing', at: 'club', name: 'Back to the lobby', box: [-.6, 0, R - .3, .6, 2.2, R] }], spots: { start: [0, 3.35, 0], berth: [Math.sin(SECRET) * 2.8 + Math.cos(face) * .25, Math.cos(SECRET) * 2.8 - Math.sin(face) * .25, SECRET] } };
}
