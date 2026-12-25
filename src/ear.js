// Listens to a recording and writes down which piano keys would play along with it, for the piano in the Music Room (src/pianola.js).
// It is a guess at the strongest notes. A piano by itself comes out closest; with a whole band, the keys follow whatever stands out: the bass, the chords, the tune, a voice.
// Runs as a worker, so it never holds up the headset.
export const RATE = 11025, LOW = 21; // RATE: samples a second, enough for the highest key. LOW: the MIDI number of the piano's first key. There are 88
export const TICK = 50; // times are kept in 50ths of a second
const HOP = 368, STEP = HOP / RATE; // how often it listens: 30 times a second
const EARS = [[4096, 0, 44], [2048, 44, 62], [1024, 62, 88]]; // [samples, from key, to key]: low notes need a long listen to tell apart, and high ones a short one to be on time
const MOST = 7, SOFT = .2, FAINT = .035, RISE = 1.6, SURE = [5, 7], LEAN = .8, BESIDE = .3; // MOST: keys at once. SOFT: how strong a note is next to the strongest of the moment. FAINT: next to the loudest of the song. RISE: how much stronger it has to get to be struck again. SURE: heard this many times out of so many, or it was only a knock. LEAN: how far the bass is held back, being so much louder than the rest. BESIDE: how much of a note is in the keys next to it
const PARTS = [[12, .5], [19, .4], [24, .3], [28, .25], [31, .2], [34, .16], [36, .14]]; // a note's overtones: how many keys up, and how much of it may be there

// The strength of all n / 2 pitches in x, windowed. In place, the ordinary way
function plan(n) {
  const cos = new Float32Array(n / 2), sin = new Float32Array(n / 2), turn = new Uint16Array(n), win = new Float32Array(n), re = new Float32Array(n), im = new Float32Array(n), out = new Float32Array(n / 2), bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= (i >> b & 1) << (bits - 1 - b); turn[i] = r; win[i] = (1 - Math.cos(2 * Math.PI * i / (n - 1))) * 2 / n; }
  return (x, mid) => {
    const from = mid - n / 2; for (let i = 0; i < n; i++) { re[turn[i]] = (x[from + i] || 0) * win[i]; im[i] = 0; }
    for (let size = 2; size <= n; size *= 2) { const half = size / 2, k = n / size; for (let a = 0; a < n; a += size) for (let j = 0; j < half; j++) { const c = cos[j * k], s = sin[j * k], p = a + j, q = p + half, r = re[q] * c + im[q] * s, t = im[q] * c - re[q] * s; re[q] = re[p] - r; im[q] = im[p] - t; re[p] += r; im[p] += t; } }
    for (let i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]); return out;
  };
}

// x: the sound, in mono, RATE samples a second. Gives the notes in order: [when, key, how long], in TICKs and keys from 0 to 87.
export function transcribe(x) {
  const frames = Math.max(1, Math.floor(x.length / HOP)), level = new Float32Array(frames * 88), hz = (k) => 440 * 2 ** ((k + LOW - 69) / 12), tilt = (k) => Math.min(2, (hz(k) / 262) ** LEAN);
  for (const [n, from, to] of EARS) { // how strong each key's own pitch is, at every moment
    const hear = plan(n), bin = RATE / n, first = Math.max(2, Math.floor(hz(from - .5) / bin)), last = Math.min(n / 2 - 2, Math.ceil(hz(to - .5) / bin)), faint = []; for (let k = from; k < to; k++) faint.push(Math.round(hz(k) / bin));
    for (let f = 0; f < frames; f++) {
      const s = hear(x, f * HOP), at = f * 88; for (let k = from; k < to; k++) level[at + k] = s[faint[k - from]] * .25 * tilt(k); // no peak of its own: only what spills over from next door
      for (let j = first; j <= last; j++) if (s[j] > s[j - 1] && s[j] >= s[j + 1]) { const l = Math.log(s[j - 1] + 1e-12), c = Math.log(s[j] + 1e-12), r = Math.log(s[j + 1] + 1e-12), k = Math.round(12 * Math.log2((j + (l - r) / (2 * (l - 2 * c + r) || 1)) * bin / 440) + 69 - LOW); if (k >= from && k < to) level[at + k] = Math.max(level[at + k], s[j] * tilt(k)); } // where between two steps a peak really is says which key it belongs to
    }
  }
  const peaks = new Float32Array(frames); for (let f = 0; f < frames; f++) for (let k = 0; k < 88; k++) peaks[f] = Math.max(peaks[f], level[f * 88 + k]); const loud = Float32Array.from(peaks).sort()[Math.floor(frames * .95)] || 1e-9;
  const got = new Uint8Array(frames * 88), left = new Float32Array(88), notes = [];
  for (let f = 0; f < frames; f++) { // the strongest first. What may only be its overtones is taken off the rest
    const at = f * 88; let top = 0; for (let k = 0; k < 88; k++) left[k] = level[at + k];
    for (let n = 0; n < MOST;) {
      let best = -1, most = 0; for (let k = 0; k < 88; k++) if (left[k] > most) { most = left[k]; best = k; } if (best < 0) break; top ||= most; if (most < Math.max(top * SOFT, loud * FAINT)) break;
      left[best] = 0; if (most < level[at + best] * .5) continue; got[at + best] = 1; n++; for (const [up, much] of PARTS) for (const d of [0, -1, 1]) if (best + up + d < 88) left[best + up + d] = Math.max(0, left[best + up + d] - most * much * (d ? .4 : 1));
      for (const d of [-2, -1, 1, 2]) if (left[best + d]) left[best + d] = Math.max(0, left[best + d] - most * BESIDE / Math.abs(d)); // and so is what spills over next door when it is struck
    }
  }
  const lasts = (f, k) => { let n = 0; for (let i = f; i < Math.min(frames, f + SURE[1]); i++) n += got[i * 88 + k]; return n >= SURE[0]; };
  for (let k = 0; k < 88; k++) { // then each key by itself, from the start of the song to the end
    const v = (f) => (f < 0 ? 0 : level[f * 88 + k]), rises = (f, much) => { let least = v(f); for (let i = 1; i < 6; i++) least = Math.min(least, v(f - i)); return v(f) > least * much; }; let on = -1, gone = 0; const end = (f) => { if (f - on > 2) notes.push([on, k, f - on]); on = -1; };
    for (let f = 0; f < frames; f++) {
      const here = got[f * 88 + k]; if (on < 0) { if (here && rises(f, 1.2) && lasts(f, k)) { on = f; gone = 0; } continue; }
      if (here) gone = 0; else if (++gone > 3) { end(f - 3); continue; } if (here && f - on > 6 && rises(f, RISE) && v(f) > v(f - 1) && lasts(f, k)) { end(f); on = f; }
    }
    if (on >= 0) end(frames);
  }
  return notes.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([f, k, n]) => [Math.round(f * STEP * TICK), k, Math.max(4, Math.min(255, Math.round(n * STEP * TICK)))]);
}

// ---- as a worker: is given the sound, and answers with the song's roll: its notes, four numbers each. When (two of them, the small one first), which key, how long
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data }) => {
  const notes = transcribe(data), out = new Uint8Array(notes.length * 4); notes.forEach(([t, k, n], i) => { out[i * 4] = t & 255; out[i * 4 + 1] = t >> 8; out[i * 4 + 2] = k; out[i * 4 + 3] = n; }); self.postMessage(out, [out.buffer]);
};
