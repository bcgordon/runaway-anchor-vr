import * as THREE from 'three';
import { ground, SEA } from '../places/holes.js';
import { BALL } from '../places/ball.js';

// The putter. It points where the controller points, and the shaft is always as long as it has to be to reach the ground, so it fits
// anybody, standing or sitting. Swing the head through the ball: how fast it goes and which way the face looks are what send it off.
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), HALF = .066, THICK = .015, SOLE = .012; // HALF: from the middle of the head to its toe. THICK: from the middle to either face. SOLE: how far off the ground it swings
const EASIEST = .2, LIVELY = 1.3, LONGER = 1.4; // the slowest swing that counts, in m/s; how much faster than the head the ball leaves; and how fast the shaft grows again when you lift your hand, so a quick lift takes the head off the ground
const LOW = -.5; // pointing at least this far down, the controller is a putter. Raise it and the putter goes away, and it is a pointer again

export function putter() {
  const group = new THREE.Group(), mats = [], solid = (geo, c, parent, shade = .3) => { const g = geo.toNonIndexed(), N = g.attributes.normal, k = new THREE.Color(c), a = []; for (let i = 0; i < N.count; i++) { const s = 1 - shade + shade * (.6 * N.getY(i) + .4 * Math.abs(N.getX(i))); a.push(k.r * s, k.g * s, k.b * s); } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); mats.push(m.material); parent.add(m); return m; };
  const stick = new THREE.Group(), head = new THREE.Group(); group.add(stick, head); group.visible = false; // the stick runs down its own -y
  const shaft = solid(new THREE.CylinderGeometry(.0052, .0044, 1, 12).translate(0, -.5, 0), 0xd4d8da, stick); solid(new THREE.CylinderGeometry(.0145, .0115, .27, 16).translate(0, -.03, 0), 0x7a241a, stick); solid(new THREE.CylinderGeometry(.0152, .0152, .012, 16).translate(0, .11, 0), 0xe2ad48, stick);
  solid(new THREE.BoxGeometry(THICK * 2, .026, HALF * 2), 0xe2ad48, head); solid(new THREE.BoxGeometry(THICK * 2 + .004, .02, HALF * 1.1), 0x5a3220, head); solid(new THREE.BoxGeometry(THICK * 2, .002, .004).translate(0, .0135, 0), 0xfbf6ec, head); // a white line to aim by
  const s = V(), e = V(0, 0, 1), n = V(1, 0, 0), up = V(), palm = V(), tip = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), trail = []; let L = .9, side = 0, rest = 0, down = false, swung = V();
  const floor = (x, z) => Math.max(SEA, ground(x, z));
  function reach(p, d) { if (d.y > -.25) return .9; let was = .25; for (let t = .3; t < 1.9; t += .06) { const y = p.y + d.y * t, over = y - SOLE - floor(p.x + d.x * t, p.z + d.z * t); if (over <= 0) { let a = was, b = t; for (let i = 0; i < 6; i++) { const c = (a + b) / 2; if (p.y + d.y * c - SOLE > floor(p.x + d.x * c, p.z + d.z * c)) a = c; else b = c; } return a; } was = t; } return 1.1; }
  const me = {
    group, head: tip, toe: e, face: n, get down() { return down; }, get speed() { return swung.length(); }, get length() { return L; },
    forget() { trail.length = 0; side = 0; }, // you have jumped or turned, which is not a swing
    // hand: where the closed fingers are. c: the controller. ball: where the ball lies if it can be hit, or null. Returns { x, z, speed } when the head meets it
    tick(dt, hand, c, ball, tone) {
      palm.copy(hand); c.getWorldQuaternion(q); s.set(0, 0, -1).applyQuaternion(q); down = s.y < (down ? LOW + .12 : LOW); up.set(0, 1, 0).applyQuaternion(q).setY(0); if (up.length() > .15) e.copy(up).normalize(); n.crossVectors(UP, e).normalize();
      const want = reach(palm, s); L = want < L ? want : Math.min(want, L + LONGER * dt); tip.copy(palm).addScaledVector(s, L);
      stick.position.copy(palm); stick.quaternion.setFromUnitVectors(UP, up.copy(s).negate()); shaft.scale.y = L; head.position.copy(tip); head.quaternion.setFromRotationMatrix(m.makeBasis(n, UP, e)); group.visible = down; for (const k of mats) k.color.copy(tone);
      trail.push([tip.clone(), dt]); if (trail.length > 5) trail.shift(); let time = 0; for (let i = 1; i < trail.length; i++) time += trail[i][1]; swung.set(0, 0, 0); if (time) swung.subVectors(tip, trail[0][0]).divideScalar(time).setY(0); rest = Math.max(0, rest - dt);
      if (!ball || !me.down) { side = 0; return null; }
      const bx = ball.x - tip.x, bz = ball.z - tip.z, a = bx * n.x + bz * n.z, off = bx * e.x + bz * e.z, v = swung.dot(n), was = side; side = a; // a: how far the ball is in front of the face (or behind it, below nought)
      if (!was || rest || trail.length < 3 || swung.length() < EASIEST || swung.length() > 9 || v * was <= 0 || Math.abs(off) > HALF + BALL * .7 || Math.abs(tip.y - SOLE - (ball.y - BALL)) > .1) return null;
      if (Math.abs(a) > THICK + BALL && a * was > 0) return null; if (Math.abs(was) > .4) return null;
      const face = n.clone().multiplyScalar(Math.sign(v)), way = face.multiplyScalar(.65).addScaledVector(swung.clone().normalize(), .35).normalize(); rest = .5; return { x: way.x, z: way.z, speed: Math.abs(swung.dot(way)) * LIVELY };
    },
  };
  return me;
}
