import { derive, proof } from '../link.js'; import { introduce } from '../introduce.js';

// How a guest finds the party. The one who invites waits under a name that comes from the code, and everybody who knocks has a name of their own, so twenty can knock in the same minute.
// It goes by way of the same two services as everywhere else (src/introduce.js), our own and PeerJS, and by the same rules: only offers and answers, in its own form, and nobody is believed before they have shown that they know the code.
const PAIR = { salt: 'the oym room', sides: ['host', 'guest'] }, random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');

// heard({ sdp, connectionId }, reply): an offer or an answer has come. state: 'on', 'off' (it keeps trying; with 'full' after it if the service has as many visitors as it takes), 'taken' (this party is already open somewhere) or 'away' (nobody is waiting under that name)
export function ring(code, side, { heard, state = () => {}, hosts }) {
  const host = side === 'host', other = host ? 'guest' : 'host', mine = `oym${random()}`, pass = random(); let keys = null, lines = null, shut = false;
  const send = (dst, sdp, id) => lines?.send(dst, sdp, id);
  (async () => {
    keys = await derive(code, PAIR); if (shut) return;
    lines = introduce({ hosts, id: host ? keys.host : mine, token: host ? keys.token.host : pass, state(s, why) { if (s !== 'away' || !host) state(s, why); }, heard({ type, src, payload }) {
      if (host ? type === 'OFFER' && /^oym[0-9a-f]{32}$/.test(src) : type === 'ANSWER' && src === keys.host) heard(payload, (sdp, id) => send(src, sdp, id)); } });
  })().catch(() => state('off', ''));
  return { send: (sdp, id) => send(keys?.host, sdp, id), prove: async (pc, channel) => proof(pc, channel, { key: keys.key, side, other, offers: !host }), close() { shut = true; lines?.close(); } };
}
