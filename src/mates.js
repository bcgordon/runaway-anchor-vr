import { memory, newCode, whole } from './link.js';

// Friends you have met before, so that the next time one of you only has to press the other's name (`ring` in src/meet.js). This browser keeps them, and nobody else has the list.
// It is ONE LIST FOR ALL THE PLACES ON LIFEINTHEMEADOW.COM: make a friend in any of them, and you can ring them in the others. So every place has this file, or friends.js, which does the same, and they have to agree on the name it is kept under and on what is in it.
// On their first visit the two agree on a long secret of their own, over their own connection, so it never passes through the service that introduces them. All it is good for is ringing the bell: whoever rings still has to be let in.
// key: that secret. side: which end of the line you are on, as two people can't have the same one. name: what they called themselves. at: when they were last here.
export const MOST = 12, KEY = 20, LINE = { salt: 'the runaway anchor friends', sides: ['one', 'two'], rounds: 1000, both: true }; // rounds: a secret this long can't be guessed, so it needs no slow lock like a short code. both: either end may ring. salt: each place has its own, so you ring a friend who is in the same one
const ours = memory('runaway-anchor-friends'), older = memory('meadows-friends'), fine = (m) => m && whole(String(m.key), KEY) && LINE.sides.includes(m.side) && typeof m.name === 'string' && Number.isFinite(m.at), same = (a, b) => !!a.name && a.name.toLowerCase() === b.name.toLowerCase(); // older: the list Micawber’s had of its own, until January 2, 2027. It is still read, and nothing is added to it
const read = (s) => { try { const all = JSON.parse(s.get() || '[]'); return (Array.isArray(all) ? all : []).filter(fine); } catch { return []; } }, write = (s, all) => s.set(all.length ? JSON.stringify(all.slice(0, MOST)) : '');
const before = () => { const all = read(ours); return read(older).filter((m) => !all.some((q) => q.key === m.key)); }; // those you have only met in Micawber’s, back then
export const mates = () => [...read(ours), ...before()].sort((a, b) => b.at - a.at).slice(0, MOST); // whoever was here last comes first
export const shown = () => { const all = read(ours), old = before(); return mates().filter((m) => !(old.some((q) => q.key === m.key) && all.some((q) => same(q, m)))); }; // the ones to put on a list. Somebody you had met in Micawber’s and elsewhere, back then, has two secrets with you, and is on it once. Either of them still rings here
export const mate = (key) => mates().find((m) => m.key === key);
export function keep({ key, side, name }) { const was = mate(key); write(ours, [{ key, side, name: name || was?.name || '', at: Date.now() }, ...read(ours).filter((m) => m.key !== key)]); } // one friend too many takes the place of the one who has been away longest
export function drop(key) { for (const s of [ours, older]) if (read(s).some((m) => m.key === key)) write(s, read(s).filter((m) => m.key !== key)); }
export function forget(key) { const m = mate(key), twins = m && read(ours).some((q) => q.key === key) ? before().filter((q) => same(q, m)) : []; for (const q of [{ key }, ...twins]) drop(q.key); } // and whoever is behind them, as above
export const fresh = () => newCode(KEY);

// Has this visitor been here before? The guest sends a print of each secret they have, and the host looks for its own among them. Mixed into each print is the lock of this one connection, so it is no use anywhere else, and it can be compared but not read.
// There are always as many prints, so nobody learns how many friends the other has.
const hex = (b) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, '0')).join('');
const lock = (pc) => [pc.localDescription, pc.remoteDescription].map((d) => d.sdp.match(/^a=fingerprint:(.+)$/m)[1].trim().toLowerCase()).sort().join('|');
export const print = async (pc, key) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${lock(pc)}|${key}`)));
export const prints = (pc) => { const all = mates().map((m) => m.key); while (all.length < MOST) all.push(fresh()); return Promise.all(all.map((k) => print(pc, k))); };
export async function among(pc, list) { const all = []; if (Array.isArray(list) && list.length <= MOST) for (const m of mates()) if (list.includes(await print(pc, m.key))) all.push(m); return all; } // usually one. More of them are the same person, met in different places before there was one list: then one is enough
export async function which(pc, mark) { for (const m of mates()) if (await print(pc, m.key) === mark) return m; return null; }
