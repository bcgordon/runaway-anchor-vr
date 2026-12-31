import * as THREE from 'three';
import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css'; import '@fontsource/lato/latin-ext-900.css';
import '../style.css'; import './dream.css';
import { fetchPlace, unpack } from './unpack.js'; import { doorways, LINKS, through, inFrame } from './doors.js'; import { clock, fetchPictures, heavy } from './shade.js'; import { NAMES, START, SEATS } from './spots.js'; import { hifi } from './hifi.js'; import { company } from './company.js'; import { lighting } from './lights.js'; import { MAC } from './switches.js'; import { computer } from '../computer.js'; import { DOORS } from './doorways.js';
import { myHands } from '../hands.js'; import { signs } from '../signs.js'; import { speedometer } from '../speed.js'; import { wakeSound, press as click } from '../sounds.js'; import { panel, INK } from '../panel.js';

// The dream house: a plain house with magic doors. Behind each is somewhere else, and you walk straight through. See README.md, "The dream house".
const $ = (id) => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EYE = 1.6, SEATED = .77, UP = V(0, 1, 0);
const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); $('view').append(renderer.domElement);
const el = renderer.domElement; el.tabIndex = 0; el.setAttribute('aria-label', 'The dream house');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, .045, 700), rig = new THREE.Group(); camera.position.y = EYE; rig.add(camera); scene.add(rig); rig.renderOrder = 9; // what you carry is drawn over the rest
const say = (t) => { $('status').textContent = t; };

const places = {}, doors = doorways({ renderer, scene, places }); let crew = null, here = null, seat = null, pitch = -.04, eye = EYE, last = null, busy = false, ready = false; // eye: how high your eyes are on a screen. last: where they were a moment ago
const head = V(), a = V(), b = V(), c = V(), quat = new THREE.Quaternion(), ray = new THREE.Raycaster(), TURN = new THREE.Euler(0, 0, 0, 'YXZ');

// ---- getting about. All of it in the measures of the place you are in
const eyes = () => camera.getWorldPosition(head), facing = () => { camera.getWorldDirection(a); if (Math.hypot(a.x, a.z) < .15) { a.set(0, a.y > 0 ? -1 : 1, 0).applyQuaternion(camera.getWorldQuaternion(quat)); } return Math.atan2(-a.x, -a.z); };
const settle = () => { rig.updateMatrixWorld(true); };
function turn(by) { eyes(); a.copy(rig.position).sub(head).applyAxisAngle(UP, by); rig.position.set(head.x + a.x, rig.position.y, head.z + a.z); rig.rotation.y += by; settle(); }
const ground = (p, x, z, y = null) => { const f = p.floor(x, z, y ?? p.foot); if (f !== null && (y === null || Math.abs(f - y) < 2.2 || p.top(x, z) === null)) return f; return p.top(x, z) ?? f; };
function goTo(x, z, y, face) { // puts your eyes over x, z, wherever you are in your own room, with your feet at y
  seat = null; eye = EYE; if (face !== undefined) turn(face - facing()); if (!renderer.xr.isPresenting) camera.position.y = EYE; settle(); eyes(); rig.position.x += x - head.x; rig.position.z += z - head.z; rig.position.y = y; settle(); last = null;
}
function sit(s) { fly.stop(); goTo(s.x, s.z, s.y - .45, s.face); seat = s; pitch = s.look; if (renderer.xr.isPresenting) { eyes(); rig.position.y += s.y + SEATED - head.y; } else { rig.position.y = s.floor; eye = camera.position.y = s.y + SEATED - s.floor; } settle(); }
function arrive(place) { // you are in that place from now on
  here = place; touching.clear(); doors.enter(place); last = null; sound.entered(place.name); mac?.moved(place.name === 'home' ? 'office' : ''); if (renderer.xr.isPresenting) renderer.xr.setFoveation(place.name === 'home' ? .6 : 1); for (const b of document.querySelectorAll('#places button')) b.toggleAttribute('aria-current', b.dataset.to === place.name); say(NAMES[place.name]);
}
function pass(l) { // through a doorway, without anything changing about where you are looking
  const p = rig.position.clone().applyMatrix4(l.Mi), way = a.set(0, 0, -1).transformDirection(l.Mi); rig.position.copy(p); rig.rotation.y += Math.atan2(-way.x, -way.z); settle(); arrive(places[l.to]);
}
function spot(name) { const [x, z, face] = START[name], p = places[name], n = p.stands(x, z, 0) ? [x, z] : p.near(x, z, 1, null, 0) || [x, z]; return [n[0], n[1], ground(p, n[0], n[1], 0) ?? 0, face]; }
function visit(name, keep = false) { fly.stop(); const f = facing(); doors.shutAll((l) => !!crew?.by(l)); arrive(places[name]); const [sx, sz, sy, face] = spot(name), [x, z, y] = crew ? crew.clear(sx, sz, sy) : [sx, sz, sy]; goTo(x, z, y, keep ? f : face); if (!keep) pitch = -.04; }
// up a ladder, or down it: you are taken, behind a blink
const [HX, HY, HZ] = DOORS.attic.p, HALL = 3;
function squeeze(l) { const f = facing(); fly.stop(); arrive(places[l.to]); if (l.from === 'attic') { const n = here.near(HX - .9, HZ, 1.1, HALL) || [HX - .9, HZ]; goTo(n[0], n[1], HALL, f); } else { const [x, z, y] = spot(l.to); goTo(x, z, y, l.flat ? 0 : f); } }

