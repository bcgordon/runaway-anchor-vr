import * as THREE from 'three';

// The two record players from myStereo that the rooms use, built solid: OYM in the listening room, the Typewriter Player in the office. The sizes and places are myStereo's own (its Widescreen turntable is 1000 by 740), so the two match.
// Both have the same record and the same arm; only the dress changes. The tops are painted in playertops.js.
const V = (...a) => new THREE.Vector3(...a), U = .06 / 130, X = (x) => (x - 500) * U, Z = (y) => (y - 370) * U; // myStereo's drawing to metres: the middle of the record stays where the app already has it
const TOP = .11, MAT = .139, W = 1000 * U, D = 740 * U, REC = [370, 370], PIVOT = [882, 122], ARM = 500;
const silver = [0x9ba1a6, 'chrome'], dark = [0x232427, 'plain'];

// side: the box. mat: what the record lies on. rim: the platter's edge. base, collar and knob: where the arm turns. head: what holds the needle.
const PLAYERS = {
  type: { side: [0xefe7d5, 'enamel'], mat: 0x1c1b19, rim: silver, base: [0xebe3cf, 'enamel'], collar: silver, knob: silver, arm: silver, head: [0x2b3236, 'plain'] },
  oym: { side: [0xdcd2bb, 'enamel'], mat: 0x1c1b19, rim: [0x1c1b19, 'plain'], base: [0x1c1b19, 'plain'], knob: [0xc8432a, 'enamel'], arm: [0xe4dfd3, 'enamel'], head: [0x1c1b19, 'plain'] },
};

// How far round the arm is. myStereo's own sum: the needle's distance from the middle shrinks evenly from the first groove to the label, so it sits on the right song.
const tip = (a) => Math.hypot(PIVOT[0] - ARM * Math.sin(a) - REC[0], PIVOT[1] + ARM * Math.cos(a) - REC[1]) / 330;
export const REST = -10 * Math.PI / 180;
export function armAt(along) { const want = .93 - .55 * Math.min(1, Math.max(0, along)); let lo = 0, hi = .8; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (tip(m) > want) lo = m; else hi = m; } return -(lo + hi) / 2; }

