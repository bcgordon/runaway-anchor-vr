import * as THREE from 'three';
import { panel, INK } from '../panel.js';
import { FAST, BALL } from '../places/ball.js';
import { putter } from './putter.js';

// Playing the nine holes (the rules and the ball are in golf.js). In a headset there is a putter in your hand and a score card that A or X opens.
// On a screen you stand behind the ball, pull back from it and let go, and the card opens from a button on the page.
const V = (...a) => new THREE.Vector3(...a), W = 1000, H = 1230, WIDE = .62, TALL = WIDE * H / W;
// me: how to move about, from main.js. free(x, z): can you stand there? drift: walk there, on a screen. blink(f): do f behind closed eyes
export function play({ place, game, scene, camera, mine, say, me }) {
  const ui = panel(W, H), club = putter(), card = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, TALL), new THREE.MeshBasicMaterial({ map: ui.map })); scene.add(club.group); card.visible = false; card.userData = { kind: 'panel', size: [WIDE, TALL], rows: ui.rows }; card.name = 'score card';
  const near = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); near.userData = { kind: 'ball' }; place.group.add(near);
  for (const t of game.tees) { const m = new THREE.Mesh(new THREE.BoxGeometry(.68, .54, .12), near.material), size = V(.68, .54, .12); m.position.set(...t.p); m.rotation.y = t.ry; m.userData = { kind: 'tee', hole: t.n - 1, size }; place.group.add(m); place.hits.push(m); }
  const head = V(), at = V(), look = V(), spot = V(), last = V(); let hand = 'right', stowed = false, holder = null, pulling = null, stance = null, note = '', climbing = false, later = 0; // hand: which one the putter is in. holder: the controller or bare hand it is in now. stance: where you stand on a screen, while you are playing from there
  const list = (m, on) => { const i = place.hits.indexOf(m); if (on && i < 0) place.hits.push(m); if (!on && i >= 0) place.hits.splice(i, 1); }, here = () => me.room === place, done = () => game.card.every(Boolean);
  const words = () => `${note}${game.words()}`, tell = () => { say(words()); me.changed(); };

  // ---- the score card
  function draw() {
    ui.clear(); ui.g.font = '400 66px "Diplomata SC"'; ui.g.fillStyle = INK.gold; ui.g.textAlign = 'center'; ui.g.fillText('The Runaway Nine', W / 2, 100, W - 80); ui.lines(words(), W / 2, 176, W - 110, { size: 42, align: 'center' });
    if (me.inHeadset) ui.text('Point down beside the ball and swing. The grip button changes hands.', W / 2, 240, { size: 29, weight: 400, color: INK.soft, align: 'center' });
    game.holes.forEach((h, i) => { const x = 40 + i % 3 * 312, y = 268 + Math.floor(i / 3) * 172, on = h === game.hole, c = on ? INK.navy : INK.cream, got = game.card[i]; ui.box(x, y, 296, 156, on ? INK.gold : INK.lift, 20); ui.text(h.n, x + 24, y + 84, { size: 78, weight: 900, color: c }); ui.text(`Par ${h.par}`, x + 100, y + 48, { size: 32, color: c }); if (got) ui.text(got, x + 272, y + 84, { size: 78, weight: 900, color: on ? INK.navy : INK.gold, align: 'right' }); ui.text(h.name, x + 24, y + 134, { size: 29, color: c, max: 252 }); ui.zone(x, y, 296, 156, () => tee(i)); });
    const inn = game.s.in, all = done(); ui.button(all ? 'Play all nine again' : inn ? 'Next hole' : game.strokes ? 'To my ball' : 'To the tee', 40, 800, 920, 128, () => (all ? again() : inn ? tee(next()) : toBall()), { on: true, size: 60 });
    ui.button('This hole again', 40, 948, 452, 112, () => tee(game.hole.n - 1), { size: 46 }); ui.button('Back to the deck', 508, 948, 452, 112, () => { show(false); me.blink(() => me.home()); }, { size: 46 });
    if (me.inHeadset) { ui.button(stowed ? 'Take the putter' : `Putter in my ${hand === 'right' ? 'left' : 'right'} hand`, 40, 1080, 620, 112, () => { if (stowed) stowed = false; else hand = hand === 'right' ? 'left' : 'right'; draw(); }, { size: 42 }); ui.button('Close', 676, 1080, 284, 112, () => show(false), { size: 46 }); } else ui.button('Close', 40, 1080, 920, 112, () => show(false), { size: 46 });
    ui.done();
  }
  const next = () => { for (let i = 0; i < 9; i++) { const n = (game.hole.n + i) % 9; if (!game.card[n]) return n; } return 0; };
  function again() { game.card.fill(0); tee(0); }
  function show(on = !card.visible) { // in a headset it hangs in front of you. On a screen it comes up close
    card.visible = on; list(card, on); if (!on) { card.removeFromParent(); return; } draw(); const m = card.material;
    if (me.inHeadset) { place.group.add(card); camera.getWorldPosition(head); const a = me.heading; card.position.set(head.x - Math.sin(a) * .95, head.y - .16, head.z - Math.cos(a) * .95); card.rotation.set(-.14, a, 0, 'YXZ'); m.depthTest = true; m.transparent = false; card.renderOrder = 0; card.scale.setScalar(1); }
    else { camera.add(card); const free = me.free, tall = 2 * Math.tan(camera.fov * Math.PI / 360), d = Math.max(TALL / (tall * free * .94), WIDE / (tall * camera.aspect * .94)); card.position.set(0, tall * d * (1 - free) / 2, -d); card.rotation.set(0, 0, 0); m.depthTest = false; m.transparent = true; card.renderOrder = 50; }
  }

  // ---- where to stand
  function beside() { // in a headset: next to the ball, with the hole on the side your putter swings to
    const b = game.at(), s = hand === 'right' ? 1 : -1, { look: to } = game.stand(), d = to.sub(b).setY(0).normalize(); let pick = null;
    for (const [turn, away] of [[0, .62], [0, .5], [Math.PI, .62], [Math.PI, .5], [.5, .6], [-.5, .6], [1.1, .65], [-1.1, .65], [Math.PI / 2, .7], [-Math.PI / 2, .7], [0, .4]]) { const f = V(-d.z * s, 0, d.x * s).applyAxisAngle(V(0, 1, 0), turn), x = b.x - f.x * away, z = b.z - f.z * away; if (me.stands(x, z)) { pick = [x, z, Math.atan2(-f.x, -f.z)]; break; } }
    if (!pick) { const f = V(-d.z * s, 0, d.x * s); pick = [b.x - f.x * .55, b.z - f.z * .55, Math.atan2(-f.x, -f.z)]; } me.goTo(...pick); club.forget();
  }
  const lower = () => Math.atan((1 - me.free) * Math.tan(camera.fov * Math.PI / 360)); // looks down a little further, since the page's buttons cover the bottom of the view
  function behind(fast) { const { eye, look: to } = game.stand(innerWidth < 600 ? 2.1 : 1.75, innerWidth < 600 ? 1.6 : 1.35), d = to.sub(eye).normalize(); stance = eye.clone(); me.drift(eye, Math.atan2(-d.x, -d.z), Math.asin(d.y) - lower(), fast); }
  function toBall() { show(false); if (me.inHeadset) me.blink(beside); else behind(); }
  function tee(n) { show(false); note = ''; climbing = false; const go = () => { game.go(n); if (me.inHeadset) beside(); else behind(true); tell(); }; me.blink(go); }

  game.onEnd = (how) => { note = how === 'lost' ? 'Over the edge! Back where it was. ' : ''; climbing = false; if (!here()) return; tell(); if (card.visible) draw(); if (how === 'in') later = 1.1; else if (stance && !me.inHeadset) behind(); };
  // which way a pull on the ball would send it, on a screen
  const onScreen = () => { at.copy(game.at()).project(camera); return at.z > 1 ? null : [(at.x + 1) / 2 * innerWidth, (1 - at.y) / 2 * innerHeight]; };
  const pull = (e) => { const [x, y] = pulling, dx = x - e.clientX, dy = y - e.clientY, power = Math.min(1, Math.max(0, Math.hypot(dx, dy) - 12) / Math.min(230, innerHeight * .3)), { yaw, pitch } = me, k = Math.max(.35, Math.sin(-pitch)), fwd = -dy / k, wx = Math.cos(yaw) * dx - Math.sin(yaw) * fwd, wz = -Math.sin(yaw) * dx - Math.cos(yaw) * fwd; return { power, angle: game.heading(wx, wz) }; };
  const ready = () => game.s.still && !game.s.in;
  const it = {
    card, club, near, words, tee, toBall, show, get hand() { return hand; }, get stowed() { return stowed; }, get stance() { return stance; }, get pulling() { return !!pulling; }, get open() { return card.visible; }, onScreen,
    arrived() { note = ''; stance = null; if (me.inHeadset) show(true); else { behind(); tell(); } }, // out of the bottle: the card in a headset, the first tee on a screen
    left() { show(false); club.group.visible = false; holder = null; stance = null; pulling = null; later = 0; game.aim(0, 0); },
    swings: (h) => holder === h && club.down,
    grip(h) { const side = h.src?.handedness; if (!h.src?.gamepad || !side || side === 'none') return; if (side !== hand) { hand = side; stowed = false; } else stowed = !stowed; club.forget(); if (card.visible) draw(); }, // the grip: takes the putter in this hand, or puts it away
    // on a screen: true if this press is a pull on the ball
    press(e) { if (me.inHeadset || !here() || card.visible || !ready()) return false; const p = onScreen(); if (!p || Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 46 || camera.getWorldPosition(head).distanceTo(game.at()) > 5) return false; pulling = p; return true; },
    drag(e) { const p = pull(e); game.aim(p.angle, p.power); },
    letGo(e) { const p = e && pull(e); pulling = null; game.aim(0, 0); if (p?.power > .02) { note = ''; game.putt(p.angle, .35 + (FAST - .35) * p.power ** 1.35); tell(); } },
    moved: () => { club.forget(); }, walk() { stance = null; },
    tick(dt, hands) {
      if (!here()) { if (club.group.visible) it.left(); return; }
      const b = game.at(), can = ready() && !me.busy; camera.getWorldPosition(head); near.position.copy(b); near.scale.setScalar(Math.max(.13, .035 * head.distanceTo(b))); list(near, can); if (later && !me.busy) { later -= dt; if (later <= 0) { later = 0; show(true); } }
      if (!me.inHeadset) { club.group.visible = false; holder = null;
        if (stance && !me.drifting) { if (stance.distanceTo(head) > .3) stance = null; else if (!game.s.still && !me.dragging) { if (game.hole.n === 9 && game.s.pipe && !climbing) { climbing = true; const eye = V(5.6, 1.35, -10.4), d = V(1.1, 1.75, -13.9).sub(eye).normalize(); stance = eye.clone(); me.drift(eye, Math.atan2(-d.x, -d.z), Math.asin(d.y)); } // up the lighthouse: step aside to see it go up in the lift, down the chute and into the cup
          else if (!climbing) { look.subVectors(b, head); me.follow(Math.atan2(-look.x, -look.z), Math.min(.5, Math.atan2(look.y, Math.hypot(look.x, look.z)) + .12) - lower(), dt); } } }
        return; }
      const h = stowed ? null : hands.find((q) => q.src?.gamepad && q.src.handedness === hand && q.c.visible && !me.full(q)); if (holder !== h) { holder = h || null; club.forget(); } if (!h) { club.group.visible = false; game.aim(0, 0); return; }
      if (last.distanceToSquared(me.origin) > 1e-8) club.forget(); last.copy(me.origin); if (!mine.palm(h.c, spot)) h.c.getWorldPosition(spot);
      const hit = club.tick(dt, spot, h.c, can ? b : null, me.tone); if (hit) { note = ''; game.putt(game.heading(hit.x, hit.z), hit.speed); h.src.gamepad.hapticActuators?.[0]?.pulse?.(Math.min(1, .3 + hit.speed * .15), 45); game.aim(0, 0); tell(); return; }
      const dx = b.x - club.head.x, dz = b.z - club.head.z, l = Math.hypot(dx, dz), lined = can && club.down && l < .32 && l > BALL; if (!lined) { game.aim(0, 0); return; } const side = Math.sign(dx * club.face.x + dz * club.face.z) || 1; game.aim(game.heading(club.face.x * side, club.face.z * side), .28); // a few dots show where the face is looking
    },
  };
  draw(); return it;
}
