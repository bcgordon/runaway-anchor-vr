import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { pretty, tidy, whole } from './link.js';
import { LONG } from './meet.js';
import { drawLooks } from './picker.js'; import { where, moving } from './together.js'; import { heap } from './cheer.js'; import { under } from './bins.js';

// The places you can have a friend over from: the small screen on the post on the island, beside where you land, and a card on the page. Both show the same thing.
// In a headset there is also a small card that comes up in front of you when somebody rings and you are not at the post (`doorstep`).
const W = 1120, H = 840, site = () => `${location.host}${location.pathname.replace(/[^/]*$/, '')}`.replace(/^www\./, '').replace(/\/$/, '');
const who = (p) => p?.name || 'Your friend', DOOR = 'Let them in? You start together, on the island.', ADAY = 86400000;
const apart = (M, near) => (M.last && !near() ? `They are ${where(M.last.p)}.` : ''), TOGETHER = 'You see and hear each other whenever you are in the same place. Music and films that one of you puts on are for both.'; // near: whether they are where you are
const ago = (at) => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / ADAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); }; // when a friend was last here
// Friends with no name, or the same one, are told apart by when they were here
const names = (all) => all.map((m) => (m.name && all.filter((q) => q.name === m.name).length === 1 ? m.name : `${m.name || 'A friend'}, ${ago(m.at)}`));
const KEYS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], CODE = '23456789ABCDEFGHJKMNPQRSTVWXYZ', NAME = 24; // CODE: what a code is made of. The other keys stay where they are and do nothing, so that the rest are where you look for them