const dark = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0x05080a, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); dark.renderOrder = 200; dark.visible = false; dark.frustumCulled = false; camera.add(dark); const jobs = new Set();
const ease = (ms, f) => new Promise((ok) => { jobs.add({ t: 0, ms, f, ok }); });
async function blink(f) { if (busy) return; busy = true; dark.visible = true; await ease(90, (k) => { dark.material.opacity = k; }); f(); await ease(140, (k) => { dark.material.opacity = 1 - k; }); dark.visible = false; busy = false; }

// Follows a line, or the way a ball would go if you tossed it, until it meets a seat, the ground or something solid. It goes through open doors, and stops at a shut one.
const LADDER = { place: 'home', min: [HX - .38, HALL + .1, HZ - 1.5], max: [HX + .38, HY, HZ - .2] }, inside = (p, { min, max }) => p.x > min[0] && p.x < max[0] && p.y > min[1] && p.y < max[1] && p.z > min[2] && p.z < max[2] && Math.abs(p.z - (HZ - 1.4 + 1.02 * (p.y - HALL) / (HY - HALL))) < .3; // it leans
const nx = V(), step = V();
function trace(from, way, drop, reach) {
  const p = from.clone(), v = way.clone(), path = [], fine = drop ? .012 : .1 / v.length(); let at = here, link = null, gone = 0, last = -1;
  const ajar = (l, p) => { const m = l.d.flat ? V(HX, HALL + .04, HZ - 1.25) : V(0, .03, .45).applyMatrix4(l.H); if (at.name !== 'home') m.copy(l.center).applyMatrix4(l.Hi).setY(.03).setZ(-.45); if (link) m.applyMatrix4(link.M); return { path, to: { door: l, place: at, mark: l.d.flat && at.name !== 'home' ? p.clone() : m } }; };
  const done = (to) => { if (to) { to.place = at; to.link = link; to.mark = V(to.x, to.y + .03, to.z); if (link) to.mark.applyMatrix4(link.M); } return { path, to }; };
  while (gone < reach) {
    v.y -= drop * fine; step.copy(v).multiplyScalar(fine); nx.copy(p).add(step); gone += step.length(); if (Math.floor(gone / .22) !== last) { last = Math.floor(gone / .22); path.push(link ? p.clone().applyMatrix4(link.M) : p.clone()); }
    { const l = doors.meets(at.name, p, nx); if (l && (!drop || !l.want)) return ajar(l, nx); }
    if (!link) for (const l of LINKS[here.name]) { if (through(l, p, nx, .01) === null) continue; if (l.s !== 1 || l.flat) { const m = l.flat && l.from === 'home' ? V(HX, HALL + .03, HZ - 1.25) : l.center.clone(); return { path, to: { squeeze: l, place: here, mark: m } }; } link = l; at = places[l.to]; nx.applyMatrix4(l.Mi); v.transformDirection(l.Mi).multiplyScalar(step.length() / fine); break; }
    if (at.name === 'home' && !link && inside(nx, LADDER)) { const l = LINKS.home.find((k) => k.flat); if (!doors.of(l).want) return ajar(doors.of(l)); return { path, to: { squeeze: l, place: here, mark: V(HX, HALL + .04, HZ - 1.25) } }; }
    for (const s of SEATS[at.name]) if (Math.hypot(nx.x - s.x, nx.z - s.z) < .3 && Math.abs(nx.y - s.y) < .3) return done({ x: s.x, y: s.y, z: s.z, seat: s });
    const f = at.floor(nx.x, nx.z, nx.y), g = f === null && (fly.on || at.name === 'attic') ? at.top(nx.x, nx.z) : f; if (g !== null && nx.y <= g + .02 && p.y > g - .4) { if (f === null) return done({ x: nx.x, y: g, z: nx.z }); const q = at.stands(nx.x, nx.z, g) ? [nx.x, nx.z] : at.near(nx.x, nx.z, .5, g); return q ? done({ x: q[0], y: at.floor(...q, g), z: q[1] }) : { path, to: null }; }
    if (at.full(nx.x, nx.y, nx.z) && gone > .35 && !passing(at, nx)) { { const s = chair(at, nx); if (s) return done({ x: s.x, y: s.y, z: s.z, seat: s }); } const l = doors.meets(at.name, p, c.copy(step).setLength(.32).add(nx)); if (l && (!drop || !l.want)) return ajar(l, nx); /* the frame round a door counts as the door */ const q = at.near(nx.x, nx.z, .45, null, nx.y); if (q) { const y = at.floor(...q, nx.y); if (nx.y - y < 1.9 && nx.y > y - .3) return done({ x: q[0], y, z: q[1] }); } return { path, to: null, solid: gone }; }
    p.copy(nx); if (p.y < at.lo[1] - 2) break;
  } return { path, to: null };
}
const chair = (place, p) => { let best = null, d = .56; for (const s of SEATS[place.name]) { const e = Math.hypot(p.x - s.x, p.z - s.z); if (e < d && p.y > s.y - .5 && p.y < s.y + .72) { d = e; best = s; } } return best; }; // what a line met is the arm, the back or a leg of something to sit on: that means the seat
const passing = (place, p, wide = .5, deep = .5) => LINKS[place.name].some((l) => { if (doors.of(l).a < .5) return false; inFrame(l, p, c); if (l.flat) return Math.abs(c.x) < wide && Math.abs(c.y) < wide + .45 && c.z > -deep && c.z < 1.15; return Math.abs(c.x) * l.size < wide && Math.abs(c.z) * l.size < deep && c.y > -.1 && c.y < 2.1; }); // in a doorway, or between the rails of the hatch
function follow(to) { // goes where a line or a toss ended
  if (!to || busy) return; if (to.door) { doors.swing(to.door.k); say(to.door.want ? 'The door opens.' : 'The door closes.'); return; } if (to.seat && crew) { const free = crew.freeSeat(to.seat, (to.link ? places[to.link.to] : here).name); if (!free) { toast('That seat is taken.'); return; } to = { ...to, seat: free }; } blink(() => { if (to.squeeze) { squeeze(to.squeeze); return; } if (to.link) pass(to.link); if (to.seat) sit(to.seat); else { fly.stop(); goTo(...(crew ? crew.clear(to.x, to.z, to.y) : [to.x, to.z, to.y])); } });
}

