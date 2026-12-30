import * as THREE from 'three';
import { DOORS, DW, DH } from './doorways.js';

// The magic doors. Nothing loads when you go through one: you see the place behind it, and walk in.
// Only the door you are close to shows that place for real, because two places at once is as much as a headset can draw. The others show a picture of it, taken when the page opened, that also knows how far away everything in it is, so it shifts as you move the way a real view does.
// Everything here is measured from the place you are in. link.F: the doorway, looking out of it towards you. link.M: takes the place behind it to where you are.
const M4 = THREE.Matrix4, V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), DEEP = .1, K = 4, FADE = .22, CLEAR = .2; // CLEAR: a picture starts this far past the doorway, so that its frame isn't in it. DEEP: how far back in the wall the house's own side of a doorway is. K: how depth is kept in a picture, finest close by. FADE: seconds for a picture to become the place itself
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

export function doorways({ renderer, scene, places }) {
  const quadOf = (l) => { const [x0, y0, x1, y1] = l.rect; return new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0); };
  // ---- the real thing: a hole in what you see, just the shape of the doorway, for the place behind it to be drawn in
  const one = new M4(), m = new M4(), near = { value: 0 }, plain = (z, o) => new THREE.ShaderMaterial({ uniforms: { near }, vertexShader: `uniform float near; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); ${z} }`, fragmentShader: 'void main() { gl_FragColor = vec4(0.); }', colorWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, ...o });
  const close = 'if (near > .5) gl_Position.z = -gl_Position.w * .9999;', hole = new THREE.Group(), seal = new THREE.Group(), mask = new THREE.Mesh(undefined, plain(close, { depthWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp })), empty = new THREE.Mesh(undefined, plain('gl_Position.z = gl_Position.w * .999999;', { depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc })), lid = new THREE.Mesh(undefined, plain(close, { transparent: true, stencilFunc: THREE.EqualStencilFunc }));
  mask.renderOrder = 0; empty.renderOrder = 1; hole.renderOrder = 1; seal.renderOrder = 3; hole.add(mask, empty); seal.add(lid); for (const m of [mask, empty, lid]) { m.frustumCulled = false; m.matrixAutoUpdate = false; } scene.add(hole, seal); hole.visible = seal.visible = false; const quads = new Map();
  // ---- the pictures
  const shots = new THREE.Group(), all = Object.values(LINKS).flat(); shots.name = 'pictures'; scene.add(shots);
  const film = (l) => new THREE.ShaderMaterial({ uniforms: { map: { value: null }, Fi: { value: l.Fi }, C: { value: l.eye.clone() }, box: { value: new THREE.Vector4(...around(l)) }, show: { value: 1 }, sill: { value: 0 } }, side: THREE.FrontSide, vertexShader: 'uniform mat4 Fi; varying vec2 vP; varying vec3 vE; void main() { vP = position.xy; vE = (Fi * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform vec3 C; uniform vec4 box; uniform float show, sill; varying vec2 vP; varying vec3 vE; const float K = ${K}.; vec2 at(float w) { float h = K / w - K; vec3 p = vec3(vP, 0.) + (vec3(vP, 0.) - vE) * (h / vE.z); vec2 q = C.xy + (p.xy - C.xy) * (C.z / (C.z + h)); q.y = max(q.y, sill); return clamp((q - box.xy) / (box.zw - box.xy), .002, .998); }
void main() { float w = .45; for (int i = 0; i < 9; i++) w = mix(w, textureLod(map, at(w), max(0., 4.5 - float(i) * .6)).a, .75); gl_FragColor = vec4(textureLod(map, at(w), max(0., log2(length(vE) / C.z))).rgb, show);\n#include <colorspace_fragment>\n}` });
  for (const l of all) { l.pic = new THREE.Mesh(quadOf(l), film(l)); quads.set(l, l.pic.geometry); l.pic.name = `picture ${l.from} ${l.to}`; l.pic.matrixAutoUpdate = false; l.pic.matrix.copy(l.F); l.pic.visible = false; l.pic.geometry.computeBoundingSphere(); shots.add(l.pic); }
  const lens = new THREE.PerspectiveCamera(), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { map: { value: null }, deep: { value: null }, nf: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `uniform sampler2D map, deep; uniform vec4 nf; varying vec2 u; void main() { float z = texture2D(deep, u).r, d = nf.x * nf.y / (nf.y - z * (nf.y - nf.x)), h = max(0., d - nf.z) / nf.w; gl_FragColor = vec4(texture2D(map, u).rgb, ${K}. / (${K}. + h)); }` })), table = new THREE.Scene(); table.add(sheet); sheet.frustumCulled = false; lens.matrixAutoUpdate = false;
  const plates = new Map(), plate = (w, h) => { const k = `${w} ${h}`; if (!plates.has(k)) { const t = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); plates.set(k, t); } return plates.get(k); }, right = V(1, 1, 1), way = new THREE.Quaternion(), at = V(), z = V();
  function shoot(l, from = l.eye) { // stands where you do, without the house, and takes the picture through the doorway
    const [w, h] = l.px, to = places[l.to], F = m.multiplyMatrices(l.Mi, l.F), k = F.getMaxScaleOnAxis(), rt = plate(w, h), [x0, y0, x1, y1] = around(l), n = (from.z + (l.flat ? -.03 : CLEAR)) * k, f = 500, s = n / from.z, U = l.pic.material.uniforms, S = sheet.material.uniforms; l.out ||= new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    lens.projectionMatrix.makePerspective((x0 - from.x) * s, (x1 - from.x) * s, (y1 - from.y) * s, (y0 - from.y) * s, n, f, renderer.coordinateSystem); lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert(); F.decompose(at, way, z); lens.matrix.compose(at.copy(from).applyMatrix4(F), way, right); lens.matrixWorldNeedsUpdate = true;
    alone(to, () => { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, lens); S.map.value = rt.texture; S.deep.value = rt.depthTexture; S.nf.value.set(n, f, from.z * k, k); renderer.setRenderTarget(l.out); renderer.render(table, flatCam); }); U.map.value = l.out.texture; U.C.value.copy(from); U.sill.value = l.flat ? -9 : from.y * (1 - from.z / (from.z + CLEAR)) + .02; l.ready = true;
  }
  const stale = (l, eye) => { inFrame(l, eye, p1); return p1.z < .5 ? 0 : p1.distanceTo(l.pic.material.uniforms.C.value) / p1.length(); }; // how far you have moved from where a picture was taken, for how far off it is
  function refresh(eye) { for (const l of LINKS[here.name]) if (l.ready && l.to !== live?.to && stale(l, eye) > .1) { inFrame(l, eye, p1); shoot(l, p1.clone()); } } // all of them at once, for while it is dark
  function alone(place, f) { // with nothing else there, for a moment
    const were = scene.children.map((o) => [o, o.visible]), was = [place.root.matrix.clone(), renderer.xr.enabled, renderer.getRenderTarget()]; for (const o of scene.children) o.visible = false; place.root.visible = true; place.stand(one); place.dress('own'); order(place, 'own'); renderer.xr.enabled = false; try { f(); } finally { renderer.xr.enabled = was[1]; renderer.setRenderTarget(was[2]); place.stand(was[0]); for (const [o, v] of were) o.visible = v; }
  }
  const order = (p, role) => { p.solid.renderOrder = role === 'own' ? 0 : 2; p.clear.renderOrder = role === 'own' ? 4 : 1; };
  shots.renderOrder = 0; const fading = new THREE.Group(); fading.renderOrder = 2; scene.add(fading);

  // ---- every frame
  let here = null, live = null, k = 0; const eye = V(), gaze = new THREE.Frustum(), pv = new M4(), ball = new THREE.Sphere(), edges = Array.from({ length: 4 }, () => new THREE.Plane()), corners = Array.from({ length: 4 }, () => V()); let turn = 0;
  function enter(place) { // this is where you are now
    if (here && here !== place) here.root.visible = false; here = place; place.stand(one); place.dress('own'); order(place, 'own'); place.root.visible = true; for (const l of all) { l.pic.visible = false; if (l.pic.parent !== shots) { shots.add(l.pic); l.pic.material.transparent = false; } } const was = live; live = null; k = 0; if (was && was.to !== place.name) places[was.to].root.visible = false; if (was && was.to === place.name) { open(was.other); k = 1; } return was;
  }
  function open(l) { live = l; const to = places[l.to]; to.stand(l.M); to.dress('thru', l.cut, l.s); order(to, 'thru'); mask.geometry = empty.geometry = lid.geometry = quads.get(l); }
  function shut() { if (!live) return; places[live.to].root.visible = false; live = null; }
  function tick(camera, dt, { sees = 3.4 } = {}) {
    camera.getWorldPosition(eye); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); gaze.setFromProjectionMatrix(pv); let best = null, least = 1e9;
    for (const l of LINKS[here.name]) { inFrame(l, eye, p0); l.front = p0.z > 0; const d = l.center.distanceTo(eye), wide = (l.flat ? .7 : 1.2) * l.size; l.seen = l.front && gaze.intersectsSphere(ball.set(l.center, wide)); const far = l.flat ? 2.6 : l.size < 1 ? 1.9 : sees; if (l.seen && d < far + (l === live ? .5 : 0) && d - (l === live ? .4 : 0) < least && places[l.to]) { best = l; least = d - (l === live ? .4 : 0); } }
    if (best !== live && (k <= 0 || !live || !live.seen)) { shut(); if (best) { open(best); k = best.ready ? 0 : 1; } } const wants = best === live && !!live; if (live) { k = Math.max(0, Math.min(1, k + (wants ? 1 : -1) * dt / FADE)); if (!wants && k === 0) shut(); }
    for (const l of LINKS[here.name]) { const on = l === live; l.pic.visible = !!l.ready && l.seen && (!on || k < 1); const over = on && l.pic.visible; if (over !== (l.pic.parent === fading)) { (over ? fading : shots).add(l.pic); l.pic.material.transparent = over; } l.pic.material.uniforms.show.value = over ? 1 - k * k * (3 - 2 * k) : 1; }
    // A picture is right for where it was taken from, and nearly right close to there. Once you have moved on it is taken again, one door at a time.
    if (++turn % (live ? 9 : 4) === 0) { let worst = null, most = .1; for (const l of LINKS[here.name]) { if (!l.seen || l === live || !l.ready) continue; const off = stale(l, eye); if (off > most) { most = off; worst = l; } } if (worst) { inFrame(worst, eye, p1); shoot(worst, p1); } }
    hole.visible = seal.visible = !!live; if (!live) return; const to = places[live.to]; to.root.visible = true;
    // Close up, the doorway is put a little further off than it is, so that neither eye ever looks past it; and it is drawn over everything, so that nothing gets cut off by being too near.
    inFrame(live, eye, p0); const z = p0.z * live.size < .5 ? Math.min(0, p0.z - .09 / live.size) : 0; near.value = p0.z * live.size < .5 && Math.abs(p0.x) < 1 / live.size && p0.y > -.6 && p0.y < 2.9 / live.size ? 1 : 0; for (const m of [mask, empty, lid]) { m.matrix.copy(live.F).multiply(pv.makeTranslation(0, 0, z)); m.matrixWorldNeedsUpdate = true; }
    // What of that place can't be seen through the doorway isn't drawn.
    const narrow = p0.z * live.size > .35, [x0, y0, x1, y1] = live.rect; if (narrow) { [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], i) => corners[i].set(x, y, z).applyMatrix4(live.F)); for (let i = 0; i < 4; i++) { edges[i].setFromCoplanarPoints(eye, corners[i], corners[(i + 1) % 4]); if (edges[i].distanceToPoint(live.center) < 0) edges[i].negate(); } }
    for (const p of to.pieces) { if (p.hide) continue; let on = true; if (narrow && p.box) { q.copy(p.mid).applyMatrix4(live.M); const r = p.r * live.s + .07; for (const e of edges) if (e.distanceToPoint(q) < -r) { on = false; break; } } p.m.visible = on; }
  }
  return { shoot, refresh, alone, enter, tick, get live() { return live; }, get here() { return here; }, links: all, near };
}
