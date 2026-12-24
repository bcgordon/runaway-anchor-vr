// How two computers find each other: the office computer and a Mac, or you and a friend in the lobby. Both know a short code; everything else comes from it.
// The picture or the voices go straight from one to the other (WebRTC, always encrypted). To start, the two have to swap one message each,
// and a free public service, PeerJS, passes those along. They are locked with a key made from the code, so it can't read or change them.
const HOST = import.meta.env.VITE_LINK || 'wss://0.peerjs.com/peerjs', LETTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const newCode = (n = 8) => { let s = ''; while (s.length < n) { const [n] = crypto.getRandomValues(new Uint8Array(1)); if (n < 240) s += LETTERS[n % 30]; } return s; };
export const tidy = (s, n = 8) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, n), pretty = (s, n = 8) => `${s.slice(0, n / 2)}-${s.slice(n / 2)}`, whole = (s, n = 8) => s.length === n && [...s].every((c) => LETTERS.includes(c));
export const memory = (name) => ({ get: () => { try { return localStorage.getItem(name) || ''; } catch { return ''; } }, set: (v) => { try { v ? localStorage.setItem(name, v) : localStorage.removeItem(name); } catch { /* private window: it just won't be remembered */ } } });
export const ICE = { iceServers: HOST.startsWith('wss://0.') ? [{ urls: 'stun:stun.l.google.com:19302' }] : [] };

// Slow on purpose, so nobody can work back from the names to the code.
const OFFICE = { salt: 'the runaway anchor office', sides: ['office', 'mac'] }; // sides: the two ends. Each has a name of its own on the service
async function derive(code, { salt, sides: [a, b] }) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 600000 }, raw, 768)), hex = (from, to) => [...bits.slice(from, to)].map((n) => n.toString(16).padStart(2, '0')).join('');
  return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), [a]: `ra${hex(32, 48)}`, [b]: `ra${hex(48, 64)}`, token: { [a]: hex(64, 80), [b]: hex(80, 96) } };
}
const pack = (u) => btoa(String.fromCharCode(...u)), open = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// side: which end this is, such as 'office' or 'mac'. heard: called with each message from the other side. state: called with 'on', 'off' (it keeps trying) or 'taken'.
export function link(code, side, { heard, state = () => {}, pair = OFFICE }) {
  let ws = null, keys = null, shut = false, beat = 0, again = 0, wait = 1000; const other = pair.sides.find((s) => s !== side);
  async function dial() {
    keys ||= await derive(code, pair); if (shut) return; ws = new WebSocket(`${HOST}?${new URLSearchParams({ key: 'peerjs', id: keys[side], token: keys.token[side], version: '1.5.5' })}`); const mine = ws;
    mine.onmessage = async (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { wait = 1000; clearInterval(beat); beat = setInterval(() => mine.readyState === 1 && mine.send('{"type":"HEARTBEAT"}'), 5000); state('on'); return; } if (m.type === 'ID-TAKEN') { state('taken'); return; }
      if (m.src !== keys[other] || !m.payload?.box) return; try { heard(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: open(m.payload.iv), additionalData: new TextEncoder().encode(other) }, keys.key, open(m.payload.box))))); } catch { /* not from someone with the code */ }
    };
    mine.onclose = () => { clearInterval(beat); if (shut || ws !== mine) return; state('off'); again = setTimeout(dial, wait); wait = Math.min(30000, wait * 2); };
  }
  dial();
  return { async send(o) { if (ws?.readyState !== 1) return false; const iv = crypto.getRandomValues(new Uint8Array(12)), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(side) }, keys.key, new TextEncoder().encode(JSON.stringify(o)))); ws.send(JSON.stringify({ type: o.type === 'answer' ? 'ANSWER' : o.type === 'offer' ? 'OFFER' : 'CANDIDATE', dst: keys[other], payload: { iv: pack(iv), box: pack(box) } })); return true; }, close() { shut = true; clearTimeout(again); clearInterval(beat); ws?.close(); } };
}
// Waits until a connection has listed the ways it can be reached, so one message each way is enough.
export const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') { ok(); return; } const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
