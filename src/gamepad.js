import * as THREE from 'three';

// The game controller you hold in the den while a game is on, in the colors of the two on the rug. Our own make: no real maker's shape, signs or name.
// Its own space, in metres: x to the right, y up out of its face, z towards you. The buttons don't move: it is there to be seen in your hands.
const V = (...a) => new THREE.Vector3(...a), CREAM = 0xe6d6b4, TEAL = 0x1f4550, CHAR = 0x24211f, ORANGE = 0xd9772b, RUST = 0xa8442a, BRASS = 0xc99a45;

// ---- the shell: a rounded slab run together with two handles. How far a point is from its skin, and then a net drawn over the skin.
const FROM = V(.05, -.004, .004), TO = V(.067, -.026, .072), smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
function skin(x, y, z) {
  x = Math.abs(x); const r = .0095, qx = x - (.064 - r), qy = Math.abs(y) - (.0135 - r), qz = Math.abs(z + .002) - (.03 - r - .1 * Math.max(0, .03 - x)), slab = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  const dx = TO.x - FROM.x, dy = TO.y - FROM.y, dz = TO.z - FROM.z, t = Math.max(0, Math.min(1, ((x - FROM.x) * dx + (y - FROM.y) * dy + (z - FROM.z) * dz) / (dx * dx + dy * dy + dz * dz))), arm = Math.hypot(x - FROM.x - dx * t, y - FROM.y - dy * t, z - FROM.z - dz * t) - (.0175 - .0035 * t); return smin(slab, arm, .02);
}
function shell(step = .0045) {
  const lo = [-.092, -.048, -.04], n = [.184, .072, .136].map((s) => Math.ceil(s / step) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), D = new Float32Array(n[0] * n[1] * n[2]), cell = new Int32Array(D.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[at(i, j, k)] = skin(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { // one corner in every cell the skin goes through, in the middle of where it crosses the edges
    let c = 0, x = 0, y = 0, z = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const e = a | b, da = D[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], de = D[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]; if ((da < 0) === (de < 0)) continue; const t = da / (da - de); x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); c++; }
    if (c) { cell[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (k + z / c) * step); }
  }
  const side = [1, n[0], n[0] * n[1]]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const o = at(i, j, k); for (let a = 0; a < 3; a++) { const out = D[o] < 0; if (out === D[o + side[a]] < 0) continue; const u = side[(a + 1) % 3], v = side[(a + 2) % 3], q = [cell[o - u - v], cell[o - v], cell[o], cell[o - u]]; if (!out) q.reverse(); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const nor = [], e = 1e-4; for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = pos.slice(i, i + 3), g = V(skin(x + e, y, z) - skin(x - e, y, z), skin(x, y + e, z) - skin(x, y - e, z), skin(x, y, z + e) - skin(x, y, z - e)).normalize(); nor.push(g.x, g.y, g.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// Everything on it, with a soft light from above worked into the colors
const LIGHT = V(-.25, .9, -.35).normalize(), EYE = V(0, .75, .66).normalize(), HALFWAY = LIGHT.clone().add(EYE).normalize();
function parts() {
  const pos = [], col = [], n = V(), p = V(), c = new THREE.Color(), add = (g, color, { at = [0, 0, 0], turn = [0, 0, 0], gloss = .12 } = {}) => {
    g = (g.index ? g.toNonIndexed() : g).applyMatrix4(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(1, 1, 1))); const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const k = .3 + .28 * (n.y * .5 + .5) + .5 * Math.max(0, n.dot(LIGHT)), s = gloss * Math.max(0, n.dot(HALFWAY)) ** 24, q = c.set(typeof color === 'function' ? color(p, n) : color); pos.push(p.x, p.y, p.z); col.push(Math.min(1, q.r * k + s), Math.min(1, q.g * k + s), Math.min(1, q.b * k + s * .9)); } g.dispose();
  };
  const TOP = .0135, disc = (r, h, seg = 20, b = r * .92) => new THREE.CylinderGeometry(b, r, h, seg), box = (w, h, d, r) => { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2).absarc(-x, y, r, Math.PI / 2, Math.PI).absarc(-x, -y, r, Math.PI, Math.PI * 1.5).absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const e = Math.min(h * .3, r * .6); return new THREE.ExtrudeGeometry(s, { depth: h - e * 2, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, e - h / 2).rotateX(-Math.PI / 2); };
  add(shell(), CREAM); add(box(.05, .003, .036, .008), TEAL, { at: [0, TOP, -.006] });
  for (const s of [-1, 1]) { // the two thumbsticks, the cross, the four buttons, and what your first fingers rest on
    add(disc(.0125, .003, 26), CHAR, { at: [s * .026, TOP + .0005, .0175] }); add(disc(.0045, .009, 12), CHAR, { at: [s * .026, TOP + .005, .0175] }); add(disc(.0092, .004, 24, .0085), 0x3a3633, { at: [s * .026, TOP + .0105, .0175], gloss: .2 }); add(disc(.0066, .0012, 20), CHAR, { at: [s * .026, TOP + .0127, .0175] });
    add(box(.036, .011, .013, .005), TEAL, { at: [s * .043, .004, -.0305], turn: [0, -s * .1, 0], gloss: .25 }); add(box(.028, .015, .016, .006), CHAR, { at: [s * .045, -.0095, -.031], turn: [.35, -s * .1, 0], gloss: .2 });
  }
  add(box(.0225, .008, .0076, .0016), CHAR, { at: [-.0455, TOP + .0012, -.008] }); add(box(.0076, .008, .0225, .0016), CHAR, { at: [-.0455, TOP + .0012, -.008] });
  [[0, -1, ORANGE], [1, 0, RUST], [0, 1, RUST], [-1, 0, ORANGE]].forEach(([x, z, c]) => add(disc(.0044, .009, 14), c, { at: [.0455 + x * .0088, TOP + .0012, -.008 + z * .0088], gloss: .12 }));
  for (const s of [-1, 1]) add(box(.008, .003, .0035, .0016), CREAM, { at: [s * .0105, TOP + .002, .006] });
  { const y = TOP + .0021, z = -.011, B = { gloss: .5 }; add(new THREE.TorusGeometry(.0026, .0007, 6, 16).rotateX(Math.PI / 2), BRASS, { at: [0, y, z - .0078], ...B }); add(box(.0015, .0014, .015, .0005), BRASS, { at: [0, y, z + .002], ...B }); add(box(.0085, .0014, .0014, .0005), BRASS, { at: [0, y, z - .0035], ...B }); add(new THREE.TorusGeometry(.0066, .0008, 6, 20, Math.PI).rotateX(Math.PI / 2), BRASS, { at: [0, y, z + .0032], ...B }); } // an anchor
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}

// Where each hand is on it, right then left. scripts/crew/people.js puts the `pad` hands there, so they come in this same space: they close round something 32 mm out from the palm, along x, with the thumb at the front.
export const SEATS = (() => {
  const x = FROM.clone().sub(TO).normalize(), z = V(-1, 0, 0).addScaledVector(x, x.x).normalize().applyAxisAngle(x, .35), y = V().crossVectors(z, x), at = FROM.clone().lerp(TO, .5).addScaledVector(y, -.01).addScaledVector(z, -.029), right = new THREE.Matrix4().makeBasis(x, y, z).setPosition(at), flip = new THREE.Matrix4().makeScale(-1, 1, 1);
  return [right, flip.clone().multiply(right).multiply(flip)];
})();
let made = null; export const gamepad = () => (made ||= parts());
