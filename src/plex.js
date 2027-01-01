// The visitor's own Plex: signing in, finding their server, and asking it for things.
// The sign-in stays in this browser on this device. Nothing here ever goes to a server of ours, because there isn't one.
const KEY = 'runaway-anchor-plex', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let kept = load(); const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* private window: it just won't be remembered */ } };
kept.id ||= crypto.randomUUID?.() || `anchor-${Date.now()}${Math.random().toString(36).slice(2)}`;

const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v != null)).toString();
const me = (platform = 'Chrome') => ({ 'X-Plex-Client-Identifier': kept.id, 'X-Plex-Product': 'The Runaway Anchor VR', 'X-Plex-Version': '1.0', 'X-Plex-Platform': platform, 'X-Plex-Device-Name': 'The Runaway Anchor VR' });
async function req(url, { method = 'GET', timeout = 15000 } = {}) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), timeout);
  try { const r = await fetch(url, { method, headers: { Accept: 'application/json' }, signal: stop.signal }); if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status }); const s = await r.text(); return s ? JSON.parse(s) : {}; } finally { clearTimeout(t); }
}

// status: out, asking, code (type `code` at plex.tv/link), finding, in. note: what went wrong, in words for the screen.
// server: the one on the screens. reach: that one, and any other this sign-in gets to, such as a friend's who shares theirs with you. Those are only used to watch or listen along with that friend (src/kin.js).
// music: the server that the music and the records come from. It is the same one, until another library is chosen on a music screen. lost: the name of the one that was chosen, if it didn't answer this time.
export const plex = { status: 'out', code: '', note: '', server: null, reach: [], music: null, lost: '' };
const heard = new Set(); export const onPlex = (f) => heard.add(f);
const set = (o) => { Object.assign(plex, o); for (const f of heard) f(); };
const tuned = new Set(); export const onLibrary = (f) => tuned.add(f); // another music library has been chosen
const why = (e) => (e.status === 401 ? 'Plex says the sign-in has run out. Sign in again.' : e.status ? `Plex answered with an error (${e.status}). Try again.` : 'Can’t reach Plex from here.');

let poll = 0;
export async function signIn() {
  clearInterval(poll); set({ status: 'asking', note: '' });
  try {
    const pin = await req(`https://plex.tv/api/v2/pins?${qs(me())}`, { method: 'POST' }), until = Date.now() + 14 * 60000; let checking = false; set({ status: 'code', code: pin.code });
    poll = setInterval(async () => {
      if (Date.now() > until) { clearInterval(poll); set({ status: 'out', note: 'That code ran out. Ask for a new one.' }); return; } if (checking) return; checking = true;
      try { const p = await req(`https://plex.tv/api/v2/pins/${pin.id}?${qs(me())}`); if (p.authToken && plex.status === 'code') { clearInterval(poll); kept.token = p.authToken; keep(); await connect(); } } catch { /* ask again in a moment */ } checking = false;
    }, 2500);
  } catch (e) { set({ status: 'out', note: why(e) }); }
}
export function cancel() { clearInterval(poll); set({ status: 'out', code: '', note: '' }); }
export function signOut() { clearInterval(poll); kept = { id: kept.id }; keep(); set({ status: 'out', code: '', note: '', server: null, reach: [], music: null, lost: '' }); }
export function wake() { if (kept.token && plex.status === 'out') connect(); } // signed in on an earlier visit

async function knock(r) { // home first, then the way in from outside, then Plex's own relay
  const token = r.accessToken || kept.token, ways = (r.connections || []).filter((c) => location.protocol !== 'https:' || c.protocol === 'https'), rank = (c) => (c.relay ? 2 : c.local ? 0 : 1);
  const up = (await Promise.allSettled(ways.map((c) => req(`${c.uri}/identity?${qs({ 'X-Plex-Token': token })}`, { timeout: 5000 }).then(() => c)))).filter((t) => t.status === 'fulfilled').map((t) => t.value).sort((a, b) => rank(a) - rank(b))[0];
  return up ? { name: r.name, owner: r.owned ? '' : r.sourceTitle || 'a friend', id: r.clientIdentifier || '', uri: up.uri, token, far: rank(up), home: !!r.publicAddressMatches || !rank(up) } : null; // owner: who shares it with you. home: you are in the house it is in
}
let everyone = Promise.resolve(); // all the servers have answered, or won't
async function connect() {
  set({ status: 'finding', note: '' });
  try {
    const all = (await req(`https://plex.tv/api/v2/resources?${qs({ includeHttps: 1, includeRelay: 1, ...me(), 'X-Plex-Token': kept.token })}`)).filter((r) => /server/.test(r.provides || '')).sort((a, b) => !!b.owned - !!a.owned);
    if (!all.length) throw Object.assign(new Error(), { say: 'This Plex account has no media server.' });
    const found = all.map(knock); // all of them at the same time, and the first in the list that answers is the one on the screens
    for (const f of found) { const server = await f; if (!server) continue; const i = all.findIndex((r) => r.clientIdentifier === kept.music?.server), music = i < 0 ? server : await found[i]; if (!kept.token) return; // signed out meanwhile
      everyone = Promise.all(found).then((s) => { if (plex.server === server) plex.reach = [server, ...s.filter((o) => o && o !== server)]; }); set({ status: 'in', server, reach: [...new Set([server, music || server])], music: music || server, lost: music ? '' : all[i].name }); return; }
    throw Object.assign(new Error(), { say: `Can’t reach ${all[0].name}. Check that it is running and that Remote Access is on.` });
  } catch (e) { if (e.status === 401) { kept = { id: kept.id }; keep(); } set({ status: 'out', note: e.say || why(e) }); }
}

