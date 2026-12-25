import { NES } from 'jsnes';

// The old game console itself, on a thread of its own, so a slow moment in a game never holds up the headset's picture.
// It is told the time and which buttons are down, plays as many frames as are due, and hands back the newest picture and the sound.
const RATE = 60.0988, W = 256, H = 240;
let nes = null, t0 = 0, done = 0, was = 0, spare = [], heard = [], sound = 48000, latest = null, spent = 0, kept = null, looked = 0, moved = 0;

function insert({ rom, rate, memory }) { // memory: what the game saved last time, for cartridges with a battery
  sound = rate; heard = []; was = 0; t0 = 0; latest = null;
  nes = new NES({ sampleRate: sound, onFrame: (b) => { latest = b; }, onAudioSample: (l, r) => { heard.push(l, r); } });
  try { nes.loadROM(new Uint8Array(rom)); if (nes.rom.batteryRam && memory?.[0]?.byteLength === 0x2000) new Uint8Array(memory[0]).forEach((v, i) => { nes.cpu.mem[0x6000 + i] = v; }); kept = saved(); postMessage({ ready: true }); } catch (e) { nes = null; postMessage({ trouble: e.message }); }
}

const saved = () => (nes.rom.batteryRam ? Uint8Array.from(nes.cpu.mem.slice(0x6000, 0x8000)) : null);
function keep(now) { // looked at every second, and told once it has stopped changing, or when the game is paused (now)
  const m = nes && saved(); if (!m) return; const changed = m.some((v, i) => v !== kept[i]); if (changed) { kept = m; moved++; } if (!moved || (changed && !now && moved < 5)) return; moved = 0; postMessage({ kept: [m.buffer] });
}

function tick({ t, down, back }) {
  if (back) spare.push(back); if (!nes) { postMessage({}); return; }
  for (let i = 0; i < 8; i++) { const on = down >> i & 1; if (on !== (was >> i & 1)) nes[on ? 'buttonDown' : 'buttonUp'](1, i); } was = down;
  if (!t0) { t0 = t; done = 0; } let due = Math.floor((t - t0) / 1000 * RATE) - done; if (due > 5) { t0 = t; done = 0; due = 1; } if (due < 1) { postMessage({}); return; } // after a pause it carries on, and doesn't race to catch up
  const from = performance.now(); try { for (let i = 0; i < due; i++) nes.frame(); } catch (e) { nes = null; postMessage({ trouble: e.message }); return; } done += due; spent += ((performance.now() - from) / due - spent) * .05;
  const pic = new Uint32Array(spare.pop() || new ArrayBuffer(W * H * 4)); for (let i = 0; i < pic.length; i++) pic[i] = 0xff000000 | latest[i];
  const wave = new Float32Array(heard); heard = []; postMessage({ pic: pic.buffer, wave, frames: due, spent }, [pic.buffer, wave.buffer]); if (t - looked > 1000) { looked = t; keep(); }
}

addEventListener('message', ({ data }) => { if (data.rom) insert(data); else if (data.keep) keep(true); else tick(data); });
