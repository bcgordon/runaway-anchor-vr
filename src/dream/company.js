import * as THREE from 'three';
import { meet, PAIR } from '../meet.js'; import { LINE } from '../mates.js'; import { person } from '../friend.js'; import { voice } from '../voice.js'; import { looks, lookCard } from '../picker.js'; import { CREW } from '../looks.js'; import { POSES } from '../signs.js'; import { bell } from '../sounds.js';
import { stand, card, doorstep, list, ISLAND } from '../stand.js'; import { duet } from '../duet.js'; import { matinee } from '../matinee.js'; import { parcels } from '../parcel.js'; import { kin } from '../kin.js'; import { heap } from '../cheer.js'; import { DOORS, PLAIN } from './doorways.js'; import { SEATS } from './spots.js';

// Friends in the dream house, up to four of them. It is the island app's way of having somebody over (src/meet.js), with the same names, looks and remembered friends, but on a line of its own: a code from here only works here.
// You see and hear each other whenever you are in the same place, and through a magic door that stands open. The house is the same for all of you: its doors, its lamps, morning or night, the hot tub. So is the music, and a film or a show that one of you puts on.
// Nothing about the Mac on the office desk is in here, and none of it is sent: a friend who sits down there has their own.
const V = (...a) => new THREE.Vector3(...a), BOARD = { p: [3.78, 1.79, 4.076], w: .6, h: .45 }, PAGE = [.94, .705], NEAR = 2.3, ROOM = .55, PATIENCE = 700, JUST = 4000, SIDES = Array.from({ length: 16 }, (_, i) => (i % 2 ? -1 : 1) * (.7 + (i >> 1) * Math.PI / 8)); // SIDES: the ways to look for a spot beside somebody, from in front of them to behind. Everybody begins with another one, because all of you may be on your way there at the same moment. BOARD: the screen by the front door, over the light switches. PAGE: the same on the board that goes with you. NEAR: how close to a door a friend keeps it open. ROOM: how close is too close to stand
const WHERE = { home: 'in the house', jungle: 'at the jungle pool', spring: 'at the spring', falls: 'behind the waterfall', brook: 'by the willow brook', canal: 'in the canal town', attic: 'on the porch above the clouds' };
const TEXTS = { ...ISLAND,
  where: (p) => WHERE[p] || 'somewhere else', moving: () => false, site: () => `${location.host}${location.pathname}`.replace(/^www\./, ''), door: () => 'Let them in? They come to where you are.', app: 'in the dream house', card: 'on the screen by the front door',
  come: 'They can come from a laptop or from a headset. They start where you are, and can go through all the doors.', press: 'press I have a code here', together: 'You see and hear each other in the same place, and through an open magic door. Music and films that one of you puts on are for everybody.',
  invited: 'You’re invited to the dream house', guest: 'You start beside your friend. Your browser will ask to use your microphone, so you can all talk.', host: 'They start where you are, and can go through all the doors. Your browser will ask to use your microphone.',
};
const VISIT = { pair: { ...PAIR, salt: 'the dream house' }, bells: { ...LINE, salt: 'the dream house friends' }, can: ['music', 'film', 'song', 'mates', 'crowd'], app: 'the dream house' };

