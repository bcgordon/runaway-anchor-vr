import * as THREE from 'three';
import { DOOR } from './officedoor.js';

// The door between the bar and the office. Press it, from either side, and it swings open; it stays open wherever you go, until somebody presses it again.
// While it is open both rooms are drawn, each standing where it really is, so you see the one from the other and walk from one into the other. Nothing goes dark.
// You are always in one of the two, whose middle is where everything is measured from. As your head goes through the doorway the other one takes over: both are moved by as much, and so are you, within one picture, so there is nothing to see.
// The room beyond is drawn only where the doorway is (stencil), and what is outside this one only where it isn't. Each has a sea of its own, and they would run through each other.
const PAIR = { bar: 'office', office: 'bar' }, TO = new THREE.Vector3(...DOOR.to), PLANE = -4.066, REACH = 1.2, CLEAR = .3; // PLANE: where one room ends and the other begins, in the bar. REACH: how far round its hinge the door needs to swing. CLEAR: how far open it is before the pane in it has gone clear
const smooth = (t) => t * t * (3 - 2 * t);
export const isPair = (a, b) => !!a && PAIR[a] === b;

// The pane in the round window. Shut, it shows the next room, from the picture that room's polished things are reflected from, bent to where its walls are. It is old glass, so it is a little soft.
function pane() {
  const u = { front: { value: null }, back: { value: null }, k: { value: 1 }, home: { value: new THREE.Vector3() } }; for (const n of ['front', 'back']) for (const k of ['Min', 'Max', 'Eye']) u[n + k] = { value: new THREE.Vector3() };
  const m = new THREE.Mesh(new THREE.CircleGeometry(.186, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec3 at; varying vec2 on; void main() { vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; on = uv - .5; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform samplerCube front, back; uniform float k; uniform vec3 home, frontMin, frontMax, frontEye, backMin, backMax, backEye; varying vec3 at; varying vec2 on;
vec3 wall(vec3 p, vec3 r, vec3 lo, vec3 hi, vec3 eye) { vec3 d = max((hi - p) / r, (lo - p) / r); return p + r * max(0., min(d.x, min(d.y, d.z))) - eye; }
void main() {
  vec3 r = normalize(at - cameraPosition), p = at - home; r += .0025 * vec3(sin(on.y * 23.), sin(on.x * 19. + 1.), 0.);
  vec3 c = gl_FrontFacing ? textureCube(front, wall(p - vec3(${DOOR.to.map((v) => v.toFixed(4)).join(', ')}), r, frontMin, frontMax, frontEye)).rgb : textureCube(back, wall(p, r, backMin, backMax, backEye)).rgb;
  float sheen = smoothstep(.09, .0, abs(on.x + on.y * .6 + .16)) * .025 + smoothstep(.36, .5, length(on)) * .04;
  gl_FragColor = vec4(c * vec3(.95, .97, .9) + sheen * vec3(1., .95, .85) * k, mix(.07, 1., k));
  #include <colorspace_fragment>
}` })); m.position.set(DOOR.x - DOOR.hinge[0], DOOR.window, -.045); m.renderOrder = 2; m.name = 'pane'; return m;
}

// here(): the room you are in. head(v): where your eyes are. moved(from, to, by): you have just gone through, and everything has moved by that much.
export function officeDoor({ scene, places, here, head, over, still, sound, say, blink, goTo, moved, shut: closed, told }) {
  let open = 0, goal = 0, at = 0, moving = false, over2 = null, painted = null; const v = new THREE.Vector3(), leaf = new THREE.Group(), glass = pane(), mixing = [], touched = new Map(), hidden = () => new THREE.MeshBasicMaterial({ visible: false });
  const hit = new THREE.Mesh(new THREE.BoxGeometry(DOOR.wide, 2.12, DOOR.thick), hidden()); hit.position.set(-DOOR.wide / 2, 1.06, -DOOR.thick / 2); hit.userData = { kind: 'swing', size: new THREE.Vector3(DOOR.wide, 2.12, DOOR.thick) }; leaf.add(hit, glass); leaf.visible = false; leaf.name = 'office door'; scene.add(leaf);
  // the doorway itself. `mask` marks where it is in the picture, before anything else is drawn. It reaches a little way in, so that it still fills your view with your face right in it. `way` is for src/portal.js
  const arch = new THREE.Shape(), w = DOOR.hw + .012, s = DOOR.head - DOOR.hw; arch.moveTo(-w, -.02); arch.lineTo(w, -.02); arch.lineTo(w, s); arch.absarc(0, s, w, 0, Math.PI); arch.lineTo(-w, -.02);
  const mask = new THREE.Mesh(new THREE.ExtrudeGeometry(arch, { depth: .5, bevelEnabled: false, curveSegments: 24 }), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp })); mask.renderOrder = -1000; mask.frustumCulled = false; mask.visible = false; mask.name = 'doorway';
  const way = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, DOOR.head), hidden()); way.visible = false; scene.add(mask, way);
  const both = () => places.bar && places.office, next = () => (open > 0 && both() && places[PAIR[here().name]]) || null, bar0 = () => (here().name === 'office' ? v.copy(TO).negate() : v.copy(places.bar.group.position)); // bar0: where the bar stands now

  // ---- what is drawn where
  const every = (p, f) => p.group.traverse((o) => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) f(m, o); }), water = (p) => { const list = new Set(); every(p, (m, o) => { if (o.wet || /^sea /.test(o.name)) list.add(m); }); p.sea.traverse((o) => { if (o.material) list.add(o.material); }); return list; };
  const only = (m, func) => { if (!touched.has(m)) touched.set(m, [m.stencilWrite, m.stencilFunc, m.stencilRef]); m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = func; };
  function paint(q) { // q: the room beyond, or nothing
    for (const [m, was] of touched) [m.stencilWrite, m.stencilFunc, m.stencilRef] = was; touched.clear(); painted = q; if (!q) return; const mine = new Set(); every(here(), (m) => mine.add(m)); for (const m of water(here())) only(m, THREE.NotEqualStencilFunc); every(q, (m) => { if (!mine.has(m)) only(m, THREE.EqualStencilFunc); });
  }
  const put = (p, x, y, z) => { p.group.position.set(x, y, z); p.away.value.copy(p.group.position); };
  function settle() { // after anything has changed: the door, or the room you are in
    if (!both()) return; const { bar, office } = places, r = here(), q = next(), inBar = r === bar || r === office || bar.group.visible;
    if (over2 && over2 !== q) { if (over2 !== r) { over2.group.visible = false; put(over2, 0, 0, 0); } over2 = null; }
    if (q) { const k = r === bar ? 1 : -1; put(r, 0, 0, 0); put(q, TO.x * k, 0, TO.z * k); q.group.visible = q.sea.visible = r.sea.visible = true; over2 = q; }
    leaf.visible = inBar; if (inBar) { bar0(); leaf.position.set(v.x + DOOR.hinge[0], v.y, v.z + DOOR.hinge[1]); leaf.rotation.y = open * DOOR.open; }
    bar.pieces.leaf.rotation.y = open * DOOR.open; bar.pieces.back.rotation.y = (open - 1) * DOOR.open; bar.pieces.back.visible = open > 0; office.pieces.leaf.visible = !open; bar.blocks.includes(BLOCK) !== (open === 1) && toggle(bar.blocks, BLOCK); bar.solids.includes(SOLID) !== (open === 1) && toggle(bar.solids, SOLID);
    reach.constant = q === office ? PLANE : 1e4; mask.visible = !!q; if (q) { bar0(); mask.position.set(v.x + DOOR.x, v.y, v.z + PLANE - (r === bar ? .5 : 0)); way.position.set(v.x + DOOR.x, v.y + DOOR.head / 2, v.z + PLANE); way.updateMatrixWorld(true); }
    const u = glass.material.uniforms; u.k.value = 1 - Math.min(1, open / CLEAR); if (inBar) u.home.value.copy(bar0()); if (painted !== q) paint(q); blend(r === office && moving ? open : null);
    bar.group.updateMatrixWorld(true); office.group.updateMatrixWorld(true); leaf.updateMatrixWorld(true); mask.updateMatrixWorld(true);
  }
  const reach = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4); // the sun rays outside the office go all the way round it, and so through the bar
  const BLOCK = [4.55, 0, -4.03, 4.84, 2.12, -3.09], SOLID = [4.62, -4.03, 4.84, -3.09], toggle = (list, x) => { const i = list.indexOf(x); if (i < 0) list.push(x); else list.splice(i, 1); };
  // Seen from the office, the door has the office's light on it shut and the bar's light standing open. While it swings, its light goes from the one to the other. The two are the same shape, corner for corner
  function blend(k) {
    const { bar, office } = places; if (k === null) { for (const { g, own } of mixing) g.setAttribute('color', own); mixing.length = 0; return; }
    if (!mixing.length) for (const m of bar.pieces.back.children) { const from = office.pieces.leaf.children.find((o) => o.name.split(':')[1] === m.name.split(':')[1]); if (!from) continue; const g = m.geometry, own = g.attributes.color; mixing.push({ g, own, a: from.geometry.attributes.color.array, b: own.array, c: new THREE.BufferAttribute(new Uint16Array(own.array.length), 3, true) }); g.setAttribute('color', mixing.at(-1).c); }
    const t = smooth(Math.min(1, k * 1.4)); for (const { a, b, c } of mixing) { for (let i = 0; i < b.length; i++) c.array[i] = a[i] + (b[i] - a[i]) * t; c.needsUpdate = true; }
  }
  function fit(p) { // a room has just been put together
    if (!PAIR[p.name]) return; p.hits.push(hit); if (p.name === 'bar') p.pieces.back.visible = false; else p.sea.traverse((o) => { if (o.name === 'sea beams') o.material.clippingPlanes = [reach]; }); const u = glass.material.uniforms, n = p.name === 'office' ? 'front' : 'back', { min, max, eye } = p.def.shine; u[`${n}Min`].value.set(...min); u[`${n}Max`].value.set(...max); u[`${n}Eye`].value.set(...eye); if (both()) settle();
  }
  glass.onBeforeRender = () => { const u = glass.material.uniforms; u.front.value = places.office.env; u.back.value = places.bar.env; };

  // ---- opening and shutting it
  function set(k) { const was = open; open = k; settle(); if (was && !k) closed(); }
  async function swing(to, news = true) {
    if (!both() || goal === to && (moving || open === to)) return; const mine = ++at, seen = here().name in PAIR || places.bar.group.visible; goal = to; if (news) told(!!to); if (!seen) { moving = false; set(to); return; }
    if (inTheWay()) { moving = true; await blink(stepAside); if (mine !== at) return; } moving = true; const from = open, ms = still() ? 60 : DOOR.ms * Math.abs(to - from); sound(to ? 'open' : 'shut', .5, Math.max(.3, ms / 1000)); if (to) say('The door swings open, and stays open until you press it.');
    await over(ms, (t) => { if (mine === at) set(from + (to - from) * smooth(t)); }); if (mine === at) { moving = false; settle(); }
  }
  function inTheWay() { const p = inBar(); if (!p) return false; return (Math.abs(p.x - DOOR.x) < .6 && Math.abs(p.z - PLANE) < .42) || (p.z > PLANE && p.x < 5 && Math.hypot(p.x - DOOR.hinge[0], p.z - DOOR.hinge[1]) < REACH); } // you are standing in the doorway, or where the door swings
  function stepAside() { const r = here(), [x, z] = r.name === 'bar' ? r.spots.office : [0, 1.62]; goTo(x, z); }
  const inBar = () => { const r = here().name; if (!PAIR[r]) return null; const p = head(new THREE.Vector3()); return r === 'bar' ? p : p.add(TO); }; // your head, measured in the bar

  // ---- going through
  function cross() {
    const from = here(), to = next(); if (!to) return; const by = new THREE.Vector3(...(from.name === 'bar' ? DOOR.to : DOOR.to.map((n) => -n))); moved(from, to, by); settle();
  }
  const passable = () => open > .6 && !!next();
  return {
    fit, settle, set, swing, cross, way, leaf, mask, press: () => swing(goal ? 0 : 1), get open() { return open; }, get goal() { return goal; }, get moving() { return moving; }, get next() { return next(); }, get passable() { return passable(); },
    by: () => { const n = next(); return n ? n.group.position : null; }, // where the next room stands, from here
    threshold(x, z) { if (!passable()) return false; const b = here().name === 'bar' ? [x, z] : [x + TO.x, z + TO.z]; return Math.abs(b[0] - DOOR.x) < .2 && b[1] > -4.5 && b[1] < -3.6; }, // the way through on foot
    tick() { if (!passable()) return; const p = inBar(); if (Math.abs(p.x - DOOR.x) > DOOR.hw + .1) return; const past = (p.z - PLANE) * (here().name === 'bar' ? -1 : 1); if (past > .015 && past < 1.2) cross(); },
    // where a line from a to b goes through the doorway: how far along, or nothing
    between(a, b) { if (!passable()) return null; const o = here().name === 'bar' ? 0 : -TO.z, X = here().name === 'bar' ? DOOR.x : 0, z = PLANE + o, t = (z - a.z) / (b.z - a.z); if (!(t >= 0 && t <= 1) || (b.z - a.z) * (o ? 1 : -1) <= 0) return null; const x = a.x + (b.x - a.x) * t - X, y = a.y + (b.y - a.y) * t; return y > -.02 && Math.abs(x) < (y <= s ? DOOR.hw : Math.sqrt(Math.max(0, DOOR.hw ** 2 - (y - s) ** 2))) ? t : null; },
    far: (eye) => 1 + THREE.MathUtils.clamp((v.setFromMatrixPosition(way.matrixWorld).distanceTo(eye) - 1.5) / 4, 0, 1), // how much simpler the next room may be, for how small the doorway looks from here. At the door it is as it is once you are in it
    step() { const [x, z] = here().name === 'bar' ? [0, 1.5] : [DOOR.x - .1, -3.1], q = next().group.position; return new THREE.Vector3(x + q.x, 0, z + q.z); }, // the first good spot beyond it
  };
}
