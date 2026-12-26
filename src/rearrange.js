import * as THREE from 'three';
import { LEVER, LONG } from './layout.js';
import { CHEST } from './couches.js';
import { press, door } from './sounds.js';

// Two ways to set out the bar's floor: the captain's table, or couches facing the big screen. The wall lamp to the right of the screen tips like a lever, and turns one into the other while the lamps are low.
// Both are part of the room (`table:` and `den:` in layout.js), and the light for each was worked out ahead of time, so nothing is built or lit here. Every visit starts with the table.
// If the wall is down over the screen when the couches come out, it goes up, and it comes back down with the table.
const LOW = 900, HOLD = 700, UP = 1100, FAINT = .05, soft = (t) => t * t * (3 - 2 * t);
const RESTS = { den: CHEST.rests, table: [-1, 1].flatMap((s) => [.2, .62, 1.05, 1.75, 2.18, 2.6].map((d) => [LONG.x0 + d, .751, LONG.z + s * .16])) }; // where a drink goes when the table under it does

// things: what can be carried, and held(t): whether it is in a hand. ready(plan): resolves to whether its light has been fetched.
// meanwhile(f): keeps everything else still while f runs. It hands f a function that makes the change, and then puts you somewhere sensible if you were in the way.
export function rearrange(place, { say, over, calm, things, held, meanwhile, ready, done }) {
  const size = new THREE.Vector3(.28, .36, .26), lamp = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false })); lamp.position.set(LEVER[0] + .13, LEVER[1] + .11, LEVER[2]); lamp.userData = { kind: 'lever', size }; place.group.add(lamp); place.hits.push(lamp);
  const all = Object.fromEntries(['solids', 'stools', 'blocks', 'hits'].map((k) => [k, place[k].filter((q) => q.set || q.userData?.set)])), of = (q) => q.set || q.userData.set;
  const show = (plan) => { for (const [k, list] of Object.entries(all)) for (const q of list) { const i = place[k].indexOf(q), on = of(q) === plan; if (on && i < 0) place[k].push(q); if (!on && i >= 0) place[k].splice(i, 1); } for (const m of place.sheets) if (m.userData.set) m.visible = m.userData.set === plan; };
  const inside = (p) => place.solids.some(([a, b, c, d]) => p.x > a && p.x < c && p.z > b && p.z < d);
  function settle(plan) { // whatever stood on something that has gone moves to the nearest free spot on the new table
    for (const t of things.things) {
      if (t.place !== place || !t.out || t.homing || t.g.parent !== place.group || held(t)) continue; const p = t.g.position, y = t.to ?? p.y, s = things.surface(place, p, t.r); if (s && Math.abs(s.y - y) < .03 && (y > .1 || !inside(p))) continue;
      const free = RESTS[plan].map((q) => new THREE.Vector3(...q)).filter((q) => !things.things.some((o) => o !== t && o.place === place && o.g.position.distanceTo(q) < o.r + t.r + .02)).sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0]; if (free) things.move(t, free); else if (t.shelf) things.goHome(t); else things.remove(t);
    }
  }
  let wasDown = false; // whether the wall was down over the screen before the couches came out
  const me = { plan: 'table', to: 'table', moving: false, lamp, // to: the plan it is, or is on its way to
    room: (plan, x, z, R = .2) => !all.solids.some((q) => q.set === plan && x > q[0] - R && x < q[2] + R && z > q[1] - R && z < q[3] + R), // whether you could stand there with the floor set out that way
    async press() {
      if (me.moving || place.cover.moving) return; me.moving = true; press(); over(700, (t) => { place.pieces.lever.rotation.z = -.3 * Math.sin(Math.PI * t ** .6); });
      const plan = me.plan === 'table' ? 'den' : 'table'; if (!await ready(plan)) { say('The couches are still on their way down. Try it again in a moment.'); me.moving = false; return; }
      me.to = plan; const quick = calm.matches, wall = plan === 'den' ? place.cover.down : wasDown && !place.cover.down; wasDown = plan === 'den' && wall;
      say(plan === 'den' ? 'The lamps sink, and the captain’s table makes way for the couches.' : 'The lamps sink, and the captain’s table comes back.'); door('furniture', .5, (LOW + HOLD) / 1000); if (wall) place.cover.move(plan === 'table');
      await meanwhile(async (settled) => {
        await over(quick ? 60 : LOW, (t) => place.dim(1 - (1 - FAINT) * soft(t)));
        await settled(plan, () => { me.plan = plan; place.setPlan(plan); show(plan); settle(plan); things.relight(place); });
        await over(quick ? 60 : HOLD, () => {}); await over(quick ? 60 : UP, (t) => place.dim(FAINT + (1 - FAINT) * soft(t)));
      });
      me.moving = false; done();
    } };
  show('table'); return me;
}
