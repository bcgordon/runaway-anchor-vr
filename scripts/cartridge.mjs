// Makes the house cartridge, src/tv/house.bin: a tiny game of our own for the old game console, so there is something to play with nobody's game file.
// Run with: node scripts/cartridge.mjs. A diver swims about, a little tune plays, and every button lights its own lamp.
import { writeFileSync } from 'node:fs';

// ---- a very small assembler: one instruction a line, `name:` for a place, $ for hexadecimal, < and > for the low and high byte of a place
const OPS = { imp: { sei: 0x78, cld: 0xd8, txs: 0x9a, inx: 0xe8, iny: 0xc8, dex: 0xca, dey: 0x88, rti: 0x40, rts: 0x60, tax: 0xaa, tay: 0xa8, txa: 0x8a, tya: 0x98, pha: 0x48, pla: 0x68, clc: 0x18, sec: 0x38 }, acc: { lsr: 0x4a, asl: 0x0a },
  imm: { lda: 0xa9, ldx: 0xa2, ldy: 0xa0, cmp: 0xc9, cpx: 0xe0, cpy: 0xc0, and: 0x29, ora: 0x09, eor: 0x49, adc: 0x69, sbc: 0xe9 }, zp: { lda: 0xa5, sta: 0x85, ldx: 0xa6, stx: 0x86, ldy: 0xa4, sty: 0x84, inc: 0xe6, dec: 0xc6, cmp: 0xc5, and: 0x25, ora: 0x05, eor: 0x45, adc: 0x65, rol: 0x26, lsr: 0x46, bit: 0x24 },
  abs: { lda: 0xad, sta: 0x8d, stx: 0x8e, sty: 0x8c, bit: 0x2c, jmp: 0x4c, jsr: 0x20 }, abx: { lda: 0xbd, sta: 0x9d }, aby: { lda: 0xb9, sta: 0x99 }, iny: { lda: 0xb1 }, rel: { bne: 0xd0, beq: 0xf0, bpl: 0x10, bmi: 0x30, bcc: 0x90, bcs: 0xb0 } };
function assemble(text, base, places) {
  const lines = text.split('\n').map((l) => l.replace(/;.*/, '').trim()).filter(Boolean); let out = [];
  for (const pass of [0, 1]) {
    out = []; const num = (s) => { const half = '<>'.includes(s[0]) ? s[0] : '', t = half ? s.slice(1) : s, m = /^([^+]+)(?:\+(\d+))?$/.exec(t), n = m[1]; let v = n[0] === '$' ? parseInt(n.slice(1), 16) : /^\d/.test(n) ? +n : places[n]; if (v === undefined) { if (pass) throw new Error(`Where is ${n}?`); v = base; } v += +(m[2] || 0); return half === '<' ? v & 255 : half === '>' ? v >> 8 : v; };
    for (const l of lines) {
      if (l.endsWith(':')) { places[l.slice(0, -1)] = base + out.length; continue; }
      const [op, arg = ''] = l.split(/\s+/), two = (v) => [v & 255, v >> 8], put = (kind, ...b) => { const c = OPS[kind][op]; if (c === undefined) throw new Error(`${l}?`); out.push(c, ...b); };
      if (!arg) put(op in OPS.imp ? 'imp' : 'acc'); else if (arg[0] === '#') put('imm', num(arg.slice(1))); else if (op in OPS.rel) { const d = num(arg) - (base + out.length + 2); if (pass && (d < -128 || d > 127)) throw new Error(`${l} is too far`); put('rel', d & 255); }
      else if (arg.startsWith('(')) put('iny', num(arg.slice(1, -3))); else if (arg.endsWith(',x')) put('abx', ...two(num(arg.slice(0, -2)))); else if (arg.endsWith(',y')) put('aby', ...two(num(arg.slice(0, -2)))); else { const v = num(arg); if (v < 256 && op in OPS.zp) put('zp', v); else put('abs', ...two(v)); }
    }
  }
  return out;
}

