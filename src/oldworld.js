import * as THREE from 'three';
import { K, V, W, G, BR } from './places/kit.js';

// The office furniture: an old-world gentleman's office in buttoned leather, brass studs and mahogany. Our own designs, each built in metres
// round its own middle, front towards +z. `p` is the function that puts a shape into the room (see `kit` in places/kit.js).
// The shapes stay light on purpose: a stud is six triangles, and the folds in the leather are shaded by the bake.
export const HIDE = 0x57301d, SEAT = 0x633620, PLUM = 0x44241a, GREEN = 0x1d4031, WOOD = 0x57291a, DEEP = 0x40200f;
const LEATHER = { mat: 'hide' }, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v));
const round = (d, r) => { const t = 1 - clamp(d / r); return Math.sqrt(1 - t * t); }; // 0 at an edge, 1 a distance r in from it: how a padded edge turns

// ---- shapes
// A sheet of (nu + 1) by (nv + 1) points. at(i, j) gives x, y, z and how dark the leather is there. `out` is roughly which way its middle faces.
export function sheet(nu, nv, at, out, across) {
  const pos = [], tone = [], idx = [], n = nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, y, z, t = 1] = at(i, j); pos.push(x, y, z); tone.push(t); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * n + j, b = a + n; if (across?.(i, j)) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, b, b + 1, a, b + 1, a + 1); }
  return finish(pos, tone, idx, out && [(nu >> 1) * n + (nv >> 1), out]);
}
function finish(pos, tone, idx, facing) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1)); g.setIndex(idx); g.computeVertexNormals();
  if (facing) { const [k, d] = facing, N = g.attributes.normal; if (N.getX(k) * d[0] + N.getY(k) * d[1] + N.getZ(k) * d[2] < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } }
  return g;
}
// Diamond buttoning, counted in steps: a diamond is 2n steps wide and 2n high, so its folds run along the edges of the triangles.
const diamonds = (n) => ({
  puff(i, j) { const a = (i + j) / (2 * n), b = (i - j) / (2 * n), d = Math.hypot(a - Math.round(a), b - Math.round(b)); return .72 * Math.sqrt(Math.abs(Math.sin(PI * a) * Math.sin(PI * b))) + .28 * (1 - Math.exp(-((d / .2) ** 2))); },
  button: (i, j) => i % n === 0 && j % n === 0 && (i / n + j / n) % 2 === 0, across: (i, j) => (i + j + 1) % (2 * n) === 0 || ((i - j) % (2 * n) !== 0 && ((Math.floor((i + j) / (2 * n)) + Math.floor((i - j) / (2 * n))) % 2 !== 0)),
});
const shade = (h) => .42 + .7 * h; // folds are darker than the tops, where the leather is rubbed

