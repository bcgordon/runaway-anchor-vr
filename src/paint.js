import * as THREE from 'three';
import { MENU } from './menu.js'; import { settle } from './lean.js';

// Everything drawn in 2D: wood grain, the sea, the signs, the rug, the menu board and the drink card.

let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export function texture(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Wood in soft planks, pale so each piece keeps its own colour. n: planks per metre.
export function wood(n = 6, gap = .3) {
  const W = 1024, H = 1024, [c, g] = canvas(W, H); g.fillStyle = '#efe9e4'; g.fillRect(0, 0, W, H); const ph = H / n;
  for (let p = 0; p < n; p++) {
    const y = p * ph, cut = rnd() * W;
    for (const [x0, w] of [[cut - W, W], [cut, W]]) { g.save(); g.beginPath(); g.rect(x0, y, w, ph); g.clip(); g.fillStyle = `rgba(${rnd() < .5 ? '255,240,220' : '60,30,20'},${rnd() * .16})`; g.fillRect(x0, y, w, ph); g.restore(); }
    for (let i = 0; i < 16; i++) { const yy = y + rnd() * ph, k = 1 + Math.floor(rnd() * 2), a = rnd() * 9, q = rnd() * 6.28; g.strokeStyle = `rgba(70,36,22,${.04 + rnd() * .09})`; g.lineWidth = 1.5 + rnd() * 5; g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, Math.max(y, Math.min(y + ph, yy + Math.sin(x / W * 6.2832 * k + q) * a))); g.stroke(); }
    g.fillStyle = `rgba(40,20,12,${gap})`; g.fillRect(0, y, W, 5); if (gap > .4) g.fillRect(cut, y, 5, ph);
  }
  return texture(c, true);
}
export function velvet() { const [c, g] = canvas(256, 256); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { const x = rnd() * 256, y = rnd() * 256, r = 10 + rnd() * 34, q = g.createRadialGradient(x, y, 0, x, y, r), v = rnd() < .5 ? '255,255,255' : '120,120,120'; q.addColorStop(0, `rgba(${v},.09)`); q.addColorStop(1, `rgba(${v},0)`); g.fillStyle = q; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.setTransform(1, 0, 0, 1, dx, dy); g.fillRect(x - r, y - r, r * 2, r * 2); } g.setTransform(1, 0, 0, 1, 0, 0); } return texture(c, true); }

// A red wool rug: borders, a middle medallion and scattered flowers.
export function rug() {
  const W = 1600, H = 1400, [c, g] = canvas(W, H), band = (d, col) => { g.fillStyle = col; g.fillRect(d, d, W - 2 * d, H - 2 * d); };
  band(0, '#e2c79a'); band(18, '#8e2f1c'); band(40, '#d9b27a'); band(52, '#5e2418'); band(170, '#d9b27a'); band(184, '#2f4a56'); band(214, '#d9b27a'); band(226, '#b2432a');
  const flower = (x, y, r, a, b, n = 8) => { g.fillStyle = a; for (let i = 0; i < n; i++) { const t = i / n * 6.283; g.beginPath(); g.ellipse(x + Math.cos(t) * r * .62, y + Math.sin(t) * r * .62, r * .42, r * .24, t, 0, 7); g.fill(); } g.fillStyle = b; g.beginPath(); g.arc(x, y, r * .3, 0, 7); g.fill(); };
  const vine = (x0, y0, x1, y1, n) => { g.strokeStyle = '#d9a76a'; g.lineWidth = 6; g.beginPath(); const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L; for (let i = 0; i <= 160; i++) { const t = i / 160, w = Math.sin(t * n * Math.PI) * 26; g.lineTo(x0 + (x1 - x0) * t + nx * w, y0 + (y1 - y0) * t + ny * w); } g.stroke(); for (let i = 0; i < n; i++) { const t = (i + .5) / n; flower(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 34, i % 2 ? '#e6c48c' : '#c65a36', i % 2 ? '#8e2f1c' : '#f0dcb0'); } };
  vine(111, 111, W - 111, 111, 15); vine(111, H - 111, W - 111, H - 111, 15); vine(111, 111, 111, H - 111, 13); vine(W - 111, 111, W - 111, H - 111, 13);
  g.translate(W / 2, H / 2); for (const [s, col] of [[1, '#d9b27a'], [.96, '#7c2a1a'], [.72, '#d9b27a'], [.69, '#35525c'], [.42, '#c65a36']]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200 * 6.2832, r = s * (330 + 34 * Math.cos(t * 12)); g.lineTo(Math.cos(t) * r * 1.2, Math.sin(t) * r); } g.fill(); }
  flower(0, 0, 130, '#f0dcb0', '#8e2f1c', 10); for (let i = 0; i < 12; i++) { const t = i / 12 * 6.2832; flower(Math.cos(t) * 225, Math.sin(t) * 186, 30, '#e6c48c', '#c65a36'); flower(Math.cos(t + .26) * 335, Math.sin(t + .26) * 278, 32, '#d98a56', '#f0dcb0'); }
  for (let i = 0; i < 80; i++) { const x = (rnd() - .5) * 1080, y = (rnd() - .5) * 890; if (Math.hypot(x / 1.2, y) > 410) flower(x, y, 20 + rnd() * 14, ['#e6c48c', '#8e2f1c', '#d98a56'][i % 3], '#f3dfb6', 6); } g.setTransform(1, 0, 0, 1, 0, 0);
  return texture(c);
}