// ---- the pictures: 8 by 8 tiles in three colours and nothing. `.` is nothing.
const FONT = { A: '7e1111117e', B: '7f49494936', C: '3e41414122', D: '7f4141221c', E: '7f49494941', F: '7f09090901', G: '3e4149497a', H: '7f0808087f', I: '00417f4100', K: '7f08142241', L: '7f40404040', M: '7f020c027f', N: '7f0408107f', O: '3e4141413e', P: '7f09090906', R: '7f09192946', S: '4649494931', T: '01017f0101', U: '3f4040403f', V: '1f2040201f', W: '3f4038403f', Y: '0708700807' };
const tiles = new Uint8Array(8192), draw = (n, rows, bank = 0) => rows.forEach((r, y) => [...r].forEach((c, x) => { const v = '.123'.indexOf(c); for (const k of [0, 1]) if (v >> k & 1) tiles[bank * 4096 + n * 16 + k * 8 + y] |= 128 >> x; }));
const LETTER = {}; Object.keys(FONT).forEach((c, i) => { LETTER[c] = 64 + i; const cols = FONT[c].match(/../g).map((h) => parseInt(h, 16)); draw(64 + i, Array.from({ length: 8 }, (_, y) => `.${cols.map((v) => (v >> y & 1 ? '3' : '.')).join('')}..`)); });
draw(1, ['........', '..11....', '.1..1..1', '1....11.', '........', '........', '........', '........']); // a ripple
draw(2, ['22222222', '22122222', '22222212', '22222222', '12222222', '22222122', '22212222', '22222222']); // sand
draw(3, ['........', '........', '..22....', '22222..2', '22222222', '22122222', '22222212', '22222222']); // and where it ends
draw(4, ['...1....', '...11...', '....1...', '...11...', '..11....', '..1.....', '..11....', '...1....']); // weed
draw(5, ['........', '........', '........', '...3....', '........', '........', '........', '........']); // something small in the water
const DIVER = ['.....222222.....', '...2222222222...', '..222333333222..', '..223333333322..', '.22331133113322.', '.22331133113322.', '.22333333333322.', '.22333311333322.', '..223333333322..', '..222333333222..', '...2222222222...', '....11222211....', '..111112211111..', '.11.11111111.11.', '....111..111....', '...2222..2222...'];
for (const [i, x, y] of [[1, 0, 0], [2, 8, 0], [3, 0, 8], [4, 8, 8]]) draw(i, DIVER.slice(y, y + 8).map((r) => r.slice(x, x + 8)), 1);
draw(5, ['........', '..3333..', '.333333.', '.333333.', '.333333.', '.333333.', '..3333..', '........'], 1); draw(6, ['..111...', '.1...1..', '1..3..1.', '1.....1.', '1.....1.', '.1...1..', '..111...', '........'], 1); // a lamp, a bubble

// ---- the sea bed, as tiles, with the words on it
const sea = new Uint8Array(1024), write = (s, x, y) => [...s].forEach((c, i) => { sea[y * 32 + x + i] = LETTER[c] || 0; }); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let x = 0; x < 32; x++) { for (let y = 5; y < 19; y++) if (rnd() < .035) sea[y * 32 + x] = 5; if (x % 2) sea[4 * 32 + x] = 1; sea[19 * 32 + x] = 3; for (let y = 20; y < 30; y++) sea[y * 32 + x] = 2; } for (const [x, h] of [[3, 5], [4, 3], [11, 2], [24, 4], [27, 6], [28, 3]]) for (let y = 19 - h; y < 19; y++) sea[y * 32 + x] = 4;
write('THE HOUSE CARTRIDGE', 6, 2); const LAMPS = [['UP', 2, 22], ['DOWN', 7, 22], ['LEFT', 14, 22], ['RIGHT', 21, 22], ['SELECT', 2, 26], ['START', 11, 26], ['B', 19, 26], ['A', 24, 26]]; for (const [s, x, y] of LAMPS) { for (let i = -1; i < s.length + 3; i++) for (const r of [y - 1, y, y + 1]) sea[r * 32 + x + i] = 0; write(s, x + 2, y); }
for (let i = 960; i < 1024; i++) { const row = i - 960 >> 3; sea[i] = row === 4 ? 0x50 : row > 4 ? 0x55 : 0; } // which four colours each patch uses: the sand has its own

