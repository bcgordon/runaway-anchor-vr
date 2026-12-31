// Shapes the people you can meet, rounds them off and works out their light, then packs them into src/crew.bin. Run with: npm run crew
import { writeFileSync } from 'node:fs'; import { availableParallelism } from 'node:os'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { gzipSync } from 'node:zlib'; import * as THREE from 'three';
import { PEOPLE, hand, arm, face, HAIR, BEARD, GLASSES, up, EARS, TOP, BUILD } from './crew/people.js'; import { Figure, SLOT, later } from './crew/low.js'; import { WIDE } from '../src/looks.js'; import { solid, shine, thin } from './crew/soft.js';
const LIPS = -6.4, step = THREE.MathUtils.smoothstep, q = new THREE.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Where a corner goes when the mouth is open, and when the eyes are shut. Both are straight down, in centimetres.
const along = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); };
const nudge = (face) => { const back = face.clone().invert(); return (t, at) => {
  if (t.part !== 'head' || t.still || t.kind === 'glasses') return [0, 0];
  if (t.eye) { // the upper lid comes down to the lower one, the lashes with it, and what is behind them is pressed flat
    q.copy(at).applyMatrix4(t.eye.clone().invert()); const { rim, lash, lid } = t.eye.arcs, low = along(rim, q.x); if (t.lid) { const y = along(lid, q.x); return [0, THREE.MathUtils.lerp(y - .3 - low, .25, step(q.y, y - .45, y + .45))]; } return [0, Math.max(0, t.lash ? along(lash, q.x) - low + (q.y - along(lash, q.x)) * .5 : (q.y - low + .06) * .98)]; }
  const p = at.clone().applyMatrix4(back), x = Math.abs(p.x), corner = 1 - step(x, 1.2, 2.7), chin = step(p.z, 3.4, 7), jaw = step(-p.y, -LIPS, 7.5) * (1 - step(x, 1.8, 6) * .75); // most in the middle, none at the neck or the ears
  if (t.seam) return [1.12 * step(-p.y, 6.42, 6.5) * corner, 0]; // the line between the lips stretches into the open mouth
  return [1.25 * chin * (t.low ? Math.max(corner, jaw) : jaw), 0]; // the lower lip goes and the upper one stays, though they meet
}; };
// Numbers next to each other are much alike, so what is kept is how each differs from the one before, one kind at a time: that packs far smaller. src/friend.js puts them back.
const chunks = [], head = {}; let at = 0; const add = (b, n = b.length) => { const pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); const o = at; at += b.length + pad; return [o, n]; };
const bytes = (rows, wide) => { const n = rows.length, b = Buffer.alloc(n * wide); for (let k = 0; k < wide; k++) for (let i = 0, was = 0; i < n; i++) { b[k * n + i] = rows[i][k] - was & 255; was = rows[i][k]; } return add(b); };
const words = (rows, wide) => { const n = rows.length, b = Buffer.alloc(n * wide * 2); for (let k = 0; k < wide; k++) for (let i = 0, was = 0; i < n; i++) { const d = rows[i][k] - was, z = (d << 1 ^ d >> 31) & 65535; b[k * n * 2 + i] = z & 255; b[k * n * 2 + n + i] = z >> 8; was = rows[i][k]; } return add(b); };
const shape = ({ index, rows }) => ({ n: rows.length, index: words([...index].map((k) => [k]), 1), pos: words(rows.map((r) => r.p.map((v) => Math.round(v * 200))), 3), ...(rows.some((r) => r.move.some((v) => v > 0)) && { move: bytes(rows.map((r) => r.move.map((v) => Math.round(clamp(v, 0, 2.5) * 100))), 2) }) });
const color = ({ rows }) => ({ col: bytes(rows.map((r) => [0, 1, 2].map((k) => Math.round(255 * clamp(r.L[0][k] + r.L[0][3] * [1, .9, .75][k], 0, 1) ** (1 / 2.2)))), 3) });
const bake = async (T, among) => thin(T, [shine(T, among)]), HANDS = [['right', 1], ['left', -1]].flatMap(([side, s]) => ['open', 'hold', 'pad', 'point', 'up', 'loose'].map((how) => [`${side} ${how}`, { side: s, how }]));
const hands = async (more) => { const o = {}; for (const [k, how] of HANDS) { const F = new Figure(); F.part = k; F.kind = 'hand'; hand(F, { ...how, ...more }); Object.assign(o, await bake(solid(F))); } return o; };
const arms = async (of, w) => { const F = new Figure(); F.kind = 'arm'; for (const side of ['right', 'left']) { F.part = `arm ${side}`; arm(F, of, w); } const T = solid(F); return Object.assign({}, ...await Promise.all(['right', 'left'].map((side) => bake(T.filter((t) => t.part === `arm ${side}`))))); };

