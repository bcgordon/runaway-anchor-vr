import * as THREE from 'three';
import { grip } from './hands.js';
import { makeDrink } from './drink.js'; import { SLOTS, ROWS } from './fridge.js';
import { MENU } from './menu.js';
import { PLACES } from './places/index.js';
import { clink } from './sounds.js';

// Whatever any of you can pick up, for everybody: the drinks, the sodas, the bottles and the otters. What one of you takes is in their hand for the others as well, and stands where they put it. You can take a thing out of a friend's hand, and two glasses that touch, clink.
// Each of you has a copy of every thing. Only what happens to it is sent: which one it is, which hand it is in, or where it stands, and how many times something has happened to it, so that the newest counts. Of two at once it is the lowest number's. Which drink it is goes as its place on the menu, and a soda as its place in the fridge.
// Things that are always there have a name of their own, the same on both sides (`bottle-12`, `otter-big`, `glass-0`, `rocket-3`). A drink you order or a soda you take gets one the first time it is told.
export const DRINKS = MENU.sections.flatMap((s) => s.drinks), AGAIN = 500, MOST = 40, REACH = .13, APART = .18; // MOST: how many things a friend may bring in. REACH: how near two glasses have to be to clink, and APART how far before they can again
const round = (v) => Math.round(v * 1e3) / 1e3, fine = (v, most) => Number.isInteger(v) && v >= 0 && v < most;

