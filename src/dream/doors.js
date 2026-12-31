import * as THREE from 'three';
import { DOORS, PLAIN, LID, DW, DH } from './doorways.js'; import { door as doorSound } from '../sounds.js';

// The magic doors. They are shut until you open one: point at it and pull the trigger, reach for its handle, or walk up to it. Nothing loads when you go through: you see the place behind it, and walk in.
// Only one stands open at a time, because two places at once is as much as a headset can draw. While one swings shut behind the next, it shows a picture of its place, which knows how far away everything in it is, so it shifts as you move the way a real view does.
// Everything here is measured from the place you are in. link.F: the doorway, looking out of it towards you. link.M: takes the place behind it to where you are.
const M4 = THREE.Matrix4, V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), DEEP = .1, K = 4, CLEAR = .2; // CLEAR: a picture starts this far past the doorway, so that its frame isn't in it. DEEP: how far back in the wall the house's own side of a doorway is. K: how depth is kept in a picture, finest close by.
const flip = new M4().makeRotationY(Math.PI), up = new M4().makeRotationX(Math.PI / 2), down = new M4().makeRotationX(-Math.PI / 2);
export const LINKS = {}; // from a place: every way out of it
for (const [k, d] of Object.entries(DOORS)) {
  const H = new M4().compose(V(...d.p), new THREE.Quaternion().setFromAxisAngle(Y, d.ry), V(d.s, d.s, d.s)), n = d.flat ? V(0, -1, 0) : V(0, 0, 1).applyAxisAngle(Y, d.ry), rect = d.flat ? [-.46, -.46, .46, .46] : [-DW / 2 - .01, 0, DW / 2 + .01, DH + .01], back = H.clone().invert();
  const link = (from, to, M, F, cut, eye, size) => { const l = { from, to, M, Mi: M.clone().invert(), F, Fi: F.clone().invert(), s: M.getMaxScaleOnAxis(), size: F.getMaxScaleOnAxis(), flat: !!d.flat, rect, cut, eye, px: size, center: V(0, (rect[1] + rect[3]) / 2, 0).applyMatrix4(F) }; (LINKS[from] ||= []).push(l); return l; };
  const there = link('home', k, H, H.clone().multiply(d.flat ? up : new M4().makeTranslation(0, 0, -DEEP)), d.flat ? [0, 1, 0, .02] : [0, 0, -1, .02], d.flat ? V(0, 0, 2.1) : d.s < 1 ? V(0, 5, 7) : V(0, 1.5, 2.8), d.flat ? [640, 640] : [640, 1152]);
  const here = link(k, 'home', back, d.flat ? down.clone() : flip.clone(), [n.x, n.y, n.z, .01 - n.dot(V(...d.p))], d.flat ? V(0, .3, 2) : V(0, 1.5, 3), d.flat ? [640, 640] : [640, 1152]); there.other = here; here.other = there;
}
const around = ({ rect: [a, b, c, d], flat }) => (flat ? [-.7, -.7, .7, .7] : [a - .2, b - .2, c + .2, d + .2]); // how much of the place a picture holds: more than the doorway, for looking in from the side

const p0 = V(), p1 = V(), q = V();
// Did you go through a doorway between here and there? Gives how far along, or null.
export function through(l, a, b, slack = .04) { p0.copy(a).applyMatrix4(l.Fi); p1.copy(b).applyMatrix4(l.Fi); if (!(p0.z > 0 && p1.z <= 0)) return null; const t = p0.z / (p0.z - p1.z); q.lerpVectors(p0, p1, t); const [x0, y0, x1, y1] = l.rect; return q.x > x0 - slack && q.x < x1 + slack && q.y > y0 - slack && q.y < y1 + slack ? t : null; }
export const inFrame = (l, p, v = q) => v.copy(p).applyMatrix4(l.Fi);

