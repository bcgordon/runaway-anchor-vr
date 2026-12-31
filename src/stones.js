import * as THREE from 'three';
import { heap } from './cheer.js'; import { memory } from './link.js';
import { canvas, texture } from './paint.js';
import { row, shade } from './flame.js';
import { plip, plop, thud } from './funsounds.js';

// Skipping stones: six flat ones in a pile on the bank of the lagoon, by the jetty. Take one, throw it low and flat over the water, and let go. The slate beside them keeps count.
// Any water will do, the sea too. The stones come back to the pile by themselves.
// The way one goes follows from where and how fast it left your hand, and from nothing else, so a friend's page works out the very same throw (`fly`). None of it is baked.
const PILE = [-8.72, 3.28], SLATE = [-8.35, 2.62], EVERY = 1 / 120, G = 7.5; // a little lighter than life, which is kinder to a throw from standing height
const FLAT = 58 * Math.PI / 180, LEAST = 2.5, KEEP = .82, MOST = 14; // it skips if it comes down less steeply than FLAT and at LEAST this fast, and keeps this much of its speed each time
const HELP = 1.55, THROW = 1.7, FASTEST = 15; // a throw in here goes a little further than your hand did. THROW: slower than this you are only putting it down
const V = (...a) => new THREE.Vector3(...a), best = memory('runaway-anchor-skips');

