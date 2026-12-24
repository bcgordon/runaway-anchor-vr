// Where you can lie down. Every seat of a couch points to the same one of these: { y: how high the cushions are, foot: the floor you lie over, if it isn't 0, ends }.
// An end: where your eyes go (x, z), which way your feet point (feet) and which way you look if you aren't really lying down (look), the arm or pillow you press (hit), and the outline shown while you point at it (mid, len).
export const LAID = .3; // from the top of the cushions to the eyes of whoever is lying on them, a pillow under their head

const between = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, FRONT = .55; // how far you are turned from your feet towards the room

// A straight couch with two arms. x, z: its middle. face: which way you look when you sit on it. w: how wide it is, arms and all. out: how far your head is from the middle line, clear of the pillows
export function couch(x, z, face, w, y, out = .24) {
  const on = (along, ahead) => [x + Math.cos(face) * along - Math.sin(face) * ahead, z - Math.sin(face) * along - Math.cos(face) * ahead], len = Math.min(1.75, w - .3), [mx, mz] = on(0, .1);
  return { y, ends: [1, -1].map((s) => { const [ex, ez] = on(s * (w / 2 - .42), out), [ax, az] = on(s * (w / 2 - .1), 0), feet = face + s * Math.PI / 2; return { x: ex, z: ez, feet, look: between(feet, face, FRONT), hit: { p: [ax, y + .1, az], size: [.26, .36, .86], ry: face }, mid: [mx, mz], len }; }) };
}

// A round one that looks inwards: you lie along the curve, with your head by one of its pillows. pillows: [how far round, which way your feet go]
export function ring(r, y, foot, pillows) {
  const on = (a, q = r) => [Math.sin(a) * q, Math.cos(a) * q];
  return { y, foot, ends: pillows.map(([a, s]) => { const [x, z] = on(a + s * .06), [fx, fz] = on(a + s * .95), feet = Math.atan2(x - fx, z - fz), [px, pz] = on(a, r + .27); return { x, z, feet, look: between(feet, a, FRONT), hit: { p: [px, y + .19, pz], size: [.42, .38, .26], ry: a }, mid: [(x + fx) / 2, (z + fz) / 2], len: Math.hypot(x - fx, z - fz) }; }) };
}

// The end for you: the nearest, or if you have really lain down, the one that puts your feet where they are.
export const best = (L, x, z, feet) => { const far = (e) => Math.hypot(e.x - x, e.z - z) - (feet === null ? 0 : 2 * Math.cos(e.feet - feet)); return L.ends.reduce((a, e) => (far(e) < far(a) ? e : a)); };
