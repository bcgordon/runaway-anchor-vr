import * as THREE from 'three';
import { panel, picture, INK } from './panel.js';
import { plex, onPlex, signIn, cancel, signOut, wake, art, hasArt } from './plex.js';
import { library, name, under, done, code, spelled } from './library.js';
import { FILM } from './house.js';

// The two tabs on top of the bartender's screen: Music, which is src/music.js, or Movies & TV, which is this.
// You look for something here, and it plays on the big screen (src/wall.js). It keeps its own place in the library, so you can look for the next thing while something is on. The bar underneath works what is playing.
const W = 1500, H = 1020, TAB = 150, ROWS = 5;
export function remote(screen, wall, { unveil }) { // unveil: takes up the wall that may be hanging over the big screen (src/cover.js)
  const ui = panel(W, H), top = panel(W, TAB), [w, h] = screen.userData.size, music = { map: screen.material.map, rows: screen.userData.rows }; let on = 'music', soon = 0;
  const high = w * TAB / W, y = h / 2 + .012 + high / 2, tabs = new THREE.Mesh(new THREE.PlaneGeometry(w, high), new THREE.MeshBasicMaterial({ map: top.map })), back = new THREE.Mesh(new THREE.BoxGeometry(w + .04, high + .022, .02), new THREE.MeshBasicMaterial({ color: 0x3c2214 }));
  tabs.material.color = screen.material.color; tabs.position.set(0, y, 0); tabs.userData = { kind: 'panel', rows: top.rows, size: [w, high] }; back.position.set(0, y, -.013); screen.add(back, tabs); // the same colour as the screen, so that it dims with it
  const lib = library({ per: () => ROWS * 2, play: watch, draw });
  function watch(m) { unveil(); wall.put(m); }
  function turnTo(what) { on = what; const s = on === 'music' ? music : ui; screen.material.map = s.map; screen.userData.rows = s.rows; top.clear(INK.deep); [['music', 'Music'], ['videos', 'Movies & TV']].forEach(([k, label], i) => top.button(label, 20 + i * 740, 15, 720, 120, () => { if (on !== k) turnTo(k); }, { on: on === k, size: 72 })); top.done(); if (on === 'videos') begin(); }
  function begin() { wake(); if (plex.status === 'in' && !lib.tabs.length) lib.open(); draw(); }
  onPlex(() => { if (plex.status !== 'in') lib.close(); else if (on === 'videos' && !lib.tabs.length) lib.open(); draw(); }); wall.onChange(draw);

  // ---- drawing
  const again = () => { clearTimeout(soon); soon = setTimeout(draw, 150); };
  function still(m, x, y, pw, ph) { // the picture that goes with something, cut to fit
    const t = m.type === 'episode' && ph > pw ? m.grandparentThumb || m.thumb : m.thumb || m.parentThumb || m.grandparentThumb, img = hasArt(t) && picture(art(t, Math.round(pw * 1.5), Math.round(ph * 1.5)), again); ui.box(x, y, pw, ph, INK.navy, 6); if (!img) return;
    const s = Math.max(pw / img.width, ph / img.height), a = pw / s, b = ph / s; ui.g.drawImage(img, (img.width - a) / 2, (img.height - b) / 2, a, b, x, y, pw, ph);
  }
  function drawTop(list) {
    if (lib.deep) { const n = list.of?.next; ui.button('Back', 30, 28, 180, 100, lib.back, { size: 46 }); ui.text(list.title, 236, 95, { size: 50, weight: 900, max: n ? 560 : 1230 }); if (n) ui.button(`${n.viewOffset ? 'Go on with' : 'Play'} ${[code(n), n.title].filter(Boolean).join(': ')}`, 820, 28, 650, 100, () => watch(n), { size: 40, on: true }); return 150; }
    let x = 30; lib.tabs.forEach((t, i) => { const wide = t.title.length > 8 ? 420 : 220; ui.button(t.title, x, 28, wide, 100, () => lib.pickTab(i), { on: i === lib.tab, size: 44 }); x += wide + 14; }); ui.button('Sign out', W - 230, 28, 200, 100, signOut, { size: 42 });
    const libs = lib.tabs[lib.tab]?.lists || []; if (libs.length < 2) return 150; const wide = Math.min(340, (W - 60 - 12 * (libs.length - 1)) / libs.length); libs.forEach((l, i) => ui.button(l.title, 30 + i * (wide + 12), 142, wide, 84, () => lib.pickTab(lib.tab, i), { on: i === (lib.tabs[lib.tab].at || 0), size: 38 })); return 240;
  }
  function drawList(list, y0) {
    const n = Math.ceil(list.total / (ROWS * 2)), wide = n > 1 ? 1230 : W - 60, cw = (wide - 14) / 2, step = (770 - y0) / ROWS, ph = step - 22;
    if (list.spelling) { const tall = (770 - y0) / 5; list.letters.slice(0, 40).forEach((c, i) => ui.button(c.title, 30 + i % 8 * 154, y0 + (i >> 3) * tall, 142, tall - 12, () => lib.turn(Math.floor(c.at / (ROWS * 2))), { size: 60 })); }
    else list.items.slice(0, ROWS * 2).forEach((m, i) => { // across, then down
      const x = 30 + i % 2 * (cw + 14), y = y0 + (i >> 1) * step, pw = Math.round(m.type === 'episode' && !list.mixed ? ph * 16 / 9 : ph * 2 / 3), seen = done(m), tx = x + pw + 26, max = cw - pw - (seen ? 92 : 40), small = under(m, list); ui.box(x, y, cw, step - 10, INK.deep, 14); still(m, x + 8, y + 6, pw, ph);
      if (m.viewOffset && m.duration) { ui.box(x + 8, y + ph - 2, pw, 8, '#000000aa', 0); ui.box(x + 8, y + ph - 2, pw * m.viewOffset / m.duration, 8, INK.gold, 0); }
      ui.text(name(m, list), tx, y + step / 2 + (small ? -8 : 8), { size: 40, max }); if (small) ui.text(small, tx, y + step / 2 + 32, { size: 32, weight: 400, color: INK.soft, max });
      if (seen) { const cx = x + cw - 38, cy = y + (step - 10) / 2, { g } = ui; ui.box(cx - 20, cy - 20, 40, 40, INK.gold, 20); g.strokeStyle = INK.navy; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx - 3, cy + 8); g.lineTo(cx + 10, cy - 8); g.stroke(); } // seen it
      ui.zone(x, y, cw, step - 10, () => lib.choose(m)); });
    if (n > 1) { const x = W - 210, az = lib.lettered; if (list.page && !list.spelling) ui.button('Up', x, y0, 180, 150, () => lib.turn(list.page - 1), { size: 50 }); ui.text(`${list.page + 1} of ${n}`, x + 90, y0 + (770 - y0) / 2 - (az ? 40 : -14), { size: 40, align: 'center', color: INK.soft, max: 180 }); if (az) ui.button('A to Z', x, y0 + (770 - y0) / 2 - 16, 180, 92, lib.letters, { size: 44, on: list.spelling }); if (list.page < n - 1 && !list.spelling) ui.button('Down', x, 610, 180, 150, () => lib.turn(list.page + 1), { size: 50 }); }
  }
  function drawDoor() { // before signing in
    ui.text('Movies & TV', 40, 110, { size: 72, weight: 900, color: INK.gold });
    if (plex.status === 'code') { ui.lines('On your phone or computer, go to plex.tv/link and type:', 40, 220, 1400, { size: 54, weight: 700 }); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 490, { size: 190, weight: 900, color: INK.gold, align: 'center' }); ui.button('Cancel', W / 2 - 150, 600, 300, 110, cancel, { size: 50 }); return; }
    if (plex.status !== 'out') { ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 440, { size: 60, align: 'center' }); return; }
    ui.lines(plex.note || 'Choose from your own Plex here, and it plays on the big screen.', 40, 210, 1400, { size: 52, color: plex.note ? INK.gold : INK.soft }); ui.button('Sign in to Plex', 40, 400, 700, 180, signIn, { size: 72, on: true }); ui.button('Play the sample', 760, 400, 700, 180, () => watch(FILM), { size: 72 });
  }
  function drawPlaying() { // what is on the big screen, and the buttons for it
    ui.box(0, 780, W, 240, INK.deep, 0); const m = wall.showing, next = wall.next; if (!m) { ui.text('Nothing on the big screen', 40, 890, { size: 50, weight: 900 }); ui.text('Whatever you choose here plays up there.', 40, 950, { size: 40, weight: 400, color: INK.soft }); return; }
    const shown = next || m, pic = !m.guest && !m.house && !!(shown.thumb || shown.grandparentThumb), x = pic ? 190 : 40, max = 780 - x; if (pic) still(shown, 40, 806, 125, 188);
    ui.text(shown.type === 'episode' ? shown.grandparentTitle : shown.title, x, 860, { size: 48, weight: 900, max }); if (shown.type === 'episode') ui.text(shown.title, x, 916, { size: 40, max });
    ui.text(wall.trouble || (next ? 'Next episode' : m.guest ? `From ${m.who === 'Your friend' ? 'your friend' : m.who}` : m.type === 'episode' ? spelled(m) : m.house ? 'A sample made for this screen' : m.year), x, shown.type === 'episode' ? 970 : 920, { size: 38, weight: 400, color: wall.trouble || next ? INK.gold : INK.soft, max });
    const paused = wall.el.paused, key = (label, c, r, go, o = {}) => ui.button(label, 800 + c * 226, 796 + r * 108, 216, 98, go, { size: 42, ...o });
    key('Back 10', 0, 0, () => wall.skip(-10)); key('', 1, 0, wall.toggle, { icon: paused ? 'play' : 'pause', on: !paused }); key('Ahead 30', 2, 0, () => wall.skip(30)); key(wall.muted ? 'Sound off' : 'Sound on', 0, 1, () => wall.sound(wall.muted), { on: !wall.muted }); if (wall.after) key('Next', 1, 1, wall.advance); key('Stop', 2, 1, wall.stop);
  }
  function draw() {
    if (on !== 'videos') return; const { list } = lib; ui.clear();
    if (plex.status !== 'in') drawDoor(); else { const y = drawTop(list || {}); if (!list?.items) ui.text('Loading…', W / 2, 470, { size: 60, align: 'center', color: INK.soft }); else if (list.note) ui.lines(list.note, W / 2, 460, 1200, { size: 56, align: 'center' }); else drawList(list, y); }
    drawPlaying(); ui.done();
  }
  turnTo('music'); return { tabs, turnTo, lib, ui, top, get on() { return on; } };
}
