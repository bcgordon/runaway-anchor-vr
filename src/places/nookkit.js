import * as THREE from 'three';
import { tools, K, V, W, G, BR } from './kit.js';
import { shipLantern } from '../fixtures.js';
import { SHEETS, COUNT, onSheet } from '../shelving.js';

// Books for any room's shelves. Give the tools of the room (kit.js), and put `backs` in what the room gives back, so that place.js can set a visitor's own titles out on it.
// Every shape on the surfaces `books` and `cases` has to be made here, and not under a mark like `dome:`, because titles are found by counting.
export function bookTools({ b, rnd }) {
  const CELLS = 64, WIDE = (i) => .024 + (i * 7 % 5) * .006;
  // The back of a book or a case, with its title. Every one is remembered, so a room can say which title goes where (`title`); until it does, a book has one of the made-up ones.
  const backs = [], back = (p, g, at, r, x, sheet = 'books') => { const unit = [...g.attributes.uv.array]; p(g, at, 0xffffff, { mat: sheet, ownUV: true }, r); const f = { geo: b.bins[sheet].at(-1).geo, unit, x, sheet, many: unit.length / 2 }, own = SHEETS.books.own; backs.push(f); if (sheet === 'books') title(f, own + backs.length * 37 % (COUNT(SHEETS.books) - own)); };
  const title = (f, n) => onSheet(f.geo, f.unit, f.sheet, n);
  const cloth = [0x7a2a1e, 0x1f4550, 0x8a5a24, 0x2c3a2a, 0x4a2433, 0x24344c, 0xb08a4e, 0x5e3a22];
  const spine = (p, n, x, y, z, w, h, d, rz = 0) => { const q = new THREE.Matrix4().makeRotationZ(rz); const put = (g, a, c, o) => { const v = V(...a).applyMatrix4(q); p(g, [x + v.x, y + v.y, z + v.z], c, o, [0, 0, rz]); };
    back(p, new THREE.PlaneGeometry(w, h, 1, 3), (({ x: X, y: Y, z: Z }) => [x + X, y + Y, z + Z])(V(0, h / 2, d / 2).applyMatrix4(q)), [0, 0, rz], x); const c = cloth[n % 8]; const s = new THREE.PlaneGeometry(d, h, 1, 2); put(s.clone().rotateY(-Math.PI / 2), [-w / 2, h / 2, 0], c); put(s.rotateY(Math.PI / 2), [w / 2, h / 2, 0], c); put(new THREE.PlaneGeometry(w * .8, d - .012).rotateX(-Math.PI / 2), [0, h - .004, 0], 0xe6d8b8); };
  // a run of books along a shelf, facing +z of p; x0..x1, with a gap, a lean or something lying flat now and then
  const recent = [], row = (p, x0, x1, y, high, { z = 0, d = .15, flat = .06, gaps = .05 } = {}) => { const from = backs.length; let x = x0 + .008; while (x < x1 - .02) { const r = rnd(); if (r < gaps) { x += .03 + rnd() * .07; continue; }
      if (r < gaps + flat && x < x1 - .26) { const k = 2 + Math.floor(rnd() * 3); let yy = y; for (let i = 0; i < k; i++) { const h = .026 + rnd() * .016; lying(p, x + .11 + rnd() * .01, yy, z, .2, h, .14, Math.floor(rnd() * CELLS), (rnd() - .5) * .1); yy += h; } x += .235; continue; }
      let n = Math.floor(rnd() * CELLS); while (recent.includes(n)) n = (n + 1) % CELLS; recent.push(n); if (recent.length > 26) recent.shift(); const k = rnd() < .045 ? 3 : 1, h = Math.min(high - .02, high * (.66 + rnd() * .27)); for (let i = 0; i < k; i++) { const w = WIDE(n) * (k > 1 ? 1 : .85 + rnd() * .4); if (x + w > x1) return backs.slice(from); const lean = k === 1 && rnd() < .07 ? -.13 : 0; spine(p, n, x + w / 2 + (lean ? .015 : 0), y, z + (rnd() - .7) * .02, w, h, d, lean); x += w + .0012 + (lean ? .03 : 0); } } return backs.slice(from); };
  // a run of cases, side by side and upright: films, tapes or CDs, at the size they really are
  const CASE = { film: [.0148, .19, .135], tape: [.0275, .188, .104], cd: [.0104, .125, .142] };
  const cases = (p, x0, x1, y, kind, most, { z = 0 } = {}) => { const [w, h, d] = CASE[kind], from = backs.length; for (let x = x0 + .006 + w / 2; x + w / 2 < x1 && backs.length - from < most; x += w + .0009) { const Z = z + (rnd() - .7) * .008, s = new THREE.PlaneGeometry(d, h, 1, 1), side = (g, at) => { onSheet(g, g.attributes.uv.array.slice(), 'cases', SHEETS.cases.side); p(g, at, 0xffffff, { mat: 'cases', ownUV: true }); backs.at(-1).many += g.attributes.position.count; }; back(p, new THREE.PlaneGeometry(w, h, 1, 2), [x, y + h / 2, Z + d / 2], [0, 0, 0], x, 'cases'); backs.at(-1).kind = kind; side(s.clone().rotateY(-Math.PI / 2), [x - w / 2, y + h / 2, Z]); side(s.rotateY(Math.PI / 2), [x + w / 2, y + h / 2, Z]); side(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), [x, y + h, Z]); } return backs.slice(from); };
  // a book lying on its back: spine towards +z
  const lying = (p, x, y, z, w, h, d, n, ry = 0) => { const c = cloth[n % 8]; const q = (g, a, col, o) => { const v = V(...a).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)); p(g, [x + v.x, y + v.y, z + v.z], col, o, [0, ry, 0]); }; q(new THREE.BoxGeometry(w, .004, d, 3, 1, 3), [0, h - .002, 0], c); q(new THREE.BoxGeometry(w, .004, d, 3, 1, 3), [0, .002, 0], c); q(new THREE.BoxGeometry(w - .008, h - .008, d - .012, 2, 1, 2), [0, h / 2, -.004], 0xe9dcbe); back(q, new THREE.PlaneGeometry(h, w, 1, 2).rotateZ(Math.PI / 2), [0, h / 2, d / 2 + .001], undefined, x); };
  const stack = (p, x, y, z, n, big = 1) => { let yy = y; for (let i = 0; i < n; i++) { const h = (.028 + rnd() * .022) * big, k = 1 - i * .035; lying(p, x + (rnd() - .5) * .02, yy, z + (rnd() - .5) * .02, .24 * big * k, h, .17 * big * k, Math.floor(rnd() * 64), (rnd() - .5) * .7); yy += h; } return yy; };
  return { backs, row, cases, title, spine, lying, stack };
}

