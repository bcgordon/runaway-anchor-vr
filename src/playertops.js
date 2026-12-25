import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import paper from './decks/paper.jpg'; import stripes from './decks/stripes.jpg'; import logo from './decks/oymlogo.png'; import bc from './decks/sig-bc.png';

// The tops of the two record players, painted the way myStereo draws them (1000 by 740, here at twice the size). players.js cuts the raised pieces out of the same painting.
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const grad = (g, x0, y0, x1, y1, list) => { const q = g.createLinearGradient(x0, y0, x1, y1); list.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
const pill = (g, x, y, w, text, [bg, fg]) => { g.fillStyle = bg; g.fillRect(x + 1, y + 1, w - 2, 32); g.fillStyle = fg; g.font = '900 18px Lato'; g.textAlign = 'center'; g.fillText(text, x + w / 2, y + 23.5); };
const PAINT = {
  type: (g, { bc }) => { g.fillStyle = '#f5efe1'; g.fillRect(0, 0, 1000, 740); const q = g.createRadialGradient(300, 74, 10, 300, 74, 620); q.addColorStop(0, '#fffdf6'); q.addColorStop(1, 'rgba(255,253,246,0)'); g.fillStyle = q; g.fillRect(0, 0, 1000, 533); g.fillStyle = '#a6dcc9'; g.fillRect(0, 533, 1000, 207); g.fillStyle = grad(g, 0, 298, 0, 344, [[0, '#f6f8f9'], [.38, '#b7bec3'], [.52, '#eef1f2'], [1, '#8c949a']]); g.fillRect(784, 294, 180, 54); g.fillStyle = '#23282b'; g.font = 'italic 700 27px "Special Elite"'; g.textAlign = 'center'; g.fillText('Letters', 874, 330); if (bc) g.drawImage(bc, 788, 380, 172, 111);
    for (const [x, t, c] of [[808, '33⅓', '#b3261e'], [898, '45', '#2b3236']]) { g.fillStyle = '#f3ecda'; g.beginPath(); g.arc(x, 638, 36, 0, 7); g.fill(); g.fillStyle = c; g.font = '400 25px "Special Elite"'; g.textAlign = 'center'; g.fillText(t, x, 648); } },
  oym: (g, { paper, stripes, logo }) => { g.fillStyle = '#efe7d5'; g.fillRect(0, 0, 1000, 740); if (paper) for (let x = 0; x < 1000; x += 600) for (let y = 0; y < 740; y += 260) g.drawImage(paper, x, y, 600, 260); if (stripes) for (let x = 0; x < 1000; x += 157) g.drawImage(stripes, x, 674, 157.5, 66); if (logo) g.drawImage(logo, 735, 470, 240, 81); pill(g, 830, 611, 66, '33⅓', ['#c8432a', '#fff']); pill(g, 910, 611, 50, '45', ['#e2dac6', '#6b6358']); },
};
const ART = { oym: { paper, stripes, logo }, type: { bc } };
export function playerTop(id) { const [c, g] = canvas(2000, 1480), t = texture(c); g.scale(2, 2); PAINT[id](g, {}); (async () => { await document.fonts.load('20px "Special Elite"').catch(() => {}); await document.fonts.load('900 20px Lato').catch(() => {}); const got = Object.fromEntries(await Promise.all(Object.entries(ART[id]).map(async ([k, s]) => [k, await load(s)]))); PAINT[id](g, got); t.needsUpdate = true; settle(t); })(); return t; }
