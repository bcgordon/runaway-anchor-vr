import { one, songUrl } from './plex.js';

// A friend's song, played from here. It is on this side before it is needed, so nothing on the way between the two of you can make it stutter; and it keeps in step with theirs.
// Where it comes from, the first that works: our own copy, for a house tune; the Plex it is on, if you can get to that one too (src/kin.js); or your friend, who hands it on ahead of time (src/parcel.js). If none does, `lost` is called, and then its sound comes live, as it plays.
const AHEAD = 120, FAR = .8, NEAR = .15, CLOSE = .04, EASE = .03, AGAIN = 2500; // AHEAD: how much of it is made ready at once. Further off than FAR it skips to the right place, and past NEAR it runs a touch faster or slower until it is CLOSE. In seconds; AGAIN: the least time between two skips, in ms
const STREAMS = () => !!window.MediaSource?.isTypeSupported?.('audio/mpeg');

export function tape({ lost }) {
  const el = new Audio(), reels = new Map(); el.preload = 'auto'; let now = null, url = '', off = 0, skipped = 0, lead = .1, easing = false; // reels: songs handed on by the friend whose music it is, by their number: the one that is on, and the next. now: { key, s, how }, what is in the player
  const clear = () => { if (url) URL.revokeObjectURL(url); url = ''; el.pause(); if (el.getAttribute('src')) { el.removeAttribute('src'); el.load(); } el.playbackRate = 1; };
  function reel(s) { if (reels.has(s)) return reels.get(s); const { parcel } = now, r = { s, parcel, bits: [], done: false, dead: false, heard: null, id: 0 }; reels.set(s, r); r.id = parcel.ask({ type: 'song', s }, { bit(b) { r.bits.push(b); r.heard?.(); }, end() { r.done = true; r.heard?.(); }, no() { r.dead = true; r.heard?.(); } }); return r; }
  const keep = (...all) => { for (const [s, r] of reels) if (!all.includes(s)) { r.parcel.drop(r.id); r.heard = null; reels.delete(s); } };
  function wind(r, it) { // from the friend: into the player bit by bit, or in one go where the browser can't do that
    const live = () => now === it, over = () => { if (live()) fall(it); }; if (!STREAMS()) { r.heard = () => { if (r.dead) over(); else if (r.done && live() && !url) el.src = url = URL.createObjectURL(new Blob(r.bits, { type: 'audio/mpeg' })); }; r.heard(); return; }
    const m = new MediaSource(); let b = null, i = 0; el.src = url = URL.createObjectURL(m);
    it.feed = () => { if (!live()) return; if (r.dead) { over(); return; } if (!b || b.updating || m.readyState !== 'open') return; const end = b.buffered.length ? b.buffered.end(b.buffered.length - 1) : 0; if (i < r.bits.length) { if (end > Math.max(el.currentTime, it.to || 0) + AHEAD) return; try { b.appendBuffer(r.bits[i]); i++; } catch { if (el.currentTime > 20 && !b.updating) b.remove(0, el.currentTime - 10); } } else if (r.done) m.endOfStream(); };
    m.addEventListener('sourceopen', () => { if (!live()) return; try { b = m.addSourceBuffer('audio/mpeg'); } catch { over(); return; } b.addEventListener('updateend', it.feed); it.feed(); }, { once: true }); r.heard = it.feed;
  }
  async function start(it) { // it.how: 0 our own copy, 1 the same Plex, 2 the same Plex but converted, 3 from the friend, 4 not at all
    clear(); it.feed = null; if (it.how === 0) { if (it.house) { el.src = it.house.url; return; } it.how = it.r ? 1 : 3; }
    if (it.how < 3) { try { it.meta ||= await one(it.server, it.r); if (now !== it) return; if (it.meta?.type !== 'track') throw new Error(); el.src = songUrl(it.meta, it.how === 2); return; } catch { if (now !== it) return; it.how = 3; } }
    if (it.how === 3 && it.parcel.open) { wind(reel(it.s), it); return; } if (it.how === 3 && it.coming()) { it.later = true; return; } it.how = 4; lost(it.s); // coming: the two of you are still being connected
  }
  el.addEventListener('playing', () => { const t = (performance.now() - skipped) / 1000; if (skipped && t < 10) lead = Math.max(.05, Math.min(8, t)); }); // how long it took to get going there, for the next time
  const fall = (it) => { it.how++; start(it); }; el.addEventListener('error', () => { if (now && now.how < 4 && el.getAttribute('src')) fall(now); });
  const ready = (t) => { const b = el.buffered; if (el.readyState < 1) return false; if (now.how !== 3 || !now.feed) return true; for (let i = 0; i < b.length; i++) if (b.start(i) <= t + .1 && b.end(i) > t + .4) return true; return false; };
  return {
    el, get how() { return now ? now.how : -1; }, get off() { return off; }, get reels() { return [...reels.values()].map((r) => ({ s: r.s, n: r.bits.length, done: r.done })); },
    play({ key, s, r, server, house, next, on, to, level, parcel, coming }) { // every frame, while it is a friend's that plays. to: where theirs is now. next: the number of the song after it. parcel: what they hand things on with (src/parcel.js)
      if (now?.key !== key) { if (now && now.parcel !== parcel) keep(); now = { key, s, r, server, house, parcel, coming, how: 0, feed: null, to }; skipped = 0; lead = .1; keep(s, next); start(now); } else if (r && !now.r && now.how >= 3 && !reels.get(s)?.done) { Object.assign(now, { r, server, how: 1 }); keep(next); start(now); } now.to = to; // the last: only now it turns out that you can get it yourself
      if (now.later) { if (parcel.open || !coming()) { now.later = false; start(now); } return; } now.feed?.(); if (now.how === 4) { if (!el.paused) el.pause(); return; }
      if (now.how === 3 && next && next !== s && reels.get(s)?.done) { keep(s, next); reel(next); } el.volume = level; el.muted = !level; const t = performance.now(); off = to - el.currentTime; if (!ready(to)) { if (now.how === 3 && reels.get(s)?.done && url && !el.seeking) { now.since ||= t; if (t - now.since > 3000) { now.since = 0; start(now); } } return; } now.since = 0; // a long song that has been wound back past what the browser had kept is wound in again
     
      if (!on) { if (!el.paused) el.pause(); if (Math.abs(off) > .3 && !el.seeking) el.currentTime = to; return; } if (el.ended && to > el.currentTime - 1) return; if (Math.abs(off) > FAR && t - skipped > AGAIN && !el.seeking) { skipped = t; el.currentTime = to + lead; }
      if (Math.abs(off) > NEAR) easing = true; if (Math.abs(off) < CLOSE || Math.abs(off) > FAR) easing = false; const rate = easing ? 1 + Math.sign(off) * EASE : 1; if (el.playbackRate !== rate) el.playbackRate = rate; if (el.paused && t - (now.tried || 0) > 500) { now.tried = t; el.play().catch(() => {}); }
    },
    stop() { if (!now) return; now = null; keep(); clear(); },
  };
}
