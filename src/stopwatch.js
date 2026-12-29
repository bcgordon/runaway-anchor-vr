import * as THREE from 'three';
import { heap } from './cheer.js'; import { canvas, texture } from './paint.js';
import { memory } from './link.js'; import { press as click } from './sounds.js';

// The stopwatch on top of the television in the den, for whoever wants to finish a game faster than last time. It shows hours, minutes, seconds and hundredths, and under them the best time you kept for the game in the console.
// It goes by the real time and not by the game's: it runs on while the game is paused, and while you are out of the room. That is how races against the clock are timed.
// In a game you never let go of the controller for it (src/den.js has the buttons): one press starts it, the next stops it, and once it stands still a long one sets it to zero. **Pressed again after a stop it carries on as if it had never stopped**, so a slip of the finger costs nothing.
// The best times stay in this browser. A friend in the room has a stopwatch of their own. It is made here and takes the room's light as it goes, so it needs no bake.
const kept = memory('runaway-anchor-best-times'), how = memory('runaway-anchor-stopwatch'), away = memory('runaway-anchor-stopwatch-away'), LONG = 700, MOST = 36e6 - 10; // LONG: how long a press is held for zero, in ms. MOST: the last time it can show
const AMBER = new THREE.Color(0xffb13d), GREEN = new THREE.Color(0x5dffa0), RED = new THREE.Color(0xff5a3a), PALE = new THREE.Color(0xbfd2dc), BLACK = new THREE.Color(0x090d12);

// Something in the room that can be put away, and stays away until it is brought back: out of sight, and nothing to point at. all: what it is made of. hits: what you can press
export function putAway(room, all, hits, mem) {
  const show = (on) => { for (const m of all) m.visible = on; for (const h of hits) { const i = room.hits.indexOf(h); if (on && i < 0) room.hits.push(h); if (!on && i >= 0) room.hits.splice(i, 1); } }; show(!mem.get());
  return { get away() { return !!mem.get(); }, set away(v) { mem.set(v ? 'away' : ''); show(!v); } };
}

