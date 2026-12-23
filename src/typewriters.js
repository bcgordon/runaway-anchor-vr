import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Portable typewriters, each modelled on a real one BC likes or owns. No makers' names or badges on them.
// p: a kit() to build with, facing +z. Sizes are in metres.
const BR = { mat: 'brass' }, G = {}, M = { mat: 'metal' }, STEEL = 0xb9bec2, DARK = 0x1b1c1e;
export const MACHINES = {
  olive: { w: .355, h: .136, a: .36, y: .034, body: 0x6d7554, keys: 0x1c2a26, table: 0x7a8262, knob: 0x1e2523, bar: 0x1a2723, tray: 0x575e45, letters: 'keysLight', odd: {}, round: .026, buttons: true, chrome: true, crest: true, inside: 0x22211c },
  orange: { w: .335, h: .088, a: .3, y: .03, body: 0xe8641c, keys: 0x232326, table: 0x2a2a2c, knob: 0x232326, bar: 0x1c1c1e, tray: 0x232326, letters: 'keysLight', odd: { tab: 0xd8281e }, plate: DARK },
  grey: { w: .35, h: .132, a: .4, y: .034, body: 0xd3d5d6, keys: 0xf0ead6, table: 0xdcdedd, knob: 0x4a4642, bar: 0x3a3836, tray: 0xb4b7b8, letters: 'keysDark', odd: { shift: 0x2c2b2b, tab: 0x2c2b2b }, ribs: 0xa3a9ae },
  green: { w: .35, h: .138, a: .4, y: .034, body: 0x86b79f, keys: 0xf3ecd8, table: 0x93c2ab, knob: 0xe4dfcd, bar: 0xf0e8d2, tray: 0x6f9c87, letters: 'keysDark', odd: {}, extra: true, round: .02, ribbon: 0xa8322a },
  baby: { w: .3, h: .072, a: .26, y: .028, body: 0x7f9c98, keys: 0x86e8bb, table: 0x9fdccd, knob: 0x86dcb4, bar: 0x74d8a8, tray: 0x5d7673, letters: 'keysDark', odd: {}, ribbon: 0x26264a, oval: true },
};
// where every key sits on the sloping board: u across, v up the slope
export const ROWS = [['ZXCVBNM,./', .024, .003], ['ASDFGHJKL;@', .047, -.002], ['QWERTYUIOP½', .07, -.008], ['234567890-=', .093, -.013]], PITCH = .0228, BOARD = { w: .27, h: .105 };

