import * as THREE from 'three';
import '@fontsource/diplomata-sc/latin-400.css'; import '@fontsource/special-elite/latin-400.css';
import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-400-italic.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-700-italic.css'; import '@fontsource/lato/latin-900.css'; import '@fontsource/lato/latin-ext-900.css';
import './style.css';
import sealUrl from './seal.png?inline'; import oymUrl from './oym.png?inline'; // inlined, so the page can paint with it wherever it is hosted
import { buildPlace, openLights, fetchLights, unpacked } from './place.js'; import { NEXT, SAID } from './lamps.js'; import { PLACES } from './places/index.js';
import { BAR, SPOT } from './room.js'; import { DRINKS, rounds } from './round.js'; import { parcels } from './parcel.js'; import { kin } from './kin.js'; import { onlooker } from './onlooker.js';
import { card as makeCard } from './paint.js';
import { makeDrink } from './drink.js'; import { trapdoor, LIFT } from './trapdoor.js'; import { television } from './den.js'; import { cabinet } from './arcade.js'; import { textLamp } from './textlamp.js'; import { cdPlayer } from './cd.js'; import { roll } from './roll.js'; import { fridge } from './fridge.js'; import { rain } from './rainlamp.js';
import { wall as makeWall } from './wall.js'; import { remote as makeRemote } from './remote.js';
import { music as makeMusic } from './music.js';
import { records as makeRecords } from './records.js';
import { PLAYER } from './layout.js';
import { MENU } from './menu.js';
import { carry } from './carry.js';
import { deck as makeDeck } from './deck.js'; import { pianoKeys, pianola } from './pianola.js';
import { computer as makeComputer } from './computer.js'; import { meeting } from './meeting.js';
import { desk as makeDesk } from './desk.js'; import { tableMac } from './tablemac.js';
import { otter, openOtters } from './otters.js';
import { through, allOfIt } from './portal.js'; import { officeDoor, isPair } from './ajar.js';
import { press, bell, door, tune, rush, wind, dip, shore, clink, wakeSound } from './sounds.js';
import { meet, MOST } from './meet.js'; import { together, moving, same } from './together.js'; import { duet as makeDuet } from './duet.js'; import { matinee as makeMatinee } from './matinee.js';
import { stand as makeStand, card as makeMeetCard, doorstep, list } from './stand.js';
import { person } from './friend.js'; import { CREW } from './looks.js'; import { looks, lookCard } from './picker.js';
import { voice } from './voice.js';
import { myHands } from './hands.js'; import { signs, isFist, POSES } from './signs.js';
import { cheer, remember } from './cheer.js';
import { pastimes } from './pastimes.js'; import { PACE } from './zip.js'; import { whirr } from './funsounds.js';
import { bins } from './bins.js'; import { bottles, shelved } from './bottles.js'; import { framed } from './framed.js'; import { hatch } from './hatch.js';
import { clocks } from './clocks.js'; import { chart as makeChart, initial } from './chart.js';
import { thanks } from './thanks.js';
import { ways } from './ways.js';
import { cover as makeCover } from './cover.js';
import { rearrange } from './rearrange.js';
import { LAID, best } from './lie.js';
import { flight, feel, RAISED } from './fly.js';
import { hiddenRoom, HIDDEN } from './worlds/bubble.js';
import posterUrl from './poster.webp?inline'; import bartenderUrl from './bartender.webp?inline';
import { canvas, texture } from './paint.js';
import { porch as makePorch } from './porch.js'; import { split, byDistance, FAR } from './lean.js'; import { speedometer } from './speed.js'; import { freshShelf, shelfNews } from './shelf.js'; import { sheets } from './spines.js';

const $ = (id) => document.getElementById(id);
const say = (t) => { $('status').textContent = t; };

const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true }); renderer.localClippingEnabled = true; // both for the office door: src/ajar.js
 renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); $('view').append(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1c110b);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .05, 180), rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const EYE = 1.62, SEATED = .77; // eye height standing, and from the top of a seat to the eyes of whoever is sitting on it
let eye = EYE, seat = null, sunk = 0, fresh = false, yaw = 0, pitch = -.03;

let images, room = null, bar, card, served = null, held = null, sheet = null, close = null, wall = null, music = null, records = null, deck = null, computer = null, hidden = null, tele = null, cab = null, cds = null, piano = null, table = null, texts = null; // cab: the arcade machine in the den. texts: the lantern in the den that lights up when a text comes. table: the Mac at the captain's table in the bar. piano: the one that plays by itself, in the Music Room. tele, cds: the television and the CD stereo in the den. hidden: the room behind the office clock, and what it turns into. room: the place you are in. served: the drink last ordered. sheet: the little menu being read, if any. close: the otter being looked at, on a screen
const places = {}, ray = new THREE.Raycaster();
const solid = () => new THREE.MeshBasicMaterial({ visible: false });

const mark = new THREE.Mesh(new THREE.RingGeometry(.17, .22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: .9 })); mark.visible = false; scene.add(mark);
const glowRow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: .32, depthWrite: false })); glowRow.visible = false;
const dark = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x07161d, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); dark.renderOrder = 99; dark.visible = false; camera.add(dark);

const realDesk = makeDesk({ camera, scene }); let mixed = false, keysAt = null; // the window onto your real desk. mixed: this headset can show the real room. keysAt: the chair in the bar it was asked for in, if it was there

// ---- where you can stand
const R = .2;
// y: how high up you mean, where one floor is over another, as on the island. Left out, it is about where your feet are now
export function canStand(x, z, p = room, y) { return p.ground(x, z, y) !== null && !p.solids.some(([a, b, c, d]) => x > a - R && x < c + R && z > b - R && z < d + R); }
function nearest(x, z, y) { // the closest free bit of floor, for getting up out of a seat
  for (let r = .1; r < 1.6; r += .1) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (canStand(...p, room, y)) return p; } return null;
}
const head = new THREE.Vector3(), dir = new THREE.Vector3();
function onFeet([x, z, face], down) { eye = EYE; goTo(x, z, face); pitch = down; if (camera.getWorldPosition(head).y < EYE - .2) lift(EYE); } // to a spot where you need to be standing. If you are really sitting down, you are stood up
function jump({ x, y, z }) { if (room === places.rec && cab && Math.hypot(x - cab.spot[0], z - cab.spot[1]) < .26) { onFeet(cab.spot, -.42); return; } eye = EYE; const [a, b] = clear(x, z, y); goTo(a, b, undefined, room.ground(a, b, y) ?? y); } // to a spot you pointed at or threw to
// Everywhere behind the bar you are on your feet, so that you never look at it from below. If you are really sitting down you are lifted, and when you come out from behind it you are at your own height again.
const TALL = EYE - .2, tending = (x, z, more = 0) => room === bar && !seat && !fly.on && Math.abs(x + .4) < 4.2 + more && z < BAR.z1 + more; // TALL: with your eyes really this high, you are standing already. The way in from the office, past the right end, is not behind the bar
const behind = () => { camera.getWorldPosition(head); return tending(head.x, head.z); };
let off = 0; const raise = (x, z, real, more) => (tending(x, z, more) && real > .25 && real < TALL ? EYE - real : 0); // by how much, for somebody whose eyes are really `real` high
function upright(dt) { // every frame, for when you walk in or out, sit down for real or get up: put right behind a blink
  if (seat || fly.on || busy || riding || room !== bar) { off = 0; return; } camera.getWorldPosition(head); const { x, z, y } = head, foot = room.ground(x, z) ?? 0, up = rig.position.y - foot, lifted = Math.abs(up) > .01, inside = tending(x, z, lifted ? .15 : 0), to = raise(x, z, y - rig.position.y, lifted ? .15 : 0);
  off = (inside && y > .25 && (lifted ? Math.abs(y - EYE) > .28 : to > 0)) || (!inside && lifted) ? off + dt : 0; if (off < .6) return; off = 0; blink(() => { rig.position.y = foot + to; rig.updateMatrixWorld(true); });
}
function goTo(x, z, face, foot = room.ground(x, z) ?? 0) { // puts your head over x,z, wherever you are in your real room
  seat = null; fly.stop(); if (room.def.feet) room.def.feet.y = foot;
  if (renderer.xr.isPresenting) {
    if (face !== undefined) turn(face - headYaw());
    camera.getWorldPosition(head); rig.position.x += x - head.x; rig.position.z += z - head.z; rig.position.y = foot + raise(x, z, head.y - rig.position.y); rig.updateMatrixWorld(true);
  } else { rig.position.set(x, foot, z); if (face !== undefined) yaw = face; }
}
// Sitting down. In a headset you may really be sitting, or standing, or on a low sofa, so the seat comes to you: your eyes end up where they would be if you sat on this one.
function sit(s) {
  const foot = s.foot || 0; eye = s.y + SEATED - foot; goTo(s.x + Math.sin(s.face) * .06, s.z + Math.cos(s.face) * .06, s.face, foot); pitch = s.look ?? -.12; seat = s; sunk = 0; lift(s.y + SEATED);
}
// Out in the open sea there is no floor. You are put with your eyes at y, whatever height they really are, and you are swimming from the start (src/fly.js).
function float(x, y, z, face) { goTo(x, z, face, y - EYE); lift(y); fly.begin(); }
function lift(y) { if (renderer.xr.isPresenting) { camera.getWorldPosition(head); rig.position.y += y - head.y; rig.updateMatrixWorld(true); } } // brings your eyes to this height
// Lying on a couch or a bed (src/lie.js): your head goes down at one end, whether you are really lying down or not. If you are, you lie along the couch; if not, you look towards the room.
function lie(L, end) {
  const foot = L.foot || 0, feet = renderer.xr.isPresenting ? lying() : null; eye = L.y + LAID - foot; if (feet !== null) turn(end.feet - feet); goTo(end.x, end.z, feet === null ? end.look : undefined, foot); pitch = .06; sunk = 0; lift(L.y + LAID);
  seat = { x: end.x, z: end.z, y: L.y, up: LAID, face: end.look, lie: L, end, set: room.stools.find((s) => s.lie === L)?.set };
}
function sitUp() { const { lie: L, x, z } = seat, s = room.stools.filter((q) => q.lie === L).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; sit(s.bed ? onBed(s, { x, z }) : s); } // on a bed, right where you lay
function lying() { camera.updateWorldMatrix(true, false); const e = camera.matrixWorld.elements; return e[5] < .6 && e[9] < .5 ? Math.atan2(e[4], e[6]) : null; } // if your head is really down, on its back or its side: which way your feet point. Looking down at your knees doesn't count
// A bed is one big seat: you sit wherever you pointed, turned towards the window, more so the nearer you are to the pillows.
function onBed(s, p) { const { x: w, z: [a, b] } = s.bed, x = THREE.MathUtils.clamp(p.x, -w, w), k = THREE.MathUtils.clamp(-x / s.x, -1, 1); return { ...s, on: s, x, z: THREE.MathUtils.clamp(p.z, a, b), face: -s.face * k, look: -.05 + (s.look + .05) * Math.abs(k) }; }
function overBed(p) { return room.stools.find((s) => s.bed && Math.abs(p.x) < s.bed.edge[0] && p.z > s.bed.edge[1] && p.z < s.bed.edge[2]); }
function stay(dt) { // if you then sit down for real, or get up and walk off, put you right again behind a blink. On a couch, really lying down lies you down, and really sitting up sits you up
  if (!seat || busy) return; camera.getWorldPosition(head); const up = head.y - seat.y - (seat.up ?? SEATED), low = up < -.3, rose = !!seat.end && up > .35, off = Math.hypot(head.x - seat.x, head.z - seat.z) > .85; sunk = low || rose || off ? sunk + dt : 0; if (sunk < .9) return;
  const s = seat, x = head.x, z = head.z, feet = s.lie ? lying() : null; sunk = 0; busy = true; fade(1, 120).then(() => { if (rose) sitUp(); else if (s.end && (low || feet !== null)) lie(s.lie, s.end); else if (low && feet !== null) lie(s.lie, best(s.lie, x, z, feet)); else if (off) { const b = overBed({ x, z }), p = canStand(x, z) ? [x, z] : nearest(x, z); if (b) sit(onBed(b, { x, z })); else if (p) goTo(...p); else sit(s); } else { const a = headYaw(); sit(s); turn(a - headYaw()); } return fade(0, 160); }).then(() => { busy = false; });
}
function headYaw() { camera.getWorldDirection(dir); return Math.atan2(-dir.x, -dir.z); }
function turn(a) { camera.getWorldPosition(head); const v = rig.position.clone().sub(head).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); rig.position.set(head.x + v.x, rig.position.y, head.z + v.z); rig.rotation.y += a; rig.updateMatrixWorld(true); }
function glide(fx, fz, dist) { // fx: right, fz: forward
  if (!fx && !fz) return; eye = EYE; seat = null; const a = renderer.xr.isPresenting ? headYaw() : yaw, s = Math.sin(a), c = Math.cos(a), dx = (fx * c - fz * s) * dist, dz = (-fx * s - fz * c) * dist; camera.getWorldPosition(head); if (!canStand(head.x, head.z) && !between.threshold(head.x, head.z)) { const p = nearest(head.x, head.z); if (p) goTo(...p); return; }
  const level = rig.position.y, ok = (x, z) => (canStand(x, z) || between.threshold(x, z)) && (!room.def.feet || Math.abs(room.ground(x, z) - level) < .5); // you can't walk up or down more than a big step
  if (ok(head.x + dx, head.z)) rig.position.x += dx, head.x += dx; if (ok(head.x, head.z + dz)) rig.position.z += dz, head.z += dz; rig.position.y = room.ground(head.x, head.z) ?? rig.position.y; if (room.def.feet) room.def.feet.y = rig.position.y;
}


