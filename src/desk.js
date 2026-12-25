import * as THREE from 'three';

// A window in the office desk, or in the captain's table in the bar, onto your real one, so you can see your own keyboard and hands while the Mac is on the screen.
// The headset only lets a page show its cameras in a mixed reality visit, so this needs its own kind of visit (`immersive-ar`).
// In one, whatever the page leaves clear shows the real room. Everything else is painted solid. The page itself never gets the camera picture.
const GLOW = { whiskey: .5, late: .5, last: .3, blue: .4 }, BRASS = new THREE.Color(0x9c7435); // the brass edge, as bright as the room
const W = .84, D = .52, FAR = .75, GONE = 1.05; // the window's size, and how far you can move from where you started before the real room comes back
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
  let on = false, wanted = true, set = false, pull = null, room = null, home = null, spot = '';
  const show = () => { tray.visible = on && wanted; if (!tray.visible) pull = null; };

  return {
    tray, real, back, W, D, get on() { return on; }, get open() { return tray.visible; }, get pulling() { return pull?.hand || null; },
    // Puts the window where it is wanted: [x, y, z, which way you face]. It lies between the screen and you, and a little over the near edge, where a real keyboard would be. at(place, spot): whether it is there already
    fit(place, at) { if (this.at(place, at)) return; if (room) for (const m of [...edge, pane]) room.hits.splice(room.hits.indexOf(m), 1); room = place; spot = at.join(); pull = null; const [x, y, z, ry] = at; home = new THREE.Vector3(x, y, z); tray.position.copy(home); tray.rotation.y = ry; place.group.add(tray); place.hits.push(...edge, pane); },
    at: (place, at) => room === place && spot === at.join(),
    begin() { on = wanted = true; set = false; back.visible = real.visible = true; real.material.opacity = 0; tray.position.copy(home); show(); },
    end() { on = false; back.visible = real.visible = false; show(); },
    toggle() { wanted = !wanted; show(); }, shut() { wanted = false; show(); }, reveal() { wanted = true; show(); }, get room() { return room; },
    settled() { start.copy(camera.position); set = true; }, // you are in your seat: distances count from here
    covers(p, r = 0) { tray.updateWorldMatrix(true, false); tray.worldToLocal(hit.copy(p)); return Math.abs(hit.x) < W / 2 + .025 + r && Math.abs(hit.z) < D / 2 + .025 + r; }, // is this thing standing in it?
    // Is this hand over the window? Then it is typing, not pointing.
    over(p) { if (!tray.visible) return false; tray.worldToLocal(hit.copy(p)); return Math.abs(hit.x) < W / 2 + .12 && Math.abs(hit.z) < D / 2 + .12 && hit.y > -.35 && hit.y < .3; },
    // Hold the trigger on the brass edge to slide the window about.
    take(hand, point) { pull = { hand, off: tray.position.clone().sub(room.group.worldToLocal(here.copy(point))) }; }, drop(hand) { if (pull?.hand === hand) pull = null; },
    slide(ray) { flat.constant = -tray.getWorldPosition(here).y; if (!pull || !ray.ray.intersectPlane(flat, hit)) return; room.group.worldToLocal(hit).add(pull.off); tray.position.set(THREE.MathUtils.clamp(hit.x, home.x - .5, home.x + .5), home.y, THREE.MathUtils.clamp(hit.z, home.z - .5, home.z + .5)); },
    tick() { if (!on) return; back.material.color.copy(scene.background); brass.color.copy(BRASS).multiplyScalar(GLOW[Object.keys(room.def.moods)[room.mood]] ?? 1); const far = set ? Math.hypot(camera.position.x - start.x, camera.position.z - start.z) : 0; real.material.opacity = THREE.MathUtils.smoothstep(far, FAR, GONE); real.visible = real.material.opacity > 0; },
  };
}
