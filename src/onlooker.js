import * as THREE from 'three';
import speaker from './tv/speaker.js?url&no-inline';
import { sound } from './sounds.js';

// What you play in the den, for the friends who are in there with you: the television's games (src/den.js) and the arcade machine's (src/arcade.js). They see it on the same screen, and hear it from there.
// Only the picture and the sound go, as if a camera stood in front of the set, and only while you play, and only to those who are in the den. **The game itself never does**, nor its name, what it has saved, or what else is on your shelf: nothing here can reach a file.
// The picture is video, over the calls you already have. The sound has a line of its own, in small packets with a little kept in hand at the other end, because live sound over the call was what made music stutter.
const RATE = 30, HOLD = .2, SPARE = .6, LATE = 90, FULL = 60000, PACKET = 960; // RATE: pictures a second. HOLD: how much of the sound is kept in hand, and SPARE the most there may be, in seconds. LATE: how long a sound of the arcade machine waits, in ms, because the picture takes about that long. FULL: with this many bytes still waiting to go, a packet is left out. PACKET: moments of sound in one

// ---- the sound, made small: every second moment of it, and eight bits for each, finer where it is soft (mu-law). Old games are mostly square waves, which anything cleverer turns to gravel. Each packet stands by itself, so one that gets lost takes nothing else with it
const MU = 255, FINE = Math.log(1 + MU), small8 = (v) => Math.round(Math.sign(v) * Math.log(1 + MU * Math.min(1, Math.abs(v))) / FINE * 127) + 128, BIG = Float32Array.from({ length: 256 }, (_, i) => { const y = Math.max(-1, (i - 128) / 127); return Math.sign(y) * ((1 + MU) ** Math.abs(y) - 1) / MU; });
export function pack(wave, rate) { // wave: left and right by turns, from -1 to 1. If they are the same, only one goes
  const n = wave.length >> 2, half = (j, k) => (wave[j * 4 + k] + wave[j * 4 + 2 + k]) / 2; let one = true; for (let i = 0; one && i < n * 4; i += 2) one = wave[i] === wave[i + 1];
  const k = one ? 1 : 2, out = new Uint8Array(5 + n * k); new DataView(out.buffer).setUint32(0, rate >> 1); out[4] = k; for (let j = 0; j < n; j++) for (let q = 0; q < k; q++) out[5 + j * k + q] = small8(half(j, q)); return out.buffer;
}
export function unpack(buffer) { // { rate, wave }, or null if it isn't one
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 6 || buffer.byteLength > 5000) return null; const b = new Uint8Array(buffer), rate = new DataView(buffer).getUint32(0), k = b[4]; if (rate < 8000 || rate > 96000 || (k !== 1 && k !== 2)) return null;
  const n = Math.floor((b.length - 5) / k), wave = new Float32Array(n * 2); for (let j = 0; j < n; j++) for (const q of [0, 1]) wave[j * 2 + q] = BIG[b[5 + j * k + (k > 1 ? q : 0)]]; return { rate, wave };
}