// ---- pointing
function find(rc) {
  const all = rc.intersectObjects(room.hits, false).filter((q) => !['tray', 'pane'].includes(q.object.userData.kind) || (realDesk.open && q.object.visible)); let h = all[0]; const next = findNext(rc, h); if (next) return next; if (!h) return null;
  if (seat && h.object.userData.kind === 'wall' && h.distance < .6) h = all.find((q) => q.object.userData.kind !== 'wall' || q.distance >= .6) || h; // pointing out over the arms of the chair you are in
  if (h.object.userData.kind === 'wall') h = all.find((q) => ['stool', 'dial', 'cheer', 'lie', 'piano', 'cart'].includes(q.object.userData.kind) && q.distance - h.distance < .5) || h; // a couch is solid, but you can still point at its seats, at a dial on a curved wall, and at the games in the den's bookcase
  if (h.object.userData.kind === 'stool') h = all.find((q) => q.object.userData.kind === 'lie' && q.distance - h.distance < .45) || h; // the pillow or the arm just past a seat
  if (['stool', 'lie'].includes(h.object.userData.kind)) h = all.find((q) => q.object.userData.kind === 'lamp' && !q.object.userData.wire && q.distance - h.distance < .7) || h; // pointing up past the pillows, at the lamp over them
  if (h.object.userData.kind === 'secret') h = all.find((q) => q.object.userData.leaf) || h; // the open door, seen through its doorway
  const u = h.object.userData, out = { kind: u.kind, h, u };
  if (u.kind === 'menu' || u.kind === 'panel') { const t = 1 - h.uv.y; out.row = u.rows.find((r) => t >= r.top && t <= r.bottom && h.uv.x >= (r.left || 0) && h.uv.x <= (r.right || 1)); if (!out.row) out.kind = null; }
  if (u.kind === 'floor' && !canStand(h.point.x, h.point.z, room, h.point.y)) out.kind = 'blocked';
  if (u.stool?.bed) out.u = { ...u, stool: onBed(u.stool, h.point) };
  if (busy) out.kind = null;
  return out;
}
// Pointing through the open office door: at the floor or a seat in the next room, and you go there. At anything else in it, and you go just inside.
const farOff = new THREE.Vector3();
function findNext(rc, h) {
  const q = between.next, { origin: o, direction: d } = rc.ray, t = q && between.between(o, farOff.copy(o).addScaledVector(d, 12)); if (t === null || !q || busy || (h && h.distance < t * 12)) return null;
  const all = rc.intersectObjects(q.hits, false).filter((s) => s.distance > t * 12 - .06 && !['tray', 'pane'].includes(s.object.userData.kind)), s = all[0]; if (s?.object.userData.kind === 'swing') return { kind: 'swing', h: s, u: s.object.userData }; const seat = all.find((x) => x.object.userData.kind === 'stool' && !x.object.userData.stool.bed && x.distance - s.distance < .5), p = seat ? null : s?.point.clone().sub(q.group.position);
  if (seat) return { kind: 'stool', h: seat, u: seat.object.userData, over: q }; if (s?.object.userData.kind === 'floor') return { kind: 'floor', h: s, u: s.object.userData, over: q }; /* next to a table you land beside it: see jump */ return { kind: 'floor', h: { point: between.step(), distance: s?.distance ?? t * 12 }, u: {}, over: q };
}
function goOver({ kind, h, u, over: q }) { const p = h.point.clone().sub(q.group.position); between.cross(); if (kind === 'stool') takeSeat(u.stool); else jump(p); } // what you pointed at is in the next room
function show(list) { // highlight whatever is being pointed at
  mark.visible = glowRow.visible = false; chart.point(list.find((f) => f?.kind === 'chart')?.u); if (room === bar || room.roll?.down) wall?.point(list); if (room === places.pit) records?.point(list.find((f) => f?.kind === 'record')?.u.spot); if (room === places.rec) tele?.rack.point(list.filter((f) => f?.kind === 'cart').map((f) => f.h.object));
  for (const f of list) {
    if (f?.kind === 'floor') { mark.visible = true; mark.position.copy(f.h.point).y = (f.over ? 0 : room.ground(f.h.point.x, f.h.point.z, f.h.point.y)) + .03; }
    if (f?.kind === 'stand') { mark.visible = true; mark.position.copy(f.h.object.position).y += .03; }
    if (f?.kind === 'hole') { mark.visible = true; mark.position.copy(f.h.point).y += .03; }
    if (f?.kind === 'stool') { mark.visible = true; mark.position.set(f.u.stool.x, f.u.stool.y + (f.u.stool.bed ? .06 : .02), f.u.stool.z); if (f.over) mark.position.add(f.over.group.position); }
    if (f?.kind === 'lie') { const { mid: [x, z] } = f.u.end; mark.visible = true; mark.position.set(x, f.u.lie.y + .06, z); }
    if (f?.kind === 'card') { const [w, h] = f.u.size; f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = true; glowRow.scale.set(w, h, 1); glowRow.position.set(0, 0, .002); }
    if (f?.kind === 'tray' && f.u.how) { const [w, h] = f.u.size; f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = true; glowRow.scale.set(w, h, 1); glowRow.position.set(0, 0, .002); }
    if (f?.kind === 'lift') f.u.button.glow = 1;
    if (f?.kind === 'bottle') hidden.point(f.h.object);
    if (f?.kind === 'cheer') { f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = true; glowRow.scale.set(.22, .11, 1); glowRow.position.set(0, 0, .002); }
    if (f?.kind === 'dial') { mark.visible = true; mark.position.copy(f.h.point).y += .01; }
    if ((f?.kind === 'menu' || f?.kind === 'panel') && !f.row.plain) { const [w, h] = f.u.size, { top, bottom, left = .04, right = .96 } = f.row; f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = f.h.object.material.depthTest; glowRow.scale.set(w * (right - left), (bottom - top) * h, 1); glowRow.position.set(((left + right) / 2 - .5) * w, (.5 - (top + bottom) / 2) * h, f.h.object === sheet ? .0006 : .004); }
    if (f?.kind === 'sheet') { const [w, h] = f.u.size; f.h.object.add(glowRow); glowRow.visible = true; glowRow.material.depthTest = true; glowRow.scale.set(w, h, 1); glowRow.position.set(0, 0, .002); }
  }
}
export function act(f, hand) {
  wakeSound(); if (f?.kind !== 'panel') music?.deaf(); if (riding) { riding.skip = true; return; } if (busy) return; if (f?.kind === 'chart') { chart.press(f.u); return; } if (close) { putAway(); return; }
  if (sheet && !held && f?.h.object !== sheet) { putBack(); return; } if (!f) return;
  if (f.over) { goOver(f); return; }
  if (f.kind === 'swing') between.press();
  if (f.kind === 'sheet') pickUp(f.h.object, hand);
  if (f.kind === 'door') openDoor(f.u.door, f.h.object);
  if (f.kind === 'panel') f.row.go();
  if (f.kind === 'flip') f.u.crate.flip(f.u.d);
  if (f.kind === 'record' && records.take(f.u.spot, hand)) held = hand;
  if (f.kind === 'post') { const [x, , z] = PLAYER.p; onFeet([x, z - .56, Math.PI], -.42); say('Behind the bar. Pick some music, or something to watch. The lights are here too.'); } // on your feet, so that you can see over the bar and on to the screen
  if (f.kind === 'stand') { onFeet(cab.spot, -.42); say('In front of the arcade machine. Press it to play Last Call.'); }
  if (f.kind === 'dial') light(room.moodAt(f.h.uv));
  if (f.kind === 'cover') room.cover.press();
  if (f.kind === 'tv') tele.press();
  if (f.kind === 'timeboard') tele.board.press();
  if (f.kind === 'cart') tele.pick(f.u.game);
  if (f.kind === 'stopwatch') tele.stopwatch[f.u.what === 'zero' ? 'zero' : 'press']();
  if (f.kind === 'arcade') cab.press();
  if (f.kind === 'roll') room.roll.press();
  if (f.kind === 'fridge') room.fridge.press();
  if (f.kind === 'piano') { if (f.u.book) piano?.show('book'); else piano?.press(); }
  if (f.kind === 'trap') { if (f.u.what === 'way') travel(room.def.trap.to); else if (room.trap.open === 1) shutTrap(room); else useTrap(room); }
  if (f.kind === 'lever' && ![...jobs].some((j) => j.dial)) room.setting.press();
  if (f.kind === 'cheer') holiday(!room.cheer.on);
  if (f.kind === 'bin') clearAway();
  if (f.kind === 'lamp') { if (f.u.press) f.u.press(); else if (f.u.wire) pressLamp(room, f.u.wire); else reading(room); }
  if (f.kind === 'menu') { const front = inFront(), at = f.u.drink, reading = f.h.object === sheet && !held; if (reading) putBack(); serve(f.row.drink, front === SPOT && at ? new THREE.Vector3(...at) : front, f.u.ry); if (reading) lookAtDrink(); }
  if (f.kind === 'floor') jump(f.h.point);
  if (f.kind === 'stool' && takeSeat(f.u.stool)) { if (seat.lie) say(seat.bed ? 'Press the pillows to lie down.' : 'Press a pillow or an arm of the couch to lie down.'); }
  if (f.kind === 'lie') { if (seat?.end === f.u.end) sitUp(); else if (shared(f.u.lie)) say('There is somebody there.'); else { lie(f.u.lie, f.u.end); say(`Lying down. Press the same end again, or ${room.stools.some((s) => s.bed) ? 'anywhere on the bed' : 'any seat'}, to sit up.`); } }
  if (f.kind === 'card') putCard(false);
  if (f.kind === 'desk') records.show();
  if (f.kind === 'anchor') room.hatch.pull();
  if (f.kind === 'hole') downHole();
  if (f.kind === 'ladder') { const [x, z, a, y] = f.u.to; blink(() => { eye = EYE; goTo(x, z, a, y); }); }
  if (f.kind === 'lift') pushButton(f.u.button);
  if (f.kind === 'secret') { if (f.u.leaf) shutSecret(room); else useSecret(room); }
  if (f.kind === 'gate') useGate(room);
  if (f.kind === 'bottle') pour(f.u.space);
  if (f.kind === 'take') { const t = f.u.thing; if (hand) things.take(t, hand); else if (t.click) t.click(); else if (t.kind === 'drink') lookAt(t.g.position, .1); else { close = t; things.take(t, camera); const d = .5; t.g.position.set(0, -t.tall / 2 + .02, -d); say(`${t.shelf ? t.g.name : 'One of the otters'}. Click anywhere to put it back.`); } }
}
function putAway() { const t = close; close = null; things.drop(camera, true); return t; }
// A little menu: in a headset it stays in your hand while you hold the trigger. On a screen it comes up close until you click away.
function pickUp(m, hand) {
  if (sheet) putBack(); sheet = m; m.userData.kind = 'menu';
  if (hand) { held = hand; hand.add(m); m.position.set(0, .1, -.13); m.rotation.set(-.55, 0, 0); m.scale.setScalar(1.35); return; }
  const h = m.userData.size[1], w = m.userData.size[0], free = 1 - $('bar').offsetHeight / innerHeight, tall = 2 * Math.tan(camera.fov * Math.PI / 360), d = Math.max(h / (tall * free * .94), w / (tall * camera.aspect * .94)); camera.add(m); m.position.set(0, tall * d * (1 - free) / 2, -d); m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.renderOrder = 50; m.material.depthTest = false; m.material.transparent = true; m.material.color.setScalar(1); say('The menu. Click a drink to order it, or click beside the menu to put it down.');
}
function putBack() { const m = sheet, { p, q } = m.userData.home; sheet = null; m.userData.kind = 'sheet'; m.removeFromParent(); bar.group.add(m); m.position.copy(p); m.quaternion.copy(q); m.scale.setScalar(1); m.renderOrder = 0; m.material.depthTest = true; m.material.transparent = false; m.material.color.setScalar(m.userData.lit ?? .86); glowRow.visible = false; }
function lookAt(p, up = 0) { camera.getWorldPosition(head); yaw = Math.atan2(head.x - p.x, head.z - p.z); pitch = Math.max(-1.1, Math.atan2(p.y + up - head.y, Math.hypot(p.x - head.x, p.z - head.z))); }
function lookAtDrink() { const p = served.g.position; if (p.distanceTo(SPOT) > .02) { lookAt(p, .22); return; } goTo(SPOT.x - .02, -1.28, 0); eye = 1.5; pitch = -.2; }
const mine = myHands(), things = carry({ here: () => room, inHand: mine.take, palm: mine.palm, floorNear: (p) => { camera.getWorldPosition(head); const q = canStand(p.x, p.z) ? [p.x, p.z] : nearest(p.x, p.z) || [head.x, head.z]; return { x: q[0], y: room.ground(...q) ?? 0, z: q[1] }; }, binned: () => clink(), told: (t, how) => circle.told(t, how, +(hands.find((h) => things.of(h.c) === t)?.src?.handedness === 'left')), returned: (t) => { if (t.place === room) clink(.25); } });
// Pressing a trash can clears away the cups you have left about in this room. What you are holding stays in your hand.
function clearAway() {
  const left = things.things.filter((t) => t.kind === 'drink' && (t.ordered || t.moved) && !t.bin && t.place === room && !things.held(t)); for (const t of left) { if (t === served) putCard(false); things.remove(t); }
  const out = things.things.filter((t) => t.shelf && t.out && !t.homing && !t.loose && t.place === room && !things.held(t)); for (const t of out) things.goHome(t); if (out.length && !left.length) { clink(); say(out[0].stays ? 'Everything is back in its place.' : out.length === 1 ? 'The bottle is back on its shelf.' : 'The bottles are back on their shelves.'); return; }
  if (left.length) clink(); else press(); say(left.length ? `Cleared away ${left.length === 1 ? 'your cup' : `${left.length} cups`}.` : 'The trash can. Hold a cup over it and let go, or press it to clear away what you have left about.');
}
const KEEP = 6; // drinks you have carried off and left about. Past this, the oldest is cleared away
// At the bar a drink is poured in front of whoever ordered it: at the nearest free bit of bar, on either side of it. From further away it waits on its mat in the middle.
function inFront() {
  camera.getWorldPosition(head); const { x, z } = head, back = z < BAR.z0; if (room !== bar || Math.abs(x) > BAR.x + .4 || z > BAR.z1 + 1.5 || z < BAR.z0 - .95) return SPOT; const y = BAR.top, at = new THREE.Vector3(), Z = back ? -2.34 : -1.93;
  const flat = (a, b) => [[0, 0], [.07, 0], [-.07, 0], [0, .07], [0, -.07]].every(([i, j]) => { const s = things.surface(bar, at.set(a + i, y + .1, b + j), .04); return s && Math.abs(s.y - y) < .012 && Math.abs(s.x - at.x) + Math.abs(s.z - at.z) < .01; }), clear = (a, b) => bar.sheets.every((m) => m === sheet || Math.hypot(m.position.x - a, m.position.z - b) > .16) && things.things.every((t) => t === served && !t.moved || t.place !== bar || t.g.parent !== bar.group || !t.out || Math.hypot(t.g.position.x - a, t.g.position.z - b) > t.r + .09);
  for (const d of [0, .12, -.12, .24, -.24, .36, -.36, .5, -.5, .65, -.65]) { const a = Math.max(-BAR.x + .15, Math.min(BAR.x - .15, x + d)); if (clear(a, Z) && flat(a, Z)) return new THREE.Vector3(a, SPOT.y - .008, Z); } return SPOT;
}
function serve(d, at = SPOT, face = 0) { // face: which way the person ordering is from the table
  for (const t of [...things.things]) if (t.ordered && (t === served && !t.moved || (t.place === bar && t.g.parent === bar.group && t.g.position.distanceTo(at) < .13))) things.remove(t);
  const left = things.things.filter((t) => t.ordered && !things.held(t)); if (left.length >= KEEP) things.remove(left[0]);
  served = things.add(makeDrink(d, bar.env), { place: bar, at: at.toArray(), grow: true, r: .042, tall: .15 }); served.ordered = true; served.drink = DRINKS.indexOf(d); circle.told(served, 'set');
  const on = Math.abs(at.y - SPOT.y) < .05, over = on && (at.z < -2.2 ? -1 : 1), side = at.x * over > 2.2 ? -1 : 1; card.mesh.rotation.y = over < 0 ? Math.PI : 0; // on the bar, the card stands beside the drink, and faces whoever is on this side of it
  if (on) card.mesh.position.set(at.x + .56 * side * over, 1.36, at === SPOT ? -2.3 : over < 0 ? -2.0 : -2.3); else card.mesh.position.set(at.x - Math.sin(face) * .2, at.y + .33, at.z - Math.cos(face) * .2); card.mesh.scale.setScalar(on ? 1 : .55);
  roomForKeys(); card.draw(d); putCard(true); say(`${d.name}. ${d.with}. ${d.notes}`);
}
// The window onto your keyboard has just opened in the captain's table, or a drink has been served there: whatever stands in it moves beside it.
function roomForKeys() {
  const s = table?.seat; if (!s || !realDesk.open) return; const on = things.things.filter((t) => t.place === bar && t.g.parent === bar.group && Math.abs((t.to ?? t.g.position.y) - .75) < .03), at = new THREE.Vector3();
  for (const t of on.filter((q) => realDesk.covers(q.g.position, q.r))) for (const [x, z] of [.52, -.52, .64, -.64].flatMap((a) => [0, -.12, .12].map((b) => [a, b]))) {
    realDesk.tray.localToWorld(at.set(x, 0, z)).setY(.76); const spot = things.surface(bar, at, t.r); if (!spot || Math.abs(spot.y - .75) > .012 || Math.hypot(spot.x - at.x, spot.z - at.z) > .01 || on.some((o) => o !== t && Math.hypot(o.g.position.x - at.x, o.g.position.z - at.z) < o.r + t.r + .02)) continue; things.move(t, at.setY(spot.y)); break;
  }
}
function putCard(on) { if (!card) return; card.mesh.visible = on; const i = bar.hits.indexOf(card.mesh); if (on && i < 0) bar.hits.push(card.mesh); if (!on && i >= 0) bar.hits.splice(i, 1); } // the card with the drink's story. Press it to put it away; it also goes when you put the drink down
function putDown(leaving = false) { // the little menu or the record in your hand
  held = null; if (sheet) { putBack(); return; } if (records?.carrying) records.letGo(leaving === true);
}
function letDrop(hand, leaving = false) { const t = things.drop(hand, leaving); if (t && t === served) putCard(false); }

