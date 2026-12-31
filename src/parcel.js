// What goes from one of you to another in pieces: a film, and a song. There is one of these for each friend (`parcels`), over the line straight to them. It has a channel of its own, so that a movement or a word never has to wait for it.
// Whoever wants something asks with a word and a number of their own for it (`ask`). What comes back carries that number: { id, size }, then so many bytes. A song comes as it is being made, in blocks with `more` on them, and then { id, end }. A size of -1 is a no, and `why` the error behind it, if there was one.
const CHUNK = 16384, HIGH = 1 << 20, LOW = 1 << 18, BIGGEST = 6e7, BLOCK = 65536, PACE = 150, BURST = 4, EVEN = 25; // HIGH and LOW: how much may be on its way at once, in bytes. PACE: the least time between two blocks of a song, in ms, which leaves room for the voices. BURST and EVEN: a big piece goes out this many bits at a time, with this long between, in ms. All at once it would choke the connection, and every word and movement would wait behind it
const num = (v) => (Number.isFinite(v) && v >= 0 && v <= 1e9 ? v : 0), rest = (ms) => new Promise((ok) => setTimeout(ok, ms));

function parcel({ friends }) { // friends: { film: the channel to this one, send(m): a word to them }
  let ch = null, line = Promise.resolve(), cur = null, asked = 0; const waiting = new Map(), dropped = new Set();
  const room = (c) => new Promise((ok) => { if (c.bufferedAmount < HIGH) { ok(); return; } c.bufferedAmountLowThreshold = LOW; const done = () => { clearInterval(t); c.removeEventListener('bufferedamountlow', done); ok(); }, t = setInterval(() => { if (c.readyState !== 'open') done(); }, 500); c.addEventListener('bufferedamountlow', done); });
  function put(id, b, head) { // one after the other, in small bits. True if all of it went
    const c = ch; line = line.then(async () => { for (let i = 0; c?.readyState === 'connecting' && i < 100; i++) await rest(100); if (c?.readyState !== 'open' || dropped.has(id)) return false; c.send(JSON.stringify({ id, size: b ? b.byteLength : -1, ...head })); for (let i = 0; b && i < b.byteLength; i += CHUNK) { await room(c); if (c.readyState !== 'open' || dropped.has(id)) return false; c.send(b.slice(i, i + CHUNK)); if (i / CHUNK % BURST === BURST - 1) await rest(EVEN); } return true; }).catch(() => false); return line;
  }
  function take({ data }) {
    if (typeof data === 'string') { let h; try { h = JSON.parse(data); } catch { return; } const w = waiting.get(num(h.id)); cur = null; if (h.end) { waiting.delete(num(h.id)); w?.end?.(); return; } if (!(h.size > 0 && h.size < BIGGEST)) { waiting.delete(num(h.id)); w?.no(num(h.why)); return; } cur = { id: num(h.id), size: Number(h.size), more: !!h.more, got: 0, parts: [] }; return; }
    if (!cur) return; cur.parts.push(data); cur.got += data.byteLength; if (cur.got < cur.size) return; const { id, size, parts, more } = cur, all = new Uint8Array(size), w = waiting.get(id); let at = 0; cur = null; for (const p of parts) { all.set(new Uint8Array(p).subarray(0, size - at), at); at += p.byteLength; } if (more) w?.bit?.(all.buffer); else { waiting.delete(id); w?.ok?.(all.buffer); }
  }
  return {
    tick() { if (ch === friends.film) return; ch = friends.film; if (waiting.size) { const old = [...waiting.values()]; waiting.clear(); for (const w of old) w.no(0); } if (!ch) return; ch.binaryType = 'arraybuffer'; ch.onmessage = take; line = Promise.resolve(); cur = null; dropped.clear(); }, get open() { return !!ch && ch.readyState !== 'closing' && ch.readyState !== 'closed'; },
    hand(id, got) { got.then((b) => put(id, b), (e) => put(id, null, e?.status ? { why: e.status } : {})); }, // got: a promise of all of it
    async pour(id, got) { // got: a promise of an answer from Plex, sent on while it is still coming in
      let in_ = null; try { const r = await got; if (!r.ok) throw Object.assign(new Error(), { status: r.status }); in_ = r.body.getReader(); let left = new Uint8Array(0), some = false; const c = ch, flush = async (n) => { const b = left.slice(0, n), t = performance.now(), ok = await put(id, b.buffer, { more: 1 }); left = left.slice(n); some = true; if (ok) await rest(PACE - (performance.now() - t)); return ok; };
        for (;;) { const { done, value } = await in_.read(); if (value) { const all = new Uint8Array(left.length + value.length); all.set(left); all.set(value, left.length); left = all; } while (left.length >= BLOCK || (done && left.length)) if (c !== ch || dropped.has(id) || !await flush(BLOCK)) { in_.cancel().catch(() => {}); return; } if (done) { put(id, null, some ? { end: 1 } : {}); return; } }
      } catch (e) { in_?.cancel().catch(() => {}); put(id, null, e?.status ? { why: e.status } : {}); }
    },
    ask(message, what) { const id = ++asked; waiting.set(id, what); friends.send({ ...message, id }); return id; }, // what: { ok(all) } or { bit(block), end() }, and no(why)
    drop(id) { if (waiting.delete(id)) friends.send({ type: 'drop', id }); }, // never mind
    dropped(id) { if (!Number.isInteger(id)) return; dropped.add(id); if (dropped.size > 200) dropped.delete(dropped.values().next().value); },
    left() { ch = null; for (const w of [...waiting.values()]) w.no(0); waiting.clear(); },
  };
}

export function parcels(friends) {
  const all = new Map(), of = (no) => { if (!all.has(no)) all.set(no, parcel({ friends: { get film() { return friends.who(no)?.wire?.film || null; }, send: (m) => friends.send(m, no) } })); return all.get(no); };
  return { of, tick() { for (const p of friends.all) of(p.no).tick(); }, left(p) { const it = all.get(p.no); all.delete(p.no); it?.left(); } };
}
