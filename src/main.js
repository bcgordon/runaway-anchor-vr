import * as THREE from 'three';
import '@fontsource/diplomata-sc/latin-400.css'; import '@fontsource/special-elite/latin-400.css';
import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-400-italic.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-700-italic.css'; import '@fontsource/lato/latin-900.css';
import './style.css';
import sealUrl from './seal.png?inline'; import oymUrl from './oym.png?inline'; // inlined, so the page can paint with it wherever it is hosted
import { buildPlace, openLights } from './place.js';
import { SPOT, BAR } from './room.js';
import { card as makeCard } from './paint.js';
import { makeDrink } from './drink.js';
import { wall as makeWall } from './wall.js';
import { music as makeMusic } from './music.js';
import { records as makeRecords } from './records.js';
import { PLAYER } from './layout.js';

const portraitUrl = Object.values(import.meta.glob('./portrait.svg', { query: '?inline', import: 'default', eager: true }))[0]; // the picture by the office door. Without the file, a view of the sea hangs there
const $ = (id) => document.getElementById(id);
const say = (t) => { $('status').textContent = t; };

const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); $('view').append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1c110b);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .05, 180), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const EYE = 1.62, SIT = 1.32; let eye = EYE, yaw = 0, pitch = -.03;

let images, room = null, bar, card, drink = null, held = null, sheet = null, wall = null, music = null, records = null; // room: the place you are in. sheet: the little menu being read, if any
const places = {}, ray = new THREE.Raycaster();
const solid = () => new THREE.MeshBasicMaterial({ visible: false });

const mark = new THREE.Mesh(new THREE.RingGeometry(.17, .22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: .9 })); mark.visible = false; scene.add(mark);
const glowRow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: .32, depthWrite: false })); glowRow.visible = false;
const frameLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffd98a })); frameLines.visible = false; scene.add(frameLines);
const dark = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x07161d, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); dark.renderOrder = 99; dark.visible = false; camera.add(dark);

// ---- where you can stand
const R = .2;
export function canStand(x, z) { return room.ground(x, z) !== null && !room.solids.some(([a, b, c, d]) => x > a - R && x < c + R && z > b - R && z < d + R); }
function nearest(x, z) { // the closest free bit of floor, for getting up out of a seat
  for (let r = .1; r < 1.6; r += .1) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (canStand(...p)) return p; } return null;
}
const head = new THREE.Vector3(), dir = new THREE.Vector3();
function goTo(x, z, face, foot = room.ground(x, z) ?? 0) { // puts your head over x,z, wherever you are in your real room
  if (renderer.xr.isPresenting) {
    if (face !== undefined) turn(face - headYaw());
    camera.getWorldPosition(head); rig.position.x += x - head.x; rig.position.z += z - head.z; rig.position.y = foot; rig.updateMatrixWorld(true);
  } else { rig.position.set(x, foot, z); if (face !== undefined) yaw = face; }
}
function headYaw() { camera.getWorldDirection(dir); return Math.atan2(-dir.x, -dir.z); }
function turn(a) { camera.getWorldPosition(head); const v = rig.position.clone().sub(head).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); rig.position.set(head.x + v.x, rig.position.y, head.z + v.z); rig.rotation.y += a; rig.updateMatrixWorld(true); }
function glide(fx, fz, dist) { // fx: right, fz: forward
  if (!fx && !fz) return; eye = EYE; const a = renderer.xr.isPresenting ? headYaw() : yaw, s = Math.sin(a), c = Math.cos(a), dx = (fx * c - fz * s) * dist, dz = (-fx * s - fz * c) * dist; camera.getWorldPosition(head); if (!canStand(head.x, head.z)) { const p = nearest(head.x, head.z); if (p) goTo(...p); return; }
  if (canStand(head.x + dx, head.z)) rig.position.x += dx, head.x += dx; if (canStand(head.x, head.z + dz)) rig.position.z += dz, head.z += dz; rig.position.y = room.ground(head.x, head.z) ?? rig.position.y;
}

