import * as THREE from 'three';
import { MeshoptSimplifier as MS } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { person, pieces } from '../friend.js'; import { POSES } from '../signs.js';

// Twenty of the same people as in the other rooms, light enough for a headset. There each is made of some eleven shapes and thirteen thousand triangles, which is fine for a few.
// Here everything somebody is made of is put into one shape, and the head, the chest, the two sleeves and the two hands are moved about inside it by the graphics chip. That shape comes in three finenesses, over the same corners: whole for the few beside you, and lighter from across the room.
const FINE = [ // each: how near, in metres, how many at most, and the most triangles of a head, a chest, a hand and a sleeve
  { near: 2.2, most: 3 }, { near: 5, most: 9, head: 2700, chest: 1050, hand: 420, arm: 150 }, { near: 1e9, most: 99, head: 1550, chest: 480, hand: 130, arm: 60 },
], EDGE = .3; // EDGE: how much further off you have to be before it changes back, so that it never flickers
const PART = { head: 0, chest: 1, right: 2, left: 3, 'arm right': 4, 'arm left': 5 }, STILL = ['head', 'chest', 'arm right', 'arm left'], WEIGH = [1.3, 1.3, 1.3, .8, .4], PLAIN = [.25, .25, .25, 0, 0]; // PLAIN: of a hand, its shape matters most

const kits = new Map(); // a look, put together once and used by everybody who has it
const kitOf = (look) => { if (!kits.has(look)) { const k = make(look); kits.set(look, k); k.catch(() => kits.delete(look)); if (kits.size > 40) kits.delete(kits.keys().next().value); } return kits.get(look); };
async function make(look) {
  const all = await pieces(look); await MS.ready; const total = all.reduce((n, { geo }) => n + geo.attributes.position.count, 0), pos = new Float32Array(total * 3), col = new Uint16Array(total * 4), shift = new Uint8Array(total * 4), lists = {}; let at = 0; // lists: the triangles of each part, a hand once for each shape it can have
  for (const { name, geo, shift: s } of all) {
    const [a, how] = name.split(' '), p = a === 'arm' ? `${a} ${how}` : a, { position: P, color: C } = geo.attributes, n = P.count, key = p === 'right' || p === 'left' ? `${p} ${how}` : p; pos.set(P.array, at * 3); for (let i = 0; i < n; i++) { if (s) { shift[(at + i) * 4] = s[i * 2]; shift[(at + i) * 4 + 1] = s[i * 2 + 1]; } shift[(at + i) * 4 + 2] = PART[p]; for (let k = 0; k < 3; k++) col[(at + i) * 4 + k] = Math.round(Math.min(1, C.array[i * 3 + k]) * 65535); col[(at + i) * 4 + 3] = 65535; }
    (lists[key] ||= []).push(Uint32Array.from(geo.index.array, (v) => v + at)); at += n; geo.dispose();
  }
  const whole = Object.fromEntries(Object.entries(lists).map(([k, l]) => { const a = new Uint32Array(l.reduce((n, q) => n + q.length, 0)); let o = 0; for (const q of l) { a.set(q, o); o += q.length; } return [k, a]; }));
  // What counts, besides where a corner is: its color, so that eyes and lips keep their edges, and what moves
  const says = new Float32Array(total * 5); for (let i = 0; i < total; i++) { for (let k = 0; k < 3; k++) says[i * 5 + k] = Math.sqrt(col[i * 4 + k] / 65535); says[i * 5 + 3] = shift[i * 4] / 125; says[i * 5 + 4] = shift[i * 4 + 1] / 125; }
  const less = (I, most, hand) => (I.length <= most * 3 ? I : MS.simplifyWithAttributes(I, pos, 3, says, 5, hand ? PLAIN : WEIGH, null, most * 3, 1, hand ? [] : ['Prune'])[0]);
  const levels = FINE.map((f, i) => Object.fromEntries(Object.entries(whole).map(([k, I]) => [k, Uint16Array.from(i ? less(I, f[k] || (k.startsWith('arm') ? f.arm : f.hand), !f[k]) : I)])));
  return { attributes: { position: new THREE.BufferAttribute(pos, 3), color: new THREE.BufferAttribute(col, 4, true), shift: new THREE.BufferAttribute(shift, 4) }, levels, size: levels.map((l) => (STILL.reduce((n, k) => n + l[k].length, 0) + l['right hold'].length + l['left hold'].length) / 3) };
}

