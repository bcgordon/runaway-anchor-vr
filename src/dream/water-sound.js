import { sound, awake } from '../sounds.js';
// Water you can hear, made on the spot: hundreds of small round drops, each a short note that climbs a little, as in a real brook. No hiss in it at all. It is quiet, and you can turn it off.
const LONG = 9, LOUD = { home: .1, jungle: .85, spring: .6, falls: .8, brook: 1, small: .45, canal: .5, attic: .6 }, DEEP = { falls: .72, attic: .7, jungle: .85, small: 1.3 }; // LOUD: how much of it each place has. In the house it only comes in through the doors
let node = null, on = true, now = 0;
function brook(c) { // it joins up with itself, so nobody hears it begin again
  const n = c.sampleRate * LONG, b = c.createBuffer(2, n, c.sampleRate), L = b.getChannelData(0), R = b.getChannelData(1); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { const at = Math.floor(rnd() * n), f = 260 * 2 ** (rnd() ** 1.5 * 2.6), dies = .02 + rnd() * .055 * 500 / f, loud = .05 * (.25 + rnd() ** 3) * Math.sqrt(400 / f), side = rnd(), up = .15 + rnd() * .5, m = Math.floor(dies * 7 * c.sampleRate); let ph = 0; for (let k = 0; k < m; k++) { const t = k / c.sampleRate; ph += 2 * Math.PI * f * (1 + up * t / dies / 3) / c.sampleRate; const v = Math.sin(ph) * loud * Math.min(1, t / .004) * Math.exp(-t / dies), q = (at + k) % n; L[q] += v * (1 - side * .8); R[q] += v * (.2 + side * .8); } }
  return b;
}
export const waterSound = {
  get on() { return on; }, toggle() { on = !on; return on; }, get level() { return node?.g.gain.value || 0; },
  tick(name, near = 0, dt = .016) { // near: in the house, how close you are to an open door, 0 to 1
    const c = awake(); if (!c) return; if (!node) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = brook(c); s.loop = true; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(0, Math.random() * LONG); node = { s, g, f }; }
    const want = on ? .5 * (LOUD[name] + (name === 'home' ? near * .3 : 0)) : 0; now += (want - now) * Math.min(1, dt * 1.6); node.g.gain.setTargetAtTime(now, c.currentTime, .1); const r = DEEP[name] || 1; if (Math.abs(node.s.playbackRate.value - r) > .01) node.s.playbackRate.setTargetAtTime(r, c.currentTime, .6);
  },
  wake: () => sound(),
};