// The post: weathered wood with a rope round it, a brass edge round the screen, and a ship's bell that swings when somebody is at the door.
// It is made as you arrive and is not in the baked light, so moving it takes no bake. It takes the light of the spot where it stands.
const SPOT = { x: -1.75, z: 14.7, high: 1.13, tip: -.5, w: .62, h: .465 }, OAK = 0x8a6a48, PALE = 0x9a7a55, BRASS = 0xc99a45, ROPE = 0xb9a27a;
function post(place) {
  const { x, z, high, tip, w, h } = SPOT, y = place.ground(x, z), [sx, sz] = place.def.spots.start, g = new THREE.Group(), wood = heap(), bell = heap(), at = (px, py, pz, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(px, py, pz), board = new THREE.Matrix4().makeRotationX(tip).setPosition(0, high, 0), on = (px, py, pz) => board.clone().multiply(at(px, py, pz));
  g.name = 'post'; g.position.set(x, y, z); g.rotation.y = Math.atan2(sx - x, sz - z); place.group.add(g);
  wood.add(new THREE.CylinderGeometry(.045, .062, high + .28, 9, 6), OAK, at(0, (high - .34) / 2, -.05, 0, .02), (p) => .75 + .25 * Math.min(1, Math.max(0, p.y) / .5)); for (let i = 0; i < 5; i++) wood.add(new THREE.TorusGeometry(.057, .0085, 6, 22).rotateX(Math.PI / 2), ROPE, at(0, .62 + i * .0165, -.05, .05, .03 * (i % 2 ? 1 : -1)));
  for (let i = 0; i < 4; i++) wood.add(new THREE.BoxGeometry(w + .07, (h + .07) / 4 - .004, .026), i % 2 ? OAK : PALE, on(0, ((i + .5) / 4 - .5) * (h + .07), -.022)); wood.add(new THREE.BoxGeometry(w + .018, h + .018, .012), BRASS, on(0, 0, -.006)); for (const a of [-1, 1]) for (const b of [-1, 1]) wood.add(new THREE.SphereGeometry(.008, 8, 6), BRASS, on(a * (w / 2 + .022), b * (h / 2 + .022), -.007));
  const X = w / 2 + .1, Y = high + .34; wood.add(new THREE.CylinderGeometry(.017, .024, high + .46, 7, 5), OAK, at(w / 2 + .035, (high + .38) / 2 - .04, -.13, 0, .015), (p) => .75 + .25 * Math.min(1, Math.max(0, p.y) / .5)); wood.add(new THREE.CylinderGeometry(.009, .009, .14, 8), BRASS, at(X - .035, Y + .015, -.13, 0, Math.PI / 2)); // the pole beside it, and the arm the bell hangs from
  bell.add(new THREE.LatheGeometry([[.0, -.012], [.016, -.014], [.03, -.03], [.036, -.06], [.043, -.088], [.058, -.106], [.055, -.106], [.036, -.08], [.0, -.03]].map(([r, q]) => new THREE.Vector2(r, q)).reverse(), 26), BRASS); bell.add(new THREE.TorusGeometry(.012, .004, 6, 14), BRASS); bell.add(new THREE.SphereGeometry(.011, 10, 8), 0x4a4038, at(0, -.108, 0));
  const spot = new THREE.Vector3(x, y + high, z), lit = (q, to) => { const m = new THREE.Mesh(q.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.spot = spot; place.tint?.(m); m.material.color.copy(place.tone(spot)); to.add(m); return m; }, swing = new THREE.Group(); swing.position.set(X, Y, -.13); g.add(swing); lit(wood, g); lit(bell, swing); for (const [r, a, b] of [[.34, 0, -.05], [.17, w / 2 + .05, -.13]]) { const dark = new THREE.Mesh(new THREE.PlaneGeometry(r, r).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: under(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); dark.position.set(a, .016, b); dark.renderOrder = 1; g.add(dark); } place.solids.push([x - .2, z - .2, x + .2, z + .2]);
  return { g, swing };
}

export function stand(place, M, L, { near, joinThem, still = () => false }) {
  const { high, tip, w, h } = SPOT, { g, swing } = post(place), ui = panel(W, H), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ui.map })); mesh.position.set(0, high, 0); mesh.rotation.x = tip; mesh.translateZ(.002); mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; g.add(mesh); place.hits.push(mesh);
  let mode = '', typed = '', big = true, rung = 1e9; L.onChange(() => { if (mode === 'looks') draw(); }); // mode: what you are busy with, before anybody is here: looks, code, name or forget
  const go = (to) => { mode = to; typed = to === 'name' ? M.name : ''; big = !typed || typed.endsWith(' '); if (to === 'looks') L.snap(); draw(); };
  const knock = async () => { if (!whole(typed, LONG)) return; const c = typed; go(''); await M.join(c); };
  function type(k) { if (mode === 'code') { typed = tidy(typed + k, LONG); draw(); return; } if (typed.length < NAME) typed = `${typed}${big ? k : k.toLowerCase()}`.replace(/^ +| {2,}/g, (s) => (s.length > 1 && typed ? ' ' : '')); big = !typed || typed.endsWith(' '); M.rename(typed); draw(); }
  const back = () => { typed = typed.slice(0, -1); if (mode === 'name') { big = !typed || typed.endsWith(' '); M.rename(typed); } draw(); };
  function drawKeys() {
    const code = mode === 'code'; ui.text(code ? 'Type your friend’s code' : 'What should friends call you?', 40, 92, { size: 54, weight: 900, max: 800 }); ui.button(code ? 'Back' : 'Done', W - 240, 36, 200, 92, () => go(''), { size: 46, on: !code }); ui.box(40, 156, W - 80, 136, INK.navy, 16);
    if (code) [...Array(LONG)].forEach((_, i) => { const x = 116 + i * 94 + (i >= LONG / 2 ? 44 : 0); ui.box(x - 36, 260, 72, 6, i < typed.length ? INK.gold : INK.lift, 3); if (typed[i]) ui.text(typed[i], x, 244, { size: 84, weight: 900, align: 'center', color: INK.gold }); }); else ui.text(typed ? `${typed}${typed.length < NAME ? '|' : ''}` : '|', W / 2, 246, { size: 72, weight: 900, align: 'center', color: INK.gold, max: W - 120 });
    KEYS.forEach((r, i) => { const y = 322 + i * 126, key = (label, c, n, f, o = {}) => ui.button(label, 40 + c * 104, y, n * 104 - 10, 114, f, { size: label.length > 1 ? 40 : 60, ...o }); [...r].forEach((c, j) => { if (code && !CODE.includes(c)) { ui.text(c, 40 + j * 104 + 47, y + 78, { size: 60, align: 'center', color: INK.lift }); return; } key(!code && !big ? c.toLowerCase() : c, j, 1, () => type(c)); }); if (i === 2) key('Del', 9, 1, back); if (i === 3) { if (code) key('Knock', 7, 3, whole(typed, LONG) ? knock : null, { size: 56, on: whole(typed, LONG) }); else { key('Aa', 7, 1, () => { big = !big; draw(); }, { on: big, size: 50 }); key('Space', 8, 2, () => type(' ')); } } });
  }
  function drawIdle(title, small, { note }) {
    const all = M.mates, called = names(all), off = mode === 'forget', y0 = 592; title(all.length ? (off ? 'Forget a friend' : 'Ring a friend') : 'Have a friend over', all.length ? 104 : 140);
    if (all.length) { small(off ? 'They can’t ring you until you meet with a code again.' : note || 'If they are in the app, they hear a bell and can let you in.', 172, { size: 40, color: note && !off ? INK.gold : INK.soft }); all.forEach((m, i) => { const wide = all.length === 1, x = wide ? W / 2 - 330 : i % 2 ? W / 2 + 10 : 40, y = 268 + (i >> 1) * 104 + (all.length < 3 ? 60 : 0); ui.button(called[i], x, y, wide ? 660 : W / 2 - 50, 92, () => { if (off) { M.forget(m.key); go(M.mates.length ? 'forget' : ''); } else M.ring(m.key); }, { size: 50, on: !off }); }); }
    else { const y = small('They can come from a laptop or from a headset. You start together on the island, and can go through all the rooms.', 240); small(note || 'Once you have met, you can ring each other without a code.', y + 26, note ? { color: INK.gold } : {}); }
    if (off) { ui.button('Done', W / 2 - 225, y0 + 60, 450, 110, () => go(''), { size: 50, on: true }); return; }
    ui.button('Invite a friend', 40, y0, 510, 108, () => M.invite(), { size: 52, on: !all.length }); ui.button('I have a code', 570, y0, 510, 108, () => go('code'), { size: 52 });
    const row = [['How I look', () => go('looks')], [M.name ? `I’m ${M.name}` : 'My name', () => go('name')], ...(all.length ? [['Forget…', () => go('forget')]] : [])], n = row.length, wide = (1040 - 20 * (n - 1)) / n; row.forEach(([label, f], i) => ui.button(label, 40 + i * (wide + 20), y0 + 124, wide, 92, f, { size: 42 }));
  }
  function draw() {
    const mid = W / 2, title = (s, y = 170, color = INK.cream) => ui.text(s, mid, y, { size: 76, weight: 900, align: 'center', color, max: W - 80 }), small = (s, y, o = {}) => ui.lines(s, mid, y, W - 100, { size: 46, align: 'center', color: INK.soft, ...o }), two = (a, f, b, k, y = H - 170) => { ui.button(a, mid - 470, y, 450, 120, f, { size: 50, on: true }); ui.button(b, mid + 20, y, 450, 120, k, { size: 50 }); };
    ui.clear(INK.deep); const { status, knock: caller, friend, note, micNote, muted, mic } = M; if (status !== 'idle' && mode !== 'looks') mode = '';
    if (caller) { title(`${who(caller)} is at the door.`, 250, INK.gold); small(DOOR, 350); two('Let them in', () => M.letIn(), 'Not now', () => M.turnAway()); ui.done(); return; }
    if (mode === 'looks') { drawLooks(ui, L, () => go('')); ui.done(); return; }
    if (mode === 'code' || mode === 'name') { drawKeys(); ui.done(); return; }
    if (status === 'idle') drawIdle(title, small, M);
    if (status === 'open') { small('In a headset, your friend presses I have a code, here on the island. On a laptop, it’s Meet a friend on this page:', 84, { size: 40, color: INK.cream }); ui.text(site(), mid, 222, { size: 50, weight: 900, align: 'center', color: INK.gold, max: W - 60 }); small('Then they type:', 318, { color: INK.cream }); ui.text(pretty(M.code, LONG), mid, 456, { size: 124, weight: 900, align: 'center', color: INK.gold, max: W - 60 }); small(micNote || note || 'Waiting for a knock…', 556); ui.button('Close the invitation', mid - 500, H - 170, 560, 120, () => M.leave(), { size: 50 }); ui.button('How I look', mid + 90, H - 170, 410, 120, () => go('looks'), { size: 50 }); }
    if (status === 'knocking' || status === 'joining' || status === 'lost') { title(status === 'joining' ? 'Opening the door…' : status === 'lost' ? 'Lost touch' : M.ringing ? `Ringing ${who(M.ringing)}` : 'At the door'); const y = small(note, 290); if (micNote) small(micNote, y + 24, { size: 40 }); ui.button('Never mind', mid - 225, H - 170, 450, 120, () => M.leave(), { size: 50 }); }
    if (status === 'here') { title(`${who(friend)} is here.`, 190, INK.gold); small(micNote || (apart(M, near) || (muted ? 'You are muted.' : TOGETHER)), 310); if (mic) two(muted ? 'Unmute me' : 'Mute me', () => M.mute(), 'Say goodbye', () => M.leave()); else ui.button('Say goodbye', mid - 225, H - 170, 450, 120, () => M.leave(), { size: 50 }); if (apart(M, near) && !moving(M.last.p)) two('Go to them', joinThem, 'How I look', () => go('looks'), H - 310); else ui.button('How I look', mid - 225, H - 310, 450, 110, () => go('looks'), { size: 46 }); }
    ui.done();
  }
  draw(); return { mesh, draw, g, get mode() { return mode; }, get typed() { return typed; }, toll() { rung = 0; }, // toll: somebody is at the door
    tick(dt) { if (rung > 4) return; rung += dt; swing.rotation.z = still() || rung > 4 ? 0 : Math.sin(rung * 9) * .5 * Math.exp(-rung * 1.1); } };
}

