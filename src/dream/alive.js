import * as THREE from 'three';

// Moves the animals of the dream house, and whatever else has some life in it. Each is made of parts (places/critters.js); here every part gets a matrix, sixty times a second, and the headset bends the shape to them.
// Everything is in the measures of the place it lives in. `eye` is where you are, so that they can take notice of you.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp, smoothstep: sm } = THREE.MathUtils, PI = Math.PI, TAU = PI * 2, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), near = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // near: the same angle, the short way round
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = V(), P = V(), D = V(), UP = V(0, 1, 0);
export const BONES = 12;

export function rig(a) { // a: what critters.js wrote down about it
  const at = V(...a.at), rest = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(UP, a.ry || 0), V(a.s || 1, a.s || 1, a.s || 1)), back = rest.clone().invert(), bones = Array.from({ length: BONES }, () => new THREE.Matrix4()), local = a.parts.map(() => new THREE.Matrix4()), pivots = a.pivots.map((p) => V(...p)), of = Object.fromEntries(a.parts.map((k, i) => [k, i])), now = new THREE.Matrix4();
  const r = { a, bones, at, center: at.clone(), r: 1.1 * (a.s || 1), pos: at.clone(), ry: a.ry || 0, pitch: 0, roll: 0, lift: 1, shade: 1,
    // turns a part about its own joint, after whatever it hangs from
    joint(part, from, x = 0, y = 0, z = 0, { q = null, size = null, dx = 0, dy = 0, dz = 0 } = {}) { const i = of[part], p = pivots[i], L = local[i]; Q.setFromEuler(E.set(x, y, z)); if (q) Q.multiply(q); L.compose(P.set(p.x + dx, p.y + dy, p.z + dz), Q, size || S.set(1, 1, 1)); L.multiply(M.makeTranslation(-p.x, -p.y, -p.z)); if (from) L.premultiply(local[of[from]]); },
    done() { now.compose(r.pos, Q.setFromEuler(E.set(r.pitch, r.ry, r.roll)), S.setScalar(a.s || 1)); for (let i = 0; i < local.length; i++) bones[i].copy(now).multiply(local[i]).multiply(back); r.center.copy(r.pos); r.center.y += .2 * (a.s || 1); } };
  return r;
}
// something that comes round again after a while, each time a little different
const every = (a, b) => { let left = rnd(a, b) * Math.random(); return (dt) => { left -= dt; if (left > 0) return false; left = rnd(a, b); return true; }; };
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));
// a round trip through some points: where you are after so many metres, and which way you are heading
function loop(points, shut = true) { const c = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), shut, 'centripetal'); c.arcLengthDivisions = 300; const L = c.getLength(), w = (d) => (shut ? (((d / L) % 1) + 1) % 1 : clamp(d / L, 0, 1)); return { L, at: (d, v) => c.getPointAt(w(d), v), way: (d, v) => c.getTangentAt(w(d), v) }; }

// A bird turns its head in jerks, holds it still, and tips it to one side. Now and then it looks at you
function looker(wide = 1.2) { let y = 0, p = 0, z = 0, ty = 0, tp = 0, tz = 0, left = 0; return (dt, to = null) => { left -= dt; if (left < 0) { left = rnd(.5, 2.6); if (to !== null && Math.abs(to) < 1.9 && Math.random() < .4) { ty = to; tp = rnd(-.1, .15); tz = rnd(-.45, .45); } else { ty = rnd(-wide, wide); tp = rnd(-.3, .3); tz = Math.random() < .3 ? rnd(-.5, .5) : 0; } } y = toward(y, ty, 17, dt); p = toward(p, tp, 17, dt); z = toward(z, tz, 14, dt); return [p, y, z]; }; }
const bearing = (r, eye) => near(Math.atan2(eye.x - r.pos.x, eye.z - r.pos.z) - r.ry);