// ---- pointing
function find(rc) {
  const h = rc.intersectObjects(room.hits, false)[0]; if (!h) return null; const u = h.object.userData, out = { kind: u.kind, h, u };
  if (u.kind === 'menu' || u.kind === 'panel') { const t = 1 - h.uv.y; out.row = u.rows.find((r) => t >= r.top && t <= r.bottom && h.uv.x >= (r.left || 0) && h.uv.x <= (r.right || 1)); if (!out.row) out.kind = null; }
  if (u.kind === 'floor' && !canStand(h.point.x, h.point.z)) out.kind = 'blocked';
  if (busy) out.kind = null;
  return out;
}
function show(list) { // highlight whatever is being pointed at
  mark.visible = glowRow.visible = frameLines.visible = false; if (room === places.pit) records?.point(list.find((f) => f?.kind === 'record')?.u.spot);
  for (const f of list) {
    if (f?.kind === 'floor') { mark.visible = true; mark.position.copy(f.h.point).y = room.ground(f.h.point.x, f.h.point.z) + .03; }
    if (f?.kind === 'stool') { mark.visible = true; mark.position.set(f.u.stool.x, f.u.stool.y + .02, f.u.stool.z); }
    if (f?.kind === 'door') { frameLines.visible = true; frameLines.position.copy(f.h.object.position); frameLines.scale.copy(f.u.size); }
    if (f?.kind === 'dial') { mark.visible = true; mark.position.copy(f.h.point).y += .01; }
    if ((f?.kind === 'menu' || f?.kind === 'panel') && !f.row.plain) { const [w, h] = f.u.size, { top, bottom, left = .04, right = .96 } = f.row; f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = f.h.object.material.depthTest; glowRow.scale.set(w * (right - left), (bottom - top) * h, 1); glowRow.position.set(((left + right) / 2 - .5) * w, (.5 - (top + bottom) / 2) * h, f.h.object === sheet ? .0006 : .004); }
    if (f?.kind === 'sheet') { const [w, h] = f.u.size; f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = true; glowRow.scale.set(w, h, 1); glowRow.position.set(0, 0, .002); }
  }
}
export function act(f, hand) {
  if (riding) { riding.skip = true; return; } if (busy) return;
  if (sheet && !held && f?.h.object !== sheet) { putBack(); return; } if (!f) return;
  if (f.kind === 'sheet') pickUp(f.h.object, hand);
  if (f.kind === 'door') openDoor(f.u.door, f.h.object);
  if (f.kind === 'panel') f.row.go();
  if (f.kind === 'flip') f.u.crate.flip(f.u.d);
  if (f.kind === 'record' && records.take(f.u.spot, hand)) held = hand;
  if (f.kind === 'post') { eye = EYE; const [x, , z] = PLAYER.p; goTo(x, z - .56, Math.PI); pitch = -.42; say('Behind the bar. Pick some music.'); }
  if (f.kind === 'dial') light(room.moodAt(f.h.uv));
  if (f.kind === 'menu') { const at = f.u.drink, reading = f.h.object === sheet && !held; if (reading) putBack(); serve(f.row.drink, at ? new THREE.Vector3(...at) : SPOT, f.u.ry); if (reading) lookAtDrink(); }
  if (f.kind === 'floor') { eye = EYE; goTo(f.h.point.x, f.h.point.z); }
  if (f.kind === 'stool') { const s = f.u.stool; eye = s.eye; goTo(s.x + Math.sin(s.face) * .06, s.z + Math.cos(s.face) * .06, s.face, s.foot || 0); pitch = s.look ?? -.1; }
  if (f.kind === 'drink') { if (hand) { held = hand; hand.attach(drink); drink.position.set(0, -.07, -.05); drink.rotation.set(0, 0, 0); } else lookAtDrink(); }
}
// A little menu: in a headset it stays in your hand while you hold the trigger. On a screen it comes up close until you click away.
function pickUp(m, hand) {
  if (sheet) putBack(); sheet = m; m.userData.kind = 'menu';
  if (hand) { held = hand; hand.add(m); m.position.set(0, .1, -.13); m.rotation.set(-.55, 0, 0); m.scale.setScalar(1.35); return; }
  const h = m.userData.size[1], w = m.userData.size[0], free = 1 - $('bar').offsetHeight / innerHeight, tall = 2 * Math.tan(camera.fov * Math.PI / 360), d = Math.max(h / (tall * free * .94), w / (tall * camera.aspect * .94)); camera.add(m); m.position.set(0, tall * d * (1 - free) / 2, -d); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.renderOrder = 50; m.material.depthTest = false; m.material.transparent = true; m.material.color.setScalar(1); say('The menu. Click a drink to order it, or click beside the menu to put it down.');
}
function putBack() { const m = sheet, { p, q } = m.userData.home; sheet = null; m.userData.kind = 'sheet'; m.removeFromParent(); bar.group.add(m); m.position.copy(p); m.quaternion.copy(q); m.scale.setScalar(1); m.renderOrder = 0; m.material.depthTest = true; m.material.transparent = false; m.material.color.setScalar(.86); glowRow.visible = false; }
function lookAtDrink() {
  if (drink.position.distanceTo(SPOT) > .8) { camera.getWorldPosition(head); const p = drink.position; yaw = Math.atan2(head.x - p.x, head.z - p.z); pitch = Math.atan2(p.y + .22 - head.y, Math.hypot(p.x - head.x, p.z - head.z)); return; }
  eye = SIT; goTo(SPOT.x - .02, -1.28, 0); pitch = -.12; }
