import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { pretty, tidy, whole } from './link.js';
import { LONG } from './meet.js';
import { drawLooks } from './picker.js'; import { where, moving } from './together.js';

// The two places you can have a friend over from: the small screen on the brass stand in the lobby, and a card on the page. Both show the same thing.
const W = 1120, H = 840, site = () => `${location.host}${location.pathname.replace(/[^/]*$/, '')}`.replace(/^www\./, '').replace(/\/$/, '');
const who = (p) => p?.name || 'Your friend';
const apart = (M, near) => (M.last && !near() ? `They are ${where(M.last.p)}.` : ''), TOGETHER = 'You see and hear each other whenever you are in the same place. Music and films that one of you puts on are for both.'; // near: whether they are where you are

export function stand(place, M, L, { near, joinThem }) {
  const { p, ry, tip, w, h } = place.def.book, ui = panel(W, H), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ui.map })); mesh.position.set(...p); mesh.rotation.set(tip, ry, 0, 'YXZ'); mesh.userData = { kind: 'panel', rows: ui.rows, size: [w, h] }; place.group.add(mesh); place.hits.push(mesh);
  let choosing = false; const choose = (on) => { choosing = on; if (on) L.snap(); draw(); }; L.onChange(() => { if (choosing) draw(); });
  function draw() {
    const mid = W / 2, big = (s, y = 170, color = INK.cream) => ui.text(s, mid, y, { size: 76, weight: 900, align: 'center', color, max: W - 80 }), small = (s, y, o = {}) => ui.lines(s, mid, y, W - 120, { size: 46, align: 'center', color: INK.soft, ...o }), two = (a, f, b, g, y = H - 170) => { ui.button(a, mid - 470, y, 450, 120, f, { size: 50, on: true }); ui.button(b, mid + 20, y, 450, 120, g, { size: 50 }); };
    ui.clear(INK.deep); const { status, knock, friend, note, micNote, muted, mic } = M;
    if (knock) { big(`${who(knock)} is at the door.`, 250, INK.gold); small('Let them in? You start together, on the island.', 350); two('Let them in', () => M.letIn(), 'Not now', () => M.turnAway()); ui.done(); return; }
    if (choosing) { drawLooks(ui, L, () => choose(false)); ui.done(); return; }
    if (status === 'idle') { big('Have a friend over'); const y = small('They can come from a laptop or from a headset. You start together on the island, and can go through all the rooms.', 280); if (note) small(note, y + 30, { color: INK.gold }); ui.button('Invite a friend', mid - 500, H - 210, 560, 130, () => M.invite(), { size: 56, on: true }); ui.button('How I look', mid + 90, H - 210, 410, 130, () => choose(true), { size: 50 }); }
    if (status === 'open') { small('Your friend opens this page:', 90, { color: INK.cream }); ui.text(site(), mid, 170, { size: 54, weight: 900, align: 'center', color: INK.gold, max: W - 60 }); small('They press Meet a friend and type:', 280, { color: INK.cream }); ui.text(pretty(M.code, LONG), mid, 420, { size: 124, weight: 900, align: 'center', color: INK.gold, max: W - 60 }); small(micNote || note || 'Waiting for a knock…', 530); ui.button('Close the invitation', mid - 500, H - 170, 560, 120, () => M.leave(), { size: 50 }); ui.button('How I look', mid + 90, H - 170, 410, 120, () => choose(true), { size: 50 }); }
    if (status === 'knocking' || status === 'joining' || status === 'lost') { big(status === 'joining' ? 'Opening the door…' : status === 'lost' ? 'Lost touch' : 'At the door'); small(note || micNote, 300); ui.button('Never mind', mid - 225, H - 170, 450, 120, () => M.leave(), { size: 50 }); }
    if (status === 'here') { big(`${who(friend)} is here.`, 190, INK.gold); small(micNote || (apart(M, near) || (muted ? 'You are muted.' : TOGETHER)), 310); if (mic) two(muted ? 'Unmute me' : 'Mute me', () => M.mute(), 'Say goodbye', () => M.leave()); else ui.button('Say goodbye', mid - 225, H - 170, 450, 120, () => M.leave(), { size: 50 }); if (apart(M, near) && !moving(M.last.p)) two('Go to them', joinThem, 'How I look', () => choose(true), H - 310); else ui.button('How I look', mid - 225, H - 310, 450, 110, () => choose(true), { size: 46 }); }
    ui.done();
  }
  draw(); return { mesh, draw };
}

