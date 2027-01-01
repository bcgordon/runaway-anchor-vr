import { roll, keepRoll } from './songbook.js'; import { picture, square } from './panel.js'; import { canvas } from './paint.js'; import { art, mark, of, plex, tapeUrl } from './plex.js'; import { TUNES } from './house.js'; import { tape } from './tape.js';

// One music for all of you. What any of you plays, everybody hears, each as loud as it is where they are. Whoever pressed play last has it, and what was on before stops.
// What goes to the others is which song it is and how far along, with the names, a small picture of the sleeve, and the piano's keys. The song itself is played over there too, in step (src/tape.js): from the Plex you play it from, if they can get to that one too, or handed on ahead of time, in pieces. Its address, the Plex sign-in and the library never are.
// Sending the sound as it played was how it began, and it stuttered: whatever is lost on the way of a live sound is lost. That is only done now for a friend whose page is an older one, or who can't play it any other way.
// It is one side's music all the same. Pause and skip on another are asked for with a word, which that side follows.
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
  let turn = { c: 0, no: 0 }, mine = false, sent = null, late = 0, track = null, lines = '', pics = new Map(), album = ''; const ids = new Map(), told = new Map(), live = new Map(), sinks = new Map(); // turn: counts who took over, and who that was, so that of two at once only one wins. mine: it is playing from here. pics: the friends' sleeves. told: which picture and keys each of them has. live: our number for a song that one of them can only have live. sinks: where a friend's live music comes in
  const far = tape({ lost: (s) => { const p = friends.who(turn.no); if (!p) return; friends.send({ type: 'turn', do: 'live', s }, p.no); if (!p.wire) say(`${named(p)}’s music can’t reach you from here. Sign in to the same Plex on a music screen, and you will hear it.`); } }), give = new Map(), named = (p) => p?.name || 'Your friend'; // give: the songs that may be asked for: the one that is on, and the next
  const id = (k) => { if (!ids.has(k)) ids.set(k, ids.size + 1); return ids.get(k); }; // our own numbers for songs and albums, not Plex's
  const same = (a, b) => ['on', 'home', 's', 'i', 'n', 'd', 'x'].every((k) => a[k] === b[k]) && Math.abs(a.t + (a.on ? (b.at - a.at) / 1000 : 0) - b.t) < DRIFT;
  function now() { // what is playing here, as it is told
    const m = music.song, h = TUNES.indexOf(m), a = m.house ? 0 : id(`album ${mark(m, m.parentRatingKey || m.ratingKey)}`), after = music.after, x = after && !after.house && !m.house ? id(mark(after)) : 0; give.clear(); if (!m.house) give.set(id(mark(m)), m); if (x) give.set(x, after); return {
      on: music.playing, home: music.home, t: Math.round(music.time * 100) / 100, d: num(music.el.duration, 1e5), i: music.number - 1, n: music.queue.length, s: id(m.house ? m.url : mark(m)), title: words(m.title), ...(h >= 0 ? { tune: h, made: music.from?.n } : { by: words(m.originalTitle || m.grandparentTitle), album: words(m.parentTitle), a, ...(x && { x }) }),
    };
  }
  const key = (m, p) => (!m.house && !m.host && kin.gives(p.no) ? String(m.ratingKey) : ''); // which one it is on your Plex: only for those who can get to that themselves. From another library (src/plex.js), the song is handed on
  function tell(s, m, all) { const { at: _, ...rest } = s; for (const p of all) { const r = m ? key(m, p) : ''; told.get(p.no).r = r; friends.send({ type: 'tune', c: turn.c, ...rest, ...(r && { r }) }, p.no); } }
  function extras(m, s) { // the sleeve's picture, and the keys if it plays from the piano. Each goes to everybody once
    const need = (k, v) => friends.all.filter((p) => told.get(p.no) && told.get(p.no)[k] !== v).map((p) => p.no), done = (k, v, to) => { for (const n of to) told.get(n)[k] = v; };
    const thumb = m.parentThumb || m.thumb || m.grandparentThumb, some = s.a && thumb && plex.server ? need('pic', s.a) : []; if (some.length) { const i = picture(art(thumb, PIC, PIC, of(m)), () => {}); if (i) { done('pic', s.a, some); try { const [c, g] = canvas(PIC, PIC); square(g, i, 0, 0, PIC); const pic = c.toDataURL('image/jpeg', .8); if (pic.length < MOST.pic) friends.send({ type: 'sleeve', a: s.a, pic }, some); } catch { /* a picture it may not read: then only the name */ } } }
    const more = s.home === 'piano' ? need('keys', s.s) : []; if (more.length) { const r = roll(m); if (r) { done('keys', s.s, more); let b = ''; for (const v of r) b += String.fromCharCode(v); b = btoa(b); if (b && b.length < MOST.keys) friends.send({ type: 'roll', s: s.s, keys: b }, more); } }
  }
  const aloud = (t, to) => { const l = `${to}`; if (t === track && l === lines) return; track = t; lines = l; if (t) t.contentHint = 'music'; friends.sound(t, to); };
  function over() { mine = false; sent = null; live.clear(); give.clear(); told.clear(); if (track) aloud(null, []); }
  return {
    get mine() { return mine; }, get sink() { return sinks.get(turn.no) || sinks.values().next().value || null; }, get far() { return far; }, get track() { return track; },
    line(p, t, receiver) { try { receiver.jitterBufferTarget = 150; } catch { /* only smoother */ } const old = sinks.get(p.no); if (old) old.srcObject = null; const el = Object.assign(new Audio(), { srcObject: new MediaStream([t]), autoplay: true, volume: 0 }); sinks.set(p.no, el); el.play().catch(() => {}); }, // where a friend's music comes in
    ask(what) { friends.send({ type: 'turn', do: what, home: music.at }, turn.no); },
    heard(m, p) {
      if (m.type === 'song') { const k = mine && plex.server && give.get(num(m.s)); if (Number.isInteger(m.id)) parcel.of(p.no).pour(m.id, k ? fetch(tapeUrl(k)) : Promise.reject(new Error('no such song'))); return; }
      if (m.type === 'turn') { if (m.do === 'live') { if (mine && sent?.s === num(m.s)) live.set(p.no, sent.s); return; } if (mine && ['play', 'pause', 'next', 'last'].includes(m.do)) music.turned(m.do, m.home); return; }
      if (m.type === 'sleeve') { const a = `${p.no}-${num(m.a)}`; if (typeof m.pic === 'string' && m.pic.length < MOST.pic && m.pic.startsWith('data:image/jpeg;base64,') && BASE.test(m.pic.slice(23))) { pics.set(a, m.pic); if (pics.size > 30) pics.delete(pics.keys().next().value); music.guestSleeve(a, m.pic); } return; }
      if (m.type === 'roll') { if (typeof m.keys === 'string' && m.keys.length < MOST.keys && BASE.test(m.keys)) try { const b = Uint8Array.from(atob(m.keys), (c) => c.charCodeAt(0)); if (b.length % 4 === 0) keepRoll({ ratingKey: `theirs-${p.no}-${num(m.s)}`, house: true }, b); } catch { /* the keys just rest */ } return; }
      if (m.type !== 'tune') return; const c = num(m.c); if (c < turn.c || (c === turn.c && p.no > turn.no)) return; turn = { c, no: p.no }; if (mine) over(); // two at once: the lowest number's counts
      const who = named(p), h = TUNES[m.tune], a = `${p.no}-${num(m.a)}`, d = num(m.d, 1e5), n = Math.max(1, num(m.n)), key = `theirs-${p.no}-${num(m.s)}`, was = music.guest?.key;
      const song = h || { ratingKey: key, type: 'track', guest: true, title: words(m.title) || 'A song', grandparentTitle: words(m.by), parentTitle: words(m.album), parentRatingKey: `theirs-album-${a}`, parentThumb: pics.get(a) };
      const it = { key, who, song, on: m.on === true, home: m.home, a, s: num(m.s), x: num(m.x), r: typeof m.r === 'string' && /^\d{1,12}$/.test(m.r) ? m.r : '', house: h, t: Math.max(0, num(m.t, 1e5) + (friends.knows('song', p.no) && far.how !== 4 ? SOON : -LATE)), d, i: Math.min(n - 1, num(m.i)), n, at: performance.now(), made: h && Number.isInteger(m.made) ? num(m.made, 200) : null, fresh: a !== album || !!h }; album = a; music.theirs(it);
      if (it.on && was !== key && music.level > 0) say(`${who} put on ${song.title}${song.house ? '' : song.grandparentTitle ? `, ${song.grandparentTitle}` : ''}.`);
    },
    left(p) { // whose music it was takes it with them
      const el = sinks.get(p.no); if (el) el.srcObject = null; sinks.delete(p.no); told.delete(p.no); live.delete(p.no); for (const k of [...pics.keys()]) if (k.startsWith(`${p.no}-`)) pics.delete(k); if (!mine && turn.no === p.no && music.guest) { far.stop(); music.theirs(null); album = ''; } if (!friends.all.length) { far.stop(); over(); turn = { c: 0, no: 0 }; pics.clear(); album = ''; }
    },
    tick() { // every frame
      const g = music.guest, p = g && friends.who(turn.no), by = !!p && p.can.includes('song'), gets = by ? kin.gets(p.no) : null; if (by) far.play({ key: g.key, s: g.s, r: gets ? g.r : '', server: gets, house: g.house, next: g.x, on: g.on, to: music.time, level: music.level, parcel: parcel.of(p.no), coming: () => friends.coming(p) }); else far.stop(); // your friend's, from here
      for (const [n, sink] of sinks) { const v = g?.on && n === turn.no && (!by || far.how === 4) ? music.level : 0; if (sink.volume !== v) sink.volume = v; sink.muted = !v; if (v && sink.paused) sink.play().catch(() => {}); } const all = friends.all.filter((q) => q.can.includes('music')); if (!all.length) return;
      if (!mine) { if (music.guest || !music.playing) return; mine = true; turn = { c: turn.c + 1, no: friends.no }; sent = null; told.clear(); } // you pressed play
      const need = all.filter((q) => !q.can.includes('song') || (live.has(q.no) && live.get(q.no) === sent?.s)).map((q) => q.no), t = need.length ? music.out.tap() : null; aloud(t, t ? need : []); if (music.waiting) return; // the disc is still going in
      const at = performance.now(), m = music.song; if (!m) { if (sent) tell({ ...sent, on: false }, null, all.filter((q) => told.has(q.no))); over(); return; } // signed out of Plex
      const s = { ...now(), at }, fresh = !sent || !same(sent, s), some = fresh ? all : all.filter((q) => !told.has(q.no) || told.get(q.no).r !== key(m, q)); // somebody who has only just come, or can only now get to your Plex, hears of it as well
      if (!some.length) { if (at > late) { late = at + 250; extras(m, s); } return; } if (sent && sent.s !== s.s) live.clear(); if (fresh) sent = s; for (const q of some) if (!told.has(q.no)) told.set(q.no, { pic: 0, keys: 0, r: '' }); tell(s, m, some);
    },
  };
}
