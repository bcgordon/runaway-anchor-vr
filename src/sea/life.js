import * as THREE from 'three';
import { V, wet, crowd, flock, lerp, rng } from './kit.js'; import { fish } from './fish.js'; import { turtle, ray } from './big.js'; import { whale } from './whale.js'; import { shark } from './shark.js'; import { thin } from '../thin.js'; import { reef } from './reef.js'; import { REEFS } from './reefs.js'; import { neighbors, DOOR } from './neighbors.js';
// Cuts a reef into slices, like a cake, so that the ones behind you needn't be drawn. They share their corners, so it costs nothing to keep.
function wedges(geo, n = 8) {
  const p = geo.attributes.position, I = geo.index.array, cut = Array.from({ length: n }, () => []), v = V(); for (let i = 0; i < I.length; i += 3) { const x = p.getX(I[i]) + p.getX(I[i + 1]) + p.getX(I[i + 2]), z = p.getZ(I[i]) + p.getZ(I[i + 1]) + p.getZ(I[i + 2]); cut[Math.floor((Math.atan2(x, z) / Math.PI + 1) / 2 * n) % n].push(I[i], I[i + 1], I[i + 2]); }
  return cut.filter((l) => l.length).map((l) => { const g = new THREE.BufferGeometry(), box = new THREE.Box3(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l); for (const i of l) box.expandByPoint(v.fromBufferAttribute(p, i)); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += .3; return g; }); // a little over, for what sways
}
// Everything alive outside the windows. Shapes and their paint are made once and shared by all the rooms; each room has its own light on them.
const BIG = { turtle, ray, whale, shark }, made = {}, light = {}, FEWER = { whale: .02, silver: .14 }, model = (k) => (made[k] ||= BIG[k] ? BIG[k]() : fish(k)), BEAT = { turtle: 1.5, ray: 1.3, whale: .55, shark: 2.6 };
export const KINDS = ['clown', 'angel', 'snapper', 'silver'];

