import { layout, ROOMS, MOODS, DIAL } from '../layout.js';

// The bar. Its furniture is in layout.js.
export function bar(mood) {
  const { b, seats } = layout(mood), R = .2, { fill, deep } = MOODS[mood || 'evening'];
  const ground = (x, z) => ROOMS.some(([a, c, d, e]) => x > a + R && x < d - R && z > c + R && z < e - R) ? 0 : null;
  return { b, seats, fill, deep, moods: MOODS, dial: DIAL, openWater: true, selfLit: (x, z) => x > 5.4 || z > 5.4, pics: [{ kind: 'toLobby', w: 1.29, h: .26, p: [0, 2.38, 4.862], r: [0, Math.PI, 0] }], ground, floors: ROOMS, shine: { min: [-5, 0, -4], max: [5, 3.4, 5], eye: [0, 1.7, .6] },
    doors: [{ to: 'landing', at: 'bar', name: 'Back to the lobby', box: [-.72, 0, 4.8, .72, 2.56, 5] }, { to: 'office', at: 'start', name: 'Office', box: [3.7, 0, -4.1, 4.7, 2.2, -3.95] }], spots: { start: [0, 4.3, 0], office: [4.2, -3.2, Math.PI] } };
}
