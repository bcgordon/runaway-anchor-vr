import * as THREE from 'three';
import { moods } from './moods.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Baker } from './baker.js';
import { outside } from './outside.js';
import { globe, dome, wheel, goose } from './fixtures.js';
import { couches, CHEST } from './couches.js';
import { door } from './doors.js'; import { DOOR, STANDS, piece } from './officedoor.js'; import { stock } from './liquor.js';

// The room itself, in metres: every wall, stool and bottle. No pictures or lettering here (see room.js).
// After changing anything in this file, run `npm run bake -- bar <mood>` and `npm run bake -- bar <mood> den` for every lighting, so the light matches.

const C = { walnut: 0x6b4128, dark: 0x3e281c, mid: 0x87552f, light: 0xb27a47, floor: 0x7a563c, wall: 0x4a352a, bar: 0x4b2d1d, velvet: 0xc4501f, velvet2: 0xa94019, leather: 0x6d3f28, hide: 0x6b4029, bench: 0x9c5432, brass: 0xd9a441, cream: 0xf0dfc0, iron: 0x2b2624, steel: 0xaab0b4, joist: 0x9a6a42, amber: 0xffb050 };
const LIQUOR = [0xc8701e, 0xa84c17, 0xd99a3c, 0x8f3b16, 0xe3c48c, 0x4f7f4a, 0x9fc3c4, 0x2f6272, 0xb9361f, 0xd8d3c0];
export const BAR = { x: 3.4, top: 1.1, z0: -2.55, z1: -1.85 };
export const SPOT = new THREE.Vector3(0, BAR.top + .012, -2.06);      // where a drink is served
export const ROOMS = [[-5, -4, 5, 5]];
export const WALL_MENU = { p: [-4.66, 2.028, .39], ry: Math.PI / 2, w: 2.5, h: 1.915, strip: .184 }; // built in among the bottle cabinets; the strip along the bottom holds its buttons
// The piece of wall that comes down over that screen: how far it stands from the wall, how wide and tall it is, and the picture on it. lamp: where the wall lamp to its left is fixed on; that lamp works it.
export const COVER = { x: -4.58, z: WALL_MENU.p[2], w: 2.7, y0: .985, y1: 3.1, rise: 2.085, picture: { y: 2.01, w: .78, h: 1.17 }, lamp: [-4.72, 2.1, 2.14] };
// The lamp on the other side of the screen changes how the floor is set out: the captain's table and two round ones (`table:`), or couches facing the screen (`den:`, in couches.js). See src/rearrange.js.
export const PLANS = ['table', 'den'], LEVER = [-4.72, 2.1, -1.28];
const BENCH = [-.9, .65, 2.2, 3.75], Q = Math.PI / 4, ROUND = [[-3.35, .95, [Q, 3 * Q, 5 * Q, 7 * Q], 'table'], [-3.15, 3.6, [Q, 3 * Q, 5 * Q, 7 * Q], 'table'], [1.95, 2.97, [0, 4 * Q], '', .42], [2, .72, [Q, 3 * Q, 5 * Q, 7 * Q], 'den']]; // tables along the window, and round ones with the angles of their chairs, and which setting they belong to
// The captain's table: a long one across the room, along the bar, from x0 (the foot, left open) to x1 (the head). side: how many chairs down each side. It leaves the floor inside the door clear.
export const LONG = { x0: -1.4, x1: 1.4, z: .95, w: .95, side: 4 };
// Little menus to pick up: where each lies, which way it faces, and where a drink ordered from it is served.
const at = (x, y, z, ry, drink, set) => ({ p: [x, y, z], ry, drink, set });
export const MENUS = [
  ...BENCH.flatMap((t) => [at(3.81, .756, t + .19, -Math.PI / 2, [3.8, .751, t - .12]), at(4.18, .756, t - .19, Math.PI / 2, [4.18, .751, t + .14])]),
  ...ROUND.flatMap(([x, z, as, set, r = .55]) => [as[0], as[as.length >> 1]].map((a) => at(x + Math.sin(a) * (r - .22), .756, z + Math.cos(a) * (r - .22), a, [x + Math.sin(a + .75) * (r - .22), .751, z + Math.cos(a + .75) * (r - .22)], set))),
  ...[-1, 1].flatMap((s) => [.8, 2.0].map((d) => at(LONG.x0 + d, .756, LONG.z + s * .27, s < 0 ? Math.PI : 0, [LONG.x0 + d + .32, .751, LONG.z + s * .3], 'table'))),
  ...CHEST.menus.map((m) => at(...m, 'den')),
  ...[-1.8, 0, 1.8].map((x) => at(x + .22, 1.106, -1.88, 0, null)),
];
export const ANCHOR = [0, 2.63, -3.86];
// The hidden way to the Book Well: a piece of the back wall, by the bottles, with a porthole in it that turns.
export const SECRET = { x0: -4.62, x1: -3.6, h: 2.45, port: [-4.12, 2.0, -3.96], end: -5.45, well: [-4.11, -.002, -7.28] }; // end: how far back the little passage goes. well: where the Book Well stands, at the far end of it
export const PLAYER = { p: [1.58, BAR.top + .215, -2.42], tip: -.3, w: .5, h: .34 }; // the bartender's music screen, facing the bottles
export const DIAL = { p: [1.03, BAR.top + .156, -2.471], ry: Math.PI, tip: -.3, r: .115 }; // the lighting dial, beside that screen: only somebody behind the bar sees it
export const PORTS = [1.5, 2.7, 3.9]; // portholes, this far either side of the door
export const PORT = { y: 1.78, r: .36 };
export const CABINETS = BENCH.slice(1).map((z) => ({ p: [4.888, 1.61, z - .775], w: .62, h: .84 })); // bottles behind glass, between the bench tables
// How strong each kind of light is, each worked out ahead of time into its own file in light/: `npm run bake -- bar <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .17, pool: .55, house: .03, sea: .45, rays: .4, print: .4 },
  sunrays: { lamps: .72, sea: 2.1, rays: 1.25, dim: [.95, .97, .97] },
  late: { lamps: .12, sea: .95, rays: .4 },
  last: { lamps: .07, pool: .55, house: .02, sea: .03, print: .24 }, // print: how bright the signs and menus are
  blue: { lamps: .16, pool: .34, house: .8, sea: .2, rays: .3, print: .4, fill: [.014, .017, .034] },
  movie: { lamps: .03, pool: .05, house: .06, sea: .03, print: .1, screen: .4 }, // screen: the big one, with its buttons, where it isn't as bright as the signs
});
export const LANTERNS = [[-2.45, 3.0, 2.95], [2.5, 3.0, 1.35]];

const shape = (pts) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : p.length === 4 ? s.quadraticCurveTo(...p) : s.bezierCurveTo(...p); return s; };
const slab = (s, depth, bevel = 0) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: !!bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 });
const V = (...a) => new THREE.Vector3(...a);