// ---- flying, just as on the island: a hand above your head and any button takes you off, and the same again lands you
const PACE = { home: (p) => (indoors(p) ? 2.4 : 5), jungle: () => 3.4, spring: () => 3, falls: () => 2.4, brook: () => 4, canal: () => 4, attic: (p) => Math.min(13, 4 + .22 * Math.hypot(p.x, p.y, p.z)) }, indoors = (p) => p.x > -4.6 && p.x < 4.6 && p.z > -3 && ((p.z < 4.1 && p.y < 5.85) || (p.x < -1.1 && p.z < 6.9 && p.y < 2.85));
const R = .17, FEEL = [[0, 0, 0], [R, 0, 0], [-R, 0, 0], [0, R, 0], [0, -R * 1.6, 0], [0, 0, R], [0, 0, -R]], blocked = (p) => { if (doors.inWay(here.name, p)) return true; if (passing(here, p, .42, .55)) return false; for (const [x, y, z] of FEEL) if (here.full(p.x + x, p.y + y, p.z + z)) return true; const m = .4; return p.x < here.lo[0] + m || p.y < here.lo[1] + m || p.z < here.lo[2] + m || p.x > here.hi[0] - m || p.y > here.hi[1] - m || p.z > here.hi[2] - m; };
const fly = {
  on: false, v: V(), stop() { fly.on = false; fly.v.set(0, 0, 0); },
  takeOff() { if (busy || fly.on) return; const was = eyes().y; seat = null; if (!renderer.xr.isPresenting && eye !== EYE) { rig.position.y += camera.position.y - EYE; camera.position.y = eye = EYE; } fly.on = true; settle(); let up = 0; ease(420, (k) => { if (!fly.on) return; const y = .4 * k * k * (3 - 2 * k); b.copy(eyes()); b.y += y - up; if (!blocked(b)) { rig.position.y += y - up; settle(); } up = y; }); say('You are flying. Look where you want to go.'); return was; },
  land() { // down onto whatever is below you, or right beside you
    const p = eyes().clone(); let to = null; for (let r = 0; r <= 3.2 && !to; r += .2) for (let i = 0, n = r ? Math.ceil(r * 14) : 1; i < n; i++) { const x = p.x + Math.sin(i / n * 6.283) * r, z = p.z + Math.cos(i / n * 6.283) * r, f = here.stands(x, z, p.y - .7) ? here.floor(x, z, p.y - .7) : null, t = here.top(x, z), y = t !== null && t < p.y - .3 && (f === null || t > f) && r < 1.2 && !(here.name === 'home' && indoors(p)) ? t : f; if (y !== null && y < p.y - .2) { to = [x, z, y]; break; } }
    if (!to) { const back = here.name; blink(() => visit(back, true)); toast('Nothing to land on out there, so you are back where you came in.'); return; } const from = rig.position.clone(), dx = to[0] - p.x, dz = to[1] - p.z, far = from.y - to[2]; busy = true; fly.v.set(0, 0, 0); ease(Math.min(1100, 260 + 120 * Math.abs(far)), (k) => { const q = k * k * (3 - 2 * k); rig.position.set(from.x + dx * q, from.y - far * q, from.z + dz * q); settle(); last = null; }).then(() => { fly.stop(); eye = EYE; busy = false; say('Landed.'); });
  },
  tick(dt, { ahead, side }) { if (!fly.on || busy) return; const most = PACE[here.name](eyes()); camera.getWorldDirection(a); if (Math.abs(a.y) < .1) a.y *= .4; a.normalize().multiplyScalar(ahead); b.set(1, 0, 0).applyQuaternion(camera.getWorldQuaternion(quat)); b.y = 0; b.normalize(); a.addScaledVector(b, side); if (a.length() > 1) a.normalize(); a.multiplyScalar(most); fly.v.lerp(a, 1 - Math.exp(-dt * (a.lengthSq() ? 5 : 8))); if (fly.v.lengthSq() < 1e-5) return; const stuck = blocked(head); for (const k of ['x', 'y', 'z']) { b.copy(eyes()); b[k] += fly.v[k] * dt; if (!stuck && blocked(b)) { fly.v[k] = 0; continue; } rig.position[k] += fly.v[k] * dt; settle(); } },
};
const wing = () => { if (busy) return; if (fly.on) fly.land(); else fly.takeOff(); };

