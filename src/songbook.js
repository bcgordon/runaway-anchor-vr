// The songs on the player piano in the Music Room (src/pianola.js). They are picked on any music screen, one by one or a whole album, and kept in this browser only.
// For each song there is also its roll: which keys go down, and when. It is worked out once (src/ear.js), so the song never has to be listened to again.
import { mark } from './plex.js';
const KEY = 'runaway-anchor-piano', ROLL = 'runaway-anchor-roll-', heard = new Set(), rolls = new Map();
export const HOLDS = 100; // how many songs there is room for: a few albums
const load = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter((m) => m?.ratingKey && m.title).slice(0, HOLDS) : []; } catch { return []; } };
export const songs = load(), onBook = (f) => heard.add(f), has = (m) => !!m && songs.some((s) => mark(s) === mark(m));
const KEEP = ['ratingKey', 'host', 'type', 'title', 'originalTitle', 'grandparentTitle', 'parentTitle', 'parentRatingKey', 'parentThumb', 'parentYear', 'duration']; // what playing it and showing it take
function changed() { try { localStorage.setItem(KEY, JSON.stringify(songs)); } catch { /* private window: only for this visit */ } for (const f of heard) f(); }

const off = (list) => { for (const m of list) { const i = songs.findIndex((s) => mark(s) === mark(m)); if (i < 0) continue; songs.splice(i, 1); rolls.delete(mark(m)); try { localStorage.removeItem(ROLL + mark(m)); } catch { /* it was never kept */ } } };
// Puts songs on the piano, or takes them off again if they are all on it. what: a name for them, such as the album's. Says what happened, for the screen
export function put(list, what = list[0]?.title) {
  if (!list.length) return ''; if (list.every(has)) { off(list); changed(); return `${what} is off the piano.`; }
  const more = list.filter((m) => !has(m)), room = HOLDS - songs.length; if (room <= 0) return `The piano holds ${HOLDS} songs. Take some off first.`;
  for (const m of more.slice(0, room)) { const part = m.Media?.[0]?.Part?.[0]; songs.push({ ...Object.fromEntries(KEEP.filter((k) => m[k] != null).map((k) => [k, m[k]])), ...(part?.key && { Media: [{ Part: [{ key: part.key }] }] }) }); }
  changed(); return more.length > room ? `The piano holds ${HOLDS} songs, so it took the first ${room} of these.` : `${what} is on the piano in the Music Room.`;
}
export const albumOn = (key, many) => songs.filter((s) => String(mark(s, s.parentRatingKey)) === String(key)).length >= Math.min(many, HOLDS); // all of an album

export function roll(m) { // the keys for this song, if they have been worked out
  if (!rolls.has(mark(m))) { let s = null; try { s = localStorage.getItem(ROLL + mark(m)); } catch { /* not kept here */ } if (!s) return null; rolls.set(mark(m), Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); } return rolls.get(mark(m));
}
export function keepRoll(m, bytes) { rolls.set(mark(m), bytes); if (m.house || !has(m)) return; let s = ''; for (const b of bytes) s += String.fromCharCode(b); try { localStorage.setItem(ROLL + mark(m), btoa(s)); } catch { /* full, or a private window: worked out again next time */ } }
