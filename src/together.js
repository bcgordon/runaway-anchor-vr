import { HIDDEN } from './worlds/bubble.js';

// The rooms, for all of you. You see and hear each other whenever you are in the same place, and that place is then the same for everybody in it: its lighting, its doors, how the bar is set out, which bottle is open.
// Whoever was there first has it the way it is. After that, what one of you changes, changes for the others. Music is shared too, in src/duet.js, films, in src/matinee.js, and what you pick up, in src/round.js. What one of you plays in the den the others can watch, in src/onlooker.js. Your Mac goes on the bar's big screen for others only if you press Share there, in src/meeting.js. What is on your other screens stays your own, and none of it is sent.
const SPOTS = { island: 'on the island', landing: 'in the lobby', bar: 'in the bar', pit: 'in the listening room', office: 'in the office', dive: 'outside, in the sea', ride: 'on the way', burrow: 'on the way' };
export const where = (p) => SPOTS[p] || (['berth', 'well', 'rec'].includes(p) || HIDDEN.includes(p) ? 'somewhere hidden' : 'in another room'); // the hidden places are never given away by name
export const moving = (p) => p === 'ride' || p === 'burrow', same = (a, b) => a === b || (HIDDEN.includes(a) && HIDDEN.includes(b)); // the room behind the clock and what it turns into are one place

// What there is to agree on. of(room): how it is now, or how it is about to be, undefined where there is no such thing. to(room, value): makes it so, which may be refused for the moment
const FIRST = 1200, PATIENCE = 20000, AGAIN = 700;
export function together({ friends, room, free, does }) {
  const THINGS = {
    space: { of: (r) => (HIDDEN.includes(r.name) ? r.name : undefined), ok: (v) => HIDDEN.includes(v), to: (r, v) => does.pour(v === 'shell' ? r.name : v) },
    mood: { of: (r) => (r.setMood ? r.mood : undefined), ok: (v, r) => Number.isInteger(v) && !!r.moodNames?.[v], to: (r, v) => does.light(v) },
    plan: { of: (r) => r.setting?.to, ok: (v) => v === 'table' || v === 'den', to: (r) => r.setting.press() },
    cover: { of: (r) => r.cover?.down, to: (r) => r.cover.press() }, // after the plan, which can move it too
    gate: { of: (r) => r.gate && !!(r.gate.moving ? r.gate.to : r.gate.open), to: (r) => does.gate(r) },
    door: { of: (r) => r.secret && !!r.secret.goal, to: (r, v) => does.secret(r, v) },
    trap: { of: (r) => r.trap && !!r.trap.goal, to: (r, v) => does.trap(r, v) }, // the trapdoor in the office
    roll: { of: (r) => r.roll?.goal, to: (r, v) => does.roll(r, v) }, // the big screen in the den
    fridge: { of: (r) => r.fridge?.goal, to: (r, v) => does.fridge(r, v) }, // its door. Who took what is in src/round.js
    hatch: { of: (r) => r.hatch?.goal, to: (r, v) => { if (v) does.hatch(); }, stays: true }, // once open it stays open, so if either of you has opened it, it is
    lamp: { of: (r) => r.lamp?.on, to: (r) => does.lamp(r) }, // the reading light in the Berth
    lamps: { of: (r) => r.lamps?.code, ok: (v, r) => !!r.lamps?.fits(v), to: (r, v) => does.lamps(r, v) }, // the lamps in the office, the Music Room and the den: off, low or bright, one figure for each
    cheer: { of: (r) => r.cheer?.on, to: (r, v) => does.cheer(v) },
  };
  const state = (r) => Object.fromEntries(Object.entries(THINGS).map(([k, t]) => [k, t.of(r)]).filter(([, v]) => v !== undefined)), differs = (a, b) => Object.keys(a).filter((k) => k in b && a[k] !== b[k]);
  // Every change has a count and the number of who made it. The higher count is the newer one, and of two the same, the lower number has it, so that everybody ends up with the same one whatever order they hear them in
  const before = (a, b) => a.n < b.n || (a.n === b.n && a.by > b.by), stamp = (m, p) => ({ n: Number.isInteger(m.n) ? m.n : 0, by: Number.isInteger(m.by) ? m.by : p.no });
  let since = performance.now(), was = '', agreed = null, want = null, until = 0, next = 0, at = { n: 0, by: 0 }; const with_ = new Set(); // with_: who is in one place with you. agreed: what you all have. want: what is still to be done here. at: which change that is, counted afresh in every room
  const tell = (s) => { agreed = s; at = { n: at.n + 1, by: friends.no }; friends.send({ type: 'room', place: room().name, n: at.n, ...s }); }, greet = (to) => { agreed ||= state(room()); friends.send({ type: 'room', place: room().name, n: at.n, by: at.by, first: true, ...state(room()), ...want }, to); };
  // The door between the bar and the office is the same for all of you even while you are on either side of it, or anywhere else, so it has news of its own. When you meet, it is the way the host has it.
  let doors = { n: 0, by: 0 }; const ajar = (on, to) => friends.send({ type: 'ajar', on, n: doors.n }, to);
  function look() { // who is here, and what they should know
    const r = room(), now = performance.now(); if (r.name !== was) { if (!same(r.name, was)) { since = now; with_.clear(); agreed = want = null; at = { n: 0, by: friends.no }; } was = r.name; }
    const here = friends.all.filter((p) => p.last && same(p.last.p, r.name)).map((p) => p.no); for (const n of with_) if (!here.includes(n)) with_.delete(n); if (!here.length) { agreed = want = null; at = { n: 0, by: friends.no }; return; }
    for (const n of here) if (!with_.has(n)) { with_.add(n); if (!moving(r.name) && (agreed || now - since > 150)) greet(n); }
    if (!agreed && !moving(r.name) && now - since > FIRST) greet(here); // whoever was here first says how it is. If nobody was, everybody does, and the lowest number's counts
  }
  return {
    ajar(on) { doors = { n: doors.n + 1, by: friends.no }; ajar(on); }, heardAjar(m, p) { const s = stamp(m, p); if (typeof m.on !== 'boolean' || !before(doors, s)) return; doors = s; does.ajar(m.on); },
    met(p) { if (!friends.no) ajar(does.isAjar(), p.no); else if (!p.no) doors = { n: -1, by: 0 }; }, // somebody has come in
    get us() { return with_.size > 0; }, get wanting() { return want; }, state: () => state(room()),
    heard(m, p) { // how the room is for one of the others, or a change they have made to it
      const r = room(); if (typeof m.place !== 'string' || !same(m.place, r.name)) return; look(); const now = stamp(m, p); if (agreed && !before(at, now)) return; at = now;
      const s = {}; for (const [key, t] of Object.entries(THINGS)) if (key in m && (t.ok ? t.ok(m[key], r) : typeof m[key] === 'boolean')) s[key] = m[key]; agreed = s; want = s; until = performance.now() + PATIENCE; next = 0;
    },
    tick() {
      look(); const r = room(), now = performance.now(); if (!with_.size || !agreed || moving(r.name)) return;
      if (want) {
        const left = differs(state(r), want).filter((k) => !THINGS[k].stays || want[k]); if (!left.length) want = null; else if (now > until) { want = null; agreed = { ...agreed, ...state(r) }; return; } else { if (now > next && free()) { next = now + AGAIN; THINGS[left[0]].to(r, want[left[0]]); } return; }
      }
      const s = state(r); if (free() && (differs(s, agreed).length)) tell(s);
    },
  };
}
