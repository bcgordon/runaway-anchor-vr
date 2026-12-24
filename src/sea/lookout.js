import * as THREE from 'three';
import { V, Shape, rng, wet } from './kit.js'; import { reef } from './reef.js'; import { waters } from './life.js'; import { thin } from '../thin.js'; import { tunnel } from '../pictures.js';
// The round windows in the doors: what you see through one is solid, a few metres deep, and shifts as you move your head.
// It is a small stretch of sea of its own, with or without the walkway to the next room, standing behind the pane whatever is really there. So the wall needs no hole, and a door can keep to itself what it hides.
// Everything here is measured from the middle of the pane: +z is towards you, and whatever is seen lies at -z.
const PI = Math.PI, C = (h) => new THREE.Color(h), HULL = 0x2d5560, BRASS = 0xd9a441, FAR = 5.2; // FAR: from further off than this the fish and the coral are left out

// Draws something only where you look at it through the pane. All of it is drawn before the room, and then the pane itself, which is clear but stops anything behind it from being drawn over the view.
function through(m, r, inside) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, renderer) => {
    was.call(m, sh, renderer); Object.assign(sh.uniforms, { paneInside: { value: inside }, paneR: { value: r } });
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform mat4 paneInside; varying vec3 vPane, vPaneEye;\nvoid main() {').replace(/}\s*$/, '  vPane = (paneInside * inverse(projectionMatrix * viewMatrix) * gl_Position).xyz; vPaneEye = (paneInside * vec4(cameraPosition, 1.)).xyz;\n}');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform float paneR; varying vec3 vPane, vPaneEye;
void main() {
  if (vPaneEye.z <= 0. || vPane.z >= 0.) discard; vec2 at = mix(vPaneEye.xy, vPane.xy, vPaneEye.z / (vPaneEye.z - vPane.z)); if (dot(at, at) > paneR * paneR) discard;`);
  };
  m.customProgramCacheKey = () => `pane ${key}`; return m;
}

// The way to the next room, from just behind the door. bend: a glass walkway that turns off to one side, -1 left or 1 right, with the sea in front of you. 0: a straight one with a hull, as seen from the lobby's portholes.
// down: how far below the pane its floor is. door: the colour of the door at the other end.
function walkway({ bend, down, door }) {
  const R = 1.36, mid = 1.16 - down, TURN = 3.2, L = 4.6, n = bend ? 30 : 64, m = bend ? 30 : 48, f = new Shape(), glow = new Shape(), lamps = [];
  const at = (s) => { if (!bend) return [V(0, mid, -.12 - s), V(1, 0, 0)]; const a = Math.max(0, s - .25) / TURN; return [V(bend * TURN * (1 - Math.cos(a)), mid, -.12 - Math.min(s, .25) - Math.sin(a) * TURN), V(Math.cos(a), 0, bend * Math.sin(a))]; }; // along the way: its middle, and what is to the right
  const spot = (s, t, r = R) => { const [c, x] = at(s); return c.clone().addScaledVector(x, Math.sin(t) * r).add(V(0, Math.cos(t) * r, 0)); }; // t: round it, with 0 at the top
  const ribs = bend ? [.12, 1.02, 1.92, 2.82, 3.72, 4.5] : [.12, 1.25, 2.4, 3.55, 4.5], SILL = 1.72, ports = bend ? [] : [.69, 1.83, 2.98, 4.03].flatMap((s) => [-1, 1].map((q) => [s, q * 1.3])); for (const s of ribs.filter((_, i) => i % 2)) lamps.push(spot(s, 0, R - .16));
  const shade = (c, p, N) => { let l = .34 + .12 * N.y; for (const q of lamps) { const d = q.clone().sub(p), r2 = d.lengthSq(); l += .62 * Math.max(0, d.normalize().dot(N) * .8 + .2) / (.35 + r2); } return C(c).multiplyScalar(Math.min(1.5, l)); }, mean = V();
  const put = (g, M, c) => { const N = g.attributes.normal, P = g.attributes.position, list = []; let i = 0; const turn = new THREE.Matrix3().getNormalMatrix(M); for (; i < P.count; i++) list.push(shade(c, mean.fromBufferAttribute(P, i).applyMatrix4(M).clone(), V().fromBufferAttribute(N, i).applyMatrix3(turn).normalize())); i = 0; f.geo(g, { M, tintAt: () => list[i++] }); };
  const frame = (s) => { const [c, x] = at(s); return new THREE.Matrix4().makeBasis(x, V(0, 1, 0), V().crossVectors(x, V(0, 1, 0))).setPosition(c); }; // +z looks back the way you came
  { // the hull: all the way round, or up to the sill with glass over it. A round hole for every porthole
    const pos = [], col = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = bend ? SILL + j / m * (2 * PI - 2 * SILL) : j / m * 2 * PI, s = i / n * L, p = spot(s, t), c = at(s)[0], N = c.sub(p).normalize(), k = shade(HULL, p, N); pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); if (i && j) { const u = (j - .5) / m * 2 * PI, v = (i - .5) / n * L, a = i * (m + 1) + j, b = a - m - 1; if (ports.some(([ps, pt]) => Math.hypot(v - ps, (Math.atan2(Math.sin(u - pt), Math.cos(u - pt))) * R) < .245)) continue; idx.push(a, b, a - 1, b, b - 1, a - 1); } }
    f.push(pos, pos.flatMap((_, i) => (i % 3 ? [] : [.97, .035])), pos.map(() => 0), col, idx); }
  for (const s of ribs) put(new THREE.TorusGeometry(R - .02, .045, 6, 38), frame(s), BRASS);
  if (bend) for (const t of [SILL, .62, -.62, -SILL]) { const p = Array.from({ length: 26 }, (_, i) => spot(i / 25 * L, t, R - .015)), w = Math.abs(t) === SILL ? .04 : .022, k = p.map((q) => shade(BRASS, q, V(0, 1, 0))); f.limb(p, p.map(() => w), p.map(() => w), 7, { up: V(0, 1, .01), tint: (r) => k[r] }); }
  for (const [s, t] of ports) { const p = spot(s, t, R - .01), x = V(0, 0, -1), z = at(s)[0].sub(p).normalize(); put(new THREE.TorusGeometry(.27, .05, 8, 32), new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z).setPosition(p), BRASS); }
  { const rows = Array.from({ length: 40 }, (_, i) => { const [c, x] = at(i / 39 * L); return [-.95, -.55, -.15, .25, .6, .95].map((k) => c.clone().addScaledVector(x, k).setY(.02 - down)); }); f.grid(rows, { tint: (r, c, p) => shade(0x7a5338, p, V(0, 1, 0)).multiplyScalar(r % 3 ? 1 : .82) }); for (const k of [-.72, .72]) { const p = rows.map((_, i) => { const [c, x] = at(i / 39 * L); return c.addScaledVector(x, k).setY(.03 - down); }); f.limb(p, p.map(() => .006), p.map(() => .012), 4, { up: V(0, 1, .01), tint: (r) => shade(BRASS, p[r], V(0, 1, 0)) }); } }
  { const M = frame(L), box = (w, h, d, x, y, z, c) => put(new THREE.BoxGeometry(w, h, d, 6, 8, 1), M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y - 1.16, z)), c), ring = (g, x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y - 1.16, z)); // the door at the other end, with its own lit window
    put(new THREE.RingGeometry(.01, R, 40, 6), M, HULL); box(1, 2.06, .06, 0, 1.03, .05, door); for (const s of [-1, 1]) box(.08, 2.12, .1, s * .54, 1.06, .06, BRASS); box(1.16, .08, .1, 0, 2.12, .06, BRASS); for (const [w, h, x, y] of [[.74, .025, 0, .86], [.74, .025, 0, .14], [.025, .72, -.37, .5], [.025, .72, .37, .5]]) box(w, h, .02, x, y, .085, BRASS);
    put(new THREE.TorusGeometry(.22, .035, 8, 32), ring(0, 0, 1.5, .09), BRASS); glow.geo(new THREE.CircleGeometry(.21, 28), { M: ring(0, 0, 1.5, .088), color: 0xffbe72 }); }
  for (const p of lamps) { glow.geo(new THREE.SphereGeometry(.075, 12, 8), { M: new THREE.Matrix4().makeTranslation(p.x, p.y, p.z), color: 0xffe2ae }); put(new THREE.CylinderGeometry(.05, .085, .07, 14), new THREE.Matrix4().makeTranslation(p.x, p.y + .08, p.z), BRASS); }
  return { hull: f.done(), glow: glow.done() };
}

const shared = {}, bed = (k, r0, cell) => (shared[k] ||= light(reef({ seed: 17, spots: [[-.42, 6.7, 1.5, 1.0, 'bfsk'], [.1, 6.2, 1.35, .95, 'tbdf'], [.62, 6.5, 1.7, 1.0, 'kbft']], sand: { r0, r1: 15, y: 0 } }).geo, cell)); // made once, however many windows
function light(geo, cell) { const g = thin(geo, cell); g.computeBoundingBox(); return g; } // seen from metres off through a hole the size of a plate, it needs little detail
// p, ry: where the pane is and which way it faces. r: its radius. bend, door: see walkway; leave out bend for nothing but the sea. water: the picture of the far water
export function lookout({ p, ry = 0, r, bend, door, name }, { water, hung, tick }) {
  const g = new THREE.Group(), near = new THREE.Group(), inside = new THREE.Matrix4(), down = p[1], pane = new THREE.Sphere(V(), r), wetted = []; g.position.set(...p); g.rotation.y = ry; g.name = name || 'lookout';
  const sill = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .1, 44, 1, true).rotateX(PI / 2).translate(0, 0, -.052), new THREE.MeshBasicMaterial({ map: tunnel(), side: THREE.BackSide })); g.add(sill);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(16, 32, 20, 0, PI), new THREE.MeshBasicMaterial({ map: water, side: THREE.DoubleSide })); sky.rotation.y = PI; sky.position.y = 1.5; g.add(sky); wetted.push(sky);
  const w = waters({ parent: near, hung: wetted, tick, sun: [.25, 1, .3] });
  const side = bend || -1, low = bend ? .95 : bend === 0 ? down + .45 : 1.3; // how far below the pane the sand lies
  { const sand = wet({ sun: [.25, 1, .3], inst: false, fog: .05, lace: .7 }), m = w.put(new THREE.Mesh(new THREE.BufferGeometry().copy(bend ? bed('beyond', 5, .17) : bed('all', .3, .09)), sand)); w.clocks.push(sand.uniforms.t); m.position.y = -low; m.scale.x = -side; m.name = 'bed'; }
  const nearer = bend === undefined ? 1.9 : 0, way = (a0, v, d, y, ph) => (t, o) => { const u = t * v + ph, a = -side * (.3 + a0) + Math.sin(u) * .42, k = d - nearer + Math.cos(u) * .5; return o.set(Math.sin(a) * k, y + .1 * Math.sin(t * .27 + ph * 2.3), .6 - Math.cos(a) * k); }, rnd = rng(Math.round(Math.abs(p[0] * 31 + p[2] * 17)) + 5); // round and round, out past the glass
  for (const [k, list] of [['clown', [[-.12, .17, 5.7, .12], [.1, -.14, 6.2, -.3]]], ['angel', [[0, -.15, 5.8, .34]]], ['tang', [[-.05, .16, 6.4, -.1]]], ['snapper', [[.05, .12, 6.8, .55]]]]) { const m = w.school(k, list.map(([a, v, d, y]) => [way(a, v, d, y, rnd() * 6), (nearer ? .42 : .6) + rnd() * .12])); m.geometry.setIndex(light(m.geometry, .035).index); }
  if (bend !== undefined) {
    const { hull, glow } = walkway({ bend, down, door }), m = new THREE.Mesh(hull, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })), l = new THREE.Mesh(glow, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); g.add(m, l); m.lamplit = m.honey = true; hung.push(m); // it has lamps of its own, which burn whatever the lighting
  }
  hung.push(sill); for (const m of wetted) { m.wet = true; hung.push(m); }
  const seal = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ colorWrite: false })); seal.renderOrder = -8; seal.name = 'lookout pane';
  const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(new THREE.Object3D(), FAR); g.add(lod);
  g.traverse((o) => { if (!o.isMesh) return; o.name = `lookout ${o.name.replace('sea ', '')}`; o.renderOrder = -9; through(o.material, r, inside); o.onBeforeRender = () => { inside.copy(g.matrixWorld).invert(); }; o.frustumCulled = true; if (o.isInstancedMesh) o.boundingSphere = pane; else { o.updateMatrix(); o.geometry.boundingSphere = pane.clone().applyMatrix4(o.matrix.clone().invert()); } }); // only the pane itself has to be in view
  g.add(seal);
  return g;
}
