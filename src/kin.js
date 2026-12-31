import { plex, wake } from './plex.js';

// Whether you and a friend can get to the same Plex, for each of them. Then each can fetch a song or a film from it for themselves, with their own sign-in, and nothing big has to go from one to the other.
// It needn't be the one on your own screens: somebody with a Plex at home may have a friend's shared with them as well.
// Neither says which Plex it is, or how many there are. Each makes up some salt for the visit, and sends it along with a print of the two together, which can only be compared, not read. `mark` is the one that what you play comes from. `also` is the others, always eight, with made-up ones among them.
const ALSO = 8, SURE = 8000, hex = (b) => [...b].map((n) => n.toString(16).padStart(2, '0')).join(''), print = async (salt, id) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${id}`)))), MARK = /^[0-9a-f]{64}$/;

export function kin({ friends }) {
  let salt = '', told = null, filler = null, woken = false, since = 0; const them = new Map(), main = () => (plex.status === 'in' && plex.server?.id) || '', reach = () => (plex.status === 'in' ? plex.reach.filter((s) => s.id) : []); // them: by number, { theirs, gives, gets, turn }
  async function compare(o) {
    const mine = ++o.turn, m = o.theirs, all = m ? reach() : [], i = main(), marks = await Promise.all(all.map((s) => print(m.salt, s.id))), at = all.findIndex((s) => s.id === i); if (mine !== o.turn) return;
    o.gives = at >= 0 && [m.mark, ...m.also].includes(marks[at]); o.gets = (m?.mark && all[marks.indexOf(m.mark)]) || null;
  }
  async function tell(i, others) { // which are real can't be seen from it, nor from two of them side by side
    const s = salt, mark = i ? await print(s, i) : '', also = await Promise.all(others.slice(0, ALSO).map((o) => print(s, o))); return { salt: s, mark, also: [...also, ...filler.slice(also.length)].sort() };
  }
  const of = (no) => { if (!them.has(no)) them.set(no, { theirs: null, gives: false, gets: null, turn: 0, told: null, since: 0 }); return them.get(no); }, any = (f) => { for (const o of them.values()) { const v = f(o); if (v) return v; } return null; };
  return {
    gives: (no) => !!them.get(no)?.gives, // they can get what you play from your Plex themselves
    gets: (no) => them.get(no)?.gets || null, // the server that what they play is on, if you can get to it too
    out: (no) => { const t = them.get(no)?.theirs; return !!t && !t.mark; }, // they aren't signed in
    sure: (no) => { const o = them.get(no); return !!o?.theirs && since > 0 && performance.now() - Math.max(since, o.since) > SURE; }, // if it was to be found, it would have been by now
    get same() { return !!any((o) => o.gives || o.gets); },
    heard(m, p) { const o = of(p.no); o.theirs = typeof m.mark === 'string' && (!m.mark || MARK.test(m.mark)) && typeof m.salt === 'string' && m.salt.length < 80 ? { mark: m.mark, salt: m.salt, also: Array.isArray(m.also) ? m.also.slice(0, ALSO).filter((a) => typeof a === 'string' && MARK.test(a)) : [] } : null; compare(o); },
    tick() {
      const all = friends.all.filter((p) => p.last && p.can.includes('song')); if (!all.length) return; if (!woken) { woken = true; wake(); } // you may have signed in on an earlier visit, and not have touched a screen yet in this one
      const i = main(), others = reach().map((s) => s.id).filter((o) => o !== i), now = [i, ...others].join('|'), stale = all.filter((p) => of(p.no).told !== now); if (!stale.length) return; const t = performance.now(); if (told !== now) { told = now; since = t; } salt ||= crypto.randomUUID?.() || String(Math.random()); filler ||= Array.from({ length: ALSO }, () => hex(crypto.getRandomValues(new Uint8Array(32))));
      for (const p of stale) { const o = of(p.no); o.told = now; o.since = t; compare(o); } tell(i, others).then((m) => { if (told === now) friends.send({ type: 'plex', ...m }, stale.map((p) => p.no)); });
    },
    left(p) { const o = them.get(p.no); if (o) o.turn++; them.delete(p.no); if (!friends.all.length) { told = null; salt = ''; filler = null; woken = false; since = 0; } },
  };
}
