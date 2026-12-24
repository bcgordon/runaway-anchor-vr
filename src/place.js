import * as THREE from 'three';
import * as paint from './paint.js';
import * as pic from './pictures.js';
import * as posters from './posters.js';
import * as nk from './nookpics.js';
import { deep } from './deep.js';
import { PLACES } from './places/index.js';
import { hangPictures } from './room.js';
import { openWater } from './outside.js';

// Puts a place on screen: shapes from places/, light from light/, pictures from paint.js and pictures.js.
const packed = import.meta.glob('./light/*.bin', { query: '?inline', import: 'default', eager: true }), lights = {};
// The light files are gzipped, which more than halves the download. Open them all before building anything.
export const openLights = () => Promise.all(Object.entries(packed).map(async ([k, data]) => { const raw = Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0)); lights[k] = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }));
const once = (f) => { let v; return () => (v ??= f()); };
const TEX = {
  books: once(nk.books), quilt: once(nk.quilt), print: once(nk.print),
  wood: once(() => paint.wood(7, .22)), floor: once(() => paint.wood(8, .5)), velvet: once(paint.velvet), rug: once(paint.rug), clubRug: once(pic.clubRug), sleeves: once(pic.sleeves), spines: once(pic.spines),
  sand: once(() => pic.speck(.16, 5000, 2.2)), bark: once(() => paint.wood(16, .3)), sea: once(() => deep({ W: 512, H: 512, wreck: false })), reef: once(() => deep({ mirror: true, sun: .5, turtle: .385 })), bar: once(pic.barFromLobby), club: once(pic.clubFromLobby), beams: once(pic.beams),
  wide: once(() => deep({ W: 4096, H: 1172, sun: [.56, .2, .84, .37, .72, .05, .95], turtle: .42 })),
};
const SURFACES = { // map: texture. shine: how much of the room it reflects. blur: how soft that reflection is
  wood: { map: 'wood' }, floor: { map: 'floor' }, gloss: { map: 'wood', shine: .16, blur: 2.5 }, velvet: { map: 'velvet' }, leather: { shine: .07 }, plain: {}, glass: { shine: .22 }, brass: { shine: .42 }, metal: { shine: .35 }, anchor: { shine: .1 },
  vinyl: { shine: .16 }, rug: { map: 'rug' }, sleeves: { map: 'sleeves' }, spines: { map: 'spines' }, sand: { map: 'sand' }, bark: { map: 'bark' }, leaf: { both: true }, books: { map: 'books' }, quilt: { map: 'quilt' }, print: { map: 'print' }, drape: { map: 'velvet', both: true },
};
const linear = Float32Array.from({ length: 256 }, (_, i) => 65535 * (i / 255) ** 2.2), vec = (a) => `vec3(${a.map((n) => n.toFixed(2)).join(', ')})`;

