import * as THREE from 'three';
import { canvas, texture } from '../paint.js';
import { U, C, haze, addSky } from './sky.js'; import { solids } from './solid.js';

// The big city below the patio. Made up: it is no real place. Everything is boxes in two draws, with the windows, the streets and the
// traffic worked out in the shader, so it stays light enough for the headset. The dial sets the time of day.
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)];
export const STREET = -96, WATER = -98.5, NEAR = 345; // how far down the street is, the river, and how far away the river starts
// windows: 16 x 16 to a tile. red: where the glass is. green: lit in the whiskey. blue: still lit at two in the morning
function windows(w, h, mullion) { const [c, g] = canvas(1024, 1024), S = 64, x0 = (1 - w) / 2 * S, y0 = (1 - h) / 2 * S; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 16; j++) { let run = 0; for (let i = 0; i < 16; i++) { run = rnd() < .55 ? run : rnd(); const on = run > .48 ? 120 + rnd() * 135 : rnd() < .12 ? 90 : 10, late = rnd() < .085 ? 150 + rnd() * 105 : 0; g.fillStyle = `rgb(255,${on | 0},${late | 0})`; g.fillRect(i * S + x0, j * S + y0, w * S, h * S); if (mullion) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(i * S + S / 2 - 1.5, j * S + y0, 3, h * S); } g.fillStyle = `rgba(255,0,0,.22)`; if (rnd() < .4) g.fillRect(i * S + x0, j * S + y0, w * S, h * S * (.2 + rnd() * .5)); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

class Boxes { // shapes for the city, with a colour, a number of its own, a kind of window (0 none, 1 set in stone, 2 a glass wall) and how much its crown glows
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.k = []; this.i = []; this.solid = []; }
  add(geo, col, kind = 0, glow = 0, sd = rnd()) { const g = geo, P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3, c = C(col), u0 = Math.floor(sd * 997) / 16, v0 = Math.floor(sd * 499) / 16, W = kind === 2 ? 3 : 3.7, H = 3.9; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), nz = N.getZ(i); this.p.push(x, y, z); this.n.push(nx, N.getY(i), nz); this.uv.push(u0 + (Math.abs(nx) > Math.abs(nz) ? z : x) / W / 16, v0 + (y - STREET) / H / 16); this.c.push(c.r, c.g, c.b); this.k.push(sd, kind, glow); } const I = g.index; for (let i = 0; i < I.count; i++) this.i.push(o + I.getX(i)); g.computeBoundingBox(); const { min: a, max: q } = g.boundingBox; if (g.type !== 'TubeGeometry') this.solid.push([a.x, a.y, a.z, q.x, q.y, q.z]); }
  box(x, y0, z, w, h, d, col, kind, glow, sd) { this.add(new THREE.BoxGeometry(w, h, d).translate(x, y0 + h / 2, z), col, kind, glow, sd); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.i); return g; }
}
const STONE = [0xb9a088, 0xa5654a, 0xc9b79c, 0x8e5a44, 0x9a8f86, 0xd2c6b2, 0x7d6a5e, 0xb0785a], GLASSY = [0x6f8796, 0x54707f, 0x8aa0a8, 0x47606e, 0x9aa7a6, 0x5d6d80];

