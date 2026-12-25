import * as THREE from 'three';
import { tools, K, V, W, G, BR, C, mix } from './kit.js';
import { complex, FOOT } from '../complex.js';

// The elevator ride. You stand still in a brass cage while everything marked "sea:" goes by:
// down a shaft in the rock, out of a hollow in the island's side into open water, and down past its cliff to the lights of the bar.
export const DEPTH = 26;
export function ride() {
  const t = tools(), { b, rnd, limb } = t, S = { mat: 'sea:plain' };
  t.cage(0, 0, 0, 0, { inside: null, seal: false, r: .85, h: 2.5 }); b.add(new THREE.CylinderGeometry(.9, .9, .1, 44).translate(0, 2.56, 0), 0x1e3f5c); b.add(new THREE.CylinderGeometry(.9, .8, .1, 44).translate(0, -.06, 0), K.brass, BR); b.lathe([[.02, 2.6], [.02, 9]], 8, K.iron);
  const lift = t.liftPanel(0, 0, 0, 0, .74);

  // the shaft: rock, roots and a few shells
  const top = 5, foot = -7, shaft = new THREE.CylinderGeometry(1.7, 1.7, top - foot, 40, 34, true).translate(0, (top + foot) / 2, 0), P = shaft.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), y = P.getY(i), k = 1 + .07 * Math.sin(a * 5 + y * 2.1) + .05 * Math.sin(a * 9 - y * 3.7); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
  shaft.index.array.reverse(); const inner = shaft.toNonIndexed(); inner.computeVertexNormals(); const soil = C(0x7a5638), sandy = C(0xcfa870), stone = C(0x5f6a70); b.add(inner, (x, y, z) => mix(mix(soil, sandy, Math.sin(y * 2.4 + Math.sin(x * 2) * .5) * 1.4 - .3), stone, (-.5 - y) / 3), S);
  for (let i = 0; i < 9; i++) { const a = i * .7 + rnd() * .4, y = 4.2 - rnd() * 3.5, q = V(Math.sin(a), 0, Math.cos(a)); limb([q.clone().multiplyScalar(1.66).setY(y), q.clone().multiplyScalar(1.45).setY(y - .4), q.clone().applyAxisAngle(V(0, 1, 0), .3).multiplyScalar(1.5).setY(y - 1.1), q.clone().applyAxisAngle(V(0, 1, 0), .2).multiplyScalar(1.68).setY(y - 1.7)], .07, .02, 0x8a6242, S, 12, 6); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4, y = 2.6 - i * 1.35; b.add(new THREE.CylinderGeometry(.05, .07, .16, 10), 0xffc566, { ...S, emit: 1.4, at: [Math.sin(a) * 1.5, y, Math.cos(a) * 1.5] }); b.lamp(Math.sin(a) * 1.25, y, Math.cos(a) * 1.25, 0xffb04e, .55, { spread: .1 }); }
  // under the island. It stands on the sea bed like any other: the shaft comes out of the roof of a hollow in its side, and the cliff behind you goes all the way down
  const bed = -DEPTH - .4;
  { const na = 72, ns = 34, pos = [], idx = [], lerp = THREE.MathUtils.lerp, PI = Math.PI, along = (l, s) => { let i = 0; while (i < l.length - 2 && s > l[i + 1][0]) i++; const [a, b] = [l[i], l[i + 1]], u = THREE.MathUtils.smoothstep(s, a[0], b[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
    const cliff = [[0, 1.72, foot], [.1, 2.6, foot - .3], [.24, 4.6, foot - 1.6], [.36, 5.6, foot - 4], [.62, 6.6, foot - 10], [.85, 8.2, bed + 3], [1, 11.5, bed - 1.4]], eaves = [[0, 1.72, foot], [.1, 2.6, foot - .5], [.24, 4.4, foot + .4], [.36, 6.6, foot + 1.9], [.62, 11.5, foot + 3.9], [1, 20.5, foot + 7]]; // [how far along, how far out, how high], behind you and ahead
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= na; j++) { const s = i / ns, a = (j / na * 2 - 1) * PI, [r0, y0] = along(cliff, s), [r1, y1] = along(eaves, s), w = THREE.MathUtils.smoothstep(Math.abs(a), 1.05, 1.75), k = 1 + (.07 * Math.sin(a * 7 + s * 11) + .05 * Math.sin(a * 13 - s * 23)) * Math.min(1, s * 6), r = lerp(r0, r1, w) * k; pos.push(Math.sin(a) * r, lerp(y0, y1, w) + .3 * Math.sin(a * 9 + s * 17) * Math.min(1, s * 5), Math.cos(a) * r); } // a: 0 is right behind you
    for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) { const A = i * (na + 1) + j, B = A + na + 1; idx.push(A, A + 1, B, B, A + 1, B + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); b.add(f, (x, y, z, ny) => mix(mix(C(0x4f7078), C(0x7f8f7a), (y + 24) / 22), C(0x5f9a6c), (ny - .3) * 1.4), S); }

  harbour(t, S, bed);

  return { ...t, lift, seats: [], ground: (x, z) => Math.hypot(x, z) < .5 ? 0 : null, size: 1, kind: 'ride', bed, parts: { sea: { p: [0, 0, 0] } }, doors: [], spots: { start: [0, .12, 0] },
    sun: { dir: V(.25, 1, .2).normalize().toArray(), color: [.62, 1.0, .95], soft: .25 }, sky: { low: [.24, .48, .5], high: [.30, .62, .62], sea: [.05, .13, .17] }, exposure: 1.25, fill: [.012, .03, .036], shine: { eye: [0, 1.6, 0], amount: .6 } };
}

// What stands on the sea bed at the island's foot, with the lobby's elevator in the middle. The slide (burrow.js) ends here too.
// S: which surface to put it on. bed: how deep it is. clear(x, z): where nothing may grow.
export function harbour(t, S, bed, { clear } = {}) {
  const { b, rnd, pick, lump, limb } = t, free = (x, z) => !clear?.(x, z) && !FOOT(x, z), rise = (x, z, r) => Math.max(0, r - 15) * .22 * THREE.MathUtils.smoothstep(Math.abs(z + 3.5), 9, 17); // rise: the sea floor goes up all round, but not where the buildings stand
  // the sea floor, with everything you are about to visit
  { const g = new THREE.CircleGeometry(34, 60, 0, Math.PI * 2), rings = new THREE.RingGeometry(.9, 34, 60, 22).rotateX(-Math.PI / 2), Q = rings.attributes.position; g.dispose(); for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), z = Q.getZ(i), r = Math.hypot(x, z); Q.setY(i, bed - .8 + Math.sin(x * .4) * Math.cos(z * .33) * .5 + rise(x, z, r)); } const f = rings.toNonIndexed(); f.computeVertexNormals(); const near = C(0xb9b48c), far = C(0x3f7f88); b.add(f, (x, y, z) => mix(near, far, (Math.hypot(x, z) - 7) / 20), S); }
  const reef = [0xe0705a, 0xf0a95c, 0xd98aa8, 0xc8442b, 0x8fd0b8, 0xf2d08a]; for (let i = 0; i < 190; i++) { const a = rnd() * 6.28, r = 4 + rnd() * 17, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 3.4 && z < 9 && z > -8 || !free(x, z)) continue; const s = .5 + rnd() * 1.1, y = bed - .5 + rise(x, z, r); if (i % 2) lump(x, y, z, s, s * .8, s, pick(reef), { ...S, rough: .25 }); else for (let k = 0; k < 4; k++) limb([V(x, y - .3, z), V(x + (rnd() - .5) * s, y + s * .8, z + (rnd() - .5) * s), V(x + (rnd() - .5) * s * 2.4, y + s * (1.4 + rnd()), z + (rnd() - .5) * s * 2.4)], .11 * s + .03, .03, pick(reef), S, 5, 5); }
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 9 + (i * 5 % 11), x = Math.sin(a) * r, z = Math.cos(a) * r; if (!free(x, z)) continue; const h = 3 + rnd() * 4, y = bed - .8 + rise(x, z, r); limb([V(x, y, z), V(x + .3, y + h * .35, z + .1), V(x - .25, y + h * .7, z), V(x + .2, y + h, z + .2)], .2, .03, pick([0x2f8a62, 0x3f9a58, 0x5aa84e]), S, 10, 4, 0); }
  complex(t, S, bed, { shaft: !S.mat });
}
