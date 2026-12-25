// Where each title is on the two sheets of spines: `books`, and `cases` for films, tapes and CDs. The shelves (src/places) and the painter (src/spines.js) both go by this.
// own: where the made-up books that never change begin. Before that come a visitor's own books, `most` of them at most, and then old bindings with no title. With no collection, those are made up too.
// side: a plain dark piece, for the sides of a case.
export const SHEETS = {
  books: { W: 4096, H: 4096, w: 56, h: 512, cols: 73, rows: 8, own: 448, most: 416 },
  cases: { W: 4096, H: 2048, w: 48, h: 512, cols: 85, rows: 4, film: [0, 174], tape: [174, 32], cd: [206, 81], side: 339 }, // [first, how many]: as many as there is room for in the Berth
};
export const COUNT = (s) => s.cols * s.rows;
const at = (s, n, u, v) => [(n % s.cols * s.w + 1 + u * (s.w - 2)) / s.W, 1 - (Math.floor(n / s.cols) * s.h + s.h - 2 - v * (s.h - 4)) / s.H];
// moves a flat piece's picture, laid out from 0 to 1, onto one spine of a sheet
export function onSheet(geo, unit, sheet, n) {
  const s = SHEETS[sheet], u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, ...at(s, n, unit[i * 2], unit[i * 2 + 1]));
}

// Once a visitor's own collection is here, nothing made up is left within reach. `backs` is every book and case in a place, in the order they were built, and says where each one stands:
//   eye: [bay, shelf] on the Book Well's shelves at eye level, shelf 0 being the best. high: too high to reach. run: which run of cases it is in
// have: { books, bluray, dvd, tape, cd }, how many there are of each, or null for none at all. Gives back a list as long as `backs`: a number on the sheet, null for a case that isn't there, or undefined to leave it as it was built
export function restock(backs, have) {
  const out = new Array(backs.length); if (!have) return out;
  const { own, most, cols, rows } = SHEETS.books, n = Math.min(have.books, most), eye = backs.map((f, i) => [f.eye, i]).filter(([e]) => e), bays = [...new Set(eye.map(([e]) => e[0]))];
  if (eye.length) { // the two best shelves all the way round, and in as many of the last bays as it takes, a third above them
    let taken = [], extra = 0; do { const from = bays.length - extra; taken = eye.filter(([[bay, shelf]]) => shelf < 2 || bays.indexOf(bay) >= from).sort(([a, i], [b, j]) => a[0] - b[0] || (a[1] + 1) % 3 - (b[1] + 1) % 3 || i - j); } while (taken.length < n && extra++ < bays.length); // the third shelf is the highest, so it is read first
    taken.slice(0, n).forEach(([, i], k) => { out[i] = k; });
  }
  const runs = {}; backs.forEach((f, i) => {
    if (f.sheet === 'cases') { (runs[f.kind] ||= []).push(i); return; } if (f.high || out[i] !== undefined) return; // up there the made-up ones can stay
    out[i] = !eye.length && n ? (i * 89 + Math.floor(i / n) * 7) % n : n + i * 37 % (own - n); // elsewhere, second copies in no order; low in the Well, bindings with no title
  });
  for (const [kind, list] of Object.entries(runs)) { const [first, room] = SHEETS.cases[kind], fill = (slots, from, many) => slots.forEach((i, k) => { out[i] = k < many ? first + from + k : null; });
    if (kind !== 'film') { fill(list, 0, Math.min(room, have[kind])); continue; }
    const last = list.filter((i) => backs[i].run === 2), rest = list.filter((i) => backs[i].run !== 2); if (have.bluray <= rest.length && have.dvd <= last.length) { fill(rest, 0, have.bluray); fill(last, have.bluray, have.dvd); } else fill(list, 0, Math.min(room, have.bluray + have.dvd)); } // DVDs have a shelf of their own as long as they fit
  return out;
}
// Puts that on the shelves. geo: the place's two finished shapes, { books, cases }
export function rearrange(backs, geo, have) {
  const list = restock(backs, have), start = { books: 0, cases: 0 };
  backs.forEach((f, i) => { const g = geo[f.sheet], from = start[f.sheet], s = SHEETS[f.sheet], n = list[i]; start[f.sheet] += f.many; if (!g) return; const { uv, position: p } = g.attributes; f.was ||= { uv: uv.array.slice(from * 2, (from + f.many) * 2), p: p.array.slice(from * 3, (from + f.many) * 3) };
    uv.array.set(f.was.uv, from * 2); p.array.set(f.was.p, from * 3); if (n === null) for (let v = 1; v < f.many; v++) p.array.set(f.was.p.subarray(0, 3), (from + v) * 3); else if (n !== undefined) for (let v = 0; v < f.unit.length / 2; v++) uv.setXY(from + v, ...at(s, n, f.unit[v * 2], f.unit[v * 2 + 1])); }); // a case that isn't there is folded up into one of its corners
  for (const g of Object.values(geo)) if (g) g.attributes.uv.needsUpdate = g.attributes.position.needsUpdate = true;
}
