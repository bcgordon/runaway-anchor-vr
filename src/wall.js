import * as THREE from 'three';
import Hls from 'hls.js/light';
import { panel, picture, clock, INK } from './panel.js';
import { plex, onPlex, signIn, cancel, signOut, wake, art, plain, fits, fileUrl, askPieces, stopPieces, stayPieces, report, seen } from './plex.js';
import { library, mark, follows, name, under, done, code, spelled } from './library.js';
import { FILM } from './house.js';

// The wall in the bar: the drinks menu, or videos from the visitor's own Plex, the same ones myStereo plays, or the visitor's own Mac (src/meeting.js).
// `menu` is the big picture on the wall, `strip` the row of buttons under it, `film` the moving picture that sits just in front.
// The screen in the den (src/roll.js) shows the same thing on its own three. There is one player, and `wear` says which of the two it is on.
// A screen as wide as a film (place.wide, in the dream house) has the same on it, one long row of posters at a time. Its height is given in the drawing's own units, next to 2600 across.
// While a film plays, its title and the buttons go dark by themselves, so that only the film is left. Move a pointer on the screen and they are back.
const REST = 4000, OUT = 700, IN = 180, SWAY = .035; // how long they stay after the last thing you did, and how long they take to go and to come back, in ms; and how far a hand that is only resting may sway, in radians
const NEXT = 10000; // how long the card with the next episode is up before it starts, in ms
export function wall(place, { say, quietMusic, ask, along, cinema, desk = () => null }) { // desk: your Mac on it (src/meeting.js), only on the wall in the bar. cinema: turns the bar's lights down for a film, and up again after, for whoever sits in front of the screen. The dial is behind the bar. ask, along: for a film a friend has put on (src/matinee.js). It is shown here like any other, but it runs on their side
  let { menu, strip, film } = place, left = 'menu'; const home = { menu, strip, film, close: place.close, closes: place.closes }, drinks = { map: menu.material.map, rows: menu.userData.rows }, { wide = 0 } = place, ui = panel(2600, wide ? Math.round(wide) : 1800, .75), keys = panel(2600, 191, .8), el = document.createElement('video');
  el.crossOrigin = 'anonymous'; el.playsInline = true; el.preload = 'auto'; const moving = new THREE.VideoTexture(el); moving.colorSpace = THREE.SRGBColorSpace; film.visible = false; let at = home; // at: the one of the two it is on. left: what the wall in the bar was showing when you went
  let on = 'menu', now = null, hls = null, session = '', pieces = false, resume = 0, told = 0, trouble = '', near = 1, muted = false; // now: the film being shown
  let bare = false, dusk = 0, last = 0, begun = false, before = 0; const spots = [], asleep = [{ left: 0, right: 1, top: 0, bottom: 1, plain: true, go: () => stir() }]; // bare: only the film is showing. dusk: how far the rest has gone dark. last: when you last did something. begun: there is a picture. spots: where each pointer was on the screen. asleep: what the buttons are while you can't see them
  let heard = null; const tellIt = () => heard?.(); // heard: the bartender's little screen (src/remote.js), which shows what is on here
  const own = () => !!now && !now.house && !now.guest; let was = 'menu'; // own: whether it comes from your Plex
  const stir = () => { last = performance.now(); }, shades = new Map(); // a black sheet between the film and everything else, one for each of the two screens. Fading it costs nothing; painting the buttons again and again would
  function shade() { let m = shades.get(at); if (!m) { const [w, h] = menu.userData.size, low = strip.userData.size[1]; m = new THREE.Mesh(new THREE.PlaneGeometry(w, h + low), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false })); m.name = 'shade'; m.position.set(0, -low / 2, .003); m.visible = false; menu.add(m); shades.set(at, m); } return m; }
  const shows = () => (now?.guest ? !!now.tv : now?.type === 'episode'), filled = () => !!wide || shows(), overs = new Map(), BAND = 250 / ui.H; // filled: a show, which has the whole screen. overs: its title and buttons, laid over the picture for as long as they are up, one set for each of the two screens
  function over() { let g = overs.get(at); if (!g) {
    const [w, h] = menu.userData.size, low = strip.userData.size[1], lay = (tall, y, map, like, from) => { const p = new THREE.PlaneGeometry(w, tall), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, from + uv.getY(i) * (1 - from)); const m = new THREE.Mesh(p, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.material.color = like.material.color; m.position.set(0, y, .009); return m; }; // the same colour as what it stands in for, so that it dims with it
    g = new THREE.Group(); g.name = 'over'; g.visible = false; g.add(lay(h * BAND, h * (1 - BAND) / 2, ui.map, menu, 1 - BAND), lay(low, -(h + low) / 2, keys.map, strip, 0)); menu.add(g); overs.set(at, g); } return g; }
  let soon = 0;
  let after = null, up = null; // after: the episode that follows the one that is on. up: the card that offers it, { at: when it starts by itself, left: the seconds until then }
  const dress = () => { strip.material.map = keys.map; strip.material.needsUpdate = true; strip.userData.kind = 'panel'; strip.userData.rows = keys.rows; film.material.map = moving; film.material.needsUpdate = true; fit(); }, fit = () => { // a movie is shown whole, with black above and below. A show fills the screen from edge to edge, and what sticks out is cut off, the same on both sides. Nothing is ever stretched
    const a = el.videoWidth / el.videoHeight || 16 / 9, A = film.userData.shape; if (!shows()) { film.scale.set(Math.min(1, a / A), Math.min(1, A / a), 1); moving.repeat.set(1, 1); moving.offset.set(0, 0); return; }
    const [w, h] = menu.userData.size, S = w / (h + strip.userData.size[1]), x = Math.min(1, S / a), y = Math.min(1, a / S); film.scale.set(1, A / S, 1); moving.repeat.set(x, y); moving.offset.set((1 - x) / 2, (1 - y) / 2); }; dress();

  // ---- choosing something to watch
  const lib = library({ per: (l) => (wide ? (l.wide ? 8 : 6) : l.wide ? 6 : 12), play: (m) => play(m), draw: () => { if (!now) draw(); }, idle: () => !now });
  onPlex(() => { if (plex.status !== 'in') { lib.close(); if (own()) stop(); } else if (on === 'videos' && !lib.tabs.length) lib.open(); draw(); });

  // ---- playing it
  // now.meta: a friend's film, which your own Plex has as well
  // There are two ways to get one from Plex: the file itself, and pieces that Plex makes of it. `tried` is which of them wouldn't go, and `refused` the error that Plex gave, if it gave one.
  const tried = new Set(); let refused = 0, since = 0, pinged = 0, broke = false; const fresh = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, whole = (m) => plain(m) && fits(m), other = (m) => { tried.add(pieces ? 'pieces' : 'file'); if (!tried.has('pieces')) return pieces = true; if (!tried.has('file') && plain(m)) { pieces = false; return true; } return false; };
  const source = () => { hls?.destroy(); hls = null; begun = false; since = performance.now(); if (now.guest && !now.house && !now.meta) { el.removeAttribute('src'); hls = now.reel(el, fail); return; } const m = now.meta || now; if (now.house) { el.src = now.url; return; } if (!pieces) { el.src = fileUrl(m); return; } const f = now, s = session; el.removeAttribute('src'); askPieces(m, s).then((url) => { if (now !== f || session !== s) { stopPieces(s, m); return; } if (Hls.isSupported()) { hls = new Hls({ maxBufferLength: 40, ...(now.meta && { startPosition: now.when() + 2 }) }); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { refused = d.response?.code || refused; fail(); } }); hls.loadSource(url); hls.attachMedia(el); } else el.src = url; go(); }, (e) => { if (now === f && session === s) { refused = e.status || refused; fail(); } }); };
  function play(m, still = false) { // still: the next episode, which stays silent if the one before it was
    if (now) stop(false); now = m; trouble = ''; tried.clear(); refused = 0; broke = false; pieces = !m.house && (m.meta ? !whole(m.meta) : !m.guest && !whole(m)); session = fresh(); resume = (m.viewOffset || 0) / 1000; told = 0; muted = still && muted; el.playbackRate = 1; if (!m.guest && !muted) quietMusic(); fit(); source(); film.visible = at.out !== false; go(); if (!m.guest) say(`Now showing: ${m.type === 'episode' ? `${m.grandparentTitle}: ` : ''}${m.title}.`); draw();
    if (own() && m.type === 'episode') follows(m).then((n) => { if (now !== m) return; after = n; if (!bare) drawKeys(); tellIt(); }).catch(() => {});
  }
  const advance = () => { stir(); if (after) play(after, true); }, hold = () => { if (up) { up.at = Infinity; up.left = 0; drawKeys(); } }; // hold: the next episode waits until you press play
  const go = () => el.play().catch((e) => { if (e.name === 'NotAllowedError') { trouble = 'Press play to start.'; draw(); } });
  function stop(redraw = true) { if (!now) return; if (own() && el.currentTime > 0) mark(now, el.currentTime, el.duration); if (own() && plex.server) { report(now, 'stopped', el.currentTime, el.duration, session); if (pieces) stopPieces(session); } if (now.meta && pieces) stopPieces(session, now.meta); now = after = up = null; hls?.destroy(); hls = null; el.pause(); el.removeAttribute('src'); el.load(); film.visible = false; if (redraw) draw(); }
  function fail() {
    if (!now) return; const m = now, again = (ms) => setTimeout(() => { if (now === m) { source(); go(); } }, ms);
    if (now.meta || own()) { const it = now.meta || now; if (pieces) stopPieces(session, it); if (own()) resume = el.currentTime || resume; if (other(it)) { session = fresh(); again(300); return; } if (now.meta) { now.meta = null; now.tries = 0; pieces = false; again(300); return; } } // after both ways, a friend's may still come from the friend
    else if (now.guest && !now.house && ++now.tries < 4) { again(1500); return; }
    const why = now.why || refused; if (now.guest) now.no = why; broke = true; trouble = 'This one won’t play here.'; wording(why); film.visible = false; draw();
  }
  let why = 0; function wording(w = why) { // what to say about it. For a friend's that may change, once you have signed in
    why = w; if (!broke) return; const who = now.who === 'Your friend' ? 'your friend' : now.who; trouble = now.house ? 'The sample can’t play in this window.' : !now.guest ? (w ? `Plex wouldn’t play this one (error ${w}).` : 'This one won’t play here.')
      : plex.status !== 'in' ? `Sign in to Plex to watch this with ${who}.` : now.at === 'none' ? `This is on ${who === 'your friend' ? 'your friend’s' : `${who}’s`} Plex, and your sign-in can’t get to it. Ask them to share it with you.` : !now.at ? 'Looking for it on Plex…' : w ? `Plex wouldn’t play this for you as well (error ${w}).` : 'This one won’t play here.';
  }
  const skip = (s) => { stir(); if (now?.guest) { ask(s < 0 ? 'back' : 'ahead'); return; } if (up && s > 0) { advance(); return; } if (isFinite(el.duration)) { el.currentTime = Math.max(0, Math.min(el.duration - 1, el.currentTime + s)); if (up) { up = null; go(); draw(); } else drawKeys(); } };
  const toggle = () => { stir(); if (now?.guest && !trouble) { ask(el.paused ? 'play' : 'pause'); return; } if (up) { advance(); return; } if (broke) { const m = now; m.why = 0; m.tries = 0; delete m.no; play(m, true); return; } trouble = ''; if (el.paused) go(); else el.pause(); };
  function sound(yes) { stir(); muted = !yes; if (yes) quietMusic(); drawKeys(); tellIt(); }
  el.addEventListener('loadedmetadata', () => { if (resume > 30 && resume < el.duration - 30) el.currentTime = resume; resume = 0; fit(); drawKeys(); });
  el.addEventListener('error', () => { if (now && el.getAttribute('src')) fail(); });
  for (const k of ['play', 'pause']) el.addEventListener(k, () => { if (!now) return; stir(); if (k === 'play') trouble = ''; if (own()) report(now, k === 'play' ? 'playing' : 'paused', el.currentTime, el.duration, session); draw(); });
  el.addEventListener('ended', () => { if (!now) return; if (own()) seen(now); if (!after) { stop(); return; } mark(now, 1, 1); up = { at: performance.now() + NEXT, left: 0 }; draw(); });

  // ---- drawing
  function drawKeys() {
    const dims = !!cinema && !at.close && on !== 'menu', d = at === home && !now && desk()?.ready ? desk() : null, back = d?.other; keys.clear(now ? '#000' : INK.deep); if (at.close) keys.button(at.closes || 'Roll it up', 30, 22, 400, 147, at.close, { size: 70 }); else keys.button('Menu', 30, 22, dims ? 260 : 400, 147, () => turnTo('menu'), { on: on === 'menu', size: 76 }); keys.button('Videos', dims ? 310 : 460, 22, dims ? 290 : 400, 147, () => { if (now) stop(); turnTo('videos'); }, { on: on === 'videos', size: 76 });
    if (now) { keys.button('', 1000, 22, 200, 147, toggle, { icon: el.paused ? 'play' : 'pause' }); keys.button('Back 10', 1225, 22, 290, 147, () => skip(-10), { size: 62 }); keys.button('Ahead 30', 1540, 22, 310, 147, () => skip(30), { size: 62 }); if (after) keys.button('Next', 1875, 22, 170, 147, advance, { size: 56 });
      keys.button(muted ? 'Sound off' : 'Sound on', after ? 2065 : 1875, 22, after ? 290 : 330, 147, () => sound(muted), { size: after ? 56 : 62, on: !muted }); keys.text(up ? (up.left ? `in ${up.left}` : '') : clock(el.currentTime), 2560, 118, { size: after ? 56 : 68, align: 'right' }); }
    else if (on === 'mac') { keys.button('My Mac', 990, 22, 300, 147, d.press, { on: d.view === 'mine', size: 66 }); d.keys(keys, 1310); }
    else { // what else there is to turn to, one after another
      let x = dims ? 990 : 890; const add = (label, wide, go, o) => { keys.button(label, x, 22, wide, 147, go, { size: 66, ...o }); x += wide + 20; }; if (along?.()) add('Watch along', 440, along(), { on: true }); if (back) add(back.label, 620, back.go, { on: true }); if (d) add('My Mac', 300, d.press); if (!back) keys.text(on === 'menu' ? 'Point at a drink to order it' : plex.status === 'in' ? plex.server.name : '', 2560, 118, { size: 60, weight: 400, align: 'right', color: INK.soft, max: 2530 - x });
    }
    if (dims) keys.button(cinema.on ? 'Lights up' : 'Lights down', 620, 22, 350, 147, () => { stir(); cinema.press(); }, { size: 54 });
    keys.done();
  }
  function draw() {
    if (now) wording(); tellIt(); drawKeys(); if (on === 'menu') { menu.material.map = drinks.map; menu.userData.kind = 'menu'; menu.userData.rows = drinks.rows; film.visible = false; return; }
    if (menu.material.map !== ui.map) { menu.material.map = ui.map; menu.material.needsUpdate = true; } menu.userData.kind = 'panel'; menu.userData.rows = ui.rows; film.visible = !!now && !up && !trouble && at.out !== false; const { W, H } = ui;
    if (on === 'mac') { film.visible = false; desk().draw(ui); return; }
    if (up) { ui.clear('#000'); fitted(drawNext); ui.done(); return; }
    if (now) {
      const door = broke && now.guest && !now.house && plex.status !== 'in'; ui.clear('#000'); if (door) fitted(drawJoin); else ui.zone(0, 0, W, H, toggle, { plain: true }); if (trouble && !door) ui.lines(trouble, W / 2, H * .5, 2200, { size: 90, align: 'center' }); // the film is in the middle, with the title over it and the buttons under it
      ui.text(now.type === 'episode' ? `${now.grandparentTitle}: ${now.title}` : now.title, 60, 130, { size: 92, weight: 900, max: W - 120 }); ui.text(now.guest ? `From ${now.who === 'Your friend' ? 'your friend' : now.who}` : now.house ? 'A sample made for this screen' : [now.type === 'episode' ? spelled(now) : now.year, now.duration && `${Math.round(now.duration / 60000)} min`].filter(Boolean).join(', '), 60, 215, { size: 60, weight: 400, color: INK.soft });
      ui.done(); return;
    }
    ui.clear();
    if (plex.status !== 'in') { fitted(drawDoor); ui.done(); return; }
    const { list, tabs, tab } = lib, libs = lib.deep ? [] : tabs[tab]?.lists || [], two = libs.length > 1, top = two ? 325 : 205; // two: a second row of buttons, one for each library of this kind
    if (lib.deep) { const n = list.of?.next; ui.button('Back', 50, 40, 260, 130, lib.back, { size: 64 }); ui.text(list.title, 350, 128, { size: 80, weight: 900, max: n ? 1130 : 2150 }); if (n) ui.button(`${n.viewOffset ? 'Go on with' : 'Play'} ${[code(n), n.title].filter(Boolean).join(': ')}`, 1520, 40, 1030, 130, () => play(n), { size: 54, on: true }); }
    else { let x = 50; const w = Math.min(560, (2120 - 25 * tabs.length) / Math.max(1, tabs.length)); tabs.forEach((t, i) => { ui.button(t.title, x, 40, w, 130, () => lib.pickTab(i), { on: i === tab, size: 58 }); x += w + 25; }); ui.button('Sign out', 2270, 40, 280, 130, signOut, { size: 54 }); }
    if (two) { const w = Math.min(480, (2500 - 20 * (libs.length - 1)) / libs.length); libs.forEach((l, i) => ui.button(l.title, 50 + i * (w + 20), 195, w, 100, () => lib.pickTab(tab, i), { on: i === (tabs[tab].at || 0), size: 48 })); }
    if (!list?.items) ui.text('Loading…', W / 2, H / 2, { size: 90, align: 'center', color: INK.soft });
    else if (list.note) ui.lines(list.note, W / 2, H * .489, 1900, { size: 84, align: 'center' });
    else {
      const cols = list.wide ? (wide ? 4 : 3) : 6, rows = wide && !list.wide ? 1 : 2, size = cols * rows, foot = H - 135, n = Math.ceil(list.total / size), az = lib.lettered;
      if (list.spelling) list.letters.slice(0, 36).forEach((c, i) => ui.button(c.title, 50 + i % 9 * 280, top + (wide ? 5 : 60) + Math.floor(i / 9) * (wide ? (foot - top - 15) / 4 : 300), 260, wide ? (foot - top - 15) / 4 - 25 : 270, () => lib.turn(Math.floor(c.at / size)), { size: wide ? 96 : 120 }));
      else {
        const cw = 2500 / cols, ch = (H - 165 - top) / rows, ph = wide ? Math.min(list.wide ? 330 : 600, Math.round(ch - 140)) : list.wide ? 455 : two ? 500 : 560, pw = list.wide ? (wide ? Math.round(ph * 1.747) : 795) : Math.round(ph * .667), again = () => { clearTimeout(soon); soon = setTimeout(draw, 150); };
        list.items.slice(0, size).forEach((m, i) => { const x = 50 + (i % cols) * cw + (cw - pw) / 2, y = top + Math.floor(i / cols) * ch, t = m.type === 'episode' && list.mixed ? m.grandparentThumb || m.thumb : m.thumb || m.parentThumb || m.grandparentThumb; poster(m, t, x, y, pw, ph, again);
          if (done(m)) { ui.box(x + pw - 84, y + 14, 70, 70, INK.gold, 35); ui.g.strokeStyle = INK.navy; ui.g.lineWidth = 11; ui.g.beginPath(); ui.g.moveTo(x + pw - 67, y + 50); ui.g.lineTo(x + pw - 54, y + 64); ui.g.lineTo(x + pw - 31, y + 35); ui.g.stroke(); } // seen it
          if (m.viewOffset && m.duration) { ui.box(x, y + ph - 16, pw, 16, '#00000088', 0); ui.box(x, y + ph - 16, pw * m.viewOffset / m.duration, 16, INK.gold, 0); }
          ui.text(name(m, list), x, y + ph + 58, { size: 50, max: pw }); ui.text(under(m, list), x, y + ph + 114, { size: 44, weight: 400, color: INK.soft, max: pw }); ui.zone(x - 10, y - 10, pw + 20, ch - 20, () => lib.choose(m)); });
      }
      if (n > 1) { if (list.page && !list.spelling) ui.button('Previous', 50, foot, 420, 115, () => lib.turn(list.page - 1), { size: 60 }); ui.text(`${list.page + 1} of ${n}`, az ? 1080 : W / 2, foot + 80, { size: 60, align: 'center', color: INK.soft }); if (az) ui.button('A to Z', 1240, foot, 360, 115, lib.letters, { size: 60, on: list.spelling }); if (list.page < n - 1 && !list.spelling) ui.button('Next', W - 470, foot, 420, 115, () => lib.turn(list.page + 1), { size: 60 }); }
    }
    ui.done();
  }
  function fitted(f) { // drawn for the tall wall, and brought down to size on a wide one
    if (!wide) { f(); return; } const { g, zone } = ui, k = ui.H / 1800, x0 = ui.W * (1 - k) / 2; g.save(); g.translate(x0, 0); g.scale(k, k); ui.zone = (x, y, w, h, ...more) => zone(x * k + x0, y * k, w * k, h * k, ...more); try { f(); } finally { ui.zone = zone; g.restore(); }
  }
  function poster(m, t, x, y, pw, ph, again) { // its picture, or its name until there is one
    const img = t && picture(art(t, Math.round(pw), ph), again); ui.box(x, y, pw, ph, INK.lift, 10); if (!img) { ui.lines(m.title, x + pw / 2, y + ph * .42, pw - 50, { size: 54, weight: 700, align: 'center', color: INK.soft }); return; }
    const s = Math.max(pw / img.width, ph / img.height), w = pw / s, h = ph / s; ui.g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, x, y, pw, ph);
  }
  function drawNext() { // an episode has ended, and this is the one after it
    const { W } = ui, m = after; ui.text('Next episode', W / 2, 250, { size: 80, weight: 900, align: 'center', color: INK.gold }); poster(m, m.thumb || m.grandparentThumb, W / 2 - 530, 330, 1060, 600, () => { if (up) draw(); });
    ui.text(`${m.grandparentTitle}: ${m.title}`, W / 2, 1070, { size: 92, weight: 900, align: 'center', max: W - 200 }); ui.text(spelled(m), W / 2, 1160, { size: 60, weight: 400, align: 'center', color: INK.soft }); ui.button('Play it now', W / 2 - 630, 1270, 610, 190, advance, { size: 84, on: true }); ui.button('Stop here', W / 2 + 20, 1270, 610, 190, () => stop(), { size: 84 });
  }
  function drawJoin() { // a friend's film that can't come from them. Signed in, you get it from the Plex itself, and it begins by itself
    const { W } = ui; ui.lines(trouble, W / 2, 560, 2300, { size: 96, weight: 700, align: 'center' });
    if (plex.status === 'code') { ui.lines('On your phone or computer, go to plex.tv/link and type:', W / 2, 740, 2400, { size: 76, align: 'center' }); ui.box(650, 830, 1300, 400, INK.lift, 40); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 1125, { size: 260, weight: 900, color: INK.gold, align: 'center' }); ui.button('Cancel', W / 2 - 230, 1300, 460, 150, cancel, { size: 72 }); return; }
    if (plex.status !== 'out') { ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 900, { size: 84, align: 'center', color: INK.soft }); return; }
    ui.button('Sign in to Plex', W / 2 - 590, 760, 1180, 260, signIn, { size: 110, on: true }); ui.lines(plex.note || 'You get a short code to type on your phone. The sign-in stays on this device.', W / 2, 1160, 2300, { size: 64, align: 'center', color: plex.note ? INK.gold : INK.soft });
  }
  function drawDoor() { // before signing in
    const { W } = ui; ui.text('Videos', 90, 190, { size: 130, weight: 900, color: INK.gold });
    ui.lines('Your own movies and shows, from the same Plex that myStereo uses.', 90, 300, 2400, { size: 74 });
    if (plex.status === 'code') { ui.lines('On your phone or computer, go to plex.tv/link and type:', 90, 560, 2400, { size: 84, weight: 700 }); ui.box(650, 650, 1300, 440, INK.deep, 40); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 965, { size: 280, weight: 900, color: INK.gold, align: 'center' }); ui.text('It signs in by itself once you’ve done that.', W / 2, 1230, { size: 70, weight: 400, align: 'center', color: INK.soft }); ui.button('Cancel', W / 2 - 230, 1330, 460, 150, cancel, { size: 72 }); return; }
    if (plex.status !== 'out') { ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 900, { size: 96, align: 'center' }); return; }
    ui.button('Sign in to Plex', 90, 480, 1180, 300, signIn, { size: 120, on: true }); ui.button('Play the sample', 1330, 480, 1180, 300, () => play(FILM), { size: 120 });
    ui.lines(plex.note || 'You get a short code to type on your phone. The sign-in stays on this device.', 90, 900, 1160, { size: 64, color: plex.note ? INK.gold : INK.soft }); ui.lines('A short film of the elevator ride down, to show the screen working without Plex.', 1330, 900, 1160, { size: 64, color: INK.soft });
  }
  const quit = () => { if (on === 'mac') { desk().leave(); on = 'menu'; } }; // your Mac goes from the big screen, and nobody else sees it any more
  function turnTo(what, still = false) { if (on === what) return; quit(); on = what; if (what === 'mac') { if (now) stop(false); desk().enter(); } else if (what === 'menu') { if (now) stop(false); if (!still) say('The menu.'); } else { say('Videos.'); begin(); return; } draw(); }
  const begin = () => { wake(); if (plex.status === 'in' && !lib.tabs.length) lib.open(); draw(); };
  function wear(to = home) { // to: the three in the den (`out` says whether that screen is down), or nothing for the wall here in the bar. A film goes with you, and waits until you press play
    if (to === at) return; quit(); if (now && !el.paused) el.pause(); hold(); if (at === home) { left = on; menu.material.map = drinks.map; menu.userData.kind = 'menu'; menu.userData.rows = drinks.rows; } film.visible = false; bare = false; dusk = 0; shade().visible = false; if (overs.has(at)) over().visible = false; spots.length = 0;
    at = to; ({ menu, strip, film } = to); on = to === home ? left : 'videos'; dress(); draw();
  }

  function follow(m) { // a friend's film, or nothing once it is over or you have gone
    if (m) { quit(); if (!now?.guest) was = on; on = 'videos'; play(m); } else if (now?.guest) { stop(false); on = at === home ? was : 'videos'; if (on === 'videos') begin(); else draw(); }
  }
  const cue = (what) => { if (!now || now.guest) return; if (what === 'play' && el.paused) toggle(); if (what === 'pause' && !el.paused) toggle(); if (what === 'back') skip(-10); if (what === 'ahead') skip(30); }; // they pressed a button on what is playing from here

  let then = 0; draw();
  return {
    el, turnTo, play, wear, begin, follow, cue, go, stop: () => stop(), redraw: drawKeys, refresh: draw, get blocked() { return !!trouble; }, get film() { return film; }, get showing() { return now; }, get list() { return lib.list; }, get tabs() { return lib.tabs; }, get next() { return up && after; }, choose: lib.choose, get on() { return on; }, get muted() { return muted; }, get bare() { return bare && dusk === 1; },
    hush() { hold(); if (now && !muted) { muted = true; drawKeys(); tellIt(); } },
    // for the bartender's screen
    toggle, skip, advance, sound, put(m) { if (on !== 'videos') { quit(); on = 'videos'; begin(); } play(m); }, get after() { return after; }, get trouble() { return trouble; }, onChange(f) { heard = f; }, // the music was turned on, so the picture carries on without sound
    away() { if (now && !el.paused) el.pause(); hold(); if (on === 'mac') turnTo('menu', true); },
    point(list) { // where the pointers are, every frame. One that comes onto the screen, or moves on it, brings the buttons back; a hand that only rests there doesn't
      const t = performance.now(); list.forEach((f, i) => { const s = spots[i], o = f?.h.object; if (o !== menu && o !== strip) { if (s && t - s.t > 1500) spots[i] = null; return; } const p = f.h.point; if (!s || s.p.distanceTo(p) > f.h.distance * SWAY) { stir(); spots[i] = { p: p.clone(), t }; } else { s.p.lerp(p, Math.min(1, (t - s.t) / 3000)); s.t = t; } });
    },
    tick(t, head) {
      const ms = performance.now(), dt = Math.min(100, ms - before); before = ms; if (!begun && now && !el.paused) { stir(); begun = el.readyState > 2; } const rest = !!now && !el.paused && !trouble && ms - last > REST;
      if (rest !== bare) { bare = rest; strip.userData.rows = bare ? asleep : keys.rows; if (!bare) drawKeys(); } const k = dusk; dusk = Math.max(0, Math.min(1, dusk + (bare ? dt / OUT : -dt / IN))); if (dusk !== k) { const m = shade(); m.visible = dusk > 0; m.material.opacity = dusk; }
      if (filled() || overs.has(at)) { const g = over(); g.visible = filled() && film.visible && dusk < 1; for (const m of g.children) m.material.opacity = 1 - dusk; }
      if (!now || t - then < 250) return; then = t; if (pieces && ms - pinged > 10000) { pinged = ms; stayPieces(session, now.meta || now); } if (up && up.at < Infinity) { const s = Math.ceil((up.at - ms) / 1000); if (s < 1) { advance(); return; } if (s !== up.left) { up.left = s; drawKeys(); } } near = Math.max(.35, Math.min(1, 1.2 - head.distanceTo(menu.position) / 9)); el.muted = muted; el.volume = near; const s = Math.floor(el.currentTime); if (s !== told) { told = s; if (!bare) drawKeys(); if (tried.size && !el.paused && ms - since > 30000) tried.clear(); if (s % 10 === 0 && !el.paused && own()) report(now, 'playing', s, el.duration, session); } },
  };
}
