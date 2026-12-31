import * as THREE from 'three';
import * as paint from './paint.js';
import * as pic from './pictures.js';
import * as posters from './posters.js';
import * as nk from './nookpics.js'; import { sheet, stocked } from './spines.js'; import { rearrange } from './shelving.js'; import { onShelf } from './shelf.js';
import { deep } from './deep.js';
import { PLACES } from './places/index.js';
import { hangPictures } from './room.js';
import { playerTop } from './playertops.js';
import { openWater } from './outside.js';
import { allRound, pastPortholes, behindAnchor, ridePast, slidePast, inHelmet, overhead, campus } from './sea/life.js';
import { MENU } from './menu.js'; import { makeDrink } from './drink.js';
import { honeyed } from './sea/honey.js'; import { panes } from './bow.js';
import * as slabs from './worlds/surfaces.js'; import * as rec from './recpics.js'; import { liquorLabels } from './liquorpics.js';
import { lookout } from './sea/lookout.js';
import { lightAt } from './lightat.js'; import { withLamps, LOW } from './lamps.js'; import * as tiffany from './tiffany.js';
import { thinned, tiled } from './thin.js'; import { openWater as openSea, tidal, CUTS } from './sea/open.js'; import { heights } from './sea/over.js'; import { windows } from './sea/windows.js';
import { sundown } from './sundown.js'; import { FIRST } from './moods.js'; import { settle } from './lean.js'; import { plate } from './framed.js';

// Puts a place on screen: shapes from places/, light from light/, pictures from paint.js and pictures.js.
// The light files are gzipped, which more than halves the download. There is one for each lighting of each room, and together they are big, so only what is showing is fetched and kept.
const FILES = import.meta.glob('./light/*.bin', { query: '?url', import: 'default', eager: true }), lights = {}, coming = {}; // lights: what is unpacked now. coming: what is on its way
// The names change with what is in them, so a file the browser already has is still good, however old. But it keeps a bad answer just as long: a "not found" from the minute a new version was going up, say, and then refreshing never helps. So if the kept one is no good, it is asked for afresh, which also puts the good one in its place.
const unzipped = async (k, cache) => { try { const r = await fetch(FILES[k], { cache }); if (!r.ok) throw new Error(r.status); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) { throw new Error(`${k.slice(8)}: ${e.message}`); } };
const fetchLight = (k) => (lights[k] ? Promise.resolve() : (coming[k] ||= (async () => { const whole = k.replace('-near', ''), other = whole !== k && fetchLight(whole), v = await unzipped(k, 'force-cache').catch(() => unzipped(k, 'reload')); if (other) { await other; const a = lights[whole]; if (!a) throw new Error(`${k}: ${whole} has gone`); for (let i = 0; i < v.length; i++) v[i] += a[i]; } lights[k] = v; })().finally(() => { delete coming[k]; }))); // `-near`: only what differs from the first way the place is set out
const fetchAll = (names) => Promise.all(names.map((n) => fetchLight(`./light/${n}.bin`)));
const lampFile = (room, lamp, mood) => { const f = `./light/${room}~${lamp}`; return FILES[`${f}@${mood}.bin`] ? `${f}@${mood}.bin` : `${f}.bin`; }, wiresOf = (room) => [...new Set(Object.keys(FILES).filter((f) => f.startsWith(`./light/${room}~`)).map((f) => f.slice(9 + room.length, -4).split('@')[0]))], lampsOf = (room, mood) => wiresOf(room).map((k) => lampFile(room, k, mood).slice(8, -4)); // the lamps you can press, whose light is apart from the room's: lamps.js
// What every room looks like when you first come in. openLights: all there has to be before the island is put together. fetchLights: the hidden rooms' and the open sea's, after the rest so that nobody is kept waiting.
export const openLights = async () => { await fetchAll(['island@sunset', 'island-near@sunset', 'burrow', 'ride', ...lampsOf('office', FIRST), ...['landing', 'bar', 'pit', 'office', 'berth', 'well'].map((n) => `${n}@${FIRST}`)]); };
export const openLight = (name) => fetchAll([`${name}@${FIRST}`]); // for an app of one room: src/oym/main.js
export const unpacked = () => Object.keys(lights).map((k) => k.slice(8, -4)); // which light is being kept, for the checks
export const fetchLights = () => fetchAll([...['shell', 'patio', 'lodge', 'garden', 'tower', 'rec'].map((n) => `${n}@${FIRST}`), ...lampsOf('rec', FIRST), 'dive']);
const once = (f, still = true) => { let v; return () => (v ??= still ? settle(f()) : f()); }; // still: nothing paints on it again, so its canvas can go
const TEX = {
  tiffany: once(tiffany.glass), labels: once(rec.labels), panel: once(rec.panel), arcade: once(rec.arcade), spirits: once(liquorLabels), paver: once(slabs.paver), brick: once(slabs.brick), plaid: once(slabs.plaid), tatami: once(slabs.tatami), heaven: once(slabs.heaven), damask: once(slabs.damask), lozenge: once(slabs.lozenge),
  top_oym: once(() => playerTop('oym'), false), top_type: once(() => playerTop('type'), false),
  books: once(() => sheet('books'), false), cases: once(() => sheet('cases'), false), spines: once(() => sheet('spines'), false), quilt: once(nk.quilt), print: once(nk.print),
  wood: once(() => paint.wood(7, .22)), floor: once(() => paint.wood(8, .5)), velvet: once(paint.velvet), rug: once(paint.rug), clubRug: once(pic.clubRug), persian: once(pic.persian), carpet: once(pic.carpet), sleeves: once(pic.sleeves, false),
  sand: once(() => pic.speck(.16, 5000, 2.2)), bark: once(() => paint.wood(16, .3)), reef: once(() => deep({ mirror: true, sun: .5 })), open: once(() => deep({ mirror: true, sun: .5, reef: false })), beams: once(pic.beams),
  wide: once(() => deep({ W: 2048, H: 586, reef: false, sun: [.56, .2, .84, .37, .72, .05, .95] })),
};
const SURFACES = { // map: texture. shine: how much of the room it reflects. blur: how soft that reflection is
  wood: { map: 'wood' }, floor: { map: 'floor' }, gloss: { map: 'wood', shine: .16, blur: 2.5 }, velvet: { map: 'velvet' }, leather: { shine: .07 }, hide: { shine: .1, blur: 3 }, plain: {}, glass: { shine: .22 }, brass: { shine: .42 }, metal: { shine: .35 }, anchor: { shine: .1 },
  vinyl: { shine: .16 }, rug: { map: 'rug' }, carpet: { map: 'carpet' }, sleeves: { map: 'sleeves' }, spines: { map: 'spines' }, sand: { map: 'sand' }, bark: { map: 'bark' }, leaf: { both: true }, coral: { both: true }, ...Object.fromEntries(['landing', 'bar', 'office', 'dome', 'pit'].map((k) => [`pane_${k}`, {}])), // the windows, seen from the sea: src/sea/windows.js
  books: { map: 'books' }, cases: { map: 'cases', shine: .03, blur: 4 }, quilt: { map: 'quilt' }, print: { map: 'print' }, drape: { map: 'velvet', both: true },
  pearl: { shine: .025, blur: 5 }, pale: { shine: .16, blur: 3 }, inlay: { shine: .3, blur: 3 }, paver: { map: 'paver' }, brick: { map: 'brick' }, plaid: { map: 'plaid', both: true }, tatami: { map: 'tatami' }, heaven: { map: 'heaven' }, damask: { map: 'damask' }, lozenge: { map: 'lozenge', both: true }, // the hidden room and its spaces
  flask: { shine: .12 }, spirits: { map: 'spirits' }, // BC's own bottles in the bar, and their labels: liquor.js
  tiffany: { map: 'tiffany', shine: .05, blur: 2 }, // stained glass
  ebony: { shine: .07, blur: 3 }, // the piano. Black shows every reflection, so it has less than half of what waxed wood has
  shag: {}, panel: { map: 'panel' }, paint: {}, labels: { map: 'labels' }, arcade: { map: 'arcade', shine: .05, blur: 2 }, // the den
  verdigris: { shine: .2, blur: 2 }, fern: {}, // the green metal of the den's rain lamp, and its garden
  enamel: { shine: .08 }, chrome: { shine: .5, blur: 1.2 }, top_oym: { map: 'top_oym', shine: .025, blur: 1.5 }, top_type: { map: 'top_type', shine: .025, blur: 1.5 }, // the record players
};
const linear = Float32Array.from({ length: 256 }, (_, i) => 65535 * (i / 255) ** 2.2), vec = (a) => `vec3(${a.map((n) => n.toFixed(2)).join(', ')})`;

