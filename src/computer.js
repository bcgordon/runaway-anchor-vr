import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { link, newCode, pretty, memory, gathered, farewell, ICE } from './link.js';

// The screen of the visitor's own Mac, sent from the Mac page (mac.html). It shows on the computer on the office desk, and on the one at the captain's table in the bar (src/tablemac.js), which is the same Mac on another screen, and on the big screen there (src/meeting.js).
// Its picture is only ever drawn here, and nothing in this file tells a friend about it. Others see it only if you press Share under the big screen, and then the Mac sends it to them itself.
const saved = memory('runaway-anchor-mac'), W = 1300, STRIP = 74; // STRIP: the row of buttons under the picture
// keyboard: the window in the desk or the table onto your real one (desk.js). can: this headset has one. adjusting: the tabs to turn, tilt and size it are out.
export function computer(place, { say, keyboard = {} }) {
  const video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), film = new THREE.VideoTexture(video), glass = new THREE.MeshBasicMaterial({ map: film }), screens = []; film.colorSpace = THREE.SRGBColorSpace;
  let code = saved.get(), status = 'idle', line = null, pc = null, channel = null, timer = 0, room = '', note = '', shares = false, tell = () => {}, words = () => {}; // status: idle, asking (the code is up), live. shares: the page on the Mac knows how to send its picture to others as well
  const raised = new Set(); let sharing = null; // raised: the screens in the bar that are up. sharing: for as long as others can see it, what stops that

  const address = () => `${location.host}${location.pathname.replace(/[^/]*$/, '')}mac`.replace(/^www\./, '');
  const here = () => room === 'office' || raised.size > 0; // there is a screen for it where you are
  // One screen it is on. art: what that shows with no Mac. grow(big): makes it bigger, or as it was. hide: puts it out of sight with the Mac still on it, where it can do that
  function screen(mesh, { art, grow, hide }) {
    const { width: w, height: h } = mesh.geometry.parameters, H = Math.round(W * h / w), ui = panel(W, H), picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glass), me = { mesh, picture, big: false, fit, draw, size(on) { me.big = on; grow(on); draw(); } };
    mesh.material.map = ui.map; mesh.material.transparent = false; mesh.material.needsUpdate = true; mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; picture.position.set(0, STRIP / H * h / 2, .002); mesh.add(picture);
    function fit() { const a = video.videoWidth / video.videoHeight || 1.6, th = h * (1 - STRIP / H), s = Math.min(w / a, th); picture.scale.set(s * a, s, 1); }
    function draw() {
      ui.clear(INK.deep); picture.visible = status === 'live';
      if (status === 'idle') { ui.g.fillStyle = '#0f3346'; ui.g.fillRect(0, 0, W, H); if (art) ui.g.drawImage(art, 0, -84, W, H); ui.button('Connect my Mac', W / 2 - 230, H - 104, 460, 84, ask, { size: 44 }); }
      if (status === 'asking') {
        ui.text('On your Mac, open this page in Chrome:', W / 2, 110, { size: 50, weight: 400, align: 'center' }); ui.text(address(), W / 2, 190, { size: 52, weight: 900, align: 'center', color: INK.gold, max: W - 60 });
        ui.text('Type this code, then press Share my screen:', W / 2, 300, { size: 50, weight: 400, align: 'center' }); ui.text(pretty(code).split('').join(' '), W / 2, 470, { size: 150, weight: 900, align: 'center', color: INK.gold }); ui.text(note || 'Waiting for your Mac…', W / 2, 570, { size: 42, weight: 400, align: 'center', color: INK.soft });
        ui.button('Not now', W / 2 - 330, H - 122, 310, 90, putAway, { size: 44 }); ui.button('New code', W / 2 + 20, H - 122, 310, 90, renew, { size: 44 });
      }
      if (status === 'live') { // a row of buttons, in the middle
        const row = [sharing ? ['stop', 'Stop sharing', 260, () => sharing()] : ['grow', me.big ? 'Smaller' : 'Bigger', 200, () => me.size(!me.big)], keyboard.can && ['keys', keyboard.open ? 'Hide my keyboard' : 'See my keyboard', sharing ? 340 : 360, keyboard.press], keyboard.can && keyboard.open && ['adjust', keyboard.adjusting ? 'Done' : 'Adjust window', sharing ? 280 : 300, keyboard.adjust], hide && ['hide', 'Hide', 130, hide], ['away', hide ? 'Disconnect' : 'Put away', 230, putAway]].filter(Boolean); let x = (W + 16 - row.reduce((n, [, , wide]) => n + wide + 16, 0)) / 2;
        for (const [name, label, wide, go] of row) { ui.button(label, x, H - STRIP + 8, wide, STRIP - 14, go, { size: 38, on: name === 'stop' || (name === 'adjust' && keyboard.adjusting) }); ui.rows.at(-1).name = name; x += wide + 16; }
      }
      ui.done();
    }
    screens.push(me); fit(); draw(); return me;
  }
  const draw = () => { for (const s of screens) s.draw(); tell(); }, fit = () => { for (const s of screens) s.fit(); }, small = () => { for (const s of screens) if (s.big) s.size(false); }; video.addEventListener('resize', fit);
  function ask() { if (!code) code = newCode(); note = ''; status = 'asking'; listen(true); draw(); say(`On your Mac, open ${address()} and type ${pretty(code)}.`); }
  function putAway() { keyboard.shut?.(); const old = pc; pc = null; farewell(old, channel); hang(); line?.close(); line = null; small(); status = 'idle'; draw(); say('The Mac is put away.'); }
  function renew() { saved.set(''); code = ''; ask(); }
  function hang() { clearTimeout(timer); shares = false; const old = pc; pc = channel = null; if (old) { old.onconnectionstatechange = old.ontrack = null; old.close(); } video.srcObject = null; }
  // Listens for the Mac, which keeps offering its picture until it is answered.
  function listen(fresh) {
    if (line && !fresh) return; line?.close(); const mine = line = link(code, 'office', { heard: (m) => { if (line === mine) offered(m); }, state(s) { if (line !== mine) return; note = s === 'off' ? 'Can’t reach the service that introduces the two. Trying again…' : s === 'taken' ? 'This code is open in another window.' : ''; if (status === 'asking') draw(); } });
  }
  async function offered(m) {
    if (status === 'live' && pc?.connectionState === 'connected') return; hang(); const mine = pc = new RTCPeerConnection(ICE), by = line; let track = null;
    const lost = () => { if (pc !== mine) return; const was = status === 'live'; hang(); small(); status = here() ? 'asking' : 'idle'; note = was ? 'Lost the Mac. Waiting for it to come back…' : 'Found your Mac, but can’t reach it. Look at the Mac.'; draw(); };
    mine.ontrack = (e) => { track = e.track; try { e.receiver.jitterBufferTarget = 0; } catch { /* only a hint */ } };
    mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') lost(); };
    mine.ondatachannel = async ({ channel: via }) => {
      if (channel || pc !== mine) return; channel = via; via.addEventListener('close', lost); const early = []; let proven = false; via.addEventListener('message', (e) => { if (proven) hear(e.data); else early.push(e.data); }); // the first is the proof itself. What comes right behind it waits until that has been checked
      const hear = (d) => { if (pc !== mine) return; if (d === 'bye') { hang(); small(); status = 'idle'; draw(); say('The Mac stopped sharing.'); return; } let m; try { m = JSON.parse(d); } catch { return; } if (m?.type === 'mac') { shares = !!m.can?.includes?.('viewer'); draw(); } else if (m && typeof m === 'object') words(m); };
      try { await by.prove(mine, via); } catch { lost(); return; } if (pc !== mine) return; clearTimeout(timer);
      video.srcObject = new MediaStream([track]); video.play().catch(() => {}); saved.set(code); status = 'live'; fit(); draw(); say(raised.size ? 'Your Mac is on the screen in front of you.' : 'Your Mac is on the office computer.'); proven = true; early.splice(0).slice(1).forEach(hear);
    };
    timer = setTimeout(lost, 15000); if (status === 'asking' && !/reach it/.test(note)) { note = 'Found your Mac. Connecting…'; draw(); }
    try { await mine.setRemoteDescription({ type: 'offer', sdp: m.sdp.sdp }); await mine.setLocalDescription(); await gathered(mine); if (pc === mine) by.send(mine.localDescription, m.connectionId); } catch (e) { console.warn(e); lost(); }
  }
  // A Mac that has been here before can come straight back. Nothing is contacted until there is a code, or while there is no screen for it where you are.
  function attend() { if (here()) { if (saved.get() && !line) { code = saved.get(); listen(); } } else if (status !== 'live') { if (line) { line.close(); line = null; hang(); } if (status !== 'idle') { status = 'idle'; draw(); } } }
  // the one on the office desk
  const mesh = place.monitor, home = mesh.position.clone(), out = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion); place.hits.push(mesh);
  const desk = screen(mesh, { art: mesh.material.map.image, grow(big) { mesh.scale.setScalar(big ? 1.6 : 1); mesh.position.copy(home); if (big) { mesh.position.y = 1.36; mesh.position.addScaledVector(out, .1); } } });
  return { mesh, picture: desk.picture, video, screen, ask, draw, STRIP: STRIP / W, get status() { return status; }, get code() { return code; }, get big() { return desk.big; }, moved(to) { room = to; attend(); if (status === 'live') draw(); }, raise(on, who = 'table') { if (on) raised.add(who); else raised.delete(who); attend(); }, film, putAway, renew, get address() { return address(); }, get spelled() { return pretty(code).split('').join(' '); }, get note() { return note; }, get shares() { return shares; }, onChange(f) { tell = f; }, onWord(f) { words = f; }, word(m) { if (status === 'live' && channel?.readyState === 'open') channel.send(JSON.stringify(m)); }, set sharing(f) { sharing = f; } }; // raise: a screen in the bar is up, or has gone. word, onWord: to the page on the Mac, and from it. STRIP: how tall the row of buttons is, for each metre of width
}
