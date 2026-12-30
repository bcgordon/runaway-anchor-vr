import { plex, wake } from './plex.js';

// Whether the two of you can get to the same Plex. Then each can fetch a song or a film from it for themselves, with their own sign-in, and nothing big has to go from one to the other.
// It needn't be the one on your own screens: somebody with a Plex at home may have a friend's shared with them as well.
// Neither says which Plex it is, or how many there are. Each makes up some salt for the visit, and sends it along with a print of the two together, which can only be compared, not read. `mark` is the one that what you play comes from. `also` is the others, always eight, with made-up ones among them.
const ALSO = 8, SURE = 8000, hex = (b) => [...b].map((n) => n.toString(16).padStart(2, '0')).join(''), print = async (salt, id) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${id}`)))), MARK = /^[0-9a-f]{64}$/;

export function kin({ friends }) {
  let salt = '', told = null, theirs = null, gives = false, gets = null, turn = 0, filler = null, woken = false, since = 0; const main = () => (plex.status === 'in' && plex.server?.id) || '', reach = () => (plex.status === 'in' ? plex.reach.filter((s) => s.id) : []);
  async function compare() {
    const mine = ++turn, m = theirs, all = m ? reach() : [], i = main(), marks = await Promise.all(all.map((s) => print(m.salt, s.id))), at = all.findIndex((s) => s.id === i); if (mine !== turn) return;
    gives = at >= 0 && [m.mark, ...m.also].includes(marks[at]); gets = (m?.mark && all[marks.indexOf(m.mark)]) || null;
  }
  async function tell(i, others) { // which are real can't be seen from it, nor from two of them side by side
    const s = salt, mark = i ? await print(s, i) : '', also = await Promise.all(others.slice(0, ALSO).map((o) => print(s, o))); return { salt: s, mark, also: [...also, ...filler.slice(also.length)].sort() };
  }
  return {
    get gives() { return gives; }, // they can get what you play from your Plex themselves
    get gets() { return gets; }, // the server that what they play is on, if you can get to it too
    get out() { return !!theirs && !theirs.mark; }, // they aren't signed in
    get sure() { return !!theirs && since > 0 && performance.now() - since > SURE; }, // if it was to be found, it would have been by now
    get same() { return gives || !!gets; },
    heard(m) { theirs = typeof m.mark === 'string' && (!m.mark || MARK.test(m.mark)) && typeof m.salt === 'string' && m.salt.length < 80 ? { mark: m.mark, salt: m.salt, also: Array.isArray(m.also) ? m.also.slice(0, ALSO).filter((a) => typeof a === 'string' && MARK.test(a)) : [] } : null; compare(); },
    tick() {
      if (friends.status !== 'here' || !friends.last || !friends.knows('song')) return; if (!woken) { woken = true; wake(); } // you may have signed in on an earlier visit, and not have touched a screen yet in this one
      const i = main(), others = reach().map((s) => s.id).filter((o) => o !== i), now = [i, ...others].join('|'); if (now === told) return; told = now; since = performance.now(); salt ||= crypto.randomUUID?.() || String(Math.random()); filler ||= Array.from({ length: ALSO }, () => hex(crypto.getRandomValues(new Uint8Array(32))));
      tell(i, others).then((m) => { if (told === now) friends.send({ type: 'plex', ...m }); }); compare();
    },
    left() { told = null; theirs = null; salt = ''; filler = null; gives = false; gets = null; woken = false; since = 0; turn++; },
  };
}
