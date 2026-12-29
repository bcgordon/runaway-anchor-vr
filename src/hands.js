import * as THREE from 'three';
import { pair, GRIP } from './friend.js';
import { gamepad } from './gamepad.js'; import { wristwatch } from './watch.js';

// Your own two hands, in a headset: the same ones a friend sees on you. They sit where the controllers are, or your bare hands, and close around what you pick up.
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0);
const CURL = V(0, .012, .058); // the middle of the closed fingers, in the hand's own shape. HOLD in scripts/crew/people.js curls round it, 42 mm out, along x
const LAX = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), .44); // an empty hand on a controller, bent back a little at the wrist, so the sleeve comes from your side and not from above
const EASY = Math.PI / 4; // a controller points forward with your fist leaning this far ahead. Leaning ahead, a glass stays upright that far. Leaning back, as when you drink, it goes with you
// How a thing sits in each hand, right then left: it stands up along the thumb. A cup's handle is out past the fingertips; an otter looks at you, and so does the label of a bottle, held by its neck.
const basis = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)));
const AHEAD = [1, -1].map((s) => basis(V(0, 0, -s), V(s, 1, 0).normalize())); // a stick points where the controller does, with your thumb along it
const CUP = [1, -1].map((s) => basis(V(0, -.31, .951), V(s, 0, 0))), OTTER = [1, -1].map((s) => basis(V(0, 0, -s), V(s, 0, 0)));

// The game controller both hands hold while a game is on in the den. Nothing on it follows the real one. It is only there to be seen, and sits in your lap, or between your hands when the headset can see that both are up.
const LAP = { down: .34, out: .37 }, APART = .5, TILT = .62; // LAP: from your eyes, high enough to be seen while you look at the TV. APART: hands further from each other than this are not on one controller. TILT: how much its face turns up to your eyes
const TIPS = [[.041, .087], [.013, .098], [-.016, .094]].map(([x, y]) => [1, -1].map((s) => V(s * x, y, .007))); // the ends of the first three fingers of an open hand, right then left
const FINGER = [1, -1].map((s) => V(s * .031, .1, .003)), DOWN = V(0, -1, 0); // the end of a finger that points; and the way it points, in the grip's own measures
const flat = (v) => { v.y = 0; return v.normalize(); };

// Puts a thing in a hand, right (0) or left (1): in yours, and in a friend's (src/round.js), where it sits just the same.
export function grip(g, i, { kind, r, tall }) { if (kind === 'stick') { g.quaternion.copy(AHEAD[i]); g.position.copy(CURL).addScaledVector(V(0, 1, 0).applyQuaternion(AHEAD[i]), -g.userData.hold); return; } g.quaternion.copy((kind === 'drink' ? CUP : OTTER)[i]); g.position.copy(CURL); g.position.x -= (i ? -1 : 1) * (g.userData.hold ?? tall * .3); if (kind === 'keepsake') g.position.z += Math.max(0, r - .045); }

