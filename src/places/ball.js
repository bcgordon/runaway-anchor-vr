import { HOLES, floorAt, slideAt, gateAt } from './holes.js';
// How the ball rolls. No drawing in here, so it can also be tried out by itself (npm run golf).
export const BALL = .034, CUP = .078, FAST = 5.4;
const G = 9.8, DT = 1 / 240, ROLL = .058, GRIP = .11, BOUNCE = .7;
const capsules = new Map();
function fixed(h) { // rails and walls, as lines with a thickness
  if (capsules.has(h)) return capsules.get(h); const out = []; for (const r of h.rails) { const n = r.pts.length; for (let i = 0; i < n - (r.open ? 1 : 0); i++) out.push({ a: r.pts[i], b: r.pts[(i + 1) % n], r: 0, low: .13 }); } for (const w of h.walls) out.push(w); for (const p of h.pegs) out.push({ a: p.c, b: p.c, r: p.r, kick: p.kick, peg: p });
  if (h.ringWall) { const { c, r, a0, a1 } = h.ringWall, n = 40, at = (i) => { const a = a0 + (a1 - a0) * i / n; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; }; for (let i = 0; i < n; i++) out.push({ a: at(i), b: at(i + 1), r: 0, low: .3 }); } capsules.set(h, out); return out;
}
function moving(h, t) {
  const out = []; for (const s of h.spinners || []) for (let i = 0; i < s.n; i++) { const a = -s.w * t + i / s.n * Math.PI * 2, c = Math.cos(a), k = Math.sin(a); out.push({ a: [s.c[0] + c * s.r0, s.c[1] + k * s.r0], b: [s.c[0] + c * s.r1, s.c[1] + k * s.r1], r: .035, vel: (u, v) => [s.w * (v - s.c[1]), -s.w * (u - s.c[0])] }); }
  for (const s of h.spinners || []) out.push({ a: s.c, b: s.c, r: s.r0 });
  if (h.slide) { const x = slideAt(h.slide, t), dx = (slideAt(h.slide, t + .01) - x) / .01; for (const [a, b] of h.slide.walls) out.push({ a: [a[0] + x, a[1]], b: [b[0] + x, b[1]], r: h.slide.r, vel: () => [Math.abs(dx) > 1 ? 0 : dx, 0] }); }
  for (const g of h.gates || []) if (gateAt(g, t) > .35) out.push(g); return out;
}
export const place = (h, u = h.tee[0], v = h.tee[1]) => ({ u, v, y: floorAt(h, u, v)?.h(u, v) ?? 0, du: 0, dv: 0, dy: 0, still: true, air: false });
export const hit = (s, angle, speed) => { s.du = Math.sin(angle) * speed; s.dv = Math.cos(angle) * speed; s.dy = 0; s.still = false; s.slow = 0; };
const along = (path, f) => { const k = f * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)), q = k - i; return path[i].map((a, j) => a + (path[i + 1][j] - a) * q); };
export const pipeAt = (p, f) => { if (p.path.length < 20) return along(p.path, f); const lift = 9 / (p.path.length - 1); return along(p.path, f < .38 ? lift * (f / .38) ** 1.15 : lift + (1 - lift) * ((f - .38) / .62) ** 1.25); };

