// The nine holes, as plain numbers: where each one is, its floors, what the ball bounces off, and what moves.
// The course is built from this (course.js), and the ball rolls on it (ball.js), so what you see is what you hit.
// Every hole has its own directions, in metres: u is to the right, v is away from the tee, and heights are above the tee.
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), S = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const arc = (u, v, r, a0 = 0, a1 = TAU, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [u + Math.cos(a) * r, v + Math.sin(a) * r]; });
const ring = (u, v, r, n = 44) => arc(u, v, r, 0, TAU, n).slice(0, -1), flat = () => 0, box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const D = Math.PI / 180;

// ---- the ground: an island with a lagoon in the middle, and the lighthouse on its own islet
export const MID = [0, -14.5], SEA = -1.5;
const wavy = (x, z) => Math.sin(x * .62 + 1) * Math.cos(z * .51) * .6 + Math.sin(x * 1.31 + z * .93) * .3 + Math.sin(z * 2.1 - x * .7) * .12;
export function land(x, z) {
  const e = Math.hypot(x / 19, (z + 12) / 19.5) + .035 * wavy(x * .6, z * .6), d = Math.hypot(x - MID[0], z - MID[1]) + .3 * wavy(x, z) * S(Math.hypot(x, z + 14.5), 2, 5), back = .5 * S(-z, 17, 23);
  let y = -.84 + back + .07 * wavy(x * 1.3, z * 1.3); y -= 1.55 * S(d, 4.0, 5.0) * (1 - S(d, 5.9, 7.3)); y -= 3.4 * S(e, .8, 1.12); return y;
}

