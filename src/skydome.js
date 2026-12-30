import * as THREE from 'three';
import { canvas } from './paint.js'; import { settle } from './lean.js';
// The sky over the island, at sunset and by night, and the stars in it. Its colours are worked out for each point rather than painted, so there is nothing to see the edge of, however close you look. Only the clouds of the sunset are a picture, and a small one: where they are and how lit, not what colour.
export const NOISE = 'float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }';
const R = 600, LOW = 4, HIGH = 62, W = 2048, H = 768, MILKY = new THREE.Vector3(.55, .42, .72).normalize(), rad = Math.PI / 180; // LOW, HIGH: the clouds' picture goes from here to here, in degrees above the sea. MILKY: the Milky Way goes round the sky at right angles to this
const hues = ['#ffffff', '#dbe7ff', '#fff0dc', '#eef3ff', '#cddcff', '#ffe4c4'];

// The clouds at sunset, each a heap of soft round puffs with a flat foot. Red: how thick. Green: how much of the light it gets, which is less underneath. over(x, y, z): whether there is one in that direction.
export function clouds(rnd) {
  const [c, g] = canvas(W, H), all = []; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const puff = (x, y, w, h, a, col) => { for (const dx of [-W, 0, W]) { if (x + dx + w < 0 || x + dx - w > W) continue; g.save(); g.translate(x + dx, y); g.scale(w, h); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.5, `rgba(${col},${a * .72})`); q.addColorStop(.8, `rgba(${col},${a * .2})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } };
  const px = W / 360, py = H / (HIGH - LOW), heap = (az, el, long, tall) => { // all in degrees
    const wide = px / Math.cos(el * rad), list = [], tops = [-.52 + rnd() * .3, .1 + rnd() * .45], hill = (u) => Math.max(...tops.map((m, k) => [1, .72][k] * Math.exp(-(((u - m) / [.42, .3][k]) ** 2)))), add = (u, y, r) => list.push([az * px + u * long * .5 * wide, el - LOW + y, r]); // a foot, and one or two hills heaped up on it
    for (let i = 0, n = Math.round(long / tall * 3); i < n; i++) { const u = (i + .5) / n * 2 - 1, r = tall * (.20 + .16 * (1 - u * u) + .08 * rnd()); add(u, r * .8, r); } for (let i = 0, n = Math.round(long / tall * 5); i < n; i++) { const u = rnd() * 1.7 - .85, up = hill(u), r = tall * (.16 + .30 * up * (.5 + .5 * rnd())), y = tall * (.15 + 1.0 * up * rnd() ** .6); for (let k = y; k > 0; k -= r * .8) add(u, k, r); } // each on others, down to the foot, so that no cloud has a hole in it or a bit come loose
    for (const [dy, col, k, a] of [[-.1, '255,0,0', 1.3, .55], [.3, '255,255,0', 1.05, .17]]) for (const [x, y, r] of list) puff(x, H - (y + r * dy) * py, r * k * wide * 1.15, r * k * py, a, col);
    all.push([az, el + tall * .6, long * .64 / Math.cos(el * rad), tall * 1.3]); };
  for (let i = 0; i < 10; i++) heap((i + rnd() * .5) * 36, [20, 33, 26][i % 3] + rnd() * 6, 22 + rnd() * 13, 5.6 + rnd() * 2.6); for (let i = 0; i < 13; i++) heap((i + rnd() * .7) * 27.7, 8.5 + rnd() * 5, 9 + rnd() * 12, 1.9 + rnd() * 1.5);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return { map: settle(t), over(x, y, z) { const az = (Math.atan2(z, -x) / rad + 360) % 360, el = Math.asin(y) / rad; return all.some(([a, e, l, h]) => { const d = Math.abs((az - a + 540) % 360 - 180); return (d / l) ** 2 + ((el - e) / h) ** 2 < 1; }); } };
}

// U: { t, night } as uniforms. sun, moon: which way they are. Gives back what to add to the scene.
export function skydome(U, sun, moon) {
  let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, { map, over } = clouds(rnd), group = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: map }, sun: { value: sun }, moon: { value: moon }, milky: { value: MILKY } }, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vWay; varying vec2 vUv; void main() { vWay = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float t, night; uniform vec3 sun, moon, milky; varying vec3 vWay; varying vec2 vUv; ${NOISE}
vec3 lin(vec3 c) { return c * (c * (c * .305306011 + .682171111) + .012522878); }
float near(float e, float at, float wide) { e = (e - at) / wide; return exp(-e * e); }
// four colours, one over the other, each going into the next with no line between them. Away from the sun the foot of the sky is rosier
vec3 dusk(vec3 d) { float e = max(0., d.y), r = acos(clamp(dot(d, sun), -1., 1.)), a = near(e, 0., .16), b = near(e, .25, .2), c = near(e, .62, .27), f = near(e, 1.05, .33), away = smoothstep(.6, 2.6, r);
  vec3 k = (mix(vec3(1., .815, .545), vec3(.985, .755, .575), away) * a + mix(vec3(.925, .585, .475), vec3(.86, .545, .56), away) * b + vec3(.53, .425, .63) * c + vec3(.185, .245, .505) * f) / (a + b + c + f);
  k = mix(k, vec3(1., .74, .45), .62 * exp(-r * r * 3.4)); k = mix(k, vec3(1., .90, .64), .85 * exp(-r * r * 26.)); k = mix(k, vec3(1., .985, .88), smoothstep(.075, .03, r));
  vec4 m = texture2D(map, vec2(vUv.x, ((vUv.y - .5) * 180. - ${LOW}.) / ${HIGH - LOW}.)); float thick = smoothstep(.16, mix(.98, .62, m.g), m.r), lit = smoothstep(.0, .85, m.g), warm = exp(-r * r * 1.5);
  vec3 cloud = mix(mix(vec3(.74, .49, .62), vec3(.90, .56, .50), warm), mix(vec3(.985, .755, .655), vec3(1., .87, .66), warm), lit); return lin(mix(k, cloud, thick * .84)); }
vec3 dark(vec3 d) { float e = max(0., d.y), r = acos(clamp(dot(d, moon), -1., 1.)); vec3 c = mix(mix(vec3(.062, .115, .215), vec3(.016, .032, .092), smoothstep(0., .38, e)), vec3(.005, .010, .038), smoothstep(.2, .95, e));
  float band = dot(d, milky); if (abs(band) < .5) { vec3 a = normalize(cross(milky, vec3(0., 1., 0.))), b = cross(milky, a); vec2 q = vec2(dot(d, a), dot(d, b)) * 3. + band * vec2(2.1, -1.3); float big = n(q * 1.3 + 7.), mid = n(q * 3.1 + 3.), fine = n(q * 7.3), w = band + (mid - .5) * .10, cut = smoothstep(.035, .0, abs(w - .02 + (big - .5) * .12)) * smoothstep(.25, .7, mid * .6 + big * .4);
    float milk = exp(-w * w * 38.) * (.45 + .55 * big) * (.55 + .45 * fine) * (1. - .62 * cut); c += mix(vec3(.040, .050, .098), vec3(.098, .080, .096), exp(-w * w * 160.) * big) * milk * smoothstep(.02, .3, e) * smoothstep(.05, .9, r); }
  c += vec3(.30, .38, .52) * (exp(-r * 9.) * .38 + exp(-r * 38.) * .8);
  // thin clouds, seen from under, so that they run together towards the edge of the sea
  float cl = 0.; if (e < .62) { vec2 g = d.xz / (e + .16); g += vec2(t * .004, 0.); float f = n(g * .9 + 5.) * .55 + n(g.yx * 2.1 + vec2(1.7, 9.) - t * .003) * .29 + n(g * 4.7 + 2.) * .16; cl = smoothstep(.50, .84, f) * smoothstep(.02, .14, e) * smoothstep(.62, .22, e); c = mix(c, vec3(.05, .075, .135) + vec3(.34, .40, .52) * exp(-r * 4.2), cl * .6); }
  if (r < .037) { vec3 u = normalize(cross(moon, vec3(0., 1., 0.))), w = cross(u, moon); vec2 q = vec2(dot(d, u), dot(d, w)) / .036; c = mix(c, vec3(.93, .90, .78) * (.80 + .2 * n(q * 2.2 + 4.)) * (1. - .16 * smoothstep(.45, .7, n(q * 1.5 + 9.))), smoothstep(.0365, .0350, r) * (1. - cl * .45)); } return c; }
void main() { vec3 d = normalize(vWay), c = night < 1. ? dusk(d) : vec3(0.); if (night > 0.) c = mix(c, dark(d), night); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h(gl_FragCoord.xy * .73) + h(gl_FragCoord.yx * .37 + 11.) - 1.) / 255.; // a grain too fine to see, or the slow colours would come out in steps
}` })); sky.name = 'sky'; sky.renderOrder = 10; group.add(sky); // renderOrder: after everything solid, so that only the part of it you can see is worked out
  // The stars, each a speck that always faces you, so that they stay sharp. All of them show at night, thicker along the Milky Way; at sunset the first ones are out, high up and between the clouds
  const at = [], tint = [], how = [], c = new THREE.Color(), v = new THREE.Vector3(), side = new THREE.Vector3(1, 0, 0).cross(MILKY).normalize(), other = side.clone().cross(MILKY); let i = 0;
  const star = (faint) => { const y = v.y, dot = v.dot(moon); if (y < .03 || dot > .9975) return; const big = rnd() ** (faint ? 40 : 13), clear = Math.min(1, (y - .02) * 5) * (.35 + .65 * THREE.MathUtils.smoothstep(Math.acos(dot), .06, .5)), early = over(v.x, y, v.z) ? 0 : THREE.MathUtils.smoothstep(y, .5, .98) * (rnd() < .55 ? .25 + .75 * rnd() : 0);
    at.push(v.x * 585, y * 585, v.z * 585); c.set(hues[Math.floor(rnd() * hues.length)]); tint.push(c.r, c.g, c.b); how.push(3.9 + big * 11, rnd(), (faint ? .2 + .34 * rnd() : .34 + .4 * rnd()) * (1 - big) * clear + big * 1.15 * clear, early * (faint ? .5 : 1)); i++; };
  while (i < 2600) { const y = rnd(), a = rnd() * 6.2832, r = Math.sqrt(1 - y * y); v.set(r * Math.sin(a), y, r * Math.cos(a)); star(false); }
  while (i < 4600) { const a = rnd() * 6.2832, off = (rnd() + rnd() + rnd() - 1.5) * .42; v.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a)).addScaledVector(MILKY, off).normalize(); star(true); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [name, a, s] of [['at', at, 3], ['tint', tint, 3], ['how', how, 4]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(a), s));
  const stars = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 at, tint; attribute vec4 how; uniform float t, night; varying vec2 vAt; varying vec3 vC;
void main() { float a = how.z * mix(how.w * .8, 1., night) * (.8 + .2 * sin(t * (.6 + 1.3 * fract(how.y * 13.)) + how.y * 60.)); vAt = position.xy * 2.; vC = tint * a; vec4 m = modelViewMatrix * vec4(at, 1.); m.xy += position.xy * how.x; gl_Position = a > .004 ? projectionMatrix * m : vec4(2., 2., 2., 1.); }`, fragmentShader: `varying vec2 vAt; varying vec3 vC; void main() { float r = length(vAt); gl_FragColor = vec4(vC * max(0., 1. - r * r * r * r) * exp(-4.4 * r), 1.);
  #include <colorspace_fragment>
}` })); stars.name = 'stars'; stars.frustumCulled = false; stars.renderOrder = -9; group.add(stars); return group;
}