function tower(b, x, z, w, d, h, deco) { // one building. Tall ones step in as they rise
  const y = STREET, sd = rnd(), glassy = h > 90 && rnd() < .55, kind = glassy ? 2 : 1, col = pick(glassy ? GLASSY : STONE); if (h < 95) { b.box(x, y, z, w, h, d, col, kind, 0, sd); return y + h; }
  const round = glassy && rnd() < .14; if (round) { const r = Math.min(w, d) / 2; b.add(new THREE.CylinderGeometry(r, r, h, 22).translate(x, y + h / 2, z), col, 2, 0, sd); b.add(new THREE.CylinderGeometry(r * .8, r * .8, 9, 22).translate(x, y + h + 4.5, z), col, 0, 1); return y + h; }
  const tiers = glassy ? pick([1, 1, 2]) : pick([2, 3, 4]); let ww = w, dd = d, yy = y, left = h; for (let i = 0; i < tiers; i++) { const hh = i === tiers - 1 ? left : left * (.45 + rnd() * .2), crown = i === tiers - 1 && h > 150 ? .55 : 0; b.box(x, yy, z, ww, hh, dd, col, kind, crown, sd); yy += hh; left -= hh; ww *= .76; dd *= .76; }
  if (h > 170 && !glassy) { b.add(new THREE.ConeGeometry(Math.min(ww, dd) * .72, h * .1, 4, 1).rotateY(Math.PI / 4).translate(x, yy + h * .05, z), col, 0, .9); yy += h * .1; } else if (glassy && rnd() < .5) b.box(x, yy, z, ww * .7, 7, dd * .7, 0x59656c, 0, .8);
  if (h > 190) { const m = h * (.1 + rnd() * .1); b.add(new THREE.CylinderGeometry(.35, 1.3, m, 5).translate(x, yy + m / 2, z), 0x6c7478, 0, 0); deco.beacons.push([x, yy + m, z]); } return yy;
}
function rooftop(b, x, y, z, w, d, near) { // the clutter you look down on
  const k = 0x8d857a; for (const [px, pz, pw, pd] of [[0, d / 2 - .25, w, .5], [0, -d / 2 + .25, w, .5], [w / 2 - .25, 0, .5, d], [-w / 2 + .25, 0, .5, d]]) b.box(x + px, y, z + pz, pw, 1.1, pd, 0xb9ad9c, 0);
  b.box(x + (rnd() - .5) * w * .4, y, z + (rnd() - .5) * d * .4, 4 + rnd() * 3, 3.2, 4 + rnd() * 3, pick(STONE), 0); for (let i = 0; i < 3 + rnd() * 4; i++) b.box(x + (rnd() - .5) * w * .75, y, z + (rnd() - .5) * d * .75, 1.4 + rnd() * 2, 1 + rnd(), 1.4 + rnd() * 1.6, 0xaeb2b2, 0);
  if (rnd() < (near ? .55 : .3)) { const tx = x + (rnd() - .5) * w * .5, tz = z + (rnd() - .5) * d * .5, r = 1.9 + rnd() * .5; for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(tx + i * r * .6, y, tz + j * r * .6, .28, 4, .28, 0x4c4038, 0); b.add(new THREE.CylinderGeometry(r, r, 4.2, 14).translate(tx, y + 6, tz), 0x8a6244, 0); b.add(new THREE.ConeGeometry(r * 1.12, 1.9, 14).translate(tx, y + 9, tz), 0x5f4a3c, 0); }
  if (near && rnd() < .3) { b.box(x + w * .18, y, z - d * .15, w * .4, .3, d * .5, 0x5f8a4a, 0); } void k;
}
const AX = 80, AZ = 62, ROAD = 18, LANE = 14; // blocks and streets
function blocks(b, deco, x0, x1, z0, z1, height, keep, tops) { for (let i = Math.ceil(x0 / AX); i <= Math.floor(x1 / AX); i++) for (let j = Math.ceil(z0 / AZ); j <= Math.floor(z1 / AZ); j++) { const cx = (i + .5) * AX, cz = (j + .5) * AZ, W = AX - ROAD, D = AZ - LANE; if (!keep(cx, cz)) continue; const n = rnd() < .22 ? 1 : rnd() < .5 ? 2 : 3, rows = n === 1 ? 1 : 2; for (let p = 0; p < n; p++) for (let q = 0; q < rows; q++) { const w = W / n - 1, d = D / rows - 1, x = cx - W / 2 + (p + .5) * W / n, z = cz - D / 2 + (q + .5) * D / rows, h = height(x, z); if (h < 6) continue; const y = tower(b, x, z, w, d, h, deco); if (tops && h < 90) rooftop(b, x, y, z, w, d, Math.hypot(x, z) < 190); } } }

