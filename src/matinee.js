import Hls from 'hls.js/light';
import { one, plex, askShared, stopShared } from './plex.js'; import { FILM } from './house.js';

// One film for all of you. What any of you puts on the big screen, everybody in front of it sees there, at the same moment. Whoever pressed play last has it.
// If they can get to the Plex it is on as well (src/kin.js), a friend's own player gets it from there by itself, and only where you are in it goes along. Otherwise it comes from you.
// It isn't filmed off the screen: that would be too much for a headset. Your Plex makes a second, smaller copy, in pieces of a few seconds, one for all the friends who need it. This page fetches those, each of them once, and hands them on over the line straight to each friend (src/parcel.js), and their own player shows them.
// A friend asks for a piece by a number. Which address that is, and the Plex sign-in in it, stays here, and nothing without a number can be asked for.
const DRIFT = .25, JUMP = 1, REST = 4000, WAIT = 20000, PATIENCE = 45000, HERE = 'https://film.invalid/', KEPT = 6, RATE = [4000, 4000, 2500, 1800, 1500]; // RATE: how big that copy is, in kbit/s, for so many friends, because it goes out from here once for each of them. KEPT: how many pieces are held on to, for the next one who asks. DRIFT: how far off the time may run before it is told again. JUMP: past this the friend's picture skips to where it should be, and below it, it runs a touch faster or slower. In seconds. REST: the least time between two skips, and WAIT the least while the last one is still on its way, as another would only begin the wait again. In ms. HERE: a made-up place, never asked for anything
const num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);

