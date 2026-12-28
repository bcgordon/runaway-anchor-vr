import * as THREE from 'three';
import { memory } from './link.js';
import { sound } from './sounds.js';
import { lastCall, W, H, A, B, LEFT, RIGHT } from './lastcall.js';
import * as pads from './tv/pads.js';

// The arcade machine in the den. Press it and you stand in front of it and play Last Call (src/lastcall.js), with the headset's controllers, a Bluetooth one, or a keyboard. Until then it plays by itself, without a sound. The spot on the floor in front of it only stands you there.
// While you play, the thumbsticks and buttons belong to it, as they do to the television's games (src/den.js). Squeezing a grip gives them back.
// The best score stays in this browser. A friend in the den sees and hears you play (src/onlooker.js), and the machine is theirs when you stop.
// me: { say, camera, session(), flat(): there is no headset on, loud(): how loud the games in this room are set, 0 to 10, begun(): a game has the controls, stand(spot): puts you there, on your feet even if you are really sitting, blip(what, n): a sound of the game, for a friend }
const kept = memory('runaway-anchor-arcade'), swap = memory('runaway-anchor-swap'), HOLD = 600, SLOW = 1 / 12, QUICK = 1 / 45; // HOLD: how long Select and Start are held together to stop, in ms. swap: whether a Bluetooth controller has its A and B the other way round, as set at the television. SLOW, QUICK: the least time between two pictures, in seconds, while it waits and while you play