// ---- the screen by the front door: a flat oak frame, with a small ship's bell that swings when somebody rings
function frame(home) {
  const { p, w, h } = BOARD, g = new THREE.Group(), swing = new THREE.Group(), wood = heap(), brass = heap(), at = (x, y, z, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z), OAK = 0x5b3d26, BRASS = 0x9c7a3c; g.name = 'friends'; g.position.set(...p); g.rotation.y = Math.PI; home.solid.add(g);
  for (const s of [-1, 1]) { wood.add(new THREE.BoxGeometry(w + .05, .026, .026), OAK, at(0, s * (h / 2 + .011), -.008)); wood.add(new THREE.BoxGeometry(.026, h, .026), OAK, at(s * (w / 2 + .011), 0, -.008)); }
  const X = w / 2 + .09, Y = .13; wood.add(new THREE.CylinderGeometry(.006, .006, .1, 8), BRASS, at(X - .035, Y + .008, .012, Math.PI / 2)); swing.position.set(X, Y, .012); g.add(swing);
  brass.add(new THREE.LatheGeometry([[0, -.009], [.012, -.011], [.022, -.022], [.027, -.045], [.032, -.066], [.043, -.079], [.041, -.079], [.027, -.06], [0, -.022]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 22), BRASS); brass.add(new THREE.SphereGeometry(.008, 8, 6), 0x3a322c, at(0, -.081, 0));
  const lit = [[wood, g], [brass, swing]].map(([q, to]) => { const m = new THREE.Mesh(q.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); to.add(m); return m.material; }); return { g, swing, lit, high: 0, tip: 0, w, h };
}

const DIM = new THREE.Color(.74, .68, .6), P = V(), Q = new THREE.Quaternion(), S = V(), A = V(), B = V(), round = (v) => Math.round(v * 1e3) / 1e3, TURN = new THREE.Quaternion(), WHITE = new THREE.Color(1, 1, 1);
const seven = (o, ...more) => { o.updateWorldMatrix(true, false); o.matrixWorld.decompose(P, Q, S); return [...P.toArray(), ...Q.toArray(), ...more].map(round); };

// app: what this needs from src/dream/main.js
export function company(app) {
  const { renderer, scene, camera, rig, doors, places, say, sound, light, mine, hands, blink } = app, folk = new Map(), called = (p) => p?.name || 'Your friend'; // folk: everybody who is here, by number: { p, body, voice, look, seen: where they are if you can see them, at: the last place they were in, role, lips }
  let podium = null, page = null, join = false; const yours = looks(renderer, { changed() { friends.relook(); } });

  // ---- what they look like, and how they are drawn along with the place they are in
  let tailor = Promise.resolve(); const clothe = (f, look) => { f.look = look; return tailor = tailor.then(async () => { const gone = () => folk.get(f.p.no) !== f || f.look !== look; if (gone()) return; const body = await person(look); if (gone()) { body.dispose(); return; } f.body?.dispose(); f.body = body; f.role = ''; sort(body.group); body.group.visible = false; scene.add(body.group); await new Promise((ok) => { setTimeout(ok, 30); }); }).catch((e) => console.warn(e)); };
  function sort(group) { const soft = []; group.traverse((o) => { if (o.isMesh && o.material.transparent) soft.push(o); }); for (const m of soft) { const g = new THREE.Group(); g.userData.soft = true; m.parent.add(g); g.add(m); } } // their shadow is drawn with the water and the mist, and everything else before it (order, in src/dream/doors.js)
  function dress(f, role) { // somebody seen through a door only shows inside the doorway
    if (f.role === role) return; f.role = role; const thru = role === 'thru'; f.body.group.traverse((o) => { if (o.isGroup) o.renderOrder = o.userData.soft ? (thru ? 1 : 4) : thru ? 2 : 0; else if (o.material) Object.assign(o.material, { stencilWrite: thru, stencilFunc: thru ? THREE.EqualStencilFunc : THREE.AlwaysStencilFunc, stencilRef: 1 }); });
  }
  function across(l) { // where they are, measured from here, if the door between you is open
    const k = doors.live; if (!k || k.to !== l.p) return null; TURN.setFromRotationMatrix(k.M); const by = (a) => a && [...A.fromArray(a).applyMatrix4(k.M).toArray(), ...Q.fromArray(a, 3).premultiply(TURN).toArray(), ...a.slice(7)]; return { ...l, h: by(l.h), r: by(l.r), l: by(l.l), f: l.f + k.M.elements[13], b: null, c: null };
  }

  // ---- where everybody is
  const toneAt = ({ p, h }) => (p === 'home' ? (h[1] < -.5 && light.mood === 'morning' ? DIM : light.tone) : p === 'falls' ? DIM : WHITE); // no window reaches the den
  const here = () => app.here?.name, spotOf = (p) => (p?.last && Object.hasOwn(places, p.last.p) ? p.last : null), withMe = (p) => spotOf(p)?.p === here(), others = (name, but) => friends.all.filter((p) => p !== but && spotOf(p)?.p === name).map((p) => p.last);
  const ajar = (a, b) => (a === 'home' || b === 'home') && !!doors.leaves[a === 'home' ? b : a]?.want; // whether there is an open magic door from one place to another
  function whereIAm() { // what a friend needs to draw you, in the measures of the place you are in
    const h = seven(camera), o = { p: here(), h, f: round(app.seat ? app.seat.floor : app.fly.on ? app.ground(app.here, h[0], h[2], h[1] - 1.3) ?? h[1] - 1.6 : rig.position.y) }; if (renderer.xr.isPresenting) for (const q of hands) { const side = { right: 'r', left: 'l' }[q.src?.handedness]; if (side && q.c.visible) o[side] = seven(q.fist, Math.max(0, POSES.indexOf(q.how))); } return o;
  }
  const taken = (s, name) => others(name).some(({ h }) => h[1] - s.y > .1 && h[1] - s.y < 1.3 && Math.hypot(h[0] - s.x, h[2] - s.z) < .38);
  function freeSeat(s, name = here()) { // the seat you asked for, or a free one beside it
    if (!taken(s, name)) return s; const far = (q) => Math.hypot(q.x - s.x, q.z - s.z); return SEATS[name].filter((q) => Math.abs(q.y - s.y) < .3 && far(q) < 1.7 && !taken(q, name)).sort((a, b) => far(a) - far(b))[0] || null;
  }
  const open = (p, a, b) => { for (let i = 1, n = Math.ceil(A.copy(b).sub(a).length() / .12); i < n; i++) { B.lerpVectors(a, b, i / n); if (p.full(B.x, B.y, B.z)) return false; } return true; }; // nothing solid between the two
  function beside(name, [x, , z], y, { face = 0, from = .85, but = null } = {}) { // the nearest bit of floor beside somebody that nobody else stands on, a little in front of them if that is free
    const p = places[name], them = others(name, but); for (const r of [from, from + .3, from + .7, from + 1.2, from + 1.8, from + 2.6]) for (let i = 0; i < 16; i++) { const t = face + SIDES[(i + 2 * friends.no) % 16], X = x - Math.sin(t) * r, Z = z - Math.cos(t) * r; if (!p.stands(X, Z, y)) continue; const f = p.floor(X, Z, y); if (f === null || Math.abs(f - y) > .6 || them.some(({ h }) => Math.hypot(h[0] - X, h[2] - Z) < .7) || !open(p, V(x, y + 1.3, z), V(X, f + 1.3, Z))) continue; return [X, Z, f]; } return null;
  }
  const crowded = (x, z, y, name) => others(name).some(({ h, f }) => Math.hypot(h[0] - x, h[2] - z) < ROOM && Math.abs(f - y) < 1), clear = (x, z, y, name = here()) => (crowded(x, z, y, name) && beside(name, [x, 0, z], y, { from: .8 })) || [x, z, y]; // two people can't stand on one spot
  function joinThem(no) { // to a friend. Without a number, to the first who is somewhere else
    const p = no === undefined ? friends.all.find((q) => spotOf(q) && !withMe(q)) : friends.who(no); if (app.busy || !spotOf(p)) return false; const { p: name, h, f } = p.last; A.set(0, 0, -1).applyQuaternion(Q.fromArray(h, 3)); const face = Math.atan2(-A.x, -A.z), to = beside(name, h, f, { face, but: p }); if (!to) { say('There is no room beside them just now.'); return true; }
    blink(() => { app.arrive(places[name]); app.goTo(...to, Math.atan2(to[0] - h[0], to[1] - h[2])); }); return true;
  }

  // ---- the house, for all of you. Each thing there is to agree on has a count and the number of who changed it last. The higher count is the newer one, and of two the same, the lowest number has it, so that everybody ends up with the same house whatever order they hear it in
  const YES = (v) => typeof v === 'boolean', THINGS = { mood: (v) => v === 'morning' || v === 'night', magic: (v) => v === '' || (Object.hasOwn(DOORS, v) && !!places[v]), ...Object.fromEntries(Object.keys(PLAIN).map((k) => [k, YES])), ...Object.fromEntries(light.wires.map((w) => [`lamp ${w}`, YES])) }; // magic: which of the magic doors stands open, as only one can
  const now = () => ({ mood: light.mood, magic: Object.keys(DOORS).find((k) => doors.leaves[k].want) || '', ...Object.fromEntries(Object.keys(PLAIN).map((k) => [k, !!doors.leaves[k].want])), ...Object.fromEntries(light.wires.map((w) => [`lamp ${w}`, light.on[w]])) });
  let agreed = null; const wanted = new Set(); // agreed: { [thing]: { v, n, by } }, while anybody is here. wanted: what is still to be done here
  const fresh = () => { agreed = Object.fromEntries(Object.entries(now()).map(([k, v]) => [k, { v, n: 0, by: friends.no }])); wanted.clear(); }, tell = (keys, to) => friends.send({ type: 'room', house: Object.fromEntries(keys.map((k) => [k, [agreed[k].v, agreed[k].n, agreed[k].by]])) }, to);
  function heard({ house }) {
    if (!house || typeof house !== 'object') return; if (!agreed) fresh(); for (const [k, fits] of Object.entries(THINGS)) { const m = Object.hasOwn(house, k) && house[k]; if (!Array.isArray(m) || !fits(m[0]) || !Number.isInteger(m[1]) || !Number.isInteger(m[2])) continue; const [v, n, by] = m, a = agreed[k]; if (n < a.n || (n === a.n && by >= a.by)) continue; agreed[k] = { v, n, by }; wanted.add(k); }
  }
  function settle() { // makes the house the way they have it
    const is = now(), left = [...wanted].filter((k) => agreed[k].v !== is[k]); if (!left.length) { wanted.clear(); return; }
    for (const k of left) if (k in PLAIN) doors.swing(k, agreed[k].v); else if (k === 'magic') { if (agreed.magic.v) doors.swing(agreed.magic.v, true); else doors.swing(is.magic, false); }
    if (left.some((k) => k === 'mood' || k.startsWith('lamp '))) { const all = () => { light.agree(agreed.mood.v, Object.fromEntries(light.wires.map((w) => [w, agreed[`lamp ${w}`].v]))); app.moodSet(); wanted.clear(); }; if (agreed.mood.v !== is.mood) { say(agreed.mood.v === 'night' ? 'It is night now.' : 'It is morning now.'); blink(all); } else all(); } else wanted.clear();
  }
  function share() { // every frame
    if (!friends.all.length) { agreed = null; wanted.clear(); return; } if (!agreed) fresh(); if (app.busy) return; if (wanted.size) { settle(); return; }
    const mine = []; for (const [k, v] of Object.entries(now())) if (agreed[k].v !== v) { agreed[k] = { v, n: agreed[k].n + 1, by: friends.no }; mine.push(k); } if (mine.length) tell(mine);
  }
  const by = (l) => friends.all.some((p) => { const s = spotOf(p); if (!s || (s.p !== 'home' && s.p !== l.k)) return false; A.fromArray(s.h); if (s.p !== 'home') A.applyMatrix4(l.H); return A.sub(l.center).length() < NEAR; }); // whether a friend is at that door, on either side of it. It isn't shut in their face

  // ---- meeting
  const friends = meet({ ...VISIT, own: () => yours.look, look: (no) => (no ? CREW.filter((l) => l !== 'captain')[(no - 1) % (CREW.length - 1)] : 'captain'), dressed(p) { const f = folk.get(p.no); if (f) clothe(f, p.look); }, inHeadset: () => renderer.xr.isPresenting, pose: whereIAm, within: (a, b) => a === b || ajar(a, b),
    told(m, p) { if (m.type === 'room') heard(m); else if (m.type === 'drop') parcel.of(p.no).dropped(m.id); else if (m.type === 'plex') akin.heard(m, p); else if (['film', 'cue', 'piece'].includes(m.type)) film.heard(m, p); else if (['tune', 'turn', 'sleeve', 'roll', 'song'].includes(m.type)) music.heard(m, p); },
    line: (p, track, receiver) => music.line(p, track, receiver), sight() {}, ring(k) { bell(); podium?.toll(); say(`${k.name || 'Your friend'} is at the door.`); }, changed() { podium?.draw(); page?.draw(); }, met() { if (friends.role === 'guest') join = true; },
    async joined(p) { const f = { p, body: null, voice: null, look: '', seen: null, at: '', role: '', lips: V() }; folk.set(p.no, f); if (friends.no) { if (!p.no) fresh(); } else { if (!agreed) fresh(); tell(Object.keys(agreed), p.no); } await clothe(f, p.look); if (folk.get(p.no) === f) say(`${called(p)} is here.`); }, // the house is the way the host has it
    speaks(p, track, receiver) { const f = folk.get(p.no); if (!f) return; f.voice?.close(); f.voice = voice(track, receiver); },
    left(p) { const f = folk.get(p.no); folk.delete(p.no); parcel.left(p); akin.left(p); music.left(p); film.left(p); if (!f) return; f.voice?.close(); f.body?.dispose(); signpost(); if (folk.size) say(`${called(p)} has gone.`); } });
  const parcel = parcels(friends), akin = kin({ friends }), music = duet({ friends, music: sound.music, say, parcel, kin: akin }), film = matinee({ friends, parcel, kin: akin, wall: sound.wall, near: (p) => here() === 'home' && withMe(p), say }); // there is a big screen on every floor of the house and out by the pool, and the same film is on all of them

  // ---- where you have them over from: by the front door, on the board that goes with you, on a small card when somebody rings, and on the page
  const on = { near: withMe, joinThem, texts: TEXTS }, still = matchMedia('(prefers-reduced-motion: reduce)'); let lit = [];
  podium = stand(places.home, friends, yours, { ...on, still: () => still.matches, fit(home) { const f = frame(home); lit = f.lit; return f; } });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(...PAGE), new THREE.MeshBasicMaterial({ map: podium.mesh.material.map, transparent: true, depthTest: false, depthWrite: false })); Object.assign(sheet.userData, podium.mesh.userData, { size: PAGE, floats: true }); sheet.name = 'friends'; sheet.renderOrder = 60; sheet.position.y = (PAGE[1] - .6392) / 2; sheet.visible = false;
  const porch = new THREE.Group(), step = { hits: [] }; porch.renderOrder = 9; scene.add(porch); const knock = doorstep(friends, porch, TEXTS); Object.assign(knock.mesh.material, { transparent: true, depthTest: false, depthWrite: false }); knock.mesh.userData.floats = true; knock.mesh.renderOrder = 80;
  const letters = (p) => [...(p.name || '•')][0].toUpperCase(); function signpost() { for (const b of document.querySelectorAll('#places button')) { const all = [...folk.values()].filter((f) => f.at === b.dataset.to).map((f) => f.p); if (all.length) b.dataset.friend = all.map(letters).join(''); else delete b.dataset.friend; b.title = all.length ? `${list(all.map(called))} ${all.length > 1 ? 'are' : 'is'} here` : ''; } } // the letters of your friends, on the page's buttons for the places they are in
  function atDoor() { lookCard(yours, document.getElementById('look')); page = card(friends, { ...on, goToIsland() {} }); document.getElementById('meet-open').hidden = !window.RTCPeerConnection; friends.attend(); if (page.wanted) page.open(true); }

  const ears = { p: V(), ahead: V(), up: V() }, was = V(); let since = 0, landed = 0;
  function tick(dt) { // every frame, once the doors have moved
    podium.tick(dt); podium.g.visible = here() === 'home'; for (const m of lit) m.color.copy(light.tone); podium.mesh.material.color.setScalar(light.mood === 'night' ? .8 : 1); const vr = renderer.xr.isPresenting; camera.getWorldPosition(ears.p); knock.tick(step, camera, vr && !app.busy && !sound.friendly && !(here() === 'home' && ears.p.distanceTo(podium.g.position) < 2));
    share(); parcel.tick(); akin.tick(); music.tick(); film.tick(); let news = false;
    for (const f of folk.values()) { const l = spotOf(f.p), own = l?.p === here(), at = l?.p || ''; f.seen = !l ? null : own ? l : across(l); f.own = own; const k = `${at}|${own}`; if (k !== f.key) { f.key = k; f.at = at; news = true; } } if (news) { signpost(); podium.draw(); page?.draw(); }
    friends.tick(dt, (p) => !!folk.get(p.no)?.seen); mine.wear(folk.size ? friends.look : yours.look || 'reader')?.catch?.((e) => console.warn(e));
    if (join && !app.busy) { if (friends.status !== 'here') join = false; else if (spotOf(friends.who(0)) && joinThem(0)) join = false; }
    if (was.distanceTo(ears.p) > .6) landed = performance.now(); was.copy(ears.p); const clash = ({ x, z }, far) => friends.all.some((p) => p.no < friends.no && withMe(p) && Math.hypot(p.last.h[0] - x, p.last.h[2] - z) < far && Math.abs(p.last.h[1] - ears.p.y) < .8);
    if (!app.busy && (app.seat ? clash(app.seat, .3) : !app.fly.on && performance.now() - landed < JUST && clash(ears.p, .35))) { since += dt * 1000; if (since > PATIENCE) { since = 0; const s = app.seat && freeSeat(app.seat); if (s && s !== app.seat) blink(() => app.sit(s)); else { const { x, y, z, floor = rig.position.y } = app.seat || ears.p, to = beside(here(), [x, y, z], floor, { from: .7 }); if (to) blink(() => app.goTo(...to)); } } } else since = 0; // two sat down on one seat, or came to one spot, at the same moment: the lowest number stays
    if (!folk.size) return; camera.getWorldDirection(ears.ahead); ears.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(Q));
    for (const f of folk.values()) {
      const { body, p, seen } = f; if (body) { body.group.visible = !!seen; if (seen) { dress(f, f.own ? 'own' : 'thru'); body.follow(seen, dt, { tone: toneAt(p.last), loud: seen.m ? 0 : f.voice?.loud || 0, asleep: friends.quietFor(p) > 2500 }); } body.head.getWorldPosition(f.lips); }
      f.voice?.place(f.lips, ears, vr, !!seen);
    }
  }
  const boards = () => [...step.hits, ...(here() === 'home' && doors.rooms.has('main') ? [podium.mesh] : [])];
  return { friends, folk, tick, by, joinThem, freeSeat, clear, boards, atDoor, page: sheet, podium, knock, yours, music, film, parcel, akin, withMe, share: () => agreed, ask: (what) => music.ask(what), cue: (what) => film.ask(what), along: () => film.along(), get any() { return friends.all.length > 0; } };
}