// Reflections land where they should for the size of the room, and are softened the way varnish does it.
// box.calm: a corner of the room, { min, max, k }, where the polish is worn down to k of what it is elsewhere
// away: where the room stands, when you see it from the next one (src/ajar.js)
function polish(m, env, shine, blur, box, away) {
  m.envMap = env; m.combine = THREE.MixOperation; m.reflectivity = shine; m.needsUpdate = true; m.customProgramCacheKey = () => `polish${blur}${box.min}${box.max}${!!box.calm}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.roomAt = away; sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform vec3 roomAt; varying vec3 vAt;\nvoid main() {\n  vAt = (modelMatrix * vec4(position, 1.)).xyz - roomAt;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vAt;
vec3 toWall(vec3 r) {
  ${box.min ? `vec3 d = max((${vec(box.max)} - vAt) / r, (${vec(box.min)} - vAt) / r);
  return vAt + r * max(0., min(d.x, min(d.y, d.z))) - ${vec(box.eye)};` : 'return r;'}
}
void main() {`).replace('#include <envmap_fragment>', THREE.ShaderChunk.envmap_fragment.replace(/textureCube\( envMap, (.*) \);/, `textureCube( envMap, envMapRotation * toWall( reflectVec ), ${blur.toFixed(1)} );`).replaceAll('specularStrength * reflectivity', box.calm ? `specularStrength * reflectivity * (all(greaterThan(vAt, ${vec(box.calm.min)})) && all(lessThan(vAt, ${vec(box.calm.max)})) ? ${box.calm.k.toFixed(2)} : 1.)` : 'specularStrength * reflectivity'));
  };
}

