import * as THREE from 'three';
import { heap } from './cheer.js';
import { door } from './sounds.js';

// The big screen in the den, on a roller at the ceiling. Pull its ring and it comes down in front of the television; pull again and it goes back up.
// What is on it is the wall in the bar (src/wall.js), shown here instead: the same player and the same Plex, so a film you left in the bar goes on where it was.
// The case it lives in is part of the room (`roll` in src/places/rec.js). The rest is made here and takes the room's light as it goes, so it needs no bake.
// me: { say, over, calm, tele(): the television, which is paused behind it, away(): the film stops, shown(down): it has got there, near(solid): somebody stands where it comes down }
const TOP = 1800 / 2600, KEYS = 191 / 2600, EDGE = .04, CORD = .2, DOWN = 1700, UP = 1100, ease = (t) => t * t * (3 - 2 * t);

export function roll(place, me) {
  const { x, z, y, w } = place.def.roll, high = w * TOP, low = w * KEYS, long = high + low + EDGE * 2, M = (...p) => new THREE.Matrix4().setPosition(...p), V = (...p) => new THREE.Vector3(...p);
  const root = new THREE.Group(); root.name = 'roll'; root.userData.whole = true; root.position.set(x, y, z); place.group.add(root); // whole: flying doesn't feel for it
  const lit = (h, spot) => { const m = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.spot = spot; place.tint?.(m); root.add(m); return m; };
  const sheet = heap(), rod = heap(), flat = (a, b, back) => { const g = new THREE.PlaneGeometry(a, b, 12, 12); return back ? g.rotateY(Math.PI) : g; }; // the sheet is one metre long here, and stretched to how far it is out
  sheet.add(flat(w + EDGE * 2, 1), 0x141312, M(0, -.5, -.006)); sheet.add(flat(w - .02, 1), new THREE.Color(0xf3efe4).multiplyScalar(2.1), M(0, -.5, 0)); sheet.add(flat(w + EDGE * 2, 1, true), 0x3a3733, M(0, -.5, -.009));
  rod.add(new THREE.BoxGeometry(w + EDGE * 2 + .02, .03, .022), 0xd9cdb0, M(0, -.012, 0)); rod.add(new THREE.CylinderGeometry(.003, .003, CORD, 7), new THREE.Color(0xe8dcc0).multiplyScalar(1.6), M(0, -.027 - CORD / 2, 0)); rod.add(new THREE.TorusGeometry(.036, .008, 12, 36), new THREE.Color(0xc99a45).multiplyScalar(1.7), M(0, -.027 - CORD - .036, 0));
  const cloth = lit(sheet, V(x, 1.4, z + .25)), hem = lit(rod, V(x, 1.4, z + .25)); hem.position.z = .006;

  const show = (W, H, at, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial(o)); m.position.set(x, y - EDGE - at, z + .006); m.visible = false; place.group.add(m); return m; };
  const menu = show(w, high, high / 2), strip = show(w, low, high + low / 2), film = show(w, w * 9 / 16, (high + low) / 2); film.position.z += .006; menu.userData.size = [w, high]; strip.userData.size = [w, low]; film.userData.shape = 16 / 9;
  const size = V(.3, .34, .16), ring = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ visible: false })); ring.userData = { kind: 'roll', size }; ring.position.set(x, 0, z + .02); place.group.add(ring); place.hits.push(ring);
  const front = new THREE.Mesh(new THREE.BoxGeometry(w + EDGE * 2, long, .02), new THREE.MeshBasicMaterial({ visible: false })); front.position.set(x, y - long / 2, z - .02); front.userData = { kind: 'wall' }; place.group.add(front);
  const solid = [x - w / 2 - .06, z - .08, x + w / 2 + .06, z + .05], block = [solid[0], y - long, solid[1], solid[2], y, solid[3]], swap = (list, q, on) => { const i = list.indexOf(q); if (on && i < 0) list.push(q); if (!on && i >= 0) list.splice(i, 1); };
  let k = 0, tug = 0, turn = 0;
  function set(to) { // how far out it is. All the way, there is a picture on it, and the television behind can't be pressed
    k = to; cloth.visible = k > .002; cloth.scale.y = Math.max(.002, k * long); hem.position.y = -Math.max(.012, k * long) - tug; ring.position.y = y + hem.position.y - .14; swap(place.hits, front, k > .05); for (const m of [menu, strip]) { m.visible = k === 1; swap(place.hits, m, k === 1); } if (k < 1) film.visible = false; swap(place.solids, solid, k > .3); swap(place.blocks, block, k > .3);
  }
  const it = {
    screens: { menu, strip, film, close: () => it.press(), get out() { return k === 1; } }, ring, solid, moving: false, goal: false, get out() { return k; }, get down() { return k === 1; },
    async press() {
      if (it.moving) return; const down = !it.goal; if (down && me.near(solid)) { me.say('Step back a little, and pull it again.'); return; }
      const mine = ++turn, still = () => mine === turn, quick = me.calm.matches; it.moving = true; it.goal = down; if (down) me.tele()?.pause(); else me.away(); me.say(down ? 'The big screen comes down.' : 'The big screen goes back up.');
      await me.over(quick ? 30 : 260, (t) => { if (still()) { tug = .05 * Math.sin(Math.PI * t); set(k); } }); if (!still()) return; tug = 0; if (!down) set(.999); door(down ? 'unroll' : 'rollup', .5, (down ? DOWN : UP) / 1000);
      await me.over(quick ? 60 : down ? DOWN : UP, (t) => { if (still()) set(down ? Math.min(.999, ease(t)) : .999 * (1 - t ** 1.7)); }); if (!still()) return; set(down ? 1 : 0); it.moving = false; me.shown(down);
    },
  };
  set(0); return it;
}