// floors: the first one the ball is over is the one it rolls on. rails: low walls with a wooden edge (closed unless `open`). walls: things standing on the green, r is half their thickness.
// pegs: round things. kick: how lively it bounces, over 1 gives the ball a push. pipes: in one end and out of the other.
export const HOLES = [
  { name: 'Weigh Anchor', team: 'anchor', par: 2, at: [-3.9, -.68, -5.3, -76 * D], tee: [0, 0], cup: [0, 5.35],
    rails: [{ pts: [[-.75, -.45], [.75, -.45], [.75, 3.0], ...arc(0, 5.1, 1.55, -62 * D, 242 * D, 34), [-.75, 3.0]] }], walls: [{ a: [-.24, 3.35], b: [.24, 3.35], r: .1 }],
    h: (u, v) => .07 * S(Math.hypot(u, v - 5.1), .35, 1.5) * S(v, 3.6, 4.4) + .05 * S(Math.abs(u), .4, .75) * S(v, 1.2, 2) * (1 - S(v, 2.6, 3.4)) },
  { name: 'Message in a Bottle', team: 'anchor', par: 2, at: [-11.3, -.7, -8.8, -7 * D], tee: [0, 0], cup: [-.55, 6.75],
    floors: [{ poly: [[-.62, -.45], [.62, -.45], [.62, 1.9], [.19, 2.06], [.19, 2.72], [.57, 3.18], [.57, 5.3], [-.57, 5.3], [-.57, 3.18], [-.19, 2.72], [-.19, 2.06], [-.62, 1.9]], h: (u, v) => .2 * S(v, .9, 1.9) }, { poly: [[-1.25, 5.3], [1.25, 5.3], [1.25, 7.0], [.9, 7.5], [-.9, 7.5], [-1.25, 7.0]], h: (u, v) => .03 + .05 * S(u, -.2, 1.2) }],
    rails: [{ pts: [[-.18, 2.05], [-.62, 1.9], [-.62, -.45], [.62, -.45], [.62, 1.9], [.18, 2.05]], open: true }, { pts: [[.64, 5.3], [1.25, 5.3], [1.25, 7.0], [.9, 7.5], [-.9, 7.5], [-1.25, 7.0], [-1.25, 5.3], [-.64, 5.3]], open: true }],
    walls: [[[-.18, 2.0], [-.18, 2.75]], [[-.18, 2.75], [-.56, 3.2]], [[-.56, 3.2], [-.56, 5.3]], [[.18, 2.0], [.18, 2.75]], [[.18, 2.75], [.56, 3.2]], [[.56, 3.2], [.56, 5.3]]].map(([a, b]) => ({ a, b, r: 0, hidden: true })) },
  { name: 'Rewind', team: 'oym', par: 3, at: [-10.7, -.62, -18.2, 40 * D], tee: [0, 0], cup: [1.55, 5.75],
    rails: [{ pts: [[-.55, -.45], [.55, -.45], [.55, 1.6], [2.1, 1.6], [2.1, 4.4], [1.95, 4.5], [1.95, 6.3], [-.1, 6.3], [-.1, 4.5], [-2.1, 4.5], [-2.1, 1.6], [-.55, 1.6]] }, { pts: [[-.1, 4.5], [.95, 4.5]], open: true }], h: (u, v) => .06 * S(v, 4.7, 6.2) * S(-u, -1.4, 0),
    spinners: [{ c: [-.98, 3.05], r0: .17, r1: .5, n: 6, w: 1.1, part: 'reelL' }, { c: [.98, 3.05], r0: .17, r1: .5, n: 6, w: 1.1, part: 'reelR' }] },
  { name: 'Long Player', team: 'oym', par: 3, at: [-5.4, -.3, -24.3, 88 * D], tee: [0, 0], cup: [-3.05, 4.55],
    rails: [{ pts: [[-.55, -.45], [.55, -.45], [.55, 2.0], ...arc(0, 3.75, 1.84, -72.6 * D, 151 * D, 40), [-3.5, 4.98], [-3.7, 4.78], [-3.7, 4.2], [-3.5, 4.0], ...arc(0, 3.75, 1.84, 172 * D, 252.6 * D, 14), [-.55, 2.0]] }],
    turning: { c: [0, 3.75], r: 1.7, w: -.75, part: 'disc' }, pegs: [{ c: [0, 3.75], r: .05 }], walls: [{ a: [1.5, 4.55], b: [.62, 3.3], r: .045 }, { a: [.62, 3.3], b: [.42, 3.12], r: .075 }], h: flat },
  { name: 'Happy Hour', team: 'anchor', par: 2, at: [3.7, -.32, -25.1, 97 * D], tee: [0, 0], cup: [.45, 7.15],
    floors: [{ poly: ring(0, 4.05, 1.3), h: (u, v) => .36 + .44 * (Math.hypot(u, v - 4.05) / 1.3) ** 1.7 }, { poly: box(-.5, -.45, .5, 2.86), h: (u, v) => .8 * S(v, .7, 2.75) }, { poly: [[-.85, 5.3], [.85, 5.3], [1.1, 5.9], [1.1, 7.5], [.8, 7.8], [-.8, 7.8], [-1.1, 7.5], [-1.1, 5.9]], h: (u, v) => .06 * S(v, 6.6, 7.8) }],
    rails: [{ pts: [[-.5, 2.85], [-.5, -.45], [.5, -.45], [.5, 2.85]], open: true }, { pts: [[-.85, 5.3], [.85, 5.3], [1.1, 5.9], [1.1, 7.5], [.8, 7.8], [-.8, 7.8], [-1.1, 7.5], [-1.1, 5.9]] }], ringWall: { c: [0, 4.05], r: 1.3, a0: -67 * D, a1: 247 * D },
    pipes: [{ c: [0, 4.05], r: .1, path: [[0, .36, 4.05], [0, .1, 4.05], [0, .02, 4.4], [0, .034, 5.45]], secs: .9, out: [.12, 1.05], fan: .22 }] },
  { name: 'Carriage Return', team: 'oym', par: 3, at: [12.3, -.62, -21.9, 176 * D], tee: [0, 0], cup: [.35, 5.55],
    rails: [{ pts: [[-.55, -.45], [.55, -.45], [.55, .9], [1.2, 1.3], [1.2, 5.6], [.8, 6.2], [-.8, 6.2], [-1.2, 5.6], [-1.2, 1.3], [-.55, .9]] }], h: (u, v) => .16 * S(v, 1.2, 3.2) * (1 - S(v, 4.2, 5)),
    pegs: [...[-.84, -.42, 0, .42, .84].map((u) => ({ c: [u, 1.78], r: .115, key: 1 })), ...[-.63, -.21, .21, .63].map((u) => ({ c: [u, 2.2], r: .115, key: 1 })), ...[-.84, -.42, 0, .42, .84].map((u) => ({ c: [u, 2.62], r: .115, key: 1 })), ...[-.63, -.21, .21, .63].map((u) => ({ c: [u, 3.04], r: .115, key: 1 }))],
    slide: { part: 'carriage', far: .52, secs: 7, walls: [[[-2.1, 3.85], [-.27, 3.85]], [[.27, 3.85], [2.1, 3.85]]], r: .05 } },
  { name: 'Silent Running', team: 'anchor', par: 3, at: [12.9, -.7, -13.9, 189 * D], tee: [0, 0], cup: [0, 6.35],
    rails: [{ pts: [[-.7, -.45], [.7, -.45], [.7, 1.3], [1.35, 2.0], [1.35, 6.3], [.9, 7.0], [-.9, 7.0], [-1.35, 6.3], [-1.35, 2.0], [-.7, 1.3]] }], h: (u, v) => .06 * S(Math.abs(v - 1.9), .5, 0) + .05 * S(v, 5.4, 6.9),
    walls: [[-1.35, -1.0], [-.66, -.17], [.17, .66], [1.0, 1.35]].flatMap(([a, b]) => [{ a: [a, 3.05], b: [b, 3.05], r: 0 }, { a: [a, 4.35], b: [b, 4.35], r: 0 }]).concat([-1.0, -.66, -.17, .17, .66, 1.0].map((u) => ({ a: [u, 3.05], b: [u, 4.35], r: 0 }))).map((w) => ({ ...w, hidden: true })), pegs: [{ c: [-.72, 5.35], r: .16, kick: .9 }, { c: [.72, 5.35], r: .16, kick: .9 }],
    gates: [{ part: 'hatch', a: [-.17, 3.02], b: [.17, 3.02], r: .03, secs: 3.4, phase: 0, open: .55, rise: .36 }] },
  { name: 'Turn It Up', team: 'oym', par: 3, at: [10.4, -.7, -5.7, -84 * D], tee: [0, 0], cup: [-3.75, 2.7],
    rails: [{ pts: [[-.6, -.45], [.6, -.45], [.75, 1.9], [.75, 3.4], [-4.1, 3.4], [-4.4, 3.1], [-4.4, 2.3], [-4.1, 2.0], [-.6, 2.0]] }], h: (u) => .05 * S(-u, 3.0, 4.3), walls: [{ a: [.75, 3.05], b: [-1.35, 3.24], r: 0, kick: 1.12, beat: 1 }],
    gates: Array.from({ length: 5 }, (_, i) => ({ part: `eq${i}`, a: [-2.15, 2.0 + i * .28 + .05], b: [-2.15, 2.0 + i * .28 + .23], r: .09, secs: 2.6, phase: [0, .37, .74, .2, .55][i], open: .5, rise: .5 })) },
  { name: 'Last Call', team: 'anchor', par: 2, at: [0, -.66, -7.3, 0], tee: [0, 0], cup: [2.45, 6.55],
    floors: [{ poly: box(-.6, -.45, .6, 5.75), h: (u, v) => .3 * S(v, 2.6, 5.2) - .03 * S(Math.abs(u), .25, .6) * S(v, 3.6, 5) }, { poly: ring(2.45, 6.55, .95, 36), h: (u, v) => .14 * (Math.hypot(u - 2.45, v - 6.55) / .95) ** 2 }],
    rails: [{ pts: [[-.6, 5.75], [-.6, -.45], [.6, -.45], [.6, 5.75]], open: true }, { pts: ring(2.45, 6.55, .95, 36) }], walls: [{ a: [-.62, 5.42], b: [-.2, 5.5], r: 0, hidden: true }, { a: [.62, 5.42], b: [.2, 5.5], r: 0, hidden: true }, { a: [-.2, 5.5], b: [-.2, 5.75], r: 0, hidden: true }, { a: [.2, 5.5], b: [.2, 5.75], r: 0, hidden: true }],
    pipes: [{ c: [0, 5.62], r: .2, path: 'tower', secs: 9, out: [.6, -.6], fan: .5 }] },
];
// the way round the lighthouse: up in the lift, then round and round down the outside
export const TOWER = { v: 7.2, r: 1.22, top: 4.35, turns: 2.625 };
{ const h = HOLES[8], pts = [[0, .3, 5.62], [0, .32, 6.05]]; for (let i = 1; i <= 8; i++) pts.push([0, .32 + (TOWER.top - .32) * i / 8, 6.05]); const n = 64, a0 = -Math.PI / 2, a1 = a0 - TOWER.turns * TAU, low = .42; for (let i = 1; i <= n; i++) { const f = i / n, a = a0 + (a1 - a0) * f; pts.push([Math.cos(a) * TOWER.r, TOWER.top - .05 - (TOWER.top - .05 - low) * f, TOWER.v + Math.sin(a) * TOWER.r]); } for (const f of [.3, .65, 1]) pts.push([.863 + (1.85 - .863) * f, low - (low - .17) * f, 8.063 + (7.16 - 8.063) * f]);
  h.pipes[0].path = pts; }
