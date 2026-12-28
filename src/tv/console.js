import * as THREE from 'three';
import speaker from './speaker.js?url&no-inline';
import house from './house.bin';

// An old game console for a TV in a room. `map` is its picture, to put on a screen; call `tick` once for every picture the headset draws.
// The only cartridge that comes with it is our own (scripts/cartridge.mjs). Any other game is a file the visitor already has: it is read on their
// own headset, kept in that browser, and never sent anywhere. Never add one to this code.
export const W = 256, H = 240, CROP = 8; // CROP: lines at the top and the bottom that a TV of the day hid behind its frame
// The other consoles (retro.js) hand it pictures of other sizes, and each game gets a thread of its own, because they can only be switched on once.
export function gameConsole({ onTrouble = () => {}, onPicture = () => {}, onKept = () => {}, onWave = () => {} } = {}) { // onKept: the game has saved something. onWave: a little more of its sound, left and right by turns
  const map = new THREE.DataTexture(new Uint8Array(W * H * 4), W, H); let engine = null, old = false, node = null, back = null, frames = 0, busy = false; // old: it is the first console. busy: it hasn't answered yet, and asking again would only make it later
  map.colorSpace = THREE.SRGBColorSpace; map.magFilter = map.minFilter = THREE.LinearFilter; map.flipY = true;
  const frame = (w, h, crop) => { if (map.image.width !== w || map.image.height !== h) { map.dispose(); map.image = { data: new Uint8Array(w * h * 4), width: w, height: h }; } map.repeat.y = 1 - 2 * crop / h; map.offset.y = crop / h; }; frame(W, H, CROP);
  const start = (worker, first) => { engine?.terminate(); engine = worker; old = first; back = null; busy = false; Object.assign(me, { playing: false, spent: 0, speed: 1, discs: 1 }); map.image.data.fill(0); map.needsUpdate = true; engine.onmessage = ({ data }) => { if (engine === worker) hear(data); }; engine.onerror = (e) => { e.preventDefault(); if (engine === worker) { me.playing = false; onTrouble('it could not be fetched'); } }; };
  const me = {
    map, spent: 0, speed: 1, discs: 1, playing: false, get frames() { return frames; },
    // ctx: the room's sound. out: where the TV's sound goes, such as a panner at the TV
    async plug(ctx, out = ctx.destination) { await ctx.audioWorklet.addModule(speaker); node = new AudioWorkletNode(ctx, 'tv-speaker', { numberOfInputs: 0, outputChannelCount: [2] }); node.connect(out); me.rate = ctx.sampleRate; },
    insert(rom, memory) { start(new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), true); engine.postMessage({ rom, memory, rate: me.rate || 48000 }); },
    insertOther(game) { start(new Worker(new URL('./retro.js', import.meta.url), { type: 'module' }), false); engine.postMessage({ ...game, rate: me.rate || 48000 }); }, // game: { kind, files, start, memory }
    async insertHouse() { me.insert(await (await fetch(house)).arrayBuffer()); },
    tick(t, down, sticks) { if (busy || !engine) return; busy = true; const b = back; back = null; engine.postMessage({ t, down, sticks, back: b }, b ? [b] : []); },
    disc(n) { engine?.postMessage({ disc: n }); }, keep() { engine?.postMessage({ keep: true }); },
  };
  function hear(data) {
    if (data.kept) { onKept(data.kept); return; } if (data.ready) { me.playing = true; me.discs = data.discs || 1; return; } if (data.trouble) { me.playing = false; onTrouble(data.trouble); return; }
    busy = false; if (!data.frames) return; frames += data.frames; me.spent = data.spent; me.speed = data.speed ?? 1; if (data.wave.length) onWave(data.wave, me.rate || 48000); if (data.wave.length) node?.port.postMessage(data.wave, [data.wave.buffer]); if (!data.pic) return;
    if (old) frame(W, H, CROP); else frame(data.w, data.h, 0); map.image.data.set(new Uint8Array(data.pic)); map.needsUpdate = true; onPicture(map.image.data); back = data.pic;
  }
  return me;
}

export const isGame = (bytes) => bytes.length > 16 && bytes[0] === 0x4e && bytes[1] === 0x45 && bytes[2] === 0x53 && bytes[3] === 0x1a; // every game file for this console starts with the same four bytes

// The visitor's own cartridge, kept in this browser only.
const shelf = () => new Promise((ok, no) => { const r = indexedDB.open('runaway-anchor-games', 1); r.onupgradeneeded = () => r.result.createObjectStore('games'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async (mode, f) => { const db = await shelf(); return new Promise((ok, no) => { const q = f(db.transaction('games', mode).objectStore('games')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }).finally(() => db.close()); };
const put = (key, value) => ask('readwrite', (s) => s.put(value, key)), get = (key) => ask('readonly', (s) => s.get(key)), drop = (key) => ask('readwrite', (s) => s.delete(key));
export const cartridge = { get: () => get('mine'), set: (name, bytes) => put('mine', { name, bytes }), forget: () => drop('mine'), store: { get, put, drop } }; // the one game of the test page. All the others: shelf.js
