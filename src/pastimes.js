import * as THREE from 'three';
import { CLOCK } from './flame.js';
import { roast } from './roast.js';
import { stones } from './stones.js';
import { rockets, torchSpots, bucketSpot } from './rockets.js';
import { zipline } from './zip.js';

// What there is to play with on the island: marshmallows (src/roast.js), skipping stones (src/stones.js), fireworks (src/rockets.js) and the zip line (src/zip.js). It is made as the island is put together and nothing of it is baked, so any of it can move without a bake.
// All of it is there for a friend too. Whose hand a thing is in, or where it stands, is src/round.js, as for anything you pick up. What happens to it goes from here, as `camp` messages: `stick` (how toasted, and whether it burns), `prop` and `eat` (a stick that leans over the fire), `throw` (from where, and how fast) and `light` (a fuse). The rest each page works out by itself.
const FAR = 30, ids = { stick: /^(stick|torch)-\d$/, prop: /^stick-\d$/, eat: /^stick-\d$/, throw: /^stone-\d$/, light: /^rocket-\d$/ }, three = (a, most) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < most);

// me: { things, friends: { status, friend, knows(what), send(m) }, eyes(v), them(): where a friend's eyes are, told(t, how), rest(t, place, at), say, pulse(t, how hard, how long) }
export function pastimes(place, { things, friends, eyes, them, told, say, pulse }) {
  const head = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), mouth = new THREE.Vector3(), other = new THREE.Vector3(); let met = false, gone = true;
  const me = { things, say, pulse, head: () => eyes(head), near: (p) => Math.max(.12, 1 - eyes(head).distanceTo(p) / FAR), friend: () => friends.friend?.name || 'Your friend', send(m) { if (friends.status === 'here' && friends.knows('camp')) friends.send({ type: 'camp', ...m }); },
    plant(t, at) { things.rest(t, place, at); t.theirs = false; told(t, 'set'); }, lightNext() { const s = up.next(); if (s) up.light(s, true); else say('Stand a rocket in the sand first.'); } };
  const camp = roast(place, me, torchSpots(place), bucketSpot(place)), water = stones(place, me), up = rockets(place, me), line = zipline(place);
  return { camp, water, up, line,
    tick(dt, time, { here, riding, seat }) { // here: you are on the island. seat: where a friend's seat is, on the zip line
      const with_ = friends.status === 'here' && friends.knows('camp'); if (!here) { if (!gone) { gone = true; camp.leave(); water.leave(); up.leave(); } met = false; return; } gone = false; CLOCK.value = time;
      const l = them(); if (with_ && l && !met) { met = true; camp.greet(); } if (!with_ || !l) met = false;
      eyes(mouth, look); mouth.addScaledVector(look, .06).y -= .07; if (l) { other.fromArray(l.h); a.set(0, 0, -.06).applyQuaternion(new THREE.Quaternion().fromArray(l.h, 3).normalize()); other.add(a).y -= .07; }
      camp.tick(dt, { mouth, theirs: l ? other : null }); water.tick(dt, time); up.tick(dt, time, camp.flames()); line.tick(dt, riding, seat);
    },
    heard(m) { // what comes from someone else's computer is checked before it is used
      if (gone || typeof m.id !== 'string' || !Object.hasOwn(ids, m.do) || !ids[m.do].test(m.id)) return;
      if (m.do === 'stick') { if (Number.isFinite(m.k) && [0, 1, 2].includes(m.s)) camp.heard(m); } else if (m.do === 'prop' || m.do === 'eat') camp.heard(m);
      else if (m.do === 'throw') { if (three(m.at, 60) && three(m.v, 20)) water.heard(m); } else if (three(m.at, 60)) up.heard(m);
    },
  };
}
