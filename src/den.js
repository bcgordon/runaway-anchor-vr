import * as THREE from 'three';
import { panel, INK } from './panel.js';
import { memory } from './link.js';
import { sound } from './sounds.js';
import { gameConsole } from './tv/console.js';
import { KINDS, shelf, sort, tidy } from './tv/shelf.js';
import { paired, fromPad, fromTouch, fullPad, fullTouch, keyboard, small, swapped, turned, idle, idleTouch, CROSS, SELECT, START, L1, R1 } from './tv/pads.js';
import { stopwatch, written } from './stopwatch.js'; import { timeboard } from './timeboard.js'; import { rack } from './rack.js';
import stillUrl from './tv/still.png?inline';

// The television in the den, and the game consoles on the rug. Press it to play, and it asks for your own game files the first time.
// The files are read here, kept in this browser (src/tv/shelf.js) and never sent anywhere, to a friend in the room either. A friend who is in the den sees and hears what you play, and that is all they get (src/onlooker.js).
// While a game is on, the headset's thumbsticks and buttons belong to it, and not to walking about. Squeezing a grip gives them back; the consoles that need the grips for themselves want both held.
// me: { say, camera, session(), flat(): there is no headset on, quiet(): the music makes way, choose(): asks for files, begun(): a game has the controls, wave(sound, rate): what is heard, as it is made }
const keptSwap = memory('runaway-anchor-swap'), keptLoud = memory('runaway-anchor-tv'), HOLD = 600; // HOLD: how long Select and Start are held together to pause, in ms

