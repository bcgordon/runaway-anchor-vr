// Small sounds made on the spot, so there is nothing to download: a branch creaking and a button going in.
let ctx = null; const on = () => { try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* no sound here */ } return ctx; };
export const wakeSound = () => { on(); };
export function creak(loud = .5, long = .9) { // wood sticking and slipping: a run of tiny knocks that speeds up and slows down
  const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * long), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let next = 0, tone = 0, k = 0, ring = 0;
  for (let i = 0; i < n; i++) { const t = i / n; if (i >= next) { ring = .5 + Math.random() * .5; k = 0; tone = 380 + 260 * Math.sin(t * 3) + Math.random() * 40; next = i + c.sampleRate / (34 + 70 * Math.sin(Math.PI * t) + Math.random() * 14); } d[i] = ring * Math.exp(-k / 95) * (Math.sin(k / c.sampleRate * 6.2832 * tone) + .4 * Math.sin(k / c.sampleRate * 6.2832 * tone * 2.7)) * Math.sin(Math.PI * t) ** .6; k++; }
  play(c, buf, loud, 1500);
}
export function press(loud = .4) { const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * .09), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) { const s = i / c.sampleRate; d[i] = Math.exp(-s * 90) * (Math.sin(s * 6.2832 * 210) + .5 * (Math.random() * 2 - 1) * Math.exp(-s * 300)) + (s > .035 ? .4 * Math.exp(-(s - .035) * 160) * Math.sin(s * 6.2832 * 520) : 0); } play(c, buf, loud, 3000); }
function play(c, buf, loud, top) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = top; g.gain.value = loud; s.connect(f).connect(g).connect(c.destination); s.start(); }
