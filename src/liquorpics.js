import { canvas, texture } from './paint.js';
import { LIQUOR, SHEET, CUT, labelSize, face as front } from './liquor.js';

// The labels on BC's own bottles (src/liquor.js), all on one sheet. Every one is our own design, in the bar's own lettering: the name, what it is, a thin line round the edge and the bar's little anchor. Nothing is copied from the real ones.
const W = 256, H = 292, FACE = { plain: ['900', 'Lato, sans-serif'], typed: ['400', '"Special Elite", monospace'], grand: ['400', '"Diplomata SC", serif'] }, TYPED = ['Larceny', 'Woodford Reserve', 'Sailor Jerry', 'Four Roses', 'St. Elizabeth', 'Laird’s Applejack', 'Velvet Falernum', 'Ron del Barrilito', 'Buffalo Trace'], GRAND = ['Iwai 45', 'Cynar', '1800', 'Roku'];

const anchor = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = c; g.lineWidth = .17; g.lineCap = 'round'; g.beginPath(); g.arc(0, -.78, .16, 0, 7); g.moveTo(0, -.62); g.lineTo(0, .8); g.moveTo(-.36, -.36); g.lineTo(.36, -.36); g.moveTo(-.72, .22); g.quadraticCurveTo(-.6, .8, 0, .8); g.quadraticCurveTo(.6, .8, .72, .22); g.stroke(); g.restore(); };
// The name goes on one line or two, whichever lets it be bigger
function rows(g, name, [weight, face], wide, tall) {
  const words = name.split(' '), ways = [[name]]; for (let i = 1; i < words.length; i++) ways.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
  let best = null; for (const way of ways) { g.font = `${weight} 100px ${face}`; const size = Math.min(tall / way.length / 1.02, ...way.map((r) => wide / g.measureText(r).width * 100)); if (!best || size > best.size) best = { size, way }; } return best;
}
// One label by itself, three times as fine, for a bottle that you hold up to read (src/bottles.js)
export function closeLabel(q) { const [c, g] = canvas(W * 3, H * 3); g.scale(3, 3); label(g, q); return texture(c); }
function label(g, q) { // in the square of W by H at the corner
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const [shape, , , , paper, ink, trim] = q.label, [w, h] = labelSize(q), cut = CUT[shape]; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = paper; g.fillRect(0, 0, W, H); g.scale(W / w, H / h); // from here on in millimetres, so that nothing comes out squeezed
  const edge = (d) => { g.beginPath(); for (const top of [1, 0]) for (let k = 0; k <= 40; k++) { const x = (top ? k : 40 - k) / 20 - 1, y = cut(x)[top]; g.lineTo(w / 2 + x * (w / 2 - d), h / 2 + (.5 - y) * (h - d * 2)); } g.closePath(); };
  edge(2.2); g.strokeStyle = trim; g.lineWidth = 1.3; g.stroke();
  const pointed = shape === 'diamond', oval = shape === 'oval', tall = h * (pointed ? .3 : oval ? .4 : .46), wide = w * front(q) * (pointed ? .92 : 1), face = FACE[TYPED.includes(q.n) ? 'typed' : GRAND.includes(q.n) ? 'grand' : 'plain'], { size, way } = rows(g, q.n, face, wide, Math.min(tall, 40)), mid = h * (pointed ? .5 : oval ? .48 : .46), high = size * way.length * 1.02;
  g.fillStyle = ink; g.font = `${face[0]} ${size}px ${face[1]}`; way.forEach((r, k) => g.fillText(r, w / 2, mid + (k - (way.length - 1) / 2) * size * 1.02 + size * .05));
  const under = mid + high / 2, room = w * Math.min(front(q), pointed ? .42 : oval ? .6 : 1); g.strokeStyle = trim; g.lineWidth = .9; g.beginPath(); g.moveTo(w / 2 - room * .4, under + 2.4); g.lineTo(w / 2 + room * .4, under + 2.4); g.stroke();
  let s = 6.6; g.font = `700 ${s}px Lato, sans-serif`; s *= Math.min(1, room / g.measureText(q.k).width); g.font = `700 ${s}px Lato, sans-serif`; g.fillText(q.k, w / 2, under + 5.2 + s * .5);
  const above = mid - high / 2, r = Math.min(6.5, (above - 5) / 2.2); if (r > 2.2) anchor(g, w / 2, above - r * 1.15, r, trim); g.restore();
}
export function liquorLabels() {
  const [c, g] = canvas(W * SHEET.across, H * SHEET.down); LIQUOR.forEach((q, i) => { g.save(); g.translate(i % SHEET.across * W, Math.floor(i / SHEET.across) * H); label(g, q); g.restore(); }); g.lineJoin = 'round';
  { const k = LIQUOR.length, X = k % SHEET.across * W, Y = Math.floor(k / SHEET.across) * H; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y); g.fillStyle = '#c08a52'; g.fillRect(0, 0, W, H); g.lineCap = 'round'; // the walnut that stops the Nocello, from the front
    for (let i = 0; i < 46; i++) { let x = rnd() * W, y = rnd() * H, a = (rnd() - .5) * 1.5; g.beginPath(); g.moveTo(x, y); for (let n = 0; n < 5; n++) { a += (rnd() - .5) * 1.5; x += Math.cos(a) * 15; y += Math.sin(a) * 15; g.lineTo(x, y); } g.strokeStyle = i % 3 ? 'rgba(84,48,22,.62)' : 'rgba(236,190,130,.6)'; g.lineWidth = i % 3 ? 7 : 5; g.stroke(); }
    for (const [dy, w, col] of [[0, 34, '#6e4322'], [0, 20, '#d9a869'], [0, 4, '#5a3418']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-9, H / 2 + dy); g.bezierCurveTo(W * .3, H / 2 + 9, W * .7, H / 2 - 9, W + 9, H / 2); g.stroke(); } g.restore(); }
  return texture(c);
}