function serve(d, at = SPOT, seat = 0) { // seat: which way the person ordering is from the table
  if (drink) { drink.removeFromParent(); bar.hits.splice(bar.hits.indexOf(drink.getObjectByName('grab')), 1); if (held && !sheet && !records?.carrying) held = null; }
  drink = makeDrink(d, bar.env); drink.position.copy(at); bar.group.add(drink); if (at === SPOT) card.mesh.position.set(.56, 1.36, -2.3); else card.mesh.position.set(at.x - Math.sin(seat) * .2, at.y + .33, at.z - Math.cos(seat) * .2); card.mesh.scale.setScalar(at === SPOT ? 1 : .55); const g = drink.getObjectByName('grab'); g.userData.kind = 'drink'; g.material.visible = false; g.visible = true; bar.hits.push(g); drink.userData.t = 0;
  card.draw(d); card.mesh.visible = true; say(`${d.name}. ${d.with}. ${d.notes}`);
}
function putDown(leaving = false) { // set it on whatever is underneath, or send it back to the bar
  if (sheet) { held = null; putBack(); return; }
  if (records?.carrying) { held = null; records.letGo(leaving === true); return; }
  const p = drink.getWorldPosition(new THREE.Vector3()); bar.group.attach(drink); drink.rotation.set(0, 0, 0); held = null;
  const under = bar.blocks.filter(([a, , c, d, h, f]) => h > .5 && h < 1.2 && p.x > a - .08 && p.x < d + .08 && p.z > c - .12 && p.z < f + .2 && p.y > h - .15).sort((a, b) => b[4] - a[4])[0];
  if (under) drink.position.set(p.x, under[4] > 1.06 && under[4] < 1.08 ? BAR.top : under[4] + .01, p.z); else drink.position.copy(SPOT);
}

