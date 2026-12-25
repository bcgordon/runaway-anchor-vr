import * as THREE from 'three';
import { heap } from './cheer.js';

// The way down from the office to the den: the back corner of the rug rolls up, and the trapdoor under it swings open on the real room below.
// Nothing here is in the baked light, so the office needs no bake for it. The rug keeps the light it was baked with, corner by corner, as it rolls. What was under it takes the light that fell on the rug.
// k runs from 0, shut, to 1, open. First the rug rolls, then the door opens.
const V = (...a) => new THREE.Vector3(...a), { clamp, smoothstep: ease, lerp } = THREE.MathUtils, OAK = 0x7d4f2e, BRASS = 0xc99a45;
const R0 = .078, THICK = .017, PEEP = .3, LEAN = Math.PI / 2 + .2; // R0: how fat the roll is. PEEP: how much of the corner is always turned up, for whoever looks closely. LEAN: how far the door opens
export const LIFT = .42; // the rug is out of the way, and the door starts to open

export function trapdoor(place) {
  const { rug: [rx, rz, rw, rd, nx, nz], hole: [x0, z0, x1, z1], left, reach: [LX, LZ], board, deep = [] } = place.def.trap, { group } = place, old = group.getObjectByName('carpet'), floor = group.getObjectByName('floor'), X0 = rx - rw / 2, A0 = rz - rd / 2, sx = rw / nx, sz = rd / nz, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2;
  const root = new THREE.Group(); root.name = 'trapdoor'; root.userData.whole = true; group.add(root); // whole: flying doesn't feel for it
  const long = Math.hypot(LX, LZ), n = [-LZ / long, -LX / long], over = (x, z) => (x - left - LX) * n[0] + (z - A0) * n[1], most = over(left, A0); // over: how far past the line it rolls up to
  // ---- the light on the rug, anywhere on it
  const shine = old.geometry.attributes.color, paint = floor.geometry.attributes.color, put = new Float32Array(3), at = (i, j, k) => shine.array[(j * (nx + 1) + i) * 3 + k] / 65535;
  function lightAt(x, z) { const a = clamp((x - X0) / sx, 0, nx - .001), b = clamp((z - A0) / sz, 0, nz - .001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; for (let k = 0; k < 3; k++) put[k] = lerp(lerp(at(i, j, k), at(i + 1, j, k), u), lerp(at(i, j + 1, k), at(i + 1, j + 1, k), u), v); return put; }

  // ---- the corner of the rug, in much smaller pieces than the rest of it
  const I1 = Math.ceil((left + LX - X0) / sx + 1), J1 = Math.ceil(LZ / sz + 1), X1 = X0 + I1 * sx, A1 = A0 + J1 * sz, NX = Math.round((X1 - left) / .019), NZ = Math.round((A1 - A0) / .019), count = (NX + 1) * (NZ + 1), flat = new Float32Array(count * 2), uv = new Float32Array(count * 2), idx = [], back = [];
  { const keep = [], I = old.geometry.index.array; for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; if (!q.every((v) => v % (nx + 1) <= I1 && Math.floor(v / (nx + 1)) <= J1)) keep.push(...q); } old.geometry.setIndex(keep); }
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const q = j * (NX + 1) + i, x = lerp(left, X1, i / NX), z = lerp(A0, A1, j / NZ); flat.set([x, z], q * 2); uv.set([(x - X0) / rw, 1 - (z - A0) / rd], q * 2); if (i && j) { const c = [q - NX - 2, q - NX - 1, q - 1, q]; idx.push(c[0], c[2], c[1], c[1], c[2], c[3]); if (c.some((v) => over(flat[v * 2], flat[v * 2 + 1]) > -.02)) back.push(c[0], c[1], c[2], c[1], c[3], c[2]); } }
  const skin = (index, thick) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(index); g.userData.thick = thick; return g; };
  const top = skin(idx, 0), under = skin(back, .006), corner = new THREE.Mesh(top, new THREE.MeshBasicMaterial({ vertexColors: true, map: old.material.map })), lining = new THREE.Mesh(under, new THREE.MeshBasicMaterial({ vertexColors: true })); corner.name = 'rug corner'; root.add(corner, lining); { const [cx, cz, hx, hz] = [(left + X1) / 2, (A0 + A1) / 2, (X1 - left) / 2, (A1 - A0) / 2]; for (const g of [top, under]) g.boundingSphere = new THREE.Sphere(V(cx, R0, cz), Math.hypot(hx, hz) + R0 * 2); } // it only ever rolls inwards, so this holds all of it at any time
  const LINING = new THREE.Color(0xa58a60);
  function roll(k) { // k: how far it is rolled up
    const back = most * (1 - lerp(PEEP / most, 1, k)), c = THICK / (4 * Math.PI);
    for (const g of [top, under]) {
      const P = g.attributes.position.array, C = g.attributes.color.array, out = g.userData.thick;
      for (let i = 0; i < count; i++) {
        const x = flat[i * 2], z = flat[i * 2 + 1], q = over(x, z) - back, l = lightAt(x, z); let X = x, Y = .012, Z = z, up = 1;
        if (q > 0) { const a = (R0 - Math.sqrt(Math.max(0, R0 * R0 - 4 * c * q))) / (2 * c), r = R0 - THICK * a / (2 * Math.PI) + out, h = Math.sin(a) * r - q; X += n[0] * h; Z += n[1] * h; Y += R0 - Math.cos(a) * r; up = Math.cos(a); } else if (out) Y = .004;
        P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; const s = out ? .5 + .5 * Math.max(0, -up) : .3 + .7 * Math.max(0, up); for (let k = 0; k < 3; k++) C[i * 3 + k] = l[k] * s * (out ? [LINING.r, LINING.g, LINING.b][k] : 1);
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    }
    return back;
  }

  // ---- the floorboards under it, and the trapdoor cut from them
  const boards = new THREE.BufferGeometry(), from = [], tint = new THREE.Color(board);
  { const P = floor.geometry.attributes.position, U = floor.geometry.attributes.uv, I = floor.geometry.index.array, keep = [], mine = [], seen = new Map(), pos = [], uvs = [], N = (v) => Math.abs(P.getY(v)) < .001 && P.getX(v) > X0 - .1 && P.getX(v) < X1 && P.getZ(v) > A0 - .12 && P.getZ(v) < A1;
    for (let t = 0; t < I.length; t += 3) { const q = [I[t], I[t + 1], I[t + 2]]; if (!q.every(N)) { keep.push(...q); continue; } for (const v of q) { if (!seen.has(v)) { seen.set(v, seen.size); from.push(v); pos.push(P.getX(v), P.getY(v), P.getZ(v)); uvs.push(U.getX(v), U.getY(v)); } mine.push(seen.get(v)); } }
    floor.geometry.setIndex(keep); boards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); boards.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); boards.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3)); boards.setIndex(mine); }
  const cut = (inside) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, map: floor.material.map }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vOn;\nvoid main() {\n  vOn = position.xz;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec2 vOn;\nvoid main() {\n  if (${inside ? '!' : ''}(vOn.x > ${x0.toFixed(4)} && vOn.x < ${x1.toFixed(4)} && vOn.y > ${z0.toFixed(4)} && vOn.y < ${z1.toFixed(4)})) discard;`); }; m.customProgramCacheKey = () => `trapdoor${inside}`; return m; };
  const patch = new THREE.Mesh(boards, cut(false)), lid = new THREE.Group(), face = new THREE.Mesh(boards, cut(true)); face.position.set(-cx, 0, -z0); lid.position.set(cx, 0, z0); lid.add(face); root.add(patch, lid);
  function relight(back) { // what the rug hid takes the rug's light. Close to the roll it is darker
    const C = boards.attributes.color.array, P = boards.attributes.position.array, bare = [tint.r, tint.g, tint.b], { deep: D = 1 } = place.def.moods?.[Object.keys(place.def.moods)[place.mood]] || {};
    for (let i = 0; i < from.length; i++) { const x = P[i * 3], z = P[i * 3 + 2], own = x < X0 + .01 || z < A0 + .01, l = own ? null : lightAt(x, z), q = over(x, z) - back - R0, dim = 1 - .5 * Math.exp(-Math.max(0, q) / .06); for (let k = 0; k < 3; k++) C[i * 3 + k] = own ? paint.array[from[i] * 3 + k] / 65535 : dim * (1 - (1 - Math.min(.995, l[k]) ** (1 / D)) ** bare[k]) ** D; }
    boards.attributes.color.needsUpdate = true;
  }

  // ---- what isn't floorboards: the brass edge of the hole, and the frame, the ring and the hinges under the door
  const lit = (h, spot) => { const m = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.spot = spot; place.tint?.(m); return m; }, M = (x, y, z, a = 0) => new THREE.Matrix4().makeRotationX(a).setPosition(x, y, z);
  { const h = heap(), e = .022; for (const s of [-1, 1]) { h.add(new THREE.BoxGeometry(w + e * 2, .008, e), BRASS, M(cx, .003, s < 0 ? z0 - e / 2 : z1 + e / 2)); h.add(new THREE.BoxGeometry(e, .008, d), BRASS, M(s < 0 ? x0 - e / 2 : x1 + e / 2, .003, (z0 + z1) / 2)); } root.add(lit(h, V(cx, .5, z1))); }
  { const h = heap(), stand = new THREE.Matrix4().makeRotationX(-LEAN), lay = stand.clone().invert(), add = (g, c, x, y, z, turn = 0) => h.add(g.applyMatrix4(M(x, y, z, turn)).applyMatrix4(stand), c); // shaded the way it will stand, then laid down shut
    add(new THREE.BoxGeometry(w - .012, .016, d - .012), 0x6b432a, 0, -.0095, d / 2);
    add(new THREE.TorusGeometry(.042, .006, 9, 32).rotateX(Math.PI / 2), BRASS, 0, -.052, d - .19); add(new THREE.CylinderGeometry(.02, .02, .012, 20), BRASS, 0, -.046, d - .145); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.05, .006, .11), BRASS, s * w * .33, -.045, .06); add(new THREE.CylinderGeometry(.01, .01, .07, 14).rotateZ(Math.PI / 2), BRASS, s * w * .33, -.004, -.004); }
    const m = lit(h, V(cx, .5, z1 + .2)); m.geometry.applyMatrix4(lay); lid.add(m); }
  const wooden = (geo, color, map, x, y, z, along = 'x') => { const g = geo.translate(x, y, z), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, c = new THREE.Color(color), col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const at = along === 'x' ? [P.getX(i) / 2, P.getZ(i)] : [P.getZ(i) / 2, P.getX(i)], l = N.getY(i) < -.5 ? .92 : .6; U.setXY(i, ...at); col.set([c.r * l, c.g * l, c.b * l], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, map })); m.spot = V(cx, .5, z1 + .2); place.tint?.(m); lid.add(m); };
  { const wood = group.getObjectByName('wood').material.map; wooden(new THREE.PlaneGeometry(w - .012, d - .012).rotateX(Math.PI / 2), 0x8a5a3a, floor.material.map, 0, -.018, d / 2, 'z'); for (const z of [.08, d - .08]) wooden(new THREE.BoxGeometry(w - .08, .022, .07), OAK, wood, 0, -.03, z); wooden(new THREE.BoxGeometry(.07, .02, d - .22), OAK, wood, 0, -.029, d / 2, 'z'); }
  { const h = heap(); h.add(new THREE.TorusGeometry(.03, .0035, 7, 28).rotateX(Math.PI / 2), BRASS, M(0, .002, d - .09)); lid.add(lit(h, V(cx, .4, z1))); } // a flat ring to lift it by

  let was = -1, seen = -1, k = 0, line = 0; const solid = [x0 - .02, z0 - .3, x1 + .02, z1 + .02];
  const me = { root, rug: corner, lid, face, get open() { return k; }, goal: 0, at: 0, moving: false, left: 0, size: V(w, .05, d), hole: V(cx, .02, (z0 + z1) / 2), stands: V(cx, d / 2, z0 - .1),
    in: (x, z) => over(x, z) > -.26, // standing on what is about to roll up
    set(to) { k = to; lid.rotation.x = -LEAN * ease(k, LIFT, 1); const i = place.solids.indexOf(solid), on = k > LIFT; if (on && i < 0) place.solids.push(solid); if (!on && i >= 0) place.solids.splice(i, 1); me.tick(); },
    tick() { // the rug and the boards follow the room's lighting
      const r = ease(k, 0, LIFT + .1), v = shine.version + paint.version; if (r === was && v === seen) return; was = r; seen = v; line = roll(r); relight(line);
    } };
  me.set(0); return me;
}
