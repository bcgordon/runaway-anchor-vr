import * as THREE from 'three';
import { tools, V, K, W, G, BR } from './kit.js';
import { moods } from '../moods.js';
import { couch as lieOn } from '../lie.js';

// Where the elevator lands: a long submarine lounge with a big window at the far end,
// a door to the bar on the left and a door to the listening room on the right.
const R = 2.45, CY = 1.15, Z0 = -4.4, Z1 = 3.9, LIFT = 2.95, DOOR = .35, SUN = V(.16, .75, -.9).normalize().toArray(); // DOOR: how far along the two doors are
// How strong each kind of light is. Each mood has its own file in src/light, so after a change here run `npm run bake -- landing <mood>`.
export const MOODS = moods({
  whiskey: { lamps: .2, pool: .5, sea: .45, rays: .4 },
  sunrays: { lamps: .34, sea: 1.5, sun: 1, rays: 1, dim: [1, 1, 1] },
  late: { lamps: .17, sea: 1, rays: 0 },
  last: { lamps: .03, pool: .32, sea: .02 }, // pool: the lamps by the doors and the elevator, and the one in the helmet, which stay on
});
export function landing(mood = 'whiskey') {
  const t = tools(), { b, kit, soft, RB } = t, seats = [], power = MOODS[mood], sunny = !!power.sun, water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1)), tint = (h) => new THREE.Color(h).multiply(new THREE.Color(...(power.water || [1, 1, 1])));
  { const lamp = b.lamp, add = b.add; b.lamp = (x, y, z, c, p, o) => lamp.call(b, x, y, z, o?.sea ? tint(c) : c, p * (o?.sea ? power.sea : o?.pool && power.pool || power.lamps), o); b.add = (g, c, o = {}) => add.call(b, g, c, o.emit && !o.sea ? { ...o, emit: o.emit * (.35 + .65 * power.lamps) } : o); }
  for (const z of [-3.1, -1.2, 1.4]) { b.lamp(0, 3.3, z, 0xffcf98, 2.0, { spread: .15 }); b.lathe([[0, .0], [.07, .01], [.1, .05], [.1, .07]], 20, 0xffe6bc, { emit: 1.6, at: [0, 3.44, z] }); b.add(new THREE.TorusGeometry(.105, .014, 8, 26).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, 3.49, z] }); }
  { const g = new THREE.CylinderGeometry(R, R, Z1 - Z0, 56, 42, true).rotateX(Math.PI / 2).translate(0, CY, (Z0 + Z1) / 2), N = g.attributes.normal; g.index.array.reverse(); for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; b.add(g, 0x24424c); }
  b.span(-2.2, -.1, Z0, 2.2, 0, Z1, 0x6d4a35, { mat: 'floor', step: .1, grain: 'z' });
  const ribs = [-4.25, -3.0, -1.75, -.55, 1.25, 2.1]; for (const z of ribs) { b.add(new THREE.TorusGeometry(R - .02, .06, 8, 44, Math.PI), K.brass, { ...BR, at: [0, CY, z] }); for (let i = 0; i < 13; i++) { const a = (i + .5) / 13 * Math.PI; b.add(new THREE.SphereGeometry(.018, 6, 5), 0xf0c46a, { ...BR, at: [Math.cos(a) * (R - .085), CY + Math.sin(a) * (R - .085), z] }); } }

  // the window
  b.add(new THREE.RingGeometry(1.42, 3, 72, 10), 0x2d5560, { at: [0, CY + .32, Z0 + .02] }); b.add(new THREE.TorusGeometry(1.46, .1, 12, 72), K.brass, { ...BR, at: [0, CY + .32, Z0 + .04] }); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; b.add(new THREE.SphereGeometry(.034, 8, 6), 0xf0c46a, { ...BR, at: [Math.cos(a) * 1.46, CY + .32 + Math.sin(a) * 1.46, Z0 + .14] }); }
  if (!sunny) b.add(new THREE.CircleGeometry(1.5, 32), tint(0x7fdcdc), { mat: 'ghost', emit: 1.5 * power.sea, sea: true, at: [0, CY + .32, Z0 - .5] }); b.lamp(0, 1.6, Z0 + .6, 0x8ff0f0, 2.4, { spread: .7, sea: true });

  // walnut sides with a rail, broken by the doors
  for (const s of [-1, 1]) for (const [z0, z1] of [[Z0 + .05, DOOR - .72], [DOOR + .72, Z1]]) { b.span(s > 0 ? 2.16 : -2.36, 0, z0, s > 0 ? 2.36 : -2.16, 1.18, z1, K.walnut, { ...W, grain: 'y' }); b.span(s > 0 ? 2.1 : -2.38, 1.18, z0, s > 0 ? 2.38 : -2.1, 1.22, z1, K.light, { ...G, grain: 'z' }); }
  // portholes: on the left you see the bar across the water, on the right the listening room
  for (const s of [-1, 1]) for (const z of [-3.62, -2.37, -1.15, 1.68]) { const a = .36, d = Math.cos(a) * (R - .05), y = CY + Math.sin(a) * (R - .05), q = kit(s * d, y, z, -s * Math.PI / 2), tip = [a, 0, 0], small = z > 0 ? .19 : .27; q(new THREE.CylinderGeometry(small + .05, small + .05, .05, 40), [0, 0, 0], K.dark, {}, [Math.PI / 2 + a, 0, 0]); q(new THREE.TorusGeometry(small + .02, .035, 10, 44), [0, 0, .03], K.brass, BR, tip); for (let i = 0; i < 8; i++) { const u = i * .785, v = new THREE.Vector3(Math.cos(u) * (small + .02), Math.sin(u) * (small + .02), .035).applyEuler(new THREE.Euler(...tip)); q(new THREE.SphereGeometry(.013, 6, 5), [v.x, v.y, v.z + .03], 0xf0c46a, BR); } t.pics.push({ kind: 'port', w: small * 2, h: small * 2, p: [s * (d - Math.cos(a) * .032), y - Math.sin(a) * .032, z], r: [a, -s * Math.PI / 2, 0], view: s < 0 ? 'bar' : 'club', at: [.5 - s * (z - DOOR) / 8.6, .5] }); b.lamp(s * (d - .35), y - .1, z, 0x8ff0f0, .22, { spread: .15 }); }

  // two doors, each in the colours of the room behind it
  const door = (s, paint, trim) => { const p = kit(s * 2.17, 0, DOOR, -s * Math.PI / 2); p(RB(1.44, 2.5, .3, .02), [0, 1.25, -.1], K.walnut, { ...W, grain: 'y' }); p(new THREE.BoxGeometry(1.0, 2.06, .05, 8, 14, 1), [0, 1.03, .06], paint);
    for (const x of [-.54, .54]) p(RB(.09, 2.14, .1, .02), [x, 1.07, .08], K.brass, BR); p(RB(1.17, .09, .1, .02), [0, 2.12, .08], K.brass, BR); for (const [y, h] of [[.5, .72]]) for (const [x, yy, w, hh] of [[0, y + h / 2, .74, .025], [0, y - h / 2, .74, .025], [-.37, y, .025, h], [.37, y, .025, h]]) p(RB(w, hh, .02, .006, 1), [x, yy, .09], trim, BR);
    p(new THREE.TorusGeometry(.03, .012, 8, 20), [.41, 1.02, .12], K.brass, BR); p(new THREE.CylinderGeometry(.045, .045, .02, 20), [.41, 1.02, .09], K.brass, BR, [Math.PI / 2, 0, 0]); p(new THREE.TorusGeometry(.262, .022, 8, 44), [0, 1.5, .09], K.brass, BR);
    p(RB(1.36, .32, .07, .02), [0, 2.38, .1], K.brass, BR); for (const x of [-.5, .5]) b.lamp(s * 1.6, 2.35, DOOR + x, 0xffc98a, .7, { spread: .12, pool: true }); };
  door(-1, 0x1e3f5c, K.brass); door(1, 0xb23a22, K.brass);
  t.pics.push({ kind: 'seal', w: .5, h: .5, p: [-2.075, 1.5, DOOR], r: [0, Math.PI / 2, 0] }, { kind: 'oym', w: .5, h: .5, p: [2.075, 1.5, DOOR], r: [0, -Math.PI / 2, 0] }, { kind: 'toBar', w: 1.29, h: .26, p: [-2.03, 2.38, DOOR], r: [0, Math.PI / 2, 0] }, { kind: 'toClub', w: 1.29, h: .26, p: [2.03, 2.38, DOOR], r: [0, -Math.PI / 2, 0] });

  // somewhere to sit and look out
  for (const s of [-1, 1]) { t.couch(s * 1.66, 0, -2.45, -s * Math.PI / 2, 2.6, 0x1f6f78, 0x267f88); const lie = lieOn(s * 1.66, -2.45, s * Math.PI / 2, 2.6, .48); for (const d of [-.72, 0, .72]) seats.push({ x: s * 1.5, z: -2.45 + d, y: .48, face: s * Math.PI / 2, wide: true, lie }); }
  t.cushion(-1.68, .46, -3.2, Math.PI / 2, K.red); t.cushion(1.68, .46, -1.65, -Math.PI / 2, K.gold); t.cushion(1.68, .46, -3.25, -Math.PI / 2, K.cream);
  b.block(-2.2, 0, -3.75, -1.25, .8, -1.15); b.block(1.25, 0, -3.75, 2.2, .8, -1.15);
  t.rug(0, -2.35, 2.1, 2.7); b.lathe([[0, .38], [.42, .38], [.44, .365], [.42, .35], [.05, .34], [.05, .05], [.24, .03], [.25, 0]].reverse(), 36, K.walnut, { ...G, at: [0, 0, -2.35] }); b.block(-.36, 0, -2.71, .36, .4, -1.99);
  const helmet = divingHelmet(t, 0, .38, -2.35, !!power.pool);
  // a brass telescope by the glass
  { const p = kit(.72, 0, Z0 + .62, .5); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(.72, 1.08, Z0 + .62), new THREE.Vector3(.72 + Math.sin(a) * .3, 0, Z0 + .62 + Math.cos(a) * .3)), 6, .017, 7), K.walnut, G); } p(new THREE.CylinderGeometry(.034, .05, .5, 20), [0, 1.2, -.1], K.brass, BR, [-1.35, 0, 0]); p(new THREE.CylinderGeometry(.024, .024, .3, 16), [0, 1.13, .22], K.walnut, G, [-1.35, 0, 0]); p(new THREE.CylinderGeometry(.034, .034, .05, 16), [0, 1.1, .37], K.brass, BR, [-1.35, 0, 0]); b.block(.46, 0, Z0 + .37, .98, 1.3, Z0 + .89); }
  // a bench pulled back from the glass far enough for your knees, facing the sea
  { const z = Z0 + .84, x = -.44; soft(x, .3, z, 1.3, .1, .42, .03, K.walnut, G); for (const s of [-.55, .55]) soft(x + s, .13, z, .08, .26, .36, .02, K.walnut, W); soft(x, .4, z, 1.26, .12, .4, .05, 0x1f6f78, { mat: 'velvet' }); b.block(x - .65, 0, z - .2, x + .65, .4, z + .2); for (const s of [-.31, .31]) seats.push({ x: x + s, z, y: .47, face: 0, wide: true }); }

  // the elevator, set in the end wall
  b.add(new THREE.CircleGeometry(R, 56).rotateY(Math.PI), 0x2d5560, { at: [0, CY, Z1 - .02] }); t.cage(0, .01, LIFT, Math.PI, { h: 2.5 }); const lift = t.liftPanel(0, .01, LIFT, Math.PI); b.add(new THREE.CylinderGeometry(.84, .84, .14, 44), K.brass, { ...BR, at: [0, 2.6, LIFT] }); b.lathe([[.8, 2.66], [.7, 2.82], [.36, 3.0], [.07, 3.06], [.07, 3.6]], 40, 0x1e3f5c, { at: [0, 0, LIFT] });
  for (const s of [-1, 1]) b.lamp(s * 1.35, 2.3, LIFT + .1, 0xffc98a, 1.1, { spread: .15, pool: true });
  { const y = 2.98, z = LIFT - .86; b.add(new THREE.CircleGeometry(.3, 30, 0, Math.PI).rotateY(Math.PI), K.cream, { emit: .25, at: [0, y - .22, z] }); b.add(new THREE.TorusGeometry(.3, .02, 8, 30, Math.PI), K.brass, { ...BR, at: [0, y - .22, z] }); b.box(0, y - .22, z, .64, .035, .04, K.brass, BR); b.add(new THREE.BoxGeometry(.018, .24, .012).translate(0, .11, 0).rotateZ(-1.2), K.red, { at: [0, y - .21, z - .015] }); }
  b.block(-2.2, 0, LIFT - .3, -.8, 2.5, Z1); b.block(.8, 0, LIFT - .3, 2.2, 2.5, Z1); b.block(-.8, 0, LIFT + .62, .8, 2.5, Z1); for (const s of [-1, 1]) b.block(s > 0 ? 2.05 : -2.4, 0, Z0, s > 0 ? 2.4 : -2.05, 3, Z1); b.block(-2.4, 0, Z0 - .1, 2.4, 3, Z0 + .05);

  // the lights: under the porthole beside the bar's door, where the wall starts to curve over
  const lean = Math.asin(.345 / R), dial = t.dialWall(-Math.cos(lean) * (R - .06), CY + .345, 1.68, Math.PI / 2, lean, .14);
  // across from it, a small screen on a brass stand, for having a friend over (src/stand.js draws it)
  const book = { p: [1.45, 1.13, 1.78], ry: Math.atan2(-1.45, -.5), tip: -.5, w: .56, h: .42 };
  { const { p: [x, y, z], ry, tip, w, h } = book, p = kit(x, y, z, ry); b.lathe([[.17, 0], [.17, .025], [.06, .06], [.042, .12], [.034, .76], [.034, y - .07], [0, y - .07]], 26, K.brass, { ...BR, at: [x, 0, z] }); p(RB(w + .05, h + .05, .035, .014), [0, 0, -.026], K.walnut, G, [tip, 0, 0]); p(RB(w + .016, h + .016, .012, .005), [0, 0, -.007], K.brass, BR, [tip, 0, 0]); b.block(x - .2, 0, z - .2, x + .2, .9, z + .2); }
  const ground = (x, z) => (Math.abs(x) < 1.95 && z > Z0 + .3 && z < LIFT - .55) || (Math.abs(x) < .5 && z > 1 && z < LIFT + .35) ? 0 : null;
  return { ...t, seats, ground, helmet, book, lift: { ...lift, up: { to: 'island', at: 'lift' } }, size: 4.6, moods: MOODS, dial, deep: power.deep, fill: power.fill || [.03, .042, .048].map((f, i) => f * (power.water ? power.water[i] * .6 : 1)),
    ...(sunny && { sun: { dir: SUN, color: [6.4, 6.8, 5.2], soft: .04 }, sky: { low: water([.2, .5, .52]), high: water([.6, 1.0, .92]), sea: water([.05, .16, .19]) } }), shafts: { dir: SUN, at: [[-.5, -2.75, .55], [.42, -2.35, .75], [.05, -3.2, .5], [.8, -2.95, .4]] }, // sun coming in at the big window
    shine: { min: [-2.2, 0, Z0], max: [2.2, 3.5, Z1], eye: [0, 1.6, -.4] }, window: { p: [0, CY + .32, Z0 - 1.3], r: 3.4 },
    doors: [{ to: 'bar', at: 'start', name: 'The Runaway Anchor', box: [-2.2, 0, DOOR - .6, -2.0, 2.56, DOOR + .6] }, { to: 'pit', at: 'start', name: 'Own Your Media Club', box: [2.0, 0, DOOR - .6, 2.2, 2.56, DOOR + .6] }],
    spots: { start: [0, 1.6, 0], lift: [0, LIFT - .1, 0], bar: [-1.3, DOOR, -Math.PI / 2], club: [1.3, DOOR, Math.PI / 2] } };
}

