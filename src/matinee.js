import Hls from 'hls.js/light';
import { plex, sharedUrl, stopShared } from './plex.js'; import { FILM } from './house.js';

// One film for the two of you. What either of you puts on the big screen, both see there, at the same moment. Whoever pressed play last has it.
// It isn't filmed off the screen: that would be too much for a headset. Your Plex makes a second, smaller copy, in pieces of a few seconds. This page fetches those and hands them on over the connection the two of you already have, and the friend's own player shows them.
// The friend asks for a piece by a number. Which address that is, and the Plex sign-in in it, stays here, and nothing without a number can be asked for.
const DRIFT = .25, JUMP = 1, CHUNK = 16384, HIGH = 1 << 20, LOW = 1 << 18, PATIENCE = 45000, BIGGEST = 6e7, HERE = 'https://film.invalid/'; // DRIFT: how far off the time may run before it is told again. JUMP: past this the friend's picture skips to where it should be, and below it, it runs a touch faster or slower. In seconds. HERE: a made-up place, never asked for anything
const num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);

export function matinee({ friends, wall, near, say }) { // near: whether the two of you are in front of the same screen
  let mine = null, theirs = null, turn = 0, left = 0, shown = 0, count = 0, moved = 0, ch = null, cur = null, asked = 0; // mine: { m, k, sent, session }, the film that plays from here. theirs: the friend's. left: the one you stopped watching. shown: the one that is on
  const pages = new Map(), waiting = new Map(), dropped = new Set(); let next = 0, line = Promise.resolve();

  // ---- handing the pieces on
  const number = (url) => { pages.set(++next, url); return `${HERE}${next}`; };
  const renumber = (text, base) => text.split(/\r?\n/).filter((l) => l && (!l.startsWith('#') || l.startsWith('#EXT'))).map((l) => (l.startsWith('#') ? l.replace(/URI="([^"]*)"/g, (_, u) => `URI="${number(new URL(u, base).href)}"`) : number(new URL(l, base).href))).join('\n'); // a playlist, with every address in it changed for a number
  async function fetchPiece(n) {
    if (!mine || mine.m.house || !plex.server) throw new Error('no film'); let url = pages.get(n); if (n === 0) { if (mine.session) stopShared(mine.session); mine.session = `${Date.now()}-${mine.m.ratingKey}-friend`; url = sharedUrl(mine.m, mine.session); } if (!url) throw new Error('no such piece');
    const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`); const b = await r.arrayBuffer(); if (b.byteLength > 7 && new TextDecoder().decode(b.slice(0, 7)) === '#EXTM3U') return new TextEncoder().encode(renumber(new TextDecoder().decode(b), r.url || url)).buffer; return b;
  }
  const room = (c) => new Promise((ok) => { if (c.bufferedAmount < HIGH) { ok(); return; } c.bufferedAmountLowThreshold = LOW; const done = () => { clearInterval(t); c.removeEventListener('bufferedamountlow', done); ok(); }, t = setInterval(() => { if (c.readyState !== 'open') done(); }, 500); c.addEventListener('bufferedamountlow', done); });
  function hand(id, n) { // the pieces go one after the other, in small bits, so that a movement or a word never has to wait for them
    const c = ch, got = fetchPiece(n).catch(() => null); line = line.then(async () => { const b = await got; if (c.readyState !== 'open' || dropped.delete(id)) return; c.send(JSON.stringify({ id, size: b ? b.byteLength : -1 })); for (let i = 0; b && i < b.byteLength; i += CHUNK) { await room(c); if (c.readyState !== 'open') return; c.send(b.slice(i, i + CHUNK)); } }).catch(() => {});
  }
  // ---- and taking them in
  function take({ data }) {
    if (typeof data === 'string') { let h; try { h = JSON.parse(data); } catch { return; } cur = { id: num(h.id), size: Number(h.size), got: 0, parts: [] }; if (!(cur.size > 0 && cur.size < BIGGEST)) { waiting.get(cur.id)?.no(); cur = null; } return; }
    if (!cur) return; cur.parts.push(data); cur.got += data.byteLength; if (cur.got < cur.size) return; const { id, size, parts } = cur, all = new Uint8Array(size); let at = 0; cur = null; for (const p of parts) { all.set(new Uint8Array(p).subarray(0, size - at), at); at += p.byteLength; } waiting.get(id)?.ok(all.buffer);
  }
  class Loader { // what the player gets its pieces with
    constructor() { const t = () => ({ start: 0, first: 0, end: 0 }); this.context = null; this.stats = { aborted: false, loaded: 0, retry: 0, total: 0, chunkCount: 0, bwEstimate: 0, loading: t(), parsing: { start: 0, end: 0 }, buffering: t() }; }
    load(context, config, callbacks) {
      this.context = context; const s = this.stats, n = context.url.startsWith(HERE) ? Number(context.url.slice(HERE.length)) : NaN, id = this.id = ++asked; s.loading.start = performance.now(); const over = (f) => { clearTimeout(this.timer); waiting.delete(id); if (!s.aborted) f(); }; if (!Number.isInteger(n)) { over(() => callbacks.onError({ code: 0, text: '' }, context, null, s)); return; }
      this.timer = setTimeout(() => { friends.send({ type: 'drop', id }); over(() => callbacks.onTimeout(s, context, null)); }, PATIENCE);
      waiting.set(id, { ok: (b) => over(() => { s.loading.first = s.loading.first || performance.now(); s.loading.end = performance.now(); s.loaded = s.total = b.byteLength; callbacks.onSuccess({ url: context.url, data: context.responseType === 'arraybuffer' ? b : new TextDecoder().decode(b), code: 200 }, s, context, null); }), no: () => over(() => callbacks.onError({ code: 404, text: '' }, context, null, s)) }); friends.send({ type: 'piece', id, n });
    }
    abort() { if (this.stats.aborted || !waiting.has(this.id)) return; this.stats.aborted = true; clearTimeout(this.timer); waiting.delete(this.id); friends.send({ type: 'drop', id: this.id }); }
    destroy() { this.abort(); } getCacheAge() { return null; } getResponseHeader() { return null; }
  }
  function reel(el, fail) { // plays the friend's film in this <video>
    if (!Hls.isSupported()) { fail(); return null; } const h = new Hls({ loader: Loader, maxBufferLength: 30, maxMaxBufferLength: 60, startPosition: when() + 2 }); h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); }); h.loadSource(`${HERE}0`); h.attachMedia(el); return h;
  }

  const when = () => (theirs ? Math.min(theirs.d || 1e9, theirs.t + (theirs.on ? (performance.now() - theirs.at) / 1000 : 0)) : 0), who = () => friends.friend?.name || 'Your friend';
  const drop = () => { if (mine?.session) stopShared(mine.session); mine = null; pages.clear(); };
  function open() { ch = friends.film; if (!ch) return; ch.binaryType = 'arraybuffer'; ch.onmessage = take; line = Promise.resolve(); cur = null; dropped.clear(); }
  return {
    get mine() { return mine; }, get theirs() { return theirs; }, when,
    along: () => (theirs && left === theirs.k && near() ? () => { left = 0; } : null), // for a button to go back to it
    ask(what) { friends.send({ type: 'cue', do: what }); },
    heard(m) {
      if (m.type === 'piece') { if (ch && Number.isInteger(m.n) && Number.isInteger(m.id)) hand(m.id, m.n); return; } if (m.type === 'drop') { if (Number.isInteger(m.id)) { dropped.add(m.id); if (dropped.size > 200) dropped.delete(dropped.values().next().value); } return; }
      if (m.type === 'cue') { if (mine && near()) wall.cue(m.do); return; }
      const c = num(m.c), k = num(m.k); if (!k) { if (theirs && c >= turn) { if (shown) say(`${who()} stopped the film.`); theirs = null; if (left) { left = 0; wall.redraw(); } } return; } if (mine && (c < turn || (c === turn && friends.role === 'host'))) return; turn = Math.max(turn, c); const fresh = theirs?.k !== k; if (mine) { drop(); wall.stop(); }
      const house = m.house === true; theirs = { k, on: m.on === true, t: num(m.t, 1e5), d: num(m.d, 1e5), at: performance.now(), film: fresh ? { guest: true, house, url: house ? FILM.url : '', reel, tries: 0, who: who(), title: words(m.title) || 'A film', year: num(m.year, 3000) || '', duration: num(m.d, 1e5) * 1000 } : theirs.film };
    },
    left() { theirs = null; drop(); turn = left = 0; ch = null; for (const w of [...waiting.values()]) w.no(); waiting.clear(); wall.follow(null); shown = 0; },
    tick() { // every frame
      if (friends.status !== 'here' || !friends.film) return; if (ch !== friends.film) open(); const now = wall.showing, own = now && !now.guest ? now : null, el = wall.el;
      if (own && mine?.m !== own) { drop(); mine = { m: own, k: ++count, sent: null, session: '' }; turn++; theirs = null; } // you pressed play
      if (mine && !own) { drop(); if (!theirs) friends.send({ type: 'film', c: turn, k: 0 }); }
      if (mine) { const s = { on: !el.paused, t: Math.round(el.currentTime * 100) / 100, d: Math.round(num(el.duration, 1e5)), at: performance.now() }, was = mine.sent; if (!s.d || (was && was.on === s.on && was.d === s.d && Math.abs(was.t + (was.on ? (s.at - was.at) / 1000 : 0) - s.t) < DRIFT)) return; mine.sent = s; friends.send({ type: 'film', c: turn, k: mine.k, on: s.on, t: s.t, d: s.d, title: words(own.type === 'episode' ? `${own.grandparentTitle}: ${own.title}` : own.title), year: num(own.year, 3000), house: !!own.house }); return; }
      const want = theirs && near() && left !== theirs.k ? theirs.k : 0; if (shown && shown === want && !now) { left = shown; shown = 0; wall.redraw(); return; } // you turned to something else
      if (want !== shown) { shown = want; if (want) { left = 0; moved = 0; say(`${who()} put on ${theirs.film.title}.`); theirs.film.tries = 0; wall.follow(theirs.film); } else wall.follow(null); } if (!shown) return;
      if (el.readyState < 1) return; const to = when(), off = to - el.currentTime, t = performance.now(); // and then you keep in step
      if (Math.abs(off) > (theirs.on ? JUMP : .4) && t - moved > 4000) { moved = t; el.currentTime = to + (theirs.on ? .3 : 0); } el.playbackRate = theirs.on && Math.abs(off) > .1 ? 1 + Math.max(-.06, Math.min(.06, off * .15)) : 1; if (theirs.on && el.paused && !wall.blocked) wall.go(); if (!theirs.on && !el.paused) el.pause();
    },
  };
}
