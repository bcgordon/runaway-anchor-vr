import * as THREE from 'three';
import { K, V, W, G, BR } from './places/kit.js';
import { studs, HIDE, SEAT, WOOD, DEEP } from './oldworld.js';

// The front of the submarine lobby, which is all glass: a ribbed tunnel over the couches, then a round nose with a leather window seat in it.
// Measured as in places/landing.js. What you see of it from outside is in complex.js (the slide and the elevator) and outside.js (the bar's portholes), and both take their numbers from here.
// from: where the steel hull stops and the glass starts. nose: where the tunnel ends and the half ball begins. r, y: how wide the hull is, and how high its middle. sill: the top of the seat. ring: how far round the brass ring in the nose is, from the very front.
export const BOW = { from: -.55, nose: -4.4, r: 2.45, y: 1.15, sill: .47, ring: .5 };
export const RIBS = [-1.5, -2.45, -3.4]; // the thinner ones, between the two heavy ones at either end of the tunnel
const PI = Math.PI, LEATHER = { mat: 'hide' }, { r: R, y: CY, nose: Z0 } = BOW, OUT = 2.16, IN = 1.6; // OUT, IN: the back and the front of the window seat, from the middle of the nose

// What you walk on in the nose, and how far up and out you can fly
export const deck = (x, z) => z < Z0 + .1 && Math.hypot(x, z - Z0) < IN - .16;
export const within = (x, y, z) => Math.hypot(x, y - CY, Math.min(0, z - Z0)) < R - .3;

