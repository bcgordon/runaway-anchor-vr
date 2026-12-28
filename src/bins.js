import * as THREE from 'three';
import { canvas, texture } from './paint.js';
import { heap } from './cheer.js';
import { MIDDLE } from './places/musicroom.js';

// A small trash can in every room, for cups you have finished with. Let go of a drink over one and it drops in (src/carry.js). Press one with nothing in your hand and it clears away the cups you have left about in that room.
// They stand apart from the rooms and are not in the baked light, so one can be moved without a bake. Each takes the light of the spot where it stands.
// [x, z, kind]. kind: 'stave' is walnut with brass hoops, 'leather' goes with the office furniture, and 'cask' is weathered wood, for out of doors.
const door = [[-1.12, 2.44, 'cask']]; // the hidden room and what it turns into share the wall with the way out
const STAND = {
  island: [[-3.9, 11.9, 'cask']], landing: [[-1.92, 2.35, 'stave']], bar: [[-1.04, 4.7, 'stave'], [4.72, -2.1, 'stave']], pit: [[-.8, 3.72, 'stave']],
  office: [[1.12, 2.13, 'leather'], [1.42, MIDDLE + 2.48, 'leather']], // the office, and the Music Room
  berth: [[-.76, 1.44, 'stave']], well: [[-.72, 1.1, 'stave']], rec: [[-2.2, -.55, 'stave']], shell: [[-1.12, 2.3, 'stave']], patio: door, lodge: door, garden: door, tower: door,
};
const TALL = .36, TOP = .145, FOOT = .115, BRASS = 0xc99a45, TAU = Math.PI * 2, LOOK = { stave: [0x6b4128, 0x7d4f2e, BRASS], leather: [0x57301d, 0x633620, BRASS], cask: [0x8a6a48, 0x9a7a55, 0x4a4038] };
let soft = null; export const under = () => (soft ||= (() => { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 10, 32, 32, 32); q.addColorStop(0, 'rgba(12,6,3,.7)'); q.addColorStop(.5, 'rgba(12,6,3,.4)'); q.addColorStop(1, 'rgba(12,6,3,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return texture(c); })());

function can(kind) {
  const h = heap(), [a, b, trim] = LOOK[kind], n = 14, wide = (y) => FOOT + (TOP - FOOT) * y / TALL, ring = (y, r, tube) => h.add(new THREE.TorusGeometry(r, tube, 6, 36).rotateX(Math.PI / 2).translate(0, y, 0), trim);
  for (let i = 0; i < n; i++) h.add(new THREE.CylinderGeometry(TOP, FOOT, TALL, 3, 3, true, i / n * TAU + .012, TAU / n - .024).translate(0, TALL / 2, 0), i % 2 ? a : b, undefined, (p) => .7 + .45 * p.y / TALL); // staves, or panels of hide
  h.add(new THREE.CylinderGeometry(TOP - .004, FOOT - .004, TALL - .002, 32, 1, true).translate(0, TALL / 2, 0), 0x24150d);
  const inner = new THREE.CylinderGeometry(TOP - .014, FOOT - .01, TALL - .02, 30, 4, true).translate(0, TALL / 2 + .01, 0), I = inner.index.array, N = inner.attributes.normal.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; for (let i = 0; i < N.length; i++) N[i] *= -1; h.add(inner, 0x3a2417, undefined, (p) => .25 + .75 * (p.y / TALL) ** 2); h.add(new THREE.CircleGeometry(FOOT, 28).rotateX(-Math.PI / 2).translate(0, .03, 0), 0x1a0f09);
  h.add(new THREE.RingGeometry(TOP - .014, TOP + .002, 40).rotateX(-Math.PI / 2).translate(0, TALL, 0), kind === 'cask' ? b : trim); ring(TALL, TOP, kind === 'cask' ? .006 : .008);
  if (kind === 'leather') { for (const y of [.03, TALL - .035]) for (let i = 0; i < 30; i++) { const q = i / 30 * TAU, r = wide(y) + .001; h.add(new THREE.SphereGeometry(.0062, 6, 4), trim, new THREE.Matrix4().makeTranslation(Math.sin(q) * r, y, Math.cos(q) * r)); } ring(.008, FOOT + .001, .007); }
  else for (const y of [.075, .275]) { h.add(new THREE.CylinderGeometry(wide(y + .012) + .0035, wide(y - .012) + .0035, .024, 36, 1, true).translate(0, y, 0), trim); for (const s of [-1, 1]) ring(y + s * .012, wide(y + s * .012) + .002, .002); }
  return h.geometry();
}

export function bins(place) {
  const all = (STAND[place.name] || []).map(([x, z, kind]) => {
    const y = place.ground?.(x, z) ?? 0, g = new THREE.Group(), body = new THREE.Mesh(can(kind), new THREE.MeshBasicMaterial({ vertexColors: true })), dark = new THREE.Mesh(new THREE.PlaneGeometry(.52, .52).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: under(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), glow = new THREE.Mesh(new THREE.TorusGeometry(TOP + .004, .009, 8, 40).rotateX(Math.PI / 2).translate(0, TALL + .004, 0), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
    g.name = 'bin'; g.position.set(x, y, z); dark.position.y = .016; dark.renderOrder = 1; glow.visible = false; g.add(body, dark, glow); place.group.add(g);
    const size = new THREE.Vector3(TOP * 2 + .04, TALL + .03, TOP * 2 + .04), hit = new THREE.Mesh(new THREE.CylinderGeometry(TOP + .03, FOOT + .03, TALL + .05, 14), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, y + TALL / 2, z); hit.userData = { kind: 'bin', size }; place.group.add(hit); place.hits.push(hit); place.solids.push([x - .1, z - .1, x + .1, z + .1]);
    if (place.tint) { body.spot = new THREE.Vector3(x, y + TALL + .12, z); place.tint(body); } body.material.color.copy(place.tone(new THREE.Vector3(x, y + TALL + .12, z)));
    return { x, y, z, g, body, glow, hit, rim: y + TALL };
  });
  const above = (q, v) => Math.hypot(v.x - q.x, v.z - q.z) < .27 && v.y > q.rim - .16 && v.y < q.rim + 1.1;
  return { all,
    over: (v) => all.find((q) => above(q, v)) || null, // the can a cup would fall into from there
    show(points) { for (const q of all) q.glow.visible = points.some((v) => above(q, v)); }, // the rim lights up when it would
  };
}
