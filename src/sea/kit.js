// Solid sea creatures: shapes are lofted from profiles, painted once onto a small texture, and swum by the graphics chip.
// Everything points along +x, is about one unit long and has its back to +y.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, sstep = THREE.MathUtils.smoothstep;
export const curve = (pts) => (s) => { // a smooth line through a few points
  let i = 0; while (i < pts.length - 2 && s > pts[i + 1][0]) i++; const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0, a = pts[i - 1], b = pts[i + 2], m0 = a ? (y1 - a[1]) / (x1 - a[0]) : (y1 - y0) / h, m1 = b ? (b[1] - y0) / (b[0] - x0) : (y1 - y0) / h, t = clamp((s - x0) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1; };
export const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
export const WHITE = [.97, .035];

export class Shape {
  constructor() { this.parts = []; }
  // P: rows of points. o.uv(r, c), o.flap(r, c, p) = [how much, how late, slope], o.color, o.wrap: columns join up
  grid(P, o = {}) { const R = P.length, C = P[0].length, pos = [], uv = [], flap = [], col = [], idx = [], k = new THREE.Color(o.color ?? 0xffffff); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const p = P[r][c]; pos.push(p.x, p.y, p.z); uv.push(...(o.uv ? o.uv(r, c) : WHITE)); flap.push(...(o.flap ? o.flap(r, c, p) : [0, 0, 0])); const q = o.tint ? new THREE.Color(o.tint(r, c, p)) : k; col.push(q.r, q.g, q.b); }
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < (o.wrap ? C : C - 1); c++) { const a = r * C + c, b = r * C + (c + 1) % C, d = a + C, e = b + C; idx.push(...(o.flip ? [a, b, d, b, e, d] : [a, d, b, b, d, e])); } return this.push(pos, uv, flap, col, idx); }
  geo(g, o = {}) { const p = g.attributes.position, k = new THREE.Color(o.color ?? 0xffffff), pos = [], uv = [], flap = [], col = [], v = V(), I = g.index ? [...g.index.array] : [...Array(p.count).keys()]; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (o.M) v.applyMatrix4(o.M); pos.push(v.x, v.y, v.z); uv.push(...(o.uvAt ? o.uvAt(v) : WHITE)); flap.push(...(o.flapAt ? o.flapAt(v) : [0, 0, 0])); const q = o.tintAt ? new THREE.Color(o.tintAt(v)) : k; col.push(q.r, q.g, q.b); } return this.push(pos, uv, flap, col, I); }
  push(pos, uv, flap, col, idx) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('flap', new THREE.Float32BufferAttribute(flap, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    g.computeVertexNormals(); this.parts.push(g); return this; }
  // a tube with oval sections through the points: a = half height, b = half width
  limb(pts, a, b, n, o = {}) { const N = pts.length, up = o.up || V(0, 1, 0), P = pts.map((p, i) => { const d = V().subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(), s = V().crossVectors(d, up).normalize(), u = V().crossVectors(s, d); return Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2; return p.clone().addScaledVector(u, Math.cos(t) * a[i]).addScaledVector(s, Math.sin(t) * b[i]); }); }); return this.grid(P, { ...o, wrap: true }); }
  eye(p, out, r, { iris = 0x5a4a30, lid = 0x1c1816, lo = false } = {}) { // small, dark and set into the head: a real fish's eye is nearly all pupil, with no white to it
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), out.clone().normalize()), put = (rad, k, push, c) => this.geo(new THREE.SphereGeometry(rad, lo ? 7 : 14, lo ? 2 : 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, k), { M: new THREE.Matrix4().compose(p.clone().addScaledVector(out, push), q, V(1, 1, 1)), color: c }); if (!lo) put(r * 1.16, .3, 0, lid); put(r, .42, r * .04, iris); put(r * .78, .4, r * .24, 0x07090c); }
  done() { const keys = ['position', 'normal', 'uv', 'flap', 'color'], out = new THREE.BufferGeometry(); let n = 0; const all = this.parts, idx = []; for (const g of all) { const I = g.index ? g.index.array : null, c = g.attributes.position.count; if (I) for (const i of I) idx.push(i + n); else for (let i = 0; i < c; i++) idx.push(i + n); n += c; } for (const k of keys) { const s = all[0].attributes[k].itemSize, a = new Float32Array(n * s); let at = 0; for (const g of all) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); } out.setIndex(idx); out.computeBoundingSphere(); return out; }
}

