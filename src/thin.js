import * as THREE from 'three';

// Fewer triangles for what is far away. Corners that lie closer together than `cell` metres are drawn as one, so buttons and nails come down to a few triangles each.
// Nothing new is stored: the corners, their paint and their light are shared, and only the list of triangles is shorter.
// only(x, z): which part of the shape may be thinned. The rest stays as it is. lit: keeps what is bright and what is dark apart as well, so that a seam doesn't run out over the plate beside it.
export function thin(geo, cell, only, lit) {
  const to = joined(geo, cell, { only, lit }), I = geo.index.array, out = []; for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && c !== a) out.push(a, b, c); }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(out); return g;
}
// Which corner stands in for each. apart: a number for every corner, to keep things from being joined to one another.
export function joined(geo, cell, { only, lit, apart } = {}) {
  const { position: p, normal: n, color: c } = geo.attributes, shade = (v) => (lit && c ? Math.min(7, Math.floor(Math.sqrt(c.getX(v) * .3 + c.getY(v) * .5 + c.getZ(v) * .2) * lit)) : 0), first = new Map(), to = new Uint32Array(p.count), side = (v) => (n ? (n.getX(v) > 0) + 2 * (n.getY(v) > 0) + 4 * (n.getZ(v) > 0) : 0), at = (v) => Math.floor(v / cell) + 4096; // corners that face different ways are kept apart, or a thin thing would close up
  for (let i = 0; i < p.count; i++) { to[i] = i; const x = p.getX(i), z = p.getZ(i); if (only && !only(x, z)) continue; let k = (((at(x) * 8192 + at(p.getY(i))) * 8192 + at(z)) * 8 + side(i)) * 8 + shade(i); if (apart?.[i]) k = `${k},${apart[i]}`; if (first.has(k)) to[i] = first.get(k); else first.set(k, i); }
  return to;
}

// A shape that is drawn thin from further than `far` metres off, measured from `mid`. Comes back as it was if there is little to gain.
export function thinned(m, { mid = [0, 0, 0], far, cell, only }) {
  const g = thin(m.geometry, cell, only); if (g.index.count > m.geometry.index.count * .85) return m;
  const lod = new THREE.LOD(), less = new THREE.Mesh(g, m.material); less.name = m.name; for (const [q, d] of [[m, 0], [less, far]]) { q.position.set(-mid[0], -mid[1], -mid[2]); lod.addLevel(q, d); } lod.position.set(...mid); return lod;
}

// For a wide open place that you move about in: a shape cut into square tiles, `size` metres across, each drawn thinner and thinner (steps: [from how many metres off, cell]; lit: as in `thin`) and left out when it is behind you.
// Outside x and z (from, to) everything goes with the tile at the edge. Returns a group to draw in its stead.
export function tiled(m, { size, steps, lit, x: [x0, x1], z: [z0, z1] }) {
  const all = new THREE.Group(), P = m.geometry.attributes.position, nx = Math.ceil((x1 - x0) / size), nz = Math.ceil((z1 - z0) / size), tile = (v, o, n) => Math.min(n - 1, Math.max(0, Math.floor((v - o) / size))), v = new THREE.Vector3(); all.name = `${m.name} in tiles`;
  const cut = (g) => { const I = g.index.array, to = Array.from({ length: nx * nz }, () => []); for (let i = 0; i < I.length; i += 3) to[tile((P.getX(I[i]) + P.getX(I[i + 1]) + P.getX(I[i + 2])) / 3, x0, nx) * nz + tile((P.getZ(I[i]) + P.getZ(I[i + 1]) + P.getZ(I[i + 2])) / 3, z0, nz)].push(I[i], I[i + 1], I[i + 2]); return to; }, whole = cut(m.geometry), less = steps.map(([far, cell]) => [far, cut(thin(m.geometry, cell, null, lit))]);
  whole.forEach((I, i) => {
    if (!I.length) return; const box = new THREE.Box3(), mid = new THREE.Vector3((Math.floor(i / nz) + .5) * size + x0, 0, (i % nz + .5) * size + z0), lod = new THREE.LOD(); for (const k of I) box.expandByPoint(v.fromBufferAttribute(P, k)); mid.y = Math.min(6, (box.min.y + box.max.y) / 2); lod.position.copy(mid);
    let last = 1 / 0; for (const [list, d] of [[I, 0], ...less.map(([d, cut]) => [cut[i], d])]) { if (list.length > last * .85) continue; last = list.length; const g = new THREE.BufferGeometry(); for (const k in m.geometry.attributes) g.setAttribute(k, m.geometry.attributes[k]); g.setIndex(list); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const q = new THREE.Mesh(g, m.material); q.name = m.name; q.position.set(-mid.x, -mid.y, -mid.z); q.userData.piece = true; lod.addLevel(q, d, .06); }
    all.add(lod);
  }); return all;
}
