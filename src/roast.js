import * as THREE from 'three';
import { heap } from './cheer.js';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { flame, row, shade, lerpColor } from './flame.js';
import { ignite, puff, munch } from './funsounds.js';

// Marshmallows at the campfire: four sticks in a pot on a stump, with a tin beside it. Hold one near the fire and it turns gold; hold it in the flames and it is quicker, and then it burns. Shake it, or blow on it by holding it close to you, and the flame goes out.
// Bring it to your mouth and it is eaten, and a friend's mouth will do as well. Touch the tin with a bare stick, or put the stick back in the pot, and there is a new one.
// The two lighting sticks, which stand by the rockets (src/rockets.js), are the same thing with something else on the end. They catch in the fire, and from each other. Anything that burns goes out when it is shaken or blown on, or when its end touches the sand, the water, or the sand in the bucket beside the rockets.
// None of it is baked. How it is picked up and put back is in src/carry.js, and what a friend is told is in src/pastimes.js.
const STUMP = [-5.6, 11.1], HIGH = .4, POT = [-.1, 0], TIN = [.13, .05], LONG = .78, HOLD = .1;
const TOAST = 7, IN = .45, SCORCH = 1, CHAR = 1.6, BURNS = 9, TORCH = 120; // TOAST: seconds in the flames from white to catching fire. IN: how much of the fire's heat counts as being in the flames. The rest: how far along it is when it catches and when it is only charcoal, how many seconds that takes, and how long a lighting stick burns
const EAT = .15, BLOW = .34, SHAKE = 2.4;
const LOOKS = [[0, '#fff6e8'], [.28, '#fae6c2'], [.55, '#e0a95e'], [.8, '#aa6630'], [1, '#5c3419'], [1.25, '#271811'], [CHAR, '#15100d']].map(([k, c]) => [k, new THREE.Color(c)]);
const SAYS = [[.25, 'Barely warm. Sweet, though.'], [.5, 'Lightly toasted.'], [.86, 'Golden all round. Perfect.'], [1.05, 'Dark, and gooey inside.'], [9, 'Mostly charcoal. Still counts.']];
const V = (...a) => new THREE.Vector3(...a), M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

const puffy = () => { const g = new THREE.LatheGeometry([[0, -.021], [.014, -.021], [.0205, -.0165], [.0228, -.006], [.0228, .006], [.0205, .0165], [.014, .021], [0, .021]].map(([r, y]) => new THREE.Vector2(r, y)), 18); g.translate(0, LONG + .004, 0); return g; };
const stick = (tip) => { const h = heap(); h.add(new THREE.CylinderGeometry(.0042, .0068, LONG, 8, 1).translate(0, LONG / 2, 0), 0xa87a4c); h.add(new THREE.CylinderGeometry(.0074, .0078, .13, 8, 1).translate(0, .075, 0), 0x6b4427); if (tip === 'torch') { h.add(new THREE.CylinderGeometry(.017, .012, .1, 10, 3).translate(0, LONG - .01, 0), 0x4a3524, undefined, (p) => .8 + .4 * Math.sin(p.y * 190)); h.add(new THREE.SphereGeometry(.017, 10, 6).translate(0, LONG + .04, 0), 0x2c1f17); } if (tip === 'mallow') h.add(puffy(), 0xfff6e8, undefined, () => 1.15); return h.geometry(); };

