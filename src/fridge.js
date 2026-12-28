import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, texture } from './paint.js';
import { settle } from './lean.js';
import { door as heard } from './sounds.js';

// The little fridge in the den, behind the lower door of the liquor cabinet nearest the couch. Press the door and it swings open, the light inside comes on, and you can take a can. Shut it, and it fills itself up again.
// The door is part of the baked room (`fridge:` in src/places/hutch.js) and only turns here. Everything behind it is made here and lit by its own lamp, so it needs no bake.
// Both drinks are made up for this fridge, name, colors and all. No real maker's drink should go in it.
// me: { say, over, calm, things, held(thing): you have it in your hand }
export const CAN = { r: .033, tall: .122 };
const WIDE = 4, FRONT = 2, OPEN = 1.95, KEEP = 8; // four to a row, and the two front rows can be taken. OPEN: how far the door swings. KEEP: cans left lying about. Past this, the oldest is cleared away

// ---- the cans: one picture for both, with their two labels and, at the bottom, a lid
const SODAS = [{ name: 'Barnacle Cola', row: 0 }, { name: 'Lime Squall', row: 1 }];
let art = null; function cans() {
  if (art) return art; const [c, g] = canvas(1024, 1024), F = (s, w = 900) => { g.font = `${w} ${s}px Lato`; }, mid = (t, x, y, max) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, max); };
  const label = (y, paint) => { g.save(); g.beginPath(); g.rect(0, y, 1024, 400); g.clip(); g.translate(0, y); for (const x of [0, 512]) { g.save(); g.beginPath(); g.rect(x, 0, 512, 400); g.clip(); g.translate(x, 0); paint(); g.restore(); } g.restore(); }; // the same twice round, so there is always a name in front
  label(0, () => { // brick red, a cream porthole with a barnacle in it, and the name in plain capitals
    g.fillStyle = '#a81f1c'; g.fillRect(0, 0, 512, 400); g.fillStyle = '#7d1413'; g.fillRect(0, 318, 512, 82); g.fillStyle = '#f3e6c6'; g.fillRect(0, 306, 512, 8); g.beginPath(); g.arc(256, 120, 82, 0, 7); g.fill(); g.strokeStyle = '#e0a23a'; g.lineWidth = 12; g.beginPath(); g.arc(256, 120, 80, 0, 7); g.stroke();
    g.fillStyle = '#5b2414'; g.beginPath(); g.moveTo(196, 166); g.lineTo(230, 78); g.lineTo(282, 78); g.lineTo(316, 166); g.closePath(); g.fill(); g.strokeStyle = '#f3e6c6'; g.lineWidth = 6; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(256 + k * 10, 92); g.lineTo(256 + k * 28, 164); g.stroke(); } g.fillStyle = '#1d0c08'; g.beginPath(); g.ellipse(256, 80, 27, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#f3e6c6'; F(66); mid('BARNACLE', 256, 260, 318); F(46); mid('C O L A', 256, 357, 300);
  });
  label(400, () => { // sea green, a lime for a sun, and yellow rain blown sideways
    const q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, '#0e5a3c'); q.addColorStop(1, '#39a33e'); g.fillStyle = q; g.fillRect(0, 0, 512, 400); g.lineCap = 'round'; g.strokeStyle = '#e9e24a'; g.lineWidth = 7; for (let i = 0; i < 22; i++) { const x = (i * 149) % 500, y = 20 + (i * 83) % 150; if (Math.hypot(x - 240, y - 104) < 108) continue; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 20, y + 30); g.stroke(); }
    g.fillStyle = '#d9ec7c'; g.beginPath(); g.arc(256, 104, 78, 0, 7); g.fill(); g.fillStyle = '#5fae35'; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(256 + Math.cos(a) * 12, 104 + Math.sin(a) * 12); g.arc(256, 104, 62, a - .3, a + .3); g.closePath(); g.fill(); } g.strokeStyle = '#2f7a2a'; g.lineWidth = 9; g.beginPath(); g.arc(256, 104, 78, 0, 7); g.stroke();
    g.fillStyle = '#f6f3dc'; for (const y of [322, 346]) { g.beginPath(); g.moveTo(0, 400); for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 512 * Math.PI * 8 + y) * 10); g.lineTo(512, 400); g.fill(); g.fillStyle = '#0e5a3c'; } g.fillStyle = '#f6f3dc'; F(66); mid('Lime Squall', 256, 250, 318); F(30, 700); mid('citrus soda', 256, 380, 220);
  });
  { const X = 112, Y = 912, q = g.createRadialGradient(X - 30, Y - 30, 10, X, Y, 110); q.addColorStop(0, '#f4f5f6'); q.addColorStop(1, '#9ea4a8'); g.fillStyle = q; g.fillRect(0, 800, 1024, 224); g.strokeStyle = '#7d8489'; g.lineWidth = 6; g.beginPath(); g.arc(X, Y, 88, 0, 7); g.stroke(); g.fillStyle = '#868d92'; g.beginPath(); g.ellipse(X, Y + 44, 30, 24, 0, 0, 7); g.fill(); g.fillStyle = '#dfe3e5'; g.strokeStyle = '#70777c'; g.lineWidth = 5; g.beginPath(); g.roundRect(X - 24, Y - 44, 48, 70, 22); g.fill(); g.stroke(); g.beginPath(); g.ellipse(X, Y - 20, 11, 13, 0, 0, 7); g.stroke(); } // the lid, with its ring
  art = settle(texture(c)); art.wrapS = THREE.RepeatWrapping; return art;
}
const shapes = {}; function shape(row, seg = 26) { // rounder at the front of the shelf than at the back
  const k = `${row}:${seg}`; if (shapes[k]) return shapes[k]; const { r, tall } = CAN, prof = [[.024, 0], [.028, .003], [r, .011], [r, tall - .013], [.0275, tall - .003], [.0282, tall], [.0268, tall], [.0262, tall - .004]], pos = [], uv = [], col = [], idx = [];
  const put = (x, y, z, u, v, l) => { pos.push(x, y, z); uv.push(u, 1 - v); col.push(l, l, l); }, grey = [.6, .86]; // grey: a plain piece of the picture's metal
  prof.forEach(([R, y], j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, x = Math.sin(a), z = -Math.cos(a), on = j === 2 || j === 3, face = z * .5 + .5, shine = Math.exp(-(((a / Math.PI - .78) / .07) ** 2)); put(x * R, y, z * R, on ? 1.25 - a / Math.PI / 2 : grey[0], on ? (row * 400 + (j === 2 ? 394 : 6)) / 1024 : grey[1], Math.min(1.25, (.62 + .36 * face + .3 * shine) * (j < 2 ? .7 : 1))); } }); // the seam is at the back
  const n = seg + 1, ring = (a, b) => { for (let i = 0; i < seg; i++) { const p = a * n + i, q = b * n + i; idx.push(p, q, p + 1, p + 1, q, q + 1); } }, again = (j) => { const from = j * n; for (let i = 0; i < n; i++) { const v = from + i; put(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], ...grey, col[v * 3]); } return pos.length / 3 / n - 1; };
  ring(0, 1); ring(1, again(2)); ring(2, 3); ring(again(3), 4); ring(4, 5); ring(5, 6); ring(6, 7);
  const top = pos.length / 3; put(0, tall - .004, 0, 112 / 1024, 912 / 1024, .95); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, x = Math.sin(a), z = -Math.cos(a); put(x * .0262, tall - .004, z * .0262, (112 + x * 96) / 1024, (912 + z * 96) / 1024, .95); } for (let i = 0; i < seg; i++) idx.push(top, top + 2 + i, top + 1 + i);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); return (shapes[k] = geo);
}
export const ROWS = SODAS.length, SLOTS = WIDE * FRONT;
export function makeCan(row) { const g = new THREE.Group(); g.name = SODAS[row].name; g.userData.hold = .06; g.add(new THREE.Mesh(shape(row).clone(), new THREE.MeshBasicMaterial({ map: cans(), vertexColors: true }))); return g; }

