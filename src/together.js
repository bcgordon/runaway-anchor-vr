import { HIDDEN } from './worlds/bubble.js';

// The rooms, for two. You see and hear each other whenever you are in the same place, and that place is then the same for both of you: its lighting, its doors, how the bar is set out, which bottle is open.
// Whoever was there first has it the way it is. After that, what one of you changes, changes for the other. Music is shared too, in src/duet.js, films, in src/matinee.js, and what you pick up, in src/round.js. What one of you plays in the den the other can watch, in src/onlooker.js. Your Mac goes on the bar's big screen for others only if you press Share there, in src/meeting.js. What is on your other screens stays your own, and none of it is sent.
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
  let us = false, began = 0, since = performance.now(), was = '', agreed = null, want = null, until = 0, next = 0, n = 0; // us: whether the two of you are in one place. agreed: what you both have. want: what is still to be done here. n: counts the changes, so that of two at once only one wins
  const tell = (s, first) => { agreed = s; friends.send({ type: 'room', place: room().name, n: ++n, ...(first && { first }), ...s }); };
  // The door between the bar and the office is the same for both of you even while you are on either side of it, or anywhere else, so it has news of its own. When you meet, it is the way the host has it.
  let doors = 0, told = false; const ajar = (on, n) => friends.send({ type: 'ajar', on, n });
  return {
    ajar(on) { ajar(on, ++doors); }, heardAjar(m) { if (typeof m.on !== 'boolean' || !Number.isInteger(m.n) || m.n < doors || (m.n === doors && friends.role === 'host')) return; doors = m.n; does.ajar(m.on); },
    get us() { return us; }, get wanting() { return want; }, state: () => state(room()),
    heard(m) { // the friend's room, or a change they have made to it
      const r = room(); if (!us && friends.last && same(friends.last.p, r.name)) { us = true; began = performance.now(); } if (typeof m.place !== 'string' || !same(m.place, r.name)) return;
      const k = Number.isInteger(m.n) ? m.n : 0, host = friends.role === 'host'; if (m.first ? agreed && host : k < n || (k === n && host)) return; n = Math.max(n, k); // two changes at the same moment: the host's counts
      const s = {}; for (const [key, t] of Object.entries(THINGS)) if (key in m && (t.ok ? t.ok(m[key], r) : typeof m[key] === 'boolean')) s[key] = m[key]; agreed = s; want = s; until = performance.now() + PATIENCE; next = 0;
    },
    tick() {
      const near = friends.status === 'here'; if (near !== told) { told = near; if (near && friends.role === 'host') ajar(does.isAjar(), ++doors); }
      const r = room(), now = performance.now(); if (r.name !== was) { if (!same(r.name, was)) { since = now; us = false; agreed = want = null; } was = r.name; }
      const here = friends.status === 'here' && !!friends.last && same(friends.last.p, r.name); if (!here) { us = false; agreed = want = null; return; } if (!us) { us = true; began = now; agreed = want = null; }
      if (moving(r.name)) return; if (!agreed) { if (began - since > 150 || now - began > FIRST) tell(state(r), true); return; } // whoever was here first says how it is. If nobody was, both do, and the host's counts
      if (want) {
        const left = differs(state(r), want).filter((k) => !THINGS[k].stays || want[k]); if (!left.length) want = null; else if (now > until) { want = null; agreed = { ...agreed, ...state(r) }; return; } else { if (now > next && free()) { next = now + AGAIN; THINGS[left[0]].to(r, want[left[0]]); } return; }
      }
      const s = state(r); if (free() && (differs(s, agreed).length)) tell(s);
    },
  };
}
