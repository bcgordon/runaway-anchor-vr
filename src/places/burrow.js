import * as THREE from 'three';
import { K, V, W, BR, C, mix } from './kit.js';
import { nookTools } from './nookkit.js';
import { SHEETS, COUNT } from '../shelving.js';
import { captainsChair } from '../oldworld.js';
import { harbour } from './ride.js'; import { coralAt } from '../seabed.js';
import { within } from '../complex.js';
import { shore, HATCH } from './island.js';

// The way down: a rabbit hole under the island's hatch, with books and lamps on its walls, and then a slide.
// The slide goes through the earth and the rock the island is made of, comes out of its side into a glass tube, and ends at the lobby at the island's foot.
// You sit in a chair that moves along `way`, and it only ever moves: it never turns or tips, since being turned while you sit still is what makes people ill.
// After a change here, run `npm run bake -- burrow`.

// How fast you go, and which way, at certain moments: [seconds, x, y, z], in metres a second. In between, one speed runs softly into the next.
const PACE = [[0, 0, 0, 0], [1, 0, -2.3, 0], [2.5, 0, -2.3, 0], [4.3, .45, -2.15, -4.3], [5.2, .8, -2.1, -4.5], [6.5, -.9, -2.1, -4.5], [7.4, -.6, -1.9, -4.2], [8.6, 0, -.5, -1.6]];
export const LONG = PACE.at(-1)[0]; // the whole ride, in seconds. With the dark before and after it, it has to stay under ten
const STEPS = 1032, line = (() => { // where that takes you: x, y, z for every step
  const out = new Float32Array((STEPS + 1) * 3), dt = LONG / STEPS, v = [0, 0, 0]; let k = 0;
  for (let i = 1; i <= STEPS; i++) { const t = (i - .5) * dt; while (t > PACE[k + 1][0]) k++; const [a, b] = [PACE[k], PACE[k + 1]], u = (t - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u); for (let j = 0; j < 3; j++) { v[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * e; out[i * 3 + j] = out[(i - 1) * 3 + j] + v[j] * dt; } }
  return out;
})();
export function way(t, o = new THREE.Vector3()) { // where the foot of the chair is, t seconds in
  const s = Math.max(0, Math.min(STEPS, t / LONG * STEPS)), i = Math.min(STEPS - 1, Math.floor(s)), u = s - i, at = (j) => line[i * 3 + j] + (line[i * 3 + 3 + j] - line[i * 3 + j]) * u; return o.set(at(0), at(1), at(2));
}
const HOLE = 1.75, TUNNEL = 1.45, MID = .95, OUT = 5.55, lerp = THREE.MathUtils.lerp, sstep = THREE.MathUtils.smoothstep; // MID: how far over the foot of the chair the middle of the tunnel is. OUT: when you come out of the rock
const END = way(LONG), BED = END.y - .3;

// Where you are along the way, and which way is up, right and on. Down the hole "up" is ahead of you, so the wall behind your back becomes the slide.
function frame(t) {
  const p = way(t).add(V(0, MID, 0)), T = t < .05 ? V(0, -1, 0) : way(t + .02).sub(way(t - .02)).normalize(), R = V(1, 0, 0).addScaledVector(T, -T.x).normalize(), U = V().crossVectors(R, T); return { p, T, R, U };
}
// A shape drawn along the way. a: round it, 0 being up and a quarter turn to the right. r(t, a): how far out.
function swept(t0, t1, nt, a0, a1, na, r, lift = 0) {
  const pos = [], idx = [], n = na + 1; for (let i = 0; i <= nt; i++) { const t = lerp(t0, t1, i / nt), { p, R, U } = frame(t); for (let j = 0; j <= na; j++) { const a = lerp(a0, a1, j / na), q = r(t, a), v = p.clone().addScaledVector(U, Math.cos(a) * q + lift).addScaledVector(R, Math.sin(a) * q); pos.push(v.x, v.y, v.z); if (i && j) { const k = i * n + j, l = k - n; idx.push(l - 1, k, l, l - 1, k - 1, k); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const faceted = (g) => { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };

// What you see of all this from the open sea: the island down to its foot, the slide's glass tube with its hoops, and where it comes in. dive.js has it too, for when you are out there.
// open: for the diver, who can come right up to it and look at it from below. Under water it then has no beach hanging over the way out, which from the slide you never see.
export const DOCK = [END.x, 0, END.z - 2.05], SEABED = BED, tubeOut = () => swept(OUT + .02, LONG, 40, 0, Math.PI * 2, 40, () => TUNNEL); // DOCK: where the lobby's elevator is from here
const { old, beach, bump } = (() => {
  // The mountain under the island. At the waterline it is as wide as the island on top, seen from the hatch. That is behind you, and to the sides. Ahead it draws in quickly under the beach, so that the way out is clear. The slide sets off towards the landing beach, so straight ahead here (-z) is +z on the island
  const na = 150, PI = Math.PI, ridge = (a, m, w) => Math.exp(-(((a - m) / w) ** 2));
  const wide = Array.from({ length: na + 1 }, (_, j) => { const a = (j / na * 2 - 1) * PI; let r = 6; while (r < 40 && Math.hypot(HATCH[0] - Math.sin(a) * r, HATCH[1] + Math.cos(a) * r) < shore(Math.atan2(HATCH[0] - Math.sin(a) * r, HATCH[1] + Math.cos(a) * r))) r += .1; return r; });
  return { bump: (a, u) => 1 + .05 * Math.sin(a * 7 + u * 9) + .035 * Math.sin(a * 13 - u * 17) + .02 * Math.sin(a * 23 + u * 31),
    beach: (a) => { const f = (a / PI + 1) / 2 * na, i = Math.max(0, Math.min(na - 1, Math.floor(f))); return lerp(wide[i], wide[i + 1], f - i); },
    old: (a, u) => 8.9 + 1.2 * u + 7 * u ** 2.2 * (1 - ridge(a, 0, .62)) + 13 * ridge(a, .98, .34) * u ** .85 + 9.5 * ridge(a, -1.12, .36) * u ** 1.1 };
})();
export const reach = (a, u, open) => { const r = old(a, u), s = sstep(Math.abs(a), .8, 1.55); return (r + Math.max(0, beach(a) * (1 + .1 * u) - r) * lerp(open ? 0 : 1 - sstep(u, .04, .48), 1, s)) * bump(a, u); }; // how far the island goes out at a (0 is the way the slide goes), u of the way down from the waterline
export const LAND = { top: -.2, foot: BED - 2.2 };
export function outside(t, S, { open = false } = {}) {
  const { b, rnd, pick, lump } = t, PI = Math.PI;
  const hoop = (tt, r, w) => { const f = frame(tt); b.add(new THREE.TorusGeometry(r, w, 7, 40), K.brass, { ...S, at: new THREE.Matrix4().makeBasis(f.R, f.U, f.T.clone().negate()).setPosition(f.p) }); };
  for (let i = 0; i < 9; i++) hoop(lerp(OUT + .1, LONG - .02, (i / 8) ** .93), TUNNEL + .02, .045); for (const a of [.62, -.62, 1.62, -1.62]) { const pts = []; for (let i = 0; i <= 24; i++) { const f = frame(lerp(OUT, LONG, i / 24)); pts.push(f.p.addScaledVector(f.U, Math.cos(a) * TUNNEL).addScaledVector(f.R, Math.sin(a) * TUNNEL)); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .018, 5), K.brass, S); }
  // the island, from the waterline to the sea bed: a mountain. Two ridges run out from it, one down each side of the slide, so that you see it without looking back
  { const na = 150, nd = 60, pos = [], idx = [], cut = new Set(), kept = new Set(), { top: TOP, foot: FOOT } = LAND, mouth = frame(OUT).p, q = V();
    for (let i = 0; i <= nd; i++) for (let j = 0; j <= na; j++) { const u = i / nd, a = (j / na * 2 - 1) * PI, r = reach(a, u, open); pos.push(Math.sin(a) * r, lerp(TOP, FOOT, u) + .25 * Math.sin(a * 11 + u * 14), -Math.cos(a) * r); }
    for (let i = 0; i < nd; i++) for (let j = 0; j < na; j++) { const A = i * (na + 1) + j, B = A + na + 1; for (const tri of [[A, A + 1, B], [B, A + 1, B + 1]]) { q.set(0, 0, 0); for (const k of tri) q.add(V(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); q.divideScalar(3); let near = 99; for (let s = -.5; s <= .9; s += .1) near = Math.min(near, q.distanceTo(frame(OUT + s).p)); for (const k of tri) (near > TUNNEL + .28 ? kept : cut).add(k); if (near > TUNNEL + .28) idx.push(...tri); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const pale = C(0xcdb98a), rock = C(0x6f8482), moss = C(0x5f9a6c), deepRock = C(0x4a6870); const craggy = (x, y, z, k) => Math.sin(x * k + 1.3 + Math.sin(z * k * .7)) * Math.sin(y * k * 1.2 + .4 + Math.sin(x * k * .6)) * Math.sin(z * k * .9 + 2.1);
    if (open) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)], r = Math.hypot(x, z) || 1, far = sstep(Math.hypot(x - mouth.x, y - mouth.y, z - mouth.z), 2.2, 4.5), n = far * (.75 * craggy(x, y, z, .8) + .5 * Math.abs(craggy(x, y, z, 1.7)) + .3 * craggy(x, y, z, 3.1)); P.setXYZ(i, x + x / r * n, y + far * .22 * craggy(z, x, y, 2.3), z + z / r * n); } g.computeVertexNormals(); } // up close it is rounded rock, with hollows and ledges
    b.add(open ? g : faceted(g), (x, y, z, ny) => { const k = (y - FOOT) / (TOP - FOOT); return mix(mix(mix(deepRock, rock, k * 1.6), moss, (ny - .25) * 1.5 + (open ? .35 * craggy(x, y, z, 1.3) : 0)), pale, Math.max((k - .86) * 7, (.2 - k) * 5 * Math.max(0, ny))); }, S);
    for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, f = frame(OUT + .06), r = TUNNEL + .22 + rnd() * .22, c = f.p.addScaledVector(f.U, Math.cos(a) * r).addScaledVector(f.R, Math.sin(a) * r); lump(c.x, c.y, c.z, .34 + rnd() * .2, .32 + rnd() * .2, .3 + rnd() * .2, pick([0x6f8482, 0x5f7678, 0x7f8f86]), { ...S, rough: .25 }); } // the edge of the way out
    for (const k of cut) if (kept.has(k)) { const c = V(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); let to = null, near = 99; for (let s = -.6; s <= 1.2; s += .05) { const f = frame(OUT + s), d = c.distanceTo(f.p); if (d < near) { near = d; to = f.p; } } c.sub(to).setLength(Math.max(near, TUNNEL + .7)).add(to); lump(c.x, c.y, c.z, .62, .58, .6, pick([0x6f8482, 0x5f7678]), { ...S, rough: .22 }); } // and rocks all along where the mountain is cut open for it, so that no water shows in between
    for (let i = 0; i < (open ? 26 : 15); i++) { // coral on its two ridges
      const a = (i % 3 ? .98 : -1.12) + (rnd() - .5) * 1.1, u = .42 + rnd() * .44, r = reach(a, u, open), at = [Math.sin(a) * r, lerp(TOP, FOOT, u), -Math.cos(a) * r]; if (V(...at).distanceTo(mouth) < 3.4) continue; const w = .8 + rnd() * .5; coralAt(t, S, at, { h: w * 1.1, w, kinds: ['bsd', 'tbd', 'dbs'][i % 3], a: i * 1.7, more: open ? 3 : 0, side: open ? 2 : 1 });
    }
  }
  { const f = frame(LONG); b.add(new THREE.TorusGeometry(TUNNEL + .12, .17, 9, 40), K.brass, { ...S, at: [f.p.x, f.p.y, END.z - .12] }); b.add(new THREE.CircleGeometry(TUNNEL, 34), 0xffcf90, { ...S, emit: 1.1, at: [f.p.x, f.p.y, END.z - 9] }); landing(b, f.p.x, f.p.y, END.z - .12); } // the way in, with the lobby's light in it
}

export function burrow() {
  const t = nookTools({ lamps: 1, sea: 1 }), { b, rnd, pick, lump, limb, on, mat, row, RB, L } = t, PI = Math.PI;
  const soil = C(0x7a5236), dark = C(0x54361f), clay = C(0xa9683c), sandy = C(0xcaa06a), stone = C(0x77797a), blue = C(0x4f6870);
  const earth = (x, y, z) => { const w = y + .35 * Math.sin(x * 1.7 + z * .9) + .2 * Math.sin(z * 2.3 - x); if (w > -4.6) return mix(soil, dark, .5 + .5 * Math.sin(w * 3.1 + Math.sin(x * 2 + z) * .8)); if (w > -5.5) return mix(clay, sandy, .5 + .5 * Math.sin(w * 9)); if (w > -6.3) return mix(sandy, clay, .5 + .5 * Math.sin(w * 13)); return mix(mix(stone, sandy, .3 + .3 * Math.sin(w * 5.2)), blue, (-7.5 - w) / 3); };

  // ---- the walls, in one piece from the roots of the tree to the open sea
  const rough = (tt, a) => 1 + .045 * Math.sin(a * 5 + tt * 4) + .035 * Math.sin(a * 9 - tt * 7) + .02 * Math.sin(a * 14 + tt * 11), size = (tt) => lerp(HOLE, TUNNEL, sstep(tt, 2.4, 3.8));
  b.add(faceted(swept(.05, OUT + .2, 76, 0, PI * 2, 36, (tt, a) => size(tt) * rough(tt, a))), earth);
  { const g = new THREE.CylinderGeometry(HOLE, HOLE, 2.2, 36, 6, true).translate(0, way(.05).y + MID + 1.1, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), -P.getZ(i)), y = P.getY(i) - way(.05).y - MID, k = rough(.05 - y * .4 * (y > .01 ? 1 : 0), a) * (1 - .55 * sstep(y, 1.1, 2.2)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.index.array.reverse(); b.add(faceted(g), earth); b.add(new THREE.CircleGeometry(HOLE, 24).rotateX(PI / 2), dark, { at: [0, way(.05).y + MID + 2.12, 0] }); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + rnd() * .3, y = 3 - rnd() * 1.1, q = V(Math.sin(a), 0, Math.cos(a)), s = V(q.z, 0, -q.x), len = .8 + rnd() * 1.5; limb([q.clone().multiplyScalar(.7 + rnd() * .5).setY(y + .3), q.clone().multiplyScalar(1.5).setY(y - .25), q.clone().multiplyScalar(1.66).addScaledVector(s, .2).setY(y - len * .6), q.clone().multiplyScalar(1.68).addScaledVector(s, -.1).setY(y - len)], .085, .018, pick([0x8a6242, 0x7a5236]), { mat: 'bark' }, 12, 6, .05); }

  // ---- crooked shelves of books, from the first metre to where the floor comes up to meet you. [which way round, how high, how many shelves, how wide, how crooked]; half a turn is straight ahead
  const lampAt = (x, y, z, k = 1.1) => t.lantern(x, y, z, 0, k, 1.4, 1.1), SHELF = .3, seen = []; // seen: every book on them
  const unit = (a, y, n, w, tilt) => { const p = on(mat(Math.sin(a) * 1.5, y, Math.cos(a) * 1.5, 0, a + PI, tilt)), h = n * SHELF; for (const s of [-1, 1]) p(RB(.035, h + .05, .21, .008, 1), [s * (w / 2), h / 2, 0], K.mid, { ...W, grain: 'y' }); for (let i = 0; i <= n; i++) p(RB(w + (i === n ? .1 : 0), .028, .22, .008, 1), [0, i * SHELF, 0], i === n ? K.light : K.mid, W); p(new THREE.PlaneGeometry(w, h, 4, n * 2), [0, h / 2, -.095], K.dark, W); for (let i = 0; i < n; i++) seen.push(...row(p, -w / 2 + .02, w / 2 - .02, i * SHELF + .014, SHELF - .03, { z: .01, d: .15 })); return p; };
  const tops = [[PI, .62, 3, 1.0, .05], [PI + .74, .05, 3, .92, -.07], [PI - .76, -.35, 4, .92, .06], [PI + 1.5, .5, 3, .9, .05], [PI - 1.52, .3, 3, .9, -.06], [PI + .03, -1.25, 3, .98, -.06], [PI + .8, -1.95, 3, .9, .07], [PI - .8, -2.35, 3, .9, -.05], [PI + 1.56, -1.5, 3, .86, -.05], [PI - 1.56, -1.7, 3, .86, .07], [PI + .02, -2.75, 2, .9, .05]].map((q) => [unit(...q), q[2] * SHELF + .014]);
  seen.forEach((f, i) => t.title(f, i * 241 % COUNT(SHEETS.books))); // the whole sheet, well mixed: the visitor's own books turn up among the made-up ones
  // what stands on top of them
  const jar = (p, x, y) => { p(L([[0, 0], [.05, 0], [.054, .012], [.054, .1], [.046, .115], [.046, .128], [.05, .13], [.05, .145], [0, .147]], 20), [x, y, 0], 0xefe3c8); p(new THREE.CylinderGeometry(.0548, .0548, .055, 20, 1, true), [x, y + .055, 0], 0xd9782a); }; // orange marmalade, as in the book
  const books = (i, x, n) => t.stack(tops[i][0], x, tops[i][1], 0, n, .9);
  jar(tops[0][0], -.3, tops[0][1]); t.mug(tops[0][0], .3, tops[0][1], 0); jar(tops[5][0], .26, tops[5][1]); jar(tops[2][0], .1, tops[2][1]); books(1, .15, 4); books(5, -.25, 3); books(6, -.1, 5); books(7, .2, 3); t.mug(tops[1][0], -.28, tops[1][1], 0, K.teal);
  { const [p, y] = tops[2]; p(new THREE.SphereGeometry(.105, 22, 16), [-.25, y + .2, 0], 0x3f8290); p(new THREE.TorusGeometry(.125, .006, 6, 34), [-.25, y + .2, 0], K.brass, BR, [0, .7, .3]); p(L([[.06, 0], [.06, .012], [.012, .03], [.012, .09]], 18), [-.25, y, 0], K.brass, BR); } // a globe
  { const [p, y] = tops[7]; p(L([[0, 0], [.07, 0], [.075, .06], [.06, .12], [.02, .15], [.018, .2], [.024, .205], [.024, .22], [0, .222]], 18), [-.22, y, 0], 0x3f7a5c); } // a bottle, though not one that says what to do with it
  for (const [a, y, k] of [[PI - .38, .35, 1.0], [PI + .37, -.72, 1.0], [PI - .4, -2.05, 1.1], [PI + 1.13, 1.55, .9], [PI - 1.15, -1.0, .8], [.5, -1.5, .6]]) { const r = 1.42; lampAt(Math.sin(a) * r, y, Math.cos(a) * r, k); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(Math.sin(a) * 1.72, y + .3, Math.cos(a) * 1.72), V(Math.sin(a) * 1.55, y + .36, Math.cos(a) * 1.55), V(Math.sin(a) * r, y + .2, Math.cos(a) * r)]), 8, .01, 6), K.iron); }
  // pictures on pegs, none of them straight
  for (const [a, y, w, h, tilt, kind] of [[PI - .37, 1.15, .34, .25, .12, 'print1'], [PI + .38, 1.3, .3, .3, -.1, 'seal'], [PI + .4, -1.55, .3, .3, .14, 'oym'], [PI - .4, -1.25, .34, .25, -.13, 'print1']]) { const r = 1.6, M = mat(Math.sin(a) * r, y, Math.cos(a) * r, 0, a + PI, tilt), p = on(M), n = V(0, 0, .018).applyMatrix4(M); if (kind === 'print1') p(RB(w + .05, h + .05, .03, .008, 1), [0, 0, 0], K.dark, W); else p(new THREE.CylinderGeometry(w / 2 + .025, w / 2 + .025, .03, 36).rotateX(PI / 2), [0, 0, 0], K.brass, BR); t.pics.push({ kind, w, h, p: n.toArray(), r: [0, a + PI, tilt] }); }
  // things that never fall, each group turning a little by itself (see `drift` in place.js)
  const afloat = (name, at, f) => { b.set = name; f(on(mat(...at))); b.set = ''; };
  afloat('teapot', [.78, .15, -.98, .3, -.5, .35], (p) => { const c = 0xe9dcc0; p(L([[0, 0], [.05, 0], [.095, .03], [.112, .075], [.095, .12], [.055, .142], [.05, .148], [.03, .165], [0, .17]], 24), [0, 0, 0], c); p(new THREE.SphereGeometry(.014, 10, 8), [0, .18, 0], K.brass, BR); p(new THREE.TorusGeometry(.045, .009, 8, 18), [-.125, .078, 0], c); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.09, .05, 0), V(.145, .07, 0), V(.17, .125, 0), V(.195, .135, 0)]), 12, .014, 8), [0, 0, 0], c); p(new THREE.TorusGeometry(.111, .004, 6, 34).rotateX(PI / 2), [0, .075, 0], K.brass, BR); });
  afloat('novel', [-.72, -.75, -1.0, .75, .5, -.2], (p) => { for (const k of [-1, 1]) { const g = new THREE.PlaneGeometry(.15, .215, 6, 3).rotateX(-PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / .15 + .5, e = k > 0 ? u : 1 - u; P.setY(i, .006 + .03 * Math.sin(Math.min(1, e * 1.5 + .12) * PI * .62) * (1 - e * .3)); } g.computeVertexNormals(); p(g, [k * .0755, 0, 0], 0xf6eed8, { mat: 'print', ownUV: true }); } p(RB(.32, .008, .23, .003, 1), [0, -.001, 0], 0x7a2a1e); });
  afloat('watch', [.62, -2.15, -1.1, .15, -.5, .5], (p) => { p(new THREE.CylinderGeometry(.09, .09, .024, 34).rotateX(PI / 2), [0, 0, 0], K.brass, BR); p(new THREE.CircleGeometry(.079, 34), [0, 0, .0128], 0xf6f0e0); for (let i = 0; i < 12; i++) { const a = i * PI / 6; p(new THREE.BoxGeometry(.005, i % 3 ? .01 : .018, .002).translate(0, .066, 0).rotateZ(-a), [0, 0, .014], 0x1d1a17); } p(new THREE.BoxGeometry(.007, .042, .002).translate(0, .017, 0).rotateZ(1.05), [0, 0, .0155], 0x1d1a17); p(new THREE.BoxGeometry(.005, .06, .002).translate(0, .026, 0), [0, 0, .017], 0x1d1a17); p(new THREE.TorusGeometry(.021, .005, 8, 18), [0, .118, 0], K.brass, BR); p(new THREE.CylinderGeometry(.009, .009, .026, 10), [0, .098, 0], K.brass, BR); }); // the White Rabbit's, a few minutes slow

  // ---- the slide. A trough of worn planks between two brass rails, from the foot of the hole to the lobby
  const LIP = 1.12; b.add(swept(2.35, LONG, 110, PI - LIP, PI + LIP, 12, () => .62, -.42), (x, y, z) => mix(C(K.light), C(K.mid), .5 + .5 * Math.sin(z * 5.1 + y * 3)), { ...W, grain: 'z' });
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 60; i++) { const { p, R, U } = frame(lerp(2.35, LONG, i / 60)); pts.push(p.addScaledVector(U, -.42 - .62 * Math.cos(LIP)).addScaledVector(R, s * .62 * Math.sin(LIP))); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .03, 7), K.brass, BR); }
  // on the walls of the tunnel: what the ground has kept. a: 0 is overhead, a quarter turn is the wall to your right
  const wall = (tt, a, inset = .02) => { const { p, R, U, T } = frame(tt), d = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(R, Math.sin(a)), z = d.clone().negate(), y = d.clone().cross(T).multiplyScalar(-Math.sign(a) || 1).normalize(); if (y.y < 0) y.negate(); const x = V().crossVectors(y, z).normalize(); y.crossVectors(z, x); return on(new THREE.Matrix4().makeBasis(x, y, z).setPosition(p.addScaledVector(d, size(tt) * rough(tt, a) - inset))); };
  const shell = (tt, a, s, c = 0xe2d2ae) => { const p = wall(tt, a, .03), pts = [], n = 46; for (let i = 0; i <= n; i++) { const u = i / n, q = u * 5.6 * PI, r = s * (.07 + .93 * u ** 1.5); pts.push(V(Math.cos(q) * r, Math.sin(q) * r, 0)); } const cv = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(cv, 90, 1, 7), P = g.attributes.position; for (let i = 0; i <= 90; i++) { const q = cv.getPointAt(i / 90), r = s * (.045 + .2 * (i / 90) ** 1.4) * (1 + .14 * (i % 2)); for (let j = 0; j <= 7; j++) { const k = i * 8 + j; P.setXYZ(k, q.x + (P.getX(k) - q.x) * r, q.y + (P.getY(k) - q.y) * r, (P.getZ(k) - q.z) * r * .7); } } g.computeVertexNormals(); p(g, [0, 0, 0], c); }; // an ammonite
  const bones = (tt, a, s) => { const p = wall(tt, a, .025), c = 0xe9dcc0; p(new THREE.CapsuleGeometry(.018 * s, .95 * s, 3, 7).rotateZ(PI / 2), [0, 0, 0], c); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) { const h = s * .2 * Math.sin((i + 1.6) / 11 * PI); p(new THREE.CapsuleGeometry(.009 * s, h, 2, 5).translate(0, h / 2, 0).rotateZ(k > 0 ? .35 : PI - .35), [(i - 3.6) * .1 * s, 0, 0], c); } p(new THREE.SphereGeometry(.13 * s, 12, 8).scale(1.35, .8, .35), [-.62 * s, 0, 0], c); p(new THREE.SphereGeometry(.026 * s, 8, 6), [-.68 * s, .03 * s, .043 * s], 0x2a211a); for (const k of [-1, 1]) p(new THREE.ConeGeometry(.07 * s, .24 * s, 4).scale(1, 1, .25).rotateZ(PI / 2 + k * .6), [.6 * s, k * .08 * s, 0], c); }; // a big fish, long ago
  const bottle = (tt, a, c, r = 0) => { const p = wall(tt, a, .06), o = [0, 0, r]; p(L([[0, -.17], [.052, -.17], [.056, -.15], [.056, .02], [.022, .09], [.02, .16], [.026, .165], [.026, .18], [0, .181]], 14), [0, 0, 0], c, { emit: .1 }, o); p(new THREE.CylinderGeometry(.017, .019, .03, 8).translate(0, .19, 0), [0, 0, 0], K.light, {}, o); };
  shell(3.62, 1.35, .3); shell(4.38, -1.25, .36); shell(4.9, 1.0, .22, 0xcfc4b0); shell(5.12, -1.6, .2, 0xcfc4b0); bones(4.32, 1.4, 1.05); for (const [tt, a, c, r] of [[3.3, -1.2, 0x3f7a5c, .7], [3.42, -1.42, 0x8a5a24, -.4], [3.95, 1.75, 0x4f8a8c, 1.1], [3.98, -1.65, 0x3f7a5c, .3], [4.72, 1.7, 0x8a5a24, -.8]]) bottle(tt, a, c, r);
  { const p = wall(4.0, -1.0, .05); p(new THREE.CapsuleGeometry(.032, .62, 3, 8), [0, 0, 0], K.iron); p(new THREE.TorusGeometry(.07, .018, 7, 18), [0, .41, 0], K.iron); p(new THREE.CapsuleGeometry(.024, .34, 3, 7).rotateZ(PI / 2), [0, .24, 0], K.mid, W); p(new THREE.TorusGeometry(.27, .032, 7, 20, PI).rotateZ(PI), [0, -.08, 0], K.iron); for (const s of [-1, 1]) p(new THREE.ConeGeometry(.06, .13, 5).rotateZ(s * -.5), [s * .275, -.03, 0], K.iron); } // an old anchor, run away from something
  for (let i = 0; i < 12; i++) { const tt = 2.75 + i * .1 + rnd() * .06, a = (i % 2 ? 1 : -1) * (.3 + rnd() * .8), q = [0, .16, .3, .42].map((d, k) => { const f = frame(tt + d * .8), aa = a + (k % 2 ? .12 : -.08); return f.p.addScaledVector(f.U, Math.cos(aa) * (size(tt) * (k === 0 || k === 3 ? 1.04 : .93))).addScaledVector(f.R, Math.sin(aa) * (size(tt) * (k === 0 || k === 3 ? 1.04 : .93))); }); limb(q, .05, .014, 0x8a6242, { mat: 'bark' }, 10, 6); } // the last of the roots
  for (const [tt, a] of [[4.55, .75], [4.62, .9], [5.0, -.8], [5.07, -.66], [5.3, 1.3], [5.28, -1.45]]) { const p = wall(tt, a, 0); for (let i = 0; i < 5; i++) { const h = .1 + rnd() * .16; p(new THREE.ConeGeometry(.028 + rnd() * .02, h, 5).translate(0, h / 2, 0).rotateX(PI / 2), [(i - 2) * .05, (rnd() - .5) * .08, 0], pick([0x8fe6dc, 0x6fd0d8]), { emit: .55 }, [(rnd() - .5) * .9, (i - 2) * .28, 0]); } const l = V(); { const f = frame(tt); l.copy(f.p).addScaledVector(f.U, Math.cos(a) * 1.1).addScaledVector(f.R, Math.sin(a) * 1.1); } b.lamp(l.x, l.y, l.z, 0x7fe8e0, .4, { spread: .1 }); } // crystals, where the rock is oldest
  for (const [tt, a, k] of [[2.95, -.55, 1.0], [3.6, .5, 1.1], [4.2, -.45, 1.1], [4.85, .42, .9]]) { const f = frame(tt), q = f.p.clone().addScaledVector(f.U, Math.cos(a) * .98).addScaledVector(f.R, Math.sin(a) * .98); lampAt(q.x, q.y, q.z, k); b.add(new THREE.CylinderGeometry(.007, .007, .5, 5), K.iron, { at: [q.x, q.y + .45, q.z] }); }
  for (const tt of [3.2, 4.02, 4.78]) for (const [a0, a1] of [[-1.95, 1.95]]) { const pts = []; for (let i = 0; i <= 14; i++) { const f = frame(tt), a = lerp(a0, a1, i / 14), r = size(tt) * .95; pts.push(f.p.addScaledVector(f.U, Math.cos(a) * r).addScaledVector(f.R, Math.sin(a) * r)); } limb(pts, .085, .085, K.mid, W, 26, 6, .06); } // ribs of driftwood hold the roof up

  // ---- your chair, on two brass runners bent like a rocker's, so that they lie along the slide however steep it is
  b.set = 'chair'; { const p = on(mat(0, 0, 0, 0, PI, 0)); captainsChair(p); for (const s of [-1, 1]) { p(new THREE.TorusGeometry(.5, .02, 8, 30, 2.1).rotateZ(-PI / 2 - 1.05).rotateY(PI / 2), [s * .24, .485, 0], K.brass, BR); for (const z of [-.2, .2]) p(new THREE.CylinderGeometry(.014, .014, .1, 8), [s * .24, .045, z], K.brass, BR); } } b.set = '';

  // ---- outside. All of it is `deep:`, which fades into the water the further off it is, and isn't drawn until you are nearly there
  b.set = 'deep'; const S = {}; outside(t, S);
  // what waits at its foot: the lobby, the bar and the listening room, the same as from the elevator
  moved(t, DOCK, () => harbour(t, S, BED, { clear: (x, z) => z > 1 && Math.abs(x) < 3.2 }));
  b.set = '';

  const seat = { x: 0, z: 0, y: .475, face: 0, look: -.06 };
  return { ...t, seats: [], seat, ground: (x, z) => (Math.hypot(x, z) < .5 ? 0 : null), size: 1, kind: 'burrow', doors: [], spots: { start: [0, 0, 0] }, way, long: LONG, out: OUT, bed: BED, end: END.toArray(), tube: tubeOut(),
    parts: { chair: { p: [0, 0, 0], shine: .6 }, deep: { p: [0, 0, 0] }, teapot: { p: [.78, .15, -.98] }, novel: { p: [-.72, -.75, -1.0] }, watch: { p: [.62, -2.15, -1.1] } }, floats: ['teapot', 'novel', 'watch'],
    drinks: [[PI + .73, .05 + 3 * SHELF + .02, 1.47], [PI + .03, -1.25 + 3 * SHELF + .02, 1.47]].map(([a, y, r]) => [Math.sin(a) * r, y, Math.cos(a) * r]),
    sun: { dir: V(.25, 1, -.35).normalize().toArray(), color: [.62, 1.0, .95], soft: .25 }, sky: { low: [.24, .48, .5], high: [.30, .62, .62], sea: [.05, .13, .17] }, exposure: 1.35, fill: [.02, .024, .026], shine: { eye: [0, 1.2, 0], amount: .6 } };
}

