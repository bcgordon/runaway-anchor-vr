import * as THREE from 'three';
import * as paint from '../paint.js'; import { clouds as cloudMap } from '../skydome.js'; import { playerTop } from '../playertops.js'; import { LAYERS, table } from './skins.js'; import { MOON } from './switches.js';

// Everything the dream house is painted with. The light is already in the colours (scripts/bake.mjs), so nothing here works out a lamp: there is what a thing is made of (skins.js), haze, the net of light that water throws, the water itself, and the sky.
// Every place keeps its own measures. `inv` takes a point in the world back to them, so a place looks the same whether you stand in it or see it through a door from the house.
const col = (c) => new THREE.Color(c), END = '\n#include <colorspace_fragment>\n}';
export const clock = { value: 0 };
export const SKIES = { // the sky and the haze behind each door
  home: { top: '#6fb0e4', mid: '#bfdcea', low: '#f6e6c8', glow: '#fff0c8', cloud: .8, fog: '#e2dcc4', dens: .013 },
  jungle: { top: '#d2ecb8', mid: '#d8efb4', low: '#bfdca0', glow: '#fffbd0', cloud: 0, fog: '#a9cf8a', dens: .021 },
  spring: { top: '#8fd0ee', mid: '#cfeefa', low: '#ffffff', glow: '#ffffff', cloud: .8, fog: '#5fb0b8', dens: .012 },
  falls: { top: '#8fd0f0', mid: '#d0f0e4', low: '#eaf8d8', glow: '#fffce0', cloud: .6, fog: '#d8f0d0', dens: .011 },
  brook: { top: '#8cc8ea', mid: '#d3ecd8', low: '#eef5c8', glow: '#fff8d0', cloud: .5, fog: '#d3e6a8', dens: .013 },
  canal: { top: '#4fa3e0', mid: '#a9dbf0', low: '#f6f0d8', glow: '#fff6d4', cloud: .8, fog: '#f0e6c8', dens: .006 },
  attic: { top: '#4a9be4', mid: '#a8d6f2', low: '#fde6dc', glow: '#fff0d0', cloud: .9, fog: '#fbeae4', dens: .0055 },
};
export const NIGHT = { top: '#070d1c', mid: '#0d1a30', low: '#16283c', glow: '#0d1a30', cloud: .12, fog: '#0b1722', dens: .016 }; // the house after dark (lights.js)

