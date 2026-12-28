import * as THREE from 'three';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';

// The small brass-edged sign across from the elevator's buttons, and the one on a post by the hatch: the ride, or straight there with no motion at all.
// It is not part of the baked light, so its words and its place can change without a bake.
const W = .34, TALL = .15, PX = 3000; // TALL: for each line
const brass = (g) => { const c = new THREE.Color(0xa87a30), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3)); return g; }; // in the shape, because the room's light sets the paint's own color
const SAYS = {
  island: { lines: [['Down in the elevator', 'Twenty seconds'], ['Straight to the lobby', 'No motion']] },
  hatch: { lines: [['Down the rabbit hole', 'Under ten seconds'], ['Straight to the lobby', 'No motion']] },
  zip: { lines: [['Down the zip line', 'Seven seconds'], ['Straight to the beach', 'No motion']] },
  nest: { lines: [['Up to the crow’s nest', 'No motion. The zip line starts there']] },
  landing: { lines: [['Up in the elevator', 'Twenty seconds'], ['Straight to the island', 'No motion']] },
};
// go: what each of the two does. post: { p, ry, says }, where it stands if it is not by the elevator, and which it is, if not the hatch's
export function ways(place, go, post = null) {
  const says = SAYS[post ? post.says || 'hatch' : place.name]; if (!says || !place.def.lift) return null; const H = says.lines.length > 1 ? 2 * TALL : TALL, K = 2 / says.lines.length; const { p: [x, y, z], mid = [0, 2.95], turn = Math.PI } = place.def.lift;
  // the buttons' own plate, mirrored to the other side of the way in
  const [cx, cz] = mid, r = Math.hypot(x - cx, z - cz), a = Math.atan2(x - cx, z - cz), b = 2 * turn - a + Math.sign(turn - a) * .14, g = new THREE.Group(); g.position.set(cx + Math.sin(b) * r, y + .04, cz + Math.cos(b) * r); g.rotation.y = b + Math.PI; if (post) { g.position.set(post.p[0], post.p[1] + 1.08, post.p[2]); g.rotation.y = post.ry; } place.group.add(g);
  const [c, q] = canvas(W * PX, H * PX), rows = says.lines.map((_, i) => ({ top: (.04 + i * .47) * K, bottom: Math.min(.98, (.49 + i * .47) * K), left: .035, right: .965, go: () => go[i]() })), w = c.width, h = c.height; q.fillStyle = '#1e3f5c'; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle';
  says.lines.forEach(([big, small], i) => { const { top, bottom } = rows[i], x0 = w * .05, y0 = h * (top + .025), rh = h * (bottom - top - .05); q.fillStyle = i ? '#17324a' : '#8f3b1c'; q.beginPath(); q.roundRect(x0, y0, w * .9, rh, 34); q.fill(); q.strokeStyle = '#d9a441'; q.lineWidth = 7; q.stroke(); q.fillStyle = '#ffe9bd'; let s = 104; do { q.font = `900 ${s}px Lato`; s -= 2; } while (q.measureText(big).width > w * .8); q.fillText(big, w / 2, y0 + rh * .38); s = 66; do { q.font = `400 ${s}px Lato`; s -= 2; } while (q.measureText(small).width > w * .84); q.fillStyle = '#f0d9a8'; q.fillText(small, w / 2, y0 + rh * .74); });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: settle(texture(c)) })), back = new THREE.Mesh(brass(new THREE.BoxGeometry(W + .024, H + .024, .016).translate(0, 0, -.009)), new THREE.MeshBasicMaterial({ vertexColors: true })), rod = new THREE.Mesh(brass(post ? new THREE.CylinderGeometry(.018, .022, 1.5, 10).translate(0, -.6, -.032) : new THREE.CylinderGeometry(.012, .012, .1, 8).rotateX(Math.PI / 2).translate(0, 0, -.06)), back.material);
  board.userData = { kind: 'panel', rows, size: [W, H] }; g.add(back, rod, board); place.hits.push(board); for (const m of [board, back]) { m.lamplit = true; place.tint?.(m); } return { board, rows, g };
}
