import { memory, newCode, whole } from './link.js';

// Friends you have met before, so that the next time one of you only has to press the other's name (`ring` in src/meet.js). This browser keeps them, and nobody else has the list.
// On their first visit the two agree on a long secret of their own, over their own connection, so it never passes through the service that introduces them. All it is good for is ringing the bell: whoever rings still has to be let in.
// key: that secret. side: which end of the line you are on, as two people can't have the same one. name: what they called themselves. at: when they were last here.
export const MOST = 6, KEY = 20, LINE = { salt: 'the runaway anchor friends', sides: ['one', 'two'], rounds: 1000, both: true }; // rounds: a secret this long can't be guessed, so it needs no slow lock like a short code. both: either end may ring
const saved = memory('runaway-anchor-friends'), fine = (m) => m && whole(String(m.key), KEY) && LINE.sides.includes(m.side) && typeof m.name === 'string' && Number.isFinite(m.at);
export function mates() { try { const all = JSON.parse(saved.get() || '[]'); return (Array.isArray(all) ? all : []).filter(fine).slice(0, MOST); } catch { return []; } } // whoever was here last comes first
export const mate = (key) => mates().find((m) => m.key === key);
export function keep({ key, side, name }) { const was = mate(key); saved.set(JSON.stringify([{ key, side, name: name || was?.name || '', at: Date.now() }, ...mates().filter((m) => m.key !== key)].slice(0, MOST))); } // a seventh friend takes the place of the one who has been away longest
export function forget(key) { const left = mates().filter((m) => m.key !== key); saved.set(left.length ? JSON.stringify(left) : ''); }
export const fresh = () => newCode(KEY);

// Has this visitor been here before? The guest sends a print of each secret they have, and the host looks for one of their own among them. Mixed into each print is the lock of this one connection, so it is no use anywhere else, and it can be compared but not read.
// There are always as many prints, so nobody learns how many friends the other has.
const hex = (b) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, '0')).join('');
const lock = (pc) => [pc.localDescription, pc.remoteDescription].map((d) => d.sdp.match(/^a=fingerprint:(.+)$/m)[1].trim().toLowerCase()).sort().join('|');
export const print = async (pc, key) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${lock(pc)}|${key}`)));
export const prints = (pc) => { const all = mates().map((m) => m.key); while (all.length < MOST) all.push(fresh()); return Promise.all(all.map((k) => print(pc, k))); };
export async function among(pc, list) { if (!Array.isArray(list) || list.length > MOST) return null; for (const m of mates()) if (list.includes(await print(pc, m.key))) return m; return null; }
export async function which(pc, mark) { for (const m of mates()) if (await print(pc, m.key) === mark) return m; return null; }