// ---- pictures, all made on the spot
const once = (f) => { let v; return () => (v ??= f()); };
const loaded = []; export let pictures = null; // pictures: once they are all here
const sheet = once(() => { const map = new THREE.TextureLoader().load(new URL('./art.webp', import.meta.url).href, () => came(), undefined, () => came()); let came; loaded.push(new Promise((ok) => { came = ok; })); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; }); // the posters, paintings and rugs of the house, all on one sheet (scripts/dreamart.mjs)
// The skins (scripts/dreamskins.py): each file has how light it is on its left half, and which way the colour leans on its right. In the headset they lie on top of each other in one picture, two numbers to a dot
const FILES = import.meta.glob('./skins/*.webp', { eager: true, query: '?url', import: 'default' }), SIDE = 1024;
async function halves(name, into, at) { const img = new Image(); img.src = FILES[`./skins/${name}.webp`]; await img.decode(); const c = document.createElement('canvas'); c.width = SIDE * 2; c.height = SIDE; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); for (let y = 0; y < SIDE; y += 256) { const d = g.getImageData(0, y, SIDE * 2, 256).data; for (let j = 0; j < 256; j++) for (let x = 0, o = at + (y + j) * SIDE * 2, p = j * SIDE * 8, q = p + SIDE * 4; x < SIDE; x++, o += 2, p += 4, q += 4) { into[o] = d[p]; into[o + 1] = d[q]; } } }
const stack = once(() => { const size = SIDE * SIDE * 2, data = new Uint8Array(size * LAYERS.length), t = new THREE.DataArrayTexture(data, SIDE, SIDE, LAYERS.length); t.format = THREE.RGFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; loaded.push((async () => { for (const [i, n] of LAYERS.entries()) await halves(n, data, i * size).catch((e) => { console.warn(e); data.fill(128, i * size, (i + 1) * size); }); t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; })()); return t; }); // once it is in the headset, the copy in memory is let go of
const cutouts = once(() => { const data = new Uint8Array(SIDE * SIDE * 2), t = new THREE.DataTexture(data, SIDE, SIDE, THREE.RGFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; loaded.push(halves('cards', data, 0).then(() => { t.needsUpdate = true; }).catch((e) => console.warn(e))); return t; });
const SKIN = once(() => { const l = table(); return { n: l.length, a: l.map((s) => new THREE.Vector4(...s.a)), b: l.map((s) => new THREE.Vector3(...s.b)) }; });
export const TEX = { art: sheet, top_oym: once(() => playerTop('oym')) };
export function fetchPictures() { sheet(); stack(); cutouts(); return (pictures = Promise.all(loaded)); }
export const heavy = () => [sheet(), stack(), cutouts()];
export const SHINE = { brass: .4, enamel: .1, gloss: .14, ebony: .045, glass: .22, chrome: .3 };
const TWO = ['leaf', 'skin2', 'card'], SKINS = ['skin', 'skin2', 'leaf']; // seen from both sides
const tile = (data, n, f) => { const t = new THREE.DataTexture(data, n, n, f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
const rough = (n, seed) => { let s = seed; const a = Float32Array.from({ length: n * n }, () => (s = (s * 16807) % 2147483647) / 2147483647); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v), at = (p, q) => a[((q % n) + n) % n * n + ((p % n) + n) % n], A = at(i, j), B = at(i + 1, j), C = at(i, j + 1), D = at(i + 1, j + 1); return [A + (B - A) * f + (C - A) * g + (A - B - C + D) * f * g, 6 * u * (1 - u) * (B - A + (A - B - C + D) * g), 6 * v * (1 - v) * (C - A + (A - B - C + D) * f)]; }; };
// a soft, bumpy wobble that repeats every 32 units. Red: how high it is there. Green and blue: which way it slopes
const noiseTex = once(() => { const N = 256, f = rough(32, 77), d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [v, dx, dy] = f((x + .5) / 8, (y + .5) / 8); d.set([v * 255, 127.5 + dx * 84, 127.5 + dy * 84, 255], (y * N + x) * 4); } return tile(d, N, THREE.RGBAFormat); });
// the net of light on the bottom of a pool. It repeats every 8 units; two of them sliding over each other make it dance
const netTex = once(() => { const N = 256, m = [10, 13, 18].map((n, i) => rough(n, 31 + i * 7)), d = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, a = m[0](u * 10, v * 10)[0] * 1.1, b = m[0](u * 10 + 3.3, v * 10 + 7)[0] * 1.1, p = 1 - Math.abs(2 * m[1](u * 13 + a * 1.6, v * 13 + b * 1.6)[0] - 1), q = 1 - Math.abs(2 * m[2](v * 18 + b * 2.2 + 3, u * 18 + a * 2.2 + 3)[0] - 1); d[y * N + x] = Math.min(255, (p ** 7 * .9 + q ** 8 * .55 + (p * q) ** 3 * .9) * 106); } return tile(d, N, THREE.RedFormat); });
export const glowTex = once(() => { const [c, g] = paint.canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.18, 'rgba(255,255,255,.4)'); q.addColorStop(.5, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return paint.texture(c); });
const beamTex = once(() => { const [c, g] = paint.canvas(256, 256), im = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = x / 128 - 1, e = Math.max(0, 1 - Math.abs(u) ** 1.8) ** 2, v = .7 + .3 * Math.sin(u * 8 + 1) * Math.sin(u * 19); im.data.set([255, 255, 255, 255 * e * v * Math.min(1, y / 50) * (1 - Math.max(0, y - 170) / 86 * .75)], (y * 256 + x) * 4); } g.putImageData(im, 0, 0); return paint.texture(c); });
const cloudTex = once(() => cloudMap((() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })()).map);
const NOISE = 'uniform sampler2D noise, net; uniform float t; float n(vec2 p) { return texture2D(noise, p / 32.).r; } vec3 slope(vec2 p) { vec3 v = texture2D(noise, p / 32.).rgb; return vec3(v.r, (v.gb - .5) * 3.03); } float ridge(vec2 p, float s) { float a = texture2D(net, (p + vec2(s * .11, s * -.07)) / 8.).r, b = texture2D(net, (p.yx * 1.13 + vec2(s * -.09, s * .1) + 3.) / 8.).r; return sqrt(a * b) * 2.7 + .12 * (a + b); }';