const KINDS = {
  // sits on a branch, looks about, clacks its beak, hops round, and every so often flies to another perch
  toucan(r, a, all) {
    const look = looker(1.3), clack = every(5, 13), hop = every(6, 14), away = every(16, 34), preen = every(14, 30), taken = (all.taken ||= new Map()), perch = (i) => a.perches[i], spread = [-1, 1].map((e) => { // folded against its side, to straight out
      const f = V(0, -.86, -.51).normalize(), n = V(e, 0, 0), m0 = new THREE.Matrix4().makeBasis(f, n, f.clone().cross(n)), F = V(e, 0, 0), N = V(0, .52, -.85).normalize(), m1 = new THREE.Matrix4().makeBasis(F, N, F.clone().cross(N)); return new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose())); }), q = new THREE.Quaternion(), size = V(1, 1, 1), I = new THREE.Quaternion();
    let i = a.first, t = 0, jaw = 0, clacks = 0, tail = 0, hopT = 1, from = a.ry, to = a.ry, fly = null, wide = 0, lean = 0, groom = 0, side = 1, flap = 0; taken.set(a, i); r.pos.set(...perch(i)); r.ry = a.perches[i][3];
    return (time, dt, eye) => {
      t += dt; if (fly) {
        fly.t += dt; const u = Math.min(1, fly.t / fly.long), k = u * u * (3 - 2 * u); fly.c.getPoint(k, r.pos); fly.c.getTangent(Math.min(.999, k), D); const yaw = Math.atan2(D.x, D.z); r.ry += near((u > .9 ? fly.ry : yaw) - r.ry) * (1 - Math.exp(-dt * 7)); lean = toward(lean, u < .85 ? 1.02 - D.y * .5 : -.25, 8, dt); wide = toward(wide, u < .93 ? 1 : 0, 13, dt); const beat = u < .2 || u > .72 || Math.sin(fly.t * 3.2) > -.2; flap += dt * TAU * (beat ? 7 : 0); fly.a = toward(fly.a, beat ? .85 : 0, 12, dt); if (u === 1) { fly = null; r.pos.set(...perch(i)); }
      } else {
        lean = toward(lean, 0, 9, dt); wide = toward(wide, 0, 13, dt); r.ry = r.ry + near(to - r.ry) * (hopT < .6 ? 1 - Math.exp(-dt * 20) : 1);
        if (hopT < 1) { hopT = Math.min(1, hopT + dt / .26); r.pos.y = perch(i)[1] + Math.sin(hopT * PI) * .055; if (hopT === 1) r.pos.y = perch(i)[1]; } else if (hop(dt) && !groom) { hopT = 0; tail = .35; to = perch(i)[3] + (Math.abs(near(r.ry - perch(i)[3])) > .7 ? 0 : rnd(-.5, .5) + (Math.random() < .3 ? PI : 0)); }
        if (away(dt) && !groom && hopT === 1) { const free = a.perches.map((_, k) => k).filter((k) => ![...taken.values()].includes(k)); if (free.length) { const n = free[Math.floor(Math.random() * free.length)], A = r.pos.clone(), B = V(...perch(n)), far = A.distanceTo(B); i = n; taken.set(a, n); const m = A.clone().lerp(B, .5); m.y = Math.max(A.y, B.y) + .25 + far * .08; fly = { t: 0, long: .75 + far / 3.1, ry: perch(n)[3], a: 0, c: new THREE.CubicBezierCurve3(A, A.clone().lerp(m, .55).add(V(0, -.02, 0)), m.clone().lerp(B, .4), B) }; to = perch(n)[3]; } }
      }
      if (preen(dt) && !fly) { groom = rnd(1.6, 3); side = Math.random() < .5 ? -1 : 1; } groom = Math.max(0, groom - dt); if (clack(dt)) clacks = Math.ceil(rnd(2, 5)) * .17; clacks = Math.max(0, clacks - dt); jaw = toward(jaw, clacks > 0 && Math.sin(clacks / .17 * TAU) > 0 ? .3 : 0, 30, dt); tail = toward(tail, fly ? -.5 : Math.sin(t * 1.7) * .04, 6, dt);
      const [p, y, z] = look(dt, bearing(r, eye)), breathe = Math.sin(t * 2.3) * .013, g = sm(groom, 0, .35) * (groom > 0 ? 1 : 0);
      r.joint('body', null, lean, 0, 0, { size: size.set(1 + breathe, 1, 1 + breathe) }); r.joint('head', 'body', fly ? -lean * .85 : p * (1 - g) + g * (.5 + .12 * Math.sin(t * 17)), fly ? 0 : y * (1 - g) + g * side * 2.3, fly ? 0 : z * (1 - g)); r.joint('jaw', 'head', jaw); r.joint('tail', 'body', tail);
      const beat = Math.sin(flap) * (fly?.a || 0) + (fly ? .12 : 0); [-1, 1].forEach((e, j) => { q.slerpQuaternions(I, spread[j], wide); Q.setFromAxisAngle(D.set(0, .87, .5), beat * e * wide); q.premultiply(Q); r.joint(j ? 'wingR' : 'wingL', 'body', 0, 0, 0, { q, size: size.set(1 + .0 * wide, 1 + .75 * wide, 1 + .55 * wide) }); }); r.done();
    };
  },
  // round and round in the air: beats its wings, then holds them out and glides, and leans into the turns
  flyer(r, a) {
    const c = loop(a.path), T = V(), T2 = V(), look = looker(a.neck ? .5 : .3), beats = a.glide ? 2.6 : 3.4, pace = a.pace || 3; let d = (a.from || 0) * c.L, w = 0, k = .4, roll = 0, up = 0; r.r = 1.3 * a.s; const own = rnd(0, 50);
    return (time, dt) => {
      c.way(d, T); d += dt * pace * (1 - T.y * .35); c.at(d, r.pos); c.way(d, T); c.way(d + .6 * pace, T2); const yaw = Math.atan2(T.x, T.z), bend = near(Math.atan2(T2.x, T2.z) - yaw); r.ry = yaw; roll = toward(roll, clamp(-bend * .95, -.75, .75), 2.5, dt); r.roll = roll; r.pitch = -Math.asin(clamp(T.y, -.8, .8)) * .8;
      const wants = clamp(sm(T.y, -.1, .25) + sm(Math.sin((time + own) * (a.glide ? .5 : .85)), a.glide ? .45 : -.1, a.glide ? .8 : .3), 0, 1); k = toward(k, wants, 3, dt); w += dt * TAU * (beats * (.75 + .25 * k)); const s = Math.sin(w), o = Math.sin(w - 1.05); up = s * k; r.pos.y -= up * .035 * a.s;
      const inn = .14 + s * .55 * k, out = (a.glide ? -.2 : -.08) * (1 - k * .4) + o * .6 * k; r.joint('body', null); { const [p, y] = look(dt); r.joint('head', 'body', p * .4 + r.pitch * -.4, y, 0); } r.joint('tail', 'body', -.04 + .1 * up, 0, -roll * .5); for (const e of [-1, 1]) { const n = e < 0 ? 'L' : 'R'; r.joint(`in${n}`, 'body', 0, 0, e * inn); r.joint(`out${n}`, `in${n}`, 0, e * .12 * k * Math.max(0, -Math.cos(w)), e * out); } r.done();
    };
  },
  // paddles round a pool with the others, in a line, stops, and goes under for a bite
  duck(r, a, all) {
    const c = loop(a.path), T = V(), look = looker(.9), dab = every(a.young ? 7 : 12, a.young ? 16 : 26), shake = every(9, 22); all.swum ??= rnd(0, 9); let lag = a.lag, dip = 0, under = 0, w = 0, wag = 0, nod = 0, yaw = null, was = all.swum;
    return (time, dt) => {
      if (a.leads) { const v = .17 * sm(Math.sin(time * .23) + .55, 0, .5) + .015; all.swum += v * dt; all.pace = v; } const v = all.pace || .1; dip = Math.max(0, dip - dt); if (dab(dt) && !dip) dip = rnd(1.8, 3.2); under = toward(under, dip > 0 ? 1 : 0, 4.5, dt); lag = toward(lag, a.lag + .13 * Math.sin(time * .31 + a.lag * 9) + (dip > 0 ? .25 : 0), .8, dt);
      const d = all.swum - lag + c.L * 9; c.at(d, r.pos); const wet = r.pos.y; c.way(d, T); T.y = 0; T.normalize(); const off = a.off + .06 * Math.sin(time * .43 + a.lag * 5); r.pos.x += T.z * off; r.pos.z -= T.x * off; const h = Math.atan2(T.x, T.z), go = Math.max(.05, v + (was - lag) * .2); was = lag; if (yaw === null) yaw = h; yaw += near(h - yaw) * (1 - Math.exp(-dt * 2)); w += dt * TAU * (.55 + go * 5) * (a.young ? 1.5 : 1); r.ry = yaw + Math.sin(w) * .045; r.pos.y = wet + Math.sin(time * 1.9 + a.lag * 7) * .008; r.roll = Math.sin(w + .6) * .03 + Math.sin(time * 1.3 + a.lag) * .015; r.pitch = under * 1.05 + Math.sin(time * 1.6 + a.lag * 3) * .012;
      if (shake(dt)) wag = 1; wag = Math.max(0, wag - dt * 1.1); nod = toward(nod, go > .1 ? 1 : 0, 2, dt); const [p, y, z] = look(dt), n = Math.sin(w * 2) * .06 * nod; r.joint('body', null, 0, 0, 0, { dy: -.02 * under }); r.joint('neck', 'body', n + under * .75, y * .35 * (1 - under), 0); r.joint('head', 'neck', -n + p * .5 * (1 - under) + under * .3, y * .65 * (1 - under), z * .5 * (1 - under)); r.joint('tail', 'body', -.15 * under, Math.sin(time * 26) * .5 * wag + Math.sin(time * 21) * .22 * under, 0); for (const e of [-1, 1]) r.joint(e < 0 ? 'footL' : 'footR', 'body', Math.sin(w + (e > 0 ? PI : 0)) * (.55 + .5 * under) + .2, 0, 0); r.done();
    };
  },
  // sleeps with its paws under it, wakes when you come near, stretches, and walks to another warm spot
  cat(r, a, all, place) {
    let how = 'sleep', left = rnd(5, 9), i = 0, w = 0, lie = 1, sit = 0, shut = 1, down = 1, hy = 0, hp = 0, path = null, gone = 0, go = 0, bow = 0, blink = 0, yaw = a.spots[0][3]; r.pos.set(...a.spots[0]); r.ry = yaw; const flick = every(1.5, 5), wink = every(2, 6), glance = looker(.7); let tail = 0;
    const start = (k, long) => { how = k; left = long; };
    return (time, dt, eye) => {
      left -= dt; const far = eye.distanceTo(r.pos), you = bearing(r, eye), close = far < 2.6;
      if (how === 'sleep') { if (close && far < 1.7 && left > 1.5) left = 1.2; if (left < 0) start('wake', rnd(2.5, 4.5)); } else if (how === 'wake') { if (left < 0) start('stretch', 1.7); } else if (how === 'stretch') { if (left < 0) { i = (i + 1 + Math.floor(Math.random() * (a.spots.length - 1))) % a.spots.length; const way = [a.spots[i]], A = r.pos.toArray(); path = loop([A, ...(a.via || []).filter(([x, , z]) => (z - A[2]) * (z - way[0][2]) < 0).sort((p, q) => Math.abs(p[2] - A[2]) - Math.abs(q[2] - A[2])), way[0]], false); gone = 0; start('walk', 99); } }
      else if (how === 'walk') { if (gone >= path.L - .01) start(Math.random() < .6 ? 'sit' : 'settle', rnd(6, 12)); } else if (how === 'sit') { if (left < 0) start('settle', rnd(1, 2)); } else if (how === 'settle' && left < 0) start('sleep', rnd(9, 18));
      if (how === 'walk') { const v = .42 * Math.min(1, sm(path.L - gone, 0, .3) + .25) * sm(99 - left, 0, .5); go = toward(go, v, 6, dt); gone += go * dt; path.at(gone, r.pos); path.way(gone, D); yaw = Math.atan2(D.x, D.z); } else { go = toward(go, 0, 9, dt); if (path) yaw = a.spots[i][3]; } r.ry += near(yaw - r.ry) * (1 - Math.exp(-dt * (how === 'walk' ? 6 : 2.2))); const turning = how !== 'walk' && Math.abs(near(yaw - r.ry)) > .15; w += dt * TAU * (go * 3.1 + (turning ? 1.1 : 0));
      const flat = how === 'sleep' || how === 'wake' || (how === 'settle' && !turning); lie = toward(lie, flat ? 1 : 0, 3.2, dt); sit = toward(sit, how === 'sit' && !turning ? 1 : 0, 3.5, dt); bow = toward(bow, how === 'stretch' ? 1 : 0, 4, dt); if (wink(dt)) blink = .16; blink = Math.max(0, blink - dt); shut = toward(shut, how === 'sleep' ? 1 : blink > 0 ? 1 : 0, how === 'sleep' ? 1.5 : 28, dt); down = toward(down, how === 'sleep' ? 1 : 0, 2.2, dt);
      const [gp, gy] = glance(dt), sees = how !== 'sleep' && how !== 'walk' && far < 4 && Math.abs(you) < 1.6; hy = toward(hy, how === 'sleep' ? .35 : sees ? clamp(you, -1.1, 1.1) : gy * .6, 5, dt); hp = toward(hp, sees ? -clamp(Math.atan2(eye.y - r.pos.y - .28, far), -.2, .75) : gp * .4, 5, dt);
      const step = clamp(go / .3 + (turning ? .45 : 0), 0, 1), breathe = Math.sin(time * (how === 'sleep' ? 1.7 : 2.6)) * .018, tip = -.4 * sit + .3 * bow, bob = Math.abs(Math.sin(w)) * .006 * step; const by = -.118 * lie - .065 * sit + bob;
      r.joint('body', null, tip, 0, Math.sin(w) * .03 * step, { dy: by - .012 * bow, dz: -.03 * sit, size: S.set(1 + breathe + .07 * lie, 1 + breathe * .7 - .04 * lie, 1) }); r.joint('head', 'body', -tip * .9 + hp * (1 - down) + down * .36 + .06 * step * Math.sin(w * 2), hy, down * .1, { dy: .012 * (1 - down) - .035 * down, dz: .01 * lie }); r.joint('lids', 'head', 0, 0, 0, { size: S.set(shut > .5 ? 1 : .02, shut > .5 ? 1 : .02, shut > .5 ? 1 : .02), dz: shut > .5 ? 0 : -.03 });
      for (const e of [-1, 1]) { const n = e < 0 ? 'L' : 'R', f = Math.sin(w + (e > 0 ? PI : 0)), b = Math.sin(w + (e > 0 ? PI : 0) + PI * .55); r.joint(`arm${n}`, 'body', -tip - f * .5 * step - 1.42 * lie - .55 * bow, 0, e * -.12 * lie, { dy: -.035 * lie + .01 * sit, dz: -.03 * lie, size: S.set(1, 1 - .18 * lie + .06 * sit, 1) }); r.joint(`leg${n}`, 'body', -tip * .2 - b * .45 * step - 1.32 * lie - 1.15 * sit, e * .12 * (lie + sit), e * .1 * (lie + sit), { dy: -.02 * lie - .01 * sit, dz: -.045 * lie - .02 * sit, size: S.set(1 + .12 * (lie + sit), 1 - .3 * lie - .25 * sit, 1) }); }
      if (flick(dt)) tail = 1; tail = Math.max(0, tail - dt * .8); const sw = Math.sin(time * 1.4) * .22 * (1 - down) + Math.sin(tail * 9) * .4 * tail, curl = lie * .75 + sit * .6, high = (1 - curl) * (how === 'stretch' ? .9 : .55); r.joint('tail1', 'body', high - tip - .74 * lie - .55 * sit, curl * .55 + sw * .4, 0); r.joint('tail2', 'tail1', high * .6 + .66 * lie + .5 * sit, curl * 1.15 + sw * .8, 0); r.joint('tail3', 'tail2', high * -.5 + .08 * lie, curl * 1.2 + sw * 1.3, 0); r.done(); r.lift = 1; void place;
    };
  },
  // goes on its slow way along a path, a little longer, a little shorter, feeling ahead
  snail(r, a) {
    const c = loop(a.path, a.round !== false), A = V(), B = V(); let d = rnd(0, c.L), w = 0; const pull = every(9, 20); let shy = 0, h = [0, 0];
    return (time, dt, eye) => {
      if (pull(dt) || eye.distanceTo(r.pos) < .7) shy = 1; shy = Math.max(0, shy - dt * .35); const v = .06 * (.6 + .4 * Math.sin(time * 1.3)) * (1 - .9 * sm(shy, .3, .8)); d += v * dt; w += dt * 1.3; c.at(d - .5, A); c.at(d + .5, B); c.at(d, r.pos); D.copy(B).sub(A); r.ry = Math.atan2(D.x, D.z); r.pitch = -Math.atan2(D.y, Math.hypot(D.x, D.z)); const long = 1 + .035 * Math.sin(time * 1.3) - .05 * shy;
      r.joint('foot', null, 0, 0, 0, { size: S.set(2 - long, 2 - long, long) }); r.joint('head', 'foot', .05 * Math.sin(time * .7) - .06, .28 * Math.sin(time * .43) + .1 * Math.sin(time * 1.1), 0, { dz: -.1 * sm(shy, .2, .8) }); r.joint('shell', 'foot', .03 * Math.sin(time * 1.3 + .8), .04 * Math.sin(time * .5), .05 * Math.sin(time * .65)); h = [Math.sin(time * .9) * .22 + Math.sin(time * 2.3) * .06, Math.sin(time * .8 + 2) * .22 + Math.sin(time * 2.1 + 1) * .06]; for (const e of [-1, 1]) { const k = h[e > 0 ? 1 : 0]; r.joint(e < 0 ? 'hornL' : 'hornR', 'head', k * .8 + .1, k * .5, e * -.12 + k * .3, { size: S.set(1, lerp(1, .35, sm(shy, .3, .7)), 1) }); } r.done(); void w;
    };
  },
  // runs along the rim of the cup, stops, opens its back and takes a turn round in the air
  ladybird(r, a) {
    const { mid: [cx, cy, cz], rim } = a; let g = a.from || 0, go = 0, w = 0, open = 0, fly = null, stop = 0; const rest = every(3, 7), off = every(14, 26); r.r = 1.2;
    return (time, dt) => {
      if (fly) { fly.t += dt; const u = Math.min(1, fly.t / fly.long), k = sm(u, 0, 1), q = g + fly.by * k, up = Math.sin(u * PI), R = rim + up * fly.wide; r.pos.set(cx + Math.sin(q) * R, cy + up * fly.high + .05 * Math.sin(time * 5) * up, cz + Math.cos(q) * R); r.ry += near(q + PI / 2 * Math.sign(fly.by) - r.ry) * (1 - Math.exp(-dt * 6)); open = toward(open, u < .95 ? 1 : 0, 14, dt); r.pitch = -.35 * up; r.roll = -.25 * up * Math.sign(fly.by); if (u === 1) { g = q; fly = null; stop = .6; r.pitch = r.roll = 0; } }
      else { stop = Math.max(0, stop - dt); if (rest(dt)) stop = rnd(.8, 2.2); if (off(dt)) { stop = 9; open = .01; } if (stop > 3) { open = toward(open, 1.05, 9, dt); if (open > .98) { fly = { t: 0, long: rnd(4.5, 7), by: TAU * rnd(.7, 1.3), wide: rnd(.5, 1.3), high: rnd(.8, 1.7) }; stop = 0; } } else open = toward(open, 0, 9, dt); go = toward(go, stop ? 0 : .2, 9, dt); g += go * dt / rim; w += go * dt * 42; r.pos.set(cx + Math.sin(g) * rim, cy + Math.abs(Math.sin(w * .5)) * .004, cz + Math.cos(g) * rim); r.ry += near(g + PI / 2 + Math.sin(time * .9) * .15 - r.ry) * (1 - Math.exp(-dt * 6)); }
      r.joint('body', null, 0, 0, fly ? 0 : Math.sin(w) * .03 * Math.min(1, go * 6)); for (const e of [-1, 1]) { r.joint(e < 0 ? 'wingL' : 'wingR', 'body', -.75 * open, e * 1.05 * open, e * .35 * open); const f = Math.sin(time * 95 + e) * .75 * open; r.joint(e < 0 ? 'fanL' : 'fanR', 'body', 0, e * (1 - open) * 1.2, e * (.25 * open + f), { size: S.set(.3 + 2.1 * open, 1, .3 + 1.5 * open) }); } const l = Math.sin(w) * .28 * Math.min(1, go * 6), tuck = fly ? .3 : 0; r.joint('legsA', 'body', 0, l, 0, { dy: tuck * .1 }); r.joint('legsB', 'body', 0, -l, 0, { dy: tuck * .1 }); r.done();
    };
  },
  // pulls at its line in the wind, with its tail behind it
  kite(r, a) { const tie = V(...a.tie), d = V(...a.at).sub(tie), dd = d.lengthSq(), move = V(); r.r = 2.4; return (t) => { move.set(.34 * Math.sin(t * .52) + .16 * Math.sin(t * 1.27), .22 * Math.sin(t * .71 + 1) + .07 * Math.sin(t * 1.9), .18 * Math.sin(t * .43 + 2)); r.pos.copy(r.at).add(move); r.ry = a.ry; r.joint('kite', null, .08 * Math.sin(t * 1.1), .16 * Math.sin(t * .6), .2 * Math.sin(t * .52 + 1.2)); for (let i = 1; i <= a.tails; i++) r.joint(`tail${i}`, i === 1 ? 'kite' : `tail${i - 1}`, .16 * Math.sin(t * 2.6 - i * .8), 0, .2 * Math.sin(t * 2.1 - i * .7 + .6)); r.done(); const i = a.parts.indexOf('line'), m = r.bones[i].elements, o = [move.x, move.y, move.z], n = [d.x / dd, d.y / dd, d.z / dd]; for (let c = 0; c < 3; c++) for (let q = 0; q < 3; q++) m[c * 4 + q] = (c === q ? 1 : 0) + o[q] * n[c]; const f = -(tie.x * n[0] + tie.y * n[1] + tie.z * n[2]); for (let q = 0; q < 3; q++) { m[12 + q] = o[q] * f; m[q * 4 + 3] = 0; } m[15] = 1; }; },
  // a boat, or anything else lying in the water
  bob(r, a) { const k = a.much ?? 1, o = a.at[0] * 3.1 + a.at[2]; r.r = a.r || 2.4; return (t) => { r.pos.copy(r.at); r.pos.y += k * (.014 * Math.sin(t * 1.1 + o) + .007 * Math.sin(t * 1.9 + o * 2)); r.pitch = k * (.011 * Math.sin(t * .9 + o)); r.roll = k * (.026 * Math.sin(t * .75 + o * 1.7) + .01 * Math.sin(t * 1.6)); r.ry = a.ry + k * .012 * Math.sin(t * .4 + o); r.pos.x += k * .012 * Math.sin(t * .5 + o); r.joint(a.parts[0], null); r.done(); }; },
  // hangs from something above it. It keeps still while you sit in it (held)
  hang(r, a) { const o = a.at[0] * 2.3 + a.at[2]; r.r = a.r || 1; let k = 1; return (t, dt) => { k = toward(k, r.held ? 0 : 1, 2, dt); r.pitch = k * a.much * Math.sin(t * a.rate + o); r.roll = k * a.much * .7 * Math.sin(t * a.rate * .83 + o * 1.7); r.pos.copy(r.at); r.joint(a.parts[0], null); r.done(); r.center.y = r.pos.y - r.r * .8; }; },
  still(r) { return () => {}; }, // moved by something else: a door
};

export function living(alive, place) { // everything that moves by itself in one place
  const all = {}, list = Object.entries(alive || {}).map(([name, a]) => { const r = rig(a); r.name = name; r.tick = KINDS[a.kind](r, a, all, place); r.moves = a.kind !== 'still'; if (r.moves) r.tick(0, 1e-3, V(0, 1.6, 0)); return r; });
  return { list, get: (name) => list.find((r) => r.name === name), tick(t, dt, eye) { for (const r of list) if (r.moves) r.tick(t, dt, eye); } };
}