export function matinee({ friends, wall, near, say, parcel, kin }) { // near(p): whether you and that friend are in front of the same screen
  let mine = null, theirs = null, turn = { c: 0, no: 0 }, left = 0, shown = 0, count = 0, moved = 0, lead = .3, landing = false; // mine: { m, k, sent, session, copy, had, told, own }, the film that plays from here. had: which copy each friend has begun on, copy being the number of the one there is now. told: what each has been told of it. own: who has it from the Plex itself. theirs: a friend's, and p in it is whose. turn: who took over last. left: the one you stopped watching. shown: the one that is on
  const pages = new Map(), numbers = new Map(), held = new Map(); let next = 0; // held: the last few pieces, by their number

  // ---- handing the pieces on
  const number = (url) => { if (!numbers.has(url)) { numbers.set(url, ++next); pages.set(next, url); } return `${HERE}${numbers.get(url)}`; };
  const renumber = (text, base) => text.split(/\r?\n/).filter((l) => l && (!l.startsWith('#') || l.startsWith('#EXT'))).map((l) => (l.startsWith('#') ? l.replace(/URI="([^"]*)"/g, (_, u) => `URI="${number(new URL(u, base).href)}"`) : number(new URL(l, base).href))).join('\n'); // a playlist, with every address in it changed for a number
  function copy(p) { // the beginning of the copy that Plex makes for your friends. There is one for all of them, until somebody who has had it asks again, because then it has broken off
    const it = mine; if (!it.session || it.had.get(p.no) === it.copy) { if (it.session) stopShared(it.session); it.copy++; it.session = `${Date.now()}-${it.m.ratingKey}-friend`; const n = friends.all.filter((q) => !it.own.has(q.no) && !kin.gives(q.no)).length; held.clear(); it.begins = askShared(it.m, it.session, RATE[Math.min(n, 4)]).then(get); it.begins.catch(() => {}); } it.had.set(p.no, it.copy); it.own.delete(p.no); return it.begins;
  }
  function fetchPiece(n, p) { // once for everybody who wants it at about the same time. The list of a film that is still being made changes, so that is asked for each time
    if (n && held.has(n)) return held.get(n); const got = getPiece(n, p).then((o) => { if (o.list) held.delete(n); return o.b; }); if (!n) return got; held.set(n, got); got.catch(() => { held.delete(n); }); if (held.size > KEPT) held.delete(held.keys().next().value); return got;
  }
  const getPiece = async (n, p) => { if (!mine || mine.m.house || !plex.server) throw new Error('no film'); if (n === 0) return copy(p); const url = pages.get(n); if (!url) throw new Error('no such piece'); return get(url); };
  async function get(url) {
    const r = await fetch(url); if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status }); const b = await r.arrayBuffer(); if (b.byteLength > 7 && new TextDecoder().decode(b.slice(0, 7)) === '#EXTM3U') return { list: true, b: new TextEncoder().encode(renumber(new TextDecoder().decode(b), r.url || url)).buffer }; return { b };
  }
  class Loader { // what the player gets its pieces with
    constructor() { const t = () => ({ start: 0, first: 0, end: 0 }); this.context = null; this.stats = { aborted: false, loaded: 0, retry: 0, total: 0, chunkCount: 0, bwEstimate: 0, loading: t(), parsing: { start: 0, end: 0 }, buffering: t() }; }
    load(context, config, callbacks) {
      this.context = context; const s = this.stats, n = context.url.startsWith(HERE) ? Number(context.url.slice(HERE.length)) : NaN; s.loading.start = performance.now(); const over = (f) => { clearTimeout(this.timer); this.id = 0; if (!s.aborted) f(); }; if (!Number.isInteger(n)) { over(() => callbacks.onError({ code: 0, text: '' }, context, null, s)); return; }
      const from = this.from = theirs ? parcel.of(theirs.p.no) : null; if (!from) { over(() => callbacks.onError({ code: 0, text: '' }, context, null, s)); return; }
      this.timer = setTimeout(() => { from.drop(this.id); over(() => callbacks.onTimeout(s, context, null)); }, PATIENCE);
      this.id = from.ask({ type: 'piece', n }, { ok: (b) => over(() => { s.loading.first = s.loading.first || performance.now(); s.loading.end = performance.now(); s.loaded = s.total = b.byteLength; callbacks.onSuccess({ url: context.url, data: context.responseType === 'arraybuffer' ? b : new TextDecoder().decode(b), code: 200 }, s, context, null); }), no: (why) => { if (why && theirs) theirs.film.why = why; over(() => callbacks.onError({ code: why || 404, text: '' }, context, null, s)); } });
    }
    abort() { if (this.stats.aborted || !this.id) return; this.stats.aborted = true; clearTimeout(this.timer); this.from.drop(this.id); this.id = 0; }
    destroy() { this.abort(); } getCacheAge() { return null; } getResponseHeader() { return null; }
  }
  function reel(el, fail) { // plays the friend's film in this <video>
    if (!Hls.isSupported()) { fail(); return null; } const h = new Hls({ loader: Loader, maxBufferLength: 30, maxMaxBufferLength: 60, startPosition: when() + 2 }); h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); }); h.loadSource(`${HERE}0`); h.attachMedia(el); return h;
  }

  const when = () => (theirs ? Math.min(theirs.d || 1e9, theirs.t + (theirs.on ? (performance.now() - theirs.at) / 1000 : 0)) : 0), named = (p) => p?.name || 'Your friend', others = (p) => { mine.own.add(p.no); if (mine.session && [...mine.had.keys()].every((n) => mine.own.has(n) || !friends.who(n))) { stopShared(mine.session); mine.session = ''; held.clear(); } }; // others: this one needs your copy no more. If nobody does, Plex can stop making it
  const has = (t) => { const b = wall.el.buffered; for (let i = 0; i < b.length; i++) if (b.start(i) <= t && b.end(i) > t) return true; return false; }; // it is here already, so a skip takes no time
  const drop = () => { if (mine?.session) stopShared(mine.session); mine = null; pages.clear(); numbers.clear(); held.clear(); };
  wall.el.addEventListener('seeked', () => { const t = (performance.now() - moved) / 1000; if (theirs && landing && t < 25) lead = Math.max(.1, Math.min(15, t)); landing = false; }); // how long a jump takes to get going again, so that the next one lands where it should
  return {
    get mine() { return mine; }, get theirs() { return theirs; }, when, get held() { return held.size; },
    along: () => (theirs && left === theirs.k && near(theirs.p) ? () => { left = 0; } : null), // for a button to go back to it
    ask(what) { if (theirs) friends.send({ type: 'cue', do: what }, theirs.p.no); },
    heard(m, p) {
      if (m.type === 'piece') { const to = parcel.of(p.no); if (to.open && Number.isInteger(m.n) && Number.isInteger(m.id)) to.hand(m.id, fetchPiece(m.n, p)); return; }
      if (m.type === 'cue') { if (!mine) return; if (m.do === 'own') others(p); else if (m.do === 'no') say(kin.out(p.no) ? `${named(p)} can’t see it yet. They have to sign in to Plex.` : `${named(p)} can’t see it${num(m.why) ? `: Plex wouldn’t play it for them as well (error ${num(m.why)})` : ''}.`); else if (near(p)) wall.cue(m.do); return; } // own: they have it from the Plex itself now, and need no copy
      if (m.type !== 'film') return; const c = num(m.c), k = num(m.k) && `${p.no}-${num(m.k)}`; if (!k) { if (theirs?.p.no === p.no && c >= turn.c) { if (shown) say(`${named(p)} stopped the film.`); theirs = null; if (left) { left = 0; wall.redraw(); } } return; } if (c < turn.c || (c === turn.c && p.no > turn.no)) return; turn = { c, no: p.no }; const fresh = theirs?.k !== k; if (mine) { drop(); wall.stop(); }
      const house = m.house === true; theirs = { k, p, on: m.on === true, t: num(m.t, 1e5), d: num(m.d, 1e5), at: performance.now(), r: typeof m.r === 'string' && /^\d{1,12}$/.test(m.r) ? m.r : '', film: fresh ? { guest: true, when, house, url: house ? FILM.url : '', reel, tries: 0, tv: m.tv === true, who: named(p), title: words(m.title) || 'A film', year: num(m.year, 3000) || '', duration: num(m.d, 1e5) * 1000 } : theirs.film };
    },
    left(p) { if (theirs?.p.no === p.no) { theirs = null; if (shown) { shown = 0; wall.follow(null); } if (left) { left = 0; wall.redraw(); } } if (mine) { mine.told.delete(p.no); mine.had.delete(p.no); if (mine.session) others(p); } if (!friends.all.length) { drop(); turn = { c: 0, no: 0 }; left = 0; } },
    tick() { // every frame
      const all = friends.all.filter((p) => p.can.includes('film')); if (!all.length) return; const now = wall.showing, own = now && !now.guest ? now : null, el = wall.el;
      if (own && mine?.m !== own) { drop(); mine = { m: own, k: ++count, sent: null, session: '', copy: 0, had: new Map(), told: new Map(), own: new Set() }; turn = { c: turn.c + 1, no: friends.no }; theirs = null; } // you pressed play
      if (mine && !own) { drop(); if (!theirs) friends.send({ type: 'film', c: turn.c, k: 0 }); }
      if (mine) { const s = { on: !el.paused, t: Math.round(el.currentTime * 100) / 100, d: Math.round(num(el.duration, 1e5)), at: performance.now() }, was = mine.sent, gives = (p) => !own.house && kin.gives(p.no); if (!s.d) return; const fresh = !was || was.on !== s.on || was.d !== s.d || Math.abs(was.t + (was.on ? (s.at - was.at) / 1000 : 0) - s.t) >= DRIFT; if (fresh) mine.sent = s; for (const p of all) if (fresh || mine.told.get(p.no) !== gives(p)) { mine.told.set(p.no, gives(p)); friends.send({ type: 'film', c: turn.c, k: mine.k, on: s.on, t: s.t, d: s.d, title: words(own.type === 'episode' ? `${own.grandparentTitle}: ${own.title}` : own.title), year: num(own.year, 3000), house: !!own.house, ...(own.type === 'episode' && { tv: true }), ...(gives(p) && { r: String(own.ratingKey) }) }, p.no); } return; }
      const them = theirs?.p, gets = them && kin.gets(them.no), want = theirs && near(them) && left !== theirs.k ? theirs.k : 0; if (shown && shown === want && !now) { left = shown; shown = 0; wall.redraw(); return; } // you turned to something else
      const f = theirs?.film; if (want && theirs.r && gets && !f.house && !f.asking) { f.asking = true; one(gets, theirs.r).then((m) => { f.meta = m?.Media ? m : null; f.absent = !f.meta; if (f.meta && theirs?.film === f && shown === theirs.k) { friends.send({ type: 'cue', do: 'own' }, them.no); moved = 0; wall.follow(f); } }, () => { f.meta = null; f.absent = true; }); } // you can get to the Plex it is on. If that turns out only while it is on, you change over
      if (f) { const at = f.absent ? 'none' : gets ? 'here' : kin.sure(them.no) ? 'none' : ''; if (f.at !== at) { f.at = at; if (shown && wall.blocked) wall.refresh(); } } // at: whether it is on a Plex you can get to, once that is known
      if (want && want !== shown && f.asking && f.meta === undefined) return; if (want && f.no !== undefined && !f.told) { f.told = true; friends.send({ type: 'cue', do: 'no', why: f.no }, them.no); } // it won't play here at all, and they should know
      if (want !== shown) { shown = want; if (want) { left = 0; moved = 0; lead = .3; say(`${named(them)} put on ${theirs.film.title}.`); theirs.film.tries = 0; wall.follow(theirs.film); } else wall.follow(null); } if (!shown) return;
      if (el.readyState < 1) return; const to = when(), off = to - el.currentTime, t = performance.now(); // and then you keep in step
      if (Math.abs(off) > (theirs.on ? JUMP : .4) && t - moved > (el.seeking || el.readyState < 3 ? WAIT : REST)) { moved = t; landing = true; el.currentTime = to + (!theirs.on ? 0 : has(to + 1) ? .2 : lead); } el.playbackRate = theirs.on && Math.abs(off) > .1 ? 1 + Math.max(-.06, Math.min(.06, off * .15)) : 1; if (theirs.on && el.paused && !wall.blocked) wall.go(); if (!theirs.on && !el.paused) el.pause();
    },
  };
}
