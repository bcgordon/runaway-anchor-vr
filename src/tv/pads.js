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

const KEYS = { ArrowUp: UP, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowRight: RIGHT, KeyX: A, KeyZ: B, Enter: START, ShiftRight: SELECT };
export function keyboard(target = window, when = () => true) { // when: whether the keys are wanted just now
  // some small controllers pair as a keyboard, so this counts what arrives, too
  const me = { down: 0, last: '', count: 0 }; target.addEventListener('keydown', (e) => { if (!when() || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, button, a, label')) return; if (!e.repeat) { me.last = e.code || e.key; me.count++; } const b = KEYS[e.code]; if (b) { me.down |= b; e.preventDefault(); } }); target.addEventListener('keyup', (e) => { me.down &= ~(KEYS[e.code] || 0); }); target.addEventListener('blur', () => { me.down = 0; }); return me;
}
