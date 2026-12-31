import * as THREE from 'three';
import { canvas, texture } from './paint.js';
import { heap } from './cheer.js';
import { memory } from './link.js';
import { HIDDEN } from './worlds/bubble.js';

// The chart that opens when you poke your wristwatch: the island, and what lies under it, the way it all stands in the sea. Touch a place, or point at it and pull the trigger (or pinch), and you are there.
// Every friend who is with you is a coral button with the first letter of their name, at the place where they are. Press it, or that place, and you come out next to them.
// The hidden places are not on it until you have been in them yourself. After that they stay on it, in this browser.
// at: in the chart's own measures, where 1 is its rim. r: how big the button is.
const SPOTS = [
  { name: 'island', says: 'Island', at: [0, .7], icon: 'tree' },
  { name: 'landing', says: 'Lobby', at: [0, .16], icon: 'boat' },
  { name: 'bar', says: 'Bar', at: [-.46, .16], icon: 'glass' },
  { name: 'pit', says: 'Listening Room', at: [.46, .16], icon: 'record' },
  { name: 'office', says: 'Office', at: [-.37, -.44], icon: 'lamp' },
  { name: 'dive', says: 'Open Sea', at: [.37, -.44], icon: 'fish' },
  { name: 'well', says: 'Book Well', at: [-.69, -.2], icon: 'book', hidden: true, by: 'bar' },
  { name: 'berth', says: 'The Berth', at: [.69, -.2], icon: 'bed', hidden: true, by: 'pit' },
  { name: 'rec', says: 'Rec Room', at: [-.13, -.7], icon: 'game', hidden: true, by: 'office' },
  { name: 'shell', says: 'Mind Palace', at: [0, -.35], icon: 'bottle', hidden: true, by: 'office' },
].map((s) => ({ ...s, r: s.hidden ? .1 : .135 }));
const ROADS = [['island', 'landing'], ['landing', 'bar'], ['landing', 'pit'], ['bar', 'office'], ['landing', 'dive']], SEA = .4; // SEA: where the water starts
const AWAY = [.44, .68], ONWAY = [0, .4], BADGE = .085; // where a friend's button goes when they are somewhere you haven't found, and when they are between the island and the lobby
const FAR = .55, SIZE = .19, LIFT = .47, LAZY = .16; // how far from your eyes it hangs, how big it is there, how far above the watch (in radians), and how far it lets you turn before it comes along
const SHUT = 4, UNFOLD = .24, SEEN = .6, WALKED = 1.1, CLOSE = .07; // SHUT: how long it waits, in seconds, when you look at neither it nor the watch. UNFOLD: how long it takes to open. SEEN: how far from the middle of your view still counts as looking at it, in radians. WALKED: how far you can step away from it, and CLOSE: from how near a fingertip lights up a place, both in metres
const INK = '#12303f', GOLD = '#f0d396', CREAM = '#fbf6ec';