// ---- the doors: they open when you walk up to one, or put a hand on its handle, and shut behind you when you have gone on
const touching = new Set(), UPTO = .62, met = new Map();
function attend() {
  if (busy) return; const house = here.name === 'home'; eyes(); camera.getWorldDirection(a);
  for (const l of doors.hung()) {
    b.copy(head); if (!house) b.applyMatrix4(l.H); c.copy(b).sub(l.center); const far = Math.hypot(c.x, c.z), up = Math.abs(c.y); b.applyMatrix4(l.Hi); if (!met.has(l)) met.set(l, {}); const was = met.get(l); // by: you have been close to it since it opened. quiet: you shut it yourself, so it waits until you have been away
    if (!l.want) { was.by = false; if (l.d.s === 1 && !l.d.flat) { const front = Math.abs(b.x) < .5 && Math.abs(b.z) < UPTO && b.y > .3 && b.y < 2.2; if (Math.abs(b.x) > .8 || Math.abs(b.z) > UPTO + .2) was.quiet = false; doors.handle(l, step).sub(head).setY(0).normalize(); if (front && !was.quiet && !seat && a.x * step.x + a.z * step.z > .35 * Math.hypot(a.x, a.z)) doors.swing(l.k, true); } }
    else { if (far < 2 && up < 3) was.by = true; was.quiet = true; if (was.by && !l.d.plain && !crew?.by(l) && (far > (house ? 3.6 : 4.2) || (house && up > 2.4))) doors.swing(l.k, false); }
    hands.forEach((h, i) => { const k = `${l.k}${i}`; if (!h.src || !h.c.visible) { touching.delete(k); return; } h.c.getWorldPosition(nx); const by = Math.min(doors.handle(l, step, 1).distanceTo(nx), doors.handle(l, step, -1).distanceTo(nx)) < .13; if (!by) touching.delete(k); else if (!touching.has(k)) { touching.add(k); if (!l.want) { doors.swing(l.k, true); buzz(h, .4, 40); } } });
  }
}

// ---- what you can press
const strip = panel(1500, 170), sound = hifi({ rig, camera, strip, say, places, here: () => here, home: () => blink(() => visit('home')), fly: wing, flying: () => fly.on, renderer, lights: () => light, friends: () => crew }); let light = null, mac = null;
const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false })); glow.renderOrder = 61; glow.visible = false; glow.raycast = () => {};
const ring = new THREE.Group(); { const m = (r0, r1, o) => new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); ring.add(m(.2, .235, .95), m(0, .2, .16)); ring.renderOrder = 8; ring.visible = false; scene.add(ring); }
const touch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -40, polygonOffsetUnits: -400 })); touch.matrixAutoUpdate = false; touch.frustumCulled = false; touch.visible = false; { const g = new THREE.Group(); g.renderOrder = 7; g.add(touch); scene.add(g); } // lies over the door you point at
const DOTS = 90, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.0085, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: .9, depthTest: false }), DOTS); dots.frustumCulled = false; dots.visible = false; dots.renderOrder = 60; const dotting = new THREE.Group(); dotting.renderOrder = 8; dotting.add(dots); scene.add(dotting); const GOLD = new THREE.Color(0xf0d396), NO = new THREE.Color(0xc8563f), at = new THREE.Matrix4();
function find(r, reach = 30) { // the board a line points at, or else where on the ground it ends
  const list = [...(crew ? crew.boards() : []), ...sound.boards(), ...(here.name === 'home' && light ? light.switches(doors.rooms) : []), ...(here.name === 'home' && mac && doors.rooms.has('main') ? [mac.mesh] : [])]; const hit = r.intersectObjects(list, false)[0]; if (hit) { const { uv, object: { userData: u } } = hit, t = 1 - uv.y, row = u.go ? u : u.rows.find((q) => t >= q.top && t <= q.bottom && uv.x >= (q.left || 0) && uv.x <= (q.right || 1)); const way = trace(r.ray.origin, r.ray.direction, 0, Math.max(.01, hit.distance - .25)); if (!way.solid || hit.object.userData.floats) return { kind: 'panel', row, h: hit, u }; }
  const lamp = here.name === 'home' && light?.pointed(r.ray); if (lamp && lamp.far < reach) { const w = trace(r.ray.origin, r.ray.direction, 0, Math.max(.01, lamp.far - lamp.r - .06)); if (!w.to && !w.solid) return { kind: 'lamp', lamp }; }
  const way = trace(r.ray.origin, r.ray.direction, 0, reach); return way.to ? { kind: 'go', to: way.to } : null;
}
function press(f) { wakeSound(); if (f?.kind !== 'panel') sound.music.deaf(); if (!f || busy) return; if (f.kind === 'panel') f.row?.go(); else if (f.kind === 'lamp') { click(); light.toggle(f.lamp.wire); } else follow(f.to); }
function show(list) { const f = list.find((q) => q?.kind === 'panel' && q.row && !q.row.plain); if (f && f.u.size) { const [w, h] = f.u.size, { top = 0, bottom = 1, left = 0, right = 1 } = f.row; if (glow.parent !== f.h.object) f.h.object.add(glow); glow.material.depthTest = f.h.object.material.depthTest; glow.scale.set(w * (right - left), h * (bottom - top), 1); glow.position.set(((left + right) / 2 - .5) * w, (.5 - (top + bottom) / 2) * h, .005); glow.visible = true; } else glow.visible = false; const g = list.find((q) => q?.kind === 'go'), d = g?.to.door; ring.visible = !!g && !d; if (ring.visible) ring.position.copy(g.to.mark); touch.visible = !!d; if (d) doors.outline(d, touch.matrix); light?.show(list.find((q) => q?.kind === 'lamp')?.lamp); sound.point(list.filter((q) => q?.kind === 'panel')); }

