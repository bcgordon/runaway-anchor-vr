import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { SHEETS, COUNT } from './shelving.js';
import { owned, onShelf } from './shelf.js';
import { BOOKS, WRITERS, FILMS, RECORDS, BANDS } from './madeup.js';

// Paints the backs of everything on the shelves: books, film cases, tapes, CDs, and the records in the listening room's cabinet.
// With a visitor's own collection (src/shelf.js) that is what they show, and the made-up ones (src/madeup.js) are only on shelves out of reach. When their shelf arrives the same sheets are painted again, so nothing in the rooms has to change.
const CLOTH = ['#8a2f20', '#235260', '#9a6428', '#34462f', '#5a2a3e', '#2b4060', '#c49a56', '#6b4226', '#a8452a', '#2f6a62', '#e0cda0', '#46302a', '#7c3a4a', '#4d6a44', '#b87a30', '#1f3044'], PALE = ['#c49a56', '#e0cda0'];
const JACKET = ['#b5301f', '#1e4f74', '#d99a2b', '#20262c', '#3d6b4a', '#6b2d52', '#e6dcc4', '#c65a2a', '#2c7a80', '#3b3560', '#8e1f2f', '#efe6d2'], LIGHT = ['#d99a2b', '#e6dcc4', '#efe6d2'];
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; }; // the same title always looks the same
const dice = (n) => { let s = n % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
// made-up ones, gone through in a jumbled order so that neighbours on the shelf aren't neighbours in the list
const made = (titles, makers, n, step = 37) => { while (titles.length % step === 0) step++; return Array.from({ length: n }, (_, i) => [titles[i * step % titles.length], makers ? makers[hash(titles[i * step % titles.length]) % makers.length] : '']); };
const some = (all, n) => (all.length <= n ? all : Array.from({ length: n }, (_, i) => all[Math.floor(i * all.length / n)])); // more than there is room for: a fair pick, from A to Z

// A title along a spine that runs down the picture. (x, y): the middle. long, wide: the room there is. One line if it can be read that way, two if not.
function along(g, s, x, y, long, wide, font, most) {
  g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (lines, top) => { let z = top; do g.font = font(z--); while (z > 9 && Math.max(...lines.map((l) => g.measureText(l).width)) > long); return z + 1; };
  let lines = [s], size = fit(lines, Math.min(most, wide * .8)); const words = s.split(' ');
  if (size < wide * .5 && words.length > 1) { let best = null; for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], n = Math.max(...two.map((l) => l.length)); if (!best || n < best.n) best = { two, n }; } const z = fit(best.two, wide * .46); if (z > size) { lines = best.two; size = z; } }
  g.font = font(size); lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 1.04 + size * .05)); g.restore();
}
const heavy = (z) => `900 ${z}px Lato`, bold = (z) => `700 ${z}px Lato`, typed = (z) => `400 ${z}px "Special Elite"`, slanted = (z) => `italic 700 ${z}px Lato`;
const round = (g, w, h, dark) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, `rgba(0,0,0,${dark})`); q.addColorStop(.18, 'rgba(0,0,0,.06)'); q.addColorStop(.42, 'rgba(255,250,230,.15)'); q.addColorStop(.78, 'rgba(0,0,0,.06)'); q.addColorStop(1, `rgba(0,0,0,${dark})`); g.fillStyle = q; g.fillRect(0, 0, w, h); };
const inCell = (g, s, n, f) => { g.save(); g.translate(n % s.cols * s.w, Math.floor(n / s.cols) * s.h); g.beginPath(); g.rect(0, 0, s.w, s.h); g.clip(); f(); g.restore(); };

