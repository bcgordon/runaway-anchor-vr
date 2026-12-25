import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { memory } from './link.js';

// A small readout of how the headset is keeping up, low in your view. Press in both thumbsticks together to show or hide it, or P on a computer. It is off until someone asks for it, and it stays on this device.
// It is for finding out what a real headset does, which the pretend one can't say: how many pictures a second, the longest wait between two, and a list of the times it froze, with the room.
// If a visit ends without being closed, because the browser ran out of memory for one, the next one says so.
const kept = memory('runaway-anchor-speed'), FROZE = 250, LINES = 5; // FROZE: a wait this long, in ms, goes on the list
const clock = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });

export function speedometer({ renderer, camera, where, session }) {
  let on = false, ui = null, board = null, last = 0, since = 0, frames = 0, worst = 0, mine = 0, saved = 0, before = null, quiet = 0; const froze = [], troubles = new Map();
  try { before = JSON.parse(kept.get() || 'null'); } catch { /* nothing to read */ } if (before?.on) on = true;
  const save = (ended) => { saved = performance.now(); kept.set(on ? JSON.stringify({ on, ended, at: Date.now(), room: where(), froze: froze.slice(-LINES) }) : ''); };
  addEventListener('pagehide', () => { if (on) save(true); });
  function build() { ui = panel(1000, 560, .7); board = new THREE.Mesh(new THREE.PlaneGeometry(.5, .28), new THREE.MeshBasicMaterial({ map: ui.map, transparent: true, opacity: .9, depthTest: false, depthWrite: false, fog: false })); board.name = 'speed'; board.renderOrder = 98; board.position.set(0, -.27, -.85); board.rotation.x = -.3; camera.add(board); }
  function draw(rate) {
    const { calls, triangles } = renderer.info.render, aim = Math.round(session()?.frameRate || 0), line = (s, y, o) => ui.text(s, 34, y, { size: 38, weight: 400, max: 930, ...o }); ui.clear(INK.deep);
    ui.text(`${Math.round(rate)} pictures a second${aim ? ` of ${aim}` : ''}`, 34, 66, { size: 54, weight: 900, color: aim && rate < aim * .9 ? '#ff9a7a' : INK.gold }); line(`Longest wait ${Math.round(worst)} ms, our own part ${Math.round(mine)} ms`, 118);
    line(`${Math.round(triangles / 1000)} thousand triangles, ${calls} shapes, ${renderer.info.memory.textures} pictures`, 166, { color: INK.soft });
    let y = 226; if (before && !before.ended) { line(`The last visit stopped by itself: ${before.room}, ${clock(before.at)}`, y, { color: '#ff9a7a' }); y += 50; } for (const [text, n] of [...troubles].slice(-1)) { line(`Error${n > 1 ? ` ×${n}` : ''}: ${text}`, y, { color: '#ff9a7a' }); y += 50; }
    const list = froze.length ? froze : before?.froze || []; if (!list.length) line('No freezes so far.', y); for (const f of list.slice(-Math.floor((540 - y) / 48)).reverse()) { line(`Froze ${(f.ms / 1000).toFixed(1)} s, ${f.room}, ${clock(f.at)}${f.ours > f.ms / 2 ? ' (our own work)' : ''}${froze.length ? '' : ', last visit'}`, y); y += 48; } ui.done();
  }
  return {
    froze, troubles, get on() { return on; }, get board() { return board; },
    toggle() { on = !on; if (!board) build(); board.visible = on; since = 0; save(false); return on; },
    trouble(e) { const text = String(e?.message || e).slice(0, 90); if (!troubles.has(text)) console.error(e); troubles.set(text, (troubles.get(text) || 0) + 1); },
    pause() { quiet = performance.now() + 1500; last = 0; }, // going into the headset or out of it takes a moment, and that is no freeze
    tick(ms) { // after every picture. ms: how long our own part of it took
      const now = performance.now(), wait = last ? now - last : 0; last = now; if (document.hidden || now < quiet) { last = 0; return; }
      if (wait > FROZE) { froze.push({ at: Date.now(), room: where(), ms: wait, ours: ms }); if (froze.length > 40) froze.shift(); }
      if (!on) return; if (!board) build(); if (!since) { since = now; frames = worst = mine = 0; } frames++; worst = Math.max(worst, wait); mine = Math.max(mine, ms); if (now - since > 1000) { draw(frames * 1000 / (now - since)); since = 0; } if (now - saved > 5000) save(false);
    },
  };
}