// Builds something round its own middle and then sets it down somewhere else.
export function moved(t, [dx, dy, dz], build) {
  const { b } = t, had = Object.fromEntries(Object.entries(b.bins).map(([k, v]) => [k, v.length])), lamps = b.lamps.length, shown = t.pics.length; build(); for (const q of t.pics.slice(shown)) { q.p[0] += dx; q.p[1] += dy; q.p[2] += dz; }
  for (const [k, list] of Object.entries(b.bins)) for (const it of list.slice(had[k] || 0)) { it.geo.translate(dx, dy, dz); if (typeof it.color === 'function') { const c = it.color; it.color = (x, y, z, ny) => c(x - dx, y - dy, z - dz, ny); } }
  for (const l of b.lamps.slice(lamps)) { l.p[0] += dx; l.p[1] += dy; l.p[2] += dz; }
}

// Where the slide comes in: a short lit passage through the lobby's stern, ribbed in brass and floored in wood, so there is something to arrive at.
function landing(b, x, y, z) {
  const R = TUNNEL, L = 1.7, inner = within(new THREE.CylinderGeometry(R, R, L, 40, 10, true).rotateX(Math.PI / 2)), at = [x, y, z - L / 2]; b.add(inner, 0x2a5a66, { at });
  for (const d of [.5, 1.05, 1.6]) b.add(new THREE.TorusGeometry(R - .03, .055, 7, 40), K.brass, { at: [x, y, z - d] }); for (let i = 0; i < 14; i++) { const a = (i + .5) / 14 * 2 * Math.PI; b.add(new THREE.SphereGeometry(.045, 6, 4), K.brass, { at: [x + Math.sin(a) * (R + .13), y + Math.cos(a) * (R + .13), z + .17] }); }
  b.span(x - 1.12, y - .98, z - L, x + 1.12, y - .92, z, 0x9a6038, { mat: 'wood', grain: 'z', step: .16 });
  const end = z - L + .02; b.add(new THREE.RingGeometry(.01, R, 40, 6), 0x24505c, { at: [x, y, end] }); // the inner door, panelled wood in a brass ring, with the lobby's lamps behind its window
  b.add(new THREE.CylinderGeometry(1.08, 1.08, .08, 40).rotateX(Math.PI / 2), 0x8a4522, { mat: 'wood', at: [x, y, end + .05] }); b.add(new THREE.TorusGeometry(1.1, .075, 8, 44), K.brass, { at: [x, y, end + .1] }); b.add(new THREE.RingGeometry(.001, .52, 28, 4), 0xffb765, { emit: 1.15, at: [x, y + .08, end + .11] }); b.add(new THREE.TorusGeometry(.56, .06, 8, 36), K.brass, { at: [x, y + .08, end + .11] });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * Math.PI; b.add(new THREE.SphereGeometry(.04, 6, 4), K.brass, { at: [x + Math.sin(a) * .85, y + Math.cos(a) * .85, end + .1] }); }
  for (const s of [-1, 1]) { b.lamp(x + s * .8, y + .85, z - .75, 0xffb765, 1.5, { spread: .1 }); b.add(new THREE.SphereGeometry(.1, 10, 7), 0xffd9a0, { emit: 1.4, at: [x + s * .93, y + .98, z - .78] }); }
}
