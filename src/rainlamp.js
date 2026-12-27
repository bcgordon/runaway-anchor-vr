import * as THREE from 'three';
import { RAIN } from './places/rainlamp.js';

// The oil in the den's rain lamp (its metal, house and garden are in src/places/rainlamp.js). Beads creep down two rings of strings while the lamp is on, slower when it is low, and hang still in the dark when it is off.
// The strings and every bead are drawn in one go each, and the beads are moved by the graphics chip, so it costs next to nothing.
const OUTER = 44, INNER = 14, GAP = .0155, R = .0023, SPEED = [0, .016, .03]; // SPEED: metres a second when off, low and bright
const TINT = new THREE.Color(0xa8ff9c);
// me: { still(): less motion is asked for }
export function rain(place, me) {
  const [x, y, z] = place.def.rain, { floor, roof, out, into } = RAIN, tall = roof - floor - .012, group = new THREE.Group(); group.name = 'rain'; group.position.set(x, y + floor, z); group.userData.whole = true; place.group.add(group); (place.unseen ||= []).push(group);
  const strings = [...Array.from({ length: OUTER }, (_, i) => [i / OUTER * Math.PI * 2, 0, out]), ...Array.from({ length: INNER }, (_, i) => [(i + .5) / INNER * Math.PI * 2, i % 2 ? 1.05 : -1.05, into])].map(([a, turn, r]) => [Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + turn) * r, Math.sin(a + turn) * r]);
  const time = { value: 0 }, glow = { value: new THREE.Color() }, shade = { value: new THREE.Color() };
  // glow: the lamp's own light in the oil, strongest under the dome. shade: the room's light on it
  const oily = (moves) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: time, uGlow: glow, uShade: shade });
    s.vertexShader = s.vertexShader.replace('void main() {', `attribute vec4 string;\nattribute vec2 pace;\nuniform float uTime;\nvarying float vHigh;\nvoid main() {`).replace('#include <begin_vertex>', `float down = ${moves ? `fract(pace.x + uTime * pace.y)` : '1. - position.y'};\n  vHigh = 1. - down;\n  vec3 transformed = vec3(mix(string.xy, string.zw, down), 0.).xzy * vec3(1., 0., 1.) + vec3(position.x, ${moves ? `position.y + vHigh * ${tall.toFixed(4)}` : `vHigh * ${tall.toFixed(4)}`}, position.z);`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uGlow;\nuniform vec3 uShade;\nvarying float vHigh;\nvoid main() {').replace('#include <color_fragment>', 'diffuseColor.rgb = vColor.rgb * (uShade + uGlow * (.6 + 1.1 * vHigh * vHigh));'); }; m.customProgramCacheKey = () => `rain${moves}`; return m; };
  const many = (geo, list, moves) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('color', geo.attributes.color); g.setIndex(geo.index); g.setAttribute('string', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l[0])), 4)); g.setAttribute('pace', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l[1])), 2)); g.instanceCount = list.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, tall / 2, 0), .4); const mesh = new THREE.Mesh(g, oily(moves)); group.add(mesh); return mesh; };
  const painted = (g, f) => { const P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const k = f(P.getX(i), P.getY(i), P.getZ(i), i); c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  // a bead: a drop with a bright cap, a little longer than wide
  const drop = painted(new THREE.OctahedronGeometry(1, 0).toNonIndexed().scale(R, R * 1.9, R), (a, b, c, i) => [1.5, .75, 1.15, .6, .5, .95, .4, .7][Math.floor(i / 3) % 8]), thread = painted(new THREE.CylinderGeometry(.0006, .0006, 1, 3, 1, true).translate(0, .5, 0), () => .3);
  const n = Math.floor(tall / GAP), beads = many(drop, strings.flatMap((s, i) => Array.from({ length: n }, (_, k) => [s, [(k + (i * .618) % 1 + Math.sin(k * 12.9 + i * 78.2) * .16) / n, 1 / tall * (1 + ((i * 7) % 5 - 2) * .05)]])), true); many(thread, strings.map((s) => [s, [0, 0]]), false);
  const spot = new THREE.Vector3(x, y + .45, z), to = new THREE.Color(); let speed = 0, wait = 0;
  return {
    group, beads, get speed() { return speed; }, get time() { return time.value; }, get glow() { return glow.value; },
    tick(dt) {
      const level = place.lamps.level.rain, mood = Object.values(place.def.moods)[place.mood], want = me.still() ? 0 : SPEED[level]; speed += (want - speed) * Math.min(1, dt * 1.5); time.value = (time.value + dt * speed) % 4096;
      const k = level === 2 ? 1 : level ? place.def.lamps.rain.soft(mood)[1] : 0; to.copy(TINT).multiplyScalar(1.9 * k); glow.value.lerp(to, Math.min(1, dt * 8)); if ((wait -= dt) < 0) { wait = .2; shade.value.copy(place.tone(spot)).multiplyScalar(.35); }
    },
  };
}
