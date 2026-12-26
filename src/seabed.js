import * as THREE from 'three';
import { reef } from './sea/reef.js'; import { REEFS } from './sea/reefs.js'; import { rng } from './sea/kit.js';
import { C, mix } from './places/kit.js';

// The sea floor round the buildings: sand, coral, boulders, kelp and sea grass, as seen from the slide and the elevator (lightly), and from close by when you are out diving (all of it).
// Measured as in complex.js, from the lobby's elevator, y up from the lobby's floor. After a change, bake `dive`, `ride` and `burrow`.
const { smoothstep: ss, lerp } = THREE.MathUtils, hyp = Math.hypot, PI = Math.PI;
const box = (x0, z0, x1, z1) => (x, z) => hyp(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
// Where things really stand. The hidden rooms are not on this list, and nothing out here is kept clear for them: the coral simply grows where it likes.
const STANDS = [
  (x, z) => hyp(x, z - Math.max(-7.35, Math.min(-.6, z))) - 2.6, // the lobby
  (x, z) => box(-9.5, -2.6, 7.5, -2.6)(x, z) - 1.5, // the walkways
  box(-19.4, -8.3, -8.9, 3.1), box(-25, -9.7, -18.5, -4), (x, z) => hyp(x + 28.1, z + 6.8) - 3.45, (x, z) => hyp(x - 11.75, z + 2.6) - 4.5, // the bar, the office, the Music Room, the listening room
];
export const LAMPS = [[-4.6, .6], [-7.4, .5], [4.9, .4], [-9.0, 4.3], [-14.2, 4.6], [-19.4, 4.2], [7.0, 3.5], [11.9, 4.0], [16.3, 2.0]]; // the lamp posts
export const near = (x, z) => Math.max(0, Math.min(...STANDS.map((f) => f(x, z)))); // how far it is to the nearest building
const slide = box(-1.6, .5, 1.6, 12); // and nothing grows under the glass tube
// How high the sand lies. Level by the buildings, then low dunes. It climbs to the island's foot, and on the far side it falls away into the deep.
export const sand = (x, z) => { const d = near(x, z), out = ss(d, 1.5, 11); return -.8 + .1 * Math.sin(x * .4) * Math.cos(z * .33) + out * (.42 * Math.sin(x * .23 + 1.3) * Math.cos(z * .19 + .4) + .2 * Math.sin(x * .47 - z * .31)) + .19 * Math.max(0, z - 7) * ss(z, 7, 13) + 1.6 * ss(hyp((x + 8) / 1.25, z + 3), 24, 42) * ss(z, -16, -2) - 9 * ss(-z + 2.5 * Math.sin(x * .16) + 1.2 * Math.sin(x * .41 + 1), 19, 40); };

// Coral, where you see it from inside the rooms, and more of it further out. [x, z, how high, how wide, what grows on it, how far the kinds and colours are shifted]
const FROM = { landing: ([x, z]) => [x, z - 5.55], office: ([x, z]) => [-21.2 + z - 3.4, -6.8 - x], pit: ([x, z]) => [11.75 - z, -2.6 + x] };
export const SPOTS = (() => {
  const all = [], fits = (x, z, w) => near(x, z) > w * .95 + .15 && slide(x, z) > w + .6 && !LAMPS.some(([a, b]) => hyp(x - a, z - b) < w + .5) && !all.some(([a, b, , v]) => hyp(x - a, z - b) < (w + v) * .85);
  for (const room in FROM) for (const [a, r, h, w, kinds] of REEFS[room].spots) { const [x, z] = FROM[room]([Math.sin(a) * r, -Math.cos(a) * r]); if (fits(x, z, w)) all.push([x, z, h, w, kinds, a]); }
  const rnd = rng(4021), KINDS = ['bfsd', 'tbds', 'fbtd', 'sbdt', 'bdts', 'tfbs']; for (let i = 0, n = 0; i < 900 && n < 26; i++) { const x = lerp(-40, 24, rnd()), z = lerp(-21, 13, rnd()), w = 1 + rnd() * .75, d = near(x, z); if (d < 2.4 || d > 13 || !fits(x, z, w * 1.6)) continue; all.push([x, z, w * (1.2 + rnd() * .7), w, KINDS[n++ % 6], n * 1.37]); }
  return all;
})();
const rocks = () => { const rnd = rng(77), out = []; for (let i = 0; out.length < 34 && i < 600; i++) { const x = lerp(-46, 34, rnd()), z = lerp(-34, 12, rnd()), s = .5 + rnd() ** 2 * 2.2, d = near(x, z); if (d < 1.2 + s || slide(x, z) < s + 1 || SPOTS.some(([a, b, , w]) => hyp(x - a, z - b) < w + s * .5) || LAMPS.some(([a, b]) => hyp(x - a, z - b) < s + .6)) continue; out.push([x, z, s]); } return out; };

// One rock with coral on it, in the baked light. What sways (kelp and fans) is left to the living sea. a: shifts its kinds and colours. more, side: as in sea/reef.js
export function coralAt(t, S, at, { h, w, kinds, a = 0, seed = 11, more = 0, side = 1 }) {
  const g = reef({ spots: [[a, 0, h, w, kinds]], sand: { y: -.12 }, seed, more, side, twice: false, leave: 'kf', bare: true }).geo; g.setAttribute('tone', g.attributes.color); g.deleteAttribute('color'); g.deleteAttribute('flap'); t.b.add(g, 0xffffff, { ...S, mat: S.mat ? `${S.mat.split(':')[0]}:coral` : 'coral', at });
}
// t, S, bed: as in complex.js. fine: for where you can come right up to it. clear(x, z): where nothing may grow.
export function seabed(t, S, bed, { fine = false, clear } = {}) {
  const { b, lump } = t;
  { // the sand: close together by the buildings, where the lamps fall on it, and wider apart further off
    const line = (from, a, b, to, step, grow) => { const mid = []; for (let v = a; v < b; v += step) mid.push(v); mid.push(b); const run = (at, end, d) => { const l = []; let s = step; while (d * (end - at) > 0) { s *= grow; at += d * s; l.push(d * (end - at) > 0 ? at : end); } return l; }; return [...run(a, from, -1).reverse(), ...mid, ...run(b, to, 1)]; };
    const [xs, zs] = fine ? [line(-105, -34, 20, 90, .52, 1.11), line(-95, -14, 9, 46, .52, 1.11)] : [line(-46, -33, 18, 34, .8, 1.25), line(-34, -12, 8, 30, .8, 1.25)];
    const pos = [], idx = [], n = zs.length; xs.forEach((x, i) => zs.forEach((z, j) => { pos.push(x, bed + sand(x, z), z); if (i && j) { const a = i * n + j, c = a - n; idx.push(c - 1, c, a - 1, c, a, a - 1); } })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const pale = C(0xd2c69a), cool = C(0x7fa69a), dark = C(0x3f7f88); b.add(g, (x, y, z) => mix(mix(pale, cool, .5 + .5 * Math.sin(x * .7 + Math.sin(z * .5) * 2) * Math.sin(z * .6 + x * .2) - .15), dark, Math.max(near(x, z) - 14, (bed - 2 - y) * 5) / 26), S);
  }
  SPOTS.forEach(([x, z, h, w, kinds, a], i) => { if (clear?.(x, z)) return; if (!fine && (i % 2 || near(x, z) > 7)) return; coralAt(t, S, [x, bed + sand(x, z), z], { h, w, kinds, a, seed: 11 + i, more: fine ? 6 : 0, side: fine ? 2 : 1 }); });
  for (const [x, z, s] of rocks()) if (!clear?.(x, z)) lump(x, bed + sand(x, z) + s * .16, z, s, s * .62, s * .85, [0x5f7678, 0x6f8482, 0x7f8f7a][Math.round(x * 7) & 1 ? 0 : s > 1 ? 1 : 2], { ...S, rough: .16, detail: fine ? 2 : 1 });
  if (!fine) { // from further off, a few tall strands are enough
    const { limb } = t; for (const [x, z, h] of kelpAt()) if (!clear?.(x, z)) { const y = bed + sand(x, z), v = (a, k, c) => new THREE.Vector3(x + a, y + h * k, z + c); for (const s of [0, 1]) limb([v(s * .3, 0, 0), v(.18 + s * .3, .35, .1), v(-.15 + s * .3, .7, 0), v(.12 + s * .3, s ? .8 : 1, .15)], .075, .02, s ? 0x5aa84e : 0x2f8a62, S, 8, 4); }
  }
}
// Kelp, in small stands a little way off from the buildings, so that it never hides them: [x, z, how tall]
export const kelpAt = () => { const rnd = rng(613), out = []; for (let i = 0; i < 700 && out.length < 66; i++) { const X = lerp(-42, 26, rnd()), Z = lerp(-21, 11, rnd()), d = near(X, Z); if (d < 4.5 || d > 15) continue; for (let k = 0; k < 5; k++) { const x = X + (rnd() - .5) * 2.6, z = Z + (rnd() - .5) * 2.6; if (slide(x, z) > 2.5) out.push([x, z, 3.4 + rnd() * 3.4]); } } return out; };
// Tufts of sea grass: [x, z, how tall]
export const grassAt = () => { const rnd = rng(929), out = []; for (let i = 0; i < 4000 && out.length < 420; i++) { const x = lerp(-38, 23, rnd()), z = lerp(-18, 10, rnd()), d = near(x, z); if (d < .35 || d > 10 || slide(x, z) < 1 || Math.sin(x * .9 + 2) * Math.sin(z * 1.1 + x * .3) < .15 || SPOTS.some(([a, b, , w]) => hyp(x - a, z - b) < w * .8)) continue; out.push([x, z, .22 + rnd() * .34]); } return out; };
