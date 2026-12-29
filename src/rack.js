import * as THREE from 'three';
import { heap } from './cheer.js'; import { canvas, texture } from './paint.js';
import { tidy } from './tv/shelf.js';

// The visitor's own games, on the top shelf of the den's bookcase, over the ones made up for the room. Whatever stands on the television's shelf (src/tv/shelf.js) stands here too, and comes and goes with it. Press one and it goes in.
// Their names are only ever read from this browser. **None is in this file or anywhere else in the app**, none is sent to a friend, who sees their own games on their own shelf, and the labels are plain patterns of ours: never a picture from a game.
// Up to about eight show their fronts. More than fit that way stand side by side with their backs to you, like the rows below.
// They are made here and take the room's light as they go, so they need no bake.
const AT = [1.52, 1.41, -2.03], BAYS = [[-.624, -.022], [.022, .624]], GAP = .012, STEP = .0265, PULL = .035, LEAN = -.13; // AT: the middle of the shelf, on its board. BAYS: its two halves, from side to side. STEP: from one back to the next. PULL: how far one comes out when you point at it
const SIZE = { nes: [.138, .154, .021], super: [.14, .1, .022], gameboy: [.092, .106, .015], station: [.14, .127, .011] }, BODY = { nes: 0x85827c, super: 0xa9a6ad, gameboy: 0x9a978c, station: 0x24242a }; // how big each kind is, and its plastic
const FACE = { nes: [.8, .74, .02], super: [.8, .62, -.05], gameboy: [.8, .66, -.05], station: [.88, .94, 0] }; // the label: how much of the front it takes, and how far up it sits
const PAL = [['#1f4e79', '#f2c14e', '#fbf3e0'], ['#a8321f', '#f0a43a', '#fff3da'], ['#1f6b5c', '#e9dcae', '#fff8e2'], ['#4b2d6b', '#f07f5a', '#fdeedd'], ['#e2a22e', '#7a2f1b', '#2a1710'], ['#ece3cb', '#c8442b', '#1d2b3a'], ['#22313f', '#5fc7c0', '#f3f0e4'], ['#c65a2a', '#22384a', '#fff1d8']]; // ground, pattern, title
const W = 2048, H = 1040, COLS = 22, CELL = 93; // the picture: eight fronts, or two rows of 22 backs, and a strip of white for the plastic

const sum = (s) => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n; };
const PATTERNS = [
  (g, w, h) => { for (let i = 0; i < 4; i++) g.fillRect(0, h * (.62 + i * .1), w, h * .055); },
  (g, w, h) => { for (let i = 0; i < 14; i++) { const a = Math.PI * (1 + i / 7); g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2 + Math.cos(a) * w * 1.3, h + Math.sin(a) * w * 1.3); g.lineTo(w / 2 + Math.cos(a + .2) * w * 1.3, h + Math.sin(a + .2) * w * 1.3); g.fill(); } },
  (g, w, h) => { for (let r = 1; r < 5; r++) { g.lineWidth = h * .045; g.beginPath(); g.arc(w, h, r * h * .2, 0, 7); g.stroke(); } },
  (g, w, h) => { const s = w / 8; for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) g.fillRect(x * s, h - (y + 1) * s, s, s); },
  (g, w, h) => { for (let i = -2; i < 7; i++) { g.beginPath(); g.moveTo(i * w * .2, h); g.lineTo(i * w * .2 + w * .1, h); g.lineTo(i * w * .2 + w * .42, h * .55); g.lineTo(i * w * .2 + w * .32, h * .55); g.fill(); } },
  (g, w, h) => { g.lineWidth = h * .04; for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (.68 + k * .11) + Math.sin(x / w * 12.56) * h * .035); g.stroke(); } },
];
export function broken(words, fits) { // the title in lines, as few as will do
  const out = []; let line = ''; for (const w of words) { const t = line ? `${line} ${w}` : w; if (line && !fits(t)) { out.push(line); line = w; } else line = t; } return [...out, line];
}
function front(g, x, y, w, h, name, wide) { // wide: how many times wider than its height the label is. It is drawn as it will look, and squeezed into its cell
  const n = sum(name), [ground, mark, ink] = PAL[n % PAL.length], tall = w / wide; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(1, h / tall); g.fillStyle = ground; g.fillRect(0, 0, w, tall); g.fillStyle = g.strokeStyle = mark; g.globalAlpha = .85; PATTERNS[(n >>> 5) % PATTERNS.length](g, w, tall); g.globalAlpha = 1;
  const words = name.toUpperCase().split(/\s+/); let size = 104, lines; for (; size > 34; size -= 6) { g.font = `900 ${size}px Lato`; const fits = (t) => g.measureText(t).width < w - 56; lines = broken(words, fits); if (lines.every(fits) && lines.length * size * 1.02 < tall * .62) break; }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = size * .2; g.strokeStyle = ground; g.fillStyle = ink; lines.slice(0, 5).forEach((t, i) => { const q = 26 + size * (.8 + i * 1.02); g.strokeText(t, w / 2, q, w - 40); g.fillText(t, w / 2, q, w - 40); }); g.restore();
}
function back(g, x, y, w, h, name) {
  const [ground, mark, ink] = PAL[sum(name) % PAL.length]; g.fillStyle = ground; g.fillRect(x, y, w, h); g.fillStyle = mark; g.fillRect(x, y + 20, w, 12); g.fillRect(x, y + h - 32, w, 12);
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(Math.PI / 2); g.font = '900 58px Lato'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(name, 0, 3, h - 90); g.restore();
}