export function card(M, { goToIsland, near, joinThem }) {
  const $ = (id) => document.getElementById(id), box = $('meet'), show = (id, on) => { $(id).hidden = !on; }, text = (id, s) => { $(id).textContent = s; }; const inLink = () => { const c = tidy(new URLSearchParams(location.hash.slice(1)).get('meet') || '', LONG); return whole(c, LONG) ? c : ''; }; let invited = inLink(), was = '', wanted = !!invited;
  const code = $('meet-code'), name = $('meet-name'); name.value = M.name; code.value = invited ? pretty(invited, LONG) : ''; const address = () => `${location.origin}${location.pathname}#meet=${M.code}`;
  name.addEventListener('input', () => M.rename(name.value)); code.addEventListener('input', () => { const c = tidy(code.value, LONG); code.value = c.length > LONG / 2 ? pretty(c, LONG) : c; });
  const open = (on) => { wanted = on; box.hidden = !on; $('meet-open').setAttribute('aria-expanded', on); if (on) draw(); };
  $('meet-open').onclick = () => open(box.hidden); $('meet-shut').onclick = () => { open(false); $('meet-open').focus(); };
  $('meet-invite').onclick = () => { goToIsland('start'); M.invite(); };
  $('meet-form').addEventListener('submit', async (e) => { e.preventDefault(); const c = tidy(code.value, LONG); if (!whole(c, LONG)) { text('meet-say', 'Type the ten letters and numbers your friend gave you.'); code.focus(); return; } goToIsland('guest'); M.join(c); });
  $('meet-copy').onclick = async () => { try { await navigator.clipboard.writeText(address()); text('meet-copy', 'Copied'); } catch { $('meet-link').select(); text('meet-copy', 'Press Ctrl or ⌘ and C'); } setTimeout(() => text('meet-copy', 'Copy the link'), 2500); };
  $('meet-in').onclick = () => M.letIn(); $('meet-no').onclick = () => M.turnAway(); $('meet-mute').onclick = () => M.mute(); $('meet-mic').onclick = () => M.askAgain(); $('meet-leave').onclick = () => M.leave(); $('meet-go').onclick = joinThem;
  function draw() {
    const { status, knock, friend, note, micNote, muted, mic } = M, idle = status === 'idle'; if (knock && box.hidden) { box.hidden = false; $('meet-open').setAttribute('aria-expanded', true); }
    text('meet-title', knock ? `${who(knock)} is at the door.` : idle ? (invited ? 'You’re invited to The Runaway Anchor' : 'Meet a friend') : { open: 'Your invitation', knocking: 'At the door', joining: 'Opening the door…', here: `${who(friend)} is here.`, lost: 'Lost touch' }[status]);
    text('meet-say', knock ? 'Let them in? You start together, on the island.' : note || (idle ? (invited ? 'You both start on the island. Your browser will ask to use your microphone, so the two of you can talk.' : 'You start together on the island, and can go through all the rooms. Your browser will ask to use your microphone.') : status === 'open' ? 'Send this link to one friend, or have them type the code on this page. You’ll hear a bell when they knock.' : status === 'here' ? apart(M, near) || (muted ? 'You are muted.' : TOGETHER) : ''));
    show('meet-who', idle); show('meet-look', !knock && ['idle', 'open', 'here'].includes(status)); if (knock) $('look').hidden = true; show('meet-invite', idle && !invited); show('meet-form', idle); text('meet-join', invited ? 'Come in' : 'Knock'); show('meet-type', !invited); show('meet-out', status === 'open' && !knock); if (status === 'open') { $('meet-link').value = address(); text('meet-big', pretty(M.code, LONG)); }
    show('meet-in', !!knock); show('meet-go', status === 'here' && !knock && !!apart(M, near) && !moving(M.last.p)); show('meet-no', !!knock); show('meet-mute', status === 'here' && mic && !knock); text('meet-mute', muted ? 'Unmute me' : 'Mute me'); show('meet-mic', !idle && !mic && !!micNote && !knock); show('meet-leave', !idle && !knock); text('meet-leave', { open: 'Close the invitation', here: 'Say goodbye' }[status] || 'Never mind'); text('meet-micnote', idle ? '' : micNote);
    text('meet-open', status === 'here' ? `${who(friend)} is here` : knock ? 'Someone’s at the door' : 'Meet a friend');
    if (idle && was && was !== 'idle') { invited = ''; code.value = ''; if (location.hash.startsWith('#meet=')) history.replaceState(null, '', location.pathname + location.search); was = status; draw(); return; } was = status; // the invitation is used up
  }
  addEventListener('hashchange', () => { if (M.status !== 'idle' || !inLink()) return; invited = inLink(); code.value = pretty(invited, LONG); open(true); }); // an invitation opened while the page was already up
  return { draw, open, get invited() { return invited; }, get wanted() { return wanted; } };
}