// ---- headset: controllers or bare hands
const mine = myHands(), signOf = signs(renderer.xr), white = new THREE.Color(1, .97, .93), RAISED = .15;
const hands = [0, 1].map((i) => {
  const c = renderer.xr.getController(i), fist = renderer.xr.getControllerGrip(i), line = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: .7, depthTest: false })), h = { c, fist, line, src: null, pinch: false, held: 0, found: null, turned: false, arc: null, up: 0, menu: false, flown: false };
  line.renderOrder = 62; line.visible = false; line.raycast = () => {}; c.add(line); rig.add(c, fist); c.visible = false; c.addEventListener('connected', (e) => { h.src = e.data; h.pinch = false; mine.join(h); }); c.addEventListener('disconnected', () => { h.src = null; h.arc = null; });
  c.addEventListener('selectstart', () => { h.pinch = true; h.held = performance.now(); if (h.src?.hand && raised(h)) { wing(); h.up |= 1; return; } if (raised(h)) return; aim(h); press(h.found); }); c.addEventListener('selectend', () => { h.pinch = false; }); return h;
});
const raised = (h) => h.c.visible && h.c.getWorldPosition(b).y > eyes().y + RAISED, buzz = (h, k = .3, ms = 30) => h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(k, ms);
function aim(h) { h.found = null; h.line.visible = false; if (!h.src || !h.c.visible || h.arc || raised(h)) return; h.c.updateWorldMatrix(true, false); ray.setFromXRController(h.c); const f = find(ray, 14); h.found = f; if (f?.kind === 'panel') { h.line.visible = true; h.line.scale.z = f.h.distance; } else if (f?.kind === 'lamp') { h.line.visible = true; h.line.scale.z = f.lamp.far; } else if (f?.to.door) { h.line.visible = true; h.line.scale.z = doors.handle(f.to.door, b).distanceTo(ray.ray.origin); } }
const DEAD = .16, push = (v) => (Math.abs(v) < DEAD ? 0 : Math.sign(v) * ((Math.abs(v) - DEAD) / (1 - DEAD)) ** 1.6); let both = false;
function sticks(dt) {
  { const now = hands.every((h) => h.src?.gamepad?.buttons[3]?.pressed); if (now && !both) speed.toggle(); both = now; } const drive = { ahead: 0, side: 0 };
  for (const h of hands) {
    const pad = h.src?.gamepad; if (h.src?.hand) { if (fly.on && h.pinch && !busy && !raised(h)) drive.ahead = Math.max(drive.ahead, THREE.MathUtils.smoothstep(performance.now() - h.held, 250, 1000)); continue; }
    const down = (pad?.buttons || []).reduce((n, q, i) => n | (q.pressed ? 1 << i : 0), 0), fresh = down & ~h.up; h.up = down; if (fresh && raised(h)) { wing(); buzz(h, .5, 60); h.flown = true; } else if (fresh & 16) sound.toggle(); // A or X
    const x = pad?.axes?.[2] ?? 0, y = pad?.axes?.[3] ?? 0, far = Math.hypot(x, y); if (!pad?.axes || pad.axes.length < 4) { h.arc = null; continue; }
    if (fly.on) { h.arc = null; if (far < .4) h.turned = false; if (Math.abs(y) >= Math.abs(x)) { if (Math.abs(push(y)) > Math.abs(drive.ahead)) drive.ahead = -push(y); } else if (h.src.handedness !== 'left') drive.side = push(x); else if (!h.turned && Math.abs(x) > .7) { turn(-Math.sign(x) * Math.PI / 6); h.turned = true; last = null; } h.flown = far > .4; continue; }
    if (far < .4) h.flown = false; if (h.flown) continue; // just landed with the stick still pushed: let go of it first
    if (h.arc) { if (busy) h.arc = null; else if (far < .45) { const { to } = h.arc; h.arc = null; h.turned = false; if (to) { wakeSound(); follow(to); } } else h.arc = toss(h); continue; }
    if (far < .4) h.turned = false; if (h.turned || busy) continue; if (Math.abs(x) > .7 && Math.abs(x) > Math.abs(y)) { turn(-Math.sign(x) * Math.PI / 6); h.turned = true; last = null; } else if (y < -.65 && Math.abs(x) < -y * .7) { h.turned = true; h.arc = toss(h); }
  }
  fly.tick(dt, drive); const arc = hands.find((h) => h.arc)?.arc; dots.visible = !!arc; if (!arc) return; const n = Math.min(DOTS, arc.path.length); for (let i = 0; i < n; i++) dots.setMatrixAt(i, at.makeTranslation(arc.path[i])); dots.count = n; dots.instanceMatrix.needsUpdate = true; dots.material.color.copy(arc.to ? GOLD : NO);
}
const toss = (h) => { h.c.updateWorldMatrix(true, false); return trace(h.c.getWorldPosition(V()), h.c.getWorldDirection(V()).multiplyScalar(here.name === 'home' && indoors(eyes()) ? -6.6 : -8.2), 9.8, 26); };

