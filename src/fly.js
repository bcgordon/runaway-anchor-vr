import * as THREE from 'three';
import { height } from './worlds/mountains.js'; import { height as valley, LAKE } from './worlds/castle.js';
import { TOWER } from './places/tower.js'; import { TEA, soil } from './places/garden.js'; import { within } from './bow.js'; import { near } from './seabed.js';
// Flying, and swimming, which is the same thing in the open sea round the buildings (places/dive.js): there you are always afloat, and what lands you elsewhere takes you back inside. A hand above your head and any button on it takes you off, and the same again lands you (main.js listens for that). In the air you
// steer with your head: either thumbstick at 12 o'clock goes where you look, up and down too, and it stops when you let go. The left one to the
// side turns you, and the right one to the side slides you. Only where you are changes, never which way you face or which way is up, which is what keeps it easy on the stomach.
// Indoors you stay inside the walls and the glass, and off the furniture. Out of doors there is a long way to go.

export const RAISED = .15; // how far above your eyes a hand has to be: about level with the top of your head
const NEAR = .15, LOW = 1.25, TAKEOFF = .4, LEVEL = [2, 8].map((a) => a * Math.PI / 180); // how close your eyes come to things. Furniture is lower than this, so above it there is only the ceiling. How far it lifts you. Looking less than the first of these up or down is level, and from the second on you go exactly where you look
const hyp = Math.hypot;
// Each place: how high your feet are held up (floor), how fast it goes (pace), and how far it reaches (inside): indoors that is the walls and the ceiling.
// What stands about in it is felt for (below), so a new lamp or table needs nothing here. The wide views have their own list of what is solid (worlds/solid.js).
const indoors = { pace: () => 2.4, cell: .1, low: .9, floor: (x, z, p) => p.ground(x, z) ?? 0 }, out = { cell: .2, low: .9 };
const AIR = {
  landing: { ...indoors, inside: (x, y, z, p) => p.ground(x, z) !== null && within(x, y, z) }, // up under the glass, all the way into the nose
  bar: { ...indoors, inside: (x, y, z, p) => p.ground(x, z) !== null && y < 3.1 },
  pit: { ...indoors, floor: (x, z, p) => p.ground(x, z) ?? -.5, inside: (x, y, z) => { const r = hyp(x, z); return r < 3.75 && y < 3.75 - .06 * r * r; } },
  office: { ...indoors, inside(x, y, z, p) { const mid = p.def.dome, r = hyp(x, z - mid); return (p.ground(x, z) !== null && r > 2.9 && y < 1.15 + Math.sqrt(Math.max(0, 2.35 ** 2 - x * x))) || (Math.abs(x) < .6 && y < 1.98 && z < 0 && z > mid && r > 2.3) || (r < 2.8 && y < .82 + 2.75 * Math.sqrt(Math.max(0, 1 - (r / 2.95) ** 2))); } },
  berth: { ...indoors, inside: (x, y, z, p) => p.ground(x, z) !== null && y < 2.2 },
  well: { ...indoors, inside: (x, y, z) => hyp(x, z) < 1.35 && y < 6.7 },
  rec: { ...indoors, inside: (x, y, z, p) => p.ground(x, z) !== null && y < 2.05 },
  shell: { ...indoors, inside: (x, y, z) => hyp(x, z) < 2.55 && y < 3.3 },
  island: { ...out, reach: 29, top: 20, pace: (x, y, z) => Math.min(14, 4.5 + .16 * hyp(x, y, z)), floor: (x, z, p, y) => Math.max(0, p.def.under(x, z, y)), inside: (x, y, z) => hyp(x, z) < 75 && y < 34 }, // floor's y: how high your feet are, because here one floor can be over another
  garden: { ...out, low: -.9, pace: (x, y, z) => Math.min(6, 3 + .2 * hyp(x, y, z)), floor: (x, z, p) => p.ground(x, z) ?? Math.max(soil(x, z), TEA.water) + .05, inside: (x, y, z) => Math.abs(x) < 11 && z > -16.5 && z < 6.5 && y < 7 && !(Math.abs(x) < 4.4 && z > 2.65 && z < 5.2 && y < 4) }, // as far as it rains
  tower: { ...out, low: -.5, wide: true, pace: (x, y, z) => Math.min(75, 5 + .2 * hyp(x, y, z)), floor: (x, z, p) => p.ground(x, z) ?? Math.max(LAKE, valley(x, z)) + (.2 + 4 * THREE.MathUtils.smoothstep(hyp(x, z), 10, 60)), inside: (x, y, z) => hyp(x, z) < 1600 && y < 600 && !(hyp(x, z - TOWER.z) < 3.7 && y < 0) && !(Math.abs(x) < 4.1 && z > TOWER.z && z < 9.3 && y < 12.4 - 1.2 * Math.max(0, Math.abs(x) - .5) && (y < 0 || y > TOWER.hall || z > 2.65)) }, // not under the balcony, nor up inside the tower
  patio: { ...out, low: -.5, wide: true, pace: (x, y, z) => Math.min(45, 5 + .2 * hyp(x, y, z)), floor: (x, z, p) => p.ground(x, z) ?? -92, inside: (x, y, z) => Math.abs(x) < 800 && z > -1500 && z < 120 && y < 420 && !(Math.abs(x) < 4.5 && z > 2.65 && z < 5 && y > -.7 && y < 3.75) },
  lodge: { ...out, low: -.5, wide: true, pace: (x, y, z) => Math.min(75, 5 + .2 * hyp(x, y, z)), floor: (x, z, p) => p.ground(x, z) ?? Math.max(-234, height(x, z)) + (.2 + 2.8 * THREE.MathUtils.smoothstep(hyp(x, z), 10, 40)), inside: (x, y, z) => hyp(x, z) < 2400 && y < 900 && !(Math.abs(x) < 4.6 && z > -3.6 && z < 9.95 && (y < 0 || (z > 2.65 && y < 6.7 - .4 * Math.max(0, z - 6.4)))) }, // not under the deck, nor through the lodge
  // the open sea. swim: the closest your eyes come to the sand. You go a little faster once you are clear of the buildings. Below the surface, round the buildings and up to the island, but not into it
  dive: { cell: .3, low: -1.6, top: 14, x: [-41, 25], z: [-27, 15], swim: .55, pace: (x, y, z, p) => 2.2 + 2.6 * THREE.MathUtils.smoothstep(near(x, z), 2, 14), floor: (x, z, p) => p.def.sand(x, z), inside: (x, y, z, p) => hyp((x + 8) / 32, (z + 5) / 21) < 1 && y < 14.6 && !p.def.uphill(x, y, z, .5) },
};
const lowest = (a, eyes, p) => a.floor(eyes.x, eyes.z, p) + a.swim; // how low your eyes may go, swimming

