import * as THREE from 'three';
import { heap } from './cheer.js'; import { canvas, texture } from './paint.js';
import { memory } from './link.js'; import { press as click } from './sounds.js';
import { written, putAway } from './stopwatch.js';

// The board on the den's wall, between the arcade machine and the clock: the times to beat, in white letters pushed into black felt, and your own among them.
// The times are the ones on speedrun.com for one old game, as they stood in December 2026, written down here by hand; nothing is fetched. To bring them up to date, change RUNS and ALL below.
// Your own come from the stopwatch (src/stopwatch.js). Which game the board is about is for you to say, once: press it with that game in the television. That, and your times, stay in this browser.
const kept = memory('runaway-anchor-board'), away = memory('runaway-anchor-board-away'), WHEN = 'December 2026';
const at = (t) => { const [m, s] = t.split(':'); return Math.round((Number(m) * 60 + Number(s)) * 1000); };
const RUNS = { // the fastest of each kind. clean: without leaving the game's world through its walls. free: any way you like
  clean: [['ThatPunk_', '15:11.08'], ['ProfessorRetro', '15:19.40'], ['McBobX', '15:20.36'], ['CritRocket', '15:23.03'], ['Darkwing_Duck', '15:23.88']],
  free: [['Zephis', '12:54'], ['ProfessorRetro', '13:01']],
};
const ALL = { free: RUNS.free.map(([, t]) => t), clean: [...RUNS.clean.map(([, t]) => t), ...'15:24.83 15:34 15:35 15:40 15:47 16:03 16:05 16:06 16:15 16:16 16:18 16:19 16:23 16:23 16:28 16:30 16:34 16:42 16:44 16:45 16:47 16:48 16:50 16:50 16:52 17:00 17:01 17:02 17:07 17:09 17:10 17:15 17:21 17:35 17:40 17:57 17:57 18:00 18:07 18:08 18:13 18:30 18:32 18:32 18:35 18:35 18:37 18:37 19:08 19:08 19:09 19:15 19:18 19:34 19:36 19:39 19:44 19:48 19:51 19:54 19:58 20:18 20:22 20:22 20:26 20:32 20:53 20:55 20:56 21:44 21:47 22:10 22:25 22:51 23:06 23:57 24:40 25:25 28:22'.split(' ')] }; // every run there is, to say where yours would come

export const place = (kind, ms) => ALL[kind].filter((t) => at(t) <= ms).length + 1; // where a time would come. The same time as another comes after it
export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
export function standing(kind, mine) { // the rows of one list: { n, name, time, you }. Yours goes in where it belongs, or last
  const rows = RUNS[kind].map(([name, time], i) => ({ n: i + 1, name, time })); if (mine === null) return [...rows, { n: null, name: 'You', time: '', you: true }];
  const n = place(kind, mine); rows.splice(Math.min(n - 1, rows.length), 0, { n, name: 'You', time: written(mine), you: true }); rows.forEach((r, i) => { if (!r.you && i >= n) r.n = i + 1; }); return rows;
}

const W = 1000, H = 1330, FELT = '#17191c', WHITE = '#f4efe2', GOLD = '#f2c14e', SOFT = '#a9a595';
function draw(g, mine) {
  g.fillStyle = FELT; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 10) { g.fillStyle = 'rgba(255,255,255,.028)'; g.fillRect(0, y, W, 4); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 6, W, 4); }
  const say = (t, x, y, size, color, align = 'left', max = 1e4) => { g.font = `900 ${size}px Lato`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(t, x + 3, y + 5, max); g.fillStyle = color; g.fillText(t, x, y, max); };
  say('TIMES TO BEAT', W / 2, 122, 104, GOLD, 'center', 900); let y = 214;
  for (const [kind, head, under] of [['clean', 'STAYING IN BOUNDS', 'no slipping through walls'], ['free', 'ANYTHING GOES', 'out of bounds too']]) {
    say(head, 50, y, 50, WHITE); say(under, 950, y - 2, 34, SOFT, 'right'); g.fillStyle = 'rgba(242,193,78,.75)'; g.fillRect(50, y + 18, 900, 5); y += 94;
    for (const r of standing(kind, mine[kind])) { if (r.you) { g.fillStyle = 'rgba(242,193,78,.16)'; g.beginPath(); g.roundRect(34, y - 58, 932, 78, 14); g.fill(); } const c = r.you ? GOLD : WHITE; if (r.n) say(String(r.n), 118, y, r.n > 9 ? 50 : 60, c, 'right'); say(r.name, 160, y, 60, c, 'left', 480); say(r.time || 'no time yet', 950, y, r.time ? 60 : 44, r.time ? c : SOFT, 'right'); y += 82; }
    y += 58;
  }
  say(`speedrun.com, ${WHEN}`, W / 2, H - 34, 34, SOFT, 'center');
}