export function myHands() {
  const wrists = [0, 1].map((i) => { const turn = new THREE.Group(), seat = new THREE.Group(); GRIP[i].decompose(seat.position, seat.quaternion, seat.scale); turn.add(seat); return { turn, seat, of: null }; }); // turn: keeps what you carry upright. seat: the hand itself
  const watch = wristwatch(), arm = new THREE.Group(), extras = []; GRIP[1].decompose(arm.position, arm.quaternion, arm.scale); arm.add(watch.g); wrists[1].turn.add(arm); // the watch, on the left one. It goes wherever that hand goes, and stays when you change how you look
  let look = '', kit = null; const a = V(), b = V(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), none = new THREE.Quaternion(), color = new THREE.Color(1, 1, 1), wristOf = (c) => wrists.find((w) => w.of?.c === c && w.of.fist.visible);
  // The turn that stands a leaning hand up straight, or as far as EASY goes. b: where the fingers point; above level, you are tipping it back.
  const upright = (w) => { w.of.fist.getWorldQuaternion(q); a.set(0, 0, -1).applyQuaternion(q); const lean = a.angleTo(UP), ease = EASY * (1 - THREE.MathUtils.smoothstep(b.set(0, -1, 0).applyQuaternion(q).y, 0, .3)); if (lean < 1e-3) return p.identity(); p.setFromUnitVectors(a, UP); if (lean > ease) p.slerp(none, 1 - ease / lean); return p.premultiply(q.clone().invert()).multiply(q); };
  const ahead = (w) => p.setFromUnitVectors(DOWN, a.copy(w.of.way).applyQuaternion(q.copy(w.of.fist.quaternion).invert()));
  const held = new THREE.Group(), shell = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true })), to = V(), x = V(), y = V(), z = V(), way = V(), mid = V(), m = new THREE.Matrix4(); let pace = 0, body = null; held.name = 'game controller'; held.visible = false; shell.frustumCulled = false; held.add(shell);
  function playing(on, { rig, camera, high, tone, seen }, dt) { // every frame. high: your eyes above the floor. seen: the hands the headset can see. All of it in rig's own measures, so nothing shakes when you move about
    if (!on || !kit) { held.visible = false; return false; } if (held.parent !== rig) { shell.geometry = gamepad(); rig.add(held); } for (const p of kit.pads) if (p.parent !== held) { p.frustumCulled = false; held.add(p); }
    const fresh = !held.visible, eyes = camera.position; way.set(0, 0, -1).applyQuaternion(camera.quaternion); if (Math.hypot(way.x, way.z) < .3) way.set(0, way.y > 0 ? -1 : 1, 0).applyQuaternion(camera.quaternion); flat(way); // looking straight up or down, the top of your head says which way you face
    if (fresh || !body) body = way.clone(); else { const off = body.angleTo(way); if (off > .5) flat(body.lerp(way, Math.min(1, dt * 2.5 * (off - .5)))); } // your lap turns only when you look well to the side
    const [r, l] = wrists.map((w) => (w.of && seen(w.of) ? w.of.fist.position : null)), both = r && l && r.distanceTo(l) < APART && mid.copy(r).add(l).multiplyScalar(.5).distanceTo(eyes) < .85 && mid.y < eyes.y - .08 && a.copy(mid).sub(eyes).dot(way) > .05;
    x.crossVectors(body, UP); if (both) { to.copy(mid); if (a.copy(r).sub(l).normalize().dot(x) > .4) x.copy(a).setY(a.y * .6).normalize(); to.addScaledVector(body, .025).setY(Math.max(to.y, eyes.y - .42)); } else to.copy(eyes).addScaledVector(body, LAP.out).setY(eyes.y - Math.min(LAP.down, Math.max(.16, high - .5)));
    y.copy(eyes).sub(to).normalize().multiplyScalar(TILT).addScaledVector(UP, 1 - TILT); y.addScaledVector(x, -y.dot(x)).normalize(); z.crossVectors(x, y); q.setFromRotationMatrix(m.makeBasis(x, y, z));
    pace += ((both ? 14 : 5) - pace) * Math.min(1, dt * 3); const k = fresh ? 1 : 1 - Math.exp(-dt * pace); held.position.lerp(to, k); held.quaternion.slerp(q, k); color.lerp(tone, fresh ? 1 : Math.min(1, dt * 3)); kit.mat.color.copy(color); shell.material.color.copy(color); held.visible = true; return true;
  }
  return {
    held, playing,
    watch, extras, // extras: what else goes when your hands do, in hide()
    wrists, get look() { return look; },
    async wear(who) { if (who === look) return; look = who; const next = await pair(who); if (look !== who) { next.dispose(); return; } kit?.dispose(); kit = next; kit.mat.color.copy(color); kit.hands.forEach((h, i) => { for (const m of h.children) m.visible = false; wrists[i].seat.add(h); }); },
    join(h) { const w = wrists[h.src.handedness === 'left' ? 1 : 0]; for (const o of wrists) if (o.of === h && o !== w) o.of = null; w.of = h; h.fist.add(w.turn); }, // which of the headset's two is the left one can change
    pose(h, { how, shown, full, tone }, dt) { // how: which of POSES (src/signs.js). A finger that points does so along h.way, whatever your wrist is doing on the controller. full: something in it is kept upright, or, if `free`, it goes the way the hand does
      const w = wrists.find((o) => o.of === h); if (!w) return; if (h.fist.visible) w.turn.quaternion.slerp(full === 'free' ? none : full ? upright(w) : how === 'point' ? ahead(w) : h.src?.hand ? none : LAX, 1 - Math.exp(-dt * 16));
      if (!kit) return; color.lerp(tone, Math.min(1, dt * 3)); kit.mat.color.copy(color); for (const m of kit.hands[wrists.indexOf(w)].children) m.visible = shown && m.name === how; w.how = how; if (w === wrists[1]) { watch.g.visible = shown; if (shown) { watch.light(color); watch.tell(); } }
    },
    hide() { held.visible = watch.g.visible = false; for (const g of extras) g.visible = false; for (const h of kit?.hands || []) for (const m of h.children) m.visible = false; }, // for a moment, while the room's reflections are taken
    turned: (c) => wristOf(c)?.turn || null, // that hand, kept as upright as what is in it
    // where the fingertips of a hand are, for poking at things. Nothing for one you don't see, or that is not there
    tips(h) { const i = wrists.findIndex((w) => w.of === h), w = wrists[i]; if (!w || !h.fist.visible || !kit) return []; w.seat.updateWorldMatrix(true, false); return (w.how === 'point' ? [FINGER] : TIPS).map((t) => w.seat.localToWorld(t[i].clone())); },
    palm(c, v) { const w = wristOf(c); if (!w) return false; w.seat.updateWorldMatrix(true, false); w.seat.localToWorld(v.copy(CURL)); return true; },
    take(c, t) {
      const w = wristOf(c); if (!w) return false; w.turn.quaternion.copy(t.kind === 'stick' ? none : upright(w)); w.seat.add(t.g); grip(t.g, wrists.indexOf(w), t); return true;
    },
  };
}