// ---- a line of words that comes up in front of you, and goes by itself
const card = panel(1400, 300), board = new THREE.Mesh(new THREE.PlaneGeometry(.7, .15), new THREE.MeshBasicMaterial({ map: card.map, transparent: true, depthTest: false, depthWrite: false })); board.position.set(0, -.17, -.9); board.renderOrder = 90; board.visible = false; camera.add(board); let until = 0;
function toast(...lines) { let ms = 3500; if (typeof lines.at(-1) === 'number') ms = lines.pop(); say(lines.join(' ')); card.clear(INK.deep); lines.forEach((t, i) => card.text(t, 700, 165 + (i - (lines.length - 1) / 2) * 84, { size: 56, weight: 700, align: 'center', max: 1340, color: i ? INK.cream : INK.gold })); card.done(); until = performance.now() + ms; }

// ---- a screen: drag to look, click to go or choose, arrow keys or WASD to walk
const keys = new Set(); let drag = null, mouse = null; const NDC = (e) => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, far: 0 }; el.setPointerCapture(e.pointerId); el.focus(); }); el.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse' ? NDC(e) : null; if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far > 6) { turn(dx * .0035); pitch = THREE.MathUtils.clamp(pitch + dy * .0035, -1.35, 1.45); } });
el.addEventListener('pointerup', (e) => { if (drag && drag.far <= 6 && ready) { ray.setFromCamera(NDC(e), camera); press(find(ray)); } drag = null; }); el.addEventListener('pointercancel', () => { drag = null; }); el.addEventListener('pointerleave', () => { mouse = null; });
const KEY = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
addEventListener('keydown', (e) => { if (!ready || e.metaKey || e.ctrlKey || e.altKey || /BUTTON|INPUT/.test(e.target.tagName)) return; if (sound.music.typed(e.key)) { e.preventDefault(); return; } if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); } else if (!e.repeat && e.code === 'KeyF') { wakeSound(); wing(); } else if (!e.repeat && e.code === 'KeyM') { wakeSound(); sound.toggle(); } else if (!e.repeat && e.code === 'KeyN') nightfall(); else if (!e.repeat && e.code === 'KeyL') light.all(); else if (!e.repeat && e.code === 'KeyH') light.toggle('tub'); else if (!e.repeat && e.code === 'KeyP') speed.toggle(); }); addEventListener('keyup', (e) => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
function walk(dt, side, ahead) { // step by step, not through the furniture
  if (!side && !ahead) return; if (seat) { const s = seat.floor, n = here.near(seat.x, seat.z, 1.6, null, s) || [seat.x, seat.z]; goTo(n[0], n[1], ground(here, ...n, s) ?? s); } const f = facing(), k = (here.name === 'home' && indoors(eyes()) ? 2.1 : 3) * dt / Math.max(1, Math.hypot(side, ahead)), dx = (-Math.sin(f) * ahead + Math.cos(f) * side) * k, dz = (-Math.cos(f) * ahead - Math.sin(f) * side) * k; eyes(); const y = rig.position.y;
  const free = (x, z) => { b.set(x, y + 1, z); if (LINKS[here.name].some((l) => { if (l.flat || (l.from === 'home' && l.s !== 1)) return false; inFrame(l, b, c); return Math.abs(c.x) * l.size < .3 && Math.abs(c.z) * l.size < .75 && c.y > -.2 && c.y < 2.2; })) return true; if (!here.stands(x, z, y)) return false; return Math.abs(here.floor(x, z, y) - y) < .5; }; const stuck = !free(head.x, head.z);
  { const l = doors.inWay(here.name, b.set(head.x + dx, y + 1, head.z + dz), .42); if (l && doors.depth(l, here.name, b) < doors.depth(l, here.name, c.set(head.x, y + 1, head.z))) { if (!l.want) doors.swing(l.k, true); return; } } if (stuck || free(head.x + dx, head.z)) { rig.position.x += dx; settle(); eyes(); } if (stuck || free(head.x, head.z + dz)) { rig.position.z += dz; settle(); }
}

// ---- every frame
const speed = speedometer({ renderer, camera, where: () => here?.name || '', session: () => renderer.xr.getSession() }); let then = 0, beat = 0;
function frame(t) {
  const t0 = performance.now(), dt = Math.max(0, Math.min(.05, (t - then) / 1000)); then = t; if (!here) return; here.foot = seat ? seat.floor : fly.on ? eyes().y - 1.3 : rig.position.y; clock.value += dt; const xr = renderer.xr.isPresenting;
  for (const j of jobs) { j.t = Math.min(1, j.t + dt * 1000 / j.ms); j.f(j.t); if (j.t === 1) { jobs.delete(j); j.ok(); } }
  if (xr) { settle(); renderer.xr.updateCamera(camera); if (fresh && camera.position.y > .3) { fresh = false; if (seat) sit(seat); } sticks(dt); for (const h of hands) { aim(h); signOf(h, false); const pad = h.src?.gamepad, shut = h.pinch || pad?.buttons.some((q, i) => i < 2 && q.pressed); h.how = h.sign || (shut ? 'hold' : 'open'); mine.pose(h, { how: h.how, shown: !!h.src, full: false, tone: here.name === 'home' && light ? light.tone : white }, dt); } }
  else { const k = (q) => (keys.has(q) ? 1 : 0); if (k('tl') - k('tr')) turn((k('tl') - k('tr')) * 1.6 * dt); if (!busy) { if (fly.on) fly.tick(dt, { ahead: k('f') - k('b'), side: k('r') - k('l') }); else walk(dt, k('r') - k('l'), k('f') - k('b')); } camera.position.set(0, camera.position.y + (eye - camera.position.y) * Math.min(1, dt * 7), 0); camera.rotation.copy(TURN.set(pitch, 0, 0)); settle(); }
  if (beat++ % 20 === 0) rig.traverse((o) => { if (o.isGroup) o.renderOrder = 9; }); // the nearest group says when a thing is drawn: hands and boards come after both places and their water
  eyes(); if (!last) last = head.clone(); else if (!busy || fly.on) { let held = false; for (const l of LINKS[here.name]) { if (through(l, last, head) === null) continue; const f = doors.of(l); if (f.a < .3) { doors.swing(f.k, true); held = true; break; } if (l.s !== 1) { if (!busy) blink(() => squeeze(l)); break; } pass(l); eyes(); last = head.clone(); break; } if (!held) last?.copy(eyes()); } attend();
  if (!fly.on && !seat && !busy) { const y = ground(here, head.x, head.z, rig.position.y); if (y !== null && Math.abs(y - rig.position.y) < .6 && !passing(here, a.copy(head).setY(rig.position.y + 1), .3, .3)) { rig.position.y += (y - rig.position.y) * Math.min(1, dt * 10); settle(); } }
  if (xr) { show(hands.map((h) => h.found)); const to = hands.find((h) => h.arc)?.arc.to; if (hands.some((h) => h.arc)) { ring.visible = !!to && !to.door; if (to) ring.position.copy(to.mark); touch.visible = !!to?.door; if (to?.door) doors.outline(to.door, touch.matrix); } } else if (mouse && !drag && ready) { ray.setFromCamera(mouse, camera); const f = find(ray); show([f]); el.style.cursor = f ? 'pointer' : 'grab'; } else show([]);
  board.visible = performance.now() < until; if (board.visible) board.material.opacity = Math.min(1, (until - performance.now()) / 400);
  if (light) { light.tick(); light.group.visible = mac.mesh.visible = here.name === 'home'; } sound.tick(t, dt, eyes()); for (const r of here.life.list) if (r.a.kind === 'hang') r.held = !!seat && Math.hypot(seat.x - r.at.x, seat.z - r.at.z) < .8;
  doors.tick(camera, dt); crew?.tick(dt); here.tick(clock.value, dt, eyes()); if (doors.live) places[doors.live.to].tick(clock.value, dt, a.copy(head).applyMatrix4(doors.live.Mi)); sound.dress(doors.live?.to === 'home'); renderer.render(scene, camera); speed.tick(performance.now() - t0);
}

// ---- in and out of the headset
let fresh = false;
async function setupVR() {
  let can = false; try { can = !!await navigator.xr?.isSessionSupported('immersive-vr'); } catch { /* not allowed on this page */ } $('enter').hidden = !can; $('novr').hidden = can; if (!can) return;
  $('enter').onclick = async () => { try { wakeSound(); const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] }); eyes(); const from = head.clone(), f = facing(), y = rig.position.y, was = seat; speed.pause(); fresh = true; await renderer.xr.setSession(s); renderer.xr.setFoveation(here.name === 'home' ? .6 : 1); document.body.classList.add('vr'); camera.rotation.set(0, 0, 0); rig.rotation.y = f; settle(); setTimeout(() => { if (was) sit(was); else if (!fly.on) goTo(from.x, from.z, y, f); }, 250); toast('Point at a door and pull the trigger to open it.', 'Push a thumbstick forward to go. A or X: music.', 9000);
    s.addEventListener('end', () => { document.body.classList.remove('vr'); eyes(); const p = head.clone(), g = facing(), y0 = rig.position.y, q = seat, flew = fly.on; for (const h of hands) { h.arc = null; h.line.visible = false; h.found = null; } dots.visible = ring.visible = false; mine.hide(); camera.fov = 66; camera.position.set(0, EYE, 0); camera.rotation.set(0, 0, 0); rig.rotation.set(0, g, 0); eye = EYE; dispatchEvent(new Event('resize')); settle(); if (q) sit(q); else { goTo(p.x, p.z, flew ? p.y - EYE : y0, g); fly.on = flew; } speed.pause(); }); } catch (e) { say('The headset did not start. Try the button again.'); console.warn(e); } };
}

