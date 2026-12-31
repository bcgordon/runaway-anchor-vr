// The lines to the services that introduce people to each other. There are two: our own (introductions/) and PeerJS, a free public one. Both speak PeerJS's language: you come in under a name, and can leave an offer or an answer for another name.
// Everybody keeps a line to each of them, because the other one may only be able to reach the second. So it takes both being out of order before nobody can meet.
const OURS = 'wss://runaway-anchor-introductions.bc13256-64e.workers.dev/peerjs'; // introductions/ says how it is put online
export const HOSTS = (import.meta.env.VITE_LINK || `${OURS},wss://0.peerjs.com/peerjs`).split(',').filter(Boolean);
const SILENCE = 1500, PATIENCE = 12000; // in ms: how long after a line opens no word counts as a yes, and how long one may take to open before it counts as out of order (it gets five times that before it is tried again)
// id, token: the name to come in under, and what goes with it. heard(message): an offer or an answer has come. state: called with 'on', 'off' (none of them can be reached; it keeps trying. With 'full' after it if one has as many visitors as it takes), 'taken' (someone else has this name) or 'away' (there is nobody under the name you sent something to)
export function introduce({ id, token, heard, state, hosts = HOSTS }) {
  const all = hosts.map((host) => ({ host, ws: null, up: false, failed: false, full: false, beat: 0, again: 0, wait: 1000, none: -1e9 })), last = new Map(); let shut = false;
  const tell = (w) => { if (w.up) state('on'); else if (all.every((x) => x.failed && !x.up)) state('off', all.some((x) => x.full) ? 'full' : ''); };
  // The same offer can come by two ways at once: the second doesn't count. By the way it came first, it is somebody asking again
  const twice = (way, m) => { const k = `${m.type}|${m.src}|${m.payload.connectionId}`, l = last.get(k), at = Date.now(); if (l && l.way !== way && at - l.at < 4000) return true; if (last.size > 60) last.clear(); last.set(k, { way, at }); return false; };
  function dial(way) {
    const mine = way.ws = new WebSocket(`${way.host}?${new URLSearchParams({ key: 'peerjs', id, token, version: '1.5.5' })}`);
    // PeerJS only says OPEN to a name it doesn't know yet. After the Wi-Fi has dropped out, or a headset has slept, it still has the line from before under this name, and takes the new one without a word. So once a line is open, silence means yes; without a heartbeat it would be cut off again
    let said = false; const ready = () => { if (said || shut || way.ws !== mine || mine.readyState !== 1) return; said = way.up = true; way.failed = way.full = false; way.wait = 1000; tell(way); };
    const slow = setTimeout(() => { if (shut || way.ws !== mine) return; way.failed = true; tell(way); }, PATIENCE), late = setTimeout(() => { if (mine.readyState === 0) mine.close(); }, PATIENCE * 5);
    mine.onopen = () => { clearTimeout(slow); clearTimeout(late); if (way.ws !== mine) return; clearInterval(way.beat); way.beat = setInterval(() => mine.readyState === 1 && mine.send('{"type":"HEARTBEAT"}'), 5000); setTimeout(ready, SILENCE); };
    mine.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { ready(); return; } if (m.type === 'ERROR') { way.full = /limit/i.test(m.payload?.msg); said = true; return; } if (m.type === 'ID-TAKEN') { said = true; state('taken'); return; }
      if (m.type === 'EXPIRE') { way.none = Date.now(); if (all.every((w) => !w.up || way.none - w.none < 5000)) state('away'); return; } // only once nobody was there by any way
      if (['OFFER', 'ANSWER'].includes(m.type) && typeof m.src === 'string' && typeof m.payload?.sdp?.sdp === 'string' && typeof m.payload.connectionId === 'string' && !twice(way, m)) heard(m);
    };
    mine.onclose = () => { clearTimeout(slow); clearTimeout(late); if (shut || way.ws !== mine) return; clearInterval(way.beat); way.up = false; way.failed = true; tell(way); way.again = setTimeout(() => dial(way), way.wait); way.wait = Math.min(30000, way.wait * 2); };
  }
  for (const w of all) dial(w);
  return {
    send(dst, sdp, connectionId) { for (const { ws } of all) if (ws?.readyState === 1) ws.send(JSON.stringify({ type: sdp.type.toUpperCase(), dst, payload: { sdp: { type: sdp.type, sdp: sdp.sdp }, type: 'media', connectionId } })); },
    close() { shut = true; for (const w of all) { clearTimeout(w.again); clearInterval(w.beat); w.ws?.close(); } },
  };
}
