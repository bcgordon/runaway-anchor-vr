import { crc32, deflateRawSync } from 'node:zlib';

// Three very small programs of our own, one for each of the newer consoles, for the checks to play. The app doesn't have them.
// Each fills the screen with one color, and with a brighter one while a button is held: A on the Game Boy, the lowest one (B, cross) on the others. Each saves the byte 0x5a.
const at = (b, i, ...bytes) => { b.set(bytes.flat(), i); }, word = (n) => [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255], letters = (s) => [...s].map((c) => c.charCodeAt(0));

export function gameboy() { // black, white while A is held, and gray instead of black if it finds what it saved last time
  const b = new Uint8Array(32768); at(b, 0x100, 0x00, 0xc3, 0x50, 0x01); at(b, 0x104, 0xce, 0xed, 0x66, 0x66); at(b, 0x134, letters('ANCHOR')); at(b, 0x147, 0x03, 0x00, 0x02); b[0x14d] = b.slice(0x134, 0x14d).reduce((x, v) => (x - v - 1) & 255, 0);
  at(b, 0x150, 0x3e, 0x0a, 0xea, 0x00, 0x00, /* read it */ 0xfa, 0x00, 0xa0, 0xfe, 0x5a, 0x06, 0xff, 0x20, 0x02, 0x06, 0x55, /* save */ 0x3e, 0x5a, 0xea, 0x00, 0xa0, /* loop */ 0x3e, 0x10, 0xe0, 0x00, 0xf0, 0x00, 0xf0, 0x00, 0xcb, 0x47, 0x78, 0x20, 0x01, 0xaf, 0xe0, 0x47, 0x18, 0xee); return b;
}

export function superNes() { // blue, and green while B is held
  const b = new Uint8Array(32768); at(b, 0, 0x78, 0x18, 0xfb, 0xe2, 0x30, 0xa9, 0x8f, 0x8d, 0x00, 0x21, 0x9c, 0x05, 0x21, 0x9c, 0x2c, 0x21, 0xa9, 0x01, 0x8d, 0x00, 0x42, 0xa9, 0x5a, 0x8f, 0x00, 0x00, 0x70, /* loop, 27: wait for the picture to end */ 0xad, 0x12, 0x42, 0x10, 0xfb,
    /* and for the buttons */ 0xad, 0x12, 0x42, 0x4a, 0xb0, 0xfa, 0x9c, 0x21, 0x21, 0xad, 0x19, 0x42, 0x30, 0x0c, 0x9c, 0x22, 0x21, 0xa9, 0x40, 0x8d, 0x22, 0x21, 0x80, 0x0c, 0xea, 0xea, 0xa9, 0xe0, 0x8d, 0x22, 0x21, 0xa9, 0x03, 0x8d, 0x22, 0x21, 0xa9, 0x0f, 0x8d, 0x00, 0x21, /* wait for the next picture to begin */ 0xad, 0x12, 0x42, 0x30, 0xfb, 0x80, 0xcb);
  at(b, 0x7fc0, letters('RUNAWAY ANCHOR TEST  '), 0x20, 0x02, 0x05, 0x01, 0x01, 0x00, 0x00); at(b, 0x7fdc, 0xff, 0xff, 0, 0); at(b, 0x7ffc, 0x00, 0x80); const sum = b.reduce((x, v) => (x + v) & 0xffff, 0); at(b, 0x7fdc, word(sum ^ 0xffff).slice(0, 2), word(sum).slice(0, 2)); return b;
}

