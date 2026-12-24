import * as THREE from 'three';
import { tools, K, V, W, G, BR } from './kit.js';
import { moods } from '../moods.js';
import { shipLantern, goose } from '../fixtures.js';
import { instrument, amp, INSTRUMENTS } from '../instruments.js';
import { typewriter as machine, MACHINES } from '../typewriters.js';

// The back office: a submarine cabin with the furniture from the real one, wrapped in glass, with the sea and its sun rays all round.
// Every picture is made up for this room (see pictures.js).

// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- office <mood>`.
export const MOODS = moods({
  evening: { lamps: 1, rail: 1, sea: .35, sun: .1, rays: .4, strip: 0, dim: [.7, .73, .76] },
  sunrays: { lamps: .6, rail: .25, sea: 1, sun: 1, rays: 1, strip: 0, dim: [.88, .92, .94] },
  late: { lamps: .24, rail: .2, sea: .38, sun: .06, rays: .35, strip: 0 },
  last: { lamps: .34, house: .02, rail: 0, sea: .03, sun: 0, strip: 0 }, // house: the ceiling lights, which go off
  blue: { name: 'Blue', face: ['#3448b8', '#f6f1e4'], lamps: .16, rail: 0, sea: .2, sun: 0, rays: .3, strip: 1, dim: [.42, .5, .88], water: [.7, .9, 1.6] },
});
// Where things stand: x, z and which way they face (0 is towards the door).
const P = { desk: [-1.66, -.55, Math.PI / 2], chair: [-.84, -.55, -Math.PI / 2], piano: [.1, -1.9, 0], dresser: [1.85, -.62, -Math.PI / 2], music: [1.86, .92, -Math.PI / 2], club: [-1.5, 1.6, Math.PI * .78], rug: [.3, .35], tower: [1.63, -1.8, -.7], dial: [1.34, .14] };
const R = 2.45, CY = 1.15, Z0 = -2.35, Z1 = 2.35, BAYS = [[-2.2, 1.62]], LOW = -.06, TOP = 1.34; // the side glass: from and to along the room, and as angles up the wall

