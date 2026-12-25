import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { heap } from './cheer.js';

// A framed photograph on the bar's side wall, by the office door, with a brass label under it and a picture light over it. It is not in the baked light, so it can change or move without a bake.
// The photograph is src/bartender.webp, and it is shown exactly as it is. image: its name in `images` (src/main.js)
const HUNG = { bar: { image: 'bartender', label: 'Head Bartender', p: [4.952, 1.64, -2.95], ry: -Math.PI / 2, size: .56 } }; // p: the middle of the photograph, on the wall. size: of the photograph, which is square
const MAT = .06, FOOT = .125, RAIL = .045, WOOD = 0x4a2a1b, DARK = 0x2c1810, BRASS = 0xe2ad48, CARD = 0x75624e; // the card round it, deeper at the foot for the label, and how wide the frame is. CARD: its colour, a soft brown, so that the photograph is the brightest thing in the frame

export function plate(text, tall = .1875) { // engraved brass. text: one line, or several. tall: how high the plate is for its width
  const lines = [text].flat(), H = Math.round(1024 * tall), [c, g] = canvas(1024, H), q = g.createLinearGradient(0, 0, 1024, H); for (const [t, k] of [[0, '#c98f30'], [.3, '#f3cf7a'], [.55, '#dda743'], [.8, '#f0c868'], [1, '#c08628']]) q.addColorStop(t, k); g.fillStyle = q; g.fillRect(0, 0, 1024, H);
  g.strokeStyle = 'rgba(74,44,10,.75)'; g.lineWidth = 5; g.strokeRect(17, 17, 990, H - 34); g.textAlign = 'center'; g.textBaseline = 'middle'; const size = Math.min(120, (H - 72) / lines.length); g.font = `400 ${size}px "Diplomata SC"`; const k = Math.min(1, ...lines.map((l) => 900 / g.measureText(l).width)); g.font = `400 ${size * k}px "Diplomata SC"`;
  lines.forEach((l, i) => { const y = H / 2 + (i - (lines.length - 1) / 2) * size * 1.02 + 3; g.fillStyle = 'rgba(255,240,196,.8)'; g.fillText(l, 513, y + 4); g.fillStyle = '#3a2008'; g.fillText(l, 511, y); }); return settle(texture(c));
}
function pool() { const [c, g] = canvas(256, 256), q = g.createRadialGradient(128, 104, 6, 128, 128, 126); for (const [t, a] of [[0, .55], [.4, .26], [.75, .07], [1, 0]]) q.addColorStop(t, `rgba(255,190,110,${a})`); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return settle(texture(c)); } // the light it throws on the wall

export function framed(place, images) {
  const at = HUNG[place.name]; if (!at) return null; const { size: s } = at, g = new THREE.Group(), w = s + MAT * 2, y0 = -s / 2 - FOOT, y1 = s / 2 + MAT, h = y1 - y0, mid = (y0 + y1) / 2; g.position.set(...at.p); g.rotation.y = at.ry; place.group.add(g);
  const wood = heap(), box = (a, b, d, x, y, z, c, r = .008) => wood.add(new RoundedBoxGeometry(a, b, d, 2, r), c, new THREE.Matrix4().makeTranslation(x, y, z)), W = w + RAIL * 2, H = h + RAIL * 2;
  box(W - .02, H - .02, .012, 0, mid, .006, DARK, .003); for (const k of [-1, 1]) { box(W, RAIL, .038, 0, mid + k * (h + RAIL) / 2, .019, WOOD); box(RAIL, h + .012, .038, k * (w + RAIL) / 2, mid, .019, WOOD); box(w + .004, .006, .008, 0, mid + k * (h / 2 - .002), .02, BRASS, .002); box(.006, h, .008, k * (w / 2 - .002), mid, .02, BRASS, .002); }
  box(.412, .078, .007, 0, -s / 2 - FOOT / 2 - .002, .0165, BRASS, .003); // the label
  const top = y1 + RAIL, bar = new THREE.CapsuleGeometry(.017, .34, 6, 18).rotateZ(Math.PI / 2), arm = new THREE.CatmullRomCurve3([[0, top - .012, .03], [0, top + .05, .06], [0, top + .085, .12], [0, top + .075, .15]].map((q) => new THREE.Vector3(...q))); wood.add(bar, BRASS, new THREE.Matrix4().makeTranslation(0, top + .068, .152)); wood.add(new THREE.TubeGeometry(arm, 16, .0065, 8), BRASS);
  const add = (geo, opt, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(opt)); m.position.set(x, y, z); m.lamplit = true; g.add(m); place.tint?.(m); return m; };
  add(wood.geometry(), { vertexColors: true }, 0, 0, 0); { const card = heap(); card.add(new THREE.PlaneGeometry(w, h), CARD); add(card.geometry(), { vertexColors: true }, 0, mid, .0128); } const map = new THREE.Texture(images[at.image]); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = true;
  const photo = add(new THREE.PlaneGeometry(s, s), { map }, 0, 0, .0145), label = add(new THREE.PlaneGeometry(.4, .072), { map: plate(at.label) }, 0, -s / 2 - FOOT / 2 - .002, .0208);
  const light = add(new THREE.PlaneGeometry(1.5, 1.6), { map: pool(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }, 0, s / 2 - .16, .005); light.renderOrder = 1; add(new THREE.CapsuleGeometry(.0095, .3, 4, 12).rotateZ(Math.PI / 2), { color: 0xfff0cc }, 0, top + .055, .15);
  return { g, photo, label };
}