// ---- the leaves. Everything about them is in the measures of the house. a: how far one has swung, from 0 to 1. want: where it is going
const LONG = .95, ease = (a) => a * a * (3 - 2 * a), LIGHT = { spring: [.5, 1.1, 1.2], jungle: [.75, 1.0, .35], brook: [.95, 1.05, .5], falls: [.55, 1.1, 1.0], canal: [1.2, 1.0, .6], attic: [.6, .85, 1.2] };
function hang(k, d) {
  const H = new M4().compose(V(...d.p), new THREE.Quaternion().setFromAxisAngle(Y, d.ry), V(d.s, d.s, d.s)), w = DW - .015, pin = d.flat ? V(0, LID.y, .445) : V(d.hinge * w / 2, 0, .08), l = { k, d, H, Hi: H.clone().invert(), a: 0, want: 0, inv: new M4(), knob: d.flat ? V(0, LID.y - .03, -.34) : V(d.hinge * (.07 - w / 2), .98, .08), center: V(0, d.flat ? 0 : DH / 2, 0).applyMatrix4(H), swing: new M4(), near: false, quiet: 0 };
  l.pose = () => { const e = ease(l.a); l.swing.makeTranslation(pin.x, pin.y, pin.z).multiply(d.flat ? turn.makeRotationX(-LID.open * e) : turn.makeRotationY(d.hinge * d.open * e)).multiply(turn.makeTranslation(-pin.x, -pin.y, -pin.z)).premultiply(H).multiply(l.Hi); l.inv.copy(l.swing).invert().premultiply(l.Hi); if (l.rig) l.rig.bones[0].copy(l.swing); }; return l;
}
const turn = new M4();

