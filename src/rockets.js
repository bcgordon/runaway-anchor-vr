import * as THREE from 'three';
import { heap } from './cheer.js';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { flame, row, shade } from './flame.js';
import { fizz, climb, boom } from './funsounds.js';

// Fireworks: a crate of six rockets on the sand between the campfire and the water. Take one and stand it in the sand, light a lighting stick in the campfire, and touch it to the fuse. A burning marshmallow does it too.
// It goes up and out over the water, and each of the six opens in its own way; the last one is an anchor. They are at their best by night (the dial near where you land). A little later the rocket is back in its crate.
// Where one goes follows only from where it stood, so a friend sees the same one. Nothing is baked: every spark is moved by the graphics chip (`SPARK`), and the sea gets the same sparks upside down, fainter, for a reflection.
const CRATE = [-4.9, 14.05], TURN = -.25, STICK = .5, BODY = .24, TALL = STICK + BODY + .07, FUSE = STICK - .03;
const WAIT = 2.6, RISE = 1.75, HIGH = 21, OUT = 20, BIG = 1.85, LASTS = 4.4, APART = .6; // seconds of fuse and of going up; how far up and out it goes, in metres, and how much wider it opens than it is drawn below; how long it is in the sky; and how long after one the next may open, so that it never flashes fast
const V = (...a) => new THREE.Vector3(...a), REACH = .18;
const PAINTS = [['#b8322a', '#f0d396'], ['#1e3f5c', '#d9a441'], ['#2f6a72', '#f0e2c0'], ['#8f3b1c', '#ffe9bd'], ['#4b3a6b', '#e2ad48'], ['#17324a', '#ffd98a']];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ball = () => { const z = rnd() * 2 - 1, a = rnd() * 6.2832, r = Math.sqrt(1 - z * z); return V(Math.sin(a) * r, z, Math.cos(a) * r); };

