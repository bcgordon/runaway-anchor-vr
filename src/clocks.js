import * as THREE from 'three';
import { canvas, texture } from './paint.js';
import { heap } from './cheer.js';
import * as pic from './pictures.js';
import { onRib } from './places/musicroom.js';

// A clock in every room, showing the visitor's own time. They stand apart from the rooms and are not in the baked light, so one can be moved without a bake.
// bare: there is no wall behind it to throw a shadow on.
// p: the middle of the face. ry: which way it looks. r: how wide the face is, from the middle. off: how far the face stands from the wall.
const NOOK = -Math.PI / 6; // the shelf on the other side of the Book Well's door from its lighting dial
const HANG = {
  landing: { kind: 'ship', p: [1.5, 1.75, 3.86], ry: Math.PI, r: .165, off: .065 }, // beside the elevator, across from the plaque
  bar: { kind: 'pub', p: [4.2, 2.52, -3.935], ry: 0, r: .15, off: .065 }, // over the office door, under its lamp
  pit: { kind: 'sunburst', p: [Math.sin(.262) * 3.995, 2.08, -Math.cos(.262) * 3.995], ry: -.262, r: .15, off: .04 }, // beside the club's sign
  oym: { kind: 'sunburst', p: [Math.sin(.255) * 4.895, 2.3, -Math.cos(.255) * 4.895], ry: -.255, r: .15, off: .04 },
  office: { kind: 'ship', ...onRib(-1, 1.42), r: .15, off: .065, bare: true }, // in the Music Room, across from its lighting dial. The office itself has the grandfather clock
  berth: { kind: 'ship', p: [-.7, 1.34, 1.69], ry: Math.PI, r: .11, off: .06, shut: true }, // by the way out, across from the lighting dial. shut: gone while you look in from the next room, like the wall it hangs on
  ...Object.fromEntries(['shell', 'patio', 'lodge', 'garden', 'tower'].map((k) => [k, { kind: 'ship', p: [-.735, 1.42, 2.735], ry: Math.PI, r: .15, off: .065, shut: k === 'shell' }])), // the hidden room and what it turns into: across the door from the lighting dial
  rec: { kind: 'sunburst', p: [-.3, 1.79, -2.16], ry: 0, r: .13, off: .04 }, // over the television. The big screen hides it while it is down
  well: { kind: 'library', p: [Math.sin(NOOK) * 1.615, 1.3345, Math.cos(NOOK) * 1.615], ry: NOOK + Math.PI, r: .11, off: .08 },
};
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], TAU = Math.PI * 2;
const BRASS = 0xe2ad48, WALNUT = 0x7a4526, DARK = 0x4a2918;
const LOOK = { // face and ink: the colours of the dial. hands: how long, as part of the face, and their colour
  ship: { face: '#f6f0e0', ink: '#1d1a17', hands: 0x1d1a17, second: 0xc8442b },
  pub: { face: '#f3e3bd', ink: '#2a1710', hands: 0x2a1710, roman: true },
  sunburst: { face: '#17393f', ink: '#e9bf6a', hands: 0xf7ecd4, bars: true, second: 0xe0673a },
  library: { face: '#f4ead2', ink: '#1d1712', hands: 0x1f3350, roman: true },
};

function dial({ face, ink, roman, bars }) {
  const [c, g] = canvas(512, 512); g.translate(256, 256); g.fillStyle = face; g.fillRect(-256, -256, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink;
  const round = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); f(i); g.restore(); } };
  if (bars) round(12, (i) => { const w = i % 3 ? 9 : 17; g.fillRect(-w / 2, -226, w, i % 3 ? 48 : 66); });
  else {
    round(60, (i) => { const w = i % 5 ? 4 : 11; g.fillRect(-w / 2, -242, w, i % 5 ? 13 : 24); });
    if (roman) { g.font = '700 58px Georgia, "Liberation Serif", serif'; round(12, (i) => g.fillText(ROMAN[i], 0, -181)); }
    else { g.font = '900 70px Lato'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillText(String(i || 12), Math.sin(a) * 176, -Math.cos(a) * 176 + 4); } }
  }
  return texture(c);
}