// Brass studs, all in one shape: [x, y, z, nx, ny, nz, radius]. sides: 6 for a nail, more for a button.
export function studs(list, sides = 6, tall = .62) {
  const pos = [], nor = [], idx = [], N = V(), T = V(), U = V(), q = V();
  for (const [x, y, z, nx, ny, nz, r] of list) {
    N.set(nx, ny, nz).normalize(); T.set(0, 1, 0); if (Math.abs(N.y) > .9) T.set(1, 0, 0); U.crossVectors(N, T).normalize(); T.crossVectors(U, N); const s = pos.length / 3, rings = sides > 6 ? [[1, 0, .35], [.72, .7, 1]] : [[1, 0, .5]];
    for (const [w, h, up] of rings) for (let k = 0; k < sides; k++) { const a = k / sides * 2 * PI; q.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(T, Math.sin(a)); pos.push(x + q.x * r * w + N.x * h * tall * r, y + q.y * r * w + N.y * h * tall * r, z + q.z * r * w + N.z * h * tall * r); q.addScaledVector(N, up).normalize(); nor.push(q.x, q.y, q.z); }
    pos.push(x + N.x * r * tall, y + N.y * r * tall, z + N.z * r * tall); nor.push(N.x, N.y, N.z); const top = s + sides * rings.length;
    for (let m = 0; m < rings.length; m++) for (let k = 0; k < sides; k++) { const a = s + m * sides + k, b = s + m * sides + (k + 1) % sides; if (m === rings.length - 1) idx.push(b, a, top); else idx.push(b, a, a + sides, b + sides, b, a + sides); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// Points an even step apart along a line of points.
function paced(line, step) { const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + Math.hypot(...line[i].map((v, k) => v - line[i - 1][k]))); const all = L.at(-1), n = Math.max(1, Math.round(all / step)), out = []; let k = 1; for (let i = 0; i <= n; i++) { const d = all * i / n; while (k < line.length - 1 && L[k] < d) k++; const t = (d - L[k - 1]) / (L[k] - L[k - 1] || 1); out.push(line[k].map((v, m) => lerp(line[k - 1][m], v, t))); } return out; }

// A stuffed cushion, bottom at y 0. lift(i, j) raises its top and shades it: [height, tone].
function cushion(w, h, d, r, nx, nz, lift = () => [0, 1], across) {
  const pos = [], tone = [], idx = [], iw = w / 2 - r, id = d / 2 - r, at = (i, j) => i * (nz + 1) + j, rim = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const [y, t] = lift(i, j); pos.push(lerp(-iw, iw, i / nx), h + y, lerp(-id, id, j / nz)); tone.push(t); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = at(i, j), b = at(i + 1, j); if (across?.(i, j)) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b + 1, b, a, a + 1, b + 1); }
  const corner = (i, j, a) => { for (let k = 0; k <= 3; k++) rim.push([at(i, j), a + k * PI / 6]); }; // once round, seen from above
  for (let j = 1; j < nz; j++) rim.push([at(nx, nz - j), 0]); corner(nx, 0, 0); for (let i = 1; i < nx; i++) rim.push([at(nx - i, 0), PI / 2]); corner(0, 0, PI / 2); for (let j = 1; j < nz; j++) rim.push([at(0, j), PI]); corner(0, nz, PI); for (let i = 1; i < nx; i++) rim.push([at(i, nz), PI * 1.5]); corner(nx, nz, PI * 1.5);
  const n = rim.length, ring = [...(r > .025 ? [[.5, .866, 0], [.866, .5, 0]] : r > .01 ? [[.7, .7, 0]] : []), [1, 0, 0], ...(h > .1 ? [[1, 0, .5]] : []), [1, 0, 1], [.4, -.8, 1]], f = Math.min(r, h * .45), low = Math.min(.012, r); let was = rim.map(([k]) => k);
  for (const [o, u, v] of ring) { const s = pos.length / 3; for (const [k, a] of rim) { const y0 = pos[k * 3 + 1] - h, y = u >= 0 && v === 0 ? h - f + f * u + y0 * u : u === 0 ? lerp(h - f, low, v) : low + low * u, rr = u < 0 ? r - low * (1 - o) : r * o; pos.push(pos[k * 3] + Math.cos(a) * rr, y, pos[k * 3 + 2] - Math.sin(a) * rr); tone.push(1); } for (let i = 0; i < n; i++) { const m = (i + 1) % n; idx.push(was[i], s + i, s + m, was[i], s + m, was[m]); } was = rim.map((_, i) => s + i); }
  return finish(pos, tone, idx, [at(nx >> 1, nz >> 1), [0, 1, 0]]);
}
// Where studs go round the foot of a cushion or a box: w by d, at height y.
const roundabout = (w, d, y, step, r) => { const out = []; for (const [n, f] of [[w, (t) => [t, d / 2, 0, 1]], [w, (t) => [t, -d / 2, 0, -1]], [d, (t) => [w / 2, t, 1, 0]], [d, (t) => [-w / 2, t, -1, 0]]]) for (const [t] of paced([[-n / 2 + .02], [n / 2 - .02]], step)) { const [x, z, nx, nz] = f(t); out.push([x, y, z, nx, 0, nz, r]); } return out; };
// A buttoned top for a cushion: how high it is at each step, and where the buttons go.
function buttoned(w, h, d, r, a, c, n, deep, crown = 0) { // a and c: how many diamonds across and deep
  const Q = diamonds(n), nx = a * 2 * n, nz = c * 2 * n, at = (i, j) => { const edge = Math.min(i, nx - i, j, nz - j) / n, e = clamp(edge), q = Q.puff(i - nx / 2, j - nz / 2); return [e * deep * (q - .35) + crown * (1 - (2 * i / nx - 1) ** 2) * (1 - (2 * j / nz - 1) ** 2), lerp(1, shade(q), e)]; }, list = [];
  for (let i = n; i < nx; i += n) for (let j = n; j < nz; j += n) if (Q.button(i - nx / 2, j - nz / 2)) list.push([lerp(r - w / 2, w / 2 - r, i / nx), h + at(i, j)[0] + .001, lerp(r - d / 2, d / 2 - r, j / nz), 0, 1, 0]);
  return { geo: cushion(w, h, d, r, nx, nz, at, (i, j) => Q.across(i - nx / 2, j - nz / 2)), list };
}

// A short carved leg, fluted, with a brass shoe. It kicks out a little towards (kx, kz).
function claw(p, x, z, h, r, kx, kz) {
  const n = 20, leg = [[.24, .5], [.36, .46], [.55, .62], [.78, .98], [.92, 1.04], [1, .92]], out = (y) => .3 * r * (1 - y) ** 2;
  const g = sheet(n, leg.length - 1, (i, j) => { const [y, w] = leg[j], a = i / n * 2 * PI, f = i % 2 ? .86 : 1.05, k = r * w * (j ? f : 1); return [Math.cos(a) * k + kx * out(y), y * h, Math.sin(a) * k + kz * out(y), i % 2 ? .6 : 1.1]; }, [-1, 0, 0]); p(g, [x, 0, z], DEEP, { mat: 'gloss' });
  p(new THREE.LatheGeometry([[0, 0], [.5, 0], [.56, .05], [.5, .24], [.52, .27], [.4, .28]].map(([w, y]) => new THREE.Vector2(w * r, y * h)), 12), [x + kx * out(.1), 0, z + kz * out(.1)], K.brass, BR);
}
// Turned on a lathe, like a table leg or a post. turns: [radius, height].
export const turned = (p, x, y, z, turns, color = WOOD, o = G, n = 12) => p(new THREE.LatheGeometry(turns.map(([r, h]) => new THREE.Vector2(r, h)), n), [x, y, z], color, o);
export const LEG = (h, r) => [[.62, 0], [.62, .03], [.45, .06], [.5, .12], [.72, .5], [.88, .68], [.6, .72], [.95, .76], [.95, .79], [.62, .82], [1, .86], [1, 1]].map(([w, y]) => [w * r, y * h]);

