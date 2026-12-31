import { roundTrip } from '../voice.js';

// Everybody's voices. An ordinary call has a line for every pair of people, or a server in the middle. Here a voice is made small, sent to whoever holds the party in bits of 40 ms, and handed on from there (src/oym/party.js).
// Each comes from where that person is. In the end they are one sound, which takes the short trip of src/voice.js, so that the browser still takes it back out of your microphone.
// Nothing goes out while you are quiet. In a room of twenty that is what keeps it from being a wall of noise, and it leaves the connection to the music.
const HZ = 48000, BIT = 1920, SPEED = 24000, BEFORE = 2, AFTER = 10; // BIT: 40 ms. SPEED: bits a second. BEFORE: bits kept from just before you began to speak, so that the first sound of a word isn't lost; AFTER: how many quiet ones still go
const SOON = .06, LATE = .4, SPOTS = 8, STAY = 2500; // SOON: how long a voice waits before it plays, so that a bit that is late still fits, and LATE: further behind than this, it skips to catch up, in s. SPOTS: how many can be put somewhere at once, and STAY: how long someone who has stopped keeps theirs, in ms
const EAR = `registerProcessor('ear', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(${BIT}); this.n = 0; } process([i]) { const c = i[0]; if (c) for (let k = 0; k < c.length; k++) { this.b[this.n++] = c[k]; if (this.n === ${BIT}) { this.port.postMessage(this.b.slice()); this.n = 0; } } return true; } });`;
export const canTalk = () => 'AudioEncoder' in window && 'AudioWorkletNode' in window, canHear = () => 'AudioDecoder' in window;

// Whether somebody is speaking, from how loud each bit is next to how quiet it usually is where they are
export function listener() { let floor = .004, left = 0; return (rms) => { floor = Math.min(.03, rms < floor ? floor * .8 + rms * .2 : floor * 1.004 + 1e-6); if (rms > Math.max(.006, floor * 3)) left = AFTER; else if (left) left--; return left > 0; }; }