export function television(place, me) {
  const { p, w, h, bow } = place.def.tv, shape = new THREE.PlaneGeometry(w, h, 20, 16), P = shape.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, bow * (1 - (P.getX(i) / w * 2) ** 2) * (1 - (P.getY(i) / h * 2) ** 2));
  const still = new THREE.TextureLoader().load(stillUrl); still.colorSpace = THREE.SRGBColorSpace; still.magFilter = THREE.NearestFilter; const ui = panel(1000, 772), glass = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: still })); glass.name = 'tv'; glass.position.set(...p); place.group.add(glass); place.hits.push(glass);
  let mode = 'idle', page = 'shelf', at = 0, sure = null, help = 'nes', games = [], loaded = null, tv = null, out = null, pan = null, busy = false, note = '', swap = keptSwap.get() === '1', loud = Number(keptLoud.get() || 6), hush = false, both = 0, usedPad = -1e9, guest = null, who = null, worn = null; // guest: the picture of a game your friend is playing, and who() is their name. worn: what the glass shows without it. page, at: what the menu shows, and how far along the shelf. sure: the game about to be taken off. loaded: the game in the console. hush: nothing counts until every button has been let go
  const carts = rack(place), keys = keyboard(window, () => mode === 'play'), look = () => shelf.list().then((l) => { games = l; carts.show(l); }, () => {}), ready = look(), hold = new THREE.Vector3(), side = new THREE.Vector3(), watch = stopwatch(place, { say: me.say, game: () => loaded, playing: () => mode === 'play' }), board = timeboard(place, { say: me.say, game: () => loaded, best: (id, kind) => watch.bestOf(id, kind) }); // watch: the stopwatch on top of the set. board: the times to beat, on the wall
  const wear = (...a) => { worn = a; dress(); }, dress = () => { const [map, kind, rows] = guest && mode !== 'play' ? [guest, 'tv'] : worn; if (!!map.isVideoTexture !== !!glass.material.map.isVideoTexture) glass.material.needsUpdate = true; /* a video's colors are read another way, or they come out pale */ glass.material.map = map; Object.assign(glass.userData, { kind, rows, size: kind === 'panel' ? [w, h] : new THREE.Vector3(w + .05, h + .05, .05) }); };

  async function turnOn() { // the first time only. Without sound it still plays
    if (tv) return; tv = gameConsole({ onTrouble(t) { loaded = null; note = `That game stopped: ${t}`; menu(); me.say(note); }, onKept(m) { if (loaded && !loaded.house) shelf.keep(loaded, m).catch((e) => console.warn(e)); }, onWave: me.wave }); const c = sound(); if (!c?.audioWorklet) return;
    out = c.createGain(); pan = c.createStereoPanner(); out.connect(pan).connect(c.destination); out.gain.value = 0; try { await tv.plug(c, out); } catch (e) { console.warn(e); }
  }
  async function play(game) { // game: one from the shelf, or nothing for our own cartridge
    if (busy) return; busy = true; note = ''; try {
      await turnOn(); if (!game) { loaded = null; await tv.insertHouse(); } else { const [files, memory] = await Promise.all([shelf.files(game), shelf.memory(game).catch(() => null)]); loaded = null; if (game.kind === 'nes') tv.insert(await files[0].blob.arrayBuffer(), memory); else tv.insertOther({ kind: game.kind, files, start: game.start, memory }); }
      loaded = game ? { ...game, title: tidy(game.name) } : { name: 'The house cartridge', title: 'The house cartridge', kind: 'nes', house: true }; help = loaded.kind;
    } catch (e) { note = 'The game did not start. Try it again.'; console.warn(e); busy = false; menu(); return; } busy = false; resume();
  }
  let swapTo = null, asked = 0; // another cartridge was pressed while a game was paused, and when
  function pick(game) { // a cartridge on the bookcase (src/rack.js)
    if (mode === 'play' || busy) return; if (guest) { me.say(`${who()} is playing. It is yours when they pause.`); return; } if (loaded?.id === game.id) { resume(); return; }
    if (loaded && !loaded.house && (swapTo !== game.id || performance.now() - asked > 8000)) { swapTo = game.id; asked = performance.now(); me.say(`${loaded.title} is still paused. Press ${tidy(game.name)} again to swap them.`); return; } swapTo = null; play(game);
  }
  const big = () => loaded?.kind === 'super' || loaded?.kind === 'station'; // the consoles that need every button there is
  function resume() {
    mode = 'play'; hush = true; both = 0; watch.ignore(); wear(tv.map, 'tv'); me.quiet(); me.begun?.();
    me.say(!me.flat() ? `Playing. ${big() ? 'Hold both grips' : 'Squeeze a grip'} to pause. On your own controller, hold Select and Start.${big() || watch.away ? '' : ' A trigger, or a shoulder button on yours, works the stopwatch.'}` : `Playing. Arrow keys, ${big() ? 'X, Z, S and A for the four buttons, Q and W for the shoulders' : 'X for A, Z for B'}, Enter for Start and the right Shift for Select. ${watch.away ? '' : 'T works the stopwatch. '}Press Escape or click the TV to pause.`);
  }
  function pause() { if (mode !== 'play') return; tv.keep(); page = 'shelf'; menu(); me.say('Paused. Your controllers work the room again.'); }
  function off() { mode = 'idle'; note = ''; wear(still, 'tv'); me.say('The TV is off.'); }
  const flip = () => { swap = !swap; keptSwap.set(swap ? '1' : ''); draw(); }, louder = (d) => { loud = Math.max(0, Math.min(10, loud + d)); keptLoud.set(String(loud)); draw(); }, turn = (p, n = 0) => { page = p; at = n; sure = null; note = ''; draw(); };
  function menu() { mode = 'menu'; draw(); wear(ui.map, 'panel', ui.rows); }
  async function takeOff(g) { if (sure !== g.id) { sure = g.id; draw(); return; } sure = null; await shelf.remove(g).catch((e) => console.warn(e)); watch.forget(g.id); board.show(); if (loaded?.id === g.id) loaded = null; await look(); note = `${tidy(g.name)} is off the shelf.`; draw(); }
  const disc = () => { const n = ((loaded.disc || 0) + 1) % tv.discs; loaded.disc = n; tv.disc(n); resume(); me.say(`Disc ${n + 1} is in.`); };

  // ---- the menu. Four rows for games, and the rest always in the same place
  const TOP = 112, STEP = 102, TALL = 92, wide = 920;
  function draw() { ui.clear(); ({ shelf: drawShelf, more: drawMore, off: drawOff, watch: drawWatch })[page](); ui.done(); }
  function title(t) { ui.text(t, 40, 80, { size: 54, weight: 900, color: INK.gold }); }
  function row(i, label, go, { tag, on, wide: w = wide } = {}) { const y = TOP + i * STEP; ui.button(label, 40, y, w, TALL, go, { size: w < wide ? 40 : 44, on, align: 'left', max: tag ? 680 : w - 60 }); if (tag) ui.text(tag, 930, y + 58, { size: 30, weight: 400, align: 'right', color: on ? INK.navy : INK.soft }); }
  function pages(list, room) { const n = Math.max(1, Math.ceil(list.length / room)); at = Math.min(at, n - 1); if (n > 1) { ui.button('‹', 640, 22, 84, 74, () => { at = (at + n - 1) % n; draw(); }, { size: 50 }); ui.text(`${at + 1} of ${n}`, 800, 72, { size: 34, weight: 400, align: 'center' }); ui.button('›', 876, 22, 84, 74, () => { at = (at + 1) % n; draw(); }, { size: 50 }); } return list.slice(at * room, (at + 1) * room); }
  function foot(t) { ui.text(note || t, 40, 752, { size: 32, weight: 400, color: note ? INK.gold : INK.soft, max: wide }); }
  function drawShelf() {
    title(loaded ? 'Paused' : 'Game time'); let i = 0; if (loaded) row(i++, `Keep playing ${loaded.title}`, resume, { on: true }); if (loaded && tv.discs > 1) row(i++, `Put in disc ${((loaded.disc || 0) + 1) % tv.discs + 1} of ${tv.discs}`, disc);
    const rest = games.filter((g) => g.id !== loaded?.id); for (const g of pages(rest, 4 - i)) row(i++, `Play ${tidy(g.name)}`, () => play(g), { tag: KINDS[g.kind], on: games.length === 1 && !loaded });
    if (!games.length && !loaded) { ui.lines('Your own games go here: NES, Super NES, Game Boy and PS1. Pick the files once, and they stay on this shelf.', 40, 170, wide, { size: 42, color: INK.soft }); }
    ui.button(games.length ? 'Add games' : 'Pick my game files', 40, 530, 440, TALL, me.choose, { size: 44, on: !games.length && !loaded }); if (!loaded?.house) ui.button('Play the house cartridge', 496, 530, 464, TALL, () => play(null), { size: 38 });
    ui.button('More', 40, 632, 150, 80, () => turn('more'), { size: 40 }); ui.button('–', 206, 632, 84, 80, () => louder(-1), { size: 54 }); ui.text(`Sound ${loud}`, 376, 686, { size: 36, align: 'center' }); ui.button('+', 462, 632, 84, 80, () => louder(1), { size: 54 }); ui.button('Stopwatch', 562, 632, 250, 80, () => turn('watch'), { size: 40 }); ui.button('Off', 828, 632, 132, 80, off, { size: 40 });
    const slow = loaded && tv.frames > 200 && !loaded.house ? `It ran at ${Math.min(100, Math.round(tv.speed * 100))}% of full speed, ${tv.spent.toFixed(1)} ms a frame. ` : ''; foot(slow || (games.length ? 'Your games stay in this browser.' : 'A .zip is fine too. They stay in this browser, and are never sent.'));
  }
  const HELP = { // what the headset's own controllers do, then a Bluetooth one
    nes: ['Either thumbstick is the cross. A is A, B is B.', 'X is Select, Y is Start. Squeeze a grip to pause.'],
    super: ['A is B, B is A. Right trigger is Y, left trigger is X.', 'Grips are L and R. X is Select, Y is Start. Hold both grips to pause.'],
    station: ['A is cross, B is circle. Right trigger is square, left is triangle.', 'Grips are L1 and R1, pressing the sticks in is L2 and R2. X is Select, Y is Start. Hold both grips to pause.'],
  }; HELP.gameboy = HELP.nes;
  function drawMore() {
    title('Controls'); let x = 40; for (const [k, label] of Object.entries(KINDS)) { ui.button(label, x, TOP, 218, 80, () => { help = k; draw(); }, { size: 34, on: help === k }); x += 234; }
    ui.lines(HELP[help].join(' '), 40, 252, wide, { size: 38 }); ui.lines('On a Bluetooth controller the buttons are where you expect them. Hold Select and Start to pause.', 40, 446, wide, { size: 34, color: INK.soft });
    ui.button(swap ? 'A and B: swapped' : 'Swap A and B', 40, 530, 440, TALL, flip, { size: 40, on: swap }); if (games.length) ui.button('Take a game off', 496, 530, 464, TALL, () => turn('off'), { size: 40 }); ui.button('Back', 40, 632, 200, 80, () => turn('shelf'), { size: 40 }); foot('The swap is for Bluetooth controllers that have them reversed.');
  }
  function drawWatch() { // the stopwatch on top of the set, for the consoles that need every button, and to keep a time
    const s = watch.state, b = watch.best, again = (f) => () => { f(); draw(); }, two = board.isFor(watch.id), keepIt = (kind) => { watch.keep(kind); board.show(); note = two ? 'Kept. It is on the board on the wall.' : `Kept, for ${loaded.title}.`; draw(); }, // two: the board on the wall is for this game, and has two lists
      own = loaded && big(); title('Stopwatch'); if (s === 'still') ui.text(watch.text(), 930, 80, { size: 54, weight: 900, align: 'right' });
    const put = (x, w, name, what) => ui.button(`${what.away ? 'Show' : 'Hide'} the ${name}`, x, 632, w, 80, () => { what.away = !what.away; draw(); }, { size: 36, on: what.away }), ends = (t) => { ui.button('Back', 40, 632, 160, 80, () => turn('shelf'), { size: 40 }); put(216, 392, 'stopwatch', watch); put(624, 336, 'board', board); foot(t); };
    if (watch.away) { ui.lines('The stopwatch is put away, so you can practice in peace. No button works it in a game. Your best times are kept.', 40, 170, wide, { size: 42, color: INK.soft }); ends('They stay put away until you bring them back.'); return; }
    row(0, { zero: 'Start it', runs: 'Stop it', still: 'Carry on, as if it never stopped' }[s], again(watch.press), { on: s === 'zero' }); row(1, 'Set it to zero', again(watch.zero)); row(2, watch.first ? 'Starts on my first move in the game' : 'Starts when I press', again(watch.flip), { tag: 'Change' });
    if (s === 'still' && loaded) row(3, `Keep ${watch.text()} as my best`, () => keepIt('clean'), { on: b === null || watch.time < b, tag: b === null || two ? '' : `now ${written(b)}`, wide: two ? 600 : wide }); else ui.text(b === null ? 'Stop it at the end of a game to keep the time here.' : `Your best: ${written(b)}`, 40, 478, { size: 34, weight: 400, color: INK.soft, max: wide });
    if (s === 'still' && loaded && two) ui.button('Out of bounds', 656, TOP + 3 * STEP, 304, TALL, () => keepIt('free'), { size: 38 });
    ui.lines(own ? 'This console needs every button there is. With the headset’s controllers, start and stop it here, or start it with your first move.' : 'In a game it is either trigger, a shoulder button on your own controller, or T on a keyboard. Once it is stopped, hold that for zero.', 40, 556, wide, { size: 31, color: INK.soft, gap: 1.2 });
    ends('It runs on while you are paused.');
  }
  function drawOff() { title('Take one off'); pages(games, 4).forEach((g, i) => row(i, sure === g.id ? `Sure? Press again: ${tidy(g.name)}` : tidy(g.name), () => takeOff(g), { tag: KINDS[g.kind], on: sure === g.id })); ui.button('Back', 40, 632, 200, 80, () => turn('shelf'), { size: 40 }); foot('What it saved goes with it. Your own file, where you got it, is not touched.'); }
  wear(still, 'tv');
  return {
    glass, ui, ready, stopwatch: watch, board, rack: carts, pick, get mode() { return mode; }, get playing() { return mode === 'play'; }, get game() { return loaded; }, get games() { return games; }, get tv() { return tv; }, get loud() { return loud; }, get gripPauses() { return !big(); }, pause, menu, play, off, resume,
    watch(map, name) { if (map === guest) return; guest = map; who = name; dress(); }, get watching() { return !!guest && mode !== 'play'; }, // your friend's game, or nothing
    async press() { await ready; if (mode === 'play') pause(); else if (guest) me.say(`${who()} is playing. It is yours when they pause.`); else if (mode === 'idle') { if (loaded) resume(); else if (games.length === 1) play(games[0]); else { page = 'shelf'; menu(); } } },
    get handsFree() { return performance.now() - usedPad > 4000; }, // nobody is using a Bluetooth controller, so a pinch means something
    async take(files) { // the files the visitor picked. How many games they made
      if (!files?.length) return 0; me.say('Putting them on the shelf…'); let found; try { found = await sort(files); } catch (e) { console.warn(e); found = { games: [], wrong: ['Those files could not be read. Try again.'] }; }
      const { games: got, wrong } = found; let kept = true; for (const g of got) kept = await shelf.add(g) && kept; navigator.storage?.persist?.().catch(() => {}); await look();
      note = wrong[0] || (kept ? '' : 'It will play now, but there was no room to keep it.'); page = 'shelf'; at = 0; if (mode === 'play') pause(); menu();
      me.say([got.length === 1 && `${tidy(got[0].name)} is ready.`, got.length > 1 && `${got.length} games are ready.`, note, got.length && 'Press the TV to play, or go into VR first.'].filter(Boolean).join(' ')); return got.length;
    },
    tick() { // every frame while you are in the den
      watch.tick(performance.now());
      if (mode !== 'play' || !tv) return; const now = performance.now(), hands = me.session()?.inputSources, all = paired(); let down, sticks, stop;
      if (big()) {
        const own = loaded.kind === 'station', pads = all.map((q) => fullPad(q, own)), touch = fullTouch(hands, own), pad = pads.reduce((d, q) => d | q.down, 0); if (pad) usedPad = now; down = (swap ? turned(pad) : pad) | touch.down | keys.full; stop = (touch.down & (L1 | R1)) === (L1 | R1);
        sticks = [touch, ...pads].map((q) => q.sticks).reduce((a, b) => a.map((v, i) => (Math.abs(b[i]) > Math.abs(v) ? b[i] : v)));
      } else { const pad = all.reduce((d, q) => d | fromPad(q), 0); if (pad) usedPad = now; down = (swap ? swapped(pad) : pad) | fromTouch(hands) | keys.down; if (loaded?.kind === 'gameboy') down = small(down); }
      if (stop || (down & (SELECT | START)) === (SELECT | START)) { both ||= now; if (now - both > HOLD) { pause(); return; } } else both = 0; if (!down) hush = false; watch.feel(keys.clock || idleTouch(hands, loaded?.kind) || all.some((q) => idle(q, loaded?.kind)), !hush && !!(down & CROSS), now); tv.tick(now, hush ? 0 : down, sticks);
      if (out) { me.camera.getWorldPosition(hold); const far = hold.distanceTo(glass.position), c = out.context; side.set(1, 0, 0).transformDirection(me.camera.matrixWorld); pan.pan.setTargetAtTime(.55 * side.dot(hold.sub(glass.position).normalize().negate()), c.currentTime, .05); out.gain.setTargetAtTime(loud / 10 * Math.min(1, 1.9 / Math.max(.6, far)), c.currentTime, .05); }
    },
  };
}
