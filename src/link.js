// How two computers find each other: the office computer and a Mac, the lantern in the den and a Mac, or you and a friend in the lobby. Both know a short code; everything else comes from it.
// To start, the two swap one offer and one answer. Our own small service (introductions/) and a free public one, PeerJS, pass those along, in PeerJS's standard form:
// both hang up on anything else. They can read them (how to reach each side, not the code), so once connected the two
// prove to each other that they know the code, over their own encrypted connection. Nothing private is sent before that.
import { introduce, HOSTS } from './introduce.js';
const LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ', utf = (s) => new TextEncoder().encode(s);
export const newCode = (long = 8) => { let s = ''; while (s.length < long) { const [n] = crypto.getRandomValues(new Uint8Array(1)); if (n < 240) s += LETTERS[n % 30]; } return s; };
export const tidy = (s, long = 8) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, long), pretty = (s, long = 8) => `${s.slice(0, long / 2)}-${s.slice(long / 2)}`, whole = (s, long = 8) => s.length === long && [...s].every((c) => LETTERS.includes(c));
export const memory = (name) => ({ get: () => { try { return localStorage.getItem(name) || ''; } catch { return ''; } }, set: (v) => { try { v ? localStorage.setItem(name, v) : localStorage.removeItem(name); } catch { /* private window: it just won't be remembered */ } } });
// STUN tells each side its public address. Set VITE_ICE to add a relay (TURN) of your own, for networks that keep the two apart.
export const ICE = { iceServers: import.meta.env.VITE_ICE ? JSON.parse(import.meta.env.VITE_ICE) : HOSTS.some((h) => h.startsWith('wss://0.')) ? [{ urls: 'stun:stun.l.google.com:19302' }] : [] };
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
// side: which end this is, such as 'office' or 'mac'. heard(payload): an offer or an answer has come. state: called with 'on', 'off' (it keeps trying; with 'full' after it if the service has as many visitors as it takes), 'taken' or, on a line where either end may ring, 'away' (nobody is there to hear it).
export function link(code, side, { heard, state = () => {}, pair = OFFICE, hosts = HOSTS }) {
  const other = pair.sides.find((s) => s !== side), offers = side === pair.sides[1]; let keys = null, lines = null, shut = false;
  (async () => { keys = await derive(code, pair); if (shut) return; lines = introduce({ hosts, id: keys[side], token: keys.token[side], state: (s, why) => { if (s !== 'away' || pair.both) state(s, why); }, heard: (m) => { if (m.src === keys[other] && (pair.both || m.type === (offers ? 'ANSWER' : 'OFFER'))) heard(m.payload); } }); })();
  return {
    send(sdp, id) { lines?.send(keys[other], sdp, id); },
    prove: async (pc, channel) => proof(pc, channel, { key: keys.key, side, other, offers }),
    close() { shut = true; lines?.close(); },
  };
}
// Waits until a connection has listed the ways it can be reached, so one message each way is enough.
export const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') { ok(); return; } const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
// Says goodbye and closes, leaving a moment for the word to get there.
export const farewell = (pc, channel) => { if (!pc) return; pc.onconnectionstatechange = null; try { channel.send('bye'); setTimeout(() => pc.close(), 300); } catch { pc.close(); } };
