// Shapes the people you can meet and works out their light, then packs them into src/crew.bin. Run with: npm run crew
import { writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import * as THREE from 'three';
import { PEOPLE, hand, face, HAIR, BEARD, GLASSES, up, EARS, TOP, BUILD } from './crew/people.js'; import { Figure, later } from './crew/low.js';
const LIPS = -6.4, step = THREE.MathUtils.smoothstep, q = new THREE.Vector3(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Where a corner goes when the mouth is open, and when the eyes are shut. Both are straight down, in centimetres.
const nudge = (face) => { const back = face.clone().invert(); return (t, at) => {
  if (t.part !== 'head' || t.still) return [0, 0];
  if (t.eye) { q.copy(at).applyMatrix4(t.eye.clone().invert()); return [0, t.lid ? .95 : Math.max(0, (q.y + .45) * .93)]; }
  const p = at.clone().applyMatrix4(back), mid = t.q.reduce((a, v) => a + q.copy(v).applyMatrix4(back).y / 3, 0), x = Math.abs(p.x), corner = 1 - step(x, 1.2, 2.7), front = step(p.z, 3.4, 7) * (1 - step(x, 1.8, 6) * .75); // most in the middle, none at the neck or the ears
  if (t.seam) return [1.25 * step(-p.y, 6.42, 6.5) * corner, 0]; // the line between the lips stretches into the open mouth
  if (Math.abs(p.y - LIPS) < .12 && x < 2.4) return [mid < LIPS ? 1.25 * corner : 0, 0]; // where the lips meet, the lower one goes and the upper one stays
  return [1.25 * step(-p.y, -LIPS, 7.5) * front, 0];
}; };
const chunks = [], head = {}; let at = 0; const add = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); const o = at; at += b.length + pad; return [o, a.length]; };
const pack = (m) => Object.fromEntries(Object.entries(m).map(([k, g]) => [k, { pos: add(Int16Array.from(g.pos, (v) => Math.round(v * 200))), col: add(Uint8Array.from(g.col, (v) => Math.round(255 * clamp(v, 0, 1) ** (1 / 2.2)))), ...(k === 'head plain' && { move: add(Uint8Array.from(g.move, (v) => Math.round(clamp(v, 0, 2.5) * 100))) }) }]));
for (const [name, make] of Object.entries(PEOPLE)) {
  const p = make(), o = head[name] = { ...pack(p.F.bake(0, nudge(p.F.face))), window: p.helmet && { r: p.helmet.win, z: p.helmet.zW + .5 } }; let n = p.F.t.length;
  for (const [side, s] of [['right', 1], ['left', -1]]) for (const how of ['open', 'hold', 'pad']) { const F = new Figure(); F.part = `${side} ${how}`; hand(F, { side: s, [how]: true, ...p.hands }); Object.assign(o, pack(F.bake())); if (how === 'open') n += F.t.length; }
  console.log(`${name}: ${n} triangles`);
}
// The parts of a look of your own. Their colors come later (src/friend.js), so what is kept is the light that falls on each, and which color goes there.
// The face is lit once for every hair style, because hair throws a shadow on it. Everything else is lit once.
const lit = (g) => add(Uint8Array.from(g.light, (v) => Math.round(255 * Math.sqrt(clamp(v, 0, 2) / 2)))), part = (g) => ({ pos: add(Int16Array.from(g.pos, (v) => Math.round(v * 200))), slot: add(Uint8Array.from(g.slot)), light: lit(g), ...(g.move.some((v) => v > 0) && { move: add(Uint8Array.from(g.move, (v) => Math.round(clamp(v, 0, 2.5) * 100))) }) });
const figure = (gender, ...more) => { const F = new Figure(); F.layer = 'base '; const f = face(F, gender); for (const [layer, go] of more) { F.layer = `${layer} `; go(F, f); } return F.bake(0, nudge(F.face)); }, only = (out, layer) => Object.fromEntries(Object.entries(out).filter(([k]) => k.split(' ')[1] === layer).map(([k, g]) => [`${k.split(' ')[0]} ${layer} ${k.split(' ')[2]}`, part(g)]));
const own = head.own = { base: {}, lights: {}, hair: {}, beard: {}, glasses: {}, up: {}, ears: {}, top: {}, hands: {} };
for (const g of ['f', 'm']) {
  own.lights[g] = {}; own.hair[g] = {}; own.beard[g] = {}; own.glasses[g] = {}; own.up[g] = {}; own.ears[g] = {}; own.top[g] = {};
  for (const [k, make] of Object.entries(HAIR)) { const out = figure(g, ['hair', make]), base = out['head base plain']; own.base[g] ||= part(base); own.lights[g][k] = lit(base); own.hair[g][k] = only(out, 'hair'); own.up[g][k] = only(figure(g, ['hair', make], ['wear', up(k)]), 'wear'); }
  for (const [k, make] of Object.entries(BEARD)) own.beard[g][k] = only(figure(g, ['beard', make]), 'beard');
  for (const [k, make] of Object.entries(GLASSES)) own.glasses[g][k] = only(figure(g, ['hair', HAIR.bald], ['wear', make]), 'wear');
  for (const [k, make] of Object.entries(EARS)) own.ears[g][k] = only(figure(g, ['hair', HAIR.bald], ['ears', make]), 'ears');
  for (const [k, make] of Object.entries(TOP)) own.top[g][k] = only(figure(g, ['hair', HAIR.short], ['top', (F) => { F.part = 'chest'; make(F, ...BUILD[g]); }]), 'top');
}
for (const [side, s] of [['right', 1], ['left', -1]]) for (const how of ['open', 'hold', 'pad']) { const F = new Figure(), k = `${side} ${how}`; F.part = k; hand(F, { side: s, [how]: true, skin: later('skin'), cuff: later('cuff'), trim: later('trim'), stripe: later('stripe') }); own.hands[`${k} plain`] = part(F.bake()[`${k} plain`]); }
const H = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(H.length); const file = gzipSync(Buffer.concat([len, H, Buffer.alloc((4 - H.length % 4) % 4), ...chunks]), { level: 9 }); writeFileSync(new URL('../src/crew.bin', import.meta.url), file); console.log(`${(file.length / 1024).toFixed(0)} KB`);