// Where each one stands: { x, turned }, x the middle of it. turned: their backs show. Any there is no room for at all are left out
export function stand(kinds) {
  const out = [], [a, b] = BAYS; let bay = 0, x = a[0]; for (const k of kinds) { const [w] = SIZE[k]; if (x + w > BAYS[bay][1] + 1e-6) { if (bay++) break; x = b[0]; } out.push({ x: x + w / 2, turned: false }); x += w + GAP; }
  if (out.length === kinds.length && out.length <= 8) return out; return kinds.slice(0, COLS * 2).map((_, i) => ({ x: BAYS[Math.floor(i / COLS)][0] + (i % COLS + .5) * STEP, turned: true }));
}

export function rack(place) {
  const root = new THREE.Group(); root.name = 'rack'; root.position.set(...AT); place.group.add(root); (place.unseen ||= []).push(root); const [c, g] = canvas(W, H), map = texture(c); map.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map, vertexColors: true }), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.spot = new THREE.Vector3(AT[0], AT[1] + .1, AT[2] + .35); mesh.gain = 1.7; mesh.lamplit = true; mesh.visible = false; mesh.frustumCulled = false; place.tint?.(mesh); root.add(mesh);
  const [tc, tg] = canvas(1024, 128), tmap = texture(tc), tag = new THREE.Mesh(new THREE.PlaneGeometry(.44, .055), new THREE.MeshBasicMaterial({ map: tmap, transparent: true })); tag.visible = false; tag.renderOrder = 7; root.add(tag); // the name of the one you point at, on the edge of its board
  let carts = [], was = null, named = ''; // carts: { game, hit, from, to: its corners in the mesh, out: 0..1, how far it has come }
  function build(games) {
    for (const q of carts) { root.remove(q.hit); q.hit.geometry.dispose(); const i = place.hits.indexOf(q.hit); if (i >= 0) place.hits.splice(i, 1); } carts = []; tag.visible = false; const spots = stand(games.map((q) => q.kind)); mesh.visible = spots.length > 0; if (!spots.length) return;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const pos = [], col = [], uv = [], push = (geo, cell) => { const q = geo.index ? geo.toNonIndexed() : geo, P = q.attributes.position, C = q.attributes.color, U = q.attributes.uv; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); col.push(...(C ? [C.getX(i), C.getY(i), C.getZ(i)] : [.86, .86, .86])); uv.push(...(cell ? [(cell[0] + 2 + U.getX(i) * (cell[2] - 4)) / W, 1 - (cell[1] + 2 + (1 - U.getY(i)) * (cell[3] - 4)) / H] : [.5, 6 / H])); } };
    spots.forEach(({ x, turned }, i) => {
      const game = games[i], name = tidy(game.name), [w, h, d] = SIZE[game.kind], shape = heap(), from = pos.length / 3, M = new THREE.Matrix4(), box = (a, b, e, px, py, pz, color = BODY[game.kind]) => shape.add(new THREE.BoxGeometry(a, b, e), color, new THREE.Matrix4().setPosition(px, py, pz).premultiply(M)); let label, cell;
      if (turned) { const wide = .024; M.setPosition(x, 0, .072); box(wide, h, .125, 0, h / 2, -.0625); label = new THREE.PlaneGeometry(wide * .86, h * .92).applyMatrix4(new THREE.Matrix4().setPosition(0, h / 2, .0012)); cell = [i % COLS * CELL, Math.floor(i / COLS) * 512, CELL, 512]; back(g, ...cell, name); }
      else {
        M.makeRotationX(LEAN).setPosition(x, .004, .075); const [a, b, up] = FACE[game.kind]; box(w, h, d, 0, h / 2, 0); if (game.kind === 'station') box(.008, h, d + .002, -w / 2 + .006, h / 2, 0, 0x111114); else { for (let k = 0; k < 3; k++) box(w * .9, .0022, .002, 0, h * (.965 - k * .03), d / 2, 0x4d4a46); box(w * .62, h * .05, d * .7, 0, h * .02, .002, 0x3a3836); } // grooves to hold it by, and the end that goes in
        label = new THREE.PlaneGeometry(w * a, h * b).applyMatrix4(new THREE.Matrix4().setPosition(game.kind === 'station' ? .005 : 0, h * (.5 + up - (game.kind === 'nes' ? .05 : 0)), d / 2 + .0012)); cell = [i % 4 * 512, Math.floor(i / 4) * 512, 512, 512]; front(g, ...cell, name, w * a / (h * b));
      }
      push(shape.geometry()); push(label.applyMatrix4(M), cell); const size = turned ? new THREE.Vector3(STEP, h, .13) : new THREE.Vector3(w + GAP * .8, h + .01, .05), hit = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, h / 2, turned ? .01 : .07); hit.userData = { kind: 'cart', game, size }; root.add(hit); place.hits.push(hit); carts.push({ game, name, hit, x, from, to: pos.length / 3, out: 0 });
    });
    const geo = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); mesh.geometry.dispose(); mesh.geometry = geo; map.needsUpdate = true;
  }
  function write(q) { if (named === q.name) return; named = q.name; tg.clearRect(0, 0, 1024, 128); tg.font = '900 62px Lato'; const w = Math.min(940, tg.measureText(q.name).width) + 60; tg.fillStyle = 'rgba(13,28,42,.94)'; tg.beginPath(); tg.roundRect(512 - w / 2, 8, w, 112, 26); tg.fill(); tg.fillStyle = '#f0d396'; tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.fillText(q.name, 512, 68, 940); tmap.needsUpdate = true; }
  let aimed = [];
  return {
    root, mesh, tag, get carts() { return carts; },
    show(games) { const now = JSON.stringify(games.map((q) => [q.id, q.name, q.kind])); if (now === was) return; was = now; build(games); },
    point(list) { aimed = list; }, // what the pointers are on, every frame
    tick(dt) { // the one you point at comes out a little, and says its name
      let first = null, moved = false; for (const q of carts) { const on = aimed.includes(q.hit); if (on) first ||= q; const to = on ? 1 : 0; if (q.out === to) continue; const next = Math.abs(to - q.out) < .02 ? to : q.out + (to - q.out) * Math.min(1, dt * 14), by = (next - q.out) * PULL, P = mesh.geometry.attributes.position.array; for (let i = q.from; i < q.to; i++) P[i * 3 + 2] += by; q.out = next; moved = true; } if (moved) mesh.geometry.attributes.position.needsUpdate = true;
      tag.visible = !!first; if (first) { write(first); tag.position.set(Math.max(-.43, Math.min(.43, first.x)), -.022, .165); }
    },
  };
}
