// The six people you can meet, and the parts of a look of your own. Our own designs. Each is built here from plain flat shapes; scripts/crew/soft.js rounds them off, and the hair and beards are in scripts/crew/hair.js. Centimetres, facing +z, with the middle of the head at the origin.
// Used by scripts/crew.mjs, which works out their light and packs them into src/crew.bin.
import * as THREE from 'three'; import { TOPS, WIDE } from '../../src/looks.js'; import { SEATS } from '../../src/gamepad.js'; import { V, col, later, tone, both, flipX, hull, quad, grid, limb, lathe, geo, frontier, Figure } from './low.js'; import { round, grow } from './soft.js'; import { around, HAIR as DO, BEARD as GROWN } from './hair.js'; import { ball, rope, join } from './forms.js';
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), E = (x, y, z) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, 'YXZ')), S = (k) => new THREE.Matrix4().makeScale(k, k, k), mul = (...m) => m.reduce((a, b) => a.clone().multiply(b));
// ---- head: rows from the crown down, columns from the middle of the face round to in front of the ear; the back is filled in
const ROWS = [
  [[0, 13.1, -1.4]],
  [[0, 12.3, 3.0], [1.4, 12.3, 2.9], [2.8, 12.2, 2.3], [3.9, 12.1, 1.3], [4.6, 12, .1], [5, 12, -1.0], [5, 12, -2]],
  [[0, 9.3, 7.0], [1.7, 9.3, 6.9], [3.5, 9.1, 6.1], [5.1, 8.9, 4.7], [6.2, 8.7, 2.8], [6.9, 8.6, .6], [7.1, 8.6, -1.6]],
  [[0, 5.6, 8.7], [1.6, 5.7, 8.7], [3.7, 5.7, 8.0], [5.6, 5.4, 6.5], [6.9, 5.2, 4.2], [7.5, 5, 1.4], [7.6, 5, -1.3]],
  [[0, 2.9, 9.1], [1.3, 2.9, 9.5], [3.5, 3.3, 9.2], [5.6, 3.1, 7.8], [7.1, 2.5, 5.0], [7.6, 2.2, 1.7], [7.7, 2.2, -1]],
  [[0, 1.8, 8.9], [1.05, 1.7, 8.3], [2.4, 2.3, 7.5], [4.9, 2.2, 6.9], [6.7, 1.3, 4.9], [7.5, 1, 1.7], [7.7, 1, -1]],
  [[0, -.1, 9.9], [1.15, -.4, 8.3], [2.5, -.8, 7.6], [4.9, -.6, 7.0], [6.9, -.7, 5.0], [7.5, -.9, 1.6], [7.7, -.9, -1]],
  [[0, -1.9, 11.0], [1.25, -2.1, 9.0], [2.8, -2.2, 8.5], [5.2, -2.0, 7.7], [7.0, -2.2, 4.9], [7.4, -2.8, 1.5], [7.5, -2.8, -1]],
  [[0, -3.3, 11.9], [1.75, -3.3, 9.7], [2.7, -3.7, 8.6], [4.8, -4.3, 7.4], [6.5, -4.6, 4.5], [7.2, -4.7, 1.3], [7.3, -4.6, -1]],
  [[0, -4.2, 10.2], [1.5, -4.2, 9.2], [2.7, -4.7, 8.6], [4.4, -5.6, 7.2], [6.1, -6, 4.2], [7, -5.9, 1.1], [7.1, -5.7, -1.1]],
  [[0, -5.86, 9.45], [1.0, -5.78, 9.42], [2.0, -6.08, 8.75], [4.1, -6.9, 7.0], [5.8, -7.1, 3.9], [6.8, -6.8, .9], [6.9, -6.4, -1.2]],
  [[0, -6.4, 9.55], [1.1, -6.38, 9.4], [2.5, -6.36, 8.6], [4.0, -7.4, 6.9], [5.7, -7.6, 3.7], [6.7, -7.2, .8], [6.8, -6.7, -1.3]],
  [[0, -7.15, 9.45], [1.1, -7.08, 9.3], [2.2, -6.75, 8.55], [3.9, -8, 6.8], [5.5, -8.1, 3.5], [6.6, -7.6, .6], [6.7, -7, -1.4]],
  [[0, -8.5, 8.9], [1.2, -8.4, 8.7], [2.5, -8.2, 8.0], [3.8, -8.7, 6.5], [5.3, -8.6, 3.3], [6.5, -8, .4], [6.6, -7.2, -1.5]],
  [[0, -10.4, 9.3], [1.5, -10.3, 8.9], [2.7, -10, 7.6], [3.8, -9.7, 5.8], [5.1, -9.2, 2.9], [6.3, -8.4, .1], [6.4, -7.4, -1.7]],
  [[0, -11.4, 7.9], [1.3, -11.3, 7.5], [2.4, -11, 6.3], [3.4, -10.5, 4.6], [4.6, -9.8, 2.1], [5.7, -9, -.4], [6.0, -8, -2]],
  [[0, -10.9, 3.6], [1.3, -10.8, 3.4], [2.6, -10.7, 2.7], [3.7, -10.5, 1.5], [4.5, -10.2, .2], [5, -9.8, -1.4], [5.2, -9.2, -2.8]],
  [[0, -20, 2.2], [1.4, -20, 2.0], [2.8, -20, 1.4], [3.9, -20, .4], [4.8, -20, -.9], [5.2, -20, -2.3], [5.3, -20, -3.5]],
];
{ const a = ROWS[16], b = ROWS[17]; ROWS.splice(17, 0, ...[.22, .48, .74].map((t) => a.map((p, i) => p.map((v, k) => v + (b[i][k] - v) * (k === 1 ? t : 1 - (1 - t) ** 2))))); } // more rows down the neck, so that it curves out from under the jaw
const BACK = [0, 5.6, 8.2, 9.3, 9.6, 9.6, 9.5, 9.2, 8.8, 8.3, 7.6, 7.1, 6.6, 6.1, 5.6, 5, 4.4, 4.4, 4.4, 4.4, 4.4];
for (let c = 3; c < 7; c++) for (let r = 9; r < 14; r++) { const a = ROWS[8][c], b = ROWS[14][c], t = (r - 8) / 6, bow = Math.sin(t * Math.PI) * .25; ROWS[r][c] = [a[0] + (b[0] - a[0]) * t + bow, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + bow]; } // the side of the jaw is one clean plane
const headGrid = (mod) => ROWS.map((R, r) => { const P = R.map((p) => V(...p)); while (P.length < 7) P.push(P[0].clone()); const e = P[6]; for (const [a, b] of [[.97, .42], [.74, .8], [.4, .97], [0, 1.03]]) P.push(r ? V(e.x * a, e.y, e.z - BACK[r] * b) : P[0].clone()); return P.map((p, c) => { mod?.(p, r, c); if (c === 0 || c === 10) p.x = 0; return p; }); });
const axis = (p) => V(0, Math.max(-7, Math.min(6, p.y * .55)), -1.4), away = (p) => p.clone().sub(axis(p)).normalize();
// a layer over the head: keep(r, c) picks the squares, off(r, c) how far out ([distance] or [distance, dx, dy, dz])
function shell(P, keep, off) { const n = P.length, m = P[0].length, Q = P.map((R, r) => R.map((p, c) => { const o = [off(r, c)].flat(), q = p.clone().addScaledVector(away(p), o[0]).add(V(o[1] || 0, o[2] || 0, o[3] || 0)); if (c === 0 || c === m - 1) q.x = 0; return q; })), I = P.map((R) => R.map((p) => p.clone().addScaledVector(away(p), -.5))), ok = (r, c) => r >= 0 && c >= 0 && r < n - 1 && c < m - 1 && keep(r, c), t = grid(Q, () => 0, keep);
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < m - 1; c++) if (ok(r, c)) { if (!ok(r - 1, c)) t.push(...quad(I[r][c], Q[r][c], Q[r][c + 1], I[r][c + 1], [r, c, 1])); if (!ok(r + 1, c)) t.push(...quad(Q[r + 1][c], I[r + 1][c], I[r + 1][c + 1], Q[r + 1][c + 1], [r, c, 1])); if (c && !ok(r, c - 1)) t.push(...quad(I[r][c], I[r + 1][c], Q[r + 1][c], Q[r][c], [r, c, 1])); if (c < m - 2 && !ok(r, c + 1)) t.push(...quad(Q[r][c + 1], Q[r + 1][c + 1], I[r + 1][c + 1], I[r][c + 1], [r, c, 1])); }
  return both(t); }
