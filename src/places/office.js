import * as THREE from 'three';
import { tools, without, K, V, W, G, BR } from './kit.js';
import { FACE } from './shellkit.js';
import { moods } from '../moods.js';
import { recordPlayer } from '../players.js';
import { shipLantern, goose } from '../fixtures.js';
import { instrument, amp, INSTRUMENTS } from '../instruments.js';
import { typewriter as machine, MACHINES } from '../typewriters.js';
import * as old from '../oldworld.js';
import * as tiffany from '../tiffany.js'; import { BRIGHT, SHINE, soft as low } from '../lamps.js';
import { door } from '../doors.js'; import { DOOR as BARDOOR, piece } from '../officedoor.js';
import { grand, BLACK, EB, DECK, SHELF } from '../grand.js';
import { musicRoom, sideTable, inDome, MIDDLE } from './musicroom.js';
import { bookTools } from './nookkit.js';
import { UNDER } from './rec.js';

// The back office: a submarine cabin with the furniture from the real one, wrapped in glass, with the sea and its sun rays all round.
// Every picture is made up for this room (see pictures.js).

// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- office <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .26, rail: .3, sea: .45, sun: 0, rays: .4, strip: 0 },
  sunrays: { lamps: .6, rail: .25, sea: 1, sun: 1, rays: 1, strip: 0, dim: [.88, .92, .94] },
  late: { lamps: .13, rail: .1, sea: .6, sun: 0, rays: .4, strip: 0 },
  last: { lamps: .34, house: .02, rail: 0, sea: .03, sun: 0, strip: 0 }, // house: the ceiling lights, which go off
  blue: { name: 'Blue', face: ['#3448b8', '#f6f1e4'], lamps: .16, rail: 0, sea: .2, sun: 0, rays: .3, strip: 1, dim: [.42, .5, .88], water: [.7, .9, 1.6] },
});
// Where things stand: x, z and which way they face (0 is towards the door).
const P = { desk: [-1.86, -.75, Math.PI / 2], chair: [-1.04, -.75, -Math.PI / 2], dresser: [2.05, -1.62, -Math.PI / 2], music: [2.06, -.06, -Math.PI / 2], club: [-1.6, 1.5, Math.PI * .78], rug: [0, -.54, 4.0, 5.1], shelf: [-2.1, -2.62, Math.PI / 2], tower: [1.8, -2.84, -.75], clock: [2.3, 1.55, -Math.PI / 2] };
const R = 2.65, CY = 1.15, Z0 = -3.45, Z1 = 2.35, LOW = -.06, TOP = 1.34; // LOW and TOP: the side glass, as angles up the wall
const BAYS = { [-1]: [-3.3, 1.62], 1: [-3.3, .95] }; // from and to along the room: port and starboard. The clock stands where the starboard glass stops.