// What each opens into. add(which way and how far each spark goes in metres, its colour, how long it lasts, how wide, how fast it falls, how much it twinkles)
const OPENS = [
  (add) => { for (let i = 0; i < 230; i++) add(ball().multiplyScalar(5.5 + rnd() * 2.4), i % 5 ? 0xffa63e : 0xffe2a0, 3.1 + rnd(), .11, 1.25, .35); }, // a gold willow, which hangs in the air
  (add) => { for (let i = 0; i < 190; i++) add(ball().multiplyScalar(7 + rnd() * .8), 0xff5240, 1.7 + rnd() * .5, .17, .5, 0); for (let i = 0; i < 60; i++) add(ball().multiplyScalar(2.6), 0xfff1da, 1.4 + rnd() * .4, .14, .4, .5); },
  (add) => { for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832, r = 8.2 + rnd() * .4; add(V(Math.sin(a) * r, Math.sin(a) * 2.6, Math.cos(a) * r), 0x45c4ff, 2.2 + rnd() * .3, .16, .45, 0); } for (let i = 0; i < 130; i++) add(ball().multiplyScalar(3.8 + rnd() * .5), 0xffb347, 2 + rnd() * .5, .15, .45, 0); }, // a planet with a ring
  (add) => { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; for (let j = 0; j < 15; j++) { const r = 1 + j * .5, up = 1.6 + 3.4 * Math.sin(j / 14 * 2.5); add(V(Math.sin(a) * r, up, Math.cos(a) * r), j > 11 ? 0xd9f08a : 0x4fd873, 2.4 + j * .05, .15 - j * .003, .7, .15); } } for (let i = 0; i < 34; i++) add(V((rnd() - .5) * .3 + (i / 34) ** 2 * .9, 1.6 - i * .2, (rnd() - .5) * .3), 0xffa04a, 2.2 + rnd() * .3, .13, .6, .2); }, // a palm tree
  (add) => { for (let i = 0; i < 130; i++) add(ball().multiplyScalar(7.2 + rnd() * .5), 0xb27aff, 2 + rnd() * .5, .16, .45, 0); for (let i = 0; i < 130; i++) add(ball().multiplyScalar(4.6 + rnd() * 3), 0xfff6e2, 2.8 + rnd() * .9, .1, .7, 1); }, // lilac, and then it crackles
  (add) => { // the anchor
    const dot = (x, y, c = 0xffb545) => add(V(x + (rnd() - .5) * .14, y + (rnd() - .5) * .14, (rnd() - .5) * .3), c, 3.2 + rnd() * .5, .17, .16, .12), line = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) dot(x0 + (x1 - x0) * i / (n - 1), y0 + (y1 - y0) * i / (n - 1)); };
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; dot(Math.sin(a) * 1.15, 6.4 + Math.cos(a) * 1.15, 0xffd48a); } line(0, 5.2, 0, -5.6, 44); line(-3, 3.7, 3, 3.7, 26); for (let i = 0; i < 58; i++) { const a = (i / 57 - .5) * 2.5; dot(Math.sin(a) * 5.4, -.4 - Math.cos(a) * 5.2); } for (const s of [-1, 1]) { const x = s * 5.12, y = -2.05; line(x, y, x - s * 1.7, y - .1, 9); line(x, y, x + s * .5, y - 1.7, 9); line(x - s * 1.7, y - .1, x + s * .1, y + 1.5, 10); line(x + s * .1, y + 1.5, x + s * .5, y - 1.7, 12); }
  },
];
// One spark is a short streak, from where it was a moment ago to where it is, wide enough to be seen from the beach
const SPARK = { vertex: `attribute vec3 way, tint; attribute vec4 how; uniform vec3 from, path; uniform vec2 turn; uniform float age, flip, rise; varying vec2 vAt; varying vec4 vC; varying float soft;
vec3 spot(float a) { float d = (1. - exp(-2.3 * a)); vec3 w = vec3(way.x * turn.y + way.z * turn.x, way.y, way.z * turn.y - way.x * turn.x); return from + path + w * d - vec3(0., how.y * a * a * .62, 0.); }
vec3 trail(float a) { float u = clamp(way.x, 0., 1.), e = (a - u * rise); return from + vec3(path.x * u, path.y * (1. - (1. - u) * (1. - u)), path.z * u) + vec3(how.z - .5, 0., how.w - .5) * .7 * e - vec3(0., .8 * e * e, 0.); }
void main() { float a, on; vec3 p, q; bool up = how.x < 0.; if (up) { a = age; float e = a - way.x * rise, l = .55; on = step(0., e) * (1. - smoothstep(0., l, e)); p = trail(a); q = trail(a - .05); }
  else { a = age - rise; on = step(0., a) * (1. - smoothstep(how.x * .5, how.x, a)); p = spot(max(a, 0.)); q = spot(max(a - .1 - .1 * a, 0.)); on *= mix(1., step(.45, fract(sin(floor(age * 15.) * 12.9 + how.w * 78.) * 43758.)) * 1.5, how.z * smoothstep(.5, 1.3, a)); }
  float wide = up ? .07 : how.w; p.y *= flip; q.y *= flip; /* on the water it is drawn out towards the horizon, as lights are */ if (flip < 0.) { p.x += sin(p.y * 1.7 + age * 3.) * .35; q.x += sin(q.y * 1.7 + age * 3.) * .35; }
  vec4 P = modelViewMatrix * vec4(p, 1.), Q = modelViewMatrix * vec4(q, 1.); vec2 d = P.xy - Q.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0., 1.); vec4 c = mix(Q, P, position.y); c.xy += d * (position.y * 2. - 1.) * wide + vec2(d.y, -d.x) * position.x * wide * 2.;
  if (flip < 0.) c.xyz *= .98 * cameraPosition.y / max(.1, cameraPosition.y - mix(q.y, p.y, position.y)); // seen on the water, and not under it, so what stands in front of the sea hides it
  soft = how.w > 2. ? 1. : 0.; float hot = up ? 0. : exp(-6. * max(0., age - rise)) * step(how.w, 2.); vAt = vec2(position.x * 2., position.y); vC = vec4(mix(tint, vec3(1., .97, .9), hot), on * (1. + hot)); gl_Position = on > 0. ? projectionMatrix * c : vec4(2., 2., 2., 1.); }`,
  fragment: `uniform float dim; varying vec2 vAt; varying vec4 vC; varying float soft; void main() { if (soft > .5) { gl_FragColor = vec4(vC.rgb * vC.a * dim * pow(max(0., 1. - length(vec2(vAt.x, vAt.y * 2. - 1.))), 2.2), 1.); return; } float a = exp(-5. * vAt.x * vAt.x) * smoothstep(0., .6, vAt.y) * smoothstep(1., .8, vAt.y); gl_FragColor = vec4((vC.rgb + vec3(1., .95, .85) * exp(-26. * vAt.x * vAt.x) * .35) * vC.a * a * dim, 1.);\n  #include <colorspace_fragment>\n}` };
