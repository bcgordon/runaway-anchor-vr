import * as THREE from 'three';
import speaker from './speaker.js?url&no-inline';
import house from './house.bin';

// An old game console for a TV in a room. `map` is its picture, to put on a screen; call `tick` once for every picture the headset draws.
// The only cartridge that comes with it is our own (scripts/cartridge.mjs). Any other game is a file the visitor already has: it is read on their
// own headset, kept in that browser, and never sent anywhere. Never add one to this code.
export const W = 256, H = 240, CROP = 8; // CROP: lines at the top and the bottom that a TV of the day hid behind its frame
export function gameConsole({ onTrouble = () => {}, onPicture = () => {} } = {}) {
  const engine = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), map = new THREE.DataTexture(new Uint8Array(W * H * 4), W, H); let node = null, back = null, frames = 0;
  map.colorSpace = THREE.SRGBColorSpace; map.magFilter = map.minFilter = THREE.LinearFilter; map.flipY = true; map.repeat.y = 1 - 2 * CROP / H; map.offset.y = CROP / H;
  const me = {
    map, spent: 0, playing: false, get frames() { return frames; },
    // ctx: the room's sound. out: where the TV's sound goes, such as a panner at the TV
    async plug(ctx, out = ctx.destination) { await ctx.audioWorklet.addModule(speaker); node = new AudioWorkletNode(ctx, 'tv-speaker', { numberOfInputs: 0, outputChannelCount: [2] }); node.connect(out); me.rate = ctx.sampleRate; },
    insert(rom) { me.playing = false; engine.postMessage({ rom, rate: me.rate || 48000 }); },
    async insertHouse() { me.insert(await (await fetch(house)).arrayBuffer()); },
    tick(t, down) { const b = back; back = null; engine.postMessage({ t, down, back: b }, b ? [b] : []); },
  };
  engine.onmessage = ({ data }) => {
    if (data.ready) { me.playing = true; return; } if (data.trouble) { me.playing = false; onTrouble(data.trouble); return; }
    map.image.data.set(new Uint8Array(data.pic)); map.needsUpdate = true; frames += data.frames; me.spent = data.spent; if (data.wave.length) node?.port.postMessage(data.wave, [data.wave.buffer]); onPicture(map.image.data); back = data.pic;
  };
  return me;
}

export const isGame = (bytes) => bytes.length > 16 && bytes[0] === 0x4e && bytes[1] === 0x45 && bytes[2] === 0x53 && bytes[3] === 0x1a; // every game file for this console starts with the same four bytes

// The visitor's own cartridge, kept in this browser only.
const shelf = () => new Promise((ok, no) => { const r = indexedDB.open('runaway-anchor-games', 1); r.onupgradeneeded = () => r.result.createObjectStore('games'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async (mode, f) => { const db = await shelf(); return new Promise((ok, no) => { const q = f(db.transaction('games', mode).objectStore('games')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }).finally(() => db.close()); };
export const cartridge = { get: () => ask('readonly', (s) => s.get('mine')), set: (name, bytes) => ask('readwrite', (s) => s.put({ name, bytes }, 'mine')), forget: () => ask('readwrite', (s) => s.delete('mine')) };
