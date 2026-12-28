import * as THREE from 'three';
import { onStand, STAND } from '../places/shellkit.js';
import { PATIO } from '../places/patio.js';
import { LODGE } from '../places/lodge.js';
import { city } from './city.js';
import { mountains } from './mountains.js';
import { TEA } from '../places/garden.js';
import { rain } from './rain.js';
import { castle } from './castle.js'; import { heard } from './heard.js';
import { setTime, blendTime } from './sky.js';
import { bottle, tags, BOTTLES } from './bottles.js';
import { tune } from '../sounds.js'; import { FIRST } from '../moods.js';

// The Mind Palace: the hidden room behind the office's clock, and the spaces its bottles hold. The empty room and each space are places like any other (src/places),
// all standing on the same spot. Put a bottle on the brass stage and a bubble grows out of it: inside the bubble you see the space, outside it still the empty room.
// Here: the bubble, the bottles, everything out of doors that isn't baked, and keeping the four of them in the same light.
const V = (...a) => new THREE.Vector3(...a), ease = (t) => t * t * (3 - 2 * t), KEYS = ['whiskey', 'sunrays', 'late', 'last', 'blue'];
const SPACES = { patio: { bottle: 'city', far: city, fire: PATIO.fire, k: 1 }, lodge: { bottle: 'mountain', far: mountains, fire: LODGE.fire, k: 1.15 }, garden: { bottle: 'garden', far: rain, fire: TEA.fire, k: .62 }, tower: { bottle: 'castle', far: castle } }; // far: the view, which is not baked
export const HIDDEN = ['shell', ...Object.keys(SPACES)], spaceIn = (kind) => Object.keys(SPACES).find((k) => SPACES[k].bottle === kind);
const STAGE = V(...onStand([STAND.stage[0], STAND.stage[1] + .14, STAND.stage[2]])), WHOLE = 6.9, bub = { o: { value: STAGE }, r: { value: 0 }, t: { value: 0 } }; // WHOLE: how wide the bubble is once nothing of the empty room is left
const FRONT = `uniform vec3 bubO; uniform float bubR, bubT; varying vec3 vBub;
float front(vec3 p) { vec3 d = p - bubO; float l = length(d); vec3 n = d / max(l, .001); return l - bubR + .045 * sin(n.x * 7. + bubT * 2.6) * sin(n.y * 9. - bubT * 2.1) + .03 * sin(n.z * 11. + bubT * 3.1); }
vec3 film(vec3 p) { vec3 n = normalize(p - bubO); return .55 + .45 * cos(6.28318 * (n.y * 1.1 + n.x * .7 + bubT * .12 + vec3(0., .33, .67))); }`;
// Changes everything in a group that is drawn, in a way that can be switched on and off. It costs a little on every pixel, so it is only on while it is needed.
// The bubble's place and size go in whether it is on or off: when a change comes back on, three uses the shader it made before, with the values of whichever was made last.
// One material can have two of these, the bubble's and the doorway's, so the key asks the one underneath each time. (three's own answer is the text of onBeforeCompile, which is about to be another, so that is asked once.)
function change(group, name, edit) {
  const all = new Set(), c = { on: false }; group.traverse((o) => { if (!o.material) return; for (let q = o; q; q = q.parent) if (q.userData.whole) return; else if (q === group) break; all.add(o.material); });
  for (const m of all) { const was = m.onBeforeCompile, k = m.customProgramCacheKey, first = k.call(m), key = Object.hasOwn(m, 'customProgramCacheKey') ? () => k.call(m) : () => first; m.customProgramCacheKey = () => `${key()}${c.on ? `|${name}` : ''}`; m.onBeforeCompile = function (sh, r) { was?.call(this, sh, r); Object.assign(sh.uniforms, { bubO: bub.o, bubR: bub.r, bubT: bub.t }); if (c.on && sh.vertexShader.includes('void main() {')) edit(sh); }; }
  return (on) => { if (c.on === on) return; c.on = on; for (const m of all) m.needsUpdate = true; };
}
// Cuts a place off at the bubble's skin
const clip = (group, side) => change(group, `bubble ${side}`, (sh) => {
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vBub;\nvoid main() {\n  vBub = (modelMatrix * vec4(position, 1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${FRONT}\nvoid main() {\n  float bub = front(vBub); ${side === 'in' ? 'if (bub > 0. && length(vBub.xz) < 3.3 && vBub.y < 3.8) discard;' : 'if (bub < 0.) discard;'}`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb += film(vBub) * (exp(-abs(bub) * 26.) * .55 + exp(-abs(bub) * 6.) * .1) * step(.01, bubR) * step(bubR, 6.9);');
});
// The room stands where the office has its reef. So while the clock is open, the room is drawn only where you look through the doorway, and the reef only where you don't.
const doorway = ({ p, ry, size: [w, h] }, group, within) => change(group, `door ${within}`, (sh) => {
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vDoor;\nvoid main() {').replace(/}\s*$/, '  vDoor = (inverse(projectionMatrix * viewMatrix) * gl_Position).xyz;\n}');
  const c = Math.cos(ry), s = Math.sin(ry), f = (v) => v.toFixed(4); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vDoor;\nvoid main() {\n  { vec3 c = vec3(${f(p[0])}, 0., ${f(p[2])}), n = vec3(${f(s)}, 0., ${f(c)}), d = vDoor - cameraPosition; float from = dot(cameraPosition - c, n), t = -from / dot(d, n); vec3 at = cameraPosition + d * t - c; bool through = from < 0. || (t > 0. && t < 1. && abs(dot(at, vec3(${f(c)}, 0., ${f(-s)}))) < ${f(w / 2)} && at.y < ${f(h)}); if (${within ? '!' : ''}through) discard; }`);
});
// Mother-of-pearl: the walls of the empty room turn faintly pink and green as you move
function pearl(group) { group.traverse((o) => { if (o.name !== 'pearl') return; const m = o.material, was = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.customProgramCacheKey = () => `${key}|pearl`; m.onBeforeCompile = function (sh, r) { was?.call(this, sh, r); sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vPn, vPp;\nvoid main() {\n  vPn = mat3(modelMatrix) * normal; vPp = (modelMatrix * vec4(position, 1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vPn, vPp;\nvoid main() {').replace('#include <opaque_fragment>', '{ float k = abs(dot(normalize(vPn), normalize(cameraPosition - vPp))); vec3 s = cos(6.28318 * (k * 1.25 + vPp.y * .16 + vec3(0., .36, .68))); outgoingLight *= 1. + .075 * s; }\n#include <opaque_fragment>'); }; }); }

// ---- fire, and the hot tub's steam and bubbles
const FACING = 'vec3 f = normalize(vec3(cameraPosition.x - c.x, 0., cameraPosition.z - c.z)), r = vec3(f.z, 0., -f.x);', GLOW = { transparent: true, depthWrite: false }, ADD = { ...GLOW, blending: THREE.AdditiveBlending };
const fire = new THREE.ShaderMaterial({ uniforms: { t: bub.t, k: { value: 1 } }, ...ADD, side: THREE.DoubleSide, vertexShader: `varying vec2 vUv; void main() { vUv = uv; vec4 c = modelMatrix * vec4(0., 0., 0., 1.); ${FACING} float s = length(modelMatrix[1].xyz); gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + s * (r * position.x + vec3(0., position.y, 0.)), 1.); }`,
  fragmentShader: `uniform float t, k; varying vec2 vUv; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
void main() { vec2 q = vec2(vUv.x * 2. - 1., vUv.y); float y = q.y, m = n(vec2(q.x * 2.6, y * 3. - t * 1.9)) * .65 + n(vec2(q.x * 6., y * 6. - t * 3.1)) * .35; q.x += (m - .5) * .7 * y; float tongues = .45 + .3 * sin(vUv.x * 16. + sin(t * 1.3) * 1.5) * .5; float a = smoothstep(0., .3, (1. - abs(q.x) * 1.35) * (1.15 - y / (tongues + .38 * m)) * .9 - .12) * smoothstep(0., .06, y) * smoothstep(1., .7, abs(vUv.x * 2. - 1.)) * smoothstep(1., .75, y); vec3 c = mix(vec3(1., .3, .05), vec3(1., .82, .4), smoothstep(.2, 1., a * (1.15 - y))); gl_FragColor = vec4(c * a * k * 1.25, 1.);\n#include <colorspace_fragment>\n}` });
const mist = new THREE.ShaderMaterial({ uniforms: { t: bub.t, k: { value: new THREE.Color(.5, .5, .5) } }, ...GLOW, vertexShader: `uniform float t; varying vec2 vUv; varying float vA, vI; void main() { float i = float(gl_InstanceID), u = fract(t * .11 + i * .1429), a = i * 2.4; vUv = uv; vI = i; vA = smoothstep(0., .2, u) * smoothstep(1., .35, u); vec3 c = (modelMatrix * vec4(cos(a) * .42 + sin(t * .4 + i) * .1, u, sin(a) * .42, 1.)).xyz; ${FACING} float s = (.6 + u * .8) * length(modelMatrix[1].xyz); gl_Position = projectionMatrix * viewMatrix * vec4(c + r * position.x * s + vec3(0., position.y * s, 0.), 1.); }`,
  fragmentShader: 'uniform vec3 k; uniform float t; varying vec2 vUv; varying float vA, vI; void main() { vec2 q = vUv * 2. - 1.; q += .16 * vec2(sin(q.y * 5. + t + vI), cos(q.x * 4. - t * .7 + vI * 2.)); float d = length(q); gl_FragColor = vec4(k, vA * .17 * exp(-d * d * 3.4) * smoothstep(1.1, .6, d));\n#include <colorspace_fragment>\n}' });
const bubbles = new THREE.ShaderMaterial({ uniforms: { t: bub.t, k: { value: 1 } }, ...ADD, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float t, k; varying vec3 vP; void main() { vec2 p = vP.xz * 13.; float s = 0.; for (int i = 0; i < 3; i++) { float f = float(i); p += .7 * vec2(sin(p.y * 1.3 + t * (.7 + f * .2) + f), cos(p.x * 1.2 - t * (.6 + f * .15))); s += abs(sin(p.x) + cos(p.y)); } float w = pow(clamp(1. - s / 4.2, 0., 1.), 2.6); vec2 g = vP.xz * 30., id = floor(g); float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5), life = fract(t * (.35 + h * .5) + h * 7.); float rr = length(fract(g) - .5 + .22 * vec2(sin(h * 40.), cos(h * 60.))), bub = smoothstep(.55, .1, length(vP.xz)) * step(.62, h) * smoothstep(.05 + .2 * life, .02 + .2 * life - .04, rr) * (1. - life); gl_FragColor = vec4(vec3(.75, 1., .95) * (w * .34 + bub * .3) * k, 1.);\n#include <colorspace_fragment>\n}' });
// how each lighting falls on what isn't baked
const WET = [0x3b5a66, 0x6fc9c2, 0x1f6b58, 0x0a1518, 0x162a66].map((c) => new THREE.Color(c)), GLASS = [.95, 1.05, .55, .36, .55], STEAM = [[.75, .6, .62], [.95, .97, 1], [.22, .42, .38], [.16, .17, .22], [.26, .34, .62]], TUB = [.6, .8, .4, .22, .4], FLAME = [1, .45, 1, 1, 1];

// over: runs something bit by bit inside the frame loop. loose(place): the glasses and such that somebody left in a place.
export function hiddenRoom({ scene, renderer, camera, places, images, over, calm, loose }) {
  let here = null, mood = KEYS.indexOf(FIRST), now = 'patio', moving = false, stirred = 0, doors = null; const mix = (a, b, t) => a + (b - a) * t, cuts = {}, own = {}, files = {}, warmed = {};
  const hold = new THREE.Group(), skin = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({ uniforms: { bubO: bub.o, bubR: bub.r, bubT: bub.t }, ...ADD, side: THREE.DoubleSide, vertexShader: 'varying vec3 vBub; uniform vec3 bubO; uniform float bubR; void main() { vBub = bubO + normalize(position) * bubR; gl_Position = projectionMatrix * viewMatrix * vec4(vBub, 1.); }', fragmentShader: `${FRONT}\nvoid main() { if (length(vBub.xz) > 2.95 || vBub.y > 3.6 || vBub.y < .01) discard; float f = 1. - abs(dot(normalize(vBub - bubO), normalize(cameraPosition - vBub))); gl_FragColor = vec4(film(vBub) * (.018 + .3 * f * f * f) * smoothstep(6.5, 4.5, bubR), 1.); }` }));
  skin.frustumCulled = false; skin.renderOrder = 8; skin.visible = hold.visible = false; scene.add(hold, skin); // hold: the bottles on their stand, which stay put whichever space you are in
  // ---- the bottles, with a tag in front of each
  const kinds = Object.keys(BOTTLES), stage = V(...onStand(STAND.stage)), home = (k) => V(...onStand(STAND.rest[kinds.indexOf(k)])), bottles = {}; for (const k of kinds) { const m = bottles[k] = bottle(k); m.position.copy(home(k)); m.rotation.y = STAND.ry; hold.add(m); m.near = 0; m.userData.grab.userData.space = spaceIn(k); }
  const names = tags(kinds.map((k) => BOTTLES[k])); names.position.set(...onStand([0, 0, 0])); names.rotation.y = STAND.ry; hold.add(names); const grabs = kinds.map((k) => bottles[k].userData.grab);

  const world = (name) => SPACES[name] && places[name]?.world;
  function paint(a, b, t) { // a and b: two lightings. t: how far from the one to the other
    const w = world(now); if (w) { blendTime(KEYS[a], KEYS[b], t, SPACES[now].bottle); w.far.which?.(KEYS[a], KEYS[b], t); }
    const k = mix(GLASS[a], GLASS[b], t); for (const m of Object.values(bottles)) m.userData.tone(k); names.material.color.setScalar(Math.min(1, k * 1.05)); mist.uniforms.k.value.setRGB(...STEAM[a].map((v, i) => mix(v, STEAM[b][i], t))); bubbles.uniforms.k.value = mix(TUB[a], TUB[b], t); fire.uniforms.k.value = mix(FLAME[a], FLAME[b], t); if (here) scene.background.lerpColors(WET[a], WET[b], t);
  }
  const at = (name) => { now = name; paint(mood, mood, 1); };
  function show() { // what is on show, going by how big the bubble is
    const r = bub.r.value, inn = r > .01, part = inn && r < WHOLE; for (const k of Object.keys(SPACES)) { const p = places[k]; if (!p) continue; p.group.visible = !!here && inn && k === now; for (const m of p.world.extras) m.visible = !part || r > m.position.distanceTo(STAGE); if (k === now) for (const g of loose(p)) g.visible = !part || r > g.position.distanceTo(STAGE); }
    if (here && places.shell) places.shell.group.visible = !inn || part; skin.visible = part; hold.visible = !!here || !!places.shell?.group.visible; for (const [k, cut] of Object.entries(cuts)) if (k === 'shell' || k === now) cut(part || !!warmed[k]?.now);
  }
  // Puts one place in the light of the others, which can take a moment: it looks round for its reflections by itself.
  function match(name) {
    const p = places[name]; if (!p?.setMood || p.mood === mood || !files[name].has(mood)) return; const r = bub.r.value, was = now, on = HIDDEN.map((k) => places[k]?.group.visible); bub.r.value = 0; skin.visible = hold.visible = false; for (const k of HIDDEN) if (places[k]) places[k].group.visible = k === name; if (SPACES[name]) { for (const m of p.world.extras) m.visible = false; at(name); }
    own[name](mood)(1); bub.r.value = r; HIDDEN.forEach((k, i) => { if (places[k]) places[k].group.visible = on[i]; }); at(was); show();
  }
  const settle = () => { for (const k of kinds) bottles[k].position.copy(here && here !== 'shell' && SPACES[here].bottle === k ? stage : home(k)); };
  const hop = (m, b, lift = .22) => { const a = m.position.clone(); return (t) => { const e = ease(t); m.position.lerpVectors(a, b, e); m.position.y += Math.sin(e * Math.PI) * lift; }; };

  const me = {
    get here() { return here; }, get moving() { return moving; }, get r() { return bub.r.value; }, get mood() { return mood; }, bottles, hold, match,
    has: (name) => HIDDEN.includes(name), ready: (name) => HIDDEN.includes(name) && !!places[name],
    // While a place is being put together: what is out of doors goes in before it takes its look round, and the rest after.
    fit(p) {
      const s = SPACES[p.name]; if (!s) return; const far = s.far(), extras = []; far.group.userData.whole = true; far.points(Math.min(devicePixelRatio, 2)); p.group.add(far.group); p.world = { far, extras };
      const put = (m, x, y, z, order) => { m.position.set(x, y, z); m.userData.whole = true; m.renderOrder = order; m.frustumCulled = m.visible = false; p.group.add(m); extras.push(m); return m; };
      if (s.fire) put(new THREE.Mesh(new THREE.PlaneGeometry(.62, .8).translate(0, .3, 0), fire), s.fire[0], s.fire[1] - .05, s.fire[2], 6).scale.setScalar(s.k);
      if (p.name === 'lodge') { const [x, y, z] = LODGE.tub; put(new THREE.Mesh(new THREE.CircleGeometry(.82, 40).rotateX(-Math.PI / 2), bubbles), x, y + .006, z, 5); put(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mist, 7), x, y, z, 7); }
      if (p.name === 'garden') put(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mist, 7), TEA.kettle[0] + .1, TEA.kettle[1] - .1, TEA.kettle[2], 7).scale.setScalar(.34);
      const was = now, light = mood; mood = p.mood; at(p.name); mood = light; now = was;
    },
    finish(p) {
      if (p.name === 'shell') { pearl(p.group); for (const m of Object.values(bottles)) m.userData.shine(p.env); } cuts[p.name] = clip(p.group, p.name === 'shell' ? 'out' : 'in'); p.hits.push(...grabs); own[p.name] = p.setMood; const has = p.hasLight, get = p.fetchLight; files[p.name] = { has, get }; p.hasLight = (i = p.mood) => Object.values(files).every((l) => l.has(i)); p.fetchLight = async (i = p.mood) => (await Promise.all(Object.values(files).map((l) => l.get(i)))).every(Boolean); // the four go together
      p.setMood = (i) => { const a = mood, f = own[p.name](i); return (t) => { paint(a, i, t); if (t === 1) { mood = i; hold.visible = false; f(t); for (const k of HIDDEN) places[k]?.tidy(mood); show(); } else f(t); }; }; // the sky turns with the dial, and the other spaces catch up when their bottle is opened
      match(p.name);
    },
    // You have come in, or gone to another room: at once, while it is dark.
    enter(name) { here = HIDDEN.includes(name) ? name : null; moving = false; bub.r.value = here && here !== 'shell' ? 7 : 0; settle(); if (here) { match(here); if (here !== 'shell') now = here; at(now); } else match('shell'); hold.position.set(0, 0, 0); hold.rotation.y = 0; hold.updateMatrixWorld(true); show(); if (here) me.warm(); },
    door(office, on) { if (on && !doors) { const { way } = office.def.secret; doors = [doorway(way, places.shell.group, true), doorway(way, hold, true), doorway(way, office.sea, false)]; } if (!doors || doors.on === on) return; doors.on = on; for (const f of doors) f(on); if (on) for (const g of [places.shell.group, hold]) renderer.compile(g, camera, scene); }, // the clock is about to open, or has shut
    peek(shell) { hold.visible = shell.group.visible; hold.position.copy(shell.group.position); hold.rotation.y = shell.group.rotation.y; hold.updateMatrixWorld(true); }, // seen from the office, through the open clock
    // Gets the graphics ready for the bubble ahead of time, so nothing stutters when it grows.
    async warm() { for (const k of HIDDEN) { const p = places[k]; if (!p || warmed[k]) continue; const w = warmed[k] = { now: k !== 'shell' }; if (k === 'shell') { cuts.shell(true); renderer.compile(p.group, camera, scene); cuts.shell(false); continue; } try { cuts[k](true); await renderer.compileAsync(p.group, camera, scene); w.now = false; cuts[k](false); await renderer.compileAsync(p.group, camera, scene); } catch { w.now = false; } } },
    // Opens the bottle of one space, or puts back the one that is open: swap(name) is called each time you are somewhere else.
    async go(name, swap) {
      moving = true; const fast = calm.matches;
      if (here !== 'shell') { match('shell'); const m = bottles[SPACES[here].bottle], from = here, secs = name === 'shell' ? 3400 : 2100; tune('lower', .4, secs / 1300); here = 'shell'; await over(fast ? 60 : secs, (t) => { const u = 1 - t; bub.r.value = t === 1 ? 0 : 6.88 * (.35 * u + .65 * u * u); show(); }); swap('shell', from); const back = hop(m, home(SPACES[from].bottle)); await over(fast ? 60 : 800, back); }
      if (name !== 'shell') { match(name); now = name; at(name); const m = bottles[SPACES[name].bottle]; tune('pull', .5); await over(fast ? 60 : 1000, hop(m, stage)); tune('turn', .4, 2.2); let rung = false; await over(fast ? 60 : 4400, (t) => { if (t > .52 && !rung) { rung = true; tune('open', .5); } bub.r.value = Math.max(.02, 6.95 * (.35 * t + .65 * t * t)); show(); }); here = name; bub.r.value = 7; show(); swap(name, 'shell'); }
      moving = false; show();
    },
    point(m) { if (m) m.parent.near = 1; }, // a bottle being pointed at grows a little
    tick(dt, secs) {
      heard(bub.r.value > 3 ? now : null, KEYS[mood], bub.t.value, calm.matches);
      if (!hold.visible) return; if (!calm.matches) stirred = secs; bub.t.value = calm.matches && !moving ? stirred : secs; for (const k of kinds) { const m = bottles[k]; m.near = Math.max(0, m.near - dt * 5); m.scale.setScalar(1 + .07 * ease(Math.min(1, m.near))); }
      const w = here && bub.r.value > .01 && world(now); if (!w) return; for (const f of w.far.tick) f(bub.t.value); if (moving && !calm.matches) for (const f of places[now].tick) f(secs);
    },
  };
  return me;
}