export function office(mood = 'sunrays') {
  const t = tools(), { b, kit, RB, soft, L } = t, seats = [], otters = [], ink = 0x2f2a28, white = 0xece8df, wood = old.WOOD, deep = old.DEEP, M = { mat: 'metal' }, power = MOODS[mood], hue = 0x3f6063;
  const house = power.house ?? 1, lamp = (x, y, z, c, p, o) => b.lamp(x, y, z, c, p * power.lamps * (o?.house ? house : 1), o);
  const wired = (name) => (f) => b.wire(name, () => f(SHINE)), bulb = (name, x, y, z, c, p, o) => b.wire(name, () => b.lamp(x, y, z, c, p * BRIGHT, o)), lamps = {}; // the lamps you can press (see lamps.js): what glows on one, and a light it throws
  const strip = power.strip ? 0x6a7cff : 0xffb866, line = 2.4 * power.strip + 1.5 * power.rail, shine = .25 + 1.15 * power.lamps;
  const SUN = V(.42, 1, -.62).normalize().toArray(), water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1));
  // a spot in the room to build furniture around: +z is its front
  const spot = ([x, z, ry]) => { const s = Math.sin(ry), c = Math.cos(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]; return { ry, at, p: kit(x, 0, z, ry), kit: (lx, y, lz, r = 0, k = 1) => { const [a, d] = at(lx, lz); return kit(a, y, d, ry + r, k); },
    pic: (kind, w, h, lx, y, lz, rx = 0, rz = 0) => { const [a, d] = at(lx, lz); t.pics.push({ kind, w, h, p: [a, y, d], r: [rx, ry, rz] }); }, lamp: (lx, y, lz, ...q) => { const [a, d] = at(lx, lz); lamp(a, y, d, ...q); },
    block: (x0, z0, x1, z1, h, y0 = 0, hard = true) => { const [a, c1] = at(x0, z0), [d, e] = at(x1, z1); b.block(Math.min(a, d), y0, Math.min(c1, e), Math.max(a, d), h, Math.max(c1, e), hard); } }; };

  // ---- the hull, with the windows left open
  { const zs = [Z0, ...Array.from({ length: 21 }, (_, i) => -3.3 + (.95 + 3.3) * i / 20), 1.1, 1.36, 1.62, 1.81, 2, Z1], as = [-.6, -.42, -.24]; for (let i = 0; i <= 8; i++) as.push(LOW + (TOP - LOW) * i / 8); for (let i = 1; i <= 7; i++) as.push(TOP + (Math.PI / 2 - TOP) * i / 7); const all = [...as, ...as.slice(0, -1).reverse().map((a) => Math.PI - a)], pos = [], nor = [], idx = [];
    for (let i = 1; i < zs.length; i++) if (zs[i] - zs[i - 1] > .3) zs.splice(i, 0, (zs[i] + zs[i - 1]) / 2);
    zs.forEach((z) => all.forEach((a) => { pos.push(Math.cos(a) * R, CY + Math.sin(a) * R, z); nor.push(-Math.cos(a), -Math.sin(a), 0); })); const n = all.length;
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = (all[j] + all[j + 1]) / 2, up = a > Math.PI / 2 ? Math.PI - a : a, z = (zs[i] + zs[i + 1]) / 2; const side = BAYS[a > Math.PI / 2 ? -1 : 1]; if (up > LOW && up < TOP && z > side[0] && z < side[1]) continue; if (a < .45 && z > 1.1 && z < 2) continue; // the second gap is the way through behind the clock
      const p = i * n + j; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.add(g, (x, y) => new THREE.Color(hue).lerp(new THREE.Color(0xa9875f), THREE.MathUtils.smoothstep(y, 2.6, 3.5) * .75).toArray());
    // and its outside, seen from the Music Room
    { const o = g.clone(), Q = o.attributes.position, N = o.attributes.normal, I = Array.from(o.index.array); for (let i = 0; i < Q.count; i++) { Q.setX(i, Q.getX(i) - N.getX(i) * .07); Q.setY(i, Q.getY(i) - N.getY(i) * .07); N.setXYZ(i, -N.getX(i), -N.getY(i), 0); } for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; o.setIndex(I); b.add(o, 0x21404a); } }
  b.add(new THREE.PlaneGeometry(4.8, Z1 - Z0, 80, 97).rotateX(-Math.PI / 2), 0x7a5338, { mat: 'floor', grain: 'z', at: [0, 0, (Z0 + Z1) / 2] }); // no underside, which nobody sees
  for (const z of [Z0 + .1, Z1 - .1]) { b.add(new THREE.TorusGeometry(R - .02, .06, 8, 44, Math.PI), K.brass, { ...BR, at: [0, CY, z] }); for (let i = 0; i < 13; i++) { const a = (i + .5) / 13 * Math.PI; b.add(new THREE.SphereGeometry(.018, 6, 5), 0xf0c46a, { ...BR, at: [Math.cos(a) * (R - .085), CY + Math.sin(a) * (R - .085), z] }); } }
  for (const z of [Z0 + .1, Z1 - .1]) for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(.06, .06, .2, 12), K.brass, { ...BR, at: [s * (R - .02), CY - .1, z] });
  for (const s of [-1, 1]) { const end = s > 0 ? .98 : Z1; b.span(s > 0 ? 2.36 : -2.56, 0, Z0 + .03, s > 0 ? 2.56 : -2.36, .92, end, 0x5f3b26, { ...W, grain: 'y', step: .16 }); b.span(s > 0 ? 2.28 : -2.64, .92, Z0 + .03, s > 0 ? 2.64 : -2.28, .97, end, K.light, { ...G, grain: 'z' }); }
  // side windows: brass round the edge, walnut bars between the panes, the sea beyond
  const on = (s, a, z, r = R - .02) => V(s * Math.cos(a) * r, CY + Math.sin(a) * r, z), curve = (s, z, r) => Array.from({ length: 9 }, (_, i) => on(s, LOW + (TOP - LOW) * i / 8, z, r));
  for (const s of [-1, 1]) { const [z0, z1] = BAYS[s]; for (const z of [z0, z1]) t.tube(curve(s, z), .045, K.brass, BR, 16, 8); for (const a of [LOW, TOP]) t.tube([on(s, a, z0), on(s, a, (z0 + z1) / 2), on(s, a, z1)], .045, K.brass, BR, 10, 8); for (const a of [LOW, TOP]) for (const z of [z0, z1]) b.add(new THREE.SphereGeometry(.062, 12, 10), K.brass, { ...BR, at: on(s, a, z).toArray() }); for (const z of s < 0 ? [-2.05, -.82, .4] : [-2.2, -1.15, -.1]) t.tube(curve(s, z), .02, K.brass, BR, 18, 7); }
  // the far end is glass too, either side of the way into the Music Room
  { for (const k of [-1, 1]) { const q = (a, c) => [Math.min(k * a, k * c), Math.max(k * a, k * c)], [x0, x1] = q(.96, 2.56), [u0, u1] = q(.96, 2.64); b.span(x0, 0, Z0 - .02, x1, .92, Z0 + .03, 0x5f3b26, { ...W, grain: 'y', step: .16 }); b.span(u0, .92, Z0 - .02, u1, .97, Z0 + .16, K.light, G); t.tube([V(k * .98, 1.0, Z0 + .08), V(k * 1.8, 1.0, Z0 + .08), V(k * (R - .04), 1.0, Z0 + .08)], .045, K.brass, BR, 10, 8); const y = 2.07; t.tube([V(k * .98, y, Z0 + .08), V(k * 1.7, y, Z0 + .08), V(k * Math.sqrt((R - .02) ** 2 - (y - CY) ** 2), y, Z0 + .08)], .02, K.brass, BR, 6, 7); }
    for (const a of [.25, .5, .75].map((v) => v * Math.PI)) { const c = Math.cos(a), n = Math.sin(a), d = 2.07 - CY, r1 = -n * d + Math.sqrt(n * n * d * d - d * d + (R - .02) ** 2); t.tube([V(c * .96, 2.07 + n * .96, Z0 + .08), V(c * (.96 + r1) / 2, 2.07 + n * (.96 + r1) / 2, Z0 + .08), V(c * r1, 2.07 + n * r1, Z0 + .08)], .02, K.brass, BR, 6, 7); } }
  const music = musicRoom(t, { lamp, power, shine, strip, line, wired, bulb, lamps, low });

  // ---- light: three domes overhead, a lamp on the desk and by the reading chair, and a blue strip under each rail and along the ceiling
  for (const z of [-2.35, -.55, 1.25]) { lamp(0, 3.45, z, 0xffcf98, 2.9, { spread: .2, house: true }); b.lathe([[0, 0], [.09, .01], [.14, .06], [.14, .09]], 22, 0xffe6bc, { emit: (.25 + 1.3 * power.lamps) * house, at: [0, 3.6, z] }); b.add(new THREE.TorusGeometry(.145, .017, 8, 28).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, 3.67, z] }); }
  for (const s of [-1, 1]) { b.span(s > 0 ? 2.285 : -2.3, .885, Z0 + .1, s > 0 ? 2.3 : -2.285, .915, s > 0 ? .95 : Z1 - .1, strip, { emit: line, step: .3 }); const q = on(s, 1.42, 0, R - .06); b.box(q.x, q.y, 0, .03, .03, Z1 - Z0 - .3, strip, { emit: line, step: .3 }); for (const z of [-2.8, -1.7, -.6, .6, ...(s < 0 ? [1.7] : [])]) { b.lamp(s * 2.18, .82, z, 0x2a40ff, .5 * power.strip, { spread: .12 }); b.lamp(q.x * .92, q.y - .08, z, 0x2a40ff, 1.5 * power.strip, { spread: .15 }); } }

  for (const s of [-1, 1]) for (const z of [-2.8, -1.7, -.6, .6, ...(s < 0 ? [1.7] : [])]) b.lamp(s * 2.18, .82, z, 0xffb45e, .3 * power.rail, { spread: .12 });
  // ship's lanterns hung from the brass arch either side of the far doors, and one at the door end over each corner
  for (const [x, z, y] of [[-1.5, Z0 + .16, 2.42], [1.5, Z0 + .16, 2.42], [-2.05, .4, 2.2], [2.05, -.1, 2.2]]) { shipLantern(b, x, y, z, CY + Math.sqrt((R - .06) ** 2 - x * x), shine); lamp(x * .9, y - .12, z + (z < -1 ? .16 : 0), 0xffc07a, .85, { spread: .1 }); }
  goose(kit(0, 0, Z1 - .02, Math.PI), 2.6, shine); lamp(0, 2.5, Z1 - .28, 0xffc98a, .55, { spread: .1 });

  // ---- the door end: the door to the bar, and the posters
  { const H = .49, gap = [-H, -1, H, 2.06], end = (g, z) => b.add(without(g.rotateY(Math.PI).translate(0, CY, 0), gap), hue, { at: [0, 0, z] }); end(new THREE.CircleGeometry(R, 72), Z1 - .01); end(new THREE.RingGeometry(.1, R, 110, 40), Z1 - .015); // the wall is left open behind the door, which stays as you leave it: officedoor.js
    for (const s of [-1, 1]) { b.span(s < 0 ? -2.4 : H, 0, Z1 - .05, s < 0 ? -H : 2.4, .92, Z1, 0x5f3b26, { ...W, grain: 'y', step: .16 }); b.span(s < 0 ? -2.4 : H, .92, Z1 - .08, s < 0 ? -H : 2.4, .97, Z1, K.light, G); }
    const p = kit(0, 0, BARDOOR.office, Math.PI); door(p, 'office', piece(p, 'leaf')); b.add(new THREE.PlaneGeometry(1, 2.15).rotateY(Math.PI), 0x5a3420, { mat: 'ghost', at: [0, 1.075, Z1 + .06] }); } // the ghost keeps the sea's light out of the opening while the light is worked out
  const wall = spot([0, Z1 - .02, Math.PI]), frame = (o, kind, w, h, lx, y, c = 0x3a2820) => { const p = o.kit(lx, y, 0); for (const s of [-1, 1]) { p(RB(w + .1, .05, .045, .008, 1), [0, s * (h / 2 + .025), .022], c); p(RB(.05, h, .045, .008, 1), [s * (w / 2 + .025), 0, .022], c); } p(new THREE.BoxGeometry(w, h, .012), [0, 0, .006], c); o.pic(kind, w, h, lx, y, .015); };
  // four posters for BC's writing, two each side of the door, each under its own brass light
  for (const [kind, x] of [['dumb', -1.87], ['letters', -1.21], ['enough', 1.21], ['meet', 1.87]]) { const w = .5, h = .75, y = 1.54, top = y + h / 2 + .15; frame(wall, kind, w, h, x, y); const p = wall.kit(x, top, 0), turn = [0, 0, Math.PI / 2]; p(new THREE.CylinderGeometry(.03, .03, .012, 18), [0, 0, .008], K.brass, BR, [Math.PI / 2, 0, 0]); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, .01), V(0, .07, .07), V(0, .055, .15)]), 12, .008, 7), [0, 0, 0], K.brass, BR); p(new THREE.CylinderGeometry(.017, .017, .36, 12), [0, .046, .155], K.brass, BR, turn); p(new THREE.CylinderGeometry(.011, .011, .32, 10), [0, .033, .157], 0xffe3b4, { emit: shine }, turn); wall.lamp(x, top - .02, .24, 0xffd2a0, .62, { spread: .1 }); }
  // a small print between the glass and the door
  { const s = -1, kind = 'print1', a = .36, z = 1.93, d = Math.cos(a) * (R - .11), y = CY + Math.sin(a) * (R - .11), q = kit(s * d, y, z, -s * Math.PI / 2), tip = [a, 0, 0]; q(RB(.47, .37, .03, .008, 1), [0, 0, 0], 0x3a2820, {}, tip); t.pics.push({ kind, w: .4, h: .297, p: [s * (d - Math.cos(a) * .018), y - Math.sin(a) * .018, z], r: [a, -s * Math.PI / 2, 0] }); }

  { const [x, z, w, d] = P.rug; b.add(new THREE.PlaneGeometry(w, d, 48, 60).rotateX(-Math.PI / 2), 0xffffff, { mat: 'carpet', ownUV: true, at: [x, .012, z] }); } // nearly wall to wall, under all the furniture
  let arm, record, screen;
  // ---- the desk, seen from the chair. The computer in the middle, the typewriter off to the right.
  { const d = spot(P.desk), { p } = d, w = 1.2, top = .765; p(RB(w * 2, .035, .8, .01), [0, .7475, 0], wood, G); old.moulding(p, w * 2 - .06, -.36, .36, .698, old.CORNICE, wood); p(RB(w * 2 - .06, .035, .72, .004, 1), [0, .716, 0], wood, G);
    { const [ww, dd] = [1.12, .33]; p(new THREE.PlaneGeometry(ww * 2, dd * 2, 24, 8).rotateX(-Math.PI / 2), [0, top + .0012, 0], old.GREEN, { mat: 'hide' }); for (const k of [.018, .03]) { const t = k < .02 ? .005 : .0018; for (const s of [-1, 1]) { p(new THREE.PlaneGeometry(ww * 2 - k * 2, t, 24, 1).rotateX(-Math.PI / 2), [0, top + .0022, s * (dd - k)], K.brass, BR); p(new THREE.PlaneGeometry(t, dd * 2 - k * 2, 1, 8).rotateX(-Math.PI / 2), [s * (ww - k), top + .0022, 0], K.brass, BR); } } } // a green leather top with a gold line tooled round it
    for (const s of [-1, 1]) { const x = s * (w - .25), q = d.kit(x, 0, 0); p(new THREE.BoxGeometry(.42, .7, .62, 3, 6, 4), [x, .35, -.01], deep, G); old.moulding(q, .42, -.32, .3, 0, old.PLINTH, wood); p(new THREE.BoxGeometry(.432, .008, .632, 3, 1, 4), [x, .084, -.01], K.brass, BR); for (let i = 0; i < 3; i++) old.drawer(p, x, .196 + i * .197, .301, .37, .175); const e = d.kit(x + s * .211, 0, -.01, s * Math.PI / 2); old.panel(e, 0, .39, 0, .54, .55, 0x5a2d1a); for (const t of [-1, 1]) old.turned(p, x + t * .2, .09, .296, [[.013, 0], [.013, .03], [.009, .04], [.012, .3], [.009, .56], [.013, .57], [.013, .6]], wood, G, 8); } p(new THREE.BoxGeometry(1.54, .4, .02, 8, 3, 1), [0, .5, -.28], deep, W); d.block(-w, -.4, w, .4, .76);
    // the computer, square in front of the chair with your eyes level with the upper half of the screen. SCREEN is the glass itself, for the day it shows a real desktop
    const SCREEN = { w: .9, h: .512, y: top + .44, z: -.194 }; p(RB(1, .02, .22, .006, 1), [0, top + .06, -.2], wood, G); for (const x of [-.46, .46]) for (const z of [-.28, -.12]) old.turned(p, x, top, z, [[.016, 0], [.018, .01], [.009, .02], [.013, .035], [.013, .05]], K.brass, BR, 10);
    p(RB(SCREEN.w + .026, SCREEN.h + .03, .028, .012), [0, SCREEN.y, -.21], ink); p(RB(.07, .14, .03, .005, 1), [0, top + .135, -.225], ink); p(RB(.28, .012, .15, .005, 1), [0, top + .076, -.2], ink); d.pic('monitor', SCREEN.w, SCREEN.h, 0, SCREEN.y, SCREEN.z);
    p(RB(.34, .018, .125, .006, 1), [0, top + .01, .14], 0x4a413b); for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) p(RB(.023, .009, .022, .003, 1), [-.146 + i * .0292, top + .023, .098 + r * .028], 0xd8cfbf); p(new THREE.SphereGeometry(.042, 16, 10).scale(.8, .5, 1.25), [.27, top + .008, .16], white);
    // to the left: the lamp, the clock and the microphone
    old.bankersLamp(d.kit(-1.0, top, -.2, .25), wired('desk')); for (const [x, y, z, c, p, spread] of [[-.985, .245, -.14, 0xffcf8c, .5, .07], [-1.0, .46, -.18, 0xbfe0a8, .16, .1]]) { const [a, e] = d.at(x, z); bulb('desk', a, top + y, e, c, p, { spread }); } { const [a, e] = d.at(-1.0, -.18); lamps.desk = { name: 'The desk lamp', p: [a, top + .19, e], size: [.24, .4, .34], soft: low() }; }
    p(RB(.15, .06, .06, .01), [-.66, top + .032, -.2], K.mid, W); d.pic('clock', .13, .044, -.66, top + .034, -.168);
    p(new THREE.CapsuleGeometry(.03, .065, 6, 14), [-.84, top + .16, .06], 0xa3322c); p(new THREE.TorusGeometry(.045, .006, 7, 24), [-.84, top + .14, .06], ink); p(new THREE.CylinderGeometry(.05, .055, .015, 22), [-.84, top + .01, .06], ink); p(new THREE.CylinderGeometry(.006, .006, .1, 8), [-.84, top + .06, .06], ink);
    // to the right: the typewriter
    d.pic('mat', .66, .62, .85, top + .003, .02, -Math.PI / 2); machine(d.kit(.86, top + .006, -.05, 0, 1.08), (kind, w, h, at, rx) => d.pic(kind, w * 1.08, h * 1.08, .86 + at[0] * 1.08, top + .006 + at[1] * 1.08, -.05 + at[2] * 1.08, rx), MACHINES.baby, true); d.pic('envelope', .22, .096, .84, top + .008, .25, -Math.PI / 2, -.07); }

  // ---- the bookcase, to the right of the desk: five shelves of books under a brass picture light. With a shelf of your own loaded, they are your books (src/shelving.js)
  const books = bookTools(t); { const o = spot(P.shelf), { p } = o, w = 1.16, dp = .33, h = 1.94, ys = [.12, .5, .86, 1.21, 1.55], side = (x) => { p(new THREE.BoxGeometry(.045, h - .1, dp, 1, 14, 3), [x, (h + .02) / 2, 0], wood, { ...G, grain: 'y' }); };
    p(new THREE.BoxGeometry(w, .1, dp, 8, 1, 3), [0, .05, 0], deep, G); old.moulding(p, w, -dp / 2, dp / 2, 0, old.PLINTH, wood); p(new THREE.BoxGeometry(w + .012, .008, dp + .012, 8, 1, 3), [0, .084, 0], K.brass, BR); p(new THREE.BoxGeometry(w - .04, h - .1, .016, 10, 16, 1), [0, (h + .02) / 2, -dp / 2 + .01], deep, W); for (const s of [-1, 1]) side(s * (w / 2 - .0225));
    p(RB(w + .05, .035, dp + .05, .008, 1), [0, h, 0], wood, G); old.moulding(p, w, -dp / 2, dp / 2, h - .055, old.CORNICE, wood); p(new THREE.BoxGeometry(w - .09, .05, .02, 8, 1, 1), [0, h - .045, dp / 2 - .012], wood, G);
    for (const s of [-1, 1]) { old.turned(p, s * (w / 2 - .022), .1, dp / 2 + .004, [[.019, 0], [.019, .05], [.012, .065], [.016, .5], [.012, 1.0], [.016, 1.4], [.012, 1.7], [.019, 1.715], [.019, 1.78]], wood, G, 10); const e = o.kit(s * w / 2, 0, 0, s * Math.PI / 2); for (const [y, v] of [[.5, .66], [1.36, .9]]) old.panel(e, 0, y, 0, dp - .08, v, 0x5a2d1a); }
    for (const [i, y] of ys.entries()) { const top = ys[i + 1] ?? h - .06; if (i) { p(new THREE.BoxGeometry(w - .09, .024, dp - .03, 14, 1, 3), [0, y - .012, .005], wood, G); p(new THREE.BoxGeometry(w - .09, .004, .004, 8, 1, 1), [0, y - .012, dp / 2 - .009], K.brass, BR); } books.row(p, -w / 2 + .05, w / 2 - .05, y, top - y - .03, { z: .03, d: .17, flat: .05, gaps: .035 }); }
    p(new THREE.CylinderGeometry(.014, .014, .62, 12).rotateZ(Math.PI / 2), [0, h + .05, dp / 2 + .1], K.brass, BR); p(new THREE.CylinderGeometry(.009, .009, .58, 10).rotateZ(Math.PI / 2), [0, h + .043, dp / 2 + .1], 0xffe2ac, { emit: .2 + 1.2 * power.lamps }); for (const s of [-1, 1]) t.tube([[s * .22, h + .015, dp / 2 - .02], [s * .22, h + .06, dp / 2 + .03], [s * .22, h + .055, dp / 2 + .1]].map(([x, y, z]) => { const [a, c] = o.at(x, z); return V(a, y, c); }), .006, K.brass, BR, 10, 6);
    for (const x of [-.24, .24]) { o.lamp(x, h + .01, dp / 2 + .16, 0xffcf8c, .42, { spread: .08 }); o.lamp(x, 1.0, dp / 2 + .5, 0xffcf8c, .3, { spread: .15 }); } o.block(-w / 2 - .02, -dp / 2, w / 2 + .02, dp / 2 + .02, h); }

  // ---- the desk chair
  { old.captainsChair(spot(P.chair).p);
    const [x, z] = P.chair; seats.push({ x, z, y: .52, face: P.chair[2] + Math.PI }); b.solids.push([x - .18, z - .18, x + .18, z + .18]); }

  // ---- the baby grand, in the Music Room with its lid open to the couch. A lamp stands by the low notes. The two otters sit on the shelf by the high notes, looking at whoever plays.
  { b.set = 'dome'; const o = spot(music.piano); grand(o.p, RB, shine); o.pic('harp', 1.46, 1.26, 0, .892, -.53, -Math.PI / 2); o.lamp(0, DECK + .27, .05, 0xffcf94, .42, { spread: .1 });
    for (const [name, x, z, r] of [['big', .52, -.075, -.45], ['small', .6, .075, -.45]]) { const [a, d] = o.at(x, z); otters.push({ name, p: [a, DECK, d], ry: music.piano[2] + r }); }
    { const [x, z] = o.at(-.53, -.04); tiffany.table(o.kit(-.53, DECK, -.04), wired('piano')); tiffany.tableLight(x, DECK, z, (...q) => bulb('piano', ...q)); lamps.piano = { name: 'The lamp on the piano', p: [x, DECK + .26, z], size: [.4, .52, .4], soft: low() }; } // stained glass, by the low notes
    o.block(-.73, SHELF, .73, .35, DECK); o.block(-.73, -1.12, 0, SHELF, DECK); o.block(0, -.6, .73, SHELF, DECK);
    old.bench(o.kit(0, 0, .74), .62, BLACK, EB); const [x, z] = o.at(0, .76); seats.push({ x, z, y: .52, face: music.piano[2] }); b.solids.push([x - .17, z - .3, x + .17, z + .3]); b.set = ''; }

  for (const s of [-1, 1]) b.span(s < 0 ? -2.4 : 2.28, 0, Z0 + .02, s < 0 ? -2.28 : 2.4, .07, s < 0 ? Z1 - .02 : .98, 0x4a2c1c, { ...W, grain: 'z', step: .4 }); // skirting, closing the crack where the hull meets the floor
  // ---- the corner tower: four typewriters, one above the other on a slim open stand
  { const o = spot(P.tower), { p } = o, wd = .5, dp = .42, y0 = .1, gap = .36; for (const s of [-1, 1]) for (const q of [-1, 1]) { const turns = [[.013, .04], [.013, y0]]; for (let i = 0; i < 3; i++) { const y = y0 + gap * i; turns.push([.014, y + .012], [.009, y + .022], [.0125, y + .04], [.0125, y + .3], [.009, y + .315], [.014, y + .33]); } turns.push([.013, y0 + gap * 3 + .02], [.013, y0 + gap * 3 + .035]); const x = s * (wd / 2 - .02), z = q * (dp / 2 - .02); old.turned(p, x, 0, z, turns, wood, G, 10); old.turned(p, x, 0, z, [[.012, 0], [.02, .012], [.02, .026], [.012, .04]], K.brass, BR, 10); p(new THREE.SphereGeometry(.018, 10, 8), [x, y0 + gap * 3 + .048, z], K.brass, BR); }
    ['olive', 'green', 'grey', 'orange'].forEach((name, i) => { const y = y0 + gap * i, turn = [.1, -.07, .08, -.1][i], [mx, mz] = o.at(0, .005), m = spot([mx, mz, P.tower[2] + turn]); p(RB(wd, .02, dp, .007, 1), [0, y - .01, 0], wood, G); p(RB(wd + .012, .006, dp + .012, .002, 1), [0, y - .012, 0], K.brass, BR); machine(m.kit(0, y, 0), (kind, w, h, at, rx) => m.pic(kind, w, h, at[0], y + at[1], at[2], rx), MACHINES[name]);
      if (i < 3) { p(RB(wd - .08, .008, .012, .003, 1), [0, y + gap - .025, dp / 2 - .03], 0xffd59a, { emit: shine }); o.lamp(0, y + gap - .05, dp / 2 - .02, 0xffc98a, .2, { spread: .1 }); } });
    o.block(-wd / 2, -dp / 2, wd / 2, dp / 2, 1.3); }

  // ---- the dresser, with a record player that works, the screen that runs it, and a model boat. deck.js does the moving.
  { const o = spot(P.dresser), { p } = o; p(new THREE.BoxGeometry(1.24, .67, .4, 9, 5, 3), [0, .335, 0], deep, G); old.moulding(p, 1.24, -.2, .2, 0, old.PLINTH, wood); p(new THREE.BoxGeometry(1.252, .008, .412, 9, 1, 3), [0, .084, 0], K.brass, BR); old.moulding(p, 1.24, -.2, .2, .642, old.CORNICE, wood); p(RB(1.3, .03, .44, .008, 1), [0, .685, 0], wood, G); for (let i = 0; i < 3; i++) { old.drawer(p, (i - 1) * .39, .56, .201, .36, .13); old.panel(p, (i - 1) * .39, .29, .201, .36, .37); p(new THREE.SphereGeometry(.012, 10, 8), [(i - 1) * .39 + (i < 1 ? .15 : -.15), .3, .222], K.brass, BR); } for (const s of [-1, 1]) old.turned(p, s * .597, .09, .196, [[.015, 0], [.015, .03], [.01, .04], [.014, .27], [.01, .5], [.015, .51], [.015, .55]], wood, G, 8);
    o.block(-.66, -.22, .66, .22, .7);
    const s = .85, [x, z] = o.at(-.37, 0); ({ arm, record } = recordPlayer(t, 'type', x, .7, z, P.dresser[2], s));
    { const w = .45, h = .306, tip = -.3, sx = .155, sz = -.03, y = .7 + .185, q = o.kit(sx, y, sz), r = [tip, 0, 0], back = (d) => [0, Math.sin(tip) * d, -Math.cos(tip) * d]; q(RB(w + .04, h + .04, .026, .011), back(.018), K.walnut, G, r); q(RB(w + .012, h + .012, .01, .004, 1), back(.005), K.brass, BR, r); q(RB(.05, .16, .03, .008), [0, -.095, -.075], K.brass, BR, [-.12, 0, 0]); q(RB(.22, .016, .16, .007), [0, -.177, -.05], K.brass, BR); const [a, c] = o.at(sx, sz); screen = { p: [a, y, c], r: [tip, P.dresser[2]], w, h }; }
    const boat = o.kit(.52, .7, .02, .25, .5); boat(new THREE.SphereGeometry(.2, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, .32, .3), [0, .1, 0], 0x8a3324); boat(new THREE.CircleGeometry(.2, 24).rotateX(-Math.PI / 2).scale(1, 1, .3), [0, .1, 0], K.light, W); boat(new THREE.CylinderGeometry(.005, .007, .5, 8), [.02, .35, 0], K.mid, W); const sail = (pts) => { const s = new THREE.Shape(); pts.forEach(([q, y]) => s.lineTo(q, y)); return new THREE.ExtrudeGeometry(s, { depth: .003, bevelEnabled: false }); }; boat(sail([[0, 0], [-.2, .02], [0, .42]]), [.01, .16, 0], K.cream); boat(sail([[0, 0], [.16, 0], [0, .34]]), [.03, .15, 0], K.cream); boat(RB(.14, .02, .08, .005, 1), [0, .01, 0], K.dark, W); }

  // ---- BC's own guitars and ukuleles on one low stand, then the amp with the little red ukulele leaning on it
  { const o = spot(P.music), { p } = o; p(RB(1.36, .06, .34, .012), [-.14, .05, .02], wood, G); p(RB(1.34, .03, .32, .006, 1), [-.14, .015, .02], deep, G); p(new THREE.BoxGeometry(1.366, .005, .346, 10, 1, 3), [-.14, .05, .02], K.brass, BR); p(RB(1.34, .05, .05, .018), [-.14, .5, -.17], old.HIDE, { mat: 'hide' }); for (const x of [-.79, .51]) { old.turned(p, x, .08, -.17, [[.026, 0], [.026, .03], [.016, .05], [.024, .2], [.016, .34], [.026, .37], [.026, .45], [.014, .46]], wood, G, 12); p(new THREE.SphereGeometry(.022, 12, 9), [x, .555, -.17], K.brass, BR); } p(RB(1.32, .03, .02, .006, 1), [-.14, .09, .165], wood, G);
    const stand = (kind, lx, y, lz, tip = -.2, lean = 0) => { const q = o.kit(lx, y, lz), T = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, 0, lean)), to = (a) => V(...a).applyMatrix4(T).toArray();
      instrument((g, a, c, m = {}, r) => { if (r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r))); q(g, to(a), c, m, [tip, 0, lean]); }, (w, h, a) => { const [x, v, z] = to(a); o.pic(kind, w, h, lx + x, y + v, lz + z, tip, lean); }, INSTRUMENTS[kind]); };
    stand('cedar', -.68, .085, .1); stand('sunburst', -.335, .085, .1); stand('mahogany', .005, .085, .1); stand('blue', .3, .085, .08); amp(o.kit(.82, 0, -.03)); stand('cherry', .78, .012, .3, -.36, .07);
    p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.65, .378, .1), V(.62, .3, .16), V(.6, .05, .2), V(.62, .008, .36), V(.8, .008, .42), V(.9, .02, .36), V(.86, .05, .29)]), 40, .0045, 7), [0, 0, 0], 0x1b1b1d); o.block(-.82, -.2, .54, .2, .9); o.block(.58, -.16, 1.06, .34, .45); }

  // ---- the reading chair to sit and look at it all from, with its footstool and a stained-glass lamp
  { const [x, z, ry] = P.club, o = spot(P.club), at = .81, [fx, fz] = o.at(0, at); old.readingChair(o.p); seats.push({ x: x + Math.sin(ry) * .06, z: z + Math.cos(ry) * .06, y: .5, face: ry + Math.PI }); b.solids.push([x - .42, z - .42, x + .42, z + .42]);
    old.footstool(o.kit(0, 0, at)); b.solids.push([fx - .27, fz - .25, fx + .27, fz + .25]);
    const lx = -2.05, lz = .82; tiffany.standing(kit(lx, 0, lz), wired('reading')); tiffany.standingLight(lx, lz, (...q) => bulb('reading', ...q)); lamps.reading = { name: 'The Tiffany lamp', p: [lx, 1.38, lz], size: [.56, .36, .56], soft: low() }; b.solids.push([lx - .14, lz - .14, lx + .14, lz + .14]); }

  // ---- an end table at the chair's other side, for a drink and what you are reading
  { const [x, z] = spot(P.club).at(-.74, .06), p = kit(x, 0, z, P.club[2]); sideTable(b, p); b.solids.push([x - .24, z - .24, x + .24, z + .24]); books.stack(p, -.09, .56, -.07, 2, .8); }

  // ---- the grandfather clock, on a stretch of panelling. The clock and the panel behind it (`flap:`) swing out together, and there is a way through.
  const DOOR = { w: .9, h: 2.05 }; { const o = spot(P.clock), { p } = o, { w, h } = DOOR, top = 2.36, F = (g, at, c, k = {}, r) => p(g, at, c, { ...k, mat: `flap:${k.mat || 'plain'}` }, r), wide = (x0, x1, y0, y1, z0, z1, c, k = G) => p(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, Math.max(1, Math.round((x1 - x0) / .12)), Math.max(1, Math.round((y1 - y0) / .12)), 3), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], c, k);
    wide(-.585, -w / 2, 0, top, -.3, 0, wood); wide(w / 2, .75, 0, top, -.3, 0, wood); wide(-w / 2, w / 2, h, top, -.3, 0, wood); old.panel(p, 0, (h + top) / 2 - .02, 0, .8, .2, 0x6d3822);
    for (const x of [-.517, .517]) { for (const [y, v] of [[.52, .78], [1.5, 1.02]]) old.panel(p, x, y, .001, .1, v, 0x6d3822, { edge: .016, up: .008 }); wide(x - .062, x + .062, 0, .1, 0, .022, deep); wide(x - .062, x + .062, 2.03, 2.07, 0, .016, K.brass, BR); }
    old.moulding(p, 1.335, -.02, .0, top - .02, [[0, 0], [.012, .008], [.02, .03], [.05, .055], [.058, .08], [.058, .095]].map(([a, y]) => [a, y]), wood); wide(-.64, .8, top + .055, top + .075, -.3, .05, wood);
    // the panel that opens, and the clock on it
    F(new THREE.BoxGeometry(w - .006, h - .004, .03, 8, 18, 1), [0, h / 2, -.017], wood, G); for (const s of [-1, 1]) { old.panel(F, s * .345, .5, -.001, .16, .74, 0x6d3822, { edge: .016, up: .008 }); old.panel(F, s * .345, 1.46, -.001, .16, 1.04, 0x6d3822, { edge: .016, up: .008 }); } old.longcase(F); const c = old.CLOCK, [a, d] = o.at(0, c.z); t.pics.push({ kind: 'longcase', w: c.w, h: c.h, p: [a, c.y, d], r: [0, P.clock[2], 0], piece: 'flap' });
    lamp(1.86, 2.25, 1.55, 0xffcf94, .3, { spread: .1 }); o.block(-w / 2, 0, w / 2, .24, 2.2); }

  // ---- the lights: a brass ship's dial, like the one that rings the engine room
  const dial = t.dialWall(.742, 1.42, Z1 - .075, Math.PI);

  const cells = { hide: .028, plain: .02, metal: .02, brass: .011 }; // how fine each surface stays from the other room
  const ground = (x, z) => (Math.abs(x) < 2.15 && z > Z0 + .3 && z < Z1 - .25) || inDome(x, z) ? 0 : null; seats.push(...music.seats);
  return { ...t, piano: music.piano, lamps, backs: books.backs, seats, otters, thin: { room: { mid: [0, 1.5, -.55], far: 4.1, cells, only: (x, z) => z > -2.4 }, dome: { mid: [0, 1.5, MIDDLE], far: 4.3, cells, only: (x, z) => z < -4.9 } }, // each room, drawn with fewer triangles while you are in the other one
    // the grandfather clock and the panelling round it are waxed, not varnished: `calm` and the flap's own shine
    gate: music.gate, dials: [music.dial], walls: [music.glass], floors: [[-2.2, Z0 + .1, 2.2, Z1 - .1], [-.9, MIDDLE + 2.6, .9, Z0 + .1]], rounds: [[0, MIDDLE, 3]], dome: MIDDLE, parts: { ...music.parts, arm, leaf: { p: [BARDOOR.wide / 2, 0, BARDOOR.office + BARDOOR.thick], shine: { wood: .25, enamel: .3, plain: .3, brass: .8 } }, flap: { p: [P.clock[0], 0, P.clock[1] + DOOR.w / 2], shine: { gloss: .14, brass: .6 } } }, record, deck: { screen }, sill: [P.clock[0] - .27, P.clock[1] - .3, 2.4, P.clock[1] + .3], ground, size: R, exposure: 1.6, deep: power.deep, fill: power.fill || [.026, .03, .03].map((f) => f * (mood === 'blue' ? .6 : 1)), shine: { min: [-2.5, 0, Z0], max: [2.5, 3.7, Z1], eye: [0, 1.5, .1], amount: .8, calm: { min: [1.72, -.1, P.clock[1] - .85], max: [2.6, 2.6, P.clock[1] + .85], k: .18 } },
    sun: { dir: SUN, color: [2.6, 2.9, 2.3].map((c) => c * power.sun), soft: .05 }, sky: { low: water([.2, .5, .52]), high: water([.6, 1.0, .92]), sea: water([.05, .16, .19]) }, aquarium: { p: [0, 1.2, -3.4], r: 9.6, span: 2, clear: [0, .75], /* the bar is there */ dir: SUN, shafts: [[-1.3, -8.2, .7], [.9, -8.6, .6], [-.5, -6.4, .6], [1.5, -6.9, .5], [-2, -6.6, .45], [-1.2, -1.3, .6], [.9, -1.5, .5], [-.9, .3, .5], [.35, .9, .7], [.2, -.6, .45], [1.0, 1.3, .4], [-.3, 1.5, .55]] },
    swing: { to: 'bar', name: 'The Runaway Anchor.' }, // the door to it
    // the grandfather clock opens: press it and its hands go to five. way: the opening. peek: where the room behind stands, seen from here
    secret: { to: 'shell', clock: { ms: 2600 }, flap: { open: 1.85, ms: 2400 }, way: { p: [P.clock[0] - .02, DOOR.h / 2, P.clock[1]], ry: P.clock[2], size: [DOOR.w, DOOR.h, .5] }, peek: { p: [P.clock[0] + .3 + FACE + .3, 0, P.clock[1]], ry: -Math.PI / 2 }, found: 'The hands go round to five, and the clock swings open on the Mind Palace.', seal: { p: [2.338, 1.03, P.clock[1]], size: [.004, 2.06, .93] } },
    // the back corner of the rug hides a trapdoor to the den (src/trapdoor.js). hole: the opening. left: where the rug's edge is by the bookcase. reach: how far along each edge it rolls. board: the colour of the floor
    trap: { to: 'rec', rug: [...P.rug, 48, 60], hole: [-1.84, -3.04, -1.18, -2.48], left: -1.9, reach: [2.15, 1.12], board: 0x7a5338, ms: 2600, peek: { p: [.21, -UNDER, -1.41], ry: Math.PI }, found: 'The corner of the rug rolls back. There is a trapdoor under it, and a ladder going down.' },
    moods: MOODS, dial, doors: [], spots: { start: [0, 1.75, 0], shell: [1.35, 1.35, 1], rec: [-.55, -2.1, Math.PI] } };
}
