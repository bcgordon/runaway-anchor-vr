import { HOST, SILENCE, PATIENCE, derive, proof } from '../link.js';

// How a guest finds the party. The one who invites waits under a name that comes from the code, and everybody who knocks has a name of their own, so twenty can knock in the same minute.
// It is the same free service as in src/link.js, PeerJS, and the same rules: only offers and answers, in its own form, and nobody is believed before they have shown that they know the code.
const PAIR = { salt: 'the oym room', sides: ['host', 'guest'] }, random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');

// heard({ sdp, connectionId }, reply): an offer or an answer has come. state: 'on', 'off' (it keeps trying; with 'full' after it if the service has as many visitors as it takes), 'taken' (this party is already open somewhere) or 'away' (nobody is waiting under that name)
export function ring(code, side, { heard, state = () => {} }) {
  const host = side === 'host', other = host ? 'guest' : 'host', mine = `oym${random()}`, pass = random(); let ws = null, keys = null, shut = false, beat = 0, again = 0, wait = 1000, full = false;
  const send = (dst, sdp, id) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ type: sdp.type.toUpperCase(), dst, payload: { sdp: { type: sdp.type, sdp: sdp.sdp }, type: 'media', connectionId: id } })); };
  async function dial() {
    keys ||= await derive(code, PAIR); if (shut) return; const here = ws = new WebSocket(`${HOST}?${new URLSearchParams({ key: 'peerjs', id: host ? keys.host : mine, token: host ? keys.token.host : pass, version: '1.5.5' })}`);
    // Silence after a line opens means yes, as in src/link.js: the service says OPEN only to a name it doesn't know yet
    let up = false; const ready = () => { if (up || shut || ws !== here || here.readyState !== 1) return; up = true; full = false; wait = 1000; state('on'); }, slow = setTimeout(() => { if (here.readyState === 0) here.close(); }, PATIENCE);
    here.onopen = () => { clearTimeout(slow); if (ws !== here) return; clearInterval(beat); beat = setInterval(() => here.readyState === 1 && here.send('{"type":"HEARTBEAT"}'), 5000); setTimeout(ready, SILENCE); };
    here.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { ready(); return; } if (m.type === 'ERROR') { full = /limit/i.test(m.payload?.msg); up = true; return; } if (m.type === 'ID-TAKEN') { up = true; state('taken'); return; } if (m.type === 'EXPIRE') { if (!host) state('away'); return; }
      const { src, payload } = m; if (typeof src !== 'string' || typeof payload?.sdp?.sdp !== 'string' || typeof payload.connectionId !== 'string') return; if (host ? m.type === 'OFFER' && /^oym[0-9a-f]{32}$/.test(src) : m.type === 'ANSWER' && src === keys.host) heard(payload, (sdp, id) => send(src, sdp, id));
    };
    here.onclose = () => { clearTimeout(slow); if (shut || ws !== here) return; clearInterval(beat); state('off', full ? 'full' : ''); again = setTimeout(dial, wait); wait = Math.min(15000, wait * 2); };
  }
  dial().catch(() => state('off'));
  return { send: (sdp, id) => send(keys?.host, sdp, id), prove: async (pc, channel) => proof(pc, channel, { key: keys.key, side, other, offers: !host }), close() { shut = true; clearTimeout(again); clearInterval(beat); ws?.close(); } };
}
