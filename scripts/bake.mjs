// Works out the light in the room and saves it to src/light/<place>.bin. Run with: npm run bake -- bar whiskey
// A room that can be set out in more than one way is done once for each: npm run bake -- bar whiskey den
// Direct light with soft shadows from every lamp, then two bounces gathered over the hemisphere,
// so colour spills from the velvet, the lit cabinets and the windows onto whatever is near them.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { HONEY } from '../src/moods.js';
import { PLACES } from '../src/places/index.js';
const SCENE = process.argv[2];
if (isMainThread && !PLACES[SCENE]) { console.log(`Which place? npm run bake -- ${Object.keys(PLACES).join(' | ')}`); process.exit(1); }
const MOOD = process.argv[3], MOODS = Object.keys(PLACES[SCENE]().moods || {}); if (MOODS.length && !MOODS.includes(MOOD)) { console.log(`Which lighting? npm run bake -- ${SCENE} ${MOODS.join(' | ')}`); process.exit(1); }
const PLACE = PLACES[SCENE](MOOD), PLANS = PLACE.plans || [], PLAN = process.argv[4] || PLANS[0], gone = (q) => PLANS.some((s) => s !== PLAN && (q === s || q.startsWith(`${s}:`))); // gone: belongs to another setting, so it neither shines, throws a shadow nor is lit
if (process.argv[4] && !PLANS.includes(PLAN)) { console.log(`Set out how? ${PLANS.join(' | ') || 'It is only ever set out one way.'}`); process.exit(1); }
PLACE.b.lamps = PLACE.b.lamps.filter((l) => !gone(l.set || ''));

const EXPOSURE = PLACE.exposure || 2, SHADOW = Number(process.env.SHADOW || 6), FILL = PLACE.fill || [.035, .03, .032], DEEP = PLACE.deep || 1, RAYS = Number(process.env.RAYS || 72);
const TONE = PLACE.moods?.[MOOD].tone; if (TONE) for (const l of PLACE.b.lamps) l.c = l.c.map((v, i) => v * TONE[i]); // a lighting can give every lamp its own colour
const { b, sun, sky, selfLit: skip } = PLACE, parts = b.merge(), names = Object.keys(parts);
let NV = 0; const start = {}; for (const n of names) { start[n] = NV; NV += parts[n].pos.length / 3; }
const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), mix = new Float32Array(NV * 4), idxs = [];
for (const n of names) { const p = parts[n], s = start[n]; pos.set(p.pos, s * 3); nor.set(p.nor, s * 3); mix.set(p.mix, s * 4); if (!n.startsWith('cover:') && !gone(n)) for (const i of p.idx) idxs.push(i + s); } // the wall that comes down over the screen is lit where it ends up, but throws no shadow, since it is not always there
// Amber lamps on teal paint give olive green. So where the lamps have a tone, anything cooler than it is warm goes most of the way to a warm grey.
// What stands out in the water (the submarine and the reef past the bar's portholes) turns amber with the sea instead, the way src/sea/honey.js does it.
if (TONE) for (let v = 0; v < NV; v++) { const c = mix.subarray(v * 4, v * 4 + 3); if (PLACE.moods[MOOD].honey && mix[v * 4 + 3] && skip?.(pos[v * 3], pos[v * 3 + 2])) { const l = .3 * c[0] + .5 * c[1] + .2 * c[2]; c.set(HONEY[0].map((v, i) => v * l + HONEY[1][i] * l * l)); continue; } if (Math.max(c[1], c[2]) <= c[0]) continue; const l = .35 * c[0] + .45 * c[1] + .2 * c[2]; [1.25, 1, .8].forEach((k, i) => { c[i] += (l * k - c[i]) * .8; }); }
// the colour of these lives in their pictures, so give the bounce a fair average
const AVG = { labels: [.35, .28, .2], arcade: [.5, .35, .2], top_oym: [.8, .75, .62], top_type: [.7, .75, .65], rug: [.3, .1, .05], carpet: [.22, .08, .06], books: [.2, .11, .07], cases: [.16, .12, .1], quilt: [.5, .3, .18] }; for (const n of names) { const c = AVG[n.split(':').at(-1)]; if (c) for (let i = start[n]; i < start[n] + parts[n].pos.length / 3; i++) mix.set(c, i * 4); }