// here(p): whether you and that friend are in the den together. tele(), cab(): the television and the arcade machine, once the den has been made
export function onlooker({ friends, here, tele, cab, camera, say }) {
  let at = '', c = null, g = null, small = null, track = null, last = 0, to = [], node = null, out = null, pan = null, getting = false, held = [], many = 0, back = 0, left = [0, 0], on = null; // at: the machine you are playing, 'tv' or 'arcade'. to: who is watching you. held: sound that doesn't fill a packet yet. on: whose game is on the television here
  // What a friend is playing, by their number. told: what they have been told of your game. theirs: the machine they are playing. fresh: a picture of this game has come, and not only the last one of the game before
  const seats = new Map(), spot = new THREE.Vector3(), side = new THREE.Vector3(), named = (p) => p?.name || 'Your friend';
  function of(p) {
    if (seats.has(p.no)) return seats.get(p.no); const video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), map = new THREE.VideoTexture(video); map.colorSpace = THREE.SRGBColorSpace; const s = { p, video, map, theirs: '', told: '', fresh: false, since: 0, line: null, sink: null }; seats.set(p.no, s); return s;
  }
  const pass = (m) => { for (const n of to) { const l = friends.who(n)?.wire?.game; if (l?.readyState === 'open' && l.bufferedAmount < FULL) l.send(m); } };

  // ---- yours, for them
  function film(now) { // twice the size, because video keeps its colors at half the detail, and these pictures are all edges
    if (now - last < 1000 / RATE - 4) return; last = now; if (!c) { c = document.createElement('canvas'); g = c.getContext('2d', { alpha: false, willReadFrequently: true }); small = document.createElement('canvas'); }
    const size = (w, h) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }; if (at === 'arcade') { size(320, 260); cab().game.draw(g); } else {
      const { image: { data, width: w, height: h }, offset, repeat } = tele().tv.map, top = Math.round(offset.y * h), tall = Math.round(repeat.y * h); if (small.width !== w || small.height !== h) { small.width = w; small.height = h; } small.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(data.buffer, data.byteOffset, w * h * 4), w, h), 0, 0);
      const x = w > 400 ? 1 : 2, y = h > 300 ? 1 : 2; size(w * x, tall * y); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(small, 0, top, w, tall, 0, 0, w * x, tall * y);
    } if (!track) { track = c.captureStream(RATE).getVideoTracks()[0]; track.contentHint = 'motion'; friends.show(track, to); }
  }
  function cut() { if (track) { friends.show(null); track.stop(); track = null; } held = []; many = 0; }

  // ---- theirs, for you
  async function plug() { // the first time there is something to hear
    const a = sound(); if (!a?.audioWorklet || getting || node) return; getting = true; try { await a.audioWorklet.addModule(speaker); out = a.createGain(); out.gain.value = 0; pan = a.createStereoPanner(); node = new AudioWorkletNode(a, 'tv-speaker', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { hold: HOLD, most: SPARE } }); node.connect(out).connect(pan).connect(a.destination); } catch (e) { console.warn(e); }
  }
  function hear({ rate, wave }) { // at the rate of the sound over here
    const n = wave.length / 2, step = rate / node.context.sampleRate, all = []; for (; back < n; back += step) { const i = Math.floor(back), k = back - i; for (const s of [0, 1]) { const a = i ? wave[i * 2 - 2 + s] : left[s]; all.push(a + (wave[i * 2 + s] - a) * k); } } back -= n; left = [wave[n * 2 - 2], wave[n * 2 - 1]]; const w = new Float32Array(all); node.port.postMessage(w, [w.buffer]);
  }
  function take(q, { data }) {
    if (!q.theirs || !here(q.p)) return; if (typeof data === 'string') { const [, what, n] = data.match(/^([a-z]{3,6}) (\d{1,2})$/) || []; if (what && q.theirs === 'arcade') setTimeout(() => { if (q.theirs === 'arcade' && here(q.p)) cab()?.hear(what, Number(n)); }, LATE); return; }
    if (q.theirs !== 'tv' || (on && on !== q)) return; if (!node) { plug(); return; } const w = unpack(data); if (w) hear(w);
  }
  const put = (tv, arcade) => { on = tv || null; tele()?.watch(tv ? tv.map : null, () => named(tv?.p)); cab()?.watch(arcade ? arcade.map : null, () => named(arcade?.p)); }, one = () => [...seats.values()].find((s) => s.theirs) || seats.values().next().value;
  return {
    get at() { return at; }, get theirs() { return one()?.theirs || ''; }, get map() { return one()?.map; }, get video() { return one()?.video; }, get watchers() { return to; }, get track() { return track; }, get out() { return out; }, get node() { return node; },
    line(p, t, receiver) { try { receiver.jitterBufferTarget = 100; } catch { /* only smoother */ } const s = of(p), { video } = s; s.line = t; video.srcObject = new MediaStream([t]); video.play().catch(() => {}); }, // where their picture comes in
    heard(m, p) { const s = of(p), { video } = s, was = s.theirs; s.theirs = m.on === true && (m.at === 'tv' || m.at === 'arcade') ? m.at : ''; if (s.theirs && s.theirs !== was) { s.fresh = false; s.since = performance.now(); video.requestVideoFrameCallback?.(() => { s.fresh = true; }); video.play().catch(() => {}); if (s.theirs === 'tv') plug(); if (here(p)) say(s.theirs === 'tv' ? `${named(p)} is playing on the TV.` : `${named(p)} is playing the arcade machine.`); } },
    wave(w, rate) { // the television's sound, as it is made
      if (at !== 'tv' || !to.length) return; held.push(w.slice()); many += w.length; if (many < PACKET * 2) return; const all = new Float32Array(many); let i = 0; for (const x of held) { all.set(x, i); i += x.length; } for (i = 0; many - i >= PACKET * 2; i += PACKET * 2) pass(pack(all.subarray(i, i + PACKET * 2), rate)); held = i < many ? [all.slice(i)] : []; many -= i;
    },
    blip(what, n = 1) { if (at === 'arcade') pass(`${what} ${n}`); }, // the arcade machine makes its sounds on the spot, over there too, so a word is enough
    left(p) { const s = seats.get(p.no); seats.delete(p.no); if (!s) return; if (s.sink) s.sink.onmessage = null; s.theirs = ''; s.video.srcObject = null; this.tick(); s.map.dispose(); if (!friends.all.length) { at = ''; to = []; cut(); put(); } },
    tick(now = performance.now()) { // every frame
      const all = friends.all.filter((p) => p.can.includes('game')), with_ = all.filter(here), was = at; for (const p of all) { const s = of(p), l = p.wire?.game || null; if (l !== s.sink) { if (s.sink) s.sink.onmessage = null; s.sink = l; if (l) { l.binaryType = 'arraybuffer'; l.onmessage = (e) => take(s, e); } } }
      at = with_.length ? (tele()?.playing ? 'tv' : cab()?.playing ? 'arcade' : '') : ''; if (at !== was) cut(); const now_ = at ? with_.map((p) => p.no) : []; if (`${now_}` !== `${to}`) { to = now_; if (track) friends.show(track, to); }
      for (const p of all) { const s = of(p), want = to.includes(p.no) ? at : ''; if (want !== s.told) { const old = s.told; s.told = want; friends.send({ type: 'game', on: !!want, at: want || old }, p.no); } } if (at) film(now);
      const seen = (m) => with_.map(of).find((s) => s.theirs === m && s.line && s.video.readyState >= 2 && !s.video.paused && (s.fresh || now - s.since > 2000)); put(seen('tv'), seen('arcade')); // until the first picture is here, the screen stays as it was
      if (out) { const s = tele()?.glass.position; let v = 0; if (on && !tele().playing && s) { camera.getWorldPosition(spot); v = tele().loud / 10 * Math.min(1, 1.9 / Math.max(.6, spot.distanceTo(s))); side.set(1, 0, 0).transformDirection(camera.matrixWorld); pan.pan.setTargetAtTime(.55 * side.dot(spot.sub(s).normalize().negate()), out.context.currentTime, .05); } out.gain.setTargetAtTime(v, out.context.currentTime, .05); }
    },
  };
}