// ---- going from place to place
let busy = false, riding = null; const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), smooth = (t) => t * t * (3 - 2 * t);
const jobs = new Set(), over = (ms, f) => new Promise((ok) => { jobs.add({ t: 0, ms, f, ok }); }); // runs f(0..1) over some time, inside the frame loop
const fade = (to) => { const from = dark.material.opacity; dark.visible = true; return over(calm.matches ? 60 : 380, (t) => { dark.material.opacity = from + (to - from) * t; if (t === 1 && !to) dark.visible = false; }); };
function openDoor(d, box) {
  if (d.hatch) { box.removeFromParent(); room.hits.splice(room.hits.indexOf(box), 1); const piece = room.pieces[d.hatch], open = room.def.parts[d.hatch].open; say('The bark swings open. There is an elevator inside the tree.'); over(calm.matches ? 60 : 1600, (t) => { piece.rotation.y = open * smooth(t); }); return; }
  travel(d.to, d.at, d.lift);
}
function light(i) { // change the lighting, in places that have a dial for it
  if (!room.setMood || i === room.mood || [...jobs].some((j) => j.dial)) return; const p = room, job = over(calm.matches ? 60 : 900, p.setMood(i)); [...jobs].at(-1).dial = true; say(`Lights: ${p.moodNames[i]}.`); $('lights').textContent = `Lights: ${p.moodNames[i]}`; return job;
}
function arrive(name, at) { // swap what is on show, while it is dark
  if (room) room.group.visible = false; room = places[name] || makePlace(name); room.group.visible = true; scene.background.set(name === 'ride' ? 0x124a5e : 0x07161d);
  const [x, z, face] = room.spots[at] || room.spots.start; eye = EYE; pitch = -.03; camera.position.y = renderer.xr.isPresenting ? camera.position.y : EYE; goTo(x, z, face); mark.visible = frameLines.visible = glowRow.visible = false; mouse = null;
  music?.move(name); if (name !== 'bar') wall?.away();
  $('lights').hidden = !room.setMood; if (room.setMood) $('lights').textContent = `Lights: ${room.moodNames[room.mood]}`;
  document.querySelectorAll('#places button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.to === name));
}
export async function travel(to, at = 'start', lift = false) {
  if (busy) return; busy = true; if (held) putDown(true); if (sheet) putBack();
  await fade(1); await wait(20);
  if (lift && !calm.matches) {
    const down = to !== 'island', sea = places.ride.pieces.sea; sea.position.y = down ? 0 : DROP; arrive('ride', 'start'); say(down ? 'Going down.' : 'Going up.'); riding = { skip: false }; fade(0);
    let leaving; await over(RIDE, (t) => { sea.position.y = DROP * (down ? smooth(t) : 1 - smooth(t)); if (t > .955 && !leaving) leaving = fade(1); }); if (dark.material.opacity < 1) await fade(1); riding = null;
  }
  arrive(to, at); say({ island: 'The island.', landing: 'The lobby. The bar is on one side and the listening room on the other.', bar: 'The Runaway Anchor.', pit: 'The Own Your Media Club listening room. Pick a record off the wall.', office: 'The office.' }[to]); await fade(0); busy = false;
}
const DROP = 22.4, RIDE = 21000;

// ---- headset: controllers or bare hands (a pinch counts as the trigger)
const hands = [0, 1].map((i) => {
  const c = renderer.xr.getController(i), line = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: .7 })), grip = new THREE.Mesh(new THREE.CapsuleGeometry(.013, .07, 4, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2b2624 })), dot = new THREE.Mesh(new THREE.SphereGeometry(.009, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf0d396 }));
  c.add(line, grip); scene.add(dot); rig.add(c); const h = { c, line, dot, grip, src: null, found: null, turned: false }; c.visible = dot.visible = false;
  c.addEventListener('connected', (e) => { h.src = e.data; grip.visible = !e.data.hand; }); c.addEventListener('disconnected', () => { h.src = null; if (held === c) putDown(); });
  c.addEventListener('selectstart', () => { aim(h); act(h.found, c); }); c.addEventListener('selectend', () => { if (held === c) putDown(); }); return h;
});
function aim(h) {
  h.found = null; h.dot.visible = false; if (!h.src || !h.c.visible) return; h.c.updateWorldMatrix(true, false); ray.setFromXRController(h.c); const carrying = held === h.c; h.line.visible = !carrying; if (carrying) return;
  h.found = find(ray); const d = h.found ? h.found.h.distance : 3; h.line.scale.z = Math.min(d, 6); if (h.found) { h.dot.visible = true; h.dot.position.copy(h.found.h.point); }
}
function sticks(dt) {
  for (const h of hands) {
    const a = h.src?.gamepad?.axes; if (!a || a.length < 4) continue; const x = Math.abs(a[2]) > .15 ? a[2] : 0, y = Math.abs(a[3]) > .15 ? a[3] : 0;
    if (h.src.handedness === 'left') { if (!busy) glide(x, -y, 1.5 * dt); } else { if (Math.abs(x) > .7 && !h.turned) { turn(-Math.sign(x) * Math.PI / 6); h.turned = true; } if (Math.abs(x) < .4) h.turned = false; }
  }
}