function sky(kind) {
  const list = [], add = (way, color, life, wide, falls, twinkle) => list.push([way.multiplyScalar(BIG).toArray(), new THREE.Color(color).toArray(), [life, falls * 1.4, twinkle, wide * 1.7]]); for (let i = 0; i < 70; i++) list.push([[rnd(), 0, 0], [1, .72, .4], [-1, 0, rnd(), rnd()]]); OPENS[kind](add); { const c = new THREE.Color(...list[90][1]).lerp(new THREE.Color(1, .9, .75), .3).multiplyScalar(.3); add(V(), c, 1.7, 6, 0, 0); } // and a soft glow in the middle of it
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['way', 'tint', 'how'].forEach((k, i) => g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap((l) => l[i])), i === 2 ? 4 : 3)));
  const U = { from: { value: V() }, path: { value: V() }, turn: { value: new THREE.Vector2(0, 1) }, age: { value: 0 }, rise: { value: RISE } }, group = new THREE.Group(); group.visible = false; group.name = 'firework';
  for (const [flip, dim] of [[1, 1.25], [-.3, .4]]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, flip: { value: flip }, dim: { value: dim } }, vertexShader: SPARK.vertex, fragmentShader: SPARK.fragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); m.frustumCulled = false; m.renderOrder = flip > 0 ? 7 : 3; group.add(m); }
  return { group, U, sparks: list.length };
}

function rocket([color, trim]) { // stick, body, cap and a bit of string for a fuse
  const h = heap(); h.add(new THREE.CylinderGeometry(.0045, .0045, STICK + .14, 6).translate(.022, (STICK + .14) / 2, 0), 0xb98a58); h.add(new THREE.CylinderGeometry(.022, .022, BODY, 16, 1).translate(0, STICK + BODY / 2, 0), color); for (const y of [.012, BODY * .5, BODY - .012]) h.add(new THREE.CylinderGeometry(.0226, .0226, y === BODY * .5 ? .05 : .014, 16, 1, true).translate(0, STICK + y, 0), trim); h.add(new THREE.ConeGeometry(.03, .07, 16).translate(0, STICK + BODY + .035, 0), trim); h.add(new THREE.CylinderGeometry(.0018, .0018, .05, 5).translate(0, STICK - .02, 0), 0xe8dcc0); return h.geometry();
}
const c0 = Math.cos(TURN), s0 = Math.sin(TURN), turned = (x, z) => [CRATE[0] + x * c0 + z * s0, CRATE[1] - x * s0 + z * c0];
export const torchSpots = (place) => [-.05, .05].map((z, i) => { const [x, Z] = turned(.36, z); return { p: [x, (place.ground(...CRATE) ?? .9) + .05, Z], ry: i }; }); // in the box on the end of the crate

export const bucketSpot = (place) => { const [x, z] = turned(-.54, .1); return { p: [x, place.ground(x, z) ?? .9, z], r: .155, high: .34 }; }; // the bucket of sand, at the other end, for putting a stick out

