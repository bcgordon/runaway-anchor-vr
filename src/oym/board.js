import * as THREE from 'three';
import { panel, INK } from '../panel.js'; import { pretty } from '../link.js'; import { LONG, SEATS } from './party.js'; import { count } from './stand.js';

// The board on the wall behind you as you come in: who is here, who is talking, and the code for whoever is still to come.
const TALKING = 500, talks = (p, now) => !p.muted && now - (p.spoke || -1e9) < TALKING; // in ms
export function board(place, P) {
  const { p, ry, w, h } = place.def.board, W = 1360, H = 900, ui = panel(W, H, .8), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ui.map })); mesh.position.set(...p); mesh.rotation.y = ry; mesh.name = 'who is here'; place.group.add(mesh); let shown = '';
  function draw() {
    const now = performance.now(), all = [...(P.in && !P.keeper ? [{ name: `${P.name || 'You'} (you)`, muted: P.muted || !P.mic, on: false }] : []), ...[...P.people.values()].map((q) => ({ name: q.name, muted: q.muted, on: talks(q, now) }))], code = P.in ? P.code : '', next = JSON.stringify([all, code, P.open, P.host]); if (next === shown) return; shown = next;
    ui.clear(INK.deep); ui.text('Who is here', 60, 116, { size: 84, weight: 900, color: INK.gold }); ui.text(P.in ? count(all.length) : `Room for ${SEATS}`, W - 60, 112, { size: 52, weight: 400, color: INK.soft, align: 'right' }); ui.box(60, 146, W - 120, 5, INK.gold, 2);
    if (!all.length) { ui.lines('Nobody yet. Start a party on the stand by the steps, or type the code of one.', W / 2, 440, W - 260, { size: 60, align: 'center', color: INK.soft }); ui.done(); return; }
    const two = all.length > 10; all.forEach((q, i) => { const x = two ? 60 + (i % 2) * (W / 2 - 40) : 60, y = 214 + (two ? i >> 1 : i) * 58, max = (two ? W / 2 - 190 : W - 320); ui.g.beginPath(); ui.g.arc(x + 14, y - 15, q.on ? 14 : 9, 0, 7); ui.g.fillStyle = q.on ? INK.gold : q.muted ? INK.lift : INK.soft; ui.g.fill(); const wide = ui.text(q.name, x + 46, y, { size: 46, weight: q.on ? 900 : 700, color: q.on ? INK.gold : INK.cream, max }); if (q.muted) ui.text('muted', x + 62 + wide, y, { size: 32, weight: 400, color: INK.soft }); });
    ui.box(0, H - 100, W, 100, INK.navy, 0); ui.text('Come in with the code', 60, H - 34, { size: 46, weight: 400, color: INK.soft }); ui.text(pretty(code, LONG), W - 60, H - 30, { size: 66, weight: 900, color: INK.gold, align: 'right' }); ui.done();
  }
  draw(); return { mesh, draw };
}

// The name of whoever you look at, over their head
export function label(scene) {
  const ui = panel(700, 120), mesh = new THREE.Mesh(new THREE.PlaneGeometry(.42, .072), new THREE.MeshBasicMaterial({ map: ui.map, transparent: true, opacity: 0, depthWrite: false })); mesh.visible = false; mesh.renderOrder = 5; mesh.raycast = () => {}; scene.add(mesh); const to = new THREE.Vector3(); let who = null, name = '';
  return { mesh, get who() { return who; }, tick(dt, eye, ahead, people) { // people: { p, mouth }, where each of them is
    let best = null, near = .975; for (const it of people) { if (!it.mesh?.visible) continue; to.copy(it.mouth).sub(eye); const far = to.length(), k = to.divideScalar(far || 1).dot(ahead) + (it.p === who ? .006 : 0); if (far > .4 && far < 9 && k > near) { near = k; best = it; } }
    const m = mesh.material; if (!best || (who && best.p !== who)) { m.opacity = Math.max(0, m.opacity - dt * 6); if (!m.opacity) { mesh.visible = false; who = null; } if (!best || who) return; } else m.opacity = Math.min(.95, m.opacity + dt * 5);
    if (who !== best.p || name !== best.p.name) { who = best.p; name = who.name; ui.g.clearRect(0, 0, 700, 120); ui.g.font = '900 64px Lato'; const w = Math.min(660, ui.g.measureText(name).width + 70); ui.box(350 - w / 2, 8, w, 104, INK.deep, 40); ui.text(name, 350, 82, { size: 64, weight: 900, align: 'center', color: INK.gold, max: 600 }); ui.done(); }
    const far = eye.distanceTo(best.mouth), k = Math.max(.8, Math.min(2.4, far * .55)); mesh.visible = true; mesh.scale.setScalar(k); mesh.position.copy(best.mouth); mesh.position.y += .27 + .036 * k; mesh.quaternion.setFromAxisAngle(to.set(0, 1, 0), Math.atan2(eye.x - mesh.position.x, eye.z - mesh.position.z));
  } };
}