// ---- screen: drag to look, click to go or choose, arrow keys or WASD to walk
const keys = new Set(), el = renderer.domElement; let drag = null, mouse = null;
const NDC = (e) => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, far: 0 }; el.setPointerCapture(e.pointerId); el.focus(); });
el.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse' ? NDC(e) : null; if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far > 6) { yaw += dx * .0035; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * .0035)); } });
el.addEventListener('pointerup', (e) => { if (drag && drag.far <= 6) { ray.setFromCamera(NDC(e), camera); act(find(ray)); } drag = null; }); el.addEventListener('pointercancel', () => { drag = null; }); el.addEventListener('pointerleave', () => { mouse = null; });
const KEY = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
addEventListener('keydown', (e) => { if (KEY[e.code] && !e.metaKey && !e.ctrlKey && e.target.tagName !== 'BUTTON') { keys.add(KEY[e.code]); e.preventDefault(); } }); addEventListener('keyup', (e) => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; if (sheet) putBack(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---- every frame
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let last = 0;
export function frame(t) {
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; if (!room) return;
  for (const j of jobs) { j.t = riding?.skip && j.ms === RIDE ? 1 : Math.min(1, j.t + dt * 1000 / j.ms); j.f(j.t); if (j.t === 1) { jobs.delete(j); j.ok(); } }
  if (renderer.xr.isPresenting) { sticks(dt); hands.forEach(aim); show(hands.map((h) => h.found)); }
  else {
    const k = (a) => (keys.has(a) ? 1 : 0); yaw += (k('tl') - k('tr')) * 1.6 * dt; if (sheet && !held && keys.size) putBack(); if (!busy) glide(k('r') - k('l'), k('f') - k('b'), (room.name === 'island' ? 2.6 : 2) * dt);
    camera.position.set(0, camera.position.y + (eye - camera.position.y) * Math.min(1, dt * 7), 0); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    if (mouse && !drag) { ray.setFromCamera(mouse, camera); const f = find(ray); show([f]); el.style.cursor = f && f.kind && f.kind !== 'blocked' && f.kind !== 'wall' ? 'pointer' : 'grab'; } else show([]);
  }
  if (!calm.matches) { if (room === bar) bar.anchor.rotation.z = Math.sin(t / 2600) * .022; for (const f of room.tick) f(t / 1000); }
  if (drink && drink.userData.t < 1) { drink.userData.t = Math.min(1, drink.userData.t + dt * 2.5); drink.scale.setScalar(1 - (1 - drink.userData.t) ** 3 * .6); }
  if (card?.mesh.visible) { camera.getWorldPosition(head); card.mesh.rotation.y = Math.atan2(head.x - card.mesh.position.x, head.z - card.mesh.position.z); }
  if (room === bar) { camera.getWorldPosition(head); wall.tick(t, head); }
  if (room === places.pit && records) { camera.getWorldPosition(head); records.tick(t, dt, head); }
  renderer.render(scene, camera);
}

// ---- going in
async function setupVR() {
  const btn = $('enter'); let ok = false; try { ok = await navigator.xr?.isSessionSupported('immersive-vr'); } catch { /* not allowed on this page */ }
  if (!ok) { btn.hidden = true; $('novr').hidden = false; return; }
  btn.hidden = false;
  btn.onclick = async () => {
    try {
      const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] });
      if (sheet) putBack(); const from = { x: rig.position.x, z: rig.position.z, yaw }; await renderer.xr.setSession(s); renderer.xr.setFoveation(.5); rig.rotation.y = from.yaw; document.body.classList.add('vr');
      s.addEventListener('end', () => { document.body.classList.remove('vr'); camera.getWorldPosition(head); const a = headYaw(); rig.rotation.set(0, 0, 0); goTo(head.x, head.z, a); yaw = a; if (held) putDown(); hands.forEach((h) => { h.dot.visible = false; }); camera.fov = 62; dispatchEvent(new Event('resize')); });
    } catch (e) { say('The headset did not start. Try the button again.'); console.warn(e); }
  };
}