export const parts = (ms) => { const c = Math.floor(Math.min(MOST, Math.max(0, ms)) / 10), two = (n) => String(n).padStart(2, '0'); return { h: Math.floor(c / 360000), m: Math.floor(c / 6000) % 60, s: two(Math.floor(c / 100) % 60), c: two(c % 100) }; };
export const written = (ms) => { const { h, m, s, c } = parts(ms); return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${s}.${c}`; };

// The works, by themselves. Every time is in ms, and comes from outside
export function works() {
  let from = null, still = null, held = false, since = 0, spent = false; // from: when it was started, or null at zero. still: what it says while it is stopped. held, since: the button in a game, and when it went down. spent: this press has done its work
  const me = {
    get state() { return from === null ? 'zero' : still === null ? 'runs' : 'still'; }, time: (now) => (from === null ? 0 : still ?? now - from),
    press(now) { if (from === null) from = now; else still = still === null ? now - from : null; return me.state; }, zero() { from = still = null; },
    ignore() { held = spent = true; }, // whatever is held down right now doesn't count
    feel(down, now) { // the button in a game, every frame. Going, it answers the moment you press. Standing still, it waits to see whether you mean zero
      const was = held; held = down; if (down && !was) { since = now; spent = me.state !== 'still'; if (spent) return me.press(now); } else if (down && !spent && now - since > LONG) { spent = true; me.zero(); return 'zero'; } else if (!down && was && !spent) return me.press(now); return null;
    },
  }; return me;
}

// ---- its figures, the kind made of seven bars, all on one picture. The bars that are off can just be seen
const BARS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], CW = 72, CH = 120, G = {};
function figures() {
  const [c, g] = canvas(1024, 256), t = 13, x0 = 13, x1 = CW - 13, y0 = 9, y1 = CH - 9, mid = (y0 + y1) / 2, k = 2.5, H = (y) => [[x0 + k, y], [x0 + k + t / 2, y - t / 2], [x1 - k - t / 2, y - t / 2], [x1 - k, y], [x1 - k - t / 2, y + t / 2], [x0 + k + t / 2, y + t / 2]], V = (x, a, b) => [[x, a + k], [x + t / 2, a + k + t / 2], [x + t / 2, b - k - t / 2], [x, b - k], [x - t / 2, b - k - t / 2], [x - t / 2, a + k + t / 2]];
  const at = { a: H(y0 + t / 2 - 4), b: V(x1, y0 + 2, mid), c: V(x1, mid, y1 - 2), d: H(y1 - t / 2 + 4), e: V(x0, mid, y1 - 2), f: V(x0, y0 + 2, mid), g: H(mid) };
  const cell = (name, x, y, w, h) => { G[name] = [(x + 1) / 1024, 1 - (y + h - 1) / 256, (x + w - 1) / 1024, 1 - (y + 1) / 256]; }; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  for (let n = 0; n <= 10; n++) { const x = n * (CW + 8) + 4; for (const [k2, pts] of Object.entries(at)) { g.fillStyle = BARS[n]?.includes(k2) ? '#fff' : '#121212'; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a, 4 + b)); g.fill(); } cell(n === 10 ? ' ' : String(n), x, 4, CW, CH); }
  const dots = (name, x, ys, lit) => { g.fillStyle = lit ? '#fff' : '#121212'; for (const y of ys) { g.beginPath(); g.arc(x + 14, 4 + y, 8.5, 0, 7); g.fill(); } cell(name, x, 4, 28, CH); }; dots(':', 892, [40, 80], true); dots('.', 928, [CH - 14], true); dots(';', 964, [40, 80], false);
  g.fillStyle = '#fff'; g.font = '900 78px Lato'; g.textBaseline = 'middle'; g.textAlign = 'left'; const word = (name, x, y) => { g.fillText(name, x, y); cell(name, x - 6, y - 50, g.measureText(name).width + 12, 100); }; word('BEST', 12, 192); cell('dark', 500, 150, 60, 60);
  const map = texture(c); map.repeat.set(1, 1); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; map.anisotropy = 8; return map;
}

// me: { say, game(): the game in the console, or nothing, playing() }
export function stopwatch(place, me) {
  const [x0, , , x1, top, front] = place.def.tv.box, W = .6, H = .18, D = .075, root = new THREE.Group(), w = works(); root.name = 'stopwatch'; root.position.set((x0 + x1) / 2, top + .015, front - .075); root.rotation.x = -.09; place.group.add(root); (place.unseen ||= []).push(root);
  const at = (x, y, z, rx = 0) => new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z), lit = (h, gain) => { const m = new THREE.Mesh(h.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); m.spot = new THREE.Vector3(root.position.x, top + .2, front + .1); m.gain = gain; m.lamplit = true; root.add(m); place.tint?.(m); return m; };
  // a walnut case with silver edges, and two buttons on its face
  const box = heap(), KX = W / 2 - .062, [YA, YB] = [H * .69, H * .29]; box.add(new THREE.BoxGeometry(W, H - .012, D), 0x7a4526, at(0, H / 2 + .006, -D / 2)); box.add(new THREE.BoxGeometry(W - .024, H - .036, .004), 0xb9b4a8, at(0, H / 2 + .006, .002)); box.add(new THREE.BoxGeometry(W - .13, H - .05, .004), 0x000000, at(-.053, H / 2 + .006, .004)); for (const s of [-1, 1]) box.add(new THREE.BoxGeometry(.05, .014, D * .8), 0x1c1a18, at(s * W * .38, .006, -D / 2)); lit(box, 1.5);
  const knob = (y, color) => { const h = heap(), t = (r0, r1, d, c, z) => h.add(new THREE.CylinderGeometry(r0, r1, d, 28).rotateX(Math.PI / 2), c, at(0, 0, z)); t(.029, .031, .006, 0x3a3a3c, .003); t(.022, .023, .014, color, .011); const m = lit(h, 1.7); m.position.set(KX, y, .004); return m; }, go = knob(YA, 0xd2402a), nil = knob(YB, 0xf0e2c0); // red: start and stop. cream: zero

  // the figures: seven big ones, and a small row for the best time
  const cells = [], put = (x, y, h, wide = CW / CH * h) => { cells.push([x, y, wide, h]); return x + wide; }, BIG = .085, MID = .062, LIT = .027; let x = -W / 2 + .03; const yb = .069, step = (n, h, y) => { for (let i = 0; i < n; i++) x = put(x, y, h) - h * .02; }, dot = (h, y) => { x = put(x, y, h, 28 / CH * h) - h * .02; };
  step(1, BIG, yb); dot(BIG, yb); step(2, BIG, yb); dot(BIG, yb); step(2, BIG, yb); dot(BIG, yb); step(2, MID, yb); const end = x, nine = cells.length; /* H:MM:SS.hh */ x = -.053 - (LIT * (2.35 + 4.2 + .7) + .012) / 2 - .01; const ys = .036; put(x, ys, LIT, LIT * 2.35); x += LIT * 2.35 + .012; step(1, LIT, ys); dot(LIT, ys); step(2, LIT, ys); dot(LIT, ys); step(2, LIT, ys); dot(LIT, ys); step(2, LIT, ys);
  const N = cells.length, pos = new Float32Array(N * 12), uv = new THREE.BufferAttribute(new Float32Array(N * 8), 2), col = new THREE.BufferAttribute(new Float32Array(N * 12), 3), idx = []; cells.forEach(([a, b, c, d], i) => { pos.set([a, b, 0, a + c, b, 0, a + c, b + d, 0, a, b + d, 0], i * 12); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const map = figures();
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', uv); geo.setAttribute('color', col); geo.setIndex(idx); const face = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, vertexColors: true })); face.position.z = .0085; face.frustumCulled = false; root.add(face);
  const show = (i, name, c) => { const [a, b, d, e] = G[name]; uv.array.set([a, b, d, b, d, e, a, e], i * 8); for (let j = 0; j < 4; j++) c.toArray(col.array, i * 12 + j * 3); };
  const row = (i, ms, c, small) => { const { h, m, s, c: k } = parts(ms), t = h ? `${h}:${String(m).padStart(2, '0')}` : `${small ? '__' : ' ;'}${String(m).padStart(2, small ? '_' : ' ')}`; [...`${t}:${s}.${k}`].forEach((q, j) => show(i + j, q === '_' ? 'dark' : q, c)); };
  const shadow = (() => { const [c, g] = canvas(128, 64), q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, 'rgba(10,5,3,.6)'); q.addColorStop(1, 'rgba(10,5,3,0)'); g.scale(1, .5); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.2, D * 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false })); m.position.set(root.position.x, top + .017, front - .11); place.group.add(m); return m; })(); shadow.name = 'stopwatch shadow';

  // what you can point at: all of it is the red button, but for the corner with the cream one
  const hit = (x, y, a, b, c, what) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, -D / 2 + (what === 'zero' ? .04 : .01)); m.userData = { kind: 'stopwatch', what, size: new THREE.Vector3(a, b, c) }; root.add(m); place.hits.push(m); return m; }, body = hit(0, H / 2, W, H, D + .02, 'go'), corner = hit(KX, YB - .01, .09, H * .46, D + .02, 'zero');

  // ---- the best times: one for each game, by the name it has on the shelf
  let bests = {}; try { bests = JSON.parse(kept.get()) || {}; } catch { /* nothing kept yet */ } const id = () => { const g = me.game(); return g ? (g.house ? 'house' : g.id) : null; }, bestOf = (g, kind = 'clean') => { const b = bests[kind === 'free' ? `${g} free` : g]; return Number.isFinite(b) ? b : null; }, best = () => bestOf(id()); // free: a time of the other kind, for the board on the wall (src/timeboard.js)
  let was = '', first = how.get() === 'move', dip = 0, knobs = null; const push = (m) => { dip = performance.now(); knobs = m; click(.25); };
  const aside = putAway(place, [root, shadow], [body, corner], away);
  const it = {
    get away() { return aside.away; }, set away(v) { aside.away = v; }, // put away, no button in a game works it either
    works: w, root, body, corner, face, get state() { return w.state; }, get time() { return w.time(performance.now()); }, get best() { return best(); }, bestOf, get id() { return id(); }, get first() { return first; }, text: () => written(it.time), // first: a game's first move starts it
    press() { push(go); const s = w.press(performance.now()); if (!me.playing()) me.say(s === 'still' ? `Stopped at ${it.text()}. Press again to carry on as if it hadn’t, or the pale button for zero.` : 'The stopwatch is running.'); return s; }, zero() { push(nil); w.zero(); if (!me.playing()) me.say('The stopwatch is at zero.'); },
    keep(kind = 'clean') { const g = id(); if (w.state !== 'still' || !g) return false; bests[kind === 'free' ? `${g} free` : g] = Math.floor(it.time / 10) * 10; kept.set(JSON.stringify(bests)); return true; }, forget(g) { delete bests[g]; delete bests[`${g} free`]; kept.set(Object.keys(bests).length ? JSON.stringify(bests) : ''); }, flip() { first = !first; how.set(first ? 'move' : ''); },
    ignore: w.ignore, // when a game takes the controls
    feel(down, moved, now) { if (aside.away) { w.ignore(); return; } if (moved && first && w.state === 'zero') { push(go); w.press(now); w.ignore(); return; } const s = w.feel(down, now); if (s) push(s === 'zero' ? nil : go); }, // in a game, every frame. moved: the cross is pressed
    tick(now) { // every frame in the den
      const t = w.time(now), b = best(), s = w.state, on = me.playing() || s === 'runs', dark = on ? 1 : Math.max(.4, Math.min(1, place.def.arcade.dim(place.mood))), k = now - dip < 130; for (const m of [go, nil]) m.position.z = k && knobs === m ? -.003 : .004;
      const say = `${Math.floor(t / 10)} ${s} ${b} ${dark}`; if (say === was) return; was = say; face.material.color.setScalar(dark); row(0, t, s === 'still' ? GREEN : s === 'runs' && b !== null && t > b ? RED : AMBER); if (b === null) for (let i = nine; i < N; i++) show(i, 'dark', BLACK); else { show(nine, 'BEST', PALE); row(nine + 1, b, PALE, true); } uv.needsUpdate = col.needsUpdate = true;
    },
  }; it.tick(performance.now()); return it;
}