// Leaves round holes in a wall, for portholes you can really see out of. Only what is behind the pane goes, so whatever stands in front of it stays whole.
function pierce(m, holes) {
  const n = new THREE.Vector3(), cuts = holes.map(({ p, r, w }) => { n.set(0, 0, 1).applyEuler(new THREE.Euler(...r, 'YXZ')); return `p = vAt - ${vec3(p)}; a = dot(p, ${vec3(n.toArray())}); if (a < 0. && a > -.4 && dot(p, p) - a * a < ${((w / 2) ** 2).toFixed(4)}) discard;`; });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {\n  vAt = position;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vAt;\nvoid main() {\n  vec3 p; float a;\n  ${cuts.join('\n  ')}`); }; m.customProgramCacheKey = () => `pierce${cuts.length}`;
}
// Fades a surface into the water the further off it is, the way src/sea/kit.js does it for what lives there.
const SEA = 0x1f8c9c;
function misty(m, thick) {
  const c = new THREE.Color(SEA); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {\n  vAt = (modelMatrix * vec4(position, 1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {').replace('#include <opaque_fragment>', `#include <opaque_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, ${vec3(c.toArray())}, 1. - exp(-max(0., distance(cameraPosition, vAt) - 3.) * ${thick.toFixed(4)}));`); }; m.customProgramCacheKey = () => `misty${thick}`;
}
const vec3 = (a) => `vec3(${a.map((v) => v.toFixed(4)).join(', ')})`;

const PHOTOS = Object.fromEntries(Object.entries(import.meta.glob('./photos/*.webp', { eager: true, query: '?url', import: 'default' })).map(([f, url]) => [`photo${f.match(/(\d+)\.webp$/)[1]}`, url])); // the photo wall in the den: scripts/photos.mjs
const PICTURES = {
  inkhills: slabs.inkhills,
  seal: ({ seal }) => { const [c, g] = paint.canvas(600, 600); g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(300, 300, 298, 0, 7); g.fill(); g.drawImage(seal, 4, 4, 592, 592); return paint.texture(c); },
  oym: ({ oym }) => { const [c, g] = paint.canvas(960, 960); g.drawImage(oym, 0, 0, 960, 960); return paint.texture(c); },
  boat: () => pic.lettering([['Take It Slow', 1]], 1200, 240, '#1f4550'), bow: () => pic.lettering([['Take It Slow', 1.1]], 1000, 187, '#1f4550'), limes: () => pic.lettering([['SEND', 1.25], ['LIMES', 1.25]], 900, 900, '#9c3a2a', true),
  plank: () => paint.sign('', { lines: ['No bar here'], w: 1000, h: 300, size: 150, bg: '#b88450', fg: '#3a2212', border: false, font: 'Lato', weight: 900 }),
  toBar: () => paint.sign('The Runaway Anchor', { w: 1290, h: 260, size: 100, under: 'Est. 2023' }),
  toSea: () => plate(['Dive'], .38),
  cabinet: () => plate(['Great-Grandma’s', 'Liquor Cabinet'], .286),
  pane: () => { const [c, g] = paint.canvas(256, 256), q = g.createLinearGradient(0, 40, 256, 216); for (const [t, a] of [[0, .03], [.2, .05], [.26, .2], [.36, .15], [.4, .04], [.62, .05], [.68, .16], [.72, .05], [1, .03]]) q.addColorStop(t, `rgba(255,244,226,${a})`); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return paint.texture(c); }, // glass in a cabinet's doors
  ...Object.fromEntries(Object.entries(PHOTOS).map(([k, url]) => [k, () => { const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }])), display: rec.display, player: pic.player, meters: pic.meters, flip: pic.flip, harp: pic.harp, longcase: pic.longcase, monitor: ({ seal }) => pic.monitor(seal), clock: pic.clock, ...Object.fromEntries(['sunburst', 'blue', 'mahogany', 'cedar', 'cherry'].map((k) => [k, pic.front(k)])), keysDark: () => pic.keys('#1f1d1b'), keysLight: () => pic.keys('#f3ead8'), mat: pic.deskMat, envelope: ({ seal }) => pic.envelope(seal), sheet: pic.sheetMusic, letters: posters.letters, enough: posters.findEnough, dumb: posters.goDumb, meet: posters.meetYourself, print1: () => pic.print(1), keys: pic.typeKeys,
};
const drawn = {}, LIVE = ['monitor', 'clock', 'display', ...Object.keys(PHOTOS)]; // LIVE: what is painted on again, or copied from, or never was a canvas

export function buildPlace(name, images) {
  const def = PLACES[name](), parts = def.b.merge(), group = new THREE.Group(), shiny = [], pieces = {}, tick = [], gloss = [];
  group.name = name; group.userData.place = true; def.b.bins = {}; // every shape it was put together from, now that they are in `parts`. They took more memory than everything else in the room
  const file = (mood, plan) => `./light/${name}${plan && plan !== def.plans[0] ? '-' + (moods && !def.near ? plan : 'near') : ''}${mood ? '@' + mood : ''}.bin`, wires = Object.keys(def.lamps || {}), level = Object.fromEntries(wires.map((k) => [k, LOW])), mixed = {}, read = (mood, plan) => (wires.length ? mixed[mood] ||= withLamps(lights[file(mood)], wires.filter((k) => level[k]).map((k) => [lights[lampFile(name, k, mood)], ...(level[k] === LOW ? def.lamps[k].soft(def.moods[mood]) : [1, 1])]), def.moods[mood].deep) : lights[file(mood, plan)]), sets = {}, moods = def.moods && Object.keys(def.moods), first = moods ? Math.max(0, moods.indexOf(FIRST)) : 0, light = read(moods?.[first]), glow = moods && (def.tone || lightAt(def, parts, read)), lit = [], hung = []; let at = 0; // glow: the light at any spot, for what moves about
  const buffed = (piece, surface) => { const k = def.parts?.[piece]?.shine; return k?.[surface] ?? (typeof k === 'number' ? k : def.shine.amount ?? 1); }; // how much of its polish a surface has here: a piece can have its own, for everything or by surface
  const after = def.near && read(moods?.[first], def.plans[1]); // what is only there set out the second way has its light from that
  for (const key of Object.keys(parts)) {
    if (key === 'ghost') continue; // only there to throw light
    const p = parts[key], g = new THREE.BufferGeometry(), col = new Uint16Array(p.pos.length), front = key.includes(':') ? key.split(':')[0] : null, set = def.plans?.includes(front) ? front : null, piece = set ? null : front, surface = key.split(':').at(-1), s = SURFACES[surface];
    const own = after && set === def.plans[1] ? after : light; for (let i = 0; i < col.length; i++) col[i] = linear[own[at + i]]; const tones = new THREE.BufferAttribute(col, 3, true); lit.push([col, at, tones, set]); at += col.length;
    g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('color', tones); if (s.map) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); if (s.shine) g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3)); g.setIndex(new THREE.BufferAttribute(p.idx, 1));
    const map = surface === 'rug' ? { pit: 'clubRug', oym: 'clubRug', office: 'persian' }[name] || 'rug' : s.map, m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, map: map ? TEX[map]() : null, side: s.both ? THREE.DoubleSide : THREE.FrontSide })); m.name = key; if (key === 'plain' && def.pics?.some((q) => q.view)) pierce(m.material, def.pics.filter((q) => q.view)); if (s.shine) shiny.push([m.material, s.shine * (buffed(piece, surface)), s.blur || 3.5, ['flap', 'wheel'].includes(piece) || def.parts?.[piece]?.shine ? { eye: def.shine.eye } : def.shine]); // a hidden door swings out of the room, and the Music Room lies beyond it, so their reflections don't look for the walls
    const less = (o) => (o?.cells[surface] ? thinned(m, { ...o, cell: o.cells[surface] }) : m);
    if (piece) { const P = def.parts[piece].p; pieces[piece] ||= new THREE.Group(); pieces[piece].position.set(...P); g.translate(-P[0], -P[1], -P[2]); pieces[piece].add(less(def.thin?.[piece])); group.add(pieces[piece]); } else group.add(less(def.thin?.room));
    if (set) { (sets[set] ||= []).push(m); m.visible = set === def.plans[0]; } gloss.push([m.material, s.shine * (buffed(piece, surface)) || 0]);
  }
  if (def.backs) { const geo = Object.fromEntries(['books', 'cases'].map((k) => [k, group.getObjectByName(k)?.geometry])), stock = () => rearrange(def.backs, geo, stocked()); stock(); onShelf(stock); } // the visitor's own titles, or the made-up ones
  if (at !== light.length) console.warn(`${name} has changed since its light was worked out. Run: npm run bake -- ${name}`);

  const flat = (geo, map, o = {}) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, ...o })), add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; };
  let screen = null; for (const q of def.pics || []) {
    if (q.kind === 'port' && q.view) { const tube = add(new THREE.Mesh(new THREE.CylinderGeometry(q.w / 2, q.w / 2, .13, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.06), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: pic.tunnel() })), ...q.p); tube.name = 'porthole'; hung.push(tube); tube.rotation.set(...q.r, 'YXZ'); continue; } // the wall is open here: see pierce
    const m = add(flat(new THREE.PlaneGeometry(q.w, q.h), drawn[q.kind] ||= LIVE.includes(q.kind) ? PICTURES[q.kind](images) : settle(PICTURES[q.kind](images)), { transparent: true, color: q.kind === 'seal' ? 0xe8dcc8 : 0xffffff }), ...q.p); if (q.kind === 'monitor') screen = m; if (q.kind === 'display') m.name = 'display'; if (!['monitor', 'clock', 'toLobby', 'display'].includes(q.kind)) hung.push(m); if (q.kind.startsWith('photo')) m.gain = 1.6; if (q.kind === 'cabinet') m.gain = 1.5; m.lamplit = name === 'landing' || (name === 'island' && q.kind === 'seal') || ['letters', 'enough', 'dumb', 'meet', 'sunburst', 'blue', 'mahogany', 'cedar', 'cherry', 'keys', 'envelope', 'meters', 'flip', 'oym', 'longcase', 'cabinet', 'toSea'].includes(q.kind) || q.kind.startsWith('photo'); if (q.set) { m.name = `${q.set}:picture`; const set = q.set.split(':')[0]; (sets[set] ||= []).push(m); m.visible = set === def.plans[0]; } if (q.piece) pieces[q.piece].add(m), m.position.sub(pieces[q.piece].position); // a picture on something that swings goes with it
    if (q.kind === 'harp') m.spot = new THREE.Vector3(q.p[0], q.p[1] + .04, q.p[2]); // the strings lie inside the piano, so they are as dark as it is
    m.rotation.set(...q.r, 'YXZ');
  }
  const rays = [], sea = new THREE.Group(), ctx = { parent: group, hung, tick }, honey = { value: 0 }, outside = (from) => hung.slice(from).forEach((m) => { m.wet = true; }), dry = hung.length; group.add(sea); // rays: sun rays that come and go with the lighting. sea: what is outside, which is left out when a hidden nook is seen from the room next to it
  if (def.aquarium) { // the sea all round, sun rays drifting through it, everything that lives in it, and a few rays reaching into the room
    const { p, r, dir } = def.aquarium, afloat = (m, ...at) => { sea.add(add(m, ...at)); return m; }, SPAN = (def.aquarium.span || 1.78) * Math.PI, dome = (r, n, m) => { const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - .5) * SPAN, e = -.5 + (def.aquarium.top ? 2.071 : 2) * j / m; pos.push(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, -Math.cos(a) * Math.cos(e) * r); uv.push(i / n, Math.min(1, (e + .5) / 1.6)); if (i && j) { const q = i * (m + 1) + j, w = q - m - 1; idx.push(q, w, q - 1, w, w - 1, q - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }, glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide };
    hung.push(afloat(flat(dome(r * 3.4, 64, 20), TEX.wide(), { side: THREE.DoubleSide }), ...p));
    const beams = TEX.beams(), far = afloat(flat(dome(r * .96, 48, 12), beams, glow), ...p); far.renderOrder = 1; far.name = 'sea beams'; rays.push([far, .34]); tick.push((t) => { beams.offset.x = Math.sin(t * .06) * .03; });
    allRound(name, { ...ctx, parent: sea }, def.aquarium);
  }
  if (def.shafts || def.aquarium?.shafts) { // rays of sun reaching into the room
    const { dir, at } = def.shafts || { dir: def.aquarium.dir, at: def.aquarium.shafts }, axis = new THREE.Vector3(...dir), L = 4.6, glow = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, soft = pic.shaft(), wide = new THREE.Vector3(), look = new THREE.Vector3(), mid = new THREE.Vector3(), root = new THREE.Vector3();
    at.forEach(([x, z, w], i) => { const m = add(flat(new THREE.PlaneGeometry(w, L).translate(0, L / 2, 0), soft, glow), x, .02, z); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 5; rays.push([m, .15 + (i % 3) * .035]); // turns about its own length to face whoever is looking
      m.onBeforeRender = (_, __, camera) => { look.setFromMatrixPosition(camera.matrixWorld).sub(mid.copy(root.copy(m.position).add(group.position)).addScaledVector(axis, 1.6)); wide.crossVectors(axis, look).normalize(); look.crossVectors(wide, axis); m.matrixWorld.makeBasis(wide, axis, look).setPosition(root); }; });
  }
  if (def.openWater) openWater({ flat, add, tick, hung, rays, sea: TEX.wide(), beams: TEX.beams() }), pastPortholes(ctx, [.5, 1, .2]);
  if (def.bow) panes({ parent: group, hung }); // the glass over the lobby
  if (def.helmet) { // glass over the diving helmet's windows, and three small fish that live in it
    const { p, r, wins } = def.helmet, [c, g] = paint.canvas(128, 128), q = g.createLinearGradient(0, 0, 128, 110); for (const [t, a] of [[0, .04], [.28, .06], [.34, .34], [.44, .26], [.48, .05], [.6, .14], [.66, .04], [1, .04]]) q.addColorStop(t, `rgba(240,255,252,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const pane = paint.texture(c);
    for (const [a, w] of wins) { const d = Math.sqrt(r * r - w * w) + .026, m = add(flat(new THREE.CircleGeometry(w, 36), pane, { transparent: true, depthWrite: false }), p[0] + Math.sin(a) * d, p[1], p[2] + Math.cos(a) * d); m.rotation.y = a; m.renderOrder = 3; }
    inHelmet({ ...ctx, hung: [] }, p); // lit by its own lamp, whatever the room is doing
  }
  if (def.skylight) { const { r, y } = def.skylight; hung.push(add(flat(new THREE.CircleGeometry(r * 9, 48).rotateX(Math.PI / 2), pic.above()), 0, y + 11, 0)); overhead(ctx, y, ['pit', 'oym'].includes(name)); }
  if (def.column) { const { r1, y0, y1 } = def.column, [c, g] = paint.canvas(256, 256), im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 128 - 1, e = Math.max(0, 1 - Math.abs(u) ** 2.2) ** 1.6, v = .72 + .28 * Math.sin(u * 9 + 1) * Math.sin(u * 23); im.data.set([190, 255, 238, 255 * v * e * (1 - y / 255) ** .7 * .5], (y * 256 + x) * 4); } g.putImageData(im, 0, 0); // daylight falling down the book tower
    const m = add(flat(new THREE.PlaneGeometry(r1 * 2.3, y1 - y0), paint.texture(c), { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, (y0 + y1) / 2, 0), look = new THREE.Vector3(); m.renderOrder = 5; rays.push([m, 1]); m.onBeforeRender = (_, __, camera) => { look.setFromMatrixPosition(camera.matrixWorld); m.parent.worldToLocal(look); m.rotation.y = Math.atan2(look.x, look.z); m.updateMatrixWorld(); }; }
  outside(dry);
  for (const o of def.lookouts || []) group.add(lookout(o, { water: TEX.open(), hung, tick }));
  let turning = null; if (def.record) { const { p, s } = def.record, disc = new THREE.Group(); disc.position.set(...p); group.add(disc); const both = { side: THREE.DoubleSide }; disc.add(flat(new THREE.RingGeometry(.05 * s, .15 * s, 72).rotateX(-Math.PI / 2), pic.grooves(), both)); { const e = flat(new THREE.CylinderGeometry(.15 * s, .15 * s, .0026 * s, 72, 1, true), null, { color: 0x131110, ...both }); e.position.y = -.0013 * s; disc.add(e); } const l = flat(new THREE.CircleGeometry(.053 * s, 36).rotateX(-Math.PI / 2), pic.label(), both); l.position.y = .002; disc.add(l); const sheen = add(flat(new THREE.CircleGeometry(.15 * s, 48).rotateX(-Math.PI / 2), pic.sheen(), { transparent: true, opacity: .5, depthWrite: false }), p[0], p[1] + .001, p[2]); sheen.renderOrder = 1; turning = { disc, label: l, sheen }; }
  let evening = null; if (def.kind === 'sunset') { evening = sundown(def); group.add(evening.group); tick.push(evening.tick); }
  if (def.kind === 'ride') {
    const water = add(flat(new THREE.CylinderGeometry(33, 33, 60, 40, 1, true), (() => { const [c, g] = paint.canvas(16, 1024), q = g.createLinearGradient(0, 0, 0, 1024); [[0, '#c8fff0'], [.34, '#7fe0d8'], [.6, '#2f9fae'], [.85, '#17586c'], [1, '#124a5e']].forEach(([t, k]) => q.addColorStop(t, k)); g.fillStyle = q; g.fillRect(0, 0, 16, 1024); return paint.texture(c); })(), { side: THREE.BackSide }), 0, 2, 0); pieces.sea.attach(water);
    ridePast({ parent: pieces.sea, tick }, def.bed);
  }
  if (def.kind === 'burrow') { // the rabbit hole and the slide. All that is outside goes in pieces.deep, which main.js only shows when you are nearly out
    const { deep: out, chair } = pieces, put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); out.add(m); return m; }, [ex, , ez] = def.end, top = -.45, low = def.bed - 3; for (const m of out.children) misty(m.material, .034);
    { const [c, g] = paint.canvas(16, 512), q = g.createLinearGradient(0, 0, 0, 512); [[0, '#a8efe6'], [.22, '#5cc4c4'], [.5, '#2f9fae'], [.78, '#1f8c9c'], [1, '#1a7484']].forEach(([t, k]) => q.addColorStop(t, k)); g.fillStyle = q; g.fillRect(0, 0, 16, 512); put(flat(new THREE.CylinderGeometry(46, 46, top - low, 48, 1, true), paint.texture(c), { side: THREE.BackSide }), 0, (top + low) / 2, -8); }
    put(flat(new THREE.RingGeometry(5, 46, 56, 1).rotateX(Math.PI / 2), pic.above()), 0, top, -8); // the sea from underneath. The hole in it is inside the island, where the way down goes through
    { const [c, g] = paint.canvas(256, 4); g.clearRect(0, 0, 256, 4); for (const [x, w, a] of [[34, 26, .2], [62, 7, .34], [208, 20, .16], [230, 5, .26]]) { const q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, 'rgba(235,255,252,0)'); q.addColorStop(.5, `rgba(235,255,252,${a})`); q.addColorStop(1, 'rgba(235,255,252,0)'); g.fillStyle = q; g.fillRect(x - w, 0, w * 2, 4); } // light sliding along the glass
      const n = 41, u = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { u[i * 2] = (i % n) / 40; u[i * 2 + 1] = .5; } def.tube.setAttribute('uv', new THREE.BufferAttribute(u, 2)); const glass = put(flat(def.tube, paint.texture(c), { transparent: true, depthWrite: false })); glass.renderOrder = 4; glass.name = 'glass'; }
    slidePast({ parent: out, tick }, def);
    def.floats.forEach((k, i) => { const p = pieces[k], y = p.position.y; tick.push((t) => { p.position.y = y + .035 * Math.sin(t * .9 + i * 2); p.rotation.set(.1 * Math.sin(t * .7 + i), .22 * Math.sin(t * .5 + i * 1.7), .08 * Math.cos(t * .6 + i)); }); });
    const all = MENU.sections.flatMap((s) => s.drinks); ['coupe', 'rocks'].forEach((g, i) => { const d = makeDrink(all.find((q) => q.glass === g) || all[i], null); d.position.set(...def.drinks[i]); group.add(d); }); out.traverse((o) => { o.frustumCulled = false; }); out.visible = false; chair.name = 'chair';
  }
  if (def.kind === 'dive') { // out in the open sea. Nothing about this one is a room: src/sea/open.js has the water, and src/sea/life.js what swims in it
    const { deep: out } = pieces, solid = out.children.filter((m) => m.geometry.attributes.color), signs = out.children.filter((m) => !solid.includes(m)), glazed = windows(), put = (m) => { group.add(m); return m; }, clock = openSea({ put, tick, sun: def.sun.dir, floor: def.sand });
    for (const m of signs) tidal(m.material, clock, def.sun.dir);
    for (const m of solid) { const [, pane] = m.name.split('pane_'); if (pane) { m.material = glazed.glaze(pane); continue; } tidal(m.material, clock, def.sun.dir); m.removeFromParent(); out.add(tiled(m, { ...CUTS, lit: m.name.endsWith('coral') ? 0 : 6, steps: m.name.endsWith('coral') ? [[8, .12], [17, .3]] : m.name.endsWith('wood') ? [] : [[11, .055], [21, .1]] })); } // finer for the buildings, whose plates lie close together, and the planks stay as they are
    { const m = new THREE.MeshBasicMaterial({ color: 0xbdf3ee, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }), glass = put(new THREE.Mesh(def.tube, m)); tidal(m, clock, def.sun.dir); glass.name = 'glass'; glass.renderOrder = 4; solid.push(glass); } // the slide
    def.roof = heights(solid, def.sand, (x, y, z) => Math.hypot(x, z) < 1.6 && y > 5.2); campus({ parent: group, tick }, { roof: def.roof, sun: def.sun.dir }); def.solid = solid; def.look = glazed.look;
  }
  const place = { name, def, group, sea, turning, monitor: screen, hung, sleeves: group.getObjectByName('sleeves'), pieces, tick, stools: def.seats, away: { value: new THREE.Vector3() }, solids: def.b.solids, blocks: def.b.blocks, doors: def.doors, spots: def.spots, ground: def.ground, env: null, tone: () => new THREE.Color(0xffffff) }; // tone(p): the light on anything carried to that spot
  if (name === 'bar') Object.assign(place, hangPictures(group, images, { reef: TEX.reef() }, hung));
  if (name === 'bar') { const from = hung.length; behindAnchor(ctx); outside(from); }

  // With a door open the next room is there as well, and this one may be standing beside it. For its reflection a room is by itself, and in the middle
  const alone = (f) => { const rest = group.parent.children.filter((g) => g !== group && g.userData.place && g.visible), at = group.position.clone(), turn = group.rotation.y, away = place.away.value.clone(), shown = group.visible; for (const g of rest) g.visible = false; group.visible = true; group.position.set(0, 0, 0); group.rotation.y = 0; place.away.value.set(0, 0, 0); group.updateMatrixWorld(true); f(); group.visible = shown; group.position.copy(at); group.rotation.y = turn; place.away.value.copy(away); group.updateMatrixWorld(true); for (const g of rest) g.visible = true; };
  // Takes one look round, and gives it to everything polished as its reflection.
  place.shine = (renderer, scene) => {
    if (place.env) return; const target = new THREE.WebGLCubeRenderTarget(name === 'bar' ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(.1, evening ? 900 : 200, target); eye.position.set(...def.shine.eye); alone(() => eye.update(renderer, scene)); place.env = target.texture;
    for (const [m, shine, blur, box] of shiny) polish(m, target.texture, shine, blur, box, place.away);
    let next; place.look = () => { // unseen: what must not show in a reflection. Take the new look into a second picture, since the one in use can't be drawn into
      next ||= target.clone(); const was = eye.renderTarget, now = next, out = (place.unseen || []).filter((o) => o.visible); for (const o of out) o.visible = false; eye.renderTarget = now; alone(() => eye.update(renderer, scene)); for (const o of out) o.visible = true; next = was; place.env = now.texture; group.traverse((o) => { if (o.material?.envMap) o.material.envMap = now.texture; }); // glasses standing in the room too
    };
  };
  if (moods) { // lighting you can change: the light for each mood was worked out ahead of time, so this only blends from one to the next
    const n = moods.length, face = def.face ? pic[def.face]() : pic.dial(moods.map((k) => def.moods[k].name), moods.map((k) => def.moods[k].face)), turnTo = (i) => -((i + .5) / n) * Math.PI * 2;
    const dials = [def.dial, ...(def.dials || [])].map((dial) => { const plate = new THREE.Group(); plate.position.set(...dial.p); plate.rotation.set(dial.tip, dial.ry, 0, 'YXZ'); group.add(plate); const board = flat(new THREE.CircleGeometry(dial.r, 48), face); board.position.z = .003; plate.add(board); const k = dial.r / .18, hand = new THREE.Mesh(new THREE.ConeGeometry(.018, .055, 4).scale(1, 1, .3).translate(0, .053, 0).scale(k, k, 1), new THREE.MeshBasicMaterial({ color: 0xc8442b })); hand.position.z = .008; plate.add(hand); hand.rotation.z = turnTo(first); return { board, hand }; }), { hand } = dials[0]; place.tone = (p = new THREE.Vector3(...def.shine.eye)) => glow(moods[place.mood], p, new THREE.Color(), place.plan); place.tint = (m) => { hung.push(m); m.material.color.copy(m.lamplit ? lamplit(moods[place.mood]) : tint(moods[place.mood])); return m; }; place.dialBoards = dials.map((d) => d.board); place.dialBoard = place.dialBoards[0]; place.honey = honey; place.mood = first;
    place.moodNames = moods.map((k) => def.moods[k].name); place.moodAt = (uv) => { const a = Math.atan2(uv.x - .5, uv.y - .5); return Math.floor(((a + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * n); };
    const tint = (k) => new THREE.Color().setRGB(...def.moods[k].dim, THREE.SRGBColorSpace), warm = new THREE.Color(0xfff4e2), lamplit = (k) => tint(k).lerp(warm, def.moods[k].lit ?? .3 + .5 * (def.moods[k].lamps ?? 0)), white = new THREE.Color(1, 1, 1), gold = new THREE.Color(1, .48, .13); // a poster under its own lamp stays brighter than the room
    const look = (k) => ({ mood: k, dry: tint(k), lamplit: lamplit(k), wet: def.moods[k].honey ? white : tint(k), honey: def.moods[k].honey || 0, night: def.moods[k].night || 0, rays: def.moods[k].rays, print: def.moods[k].print ?? 1, screen: def.moods[k].screen ?? def.moods[k].print ?? 1, plate: def.moods[k].plate ?? 1 }), of = (m) => (m.wet ? 'wet' : m.lamplit ? 'lamplit' : 'dry'), on = (m, a) => (m.spot ? (m.lit ||= {})[a.mood + (place.plan || '')] ||= glow(a.mood, m.spot, new THREE.Color(), place.plan) : a[of(m)]);
    for (const m of hung) if ((m.wet || m.honey) && m.material) honeyed(m.material, honey);
    const dress = (a, b, t) => { // everything that isn't baked: the pictures, the sea, the sun rays and the signs, t of the way from one lighting to the next
      const mix = (k) => a[k] + (b[k] - a[k]) * t, shine = mix('rays'); evening?.night(mix('night')); honey.value = mix('honey'); for (const m of hung) m.material.color.lerpColors(on(m, a), on(m, b), t).multiplyScalar(m.gain || 1);
      for (const [m, o] of rays) { m.material.opacity = o * shine; m.visible = shine > .001; m.material.color.lerpColors(white, gold, honey.value); }
      for (const [m, k] of place.prints || []) { m.userData.lit = k * mix([place.menu, place.strip].includes(m) ? 'screen' : 'print'); if (m.parent === group) m.material.color.setScalar(m.userData.lit); }
      place.plate = mix('plate'); for (const d of dials) for (const m of [d.board, d.hand]) m.material.color.set(m === d.hand ? 0xc8442b : 0xffffff).multiplyScalar(place.plate); };
    { const now = look(moods[first]); dress(now, now, 1); }
    const needs = (k, plan) => [file(k, plan), ...(def.near && plan !== def.plans[1] ? [file(k, def.plans[1])] : []), ...wires.map((w) => lampFile(name, w, k))]; place.hasLight = (i = place.mood, plan = place.plan) => needs(moods[i], plan).every((f) => lights[f]); place.fetchLight = async (i = place.mood, plan = place.plan) => { try { await Promise.all(needs(moods[i], plan).map(fetchLight)); return true; } catch (e) { console.warn(e); return false; } }; // before setMood or setPlan: fetch what it needs
    place.tidy = (next = place.mood) => { for (const [i, m] of moods.entries()) if (i !== place.mood && i !== next) { delete mixed[m]; for (const plan of def.plans || [undefined]) delete lights[file(m, plan)]; } const kept = [place.mood, next].flatMap((i) => needs(moods[i])); for (const m of moods) for (const f of needs(m).slice(1)) if (!kept.includes(f)) delete lights[f]; if (def.near && place.plan === def.plans[1]) delete lights[file(moods[place.mood], def.plans[0])]; }; // lets go of every lighting but this one, and the next if it is known
    place.setMood = (i) => { const a = look(moods[place.mood]), b = look(moods[i]), from = lit.map(([c]) => c.slice()), all = read(moods[i], place.plan), to = lit.map(([, , , set]) => (def.near && set ? read(moods[i], set) : all)), h0 = hand.rotation.z, h1 = turnTo(i); place.mood = i; return (t) => { lit.forEach(([c, at, tones], k) => { const f = from[k], g = to[k]; if (!g) return; tones.needsUpdate = true; for (let j = 0; j < c.length; j++) c[j] = f[j] + (linear[g[at + j]] - f[j]) * t; }); dress(a, b, t); for (const d of dials) d.hand.rotation.z = h0 + (h1 - h0) * t; if (t === 1) { place.look?.(); place.tidy(); } }; };
    if (wires.length) place.lamps = { // the lamps you can press: off, low or bright, each by itself, and they stay that way in every lighting
      level, get code() { return wires.map((k) => level[k]).join(''); }, fits: (code) => typeof code === 'string' && code.length === wires.length && /^[012]*$/.test(code),
      set(code) { // only the shapes a lamp reaches are sent to the graphics chip again
        wires.forEach((k, i) => { level[k] = Number(code[i]); }); for (const m in mixed) delete mixed[m]; glow.forget(); const to = read(moods[place.mood]); for (const [c, at, tones] of lit) { let other = false; for (let j = 0; j < c.length; j++) { const v = Math.trunc(linear[to[at + j]]); if (c[j] !== v) { c[j] = v; other = true; } } if (other) tones.needsUpdate = true; }
        for (const m of hung) m.lit = null; const now = look(moods[place.mood]); dress(now, now, 1);
      },
    };
  }
  if (def.plans) { // a room that can be set out in more than one way: the shapes that come and go, and the light on everything else
    place.plan = def.plans[0]; place.evening = evening;
    place.showPlan = (plan) => { if (def.near && plan !== place.plan) delete lights[file(moods[place.mood], place.plan)]; // the island doesn't go back, so it has no more use for how it was
      place.plan = plan; for (const [k, list] of Object.entries(sets)) for (const m of list) m.visible = k === plan; };
    place.easePlan = (plan) => { // the light goes over little by little. Most of a big place stays as it was, so only the stretches that change are worked out and sent to the graphics chip
      const was = read(moods?.[place.mood], place.plan), to = read(moods?.[place.mood], plan), all = []; for (const [c, at, tones, set] of lit) { if (set) continue; const which = [], spans = []; for (let j = 0; j < c.length; j++) if (Math.abs(to[at + j] - was[at + j]) > 1) { const l = spans.at(-1); if (l && j - l[1] < 1500) l[1] = j; else spans.push([j, j]); which.push(j); } if (which.length) all.push({ c, tones, which, spans, from: Float32Array.from(which, (j) => c[j]), to: Float32Array.from(which, (j) => linear[to[at + j]]) }); }
      return (k) => { for (const { c, tones, which, spans, from, to } of all) { for (let i = 0; i < which.length; i++) c[which[i]] = from[i] + (to[i] - from[i]) * k; tones.clearUpdateRanges(); for (const [a, b] of spans) tones.addUpdateRange(a, b - a + 1); tones.needsUpdate = true; } };
    };
    place.setPlan = (plan) => { const to = read(moods[place.mood], plan), old = file(moods[place.mood], place.plan); place.showPlan(plan); for (const [c, at, tones] of lit) { for (let j = 0; j < c.length; j++) c[j] = linear[to[at + j]]; tones.needsUpdate = true; } if (lights[old] !== to) delete lights[old]; };
    place.dim = (k) => { for (const [m, shine] of gloss) { m.color.setScalar(k); if (m.envMap) m.reflectivity = shine * k; } for (const [m] of place.prints || []) if (m.parent === group) m.material.color.setScalar((m.userData.lit ?? 1) * k); }; // all the lamps at once, 1 being as they are. The sea and the screen stay
  }
  if (!moods && !def.plans) delete lights[file()]; // on the graphics chip now, and it never changes
  return place;
}