// Everything the two hidden reading nooks share: books, a curtain, a reading lamp, mugs, open books.
// power: how strong each kind of light is. A lamp marked pool stays on at last call, one marked on is as bright in every lighting, and one marked sea is daylight through the water.
export function nookTools(power) {
  const t = tools(), { b, rnd, RB, L } = t, tint = (h) => new THREE.Color(h).multiply(new THREE.Color(...(power.water || [1, 1, 1]))), of = (o) => (o?.on ? 1 : (o?.pool && power.pool) || power.lamps);
  b.hue = power.hue; { const lamp = b.lamp, add = b.add; b.lamp = (x, y, z, c, p, o) => lamp.call(b, x, y, z, o?.sea ? tint(c) : c, p * (o?.sea ? power.sea : of(o)), o); b.add = (g, c, o = {}) => add.call(b, g, o.mat === 'ghost' ? tint(c) : c, o.emit ? { ...o, emit: o.emit * (o.mat === 'ghost' ? power.sea : .12 + .88 * of(o)) } : o); }
  // a place to build round, from any matrix
  const on = (M) => (g, at, c, o = {}, r = [0, 0, 0]) => b.add(g, c, { ...o, at: M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...at)) });
  const mat = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  const { backs, row, cases, title, spine, lying, stack } = bookTools(t);
  // an open book: two soft swells of page, with print on them
  const open = (x, y, z, ry, s = 1, rx = 0) => { const M = mat(x, y, z, rx, ry), p = on(M); for (const k of [-1, 1]) { const g = new THREE.PlaneGeometry(.15 * s, .215 * s, 8, 4).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / (.15 * s) + .5, e = k > 0 ? u : 1 - u; P.setY(i, s * (.006 + .022 * Math.sin(Math.min(1, e * 1.5 + .12) * Math.PI * .62) * (1 - e * .55))); } g.computeVertexNormals(); p(g, [k * .0755 * s, 0, 0], 0xf6eed8, { mat: 'print', ownUV: true }); } p(RB(.32 * s, .006, .23 * s, .002, 1), [0, .001, 0], 0x7a2a1e); };
  const mug = (p, x, y, z, c = K.cream, tea = 0x7a3c14) => { p(L([[.036, 0], [.04, .006], [.041, .085], [.0365, .085], [.035, .012], [0, .012]].reverse(), 24), [x, y, z], c); p(new THREE.CircleGeometry(.036, 20).rotateX(-Math.PI / 2), [x, y + .07, z], tea); p(new THREE.TorusGeometry(.024, .006, 7, 18), [x + .05, y + .044, z], c); };
  const bulb = (p, a, glow) => p(L([[.072, -.088], [.062, -.03], [0, .006]].reverse(), 26), a, 0xffe0ac, { emit: glow, pool: true });
  // a jointed brass wall lamp. The shade tips down over the page
  const reader = (p, x, y, z, k = 1, glow = 1.5) => // no glow: one that can be switched, whose light the room puts in itself (`bulb`)
    { p(new THREE.CylinderGeometry(.04, .04, .018, 20), [x, y, z + .009], K.brass, BR, [Math.PI / 2, 0, 0]); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .015, .1), V(k * .06, .1, .2), V(k * .1, .13, .3)]), 20, .009, 8), [x, y, z], K.brass, BR); const a = [x + k * .1, y + .1, z + .31]; p(L([[.075, -.09], [.066, -.03], [.03, .012], [.018, .035], [0, .036]], 26), a, 0x24504a); if (glow) bulb(p, a, glow); p(new THREE.TorusGeometry(.075, .005, 6, 28).rotateX(Math.PI / 2), [a[0], a[1] - .09, a[2]], K.brass, BR); };
  // a gathered curtain
  const curtain = (p, x0, x1, y0, y1, z, c, folds = 7, tie = 0) => { const nx = folds * 10, ny = 22, pos = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, pull = tie * Math.exp(-(((v - .36) / .16) ** 2)) , mid = tie > 0 ? 0 : 1, x = x0 + (x1 - x0) * (u + (mid - u) * Math.abs(pull)); pos.push(x, y0 + (y1 - y0) * v, z + Math.sin(u * folds * Math.PI * 2) * .034 * (1 - v * .35) + Math.sin(u * 5 + v * 3) * .008); if (i && j) { const q = j * (nx + 1) + i, w = q - nx - 1; idx.push(w - 1, w, q, w - 1, q, q - 1); } } if (x1 < x0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); p(g, [0, 0, 0], c, { mat: 'drape' }); };
  const pillow = (p, x, y, z, w, h, c, r = [-.25, 0, 0], d = .15) => { const g = new THREE.SphereGeometry(1, 26, 18), P = g.attributes.position, f = (v, k) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < P.count; i++) { const a = P.getX(i), e = P.getY(i), q = P.getZ(i); P.setXYZ(i, f(a, .5) * w / 2, f(e, .5) * h / 2, q * d / 2); } g.computeVertexNormals(); p(g, [x, y, z], c, { mat: 'velvet' }, r); };
  const lantern = (x, y, z, top, k = 1, glow = 1.5, s = 1.25) => { shipLantern(b, x, y, z, top, glow, s); b.lamp(x, y - .2, z, 0xffb866, k, { spread: .1, warm: true }); };
  return { ...t, on, mat, backs, row, cases, title, spine, lying, stack, open, mug, reader, bulb, curtain, pillow, lantern };
}
