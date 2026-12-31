import { canvas, texture } from './paint.js';

// A screen you can press: a canvas, and a list of the parts of it that do something.
// W, H are the drawing's own units; `sharp` is how many real pixels each one gets.
export const INK = { navy: '#14293b', deep: '#0d1c2a', lift: '#22425c', gold: '#f0d396', cream: '#fbf6ec', soft: '#b9c7d2', red: '#c8442b' };
export function panel(W, H, sharp = 1) {
  const [c, g] = canvas(Math.round(W * sharp), Math.round(H * sharp)), map = texture(c), rows = [], F = (size, weight = 700) => { g.font = `${weight} ${size}px Lato`; };
  const p = {
    W, H, g, map, rows,
    clear(bg = INK.navy) { rows.length = 0; g.setTransform(sharp, 0, 0, sharp, 0, 0); g.fillStyle = bg; g.fillRect(0, 0, W, H); }, done() { map.needsUpdate = true; },
    zone(x, y, w, h, go, o = {}) { rows.push({ left: x / W, right: (x + w) / W, top: y / H, bottom: (y + h) / H, go, ...o }); },
    box(x, y, w, h, fill, r = 18) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
    // one line of text, shortened with … if it is too long
    text(s, x, y, { size = 56, weight = 700, color = INK.cream, align = 'left', max = 1e9 } = {}) { F(size, weight); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic'; s = String(s ?? ''); if (g.measureText(s).width > max) { while (s && g.measureText(`${s}…`).width > max) s = s.slice(0, -1); s = `${s.trimEnd()}…`; } g.fillText(s, x, y); return g.measureText(s).width; },
    lines(s, x, y, max, { size = 56, weight = 400, color = INK.cream, align = 'left', gap = 1.3 } = {}) { F(size, weight); g.fillStyle = color; g.textAlign = align; let line = ''; for (const w of s.split(' ')) { const t = line ? `${line} ${w}` : w; if (line && g.measureText(t).width > max) { g.fillText(line, x, y); y += size * gap; line = w; } else line = t; } g.fillText(line, x, y); return y + size * gap; },
    button(label, x, y, w, h, go, { on = false, size = 56, icon, max = w - 30, align = 'center' } = {}) { p.box(x, y, w, h, on ? INK.gold : INK.lift, h * .2); if (icon) p.icon(icon, x + w / 2, y + h / 2, Math.min(h * .26, w * .36), on ? INK.navy : INK.cream); else p.text(label, align === 'left' ? x + 30 : x + w / 2, y + h / 2 + size * .35, { size, color: on ? INK.navy : INK.cream, align, max }); if (go) p.zone(x, y, w, h, go, { label }); },
    icon(k, x, y, r, color) { g.fillStyle = color; const tri = (x0, s) => { g.beginPath(); g.moveTo(x0 - s * r * .55, y - r); g.lineTo(x0 - s * r * .55, y + r); g.lineTo(x0 + s * r * .95, y); g.fill(); }; if (k === 'record') { g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x, y, r * .3, 0, 7, true); g.fill(); g.beginPath(); g.arc(x, y, r * .08, 0, 7); g.fill(); } if (k === 'piano') { const w = r * .74; for (const i of [-1, 0, 1]) g.fillRect(x + i * w - w * .44, y - r * 1.5, w * .88, r * 3); g.globalCompositeOperation = 'source-atop'; g.fillStyle = color === INK.navy ? INK.gold : INK.lift; for (const i of [-.5, .5]) g.fillRect(x + i * w - w * .3, y - r * 1.5, w * .6, r * 1.8); g.globalCompositeOperation = 'source-over'; } if (k === 'play') tri(x, 1); if (k === 'pause') { g.fillRect(x - r * .75, y - r, r * .5, r * 2); g.fillRect(x + r * .25, y - r, r * .5, r * 2); } if (k === 'next' || k === 'last') { const s = k === 'next' ? 1 : -1; tri(x - s * r * .75, s); tri(x + s * r * .4, s); } },
  };
  return p;
}
const pictures = new Map(); // covers and posters, kept so paging back is instant
export function picture(url, ready) { let i = pictures.get(url); if (!i) { i = new Image(); i.crossOrigin = 'anonymous'; pictures.set(url, i); if (pictures.size > 240) pictures.delete(pictures.keys().next().value); i.src = url; } if (i.complete) return i.naturalWidth ? i : null; i.addEventListener('load', ready, { once: true }); return null; }
export function square(g, i, x, y, s) { const m = Math.min(i.naturalWidth, i.naturalHeight); g.drawImage(i, (i.naturalWidth - m) / 2, (i.naturalHeight - m) / 2, m, m, x, y, s, s); } // the middle of a picture, cut square
export const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