// ---- going from place to place
let busy = false, riding = null; const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), smooth = (t) => t * t * (3 - 2 * t);
const jobs = new Set(), over = (ms, f, ride = false) => new Promise((ok) => { jobs.add({ t: 0, ms, f, ok, ride }); }); // runs f(0..1) over some time, inside the frame loop
const fade = (to, ms = 380) => { const from = dark.material.opacity; dark.visible = true; return over(calm.matches ? 60 : ms, (t) => { dark.material.opacity = from + (to - from) * t; if (t === 1 && !to) dark.visible = false; }); };
function openDoor(d) { travel(d.to, d.at); }
// The way down in the ground (src/hatch.js): the anchor that opens it, and going down it.
const HOLE_R = 3.2, byHatch = (p) => { const q = room.hatch?.open && room.def.hatch.p; return !!q && Math.hypot(p[0] - q[0], p[2] - q[2]) < HOLE_R && Math.abs(p[1] - q[1] - 1.3) < 2; };
function downHole() { press(); board(room.def.lift.down, 'slide', byHatch); }
function fitHatch(p) {
  const post = ways(p, ['slide', ''].map((how) => () => { press(); board(p.def.lift.down, how, byHatch); }), p.def.hatch.sign), swap = (on) => { post.g.visible = on; const i = p.hits.indexOf(post.board); if (on && i < 0) p.hits.push(post.board); if (!on && i >= 0) p.hits.splice(i, 1); }, [x, , z] = p.def.hatch.p; swap(false);
  p.hatch = hatch(p, { over, say, still: () => calm.matches, async settled() { while ([...jobs].some((j) => j.dial)) await wait(30); },
    async clearOff() { if (room !== p || seat || fly.on || busy) return; camera.getWorldPosition(head); if (Math.hypot(head.x - x, head.z - z) < 1.6 || Math.hypot(head.x - x - 1.9, head.z - z) < 1.3) await blink(() => { eye = EYE; const [a, b, face] = p.spots.hatch; goTo(...clear(a, b), face); }); }, // you are standing on it, or where the anchor will fall
    follow() { if (room !== p || seat || fly.on) return; camera.getWorldPosition(head); if (Math.hypot(head.x - x, head.z - z) < 3.2) { rig.position.y = p.ground(head.x, head.z) ?? rig.position.y; p.def.feet.y = rig.position.y; } } });
  p.hatch.opened = () => { swap(true); p.hits.push(p.hatch.hole); if (room === p) { mark.visible = false; } };
}
const FALL_IN = 12, FIRE_IN = 6; let fallAt = null; // from how far off you hear the waterfall and the fire
function hearIsland() { if (room !== places.island || busy) { shore(room === places.island ? { sea: .4, fall: 0, fire: 0 } : null); return; } camera.getWorldPosition(head); const { fire, fall } = room.def, near = (p, far) => Math.max(0, 1 - Math.hypot(head.x - p[0], head.y - p[1], head.z - p[2]) / far) ** 2; fallAt ||= fall(1).toArray(); shore({ sea: THREE.MathUtils.clamp(1.1 - head.y / 24, .25, 1), fall: near(fallAt, FALL_IN), fire: near(fire, FIRE_IN) }); }
// The elevator's two buttons. The one that goes somewhere is lit.
let arrows = null; const arrow = (up, lit) => { arrows ||= {}; return arrows[`${up}${lit}`] ||= (() => { const [c, g] = canvas(128, 128); g.fillStyle = lit ? '#ffe3a6' : '#8d8272'; g.fillRect(0, 0, 128, 128); g.translate(64, 64); if (!up) g.rotate(Math.PI); g.fillStyle = lit ? '#7a3410' : '#4a4238'; g.beginPath(); g.moveTo(0, -36); g.lineTo(36, 22); g.lineTo(-36, 22); g.fill(); return texture(c); })(); };
function liftButtons(p) {
  const { p: at, ry } = p.def.lift, g = new THREE.Group(); g.position.set(...at); g.rotation.y = ry; p.group.add(g); p.buttons = {};
  for (const way of ['up', 'down']) { const go = p.def.lift[way], b = new THREE.Group(); b.position.set(0, way === 'up' ? .072 : -.072, 0); g.add(b); b.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .042, .02, 30, 1, true).rotateX(Math.PI / 2).translate(0, 0, .008), new THREE.MeshBasicMaterial({ color: 0x9a7430 }))); const face = new THREE.Mesh(new THREE.CircleGeometry(.04, 30).translate(0, 0, .018), new THREE.MeshBasicMaterial({ map: arrow(way === 'up', !!go) })); b.add(face);
    const button = p.buttons[way] = { way, go, b, face, glow: 0, light(on) { face.material.map = arrow(way === 'up', on); } }, m = new THREE.Mesh(new THREE.BoxGeometry(.15, .14, .07), solid()); m.position.set(0, b.position.y, .02); m.userData = { kind: 'lift', button }; g.add(m); p.hits.push(m); }
}
function pushButton(q) { press(); over(260, (t) => { q.b.position.z = -.013 * Math.sin(Math.min(1, t) * Math.PI); }); if (!q.go) { say(q.way === 'up' ? 'This is as high as it goes.' : 'This is as low as it goes.'); return; } wait(160).then(() => board(q.go, 'lift')); }
const LEAD = 1300, inLift = (p) => { const [x, z] = room.spots.lift || []; return Math.hypot(p[0] - x, p[2] - z) < 1.15 && Math.abs(p[1] - (room.def.lift?.p[1] ?? p[1])) < 2; }; // LEAD: on the slide, how long each waits after the one before, so that you go one after the other
function board(go, how, near = inLift) { // whoever is in the elevator with you, or round the hatch, comes along
  const them = busy ? [] : nearby().filter((p) => near(p.last.h)).map((p) => p.no).sort((a, b) => a - b); if (them.length) friends.send({ type: 'ride', from: room.name, to: go.to, at: go.at, how, with: them }, them); travel(go.to, go.at, how, them.length ? { i: 0, n: them.length + 1 } : {});
}
function boarded({ from, to, at, how, with: them }) { // a friend pressed the button
  const { up, down } = room.def.lift || {}, go = up || down, i = Array.isArray(them) ? them.indexOf(friends.no) : 0, n = Array.isArray(them) ? Math.min(MOST, them.length + 1) : 2; camera.getWorldPosition(head); if (busy || i < 0 || i > 3 || from !== room.name || go?.to !== to || go.at !== at || !['', 'lift', 'slide'].includes(how) || !(inLift(head.toArray()) || byHatch(head.toArray()))) return;
  wait(how === 'slide' ? LEAD * (i + 1) : 0).then(() => { if (room.name === from) travel(to, at, how, { i: i + 1, n }); });
}
// The hidden doors, such as the porthole in the bar's back wall, and the left speaker in the listening room. Open, you see the nook itself through them, standing where it really is.
// p.secret: { open: 0..1, goal: whether it is open or about to be, at: which turn of events this is, so an old one stops when a new one starts }
function secretDoor(p) {
  const { way, wheel } = p.def.secret, s = p.secret = { open: 0, goal: 0, at: 0, moving: false, left: 0 }, box = (geo, x, y, z, ry, size) => { const m = new THREE.Mesh(geo, solid()); m.position.set(x, y, z); m.rotation.y = ry; m.userData = { kind: 'secret', size }; p.group.add(m); return m; }, { flap, wheel: ring } = p.pieces;
  s.way = box(new THREE.BoxGeometry(...way.size), ...way.p, way.ry, new THREE.Vector3(...way.size)); s.knob = wheel ? box(new THREE.CylinderGeometry(wheel.r, wheel.r, .1, 24).rotateX(Math.PI / 2), ...p.def.parts.wheel.p, 0) : box(new THREE.BoxGeometry(...way.size), ...way.p, way.ry); p.hits.push(s.knob);
  if (p.def.secret.seal) { const { p: at, size } = p.def.secret.seal; s.seal = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: 0x140a06 })); s.seal.position.set(...at); p.group.add(s.seal); } // so that no daylight shows round a door that is shut
  if (p.def.secret.flap.leaf) { // the open door itself: press it and it shuts. In the bar it hangs from its left edge, in the Book Well from its right
    const { open, hinge, leaf: [w, h] } = p.def.secret.flap, [x, z] = hinge || [p.def.parts.flap.p[0], p.def.parts.flap.p[2]], to = hinge ? -w / 2 : w / 2, size = new THREE.Vector3(w, h, .16); if (hinge) s.knob.userData.size = s.way.userData.size;
    s.leaf = box(new THREE.BoxGeometry(...size), x + Math.cos(open) * to, h / 2, z - Math.sin(open) * to, open, size); s.leaf.userData.leaf = true;
  }
  if (ring) { p.group.updateMatrixWorld(true); flap.attach(ring); flap.attach(p.group.getObjectByName('port')); }
}
// The Book Well's door is one you leave as you like (`ajar` on both sides of it): once open it stays open, wherever you go, until you press the open door, from either side. The others close behind you.
let ajar = false; // how that one was left
function hang(p, k) { const { flap: { open, hinge } } = p.def.secret; if (!hinge) { p.pieces.flap.rotation.y = open * k; return; } const [x, z] = hinge, a = open * k, g = p.pieces.shut; g.rotation.y = a; g.position.set(x - x * Math.cos(a) - z * Math.sin(a), 0, z + x * Math.sin(a) - z * Math.cos(a)); }
function setSecret(p, k) { // k: how far open
  const { secret: s, def } = p, q = places[def.secret.to], out = k > 0 && p === room; s.open = k; if (s.seal) s.seal.visible = !k; hang(p, k); const swap = (m, on) => { const i = p.hits.indexOf(m); if (on && i < 0) p.hits.push(m); if (!on && i >= 0) p.hits.splice(i, 1); }; swap(s.way, k === 1); swap(s.knob, k < 1); if (s.leaf) swap(s.leaf, k === 1); if (q && q !== room && !(def.secret.ajar && q.group.visible === out)) stand(q, out ? def.secret.peek : null);
}
function stand(q, peek) { q.group.position.set(...(peek ? peek.p : [0, 0, 0])); q.group.rotation.y = peek ? peek.ry : 0; q.away.value.copy(q.group.position); q.group.visible = q === room || !!peek; q.sea.visible = !peek; if (q.pieces.shut) q.pieces.shut.visible = !peek; if (peek && q.def.secret?.to === room.name) hang(q, 1); q.group.updateMatrixWorld(true); if (q.name === 'shell') hidden.peek(q); }
async function useSecret(p) {
  const { secret: s, def: { secret: d } } = p; if (s.moving) return; if (s.open === 1) { travel(d.to, d.at); return; } if (d.clock && !HIDDEN.every(hidden.ready)) { if (!lamps) { press(.3); say('The clock ticks. Try it again in a moment.'); return; } busy = true; await fade(1); await openHidden(); await fade(0); busy = false; }
  const mine = ++s.at, still = () => mine === s.at; s.moving = true; s.goal = 1; if (!places[d.to]) makePlace(d.to); const ring = p.pieces.wheel;
  if (ring) { door('turn', .5, d.wheel.ms / 1000); await over(calm.matches ? 60 : d.wheel.ms, (t) => { if (still()) ring.rotation.z = -Math.PI * 2 * d.wheel.turns * smooth(t); }); if (!still()) return; }
  if (d.clock) { // the hands go round to five
    hidden.door(p, true); const now = new Date(), h = now.getHours() % 12 + now.getMinutes() / 60, by = (17 - h) % 12 || 12; await over(calm.matches ? 60 : d.clock.ms, (t) => { if (still()) p.clocks.long(t === 1 ? 5 : h + by * smooth(t)); }); if (!still()) return;
  }
  say(d.found); door('open', .5, d.flap.ms / 1000); await over(calm.matches ? 60 : d.flap.ms, (t) => { if (still()) setSecret(p, smooth(t)); }); if (still()) { s.moving = false; s.left = 0; if (d.ajar) ajar = true; }
}
async function shutSecret(p) { const { secret: s, def: { secret: d } } = p, mine = ++s.at, from = s.open, still = () => mine === s.at; s.moving = true; s.goal = 0; if (d.ajar) ajar = false; door('shut', .5, d.flap.ms * .7 / 1000); await over(calm.matches ? 60 : d.flap.ms * .7, (t) => { if (still()) setSecret(p, from * (1 - smooth(t))); }); if (still()) { s.moving = false; if (p.pieces.wheel) p.pieces.wheel.rotation.z = 0; if (d.clock) { p.clocks.long(null); hidden.door(p, false); } } }
function secretAt(p, k) { p.secret.at++; p.secret.goal = k ? 1 : 0; p.secret.moving = false; p.secret.left = 0; setSecret(p, k); if (!k && p.pieces.wheel) p.pieces.wheel.rotation.z = 0; if (p.def.secret.clock) { p.clocks.long(k ? 5 : null); hidden.door(p, k > 0); } } // at once, while nobody is looking
// The trapdoor in the office (src/trapdoor.js). Press the turned-up corner of the rug and it opens; press the opening to climb down, or the door to shut it. Open, you look down into the den itself.
// p.trap: { open, goal, at, moving, left }, as for the hidden doors
function trapHits(p) { const t = p.trap = trapdoor(p), hit = (what, size, at) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), solid()); m.position.copy(at); m.userData = { kind: 'trap', what, size: new THREE.Vector3(...size) }; p.group.add(m); return m; }, { left, hole: [x0, z0, x1, z1], rug: [, z, , d] } = p.def.trap, A = z - d / 2; t.corner = hit('corner', [.44, .14, .4], new THREE.Vector3(left + .22, .07, A + .2)); t.way = hit('way', [x1 - x0, .06, z1 - z0], t.hole); t.shut = hit('shut', [x1 - x0, z1 - z0, .08], t.stands); p.hits.push(t.corner); }
function setTrap(p, k) { // k: how far open
  const t = p.trap, q = places[p.def.trap.to], out = k > LIFT && p === room, swap = (m, on) => { const i = p.hits.indexOf(m); if (on && i < 0) p.hits.push(m); if (!on && i >= 0) p.hits.splice(i, 1); }; t.set(k); swap(t.corner, k < 1); swap(t.way, k === 1); swap(t.shut, k === 1); if (q && q !== room) { stand(q, out ? p.def.trap.peek : null); q.pieces.rails.position.y = out ? -.34 * (1 - THREE.MathUtils.smoothstep(k, .7, 1)) : 0; }
}
async function useTrap(p) {
  const t = p.trap, d = p.def.trap; if (t.moving || t.open === 1) return; camera.getWorldPosition(head); if (t.in(head.x, head.z)) { say('Step off the corner of the rug first.'); return; } if (!places[d.to]) { if (!lamps) { press(.3); say('Something under there is stuck. Try it again in a moment.'); return; } busy = true; await fade(1); await wait(20); makePlace(d.to); await fade(0); busy = false; }
  const mine = ++t.at, still = () => mine === t.at; t.moving = true; t.goal = 1; say(d.found); wait(d.ms * LIFT).then(() => { if (still()) door('open', .5, d.ms * (1 - LIFT) / 1000); }); await over(calm.matches ? 60 : d.ms, (k) => { if (still()) setTrap(p, smooth(k)); }); if (still()) { t.moving = false; t.left = 0; }
}
async function shutTrap(p) { const t = p.trap, d = p.def.trap, mine = ++t.at, from = t.open, still = () => mine === t.at; t.moving = true; t.goal = 0; door('shut', .5, d.ms * .55 / 1000); await over(calm.matches ? 60 : d.ms * .8, (k) => { if (still()) setTrap(p, from * (1 - smooth(k))); }); if (still()) t.moving = false; }
function trapAt(p, k) { p.trap.at++; p.trap.goal = k; p.trap.moving = false; p.trap.left = 0; setTrap(p, k); } // at once, while nobody is looking
// The Music Room's double doors, which you open and shut by pressing them. They are drawn standing open, each turning about its own hinge.
// p.gate: { open: 0..1, at and moving: as for the hidden doors }
function doubleDoors(p) {
  const { w, z, h, open } = p.def.gate, g = p.gate = { open: 1, at: 0, moving: false, bar: [-w, z - .03, w, z + .03], wall: [-w, 0, z - .03, w, h, z + .03], back: [-1, 1].map((s) => [Math.min(s * (w - .02), s * (w + .2)), z - w, Math.max(s * (w - .02), s * (w + .2)), z]), leaf: [-1, 1].map((s) => [Math.min(s * (w - .08), s * (w + .04)), 0, z - w, Math.max(s * (w - .08), s * (w + .04)), h, z]) };
  for (const [name, a] of [['left', open], ['right', Math.PI - open]]) { const size = new THREE.Vector3(w - .012, h, .07), m = new THREE.Mesh(new THREE.BoxGeometry(...size), solid()); m.rotation.y = a; m.position.set(Math.cos(a) * w / 2, h / 2, -Math.sin(a) * w / 2); m.userData = { kind: 'gate', size }; p.pieces[name].add(m); p.hits.push(m); }
  p.solids.push(...g.back); setGate(p, 0);
}
function setGate(p, k) { // k: how far open. Shut, they are a wall to walk into; open, there is one leaf to step round, or fly round, on each side
  const g = p.gate, { open } = p.def.gate, swap = (list, q, on) => { const i = list.indexOf(q); if (on && i < 0) list.push(q); if (!on && i >= 0) list.splice(i, 1); }; g.open = k; p.pieces.left.rotation.y = -open * (1 - k); p.pieces.right.rotation.y = open * (1 - k); swap(p.solids, g.bar, k < .7); swap(p.blocks, g.wall, k < .7); for (const q of g.back) swap(p.solids, q, k >= .7); for (const q of g.leaf) swap(p.blocks, q, k >= .7);
}
async function useGate(p) {
  const g = p.gate, { w, z, ms } = p.def.gate, to = g.moving ? 1 - g.to : g.open ? 0 : 1; if (!to) { camera.getWorldPosition(head); if (Math.abs(head.x) < w + .1 && Math.abs(head.z - z) < .35) { say('Step out of the doorway first.'); return; } }
  const mine = ++g.at, from = g.open; g.moving = true; g.to = to; door(to ? 'open' : 'shut', .5, ms / 1000); if (to) say('The Music Room.'); await over(calm.matches ? 60 : ms, (t) => { if (g.at === mine) setGate(p, from + (to - from) * smooth(t)); }); if (g.at === mine) g.moving = false;
}
const LATE = ['rec', 'dive']; let lamps = false, far = null; const openHidden = async () => { for (const name of HIDDEN) if (!places[name]) { await wait(60); makePlace(name); } }; // LATE: what else is put together after everybody is in. lamps: its light has been fetched. far: resolves when it has been, or could not be. Putting the five together takes a few seconds, in which nothing moves, so in a headset it is only ever done in the dark
// The Mind Palace, the hidden room behind the clock. A bottle on the brass stage turns it into what is inside, and `room` with it (src/worlds/bubble.js).
const WHERE = { shell: 'The Mind Palace is empty again.', patio: 'The city patio.', lodge: 'The Mountain Retreat Patio.', garden: 'The rainy garden.', tower: 'The Bavarian castle.' };
async function pour(space) { // the bottle of the space you are in goes back; another opens
  const to = space === room.name ? 'shell' : space; if (busy || [...jobs].some((j) => j.dial)) return; if (!hidden.ready(to)) { tune('hint', .3); say('That one is still filling up. Try it again in a moment.'); return; }
  busy = true; camera.getWorldPosition(head); if (seat || fly.on || ![room, places.shell, places[to]].every((p) => canStand(head.x, head.z, p))) { await fade(1, 200); const [x, z, a] = room.spots.start; eye = EYE; goTo(x, z, a); await fade(0, 260); } // clear of anything that is about to go, or to be there
  say(to === 'shell' ? 'The bubble goes back into its bottle.' : 'The bottle goes on the brass stage, and a bubble grows out of it.');
  await hidden.go(to, (name, from) => { room = places[name]; things.follow(places[from], room); mark.visible = glowRow.visible = false; music?.move(name); outdoors(); }); busy = false; say(WHERE[to]);
}
const TIP = $('tip').textContent;
function outdoors() { // the view in the hidden room goes on for miles, and is worth drawing less sharply out at the edges
  const far = hidden?.has(room.name); camera.far = far ? 12000 : room.name === 'island' ? 900 : 180; // from over the water, the far side of the island's sky is a long way off
  camera.updateProjectionMatrix(); if (renderer.xr.isPresenting) renderer.xr.setFoveation(far ? 1 : .5); $('tip').textContent = room.name === 'rec' ? 'Click the TV to play. Arrow keys, X for A, Z for B, Enter for Start. Escape pauses.' : TIP;
}
let litAs = null; const cinema = { get on() { return bar?.moodNames[bar.mood] === 'Movie'; }, press() { light(cinema.on ? litAs ?? bar.moodNames.indexOf('Blue') : bar.moodNames.indexOf('Movie')); } }; // the button under the big screen in the bar (src/wall.js). litAs: the lighting before Movie
async function light(i) { // change the lighting, in places that have a dial for it. The light itself is fetched first, which takes a moment the first time
  const p = room, no = () => p !== room || (busy && (hidden?.has(p.name) || p.setting?.moving)) || p.hatch?.moving || i === p.mood || [...jobs].some((j) => j.dial); if (!p.setMood || no()) return;
  if (!p.hasLight(i)) { p.wanted = i; const ok = await p.fetchLight(i); if (p.wanted !== i || no()) return; if (!ok) { say('That light won’t come on just now. Try it again in a moment.'); return; } } if (p === bar && !cinema.on) litAs = p.mood; const blend = p.setMood(i), job = over(calm.matches ? 60 : 900, blend); things.relight(p); [...jobs].at(-1).dial = true; say(`Lights: ${p.moodNames[i]}.`); $('lights').textContent = `Lights: ${p.moodNames[i]}`; if (p === bar && !wall?.bare) wall?.redraw(); return job;
}
// While the bar's floor is being set out another way (src/rearrange.js), nothing else happens. If your seat goes, you find yourself in the nearest new one.
async function aroundYou(f) {
  busy = true; if (sheet) putDown(); putCard(false);
  await f(async (plan, change) => {
    camera.getWorldPosition(head); const x = head.x, z = head.z, up = !!seat?.set, away = up || (!seat && !room.setting.room(plan, x, z)); if (away) await fade(1, 200); change();
    if (up) sit(room.stools.filter((s) => s.set === plan).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]); else if (away) { eye = EYE; goTo(...(nearest(x, z) || room.spots.start)); }
    if (away) { await wait(20); await fade(0, 260); }
  }); busy = false;
}
// The lamp over the pillows in the Berth, on or off in any lighting. The light with it off was worked out ahead of time too, so nothing is lit here (`plans` in src/places/berth.js)
async function reading(p) { const to = p.plan === 'lamp' ? 'dark' : 'lamp', no = () => p.plan === to || [...jobs].some((j) => j.dial) || !p.hasLight(p.mood, to); if ([...jobs].some((j) => j.dial)) return; press(); if (!await p.fetchLight(p.mood, to)) { if (p === room) say('The lamp only clicks. Try it again in a moment.'); return; } if (no()) return; p.setPlan(to); p.lamp.on = p.plan === 'lamp'; things.relight(p); if (p === room) { mine.hide(); mark.visible = glowRow.visible = false; p.look?.(); } say(`Reading light ${p.lamp.on ? 'on' : 'off'}.`); }
// The other lamps you can press (src/lamps.js): low, bright, off, and round again
function pressLamp(p, wire) { const i = Object.keys(p.lamps.level).indexOf(wire), to = NEXT[p.lamps.level[wire]], code = [...p.lamps.code]; code[i] = to; if (setLamps(p, code.join(''))) say(`${p.def.lamps[wire].name}: ${SAID[to]}.`); }
function setLamps(p, code) { if (p.lamps.code === code || !p.hasLight() || [...jobs].some((j) => j.dial)) return false; press(); p.lamps.set(code); things.relight(p); for (const l of Object.values(lights)) l.left = 0; if (p === room) { mine.hide(); mark.visible = glowRow.visible = false; p.look?.(); } return true; }
// The holiday decorations, in the lobby, the bar and the listening room (src/cheer.js). One switch works them all, and they are gone once the holidays are over.
const decked = () => Object.values(places).filter((p) => p.cheer);
function holiday(on) { press(); remember(on); for (const p of decked()) { p.cheer.set(on); p.cheer.stale = true; } fresher(); say(`Holiday lights ${on ? 'on' : 'off'}.`); }
function holidayOver(now) { for (const p of decked()) if (p.cheer.check(now)) p.cheer.stale = true; fresher(); }
function fresher() { if (room?.cheer?.stale && room.look) { room.cheer.stale = false; mine.hide(); mark.visible = glowRow.visible = false; room.look(renderer, scene); } } // the polished things in the room reflect the change
function afloat(side, them) { // just over the hatch, looking out over the glass and the reef; or beside a friend, wherever they are swimming
  const [x, z, face, y] = room.spots.start, spot = new THREE.Vector3(x + side * .9, y, z); room.def.look(places, renderer, scene);
  if (them) { const h = new THREE.Vector3(...them.h), at = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(h.x + Math.sin(i * .785) * 1.4, h.y + .1, h.z + Math.cos(i * .785) * 1.4)).find((p) => fly.free(p)); if (at) { float(at.x, at.y, at.z, Math.atan2(at.x - h.x, at.z - h.z)); return; } } float(spot.x, spot.y, spot.z, face);
}
function arrive(name, at, { i = 0, n = 1, join } = {}) { // swap what is on show, while it is dark. i, n: which of how many people who came together you are. join: the friend you are going to
  const from = room; if (room) room.group.visible = false; room = places[name] || makePlace(name); chart.been(name); if (from?.secret) secretAt(from, 0); if (from?.trap) trapAt(from, 0); if (from === places.rec) { tele?.pause(); cab?.pause(); } if (room.pieces.shut || room.def.secret) stand(room, null); room.group.visible = true; scene.background.set({ ride: 0x124a5e, burrow: 0x140c07, dive: 0x1c8088 }[name] ?? 0x07161d); hidden?.enter(name); if (room.secret) secretAt(room, (room.def.secret.ajar ? ajar : at === room.def.secret.to) ? 1 : 0); if (room.trap) trapAt(room, at === room.def.trap.to ? 1 : 0); if (room.gate) { room.gate.at++; room.gate.moving = false; setGate(room, 0); } outdoors();
  let [x, z, face] = room.spots[at] || room.spots.start; const them = withMe(join); eye = EYE; if (room.def.feet) room.def.feet.y = them ? them.f : room.def.under(x, z, 99); if (moving(name)) { if (n === 2) x += i ? .27 : -.27; else if (n > 2) { const t = i / n * Math.PI * 2; x += Math.sin(t) * .5; z += Math.cos(t) * .5 - .12; } } else if (fly.swims) { /* see below */ } else if (them) { const [a, , b] = them.h, p = aside(a, b, [[a, b], ...spotsTaken()]); if (p) { [x, z] = p; face = Math.atan2(x - a, z - b); } } else if (i) { const all = [[x, z]]; for (let k = 0; k < i; k++) all.push(aside(x, z, all) || [x, z]); [x, z] = all[i]; } else [x, z] = clear(x, z); /* the third of them works out where the second stands, so nobody has to say */ things.moved(room); if (name !== 'bar') putCard(false); pitch = -.03; camera.position.y = renderer.xr.isPresenting ? camera.position.y : EYE; if (fly.swims) afloat(i - (n - 1) / 2, them); else goTo(x, z, face); mark.visible = glowRow.visible = false; mouse = null;
  music?.move(name); computer?.moved(name); texts?.moved(name); if (name !== 'bar') wall?.away(); if (name === 'bar' || name === 'rec') wall?.wear(room.roll?.screens);
  between.settle(); named(name);
}
function named(name) { // the buttons on the page
  holidayOver(); $('tunes').hidden = name !== 'pit'; $('game').hidden = name !== 'rec'; $('lights').hidden = !room.setMood; if (room.setMood) $('lights').textContent = `Lights: ${room.moodNames[room.mood]}`;
  document.querySelectorAll('#places button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.to === name));
}
// The door between the bar and the office (src/ajar.js). Going through it you arrive in the next room without a break, so this is `arrive` for somebody who sees everything: what you left goes on, and nothing starts afresh.
const between = officeDoor({ scene, places, here: () => room, head: (v) => camera.getWorldPosition(v), over, still: () => calm.matches, sound: door, say, blink: (f) => blink(f), goTo: (x, z) => { eye = EYE; goTo(x, z); }, told: (on) => shares.ajar(on), shut() { if (room !== bar) wall?.away(); }, // a film in the bar waits for you, once you can't see it
  moved(from, to, by) {
    if (close) putAway(); if (held) putDown(true); if (sheet) putBack(); if (from.secret) secretAt(from, 0); if (from.trap) trapAt(from, 0); room = to; chart.been(to.name);
    rig.position.sub(by); rig.updateMatrixWorld(true); for (const h of hands) { h.arc = null; h.found = h.near = null; } mark.visible = glowRow.visible = false; mouse = null; if (seat) { seat = null; eye = EYE; }
    if (to.secret) secretAt(to, to.def.secret.ajar && ajar ? 1 : 0); things.moved(to); if (to !== bar) putCard(false); music?.move(to.name); computer?.moved(to.name); texts?.moved(to.name); if (to === bar) wall?.wear(); named(to.name); say(to.def.swing.name);
  } });
// how: '' goes straight there, 'lift' takes the elevator, 'slide' the rabbit hole. With less motion asked for on this computer or headset, it is always straight there
export async function travel(to, at = 'start', how = '', who = {}) { // who: see arrive
  if (busy) return; busy = true; chart.shut(); if (close) putAway(); if (held) putDown(true); if (sheet) putBack();
  await fade(1); await wait(20);
  if (to === 'dive') for (const h of hands) letDrop(h.c, true); // cups stay indoors
  if (hidden.has(to) && !HIDDEN.every(hidden.ready)) await openHidden();
  if (LATE.includes(to) && !places[to] && !lamps) await Promise.race([far, wait(8000)]); if (LATE.includes(to) && !places[to] && !lamps) { say('That one is still filling up. Try it again in a moment.'); await fade(0); busy = false; return; }
  if (how === 'slide' && !calm.matches) await tumble();
  if (how === 'lift' && !calm.matches) {
    const down = to !== 'island', sea = places.ride.pieces.sea; sea.position.y = down ? 0 : DROP; arrive('ride', 'start', who); places.ride.buttons.up.light(!down); places.ride.buttons.down.light(down); say(down ? 'Going down.' : 'Going up.'); riding = { skip: false }; fade(0);
    let leaving; await over(RIDE, (t) => { sea.position.y = DROP * (down ? smooth(t) : 1 - smooth(t)); if (t > .955 && !leaving) leaving = fade(1); }, true); if (dark.material.opacity < 1) await fade(1); riding = null;
  }
  arrive(to, at, who); say({ island: 'The island.', landing: 'The lobby. The bar is on one side and the listening room on the other.', bar: 'The Runaway Anchor.', pit: 'The Own Your Media Club listening room. Pick a record off the wall.', office: 'The office.', berth: 'The Berth. Climb in and read a while.', well: 'The Book Well. Sit down, lean back and look up. The door stays open until you press it.', dive: renderer.xr.isPresenting ? 'Out in the open sea. Look where you want to go and push the stick, or hold a pinch. The hatch takes you back in.' : 'Out in the open sea. Arrow keys swim where you look. F, or the hatch, takes you back in.', rec: 'The Rec Room. Press the TV to play, or pull the ring above it for films.', ...WHERE, shell: 'The Mind Palace. A round, empty room, like the inside of a shell. Four bottles stand on a console.' }[to]); await fade(0); busy = false;
  if (room.secret?.open === 1 || room.trap?.open === 1) { const p = room; await wait(500); if (room === p && p.secret?.open === 1 && !p.secret.moving && !p.def.secret.ajar) shutSecret(p); if (room === p && p.trap?.open === 1 && !p.trap.moving) shutTrap(p); } // it closes behind you
}
const DROP = 22.4, RIDE = 21000;
// Down the rabbit hole, sitting in a chair. It starts and ends in the dark. Only where you are changes, never which way you face, and the chair goes with you so that something near you keeps still.
const setOff = new THREE.Vector3(), here = new THREE.Vector3(), HOLE = new THREE.Color(1, .93, .82), ROCK = new THREE.Color(.72, .74, .74), WATER = new THREE.Color(.66, .98, .98);
async function tumble() {
  arrive('burrow', 'start'); const p = room, { chair, deep } = p.pieces, { way, long, out } = p.def, glow = p.light ||= new THREE.Color(); sit(p.def.seat); seat = null; setOff.copy(rig.position); p.tone = () => glow.clone();
  const go = (t) => { way(t, here); rig.position.copy(setOff).add(here); rig.updateMatrixWorld(true); chair.position.copy(here); deep.visible = t > out - 2.6; glow.copy(HOLE).lerp(ROCK, smooth(THREE.MathUtils.clamp((t - 2.6) / 1.6, 0, 1))).lerp(WATER, smooth(THREE.MathUtils.clamp((t - out + .3) / .7, 0, 1))); for (const m of chair.children) m.material.color.copy(glow); };
  go(0); deep.visible = true; await wait(90); deep.visible = false; say('Down the rabbit hole.'); // everything is drawn once in the dark, or the headset would stumble over the sea when it first came into view
  riding = { skip: false }; const hush = rush(long, out); fade(0); let leaving;
  await over(long * 1000, (t) => { go(t * long); if (t * long > long - .38 && !leaving) leaving = fade(1); }, true); if (dark.material.opacity < 1) await fade(1); hush(); riding = null; eye = EYE;
}

// ---- on the island: what there is to play with (src/pastimes.js), and the zip line (src/zip.js)
let fun = null; // while the island is there
function playIsland(p) {
  fun = pastimes(p, { things, say, friends, eyes(v, look) { if (look) camera.getWorldDirection(look); return camera.getWorldPosition(v); }, them: () => (room === p ? nearby() : []), told: (t, how) => circle.told(t, how, 0), pulse(t, hard, ms) { hands.find((h) => things.of(h.c) === t)?.src?.gamepad?.hapticActuators?.[0]?.pulse?.(hard, ms); } });
  const { line } = fun, down = (how) => () => { press(); if (how) zip(p); else hop(line.foot); }; for (const { says, p: at, ry } of line.signs) ways(p, says === 'zip' ? [down('zip'), down('')] : [() => { press(); hop(line.top); }], { p: at, ry, says });
}
const hop = ([x, z, face, y]) => blink(() => { eye = EYE; const foot = y ?? room.def.under(x, z, 99); if (room.def.feet) room.def.feet.y = foot; goTo(...clear(x, z, foot), face, foot); });
// Down the zip line. As on the slide, only where you are changes, never which way you face, and the seat goes with you. With less motion asked for, you are simply down on the beach
async function zip(p) {
  const { line } = fun; if (calm.matches) { hop(line.foot); return; } if (busy || room !== p) return; busy = true; chart.shut(); if (close) putAway(); if (sheet) putBack(); const down = nearby().filter((q) => q.last.c);
  await fade(1, 160); const a = line.seat(0).clone(); line.ride(0); line.on = true; sit({ x: a.x, z: a.z, y: a.y, face: line.yaw, foot: a.y - .45, look: -.1 }); seat = null; setOff.copy(rig.position).sub(a); await wait(20); riding = { skip: false }; await fade(0, 260);
  if (down.length) { say(`${down[0].name || 'Your friend'} is on the line. You go next.`); for (let i = 0; i < 40 && !riding.skip && nearby().some((q) => q.last.c && here.fromArray(q.last.c).distanceTo(a) < 7); i++) await wait(100); }
  say('Hold on.'); const hush = whirr(PACE); await over(PACE * 1000, (t) => { line.ride(smooth(t)); rig.position.copy(setOff).add(line.mine.position); rig.updateMatrixWorld(true); }, true);
  hush?.(); await fade(1, 160); riding = null; line.on = false; eye = EYE; const [x, z] = line.foot; goTo(...clear(x, z), undefined, p.def.under(x, z, 99)); await wait(20); await fade(0, 260); busy = false; say('Down on the beach.');
}

// ---- flying (src/fly.js)
async function blink(f) { if (busy) return; busy = true; await fade(1, 160); f(); await wait(20); await fade(0, 260); busy = false; }
const fly = flight({ rig, camera, get room() { return room; }, get busy() { return busy; }, get still() { return calm.matches; }, get heading() { return renderer.xr.isPresenting ? headYaw() : yaw; }, stands: canStand, nearest, clear, blink, say, goTo(x, z) { eye = EYE; goTo(x, z); }, inside: () => travel('landing', 'hatch'), off() { seat = null; eye = EYE; } });
// The hand that is up, and whether it may: not lying on a couch, not with the window in the desk open, and only a controller, because a bare hand has no thumbstick to steer with. Swimming, a held pinch does that (`sticks`), so there a bare hand will do.
function raised(h) { return (fly.swims ? !!h.src : !!h.src?.gamepad?.axes?.length && !h.src.hand) && h.c.visible && !busy && !riding && !seat?.end && !realDesk.open && h.c.getWorldPosition(dir).y > camera.getWorldPosition(head).y + RAISED; }
const winged = (h) => !gameOn() && raised(h) && held !== h.c && !h.near && (fly.on || !h.found || ['floor', 'blocked', 'wall'].includes(h.found.kind) || h.found.h.distance >= .4); // closer than that, it is only reaching for something high up
function wing(h) { // a button on a hand held up: up you go, and the same again brings you down
  if (!winged(h)) return false; h.lift = false;
  wakeSound(); if (sheet) putBack(); h.arc = null; h.turned = true; h.src.gamepad.hapticActuators?.[0]?.pulse?.(.5, 70); if (fly.on) fly.land(); else fly.takeOff(); return true;
}

// ---- your friends, wherever you are
let gather = ''; // 'island': you have just met the first of them, and that begins on the island. 'join': you have come to people who are here already, and go to where the host is
let podium = null, meetCard = null, duet = null, matinee = null, showing = null; // showing: the Mac on the big screen in the bar
const folk = new Map(); // everybody who is here, by number: { p: who they are (src/meet.js), body, voice, seen: where they are if you can see them, at: the last place they were in, beside: whether that is where you are, chair: the one they sit in on the slide, lips }
const yours = looks(renderer, { changed() { friends.relook(); } }), called = (p) => p?.name || 'Your friend'; // the look you chose, if you chose one
let tailor = Promise.resolve(); const clothe = (f, look) => { f.look = look; return tailor = tailor.then(async () => { if (folk.get(f.p.no) !== f || f.look !== look) return; const body = await person(look, places.landing?.env); if (folk.get(f.p.no) !== f || f.look !== look) { body.dispose(); return; } f.body?.dispose(); f.body = body; body.group.visible = false; scene.add(body.group); await wait(30); }).catch((e) => console.warn(e)); }; // one after the other, because putting somebody together takes a moment
const friends = meet({ own: () => yours.look, look: (no) => (no ? CREW.filter((l) => l !== 'captain')[(no - 1) % (CREW.length - 1)] : 'captain'), dressed(p) { const f = folk.get(p.no); if (f) clothe(f, p.look); }, inHeadset: () => renderer.xr.isPresenting, pose: whereIAm, within: (a, b) => same(a, b) || (!!between.goal && isPair(a, b)),
  told(m, p) { if (m.type === 'ride') boarded(m); else if (m.type === 'room') shares.heard(m, p); else if (m.type === 'ajar') shares.heardAjar(m, p); else if (m.type === 'thing') circle.heard(m, p); else if (m.type === 'camp') fun?.heard(m, p); else if (m.type === 'drop') parcel.of(p.no).dropped(m.id); else if (m.type === 'plex') akin.heard(m, p); else if (m.type === 'game') onlook.heard(m, p); else if (m.type === 'desk') showing?.heard(m, p.no); else if (['film', 'cue', 'piece'].includes(m.type)) matinee?.heard(m, p); else duet?.heard(m, p); },
  line: (p, track, receiver) => duet?.line(p, track, receiver), sight: (p, track, receiver) => onlook.line(p, track, receiver), ring: (k) => { bell(); podium?.toll(); say(`${k.name || 'Your friend'} is at the door.`); }, changed: () => { podium?.draw(); meetCard?.draw(); },
  met(p, first) { gather = first ? 'island' : friends.role === 'guest' ? 'join' : gather; },
  async joined(p) { const f = { p, body: null, voice: null, look: '', seen: null, at: '', beside: false, chair: null, lips: new THREE.Vector3() }; folk.set(p.no, f); shares.met(p); circle.came(); await clothe(f, p.look); if (folk.get(p.no) === f) say(`${called(p)} is here.`); },
  speaks(p, track, receiver) { const f = folk.get(p.no); if (!f) return; f.voice?.close(); f.voice = voice(track, receiver); },
  left(p) { const f = folk.get(p.no); folk.delete(p.no); circle.left(p); onlook.left(p); parcel.left(p); akin.left(p); duet?.left(p); matinee?.left(p); if (!f) return; f.voice?.close(); f.body?.dispose(); f.chair?.removeFromParent(); delete lights[`p${p.no}`]; signpost(); if (folk.size) say(`${called(p)} has gone.`); } });
const parcel = parcels(friends), akin = kin({ friends }), circle = rounds({ friends, things, places, hands: (no) => folk.get(no)?.body?.hands, mine: () => hands.map((h) => things.of(h.c)).filter((t) => t && t.kind !== 'bottle' && !t.stays) }); // what you all hold and put down
const onlook = onlooker({ friends, here: (p) => room === places.rec && !!places.rec && !!withMe(p.no), tele: () => tele, cab: () => cab, camera, say }); // what one of you plays in the den, for the others to watch
const seven = (o, shut) => { o.updateWorldMatrix(true, false); o.matrixWorld.decompose(atP, atQ, atS); return [...atP.toArray(), ...atQ.toArray(), ...(shut === undefined ? [] : [shut])].map((v) => Math.round(v * 1e3) / 1e3); }, atP = new THREE.Vector3(), atQ = new THREE.Quaternion(), atS = new THREE.Vector3(), ears = { p: new THREE.Vector3(), ahead: new THREE.Vector3(), up: new THREE.Vector3() }, lips = new THREE.Vector3();
function whereIAm() { // what a friend needs to draw you
  const o = { p: room.name, f: Math.round((fly.on ? fly.floor : rig.position.y) * 1e3) / 1e3, h: seven(camera), ...(seat?.end && { b: Math.round(seat.end.feet * 1e3) / 1e3 }), ...((room === places.burrow || fun?.line.on) && { c: (fun?.line.on ? fun.line.mine : room.pieces.chair).position.toArray().map((v) => Math.round(v * 1e3) / 1e3) }) }; if (renderer.xr.isPresenting) for (const h of hands) { const side = { right: 'r', left: 'l' }[h.src?.handedness]; if (side && h.fist.visible) o[side] = seven(((things.of(h.c) || h.sign) && mine.turned(h.c)) || h.fist, POSES.indexOf(shape(h))); } return o;
}
const nearby = () => friends.all.filter((p) => p.last && same(p.last.p, room.name)), withMe = (no) => (no === undefined ? null : nearby().find((p) => p.no === no)?.last || null); // the friends who are in the same place, and where one of them is, if that is there
// Or in the next one, with the door between you open: then you can see and hear each other through it. Where they are, measured from here
const nextDoor = (l) => { const q = between.passable && between.next; if (!l || !q || l.p !== q.name) return null; const { x, z } = q.group.position, by = (a) => a && [a[0] + x, a[1], a[2] + z, ...a.slice(3)]; return { ...l, h: by(l.h), r: by(l.r), l: by(l.l), c: null }; };
const shares = together({ friends, room: () => room, free: () => !busy && !riding && !hidden?.moving && ![...jobs].some((j) => j.dial), does: { ajar: (on) => between.swing(on ? 1 : 0, false), isAjar: () => !!between.goal, roll(p, on) { if (p.roll.goal !== on) p.roll.press(); }, fridge(p, on) { if (p.fridge.goal !== on) p.fridge.press(); }, pour, light, gate: useGate, hatch: () => places.island.hatch.pull(), cheer: holiday, lamp: reading, lamps: setLamps, secret(p, on) { const s = p.secret; if (on && !s.moving && !s.open) useSecret(p); if (!on && s.open && !s.moving) shutSecret(p); }, trap(p, on) { const t = p.trap; if (on && !t.moving && !t.open) useTrap(p); if (!on && t.open && !t.moving) shutTrap(p); } } });
// Two people can't stand on one spot, or sit on one seat.
function aside(x, z, them, y) { for (const r of [.8, 1, 1.25, 1.6, 2, 2.5]) for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, p = [x + Math.sin(t) * r, z + Math.cos(t) * r]; if (canStand(...p, room, y) && them.every(([a, b]) => Math.hypot(p[0] - a, p[1] - b) > .7)) return p; } return null; } // the nearest free bit of floor that isn't too close to anybody. them: where they stand
const spotsTaken = () => nearby().map(({ last: l }) => [l.h[0], l.h[2]]);
function clear(x, z, y) { return nearby().some(({ last: l }) => Math.hypot(l.h[0] - x, l.h[2] - z) < .55 && Math.abs(l.f - (room.ground(x, z, y) ?? l.f)) < 1) ? aside(x, z, spotsTaken(), y) || [x, z] : [x, z]; }
const taken = (s) => nearby().some(({ last: l }) => { const up = l.h[1] - s.y; return up > .1 && up < 1.3 && Math.hypot(l.h[0] - s.x, l.h[2] - s.z) < (s.on ? .5 : .38); });
const shared = (L) => room.stools.some((s) => s.lie === L && (taken(s) || (s.bed && nearby().some(({ last: l }) => overBed({ x: l.h[0], z: l.h[2] }))))) || nearby().some(({ last: l }) => Number.isFinite(l.b) && L.ends.some((e) => Math.hypot(l.h[0] - e.x, l.h[2] - e.z) < .6));
function takeSeat(s) { // the seat you asked for, or the free one beside it
  if (taken(s)) { const all = s.on ? [-.8, .8].map((d) => onBed(s.on, { x: s.x + d, z: s.z })) : room.stools.filter((q) => !q.bed && Math.abs(q.y - s.y) < .3); s = all.filter((q) => !taken(q) && Math.hypot(q.x - s.x, q.z - s.z) < 1.6).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0]; if (!s) { say('That seat is taken.'); return false; } }
  sit(s); return true;
}
const canJoin = (p) => p?.last && Object.hasOwn(PLACES, p.last.p) && !moving(p.last.p) && !withMe(p.no) && (!(hidden.has(p.last.p) || LATE.includes(p.last.p)) || lamps);
export function joinThem(no) { // to a friend. Without a number, to the first who is somewhere else
  const p = no === undefined ? friends.all.find((q) => q.last && !withMe(q.no)) : friends.who(no); if (busy || !p?.last || !Object.hasOwn(PLACES, p.last.p) || moving(p.last.p) || withMe(p.no)) return; if (!canJoin(p)) { say('Try it again in a moment.'); return; } gather = ''; travel(p.last.p, 'start', '', { join: p.no });
}
// The chart over your watch (src/chart.js): where you can go from anywhere, and where your friends are
const chart = makeChart({ rig, camera, ready: (t) => renderer.initTexture(t), still: () => calm.matches, say, where: () => room?.name, go(name) { press(); travel(name); }, join(no) { press(); joinThem(no); },
  friends: () => friends.all.filter((p) => p.last && Object.hasOwn(PLACES, p.last.p)).map((p) => ({ no: p.no, name: p.name, at: p.last.p, moving: moving(p.last.p) })),
  blocked({ origin, direction }) { ray.set(origin, direction); return Math.min(9, ...ray.intersectObjects(room.hits.filter((o) => o.userData.kind === 'wall'), false).map((h) => h.distance)); } }); mine.extras.push(chart.group);
