import * as THREE from 'three';
import { OPEN } from './kit.js';

// The rooms seen through their windows, from out in the water. Drawing them all for real would be far too much, so each window shows the one look round that its room has already taken for its reflections (`shine` in place.js),
// shifted to where you are, so that the back wall stays behind the front one as you swim by. The Music Room has no such look of its own, so one is taken for it here.
// at: from out here (src/complex.js) to the room's own measurements. box: its walls. Only the rooms that show from outside are here. The hidden ones have no windows out there.
const place = (x, z, ry) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z).invert();
const ROOMS = {
  landing: { at: new THREE.Matrix4().makeTranslation(0, 0, 2.95), box: [[-2.2, 0, -6.7], [2.2, 3.5, 3.9]] }, bar: { at: place(-14.65, -2.6, Math.PI / 2), box: [[-5, 0, -4], [5, 3.4, 5]] },
  office: { at: place(-21.2, -6.8, Math.PI / 2), box: [[-2.5, 0, -3.5], [2.5, 3.7, 2.5]] }, dome: { of: 'office', at: place(-21.2, -6.8, Math.PI / 2) }, pit: { at: place(11.75, -2.6, -Math.PI / 2), box: [[-4, 0, -4], [4, 3.9, 4]] },
};
export function windows() {
  const all = {}, own = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(.1, 60, own); let taken = '';
  return {
    glaze(room) { // the paint for its windows. Until the room has been looked at, they only glow
      const r = ROOMS[room], u = all[room] = { room: { value: r.at }, view: { value: null }, seen: { value: 0 }, from: { value: new THREE.Vector3() }, lo: { value: new THREE.Vector3() }, hi: { value: new THREE.Vector3() } }; if (r.box) { u.lo.value.set(...r.box[0]); u.hi.value.set(...r.box[1]); }
      return new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: u, vertexShader: 'uniform mat4 room; varying vec3 c, w, p; void main() { c = color; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; p = (room * q).xyz; gl_Position = projectionMatrix * viewMatrix * q; }', fragmentShader: `uniform mat4 room; uniform samplerCube view; uniform float seen; uniform vec3 from, lo, hi; varying vec3 c, w, p; ${OPEN}
void main() { vec3 e = w - cameraPosition; float d = length(e); e /= d; vec3 r = mat3(room) * e, k = max((hi - p) / r, (lo - p) / r), at = p + r * max(.3, min(k.x, min(k.y, k.z))), col = c; if (seen > .5) col = mix(textureCube(view, at - from).rgb * 1.25, c, .1);
  vec3 n = normalize(cross(dFdx(w), dFdy(w))); float f = pow(1. - abs(dot(n, e)), 4.); col = mix(col, openSea(reflect(e, dot(n, e) > 0. ? -n : n)) * 1.3, .05 + .55 * f); gl_FragColor = vec4(mix(col, openSea(e), haze(d)), 1.);\n#include <colorspace_fragment>\n}` });
    },
    look(places, renderer, scene) { // while it is dark: what the rooms look like now. Their lighting may have been changed
      for (const [name, u] of Object.entries(all)) { const p = places[ROOMS[name].of || name]; if (!p?.env) continue; let view = p.env; u.from.value.fromArray(p.def.shine.eye);
        if (name === 'dome') { const mid = p.def.dome, how = `${p.mood}${p.lamps?.code}`; u.from.value.set(0, 1.5, mid); u.lo.value.set(-2.7, 0, mid - 2.7); u.hi.value.set(2.7, 3.2, mid + 2.7); view = own.texture; if (taken !== how) { taken = how; const shown = Object.values(places).filter((q) => q.group.visible), was = p.group.position.clone(); for (const q of shown) q.group.visible = false; p.group.visible = true; p.group.position.set(0, 0, 0); p.group.updateMatrixWorld(true); eye.position.copy(u.from.value); eye.update(renderer, scene); p.group.visible = false; p.group.position.copy(was); for (const q of shown) q.group.visible = true; } }
        u.view.value = view; u.seen.value = 1; }
    },
  };
}