export function city() {
  seed = 11; const g = new THREE.Group(), tick = [], near = new Boxes(), far = new Boxes(), deco = { beacons: [] }, common = { ...U, punch: { value: windows(.5, .62) }, wall: { value: windows(.9, .74, true) } };
  // this side of the river: low roofs in front, taller to either side
  blocks(near, deco, -900, 900, -NEAR + 34, 150, (x, z) => { const ax = Math.abs(x + z * .15), front = THREE.MathUtils.smoothstep(ax, 60, 330); const shore = THREE.MathUtils.smoothstep(-z, 120, 240) * (1 - THREE.MathUtils.smoothstep(ax, 180, 420)); return (20 + rnd() * 34 + (rnd() < .22 ? 22 : 0)) * (1 - .62 * shore) + front * (1 - shore) * (30 + rnd() * 90) * (rnd() < .5 ? 1 : .35); }, (x, z) => !(Math.abs(x) < 52 && z > -34 && z < 60), true);
  // our own building, and its shoulders
  near.box(0, STREET, 21.2, 9.1, -STREET - .7, 50, 0xa07a62, 1, 0, .3); near.box(0, -.7, 21.2, 9.4, .66, 50.2, 0xd9cdb8, 0); near.box(0, 0, 38, 9, 34, 22, 0x9a7a66, 1, 0, .3); near.box(0, 34, 38, 9.8, 1.2, 22.8, 0xd9cdb8, 0);
  // the far side: the tall part of town, turned a little so its streets don't line up with ours
  const bank = 575; blocks(far, deco, -1500, 1500, -1750, -bank, (x, z) => { const peak = (px, pz, s, h) => h * Math.exp(-(((x - px) / s) ** 2) - ((z - pz) / (s * 1.1)) ** 2), k = peak(-120, -860, 190, 300) + peak(330, -960, 170, 230) + peak(-620, -1050, 210, 170) + peak(820, -900, 150, 130); return 24 + rnd() * 52 + k * (.25 + .75 * rnd() ** .8); }, () => true, false);
  // two you would know it by
  { const x = -92, z = -742; for (const [w, y, h] of [[56, 0, 170], [44, 170, 70], [32, 240, 46], [20, 286, 26]]) far.box(x, STREET + y, z, w, h, w, 0xd8c9ae, 1, y > 200 ? .75 : 0, .42); far.add(new THREE.CylinderGeometry(1.2, 9, 62, 8).translate(x, STREET + 343, z), 0xcdb98f, 0, 1.1); deco.beacons.push([x, STREET + 374, z]); }
  { const x = 268, z = -800, G = new THREE.BoxGeometry(48, 300, 48), P = G.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setY(i, 150 + (P.getX(i) > 0 ? 34 : -20)); } G.computeVertexNormals(); far.add(G.translate(x, STREET + 150, z), 0x7f9dab, 2, .25, .77); }
  const turn = new THREE.Group(); turn.rotation.y = -.13; g.add(turn);
  const build = (geo, flip) => new THREE.ShaderMaterial({ uniforms: common, side: flip ? THREE.BackSide : THREE.FrontSide, defines: flip ? { FLIP: 1 } : {}, vertexShader: `attribute vec3 color, kind; varying vec3 vC, vK, vN, vAt; varying vec2 vUv; void main() { vC = color; vK = kind; vUv = uv; vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform sampler2D punch, wall; uniform vec3 sunCol, top, side, mid, zenith; uniform float lit, late, street, glint; varying vec3 vC, vK, vN, vAt; varying vec2 vUv; ${haze}
void main() {
  vec3 n = normalize(vN), v = normalize(vAt - cameraPosition), at = vAt;
  #ifdef FLIP
  at.y = 2. * ${WATER.toFixed(1)} - at.y; n.y = -n.y;
  #endif
  float up = step(.5, n.y), sd = vK.x, glassy = step(1.5, vK.y);
  vec3 w = mix(texture2D(punch, vUv).rgb, texture2D(wall, vUv).rgb, glassy) * step(.5, vK.y) * (1. - up);
  float s = max(0., dot(n, sun)), deep = smoothstep(${STREET.toFixed(1)}, ${(STREET + 70).toFixed(1)}, at.y);
  vec3 light = mix(side * (.8 + .35 * abs(n.x)), top, up) * mix(.55, 1., deep) + sunCol * s * mix(.45, 1., deep);
  vec3 c = vC * vC * 0. + vC * light;
  c += vC * vec3(1., .55, .22) * street * .55 * exp(-(at.y - ${STREET.toFixed(1)}) / 16.) * (1. - up);
  vec3 r = reflect(v, n); vec3 sky = mix(low, mix(mid, zenith, smoothstep(.15, .7, r.y)), smoothstep(-.1, .25, r.y));
  vec3 glass = vC * .1 + sky * mix(.24, .5, glassy) * (.75 + .25 * sin(sd * 90. + floor(vUv.y * 16.) * 1.7)) + glow * glint * pow(max(0., dot(r, sun)), 10.) * 2.2;
  c = mix(c, glass, w.r);
  float on = mix(w.g * w.g, w.b, late) * lit; c += on * mix(vec3(1., .62, .27), vec3(.86, .9, .85), step(.72, fract(sd * 7.3)) * .8) * (.55 + .5 * fract(sd * 13.1));
  c += vK.z * lit * (1. - .8 * late) * mix(vec3(1., .74, .4), vec3(.6, .85, .9), step(.7, fract(sd * 3.7))) * (vK.y > .5 ? .22 : .6);
  c = hazy(c, at, cameraPosition);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` });
  const nm = new THREE.Mesh(near.geo(), build()), fg = far.geo(), fm = new THREE.Mesh(fg, build()); g.add(nm); turn.add(fm);
  const mirror = new THREE.Mesh(fg, build(0, true)); mirror.scale.y = -1; mirror.position.y = 2 * WATER; turn.add(mirror);
  // the ground, with street lamps and the traffic
  const land = (geo) => new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: common, vertexShader: 'varying vec3 vAt, vL; void main() { vL = position; vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t, street, lit; uniform vec3 top, sunCol; varying vec3 vAt, vL; ${haze}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
