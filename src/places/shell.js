import * as THREE from 'three';
import { tools, K, V, BR } from './kit.js';
import { moods } from '../moods.js';
import { threshold, stand, R, FACE } from './shellkit.js';

// The Mind Palace: the hidden room behind the office, with nothing in it: like standing inside a shell. Pearl ribs run up to a round
// skylight, and a brass nautilus is set into the floor. Stand a bottle on the stage and the room turns into what's inside it.
export const MOODS = moods({
  whiskey: { lamps: .13, small: .62, cove: .1, sea: .04, sun: 0, rays: .12 },
  sunrays: { lamps: .22, small: .5, sea: 1.15, sun: 1, rays: .75, dim: [1, 1, 1] },
  late: { lamps: .07, small: .5, sea: .55, sun: .12, rays: .35 },
  last: { lamps: .05, cove: .012, small: .95, sea: .015, sun: 0 }, // small: the lamp over the bottles and the one over the door
  blue: { lamps: .1, cove: .16, small: .42, sea: .05, sun: 0, rays: .2, fill: [.008, .012, .03] },
});
const RIBS = 28, TURN = 2.32, TOP = 3.75, EYE = .62; // the ribs, where the wall starts to curve over, and the skylight
export function shell(mood = 'sunrays') {
  const t = tools(), { b } = t, power = MOODS[mood], lamp = (x, y, z, c, p, o) => b.lamp(x, y, z, c, p * (o?.cove ? power.cove ?? power.lamps : power.lamps), o), small = (x, y, z, c, p, o) => b.lamp(x, y, z, c, p * (power.small ?? power.lamps), { ...o, warm: true }), water = (c) => c.map((v, i) => v * power.sea * (power.water?.[i] || 1)), TAU = Math.PI * 2;
  b.hue = power.hue; const C = (h) => new THREE.Color(h), cream = C(0xefe6d9), blush = C(0xecd3c6), aqua = C(0xc4dedb), lilac = C(0xd9d0dc), groove = C(0xcfa996);
  const tone = (x, y, z) => { const a = Math.atan2(x, z), rib = Math.abs(Math.sin(a * RIBS / 2)), c = cream.clone().lerp(blush, THREE.MathUtils.smoothstep(y, .2, 1.7) * .7).lerp(lilac, THREE.MathUtils.smoothstep(y, 1.7, 2.7) * .7).lerp(aqua, THREE.MathUtils.smoothstep(y, 2.6, 3.6) * .8).lerp(groove, .5 * Math.exp(-((rib / .16) ** 2))), g = 1 - .07 * Math.max(0, Math.sin(y * 26 + rib * 3)) ** 3; return [c.r * g, c.g * g, c.b * g]; }; // darker along each rib, with faint growth rings that sag between them
  // the wall, from the floor to the skylight, scooped out between the ribs
  const path = []; for (let i = 0; i <= 26; i++) path.push([R, .1 + (TURN - .1) * i / 26]); for (let i = 1; i <= 26; i++) { const e = i / 26 * Math.PI / 2, k = Math.sin(e); path.push([EYE + (R - EYE) * Math.cos(e) ** .92, TURN + (TOP - TURN) * k]); }
  const skin = (a0, a1, i0, i1) => { const per = 12, n = Math.round((a1 - a0) / TAU * RIBS * per), pos = [], idx = [], rows = path.slice(i0, i1 + 1); rows.forEach(([r, y]) => { for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n, d = r + .2 * (r / R) * (Math.abs(Math.sin(a * RIBS / 2)) ** .75 - .1); pos.push(Math.sin(a) * d, y + (y > TURN ? .05 * Math.abs(Math.sin(a * RIBS / 2)) * (TOP - y) : 0), Math.cos(a) * d); } }); for (let i = 1; i < rows.length; i++) for (let j = 1; j <= n; j++) { const q = i * (n + 1) + j, w = q - n - 1; idx.push(q, w, q - 1, w, w - 1, q - 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add(g, tone, { mat: 'pearl' }); };
  const D = Math.asin(1 / R); skin(D, TAU - D, 0, 26); skin(0, TAU, 26, path.length - 1);
  // a slim brass ring where the ribs turn over, with the light behind it
  b.lathe([[R - .1, 0], [R - .1, .03], [R - .1, .07], [R - .06, .1], [R, .1], [R + .24, .1]].reverse(), 150, 0xf0e8dc, { mat: 'pale', from: D, sweep: TAU - D * 2 });
  b.add(new THREE.TorusGeometry(R - .09, .026, 9, 150).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, TURN, 0] }); b.add(new THREE.RingGeometry(R - .09, R + .24, 150, 2).rotateX(Math.PI / 2), 0xe6dccd, { at: [0, TURN - .012, 0] }); b.add(new THREE.RingGeometry(EYE - .05, EYE + .15, 90, 2).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, TOP - .014, 0] }); b.add(new THREE.TorusGeometry(EYE + .15, .014, 8, 90).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, TOP - .014, 0] }); b.add(new THREE.TorusGeometry(R + .03, .02, 6, 120).rotateX(Math.PI / 2), 0xffe2b8, { emit: .3 + .9 * (power.cove ?? power.lamps), at: [0, TURN + .035, 0] });
  for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * TAU; lamp(Math.sin(a) * (R - .22), TURN + .12, Math.cos(a) * (R - .22), 0xffd0a0, .42, { spread: .12, cove: true }); }
  b.add(new THREE.TorusGeometry(EYE, .045, 10, 72).rotateX(Math.PI / 2), K.brass, { ...BR, at: [0, TOP, 0] }); b.lathe([[EYE + .02, TOP], [EYE + .02, TOP + .3]], 60, 0xd8eeea); b.lamp(0, TOP - .42, 0, new THREE.Color(...[.62, .95, .9].map((v, i) => v * (power.water?.[i] || 1))), 5.2 * power.sea, { spread: .3 });
  // the floor: pale and polished, with the nautilus let into it
  b.add(new THREE.RingGeometry(.0005, R - .08, 170, 64).rotateX(-Math.PI / 2), (x, y, z) => { const r = Math.hypot(x, z), c = C(0xe6dccd).lerp(C(0xd6c6b4), r / R * .8); return c.toArray(); }, { mat: 'pale' });
  { const grow = .176, whorl = (a, k = 1) => .1 * Math.exp(grow * a) * k, end = 18.6, off = [.18, .12], spin = -.5, at = (a, r) => V(off[0] + Math.cos(-a + spin) * r, .004, off[1] + Math.sin(-a + spin) * r);
    const ribbon = (pts, wide) => { const pos = [], nor = [], idx = []; pts.forEach((q, i) => { const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), w = wide(i / (pts.length - 1)) / 2; for (const s of [-1, 1]) { pos.push(q.x - d.z * w * s, q.y, q.z + d.x * w * s); nor.push(0, 1, 0); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const flip = new THREE.Vector3().subVectors(pts[1], pts[0]); g.setIndex(idx); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); b.add(g, K.brass, { ...BR, mat: 'inlay' }); void flip; };
    const pts = []; for (let i = 0; i <= 260; i++) pts.push(at(end * i / 260, whorl(end * i / 260))); ribbon(pts, (u) => .008 + .03 * u);
    for (let a = 7.2; a < end - 1.2; a += .47 - .008 * a) { const r0 = whorl(a - TAU), r1 = whorl(a), c = []; for (let i = 0; i <= 12; i++) { const u = i / 12; c.push(at(a - .34 * Math.sin(u * Math.PI) - .1 * (1 - u), r0 + (r1 - r0) * u)); } ribbon(c, () => .006 + .008 * a / end); } }
  const dial = threshold(t, small, tone, { mat: 'pearl' }, power.small ?? power.lamps, TURN + .02, 'shut:'); b.span(-1.02, TURN, FACE, 1.02, TURN + .04, R + .16, 0xe9d5c8, { step: .1 }); stand(t, small, power.small ?? power.lamps);
  return { ...t, parts: { shut: { p: [0, 0, 0] } }, seats: [], dial, moods: MOODS, first: 'whiskey', deep: power.deep, ground: (x, z) => Math.hypot(x, z) < 2.6 ? 0 : null, size: R, fill: power.fill || [.05, .048, .05], exposure: 1.5, shine: { min: [-3, 0, -3], max: [3, 3.7, 3], eye: [0, 1.5, 0], amount: .8 },
    sky: { low: water([.3, .55, .55]), high: water([.6, 1, .92]), sea: water([.05, .16, .19]) }, skylight: { r: EYE, y: TOP + .06 }, sun: { dir: V(-.2, 1, .16).normalize().toArray(), color: [2.2, 2.5, 2.0].map((c, i) => c * power.sun * (power.water?.[i] || 1)), soft: .035 }, shafts: { dir: V(-.2, 1, .16).normalize().toArray(), at: [[.62, -.68, .6], [.9, -.42, .4], [.95, -.8, .35]] },
    doors: [{ to: 'office', at: 'shell', name: 'Back to the office', box: [-.45, 0, FACE - .05, .45, 2.05, FACE + .2] }], spots: { start: [0, 2.1, 0] } };
}
