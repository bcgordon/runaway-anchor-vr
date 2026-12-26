import * as THREE from 'three';
// How high things stand, everywhere round the buildings, felt from their real shapes. What swims there goes over it: up one side of a roof and down the other, and never through it.
// Kept a little wide and soft, so that a fish starts to rise before it gets there. Returns a function: the height at x, z. leave(x, y, z): what not to count
const STEP = .5, X0 = -52, Z0 = -46, NX = 184, NZ = 144, WIDE = 3, SOFT = 2;
export function heights(meshes, floor, leave = () => false) {
  let h = new Float32Array(NX * NZ).fill(-99); const a = new THREE.Vector3(), at = (v, o) => (v - o) / STEP;
  for (const m of meshes) { const P = m.geometry.attributes.position, I = m.geometry.index.array; for (let i = 0; i < I.length; i += 3) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = -1e9; for (let k = 0; k < 3; k++) { a.fromBufferAttribute(P, I[i + k]); x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z); y = Math.max(y, a.y); }
    if (x1 - x0 > 3 || z1 - z0 > 3 || leave(a.x, y, a.z)) continue; const j1 = Math.min(NZ - 1, Math.floor(at(z1, Z0))), i1 = Math.min(NX - 1, Math.floor(at(x1, X0))); for (let p = Math.max(0, Math.floor(at(x0, X0))); p <= i1; p++) for (let q = Math.max(0, Math.floor(at(z0, Z0))); q <= j1; q++) h[p * NZ + q] = Math.max(h[p * NZ + q], y); } }
  for (let p = 0; p < NX; p++) for (let q = 0; q < NZ; q++) h[p * NZ + q] = Math.max(h[p * NZ + q], floor(X0 + (p + .5) * STEP, Z0 + (q + .5) * STEP));
  const pass = (r, f) => { for (const [dp, dq] of [[1, 0], [0, 1]]) { const o = new Float32Array(h.length); for (let p = 0; p < NX; p++) for (let q = 0; q < NZ; q++) { let v = f(); for (let k = -r; k <= r; k++) { const i = Math.min(NX - 1, Math.max(0, p + k * dp)), j = Math.min(NZ - 1, Math.max(0, q + k * dq)); v = f(v, h[i * NZ + j]); } o[p * NZ + q] = v; } h = o; } };
  pass(WIDE, (v, n) => (n === undefined ? -99 : Math.max(v, n))); pass(SOFT, (v, n) => (n === undefined ? 0 : v + n / (SOFT * 2 + 1)));
  return (x, z) => { const u = Math.min(NX - 1.001, Math.max(0, at(x, X0) - .5)), v = Math.min(NZ - 1.001, Math.max(0, at(z, Z0) - .5)), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, o = i * NZ + j; return (h[o] * (1 - t) + h[o + 1] * t) * (1 - s) + (h[o + NZ] * (1 - t) + h[o + NZ + 1] * t) * s; };
}
