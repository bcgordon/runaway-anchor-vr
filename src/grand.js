import * as THREE from 'three';
import { K, V, BR } from './places/kit.js';
import { turned, LEG, sheet } from './oldworld.js';

// The baby grand in the office: 1.46 m wide and 1.51 m long, in black lacquer, with its lid up. No maker's name on it.
// The keys face +z, the tail is at -z, and the lid opens towards +x. What is under the lid is a picture ('harp' in pictures.js).
export const BLACK = 0x131214, EB = { mat: 'ebony' }; const INK = 0x0c0b0d; // the lacquer, and what is under it or in its shade
const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
export const EDGE = new THREE.CatmullRomCurve3([[-.73, .1], [-.73, -.2], [-.73, -.55], [-.728, -.86], [-.66, -1.06], [-.47, -1.155], [-.24, -1.12], [-.06, -.96], [.08, -.76], [.28, -.6], [.53, -.5], [.68, -.37], [.728, -.18], [.73, .1]].map(([x, z]) => V(x, 0, z)), false, 'centripetal').getSpacedPoints(56).map((q) => [q.x, q.z]); // seen from above, from the bass side round the tail
export const DECK = .97, SHELF = -.2, LID = .46; // the height of the rim, where the lid starts, and how far up it stands

const inset = (e, d) => e.map(([x, z], i) => { const a = e[Math.max(0, i - 1)], b = e[Math.min(e.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * d, z + (b[0] - a[0]) / l * d]; });
const closed = (e, n = 14) => { const a = e.at(-1), b = e[0]; return [...e, ...Array.from({ length: n - 1 }, (_, i) => [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)]), b]; };
const plate = (e, c, y, up, rows = 5) => face(sheet(e.length - 1, rows, (i, j) => [lerp(c[0], e[i][0], j / rows), y, lerp(c[1], e[i][1], j / rows)]), up);
function face(g, up) { const N = g.attributes.normal; let s = 0; for (let i = 0; i < N.count; i++) s += N.getY(i); if (s * up < 0) { const k = g.index.array; for (let i = 0; i < k.length; i += 3) [k[i], k[i + 1]] = [k[i + 1], k[i]]; } for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, up, 0); return g; }
const wall = (e, y0, y1, rows, out) => { const m = e.length >> 1, a = e[m - 1], b = e[m + 1]; return sheet(e.length - 1, rows, (i, j) => [e[i][0], lerp(y0, y1, j / rows), e[i][1]], [(b[1] - a[1]) * out, 0, -(b[0] - a[0]) * out]); };

