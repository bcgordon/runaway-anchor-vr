import { awake } from '../sounds.js'; import { tipped } from './rain.js';

// What you hear in two of the places in the Mind Palace. In the rainy garden: soft rain on the roof and the pond, the hearth, and the bamboo by the water when it tips.
// On the castle's balcony: a waterfall a long way down, birds and cowbells by day, crickets after dark, and now and then the village church. All of it is made on the spot, so nothing is downloaded.
const LOUD = .55, SECS = 7, DAY = ['whiskey', 'sunrays'], TOLLS = 90, any = (a, b) => a + Math.random() * (b - a); // TOLLS: seconds between one time the church rings and the next
let all = null, hiss = null, last = null; const next = {};
document.addEventListener('visibilitychange', () => { const c = document.hidden && awake(); if (c && all) { all.out.gain.setTargetAtTime(0, c.currentTime, .1); all.stop(c.currentTime + 1); all = null; } }); // looking at another page: it starts again when you are back
function build(c) {
  const n = c.sampleRate * SECS, lap = 4000; hiss = c.createBuffer(2, n, c.sampleRate); for (let s = 0; s < 2; s++) { const d = hiss.getChannelData(s); let a = 0, b = 0, e = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = .997 * a + .03 * w; b = .96 * b + .06 * w; e = .57 * e + .2 * w; d[i] = (a + b + e) * 1.1; } for (let i = 0; i < lap; i++) d[i] = d[i] * i / lap + d[n - lap + i] * (1 - i / lap); } // the end runs into the beginning, so that you never hear it start again
  const out = c.createGain(), made = []; out.gain.value = 0; out.connect(c.destination);
  const layer = ([type, freq, q, much, slow, deep]) => { const s = c.createBufferSource(), w = c.createBiquadFilter(), g = c.createGain(), sway = c.createOscillator(), k = c.createGain(); s.buffer = hiss; s.loop = true; s.loopEnd = SECS - lap / c.sampleRate; s.playbackRate.value = any(.9, 1.1); w.type = type; w.frequency.value = freq; w.Q.value = q; g.gain.value = much; sway.frequency.value = slow; k.gain.value = much * deep; sway.connect(k).connect(g.gain); sway.start(); s.connect(w).connect(g).connect(out); s.start(0, any(0, 5)); made.push(s, sway); };
  return { out, layer, stop(at) { for (const s of made) s.stop(at); } };
}
const LAYERS = {
  garden: [['lowpass', 520, .3, .34, .07, .2], ['bandpass', 1500, .4, .24, .11, .25], ['highpass', 3600, .2, .12, .05, .3], ['lowpass', 260, .4, .066, .9, .25]], // rain on the roof, on the leaves and on the water, and the fire
  tower: [['lowpass', 380, .3, .225, .05, .3], ['bandpass', 950, .35, .12, .08, .25], ['highpass', 2600, .2, .026, .06, .4]], // the fall
};
const side = (c, x) => { const p = c.createStereoPanner(); p.pan.value = x; p.connect(all.out); return p; };
// a note: rises fast, dies away in about `dies` seconds. to: where its pitch slides, if it does
function note(c, into, at, freq, much, dies, rise = .005, to = 0) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(freq, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + .05); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(much, at + rise); g.gain.setTargetAtTime(0, at + rise, dies); o.connect(g).connect(into); o.start(at); o.stop(at + rise + dies * 6 + .05); }
const chirp = (c, into, at, from, to, much, long) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(from, at); o.frequency.linearRampToValueAtTime(to, at + long * .5); o.frequency.linearRampToValueAtTime(from * .94, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(much, at + long * .3); g.gain.linearRampToValueAtTime(0, at + long); o.connect(g).connect(into); o.start(at); o.stop(at + long + .02); };
const ONCE = {
  spark(c, t) { const into = side(c, -.35); for (let i = 0, n = Math.random() < .25 ? 3 : 1; i < n; i++) { const at = t + i * .045, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = any(900, 3500); f.Q.value = 1.2; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(any(.015, .065), at + .002); g.gain.setTargetAtTime(0, at + .003, any(.012, .042)); s.connect(f).connect(g).connect(into); s.start(at, any(0, 6), .25); } return .08 + Math.random() ** 2 * 1.1; },
  drop(c, t) { const f = 620 + Math.random() ** 2 * 1100; note(c, side(c, any(-.8, .8)), t, f, any(.012, .034), .022, .004, f * 1.5); return any(.05, .37); },
  bird(c, t) { const into = side(c, any(-.8, .8)), base = any(2500, 4000), n = 2 + Math.floor(any(0, 5)), up = Math.random() < .5; for (let i = 0; i < n; i++) { const f = base * (1 + (up ? i : n - i) * .05), l = any(.06, .13); chirp(c, into, t, f, f * 1.14, .011, l); t += l + any(.03, .08); } return any(1.2, 5.2); },
  cow(c, t) { const f = [430, 512, 610][Math.floor(any(0, 3))] * any(.98, 1.02), into = side(c, any(-.8, -.1)), much = any(.01, .018); for (let i = 0, n = 2 + Math.floor(any(0, 3)); i < n; i++) { for (const [k, m, d] of [[1, 1, .16], [1.51, .6, .1], [2.65, .3, .05]]) note(c, into, t, f * k, much * m, d); t += any(.28, .68); } return any(5, 14); },
  cricket(c, t) { const into = side(c, any(-.7, .7)), f = any(3900, 4400); for (let i = 0; i < 3; i++) chirp(c, into, t + i * .055, f, f, .0032, .036); return any(.35, 1.25); },
  church(c, t) { const into = side(c, -.6); for (let i = 0; i < 4; i++) { const f = i % 2 ? 392 : 466; for (const [k, m, d] of [[1, 1, 1.1], [2.01, .4, .6], [3.02, .16, .3], [.5, .5, 1.5]]) note(c, into, t + i * 1.35, f * k, .02 * m, d); } return TOLLS; },
  knock(c, t) { const into = side(c, .4); for (const [f, m, d] of [[410, .16, .045], [655, .07, .03], [1240, .03, .014]]) note(c, into, t, f, m, d, .002); return 6; }, // the bamboo, coming back down on its stone
};
export const hearing = () => all?.kind || null;
// Called every frame. place: where you are, or null to stop. mood: the lighting there. t: the time everything else out there keeps. still: nothing is moving, so the bamboo isn't either.
export function heard(place, mood, t, still) {
  const kind = LAYERS[place] ? place : null; if (!kind && !all) return; const c = awake(); if (!c) return; const now = c.currentTime;
  if (all && all.kind !== kind) { all.out.gain.setTargetAtTime(0, now, .3); all.stop(now + 2); all = null; } if (!kind) { last = null; return; }
  if (!all) { all = Object.assign(build(c), { kind }); LAYERS[kind].forEach(all.layer); all.out.gain.setTargetAtTime(LOUD, now, .8); for (const k in ONCE) next[k] = now + any(.5, 3); next.church = now + 8; next.knock = 0; }
  const go = (k) => { if (now > next[k]) next[k] = now + ONCE[k](c, now + .02); }; if (kind === 'garden') { go('spark'); go('drop'); const down = !still && !!tipped(t); if (down && last === false) go('knock'); last = down; } else { if (DAY.includes(mood)) { go('bird'); go('cow'); } else go('cricket'); go('church'); }
}