// ---- the visitor's own Mac on the office desk, the same as in the island app (src/computer.js): only looked at, and only by them
function desk() {
  const { w, h } = MAC, art = panel(1300, Math.round(1300 * h / w)), { g } = art, sky = g.createLinearGradient(0, 0, 0, art.H); sky.addColorStop(0, '#1b3a4a'); sky.addColorStop(.6, '#5d7f7a'); sky.addColorStop(1, '#c7a878'); g.fillStyle = sky; g.fillRect(0, 0, art.W, art.H); [['#3f6460', .55, 60, 1.1], ['#2c4c48', .66, 46, 2.3], ['#1c3431', .78, 34, 4]].forEach(([c, y, a, f]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, art.H); for (let x = 0; x <= art.W; x += 10) g.lineTo(x, art.H * y + a * Math.sin(x * .0041 * f + f) + a * .4 * Math.sin(x * .013 + f * 3)); g.lineTo(art.W, art.H); g.fill(); }); art.done();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: art.map })); mesh.position.set(MAC.x, MAC.y, MAC.z); mesh.rotation.y = Math.PI; mesh.name = 'Mac'; places.home.solid.add(mesh); mac = computer({ monitor: mesh, hits: [] }, { say });
}

// ---- morning and night (lights.js)
const nightfall = (to = light.mood === 'night' ? 'morning' : 'night') => blink(() => { light.to(to); moodSet(); }), moodSet = () => { $('mood').textContent = light.mood === 'night' ? 'Morning' : 'Night'; };
function mirror(p) { // what shiny things in a place reflect
  if (!p.pieces.some((q) => /brass|enamel|gloss|glass|chrome/.test(q.m.name)) && !p.head.drops) return; if (!p.cube) { p.cube = new THREE.WebGLCubeRenderTarget(128, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace }); p.cam = new THREE.CubeCamera(.1, 500, p.cube); p.cam.position.set(...p.head.eye); p.cam.updateMatrixWorld(); } p.u.env.value = null; doors.alone(p, () => p.cam.update(renderer, scene)); p.u.env.value = p.cube.texture;
}

