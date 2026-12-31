import * as THREE from 'three';
import { CLOCK } from './flame.js';
import { roast } from './roast.js';
import { stones } from './stones.js';
import { rockets, torchSpots, bucketSpot } from './rockets.js';
import { zipline } from './zip.js';

// What there is to play with on the island: marshmallows (src/roast.js), skipping stones (src/stones.js), fireworks (src/rockets.js) and the zip line (src/zip.js). It is made as the island is put together and nothing of it is baked, so any of it can move without a bake.
// All of it is there for your friends too. Whose hand a thing is in, or where it stands, is src/round.js, as for anything you pick up. What happens to it goes from here, as `camp` messages: `stick` (how toasted, and whether it burns), `prop` and `eat` (a stick that leans over the fire), `throw` (from where, and how fast) and `light` (a fuse). The rest each page works out by itself.
const FAR = 30, ids = { stick: /^(stick|torch)-\d$/, prop: /^stick-\d$/, eat: /^stick-\d$/, throw: /^stone-\d$/, light: /^rocket-\d$/ }, three = (a, most) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(v) && Math.abs(v) < most);

// deps: { things, friends, eyes(v), them(): where the friends are who are on the island with you, told(t, how), rest(t, place, at), say, pulse(t, how hard, how long) }
export function pastimes(place, { things, friends, eyes, them, told, say, pulse }) {
  const head = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), mouth = new THREE.Vector3(), turn = new THREE.Quaternion(), met = new Set(); let gone = true, to; // met: who knows how things stand. to: who a word is for, if it isn't for everybody
  const me = { things, say, pulse, head: () => eyes(head), near: (p) => Math.max(.12, 1 - eyes(head).distanceTo(p) / FAR), send(m) { if (friends.knows('camp')) friends.send({ type: 'camp', ...m }, to); },
    plant(t, at) { things.rest(t, place, at); t.theirs = false; told(t, 'set'); }, lightNext() { const s = up.next(); if (s) up.light(s, true); else say('Stand a rocket in the sand first.'); } };
  const camp = roast(place, me, torchSpots(place), bucketSpot(place)), water = stones(place, me), up = rockets(place, me), line = zipline(place);
  return { camp, water, up, line,
    tick(dt, time, { here, riding, seats }) { // here: you are on the island. seats: where your friends' seats are, on the zip line, by their number
      if (!here) { if (!gone) { gone = true; camp.leave(); water.leave(); up.leave(); } met.clear(); return; } gone = false; CLOCK.value = time;
      const all = them(); for (const p of all) if (!met.has(p.no) && p.can.includes('camp')) { met.add(p.no); to = p.no; camp.greet(); to = undefined; } for (const n of met) if (!all.some((p) => p.no === n)) met.delete(n);
      eyes(mouth, look); mouth.addScaledVector(look, .06).y -= .07; const mouths = all.map(({ last: l }) => { const m = new THREE.Vector3().fromArray(l.h).add(a.set(0, 0, -.06).applyQuaternion(turn.fromArray(l.h, 3).normalize())); m.y -= .07; return m; });
      camp.tick(dt, { mouth, theirs: mouths }); water.tick(dt, time); up.tick(dt, time, camp.flames()); line.tick(dt, riding, seats);
    },
    heard(m, p) { // what comes from someone else's computer is checked before it is used
      if (gone || typeof m.id !== 'string' || !Object.hasOwn(ids, m.do) || !ids[m.do].test(m.id)) return;
      if (m.do === 'stick') { if (Number.isFinite(m.k) && [0, 1, 2].includes(m.s)) camp.heard(m); } else if (m.do === 'prop' || m.do === 'eat') camp.heard(m);
      else if (m.do === 'throw') { if (three(m.at, 60) && three(m.v, 20)) water.heard(m, p?.name || 'Your friend'); } else if (three(m.at, 60)) up.heard(m);
    },
  };
}