for (const [i, h] of HOLES.entries()) { h.n = i + 1; h.floors ||= [{ poly: h.rails[0].pts, h: h.h }]; h.walls ||= []; h.pegs ||= []; }

const inside = (poly, u, v) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [e, f] = poly[j]; if ((b > v) !== (f > v) && u < (e - a) * (v - b) / (f - b) + a) c = !c; } return c; };
export const floorAt = (hole, u, v) => hole.floors.find((f) => inside(f.poly, u, v));
export const toWorld = (hole, u, y, v) => { const [x, y0, z, f] = hole.at, c = Math.cos(f), s = Math.sin(f); return [x + u * c + v * s, y0 + y, z + u * s - v * c]; };
export const toHole = (hole, x, z) => { const [x0, , z0, f] = hole.at, c = Math.cos(f), s = Math.sin(f), a = x - x0, b = z - z0; return [a * c + b * s, a * s - b * c]; };
// where things that move are at a given time
export const slideAt = (s, t) => { const p = (t / s.secs) % 1, back = .14; return p < 1 - back ? -s.far + 2 * s.far * p / (1 - back) : s.far - 2 * s.far * S(p, 1 - back, 1); }; // it creeps along, then flies back, the way a carriage does
export const gateAt = (g, t) => { const p = (t / g.secs + g.phase) % 1; return 1 - S(p, 0, .1) * (1 - S(p, g.open, g.open + .1)); }; // 1 is shut
// how high the ground is, for walking and for setting things down
export function ground(x, z) { let y = land(x, z); for (const h of HOLES) { const [u, v] = toHole(h, x, z), f = floorAt(h, u, v); if (f) y = Math.max(y, h.at[1] + f.h(u, v)); } if (onDeck(x, z)) y = Math.max(y, 0); return y; }
export const onDeck = (x, z) => (Math.hypot(x, z) < 3.35 && z < 0) || (Math.abs(x) < 3.35 && z >= 0 && z < 2.8);