const COLORS = [0x0c, 0x2c, 0x27, 0x30, 0x0c, 0x1a, 0x37, 0x30, 0x0c, 0x1a, 0x27, 0x30, 0x0c, 0x0c, 0x0c, 0x30, 0x0c, 0x17, 0x28, 0x3c, 0x0c, 0x2c, 0x10, 0x07, 0x0c, 0x2c, 0x10, 0x2a, 0x0c, 0x16, 0x26, 0x30];
const NOTE = (hz) => Math.round(1789773 / 32 / hz) - 1, TUNE = [220, 0, 330, 0, 440, 392, 330, 0, 294, 0, 330, 0, 247, 0, 262, 0, 220, 0, 330, 0, 523, 494, 440, 0, 392, 0, 330, 294, 330, 0, 0, 0].map((hz) => (hz ? NOTE(hz) : 0));
const at = {}, B = 0x8000, code = assemble(`
start:
  sei
  cld
  ldx #$40
  stx $4017
  ldx #$ff
  txs
  inx
  stx $2000
  stx $2001
  stx $4010
wait1:
  bit $2002
  bpl wait1
  lda #0
clear:
  sta $0000,x
  sta $0300,x
  inx
  bne clear
  lda #$ff
hide:
  sta $0200,x
  inx
  bne hide
wait2:
  bit $2002
  bpl wait2
  lda #$3f
  sta $2006
  stx $2006
paint:
  lda colors,x
  sta $2007
  inx
  cpx #32
  bne paint
  lda #$20
  sta $2006
  lda #0
  sta $2006
  sta $10
  lda #>sea
  sta $11
  ldx #4
  ldy #0
lay:
  lda ($10),y
  sta $2007
  iny
  bne lay
  inc $11
  dex
  bne lay
  lda #120
  sta $03
  lda #90
  sta $04
  sta $08
  lda #$0f
  sta $4015
  lda #$88
  sta $2000
  lda #$1e
  sta $2001
main:
  lda $00
  beq main
  lda #0
  sta $00
  lda $01
  sta $02
  lda #1
  sta $4016
  sta $01
  lda #0
  sta $4016
read:
  lda $4016
  lsr
  rol $01
  bcc read
  lda $01
  and #$08
  beq notup
  lda $04
  cmp #36
  bcc notup
  dec $04
notup:
  lda $01
  and #$04
  beq notdown
  lda $04
  cmp #142
  bcs notdown
  inc $04
notdown:
  lda $01
  and #$02
  beq notleft
  lda $03
  cmp #6
  bcc notleft
  dec $03
  dec $03
notleft:
  lda $01
  and #$01
  beq notright
  lda $03
  cmp #234
  bcs notright
  inc $03
  inc $03
notright:
  lda $02
  eor #$ff
  and $01
  sta $06
  bpl nota
  lda #$86
  sta $4000
  lda #$8a
  sta $4001
  lda #$d5
  sta $4002
  lda #$08
  sta $4003
nota:
  lda $06
  and #$40
  beq notb
  lda #$86
  sta $4000
  lda #$82
  sta $4001
  lda #$a9
  sta $4002
  lda #$09
  sta $4003
notb:
  inc $05
  lda $05
  and #15
  bne same
  inc $07
  lda $07
  and #31
  asl
  tax
  lda tune,x
  beq rest
  sta $400a
  lda #$81
  sta $4008
  lda tune+1,x
  sta $400b
  jmp same
rest:
  lda #$80
  sta $4008
  sta $400b
same:
  lda $04
  sta $0200
  sta $0204
  clc
  adc #8
  sta $0208
  sta $020c
  lda $03
  sta $0203
  sta $020b
  clc
  adc #8
  sta $0207
  sta $020f
  ldx #1
  stx $0201
  inx
  stx $0205
  inx
  stx $0209
  inx
  stx $020d
  lda #0
  sta $0202
  sta $0206
  sta $020a
  sta $020e
  dec $08
  lda $08
  cmp #34
  bcs rising
  lda $04
  sta $08
  lda $03
  sta $09
rising:
  sta $0210
  lda #6
  sta $0211
  lda #1
  sta $0212
  lda $08
  lsr
  lsr
  and #3
  clc
  adc $09
  adc #4
  sta $0213
  ldx #0
  ldy #0
  lda $01
  sta $0a
lamps:
  lda where,y
  sta $0214,x
  lda #5
  sta $0215,x
  lda where+1,y
  sta $0217,x
  lda #1
  lsr $0a
  bcc dark
  lda #2
dark:
  sta $0216,x
  inx
  inx
  inx
  inx
  iny
  iny
  cpy #16
  bne lamps
  jmp main
nmi:
  pha
  lda #0
  sta $2003
  lda #2
  sta $4014
  lda #0
  sta $2005
  sta $2005
  lda #1
  sta $00
  pla
  rti
`, B, Object.assign(at, { sea: 0xb000, colors: 0xb400, tune: 0xb420, where: 0xb460 }));

const prg = new Uint8Array(16384), set = (addr, bytes) => prg.set(bytes, addr & 0x3fff); set(B, code); set(at.sea, sea); set(at.colors, COLORS); set(at.tune, TUNE.flatMap((n) => [n & 255, n >> 8]));
const LIT = ['RIGHT', 'LEFT', 'DOWN', 'UP', 'START', 'SELECT', 'B', 'A']; set(at.where, LIT.flatMap((s) => { const [, x, y] = LAMPS.find((l) => l[0] === s); return [y * 8 - 1, x * 8 + 2]; })); // the order the console hands the buttons over in, last one first
set(0xfffa, [at.nmi & 255, at.nmi >> 8, at.start & 255, at.start >> 8, at.start & 255, at.start >> 8]);
if (at.wait1 && code.length > 0x3000) throw new Error('too long');
writeFileSync(new URL('../src/tv/house.bin', import.meta.url), Buffer.concat([Buffer.from([0x4e, 0x45, 0x53, 0x1a, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]), prg, tiles])); console.log(`${code.length} bytes of game, ${16 + 16384 + 8192} in all`);