// Feels out a place while it is being put together: every shape in it is dropped into little cubes, and the ones it touches, and those next to them, are where your eyes can't go.
// What moves is left out (doors have their own say, in p.blocks). What is only there when the floor is set out one way is kept apart, by the name of that way.
const STILL = ['dome', 'shut', 'desk'], BEYOND = /^(sea bed|lookout|next door)/;
export function feel(p) {
  const { cell, low, reach, top = 14, x: ways, z: along } = AIR[p.name] || {}; if (!cell) return null; const plans = p.def.plans || [], moves = new Set(Object.entries(p.pieces).filter(([k]) => !STILL.includes(k)).map(([, o]) => o)), all = {}, box = new THREE.Box3(), v = new THREE.Vector3();
  p.group.updateMatrixWorld(true); const back = p.group.matrixWorld.clone().invert(), m = new THREE.Matrix4(), found = [], look = (o) => { const set = plans.find((s) => o.name.startsWith(`${s}:`)) || ''; if (moves.has(o) || o.userData.whole || (!o.visible && !set && o !== p.group)) return; if (o.isMesh && !o.isInstancedMesh && o.name && !BEYOND.test(o.name) && o.material.visible !== false) { found.push([o, set]); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(back, o.matrixWorld))); } o.children.forEach(look); }; if (!p.def.solid) look(p.group); else for (const o of p.def.solid) { o.updateMatrixWorld(); found.push([o, '']); o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } // solid: a place that keeps its own list
  const far = reach || (cell > .1 ? 24 : 12), [xa, xb] = ways || [-far, far], [za, zb] = along || [-far * 2, far], x0 = Math.max(xa, box.min.x) - cell, z0 = Math.max(za, box.min.z) - cell, y0 = low, nx = Math.ceil((Math.min(xb, box.max.x) - x0) / cell) + 1, nz = Math.ceil((Math.min(zb, box.max.z) - z0) / cell) + 1, ny = Math.ceil((Math.min(top, box.max.y) - y0) / cell) + 1;
  const close = .14, been = new Uint8Array(nx * ny * nz), drop = (into, ax, ay, az, bx, by, bz, cx, cy, cz, n) => {
    const hi = Math.max(ay, by, cy); if (hi < y0 - close) return; const lx = Math.min(ax, bx, cx), ly = Math.min(ay, by, cy), lz = Math.min(az, bz, cz), hx = Math.max(ax, bx, cx), hz = Math.max(az, bz, cz);
    if (n < 7 && Math.max(hx - lx, hi - ly, hz - lz) > cell * 2) { const px = (ax + bx) / 2, py = (ay + by) / 2, pz = (az + bz) / 2, qx = (bx + cx) / 2, qy = (by + cy) / 2, qz = (bz + cz) / 2, rx = (cx + ax) / 2, ry = (cy + ay) / 2, rz = (cz + az) / 2; drop(into, ax, ay, az, px, py, pz, rx, ry, rz, n + 1); drop(into, px, py, pz, bx, by, bz, qx, qy, qz, n + 1); drop(into, rx, ry, rz, qx, qy, qz, cx, cy, cz, n + 1); drop(into, px, py, pz, qx, qy, qz, rx, ry, rz, n + 1); return; }
    const o = (Math.floor(((lx + hx) / 2 - x0) / cell) * ny + Math.floor(((ly + hi) / 2 - y0) / cell)) * nz + Math.floor(((lz + hz) / 2 - z0) / cell); if (been[o]) return; been[o] = 1; // most shapes are much smaller than a cube, and one of them speaks for the rest
    const i1 = Math.min(nx - 1, Math.floor((hx + close - x0) / cell)), j1 = Math.min(ny - 1, Math.floor((hi + close - y0) / cell)), k1 = Math.min(nz - 1, Math.floor((hz + close - z0) / cell)), k0 = Math.max(0, Math.floor((lz - close - z0) / cell)), j0 = Math.max(0, Math.floor((ly - close - y0) / cell)); for (let i = Math.max(0, Math.floor((lx - close - x0) / cell)); i <= i1; i++) for (let j = j0; j <= j1; j++) { const o = (i * ny + j) * nz; if (k1 >= k0) into.fill(1, o + k0, o + k1 + 1); }
  };
  for (const [o, set] of found.sort((a, b) => (a[1] < b[1] ? -1 : 1))) { if (!all[set]) been.fill(0); const into = all[set] ||= new Uint8Array(nx * ny * nz), P = o.geometry.attributes.position, I = o.geometry.index, n = P.count, at = new Float32Array(n * 3); m.multiplyMatrices(back, o.matrixWorld); for (let i = 0; i < n; i++) v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(at, i * 3);
    for (let i = 0, to = I ? I.count : n; i < to; i += 3) { const a = (I ? I.array[i] : i) * 3, b = (I ? I.array[i + 1] : i + 1) * 3, c = (I ? I.array[i + 2] : i + 2) * 3; drop(into, at[a], at[a + 1], at[a + 2], at[b], at[b + 1], at[b + 2], at[c], at[c + 1], at[c + 2], 0); } }
  return (q) => { const i = Math.floor((q.x - x0) / cell), j = Math.floor((q.y - y0) / cell), k = Math.floor((q.z - z0) / cell); if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return false; const o = (i * ny + j) * nz + k; return !!(all['']?.[o] || all[p.setting?.plan ?? p.plan]?.[o]); };
}

