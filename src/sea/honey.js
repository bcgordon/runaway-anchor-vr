import * as THREE from 'three';
import { HONEY } from '../moods.js';
const [deep, bright] = HONEY.map((c) => `vec3(${c.map((v) => v.toFixed(3))})`);
// For the Whiskey lighting: whatever is out in the water keeps its light and shade, and its colour runs to amber.
// honey: 0 is the sea as it is, 1 is all amber. It goes in at the very end of a material's own drawing, so it works for the painted sea, the fish and the sun rays alike.
export function honeyed(m, honey) {
  if (m.honeyed) return; m.honeyed = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, renderer) => { was.call(m, sh, renderer); sh.uniforms.honey = honey; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float honey;\nvoid main() {').replace('#include <colorspace_fragment>', `{ float l = dot(gl_FragColor.rgb, vec3(.3, .5, .2)); gl_FragColor.rgb = mix(gl_FragColor.rgb, ${deep} * l + ${bright} * l * l, honey); }\n#include <colorspace_fragment>`); };
  m.customProgramCacheKey = () => `honey ${key}`; m.needsUpdate = true;
}