// ---- what every place shares with its own materials
export function own(name, head) {
  const a = SKIES[name], ca = head.caustic, fog = col(a.fog);
  return { on: { value: new Float32Array(32).fill(1) }, lum: { value: new THREE.Vector3(1, 1, 1) }, shafts: { value: 1 }, inv: { value: new THREE.Matrix4() }, unit: { value: 1 }, clip: { value: new THREE.Vector4(0, 0, 0, 1) }, fog: { value: new THREE.Vector3(Math.sqrt(fog.r), Math.sqrt(fog.g), Math.sqrt(fog.b)) }, dens: { value: a.dens }, sun: { value: new THREE.Vector3(...head.sun.dir) }, env: { value: null },
    caCol: { value: col(ca?.color || '#fff').multiplyScalar(ca?.amt || 0) }, caAt: { value: new THREE.Vector4(ca?.mid[0] || 0, ca?.mid[1] || 0, ca?.r || 1, ca?.y || 1) }, caTo: { value: new THREE.Vector2(ca?.y < 0 ? ca.y - .3 : (ca?.y || 1) * .3, ca?.up || 1e3) } }; // caTo: how far down the light is at its strongest, and from what height it dances on a ceiling over the water
}
// A material comes in three: for the place you are in (own), for one seen through a door (thru), and that again with everything on this side of the door cut away (clip).
const STENCIL = { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 1 };
function three(o, defines = {}, extra = {}) { const make = (more, props) => Object.assign(new THREE.ShaderMaterial({ ...o, defines: { ...defines, ...more } }), extra, props); let a, b, c; return { get own() { return (a ??= make({}, {})); }, get thru() { return (b ??= make({}, STENCIL)); }, get clip() { return (c ??= make({ CLIP: 1, LOCAL: 1 }, STENCIL)); } }; }
const CUT = '\n#ifdef CLIP\nif (dot(vL, clip.xyz) + clip.w < 0.) discard;\n#endif\n';

export function surface(u, sur, net, bones = null) { // bones: for what moves by itself, a matrix for each of its parts. Leaves stir a little in the air
  const map = sur === 'card' ? cutouts() : TEX[sur]?.(), k = SHINE[sur], defines = {}, skin = SKINS.includes(sur), own = skin || sur === 'card' ? SKIN() : null; if (map || skin) defines.MAPPED = 1; if (own) defines.SKIN = own.n; if (sur === 'card') Object.assign(defines, { CARD: 1, WIND: 1 }); if (net) Object.assign(defines, { NET: 1, LOCAL: 1 }); if (k) Object.assign(defines, { SHINY: 1, LOCAL: 1 }); if (bones) defines.BONES = bones.length; else if (sur === 'leaf') defines.WIND = 1; if (u.spill) Object.assign(defines, { SPILL: 1, LOCAL: 1 });
  return three({ side: TWO.includes(sur) ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: sur === 'card', uniforms: { ...u, t: clock, map: { value: map || null }, noise: { value: noiseTex() }, net: { value: netTex() }, shine: { value: k || 0 }, ...(own ? { skins: { value: skin ? stack() : null }, skinA: { value: own.a }, skinB: { value: own.b } } : {}), ...(bones ? { bones: { value: bones } } : {}) },
    vertexShader: `attribute vec4 tint; varying vec3 vC; varying float vD; uniform float unit; uniform mat4 inv; varying vec2 vU; varying vec3 vL, vN, vE;
#ifdef SKIN
uniform vec4 skinA[SKIN]; uniform vec3 skinB[SKIN]; flat varying vec4 vA; flat varying vec3 vB;
#endif
#ifdef BONES
attribute float bone; uniform mat4 bones[BONES];
#endif
#ifdef WIND
uniform float t;
#endif
#ifdef SPILL
uniform vec4 spill; uniform vec3 spillCol;
#endif
void main() { vec4 at = vec4(position, 1.);
#ifdef BONES
mat4 bent = bones[int(bone + .5)]; at = bent * at;
#endif
vec4 w = modelMatrix * at;
#ifdef WIND
{ vec3 q = (inv * w).xyz, d = vec3(sin(t * 1.1 + q.x * .9 + q.z * .6), .5 * sin(t * 1.7 + q.x * 1.7 + q.y), sin(t * .9 + q.z * 1.1 + q.y * .7)) * .014 * (.6 + .4 * sin(t * .37 + q.x * .21)); w.xyz += unit * unit * (d * mat3(inv)); }
#endif
vec4 p = viewMatrix * w; vC = pow(tint.rgb, vec3(2.2)); vD = length(p.xyz) / unit; gl_Position = projectionMatrix * p;
#ifdef MAPPED
vU = uv / 4096.;
#endif
#ifdef SKIN
{ int s = int(tint.a * 255. + .5); vA = skinA[s]; vB = skinB[s]; }
#endif
#ifdef LOCAL
vL = (inv * w).xyz;
#endif
#ifdef SHINY
vN = normal;
#ifdef BONES
vN = mat3(bent) * vN;
#endif
vE = vL - (inv * vec4(cameraPosition, 1.)).xyz;
#endif
#ifdef SPILL
{ vec3 d = vL - spill.xyz; vC *= 1. + spillCol * spill.w / (.35 + dot(d, d)); }
#endif
}`,
    fragmentShader: `varying vec3 vC; varying float vD; varying vec2 vU; varying vec3 vL, vN, vE; uniform sampler2D map; uniform samplerCube env;
#ifdef SKIN
flat varying vec4 vA; flat varying vec3 vB; uniform sampler2DArray skins;
#endif
 uniform float shine, dens; uniform vec3 fog, caCol; uniform vec4 clip, caAt; uniform vec2 caTo; ${NOISE}
void main() { ${CUT}
#ifdef BONES // whatever swings or flies past close to your face melts away for that moment
if (vD < .42) { vec2 g = mod(gl_FragCoord.xy, 4.); if (fract(dot(floor(g), vec2(.5625, .3125)) + .03125) > smoothstep(.14, .42, vD)) discard; }
#endif
vec3 c = vC;
#ifdef MAPPED
#ifdef CARD // twigs: what is between the leaves is left out
{ vec2 g = texture2D(map, vU).rg, px = vU * 1024.; float far = max(0., .5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))))), a = g.g * (1. + far * .22); a = clamp((a - .45) / max(fwidth(a), .001) + .5, 0., 1.); if (a < .3) discard; gl_FragColor.a = a; c *= g.r * g.r * vA.z; }
#elif defined(SKIN)
{ vec2 g = texture(skins, vec3(vU, vA.x)).rg; c *= mix(1., g.r * g.r * vA.z, vA.y) * (1. + vB * (g.g * 2. - 1.)); }
#else
c *= texture2D(map, vU).rgb;
#endif
#endif
#ifdef NET
{ float k = max(smoothstep(caAt.w, caTo.x, vL.y), .55 * step(caTo.y, vL.y)) * smoothstep(caAt.z, caAt.z * .6, distance(vL.xz, caAt.xy)); if (k > 0.) { vec3 f = cross(dFdx(vL), dFdy(vL)), a = abs(f); vec2 q = a.y > .6 * length(f) ? vL.xz : a.x > a.z ? vL.zy : vL.xy; c += (c * 1.6 + .02) * caCol * k * ridge(q * .85, t) * (a.y > .6 * length(f) ? .62 : 1.); } }
#endif
#ifdef SHINY
c = mix(c, textureCube(env, reflect(normalize(vE), normalize(vN))).rgb, shine);
#endif
float h = vD * dens; c = mix(sqrt(c), fog, 1. - exp(-h * h));
#ifdef CARD
gl_FragColor.rgb = c * c;
#else
gl_FragColor = vec4(c * c, 1.);
#endif${END}` }, defines);
}

