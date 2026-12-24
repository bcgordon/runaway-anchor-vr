import * as THREE from 'three';

// Fewer triangles for what is far away. Corners that lie closer together than `cell` metres are drawn as one, so buttons and nails come down to a few triangles each.
// Nothing new is stored: the corners, their paint and their light are shared, and only the list of triangles is shorter.
// only(x, z): which part of the shape may be thinned. The rest stays as it is.
export function thin(geo, cell, only) {
  const { position: p, normal: n } = geo.attributes, I = geo.index.array, first = new Map(), to = new Uint32Array(p.count), out = [], side = (v) => (n ? (n.getX(v) > 0) + 2 * (n.getY(v) > 0) + 4 * (n.getZ(v) > 0) : 0), at = (v) => Math.floor(v / cell) + 4096; // corners that face different ways are kept apart, or a thin thing would close up
  for (let i = 0; i < p.count; i++) { to[i] = i; const x = p.getX(i), z = p.getZ(i); if (only && !only(x, z)) continue; const k = ((at(x) * 8192 + at(p.getY(i))) * 8192 + at(z)) * 8 + side(i); if (first.has(k)) to[i] = first.get(k); else first.set(k, i); }
  for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && c !== a) out.push(a, b, c); }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(out); return g;
}

// A shape that is drawn thin from further than `far` metres off, measured from `mid`. Comes back as it was if there is little to gain.
export function thinned(m, { mid = [0, 0, 0], far, cell, only }) {
  const g = thin(m.geometry, cell, only); if (g.index.count > m.geometry.index.count * .85) return m;
  const lod = new THREE.LOD(), less = new THREE.Mesh(g, m.material); less.name = m.name; for (const [q, d] of [[m, 0], [less, far]]) { q.position.set(-mid[0], -mid[1], -mid[2]); lod.addLevel(q, d); } lod.position.set(...mid); return lod;
}