const at = (path, o = {}, s = plex.server) => (s ? `${s.uri}${path}?${qs({ ...me(), 'X-Plex-Token': s.token, ...o })}` : 'data:,'); // nothing at all, for a server that isn't there today
// The server a song or a film is on. One that is a friend's too says so itself. What comes from another server than the one on your screens has that one's id in `host`, and not the server, which has the sign-in in it.
export const of = (m) => m?.server || (m?.host ? plex.reach.find((s) => s.id === m.host) || null : plex.server);
export const mark = (m, key = m.ratingKey) => (m.host && key ? `${m.host}/${key}` : key); // two servers may use the same number for different things, so this is what to tell songs and albums apart by
export async function get(path, o, s = plex.server) { if (!s) throw Object.assign(new Error('no server'), { say: 'That Plex server doesn’t answer just now.' }); try { return (await req(at(path, o, s))).MediaContainer || {}; } catch (e) { const own = s === plex.server; if (e.status === 401 && own) signOut(); throw Object.assign(e, { say: own ? why(e) : e.status === 401 ? `${s.name} isn’t shared with you any more.` : `${s.name} doesn’t answer just now. Try again.` }); } } // a no from somebody else's says nothing about your own sign-in
export async function one(server, key) { const m = (await req(at(`/library/metadata/${key}`, {}, server))).MediaContainer?.Metadata?.[0]; return m ? { ...m, server } : null; } // what a friend has put on, from the server you share. A no from there says nothing about your own sign-in
export const page = (path, o = {}, s) => async (start, size) => { const m = await get(path, { ...o, 'X-Plex-Container-Start': start, 'X-Plex-Container-Size': size }, s), items = m.Metadata || []; if (s && s !== plex.server) for (const i of items) i.host = s.id; return { items, total: m.totalSize ?? start + items.length }; };
export const art = (thumb, w, h, s) => (thumb.startsWith('data:') ? thumb : at('/photo/:/transcode', { width: w, height: h, minSize: 1, upscale: 1, url: thumb }, s)), hasArt = (thumb) => !!thumb && (thumb.startsWith('data:') || !!plex.server); // one a friend sent along is a picture already

// ---- music libraries: every one this sign-in gets to, on your own servers and on those that are shared with you
const shelves = new Map(); // by server, so that each is asked only once
const shelvesOf = (server) => { if (!shelves.has(server)) shelves.set(server, get('/library/sections', {}, server).then((r) => (r.Directory || []).filter((d) => d.type === 'artist').map((d) => ({ type: 'library', server, key: String(d.key), title: d.title })), (e) => { shelves.delete(server); throw e; })); return shelves.get(server); };
export async function libraries() { await everyone; return (await Promise.all(plex.reach.map((s) => shelvesOf(s).catch(() => [])))).flat(); }
export async function library() { const all = await shelvesOf(plex.music); return all.find((l) => plex.music.id === kept.music?.server && l.key === kept.music.key) || all[0] || null; } // the one that is on: what was chosen last, or else the first
export function choose(l) { kept.music = { server: l.server.id, key: l.key }; keep(); plex.music = l.server; plex.lost = ''; for (const f of tuned) f(l); }

const quiet = (path, o, s) => { if (s || plex.server) fetch(at(path, o, s)).catch(() => {}); };