// Somebody is at the door, and you are in a headset and somewhere else. It comes up within reach, a little below your eyes and off to nobody's side, and goes when you have answered.
export function doorstep(M, scene) {
  const w = .46, h = w * .46, ui = panel(900, 414), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ui.map })), eye = new THREE.Vector3(), to = new THREE.Vector3(); mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; mesh.name = 'doorstep'; mesh.visible = false; scene.add(mesh); let shown = null, hits = null;
  function away() { if (!hits) return; hits.splice(hits.indexOf(mesh), 1); hits = null; mesh.visible = false; shown = null; }
  return { mesh, away, tick(room, camera, wanted) { // every frame. wanted: you are in a headset, and not standing at the post
    const k = wanted ? M.knock : null; if (!k) { away(); return; } camera.getWorldPosition(eye); if (shown === k && hits === room.hits && mesh.position.distanceTo(eye) < 2.2) return; away();
    ui.clear(INK.deep); ui.text(`${who(k)} is at the door.`, 450, 120, { size: 68, weight: 900, align: 'center', color: INK.gold, max: 840 }); ui.text(DOOR, 450, 196, { size: 36, weight: 400, align: 'center', color: INK.soft, max: 850 }); ui.button('Let them in', 40, 250, 400, 124, () => M.letIn(), { size: 50, on: true }); ui.button('Not now', 460, 250, 400, 124, () => M.turnAway(), { size: 50 }); ui.done();
    camera.getWorldDirection(to).y = 0; if (to.lengthSq() < .01) to.set(0, 0, -1); mesh.position.copy(eye).addScaledVector(to.normalize(), .8); mesh.position.y -= .22; mesh.lookAt(eye); mesh.visible = true; mesh.updateMatrixWorld(true); hits = room.hits; hits.push(mesh); shown = k;
  } };
}

