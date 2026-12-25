// The three newer consoles, on a thread of their own like the first one (worker.js). Which of them it is depends on the game; each is a program in
// cores/, built from other people's free software by cores/build.sh. It is told the time and which buttons are down, plays the frames that are due,
// and hands back the newest picture, the sound, and what the game has saved. The game's files stay files: a disc is read a piece at a time, as it turns.
const CORES = {
  gameboy: { load: () => import('./cores/gameboy.mjs'), set: { gambatte_gb_colorization: 'auto', gambatte_gb_internal_palette: 'GBC - Grayscale' }, frame: [208, 160] }, // frame: its small picture goes in the middle of one this size, or it would be pulled wide
  super: { load: () => import('./cores/super.mjs'), set: { supafaust_renderer: 'st', supafaust_thread_affinity_emu: '0x0', supafaust_thread_affinity_ppu: '0x0' } },
  station: { load: () => import('./cores/station.mjs'), set: { pcsx_rearmed_bios: 'HLE', pcsx_rearmed_show_bios_bootlogo: 'disabled', pcsx_rearmed_frameskip_type: 'auto' }, device: 5 | 2 << 8 }, // HLE: its own stand-in for the system file, so nobody needs one. device: a controller with two sticks
};
const BLOCK = 1 << 18, MOST = 4; // BLOCK: how much of a disc is read at a time. MOST: a console further behind than this many frames slows down, and doesn't race
let core = null, frame = null, fps = 60, rate = 48000, sound = 48000, t0 = 0, done = 0, spent = 0, spare = [], shut = 0, looked = 0, kept = [], lately = [], left = [0, 0], at = 0, since = 0, made = 0, speed = 1, was = 0, moved = 0;
const call = (name, ...a) => core[`_tv_${name}`](...a);

// WORKERFS asks the browser for every little read. Two big blocks are kept in hand, which is plenty for a disc read in order.
function readAhead(M) {
  let held = []; M.WORKERFS.stream_ops.read = (stream, buffer, offset, length, position) => {
    const { contents: blob, size } = stream.node; if (position >= size) return 0; const n = Math.min(length, size - position); let got = 0;
    while (got < n) {
      const b = Math.floor((position + got) / BLOCK); let h = held.find((x) => x.blob === blob && x.b === b);
      if (!h) { h = { blob, b, bytes: new Uint8Array(new FileReaderSync().readAsArrayBuffer(blob.slice(b * BLOCK, (b + 1) * BLOCK))) }; held = [h, ...held].slice(0, 2); }
      const from = position + got - b * BLOCK, part = h.bytes.subarray(from, from + n - got); if (!part.length) break; buffer.set(part, offset + got); got += part.length;
    }
    return got;
  };
}

async function insert({ kind, files, start, memory, rate: r }) { // files: [{ name, blob }]. start: the name of the one to begin with. memory: what the game saved last time
  const c = CORES[kind]; sound = r; frame = c.frame; try {
    const M = await (await c.load()).default({ print() {}, printErr: (t) => console.debug(t) }); core = M; readAhead(M);
    for (const [k, v] of Object.entries(c.set)) M.ccall('tv_set', null, ['string', 'string'], [k, v]); for (const d of ['/tv', '/game']) M.FS.mkdir(d); M.FS.mount(M.WORKERFS, { blobs: files.map((f) => ({ name: f.name, data: f.blob })) }, '/game');
    if (!M.ccall('tv_load', 'number', ['string', 'number'], [`/game/${start}`, c.device || 0])) throw new Error('the TV could not read it');
    [0, 1].forEach((i) => { const m = part(i); if (m && memory?.[i]?.byteLength === m.length) m.set(new Uint8Array(memory[i])); }); kept = [copy(0), copy(1)];
    fps = call('fps') || 60; rate = call('rate') || 44100; postMessage({ ready: true, discs: call('discs') });
  } catch (e) { stop(e); }
}
const stop = (e) => { core = null; postMessage({ trouble: typeof e?.message === 'string' && e.message ? e.message.slice(0, 90) : 'the console could not run it' }); };

// ---- what the game has saved. It is looked at every second, and told once it has stopped changing
const part = (i) => { const n = call('keptSize', i), p = n && call('kept', i); return p ? core.HEAPU8.subarray(p, p + n) : null; }, copy = (i) => part(i)?.slice() || null;
const same = (a, b) => { if (!a || !b) return a === b; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
function keep(now) { // now: the game is being paused, so don't wait
  if (!core) return; const m = part(0), changed = m && !same(m, kept[0]); if (changed) { kept = [copy(0), copy(1)]; moved++; } if (!moved || (changed && !now && moved < 5)) return; // some games never stop writing, so not longer than five seconds
  moved = 0; postMessage({ kept: kept.map((x) => x?.slice().buffer || null) });
}

// ---- its sound, at the headset's own rate
function hear() {
  const n = call('heard'); if (!n) return new Float32Array(0); const w = core.HEAP16.subarray(call('wave') >> 1, (call('wave') >> 1) + n * 2), step = rate / sound, out = [];
  for (; at < n; at += step) { const i = Math.floor(at), k = at - i; for (const s of [0, 1]) { const a = i ? w[i * 2 - 2 + s] : left[s], b = w[i * 2 + s]; out.push((a + (b - a) * k) / 32768); } } at -= n; left = [w[n * 2 - 2], w[n * 2 - 1]]; return new Float32Array(out);
}

function look() { // its picture
  const w = call('wide'), h = call('tall'), from = core.HEAPU8.subarray(call('pic'), call('pic') + w * h * 4), [W, H] = frame || [w, h], size = W * H * 4; let b = spare.pop(); if (b?.byteLength !== size) b = new ArrayBuffer(size); const to = new Uint8Array(b);
  if (!frame) to.set(from); else { new Uint32Array(b).fill(0xff140e0c); const x = (W - w) >> 1, y = (H - h) >> 1; for (let i = 0; i < h; i++) to.set(from.subarray(i * w * 4, (i + 1) * w * 4), ((y + i) * W + x) * 4); } return { pic: b, w: W, h: H };
}

function tick({ t, down, sticks = [0, 0, 0, 0], back }) {
  if (back) spare = [back]; if (!core) { postMessage({}); return; } if (!t0 || t - was > 250) { t0 = t; done = 0; since = t; made = 0; } was = t; // after a pause it carries on from there
  let due = Math.floor((t - t0) / 1000 * fps) - done; if (due > MOST) { done += due - MOST; due = MOST; } if (due < 1) { postMessage({}); return; }
  const from = performance.now(); try { call('pad', down, ...sticks.map((v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767))); for (let i = 0; i < due; i++) { if (shut && !--shut) call('shut'); call('run', i < due - 1 ? 1 : 0); } } catch (e) { stop(e); return; }
  done += due; made += due; spent += ((performance.now() - from) / due - spent) * .05; if (t - since > 2000) { speed = made / ((t - since) / 1000 * fps); since = t; made = 0; }
  const wave = hear(), p = call('fresh') ? look() : {}; postMessage({ ...p, wave, frames: due, spent, speed }, p.pic ? [p.pic, wave.buffer] : [wave.buffer]); if (t - looked > 1000) { looked = t; keep(); }
}

addEventListener('message', ({ data }) => { if (data.kind) insert(data); else if (data.keep) keep(true); else if (data.disc !== undefined) { if (core) { call('open', data.disc); shut = 90; } } else tick(data); }); // 90: a second and a half with the lid open, or the game doesn't see the change
