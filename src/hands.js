import * as THREE from 'three';
import { pair, GRIP } from './friend.js';

// Your own two hands, in a headset: the same ones a friend sees on you. They sit where the controllers are, or your bare hands, and close around what you pick up.
const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0);
const CURL = V(0, .012, .058); // the middle of the closed fingers, in the hand's own shape. HOLD in scripts/crew/people.js curls round it, 42 mm out, along x
const LAX = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), .44); // an empty hand on a controller, bent back a little at the wrist, so the sleeve comes from your side and not from above
const EASY = Math.PI / 4; // a controller points forward with your fist leaning this far ahead. Leaning ahead, a glass stays upright that far. Leaning back, as when you drink, it goes with you
// How a thing sits in each hand, right then left: it stands up along the thumb. A cup's handle is out past the fingertips; an otter looks at you.
const basis = (x, y) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, V().crossVectors(x, y)));
const CUP = [1, -1].map((s) => basis(V(0, -.31, .951), V(s, 0, 0))), OTTER = [1, -1].map((s) => basis(V(0, 0, -s), V(s, 0, 0)));

export function myHands() {
  const wrists = [0, 1].map((i) => { const turn = new THREE.Group(), seat = new THREE.Group(); GRIP[i].decompose(seat.position, seat.quaternion, seat.scale); turn.add(seat); return { turn, seat, of: null }; }); // turn: keeps what you carry upright. seat: the hand itself
  let look = '', kit = null; const a = V(), b = V(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), none = new THREE.Quaternion(), color = new THREE.Color(1, 1, 1), wristOf = (c) => wrists.find((w) => w.of?.c === c && w.of.fist.visible);
  // The turn that stands a leaning hand up straight, or as far as EASY goes. b: where the fingers point; above level, you are tipping it back.
  const upright = (w) => { w.of.fist.getWorldQuaternion(q); a.set(0, 0, -1).applyQuaternion(q); const lean = a.angleTo(UP), ease = EASY * (1 - THREE.MathUtils.smoothstep(b.set(0, -1, 0).applyQuaternion(q).y, 0, .3)); if (lean < 1e-3) return p.identity(); p.setFromUnitVectors(a, UP); if (lean > ease) p.slerp(none, 1 - ease / lean); return p.premultiply(q.clone().invert()).multiply(q); };
  const lined = (w, along) => { w.of.fist.getWorldQuaternion(q).invert(); return p.setFromUnitVectors(a.set(wrists.indexOf(w) ? -1 : 1, 0, 0).applyQuaternion(w.seat.quaternion), b.copy(along).applyQuaternion(q)); };
  return {
    wrists, get look() { return look; },
    async wear(who) { if (who === look) return; look = who; const next = await pair(who); if (look !== who) { next.dispose(); return; } kit?.dispose(); kit = next; kit.mat.color.copy(color); kit.hands.forEach((h, i) => { for (const m of h.children) m.visible = false; wrists[i].seat.add(h); }); },
    join(h) { const w = wrists[h.src.handedness === 'left' ? 1 : 0]; for (const o of wrists) if (o.of === h && o !== w) o.of = null; w.of = h; h.fist.add(w.turn); }, // which of the headset's two is the left one can change
    pose(h, { shut, shown, full, tone, along }, dt) { // along: which way a stick in this hand points, thumb first
      const w = wrists.find((o) => o.of === h); if (!w) return; if (h.fist.visible) w.turn.quaternion.slerp(along ? lined(w, along) : full ? upright(w) : h.src?.hand ? none : LAX, 1 - Math.exp(-dt * 16));
      if (!kit) return; color.lerp(tone, Math.min(1, dt * 3)); kit.mat.color.copy(color); for (const m of kit.hands[wrists.indexOf(w)].children) m.visible = shown && m.name === (shut ? 'hold' : 'open');
    },
    hide() { for (const h of kit?.hands || []) for (const m of h.children) m.visible = false; }, // for a moment, while the room's reflections are taken
    palm(c, v) { const w = wristOf(c); if (!w) return false; w.seat.updateWorldMatrix(true, false); w.seat.localToWorld(v.copy(CURL)); return true; },
    take(c, t) {
      const w = wristOf(c); if (!w) return false; const i = wrists.indexOf(w), cup = t.kind === 'drink'; w.turn.quaternion.copy(upright(w)); w.seat.add(t.g);
      t.g.quaternion.copy((cup ? CUP : OTTER)[i]); t.g.position.copy(CURL).addScaledVector(a.set(i ? -1 : 1, 0, 0), -(t.g.userData.hold ?? t.tall * .3)); if (!cup) t.g.position.z += Math.max(0, t.r - .045); return true;
    },
  };
}
