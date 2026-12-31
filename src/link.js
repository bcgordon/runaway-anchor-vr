// How two computers find each other: the office computer and a Mac, the lantern in the den and a Mac, or you and a friend in the lobby. Both know a short code; everything else comes from it.
// To start, the two swap one offer and one answer. A free public service, PeerJS, passes those along, in its own standard form:
// its server hangs up on anything else. It can read them (how to reach each side, not the code), so once connected the two
// prove to each other that they know the code, over their own encrypted connection. Nothing private is sent before that.
export const HOST = import.meta.env.VITE_LINK || 'wss://0.peerjs.com/peerjs'; const LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ', utf = (s) => new TextEncoder().encode(s);
export const newCode = (long = 8) => { let s = ''; while (s.length < long) { const [n] = crypto.getRandomValues(new Uint8Array(1)); if (n < 240) s += LETTERS[n % 30]; } return s; };
export const tidy = (s, long = 8) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, long), pretty = (s, long = 8) => `${s.slice(0, long / 2)}-${s.slice(long / 2)}`, whole = (s, long = 8) => s.length === long && [...s].every((c) => LETTERS.includes(c));
export const memory = (name) => ({ get: () => { try { return localStorage.getItem(name) || ''; } catch { return ''; } }, set: (v) => { try { v ? localStorage.setItem(name, v) : localStorage.removeItem(name); } catch { /* private window: it just won't be remembered */ } } });
// STUN tells each side its public address. Set VITE_ICE to add a relay (TURN) of your own, for networks that keep the two apart.
export const ICE = { iceServers: import.meta.env.VITE_ICE ? JSON.parse(import.meta.env.VITE_ICE) : HOST.startsWith('wss://0.') ? [{ urls: 'stun:stun.l.google.com:19302' }] : [] };
// The kinds of route one side offered, without any addresses.
export const routes = (sdp) => [...new Set([...sdp.matchAll(/^a=candidate:.* typ (\w+)/gm)].map((m) => ({ host: 'same Wi-Fi', srflx: 'internet', relay: 'relay' })[m[1]] || m[1]))].join(', ') || 'none';

// Slow on purpose, so nobody can work back from the names to the code.
const hex = (bits) => [...new Uint8Array(bits)].map((n) => n.toString(16).padStart(2, '0')).join('');
const OFFICE = { salt: 'the runaway anchor office', sides: ['office', 'mac'] }; // the two ends: the first answers, the second makes the offers
export const TEXTS = { salt: 'the runaway anchor text lamp', sides: ['mac', 'den'] }; // the lantern in the den, and the helper on the Mac that it asks (textlamp/)
export async function derive(code, { salt, sides: [a, b], rounds = 600000 }) {
  const raw = await crypto.subtle.importKey('raw', utf(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: utf(salt), iterations: rounds }, raw, 768)), part = (from, to) => hex(bits.slice(from, to));
  return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']), [a]: `ra${part(32, 48)}`, [b]: `ra${part(48, 64)}`, token: { [a]: part(64, 80), [b]: part(80, 96) } };
}
// Settles once the far end of a connection has shown that it knows the code. What is signed names both ends' certificates, so nobody can sit in between and pass it on.
export async function proof(pc, channel, { key, side, other, offers }) {
  const print = (d) => d.sdp.match(/^a=fingerprint:(.+)$/m)[1].trim().toLowerCase(), here = print(pc.localDescription), there = print(pc.remoteDescription), words = (who) => utf([who, ...(offers ? [here, there] : [there, here])].join('|'));
  const first = new Promise((ok, no) => { channel.addEventListener('message', (e) => ok(String(e.data)), { once: true }); channel.addEventListener('close', () => no(new Error('closed')), { once: true }); });
  first.catch(() => {}); const mine = hex(await crypto.subtle.sign('HMAC', key, words(side))); if (channel.readyState === 'connecting') await new Promise((ok) => { channel.addEventListener('open', ok, { once: true }); }); channel.send(mine);
  const theirs = await first; if (!/^[0-9a-f]{64}$/.test(theirs) || !await crypto.subtle.verify('HMAC', key, Uint8Array.from(theirs.match(/../g), (h) => parseInt(h, 16)), words(other))) throw new Error('That was not someone with the code');
}
export const SILENCE = 1500, PATIENCE = 12000; // in ms: how long after a line opens no word counts as a yes, and how long one may take to open before it is tried again
// side: which end this is, such as 'office' or 'mac'. heard(payload): an offer or an answer has come. state: called with 'on', 'off' (it keeps trying; with 'full' after it if the service has as many visitors as it takes), 'taken' or, on a line where either end may ring, 'away' (nobody is there to hear it).
export function link(code, side, { heard, state = () => {}, pair = OFFICE }) {
  const other = pair.sides.find((s) => s !== side), offers = side === pair.sides[1]; let ws = null, keys = null, shut = false, beat = 0, again = 0, wait = 1000, full = false;
  async function dial() {
    keys ||= await derive(code, pair); if (shut) return; const mine = ws = new WebSocket(`${HOST}?${new URLSearchParams({ key: 'peerjs', id: keys[side], token: keys.token[side], version: '1.5.5' })}`);
    // The service only says OPEN to a name it doesn't know yet. After the Wi-Fi has dropped out, or a headset has slept, it still has the line from before under this name, and takes the new one without a word. So once a line is open, silence means yes; without a heartbeat it would be cut off again
    let up = false; const ready = () => { if (up || shut || ws !== mine || mine.readyState !== 1) return; up = true; full = false; wait = 1000; state('on'); }, slow = setTimeout(() => { if (mine.readyState === 0) mine.close(); }, PATIENCE);
    mine.onopen = () => { clearTimeout(slow); if (ws !== mine) return; clearInterval(beat); beat = setInterval(() => mine.readyState === 1 && mine.send('{"type":"HEARTBEAT"}'), 5000); setTimeout(ready, SILENCE); };
    mine.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { ready(); return; } if (m.type === 'ERROR') { full = /limit/i.test(m.payload?.msg); up = true; return; } if (m.type === 'ID-TAKEN') { up = true; state('taken'); return; } if (m.type === 'EXPIRE') { if (pair.both) state('away'); return; }
      if (m.src === keys[other] && (pair.both ? ['ANSWER', 'OFFER'].includes(m.type) : m.type === (offers ? 'ANSWER' : 'OFFER')) && typeof m.payload?.sdp?.sdp === 'string') heard(m.payload);
    };
    mine.onclose = () => { clearTimeout(slow); if (shut || ws !== mine) return; clearInterval(beat); state('off', full ? 'full' : ''); again = setTimeout(dial, wait); wait = Math.min(30000, wait * 2); };
  }
  dial();
  return {
    send(sdp, id) { if (ws?.readyState === 1) ws.send(JSON.stringify({ type: sdp.type.toUpperCase(), dst: keys[other], payload: { sdp: { type: sdp.type, sdp: sdp.sdp }, type: 'media', connectionId: id } })); },
    prove: async (pc, channel) => proof(pc, channel, { key: keys.key, side, other, offers }),
    close() { shut = true; clearTimeout(again); clearInterval(beat); ws?.close(); },
  };
}
// Waits until a connection has listed the ways it can be reached, so one message each way is enough.
export const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') { ok(); return; } const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
// Says goodbye and closes, leaving a moment for the word to get there.
export const farewell = (pc, channel) => { if (!pc) return; pc.onconnectionstatechange = null; try { channel.send('bye'); setTimeout(() => pc.close(), 300); } catch { pc.close(); } };