// ---- the reading chair, and with E above 0 a couch to match: E is how much further out each side is
export const settee = (p) => readingChair(p, .54);
export function readingChair(p, E = 0) {
  const LEVEL = 1.115, nails = [], buttons = [], leather = (g, c = HIDE) => p(g, [0, 0, 0], c, LEATHER); // LEVEL: how high the back and the wings both are
  // the back: buttoned, level along the top, over it and down behind. Its roll is about 7 cm high, and ends level with the wings
  { const n = 4, Q = diamonds(n), nu = 40 + 16 * Math.round(E / .135), T = 32, P = 4, A = 6, B = 4, r = .045, wide = (y) => E + .285 + .075 * clamp((y - .5) / .55);
    const point = (i, k) => { const c = i - nu / 2, u = c / (nu / 2), up = LEVEL - .07, pleat = Math.sqrt(Math.abs(Math.sin(PI * c / (2 * n)))), v = Math.min(1, k / (T + P)), y = lerp(.44, up, v), x = u * wide(y), z = lerp(-.19, -.3, v) + .035 * u * u;
      const h = k <= T ? Q.puff(c, k) : lerp(Q.puff(c, T), pleat, clamp((k - T) / 2)), D = .034 * h; if (k <= T + P) return [x, y + D * .17, z + D * .98, shade(h)];
      if (k <= T + P + A) { const q = (k - T - P) / A, a = q * PI, R = r + .034 * lerp(h, .5, q); return [x, up + Math.sin(a) * R, z - r + Math.cos(a) * R, lerp(shade(h), 1, q)]; }
      const q = (k - T - P - A) / B; return [lerp(x, u * (.4 + E), q), lerp(up, .165, q), lerp(z - 2 * r - .017, -.42, Math.sqrt(q)), 1]; };
    leather(sheet(nu, T + P + A + B, point, [0, 0, 1], (i, j) => j < T && Q.across(i - nu / 2, j))); for (let i = n; i < nu; i += n) for (let k = n; k <= T; k += n) if (Q.button(i - nu / 2, k)) { const [x, y, z] = point(i, k); buttons.push([x, y, z + .002, 0, .17, 1, .0115]); } }

  // the wings
  for (const s of [-1, 1]) { const n0 = nails.length, leather = (g, c = HIDE) => p(g, [s * E, 0, 0], c, LEATHER);
    const mid = (y) => .315 + .085 * (y - .55) / .55, front = (y) => -.035 + .06 * (y - .5) / .6, top = (z, y = 1.1) => { const d = front(y) - z, R = .11; return LEVEL - (d < R ? R - Math.sqrt(Math.max(0, R * R - (R - d) ** 2)) : 0); }, fat = (y, z) => .043 * round(front(y) - z, .045) * round(top(z) - y, .045) * round(z + .425, .03);
    const zs = [.39, .3, .2, .11, .06, .036, .018, .006, 0], ys = [0, .15, .3, .44, .56, .68, .79, .88, .93, .965, .988, 1], m = zs.length;
    leather(sheet(2 * m - 2, ys.length - 1, (i, j) => { const inner = i < m, d = zs[inner ? i : 2 * m - 2 - i]; let y = .5, z = 0; for (let k = 0; k < 3; k++) { z = front(y) - d * (d > .38 ? (front(y) + .425) / .39 : 1); y = lerp(.5, top(z), ys[j]); } return [s * (mid(y) + (inner ? -1 : 1) * fat(y, z)), y, z]; }, [0, 0, 1]));
    const line = [], e = .017; for (let y = .69; y < 1.0; y += .02) line.push([y, front(y) - e]); for (let a = 0; a <= PI / 2; a += .1) line.push([LEVEL - .11 + Math.sin(a) * (.11 - e), front(1.1) - .11 + Math.cos(a) * (.11 - e)]); line.push([LEVEL - e, -.36]);
    for (const [y, z] of paced(line, .0205)) for (const side of [-1, 1]) { const q = .002, ty = (fat(y + q, z) - fat(y - q, z)) / (2 * q), tz = (fat(y, z + q) - fat(y, z - q)) / (2 * q); nails.push([s * (mid(y) + side * fat(y, z)), y, z, s * side, -ty - side * .155, -tz, .0062]); }
    for (let i = n0; i < nails.length; i++) nails[i][0] += s * E;
  }

  // the arms: buttoned inside and over the top, rolled under, and plain down the side
  for (const s of [-1, 1]) { const n0 = nails.length, b0 = buttons.length, leather = (g, c = HIDE) => p(g, [s * E, 0, 0], c, LEATHER);
    const n = 3, Q = diamonds(n), cx = .355, cy = .6, R = .088, J = 18, line = [[.272, .165, -1, 0], [.271, .3, -1, 0]], step = (.16 + R * PI * 150 / 180) / J; // the outline seen from the front, from the seat over the top to the floor: x, y and which way it faces
    for (let j = 0; j <= J; j++) { const l = j * step; if (l < .16) line.push([cx - R, .44 + l, -1, 0, j]); else { const a = PI - (l - .16) / R; line.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R, Math.cos(a), Math.sin(a), j]); } } for (const a of [10, -12, -34, -55, -74]) { const t = a * PI / 180; line.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R, Math.cos(t), Math.sin(t)]); } line.push([.396, .492, 1, -.3], [.4, .46, 1, 0], [.4, .36, 1, 0], [.4, .26, 1, 0], [.4, .165, 1, 0]);
    const zs = [[-.42], [-.33]]; for (let i = 0; i <= 24; i++) zs.push([-.24 + i * .56 / 24, 0, i]); for (const a of [0, .5, 1, PI / 2]) zs.push([.337 + .03 * Math.sin(a), .03 * (1 - Math.cos(a))]);
    leather(sheet(zs.length - 1, line.length - 1, (i, j) => { const [z, inset = 0, c] = zs[i], [x, y, nx, ny, k] = line[j], quilt = k !== undefined, e = quilt && c !== undefined ? clamp((24 - c) / 3) * clamp((J - k) / 3) : 0, h = quilt && c !== undefined ? Q.puff(c, k) : 0, d = (quilt ? .026 * lerp(.45, h, e) : 0) - inset; return [s * (x + nx * d), y + ny * d, z, lerp(1, shade(h), e)]; }, [0, 1, 0], (i, j) => { const k = j - 2, c = i - 2; return Q.across(c, k); }));
    leather(sheet(24, 5, (i, j) => { const a = i / 24 * 2 * PI, q = j / 4; if (j === 5) return [s * (cx + Math.cos(a) * .088), cy + Math.sin(a) * .088, .335]; return [s * (cx + Math.cos(a) * .084 * q), cy + Math.sin(a) * .084 * q, .362 + .012 * (1 - q * q)]; }, [0, 0, 1]), PLUM);
    leather(sheet(4, 9, (i, j) => { const u = i / 2 - 1; return [s * (.336 + u * .052), lerp(.165, .575, j / 9), .361 + .005 * (1 - u * u)]; }, [0, 0, 1]), PLUM);
    // studs up the inside, round and into the middle of the scroll; up the outside; and a line of bigger ones between
    const curl = []; for (let y = .185; y < .6; y += .02) curl.push([.296, y]); for (let a = PI; a > -2.1 * PI; a -= .12) { const t = (PI - a) / (3.1 * PI), q = lerp(.06, .024, t); curl.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    for (const [x, y] of paced(curl, .0185)) nails.push([s * x, y, .366 + .008 * clamp(1 - Math.hypot(x - cx, y - cy) / .084), 0, 0, 1, .0058]); for (const [, y] of paced([[0, .185], [0, .525]], .0185)) nails.push([s * .378, y, .363, 0, 0, 1, .0058]); for (const [, y] of paced([[0, .19], [0, .5]], .031)) buttons.push([s * .337, y, .366, 0, 0, 1, .0085]);
    buttons.push([s * cx, cy, .374, 0, 0, 1, .014]); for (const [z] of paced([[-.4], [.345]], .0205)) nails.push([s * .4005, .192, z, s, 0, 0, .0062]);
    for (let i = n0; i < nails.length; i++) nails[i][0] += s * E; for (let i = b0; i < buttons.length; i++) buttons[i][0] += s * E;
  }

  // the seat cushion, piped round its top edge
  for (const x0 of E ? [-1, 0, 1].map((k) => k * (.545 + 2 * E) / 3) : [0]) { const w = E ? (.545 + 2 * E) / 3 - .006 : .535, d = .585, h = .15, y = .335, z = .0725; p(cushion(w, h, d, .028, 10, 10, (i, j) => { const u = i / 5 - 1, v = j / 5 - 1; return [.02 * (1 - u * u) * (1 - v * v), 1 + .12 * (1 - Math.hypot(u, v) * .7)]; }), [x0, y, z], SEAT, LEATHER);
    const pipe = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, PI * 1.5]]) for (const a of [0, PI / 4, PI / 2]) pipe.push(V(sx * (w / 2 - .028) + Math.cos(a0 + a) * .026, 0, sz * (d / 2 - .028) + Math.sin(a0 + a) * .026)); for (const yy of [y + h - .017, y + .012]) p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipe, true, 'catmullrom', .1), 44, .005, 5, true), [x0, yy, z], PLUM, LEATHER); }
  // the rail under it, with a row of buttons and a brass knob
  { const H = .2755 + E, spots = E ? Array.from({ length: 2 * Math.floor(H / .0725) }, (_, i, n = Math.floor(H / .0725)) => (i - n + .5) * .0725) : [-.215, -.145, -.0725, .0725, .145, .215], y0 = .165, y1 = .34, at = (x, y) => { let z = .345 + .014 * Math.sqrt(1 - Math.min(1, Math.abs((y - y0) / (y1 - y0) * 2 - 1)) ** 4), t = 1; for (const q of spots) { const f = Math.exp(-(((x - q) / .017) ** 2 + ((y - .236) / .02) ** 2)); z -= .013 * f; t -= .4 * f; } return [x, y, z, t]; };
    leather(sheet(38 + Math.round(E * 138), 12, (i, j) => at(lerp(-H, H, i / (38 + Math.round(E * 138))), lerp(y0, y1, j / 12)), [0, 0, 1])); for (const q of spots) buttons.push([...at(q, .236).slice(0, 3), 0, 0, 1, .008]); for (const y of [.186, .292, .312]) for (const [x] of paced([[.0135 - H], [H - .0135]], .0187)) nails.push([x, y, at(x, y)[2], 0, 0, 1, .0058]); p(new THREE.SphereGeometry(.021, 16, 10), [0, .236, .372], K.brass, BR); buttons.push([0, .236, .358, 0, 0, 1, .026]); }
  p(studs(nails), [0, 0, 0], K.brass, BR); p(studs(buttons, 9, .7), [0, 0, 0], K.brass, BR);
  slab(p, .834 + 2 * E, .022, .812, .154, -.0245); for (const sx of [-1, 1]) for (const [z, kz] of [[.31, 1], [-.355, -1]]) claw(p, sx * (.345 + E), z, .145, .06, sx, kz); if (E) for (const [z, kz] of [[.31, 1], [-.355, -1]]) claw(p, 0, z, .145, .06, 0, kz);
}
// a thin brass band all round, with a board inside it
function slab(p, w, h, d, y, z = 0) { p(cushion(w, h, d, .006, Math.round(w / .1), Math.round(d / .1)), [0, y - h / 2, z], K.brass, BR); }

