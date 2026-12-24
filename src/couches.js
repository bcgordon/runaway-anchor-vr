import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { readingChair, footstool } from './oldworld.js';
import { couch as lieOn } from './lie.js';

// The bar set out for watching the big screen: a living room, on arcs round the middle of the screen, so that every seat faces it.
// t: degrees round from straight out of the wall, towards the door. r: metres from the screen.
const S = [-4.66, .39], RAD = Math.PI / 180;
const P = (t, r, side = 0) => [S[0] + Math.cos(t * RAD) * r + Math.sin(t * RAD) * side, S[1] + Math.sin(t * RAD) * r - Math.cos(t * RAD) * side]; // side: metres along the arc, towards the bar
const F = (t) => Math.PI / 2 - t * RAD; // which way a seat there faces

// The sea chest in the middle: the little menus on it, where a drink ordered from each is served, and where a drink can be put down.
export const CHEST = (() => {
  const t = 20, r = 3.2, y = .447, on = (side, out) => { const [x, z] = P(t, r + out, side); return [x, y, z]; };
  return { t, r, y, on, menus: [[.29, .46, .1], [-.29, -.47, .06]].map(([m, side, out]) => { const [x, , z] = on(m, .04); return [x, y + .004, z, F(t), on(side, out)]; }), rests: [on(.46, .1), on(-.47, .06), on(-.2, -.2), on(.2, -.2), on(-.48, -.17), on(0, .21)] };
})();

