import { cartridge } from './console.js';

// The visitor's own games: which console each file is for, and the shelf they are kept on, in this browser only. Nothing here is ever sent anywhere,
// and no game comes with the app but our own house cartridge. Never add one to this code.
export const KINDS = { nes: 'NES', super: 'Super NES', gameboy: 'Game Boy', station: 'PS1' };
const end = (name) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() || '', bare = (name) => name.replace(/\.[a-z0-9]{1,4}$/i, ''), read = async (blob, from, n) => new Uint8Array(await blob.slice(from, from + n).arrayBuffer());
export const tidy = (name) => bare(name).replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/_/g, ' ').trim() || bare(name); // without (USA), [!] and (Disc 1)
const text = (b) => String.fromCharCode(...b), SYNC = [0, ...Array(10).fill(255), 0], starts = (b, want) => want.every((v, i) => b[i] === v);

// Which console a file is for, told by what is in it, since names are often wrong. Nothing if it is no game we know
export async function kindOf({ name, blob }) {
  const e = end(name), b = await read(blob, 0, 0x150); if (text(b.slice(0, 4)) === 'NES\x1a') return 'nes'; if (starts(b.slice(0x104), [0xce, 0xed, 0x66, 0x66])) return 'gameboy';
  if (text(b.slice(0, 8)) === 'MComprHD' || text(b.slice(0, 4)) === '\0PBP' || starts(b, SYNC) || text(await read(blob, 0x8001, 5)) === 'CD001') return 'station';
  const extra = blob.size % 1024 === 512 ? 512 : 0; for (const at of [0x7fc0, 0xffc0, 0x40ffc0]) { const h = await read(blob, at + extra, 64), w = (i) => h[i] | h[i + 1] << 8; if (h.length === 64 && w(0x1c) + w(0x1e) === 0xffff && w(0x3c) >= 0x8000) return 'super'; }
  if (['sfc', 'smc', 'swc', 'fig'].includes(e) && blob.size >= 32768) return 'super'; return null;
}

// What is in a .zip. A blob in, blobs out: it is unpacked by the browser itself
async function unzip(blob) {
  const tail = await read(blob, Math.max(0, blob.size - 66000), 66000), v = new DataView(tail.buffer); let i = tail.length - 22; while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) return [];
  const list = await read(blob, v.getUint32(i + 16, true), v.getUint32(i + 12, true)), d = new DataView(list.buffer), out = []; let p = 0;
  for (let n = v.getUint16(i + 10, true); n--;) {
    const [way, size, nameLong, extra, note, at] = [d.getUint16(p + 10, true), d.getUint32(p + 20, true), d.getUint16(p + 28, true), d.getUint16(p + 30, true), d.getUint16(p + 32, true), d.getUint32(p + 42, true)], name = new TextDecoder().decode(list.subarray(p + 46, p + 46 + nameLong)); p += 46 + nameLong + extra + note;
    if (name.endsWith('/') || /(^|\/)(\.|__MACOSX)/.test(name)) continue; const h = new DataView((await read(blob, at, 30)).buffer), from = at + 30 + h.getUint16(26, true) + h.getUint16(28, true), part = blob.slice(from, from + size);
    if (way === 0 || way === 8) out.push({ name: name.split('/').pop(), blob: way ? await new Response(part.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : part });
  }
  return out;
}