export function rockets(place, me) {
  const { things } = me, y0 = place.ground(...CRATE) ?? .9, g = new THREE.Group(), W = .6, D = .38, H = .3; g.position.set(CRATE[0], y0, CRATE[1]); g.rotation.y = TURN; g.name = 'rockets'; place.group.add(g);
  { // the crate, with straw in it, and a box for the lighting sticks
    const h = heap(), board = (w, t, d, x, y, z, c) => h.add(new THREE.BoxGeometry(w, t, d).translate(x, y, z), c, undefined, (p) => .8 + .35 * Math.min(1, Math.max(0, p.y) / H)), WOOD = [0xa87a48, 0x9c6b3c, 0xb08452]; for (let i = 0; i < 3; i++) { const y = .05 + i * .1; for (const s of [-1, 1]) { board(W, .088, .018, 0, y, s * D / 2, WOOD[(i + (s > 0 ? 1 : 0)) % 3]); board(.018, .088, D - .02, s * (W / 2 - .01), y, 0, WOOD[(i + 2) % 3]); } } for (const s of [-1, 1]) for (const e of [-1, 1]) board(.05, H, .012, s * (W / 2 - .04), H / 2, e * (D / 2 + .014), 0x7a5030); board(W - .04, .02, D - .04, 0, .06, 0, 0x4a3524); for (let i = 0; i < 60; i++) h.add(new THREE.BoxGeometry(.12, .004, .006).rotateY(rnd() * 3).rotateZ((rnd() - .5) * .8).translate((rnd() - .5) * (W - .16), .1 + rnd() * .07, (rnd() - .5) * (D - .14)), rnd() < .5 ? 0xd8b868 : 0xc49c50);
    for (const z of [-.1, .1]) board(.12, .24, .012, W / 2 + .06, .12, z, 0x86592f); board(.012, .24, .2, W / 2 + .12, .12, 0, 0x86592f); board(.12, .01, .2, W / 2 + .06, .03, 0, 0x4a3524);
    const body = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); body.spot = V(CRATE[0], y0 + .5, CRATE[1]); g.add(body); place.tint(body);
    const [c, q] = canvas(1024, 240); q.fillStyle = '#e9d9b4'; q.fillRect(0, 0, 1024, 240); q.fillStyle = '#8f3b1c'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '400 96px "Diplomata SC"'; q.fillText('Rockets', 512, 88, 960); q.font = '400 42px "Special Elite"'; q.fillText('Stand one in the sand, then light the fuse', 512, 186, 960); const label = new THREE.Mesh(new THREE.PlaneGeometry(.46, .108), new THREE.MeshBasicMaterial({ map: settle(texture(c)) })); label.position.set(0, .15, -D / 2 - .021); label.rotation.y = Math.PI; label.spot = body.spot; const front = label.clone(); front.position.z *= -1; front.rotation.y = 0; front.spot = body.spot; g.add(label, front); place.tint(label); place.tint(front); // one side is towards the fire and the other towards the water
    shade(place, CRATE[0] + .05, CRATE[1], 1.15, .8, TURN, .6); place.solids.push([CRATE[0] - .3, CRATE[1] - .2, CRATE[0] + .34, CRATE[1] + .2]);
  }
  { // the bucket, and its sign on a stake
    const { p: [x, y, z] } = bucketSpot(place), h = heap(), b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = TURN; b.name = 'bucket'; place.group.add(b);
    h.add(new THREE.LatheGeometry([[0, .01], [.105, .01], [.112, .02], [.15, .27], [.156, .276], [.156, .286], [.146, .284], [.138, .215], [0, .215]].map(([r, q]) => new THREE.Vector2(r, q)), 30), 0xa8322a, undefined, (q) => .8 + .7 * q.y); for (const q of [.06, .24]) h.add(new THREE.TorusGeometry(.1085 + q * .155, .004, 6, 34).rotateX(Math.PI / 2).translate(0, q, 0), 0xf0e2c0); h.add(new THREE.SphereGeometry(.139, 26, 8, 0, 6.2832, 0, Math.PI / 2).scale(1, .24, 1).translate(0, .214, 0), 0xe2c08a, undefined, (q) => .9 + .14 * Math.sin(q.x * 90) * Math.sin(q.z * 80)); h.add(new THREE.TorusGeometry(.152, .005, 6, 24, Math.PI).rotateX(-1.95).translate(0, .27, 0), 0x6a5a4a);
    h.add(new THREE.CylinderGeometry(.011, .014, .74, 8).translate(0, .33, -.19), 0x86592f); h.add(new THREE.BoxGeometry(.36, .19, .014).translate(0, .62, -.176), 0x9c6b3c); const body = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); body.spot = V(x, y + .5, z); b.add(body); place.tint(body);
    const [c, q] = canvas(1024, 512); q.fillStyle = '#8f3b1c'; q.fillRect(0, 0, 1024, 512); q.strokeStyle = '#d9a441'; q.lineWidth = 10; q.strokeRect(20, 20, 984, 472); q.fillStyle = '#ffe9bd'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 150px Lato'; q.fillText('Put it out', 512, 190, 920); q.font = '400 74px Lato'; q.fillText('Dip a burning stick', 512, 335, 920); q.fillText('in the sand', 512, 420, 920); const front = new THREE.Mesh(new THREE.PlaneGeometry(.34, .17), new THREE.MeshBasicMaterial({ map: settle(texture(c)) })); front.position.set(0, .62, -.168); front.spot = body.spot; const back = front.clone(); back.position.z = -.184; back.rotation.y = Math.PI; back.spot = body.spot; b.add(front, back); place.tint(front); place.tint(back);
    shade(place, x, z, .5, .5, 0, .6); place.solids.push([x - .1, z - .1, x + .1, z + .1]);
  }
  const homes = [0, 1, 2, 3, 4, 5].map((i) => { const [x, z] = turned((i % 3 - 1) * .17, (i < 3 ? -1 : 1) * .085); return { p: [x, y0 + .07, z], ry: i }; }); let last = -9, now = 0;

  const all = homes.map(({ p, ry }, i) => {
    const o = new THREE.Group(), geo = rocket(PAINTS[i]), rows = row(geo, [{ p, ry }]); rows.spot = V(CRATE[0], y0 + .6, CRATE[1]); place.group.add(rows); place.tint(rows); o.name = 'A rocket'; o.userData.hold = STICK - .12; let made = null; const s = { i, state: '', t0: 0, sky: null, geo };
    const t = s.t = things.add(o, { place, at: p, ry, kind: 'rocket', r: .035, tall: TALL, size: V(.07, TALL, .07), shelf: {
      near: (v) => v.distanceTo(V(...p)) < .25, out(quiet) { rows.has(0, false); if (!made) { made = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); s.fuse = flame('sparks', .22); s.fuse.position.y = FUSE; s.tail = flame('flame', .16, -.5); s.tail.position.y = STICK; o.add(made, s.fuse, s.tail); } s.fuse.visible = s.tail.visible = false; made.visible = true; if (!quiet) me.say('A rocket. Stand it in the sand, and light its fuse.'); },
      back() { rows.has(0, true); s.state = ''; if (s.sky) s.sky.group.visible = false; },
    } }); Object.assign(t, { id: `rocket-${i}`, stays: true, keep: 900, click() { // on a screen: one click stands it in the sand, and the next lights it
      if (t.out) { light(s, true); return; } const [x, z] = SPOTS.find(([a, b]) => all.every((q) => !q.t.out || Math.hypot(q.t.g.position.x - a, q.t.g.position.z - b) > .3)) || SPOTS[i]; me.plant(t, [x, place.def.under(x, z, 99), z, i]); me.say('It stands in the sand. Click it to light the fuse.'); } });
    s.hide = () => { made.visible = s.tail.visible = s.fuse.visible = false; }; s.fusePoint = (v) => o.localToWorld(v.set(0, FUSE, 0)); return s;
  });
  const SPOTS = [0, 1, 2, 3, 4, 5].map((i) => [-5.0 + (i % 3) * .75, 15.5 + (i > 2 ? .7 : 0) + (i % 3 === 1 ? .15 : 0)]);

  const stands = (s) => s.t.out && !s.t.loose && !things.held(s.t) && s.t.to === null && s.t.place === place;
  function light(s, own) { if (s.state || !s.t.out) return false; things.loosen(s.t); s.state = 'fuse'; const due = Math.max(now + WAIT, last + APART - RISE); last = due + RISE; s.t0 = due; s.fuse.visible = true; fizz(due - now, me.near(s.t.g.position)); if (own) { me.send({ do: 'light', id: s.t.id, at: s.t.g.position.toArray().map((v) => Math.round(v * 1e3) / 1e3) }); me.say('The fuse is lit. Stand back, and look up.'); } return true; }
  function launch(s) { // out over the water, straight away from the middle of the island
    s.state = 'up'; s.sky ||= sky(s.i); if (!s.sky.group.parent) place.group.add(s.sky.group); const { U, group } = s.sky, p = s.t.g.position, a = Math.atan2(p.x, p.z) + (s.i % 3 - 1) * .13; U.from.value.copy(p).setY(p.y + STICK); U.path.value.set(Math.sin(a) * OUT, HIGH + (s.i * 5 % 4) * .9, Math.cos(a) * OUT); const back = Math.atan2(-(U.from.value.x + U.path.value.x) - 4, 6 - U.from.value.z - U.path.value.z); U.turn.value.set(Math.sin(back), Math.cos(back)); U.age.value = 0; group.visible = true; s.fuse.visible = false; s.tail.visible = true; s.base = p.clone(); climb(RISE, me.near(p)); }
  const at = V(), dir = V(), UP = V(0, 1, 0);
  return { all, find: (id) => all.find((s) => s.t.id === id), light, stands, SPOTS,
    next: () => all.filter(stands).sort((a, b) => a.t.idle < b.t.idle ? 1 : -1)[0],
    tick(dt, time, flames) { // flames: the ends of whatever burns
      now = time; for (const s of all) {
        if (!s.state) { if (flames.length && stands(s)) { s.fusePoint(at); if (flames.some((f) => f.distanceTo(at) < REACH)) light(s, true); } continue; }
        const age = time - s.t0; if (s.state === 'fuse' && age >= 0) launch(s); if (s.state !== 'up') continue; const { U, group } = s.sky; U.age.value = age;
        if (age < RISE) { const u = Math.max(0, age / RISE), { x, y, z } = U.path.value; s.t.g.position.set(s.base.x + x * u, s.base.y + y * (1 - (1 - u) ** 2), s.base.z + z * u); dir.set(x, 2 * y * (1 - u) + 4, z).normalize(); s.t.g.quaternion.setFromUnitVectors(UP, dir); }
        else if (!s.done) { s.done = true; s.hide(); const d = at.copy(U.from.value).add(U.path.value).distanceTo(me.head()); boom(d / 343, Math.min(1, 26 / d), s.i === 4 ? 26 : s.i === 0 ? 8 : 0); }
        if (age > RISE + LASTS) { group.visible = false; s.done = false; things.goHome(s.t, true); }
      }
    },
    heard(m) { const s = all.find((q) => q.t.id === m.id); if (!s || s.state) return; if (!s.t.out || s.t.g.position.distanceTo(at.fromArray(m.at)) > .05) { things.loosen(s.t); s.t.g.position.fromArray(m.at); } light(s, false); },
    get busy() { return all.some((s) => s.state); },
    leave() { for (const s of all) if (s.t.loose) { s.done = false; things.goHome(s.t, true); } },
  };
}