function head(F, { skin, lip, blush = col(skin).lerp(col(lip), .22), iris = 0x4a2c18, brow, M, mod, smile = .35, browY = 0, browH = 1, ears = true, lid = .3, look = 0 }) {
  smile *= .55; F.face = M; const P = headGrid((p, r, c) => { if (r >= 10 && r <= 12 && c === 2) p.y += smile; mod?.(p, r, c); }), mild = lip.slot ? lip : col(lip).lerp(col(skin), .55), top = tone(mild, .9);
  const flat = both(grid(P, (r, c) => (r === 10 && c < 2 ? 1 : r === 11 && c < 2 ? 2 : (r === 7 || r === 8) && c > 2 && c < 4 ? 3 : r === 8 && c < 1 ? 3 : 0))), at = frontier(flat), hue = [skin, top, mild, blush].map((c) => col(c));
  const near = round(flat.map(([a, b, c, t]) => ({ q: [a, b, c], C: hue[t[2]], low: t[0] > 10 })), { crease: 200, face: true }).map((t) => ({ q: t.q, n: t.n, c: t.c, slot: t.slot, low: t.from.low, calm: 2 })); F.put(near, { M, gloss: .1 }); // low: from the lower lip down, which is what opens
  { const L = [[-2.45, -6.34 + smile], [-1.1, -6.42], [0, -6.4], [1.1, -6.42], [2.45, -6.34 + smile]].map(([x, y]) => V(x, y, at(x * .96, y) + .02)); F.add(limb(L, [.04, .1, .11, .1, .04], 4), tone(mild, .45), { M, gloss: 0, seam: true }); F.add(hull([-1, 1].flatMap((s) => [[s * 2.2, -5.3, 6.6], [s * 2.2, -5.3, 7.3], [s * 2.1, -8.2, 6.4], [s * 2.1, -8.2, 7.1]])), 0x3a1412, { M, gloss: 0, still: true }); }
  if (ears) F.add(both(hull([[7.2, 1.8, -.2], [7.2, -3.2, .4], [7.2, 1.6, -3], [7.2, -2.6, -2.2], [8.6, 2.4, -1.4], [9.1, 1.6, -2.7], [8.7, -.8, -2.6], [8, -3.2, -.4], [8.1, .8, -.2]])), tone(skin, .94), { M, gloss: .08 });
  for (const s of [-1, 1]) { // eyes: a flat-cut almond, six-sided iris
    const m = mul(M, T(s * 3.72, .72, at(s * 3.72, .72) + .1), E(-.02, s * .2, 0), new THREE.Matrix4().makeScale(s, 1, 1)), fix = (t) => (s > 0 ? t : t.map(([a, b, c, g]) => [a, c, b, g])), rim = [[-1.75, -.25], [-.8, .8], [.55, .88], [1.65, .28], [.8, -.72], [-.6, -.78]].map(([x, y]) => V(x, y, .02)), mid = V(-.05, .03, .5), disc = (r, z, n = 6) => { const c = V(-.02 + s * look, .02, z); return Array.from({ length: n }, (_, i) => [c, ...[i, i + 1].map((k) => V(c.x + r * Math.cos(k / n * 6.283 + .5), c.y + Math.min(.62, r * Math.sin(k / n * 6.283 + .5)), z - r * .16))]); };
    F.eye = m; m.arcs = { rim: [[-1.75, -.25], [-.6, -.7], [.8, -.66], [1.9, .1]], lash: [[-1.85, -.2], [-.85, .88 - lid * .4], [.6, .95 - lid * .4], [1.95, .3]], lid: [[-1.7, .35], [-.8, 1.3 - lid * .35], [.7, 1.4 - lid * .35], [2, .75]] }; // for blinking (scripts/crew.mjs)
    F.add(fix(rim.map((p, i) => [mid, rim[(i + 1) % 6], p])), 0xf1e8da, { M: m, gloss: .15, jit: .01 }); F.add(fix(disc(.86, .58)), iris, { M: m, gloss: .15, jit: .06 }); F.add(fix(disc(.42, .66)), 0x0d0908, { M: m, gloss: 0 }); F.add(fix([[V(s * .3 - .16, .2, .72), V(s * .3 + .18, .24, .72), V(s * .3, .5, .72)]]), 0xffffff, { M: m, lit: true });
    F.add(fix(limb([[-1.85, -.2, .15], [-.85, .88 - lid * .4, .55], [.6, .95 - lid * .4, .6], [1.95, .3, .1]], [.1, .24, .27, .12], 4)), 0x1c120e, { M: m, gloss: 0, lash: true }); F.add(fix(limb([[-1.7, .35, .0], [-.8, 1.3 - lid * .35, .3], [.7, 1.4 - lid * .35, .35], [2, .75, -.1]], [.2, .5, .5, .2], 4)), tone(skin, .92), { M: m, lid: true });
    F.eye = null;
    const by = 3.3 + browY, B = [[1.4, by + .2], [3.6, by + .85], [6.0, by - .05]].map(([x, y]) => V(s * x, y, at(s * x, y) + .12)); F.add(limb(s > 0 ? B : B, [.55 * browH, .72 * browH, .22], 4, .4, .8), brow, { M, gloss: .04, airy: true }); }
  let room; return { P, M, get near() { return (room ||= around(near)); } }; // near: how far any point is from the skin
}
// ---- body
const SX = [0, .42, .8, 1, .98, .72, .36, 0], SZ = [1, .96, .72, .2, -.3, -.78, -.97, -1];
const torso = (w = 1, d = 1, rows = [[-14.2, 3.8, 3.4, -2.6], [-17, 8.6, 6, -2.6], [-20.4, 16.2, 6.8, -2.2], [-24.6, 20.2, 7.8, -1.6], [-32, 20.6, 9.8, -.8], [-41, 17.8, 11, 0], [-50, 15.8, 10.2, 0], [-58, 15.4, 9.6, 0], [-63.5, 12.6, 7.6, 0], [-65.5, 5, 3, 0], [-65.6, .01, .01, 0]]) => rows.map(([y, a, b, z], r) => SX.map((x, c) => V(a * w * x, y + (c % 2 ? .5 : -.3) * (r > 3 && r < 8 ? 1 : 0) - (r === 2 || r === 3 ? (c === 3 || c === 4 ? 0 : .3) : 0), b * d * SZ[c] + z)));
const patch = (pts, at, off = .3, thick = 1.2) => { const P = pts.map(([x, y, k = 0]) => V(x, y, at(x, y) + k)), n = P.length, out = [], area = pts.reduce((a, p, i) => a + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0), Q = area < 0 ? P.reverse() : P, c2 = Q.map((p) => new THREE.Vector2(p.x, p.y)); const tri = THREE.ShapeUtils.triangulateShape(c2, []); let up = 0; for (const [a, b, c] of tri) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const p = V().addScaledVector(Q[a], i / 6).addScaledVector(Q[b], j / 6).addScaledVector(Q[c], 1 - (i + j) / 6); up = Math.max(up, at(p.x * .999, p.y) - p.z); } Q.forEach((p) => (p.z += up + off)); thick += up; for (const [a, b, c] of tri) out.push([Q[a], Q[b], Q[c]]); Q.forEach((p, i) => { const q = Q[(i + 1) % n], z = V(0, 0, thick); out.push(...quad(p, p.clone().sub(z), q.clone().sub(z), q)); }); return out; };
const mir = (pts) => pts.map(([x, y, k]) => [-x, y, k]);
const button = (F, at, x, y, c, o = {}, r = 1.35) => F.add(geo(new THREE.CylinderGeometry(r * .8, r, .8, 6).rotateX(Math.PI / 2).translate(x, y, at(x, y) + .35)), c, { gloss: .5, mat: 'brass', ...o });
const band = (y, r, h, z = -2.6, n = 10, fat = 1.6, turn = .31, arc) => { const R = Array.isArray(r) ? r : [r, r]; return lathe([[y + h * .5, R[0] - fat, R[1] - fat], [y + h * .5, R[0], R[1]], [y, R[0] + fat * .55, R[1] + fat * .55], [y - h * .5, R[0], R[1]], [y - h * .5, R[0] - fat, R[1] - fat], [y + h * .5, R[0] - fat, R[1] - fat]], n, turn, z, arc); };
// ---- hands. Right hand: fingers up +y, palm +z, thumb +x
const G = [1.2, 5.8], arcPts = (x0, x1, a0, a1, R, n = 4) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = (a0 + (a1 - a0) * t) * Math.PI / 180; return V(x0 + (x1 - x0) * t, G[0] + R * Math.sin(a), G[1] - R * Math.cos(a)); });
const curl = (x0, x1, a0, a1, r, n = 4) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = (a0 + (a1 - a0) * t) * Math.PI / 180; return V(x0 + (x1 - x0) * t, 1 + r * Math.sin(a), 3.2 - r * Math.cos(a)); });
const S1 = (x, k = x) => new THREE.Matrix4().makeScale(x, k, k), BENT = mul(T(-.5, -1.3, 0), E(0, 0, -.96), T(.3, .9, 0)); // on a game controller the wrist comes away from the heel of the hand, back along the handle
const KNUCKLES = [-2.95, -1, .95, 2.85], FINGER = [1.02, 1, .9, .62], THUMB = [[2.4, -2.4, .4], [1.35, 1.2, 1.05, .74]];
const FIST = KNUCKLES.map((x, i) => [[x, 2.9 + [0, .3, .3, .1][i], .2], [x * .97, 2.9 + [0, .3, .3, .1][i], 2.5], [x * .93, 1.5, 3.7], [x * .9, .1, 3.1], [x * .88, .5, 1.9]]);
const HANDS = { // the four fingers, the thumb, and where the bones of the palm end at the wrist
  open: () => ({ fingers: [[-3, 3, -3.7, 5.4, -4.2, 7.2], [-1.05, 3.4, -1.3, 6.5, -1.6, 8.9], [.95, 3.5, 1.1, 6.8, 1.3, 9.3], [2.9, 3.3, 3.4, 6.1, 3.9, 8.2]].map(([a, b, c, d, e, f]) => [[a, b, 0], [c, d, .1], [e, f, .8]]), thumb: [[4.9, -.6, 1], [6.3, 1.9, 1.4]] }),
  hold: () => ({ fingers: KNUCKLES.map((x, i) => arcPts(x, x, 34, [142, 152, 152, 144][i], 5.15)), thumb: [[3.4, -3.2, 2.4], ...arcPts(3.1, 2.4, -58, -116, 5.2, 2)] }),
  pad: () => ({ fingers: [...KNUCKLES.slice(0, 3).map((x, i) => curl(x, x + .2, 48, [154, 164, 158][i], 2.82)), [[2.85, 3, .2], [4.6, 3.5, 1.7], [6.1, 2.6, 3], [6.6, 1.4, 3.8]]], thumb: [[2.6, -3.4, 2.3], [2.6, -3.2, 4.5], [2.3, -2.5, 6]], bent: true }), // round the handle of a game controller, the first finger on its shoulder and the thumb on top (src/gamepad.js)
  // The signs you can make (src/signs.js): a fist, but for the fingers that stand out of it
  point: () => ({ fingers: [...FIST.slice(0, 3), [[2.9, 3.3, 0], [3, 6.4, .1], [3.1, 9.4, .3]]], thumb: [[4.1, -.9, 2.6], [1.7, .5, 4.4]] }),
  up: () => ({ fingers: FIST, thumb: [[5, -.5, 1.4], [8.9, -.7, 1]] }),
  loose: () => ({ fingers: [[[-3, 3.2, 0], [-4.3, 5.7, .3], [-5.6, 7.9, .7]], ...FIST.slice(1)], thumb: [[5, -.8, .9], [8.4, .5, .7]] }),
}, made = {};
const skinOf = (how) => (made[how] ||= (() => { // one smooth form: bones, melted together. Fingers melt into the palm but not into each other
  const { fingers, thumb, bent } = HANDS[how](), a = (l) => l.map((p) => (p.isVector3 ? p.toArray() : p)), [root, thick] = THUMB, w = (p) => (bent ? V(...p).applyMatrix4(BENT).toArray() : p);
  const palm = join(1.3, ...KNUCKLES.map((x, i) => rope([[x, 2.9 + [0, .4, .4, .1][i], 0], [(bent ? [-3.2, -2.1, -.6, 1.1] : [-2.1, -.8, .7, 1.9])[i], (bent ? [-2.2, -3.2, -3.4, -3] : [-3.3, -3.5, -3.5, -3.2])[i], 0]], [1.06, 1.22])), ball([2.1, -1.5, .55], [1.7, 2.5, 1.25]), ball([-2.4, -1.7, .4], [1.35, 2.3, 1.1]), ...[-.75, .75].map((x) => rope([w([x, -3.4, -.1]), w([x, -7.6, -.2])], [2.05, 1.95])));
  const each = [...fingers.map((l) => rope(a(l), FINGER, 14)), rope([root, ...a(thumb)], thick, 14)], f = (x, y, z) => { const p = palm(x, y, z); let d = p; for (const g of each) { const q = g(x, y, z); d = Math.min(d, join(.9, () => p, () => q)()); } return d; };
  const G = new Figure(); grow(G, [{ f, lo: [-7.5, -10.5, -4], hi: [10.2, 11.5, 12.5] }], 0xffffff, { size: .3 }); return G.t;
})());
export function hand(F, { side, how, skin }) { const pad = how === 'pad'; // pad: already in its place on the controller, so that its light falls from above there
  const M = pad && S1(100).multiply(SEATS[side < 0 ? 1 : 0]).multiply(S1(.01)), c = col(skin), over = (p) => V(-p.x, p.y, p.z);
  F.put(skinOf(how).map((t) => ({ q: side < 0 ? [t.q[0], t.q[2], t.q[1]].map(over) : t.q, n: side < 0 ? [t.n[0], t.n[2], t.n[1]].map(over) : t.n, c: t.c.map(() => [c.r, c.g, c.b, 0]), slot: c.slot })), { M, gloss: .08 });
}
// A sleeve, as far as the middle of the upper arm, hanging down from where it turns in the shoulder. `w`: how wide this person is
export function arm(F, { cuff, trim, stripe }, w = 1) {
  F.add(lathe([[5.6, .01, .01], [4.6, 3.6, 3.6], [2, 5.5, 5.6], [-2, 6, 6.1], [-6, 5.8, 5.9], [-8.6, 5.65, 5.7], [-12, 5.5, 5.5], [-12.1, 5.9, 5.9], [-14.6, 5.8, 5.8], [-15.3, 4.6, 4.6], [-15.4, .01, .01]], 12, .26), (t) => (t[0] > 5 ? trim ?? cuff : stripe && t[0] === 4 ? stripe : cuff), { M: S1(w) });
}
const body = (F, P, c, o) => { const n = F.t.length; F.add(both(grid(P)), c, o); let at, seen = 0; return (x, y) => { if (F.t.length !== seen) { seen = F.t.length; at = frontier(F.t.slice(n)); } return at(x, y); }; };
const DIM = [[-15, 5.4, 5.2, -2.6], [-20.8, 16.4, 6.6, -2.2], [-25, 20, 7.8, -1.6], [-32, 20.4, 9.8, -.8], [-41, 17.8, 11, 0], [-50, 16, 10.2, 0], [-58, 15.4, 9.6, 0], [-63.5, 12.6, 7.6, 0], [-66, 11, 7, 0]], dim = (y) => { const i = DIM.findIndex((q) => q[0] <= y), a = DIM[i - 1], b = DIM[i], t = (y - a[0]) / (b[0] - a[0]); return a.map((q, k) => q + (b[k] - q) * t); };
const hoop = (w, d, y0, y1, ex = .9) => { const row = (y, e) => { const q = dim(y); return [y, q[1] + e / w, q[2] + e / d, q[3]]; }; return both(grid(torso(w, d, [row(y0, -1), row(y0 - .01, ex), row((y0 + y1) / 2, ex + .4), row(y1, ex), row(y1 - .01, -1)]))); };
const collar = (k = 1) => both(hull([[5.4 * k, -17, 3.4], [8.8 * k, -20.4, 4.8], [7.8 * k, -14.6, -3], [11.4 * k, -19.6, -4], [0, -13.8, -8.8], [0, -19.6, -11], [4 * k, -18, 0]]));
const lapels = (F, at, L, c, off = .3) => { const a = patch(L, at, off, 1.6), b = patch(mir(L), at, off, 1.6); F.add(a, c); F.add(b, c); };