export function voices({ speak }) { // speak(which, loud, bytes): a bit of yours, to be sent
  let ctx = null, end = null, trip = null, el = null, mouth = null, straight = false, shut = true; const heads = new Map(), spots = [];
  async function wake() { // where they all sound. Begun by a press, or a browser won't let it
    shut = false; if (ctx) { ctx.resume().catch(() => {}); el?.play().catch(() => {}); return; } const c = ctx = new AudioContext({ latencyHint: 'interactive', sampleRate: HZ }); end = c.createMediaStreamDestination(); await c.resume().catch(() => {});
    try { const t = await roundTrip(end.stream); if (ctx !== c) { t.close(); return; } trip = t; el = Object.assign(new Audio(), { srcObject: t.stream, autoplay: true }); await el.play(); } catch { if (ctx === c && !straight) { straight = true; end.disconnect?.(); for (const s of spots) s.vol.connect(c.destination); } } // if the trip fails, better an echo than silence
  }
  // ---- yours
  async function mic(track) {
    mouth?.stop(); mouth = null; if (!track || !canTalk()) return; const c = new AudioContext({ latencyHint: 'interactive', sampleRate: HZ }), me = mouth = { stop() { track.removeEventListener?.('ended', me.stop); c.close().catch(() => {}); try { enc?.close(); } catch { /* it had closed */ } } }; let enc = null, n = 0, talking = false; const before = [], speaking = listener();
    try {
      const url = URL.createObjectURL(new Blob([EAR], { type: 'text/javascript' })); await c.audioWorklet.addModule(url); URL.revokeObjectURL(url); if (mouth !== me) return; const loud = [];
      enc = new AudioEncoder({ error() { if (mouth === me) mouth = null; }, output(chunk) { const b = new Uint8Array(chunk.byteLength), [level, on] = loud.shift() || [0, false]; chunk.copyTo(b); const it = [n = n + 1 & 65535, level, b]; if (!on) { talking = false; before.push(it); if (before.length > BEFORE) before.shift(); return; } if (!talking) { talking = true; for (const q of before.splice(0)) speak(...q); } speak(...it); } });
      enc.configure({ codec: 'opus', sampleRate: HZ, numberOfChannels: 1, bitrate: SPEED, opus: { frameDuration: 40000 } }); await c.resume().catch(() => {});
      const from = c.createMediaStreamSource(new MediaStream([track])), ear = new AudioWorkletNode(c, 'ear', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' }); let at = 0;
      ear.port.onmessage = ({ data }) => { if (mouth !== me || enc.state !== 'configured' || enc.encodeQueueSize > 12) return; let sum = 0; for (const v of data) sum += v * v; const rms = Math.sqrt(sum / data.length); loud.push([Math.min(255, Math.round(rms * 1400)), speaking(rms)]); const a = new AudioData({ format: 'f32-planar', sampleRate: HZ, numberOfFrames: BIT, numberOfChannels: 1, timestamp: at, data }); at += 40000; enc.encode(a); a.close(); }; from.connect(ear); me.from = from;
    } catch (e) { console.warn(e); if (mouth === me) mouth = null; me.stop(); }
  }
  // ---- the others'
  function spot() { // somewhere to put a voice
    const free = spots.find((s) => !s.of) || (spots.length < SPOTS ? null : spots.reduce((a, s) => (s.of.at < a.of.at ? s : a))); if (free) { if (free.of) free.of.spot = null; return free; }
    const pan = new PannerNode(ctx, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.4, rolloffFactor: .7 }), vol = ctx.createGain(); pan.connect(vol).connect(straight ? ctx.destination : end); const s = { pan, vol, of: null }; spots.push(s); return s;
  }
  function hear(no, n, loud, bytes) {
    if (shut || !ctx || ctx.state !== 'running' || !canHear()) return; let h = heads.get(no);
    if (!h) { h = { at: 0, next: 0, n: -1, spot: null, where: null, dec: null, clock: 0 }; heads.set(no, h); } if (h.n >= 0 && performance.now() - h.at < 1500) { const d = n - h.n & 65535; if (d === 0 || d > 32768) return; } h.n = n; h.at = performance.now(); // one that comes after a later one is left out
    if (!h.dec || h.dec.state === 'closed') { h.dec = new AudioDecoder({ error() { h.dec = null; }, output(a) { sound(h, a); } }); try { h.dec.configure({ codec: 'opus', sampleRate: HZ, numberOfChannels: 1 }); } catch { h.dec = null; return; } }
    try { h.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: h.clock += 40000, data: bytes })); } catch { h.dec = null; }
  }
  function sound(h, a) {
    const n = a.numberOfFrames, rate = a.sampleRate; if (shut || !ctx) { a.close(); return; } const b = ctx.createBuffer(1, n, rate), d = new Float32Array(n); a.copyTo(d, { planeIndex: 0, format: 'f32-planar' }); a.close(); b.copyToChannel(d, 0);
    if (!h.spot) { h.spot = spot(); h.spot.of = h; const w = h.where; if (w) { const { pan } = h.spot; pan.positionX.value = w.x; pan.positionY.value = w.y; pan.positionZ.value = w.z; } } const t = ctx.currentTime; if (h.next < t + .005) h.next = t + SOON; if (h.next > t + LATE) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(h.spot.pan); s.start(h.next); h.next += n / rate; api.played++;
  }
  const api = {
    played: 0, wake, mic, hear, get on() { return !!mouth; }, get spots() { return spots.filter((s) => s.of).length; }, get ctx() { return ctx; },
    place(no, w) { const h = heads.get(no); if (!h) { return; } (h.where ||= { x: 0, y: 0, z: 0 }).x = w.x; h.where.y = w.y; h.where.z = w.z; if (!h.spot) return; if (performance.now() - h.at > STAY) { h.spot.of = null; h.spot = null; return; } const t = ctx.currentTime + .05; for (const k of ['X', 'Y', 'Z']) h.spot.pan[`position${k}`].linearRampToValueAtTime(h.where[k.toLowerCase()], t); },
    ears({ p, ahead, up }) { if (!ctx || shut) return; const L = ctx.listener, t = ctx.currentTime + .05; if (!L.positionX) { L.setPosition(p.x, p.y, p.z); L.setOrientation(ahead.x, ahead.y, ahead.z, up.x, up.y, up.z); return; } for (const [k, a] of [['X', 'x'], ['Y', 'y'], ['Z', 'z']]) { L[`position${k}`].linearRampToValueAtTime(p[a], t); L[`forward${k}`].linearRampToValueAtTime(ahead[a], t); L[`up${k}`].linearRampToValueAtTime(up[a], t); } },
    left(no) { const h = heads.get(no); if (!h) return; heads.delete(no); if (h.spot) h.spot.of = null; try { h.dec?.close(); } catch { /* it had closed */ } },
    close() { shut = true; mic(null); for (const no of [...heads.keys()]) api.left(no); if (el) el.srcObject = null; el = null; trip?.close(); trip = null; ctx?.close().catch(() => {}); ctx = null; spots.length = 0; straight = false; },
  };
  return api;
}
