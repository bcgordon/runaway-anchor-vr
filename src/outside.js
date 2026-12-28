import * as THREE from 'three';
import { BOW, bowShell } from './bow.js';

// What is really out there past the bar's front wall, laid out to match the lobby (places/landing.js).
// The submarine lies side on, seven metres off, so the lobby's door to the bar faces the bar's own door, with a walkway between them.
// Going from the lobby to the bar means turning left, so the lobby's glass front is to the right of the bar door as you look out, and its elevator to the left.
export const SUB = { z: 14.65, y: 1.15, r: 2.5, x: (z) => .35 - z }; // x: where something that far along the lobby is, out here
const BED = -2.6, WATER = [.014, .17, .225], C = (h) => new THREE.Color(h).toArray();

export function outside(b, sea) {
  // Everything takes on the colour of the water the further off it is, and is brighter on top, where the light comes from.
  const far = (geo, color, o = {}, glow = 0) => { const flat = typeof color === 'function' ? null : Array.isArray(color) ? color : C(color); b.add(geo, (x, y, z, ny) => { const c = flat || color(x, y, z), d = Math.hypot(Math.max(0, Math.abs(x) - 4), Math.max(0, z - 5)), k = glow ? .12 : 1 - Math.exp(-d / 13), up = glow || .34 + .5 * (ny * .5 + .5) ** 1.6; return c.map((v, i) => v * up * (1 - k) + WATER[i] * k); }, { sea: true, emit: glow ? 1 : sea < .1 ? .07 : Math.max(.3, Math.min(1.5, sea)), ...o }); };
  const cyl = (r, l, seg = 40, long = 10, open = true) => new THREE.CylinderGeometry(r, r, l, seg, long, open), lie = (g) => g.rotateZ(Math.PI / 2), { z: Z, y: Y, r: R, x: X } = SUB;

  // ---- the submarine
  const x0 = X(3.9), x1 = X(BOW.from), hull = 0x1d5866, brass = 0xe0aa48, red = C(0xa8402a), teal = C(hull), side = (x, y) => (y < Y - .6 ? red : teal); // red below the waterline, as in complex.js
  far(lie(cyl(R, x1 - x0, 48, 14)), side, { at: [(x0 + x1) / 2, Y, Z] });
  far(new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .62, 1).rotateZ(Math.PI / 2), side, { at: [x0, Y, Z] });
  { const amber = C(0xffbe72), teal = C(0x3f8f8c); bowShell((g, what) => far(g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(X(0), 0, Z)), what === 'glass' ? (x, y) => { const k = THREE.MathUtils.smoothstep(y, .9, 3.4); return amber.map((c, i) => c * (1 - k) + teal[i] * k); } : what === 'brass' ? brass : red, {}, what === 'glass' ? .6 : 0)); } // its glass front, with the lamps on inside
  for (const z of [1.25, 2.1, 3.7]) far(new THREE.TorusGeometry(R + .02, .07, 8, 52).rotateY(Math.PI / 2), brass, { at: [X(z), Y, Z] });
  { const z = 1.68, a = .36, r = .24, at = [X(z), Y + Math.sin(a) * (R + .02), Z - Math.cos(a) * (R + .02), a, Math.PI, 0]; far(new THREE.TorusGeometry(r, .07, 8, 32), brass, { at }); far(new THREE.CircleGeometry(r, 28), 0xffbe72, { at: [at[0], at[1], at[2] - .02, a, Math.PI, 0] }, .85); }
  { const x = x0 - 1.75; far(new THREE.SphereGeometry(.22, 14, 10).scale(1.6, 1, 1), brass, { at: [x, Y, Z] }); for (let i = 0; i < 4; i++) far(new THREE.SphereGeometry(.5, 12, 8).scale(.09, 1, .42).translate(0, .6, 0).rotateY(.5).rotateX(i * Math.PI / 2 + .4), brass, { at: [x, Y, Z] }); for (const s of [-1, 1]) far(new THREE.BoxGeometry(1, 1.1, .08, 3, 3, 1), 0xc8553a, { at: [x0 - .75, Y + s * 2.1, Z] }); }
  // its elevator, going all the way up to the island
  { const x = X(2.95), top = 15; far(cyl(1.0, .5, 32, 1), brass, { at: [x, Y + R + .1, Z] }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; far(cyl(.045, top, 6, 14), brass, { at: [x + Math.cos(a) * .85, Y + R + top / 2, Z + Math.sin(a) * .85] }); } for (let y = Y + R + 1; y < top + 3; y += 1.3) far(new THREE.TorusGeometry(.85, .055, 6, 32).rotateX(Math.PI / 2), brass, { at: [x, y, Z] }); }
  for (const x of [-2.6, 3.6]) for (const s of [-1, 1]) far(cyl(.11, 3.4, 10, 5), 0x2f5f68, { at: [x, -1.9, Z + s * 1.7, s * .22, 0, 0] });

  // ---- the walkway from the bar's door to the lobby's: hull outside, lamps inside
  { const z0 = 5.3, z1 = Z - R - .06, m = (z0 + z1) / 2, L = z1 - z0, y = 1.18, r = 1.36; far(cyl(r + .06, L, 36, 10).rotateX(Math.PI / 2), hull, { at: [0, y, m] }); for (let z = z0 + .5; z < z1; z += 1.35) far(new THREE.TorusGeometry(r + .08, .06, 8, 40), brass, { at: [0, y, z] }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const at = [s * (r + .075), y + .35, 6.45 + i * 1.35, 0, s * Math.PI / 2, 0]; far(new THREE.TorusGeometry(.2, .045, 8, 26), brass, { at }); far(new THREE.CircleGeometry(.2, 22), 0xffbe72, { at }, .85); }
    const inner = cyl(r, L, 40, 24).rotateX(Math.PI / 2).scale(-1, 1, 1); b.add(inner, 0x2d5560, { at: [0, y, m] }); b.span(-.95, -.08, z0, .95, .02, z1, 0x6d4a35, { mat: 'floor', step: .2, grain: 'z' }); for (let z = z0 + .5; z < z1; z += 1.35) b.add(new THREE.TorusGeometry(r - .02, .045, 8, 32), 0xd9a441, { mat: 'brass', at: [0, y, z] }); for (const z of [6.4, 8.4, 10.6]) { b.lamp(0, 2.15, z, 0xffcf98, 1.6); b.lathe([[0, 0], [.09, .02], [.12, .07]], 18, 0xffe6bc, { emit: 1.6, at: [0, 2.32, z] }); }
    b.add(new THREE.RingGeometry(.01, r, 40, 6).rotateY(Math.PI), 0x2d5560, { at: [0, y, z1 - .02] }); b.box(0, 1.03, z1 - .08, 1.0, 2.06, .06, 0x6a3420); for (const s of [-1, 1]) b.box(s * .54, 1.05, z1 - .1, .08, 2.12, .08, 0xd9a441, { mat: 'brass' }); far(new THREE.CircleGeometry(.24, 30).rotateY(Math.PI), 0xffcf8a, { at: [0, 1.5, z1 - .125] }, .85); b.add(new THREE.TorusGeometry(.26, .03, 8, 36), 0xd9a441, { mat: 'brass', at: [0, 1.5, z1 - .12] }); b.box(0, 2.1, z1 - .1, 1.16, .08, .08, 0xd9a441, { mat: 'brass' }); far(cyl(.12, 3.9, 10, 5), 0x2f5f68, { at: [-.7, -2, 8.6] }); far(cyl(.12, 3.9, 10, 5), 0x2f5f68, { at: [.7, -2, 8.6] }); }

  // ---- the seabed, with rocks and coral
  const bump = (x, z) => BED + .35 * Math.sin(x * .7) * Math.cos(z * .5) + .25 * Math.sin(x * .23 + z * .31); for (const [ax, az, w, d, nx, nz] of [[0, 14, 44, 17.6, 60, 26], [14, -4, 17.6, 18.4, 26, 26]]) { const g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, bump(P.getX(i) + ax, P.getZ(i) + az)); g.computeVertexNormals(); far(g, 0xcdb98a, { at: [ax, 0, az] }); }
  let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, reef = [0xe0705a, 0xf0a95c, 0xd98aa8, 0xc8442b, 0x8fd0b8, 0xf2d08a];
  const lump = (x, y, z, r, c, tall = 1) => { const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .22 * Math.sin(P.getX(i) * 9 / r + P.getY(i) * 7 / r + x); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * tall, P.getZ(i) * k); } g.computeVertexNormals(); far(g, c, { at: [x, y, z] }); };
  for (let i = 0; i < 54; i++) { const side = i % 5 < 2, x = side ? 6.6 + rnd() * 7 : (rnd() < .5 ? -1 : 1) * (2.4 + rnd() * 11), z = side ? -4 + rnd() * 10 : 6.6 + rnd() * 5, y = bump(x, z), r = .3 + rnd() * .75; lump(x, y + r * .2, z, r, 0x5f8d8c, .8); for (let k = 0; k < 3; k++) { const a = rnd() * 6.28, c = reef[(i + k) % 6], h = .5 + rnd() * 1.3, px = x + Math.cos(a) * r * .8, pz = z + Math.sin(a) * r * .8; if (k % 2) lump(px, y + r * .5, pz, .2 + rnd() * .25, c); else for (let n = 0; n < 4; n++) far(new THREE.CylinderGeometry(.03, .07, h * (.6 + n * .13), 6, 2), c, { at: [px, y + r * .3 + h * .35, pz, (n - 1.5) * .3, 0, Math.sin(n * 2.1) * .4] }); } }
  // a reef that comes up as high as the portholes by the bench
  for (const [x, z, h, w] of [[8.6, -3.2, 1.9, 1.3], [10.2, -.6, 1.5, 1.7], [8.9, 2.4, 1.25, 1.1], [10.8, 4.6, 2.0, 1.6], [8.4, 6.6, 1.7, 1.2]]) { lump(x, (h + BED) / 2, z, w, 0x4f7d80, (h - BED) / 2 / w); for (let k = 0; k < 12; k++) { const a = k * 2.4, q = w * (.25 + .6 * (k % 4) / 3), c = reef[(k + Math.round(x)) % 6], y = h - .5 * (k % 4) / 3 - .1; if (k % 3) lump(x + Math.cos(a) * q, y, z + Math.sin(a) * q, .16 + rnd() * .2, c); else for (let n = 0; n < 5; n++) far(new THREE.CylinderGeometry(.025, .06, .7 + n * .1, 6, 2), c, { at: [x + Math.cos(a) * q, y + .3, z + Math.sin(a) * q, (n - 2) * .28, 0, Math.sin(n * 2.1) * .4] }); } }
  // tall kelp outside the bench
  for (const [x, z, h] of [[7.2, -1.2, 6.4], [7.6, -.6, 5.2], [7.0, 3.6, 6.8], [7.7, 4.4, 5.6], [8.6, 1.4, 6.2], [5.6, 9, 6.5], [-6.2, 8.4, 6.6]]) { const p = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(x + Math.sin(i * .9 + x) * .16, bump(x, z) + h * i / 8, z + Math.cos(i * .8) * .14)), path = new THREE.CatmullRomCurve3(p); far(new THREE.TubeGeometry(path, 26, .03, 5), 0x2f8a68); for (let i = 2; i < 26; i++) { const q = path.getPointAt(i / 26); far(new THREE.SphereGeometry(.2, 7, 5).scale(1, .3, .12).translate(.18, 0, 0).rotateZ(.5).rotateY(i * 2.4), i % 3 ? 0x3a9a70 : 0x4fae7a, { at: q.toArray() }); } }
}

// The far water and its sun rays, which move, so they are added when the place is built.
export function openWater({ flat, add, tick, hung, rays, sea, beams }) {
  const wrap = (r, h) => new THREE.CylinderGeometry(r, r, h, 72, 1, true, -1.35, 3.85), glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide };
  hung.push(add(flat(wrap(21, 21), sea, { side: THREE.BackSide }), 0, 6.4, 2)); const shine = add(flat(wrap(20, 19), beams, glow), 0, 6.6, 2); shine.renderOrder = 1; shine.name = 'sea rays'; rays.push([shine, .3]); tick.push((t) => { beams.offset.x = Math.sin(t * .06) * .03; });
}
