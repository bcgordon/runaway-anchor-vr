import * as THREE from 'three';
import { K, V, W, G, BR } from './kit.js';
import { goose } from '../fixtures.js';

// What stays put while the hidden room turns into somewhere else: the door you came in by, the lighting dial,
// and the stand with the bottles. Every space has them in the same spot, so you can always change your mind or leave.
export const R = 3, FACE = 2.8; // the room's radius, and the flat stretch of wall the door is in
export const STAND = { p: [2.12, 0, -.9], ry: Math.atan2(-2.12, 1.5), top: .92, stage: [.4, .045, .02], rest: [[-.52, .012, -.02], [-.315, .012, -.02], [-.11, .012, -.02], [.095, .012, -.02]] };
export const onStand = (at) => { const [x, y, z] = at, s = Math.sin(STAND.ry), c = Math.cos(STAND.ry); return [STAND.p[0] + x * c + z * s, STAND.top + y, STAND.p[2] - x * s + z * c]; };

// leaf: a prefix for the door itself, for the room you can also see into from the office.
export function threshold(t, lamp, wall, o, glow, head = 2.6, leaf = '') {
  const { b, kit, RB } = t, w = .45, h = 2.05, z = FACE, own = (k = {}) => ({ ...k, mat: leaf + (k.mat || 'plain') });
  for (const s of [-1, 1]) b.span(s < 0 ? -1.02 : w, 0, z, s < 0 ? -w : 1.02, h, z + .06, wall, { ...o, step: .09 });
  b.span(-1.02, h, z, 1.02, head, z + .06, wall, { ...o, step: .09 });
  // the way through is .3 deep, with a slim brass edge
  for (const s of [-1, 1]) { b.span(s * w - .02, 0, z + .02, s * w + .02, h, z + .3, 0x6b4128, { ...W, grain: 'y' }); b.span(s * (w + .012) - .018, 0, z - .022, s * (w + .012) + .018, h + .03, z + .01, K.brass, BR); }
  b.span(-w - .03, h - .005, z - .022, w + .03, h + .03, z + .01, K.brass, BR); b.span(-w, h, z + .02, w, h + .04, z + .3, 0x6b4128, W); b.span(-w, -.02, z, w, .006, z + .3, K.brass, BR);
  // the door, in the same navy as the others
  b.span(-w + .02, .008, z + .05, w - .02, h - .008, z + .1, 0x1e3f5c, own({ step: .1 }));
  const q = kit(0, 0, z + .05, Math.PI), p = (g, at, c, k, r) => q(g, at, c, own(k), r); for (const [y, hh] of [[.42, .62]]) { p(RB(.62, hh, .02, .008, 1), [0, y, 0], 0x274f70); }
  p(new THREE.TorusGeometry(.19, .032, 10, 40), [0, 1.5, .012], K.brass, BR); p(new THREE.CircleGeometry(.18, 32), [0, 1.5, .006], 0xffc27a, { emit: .35 + glow * .5 });
  p(new THREE.CapsuleGeometry(.014, .26, 5, 12), [.35, 1.03, .055], K.brass, BR); for (const s of [-1, 1]) p(new THREE.CylinderGeometry(.01, .01, .05, 8).rotateX(Math.PI / 2), [.35, 1.03 + s * .11, .03], K.brass, BR);
  goose(kit(0, 0, z, Math.PI), h + .22, .25 + 1.1 * glow); lamp(0, h + .12, z - .26, 0xffc98a, .55, { spread: .1 });
  return t.dialWall(.735, 1.42, z - .062, Math.PI);
}

export function stand(t, lamp, glow) { // a slim walnut and brass console. Three bottles wait on the left; the one on the brass stage is where you are
  const { b, kit, RB, L } = t, [x, , z] = STAND.p, p = kit(x, 0, z, STAND.ry), top = STAND.top, w = 1.24, d = .36;
  p(new THREE.BoxGeometry(w, .036, d, 26, 1, 9), [0, top - .018, 0], K.walnut, G); p(RB(w + .012, .012, d + .012, .005, 1), [0, top - .038, 0], K.brass, BR); p(RB(w - .1, .024, d - .06, .008, 1), [0, .26, 0], K.walnut, G);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { p(new THREE.CylinderGeometry(.013, .013, top - .04, 12), [i * (w / 2 - .04), (top - .04) / 2, j * (d / 2 - .04)], K.brass, BR); p(new THREE.SphereGeometry(.02, 12, 9), [i * (w / 2 - .04), .02, j * (d / 2 - .04)], K.brass, BR); }
  for (const [rx, , rz] of STAND.rest) { p(new THREE.TorusGeometry(.078, .006, 8, 40).rotateX(Math.PI / 2), [rx, top + .004, rz], K.brass, BR); p(new THREE.CylinderGeometry(.076, .076, .008, 30), [rx, top + .003, rz], 0x3e281c); }
  const [sx, , sz] = STAND.stage; p(L([[.112, 0], [.112, .012], [.1, .02], [.094, .04], [.094, .044], [.078, .044], [.078, .038], [0, .038]], 40), [sx, top, sz], K.brass, BR);
  // a little lamp bent over the stage
  p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(sx + .14, top, -.12), V(sx + .15, top + .33, -.13), V(sx + .11, top + .56, -.09), V(sx + .02, top + .59, 0), V(sx, top + .57, sz)]), 30, .007, 8), [0, 0, 0], K.brass, BR); p(new THREE.CylinderGeometry(.03, .036, .014, 20), [sx + .14, top + .006, -.12], K.brass, BR);
  p(L([[.056, 0], [.045, .03], [.016, .052], [0, .054]], 24), [sx, top + .52, sz], K.brass, BR); p(L([[.05, .004], [.03, .034], [0, .04]].reverse(), 20), [sx, top + .52, sz], 0xffe3b4, { emit: .5 + glow });
  const at = onStand([sx, .52, sz]); lamp(at[0], at[1] - .02, at[2], 0xffcf94, .12, { spread: .04 }); { const m = onStand([-.2, .55, .3]); lamp(m[0], m[1], m[2], 0xffd8a8, .16, { spread: .15 }); }
  b.solids.push([x - .45, z - .5, x + .45, z + .5]);
}
