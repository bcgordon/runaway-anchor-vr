import * as THREE from 'three';
import { grip } from './hands.js';
import { makeDrink } from './drink.js'; import { SLOTS, ROWS } from './fridge.js';
import { MENU } from './menu.js';
import { PLACES } from './places/index.js';
import { clink } from './sounds.js';

// Whatever either of you can pick up, for two: the drinks, the sodas, the bottles and the otters. What one of you takes is in their hand for the other as well, and stands where they put it. You can take a thing out of a friend's hand, and two glasses that touch, clink.
// Each of you has a copy of every thing. Only what happens to it is sent: which one it is, whose hand it is in, or where it stands. Which drink it is goes as its place on the menu, and a soda as its place in the fridge.
// Things that are always there have a name of their own, the same on both sides (`bottle-12`, `otter-big`, `glass-0`, `rocket-3`). A drink you order or a soda you take gets one the first time it is told.
export const DRINKS = MENU.sections.flatMap((s) => s.drinks), AGAIN = 500, MOST = 40, REACH = .13, APART = .18; // MOST: how many things a friend may bring in. REACH: how near two glasses have to be to clink, and APART how far before they can again
const round = (v) => Math.round(v * 1e3) / 1e3, fine = (v, most) => Number.isInteger(v) && v >= 0 && v < most;

// places: the rooms that have been built so far. hands(): the friend's two hands, if they can be drawn. mine(): the drinks in your own
export function rounds({ friends, things, places, hands, mine }) {
  const early = new Map(), gone = new Map(), tag = Math.random().toString(36).slice(2, 7), v = new THREE.Vector3(), w = new THREE.Vector3(); let count = 0, clinks = 0, met = false, next = 0, touching = true; // early: news of a thing in a room that isn't there yet. gone: what was always there, and isn't any more
  const find = (id) => things.things.find((t) => t.id === id), always = (id) => /^(bottle|otter|glass|stick|torch|stone|rocket)-/.test(id), known = (t) => (t.drink !== undefined ? { d: t.drink } : t.can ? { c: t.can[0], s: t.can[1] } : {});
  const tell = (t, how) => friends.send({ type: 'thing', id: t.id, n: t.n || 0, how, ...((how === 'hold' || how === 'set') && known(t)), ...(how === 'hold' && { h: t.hand || 0 }), ...(how === 'set' && { p: t.place.name, at: [t.g.position.x, t.to ?? t.g.position.y, t.g.position.z, t.g.rotation.y].map(round) }) });
  function told(t, how, hand) { // something has happened to it here. hand: 0 for the right one, 1 for the left
    if (!t.id) { if ((t.drink === undefined && !t.can) || how === 'gone' || how === 'home') return; t.id = `${tag}-${++count}`; } t.n = (t.n || 0) + 1; if (how === 'hold') t.hand = hand; if (how === 'gone' && always(t.id)) gone.set(t.id, t.n); if (met) tell(t, how);
  }
  function make(m) { // one of theirs that isn't here yet. undefined: its room has to be built first
    if (things.things.filter((t) => t.guest).length >= MOST) return null; let t = null;
    if (fine(m.d, DRINKS.length)) { const place = places.bar; if (!place?.env) return undefined; t = things.add(makeDrink(DRINKS[m.d], place.env), { place, at: [0, -5, 0], r: .042, tall: .15 }); t.drink = m.d; }
    else if (fine(m.c, ROWS) && fine(m.s, SLOTS)) { const f = places.rec?.fridge; if (!f) return undefined; t = f.lend(m.c, m.s); } if (t) { t.id = m.id; t.guest = true; } return t;
  }
  function apply(m) { // false: its room isn't there yet, so later
    if (gone.has(m.id)) return true; let t = find(m.id); if (t && (m.n < (t.n || 0) || (m.n === t.n && friends.role === 'host'))) return true; // of two at the same moment, the host's counts
    if (m.how === 'gone') { if (always(m.id)) gone.set(m.id, m.n); if (t && !t.shelf && t.kind !== 'keepsake') things.remove(t, true); return true; } if (m.how === 'home') { if (t) { if (t.out) things.goHome(t, true); t.n = m.n; } return true; }
    const place = m.how === 'set' ? places[m.p] : null; if (m.how === 'set' && !place?.env) return false; if (!t) { if (always(m.id)) return false; t = make(m); if (!t) return t === null; }
    if (t.kind === 'keepsake' && place && place !== t.home.place) return true; if (place) things.rest(t, place, m.at); else { t.hand = m.h; things.lend(t, m.h, places[friends.last?.p] || t.place); } t.n = m.n; return true;
  }
  return {
    told, get met() { return met; }, get clinks() { return clinks; }, find,
    heard(m) {
      if (typeof m.id !== 'string' || !/^[a-z0-9-]{1,24}$/.test(m.id) || !fine(m.n, 1e9) || !['hold', 'set', 'home', 'gone'].includes(m.how)) return; if (m.how === 'hold' && !fine(m.h, 2)) return;
      if (m.how === 'set' && !(typeof m.p === 'string' && Object.hasOwn(PLACES, m.p) && Array.isArray(m.at) && m.at.length === 4 && m.at.every((x) => Number.isFinite(x) && Math.abs(x) < 500))) return;
      if (!apply(m)) { if (early.size < 200 || early.has(m.id)) early.set(m.id, m); } else early.delete(m.id);
    },
    left() { // they have gone. What they had in their hands goes with them, and the rest is yours to look after
      met = false; early.clear(); for (const t of [...things.things]) { if (t.far !== null) { if (t.shelf || always(t.id)) things.goHome(t, true); else things.remove(t, true); } t.theirs = false; }
    },
    tick() { // every frame
      if (friends.status !== 'here' || !friends.last || !friends.knows('thing')) return; const now = performance.now();
      if (!met) { met = true; for (const [id, n] of gone) friends.send({ type: 'thing', id, n, how: 'gone' }); for (const t of things.things) if (t.id && t.out && !t.bin && (t.moved || !always(t.id))) tell(t, things.held(t) ? 'hold' : 'set'); } // how things stand here
      if (now > next) { next = now + AGAIN; for (const m of [...early.values()]) if (apply(m)) early.delete(m.id); for (const t of [...things.things]) if (gone.has(t.id)) things.remove(t, true); }
      const theirs = hands(), at = places[friends.last.p]; let near = false, far = true; for (const t of things.things) if (t.far !== null) {
        if (at) t.place = at; const h = theirs?.[t.far]; if (!h) { t.g.removeFromParent(); continue; } if (t.g.parent !== h) { h.add(t.g); grip(t.g, t.far, t); }
        if (t.kind === 'bottle' || t.stays) continue; t.g.getWorldPosition(v).y += t.tall * .6; for (const q of mine()) { const d = q.g.getWorldPosition(w).setY(w.y + q.tall * .6).distanceTo(v); if (d < REACH) near = true; if (d < APART) far = false; }
      }
      if (near && !touching) { touching = true; clinks++; clink(.6); } else if (far) touching = false;
    },
  };
}