if (isMainThread) {
  const t0 = Date.now(), lit = new Float32Array(new SharedArrayBuffer(NV * 12)), a = new Float32Array(new SharedArrayBuffer(NV * 12)), c = new Float32Array(new SharedArrayBuffer(NV * 12)), next = new Int32Array(new SharedArrayBuffer(4));
  const n = availableParallelism(), ws = Array.from({ length: n }, () => new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: { lit, a, c, next } }));
  const pass = (k) => { next[0] = 0; return Promise.all(ws.map((w) => new Promise((ok, no) => { w.once('message', ok); w.once('error', no); w.postMessage(k); }))); };
  await pass('direct'); console.log(`direct light ${((Date.now() - t0) / 1000).toFixed(0)}s`); await pass('bounce1'); await pass('bounce2'); ws.forEach((w) => w.terminate());
  // the floor under something that swings away: it borrows the light in front of it, or its own shadow would stay behind
  if (PLACE.under && parts.floor) { const [x0, z0, x1, z1] = PLACE.under, s = start.floor, e = s + parts.floor.pos.length / 3, at = (v, k) => pos[v * 3 + k]; for (let v = s; v < e; v++) if (at(v, 0) >= x0 && at(v, 0) <= x1 && at(v, 2) >= z0 && at(v, 2) <= z1) { let near = v, best = 9; for (let q = s; q < e; q++) { const d = Math.hypot(at(q, 0) - x0, at(q, 1) - at(v, 1), at(q, 2) - at(v, 2)); if (at(q, 0) < x0 && nor[q * 3 + 1] === nor[v * 3 + 1] && d < best) { best = d; near = q; } } for (let k = 0; k < 3; k++) { lit[v * 3 + k] = lit[near * 3 + k]; c[v * 3 + k] = c[near * 3 + k]; } } }
  const out = []; for (const name of names) { if (name === 'ghost') continue; const s = start[name], m = parts[name].pos.length / 3, u = new Uint8Array(m * 3); if (!gone(name)) for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) { const v = s + i, base = AVG[name.split(':').at(-1)] ? 1 : mix[v * 4 + k], e = mix[v * 4 + 3], L = lit[v * 3 + k] + c[v * 3 + k] + FILL[k]; u[i * 3 + k] = Math.round(255 * Math.pow(1 - Math.exp(-EXPOSURE * base * (L + e)), DEEP / 2.2)); } out.push(u); }
  writeFileSync(new URL(`../src/light/${SCENE}${PLAN === PLANS[0] ? '' : '-' + PLAN}${MOOD ? '@' + MOOD : ''}.bin`, import.meta.url), gzipSync(Buffer.concat(out), { level: 9 })); console.log(`${SCENE} ${MOOD || ''} ${PLAN || ''}: ${NV} points, ${idxs.length / 3} triangles, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} else {
  const { lit, a, c, next } = workerData, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idxs); const bvh = new MeshBVH(g, { indirect: true }), I = g.index.array, ray = new THREE.Ray();
  const dirs = Array.from({ length: RAYS }, (_, i) => { const r = Math.sqrt((i + .5) / RAYS), t = i * 2.399963; return [r * Math.cos(t), r * Math.sin(t), Math.sqrt(1 - r * r)]; }), jit = Array.from({ length: SHADOW }, (_, i) => { const y = 1 - 2 * (i + .5) / SHADOW, r = Math.sqrt(1 - y * y), t = i * 2.4; return [r * Math.cos(t), y, r * Math.sin(t)]; });
  const N = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), O = new THREE.Vector3(), Q = new THREE.Vector3(), E1 = new THREE.Vector3(), E2 = new THREE.Vector3();
  const setup = (v) => { N.fromArray(nor, v * 3).normalize(); O.fromArray(pos, v * 3).addScaledVector(N, .006); };
  const kind = (v) => names.find((n) => v < start[n] + parts[n].pos.length / 3), direct = (v) => { setup(v); const L = [0, 0, 0], mine = kind(v); for (const l of b.lamps) { if (l.only && !mine.startsWith(l.only)) continue; let got = 0; for (const j of jit) { Q.set(l.p[0] + j[0] * l.spread - O.x, l.p[1] + j[1] * l.spread - O.y, l.p[2] + j[2] * l.spread - O.z); const d = Q.length(); Q.divideScalar(d); const nd = Q.dot(N); if (nd <= 0) continue; let f = nd / (d * d + .12); if (l.down) f *= Math.max(0, Q.y) ** 3; if (f * Math.max(...l.c) < .0015) continue; ray.origin.copy(O); ray.direction.copy(Q); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, d); if (!h) got += f; } for (let k = 0; k < 3; k++) L[k] += l.c[k] * got / SHADOW; } if (sun) { let got = 0; for (const j of jit) { Q.set(sun.dir[0] + j[0] * sun.soft, sun.dir[1] + j[1] * sun.soft, sun.dir[2] + j[2] * sun.soft).normalize(); const nd = Q.dot(N); if (nd <= 0) continue; ray.origin.copy(O); ray.direction.copy(Q); if (!bvh.raycastFirst(ray, THREE.DoubleSide)) got += nd; } for (let k = 0; k < 3; k++) L[k] += sun.color[k] * got / SHADOW; } lit.set(L, v * 3); };
  const gather = (v, src, dst) => { setup(v); T.set(Math.abs(N.y) > .9 ? 1 : 0, Math.abs(N.y) > .9 ? 0 : 1, 0).cross(N).normalize(); U.crossVectors(N, T); const L = [0, 0, 0]; for (const [x, y, z] of dirs) { ray.origin.copy(O); ray.direction.set(T.x * x + U.x * y + N.x * z, T.y * x + U.y * y + N.y * z, T.z * x + U.z * y + N.z * z); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) { if (sky) { const t = Math.max(0, ray.direction.y), s = ray.direction.y < 0 ? sky.sea : null; for (let k = 0; k < 3; k++) L[k] += s ? s[k] : sky.low[k] * (1 - t) + sky.high[k] * t; } continue; } const i = h.faceIndex * 3, A = I[i], B = I[i + 1], C = I[i + 2]; E1.fromArray(pos, B * 3).sub(Q.fromArray(pos, A * 3)); E2.fromArray(pos, C * 3).sub(Q); if (E1.cross(E2).dot(ray.direction) > 0 && mix[A * 4 + 3] === 0) continue; for (let k = 0; k < 3; k++) { let r = 0; for (const w of [A, B, C]) r += mix[w * 4 + k] * (lit[w * 3 + k] + (src ? src[w * 3 + k] : 0) + mix[w * 4 + 3]); L[k] += r / 3; } } for (let k = 0; k < 3; k++) dst[v * 3 + k] = L[k] / RAYS; };
  const idle = new Uint8Array(NV); for (const n of names) if (gone(n)) idle.fill(1, start[n], start[n] + parts[n].pos.length / 3);
  parentPort.on('message', (k) => { for (;;) { const s = Atomics.add(next, 0, 512); if (s >= NV) break; for (let v = s; v < Math.min(NV, s + 512); v++) if (skip?.(pos[v * 3], pos[v * 3 + 2]) && mix[v * 4 + 3] || idle[v]) continue; else k === 'direct' ? direct(v) : k === 'bounce1' ? gather(v, null, a) : gather(v, a, c); } parentPort.postMessage('ok'); });
}
