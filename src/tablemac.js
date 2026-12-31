import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { panel } from './panel.js';
import { LONG } from './layout.js';

// Working at the captain's table. Sit at any of its nine chairs and there is a small brass plate in the table in front of you. Press it and a screen comes up over the table with your Mac on it: the same Mac as on the office computer (src/computer.js).
// Get up and the screen goes; sit down at the table again and it is back, until you hide it, disconnect it or leave the bar. The window onto your real keyboard (src/desk.js) opens in the table in front of you.
// To show it to others, put it on the big screen (src/meeting.js). All of it here is only on this side. A friend at the table sees you sitting there, and no plate, screen or window. None of it is baked, so nothing here needs a bake.
const WIDE = 1.2, TALL = 10 / 16, BIG = 1.25, FAR = .865, FOOT = .87, TOP = .75; // the picture, in metres, with a Mac's own proportions, and how much bigger Bigger is. FAR: from the middle of your seat to the screen. FOOT: how high up it starts, just over the candles. TOP: of the table
const PLATE = { w: .2, d: .056, far: .45 }, KEYS = { far: .355, y: TOP + .047 }, UP = .45; // where the plate lies and where the window opens, in metres from the middle of your seat. UP: how long the screen takes to come up, in seconds
const soft = (t) => t * t * (3 - 2 * t);
export const atTable = (s) => s?.set === 'table' && s.x > LONG.x0 - .3 && s.x < LONG.x1 + .3 && Math.abs(s.z - LONG.z) < LONG.w / 2 + .3;
const ahead = (s, far) => [s.x - Math.sin(s.face) * far, s.z - Math.cos(s.face) * far];

// seated(): the seat you are in, if you are in the bar. inBar(): whether you are. still(): less motion is asked for. shut(): shuts the window onto your keyboard.
export function tableMac(place, mac, { seated, inBar, still, shut }) {
  const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, WIDE * (TALL + mac.STRIP)), new THREE.MeshBasicMaterial()), high = glass.geometry.parameters.height, solid = (w, h, d, c) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, d * .45), new THREE.MeshBasicMaterial({ color: c })), rim = solid(WIDE + .034, high + .034, .016, 0x9c7435), back = solid(WIDE + .018, high + .018, .022, 0x14100e);
  glass.position.set(0, high / 2, .0125); rim.position.set(0, high / 2, -.002); back.position.set(0, high / 2, 0); g.add(rim, back, glass); g.visible = false; place.group.add(g);
  const screen = mac.screen(glass, { grow(big) { size = big ? BIG : 1; pose(); }, hide: () => { want = false; lower(); } });

  const ui = panel(600, 168), plate = new THREE.Mesh(new THREE.PlaneGeometry(PLATE.w, PLATE.d), new THREE.MeshBasicMaterial({ map: ui.map })), PALE = new THREE.Color(1, 1, 1); plate.userData = { kind: 'panel', rows: ui.rows, size: [PLATE.w, PLATE.d] }; plate.visible = false; place.group.add(plate);
  ui.clear('#5b3d16'); ui.box(6, 6, 588, 156, '#d2a556', 22); ui.box(14, 14, 572, 140, '#8a6224', 17); ui.box(17, 17, 566, 134, '#c79a4c', 15); ui.text('Work on my Mac', 300, 106, { size: 62, weight: 900, color: '#2c1a08', align: 'center' }); ui.zone(0, 0, 600, 168, () => { want = true; raise(); }); ui.done();
  (place.unseen ||= []).push(g, plate); // the polished table and bottles don't mirror it

  let seat = null, k = 0, up = false, want = false, size = 1, mood = -1; // seat: which one the plate or the screen is for. up: the screen is there, or on its way. k: how far. want: you asked for it, and have neither hidden it nor left the bar
  const swap = (m, on) => { m.visible = on; const list = place.hits, i = list.indexOf(m); if (on && i < 0) list.push(m); if (!on && i >= 0) list.splice(i, 1); };
  function pose() { g.scale.set(size, size * Math.max(.004, soft(k)), size); }
  function raise() { if (up || !seat) return; up = true; swap(plate, false); const [x, z] = ahead(seat, FAR); g.position.set(x, FOOT, z); g.rotation.y = seat.face; g.visible = true; mac.raise(true); if (mac.status === 'live') screen.draw(); else mac.ask(); }
  function lower() { if (!up) return; up = false; shut(); swap(glass, false); glass.visible = true; mac.raise(false); if (mac.status !== 'live') want = false; }
  return {
    g, plate, screen, get up() { return up; }, get seat() { return up ? seat : null; },
    keys: (s) => { const [x, z] = ahead(s, KEYS.far); return [x, KEYS.y, z, s.face]; }, // where the window onto your keyboard goes
    tick(dt) {
      const s = seated(), now = atTable(s) ? s : null; if (!inBar()) want = false; if (up && mac.status === 'idle') { want = false; lower(); } // it was put away, or the Mac stopped
      if (now !== seat) { lower(); k = 0; g.visible = false; seat = now; mood = -1; if (now) { const [x, z] = ahead(now, PLATE.far); plate.position.set(x, TOP + .003, z); plate.rotation.set(-Math.PI / 2, now.face, 0, 'YXZ'); } }
      if (want && !up && mac.status !== 'live') want = false; if (want && now && !up) raise();
      const lie = !!now && !up; if (plate.visible !== lie) swap(plate, lie); if (lie && mood !== place.mood) { mood = place.mood; plate.material.color.copy(place.tone(plate.position)).lerp(PALE, .3); } // it lies in the light of the room, but can always be read
      const to = up ? 1 : 0; if (k !== to) { k = still() ? to : THREE.MathUtils.clamp(k + (up ? dt : -dt) / UP, 0, 1); pose(); if (k === 1) swap(glass, true); if (!k) g.visible = false; }
    },
  };
}