// An old brass diving helmet with a small reef living in it. You can look in from the front and both sides. Its fish are added in place.js.
function divingHelmet(t, x, y, z, bright) {
  const { b, kit, lump, limb, rnd, L, RB } = t, R = .185, c = new THREE.Vector3(x, y + .25, z), p = kit(x, y, z, 0), H = c.y - y, wins = [[0, .108], [Math.PI / 2, .086], [-Math.PI / 2, .086]];
  const axis = (a) => new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), pierced = (r, flip) => { const g = new THREE.SphereGeometry(r, 96, 64), I = g.index.array, P = g.attributes.position, keep = [], m = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < I.length; i += 3) { m.set(0, 0, 0); for (let k = 0; k < 3; k++) m.add(q.fromBufferAttribute(P, I[i + k])); m.normalize(); if (m.y < -.8 || wins.some(([a, w]) => m.dot(axis(a)) > Math.cos(Math.asin(w / R)))) continue; keep.push(I[i], I[i + (flip ? 2 : 1)], I[i + (flip ? 1 : 2)]); } g.setIndex(keep); if (flip) { const N = g.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; } return g; };
  p(pierced(R), [0, H, 0], 0xc98f3a, BR); p(pierced(R - .006, true), [0, H, 0], 0x2f8f9c, { emit: .1 });
  // the collar it stands on, with its bolts
  p(L([[.0, .012], [.2, .012], [.215, 0]].reverse(), 48), [0, 0, 0], 0x8a4a24, BR); p(L([[.215, 0], [.217, .012], [.2, .03], [.165, .055], [.15, .085], [.152, .1], [.135, .112], [.12, .12]], 56), [0, 0, 0], 0xb8722e, BR); p(new THREE.TorusGeometry(.142, .013, 9, 56).rotateX(Math.PI / 2), [0, .106, 0], K.brass, BR); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26; p(new THREE.SphereGeometry(.0095, 10, 7), [Math.sin(a) * .19, .037, Math.cos(a) * .19], 0xf0c46a, BR); }
  // window frames: a short brass tube, a heavy rim and its screws. The side ones have a bar across.
  for (const [a, w] of wins) { const q = kit(x, y + H, z, a), d = Math.sqrt(R * R - w * w); q(new THREE.CylinderGeometry(w + .004, w + .004, .05, 44, 1, true).rotateX(Math.PI / 2), [0, 0, d + .012], K.brass, BR); q(new THREE.CylinderGeometry(w - .002, w - .002, .05, 44, 1, true).rotateX(Math.PI / 2).scale(-1, 1, 1), [0, 0, d + .012], 0x7a5a2c); q(new THREE.TorusGeometry(w + .003, .0125, 10, 52), [0, 0, d + .036], K.brass, BR); for (let i = 0; i < 8; i++) { const u = (i + .5) * Math.PI / 4; q(new THREE.SphereGeometry(.0055, 8, 6), [Math.cos(u) * (w + .003), Math.sin(u) * (w + .003), d + .048], 0xf0c46a, BR); } if (a) for (const k of [-1, 1]) q(new THREE.CylinderGeometry(.0035, .0035, w * 1.84, 7), [k * w * .36, 0, d + .034], K.brass, BR); }
  // on top: a little valve and a ring to lift it by
  p(new THREE.CylinderGeometry(.028, .034, .03, 20), [0, H + R + .006, 0], K.brass, BR); p(new THREE.TorusGeometry(.024, .006, 8, 24), [0, H + R + .04, 0], K.brass, BR); p(new THREE.CylinderGeometry(.017, .02, .06, 16).rotateX(-.9), [.05, H + .15, -.12], K.brass, BR);
  // the reef
  const S = {}, bed = y + H - .1, reef = [0xe0705a, 0xf0a95c, 0xe08ab0, 0xd8503a, 0x9fe0c4, 0xf2d08a]; p(L([[0, .012], [.05, .016], [.1, .008], [.15, -.004]].reverse(), 40), [0, H - .1, 0], 0xe6cf9c, S);
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .022 + .088 * Math.sqrt(i / 17), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, k = reef[i % 6], V3 = (dx, dy, dz) => new THREE.Vector3(px + dx, bed + dy, pz + dz); if (i % 3 === 0) lump(px, bed + .014, pz, .024, .02, .024, k, { rough: .22 }); else if (i % 3 === 1) for (let n = 0; n < 5; n++) { const l = (n - 2) * .012, h = .04 + rnd() * .035; limb([V3(0, 0, 0), V3(l * .6, h * .5, (rnd() - .5) * .012), V3(l * 1.5, h, (rnd() - .5) * .03)], .0045, .0022, k, S, 8, 6); } else { const h = .08 + rnd() * .055; limb([V3(0, 0, 0), V3(.007, h * .35, .003), V3(-.006, h * .7, 0), V3(.006, h, .004)], .0045, .0012, 0x4fae6a, S, 12, 5); } }
  b.lamp(x, y + H + .11, z, 0xc8fff4, bright ? .55 : .2, { spread: .03, pool: true }); for (const [a] of wins) { const q = axis(a); b.lamp(x + q.x * .3, y + H, z + q.z * .3, 0x8ff0ea, bright ? .7 : .05, { spread: .05, pool: true }); }
  return { p: c.toArray(), r: R, wins };
}