// b: the Baker. kit, RB, L: from tools() in places/kit.js. Gives back what the room needs: `arm` for its parts, `record` for the disc.
export function recordPlayer({ kit, RB, L }, id, x, y, z, ry = 0, s = 1) {
  const q = PLAYERS[id], p = kit(x, y, z, ry, s), put = (g, at, [c, mat], r) => p(g, at, c, { mat }, r), cyl = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
  // the top, with its corners rounded to match the box, fine enough to hold the shadows
  const top = (h, w, d, r) => { // rings out from the platter to the edge, so its round shadow stays round
    const cx = 370 * U - W / 2, edge = (t) => { const c = Math.cos(t), e = Math.sin(t); let k = Math.min(c > 0 ? (w / 2 - cx) / c : c < 0 ? (-w / 2 - cx) / c : 9, e > 0 ? d / 2 / e : e < 0 ? -d / 2 / e : 9); for (let i = 0; i < 14; i++) { const a = Math.abs(cx + c * k) - (w / 2 - r), q = Math.abs(e * k) - (d / 2 - r); if (a <= 0 || q <= 0 || Math.hypot(a, q) <= r) break; k -= (Math.hypot(a, q) - r) * .8; } return k; };
    const ts = Array.from({ length: 108 }, (_, i) => i / 108 * Math.PI * 2); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const k of [0, .5, 1]) ts.push((Math.atan2(c * (d / 2 - r * (1 - Math.sin(k * Math.PI / 2))), a * (w / 2 - r * (1 - Math.cos(k * Math.PI / 2))) - cx) + Math.PI * 2) % (Math.PI * 2)); ts.sort((p, q) => p - q);
    const n = 15, r0 = 330 * U, P = [], uv = [], nor = [], idx = []; ts.forEach((t, i) => { const e = edge(t); for (let j = 0; j <= n; j++) { const q = r0 + (e - r0) * (j / n) ** 1.5, a = cx + Math.cos(t) * q, c = Math.sin(t) * q; P.push(a, 0, c); nor.push(0, 1, 0); uv.push(a / W + .5, .5 - c / D); if (j) { const A = i * (n + 1) + j, B = ((i + 1) % ts.length) * (n + 1) + j; idx.push(A, A - 1, B, A - 1, B - 1, B); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); p(g, [0, h, 0], 0xffffff, { mat: `top_${id}`, ownUV: true }); };
  // a piece standing up off the top that keeps the part of the painting it stands on: the speed keys
  const lift = (g, h) => { const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / W + .5, .5 - P.getZ(i) / D); p(g, [0, h, 0], 0xffffff, { mat: `top_${id}`, ownUV: true }); };
  const key = (x0, y0, x1, y1, c, h = .004) => { const w = (x1 - x0) * U, d = (y1 - y0) * U; p(RB(w, h + .002, d, .0012, 1), [X((x0 + x1) / 2), TOP + h / 2 - .001, Z((y0 + y1) / 2)], c, { mat: 'enamel' }); lift(new THREE.PlaneGeometry(w - .002, d - .002).rotateX(-Math.PI / 2).translate(X((x0 + x1) / 2), 0, Z((y0 + y1) / 2)), TOP + h + .001); };
  const px = X(PIVOT[0]), pz = Z(PIVOT[1]), rx = X(REC[0]), rz = Z(REC[1]), R = 348 * U;

  // ---- the box
  const y0 = .022, h = TOP - y0, F = D / 2; put(RB(W, h, D, .009, 3), [0, y0 + h / 2, 0], q.side); top(TOP + .0005, W - .012, D - .012, .009);
  for (const i of [-1, 1]) for (const j of [-1, 1]) put(cyl(.02, .023, .022, 18), [i * .19, .011, j * .13], dark);
  if (id === 'type') { // a mint band round the foot, with a silver line along the top of it
    const band = RB(W + .0016, .036, D + .0016, .008, 2), uv = band.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5, .1); p(band, [0, .0415, 0], 0xffffff, { mat: 'top_type', ownUV: true }); // takes its mint from the painted top, so the two match in every lighting
    for (const k of [-1, 1]) { put(RB(W - .01, .0026, .0016, .0006, 1), [0, .0605, k * (F + .0005)], silver); put(RB(.0016, .0026, D - .01, .0006, 1), [k * (W / 2 + .0005), .0605, 0], silver); }
  } else for (const [i, c] of [0xc8432a, 0xdba13a, 0x2b2a27].entries()) for (const k of [-1, 1]) { // the three stripes, all the way round
    p(new THREE.BoxGeometry(W - .017, .0085, .0012, 12, 1, 1), [0, .06 - i * .0118, k * (F + .0002)], c); p(new THREE.BoxGeometry(.0012, .0085, D - .017, 1, 1, 8), [k * (W / 2 + .0002), .06 - i * .0118, 0], c);
  }
  // what stands on the top
  if (id === 'type') { // the roller, its knobs and the bar over it, the lever that sends the carriage home, and the round keys
    const y1 = TOP + .013; put(cyl(.0105, .0105, 930 * U, 26).rotateZ(Math.PI / 2), [0, y1, Z(-8)], [0x23211f, 'plain']); for (const k of [-1, 1]) { put(cyl(.0145, .0145, .012, 26).rotateZ(Math.PI / 2), [k * 480 * U, y1, Z(-8)], silver); put(cyl(.0125, .0125, .018, 26).rotateZ(Math.PI / 2), [k * 512 * U, y1, Z(-8)], [0x23211f, 'plain']); put(RB(.007, .024, .03, .002, 1), [k * 458 * U, TOP + .006, Z(4)], silver); } put(cyl(.0032, .0032, 850 * U, 12).rotateZ(Math.PI / 2), [0, y1 + .0125, Z(14)], silver); for (const k of [-.55, 0, .55]) put(cyl(.0055, .0055, .016, 14).rotateZ(Math.PI / 2), [k * W / 2, y1 + .0125, Z(14)], [0x23211f, 'plain']);
    { const A = V(X(-22), y1 + .002, Z(4)), B = V(X(-62), y1 + .03, Z(120)); p(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, V(X(-46), y1 + .012, Z(30)), B]), 14, .0034, 9), [0, 0, 0], silver[0], { mat: 'metal' }); put(new THREE.SphereGeometry(.0085, 18, 12), B.toArray(), silver); }
    put(RB(W - .014, .003, 6 * U + .002, .001, 1), [0, TOP + .001, Z(533)], silver); key(788, 298, 960, 344, 0xb7bec3, .003);
    for (const a of [808, 898]) { put(cyl(.0075, .0075, .01, 14), [X(a), TOP + .004, Z(638)], silver); put(cyl(.0172, .0172, .0035, 32), [X(a), TOP + .0095, Z(638)], silver); lift(new THREE.CircleGeometry(.0148, 32).rotateX(-Math.PI / 2).translate(X(a), 0, Z(638)), TOP + .0117); } }
  else { key(828, 608, 898, 646, 0xc8432a); key(908, 608, 962, 646, 0xe2dac6); }

  // ---- the platter
  { const r = (a) => a * R; p(L([[0, MAT], [r(.5), MAT], [r(.93), MAT]].reverse(), 64), [rx, 0, rz], q.mat, { mat: 'plain' });
    put(L([[r(.93), MAT], [r(.965), MAT - .0004], [r(.99), MAT - .004], [R, MAT - .009], [R, TOP + .004], [r(.985), TOP + .0008]].reverse(), 72), [rx, 0, rz], q.rim);
    put(cyl(.0022, .0028, .012, 12), [rx, MAT + .007, rz], silver); }

  // ---- the arm: where it turns, then the part that moves
  const g0 = 54 * U; put(cyl(g0, g0 * 1.04, .007, 40), [px, TOP + .0035, pz], q.base); if (q.collar) put(new THREE.TorusGeometry(g0, .0011, 7, 48).rotateX(Math.PI / 2), [px, TOP + .007, pz], q.collar);
  const A = (g, at, [c, mat], r) => p(g, at, c, { mat: `arm:${mat}` }, r), hy = TOP + .05, end = 446 * U, kr = 42 * U, low = MAT + .0125;
  A(L([[0, .036], [kr * .55, .0345], [kr * .9, .029], [kr, .022], [kr, .004], [kr * .96, 0]].reverse(), 32), [px, TOP + .007, pz], q.knob); { const a = V(px, hy - .012, pz - .034), c = V(px, hy - .012, pz + .02), d = V(px, low + .004, pz + end); A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, V(px, hy - .011, pz), c, V(px, (hy + low) / 2 - .002, pz + end * .55), d]), 26, 8 * U, 10), [0, 0, 0], q.arm); }
  A(cyl(.0085, .0085, .022, 22).rotateX(Math.PI / 2), [px, hy - .012, pz - .04], q.arm); // the weight behind it
  A(RB(44 * U, .0085, 56 * U, .0022, 2), [px, low + .0025, pz + 472 * U], q.head);
  A(cyl(.0012, .0004, .0075, 8), [px, low - .0045, pz + 492 * U], silver); A(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(px + .009, low + .003, pz + 480 * U), V(px + .016, low + .004, pz + 484 * U), V(px + .021, low + .008, pz + 484 * U)]), 8, .0011, 6), [0, 0, 0], q.arm);
  const at = (a, h, c) => V(a, h, c).multiplyScalar(s).applyAxisAngle(V(0, 1, 0), ry).add(V(x, y, z)).toArray();
  return { arm: { p: at(px, hy - .012, pz), rest: REST, turn: ry }, record: { p: at(rx, .142, rz), s } };
}

// Moves the arm the way a real one goes: up, across, and down again. Give it its own entry in `parts` and where to be, and it takes its time. `up` is how far off the record it is. The shapes are already turned the way the player faces, so the lift has to tip that way too.
const LIFT = .055; export function swing(arm, { turn }, to, dt) { arm.rotation.order = 'YXZ'; const s = arm.userData, far = Math.abs(to - arm.rotation.y) > .012; s.up ??= to === REST ? 1 : 0; const want = far || to === REST ? 1 : 0; s.up += Math.sign(want - s.up) * Math.min(Math.abs(want - s.up), dt * (want ? 2.6 : 1.5)); if (s.up > .8 || !far) { const step = to - arm.rotation.y; arm.rotation.y += Math.sign(step) * Math.min(Math.abs(step), dt * Math.min(.42, .05 + Math.abs(step) * 2.4)); } const e = s.up * s.up * (3 - 2 * s.up); arm.rotation.x = -LIFT * e * Math.cos(turn); arm.rotation.z = LIFT * e * Math.sin(turn); }
