import { art, mark, of, plex, tapeUrl } from '../plex.js'; import { picture, square } from '../panel.js'; import { canvas } from '../paint.js'; import { TUNES } from '../house.js'; import { tape } from '../tape.js'; import { ticker } from './party.js';

// One music for the whole room. Whoever pressed play last has it, and it plays everywhere in step.
// What goes round is which song it is and how far along, with the names and a small picture of the sleeve. The song itself goes to whoever holds the party once, and from there to everybody, ahead of time and in pieces, so each plays it from their own side (src/tape.js) and nothing on the way can make it stutter. Only the one who put it on needs a Plex: its address, the sign-in and the library are never sent.
// Anybody can pause it or skip. The one whose music it is hears of that, and does it.
const DRIFT = .15, SOON = .08, PIC = 256, MOST = 90000, BASE = /^[A-Za-z0-9+/]+={0,2}$/; // DRIFT: how far off the time may run before it is told again. SOON: about how long a word is on its way. MOST: the longest the picture may be, as text
const PIECE = 6144, RATE = 1.4e6, FIRST = 5e5, THEN = 95000, WAY = 32768, UP = 4e5, BLOCK = 32768, SHIFT = 4000; // of songs, in bytes. PIECE: what goes out at once, small, so that a voice never waits long behind it. RATE: the most each second to everybody together, and THEN to one of them, after a quick start (FIRST). WAY: how much may be on its way. UP: the same for the one who hands a song up. BLOCK: what goes into the player at once. SHIFT: everybody counts their own songs, so the room's number has theirs in it
const DATA = 0, END = 1, NO = 2, num = (v, most = 1e6) => (Number.isFinite(v) && v >= 0 && v <= most ? v : 0), words = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 160), jpeg = (s) => typeof s === 'string' && s.length < MOST && s.startsWith('data:image/jpeg;base64,') && BASE.test(s.slice(23));
const outer = (no, v) => (v ? no * SHIFT + 1 + (v - 1) % (SHIFT - 1) : 0), inner = (v) => v % SHIFT;
const head = (id, kind, b = null) => { const q = new Uint8Array(5 + (b?.length || 0)); new DataView(q.buffer).setUint32(0, id, true); q[4] = kind; if (b) q.set(b, 5); return q; }, room = (c, most) => c?.readyState === 'open' && c.bufferedAmount < most;

