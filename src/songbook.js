// The songs on the player piano in the Music Room (src/pianola.js). They are picked on any music screen, one by one or a whole album, and kept in this browser only.
// For each song there is also its roll: which keys go down, and when. It is worked out once (src/ear.js), so the song never has to be listened to again.
const KEY = 'runaway-anchor-piano', ROLL = 'runaway-anchor-roll-', heard = new Set(), rolls = new Map();
export const HOLDS = 100; // how many songs there is room for: a few albums
const load = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter((m) => m?.ratingKey && m.title).slice(0, HOLDS) : []; } catch { return []; } };
export const songs = load(), onBook = (f) => heard.add(f), has = (m) => !!m && songs.some((s) => s.ratingKey === m.ratingKey);
const KEEP = ['ratingKey', 'type', 'title', 'originalTitle', 'grandparentTitle', 'parentTitle', 'parentRatingKey', 'parentThumb', 'parentYear', 'duration']; // what playing it and showing it take
function changed() { try { localStorage.setItem(KEY, JSON.stringify(songs)); } catch { /* private window: only for this visit */ } for (const f of heard) f(); }

const off = (list) => { for (const m of list) { const i = songs.findIndex((s) => s.ratingKey === m.ratingKey); if (i < 0) continue; songs.splice(i, 1); rolls.delete(m.ratingKey); try { localStorage.removeItem(ROLL + m.ratingKey); } catch { /* it was never kept */ } } };
// Puts songs on the piano, or takes them off again if they are all on it. what: a name for them, such as the album's. Says what happened, for the screen
export function put(list, what = list[0]?.title) {
  if (!list.length) return ''; if (list.every(has)) { off(list); changed(); return `${what} is off the piano.`; }
  const more = list.filter((m) => !has(m)), room = HOLDS - songs.length; if (room <= 0) return `The piano holds ${HOLDS} songs. Take some off first.`;
  for (const m of more.slice(0, room)) { const part = m.Media?.[0]?.Part?.[0]; songs.push({ ...Object.fromEntries(KEEP.filter((k) => m[k] != null).map((k) => [k, m[k]])), ...(part?.key && { Media: [{ Part: [{ key: part.key }] }] }) }); }
  changed(); return more.length > room ? `The piano holds ${HOLDS} songs, so it took the first ${room} of these.` : `${what} is on the piano in the Music Room.`;
}
export const albumOn = (key, many) => songs.filter((s) => String(s.parentRatingKey) === String(key)).length >= Math.min(many, HOLDS); // all of an album

export function roll(m) { // the keys for this song, if they have been worked out
  if (!rolls.has(m.ratingKey)) { let s = null; try { s = localStorage.getItem(ROLL + m.ratingKey); } catch { /* not kept here */ } if (!s) return null; rolls.set(m.ratingKey, Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); } return rolls.get(m.ratingKey);
}
export function keepRoll(m, bytes) { rolls.set(m.ratingKey, bytes); if (m.house || !has(m)) return; let s = ''; for (const b of bytes) s += String.fromCharCode(b); try { localStorage.setItem(ROLL + m.ratingKey, btoa(s)); } catch { /* full, or a private window: worked out again next time */ } }
