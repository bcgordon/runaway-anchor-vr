import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { panel, INK } from './panel.js';
import { mark, of, plex } from './plex.js';
import { TUNES } from './house.js';
import { songs, onBook, has, put, roll, keepRoll } from './songbook.js';
import { TICK } from './ear.js'; import { listen } from './listen.js';
import { DECK } from './grand.js';
import { sheetMusic } from './pictures.js'; import { settle } from './lean.js';

// The baby grand plays by itself. A song on it is the real recording, played from here, and the keys go down along with it.
// The songbook on the music desk has the songs. src/songbook.js keeps them, and src/ear.js works out the keys.
const WIDE = 1.29, WHITE = WIDE / 52, TOP = .742, BACK = .178; // the keyboard, measured from the piano: as wide as in grand.js, how high, and where the keys hinge
const NOTE = Array.from({ length: 88 }, (_, k) => { const n = (k + 9) % 12, black = [1, 3, 6, 8, 10].includes(n), white = Math.floor((k + 9) / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][n] - 5; return { black, x: -WIDE / 2 + (white + (black ? 1 : .5)) * WHITE }; }); // from the low A to the high C
const DIP = { white: .068, black: .08 }, DOWN = 45, UP = 16; // how far a key tips, and how fast it goes down and comes back up

// The keys in grand.js are baked in one piece and can't move, so these take their place. They wear the light that was baked on those, so they follow every lighting and lamp, and nothing has to be baked again.
// To be called before the room is cut into pieces (split in lean.js).
export function pianoKeys(place) {
  const [x, z, ry] = place.def.piano, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true); place.group.add(g);
  const back = g.matrixWorld.clone().invert(), v = new THREE.Vector3(), done = new Set(), from = { white: [[], []], black: [[], []] }; let tones = null, under = null;
  place.pieces.dome.traverse((m) => { // the room close by, and the thinner one drawn from the office
    if (!m.isMesh || m.name !== 'dome:plain' || done.has(m.geometry)) return; done.add(m.geometry); const P = m.geometry.attributes.position, I = m.geometry.index.array, inside = new Uint8Array(P.count), out = [];
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(back); if (Math.abs(v.x) > .66 || v.y < .715 || v.y > .76 || v.z < .17 || v.z > .335) continue; inside[i] = 1; const kind = Math.abs(v.y - TOP) < .0002 && Math.abs(v.x) > .636 ? 'white' : v.y > .755 ? 'black' : null; // the four corners of the white, and the tops of the black
      if (kind && !tones) from[kind][v.x < 0 ? 0 : 1].push(i); }
    for (let i = 0; i < I.length; i += 3) if (!(inside[I[i]] && inside[I[i + 1]] && inside[I[i + 2]])) out.push(I[i], I[i + 1], I[i + 2]); m.geometry.setIndex(out); tones ||= m.geometry.attributes.color; under ||= m.material;
  });
  const look = new THREE.MeshBasicMaterial({ vertexColors: true }), sides = (w, h, d) => { const q = new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, d / 2), N = q.attributes.normal, c = []; for (let i = 0; i < N.count; i++) { const s = N.getY(i) > .5 ? 1 : N.getZ(i) > .5 ? .8 : .4; c.push(s, s, s); } q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return q; };
  const set = {}, slot = [], at = new Float32Array(88), step = new THREE.Matrix4(), q = { white: 0, black: 0 };
  for (const [kind, geo] of [['white', sides(WHITE - .0016, .02, .155)], ['black', sides(.012, .026, .092)]]) { const m = set[kind] = new THREE.InstancedMesh(geo, look, kind === 'white' ? 52 : 36); m.name = `keys:${kind}`; g.add(m); }
  const pose = (k) => { const { black, x } = NOTE[k], kind = black ? 'black' : 'white'; step.makeRotationX(at[k] * DIP[kind]).setPosition(x, black ? TOP + .014 : TOP, black ? BACK + .002 : BACK); set[kind].setMatrixAt(slot[k], step); set[kind].instanceMatrix.needsUpdate = true; };
  NOTE.forEach(({ black }, k) => { slot[k] = q[black ? 'black' : 'white']++; pose(k); });
  const tint = new THREE.Color(), light = { white: [new THREE.Color(), new THREE.Color()], black: [new THREE.Color(), new THREE.Color()] }; let was = '';
  function wear() { // the light on them, from left to right
    let now = ''; for (const kind of ['white', 'black']) from[kind].forEach((list, s) => { const c = [0, 0, 0]; for (const i of list) { c[0] += tones.getX(i); c[1] += tones.getY(i); c[2] += tones.getZ(i); } light[kind][s].setRGB(...c.map((n) => n / (list.length || 1))); now += light[kind][s].getHexString(); }); look.color.copy(under.color); if (now === was) return; was = now;
    NOTE.forEach(({ black, x }, k) => { const kind = black ? 'black' : 'white', [a, b] = light[kind]; set[kind].setColorAt(slot[k], tint.copy(a).lerp(b, x / WIDE + .5)); }); for (const m of Object.values(set)) m.instanceColor.needsUpdate = true;
  }
  wear();
  return { g, at, light: light.white, wear, move(goal, dt) { for (let k = 0; k < 88; k++) { const to = goal[k], d = to - at[k]; if (!d) continue; at[k] = Math.abs(d) < .004 ? to : at[k] + d * (1 - Math.exp(-dt * (d > 0 ? DOWN : UP))); pose(k); } } };
}