const wristHand = () => mine.wrists[1].of; // the one the watch is on
let glancing = false; // you are looking at your watch
function glance(dt) { // every frame, in a headset. The chart opens and shuts when a finger of your other hand pokes the watch
  const h = wristHand(), o = hands.find((q) => q !== h && q.src), may = !!h?.src && !busy && !riding && !gameOn() && !h.doze && !h.arc && !h.typing && realDesk.pulling !== h.c && !moving(room.name), free = may && o && !o.doze && !o.arc && held !== o.c && !things.of(o.c), tips = free ? fingers(o) : [];
  glancing = may && h.fist.visible && mine.watch.looked(camera); const poked = mine.watch.poked(tips) && glancing; if (poked) { press(); for (const q of [h, o]) q.src.gamepad?.hapticActuators?.[0]?.pulse?.(.4, 30); } chart.tick(dt, { may, poked, reading: glancing, watch: mine.watch.at }); if (!poked) chart.touch(tips);
}
function fingers(h) { // the fingertips of the hand you see, and of your own first finger, if the headset can see it
  const tips = mine.tips(h), own = h.src.hand?.get('index-finger-tip'), p = own && renderer.xr.getFrame()?.getJointPose?.(own, renderer.xr.getReferenceSpace())?.transform.position; if (p) tips.push(rig.localToWorld(new THREE.Vector3(p.x, p.y, p.z))); return tips; // asked of the headset itself: once three.js is asked for the fingers, it stops telling where the hand is
}
function signpost() { // on the page, the same letters are on the buttons of the places your friends are in
  for (const b of document.querySelectorAll('#places button')) { const all = [...folk.values()].filter((f) => f.at === b.dataset.to).map((f) => f.p); if (all.length) b.dataset.friend = all.map((p) => initial(p.name) || '•').join(''); else delete b.dataset.friend; b.title = all.length ? `${list(all.map(called))} ${all.length > 1 ? 'are' : 'is'} here` : ''; }
}
const doorCard = doorstep(friends, scene), atPost = () => room === places.island && !!podium && camera.getWorldPosition(head).distanceTo(podium.g.position) < 3.2; // somebody rings while you are elsewhere
function company(dt) { // every frame, for whoever is with you
  podium?.tick(dt); doorCard.tick(room, camera, renderer.xr.isPresenting && !busy && !riding && !atPost()); shares.tick(); circle.tick(); parcel.tick(); akin.tick(); onlook.tick(); duet?.tick(); matinee?.tick(); showing?.tick(); let news = false, came = false;
  for (const f of folk.values()) { const { last } = f.p, l = last && same(last.p, room.name) ? last : null, at = last?.p || ''; f.next = !l && !!(f.seen = nextDoor(last)); if (l) f.seen = l; if (at !== f.at || f.beside !== !!l) { came ||= at !== f.at && !!l && !!f.at && !same(f.at, room.name) && !(between.goal && isPair(f.at, room.name)) && !moving(at); f.at = at; f.beside = !!l; news = true; } }
  if (news) { signpost(); podium?.draw(); meetCard?.draw(); if (came && !busy) door('open', .25, .8); }
  friends.tick(dt, (p) => !!folk.get(p.no)?.seen); mine.wear(folk.size ? friends.look : yours.look || 'captain');
  if (gather && !busy && !riding && !hidden?.moving) {
    if (friends.status !== 'here') gather = ''; else if (gather === 'join') { const h = friends.who(0); if (h && (withMe(0) || canJoin(h))) { if (withMe(0)) { gather = ''; stepAside(); } else joinThem(0); } }
    else if (room.name !== 'island') { gather = ''; travel('island', friends.role === 'guest' ? 'guest' : 'start'); } else if (nearby().length) { gather = ''; if (friends.role === 'guest') stepAside(); } // both of you were on the same spot, so the guest takes a step to the side
  }
  if (!folk.size) return; // your own hands are the ones your friends see
  camera.getWorldPosition(ears.p); camera.getWorldDirection(ears.ahead); ears.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(atQ)); const vr = renderer.xr.isPresenting;
  for (const f of folk.values()) {
    const { body, p, seen } = f, sits = f.beside && p.last.c && room === places.burrow; if (sits && !f.chair) { f.chair = room.pieces.chair.clone(); for (const m of f.chair.children) m.material = m.material.clone(); room.group.add(f.chair); } if (f.chair) { f.chair.visible = !!sits; if (sits) { f.chair.position.lerp(atP.fromArray(p.last.c), f.chair.position.distanceTo(atP) > .9 ? 1 : 1 - Math.exp(-dt * 14)); f.chair.children.forEach((m, i) => m.material.color.copy(room.pieces.chair.children[i].material.color)); } }
    if (body) { body.group.visible = !!seen; if (seen) { const at = f.next ? between.next : room; body.env(at.env); body.follow(seen, dt, { tone: lightOn(`p${p.no}`, head.fromArray(p.last.h).setY(head.y - .35), dt, at), loud: seen.m ? 0 : f.voice?.loud || 0, asleep: friends.quietFor(p) > 2500, full: [0, 1].map((i) => things.things.some((t) => t.far === i && t.whose === p.no)) }); } body.head.getWorldPosition(f.lips); }
    f.voice?.place(f.lips, ears, vr, !!seen);
  }
}
function stepAside() { const a = camera.getWorldPosition(head).x, b = head.z, [x, z] = clear(a, b); if (x !== a || z !== b) blink(() => goTo(x, z)); }

