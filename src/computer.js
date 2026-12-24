import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { link, newCode, pretty, memory, gathered, farewell, ICE } from './link.js';

// The computer on the office desk. It can show the screen of the visitor's own Mac, sent from the Mac page (mac.html).
const saved = memory('runaway-anchor-mac'), W = 1300, STRIP = 74; // STRIP: the row of buttons under the picture
// keyboard: the window in the desk onto your real one (desk.js). can: this headset has one.
export function computer(place, { say, keyboard = {} }) {
  const mesh = place.monitor, { width: w, height: h } = mesh.geometry.parameters, H = Math.round(W * h / w), art = mesh.material.map.image, ui = panel(W, H), home = mesh.position.clone(), out = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
  mesh.material.map = ui.map; mesh.material.transparent = false; mesh.material.needsUpdate = true; mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; place.hits.push(mesh);
  const video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), film = new THREE.VideoTexture(video), picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: film })); film.colorSpace = THREE.SRGBColorSpace; picture.position.set(0, STRIP / H * h / 2, .002); picture.visible = false; mesh.add(picture);
  let code = saved.get(), status = 'idle', line = null, pc = null, channel = null, timer = 0, here = false, big = false, note = ''; // status: idle, asking (the code is up), live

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
    if (status === 'live') { const y = H - STRIP + 8, side = keyboard.can ? 470 : 270; ui.button(big ? 'Smaller' : 'Bigger', W / 2 - side, y, 250, STRIP - 14, () => size(!big), { size: 38 }); if (keyboard.can) ui.button(keyboard.open ? 'Hide my keyboard' : 'See my keyboard', W / 2 - 200, y, 400, STRIP - 14, keyboard.press, { size: 38 }); ui.button('Put away', W / 2 + side - 250, y, 250, STRIP - 14, putAway, { size: 38 }); }
    ui.done();
  }
  function ask() { if (!code) code = newCode(); note = ''; status = 'asking'; listen(true); draw(); say(`On your Mac, open ${address()} and type ${pretty(code)}.`); }
  function putAway() { keyboard.shut?.(); const old = pc; pc = null; farewell(old, channel); hang(); line?.close(); line = null; size(false); status = 'idle'; draw(); say('The Mac is put away.'); }
  function hang() { clearTimeout(timer); const old = pc; pc = channel = null; if (old) { old.onconnectionstatechange = old.ontrack = null; old.close(); } video.srcObject = null; }
  // Listens for the Mac, which keeps offering its picture until it is answered.
  function listen(fresh) {
    if (line && !fresh) return; line?.close(); const mine = line = link(code, 'office', { heard: (m) => { if (line === mine) offered(m); }, state(s) { if (line !== mine) return; note = s === 'off' ? 'Can’t reach the service that introduces the two. Trying again…' : s === 'taken' ? 'This code is open in another window.' : ''; if (status === 'asking') draw(); } });
  }
  async function offered(m) {
    if (status === 'live' && pc?.connectionState === 'connected') return; hang(); const mine = pc = new RTCPeerConnection(ICE), by = line; let track = null;
    const lost = () => { if (pc !== mine) return; const was = status === 'live'; hang(); size(false); status = here ? 'asking' : 'idle'; note = was ? 'Lost the Mac. Waiting for it to come back…' : 'Found your Mac, but can’t reach it. Look at the Mac.'; draw(); };
    mine.ontrack = (e) => { track = e.track; try { e.receiver.jitterBufferTarget = 0; } catch { /* only a hint */ } };
    mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') lost(); };
    mine.ondatachannel = async ({ channel: via }) => {
      if (channel || pc !== mine) return; channel = via; via.addEventListener('close', lost);
      try { await by.prove(mine, via); } catch { lost(); return; } if (pc !== mine) return; clearTimeout(timer);
      via.addEventListener('message', (e) => { if (e.data !== 'bye' || pc !== mine) return; hang(); size(false); status = 'idle'; draw(); say('The Mac stopped sharing.'); });
      video.srcObject = new MediaStream([track]); video.play().catch(() => {}); saved.set(code); status = 'live'; fit(); draw(); say('Your Mac is on the office computer.');
    };
    timer = setTimeout(lost, 15000); if (status === 'asking' && !/reach it/.test(note)) { note = 'Found your Mac. Connecting…'; draw(); }
    try { await mine.setRemoteDescription({ type: 'offer', sdp: m.sdp.sdp }); await mine.setLocalDescription(); await gathered(mine); if (pc === mine) by.send(mine.localDescription, m.connectionId); } catch (e) { console.warn(e); lost(); }
  }
  draw();
  // A Mac that has been here before can come straight back. Nothing is contacted until there is a code, or while you are in another room.
  return { mesh, picture, video, get status() { return status; }, get code() { return code; }, get big() { return big; }, draw, moved(to) { here = to === 'office'; if (here) { if (saved.get() && !line) { code = saved.get(); listen(); } } else if (status !== 'live') { if (line) { line.close(); line = null; hang(); } if (status !== 'idle') { status = 'idle'; draw(); } } } };
}