// parent: what to add to. hung: takes whatever the room's lighting should tint. tick: called with the time, every frame. sun: which way the light comes from.
// few: everything that swims is of fewer triangles, as in the OYM Room, where they are needed for people.
// open: out in the open water, { roof(x, z), eye }: how high things stand there, and where you are. See campus, below.
export function waters({ parent, hung = [], tick, sun = [.3, 1, .35], open, few }) {
  const put = (m) => { parent.add(m); hung.push(m); return m; }, clocks = [], a = V(), b = V(), d = V(), e = V(); tick.push((t) => { for (const c of clocks) c.value = t; }); let seed = 1;
  const tops = [], over = (o, size) => { let y = -9; for (const [x, z, w, h] of tops) y = Math.max(y, h * (1 - THREE.MathUtils.smoothstep(Math.hypot(o.x - x, o.z - z) / w, .8, 1.9)) - 1); o.y += .12 * Math.log(1 + Math.exp((y + size * .4 - o.y) / .12)); return o; }; // what lives in a reef swims over it, not through it
  const SHY = { shark: 4, turtle: 2.4, ray: 3, whale: 6 }, away = V(), clearOf = (o, kind, size) => { // in the open water: they keep out of your way, and off the elevator's wires
    const { eye, roof } = open, r = SHY[kind] ?? 1.3; if (eye.on) { away.subVectors(o, eye.p); const l = Math.max(.01, away.length()); if (l < r * 2) { const k = r * (1 - l / (r * 2)) ** 2 * 1.2; away.y *= .4; o.addScaledVector(away.normalize(), k); } }
    const q = Math.hypot(o.x, o.z), w = 1.5 + size * .5; if (q < w * 2.2 && o.y > 4) { const k = w * (1 - q / (w * 2.2)) ** 2 * 1.6 / Math.max(.05, q); o.x += o.x * k; o.z += o.z * k; }
    const y = roof(o.x, o.z) + (kind === 'whale' ? 2.2 : size * .3 + .25); o.y += .3 * Math.log(1 + Math.exp((y - o.y) / .3)); return o; };
  const alive = (mat) => { clocks.push(mat.uniforms.t); return mat; };
  // ways, one for each: [where it is at a time, how long it is, how far it leans into a turn]. gone: how much of it to leave out, from where it is; 0 for none. far: never seen from close by, so fewer triangles will do
  const school = (kind, ways, { fog = .035, gone, far = few } = {}) => {
    const less = () => (light[kind] ||= thin(model(kind).geo, FEWER[kind] ?? .11)), { geo: all, ...m } = model(kind), geo = far ? less() : all, mat = alive(wet({ flap: 1, ...m, sun, fog, open: !!open })), many = open && flock(geo, less(), mat, ways.length, ++seed, open.eye, BIG[kind] ? 11 : 5.5), c = put(many ? many.all : crowd(geo, mat, ways.length, ++seed)); c.name = `sea ${kind}`; c.ways = ways; if (many) put(many.less).name = `sea ${kind}, far`; if (BEAT[kind]) ways.forEach((_, i) => (many || c).beat(i, BEAT[kind]));
    const slow = BIG[kind] ? 2.2 : 1, f = (t) => { many?.begin(); ways.forEach(([path, size, lean = 1], i) => { const way = (t, o) => (open ? clearOf(path(t, o), kind, size) : over(path(t, o), size)); if (many && !many.seen(way(t, a), size)) return; way(t - .12 * slow, a); way(t + .12 * slow, b); d.subVectors(b, a); way(t + .9 * slow, e); const turn = Math.atan2(e.x - b.x, e.z - b.z) - Math.atan2(d.x, d.z), k = Math.atan2(Math.sin(turn), Math.cos(turn)); const flat = Math.hypot(d.x, d.z) * .55; d.y = flat * Math.tanh(d.y * .6 / (flat || 1)); if (d.lengthSq() < 1e-9) d.set(1, 0, 0); way(t, a); (many || c).set(i, a, d, size * (1 - (gone?.(a, size) || 0)), THREE.MathUtils.clamp(k, -1, 1) * .8, THREE.MathUtils.clamp(-k * .35 * lean, -.5, .5)); }); many?.end(); }; tick.push(f); f(0); return c; };
  // a tight shoal that follows a leader, each fish a moment ahead of or behind it. mid: what they go round
  const shoal = (n, lead, mid, { size = .26, long = 5.2, wide = 1.05, tall = .62, ...o } = {}) => { const rnd = rng(9 * 7919 + n); return school('silver', Array.from({ length: n }, (_, i) => { const t = rnd() * 6.28, q = Math.sqrt(rnd()), lag = (rnd() - .5) * long, out = Math.cos(t) * q * wide, up = Math.sin(t) * q * tall, ph = rnd() * 6.28; return [(t, p) => { lead(t + lag, p); const A = Math.atan2(p.x - mid[0], p.z - mid[2]), r = out + wide * .1 * Math.sin(t * .8 + ph); p.x += Math.sin(A) * r; p.z += Math.cos(A) * r; p.y += up + tall * .1 * Math.sin(t * 1.1 + ph); return p; }, size * (1 + (i % 5) * .08), .3]; }), o); };
  const bed = (o, at = [0, 0, 0], fog = .05) => { const [first, ...rest] = wedges(reef(o).geo), m = put(new THREE.Mesh(first, alive(wet({ sun, inst: false, fog, lace: .7 })))), all = [m, ...rest.map((g) => new THREE.Mesh(g, m.material))]; for (const q of all) { q.position.set(...at); q.name = 'sea bed'; parent.add(q); } for (const [a, r, h, w] of o.spots) tops.push([at[0] + Math.sin(a) * r, at[2] - Math.cos(a) * r, w, o.sand.y + h + 1.5]); return m; };
  const bubbles = (cols, y0, y1, n = 66) => { // up in wobbling columns
    const m = put(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tone: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'varying vec3 n, e; void main() { vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.); n = normalize(mat3(instanceMatrix) * normal); e = normalize(cameraPosition - q.xyz); gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: 'uniform vec3 tone; varying vec3 n, e; void main() { float f = 1. - abs(dot(normalize(n), normalize(e))), s = pow(max(0., dot(normalize(n), normalize(vec3(.3, .9, .3) + e))), 40.); gl_FragColor = vec4(vec3(.8, 1., .97) * tone, .1 + .65 * f * f + s);\n#include <colorspace_fragment>\n}' }), n)), M = new THREE.Matrix4(); m.material.color = m.material.uniforms.tone.value; m.frustumCulled = false; m.renderOrder = 2; m.name = 'sea bubbles';
    const rnd = rng(31), u = Array.from({ length: n }, (_, i) => [cols[i % cols.length], rnd(), .012 + rnd() ** 2 * .035, rnd() * 6.28]), f = (t) => { u.forEach(([[x, z], o, r, ph], i) => { const k = (o + t * (.05 + r * .7)) % 1, w = .1 + k * .22; M.makeScale(r * (.7 + k * .6), r * (.62 + k * .5), r * (.7 + k * .6)).setPosition(x + Math.sin(ph + k * 14) * w, y0 + k * (y1 - y0), z + Math.cos(ph * 2 + k * 11) * w); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; }; tick.push(f); f(0); };
  return { school, shoal, bed, bubbles, put, clocks, tops };
}
// Ways to swim: round a middle, now nearer and now further. a0: where it starts (0 is ahead, -z). v: how fast. r0 and wob: how far out.
export const round = ([x, , z], a0, v, r0, wob, y0, ph, bob = .22) => (t, o) => { const A = a0 + v * t + .16 * Math.sin(t * .21 + ph), R = r0 + wob * Math.sin(t * .17 + ph * 1.7) + wob * .4 * Math.sin(t * .39 + ph); return o.set(x + Math.sin(A) * R, y0 + bob * Math.sin(t * .27 + ph * 2.3), z - Math.cos(A) * R); };
const slow = (mid, a0, v, r0, wob, y0, rise) => (t, o) => { const A = a0 + v * t, R = r0 + wob * Math.sin(t * .043 + 1); return o.set(mid[0] + Math.sin(A) * R, y0 + rise * Math.sin(t * .061 + a0), mid[2] - Math.cos(A) * R); }; // the whale, in no hurry

// ---- the rooms with glass all round: the lobby's bow, the office, the listening room and the berth
export function allRound(name, ctx, { p, dir, clear }) {
  const w = waters({ ...ctx, sun: dir, few: REEFS[name].few }), q = REEFS[name], [ox, oz] = q.oval || [1, 1], way = (...a) => { const go = round(p, ...a); return (t, o) => { go(t, o); return o.set(p[0] + (o.x - p[0]) * ox, o.y, p[2] + (o.z - p[2]) * oz); }; }, rnd = rng(77), gone = clear && ((o, size) => 1 - THREE.MathUtils.smoothstep(Math.acos(Math.cos(Math.atan2(o.x - p[0], o.z - p[2]) - clear[0])) - size * .07, clear[1], clear[1] + .1)); // clear: a stretch of the way round where another room is, so nothing swims through it
  w.bed({ seed: q.seed, more: q.more, side: q.side, spots: q.spots, sand: { r0: q.sand[0], r1: q.sand[1], y: q.y } }, [p[0], 0, p[2]]); if (name === 'landing') for (const s of [-1, 1]) for (const x of [3.2, 5.2, 7.2]) w.tops.push([s * x, DOOR, 1.5, 3.75]); // first, so that the fish know where it is, and in the lobby the walkways too, which they go over
  [['clown', 6, .5], ['angel', 6, .6], ['snapper', 7, .68], ['tang', 6, .56]].forEach(([k, m, s], j) => { const n = Math.round(m * q.life); w.school(k, Array.from({ length: n }, (_, i) => [way(i / n * 6.28 + j * 1.1 + rnd(), ((i + j) % 3 ? 1 : -1) * (.035 + rnd() * .03) * 5.4 / ((q.near + q.far) / 2 + .4), lerp(q.near + .4, q.far, rnd()), .55, q.low + (i * 5 % n) / n * 2.1 + rnd() * .3, rnd() * 6.28), s * (.8 + rnd() * .45)]), { gone }); });
  w.shoal(Math.round(56 * q.life), way(-.9, .05, q.far - .1, .8, q.low + 1.15, 1.2), p, { gone }); w.school('turtle', [[way(.62, -.03, q.near + 1, .4, q.low + 1.2, .4), 1.35, 1.6]], { gone }); w.school('ray', [[way(-.62, .038, q.far - .3, .7, q.low + 1.95, 3.2), 1.7, 1.8]], { gone });
  if (name === 'landing') overBow(w, ctx, dir); else { if (name === 'office') overGlass(w); w.school('whale', [[slow(p, -1.9, .045, 14.8, 1.8, q.low + 4.2, 1.2), 11.5, .8]], { fog: .026, gone }); }
  w.bubbles(q.bubbles.map(([A, R]) => [p[0] + Math.sin(A) * R, p[2] - Math.cos(A) * R]), q.y + .2, 5.5);
}

// Over the office's ribbed glass and the Music Room's dome, where you see it by looking up
function overGlass(w) {
  const mid = [0, 0, -2.4], dome = [0, 0, -6.6]; w.school('clown', [[round(mid, 1, .13, 2.2, .3, 4.75, 1, .1), .44], [round(dome, 3, -.13, 2.0, .3, 4.95, 2, .1), .42]], { far: true }); w.school('snapper', [[round(mid, 3.6, -.11, 2.7, .3, 5.1, 3, .1), .52], [round(dome, .4, .1, 2.6, .3, 5.2, 4, .1), .5]], { far: true }); w.school('tang', [[round(dome, 5, -.12, 1.8, .3, 5.0, .5, .1), .4]], { far: true });
  w.school('turtle', [[(t, o) => { const a = 4 + t * .05; return o.set(Math.sin(a) * 2.6, 5.7 + .15 * Math.sin(t * .2), -4.6 - Math.cos(a) * 4.4); }, 1.2, 1.4]]); w.school('shark', [[(t, o) => { const a = .9 - t * .045; return o.set(Math.sin(a) * 7.6, 6.1 + .4 * Math.sin(t * .09), -5.6 - Math.cos(a) * 5.2); }, 1.8, 1.3]]);
}
// Over the roofs, as seen on the way down in the elevator and at the end of the slide. o: where the lobby's elevator is from there
function overRoofs(w, [ox, oy, oz]) {
  const l = {}; for (const [i, [x, z, r, y]] of [[-14.6, -2.6, 3.4, 6.7], [-15.4, -2.2, 3.9, 6.4], [-13.8, -3, 3.0, 7.1], [-14.6, -2.6, 4.4, 6.9], [11.7, -2.6, 2.4, 5.9], [11.7, -2.9, 3.2, 5.6], [12, -2.6, 1.8, 6.3], [0, -7, 2.0, 5.0], [.3, -6.6, 2.6, 5.4], [-.3, -7.2, 1.6, 5.7], [-21.6, -6.8, 1.9, 5.2], [-28, -6.8, 2.2, 5.5]].entries()) (l[['clown', 'angel', 'snapper', 'tang'][i % 4]] ||= []).push([round([ox + x, 0, oz + z], i * 2.1, (i % 2 ? 1 : -1) * (.1 + i % 3 * .03), r, .3, oy + y, i, .12), .52]); for (const k in l) w.school(k, l[k], { far: true });
  w.school('shark', [[(t, o) => { const a = 2 + t * .06; return o.set(ox - 14 + Math.sin(a) * 8.6, oy + 8.2 + .3 * Math.sin(t * .1), oz - 4 - Math.cos(a) * 6); }, 2, 1.3]]);
}

// ---- the lobby: what goes over the glass, what is by the two portholes, and the buildings next door
function overBow(w, ctx, sun) {
  const mid = [0, 0, -2.8], beside = (s, i, x, y, z, long, v, wide = .7) => (t, o) => { const a = t * v + i * 2.1; return o.set(s * (x + Math.cos(a) * wide), y + Math.sin(t * .4 + i) * .1, z + Math.sin(a) * long + .2 * Math.sin(a * .41 + i)); }; // s: -1 for the bar's side
  w.school('clown', [[round(mid, 0, .14, 1.3, .3, 4.35, 0, .08), .4], [round(mid, 2.4, .12, 1.7, .3, 4.7, 2, .08), .44], [beside(-1, 2, 4.0, 2.3, 3.6, 1.2, .16), .32]]); w.school('snapper', [[round(mid, 4, -.13, 1.5, .4, 4.5, 1, .08), .46], [round(mid, 5.2, -.11, 1.9, .3, 4.9, 3, .08), .5]]); w.school('angel', [[beside(1, 5, 4.2, 2.4, 3.7, 1.2, .14), .36]]);
  w.school('turtle', [[round(mid, 3, .06, 2.0, .4, 5.3, 2), 1.1, 1.4]]);
  w.school('whale', [[(t, o) => { const a = 2.1 + t * .05; return o.set(Math.sin(a) * 10, 7.6 + 1.1 * Math.sin(a) ** 2 + .2 * Math.sin(t * .11), -7.2 - Math.cos(a) * 4.2); }, 9.5, .8]], { fog: .024 }); // right over the glass, and then out round the front, every two minutes
  w.school('shark', [[(t, o) => { const a = 5.2 + t * .042, c = Math.cos(a); return o.set(Math.sin(a) * 7.4, 3.9 - 1.5 * c + .15 * Math.sin(t * .13), -5.2 - c * 4.3); }, 1.8, 1.3]]); // a reef shark: past the nose, along the side, and back over your head
  neighbors({ ...w, parent: ctx.parent, sun });
}

// ---- the bar. Out past the front wall the fish go by the portholes, and behind the anchor there is a small sea of its own.
export function pastPortholes(ctx, sun) {
  const w = waters({ ...ctx, sun }), paths = [['z', 1.4, 5, 1.7, 6.6, .5], ['z', 1.2, 5.4, 2.4, 7.4, .6], ['z', 2, 5, 2.8, 8.4, .8], ['z', 1, 6, 1.4, 6.3, .38], ['z', 1.8, 6, 2.9, 7.9, .55], ['z', .6, 5, 2.8, 9.6, .9], ['z', 1.6, 6, 2.6, 6.9, .42], ['x', 4.8, 2.9, 1.9, 7.2, .5], ['x', -4.8, 2.9, 1.7, 7.6, .55], ['x', 5, 3, 1.4, 8.8, .6], ['x', -5, 3, 2.3, 9.2, .7], ['x', 4.6, 2.6, 2.6, 6.6, .4], ['x', -4.4, 2.4, 1.4, 6.5, .36]]; // [along x or z, middle, how far they go, height, how far off, size]
  const by = ['clown', 'angel', 'snapper', 'silver', 'tang'].map((k) => [k, []]); paths.forEach(([way, mid, amp, y, off, size], i) => { const v = .1 + (i % 4) * .022; by[i % 5][1].push([(t, o) => { const a = t * v + i * 1.9, s = mid + Math.sin(a) * amp, side = off + .32 * Math.cos(a), h = y + Math.sin(t * .5 + i) * .1; return way === 'z' ? o.set(side, h, s) : o.set(s, h, side); }, size]); }); for (const [k, l] of by) w.school(k, l);
  w.school('turtle', [[(t, o) => o.set(6.4 + .2 * Math.cos(t * .075), 2.2 + .15 * Math.sin(t * .21), 1.2 + Math.sin(t * .075) * 5.5), .95, 1.4]]); w.school('whale', [[(t, o) => o.set(13.8 + 3.6 * Math.cos(t * .045 - .6), 4.4 - 1 * Math.cos(t * .045 - .6), 1 + Math.sin(t * .045 - .6) * 9), 9.5, .8]], { fog: .03 });
}
export function behindAnchor(ctx) {
  const w = waters({ ...ctx, sun: [.1, 1, .5] }), way = (i, amp, y, z, v) => (t, o) => { const a = t * v + i * 1.9; return o.set(Math.sin(a) * amp, y + Math.sin(t * .5 + i) * .05, z + Math.cos(a) * .16); };
  w.school('clown', [[way(0, 1.15, 2.35, -5.1, .1), .27], [way(5, .9, 1.62, -5.3, .13), .2]]); w.school('angel', [[way(1, 1.2, 1.78, -5.05, -.12), .24]]); w.school('snapper', [[way(2, 1.1, 2.05, -5.3, .14), .3], [way(4, 1.0, 1.5, -5.0, -.1), .22]]); w.school('tang', [[way(3, 1.05, 2.6, -5.3, -.11), .22]]);
  w.shoal(26, (t, o) => o.set(.35 + Math.sin(t * .12) * .75, 2.5 + .08 * Math.sin(t * .3), -5.3 + Math.cos(t * .12) * .12), [.35, 0, -4], { size: .09, long: 3.4, wide: .16, tall: .2 }); w.school('turtle', [[way(6, .95, 2.78, -5.25, .055), .44, 1.2]]);
}

// ---- the ride down: fish all round the cage on the way, and the whale going by. It starts its pass over each time you set off.
export function ridePast(ctx, bed) {
  const w = waters({ ...ctx, sun: [.25, 1, .2] }), l = {}; let from = 0, last = -9; ctx.tick.unshift((t) => { if (t - last > 1 || t < last) from = t; last = t; });
  for (let i = 0; i < 52; i++) { const r = 3.2 + (i * 7 % 10) * .55, y = -9.5 - (i * 13 % 46) / 46 * 14, a = i * 2.4, v = (i % 2 ? 1 : -1) * (.05 + i % 5 * .015); (l[['clown', 'angel', 'snapper', 'tang'][i % 4]] ||= []).push([round([0, 0, 0], a, v, r, .4, y, i, .15), .62]); } for (const k in l) w.school(k, l[k]);
  w.shoal(60, round([0, 0, 0], .4, .09, 5.2, .5, -15, 2), [0, 0, 0], { long: 6 }); w.school('turtle', [[round([0, 0, 0], .2, .07, 4.6, .3, -13, .4), 1.7, 1.5]]); w.school('ray', [[round([0, 0, 0], 2.2, -.06, 5.4, .4, -16.2, 1), 2, 1.6]]);
  w.school('whale', [[(t, o) => { const a = -1.15 + (t - from) * .11; return o.set(Math.sin(a) * 12.5, -13.8 + 1.2 * Math.sin(a), -Math.cos(a) * 12.5); }, 12, .8]], { fog: .022 }); overRoofs(w, [0, bed, 0]);
}

// ---- the last of the slide, in the open sea. You are only out there for three seconds, so everything is placed for when you come by
export function slidePast(ctx, { way, long, out, end, bed }) {
  const w = waters({ ...ctx, sun: [.25, 1, -.35] }); let from = 0, last = -9; ctx.tick.unshift((t) => { if (t - last > 1 || t < last) from = t; last = t; }); const mid = way((out + long) / 2, V()), [ex, , ez] = end;
  const l = {}; for (let i = 0; i < 34; i++) { const p = way(lerp(out + .3, long - .2, (i * 5 % 34) / 34), V()), s = i % 2 ? 1 : -1, r = 2.6 + (i * 7 % 10) * .28, a = i * 1.3, v = (i % 3 ? 1 : -1) * (.28 + i % 4 * .06); (l[['clown', 'angel', 'snapper', 'tang'][i % 4]] ||= []).push([(t, o) => o.set(p.x + s * (r + .5 * Math.cos(a + t * v)), p.y + .6 + (i % 5 - 1.4) * .55 + .12 * Math.sin(t * .6 + i), p.z + Math.sin(a + t * v) * 1.6), .5]); } for (const k in l) w.school(k, l[k]);
  w.shoal(60, round([mid.x - 6.5, 0, mid.z - 4], .4, .16, 3.2, .4, mid.y + .8, 2), [mid.x - 6.5, 0, mid.z - 4], { long: 6 }); w.school('turtle', [[(t, o) => o.set(mid.x + 4.2 + .8 * Math.cos(t * .12), mid.y + 1.8 + .15 * Math.sin(t * .3), mid.z - 3 + Math.sin(t * .12) * 3), 1.5, 1.4]]); w.school('ray', [[(t, o) => o.set(ex - 3.4 + 1.6 * Math.cos(t * .1), bed + 6.4 + .2 * Math.sin(t * .3), ez + 2 + 3 * Math.sin(t * .1)), 1.9, 1.5]]);
  w.school('whale', [[(t, o) => { const q = t - from - out; return o.set(-15 + q * 1.5, mid.y + 5.2 + .5 * Math.sin(q * .3), ez - 5.5 - 2.5 * Math.sin(q * .12)); }, 12, .8]], { fog: .024 }); // over the lobby's roof just as you come out
  w.bubbles([[mid.x - 3, mid.z], [mid.x + 2.8, mid.z - 5], [ex - 3, ez - 1]], bed, bed + 12, 60); overRoofs(w, [ex, bed, ez - 2.05]);
}

// ---- small ones: four fish in the diving helmet, and what goes over a skylight
export function inHelmet(ctx, p) {
  const w = waters(ctx); [['clown', .1, .035, .52, 0], ['angel', .085, -.012, -.44, 2.2], ['tang', .115, .068, .36, 4.1], ['snapper', .07, .02, -.6, 5.2]].forEach(([k, R, y, v, a0]) => w.school(k, [[(t, o) => { const a = a0 + t * v; return o.set(p[0] + Math.sin(a) * R, p[1] + y + Math.sin(t * 1.3 + a0) * .008, p[2] + Math.cos(a) * R); }, .055]]));
}
export function overhead(ctx, y, big) {
  const w = waters({ ...ctx, sun: [.1, 1, .1] }), mid = [0, 0, 0]; w.school('clown', [[round(mid, 0, .16, .7, .3, y + .7, 0, .08), .4], [round(mid, 2.4, .13, 1.1, .3, y + 1.3, 2, .08), .44]]); w.school('snapper', [[round(mid, 4, -.14, .9, .4, y + 1, 1, .08), .46]]); w.shoal(24, round(mid, 1, .12, 1.4, .4, y + 1.9, 3), mid, { size: .2, long: 4, wide: .5, tall: .2 });
  w.school('turtle', [[round(mid, 3, .08, 1.5, .5, y + 2.5, 2), 1.1, 1.4]]); if (big) w.school('whale', [[(t, o) => o.set(-9 * Math.cos(t * .05), y + 6 + .5 * Math.sin(t * .07), 7 * Math.sin(t * .05) - 5.5), 10.5, .8]], { fog: .02 });
}

// ---- out in the open water, over and round all the buildings (places/dive.js). Every way there goes over the roofs, because `roof` lifts it
export function campus(ctx, { roof, sun }) {
  const eye = { on: false, p: V(), look: V() }; ctx.tick.push((t, camera) => { eye.on = !!camera; if (camera) { eye.p.setFromMatrixPosition(camera.matrixWorld); eye.look.setFromMatrixColumn(camera.matrixWorld, 2).negate(); } });
  const w = waters({ ...ctx, sun, open: { roof, eye } }), rnd = rng(311), loop = (x, z, rx, rz, turn, y, v, ph, bob = .35) => { const c = Math.cos(turn), s = Math.sin(turn); return (t, o) => { const a = ph + v * t + .14 * Math.sin(t * .13 + ph * 3), k = 1 + .1 * Math.sin(t * .09 + ph * 2), X = Math.sin(a) * rx * k, Z = -Math.cos(a) * rz * k; return o.set(x + X * c + Z * s, y + bob * Math.sin(t * .23 + ph * 2.3), z - X * s + Z * c); }; };
  // the small ones, each lot at home over one roof or reef: [x, z, how far round, how high, how many]
  const homes = [[-14.3, -2.6, 4.6, 5.2, 7], [0, -6.4, 3.4, 4.4, 7], [-21.8, -6.8, 3.6, 4.6, 6], [-28, -6.8, 3.6, 4.9, 5], [11.8, -2.6, 3.8, 5.3, 7], [-6.6, -2.6, 2.6, 3.4, 4], [5.6, -2.6, 2.4, 3.4, 4], [0, -12.6, 3.4, 1.6, 6], [-13, -11.5, 4.2, 1.5, 6], [-24, 1, 4, 1.5, 5], [12, -10.6, 3.6, 1.6, 5]], l = {}; let n = 0;
  for (const [x, z, r, y, m] of homes) for (let i = 0; i < m; i++, n++) { const kind = ['clown', 'angel', 'snapper', 'tang'][(n * 7 + (n >> 2)) % 4], R = r * (.45 + rnd() * .75); (l[kind] ||= []).push([loop(x + rnd() - .5, z + rnd() - .5, R, R * (.6 + rnd() * .5), rnd() * 3, y + rnd() * 1.3, (n % 3 ? 1 : -1) * (.3 + rnd() * .2) / R, i / m * 6.28 + rnd(), .25), { clown: .42, angel: .55, snapper: .6, tang: .5 }[kind] * (.8 + rnd() * .4)]); } for (const k in l) w.school(k, l[k]);
  // two silver shoals: one goes the length of the buildings and back, over the bar and the lobby's glass, and one round the listening room
  w.shoal(58, loop(-9, -4.4, 15, 4.6, .06, 6.6, .05, 1.2, .5), [-9, 0, -4.4], { long: 7, wide: 1.5, tall: .8 }); w.shoal(34, loop(8.5, -5, 8, 6.5, .3, 5.6, -.085, 4), [8.5, 0, -5], { long: 5 });
  w.school('turtle', [[loop(-4, -4.6, 9.5, 5.2, -.2, 6.2, .055, 3.6), 1.35, 1.5], [loop(-22, -4, 9, 7.5, .3, 5.8, -.06, 1), 1.15, 1.5]]); w.school('ray', [[loop(3, -9, 13, 6.2, .1, 5.6, .05, .4, .8), 2, 1.6], [loop(-16, -14.4, 13, 3.6, -.05, 1.2, -.055, 2, .3), 1.7, 1.4]]);
  w.school('shark', [[loop(-6, -6.2, 26, 12.2, .02, 3.4, .036, 5.6, .7), 2.1, 1.3], [loop(-5, -13, 21, 8.5, -.08, 6.4, -.04, .6, 1.2), 1.75, 1.3]]); // blacktip reef sharks. One goes round it all, and one comes in over the drop-off and across the roofs
  w.school('whale', [[loop(-7, -6.8, 27, 7.6, .05, 12.1, .03, 5.2, .7), 11.5, .8]]);
  w.bubbles([[-9.1, 3.8], [1.9, -9.6], [16.8, -4.4], [-25.6, -11]], -.6, 15.6, 44); return w;
}
