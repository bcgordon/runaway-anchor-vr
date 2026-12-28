import Hls from 'hls.js/light';
import { get, plex, sharedUrl, stopShared } from './plex.js'; import { FILM } from './house.js';

// One film for the two of you. What either of you puts on the big screen, both see there, at the same moment. Whoever pressed play last has it.
// If you are both signed in to the same Plex (src/kin.js), the friend's own player gets it from there by itself, and only where you are in it goes along. Otherwise it comes from you.
// It isn't filmed off the screen: that would be too much for a headset. Your Plex makes a second, smaller copy, in pieces of a few seconds. This page fetches those and hands them on over the connection the two of you already have (src/parcel.js), and the friend's own player shows them.
// The friend asks for a piece by a number. Which address that is, and the Plex sign-in in it, stays here, and nothing without a number can be asked for.
const DRIFT = .25, JUMP = 1, PATIENCE = 45000, HERE = 'https://film.invalid/'; // DRIFT: how far off the time may run before it is told again. JUMP: past this the friend's picture skips to where it should be, and below it, it runs a touch faster or slower. In seconds. HERE: a made-up place, never asked for anything
const num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);

export function matinee({ friends, wall, near, say, parcel, kin }) { // near: whether the two of you are in front of the same screen
  let mine = null, theirs = null, turn = 0, left = 0, shown = 0, count = 0, moved = 0, lead = .3; // mine: { m, k, sent, session }, the film that plays from here. theirs: the friend's. left: the one you stopped watching. shown: the one that is on
  const pages = new Map(); let next = 0;

  // ---- handing the pieces on
  const number = (url) => { pages.set(++next, url); return `${HERE}${next}`; };
  const renumber = (text, base) => text.split(/\r?\n/).filter((l) => l && (!l.startsWith('#') || l.startsWith('#EXT'))).map((l) => (l.startsWith('#') ? l.replace(/URI="([^"]*)"/g, (_, u) => `URI="${number(new URL(u, base).href)}"`) : number(new URL(l, base).href))).join('\n'); // a playlist, with every address in it changed for a number
  async function fetchPiece(n) {
    if (!mine || mine.m.house || !plex.server) throw new Error('no film'); let url = pages.get(n); if (n === 0) { if (mine.session) stopShared(mine.session); mine.session = `${Date.now()}-${mine.m.ratingKey}-friend`; url = sharedUrl(mine.m, mine.session); } if (!url) throw new Error('no such piece');
    const r = await fetch(url); if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status }); const b = await r.arrayBuffer(); if (b.byteLength > 7 && new TextDecoder().decode(b.slice(0, 7)) === '#EXTM3U') return new TextEncoder().encode(renumber(new TextDecoder().decode(b), r.url || url)).buffer; return b;
  }
  class Loader { // what the player gets its pieces with
    constructor() { const t = () => ({ start: 0, first: 0, end: 0 }); this.context = null; this.stats = { aborted: false, loaded: 0, retry: 0, total: 0, chunkCount: 0, bwEstimate: 0, loading: t(), parsing: { start: 0, end: 0 }, buffering: t() }; }
    load(context, config, callbacks) {
      this.context = context; const s = this.stats, n = context.url.startsWith(HERE) ? Number(context.url.slice(HERE.length)) : NaN; s.loading.start = performance.now(); const over = (f) => { clearTimeout(this.timer); this.id = 0; if (!s.aborted) f(); }; if (!Number.isInteger(n)) { over(() => callbacks.onError({ code: 0, text: '' }, context, null, s)); return; }
      this.timer = setTimeout(() => { parcel.drop(this.id); over(() => callbacks.onTimeout(s, context, null)); }, PATIENCE);
      this.id = parcel.ask({ type: 'piece', n }, { ok: (b) => over(() => { s.loading.first = s.loading.first || performance.now(); s.loading.end = performance.now(); s.loaded = s.total = b.byteLength; callbacks.onSuccess({ url: context.url, data: context.responseType === 'arraybuffer' ? b : new TextDecoder().decode(b), code: 200 }, s, context, null); }), no: (why) => { if (why && theirs) theirs.film.why = why; over(() => callbacks.onError({ code: why || 404, text: '' }, context, null, s)); } });
    }
    abort() { if (this.stats.aborted || !this.id) return; this.stats.aborted = true; clearTimeout(this.timer); parcel.drop(this.id); this.id = 0; }
    destroy() { this.abort(); } getCacheAge() { return null; } getResponseHeader() { return null; }
  }
  function reel(el, fail) { // plays the friend's film in this <video>
    if (!Hls.isSupported()) { fail(); return null; } const h = new Hls({ loader: Loader, maxBufferLength: 30, maxMaxBufferLength: 60, startPosition: when() + 2 }); h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); }); h.loadSource(`${HERE}0`); h.attachMedia(el); return h;
  }

  const when = () => (theirs ? Math.min(theirs.d || 1e9, theirs.t + (theirs.on ? (performance.now() - theirs.at) / 1000 : 0)) : 0), who = () => friends.friend?.name || 'Your friend';
  const drop = () => { if (mine?.session) stopShared(mine.session); mine = null; pages.clear(); };
  wall.el.addEventListener('playing', () => { const t = (performance.now() - moved) / 1000; if (theirs && moved && t < 4) lead = Math.max(.1, Math.min(3, t)); }); // how long a jump takes to get going again, so that the next one lands where it should
  return {
    get mine() { return mine; }, get theirs() { return theirs; }, when,
    along: () => (theirs && left === theirs.k && near() ? () => { left = 0; } : null), // for a button to go back to it
    ask(what) { friends.send({ type: 'cue', do: what }); },
    heard(m) {
      if (m.type === 'piece') { if (parcel.open && Number.isInteger(m.n) && Number.isInteger(m.id)) parcel.hand(m.id, fetchPiece(m.n)); return; }
      if (m.type === 'cue') { if (mine && near()) wall.cue(m.do); return; }
      const c = num(m.c), k = num(m.k); if (!k) { if (theirs && c >= turn) { if (shown) say(`${who()} stopped the film.`); theirs = null; if (left) { left = 0; wall.redraw(); } } return; } if (mine && (c < turn || (c === turn && friends.role === 'host'))) return; turn = Math.max(turn, c); const fresh = theirs?.k !== k; if (mine) { drop(); wall.stop(); }
      const house = m.house === true; theirs = { k, on: m.on === true, t: num(m.t, 1e5), d: num(m.d, 1e5), at: performance.now(), film: fresh ? { guest: true, r: kin.same && typeof m.r === 'string' && /^\d{1,12}$/.test(m.r) ? m.r : '', house, url: house ? FILM.url : '', reel, tries: 0, who: who(), title: words(m.title) || 'A film', year: num(m.year, 3000) || '', duration: num(m.d, 1e5) * 1000 } : theirs.film };
    },
    left() { theirs = null; drop(); turn = left = 0; wall.follow(null); shown = 0; },
    tick() { // every frame
      if (friends.status !== 'here' || !friends.film) return; const now = wall.showing, own = now && !now.guest ? now : null, el = wall.el;
      if (own && mine?.m !== own) { drop(); mine = { m: own, k: ++count, sent: null, session: '' }; turn++; theirs = null; } // you pressed play
      if (mine && !own) { drop(); if (!theirs) friends.send({ type: 'film', c: turn, k: 0 }); }
      if (mine) { const s = { on: !el.paused, t: Math.round(el.currentTime * 100) / 100, d: Math.round(num(el.duration, 1e5)), at: performance.now() }, was = mine.sent; if (!s.d || (was && was.on === s.on && was.d === s.d && Math.abs(was.t + (was.on ? (s.at - was.at) / 1000 : 0) - s.t) < DRIFT)) return; mine.sent = s; friends.send({ type: 'film', c: turn, k: mine.k, on: s.on, t: s.t, d: s.d, title: words(own.type === 'episode' ? `${own.grandparentTitle}: ${own.title}` : own.title), year: num(own.year, 3000), house: !!own.house, ...(kin.same && !own.house && { r: String(own.ratingKey) }) }); return; }
      const want = theirs && near() && left !== theirs.k ? theirs.k : 0; if (shown && shown === want && !now) { left = shown; shown = 0; wall.redraw(); return; } // you turned to something else
      if (want && want !== shown && theirs.film.r && theirs.film.meta === undefined) { const f = theirs.film; if (f.asking) return; f.asking = true; get(`/library/metadata/${f.r}`).then((a) => { f.meta = a.Metadata?.[0]?.Media ? a.Metadata[0] : null; }, () => { f.meta = null; }); return; } // your own Plex has it too
      if (want !== shown) { shown = want; if (want) { left = 0; moved = 0; lead = .3; say(`${who()} put on ${theirs.film.title}.`); theirs.film.tries = 0; wall.follow(theirs.film); } else wall.follow(null); } if (!shown) return;
      if (el.readyState < 1) return; const to = when(), off = to - el.currentTime, t = performance.now(); // and then you keep in step
      if (Math.abs(off) > (theirs.on ? JUMP : .4) && t - moved > 4000) { moved = t; el.currentTime = to + (theirs.on ? lead : 0); } el.playbackRate = theirs.on && Math.abs(off) > .1 ? 1 + Math.max(-.06, Math.min(.06, off * .15)) : 1; if (theirs.on && el.paused && !wall.blocked) wall.go(); if (!theirs.on && !el.paused) el.pause();
    },
  };
}
