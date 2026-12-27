// The lamps you can press, in any lighting. Each has light of its own, worked out by itself (`npm run bake -- <place> <mood> lamps`), and that is laid over the room's while the page runs.
// The room's own light is baked without them. Light adds up, so any of them can be off, low or bright without a file for every way they can stand: what a file holds is how much a lamp at its brightest adds at each corner of the room, before exposure.
// In a place: b.wire(name, () => ...) round a lamp's glowing shapes and its b.lamp()s, all as they are at their brightest, and an entry in `lamps`: { name, p, size, soft }, with p and size what you point at. A friend in the room sees them the way you set them.
export const OFF = 0, LOW = 1, FULL = 2, SAID = ['off', 'low', 'bright'], NEXT = [LOW, FULL, OFF]; // pressing goes from low to bright to off
export const BRIGHT = 3, SHINE = 1.3; // how strong a lamp is at its brightest, where a room's `lamps` says how strong they are when low. SHINE: the same for its shade
// How much of its brightest a low lamp is in one of the room's lightings: the light it throws, and the glow of its shade. bright: how strong it is at its brightest, if not the usual.
export const soft = (bright = BRIGHT) => ({ lamps, ember = 1 }) => [lamps / bright, (.2 + 1.1 * lamps) * ember / (.2 + 1.1 * SHINE)];

// A file: how many corners it lights and how many are its own shade, what 255 stands for, then which corners (each as steps from the last), then three bytes for each.
function open(file) {
  const head = new Uint32Array(file.buffer, file.byteOffset, 2), n = head[0] + head[1], step = new Uint32Array(file.buffer, file.byteOffset + 12, n), most = new Float32Array(file.buffer, file.byteOffset + 8, 1)[0];
  return { thrown: head[0], n, step, most, much: file.subarray(12 + n * 4, 12 + n * 7) };
}
const FINE = 512, TOP = 9, POWER = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
// room: a light file. lit: [file, light, glow] for each lamp that is on. Gives a new light file with them in it.
export function withLamps(room, lit, deep = 1) {
  const sum = new Float32Array(room.length), out = room.slice();
  for (const [file, light, glow] of lit) { const { thrown, n, step, most, much } = open(file); for (let i = 0, at = 0; i < n; i++) { if (i === thrown) at = 0; at += step[i]; const k = most * (i < thrown ? light : glow); for (let c = 0; c < 3; c++) sum[at * 3 + c] += k * POWER[much[i * 3 + c]]; } }
  const back = Float32Array.from({ length: 256 }, (_, i) => -Math.log(1 - Math.min(.9995, (i / 255) ** (2.2 / deep)))), shown = Uint8Array.from({ length: Math.ceil(FINE * Math.sqrt(TOP * 3)) + 1 }, (_, i) => Math.round(255 * (1 - Math.exp(-((i / FINE) ** 2))) ** (deep / 2.2)));
  for (let i = 0; i < sum.length; i++) if (sum[i] > 0) out[i] = Math.max(room[i], shown[Math.min(shown.length - 1, Math.round(FINE * Math.sqrt(back[room[i]] + sum[i])))]);
  return out;
}