// Everything by one writer is bound alike, so a series stands together the way it does at home.
// bare: an old binding with bands and no title, a little darker, so that it stays in the background
function book(g, W, H, [title, by, bare]) {
  const n = hash(by || title + (bare ? 'bare' : '')), r = dice(hash(title + by)), col = CLOTH[n % 16], pale = PALE.includes(col), ink = pale ? '#4a2418' : '#f0d08a', style = bare ? [0, 1, 1, 3, 4][(n >>> 5) % 5] : (n >>> 5) % 6, face = [heavy, bold, typed, slanted][(n >>> 9) % 4], bar = (y, h) => g.fillRect(4, y, W - 8, h);
  g.fillStyle = col; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,240,210' : '20,10,5'},.05)`; g.fillRect(r() * W, r() * H, 2 + r() * 16, 2); }
  if (style === 2) { g.fillStyle = pale ? '#7a2a1e' : '#20140e'; g.fillRect(2, 34, W - 4, 330); } g.fillStyle = ink;
  if (style === 0) for (const y of [14, 22, 484, 492]) bar(y, 3); if (style === 1) for (const y of [22, 368, 486]) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 6, W, 5); g.fillStyle = ink; bar(y, 2); bar(y + 4, 2); } if (style === 2) { bar(34, 3); bar(361, 3); } if (style === 3) { bar(12, 9); bar(490, 9); } if (style === 4) { bar(14, 3); bar(372, 2); bar(494, 3); } if (style === 5) { bar(372, 2); g.beginPath(); g.arc(W / 2, 20, 9, 0, 7); g.fill(); }
  if (bare) { if (style === 1) for (const y of [135, 250]) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 6, W, 5); g.fillStyle = ink; bar(y, 2); bar(y + 4, 2); } g.fillStyle = 'rgba(12,6,3,.32)'; g.fillRect(0, 0, W, H); round(g, W, H, .55); return; }
  g.fillStyle = style === 2 && pale ? '#f0d9a0' : ink; along(g, title, W / 2, 200, 312, W - 8, face, 42); if (by) { g.fillStyle = ink; along(g, by, W / 2, 430, 102, W - 14, bold, 22); }
  round(g, W, H, .55);
}
function film(g, W, H, [title, , kind]) {
  const n = hash(title), col = JACKET[n % 12], ink = LIGHT.includes(col) ? '#1d1a17' : '#f6eedc', disc = kind === 'Blu-ray';
  g.fillStyle = disc ? '#1f5f9e' : '#17181a'; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(4, disc ? 40 : 7, W - 8, H - (disc ? 47 : 14)); if (disc) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(5, 5, 3, 32); }
  g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(4, 440, W - 8, 65); g.fillStyle = ink; along(g, disc ? 'BLU-RAY' : 'DVD', W / 2, 472, 54, W - 14, bold, 15); along(g, title, W / 2, 238, 376, W - 10, [heavy, bold, slanted][(n >>> 7) % 3], 34); round(g, W, H, .4);
}
function tape(g, W, H, [title]) {
  const n = hash(title), col = JACKET[n % 12], ink = LIGHT.includes(col) ? '#1d1a17' : '#f6eedc', kind = n % 3 === 0;
  g.fillStyle = col; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.fillRect(0, 44, W, 3); g.fillRect(0, 50, W, 3); along(g, 'VHS', W / 2, 22, 34, W - 12, heavy, 18); along(g, title, W / 2, 230, 330, W - 6, [heavy, slanted][(n >>> 7) % 2], 34);
  if (kind) { g.fillStyle = '#f2cf3a'; g.fillRect(3, 412, W - 6, 88); g.fillStyle = '#1d1a17'; along(g, 'BE KIND REWIND!', W / 2, 456, 80, W - 8, heavy, 17); } else { g.fillRect(0, 470, W, 3); } round(g, W, H, .3);
}
function cd(g, W, H, [title, by]) {
  const n = hash(by + title), col = JACKET[n % 12], ink = LIGHT.includes(col) ? '#1d1a17' : '#f6eedc';
  g.fillStyle = col; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 0, 3, H); g.fillStyle = ink; if (by) { along(g, by, W / 2, 128, 220, W - 8, bold, 32); along(g, title, W / 2, 378, 240, W - 8, heavy, 32); } else along(g, title, W / 2, 256, 480, W - 8, heavy, 34); round(g, W, H, .35);
}
const things = () => ({ books: owned('last', 'Books'), bluray: owned('', 'Blu-ray'), dvd: owned('', 'DVD'), tape: owned('', 'VHS'), cd: owned('maker', 'CD'), vinyl: owned('maker', 'Vinyl') });
export const stocked = () => { const t = things(), n = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.length])); return Object.values(n).some((v) => v) ? n : null; }; // how many of each there are, or null with no collection
const SHEET = {
  books: (g) => { const s = SHEETS.books, own = some(things().books, s.most), all = stocked() ? [...own, ...Array.from({ length: s.own - own.length }, (_, i) => [`${i}`, '', true]), ...made(BOOKS, WRITERS, COUNT(s) - s.own)] : made(BOOKS, WRITERS, COUNT(s)); all.forEach((t, n) => inCell(g, s, n, () => book(g, s.w, s.h, t))); },
  cases: (g) => { const s = SHEETS.cases, { bluray, dvd, tape: tapes, cd: cds } = things(), films = [...bluray.map((t) => [...t, 'Blu-ray']), ...dvd.map((t) => [...t, 'DVD'])], fill = made(FILMS, null, 400).map(([t], i) => [t, '', i % 3 ? 'Blu-ray' : 'DVD']);
    for (const [[at, room], own, more, draw] of [[s.film, films, fill, film], [s.tape, tapes, fill.slice(180), tape], [s.cd, cds, made(RECORDS, BANDS, 82), cd]]) { const all = stocked() ? some(own, room) : more.slice(0, room); all.forEach((t, i) => inCell(g, s, at + i, () => draw(g, s.w, s.h, t))); } inCell(g, s, s.side, () => { g.fillStyle = '#26282c'; g.fillRect(0, 0, s.w, s.h); }); },
  // one strip for the whole cabinet: as many records as there are. With no collection, or a small one, up to 150 more. The strip is 86 cm by 33, so letters are drawn wider than tall to come out right
  spines: (g, c) => { const own = some(things().vinyl, 260), all = stocked() ? [...own, ...Array.from({ length: Math.max(0, 150 - own.length) }, (_, i) => ['', '', i])] : made(RECORDS, BANDS, 180, 11), w = c.width / all.length, k = (c.width / .86) / (c.height / .33); all.forEach(([title, by, bare = ''], i) => { const n = hash(by + title + bare), col = [...JACKET, '#2f6a72', '#f2ebd9', '#3a3632'][n % 15], ink = [...LIGHT, '#f2ebd9'].includes(col) ? '#1d1a17' : '#f6eedc', W = w / k, H = c.height; g.save(); g.translate(i * w, 0); g.scale(k, 1); g.beginPath(); g.rect(0, 0, W + .5, H); g.clip(); g.fillStyle = col; g.fillRect(0, (n >>> 6) % 9, W + .5, H); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(W - .8, 0, 1.3, H); g.fillStyle = ink; if (by) along(g, by, W / 2, 250, 400, W - 1, bold, 14); if (title) along(g, title, W / 2, 720, 500, W - 1, heavy, 14); g.restore(); }); },
};
export const sheets = [];
const SIZE = { books: [SHEETS.books.W, SHEETS.books.H], cases: [SHEETS.cases.W, SHEETS.cases.H], spines: [4096, 1024] }, shown = [];
export const sheet = (name) => { const [c, g] = canvas(...SIZE[name]), t = texture(c), draw = () => { [c.width, c.height] = SIZE[name]; settle(t); g.fillStyle = '#17120e'; g.fillRect(0, 0, c.width, c.height); SHEET[name](g, c); t.needsUpdate = true; }; t.userData.tall = c.height; draw(); shown.push(draw); sheets.push(t); return t; };
onShelf(() => shown.forEach((f) => f()));