export function sky(name, u) {
  const a = SKIES[name], own = u.heaven = { top: { value: col(a.top) }, mid: { value: col(a.mid) }, low: { value: col(a.low) }, glow: { value: col(a.glow) }, cl: { value: a.cloud }, moon: { value: new THREE.Vector4(...MOON, 0) } }; { const m = own.moon.value, l = Math.hypot(m.x, m.y, m.z); m.set(m.x / l, m.y / l, m.z / l, 0); }
  return three({ side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: cloudTex() }, ...own, sun: u.sun },
    vertexShader: 'varying vec3 d; varying vec2 vU; void main() { d = position; vU = uv; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position * 100., 1.); gl_Position.z = gl_Position.w * .99999; }',
    fragmentShader: `uniform sampler2D map; uniform vec3 top, mid, low, glow, sun; uniform vec4 moon; uniform float cl; varying vec3 d; varying vec2 vU; void main() { vec3 v = normalize(d); float e = v.y, s = max(0., dot(v, sun)); vec3 c = mix(low, mid, smoothstep(-.02, .28, e)); c = mix(c, top, smoothstep(.2, .85, e)); c = mix(c, glow, .8 * pow(s, 14.) + .2 * pow(s, 3.)); if (cl > 0.) { vec4 m = texture2D(map, vec2(vU.x, ((vU.y - .5) * 180. - 4.) / 58.)); float k = smoothstep(.16, mix(.98, .62, m.g), m.r) * cl * step(.05, e); vec3 lit = mix(vec3(.72, .82, .92), vec3(1.), smoothstep(0., .85, m.g)); c = mix(c, moon.w > 0. ? lit * vec3(.05, .08, .13) : lit, k * .9); } if (moon.w > 0.) { float k = dot(v, moon.xyz); c += vec3(.12, .16, .22) * pow(max(0., k), 60.); c = mix(c, vec3(.93, .94, .88) * (.8 + .2 * smoothstep(.9994, .9999, k)), smoothstep(.99925, .99945, k)); } gl_FragColor = vec4(c, 1.);${END}` });
}

