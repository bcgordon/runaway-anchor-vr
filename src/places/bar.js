import { DOOR } from '../officedoor.js';
import { layout, ROOMS, MOODS, DIAL, SECRET, COVER, LEVER, PLANS } from '../layout.js';

// The bar. Its furniture is in layout.js.
export function bar(mood) {
  const { b, seats } = layout(mood), R = .2, { fill, deep } = MOODS[mood || 'whiskey'];
  const ground = (x, z) => ROOMS.some(([a, c, d, e]) => x > a + R && x < d - R && z > c + R && z < e - R) ? 0 : null;
  const { x0, x1, h, port, well } = SECRET, mid = (x0 + x1) / 2;
  return { b, seats, fill, deep, moods: MOODS, dial: DIAL, openWater: true, selfLit: (x, z) => x > 5.4 || z > 5.4, ground, floors: ROOMS, shine: { min: [-5, 0, -4], max: [5, 3.4, 5], eye: [0, 1.7, .6] },
    doors: [{ to: 'landing', at: 'bar', name: 'Back to the lobby', box: [-.7, 0, 4.8, .7, 2.26, 5] }], spots: { start: [0, 4.3, 0], office: [4.05, -2.75, Math.PI], well: [mid, -3.05, Math.PI] },
    parts: { flap: { p: [x0, 0, -4] }, wheel: { p: port }, cover: { p: [0, 0, 0] }, sconce: { p: COVER.lamp }, lever: { p: LEVER }, leaf: { p: [DOOR.hinge[0], 0, DOOR.hinge[1]], shine: 1 }, back: { p: [DOOR.hinge[0], 0, DOOR.hinge[1]], shine: 1 } }, plans: PLANS,
    lookouts: [{ p: [port[0], port[1], -3.965], r: .32, name: 'port' }], // this one is a door, and shows only the sea: see main.js
    swing: { to: 'office', name: 'The office.' },
    secret: { to: 'well', ajar: true, flap: { open: 1.5, ms: 1900, leaf: [x1 - x0, h] }, wheel: { turns: 1.25, ms: 1100, r: .37 }, peek: { p: well, ry: 0 }, way: { p: [mid, h / 2, -3.97], ry: 0, size: [x1 - x0, h, .06] }, found: 'The porthole turns, and the wall gives way. There is a way through.' } };
}
