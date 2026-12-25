import * as THREE from 'three';
import { V, BR } from './places/kit.js';
import { sheet, turned } from './oldworld.js';
import { canvas, texture, rnd } from './paint.js';

// Stained-glass lamps in the old Tiffany manner, to a pattern of our own: poppies and leaves on honey glass, with a rim of sea green and amber beads. The glass is one picture (`glass`), three times round the shade.
// Like the other lamps in oldworld.js, these only draw the lamp: it needs a b.lamp() for its light.
const PI = Math.PI, BRONZE = 0x7d5a30, TIMES = 3, M = { mat: 'tiffany', ownUV: true };
// r: how wide the shade is at the rim, h: how tall. Its rim dips a little under each flower
function dome(p, y, r, h, shine) {
  const nu = 72, nv = 9, dip = (i) => .02 * r / .27 * Math.abs(Math.sin(i / nu * PI * TIMES * 3)), at = (i, j, k = 1) => { const a = i / nu * 2 * PI, t = j / nv, e = t * PI * .47, R = r * (.17 + .83 * Math.cos(e) ** .85) * k; return [Math.cos(a) * R, y + h * Math.sin(e) * k - dip(i) * (1 - t) ** 3, -Math.sin(a) * R]; };
  const wall = (k, out) => { const g = sheet(nu, nv, (i, j) => at(i, j, k), [-out, 0, 0]), uv = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) uv.push(i / nu * TIMES, .004 + .992 * j / nv); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  p(wall(1, 1), [0, 0, 0], 0xffffff, { ...M, emit: shine }); p(wall(.975, -1), [0, 0, 0], 0xffffff, { ...M, emit: shine * 1.25 });
  p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: nu }, (_, i) => V(...at(i, 0))), true), nu, .0032, 5, true), [0, 0, 0], BRONZE, BR);
  const top = at(0, nv), c = top[0]; turned(p, 0, top[1] - .006, 0, [[c + .004, 0], [c + .003, .008], [c * .7, .02], [.012, .028], [.008, .04], [.016, .052], [.012, .066], [0, .074]], BRONZE, BR, 20);
}
function bulbs(p, y, out, shine) { // two under the shade, each with a pull chain
  for (const s of [-1, 1]) { p(new THREE.SphereGeometry(.024, 14, 10).scale(1, 1.25, 1), [s * out, y, 0], 0xffe6b8, { emit: shine * 1.4 }); p(new THREE.CylinderGeometry(.013, .013, .034, 10), [s * out, y + .04, 0], BRONZE, BR); p(new THREE.CylinderGeometry(.0013, .0013, .13, 4), [s * (out + .022), y - .03, .012], BRONZE, BR); p(new THREE.SphereGeometry(.007, 8, 6), [s * (out + .022), y - .1, .012], BRONZE, BR); }
}
const ribs = (p, n, pts, r) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + .3; p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([q, y]) => V(Math.cos(a) * q, y, Math.sin(a) * q))), 12, r, 5), [0, 0, 0], BRONZE, BR); } };
// The standing one, 1.6 m tall. wired(f): puts in what glows, giving it how brightly (see lamps.js).
export const STANDING = { rim: 1.29, r: .27 }, TABLE = { rim: .33, r: .19 };
export function standing(p, wired) {
  turned(p, 0, 0, 0, [[.15, 0], [.156, .014], [.14, .03], [.085, .05], [.05, .08], [.034, .13]], BRONZE, BR, 28); ribs(p, 8, [[.146, .02], [.09, .056], [.05, .09], [.024, .2], [.014, .34]], .0075);
  turned(p, 0, .1, 0, [[.03, 0], [.018, .12], [.012, .28], [.0105, .7], [.013, .74], [.022, .76], [.013, .79], [.01, .84], [.01, 1.32], [0, 1.4]], BRONZE, BR, 14); wired((shine) => { bulbs(p, 1.33, .07, shine); dome(p, STANDING.rim, STANDING.r, .2, shine); });
}
// One for a table, half a metre tall.
export function table(p, wired) {
  turned(p, 0, 0, 0, [[.088, 0], [.093, .01], [.08, .022], [.045, .036], [.03, .055], [.042, .09], [.046, .115], [.034, .15], [.016, .18], [.011, .2], [.009, .4], [0, .46]], BRONZE, BR, 24); ribs(p, 9, [[.084, .018], [.046, .04], [.034, .06], [.045, .09], [.049, .115], [.036, .15], [.018, .185]], .0045);
  wired((shine) => { bulbs(p, .365, .05, shine); dome(p, TABLE.rim, TABLE.r, .145, shine); });
}

