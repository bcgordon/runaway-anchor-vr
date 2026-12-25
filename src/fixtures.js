import * as THREE from 'three';

// Light fittings shared by the bar and the office. Each only draws the lamp itself: give it a b.lamp() too, for the light it throws.
// glow: how brightly the glass shines. warm: it keeps its colour in Blue (baker.js).
const BR = { mat: 'brass' }, BRASS = 0xd9a441, IRON = 0x2b2624;
const rod = (b, x, y0, y1, z, r = .006, c = BRASS) => b.add(new THREE.CylinderGeometry(r, r, y1 - y0, 6), c, { ...BR, at: [x, (y0 + y1) / 2, z] });

export function shipLantern(b, x, y, z, top, glow = 1.4, s = 1) { // y: the middle of the glass
  const L = (p, c, o) => b.lathe(p.map(([r, h]) => [r * s, h * s]), 20, c, { at: [x, y, z], ...o });
  L([[0, -.075], [.046, -.075], [.058, -.04], [.058, .04], [.046, .075], [0, .075]], 0xffd08a, { emit: glow, warm: true }); L([[0, -.115], [.05, -.115], [.066, -.098], [.066, -.082], [.05, -.074]], BRASS, BR); L([[.05, .072], [.07, .08], [.064, .1], [.034, .125], [.03, .15], [.012, .165], [0, .166]], BRASS, BR);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; b.add(new THREE.CylinderGeometry(.005 * s, .005 * s, .16 * s, 6), BRASS, { ...BR, at: [x + Math.cos(a) * .066 * s, y, z + Math.sin(a) * .066 * s] }); } b.add(new THREE.TorusGeometry(.067 * s, .005 * s, 6, 24).rotateX(Math.PI / 2), BRASS, { ...BR, at: [x, y, z] }); b.add(new THREE.TorusGeometry(.022 * s, .005 * s, 6, 16), BRASS, { ...BR, at: [x, y + .185 * s, z] }); if (top) rod(b, x, y + .2 * s, top, z, .005);
}
export function globe(b, x, y, z, top, glow = 1.3) { // a small amber glass ball
  b.add(new THREE.SphereGeometry(.085, 20, 14), 0xffc06a, { emit: glow, warm: true, at: [x, y, z] }); b.lathe([[.05, .068], [.056, .08], [.04, .1], [.016, .125], [0, .126]], 18, BRASS, { ...BR, at: [x, y, z] }); rod(b, x, y + .12, top, z); b.lathe([[.045, 0], [.045, .015], [0, .016]], 18, BRASS, { ...BR, at: [x, top - .016, z] });
}
export function dome(b, x, y, z, top, r = .24, glow = 1.4) { // a wide brass shade, pale inside, to hang low over a table. y: its rim
  b.lathe([[r, 0], [r * .98, .03], [r * .8, .1], [r * .42, .16], [.035, .19], [.03, .23], [0, .232]], 36, 0x24506a, { at: [x, y, z] }); b.lathe([[r * .985, .002], [r * .78, .09], [r * .4, .148], [0, .165]].reverse(), 36, 0xffe0ac, { emit: glow * .45, warm: true, at: [x, y, z] }); b.add(new THREE.TorusGeometry(r, .009, 8, 44).rotateX(Math.PI / 2), BRASS, { ...BR, at: [x, y + .002, z] }); b.add(new THREE.SphereGeometry(.042, 14, 10), 0xffe9c4, { emit: glow, warm: true, at: [x, y + .055, z] }); rod(b, x, y + .22, top, z, .006, IRON);
}
export function wheel(b, x, y, z, top, r = .52, glow = 1.4) { // an old ship's wheel, hung flat, with a lantern under every other spoke
  const W = { mat: 'wood' }, wood = 0xb27a47; b.add(new THREE.TorusGeometry(r, .032, 10, 56).rotateX(Math.PI / 2), wood, { ...W, at: [x, y, z] }); b.add(new THREE.TorusGeometry(r, .012, 8, 56).rotateX(Math.PI / 2), BRASS, { ...BR, at: [x, y + .03, z] }); b.add(new THREE.CylinderGeometry(.09, .09, .07, 24), wood, { ...W, at: [x, y, z] }); b.add(new THREE.CylinderGeometry(.05, .05, .085, 20), BRASS, { ...BR, at: [x, y, z] });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, g = new THREE.CapsuleGeometry(.015, r + .02, 4, 8).rotateZ(Math.PI / 2).translate((r + .02) / 2 + .08, 0, 0), h = new THREE.CapsuleGeometry(.02, .07, 5, 10).rotateZ(Math.PI / 2).translate(r + .11, 0, 0); for (const q of [g, h]) b.add(q.rotateY(-a), wood, { ...W, at: [x, y, z] }); if (i % 2) shipLantern(b, x + Math.cos(a) * r, y - .23, z + Math.sin(a) * r, 0, glow, .95); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .3, p = new THREE.Vector3(x + Math.cos(a) * r, y + .03, z + Math.sin(a) * r), q = new THREE.Vector3(x, y + .42, z); b.add(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 4, .005, 5), IRON); } rod(b, x, y + .42, top, z, .007, IRON);
}
export function goose(p, y, glow = 1.3) { // a little shade on a bent brass arm, over a door or a picture. p: a kit facing out from the wall
  p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, .09, .06), new THREE.Vector3(0, .11, .14), new THREE.Vector3(0, .06, .19)]), 16, .009, 7), [0, y, 0], BRASS, BR); p(new THREE.CylinderGeometry(.035, .035, .014, 20), [0, y, .008], BRASS, BR, [Math.PI / 2, 0, 0]);
  const L = (pts) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 28); p(L([[.115, 0], [.1, .035], [.035, .07], [.02, .09], [0, .091]]), [0, y - .02, .19], BRASS, BR); p(L([[.112, .002], [.096, .032], [0, .058]].reverse()), [0, y - .02, .19], 0xffe0ac, { emit: glow, warm: true });
}
