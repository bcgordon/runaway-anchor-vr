import * as THREE from 'three';
import { joined } from './thin.js';

// Three ways of asking less of the headset. Neither changes what you see.

// A picture that is painted once is on the graphics chip from the first time it is drawn, so the canvas it was painted on can go. All of them together were over half a gigabyte.
// Only for pictures nothing paints on again, or whose painter sets the size of the canvas first (src/spines.js).
export function settle(t) { const c = t.image; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; return t; }

// A room is a few very big shapes, one for each kind of surface, and a shape is drawn whole if any of it is in view. This cuts the big ones into pieces by where they stand, so what is behind you isn't drawn.
// Nothing is copied: the pieces share the corners, their light and one list of triangles, each with its own stretch of it. The whole shape stays, undrawn, for whatever looks it up or changes its light.
const BIG = 9000, SMALL = 1200, MOST = 6; // in triangles: what is worth cutting, and the least a piece should have. MOST: pieces along the longer side
// far: { cells: { surface: size }, apart(m) }, for a room that can be seen from the next one. Its pieces come in two coarser versions as well, for when they are a way off (`byDistance`).
export function split(group, leave = [], far = null) {
  const all = []; group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.geometry.index && o.geometry.index.count >= BIG * 3 && !o.geometry.groups.length && !o.material.transparent && !leave.includes(o)) all.push(o); }); for (const m of all) cut(m, far?.cells?.[m.name.split(':').at(-1)], far?.apart?.(m)); return all.filter((m) => m.userData.far);
}
const STEPS = [[3.6, 1], [6.5, 1.8], [10, 3], [14, 5]], EDGE = .25; // from how many metres off each version is drawn, and how much coarser it is. EDGE: how much nearer you have to come again before it changes back, so that it never flickers
function cut(m, cell0, apart) { const [cell1, extra = 0] = [cell0].flat(); m.userData.extra = extra;
  const g = m.geometry, P = g.attributes.position.array, I = g.index.array, n = I.length / 3; g.computeBoundingBox(); const { min, max } = g.boundingBox, wide = max.x - min.x, deep = max.z - min.z, cell = Math.max(1.5, Math.max(wide, deep) / MOST), nx = Math.max(1, Math.round(wide / cell)), nz = Math.max(1, Math.round(deep / cell)); if (nx * nz < 2) return;
  const of = new Uint16Array(n), many = new Uint32Array(nx * nz), at = (v, lo, l, k) => Math.min(k - 1, Math.max(0, Math.floor((v - lo) / l * k)));
  for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3; many[of[t] = at((P[a] + P[b] + P[c]) / 3, min.x, wide, nx) * nz + at((P[a + 2] + P[b + 2] + P[c + 2]) / 3, min.z, deep, nz)]++; }
  const into = Array.from(many, (_, i) => i); for (let i = 0; i < into.length; i++) if (many[i] && many[i] < SMALL) { // too few to be worth a piece of their own: they go with the nearest that has enough
    let best = -1, near = 1e9; for (let j = 0; j < many.length; j++) if (many[j] >= SMALL) { const d = Math.hypot(Math.floor(i / nz) - Math.floor(j / nz), i % nz - j % nz); if (d < near) { near = d; best = j; } } if (best >= 0) into[i] = best; }
  const size = new Uint32Array(many.length), from = new Uint32Array(many.length); many.forEach((k, i) => { size[into[i]] += k; }); let sum = 0; size.forEach((k, i) => { from[i] = sum; sum += k; }); if (size.filter((k) => k).length < 2) return;
  const out = new (g.attributes.position.count < 65536 ? Uint16Array : Uint32Array)(I.length), next = from.slice(); for (let t = 0; t < n; t++) { const o = next[into[of[t]]]++ * 3; out[o] = I[t * 3]; out[o + 1] = I[t * 3 + 1]; out[o + 2] = I[t * 3 + 2]; }
  const list = new THREE.BufferAttribute(out, 1), box = new THREE.Box3(), v = new THREE.Vector3(); g.setIndex(list);
  const less = cell0 ? STEPS.map(([, k]) => { const to = joined(g, cell1 * k, { apart }), ends = [], idx = []; size.forEach((many, i) => { const start = idx.length; for (let j = from[i] * 3; j < (from[i] + many) * 3; j += 3) { const a = to[out[j]], b = to[out[j + 1]], c = to[out[j + 2]]; if (a !== b && b !== c && c !== a) idx.push(a, b, c); } ends.push([start, idx.length - start]); }); return { idx: new THREE.BufferAttribute(new out.constructor(idx), 1), ends }; }) : [];
  size.forEach((k, i) => {
    if (!k) return; const q = new THREE.BufferGeometry(); for (const name in g.attributes) q.setAttribute(name, g.attributes[name]); q.setIndex(list); q.setDrawRange(from[i] * 3, k * 3);
    box.makeEmpty(); for (let j = from[i] * 3; j < (from[i] + k) * 3; j++) box.expandByPoint(v.fromArray(P, out[j] * 3)); q.boundingBox = box.clone(); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const piece = new THREE.Mesh(q, m.material); piece.renderOrder = m.renderOrder; piece.matrixAutoUpdate = false; piece.userData.piece = true; m.add(piece);
    if (cell0) { const steps = [q]; for (const { idx, ends } of less) { const l = new THREE.BufferGeometry(), [start, n] = ends[i]; if (!n || n > steps.at(-1).drawRange.count * .85) { steps.push(steps.at(-1)); continue; } for (const name in g.attributes) l.setAttribute(name, g.attributes[name]); l.setIndex(idx); l.setDrawRange(start, n); l.boundingBox = q.boundingBox; l.boundingSphere = q.boundingSphere; steps.push(l); } if (steps.at(-1) !== q) { piece.userData.steps = steps; (m.userData.far ||= []).push(piece); } }
  });
  m.layers.disableAll(); // the whole of it isn't drawn; its pieces are
}

// A pair: the second is how much further off that begins, for what is outside the windows.
// The bar and the office, which are both drawn while the door between them is open. How fine each surface stays from a way off, in metres; what isn't here is flat or has a picture on it, and stays as it is.
export const FAR = { hide: .028, plain: .02, leather: .02, velvet: .02, metal: .02, anchor: .02, enamel: .016, gloss: .014, flask: .012, brass: .011, 'sea bed': [.08, 4], 'rug corner': .045 };

// Each piece as fine as it needs to be from where you stand. Called every frame for the rooms that are drawn.
const back = new THREE.Matrix4(), at = new THREE.Vector3();
export function byDistance(wholes, eye, by = 1) { // by: everything counts as this many times as far, for a room that is only seen through a distant doorway
  for (const m of wholes) { at.copy(eye).applyMatrix4(back.copy(m.matrixWorld).invert());
    for (const p of m.userData.far) { const { steps } = p.userData, d = steps[0].boundingBox.distanceToPoint(at) * by - m.userData.extra, now = p.userData.step || 0; let k = 0; for (let i = 0; i < STEPS.length; i++) if (d > STEPS[i][0] - (now > i ? EDGE : 0)) k = i + 1; if (k !== now) { p.userData.step = k; p.geometry = steps[k]; } } }
}
