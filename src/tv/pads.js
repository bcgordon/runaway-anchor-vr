// Which of the old console's eight buttons are down, from whatever is in your hands: a Bluetooth controller, the headset's own, or a keyboard.
export const A = 1, B = 2, SELECT = 4, START = 8, UP = 16, DOWN = 32, LEFT = 64, RIGHT = 128, NAMES = [[UP, 'Up'], [DOWN, 'Down'], [LEFT, 'Left'], [RIGHT, 'Right'], [SELECT, 'Select'], [START, 'Start'], [B, 'B'], [A, 'A']];
const lean = (x = 0, y = 0, k = .5) => (x < -k ? LEFT : 0) | (x > k ? RIGHT : 0) | (y < -k ? UP : 0) | (y > k ? DOWN : 0), on = (pad, i) => !!pad.buttons[i]?.pressed;

const ORDER = { 0: B, 1: A, 2: B, 3: A, 8: SELECT, 9: START, 12: UP, 13: DOWN, 14: LEFT, 15: RIGHT }, HAT = [UP, UP | RIGHT, RIGHT, RIGHT | DOWN, DOWN, DOWN | LEFT, LEFT, LEFT | UP]; // HAT: some controllers report the cross as one dial of eight steps
export const swapped = (down) => (down & ~3) | (down & 1) << 1 | (down & 2) >> 1; // A for B and B for A, for controllers that name them the other way round
export function fromPad(pad) {
  let down = lean(pad.axes[0], pad.axes[1]); for (const [i, b] of Object.entries(ORDER)) if (on(pad, i)) down |= b;
  const hat = pad.axes[9]; if (hat !== undefined && hat >= -1.01 && hat <= 1.01 && pad.mapping !== 'standard') down |= HAT[Math.round((hat + 1) * 3.5)]; return down;
}
// Everything paired with the headset or the computer. The headset's own controllers aren't in this list during a visit: they come with the visit.
// Some browsers list them on an ordinary page, though, and they must not be taken for a Bluetooth one.
const HEADSETS = /oculus|meta quest|touch (pro|plus|controller)|xr-standard|openxr/i;
export const paired = () => { try { return [...navigator.getGamepads()].filter((p) => p?.connected && p.mapping !== 'xr-standard' && !HEADSETS.test(p.id)); } catch { return []; } };

// The headset's own: either thumbstick is the cross, A and B are themselves, X is Select and Y is Start.
export function fromTouch(sources) {
  let down = 0; for (const s of sources || []) { const p = s.gamepad; if (!p || s.hand) continue; down |= lean(p.axes[2], p.axes[3]); if (s.handedness === 'right') down |= (on(p, 4) ? A : 0) | (on(p, 5) ? B : 0); if (s.handedness === 'left') down |= (on(p, 4) ? SELECT : 0) | (on(p, 5) ? START : 0); } return down;
}

// ---- the newer consoles have more buttons. The cross, Select and Start are the same numbers as above, and the rest are:
export const LOW = 1, WEST = 2, EAST = 256, NORTH = 512, L1 = 1024, R1 = 2048, L2 = 4096, R2 = 8192, L3 = 16384, R3 = 32768; // LOW, EAST, WEST, NORTH: the four on the right by where they are. On the Super NES that is B, A, Y, X, and on the PS1 cross, circle, square, triangle
export const small = (down) => (down & 0xfc) | (down & A) << 8 | (down & B) >> 1; // the Game Boy has only the first console's eight
export const turned = (down) => (down & ~(LOW | WEST | EAST | NORTH)) | (down & LOW) << 8 | (down & EAST) >> 8 | (down & WEST) << 8 | (down & NORTH) >> 8; // the same swap as above, for all four
const PLACES = [LOW, EAST, WEST, NORTH, L1, R1, L2, R2, SELECT, START, L3, R3, UP, DOWN, LEFT, RIGHT], stick = (x = 0, y = 0) => (Math.hypot(x, y) < .12 ? [0, 0] : [x, y]);
export function fullPad(pad, sticks) { // sticks: whether the game wants the thumbsticks for themselves. Without it the left one is the cross
  let down = sticks ? 0 : lean(pad.axes[0], pad.axes[1]); PLACES.forEach((b, i) => { if (on(pad, i)) down |= b; });
  if (pad.mapping !== 'standard') down |= fromPad({ axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, pad.axes[9]], buttons: [], mapping: '' }); return { down, sticks: [...stick(pad.axes[0], pad.axes[1]), ...stick(pad.axes[2], pad.axes[3])] };
}
// The headset's own controllers have no cross, so the left thumbstick is both that and itself. Triggers and grips do what is missing.
export function fullTouch(sources, sticks) {
  let down = 0, all = [0, 0, 0, 0]; for (const s of sources || []) {
    const p = s.gamepad; if (!p || s.hand) continue; const right = s.handedness === 'right', [x, y] = stick(p.axes[2], p.axes[3]); if (right) all = [all[0], all[1], x, y]; else all = [x, y, all[2], all[3]]; if (!right || !sticks) down |= lean(p.axes[2], p.axes[3]);
    (right ? [WEST, R1, 0, R2, LOW, EAST] : [NORTH, L1, 0, L2, SELECT, START]).forEach((b, i) => { if (on(p, i)) down |= b; });
  } return { down, sticks: all };
}

// The buttons a game has no use for, which work the stopwatch (src/stopwatch.js). A controller's four shoulder buttons, or the lower two if the Super NES has the others; a PS1 game wants them all. Of the headset's own controllers, the triggers.
export const CROSS = UP | DOWN | LEFT | RIGHT; const wants = (kind) => kind === 'super' || kind === 'station';
export const idle = (pad, kind) => (kind === 'station' || (kind === 'super' && pad.mapping !== 'standard') ? [] : kind === 'super' || pad.mapping !== 'standard' ? [6, 7] : [4, 5, 6, 7]).some((i) => on(pad, i)); // on a controller of no known kind, only 6 and 7 are sure to be shoulder buttons
export const idleTouch = (sources, kind) => !wants(kind) && [...sources || []].some((s) => s.gamepad && !s.hand && on(s.gamepad, 0));

const MORE = { KeyX: EAST, KeyZ: LOW, KeyS: NORTH, KeyA: WEST, KeyQ: L1, KeyW: R1, KeyE: L2, KeyR: R2 };
const KEYS = { ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT, KeyX: A, KeyZ: B, Enter: START, ShiftRight: SELECT };
export function keyboard(target = window, when = () => true) { // when: whether the keys are wanted just now
  // some small controllers pair as a keyboard, so this counts what arrives, too
  const me = { down: 0, full: 0, clock: false, last: '', count: 0 }; // clock: the T, for the stopwatch
  target.addEventListener('keydown', (e) => { if (!when() || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, button, a, label')) return; if (!e.repeat) { me.last = e.code || e.key; me.count++; } const b = KEYS[e.code], m = MORE[e.code] || b; if (m) { me.down |= b || 0; me.full |= m; e.preventDefault(); } if (e.code === 'KeyT') me.clock = true; }); target.addEventListener('keyup', (e) => { me.down &= ~(KEYS[e.code] || 0); me.full &= ~(MORE[e.code] || KEYS[e.code] || 0); if (e.code === 'KeyT') me.clock = false; }); target.addEventListener('blur', () => { me.down = me.full = 0; me.clock = false; }); return me;
}
