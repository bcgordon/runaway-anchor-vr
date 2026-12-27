import * as THREE from 'three';
import { panel } from './panel.js';
import { memory } from './link.js';

// A window in the office desk, or in the captain's table in the bar, onto your real one, so you can see your own keyboard and hands while the Mac is on the screen.
// The headset only lets a page show its cameras in a mixed reality visit, so this needs its own kind of visit (`immersive-ar`).
// In one, whatever the page leaves clear shows the real room. Everything else is painted solid. The page itself never gets the camera picture.
const GLOW = { whiskey: .5, late: .5, last: .3, blue: .4 }, BRASS = new THREE.Color(0x9c7435); // the brass edge, as bright as the room
const W = .84, D = .52, FAR = .75, GONE = 1.05; // the window's size, and how far you can move from where you started before the real room comes back
// Along its far edge are four brass tabs. Hold the trigger on Turn or Tilt and drag, and the window goes with your hand; a press on Straighten puts it back. How it is turned and tilted is remembered, for the desk and the table together, since it is the same keyboard.
const TAB = { d: .046, out: .052 }, TABS = [['turn', 'Turn', -.345, .17], ['tilt', 'Tilt', -.115, .17], ['straight', 'Straighten', .115, .2], ['turn', 'Turn', .345, .17]]; // how deep a tab is and how far out its middle lies; and what each does, what it says, where it is along the edge and how wide, in metres
const ROUND = Math.PI / 2, UP = .26, DOWN = -UP, saved = memory('runaway-anchor-window'), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // how far it turns, and how far its far edge or its near one comes up, in radians. Any further up and it would be in front of the buttons under the picture at the captain's table
// Rubs out whatever has been drawn, as strongly as the picture is opaque.
const rub = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...o });

