import { panel, picture, INK } from './panel.js';
import { plex, onPlex, signIn, cancel, wake, get, page, art, songUrl } from './plex.js';
import { TUNES } from './house.js';

// The music player behind the bar, for whoever is tending it, by the turntable in the listening room, and by the one in the office. Plays the house tunes, or the visitor's own Plex music.
// How much gets through the walls, by where it was started. The bar and the listening room share one sound system; the office has its own.
const HEARD = { house: { bar: 1, pit: 1, office: .22, landing: .16, berth: .3, well: .2 }, office: { office: 1, bar: .22, landing: .06, pit: .06, berth: .04, well: .12 } };
export function music(screen, { say, hushVideo }) {
  const ui = panel(1500, 1020), el = new Audio(); el.preload = 'auto'; screen.material.map = ui.map; Object.assign(screen.userData, { kind: 'panel', rows: ui.rows });
  const house = { title: 'House tunes', songs: true, load: async (s, n) => ({ items: TUNES.slice(s, s + n), total: TUNES.length }) };
  let picks = 0, tabs = [house], tab = 0, trail = [], list = null, asked = 0, soon = 0, queue = [], at = -1, converted = false, loud = .7, place = 'bar', home = 'house', note = '', missed = 0, from = null; const N = 5; // from: the record it was started from, if it was one
  const here = () => { home = place === 'office' ? 'office' : 'house'; level(); }; // it plays from wherever you last pressed play
  const song = () => queue[at], cover = (m) => (m.house ? null : m.thumb || m.composite || m.parentThumb || m.grandparentThumb);
  const who = (m) => (m.house ? m.by : m.type === 'track' ? m.originalTitle || m.grandparentTitle : m.type === 'album' ? m.parentTitle : m.type === 'playlist' ? `${m.leafCount || 0} songs` : '');

  function open(l) { list = { page: 0, items: null, total: 0, ...l }; turn(0); }
  async function turn(n) { const l = list, mine = ++asked; l.page = n; l.items = null; l.note = ''; draw(); try { const r = await l.load(n * N, N); if (mine !== asked) return; l.items = r.items; l.total = r.total; if (!r.items.length) l.note = 'Nothing here yet.'; } catch (e) { if (mine !== asked) return; l.items = []; l.note = e.say || 'That did not load. Try again.'; } draw(); }
  const pickTab = (i) => { tab = i; trail = []; open(tabs[i]); }, into = (l) => { trail.push(list); open(l); };
  async function choose(m, i) {
    const kids = `/library/metadata/${m.ratingKey}/children`;
    if (m.type === 'artist') into({ title: m.title, load: page(kids) }); else if (m.type === 'album') into({ title: m.title, songs: true, load: page(kids) }); else if (m.type === 'playlist') into({ title: m.title, songs: true, load: page(`/playlists/${m.ratingKey}/items`) });
    else { // start it now, while the press still counts, then line up the rest of the list behind it
      const l = list, n = l.page * N + i; here(); queue = [m]; at = 0; missed = 0; from = null; start(); try { const r = await l.load(0, 500), k = r.items.findIndex((x, j) => j >= n && (x.ratingKey === m.ratingKey)); if (song() === m && k >= 0) { queue = r.items; queue[k] = m; at = k; draw(); } } catch { /* it still plays the one song */ }
    }
  }
  async function shuffle() { const l = list; try { const r = await l.load(0, 500), q = r.items.slice(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } if (q.length) { here(); queue = q; at = 0; missed = 0; from = null; start(); } } catch (e) { note = e.say; draw(); } }
  async function shelves() {
    try { const lib = ((await get('/library/sections')).Directory || []).find((d) => d.type === 'artist'), of = (type) => page(`/library/sections/${lib.key}/all`, { type, sort: 'titleSort' });
      tabs = [house, { title: 'Playlists', load: page('/playlists', { playlistType: 'audio' }) }, ...(lib ? [{ title: 'Albums', load: of(9) }, { title: 'Artists', load: of(8) }] : [])]; pickTab(1);
    } catch (e) { note = e.say || 'Your music did not load.'; draw(); }
  }
  onPlex(() => { if (plex.status === 'in') { if (tabs.length === 1) shelves(); } else if (tabs.length > 1) { tabs = [house]; if (song() && !song().house) { el.pause(); el.removeAttribute('src'); queue = []; at = -1; } pickTab(0); } draw(); });

  function start(convert = false) { const m = song(); if (!m) return; converted = convert; note = ''; el.src = m.house ? m.url : songUrl(m, convert); hushVideo(); el.play().catch((e) => { if (e.name === 'NotAllowedError') { note = 'Press play to start.'; draw(); } }); if (!convert) say(`Playing ${m.title}${who(m) ? `, ${who(m)}` : ''}.`); draw(); }
  async function playAlbum(m, rec) { here(); from = rec; const mine = ++picks; try { const r = await page(`/library/metadata/${m.ratingKey}/children`)(0, 300); if (mine !== picks) return; if (!r.items.length) throw Object.assign(new Error(), { say: `${m.title} has no songs on it.` }); queue = r.items; at = 0; missed = 0; start(); } catch (e) { if (mine !== picks) return; note = e.say || `${m.title} won’t play here.`; say(note); draw(); } }
  function playHouse(m, rec) { here(); from = rec; picks++; const k = TUNES.indexOf(m); queue = [...TUNES.slice(k), ...TUNES.slice(0, k)]; at = 0; missed = 0; start(); }
  function step(d) { if (!queue.length) return; at = (at + d + queue.length) % queue.length; start(); }
  const toggle = () => { if (el.paused) here(); if (!song()) { queue = TUNES.slice(); at = 0; missed = 0; from = null; start(); } else if (el.paused) { hushVideo(); el.play().catch(() => {}); } else el.pause(); };
  const louder = (d) => { loud = Math.max(0, Math.min(1, Math.round((loud + d) * 10) / 10)); level(); draw(); }, level = () => { const v = loud * (HEARD[home][place] || 0); el.volume = v; el.muted = !v; };
  el.addEventListener('ended', () => step(1)); el.addEventListener('play', draw); el.addEventListener('pause', draw); el.addEventListener('playing', () => { missed = 0; });
  el.addEventListener('error', () => { const m = song(); if (!m || !el.getAttribute('src')) return; if (!m.house && !converted) { start(true); return; } note = m.house ? 'The house tunes can’t play in this window.' : `${m.title} won’t play here.`; draw(); if (!m.house && ++missed < 3 && queue.length > 1) setTimeout(() => step(1), 1200); });

  function draw() {
    const { W } = ui; ui.clear();
    if (trail.length) { ui.button('Back', 30, 28, 180, 100, () => { asked++; list = trail.pop(); draw(); }, { size: 46 }); ui.text(list.title, 236, 95, { size: 54, weight: 900, max: 930 }); }
    else { const w = tabs.length > 1 ? 260 : 420; tabs.forEach((t, i) => ui.button(t.title, 30 + i * (w + 16), 28, w, 100, () => pickTab(i), { on: i === tab, size: tabs.length > 1 ? 42 : 48 })); }
    if (plex.status === 'out') ui.button('Sign in to Plex', W - 460, 28, 430, 100, signIn, { size: 48 }); else if (list?.songs && list.items?.length) ui.button('Shuffle', W - 270, 28, 240, 100, shuffle, { size: 46 });
    if (plex.status === 'code') { ui.box(30, 150, W - 60, 600, INK.deep); ui.lines('On your phone or computer, go to plex.tv/link and type:', 80, 235, 1300, { size: 54, weight: 700 }); ui.text(plex.code.toUpperCase().split('').join(' '), W / 2, 500, { size: 190, weight: 900, color: INK.gold, align: 'center' }); ui.button('Cancel', W / 2 - 150, 600, 300, 110, cancel, { size: 50 }); }
    else if (plex.status === 'asking' || plex.status === 'finding') ui.text(plex.status === 'asking' ? 'Asking Plex for a code…' : 'Finding your Plex server…', W / 2, 440, { size: 60, align: 'center' });
    else if (!list?.items) ui.text('Loading…', W / 2, 440, { size: 60, align: 'center', color: INK.soft });
    else if (list.note) ui.lines(list.note, W / 2, 430, 1200, { size: 56, align: 'center' });
    else {
      const n = Math.ceil(list.total / N), w = n > 1 ? 1230 : W - 60; list.items.slice(0, N).forEach((m, i) => { const y = 150 + i * 120, on = song() && (m === song() || (m.ratingKey && m.ratingKey === song().ratingKey)), t = cover(m), img = t && plex.server && picture(art(t, 110, 110), () => { clearTimeout(soon); soon = setTimeout(draw, 150); }); ui.box(30, y, w, 110, on ? INK.lift : INK.deep, 14); if (img) ui.g.drawImage(img, 38, y + 8, 94, 94); else ui.icon('play', 84, y + 55, 22, on ? INK.gold : INK.soft); ui.text(m.title, 156, y + 52, { size: 46, color: on ? INK.gold : INK.cream, max: w - 150 }); ui.text(who(m), 156, y + 95, { size: 36, weight: 400, color: INK.soft, max: w - 150 }); ui.zone(30, y, w, 110, () => choose(m, i)); });
      if (n > 1) { if (list.page) ui.button('Up', W - 210, 150, 180, 200, () => turn(list.page - 1), { size: 50 }); ui.text(`${list.page + 1} of ${n}`, W - 120, 462, { size: 40, align: 'center', color: INK.soft }); if (list.page < n - 1) ui.button('Down', W - 210, 550, 180, 200, () => turn(list.page + 1), { size: 50 }); }
    }
    ui.box(0, 780, W, 240, INK.deep, 0); const m = song(); ui.text(note || (m ? m.title : plex.note || 'Nothing playing'), 40, 862, { size: 50, weight: 900, color: note ? INK.gold : INK.cream, max: 640 }); if (m && !note) ui.text(who(m), 40, 922, { size: 40, weight: 400, color: INK.soft, max: 640 });
    ui.button('', 710, 805, 130, 180, () => { here(); step(-1); }, { icon: 'last' }); ui.button('', 856, 805, 170, 180, toggle, { icon: el.paused ? 'play' : 'pause', on: !el.paused }); ui.button('', 1042, 805, 130, 180, () => { here(); step(1); }, { icon: 'next' }); ui.button('–', 1210, 805, 80, 180, () => louder(-.1), { size: 80 }); ui.text(Math.round(loud * 10), 1335, 915, { size: 62, align: 'center' }); ui.button('+', 1385, 805, 80, 180, () => louder(.1), { size: 80 });
    ui.done();
  }
  pickTab(0); level();
  return { el, toggle, step, quiet() { if (!el.paused) el.pause(); }, move(to) { place = to; level(); if (to === 'bar' || to === 'pit' || to === 'office') wake(); }, playAlbum, playHouse,
    attach(m, size) { m.material.map = ui.map; m.material.needsUpdate = true; Object.assign(m.userData, { kind: 'panel', rows: ui.rows, size }); }, get from() { return from; }, set from(r) { from = r; },
    get progress() { const m = song(); return m ? Math.min(1, (at + (el.currentTime / (el.duration || 1e9))) / queue.length) : 0; }, get song() { return song(); }, get playing() { return !el.paused; }, get home() { return home; } };
}
