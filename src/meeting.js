import * as THREE from 'three';
import { ICE, gathered } from './link.js'; import { INK } from './panel.js';

// Your Mac on the big screen in the bar, to look at something together, such as next season's menu. It is the same Mac as on the office computer (src/computer.js), on one more screen.
// It begins with only you seeing it. Nobody else does until you press Share, a sign over the picture says who can for as long as they can, and it ends when you stop it, turn to something else, or leave the bar. They can look, and that is all: nothing goes the other way.
// The picture doesn't go through your headset, which would have to pack it again for everybody. The Mac sends it to each of them by itself (src/mac.js). What goes through here is only the introduction: the Mac's offer, and their answer, as words in the visit you already share. So nobody else is asked to pass them on, and the code of your Mac is never told.
export const MOST = 4; // how many can look on
const HEAD = 170, PATIENCE = 20000, TRIES = 2, SDP = 30000; // HEAD: the band over the picture with the sign in it, in the drawing's own units. PATIENCE: how long somebody's picture may take to come, in ms. TRIES: how often it is tried by itself. SDP: the longest an offer or an answer may be

// crowd: who is with you. all: { id, name, near, can }, near for in the bar with you and can for a page that knows how. An id may be 0. send(id, message). mac(): the computer, once there is one. inBar(): whether you are. unveil(): takes away what hangs in front of the screen
export function meeting(place, { wall, mac, crowd, inBar, unveil, say }) {
  const [w, h] = place.menu.userData.size, pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial()); pane.name = 'mac'; pane.visible = false; place.menu.add(pane); const tall = h * (1 - HEAD / 1800); pane.position.set(0, (tall - h) / 2, .005);
  let view = 'mine', shared = false, theirs = null, count = 0, was = 'menu', shown = null, size = 0, seen = '', plugged = null; const viewers = new Map(); // view: whose Mac is on your screen, 'mine' or 'theirs'. viewers: who may see yours, { name, n, on, at, tries, bad }, n for this try. theirs: { id, n, who, pc, video, map, on, bad }, the one that somebody is showing you. was: what your screen showed before that. shown: the one the pane has on it
  const name = (p) => p.name || 'Your friend', low = (n) => (n === 'Your friend' ? 'your friend' : n), list = (all) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`), live = () => mac()?.status === 'live', on = () => wall.on === 'mac', refresh = () => { if (on()) wall.refresh(); };
  const others = () => crowd.all.filter((p) => p.near), able = () => others().filter((p) => p.can && !viewers.has(p.id)).slice(0, MOST - viewers.size); // able: who could be shown it, and isn't yet
  const toMac = (what, n, more) => mac()?.word({ type: 'viewer', do: what, n, ...more }), tell = (id, what, n, more) => crowd.send(id, { type: 'desk', do: what, n, ...more });

  // ---- yours, for them
  function changed() { if (shared && !live()) stop(); if (view === 'mine') refresh(); }
  function begin() { const m = mac(); if (!m) return; m.raise(true, 'wall'); if (m.status === 'idle') m.ask(); }
  const lower = () => { stop(); mac()?.raise(false, 'wall'); };
  function open(id) { const v = viewers.get(id); if (v.n) toMac('close', v.n); Object.assign(v, { n: ++count, on: false, bad: false, at: performance.now(), tries: v.tries + 1 }); toMac('open', v.n); }
  function share() { // with everybody who is here now. Whoever comes later sees nothing until you press it again
    if (!live() || !mac().shares || !on() || view !== 'mine' || !inBar()) return; for (const [id, v] of viewers) if (v.bad) { v.tries = 0; open(id); } for (const p of able()) { viewers.set(p.id, { name: name(p), n: 0, tries: 0 }); open(p.id); } if (!viewers.size) return;
    shared = true; mac().sharing = stop; mac().draw(); say(`${list([...viewers.values()].map((v) => v.name))} can see your Mac now.`);
  }
  function cut(id) { const v = viewers.get(id); viewers.delete(id); toMac('close', v.n); tell(id, 'stop', v.n); }
  function stop() { if (!shared) return; shared = false; for (const id of [...viewers.keys()]) cut(id); toMac('none', 0); const m = mac(); m.sharing = null; m.draw(); say('Only you can see your Mac now.'); }
  function fromMac(m) { // its offer to one of them
    if (m.type !== 'viewer') return; const [id, v] = [...viewers].find(([, q]) => q.n === m.n) || []; if (!shared || !v) return; if (m.do === 'offer' && typeof m.sdp === 'string' && m.sdp.length < SDP) tell(id, 'offer', v.n, { sdp: m.sdp }); if (m.do === 'failed') failed(id);
  }
  function failed(id) { const v = viewers.get(id); if (v.bad) return; if (v.tries < TRIES) { open(id); return; } v.bad = true; v.on = false; toMac('close', v.n); refresh(); }

  // ---- theirs, for you
  async function look(id, m) {
    const p = crowd.all.find((q) => q.id === id); if (!p?.near || !inBar()) { tell(id, 'no', m.n); return; } // you have just gone
    const again = theirs?.id === id, turned = again && !(on() && view === 'theirs'); shut(); const pc = new RTCPeerConnection(ICE), video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), map = new THREE.VideoTexture(video), t = theirs = { id, n: m.n, who: name(p), pc, video, map, on: false, bad: false }; map.colorSpace = THREE.SRGBColorSpace;
    const bad = () => { if (theirs !== t || t.bad) return; t.bad = true; t.on = false; tell(id, 'failed', t.n); if (view === 'theirs') refresh(); };
    pc.ontrack = (e) => { try { e.receiver.jitterBufferTarget = 0; } catch { /* only a hint */ } video.srcObject = new MediaStream([e.track]); video.play().catch(() => {}); }; pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) bad(); };
    video.addEventListener('resize', () => { if (theirs !== t || t.bad) return; if (!t.on) { t.on = true; tell(id, 'seen', t.n); } if (view === 'theirs') refresh(); });
    if (turned) wall.redraw(); else { if (!again) { say(`${t.who} is showing you their Mac on the big screen.`); unveil(); } turn(); } // turned: you had gone back to the menu, and stay there
    try { await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(); await gathered(pc); if (theirs === t) tell(id, 'answer', t.n, { sdp: pc.localDescription.sdp }); } catch (e) { console.warn(e); bad(); }
  }
  function turn() { if (view === 'mine' && on()) { lower(); was = 'menu'; } else if (!on()) was = wall.on; view = 'theirs'; if (on()) wall.refresh(); else wall.turnTo('mac'); } // to the one they are showing you
  function shut() { const t = theirs; theirs = null; if (!t) return; t.pc.onconnectionstatechange = null; t.pc.close(); t.video.srcObject = null; t.map.dispose(); if (shown === t) { shown = null; pane.visible = false; } } // the last picture goes too
  function over() { const { who } = theirs, saw = on() && view === 'theirs'; shut(); if (saw) { wall.turnTo(was); say(`${who} has stopped showing their Mac.`); } else wall.redraw(); }

  function fit() { // whole, under the sign
    const m = mac(), v = view === 'theirs' ? theirs?.on && theirs.video : live() && m.video; pane.visible = !!v && on(); if (!pane.visible) { shown = null; return; } shown = view === 'theirs' ? theirs : m;
    const map = view === 'theirs' ? theirs.map : m.film; if (pane.material.map !== map) { const first = !pane.material.map; pane.material.map = map; if (first) pane.material.needsUpdate = true; } const a = v.videoWidth / v.videoHeight || 1.6, k = Math.min(w / a, tall); size = a; pane.scale.set(k * a, k, 1);
  }
  return {
    pane, crowd, share, stop, get shared() { return shared; }, get viewers() { return viewers; }, get theirs() { return theirs; }, get view() { return view; }, get ready() { return !!mac(); },
    // for the wall (src/wall.js). enter and leave: the screen turns to this, or to something else
    press() { if (!on()) { view = 'mine'; wall.turnTo('mac'); } else if (view === 'theirs') { view = 'mine'; begin(); wall.refresh(); } },
    get other() { return theirs && !(on() && view === 'theirs') ? { label: `See ${low(theirs.who)}’s Mac`, go: turn } : null; },
    enter() { if (view === 'mine') { begin(); say(live() ? 'Your Mac is on the big screen. Only you can see it.' : 'Your Mac.'); } },
    leave() { if (view === 'mine') lower(); view = 'mine'; pane.visible = false; shown = null; },
    draw(ui) {
      const { W, H, g } = ui, m = mac(), right = (t, max) => ui.text(t, W - 60, 110, { size: 58, weight: 400, align: 'right', color: INK.soft, max }); ui.clear(INK.deep);
      if (view === 'theirs') { ui.text(`${theirs.who}’s Mac`, 60, 116, { size: 84, weight: 900, color: INK.gold, max: 1700 }); right('To look at', 700); if (!theirs.on) ui.lines(theirs.bad ? `The picture from ${low(theirs.who)}’s Mac can’t reach you. Trying again…` : 'The picture is on its way…', W / 2, H / 2, 2000, { size: 90, align: 'center' }); }
      else if (m.status === 'idle') { ui.text('Your Mac', W / 2, 560, { size: 130, weight: 900, color: INK.gold, align: 'center' }); ui.lines('Put its screen up here. Only you see it, until you press Share.', W / 2, 700, 2100, { size: 80, align: 'center' }); ui.button('Connect my Mac', W / 2 - 560, 860, 1120, 240, m.ask, { size: 110, on: true }); }
      else if (m.status === 'asking') {
        ui.text('On your Mac, open this page in Chrome:', W / 2, 330, { size: 90, weight: 400, align: 'center' }); ui.text(m.address, W / 2, 470, { size: 100, weight: 900, align: 'center', color: INK.gold, max: W - 120 }); ui.text('Type this code, then press Share my screen:', W / 2, 700, { size: 90, weight: 400, align: 'center' }); ui.text(m.spelled, W / 2, 1010, { size: 260, weight: 900, align: 'center', color: INK.gold }); ui.lines(m.note || 'Waiting for your Mac…', W / 2, 1200, 2300, { size: 76, align: 'center', color: INK.soft });
        ui.button('Not now', W / 2 - 640, 1440, 610, 190, m.putAway, { size: 84 }); ui.button('New code', W / 2 + 30, 1440, 610, 190, m.renew, { size: 84 });
      } else if (shared) { // the sign. It names everybody the picture is on its way to, whether or not it is there yet
        const all = [...viewers.values()], out = all.filter((v) => v.bad).map((v) => v.name), see = all.filter((v) => !v.bad).map((v) => v.name); g.fillStyle = INK.red; g.fillRect(0, 0, W, HEAD); ui.text(see.length ? `SHARED: ${list(see)} can see this` : `SHARED, but the picture can’t reach ${low(list(out))}`, 60, 116, { size: 84, weight: 900, max: out.length && see.length ? 1500 : W - 120 }); if (out.length && see.length) ui.text(`It can’t reach ${list(out)}`, W - 60, 110, { size: 58, weight: 400, align: 'right', max: 900 });
      } else { const old = others().filter((p) => !p.can).map(name); ui.text('Only you can see this', 60, 116, { size: 84, weight: 900, color: INK.gold }); if (!m.shares) right('To share it, refresh the page on your Mac', 1400); else if (old.length) right(`${list(old)} must refresh the page before you can share`, 1450); }
      fit(); ui.done();
    },
    keys(ui, x) { // the buttons under the picture, from x on
      if (view === 'theirs' || !live()) return; const y = 22, t = 147, more = able(), bad = [...viewers.values()].filter((v) => v.bad), first = more[0] && low(name(more[0])), wait = more.length + bad.length; ui.button('Disconnect', 2220, y, 350, t, mac().putAway, { size: 56 });
      if (shared) { ui.button('Stop sharing', x, y, 480, t, stop, { size: 68, on: true }); if (wait) ui.button(wait > 1 ? `Add ${wait} more` : first ? `Add ${first}` : 'Try again', x + 500, y, 400, t, share, { size: 58 }); }
      else if (more.length && mac().shares) ui.button(more.length > 1 ? `Share with all ${more.length}` : `Share with ${first}`, x, y, 700, t, share, { size: 66, on: true }); else if (!others().length) ui.text('Nobody else is in the bar', x + 20, 118, { size: 56, weight: 400, color: INK.soft });
    },
    heard(m, id) {
      if (!Number.isInteger(m.n)) return; const v = viewers.get(id), sdp = typeof m.sdp === 'string' && m.sdp.length < SDP;
      if (m.do === 'offer') { if (sdp) look(id, m); return; } if (m.do === 'stop') { if (theirs?.id === id && theirs.n === m.n) over(); return; }
      if (!shared || v?.n !== m.n) { if (m.do === 'failed') tell(id, 'stop', m.n); return; } if (m.do === 'answer' && sdp) toMac('answer', v.n, { sdp: m.sdp }); if (m.do === 'seen') { v.on = true; v.tries = 0; } if (m.do === 'failed') failed(id); if (m.do === 'no') { cut(id); if (!viewers.size) stop(); refresh(); }
    },
    tick() { // every frame
      const m = mac(), now = performance.now(); if (m && plugged !== m) { plugged = m; m.onChange(changed); m.onWord(fromMac); wall.redraw(); }
      const who = others(), gone = (id) => !inBar() || !who.some((p) => p.id === id); if (on() && !inBar()) wall.turnTo('menu', true); if (theirs && gone(theirs.id)) over(); // you have left the bar, or they have
      if (shared) { for (const [id, v] of [...viewers]) if (gone(id)) { cut(id); refresh(); } else if (!v.on && !v.bad && now - v.at > PATIENCE) failed(id); if (!viewers.size) stop(); }
      const key = who.map((p) => `${p.id} ${p.name} ${p.can}`).join('|'); if (key !== seen) { seen = key; refresh(); } if (pane.visible && shown.video.videoWidth && Math.abs(shown.video.videoWidth / shown.video.videoHeight - size) > .001) fit();
    },
  };
}