// A flat panel with a round hole in it, facing +z, with enough points for light to fall across it smoothly.
function pierced(w, h, hx, hy, r, rings = 7) {
  const angles = [...Array.from({ length: 48 }, (_, i) => i / 48 * Math.PI * 2), ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, c]) => (Math.atan2(c * h / 2 - hy, a * w / 2 - hx) + Math.PI * 2) % (Math.PI * 2))].sort((a, c) => a - c), n = angles.length, pos = [], nor = [], idx = [];
  for (const a of angles) { const c = Math.cos(a), d = Math.sin(a), far = Math.min(c > 1e-9 ? (w / 2 - hx) / c : c < -1e-9 ? (-w / 2 - hx) / c : 1e9, d > 1e-9 ? (h / 2 - hy) / d : d < -1e-9 ? (-h / 2 - hy) / d : 1e9); for (let j = 0; j <= rings; j++) { const q = r + (far - r) * j / rings; pos.push(hx + c * q, hy + d * q, 0); nor.push(0, 0, 1); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < rings; j++) { const a = i * (rings + 1) + j, c = (i + 1) % n * (rings + 1) + j; idx.push(a, a + 1, c, c, a + 1, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return g;
}

export function layout(mood = 'whiskey') {
  const b = new Baker(), power = MOODS[mood], lamp = b.lamp, house = power.house ?? 1; b.hue = power.hue; b.lamp = (x, y, z, c, p, o) => lamp.call(b, x, y, z, c, p * (o?.pool && power.pool || power.lamps) * (o?.house ? house : 1), o); // house: the big lights, which go off at last call. pool: the low lamps over the bar and tables, which stay on
  { const add = b.add, tint = (c, o) => (power.water && o.mat === 'ghost' && !o.lit ? new THREE.Color(c).multiply(new THREE.Color(...power.water)) : c); b.add = (g, c, o = {}) => add.call(b, g, tint(c, o), o.emit && !o.sea ? { ...o, emit: o.emit * (o.mat === 'ghost' && !o.lit ? power.sea : (.35 + .65 * power.lamps) * (power.ember ?? 1) * (o.house ? house : 1)) } : o); } // sea: already set for the mood. lit: a stand-in for a lamp, not for the sea
  const seats = []; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
  const W = { mat: 'wood' }, GW = { mat: 'gloss' }, BR = { mat: 'brass' };
  const soft = (x, y, z, w, h, d, r, c, o = {}) => b.add(new RoundedBoxGeometry(w, h, d, Math.min(w, h, d) < .06 ? 1 : 2, r), c, { ...o, at: [x, y, z, ...(o.rot || [])] });
  const tube = (pts, r, c, o = {}, seg = 24, n = 6) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, n), c, o);
  // place parts of a piece of furniture around its own middle
  const kit = (x, z, ry) => { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); return (g, t, c, o = {}, r = [0, 0, 0]) => b.add(g, c, { ...o, at: M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...t)) }); };
  const lathe = (p, seg, from, sweep) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg, from, sweep);

  // ---------- lamps
  for (const x of [-3, -1.8, -.6, .6, 1.8, 3]) b.lamp(x, 3.3, -1.95, 0xffc98f, 5.2, { down: 1, house: true });
  for (const s of [-1, 1]) b.lamp(s * 1.98, 2.34, -3.45, 0xffc27a, .8);
  for (const [x, y, z] of LANTERNS) { b.lamp(x, y - .3, z, 0xffc25e, 3.4, { spread: .3, house: true }); b.lamp(x, y + .45, z, 0xffb850, .9, { spread: .3, house: true }); }
  for (const z of [-1.28, 2.17]) b.lamp(-4.42, 2.5, z, 0xffc27a, 1.0);
  for (const x of [-3.3, -2.1, 2.1, 3.3]) b.lamp(x, 2.72, 4.55, 0xffc27a, .55);

  // ---------- walls, floor, ceilings
  const wall = (...a) => b.span(...a.slice(0, 6), a[6] ?? C.wall, { step: .2, ...a[7] });
  b.span(-5, -.1, -4.1, 5, 0, 5, C.floor, { mat: 'floor', step: .085, grain: 'z' }); wall(-5, 4, -4.2, 5, 4.1, 5, 0x4b3323);
  { const { x0, x1, h } = SECRET; wall(-5.2, 0, -4.2, x0, h, -4); wall(x1, 0, -4.2, -1.6, h, -4); wall(-5.2, h, -4.2, -1.6, 4, -4); } wall(1.6, 0, -4.15, 3.7, 4, -4); wall(4.7, 0, -4.15, 5.2, 4, -4); wall(3.7, 2.15, -4.15, 4.7, 4, -4); wall(-1.6, 2.98, -4.2, 1.6, 4, -4); wall(-1.6, 0, -4.2, 1.6, 1.25, -4);
  wall(-5.2, 0, -4, -5, 4, 5); wall(5, 0, -4, 5.2, 4, BENCH[0] - .775); wall(5, 0, BENCH[3] + .775, 5.2, 4, 5.2); wall(5, 0, -1.7, 5.2, 1.19, 4.55); wall(5, 3.2, -1.7, 5.2, 4, 4.55);
  for (const w of [[-5.2, 0, -4.2, -1.6, 4, -4], [1.6, 0, -4.2, 3.7, 4, -4], [4.7, 0, -4.2, 5.2, 4, -4], [3.7, 2.15, -4.2, 4.7, 4, -4]]) b.block(...w, false);
  // open joists over the room
  for (let z = -.05; z < 5; z += .42) b.span(-5, 3.76, z - .025, 5, 4, z + .025, C.joist, W);
  b.span(-1.0, 3.5, -.3, -.78, 3.78, 5, C.mid, { ...W, grain: 'z' });

  // ---------- the ribbed wood ceiling over the bar
  b.span(-5, 3.38, -4, 5, 3.46, -.5, C.walnut, W); b.span(-5, 3.1, -.5, 5, 4, -.3, C.mid, W); b.span(-5, 3.06, -.54, 5, 3.14, -.26, C.light, W); b.span(-5, 3.62, -.33, 5, 3.67, -.27, C.light, W);
  for (const z of [-3.3, -2.35, -1.4]) b.span(-5, 3.345, z - .025, 5, 3.385, z + .025, C.light, W); for (let x = -4.4; x < 4.6; x += 1.1) b.span(x - .025, 3.35, -4, x + .025, 3.385, -.5, C.light, { ...W, grain: 'z' });
  for (const x of [-3, -1.8, -.6, .6, 1.8, 3]) b.lathe([[0, .005], [.05, .005], [.055, 0], [.075, 0], [.075, .02]], 18, 0xfff0d4, { emit: 2, house: true, at: [x, 3.365, -1.95] });

  // ---------- back bar
  b.span(-3.4, 0, -4, 3.4, .92, -3.45, C.walnut, { ...W, grain: 'y' }); b.span(-3.45, .92, -4, 3.45, .98, -3.4, C.mid, GW);
  for (let i = 0; i < 9; i++) { const x = -3.02 + i * .755; soft(x, .47, -3.44, .64, .74, .05, .015, C.mid, { ...W, grain: 'y' }); soft(x + .25, .5, -3.4, .02, .13, .025, .008, C.brass, BR); }
  b.span(-3.4, .98, -4, 3.4, 1.16, -3.72, C.walnut, W); b.span(-3.4, 1.16, -4, 3.4, 1.2, -3.68, C.mid, GW);
  const frame = shape([[-1.72, 1.2], [1.72, 1.2], [1.72, 3.0], [-1.72, 3.0]]);
  frame.holes.push(shape([[-1.42, 1.3], [-1.42, 2.28], [-1.38, 2.52, -1.12, 2.52], [-1.05, 2.86, -.6, 2.88], [0, 2.95, .6, 2.88], [1.05, 2.86, 1.12, 2.52], [1.38, 2.52, 1.42, 2.28], [1.42, 1.3]]));
  b.add(slab(frame, .32), C.walnut, { ...W, at: [0, 0, -4.02], grain: 'y' });
  const lip = shape([[-1.48, 1.24], [-1.48, 2.3], [-1.44, 2.58, -1.17, 2.58], [-1.09, 2.92, -.6, 2.94], [0, 3.01, .6, 2.94], [1.09, 2.92, 1.17, 2.58], [1.44, 2.58, 1.48, 2.3], [1.48, 1.24]]); lip.holes.push(frame.holes[0]);
  b.add(slab(lip, .03, .012), C.light, { ...W, at: [0, 0, -3.69] });
  for (const s of [-1, 1]) {
    b.box(s * 1.98, 1.8, -3.85, .34, 1.2, .3, C.walnut, { ...W, grain: 'y' }); soft(s * 1.98, 1.27, -3.82, .42, .14, .38, .02, C.mid, W);
    // the column opens into ribs that run up into the ceiling
    const flare = []; for (let i = 0; i <= 14; i++) { const t = i / 14; flare.push([.15 + .6 * t ** 2.6, 2.28 + 1.09 * (1 - (1 - t) ** 1.25)]); }
    b.lathe(flare, 30, C.mid, { ...W, grain: 'y', from: -Math.PI / 2, sweep: Math.PI, at: [s * 1.98, 0, -3.86] });
    for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + Math.PI * k / 8; tube(flare.map(([r, y]) => V(s * 1.98 + Math.sin(a) * (r + .008), y, -3.86 + Math.cos(a) * (r + .008))), .017, C.light, { ...W, grain: 'y' }, 16, 6); }
    b.lathe([[.15, 2.2], [.2, 2.22], [.2, 2.27], [.155, 2.3]], 24, C.light, { ...W, from: -Math.PI / 2, sweep: Math.PI, at: [s * 1.98, 0, -3.86] });
    // wall lamp
    b.lathe([[.03, 0], [.05, .03], [.062, .09], [.088, .14]], 18, 0xffdfa6, { emit: 1.5, at: [s * 1.98, 1.92, -3.6] }); b.lathe([[0, -.04], [.022, -.03], [.032, .005]], 14, C.brass, { ...BR, at: [s * 1.98, 1.92, -3.6] }); tube([V(s * 1.98, 1.82, -3.69), V(s * 1.98, 1.83, -3.62), V(s * 1.98, 1.88, -3.6)], .009, C.brass, BR, 8); b.lathe([[0, .015], [.05, .012], [.055, 0]], 18, C.brass, { ...BR, at: [s * 1.98, 1.82, -3.7, Math.PI / 2] });
    // arched shelves
    const x0 = 2.18, x1 = 3.4, mid = (x0 + x1) / 2, a = shape([[x0, 1.2], [x1, 1.2], [x1, 3.0], [x0, 3.0]]);
    a.holes.push(shape([[x0 + .09, 1.24], [x0 + .09, 2.62], [x0 + .1, 2.9, mid, 2.9], [x1 - .1, 2.9, x1 - .09, 2.62], [x1 - .09, 1.24]]));
    b.add(slab(a, .3), C.walnut, { ...W, at: [s > 0 ? 0 : -(x0 + x1), 0, -4], grain: 'y' }); b.span(s > 0 ? x0 + .04 : -x1 + .04, 1.22, -3.995, s > 0 ? x1 - .04 : -x0 - .04, 2.93, -3.97, 0xffc27c, { emit: .72, house: true, step: .2 });
    for (const y of [1.62, 2.04, 2.46]) b.box(s * mid, y, -3.84, x1 - x0 - .18, .025, .24, C.light, W);
  }
  soft(0, 3.01, -3.78, 7.0, .07, .44, .02, C.light, W); b.span(-3.44, 3.04, -4, 3.44, 3.36, -3.62, C.walnut, W); soft(0, 3.35, -3.78, 7.1, .06, .5, .02, C.light, W);
  // the evening outside: lights the bottles and frame from behind, never drawn
  b.add(new THREE.PlaneGeometry(3.4, 2.4, 2, 2), 0x7fe0dc, { mat: 'ghost', emit: 1.5, at: [0, 2.1, -5] });

  // ---------- bottles
  const bottle = (x, y, z, s = 1, glow = .1) => {
    const c = pick(LIQUOR), k = Math.floor(rnd() * 4), r = [.041, .047, .035, .043][k] * s, h = [.18, .14, .22, .16][k] * s, sq = k === 3, neck = h + [.05, .055, .045, .03][k] * s, top = neck + [.07, .05, .09, .06][k] * s, at = [x, y, z, 0, sq ? Math.PI / 4 : 0, 0];
    b.lathe([[0, .002], [r * .9, 0], [r, .012], [r, h * .55], [r, h], [r * .82, h + .022 * s], [.0145 * s, neck], [.0135 * s, top]], sq ? 4 : 12, c, { mat: 'glass', emit: glow, house: true, at });
    b.lathe([[r * 1.025, h * .22], [r * 1.025, h * .74]], sq ? 4 : 12, pick([C.cream, C.cream, 0x1e3f5c, 0xe8d2a4, 0x3a2620]), { at }); b.lathe([[.0165 * s, top - .016], [.0165 * s, top + .02], [0, top + .021]], 9, pick([C.brass, C.iron, 0x7a2a18]), { at });
  };
  stock(b); for (let i = 0; i < 336; i++) rnd(); // BC's own, on the shelves either side of the window. The numbers left out are what used to stand there, so that every bottle after these stays as it was
  for (let x = -3.28; x < 3.3; x += .13 + rnd() * .03) { if (Math.abs(x) > 1.3 || rnd() < .75) bottle(x, .98, -3.56 + (rnd() - .5) * .05, .95 + rnd() * .2, .05); if (Math.abs(x) < 1.65 && Math.abs(x) > .62) bottle(x, 1.2, -3.8, 1 + rnd() * .15, .12); }

  // ---------- the bar
  const B = BAR; b.block(-B.x, 0, B.z0, B.x, B.top - .03, B.z1); b.block(-B.x, 0, -4, B.x, .94, -3.42);
  b.span(-B.x, .1, B.z0, B.x, 1.03, B.z1, C.walnut, { ...W, grain: 'y', step: .13 }); b.span(-B.x - .03, 0, B.z0, B.x + .03, .12, B.z1 + .03, C.dark, W);
  b.span(-B.x - .1, 1.03, B.z0 - .08, B.x + .1, B.top, B.z1 + .16, C.bar, { ...GW, step: .07 });
  { const e = B.z1 + .17, r = .042, y = B.top - .03; b.add(new THREE.CapsuleGeometry(r, B.x * 2 + .2, 6, 14, 60), C.mid, { ...GW, at: [0, y, e, 0, 0, Math.PI / 2] }); }
  for (let i = 0; i < 8; i++) { const x = -2.975 + i * .85; soft(x, .55, B.z1 + .008, .7, .74, .04, .012, C.mid, { ...W, grain: 'y' }); soft(x, .55, B.z1 + .022, .54, .58, .03, .012, C.walnut, { ...W, grain: 'y' }); }
  b.add(new THREE.CapsuleGeometry(.024, B.x * 2, 4, 12, 40), C.brass, { ...BR, at: [0, .2, B.z1 + .2, 0, 0, Math.PI / 2] }); for (let x = -3.2; x <= 3.3; x += 1.6) { soft(x, .16, B.z1 + .12, .03, .035, .18, .01, C.brass, BR); }
  for (const x of [-1.25, 1.95]) b.lathe([[0, 0], [.048, 0], [.058, .17], [.056, .185], [.045, .2], [.03, .245], [.03, .265], [.022, .275], [0, .277]], 20, C.steel, { mat: 'metal', at: [x, B.top, -2.38] });
  for (let i = 0; i < 4; i++) b.lathe([[0, .004], [.03, 0], [.037, .11], [.034, .11], [.028, .012], [0, .012]], 16, 0xcfdfe0, { mat: 'glass', emit: .12, at: [2.45 + i * .1, B.top, -2.36] });
  b.lathe([[.072, 0], [.075, .004], [.072, .008], [0, .008]], 28, 0x1e3f5c, { at: [SPOT.x, B.top, SPOT.z] });
  const candle = (x, y, z) => { b.lathe([[0, .004], [.03, 0], [.036, .07], [.032, .07], [.027, .01]], 14, 0xffc069, { emit: 1.1, warm: true, at: [x, y, z] }); b.lamp(x, y + .14, z, 0xffa850, .1, { spread: .03, pool: true }); };
  candle(-2.3, B.top, -2.2); candle(1.2, B.top, -2.25);

  // ---------- lamps over the counter, clear of the anchor, and a glow under the counter's edge
  for (const x of [-3.0, -2.05, 2.15, 3.05]) { globe(b, x, 2.28, -2.1, 3.38); b.lamp(x, 2.1, -2.02, 0xffb866, .8, { spread: .1, pool: true }); }
  b.span(-B.x, 1.012, B.z1 + .1, B.x, 1.026, B.z1 + .125, 0xffb45e, { emit: 1.5, step: .3 }); for (let i = 0; i < 6; i++) b.lamp(-2.85 + i * 1.14, .95, B.z1 + .14, 0xffa850, .17, { spread: .1, pool: true });

  // ---------- velvet bar chairs with a fringe
  const stool = (x, z, ry, c) => {
    const p = kit(x, z, ry), v = { mat: 'velvet' };
    p(lathe([[0, .025], [.05, .024], [.06, .035], [.2, .012], [.215, 0]].reverse(), 28), [0, 0, 0], C.brass, BR); p(new THREE.CylinderGeometry(.032, .032, .5, 14, 3), [0, .27, 0], C.brass, BR);
    p(new THREE.TorusGeometry(.19, .012, 8, 30), [0, .27, 0], C.brass, BR, [Math.PI / 2, 0, 0]); for (const a of [0, 2.09, 4.19]) p(new THREE.CylinderGeometry(.008, .008, .17, 6), [Math.sin(a) * .105, .27, Math.cos(a) * .105], C.brass, BR, [Math.PI / 2, 0, -a]);
    p(lathe([[0, .52], [.2, .52], [.245, .54], [.255, .6], [.255, .655]], 32), [0, 0, 0], C.velvet2, v); p(lathe([[.24, .64], [.252, .665], [.256, .7], [.244, .735], [.2, .752], [.1, .758], [0, .76]], 32), [0, 0, 0], c, v);
    // the back wraps round and slopes down into arms
    const seg = 30, rows = [], g = new THREE.BufferGeometry(), pos = [], idx = [], ring = 10; for (let i = 0; i <= seg; i++) { const t = i / seg * 2 - 1, a = t * 1.95, h = .64 + .43 * Math.cos(Math.min(1, Math.abs(t)) ** 2.2 * Math.PI / 2) ** .9 + .06, mid = .272; for (let j = 0; j < ring; j++) { const q = j / ring * Math.PI * 2, end = Math.abs(t) > .97 ? .45 : 1, y0 = .6, ym = (h + y0) / 2, rr = mid + Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** .7 * .036 * end + .035 * ((ym + Math.sin(q) * (h - y0) / 2 - y0) / .45), y = ym + Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** .45 * (h - y0) / 2; pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const A = i * ring + j, D = i * ring + (j + 1) % ring, E = A + ring, F = D + ring; idx.push(A, E, D, D, E, F); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); p(g, [0, 0, 0], c, v);
    // fringe: strands, in and out
    const f = lathe([[.262, .43], [.264, .5], [.262, .57]], 84), P = f.attributes.position; for (let i = 0; i < P.count; i++) { const k = Math.floor(i / 3) % 2 ? 1 : .962; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } const flat = f.toNonIndexed(); flat.computeVertexNormals(); p(flat, [0, 0, 0], C.cream); p(new THREE.TorusGeometry(.262, .009, 6, 40), [0, .575, 0], C.cream, {}, [Math.PI / 2, 0, 0]);
    b.solids.push([x - .1, z - .1, x + .1, z + .1]); seats.push({ x, z, face: ry, y: .77 });
  };
  for (let i = 0; i < 7; i++) stool(-2.7 + i * .9, -1.2, 0, i % 3 === 1 ? 0xb94a1d : C.velvet);

  // ---------- tables and leather chairs
  const chair = (x, z, ry) => {
    const p = kit(x, z, ry), L = { mat: 'leather' }; p(new RoundedBoxGeometry(.48, .1, .46, 2, .035), [0, .45, 0], C.hide, L); p(new RoundedBoxGeometry(.45, .06, .43, 1, .01), [0, .385, 0], C.dark, W);
    for (const a of [-.19, .19]) for (const c of [-.18, .18]) p(new THREE.CylinderGeometry(.021, .014, .37, 8, 2), [a * 1.04, .185, c * 1.04], C.dark, W);
    const sw = 1.15; p(lathe([[.255, .63], [.262, .615], [.295, .615], [.302, .64], [.318, .86], [.31, .885], [.285, .885], [.275, .865], [.255, .63]].reverse(), 20, -sw, sw * 2), [0, 0, -.05], C.hide, L); for (const s of [-1, 1]) { p(new THREE.CapsuleGeometry(.022, .22, 4, 8), [Math.sin(s * sw) * .287, .75, Math.cos(sw) * .287 - .05], C.hide, L); p(new THREE.CylinderGeometry(.016, .018, .22, 8), [s * .19, .53, .16], C.dark, W); }
    b.solids.push([x - .18, z - .18, x + .18, z + .18]); seats.push({ x, z, face: ry, y: .51 });
  };
  const round = (x, z, r = .55) => { b.lathe([[.0, .03], [.06, .03], [.27, .015], [.28, 0]].reverse(), 24, C.iron, { at: [x, 0, z] }); b.lathe([[.045, 0], [.045, .66], [.2, .705]], 16, C.iron, { at: [x, .02, z] }); b.lathe([[0, .705], [r * .5, .705], [r - .01, .705], [r + .008, .715], [r + .008, .738], [r - .004, .75], [r * .8, .75], [r * .55, .75], [r * .3, .75], [0, .75]], 44, 0x8a4a26, { ...GW, at: [x, 0, z] }); const q = r * .72; b.block(x - q, .7, z - q, x + q, .74, z + q); candle(x + .06, .75, z - .04); };
  const setting = (set, f) => (set ? b.within(set, f, seats) : f());
  for (const [cx, cz, as, set, r = .55] of ROUND) setting(set, () => { round(cx, cz, r); for (const a of as) chair(cx + Math.sin(a) * (r + .19), cz + Math.cos(a) * (r + .19), a); dome(b, cx, 1.98, cz, 3.76); b.lamp(cx, 2.0, cz, 0xffc27a, 1.7, { spread: .1, pool: true }); }); // each with a low lamp over it
  setting('den', () => couches(b, seats, { C, candle }));
  setting('table', () => { // the captain's table: planks on two turned legs
    const { x0, x1, z, w, side } = LONG, L = x1 - x0, mid = (x0 + x1) / 2; for (let i = 0; i < 4; i++) soft(mid, .725, z + (i - 1.5) * w / 4, L, .05, w / 4 - .003, .01, 0x8a4a26, GW); b.span(x0 + .02, .7, z - w / 2 + .01, x1 - .02, .72, z + w / 2 - .01, C.dark, { ...W, step: .1 });
    for (const e of [-1, 1]) soft(mid + e * (L / 2 + .004), .727, z, .02, .06, w + .012, .006, C.brass, BR);
    for (const x of [x0 + .55, x1 - .55]) { b.lathe([[.06, 0], [.1, .02], [.075, .08], [.06, .2], [.1, .33], [.1, .37], [.06, .47], [.075, .58], [.12, .62], [.12, .64]], 20, C.walnut, { ...W, grain: 'y', at: [x, .06, z] }); soft(x, .04, z, .13, .08, .66, .03, C.walnut, { ...W, grain: 'z' }); soft(x, .665, z, .12, .06, .74, .015, C.walnut, { ...W, grain: 'z' }); } soft(mid, .2, z, L - 1.1, .09, .06, .012, C.walnut, W);
    b.block(x0, .7, z - w / 2, x1, .74, z + w / 2); for (const d of [.42, 1.4, 2.38]) candle(x0 + d, .75, z);
    for (let i = 0; i < side; i++) for (const s of [-1, 1]) chair(x0 + L * (i + .5) / side, z + s * (w / 2 + .19), s < 0 ? Math.PI : 0); chair(x1 + .19, z, Math.PI / 2);
    b.add(new THREE.PlaneGeometry(4.0, 2.75, 44, 38).rotateX(-Math.PI / 2), 0xffffff, { mat: 'rug', ownUV: true, at: [mid, .012, z] });
  });

  // ---------- two ship's wheels of lanterns over the long table
  for (const x of [-.8, .8]) { wheel(b, x, 3.02, LONG.z, 3.76); for (let i = 0; i < 5; i++) { const a = (i * 2 + 1) / 10 * Math.PI * 2; b.lamp(x + Math.cos(a) * .5, 2.62, LONG.z + Math.sin(a) * .5, 0xffbe74, .62, { spread: .1, pool: true }); } }

  // ---------- left wall: lit cabinets over old trunks
  const cell = .58, rows = 4, y0 = 1.0, zEnd = 4.92; let z = -3.98; b.block(-5, 0, -4, -4.62, .97, 5); b.block(-5, .97, -4, -4.68, 3.4, 5, false);
  for (const n of [4, 0, 5, 0, 4]) {
    if (n === 5) { // the menu takes the middle bay
      const { p: [, my, mz], w, h } = WALL_MENU, z1 = z + n * cell; b.span(-5, .97, z, -4.72, 3.36, z1, C.dark, W); b.add(new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2), 0xfbe9c8, { mat: 'ghost', lit: true, house: true, emit: .55, at: [-4.67, my, mz] });
      for (const s of [-1, 1]) { soft(-4.68, my + s * (h / 2 + .045), mz, .12, .09, w + .18, .016, C.mid, { ...W, grain: 'z' }); soft(-4.68, my, mz + s * (w / 2 + .045), .12, h, .09, .016, C.mid, { ...W, grain: 'y' }); soft(-4.645, my + s * (h / 2 + .006), mz, .02, .014, w + .02, .004, C.brass, BR); soft(-4.645, my, mz + s * (w / 2 + .006), .02, h, .014, .004, C.brass, BR); }
      z = z1; continue;
    }
    if (!n) { b.span(-5, .97, z, -4.74, 3.45, z + .6, C.dark, { ...W, grain: 'y' }); soft(-4.735, 2.2, z + .3, .03, 2.2, .46, .01, C.walnut, { ...W, grain: 'y' });
      const own = z > 0 ? 'sconce:' : 'lever:'; // they tip. The one to the left of the screen works the wall over it (see COVER), and the other how the floor is set out (see PLANS)
      b.lathe([[.03, 0], [.055, .03], [.07, .1], [.1, .15]], 18, 0xffdfa6, { mat: own + 'plain', emit: 1.5, at: [-4.58, 2.22, z + .3] }); b.lathe([[0, -.04], [.024, -.03], [.034, .005]], 14, C.brass, { mat: own + 'brass', at: [-4.58, 2.22, z + .3] }); tube([V(-4.72, 2.1, z + .3), V(-4.63, 2.1, z + .3), V(-4.58, 2.18, z + .3)], .01, C.brass, { mat: own + 'brass' }, 10); z += .6; continue; }
    const z1 = z + n * cell; for (let i = 0; i <= n; i++) b.box(-4.84, y0 + rows * cell / 2, z + i * cell, .28, rows * cell + .06, .05, C.dark, { ...W, grain: 'y' }); for (let r = 0; r <= rows; r++) b.span(-4.98, y0 + r * cell - .025, z, -4.695, y0 + r * cell + .025, z1, C.dark, { ...W, grain: 'z' });
    for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
      const lit = rnd() < .74, zc = z + (i + .5) * cell, yc = y0 + r * cell; b.box(-4.985, yc + cell / 2, zc, .02, cell, cell, lit ? pick([0xf0a060, 0xe89558, 0xffb878]) : 0x5a4a44, { emit: lit ? .5 : .02, house: true, step: .1 });
      const m = r === rows - 1 ? 0 : rnd() < .85 ? 1 + Math.floor(rnd() * 4) : 0; for (let k = 0; k < m; k++) bottle(-4.86 + (rnd() - .5) * .06, yc + .026, zc + (k - (m - 1) / 2) * .115, 1 + rnd() * .2, lit ? .14 : .03);
    }
    z = z1;
  }
  // ---------- the piece of wall over the screen (`cover:`, which slides up behind the board above it), and the posts it runs between
  { const { x, z, w, y0, y1, picture: q } = COVER, P = { ...W, mat: 'cover:wood', grain: 'y' }, PB = { mat: 'cover:brass' }, e = w / 2 + .055, on = (X, y, t, a, h, d, r, c, o) => soft(X, y, t, a, h, d, r, c, o);
    for (const s of [-1, 1]) b.span(-4.72, .98, z + s * e - .045, -4.49, 3.06, z + s * e + .045, C.walnut, { ...W, step: .16, grain: 'y' });
    b.span(-4.525, 3.05, z - e - .045, -4.49, 3.4, -.5, C.walnut, { ...W, step: .12, grain: 'z' }); b.span(-4.525, 3.05, -.5, -4.49, 4, z + e + .045, C.walnut, { ...W, step: .12, grain: 'z' }); for (const s of [-1, 1]) b.span(-4.72, 3.05, z + s * e - .045, -4.5, s < 0 ? 3.4 : 4, z + s * e + .045, C.walnut, { ...W, grain: 'y' });
    on(-4.485, 3.075, z, .05, .06, w + .24, .014, C.mid, { ...W, grain: 'z' }); on(-4.48, 3.118, z, .022, .014, w + .2, .005, C.brass, BR); on(-4.605, .967, z, .24, .036, w + .24, .012, C.mid, { ...GW, grain: 'z' });
    b.span(x - .02, y0, z - w / 2, x + .012, y1, z + w / 2, 0x3a2116, { ...P, step: .06 }); for (const [y, h] of [[y0 + .05, .1], [3.01, .1]]) on(x + .018, y, z, .03, h, w - .004, .008, 0x4a2a1a, { ...P, grain: 'z' }); for (const s of [-1, 1]) on(x + .018, (y0 + y1) / 2, z + s * (w / 2 - .055), .03, y1 - y0 - .004, .106, .008, 0x4a2a1a, P);
    for (const s of [-1, 1]) { const t = z + s * .95, hh = 1.42, ww = .38, m = 2.06; for (const k of [-1, 1]) { on(x + .017, m + k * hh / 2, t, .018, .024, ww + .024, .006, 0x5e3921, { ...P, grain: 'z' }); on(x + .017, m, t + k * ww / 2, .018, hh, .024, .006, 0x5e3921, P); } }
    for (const s of [-1, 1]) { on(x + .025, q.y + s * (q.h / 2 + .025), z, .042, .06, q.w + .11, .012, C.brass, PB); on(x + .025, q.y, z + s * (q.w / 2 + .025), .042, q.h + .1, .06, .012, C.brass, PB); }
    const ly = q.y + q.h / 2 + .115; b.add(new THREE.CapsuleGeometry(.015, .57, 4, 12), C.brass, { ...PB, at: [x + .044, ly, z, Math.PI / 2] }); b.add(new THREE.CapsuleGeometry(.008, .54, 4, 8), 0xffe2ac, { mat: 'cover:plain', emit: 1.5, at: [x + .044, ly - .0125, z, Math.PI / 2] }); // the picture light, flat enough to slide up past the board
    for (const s of [-.29, -.1, .1, .29]) b.lamp(x + .2, ly - .04, z + s, 0xffc27a, .34, { spread: .03, pool: true, only: 'cover:' }); }
  b.span(-5, 3.36, -4, -4.7, 4, 5, C.dark, { ...W, grain: 'z' }); b.span(-5, .92, -4, -4.62, .98, 5, C.mid, { ...GW, grain: 'z' }); b.span(-5, 0, -4, -4.68, .92, 5, C.dark, { ...W, grain: 'z' });
  for (let t = -3.68, i = 0; t < 4.9; t += .62, i++) for (const y of [.27, .69]) { soft(-4.68, y, t, .08, .38, .58, .02, pick([C.leather, 0x7c4a2c, 0x5c3524]), { mat: 'leather' }); for (const s of [-1, 1]) { soft(-4.642, y, t + s * .25, .012, .37, .035, .004, C.brass, BR); } soft(-4.635, y + .05, t, .02, .035, .1, .008, C.brass, BR); }

  // ---------- right wall: a porthole over each bench table, with cabinets of bottles and lamps between, and a buttoned bench
  for (const t of BENCH) { const y0 = 1.19, y1 = 3.2, mid = (y0 + y1) / 2, dy = PORT.y - mid, R = PORT.r, face = (g, x, c, o) => b.add(g, c, { ...o, at: [x, mid, t, 0, -Math.PI / 2, 0] });
    face(pierced(1.55, y1 - y0, 0, dy, R + .03), 5, C.wall); face(pierced(1.49, y1 - y0 - .1, 0, dy, R + .02), 4.955, C.walnut, { ...W, grain: 'y' }); b.box(4.978, y1 - .05, t, .05, .006, 1.49, C.dark, W);
    b.add(new THREE.CylinderGeometry(R, R, .3, 44, 2, true).rotateZ(Math.PI / 2).scale(1, 1, -1), 0x7a5a2c, { at: [5.1, PORT.y, t] }); b.add(new THREE.TorusGeometry(R + .025, .05, 10, 48).rotateY(Math.PI / 2), C.brass, { ...BR, at: [4.945, PORT.y, t] }); for (let k = 0; k < 8; k++) { const a = (k + .5) * .785; b.add(new THREE.SphereGeometry(.015, 8, 6), 0xf0c46a, { ...BR, at: [4.893, PORT.y + Math.sin(a) * (R + .025), t + Math.cos(a) * (R + .025)] }); }
    b.add(new THREE.CircleGeometry(R - .02, 24).rotateY(-Math.PI / 2), 0x7fcfd0, { mat: 'ghost', emit: 1, at: [5.3, PORT.y, t] }); } // stands in for the light of the sea, never drawn
  for (const { p: [x, y, z], w, h } of CABINETS) { const X = x + .012, o = { ...W, grain: 'y' }; b.span(4.975, y - h / 2, z - w / 2, 4.99, y + h / 2, z + w / 2, 0xffc27c, { emit: .5, house: true, step: .12 }); for (const s of [-1, 1]) { soft(X + .04, y, z + s * (w / 2 + .012), .2, h + .05, .03, .008, C.mid, o); soft(X + .03, y + s * (h / 2 + .01), z, .22, .035, w + .08, .008, C.mid, { ...W, grain: 'z' }); }
    soft(X + .05, y - .01, z, .16, .018, w, .004, C.light, { ...W, grain: 'z' }); for (const q of [-w / 2 + .015, -.014, .014, w / 2 - .015]) soft(4.876, y, z + q, .022, h - .03, .026, .005, C.walnut, o); for (const q of [-1, 1]) for (const e of [-1, 1]) soft(4.876, y + e * (h / 2 - .022), z + q * w / 4, .022, .028, w / 2 - .03, .005, C.walnut, W); for (const q of [-1, 1]) b.add(new THREE.SphereGeometry(.011, 10, 8), C.brass, { ...BR, at: [4.857, y - .05, z + q * .016] });
    for (const yy of [y - h / 2 + .01, y]) for (let i = 0; i < 4; i++) bottle(4.93, yy, z - .222 + i * .148 + (rnd() - .5) * .012, .98 + rnd() * .1, .16); }
  for (const z of [-1.62, ...CABINETS.map((c) => c.p[2]), 4.52]) { const p = kit(4.95, z, -Math.PI / 2), y = 2.36; p(lathe([[.03, 0], [.055, .03], [.07, .1], [.1, .15]], 18), [0, y, .14], 0xffdfa6, { emit: 1.5 }); p(lathe([[0, -.04], [.024, -.03], [.034, .005]], 14), [0, y, .14], C.brass, BR); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -.1, 0), V(0, -.1, .08), V(0, -.03, .14)]), 10, .01, 7), [0, y, 0], C.brass, BR); p(new THREE.CylinderGeometry(.045, .045, .015, 20), [0, y - .1, .01], C.brass, BR, [Math.PI / 2, 0, 0]); b.lamp(4.68, y + .22, z, 0xffbe74, .75); b.lamp(4.62, y - .14, z, 0xffbe74, .3); }
  b.span(4.72, 1.13, -1.95, 5, 1.19, 4.65, C.walnut, { ...W, grain: 'z' }); wall(4.96, 0, 4.525, 5, 3.4, 5, C.dark, W); wall(4.96, 0, -4, 5, 3.4, -1.675, C.dark, { ...W, grain: 'y' }); soft(4.965, 3.22, 1.43, .08, .06, 6.3, .012, C.mid, { ...W, grain: 'z' });
  // things along the ledge
  const vase = (x, y, t, s, c) => b.lathe([[0, 0], [.05, 0], [.085, .07], [.09, .13], [.05, .2], [.025, .24], [.035, .27]].map(([r, h]) => [r * s, h * s]), 18, c, { mat: 'glass', at: [x, y, t] });
  vase(4.84, 1.19, -1.62, .9, 0xe5d5b4);
  // a little ship's wheel on the shelf
  { const at = [4.86, 1.345, 4.52]; b.add(new THREE.TorusGeometry(.095, .013, 8, 26), C.light, { ...W, at: [...at, 0, Math.PI / 2] }); for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(.008, .008, .28, 6), C.light, { ...W, at: [...at, k * Math.PI / 4] }); b.add(new THREE.SphereGeometry(.025, 10, 8), C.brass, { ...BR, at }); }
  b.block(4.3, 0, -1.75, 5, .5, 4.6); b.span(4.36, 0, -1.72, 5, .3, 4.58, C.dark, { ...W, grain: 'z' }); for (let i = 0; i < 6; i++) soft(4.62, .4, -1.72 + 1.05 * (i + .5), .66, .2, 1.045, .06, C.bench, { mat: 'leather' });
  for (let i = 0; i < 29; i++) b.add(new THREE.CapsuleGeometry(.112, .46, 5, 10, 4), C.bench, { mat: 'leather', at: [4.86, .74, -1.61 + i * .2175, 0, 0, -.1] }); b.add(new THREE.CapsuleGeometry(.055, 6.2, 5, 10, 40), C.bench, { mat: 'leather', at: [4.86, 1.08, 1.43, Math.PI / 2] });
  for (const t of BENCH) { b.span(3.62, .71, t - .36, 4.36, .75, t + .36, 0x8a4a26, { ...GW, step: .1 }); b.lathe([[.045, 0], [.045, .68]], 12, C.iron, { at: [3.99, .03, t] }); b.lathe([[0, .03], [.2, .02], [.21, 0]].reverse(), 20, C.iron, { at: [3.99, 0, t] }); b.block(3.62, .7, t - .36, 4.36, .74, t + .36); candle(4.0, .75, t); chair(3.28, t, Math.PI * 1.5); seats.push({ x: 4.56, z: t, face: Math.PI / 2, y: .51, tall: true }); }

  // ---------- hanging light boxes
  for (const [x, y, t] of LANTERNS) { b.box(x, y, t, 1.2, .3, .3, 0xffc53d, { emit: 1.35, house: true, warm: true, step: .15 }); for (const h of [-.16, .16]) soft(x, y + h, t, 1.25, .03, .35, .01, C.iron); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(x + i * .61, y, t + j * .16, .025, .32, .025, C.iron); for (const s of [-.4, .4]) b.add(new THREE.CylinderGeometry(.006, .006, 3.8 - y - .17, 5), C.iron, { at: [x + s, (3.8 + y + .17) / 2, t] }); }

  // ---------- front wall: the door to the lobby, the same as the one on the lobby's side, and three portholes either side of it
  { const face = (g, x, y, z, c, o) => b.add(g, c, { ...o, at: [x, y, z, 0, Math.PI, 0] }), wide = 1.2, y0 = 1.06, y1 = 3.2, mid = (y0 + y1) / 2, p = kit(0, 5, Math.PI), RB = (w, h, d, r = .012) => new RoundedBoxGeometry(w, h, d, 1, r);
    wall(-5.2, 0, 5, -.9, y0, 5.2); wall(.9, 0, 5, 5.2, y0, 5.2); wall(-5.2, y1, 5, 5.2, 4, 5.2); wall(-5.2, y0, 5, -4.5, y1, 5.2); wall(4.5, y0, 5, 5.2, y1, 5.2); face(pierced(1.8, y1 - .001, 0, 1.5 - y1 / 2, .262), 0, y1 / 2, 5, C.wall);
    for (const s of [-1, 1]) for (const X of PORTS) { const x = s * X, dy = PORT.y - mid, R = PORT.r; face(pierced(wide, y1 - y0, 0, dy, R + .03), x, mid, 5, C.wall); face(pierced(wide - .06, y1 - y0 - .1, 0, dy, R + .02), x, mid, 4.955, C.walnut, { ...W, grain: 'y' }); for (const e of [-1, 1]) b.box(x + e * (wide / 2 - .03), mid, 4.978, .006, y1 - y0 - .1, .05, C.dark, W); b.box(x, y1 - .05, 4.978, wide - .06, .006, .05, C.dark, W);
      b.add(new THREE.CylinderGeometry(R, R, .3, 44, 2, true).rotateX(Math.PI / 2).scale(-1, 1, 1), 0x7a5a2c, { at: [x, PORT.y, 5.1] }); b.add(new THREE.TorusGeometry(R + .025, .05, 10, 48), C.brass, { ...BR, at: [x, PORT.y, 4.945] }); for (let k = 0; k < 8; k++) { const a = (k + .5) * .785; b.add(new THREE.SphereGeometry(.015, 8, 6), 0xf0c46a, { ...BR, at: [x + Math.cos(a) * (R + .025), PORT.y + Math.sin(a) * (R + .025), 4.893] }); }
      b.add(new THREE.CircleGeometry(R - .02, 24).rotateY(Math.PI), 0x7fcfd0, { mat: 'ghost', emit: .8, at: [x, PORT.y, 5.3] }); }
    for (const s of [-1, 1]) { const S = (x0, y0, z0, x1, y1, z1, c, o) => b.span(Math.min(s * x0, s * x1), y0, z0, Math.max(s * x0, s * x1), y1, z1, c, o); S(.72, 0, 4.96, 5, 1.0, 5, C.dark, W); S(.72, 1.0, 4.93, 5, 1.06, 5, C.mid, W); S(.72, 1.06, 4.96, .9, y1, 5, C.walnut, { ...W, grain: 'y' }); for (let i = 0; i < 3; i++) soft(s * PORTS[i], .53, 4.955, 1.1, .76, .035, .012, C.walnut, { ...W, grain: 'y' });
      for (const x of [2.1, 3.3]) { b.lathe([[.03, 0], [.055, .03], [.07, .1], [.1, .15]], 18, 0xffdfa6, { emit: 1.5, at: [s * x, 2.4, 4.8] }); b.lathe([[0, -.04], [.024, -.03], [.034, .005]], 14, C.brass, { ...BR, at: [s * x, 2.4, 4.8] }); tube([V(s * x, 2.28, 4.95), V(s * x, 2.28, 4.87), V(s * x, 2.36, 4.8)], .01, C.brass, BR, 10); } }
    for (const s of [-1, 1]) p(RB(.22, 2.5, .3), [s * .61, 1.25, -.1], C.walnut, { ...W, grain: 'y' }); p(RB(1.44, .44, .3), [0, 2.28, -.1], C.walnut, { ...W, grain: 'y' });
    door(kit(0, 4.97, Math.PI), 'fromBar'); p(new THREE.CylinderGeometry(.24, .24, .2, 40, 1, true).rotateX(Math.PI / 2).scale(-1, 1, 1), [0, 1.5, -.07], 0x7a5a2c); for (const x of [-.5, .5]) b.lamp(x, 2.5, 4.4, 0xffc98a, .5);
    b.add(new THREE.CylinderGeometry(.45, .45, .05, 48), C.brass, { ...BR, at: [0, 3.08, 4.965, Math.PI / 2] });
  }
  outside(b, power.sea);

  // ---------- the bartender's music player: a little brass-edged screen on a stand, its back to the guests
  { const { p: [x, y, z], tip, w, h } = PLAYER, p = kit(x, z, Math.PI), RB = (a, c, d, r) => new RoundedBoxGeometry(a, c, d, 2, r); p(RB(w + .04, h + .04, .03, .012), [0, y, -.02], C.walnut, GW, [tip, 0, 0]); p(RB(w + .012, h + .012, .012, .005), [0, y, -.005], C.brass, BR, [tip, 0, 0]); p(RB(.05, .16, .05, .01), [0, B.top + .09, -.05], C.brass, BR); p(RB(.24, .018, .16, .008), [0, B.top + .009, -.03], C.brass, BR); }

  // ---------- and beside it the lighting dial, let into a sloping block of the same wood that is part of the bar
  { const { p: [x, y, z], tip, r } = DIAL, p = kit(x, z, Math.PI), w = .27, foot = B.top - y - .002, n = [0, -Math.sin(tip), Math.cos(tip)], at = (d) => n.map((v, i) => v * d + (i === 1 ? y : 0)), face = (h) => (n[1] * -h - .0375) / n[2]; // face: how far forward the slope is, h above the middle of the dial
    p(slab(shape([[face(foot), foot], [face(.13), .13], [face(.13) - .03, .13], [face(.13) - .03, foot]]), w, .006).rotateY(-Math.PI / 2).translate(w / 2, 0, 0), [0, y, 0], C.walnut, { ...W, grain: 'y' }); p(new THREE.CylinderGeometry(r + .014, r + .02, .035, 44).rotateX(Math.PI / 2), at(-.02), C.brass, BR, [tip, 0, 0]); }

  // ---------- the office door
  // It opens (officedoor.js): the bar's side of it is a piece of its own, and so is the other side, standing open. The ghost fills the opening while the light is worked out
  { const p = kit(DOOR.x, DOOR.z, 0), q = kit(...STANDS); door(p, 'bar', piece(p, 'leaf')); door(() => {}, 'office', piece(q, 'back')); b.add(new THREE.PlaneGeometry(1, 2.15), 0x5a3420, { mat: 'ghost', at: [DOOR.x, 1.075, -4.19] }); b.box(DOOR.x, 0, -4.05, .96, .012, .1, C.brass, { mat: 'enamel', step: .06 }); }

  goose(kit(4.2, -3.92, 0), 2.76); b.lamp(4.2, 2.64, -3.66, 0xffc98a, 1.5);

  // ---------- a porthole by the back bar
  // That porthole's ring turns (`wheel:`), and the wall round it swings in (`flap:`) to a short passage. Shut, it is flush with the rest.
  { const { x0, x1, h, port: [px, py, pz], end } = SECRET, w = x1 - x0, old = 0x6b4a34, L = x0 - .24, R = x1 + .14, P = { ...W, mat: 'flap:wood', grain: 'y' };
    b.add(new THREE.TorusGeometry(.33, .045, 10, 40), C.brass, { mat: 'wheel:brass', at: [px, py, pz] }); for (let k = 0; k < 8; k++) b.add(new THREE.SphereGeometry(.014, 8, 6), 0xf0c46a, { mat: 'wheel:brass', at: [px + Math.cos(k * .785) * .33, py + Math.sin(k * .785) * .33, pz + .045] });
    b.span(x0 - .003, 0, -4.06, x1 + .003, h + .003, -3.9994, C.wall, { mat: 'flap:plain', step: .1 }); b.span(x0 + .02, .01, -4.08, x1 - .02, h - .02, -4.06, old, { ...P, step: .16 }); for (const y of [.4, 1.35]) b.span(x0 + .06, y, -4.11, x1 - .06, y + .12, -4.08, C.mid, { ...P, grain: 'x' });
    b.span(L, -.05, end, R, 0, -4.05, 0x745038, { mat: 'floor', step: .1, grain: 'z' }); for (const x of [L, R - .06]) b.span(x, 0, end, x + .06, h + .05, -4.2, old, { ...W, step: .14, grain: 'z' }); b.span(L, h + .01, end, R, h + .05, -4.2, old, { ...W, step: .16 }); for (const z of [-4.75, -5.3]) { for (const x of [L + .11, R - .11]) b.box(x, 1.23, z, .1, 2.46, .12, 0x7d5a40, { ...W, step: .14, grain: 'y' }); b.box((L + R) / 2, h - .07, z, R - L - .12, .14, .12, 0x7d5a40, { ...W, step: .14 }); }
    b.span(L, 0, end - .04, x0 - .02, h, end, old, { ...W, step: .14, grain: 'y' }); lamp.call(b, px, 2.1, -4.95, 0xffb866, .8, { spread: .1 }); b.lathe([[0, 0], [.05, .012], [.065, .05]], 16, 0xffe2b0, { emit: 1.1, at: [px, h - .05, -4.95] }); }

  // ---------- the anchor, lit where it hangs
  { const at = (x, y, z, ...r) => [ANCHOR[0] + x, ANCHOR[1] + y, ANCHOR[2] + z, ...r], I = 0x3b4a5c, A = { mat: 'anchor' }, L = 0x9a8a72;
    b.add(new THREE.TorusGeometry(.085, .026, 12, 32), I, { ...A, at: at(0, 0, 0) }); b.lathe([[.0, 0], [.055, 0], [.036, .8], [.05, .86], [0, .87]], 14, I, { ...A, at: at(0, -.96, 0) });
    b.add(new THREE.CylinderGeometry(.024, .024, .46, 12, 4), I, { ...A, at: at(0, -.25, 0, 0, 0, Math.PI / 2) }); for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(.05, 18, 12), I, { ...A, at: at(s * .25, -.25, 0) }); b.add(new RoundedBoxGeometry(.13, .1, .11, 2, .015), I, { ...A, at: at(0, -.25, 0) });
    const a = shape([[0, -1.13], [.2, -1.08, .33, -.9], [.38, -.8, .37, -.72], [.43, -.76], [.4, -.6, .335, -.5], [.27, -.6, .22, -.75], [.29, -.74], [.26, -.88, .06, -.94], [0, -.94], [-.06, -.94], [-.26, -.88, -.29, -.74], [-.22, -.75], [-.27, -.6, -.335, -.5], [-.4, -.6, -.43, -.76], [-.37, -.72], [-.38, -.8, -.33, -.9], [-.2, -1.08, 0, -1.13]]); b.add(slab(a, .05, .016), I, { ...A, at: at(0, 0, -.025) });
    const link = (P, t, i, s = 1) => { const m = new THREE.Matrix4().compose(P.clone().add(V(...ANCHOR)), new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), t).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? Math.PI / 2 : 0)), V(1.45, 1, 1).multiplyScalar(s)); b.add(new THREE.TorusGeometry(.0125, .0045, 6, 12), L, { ...A, at: m }); };
    const run = (P, n) => { const c = new THREE.CatmullRomCurve3(P.map((p) => V(...p))); for (let i = 0; i <= n; i++) link(c.getPointAt(i / n), c.getTangentAt(i / n), i); };
    run([[.0, -.02, .06], [-.13, -.12, .09], [-.2, -.27, .08], [-.14, -.42, .08], [0, -.55, .085], [.12, -.68, .08], [.14, -.8, .07], [.1, -.93, .07]], 34); run([[.2, -.27, .08], [.19, -.4, .08], [.08, -.54, .1], [-.05, -.66, .08], [-.11, -.76, .06]], 18); for (let y = .1, i = 0; y < .4; y += .036, i++) link(V(0, y, 0), V(0, 1, 0), i, 1.15); }

  return { b, seats };
}