// ---- hair, beards and hats
const style = (F, H, k, c, o = {}) => F.as('hair', () => { grow(F, DO[k](H.near), c, { M: H.M, ...o }); if (k === 'pony') F.add(limb([[0, 7.9, -10.6], [0, 8.9, -12.4]], 2.5, 7), 0xdb902a, { M: H.M }); if (k === 'bun') F.add(band(12.6, 4.4, 1.6, -5, 8, 1), 0xdb902a, { M: H.M }); });
const shave = (F, H, k, c) => F.as('beard', () => grow(F, GROWN[k](H.near), tone(c, 1.06), { M: H.M, gloss: .04, size: .34 }));
const watchCap = (F, { P, M }, c) => F.as('hair', () => { F.add(shell(P, (r) => r < 3, (r) => [1.9, 0, [2.6, 2.0, 1, .6][r] || 0, 0]), c, { M }); F.add(shell(P, (r) => r === 2, (r, c) => [2.9, 0, (r === 2 ? .4 : .7) - Math.max(0, c - 4) * .35, 0]), tone(c, 1.12), { M }); });

// ---- the people
export function reader() { // curls, six-sided glasses, mustard roll-neck
  const F = new Figure(), M = E(0, 0, 0), skin = 0x9c5d36, wool = 0xdc9a2a, hair = 0x2a1a14, H = head(F, { skin, lip: 0x9a4d3a, iris: 0x4b2812, brow: 0x1f140f, M, smile: .5 });
  style(F, H, 'curls', hair); F.as('glasses', () => frames(F, M, 0xd6a040, GOLD));
  F.part = 'chest'; F.kind = 'top'; F.add(band(-14.4, [7, 7], 4.4, -2.2, 10, 1.4), wool); F.add(band(-18.2, [8.6, 8.2], 4, -2.4, 10, 2.2, .62), tone(wool, .95));
  { body(F, torso(.86, .94), wool); F.add(hoop(.84, .92, -58.5, -63, .7), tone(wool, .84)); } return { F, hands: { skin, cuff: wool, trim: tone(wool, .86) } };
}
export function captain() { // white beard, red watch cap, navy peacoat
  const F = new Figure(), M = E(0, 0, 0), skin = 0xe0a27e, hair = 0xece5d8, coat = 0x27466a, cap = 0xb23a24, H = head(F, { skin, lip: 0xc98070, iris: 0x3f7488, brow: 0xe6dfd2, M, browH: 1.35, smile: .5, lid: .6, mod: (p, r, c) => { p.x *= 1.05; if (r >= 6 && r <= 9 && c < 2) { p.z += c ? .1 : .5; p.x *= 1.22; } } });
  shave(F, H, 'full', hair); watchCap(F, H, cap); style(F, H, 'under', hair);
  F.part = 'chest'; F.kind = 'top'; const inner = 0xf2e9d8; F.add(band(-15.4, [7.4, 7], 5.6, -2.2, 10, 1.4), inner); F.add(collar(1.04), tone(coat, 1.15));
  { const at = body(F, torso(1.02, 1.02), coat); F.add(patch([[-6.6, -19], [6.6, -19], [5, -27], [0, -37], [-5, -27]], at, .1, 1), inner); for (const [y, w] of [[-24, 5.4], [-29, 3.4], [-33, 2.2]]) F.add(patch([[-w, y], [w, y], [w * .8, y - 2], [-w * .8, y - 2]], at, .4, .7), 0x2c4a6e); lapels(F, at, [[6.4, -19], [11.5, -21], [15, -27], [12, -28.6], [13, -31], [.2, -41], [.2, -37]], tone(coat, 1.22)); for (const s of [-1, 1]) for (const y of [-43.5, -50.5, -57]) button(F, at, s * 6.4, y, 0xdca842); }
  return { F, hands: { skin, cuff: coat, trim: tone(coat, 1.2) } };
}
export function sailor() { // red beard, white cap, striped shirt, red neckerchief
  const F = new Figure(), M = E(0, 0, 0), skin = 0xe6ae84, red = 0xb9501f, white = 0xf2ead8, navy = 0x29496e, H = head(F, { skin, lip: 0xcf8068, iris: 0x4e6e3a, brow: 0x9c4018, M, browH: 1.25, smile: .55, mod: (p, r, c) => { if (r >= 9 && r <= 15 && c > 1) p.x *= 1.05; } });
  shave(F, H, 'trim', red); style(F, H, 'under', red);
  const m = mul(M, T(-.5, 9.6, -1.5), E(-.14, 0, .1)); F.as('hair', () => { F.add(lathe([[6.4, .01], [5.8, 5], [3.4, 8.2], [-1, 8.8, 9.6]], 10, .3), white, { M: m }); F.add(lathe([[2.6, 8.8, 9.6], [3.0, 11.2, 12.1], [-1.4, 10, 10.9], [-1.7, 7.8, 8.6]], 10, .3), tone(white, .97), { M: m }); });
  F.part = 'chest'; F.kind = 'top'; { const rows = [[-14.6, 3.8, 3.4, -2.6], [-18, 9.4, 6, -2.6], [-20.8, 16.4, 6.6, -2.2], [-24, 19.4, 7.4, -1.7], [-28, 20.4, 8.8, -1.1], [-32, 20.3, 9.7, -.8], [-36, 19.2, 10.4, -.4], [-40, 18, 11, 0], [-44, 17.2, 10.8, 0], [-48, 16.4, 10.4, 0], [-52, 15.9, 10.1, 0], [-56, 15.5, 9.8, 0], [-60, 14.8, 9.2, 0], [-64, 12, 7.2, 0], [-65.6, 5, 3, 0], [-65.7, .01, .01, 0]], at = body(F, torso(1, 1, rows), (t) => (t[0] > 3 && t[0] < 13 && t[0] % 2 ? navy : white)); lapels(F, at, [[.1, -33], [6.2, -18.5], [14, -20.6], [13.8, -28.5], [2, -39], [.1, -37]], navy); }
  F.add(band(-17.4, [8.4, 7.8], 4, -2.4, 10, 2), 0xbf3a22); const z = 14.4, y = 0; F.add(hull([[-2, -34.4, z], [2, -34.4, z], [-1.7, -38, z], [1.7, -38, z], [0, -36, z + 1.8], [0, -36, z - 3]]), 0xbf3a22, { M: T(0, y, 0) }); for (const s of [-1, 1]) F.add(hull([[s * .3, -37, z], [s * 1.4, -36.6, z - .6], [s * 4.6, -45, z - 1], [s * 1.2, -46, z - .6], [s * 2.4, -42, z + 1]]), tone(0xbf3a22, .92), { M: T(0, y, 0) });
  return { F, hands: { skin, cuff: white, trim: navy, stripe: navy } };
}
export function keeper() { // silver hair in a bun, green coat, amber scarf
  const F = new Figure(), M = E(0, 0, 0), skin = 0x74452b, silver = 0xd3ccc0, green = 0x2f6d59, amber = 0xdb902a, H = head(F, { skin, lip: 0x93433a, iris: 0x2e1a10, brow: 0xb9b0a3, M, smile: .75, lid: .5, mod: (p, r, c) => { if (r >= 6 && r <= 9 && c < 2) p.x *= 1.12; if (r > 8) p.x *= .96; } });
  style(F, H, 'bun', silver);
  for (const s of [-1, 1]) F.add(geo(new THREE.OctahedronGeometry(1.15).scale(.8, 1.3, .8).translate(s * 8.2, -4.4, -.2)), 0xe2b04a, { M, gloss: .7, mat: 'brass' });
  F.part = 'chest'; F.kind = 'top'; F.add(band(-14.4, [7.6, 7.4], 4.6, -2.2, 9, 2, .2), amber, { M: mul(T(0, -14.4, 0), E(.06, 0, .07), T(0, 14.4, 0)) }); F.add(band(-18, [9.2, 8.8], 4.8, -2.0, 9, 2.4, .5), tone(amber, .92), { M: mul(T(0, -18, 0), E(.08, 0, -.1), T(0, 18, 0)) }); const z = 13.4; F.add(hull([[1, -18, 7], [6, -18, 6], [1.6, -27, z - 1], [7.6, -26, z - 2], [1.8, -38, z + .4], [8, -37, z - .6], [4.4, -27, z + 1.4], [3, -27, z - 3]]), amber);
  { const at = body(F, torso(.92, .98), green); F.add(patch([[-6, -20], [6, -20], [0, -40]], at, .1, 1), 0xeaddc2); lapels(F, at, [[6, -19.5], [12.6, -22], [14.6, -30], [.2, -45], [.2, -40]], tone(green, 1.25)); for (const y of [-49, -56]) button(F, at, 0, y, 0xead0a0, { mat: 'plain', gloss: .1 }); }
  return { F, hands: { skin, cuff: green, trim: tone(green, 1.25) } };
}
export function swimmer() { // black bob, coral jacket
  const F = new Figure(), M = E(0, 0, 0), skin = 0xe9b98f, hair = 0x1f1d2c, coral = 0xd9583f, cream = 0xf0e4cc, H = head(F, { skin, lip: 0xb8483f, iris: 0x3a2214, brow: 0x1f1a1e, M, browH: .85, smile: .45, lid: .15, mod: (p, r, c) => { if (r > 8) p.x *= .95; if (r === 14 || r === 15) p.y += .3; if (r >= 6 && r <= 9 && c < 2) { p.x *= .9; p.z -= c ? 0 : .4; } } });
  style(F, H, 'bob', hair);
  F.part = 'chest'; F.kind = 'top'; F.add(collar(.9), tone(coral, 1.12)); F.add(band(-17, [6.2, 5.8], 3, -2.4, 9, 1), cream);
  { const at = body(F, torso(.84, .92), coral); F.add(patch([[-4.6, -19], [4.6, -19], [3.6, -38], [3.6, -58.5], [-3.6, -58.5], [-3.6, -38]], at, .1, 1), cream); lapels(F, at, [[4.6, -19], [9.6, -21], [10.6, -28], [4, -39], [3.4, -36]], tone(coral, 1.16)); for (const s of [-1, 1]) F.add(patch([[s * 6.6, -46], [s * 12, -45], [s * 11.6, -53], [s * 6.6, -54]], at, .2, .8), tone(coral, .88)); F.add(hoop(.84, .92, -58.5, -62.5, .7), 0x2b4a6a); }
  return { F, hands: { skin, cuff: coral, trim: 0x2b4a6a } };
}
export function diver() { // twelve-sided brass helmet, a face at the window
  const F = new Figure(), M = E(0, 0, 0), brass = 0xcf9432, pale = 0xe6b652, suit = 0xcdb98d, skin = 0xcb8d60, Mh = mul(M, T(0, .4, -.6), S(.96)), H = head(F, { skin, lip: 0xaa4e40, iris: 0x4d6b3a, brow: 0x3f2416, M: Mh, smile: .5 }), hair = 0x55301c;
  style(F, H, 'short', hair);
  F.kind = 'helmet'; const R = 16.6, N = 12, c = V(0, .2, -.8), ring = (a, k = 1) => Array.from({ length: N + 1 }, (_, i) => { const t = (i + .5) / N * 6.28319, p = V(Math.sin(a) * Math.sin(t) * R * k, Math.sin(a) * Math.cos(t) * R * k, Math.cos(a) * R * k).add(c); if (p.y < -15.4) p.y = -15.4; return p; }), A = [.63, 1.02, 1.42, 1.85, 2.3, 2.75, 3.14159], dome = A.map((a) => ring(a)); F.add(grid(dome).map(([a, b, d, t]) => [a, d, b, t]), brass, { M, gloss: .5, mat: 'brass', airy: true, jit: .05 }); F.add(grid(A.map((a) => ring(a, .94))), tone(brass, .42), { M, mat: 'plain', airy: true });
  const zW = Math.cos(.63) * R + c.z, win = Math.sin(.63) * R, br = (g, k = pale) => F.add(geo(g), k, { M, gloss: .6, mat: 'brass' }); br(new THREE.TorusGeometry(win, 1.35, 4, N).rotateZ(Math.PI / N).translate(0, c.y, zW + .3)); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + .52; br(new THREE.CylinderGeometry(.8, .9, 1.4, 6).rotateX(Math.PI / 2).translate(Math.sin(t) * win, c.y + Math.cos(t) * win, zW + 1.5), tone(pale, 1.1)); }
  for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationY(s * 1.42).setPosition(c), g = (x) => x.applyMatrix4(m); br(g(new THREE.CylinderGeometry(5.2, 5.6, 2, 8).rotateX(Math.PI / 2).translate(0, 1, R - .4))); F.add(geo(g(new THREE.CylinderGeometry(3.7, 3.7, .5, 8).rotateX(Math.PI / 2).translate(0, 1, R + .5))), 0x1c5260, { M, gloss: .6, mat: 'brass' }); br(g(new THREE.BoxGeometry(.8, 7.6, .8).translate(0, 1, R + .9))); br(g(new THREE.BoxGeometry(7.6, .8, .8).translate(0, 1, R + .9))); }
  br(new THREE.CylinderGeometry(2.6, 3.6, 2.4, 8).translate(0, R + .8, -1.6)); br(new THREE.TorusGeometry(2.1, .65, 4, 8).translate(0, R + 3.6, -1.6)); F.part = 'chest'; F.kind = 'top'; F.add(lathe([[-9.6, 12.6, 12.2], [-13, 11.6, 11.2], [-17, 12, 11.6]], 12, .26, -.8), tone(brass, .9), { gloss: .45, mat: 'brass', airy: true }); F.add(band(-16.4, [13, 12.4], 3.4, -.8, 12, 2), pale, { gloss: .5, mat: 'brass' });
  { const at = body(F, torso(1.04, 1.06), suit), yoke = torso(1.08, 1.1).slice(1, 5).map((R, r) => R.map((p) => { const q = p.clone(); if (r === 3) { q.y = -31.5 + Math.abs(p.x) * .22; q.z *= 1.04; } return q; })), y2 = both(grid(yoke)); F.as('helmet', () => F.add(y2, brass, { gloss: .45, mat: 'brass' })); F.add(both(grid([yoke.at(-1), yoke.at(-1).map((p) => p.clone().multiplyScalar(.9).add(V(0, -3.0, 0)))])), tone(brass, .7), { mat: 'brass' }); const ya = frontier(y2); for (const x of [-12.6, -8.4, 8.4, 12.6]) button(F, ya, x, -28.6 + Math.abs(x) * .2, tone(pale, 1.1), {}, 1);
    { const z = ya(0, -25.6); F.add(geo(new THREE.CylinderGeometry(3.6, 3.9, .9, 8).rotateX(Math.PI / 2 - .2).translate(0, -25.6, z + .3)), 0x1e3f5c, { gloss: .2 }); const A2 = (g) => F.add(geo(g.rotateX(-.2).translate(0, -25.6, z + .95)), 0xf3e6c4); A2(new THREE.BoxGeometry(.55, 4.2, .3)); A2(new THREE.BoxGeometry(2.2, .5, .3).translate(0, 1, 0)); for (const s of [-1, 1]) A2(new THREE.BoxGeometry(2.2, .55, .3).rotateZ(s * .75).translate(s * 1, -1.5, 0)); }
    F.add(hoop(1.04, 1.06, -50.6, -54.6, .8), 0x603419); F.add(geo(new THREE.TorusGeometry(2.6, .6, 4, 4).rotateZ(Math.PI / 4).scale(1.2, 1, 1).translate(0, -52.5, at(0, -52.5) + .4)), pale, { gloss: .6, mat: 'brass' }); }
  return { F, hands: { skin, cuff: suit, trim: pale }, helmet: { H: M, c: [0, 0, 0], win: win - .4, zW: zW - .3 } };
}
export const PEOPLE = { reader, captain, sailor, keeper, swimmer, diver };

