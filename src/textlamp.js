import * as THREE from 'three';
import { heap } from './cheer.js'; import { canvas, texture } from './paint.js'; import { panel, INK } from './panel.js';
import { link, newCode, pretty, memory, gathered, farewell, ICE, TEXTS } from './link.js';

// The green lantern on the rug in the den, beside the television. It lights up when a text message reaches the visitor's own Mac, and stays lit until they press it. Whatever is playing goes on playing.
// A helper on the Mac (textlamp/) says so, over a connection of its own, the same way the office computer finds a Mac (src/link.js). All it ever sends is the one word 'ring': never who a message is from or what it says.
// It stands low, where it shows under the big screen as well as beside the television. A friend in the room sees the lantern, but not that it is lit or any of its card: nothing in this file is given to src/together.js.
// It is made here and takes the room's light as it goes, so it needs no bake.
const AT = [.28, .03, -1.13], SIZE = [.2, .34, .2], GREEN = new THREE.Color(0x52ff86), GLASS = new THREE.Color(0x1f5a38); // GLASS: with no light in it
const CARD = { p: [.45, 1.0, -.98], w: .72, h: .54 }, BEATS = 12, SOON = 6000, LATER = 30000; // BEATS: how long it swells and fades before it only glows, in seconds. SOON, LATER: how often it asks for the Mac, at first and in the end, in ms
const kept = memory('runaway-anchor-textlamp'), shift = (...p) => new THREE.Matrix4().setPosition(...p);

function soften(stops) { const [c, g] = canvas(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of stops) q.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return texture(c); }

