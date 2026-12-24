// Where each title is on the two sheets of spines: `books`, and `cases` for films, tapes and CDs. The shelves (src/places) and the painter (src/spines.js) both go by this.
// own: how many of the books come from a visitor's own collection. The rest are always made up.
export const SHEETS = {
  books: { W: 4096, H: 4096, w: 56, h: 512, cols: 73, rows: 8, own: 448 },
  cases: { W: 4096, H: 2048, w: 48, h: 512, cols: 85, rows: 4, film: [0, 174], tape: [174, 32], cd: [206, 81] }, // [first, how many]: as many as there is room for in the Berth
};
export const COUNT = (s) => s.cols * s.rows;
// moves a flat piece's picture, laid out from 0 to 1, onto one spine of a sheet
export function onSheet(geo, unit, sheet, n) {
  const s = SHEETS[sheet], u = geo.attributes.uv, x = (n % s.cols) * s.w, y = Math.floor(n / s.cols) * s.h;
  for (let i = 0; i < u.count; i++) u.setXY(i, (x + 1 + unit[i * 2] * (s.w - 2)) / s.W, 1 - (y + s.h - 2 - unit[i * 2 + 1] * (s.h - 4)) / s.H);
}
