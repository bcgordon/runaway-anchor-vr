import * as THREE from 'three';
import { music as makeMusic } from '../music.js'; import { wall as makeWall } from '../wall.js'; import { panel, INK, picture, square } from '../panel.js';
import { wake } from '../plex.js';

// myStereo in the dream house: the record player and its little screen on the sideboard, the big screen over them for shows and movies, and the same music on a board that goes with you through every door.
// It is the player of the bar and its wall, with the same sign-in, so whoever has signed in there is signed in here.
const TV = { p: [.35, 1.75, 4.016], w: 2.24, h: 1.26 }, KEYS = TV.w * 191 / 2600, TALL = TV.h - KEYS, PAD = [.32, .2176], BOARD = [.94, .6392], LOW = .1065, DEN = [-.7, -2.95, -.7], V = (...a) => new THREE.Vector3(...a);
export function hifi({ rig, camera, strip, say, places, here, home, fly, flying, renderer }) {
  const plate = (w, h, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff, ...o })); m.userData = { kind: 'panel', size: [w, h], rows: [] }; return m; };
  // ---- in the living room
  const room = new THREE.Group(), tv = new THREE.Group(); room.name = 'myStereo'; tv.position.set(...TV.p); tv.rotation.y = Math.PI; const menu = plate(TV.w, TALL), keys = plate(TV.w, KEYS), film = plate(TV.w, TV.h); menu.position.y = KEYS / 2; keys.position.y = -TALL / 2; film.position.z = .006; Object.assign(film.userData, { shape: TV.w / TV.h, kind: 'film' }); film.renderOrder = 1; tv.add(menu, keys, film); room.add(tv);
  const wide = { menu, strip: keys, film }, off = plate(TV.w, TV.h, { transparent: true, opacity: 0, depthWrite: false }); off.userData.go = () => power(true); off.position.z = .004; tv.add(off);
  const pad = plate(...PAD), stand = new THREE.Group(); stand.position.set(-.16, .815, 3.8); stand.rotation.set(-.28, Math.PI, 0, 'YXZ'); pad.position.z = .0125; stand.add(pad); room.add(stand);
  const disc = new THREE.Group(), label = panel(256, 256); { const vinyl = panel(512, 512), g = vinyl.g; g.clearRect(0, 0, 512, 512); g.fillStyle = '#17120f'; g.beginPath(); g.arc(256, 256, 254, 0, 7); g.fill(); for (let r = 96; r < 250; r += 5) { g.strokeStyle = r % 35 < 5 ? '#0d0a08' : '#241d19'; g.lineWidth = 2; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } vinyl.done(); const a = new THREE.Mesh(new THREE.CircleGeometry(.15, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: vinyl.map })), b = new THREE.Mesh(new THREE.CircleGeometry(.056, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: label.map })); b.position.y = .0015; a.raycast = b.raycast = () => {}; disc.add(a, b); } disc.position.set(.44, .803, 3.86); room.add(disc);

  // ---- on the board that goes with you
  const board = new THREE.Group(), face = plate(...BOARD, { transparent: true, depthTest: false, depthWrite: false }), low = plate(BOARD[0], LOW, { transparent: true, depthTest: false, depthWrite: false, map: strip.map }); low.position.y = -(BOARD[1] + LOW) / 2 - .012; low.userData.rows = strip.rows; for (const m of [face, low]) { m.userData.floats = true; m.renderOrder = 60; } board.add(face, low); board.visible = false; rig.add(board);
  let wall = null, on = false; const music = makeMusic(pad, { say, hushVideo: () => wall?.hush(), ask: () => {} }); pad.userData.size = PAD; music.attach(face, BOARD); music.move('bar');
  function drawStrip() { const x = here()?.name === 'home'; strip.clear(INK.deep); let at = 24; const put = (t, w, go, o) => { strip.button(t, at, 22, w, 126, () => { go(); drawStrip(); }, { size: 50, ...o }); at += w + 22; }; if (!x) put('Back to the house', 460, () => { toggle(false); home(); }); put(flying() ? 'Land' : 'Fly', 220, () => { fly(); setTimeout(drawStrip, 60); }, { on: flying() }); strip.button('Close', 1500 - 24 - 260, 22, 260, 126, () => toggle(false), { size: 50 }); strip.done(); }
  // It comes to where you look, and follows only once you have turned well away from it.
  const eye = V(), way = V(), to = V(), away = V(); let chase = false;
  const spot = () => { eye.copy(camera.position); way.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0); if (way.lengthSq() < .02) way.set(0, 0, -1); way.normalize(); return to.copy(eye).addScaledVector(way, .98).setY(eye.y + (renderer.xr.isPresenting ? -.13 : .09)); }, look = () => { board.rotation.set(0, Math.atan2(eye.x - board.position.x, eye.z - board.position.z), 0); board.rotateX(-.1); };
  function toggle(yes = !board.visible) { board.visible = yes; if (yes) { wake(); board.position.copy(spot()); look(); chase = false; drawStrip(); say('The music.'); } else music.deaf(); }

  function power(yes) { on = yes; if (yes) { wall.turnTo('videos'); say('The screen is on.'); } else { wall.stop(); say('The screen is off.'); } }
  let down = false; // there is one like it in the basement. What moves and lights up is wherever you are
  let dressed = false, sleeve = null, spin = 0, angle = 0, wasAt = '';
  function wear() { const m = music.song, url = music.coverOf(m); label.clear('#c4703a'); label.g.fillStyle = '#e8b25a'; label.g.beginPath(); label.g.arc(128, 128, 84, 0, 7); label.g.fill(); const img = url && picture(url, () => { if (music.song === m) wear(); }); if (img) square(label.g, img, 0, 0, 256); label.g.fillStyle = '#17120f'; label.g.beginPath(); label.g.arc(128, 128, 9, 0, 7); label.g.fill(); label.done(); }
  wear();
  const front = (m) => m.visible && m.parent.visible;
  return {
    music, toggle, room, board, disc, get wall() { return wall; }, get on() { return on; }, power,
    fit(p) { p.solid.add(room); wall = makeWall({ ...wide, wide: TALL / TV.w * 2600, close: () => power(false), closes: 'Turn it off' }, { say, quietMusic: () => music.quiet(), ask: () => {} }); wake(); },
    boards: () => [...(board.visible ? [face, low] : []), ...(here().name === 'home' ? [pad, ...(on ? [menu, keys] : [off])] : [])].filter(front),
    point(list) { if (on) wall.point(list); },
    entered(name) { if (name !== wasAt) { if (wasAt === 'home') wall?.away(); wasAt = name; } if (board.visible) drawStrip(); },
    dress(seen) { // seen through a door from somewhere else, it only shows inside the doorway, like everything in the house
      if (dressed === seen && !seen) return; dressed = seen; room.traverse((m) => { if (m.material) Object.assign(m.material, { stencilWrite: seen, stencilFunc: seen ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc, stencilRef: 1 }); });
    },
    tick(t, dt, head) {
      const below = here().name === 'falls' || (here().name === 'home' && head.y < -.8); if (below !== down) { down = below; room.position.set(...(down ? DEN : [0, 0, 0])); room.updateMatrixWorld(true); }
      menu.visible = keys.visible = on; off.visible = !on; if (!on) film.visible = false; if (wall && on) wall.tick(t, head); if (music.song !== sleeve) { sleeve = music.song; wear(); } spin += ((music.playing ? 1 : 0) - spin) * Math.min(1, dt * 1.6); angle -= spin * 3.49 * dt; disc.rotation.y = angle;
      if (!board.visible) return; spot(); away.copy(board.position).sub(eye).setY(0); const off2 = away.angleTo(way), d = Math.hypot(away.x, away.z); if (off2 > 1.05 || d > 1.7 || d < .45 || Math.abs(board.position.y - to.y) > .5) chase = true; if (chase) { board.position.lerp(to, 1 - Math.exp(-dt * 6)); look(); if (board.position.distanceTo(to) < .04) chase = false; }
    },
  };
}