export function listen({ party: P, music, say }) {
  let turn = 0, mine = false, sent = null, late = 0, told = 0, album = 0, asked = 0, line = null, stop = null; const ids = new Map(), give = new Map(), pics = new Map(), waiting = new Map(), out = []; // turn: counts who took over. mine: it is playing from here. give: the songs that may be asked for. waiting: what we have asked for. out: what we are handing up to the host
  const id = (k) => { if (!ids.has(k)) ids.set(k, ids.size + 1); return ids.get(k); }; // our own numbers for songs and albums, not Plex's
  const same = (a, b) => ['on', 's', 'i', 'n', 'd', 'x'].every((k) => a[k] === b[k]) && Math.abs(a.t + (a.on ? (b.at - a.at) / 1000 : 0) - b.t) < DRIFT;

  // ---- as the host: who has the music, what is on, and the songs themselves
  let desk = null; const start = () => { desk = { dj: null, c: 0, tune: null, at: 0, pic: null, songs: new Map(), wants: [], next: 0, left: 0, then: performance.now() }; };
  function song(s) { // a song on its way to everybody: as much of it as is here
    let r = desk.songs.get(s); if (r) return r; r = { s, buf: new Uint8Array(1 << 20), size: 0, done: false, dead: false, id: 0, ears: new Set() }; desk.songs.set(s, r); if (desk.dj === 0) { const m = give.get(s); if (!m || !plex.server) { r.dead = true; return r; } pull(fetch(tapeUrl(m)), (b) => got(r, b), () => over(r), () => { r.dead = true; over(r); }, () => desk?.songs.get(s) === r); } else { r.id = ++asked; P.send(desk.dj, { type: 'song', s: inner(s), id: r.id }); } return r;
  }
  const got = (r, b) => { if (r.size + b.length > r.buf.length) { if (r.size > 8e7) { r.dead = true; over(r); return; } const n = new Uint8Array(Math.max(r.buf.length * 2, r.size + b.length)); n.set(r.buf.subarray(0, r.size)); r.buf = n; } r.buf.set(b, r.size); r.size += b.length; for (const f of r.ears) f(); }, over = (r) => { r.done = true; for (const f of r.ears) f(); };
  const keep = (...all) => { for (const [s, r] of desk.songs) if (!all.includes(s)) { if (r.id && !r.done) P.send(desk.dj, { type: 'drop', id: r.id }); desk.songs.delete(s); r.dead = true; over(r); } };
  function pump() { // songs out to everybody, a little to each in turn
    if (!desk?.wants.length) { if (desk) desk.then = performance.now(); return; } const now = performance.now(), d = desk; d.left = Math.min(RATE / 8, d.left + (now - d.then) / 1000 * RATE); d.then = now; let idle = 0;
    while (d.left > 0 && d.wants.length && idle < d.wants.length) { const w = d.wants[d.next %= d.wants.length], { r } = w, c = w.l.goods; if (w.l.dead || c.readyState === 'closed') { d.wants.splice(d.next, 1); continue; }
      if (r.dead || (r.done && w.at >= r.size)) { if (!room(c, 1e6)) { d.next++; idle++; continue; } try { c.send(head(w.id, r.dead ? NO : END)); } catch { /* it is closing */ } d.wants.splice(d.next, 1); continue; }
      if (w.at >= r.size || w.at > FIRST + THEN * (now - w.from) / 1000 || !room(c, WAY)) { d.next++; idle++; continue; } const b = r.buf.subarray(w.at, Math.min(r.size, w.at + PIECE)); try { c.send(head(w.id, DATA, b)); } catch { d.next++; idle++; continue; } w.at += b.length; d.left -= b.length; d.next++; idle = 0; }
  }
  function told2(m, no) { // a word from somebody about the music, or from ourselves (0)
    const d = desk; if (m.type === 'came') { if (d.tune) { P.send(no, { ...d.tune, t: d.tune.on ? d.tune.t + (performance.now() - d.at) / 1000 : d.tune.t }); if (d.pic) P.send(no, d.pic); } const l = P.links.find((q) => q.no === no); if (l) l.goods.onmessage = (e) => came(l, e.data); return; }
    if (m.type === 'went') { if (d.dj === no) { d.dj = d.tune = d.pic = null; d.c = 0; keep(); P.tell({ type: 'quiet' }); left(); } return; }
    if (m.type === 'turn') { if (!['play', 'pause', 'next', 'last'].includes(m.do) || d.dj === null) return; if (d.dj === 0) { if (mine) music.turned(m.do, 'house'); } else if (d.dj !== no) P.send(d.dj, { type: 'turn', do: m.do }); return; }
    if (m.type === 'sleeve') { if (d.dj !== no || !jpeg(m.pic)) return; d.pic = { type: 'sleeve', a: outer(no, num(m.a)), pic: m.pic }; P.tell(d.pic, no); if (no && !P.keeper) heard(d.pic); return; }
    if (m.type === 'song') { if (!Number.isInteger(m.id)) return; const l = P.links.find((q) => q.no === no), s = num(m.s); if (l && d.tune && (s === d.tune.s || s === d.tune.x)) d.wants.push({ l, id: m.id, r: song(s), at: 0, from: performance.now() }); else if (l) try { l.goods.send(head(m.id, NO)); } catch { /* it is closing */ } return; }
    if (m.type === 'drop') { d.wants = d.wants.filter((w) => w.l.no !== no || w.id !== m.id); return; } if (m.type !== 'tune') return;
    const c = num(m.c); if (d.dj !== no && d.dj !== null && c <= d.c) { if (no) P.send(no, { ...d.tune, c: Math.max(d.c, c), t: d.tune.on ? d.tune.t + (performance.now() - d.at) / 1000 : d.tune.t }); else { done(); heard(d.tune); } return; } // two at once: the first to get here has it
    const n = Math.max(1, num(m.n)), who = no ? P.people.get(no)?.name : P.name, h = Number.isInteger(m.tune) && TUNES[m.tune] ? { tune: m.tune, ...(Number.isInteger(m.made) && { made: num(m.made, 200) }) } : {}; if (d.dj !== no) { keep(); d.dj = no; d.pic = null; }
    d.c = c; d.at = performance.now(); d.tune = { type: 'tune', c, who: words(who).slice(0, 24) || 'A friend', on: m.on === true, t: num(m.t, 1e5), d: num(m.d, 1e5), i: Math.min(n - 1, num(m.i)), n, s: outer(no, num(m.s)), a: outer(no, num(m.a)), x: outer(no, num(m.x)), title: words(m.title), by: words(m.by), album: words(m.album), ...h }; keep(d.tune.s, d.tune.x); P.tell(d.tune, no); if (no && !P.keeper) heard(d.tune);
  }
  function came(l, data) { // a piece of a song, from the one who put it on
    if (!(data instanceof ArrayBuffer) || data.byteLength < 5 || desk?.dj !== l.no) return; const v = new DataView(data), id = v.getUint32(0, true), r = [...desk.songs.values()].find((q) => q.id === id); if (!r || r.done) return; const kind = v.getUint8(4); if (kind === DATA) got(r, new Uint8Array(data, 5)); else { r.dead = kind === NO; over(r); }
  }

  // ---- everybody: what is on, from somebody else
  function heard(m) {
    if (m.type === 'quiet') { left(); return; } if (m.type === 'sleeve') { if (jpeg(m.pic)) { pics.set(num(m.a), m.pic); if (pics.size > 12) pics.delete(pics.keys().next().value); music.guestSleeve(num(m.a), m.pic); } return; }
    if (m.type === 'turn') { if (mine && ['play', 'pause', 'next', 'last'].includes(m.do)) music.turned(m.do, 'house'); return; }
    if (m.type === 'song') { const k = mine && plex.server && give.get(num(m.s)); if (Number.isInteger(m.id)) up(m.id, k); return; } if (m.type === 'drop') { const i = out.findIndex((o) => o.id === m.id); if (i >= 0) out.splice(i, 1)[0].off = true; return; } if (m.type !== 'tune') return;
    const c = num(m.c); if (mine && c < turn) return; turn = Math.max(turn, c); if (mine) done(); const h = TUNES[m.tune], a = num(m.a), s = num(m.s), n = Math.max(1, num(m.n)), key = `theirs-${s}`, was = music.guest?.key;
    const song = h || { ratingKey: key, type: 'track', guest: true, title: words(m.title) || 'A song', grandparentTitle: words(m.by), parentTitle: words(m.album), parentRatingKey: `theirs-album-${a}`, parentThumb: pics.get(a) }, who = words(m.who).slice(0, 24) || 'A friend';
    const it = { key: h ? `${key}-${m.tune}` : key, who, song, on: m.on === true, home: 'house', a, s, x: num(m.x), house: h, t: num(m.t, 1e5) + SOON, d: num(m.d, 1e5), i: Math.min(n - 1, num(m.i)), n, at: performance.now(), made: h && Number.isInteger(m.made) ? num(m.made, 200) : null, fresh: a !== album || !!h }; album = a; music.theirs(it);
    if (it.on && was !== it.key) say(`${who} put on ${song.title}${h || !song.grandparentTitle ? '' : `, ${song.grandparentTitle}`}.`);
  }
  // Songs in: from the host, or, as the host, from what is here already. It has the shape src/tape.js asks for.
  const parcel = {
    get open() { return P.host || P.goods?.readyState === 'open'; },
    ask({ s }, what) { const k = ++asked; if (P.host) { const r = song(s), w = { at: 0 }, ear = () => { while (r.size - w.at >= BLOCK || (r.done && r.size > w.at)) { const b = r.buf.slice(w.at, Math.min(r.size, w.at + BLOCK * 4)); w.at += b.length; what.bit(b); } if (r.done && waiting.delete(k)) { r.ears.delete(ear); (r.dead ? what.no : what.end)(); } }; waiting.set(k, () => r.ears.delete(ear)); r.ears.add(ear); setTimeout(ear); return k; } // not at once: whoever asks doesn't have the number yet
      waiting.set(k, { what, bits: [], size: 0 }); P.send(0, { type: 'song', s, id: k }); return k; },
    drop(k) { const w = waiting.get(k); if (!waiting.delete(k)) return; if (typeof w === 'function') w(); else P.send(0, { type: 'drop', id: k }); },
  };
  function bit({ data }) { // as a guest
    if (!(data instanceof ArrayBuffer) || data.byteLength < 5) return; const v = new DataView(data), k = v.getUint32(0, true), kind = v.getUint8(4), w = waiting.get(k); if (!w?.what) return; if (kind === DATA) { w.bits.push(new Uint8Array(data, 5)); w.size += data.byteLength - 5; }
    if (w.size >= BLOCK || (kind === END && w.size)) { const b = new Uint8Array(w.size); let at = 0; for (const p of w.bits) { b.set(p, at); at += p.length; } w.bits = []; w.size = 0; w.what.bit(b); } if (kind === END) { waiting.delete(k); w.what.end(); } else if (kind === NO) { waiting.delete(k); w.what.no(); }
  }
  const far = tape({ parcel, lost: () => say('This song can’t be handed on.') });
  async function pull(got, bit, end, no, live) { let in_ = null; try { const r = await got; if (!r.ok) throw new Error(r.status); in_ = r.body.getReader(); for (;;) { const { done, value } = await in_.read(); if (!live()) { in_.cancel().catch(() => {}); return; } if (value) await bit(value); if (done) { end(); return; } } } catch { in_?.cancel().catch(() => {}); no(); } }
  function up(id, m) { // our song, on its way up to the host
    const c = P.goods, o = { id, off: false }, rest = (ms) => new Promise((ok) => setTimeout(ok, ms)), put = async (kind, b) => { while (!o.off && c.readyState === 'open' && c.bufferedAmount > WAY * 2) await rest(15); if (!o.off && c.readyState === 'open') c.send(head(id, kind, b)); }; if (!c) return; out.push(o); const done = (kind) => { put(kind); const i = out.indexOf(o); if (i >= 0) out.splice(i, 1); };
    if (!m) { done(NO); return; } pull(fetch(tapeUrl(m)), async (b) => { const t = performance.now(); for (let i = 0; i < b.length && !o.off; i += PIECE) await put(DATA, b.subarray(i, i + PIECE)); await rest(b.length / UP * 1000 - (performance.now() - t)); }, () => done(END), () => done(NO), () => !o.off && c.readyState === 'open');
  }

  // ---- everybody: what we put on ourselves
  function now() {
    const m = music.song, h = TUNES.indexOf(m), a = m.house ? 0 : id(`album ${mark(m, m.parentRatingKey || m.ratingKey)}`), after = music.after, x = after && !after.house && !m.house ? id(mark(after)) : 0; give.clear(); if (!m.house) give.set(id(mark(m)), m); if (x) give.set(x, after);
    return { on: music.playing, t: Math.round(music.time * 100) / 100, d: num(music.el.duration, 1e5), i: music.number - 1, n: music.queue.length, s: id(m.house ? m.url : mark(m)), title: words(m.title), ...(h >= 0 ? { tune: h, ...(music.from && { made: music.from.n }) } : { by: words(m.originalTitle || m.grandparentTitle), album: words(m.parentTitle), a, ...(x && { x }) }) };
  }
  function sleeve(m, s) { const thumb = m.parentThumb || m.thumb || m.grandparentThumb; if (!s.a || told === s.a || !thumb || !plex.server) return; const i = picture(art(thumb, PIC, PIC, of(m)), () => {}); if (!i) return; told = s.a; try { const [c, g] = canvas(PIC, PIC); square(g, i, 0, 0, PIC); const pic = c.toDataURL('image/jpeg', .8); if (pic.length < MOST) word({ type: 'sleeve', a: s.a, pic }); } catch { /* a picture it may not read: then only the name */ } }
  const word = (m) => { if (P.host) told2(m, 0); else P.send(0, m); };
  function done() { mine = false; sent = null; told = 0; give.clear(); } function left() { far.stop(); done(); turn = 0; pics.clear(); album = 0; for (const o of out.splice(0)) o.off = true; if (music.guest) music.theirs(null); }
  const hold = () => { if (!P.host || desk) return; start(); stop?.(); stop = ticker(pump); }; // you hold a party. It may be open a while before `begun`, if the browser is still asking about the microphone, and music that was on already is told of from the first moment
  return {
    far, get mine() { return mine; }, get desk() { return desk; }, ask(what) { word({ type: 'turn', do: what }); }, told(m, no) { hold(); if (P.host) told2(m, no); else heard(m); },
    begun: hold, over() { stop?.(); stop = null; desk = null; waiting.clear(); line = null; left(); }, // you hold a party, or are in one; and then not any more
    tick() { // every frame
      const g = music.guest; if (g) far.play({ key: g.key, s: g.s, r: '', server: null, house: g.house, next: g.x, on: g.on, to: music.time, level: music.level, parcel, coming: () => P.status === 'here' && P.goods?.readyState === 'connecting' }); else far.stop();
      if (!P.in) return; hold(); if (P.keeper) return; if (!P.host && line !== P.goods) { line = P.goods; if (line) line.onmessage = bit; } if (!mine) { if (music.guest || !music.playing) return; mine = true; turn++; sent = null; } // you pressed play
      if (music.waiting) return; const at = performance.now(), m = music.song; if (!m) { if (sent) { const { at: _, ...tell } = sent; word({ type: 'tune', c: turn, ...tell, on: false }); } done(); return; } // signed out of Plex
      const s = { ...now(), at }; if (sent && same(sent, s)) { if (at > late) { late = at + 250; sleeve(m, s); } return; } sent = s; const { at: _, ...tell } = s; word({ type: 'tune', c: turn, ...tell });
    },
  };
}