// places: the rooms that have been built so far. hands(no): a friend's two hands, if they can be drawn. mine(): the drinks in your own
// On a thing, `far` is which hand of a friend's it is in, and `whose` whose. n and by: how often something has happened to it, and who did the last of it, which is you if it doesn't say
export function rounds({ friends, things, places, hands, mine }) {
  const early = new Map(), gone = new Map(), tag = Math.random().toString(36).slice(2, 7), v = new THREE.Vector3(), w = new THREE.Vector3(), met = new Set(); let count = 0, clinks = 0, next = 0, touching = true; // early: news of a thing in a room that isn't there yet. gone: what was always there, and isn't any more. met: who knows how things stand here
  const find = (id) => things.things.find((t) => t.id === id), always = (id) => /^(bottle|otter|glass|stick|torch|stone|rocket)-/.test(id), known = (t) => (t.drink !== undefined ? { d: t.drink } : t.can ? { c: t.can[0], s: t.can[1] } : {}), by = (t) => t.by ?? friends.no;
  const tell = (t, how, to) => friends.send({ type: 'thing', id: t.id, n: t.n || 0, how, ...(by(t) !== friends.no && { b: by(t) }), ...((how === 'hold' || how === 'set') && known(t)), ...(how === 'hold' && { h: t.hand || 0 }), ...(how === 'set' && { p: t.place.name, at: [t.g.position.x, t.to ?? t.g.position.y, t.g.position.z, t.g.rotation.y].map(round) }) }, to);
  function told(t, how, hand) { // something has happened to it here. hand: 0 for the right one, 1 for the left
    if (!t.id) { if ((t.drink === undefined && !t.can) || how === 'gone' || how === 'home') return; t.id = `${tag}-${++count}`; } t.n = (t.n || 0) + 1; t.by = undefined; if (how === 'hold') t.hand = hand; if (how === 'gone' && always(t.id)) gone.set(t.id, t.n); if (met.size) tell(t, how);
  }
  function make(m) { // one of theirs that isn't here yet. undefined: its room has to be built first
    if (things.things.filter((t) => t.guest).length >= MOST) return null; let t = null;
    if (fine(m.d, DRINKS.length)) { const place = places.bar; if (!place?.env) return undefined; t = things.add(makeDrink(DRINKS[m.d], place.env), { place, at: [0, -5, 0], r: .042, tall: .15 }); t.drink = m.d; }
    else if (fine(m.c, ROWS) && fine(m.s, SLOTS)) { const f = places.rec?.fridge; if (!f) return undefined; t = f.lend(m.c, m.s); } if (t) { t.id = m.id; t.guest = true; } return t;
  }
  function apply(m, p) { // false: its room isn't there yet, so later. p: who says so
    if (gone.has(m.id)) return true; let t = find(m.id); const who = Number.isInteger(m.b) ? m.b : p.no; if (t && t.n !== undefined && (m.n < t.n || (m.n === t.n && who >= by(t)))) return true; const now = () => { t.n = m.n; t.by = who; };
    if (m.how === 'gone') { if (always(m.id)) gone.set(m.id, m.n); if (t && !t.shelf && t.kind !== 'keepsake') things.remove(t, true); return true; } if (m.how === 'home') { if (t) { if (t.out) things.goHome(t, true); now(); } return true; }
    const place = m.how === 'set' ? places[m.p] : null; if (m.how === 'set' && !place?.env) return false; if (!t) { if (always(m.id)) return false; t = make(m); if (!t) return t === null; }
    if (t.kind === 'keepsake' && place && place !== t.home.place) return true; if (place) things.rest(t, place, m.at); else { t.hand = m.h; t.whose = p.no; things.lend(t, m.h, places[p.last?.p] || t.place); } now(); return true;
  }
  return {
    came() { if (friends.all.length === 1) for (const t of things.things) t.n = t.by = undefined; }, // somebody has come in. With the first of them the counting begins afresh, for both
    told, get met() { return met.size > 0; }, get clinks() { return clinks; }, find,
    heard(m, p) {
      if (typeof m.id !== 'string' || !/^[a-z0-9-]{1,24}$/.test(m.id) || !fine(m.n, 1e9) || !['hold', 'set', 'home', 'gone'].includes(m.how)) return; if (m.how === 'hold' && !fine(m.h, 2)) return;
      if (m.how === 'set' && !(typeof m.p === 'string' && Object.hasOwn(PLACES, m.p) && Array.isArray(m.at) && m.at.length === 4 && m.at.every((x) => Number.isFinite(x) && Math.abs(x) < 500))) return;
      if (!apply(m, p)) { const had = early.get(m.id); if (early.size < 200 || had) { if (!had || m.n >= had.m.n) early.set(m.id, { m, p }); } } else early.delete(m.id);
    },
    left(p) { // they have gone. What they had in their hands goes with them, and the rest is for whoever is still here to look after
      met.delete(p.no); for (const [id, e] of early) if (e.p.no === p.no) early.delete(id); const last = !friends.all.length;
      for (const t of [...things.things]) { if (t.far !== null && t.whose === p.no) { if (t.shelf || always(t.id)) things.goHome(t, true); else things.remove(t, true); } if (last || (t.far === null && by(t) === p.no)) t.theirs = false; if (last) t.by = undefined; }
    },
    tick() { // every frame
      const all = friends.all.filter((p) => p.last && p.can.includes('thing')); if (!all.length) return; const now = performance.now();
      for (const p of all) if (!met.has(p.no)) { met.add(p.no); for (const [id, n] of gone) friends.send({ type: 'thing', id, n, how: 'gone' }, p.no); for (const t of things.things) if (t.id && t.far === null && t.out && !t.bin && (t.moved || !always(t.id))) tell(t, things.held(t) ? 'hold' : 'set', p.no); else if (t.id && !t.out && t.n && always(t.id)) tell(t, 'home', p.no); } // how things stand here. What is in somebody else's hand, they say themselves
      if (now > next) { next = now + AGAIN; for (const e of [...early.values()]) if (apply(e.m, e.p)) early.delete(e.m.id); for (const t of [...things.things]) if (gone.has(t.id)) things.remove(t, true); }
      let near = false, far = true; for (const t of things.things) if (t.far !== null) {
        const p = friends.who(t.whose), at = places[p?.last?.p]; if (at) t.place = at; const h = hands(t.whose)?.[t.far]; if (!h) { t.g.removeFromParent(); continue; } if (t.g.parent !== h) { h.add(t.g); grip(t.g, t.far, t); }
        if (t.kind === 'bottle' || t.stays) continue; t.g.getWorldPosition(v).y += t.tall * .6; for (const q of mine()) { const d = q.g.getWorldPosition(w).setY(w.y + q.tall * .6).distanceTo(v); if (d < REACH) near = true; if (d < APART) far = false; }
      }
      if (near && !touching) { touching = true; clinks++; clink(.6); } else if (far) touching = false;
    },
  };
}