// me: { say, camera, still(): less motion is asked for }
export function textLamp(place, me) {
  const root = new THREE.Group(), brass = heap(), [x, y, z] = AT, B = 0xc79a4c, turned = (pts, n = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n); root.name = 'textlamp'; root.position.set(...AT); place.group.add(root); (place.unseen ||= []).push(root); // the polished things don't mirror it
  brass.add(turned([[0, 0], [.078, 0], [.082, .012], [.076, .024], [.06, .034], [.056, .05], [0, .05]]), B); brass.add(turned([[.058, 0], [.066, .008], [.05, .03], [.024, .046], [.022, .058], [.03, .062], [0, .072]]), B, shift(0, .195, 0)); // the foot and the chimney
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; brass.add(new THREE.CylinderGeometry(.0028, .0028, .15, 6), B, shift(Math.cos(a) * .061, .122, Math.sin(a) * .061)); } for (const h of [.09, .155]) brass.add(new THREE.TorusGeometry(.061, .0028, 6, 40).rotateX(Math.PI / 2), B, shift(0, h, 0));
  brass.add(new THREE.TorusGeometry(.062, .003, 6, 30, Math.PI).scale(1, 1.75, 1), B, shift(0, .2, 0)); // the handle
  const body = new THREE.Mesh(brass.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); body.spot = new THREE.Vector3(x, y + .25, z); body.gain = 1.5; place.tint?.(body); body.material.color.copy(place.tone(body.spot)).multiplyScalar(body.gain); root.add(body);
  const add = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(o)); root.add(m); return m; }, shine = { color: GREEN, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
  const glass = add(turned([[.05, .048], [.056, .075], [.057, .12], [.054, .17], [.046, .197]]), {}), ember = add(new THREE.SphereGeometry(.0045, 10, 8), { color: 0xffc27a }); ember.position.set(0, .271, 0); // ember: a pilot light on top. It burns while the Mac is there
  const pool = add(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), { ...shine, map: soften([[0, .95], [.15, .62], [.45, .2], [1, 0]]) }); pool.position.y = .035; // on the rug, just over its tufts
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ ...shine, map: soften([[0, .9], [.14, .55], [.4, .15], [1, 0]]) })); halo.position.y = .12; halo.scale.setScalar(1.35); root.add(halo); pool.renderOrder = halo.renderOrder = 6;
  const size = new THREE.Vector3(...SIZE), box = new THREE.Mesh(new THREE.BoxGeometry(...SIZE), new THREE.MeshBasicMaterial({ visible: false })); box.position.set(x, y + SIZE[1] / 2, z); box.userData = { kind: 'lamp', wire: 'texts', size, press }; place.group.add(box); place.hits.push(box); place.solids.push([x - .08, z - .08, x + .08, z + .08]);

  // ---- the card over it, which is only there when you ask
  const ui = panel(960, 720), card = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w, CARD.h), new THREE.MeshBasicMaterial({ map: ui.map })); card.position.set(...CARD.p); card.visible = false; card.userData = { kind: 'panel', rows: ui.rows, size: [CARD.w, CARD.h] }; place.group.add(card); place.unseen.push(card);
  let code = kept.get(), status = 'off', note = '', line = null, pc = null, channel = null, timer = 0, gap = SOON, lit = false, since = 0, glow = 0, last = 0; // status: off, asking (the code is up, for the first time), waiting (for a Mac that has been here before), on
  function show(on) { card.visible = on; const l = place.hits, i = l.indexOf(card); if (on && i < 0) l.push(card); if (!on && i >= 0) l.splice(i, 1); if (!on) return; const h = me.camera.getWorldPosition(new THREE.Vector3()); card.rotation.y = Math.atan2(h.x - card.position.x, h.z - card.position.z); draw(); }
  function draw() {
    if (!card.visible) return; ui.clear(); ui.text('The text lamp', 48, 92, { size: 58, weight: 900, color: INK.gold });
    if (status === 'on') {
      ui.lines('Your Mac is listening. When a text reaches it, this lantern lights up green. Press it to put it out.', 48, 190, 864, { size: 46 }); ui.lines('Your Mac sends only that there is a new message, never who it is from or what it says.', 48, 420, 864, { size: 38, color: INK.soft });
      ui.button('Show me', 48, 586, 270, 90, () => { show(false); ring(); }, { size: 44, on: true }); ui.button('Turn it off', 338, 586, 310, 90, off, { size: 44 }); ui.button('Close', 668, 586, 244, 90, () => show(false), { size: 44 });
    } else {
      ui.lines(status === 'waiting' ? 'Open Text Lamp on your Mac. If it asks for a code, this is it:' : 'On your Mac, open Text Lamp and type this code:', 48, 180, 864, { size: 44 }); ui.text(pretty(code).split('').join(' '), 480, 400, { size: 118, weight: 900, align: 'center', color: INK.gold }); ui.lines(note || 'Waiting for your Mac…', 480, 490, 864, { size: 38, color: INK.soft, align: 'center' });
      ui.button(status === 'waiting' ? 'Turn it off' : 'Not now', 48, 586, 290, 90, off, { size: 44 }); ui.button('New code', 358, 586, 290, 90, () => { off(); begin(); }, { size: 44 }); ui.button('Close', 668, 586, 244, 90, () => show(false), { size: 44 });
    }
    ui.done();
  }
  function press() { if (lit) { lit = false; me.say('The text lamp is out.'); return; } if (status === 'off') begin(); else show(!card.visible); }
  function ring() { if (!lit) since = 0; lit = true; me.say('A new text message.'); }

  // ---- finding the Mac. Nothing is contacted until the lantern has been pressed once. After that it looks for the Mac each time you come into the den, and stays with it in the other rooms
  function begin() { code ||= newCode(); status = kept.get() ? 'waiting' : 'asking'; note = ''; listen(); show(true); me.say(`On your Mac, open Text Lamp and type ${pretty(code)}.`); }
  function off() { kept.set(''); code = ''; const old = pc; pc = null; farewell(old, channel); hang(); line?.close(); line = null; status = 'off'; lit = false; show(false); me.say('The text lamp is off.'); }
  function hang() { clearTimeout(timer); const old = pc; pc = channel = null; if (old) { old.onconnectionstatechange = null; old.close(); } }
  function listen() {
    line?.close(); gap = SOON; const mine = line = link(code, 'den', { pair: TEXTS, heard: (m) => { if (line === mine && m.connectionId === pc?.name && pc.signalingState === 'have-local-offer') answered(m.sdp.sdp); }, state(s) {
      if (line !== mine || status === 'on') return; note = s === 'off' ? 'Can’t reach the service that introduces the two. Trying again…' : s === 'taken' ? 'This lamp is on in another window.' : ''; draw(); if (s === 'on') offer(); } });
  }
  async function offer() { // again and again until the Mac answers, and less and less often
    hang(); if (!line) return; const by = line, mine = pc = new RTCPeerConnection(ICE), via = channel = mine.createDataChannel('code'); mine.name = `mc_${crypto.randomUUID().replace(/-/g, '')}`;
    mine.lost = (why) => { if (pc !== mine) return; hang(); if (status === 'on') { status = 'waiting'; gap = SOON; } note = why; draw(); timer = setTimeout(offer, 1500); }; mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') mine.lost(status === 'on' ? 'Lost your Mac. Waiting for it to come back…' : 'Found your Mac, but can’t reach it. Are both on the same Wi-Fi?'); }; via.addEventListener('close', () => mine.lost('Waiting for your Mac to come back…'));
    try { await mine.setLocalDescription(); await gathered(mine); } catch (e) { console.warn(e); } if (pc !== mine) return; by.send(mine.localDescription, mine.name); timer = setTimeout(offer, gap); gap = Math.min(LATER, gap * 1.3);
  }
  async function answered(sdp) {
    const mine = pc, via = channel, by = line; clearTimeout(timer); timer = setTimeout(() => mine.lost('Found your Mac, but can’t reach it. Are both on the same Wi-Fi?'), 15000);
    let early = false, sure = false; via.addEventListener('message', (e) => { if (pc !== mine || e.data !== 'ring') return; if (sure) ring(); else early = true; }); // early: the Mac was sure of us before we were sure of it
    try { await mine.setRemoteDescription({ type: 'answer', sdp }); await by.prove(mine, via); } catch { mine.lost('Your Mac didn’t answer properly. Trying again…'); return; } if (pc !== mine) return;
    clearTimeout(timer); sure = true; kept.set(code); const first = status === 'asking'; status = 'on'; note = ''; gap = SOON; draw(); if (first) me.say('The text lamp has found your Mac.'); if (early) ring();
  }
  addEventListener('pagehide', () => farewell(pc, channel)); // so that the Mac is free at once for the next visit
  return {
    root, box, card, glass, ember, ring, press, off, get status() { return status; }, get code() { return code; }, get lit() { return lit; }, get glow() { return glow; },
    moved(to) { if (to !== 'rec') { show(false); if (status === 'asking') off(); return; } if (code && !line) { status = 'waiting'; listen(); } },
    tick(t) { // every frame while you are in the den
      const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t; if (lit) since += dt; const to = !lit ? 0 : me.still() ? 1 : since < BEATS ? .56 - .44 * Math.cos(since * 2.6) : .85 + .15 * Math.cos((since - BEATS) * .9); glow += (to - glow) * Math.min(1, dt * 9); if (!lit && glow < .004) glow = 0;
      glass.material.color.copy(GLASS).multiply(body.material.color).lerp(GREEN, Math.min(1, glow * 1.1)); pool.material.opacity = .9 * glow; halo.material.opacity = glow; pool.visible = halo.visible = glow > 0; ember.visible = status === 'on';
    },
  };
}