vec3 cars(float along, float across, float id, float soft) { float s = across > 0. ? 1. : -1., lane = floor(abs(across) / 3.4), x = along * s + t * (9. + 3. * hash(vec2(id, lane))) , cell = floor(x / 17.), f = fract(x / 17.) * 17.; float here = step(.42, hash(vec2(cell, id * 7. + lane * 3. + s))) * step(lane, 1.5); float dx = abs(f - 8.), dy = abs(abs(across) - (lane + .5) * 3.4); float body = smoothstep(2.4 + soft, 2.2 - soft * .3, dx) * smoothstep(1. + soft, .8, dy); return vec3(here * body, s, hash(vec2(cell, lane + id))); }
void main() {
  vec2 q = vL.xz; float ax = mod(q.x + ${(AX / 2).toFixed(1)}, ${AX.toFixed(1)}) - ${(AX / 2).toFixed(1)}, az = mod(q.y + ${(AZ / 2).toFixed(1)}, ${AZ.toFixed(1)}) - ${(AZ / 2).toFixed(1)}, soft = min(6., length(fwidth(q)));
  float ave = smoothstep(7.4 + soft, 7.2, abs(ax)), str = smoothstep(5.4 + soft, 5.2, abs(az)), road = max(ave, str);
  vec3 sunny = top + sunCol * max(0., sun.y) * .55; vec3 c = mix(vec3(.42, .4, .37), vec3(.1, .1, .11), road) * sunny;
  c += street * vec3(1., .56, .22) * (.1 + .32 * road) * (.6 + .6 * pow(.5 + .5 * cos((ave > str ? q.y : q.x) * .2094), 3.));
  vec3 a = cars(q.y, ax, floor(q.x / ${AX.toFixed(1)} + .5), soft), b = cars(q.x, az, floor(q.y / ${AZ.toFixed(1)} + .5) + 50., soft); vec3 k = a.x * ave > b.x * str ? vec3(a.x * ave, a.yz) : vec3(b.x * str, b.yz); float fade = 1. / (1. + soft * .5);
  vec3 paint = k.z < .25 ? vec3(.9, .68, .1) : k.z < .5 ? vec3(.8) : k.z < .75 ? vec3(.12) : vec3(.35, .1, .1); c = mix(c, paint * sunny, k.x * fade * .9);
  c += k.x * fade * street * (k.y > 0. ? vec3(1.5, .16, .07) : vec3(1.5, 1.25, .85));
  c = hazy(c, vAt, cameraPosition); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` }));
  const flat = (x0, x1, z0, z1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, STREET, (z0 + z1) / 2); g.add(land(flat(-1400, 1400, -NEAR, 400))); turn.add(land(flat(-4200, 4200, -5200, -bank + 26)));
  // the river
  const river = new THREE.Mesh(new THREE.PlaneGeometry(6000, 1000).rotateX(-Math.PI / 2).translate(0, WATER, -600), new THREE.ShaderMaterial({ uniforms: common, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform vec3 water, mid; uniform float t, glint; varying vec3 vAt; ${haze}
void main() { vec2 q = vAt.xz; vec3 v = normalize(vAt - cameraPosition); float soft = clamp(1. - length(fwidth(q)) * .035, .12, 1.);
  float w = sin(q.y * .55 + sin(q.x * .05 + t * .5) * 2.5 + t * .9) * sin(q.y * .23 - q.x * .04 - t * .6) + .6 * sin(q.y * 1.3 + q.x * .21 + t * 1.6) * sin(q.x * .12 + t * .3); w *= soft;
  vec3 n = normalize(vec3(w * .05, 1., w * .11)), r = reflect(v, n); vec3 c = mix(water, mix(low, mid, smoothstep(0., .4, r.y)), .42 + .2 * w); c += glow * glint * pow(max(0., dot(normalize(vec3(r.x, r.y * .35, r.z)), normalize(vec3(sun.x, sun.y * .35, sun.z)))), 60.) * 1.6; c = hazy(c, vAt, cameraPosition); gl_FragColor = vec4(c, clamp(.5 + w * .32, .22, .9));
  #include <colorspace_fragment>
}` })); river.renderOrder = -1; g.add(river);
  // the banks, and a suspension bridge
  const trim = new Boxes(); trim.box(0, WATER - 3, -NEAR + 1, 2800, 6, 3, 0xa89c8a, 0); const deck = STREET + 42, bx = -270, z0 = -NEAR + 60, z1 = -bank - 30, bz = (u) => z0 + (z1 - z0) * u, lean = -.0; void lean; trim.box(bx, deck, (z0 + z1) / 2, 17, 3, z0 - z1 + 180, 0x9a5a48, 0); const T = [.27, .73], topY = deck + 72; for (const u of T) { for (const s of [-1, 1]) trim.box(bx + s * 9, WATER - 4, bz(u), 5, topY - WATER + 8, 7, 0xb86a50, 0); for (const y of [deck - 8, deck + 34, topY - 7]) trim.box(bx, y, bz(u), 18, 5, 5, 0xb86a50, 0); deco.beacons.push([bx, topY + 5, bz(u)]); }
  const bulbs = [], cable = (s, ua, ub, ya, yb, dip) => { const n = 26, pt = (i) => { const u = i / n; return new THREE.Vector3(bx + s * 9, ya + (yb - ya) * u - dip * 4 * u * (1 - u), bz(ua + (ub - ua) * u)); }; trim.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => pt(i))), 26, .75, 5), 0xb86a50); for (let i = 0; i <= n; i++) { const q = pt(i); bulbs.push(q.x, q.y + 1.4, q.z); if (i % 2 === 0 && q.y - deck > 5) trim.box(q.x, deck, q.z, .4, q.y - deck, .4, 0xb86a50, 0); } }; for (const s of [-1, 1]) { cable(s, T[0], T[1], topY, topY, 62); cable(s, -.12, T[0], deck + 4, topY, 14); cable(s, T[1], 1.12, topY, deck + 4, 14); }
  const tm = new THREE.Mesh(trim.geo(), build()); g.add(tm);
  // small lights: bulbs on the bridge, red ones on the tallest roofs, boats, and one aeroplane going over
  const dots = (pos, col, px, amount, blink = 0) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Points(q, new THREE.ShaderMaterial({ uniforms: { t: U.t, street: U.street, lit: U.lit, col: { value: C(col) }, px: { value: px }, scale: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform float t, px, scale; varying float vB; void main() { vB = ${blink ? '.25 + .75 * smoothstep(.2, .8, sin(t * 2.2 + position.x))' : '1.'}; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = scale * px * mix(1., 420. / -p.z, .5); }`, fragmentShader: `uniform vec3 col; uniform float lit; varying float vB; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(col, 1.) * vB * ${amount} * (exp(-d * d * 7.) + step(d, .28) * .8) * step(d, 1.);\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; return m; };
  const bl = dots(bulbs, 0xffd9a0, 7, 'clamp(lit, 0., 1.)'), local = []; const red = dots(deco.beacons.flat().map((v) => v), 0xff3a22, 9, 'clamp(lit * 1.2, .12, 1.)', 1); void local; g.add(bl); { const flat3 = []; for (const p of deco.beacons) { const v = new THREE.Vector3(...p); if (p[2] < -bank + 40 && p[0] !== bx) v.applyAxisAngle(new THREE.Vector3(0, 1, 0), turn.rotation.y); flat3.push(v.x, v.y, v.z); } red.geometry.setAttribute('position', new THREE.Float32BufferAttribute(flat3, 3)); g.add(red); }
  const boats = new Boxes(); for (const [x, z, s] of [[40, -440, 1], [190, -500, .8], [-90, -470, .7]]) { boats.box(x, WATER, z, 34 * s, 4 * s, 9 * s, 0xeee6d6, 0); boats.box(x, WATER + 4 * s, z, 26 * s, 3.4 * s, 7 * s, 0xf2ead8, 1, .5); boats.box(x + 4 * s, WATER + 7.4 * s, z, 8 * s, 3 * s, 5 * s, 0xc4553c, 0); } const boat = new THREE.Mesh(boats.geo(), nm.material); g.add(boat);
  const plane = dots([0, 0, 0, 9, .5, 0], 0xffffff, 6, '1.', 0), wink = dots([4, 0, 0], 0xff4028, 9, '1.', 1); const jet = new THREE.Group(); jet.add(plane, wink); g.add(jet);
  tick.push((t) => { U.t.value = t; boat.position.x = ((t * 3.2 + 300) % 900) - 450; jet.position.set(((t * 26) % 3600) - 1800, 330, -1150); });
  addSky(g, tick, rnd);
  // for flying through it. The far side is turned, so there you are turned back before asking
  const here = solids(), over = solids(), p = new THREE.Vector3(), q = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); for (const b of [...near.solid, ...trim.solid]) here.box(b); for (const b of far.solid) over.box(b); const back = (v, to) => to.copy(v).applyAxisAngle(Y, -turn.rotation.y);
  return { group: g, solid: (to, from) => here.into(to, from) || over.into(back(to, p), back(from, q)), tick, tris: [near, far, far, trim].reduce((a, q) => a + q.i.length / 3, 0), points: (k) => g.traverse((o) => { if (o.material?.uniforms?.scale) o.material.uniforms.scale.value = k; }) };
}
