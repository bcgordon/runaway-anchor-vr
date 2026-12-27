// Small sounds made on the spot, so there is nothing to download: the hidden doors, a button going in, and the bell at the door.
let ctx = null; const on = () => { try { ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* no sound here */ } return ctx; };
export const wakeSound = () => { on(); }, sound = on, awake = () => (ctx?.state === 'running' ? ctx : null); // sound: for whatever makes a sound of its own, like the television in the den. awake: the same, but never the first to ask, because a browser won't have any sound before you have touched something
// A little music box, for anything playful. Not for doors, or the wall over the bar's screen: those sound like doors, below. Always in the same key (G, with only the notes that go well together).
// Each piece is a list of notes: [when, in seconds; which note, counted in half steps from the G below middle C; how loud; `true` for a soft low note underneath].
const PIECES = {
  hint: () => { const at = [19, 21, 24, 28, 31].sort(() => Math.random() - .5); return [[0, at[0], .7], [.17 + Math.random() * .06, at[1], .5], [.42 + Math.random() * .1, at[2], .4]]; }, // like a wind chime, so never twice the same
  pull: () => [0, 4, 7, 12].map((n, i) => [i * .1, n + 12, .6 + i * .1]),
  turn: (long) => [12, 14, 16, 19, 21, 24].map((n, i) => [i / 6 * long, n, .5 + i * .05]), // climbing as the porthole turns
  open: () => [[0, 0, .5, true], [.08, 7, .4, true], ...[12, 16, 19, 24, 28, 31].map((n, i) => [i * .15, n, .8 - i * .05]), [1.05, 24, .4], [1.05, 36, .45]],
  lower: (long) => [...[28, 24, 21, 19, 16, 14].map((n, i) => [i / 6 * long, n, .5 + i * .04]), [long, 12, .7], [long, 0, .5, true]], // stepping down, and landing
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
// The hidden doors, the double doors and the wall over the bar's screen: a heavy, well-oiled wooden door, and never a creak. `long` is how many seconds it takes to swing. The hatch on the island is a chain, sand, and a lid as soft as the doors.
export function door(name, loud = .5, long = 1.6) { const c = on(); if (c?.state === 'running') swing(c, name, loud, long); }
const hiss = new WeakMap(); let hall = null; // hall: a small room for the sound to be in, so it is not bone dry
export function swing(c, name, loud = .5, long = 1.6) {
  if (hall?.c !== c) { const into = c.createGain(); into.connect(c.destination); for (const [time, side] of [[.023, -.6], [.037, .6]]) { const d = c.createDelay(.1), back = c.createGain(), soft = c.createBiquadFilter(), pan = c.createStereoPanner(), wet = c.createGain(); d.delayTime.value = time; back.gain.value = .45; soft.type = 'lowpass'; soft.frequency.value = 1300; pan.pan.value = side; wet.gain.value = .4; into.connect(d).connect(soft).connect(back).connect(d); soft.connect(wet).connect(pan).connect(c.destination); } hall = { c, into }; }
  if (!hiss.has(c)) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hiss.set(c, b); }
  const t0 = c.currentTime + .02;
  const air = (at, dur, much, type, f, q, shape) => { const s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(), t = t0 + at; s.buffer = hiss.get(c); s.loop = true; w.type = type; w.Q.value = q; w.frequency.setValueCurveAtTime(Float32Array.from(f), t, dur); g.gain.setValueCurveAtTime(Float32Array.from(shape, (v) => v * much * loud), t, dur); s.connect(w).connect(g).connect(hall.into); s.start(t, Math.random() * 1.5); s.stop(t + dur + .02); };
  const knock = (at, much, notes) => { for (const [f, part, dies] of notes) { const o = c.createOscillator(), g = c.createGain(), t = t0 + at; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * much * part, t + .003); g.gain.setTargetAtTime(0, t + .003, dies); o.connect(g).connect(hall.into); o.start(t); o.stop(t + dies * 9); } };
  const HUMP = [0, .1, .38, .75, 1, .92, .62, .3, .1, 0], DROP = [1, .45, .2, .08, .03, 0], sweep = (at, dur, much) => { air(at, dur, much, 'lowpass', [170, 260, 420, 520, 430, 270, 170], .5, HUMP); air(at, dur, much * .16, 'bandpass', [500, 750, 1050, 1150, 950, 700, 500], .7, HUMP); }; // the air it moves
  const latch = (at, much) => { air(at, .035, much * .7, 'bandpass', [1900, 1500], 1.4, DROP); knock(at, much * .4, [[300, 1, .014], [520, .5, .009]]); };
  const wood = (at, much) => { knock(at, much, [[78, 1, .06], [128, .6, .045], [212, .35, .03], [335, .16, .018]]); air(at, .09, much * .9, 'lowpass', [900, 260], .6, DROP); };
  if (name === 'open') { latch(0, .5); latch(.11, .95); wood(.125, .45); sweep(.13, long, .42); wood(.06 + long, .3); } // the handle, the catch, the weight of it coming free, and a soft stop
  if (name === 'shut') { sweep(0, long, .4); wood(long, .5); latch(long + .04, .7); }
  if (name === 'draw' || name === 'drawin') { const hum = (at, dur) => { air(at, dur, .13, 'bandpass', [210, 260, 275, 270, 215], 4, [0, .6, 1, 1, .8, 0]); air(at, dur, .1, 'lowpass', [300, 420, 420, 300], .5, HUMP); }; hum(.02, long); knock(name === 'draw' ? long - .02 : long, .4, [[150, 1, .02], [260, .5, .012]]); if (name === 'drawin') air(long + .1, .5, .1, 'bandpass', [380, 520, 640, 700], 3, HUMP); } // the drawer of the CD player: a small motor, a soft stop, and the disc coming up to speed
  if (name === 'turn') { air(0, long, .22, 'bandpass', [620, 760, 820, 760, 640], 1.1, HUMP); } // the porthole coming round
  if (name === 'furniture') { for (const [at, dur, f] of [[0, .34, 210], [.3, .4, 180], [.62, .3, 240], [.86, .45, 190]]) { air(at * long, dur * long, .5, 'lowpass', [f, f * 1.5, f * 1.35, f * 1.6, f], .9, HUMP); wood((at + dur) * long, .32); } wood(1.34 * long, .4); } // tables and couches slid over the floorboards, and set down
  const link = (at, much) => { const f = 150 + Math.random() * 60; knock(at, much, [[f, 1, .028], [f * 1.48, .5, .02], [f * 2.2, .2, .012]]); air(at, .06, much * .6, 'lowpass', [620, 240], .5, DROP); }; // big iron links, half buried: they thud, and never ring
  if (name === 'clink') { link(0, .3); link(.13, .2); link(.31, .1); } // the chain stirring
  if (name === 'chain') { for (let i = 0, t = 0; t < long; i++) { link(t, .2 + .3 * Math.sin(Math.PI * t / long)); t += .1 + Math.random() * .1; } knock(long * .96, .9, [[62, 1, .09], [104, .5, .06]]); air(long * .96, .3, .8, 'lowpass', [620, 180], .5, DROP); } // paying out, and the anchor coming down on the sand
  if (name === 'sand') { air(0, long, .42, 'bandpass', [1500, 2300, 2700, 2400, 1700, 1200], .5, HUMP); air(0, long, .4, 'lowpass', [180, 300, 380, 300, 180], .5, HUMP); }
  if (name === 'unroll') { air(0, long, .3, 'bandpass', [520, 760, 900, 820, 600], .8, HUMP); for (let t = .05; t < long - .1; t += .062) knock(t, .1 + .1 * Math.sin(Math.PI * t / long), [[940, .5, .006], [1530, .3, .004]]); latch(long - .03, .8); } // cloth coming off a roller with a ratchet in it, which catches
  if (name === 'rollup') { latch(0, .7); air(.03, long, .5, 'bandpass', [420, 700, 1100, 1700, 2300], .9, [0, .2, .35, .55, .8, 1, .3]); for (const [t, m] of [[.02, .8], [.1, .55], [.17, .35], [.23, .2]]) air(long + t, .05, m, 'bandpass', [1500, 900], .8, DROP); wood(long, .35); } // the spring takes it, and the end flaps round
  if (name === 'lid') { latch(0, .8); wood(.03, .35); sweep(.05, long - .1, .4); wood(long - .06, .32); }
}
// The air going past while you fly (src/fly.js). Told all the time how fast you go, 0 to 1. Once you have hung still for a while it lets go of everything.
let blow = null;
export function wind(k) {
  if (!k && !blow) return; const c = on(); if (c?.state !== 'running') return; const now = c.currentTime;
  if (!blow) { if (!hiss.has(c)) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hiss.set(c, b); } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss.get(c); s.loop = true; f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = 200; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); blow = { s, f, g, k: 0, at: now }; }
  if (k) blow.at = now; else if (now - blow.at > 1.5) { blow.s.stop(); blow.g.disconnect(); blow = null; return; }
  if (Math.abs(k - blow.k) > .02 || (!k && blow.k)) { blow.k = k; blow.g.gain.setTargetAtTime(.2 * k, now, .12); blow.f.frequency.setTargetAtTime(200 + 620 * k, now, .16); }
}
// Under water (places/dive.js): a low hush all round, a little more of it as you swim, and now and then a few bubbles going up. k: how fast you swim, 0 to 1, or null once you are out of it.
let under = null;
export function dip(k) {
  if (k === null && !under) return; const c = ctx; if (c?.state !== 'running') return; const now = c.currentTime;
  if (k === null) { const { s, g } = under; under = null; g.gain.setTargetAtTime(0, now, .12); s.stop(now + .8); return; }
  if (!under) { if (!hiss.has(c)) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; hiss.set(c, b); } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss.get(c); s.loop = true; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = 170; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); under = { s, f, g, k: -1, next: now + 3 }; }
  if (Math.abs(k - under.k) > .03) { under.k = k; under.g.gain.setTargetAtTime(.05 + .11 * k, now, .3); under.f.frequency.setTargetAtTime(170 + 210 * k, now, .3); }
  if (now > under.next) { under.next = now + 7 + Math.random() * 9; let t = now + .05; for (let i = 0, n = 3 + Math.floor(Math.random() * 5); i < n; i++) { const o = c.createOscillator(), g = c.createGain(), f = 260 + Math.random() * 330, l = .05 + Math.random() * .06; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022 + Math.random() * .02, t + l * .25); g.gain.exponentialRampToValueAtTime(.0004, t + l); o.connect(g).connect(c.destination); o.start(t); o.stop(t + l + .02); t += .05 + Math.random() * .16; } }
}
// The island, all the time you are on it: the sea on the sand, and the waterfall and the fire as you come near them. near: how loud each is, 0 to 1, or null once you have left.
let isle = null;
export function shore(near) {
  if (!near && !isle) return; const c = ctx; if (c?.state !== 'running') return; const now = c.currentTime; // not before you have touched something: a browser won't have it
  if (!near) { const { all, made } = isle; isle = null; all.gain.setTargetAtTime(0, now, .15); for (const s of made) s.stop(now + 1); return; }
  if (!isle) {
    const n = c.sampleRate * 6, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), e = c.createBuffer(1, n, c.sampleRate), k = e.getChannelData(0), all = c.createGain(), made = []; for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; all.connect(c.destination);
    for (let i = 0; i < 46; i++) { const at = Math.floor(Math.random() * (n - 4000)), much = .1 + .9 * Math.random() ** 3, dies = 300 + Math.random() * 900; for (let j = 0; j < 4000; j++) k[at + j] += (Math.random() * 2 - 1) * much * Math.exp(-j * dies / c.sampleRate); } // the fire's crackle
    const voice = (buf, type, f, q) => { const s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; w.type = type; w.frequency.value = f; w.Q.value = q; g.gain.value = 0; s.connect(w).connect(g).connect(all); s.start(now, Math.random() * 5); made.push(s); return g; };
    isle = { all, made, sea: voice(b, 'lowpass', 520, .3), fall: voice(b, 'bandpass', 900, .35), fire: voice(e, 'bandpass', 1500, .4), at: 0 };
  }
  if (now - isle.at < .15) return; isle.at = now; const swell = .55 + .45 * Math.sin(now * .62) * Math.sin(now * .23 + 1); isle.sea.gain.setTargetAtTime(.055 * near.sea * swell, now, .5); isle.fall.gain.setTargetAtTime(.1 * near.fall, now, .3); isle.fire.gain.setTargetAtTime(.22 * near.fire, now, .3);
}
export function press(loud = .4) { const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * .09), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) { const s = i / c.sampleRate; d[i] = Math.exp(-s * 90) * (Math.sin(s * 6.2832 * 210) + .5 * (Math.random() * 2 - 1) * Math.exp(-s * 300)) + (s > .035 ? .4 * Math.exp(-(s - .035) * 160) * Math.sin(s * 6.2832 * 520) : 0); } play(c, buf, loud, 3000); }
export function bell(loud = .5) { const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * 2.2), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (const at of [0, .34]) for (let i = Math.floor(at * c.sampleRate); i < n; i++) { const s = i / c.sampleRate - at; for (const [f, a, k] of [[1180, .5, 2.6], [1187, .3, 2.2], [2790, .3, 5], [4710, .16, 9]]) d[i] += a * Math.exp(-s * k) * Math.sin(s * 6.2832 * f) * Math.min(1, s * 900) * .6; } play(c, buf, loud, 7000); } // a ship's bell, struck twice: somebody is at the door
export function clink(loud = .45) { const c = on(); if (!c || c.state !== 'running') return; const n = Math.floor(c.sampleRate * .5), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (const [at, k] of [[0, 1], [.09, .45], [.15, .2]]) for (let i = Math.floor(at * c.sampleRate); i < n; i++) { const s = i / c.sampleRate - at; d[i] += k * (Math.exp(-s * 55) * Math.sin(s * 6.2832 * 165) * .8 + Math.exp(-s * 34) * Math.sin(s * 6.2832 * 2650) * .16 + Math.exp(-s * 42) * Math.sin(s * 6.2832 * 4120) * .09); } play(c, buf, loud, 6500); } // a glass landing in a wooden trash can
function play(c, buf, loud, top) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = top; g.gain.value = loud; s.connect(f).connect(g).connect(c.destination); s.start(); }
// The way down (src/places/burrow.js): air going by in the rabbit hole, the runners on the planks, and then the sea all round. out: when you come out of the rock. Gives a function that stops it.
export function rush(long, out) {
  const c = on(); if (c?.state !== 'running') return () => {}; const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const t = c.currentTime + .02, all = c.createGain(), made = []; all.connect(c.destination); const at = (s) => t + Math.min(s, long);
  const air = (type, q, freq, loud) => { const s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; w.type = type; w.Q.value = q; freq.forEach(([k, f], i) => (i ? w.frequency.linearRampToValueAtTime(f, at(k)) : w.frequency.setValueAtTime(f, t))); loud.forEach(([k, v], i) => (i ? g.gain.linearRampToValueAtTime(v, at(k)) : g.gain.setValueAtTime(v, t))); s.connect(w).connect(g).connect(all); s.start(t, Math.random()); s.stop(t + long + .1); made.push(s); };
  air('lowpass', .4, [[0, 220], [1.2, 420], [2.6, 460], [4.4, 760], [out, 700], [out + .5, 300], [long, 200]], [[0, 0], [1, .1], [2.6, .12], [4.4, .19], [out, .17], [out + .5, .1], [long - 1, .07], [long, 0]]);
  air('bandpass', 1.1, [[0, 150], [4.4, 210], [long - 1.4, 200], [long, 110]], [[0, 0], [2.7, 0], [3.4, .24], [out, .26], [out + .4, .13], [long - 1, .1], [long, 0]]);
  return () => { const now = c.currentTime; all.gain.setValueAtTime(1, now); all.gain.linearRampToValueAtTime(0, now + .2); for (const s of made) try { s.stop(now + .25); } catch { /* it had stopped already */ } };
}