export function stones(place, me) {
  const { things } = me, under = place.def.under, y0 = place.ground(...PILE) ?? 1.2, geo = (() => { const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + .07 * Math.sin(x * 3 + 1) + .05 * Math.sin(z * 4); P.setXYZ(i, x * .046 * k, y * .0115 + .0115, z * .037 * k); } g.computeVertexNormals(); const h = heap(); h.add(g, 0x8f8a86, undefined, () => 1.1); return h.geometry(); })();
  const homes = [[0, 0, 0], [.1, 0, .03], [.045, 0, .095], [-.07, 0, .07], [.05, .023, .05], [-.015, .023, .035]].map(([x, y, z], i) => ({ p: [PILE[0] + x, (y ? y0 : place.ground(PILE[0] + x, PILE[1] + z) ?? y0) + y, PILE[1] + z], ry: i * 1.3 })), rows = row(geo, homes); rows.spot = V(PILE[0], y0 + .4, PILE[1]); place.group.add(rows); place.tint(rows);

  // ---- the slate
  const [sx, sz] = SLATE, sy = place.ground(sx, sz) ?? y0, post = new THREE.Group(), W = .4, H = .3, [c, q] = canvas(640, 480), map = texture(c); post.position.set(sx, sy, sz); post.rotation.y = 1.15; place.group.add(post);
  { const h = heap(); h.add(new THREE.CylinderGeometry(.02, .026, .98, 8).translate(0, .44, -.03), 0x86592f); h.add(new THREE.BoxGeometry(W + .05, H + .05, .02).translate(0, .92, -.012), 0x9c6b3c); const frame = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })), board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map })); board.position.set(0, .92, .0005); frame.spot = board.spot = V(sx, sy + 1, sz); post.add(frame, board); post.children.forEach((m) => { place.tint(m); }); shade(place, sx, sz, .22, .22, 0, .6); shade(place, PILE[0] + .02, PILE[1] + .04, .42, .36); place.solids.push([sx - .05, sz - .05, sx + .05, sz + .05]); }
  const mine = () => Math.min(MOST, Math.max(0, parseInt(best.get(), 10) || 0));
  const chalk = (n, who) => { q.fillStyle = '#27343a'; q.fillRect(0, 0, 640, 480); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#e9e4d6'; const say = (s, y, size, color = '#e9e4d6') => { q.fillStyle = color; q.font = `400 ${size}px "Special Elite"`; q.fillText(s, 320, y, 580); }; if (n === null) { say('Skip a stone', 150, 74); say('Throw it low and flat,', 250, 42, '#b9c2bd'); say('and let go.', 300, 42, '#b9c2bd'); } else { say(who, 66, 44, '#b9c2bd'); say(String(n), 210, 190, '#f0d396'); say(n === 1 ? 'skip' : 'skips', 325, 56); } say(mine() ? `Your best: ${mine()}` : 'No skips yet', 420, 48, '#b9c2bd'); map.needsUpdate = true; }; chalk(null);

  // ---- rings on the water, all drawn in one go
  const N = 40, rg = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4), big = new THREE.InstancedBufferAttribute(new Float32Array(N), 1), U = { t: { value: 0 }, night: { value: 0 } }; let next = 0; rg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); rg.setIndex([0, 1, 2, 0, 2, 3]); rg.setAttribute('at', at); rg.setAttribute('big', big);
  const rings = new THREE.Mesh(rg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 at; attribute float big; uniform float t; varying vec2 vAt; varying float vAge; void main() { vAt = position.xz; vAge = (t - at.w) / 1.9; float s = vAge >= 0. && vAge < 1. ? big * (.12 + .88 * sqrt(vAge)) : 0.; gl_Position = projectionMatrix * modelViewMatrix * vec4(at.xyz + position * s, 1.); }', fragmentShader: 'uniform float night; varying vec2 vAt; varying float vAge; void main() { float r = length(vAt), w = .05 + .05 * vAge, a = smoothstep(w, 0., abs(r - .9)) + .55 * smoothstep(w, 0., abs(r - .55)) * step(.2, vAge); gl_FragColor = vec4(mix(vec3(1., .95, .86), vec3(.42, .6, .82), night), a * (1. - vAge) * .75);\n  #include <colorspace_fragment>\n}' })); rings.frustumCulled = false; rings.renderOrder = 1; rings.visible = false; rings.name = 'rings'; place.group.add(rings);
  const ring = (x, z, size) => { at.setXYZW(next, x, .025, z, U.t.value); big.setX(next, size); at.needsUpdate = big.needsUpdate = true; next = (next + 1) % N; };

  // ---- a throw
  const all = homes.map(({ p, ry }, i) => {
    const o = new THREE.Group(), s = { was: [], v: V(), going: null }; o.name = 'A skipping stone'; o.userData.hold = .012; let made = null; const t = s.t = things.add(o, { place, at: p, ry, kind: 'stone', r: .05, tall: .024, size: V(.1, .03, .09), shelf: {
      near: (v) => v.distanceTo(V(...p)) < .3, out(quiet) { rows.has(i, false); made ||= o.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }))); if (!quiet) me.say('A flat stone. Throw it low over the water, and let go.'); }, back() { rows.has(i, true); s.going = null; s.was = []; },
    } }); Object.assign(t, { id: `stone-${i}`, stays: true, keep: 3, fling: () => fling(s), click() { // on a screen it is thrown for you, out over the lagoon, a little different each time
      const a = -Math.PI / 2 - .12 + (Math.random() - .5) * .3, f = 6.5 + Math.random() * 5; things.loosen(t); o.position.set(PILE[0] - .5, y0 + .75, PILE[1] + .3); start(s, o.position, V(Math.sin(a) * f, -.3, Math.cos(a) * f), true); } }); return s;
  });
  function fling(s) { // you have let go of it. Was that a throw?
    const [a] = s.was, b = s.was.at(-1); if (!a || !(b.t - a.t > .02)) return false; const v = b.p.clone().sub(a.p).divideScalar(b.t - a.t); if (v.length() < THROW) return false;
    v.multiplyScalar(HELP).clampLength(0, FASTEST); if (Math.hypot(v.x, v.z) > 3 && v.y < 3) v.y *= .4; things.loosen(s.t); start(s, s.t.g.position, v, true); return true;
  }
  const near = (p) => me.near(p);
  function start(s, p, v, own, who) { const f = (n) => Math.round(n * 1e3) / 1e3; s.going = { p: V(...p.toArray().map(f)), v: V(...v.toArray().map(f)), n: 0, left: 0, sunk: 0, own, who }; if (own) me.send({ do: 'throw', id: s.t.id, at: s.going.p.toArray(), v: s.going.v.toArray() }); }
  function step(s) { // a small step at a time, always the same size
    const f = s.going, { p, v } = f; if (f.over) { f.over += EVERY; if (f.sunk) p.y -= EVERY * .7; if (f.over > (f.sunk ? 1.1 : 2)) { things.goHome(s.t, true); return false; } return true; }
    v.y -= G * EVERY; p.addScaledVector(v, EVERY); const g = under(p.x, p.z, p.y);
    if (p.y <= Math.max(0, g) + .004 && v.y < 0) {
      const flat = Math.hypot(v.x, v.z); if (g > -.04) { p.y = g; f.over = 1e-3; thud(near(p)); count(f); return true; } // on land
      if (flat > LEAST && Math.atan2(-v.y, flat) < FLAT && f.n < MOST) { f.n++; p.y = .005; v.set(v.x * KEEP, .45 + .05 * flat, v.z * KEEP); ring(p.x, p.z, .35 + .05 * flat); plip(f.n, near(p)); }
      else { f.over = 1e-3; f.sunk = 1; ring(p.x, p.z, .9); plop(near(p)); count(f); }
    } return true;
  }
  function count(f) { if (f.own && f.n > mine()) best.set(String(f.n)); chalk(f.n, f.own ? 'That throw:' : `${f.who}:`); it.last = f.n; if (f.own) me.say(f.n ? `${f.n} ${f.n === 1 ? 'skip' : 'skips'}.` : 'Plop. Lower and flatter.'); }

  const it = { all, rings, last: null, best: mine, start, find: (id) => all.find((s) => s.t.id === id),
    tick(dt, time) {
      U.t.value = time; U.night.value = place.moodNames?.[place.mood] === 'Night' ? 1 : 0; let any = false;
      for (const s of all) { if (s.t.far === null && things.held(s.t)) { const p = s.t.g.getWorldPosition(V()); s.was.push({ p, t: time }); while (s.was.length > 2 && time - s.was[0].t > .09) s.was.shift(); } else if (!s.t.loose) s.was = []; if (!s.going) continue; any = true; s.time = (s.time || 0) + dt; while (s.time >= EVERY && s.going) { s.time -= EVERY; if (!step(s)) break; } if (s.going) { s.t.g.position.copy(s.going.p); if (!s.going.over) s.t.g.rotation.set(0, s.t.g.rotation.y + dt * 22, 0); } }
      if (any) rings.until = time + 2; rings.visible = time < (rings.until || 0);
    },
    heard(m, who) { const s = it.find(m.id); if (!s) return; things.loosen(s.t); s.t.g.position.fromArray(m.at); start(s, s.t.g.position, V(...m.v), false, who); },
    leave() { for (const s of all) if (s.t.loose) things.goHome(s.t, true); },
  };
  return it;
}