// ---- its footstool: 40 cm high, where your heels land
export function footstool(p) {
  const w = .58, d = .44, r = .05, top = buttoned(w, .135, d, r, 4, 3, 3, .024, .008); p(top.geo, [0, .262, 0], HIDE, LEATHER); p(studs(top.list.map((q) => [...q, .0105]), 9, .7), [0, .262, 0], K.brass, BR);
  p(cushion(w - .03, .115, d - .03, .012, 6, 5), [0, .155, 0], PLUM, LEATHER); p(studs([.183, .246].flatMap((y) => roundabout(w - .03, d - .03, y, .02, .006))), [0, 0, 0], K.brass, BR);
  slab(p, w - .005, .02, d - .005, .15); for (const i of [-1, 1]) for (const j of [-1, 1]) claw(p, i * .225, j * .155, .142, .05, i, j);
}

// ---- the desk chair: a captain's chair, buttoned round the inside, on a mahogany swivel. Its seat is 52 cm high.
export function captainsChair(p) {
  const n = 3, Q = diamonds(n), nu = 48, T = 12, A = 5, B = 4, SWEEP = 1.98, y0 = .47, lip = .036, nails = [], buttons = [], C = nu / 2, crest = (u) => lerp(.7, .86, .5 + .5 * Math.cos(PI * Math.min(1, Math.abs(u) * 1.05))); // u: -1 is the end of one arm, 0 the middle of the back, 1 the other arm
  const place = (u, r, y) => { const a = u * SWEEP, e = Math.max(0, Math.abs(a) - PI / 2); return [Math.sin(a) * (.272 + r) - (e ? Math.sign(a) * .02 * e : 0), y, -Math.cos(a) * (.262 + r) + .02 + e * .06]; };
  const point = (i, k) => { const u0 = (i - C) / C, u = Math.sign(u0) * (Math.abs(u0) > .875 ? lerp(.875, 1, [0, .5, .8, .93, .985, 1, 1][Math.round((Math.abs(u0) - .875) * C)] ?? 1) : Math.abs(u0)), fat = round((1 - Math.abs(u)) * .52, .035), top = crest(u), up = top - lip, h = Q.puff(i - C, k), soft = clamp((C - Math.abs(i - C)) / 4), D = .024 * lerp(.4, k <= T ? h : lerp(Math.sqrt(Math.abs(Math.sin(PI * (i - C) / (2 * n)))), .5, clamp((k - T) / A)), soft);
    if (k <= T) return [...place(u, -(.026 + D) * fat, lerp(y0, up, k / T)), lerp(1, shade(h), soft)]; if (k <= T + A) { const a = (k - T) / A * PI, R = lip + D * .5; return [...place(u, -Math.cos(a) * R * fat, up + Math.sin(a) * R * (.35 + .65 * fat)), 1]; } const q = (k - T - A) / B; return [...place(u, lerp(lip + .006, .022, clamp(q * 3)) * fat, lerp(up, .425, q)), .95]; };
  p(sheet(nu, T + A + B, point, [0, 0, 1], (i, j) => j < T && Q.across(i - C, j)), [0, 0, 0], HIDE, LEATHER); for (let i = 2 * n; i <= nu - 2 * n; i += n) for (let k = n; k < T; k += n) if (Q.button(i - C, k)) { const [x, y, z] = point(i, k), a = (i - C) / C * SWEEP; buttons.push([x, y, z, -Math.sin(a), 0, Math.cos(a), .0095]); }
  { const line = []; for (let i = 3; i <= nu - 3; i++) { const u = (i - C) / C, up = crest(u) - lip; line.push([...place(u, .0425 - .06 * .055 / (up - .425), up - .055), u * SWEEP]); } for (const row of [line, line.map(([, , , a]) => [...place(a / SWEEP, .0225, .445), a])]) for (const [x, y, z, a] of paced(row, .021)) nails.push([x, y, z, Math.sin(a), 0, -Math.cos(a), .006]); }
  // the seat is square in front and rounded behind, to sit inside the back
  const bow = (x, z, w, d) => { if (z > 0) return [x, z]; const u = 2 * x / w, v = 2 * z / d; return [x * Math.sqrt(1 - v * v / 2), z * Math.sqrt(1 - Math.min(1, u * u) / 2)]; }, bowed = (g, w, d) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const [x, z] = bow(P.getX(i), P.getZ(i), w, d); P.setX(i, x); P.setZ(i, z); } g.computeVertexNormals(); return g; };
  const seat = buttoned(.5, .085, .49, .04, 4, 4, 3, .012, .012); p(bowed(seat.geo, .5, .49), [0, .433, .03], SEAT, LEATHER); p(studs(seat.list.map(([x, y, z, ...q]) => { const [a, c] = bow(x, z, .5, .49); return [a, y, c, ...q, .008]; }), 9, .7), [0, .433, .03], K.brass, BR); p(bowed(cushion(.54, .045, .51, .02, 8, 8), .54, .51), [0, .392, .02], WOOD, G);
  p(studs([...nails, ...roundabout(.54, .51, .414, .024, .006).filter((q) => q[5] > 0).map((q) => [q[0], q[1], q[2] + .02, ...q.slice(3)])]), [0, 0, 0], K.brass, BR); p(studs(buttons, 9, .7), [0, 0, 0], K.brass, BR);
  turned(p, 0, .11, 0, [[.045, 0], [.05, .02], [.034, .05], [.03, .1], [.05, .15], [.038, .17], [.03, .2], [.07, .27], [.07, .285]], DEEP, G, 14); p(new THREE.TorusGeometry(.046, .009, 7, 18).rotateX(PI / 2), [0, .265, 0], K.brass, BR);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3, s = Math.sin(a), c = Math.cos(a), at = (r, y) => V(s * r, y, c * r); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(.02, .16), at(.1, .165), at(.18, .115), at(.25, .062), at(.285, .068)]), 10, .019, 7), [0, 0, 0], DEEP, G); p(new THREE.SphereGeometry(.024, 10, 8), [s * .283, .072, c * .283], K.brass, BR); p(new THREE.CylinderGeometry(.024, .024, .022, 12).rotateZ(PI / 2).rotateY(a), [s * .283, .024, c * .283], K.brass, BR); }
}

