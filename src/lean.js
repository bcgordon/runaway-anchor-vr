import * as THREE from 'three';

// Two ways of asking less of the headset. Neither changes what you see.

// A picture that is painted once is on the graphics chip from the first time it is drawn, so the canvas it was painted on can go. All of them together were over half a gigabyte.
// Only for pictures nothing paints on again, or whose painter sets the size of the canvas first (src/spines.js).
export function settle(t) { const c = t.image; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; return t; }

// A room is a few very big shapes, one for each kind of surface, and a shape is drawn whole if any of it is in view. This cuts the big ones into pieces by where they stand, so what is behind you isn't drawn.
// Nothing is copied: the pieces share the corners, their light and one list of triangles, each with its own stretch of it. The whole shape stays, undrawn, for whatever looks it up or changes its light.
const BIG = 9000, SMALL = 1200, MOST = 6; // in triangles: what is worth cutting, and the least a piece should have. MOST: pieces along the longer side
export function split(group, leave = []) {
  const all = []; group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.geometry.index && o.geometry.index.count >= BIG * 3 && !o.geometry.groups.length && !o.material.transparent && !leave.includes(o)) all.push(o); }); for (const m of all) cut(m); return all.length;
}
function cut(m) {
  const g = m.geometry, P = g.attributes.position.array, I = g.index.array, n = I.length / 3; g.computeBoundingBox(); const { min, max } = g.boundingBox, wide = max.x - min.x, deep = max.z - min.z, cell = Math.max(1.5, Math.max(wide, deep) / MOST), nx = Math.max(1, Math.round(wide / cell)), nz = Math.max(1, Math.round(deep / cell)); if (nx * nz < 2) return;
  const of = new Uint16Array(n), many = new Uint32Array(nx * nz), at = (v, lo, l, k) => Math.min(k - 1, Math.max(0, Math.floor((v - lo) / l * k)));
  for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3; many[of[t] = at((P[a] + P[b] + P[c]) / 3, min.x, wide, nx) * nz + at((P[a + 2] + P[b + 2] + P[c + 2]) / 3, min.z, deep, nz)]++; }
  const into = Array.from(many, (_, i) => i); for (let i = 0; i < into.length; i++) if (many[i] && many[i] < SMALL) { // too few to be worth a piece of their own: they go with the nearest that has enough
    let best = -1, near = 1e9; for (let j = 0; j < many.length; j++) if (many[j] >= SMALL) { const d = Math.hypot(Math.floor(i / nz) - Math.floor(j / nz), i % nz - j % nz); if (d < near) { near = d; best = j; } } if (best >= 0) into[i] = best; }
  const size = new Uint32Array(many.length), from = new Uint32Array(many.length); many.forEach((k, i) => { size[into[i]] += k; }); let sum = 0; size.forEach((k, i) => { from[i] = sum; sum += k; }); if (size.filter((k) => k).length < 2) return;
  const out = new (g.attributes.position.count < 65536 ? Uint16Array : Uint32Array)(I.length), next = from.slice(); for (let t = 0; t < n; t++) { const o = next[into[of[t]]]++ * 3; out[o] = I[t * 3]; out[o + 1] = I[t * 3 + 1]; out[o + 2] = I[t * 3 + 2]; }
  const list = new THREE.BufferAttribute(out, 1), box = new THREE.Box3(), v = new THREE.Vector3(); g.setIndex(list);
  size.forEach((k, i) => {
    if (!k) return; const q = new THREE.BufferGeometry(); for (const name in g.attributes) q.setAttribute(name, g.attributes[name]); q.setIndex(list); q.setDrawRange(from[i] * 3, k * 3);
    box.makeEmpty(); for (let j = from[i] * 3; j < (from[i] + k) * 3; j++) box.expandByPoint(v.fromArray(P, out[j] * 3)); q.boundingBox = box.clone(); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const piece = new THREE.Mesh(q, m.material); piece.renderOrder = m.renderOrder; piece.matrixAutoUpdate = false; piece.userData.piece = true; m.add(piece);
  });
  m.layers.disableAll(); // the whole of it isn't drawn; its pieces are
}