const holds = ([a, b, c, d, e, f], p, m) => p.x > a - m && p.x < d + m && p.y > b - m && p.y < e + m && p.z > c - m && p.z < f + m;

// me: what flying needs to know of the rest: { rig, camera, room, busy, still (no motion wanted), stands(x, z), nearest(x, z), clear(x, z), goTo(x, z), blink(f), say, off() }
export function flight(me) {
  const { rig, camera } = me, head = new THREE.Vector3(), look = new THREE.Vector3(), want = new THREE.Vector3(), v = new THREE.Vector3(), to = new THREE.Vector3(), step = new THREE.Vector3(), safe = new THREE.Vector3(), over = new THREE.Vector3();
  let on = false, lift = 0, sinking = false, coming = null, speed = 0; // lift: how much of the take-off is still to come. coming: on the way down
  const air = () => AIR[me.room.name], eyes = () => { const { feet } = me.room.def; if (feet) feet.y = rig.position.y; return camera.getWorldPosition(head); }, /* feet: which floor you mean, where one is over another */ least = (p, y) => (air().swim ? lowest(air(), p, me.room) - (head.y - rig.position.y) : air().floor(p.x, p.z, me.room, y)), /* the least your feet may be at, with your eyes over p. Swimming, your eyes are what counts */ foot = () => least(head, rig.position.y);
  const inside = (p) => air().inside(p.x, p.y, p.z, me.room);
  function clear(p, from) { // can your eyes go here? What they are already inside of, you can always leave
    const a = air(), { blocks, solids } = me.room, thing = (q) => holds(q, p, NEAR) && !holds(q, from, NEAR);
    if (!inside(p) && (inside(from) || p.distanceTo(safe) >= from.distanceTo(safe))) return false;
    if (blocks.some(thing) || (me.room.felt?.(p) && !me.room.felt(from)) || (a.wide && me.room.world.far.solid(p, from))) return false;
    if (a.swim) return true; const low = LOW + a.floor(p.x, p.z, me.room, p.y - 1.3); return p.y > low || !solids.some(([x0, z0, x1, z1]) => thing([x0, -9, z0, x1, low, z1]));
  }
  // A move that runs into something slides along it: over a little to either side, down under a sloping ceiling, or up over a roof. Where the floor is higher (gap), there has to be room to be lifted onto it.
  const TURNS = [0, .4, -.4, .8, -.8, 1.2, -1.2], UP = new THREE.Vector3(0, 1, 0);
  function move(d) {
    const flat = hyp(d.x, d.z); for (const a of flat > 1e-6 ? TURNS : [0]) for (const y of [d.y, d.y - flat * .7, 0, flat * .7]) { step.set(d.x, 0, d.z).applyAxisAngle(UP, a).multiplyScalar(Math.cos(a)); step.y = y; to.copy(head).add(step); const gap = least(to, rig.position.y + step.y) - rig.position.y - step.y; if (clear(to, head) && (gap <= 0 || clear(over.copy(to).setY(to.y + gap), head))) { rig.position.add(step); head.copy(to); if (inside(head)) safe.copy(head); return true; } } return false;
  }
  function takeOff() {
    if (on || me.busy || !air()) return false; eyes(); safe.copy(head); if (!inside(head)) { const [x, z] = me.nearest(head.x, head.z) || me.room.spots.start; safe.set(x, foot() + 1.3, z); }
    me.off(); on = true; lift = TAKEOFF; sinking = false; coming = null; v.set(0, 0, 0); me.say('Flying. Push the stick to go where you look. Do the same again to land.'); return true;
  }
  function begin() { eyes(); safe.copy(head); on = true; lift = 0; sinking = false; coming = null; speed = 0; v.set(0, 0, 0); } // you are already in the water
  function stop() { on = false; coming = null; speed = 0; v.set(0, 0, 0); }
  function under() { // the nearest place to land: straight down, beside that, or else the first good spot on the way back to where you came in
    eyes(); const { x, z } = head; if (me.stands(x, z)) return me.clear(x, z); const near = me.nearest(x, z); if (near) return me.clear(...near);
    const [a, c] = me.room.spots.start, far = hyp(x - a, z - c); for (let d = 0; d < far; d += .2) { const p = [x + (a - x) * d / far, z + (c - z) * d / far]; if (me.stands(...p)) return me.clear(...p); } return me.clear(a, c);
  }
  function land() { // a short way down you glide. From high up, or a way off, it is a blink, because falling is no fun
    if (!on || coming || me.busy) return; if (air().swim) { me.inside(); return; } const [x, z] = under(), y = me.room.ground(x, z) ?? 0, down = rig.position.y - y, off = hyp(x - head.x, z - head.z); me.say('Landed.');
    if (me.still || down > 3 || off > 1.8) { me.blink(() => me.goTo(x, z)); return; }
    v.set(0, 0, 0); coming = { t: 0, ms: 260 + 260 * Math.max(down, off), k: 0, d: new THREE.Vector3(x - head.x, -down, z - head.z), at: [x, z] };
  }
  // drive: { ahead, side, rise }, each -1..1
  function tick(dt, { ahead = 0, side = 0, rise = 0 } = {}) {
    if (!on) return; if (me.busy) { v.set(0, 0, 0); speed = 0; return; } eyes();
    if (coming) { const c = coming; c.t = Math.min(1, c.t + dt * 1000 / c.ms); const k = c.t * c.t * (3 - 2 * c.t); rig.position.addScaledVector(c.d, k - c.k); c.k = k; rig.updateMatrixWorld(true); if (c.t === 1) me.goTo(...c.at); return; }
    camera.getWorldDirection(look); const up = Math.asin(THREE.MathUtils.clamp(look.y, -1, 1)), tilt = up * THREE.MathUtils.smoothstep(Math.abs(up), ...LEVEL), way = me.heading, fx = -Math.sin(way), fz = -Math.cos(way), c = Math.cos(tilt);
    want.set(fx * c * ahead - fz * side * .8, Math.sin(tilt) * ahead + rise * .7, fz * c * ahead + fx * side * .8); const l = want.length(); if (l > 1) want.divideScalar(l); want.multiplyScalar(air().pace(head.x, head.y, head.z, me.room)); const idle = l < 1e-3; if (!idle) sinking = want.y < 0 || (sinking && want.y < .1);
    v.lerp(want, 1 - Math.exp(-dt / (idle ? .07 : .12))); if (idle && v.length() < .02) v.set(0, 0, 0);
    if (lift > 0) { const d = Math.min(lift, dt * (.35 + 4 * lift)); lift = lift < .01 ? 0 : lift - d; to.copy(head); to.y += d; if (clear(to, head)) { rig.position.y += d; head.y += d; } else lift = 0; if (!idle && rise < -.3) lift = 0; }
    const d = v.clone().multiplyScalar(dt), n = Math.max(1, Math.ceil(d.length() / (air().wide ? Math.min(.9, .08 + .02 * hyp(head.x, head.z)) : .08))); d.divideScalar(n); const x = head.x, y = head.y, z = head.z; if (d.lengthSq()) for (let i = 0; i < n; i++) if (!move(d)) { v.multiplyScalar(.5); break; }
    speed = dt ? Math.hypot(head.x - x, head.y - y, head.z - z) / dt : 0;
    const under = foot() - rig.position.y, down = under > -.02; if (under > 0) rig.position.y += Math.min(under, dt * (2 + 2 * speed)); rig.updateMatrixWorld(true); // your feet are never below the floor. Coming back over land, it lifts you
    if (!air().swim && down && idle && sinking && !lift && !v.lengthSq() && me.stands(head.x, head.z)) { stop(); me.say('Landed.'); } // set down by hand
  }
  return { takeOff, begin, land, stop, tick, under, clear, inside, free: (p) => inside(p) && !me.room.felt?.(p) && (!air().swim || p.y > lowest(air(), p, me.room)), get swims() { return !!air()?.swim; }, get on() { return on; }, get coming() { return !!coming; }, get speed() { return speed; }, get floor() { eyes(); return air().floor(head.x, head.z, me.room, rig.position.y); } };
}