// ---- headset: controllers or bare hands (a pinch counts as the trigger)
const pointing = (h) => !h.src?.hand && !h.src?.gamepad?.buttons[0]?.touched && !h.src?.gamepad?.buttons[0]?.pressed; // a finger off the trigger as the grip closes only points at a thing across the room, and doesn't fetch it
const hands = [0, 1].map((i) => {
  const c = renderer.xr.getController(i), line = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 6).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: 0xf0d396, transparent: true, opacity: .7 })), dot = new THREE.Mesh(new THREE.SphereGeometry(.009, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf0d396 }));
  c.add(line); scene.add(dot); const fist = renderer.xr.getControllerGrip(i); rig.add(c, fist); const h = { c, fist, line, dot, src: null, pinch: false, rest: { p: new THREE.Vector3(), q: new THREE.Quaternion(), since: 0 }, found: null, near: null, turned: false, arc: null, pressed: false, up: 0, flown: false, doze: false, waking: false, until: 0, slept: 0, seen: 0, held: 0, firm: 0, most: 0, beam: 0 }; c.visible = line.visible = dot.visible = false;
  c.addEventListener('connected', (e) => { h.src = e.data; h.pinch = false; stir(h); mine.join(h); }); c.addEventListener('disconnected', () => { h.src = null; h.arc = null; if (held === c) putDown(); letDrop(c); });
  // The trigger does everything. The grip picks things up too, since that is what a hand expects.
  let by = null; const grab = (how) => { if (things.of(c)) return true; const t = h.near || (h.found?.kind === 'take' && !(how === 'squeeze' && pointing(h)) && h.found.u.thing); if (!t || busy || held === c) return false; by = how; return things.take(t, c); }, drop = (how) => { if (by === how) { by = null; letDrop(c); } };
  c.addEventListener('selectstart', () => { if (porch?.waiting) { wakeSound(); return; } h.pinch = true; h.held = performance.now(); if (nudged(h)) return; stir(h); if (gameOn()) { if (h.src?.hand && gameOn().handsFree && aimAt(h) === (cab?.playing ? 'arcade' : 'tv')) gameOn().pause(); return; } aim(h); if (h.typing || isFist(h)) return; if (wing(h)) return; if (!busy && h.found?.kind === 'tray') { realDesk.take(c, h.found.h); return; } if (riding || !grab('select')) act(h.found, c); }); c.addEventListener('selectend', () => { h.pinch = false; if (held === c) putDown(); if (realDesk.drop(c)) roomForKeys(); drop('select'); }); c.addEventListener('squeezestart', () => { if (porch?.waiting || nudged(h)) return; stir(h); if (gameOn()) { if (!h.src?.hand && gameOn().gripPauses) gameOn().pause(); return; } aim(h); if (winged(h)) { h.lift = true; h.signed = false; return; } grab('squeeze'); }); c.addEventListener('squeezeend', () => { drop('squeeze'); if (h.lift && !h.signed && !h.doze) wing(h); h.lift = false; }); return h; // lift: a grip squeezed with that hand up is flying only once you let go of it, because it may turn out to be a thumbs up
});
// A pointer goes away by itself when its controller has been lying still, and comes back the moment it is picked up or any button on it is touched. Which way the ray points and where the hand is are both kept from `rig`, so moving about the rooms doesn't count.
const LULL = 4000, NUDGE = .025, WANDER = .12, TWIST = .09; // how long it lies still, in ms; and what counts as moving, in metres (seen, and guessed at) and radians. A laptop on the same couch shakes it less than this
function stir(h) { const { p, q } = h.rest; p.copy(h.c.position); q.copy(h.c.quaternion); h.rest.since = performance.now(); }
function lull(h, dt) { // every frame. Out of the headset's sight, where a controller lies is only a guess and wanders, so then it has to move further
  if (!h.src || !h.c.visible) return; const { p, q } = h.rest, { gamepad: pad, targetRaySpace } = h.src, guess = renderer.xr.getFrame()?.getPose(targetRaySpace, renderer.xr.getReferenceSpace())?.emulatedPosition;
  if (pad?.buttons.some((b) => b.pressed || b.touched) || pad?.axes.some((a) => Math.abs(a) > .2) || p.distanceTo(h.c.position) > (guess ? WANDER : NUDGE) || q.angleTo(h.c.quaternion) > TWIST) stir(h); else if (asleep(h)) { const k = Math.min(1, dt / 3); p.lerp(h.c.position, k); q.slerp(h.c.quaternion, k); } // a slow drift is nobody picking it up
}
const asleep = (h) => performance.now() - h.rest.since > LULL;
// ---- hands asleep. Lying down, or sitting in front of a film, your hands and their lines go by themselves and stay away however much you shift about. Only a button wakes one, or a thumbstick pushed over, or a pinch held for a moment. That first press does nothing else, so it can't stop the film or stand you up.
const SETTLE = 4000, WOKEN = 8000, READING = 6000, PINCH = 700, LINGER = 500; // in ms: how long a hand stays after you settle down or last press something, and after it is woken; how much longer while it points at a list, with no film on; how long a pinch wakes; and how long a pause in between, such as a blink, is let pass
const REALLY = 1.1, SITTING = 1.35; // how high your eyes really are, in metres, at most, when you lie on a real couch, and when you sit on one
const rest = { on: false, film: false, last: -1e9 };
function settle() { // every frame: are you settled down?
  const now = performance.now(), y = camera.position.y, off = !!gameOn() || fly.on; rest.film = !off && !!wall?.showing && !wall.el.paused && !working() && (!!seat || y < SITTING) && (room === bar || !!room.roll?.down) && !behind();
  if (rest.film || (!off && (!!seat?.end || (y < REALLY && lying() !== null)))) { if (!rest.on) { rest.on = true; for (const h of hands) h.until = Math.max(h.until, now + SETTLE); } rest.last = now; } else if (now - rest.last > LINGER) rest.on = false;
}
// How many of its buttons are down, the thumbstick counting as one. A grip that is squeezed all evening is nobody asking for anything: only one more than before is.
const firm = (h) => (h.src?.hand || !h.src?.gamepad ? 0 : h.src.gamepad.buttons.filter((b) => b.pressed).length + (h.src.gamepad.axes.some((a) => Math.abs(a) > .7) ? 1 : 0));
function rouse(h) { h.doze = false; h.waking = true; h.most = firm(h); h.until = performance.now() + WOKEN; stir(h); h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(.3, 40); }
function nudged(h) { if (h.doze && !h.src?.hand) rouse(h); return h.doze || h.waking; } // was this press only to wake it?
function drowse(h) { // every frame. waking: the press that woke it is still down
  const now = performance.now(), n = firm(h), more = n > h.firm || (h.pinch && h.held > h.seen); h.firm = n; h.seen = now; if (h.waking) { h.most = Math.max(h.most, n); if (!h.pinch && (!n || n < h.most)) h.waking = false; } if (!h.src) return;
  if (h.doze) { if (!rest.on) { h.doze = false; h.waking = h.pinch || n > 0; h.most = n; stir(h); } else if (h.src.hand ? h.pinch && h.held > h.slept && now - h.held > PINCH : more) rouse(h); return; }
  if (more) h.until = Math.max(h.until, now + SETTLE); const list = !rest.film && ['panel', 'menu'].includes(h.found?.kind);
  if (rest.on && now > h.until + (list ? READING : 0) && held !== h.c && !things.of(h.c) && !h.arc && realDesk.pulling !== h.c) { h.doze = true; h.slept = now; h.found = h.near = null; }
}
const shut = (h) => held === h.c || !!things.of(h.c) || h.pinch || !!h.src?.gamepad?.buttons.some((b, i) => i < 2 && b.pressed); // is this hand closed?
const signOf = signs(renderer.xr), making = (h) => signOf(h, held === h.c || !!things.of(h.c) || h.doze || h.typing || !!gameOn() || realDesk.pulling === h.c), shape = (h) => (held === h.c || things.of(h.c) ? 'hold' : h.sign || (shut(h) ? 'hold' : 'open')); // the signs it makes (src/signs.js), and the shape it has
const working = () => (room === places.office || !!table?.up || (wall?.on === 'mac' && showing.view === 'mine')) && computer?.status === 'live'; // the Mac is on the office computer, in front of you at the captain's table, or on the big screen in the bar
const LOW = .38; // bare hands this far under your eyes, sitting with the Mac on, are on a keyboard
function typing(h) { h.c.getWorldPosition(head); if (realDesk.over(head)) return true; const y = head.y; return working() && !!seat && !seat.end && camera.getWorldPosition(head).y - y > LOW; }
const lights = { mine: {}, theirs: {} }; // the light on somebody, looked up ten times a second and when the room or its lighting changes
function lightOn(who, p, dt, at = room) { const l = lights[who] ||= { left: 0 }; if (!((l.left -= dt) > 0) || l.room !== at || l.mood !== at.mood) Object.assign(l, { left: .1, room: at, mood: at.mood, color: at.tone(p) }); return l.color; } // at: the room they are in
const gameOn = () => (tele?.playing ? tele : cab?.playing ? cab : null), begun = () => { keys.clear(); for (const h of hands) h.arc = null; mark.visible = false; if (fly.on) fly.land(); }; // the game that has the controls: the television's or the arcade machine's
let gaming = false; // both hands are on the game controller
function play(dt) { // every frame. A headset controller that has been put down, and one that lies beside you while you play on a Bluetooth one, are not in your hands
  gaming = mine.playing(!!tele?.playing && room === places.rec && hands.every((h) => held !== h.c && !things.of(h.c)), { rig, camera, high: rig.position.y + camera.position.y - room.group.position.y, tone: lightOn('mine', camera.getWorldPosition(head).setY(head.y - .35), dt), seen: (h) => !!h.src && h.fist.visible && (!!h.src.hand || (!asleep(h) && tele.handsFree)) }, dt);
}
function dress(h, dt) { // the hand you see. It makes way for your real ones in the window in the desk, and for the Mac when its controller has been put down
  const full = held === h.c || !!things.of(h.c), away = !full && (gaming || h.doze || (asleep(h) && working()) || (realDesk.open && (h.typing || realDesk.over(h.fist.getWorldPosition(head))))); mine.pose(h, { how: shape(h), shown: !away, full: things.of(h.c)?.kind === 'stick' ? 'free' : !!things.of(h.c), tone: lightOn('mine', camera.getWorldPosition(head).setY(head.y - .35), dt) }, dt);
}
// A hand is only a hand until it points at something you can press: then it has a line, with a dot at the end. Where you would go or sit there is a ring, and no line. Everywhere else, nothing.
const PLAIN = new Set([null, undefined, 'floor', 'wall', 'blocked', 'pane', 'hole', 'stool', 'lie', 'stand']);
const pressable = (f) => !!f && !busy && (!PLAIN.has(f.kind) || ['menu', 'panel'].includes(f.u.kind)); // the gaps between the buttons on a board count too, or the line would flicker as you move over them
const BEAM = .25; // in seconds: how long a line takes to come up, so that it doesn't flash at everything you wave a hand past
function glow(h, dt) { h.beam = h.line.visible ? Math.min(1, h.beam + dt / BEAM) : 0; h.line.material.opacity = .7 * THREE.MathUtils.smoothstep(h.beam, .3, 1); }
const aimAt = (h) => { h.c.updateWorldMatrix(true, false); ray.setFromXRController(h.c); return find(ray)?.kind; };
function aim(h) {
  h.found = null; h.dot.visible = h.line.visible = false; if (!h.src || !h.c.visible || h.doze) { h.near = null; return; } if (gameOn()) { h.near = null; return; } h.c.updateWorldMatrix(true, false); ray.setFromXRController(h.c); const carrying = held === h.c || !!things.of(h.c) || !!h.arc; if (chart.open && !carrying && !asleep(h) && realDesk.pulling !== h.c && chartAt(h)) return; h.typing = !!h.src.hand && !carrying && realDesk.pulling !== h.c && typing(h); if (h.typing || (asleep(h) && !carrying && realDesk.pulling !== h.c)) { h.near = null; return; } const pulling = realDesk.pulling === h.c; if (pulling) realDesk.slide(ray); h.near = null; if (carrying) return;
  h.near = busy ? null : things.near(h.c); if (h.near) { h.dot.visible = true; h.near.g.getWorldPosition(h.dot.position).y += h.near.tall + .03; h.dot.scale.setScalar(1); return; } h.found = find(ray); h.line.visible = pulling || pressable(h.found); if (!h.line.visible) return; h.line.scale.z = Math.min(h.found?.h.distance ?? 3, 6); if (h.found) { h.dot.visible = true; h.dot.scale.setScalar(PLAIN.has(h.found.kind) ? 1 : 1.7); h.dot.position.copy(h.found.h.point); }
}
// With the chart open, a hand points at the chart before anything behind it. While you look at your watch the hand that wears it points at nothing, and neither does a finger that is close enough to touch. A little knock tells it that it has come to another place.
function chartAt(h) {
  if ((h === wristHand() && glancing) || (h !== wristHand() && chart.near)) { h.line.visible = h.typing = false; h.near = null; return true; } const f = chart.find(ray); if (!f) { h.over = null; return false; }
  h.typing = false; h.near = null; h.found = f; h.line.visible = true; h.dot.visible = !f.u.mate && !f.u.spot; h.dot.scale.setScalar(1); h.line.scale.z = f.h.distance; h.dot.position.copy(f.h.point); const over = f.u.mate ? `mate ${f.u.mate.no}` : f.u.spot?.name || null; if (over && over !== h.over) h.src.gamepad?.hapticActuators?.[0]?.pulse?.(.15, 12); h.over = over; return true;
}
// Either thumbstick: left and right turn you, 12 o'clock aims a jump and letting go makes it. On a couch, pulling one towards you lies you down, and sits you up again. A or X opens and closes the music controls in the listening room.
const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.0085, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), 40); dots.frustumCulled = false; dots.visible = false; scene.add(dots); const step = new THREE.Matrix4(), GOLD = new THREE.Color(0xf0d396), NO = new THREE.Color(0xc8563f);
const DEAD = .16, push = (v) => (Math.abs(v) < DEAD ? 0 : Math.sign(v) * ((Math.abs(v) - DEAD) / (1 - DEAD)) ** 1.6); // how hard a stick is pushed: gently for a little, and all the way for a lot
let clicked = false;
function sticks(dt) {
  if (gameOn()) { for (const h of hands) { h.arc = null; h.turned = true; h.pressed = true; h.up = 63; } dots.visible = false; return; } // they are playing
  const awake = hands.filter((h) => !h.doze && !h.waking); for (const h of hands) if (!awake.includes(h)) { h.arc = null; h.turned = true; h.pressed = true; h.up = 63; } // a hand that is asleep, or whose press only woke it
  { const both = awake.length === 2 && hands.every((h) => h.src?.gamepad?.buttons[3]?.pressed); if (both && !clicked) speed.toggle(); clicked = both; } // the readout
  const drive = { ahead: 0, side: 0 };
  for (const h of awake) {
    if (fly.swims && h.src?.hand) { if (h.pinch && !busy) drive.ahead = Math.max(drive.ahead, THREE.MathUtils.smoothstep(performance.now() - h.held, 150, 900)); continue; }
    const pad = h.src?.gamepad, a = pad?.axes, up = [3, 4, 5].reduce((n, i) => n | (pad?.buttons?.[i]?.pressed ? 1 << i : 0), 0), did = (up & ~h.up) && wing(h); h.up = up; const b = !!pad?.buttons?.[4]?.pressed; if (did) h.pressed = b; if (b && !h.pressed && !busy && room === places.pit) records?.show(); h.pressed = b; if (!a || a.length < 4) { h.arc = null; continue; } const x = a[2], y = a[3], far = Math.hypot(x, y);
    if (fly.on) { h.arc = null; if (far < .4) h.turned = false; if (Math.abs(y) >= Math.abs(x)) { if (Math.abs(push(y)) > Math.abs(drive.ahead)) drive.ahead = -push(y); } else if (h.src.handedness !== 'left') drive.side = push(x); else if (!h.turned && !busy && Math.abs(x) > .7) { turn(-Math.sign(x) * Math.PI / 6); h.turned = true; } h.flown = far > .4; continue; } // in the air: only one thing at a time, so a thumb a little off 12 o'clock still goes where you look
    if (far < .4) h.flown = false; if (h.flown) continue; // just landed with the stick still pushed: let go of it first
    if (h.arc) { if (busy) h.arc = null; else if (far < .45) { const to = h.arc.to; h.arc = null; h.turned = false; if (to?.over) goOver({ kind: to.seat ? 'stool' : 'floor', h: { point: new THREE.Vector3(to.x, to.y, to.z) }, u: { stool: to.seat }, over: to.over }); else if (to?.seat) takeSeat(to.seat); else if (to?.hole) downHole(); else if (to) jump(to); } else h.arc = throwArc(h.c); continue; }
    if (far < .4) h.turned = false; if (h.turned || (busy && !hidden?.moving)) continue; if (Math.abs(x) > .7 && Math.abs(x) > Math.abs(y)) { turn(-Math.sign(x) * Math.PI / 6); h.turned = true; } else if (busy) continue; /* while a bubble grows round you, you can still look about */ else if (y < -.65 && Math.abs(x) < -y * .7) { h.turned = true; h.arc = throwArc(h.c); } else if (seat?.lie && y > .65 && Math.abs(x) < y * .7) { h.turned = true; if (seat.end) sitUp(); else if (!shared(seat.lie)) lie(seat.lie, best(seat.lie, seat.x, seat.z, null)); }
  }
  fly.tick(dt, drive); const arc = hands.find((h) => h.arc)?.arc; dots.visible = !!arc; if (!arc) return; arc.path.forEach((p, i) => dots.setMatrixAt(i, step.makeTranslation(p.x, p.y, p.z))); dots.count = arc.path.length; dots.instanceMatrix.needsUpdate = true; dots.material.color.copy(arc.to ? GOLD : NO);
}
function throwArc(c) { // the way a ball would go if you tossed it from your hand, until it meets a seat, the ground or something solid
  const p = c.getWorldPosition(new THREE.Vector3()), v = c.getWorldDirection(new THREE.Vector3()).multiplyScalar(-6.6), path = [], dt = .035; let to = null, over = null; const was = new THREE.Vector3(), off = new THREE.Vector3(); // over: once it is through the open office door, the room it is in, and off where that stands
  for (let i = 0; i < 40; i++) {
    path.push(p.clone().add(off)); was.copy(p); v.y -= 9.8 * dt; p.addScaledVector(v, dt); if (!over && between.between(was, p) !== null) { over = between.next; off.copy(over.group.position); p.sub(off); }
    if (over) { const s = over.stools.find((q) => !q.bed && Math.hypot(p.x - q.x, p.z - q.z) < (q.wide ? .36 : .28) && p.y < q.y + .3 && p.y > q.y - .35); if (s) { to = { seat: s, x: s.x, y: s.y + .02, z: s.z }; break; } if (over.blocks.some(([a, b, c, d, e, f]) => p.x > a && p.x < d && p.y > b && p.y < e && p.z > c && p.z < f)) break; if (p.y <= 0) { if (canStand(p.x, p.z, over)) to = { x: p.x, y: .03, z: p.z }; else if (Math.abs(p.z + off.z - between.way.position.z) < .6) { const q = between.step(); to = { x: q.x - off.x, y: .03, z: q.z - off.z }; } break; } continue; }
    const s = room.stools.find((q) => !q.bed && Math.hypot(p.x - q.x, p.z - q.z) < (q.wide ? .36 : .28) && p.y < q.y + .3 && p.y > q.y - .35); if (s) { to = { seat: s, x: s.x, y: s.y + .02, z: s.z }; break; }
    { const q = room.stools.find((s) => s.bed), [w, a, f] = q?.bed.edge || []; if (q && p.z < f && (p.y < q.y + .06 || p.z < a || Math.abs(p.x) > w)) { const s = onBed(q, p); to = { seat: s, x: s.x, y: s.y + .06, z: s.z }; break; } } // thrown at the bed, or at the wall or window behind it, it lands on the bed
    if (room.blocks.some(([a, b, c, d, e, f]) => p.x > a && p.x < d && p.y > b && p.y < e && p.z > c && p.z < f)) break;
    if (room.hatch?.over(p) && p.y < room.def.hatch.p[1]) { const [x, y, z] = room.def.hatch.p; to = { hole: true, x, y: y + .12, z }; break; } // in you go
    if (room.def.feet && v.y > 0) continue; const g = room.def.under ? room.def.under(p.x, p.z, p.y) : room.ground(p.x, p.z); if (g !== null ? p.y <= g : p.y < -1) { const q = canStand(p.x, p.z, room, p.y) ? [p.x, p.z] : nearest(p.x, p.z, p.y); if (q && Math.hypot(q[0] - p.x, q[1] - p.z) < .45) to = { x: q[0], y: (room.ground(...q, p.y) ?? 0) + .03, z: q[1] }; break; }
  } if (to && over) { to.over = over; to.x += off.x; to.z += off.z; } return { path, to };
}

