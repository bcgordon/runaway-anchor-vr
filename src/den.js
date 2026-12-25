import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { memory } from './link.js';
import { sound } from './sounds.js';
import { gameConsole, cartridge, isGame } from './tv/console.js';
import { paired, fromPad, fromTouch, keyboard, swapped, SELECT, START } from './tv/pads.js';
import stillUrl from './tv/still.png?inline';

// The television in the den, and the old game console on the rug. Press it to play, and it asks for your own game file the first time.
// The file is read here, kept in this browser (src/tv/console.js) and never sent anywhere, to a friend in the room either: nothing in this file is given to src/together.js.
// While a game is on, the headset's thumbsticks and buttons belong to it, and not to walking about. Squeezing a grip gives them back.
// me: { say, camera, session(), flat(): there is no headset on, quiet(): the music makes way, choose(): asks for a file, begun(): a game has the controls }
const keptSwap = memory('runaway-anchor-swap'), keptLoud = memory('runaway-anchor-tv'), HOLD = 600; // HOLD: how long Select and Start are held together to pause, in ms

export function television(place, me) {
  const { p, w, h, bow } = place.def.tv, shape = new THREE.PlaneGeometry(w, h, 20, 16), P = shape.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, bow * (1 - (P.getX(i) / w * 2) ** 2) * (1 - (P.getY(i) / h * 2) ** 2));
  const still = new THREE.TextureLoader().load(stillUrl); still.colorSpace = THREE.SRGBColorSpace; still.magFilter = THREE.NearestFilter; const ui = panel(1000, 772), glass = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: still })); glass.name = 'tv'; glass.position.set(...p); place.group.add(glass); place.hits.push(glass);
  let mode = 'idle', mine = null, loaded = null, tv = null, out = null, pan = null, busy = false, note = '', swap = keptSwap.get() === '1', loud = Number(keptLoud.get() || 6), hush = false, both = 0, usedPad = -1e9; // loaded: the game in the console. hush: nothing counts until every button has been let go
  const keys = keyboard(window, () => mode === 'play'), ready = cartridge.get().then((g) => { mine = g || null; }, () => {}), hold = new THREE.Vector3(), side = new THREE.Vector3();
  const wear = (map, kind, rows) => { glass.material.map = map; Object.assign(glass.userData, { kind, rows, size: kind === 'panel' ? [w, h] : new THREE.Vector3(w + .05, h + .05, .05) }); };

  async function turnOn() { // the first time only. Without sound it still plays
    if (tv) return; tv = gameConsole({ onTrouble(t) { loaded = null; note = `That game stopped: ${t}`; menu(); me.say(note); } }); const c = sound(); if (!c?.audioWorklet) return;
    out = c.createGain(); pan = c.createStereoPanner(); out.connect(pan).connect(c.destination); out.gain.value = 0; try { await tv.plug(c, out); } catch (e) { console.warn(e); }
  }
  async function play(game) { // game: { name, bytes }, or nothing for our own cartridge
    if (busy) return; busy = true; note = ''; try { await turnOn(); if (game) tv.insert(game.bytes); else await tv.insertHouse(); loaded = { name: game?.name || 'The house cartridge', house: !game }; } catch (e) { note = 'The game did not start. Try it again.'; console.warn(e); busy = false; menu(); return; } busy = false; resume();
  }
  function resume() { mode = 'play'; hush = true; both = 0; wear(tv.map, 'tv'); me.quiet(); me.begun?.(); me.say(me.flat() ? 'Playing. Arrow keys, X for A, Z for B, Enter for Start and the right Shift for Select. Press Escape or click the TV to pause.' : 'Playing. Squeeze a grip to pause. On your own controller, hold Select and Start.'); }
  function pause() { if (mode !== 'play') return; menu(); me.say('Paused. Your controllers work the room again.'); }
  function off() { mode = 'idle'; note = ''; wear(still, 'tv'); me.say('The TV is off.'); }
  const flip = () => { swap = !swap; keptSwap.set(swap ? '1' : ''); draw(); }, louder = (d) => { loud = Math.max(0, Math.min(10, loud + d)); keptLoud.set(String(loud)); draw(); };
  function menu() { mode = 'menu'; draw(); wear(ui.map, 'panel', ui.rows); }
  function draw() {
    ui.clear(); const wide = 920, row = (label, y, go, o) => ui.button(label, 40, y, wide, 126, go, { size: 54, ...o }); ui.text(loaded ? 'Paused' : 'Game time', 40, 84, { size: 58, weight: 900, color: INK.gold }); if (loaded) ui.text(loaded.name, 960, 82, { size: 36, weight: 400, color: INK.soft, align: 'right', max: 620 });
    let y = 116; if (loaded) { row('Keep playing', y, resume, { on: true }); y += 140; } if (mine && (!loaded || loaded.house)) { row(`Play ${mine.name}`, y, () => play(mine), { on: !loaded }); y += 140; }
    row(mine ? 'Pick another game file' : 'Pick my game file', y, me.choose, { on: !mine && !loaded }); y += 140; if (!loaded?.house) { row('Play the house cartridge', y, () => play(null)); y += 140; }
    ui.button(swap ? 'A and B: swapped' : 'Swap A and B', 40, y, 400, 126, flip, { size: 46, on: swap }); ui.button('–', 456, y, 104, 126, () => louder(-1), { size: 64 }); ui.text(loud, 612, y + 80, { size: 54, align: 'center' }); ui.button('+', 664, y, 104, 126, () => louder(1), { size: 64 }); ui.button('Off', 784, y, 176, 126, off, { size: 46 }); y += 140;
    const foot = note || (mine ? 'Your game file stays in this browser.' : 'A .nes file of your own. It stays in this browser and is never sent.'); ui.text(foot, 40, Math.min(744, y + 38), { size: 34, weight: 400, color: note ? INK.gold : INK.soft, max: wide }); ui.done();
  }
  wear(still, 'tv');
  return {
    glass, ui, ready, get mode() { return mode; }, get playing() { return mode === 'play'; }, get game() { return loaded; }, get mine() { return mine; }, get tv() { return tv; }, get loud() { return loud; }, pause, menu, play, off, resume,
    async press() { await ready; if (mode === 'play') pause(); else if (mode === 'idle') { if (loaded) resume(); else if (mine) play(mine); else menu(); } },
    get handsFree() { return performance.now() - usedPad > 4000; }, // nobody is using a Bluetooth controller, so a pinch means something
    async take(file) { // a file the visitor picked
      if (!file) return false; const bytes = await file.arrayBuffer(); if (!isGame(new Uint8Array(bytes))) { note = 'That isn’t a game file this TV can play. Look for one ending in .nes.'; me.say(`${note} If it is a .zip, open it first.`); menu(); return false; }
      mine = { name: file.name.replace(/\.nes$/i, ''), bytes }; loaded = null; note = ''; await cartridge.set(mine.name, bytes).catch(() => { note = 'It will play, but this browser would not keep it for next time.'; }); navigator.storage?.persist?.().catch(() => {}); menu(); me.say(note || 'Your game is ready. Press the TV to play, or go into VR first.'); return true;
    },
    tick() { // every frame while you are in the den
      if (mode !== 'play' || !tv) return; const pads = paired().reduce((all, q) => all | fromPad(q), 0), now = performance.now(), down = (swap ? swapped(pads) : pads) | fromTouch(me.session()?.inputSources) | keys.down; if (pads) usedPad = now;
      if ((down & (SELECT | START)) === (SELECT | START)) { both ||= now; if (now - both > HOLD) { pause(); return; } } else both = 0; if (!down) hush = false; tv.tick(now, hush ? 0 : down);
      if (out) { me.camera.getWorldPosition(hold); const far = hold.distanceTo(glass.position), c = out.context; side.set(1, 0, 0).transformDirection(me.camera.matrixWorld); pan.pan.setTargetAtTime(.55 * side.dot(hold.sub(glass.position).normalize().negate()), c.currentTime, .05); out.gain.setTargetAtTime(loud / 10 * Math.min(1, 1.9 / Math.max(.6, far)), c.currentTime, .05); }
    },
  };
}
