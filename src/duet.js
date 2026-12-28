import { roll, keepRoll } from './songbook.js'; import { picture, square } from './panel.js'; import { canvas } from './paint.js'; import { art, plex, tapeUrl } from './plex.js'; import { TUNES } from './house.js'; import { tape } from './tape.js';

// One music for the two of you. What either of you plays, both hear, each as loud as it is where they are. Whoever pressed play last has it, and the other's stops.
// What goes to the other side is which song it is and how far along, with the names, a small picture of the sleeve, and the piano's keys. The song itself is played over there too, in step (src/tape.js): from the Plex you play it from, if they can get to that one too, or handed on ahead of time, in pieces. Its address, the Plex sign-in and the library never are.
// Sending the sound as it played was how it began, and it stuttered: whatever is lost on the way of a live sound is lost. That is only done now for a friend whose page is an older one, or who can't play it any other way.
// It is one side's music all the same. Pause and skip on the other are asked for with a word, which that side follows.
const DRIFT = .15, LATE = .2, SOON = .05, PIC = 256, MOST = { pic: 90000, keys: 240000 }; // DRIFT: how far off the time may run before it is told again. LATE: about how long a live sound is on its way, and SOON a word, for keeping in step. In seconds. MOST: the longest the picture and the keys may be, as text

// The sound of an <audio>, to send. How loud it is set here makes no difference to it.
// Most browsers can tap it as it plays. Safari can't, so there it is led through a mixer, once somebody is there to hear it.
export function outlet(el) {
  let stream = null, mixer = null, vol = 1; const last = (s) => s?.getAudioTracks().filter((t) => t.readyState === 'live').at(-1) || null;
  return {
    level(v) { vol = v; if (mixer) { mixer.gain.gain.value = v; return; } el.volume = v; el.muted = !v; },
    tap() { // the track there is now. A new song can bring a new one
      if (stream) return last(stream); if (!el.getAttribute('src')) return null;
      if (el.captureStream) { try { stream = el.captureStream(); } catch { return null; } return last(stream); } // it refuses a sound it isn't allowed to read, and then it stays here
      const ctx = new AudioContext({ latencyHint: 'playback' }); if (ctx.state !== 'running') { ctx.close(); return null; } const from = ctx.createMediaElementSource(el), gain = ctx.createGain(), end = ctx.createMediaStreamDestination(); from.connect(gain).connect(ctx.destination); from.connect(end); mixer = { ctx, gain }; stream = end.stream; el.volume = 1; el.muted = false; this.level(vol); return last(stream);
    },
  };
}