// ---- the parts of a look of your own. Skin, hair and eyes are left white and get their color in src/friend.js.
const wide = (pts, w) => pts.map(([x, y, k]) => [x * w, y, k]);
export function face(F, gender) { // the head on its own
  const M = E(0, 0, 0), her = gender === 'f', mod = her
    ? (p, r, c) => { if (r > 8) p.x *= .95; if (r === 14 || r === 15) p.y += .3; if (r >= 6 && r <= 9 && c < 2) { p.x *= .92; p.z -= c ? 0 : .35; } }
    : (p, r, c) => { p.x *= 1.03; if (r > 9 && r < 16) p.x *= 1.03; if (r === 14 || r === 15) p.y -= .25; if (r >= 6 && r <= 9 && c < 2) p.x *= 1.1; };
  return { M, her, ...head(F, { skin: later('skin'), lip: later('lip'), blush: later('blush'), iris: later('iris'), brow: tone(later('hair'), .82), M, mod, smile: .5, ...(her ? { browH: .82, lid: .15, browY: .1 } : { browH: 1.2, lid: .42 }) }) };
}
export const HAIR = Object.fromEntries(['bald', 'cropped', 'short', 'side', 'thin', 'bob', 'layers', 'long', 'pony', 'bun', 'curls', 'ringlets', 'afro'].map((k) => [k, (F, H) => style(F, H, k, later('hair'), { gloss: k === 'cropped' ? .03 : .1 })]));
HAIR.cap = (F, H) => { watchCap(F, H, 0xb23a24); style(F, H, 'under', later('hair')); }; // a watch cap, with short hair under it
export const BEARD = Object.fromEntries(['none', 'short', 'chin', 'full'].map((k) => [k, (F, H) => shave(F, H, k, later('hair'))]));
// Glasses, worn or pushed up on the head. How far down they sit there depends on the hair.
const frames = (F, M, c, { up, clear, low = 0, w = 1, h = .8, tilt = 0, n = 8, turn = .393, ...o }) => {
  const rest = mul(T(0, 13.0 - low, 4.9 - low * .6), E(-.72, 0, 0), T(0, -.8, -9.4)), m = up ? mul(M, rest) : M; Object.assign(o, { M: m, airy: true });
  for (const s of [-1, 1]) { F.add(geo(new THREE.TorusGeometry(2.9, .32, 4, n).rotateZ(turn).scale(w, h, 1).rotateZ(s * tilt).rotateY(s * .16).translate(s * 3.75, .55, 10.1)), c, o); const arm = [[s * 6.5, 1.3, 9.5], [s * 8.1, 1.4, 4], [s * 8.4, 1.0, up ? 0 : -1.4]]; F.add(limb(up ? arm.map((p, i) => (i ? clear(V(...p), rest) : p)) : arm, .28, 4), c, o); }
  F.add(limb([[-1, 1.0, 10.5], [1, 1.0, 10.5]], .3, 4), c, o); };
