import * as THREE from 'three';
import { door } from './sounds.js';

// The way down in the ground. Pull the anchor and it tips over on its chain, the sand round it runs away, and under the sand there is a brass lid, which swings up off the rabbit hole.
// src/places/island.js makes the island twice over, `shut` and `open`, alike in every point but a few round the hatch. This moves the shapes and the light from the one to the other. Once open it stays open until you leave the site.
const smooth = (t) => t * t * (3 - 2 * t), part = (t, a, b) => smooth(Math.min(1, Math.max(0, (t - a) / (b - a))));
const LONG = 5200, TIP = [0, .3], SINK = [.2, .64], LIFT = [.66, 1], NEAR = 5; // LONG: how long it takes. The rest: which part of that the anchor, the sand and the lid have

// me: { over, still() (no motion wanted), say, clearOff(): gets you off the sand before it goes, follow(): keeps your feet on it while it sinks, settled(): waits for the light to stop changing }
export function hatch(place, me) {
  const { def, group } = place, { now, hatch: h } = def, JUT = 2.92 * h.big, get = (name) => group.getObjectByName(name), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), ring = new THREE.Vector3();
  const pose = Object.fromEntries(['shut', 'open'].map((k) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); new THREE.Matrix4().fromArray(h.poses[k]).decompose(p, q, S); return [k, { p, q }]; })), back = new THREE.Matrix4().fromArray(h.poses.shut).invert();
  // Each shape that changes: how it is shut, and how it is open
  const pair = (rest) => { const a = get(`shut:${rest}`), b = get(`open:${rest}`), A = a.geometry.attributes, B = b.geometry.attributes; return { m: a, P: A.position, p0: A.position.array.slice(), p1: B.position.array, C: A.color, c0: A.color.array.slice(), c1: B.color.array }; };
  const sand = pair('dip:sand'), chain = pair('chain:anchor'), pull = [pair('pull:anchor'), pair('pull:wood')], plug = get('shut:plug:sand'), plug0 = plug.geometry.attributes.position.array.slice();
  const blend = (to, a, b, k) => { for (let i = 0; i < a.length; i++) to.array[i] = a[i] + (b[i] - a[i]) * k; to.needsUpdate = true; };
  for (const q of [sand, chain, ...pull]) { q.m.frustumCulled = false; if (q.p0.length !== q.p1.length) throw new Error('The hatch: shut and open have to be alike'); }
  // The lid turns about its hinge. It is drawn standing open
  const lid = new THREE.Group(); lid.position.set(...h.hinge); group.add(lid); for (const m of [...group.children]) if (m.name.startsWith('open:lid')) { lid.add(m); m.position.sub(lid.position); }
  const SHUT = Math.PI / 2 - h.tilt, early = []; group.traverse((m) => { if (m.isMesh && m.name.startsWith('open:') && !/^open:(dip|pull|chain)/.test(m.name)) early.push(m); }); // early: what is there under the sand, waiting

  function anchor(k, sway = 0) { // how far it has tipped over. sway: a little stir while it stands
    P.lerpVectors(pose.shut.p, pose.open.p, k); Q.slerpQuaternions(pose.shut.q, pose.open.q, k); if (sway) Q.multiply(turn.setFromAxisAngle(AXIS, sway)); M.compose(P, Q, S.set(1, 1, 1)); ring.set(0, JUT, 0).applyMatrix4(M); M.multiply(back); for (const { m } of pull) { m.matrixAutoUpdate = false; m.matrix.copy(M); m.matrixWorldNeedsUpdate = true; }
  }
  const AXIS = new THREE.Vector3(1, 0, .3).normalize(), turn = new THREE.Quaternion(), end0 = new THREE.Vector3(0, JUT, 0).applyMatrix4(new THREE.Matrix4().fromArray(h.poses.shut)), end1 = new THREE.Vector3(0, JUT, 0).applyMatrix4(new THREE.Matrix4().fromArray(h.poses.open));
  function links(k) { // the end by the anchor goes round with its ring, and the rest is dragged after it
    const { p0, p1, P: at } = chain, dx = ring.x - (end0.x + (end1.x - end0.x) * k), dy = ring.y - (end0.y + (end1.y - end0.y) * k), dz = ring.z - (end0.z + (end1.z - end0.z) * k); for (let i = 0; i < p0.length; i += 3) { const near = Math.max(0, 1 - Math.hypot(p0[i] - end0.x, p0[i + 1] - end0.y, p0[i + 2] - end0.z) / 2.4) ** 1.5; at.array[i] = p0[i] + (p1[i] - p0[i]) * k + dx * near; at.array[i + 1] = p0[i + 1] + (p1[i + 1] - p0[i + 1]) * k + dy * near; at.array[i + 2] = p0[i + 2] + (p1[i + 2] - p0[i + 2]) * k + dz * near; } at.needsUpdate = true;
  }
  function sink(k) { // the sand goes down from the middle outwards
    now.k = k; blend(sand.P, sand.p0, sand.p1, k); const at = plug.geometry.attributes.position, edge = sand.p1[1]; for (let i = 0; i < plug0.length; i += 3) at.array[i + 1] = plug0[i + 1] + (edge - .14 * (1 - Math.min(1, Math.hypot(plug0[i] - h.p[0], plug0[i + 2] - h.p[2]) / 1.15) ** 4) - plug0[i + 1]) * k; at.needsUpdate = true; plug.visible = k < 1;
  }
  const raise = (k) => { lid.rotation.x = SHUT * (1 - k); place.evening.open(k); };

  const box = new THREE.Mesh(new THREE.BoxGeometry(2.3 * h.big + .2, 2.7 * h.big + .2, .7), new THREE.MeshBasicMaterial({ visible: false })); box.position.copy(pose.shut.p).add(P.set(0, 1.5 * h.big, 0).applyQuaternion(pose.shut.q)); box.quaternion.copy(pose.shut.q); box.userData = { kind: 'anchor', size: new THREE.Vector3(2.3 * h.big + .2, 2.7 * h.big + .2, .7) }; group.add(box); place.hits.push(box);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(h.r, h.r, .06, 28), box.material); hole.position.set(h.p[0], h.p[1] + .1, h.p[2]); hole.userData = { kind: 'hole' }; group.add(hole);
  let goal = false, moving = false, heard = 3, stir = 0;
  const it = {
    hole, get goal() { return goal; }, get open() { return goal && !moving; }, get moving() { return moving; }, opened() {},
    over: (p) => goal && !moving && Math.hypot(p.x - h.p[0], p.z - h.p[2]) < h.r, // is this over the hole?
    async pull() {
      if (goal) return; goal = moving = true; place.hits.splice(place.hits.indexOf(box), 1); await me.clearOff(); await me.settled(); for (const q of [sand, chain, ...pull]) q.c0 = q.C.array.slice(); me.say('The anchor tips over on its chain, and the sand begins to run.');
      const light = place.easePlan('open'), long = me.still() ? 60 : LONG; let heard = 0, sent = 0; const cue = (n, t, f) => { if (heard === n && t >= f) { heard++; return !me.still(); } return false; }; for (const m of early) m.visible = true; raise(0); now.plan = 'open';
      await me.over(long, (t) => {
        if (cue(0, t, 0)) door('chain', .5, LONG * .3 / 1000); if (cue(1, t, SINK[0])) door('sand', .5, LONG * (SINK[1] - SINK[0]) / 1000); if (cue(2, t, LIFT[0])) door('lid', .5, LONG * (LIFT[1] - LIFT[0]) / 1000);
        const a = part(t, ...TIP), s = part(t, ...SINK); anchor(a ** 1.6); links(a ** 1.6); if (s && now.k < 1) { sink(s); me.follow(); } raise(part(t, ...LIFT));
        if (t === 1 || ++sent % 3 === 0) { const k = part(t, .12, .95); light(k); for (const q of [sand, chain, ...pull]) blend(q.C, q.c0, q.c1, k); }
      });
      place.showPlan('open'); moving = false; it.opened(); me.say('A brass hatch, and a way down. Step in, or press it.');
    },
    // While it is shut the anchor stirs a little when you come near, and its chain clinks
    tick(t, dt, head) {
      if (goal || !group.visible) return; const near = 1 - THREE.MathUtils.smoothstep(Math.hypot(head.x - pose.shut.p.x, head.z - pose.shut.p.z), 1.4, NEAR); heard -= dt; if (near > .2 && heard < 0) { door('clink', .15 + .2 * near); heard = 6 + Math.random() * 5; }
      const s = me.still() ? 0 : near * (.012 * Math.sin(t * 2.1) + .006 * Math.sin(t * 5.7)); if (s || stir) anchor(0, s); stir = s;
    },
  };
  return it;
}