// paper: true rolls a typed sheet in
export function typewriter(p, pic, m, paper) {
  const { w, h, a, y: y0, body } = m, z0 = .138, bev = m.round || .012, S = Math.sin(a), C = Math.cos(a), k = (w - .03) / .305, on = (u, v, up = 0) => [u * k, y0 + v * S + up * C, z0 - v * C + up * S], box = (x, y, z, r = .006) => new RoundedBoxGeometry(x, y, z, 1, r);
  // a side view, pulled across the width with soft edges
  const pull = (pts, width, r = bev) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => s[i ? 'lineTo' : 'moveTo'](z, y)); return new THREE.ExtrudeGeometry(s, { depth: width - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -(width - 2 * r) / 2).rotateY(-Math.PI / 2); };
  const flat = (pts, t, r = 0) => { const s = new THREE.Shape(); pts.forEach((q, i) => (q.length === 2 ? s[i ? 'lineTo' : 'moveTo'](...q) : s.bezierCurveTo(...q))); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: !!r, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2); }; // drawn looking down: +y is towards the back

  p(box(w, .016, .33, .007), [0, .01, 0], m.tray, G);
  const back = .036, knee = Math.min(h - bev, y0 + .1 * S + .03), top = h - bev, r = bev; // the hood
  p(pull([[back - r, .02 + r], [back - r, knee], [-.012, top], [-.08, top], [-.092, .02 + r]], w), [0, 0, 0], body, G); p(box(w - .012, h * .62, .075, .012), [0, h * .31 + .012, -.12], body, G);
  for (const s of [-1, 1]) p(pull([[.158, .02], [.158, y0 - .004], [back - .012, y0 + .104 * S + .012], [back - .012, .02]], .024, .007), [s * (w / 2 - .012), 0, 0], body, G); p(box(w, .026, .018, .008), [0, .028, .156], body, G); // cheeks and front lip
  p(box(w - .04, .004, .118, .001), [0, y0 + .05 * S - .012, z0 - .046 * C], DARK, {}, [a, 0, 0]);

  // the keys, their tops all on one slope so the letters can lie on them in one sheet
  const cap = (x, z) => { const q = new THREE.BoxGeometry(x, .013, z), P = q.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * .84); P.setZ(i, P.getZ(i) * .84); } q.computeVertexNormals(); return q; }, button = (x) => new THREE.CylinderGeometry(.0076, .0088, .011, 12).scale(x / .0176, 1, .92); // narrower at the top, like a real key
  const key = (u, v, c, kw = .0178) => p(m.buttons ? button(kw * k) : cap(kw * k, .0178), on(u, v, .006), c, G, [a, 0, 0]);
  for (const [row, v, off] of ROWS) [...row].forEach((_, i) => key((i - (row.length - 1) / 2) * PITCH + off, v, m.keys));
  const odd = m.odd; for (const s of [-1, 1]) key(.003 + s * .1305, .024, odd.shift || m.keys, .026); key(-.139, .047, odd.shift || m.keys); key(.133, .07, odd.tab || m.keys); key(.129, .093, odd.shift || m.keys); p(box(.165 * k, .012, .014, .005), on(0, .001, .004), m.bar, G, [a, 0, 0]);
  if (pic) pic(m.letters, BOARD.w * k, BOARD.h, on(0, BOARD.h / 2, .0131), a - Math.PI / 2);

  // the opening where the type bars lie in a fan, with the two ears of the hood reaching in over it
  const zb = -.09 - bev * .4, y = h + .0006, e = .1 * k; p(flat([[-e, -zb], [-e, -zb - .035, -e * .6, -zb - .073, 0, -zb - .073], [e * .6, -zb - .073, e, -zb - .035, e, -zb]], .0012), [0, y, 0], 0x141416);
  for (let i = 0; i < 21; i++) { const t = (i / 20 - .5) * 2.5; p(new THREE.BoxGeometry(.0018, .0024, .042), [Math.sin(t) * .052 * k, y + .0026, zb + .006 + Math.cos(t) * .044], STEEL, M, [0, t, 0]); } p(flat([[-.03, -zb], [-.03, -zb - .018, -.016, -zb - .03, 0, -zb - .03], [.016, -zb - .03, .03, -zb - .018, .03, -zb]], .004), [0, y, 0], STEEL, M); if (m.ribbon) p(new THREE.BoxGeometry(.07, .012, .002), [0, h + .008, zb + .001], m.ribbon);
  for (const s of [-1, 1]) p(flat([[s * (e + .012), -zb], [s * (e + .012), -zb - .02], [s * (e - .004), -zb - .034, s * .04, -zb - .018, s * .024, -zb - .012], [s * .019, -zb - .009, s * .019, -zb - .002, s * .024, -zb]], .003, .003), [0, h + .003, 0], body, G);

  // the carriage: roller, knobs, paper table, the steel rail with its two little rollers, and the return lever
  const cy = h + .017, cz = -.118; p(new THREE.CylinderGeometry(.018, .018, w - .05, 18).rotateZ(Math.PI / 2), [0, cy, cz], 0x232325); p(box(w - .036, .052, .007, .003), [0, cy + .024, cz - .034], m.table, G, [-.42, 0, 0]); p(box(w - .04, .014, .05, .005), [0, h - .004, cz - .012], DARK);
  p(new THREE.CylinderGeometry(.003, .003, w - .05, 8).rotateZ(Math.PI / 2), [0, cy + .021, cz + .013], STEEL, M); for (const s of [-1, 1]) { p(new THREE.CylinderGeometry(.0065, .0065, .017, 14).rotateZ(Math.PI / 2), [s * .068 * k, cy + .021, cz + .013], DARK); p(box(.015, .05, .058, .006), [s * (w / 2 - .02), cy + .004, cz - .006], m.chrome ? STEEL : m.ribs || m.round ? body : DARK, m.chrome ? M : G); p(new THREE.CylinderGeometry(.015, .0165, .024, 18).rotateZ(s * Math.PI / 2), [s * (w / 2 + .002), cy, cz], m.knob, G); p(box(.012, .016, .004, .0015), [s * .05 * k, cy + .05, cz - .045], STEEL, M, [-.42, 0, 0]); }
  p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-w / 2 + .014, cy + .026, cz + .002], [-w / 2 - .02, cy + .034, cz + .016], [-w / 2 - .046, cy + .032, cz + .05], [-w / 2 - .052, cy + .026, cz + .082]].map((q) => new THREE.Vector3(...q))), 16, .006, 8), [0, 0, 0], STEEL, M);

  if (paper) { const t = .055; p(new THREE.PlaneGeometry(.2, .15, 3, 3), [0, cy + .024 + t * Math.cos(.42), cz - .029 - t * Math.sin(.42)], 0xf6f1e4, {}, [-.42, 0, 0]); p(new THREE.PlaneGeometry(.2, .15, 3, 3), [0, cy + .024 + t * Math.cos(.42), cz - .0295 - t * Math.sin(.42)], 0xf6f1e4, {}, [.42, Math.PI, 0]); pic('keys', .19, .13, [0, cy + .0245 + t * Math.cos(.42), cz - .0278 - t * Math.sin(.42)], -.42); }

  // what makes each one itself
  if (m.crest) { const tilt = Math.atan2(top - knee, back - r + .012), at = [0, (knee + top) / 2 + bev * .72, .012 + bev * .72], n = [0, Math.cos(tilt), Math.sin(tilt)]; for (const [i, [q, c, o]] of [[1, 0xb9b083, BR], [.84, 0x6d6a4c, G]].entries()) p(new THREE.CylinderGeometry(.04 * q, .04 * q, .0024, 30).scale(1, 1, i ? .2 : .25), at.map((v, j) => v + n[j] * i * .0008), c, o, [tilt, 0, 0]); p(new THREE.CylinderGeometry(.0062, .0062, .015, 12).rotateZ(Math.PI / 2), [0, cy + .021, cz + .013], DARK); for (const s of [-1, 1]) p(new THREE.TorusGeometry(.016, .0012, 6, 16, Math.PI * .8), [s * .017, h + .01, zb + .006], STEEL, M); }
  if (m.plate) { p(box(.085, .003, .014, .001), [.055, (knee + top) / 2 + bev * .9 + .003, .012 + bev * .4], m.plate, {}, [Math.atan2(top - knee, back - r + .012), 0, 0]); for (const [i, c] of [0xd8281e, 0xf0ece0].entries()) p(new THREE.SphereGeometry(.003, 8, 6), [w / 2 - .013, y0 + (.05 + i * .013) * S + .018, z0 - (.05 + i * .013) * C], c); }
  if (m.ribs) for (let i = 0; i < 6; i++) p(new THREE.BoxGeometry(w - .03, .0022, .003), [0, knee - .004 - i * .0062, back + .0004], m.ribs);
  if (m.extra) { for (const u of [-.112, -.04, -.012, .016, .044, .112]) p(box(.018, .013, .015, .004), [u, y0 + .125 * S + .018, back + .004], m.keys, G, [a, 0, 0]); for (const s of [-1, 1]) { p(new THREE.BoxGeometry(.012, .026, .002), [s * .125, knee - .016, back + .0005], DARK); p(box(.006, .012, .008, .002), [s * .125, knee - .012, back + .003], m.keys); } }
  if (m.oval) p(new THREE.CylinderGeometry(.03, .03, .002, 28).scale(1, 1, .42), [-.085, (knee + top) / 2 + bev + .001, .008], 0x9fb8b3, G, [Math.atan2(top - knee, back - r + .012), 0, 0]);
}