// One small step. say(what, thing) is told about everything you might want to hear.
function step(h, s, t, say) {
  if (s.pipe) { s.pf += DT / s.pipe.secs; const [u, y, v] = pipeAt(s.pipe, Math.min(1, s.pf)); s.u = u; s.y = y; s.v = v; if (s.pf >= 1) { { const [a, b] = s.pipe.out, f = (s.pipe.fan || 0) * s.way, c = Math.cos(f), k = Math.sin(f); s.du = a * c - b * k; s.dv = a * k + b * c; } s.dy = 0; s.air = true; s.pipe = null; say('out'); } return; }
  const f = floorAt(h, s.u, s.v); if (!s.air && f) {
    const e = .012, gu = (f.h(s.u + e, s.v) - f.h(s.u - e, s.v)) / (2 * e), gv = (f.h(s.u, s.v + e) - f.h(s.u, s.v - e)) / (2 * e), k = G / (1 + gu * gu + gv * gv); let ru = s.du, rv = s.dv, mu = ROLL; const T = h.turning; let on = false;
    // a record carries the ball round, and slowly outwards, like a needle in its groove
    if (T && Math.hypot(s.u - T.c[0], s.v - T.c[1]) < T.r) { const a = s.u - T.c[0], b = s.v - T.c[1], l = Math.hypot(a, b) || 1; ru -= -T.w * -b + .14 * a / l; rv -= -T.w * a + .14 * b / l; mu = GRIP; on = true; }
    s.du -= gu * k * DT; s.dv -= gv * k * DT; const sp = Math.hypot(ru, rv), drag = mu * G * DT, steep = Math.hypot(gu, gv);
    if (sp > drag) { s.du -= ru / sp * drag; s.dv -= rv / sp * drag; } else if (on) { s.du -= ru; s.dv -= rv; } else if (steep < ROLL * 1.05) { s.du = s.dv = 0; s.still = true; return; }
    if (Math.hypot(s.du, s.dv) < .035) { if ((s.slow += DT) > (on ? 1.5 : .5)) { s.du = s.dv = 0; s.still = true; return; } } else s.slow = 0;
  }
  s.u += s.du * DT; s.v += s.dv * DT; const top = floorAt(h, s.u, s.v)?.h(s.u, s.v) ?? -9;
  if (s.air) { s.dy -= G * DT; s.y += s.dy * DT; if (s.y <= top && s.y > top - .2) { s.y = top; if (s.dy < -.7) { say('land', -s.dy); s.dy *= -.32; } else { s.air = false; s.dy = 0; } } if (s.y < -.75) { s.lost = true; s.still = true; return; } }
  else { const need = (top - s.y) / DT; if (need < s.dy - G * DT * 1.5 - .02) { s.air = true; s.dy = Math.min(s.dy, 2.2) - G * DT; s.y += s.dy * DT; } else { s.dy = need; s.y = top; } }
  for (const list of [fixed(h), moving(h, t)]) for (const w of list) {
    if (w.low && s.air && s.y > top + w.low && top > -5) continue; if (w.low && s.air && s.y > w.low + .85) continue;
    const eu = w.b[0] - w.a[0], ev = w.b[1] - w.a[1], l2 = eu * eu + ev * ev, q = l2 ? Math.max(0, Math.min(1, ((s.u - w.a[0]) * eu + (s.v - w.a[1]) * ev) / l2)) : 0, cu = w.a[0] + eu * q, cv = w.a[1] + ev * q; let nu = s.u - cu, nv = s.v - cv; const d = Math.hypot(nu, nv), R = BALL + w.r; if (d >= R || d < 1e-6) continue; nu /= d; nv /= d; s.u = cu + nu * R; s.v = cv + nv * R;
    const [wu, wv] = w.vel ? w.vel(cu, cv) : [0, 0], vn = (s.du - wu) * nu + (s.dv - wv) * nv; if (vn < 0) { const e = w.kick ?? BOUNCE; s.du -= (1 + e) * vn * nu; s.dv -= (1 + e) * vn * nv; if (vn < -.12) say(w.peg?.key ? 'key' : w.beat ? 'thump' : 'knock', w.peg || w, -vn); }
  }
  const sp = Math.hypot(s.du, s.dv); if (sp > 7) { s.du *= 7 / sp; s.dv *= 7 / sp; }
  for (const p of h.pipes || []) if (!s.air && Math.hypot(s.u - p.c[0], s.v - p.c[1]) < p.r) { s.pipe = p; s.pf = 0; s.way = Math.sin(Math.atan2(s.du, s.dv)); say('in'); return; }
  const du = h.cup[0] - s.u, dv = h.cup[1] - s.v, d = Math.hypot(du, dv); if (d < CUP && !s.air) { if (sp < 1.15 + 1.1 * (1 - d / CUP)) { s.in = true; s.still = true; say('cup'); } else if (!s.lip) { s.lip = true; s.du = s.du * .82 + du * 2; s.dv = s.dv * .82 + dv * 2; } } else s.lip = false;
}
export function roll(h, s, t, secs, say = () => {}) { const n = Math.max(1, Math.round(secs / DT)); for (let i = 0; i < n && !s.still; i++) step(h, s, t + i * DT, say); return s; }
// Where a ball at rest goes when the thing it lies on or beside moves: nudged clear of anything that comes at it.
export { HOLES };