export function sign(text, { w = 2048, h = 300, bg = '#1e3246', fg = '#f0d396', size = 170, font = '"Diplomata SC"', weight = 400, border = true, lines, under } = {}) {
  const [c, g] = canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = fg; g.lineWidth = h * .02; g.strokeRect(h * .07, h * .07, w - h * .14, h - h * .14); g.lineWidth = h * .008; g.strokeRect(h * .11, h * .11, w - h * .22, h - h * .22); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const ls = lines || [text];
  let s = size; do { g.font = `${weight} ${s}px ${font}, Georgia, serif`; s -= 2; } while (Math.max(...ls.map((l) => g.measureText(l).width)) > w - h * .4);
  const up = under ? h * .13 : 0; ls.forEach((l, i) => g.fillText(l, w / 2, h / 2 - up + (i - (ls.length - 1) / 2) * s * 1.35 + s * .04));
  if (under) { const y = h * .7; g.font = `${weight} ${h * .2}px ${font}, Georgia, serif`; g.fillText(under, w / 2, y); const half = g.measureText(under).width / 2 + h * .14; for (const k of [-1, 1]) g.fillRect(w / 2 + k * (half + h * .3) - h * .3, y - h * .015, h * .6, h * .02); } // a small line beneath, between two rules
  return settle(texture(c));
}

export function wrap(g, text, x, y, max, lh, draw = true) {
  let line = ''; for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > max && line) { if (draw) g.fillText(line, x, y); y += lh; line = word; } else line = t; }
  if (draw) g.fillText(line, x, y); return y + lh;
}

// The board. Returns its texture and where each drink sits (0..1 from the top), so a pointer can find it.
export const BOARD = { w: 1100, h: 2100 };
export function menuBoard(seal) {
  const { w: W, h: H } = BOARD, [c, g] = canvas(W, H), rows = [];
  g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f6b2c'; g.fillRect(40, 40, W - 80, 300);
  g.strokeStyle = '#e4573a'; g.lineWidth = 7; g.strokeRect(62, 62, W - 124, 256); g.lineWidth = 2.5; g.strokeRect(76, 76, W - 152, 228);
  g.save(); g.beginPath(); g.arc(218, 190, 104, 0, 7); g.fillStyle = '#fbf6ec'; g.fill(); g.drawImage(seal, 116, 88, 204, 204); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#fbf6ec'; g.font = '400 44px "Diplomata SC", serif'; g.fillText('The Runaway', 668, 165); g.fillText('Anchor', 668, 230); g.font = '700 38px Lato'; g.fillStyle = '#f0d396'; g.fillText(MENU.season, 668, 284);
  g.strokeStyle = '#444'; g.lineWidth = 2; const bulbs = ['#c8322b', '#2f7d45', '#e2a83b'];
  for (let k = 0, n = 0; k < 7; k++) { const x0 = 60 + k * 140; g.beginPath(); g.moveTo(x0, 342); g.quadraticCurveTo(x0 + 70, 392, x0 + 140, 342); g.stroke(); for (const t of [.2, .5, .8]) { const x = x0 + 140 * t, y = 342 + 100 * t * (1 - t); g.fillStyle = bulbs[n++ % 3]; g.beginPath(); g.ellipse(x, y + 13, 7, 13, 0, 0, 7); g.fill(); } }
  g.textAlign = 'left'; let y = 462; const bands = { tan: '#e2c1a6', blue: '#aebac6' };
  for (const s of MENU.sections) {
    g.fillStyle = '#1e3f5c'; g.font = '900 50px Lato'; g.fillText(s.title, 60, y); y += 26;
    for (const d of s.drinks) {
      const top = y; g.font = 'italic 400 36px Lato'; const lines = Math.round((wrap(g, d.with, 0, 0, W - 180, 44, false)) / 44), h = 74 + lines * 44 + 16;
      if (d.band) { g.fillStyle = bands[d.band]; g.fillRect(56, top, W - 112, h - 6); }
      g.fillStyle = '#17131f'; g.font = '700 44px Lato'; g.fillText(d.name, 82, top + 52); g.font = 'italic 400 36px Lato'; g.fillStyle = '#2c2636'; wrap(g, d.with, 82, top + 100, W - 180, 44);
      rows.push({ drink: d, top: top / H, bottom: (top + h - 6) / H }); y += h;
    }
    y += 58;
  }
  return { map: texture(c), rows, shape: H / W };
}

