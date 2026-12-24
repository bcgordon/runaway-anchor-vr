import * as THREE from 'three';

// A poured drink for any entry in menu.js.
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
function shade(geo, color, lo = .55, hi = 1.15) { // darker at the bottom, so it reads as round without lights
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, P = geo.attributes.position, N = geo.attributes.normal, c = new THREE.Color(color), a = [];
  for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - min.y) / Math.max(1e-4, max.y - min.y), k = (lo + (hi - lo) * t) * (.85 + .25 * N.getX(i)); a.push(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
}
const GLASS = { // hold: how far up a hand takes it
  coupe: { hold: .068, out: [[.036, 0], [.036, .003], [.005, .008], [.004, .085], [.02, .092], [.046, .112], [.052, .14]], fill: [[0, .094], [.019, .095], [.044, .113], [.049, .131], [0, .131]], top: .131, r: .049 },
  rocks: { hold: .05, out: [[0, 0], [.038, 0], [.043, .095]], fill: [[0, .012], [.036, .012], [.0395, .062], [0, .062]], top: .062, r: .04 },
  toddy: { hold: .086, out: [[.034, 0], [.034, .004], [.012, .012], [.012, .024], [.034, .034], [.041, .135]], fill: [[0, .036], [.033, .038], [.0385, .118], [0, .118]], top: .118, r: .038, handle: true },
  mug: { hold: .05, out: [[0, 0], [.04, 0], [.043, .006], [.043, .1], [.039, .1], [.038, .088]], fill: [[0, .088], [.039, .088]], top: .088, r: .038, handle: true, solid: 0x2f7d45 },
};
export function makeDrink(d, env) {
  const g = new THREE.Group(), s = GLASS[d.glass]; g.name = d.name; g.userData.hold = s.hold;
  if (s.solid) { const m = shade(lathe(s.out), 0xf3e8d4); m.material.side = THREE.DoubleSide; g.add(m); const band = shade(lathe([[.0436, .035], [.0436, .065]]), s.solid); g.add(band); }
  else g.add(Object.assign(new THREE.Mesh(lathe(s.out), new THREE.MeshBasicMaterial({ color: 0xe6f1f4, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, envMap: env, reflectivity: .6 })), { renderOrder: 2 }));
  g.add(shade(lathe(s.fill), d.liquid));
  const top = new THREE.Mesh(new THREE.CircleGeometry(s.r * .98, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(d.liquid).lerp(new THREE.Color(0xffffff), .18) })); top.rotation.x = -Math.PI / 2; top.position.y = s.top + .0006; g.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(s.out.reduce((a, p) => p[1] >= a[1] ? p : a)[0], .0009, 6, 36), new THREE.MeshBasicMaterial({ color: 0xffffff })); rim.rotation.x = Math.PI / 2; rim.position.y = Math.max(...s.out.map((p) => p[1])); g.add(rim);
  if (s.handle) { const h = shade(new THREE.TorusGeometry(.027, .005, 8, 20, Math.PI), s.solid ? 0xf3e8d4 : 0xcfe0e4); h.rotation.z = -Math.PI / 2; h.position.set(s.solid ? .043 : .039, s.solid ? .052 : .085, 0); g.add(h); }
  const add = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = shade(geo, c, .8, 1.1); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); };
  if (d.garnish === 'cherry') { add(new THREE.SphereGeometry(.0095, 14, 10), 0x7a1020, .016, s.top + .004, .01); add(new THREE.CylinderGeometry(.0008, .0008, .035, 5), 0x4c5a2a, .02, s.top + .025, .01, 0, 0, -.3); }
  if (d.garnish === 'stick') { add(new THREE.CylinderGeometry(.0045, .0045, .13, 8), 0x8a4a24, .014, s.top + .012, -.006, .12, 0, -.32); }
  if (d.garnish === 'lime' || d.garnish === 'lemon') { const lime = d.garnish === 'lime', y = rim.position.y, x = -rim.geometry.parameters.radius; add(new THREE.CylinderGeometry(.018, .018, .003, 24), lime ? 0x4f8a35 : 0xe5b92e, x, y + .006, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.0155, .0155, .0034, 24), lime ? 0xcfe39a : 0xf8e98c, x, y + .006, 0, Math.PI / 2); }
  if (d.glass === 'rocks') { const ice = new THREE.Mesh(new THREE.BoxGeometry(.032, .032, .032), new THREE.MeshBasicMaterial({ color: 0xf4e3d0, transparent: true, opacity: .45 })); ice.position.set(-.008, s.top - .006, -.004); ice.rotation.set(.2, .5, .1); g.add(ice); }
  const grab = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .2, 8), new THREE.MeshBasicMaterial()); grab.position.y = .08; grab.visible = false; grab.name = 'grab'; g.add(grab);
  return g;
}
