import Hls from 'hls.js/light';
import { one, plex, askShared, stopShared } from './plex.js'; import { FILM } from './house.js';

// One film for the two of you. What either of you puts on the big screen, both see there, at the same moment. Whoever pressed play last has it.
// If they can get to the Plex it is on as well (src/kin.js), the friend's own player gets it from there by itself, and only where you are in it goes along. Otherwise it comes from you.
// It isn't filmed off the screen: that would be too much for a headset. Your Plex makes a second, smaller copy, in pieces of a few seconds. This page fetches those and hands them on over the connection the two of you already have (src/parcel.js), and the friend's own player shows them.
// The friend asks for a piece by a number. Which address that is, and the Plex sign-in in it, stays here, and nothing without a number can be asked for.
const DRIFT = .25, JUMP = 1, REST = 4000, WAIT = 20000, PATIENCE = 45000, HERE = 'https://film.invalid/'; // DRIFT: how far off the time may run before it is told again. JUMP: past this the friend's picture skips to where it should be, and below it, it runs a touch faster or slower. In seconds. REST: the least time between two skips, and WAIT the least while the last one is still on its way, as another would only begin the wait again. In ms. HERE: a made-up place, never asked for anything
const num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);

export function matinee({ friends, wall, near, say, parcel, kin }) { // near: whether the two of you are in front of the same screen
  let mine = null, theirs = null, turn = 0, left = 0, shown = 0, count = 0, moved = 0, lead = .3, landing = false; // mine: { m, k, sent, session }, the film that plays from here. theirs: the friend's. left: the one you stopped watching. shown: the one that is on
  const pages = new Map(); let next = 0;

  // ---- handing the pieces on
  const number = (url) => { pages.set(++next, url); return `${HERE}${next}`; };
  const renumber = (text, base) => text.split(/\r?\n/).filter((l) => l && (!l.startsWith('#') || l.startsWith('#EXT'))).map((l) => (l.startsWith('#') ? l.replace(/URI="([^"]*)"/g, (_, u) => `URI="${number(new URL(u, base).href)}"`) : number(new URL(l, base).href))).join('\n'); // a playlist, with every address in it changed for a number
  async function fetchPiece(n) {
    if (!mine || mine.m.house || !plex.server) throw new Error('no film'); let url = pages.get(n); if (n === 0) { if (mine.session) stopShared(mine.session); mine.session = `${Date.now()}-${mine.m.ratingKey}-friend`; url = await askShared(mine.m, mine.session); } if (!url) throw new Error('no such piece');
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
  const has = (t) => { const b = wall.el.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= t && b.end(i) > t) return true; return false; }; // it is here already, so a skip takes no time
  const drop = () => { if (mine?.session) stopShared(mine.session); mine = null; pages.clear(); };
  wall.el.addEventListener('seeked', () => { const t = (performance.now() - moved) / 1000; if (theirs && landing && t < 25) lead = Math.max(.1, Math.min(15, t)); landing = false; }); // how long a jump takes to get going again, so that the next one lands where it should
  return {
    get mine() { return mine; }, get theirs() { return theirs; }, when,
    along: () => (theirs && left === theirs.k && near() ? () => { left = 0; } : null), // for a button to go back to it
    ask(what) { friends.send({ type: 'cue', do: what }); },
    heard(m) {
      if (m.type === 'piece') { if (parcel.open && Number.isInteger(m.n) && Number.isInteger(m.id)) parcel.hand(m.id, fetchPiece(m.n)); return; }
      if (m.type === 'cue') { if (!mine) return; if (m.do === 'own') { if (mine.session) stopShared(mine.session); mine.session = ''; } else if (m.do === 'no') say(kin.out ? `${who()} can’t see it yet. They have to sign in to Plex.` : `${who()} can’t see it${num(m.why) ? `: Plex wouldn’t play it for them as well (error ${num(m.why)})` : ''}.`); else if (near()) wall.cue(m.do); return; } // own: they have it from the Plex itself now, and need no copy
      const c = num(m.c), k = num(m.k); if (!k) { if (theirs && c >= turn) { if (shown) say(`${who()} stopped the film.`); theirs = null; if (left) { left = 0; wall.redraw(); } } return; } if (mine && (c < turn || (c === turn && friends.role === 'host'))) return; turn = Math.max(turn, c); const fresh = theirs?.k !== k; if (mine) { drop(); wall.stop(); }
      const house = m.house === true; theirs = { k, on: m.on === true, t: num(m.t, 1e5), d: num(m.d, 1e5), at: performance.now(), r: typeof m.r === 'string' && /^\d{1,12}$/.test(m.r) ? m.r : '', film: fresh ? { guest: true, when, house, url: house ? FILM.url : '', reel, tries: 0, tv: m.tv === true, who: who(), title: words(m.title) || 'A film', year: num(m.year, 3000) || '', duration: num(m.d, 1e5) * 1000 } : theirs.film };
    },
    left() { theirs = null; drop(); turn = left = 0; wall.follow(null); shown = 0; },
    tick() { // every frame
      if (friends.status !== 'here' || !friends.film) return; const now = wall.showing, own = now && !now.guest ? now : null, el = wall.el;
      if (own && mine?.m !== own) { drop(); mine = { m: own, k: ++count, sent: null, session: '' }; turn++; theirs = null; } // you pressed play
      if (mine && !own) { drop(); if (!theirs) friends.send({ type: 'film', c: turn, k: 0 }); }
      if (mine) { const s = { on: !el.paused, t: Math.round(el.currentTime * 100) / 100, d: Math.round(num(el.duration, 1e5)), r: kin.gives && !own.house, at: performance.now() }, was = mine.sent; if (!s.d || (was && was.on === s.on && was.d === s.d && was.r === s.r && Math.abs(was.t + (was.on ? (s.at - was.at) / 1000 : 0) - s.t) < DRIFT)) return; mine.sent = s; friends.send({ type: 'film', c: turn, k: mine.k, on: s.on, t: s.t, d: s.d, title: words(own.type === 'episode' ? `${own.grandparentTitle}: ${own.title}` : own.title), year: num(own.year, 3000), house: !!own.house, ...(own.type === 'episode' && { tv: true }), ...(s.r && { r: String(own.ratingKey) }) }); return; }
      const want = theirs && near() && left !== theirs.k ? theirs.k : 0; if (shown && shown === want && !now) { left = shown; shown = 0; wall.redraw(); return; } // you turned to something else
      const f = theirs?.film; if (want && theirs.r && kin.gets && !f.house && !f.asking) { f.asking = true; one(kin.gets, theirs.r).then((m) => { f.meta = m?.Media ? m : null; f.absent = !f.meta; if (f.meta && theirs?.film === f && shown === theirs.k) { friends.send({ type: 'cue', do: 'own' }); moved = 0; wall.follow(f); } }, () => { f.meta = null; f.absent = true; }); } // you can get to the Plex it is on. If that turns out only while it is on, you change over
      if (f) { const at = f.absent ? 'none' : kin.gets ? 'here' : kin.sure ? 'none' : ''; if (f.at !== at) { f.at = at; if (shown && wall.blocked) wall.refresh(); } } // at: whether it is on a Plex you can get to, once that is known
      if (want && want !== shown && f.asking && f.meta === undefined) return; if (want && f.no !== undefined && !f.told) { f.told = true; friends.send({ type: 'cue', do: 'no', why: f.no }); } // it won't play here at all, and they should know
      if (want !== shown) { shown = want; if (want) { left = 0; moved = 0; lead = .3; say(`${who()} put on ${theirs.film.title}.`); theirs.film.tries = 0; wall.follow(theirs.film); } else wall.follow(null); } if (!shown) return;
      if (el.readyState < 1) return; const to = when(), off = to - el.currentTime, t = performance.now(); // and then you keep in step
      if (Math.abs(off) > (theirs.on ? JUMP : .4) && t - moved > (el.seeking || el.readyState < 3 ? WAIT : REST)) { moved = t; landing = true; el.currentTime = to + (!theirs.on ? 0 : has(to + 1) ? .2 : lead); } el.playbackRate = theirs.on && Math.abs(off) > .1 ? 1 + Math.max(-.06, Math.min(.06, off * .15)) : 1; if (theirs.on && el.paused && !wall.blocked) wall.go(); if (!theirs.on && !el.paused) el.pause();
    },
  };
}