// The big one built into the wall: the same drinks across two columns, in larger type.
export function wallMenu(seal) {
  const W = 2600, H = 1800, [c, g] = canvas(W, H), rows = [], bands = { tan: '#e2c1a6', blue: '#aebac6' }, CW = 1190;
  g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f6b2c'; g.fillRect(50, 50, W - 100, 310); g.strokeStyle = '#e4573a'; g.lineWidth = 9; g.strokeRect(76, 76, W - 152, 258); g.lineWidth = 3; g.strokeRect(94, 94, W - 188, 222);
  g.fillStyle = '#fbf6ec'; g.beginPath(); g.arc(300, 205, 126, 0, 7); g.fill(); g.drawImage(seal, 177, 82, 246, 246);
  g.textAlign = 'center'; g.font = '400 86px "Diplomata SC", serif'; g.fillText('The Runaway Anchor', W / 2 + 180, 210); g.font = '700 58px Lato'; g.fillStyle = '#f0d396'; g.fillText(MENU.season, W / 2 + 180, 294);
  g.strokeStyle = '#444'; g.lineWidth = 3; const bulbs = ['#c8322b', '#2f7d45', '#e2a83b']; for (let k = 0, n = 0; k < 14; k++) { const S = (W - 120) / 14, x0 = 60 + k * S; g.beginPath(); g.moveTo(x0, 364); g.quadraticCurveTo(x0 + S / 2, 424, x0 + S, 364); g.stroke(); for (const t of [.2, .5, .8]) { g.fillStyle = bulbs[n++ % 3]; g.beginPath(); g.ellipse(x0 + S * t, 380 + 120 * t * (1 - t), 9, 17, 0, 0, 7); g.fill(); } }
  g.textAlign = 'left'; const [first, ...rest] = MENU.sections;
  [[first], rest].forEach((sections, col) => { const x = 75 + col * (CW + 70); let y = 530; for (const s of sections) {
    g.fillStyle = '#1e3f5c'; g.font = '900 74px Lato'; g.fillText(s.title, x + 6, y); y += 34;
    for (const d of s.drinks) { const top = y; g.font = 'italic 400 58px Lato'; const lines = Math.round(wrap(g, d.with, 0, 0, CW - 70, 68, false) / 68), h = 108 + lines * 68 + 34;
      if (d.band) { g.fillStyle = bands[d.band]; g.fillRect(x, top, CW, h - 10); } g.fillStyle = '#17131f'; g.font = '700 70px Lato'; g.fillText(d.name, x + 34, top + 80); g.font = 'italic 400 58px Lato'; g.fillStyle = '#2c2636'; wrap(g, d.with, x + 34, top + 154, CW - 70, 68);
      rows.push({ drink: d, top: top / H, bottom: (top + h - 10) / H, left: x / W, right: (x + CW) / W }); y += h; } y += 84; } });
  return { map: texture(c), rows };
}

export function card() {
  const [c, g] = canvas(1024, 768), map = texture(c);
  const draw = (d) => {
    g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, 1024, 768); g.fillStyle = '#1e3f5c'; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 742, 1024, 26);
    g.textAlign = 'left'; g.fillStyle = '#1e3f5c'; g.font = '900 82px Lato'; let y = wrap(g, d.name.replace(/ \(.*\)/, ''), 56, 125, 830, 88);
    g.fillStyle = '#7a3b22'; g.font = 'italic 700 54px Lato'; y = wrap(g, d.with, 56, y + 2, 920, 64); g.fillStyle = '#17131f'; g.font = '400 52px Lato'; wrap(g, d.notes, 56, y + 26, 920, 62); g.fillStyle = '#1e3f5c'; g.beginPath(); g.arc(958, 92, 44, 0, 7); g.fill(); g.strokeStyle = '#fbf6ec'; g.lineWidth = 11; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(940, 92 - 18 * s); g.lineTo(976, 92 + 18 * s); g.stroke(); } map.needsUpdate = true; // the cross says it can be put away; pressing anywhere on it does
  };
  return { map, draw };
}
