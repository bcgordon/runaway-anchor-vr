import * as THREE from 'three';
import { V, Shape, curve, rng } from './kit.js';
// The blacktip reef shark: slim, grey-brown above and white below, with black tips to its fins. Shy of people, as the real ones are. One unit is its whole length.
const PI = Math.PI, S = 1024, NOSE = .5, BODY = .76, BACK = 0x7d7b70, TIP = 0x14161a, PALE = 0xe6e4d8;
const top = curve([[0, .003], [.015, .012], [.05, .024], [.14, .044], [.3, .066], [.46, .068], [.64, .05], [.82, .028], [.95, .015], [1, .009]]), bot = curve([[0, .003], [.015, .009], [.05, .018], [.12, .032], [.3, .056], [.46, .056], [.64, .038], [.82, .022], [.95, .012], [1, .008]]), wid = curve([[0, .004], [.015, .016], [.05, .034], [.13, .05], [.28, .06], [.44, .058], [.62, .038], [.8, .02], [.94, .012], [1, .008]]);
const X = (s) => NOSE - s * BODY, at = (s, a) => { const y = Math.cos(a), z = Math.sin(a); return V(X(s), y * (y > 0 ? top(s) : bot(s)), Math.sign(z) * Math.abs(z) ** .95 * wid(s)); };
export function shark() {
  const f = new Shape(), n = 20, R = 30, rows = Array.from({ length: R + 1 }, (_, i) => (i / R) ** 1.2);
  f.grid(rows.map((s) => Array.from({ length: n }, (_, k) => at(s, k / n * 2 * PI))), { wrap: true, flip: true, uv: (r, c) => { const v = c / n; return [rows[r], 1 - (v <= .5 ? v * 2 : 2 - v * 2) * .494]; } }); f.geo(new THREE.CircleGeometry(1, n).rotateY(PI / 2).scale(1, .003, .004), { M: new THREE.Matrix4().makeTranslation(NOSE, 0, 0), color: BACK });
  // a fin: along pts from its root to its tip. chord: half as deep as it is there. dark: from where on it is black
  const fin = (pts, chord, thick, { up = V(0, 1, 0), m = 9, dark = .8, under = false, flap } = {}) => { const p = new THREE.CatmullRomCurve3(pts), l = Array.from({ length: m + 1 }, (_, i) => p.getPoint(i / m)), w = curve(chord); f.limb(l, l.map((_, i) => thick * (1 - .85 * i / m) + .0008), l.map((_, i) => w(i / m)), 8, { up, tint: (r, c) => (r / m > dark ? TIP : under && c > 2 && c < 6 ? PALE : BACK), flap }); }, Z = { up: V(0, 0, 1) };
  fin([V(X(.42), top(.42) - .012, 0), V(X(.46), .1, 0), V(X(.52), .145, 0), V(X(.565), .172, 0)], [[0, .062], [.3, .046], [.7, .024], [1, .003]], .007, { ...Z, dark: .7 }); // the fin everybody knows
  fin([V(X(.83), top(.83) - .006, 0), V(X(.865), .036, 0), V(X(.9), .052, 0)], [[0, .026], [.5, .016], [1, .002]], .0035, { ...Z, m: 5 }); fin([V(X(.82), -bot(.82) + .006, 0), V(X(.86), -.034, 0), V(X(.9), -.054, 0)], [[0, .027], [.5, .016], [1, .002]], .0035, { ...Z, m: 5 });
  for (const s of [-1, 1]) {
    fin([V(X(.27), -.026, .045 * s), V(X(.31), -.04, .1 * s), V(X(.37), -.053, .155 * s), V(X(.43), -.062, .198 * s)], [[0, .05], [.35, .04], [.75, .022], [1, .003]], .007, { m: 10, dark: .84, under: true, flap: (r, c, q) => { const k = Math.max(0, Math.abs(q.z) - .05); return [k * .12, 1, s * .12]; } });
    fin([V(X(.62), -.03, .02 * s), V(X(.655), -.044, .05 * s), V(X(.69), -.052, .072 * s)], [[0, .028], [.5, .019], [1, .002]], .004, { m: 5, under: true });
    f.eye(at(.092, s * 1.42).multiplyScalar(1).setX(X(.092)), V(.12, .06, s).normalize(), .0072, { iris: 0x6f6a55, lid: 0x3a3a36 }); // small and dark
  }
  const x = X(1); fin([V(x + .035, .004, 0), V(x - .045, .05, 0), V(x - .125, .112, 0), V(x - .19, .158, 0)], [[0, .017], [.25, .034], [.65, .025], [.9, .015], [1, .003]], .008, { ...Z, m: 10, dark: .82 }); fin([V(x + .02, -.002, 0), V(x - .03, -.034, 0), V(x - .062, -.078, 0)], [[0, .016], [.4, .026], [1, .003]], .006, { ...Z, m: 7, dark: .62 }); // the tail, longer above than below
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), H = 512, rnd = rng(44), q = g.createLinearGradient(0, 0, 0, H); for (const [t, k] of [[0, '#6c6a60'], [.3, '#807e73'], [.5, '#949186'], [.6, '#c9c7bb'], [.68, '#efeee6'], [1, '#f6f5ee']]) q.addColorStop(t, k); g.fillStyle = q; g.fillRect(0, 0, S, S);
  g.fillStyle = 'rgba(126,124,112,.5)'; g.beginPath(); g.moveTo(.34 * S, .6 * H); g.quadraticCurveTo(.66 * S, .72 * H, S, .66 * H); g.lineTo(S, .5 * H); g.quadraticCurveTo(.66 * S, .52 * H, .34 * S, .6 * H); g.fill(); // the pale stripe that runs back along its side
  for (let i = 0; i < 500; i++) { const X = rnd() * S, y = rnd() * H * .56, r = 4 + rnd() * 18; g.fillStyle = rnd() < .5 ? 'rgba(255,255,245,.035)' : 'rgba(20,22,24,.045)'; g.beginPath(); g.ellipse(X, y, r * 1.8, r * .5, 0, 0, 7); g.fill(); }
  g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const u = (.182 + i * .0165) * S; g.strokeStyle = 'rgba(34,34,34,.62)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(u, .42 * H); g.quadraticCurveTo(u + 9, .52 * H, u - 2, .63 * H); g.stroke(); } // five gills
  g.strokeStyle = 'rgba(60,56,52,.75)'; g.lineWidth = 4; g.beginPath(); g.moveTo(.052 * S, .985 * H); g.quadraticCurveTo(.075 * S, .8 * H, .118 * S, .74 * H); g.stroke(); g.fillStyle = 'rgba(40,40,40,.6)'; g.beginPath(); g.ellipse(.03 * S, .74 * H, 7, 5, 0, 0, 7); g.fill(); // a shut mouth, set well under its nose
  g.fillStyle = '#fff'; g.fillRect(960, 940, 64, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { geo: f.done(), map: t, swim: .06, flap: 1, gloss: .1 };
}
