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
const NEXT = 10000, WATCHED = .9; // how long the card with the next episode is up before it starts, in ms; and how much of something you have to have seen for Plex to call it watched
export function wall(place, { say, quietMusic, ask, along }) { // ask, along: for a film a friend has put on (src/matinee.js). It is shown here like any other, but it runs on their side
  let { menu, strip, film } = place, left = 'menu'; const home = { menu, strip, film }, drinks = { map: menu.material.map, rows: menu.userData.rows }, ui = panel(2600, 1800, .75), keys = panel(2600, 191, .8), el = document.createElement('video');
  el.crossOrigin = 'anonymous'; el.playsInline = true; el.preload = 'auto'; const moving = new THREE.VideoTexture(el); moving.colorSpace = THREE.SRGBColorSpace; film.visible = false; let at = home; // at: the one of the two it is on. left: what the wall in the bar was showing when you went
  let on = 'menu', now = null, hls = null, session = '', pieces = false, resume = 0, told = 0, trouble = '', near = 1, muted = false; // now: the film being shown
  let bare = false, dusk = 0, last = 0, begun = false, before = 0; const spots = [], asleep = [{ left: 0, right: 1, top: 0, bottom: 1, plain: true, go: () => stir() }]; // bare: only the film is showing. dusk: how far the rest has gone dark. last: when you last did something. begun: there is a picture. spots: where each pointer was on the screen. asleep: what the buttons are while you can't see them
  const own = () => !!now && !now.house && !now.guest; let was = 'menu'; // own: whether it comes from your Plex
  const stir = () => { last = performance.now(); }, shades = new Map(); // a black sheet between the film and everything else, one for each of the two screens. Fading it costs nothing; painting the buttons again and again would
  function shade() { let m = shades.get(at); if (!m) { const [w, h] = menu.userData.size, low = strip.userData.size[1]; m = new THREE.Mesh(new THREE.PlaneGeometry(w, h + low), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false })); m.name = 'shade'; m.position.set(0, -low / 2, .003); m.visible = false; menu.add(m); shades.set(at, m); } return m; }
  let tabs = [], tab = 0, trail = [], list = null, asked = 0, soon = 0, late = 0;
  let after = null, up = null; // after: the episode that follows the one that is on. up: the card that offers it, { at: when it starts by itself, left: the seconds until then }
  const dress = () => { strip.material.map = keys.map; strip.material.needsUpdate = true; strip.userData.kind = 'panel'; strip.userData.rows = keys.rows; film.material.map = moving; film.material.needsUpdate = true; fit(); }, fit = () => { const a = el.videoWidth / el.videoHeight || 16 / 9, A = film.userData.shape; film.scale.set(Math.min(1, a / A), Math.min(1, A / a), 1); }; dress();

  // ---- choosing something to watch
  const unseen = (m) => (m.leafCount || 0) - (m.viewedLeafCount || 0), done = (m) => (m.leafCount ? unseen(m) <= 0 : !!m.viewCount && !m.viewOffset); // unseen: how many episodes of a show or a season you haven't seen
  const code = (m) => (m.parentIndex != null && m.index != null ? `S${m.parentIndex} E${m.index}` : ''), spelled = (m) => [m.parentIndex ? `Season ${m.parentIndex}` : m.parentIndex === 0 && 'Specials', m.index != null && `episode ${m.index}`].filter(Boolean).join(', ');
  const name = (m) => (m.type === 'episode' && list?.mixed ? m.grandparentTitle : m.type === 'episode' && m.index != null ? `${m.index}. ${m.title}` : m.title);
  const under = (m) => {
    if (m.type === 'episode') return list?.mixed ? [code(m), m.title].filter(Boolean).join(': ') : m.duration ? `${Math.round(m.duration / 60000)} min` : '';
    if (m.type === 'season') return done(m) ? 'All watched' : m.viewedLeafCount ? `${unseen(m)} of ${m.leafCount} left` : `${m.leafCount || 0} episode${m.leafCount === 1 ? '' : 's'}`;
    return [m.year, m.type === 'show' && m.viewedLeafCount > 0 && !done(m) && `${unseen(m)} left`].filter(Boolean).join(', ');
  };
  function open(l) { list = { page: 0, items: null, total: 0, ...l }; turn(list.page); if (list.type) spell(list); }
  async function turn(n) {
    const l = list, size = l.wide ? 6 : 12, mine = ++asked; l.page = n; l.items = null; l.note = ''; l.spelling = false; draw();
    try {
      const r = await l.load(n * size, size); if (mine !== asked) return; if (!r.items.length && n) { turn(0); return; }
      if (l.of && !l.wide && r.total === 1) { open(season(r.items[0], l.of)); return; } // only one season, so straight to its episodes
      l.items = r.items; l.total = r.total; if (!r.items.length) l.note = 'Nothing here yet.';
    } catch (e) { if (mine !== asked) return; l.items = []; l.note = e.say || 'That did not load. Try again.'; } draw();
  }
  // How many there are under each letter, for A to Z. As in src/music.js, it is left out if the counts don't add up to the list.
  async function spell(l) { try { const all = (await get(`/library/sections/${l.section}/firstCharacter`, { type: l.type })).Directory || []; let n = 0; l.letters = all.map((d) => { const at = n; n += Number(d.size); return { title: d.title, at }; }); l.counted = n; if (l === list && !now) draw(); } catch { /* the list works without it */ } }
  const pickTab = (i, k = tabs[i].at || 0) => { tab = i; tabs[i].at = k; trail = []; open(tabs[i].lists[k]); };
  const into = (l) => { trail.push(list); open(l); };
  const kids = async (key) => ((await get(`/library/metadata/${key}/children`, { excludeAllLeaves: 1 })).Metadata || []).filter((m) => m.ratingKey); // all of them. Without the 1, Plex puts an "All episodes" among the seasons
  const inside = (key) => page(`/library/metadata/${key}/children`, { excludeAllLeaves: 1 });
  const season = (m, of) => ({ title: `${m.parentTitle || of.show.title}: ${m.title}`, wide: true, of, load: inside(m.ratingKey), page: of.next?.parentRatingKey === m.ratingKey ? Math.max(0, Math.floor((of.next.index - 1) / 6)) : 0 }); // it opens where you are in it
  async function reach(of) { try { const m = (await get(`/library/metadata/${of.show.ratingKey}`, { includeOnDeck: 1 })).Metadata?.[0]; of.next = [m?.OnDeck?.Metadata || []].flat()[0] || null; if (list?.of === of && !now) draw(); } catch { /* you can still choose one yourself */ } } // the episode you have got to
  async function follows(m) { // the episode after this one, in the same season or the next
    const all = await kids(m.parentRatingKey), i = all.findIndex((x) => x.ratingKey === m.ratingKey); if (i < 0) return null; if (all[i + 1]) return all[i + 1]; if (!m.parentIndex) return null; // nothing comes after the specials
   
    const more = (await kids(m.grandparentRatingKey)).filter((x) => x.index > m.parentIndex).sort((a, b) => a.index - b.index)[0]; return more ? (await kids(more.ratingKey))[0] || null : null;
  }
  function choose(m) {
    if (m.type === 'show') { const of = { show: m, next: null }; into({ title: m.title, of, load: inside(m.ratingKey) }); reach(of); }
    else if (m.type === 'season') into(season(m, list.of));
    else play(m);
  }
  async function shelves() { // shows first, then movies. A kind with more than one library has a button for each, the biggest first
    try {
      const libs = ((await get('/library/sections')).Directory || []).flatMap((d) => { const type = { movie: 1, show: 2 }[d.type]; return type ? [{ title: d.title, section: d.key, type, load: page(`/library/sections/${d.key}/all`, { type, sort: 'titleSort' }) }] : []; }), count = new Map();
      await Promise.all(libs.map(async (l) => count.set(l, await l.load(0, 0).then((r) => r.total, () => 0))));
      tabs = [...[['Shows', 2], ['Movies', 1]].map(([title, type]) => ({ title, lists: libs.filter((l) => l.type === type).sort((a, b) => count.get(b) - count.get(a)).slice(0, 8) })).filter((t) => t.lists.length), { title: 'Continue Watching', lists: [{ title: 'Continue Watching', mixed: true, load: page('/library/onDeck') }] }]; pickTab(0);
    } catch (e) { list = { title: 'Videos', items: [], note: e.say || 'Your videos did not load. Try again.', load: async () => ({ items: [], total: 0 }) }; tabs = []; draw(); }
  }
  function mark(m, at, length) { // how far you got, on what is on the screen already. Plex hears it from `report`
    const seen = length > 0 && at / length > WATCHED, first = seen && !m.viewCount, o = seen ? { viewOffset: 0, viewCount: (m.viewCount || 0) + (first ? 1 : 0) } : { viewOffset: Math.round(at * 1000) };
    for (const l of [list, ...trail]) for (const x of l?.items || []) { if (x.ratingKey === m.ratingKey) Object.assign(x, o); else if (first && [m.parentRatingKey, m.grandparentRatingKey].includes(x.ratingKey) && x.leafCount) x.viewedLeafCount = (x.viewedLeafCount || 0) + 1; } Object.assign(m, o);
    clearTimeout(late); late = setTimeout(() => { if (now || !list || plex.status !== 'in') return; if (list.mixed) turn(list.page); else if (list.of) reach(list.of); }, 1000); // Plex needs a moment before it can say what comes next
  }
  onPlex(() => { if (plex.status !== 'in') { tabs = []; list = null; trail = []; if (own()) stop(); } else if (on === 'videos' && !tabs.length) shelves(); draw(); });

  // ---- playing it
  // now.meta: a friend's film, which your own Plex has as well
  const source = () => { hls?.destroy(); hls = null; begun = false; if (now.guest && !now.house && !now.meta) { el.removeAttribute('src'); hls = now.reel(el, fail); return; } const m = now.meta || now; if (now.house) { el.src = now.url; return; } if (!pieces) { el.src = fileUrl(m); return; } const url = piecesUrl(m, session); if (Hls.isSupported()) { hls = new Hls({ maxBufferLength: 40 }); hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); }); hls.loadSource(url); hls.attachMedia(el); } else el.src = url; };
  function play(m, still = false) { // still: the next episode, which stays silent if the one before it was
    if (now) stop(false); now = m; trouble = ''; pieces = !m.house && (m.meta ? !plain(m.meta) : !m.guest && !plain(m)); session = `${Date.now()}-${m.ratingKey}`; resume = (m.viewOffset || 0) / 1000; told = 0; muted = still && muted; el.playbackRate = 1; if (!m.guest && !muted) quietMusic(); source(); film.visible = at.out !== false; go(); if (!m.guest) say(`Now showing: ${m.type === 'episode' ? `${m.grandparentTitle}: ` : ''}${m.title}.`); draw();
    if (own() && m.type === 'episode') follows(m).then((n) => { if (now !== m) return; after = n; if (!bare) drawKeys(); }).catch(() => {});
  }
  const advance = () => { stir(); if (after) play(after, true); }, hold = () => { if (up) { up.at = Infinity; up.left = 0; drawKeys(); } }; // hold: the next episode waits until you press play
  const go = () => el.play().catch((e) => { if (e.name === 'NotAllowedError') { trouble = 'Press play to start.'; draw(); } });
  function stop(redraw = true) { if (!now) return; if (own() && el.currentTime > 0) mark(now, el.currentTime, el.duration); if (own() && plex.server) { report(now, 'stopped', el.currentTime, el.duration, session); if (pieces) stopPieces(session); } if (now.meta && pieces && plex.server) stopPieces(session); now = after = up = null; hls?.destroy(); hls = null; el.pause(); el.removeAttribute('src'); el.load(); film.visible = false; if (redraw) draw(); }
  function fail() { if (!now) return; if (now.meta) { if (pieces) stopPieces(session); if (pieces && ++now.tries > 1) { now.meta = null; now.tries = 0; pieces = false; } else { pieces = true; session = `${Date.now()}-${now.meta.ratingKey}`; } const m = now; setTimeout(() => { if (now === m) { source(); go(); } }, 300); return; } if (now.guest && !now.house && ++now.tries < 4) { const m = now; setTimeout(() => { if (now === m) { source(); go(); } }, 1500); return; } if (own() && !pieces) { pieces = true; resume = el.currentTime || resume; source(); go(); return; } trouble = now.house ? 'The sample can’t play in this window.' : `This one won’t play here${now.guest && now.why ? `: your friend’s Plex would not make a second copy of it (${now.why})` : ''}.`; film.visible = false; draw(); }
  const skip = (s) => { stir(); if (now?.guest) { ask(s < 0 ? 'back' : 'ahead'); return; } if (up && s > 0) { advance(); return; } if (isFinite(el.duration)) { el.currentTime = Math.max(0, Math.min(el.duration - 1, el.currentTime + s)); if (up) { up = null; go(); draw(); } else drawKeys(); } };
  const toggle = () => { stir(); if (now?.guest && !trouble) { ask(el.paused ? 'play' : 'pause'); return; } if (up) { advance(); return; } trouble = ''; if (el.paused) go(); else el.pause(); };
  function sound(yes) { stir(); muted = !yes; if (yes) quietMusic(); drawKeys(); }
  el.addEventListener('loadedmetadata', () => { if (resume > 30 && resume < el.duration - 30) el.currentTime = resume; resume = 0; fit(); drawKeys(); });
  el.addEventListener('error', () => { if (now && el.getAttribute('src')) fail(); });
  for (const k of ['play', 'pause']) el.addEventListener(k, () => { if (!now) return; stir(); if (k === 'play') trouble = ''; if (own()) report(now, k === 'play' ? 'playing' : 'paused', el.currentTime, el.duration, session); draw(); });
  el.addEventListener('ended', () => { if (!now) return; if (own()) seen(now); if (!after) { stop(); return; } mark(now, 1, 1); up = { at: performance.now() + NEXT, left: 0 }; draw(); });

  // ---- drawing
  function drawKeys() {
    keys.clear(now ? '#000' : INK.deep); if (at.close) keys.button('Roll it up', 30, 22, 400, 147, at.close, { size: 70 }); else keys.button('Menu', 30, 22, 400, 147, () => turnTo('menu'), { on: on === 'menu', size: 76 }); keys.button('Videos', 460, 22, 400, 147, () => { if (now) stop(); turnTo('videos'); }, { on: on === 'videos', size: 76 });
    if (now) { keys.button('', 1000, 22, 200, 147, toggle, { icon: el.paused ? 'play' : 'pause' }); keys.button('Back 10', 1225, 22, 290, 147, () => skip(-10), { size: 62 }); keys.button('Ahead 30', 1540, 22, 310, 147, () => skip(30), { size: 62 }); if (after) keys.button('Next', 1875, 22, 170, 147, advance, { size: 56 });
      keys.button(muted ? 'Sound off' : 'Sound on', after ? 2065 : 1875, 22, after ? 290 : 330, 147, () => sound(muted), { size: after ? 56 : 62, on: !muted }); keys.text(up ? (up.left ? `in ${up.left}` : '') : clock(el.currentTime), 2560, 118, { size: after ? 56 : 68, align: 'right' }); }
    else if (along?.()) keys.button('Watch along', 1000, 22, 520, 147, along(), { on: true, size: 76 });
    else keys.text(on === 'menu' ? 'Point at a drink to order it' : plex.status === 'in' ? plex.server.name : '', 2560, 118, { size: 60, weight: 400, align: 'right', color: INK.soft, max: 1500 });
    keys.done();
  }
  function draw() {
    drawKeys(); if (on === 'menu') { menu.material.map = drinks.map; menu.userData.kind = 'menu'; menu.userData.rows = drinks.rows; film.visible = false; return; }
    if (menu.material.map !== ui.map) { menu.material.map = ui.map; menu.material.needsUpdate = true; } menu.userData.kind = 'panel'; menu.userData.rows = ui.rows; film.visible = !!now && !up && !trouble.includes('play ') && at.out !== false; const { W, H } = ui;
    if (up) { drawNext(); ui.done(); return; }
    if (now) {
      ui.clear('#000'); ui.zone(0, 0, W, H, toggle, { plain: true }); if (trouble) ui.text(trouble, W / 2, 1020, { size: 90, align: 'center' }); // the film is in the middle, with the title over it and the buttons under it
      ui.text(now.type === 'episode' ? `${now.grandparentTitle}: ${now.title}` : now.title, 60, 130, { size: 92, weight: 900, max: W - 120 }); ui.text(now.guest ? `From ${now.who === 'Your friend' ? 'your friend' : now.who}` : now.house ? 'A sample made for this screen' : [now.type === 'episode' ? spelled(now) : now.year, now.duration && `${Math.round(now.duration / 60000)} min`].filter(Boolean).join(', '), 60, 215, { size: 60, weight: 400, color: INK.soft });
      ui.done(); return;
    }
    ui.clear();
    if (plex.status !== 'in') { drawDoor(); ui.done(); return; }
    const libs = trail.length ? [] : tabs[tab]?.lists || [], two = libs.length > 1, top = two ? 325 : 205; // two: a second row of buttons, one for each library of this kind
    if (trail.length) { const n = list.of?.next; ui.button('Back', 50, 40, 260, 130, () => { asked++; list = trail.pop(); if (list.items) draw(); else turn(list.page); }, { size: 64 }); ui.text(list.title, 350, 128, { size: 80, weight: 900, max: n ? 1130 : 2150 }); if (n) ui.button(`${n.viewOffset ? 'Go on with' : 'Play'} ${[code(n), n.title].filter(Boolean).join(': ')}`, 1520, 40, 1030, 130, () => play(n), { size: 54, on: true }); }
    else { let x = 50; const w = Math.min(560, (2120 - 25 * tabs.length) / Math.max(1, tabs.length)); tabs.forEach((t, i) => { ui.button(t.title, x, 40, w, 130, () => pickTab(i), { on: i === tab, size: 58 }); x += w + 25; }); ui.button('Sign out', 2270, 40, 280, 130, signOut, { size: 54 }); }
    if (two) { const w = Math.min(480, (2500 - 20 * (libs.length - 1)) / libs.length); libs.forEach((l, i) => ui.button(l.title, 50 + i * (w + 20), 195, w, 100, () => pickTab(tab, i), { on: i === (tabs[tab].at || 0), size: 48 })); }
    if (!list?.items) ui.text('Loading…', W / 2, 900, { size: 90, align: 'center', color: INK.soft });
    else if (list.note) ui.lines(list.note, W / 2, 880, 1900, { size: 84, align: 'center' });
    else {
      const cols = list.wide ? 3 : 6, size = cols * 2, n = Math.ceil(list.total / size), az = list.letters?.length > 1 && list.counted === list.total;
      if (list.spelling) list.letters.slice(0, 36).forEach((c, i) => ui.button(c.title, 50 + i % 9 * 280, top + 60 + Math.floor(i / 9) * 300, 260, 270, () => turn(Math.floor(c.at / size)), { size: 120 }));
      else {
        const cw = 2500 / cols, ch = (1635 - top) / 2, ph = list.wide ? 455 : two ? 500 : 560, pw = list.wide ? 795 : Math.round(ph * .667), again = () => { clearTimeout(soon); soon = setTimeout(draw, 150); };
        list.items.slice(0, size).forEach((m, i) => { const x = 50 + (i % cols) * cw + (cw - pw) / 2, y = top + Math.floor(i / cols) * ch, t = m.type === 'episode' && list.mixed ? m.grandparentThumb || m.thumb : m.thumb || m.parentThumb || m.grandparentThumb; poster(m, t, x, y, pw, ph, again);
          if (done(m)) { ui.box(x + pw - 84, y + 14, 70, 70, INK.gold, 35); ui.g.strokeStyle = INK.navy; ui.g.lineWidth = 11; ui.g.beginPath(); ui.g.moveTo(x + pw - 67, y + 50); ui.g.lineTo(x + pw - 54, y + 64); ui.g.lineTo(x + pw - 31, y + 35); ui.g.stroke(); } // seen it
          if (m.viewOffset && m.duration) { ui.box(x, y + ph - 16, pw, 16, '#00000088', 0); ui.box(x, y + ph - 16, pw * m.viewOffset / m.duration, 16, INK.gold, 0); }
          ui.text(name(m), x, y + ph + 58, { size: 50, max: pw }); ui.text(under(m), x, y + ph + 114, { size: 44, weight: 400, color: INK.soft, max: pw }); ui.zone(x - 10, y - 10, pw + 20, ch - 20, () => choose(m)); });
      }
      if (n > 1) { if (list.page && !list.spelling) ui.button('Previous', 50, 1665, 420, 115, () => turn(list.page - 1), { size: 60 }); ui.text(`${list.page + 1} of ${n}`, az ? 1080 : W / 2, 1745, { size: 60, align: 'center', color: INK.soft }); if (az) ui.button('A to Z', 1240, 1665, 360, 115, () => { list.spelling = !list.spelling; draw(); }, { size: 60, on: list.spelling }); if (list.page < n - 1 && !list.spelling) ui.button('Next', W - 470, 1665, 420, 115, () => turn(list.page + 1), { size: 60 }); }
    }
    ui.done();
  }
  function poster(m, t, x, y, pw, ph, again) { // its picture, or its name until there is one
    const img = t && picture(art(t, Math.round(pw), ph), again); ui.box(x, y, pw, ph, INK.lift, 10); if (!img) { ui.lines(m.title, x + pw / 2, y + ph * .42, pw - 50, { size: 54, weight: 700, align: 'center', color: INK.soft }); return; }
    const s = Math.max(pw / img.width, ph / img.height), w = pw / s, h = ph / s; ui.g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, x, y, pw, ph);
  }
  function drawNext() { // an episode has ended, and this is the one after it
    const { W } = ui, m = after; ui.clear('#000'); ui.text('Next episode', W / 2, 250, { size: 80, weight: 900, align: 'center', color: INK.gold }); poster(m, m.thumb || m.grandparentThumb, W / 2 - 530, 330, 1060, 600, () => { if (up) draw(); });
    ui.text(`${m.grandparentTitle}: ${m.title}`, W / 2, 1070, { size: 92, weight: 900, align: 'center', max: W - 200 }); ui.text(spelled(m), W / 2, 1160, { size: 60, weight: 400, align: 'center', color: INK.soft }); ui.button('Play it now', W / 2 - 630, 1270, 610, 190, advance, { size: 84, on: true }); ui.button('Stop here', W / 2 + 20, 1270, 610, 190, () => stop(), { size: 84 });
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
    if (to === at) return; if (now && !el.paused) el.pause(); hold(); if (at === home) { left = on; menu.material.map = drinks.map; menu.userData.kind = 'menu'; menu.userData.rows = drinks.rows; } film.visible = false; bare = false; dusk = 0; shade().visible = false; spots.length = 0;
    at = to; ({ menu, strip, film } = to); on = to === home ? left : 'videos'; dress(); draw();
  }

  function follow(m) { // a friend's film, or nothing once it is over or you have gone
    if (m) { if (!now?.guest) was = on; on = 'videos'; play(m); } else if (now?.guest) { stop(false); on = at === home ? was : 'videos'; if (on === 'videos') begin(); else draw(); }
  }
  const cue = (what) => { if (!now || now.guest) return; if (what === 'play' && el.paused) toggle(); if (what === 'pause' && !el.paused) toggle(); if (what === 'back') skip(-10); if (what === 'ahead') skip(30); }; // they pressed a button on what is playing from here

  let then = 0; draw();
  return {
    el, turnTo, play, wear, begin, follow, cue, go, stop: () => stop(), redraw: drawKeys, get blocked() { return !!trouble; }, get film() { return film; }, get showing() { return now; }, get list() { return list; }, get tabs() { return tabs; }, get next() { return up && after; }, choose, get on() { return on; }, get muted() { return muted; }, get bare() { return bare && dusk === 1; },
    hush() { hold(); if (now && !muted) { muted = true; drawKeys(); } }, // the music was turned on, so the picture carries on without sound
    away() { if (now && !el.paused) el.pause(); hold(); },
    point(list) { // where the pointers are, every frame. One that comes onto the screen, or moves on it, brings the buttons back; a hand that only rests there doesn't
      const t = performance.now(); list.forEach((f, i) => { const s = spots[i], o = f?.h.object; if (o !== menu && o !== strip) { if (s && t - s.t > 1500) spots[i] = null; return; } const p = f.h.point; if (!s || s.p.distanceTo(p) > f.h.distance * SWAY) { stir(); spots[i] = { p: p.clone(), t }; } else { s.p.lerp(p, Math.min(1, (t - s.t) / 3000)); s.t = t; } });
    },
    tick(t, head) {
      const ms = performance.now(), dt = Math.min(100, ms - before); before = ms; if (!begun && now && !el.paused) { stir(); begun = el.readyState > 2; } const rest = !!now && !el.paused && !trouble && ms - last > REST;
      if (rest !== bare) { bare = rest; strip.userData.rows = bare ? asleep : keys.rows; if (!bare) drawKeys(); } const k = dusk; dusk = Math.max(0, Math.min(1, dusk + (bare ? dt / OUT : -dt / IN))); if (dusk !== k) { const m = shade(); m.visible = dusk > 0; m.material.opacity = dusk; }
      if (!now || t - then < 250) return; then = t; if (up && up.at < Infinity) { const s = Math.ceil((up.at - ms) / 1000); if (s < 1) { advance(); return; } if (s !== up.left) { up.left = s; drawKeys(); } } near = Math.max(.35, Math.min(1, 1.2 - head.distanceTo(menu.position) / 9)); el.muted = muted; el.volume = near; const s = Math.floor(el.currentTime); if (s !== told) { told = s; if (!bare) drawKeys(); if (s % 10 === 0 && !el.paused && own()) report(now, 'playing', s, el.duration, session); } },
  };
}