// torches: where the lighting sticks stand, in the island's own measures. bucket: { p, r, high }, the one with sand in it
export function roast(place, me, torches, bucket) {
  const { things } = me, y0 = place.ground(...STUMP) ?? 1.1, [sx, sz] = STUMP, fire = V(...place.def.fire), g = new THREE.Group(); g.position.set(sx, y0, sz); place.group.add(g); g.name = 'marshmallows';
  { // the stump, the pot and the tin
    const h = heap(), wave = (geo) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 + .05 * Math.sin(a * 5 + 1) + .03 * Math.sin(a * 11); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
    h.add(wave(new THREE.CylinderGeometry(.23, .29, HIGH + .06, 28, 4, true)).translate(0, HIGH / 2 - .03, 0), 0x77583c, undefined, (p) => .85 + .3 * Math.abs(Math.sin(Math.atan2(p.x, p.z) * 13)) * (.6 + p.y)); h.add(wave(new THREE.CylinderGeometry(.23, .23, .01, 28, 1)).translate(0, HIGH - .005, 0), 0xd2a873, undefined, (p) => .82 + .18 * Math.sin(Math.hypot(p.x, p.z) * 150));
    const pot = [[0, 0], [.05, 0], [.058, .02], [.062, .11], [.066, .12], [.058, .12], [.054, .02], [0, .02]].map(([r, y]) => new THREE.Vector2(r, y)); h.add(new THREE.LatheGeometry(pot, 24).translate(POT[0], HIGH, POT[1]), 0x2f6a72); h.add(new THREE.TorusGeometry(.0635, .0035, 6, 30).rotateX(Math.PI / 2).translate(POT[0], HIGH + .118, POT[1]), 0xf0e2c0);
    const [tx, tz] = TIN; h.add(new THREE.CylinderGeometry(.068, .068, .1, 28, 1, true).translate(tx, HIGH + .05, tz), 0xf0e2c0); h.add(new THREE.CylinderGeometry(.064, .064, .004, 24).translate(tx, HIGH + .062, tz), 0xe8dcc4); for (const y of [.004, .098]) h.add(new THREE.TorusGeometry(.068, .003, 6, 30).rotateX(Math.PI / 2).translate(tx, HIGH + y, tz), 0xc99a45); for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i < 6 ? .04 : 0; h.add(puffy().translate(0, -LONG, 0).rotateX(i % 2 ? .5 : 1.3).rotateY(a), 0xfff6e8, M4(tx + Math.sin(a) * r, HIGH + .083 + (i === 6 ? .018 : 0), tz + Math.cos(a) * r), () => 1.12); }
    const body = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); body.spot = V(sx, y0 + .6, sz); g.add(body); place.tint(body);
    const [c, q] = canvas(1024, 256); q.fillStyle = '#8f3b1c'; q.fillRect(0, 0, 1024, 256); q.strokeStyle = '#d9a441'; q.lineWidth = 8; q.strokeRect(14, 14, 996, 228); q.fillStyle = '#ffe9bd'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '400 88px "Diplomata SC"'; for (const x of [256, 768]) q.fillText('Mallows', x, 134, 440); const label = new THREE.Mesh(new THREE.CylinderGeometry(.0688, .0688, .062, 32, 1, true), new THREE.MeshBasicMaterial({ map: settle(texture(c)) })); label.position.set(tx, HIGH + .05, tz); label.spot = body.spot; g.add(label); place.tint(label);
    shade(place, sx, sz, .95, .95, 0, .6); place.solids.push([sx - .15, sz - .15, sx + .15, sz + .15]);
  }
  const pot = V(sx + POT[0], y0 + HIGH + .02, sz + POT[1]), tin = V(sx + TIN[0], y0 + HIGH + .08, sz + TIN[1]), homes = [0, 1, 2, 3].map((i) => ({ p: [pot.x + Math.sin(i * 1.57 + .5) * .036, pot.y, pot.z + Math.cos(i * 1.57 + .5) * .036], ry: i * 1.57 }));
  const rows = { stick: row(stick('mallow'), homes), torch: row(stick('torch'), torches) }; rows.stick.spot = V(pot.x, pot.y + .6, pot.z); rows.torch.spot = V(torches[0].p[0], torches[0].p[1] + .6, torches[0].p[2]); for (const m of Object.values(rows)) { place.group.add(m); place.tint(m); }
  const bare = stick(), wrapped = stick('torch'), tipAt = V(), hand = V(), sticks = [], a = V();

  // One stick. k: how toasted it is. burning, eaten: what they say
  const make = (kind, i, { p, ry }) => {
    const o = new THREE.Group(), torch = kind === 'torch'; o.name = torch ? 'A lighting stick' : 'A marshmallow on a stick'; o.userData.hold = HOLD; let made = null, told = '';
    const s = { kind, i, k: 0, burning: false, eaten: false, calm: 0, lit: 0, speed: 0, was: null, next: 0, get out() { return s.t.out; }, get mine() { return s.t.far === null && things.held(s.t); },
      tip: (v) => o.localToWorld(v.set(0, LONG + (torch ? .03 : .005), 0)),
      drift(dt) { if (!made?.smoke.visible) return; const { smoke } = made, k = (s.smoke += dt) / 1.6, { size, fade } = smoke.material.uniforms; smoke.visible = k < 1; smoke.position.y = LONG; size.value.set(.09 + .2 * k, .09 + .26 * k, .3 + 1.1 * k); fade.value = Math.min(1, k * 8) * (1 - k); }, // what is left when it goes out
      paint() { if (!made || torch) return; const { mallow } = made, P = mallow.geometry.attributes.position, C = mallow.geometry.attributes.color, N = mallow.geometry.attributes.normal; mallow.visible = !s.eaten; for (let j = 0; j < P.count; j++) { const x = P.getX(j) * 95, y = (P.getY(j) - LONG) * 95, z = P.getZ(j) * 95, spots = .5 * Math.sin(x * 1.9 + i) * Math.cos(z * 2.3) + .5 * Math.sin(y * 2.1 + x + i * 2), c = lerpColor(LOOKS, Math.max(0, s.k * (1 + .16 * spots))), l = .82 + .2 * N.getY(j) + .1 * N.getX(j); C.setXYZ(j, c.r * l, c.g * l, c.b * l); } C.needsUpdate = true; const f = 1 + .22 * Math.min(1, s.k) - .3 * Math.max(0, s.k - 1); mallow.scale.set(f, 1, f); },
      set({ k = s.k, burning = s.burning, eaten = s.eaten }) { const fresh = burning && !s.burning; s.k = k; s.eaten = eaten; s.burning = burning; if (made) { if (made.fire.visible && !burning && s.out) { made.smoke.visible = true; s.smoke = 0; puff(me.near(s.tip(a))); } made.fire.visible = burning; } if (fresh) { s.lit = 0; ignite(me.near(s.tip(a))); } s.paint(); },
      state: () => ({ id: s.t.id, k: Math.round(s.k * 100) / 100, s: s.burning ? 1 : s.eaten ? 2 : 0 }),
      tell(now = false) { const m = s.state(), line = `${m.id}${m.s}${torch ? '' : Math.round(m.k * 20)}`; if (line === told && !now) return; if (now || line.slice(0, 9) !== told.slice(0, 9) || performance.now() > s.next) { told = line; s.next = performance.now() + 300; me.send({ do: 'stick', ...m }); } },
    };
    s.t = things.add(o, { place, at: p, ry, kind: 'stick', r: .03, tall: LONG + .03, size: V(.05, LONG, .05), shelf: {
      near: (v) => v.distanceTo(a.set(...p)) < .4,
      out(quiet) { rows[kind].has(i, false); if (!made) { made = { shaft: new THREE.Mesh(torch ? wrapped : bare, new THREE.MeshBasicMaterial({ vertexColors: true })), fire: flame('flame', torch ? .16 : .12, torch ? .26 : .19), smoke: flame('smoke', .2) }; made.fire.position.y = LONG + (torch ? .04 : .01); o.add(made.shaft, made.fire, made.smoke); if (!torch) { const q = puffy(); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3), 3)); made.mallow = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true })); o.add(made.mallow); } } s.set({ k: 0, burning: false, eaten: false }); if (!quiet) me.say(torch ? 'A lighting stick. Hold the end in the campfire until it catches, then touch it to a rocket’s fuse.' : 'A marshmallow. Hold it by the fire, and turn it into gold. Then bring it to your mouth.'); },
      back() { rows[kind].has(i, true); if (made) made.fire.visible = made.smoke.visible = false; s.set({ k: 0, burning: false, eaten: false }); s.was = null; told = ''; },
    } }); Object.assign(s.t, { id: `${kind}-${i}`, stays: true, keep: 40, click: () => s.click() });
    // On a screen there is no hand, so it leans over the fire by itself, and another click eats it. A lighting stick lights the rocket that has stood the longest
    s.click = () => { if (torch) { me.lightNext(); return; } if (s.t.loose) { me.say(bite(s, false)); me.send({ do: 'eat', id: s.t.id }); munch(); things.goHome(s.t, true); return; } s.prop(); me.send({ do: 'prop', id: s.t.id }); me.say('It leans over the fire by itself. Click it when it is the way you like it.'); };
    s.prop = () => { things.loosen(s.t); const b = .1 + i * .42, foot = V(fire.x + Math.sin(b) * .98, 0, fire.z + Math.cos(b) * .98); foot.y = place.def.under(foot.x, foot.z, 99) - .03; const top = V(fire.x + Math.sin(b) * .5, foot.y + .62, fire.z + Math.cos(b) * .5); o.position.copy(foot); o.quaternion.setFromUnitVectors(V(0, 1, 0), top.sub(foot).normalize()); place.hits.push(s.t.grab); s.t.leans = s.propped = true; };
    sticks.push(s); return s;
  };
  homes.forEach((h, i) => make('stick', i, h)); torches.forEach((h, i) => make('torch', i, h));

  // How much of the fire's heat reaches a place: 1 in the flames, less beside and over them, but enough to toast one from a seat on the logs
  const heat = (p) => { const r = Math.hypot(p.x - fire.x, p.z - fire.z), h = p.y - fire.y; if (h < -.1 || h > 2) return 0; const wide = .4 - .2 * Math.max(0, h) / 1.3, over = Math.max(0, h - 1.2) / .8; return Math.max(0, 1 - Math.max(0, r - wide) / .8) ** 1.3 * (1 - over) * (r < wide && h < 1.25 ? 1 : .75); };
  const doused = (p) => (Math.hypot(p.x - bucket.p[0], p.z - bucket.p[2]) < bucket.r && p.y > bucket.p[1] && p.y < bucket.p[1] + bucket.high) || p.y < Math.max(0, place.def.under(p.x, p.z, p.y + .3)) + .03; // its end is in the bucket, on the ground or in the water
  const bite = (s) => SAYS.find(([k]) => s.k < k)[1];
  function eat(s) { me.say(bite(s)); munch(); s.set({ eaten: true, burning: false }); s.tell(true); me.pulse(s.t, .25, 60); }

  return { sticks, heat, tin, fire, LONG,
    flames: () => sticks.filter((s) => s.burning && s.out).map((s) => s.tip(V())), // what can light a rocket
    find: (id) => sticks.find((s) => s.t.id === id),
    tick(dt, { mouth, theirs }) { // mouth: where yours is, and theirs, those of the friends who are here
      for (const s of sticks) {
        if (!s.out) continue; s.drift(dt); s.tip(tipAt); const torch = s.kind === 'torch', yours = s.mine || (s.t.loose ? s.propped : !s.t.theirs && s.t.far === null), h = heat(tipAt);
        if (s.was) s.speed += (Math.min(9, tipAt.distanceTo(s.was) / Math.max(dt, .004)) - s.speed) * Math.min(1, dt * 12); s.was = (s.was || V()).copy(tipAt); if (!s.t.loose) s.propped = false;
        if (s.burning) s.lit += dt; if (!torch && s.burning) { s.k = Math.min(CHAR, s.k + dt * (CHAR - SCORCH) / BURNS); s.shown = (s.shown || 0) + dt; } else if (!torch && !s.eaten && h) { s.k = Math.min(h > IN ? SCORCH : SCORCH * .97, s.k + dt * h / TOAST); s.shown = (s.shown || 0) + dt; } if (s.shown > .12) { s.shown = 0; s.paint(); }
        if (!yours) continue; // what happens to theirs, they say
        if (!s.eaten && !s.burning && ((torch && (s.warm = h > IN ? (s.warm || 0) + dt : 0) > .5) || (!torch && s.k >= SCORCH && h > IN) || (torch && sticks.some((o) => o !== s && o.burning && o.out && o.tip(a).distanceTo(tipAt) < .06)))) { s.set({ burning: true }); s.tell(true); me.pulse(s.t, .5, 90); me.say(torch ? 'It has caught. Touch it to the fuse of a rocket that stands in the sand. To put it out, shake it, blow on it, or dip it in the bucket of sand.' : 'It’s on fire! Shake it, or bring it close and blow.'); }
        if (s.burning) {
          const near = s.mine && tipAt.distanceTo(mouth) < BLOW, sand = (s.mine || !s.t.loose) && doused(tipAt); s.calm = near || (s.mine && s.speed > SHAKE) ? s.calm + dt : Math.max(0, s.calm - dt); // it takes a good shake, or half a second of blowing
          if (sand || ((s.calm > .45 || (torch ? s.lit > TORCH : s.k >= CHAR)) && h < IN)) { s.set({ burning: false }); s.calm = s.warm = 0; s.tell(true); me.pulse(s.t, .4, 60); if (torch && s.mine) me.say('It’s out.'); }
        } else if (!torch && s.mine && !s.eaten && s.k > .02) { if (tipAt.distanceTo(mouth) < EAT || theirs.some((q) => tipAt.distanceTo(q) < EAT + .04)) eat(s); }
        else if (!torch && s.mine && s.eaten && tipAt.distanceTo(tin) < .13) { s.set({ k: 0, eaten: false }); s.tell(true); me.pulse(s.t, .3, 40); }
        s.tell();
      }
    },
    heard(m) { const s = sticks.find((q) => q.t.id === m.id); if (!s) return; if (m.do === 'prop') { if (s.kind === 'stick' && !things.held(s.t) && !s.t.loose) { s.prop(); s.propped = false; } return; } if (m.do === 'eat') { if (s.t.loose) { munch(); things.goHome(s.t, true); } return; } if (!s.out || s.mine) return; if (m.s === 2 && !s.eaten) munch(); s.set({ k: Math.min(CHAR, Math.max(0, m.k)), burning: m.s === 1, eaten: m.s === 2 }); },
    greet() { for (const s of sticks) if (s.out && !s.t.theirs) { if (s.propped) me.send({ do: 'prop', id: s.t.id }); s.tell(true); } }, // somebody has just come: how things stand
    leave() { for (const s of sticks) if (s.t.loose) things.goHome(s.t, true); },
  };
}