// sea: how bright the water is, 0 when the sun does it. water: turns a colour into this lighting's.
export function glassBow(t, { sea, water }) {
  const { b, kit, L } = t, on = (th, a, r = R) => V(Math.cos(a) * Math.sin(th) * r, CY + Math.sin(a) * Math.sin(th) * r, Z0 - Math.cos(th) * r); // th: from the nose, 0, back to the hull, 90 degrees
  const bar = (pts, r, seg = 40, n = 8) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, n), K.brass, BR), clip = (pts) => { let best = [], run = []; for (const p of [...pts, null]) { if (p && p.y > BOW.sill - .06) run.push(p); else { if (run.length > best.length) best = run; run = []; } } return best; };
  // ribs over the glass, with a rail between each of them
  for (const z of RIBS) b.add(new THREE.TorusGeometry(R - .015, .036, 8, 60, PI), K.brass, { ...BR, at: [0, CY, z] });
  for (const z of [BOW.from, Z0]) { b.add(new THREE.TorusGeometry(R - .02, .07, 10, 64, PI), K.brass, { ...BR, at: [0, CY, z] }); for (let i = 0; i < 15; i++) { const a = (i + .5) / 15 * PI; b.add(new THREE.SphereGeometry(.02, 6, 5), 0xf0c46a, { ...BR, at: [Math.cos(a) * (R - .095), CY + Math.sin(a) * (R - .095), z] }); } }
  const ways = [0, 1, 2, 3, 4, 5].map((i) => i * PI / 5); for (const a of ways) if (Math.sin(a) > .1) bar([V(Math.cos(a) * (R - .01), CY + Math.sin(a) * (R - .01), Z0), V(Math.cos(a) * (R - .01), CY + Math.sin(a) * (R - .01), BOW.from)], .024, 30);
  // the nose: rails run on over it to a brass ring, where the round window used to be
  for (const a of [-PI / 5 * .55, ...ways, PI + PI / 5 * .55]) bar(clip(Array.from({ length: 25 }, (_, i) => on(BOW.ring + (PI / 2 - BOW.ring) * i / 24, a, R - .01))), .026);
  for (const [th, r] of [[BOW.ring, .06], [1.03, .026]]) bar(clip(Array.from({ length: 97 }, (_, i) => on(th, -PI / 2 + i / 96 * 2 * PI, R - .01))), r, 96, 10);
  for (let i = 0; i < 24; i++) { const p = on(BOW.ring, i / 24 * 2 * PI, R - .085); if (p.y > BOW.sill) b.add(new THREE.SphereGeometry(.018, 7, 5), 0xf0c46a, { ...BR, at: p.toArray() }); }
  // a window seat right round it, in the office's leather. u: 0 to 1, left to right
  const arc = (pts, c, o, seg = 72) => b.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, PI / 2, PI), c, { ...o, at: [0, 0, Z0] });
  arc([[IN + .04, 0], [IN + .04, .3]].reverse(), WOOD, { ...W, grain: 'y' }); arc([[IN + .02, .3], [IN + .02, .325], [IN + .06, .33]].reverse(), K.brass, BR); arc([[IN + .025, .0], [IN + .025, .07], [IN + .04, .08]].reverse(), DEEP, W);
  const n = 7; for (let k = 0; k < n; k++) { const a0 = PI / 2 + k / n * PI, g = new THREE.LatheGeometry([[IN, .33], [IN - .012, .36], [IN - .008, .42], [IN + .03, .455], [IN + .12, .468], [IN + .28, .472], [OUT - .14, .468], [OUT - .06, .45]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 14, a0 + .006, PI / n - .012); b.add(g, SEAT, { ...LEATHER, at: [0, 0, Z0] }); }
  arc([[IN + .012, .325], [IN + .014, .44], [IN + .1, .452], [OUT - .05, .452]].reverse(), 0x3a1f13, LEATHER); for (const s of [-1, 1]) b.span(s > 0 ? OUT - .02 : -2.42, 0, Z0 - .06, s > 0 ? 2.42 : -OUT + .02, 1.2, Z0 + .06, WOOD, W);
  { const nails = []; for (let i = 0; i < 110; i++) { const a = PI / 2 + (i + .5) / 110 * PI; nails.push([Math.sin(a) * (IN + .015), .312, Z0 + Math.cos(a) * (IN + .015), -Math.sin(a), 0, -Math.cos(a), .0085]); } b.add(studs(nails), K.brass, BR); }
  // the low back, and the sill the glass stands on
  arc([[OUT - .09, .44], [OUT - .075, .58], [OUT - .04, .615], [OUT, .61], [OUT + .02, .56]].reverse(), HIDE, LEATHER, 90); arc([[OUT + .0, .59], [OUT + .225, .59], [OUT + .225, .47]].reverse(), K.light, G);
  for (const s of [-1, 1]) { b.span(s > 0 ? IN + .02 : -OUT - .1, 0, Z0 - .02, s > 0 ? OUT + .1 : -IN - .02, .46, Z0 + .03, WOOD, W); }
  // small ship's lamps down the rails, which stay low so that the sea is what you see
  for (const s of [-1, 1]) for (const z of [-.62, -2.45, -4.3]) { const x = s * 2.24, p = kit(x, 1.22, z, 0); p(L([[.05, 0], [.05, .015], [.03, .03], [.03, .05]], 20), [0, 0, 0], K.brass, BR); p(L([[.028, .05], [.042, .08], [.042, .13], [.026, .16]], 18), [0, 0, 0], 0xffdca0, { emit: 1.5, warm: true }); p(L([[.05, .155], [.035, .185], [.01, .2], [0, .2]], 20), [0, 0, 0], K.brass, BR); b.lamp(x - s * .16, 1.42, z, 0xffbe78, .5, { spread: .1, pool: true }); }
  // light from the water, all round
  if (sea) { b.add(new THREE.CylinderGeometry(R + .7, R + .7, 4.4, 20, 4, true, -PI / 2, PI).rotateX(-PI / 2).translate(0, CY, -2.6), water(0x7fdcdc), { mat: 'ghost', emit: .85 * sea, sea: true }); b.add(new THREE.SphereGeometry(R + .7, 20, 10, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2).translate(0, CY, Z0), water(0x7fdcdc), { mat: 'ghost', emit: .85 * sea, sea: true }); }
  // Five places on the seat. Those at the sides look across the nose, and the one in the middle back down the room, with the sea over your head
  const seats = [[-1.25, .94, -.34], [-.62, .97, .24], [0, 0, 1], [.62, -.97, .24], [1.25, -.94, -.34]].map(([a, dx, dz]) => ({ x: Math.sin(a) * 1.8, z: Z0 - Math.cos(a) * 1.8, y: .48, face: Math.atan2(-dx, -dz), wide: true }));
  for (let i = 0; i < 9; i++) { const a = (i - 4) * .34, x = Math.sin(a) * 1.95, z = Z0 - Math.cos(a) * 1.95; b.block(x - .3, 0, z - .3, x + .3, .42, z + .3, false); } // you can't point through it. `deck` keeps you from walking on it
  return seats;
}

// The panes, which are not baked: a faint sheen, stronger where you look along them
export function panes({ parent, hung }) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { tone: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec3 n, w; void main() { n = normal; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'uniform vec3 tone; varying vec3 n, w; void main() { vec3 e = normalize(cameraPosition - w); float f = pow(1. - abs(dot(normalize(n), e)), 3.), s = smoothstep(.0, .05, sin(w.z * 2.1 + w.y * 1.7 + 1.) - .93) * .5; gl_FragColor = vec4(vec3(.55, .85, .9) * tone * (.03 + .16 * f + .05 * s), 1.);\n#include <colorspace_fragment>\n}' });
  m.color = m.uniforms.tone.value; for (const g of [new THREE.CylinderGeometry(R, R, BOW.from - Z0, 60, 1, true, -PI / 2, PI).rotateX(-PI / 2).translate(0, CY, (BOW.from + Z0) / 2), new THREE.SphereGeometry(R, 48, 24, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2).translate(0, CY, Z0)]) { const q = new THREE.Mesh(g, m); q.renderOrder = 4; parent.add(q); hung.push(q); }
}