const GOLD = { h: .95, n: 6, turn: .52, gloss: .6, mat: 'brass' }, LOW = { bald: 1.9, cropped: 1.6, thin: 1.3, pony: 1, bun: 1, short: -.2, side: -1.5, long: -.9, bob: -.4, layers: .2, curls: -2.4, ringlets: 0, afro: -6.4, cap: -.6 };
export const GLASSES = { none() {}, dark(F, { M }) { frames(F, M, 0x23262d, { h: .76, w: 1.06, tilt: .1, gloss: .35 }); }, gold(F, { M }) { frames(F, M, 0xd6a040, GOLD); } };
export const up = (hair) => (F, H) => { // the arms lie along the hair, however thick it is
  const forms = (DO[hair] || DO.under)(H.near), free = ({ x, y, z }) => Math.min(H.near(x, y, z), ...forms.filter(({ lo, hi }) => [x, y, z].every((v, i) => v > lo[i] && v < hi[i])).map(({ f }) => f(x, y, z))) > .1, clear = (p, rest) => { const q = p.clone().applyMatrix4(rest), s = Math.sign(q.x); for (q.x = s * 12; Math.abs(q.x) > 6.4 && free(q);) q.x -= s * .1; return [q.x, p.y, p.z]; };
  frames(F, H.M, 0x1d1b1e, { up: true, clear, h: .8, low: LOW[hair], gloss: .35 }); };