// ---- the inside, and the door
export function fridge(place, me) {
  const { p, ry, door, hinge, cold: { x0, x1, y0, y1, z0, z1 } } = place.def.fridge, M = new THREE.Matrix4().makeRotationY(ry).setPosition(...p), back = M.clone().invert(), V = (...a) => new THREE.Vector3(...a), mid = (x0 + x1) / 2, SHELF = .394, LAMP = V(mid, y1 - .03, z1 - .06), root = new THREE.Group(); root.name = 'fridge'; root.userData.whole = true; place.group.add(root); // everything in cabinet measures (COLD in hutch.js) until M puts it in the room
  const parts = [], add = (g, color, at, { glow = 0, turn = [0, 0, 0], to = parts } = {}) => { // lit by the fridge's own lamp
    const o = (g.index ? g.toNonIndexed() : g).applyMatrix4(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(1, 1, 1))), P = o.attributes.position, N = o.attributes.normal, c = new THREE.Color(color), out = new Float32Array(P.count * 3), q = V(), n = V();
    for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const to = LAMP.clone().sub(q), d = to.length(), l = glow || .34 + .72 * Math.max(0, n.dot(to) / (d || 1)) / (1 + (d / .3) ** 2) + .1 * Math.max(0, n.z); out.set([c.r * l, c.g * l, c.b * l], i * 3); }
    o.setAttribute('color', new THREE.BufferAttribute(out, 3)); o.deleteAttribute('uv'); to.push(o);
  };
  const flat = (w, h) => new THREE.PlaneGeometry(w, h, Math.ceil(w / .035), Math.ceil(h / .035)), LINER = 0xeaf0f2, w = x1 - x0, h = y1 - y0, d = z1 - z0, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, H = Math.PI / 2;
  add(flat(w, h), LINER, [mid, cy, z0]); add(flat(d, h), LINER, [x0 + .004, cy, cz], { turn: [0, H, 0] }); add(flat(d, h), LINER, [x1 - .004, cy, cz], { turn: [0, -H, 0] }); add(flat(w, d), LINER, [mid, y0 + .003, cz], { turn: [-H, 0, 0] }); add(flat(w, d), LINER, [mid, y1 - .003, cz], { turn: [H, 0, 0] });
  add(new THREE.BoxGeometry(w - .004, .006, d - .03, 9, 1, 9), 0xdfe8ea, [mid, SHELF - .003, cz - .015]); add(new THREE.CylinderGeometry(.0045, .0045, w - .004, 8, 8).rotateZ(H), 0xb4bcc0, [mid, SHELF - .002, z1 - .028]); // the shelf, with a steel rail along the front
  add(new THREE.BoxGeometry(.13, .012, .035), 0xfffaf0, [mid, y1 - .006, z1 - .06], { glow: 1 }); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.01, h + .02, .006, 1, 12, 1), 0xc9d0d2, [s < 0 ? x0 + .003 : x1 - .003, cy, z1 + .003]); add(new THREE.BoxGeometry(w, .01, .006, 9, 1, 1), 0xc9d0d2, [mid, s < 0 ? y0 + .003 : y1 - .003, z1 + .003]); } // the lamp, and the rim the door shuts on
  const plain = (list) => { const g = mergeGeometries(list).applyMatrix4(M); g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); };
  const inside = plain(parts), spot = (row, k, i) => V(mid + (i - (WIDE - 1) / 2) * .076, row ? y0 + .003 : SHELF, z1 - .061 - k * .08); // row: which soda. The red ones are on the upper shelf
  const rest = new THREE.Mesh(mergeGeometries([0, 1].flatMap((row) => [2, 3].flatMap((k) => Array.from({ length: WIDE }, (_, i) => { const at = spot(row, k, i), g = shape(row, 14).clone().rotateY((i * 7 + k) % 5 * .14 - .28).translate(at.x, at.y, at.z), c = g.attributes.color; for (let j = 0; j < c.array.length; j++) c.array[j] *= k === 2 ? .72 : .55; return g; })))).applyMatrix4(M), new THREE.MeshBasicMaterial({ map: cans(), vertexColors: true }));
  // these two stand in the room itself and not in `root`, so that a can can be put back on a shelf (surface, in carry.js, looks there)
  for (const m of [inside, rest]) { m.userData.whole = true; m.visible = false; place.group.add(m); }
  const [halo, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 2, 64, 64, 63); for (const [t, a] of [[0, 1], [.25, .72], [.5, .34], [.75, .1], [1, 0]]) q.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8).rotateX(-H), new THREE.MeshBasicMaterial({ map: settle(texture(halo)), color: 0xdfeeff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); spill.position.copy(V(mid, .004, door.z + .2).applyMatrix4(M)); spill.rotation.y = ry; spill.visible = false; root.add(spill); // its light on the floor

  const leaf = place.pieces.fridge, at = V(...hinge); leaf.userData.whole = true;
  { const list = [], z = door.z - .006, iw = door.w - .02, ih = door.h - .02, y = door.y + door.h / 2, o = { to: list, glow: .8 }; add(flat(iw, ih), LINER, [door.x, y, z], { ...o, turn: [0, Math.PI, 0] }); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.012, ih, .008), 0x9aa3a7, [door.x + s * (iw / 2 - .012), y, z - .003], o); add(new THREE.BoxGeometry(iw - .024, .012, .008), 0x9aa3a7, [door.x, y + s * (ih / 2 - .012), z - .003], o); } // its white back, and the rubber round it
    const m = plain(list); m.position.sub(at); m.name = 'back'; leaf.add(m); }
  const size = V(door.w + .02, door.h + .02, .06), press = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false })); press.position.copy(V(door.x, door.y + door.h / 2, door.z + door.thick).applyMatrix4(M)).sub(at); press.rotation.y = ry; press.userData = { kind: 'fridge', size }; leaf.add(press); place.hits.push(press);

  // ---- the light in there, for the cans in it and the hand that reaches in
  const bright = new THREE.Color(.96, .98, 1), v = V(), within = (at, m = .01) => { v.copy(at).applyMatrix4(back); return v.x > x0 - m && v.x < x1 + m && v.y > y0 - .02 && v.y < y1 + m && v.z > z0 - m && v.z < z1 + m; }, tone = place.tone; let k = 0, turn = 0; place.tone = (at) => (k > .15 && within(at) ? bright.clone() : tone(at));
  const mine = [], loose = () => { for (let i = mine.length; i--;) if (!me.things.things.includes(mine[i])) mine.splice(i, 1); return mine.filter((t) => t.place === place && !t.bin && !me.things.held(t)); }, empty = () => { for (const t of loose()) if (within(t.g.position)) me.things.remove(t); };
  function fill() { // fresh cans in front. Those you have left about stay where they are, unless there are too many
    empty(); const left = mine.filter((t) => me.things.things.includes(t) && !t.bin && !me.things.held(t)); for (const t of left.slice(0, Math.max(0, left.length - KEEP))) me.things.remove(t);
    for (const row of [0, 1]) for (let n = 0; n < FRONT; n++) for (let i = 0; i < WIDE; i++) stand(row, n * WIDE + i);
  }
  const stand = (row, slot) => { const n = Math.floor(slot / WIDE), i = slot % WIDE, t = me.things.add(makeCan(row), { place, at: spot(row, n, i).applyMatrix4(M).toArray(), ry: ry + ((i * 5 + n * 3) % 4) * .1 - .15, r: CAN.r, tall: CAN.tall }); t.can = [row, slot]; mine.push(t); return t; };
  function stow(t, was) { // let go of in there, or just in front of it: on to the nearest free place on that shelf, so it doesn't slip past the shelf's edge
    const at = was.applyMatrix4(back); if (k < .5 || t.place !== place || t.bin || at.x < x0 - .03 || at.x > x1 + .03 || at.y < y0 - .06 || at.y > y1 || at.z < z0 || at.z > z1 + .07) return;
    const row = at.y > SHELF - .05 ? 0 : 1, others = loose().filter((o) => o !== t).map((o) => o.g.position.clone().applyMatrix4(back)), free = Array.from({ length: FRONT * WIDE }, (_, i) => spot(row, Math.floor(i / WIDE), i % WIDE)).filter((s) => others.every((o) => o.distanceTo(s) > CAN.r * 1.9)).sort((a, b) => a.distanceTo(at) - b.distanceTo(at)); if (free[0]) { me.things.move(t, free[0].applyMatrix4(M)); t.g.rotation.set(0, ry, 0); }
  }
  const taken = new Map(); function set(to) { k = to; leaf.rotation.y = OPEN * k; inside.visible = rest.visible = spill.visible = k > .001; spill.material.opacity = .4 * k; }
  const it = {
    press: async () => {
      const on = !it.goal, mineNow = ++turn, from = k, quick = me.calm.matches; it.goal = on; it.moving = true; if (on && !k) { set(.002); fill(); } heard(on ? 'open' : 'shut', .32, .5); me.say(on ? 'Cold ones: Barnacle Cola and Lime Squall. Help yourself.' : 'The fridge is shut.');
      await me.over(quick ? 60 : 650, (t) => { if (turn !== mineNow) return; const e = t * t * (3 - 2 * t); set(from + ((on ? 1 : 0) - from) * e); me.things.relight(place); }); if (turn !== mineNow) return; it.moving = false; if (!on) empty();
    },
    door: press, goal: false, moving: false, get open() { return k; }, get cans() { return loose().filter((t) => within(t.g.position)); },
    lend(row, slot) { return mine.find((t) => !t.moved && !t.id && t.can[0] === row && t.can[1] === slot && me.things.things.includes(t)) || stand(row, slot); }, // the can a friend has just taken, out of your own fridge
    tick() { for (const t of [...mine]) if (me.held(t)) taken.set(t, place.group.worldToLocal(t.g.getWorldPosition(taken.get(t) || V()))); else if (taken.has(t)) { stow(t, taken.get(t)); taken.delete(t); } // where the hand had it last: it may have fallen some way by now
      if (!k && !it.moving) empty(); }, // a can that went home while the door was shut
  };
  set(0); return it;
}
