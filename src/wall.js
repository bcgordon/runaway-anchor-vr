import * as THREE from 'three';
import Hls from 'hls.js/light';
import { panel, picture, clock, INK } from './panel.js';
import { plex, onPlex, signIn, cancel, signOut, wake, get, page, art, plain, fileUrl, piecesUrl, stopPieces, report, seen } from './plex.js';
import { FILM } from './house.js';

// The wall in the bar: the drinks menu, or videos from the visitor's own Plex, the same ones myStereo plays.
// `menu` is the big picture on the wall, `strip` the row of buttons under it, `film` the moving picture that sits just in front.
// The screen in the den (src/roll.js) shows the same thing on its own three. There is one player, and `wear` says which of the two it is on.
// While a film plays, its title and the buttons go dark by themselves, so that only the film is left. Move a pointer on the screen and they are back.
const REST = 4000, OUT = 700, IN = 180, SWAY = .035; // how long they stay after the last thing you did, and how long they take to go and to come back, in ms; and how far a hand that is only resting may sway, in radians
export function wall(place, { say, quietMusic, ask, along }) { // ask, along: for a film a friend has put on (src/matinee.js). It is shown here like any other, but it runs on their side
  let { menu, strip, film } = place, left = 'menu'; const home = { menu, strip, film }, drinks = { map: menu.material.map, rows: menu.userData.rows }, ui = panel(2600, 1800, .75), keys = panel(2600, 191, .8), el = document.createElement('video');
  el.crossOrigin = 'anonymous'; el.playsInline = true; el.preload = 'auto'; const moving = new THREE.VideoTexture(el); moving.colorSpace = THREE.SRGBColorSpace; film.visible = false; let at = home; // at: the one of the two it is on. left: what the wall in the bar was showing when you went
  let on = 'menu', now = null, hls = null, session = '', pieces = false, resume = 0, told = 0, trouble = '', near = 1, muted = false; // now: the film being shown
  let bare = false, dusk = 0, last = 0, begun = false, before = 0; const spots = [], asleep = [{ left: 0, right: 1, top: 0, bottom: 1, plain: true, go: () => stir() }]; // bare: only the film is showing. dusk: how far the rest has gone dark. last: when you last did something. begun: there is a picture. spots: where each pointer was on the screen. asleep: what the buttons are while you can't see them
  const own = () => !!now && !now.house && !now.guest; let was = 'menu'; // own: whether it comes from your Plex
  const stir = () => { last = performance.now(); }, shades = new Map(); // a black sheet between the film and everything else, one for each of the two screens. Fading it costs nothing; painting the buttons again and again would
  function shade() { let m = shades.get(at); if (!m) { const [w, h] = menu.userData.size, low = strip.userData.size[1]; m = new THREE.Mesh(new THREE.PlaneGeometry(w, h + low), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false })); m.name = 'shade'; m.position.set(0, -low / 2, .003); m.visible = false; menu.add(m); shades.set(at, m); } return m; }
  let tabs = [], tab = 0, trail = [], list = null, asked = 0, soon = 0;
  const dress = () => { strip.material.map = keys.map; strip.material.needsUpdate = true; strip.userData.kind = 'panel'; strip.userData.rows = keys.rows; film.material.map = moving; film.material.needsUpdate = true; fit(); }, fit = () => { const a = el.videoWidth / el.videoHeight || 16 / 9, A = film.userData.shape; film.scale.set(Math.min(1, a / A), Math.min(1, A / a), 1); }; dress();

  // ---- choosing something to watch
  const name = (m) => (m.type === 'episode' && list?.mixed ? m.grandparentTitle : m.type === 'episode' && m.index != null ? `${m.index}. ${m.title}` : m.title);
  const under = (m) => (m.type === 'episode' && list?.mixed ? m.title : m.type === 'season' ? `${m.leafCount || 0} episodes` : m.year || '');
  function open(l) { list = { page: 0, items: null, total: 0, ...l }; turn(0); }
  async function turn(n) {
    const l = list, size = l.wide ? 6 : 12, mine = ++asked; l.page = n; l.items = null; l.note = ''; draw();
    try { const r = await l.load(n * size, size); if (mine !== asked) return; l.items = r.items; l.total = r.total; if (!r.items.length) l.note = 'Nothing here yet.'; } catch (e) { if (mine !== asked) return; l.items = []; l.note = e.say || 'That did not load. Try again.'; } draw();
  }
  const pickTab = (i) => { tab = i; trail = []; open(tabs[i]); };
  const into = (l) => { trail.push(list); open(l); };
  function choose(m) {
    if (m.type === 'show') into({ title: m.title, load: page(`/library/metadata/${m.ratingKey}/children`) });
    else if (m.type === 'season') into({ title: `${m.parentTitle || list.title}: ${m.title}`, wide: true, load: page(`/library/metadata/${m.ratingKey}/children`) });
    else play(m);
  }
  async function shelves() {
    try {
      const libs = ((await get('/library/sections')).Directory || []).filter((d) => d.type === 'movie' || d.type === 'show').slice(0, 4);
      tabs = [{ title: 'Continue Watching', mixed: true, load: page('/library/onDeck') }, ...libs.map((d) => ({ title: d.title, load: page(`/library/sections/${d.key}/all`, { type: d.type === 'movie' ? 1 : 2, sort: 'titleSort' }) }))]; pickTab(libs.length ? 1 : 0);
    } catch (e) { list = { title: 'Videos', items: [], note: e.say || 'Your videos did not load. Try again.', load: async () => ({ items: [], total: 0 }) }; tabs = []; draw(); }
  }
  onPlex(() => { if (plex.status !== 'in') { tabs = []; list = null; trail = []; if (own()) stop(); } else if (on === 'videos' && !tabs.length) shelves(); draw(); });

  // ---- playing it
  const source = () => { hls?.destroy(); hls = null; begun = false; if (now.guest && !now.house) { el.removeAttribute('src'); hls = now.reel(el, fail); return; } if (now.house) { el.src = now.url; return; } if (!pieces) { el.src = fileUrl(now); return; } const url = piecesUrl(now, session); if (Hls.isSupported()) { hls = new Hls({ maxBufferLength: 40 }); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); }); hls.loadSource(url); hls.attachMedia(el); } else el.src = url; };
  function play(m) {
    if (now) stop(false); now = m; trouble = ''; pieces = !m.house && !m.guest && !plain(m); session = `${Date.now()}-${m.ratingKey}`; resume = (m.viewOffset || 0) / 1000; told = 0; muted = false; el.playbackRate = 1; if (!m.guest) quietMusic(); source(); film.visible = at.out !== false; go(); if (!m.guest) say(`Now showing: ${m.title}.`); draw();
  }
  const go = () => el.play().catch((e) => { if (e.name === 'NotAllowedError') { trouble = 'Press play to start.'; draw(); } });
  function stop(redraw = true) { if (!now) return; if (own() && plex.server) { report(now, 'stopped', el.currentTime, el.duration, session); if (pieces) stopPieces(session); } now = null; hls?.destroy(); hls = null; el.pause(); el.removeAttribute('src'); el.load(); film.visible = false; if (redraw) draw(); }
  function fail() { if (!now) return; if (now.guest && !now.house && ++now.tries < 4) { const m = now; setTimeout(() => { if (now === m) { source(); go(); } }, 1500); return; } if (own() && !pieces) { pieces = true; resume = el.currentTime || resume; source(); go(); return; } trouble = now.house ? 'The sample can’t play in this window.' : 'This one won’t play here.'; film.visible = false; draw(); }
  const skip = (s) => { stir(); if (now?.guest) { ask(s < 0 ? 'back' : 'ahead'); return; } if (isFinite(el.duration)) { el.currentTime = Math.max(0, Math.min(el.duration - 1, el.currentTime + s)); drawKeys(); } };
  const toggle = () => { stir(); if (now?.guest && !trouble) { ask(el.paused ? 'play' : 'pause'); return; } trouble = ''; if (el.paused) go(); else el.pause(); };
  function sound(yes) { stir(); muted = !yes; if (yes) quietMusic(); drawKeys(); }
  el.addEventListener('loadedmetadata', () => { if (resume > 30 && resume < el.duration - 30) el.currentTime = resume; resume = 0; fit(); drawKeys(); });
  el.addEventListener('error', () => { if (now && el.getAttribute('src')) fail(); });
  for (const k of ['play', 'pause']) el.addEventListener(k, () => { if (!now) return; stir(); if (k === 'play') trouble = ''; if (own()) report(now, k === 'play' ? 'playing' : 'paused', el.currentTime, el.duration, session); draw(); });
  el.addEventListener('ended', () => { if (!now) return; if (own()) seen(now); stop(); });

  // ---- drawing
  function drawKeys() {
    keys.clear(now ? '#000' : INK.deep); if (at.close) keys.button('Roll it up', 30, 22, 400, 147, at.close, { size: 70 }); else keys.button('Menu', 30, 22, 400, 147, () => turnTo('menu'), { on: on === 'menu', size: 76 }); keys.button('Videos', 460, 22, 400, 147, () => { if (now) stop(); turnTo('videos'); }, { on: on === 'videos', size: 76 });
    if (now) { keys.button('', 1000, 22, 200, 147, toggle, { icon: el.paused ? 'play' : 'pause' }); keys.button('Back 10', 1225, 22, 290, 147, () => skip(-10), { size: 62 }); keys.button('Ahead 30', 1540, 22, 310, 147, () => skip(30), { size: 62 }); keys.button(muted ? 'Sound off' : 'Sound on', 1875, 22, 330, 147, () => sound(muted), { size: 62, on: !muted }); keys.text(clock(el.currentTime), 2560, 118, { size: 68, align: 'right' }); }
    else if (along?.()) keys.button('Watch along', 1000, 22, 520, 147, along(), { on: true, size: 76 });
    else keys.text(on === 'menu' ? 'Point at a drink to order it' : plex.status === 'in' ? plex.server.name : '', 2560, 118, { size: 60, weight: 400, align: 'right', color: INK.soft, max: 1500 });
    keys.done();
  }
  function draw() {
    drawKeys(); if (on === 'menu') { menu.material.map = drinks.map; menu.userData.kind = 'menu'; menu.userData.rows = drinks.rows; film.visible = false; return; }
    if (menu.material.map !== ui.map) { menu.material.map = ui.map; menu.material.needsUpdate = true; } menu.userData.kind = 'panel'; menu.userData.rows = ui.rows; film.visible = !!now && !trouble.includes('play ') && at.out !== false; const { W, H } = ui;
    if (now) {
      ui.clear('#000'); ui.zone(0, 0, W, H, toggle, { plain: true }); if (trouble) ui.text(trouble, W / 2, 1020, { size: 90, align: 'center' }); // the film is in the middle, with the title over it and the buttons under it
      ui.text(now.type === 'episode' ? `${now.grandparentTitle}: ${now.title}` : now.title, 60, 130, { size: 92, weight: 900, max: W - 120 }); ui.text(now.guest ? `From ${now.who === 'Your friend' ? 'your friend' : now.who}` : now.house ? 'A sample made for this screen' : [now.year, now.duration && `${Math.round(now.duration / 60000)} min`].filter(Boolean).join(', '), 60, 215, { size: 60, weight: 400, color: INK.soft });
      ui.done(); return;
    }
    ui.clear();
    if (plex.status !== 'in') { drawDoor(); ui.done(); return; }
    if (trail.length) { ui.button('Back', 50, 40, 260, 130, () => { asked++; list = trail.pop(); draw(); }, { size: 64 }); ui.text(list.title, 350, 128, { size: 80, weight: 900, max: 2150 }); }
    else { let x = 50; const w = Math.min(560, (2120 - 25 * tabs.length) / Math.max(1, tabs.length)); tabs.forEach((t, i) => { ui.button(t.title, x, 40, w, 130, () => pickTab(i), { on: i === tab, size: 58 }); x += w + 25; }); ui.button('Sign out', 2270, 40, 280, 130, signOut, { size: 54 }); }
    if (!list?.items) ui.text('Loading…', W / 2, 900, { size: 90, align: 'center', color: INK.soft });
    else if (list.note) ui.lines(list.note, W / 2, 880, 1900, { size: 84, align: 'center' });
    else {
      const cols = list.wide ? 3 : 6, cw = 2500 / cols, ch = 715, ph = list.wide ? 455 : 560, pw = list.wide ? 795 : 374, again = () => { clearTimeout(soon); soon = setTimeout(draw, 150); };
      list.items.slice(0, cols * 2).forEach((m, i) => { const x = 50 + (i % cols) * cw + (cw - pw) / 2, y = 205 + Math.floor(i / cols) * ch, t = m.type === 'episode' && list.mixed ? m.grandparentThumb || m.thumb : m.thumb, img = t && picture(art(t, Math.round(pw), ph), again);
        ui.box(x, y, pw, ph, INK.lift, 10); if (img) { const s = Math.max(pw / img.width, ph / img.height), w = pw / s, h = ph / s; ui.g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, x, y, pw, ph); } else ui.lines(m.title, x + pw / 2, y + ph * .42, pw - 50, { size: 54, weight: 700, align: 'center', color: INK.soft });
        if (m.viewOffset && m.duration) { ui.box(x, y + ph - 16, pw, 16, '#00000088', 0); ui.box(x, y + ph - 16, pw * m.viewOffset / m.duration, 16, INK.gold, 0); }
        ui.text(name(m), x, y + ph + 58, { size: 50, max: pw }); ui.text(under(m), x, y + ph + 114, { size: 44, weight: 400, color: INK.soft, max: pw }); ui.zone(x - 10, y - 10, pw + 20, ch - 20, () => choose(m)); });
      const size = cols * 2, n = Math.ceil(list.total / size); if (n > 1) { if (list.page) ui.button('Previous', 50, 1665, 420, 115, () => turn(list.page - 1), { size: 60 }); ui.text(`${list.page + 1} of ${n}`, W / 2, 1745, { size: 60, align: 'center', color: INK.soft }); if (list.page < n - 1) ui.button('Next', W - 470, 1665, 420, 115, () => turn(list.page + 1), { size: 60 }); }
    }
    ui.done();
  }
  function drawDoor() { // before signing in
    const { W } = ui; ui.text('Videos', 90, 190, { size: 130, weight: 900, color: INK.gold });
    ui.lines('Your own movies and shows, from the same Plex that myStereo uses.', 90, 300, 2400, { size: 74 });
    if (plex.status === 'code') { ui.lines('On your phone or computer, go to plex.tv/link and type:', 90, 560, 2400, { size: 84, weight: 700 }); ui.box(650, 650, 1300, 440, INK.deep, 40); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 965, { size: 280, weight: 900, color: INK.gold, align: 'center' }); ui.text('It signs in by itself once you’ve done that.', W / 2, 1230, { size: 70, weight: 400, align: 'center', color: INK.soft }); ui.button('Cancel', W / 2 - 230, 1330, 460, 150, cancel, { size: 72 }); return; }
    if (plex.status !== 'out') { ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 900, { size: 96, align: 'center' }); return; }
    ui.button('Sign in to Plex', 90, 480, 1180, 300, signIn, { size: 120, on: true }); ui.button('Play the sample', 1330, 480, 1180, 300, () => play(FILM), { size: 120 });
    ui.lines(plex.note || 'You get a short code to type on your phone. The sign-in stays on this device.', 90, 900, 1160, { size: 64, color: plex.note ? INK.gold : INK.soft }); ui.lines('A short film of the elevator ride down, to show the screen working without Plex.', 1330, 900, 1160, { size: 64, color: INK.soft });
  }
  function turnTo(what) { if (on === what) return; on = what; if (what === 'menu') { if (now) stop(false); say('The menu.'); } else { say('Videos.'); begin(); return; } draw(); }
  const begin = () => { wake(); if (plex.status === 'in' && !tabs.length) shelves(); draw(); };
  function wear(to = home) { // to: the three in the den (`out` says whether that screen is down), or nothing for the wall here in the bar. A film goes with you, and waits until you press play
    if (to === at) return; if (now && !el.paused) el.pause(); if (at === home) { left = on; menu.material.map = drinks.map; menu.userData.kind = 'menu'; menu.userData.rows = drinks.rows; } film.visible = false; bare = false; dusk = 0; shade().visible = false; spots.length = 0;
    at = to; ({ menu, strip, film } = to); on = to === home ? left : 'videos'; dress(); draw();
  }

  function follow(m) { // a friend's film, or nothing once it is over or you have gone
    if (m) { if (!now?.guest) was = on; on = 'videos'; play(m); } else if (now?.guest) { stop(false); on = at === home ? was : 'videos'; if (on === 'videos') begin(); else draw(); }
  }
  const cue = (what) => { if (!now || now.guest) return; if (what === 'play' && el.paused) toggle(); if (what === 'pause' && !el.paused) toggle(); if (what === 'back') skip(-10); if (what === 'ahead') skip(30); }; // they pressed a button on what is playing from here

  let then = 0; draw();
  return {
    el, turnTo, play, wear, begin, follow, cue, go, stop: () => stop(), redraw: drawKeys, get blocked() { return !!trouble; }, get film() { return film; }, get showing() { return now; }, get on() { return on; }, get muted() { return muted; }, get bare() { return bare && dusk === 1; },
    hush() { if (now && !muted) { muted = true; drawKeys(); } }, // the music was turned on, so the picture carries on without sound
    away() { if (now && !el.paused) el.pause(); },
    point(list) { // where the pointers are, every frame. One that comes onto the screen, or moves on it, brings the buttons back; a hand that only rests there doesn't
      const t = performance.now(); list.forEach((f, i) => { const s = spots[i], o = f?.h.object; if (o !== menu && o !== strip) { if (s && t - s.t > 1500) spots[i] = null; return; } const p = f.h.point; if (!s || s.p.distanceTo(p) > f.h.distance * SWAY) { stir(); spots[i] = { p: p.clone(), t }; } else { s.p.lerp(p, Math.min(1, (t - s.t) / 3000)); s.t = t; } });
    },
    tick(t, head) {
      const ms = performance.now(), dt = Math.min(100, ms - before); before = ms; if (!begun && now && !el.paused) { stir(); begun = el.readyState > 2; } const rest = !!now && !el.paused && !trouble && ms - last > REST;
      if (rest !== bare) { bare = rest; strip.userData.rows = bare ? asleep : keys.rows; if (!bare) drawKeys(); } const k = dusk; dusk = Math.max(0, Math.min(1, dusk + (bare ? dt / OUT : -dt / IN))); if (dusk !== k) { const m = shade(); m.visible = dusk > 0; m.material.opacity = dusk; }
      if (!now || t - then < 250) return; then = t; near = Math.max(.35, Math.min(1, 1.2 - head.distanceTo(menu.position) / 9)); el.muted = muted; el.volume = near; const s = Math.floor(el.currentTime); if (s !== told) { told = s; if (!bare) drawKeys(); if (s % 10 === 0 && !el.paused && own()) report(now, 'playing', s, el.duration, session); } },
  };
}