// ---- opening the house
async function open() {
  const names = Object.keys(NAMES), lines = $('loading').querySelector('span'), rest = () => new Promise((ok) => { setTimeout(ok, 0); }); let n = 0; const files = names.map((k) => fetchPlace(k).catch(async () => { await new Promise((ok) => { setTimeout(ok, 900); }); return fetchPlace(k); }).finally(() => { n++; lines.textContent = `Opening the doors, ${n} of ${names.length}…`; }));
  await Promise.all(['400 40px Lato', '700 40px Lato', '900 40px Lato'].map((f) => document.fonts.load(f))).catch(() => {});
  for (const [i, k] of names.entries()) { let file; try { file = await files[i]; } catch (e) { if (k === 'home') throw e; console.warn(e); continue; } const p = places[k] = unpack(k, file); p.root.visible = false; scene.add(p.root); await rest(); }
  for (const p of Object.values(places)) for (let i = LINKS[p.name].length - 1; i >= 0; i--) if (!places[LINKS[p.name][i].to]) LINKS[p.name].splice(i, 1); // a place that would not load: its door goes nowhere for now
  doors.hangUp(places.home); lines.textContent = 'Letting the light in…'; await fetchPictures(); for (const t of heavy()) { renderer.initTexture(t); await rest(); } light = lighting({ home: places.home, say, reflect: () => mirror(places.home) }); light.night = nightfall; places.home.solid.add(light.group); scene.add(light.halo); light.start(); desk(); for (const p of Object.values(places)) { await rest(); mirror(p); }
  const quick = import.meta.env.DEV && location.search.includes('quick'); /* for looking at one thing while building */ for (const l of quick ? [] : doors.links) { if (!places[l.from] || !places[l.to]) continue; await rest(); doors.warm(l); }
  const want = new URLSearchParams(location.search).get('at'), first = places[want] ? want : 'home'; sound.fit(places.home); visit(first);
  crew = company({ renderer, scene, camera, rig, doors, places, say, sound, light, mine, hands, fly, ground, arrive, goTo, sit, blink, moodSet, get here() { return here; }, get seat() { return seat; }, get busy() { return busy; } }); renderer.setAnimationLoop((t, f) => { try { frame(t, f); } catch (e) { speed.trouble(e); } });
  ready = true; for (const q of document.querySelectorAll('#places button')) { q.disabled = !places[q.dataset.to]; q.onclick = () => { wakeSound(); blink(() => visit(q.dataset.to)); }; } $('tunes').hidden = false; $('tunes').onclick = () => { wakeSound(); sound.toggle(); }; $('mood').hidden = false; moodSet(); $('mood').onclick = () => { wakeSound(); nightfall(); el.focus(); }; $('fly').hidden = false; $('fly').onclick = () => { wakeSound(); wing(); el.focus(); }; crew.atDoor(); await setupVR(); document.body.classList.add('ready');
}
export const dream = { THREE, renderer, scene, camera, rig, places, doors, LINKS, hands, mine, fly, sound, speed, nightfall, get light() { return light; }, get mac() { return mac; }, get crew() { return crew; }, visit, sit, goTo, trace, follow, find, press, turn, wing, ray, look: (p) => { pitch = p; }, get here() { return here; }, get seat() { return seat; }, get busy() { return busy; }, get ready() { return ready; }, eyes: () => eyes().clone(), facing, SEATS };
if (import.meta.env.DEV) window.dream = dream;
open().catch((e) => { console.error(e); $('loading').querySelector('span').textContent = 'The house did not open. Refresh to try again.'; const s = document.createElement('small'); s.textContent = String(e.message || e); $('loading').append(s); });