// Reflections land where they should for the size of the room, and are softened the way varnish does it.
function polish(m, env, shine, blur, box) {
  m.envMap = env; m.combine = THREE.MixOperation; m.reflectivity = shine; m.needsUpdate = true; m.customProgramCacheKey = () => `polish${blur}${box.min}${box.max}`;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {\n  vAt = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vAt;
vec3 toWall(vec3 r) {
  ${box.min ? `vec3 d = max((${vec(box.max)} - vAt) / r, (${vec(box.min)} - vAt) / r);
  return vAt + r * max(0., min(d.x, min(d.y, d.z))) - ${vec(box.eye)};` : 'return r;'}
}
void main() {`).replace('#include <envmap_fragment>', THREE.ShaderChunk.envmap_fragment.replace(/textureCube\( envMap, (.*) \);/, `textureCube( envMap, envMapRotation * toWall( reflectVec ), ${blur.toFixed(1)} );`));
  };
}

const PICTURES = {
  seal: ({ seal }) => { const [c, g] = paint.canvas(600, 600); g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(300, 300, 298, 0, 7); g.fill(); g.drawImage(seal, 4, 4, 592, 592); return paint.texture(c); },
  oym: ({ oym }) => { const [c, g] = paint.canvas(960, 960); g.drawImage(oym, 0, 0, 960, 960); return paint.texture(c); },
  plank: () => paint.sign('', { lines: ['No bar here'], w: 1000, h: 300, size: 150, bg: '#b88450', fg: '#3a2212', border: false, font: 'Lato', weight: 900 }),
  toLobby: () => paint.sign('The Lobby', { w: 1290, h: 260, size: 130 }),
  toBar: () => paint.sign('The Runaway Anchor', { w: 1290, h: 260, size: 100 }),
  toClub: () => paint.sign('Own Your Media Club', { w: 1290, h: 260, size: 130, bg: '#f2ebd9', fg: '#1c1b19', font: 'Lato', weight: 900 }),
  player: pic.player, meters: pic.meters, flip: pic.flip, monitor: ({ seal }) => pic.monitor(seal), clock: pic.clock, ...Object.fromEntries(['sunburst', 'blue', 'mahogany', 'cedar', 'cherry'].map((k) => [k, pic.front(k)])), keysDark: () => pic.keys('#1f1d1b'), keysLight: () => pic.keys('#f3ead8'), mat: pic.deskMat, envelope: ({ seal }) => pic.envelope(seal), sheet: pic.sheetMusic, letters: posters.letters, enough: posters.findEnough, dumb: posters.goDumb, meet: posters.meetYourself, print1: () => pic.print(1), print2: () => pic.print(2), keys: pic.typeKeys,
};
const drawn = {};

export function buildPlace(name, images) {
  const def = PLACES[name](), parts = def.b.merge(), group = new THREE.Group(), shiny = [], pieces = {}, tick = [];
  group.name = name;
  const read = (mood) => lights[`./light/${name}${mood ? '@' + mood : ''}.bin`], moods = def.moods && Object.keys(def.moods), first = def.first ? moods.indexOf(def.first) : 0, light = read(moods?.[first]), lit = [], hung = []; let at = 0;
  for (const key of Object.keys(parts)) {
    if (key === 'ghost') continue; // only there to throw light
    const p = parts[key], g = new THREE.BufferGeometry(), col = new Uint16Array(p.pos.length), piece = key.includes(':') ? key.split(':')[0] : null, surface = key.split(':').at(-1), s = SURFACES[surface];
    for (let i = 0; i < col.length; i++) col[i] = linear[light[at + i]]; lit.push([col, at]); at += col.length;
    g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); if (s.map) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); if (s.shine) g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3)); g.setIndex(new THREE.BufferAttribute(p.idx, 1));
    const map = name === 'pit' && surface === 'rug' ? 'clubRug' : s.map, m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, map: map ? TEX[map]() : null, side: s.both ? THREE.DoubleSide : THREE.FrontSide })); m.name = key; if (s.shine) shiny.push([m.material, s.shine * (def.shine.amount || 1), s.blur || 3.5, ['flap', 'wheel'].includes(piece) ? { eye: def.shine.eye } : def.shine]); // a hidden door swings out of the room, so its reflections don't look for the walls
    if (piece) { const P = def.parts[piece].p; pieces[piece] ||= new THREE.Group(); pieces[piece].position.set(...P); g.translate(-P[0], -P[1], -P[2]); pieces[piece].add(m); group.add(pieces[piece]); } else group.add(m);
  }
  if (at !== light.length) console.warn(`${name} has changed since its light was worked out. Run: npm run bake -- ${name}`);

  const flat = (geo, map, o = {}) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, ...o })), add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; };
  let screen = null; for (const q of def.pics || []) { // portholes look out on their own bit of sea
    if (q.kind === 'port') { const g = new THREE.CircleGeometry(q.w / 2, 32), u = g.attributes.uv, x = .15 + Math.abs(q.p[2] * .37 + q.p[0]) % .5, y = .35; for (let i = 0; i < u.count; i++) if (q.view) u.setXY(i, q.at[0] + (u.getX(i) - .5) * q.w / 8.6, q.at[1] + (u.getY(i) - .5) * q.h / 2.15); else u.setXY(i, x + u.getX(i) * .28, y + u.getY(i) * .28); const m = add(flat(g, TEX[q.view || 'sea']()), ...q.p); m.rotation.set(...q.r, 'YXZ'); hung.push(m); continue; }
    const m = add(flat(new THREE.PlaneGeometry(q.w, q.h), drawn[q.kind] ||= PICTURES[q.kind](images), { transparent: true, color: q.kind === 'seal' ? 0xe8dcc8 : 0xffffff }), ...q.p); if (q.kind === 'monitor') screen = m; if (!['monitor', 'clock', 'toLobby'].includes(q.kind)) hung.push(m); m.lamplit = name === 'landing' || ['letters', 'enough', 'dumb', 'meet', 'sunburst', 'blue', 'mahogany', 'cedar', 'cherry', 'keys', 'envelope', 'meters', 'flip', 'oym'].includes(q.kind); m.rotation.set(...q.r, 'YXZ');
  }
  const rays = [], sea = new THREE.Group(); group.add(sea); // rays: sun rays that come and go with the lighting. sea: what is outside, which is left out when a hidden nook is seen from the room next to it
  if (def.aquarium) { // the sea all round, sun rays drifting through it, fish going past, and a few rays reaching into the room
    const { p, r, dir, clear } = def.aquarium, afloat = (m, ...at) => { sea.add(add(m, ...at)); return m; }, SPAN = (def.aquarium.span || 1.78) * Math.PI, near = def.aquarium.near || 4, dome = (r, n, m) => { const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - .5) * SPAN, e = -.5 + 2.0 * j / m; pos.push(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, -Math.cos(a) * Math.cos(e) * r); uv.push(i / n, Math.min(1, (e + .5) / 1.6)); if (i && j) { const q = i * (m + 1) + j, w = q - m - 1; idx.push(q, w, q - 1, w, w - 1, q - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }, glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide };
    hung.push(afloat(flat(dome(r, 64, 20), TEX.wide(), { side: THREE.DoubleSide }), ...p));
    if (def.aquarium.bed) { const [c, g] = paint.canvas(4, 4); g.fillStyle = '#1c5c6e'; g.fillRect(0, 0, 4, 4); hung.push(afloat(flat(new THREE.CircleGeometry(r * .9, 40).rotateX(-Math.PI / 2), paint.texture(c)), p[0], p[1] - r * .45, p[2])); } // for a window low enough to look down from
    const beams = TEX.beams(), far = afloat(flat(dome(r * .96, 48, 12), beams, glow), ...p); far.renderOrder = 1; rays.push([far, .34]); tick.push((t) => { beams.offset.x = Math.sin(t * .06) * .03; });
    const kinds = [pic.fish('#f08a3c', '#fdf0dc'), pic.fish('#f2c84a', '#2a4a6a'), pic.fish('#d8584a', '#f6dcc0'), pic.fish('#c8f0e4', '#8fdcd4')], swim = Array.from({ length: 18 }, (_, i) => { const f = afloat(flat(new THREE.PlaneGeometry(.6, .3), kinds[i % 4], { transparent: true, side: THREE.DoubleSide, alphaTest: .4 })); f.scale.setScalar(.6 + i * 5 % 7 * .09); hung.push(f); return [f, near + i * 7 % 10 * .24, 1.1 + i * 11 % 18 / 18 * 2.9, i * 2.4, (i % 3 ? 1 : -1) * (.035 + i % 5 * .01)]; });
    tick.push((t) => { for (const [f, r, y, a0, v] of swim) { const a = a0 + t * v; f.position.set(p[0] + Math.sin(a) * r, y + Math.sin(t * .6 + a0) * .12, p[2] + Math.cos(a) * r); f.rotation.y = a + (v > 0 ? 0 : Math.PI); if (clear) f.visible = Math.cos(a - clear[0]) < Math.cos(clear[1]); } }); // clear: a stretch of the way round where something else is, so no fish swims through it
  }
  if (def.shafts || def.aquarium?.shafts) { // rays of sun reaching into the room
    const { dir, at } = def.shafts || { dir: def.aquarium.dir, at: def.aquarium.shafts }, axis = new THREE.Vector3(...dir), L = 4.6, glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, soft = pic.shaft(), wide = new THREE.Vector3(), look = new THREE.Vector3(), mid = new THREE.Vector3();
    at.forEach(([x, z, w], i) => { const m = add(flat(new THREE.PlaneGeometry(w, L).translate(0, L / 2, 0), soft, glow), x, .02, z); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 5; rays.push([m, .15 + (i % 3) * .035]); // turns about its own length to face whoever is looking
      m.onBeforeRender = (_, __, camera) => { look.setFromMatrixPosition(camera.matrixWorld).sub(mid.copy(m.position).addScaledVector(axis, 1.6)); wide.crossVectors(axis, look).normalize(); look.crossVectors(wide, axis); m.matrixWorld.makeBasis(wide, axis, look).setPosition(m.position); }; });
  }
  const kinds = once(() => [pic.fish('#f08a3c', '#fdf0dc'), pic.fish('#f2c84a', '#2a4a6a'), pic.fish('#d8584a', '#f6dcc0'), pic.fish('#c8f0e4', '#8fdcd4')]);
  if (def.openWater) openWater({ flat, add, tick, hung, rays, sea: TEX.wide(), beams: TEX.beams(), kinds: kinds() });
  if (def.window) { // the big round window: the reef, and a few fish going by
    const { p, r } = def.window; hung.push(add(flat(new THREE.CylinderGeometry(r, r, r * 2, 40, 1, true, Math.PI / 2, Math.PI), TEX.reef(), { side: THREE.BackSide }), ...p));
    const swim = [0, 1, 2, 3, 4].map((i) => { const f = add(flat(new THREE.PlaneGeometry(1, .5), kinds()[i % 4], { transparent: true, side: THREE.DoubleSide, alphaTest: .4 })); hung.push(f); return (t) => { const a = t * (.13 + i * .02) + i * 1.7, s = .3 + i * .06; f.position.set(p[0] + Math.sin(a) * 1.9, p[1] - .9 + i * .45 + Math.sin(t * .5 + i) * .08, p[2] - .3 - i * .25); f.scale.set(s * Math.max(-1, Math.min(1, Math.cos(a) * 7)), s, 1); }; }); tick.push((t) => { for (const f of swim) f(t); }); for (const f of swim) f(0);
  }
  if (def.helmet) { // glass over the diving helmet's windows, and three small fish that live in it
    const { p, r, wins } = def.helmet, [c, g] = paint.canvas(128, 128), q = g.createLinearGradient(0, 0, 128, 110); for (const [t, a] of [[0, .04], [.28, .06], [.34, .34], [.44, .26], [.48, .05], [.6, .14], [.66, .04], [1, .04]]) q.addColorStop(t, `rgba(240,255,252,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const pane = paint.texture(c);
    for (const [a, w] of wins) { const d = Math.sqrt(r * r - w * w) + .026, m = add(flat(new THREE.CircleGeometry(w, 36), pane, { transparent: true, depthWrite: false }), p[0] + Math.sin(a) * d, p[1], p[2] + Math.cos(a) * d); m.rotation.y = a; m.renderOrder = 3; }
    const swim = [[.1, .035, .52, 0], [.085, -.012, -.44, 2.2], [.115, .068, .36, 4.1], [.07, .02, -.6, 5.2]].map(([R, y, v, a0], i) => { const f = add(flat(new THREE.PlaneGeometry(.052, .026), kinds()[i], { transparent: true, side: THREE.DoubleSide, alphaTest: .4 })); return (t) => { const a = a0 + t * v; f.position.set(p[0] + Math.sin(a) * R, p[1] + y + Math.sin(t * 1.3 + a0) * .008, p[2] + Math.cos(a) * R); f.rotation.y = a + (v > 0 ? 0 : Math.PI); }; }); tick.push((t) => { for (const f of swim) f(t); }); for (const f of swim) f(0);
  }
  if (def.skylight) { const s = add(flat(new THREE.CircleGeometry(def.skylight.r, 48).rotateX(Math.PI / 2), pic.above()), 0, def.skylight.y, 0), swim = [0, 1, 2].map((i) => { const f = flat(new THREE.PlaneGeometry(.42, .21).rotateX(Math.PI / 2), pic.fish('#1d6a7a', '#1d6a7a'), { transparent: true, opacity: .75 }); f.position.y = -.02 - i * .004; s.add(f); return f; }); tick.push((t) => swim.forEach((f, i) => { const a = t * (.16 + i * .04) + i * 2.1, r = .55 + i * .22; f.position.x = Math.cos(a) * r; f.position.z = Math.sin(a) * r; f.rotation.y = -a - Math.PI / 2; })); }
  if (def.column) { const { r1, y0, y1 } = def.column, [c, g] = paint.canvas(256, 256), im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 128 - 1, e = Math.max(0, 1 - Math.abs(u) ** 2.2) ** 1.6, v = .72 + .28 * Math.sin(u * 9 + 1) * Math.sin(u * 23); im.data.set([190, 255, 238, 255 * v * e * (1 - y / 255) ** .7 * .5], (y * 256 + x) * 4); } g.putImageData(im, 0, 0); // daylight falling down the book tower
    const m = add(flat(new THREE.PlaneGeometry(r1 * 2.3, y1 - y0), paint.texture(c), { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, (y0 + y1) / 2, 0), look = new THREE.Vector3(); m.renderOrder = 5; rays.push([m, 1]); m.onBeforeRender = (_, __, camera) => { look.setFromMatrixPosition(camera.matrixWorld); m.parent.worldToLocal(look); m.rotation.y = Math.atan2(look.x, look.z); m.updateMatrixWorld(); }; }
  let turning = null; if (def.record) { const { p, s } = def.record, disc = new THREE.Group(); disc.position.set(...p); group.add(disc); disc.add(flat(new THREE.RingGeometry(.05 * s, .15 * s, 56).rotateX(-Math.PI / 2), pic.grooves())); const l = flat(new THREE.CircleGeometry(.053 * s, 36).rotateX(-Math.PI / 2), pic.label()); l.position.y = .002; disc.add(l); const sheen = add(flat(new THREE.CircleGeometry(.15 * s, 48).rotateX(-Math.PI / 2), pic.sheen(), { transparent: true, opacity: .5, depthWrite: false }), p[0], p[1] + .001, p[2]); sheen.renderOrder = 1; turning = { disc, label: l, sheen }; }
  if (def.kind === 'sunset') group.add(pic.evening());
  if (def.kind === 'ride') {
    const water = add(flat(new THREE.CylinderGeometry(33, 33, 60, 40, 1, true), (() => { const [c, g] = paint.canvas(16, 1024), q = g.createLinearGradient(0, 0, 0, 1024); [[0, '#c8fff0'], [.34, '#7fe0d8'], [.6, '#2f9fae'], [.85, '#17586c'], [1, '#124a5e']].forEach(([t, k]) => q.addColorStop(t, k)); g.fillStyle = q; g.fillRect(0, 0, 16, 1024); return paint.texture(c); })(), { side: THREE.BackSide }), 0, 2, 0); pieces.sea.attach(water);
    const kinds = [pic.fish('#f08a3c', '#fdf0dc'), pic.fish('#f2c84a', '#2a4a6a'), pic.fish('#d8584a', '#f6dcc0'), pic.fish('#c8f0e4', '#8fdcd4')], shoal = [];
    for (let i = 0; i < 46; i++) { const f = flat(new THREE.PlaneGeometry(.9, .45), kinds[i % 4], { transparent: true, side: THREE.DoubleSide, alphaTest: .4 }); f.userData = { r: 3.2 + (i * 7 % 10) * .55, y: -9.5 - (i * 13 % 46) / 46 * 14, a: i * 2.4, v: (i % 2 ? 1 : -1) * (.05 + i % 5 * .015) }; pieces.sea.add(f); shoal.push(f); }
    const old = flat(new THREE.PlaneGeometry(3, 1.75), pic.turtle(), { transparent: true, side: THREE.DoubleSide, alphaTest: .4 }); old.userData = { r: 4.6, y: -14, a: 3.0, v: .07 }; pieces.sea.add(old); shoal.push(old);
    tick.push((t) => shoal.forEach((f) => { const u = f.userData, a = u.a + t * u.v; f.position.set(Math.sin(a) * u.r, u.y + Math.sin(t * .7 + u.a) * .15, Math.cos(a) * u.r); f.rotation.y = a + (u.v > 0 ? 0 : Math.PI); }));
  }
  const place = { name, def, group, sea, turning, monitor: screen, hung, sleeves: group.getObjectByName('sleeves'), pieces, tick, stools: def.seats, solids: def.b.solids, blocks: def.b.blocks, doors: def.doors, spots: def.spots, ground: def.ground, env: null, tone: () => new THREE.Color(name === 'island' ? 0xffe6cc : 0xffffff) }; // tone: the light on anything carried into the room
  if (name === 'bar') Object.assign(place, hangPictures(group, images, { reef: TEX.reef(), sea: TEX.sea() }, hung));

  // Takes one look round, and gives it to everything polished as its reflection.
  place.shine = (renderer, scene) => {
    if (place.env) return; const target = new THREE.WebGLCubeRenderTarget(name === 'bar' ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(.1, 200, target); eye.position.set(...def.shine.eye); eye.update(renderer, scene); place.env = target.texture;
    for (const [m, shine, blur, box] of shiny) polish(m, target.texture, shine, blur, box);
    let next; place.look = () => { // take the new look into a second picture, since the one in use can't be drawn into
      next ||= target.clone(); const was = eye.renderTarget, now = next; eye.renderTarget = now; eye.update(renderer, scene); next = was; place.env = now.texture; group.traverse((o) => { if (o.material?.envMap) o.material.envMap = now.texture; }); // glasses standing in the room too
    };
  };
  if (moods) { // lighting you can change: the light for each mood was worked out ahead of time, so this only blends from one to the next
    const files = { [moods[first]]: light }, dial = def.dial, n = moods.length, face = pic.dial(moods.map((k) => def.moods[k].name), moods.map((k) => def.moods[k].face)), plate = new THREE.Group(); plate.position.set(...dial.p); plate.rotation.set(dial.tip, dial.ry, 0, 'YXZ'); group.add(plate);
    const board = flat(new THREE.CircleGeometry(dial.r, 48), face); board.position.z = .003; plate.add(board); const k = dial.r / .18, hand = new THREE.Mesh(new THREE.ConeGeometry(.018, .055, 4).scale(1, 1, .3).translate(0, .053, 0).scale(k, k, 1), new THREE.MeshBasicMaterial({ color: 0xc8442b })); hand.position.z = .008; plate.add(hand); const turnTo = (i) => -((i + .5) / n) * Math.PI * 2; hand.rotation.z = turnTo(first); place.tone = () => lamplit(moods[place.mood]); place.tint = (m) => { hung.push(m); m.material.color.copy(m.lamplit ? lamplit(moods[place.mood]) : tint(moods[place.mood])); return m; }; place.dialBoard = board; place.mood = first;
    place.moodNames = moods.map((k) => def.moods[k].name); place.moodAt = (uv) => { const a = Math.atan2(uv.x - .5, uv.y - .5); return Math.floor(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * n); };
    const tint = (k) => new THREE.Color().setRGB(...def.moods[k].dim, THREE.SRGBColorSpace), warm = new THREE.Color(0xfff4e2), lamplit = (k) => tint(k).lerp(warm, .3 + .5 * (def.moods[k].lamps ?? 0)); // a poster under its own lamp stays brighter than the room
    for (const m of hung) m.material.color.copy(m.lamplit ? lamplit(moods[first]) : tint(moods[first])); const beam = (v) => { for (const [m, o] of rays) { m.material.opacity = o * v; m.visible = v > .001; } }; beam(def.moods[moods[first]].rays);
    const print = (k) => def.moods[k].print ?? 1; place.setMood = (i) => { const p0 = print(moods[place.mood]), p1 = print(moods[i]), from = lit.map(([c]) => c.slice()), to = files[moods[i]] ||= read(moods[i]), d0 = tint(moods[place.mood]), d1 = tint(moods[i]), l0 = lamplit(moods[place.mood]), l1 = lamplit(moods[i]), h0 = hand.rotation.z, h1 = turnTo(i), r0 = def.moods[moods[place.mood]].rays, r1 = def.moods[moods[i]].rays; place.mood = i; return (t) => { lit.forEach(([c, at], k) => { const f = from[k]; for (let j = 0; j < c.length; j++) c[j] = f[j] + (linear[to[at + j]] - f[j]) * t; }); group.traverse((o) => { if (o.geometry?.attributes.color) o.geometry.attributes.color.needsUpdate = true; }); for (const m of hung) m.material.color.lerpColors(m.lamplit ? l0 : d0, m.lamplit ? l1 : d1, t); for (const [m, k] of place.prints || []) { m.userData.lit = k * (p0 + (p1 - p0) * t); if (m.parent === group) m.material.color.setScalar(m.userData.lit); } hand.rotation.z = h0 + (h1 - h0) * t; beam(r0 + (r1 - r0) * t); if (t === 1) place.look?.(); }; };
  }
  return place;
}