// Builds a place, and lays invisible shapes over it for pointers to land on.
function makePlace(name) {
  const p = places[name] = buildPlace(name, images); p.hits = []; scene.add(p.group);
  const put = (geo, kind, data = {}) => { const m = new THREE.Mesh(geo, solid()); m.userData = { kind, ...data }; p.group.add(m); p.hits.push(m); return m; };
  if (p.def.floors) for (const [a, b, d, e] of p.def.floors) put(new THREE.PlaneGeometry(d - a, e - b).rotateX(-Math.PI / 2), 'floor').position.set((a + d) / 2, .001, (b + e) / 2);
  else { // follow the ground, up and down
    const n = 72, S = p.def.size, pos = [], idx = [], flat = [...Array(n + 1)].map(() => []); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = (i / n * 2 - 1) * S, z = (j / n * 2 - 1) * S, y = p.ground(x, z); flat[i][j] = y === null ? -1 : pos.length / 3; if (y !== null) pos.push(x, y, z); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [flat[i][j], flat[i][j + 1], flat[i + 1][j], flat[i + 1][j + 1]]; if (Math.min(a, b, c, d) >= 0) idx.push(a, b, c, c, b, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); put(g, 'floor');
  }
  for (const [a, b, d, e, f, g] of p.blocks) put(new THREE.BoxGeometry(e - a, f - b, g - d), 'wall').position.set((a + e) / 2, (b + f) / 2, (d + g) / 2);
  for (const s of p.stools) put(new THREE.CylinderGeometry(.27, .24, s.tall ? .95 : .5, 12), 'stool', { stool: s }).position.set(s.x, s.y + (s.tall ? .3 : .08), s.z); // tall: a bench, so you can point at its back over the table
  for (const d of p.doors) { const [a, b, c, e, f, g] = d.box, size = new THREE.Vector3(e - a, f - b, g - c); put(new THREE.BoxGeometry(...size), 'door', { door: d, size }).position.set((a + e) / 2, (b + f) / 2, (c + g) / 2); }
  if (p.dialBoard) { p.dialBoard.userData.kind = 'dial'; p.hits.push(p.dialBoard); }
  if (name === 'bar') {
    bar = p; p.menu.userData.kind = 'menu'; p.hits.push(p.menu, ...p.sheets); p.menu.add(glowRow); glowRow.renderOrder = 51;
    music = makeMusic(p.player, { say, hushVideo: () => wall?.hush() }); wall = makeWall(p, { say, quietMusic: () => music.quiet() }); p.hits.push(p.strip, p.player);
    { const [x, y, z] = PLAYER.p; put(new THREE.BoxGeometry(PLAYER.w + .06, PLAYER.h + .1, .05), 'post', {}).position.set(x, y - .02, z + .09); } // the back of the music player: press it to go round behind the bar
    const c = makeCard(); card = { ...c, mesh: new THREE.Mesh(new THREE.PlaneGeometry(.64, .48), new THREE.MeshBasicMaterial({ map: c.map })) }; card.mesh.position.set(.56, 1.36, -2.3); card.mesh.visible = false; p.group.add(card.mesh);
  }
  const shown = room?.group.visible; if (room) room.group.visible = false; p.group.visible = true; scene.updateMatrixWorld(true); p.shine(renderer, scene); p.group.visible = false; if (room) room.group.visible = shown;
  if (!records && music && places.pit) records = makeRecords(places.pit, { music, say, calm, env: places.pit.env });
  return p;
}

async function start() {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const [seal, portrait, oym] = await Promise.all([load(sealUrl), portraitUrl && load(portraitUrl), load(oymUrl), openLights(), ...['400 40px "Diplomata SC"', '400 40px "Special Elite"', '400 40px Lato', 'italic 400 40px Lato', '700 40px Lato', 'italic 700 40px Lato', '900 40px Lato'].map((f) => document.fonts.load(f))]); images = { seal, portrait, oym };
  await wait(30); // let the page paint before the island is put together
  const first = document.querySelector(`#places [data-to="${location.hash.slice(1)}"]`)?.dataset.to || 'island'; arrive(first, 'start'); renderer.setAnimationLoop(frame); document.body.classList.add('ready');
  for (const name of ['ride', 'landing', 'bar', 'pit', 'office', 'island']) if (!places[name]) { await wait(60); makePlace(name); }
  document.querySelectorAll('#places button').forEach((b) => { b.disabled = false; b.onclick = () => travel(b.dataset.to); }); $('lights').onclick = () => light((room.mood + 1) % room.moodNames.length); document.body.classList.add('whole'); await setupVR();
}
export const app = { renderer, scene, camera, rig, hands, serve, goTo, travel, show: (n) => arrive(n, 'start'), places, get hits() { return room.hits; }, get busy() { return busy; }, get riding() { return riding; }, look: (y, p, e) => { yaw = y; pitch = p; if (e) camera.position.y = eye = e; }, get room() { return room; }, get drink() { return drink; }, get held() { return held; }, get sheet() { return sheet; }, get wall() { return wall; }, get music() { return music; }, get records() { return records; } };
if (import.meta.env.DEV) window.bar = { app, frame, canStand, THREE };
start().catch((e) => { console.error(e); $('loading').textContent = 'The island did not load. Refresh to try again.'; });