export function doorways({ renderer, scene, places }) {
  const leaves = Object.fromEntries(Object.entries({ ...DOORS, ...PLAIN }).map(([k, d]) => [k, hang(k, d)])), every = Object.values(leaves), leafOf = (l) => leaves[l.from === 'home' ? l.to : l.from], hung = (name) => (name === 'home' ? every : name in leaves ? [leaves[name]] : []); for (const l of every) l.pose();
  const toHouse = (p, name, out) => (name === 'home' ? out.copy(p) : out.copy(p).applyMatrix4(leaves[name].H)); // from the place behind a door to the house
  const s0 = V(), s1 = V(), s2 = V();
  function swing(k, yes = !leaves[k].want, { quiet = false, now = false } = {}) { const l = leaves[k]; if (!!l.want === yes && !now) return; if (yes && !l.d.plain) for (const o of every) if (o !== l && !o.d.plain && o.want) swing(o.k, false, { quiet: true }); l.want = yes ? 1 : 0; l.near = false; if (now) { l.a = l.want; l.pose(); } else if (!quiet) doorSound(yes ? 'open' : 'shut', .32, LONG * .85); }
  const shutAll = (but = () => false) => { for (const l of every) if (!but(l) && !l.d.plain) swing(l.k, false, { now: true }); };
  // the door a line meets between here and there, shut or standing open
  function meets(name, from, to) { let best = null, least = 2; for (const l of hung(name)) { toHouse(from, name, s0).applyMatrix4(l.inv); toHouse(to, name, s1).applyMatrix4(l.inv); const f = l.d.flat ? 'y' : 'z', at = l.d.flat ? LID.y : .08, a = s0[f] - at, b = s1[f] - at; if (a * b > 0 && Math.abs(b) > .03) continue; const t = a === b ? 0 : Math.max(0, Math.min(1, a / (a - b))); s2.lerpVectors(s0, s1, t); if (Math.abs(s2.x) < .47 && (l.d.flat ? Math.abs(s2.z) < .47 : s2.y > 0 && s2.y < DH) && t < least) { least = t; best = l; } } return best; }
  const inWay = (name, p, deep = .24) => hung(name).find((l) => { if (l.a > .55) return false; toHouse(p, name, s0).applyMatrix4(l.Hi); return l.d.flat ? Math.abs(s0.x) < .46 && Math.abs(s0.z) < .46 && Math.abs(s0.y) < deep : Math.abs(s0.x) < .47 && Math.abs(s0.z) * l.d.s < deep && s0.y > -.1 && s0.y < DH; }) || null; // shut, and you would walk into it
  const depth = (l, name, p) => Math.abs(toHouse(p, name, s0).applyMatrix4(l.Hi).z);
  function bar(name, x, z, y = 0) { for (const l of hung(name)) { if (l.d.flat || l.d.s !== 1) continue; toHouse(s0.set(x, y + 1, z), name, s0); if (l.want) s0.applyMatrix4(l.a > .98 ? l.inv : wideOpen(l)); else s0.applyMatrix4(l.Hi); if (Math.abs(s0.x) < .6 && Math.abs(s0.z - (l.want ? .08 : 0)) < .26 && s0.y > -.1 && s0.y < DH) return true; } return false; } // nowhere to stand: where a door is, or will be in a moment
  const wideOpen = (l) => { if (!l.wide) { const a = l.a; l.a = 1; l.pose(); l.wide = l.inv.clone(); l.a = a; l.pose(); } return l.wide; };
  const toHere = (M) => (here && here.name !== 'home' ? M.premultiply(leaves[here.name].Hi) : M), handle = (l, out, side = 1) => out.copy(l.knob).add(s2.set(0, 0, l.d.flat ? 0 : side * .062)).applyMatrix4(l.H).applyMatrix4(l.swing).applyMatrix4(here.name === 'home' ? one : leaves[here.name].Hi), outline = (l, out) => { out.copy(l.swing).multiply(l.H).multiply(turn.makeTranslation(0, l.d.flat ? LID.y - .01 : DH / 2, l.d.flat ? 0 : .08)); if (l.d.flat) out.multiply(turn.makeRotationX(Math.PI / 2)); return toHere(out).multiply(turn.makeScale(l.d.flat ? .89 : DW, l.d.flat ? .89 : DH, 1)); };
  function hangUp(home) { for (const l of every) { l.rig = home.life.get(l.k); if (l.rig) { const r = 1.35 * l.d.s; l.rig.center.copy(l.center); l.rig.r = r; for (const p of l.rig.pieces || []) p.r = r; } l.pose(); } scene.add(home.leaves); }

  const quadOf = (l) => { const [x0, y0, x1, y1] = l.rect; return new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0); };
  // ---- the real thing: a hole in what you see, just the shape of the doorway, for the place behind it to be drawn in
  const one = new M4(), m = new M4(), near = { value: 0 }, plain = (z, o) => new THREE.ShaderMaterial({ uniforms: { near }, vertexShader: `uniform float near; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); ${z} }`, fragmentShader: 'void main() { gl_FragColor = vec4(0.); }', colorWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, ...o });
  const close = 'if (near > .5) gl_Position.z = -gl_Position.w * .9999;', hole = new THREE.Group(), seal = new THREE.Group(), mask = new THREE.Mesh(undefined, plain(close, { depthWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp })), empty = new THREE.Mesh(undefined, plain('gl_Position.z = gl_Position.w * .999999;', { depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc })), lid = new THREE.Mesh(undefined, plain(close, { transparent: true, stencilFunc: THREE.EqualStencilFunc }));
  mask.renderOrder = 0; empty.renderOrder = 1; hole.renderOrder = 1; seal.renderOrder = 3; hole.add(mask, empty); seal.add(lid); for (const m of [mask, empty, lid]) { m.frustumCulled = false; m.matrixAutoUpdate = false; } scene.add(hole, seal); hole.visible = seal.visible = false; const quads = new Map();
  // ---- the pictures
  const shots = new THREE.Group(), all = Object.values(LINKS).flat(); shots.name = 'pictures'; scene.add(shots);
  const film = (l) => new THREE.ShaderMaterial({ uniforms: { map: { value: null }, Fi: { value: l.Fi }, C: { value: l.eye.clone() }, box: { value: new THREE.Vector4(...around(l)) }, sill: { value: 0 } }, side: THREE.FrontSide, vertexShader: 'uniform mat4 Fi; varying vec2 vP; varying vec3 vE; void main() { vP = position.xy; vE = (Fi * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 C; uniform vec4 box; uniform float sill; varying vec2 vP; varying vec3 vE; const float K = ${K}.; vec2 at(float w) { float h = K / w - K; vec3 p = vec3(vP, 0.) + (vec3(vP, 0.) - vE) * (h / vE.z); vec2 q = C.xy + (p.xy - C.xy) * (C.z / (C.z + h)); q.y = max(q.y, sill); return clamp((q - box.xy) / (box.zw - box.xy), .002, .998); }
void main() { float w = .45; for (int i = 0; i < 9; i++) w = mix(w, textureLod(map, at(w), max(0., 4.5 - float(i) * .6)).a, .75); gl_FragColor = vec4(textureLod(map, at(w), max(0., log2(length(vE) / C.z))).rgb, 1.);\n#include <colorspace_fragment>\n}` });
  for (const l of all) { l.pic = new THREE.Mesh(quadOf(l), film(l)); quads.set(l, l.pic.geometry); l.pic.name = `picture ${l.from} ${l.to}`; l.pic.matrixAutoUpdate = false; l.pic.matrix.copy(l.F); l.pic.visible = false; l.pic.geometry.computeBoundingSphere(); shots.add(l.pic); }
  const lens = new THREE.PerspectiveCamera(), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { map: { value: null }, deep: { value: null }, nf: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D map, deep; uniform vec4 nf; varying vec2 u; void main() { float z = texture2D(deep, u).r, d = nf.x * nf.y / (nf.y - z * (nf.y - nf.x)), h = max(0., d - nf.z) / nf.w; gl_FragColor = vec4(texture2D(map, u).rgb, ${K}. / (${K}. + h)); }` })), table = new THREE.Scene(); table.add(sheet); sheet.frustumCulled = false; lens.matrixAutoUpdate = false;
  const plates = new Map(), plate = (w, h) => { const k = `${w} ${h}`; if (!plates.has(k)) { const t = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); plates.set(k, t); } return plates.get(k); }, right = V(1, 1, 1), way = new THREE.Quaternion(), at = V(), z = V();
  function shoot(l, from = l.eye) { // stands where you do, without the house, and takes the picture through the doorway
    const [w, h] = l.px, to = places[l.to], F = m.multiplyMatrices(l.Mi, l.F), k = F.getMaxScaleOnAxis(), rt = plate(w, h), [x0, y0, x1, y1] = around(l), n = (from.z + (l.flat ? -.03 : CLEAR)) * k, f = 500, s = n / from.z, U = l.pic.material.uniforms, S = sheet.material.uniforms; l.out ||= new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    lens.projectionMatrix.makePerspective((x0 - from.x) * s, (x1 - from.x) * s, (y1 - from.y) * s, (y0 - from.y) * s, n, f, renderer.coordinateSystem); lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert(); F.decompose(at, way, z); lens.matrix.compose(at.copy(from).applyMatrix4(F), way, right); lens.matrixWorldNeedsUpdate = true;
    alone(to, () => { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, lens); S.map.value = rt.texture; S.deep.value = rt.depthTexture; S.nf.value.set(n, f, from.z * k, k); renderer.setRenderTarget(l.out); renderer.render(table, flatCam); }); U.map.value = l.out.texture; U.C.value.copy(from); U.sill.value = l.flat ? -9 : from.y * (1 - from.z / (from.z + CLEAR)) + .02; l.ready = true;
  }
  function alone(place, f) { // with nothing else there, for a moment
    const were = scene.children.map((o) => [o, o.visible]), was = [place.root.matrix.clone(), renderer.xr.enabled, renderer.getRenderTarget()]; for (const o of scene.children) o.visible = false; place.root.visible = place.leaves.visible = true; place.stand(one); place.dress('own'); order(place, 'own'); renderer.xr.enabled = false; try { f(); } finally { renderer.xr.enabled = was[1]; renderer.setRenderTarget(was[2]); place.stand(was[0]); for (const [o, v] of were) o.visible = v; }
  }
  const order = (p, role) => { p.solid.renderOrder = p.leaves.renderOrder = role === 'own' ? 0 : 2; p.clear.renderOrder = role === 'own' ? 4 : 1; };
  const over = new THREE.OrthographicCamera(-300, 300, 300, -300, .1, 900), dot = new THREE.WebGLRenderTarget(8, 8, { stencilBuffer: true }); over.position.set(0, 400, 0); over.lookAt(0, 0, 0); over.updateMatrixWorld();
  function warm(l) { const to = places[l.to]; alone(to, () => { to.stand(l.M); to.dress('thru', l.cut, l.s); renderer.setRenderTarget(dot); renderer.render(scene, over); }); } // drawn once where nobody sees it, so that nothing catches the first time its door opens
  shots.renderOrder = 0;

  // ---- which rooms of the house to draw: those that can be seen from here. eye: where you are, in its measures. from: the magic door it is seen through, from somewhere else
  const rooms = new Set(), ajar = (k) => leaves[k].a > 0, STREET = ['yard', 'roof'], BACK = 'pool';
  function seen(eye, from = null) {
    const { x, y, z } = eye, add = (...r) => { for (const q of r) rooms.add(q); }, at = from ? from.d.rooms[0] : y < -.5 ? 'low' : x < -4.6 || x > 4.6 || z < -3 || z > (x < -1.1 && y < 2.8 ? 6.9 : 4.1) || y > 5.8 ? 'out' : y < 2.9 ? 'main' : z < 0 && x < 1.5 ? 'hall' : x > 1.5 && z < 1.35 ? 'bath' : 'bed'; rooms.clear();
    if (at === 'low') { add('low', 'shaft'); if (from || (z < -1.7 + .28 * x && (x > -.3 || z < -1.9))) add('main', 'hall', BACK, ...STREET); } // from the foot of the stairs, and from the door across from it, you see up them
    else if (at === 'main') { add('main', 'hall', 'shaft', BACK, ...STREET); if (!from && x < -3 && z < -1.2) add('low'); if (!from && ajar('bed') && z < -1.8) add('bed'); }
    else if (at === 'hall') { add('hall', 'main', 'shaft', BACK, ...STREET); if (ajar('bed')) add('bed'); if (ajar('bed') && ajar('bath')) add('bath'); }
    else if (at === 'bed') { add('bed', ...STREET); if (ajar('bed')) add('hall', 'main', 'shaft', BACK); if (ajar('bath')) add('bath', BACK); }
    else if (at === 'bath') { add('bath', BACK, ...STREET); if (ajar('bath')) add('bed'); if (ajar('bath') && ajar('bed')) add('hall', 'main', 'shaft'); }
    else { add('main', 'hall', 'bed', 'bath', ...STREET); if (z < 4.1 || Math.abs(x) > 4.6 || y > 4) add(BACK); } // from in front of the house, it hides what is behind it
    return rooms;
  }
  const within = (p) => !p.rooms || p.rooms.some((r) => rooms.has(r));

  // ---- every frame
  let here = null, live = null; const eye = V(), gaze = new THREE.Frustum(), pv = new M4(), ball = new THREE.Sphere(), edges = Array.from({ length: 4 }, () => new THREE.Plane()), corners = Array.from({ length: 4 }, () => V());
  const only = (k) => { const home = places.home; home.root.visible = false; home.dress('own'); order(home, 'own'); for (const l of every) for (const p of l.rig?.pieces || []) p.m.visible = l.k === k; }; // from anywhere but the house, a shut door is all you see of it
  function enter(place) { // this is where you are now
    const home = places.home, was = live; live = null; if (here && here !== place) here.root.visible = false; here = place; for (const l of all) { l.pic.visible = false; l.shot = false; } if (was && was.to !== place.name) places[was.to].root.visible = false; if (place !== home) { home.stand(LINKS[place.name][0].M); only(place.name); } place.stand(one); place.dress('own'); order(place, 'own'); place.root.visible = home.leaves.visible = true;
    for (const p of Object.values(places)) p.bar = p === place ? (x, z, y) => bar(p.name, x, z, y) : null; if (was && was.to === place.name) open(was.other); return was;
  }
  function open(l) { live = l; const to = places[l.to]; to.stand(l.M); to.dress('thru', l.cut, l.s); order(to, 'thru'); mask.geometry = empty.geometry = lid.geometry = quads.get(l); }
  function shut() { if (!live) return; places[live.to].root.visible = false; if (here.name !== 'home') only(here.name); live = null; }
  function tick(camera, dt) {
    camera.getWorldPosition(eye); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); gaze.setFromProjectionMatrix(pv);
    for (const l of every) if (l.a !== l.want) { l.a = l.want > l.a ? Math.min(1, l.a + dt / LONG) : Math.max(0, l.a - dt / LONG); l.pose(); }
    let best = null; for (const l of LINKS[here.name]) { inFrame(l, eye, p0); const f = leafOf(l); l.seen = p0.z > 0 && f.a > 0 && gaze.intersectsSphere(ball.set(l.center, (l.flat ? .7 : 1.2) * l.size)); if (f.a > 0 && places[l.to] && (!best || f.want > leafOf(best).want || (l === live && f.want === leafOf(best).want))) best = l; }
    if (best !== live) { if (live && live.seen && leafOf(live).a > 0 && here.name === 'home') { inFrame(live, eye, p1); p1.z = Math.max(p1.z, .4); shoot(live, p1.clone()); live.shot = true; } shut(); if (best) { open(best); best.shot = false; } }
    for (const l of LINKS[here.name]) { if (leafOf(l).a === 0) l.shot = false; l.pic.visible = !!l.shot && l.seen && l !== live; }
    { const u = places.home.u, l = every.reduce((m, q) => (!q.d.plain && q.a > m.a ? q : m), leaves.spring), c = LIGHT[l.k]; u.spillCol.value.set(...c); u.spill.value.set(l.center.x, l.center.y, l.center.z, 1.5 * ease(l.a) * l.d.s ** 1.5); }
    if (here.name === 'home') { seen(eye); for (const p of here.pieces) p.m.visible = !p.hide && within(p); }
    hole.visible = seal.visible = !!live?.seen; if (!live) return; const to = places[live.to]; to.root.visible = live.seen; if (!live.seen) return;
    // Close up, the doorway is put a little further off than it is, so that neither eye ever looks past it; and it is drawn over everything, so that nothing gets cut off by being too near.
    inFrame(live, eye, p0); const z = leafOf(live).a > .85 && p0.z * live.size < .5 ? Math.min(0, p0.z - .09 / live.size) : 0; near.value = leafOf(live).a > .85 && p0.z * live.size < .5 && Math.abs(p0.x) < 1 / live.size && p0.y > -.6 && p0.y < 2.9 / live.size ? 1 : 0; for (const m of [mask, empty, lid]) { m.matrix.copy(live.F).multiply(pv.makeTranslation(0, 0, z)); m.matrixWorldNeedsUpdate = true; }
    // What of that place can't be seen through the doorway isn't drawn.
    const narrow = p0.z * live.size > .35, [x0, y0, x1, y1] = live.rect; if (narrow) { [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], i) => corners[i].set(x, y, z).applyMatrix4(live.F)); for (let i = 0; i < 4; i++) { edges[i].setFromCoplanarPoints(eye, corners[i], corners[(i + 1) % 4]); if (edges[i].distanceToPoint(live.center) < 0) edges[i].negate(); } }
    const house = to.name === 'home'; if (house) seen(eye, leafOf(live)); for (const p of to.pieces) { if (p.hide) continue; let on = !house || within(p); if (on && narrow && p.mid) { q.copy(p.mid).applyMatrix4(live.M); const r = p.r * live.s + .07; for (const e of edges) if (e.distanceToPoint(q) < -r) { on = false; break; } } p.m.visible = on; }
  }
  return { rooms, shoot, warm, alone, enter, tick, swing, shutAll, meets, inWay, depth, handle, outline, hangUp, leaves, of: leafOf, hung: () => hung(here.name), get live() { return live; }, get here() { return here; }, links: all, near };
}
