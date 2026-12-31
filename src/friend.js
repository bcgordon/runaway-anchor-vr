import * as THREE from 'three';
import data from './crew.bin?inline';
import { canvas, texture } from './paint.js'; import { POSES } from './signs.js'; import { CREW, EYES, SHOULDER, SKINS, TINTS, TOPS, parse, wideOf } from './looks.js';

// Somebody else in the room with you: a head, a chest, two hands that go where theirs go, and sleeves that stop halfway down the upper arm. Nothing is drawn between those and the hands. People of our own, shaped by scripts/crew.mjs.
let file = null; const read = () => (file ||= new Response(new Blob([Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

let soft = null; const shadow = () => { if (soft) return soft; const [c, g] = canvas(256, 256), q = g.createRadialGradient(128, 128, 4, 128, 128, 128); q.addColorStop(0, 'rgba(14,6,2,.5)'); q.addColorStop(.5, 'rgba(14,6,2,.24)'); q.addColorStop(1, 'rgba(14,6,2,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return (soft = texture(c)); };
const pane = () => { const [c, g] = canvas(128, 128), l = g.createLinearGradient(0, 0, 128, 110); for (const [a, o] of [[0, .05], [.2, .05], [.24, .26], [.32, .2], [.36, .03], [.42, .1], [.46, .02], [1, .04]]) l.addColorStop(a, `rgba(240,255,252,${o})`); g.fillStyle = l; g.fillRect(0, 0, 128, 128); return texture(c); };

const V = (...a) => new THREE.Vector3(...a), HALF = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);
const SIGHT = V(0, .007, .088), NECK = V(0, -.15, -.03); // from the middle of the head: where its eyes are, and where it turns on the neck
const DOWN = V(0, -1, 0), WRIST = V(0, -.055, 0), UPPER = .27, FORE = .25; // an arm that isn't all there: which way a sleeve hangs, where the wrist is in a hand, and how long the two halves would be
// How a hand sits on a controller. The headset gives the middle of the fist, the way the thumb points, and the way the palm faces.
export const GRIP = [1, -1].map((s) => new THREE.Matrix4().makeBasis(V(0, 0, -s), V(0, -1, 0), V(-s, 0, 0)).multiply(new THREE.Matrix4().makeTranslation(0, -.012, -.036)));
const REST = [1, -1].map((s) => ({ p: V(-s * .23, -.45, .13), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(2.15, s * .2, 0, 'YXZ')) })); // hands with nothing to follow hang at the sides, as on a laptop

async function open(look) {
  const f = await read(), n = new DataView(f).getUint32(0, true), all = JSON.parse(new TextDecoder().decode(new Uint8Array(f, 4, n))), at = 4 + n + (4 - n % 4) % 4, get = (T, [o, l]) => new T(f, at + o, l), mix = parse(look); if (!mix) return { kit: all[CREW.includes(look) ? look : 'reader'], get };
  const { gender: g, hair, beard, glasses, ears, top } = mix, own = all.own; return { kit: { 'head base plain': { ...own.base[g], light: own.lights[g][hair] }, ...own.hair[g][hair], ...own.beard[g][beard], ...(glasses === 'up' ? own.up[g][hair] : own.glasses[g][glasses]), ...own.ears[g][ears], ...own.top[g][top], ...own.hands, ...own.arms[g] }, get, paints: paints(mix) }; // a look of your own, put together from its parts
}
// The colors of a look, in the order of SLOT in scripts/crew/low.js. The first is for what always has the same color.
const GRAY = new THREE.Color(0xa39a90).toArray(), paints = ({ skin, eyes, tint, top }) => { const c = (h) => new THREE.Color(h), [s, l] = SKINS[skin], [cuff, trim, stripe = cuff] = TOPS[top]; return [c(0xffffff), c(s), c(l).lerp(c(s), .55), c(s).lerp(c(l), .22), c(TINTS[tint][0]), c(EYES[eyes][0]), c(cuff), c(trim), c(stripe)].map((x) => x.toArray()); };
// Every number in the file is how much more or less it is than the one before it, one kind at a time (see scripts/crew.mjs). These add them up again.
const words = (b, n, wide, out) => { for (let k = 0; k < wide; k++) for (let i = 0, v = 0, o = k * n * 2; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; v += z >> 1 ^ -(z & 1); out[i * wide + k] = v; } return out; };
const bytes = (b, n, wide) => { const out = new Uint8Array(n * wide); for (let k = 0; k < wide; k++) for (let i = 0, v = 0; i < n; i++) out[i * wide + k] = v = v + b[k * n + i] & 255; return out; };
const shape = (get, { n, index, pos, col, slot, light }, paints) => {
  const g = new THREE.BufferGeometry(), c = new Float32Array(n * 3); g.setIndex(new THREE.BufferAttribute(words(get(Uint8Array, index), index[1] / 2, 1, new Uint16Array(index[1] / 2)), 1)); g.setAttribute('position', new THREE.BufferAttribute(words(get(Uint8Array, pos), n, 3, new Float32Array(n * 3)).map((v) => v / 2e4), 3));
  if (col) bytes(get(Uint8Array, col), n, 3).forEach((v, i) => { c[i] = (v / 255) ** 2.2; });
  else { // 16 and up: skin on its way to the color of the lips. 136 and up: hair on its way to gray
    const L = bytes(get(Uint8Array, light), n, 4), S = bytes(get(Uint8Array, slot), n, 1), lin = (v) => (v / 255) ** 2 * 2; for (let i = 0; i < n; i++) { const s = S[i], [p, to, w] = s < 16 ? [paints[s], paints[s], 0] : s < 136 ? [paints[1], paints[2], (s - 16) / 119] : [paints[4], GRAY, (s - 136) / 119], shine = lin(L[i * 4 + 3]); for (let k = 0; k < 3; k++) c[i * 3 + k] = Math.min(1, (p[k] + (to[k] - p[k]) * w) * lin(L[i * 4 + k]) + shine * [1, .9, .75][k]); } }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};

// Only somebody's hands, right then left: your own, which you see whether or not anyone is with you (src/hands.js).
export async function pair(look) {
  const { kit, get, paints } = await open(look), mat = new THREE.MeshBasicMaterial({ vertexColors: true }), hands = ['right', 'left'].map((side) => { const g = new THREE.Group(); g.name = `${side} hand`; for (const how of POSES) { const m = new THREE.Mesh(shape(get, kit[`${side} ${how} plain`], paints), mat); m.name = how; g.add(m); } return g; }), pads = ['right', 'left'].map((side) => new THREE.Mesh(shape(get, kit[`${side} pad plain`], paints), mat)); // pads: closed round a game controller, in its own space (src/gamepad.js)
  return { hands, pads, mat, dispose() { for (const m of pads) { m.removeFromParent(); m.geometry.dispose(); } for (const g of hands) { g.removeFromParent(); for (const m of g.children) m.geometry.dispose(); } mat.dispose(); } };
}

// Every shape a look is made of, by name, and its paint: for a crowd, where each person is put into one shape (src/oym/crowd.js). `shift` is how far the mouth and the eyelids move.
export async function pieces(look) {
  const { kit, get, paints } = await open(look); return Object.entries(kit).filter(([k]) => k !== 'window' && !k.includes(' pad ')).map(([name, d]) => ({ name, geo: shape(get, d, paints), shift: d.move ? bytes(get(Uint8Array, d.move), d.n, 2) : null }));
}

// bare: only how they move, without the shapes
export async function person(look, env, { bare = false } = {}) {
  const { kit, get, paints } = bare ? { kit: {} } : await open(look);
  const group = new THREE.Group(), head = new THREE.Group(), chest = new THREE.Group(), hands = [new THREE.Group(), new THREE.Group()], wide = wideOf(look), arms = [1, -1].map((s) => { const g = new THREE.Group(); g.position.set(-s * SHOULDER[0] * wide, SHOULDER[1], SHOULDER[2]); return g; }), move = { value: new THREE.Vector2() }, mats = [], own = []; group.name = `person ${look}`; group.add(head, chest, ...hands); chest.add(...arms);
  const made = {}; for (const k of Object.keys(kit)) {
    if (k === 'window' || k.includes(' pad ')) continue; const [part, a, b] = k.split(' '), brass = (b || a) === 'brass', side = { right: 0, left: 1 }[part], { move: shift } = kit[k], g = shape(get, kit[k], paints); own.push(g); if (brass) g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...(brass && env && { envMap: env, combine: THREE.MixOperation, reflectivity: .2 }) }); mats.push(m);
    if (shift) { g.setAttribute('shift', new THREE.BufferAttribute(Float32Array.from(bytes(get(Uint8Array, shift), g.attributes.position.count, 2), (v) => v / 1e4), 2)); m.onBeforeCompile = (s) => { s.uniforms.uMove = move; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 shift;\nuniform vec2 uMove;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y -= dot(shift, uMove);'); }; m.customProgramCacheKey = () => 'person'; } // the mouth and the eyelids
    const mesh = new THREE.Mesh(g, m); made[k] = mesh; (part === 'head' ? head : part === 'chest' ? chest : part === 'arm' ? arms[a === 'left' ? 1 : 0] : hands[side]).add(mesh);
  }
  if (kit.window) { const { r, z } = kit.window, m = new THREE.Mesh(new THREE.CircleGeometry(r / 100, 40), new THREE.MeshBasicMaterial({ map: pane(), transparent: true, depthWrite: false })); m.position.set(0, .002, z / 100); m.renderOrder = 3; head.add(m); own.push(m.geometry); mats.push(m.material); }
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(.75, .6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false })); dark.renderOrder = 1; group.add(dark); own.push(dark.geometry);

  const now = { p: V(), q: new THREE.Quaternion() }, held = [0, 1].map(() => ({ p: V(), q: new THREE.Quaternion(), on: false })), a = V(), b = V(), q = new THREE.Quaternion(), b4 = new THREE.Quaternion(), m = new THREE.Matrix4(), one = V(1, 1, 1), color = new THREE.Color(1, 1, 1); let body = 0, back = 0, fresh = true, mouth = 0, blink = 3, t = 0;
  const facing = (q) => { a.set(0, 0, 1).applyQuaternion(q); b.set(0, 1, 0).applyQuaternion(q); if (Math.hypot(a.x, a.z) < .35) a.copy(b).multiplyScalar(a.y > 0 ? -1 : 1); return Math.atan2(a.x, a.z); }; // still right when they look straight up or down
  // Which way an upper arm goes, so that a hand could be where it is: the elbow, which nobody sees, is as far down, out and back as it can be. d: from the shoulder to the wrist, seen from the chest. s: which side is out
  const reach = (d, s) => {
    const far = Math.max(.05, d.length()), n = Math.min(far, (UPPER + FORE) * .995), c = Math.min(1, Math.max(-1, (UPPER * UPPER + n * n - FORE * FORE) / (2 * UPPER * n))); d.divideScalar(far); b.set(s * .45, -1, -.5); b.addScaledVector(d, -b.dot(d)); if (b.lengthSq() < 1e-4) b.set(s, 0, 0); b.normalize();
    d.multiplyScalar(c).addScaledVector(b, Math.sqrt(1 - c * c)); d.x = s * Math.max(.12 - .6 * THREE.MathUtils.smoothstep(d.z, .15, .65), d.x * s); return d.normalize(); // never into the chest: only an arm that goes forward may cross in front of it
  };
  // pose: { h: where the eyes are, r, l: the hands, if there are any (seven numbers each: a place and a turn; then which of POSES in src/signs.js its shape is), f: the floor, b: if they are lying down, which way their feet point, c: where their chair is, on the slide }
  // Somebody who is suddenly somewhere else has jumped, unless they are up in the air: then they are only flying fast.
  function follow(pose, dt, { tone, loud = 0, asleep = false, full = [] }) { // full: whether each hand has something in it
    t += dt; const near = fresh ? 1 : 1 - Math.exp(-dt * 14); a.fromArray(pose.h); q.fromArray(pose.h, 3).normalize().multiply(HALF); if (now.p.distanceTo(a) > (pose.h[1] - pose.f > 2.3 ? 30 : .9)) fresh = true; const k = fresh ? 1 : near; now.q.slerp(q, k); now.p.lerp(a, k);
    head.quaternion.copy(now.q); head.position.copy(now.p).sub(b.copy(SIGHT).applyQuaternion(now.q));
    const flat = Number.isFinite(pose.b), want = flat ? pose.b + Math.PI : facing(now.q); let off = Math.atan2(Math.sin(want - body), Math.cos(want - body)); if (fresh) body = want; else body += off * Math.min(1, dt * (Math.abs(off) > .6 ? 5 : 1.2)); // the shoulders follow the head, a little late
    back += ((flat ? -1.3 : 0) - back) * (fresh ? 1 : Math.min(1, dt * 8)); chest.rotation.set(back, body, 0, 'YXZ'); chest.position.copy(head.position).add(b.copy(NECK).applyQuaternion(now.q)).sub(b.copy(NECK).applyQuaternion(chest.quaternion)); dark.visible = !flat && !pose.c;
    ['r', 'l'].forEach((k, i) => {
      const h = hands[i], g = held[i], P = pose[k], how = full[i] ? 'hold' : POSES[P?.[7] || 0] || 'hold'; for (const [name, mesh] of Object.entries(made)) if (name.startsWith(i ? 'left' : 'right')) mesh.visible = name.split(' ')[1] === how;
      if (P) { a.fromArray(P); q.fromArray(P, 3).normalize(); const w = g.on && !fresh ? near : 1; g.p.lerp(a, w); g.q.slerp(q, w); m.compose(g.p, g.q, one).multiply(GRIP[i]).decompose(h.position, h.quaternion, h.scale); }
      else { h.position.copy(REST[i].p); h.position.y += Math.sin(t * 1.3 + i) * .004; h.position.applyQuaternion(chest.quaternion).add(chest.position); h.quaternion.copy(chest.quaternion).multiply(REST[i].q); } g.on = !!P; const s = i ? 1 : -1, want = q.setFromUnitVectors(DOWN, reach(a.copy(WRIST).applyQuaternion(h.quaternion).add(h.position).sub(chest.position).applyQuaternion(b4.copy(chest.quaternion).invert()).sub(arms[i].position), s)); arms[i].quaternion.slerp(want, near);
    });
    dark.position.set(chest.position.x, pose.f + .013, chest.position.z); dark.rotation.y = body;
    mouth += (Math.min(1, loud) - mouth) * Math.min(1, dt * (loud > mouth ? 28 : 12)); blink -= dt; if (blink < -.16) blink = 2 + Math.random() * 4; move.value.set(mouth, asleep ? 1 : blink < 0 ? Math.sin(-blink / .16 * Math.PI) : 0);
    if (tone) { color.lerp(tone, fresh ? 1 : Math.min(1, dt * 3)); for (const x of mats) x.color.copy(color); } fresh = false;
  }
  return { group, head, chest, arms, hands, move, dark, color, follow, env(e) { if (e) for (const x of mats) if (x.envMap) x.envMap = e; }, get mouth() { return mouth; }, dispose() { group.removeFromParent(); own.forEach((g) => g.dispose()); mats.forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); dark.material.dispose(); } };
}