export function grand(p, RB, shine) {
  const put = (g, c, o = EB) => p(g, [0, 0, 0], c, o), inner = inset(EDGE, .03), mid = [-.25, -.42];
  put(wall(EDGE, .63, DECK, 4, 1), BLACK); put(wall(inner, .88, DECK, 1, -1), BLACK); put(face(sheet(EDGE.length - 1, 1, (i, j) => { const [x, z] = j ? inner[i] : EDGE[i]; return [x, DECK, z]; }), 1), BLACK); put(plate(closed(EDGE), mid, .632, -1), INK); put(plate(closed(inner), mid, .885, 1), 0x8a5f2c, {});
  put(wall(inset(EDGE, -.004), .655, .663, 1, 1), K.brass, BR);
  // the shelf in front of the lid, with the music desk and its lamp on it
  p(RB(1.42, .022, .3, .006, 1), [0, DECK - .011, -.05], BLACK, EB); p(RB(.66, .25, .014, .005, 1), [0, DECK + .125, -.13], BLACK, EB, [-.24, 0, 0]); p(RB(.66, .016, .035, .005, 1), [0, DECK + .009, -.075], INK, EB); for (const s of [-1, 1]) p(new THREE.TorusGeometry(.03, .006, 6, 16, PI * 1.5), [s * .3, DECK + .255, -.157], K.brass, BR);
  p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, DECK + .1, -.15), V(0, DECK + .3, -.19), V(0, DECK + .36, -.12), V(0, DECK + .335, -.05)]), 14, .007, 7), [0, 0, 0], K.brass, BR); p(new THREE.CylinderGeometry(.022, .022, .34, 14), [0, DECK + .335, -.045], K.brass, BR, [0, 0, PI / 2]); p(new THREE.CylinderGeometry(.013, .013, .3, 10), [0, DECK + .318, -.036], 0xffe3b4, { emit: shine }, [0, 0, PI / 2]);
  // the keys, between two arms
  p(RB(1.44, .07, .27, .008), [0, .665, .22], BLACK, EB); p(RB(1.3, .05, .02, .006, 1), [0, .705, .345], BLACK, EB); for (const s of [-1, 1]) { const a = new THREE.Shape(); a.moveTo(-.1, .68); a.lineTo(-.1, DECK); a.lineTo(.02, DECK); a.bezierCurveTo(.12, DECK, .13, .83, .2, .81); a.quadraticCurveTo(.262, .795, .262, .76); a.lineTo(.262, .68); const g = new THREE.ExtrudeGeometry(a, { depth: .07, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -.035).rotateY(-PI / 2), { position: P, uv } = g.attributes; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getZ(i) - P.getY(i)) / 2, P.getX(i) + .4 * (P.getY(i) + P.getZ(i))); p(g, [s * .69, 0, .1], BLACK, { ...EB, ownUV: true }); }
  const w = 1.29; p(RB(w, .02, .155, .004, 1), [0, .732, .255], 0xf4f1e6); for (let i = 1; i < 52; i++) p(new THREE.PlaneGeometry(.0018, .15).rotateX(-PI / 2), [-w / 2 + i * w / 52, .7425, .256], 0x8a8478); for (let i = 0; i < 51; i++) if (![2, 6].includes(i % 7)) p(new THREE.BoxGeometry(.012, .014, .092), [-w / 2 + (i + 1) * w / 52, .749, .226], 0x161517);
  p(new THREE.BoxGeometry(w, .006, .012, 8, 1, 1), [0, .748, .175], 0x8e1f1c, { mat: 'velvet' }); p(RB(1.31, .2, .02, .006, 1), [0, .855, .145], BLACK, EB, [-.16, 0, 0]); p(new THREE.BoxGeometry(1.2, .0025, .003, 10, 1, 1), [0, .925, .143], K.brass, BR);
  // the lid, hinged on the bass side, and the stick that holds it up
  { const e = inset([[-.73, SHELF], ...EDGE.filter(([x, z]) => z < SHELF - .01 && !(x < -.72 && z > -.25)), [.727, SHELF]], -.008), c = closed(e), H = DECK + .012, T = .02, turn = (g) => g.translate(.735, 0, 0).rotateZ(LID).translate(-.735, H, 0), m = [-.2, -.52]; for (const g of [plate(c, m, 0, -1), plate(c, m, T, 1), wall(e, 0, T, 1, 1), sheet(12, 1, (i, j) => [lerp(-.735, .735, i / 12), j * T, SHELF + .001], [0, 0, 1])]) put(turn(g), BLACK); for (const z of [-.35, -.75]) p(new THREE.CylinderGeometry(.007, .007, .09, 8).rotateX(PI / 2), [-.735, H, z], K.brass, BR);
    const a = V(.66, DECK - .02, -.3), k = 1.12, b = V(-.735 + Math.cos(LID) * k, H + Math.sin(LID) * k, -.34); put(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 4, .009, 8), BLACK); put(new THREE.SphereGeometry(.013, 8, 6).translate(...a.toArray()), K.brass, BR); }
  // three legs on brass wheels, and the pedals
  for (const [x, z] of [[-.6, .12], [.6, .12], [-.42, -.88]]) { turned(p, x, .055, z, LEG(.585, .062), BLACK, EB, 16); p(new THREE.CylinderGeometry(.034, .04, .02, 14), [x, .062, z], K.brass, BR); p(new THREE.CylinderGeometry(.026, .026, .022, 14).rotateZ(PI / 2), [x, .026, z], K.brass, BR); }
  for (const s of [-1, 1]) turned(p, s * .07, .12, -.02, [[.012, 0], [.016, .08], [.01, .2], [.016, .36], [.012, .52]], BLACK, EB, 10); p(RB(.24, .06, .1, .012), [0, .1, -.02], BLACK, EB); for (const x of [-.065, 0, .065]) p(RB(.026, .009, .12, .004, 1), [x, .085, .07], K.brass, BR); p(new THREE.CylinderGeometry(.006, .006, .46, 6), [0, .36, -.16], K.brass, BR, [-.55, 0, 0]);
}
