import * as THREE from 'three';
import { LAMPS, PLATES, PLATE } from './switches.js'; import { NIGHT, SKIES, glowTex } from './shade.js'; import { relight } from './unpack.js'; import { memory } from '../link.js'; import { panel, INK } from '../panel.js';

// Morning and night in the dream house, and every lamp by itself. All the light was worked out beforehand (scripts/bake.mjs) and lies in layers in the shapes; here the ones that are on are laid over each other.
// Night puts the lamps on and morning puts them out, except where no window reaches. After that each one does what you tell it, until the next morning or night.
const AIR = { morning: { ...SKIES.home, tone: [1, .97, .93] }, night: { ...NIGHT, tone: [.62, .57, .52] } }, PER_FRAME = 90000, STEAM = 30, FLIES = 31;
export function lighting({ home, say, reflect }) {
  const u = home.u, wires = home.head.wires, on = Object.fromEntries(wires.map((w) => [w, true])), kept = memory('dream-house-light'), sky = u.heaven, net = u.caCol.value.clone(), splashes = {}, todo = new Set(), tone = new THREE.Color(), stars = home.pieces.find((p) => p.m.name === 'stars').m.geometry; let mood = 'morning', since = 0;
  for (const [k, l] of Object.entries(home.waters)) for (const p of l) splashes[k] = p.of.own.userData.water.splash.value.z;
  const nearest = new THREE.Vector3(), list = () => [mood === 'night' ? 1 : 0, ...wires.flatMap((w, i) => (on[w] ? [i + 2] : []))], fire = home.life.get('fire');
  function air() { // all that isn't baked: the sky, the haze, the water, the steam
    const a = AIR[mood], dark = mood === 'night', c = new THREE.Color(); for (const k of ['top', 'mid', 'low', 'glow']) sky[k].value.set(a[k]); sky.cl.value = a.cloud; sky.moon.value.w = dark ? 1 : 0; c.set(a.fog); u.fog.value.set(Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b)); u.dens.value = a.dens; u.shafts.value = dark ? 0 : 1; stars.setDrawRange(0, dark ? Infinity : 0); tone.setRGB(...a.tone);
    wires.forEach((w, i) => { u.on.value[i + 2] = on[w] ? (dark ? 1 : .4) : 0; }); u.on.value[FLIES] = dark ? 1 : 0; u.on.value[STEAM] = on.tub ? (dark ? .3 : 1) : 0; u.caCol.value.copy(net).multiplyScalar(dark ? (on.pool ? .55 : 0) : 1);
    const lit = (k, yes) => { for (const p of home.waters[k] || []) p.of.own.userData.water.lum.value.set(...(!dark ? [1, 1, 1] : yes ? [.5, .8, .88] : [.03, .05, .08])); }; lit('pool', on.pool); lit('spa', on.tub); lit('spill', on.tub);
    for (const p of home.waters.spill || []) p.m.geometry.setDrawRange(0, on.tub ? Infinity : 0); for (const k of ['pool', 'spa']) for (const p of home.waters[k] || []) p.of.own.userData.water.splash.value.z = on.tub ? splashes[k] : 0; // the hot tub off: still water, and nothing runs over its edge
    for (const p of fire?.pieces || []) p.m.geometry.setDrawRange(0, on.fire ? Infinity : 0);
  }
  function redo(which = null, now = false) { for (const p of home.pieces) if (p.layers && (!which || which.some((i) => p.layers[i]))) todo.add(p); air(); since++; if (now) { const l = list(); for (const p of todo) relight(p, l); todo.clear(); } draw(); }
  const plan = () => { for (const w of wires) on[w] = mood === 'night' || !!LAMPS[w].day || w === 'tub'; };
  function to(next) { mood = next === 'night' ? 'night' : 'morning'; kept.set(mood); plan(); redo(null, true); reflect(); say(mood === 'night' ? 'Night. The lamps are on.' : 'Morning.'); }
  function toggle(w, yes = !on[w]) { if (!(w in on) || on[w] === yes) return; on[w] = yes; redo([wires.indexOf(w) + 2]); say(w === 'tub' ? `The hot tub is ${yes ? 'on' : 'off'}.` : w === 'fire' ? `The fire is ${yes ? 'lit' : 'out'}.` : `${LAMPS[w].label}: ${yes ? 'on' : 'off'}.`); }
  function agree(next, lamps) { // the way it is for the friends who are with you: all of it at once, and without keeping it for next time
    const turned = next !== mood, other = wires.filter((w) => w in lamps && on[w] !== lamps[w]); mood = next; for (const w of other) on[w] = lamps[w]; if (turned) { redo(null, true); reflect(); } else if (other.length) redo(other.map((w) => wires.indexOf(w) + 2));
  }
  const lamps = wires.filter((w) => w !== 'tub'), any = () => lamps.some((w) => on[w]);
  function all(yes = !any()) { for (const w of lamps) on[w] = yes; redo(wires.map((_, i) => i + 2)); say(yes ? 'Every lamp is on.' : 'Every lamp is off.'); }

  // ---- the boards on the walls
  const boards = PLATES.map(({ kind, p, ry, rooms }) => { const [w, h] = PLATE[kind], b = panel(w * 2000, h * 2000), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: b.map })); m.position.set(p[0] + Math.sin(ry) * .026, p[1], p[2] + Math.cos(ry) * .026); m.rotation.y = ry; m.userData = { kind: 'panel', size: [w, h], rows: b.rows }; m.name = `switches, ${rooms[0]}`; return { kind, b, m, rooms }; }), group = new THREE.Group(); group.name = 'switches'; group.add(...boards.map((q) => q.m)); let night = () => {};
  function draw() { for (const { kind, b, m } of boards) { b.clear(INK.deep); if (kind === 'house') { b.button('Morning', 24, 24, 324, 236, () => night('morning'), { on: mood === 'morning', size: 66 }); b.button('Night', 372, 24, 324, 236, () => night('night'), { on: mood === 'night', size: 66 }); b.button(any() ? 'All lamps off' : 'All lamps on', 24, 284, 672, 232, () => all(), { size: 66 }); } else [['patio', 'Patio lights'], ['pool', 'Pool lights'], ['tub', 'Hot tub']].forEach(([w, t], i) => { b.button(`${t}: ${on[w] ? 'on' : 'off'}`, 24, 24 + i * 228, 672, 208, () => toggle(w), { on: on[w], size: 64 }); }); b.done(); m.material.color.setScalar(mood === 'night' ? .8 : 1); } }

  // ---- pointing at a lamp
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd9a0, transparent: true, opacity: .8, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })), at = new THREE.Vector3(), best = new THREE.Vector3(); halo.renderOrder = 7; halo.visible = false; halo.raycast = () => {};
  function pointed(ray) { let hit = null, d = 1; for (const w of wires) for (const [x, y, z, r] of LAMPS[w].at) { at.set(x, y, z); const t = nearest.copy(at).sub(ray.origin).dot(ray.direction); if (t < .15 || t > 14) continue; const off = ray.distanceToPoint(at) / Math.max(r, t * .025); if (off < d) { d = off; hit = { wire: w, far: t, r }; best.copy(at); } } if (hit) hit.at = best.clone(); return hit; }
  function show(l) { halo.visible = !!l; if (l) { halo.position.copy(l.at); halo.scale.setScalar(l.r * 3.4); } }
  function tick() { if (!todo.size) return; const l = list(); let n = 0; for (const p of todo) { relight(p, l); todo.delete(p); if ((n += p.m.geometry.attributes.tint.count) > PER_FRAME) break; } }
  mood = kept.get() === 'night' ? 'night' : 'morning'; plan();
  return { on, wires, all, any, toggle, to, agree, tick, pointed, show, halo, group, tone, start: () => redo(null, true), get mood() { return mood; }, get busy() { return todo.size > 0; }, get changes() { return since; }, set night(f) { night = f; }, go: (m) => night(m), switches: (rooms) => boards.filter((q) => q.rooms.some((r) => rooms.has(r))).map((q) => q.m) };
}