// ---- screen: drag to look, click to go or choose, arrow keys or WASD to walk
const keys = new Set(), el = renderer.domElement; let drag = null, mouse = null;
const NDC = (e) => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, far: 0 }; el.setPointerCapture(e.pointerId); el.focus(); });
el.addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse' ? NDC(e) : null; if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.far > 6) { yaw += dx * .0035; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * .0035)); } });
el.addEventListener('pointerup', (e) => { if (drag && drag.far <= 6) { ray.setFromCamera(NDC(e), camera); act(find(ray)); } drag = null; }); el.addEventListener('pointercancel', () => { drag = null; }); el.addEventListener('pointerleave', () => { mouse = null; });
const KEY = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
addEventListener('keydown', (e) => { if (gameOn()) { if (e.key === 'Escape') { gameOn().pause(); e.preventDefault(); } return; } if (!e.metaKey && !e.ctrlKey && !e.altKey && !/BUTTON|INPUT/.test(e.target.tagName) && music?.typed(e.key)) { e.preventDefault(); return; } if (KEY[e.code] && !e.metaKey && !e.ctrlKey && !/BUTTON|INPUT/.test(e.target.tagName)) { keys.add(KEY[e.code]); e.preventDefault(); } if (e.code === 'KeyP' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !/BUTTON|INPUT/.test(e.target.tagName)) speed.toggle(); if (e.code === 'KeyF' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !/BUTTON|INPUT/.test(e.target.tagName) && !busy && !riding && !renderer.xr.isPresenting) { wakeSound(); if (close) putAway(); if (sheet) putBack(); if (fly.on) fly.land(); else fly.takeOff(); } }); addEventListener('keyup', (e) => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());
addEventListener('resize', () => { if (renderer.xr.isPresenting) return; if (sheet) putBack(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---- every frame
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let last = 0;
export function frame(t) {
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; if (!room) return;
  for (const j of jobs) { j.t = riding?.skip && j.ride ? 1 : Math.min(1, j.t + dt * 1000 / j.ms); j.f(j.t); if (j.t === 1) { jobs.delete(j); j.ok(); } }
  if (renderer.xr.isPresenting) {
    if (fresh && camera.position.y > .3) { fresh = false; if (fly.swims) { const y = rig.position.y + EYE; lift(y); } else if (seat?.end) lie(seat.lie, seat.end); else if (seat) sit(seat); if (realDesk.on) realDesk.settled(); } realDesk.tick(); sticks(dt); stay(dt); upright(dt); settle(); play(dt); glance(dt); for (const h of hands) { lull(h, dt); drowse(h); aim(h); making(h); if (h.sign && h.sign !== 'point') h.line.visible = h.dot.visible = false; glow(h, dt); dress(h, dt); } show(hands.map((h) => (h.sign && h.sign !== 'point' ? null : h.found))); const to = hands.find((h) => h.arc)?.arc.to; if (to) { mark.visible = true; mark.position.set(to.x, to.y, to.z); }
  }
  else {
    const k = (a) => (keys.has(a) ? 1 : 0); yaw += (k('tl') - k('tr')) * 1.6 * dt; if (sheet && !held && keys.size) putBack(); if (close && keys.size) putAway(); if (fly.on) fly.tick(dt, { ahead: k('f') - k('b'), side: k('r') - k('l') }); else if (!busy) glide(k('r') - k('l'), k('f') - k('b'), (room.name === 'island' ? 2.6 : 2) * dt);
    camera.position.set(0, camera.position.y + (eye - camera.position.y) * Math.min(1, dt * 7), 0); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    if (mouse && !drag) { ray.setFromCamera(mouse, camera); const f = find(ray); show([f]); el.style.cursor = f && f.kind && f.kind !== 'blocked' && f.kind !== 'wall' ? 'pointer' : 'grab'; } else show([]);
  }
  between.tick(); const beyond = between.next; music?.through(between.open > .5);
  if (!calm.matches) { if (bar?.group.visible) bar.anchor.rotation.z = Math.sin(t / 2600) * .022; for (const f of room.tick) f(t / 1000, camera); if (beyond) for (const f of beyond.tick) f(t / 1000, camera); }
  for (const p of Object.values(places)) if (p.group.visible) p.clocks.tell();
  hidden?.tick(dt, t / 1000);
  things.tick(dt); fun?.tick(dt, t / 1000, { here: room === places.island, riding: fun.line.on, seats: room === places.island ? nearby().filter((p) => p.last.c).map((p) => [p.no, p.last.c]) : [] }); room.bins?.show(hands.map((h) => things.of(h.c)).filter((t) => t?.kind === 'drink').map((t) => t.g.getWorldPosition(new THREE.Vector3()))); if (close && !calm.matches) close.g.rotation.y = Math.sin(t / 1400) * .7;
  if (room.def.feet && !seat) room.def.feet.y = rig.position.y; if (room.hatch) { camera.getWorldPosition(head); room.hatch.tick(t / 1000, dt, head); } hearIsland(); if (room.buttons) for (const b of Object.values(room.buttons)) { b.b.scale.setScalar(1 + .1 * b.glow); b.glow = Math.max(0, b.glow - dt * 6); }
  if (card?.mesh.visible) { camera.getWorldPosition(head); card.mesh.rotation.y = Math.atan2(head.x - card.mesh.position.x, head.z - card.mesh.position.z); }
  if (room === bar || beyond === bar || room.roll?.down) { camera.getWorldPosition(head); if (beyond === bar) head.sub(bar.group.position); wall?.tick(t, head); }
  table?.tick(dt);
  if (room.secret?.open) { const q = places[room.def.secret.to], s = room.secret; if (!calm.matches) for (const f of q.tick) f(t / 1000); if (!s.moving && !busy && !room.def.secret.ajar) { camera.getWorldPosition(head); s.left = Math.hypot(head.x - s.way.position.x, head.z - s.way.position.z) > 2.6 ? s.left + dt : 0; if (s.left > 20) shutSecret(room); } } // left open and walked away from, it closes itself
  if (room.trap?.open) { const t = room.trap; if (!t.moving && !busy) { camera.getWorldPosition(head); t.left = Math.hypot(head.x - t.hole.x, head.z - t.hole.z) > 2.6 ? t.left + dt : 0; if (t.left > 20) shutTrap(room); } } room.trap?.tick(); beyond?.trap?.tick(); room.fridge?.tick(); room.rain?.tick(dt);
  if (room === places.rec) { tele?.tick(); tele?.rack.tick(dt); cab?.tick(dt, tele?.playing); cds?.tick(dt); texts?.tick(t); }
  if (room === places.pit && records) { camera.getWorldPosition(head); records.tick(t, dt, head); }
  if (room === places.office || beyond === places.office) { deck?.tick(dt); piano?.tick(dt); } if (room !== places.office) piano?.away();
  wind(fly.on && !fly.swims ? Math.min(1, fly.speed / 14) : 0); dip(room.name === 'dive' && !busy ? Math.min(1, fly.speed / 5) : null); company(dt); draw();
}
// The first time anything is drawn, the graphics chip has to get it ready, and that can hold up the picture. So when a room comes into view, or you go into the headset, one picture is drawn with everything in it, behind you as well.
// You are usually in the dark at that moment. Without this, the wait came later, as you turned your head.
let seen = '', ahead = 0; const standing = new THREE.Vector3();
function draw() {
  const now = `${renderer.xr.isPresenting}${Object.values(places).filter((p) => p.group.visible).map((p) => p.name)}`; if (now !== seen) { seen = now; ahead = 2; }
  const s = room.def.secret?.ajar && room.secret, q = s?.open && !ahead && places[room.def.secret.to]; allOfIt(); if (q) through(s.way, camera, q.group); if (!ahead) for (const p of [room, q, between.next]) if (p?.cut?.length) byDistance(p.cut, camera.getWorldPosition(standing), p === between.next ? between.far(standing) : 1); if (between.next && !ahead) through(between.way, camera, between.next.group);
  if (!ahead || (renderer.xr.isPresenting && fresh)) { renderer.render(scene, camera); return; } // fresh: the headset has not said where you are yet
  ahead--; const all = []; scene.traverseVisible((o) => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { o.frustumCulled = false; all.push(o); } }); try { renderer.render(scene, camera); } finally { for (const o of all) o.frustumCulled = true; }
}

// An error in the middle of a picture would stop all the ones after it, and in a headset that is a view that hangs still for good. So it is written down, the room is drawn anyway, and the next picture gets its turn.
let porch = null; // where you wait if this was opened from its icon on the headset
const speed = speedometer({ renderer, camera, where: () => room?.name, session: () => renderer.xr.getSession() }); renderer.xr.addEventListener('sessionstart', speed.pause); renderer.xr.addEventListener('sessionend', speed.pause); renderer.xr.addEventListener('sessionend', () => { chart.shut(true); mine.hide(); });
function every(t) { if (porch?.waiting) { porch.draw(); return; } const from = performance.now(); try { frame(t); } catch (e) { speed.trouble(e); try { renderer.render(scene, camera); } catch { /* the next one, then */ } } speed.tick(performance.now() - from); }
renderer.domElement.addEventListener('webglcontextlost', () => { speed.trouble('the graphics chip gave up'); say('The headset ran out of room for the pictures. Refresh the page to go on.'); }); // their canvases are gone by then (src/lean.js), so they have to be painted again

// ---- going in
let inside = false; // everything is put together, and you can go in
async function setupVR() {
  const btn = $('enter'), can = async (mode) => { try { return !!await navigator.xr?.isSessionSupported(mode); } catch { return false; /* not allowed on this page */ } };
  if (!await can('immersive-vr')) { btn.hidden = true; $('novr').hidden = false; return; }
  mixed = await can('immersive-ar'); btn.hidden = false; btn.onclick = () => enter(false); $('atdesk').onclick = () => enter(true); inside = true; porch.open();
}
// Where the window onto your real desk goes: in the captain's table, if that is where your Mac is, and otherwise in the office desk, between its screen and the chair
let officeKeys = null; const keySpot = (s) => (s ? [bar, table.keys(s)] : [places.office, officeKeys]);
// atDesk: a mixed reality visit in the office chair, or in your chair in the bar, with a window in the desk or the table onto your real one.
// begun: a visit the headset has started already, from the icon.
async function enter(atDesk, begun) {
  try {
    const s = begun || await navigator.xr.requestSession(atDesk ? 'immersive-ar' : 'immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: atDesk ? ['hand-tracking'] : ['hand-tracking', 'bounded-floor'] });
    if (sheet) putBack(); if (close) putAway(); wakeSound(); if (atDesk) { const s = room === bar && bar.stools.includes(keysAt) ? keysAt : null; if (!s && room !== places.office) arrive('office', 'start'); sit(s || places.office.stools[0]); realDesk.fit(...keySpot(s)); realDesk.begin(); table?.tick(0); roomForKeys(); $('atdesk').hidden = true; }
    if (fly.on && !fly.swims) goTo(...fly.under()); fresh = true; const from = { x: rig.position.x, z: rig.position.z, yaw }; if (!porch?.leave()) await renderer.xr.setSession(s); outdoors(); rig.rotation.y = from.yaw; document.body.classList.add('vr'); computer?.draw();
    if (atDesk) renderer.xr.getReferenceSpace()?.addEventListener?.('reset', () => { fresh = true; }); // you held the Meta button to face forward again
    s.addEventListener('end', () => { document.body.classList.remove('vr'); realDesk.end(); camera.getWorldPosition(head); const a = headYaw(); rig.rotation.set(0, 0, 0); eye = EYE; if (fly.swims) float(head.x, head.y, head.z, a); else goTo(...(fly.on ? fly.under() : [head.x, head.z]), a); yaw = a; if (held) putDown(); dots.visible = false; hands.forEach((h) => { h.arc = null; letDrop(h.c); }); hands.forEach((h) => { h.dot.visible = false; }); camera.fov = 62; dispatchEvent(new Event('resize')); computer?.draw(); });
  } catch (e) { say(atDesk ? 'Press See my keyboard to go on.' : 'The headset did not start. Try the button again.'); if (atDesk) $('atdesk').hidden = false; console.warn(e); }
}
// The button under the Mac's picture. A visit can't change its kind, so the first press ends this one and starts the other straight away.
// The headset only allows that just after a press has been let go, and if it says no there is a button for it on the page.
function seeKeyboard() {
  keysAt = table?.seat || null; if (realDesk.on) { const spot = keySpot(keysAt); if (realDesk.open && realDesk.at(...spot)) realDesk.shut(); else { realDesk.fit(...spot); realDesk.reveal(); roomForKeys(); } computer.draw(); return; }
  const s = renderer.xr.getSession(); if (!s) return; say('Press See my keyboard to go on.');
  s.addEventListener('select', async () => { $('atdesk').hidden = false; const over = new Promise((ok) => { s.addEventListener('end', ok, { once: true }); }); await s.end(); await over; enter(true); }, { once: true });
}

// Your own game file, for the television. A browser only opens its list of files on a page, so in a headset the first press ends the visit, and the button for it is waiting there.
$('game').onclick = () => { wakeSound(); $('gamefile').click(); }; $('gamefile').onchange = async () => { const f = [...$('gamefile').files]; $('gamefile').value = ''; if (await tele?.take(f)) $('game').textContent = 'Add more games'; };
function chooseGame() { const s = renderer.xr.getSession(); if (!s) { $('gamefile').click(); return; } say(`Press ${$('game').textContent}, below. Then go back into VR and press the TV.`); s.end(); s.addEventListener('end', () => { $('game').focus(); }, { once: true }); }

// Builds a place, and lays invisible shapes over it for pointers to land on.
function makePlace(name) {
  const p = places[name] = buildPlace(name, images); p.hits = []; scene.add(p.group); hidden?.fit(p);
  const put = (geo, kind, data = {}) => { const m = new THREE.Mesh(geo, solid()); m.userData = { kind, ...data }; p.group.add(m); p.hits.push(m); return m; };
  if (p.def.floors) { for (const [a, b, d, e] of p.def.floors) put(new THREE.PlaneGeometry(d - a, e - b).rotateX(-Math.PI / 2), 'floor').position.set((a + d) / 2, .001, (b + e) / 2); for (const [x, z, r] of p.def.rounds || []) put(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), 'floor').position.set(x, .001, z); }
  else if (p.def.size > 10) { // a big one is felt for along the ray, which is closer to the mark than a net over it
    const m = put(new THREE.BufferGeometry(), 'floor'), q = new THREE.Vector3(), many = p.def.under, far = many ? 45 : 30, under = (l, { origin, direction }) => { q.copy(origin).addScaledVector(direction, l); const y = many ? many(q.x, q.z, direction.y > 0 ? -99 : q.y) : p.ground(q.x, q.z); return y !== null && q.y <= y; }; // many: floors over floors. Looking up from under one, it is not somewhere to go
    m.raycast = ({ ray: r }, out) => { for (let l = .3, was = 0; l < far; was = l, l += Math.max(.08, l * .03)) if (under(l, r)) { let a = was, b = l; for (let i = 0; i < 8; i++) { const c = (a + b) / 2; if (under(c, r)) b = c; else a = c; } under(b, r); out.push({ distance: b, point: q.clone(), object: m }); return; } };
  } else { // follow the ground, up and down
    const n = 72, S = p.def.size, pos = [], idx = [], flat = [...Array(n + 1)].map(() => []); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const x = (i / n * 2 - 1) * S, z = (j / n * 2 - 1) * S, y = p.ground(x, z); flat[i][j] = y === null ? -1 : pos.length / 3; if (y !== null) pos.push(x, y, z); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [flat[i][j], flat[i][j + 1], flat[i + 1][j], flat[i + 1][j + 1]]; if (Math.min(a, b, c, d) >= 0) idx.push(a, b, c, c, b, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); put(g, 'floor');
  }
  for (const q of p.blocks) { const [a, b, d, e, f, g] = q; put(new THREE.BoxGeometry(e - a, f - b, g - d), 'wall', { set: q.set }).position.set((a + e) / 2, (b + f) / 2, (d + g) / 2); }
  for (const g of p.def.walls || []) put(g, 'wall').material.side = THREE.DoubleSide;
  for (const { p: at, size, ry, set } of p.def.b.turned) { const m = put(new THREE.BoxGeometry(...size), 'wall', { set }); m.position.set(...at); m.rotation.y = ry; }
  for (const s of p.stools) if (s.bed) for (const [a, b, c, d, e, f] of s.bed.boxes) put(new THREE.BoxGeometry(d - a, e - b, f - c), 'stool', { stool: s }).position.set((a + d) / 2, (b + e) / 2, (c + f) / 2); else put(new THREE.CylinderGeometry(s.wide ? .36 : .27, s.wide ? .36 : .24, s.tall ? .95 : .5, 12), 'stool', { stool: s, set: s.set }).position.set(s.x, s.y + (s.tall ? .3 : .08), s.z); // tall: a bench, so you can point at its back over the table
  for (const L of new Set(p.stools.map((s) => s.lie).filter(Boolean))) for (const end of L.ends) { const { p: at, size, ry } = end.hit, m = put(new THREE.BoxGeometry(...size), 'lie', { lie: L, end, set: p.stools.find((s) => s.lie === L).set }); m.position.set(...at); m.rotation.y = ry; }
  for (const d of p.doors) { const [a, b, c, e, f, g] = d.box, size = new THREE.Vector3(e - a, f - b, g - c); put(new THREE.BoxGeometry(...size), 'door', { door: d, size }).position.set((a + e) / 2, (b + f) / 2, (c + g) / 2); }
  for (const m of p.dialBoards || []) { m.userData.kind = 'dial'; p.hits.push(m); }
  if (p.def.lift) { liftButtons(p); const { up, down } = p.def.lift, go = up || down; if (go) ways(p, ['lift', ''].map((how) => () => { press(); board(go, how); })); }
  if (p.def.secret) secretDoor(p);
  if (p.def.gate) doubleDoors(p);
  if (p.def.swing) between.fit(p);
  if (p.def.trap) trapHits(p);
  if (p.def.rain) p.rain = rain(p, { still: () => calm.matches });
  if (p.def.fridge) p.fridge = fridge(p, { say, over, calm, things, held: (t) => [...hands.map((h) => h.c), camera].some((c) => things.of(c) === t) });
  if (p.def.roll) p.roll = roll(p, { say, over, calm, tele: () => tele, away: () => wall?.away(), near: ([a, b, c, d]) => { if (room !== p) return false; const h = camera.getWorldPosition(head); return h.x > a - .2 && h.x < c + .2 && h.z > b - .2 && h.z < d + .35; }, shown: (down) => { if (down) wall?.begin(); tele?.glass.material.color.setScalar(down ? .06 : 1); } }); // the television goes dark behind it
  if (name === 'rec') tele = television(p, { say, camera, session: () => renderer.xr.getSession(), flat: () => !renderer.xr.isPresenting, quiet: () => { music?.quiet(); wall?.away(); }, choose: chooseGame, begun, wave: (w, rate) => onlook.wave(w, rate) });
  if (name === 'rec') cab = cabinet(p, { say, camera, session: () => renderer.xr.getSession(), flat: () => !renderer.xr.isPresenting, loud: () => tele.loud, begun, blip: (what, n) => onlook.blip(what, n), stand: (spot) => onFeet(spot, -.42) });
  if (name === 'rec') texts = textLamp(p, { say, camera, still: () => calm.matches });
  if (p.def.hatch) fitHatch(p);
  for (const { p: at, size, ry, to } of p.def.ladders || []) { const m = put(new THREE.BoxGeometry(...size), 'ladder', { to, size: new THREE.Vector3(...size) }); m.position.set(...at); m.rotation.y = ry; }
  if (name === 'island') podium = makeStand(p, friends, yours, { near: (q) => !!withMe(q.no), joinThem, still: () => calm.matches });
  if (name === 'office') for (const o of p.def.otters) things.add(otter(o.name), { place: p, at: o.p, ry: o.ry, kind: 'keepsake', r: o.name === 'big' ? .075 : .045, tall: .145 }).id = `otter-${o.name}`;
  if (name === 'bar') {
    bar = p; p.menu.userData.kind = 'menu'; p.hits.push(p.menu, ...p.sheets); p.menu.add(glowRow); glowRow.renderOrder = 51;
    music = makeMusic(p.player, { say, hushVideo: () => wall?.hush(), ask: (what) => duet.ask(what) }); duet = makeDuet({ friends, music, say, parcel, kin: akin }); wall = makeWall(p, { say, quietMusic: () => music.quiet(), ask: (what) => matinee.ask(what), along: () => matinee?.along(), cinema, desk: () => showing }); matinee = makeMatinee({ friends, parcel, kin: akin, wall, near: (p) => !!withMe(p.no) && (room === bar || !!room.roll?.down), say }); p.hits.push(p.strip, p.player); showing = meeting(p, { wall, mac: () => computer, crowd: { get all() { return friends.all.map((q) => ({ id: q.no, name: q.name, near: !!withMe(q.no), can: q.can.includes('desk') })); }, send: (id, m) => friends.send(m, id) }, inBar: () => room === bar, unveil: () => { if (p.cover.down) p.cover.press(); }, say }); p.cover = makeCover(p, images.poster, { say, over, calm, hide: () => wall.away(), done: freshen }); p.remote = makeRemote(p.player, wall, { unveil: () => { if (p.cover.down) p.cover.press(); } }); p.hits.push(p.remote.tabs);
    function freshen() { if (room !== p) return; mine.hide(); mark.visible = glowRow.visible = false; p.look?.(); } // what is polished reflects the change
    p.setting = rearrange(p, { say, over, calm, things, held: things.held, done: freshen, meanwhile: aroundYou, async ready(plan) { await Promise.race([p.fetchLight(p.mood, plan), wait(4000)]); return p.hasLight(p.mood, plan); } });
    bottles(p, things, { say });
    { const [x, y, z] = PLAYER.p, size = new THREE.Vector3(PLAYER.w + .16, PLAYER.h + .16, .08), post = put(new THREE.BoxGeometry(...size), 'post', { size }); post.position.set(x, y, z + .04); post.rotation.x = -PLAYER.tip; } // the back of the music screen: press it, from a seat or wherever you are, and you stand behind the bar in front of it
    const c = makeCard(); card = { ...c, mesh: new THREE.Mesh(new THREE.PlaneGeometry(.64, .48), new THREE.MeshBasicMaterial({ map: c.map })) }; card.mesh.position.set(.56, 1.36, -2.3); card.mesh.visible = false; card.mesh.userData = { kind: 'card', size: [.64, .48] }; p.group.add(card.mesh);
  }
  if (name === 'berth') { const { p: at, size } = p.def.lamp; put(new THREE.BoxGeometry(...size), 'lamp', { size: new THREE.Vector3(...size) }).position.set(...at); p.lamp = { on: false }; }
  for (const [wire, { p: at, size }] of Object.entries(p.def.lamps || {})) put(new THREE.BoxGeometry(...size), 'lamp', { wire, size: new THREE.Vector3(...size) }).position.set(...at);
  p.felt = feel(p); p.bins = bins(p); p.cheer = cheer(p); p.clocks = clocks(p); p.thanks = thanks(p); p.framed = framed(p, images);
  if (name === 'office') p.keys = pianoKeys(p); if (!['burrow', 'ride', 'dive'].includes(name)) p.cut = split(p.group, ['books', 'cases'].map((k) => p.group.getObjectByName(k)), ['bar', 'office'].includes(name) && { cells: FAR, apart: (m) => shelved(p, m) }); // the way down and the way up are looked at from one spot. Books come and go with the visitor's shelf. The open sea is cut up already (`tiled` in thin.js)
  if (name === 'island') playIsland(p); // after the cutting up, because all of it moves
  const shown = room?.group.visible; if (room) room.group.visible = false; p.group.visible = true; scene.updateMatrixWorld(true); p.shine(renderer, scene); p.clocks.polish(); p.group.visible = false; if (room) room.group.visible = shown; if (hidden.has(name)) hidden.finish(p);
  if (!records && music && places.pit) records = makeRecords(places.pit, { music, say, calm });
  if (name === 'pit') { const menu = MENU.sections.flatMap((s) => s.drinks); [[0, 'coupe'], [2, 'rocks']].forEach(([i, glass], k) => { const d = menu.find((q) => q.glass === glass) || menu[0]; Object.assign(things.add(makeDrink(d, p.env), { place: p, at: p.def.drinks[i], r: .042, tall: .15 }), { id: `glass-${k}`, drink: menu.indexOf(d) }); }); } // a drink left on two of the tables
  if (name === 'office') { computer = makeComputer(p, { say, keyboard: { get can() { return mixed && renderer.xr.isPresenting; }, get open() { return realDesk.open && realDesk.room === room; }, get adjusting() { return realDesk.adjusting; }, adjust: () => { realDesk.adjust(); computer.draw(); }, press: seeKeyboard, shut: () => realDesk.shut() } }); { const { position: m, quaternion } = p.monitor, out = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion); officeKeys = [m.x + out.x * .565, .812, m.z + out.z * .565, Math.atan2(out.x, out.z)]; realDesk.fit(...keySpot()); } if (room === p) computer.moved(name); }
  if (!table && computer && bar) table = tableMac(bar, computer, { seated: () => (room === bar ? seat : null), inBar: () => room === bar, still: () => calm.matches, shut: () => { if (realDesk.open) { realDesk.shut(); computer.draw(); } } });
  if (!cds && music && places.rec) cds = cdPlayer(places.rec, music, { over, still: () => calm.matches });
  if (!deck && music && places.office) { deck = makeDeck(places.office, music); piano = pianola(places.office, places.office.keys, music, { say }); }
  if (hidden.has(name) && room === p) hidden.enter(name);
  return p;
}

async function start() {
  porch = makePorch(renderer, { icon, seal: sealUrl, ready: () => inside, go: (s) => enter(false, s) }); renderer.setAnimationLoop(every);
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const letters = (...f) => document.fonts.load(...f).catch((e) => console.warn(e)); // without one the signs are plainer, which is no reason to stay away
  const [seal, oym, poster, bartender] = await Promise.all([load(sealUrl), load(oymUrl), load(posterUrl), load(bartenderUrl), openLights(), openOtters(), ...['400 40px "Diplomata SC"', '400 40px "Special Elite"', '400 40px Lato', 'italic 400 40px Lato', '700 40px Lato', 'italic 700 40px Lato', '900 40px Lato'].map((f) => letters(f)), letters('900 40px Lato', 'ō')]); images = { seal, oym, poster, bartender };
  hidden = hiddenRoom({ scene, renderer, camera, places, images, over, calm, loose: (p) => things.things.filter((t) => t.place === p && !things.held(t)).map((t) => t.g) });
  await wait(30); // let the page paint before the island is put together
  lookCard(yours, $('look')); meetCard = makeMeetCard(friends, { near: (q) => !!withMe(q.no), joinThem, goToIsland(at) { wakeSound(); if (room.name !== 'island') { travel('island', at); return; } const [x, z] = room.spots.start; camera.getWorldPosition(head); if (at === 'guest' && Math.hypot(head.x - x, head.z - z) < .8) blink(() => goTo(...room.spots.guest)); } }); // a guest leaves the first spot free for whoever asked them over
  const asked = /^#\w+$/.test(location.hash) && document.querySelector(`#places [data-to="${location.hash.slice(1)}"]`)?.dataset.to || 'island', late = !meetCard.invited && LATE.includes(asked), first = meetCard.invited ? 'island' : late ? 'landing' : asked; arrive(first, meetCard.invited ? 'guest' : 'start'); document.body.classList.add('ready'); far = fetchLights().then(() => (lamps = true), (e) => { console.warn(e); return false; });
  for (const name of ['burrow', 'ride', 'landing', 'bar', 'pit', 'office', 'island', 'berth', 'well']) if (!places[name]) { await wait(60); makePlace(name); }
  document.querySelectorAll('#places button').forEach((b) => { b.disabled = false; b.onclick = () => travel(b.dataset.to); }); $('lights').onclick = () => light((room.mood + 1) % room.moodNames.length); $('tunes').onclick = () => { music.deaf(); records.show(); }; $('meet-open').hidden = !window.RTCPeerConnection; friends.attend(); if (meetCard.wanted) meetCard.open(true); document.body.classList.add('whole'); if (shelfNews()) say(shelfNews()); const ready = () => sheets.forEach((t) => renderer.initTexture(t)); ready(); freshShelf().then((s) => { ready(); if (s) say(s); }); // ready: the sheets of titles are big, so they go to the graphics chip now and not when a hidden door opens
  const last = async () => { await openHidden(); for (const name of ['rec', 'dive']) if (!places[name]) { await wait(60); makePlace(name); } }; if (await Promise.race([far, wait(8000)])) await last(); if (late && places[asked] && room.name === first) travel(asked); await setupVR(); far.then((ok) => { if (ok && !renderer.xr.isPresenting) last(); }); // the room behind the clock comes last. On a slow line nobody is kept waiting for it
}
setInterval(() => { if (!busy) holidayOver(); }, 60000);
export const app = { get fun() { return fun; }, get showing() { return showing; }, zip: () => zip(room), doorCard, chart, between, fingers, get porch() { return porch; }, pressLamp, fly, speed, every, get hidden() { return hidden; }, pour, yours, holiday, holidayOver, secretAt, useSecret, shutSecret, useGate, get ajar() { return ajar; }, set ajar(v) { ajar = v; }, renderer, scene, camera, rig, hands, mine, serve, goTo, travel, show: (n) => arrive(n, 'start'), places, get hits() { return room.hits; }, get busy() { return busy; }, get riding() { return riding; }, look: (y, p, e) => { yaw = y; pitch = p; if (e) camera.position.y = eye = e; }, get room() { return room; }, things, sit, lie, get seat() { return seat; }, get served() { return served; }, get card() { return card; }, get deck() { return deck; }, get piano() { return piano; }, get tele() { return tele; }, get cabinet() { return cab; }, get cds() { return cds; }, get texts() { return texts; }, trapAt, useTrap, shutTrap, get computer() { return computer; }, get table() { return table; }, realDesk, friends, shares, circle, parcel, akin, onlook, inFront, get duet() { return duet; }, get matinee() { return matinee; }, joinThem, takeSeat, get podium() { return podium; }, folk, nearby, withMe, get other() { return folk.values().next().value || null; }, rest, get held() { return held; }, get sheet() { return sheet; }, get wall() { return wall; }, get music() { return music; }, get records() { return records; } };
if (import.meta.env.DEV) window.bar = { app, frame, canStand, unpacked, THREE };
start().catch((e) => { console.error(e); const why = document.createElement('small'); why.textContent = String(e?.message || e).slice(0, 120); $('loading').replaceChildren('The island did not load. Refresh to try again.', why); }); // why: a headset has no console to look in, so the reason is on the page for whoever is asked to help
