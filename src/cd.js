import * as THREE from 'three';
import { clock, picture, square } from './panel.js';
import { canvas, texture } from './paint.js';
import { door } from './sounds.js';
import { mark } from './plex.js';

// The den's CD player, and the myStereo screen beside it. The same player and the same Plex sign-in as the other rooms, but started here it plays from here.
// The drawer stands open and waits. Press play and it takes the disc in, and only then does the music start. Between songs it opens and shuts again, and for another album it comes out with another disc, which wears that album's cover.
// The drawer is part of the baked room (`cd:` in src/places/rec.js) and only slides here. music.ritual makes the music wait for it.
const DRAWER = 950, SWAP = 520, READ = 420, SAME = 180, LIFT = .13; // in ms: the drawer, one way; one disc for another; finding the first song; a pause when the disc is the same. LIFT: how far up a disc goes as it is changed, in metres
export function cdPlayer(place, music, { over, still }) { // over: src/main.js's, something that takes a while
  const { p, r, w, h } = place.def.deck.screen, glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, .002), new THREE.MeshBasicMaterial()); glass.position.set(...p); glass.rotation.set(r[0], r[1], 0, 'YXZ'); place.group.add(glass); music.attach(glass, [w, h]); place.hits.push(glass);
  const map = place.group.getObjectByName('display').material.map, c = map.image, g = c.getContext('2d'); let said = '';
  function show(track, time) { // the little green window on the front
    const s = `${track} ${time}`; if (s === said) return; said = s; g.shadowBlur = 0; g.fillStyle = '#04140e'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#5affb0'; g.shadowColor = '#2affa0'; g.shadowBlur = 14; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 30px Lato'; g.fillText('TRACK', 28, 46); g.fillText('DISC', 260, 46); g.font = '900 78px Lato'; g.fillText(track, 28, 122); g.fillText(time, 260, 122); map.needsUpdate = true;
  }
  const { tray } = place.def, drawer = place.pieces.cd, [lc, lg] = canvas(384, 384), face = texture(lc), disc = new THREE.Mesh(new THREE.CircleGeometry(.0595, 48).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: face, transparent: true })), spot = new THREE.Vector3(...tray.p); place.group.add(disc); drawer.userData.whole = true;
  let out = 1, up = 0, loads = 0, wearing = '', state = 'open', mood = null; // out: 1 is all the way open. up: how far the disc is lifted out. state: open, shut (on its way in), read, or '' once it is in
  function drawn() { const x = (1 - out) * tray.far; drawer.position.x = x; disc.position.set(tray.p[0] + x, tray.p[1] + up * LIFT, tray.p[2]); disc.visible = out > .02; disc.material.opacity = 1 - up; }
  const discOf = (m) => (!m || m.house ? 'house' : String(mark(m, m.parentRatingKey || m.ratingKey))) + (m?.guest && m.parentThumb ? ' seen' : ''); // seen: a friend's sleeve comes a little after its name
  function label(m) { // the printed side of a disc
    const g = lg, key = discOf(m), c = 192, round = (r) => { g.beginPath(); g.arc(c, c, r, 0, 7); }, mine = !m || m.house; wearing = key;
    const print = (i) => {
      g.clearRect(0, 0, 384, 384); g.fillStyle = '#c9ccd0'; round(191); g.fill(); g.save(); round(181); g.clip();
      if (i) square(g, i, 11, 11, 362); else { g.fillStyle = '#1c4a50'; g.fillRect(0, 0, 384, 384); g.strokeStyle = '#d0752f'; g.lineWidth = 5; round(166); g.stroke(); g.strokeStyle = '#e0a93f'; round(156); g.stroke(); g.fillStyle = '#f0e2c0'; g.textAlign = 'center'; g.font = '900 34px Lato'; g.fillText(mine ? 'House tunes' : String(m.parentTitle || m.title).slice(0, 18), c, 108); g.font = '400 24px Lato'; g.fillText(mine ? 'Runaway Anchor' : String(m.grandparentTitle || '').slice(0, 22), c, 300); }
      g.restore(); g.fillStyle = '#d8dbde'; round(46); g.fill(); g.fillStyle = '#9a9da2'; round(34); g.fill(); g.globalCompositeOperation = 'destination-out'; round(23); g.fill(); g.globalCompositeOperation = 'source-over'; face.needsUpdate = true;
    };
    print(null); const url = !mine && (m.guest ? m.parentThumb : music.coverOf(m)), come = () => { if (wearing !== key) return; const i = picture(url, come); if (i) try { print(i); } catch { /* a picture it may not read */ } }; if (url) come();
  }
  const ease = (t) => t * t * (3 - 2 * t), take = (ms, f) => over(still() ? 40 : ms, f);
  async function load(m) { // open, the right disc in, shut
    const mine = ++loads, on = () => mine === loads, slide = async (to) => { if (Math.abs(out - to) < .01) return; const from = out, part = Math.abs(to - from); state = to ? 'open' : 'shut'; door(to ? 'draw' : 'drawin', .34, DRAWER / 1000 * part); await take(DRAWER * part, (t) => { if (on()) { out = from + (to - from) * ease(t); drawn(); } }); };
    await slide(1); if (!on()) return; state = 'open'; const other = wearing !== discOf(m);
    if (other) { const from = up; await take(SWAP / 2 * (1 - from), (t) => { if (on()) { up = from + (1 - from) * ease(t); drawn(); } }); if (!on()) return; up = 1; label(m); }
    if (up > 0) { const from = up; await take(SWAP, (t) => { if (on()) { up = from * (1 - ease(t)); drawn(); } }); } else await take(SAME, () => {});
    if (on()) await slide(0); if (!on()) return; state = 'read'; await take(READ, () => {}); if (on()) state = '';
  }
  function set(to, m) { loads++; out = to; up = 0; state = to ? 'open' : ''; if (m && wearing !== discOf(m)) label(m); drawn(); } // at once, with nobody there to see it
  show('--', '-:--'); label(null); drawn();
  music.ritual = (m, home, at) => { if (home !== 'den') return null; if (at === 'rec') return load(m); set(0, m); return null; };
  music.skip = () => set(0); // you left while it was still going in
  return { glass, disc, get says() { return said; }, get drawer() { return out; }, get lifted() { return up; }, get wears() { return wearing; }, get state() { return state; }, tick() {
    const here = music.home === 'den' && music.song; if (!here && !state) set(1); // the music has moved to another player, so this one is waiting again
    if (here && music.guest) { if (out) set(0, here); else if (wearing !== discOf(here)) label(here); } // a friend put it on, and it already plays
    if (mood !== place.mood) { mood = place.mood; disc.material.color.copy(place.tone(spot)).multiplyScalar(1.6); }
    show(here ? String(music.number).padStart(2, '0') : '--', !here ? '-:--' : state === 'open' && music.waiting ? 'OPEN' : state && music.waiting ? 'READ' : clock(music.time));
  } };
}