// the stars over the house at night: soft points, so that they don't flicker when you turn your head
export function stars(u) { let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, p = [], k = []; for (let i = 0; i < 620; i++) { const y = .12 + .88 * rnd(), a = rnd() * 6.2832, r = Math.sqrt(1 - y * y); p.push(Math.sin(a) * r, y, Math.cos(a) * r); k.push(.25 + .75 * rnd() ** 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); const m = new THREE.Points(g); m.frustumCulled = false; m.renderOrder = 11; m.userData.of = three({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u }, vertexShader: 'attribute float k; varying float vK; void main() { vK = k; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position * 100., 1.); gl_Position.z = gl_Position.w * .99998; gl_PointSize = 3. + 3.5 * k; }', fragmentShader: 'varying float vK; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.86, .92, 1.) * vK, smoothstep(1., .1, d)); }' }); return m; }

// ---- water
const AT = 'uniform mat4 inv; varying vec2 vUv; varying vec3 vL, vE; void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.); vL = (inv * p).xyz; vE = vL - (inv * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
const HEAD = `${NOISE} uniform float alpha, flow, speed, seed; uniform vec3 sun, tint, deep, shine, foam, beam, splash, lum; uniform vec2 size; uniform float steps[6]; uniform vec4 clip; varying vec2 vUv; varying vec3 vL, vE; void main() { ${CUT}`;
const WATER = {
  pool: `vec3 v = normalize(vE); vec2 p = vL.xz - vec2(0., t * flow), q = p * 1.7 + vec2(t * .12, -t * .09); vec3 g1 = slope(q), g2 = slope(q * 2.3 + 4.); float sp = 0.; vec2 b = .06 * (g1.yz + 1.15 * g2.yz); if (splash.z > 0.) { float d = distance(vL.xz, splash.xy); sp = smoothstep(splash.z * 1.5, 0., d); b += sin(d * 9. - t * 5.) * exp(-d * .55) * .05; }
  vec3 nn = normalize(vec3(-b.x * 1.6, 1., -b.y * 1.6)), r = reflect(v, nn); float f = .05 + .8 * pow(1. - max(0., dot(-v, nn)), 4.); vec3 c = mix(deep, tint, smoothstep(.05, .7, -v.y)); float cs = ridge(p * .55, t), lit = beam.z > 0. ? smoothstep(beam.z * 1.25, beam.z * .55, distance(p, beam.xy)) : .35; c += tint * cs * (.25 + 1.5 * lit); c = mix(c, vec3(.92, 1., .95), lit * step(.01, beam.z) * .25); c = mix(c, mix(tint * .8, shine, smoothstep(.0, .8, r.y)), f * .75); c += shine * pow(max(0., dot(r, sun)), 90.) * .8; float fo = sp > 0. ? sp * smoothstep(.35, .75, n(p * 5. - t * vec2(.5, -1.2)) * .7 + sp * .6) : 0.; if (splash.z < 0.) fo = .5 * smoothstep(-splash.z, splash.z * -.35, distance(vL.xz, splash.xy)) * smoothstep(.5, .78, .6 * n(p * 7. + vec2(t * .8, -t * .6)) + .4 * n(p * 15. - vec2(t * 1.1, t * .7))); c = mix(c, vec3(1.), fo * .9); gl_FragColor = vec4(c, clamp(alpha + f * .5 + fo + cs * .15, 0., 1.));`,
  stream: `vec3 v = normalize(vE); float s = vUv.y - t * speed, x = vUv.x * 2. - 1., edge = abs(x); vec2 q = vec2(x * 2.6 + .6 * n(vec2(s * .7, x * 2.)), s * .9); float a = n(q * 1.5) * .6 + n(q * vec2(5., 1.7) + 3.) * .4, line = smoothstep(.62, .8, n(vec2(x * 7. + a * 1.6, s * .75))), cs = ridge(vec2(x * 1.4, vUv.y * .8 - t * speed * .35), t * .8), rush = 0.; for (int i = 0; i < 6; i++) { float d = vUv.y - steps[i]; rush = max(rush, smoothstep(-.35, .05, d) * exp(-max(0., d) * 1.1)); }
  float f = .06 + .7 * pow(1. - max(0., -v.y), 4.); vec3 c = tint * (.6 + .45 * a) + tint * cs * .7 + vec3(.9, 1., .8) * cs * .12; c = mix(c, vec3(.75, .88, .62), f * .5); float fo = clamp(line * .22 + rush * smoothstep(.3, .62, a + rush * .22) + smoothstep(.78, .92, edge + (a - .5) * .3) * smoothstep(.4, .7, n(vec2(x * 6., s * 2.4))) * .7, 0., 1.); c = mix(c, foam * .92, fo * .8); gl_FragColor = vec4(c, clamp(alpha + f * .4 + fo * .5 + cs * .1, 0., 1.) * smoothstep(1., .9, edge));`,
  curtain: 'float y = pow(vUv.y, .62), x = vUv.x * 5. + seed; float a = n(vec2(x * 5., y * 3.2 - t * 1.5)), b = n(vec2(x * 13. + a, y * 5. - t * 2.3)), k = n(vec2(x * 31., y * 8. - t * 3.1)), body = a * .5 + b * .32 + k * .18, thick = n(vec2(x * 1.15 + 2.7, seed + y * .35)); float open = smoothstep(.12, .36, thick + (b - .5) * .22); vec3 c = mix(vec3(.23, .62, .60), vec3(.93, 1., .95), smoothstep(.34, .72, body)); c += vec3(1., 1., .85) * smoothstep(.72, .86, body) * .35; gl_FragColor = vec4(c, open * alpha * mix(.5, 1.25, smoothstep(.3, .7, body)));',
  veil: 'float y = pow(vUv.y, .72) * size.y, x = vUv.x * size.x + seed; float s = n(vec2(x * 4., y * .8 - t * 2.4)) * .5 + n(vec2(x * 11., y * 1.5 - t * 3.6)) * .32 + n(vec2(x * 26., y * 2.6 - t * 4.6)) * .18, ed = (s - .5) * .22, e = smoothstep(0., .16, vUv.x + ed) * smoothstep(1., .84, vUv.x + ed); vec3 c = mix(vec3(.36, .74, .82), vec3(1., .99, .96), smoothstep(.3, .62, s + .25 * vUv.y)); c += vec3(1., .9, .7) * smoothstep(.66, .85, s) * .3; gl_FragColor = vec4(c, alpha * e * mix(.5, 1., smoothstep(.3, .66, s)) * smoothstep(1., .45, vUv.y + (s - .5) * .3));',
  fall: 'float y = pow(vUv.y, .7), x = vUv.x; float s = n(vec2(x * 13., y * 5. - t * 2.2)) * .55 + n(vec2(x * 33., y * 9. - t * 3.4)) * .45, e = smoothstep(0., .14, x + (s - .5) * .14) * smoothstep(1., .86, x + (s - .5) * .14); vec3 c = mix(vec3(.30, .66, .62), vec3(1.), smoothstep(.28, .66, s + .2 * vUv.y)); gl_FragColor = vec4(c, e * mix(.66, .97, smoothstep(.35, .7, s)));',
};
const SOFT = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
export function water(u, w) {
  const uniforms = { ...u, lum: { value: new THREE.Vector3(1, 1, 1) }, t: clock, noise: { value: noiseTex() }, net: { value: netTex() }, tint: { value: col(w.tint || '#fff') }, deep: { value: col(w.deep || w.tint || '#fff') }, shine: { value: col(w.shine || '#fff') }, foam: { value: col(w.foam || '#fff') }, alpha: { value: w.alpha ?? .8 }, speed: { value: w.speed || 1 }, flow: { value: w.flow || 0 }, size: { value: new THREE.Vector2(...(w.size || [1, 1])) }, seed: { value: w.seed || 0 }, beam: { value: new THREE.Vector3(...(w.beam || [0, 0, 0])) }, splash: { value: new THREE.Vector3(...(w.splash || [0, 0, 0])) }, steps: { value: [0, 1, 2, 3, 4, 5].map((i) => w.steps?.[i] ?? -99) } };
  return three({ uniforms, vertexShader: AT, fragmentShader: `${HEAD}${WATER[w.kind]} gl_FragColor.rgb *= lum;${END}`, ...SOFT }, {}, { userData: { water: uniforms } });
}