export function crowd(scene) {
  const all = new Map(), dark = { mesh: null }, m = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0), up = new THREE.Vector3(0, 1.62, 0); let turn = 0; // all: who is here, by number
  async function put(p) { // somebody, or the same one looking different
    const mine = ++turn, had = all.get(p.no), it = { p, turn: mine, mesh: null, body: null, level: -1, pose: '', far: 0, mouth: up.clone() }; all.set(p.no, it); if (had) { it.old = had; had.old?.mesh?.removeFromParent(); } const [kit, body] = await Promise.all([kitOf(p.look), person(p.look, null, { bare: true })]); if (all.get(p.no) !== it) return; let old = it.old; it.old = null; if (old) clear(old);
    const g = new THREE.BufferGeometry(); for (const k in kit.attributes) g.setAttribute(k, kit.attributes[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), .85);
    const parts = [0, 1, 2, 3, 4, 5].map(() => new THREE.Matrix4()), mat = new THREE.MeshBasicMaterial({ vertexColors: true }); mat.onBeforeCompile = (s) => { s.uniforms.uMove = body.move; s.uniforms.uPart = { value: parts }; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 shift;\nuniform vec2 uMove;\nuniform mat4 uPart[6];\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y -= dot(shift.xy, uMove) * 1e-4;\n  transformed = (uPart[int(shift.z + .5)] * vec4(transformed, 1.)).xyz;'); }; mat.customProgramCacheKey = () => 'crowd';
    Object.assign(it, { kit, body, parts, mat, index: [], mesh: new THREE.Mesh(g, mat) }); it.mesh.name = `person ${p.no}`; it.mesh.matrixAutoUpdate = false; it.mesh.visible = false; scene.add(it.mesh);
    if (!dark.mesh) { dark.mesh = new THREE.InstancedMesh(body.dark.geometry.clone(), body.dark.material.clone(), 24); dark.mesh.renderOrder = 1; dark.mesh.frustumCulled = false; dark.mesh.count = 0; dark.mesh.name = 'shadows'; scene.add(dark.mesh); }
  }
  function clear(it) { it.mesh?.removeFromParent(); it.mesh?.geometry.dispose(); it.mat?.dispose(); it.body?.dispose(); if (it.old) clear(it.old); }
  function shape(it, level, right, left) { // the triangles for how near they are and what their hands are doing
    const pose = `${right} ${left}`; if (it.level === level && it.pose === pose) return; const L = it.kit.levels[level], r = L[`right ${right}`] || L['right hold'], l = L[`left ${left}`] || L['left hold'], fixed = STILL.reduce((n, k) => n + L[k].length, 0);
    let a = it.index[level]; if (!a) { const most = (side) => Math.max(...POSES.map((p) => L[`${side} ${p}`]?.length || 0)); a = it.index[level] = new THREE.BufferAttribute(new Uint16Array(fixed + most('right') + most('left')), 1); a.setUsage(THREE.DynamicDrawUsage); { let o = 0; for (const k of STILL) { a.array.set(L[k], o); o += L[k].length; } } a.pose = ''; }
    if (a.pose !== pose) { if (a.pose) a.addUpdateRange(fixed, r.length + l.length); a.array.set(r, fixed); a.array.set(l, fixed + r.length); a.needsUpdate = true; a.pose = pose; } const g = it.mesh.geometry; g.setIndex(a); g.setDrawRange(0, fixed + r.length + l.length); it.level = level; it.pose = pose;
  }
  return {
    all, put, drop(p) { const it = all.get(p.no); all.delete(p.no); if (it) clear(it); }, clear() { for (const it of all.values()) clear(it); all.clear(); },
    get triangles() { let n = 0; for (const it of all.values()) if (it.mesh?.visible) n += it.mesh.geometry.drawRange.count / 3; return n; }, get levels() { return [...all.values()].map((it) => it.level); },
    shape,
    // every frame. tone(spot): the light there. eye: yours
    tick(dt, eye, tone) {
      const now = performance.now(), here = []; let n = 0; for (const it of all.values()) {
        const { p, body, mesh } = it; if (!mesh) continue; const { pose } = p; mesh.visible = !!pose; if (!pose) continue; const loud = now - (p.spoke || 0) < 160 ? Math.min(1, p.loud * 1.6) : 0; body.follow(pose, dt, { tone: tone(it.mouth), loud, asleep: now - pose.at > 6000 }); it.loud = loud;
        body.group.updateMatrixWorld(true); [body.head, body.chest, ...body.hands, ...body.arms].forEach((o, i) => it.parts[i].copy(o.matrixWorld)); it.mat.color.copy(body.color); it.mouth.copy(body.head.position); mesh.geometry.boundingSphere.center.copy(body.chest.position); it.far = eye.distanceTo(body.head.position); here.push(it); if (dark.mesh && body.dark.visible && n < 24) dark.mesh.setMatrixAt(n++, body.dark.matrixWorld);
      }
      if (dark.mesh) { dark.mesh.count = n; dark.mesh.instanceMatrix.needsUpdate = true; } here.sort((a, b) => a.far - b.far); const many = FINE.map(() => 0);
      for (const it of here) { let k = 0; while (k < FINE.length - 1 && (many[k] >= FINE[k].most || it.far > FINE[k].near + (it.level >= 0 && it.level <= k ? EDGE : 0))) k++; many[k]++; const { pose } = it.p; shape(it, k, POSES[pose.r?.[7] || 0] || 'hold', POSES[pose.l?.[7] || 0] || 'hold'); }
    },
  };
}
