import * as THREE from 'three';
import { K, V, W, BR } from './places/kit.js';
import { sheet, studs, panel, WOOD, DEEP } from './oldworld.js';

// The door between the bar and the office: one door, seen from both sides, with the same round head as the Music Room's doors at the other end.
// p puts a shape in, measured from the middle of the door's foot, with the face of the door at z 0 and +z towards you. side: 'bar' or 'office'. After a change, bake the bar (set out both ways) and the office, in every lighting.
// Waxed wood and satin brass: 'wood' reflects nothing and 'enamel' next to nothing. Only the handle and thin beads are polished.
const PI = Math.PI, SATIN = { mat: 'enamel' }, WY = { ...W, grain: 'y' }, lerp = (a, b, t) => a + (b - a) * t, LEAF = 0x6a3420, FIELD = 0x7d4228, GOLD = 0xab7f34;
const SIDES = { bar: { hw: .47, H: 2.12, wy: 1.56, wr: .2, back: .19, out: .15, hand: -1 }, office: { hw: .435, H: 2.08, wy: 1.52, wr: .17, back: .12, out: .115, hand: 1 } };
export function officeDoor(p, side) {
  const S = SIDES[side], { hw, H, wy, wr, hand } = S, line = (pts, r, c, o, n = 40, k = 7) => p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n, r, k), [0, 0, 0], c, o), box = (w, h, d, x, y, z, c, o = WY) => p(new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w / .1)), Math.max(1, Math.round(h / .1)), 1), [x, y, z], c, o);
  const s = H - hw, half = (y) => (y <= s ? hw : Math.sqrt(Math.max(0, hw * hw - (y - s) ** 2)));
  // ---- the frame: fluted posts, a frieze and a cornice. Both sides have the same one
  const outer = hw + S.out, front = .055, T = H + .02;
  for (const k of [-1, 1]) { const x = k * (hw + S.out / 2); box(S.out, T, S.back + front, x, T / 2, (front - S.back) / 2, WOOD); box(S.out + .025, .17, S.back + front + .02, x, .085, (front - S.back) / 2 + .01, DEEP); box(S.out + .012, .012, S.back + front + .024, x, .178, (front - S.back) / 2 + .01, GOLD, SATIN); box(S.out + .02, .05, S.back + front + .016, x, T - .04, (front - S.back) / 2 + .008, WOOD);
    const n = 3, w = S.out / (n + 1.2); for (let i = 0; i < n; i++) p(new THREE.CylinderGeometry(w * .34, w * .34, T - .42, 7, 12, true, -PI / 2, PI), [x + (i - (n - 1) / 2) * w, (T + .11) / 2, front - .002], FIELD, WY); }
  box(outer * 2, .11, S.back + front, 0, T + .055, (front - S.back) / 2, WOOD, W); for (const [e, y, h] of [[.008, .012, .014], [.012, .1, .02], [.03, .122, .024], [.045, .145, .022]]) box((outer + e) * 2, h, S.back + front + e * 2, 0, T + y, (front - S.back) / 2 + e * .5, y < .02 ? GOLD : WOOD, y < .02 ? SATIN : W);
  p(new THREE.CylinderGeometry(.05, .05, .02, 28).rotateX(PI / 2), [0, T + .058, front + .006], 0x17352c, SATIN); p(new THREE.TorusGeometry(.05, .007, 7, 28), [0, T + .058, front + .016], K.brass, BR); p(new THREE.TorusGeometry(.011, .005, 6, 14), [0, T + .087, front + .02], K.brass, BR); p(new THREE.CylinderGeometry(.0055, .0055, .058, 6), [0, T + .05, front + .02], K.brass, BR); p(new THREE.TorusGeometry(.022, .0055, 6, 16, PI).rotateZ(PI), [0, T + .044, front + .02], K.brass, BR); p(new THREE.CylinderGeometry(.0045, .0045, .032, 5).rotateZ(PI / 2), [0, T + .068, front + .02], K.brass, BR);

  // ---- the window: a brass ring with bolts, in a turned wooden surround
  const ring = (wood) => { if (wood) p(new THREE.TorusGeometry(wr + .062, .026, 8, 48), [0, wy, .004], wood, W); p(new THREE.TorusGeometry(wr + .014, .024, 9, 48), [0, wy, .012], K.brass, BR); p(new THREE.RingGeometry(wr + .02, wr + .046, 48, 1), [0, wy, .02], GOLD, SATIN); for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4; p(new THREE.SphereGeometry(.0065, 7, 5), [Math.cos(a) * (wr + .036), wy + Math.sin(a) * (wr + .036), .022], K.brass, BR); } };
  // a lever on a long plate
  const lever = (x, y) => { p(new THREE.BoxGeometry(.05, .25, .008), [x, y, .012], GOLD, SATIN); for (const e of [-1, 1]) p(new THREE.CylinderGeometry(.025, .025, .008, 18).rotateX(PI / 2), [x, y + e * .125, .012], GOLD, SATIN); p(new THREE.CylinderGeometry(.012, .015, .05, 12).rotateX(PI / 2), [x, y + .03, .04], K.brass, BR); line([V(x, y + .03, .062), V(x - hand * .03, y + .032, .066), V(x - hand * .08, y + .03, .066), V(x - hand * .125, y + .018, .06)], .0095, K.brass, BR, 14, 8); p(new THREE.SphereGeometry(.013, 10, 8), [x - hand * .127, y + .017, .06], K.brass, BR); p(new THREE.CylinderGeometry(.008, .008, .004, 12).rotateX(PI / 2), [x, y - .055, .017], 0x1a1008); };
  const kick = (w, h, y = .025) => { p(new THREE.BoxGeometry(w, h, .006, 8, 2, 1), [0, y + h / 2, .008], GOLD, SATIN); p(studs([-1, 1].flatMap((a) => [-1, 1].flatMap((c) => [[a * (w / 2 - .02), y + h / 2 + c * (h / 2 - .02), .011, 0, 0, 1, .006]])).concat([-1, 1].map((c) => [0, y + h / 2 + c * (h / 2 - .02), .011, 0, 0, 1, .006])), 8, .5), [0, 0, 0], K.brass, BR); };

  // ---- the door itself: mahogany with a round head
  p(sheet(16, 34, (i, j) => { const y = H * (1 - (1 - j / 34) ** 1.25), x = lerp(-1, 1, i / 16) * half(y); return [x, y, 0]; }, [0, 0, 1]), [0, 0, 0], LEAF, WY);
  const edge = (o, y0 = 0, z = 0) => { const q = [], r = hw - o; for (let i = 0; i < 7; i++) q.push(V(-r, lerp(y0, s, i / 7), z)); for (let i = 0; i <= 20; i++) { const a = PI * (1 - i / 20); q.push(V(Math.cos(a) * r, s + Math.sin(a) * r, z)); } for (let i = 6; i >= 0; i--) q.push(V(r, lerp(y0, s, i / 7), z)); return q; };
  // the corners over the arch, standing out as far as the posts, each with a carved leaf-shaped panel
  p(sheet(28, 5, (i, j) => { const a = PI * i / 28, c = Math.cos(a), n = Math.sin(a), k = Math.min(1 / Math.max(1e-6, Math.abs(c)), (T - s) / hw / Math.max(1e-6, n)), r = hw * lerp(1.0, k, j / 5); return [c * r, s + n * r, front - .012]; }, [0, 0, 1]), [0, 0, 0], WOOD, W); p(sheet(28, 1, (i, j) => { const a = PI * i / 28; return [Math.cos(a) * hw, s + Math.sin(a) * hw, j ? front - .012 : -.01]; }, [0, -1, 0]), [0, 0, 0], DEEP, W); line(edge(0, .19, front - .006), .009, K.brass, BR, 60, 7);
  for (const k of [-1, 1]) { const C = V(k * (hw - .035), T - .04, front - .009); line([C, V(k * (hw - .16), T - .05, front - .009), V(k * (hw - .095), T - .11, front - .009), V(k * (hw - .04), T - .17, front - .009), C], .005, FIELD, W, 26, 6); }
  // a bead right round, the upper field with the window in it, and two raised panels below
  line(edge(.075, .98, .004), .010, FIELD, WY, 90, 7); line([V(-(hw - .075), .98, .004), V(0, .98, .004), V(hw - .075, .98, .004)], .010, FIELD, W, 8, 7);
  p(sheet(14, 22, (i, j) => { const y0 = 1.0, r = hw - .095, y = lerp(y0, s + r, 1 - (1 - j / 22) ** 1.25), h = y <= s ? r : Math.sqrt(Math.max(0, r * r - (y - s) ** 2)); return [lerp(-h, h, i / 14), y, .003]; }, [0, 0, 1]), [0, 0, 0], FIELD, WY);
  const pw = hw - .13, ph = .54, py = .57, wax = (g, at, c, o, r) => p(g, at, c, WY, r); for (const k of [-1, 1]) { const x = k * (pw / 2 + .025); panel(wax, x, py, .001, pw, ph, FIELD, { edge: .05, up: .018 }); for (const e of [-1, 1]) { box(pw + .022, .012, .014, x, py + e * (ph / 2 + .005), .006, WOOD, W); box(.012, ph + .022, .014, x + e * (pw / 2 + .005), py, .006, WOOD); } }
  ring(DEEP); lever(hand * (hw - .04), 1.0 - .06); kick(hw * 2 - .08, .16);
}