const num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160), BASE = /^[A-Za-z0-9+/]+={0,2}$/;
export function duet({ friends, music, say, parcel, kin }) {
  let live = 0, sink = null, turn = 0, mine = false, sent = null, late = 0, track = null, pics = new Map(), album = 0; const ids = new Map(), told = { pic: 0, keys: 0 }; // turn: counts who took over, so that of two at once only one wins. mine: it is playing from here. pics: the friend's sleeves. live: our number for a song they can only have live
  const far = tape({ parcel, lost: (s) => friends.send({ type: 'turn', do: 'live', s }) }), give = new Map(); // give: the songs that may be asked for: the one that is on, and the next
  const id = (k) => { if (!ids.has(k)) ids.set(k, ids.size + 1); return ids.get(k); }; // our own numbers for songs and albums, not Plex's
  const same = (a, b) => ['on', 'home', 's', 'i', 'n', 'd', 'x', 'r'].every((k) => a[k] === b[k]) && Math.abs(a.t + (a.on ? (b.at - a.at) / 1000 : 0) - b.t) < DRIFT;
  function now() { // what is playing here, as it is told
    const m = music.song, h = TUNES.indexOf(m), a = m.house ? 0 : id(`album ${m.parentRatingKey || m.ratingKey}`), after = music.after, x = after && !after.house && !m.house ? id(after.ratingKey) : 0; give.clear(); if (!m.house) give.set(id(m.ratingKey), m); if (x) give.set(x, after); return {
      on: music.playing, home: music.home, t: Math.round(music.time * 100) / 100, d: num(music.el.duration, 1e5), i: music.number - 1, n: music.queue.length, s: id(m.house ? m.url : m.ratingKey), title: words(m.title), ...(h >= 0 ? { tune: h, made: music.from?.n } : { by: words(m.originalTitle || m.grandparentTitle), album: words(m.parentTitle), a, ...(x && { x }), ...(kin.gives && { r: String(m.ratingKey) }) }),
    };
  }
  function extras(m, s) { // the sleeve's picture, and the keys if it plays from the piano. Each goes once
    const thumb = m.parentThumb || m.thumb || m.grandparentThumb; if (s.a && told.pic !== s.a && thumb && plex.server) { const i = picture(art(thumb, PIC, PIC), () => {}); if (i) { told.pic = s.a; try { const [c, g] = canvas(PIC, PIC); square(g, i, 0, 0, PIC); const pic = c.toDataURL('image/jpeg', .8); if (pic.length < MOST.pic) friends.send({ type: 'sleeve', a: s.a, pic }); } catch { /* a picture it may not read: then only the name */ } } }
    if (s.home === 'piano' && told.keys !== s.s) { const r = roll(m); if (r) { told.keys = s.s; let b = ''; for (const v of r) b += String.fromCharCode(v); b = btoa(b); if (b && b.length < MOST.keys) friends.send({ type: 'roll', s: s.s, keys: b }); } }
  }
  function over() { mine = false; sent = null; live = 0; give.clear(); told.pic = told.keys = 0; if (track) { track = null; friends.sound(null); } }
  return {
    get mine() { return mine; }, get sink() { return sink; }, get far() { return far; }, get track() { return track; },
    line(t, receiver) { try { receiver.jitterBufferTarget = 150; } catch { /* only smoother */ } sink = Object.assign(new Audio(), { srcObject: new MediaStream([t]), autoplay: true, volume: 0 }); sink.play().catch(() => {}); }, // where the friend's music comes in
    ask(what) { friends.send({ type: 'turn', do: what, home: music.at }); },
    heard(m) {
      if (m.type === 'song') { const k = mine && plex.server && give.get(num(m.s)); if (Number.isInteger(m.id)) parcel.pour(m.id, k ? fetch(tapeUrl(k)) : Promise.reject(new Error('no such song'))); return; }
      if (m.type === 'turn') { if (m.do === 'live') { if (mine && sent?.s === num(m.s)) live = sent.s; return; } if (mine && ['play', 'pause', 'next', 'last'].includes(m.do)) music.turned(m.do, m.home); return; }
      if (m.type === 'sleeve') { if (typeof m.pic === 'string' && m.pic.length < MOST.pic && m.pic.startsWith('data:image/jpeg;base64,') && BASE.test(m.pic.slice(23))) { pics.set(num(m.a), m.pic); if (pics.size > 30) pics.delete(pics.keys().next().value); music.guestSleeve(num(m.a), m.pic); } return; }
      if (m.type === 'roll') { if (typeof m.keys === 'string' && m.keys.length < MOST.keys && BASE.test(m.keys)) try { const b = Uint8Array.from(atob(m.keys), (c) => c.charCodeAt(0)); if (b.length % 4 === 0) keepRoll({ ratingKey: `theirs-${num(m.s)}`, house: true }, b); } catch { /* the keys just rest */ } return; }
      const c = num(m.c); if (mine && (c < turn || (c === turn && friends.role === 'host'))) return; turn = Math.max(turn, c); if (mine) over(); // both at once: the host's counts
      const who = friends.friend?.name || 'Your friend', h = TUNES[m.tune], a = num(m.a), d = num(m.d, 1e5), n = Math.max(1, num(m.n)), key = `theirs-${num(m.s)}`, was = music.guest?.key;
      const song = h || { ratingKey: key, type: 'track', guest: true, title: words(m.title) || 'A song', grandparentTitle: words(m.by), parentTitle: words(m.album), parentRatingKey: `theirs-album-${a}`, parentThumb: pics.get(a) };
      const it = { key, who, song, on: m.on === true, home: m.home, a, s: num(m.s), x: num(m.x), r: typeof m.r === 'string' && /^\d{1,12}$/.test(m.r) ? m.r : '', house: h, t: Math.max(0, num(m.t, 1e5) + (friends.knows('song') && far.how !== 4 ? SOON : -LATE)), d, i: Math.min(n - 1, num(m.i)), n, at: performance.now(), made: h && Number.isInteger(m.made) ? num(m.made, 200) : null, fresh: a !== album || !!h }; album = a; music.theirs(it);
      if (it.on && was !== key && music.level > 0) say(`${who} put on ${song.title}${song.house ? '' : song.grandparentTitle ? `, ${song.grandparentTitle}` : ''}.`);
    },
    left() { far.stop(); if (sink) { sink.srcObject = null; sink = null; } over(); turn = 0; pics.clear(); album = 0; if (music.guest) music.theirs(null); },
    tick() { // every frame
      const g = music.guest, by = !!g && friends.knows('song'); if (by) far.play({ key: g.key, s: g.s, r: kin.gets ? g.r : '', server: kin.gets, house: g.house, next: g.x, on: g.on, to: music.time, level: music.level }); else far.stop(); // your friend's, from here
      if (sink) { const v = g?.on && (!by || far.how === 4) ? music.level : 0; if (sink.volume !== v) sink.volume = v; sink.muted = !v; if (v && sink.paused) sink.play().catch(() => {}); } if (friends.status !== 'here' || !friends.shares) return;
      if (!mine) { if (music.guest || !music.playing) return; mine = true; turn++; sent = null; } // you pressed play
      const t = !friends.knows('song') || (live && live === sent?.s) ? music.out.tap() : null; if (t !== track) { track = t; if (t) t.contentHint = 'music'; friends.sound(t); } if (music.waiting) return; // the disc is still going in
      const at = performance.now(), m = music.song; if (!m) { if (sent) { const { at: _, ...tell } = sent; friends.send({ type: 'tune', c: turn, ...tell, on: false }); } over(); return; } // signed out of Plex
      const s = { ...now(), at }; if (sent && sent.s !== s.s) live = 0; if (sent && same(sent, s)) { if (at > late) { late = at + 250; extras(m, s); } return; } sent = s; const { at: _, ...tell } = s; friends.send({ type: 'tune', c: turn, ...tell });
    },
  };
}
