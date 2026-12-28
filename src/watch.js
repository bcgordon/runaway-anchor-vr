import * as THREE from 'three';
import { canvas, texture } from './paint.js';
import { settle } from './lean.js';
import { heap } from './cheer.js';
import { hand } from './clocks.js';

// The wristwatch on your left arm, in a headset: a diver's watch, worn over the sleeve, showing your own time. Turn it to your eyes, as you would a real one, and the chart of the place opens over it (src/chart.js).
// Its own measures: the middle of the dial is at 0, twelve o'clock is up, and you look at it from +z. ON puts it on the back of the left forearm, in the hand's own shape (scripts/crew/people.js): the fingers are to the right of the dial.
const R = .0215, SLEEVE = { y: -.106, x: .0425, z: .0365, mid: -.003 }, V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2;
const ON = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1)).setPosition(0, SLEEVE.y, SLEEVE.mid - SLEEVE.z - .0085);
const STEEL = 0xb9c3c6, BRASS = 0xe2ad48, STRAP = 0x6d3a22, CREAM = 0xfbf1d6, CORAL = 0xe4573a;
// When you are reading it: how near it is, in metres; how squarely it faces your eyes, how straight you look at it, and how level it lies across your view. The last one tells a glance at the time from hands that are only busy in front of you. All but the first are cosines
const READ = { near: .12, far: .62, face: .62, gaze: .8, level: .5 };

function dial() {
  const [c, g] = canvas(256, 256), r = 128; g.translate(r, r); g.fillStyle = '#123a4c'; g.fillRect(-r, -r, 256, 256); const round = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); f(i); g.restore(); } };
  g.fillStyle = '#fbf1d6'; round(60, (i) => { if (i % 5) g.fillRect(-1.5, -122, 3, 9); }); round(12, (i) => { if (i) g.fillRect(i % 3 ? -5.5 : -8, -118, i % 3 ? 11 : 16, i % 3 ? 24 : 34); });
  g.strokeStyle = '#f0d396'; g.fillStyle = '#f0d396'; g.lineCap = 'round'; g.lineWidth = 8; g.translate(0, -90); g.beginPath(); g.arc(0, -20, 7, 0, TAU); g.moveTo(0, -12); g.lineTo(0, 24); g.moveTo(-12, -3); g.lineTo(12, -3); g.moveTo(-21, 8); g.quadraticCurveTo(-16, 25, 0, 25); g.quadraticCurveTo(16, 25, 21, 8); g.stroke(); // an anchor at twelve
  return settle(texture(c));
}

export function wristwatch() {
  const g = new THREE.Group(), own = [], base = [], h = heap(), at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), drum = (r0, r1, z0, z1, c) => h.add(new THREE.CylinderGeometry(r1, r0, z1 - z0, 36, 1, true).rotateX(Math.PI / 2), c, at(0, 0, (z0 + z1) / 2)), flat = (r0, r1, z, c) => h.add(new THREE.RingGeometry(r0, r1, 36), c, at(0, 0, z));
  const add = (m, k = 0) => { own.push(m); base.push(k); g.add(m); return m; }; // k: how much of its own light it keeps in the dark
  { const w = .0095, band = new THREE.LatheGeometry([[1, -w], [1.06, -w], [1.06, w], [1, w]].map(([r, y]) => new THREE.Vector2(r, y)), 28).scale(SLEEVE.x, 1, SLEEVE.z), into = ON.clone().invert().multiply(at(0, SLEEVE.y, SLEEVE.mid)); h.add(band, STRAP, into); } // all the way round the arm
  drum(R + .003, R + .0035, -.009, -.002, STEEL); flat(R - .001, R + .0035, -.002, STEEL); drum(R + .0042, R + .0034, -.0045, -.0012, BRASS); flat(R + .0002, R + .0034, -.0012, 0x0d2a38); // the case, and the ring round the dial, with a mark every five minutes
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, m = new THREE.Matrix4().makeRotationZ(-a).setPosition(Math.sin(a) * (R + .0018), Math.cos(a) * (R + .0018), -.001); h.add(new THREE.PlaneGeometry(i ? .0008 : .0024, .0022), BRASS, m); }
  h.add(new THREE.CylinderGeometry(.0026, .0026, .0045, 12).rotateZ(Math.PI / 2), BRASS, at(R + .0062, 0, -.0052)); // the crown
  add(new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }))).name = 'watch';
  add(new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ map: dial() })), .45).position.z = -.0018;
  const hands = { hour: hand(R * .55, R * .085, R * .12, CREAM, -.0013), minute: hand(R * .84, R * .06, R * .14, CREAM, -.0009), second: hand(R * .9, R * .02, R * .24, CORAL, -.0005) }; for (const m of Object.values(hands)) add(m, .6);
  { const pin = heap(); pin.add(new THREE.CircleGeometry(R * .075, 14), BRASS, at(0, 0, -.0002)); add(new THREE.Mesh(pin.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }))); }
  for (const m of own) m.frustumCulled = false; g.applyMatrix4(ON); g.visible = false;

  const eye = V(), p = V(), to = V(), ahead = V(), q = new THREE.Quaternion(), e = new THREE.Quaternion(), white = new THREE.Color(1, 1, 1); let was = 0;
  const me = {
    g, hands,
    tell(now = new Date()) { const s = Math.floor(now / 1000); if (s === was) return; was = s; const m = now.getMinutes() + now.getSeconds() / 60; hands.hour.rotation.z = -(now.getHours() % 12 + m / 60) / 12 * TAU; hands.minute.rotation.z = -m / 60 * TAU; hands.second.rotation.z = -now.getSeconds() / 60 * TAU; },
    light(tone) { own.forEach((m, i) => m.material.color.copy(tone).lerp(white, base[i])); }, // the light on your hands. What is painted to glow stays easy to read
    get at() { return g.getWorldPosition(p); },
    reading(camera) { // are you looking at the time?
      if (!g.visible) return false; g.updateWorldMatrix(true, false); g.getWorldPosition(p); g.getWorldQuaternion(q); camera.getWorldPosition(eye); camera.getWorldQuaternion(e); to.copy(eye).sub(p); const d = to.length(); if (d < READ.near || d > READ.far) return false; to.divideScalar(d);
      return ahead.set(0, 0, 1).applyQuaternion(q).dot(to) > READ.face && -ahead.set(0, 0, -1).applyQuaternion(e).dot(to) > READ.gaze && ahead.set(1, 0, 0).applyQuaternion(q).dot(eye.set(1, 0, 0).applyQuaternion(e)) > READ.level;
    },
  };
  me.tell(); return me;
}
