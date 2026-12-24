import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { link, newCode, pretty, memory, gathered, ICE } from './link.js';

// The computer on the office desk. It can show the screen of the visitor's own Mac, sent from the Mac page (mac.html).
const saved = memory('runaway-anchor-mac'), W = 1300, STRIP = 74; // STRIP: the row of buttons under the picture
export function computer(place, { say }) {
  const mesh = place.monitor, { width: w, height: h } = mesh.geometry.parameters, H = Math.round(W * h / w), art = mesh.material.map.image, ui = panel(W, H), home = mesh.position.clone(), out = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
  mesh.material.map = ui.map; mesh.material.transparent = false; mesh.material.needsUpdate = true; mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; place.hits.push(mesh);
  const video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), film = new THREE.VideoTexture(video), picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: film })); film.colorSpace = THREE.SRGBColorSpace; picture.position.set(0, STRIP / H * h / 2, .002); picture.visible = false; mesh.add(picture);
  let code = saved.get(), status = 'idle', line = null, pc = null, talk = 0, here = false, big = false, note = ''; // status: idle, asking (the code is up), live

  const address = () => `${location.host}${location.pathname.replace(/[^/]*$/, '')}mac`.replace(/^www\./, '');
  function fit() { const a = video.videoWidth / video.videoHeight || 1.6, th = h * (1 - STRIP / H), s = Math.min(w / a, th); picture.scale.set(s * a, s, 1); }
  video.addEventListener('resize', fit);
  function size(on) { big = on; mesh.scale.setScalar(big ? 1.6 : 1); mesh.position.copy(home); if (big) { mesh.position.y = 1.36; mesh.position.addScaledVector(out, .1); } draw(); }
  function draw() {
    ui.clear(INK.deep); picture.visible = status === 'live';
    if (status === 'idle') { ui.g.fillStyle = '#0f3346'; ui.g.fillRect(0, 0, W, H); ui.g.drawImage(art, 0, -84, W, H); ui.button('Connect my Mac', W / 2 - 230, H - 104, 460, 84, ask, { size: 44 }); }
    if (status === 'asking') {
      ui.text('On your Mac, open this page in Chrome:', W / 2, 110, { size: 50, weight: 400, align: 'center' }); ui.text(address(), W / 2, 190, { size: 52, weight: 900, align: 'center', color: INK.gold, max: W - 60 });
      ui.text('Type this code, then press Share my screen:', W / 2, 300, { size: 50, weight: 400, align: 'center' }); ui.text(pretty(code).split('').join(' '), W / 2, 470, { size: 150, weight: 900, align: 'center', color: INK.gold }); ui.text(note || 'Waiting for your Mac…', W / 2, 570, { size: 42, weight: 400, align: 'center', color: INK.soft });
      ui.button('Not now', W / 2 - 330, H - 122, 310, 90, putAway, { size: 44 }); ui.button('New code', W / 2 + 20, H - 122, 310, 90, () => { saved.set(''); code = ''; ask(); }, { size: 44 });
    }
    if (status === 'live') { const y = H - STRIP + 8; ui.button(big ? 'Smaller' : 'Bigger', W / 2 - 270, y, 250, STRIP - 14, () => size(!big), { size: 38 }); ui.button('Put away', W / 2 + 20, y, 250, STRIP - 14, () => { const l = line; line = null; clearInterval(talk); l?.send({ type: 'bye' }).finally(() => setTimeout(() => l.close(), 300)); putAway(); }, { size: 38 }); }
    ui.done();
  }
  function ask() { if (!code) code = newCode(); note = ''; status = 'asking'; listen(true); draw(); say(`On your Mac, open ${address()} and type ${pretty(code)}.`); }
  function putAway() { hang(); size(false); status = 'idle'; line?.close(); line = null; clearInterval(talk); draw(); say('The Mac is put away.'); }
  function hang() { const old = pc; pc = null; if (old) { old.onconnectionstatechange = old.ontrack = null; old.close(); } video.srcObject = null; }
  // Listens for the Mac. 'here' tells a Mac that is already sharing to send its picture.
  function listen(fresh) {
    if (line && !fresh) return; line?.close(); clearInterval(talk); const mine = line = link(code, 'office', { heard: (m) => { if (line === mine) heard(m); }, state(s) { if (s === 'on' && !pc) mine.send({ type: 'here' }); note = s === 'off' ? 'Can’t reach the service that introduces the two. Trying again…' : s === 'taken' ? 'This code is open in another window.' : ''; if (status === 'asking') draw(); } });
    talk = setInterval(() => { if (!pc) mine.send({ type: 'here' }); }, 8000);
  }
  async function heard(m) {
    if (m.type === 'bye') { if (status === 'live') { hang(); size(false); status = 'idle'; draw(); say('The Mac stopped sharing.'); } return; }
    if (m.type !== 'offer') return; hang(); const mine = pc = new RTCPeerConnection(ICE);
    mine.ontrack = (e) => { video.srcObject = new MediaStream([e.track]); video.play().catch(() => {}); try { e.receiver.jitterBufferTarget = 0; } catch { /* only a hint */ } };
    mine.onconnectionstatechange = () => { if (pc !== mine) return; const s = mine.connectionState; if (s === 'connected') { saved.set(code); status = 'live'; fit(); draw(); say('Your Mac is on the office computer.'); } if (s === 'failed' || s === 'closed') { hang(); size(false); status = here ? 'asking' : 'idle'; note = 'Lost the Mac. Waiting for it to come back…'; draw(); line?.send({ type: 'here' }); } };
    try { await mine.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await mine.setLocalDescription(); await gathered(mine); if (pc === mine) line?.send({ type: 'answer', id: m.id, sdp: mine.localDescription.sdp }); } catch (e) { if (pc === mine) { hang(); note = 'That did not work. Press Share my screen on the Mac again.'; draw(); } console.warn(e); }
  }
  draw();
  // A Mac that has been here before can come straight back. Nothing is contacted until there is a code, or while you are in another room.
  return { mesh, picture, video, get status() { return status; }, get code() { return code; }, get big() { return big; }, moved(to) { here = to === 'office'; if (here) { if (saved.get() && !line) { code = saved.get(); listen(); } } else if (status !== 'live') { if (line) { line.close(); line = null; clearInterval(talk); hang(); } if (status !== 'idle') { status = 'idle'; draw(); } } } };
}
