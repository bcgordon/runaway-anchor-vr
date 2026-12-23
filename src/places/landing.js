import * as THREE from 'three';
import { tools, K, W, G, BR } from './kit.js';

// Where the elevator lands: a long submarine lounge with a big window at the far end,
// a door to the bar on the left and a door to the listening room on the right.
const R = 2.45, CY = 1.15, Z0 = -4.4, Z1 = 3.9, LIFT = 2.95, DOOR = .35; // DOOR: how far along the two doors are
export function landing() {
  const t = tools(), { b, kit, soft, RB } = t, seats = [];
  for (const z of [-3.1, -1.2, 1.4]) { b.lamp(0, 3.3, z, 0xffcf98, 2.0, { spread: .15 }); b.lathe([[0, .0], [.07, .01], [.1, .05], [.1, .07]], 20, 0xffe6bc, { emit: 1.6, at: [0, 3.44, z] }); b.add(new THREE.TorusGeometry(.105, .014, 8, 26).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, 3.49, z] }); }
  { const g = new THREE.CylinderGeometry(R, R, Z1 - Z0, 56, 42, true).rotateX(Math.PI / 2).translate(0, CY, (Z0 + Z1) / 2), N = g.attributes.normal; g.index.array.reverse(); for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; b.add(g, 0x24424c); }
  b.span(-2.2, -.1, Z0, 2.2, 0, Z1, 0x6d4a35, { mat: 'floor', step: .1, grain: 'z' });
  const ribs = [-4.25, -3.0, -1.75, -.55, 1.25, 2.1]; for (const z of ribs) { b.add(new THREE.TorusGeometry(R - .02, .06, 8, 44, Math.PI), K.brass, { ...BR, at: [0, CY, z] }); for (let i = 0; i < 13; i++) { const a = (i + .5) / 13 * Math.PI; b.add(new THREE.SphereGeometry(.018, 6, 5), 0xf0c46a, { ...BR, at: [Math.cos(a) * (R - .085), CY + Math.sin(a) * (R - .085), z] }); } }

  // the window
  b.add(new THREE.RingGeometry(1.42, 3, 72, 10), 0x2d5560, { at: [0, CY + .32, Z0 + .02] }); b.add(new THREE.TorusGeometry(1.46, .1, 12, 72), K.brass, { ...BR, at: [0, CY + .32, Z0 + .04] }); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; b.add(new THREE.SphereGeometry(.034, 8, 6), 0xf0c46a, { ...BR, at: [Math.cos(a) * 1.46, CY + .32 + Math.sin(a) * 1.46, Z0 + .14] }); }
  b.add(new THREE.CircleGeometry(1.5, 32), 0x7fdcdc, { mat: 'ghost', emit: 1.5, at: [0, CY + .32, Z0 - .5] }); b.lamp(0, 1.6, Z0 + .6, 0x8ff0f0, 2.4, { spread: .7 });

  // walnut sides with a rail, broken by the doors
  for (const s of [-1, 1]) for (const [z0, z1] of [[Z0 + .05, DOOR - .72], [DOOR + .72, Z1]]) { b.span(s > 0 ? 2.16 : -2.36, 0, z0, s > 0 ? 2.36 : -2.16, 1.18, z1, K.walnut, { ...W, grain: 'y' }); b.span(s > 0 ? 2.1 : -2.38, 1.18, z0, s > 0 ? 2.38 : -2.1, 1.22, z1, K.light, { ...G, grain: 'z' }); }
  // portholes: on the left you see the bar across the water, on the right the listening room
  for (const s of [-1, 1]) for (const z of [-3.62, -2.37, -1.15, 1.68]) { const a = .36, d = Math.cos(a) * (R - .05), y = CY + Math.sin(a) * (R - .05), q = kit(s * d, y, z, -s * Math.PI / 2), tip = [a, 0, 0], small = z > 0 ? .19 : .27; q(new THREE.CylinderGeometry(small + .05, small + .05, .05, 40), [0, 0, 0], K.dark, {}, [Math.PI / 2 + a, 0, 0]); q(new THREE.TorusGeometry(small + .02, .035, 10, 44), [0, 0, .03], K.brass, BR, tip); for (let i = 0; i < 8; i++) { const u = i * .785, v = new THREE.Vector3(Math.cos(u) * (small + .02), Math.sin(u) * (small + .02), .035).applyEuler(new THREE.Euler(...tip)); q(new THREE.SphereGeometry(.013, 6, 5), [v.x, v.y, v.z + .03], 0xf0c46a, BR); } t.pics.push({ kind: 'port', w: small * 2, h: small * 2, p: [s * (d - Math.cos(a) * .032), y - Math.sin(a) * .032, z], r: [a, -s * Math.PI / 2, 0], view: s < 0 ? 'bar' : 'club', at: [.5 - s * (z - DOOR) / 8.6, .5] }); b.lamp(s * (d - .35), y - .1, z, 0x8ff0f0, .22, { spread: .15 }); }

  // two doors, each in the colours of the room behind it
  const door = (s, paint, trim) => { const p = kit(s * 2.17, 0, DOOR, -s * Math.PI / 2); p(RB(1.44, 2.5, .3, .02), [0, 1.25, -.1], K.walnut, { ...W, grain: 'y' }); p(new THREE.BoxGeometry(1.0, 2.06, .05, 8, 14, 1), [0, 1.03, .06], paint);
    for (const x of [-.54, .54]) p(RB(.09, 2.14, .1, .02), [x, 1.07, .08], K.brass, BR); p(RB(1.17, .09, .1, .02), [0, 2.12, .08], K.brass, BR); for (const [y, h] of [[.5, .72]]) for (const [x, yy, w, hh] of [[0, y + h / 2, .74, .025], [0, y - h / 2, .74, .025], [-.37, y, .025, h], [.37, y, .025, h]]) p(RB(w, hh, .02, .006, 1), [x, yy, .09], trim, BR);
    p(new THREE.TorusGeometry(.03, .012, 8, 20), [.41, 1.02, .12], K.brass, BR); p(new THREE.CylinderGeometry(.045, .045, .02, 20), [.41, 1.02, .09], K.brass, BR, [Math.PI / 2, 0, 0]); p(new THREE.TorusGeometry(.262, .022, 8, 44), [0, 1.5, .09], K.brass, BR);
    p(RB(1.36, .32, .07, .02), [0, 2.38, .1], K.brass, BR); for (const x of [-.5, .5]) b.lamp(s * 1.6, 2.35, DOOR + x, 0xffc98a, .7, { spread: .12 }); };
  door(-1, 0x1e3f5c, K.brass); door(1, 0xb23a22, K.brass);
  t.pics.push({ kind: 'seal', w: .5, h: .5, p: [-2.075, 1.5, DOOR], r: [0, Math.PI / 2, 0] }, { kind: 'oym', w: .5, h: .5, p: [2.075, 1.5, DOOR], r: [0, -Math.PI / 2, 0] }, { kind: 'toBar', w: 1.29, h: .26, p: [-2.03, 2.38, DOOR], r: [0, Math.PI / 2, 0] }, { kind: 'toClub', w: 1.29, h: .26, p: [2.03, 2.38, DOOR], r: [0, -Math.PI / 2, 0] });

  // somewhere to sit and look out
  for (const s of [-1, 1]) { t.couch(s * 1.66, 0, -2.45, -s * Math.PI / 2, 2.6, 0x1f6f78, 0x267f88); for (const d of [-.72, 0, .72]) seats.push({ x: s * 1.5, z: -2.45 + d, y: .49, face: s * Math.PI / 2, eye: 1.18 }); }
  t.cushion(-1.68, .46, -3.2, Math.PI / 2, K.red); t.cushion(1.68, .46, -1.65, -Math.PI / 2, K.gold); t.cushion(1.68, .46, -3.25, -Math.PI / 2, K.cream);
  b.block(-2.2, 0, -3.75, -1.25, .8, -1.15); b.block(1.25, 0, -3.75, 2.2, .8, -1.15);
  t.rug(0, -2.35, 2.1, 2.7); b.lathe([[0, .38], [.42, .38], [.44, .365], [.42, .35], [.05, .34], [.05, .05], [.24, .03], [.25, 0]].reverse(), 36, K.walnut, { ...G, at: [0, 0, -2.35] }); b.block(-.36, 0, -2.71, .36, .4, -1.99);
  // a brass telescope by the glass
  { const p = kit(.62, 0, Z0 + .75, .5); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(.62, 1.08, Z0 + .75), new THREE.Vector3(.62 + Math.sin(a) * .3, 0, Z0 + .75 + Math.cos(a) * .3)), 6, .017, 7), K.walnut, G); } p(new THREE.CylinderGeometry(.034, .05, .5, 20), [0, 1.2, -.1], K.brass, BR, [-1.35, 0, 0]); p(new THREE.CylinderGeometry(.024, .024, .3, 16), [0, 1.13, .22], K.walnut, G, [-1.35, 0, 0]); p(new THREE.CylinderGeometry(.034, .034, .05, 16), [0, 1.1, .37], K.brass, BR, [-1.35, 0, 0]); b.block(.36, 0, Z0 + .5, .88, 1.3, Z0 + 1.02); }
  soft(-.5, .24, Z0 + .3, 1.3, .1, .4, .03, K.walnut, G); for (const x of [-1.05, .05]) soft(x, .1, Z0 + .3, .08, .2, .34, .02, K.walnut, W); soft(-.5, .33, Z0 + .3, 1.26, .1, .38, .045, 0x1f6f78, { mat: 'velvet' }); b.block(-1.15, 0, Z0, .15, .4, Z0 + .5);

  // the elevator, set in the end wall
  b.add(new THREE.CircleGeometry(R, 56).rotateY(Math.PI), 0x2d5560, { at: [0, CY, Z1 - .02] }); t.cage(0, .01, LIFT, Math.PI, { h: 2.5 }); b.add(new THREE.CylinderGeometry(.84, .84, .14, 44), K.brass, { ...BR, at: [0, 2.6, LIFT] }); b.lathe([[.8, 2.66], [.7, 2.82], [.36, 3.0], [.07, 3.06], [.07, 3.6]], 40, 0x1e3f5c, { at: [0, 0, LIFT] });
  for (const s of [-1, 1]) b.lamp(s * 1.35, 2.3, LIFT + .1, 0xffc98a, 1.1, { spread: .15 });
  { const y = 2.98, z = LIFT - .86; b.add(new THREE.CircleGeometry(.3, 30, 0, Math.PI).rotateY(Math.PI), K.cream, { emit: .25, at: [0, y - .22, z] }); b.add(new THREE.TorusGeometry(.3, .02, 8, 30, Math.PI), K.brass, { ...BR, at: [0, y - .22, z] }); b.box(0, y - .22, z, .64, .035, .04, K.brass, BR); b.add(new THREE.BoxGeometry(.018, .24, .012).translate(0, .11, 0).rotateZ(-1.2), K.red, { at: [0, y - .21, z - .015] }); }
  b.block(-2.2, 0, LIFT - .3, -.8, 2.5, Z1); b.block(.8, 0, LIFT - .3, 2.2, 2.5, Z1); b.block(-.8, 0, LIFT + .5, .8, 2.5, Z1); for (const s of [-1, 1]) b.block(s > 0 ? 2.05 : -2.4, 0, Z0, s > 0 ? 2.4 : -2.05, 3, Z1); b.block(-2.4, 0, Z0 - .1, 2.4, 3, Z0 + .05);

  const ground = (x, z) => (Math.abs(x) < 1.95 && z > Z0 + .3 && z < LIFT - .55) || (Math.abs(x) < .5 && z > 1 && z < LIFT + .35) ? 0 : null;
  return { ...t, seats, ground, size: 4.6, fill: [.03, .042, .048], shine: { min: [-2.2, 0, Z0], max: [2.2, 3.5, Z1], eye: [0, 1.6, -.4] }, window: { p: [0, CY + .32, Z0 - 1.3], r: 3.4 },
    doors: [{ to: 'bar', at: 'start', name: 'The Runaway Anchor', box: [-2.2, 0, DOOR - .6, -2.0, 2.56, DOOR + .6] }, { to: 'pit', at: 'start', name: 'Own Your Media Club', box: [2.0, 0, DOOR - .6, 2.2, 2.56, DOOR + .6] }, { lift: true, to: 'island', at: 'lift', name: 'Up to the island', box: [-.72, 0, LIFT - .66, .72, 2.5, LIFT + .4] }],
    spots: { start: [0, 1.6, 0], lift: [0, LIFT - .1, 0], bar: [-1.3, DOOR, -Math.PI / 2], club: [1.3, DOOR, Math.PI / 2] } };
}
