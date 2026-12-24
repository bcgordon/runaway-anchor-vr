import * as THREE from 'three';
import '@fontsource/diplomata-sc/latin-400.css'; import '@fontsource/special-elite/latin-400.css'; import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-400-italic.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css';
import sealUrl from '/src/seal.png?inline'; import oymUrl from '/src/oym.png?inline';
import { buildPlace, openLights } from '/src/place.js'; import { otter, openOtters } from '/src/otters.js';
import { sea } from '../sea/sea.js'; import { V, wet, crowd } from '../sea/kit.js'; import { fish, FISH } from '../sea/fish.js'; import { turtle, ray } from '../sea/big.js';
// The office from the real app, with the sea life in four versions. A mock-up to choose from, not the app.
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)');
const LOOKS = { now: ['As it is now', 'What the app has today: every fish is a flat cut-out.'], carved: ['Carved', 'Flat planes, like the avatars you chose.'], smooth: ['Smooth', 'Soft and round, in the same style as the rooms.'], natural: ['True to life', 'Scales, fin rays and gills, with smaller eyes.'] };
const VIEWS = { glass: ['At the glass', [-1.15, 1.6, .35], [-6, 2.1, -1.4], 52], desk: ['Desk chair', [-.75, 1.29, -.5], [-6, 1.75, -1.6], 66], room: ['Whole room', [.6, 1.55, 1.2], [-.6, 1.6, -2], 74], close: ['One of each, up close'] };
const LIGHTS = { sunrays: 'Sun rays', evening: 'Evening', late: 'Late night', last: 'Last call' };
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); document.body.prepend(renderer.domElement); const el = renderer.domElement; el.tabIndex = 0; el.setAttribute('aria-label', 'The office and the sea outside it. Drag, or use the arrow keys, to look around.');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 180); scene.background = new THREE.Color(0x0e4152);
let look = 'smooth', view = 'glass', light = 'sunrays', yaw = 0, pitch = 0, t = 71, last = 0, drag = null, spin = 0; const rooms = {}, seas = {}, tanks = {};
function place(kind) { return rooms[kind]; }
function tank(style) { // one of each, turning
  if (tanks[style]) return tanks[style]; const g = new THREE.Group(), items = []; g.visible = false; scene.add(g);
  const spots = [['clown', -1.6, .5, .95, -.6, 1.5], ['angel', -.52, .5, .95, .6, 1.5], ['tang', .56, .5, .95, -.6, .5], ['snapper', 1.65, .5, 1, .6, .5], ['silver', -1.55, -.5, .85, -.6, -.5], ['turtle', -.2, -.5, 1, .5, -.55], ['ray', 1.45, -.5, .85, .1, -1.5]];
  for (const [k, x, y, s, X, Y] of spots) { if (style === 'now' && (k === 'tang' || k === 'ray')) continue; if (style === 'now') { const src = rooms.now.cut[k]; if (!src) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, .5), new THREE.MeshBasicMaterial({ map: src, transparent: true, alphaTest: .4, side: THREE.DoubleSide })); m.scale.setScalar(s * .95); m.position.set(x, y, 0); g.add(m); items.push((a, t, tall) => { m.rotation.y = -a; m.position.set(tall ? X : x, tall ? Y : y, 0); }); continue; }
    const m = k === 'turtle' ? turtle(style) : k === 'ray' ? ray(style) : fish(k, style), mat = wet({ map: m.map, sun: [.35, 1, .55], swim: m.swim, flap: m.flap || 1, gloss: m.gloss, sheen: m.sheen, thin: m.thin || 0, fog: .01, lace: .4 }), c = crowd(m.geo, mat, 1); if (k === 'turtle') c.beat(0, 1.5); if (k === 'ray') c.beat(0, 1.3); g.add(c); items.push((a, t, tall) => { mat.uniforms.t.value = t; c.set(0, tall ? V(X, Y, 0) : V(x, y, 0), V(Math.cos(a), 0, Math.sin(a)), s); }); }
  g.turn = (a, t, tall) => items.forEach((f, i) => f(a + (i % 2 ? .5 : 0), t, tall)); return (tanks[style] = g);
}
function show() {
  const close = view === 'close'; for (const k in rooms) rooms[k].group.visible = !close && (k === 'now') === (look === 'now'); for (const k in tanks) tanks[k].visible = false; for (const k in seas) seas[k].group.visible = k === look;
  if (close) tank(look).visible = true; else if (look !== 'now') { (seas[look] ||= sea(rooms.solid, look)).group.visible = true; }
  scene.background.set(close ? 0x2a95a6 : 0x0e4152); for (const r of Object.values(rooms)) { const i = Object.keys(r.def.moods).indexOf(light); if (r.mood !== i) r.setMood(i)(1); }
  $('say').textContent = close ? (look === 'now' ? 'What the app has today. Drag to turn them, and they vanish edge on.' : `${LOOKS[look][1]} Drag to turn them.`) : `${LOOKS[look][1]} Drag to look around.`; $('lights').hidden = close; $('lights').style.display = close ? 'none' : '';
  for (const [id, now] of [['looks', look], ['views', view], ['lights', light]]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.k === now); size();
}
function face(v) { view = v; if (v !== 'close') { const [, a, b] = VIEWS[v], d = V(...b).sub(V(...a)).normalize(); yaw = Math.atan2(-d.x, -d.z); pitch = Math.asin(d.y); } else spin = .5; }
function size() { const w = el.clientWidth, h = el.clientHeight; if (w && h) { renderer.setSize(w, h, false); cam.aspect = w / h; } }
function draw() {
  const close = view === 'close'; if (close) { const tall = cam.aspect < 1, [w, h] = tall ? [2.5, 4.1] : [4.5, 2.15], half = Math.tan(15 * Math.PI / 180), d = Math.max(h / 2 / half, w / 2 / (half * cam.aspect)) + .5; cam.fov = 30; cam.position.set(0, .06 * d, d); cam.rotation.set(-.06, 0, 0); tanks[look].turn(spin, t, tall); }
  else { const [, at, , f] = VIEWS[view], s = calm.matches ? 0 : Math.sin(t * .5) * .13; cam.fov = cam.aspect < 1 ? Math.min(88, f * 1.3) : f; cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.position.set(at[0] + Math.cos(yaw) * s, at[1], at[2] - Math.sin(yaw) * s); const r = look === 'now' ? rooms.now : rooms.solid; for (const q of r.tick) q(t); if (look !== 'now') seas[look].tick(t); }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); renderer.render(scene, cam);
}
function frame(ms) { const dt = Math.min(.05, (ms - last) / 1000); last = ms; if (!calm.matches) { t += dt; if (!drag) spin += dt * .45; } draw(); }
el.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; if (view === 'close') spin -= dx * .012; else { yaw += dx * .0035; pitch = Math.max(-1.2, Math.min(1.3, pitch + dy * .0035)); } }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { drag = null; });
el.addEventListener('keydown', (e) => { const k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return; e.preventDefault(); if (view === 'close') spin += k[0] * .15; else { yaw += k[0] * .1; pitch = Math.max(-1.2, Math.min(1.3, pitch + k[1] * .08)); } }); new ResizeObserver(size).observe(el);
const buttons = (id, o, pick) => { for (const [k, v] of Object.entries(o)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = Array.isArray(v) ? v[0] : v; b.onclick = () => { pick(k); show(); }; $(id).append(b); } };
async function start() {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, [seal, oym] = await Promise.all([load(sealUrl), load(oymUrl), openLights(), openOtters(), ...['400 40px "Diplomata SC"', '400 40px "Special Elite"', '400 40px Lato', 'italic 400 40px Lato', '700 40px Lato', '900 40px Lato'].map((f) => document.fonts.load(f).catch(() => 0))]);
  for (const k of ['now', 'solid']) { await new Promise((ok) => setTimeout(ok, 30)); const r = rooms[k] = buildPlace('office', { seal, oym }); scene.add(r.group); if (k === 'now') { const maps = [...new Set(r.sea.children.filter((o) => o.material?.map?.image?.width === 256 && o.material.map.image.height === 128).map((o) => o.material.map))]; r.cut = { clown: maps[0], angel: maps[1], snapper: maps[2], silver: maps[3] }; } r.shine(renderer, scene); for (const o of r.def.otters) { const m = otter(o.name), g = m.g || m; g.position.set(...o.p); g.rotation.y = o.ry; r.group.add(g); } r.group.visible = false; }
  buttons('looks', LOOKS, (k) => { look = k; }); buttons('views', VIEWS, face); buttons('lights', LIGHTS, (k) => { light = k; }); size(); face('glass'); show(); draw(); document.body.classList.add('ready'); window.live = { draw, set: (o) => { if (o.look) look = o.look; if (o.light) light = o.light; if (o.view) face(o.view); if (o.t) t = o.t; show(); if (o.spin !== undefined) spin = o.spin; draw(); }, stop: () => renderer.setAnimationLoop(null) }; renderer.setAnimationLoop(frame);
}
start().catch((e) => { console.error(e); $('wait').textContent = 'The tank did not fill. Refresh to try again.'; });