export function station(blue = 0x60) { // blue, and green while cross is held. A whole disc: 2352 bytes to a sector, with the file that says what to start
  const R = { zero: 0, v0: 2, a0: 4, a1: 5, a2: 6, a3: 7, t0: 8, t1: 9, t2: 10, t3: 11, t4: 12, sp: 29 }, code = [], here = 0x80010000, PAD = 0x8002, op = (n, s, t, i) => code.push((n << 26 | R[s] << 21 | R[t] << 16 | i & 0xffff) >>> 0), li = (r, v) => { op(15, 'zero', r, v >>> 16); op(13, r, r, v); }, call = (n) => { op(9, 'zero', 't1', n); op(9, 'zero', 't2', 0xb0); code.push((R.t2 << 21 | 31 << 11 | 9) >>> 0, 0); }, gpu = (port, v) => { li('t3', v); op(43, 't0', 't3', port); };
  li('sp', 0x801ffff0); li('a0', PAD * 65536); li('a1', 0x22); li('a2', PAD * 65536 + 64); li('a3', 0x22); call(0x12); call(0x13); li('t4', PAD * 65536 + 256); li('t3', 0x5a5a5a5a); op(43, 't4', 't3', 0); li('a0', 0); li('a1', 0x3f); li('a2', PAD * 65536 + 256); call(0x4e);
  li('t0', 0x1f801810); for (const v of [0x00000000, 0x08000001, 0x06c60260, 0x07040010, 0x05000000, 0x03000000]) gpu(4, v); const loop = code.length;
  li('t4', PAD * 65536); op(37, 't4', 't4', 2); code.push(0); op(12, 't4', 't4', 0x4000); li('t3', 0x02000000 | blue << 16); op(5, 't4', 'zero', 3); code.push(0); li('t3', 0x0200c000); op(43, 't0', 't3', 0); gpu(0, 0); gpu(0, 0x00f00140); li('t1', 60000); op(9, 't1', 't1', -1); op(5, 't1', 'zero', -2); code.push(0); op(4, 'zero', 'zero', loop - code.length - 1); code.push(0);
  const exe = new Uint8Array(4096); at(exe, 0, letters('PS-X EXE')); at(exe, 16, word(here), word(0), word(here), word(2048)); at(exe, 48, word(0x801ffff0)); at(exe, 2048, code.flatMap(word));
  const both = (n) => [...word(n), ...word(n).reverse()], two = (n) => [n & 255, n >> 8, n >> 8, n & 255], file = (name, sector, size, dir) => { const n = typeof name === 'string' ? letters(name) : [name], e = [0, 0, ...both(sector), ...both(size), 126, 1, 1, 0, 0, 0, 0, dir ? 2 : 0, 0, 0, ...two(1), n.length, ...n]; if (e.length % 2) e.push(0); e[0] = e.length; return e; };
  const cnf = letters('BOOT = cdrom:\\ANCHOR.EXE;1\r\nTCB = 4\r\nEVENT = 10\r\nSTACK = 801FFF00\r\n'), S = Array.from({ length: 180 }, () => new Uint8Array(2048)); at(S[16], 0, 1, letters('CD001'), 1, 0, letters('PLAYSTATION'.padEnd(32)), letters('ANCHOR'.padEnd(32))); at(S[16], 80, both(180)); at(S[16], 120, two(1), two(1), two(2048), both(10), word(18)); at(S[16], 156, file(0, 20, 2048, true)); at(S[17], 0, 255, letters('CD001'), 1);
  at(S[18], 0, 1, 0, word(20), 1, 0, 0, 0); at(S[20], 0, file(0, 20, 2048, true), file(1, 20, 2048, true), file('ANCHOR.EXE;1', 22, 4096), file('SYSTEM.CNF;1', 21, cnf.length)); at(S[21], 0, cnf); S[22].set(exe.slice(0, 2048)); S[23].set(exe.slice(2048));
  const out = new Uint8Array(S.length * 2352), bcd = (n) => Math.floor(n / 10) << 4 | n % 10; S.forEach((d, i) => { const n = i + 150; at(out, i * 2352, 0, Array(10).fill(255), 0, bcd(Math.floor(n / 4500)), bcd(Math.floor(n / 75) % 60), bcd(n % 75), 2, 0, 0, 8, 0, 0, 0, 8, 0); out.set(d, i * 2352 + 24); }); return out;
}
export const cue = (bin) => `FILE "${bin}" BINARY\r\n  TRACK 01 MODE2/2352\r\n    INDEX 01 00:00:00\r\n`;
export function zip(files) { // [name, bytes] each
  const u16 = (n) => word(n).slice(0, 2), body = [], list = []; let from = 0; for (const [name, bytes] of files) { const d = deflateRawSync(bytes), head = [...u16(20), 0, 0, ...u16(8), 0, 0, 0, 0, ...word(crc32(bytes)), ...word(d.length), ...word(bytes.length), ...u16(name.length), 0, 0], h = Buffer.from([0x50, 0x4b, 3, 4, ...head, ...letters(name)]); body.push(h, d); list.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0, ...head, ...Array(10).fill(0), ...word(from), ...letters(name)])); from += h.length + d.length; }
  const all = Buffer.concat(list); return Buffer.concat([...body, all, Buffer.from([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...word(all.length), ...word(from), 0, 0])]);
}