export function desk({ camera, scene }) {
  // behind everything, a solid color, so a gap in a room never shows your real one
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); back.renderOrder = -1000;
  // over everything, the real room, when you get up and walk off: the headset may not show its own boundary in this kind of visit
  const real = new THREE.Mesh(new THREE.SphereGeometry(.4, 16, 12), rub({ side: THREE.BackSide, depthTest: false, opacity: 0 })); real.renderOrder = 98;
  for (const m of [back, real]) { m.visible = false; m.frustumCulled = false; camera.add(m); }

  const tray = new THREE.Group(), pane = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), rub()), brass = new THREE.MeshBasicMaterial({ color: BRASS }), edge = [], start = new THREE.Vector3(), here = new THREE.Vector3(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0)), hit = new THREE.Vector3();
  pane.renderOrder = 90; pane.userData = { kind: 'pane' }; tray.add(pane); tray.visible = false; // pane: nothing under it can be pointed at
  for (const [w, d, x, z] of [[W + .05, .025, 0, D / 2 + .0125], [W + .05, .025, 0, -D / 2 - .0125], [.025, D, W / 2 + .0125, 0], [.025, D, -W / 2 - .0125, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .018, d), brass); m.position.set(x, 0, z); m.userData = { kind: 'tray' }; edge.push(m); tray.add(m); }
  const tabs = TABS.map(([how, label, x, w]) => {
    const u = panel(Math.round(w * 2000), TAB.d * 2000), m = new THREE.Mesh(new THREE.PlaneGeometry(w, TAB.d), new THREE.MeshBasicMaterial({ map: u.map })); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, -D / 2 - TAB.out); m.userData = { kind: 'tray', how, size: [w, TAB.d] }; tray.add(m);
    m.label = () => { u.clear('#5b3d16'); u.box(3, 3, u.W - 6, u.H - 6, '#d2a556', 14); u.box(7, 7, u.W - 14, u.H - 14, '#c79a4c', 11); u.text(label, u.W / 2, u.H / 2 + 20, { size: 58, weight: 900, color: '#2c1a08', align: 'center' });
    const arrow = (x, y, ax, ay) => { u.g.beginPath(); u.g.moveTo(x + ax * 15, y + ay * 15); u.g.lineTo(x - ax * 9 + ay * 16, y - ay * 9 + ax * 16); u.g.lineTo(x - ax * 9 - ay * 16, y - ay * 9 - ax * 16); u.g.fill(); }, mid = u.H / 2; // which ways it goes
    if (how === 'turn') { arrow(45, mid, -1, 0); arrow(u.W - 45, mid, 1, 0); } if (how === 'tilt') for (const x of [52, u.W - 52]) { arrow(x, mid - 19, 0, -1); arrow(x, mid + 19, 0, 1); } u.done(); }; return m;
  }), solid = [...edge, ...tabs, pane], over = new THREE.Vector3(), side = new THREE.Plane(), spin = new THREE.Vector3();
  let [turn, tilt] = (saved.get().split(',').map(Number).concat(0, 0)).map((v) => v || 0); turn = THREE.MathUtils.clamp(turn, -ROUND, ROUND); tilt = THREE.MathUtils.clamp(tilt, DOWN, UP);
  // Lays it where it has been slid to, as it is turned and tilted. Tilting lifts one edge and leaves the other where it was, so no part of it goes down into the desk.
  function pose() { tray.rotation.set(tilt, home.ry + turn, 0, 'YXZ'); tray.position.y = home.y + Math.sin(Math.abs(tilt)) * (D / 2 + (tilt < 0 ? TAB.out : 0)); }
  const round = (p) => { tray.getWorldPosition(spin); return Math.atan2(p.x - spin.x, p.z - spin.z); }; // which way a point lies from the middle of it
  let on = false, wanted = true, set = false, pull = null, room = null, home = null, spot = '';
  const show = () => { tray.visible = on && wanted; if (!tray.visible) pull = null; };

  return {
    tray, real, back, W, D, get on() { return on; }, get open() { return tray.visible; }, get pulling() { return pull?.hand || null; }, tabs, get turn() { return turn; }, get tilt() { return tilt; },
    // Puts the window where it is wanted: [x, y, z, which way you face]. It lies between the screen and you, and a little over the near edge, where a real keyboard would be. at(place, spot): whether it is there already
    fit(place, at) { if (this.at(place, at)) return; if (room) for (const m of solid) room.hits.splice(room.hits.indexOf(m), 1); if (!room) for (const m of tabs) m.label(); room = place; spot = at.join(); pull = null; const [x, y, z, ry] = at; home = Object.assign(new THREE.Vector3(x, y, z), { ry }); tray.position.copy(home); pose(); place.group.add(tray); place.hits.push(...solid); },
    at: (place, at) => room === place && spot === at.join(),
    begin() { on = wanted = true; set = false; back.visible = real.visible = true; real.material.opacity = 0; tray.position.copy(home); pose(); show(); },
    end() { on = false; back.visible = real.visible = false; show(); },
    toggle() { wanted = !wanted; show(); }, shut() { wanted = false; show(); }, reveal() { wanted = true; show(); }, get room() { return room; },
    settled() { start.copy(camera.position); set = true; }, // you are in your seat: distances count from here
    covers(p, r = 0) { tray.updateWorldMatrix(true, false); tray.worldToLocal(hit.copy(p)); return Math.abs(hit.x) < W / 2 + .025 + r && Math.abs(hit.z) < D / 2 + .025 + r; }, // is this thing standing in it?
    // Is this hand over the window? Then it is typing, not pointing.
    over(p) { if (!tray.visible) return false; tray.worldToLocal(hit.copy(p)); return Math.abs(hit.x) < W / 2 + .12 && Math.abs(hit.z) < D / 2 + .12 && hit.y > -.35 && hit.y < .3; },
    // Hold the trigger on the brass edge to slide the window about, or on a tab to turn or tilt it. at: where the ray meets what it holds. drop() says whether that hand had hold of it
    take(hand, at) {
      const { how = 'slide' } = at.object.userData, p = at.point; pull = { hand, how, turn, tilt }; if (how === 'straight') { turn = tilt = 0; pose(); return; }
      if (how === 'slide') pull.off = tray.position.clone().sub(room.group.worldToLocal(here.copy(p))); if (how === 'turn') pull.from = round(p); if (how === 'tilt') { pull.from = p.y; side.setFromNormalAndCoplanarPoint(camera.getWorldPosition(over).sub(p).setY(0).normalize(), p); } flat.constant = -p.y;
    },
    drop(hand) { if (pull?.hand !== hand) return false; if (pull.how !== 'slide') saved.set(`${turn.toFixed(3)},${tilt.toFixed(3)}`); pull = null; return true; },
    slide(ray) {
      if (!pull || pull.how === 'straight' || !ray.ray.intersectPlane(pull.how === 'tilt' ? side : flat, hit)) return;
      if (pull.how === 'turn') turn = THREE.MathUtils.clamp(pull.turn + wrap(round(hit) - pull.from), -ROUND, ROUND);
      else if (pull.how === 'tilt') tilt = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(Math.sin(pull.tilt) + (hit.y - pull.from) / (D + TAB.out), -1, 1)), DOWN, UP);
      else { room.group.worldToLocal(hit).add(pull.off); tray.position.x = THREE.MathUtils.clamp(hit.x, home.x - .5, home.x + .5); tray.position.z = THREE.MathUtils.clamp(hit.z, home.z - .5, home.z + .5); }
      pose();
    },
    tick() { if (!on) return; back.material.color.copy(scene.background); const glow = GLOW[Object.keys(room.def.moods)[room.mood]] ?? 1; brass.color.copy(BRASS).multiplyScalar(glow); for (const m of tabs) m.material.color.setScalar(Math.max(glow, .55)); const far = set ? Math.hypot(camera.position.x - start.x, camera.position.z - start.z) : 0; real.material.opacity = THREE.MathUtils.smoothstep(far, FAR, GONE); real.visible = real.material.opacity > 0; },
  };
}