const solid = (shapes) => new THREE.Mesh(shapes.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
// A hand, pointing at twelve: a slim leaf with a tail. l: how long. w: half its width at the widest. tail: how far it reaches past the middle.
export function hand(l, w, tail, color, z) {
  const s = new THREE.Shape(), h = heap(); s.moveTo(-w * .5, -tail); s.lineTo(-w * .45, l * .35); s.quadraticCurveTo(-w * 1.5, l * .66, 0, l); s.quadraticCurveTo(w * 1.5, l * .66, w * .45, l * .35); s.lineTo(w * .5, -tail); s.closePath();
  h.add(new THREE.ShapeGeometry(s, 8), color); const m = solid(h); m.position.z = z; return m;
}

function box(kind, r, off) { // everything but the face and the hands. The wall is at z = -off
  const h = heap(), plain = heap(), at = (x, y, z, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z), drum = (r0, r1, z0, z1, c) => h.add(new THREE.CylinderGeometry(r1, r0, z1 - z0, 48, 1, true).rotateX(Math.PI / 2), c, at(0, 0, (z0 + z1) / 2)), ring = (R, t, z, c) => h.add(new THREE.TorusGeometry(R, t, 10, 56), c, at(0, 0, z));
  if (kind === 'ship') { drum(r + .042, r + .036, -off, -.022, BRASS); h.add(new THREE.RingGeometry(r, r + .036, 56), BRASS, at(0, 0, -.022)); ring(r + .008, .015, 0, BRASS); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; h.add(new THREE.SphereGeometry(.006, 8, 6), 0xffe0a0, at(Math.sin(a) * (r + .028), Math.cos(a) * (r + .028), -.02)); } }
  if (kind === 'pub') { drum(r + .052, r + .05, -off, -.012, DARK); ring(r + .034, .021, -.006, WALNUT); ring(r + .004, .008, .004, BRASS); }
  if (kind === 'sunburst') {
    drum(r + .012, r + .012, -off, 0, WALNUT); ring(r + .006, .009, .002, BRASS);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, long = i % 2 ? .1 : .17, wide = i % 2 ? .009 : .012; (i % 2 ? plain : h).add(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).scale(wide, long, wide * .7).translate(0, r + long / 2 + .008, 0), i % 2 ? WALNUT : BRASS, at(0, 0, -off * .55, -a)); }
  }
  if (kind === 'library') { plain.add(new THREE.BoxGeometry(.4, .315, .02), WALNUT, at(0, 0, .01 - off)); drum(r + .03, r + .022, .02 - off, -.006, BRASS); ring(r + .008, .014, 0, BRASS); }
  return [h, plain].filter((q) => !q.empty).map(solid); // the first is polished, the second is bare wood
}
function shadow(r, off) { // what the clock takes from the light on the wall behind it
  const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 30, 64, 64, 64); q.addColorStop(0, 'rgba(14,7,3,.6)'); q.addColorStop(1, 'rgba(14,7,3,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.3, r * 3.3), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false })); m.position.set(0, -r * .16, .004 - off); return m;
}

export function clocks(place) {
  const drawn = (name) => { let m; place.group.traverse((o) => { if (o.material?.map?.name === name) m = o; }); return m; }; // a clock that is part of the room's own pictures
  const faces = [], desk = drawn('clock'), h = HANG[place.name]; let was = 0, said = '', polished = null; // faces: the hands of each clock with a dial. desk: the one with figures, on the office desk
  const lit = (m) => { m.lamplit = true; place.tint?.(m); return m; };
  const fit = (g, hands, r, color = BRASS) => { const pin = heap(); pin.add(new THREE.SphereGeometry(r, 12, 8).scale(1, 1, .5), color); for (const m of [...Object.values(hands), solid(pin)]) g.add(lit(m)); g.children.at(-1).position.z = .007; faces.push(hands); }; // with a pin through the middle
  if (h) {
    const g = new THREE.Group(), look = LOOK[h.kind], { r } = h; g.position.set(...h.p); g.rotation.y = h.ry; (h.shut ? place.pieces.shut : place.group).add(g);
    const parts = box(h.kind, r, h.off).map(lit); polished = parts[0]; g.add(...parts, lit(new THREE.Mesh(new THREE.CircleGeometry(r + .002, 48), new THREE.MeshBasicMaterial({ map: dial(look) })))); if (h.kind !== 'library' && !h.bare) g.add(shadow(r, h.off));
    const hands = { hour: hand(r * .56, r * .075, r * .14, look.hands, .003), minute: hand(r * .84, r * .055, r * .16, look.hands, .005) }; if (look.second) hands.second = hand(r * .86, r * .018, r * .24, look.second, .007);
    fit(g, hands, r * .06, look.second);
  }
  const tall = drawn('longcase'); if (tall) { // the grandfather clock in the office. Its face is a picture, 600 by 780, with the middle of the dial at 300, 490
    const s = tall.geometry.parameters.width / 600, hands = { hour: hand(138 * s, 14 * s, 24 * s, 0x17120f, .002), minute: hand(208 * s, 11 * s, 26 * s, 0x17120f, .004) }; const middle = new THREE.Group(); middle.position.y = -100 * s; tall.add(middle); fit(middle, hands, 13 * s);
  }
  const long = tall && faces.at(-1), point = (f, h) => { f.hour.rotation.z = -h / 12 * TAU; f.minute.rotation.z = -(h % 1) * TAU; };
  const me = { faces, held: false, get text() { return said; }, // held: the time stands still, so something else can move the hands with show()
    // The grandfather clock by itself, for the door behind it: a time in hours (17 or 5 is five o'clock), or null to go back to the right time
    long(h) { if (long) { long.held = h !== null; if (long.held) point(long, h); else { was = 0; me.tell(); } } },
    show(now) {
      const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60; for (const f of faces) { if (f.held) continue; f.hour.rotation.z = -h / 12 * TAU; f.minute.rotation.z = -m / 60 * TAU; if (f.second) f.second.rotation.z = -s / 60 * TAU; }
      const text = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`; if (desk && text !== said) pic.clock(said = text, desk.material.map);
    },
    tell(now = new Date()) { const s = Math.floor(now / 1000); if (me.held || s === was) return; was = s; me.show(now); },
    polish() { if (polished) Object.assign(polished.material, { envMap: place.env, combine: THREE.MixOperation, reflectivity: .22, needsUpdate: true }); }, // once the room has had its look round
  };
  me.tell(); return me;
}
