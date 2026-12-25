import * as THREE from 'three';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { heap } from './cheer.js';

// The thank-you plaque, on the lobby's end wall beside the elevator: who inspired this place. It is not in the baked light, so it can change or move without a bake.
// To thank someone else, add a line to THANKS; the plaque grows by itself. Names only, never a logo, and keep SMALL true and up to date: nobody named here should seem to be part of this.
const THANKS = [{ name: 'Walkabout Mini Golf', by: 'by Mighty Coconut', why: 'for inspiring the look of this place.' }];
const SMALL = ['The Runaway Anchor is our own project.', 'Mighty Coconut isn’t involved and hasn’t endorsed it.'];
const AT = { landing: { p: [-1.52, 1.54, 3.85], ry: Math.PI, w: .9 } }; // p: the middle of the plaque. w: how wide
const W = 1400, BRASS = 0xe2ad48;

function face() {
  const [c, g] = canvas(W, 10), todo = [], max = W - 150; let y = 80;
  const line = (text, font, size, color, gap = 1.25) => { // breaks where it has to
    g.font = font.replace('#', size); let now = ''; const put = () => { const s = now, at = y + size * gap / 2; todo.push(() => { g.font = font.replace('#', size); g.fillStyle = color; g.fillText(s, W / 2, at); }); y += size * gap; };
    for (const word of text.split(' ')) { const next = now ? `${now} ${word}` : word; if (now && g.measureText(next).width > max) { put(); now = word; } else now = next; } put();
  };
  line('With thanks to', '400 #px "Special Elite"', 84, '#f0d396');
  for (const { name, by, why } of THANKS) { y += 26; line(name, '900 #px Lato', 118, '#fbf6ec'); if (by) line(by, '700 #px Lato', 72, '#fbf6ec'); if (why) line(why, '400 #px Lato', 72, '#fbf6ec'); }
  y += 40; { const at = y; todo.push(() => { g.fillStyle = '#f0d396'; g.fillRect(W / 2 - 130, at, 260, 5); }); } y += 40; for (const s of SMALL) line(s, '400 #px Lato', 53, '#dfe6ea', 1.35); y += 70;
  c.height = Math.ceil(y); g.fillStyle = '#1e3f5c'; g.fillRect(0, 0, W, y); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const f of todo) f();
  return c;
}

export function thanks(place) {
  const at = AT[place.name]; if (!at) return null;
  const c = face(), w = at.w, h = w * c.height / W, g = new THREE.Group(), back = heap(); g.position.set(...at.p); g.rotation.y = at.ry; place.group.add(g);
  back.add(new THREE.BoxGeometry(w + .036, h + .036, .024).translate(0, 0, -.013), BRASS); for (const x of [-1, 1]) for (const y of [-1, 1]) back.add(new THREE.SphereGeometry(.009, 10, 8).scale(1, 1, .6).translate(x * (w / 2 - .025), y * (h / 2 - .025), .001), 0xffe0a0);
  for (const m of [new THREE.Mesh(back.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })), new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: settle(texture(c)) }))]) { m.lamplit = true; g.add(m); place.tint?.(m); }
  return { g, size: [w, h] };
}
