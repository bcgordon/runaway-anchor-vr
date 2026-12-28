import * as THREE from 'three';
import { canvas, texture } from './paint.js';

// Things you can pick up: every drink, and the otters in the office. A drink stays in your hand from room to room.
// Let go and it settles on whatever is underneath, which is looked up in the shapes you can see.
// One thing: { g, place, home, kind, moved }. home: where it goes back to. kind: 'drink', 'keepsake' (stays in its own room) or 'bottle' (src/bottles.js).
// A bottle comes with `shelf`: { out(quiet), back(), near(v) }. While it stands there it is part of the room and nothing of it is drawn here: out is called as it is taken, back when it stands there again, and near says whether letting go at v puts it back. Left on a table or the bar, it goes back by itself after AWAY seconds, from the floor after LOW, and as soon as you leave that room.
// With a friend here (src/round.js) a thing can be in their hand instead of yours: `far` is then which hand it is, 0 for the right one. `theirs`: they were the last to touch it, so it is their side that puts it back.
const REACH = .14, DROP = .42, AWAY = 30, LOW = 2; // how near a hand has to be to take something without pointing, and how far down still counts as putting it on a table
let soft = null; const shadow = () => { if (!soft) { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, 'rgba(14,6,2,.62)'); q.addColorStop(.55, 'rgba(14,6,2,.3)'); q.addColorStop(1, 'rgba(14,6,2,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); soft = texture(c); } return soft; };

// inHand(hand, thing): puts it in the hand you see, if there is one there. palm(hand, v): where that hand would close.
// binned(): called when a drink has landed in a trash can (src/bins.js). told(t, what): you have taken something ('hold'), let it go ('set'), or it went back to its place ('home') or away ('gone'). returned(t): a bottle has gone back to its shelf by itself.
export function carry({ here, floorNear, inHand, palm, binned, told = () => {}, returned }) {
  const things = [], hands = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3(), turned = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const hits = (t, on) => { const list = t.place.hits, i = list.indexOf(t.grab); if (on && i < 0) list.push(t.grab); if (!on && i >= 0) list.splice(i, 1); };
  // It takes on the light of the spot where it is (src/lightat.js), and follows it as you carry it about or turn the dial. want: the light there. light: what it has now, which gets there a little later
  const seek = (t) => { t.g.getWorldPosition(v).y += t.tall / 2; t.want = t.place.tone(t.place.group.worldToLocal(v)); };
  const show = (t) => t.g.traverse((m) => { if (!m.material?.color || m === t.grab || m === t.dark) return; m.userData.own ||= m.material.color.clone(); m.material.color.copy(m.userData.own).multiply(t.light); });
  function tone(t) { seek(t); t.light = t.want.clone(); show(t); } let since = 0;

  function add(g, { place, at, ry = 0, kind = 'drink', r = .05, tall = .16, grow = false, shelf = null, size = null }) {
    const grab = new THREE.Mesh(new THREE.CylinderGeometry(...(shelf ? [r + .006, r + .006, tall] : [r + .035, r + .035, tall + .05]), 10).translate(0, tall / 2, 0), new THREE.MeshBasicMaterial({ visible: false })), dark = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.3, r * 3.3).rotateX(-Math.PI / 2).translate(0, .0025, 0), new THREE.MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    dark.renderOrder = 1; g.add(grab, dark); g.position.set(...at); g.rotation.y = ry; place.group.add(g); const t = { g, grab, dark, place, kind, tall, r, moved: false, far: null, theirs: false, idle: 0, low: false, grow: grow ? 0 : 1, to: null, shelf, out: !shelf, homing: null, home: { place, p: g.position.clone(), ry } };
    grab.userData = { kind: 'take', thing: t, size }; things.push(t); hits(t, true); if (shelf) { g.visible = dark.visible = false; t.light = t.want = new THREE.Color(1, 1, 1); } else tone(t); return t;
  }
  const held = (t) => t.far !== null || [...hands.values()].includes(t), letGo = (t) => { for (const [h, x] of hands) if (x === t) hands.delete(h); };
  function remove(t, quiet) { if (!quiet) told(t, 'gone'); letGo(t); hits(t, false); t.g.removeFromParent(); t.g.traverse((m) => { if (m === t.dark) return; m.geometry?.dispose(); m.material?.dispose(); }); things.splice(things.indexOf(t), 1); }
  const goHome = (t, quiet) => { const news = t.moved && quiet !== true; letGo(t); hits(t, false); t.far = null; t.theirs = t.moved = false; t.idle = 0; t.place = t.home.place; t.place.group.add(t.g); t.g.position.copy(t.home.p); t.g.rotation.set(0, t.home.ry, 0); t.g.scale.setScalar(1); t.to = t.homing = null; hits(t, true); if (t.shelf) { t.shelf.back(t); t.out = t.g.visible = t.dark.visible = false; } else { t.dark.visible = true; tone(t); } if (news) told(t, 'home'); };

  function lift(t, quiet) { if (!t.out) { t.shelf.out(quiet); t.out = t.g.visible = true; tone(t); } letGo(t); hits(t, false); t.to = t.homing = null; t.moved = true; t.idle = 0; t.dark.visible = false; t.g.scale.setScalar(1); }
  function take(t, hand) { if (hands.has(hand) || t.bin || t.homing) return false; lift(t); t.far = null; t.theirs = false; hands.set(hand, t); told(t, 'hold'); if (inHand?.(hand, t)) return true; hand.add(t.g); t.g.position.set(0, -t.tall / 2, -.05); t.g.rotation.set(0, 0, 0); if (t.kind === 'keepsake') t.g.rotation.x = .35; return true; } // an otter leans back a little, so it looks at you
  function drop(hand, leaving = false) { const t = letDown(hand, leaving); if (t && t.moved && !t.bin && !t.homing) told(t, 'set'); return t; }
  function letDown(hand, leaving) {
    const t = hands.get(hand); if (!t) return null; hands.delete(hand); const place = here(); t.g.getWorldPosition(v); t.g.getWorldDirection(w); const ry = Math.atan2(w.x, w.z);
    if (t.kind === 'keepsake' && (leaving || place !== t.home.place)) { goHome(t); return t; }
    if (t.shelf && place === t.home.place && !leaving && t.shelf.near(v)) { t.place = place; place.group.attach(t.g); t.homing = { p: t.g.position.clone(), q: t.g.quaternion.clone(), k: 0 }; return t; } // it slides into its own spot
    if (t.shelf && (leaving || place.bins?.over(v))) { goHome(t); return t; }
    const bin = t.kind === 'drink' && !leaving && place.bins?.over(v); if (bin) { t.place = place; place.group.add(t.g); t.g.position.copy(v); t.g.rotation.set(0, ry, 0); t.bin = bin; t.fall = 0; seek(t); return t; } // in it goes
    const spot = surface(place, v, t.r); if (!spot || (t.kind === 'keepsake' && v.y - spot.y > DROP)) { if (t.kind === 'keepsake' || place === t.home.place) { goHome(t); return t; } }
    const s = spot || floorNear(v); t.place = place; place.group.add(t.g); t.g.position.set(s.x, Math.max(s.y, v.y), s.z); t.g.rotation.set(0, ry, 0); t.g.scale.setScalar(1); t.to = s.y; t.low = s.y < (floorNear(v).y ?? 0) + .1; t.dark.visible = true; hits(t, true); tone(t); return t;
  }
  // ---- what a friend does with it. lend: they have it in this hand of theirs, in that place. rest: they have let it go there, at [x, y, z, how far it is turned]
  function lend(t, far, place) { lift(t, true); t.g.removeFromParent(); t.far = far; t.theirs = true; t.place = place; t.g.rotation.set(0, 0, 0); seek(t); }
  function rest(t, place, [x, y, z, ry]) { const was = t.far !== null && t.g.parent ? place.group.worldToLocal(t.g.getWorldPosition(new THREE.Vector3())).y : y; lift(t, true); t.far = null; t.theirs = true; t.place = place; place.group.add(t.g); t.g.position.set(x, was > y && was < y + 2.2 ? was : y, z); t.g.rotation.set(0, ry, 0); t.to = y; t.dark.visible = true; hits(t, true); tone(t); }

  // ---- what is under a point: the highest flat place not far above it. If that is a long way down, try just beside it, so letting go at a table's edge still finds the table.
  function surface(place, p, r) {
    const near = [], M = .3, top = p.y + .13; for (const m of place.group.children) { const g = m.geometry, I = g?.index?.array; if (!I || !m.visible || !m.material.vertexColors) continue; const P = g.attributes.position.array; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, x0 = P[a] - p.x; if (x0 > 3 || x0 < -3) continue; const b = I[i + 1] * 3, c = I[i + 2] * 3, x1 = P[b] - p.x, x2 = P[c] - p.x; if ((x0 > M && x1 > M && x2 > M) || (x0 < -M && x1 < -M && x2 < -M)) continue; const z0 = P[a + 2] - p.z, z1 = P[b + 2] - p.z, z2 = P[c + 2] - p.z; if ((z0 > M && z1 > M && z2 > M) || (z0 < -M && z1 < -M && z2 < -M)) continue; const y0 = P[a + 1], y1 = P[b + 1], y2 = P[c + 1]; if (y0 > top && y1 > top && y2 > top) continue;
      const ny = (z1 - z0) * (x2 - x0) - (x1 - x0) * (z2 - z0); if (ny <= 1e-9) continue; const nx = (y1 - y0) * (z2 - z0) - (z1 - z0) * (y2 - y0), nz = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0); if (ny * ny < .72 * (nx * nx + ny * ny + nz * nz)) continue; near.push(x0, z0, y0, x1, z1, y1, x2, z2, y2); } }
    const at = (x, z) => { let y = -1e9; for (let i = 0; i < near.length; i += 9) { const ax = near[i], az = near[i + 1], bx = near[i + 3], bz = near[i + 4], cx = near[i + 6], cz = near[i + 7], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), s = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, t = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue; const q = s * near[i + 2] + t * near[i + 5] + (1 - s - t) * near[i + 8]; if (q > y && q <= top) y = q; } return y; };
    const y = at(0, 0); if (y > p.y - DROP) return { x: p.x, y, z: p.z }; for (const d of [.07, .14, .21]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, sx = Math.sin(a), sz = Math.cos(a), q = at(sx * d, sz * d); if (q < p.y - DROP) continue; const e = d + r; return Math.abs(at(sx * e, sz * e) - q) < .02 ? { x: p.x + sx * e, y: q, z: p.z + sz * e } : { x: p.x + sx * d, y: q, z: p.z + sz * d }; } return y > -1e8 ? { x: p.x, y, z: p.z } : null;
  }

  const move = (t, p) => { t.g.position.copy(p); t.g.scale.setScalar(1); t.to = null; tone(t); if (t.moved) told(t, 'set'); }; // to another spot in the same room, at once

  return { things, add, remove, take, drop, goHome, move, surface, held, lend, rest, of: (hand) => hands.get(hand), relight(place) { for (const t of things) if (t.out && t.place === place) seek(t); }, // the dial has been turned
    near(hand) { if (!palm?.(hand, v)) hand.getWorldPosition(v); const place = here(); let best = null, d = REACH; for (const t of things) { if (t.place !== place || t.bin || t.homing || [...hands.values()].includes(t)) continue; t.g.getWorldPosition(w).y += t.shelf ? Math.min(t.tall * .9, Math.max(t.tall * .1, v.y - w.y)) : t.tall / 2; /* a bottle can be taken by any part of it */ const q = w.distanceTo(v); if (q < d) { d = q; best = t; } } return best; },
    follow(from, to) { for (const t of hands.values()) if (t.place === from) { t.place = to; seek(t); } for (const t of [...things]) { if (t.place !== from || !t.out || t.bin || t.far !== null || Math.hypot(t.g.position.x, t.g.position.z) > 3) continue; const s = surface(to, t.g.position, t.r); if (!s || Math.abs(s.y - (t.to ?? t.g.position.y)) > .03) continue; hits(t, false); t.place = to; to.group.add(t.g); hits(t, true); tone(t); } }, // the room has turned into another: what stands on something they both have stays put
    moved(place) { for (const [h, t] of [...hands]) if (t.kind === 'keepsake') drop(h, true); else { t.place = place; tone(t); } }, // you have gone to another room with something in your hand
    tick(dt) { since += dt; const look = since > .1; if (look) { since = 0; for (const t of things) if (held(t)) seek(t); }
      const place = here(); for (const t of things) if (t.shelf && t.out) { if (t.homing) { const h = t.homing; h.k = Math.min(1, h.k + dt * 3.5); const e = h.k * h.k * (3 - 2 * h.k); t.g.position.lerpVectors(h.p, t.home.p, e); t.g.quaternion.slerpQuaternions(h.q, turned.setFromAxisAngle(UP, t.home.ry), e); if (h.k === 1) goHome(t); } else if (!t.theirs && !held(t)) { t.idle += dt; if (t.place !== place) goHome(t); else if (t.idle > (t.low ? LOW : AWAY)) { goHome(t); returned?.(t); } } }
      for (const t of [...things]) { if (t.bin) { const p = t.g.position, k = 1 - Math.exp(-dt * 16); p.x += (t.bin.x - p.x) * k; p.z += (t.bin.z - p.z) * k; const lined = Math.hypot(p.x - t.bin.x, p.z - t.bin.z) < .05; t.fall += dt * 9.8; p.y -= t.fall * dt; if (!lined && p.y < t.bin.rim + .01) { p.y = t.bin.rim + .01; t.fall = 0; } if (p.y < t.bin.y + .05) { remove(t); binned?.(t); continue; } }
        if (!t.light.equals(t.want)) { t.light.lerp(t.want, 1 - Math.exp(-dt * 5)); if (Math.abs(t.light.r - t.want.r) + Math.abs(t.light.g - t.want.g) + Math.abs(t.light.b - t.want.b) < .002) t.light.copy(t.want); show(t); }
        if (t.grow < 1) { t.grow = Math.min(1, t.grow + dt * 2.5); t.g.scale.setScalar(1 - (1 - t.grow) ** 3 * .6); } if (t.to !== null) { t.g.position.y += (t.to - t.g.position.y) * Math.min(1, dt * 14); if (t.g.position.y - t.to < .0008) { t.g.position.y = t.to; t.to = null; } } } } };
}
