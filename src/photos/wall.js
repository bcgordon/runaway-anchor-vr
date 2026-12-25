// The photos in the den: the places on the long wall, and the people over the couch. In `hang`, R is a row, C is a column and a number is a photo (01.webp and so on, see scripts/photos.mjs). Sizes follow by themselves: nothing is cropped, and the outer edges are straight.
const WALLS = { // w: how wide, in metres
  long: { w: 2.62, hang: ['C', ['R', 1, 14, 8, 13, 5], ['R', ['C', 2, ['R', 3, 15, 10]], 6, 7, ['C', 4, 12]]] },
  couch: { w: 1.72, hang: ['R', ['C', 17, 19], 20, ['C', 9, ['R', 11, 21]], ['C', 18, 16]] },
}, GAP = .054;
export const PER_METRE = 1200; // how many pixels a photo gets
// Each photo's place: which wall, and how far from the middle of the photos there, in metres: x to the right, y up. shapes: how wide each one is for its height
export function arrange(shapes) {
  const lin = (n) => { // how wide a part is for its height: w = a * h + b
    if (!Array.isArray(n)) return [shapes[n - 1], 0]; const [k, ...c] = n, all = c.map(lin), g = GAP * (c.length - 1);
    if (k === 'R') return [all.reduce((s, [a]) => s + a, 0), all.reduce((s, [, b]) => s + b, g)]; const s = all.reduce((s, [a]) => s + 1 / a, 0); return [1 / s, (all.reduce((s, [a, b]) => s + b / a, 0) - g) / s];
  };
  const spots = [], put = (on, n, x, y, w, h) => { if (!Array.isArray(n)) { spots[n - 1] = { on, x: x + w / 2, y: y - h / 2, w, h }; return; } const [k, ...c] = n; for (const q of c) { const [a, b] = lin(q); if (k === 'R') { put(on, q, x, y, a * h + b, h); x += a * h + b + GAP; } else { put(on, q, x, y, w, (w - b) / a); y -= (w - b) / a + GAP; } } };
  const n = Object.values(WALLS).flatMap(({ hang }) => hang.flat(9)).filter(Number.isFinite).length; if (shapes.length !== n) throw new Error(`src/photos/wall.js hangs ${n} photos, and there are ${shapes.length}`);
  for (const [on, { w, hang }] of Object.entries(WALLS)) { const [a, b] = lin(hang), h = (w - b) / a; put(on, hang, -w / 2, h / 2, w, h); } return spots;
}