const ICON = { // drawn in a circle of radius 1, y down
  tree(g) { g.fillRect(-.09, -.1, .18, .62); for (const [x, y, r] of [[-.3, -.12, .27], [.3, -.12, .27], [0, -.34, .33]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, .55, .56, .11, 0, 0, 7); g.fill(); },
  boat(g, bg) { g.beginPath(); g.ellipse(0, .12, .62, .3, 0, 0, 7); g.fill(); g.fillRect(-.17, -.4, .34, .36); g.fillRect(.02, -.56, .08, .2); g.fillStyle = bg; for (const x of [-.32, 0, .32]) { g.beginPath(); g.arc(x, .1, .09, 0, 7); g.fill(); } },
  glass(g) { g.beginPath(); g.moveTo(-.46, -.42); g.lineTo(.46, -.42); g.quadraticCurveTo(.4, .06, 0, .08); g.quadraticCurveTo(-.4, .06, -.46, -.42); g.fill(); g.fillRect(-.045, 0, .09, .5); g.beginPath(); g.ellipse(0, .52, .28, .07, 0, 0, 7); g.fill(); },
  record(g, bg) { g.beginPath(); g.arc(0, 0, .6, 0, 7); g.fill(); g.strokeStyle = bg; g.lineWidth = .035; for (const r of [.48, .37]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.fillStyle = bg; g.beginPath(); g.arc(0, 0, .22, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, .05, 0, 7); g.fill(); },
  lamp(g) { g.beginPath(); g.moveTo(-.52, -.08); g.quadraticCurveTo(-.44, -.5, 0, -.5); g.quadraticCurveTo(.44, -.5, .52, -.08); g.fill(); g.fillRect(-.045, -.1, .09, .56); g.beginPath(); g.ellipse(0, .5, .32, .09, 0, 0, 7); g.fill(); g.fillRect(.25, -.08, .03, .26); },
  fish(g, bg) { g.beginPath(); g.moveTo(-.5, 0); g.quadraticCurveTo(-.05, -.46, .32, 0); g.quadraticCurveTo(-.05, .46, -.5, 0); g.fill(); g.beginPath(); g.moveTo(.2, 0); g.lineTo(.62, -.3); g.lineTo(.52, 0); g.lineTo(.62, .3); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(-.27, -.06, .06, 0, 7); g.fill(); },
  book(g) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .04, -.3); g.quadraticCurveTo(s * .3, -.48, s * .6, -.34); g.lineTo(s * .6, .34); g.quadraticCurveTo(s * .3, .2, s * .04, .38); g.fill(); } },
  bed(g) { g.fillRect(-.6, -.36, .1, .78); g.fillRect(.5, -.02, .1, .44); g.fillRect(-.6, .08, 1.2, .18); g.beginPath(); g.ellipse(-.28, -.03, .17, .1, 0, 0, 7); g.fill(); },
  game(g, bg) { g.beginPath(); g.roundRect(-.62, -.3, 1.24, .6, .26); g.fill(); g.fillStyle = bg; g.fillRect(-.42, -.05, .3, .1); g.fillRect(-.32, -.15, .1, .3); for (const [x, y] of [[.2, .06], [.4, -.06]]) { g.beginPath(); g.arc(x, y, .085, 0, 7); g.fill(); } },
  bottle(g, bg) { g.fillRect(-.1, -.62, .2, .3); g.beginPath(); g.arc(0, .14, .46, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(.1, .08, .2, 0, 7); g.fill(); },
};

const spotOf = (name) => (HIDDEN.includes(name) ? 'shell' : name);
export const initial = (name) => (Array.from(String(name || '').trim())[0] || '').toUpperCase(); // the letter on a friend's button