export function couches(b, seats, { C, candle }) {
  const W = { mat: 'wood' }, G = { mat: 'gloss' }, BR = { mat: 'brass' }, RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, r), L = (p, seg) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const kit = (x, z, ry) => { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z); return (g, t, c, o = {}, r = [0, 0, 0]) => b.add(g, c, { ...o, at: M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...t)) }); }; // front towards +z
  // What you can't walk through, turned the way the furniture is. h: how high it is, for pointing; back: how high its back is
  const solid = (x, z, f, w, d, h, back = 0) => {
    const c = Math.cos(f), s = Math.sin(f), n = Math.ceil(w / .22), m = Math.ceil(d / .22); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = ((i + .5) / n - .5) * w, e = ((j + .5) / m - .5) * d, X = x + a * c + e * s, Z = z - a * s + e * c; b.solids.push([X - .09, Z - .09, X + .09, Z + .09]); }
    b.turned.push({ p: [x, h / 2, z], size: [w, h, d], ry: f }); if (back) b.turned.push({ p: [x + s * (d / 2 - .06), back / 2, z + c * (d / 2 - .06)], size: [w, back, .16], ry: f });
  };
  // a couch: rolled arms and back, loose cushions, on turned brass feet
  const couch = (t, r, { w, n, c, c2, mat, tufts = false }) => {
    const [x, z] = P(t, r), f = F(t), p = kit(x, z, f + Math.PI), v = { mat }, iw = w - .42, h = .8;
    p(RB(w - .1, .2, .82, .03), [0, .2, 0], c, v); p(RB(w - .14, h - .22, .17, .06), [0, .46, -.35], c, v, [-.08, 0, 0]); p(new THREE.CapsuleGeometry(.075, w - .3, 6, 14, Math.round(w * 9)), [0, h - .04, -.4], c, v, [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) {
      p(RB(.15, .4, .8, .05), [s * (w / 2 - .11), .36, 0], c, v); p(new THREE.CapsuleGeometry(.095, .66, 6, 14, 8), [s * (w / 2 - .1), .56, 0], c, v, [Math.PI / 2, 0, 0]); p(L([[0, .012], [.02, .011], [.032, .004], [.034, 0]].reverse(), 18), [s * (w / 2 - .1), .56, .424], C.brass, BR, [Math.PI / 2, 0, 0]);
      for (const q of [-1, 1]) p(L([[.018, 0], [.024, .02], [.03, .06], [.034, .1]], 12), [s * (w / 2 - .14), 0, q * .33], C.brass, BR);
    }
    const lie = lieOn(x, z, f, w, .47);
    for (let i = 0; i < n; i++) {
      const cx = (i + .5) * iw / n - iw / 2; p(RB(iw / n - .008, .17, .66, .055), [cx, .385, .09], c2, v); p(RB(iw / n - .014, .4, .17, .07), [cx, .63, -.2], c2, v, [-.2, 0, 0]);
      if (tufts) for (const q of [-.5, .5]) for (const e of [-.07, .09]) p(new THREE.SphereGeometry(.011, 8, 6), [cx + q * iw / n * .5, .65 + e, -.118 - e * .2], C.brass, BR);
      seats.push({ x: x - Math.cos(f) * cx - Math.sin(f) * .16, z: z + Math.sin(f) * cx - Math.cos(f) * .16, y: .47, face: f, wide: true, lie }); // .16: in front of the back cushion, not in it
    }
    solid(x, z, f, w - .1, .8, .45, .84); return p;
  };
  const pillow = (p, x, c, s = 1) => p(RB(.38, .36, .13, .06), [x, .64, -.02], c, { mat: 'velvet' }, [-.28, s * .3, s * .12]);

  { const [x, z] = P(21, 3.3); b.add(new THREE.PlaneGeometry(3.5, 2.6, 39, 29).rotateX(-Math.PI / 2), 0xffffff, { mat: 'rug', ownUV: true, at: [x, .012, z, 0, F(21)] }); }
  { const tan = couch(18.5, 4.4, { w: 2.3, n: 3, c: 0x7a4526, c2: 0x8a5230, mat: 'leather', tufts: true }); pillow(tan, -.7, 0xb8322a, -1); pillow(tan, .72, 0xd9a441); }
  pillow(couch(49.5, 4.4, { w: 1.68, n: 2, c: 0xb39a70, c2: 0xc4ab80, mat: 'velvet' }), .42, 0xe9d8b4);
  { // the wing chair from the office, with its footstool
    const t = -3, f = F(t), [x, z] = P(t, 4.3), [a, c] = P(t, 3.45); readingChair(kit(x, z, f + Math.PI)); solid(x, z, f, .8, .8, .45, 1.1); seats.push({ x: x - Math.sin(f) * .14, z: z - Math.cos(f) * .14, y: .5, face: f, wide: true }); footstool(kit(a, c, f)); solid(a, c, f, .5, .4, .4); }
  for (const t of [9, 35]) { // two leather stools
    const [x, z] = P(t, 2.35); b.lathe([[0, 0], [.2, 0], [.26, .05], [.285, .2], [.265, .35], [.2, .405], [.1, .42], [0, .422]], 32, 0x5c3524, { mat: 'leather', at: [x, 0, z] }); for (const y of [.055, .352]) b.add(new THREE.TorusGeometry(.262, .008, 6, 40).rotateX(Math.PI / 2), C.brass, { ...BR, at: [x, y, z] });
    b.solids.push([x - .2, z - .2, x + .2, z + .2]); seats.push({ x: x - Math.sin(F(t)) * .06, z: z - Math.cos(F(t)) * .06, y: .42, face: F(t) }); }

  { // the sea chest, with a bowl of popcorn and a candle
    const { t, r, y, on } = CHEST, [x, z] = P(t, r), p = kit(x, z, F(t)); p(RB(1.15, .32, .58, .015), [0, .19, 0], 0x6b3f24, W); p(RB(1.19, .09, .62, .03), [0, .4, 0], 0x7a4a2a, G);
    for (const s of [-.4, 0, .4]) { p(RB(.05, .33, .6, .006), [s, .19, 0], C.brass, BR); for (const q of [-1, 1]) p(RB(.05, .1, .02, .006), [s, .4, q * .31], C.brass, BR); } // the straps stop at the lid, so the top is flat
    for (const s of [-1, 1]) for (const q of [-1, 1]) p(RB(.08, .08, .08, .01), [s * .55, .07, q * .265], C.brass, BR); for (const q of [-1, 1]) p(RB(.1, .1, .02, .006), [0, .32, q * .3], C.brass, BR);
    solid(x, z, F(t), 1.1, .55, .44); candle(...on(.48, -.17));
    b.lathe([[0, .004], [.07, 0], [.125, .075], [.13, .08], [.12, .08], [.07, .02]], 24, 0xa8261c, { mat: 'enamel', at: [x, y, z] }); let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * .105, h = .075 + .05 * (1 - (d / .11) ** 2); b.add(new THREE.IcosahedronGeometry(.013 + rnd() * .006, 0), rnd() < .3 ? 0xf6d98a : 0xfff3d4, { at: [x + Math.cos(a) * d, y + h, z + Math.sin(a) * d] }); } }

  const table = (t, r, R) => { // a little table on a brass foot
    const [x, z] = P(t, r), h = .55; b.lathe([[.02, h - .02], [.02, .05], [.13, .02], [.14, 0]].reverse(), 24, C.brass, { ...BR, at: [x, 0, z] }); b.lathe([[0, h - .025], [R - .01, h - .025], [R, h - .015], [R, h - .005], [R - .008, h], [R * .5, h], [0, h]], 32, 0x8a4a26, { ...G, at: [x, 0, z] });
    b.solids.push([x - .15, z - .15, x + .15, z + .15]); b.block(x - R * .7, h - .04, z - R * .7, x + R * .7, h - .01, z + R * .7, false); return [x, z]; };
  table(7.2, 4.45, .15);
  { const [x, z] = table(35.8, 4.62, .2); b.add(new THREE.CylinderGeometry(.012, .012, .5, 10), C.brass, { ...BR, at: [x, .8, z] }); b.lathe([[0, 0], [.07, .01], [.085, .06], [.05, .14], [.015, .2]], 24, 0x274a5c, { mat: 'glass', at: [x, .55, z] }); // a reading lamp between the couches
    b.lathe([[.11, .22], [.17, 0]].reverse(), 32, 0xffd9a0, { emit: .75, at: [x, .98, z] }); b.lathe([[.168, 0], [.108, .22]], 32, 0xffe6bc, { emit: .75, at: [x, .98, z] }); b.lamp(x, 1.1, z, 0xffbe74, .55, { spread: .1, pool: true }); }
  b.lamp(S[0] + .5, 2.1, S[1], 0xcfe2ff, .55, { spread: .5, pool: true }); // the light of the picture
}