// ---- the piano bench, 52 cm high. w: how wide, for one or for two
export function bench(p, w = .62) {
  const d = .34, e = w / 2 - .045, top = buttoned(w, .085, d, .04, Math.round(w / .124), 2, 3, .016, .008); p(top.geo, [0, .427, 0], HIDE, LEATHER); p(studs(top.list.map((q) => [...q, .009]), 9, .7), [0, .427, 0], K.brass, BR); p(studs(roundabout(w, d, .442, .021, .006)), [0, 0, 0], K.brass, BR);
  p(cushion(w - .01, .055, d - .01, .008, 6, 4), [0, .372, 0], WOOD, G); for (const i of w > 1 ? [-1, 0, 1] : [-1, 1]) { for (const j of [-1, 1]) turned(p, i * e, 0, j * .125, LEG(.375, .026)); p(new THREE.CylinderGeometry(.009, .009, .25, 8).rotateX(PI / 2), [i * e, .1, 0], WOOD, G); }
}

// ---- the lobby's coffee table, 38 cm high: a round top laid with green leather, on a turned column and three carved feet
export function lowTable(p, r = .46) {
  p(new THREE.CylinderGeometry(r, r - .012, .034, 56, 1), [0, .363, 0], WOOD, G); p(new THREE.TorusGeometry(r, .0075, 6, 60).rotateX(PI / 2), [0, .364, 0], K.brass, BR); p(new THREE.CylinderGeometry(r - .03, r - .07, .03, 44, 1), [0, .331, 0], DEEP, G);
  p(new THREE.RingGeometry(.02, r - .045, 56, 9).rotateX(-PI / 2), [0, .3812, 0], GREEN, LEATHER); for (const [a, b] of [[r - .05, r - .045], [r - .064, r - .062]]) p(new THREE.RingGeometry(a, b, 60, 1).rotateX(-PI / 2), [0, .382, 0], K.brass, BR);
  p(studs(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 2 * PI; return [Math.sin(a) * (r - .034), .331, Math.cos(a) * (r - .034), Math.sin(a), 0, Math.cos(a), .0062]; })), [0, 0, 0], K.brass, BR);
  turned(p, 0, .07, 0, [[.03, 0], [.075, .02], [.09, .05], [.06, .085], [.05, .1], [.085, .14], [.095, .175], [.06, .21], [.065, .225], [.13, .25]], WOOD, G, 22); p(new THREE.TorusGeometry(.056, .008, 7, 26).rotateX(PI / 2), [0, .168, 0], K.brass, BR);
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + PI / 6, at = (d, y) => V(Math.sin(a) * d, y, Math.cos(a) * d); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(.03, .15), at(.13, .15), at(.22, .085), at(.29, .04), at(.33, .045)]), 14, .024, 8), [0, 0, 0], DEEP, G); p(new THREE.SphereGeometry(.03, 12, 9), at(.33, .03).toArray(), K.brass, BR); }
}

