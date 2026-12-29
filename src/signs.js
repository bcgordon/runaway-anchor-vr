import * as THREE from 'three';

// The signs a hand can make: a point, a thumbs up, and a hang loose. They are only to be seen, by you and by a friend, and press nothing.
// A controller feels where your fingers rest. Close your hand on the grip: a finger lifted off the trigger points; leave that one and lift your thumb instead, and it is a thumbs up; rock that from side to side, and it is a hang loose until you let go. Nothing on a controller feels the little finger, hence the rocking. Bare hands just do it.
export const POSES = ['open', 'hold', 'point', 'up', 'loose']; // the shapes of a hand, in the order of the figure a friend is sent. Every version of the app draws a figure it doesn't know as a closed hand
const HELD = 90, SWING = .22, SWINGS = 3, WITHIN = 1500, BRUSH = 250, FRESH = 400; // HELD: how long a sign is made, in ms, before it counts, so that a hand that is only closing doesn't point on its way. SWING: how far each rock goes, in radians; SWINGS: how many of them, there and back counted apart, WITHIN how many ms. BRUSH: how long a thumb may touch something in between, in ms. FRESH: how long after pointing a pull of the trigger still means what it was pointing at
const LONG = 1.6, SHORT = 1.4, LITTLE = 1.5, OUT = .72; // of a bare hand: how far a fingertip is from the wrist, next to where that finger starts, for it to be straight, or bent; the same for the little finger; and how far the tip of the thumb is from the first knuckle, next to the length of the palm, for it to stick out
const V = () => new THREE.Vector3(), AHEAD = new THREE.Vector3(0, 0, -1);

export function felt(buttons) { // what a controller feels
  if (!buttons?.[1]?.pressed) return null; const on = (i) => !!buttons[i] && (buttons[i].touched || buttons[i].pressed); return !on(0) ? 'point' : [3, 4, 5, 6].some(on) ? null : 'up';
}
export function shaped(at) { // what a bare hand looks like. at(name): where that joint is, or nothing
  const wrist = at('wrist'), knuckle = at('index-finger-phalanx-proximal'), thumb = at('thumb-tip'); if (!wrist || !knuckle || !thumb) return null;
  const long = []; for (const f of ['index', 'middle', 'ring', 'pinky']) { const a = at(`${f}-finger-phalanx-proximal`), b = at(`${f}-finger-tip`); if (!a || !b) return null; long.push(b.distanceTo(wrist) / Math.max(.01, a.distanceTo(wrist))); }
  const [index, middle, ring, pinky] = long, out = thumb.distanceTo(knuckle) / Math.max(.01, knuckle.distanceTo(wrist)) > OUT; if (Math.max(middle, ring) > SHORT) return null;
  if (index > LONG) return pinky < SHORT ? 'point' : null; if (index > SHORT || !out) return null; return pinky > LITTLE ? 'loose' : pinky < SHORT ? 'up' : null;
}
// How often something turns back on itself. Feed it an angle again and again; it says how many swings there have been lately.
export function rocking() {
  let at = 0, low = 0, high = 0, way = 0; const turns = [];
  return (by, now) => {
    at += by; low = Math.min(low, at); high = Math.max(high, at); const up = at - low > SWING, down = high - at > SWING;
    if (up && way <= 0) { way = 1; high = at; turns.push(now); } else if (down && way >= 0) { way = -1; low = at; turns.push(now); } if (way > 0) low = high - SWING; if (way < 0) high = low + SWING;
    while (turns.length && now - turns[0] > WITHIN) turns.shift(); return turns.length;
  };
}
// A thumbs up is a fist, and a fist squeezes the trigger too. That is not a press, unless it was pointing a moment ago: then it is the finger coming back to press what it pointed at.
export const isFist = (h) => (!!h.sign && h.sign !== 'point') || (!h.src?.hand && felt(h.src?.gamepad?.buttons) === 'up' && !(performance.now() - h.pointed < FRESH));
// xr: three's. Call what it gives for each hand, every frame. busy: the hand holds something, or is put to other use. It keeps h.sign, and h.way: where a finger that points, points, as `rig` has it.
export function signs(xr) {
  const joints = new Map(), was = new THREE.Quaternion();
  return (h, busy) => {
    const now = performance.now(), hand = h.src?.hand; let s = null; h.way ||= V();
    if (h.src && !busy) {
      if (hand) { // asked of the headset itself: once three.js is asked for the fingers, it stops telling where the hand is
        const f = xr.getFrame(), space = xr.getReferenceSpace(); joints.clear(); const at = (n) => { if (joints.has(n)) return joints.get(n); const j = hand.get(n), p = j && f.getJointPose(j, space)?.transform.position, v = p ? new THREE.Vector3(p.x, p.y, p.z) : null; joints.set(n, v); return v; };
        if (f?.getJointPose && space) s = shaped(at); if (s === 'point') h.way.copy(at('index-finger-tip')).sub(at('index-finger-phalanx-proximal')).normalize();
      } else {
        const { buttons } = h.src.gamepad || {}; s = felt(buttons); if (s === 'up') h.thumb = now; else if (!s && h.rock && buttons?.[1]?.pressed && now - h.thumb < BRUSH) s = 'up'; if (s === 'point') h.way.copy(AHEAD).applyQuaternion(h.c.quaternion);
        if (s !== 'up') h.rock = null; else { h.rock ||= { swings: rocking(), q: h.c.quaternion.clone(), loose: false }; was.copy(h.rock.q).invert().multiply(h.c.quaternion); if (was.w < 0) was.set(-was.x, -was.y, -was.z, -was.w); h.rock.q.copy(h.c.quaternion); if (h.rock.swings(2 * Math.atan2(was.z, was.w), now) >= SWINGS && !h.rock.loose) { h.rock.loose = true; h.src.gamepad.hapticActuators?.[0]?.pulse?.(.3, 40); } if (h.rock.loose) s = 'loose'; } // only the turn about the way it points counts, which is what a wrist does. Nodding it, or waving it about, stays a thumbs up
      }
    } else h.rock = null;
    if (s !== h.meant) { h.meant = s; h.since = now; } if (!s) h.sign = null; else if (now - h.since >= HELD) h.sign = s; if (h.sign) h.signed = true; if (h.sign === 'point') h.pointed = now; return h.sign ||= null; // signed: has it made one since the grip was squeezed? (main.js)
  };
}
