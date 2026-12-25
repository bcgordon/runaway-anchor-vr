import * as THREE from 'three';
import { canvas, texture } from './paint.js';
import { low, STACK } from './places/island.js';
// All round the island at sundown: the sky, the sea, and everything on it that moves or glows. Nothing here is baked. The shapes, and where the lamps and the fire are, come from src/places/island.js.
const SUN = new THREE.Vector3(-.93, .102, -.36).normalize(), FOG = new THREE.Color('#f4b98c');
const NOISE = 'float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }', UV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

// Glows, sparks, fireflies and smoke: little soft discs that always face you, many to a drawing. kind: 0 stays put, 1 a firefly, 2 a spark, 3 smoke, 4 spray, 5 a lamp down the hatch, which only shows once that is open.
function specks(list, U, blending) {
  const g = new THREE.InstancedBufferGeometry(), n = list.length, at = new Float32Array(n * 3), tint = new Float32Array(n * 3), how = new Float32Array(n * 4), c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  list.forEach(({ p, size, color, kind = 0, seed = 0, k = 1 }, i) => { at.set(p, i * 3); c.set(color).toArray(tint, i * 3); how.set([size, kind, seed, k], i * 4); }); for (const [key, a, s] of [['at', at, 3], ['tint', tint, 3], ['how', how, 4]]) g.setAttribute(key, new THREE.InstancedBufferAttribute(a, s));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending, vertexShader: `attribute vec3 at, tint; attribute vec4 how; uniform float t, open; varying vec2 vAt; varying vec4 vC;
void main() { vec3 p = at; float s = how.x, k = how.y, f = how.z, a = how.w;
  if (k > .5 && k < 1.5) { p += vec3(sin(t * .31 + f * 7.), .45 * sin(t * .47 + f * 11.), cos(t * .27 + f * 5.)) * .9; a *= .12 + .88 * pow(.5 + .5 * sin(t * 1.1 + f * 40.), 3.); }
  else if (k > 1.5 && k < 2.5) { float u = fract(f + t * (.17 + .12 * fract(f * 7.))); p += vec3(sin(t * 1.7 + f * 30.) * (.15 + .5 * u), 3.1 * u, cos(t * 1.3 + f * 50.) * (.15 + .5 * u)); s *= 1. - .5 * u; a *= 1. - u * u; }
  else if (k > 2.5 && k < 3.5) { float u = fract(f + t * .055); p += vec3(1.9 * u * u + sin(u * 9.) * .16 * (1. + u * 2.), u * 3.2, cos(u * 7.) * .12) * s; s *= .4 + u * 1.7; a *= (1. - u) * min(1., u * 7.); }
  else if (k > 3.5 && k < 4.5) { float u = fract(f + t * .4); p.y += .5 * u; s *= .7 + .6 * u; a *= sin(u * 3.1416); }
  else if (k > 4.5) a *= open;
  vAt = position.xy * 2.; vC = vec4(tint, a); vec4 m = modelViewMatrix * vec4(p, 1.); m.xy += position.xy * s; gl_Position = projectionMatrix * m; }`, fragmentShader: `varying vec2 vAt; varying vec4 vC; void main() { float r = length(vAt), a = max(0., 1. - r * r * r * r) * exp(-4.4 * r) * .85; gl_FragColor = vec4(vC.rgb, vC.a * a);
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; return m;
}

export function sundown(def) {
  const group = new THREE.Group(), U = { t: { value: 0 }, open: { value: 0 } }, turn = []; let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  { // the sky, turned so that its sun is where the light comes from, with the first stars out at the top
    const [c, g] = canvas(4096, 2048), q = g.createLinearGradient(0, 0, 0, 2048); [[0, '#39498a'], [.28, '#8a6f9e'], [.42, '#e8937a'], [.5, '#ffd08a']].forEach(([t, v]) => q.addColorStop(t, v)); g.fillStyle = q; g.fillRect(0, 0, 4096, 2048);
    for (let i = 0; i < 260; i++) { const y = 60 + rnd() ** .8 * 520, a = (1 - y / 640) * (.3 + rnd() * .6); g.fillStyle = `rgba(255,248,230,${a})`; const s = 1 + rnd() * 1.8, w = s / Math.sin(Math.max(.12, y / 2048 * Math.PI)); g.beginPath(); g.ellipse(rnd() * 4096, y, w, s, 0, 0, 7); g.fill(); }
    { const su = g.createRadialGradient(1560, 960, 10, 1560, 960, 620); su.addColorStop(0, 'rgba(255,250,220,1)'); su.addColorStop(.09, 'rgba(255,236,170,.9)'); su.addColorStop(1, 'rgba(255,180,110,0)'); g.fillStyle = su; g.fillRect(800, 300, 1600, 740); }
    const lay = canvas(4096, 2048), L = lay[1]; for (let i = 0; i < 24; i++) { const x = (i + rnd() * .7) / 24 * 4096, y = 520 + rnd() * 380, s = .5 + rnd() * 1.1; for (const [dy, col] of [[10, '#c9809a'], [0, 'rgb(255,196,160)']]) { L.fillStyle = col; for (let j = 0; j < 9; j++) { const w = Math.sin((j + .5) / 9 * 3.14); for (const X of [-4096, 0, 4096]) { L.beginPath(); L.ellipse(X + x + (j - 4) * 36 * s, y + dy * s - w * 20 * s * (1 + (j * 7 + i) % 3 * .5), 44 * s, (12 + w * 22) * s, 0, 0, 7); L.fill(); } } } } g.globalAlpha = .7; g.drawImage(lay[0], 0, 0); g.globalAlpha = 1;
    const st = texture(c, true); st.repeat.x = -1; st.offset.x = .25; const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 64, 40), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, depthWrite: false })); sky.renderOrder = -10; sky.rotation.y = Math.atan2(SUN.x, SUN.z) - Math.atan2(-.68, -.733); group.add(sky);
  }
  { // the sea: clear and green over the sand, foam where it meets it, and the evening on it further out
    const N = 384, X0 = -42, S = 84, d = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = X0 + (i + .5) / N * S, z = X0 + (j + .5) / N * S; const st = Math.hypot(x - STACK[0], z - STACK[1]); d[j * N + i] = Math.max(0, Math.min(255, -Math.max(low(x, z), -1.6 * (st - 3.0)) * 95 + 40)); }
    const deep = new THREE.DataTexture(d, N, N, THREE.RedFormat); deep.magFilter = deep.minFilter = THREE.LinearFilter; deep.unpackAlignment = 1; deep.needsUpdate = true;
    const sea = new THREE.Mesh(new THREE.CircleGeometry(598, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, deep: { value: deep }, sun: { value: SUN }, fog: { value: FOG }, shallow: { value: new THREE.Color('#5fc4b4') }, near: { value: new THREE.Color('#e39a78') }, far: { value: new THREE.Color('#3d6a8c') } }, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `uniform sampler2D deep; uniform vec3 sun, fog, shallow, near, far; uniform float t; varying vec3 vAt;
vec2 wave(vec2 p, float k, float s) { return vec2(cos(p.x * k + sin(p.y * k * .7 + t * s) * 1.3 + t * s), cos(p.y * k * 1.1 + sin(p.x * k * .8 - t * s * .8) * 1.4 - t * s * .7)); }
void main() { vec2 p = vAt.xz; vec3 v = normalize(vAt - cameraPosition); float l = length(vAt - cameraPosition), soft = 1. / (1. + l * .02); vec2 w = wave(p, .5, .7) * .5 * soft + wave(p + 3., 1.6, 1.2) * .32 * soft + wave(p.yx, 4.1, 1.9) * .2 * soft * soft; vec3 n = normalize(vec3(w.x * .1, 1., w.y * .1)); vec2 q = (p - vec2(${X0}.)) / ${S}.; float in1 = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.), h = mix(2.26, (texture2D(deep, q).r * 255. - 40.) / 95., in1);
  vec3 r = reflect(v, n); float fres = .08 + .75 * pow(1. - max(0., dot(-v, n)), 3.), D = clamp(h, 0., 2.26), away = length(p); vec3 sky = mix(vec3(1., .55, .25), mix(vec3(.8, .29, .19), vec3(.16, .13, .33), smoothstep(.12, .6, r.y)), smoothstep(0., .22, r.y));
  vec3 body = mix(shallow, mix(far * .8 + near * .12, far, smoothstep(20., 80., away)), smoothstep(.35, 2.2, D)); vec3 c = mix(body, sky, fres * .85); c += vec3(1., .62, .28) * (.9 * pow(max(0., dot(r, sun)), 180.) + .16 * pow(max(0., dot(r, sun)), 14.));
  float lap = h + .035 * sin(t * .9 + p.x * .8 + p.y * .6) + .025 * w.x, foam = smoothstep(.13, .05, abs(lap - .06)) + .5 * smoothstep(.05, .0, abs(lap - .3 - .05 * w.y)) + .25 * smoothstep(.05, 0., abs(lap - .62 - .06 * w.x)); c = mix(c, vec3(1., .93, .84), clamp(foam, 0., 1.) * .8);
  c = mix(c, fog, smoothstep(60., 560., l) * .85); gl_FragColor = vec4(c, mix(clamp(.34 + D * .42 + fres * .4 + foam * .4, 0., 1.) * smoothstep(-.03, .03, lap), 1., 1. - in1 * (1. - smoothstep(2.0, 2.25, D))));
  #include <colorspace_fragment>
}` })); sea.renderOrder = -1; group.add(sea);
  }
  { // the fire
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: UV, fragmentShader: `uniform float t; varying vec2 vUv; ${NOISE}
void main() { vec2 p = vUv; float y = p.y, x = (p.x - .5) * 2. + (n(vec2(p.x * 3., y * 3. - t * 2.6)) - .5) * .9 * y, w = .62 * pow(1. - y, .75) * smoothstep(-.05, .22, y), k = n(vec2(p.x * 6., y * 4. - t * 3.4)); float f = smoothstep(w, w * .25, abs(x)) * smoothstep(1., .5, y + k * .35); vec3 c = mix(vec3(1., .16, .02), mix(vec3(1., .5, .08), vec3(1., .88, .5), smoothstep(.6, 1., f)), smoothstep(.1, .7, f)); gl_FragColor = vec4(c * f, f);\n#include <colorspace_fragment>\n}` });
    for (const a of [0, 1.05, 2.1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.35).translate(0, .66, 0).rotateY(a), mat); m.position.set(def.fire[0], def.fire[1] + .08, def.fire[2]); m.renderOrder = 5; group.add(m); }
  }
  { // the waterfall
    const pos = [], uv = [], idx = [], n = 40, m = 8; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m * 2 - 1, p = def.fall(u, v * (.72 + .22 * u) ); const b = .14 * (1 - v * v) * Math.min(1, u * 4); pos.push(p.x + b * -.58, p.y + .03, p.z + b * .81); uv.push(j / m, u); if (i < n && j < m) { const A = i * (m + 1) + j; idx.push(A, A + m + 1, A + 1, A + m + 1, A + m + 2, A + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const w = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: UV, fragmentShader: `uniform float t; varying vec2 vUv; ${NOISE}
void main() { float y = pow(vUv.y, .7), s = n(vec2(vUv.x * 13., y * 5. - t * 2.2)) * .6 + n(vec2(vUv.x * 31., y * 9. - t * 3.4)) * .4, e = smoothstep(0., .16, vUv.x + (s - .5) * .14) * smoothstep(1., .84, vUv.x + (s - .5) * .14); vec3 c = mix(vec3(.20, .52, .56), vec3(1., .88, .78), smoothstep(.3, .72, s + .22 * vUv.y)); gl_FragColor = vec4(c, e * mix(.62, .9, smoothstep(.35, .7, s)));\n#include <colorspace_fragment>\n}` })); w.renderOrder = 2; group.add(w);
  }
  { // the lighthouse's beam: two faint arms
    const beam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN, vV; varying float vL; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -p.xyz; vL = length(position) / 34.; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vV; varying float vL; void main() { float e = max(0., dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1., .74, .4) * pow(e, 2.2) * pow(max(0., 1. - vL), 1.6) * .3, 1.);\n#include <colorspace_fragment>\n}' });
    for (const a of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.24, 2.5, 34, 24, 6, true).translate(0, -17, 0).rotateZ(Math.PI / 2), beam); m.position.set(...def.lamp); m.renderOrder = 7; group.add(m); turn.push((t) => { m.rotation.y = .32 + a - t * .22; }); }
  }
  { // what glows, and what smokes
    const [fx, fy, fz] = def.fire, glow = [], smoke = [], lamp = (kind) => ([x, y, z, s, color = 0xffb45a]) => glow.push({ p: [x, y, z], size: s * 1.5, color, kind, k: .62 }); def.glows.forEach(lamp(0)); def.hatch.glows.forEach(lamp(5)); glow.push({ p: def.lamp, size: 5, color: 0xffc878 });
    for (let i = 0; i < 34; i++) glow.push({ p: [fx, fy + .5, fz], size: .05 + rnd() * .05, color: 0xff9a3a, kind: 2, seed: rnd() }); for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, r = 2 + rnd() * 14, x = Math.sin(a) * r - 2, z = Math.cos(a) * r - 1, y = def.under(x, z, 99); if (y > .3) glow.push({ p: [x, y + .7 + rnd() * 2, z], size: .1 + rnd() * .1, color: i % 3 ? 0xffe08a : 0xe0ff9a, kind: 1, seed: rnd() * 9 }); }
    for (const p of def.smoke) for (let i = 0; i < 20; i++) smoke.push({ p, size: .85, color: 0xf3e2d6, kind: 3, seed: i / 20, k: .42 }); for (let i = 0; i < 20; i++) smoke.push({ p: [fx, fy + 1.3, fz], size: 1.1, color: 0xd8b8a8, kind: 3, seed: i / 20 + .02, k: .2 }); const b = def.fall(1); for (let i = 0; i < 26; i++) smoke.push({ p: [b.x + (rnd() - .5) * 2.2, .05 + rnd() * .3, b.z + (rnd() - .5) * 1.5], size: .8 + rnd() * 1.1, color: 0xffeadb, kind: 4, seed: rnd(), k: .5 });
    const s = specks(smoke, U, THREE.NormalBlending), g = specks(glow, U, THREE.AdditiveBlending); s.renderOrder = 4; g.renderOrder = 6; group.add(s, g);
  }
  { // gulls, wheeling over the lookout and the lagoon. They beat their wings now and then
    const g = new THREE.BufferGeometry(), f = .16; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.14, 0, 0, .2, .42, f * .7, .06, .42, f * .7, .06, .42, f * .7, -.08, 0, 0, -.14, .42, f * .7, .06, .85, f * .5, -.12, .42, f * .7, -.08, 0, 0, .2, 0, 0, -.14, -.42, f * .7, .06, -.42, f * .7, .06, 0, 0, -.14, -.42, f * .7, -.08, -.85, f * .5, -.12, -.42, f * .7, .06, -.42, f * .7, -.08, 0, .05, .34, .05, 0, 0, -.05, 0, 0, 0, 0, -.32, .05, 0, 0, -.05, 0, 0], 3)); const P = g.attributes.position, y0 = P.array.slice(), white = new THREE.MeshBasicMaterial({ color: 0xfff0e2, side: THREE.DoubleSide });
    turn.push((t) => { const beat = Math.sin(t * 6.5) * Math.max(0, Math.sin(t * .6)) * .5; for (let i = 0; i < P.count; i++) P.setY(i, y0[i * 3 + 1] + beat * Math.abs(y0[i * 3]) ** 1.5); P.needsUpdate = true; });
    [[14, 16, -15, 9, .16, 0], [14, 18, -15, 12, .13, 2.2], [16, 15, -17, 7, -.18, 4], [-14, 9.5, 0, 6, .2, 1], [-15, 11.5, -2, 9, -.15, 3], [4, 20, -4, 16, .1, 5]].forEach(([x, y, z, r, w, o]) => { const m = new THREE.Mesh(g, white); m.frustumCulled = false; group.add(m); turn.push((t) => { const a = o + t * w, d = Math.sign(w); m.position.set(x + Math.sin(a) * r, y + Math.sin(t * .4 + o) * .7, z + Math.cos(a) * r); m.rotation.set(0, a + d * Math.PI / 2, d * -.35, 'YXZ'); }); });
  }
  const tick = (t) => { U.t.value = t; for (const f of turn) f(t); }; tick(12); return { group, tick, open(k) { U.open.value = k; } }; // it starts some way in, so that with less motion asked for the smoke and the sparks are there all the same
}