// ---- cabinet work
// A raised panel: the middle stands out, with a sloping edge all round.
export function panel(p, x, y, z, w, h, color = 0x6d3822, { edge = .022, up = .011, r = [0, 0, 0] } = {}) {
  const pos = [], idx = [], X = [-w / 2, -w / 2 + edge, w / 2 - edge, w / 2], Y = [-h / 2, -h / 2 + edge, h / 2 - edge, h / 2], quad = (...q) => { const s = pos.length / 3; for (const c of q) pos.push(...c); idx.push(s, s + 1, s + 2, s, s + 2, s + 3); };
  quad([X[0], Y[0], 0], [X[3], Y[0], 0], [X[2], Y[1], up], [X[1], Y[1], up]); quad([X[3], Y[0], 0], [X[3], Y[3], 0], [X[2], Y[2], up], [X[2], Y[1], up]); quad([X[3], Y[3], 0], [X[0], Y[3], 0], [X[1], Y[2], up], [X[2], Y[2], up]); quad([X[0], Y[3], 0], [X[0], Y[0], 0], [X[1], Y[1], up], [X[1], Y[2], up]); quad([X[1], Y[1], up], [X[2], Y[1], up], [X[2], Y[2], up], [X[1], Y[2], up]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); p(g, [x, y, z], color, G, r);
}
// A brass drop handle.
export function pull(p, x, y, z, s = 1) { for (const i of [-1, 1]) p(studs([[0, 0, 0, 0, 0, 1, .012 * s]], 9, .9), [x + i * .034 * s, y + .008 * s, z], K.brass, BR); p(new THREE.TorusGeometry(.034 * s, .0042 * s, 5, 12, PI).rotateZ(PI).scale(1, .72, 1), [x, y + .006 * s, z + .011 * s], K.brass, BR); }
export function drawer(p, x, y, z, w, h) { panel(p, x, y, z, w, h); pull(p, x, y, z + .011); }
// A moulding: steps of [how far it stands out, height], run round three sides of a cabinet w wide and d deep, standing with its back at z0.
export function moulding(p, w, z0, z1, y, steps, color = WOOD, o = G) {
  for (const [lx, lz, len, r, a, b] of [[0, z1, w, 0, 1, 1], [w / 2, (z0 + z1) / 2, z1 - z0, PI / 2, 1, 0], [-w / 2, (z0 + z1) / 2, z1 - z0, -PI / 2, 0, 1]]) { // a and b: mitred at that end, where two sides meet
    const m = Math.max(2, Math.round(len / .14)), pos = [], idx = []; for (let k = 0; k < steps.length - 1; k++) { const s = pos.length / 3; for (let i = 0; i <= m; i++) for (const [out, up] of [steps[k], steps[k + 1]]) pos.push(lerp(-len / 2 - a * out, len / 2 + b * out, i / m), up, out); for (let i = 0; i < m; i++) { const q = s + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); p(g.rotateY(r), [lx, y, lz], color, o); }
}
export const PLINTH = [[.018, 0], [.018, .05], [.012, .06], [.008, .072], [0, .076]], CORNICE = [[0, 0], [.006, .004], [.01, .016], [.02, .024], [.022, .032]];

// ---- lamps. Each only draws the lamp: it needs a b.lamp() for its light.
// A banker's lamp: green glass on a brass stand, 37 cm high.
export function bankersLamp(p, shine) {
  turned(p, 0, 0, 0, [[.085, 0], [.088, .012], [.07, .022], [.03, .03], [.016, .045], [.011, .06], [.011, .12], [.018, .13], [.011, .14], [.009, .3], [.016, .31], [.006, .372], [0, .374]], K.brass, BR, 18);
  const half = (r, y, flip) => sheet(14, 6, (i, j) => { const a = lerp(-.12, PI + .12, i / 14), x = lerp(-.135, .135, j / 6), e = round(.135 - Math.abs(x) + .012, .04); return [x, y + Math.sin(a) * r * .8 * (.55 + .45 * e), Math.cos(a) * r]; }, [0, flip, 0]);
  p(half(.07, .29, 1), [0, 0, .02], 0x1f6b45, { mat: 'glass', emit: .1 + .42 * shine }); p(half(.066, .287, -1), [0, 0, .02], 0xffe9c0, { emit: .2 + 1.1 * shine }); for (const s of [-1, 1]) { p(new THREE.SphereGeometry(.009, 8, 6), [s * .138, .325, .02], K.brass, BR); p(new THREE.CylinderGeometry(.0045, .0045, .012, 6).rotateZ(PI / 2), [s * .137, .29, .02], K.brass, BR); }
  p(new THREE.CylinderGeometry(.0012, .0012, .09, 4), [.05, .245, .035], K.brass, BR); p(new THREE.SphereGeometry(.006, 8, 6), [.05, .198, .035], K.brass, BR);
}
// A tall reading lamp with a pleated shade.
export function readingLamp(p, shine) {
  turned(p, 0, 0, 0, [[.15, 0], [.155, .02], [.14, .035], [.07, .05], [.04, .075], [.03, .09]], WOOD, G, 24); turned(p, 0, .085, 0, [[.034, 0], [.034, .01], [.016, .03], [.024, .07], [.012, .11], [.012, .5], [.022, .53], [.022, .55], [.012, .58], [.011, 1.1], [.02, 1.12], [.008, 1.15], [.008, 1.5], [.016, 1.515], [.004, 1.545], [0, 1.55]], K.brass, BR, 14);
  const n = 56, wall = (k, out) => sheet(n, 3, (i, j) => { const a = i / n * 2 * PI, q = j / 3, r = (lerp(.205, .1, q ** .8) + (i % 2 ? .006 : -.004)) * k; return [Math.cos(a) * r, 1.29 + q * .26, Math.sin(a) * r, i % 2 ? 1 : .72]; }, [-out, 0, 0]); p(wall(1, 1), [0, 0, 0], 0xffd99a, { emit: .12 + .95 * shine }); p(wall(.96, -1), [0, 0, 0], 0xffeccb, { emit: .15 + 1.1 * shine });
  for (const [r, y] of [[.206, 1.288], [.101, 1.552]]) p(new THREE.TorusGeometry(r, .005, 6, 30).rotateX(PI / 2), [0, y, 0], K.brass, BR); for (let i = 0; i < 3; i++) p(new THREE.CylinderGeometry(.003, .003, .1, 5).rotateZ(PI / 2).translate(.05, 0, 0).rotateY(i * 2.094), [0, 1.55, 0], K.brass, BR);
}

// ---- the grandfather clock, 2.27 m tall. Its face is a picture ('longcase' in pictures.js), hung at CLOCK.
export const CLOCK = { y: 1.79, z: .222, w: .3, h: .39 };
export function longcase(p) {
  const box = (w, h, d, x, y, z, c = WOOD, o = G) => p(new THREE.BoxGeometry(w, h, d, Math.ceil(w / .12), Math.ceil(h / .12), 2), [x, y, z], c, o), brass = (w, d, y) => p(new THREE.BoxGeometry(w, .007, d, 4, 1, 2), [0, y, d / 2], K.brass, BR);
  // the foot
  box(.5, .5, .22, 0, .25, .11); moulding(p, .5, 0, .22, 0, PLINTH); panel(p, 0, .3, .2205, .38, .34); brass(.508, .224, .084); moulding(p, .4, 0, .19, .5, [[.05, 0], [.046, .01], [.02, .03], [.012, .045], [0, .05]]);
  // the waist, with a glass door on the weights and the pendulum
  for (const s of [-1, 1]) { box(.075, .92, .17, s * .1475, .97, .085); turned(p, s * .172, .53, .172, [[.018, 0], [.018, .04], [.011, .05], [.014, .4], [.011, .82], [.018, .83], [.018, .87]], WOOD, G, 10); for (const y of [.572, 1.352]) p(new THREE.CylinderGeometry(.0165, .0165, .012, 12), [s * .172, y, .172], K.brass, BR); }
  box(.22, .92, .02, 0, .97, .02, 0x2a150c); box(.22, .06, .17, 0, .54, .085); box(.22, .05, .17, 0, 1.405, .085); { const f = [[-.108, .575], [.108, .575], [.108, 1.375], [-.108, 1.375]].map(([x, y]) => V(x, y, .174)); for (let i = 0; i < 4; i++) p(new THREE.TubeGeometry(new THREE.LineCurve3(f[i], f[(i + 1) % 4]), 6, .005, 6), [0, 0, 0], K.brass, BR); }
  p(new THREE.CylinderGeometry(.003, .003, .56, 6), [0, 1.08, .1], K.brass, BR); p(new THREE.SphereGeometry(.058, 22, 12).scale(1, 1, .22), [0, .77, .105], K.brass, BR); for (const [x, y] of [[-.068, 1.02], [.068, .9], [0, 1.12]]) { p(new THREE.CylinderGeometry(.018, .018, .17, 14), [x, y, .065], K.brass, BR); for (const e of [-1, 1]) p(new THREE.SphereGeometry(.018, 12, 6).scale(1, .4, 1), [x, y + e * .085, .065], K.brass, BR); p(new THREE.CylinderGeometry(.0015, .0015, 1.38 - y - .09, 4), [x, (1.38 + y + .09) / 2, .065], K.brass, BR); }
  // the hood
  moulding(p, .4, 0, .19, 1.43, [[0, 0], [.006, .008], [.02, .022], [.045, .035], [.05, .05]]); box(.5, .02, .24, 0, 1.49, .12); box(.44, .52, .2, 0, 1.76, .1);
  for (const s of [-1, 1]) { turned(p, s * .212, 1.5, .215, [[.02, 0], [.02, .03], [.013, .04], [.016, .2], [.012, .42], [.02, .435], [.02, .47]], WOOD, G, 10); for (const y of [1.537, 1.922]) p(new THREE.CylinderGeometry(.0175, .0175, .01, 12), [s * .212, y, .215], K.brass, BR); }
  { const e = [[-.16, 1.585], [.16, 1.585], [.16, 1.86]]; for (let i = 1; i < 8; i++) e.push([Math.cos(i * PI / 8) * .16, 1.86 + Math.sin(i * PI / 8) * .135]); e.push([-.16, 1.86]); for (let i = 0; i < e.length; i++) p(new THREE.TubeGeometry(new THREE.LineCurve3(V(...e[i], .226), V(...e[(i + 1) % e.length], .226)), 3, .008, 6), [0, 0, 0], K.brass, BR); }
  box(.5, .05, .24, 0, 2.0, .12); moulding(p, .46, 0, .22, 2.02, CORNICE);
  for (const s of [-1, 1]) { const c = []; for (let i = 0; i <= 8; i++) { const t = i / 8; c.push(V(s * lerp(.245, .075, t), 2.055 + .115 * (t * t * (3 - 2 * t)), .19)); } p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 14, .02, 7), [0, 0, 0], WOOD, G); p(new THREE.CylinderGeometry(.032, .032, .05, 16).rotateX(PI / 2), [s * .07, 2.165, .19], WOOD, G); buttonsAt(p, [[s * .07, 2.165, .216, 0, 0, 1, .017]]); const tri = [[s * .24, 2.05], [s * .07, 2.05], [s * .07, 2.165]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap(([x, y]) => [x, y, .185]), 3)); g.setIndex(s > 0 ? [0, 2, 1] : [0, 1, 2]); g.computeVertexNormals(); p(g, [0, 0, 0], WOOD, G); }
  for (const [x, y, k] of [[-.225, 2.06, 1], [.225, 2.06, 1], [0, 2.06, 1.35]]) turned(p, x, y, .19, [[.018, 0], [.018, .012], [.008, .02], [.02, .05], [.022, .066], [.012, .09], [.005, .1], [.002, .14]].map(([r, h]) => [r * k, h * k]), K.brass, BR, 12);
}
const buttonsAt = (p, list) => p(studs(list, 9, .7), [0, 0, 0], K.brass, BR);
