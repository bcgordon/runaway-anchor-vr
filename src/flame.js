import * as THREE from 'three';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { NOISE } from './skydome.js';

// Small fires that move about: on a marshmallow you forgot, on a lighting stick, and the sparks at the end of a rocket's fuse. Each is one flat shape that turns to you by itself, and none of it is baked.
export const CLOCK = { value: 0 }; // one clock for all of them, and for the fireworks
const shape = new THREE.PlaneGeometry(1, 1), kinds = {
  flame: `float y = vUv.y, x = (vUv.x - .5) * 2. + (n(vec2(vUv.x * 3. + s, y * 3. - t * 2.8)) - .5) * .9 * y, w = .6 * pow(1. - y, .75) * smoothstep(-.03, .24, y), f = smoothstep(w, w * .2, abs(x)) * smoothstep(1., .5, y + n(vec2(vUv.x * 6. + s, y * 4. - t * 3.6)) * .35);
  vec3 c = mix(vec3(1., .18, .02), mix(vec3(1., .5, .08), vec3(1., .9, .55), smoothstep(.55, 1., f)), smoothstep(.1, .7, f)); float g = smoothstep(.34, 0., length(vUv - vec2(.5, .35))) * .2; gl_FragColor = vec4(c * f + vec3(1., .5, .14) * g, 1.);`,
  sparks: `vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x), k = floor(t * 24.) + s; float ray = pow(n(vec2(a * 7., k * 3.7)), 5.) * smoothstep(1., .15, r / (.45 + .55 * n(vec2(a * 5., k)))) * 2.4; gl_FragColor = vec4(vec3(1., .74, .36) * ray + vec3(1., .9, .66) * exp(-r * r * 22.) + vec3(1., .5, .16) * exp(-r * r * 5.) * .3 * smoothstep(1., .6, r), 1.);`,
  smoke: `vec2 p = vUv * 2. - 1.; float r = length(p) * (1. + .5 * (n(p * 2.4 + vec2(s, -t * 1.6)) - .5)); gl_FragColor = vec4(vec3(.62, .6, .58) * smoothstep(.95, 0., r) * .5, 1.);`,
};
// size: how wide and tall it is. A flame stands on its spot, and sparks are round it
export function flame(kind, w, h = w) {
  const m = new THREE.Mesh(shape, new THREE.ShaderMaterial({ uniforms: { t: CLOCK, s: { value: Math.random() * 40 }, size: { value: new THREE.Vector3(w, h, kind === 'flame' ? .42 : 0) }, fade: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'uniform vec3 size; varying vec2 vUv; void main() { vUv = uv; vec3 o = modelMatrix[3].xyz, side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec3 p = o + side * position.x * size.x + vec3(0., 1., 0.) * (position.y + size.z) * size.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: `uniform float t, s, fade; varying vec2 vUv; ${NOISE}\nvoid main() { ${kinds[kind]}\n  gl_FragColor.rgb *= fade;\n  #include <colorspace_fragment>\n}` })); m.renderOrder = 6; m.frustumCulled = false; m.visible = false; m.name = kind; return m;
}

// A row of the same thing, standing where they belong and drawn in one go. The ones that have been taken are left out.
export function row(geometry, spots, material = new THREE.MeshBasicMaterial({ vertexColors: true })) {
  const m = new THREE.InstancedMesh(geometry, material, spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), none = new THREE.Matrix4().makeScale(0, 0, 0), at = spots.map(({ p, ry = 0 }) => new THREE.Matrix4().compose(new THREE.Vector3(...p), Q.setFromAxisAngle(UP, ry), new THREE.Vector3(1, 1, 1)).clone());
  at.forEach((q, i) => m.setMatrixAt(i, M.copy(q))); m.computeBoundingSphere(); return Object.assign(m, { has(i, on) { m.setMatrixAt(i, on ? at[i] : none); m.instanceMatrix.needsUpdate = true; } });
}
export const lerpColor = (steps, k) => { const i = Math.max(1, steps.findIndex(([at]) => at >= k)), [a, p] = steps[i - 1], [b, q] = steps[k > steps.at(-1)[0] ? steps.length - 1 : i]; return p.clone().lerp(q, Math.min(1, Math.max(0, (k - a) / (b - a || 1)))); };

// A soft shadow on the ground round what stands there, as the baked things have: it follows the ground, up and down
let soft = null;
export function shade(place, x, z, w, d = w, turn = 0, dark = .5) {
  if (!soft) { const [c, q] = canvas(64, 64), r = q.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(30,14,6,1)'); r.addColorStop(.45, 'rgba(30,14,6,.72)'); r.addColorStop(1, 'rgba(30,14,6,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); soft = settle(texture(c)); }
  const g = new THREE.PlaneGeometry(w, d, 8, 8).rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0, z), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, (place.ground(P.getX(i), P.getZ(i)) ?? 0) + .006);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: dark, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; m.name = 'shade'; place.group.add(m); return m;
}
