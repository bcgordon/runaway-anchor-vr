// Small sounds made on the spot, so there is nothing to download: the chimes of the hidden doors, a button going in, and the bell at the door.
let ctx = null; const on = () => { try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* no sound here */ } return ctx; };
export const wakeSound = () => { on(); };
// The hidden doors and the branch play music rather than creak: a little music box, always in the same key (G, with only the notes that go well together), so they sound right over one another.
// Each piece is a list of notes: [when, in seconds; which note, counted in half steps from the G below middle C; how loud; `true` for a soft low note underneath].
const PIECES = {
  hint: () => { const at = [19, 21, 24, 28, 31].sort(() => Math.random() - .5); return [[0, at[0], .7], [.17 + Math.random() * .06, at[1], .5], [.42 + Math.random() * .1, at[2], .4]]; }, // like a wind chime, so never twice the same
  pull: () => [0, 4, 7, 12].map((n, i) => [i * .1, n + 12, .6 + i * .1]),
  turn: (long) => [12, 14, 16, 19, 21, 24].map((n, i) => [i / 6 * long, n, .5 + i * .05]), // climbing as the porthole turns
  open: () => [[0, 0, .5, true], [.08, 7, .4, true], ...[12, 16, 19, 24, 28, 31].map((n, i) => [i * .15, n, .8 - i * .05]), [1.05, 24, .4], [1.05, 36, .45]],
  lower: (long) => [...[28, 24, 21, 19, 16, 14].map((n, i) => [i / 6 * long, n, .5 + i * .04]), [long, 12, .7], [long, 0, .5, true]], // stepping down as the wall over the bar's screen does, and landing with it
  raise: (long) => [[0, 0, .35, true], ...[12, 14, 16, 19, 21, 24].map((n, i) => [i / 6 * long, n, .5 + i * .04]), [long, 28, .55]],
  shut: () => [[0, 24, .6], [.17, 19, .6], [.36, 16, .6], [.6, 12, .7], [.6, 0, .4, true]],
};
export function tune(name, loud = .5, long = 1) { const c = on(); if (c?.state === 'running') score(c, name, loud, long); }
let room = null; // two soft echoes, one to each side
export function score(c, name, loud = .5, long = 1) {
  if (room?.c !== c) { const into = c.createGain(), out = c.createGain(); out.connect(c.destination); into.connect(out); for (const [time, side] of [[.19, -.7], [.27, .7]]) { const d = c.createDelay(1), back = c.createGain(), soft = c.createBiquadFilter(), pan = c.createStereoPanner(), wet = c.createGain(); d.delayTime.value = time; back.gain.value = .42; soft.type = 'lowpass'; soft.frequency.value = 2200; pan.pan.value = side; wet.gain.value = .3; into.connect(d).connect(soft).connect(back).connect(d); soft.connect(wet).connect(pan).connect(out); } room = { c, into }; }
  const t0 = c.currentTime + .02; for (const [at, n, much, low] of PIECES[name](long)) {
    const f = 195.998 * 2 ** (n / 12), t = t0 + at; for (const [times, part, dies] of low ? [[1, 1, 1.8], [2, .25, 1.2]] : [[1, 1, 1.5], [2, .16, .8], [4, .1, .22]]) { // the overtones go first, which is what makes it sound plucked and not rung
      const o = c.createOscillator(), g = c.createGain(), top = loud * much * part * .3, rise = low ? .16 : .006; o.frequency.value = f * times; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + rise); g.gain.setTargetAtTime(0, t + rise, dies / 4); o.connect(g).connect(room.into); o.start(t); o.stop(t + dies * 2);
    }
  }
}
export function press(loud = .4) { const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * .09), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) { const s = i / c.sampleRate; d[i] = Math.exp(-s * 90) * (Math.sin(s * 6.2832 * 210) + .5 * (Math.random() * 2 - 1) * Math.exp(-s * 300)) + (s > .035 ? .4 * Math.exp(-(s - .035) * 160) * Math.sin(s * 6.2832 * 520) : 0); } play(c, buf, loud, 3000); }
export function bell(loud = .5) { const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * 2.2), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (const at of [0, .34]) for (let i = Math.floor(at * c.sampleRate); i < n; i++) { const s = i / c.sampleRate - at; for (const [f, a, k] of [[1180, .5, 2.6], [1187, .3, 2.2], [2790, .3, 5], [4710, .16, 9]]) d[i] += a * Math.exp(-s * k) * Math.sin(s * 6.2832 * f) * Math.min(1, s * 900) * .6; } play(c, buf, loud, 7000); } // a ship's bell, struck twice: somebody is at the door
function play(c, buf, loud, top) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = top; g.gain.value = loud; s.connect(f).connect(g).connect(c.destination); s.start(); }