// The same front from outside: a red hull below, a brass belt at the sill, and glass over it with the lit room behind.
// put(shape, what, k): what is 'low' (the hull), 'glass' or 'brass', and k how light or dark that one plate is. The shapes are in the lobby's own measurements. plated: riveted plates, for where you come close to it
const hold = Math.asin((CY - BOW.sill - .15) / (R + .1)); // how far below the middle the glass goes, as an angle
export function bowShell(put, { plated = false } = {}) {
  const r = R + .1, F = BOW.from, tunnel = (q, z, k = r) => [Math.cos(q) * k, CY + Math.sin(q) * k, z], ball = (a, up, k = r) => [Math.sin(a) * Math.cos(up) * k, CY + Math.sin(up) * k, Z0 - Math.cos(a) * Math.cos(up) * k]; // ball: a is how far to the side of straight ahead, up how high
  const skin = (nu, nv, f) => { const pos = [], idx = [], n = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...f(i / nu, j / nv)); if (i && j) { const a = i * n + j, c = a - n; idx.push(c - 1, a, c, c - 1, a - 1, a); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); // whichever way round makes it face out
    const P = g.attributes.position, N = g.attributes.normal; let out = 0; for (let i = 0; i < P.count; i++) out += N.getX(i) * P.getX(i) + N.getY(i) * (P.getY(i) - CY) + N.getZ(i) * Math.min(0, P.getZ(i) - Z0); if (out < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } return g; };
  const lower = [(u, v, k) => tunnel(-hold - u * (PI - 2 * hold), F + (Z0 - F) * v, k), (u, v, k) => ball((u - .5) * PI, -hold - v * (PI / 2 - hold) * .985, k)];
  lower.forEach((f, i) => { put(skin(18, 8, (u, v) => f(u, v, plated ? r - .03 : r)), 'low', plated ? .3 : 1); if (!plated) return; const [nu, nv] = i ? [8, 4] : [8, 4]; for (let a = 0; a < nu; a++) for (let c = 0; c < nv; c++) put(skin(2, 2, (u, v) => f((a + .03 + .94 * u) / nu, (c + .025 + .95 * v) / nv, r)), 'low', .82 + .34 * (Math.sin(a * 12.9 + c * 78.2 + i) * .5 + .5)); });
  put(skin(20, 8, (u, v) => tunnel(-hold + u * (PI + 2 * hold), F + (Z0 - F) * v, r - .22)), 'glass', 1); put(skin(20, 12, (u, v) => ball((u - .5) * PI, -hold + v * (PI / 2 + hold), r - .22)), 'glass', 1);
  const tube = (pts, w, seg = 24) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), seg, w, 6), 'brass', 1), hoop = (z, w) => tube(Array.from({ length: 25 }, (_, i) => tunnel(-hold + i / 24 * (PI + 2 * hold), z)), w, 32);
  for (const z of [F, Z0]) put(new THREE.TorusGeometry(r, .085, 7, 44).translate(0, CY, z), 'brass', 1); for (const z of RIBS) hoop(z, .045);
  const sides = Array.from({ length: 6 }, (_, i) => i * PI / 5), nose = (th, a) => V(Math.cos(a) * Math.sin(th) * r, CY + Math.sin(a) * Math.sin(th) * r, Z0 - Math.cos(th) * r), LOW = CY - Math.sin(hold) * r, above = (pts) => pts.filter((p) => p.y > LOW - .01); for (const a of sides) { if (Math.sin(a) > .1) tube([tunnel(a, F), tunnel(a, Z0)], .035, 6); tube(Array.from({ length: 13 }, (_, i) => nose(BOW.ring + (PI / 2 - BOW.ring) * i / 12, a)), .035); }
  for (const [th, w] of [[BOW.ring, .08], [1.03, .035]]) tube(above(Array.from({ length: 73 }, (_, i) => nose(th, -PI / 2 + i / 72 * 2 * PI))), w, 48);
  tube([...[0, .5, 1].map((v) => tunnel(-hold, F + (Z0 - F) * v)), ...Array.from({ length: 17 }, (_, i) => ball(PI / 2 - (i + .5) / 17 * PI, -hold)), ...[1, .5, 0].map((v) => tunnel(PI + hold, F + (Z0 - F) * v))], .075, 72); // the belt it all stands on
}
