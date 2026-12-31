import * as THREE from 'three';
import { heap } from './cheer.js';
import { shade } from './flame.js';

// The zip line: from the edge of the crow's nest, over the campfire, down to the beach, sitting on a plank between two ropes. How you ride it is in `zip` in src/main.js: only where you are changes, never which way you face, and the seat stays with you so that something near you keeps still.
// It is kept short (PACE, in seconds) and it starts and stops softly. The signs at both ends have a way with no motion as well. None of it is baked.
export const PACE = 7; // well under ten seconds
const V = (...a) => new THREE.Vector3(...a), OFF = [-.8, .6], END = [-6.5, 16], UPTO = 2.7, OVER = 2.2, SAG = .6, HANG = 1.86, FROM = .9, TO = 1.3; // OFF: where its post stands at the nest, from the middle of it. UPTO, OVER: how high the rope is there and over the sand. HANG: how far the seat is under it. FROM, TO: how far from the posts you start and stop, in metres

export function zipline(place) {
  const ladder = place.def.ladders.at(-2).to, nest = V(ladder[0], ladder[3], ladder[1]), sand = place.def.under(...END, 99), a = V(nest.x + OFF[0], nest.y + UPTO, nest.z + OFF[1]), b = V(END[0], sand + OVER, END[1]), flat = V(b.x - a.x, 0, b.z - a.z), far = flat.length(), way = flat.clone().normalize(), yaw = Math.atan2(-way.x, -way.z);
  const rope = (u, v = V()) => { v.lerpVectors(a, b, u); v.y -= SAG * 4 * u * (1 - u); return v; }, k0 = FROM / far, k1 = 1 - TO / far, seat = (k, v = V()) => { rope(k0 + (k1 - k0) * k, v); v.y -= HANG; return v; }; // seat: where the plank is, k from 0 to 1
  const post = (p, foot, spot) => { const h = heap(), tall = p.y - foot + .12; h.add(new THREE.CylinderGeometry(.042, .058, tall, 9, 1).translate(p.x, foot + tall / 2, p.z), 0x7a5030); for (const y of [-.05, .03]) h.add(new THREE.TorusGeometry(.05, .014, 6, 14).rotateX(Math.PI / 2).translate(p.x, p.y + y, p.z), 0xc9a873); const m = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.spot = spot; place.group.add(m); place.tint(m); return m; };
  post(a, nest.y - .75, V(a.x, nest.y + 1.2, a.z)); { const m = post(b, sand - .3, V(b.x, sand + 1.4, b.z)); m.name = 'zip post'; shade(place, b.x, b.z, .36); place.solids.push([b.x - .06, b.z - .06, b.x + .06, b.z + .06]); }
  { const h = heap(), n = 26, UP = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < n; i++) { const p = rope(i / n), q = rope((i + 1) / n), l = p.distanceTo(q); h.add(new THREE.CylinderGeometry(.011, .011, l * 1.01, 5, 1, true), 0xb89a6a, M.compose(p.clone().lerp(q, .5), Q.setFromUnitVectors(UP, q.clone().sub(p).normalize()), V(1, 1, 1))); } const line = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); line.name = 'zip line'; place.group.add(line); line.spot = rope(.45).setY(6); place.tint(line); }
  // the seat, and one more for each friend who rides with you, made when it is needed
  const seatShape = (() => { const h = heap(); h.add(new THREE.BoxGeometry(.56, .035, .24).translate(0, -.0175, 0), 0xa87a48); for (const s of [-.25, .25]) h.add(new THREE.CylinderGeometry(.009, .009, HANG - .12, 6).rotateZ(Math.atan2(s * .84, HANG - .12)).translate(s * .58, (HANG - .12) / 2, 0), 0xc9a873); h.add(new THREE.CylinderGeometry(.03, .03, .05, 14).rotateZ(Math.PI / 2).translate(0, HANG + .012, 0), 0xc99a45); h.add(new THREE.BoxGeometry(.06, .13, .02).translate(0, HANG - .05, 0), 0x4a3a32); return h.geometry(); })();
  const swing = () => { const m = new THREE.Mesh(seatShape, new THREE.MeshBasicMaterial({ vertexColors: true })); m.rotation.y = yaw; m.name = 'zip seat'; place.group.add(m); return m; }, mine = swing(), others = new Map(); let rest = 0; // rest: how far down it stands with nobody on it. It runs back up by itself
  const light = (m) => m.material.color.copy(place.tone(m.position.clone().setY(m.position.y + .8))); let lit = -1, mood = -1; seat(0, mine.position); light(mine);
  return { seat, yaw, nest, mine, others, face: yaw, far: a.distanceTo(b), rope,
    top: [nest.x, nest.z, yaw, nest.y], foot: [END[0] - way.x * TO + .55, END[1] - way.z * TO, yaw], // where you stand afterwards, at either end: on the beach a step to the side, so that the post isn't in your face
    signs: [{ says: 'zip', p: [nest.x + OFF[0] * .86, nest.y + .27, nest.z + OFF[1] * .86], ry: Math.atan2(-OFF[0], -OFF[1]) }, { says: 'nest', p: [b.x - .42, sand + .08, b.z - .12], ry: Math.atan2(5.5, -5) }],
    ride(k) { seat(k, mine.position); mine.visible = true; rest = k; light(mine); },
    tick(dt, riding, seats) { // seats: where your friends' are, if they are on one: [number, place]
      if (!riding && rest) { rest = Math.max(0, rest - dt / 3.5); seat(rest, mine.position); } if (!riding && (rest || mood !== place.mood) && (lit += dt) > .2) { lit = 0; mood = place.mood; light(mine); }
      for (const [no, m] of others) if (!seats.some(([n]) => n === no)) m.visible = false; for (const [no, c] of seats) { let m = others.get(no); if (!m) others.set(no, m = swing()); const at = V(...c); m.position.lerp(at, !m.visible || m.position.distanceTo(at) > 1.5 ? 1 : 1 - Math.exp(-dt * 14)); m.visible = true; light(m); }
      mine.visible = riding || !!rest || ![...others.values()].some((m) => m.visible && m.position.distanceTo(mine.position) <= .8); // it is the same seat, while they are still by the nest
    } };
}
