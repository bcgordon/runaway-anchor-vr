import * as THREE from 'three';
import speaker from './tv/speaker.js?url&no-inline';
import { sound } from './sounds.js';

// What you play in the den, for a friend who is in there with you: the television's games (src/den.js) and the arcade machine's (src/arcade.js). They see it on the same screen, and hear it from there.
// Only the picture and the sound go, as if a camera stood in front of the set, and only while you play and your friend is in the den. **The game itself never does**, nor its name, what it has saved, or what else is on your shelf: nothing here can reach a file.
// The picture is video, over the call the two of you already have. The sound has a line of its own, in small packets with a little kept in hand at the other end, because live sound over the call was what made music stutter.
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

// here(): whether the two of you are in the den together. tele(), cab(): the television and the arcade machine, once the den has been made
export function onlooker({ friends, here, tele, cab, camera, say }) {
  let at = '', told = '', theirs = '', c = null, g = null, small = null, track = null, last = 0, sink = null, line = null, node = null, out = null, pan = null, getting = false, held = [], many = 0, fresh = false, since = 0, back = 0, left = [0, 0]; // at: the machine you are playing, 'tv' or 'arcade'. told: what your friend has been told of that. theirs: the one they are playing. held: sound that doesn't fill a packet yet. fresh: a picture of this game has come, and not only the last one of the game before
  const video = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true }), map = new THREE.VideoTexture(video), who = () => friends.friend?.name || 'Your friend', spot = new THREE.Vector3(), side = new THREE.Vector3(); map.colorSpace = THREE.SRGBColorSpace;
  const pass = (m) => { const l = friends.game; if (l?.readyState === 'open' && l.bufferedAmount < FULL) { l.send(m); return true; } return false; };

  // ---- yours, for them
  function film(now) { // twice the size, because video keeps its colors at half the detail, and these pictures are all edges
    if (now - last < 1000 / RATE - 4) return; last = now; if (!c) { c = document.createElement('canvas'); g = c.getContext('2d', { alpha: false, willReadFrequently: true }); small = document.createElement('canvas'); }
    const size = (w, h) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }; if (at === 'arcade') { size(320, 260); cab().game.draw(g); } else {
      const { image: { data, width: w, height: h }, offset, repeat } = tele().tv.map, top = Math.round(offset.y * h), tall = Math.round(repeat.y * h); if (small.width !== w || small.height !== h) { small.width = w; small.height = h; } small.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(new Uint8ClampedArray(data.buffer, data.byteOffset, w * h * 4), w, h), 0, 0);
      const x = w > 400 ? 1 : 2, y = h > 300 ? 1 : 2; size(w * x, tall * y); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(small, 0, top, w, tall, 0, 0, w * x, tall * y);
    } if (!track) { track = c.captureStream(RATE).getVideoTracks()[0]; track.contentHint = 'motion'; friends.show(track); }
  }
  function cut() { if (track) { friends.show(null); track.stop(); track = null; } held = []; many = 0; }

  // ---- theirs, for you
  async function plug() { // the first time there is something to hear
    const a = sound(); if (!a?.audioWorklet || getting || node) return; getting = true; try { await a.audioWorklet.addModule(speaker); out = a.createGain(); out.gain.value = 0; pan = a.createStereoPanner(); node = new AudioWorkletNode(a, 'tv-speaker', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { hold: HOLD, most: SPARE } }); node.connect(out).connect(pan).connect(a.destination); } catch (e) { console.warn(e); }
  }
  function hear({ rate, wave }) { // at the rate of the sound over here
    const n = wave.length / 2, step = rate / node.context.sampleRate, all = []; for (; back < n; back += step) { const i = Math.floor(back), k = back - i; for (const s of [0, 1]) { const a = i ? wave[i * 2 - 2 + s] : left[s]; all.push(a + (wave[i * 2 + s] - a) * k); } } back -= n; left = [wave[n * 2 - 2], wave[n * 2 - 1]]; const w = new Float32Array(all); node.port.postMessage(w, [w.buffer]);
  }
  function take({ data }) {
    if (!theirs || !here()) return; if (typeof data === 'string') { const [, what, n] = data.match(/^([a-z]{3,6}) (\d{1,2})$/) || []; if (what && theirs === 'arcade') setTimeout(() => { if (theirs === 'arcade' && here()) cab()?.hear(what, Number(n)); }, LATE); return; }
    if (theirs !== 'tv') return; if (!node) { plug(); return; } const w = unpack(data); if (w) hear(w);
  }
  const put = (m) => { tele()?.watch(m === 'tv' ? map : null, who); cab()?.watch(m === 'arcade' ? map : null, who); };
  return {
    get at() { return at; }, get theirs() { return theirs; }, get map() { return map; }, get video() { return video; }, get track() { return track; }, get out() { return out; }, get node() { return node; },
    line(t, receiver) { try { receiver.jitterBufferTarget = 100; } catch { /* only smoother */ } line = t; video.srcObject = new MediaStream([t]); video.play().catch(() => {}); }, // where their picture comes in
    heard(m) { const was = theirs; theirs = m.on === true && (m.at === 'tv' || m.at === 'arcade') ? m.at : ''; if (theirs && theirs !== was) { fresh = false; since = performance.now(); video.requestVideoFrameCallback?.(() => { fresh = true; }); video.play().catch(() => {}); if (theirs === 'tv') plug(); if (here()) say(theirs === 'tv' ? `${who()} is playing on the TV.` : `${who()} is playing the arcade machine.`); } },
    wave(w, rate) { // the television's sound, as it is made
      if (at !== 'tv' || !told) return; held.push(w.slice()); many += w.length; if (many < PACKET * 2) return; const all = new Float32Array(many); let i = 0; for (const x of held) { all.set(x, i); i += x.length; } for (i = 0; many - i >= PACKET * 2; i += PACKET * 2) pass(pack(all.subarray(i, i + PACKET * 2), rate)); held = i < many ? [all.slice(i)] : []; many -= i;
    },
    blip(what, n = 1) { if (at === 'arcade' && told) pass(`${what} ${n}`); }, // the arcade machine makes its sounds on the spot, over there too, so a word is enough
    left() { theirs = told = at = ''; cut(); put(''); video.srcObject = null; line = null; if (sink) sink.onmessage = null; sink = null; },
    tick(now = performance.now()) { // every frame
      if (friends.game !== sink) { sink = friends.game; if (sink) { sink.binaryType = 'arraybuffer'; sink.onmessage = take; } }
      const both = here() && friends.knows('game'), was = at; at = both ? (tele()?.playing ? 'tv' : cab()?.playing ? 'arcade' : '') : ''; if (at !== was) cut(); if (at !== told) { told = at; friends.send({ type: 'game', on: !!at, at: at || was }); } if (at) film(now);
      const seen = both && theirs && line && video.readyState >= 2 && !video.paused && (fresh || now - since > 2000) ? theirs : ''; put(seen); // until the first picture is here, the screen stays as it was
      if (out) { const s = tele()?.glass.position; let v = 0; if (seen === 'tv' && !tele().playing && s) { camera.getWorldPosition(spot); v = tele().loud / 10 * Math.min(1, 1.9 / Math.max(.6, spot.distanceTo(s))); side.set(1, 0, 0).transformDirection(camera.matrixWorld); pan.pan.setTargetAtTime(.55 * side.dot(spot.sub(s).normalize().negate()), out.context.currentTime, .05); } out.gain.setTargetAtTime(v, out.context.currentTime, .05); }
    },
  };
}
