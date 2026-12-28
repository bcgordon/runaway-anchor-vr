// Smooth forms: each is f(x, y, z), the distance to a surface. mesh() turns one into triangles. Used for hair and beards.
import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a), { hypot, min, max, abs } = Math;
const mix = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
export const ball = ([a, b, c], r) => { const [A, B, C] = typeof r === 'number' ? [r, r, r] : r, m = min(A, B, C); return (x, y, z) => { x -= a; y -= b; z -= c; const k0 = hypot(x / A, y / B, z / C), k1 = hypot(x / A / A, y / B / B, z / C / C); return k1 < 1e-6 ? -m : k0 * (k0 - 1) / k1; }; };
export const rope = (pts, rs, n = 10) => {
  const c = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map((q) => V(...q))).getSpacedPoints(n) : [V(...pts[0]), V(...pts[1])], N = c.length - 1, R = c.map((_, i) => { const f = i / N * (rs.length - 1), j = min(rs.length - 2, Math.floor(f)); return rs.length === 1 ? rs[0] : rs[j] + (rs[j + 1] - rs[j]) * (f - j); });
  const S = c.slice(0, N).map((p, i) => { const d = c[i + 1].clone().sub(p); return [p.x, p.y, p.z, d.x, d.y, d.z, d.lengthSq(), R[i], R[i + 1] - R[i]]; });
  return (x, y, z) => { let best = 1e9; for (const s of S) { const a = x - s[0], b = y - s[1], c = z - s[2], k = max(0, min(1, (a * s[3] + b * s[4] + c * s[5]) / s[6])), d = hypot(a - s[3] * k, b - s[4] * k, c - s[5] * k) - s[7] - s[8] * k; if (d < best) best = d; } return best; };
};
export const join = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = mix(d, f[i](x, y, z), k); return d; }; // melted together
export const bunch = (k, f, spots) => { // f with a great many balls, [x, y, z, radius], melted into it. Only the ones close by are looked at
  const near = new Map(), key = (i, j, l) => (i + 50) * 10000 + (j + 50) * 100 + l + 50; for (const s of spots) { const e = s[3] + k + .6, [a, b, c] = s; for (let i = Math.floor((a - e) / 2); i <= (a + e) / 2; i++) for (let j = Math.floor((b - e) / 2); j <= (b + e) / 2; j++) for (let l = Math.floor((c - e) / 2); l <= (c + e) / 2; l++) { const q = key(i, j, l); if (!near.has(q)) near.set(q, []); near.get(q).push(s); } }
  return (x, y, z) => { let d = f(x, y, z); const L = near.get(key(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2))); if (L) for (const s of L) { const e = hypot(x - s[0], y - s[1], z - s[2]) - s[3]; if (e < d + k) d = mix(d, e, k); } return d; };
};
export const cut = (a, b, k = .4) => (x, y, z) => -mix(-a(x, y, z), b(x, y, z), k); // a, with b taken out
export const both = (a, b, k = .4) => (x, y, z) => -mix(-a(x, y, z), -b(x, y, z), k); // only where the two overlap
export const normal = (f, p, e = .12) => V(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize();
export function mesh(f, lo, hi, step) { // one point in every small cube the surface passes through
  const nx = Math.ceil((hi[0] - lo[0]) / step) + 1, ny = Math.ceil((hi[1] - lo[1]) / step) + 1, nz = Math.ceil((hi[2] - lo[2]) / step) + 1, D = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[I(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const cell = new Int32Array(D.length).fill(-1), P = [], Q = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let X = 0, Y = 0, Z = 0, m = 0; for (const [a, b] of E) { const da = D[I(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], db = D[I(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if (da < 0 === db < 0) continue; const t = da / (da - db); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; } if (m) { cell[I(i, j, k)] = P.length; P.push(V(lo[0] + (i + X / m) * step, lo[1] + (j + Y / m) * step, lo[2] + (k + Z / m) * step)); } }
  const C = (i, j, k) => cell[I(i, j, k)], q = (a, l) => { if (!l.some((v) => v < 0)) { if (!a) l.reverse(); Q.push([l[0], l[1], l[2]], [l[0], l[2], l[3]]); } };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[I(i, j, k)] < 0; if (a !== D[I(i + 1, j, k)] < 0) q(a, [C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k)]); if (a !== D[I(i, j + 1, k)] < 0) q(a, [C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1)]); if (a !== D[I(i, j, k + 1)] < 0) q(a, [C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k)]); }
  for (const p of P) for (let i = 0; i < 2; i++) { const d = f(p.x, p.y, p.z), n = normal(f, p, .03); p.addScaledVector(n, -max(-step * .4, min(step * .4, d))); } // settle each point onto the surface
  return [P, Q];
}
