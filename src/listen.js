import { songUrl, copyUrl } from './plex.js';
import { RATE } from './ear.js';

// Gets a song ready for src/ear.js, which works out the piano's keys from it. It is fetched a second time for this, beside the one that plays.
// An MP3 is unpacked half a minute at a time, because a long piece in one go takes several hundred megabytes, and a headset has none to spare.
const LONGEST = 21 * 60, WHOLE = 8 * 60, PIECE = 30, RATES = [[44100, 48000, 32000], [22050, 24000, 16000]], KBITS = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]]; // in seconds. LONGEST: past this, the keys rest (a roll can't count further). WHOLE: the most that is unpacked in one go

// Where each frame of an MP3 starts, and how long one lasts. Null if it isn't one
export function mp3Frames(b) {
  let i = 0; if (b[0] === 73 && b[1] === 68 && b[2] === 51) i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]); // past the tags at the front, which can have a whole picture in them
  const frame = (i) => { if (b[i] !== 255 || (b[i + 1] & 0xe6) !== 0xe2) return null; const v = b[i + 1] >> 3 & 3, old = v === 3 ? 0 : 1, kb = KBITS[old][b[i + 2] >> 4], hz = RATES[old][b[i + 2] >> 2 & 3] / (v === 0 ? 2 : 1); return v === 1 || !kb || !hz ? null : { long: Math.floor((old ? 72 : 144) * kb * 1000 / hz) + (b[i + 2] >> 1 & 1), secs: (old ? 576 : 1152) / hz }; };
  const at = []; let secs = 0; while (i < b.length - 4) { const f = frame(i); if (f && (at.length || frame(i + f.long))) { at.push(i); secs = f.secs; i += f.long; } else i++; } return at.length > 20 ? { at, secs } : null;
}
const unpack = (bytes) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes), mono = (s) => { const x = s.getChannelData(0); if (s.numberOfChannels > 1) { const y = s.getChannelData(1); for (let i = 0; i < x.length; i++) x[i] = (x[i] + y[i]) / 2; } return x; };
async function sound(bytes, secs) {
  const b = new Uint8Array(bytes), mp3 = mp3Frames(b); if (!mp3) { if (!(secs < WHOLE)) throw new Error('too long to unpack in one go'); return mono(await unpack(bytes)).slice(); }
  const many = Math.min(mp3.at.length, Math.ceil(LONGEST / mp3.secs)), step = Math.round(PIECE / mp3.secs), before = 4, x = new Float32Array(Math.ceil(many * mp3.secs * RATE)); // before: each piece starts a little early, since a frame can lean on the ones ahead of it
  for (let f = 0; f < many; f += step) { const from = Math.max(0, f - before), part = mono(await unpack(b.slice(mp3.at[from], mp3.at[Math.min(mp3.at.length, f + step)] ?? b.length).buffer)), at = Math.round(from * mp3.secs * RATE), skip = f ? Math.round(2 * mp3.secs * RATE) : 0; x.set(part.subarray(skip, Math.max(skip, x.length - at)), at + skip); } return x;
}

let worker = null;
export async function listen(m) { // gives the song's roll: see the end of ear.js
  const file = m.Media?.[0]?.Part?.[0]?.key || '', ways = m.house ? [() => m.url] : /\.mp3$/i.test(file) ? [() => songUrl(m), () => copyUrl(m)] : [() => copyUrl(m), () => songUrl(m)]; let x = null, why;
  for (const url of ways) { try { const r = await fetch(url()); if (!r.ok) throw new Error(`HTTP ${r.status}`); x = await sound(await r.arrayBuffer(), (m.duration || 0) / 1000); break; } catch (e) { why = e; } } if (!x) throw why;
  worker ||= new Worker(new URL('./ear.js', import.meta.url), { type: 'module' }); return new Promise((ok, no) => { worker.onmessage = ({ data }) => ok(data); worker.onerror = () => { worker = null; no(new Error('the ear stopped')); }; worker.postMessage(x, [x.buffer]); });
}
