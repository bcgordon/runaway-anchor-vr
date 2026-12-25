import { NES } from 'jsnes';

// The old game console itself, on a thread of its own, so a slow moment in a game never holds up the headset's picture.
// It is told the time and which buttons are down, plays as many frames as are due, and hands back the newest picture and the sound.
const RATE = 60.0988, W = 256, H = 240;
let nes = null, t0 = 0, done = 0, was = 0, spare = [], heard = [], sound = 48000, latest = null, spent = 0;

function insert({ rom, rate }) {
  sound = rate; heard = []; was = 0; t0 = 0; latest = null;
  nes = new NES({ sampleRate: sound, onFrame: (b) => { latest = b; }, onAudioSample: (l, r) => { heard.push(l, r); } });
  try { nes.loadROM(new Uint8Array(rom)); postMessage({ ready: true }); } catch (e) { nes = null; postMessage({ trouble: e.message }); }
}

function tick({ t, down, back }) {
  if (back) spare.push(back); if (!nes) return;
  for (let i = 0; i < 8; i++) { const on = down >> i & 1; if (on !== (was >> i & 1)) nes[on ? 'buttonDown' : 'buttonUp'](1, i); } was = down;
  if (!t0) { t0 = t; done = 0; } let due = Math.floor((t - t0) / 1000 * RATE) - done; if (due > 5) { t0 = t; done = 0; due = 1; } if (due < 1) return; // after a pause it carries on, and doesn't race to catch up
  const from = performance.now(); try { for (let i = 0; i < due; i++) nes.frame(); } catch (e) { nes = null; postMessage({ trouble: e.message }); return; } done += due; spent += ((performance.now() - from) / due - spent) * .05;
  const pic = new Uint32Array(spare.pop() || new ArrayBuffer(W * H * 4)); for (let i = 0; i < pic.length; i++) pic[i] = 0xff000000 | latest[i];
  const wave = new Float32Array(heard); heard = []; postMessage({ pic: pic.buffer, wave, frames: due, spent }, [pic.buffer, wave.buffer]);
}

addEventListener('message', ({ data }) => { if (data.rom) insert(data); else tick(data); });
