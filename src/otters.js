import * as THREE from 'three';
import data from './otters.bin?inline';
import { canvas, texture } from './paint.js';
import { thinned } from './thin.js';

// The two carved otters on the office piano. scripts/otters.mjs shapes them; this puts them on screen.
let file = null; export const openOtters = async () => { file = await new Response(new Blob([Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
let lines = null; function carved() { // sixteen cuts of the knife side by side, none quite the same
  if (lines) return lines; const [c, g] = canvas(1024, 512); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 16; i++) { const x0 = i * 64 + 14 * Math.sin(i * 5.3), w = 15 + 7 * Math.sin(i * 2.9); for (const dx of [-1024, 0, 1024]) for (const [off, wide, col] of [[0, w, 'rgba(96,58,38,.36)'], [-1, w * .5, 'rgba(58,30,20,.55)'], [w * .8, 7, 'rgba(255,232,196,.5)']]) { g.strokeStyle = col; g.lineWidth = wide; g.lineCap = 'round'; g.beginPath(); for (let y = -20; y <= 532; y += 12) g.lineTo(x0 + dx + off + 5 * Math.sin(y / 512 * 6.2832 + i * 1.7) + 3 * Math.sin(y / 512 * 12.566 + i), y); g.stroke(); } }
  lines = texture(c, true); lines.anisotropy = 8; return lines;
}
export function otter(name) {
  const n = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, n))), at = 4 + n + (4 - n % 4) % 4, group = new THREE.Group(); group.name = `otter ${name}`;
  for (const [k, p] of Object.entries(head[name])) { const get = (T, [o, l]) => new T(file, at + o, l), g = new THREE.BufferGeometry(), raw = get(Int16Array, p.pos), pos = Float32Array.from(raw, (v) => v / 5e4), c = get(Uint8Array, p.col), col = Float32Array.from(c, (v) => (v / 255) ** 2.2);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(get(Int16Array, p.uv), (v) => v / 4096), 2)); g.setIndex(new THREE.BufferAttribute(get(Uint16Array, p.idx), 1)); group.add(thinned(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, map: k === 'fur' ? carved() : null })), { far: 3, cell: .006 })); }
  return group;
}
