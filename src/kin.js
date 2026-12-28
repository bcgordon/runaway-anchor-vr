import { plex } from './plex.js';

// Whether the two of you are signed in to the same Plex. Then each can fetch a song or a film from it for themselves, with their own sign-in, and nothing big has to go from one to the other.
// Neither says which Plex it is. Each makes up some salt for the visit, and sends it along with a print of the two together, which can only be compared, not read.
const print = async (salt, id) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${id}`)))].map((n) => n.toString(16).padStart(2, '0')).join('');

export function kin({ friends }) {
  let salt = '', told = null, theirs = null, same = false, turn = 0; const id = () => (plex.status === 'in' && plex.server?.id) || '';
  async function compare() { const mine = ++turn, m = theirs, i = id(), ok = !!m?.mark && !!i && await print(m.salt, i) === m.mark; if (mine === turn) same = ok; }
  return {
    get same() { return same; },
    heard(m) { theirs = typeof m.mark === 'string' && /^([0-9a-f]{64})?$/.test(m.mark) && typeof m.salt === 'string' && m.salt.length < 80 ? { mark: m.mark, salt: m.salt } : null; compare(); },
    tick() { if (friends.status !== 'here' || !friends.last || !friends.knows('song')) return; const i = id(); if (i === told) return; told = i; salt ||= crypto.randomUUID?.() || String(Math.random()); (i ? print(salt, i) : Promise.resolve('')).then((mark) => { if (told === i) friends.send({ type: 'plex', salt, mark }); }); compare(); },
    left() { told = null; theirs = null; salt = ''; same = false; turn++; },
  };
}