export function office(mood = 'sunrays') {
  const t = tools(), { b, kit, RB, soft, L } = t, seats = [], otters = [], ink = 0x2f2a28, white = 0xece8df, wood = 0x5f3b26, M = { mat: 'metal' }, power = MOODS[mood], hue = 0x3f6063;
  const house = power.house ?? 1, lamp = (x, y, z, c, p, o) => b.lamp(x, y, z, c, p * power.lamps * (o?.house ? house : 1), o);
  const strip = power.strip ? 0x6a7cff : 0xffb866, line = 2.4 * power.strip + 1.5 * power.rail, shine = .25 + 1.15 * power.lamps;
  const SUN = V(.42, 1, -.62).normalize().toArray(), water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1));
  // a spot in the room to build furniture around: +z is its front
  const spot = ([x, z, ry]) => { const s = Math.sin(ry), c = Math.cos(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]; return { ry, at, p: kit(x, 0, z, ry), kit: (lx, y, lz, r = 0, k = 1) => { const [a, d] = at(lx, lz); return kit(a, y, d, ry + r, k); },
    pic: (kind, w, h, lx, y, lz, rx = 0, rz = 0) => { const [a, d] = at(lx, lz); t.pics.push({ kind, w, h, p: [a, y, d], r: [rx, ry, rz] }); }, lamp: (lx, y, lz, ...q) => { const [a, d] = at(lx, lz); lamp(a, y, d, ...q); },
    block: (x0, z0, x1, z1, h, y0 = 0, hard = true) => { const [a, c1] = at(x0, z0), [d, e] = at(x1, z1); b.block(Math.min(a, d), y0, Math.min(c1, e), Math.max(a, d), h, Math.max(c1, e), hard); } }; };

  // ---- the hull, with the windows left open
  { const zs = [Z0, ...BAYS.flatMap(([a, c]) => Array.from({ length: 25 }, (_, i) => a + (c - a) * i / 24)), Z1], as = [-.6, -.42, -.24]; for (let i = 0; i <= 8; i++) as.push(LOW + (TOP - LOW) * i / 8); for (let i = 1; i <= 7; i++) as.push(TOP + (Math.PI / 2 - TOP) * i / 7); const all = [...as, ...as.slice(0, -1).reverse().map((a) => Math.PI - a)], pos = [], nor = [], idx = [];
    for (let i = 1; i < zs.length; i++) if (zs[i] - zs[i - 1] > .3) zs.splice(i, 0, (zs[i] + zs[i - 1]) / 2);
    zs.forEach((z) => all.forEach((a) => { pos.push(Math.cos(a) * R, CY + Math.sin(a) * R, z); nor.push(-Math.cos(a), -Math.sin(a), 0); })); const n = all.length;
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = (all[j] + all[j + 1]) / 2, up = a > Math.PI / 2 ? Math.PI - a : a, z = (zs[i] + zs[i + 1]) / 2; if (up > LOW && up < TOP && BAYS.some(([c, d]) => z > c && z < d)) continue; const p = i * n + j; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.add(g, (x, y) => new THREE.Color(hue).lerp(new THREE.Color(0xa9875f), THREE.MathUtils.smoothstep(y, 2.6, 3.5) * .75).toArray()); }
  b.span(-2.2, -.1, Z0, 2.2, 0, Z1, 0x7a5338, { mat: 'floor', step: .06, grain: 'z' });
  for (const z of [Z0 + .1, Z1 - .1]) { b.add(new THREE.TorusGeometry(R - .02, .06, 8, 44, Math.PI), K.brass, { ...BR, at: [0, CY, z] }); for (let i = 0; i < 13; i++) { const a = (i + .5) / 13 * Math.PI; b.add(new THREE.SphereGeometry(.018, 6, 5), 0xf0c46a, { ...BR, at: [Math.cos(a) * (R - .085), CY + Math.sin(a) * (R - .085), z] }); } }
  for (const z of [Z0 + .1, Z1 - .1]) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(.06, .06, .2, 12), K.brass, { ...BR, at: [s * (R - .02), CY - .1, z] });
  for (const s of [-1, 1]) { b.span(s > 0 ? 2.16 : -2.36, 0, Z0 + .03, s > 0 ? 2.36 : -2.16, .92, Z1, wood, { ...W, grain: 'y', step: .16 }); b.span(s > 0 ? 2.08 : -2.44, .92, Z0 + .03, s > 0 ? 2.44 : -2.08, .97, Z1, K.light, { ...G, grain: 'z' }); }
  // side windows: brass round the edge, walnut bars between the panes, the sea beyond
  const on = (s, a, z, r = R - .02) => V(s * Math.cos(a) * r, CY + Math.sin(a) * r, z), curve = (s, z, r) => Array.from({ length: 9 }, (_, i) => on(s, LOW + (TOP - LOW) * i / 8, z, r));
  for (const s of [-1, 1]) for (const [z0, z1] of BAYS) { for (const z of [z0, z1]) t.tube(curve(s, z), .045, K.brass, BR, 16, 8); for (const a of [LOW, TOP]) t.tube([on(s, a, z0), on(s, a, (z0 + z1) / 2), on(s, a, z1)], .045, K.brass, BR, 10, 8); for (const a of [LOW, TOP]) for (const z of [z0, z1]) b.add(new THREE.SphereGeometry(.062, 12, 10), K.brass, { ...BR, at: on(s, a, z).toArray() }); for (const z of [-.95, .35]) t.tube(curve(s, z), .02, K.brass, BR, 18, 7); }
  // the far end is one great pane, down to a ledge behind the piano
  b.span(-2.36, 0, Z0 - .02, 2.36, .92, Z0 + .03, wood, { ...W, grain: 'y', step: .16 }); b.span(-2.44, .92, Z0 - .02, 2.44, .97, Z0 + .16, K.light, G); for (const x of [-.95, .95]) t.tube([V(x, .97, Z0 + .08), V(x, 2, Z0 + .08), V(x, CY + Math.sqrt((R - .02) ** 2 - x * x), Z0 + .08)], .02, K.brass, BR, 6, 7); t.tube([V(-R + .04, 1.0, Z0 + .08), V(0, 1.0, Z0 + .08), V(R - .04, 1.0, Z0 + .08)], .045, K.brass, BR, 10, 8);

  // ---- light: two domes overhead, a lamp on the desk and by the club chair, and a blue strip under each rail and along the ceiling
  for (const z of [-1.2, 1.2]) { lamp(0, 3.25, z, 0xffcf98, 2.9, { spread: .2, house: true }); b.lathe([[0, 0], [.09, .01], [.14, .06], [.14, .09]], 22, 0xffe6bc, { emit: (.25 + 1.3 * power.lamps) * house, at: [0, 3.4, z] }); b.add(new THREE.TorusGeometry(.145, .017, 8, 28).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, 3.47, z] }); }
  for (const s of [-1, 1]) { b.span(s > 0 ? 2.085 : -2.1, .885, Z0 + .1, s > 0 ? 2.1 : -2.085, .915, Z1 - .1, strip, { emit: line, step: .3 }); const q = on(s, 1.42, 0, R - .06); b.box(q.x, q.y, 0, .03, .03, Z1 - Z0 - .3, strip, { emit: line, step: .3 }); for (const z of [-1.7, -.6, .6, 1.7]) { b.lamp(s * 1.98, .82, z, 0x2a40ff, .5 * power.strip, { spread: .12 }); b.lamp(q.x * .92, q.y - .08, z, 0x2a40ff, 1.5 * power.strip, { spread: .15 }); } }

  for (const s of [-1, 1]) for (const z of [-1.7, -.6, .6, 1.7]) b.lamp(s * 1.98, .82, z, 0xffb45e, .3 * power.rail, { spread: .12 });
  // ship's lanterns hung from the brass arch either side of the piano, and one at the door end over each corner
  for (const [x, z, y] of [[-1.5, Z0 + .16, 2.42], [1.5, Z0 + .16, 2.42], [-1.86, .35, 2.2], [1.86, .35, 2.2]]) { shipLantern(b, x, y, z, CY + Math.sqrt((R - .06) ** 2 - x * x), shine); lamp(x * .9, y - .12, z + (z < -1 ? .16 : 0), 0xffc07a, .85, { spread: .1 }); }
  goose(kit(0, 0, Z1 - .02, Math.PI), 2.32, shine); lamp(0, 2.24, Z1 - .28, 0xffc98a, .55, { spread: .1 });

  // ---- the door end: a hatch in place of a door, and the posters
  b.add(new THREE.CircleGeometry(R, 72).rotateY(Math.PI), hue, { at: [0, CY, Z1 - .01] }); b.add(new THREE.RingGeometry(.1, R, 110, 40).rotateY(Math.PI), hue, { at: [0, CY, Z1 - .015] }); b.span(-2.2, 0, Z1 - .05, 2.2, .92, Z1, wood, { ...W, grain: 'y', step: .16 }); b.span(-2.2, .92, Z1 - .08, 2.2, .97, Z1, K.light, G);
  { const s = new THREE.Shape(), w = .46, h = 2.02; s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h - w); s.absarc(0, h - w, w, 0, Math.PI, false); s.lineTo(-w, 0); const p = kit(0, 0, Z1, Math.PI), edge = [V(-.52, 0, .1), V(-.52, .8, .1), V(-.52, h - w, .1)]; for (let i = 1; i < 12; i++) { const a = Math.PI * (1 - i / 12); edge.push(V(Math.cos(a) * .52, h - w + Math.sin(a) * .52, .1)); } edge.push(V(.52, h - w, .1), V(.52, .8, .1), V(.52, 0, .1));
    p(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 18 }), [0, 0, .07], 0x1e3f5c); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 60, .055, 9), [0, 0, 0], K.brass, BR); p(new THREE.TorusGeometry(.17, .03, 9, 36), [0, 1.52, .12], K.brass, BR); t.pics.push({ kind: 'port', w: .34, h: .34, p: [0, 1.52, Z1 - .125], r: [0, Math.PI, 0] }); p(new THREE.TorusGeometry(.13, .014, 8, 30), [0, .98, .19], K.brass, BR); for (let i = 0; i < 3; i++) p(new THREE.CylinderGeometry(.009, .009, .26, 7).rotateZ(i * Math.PI / 3), [0, .98, .19], K.brass, BR); p(new THREE.CylinderGeometry(.022, .03, .09, 12).rotateX(Math.PI / 2), [0, .98, .15], K.brass, BR); }
  const wall = spot([0, Z1 - .02, Math.PI]), frame = (o, kind, w, h, lx, y, c = 0x3a2820) => { const p = o.kit(lx, y, 0); for (const s of [-1, 1]) { p(RB(w + .1, .05, .045, .008, 1), [0, s * (h / 2 + .025), .022], c); p(RB(.05, h, .045, .008, 1), [s * (w / 2 + .025), 0, .022], c); } p(new THREE.BoxGeometry(w, h, .012), [0, 0, .006], c); o.pic(kind, w, h, lx, y, .015); };
  // four posters for BC's writing, two each side of the door, each under its own brass light
  for (const [kind, x] of [['dumb', -1.65], ['letters', -.99], ['enough', .99], ['meet', 1.65]]) { const w = .5, h = .75, y = 1.54, top = y + h / 2 + .15; frame(wall, kind, w, h, x, y); const p = wall.kit(x, top, 0), turn = [0, 0, Math.PI / 2]; p(new THREE.CylinderGeometry(.03, .03, .012, 18), [0, 0, .008], K.brass, BR, [Math.PI / 2, 0, 0]); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, .01), V(0, .07, .07), V(0, .055, .15)]), 12, .008, 7), [0, 0, 0], K.brass, BR); p(new THREE.CylinderGeometry(.017, .017, .36, 12), [0, .046, .155], K.brass, BR, turn); p(new THREE.CylinderGeometry(.011, .011, .32, 10), [0, .033, .157], 0xffe3b4, { emit: shine }, turn); wall.lamp(x, top - .02, .24, 0xffd2a0, .62, { spread: .1 }); }
  // two small prints between the glass and the door
  for (const [s, kind] of [[-1, 'print1'], [1, 'print2']]) { const a = .36, z = 1.93, d = Math.cos(a) * (R - .11), y = CY + Math.sin(a) * (R - .11), q = kit(s * d, y, z, -s * Math.PI / 2), tip = [a, 0, 0]; q(RB(.47, .37, .03, .008, 1), [0, 0, 0], 0x3a2820, {}, tip); t.pics.push({ kind, w: .4, h: .297, p: [s * (d - Math.cos(a) * .018), y - Math.sin(a) * .018, z], r: [a, -s * Math.PI / 2, 0] }); }

  t.rug(...P.rug, 2.3, 2.1); let arm, record, screen;
  // ---- the desk, seen from the chair. The computer in the middle, the typewriter off to the right.
  { const d = spot(P.desk), { p } = d, w = 1.2, top = .765; p(RB(w * 2, .045, .8, .014), [0, .742, 0], wood, G); for (const s of [-1, 1]) { p(new THREE.BoxGeometry(.4, .69, .62, 3, 5, 4), [s * (w - .24), .36, -.01], 0x563522, { ...W, grain: 'y' }); for (let i = 0; i < 3; i++) { p(RB(.35, .19, .02, .008, 1), [s * (w - .24), .16 + i * .215, .305], 0x6a432b, W); p(new THREE.CapsuleGeometry(.008, .08, 4, 8).rotateZ(Math.PI / 2), [s * (w - .24), .16 + i * .215, .325], K.brass, BR); } } p(new THREE.BoxGeometry(1.54, .4, .02, 8, 3, 1), [0, .52, -.28], 0x563522, W); d.block(-w, -.4, w, .4, .76);
    // the computer, square in front of the chair with your eyes level with the upper half of the screen. SCREEN is the glass itself, for the day it shows a real desktop
    const SCREEN = { w: .9, h: .512, y: top + .44, z: -.194 }; p(RB(1, .02, .22, .006, 1), [0, top + .06, -.2], K.light, W); for (const x of [-.46, .46]) p(RB(.02, .05, .2, .004, 1), [x, top + .025, -.2], K.light, W);
    p(RB(SCREEN.w + .026, SCREEN.h + .03, .028, .012), [0, SCREEN.y, -.21], ink); p(RB(.07, .14, .03, .005, 1), [0, top + .135, -.225], ink); p(RB(.28, .012, .15, .005, 1), [0, top + .076, -.2], ink); d.pic('monitor', SCREEN.w, SCREEN.h, 0, SCREEN.y, SCREEN.z);
    p(RB(.34, .018, .125, .006, 1), [0, top + .01, .14], 0x4a413b); for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) p(RB(.023, .009, .022, .003, 1), [-.146 + i * .0292, top + .023, .098 + r * .028], 0xd8cfbf); p(new THREE.SphereGeometry(.042, 16, 10).scale(.8, .5, 1.25), [.27, top + .008, .16], white);
    // to the left: the lamp, the clock and the microphone
    p(L([[.055, 0], [.065, .1], [.062, .27]], 26), [-1.04, top + .05, -.22], 0xffc98a, { emit: .12 + .75 * power.lamps }); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; p(new THREE.CylinderGeometry(.005, .005, .36, 7), [-1.04 + Math.sin(a) * .073, top + .18, -.22 + Math.cos(a) * .073], K.light, W); } d.lamp(-.94, top + .42, -.1, 0xffc07a, .8, { spread: .15 });
    p(RB(.15, .06, .06, .01), [-.66, top + .032, -.2], K.mid, W); d.pic('clock', .13, .044, -.66, top + .034, -.168);
    p(new THREE.CapsuleGeometry(.03, .065, 6, 14), [-.84, top + .16, .06], 0xa3322c); p(new THREE.TorusGeometry(.045, .006, 7, 24), [-.84, top + .14, .06], ink); p(new THREE.CylinderGeometry(.05, .055, .015, 22), [-.84, top + .01, .06], ink); p(new THREE.CylinderGeometry(.006, .006, .1, 8), [-.84, top + .06, .06], ink);
    // to the right: the typewriter
    d.pic('mat', .66, .62, .85, top + .003, .02, -Math.PI / 2); machine(d.kit(.86, top + .006, -.05, 0, 1.08), (kind, w, h, at, rx) => d.pic(kind, w * 1.08, h * 1.08, .86 + at[0] * 1.08, top + .006 + at[1] * 1.08, -.05 + at[2] * 1.08, rx), MACHINES.baby, true); d.pic('envelope', .22, .096, .84, top + .008, .25, -Math.PI / 2, -.07); }

  { const c = spot(P.chair), { p } = c, hide = 0x8a4f30, o = { mat: 'leather' }; p(RB(.5, .09, .48, .04), [0, .47, 0], hide, o); p(RB(.46, .46, .08, .04), [0, .82, -.22], hide, o, [-.14, 0, 0]); for (const s of [-1, 1]) { p(RB(.05, .035, .32, .015), [s * .27, .68, -.02], wood, G); p(new THREE.CylinderGeometry(.012, .012, .2, 8), [s * .27, .57, .08], K.brass, BR); } p(new THREE.CylinderGeometry(.025, .03, .35, 12), [0, .27, 0], K.brass, BR); for (let i = 0; i < 5; i++) { const a = i * 1.257; p(RB(.035, .03, .25, .01, 1), [Math.sin(a) * .12, .08, Math.cos(a) * .12], wood, W, [0, a, 0]); p(new THREE.SphereGeometry(.028, 10, 8), [Math.sin(a) * .24, .028, Math.cos(a) * .24], ink); }
    const [x, z] = P.chair; seats.push({ x, z, y: .52, face: P.chair[2] + Math.PI }); b.solids.push([x - .18, z - .18, x + .18, z + .18]); }

  // ---- the piano: walnut, with the music, the two otters and the headphones on top
  { const o = spot(P.piano), { p } = o, body = 0x4a2e20; p(RB(1.42, .16, .42, .015), [0, .68, 0], body, G); for (const s of [-1, 1]) p(RB(.06, .66, .36, .01), [s * .66, .33, 0], body, W); p(RB(1.3, .34, .03, .008, 1), [0, .4, -.14], body, W); p(RB(1.36, .02, .15, .004, 1), [0, .752, .13], 0xf4f1e6); for (let i = 1; i < 52; i++) p(new THREE.BoxGeometry(.0016, .003, .15), [-.68 + i * 1.36 / 52, .763, .13], 0x8a8478); for (let i = 0; i < 51; i++) if (![2, 6].includes(i % 7)) p(new THREE.BoxGeometry(.013, .014, .09), [-.68 + (i + 1) * 1.36 / 52, .77, .1], 0x161517); p(RB(1.42, .09, .22, .01), [0, .8, -.1], body, G);
    p(RB(.62, .24, .015, .005, 1), [0, .95, -.13], body, G, [-.2, 0, 0]); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .98, -.17), V(0, 1.16, -.18), V(0, 1.2, -.1), V(0, 1.17, -.05)]), 14, .007, 7), [0, 0, 0], K.brass, BR); p(new THREE.CylinderGeometry(.022, .022, .34, 14, 1, false, 0, Math.PI * 2), [0, 1.175, -.045], K.brass, BR, [0, 0, Math.PI / 2]); p(new THREE.CylinderGeometry(.013, .013, .3, 10), [0, 1.158, -.036], 0xffe3b4, { emit: shine }, [0, 0, Math.PI / 2]); o.lamp(0, 1.12, .06, 0xffcf94, .42, { spread: .1 }); for (const x of [-.11, .11]) o.pic('sheet', .19, .247, x, .967, -.112, -.2); for (const [name, x, z, r] of [['big', -.585, -.09, .1], ['small', -.4, -.085, .22]]) { const [a, d] = o.at(x, z); otters.push({ name, p: [a, .845, d], ry: P.piano[2] + r }); } const q = o.kit(.5, .86, -.1, -.3); q(new THREE.TorusGeometry(.075, .011, 8, 26, Math.PI), [0, .01, 0], 0x8f959c, M, [-1.45, 0, 0]); for (const s of [-1, 1]) q(new THREE.TorusGeometry(.032, .015, 9, 22), [s * .075, .01, .03], 0x6d5a4c, {}, [1.4, 0, 0]);
    o.block(-.72, -.22, .72, .22, .85); const st = o.kit(0, 0, .58); st(RB(.6, .08, .32, .03), [0, .47, 0], 0x9c4a28, { mat: 'velvet' }); for (const i of [-1, 1]) for (const j of [-1, 1]) st(RB(.035, .44, .035, .006, 1), [i * .25, .22, j * .12], body, W); const [x, z] = o.at(0, .6); seats.push({ x, z, y: .52, face: P.piano[2] }); b.solids.push([x - .17, z - .17, x + .17, z + .17]); }

  for (const s of [-1, 1]) b.span(s < 0 ? -2.2 : 2.08, 0, Z0 + .02, s < 0 ? -2.08 : 2.2, .07, Z1 - .02, 0x4a2c1c, { ...W, grain: 'z', step: .4 }); // skirting, closing the crack where the hull meets the floor
  // ---- the corner tower: four typewriters, one above the other on a slim open stand
  { const o = spot(P.tower), { p } = o, wd = .5, dp = .42, y0 = .1, gap = .36; for (const s of [-1, 1]) for (const q of [-1, 1]) { p(new THREE.CylinderGeometry(.011, .011, y0 + gap * 3 + .05, 10, 6), [s * (wd / 2 - .02), (y0 + gap * 3 + .05) / 2, q * (dp / 2 - .02)], K.brass, BR); p(new THREE.SphereGeometry(.019, 12, 9), [s * (wd / 2 - .02), y0 + gap * 3 + .06, q * (dp / 2 - .02)], K.brass, BR); }
    ['olive', 'green', 'grey', 'orange'].forEach((name, i) => { const y = y0 + gap * i, turn = [.1, -.07, .08, -.1][i], [mx, mz] = o.at(0, .005), m = spot([mx, mz, P.tower[2] + turn]); p(RB(wd, .02, dp, .007, 1), [0, y - .01, 0], wood, G); machine(m.kit(0, y, 0), (kind, w, h, at, rx) => m.pic(kind, w, h, at[0], y + at[1], at[2], rx), MACHINES[name]);
      if (i < 3) { p(RB(wd - .08, .008, .012, .003, 1), [0, y + gap - .025, dp / 2 - .03], 0xffd59a, { emit: shine }); o.lamp(0, y + gap - .05, dp / 2 - .02, 0xffc98a, .2, { spread: .1 }); } });
    o.block(-wd / 2, -dp / 2, wd / 2, dp / 2, 1.3); }

  // ---- the dresser, with a record player that works, the screen that runs it, and a model boat. deck.js does the moving.
  { const o = spot(P.dresser), { p } = o; p(RB(1.24, .6, .4, .012), [0, .37, 0], 0x563522, W); p(RB(1.3, .03, .44, .008, 1), [0, .685, 0], wood, G); for (let i = 0; i < 3; i++) for (const y of [.5, .21]) { p(RB(.38, .25, .02, .008, 1), [(i - 1) * .41, y, .2], 0x6a432b, W); p(new THREE.SphereGeometry(.014, 10, 8), [(i - 1) * .41, y, .22], K.brass, BR); } o.block(-.66, -.22, .66, .22, .7);
    const s = .85, lx = -.37, [x, z] = o.at(lx, 0), [rx, rz] = o.at(lx - .06 * s, 0); t.turntable(x, .7, z, P.dresser[2], s, false); arm = t.tonearm(x, .7, z, P.dresser[2], s); record = { p: [rx, .7 + .142 * s, rz], s };
    { const w = .45, h = .306, tip = -.3, sx = .155, sz = -.03, y = .7 + .185, q = o.kit(sx, y, sz), r = [tip, 0, 0], back = (d) => [0, Math.sin(tip) * d, -Math.cos(tip) * d]; q(RB(w + .04, h + .04, .026, .011), back(.018), K.walnut, G, r); q(RB(w + .012, h + .012, .01, .004, 1), back(.005), K.brass, BR, r); q(RB(.05, .16, .03, .008), [0, -.095, -.075], K.brass, BR, [-.12, 0, 0]); q(RB(.22, .016, .16, .007), [0, -.177, -.05], K.brass, BR); const [a, c] = o.at(sx, sz); screen = { p: [a, y, c], r: [tip, P.dresser[2]], w, h }; }
    const boat = o.kit(.52, .7, .02, .25, .5); boat(new THREE.SphereGeometry(.2, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, .32, .3), [0, .1, 0], 0x8a3324); boat(new THREE.CircleGeometry(.2, 24).rotateX(-Math.PI / 2).scale(1, 1, .3), [0, .1, 0], K.light, W); boat(new THREE.CylinderGeometry(.005, .007, .5, 8), [.02, .35, 0], K.mid, W); const sail = (pts) => { const s = new THREE.Shape(); pts.forEach(([q, y]) => s.lineTo(q, y)); return new THREE.ExtrudeGeometry(s, { depth: .003, bevelEnabled: false }); }; boat(sail([[0, 0], [-.2, .02], [0, .42]]), [.01, .16, 0], K.cream); boat(sail([[0, 0], [.16, 0], [0, .34]]), [.03, .15, 0], K.cream); boat(RB(.14, .02, .08, .005, 1), [0, .01, 0], K.dark, W); }

  // ---- BC's own guitars and ukuleles on one low stand, then the amp with the little red ukulele leaning on it
  { const o = spot(P.music), { p } = o; p(RB(1.36, .06, .34, .012), [-.14, .05, .02], 0x563522, W); p(RB(1.36, .05, .05, .012), [-.14, .5, -.17], 0x563522, W); for (const x of [-.79, .51]) p(RB(.05, .5, .05, .01), [x, .26, -.17], 0x563522, W); p(RB(1.32, .03, .02, .006, 1), [-.14, .09, .165], 0x563522, W);
    const stand = (kind, lx, y, lz, tip = -.2, lean = 0) => { const q = o.kit(lx, y, lz), T = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, 0, lean)), to = (a) => V(...a).applyMatrix4(T).toArray();
      instrument((g, a, c, m = {}, r) => { if (r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r))); q(g, to(a), c, m, [tip, 0, lean]); }, (w, h, a) => { const [x, v, z] = to(a); o.pic(kind, w, h, lx + x, y + v, lz + z, tip, lean); }, INSTRUMENTS[kind]); };
    stand('cedar', -.68, .085, .1); stand('sunburst', -.335, .085, .1); stand('mahogany', .005, .085, .1); stand('blue', .3, .085, .08); amp(o.kit(.82, 0, -.03)); stand('cherry', .78, .012, .3, -.36, .07);
    p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.65, .378, .1), V(.62, .3, .16), V(.6, .05, .2), V(.62, .008, .36), V(.8, .008, .42), V(.9, .02, .36), V(.86, .05, .29)]), 40, .0045, 7), [0, 0, 0], 0x1b1b1d); o.block(-.82, -.2, .54, .2, .9); o.block(.58, -.16, 1.06, .34, .45); }

  // ---- a club chair to sit and look at it all from, with a lamp
  { const [x, z, ry] = P.club, o = spot(P.club), { p } = o, c = 0xa9512c, v = { mat: 'leather' }; p(RB(.68, .2, .66, .06), [0, .26, 0], c, v); p(RB(.5, .16, .52, .06), [0, .4, .05], 0xb65a32, v); p(RB(.7, .55, .18, .08), [0, .62, -.29], c, v, [-.12, 0, 0]); for (const s of [-1, 1]) { p(RB(.15, .34, .62, .07), [s * .32, .46, .01], c, v); for (const q of [-1, 1]) p(new THREE.CylinderGeometry(.02, .014, .16, 10), [s * .27, .08, q * .25], K.brass, BR); } seats.push({ x: x + Math.sin(ry) * .06, z: z + Math.cos(ry) * .06, y: .5, face: ry + Math.PI }); b.solids.push([x - .36, z - .36, x + .36, z + .36]);
    // its footstool, where your heels land
    { const at = .76, q = o.kit(0, 0, at); q(RB(.54, .13, .4, .05), [0, .25, 0], c, v); q(RB(.5, .1, .36, .045), [0, .345, 0], 0xb65a32, v); q(new THREE.SphereGeometry(.014, 10, 8), [0, .395, 0], c, v); for (const i of [-1, 1]) for (const j of [-1, 1]) q(new THREE.CylinderGeometry(.02, .014, .2, 10), [i * .2, .1, j * .13], K.brass, BR); const [fx, fz] = o.at(0, at); b.solids.push([fx - .24, fz - .22, fx + .24, fz + .22]); }
    const lx = -1.88, lz = z - .62; b.lathe([[.13, 0], [.13, .02], [.013, .04], [.013, 1.32]], 20, K.brass, { ...BR, at: [lx, 0, lz] }); b.lathe([[.17, 1.27], [.1, 1.5]], 24, 0xffdca0, { emit: .15 + 1.05 * power.lamps, at: [lx, 0, lz] }); lamp(lx, 1.22, lz, 0xffc98a, .9, { spread: .15 }); lamp(lx, 1.6, lz, 0xffc98a, .5, { spread: .15 }); b.solids.push([lx - .1, lz - .1, lx + .1, lz + .1]); }

  // ---- the lights: a brass ship's dial, like the one that rings the engine room
  const [dx, dz] = P.dial, dial = t.dialStand(dx, dz, -Math.atan2(dx, 1.45 - dz));

  const ground = (x, z) => Math.abs(x) < 1.95 && z > Z0 + .3 && z < Z1 - .25 ? 0 : null;
  return { ...t, seats, otters, parts: { arm }, record, deck: { screen }, ground, size: R, exposure: 1.6, deep: power.deep, fill: power.fill || [.026, .03, .03].map((f) => f * (mood === 'blue' ? .6 : 1)), shine: { min: [-2.3, 0, Z0], max: [2.3, 3.5, Z1], eye: [0, 1.5, .2], amount: .8 }, 
    sun: { dir: SUN, color: [2.6, 2.9, 2.3].map((c) => c * power.sun), soft: .05 }, sky: { low: water([.2, .5, .52]), high: water([.6, 1.0, .92]), sea: water([.05, .16, .19]) }, aquarium: { p: [0, 1.2, -.3], r: 7, dir: SUN, shafts: [[-.9, .3, .5], [.35, .9, .7], [.2, -.6, .45], [1.0, 1.3, .4], [-.3, 1.5, .55]] },
    moods: MOODS, first: 'sunrays', dial, doors: [{ to: 'bar', at: 'office', name: 'Back to the bar', box: [-.56, 0, Z1 - .24, .56, 2.1, Z1] }], spots: { start: [0, 1.75, 0] } };
}