export function card(M, { goToIsland, near, joinThem }) {
  const $ = (id) => document.getElementById(id), box = $('meet'), show = (id, on) => { $(id).hidden = !on; }, text = (id, s) => { $(id).textContent = s; }; const inLink = () => { const c = tidy(new URLSearchParams(location.hash.slice(1)).get('meet') || '', LONG); return whole(c, LONG) ? c : ''; }; let invited = inLink(), was = '', wanted = !!invited;
  const code = $('meet-code'), name = $('meet-name'); name.value = M.name; code.value = invited ? pretty(invited, LONG) : ''; const address = () => `${location.origin}${location.pathname}#meet=${M.code}`;
  name.addEventListener('input', () => M.rename(name.value)); code.addEventListener('input', () => { const c = tidy(code.value, LONG); code.value = c.length > LONG / 2 ? pretty(c, LONG) : c; });
  const open = (on) => { wanted = on; box.hidden = !on; $('meet-open').setAttribute('aria-expanded', on); if (on) draw(); };
  $('meet-open').onclick = () => open(box.hidden); $('meet-shut').onclick = () => { open(false); $('meet-open').focus(); };
  $('meet-invite').onclick = () => { goToIsland('start'); M.invite(); };
  function friendsHere() { // the friends you can ring, each with a way to forget them
    const all = M.mates, called = names(all), box = $('meet-mates'); show('meet-mates', M.status === 'idle' && !M.knock && !invited && !!all.length); const was = box.contains(document.activeElement); box.replaceChildren(...(all.length ? [Object.assign(document.createElement('p'), { textContent: 'Ring a friend you have met before:' })] : []), ...all.map((m, i) => { const row = document.createElement('div'), ring = Object.assign(document.createElement('button'), { type: 'button', textContent: called[i] }), off = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Forget', className: 'plain' }); off.setAttribute('aria-label', `Forget ${called[i]}`); ring.onclick = () => { goToIsland('guest'); M.ring(m.key); }; off.onclick = () => M.forget(m.key); row.append(ring, off); return row; })); if (was) (box.querySelector('button') || $('meet-invite')).focus();
  }
  $('meet-form').addEventListener('submit', async (e) => { e.preventDefault(); const c = tidy(code.value, LONG); if (!whole(c, LONG)) { text('meet-say', 'Type the ten letters and numbers your friend gave you.'); code.focus(); return; } goToIsland('guest'); M.join(c); });
  $('meet-copy').onclick = async () => { try { await navigator.clipboard.writeText(address()); text('meet-copy', 'Copied'); } catch { $('meet-link').select(); text('meet-copy', 'Press Ctrl or ⌘ and C'); } setTimeout(() => text('meet-copy', 'Copy the link'), 2500); };
  $('meet-in').onclick = () => M.letIn(); $('meet-no').onclick = () => M.turnAway(); $('meet-mute').onclick = () => M.mute(); $('meet-mic').onclick = () => M.askAgain(); $('meet-leave').onclick = () => M.leave(); $('meet-go').onclick = joinThem;
  function draw() {
    const { status, knock, friend, note, micNote, muted, mic } = M, idle = status === 'idle'; if (knock && box.hidden) { box.hidden = false; $('meet-open').setAttribute('aria-expanded', true); }
    text('meet-title', knock ? `${who(knock)} is at the door.` : idle ? (invited ? 'You’re invited to The Runaway Anchor' : 'Meet a friend') : { open: 'Your invitation', knocking: M.ringing ? `Ringing ${who(M.ringing)}` : 'At the door', joining: 'Opening the door…', here: `${who(friend)} is here.`, lost: 'Lost touch' }[status]);
    text('meet-say', knock ? DOOR : note || (idle ? (invited ? 'You both start on the island. Your browser will ask to use your microphone, so the two of you can talk.' : 'You start together on the island, and can go through all the rooms. Your browser will ask to use your microphone.') : status === 'open' ? 'Send this link to one friend, or have them type the code: on this page, or on the stand on the island if they are in a headset. You’ll hear a bell when they knock.' : status === 'here' ? apart(M, near) || (muted ? 'You are muted.' : TOGETHER) : ''));
    friendsHere(); show('meet-who', idle); show('meet-look', !knock && ['idle', 'open', 'here'].includes(status)); if (knock) $('look').hidden = true; show('meet-invite', idle && !invited); show('meet-form', idle); text('meet-join', invited ? 'Come in' : 'Knock'); show('meet-type', !invited); show('meet-out', status === 'open' && !knock); if (status === 'open') { $('meet-link').value = address(); text('meet-big', pretty(M.code, LONG)); }
    show('meet-in', !!knock); show('meet-go', status === 'here' && !knock && !!apart(M, near) && !moving(M.last.p)); show('meet-no', !!knock); show('meet-mute', status === 'here' && mic && !knock); text('meet-mute', muted ? 'Unmute me' : 'Mute me'); show('meet-mic', !idle && !mic && !!micNote && !knock); show('meet-leave', !idle && !knock); text('meet-leave', { open: 'Close the invitation', here: 'Say goodbye' }[status] || 'Never mind'); text('meet-micnote', idle ? '' : micNote);
    text('meet-open', status === 'here' ? `${who(friend)} is here` : knock ? 'Someone’s at the door' : 'Meet a friend');
    if (idle && was && was !== 'idle') { invited = ''; code.value = ''; if (location.hash.startsWith('#meet=')) history.replaceState(null, '', location.pathname + location.search); was = status; draw(); return; } was = status; // the invitation is used up
  }
  addEventListener('hashchange', () => { if (M.status !== 'idle' || !inLink()) return; invited = inLink(); code.value = pretty(invited, LONG); open(true); }); // an invitation opened while the page was already up
  return { draw, open, get invited() { return invited; }, get wanted() { return wanted; } };
}