// me: { say, game(): the game in the console, or nothing, best(id, kind): your own time for it, in ms, or null }
export function timeboard(room, me) {
  const w = .66, h = w * H / W, root = new THREE.Group(), frame = heap(), T = .032, D = .034, put = (x, y, z) => new THREE.Matrix4().setPosition(x, y, z); root.name = 'timeboard'; root.position.set(-1.025, 1.545, -2.196); room.group.add(root); (room.unseen ||= []).push(root);
  for (const s of [-1, 1]) { frame.add(new THREE.BoxGeometry(w + T * 2, T, D), 0x8a5230, put(0, s * (h + T) / 2, D / 2)); frame.add(new THREE.BoxGeometry(T, h, D), 0x7a4526, put(s * (w + T) / 2, 0, D / 2)); }
  const spot = new THREE.Vector3(root.position.x, root.position.y, -2), lit = (geo, o, gain) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(o)); m.spot = spot; m.gain = gain; m.lamplit = true; room.tint?.(m); root.add(m); return m; };
  const [c, g] = canvas(W, H), map = texture(c); map.anisotropy = 8; const soft = (() => { const [k, q] = canvas(128, 128); q.filter = 'blur(9px)'; q.fillStyle = 'rgba(8,5,4,.62)'; q.fillRect(20, 20, 88, 88); const m = new THREE.Mesh(new THREE.PlaneGeometry((w + T * 2) * 1.42, (h + T * 2) * 1.36), new THREE.MeshBasicMaterial({ map: texture(k), transparent: true, depthWrite: false })); m.position.set(.01, -.03, .001); root.add(m); return m; })(); soft.name = 'timeboard shadow';
  lit(frame.geometry(), { vertexColors: true }, 1.5); const felt = lit(new THREE.PlaneGeometry(w, h), { map }, 2); felt.position.z = .012;
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + T * 2, h + T * 2, D), new THREE.MeshBasicMaterial({ visible: false })); hit.position.z = D / 2; hit.userData = { kind: 'timeboard', size: new THREE.Vector3(w + T * 2, h + T * 2, D) }; root.add(hit); room.hits.push(hit);
  let was = ''; const about = () => kept.get(), mine = () => { const id = about(); return { clean: id ? me.best(id, 'clean') : null, free: id ? me.best(id, 'free') : null }; };
  const aside = putAway(room, [root], [hit], away);
  const it = {
    root, hit, get away() { return aside.away; }, set away(v) { aside.away = v; }, get about() { return about(); }, get mine() { return mine(); }, isFor: (id) => !!id && about() === id,
    show() { const m = mine(), s = `${m.clean} ${m.free}`; if (s === was) return; was = s; draw(g, m); map.needsUpdate = true; },
    press() {
      click(.25); const now = me.game(), id = now && (now.house ? 'house' : now.id); if (now && id !== about()) { kept.set(id); it.show(); me.say(`This board is for ${now.title} now. Keep a time on the stopwatch and you are on it.`); return; }
      if (!about()) { me.say('Put the game these times are for in the TV. Then press the board, and your own times go up on it.'); return; } const m = mine(), kind = m.clean !== null ? 'clean' : m.free !== null ? 'free' : null; if (!kind) { me.say('No time of yours yet. Stop the stopwatch at the end, and keep it: Stopwatch, in the TV’s menu.'); return; }
      const n = place(kind, m[kind]), of = ALL[kind].length, left = m[kind] - at(RUNS[kind][0][1]); me.say(left < 0 ? `Faster than all of them, by ${written(-left)}!` : `Your best, ${kind === 'clean' ? 'in bounds' : 'anything goes'}: ${written(m[kind])}. That would be ${nth(n)} of ${of + 1}, ${written(left)} from first.`);
    },
  }; it.show(); return it;
}