// Makes games of the files somebody picked. A disc is often several files, a .cue that lists its .bin files, and a long game several discs.
export async function sort(picked) {
  const files = [], games = [], wrong = []; for (const f of picked) { if (end(f.name) === 'zip') files.push(...await unzip(f).catch(() => [])); else files.push({ name: f.name, blob: f }); }
  const used = new Set(), discs = [], find = (n) => files.find((f) => f.name.toLowerCase() === n.toLowerCase());
  for (const f of files.filter((x) => end(x.name) === 'cue')) {
    used.add(f); const lines = await f.blob.text(), wants = [...lines.matchAll(/FILE\s+(?:"([^"]+)"|(\S+))/gi)].map((m) => m[1] || m[2]), bins = files.filter((x) => ['bin', 'img', 'iso'].includes(end(x.name)) && !used.has(x)), parts = [];
    for (const w of wants) { const hit = find(w.split(/[\\/]/).pop()) || (wants.length === 1 && (bins.length === 1 ? bins[0] : bins.find((x) => bare(x.name).toLowerCase() === bare(f.name).toLowerCase()))); if (hit) { used.add(hit); parts.push([w, hit]); } }
    if (!wants.length || parts.length < wants.length) { wrong.push(`${f.name} needs its .bin ${wants.length > 1 ? 'files' : 'file'} too. Pick them together.`); continue; }
    let cue = lines; for (const [w, hit] of parts) cue = cue.replace(w, hit.name); discs.push({ name: f.name, start: f.name, files: [{ name: f.name, blob: new Blob([cue]) }, ...parts.map(([, hit]) => hit)] });
  }
  for (const f of files) {
    if (used.has(f) || ['m3u', 'txt', 'nfo', 'jpg', 'png', 'sbi'].includes(end(f.name))) continue; const kind = await kindOf(f);
    if (kind === 'station') discs.push({ name: f.name, start: f.name, files: [f] }); else if (kind) { const start = `game.${{ nes: 'nes', super: 'sfc', gameboy: 'gb' }[kind]}`; games.push({ name: bare(f.name), kind, start, files: [{ name: start, blob: f.blob }] }); } // a plain name, because some consoles go by the ending and not by what is in the file
    else if (f.blob.size === 524288 && text(await read(f.blob, 0, 524288 / 8)).includes('Sony Computer')) wrong.push(`${f.name} is a system file, not a game. This TV doesn’t need one.`); else wrong.push(`${f.name} isn’t a game this TV can play.`);
  }
  const sets = new Map(); for (const d of discs) { const k = bare(d.name).replace(/\s*[([]\s*(?:disc|disk|cd)\s*\d+[^)\]]*[)\]]/i, '').trim(); sets.set(k, [...sets.get(k) || [], d]); }
  for (const [name, set] of sets) { set.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })); const all = set.flatMap((d) => d.files); games.push(set.length === 1 ? { name, kind: 'station', start: set[0].start, files: all } : { name, kind: 'station', start: 'discs.m3u', files: [{ name: 'discs.m3u', blob: new Blob([set.map((d) => d.start).join('\n')]) }, ...all] }); }
  return { games, wrong };
}

// ---- the shelf. `list` is what stands on it; a game's own files, and what it saved, are fetched when it is played. The one game that the older page
// kept (cartridge, in console.js) stands on it too.
const { get, put, drop } = cartridge.store, OLD = 'mine', loose = new Map(); // loose: games the browser had no room for. They play until you leave
export const shelf = {
  async list() { const [l, old] = await Promise.all([get('list'), cartridge.get()]); return [...old ? [{ id: OLD, name: old.name, kind: 'nes' }] : [], ...l || [], ...[...loose.values()].map(({ files, ...g }) => g)].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })); },
  async add({ name, kind, start, files }) { // true if it will be there next time
    const id = `${kind}:${name}`, size = files.reduce((n, f) => n + f.blob.size, 0), g = { id, name, kind, start, size }; loose.delete(id);
    try { await put(`game:${id}`, files); await put('list', [...(await get('list') || []).filter((x) => x.id !== id), g]); return true; } catch (e) { console.warn(e); await drop(`game:${id}`).catch(() => {}); loose.set(id, { ...g, files }); return false; }
  },
  async files(g) { if (g.id === OLD) { const o = await cartridge.get(); return [{ name: 'mine.nes', blob: new Blob([o.bytes]) }]; } return loose.get(g.id)?.files || get(`game:${g.id}`); },
  memory: (g) => get(`kept:${g.id}`), keep: (g, memory) => put(`kept:${g.id}`, memory),
  async remove(g) { await drop(`kept:${g.id}`); if (g.id === OLD) return cartridge.forget(); if (loose.delete(g.id)) return undefined; await put('list', (await get('list') || []).filter((x) => x.id !== g.id)); return drop(`game:${g.id}`); },
};