// ---- songs: the file itself if this browser can play it, otherwise a converted one
export const songUrl = (m, convert) => (!convert && m.Media?.[0]?.Part?.[0]?.key && !(of(m)?.far === 2 && m.Media[0].bitrate > 700) ? at(m.Media[0].Part[0].key, {}, of(m)) : at('/music/:/transcode/universal/start.mp3', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'http', directPlay: 0, directStream: 0, musicBitrate: 320, session: `${kept.id}-${m.ratingKey}` }, of(m))); // Plex's relay is a narrow road, too narrow for the biggest files
// A smaller copy, just to listen to (src/pianola.js). It has a name of its own, so that asking for it doesn't stop the one that is playing.
export const copyUrl = (m) => at('/music/:/transcode/universal/start.mp3', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'http', directPlay: 0, directStream: 0, musicBitrate: 128, session: `${kept.id}-${m.ratingKey}-ear`, 'X-Plex-Client-Identifier': `${kept.id}-ear` }, of(m));
// A song to hand on to a friend (src/duet.js): the file, if it is an mp3 already and not a big one, or else a converted copy. It has a name of its own as well.
export const tapeUrl = (m) => { const f = m.Media?.[0]; return f?.Part?.[0]?.key && f.container === 'mp3' && f.bitrate <= 256 ? at(f.Part[0].key, {}, of(m)) : at('/music/:/transcode/universal/start.mp3', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'http', directPlay: 0, directStream: 0, musicBitrate: 192, session: `${kept.id}-${m.ratingKey}-tape`, 'X-Plex-Client-Identifier': `${kept.id}-tape` }, of(m)); };
// ---- films: the same choice, with Plex sending the converted kind in short pieces (HLS)
export function plain(m) { const f = m.Media?.[0], is = (v, a) => a.includes((v || '').toLowerCase()); return !!f?.Part?.[0]?.key && is(f.container, ['mp4', 'mov', 'm4v', 'mkv']) && is(f.videoCodec, ['h264', 'hevc']) && (!f.audioCodec || is(f.audioCodec, ['aac', 'mp3', 'opus', 'flac'])); }
const WIDE = [20000, 8000, 1500]; // how much of a film comes through in a second, in kilobits: at home, from outside, and by Plex's relay
export const fits = (m) => of(m).home || (m.Media?.[0]?.bitrate || 0) <= WIDE[of(m).far]; // whether the file itself does. A big one from somebody else's house would only stand still
export const fileUrl = (m) => at(m.Media[0].Part[0].key, {}, of(m));
export const piecesUrl = (m, session, more) => at('/video/:/transcode/universal/start.m3u8', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'hls', fastSeek: 1, directPlay: 0, directStream: 1, directStreamAudio: 1, videoQuality: 100, maxVideoBitrate: WIDE[of(m).far], videoResolution: of(m).far === 2 ? '1280x720' : '1920x1080', location: of(m).far ? 'wan' : 'lan', session, 'X-Plex-Session-Identifier': session,
  'X-Plex-Client-Profile-Extra': 'add-transcode-target(type=videoProfile&context=streaming&protocol=hls&container=mpegts&videoCodec=h264&audioCodec=aac&replace=true)', ...more }, of(m));
// Asks Plex first whether it can make those pieces, as its own players do, and gives their address, or says no with the error in `status`. Plex goes by what it knows about the kind of player, and may say no (400) to one that it has no use for. Then it is asked again as a plain one, which every Plex knows. What it can play is in the address either way.
let simple = false; export async function askPieces(m, session, make = piecesUrl) {
  let no = null; for (const s of [simple, !simple]) { const url = make(m, session, s ? { 'X-Plex-Client-Profile-Name': 'Generic' } : {}); try { const d = (await req(url.replace('/start.m3u8?', '/decision?'))).MediaContainer || {}; if (d.generalDecisionCode >= 2000) throw Object.assign(new Error(), { status: 400 }); simple = s; return url; } catch (e) { if (!e.status || e.status === 404) return url; no ||= e; if (e.status !== 400) break; } }
  throw no;
}
export const stopPieces = (session, m, more) => quiet('/video/:/transcode/universal/stop', { session, ...more }, of(m)), stayPieces = (session, m) => quiet('/video/:/transcode/universal/ping', { session }, of(m)); // stay: somebody is still watching, even while it is paused
// A smaller copy of a film, to pass on to a friend (src/matinee.js). Like the one for the piano it has a name of its own, so that it doesn't stop the one you are watching.
const friend = () => ({ 'X-Plex-Client-Identifier': `${kept.id}-friend` });
export const askShared = (m, session, rate = 4000) => askPieces(m, session, (m, s, more) => piecesUrl(m, s, { maxVideoBitrate: rate, videoResolution: '1280x720', ...friend(), ...more })), stopShared = (session) => stopPieces(session, null, friend());
// Keeps your place, so a film can be picked up again here, in myStereo or in Plex.
export const report = (m, state, time, length, session) => quiet('/:/timeline', { ratingKey: m.ratingKey, key: `/library/metadata/${m.ratingKey}`, state, time: Math.round(time * 1000), duration: Math.round((length || 0) * 1000) || m.duration, 'X-Plex-Session-Identifier': session });
export const seen = (m) => quiet('/:/scrobble', { key: m.ratingKey, identifier: 'com.plexapp.plugins.library' });