// ---- soft round things that always face you: glows, mist, steam, fireflies. All of one place in a single shape. add: 1 for light, 0 for mist
const quad = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; }, per = (g, name, list, k) => g.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from(list), k));
const mesh = (g, order) => { const m = new THREE.Mesh(g); m.frustumCulled = false; m.renderOrder = order; return m; }, OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export function puffs(u, list) { // [x, y, z, size, color, how strong, add, sways, which lamp it belongs to]
  const g = quad(list.length), c = new THREE.Color(); per(g, 'at', list.flatMap((p) => p.slice(0, 4)), 4); per(g, 'hue', list.flatMap(([, , , , h, o]) => [...c.set(h).toArray(), o]), 4); per(g, 'way', list.flatMap(([, , , , , , a, s, w]) => [a ? 1 : 0, s || 0, w || 0]), 3); const m = mesh(g, 6);
  m.userData.of = three({ ...OVER, uniforms: { ...u, map: { value: glowTex() }, t: clock }, vertexShader: 'attribute vec4 at, hue; attribute vec3 way; uniform float t, unit, on[32]; varying vec2 vUv; varying vec4 vH; varying float vA; void main() { vUv = uv; vH = hue; vH.a *= on[int(way.z + .5)]; vA = way.x; vec3 c = at.xyz; if (way.y > 0.) { float k = dot(at.xyz, vec3(3.7, 9.1, 5.3)); c += way.y * vec3(sin(t * .5 + k), .5 * sin(t * .8 + k * 2.), cos(t * .4 + k * 1.7)); vH.a *= .55 + .45 * sin(t * 1.9 + k * 5.); } vec4 p = modelViewMatrix * vec4(c, 1.); p.xy += position.xy * at.w * .5 * unit; gl_Position = projectionMatrix * p; }', fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vH; varying float vA; void main() { float a = texture2D(map, vUv).a * vH.a; gl_FragColor = vec4(vH.rgb, 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - vA)); }` }); return m;
}
// ---- shafts of sun coming down through the leaves
export function shafts(u, { at, dir, len, y, k, color }) {
  const g = quad(at.length); per(g, 'at', at.flatMap(([x, z, w]) => [x, y, z, w]), 4); per(g, 'power', at.map((_, i) => k * (.75 + .5 * ((i * 7) % 5) / 5)), 1); const m = mesh(g, 5);
  m.userData.of = three({ ...SOFT, blending: THREE.AdditiveBlending, uniforms: { ...u, map: { value: beamTex() }, axis: { value: new THREE.Vector3(...dir).normalize() }, len: { value: len }, color: { value: col(color) } }, vertexShader: 'attribute vec4 at; attribute float power; uniform mat4 inv; uniform vec3 axis; uniform float len; varying vec2 vUv; varying float vP; void main() { vUv = uv; vP = power; vec3 eye = (inv * vec4(cameraPosition, 1.)).xyz, wide = normalize(cross(axis, eye - at.xyz)); gl_Position = projectionMatrix * modelViewMatrix * vec4(at.xyz + wide * position.x * at.w * .5 + axis * (position.y * .5 + .5) * len, 1.); }', fragmentShader: `uniform sampler2D map; uniform vec3 color; uniform float shafts; varying vec2 vUv; varying float vP; void main() { gl_FragColor = vec4(color, texture2D(map, vUv).a * vP * shafts);${END}` }); return m;
}
// ---- the clouds round the attic's porch. Each is a plain solid heart, with a soft edge laid over it that always faces you, worked out as if it were round
const CLOUD = `${NOISE} uniform vec3 sun, fog; vec4 cloud(vec3 q, vec3 nn, vec3 v, float far, float f) { float s = .55, k = (n(q.xy * s) + n(q.yz * s + 5.) + n(q.zx * s + 9.)) / 3., k2 = (n(q.xy * s * 3.) + n(q.yz * s * 3. + 2.)) * .5, e = smoothstep(.1, .62, f + (k - .5) * .7 + (k2 - .5) * .35), l = clamp(.55 * (nn.y * .5 + .5) + .45 * (dot(nn, sun) * .5 + .5) + (k - .5) * .25, 0., 1.); vec3 c = mix(vec3(.60, .58, .76), vec3(1., .97, .93), smoothstep(.18, .92, l + (k2 - .5) * .22)); c += vec3(.12, .07, 0.) * pow(max(0., dot(v, sun)), 6.); return vec4(mix(c, fog * fog, 1. - exp(-pow(far * .0062, 2.))), e * .96); }`;
export function clouds(u, list) {
  const uniforms = { ...u, t: clock, noise: { value: noiseTex() }, net: { value: netTex() } }, eye = [0, 2, -4], far = (c) => Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]), near = [...list].sort((a, b) => far(a) - far(b)), ball = new THREE.IcosahedronGeometry(1, 2), core = new THREE.InstancedBufferGeometry(); core.setAttribute('position', ball.attributes.position); core.instanceCount = list.length;
  const put = (g, l) => { per(g, 'at', l.flatMap((c) => c.slice(0, 3)), 3); per(g, 'big', l.flatMap((c) => c.slice(3, 6)), 3); }; put(core, near); const solid = mesh(core, 3), edge = quad(list.length); put(edge, [...near].reverse()); const soft = mesh(edge, 1);
  solid.userData.of = three({ uniforms, vertexShader: 'attribute vec3 at, big; uniform mat4 inv; varying vec3 q, nn, vE; void main() { nn = position; q = at + big * position * .8; vE = q - (inv * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }', fragmentShader: `${CLOUD} varying vec3 q, nn, vE; void main() { float far = length(vE); vec3 v = vE / far, w = normalize(nn); gl_FragColor = vec4(cloud(q, w, v, far, 1.).rgb, 1.);${END}` });
  soft.userData.of = three({ ...SOFT, uniforms, vertexShader: 'attribute vec3 at, big; uniform mat4 inv; varying vec3 vE, vO, vS, vA; void main() { vec3 eye = (inv * vec4(cameraPosition, 1.)).xyz, e = (eye - at) / big; float d = length(e); vec3 f = e / d, r = normalize(cross(abs(f.y) > .95 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), f)), up = cross(f, r); float w = d < 1.03 ? 0. : min(4., d / sqrt(d * d - 1.)); vec3 s = (r * position.x + up * position.y) * w; vO = e; vS = big; vA = at; vE = at + s * big - eye; gl_Position = projectionMatrix * modelViewMatrix * vec4(at + s * big + normalize(eye - at) * min(big.x, big.y) * .5, 1.); if (w == 0.) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: `${CLOUD} varying vec3 vE, vO, vS, vA; void main() { vec3 d = normalize(vE / vS); float b = -dot(vO, d); vec3 c = vO + d * b; float m = 1. - dot(c, c); if (m < .004) discard; vec3 h = vO + d * (b - sqrt(m)); float near = smoothstep(1.02, 1.6, length(vO)); vec4 k = cloud(vA + h * vS, h, normalize(vE), length(vE), sqrt(m)); gl_FragColor = vec4(k.rgb, k.a * near);${END}` });
  return { solid, soft };
}
// the soft shadow under an animal that walks about
export function shadow(u) { return three({ ...SOFT, side: THREE.FrontSide, uniforms: { ...u, map: { value: glowTex() } }, vertexShader: 'uniform mat4 inv; varying vec2 vUv; varying vec3 vL; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vL = (inv * w).xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform sampler2D map; uniform vec4 clip; varying vec2 vUv; varying vec3 vL; void main() { ${CUT} float d = length(vUv - .5) * 2.; gl_FragColor = vec4(.03, .025, .03, .42 * smoothstep(1., .15, d)); }` }); }
export function rainbow(u, { p, r, ry }) { const m = new THREE.Mesh(new THREE.RingGeometry(r * .9, r * 1.06, 96, 1, 0, Math.PI)); m.position.set(...p); m.rotation.y = ry; m.renderOrder = 5; m.userData.of = three({ ...SOFT, blending: THREE.AdditiveBlending, uniforms: { ...u, r: { value: r } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float r; varying vec2 q; void main() { float u = (length(q) / r - .9) / .16; vec3 c = clamp(abs(fract(vec3(0., .667, .333) + (1. - u) * .78) * 6. - 3.) - 1., 0., 1.); gl_FragColor = vec4(c * sin(u * 3.1416) * .26 * smoothstep(0., r * .5, q.y), 1.); }' }); return m; }
// ---- the drops hanging in the garden after rain, each a little lens
export function drops(u, list) {
  const g = new THREE.InstancedBufferGeometry(), s = new THREE.SphereGeometry(1, 14, 10); g.setIndex(s.index); g.setAttribute('position', s.attributes.position); g.instanceCount = list.length; per(g, 'at', list.flat(), 4); const m = mesh(g, 1);
  m.userData.of = three({ uniforms: { ...u }, vertexShader: 'attribute vec4 at; uniform mat4 inv; varying vec3 vE, vN; void main() { vec3 q = at.xyz + position * at.w * vec3(1., .88, 1.); vN = position; vE = q - (inv * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }', fragmentShader: `uniform samplerCube env; uniform vec3 sun; varying vec3 vE, vN; vec3 look(vec3 d) { return textureCube(env, d).rgb; } void main() { vec3 v = normalize(vE), q = normalize(vN); float f = .05 + .85 * pow(1. - max(0., dot(-v, q)), 3.5); vec3 a = refract(v, q, .75), b = refract(a, -reflect(q, a), 1.2), c = mix(look(length(b) > .1 ? b : a) * vec3(.95, 1.05, 1.05), look(reflect(v, q)) * 1.15, f); c += vec3(1.2) * smoothstep(.94, .985, dot(reflect(v, q), sun)) + vec3(.5) * smoothstep(.75, 1., dot(-q, sun)); gl_FragColor = vec4(c, 1.);${END}` }); return m;
}
