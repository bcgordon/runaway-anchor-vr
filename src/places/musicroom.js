import * as THREE from 'three';
import { K, V, W, G, BR } from './kit.js';
import * as old from '../oldworld.js'; import * as tiffany from '../tiffany.js';
import { couch as lieOn } from '../lie.js';

// The Music Room: a round glass dome past double doors in the office's far window, with the piano, a couch and two chairs.
// It is part of the office (the same place, light and sea), but its shapes are kept apart, marked `dome:`, so the headset can leave them out when you look the other way.
const PI = Math.PI, X = PI / 2, SHELL = 0x21404a;
// half an arch's outline: w is half its width, s where it starts to curve. Goes from the left foot over the top to the right foot
const arch = (w, s, n = 24, up = 6) => { const l = []; for (let i = 0; i < up; i++) l.push([-w, s * i / up]); for (let i = 0; i <= n; i++) { const a = PI * (1 - i / n); l.push([Math.cos(a) * w, s + Math.sin(a) * w]); } for (let i = up - 1; i >= 0; i--) l.push([w, s * i / up]); return l; };
const SATIN = { gloss: .06, brass: .3 }; // the doors: oiled wood, not varnished
const line = (pts, r, n = 60, k = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n, r, k);

// R: how wide the dome is, from the middle. Y: where the glass starts. H: how much higher it goes. w: half the doorway. s: where its arch begins to curve.
const R = 3.2, H = 2.75, Y = .97, w = .9, s = 2.05, HINGE = .85, OPEN = 1.5, FRONT = -3.45; // HINGE: how far from the middle the doors turn. A little in from the walls, and OPEN just short of a right angle, so an open door and its handle stay clear of the wall behind it. FRONT: the office's far window
const zc = FRONT - .35 - Math.sqrt(R * R - (w + .05) ** 2), RIB = PI * .375;
// a spot on one of the two big ribs across the room from each other, for what hangs there. side: -1 or 1
export const onRib = (side, y, out = .125) => { const r = R * Math.sqrt(1 - ((y - Y) / H) ** 2) - out; return { p: [side * Math.sin(RIB) * r, y, zc + Math.cos(RIB) * r], ry: side * RIB + PI }; };
export const MIDDLE = zc, inDome = (x, z) => Math.hypot(x, z - zc) < R - .38 || (Math.abs(x) < w - .28 && z > zc + 2.5 && z < FRONT + .35); // where you can stand
export function musicRoom(t, { lamp, power, shine, strip, line: glow, wired, bulb, lamps, low }) {
  const { b, kit, RB } = t, Z0 = FRONT, at = [0, 0, zc], rad = (y) => (y <= Y ? R : R * Math.sqrt(Math.max(0, 1 - ((y - Y) / H) ** 2))), gap = Math.asin((w + .06) / R), turn = { from: gap, sweep: 2 * PI - 2 * gap, at };
  b.set = 'dome';
  // the floor, and a low panelled wall all round under the glass
  b.add(new THREE.RingGeometry(.01, R, 84, 30).rotateX(-PI / 2), 0x7a5338, { mat: 'floor', at }); b.span(-w - .05, -.1, zc + R - .3, w + .05, -.001, Z0 + .02, 0x7a5338, { mat: 'floor', step: .06 }); b.add(new THREE.RingGeometry(2.78, 2.81, 84, 1).rotateX(-PI / 2), K.brass, { ...BR, at: [0, .004, zc] });
  b.lathe([[R, .92], [R, .6], [R, .3], [R, 0]], 90, 0x5f3b26, { ...W, grain: 'y', ...turn }); b.lathe([[R + .1, -.3], [R + .1, .3], [R + .1, .95]], 60, SHELL, turn); b.lathe([[R + .13, .92], [R + .13, .97], [R - .13, .97], [R - .13, .92], [R + .13, .92]], 90, K.light, { ...G, ...turn }); b.lathe([[R - .022, .1], [R - .022, 0]], 90, 0x4a2c1c, { ...W, ...turn });
  const n = 22; for (let i = 0; i < n; i++) { const a = gap + (i + .5) / n * (2 * PI - 2 * gap), p = kit(Math.sin(a) * (R - .006), 0, zc + Math.cos(a) * (R - .006), a + PI); old.panel(p, 0, .5, 0, .62, .6, 0x6d3822); }
  b.lathe([[R - .12, .915], [R - .12, .89]], 90, strip, { emit: glow, ...turn }); for (let i = 1; i < 8; i++) { const a = i / 8 * 2 * PI; b.lamp(Math.sin(a) * (R - .4), .82, zc + Math.cos(a) * (R - .4), 0xffb45e, .3 * power.rail, { spread: .12 }); b.lamp(Math.sin(a) * (R - .4), .82, zc + Math.cos(a) * (R - .4), 0x2a40ff, .6 * power.strip, { spread: .12 }); }
  // the glass: brass ribs up to a wooden crown
  const top = .72, ring = Math.acos(top / R), on = (a, e) => V(Math.sin(a) * R * Math.cos(e), Y + H * Math.sin(e), zc + Math.cos(a) * R * Math.cos(e)), rib = (a, r) => b.add(line(Array.from({ length: 9 }, (_, i) => on(a, ring * i / 8)), r, 26, 8), K.brass, BR);
  for (let i = 0; i < 8; i++) rib((i + .5) * PI / 4, .045); for (let i = 1; i < 8; i++) rib(i * PI / 4, .018);
  for (const e of [.02, .52, 1.0]) { const r = R * Math.cos(e), y = Y + H * Math.sin(e), half = y < s ? w + .05 : Math.sqrt(Math.max(0, (w + .05) ** 2 - (y - s) ** 2)), g = y < s + w ? Math.asin(half / r) + .01 : 0; b.add(line(Array.from({ length: 49 }, (_, i) => on(g + i / 48 * (2 * PI - 2 * g), e)), e < .1 ? .045 : .02, 110, 7), K.brass, BR); }
  const yt = Y + H * Math.sin(ring); b.add(new THREE.RingGeometry(.01, top + .02, 40, 8).rotateX(PI / 2), 0x8a5a34, { ...W, at: [0, yt, zc] }); b.add(new THREE.TorusGeometry(top, .06, 9, 48).rotateX(PI / 2), K.brass, { ...BR, at: [0, yt, zc] }); b.add(new THREE.TorusGeometry(top * .62, .018, 7, 40).rotateX(PI / 2), K.brass, { ...BR, at: [0, yt - .005, zc] });
  // a brass chandelier under the crown
  { const y = 2.72, r = .46; b.add(new THREE.TorusGeometry(r, .016, 8, 44).rotateX(PI / 2), K.brass, { ...BR, at: [0, y, zc] }); b.add(new THREE.CylinderGeometry(.009, .009, yt - y - .16, 7), K.brass, { ...BR, at: [0, (yt + y + .16) / 2, zc] }); b.add(new THREE.SphereGeometry(.05, 16, 12), K.brass, { ...BR, at: [0, y + .16, zc] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .3, x = Math.sin(a), z = Math.cos(a); b.add(line([V(0, y + .16, zc), V(x * r * .5, y + .12, zc + z * r * .5), V(x * r, y, zc + z * r)], .009, 10, 6), K.brass, BR); b.lathe([[0, 0], [.03, .002], [.045, .02], [.03, .035], [0, .036]], 14, K.brass, { ...BR, at: [x * r, y, zc + z * r] }); b.add(new THREE.SphereGeometry(.06, 16, 12), 0xffdca0, { emit: .2 + 1.0 * shine, at: [x * r, y + .085, zc + z * r] }); lamp(x * r * 1.25, y + .02, zc + z * r * 1.25, 0xffcf98, .62, { spread: .15, house: true }); } }
  // the way in: a brass arch, a short vault that runs into the dome, and a fan of glass over the doors
  const A = arch(w, s), end = (x, y, o = 0) => zc + Math.sqrt(Math.max(.3, (rad(y) + o) ** 2 - x * x)), vault = (k, out, c, o) => b.add(old.sheet(A.length - 1, 8, (i, j) => { const [x0, y0] = A[i], x = x0 * k, y = y0 > s ? s + (y0 - s) * k : y0; return [x, y, Z0 + .02 + (end(x, y) - Z0 - .02) * j / 8]; }, out), c, o); vault(1, [0, -1, 0], old.WOOD, G); vault(1.07, [0, 1, 0], SHELL, {});
  for (const [z, r, k] of [[Z0 + .06, .062, 1.045], [Z0 - .08, .02, .985]]) b.add(line(A.map(([x, y]) => V(x * k, y > s ? s + (y - s) * k : y, z)), r, 90, 9), K.brass, BR); b.add(line(A.map(([x, y]) => V(x * 1.03, y > s ? s + (y - s) * 1.03 : y, end(x * 1.03, y) - .02)), .05, 100, 9), K.brass, BR);
  for (let i = 0; i < 15; i++) { const a = PI * (i + .5) / 15, r = w * 1.045; b.add(new THREE.SphereGeometry(.017, 6, 5), 0xf0c46a, { ...BR, at: [Math.cos(a) * r, s + Math.sin(a) * r, Z0 + .125] }); }
  // the doors are drawn, and lit, standing open. main.js shuts them
  const zd = Z0 - .08; for (const k of [-1, 1]) b.add(RB(w + .02 - HINGE - .026, s, .1, .006, 1), old.WOOD, { ...W, grain: 'y', at: [k * (w + .02 + HINGE + .026) / 2, s / 2, zd] }); b.add(RB(2 * w, .09, .09, .012, 1), old.WOOD, { ...G, at: [0, s + .02, zd] }); b.add(new THREE.BoxGeometry(2 * w, .008, .096, 12, 1, 1), K.brass, { ...BR, at: [0, s - .024, zd] }); for (let i = 1; i < 6; i++) { const a = PI * i / 6; b.add(line([V(Math.cos(a) * .3, s + Math.sin(a) * .3, zd), V(Math.cos(a) * w, s + Math.sin(a) * w, zd)], .013, 3, 6), K.brass, BR); } for (const r of [.3, .62]) b.add(new THREE.TorusGeometry(r, .013, 7, 30, PI), K.brass, { ...BR, at: [0, s, zd] });
  for (const side of [-1, 1]) { const wd = HINGE - .003, h = s - .035, name = side < 0 ? 'left' : 'right', q = kit(side * HINGE, 0, zd, side < 0 ? OPEN : PI - OPEN), p = (g, a, c, o = {}, r) => q(g, a, c, { ...o, mat: `${name}:${o.mat || 'plain'}` }, r), bar = (x0, x1, y0, y1, d = .045) => p(new THREE.BoxGeometry(x1 - x0, y1 - y0, d, Math.max(1, Math.round((x1 - x0) / .14)), Math.max(1, Math.round((y1 - y0) / .14)), 1), [(x0 + x1) / 2, (y0 + y1) / 2, 0], old.WOOD, G);
    bar(.005, .1, .01, h); bar(wd - .1, wd, .01, h); bar(.1, wd - .1, h - .1, h); bar(.1, wd - .1, .01, .16); bar(.1, wd - .1, .7, .8); bar(.1, wd - .1, .16, .7, .02); for (const f of [0, PI]) old.panel(p, wd / 2, .43, f ? -.011 : .011, wd - .26, .46, 0x6d3822, { r: [0, f, 0] });
    p(new THREE.CylinderGeometry(.01, .01, h - .9, 7), [wd / 2, (h + .7) / 2, 0], K.brass, BR); for (const y of [1.18, 1.56]) p(new THREE.CylinderGeometry(.01, .01, wd - .2, 7).rotateZ(PI / 2), [wd / 2, y, 0], K.brass, BR); for (const f of [-1, 1]) { p(RB(.045, .24, .008, .003, 1), [wd - .05, 1.0, f * .026], K.brass, BR); p(line([V(0, 0, 0), V(0, .01, f * .05), V(-.03, .01, f * .06), V(-.11, .012, f * .055)], .009, 10, 7), [wd - .05, 1.03, f * .026], K.brass, BR); } for (const y of [.2, 1.0, 1.8]) p(new THREE.CylinderGeometry(.011, .011, .1, 8), [.0, y, .02], K.brass, BR); }
  // what stands in it: the middle stays clear, so the piano is in view all the way from the desk. The couch is on the left, the two chairs on the right
  const seats = [], put = (x, z, ry, make, side) => { make(kit(x, 0, z, ry)); const lie = side.length > 1 ? lieOn(x, z, ry + PI, 1.9, .5, .12) : null; for (const k of side) seats.push({ x: x + Math.cos(ry) * k + Math.sin(ry) * .06, z: z - Math.sin(ry) * k + Math.cos(ry) * .06, y: .5, face: ry + PI, lie }); };
  put(-1.72, zc + .42, X + .3, old.settee, [-.54, 0, .54]); put(1.42, zc + 1.42, -X - .62, old.readingChair, [0]); put(1.98, zc + .02, -X - .1, old.readingChair, [0]);
  t.rug(0, zc + .45, 2.0, 2.5);
  const glassOn = (key, name, x, z) => { tiffany.table(kit(x, .56, z), wired(key)); tiffany.tableLight(x, .56, z, (...q) => bulb(key, ...q)); lamps[key] = { name, p: [x, .82, z], size: [.4, .52, .4], soft: low() }; };
  // an end table at each end of the couch, with a standing lamp behind the near one. All three lamps in here are stained glass
  { const c = Math.cos(X + .3), q = Math.sin(X + .3), end = (along, back = 0) => [-1.72 + c * along - q * back, zc + .42 - q * along - c * back], r = .24; for (const k of [-1.27, 1.27]) { const [x, z] = end(k); sideTable(b, kit(x, 0, z, X + .3)); b.solids.push([x - r, z - r, x + r, z + r]); }
    { const [x, z] = end(1.27); glassOn('couch', 'The lamp by the couch', x, z); }
    { const [x, z] = end(-1.27), p = kit(x - .1, .56, z + .08, X + .6); for (const [i, k] of [[0, 0x1f4550], [1, 0x7a2a1e]]) { p(RB(.2 - i * .02, .03, .145 - i * .01, .004, 1), [0, .015 + i * .031, 0], k, {}, [0, i * .2, 0]); p(new THREE.BoxGeometry(.194 - i * .02, .022, .146 - i * .01), [.004, .015 + i * .031, .001], 0xe9dcbe, {}, [0, i * .2, 0]); }
      const q = kit(x + .1, .575, z - .1, X - .5); q(new THREE.TorusGeometry(.075, .011, 8, 26, PI), [0, .01, 0], 0x8f959c, { mat: 'metal' }, [-1.45, 0, 0]); for (const s of [-1, 1]) q(new THREE.TorusGeometry(.032, .015, 9, 22), [s * .075, .01, .03], 0x6d5a4c, {}, [1.4, 0, 0]); } // two books and the headphones
    const [x, z] = end(-1.27, .46); tiffany.standing(kit(x, 0, z), wired('standing')); tiffany.standingLight(x, z, (...q) => bulb('standing', ...q)); lamps.standing = { name: 'The standing lamp', p: [x, 1.38, z], size: [.56, .36, .56], soft: low() }; b.solids.push([x - .14, z - .14, x + .14, z + .14]); }
  sideTable(b, kit(2.12, 0, zc + .86)); glassOn('chairs', 'The lamp between the chairs', 2.12, zc + .86);
  for (const k of [-.72, -.24, .24, .72]) { const x = -1.72 + Math.cos(X + .3) * k, z = zc + .42 - Math.sin(X + .3) * k; b.solids.push([x - .37, z - .37, x + .37, z + .37]); }
  for (const [x, z, r] of [[1.42, zc + 1.42, .42], [1.98, zc + .02, .42], [2.12, zc + .86, .27]]) b.solids.push([x - r, z - r, x + r, z + r]);
  // a clock and a second lighting dial, each on a round of walnut held by one of the big ribs. The clock itself is in clocks.js
  for (const k of [-1, 1]) { const { p, ry } = onRib(k, 1.42, .06); kit(...p, ry)(new THREE.CylinderGeometry(.205, .215, .035, 48).rotateX(X), [0, 0, 0], old.WOOD, G); } const { p, ry } = onRib(1, 1.42), dial = t.dialWall(...p, ry);
  b.set = '';
  // glass you can't point or throw through: either side of the doors and over them, and all round the dome
  for (const k of [-1, 1]) b.block(Math.min(k * .95, k * 2.64), 0, Z0 - .04, Math.max(k * .95, k * 2.64), 3.8, Z0 + .12, false); b.block(-.95, s + .02, Z0 - .12, .95, 3.8, Z0 + .12, false);
  const glass = new THREE.CylinderGeometry(R, R, 3.8, 72, 1, true, gap, 2 * PI - 2 * gap).translate(0, 1.9, zc);
  return { seats, dial, glass, piano: [-.2, zc - 1.62, -X - .08], parts: { dome: { p: [0, 0, 0], shine: .3 }, left: { p: [-HINGE, 0, zd], shine: SATIN }, right: { p: [HINGE, 0, zd], shine: SATIN } }, gate: { w: HINGE, z: zd, h: s - .035, open: OPEN, ms: 1500 } };
}
// a small round table on three feet, 56 cm high
export function sideTable(b, p) { p(new THREE.CylinderGeometry(.27, .27, .025, 30, 1), [0, .5475, 0], old.WOOD, G); p(new THREE.TorusGeometry(.27, .008, 6, 34).rotateX(PI / 2), [0, .547, 0], K.brass, BR); old.turned(p, 0, .1, 0, [[.05, 0], [.03, .04], [.022, .1], [.04, .2], [.024, .32], [.035, .4], [.08, .435]], old.WOOD, G, 14); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; p(line([V(0, .16, 0), V(Math.sin(a) * .1, .12, Math.cos(a) * .1), V(Math.sin(a) * .22, .02, Math.cos(a) * .22)], .016, 8, 7), [0, 0, 0], old.DEEP, G); } }