// ---- the glass: one third of the way round, which joins up with itself at the sides
export function glass() {
  const W = 1024, H = 768, [c, g] = canvas(W, H), LEAD = '#1b1510', pick = (l) => l[Math.floor(rnd() * l.length)];
  const piece = (path, color, lead = 6) => { // a bit of glass: streaky, lighter in the middle, with lead round it
    for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); g.beginPath(); path(); const q = g.getTransform(); g.fillStyle = color; g.fill(); g.save(); g.clip(); const [x0, y0, x1, y1] = piece.box; if (x1 + o > -40 && x0 + o < W + 40) for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * noise(i, x0, y0), y = y0 + (y1 - y0) * noise(i + 20, x0, y0), r = (x1 - x0 + y1 - y0) * (.1 + .16 * noise(i + 40, x0, y0)), s = g.createRadialGradient(x, y, 0, x, y, r), k = i % 3 ? '255,250,214' : '70,24,0'; s.addColorStop(0, `rgba(${k},${i % 3 ? .3 : .2})`); s.addColorStop(1, `rgba(${k},0)`); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); } g.restore(); g.setTransform(q); g.beginPath(); path(); g.strokeStyle = LEAD; g.lineWidth = lead; g.lineJoin = 'round'; g.stroke(); g.restore(); }
  };
  const noise = (i, x, y) => { const v = Math.sin(i * 12.9898 + x * .782 + y * .3719) * 43758.5453; return v - Math.floor(v); };
  const poly = (pts) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); piece.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; return () => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; };
  const smooth = (pts) => { poly(pts); const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return () => { g.moveTo(...m(pts[n - 1], pts[0])); pts.forEach((q, i) => g.quadraticCurveTo(...q, ...m(q, pts[(i + 1) % n]))); g.closePath(); }; };
  // honey glass in rows, paler towards the flowers. The leads between the rows lean a little, so they look cut by hand
  const rows = [0, 56, 122, 194, 272, 356, 446, 540, 640], cols = 14, sway = (i, j) => (i % cols) * W / cols + Math.floor(i / cols) * W + 15 * Math.sin((i % cols) * 2.3 + j * 1.7), HONEY = [['#b8611a', '#a85216'], ['#c9741e', '#bd681a'], ['#da8a26', '#ce7c20'], ['#e69c30', '#dc8f2a'], ['#ecad42', '#e5a038'], ['#e6b850', '#d8b04c'], ['#c9b45a', '#b3b058'], ['#9cb058', '#86a45a']];
  for (let j = 0; j < 8; j++) for (let i = 0; i < cols; i++) piece(poly([[sway(i, j), rows[j]], [sway(i + 1, j), rows[j]], [sway(i + 1, j + 1), rows[j + 1]], [sway(i, j + 1), rows[j + 1]]]), pick(HONEY[j]), 5);
  // leaves, then the poppies over them
  const leaf = (x, y, a, l, w) => { const at = (u, v) => [x + Math.cos(a) * u * l - Math.sin(a) * v * w, y + Math.sin(a) * u * l + Math.cos(a) * v * w]; piece(smooth([at(0, 0), at(.25, .62), at(.62, .5), at(1.04, 0), at(.5, 0), at(.2, 0)]), pick(['#2f7d3c', '#3f8f3e', '#27704a']), 5); piece(smooth([at(0, 0), at(.25, -.62), at(.62, -.5), at(1.04, 0), at(.5, 0), at(.2, 0)]), pick(['#5da548', '#4c9a50', '#79b04c']), 5); };
  const poppy = (x, y, r, turn, C) => { const n = 5; for (let i = 0; i < n; i++) { const a = turn + i / n * 2 * PI, q = (d, e) => [x + Math.cos(a + e) * r * d, y + Math.sin(a + e) * r * d]; piece(smooth([q(.1, 0), q(.55, -.62), q(1.02, -.56), q(1.0, -.16), q(1.12, .12), q(1.0, .56), q(.55, .62)]), C[i % 2], 6); piece(smooth([q(.12, 0), q(.42, -.42), q(.66, -.2), q(.7, .2), q(.42, .42)]), C[2], 4); }
    for (let i = 0; i < 6; i++) { const a = turn + .3 + i / 6 * 2 * PI, q = (d, e) => [x + Math.cos(a + e) * r * d, y + Math.sin(a + e) * r * d]; piece(poly([q(.13, -.5), q(.29, -.42), q(.29, .42), q(.13, .5)]), i % 2 ? '#f4c23c' : '#e59a22', 4); } piece(smooth(Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * PI / 4) * r * .16, y + Math.sin(i * PI / 4) * r * .16])), '#3d6b34', 4); };
  const RED = ['#d3341f', '#c0281c', '#ee6a2c'], ROSE = ['#e4572e', '#d6452a', '#f59a48'], BLUSH = ['#e98a7a', '#dd7468', '#f6bd9a'];
  for (const [x, y, a, l, w] of [[170, 520, -2.3, 190, 70], [170, 520, -.75, 180, 66], [512, 500, -2.0, 170, 66], [512, 520, -.5, 200, 70], [850, 520, -2.45, 180, 66], [850, 520, -.9, 190, 68], [340, 640, -1.6, 190, 62], [680, 640, -1.5, 180, 62], [1010, 640, -1.55, 170, 62], [330, 600, 2.6, 110, 60], [690, 600, .5, 110, 60]]) leaf(x, y, a, l, w);
  poppy(345, 395, 66, .7, BLUSH); poppy(1000, 385, 70, .2, BLUSH); poppy(675, 330, 58, 1.2, BLUSH); poppy(170, 540, 112, .2, RED); poppy(512, 535, 106, .9, ROSE); poppy(852, 540, 114, .5, RED);
  // the rim: sea green, then amber beads
  for (let i = 0; i < 18; i++) { const w = W / 18; piece(poly([[i * w, 648], [(i + 1) * w, 648], [(i + 1) * w, 700], [i * w, 700]]), pick(['#1f7f86', '#2a939a', '#186a78', '#3aa39c']), 6); piece(poly([[i * w, 700], [(i + 1) * w, 700], [(i + 1) * w, H], [i * w, H]]), '#8a4a16', 5); piece(smooth(Array.from({ length: 8 }, (_, k) => [(i + .5) * w + Math.cos(k * PI / 4) * w * .42, 734 + Math.sin(k * PI / 4) * 30])), '#f2a93a', 4); }
  return texture(c, true);
}

// ---- the light they throw: warm underneath and out of the top, with a little of the glass's own colours round the shade. put(x, y, z, colour, power, options)
const round = (x, y, z, r, k, put) => [0xffa53a, 0x5fc27a, 0xff5a38].forEach((c, i) => { const a = i * 2.094 + .5; put(x + Math.cos(a) * r, y, z + Math.sin(a) * r, c, k, { spread: .08 }); });
export function standingLight(x, z, put) { put(x, STANDING.rim - .03, z, 0xffc98a, .9, { spread: .12 }); put(x, 1.68, z, 0xffc07a, .35, { spread: .12 }); round(x, STANDING.rim + .1, z, STANDING.r + .07, .1, put); }
export function tableLight(x, y, z, put) { put(x, y + TABLE.rim - .03, z, 0xffc98a, .45, { spread: .08 }); put(x, y + .58, z, 0xffc07a, .16, { spread: .1 }); round(x, y + TABLE.rim + .08, z, TABLE.r + .06, .06, put); }