// The spot on the floor in front of it: a ring with two shoe prints. Press it, or land on it, and you stand there. Drawn here, so it needs no bake.
function footprints([x, z, face]) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gold = '#f0c45c', map = new THREE.CanvasTexture(c); g.fillStyle = 'rgba(16, 26, 44, .8)'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.strokeStyle = gold; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 102, 0, 7); g.stroke();
  g.fillStyle = gold; for (const s of [-1, 1]) { g.save(); g.translate(128 + s * 31, 128); g.rotate(s * .13); g.beginPath(); g.ellipse(0, -24, 20, 36, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(-15, 24, 30, 30, [5, 5, 15, 15]); g.fill(); g.restore(); }
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.CircleGeometry(.19, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.name = 'standing'; m.position.set(x - Math.sin(face) * .13, .012, z - Math.cos(face) * .13); m.rotation.y = face; m.userData = { kind: 'stand' }; return m;
}

export function cabinet(place, me) {
  const { p, r, w, h, body, spot } = place.def.arcade, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const g = c.getContext('2d', { alpha: false }), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map })); glass.name = 'arcade'; glass.position.set(...p); glass.rotation.set(r[0], r[1], 0, 'YXZ'); place.group.add(glass);
  const box = new THREE.Mesh(new THREE.BoxGeometry(...body.size), new THREE.MeshBasicMaterial({ visible: false })); box.position.set(...body.p); box.rotation.y = r[1]; box.userData = { kind: 'arcade', size: new THREE.Vector3(...body.size) }; place.group.add(box); place.hits.push(box);
  const mat = footprints(spot); place.group.add(mat); place.hits.push(mat); const under = new THREE.Vector3(spot[0], .3, spot[1]), shade = new THREE.Color(); let look = 0;
  let on = false, out = null, pan = null, last = 0, since = 1, hush = false, both = 0, usedPad = -1e9, guest = null, who = null; /* guest: the picture of your friend's game, and who() is their name */ const keys = pads.keyboard(window, () => on), here = new THREE.Vector3(), side = new THREE.Vector3();
  const game = lastCall({ best: Number(kept.get()) || 0, noise: (what, n) => { if (on) { blip(what, n); me.blip?.(what, n); } } }); game.draw(g); map.needsUpdate = true;

  // ---- its sounds, all made on the spot: short, round and never shrill
  function speaker() { const a = sound(); if (!a || a.state !== 'running') return null; if (out?.context !== a) { out = a.createGain(); pan = a.createStereoPanner(); const soft = a.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3200; out.gain.value = 0; out.connect(soft).connect(pan).connect(a.destination); } return a; }
  function note(at, from, to, long, much = .2, type = 'square') { const a = out.context, o = a.createOscillator(), v = a.createGain(), t = a.currentTime + at + .005; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(much, t + .004); v.gain.setTargetAtTime(0, t + long * .55, long * .18); o.connect(v).connect(out); o.start(t); o.stop(t + long * 1.6); }
  const G = 392, up = (n) => G * 2 ** (n / 12), TUNE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  function blip(what, n = 1) {
    if (!speaker()) return; const run = (list, gap, long, much, type) => list.forEach((q, i) => note(i * gap, up(q), up(q), long, much, type));
    if (what === 'pour') note(0, 520, 260, .07, .1); if (what === 'half') note(0, up(4), up(7), .08, .14); if (what === 'serve') { note(0, up(TUNE[n - 1]), up(TUNE[n - 1]), .07, .16); note(.06, up(TUNE[n - 1] + 7), up(TUNE[n - 1] + 7), .1, .13); } // each one in a row a step higher
    if (what === 'wrong') note(0, 180, 95, .2, .2, 'triangle'); if (what === 'tip') run([12, 19], .05, .09, .14); if (what === 'whale') run([0, 4, 7, 12, 16, 19], .06, .1, .15); if (what === 'swim') note(0, 140, 210, .5, .16, 'sine');
    if (what === 'crash') { note(0, 900, 120, .28, .16, 'sawtooth'); note(.05, 240, 60, .4, .26, 'triangle'); } if (what === 'round') run([0, 7, 4, 12], .11, .12, .15); if (what === 'over') run([12, 9, 7, 4, 0], .17, .2, .15);
  }

  const NAMES = () => (me.flat() ? ['X', 'Z'] : ['A', 'B']);
  function dress() { glass.material.map = guest && !on ? guest : map; glass.material.needsUpdate = true; } // or a video's colors come out pale
  function start() {
    if (on) return; if (guest) { me.say(`${who()} is playing. It is yours when they stop.`); return; } on = true; hush = true; both = 0; since = 1; me.stand(spot); me.begun(); game.s.names.splice(0, 2, ...NAMES()); game.begin();
    me.say(me.flat() ? 'Last Call. Arrow keys move the shaker, X fills the coupes and Z the mugs. Press Escape or click the machine to stop.' : 'Last Call. A thumbstick moves the shaker, A fills the coupes and B the mugs. Squeeze a grip to stop. On your own controller, hold Select and Start.');
  }
  const keep = () => { if (game.s.score > game.s.best) game.s.best = game.s.score; if (game.s.best) kept.set(String(game.s.best)); };
  function stop() { if (!on) return; on = false; dress(); keep(); game.title(); since = 1; me.say('Your controllers work the room again.'); }
  return {
    glass, box, mat, spot, game, get playing() { return on; }, gripPauses: true, get handsFree() { return performance.now() - usedPad > 4000; }, start, pause: stop, press() { if (on) stop(); else start(); },
    watch(m, name) { if (m === guest) return; guest = m; who = name; dress(); }, get watching() { return !!guest && !on; }, // your friend's game, or nothing
    hear(what, n) { if (guest && !on) blip(what, Math.max(1, Math.min(12, n))); }, // a sound of theirs
    tick(dt, asleep) { // every frame while you are in the den. asleep: something else is being played in here, and this one waits
      if ((look -= dt) < 0) { look = .25; mat.material.color.copy(shade.copy(place.tone(under)).multiplyScalar(1.5)).addScalar(.1); } // it lies in the light of the room, but you can always find it
      if (asleep && !on && !guest) return; const now = performance.now(); let down = 0; since += dt;
      if (on) {
        let q = 0; for (const pad of pads.paired()) q |= pads.fromPad(pad); if (q) usedPad = now; if (swap.get() === '1') q = pads.swapped(q); const hands = me.session()?.inputSources || []; q |= pads.fromTouch(hands) | keys.down; for (const s of hands) if (s.gamepad?.buttons[0]?.pressed && !s.hand) q |= s.handedness === 'left' ? pads.B : pads.A; // the triggers work too: the right one is A, the left one B
        if ((q & (pads.SELECT | pads.START)) === (pads.SELECT | pads.START)) { both ||= now; if (now - both > HOLD) { stop(); return; } } else both = 0; if (!q) hush = false; if (!hush) down = (q & pads.LEFT ? LEFT : 0) | (q & pads.RIGHT ? RIGHT : 0) | (q & pads.A ? A : 0) | (q & pads.B ? B : 0);
      }
      if (on || guest) {
        if (out) { me.camera.getWorldPosition(here); const a = out.context, far = here.distanceTo(glass.position); side.set(1, 0, 0).transformDirection(me.camera.matrixWorld); pan.pan.setTargetAtTime(.5 * side.dot(here.sub(glass.position).normalize().negate()), a.currentTime, .05); out.gain.setTargetAtTime(me.loud() / 10 * Math.min(1, 1.2 / Math.max(.6, far)), a.currentTime, .05); }
      }
      const was = game.s.state; game.step(dt, down); if (on && was !== 'over' && game.s.state === 'over') keep(); if ((on || !guest) && since > (on ? QUICK : SLOW)) { since = 0; game.draw(g); map.needsUpdate = true; }
      const dim = place.def.arcade.dim(place.mood), k = on || guest ? Math.max(.6, dim) : dim; if (k !== last) { last = k; glass.material.color.setScalar(k); }
    },
  };
}