// The slow part, cut into jobs that run side by side.
const LAYERS = { hair: HAIR, beard: BEARD, glasses: GLASSES, ears: EARS, top: TOP }, bases = {}, base = (g) => (bases[g] ||= (() => { const F = new Figure(); F.layer = 'base '; const H = face(F, g), move = nudge(F.face); return { T: solid(F, move), wear(layer, go, kind = layer) { const F = new Figure(); F.layer = `${layer} `; F.kind = kind; go(F, H); return solid(F, move); } }; })());
async function job([what, g, k]) {
  if (what === 'crew') { const p = PEOPLE[g](); return { m: { ...await bake(solid(p.F, nudge(p.F.face))), ...await hands(p.hands), ...await arms(p.hands, WIDE[g]) }, window: p.helmet && { r: p.helmet.win, z: p.helmet.zW + .5 } }; }
  if (what === 'hands') return { m: await hands({ skin: later('skin') }) };
  if (what === 'arms') return { m: await arms({ cuff: later('cuff'), trim: later('trim'), stripe: later('stripe') }, WIDE[g]) };
  const { T: head, wear } = base(g), make = LAYERS[what][k];
  if (what === 'hair') { const T = wear('hair', make), all = [...head, ...T], glasses = wear('wear', up(k), 'glasses'); return { m: await bake(T, all), up: await bake(glasses, [...all, ...glasses]), face: shine(head, all) }; } // with it, glasses pushed up into it, and the face under it
  const T = what === 'top' ? wear('top', (F) => { F.part = 'chest'; make(F, ...BUILD[g]); }) : what === 'glasses' ? wear('wear', make, 'glasses') : wear(what, make); return { m: await bake(T, [...head, ...(what === 'top' ? wear('hair', HAIR.short) : []), ...T]) };
}
if (!isMainThread) { parentPort.on('message', async ([i, j]) => parentPort.postMessage([i, await job(j)])); await new Promise(() => {}); }
const jobs = [...Object.keys(PEOPLE).map((n) => ['crew', n]), ['hands'], ['arms', 'f'], ['arms', 'm'], ...['f', 'm'].flatMap((g) => Object.entries(LAYERS).flatMap(([what, of]) => Object.keys(of).map((k) => [what, g, k])))], done = [];
await new Promise((ok, no) => { let next = 0, left = jobs.length; for (let n = 0; n < Math.min(8, availableParallelism()); n++) { const w = new Worker(new URL(import.meta.url)), go = () => { if (next < jobs.length) w.postMessage([next, jobs[next++]]); else w.terminate(); }; w.on('error', no); w.on('message', ([i, r]) => { done[i] = r; if (!--left) ok(); go(); }); go(); } });
const got = (...j) => done[jobs.findIndex((q) => q.join() === j.join())], whole = (m) => Object.values(m).reduce((a, g) => a + g.index.length / 3, 0), sizes = {};
for (const name of Object.keys(PEOPLE)) { const { m, window } = got('crew', name); head[name] = { ...Object.fromEntries(Object.entries(m).map(([k, g]) => [k, { ...shape(g), ...color(g) }])), window }; sizes[name] = whole(Object.fromEntries(Object.entries(m).filter(([k]) => !/hold|pad|point|up|loose/.test(k)))); }

// The parts of a look of your own. Their colors come later (src/friend.js), so what is kept is the light that falls on each, and which color goes there.
// The face is lit once for every hair style, because hair throws a shadow on it. Everything else is lit once.
const lit = (rows, k = 0) => bytes(rows.map((r) => r.L[k].map((v) => Math.round(255 * Math.sqrt(clamp(v, 0, 2) / 2)))), 4), slot = (rows) => bytes(rows.map((r) => [r.w < .004 ? r.slot : (r.slot === SLOT.skin ? 16 : 136) + Math.round(Math.min(1, r.w) * 119)]), 1); // 16 and up: skin on its way to lip. 136 and up: hair on its way to gray
const parts = (m) => Object.fromEntries(Object.entries(m).map(([k, g]) => [k, { ...shape(g), slot: slot(g.rows), light: lit(g.rows) }])), own = head.own = { base: {}, lights: {}, hair: {}, beard: {}, glasses: {}, up: {}, ears: {}, top: {}, hands: {}, arms: {} };
for (const g of ['f', 'm']) {
  const skin = (await thin(base(g).T, Object.keys(HAIR).map((k) => got('hair', g, k).face)))['head base plain']; own.base[g] = { ...shape(skin), slot: slot(skin.rows) }; own.lights[g] = Object.fromEntries(Object.keys(HAIR).map((k, i) => [k, lit(skin.rows, i)])); sizes[`face ${g}`] = skin.index.length / 3;
  for (const [what, of] of Object.entries(LAYERS)) { own[what][g] = {}; if (what === 'hair') own.up[g] = Object.fromEntries(Object.keys(of).map((k) => [k, parts(got(what, g, k).up)])); for (const k of Object.keys(of)) { const { m } = got(what, g, k); own[what][g][k] = parts(m); sizes[`${what} ${g} ${k}`] = whole(m); } }
}
for (const g of ['f', 'm']) own.arms[g] = parts(got('arms', g).m); Object.assign(own.hands, parts(got('hands').m)); sizes['two hands'] = whole(got('hands').m) / 6;
console.log(`Triangles: ${Object.entries(sizes).map(([k, n]) => `${k} ${n}`).join(', ')}`);
const J = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(J.length); const file = gzipSync(Buffer.concat([len, J, Buffer.alloc((4 - J.length % 4) % 4), ...chunks]), { level: 9 }); writeFileSync(new URL('../src/crew.bin', import.meta.url), file); console.log(`${(file.length / 1024).toFixed(0)} KB`);