// Out in the open water (src/sea/open.js) you see a long way, and which colour it fades to depends on where you look: light above, dark below. The same sum for everything there, so nothing has an edge.
export const OPEN = `vec3 openSea(vec3 d) { return mix(mix(vec3(.004, .085, .125), vec3(.014, .235, .30), smoothstep(-.75, .02, d.y)), vec3(.11, .56, .56), smoothstep(-.02, .85, d.y)); }
float haze(float d) { float k = max(0., d - 2.) * .021; return 1. - exp(-k - k * k * .62); }`;
// ---- the paint and the light under water
const blank = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; })();
export function wet({ map = null, sun = [.4, 1, -.5], swim = 0, heave = 0, flap = 0, gloss = 0, sheen = 0, fog = .045, water = 0x1f8c9c, inst = true, key = 1.25, lace = .55, thin = 0, open = false } = {}) { // open: out in the open water
  const u = { map: { value: map || blank }, t: { value: 0 }, tone: { value: new THREE.Color(1, 1, 1) }, sun: { value: V(...sun).normalize() }, water: { value: new THREE.Color(water) }, swim: { value: swim }, heave: { value: heave }, flapK: { value: flap }, gloss: { value: gloss }, sheen: { value: sheen }, fog: { value: fog }, key: { value: key }, lace: { value: lace }, thin: { value: thin } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, defines: { ...(inst && { INST: 1 }), ...(open && { OPEN: 1 }) }, vertexShader: `
attribute vec3 flap; attribute vec3 color;
#ifdef INST
attribute vec4 ride; // phase, how fast it beats, shade, how hard it is turning
#endif
uniform float t, swim, heave, flapK; varying vec2 vUv; varying vec3 vN, vP, vC;
void main() { // the hair added to a normal keeps one of no length from spoiling the room's reflections
  vec3 p = position, n = normal + vec3(0., 1e-5, 0.); vUv = uv; vC = color; float ph = t, turn = 0.;
#ifdef INST
  ph = ride.x + t * ride.y; turn = ride.w; vC *= ride.z;
#endif
  float k = clamp((.42 - p.x) / .92, 0., 1.), a = ph - k * 3.4, w = swim * (.12 + k * k), dz = w * sin(a), sl = swim * (2. * k * sin(a) - 3.4 * (.12 + k * k) * cos(a)) / -.92;
  dz += turn * k * k * .3; sl += turn * k * -.65; p.z += dz; p.x += abs(dz) * k * .25; n = normalize(n - vec3(sl, 0., 0.) * n.z);
  float h = heave * (.06 + k * k), b = ph - k * 2.6; p.y += h * sin(b); n = normalize(n - vec3(heave * (2. * k * sin(b) - 2.6 * (.06 + k * k) * cos(b)) / -.92, 0., 0.) * n.y); // a whale beats up and down, a fish from side to side
  float f = sin(ph - flap.y) * flapK; p.y += f * flap.x; n = normalize(n - vec3(0., 0., f * flap.z) * n.y);
  vec4 q = vec4(p, 1.);
#ifdef INST
  q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#else
  q.xz += vec2(sin(t * .9 + position.x * .8 + position.y * .7), cos(t * .7 + position.z * .8 + position.y * .6)) * flap.x;
#endif
  q = modelMatrix * q; vP = q.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * q;
}`, fragmentShader: `
uniform sampler2D map; uniform vec3 tone, sun, water; uniform float t, gloss, sheen, fog, key, lace, thin; varying vec2 vUv; varying vec3 vN, vP, vC;
${OPEN}
void main() {
  vec3 base = texture2D(map, vUv).rgb * vC, N = normalize(vN + vec3(0., 1e-5, 0.)); if (!gl_FrontFacing) N = -N; vec3 E = cameraPosition - vP; float d = length(E); E /= d;
  float up = N.y * .5 + .5, l = dot(N, sun), lit = max(0., l * .75 + .25), film = thin * step(vUv.y, .5) * step(vUv.x, .93); lit = mix(lit, .35 + .65 * abs(l), film); up = mix(up, .62, film);
  vec2 g = (vP.xz - sun.xz / sun.y * vP.y) * 2.3; g += vec2(sin(g.y * 1.3 + t * .7), sin(g.x * 1.1 - t * .6)) * .6; float ca = 1. - abs(sin(g.x + sin(g.y * .8 + t * .5))), cb = 1. - abs(sin(g.y * 1.2 + sin(g.x * .7 - t * .45))); float c = pow(max(ca, cb), 5.) + ca * cb * .5; // the net of light that ripples throw
  vec3 L = mix(vec3(.28, .45, .50), vec3(.78, .94, .90), up * (.45 + .55 * up)) + key * vec3(1., .97, .82) * lit * (1. - lace * .45 + lace * c * smoothstep(.0, .6, l + .1));
  float rim = pow(1. - clamp(dot(N, E), 0., 1.), 3.); vec3 col = base * L + vec3(.25, .62, .62) * rim * (.12 + .3 * up);
  vec3 H = normalize(sun + E); col += vec3(1., .98, .9) * gloss * pow(max(0., dot(N, H)), 28.); float s = dot(N, E); col += sheen * (.5 + .5 * cos(6.28 * (s * 1.1 + vec3(.0, .28, .55)))) * vec3(.4, .5, .55) * rim * 1.4;
#ifdef OPEN
  col = mix(col, openSea(-E), haze(d));
#else
  float far = max(0., d - 1.) * fog; col = mix(col, water, 1. - exp(-far - lace * 4. * far * far));
#endif
  // the sea bed goes sooner, so that you never see it end
  gl_FragColor = vec4(col * tone, 1.);
  #include <colorspace_fragment>
}` }); m.color = u.tone.value; return m; // .color, so that the room's lighting dims it like everything else out there
}
// Many of one kind, in one go, sharing one shape. Give each its place with set(i, position, direction, size, turning).
export function crowd(geo, mat, n, seed = 3) {
  const rnd = rng(seed * 7919), g = new THREE.BufferGeometry(), m = new THREE.InstancedMesh(g, mat, n), ride = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setAttribute('ride', ride); m.frustumCulled = false; for (let i = 0; i < n; i++) ride.setXYZW(i, rnd() * 6.28, 5 + rnd() * 2, .92 + rnd() * .16, 0);
  const X = V(), Y = V(), Z = V(), W = V(), M = new THREE.Matrix4(); m.set = (i, p, dir, size, turn = 0, bank = 0) => { X.copy(dir).normalize(); Z.crossVectors(X, Y.set(0, 1, 0)).normalize(); Y.crossVectors(Z, X); if (bank) { const c = Math.cos(bank), s = Math.sin(bank), a = W.copy(Y); Y.multiplyScalar(c).addScaledVector(Z, s); Z.multiplyScalar(c).addScaledVector(a, -s); } X.multiplyScalar(size); Y.multiplyScalar(size); Z.multiplyScalar(size); M.makeBasis(X, Y, Z).setPosition(p); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; ride.setW(i, turn); ride.needsUpdate = true; }; m.beat = (i, b) => ride.setY(i, b); return m;
}
// The same, for the open water, where there are many and most are far off or behind you. eye: { on, p, look }, where you are and which way you look. Close by a fish has all its corners, further off it has `far` instead, and behind you it isn't drawn at all.
export function flock(geo, far, mat, n, seed, eye, near = 9) {
  const all = crowd(geo, mat, n, seed), less = crowd(far, mat, n, seed), own = all.geometry.attributes.ride.array.slice(), M = new THREE.Matrix4(), d = V(); let a = 0, b = 0;
  const put = (m, k, i) => { m.setMatrixAt(k, M); m.geometry.attributes.ride.setXYZW(k, own[i * 4], own[i * 4 + 1], own[i * 4 + 2], own[i * 4 + 3]); };
  return { all, less, beat(i, v) { own[i * 4 + 1] = v; }, begin() { a = b = 0; }, seen(p, size) { if (!eye.on) return true; d.subVectors(p, eye.p); const l = d.length(); return l < 3 + size || d.dot(eye.look) > l * .2; },
    set(i, p, dir, size, turn, bank) { const close = !eye.on || p.distanceTo(eye.p) < near + size * 2, m = close ? all : less, k = close ? a++ : b++; m.set(k, p, dir, size, turn, bank); m.getMatrixAt(k, M); own[i * 4 + 3] = turn; put(m, k, i); },
    end() { all.count = a; less.count = b; } };
}
