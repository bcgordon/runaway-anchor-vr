import { THICK } from './doors.js';

// The door between the bar and the office: where it hangs, how it swings, and where each room stands when you see it from the other. src/ajar.js is what opens it.
// All of it is measured in the bar, whose floor and the office's are one height. It swings into the bar, on its right-hand edge as you stand there, and comes to rest beside the opening.
// The leaf has a piece for each side, both part of the bar: `leaf:` is the bar's side, lit as it is when shut, and `back:` the other side and the edge, lit as they are when it stands open. The office has its side again (`leaf:`), lit for when it is shut.
const X = 4.2, FACE = -4.03, IN = 2.295; // X: the middle of it. FACE: the bar's side of the door. IN: the office's side, measured in the office
export const DOOR = {
  x: X, z: FACE, office: IN, hw: .435, head: 2.08, thick: THICK, window: 1.54,
  hinge: [X + .47, FACE], open: 1.75, ms: 1500, wide: .94, // open: how far, in radians. A little past a right angle, so that it stays clear of the opening
  to: [X, 0, FACE - THICK - IN], // where the office stands, seen from the bar
};
// the leaf's other side as it stands open: where the middle of its foot is, and which way it faces
export const STANDS = (() => { const [hx, hz] = DOOR.hinge, dx = X - hx, dz = -THICK, c = Math.cos(DOOR.open), s = Math.sin(DOOR.open); return [hx + dx * c + dz * s, hz - dx * s + dz * c, Math.PI + DOOR.open]; })();
// Puts what p is given into a piece of its own
export const piece = (p, name) => (g, at, c, o = {}, r) => p(g, at, c, { ...o, mat: `${name}:${o.mat || 'plain'}` }, r);