export function pianola(place, keys, music, { say }) {
  const W = 1400, H = 600, ui = panel(W, H), goal = new Uint8Array(88), until = new Float32Array(88), paper = { page: '#f6eedb', fold: '#d9ccb0', ink: '#2f2822', soft: '#85786a', on: '#e7d3a1' };
  const lean = (w, h, y, z, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ map })); m.position.set(0, DECK + y, z); m.rotation.x = -.24; keys.g.add(m); return m; };
  // the songbook, open on the music desk. Choosing songs, a music screen stands in front of it, with a way back over the top.
  // Either can be put away, and then there is only sheet music on the desk. Press that for the songbook
  const book = lean(.6, .257, .014, -.078, ui.map); Object.assign(book.userData, { kind: 'panel', rows: ui.rows, size: [.6, .257] });
  const screen = lean(.6, .408, .012, .078, null), tag = panel(900, 90), shut = lean(.6, .06, .012, .078, tag.map); music.attach(screen, [.6, .408]); shut.geometry.translate(0, .414, 0); Object.assign(shut.userData, { kind: 'panel', rows: tag.rows, size: [.6, .06] }); tag.clear(INK.deep); tag.button('Back to the songbook', 0, 0, 590, 90, () => show('book'), { size: 46 }); tag.button('Put away', 602, 0, 298, 90, () => show('rest'), { size: 46 }); tag.done();
  const touch = new THREE.Mesh(new THREE.BoxGeometry(WIDE, .05, .17), new THREE.MeshBasicMaterial({ visible: false })); touch.position.set(0, .76, .26); touch.userData = { kind: 'piano', size: new THREE.Vector3(WIDE, .05, .17) }; keys.g.add(touch); place.hits.push(touch, book);
  const rest = lean(.19, .247, .137, -.112, null); { const one = rest.geometry.translate(0, -.1235, 0), two = one.clone(); rest.geometry = mergeGeometries([one.translate(-.0945, 0, 0), two.translate(.0945, 0, 0)]); Object.assign(rest.userData, { kind: 'piano', book: true, size: new THREE.Vector3(.39, .26, .012) }); }
  let desk = 'book', at = 0, last = -1, read = null, song = null, going = false, busy = null, shown = null, page = 0; const lost = new Set(), PAGE = 10; // lost: the songs that can't be listened to here
 
  const stands = { book: [book], choose: [screen, shut], rest: [rest] }, each = Object.values(stands).flat(); for (const m of each) m.visible = m === book;
  function show(what) { // what is on the music desk: the songbook, the screen to choose songs on, or only sheet music
    if (what === desk) return; desk = what; if (what === 'rest' && !rest.material.map) { rest.material.map = settle(sheetMusic()); rest.material.needsUpdate = true; }
    for (const m of each) { m.visible = stands[desk].includes(m); const i = place.hits.indexOf(m); if (i >= 0) place.hits.splice(i, 1); } place.hits.push(...stands[desk]);
    if (desk === 'choose') say('Open an album, or play a song, and press the little piano keys to put it on the piano.'); if (desk === 'rest') say('Press the sheet music to bring the songbook back.');
  }
  const list = () => (songs.length ? songs : TUNES), here = () => (music.home === 'piano' ? music.song : null), ready = (m) => m.house || (!m.guest && plex.status === 'in' && !!of(m)), find = (m) => list().findIndex((s) => m && mark(s) === mark(m));
  function play(i) { const all = list(); if (ready(all[i])) { music.playBook(all, i); return; } if (plex.status === 'finding') { say('Finding your Plex server. Try again in a moment.'); return; } if (plex.status === 'in') { say('The Plex server that song is on doesn’t answer just now.'); return; } show('choose'); say('Sign in to Plex to hear your songs.'); }
  const press = () => (here() ? music.playBook() : play(0)), step = (d) => { const n = list().length; if (music.guest && here()) { music.step(d); return; } play(here() ? (find(here()) + d + n) % n : 0); }; // press: the keys themselves, or the button. Starts and stops it
  const same = (all) => { let n = all.length > 1 ? all[0].title.length : 0; for (const { title } of all) while (n && title.slice(0, n) !== all[0].title.slice(0, n)) n--; while (n && !/[^.\s]\s$/.test(all[0].title.slice(0, n))) n--; return n; }; // how much of the front all the names share, in whole words, such as "Piano Sonata"
  function name(t, x, y, w, by) { // a song's name, 68 high. A long one goes on two lines, with the movement of a sonata on the second
    const wide = (s, size) => { ui.g.font = `700 ${size}px Lato`; return ui.g.measureText(s).width; }; if (wide(t, 42) <= w) { const end = ui.text(t, x, y + 47, { size: 42, color: paper.ink }); if (by && w - end > 120) ui.text(by, x + end + 18, y + 47, { size: 32, weight: 400, color: paper.soft, max: w - end - 18 }); return; }
    const part = t.match(/^(.+?)\s*[:–-]\s+((?:[IVX]+|\d+)[.:].+)$/) || t.match(/^(.+): (.{4,})$/); let cut = 0; if (!part) for (let i = t.indexOf(' '); i > 0 && wide(t.slice(0, i), 30) < w; i = t.indexOf(' ', i + 1)) cut = i;
    const [a, b] = part ? part.slice(1) : cut ? [t.slice(0, cut), t.slice(cut + 1)] : [t]; ui.text(a, x, y + 29, { size: Math.max(24, Math.min(30, Math.floor(30 * w / wide(a, 30)))), color: paper.ink, max: w }); if (b) ui.text(b, x, y + 60, { size: 30, weight: 400, color: paper.ink, max: w });
  }
  function draw() {
    const all = list(), now = here(), half = W / 2, pages = Math.ceil(all.length / PAGE); if (now !== shown) { shown = now; if (now && find(now) >= 0) page = Math.floor(find(now) / PAGE); } page = Math.min(page, pages - 1);
    ui.clear(paper.page); { const g = ui.g, s = g.createLinearGradient(half - 90, 0, half + 90, 0); s.addColorStop(0, 'rgba(120,96,60,0)'); s.addColorStop(.5, 'rgba(120,96,60,.42)'); s.addColorStop(1, 'rgba(120,96,60,0)'); g.fillStyle = s; g.fillRect(half - 90, 0, 180, H); }
    const one = songs.length && all.every((m) => m.parentRatingKey && m.parentRatingKey === all[0].parentRatingKey && m.host === all[0].host) && all[0], skip = one ? same(all) : 0; ui.text(one ? one.parentTitle : 'The piano plays', 40, 70, { size: 46, weight: 900, color: paper.ink, max: half - 100 });
    const news = now && !roll(now) ? (music.guest ? '' : lost.has(mark(now)) ? 'The keys can’t follow this one' : 'The keys are learning this one…') : one ? one.grandparentTitle : songs.length ? '' : 'Three house tunes, until you choose'; ui.text(news, W - 40, 68, { size: 34, weight: 400, align: 'right', color: paper.soft, max: half - 100 });
    all.slice(page * PAGE, page * PAGE + PAGE).forEach((m, i) => { const x = (i < PAGE / 2 ? 0 : half) + 30, y = 98 + i % (PAGE / 2) * 74, w = half - 60; if (now && mark(m) === mark(now)) ui.box(x, y, w, 68, paper.on, 12); name(m.title.slice(skip), x + 16, y, w - 32, one || m.house ? '' : m.originalTitle || m.grandparentTitle); ui.zone(x, y, w, 68, () => play(page * PAGE + i)); });
    const on = now && music.playing; ui.button('', 30, 482, 110, 96, () => step(-1), { icon: 'last' }); ui.button('', 152, 482, 140, 96, press, { icon: on ? 'pause' : 'play', on }); ui.button('', 304, 482, 110, 96, () => step(1), { icon: 'next' }); if (pages > 1) ui.button(`Page ${page + 1} of ${pages}`, 440, 482, 220, 96, () => { page = (page + 1) % pages; draw(); }, { size: 36 });
    ui.button('Choose songs', 716, 482, 234, 96, () => show('choose'), { size: 33 }); if (now && has(now)) ui.button('Take this off', 962, 482, 212, 96, () => say(put([now])), { size: 33 }); ui.button('Put away', 1186, 482, 184, 96, () => show('rest'), { size: 33 }); ui.done();
  }
  function study() { // works out the keys for what is playing, and then for what comes next, so that they are there in time. Never more than that, so the headset isn't kept busy
    const now = here(); if (busy || !now || music.guest) return; const all = music.queue, m = [now, all[(all.indexOf(now) + 1) % all.length]].find((s) => s && ready(s) && !roll(s) && !lost.has(mark(s))); if (!m) return;
    busy = listen(m).then((bytes) => keepRoll(m, bytes), (e) => { console.warn(`The piano can't follow this one: ${e.message}`); lost.add(mark(m)); }).finally(() => { busy = null; draw(); study(); });
  }
  onBook(() => { draw(); study(); }); for (const e of ['play', 'pause']) music.el.addEventListener(e, () => { draw(); if (here()) study(); }); draw();
  return { keys, book, screen, shut, rest, touch, press, play, show, get desk() { return desk; }, get songs() { return list(); }, get busy() { return !!busy; }, get goal() { return goal; },
    away() { if (desk === 'choose') show('book'); }, // you have left the room
    tick(dt) {
      keys.wear(); const [a, b] = keys.light, lit = Math.min(1, Math.max(.3, (a.g + b.g) * .62)); book.material.color.setScalar(lit); rest.material.color.setScalar(lit);
      const m = here(), r = m && roll(m); if (m !== song || r !== read || going !== music.playing) { if (music.guest || m !== song) draw(); song = m; read = r; going = music.playing; last = -1; }
      if (!r || !music.playing) goal.fill(0); else {
        const now = music.time * TICK, when = (i) => r[i * 4] + r[i * 4 + 1] * 256, n = r.length / 4; if (now < last || now - last > TICK) { until.fill(0); let lo = 0, hi = n; while (lo < hi) { const mid = lo + hi >> 1; if (when(mid) < now - 5) lo = mid + 1; else hi = mid; } at = lo; } last = now;
        for (; at < n && when(at) <= now; at++) { const k = r[at * 4 + 2]; if (until[k] > now - 2) keys.at[k] *= .3; until[k] = when(at) + r[at * 4 + 3]; } for (let k = 0; k < 88; k++) goal[k] = until[k] > now ? 1 : 0; // the same key again: it comes up a little first
      }
      keys.move(goal, dt);
    } };
}