export const EARS = {
  none() {},
  hoops(F, { M }) { for (const s of [-1, 1]) F.add(geo(new THREE.TorusGeometry(1.05, .24, 4, 8).rotateY(.5 * s).translate(s * 8.4, -4.2, .5)), 0xd2cdbb, { M, gloss: .6 }); },
  drops(F, { M }) { for (const s of [-1, 1]) F.add(geo(new THREE.OctahedronGeometry(.8).scale(.6, 1.9, .6).translate(s * 8.1, -4.6, .1)), 0xcfd3d6, { M, gloss: .6 }); },
};
export const TOP = {
  coat(F, w, d) { const [coat] = TOPS.coat, inner = 0xf2e9d8; F.add(band(-15.4, [7.4 * w, 7 * w], 5.6, -2.2, 10, 1.4), inner); F.add(collar(1.02 * w), tone(coat, 1.15)); const at = body(F, torso(w, d), coat), q = (p) => wide(p, w); F.add(patch(q([[-6.6, -19], [6.6, -19], [5, -27], [0, -37], [-5, -27]]), at, .1, 1), inner); for (const [y, x] of [[-24, 5.4], [-29, 3.4], [-33, 2.2]]) F.add(patch(q([[-x, y], [x, y], [x * .8, y - 2], [-x * .8, y - 2]]), at, .4, .7), 0x2c4a6e); lapels(F, at, q([[6.4, -19], [11.5, -21], [15, -27], [12, -28.6], [13, -31], [.2, -41], [.2, -37]]), tone(coat, 1.22)); for (const s of [-1, 1]) for (const y of [-43.5, -50.5, -57]) button(F, at, s * 6.4 * w, y, 0xdca842); },
  roll(F, w, d) { const [wool] = TOPS.roll; F.add(band(-14.4, 7.6 * w ** .5, 4.4, -2.2, 10, 1.4), wool); F.add(band(-18.2, [9.4 * w ** .5, 8.8 * w ** .5], 4, -2.4, 10, 2.2, .62), tone(wool, .95)); body(F, torso(w, d), wool); F.add(hoop(w * .98, d * .98, -58.5, -63, .7), tone(wool, .84)); },
  shirt(F, w, d) { const [white, navy] = TOPS.shirt, rows = [[-14.6, 3.8, 3.4, -2.6], [-18, 9.4, 6, -2.6], [-20.8, 16.4, 6.6, -2.2], [-24, 19.4, 7.4, -1.7], [-28, 20.4, 8.8, -1.1], [-32, 20.3, 9.7, -.8], [-36, 19.2, 10.4, -.4], [-40, 18, 11, 0], [-44, 17.2, 10.8, 0], [-48, 16.4, 10.4, 0], [-52, 15.9, 10.1, 0], [-56, 15.5, 9.8, 0], [-60, 14.8, 9.2, 0], [-64, 12, 7.2, 0], [-65.6, 5, 3, 0], [-65.7, .01, .01, 0]], at = body(F, torso(w, d, rows), (t) => (t[0] > 3 && t[0] < 13 && t[0] % 2 ? navy : white)); lapels(F, at, wide([[.1, -33], [6.2, -18.5], [14, -20.6], [13.8, -28.5], [2, -39], [.1, -37]], w), navy);
    const red = 0xbf3a22, z = 14.4 * d; F.add(band(-17.4, [8.4 * w ** .5, 7.8 * w ** .5], 4, -2.4, 10, 2), red); F.add(hull([[-2, -34.4, z], [2, -34.4, z], [-1.7, -38, z], [1.7, -38, z], [0, -36, z + 1.8], [0, -36, z - 3]]), red); for (const s of [-1, 1]) F.add(hull([[s * .3, -37, z], [s * 1.4, -36.6, z - .6], [s * 4.6, -45, z - 1], [s * 1.2, -46, z - .6], [s * 2.4, -42, z + 1]]), tone(red, .92)); },
  jacket(F, w, d) { const [coral, navy] = TOPS.jacket, cream = 0xf0e4cc, k = w / .84, q = (p) => wide(p, k); F.add(collar(.9 * k ** .7), tone(coral, 1.12)); F.add(band(-17, [6.4 * k ** .5, 6 * k ** .5], 3, -2.4, 9, 1), cream); const at = body(F, torso(w, d), coral); F.add(patch(q([[-4.6, -19], [4.6, -19], [3.6, -38], [3.6, -58.5], [-3.6, -58.5], [-3.6, -38]]), at, .1, 1), cream); lapels(F, at, q([[4.6, -19], [9.6, -21], [10.6, -28], [4, -39], [3.4, -36]]), tone(coral, 1.16)); for (const s of [-1, 1]) F.add(patch(q([[s * 6.6, -46], [s * 12, -45], [s * 11.6, -53], [s * 6.6, -54]]), at, .2, .8), tone(coral, .88)); F.add(hoop(w, d, -58.5, -62.5, .7), navy); },
  parka(F, w, d) { // an olive shell, open over a navy fleece
    const [olive, navy] = TOPS.parka, q = (p) => wide(p, w / 1.06); F.add(band(-15.2, [7, 6.7], 4.4, -2.4, 10, 1.4), 0x6d7076); { const at = body(F, torso(w, d), olive); F.add(patch(q([[-8, -18.6], [8, -18.6], [8.4, -30], [7, -58.5], [-7, -58.5], [-8.4, -30]]), at, .1, 1), navy); F.add(patch(q([[-3.4, -18.6], [3.4, -18.6], [.3, -31], [-.3, -31]]), at, .5, .7), 0x17181d); F.add(patch(q([[-.35, -31], [.35, -31], [.35, -58.5], [-.35, -58.5]]), at, .5, .6), tone(navy, .6)); F.add(patch(q([[2.2, -31], [5.2, -29], [5.8, -33.4], [3.6, -40.4], [2.0, -39]]), at, .5, .7), 0xd8434a);
    F.add(patch(q([[-3.4, -18.4], [-9.6, -18.8], [-8.4, -27], [-1.2, -34.5]]), at, .5, 1), tone(navy, 1.25)); F.add(patch(q([[3.4, -18.4], [9.6, -18.8], [8.4, -27], [1.2, -34.5]]), at, .5, 1), tone(navy, 1.25)); lapels(F, at, q([[8.2, -18.4], [13.6, -20.4], [15.6, -28], [9.6, -39], [8.2, -32]]), tone(olive, 1.2), .5);
    F.add(patch(q([[10.8, -34.4], [17, -33.4], [16.8, -39], [10.8, -39.4]]), at, .3, .8), 0x1d1e22); for (const s of [-1, 1]) F.add(patch(q([[s * 9.6, -51], [s * 14.6, -49], [s * 14.6, -50.2], [s * 9.6, -52.2]]), at, .25, .6), 0x1d1e22); }
  F.add(collar(1.15 * w), tone(olive, 1.1)); },
  knit(F, w, d) { // a patterned roll-neck, and a round pendant
    const [wool, , blue] = TOPS.knit, cream = 0xe6e6cf, q = (p) => wide(p, w / .9); F.add(band(-14.2, [7, 7], 5, -2.2, 12, 1.4), wool); F.add(band(-18.2, [8.8, 8.4], 3.6, -2.4, 12, 2.2, .62), tone(wool, .92));
  { const at = body(F, torso(w, d), wool), dia = (x, y, a, b, c, off = .25) => F.add(patch(q([[x, y + b], [x + a, y], [x, y - b], [x - a, y]]), at, off, .5), c, { jit: .02 }), arc = (x, y, k = .012) => y + x * x * k;
    for (let i = -7; i <= 7; i++) dia(i * 2, arc(i * 2, -28.4), .95, 1.15, cream); for (const i of [-2, -1, 0, 1, 2]) { const x = i * 5.6, y = arc(x, -36.4); dia(x, y, 2.5, 3.1, blue); dia(x, y, 1.6, 2, wool, .45); dia(x, y, .9, 1.15, cream, .65); } for (const i of [-2.5, -1.5, -.5, .5, 1.5, 2.5]) { const x = i * 5.6; if (Math.abs(x) < 13) { dia(x, arc(x, -31.7), .75, .9, blue); dia(x, arc(x, -41.4), .85, 1.05, cream); } } for (const i of [-2, -1, 0, 1, 2]) dia(i * 5.6, arc(i * 5.6, -43.6), .8, .95, blue);
    F.add(hoop(w * .99, d * .99, -58.5, -63, .7), tone(wool, .84)); const c = 0xd6dadd; for (const s of [-1, 1]) F.add(limb([[s * 7.4, -19.4, at(s * 7.4, -20) + .8], [s * 4.4, -22.6, at(s * 4.4, -22.6) + .5], [0, -26.0, at(0, -26) + .5]], .17, 4), c, { gloss: .5 }); F.add(geo(new THREE.CylinderGeometry(1.35, 1.35, .5, 10).rotateX(Math.PI / 2).translate(0, -27.2, at(0, -27) + 1.1)), c, { gloss: .6 }); F.add(geo(new THREE.CylinderGeometry(.9, .9, .5, 8).rotateX(Math.PI / 2).translate(0, -27.2, at(0, -27) + 1.15)), 0x3a4046); } },
  apron(F, w, d) { // a canvas apron with leather straps, over a brown shirt
    const tee = 0x5a4840, canvas = 0xb08a55, tan = 0xb8703c, steel = 0xc9c3b4, k = w / 1.12, q = (p) => wide(p, k); F.add(band(-16.6, [8.2, 7.8], 2.2, -2.4, 10, 1.4), tone(tee, .85)); { const at = body(F, torso(w, d), tee); F.add(patch(q([[-9.4, -29], [9.4, -29], [10.4, -34], [14.6, -43], [15.4, -58.5], [-15.4, -58.5], [-14.6, -43], [-10.4, -34]]), at, .35, 1.2), canvas); F.add(patch(q([[-9.2, -29.2], [9.2, -29.2], [9.3, -30], [-9.3, -30]]), at, .7, .6), tone(canvas, .8));
    for (const s of [-1, 1]) { F.add(patch(q([[s * 8, -19.6], [s * 11, -20.4], [s * 9.9, -30], [s * 7.1, -30]]), at, .75, 1), tan); F.add(limb([[s * 9.5 * k, -20.4, 5.2], [s * 9.8 * k, -18.2, 1], [s * 9.6 * k, -18.8, -5], [s * 8.8 * k, -23, -10.4]], [1.7, 1.7, 1.7, 1.7], 6, 0, .9), tan); for (const y of [-24.4, -26.6]) button(F, at, s * 8.9 * k, y, steel, {}, .7); F.add(geo(new THREE.TorusGeometry(1.35, .42, 4, 8).translate(s * 8.4 * k, -31.4, at(s * 8.4 * k, -31.4) + .5)), steel, { gloss: .5, mat: 'brass' }); }
    F.add(patch(q([[-5.4, -40.4], [4.6, -40.4], [4.6, -55], [-5.4, -55]]), at, .35, .8), tone(canvas, 1.14)); F.add(patch(q([[-5.4, -40.4], [4.6, -40.4], [4.6, -41.6], [-5.4, -41.6]]), at, .5, .6), tone(canvas, .82)); for (const x of [-4.7, 3.9]) button(F, at, x * k, -41, steel, {}, .6); for (const y of [-41.6, -45.6]) { F.add(patch(q([[6, y + 1], [11.4, y + 1], [11.4, y - 1], [6, y - 1]]), at, .4, .7), tan); for (const x of [6.9, 10.5]) button(F, at, x * k, y, steel, {}, .55); } } },
  olive(F, w, d) { // open at the neck
    const skin = later('skin'), green = 0x4c5a2e, steel = 0xd2cdbb, k = w / .92, q = (p) => wide(p, k); { const at = body(F, torso(w, d), green), V1 = [[-6.4, -18.4], [6.4, -18.4], [5.2, -22], [.5, -32], [-.5, -32], [-5.2, -22]]; F.add(patch(q(V1), at, .1, 1), skin); F.add(hull([[-5.8, -15.6, 2.6], [5.8, -15.6, 2.6], [-7.2, -19.4, 4.6], [7.2, -19.4, 4.6], [0, -20.4, 5.6], [0, -15, 3], [-6, -15.4, -4], [6, -15.4, -4]]), skin);
    lapels(F, at, q([[6.2, -17.8], [8.6, -19], [6.8, -24], [1.6, -33.4], [.3, -33.4], [.3, -31.6], [5, -22]]), tone(green, 1.25), .45); F.add(patch(q([[-1.5, -33], [1.5, -33], [1.5, -61], [-1.5, -61]]), at, .3, .7), tone(green, 1.18)); for (const y of [-36.4, -42.4, -48.4, -54.4]) button(F, at, 0, y, steel, {}, .75);
    for (const s of [-1, 1]) { F.add(patch(q([[s * 6, -34], [s * 12, -33], [s * 12, -35.4], [s * 9, -37], [s * 6, -36.2]]), at, .3, .8), tone(green, 1.2)); button(F, at, s * 9 * k, -35.6, steel, {}, .65); } } },
};
export const BUILD = { f: [WIDE.f, .92], m: [WIDE.m, 1.02] }; // how wide and how deep the chest is