// deps: rig, camera; over the chart's head: where() is the room you are in, friends() is a list of { no, name, at, moving }, blocked(ray) is how far it is to a wall, go(name) and join(no) take you there, still() is whether less motion was asked for, ready(texture) sends a picture to the graphics chip
export function chart({ rig, camera, ready, where, friends, blocked, go, join, still, say }) {
  const kept = memory('runaway-anchor-found'), found = new Set(kept.get().split(',').filter((n) => SPOTS.some((s) => s.hidden && s.name === n))), shown = () => SPOTS.filter((s) => !s.hidden || found.has(s.name)), of = (name) => shown().find((s) => s.name === spotOf(name));
  const W = 1024, [c, g] = canvas(W, W), map = texture(c), group = new THREE.Group(), face = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ map, fog: false })), px = (v) => v * W / 2;
  const h = heap(); h.add(new THREE.TorusGeometry(1.01, .032, 10, 72), 0xe2ad48); h.add(new THREE.TorusGeometry(.965, .008, 6, 72), 0x8a5a22); h.add(new THREE.CircleGeometry(1, 48).rotateY(Math.PI), 0x7a4526, new THREE.Matrix4().makeTranslation(0, 0, -.01)); // a brass rim, and a wooden back
  const rim = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), ring = (r0, r1, color) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40), new THREE.MeshBasicMaterial({ color, fog: false })); m.visible = false; return m; }, lit = ring(1.03, 1.17, 0xffffff), here = ring(1.03, 1.12, 0xe4573a);
  const badges = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.CircleGeometry(BADGE, 28), new THREE.MeshBasicMaterial({ transparent: true, fog: false }))), badge = badges[0], note = new THREE.Mesh(new THREE.PlaneGeometry(.5, .1), new THREE.MeshBasicMaterial({ transparent: true, fog: false })); // the friends' buttons, and what it says when one of them is somewhere you haven't found
  group.add(face, rim, here, lit, ...badges, note); here.position.z = .004; lit.position.z = .006; note.position.z = .012; note.visible = false; for (const b of badges) { b.position.z = .014; b.visible = false; } group.visible = false; group.name = 'chart'; rig.add(group); for (const m of group.children) m.renderOrder = 60;

  function paint() { // only when a hidden place has been found
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2); const at = ([x, y]) => [px(x), -px(y)], sea = -px(SEA);
    { const q = g.createLinearGradient(0, -W / 2, 0, sea); q.addColorStop(0, '#2c4560'); q.addColorStop(.55, '#7d5f62'); q.addColorStop(1, '#d08a55'); g.fillStyle = q; g.fillRect(-W / 2, -W / 2, W, W); } // the sky, at sunset
    { const q = g.createLinearGradient(0, sea, 0, W / 2); q.addColorStop(0, '#2b7480'); q.addColorStop(.4, '#17495c'); q.addColorStop(1, '#0a2233'); g.fillStyle = q; g.beginPath(); g.moveTo(-W / 2, W / 2); for (let x = -W / 2; x <= W / 2; x += 8) g.lineTo(x, sea + Math.sin(x / 26) * 5); g.lineTo(W / 2, W / 2); g.fill(); g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); for (let x = -W / 2; x <= W / 2; x += 8) g.lineTo(x, sea + Math.sin(x / 26) * 5); g.stroke(); }
    { g.fillStyle = '#c79a5c'; g.beginPath(); g.moveTo(-px(.34), sea + 4); g.quadraticCurveTo(-px(.12), sea - px(.14), 0, sea - px(.15)); g.quadraticCurveTo(px(.12), sea - px(.14), px(.34), sea + 4); g.fill(); g.fillStyle = '#22606c'; g.beginPath(); g.moveTo(-px(.34), sea + 6); g.quadraticCurveTo(-px(.1), sea + px(.05), -px(.05), sea + px(.16)); g.lineTo(px(.05), sea + px(.16)); g.quadraticCurveTo(px(.1), sea + px(.05), px(.34), sea + 6); g.fill(); } // the island, above the water and below
    g.strokeStyle = 'rgba(240,211,150,.16)'; g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const y = px(-.62 - i * .075 + .02 * (i % 2)); g.beginPath(); for (let x = -W / 2; x <= W / 2; x += 10) g.lineTo(x, -y + Math.sin(x / 120 + i * .8) * 18 - Math.cos(x / 210) * 24); g.stroke(); } // lines of depth, as on a sea chart
    g.strokeStyle = 'rgba(240,211,150,.6)'; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, l = i % 6 ? 10 : 20; g.lineWidth = i % 6 ? 2.5 : 5; g.beginPath(); g.moveTo(Math.sin(a) * 490, Math.cos(a) * 490); g.lineTo(Math.sin(a) * (490 - l), Math.cos(a) * (490 - l)); g.stroke(); }
    const all = shown(), by = (n) => all.find((s) => s.name === n); g.strokeStyle = 'rgba(251,246,236,.62)'; g.lineWidth = 5; g.setLineDash([3, 13]); g.lineCap = 'round'; for (const [a, b] of [...ROADS, ...all.filter((s) => s.by).map((s) => [s.by, s.name])]) { g.beginPath(); g.moveTo(...at(by(a).at)); g.lineTo(...at(by(b).at)); g.stroke(); } g.setLineDash([]);
    for (const s of all) {
      const r = px(s.r), bg = s.hidden ? '#1d5a66' : GOLD, ink = s.hidden ? GOLD : INK; g.save(); g.translate(...at(s.at)); g.shadowColor = 'rgba(4,16,24,.6)'; g.shadowBlur = 16; g.shadowOffsetY = 5; g.fillStyle = bg; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = s.hidden ? GOLD : CREAM; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r - 3, 0, 7); g.stroke(); g.scale(r, r); g.fillStyle = ink; ICON[s.icon](g, bg); g.restore();
      const [x, y] = at(s.at); g.font = `700 ${s.hidden ? 36 : 42}px Lato, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(8,30,42,.75)'; g.fillStyle = CREAM; g.strokeText(s.says, x, y + r + 9); g.fillText(s.says, x, y + r + 9);
    }
    map.needsUpdate = true;
  }
  const letters = {}, letter = (l) => (letters[l] ||= (() => { const [c, g] = canvas(128, 128); g.translate(64, 64); g.fillStyle = CREAM; g.beginPath(); g.arc(0, 0, 63, 0, 7); g.fill(); g.fillStyle = '#d9472b'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.fillStyle = CREAM; if (l) { g.font = '900 76px Lato, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(l); g.fillText(l, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); } else { g.beginPath(); g.arc(0, -15, 15, 0, 7); g.fill(); g.beginPath(); g.arc(0, 32, 27, Math.PI, 0); g.fill(); } return texture(c); })()); // with no name to go by, a head and shoulders
  function hint() { const [c, g] = canvas(340, 68); g.font = 'italic 400 42px Lato, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(8,30,42,.75)'; g.fillStyle = CREAM; g.strokeText('somewhere hidden', 170, 34); g.fillText('somewhere hidden', 170, 34); note.material.map = texture(c); note.material.needsUpdate = true; }

  let open = false, k = 0, away = 0, pointed = false, stale = true, mates = [], near = null; const was = []; // near: what a fingertip is about to touch. was: how far in front of it each one was
  const eye = new THREE.Vector3(), to = new THREE.Vector3(), aim = new THREE.Vector3(), tilt = new THREE.Vector3(), q = new THREE.Quaternion(), rel = new THREE.Vector3(), ray = new THREE.Ray(), look = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), goal = { p: new THREE.Vector3(), s: SIZE, set: false }; // rel: a place seen from rig
  function hang(watch) { // up in front of you, over the watch, and nearer if there is a wall
    rel.copy(watch); rig.worldToLocal(rel); eye.copy(camera.position); to.copy(rel).sub(eye).normalize(); tilt.crossVectors(to, UP); if (tilt.lengthSq() < 1e-4) tilt.set(1, 0, 0); to.applyAxisAngle(tilt.normalize(), Math.min(LIFT, Math.max(0, 1.2 - Math.asin(to.y))));
    if (goal.set && aim.copy(goal.p).sub(eye).normalize().angleTo(to) < LAZY && Math.abs(goal.p.distanceTo(eye) - goal.far) < .08) return;
    if (!goal.set) { ray.origin.copy(camera.getWorldPosition(ray.origin)); ray.direction.copy(to).transformDirection(rig.matrixWorld); goal.far = Math.max(.26, Math.min(FAR, blocked(ray) - .06)); goal.s = SIZE * goal.far / FAR; } goal.p.copy(eye).addScaledVector(to, goal.far);
  }
  const ROUND = [[.85, .72], [.85, -.72], [-.85, .72], [-.85, -.72]]; // where the buttons of friends who are in one place sit round it
  function mark() { // where you are, and where your friends are
    const s = of(where()); here.visible = !!s; if (s) { here.position.set(...s.at, .004); here.scale.setScalar(s.r); }
    mates = friends().slice(0, badges.length); note.visible = false; const many = new Map(), nth = (k) => { const n = many.get(k) || 0; many.set(k, n + 1); return n; };
    badges.forEach((b, i) => {
      const m = mates[i]; b.visible = !!m; if (!m) return; const l = letter(initial(m.name)); if (b.material.map !== l) { b.material.map = l; b.material.needsUpdate = true; } const f = of(m.at); m.spot = f;
      if (f) { const [x, y] = ROUND[nth(f.name)]; b.position.set(f.at[0] + f.r * x, f.at[1] + f.r * y, .014); } else if (m.moving) b.position.set(ONWAY[0] + nth('way') * BADGE * 2.2, ONWAY[1], .014); else { if (!note.material.map) hint(); b.position.set(AWAY[0] - nth('away') * BADGE * 2.2, AWAY[1], .014); note.position.set(AWAY[0], AWAY[1] - .145, .012); note.visible = true; }
    });
  }
  function under(x, y) { // what is at this place on it
    const b = badges.filter((q) => q.visible).map((q) => ({ q, d: Math.hypot(q.position.x - x, q.position.y - y) })).sort((a, b) => a.d - b.d)[0]; if (b?.d < BADGE * 1.15) return { mate: mates[badges.indexOf(b.q)] }; const s = shown().map((s) => ({ s, d: Math.hypot(s.at[0] - x, s.at[1] - y) / s.r })).sort((a, b) => a.d - b.d)[0]; return s.d < 1.45 ? { spot: s.s } : {};
  }
  const me = {
    get near() { return near; },
    group, found, spots: shown, badge, badges, initial,
    get open() { return open; },
    get at() { return Object.fromEntries(shown().map((s) => [s.name, group.localToWorld(new THREE.Vector3(...s.at, 0))])); },
    been(name) { const s = SPOTS.find((q) => q.name === spotOf(name)); if (s?.hidden && !found.has(s.name)) { found.add(s.name); kept.set([...found].join()); stale = true; } if (stale) { stale = false; paint(); ready(map); } }, // you have come into a room. It is dark at that moment, so painting holds nothing up
    shut(now = false) { open = false; near = null; was.length = 0; if (now) { k = 0; group.visible = false; goal.set = false; } },
    // every frame. may: nothing else is going on. poked: a finger has just come down on the watch. reading: you are looking at that. watch: where it is
    tick(dt, { may, poked, reading, watch }) {
      if (!may) { me.shut(); } else if (poked) { if (open) me.shut(); else { open = true; away = 0; goal.set = false; } } else if (open) { rel.copy(group.position).sub(camera.position); const far = rel.length(), seen = rel.angleTo(to.set(0, 0, -1).applyQuaternion(camera.quaternion)) < SEEN; away = reading || pointed || near || seen ? 0 : away + dt; if (away > SHUT || far > WALKED) me.shut(); }
      pointed = false; const opened = open && !goal.set; if (open && (reading || !goal.set)) { hang(watch); if (opened) { group.position.copy(rel); goal.set = true; } } k = still() ? (open ? 1 : 0) : Math.max(0, Math.min(1, k + (open ? dt : -dt * 1.6) / UNFOLD)); group.visible = k > 0; if (!k) { goal.set = false; lit.visible = false; return false; }
      if (still() && opened) group.position.copy(goal.p); group.position.lerp(goal.p, 1 - Math.exp(-dt * 13)); group.scale.setScalar(Math.max(.001, goal.s * k * (2 - k))); look.lookAt(camera.position, group.position, UP); group.quaternion.slerp(q.setFromRotationMatrix(look), opened ? 1 : 1 - Math.exp(-dt * 13)); group.updateMatrixWorld(true); mark(); return opened;
    },
    // what a pointer is on: a place, a friend, or only the chart
    find(rc) {
      if (!open || k < .6) return null; const hit = rc.intersectObject(face, false)[0]; if (!hit) return null; pointed = true; const p = group.worldToLocal(to.copy(hit.point)); return { kind: 'chart', h: hit, u: under(p.x, p.y) };
    },
    // every frame: the fingertips of the other hand. One that comes close lights up what is under it, and one that goes through the face from the front presses it
    touch(tips) {
      near = null; if (!open || k < 1) { was.length = 0; return; } let best = CLOSE, hit = null;
      tips.forEach((t, i) => { const p = group.worldToLocal(to.copy(t)), z = p.z * goal.s, on = Math.hypot(p.x, p.y) < 1, before = was[i]; was[i] = on ? z : NaN; if (!on) return; if (before > 0 && z <= 0) hit ||= under(p.x, p.y); if (z > -.03 && z < best) { best = z; near = under(p.x, p.y); } }); was.length = tips.length;
      if (hit) me.press(hit);
    },
    point(u) { u = near || u; const i = u?.mate ? mates.findIndex((q) => q.no === u.mate.no) : -1, m = i >= 0 ? { at: badges[i].position.toArray(), r: BADGE, z: .018 } : u?.spot; lit.visible = !!m; if (m) { lit.position.set(m.at[0], m.at[1], m.z || .006); lit.scale.setScalar(m.r); } },
    press(u) { if (!u.mate && !u.spot) return; const mate = u.mate ? mates.find((q) => q.no === u.mate.no) || u.mate : mates.find((q) => q.spot === u.spot); if (u.mate || (mate && spotOf(where()) !== u.spot.name)) { if (mate.moving) { say('They are on their way. Try it again in a moment.'); return; } if (spotOf(mate.at) === spotOf(where())) { say('They are right here.'); return; } me.shut(); join(mate.no); return; } if (spotOf(where()) === u.spot.name) { say('You are here.'); return; } me.shut(); go(u.spot.name); },
  };
  return me;
}
