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
export const plex = { status: 'out', code: '', note: '', server: null };
const heard = new Set(); export const onPlex = (f) => heard.add(f);
const set = (o) => { Object.assign(plex, o); for (const f of heard) f(); };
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
export function signOut() { clearInterval(poll); kept = { id: kept.id }; keep(); set({ status: 'out', code: '', note: '', server: null }); }
export function wake() { if (kept.token && plex.status === 'out') connect(); } // signed in on an earlier visit

async function connect() {
  set({ status: 'finding', note: '' });
  try {
    const all = (await req(`https://plex.tv/api/v2/resources?${qs({ includeHttps: 1, includeRelay: 1, ...me(), 'X-Plex-Token': kept.token })}`)).filter((r) => /server/.test(r.provides || '')).sort((a, b) => !!b.owned - !!a.owned);
    if (!all.length) throw Object.assign(new Error(), { say: 'This Plex account has no media server.' });
    for (const r of all) { // home first, then the way in from outside, then Plex's own relay
      const token = r.accessToken || kept.token, ways = (r.connections || []).filter((c) => location.protocol !== 'https:' || c.protocol === 'https'), rank = (c) => (c.relay ? 2 : c.local ? 0 : 1);
      const up = (await Promise.allSettled(ways.map((c) => req(`${c.uri}/identity?${qs({ 'X-Plex-Token': token })}`, { timeout: 5000 }).then(() => c)))).filter((t) => t.status === 'fulfilled').map((t) => t.value).sort((a, b) => rank(a) - rank(b))[0];
      if (up) { set({ status: 'in', server: { name: r.name, id: r.clientIdentifier || '', uri: up.uri, token, far: rank(up) } }); return; }
    }
    throw Object.assign(new Error(), { say: `Can’t reach ${all[0].name}. Check that it is running and that Remote Access is on.` });
  } catch (e) { if (e.status === 401) { kept = { id: kept.id }; keep(); } set({ status: 'out', note: e.say || why(e) }); }
}

const at = (path, o = {}, platform) => `${plex.server.uri}${path}?${qs({ ...me(platform), 'X-Plex-Token': plex.server.token, ...o })}`;
export async function get(path, o) { try { return (await req(at(path, o))).MediaContainer || {}; } catch (e) { if (e.status === 401) signOut(); throw Object.assign(e, { say: why(e) }); } }
export const page = (path, o = {}) => async (start, size) => { const m = await get(path, { ...o, 'X-Plex-Container-Start': start, 'X-Plex-Container-Size': size }), items = m.Metadata || []; return { items, total: m.totalSize ?? start + items.length }; };
export const art = (thumb, w, h) => (thumb.startsWith('data:') ? thumb : at('/photo/:/transcode', { width: w, height: h, minSize: 1, upscale: 1, url: thumb })), hasArt = (thumb) => !!thumb && (thumb.startsWith('data:') || !!plex.server); // one a friend sent along is a picture already
const quiet = (path, o) => { fetch(at(path, o)).catch(() => {}); };

// ---- songs: the file itself if this browser can play it, otherwise a converted one
export const songUrl = (m, convert) => (!convert && m.Media?.[0]?.Part?.[0]?.key ? at(m.Media[0].Part[0].key) : at('/music/:/transcode/universal/start.mp3', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'http', directPlay: 0, directStream: 0, musicBitrate: 320, session: `${kept.id}-${m.ratingKey}` }));
// A smaller copy, just to listen to (src/pianola.js). It has a name of its own, so that asking for it doesn't stop the one that is playing.
export const copyUrl = (m) => at('/music/:/transcode/universal/start.mp3', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'http', directPlay: 0, directStream: 0, musicBitrate: 128, session: `${kept.id}-${m.ratingKey}-ear`, 'X-Plex-Client-Identifier': `${kept.id}-ear` });
// A song to hand on to a friend (src/duet.js): the file, if it is an mp3 already and not a big one, or else a converted copy. It has a name of its own as well.
export const tapeUrl = (m) => { const f = m.Media?.[0]; return f?.Part?.[0]?.key && f.container === 'mp3' && f.bitrate <= 256 ? at(f.Part[0].key) : at('/music/:/transcode/universal/start.mp3', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'http', directPlay: 0, directStream: 0, musicBitrate: 192, session: `${kept.id}-${m.ratingKey}-tape`, 'X-Plex-Client-Identifier': `${kept.id}-tape` }); };
// ---- films: the same choice, with Plex sending the converted kind in short pieces (HLS)
export function plain(m) { const f = m.Media?.[0], is = (v, a) => a.includes((v || '').toLowerCase()); return !!f?.Part?.[0]?.key && is(f.container, ['mp4', 'mov', 'm4v', 'mkv']) && is(f.videoCodec, ['h264', 'hevc']) && (!f.audioCodec || is(f.audioCodec, ['aac', 'mp3', 'opus', 'flac'])); }
export const fileUrl = (m) => at(m.Media[0].Part[0].key);
export const piecesUrl = (m, session, more) => at('/video/:/transcode/universal/start.m3u8', { path: `/library/metadata/${m.ratingKey}`, mediaIndex: 0, partIndex: 0, protocol: 'hls', fastSeek: 1, directPlay: 0, directStream: 1, directStreamAudio: 1, videoQuality: 100, maxVideoBitrate: [20000, 8000, 1500][plex.server.far], videoResolution: plex.server.far === 2 ? '1280x720' : '1920x1080', location: plex.server.far ? 'wan' : 'lan', session, 'X-Plex-Session-Identifier': session,
  'X-Plex-Client-Profile-Extra': 'add-transcode-target(type=videoProfile&context=streaming&protocol=hls&container=mpegts&videoCodec=h264&audioCodec=aac&replace=true)', ...more });
export const stopPieces = (session, more) => quiet('/video/:/transcode/universal/stop', { session, ...more });
// A smaller copy of a film, to pass on to a friend (src/matinee.js). Like the one for the piano it has a name of its own, so that it doesn't stop the one you are watching.
const friend = () => ({ 'X-Plex-Client-Identifier': `${kept.id}-friend` });
export const sharedUrl = (m, session) => piecesUrl(m, session, { maxVideoBitrate: 4000, videoResolution: '1280x720', ...friend() }), stopShared = (session) => stopPieces(session, friend());
// Keeps your place, so a film can be picked up again here, in myStereo or in Plex.
export const report = (m, state, time, length, session) => quiet('/:/timeline', { ratingKey: m.ratingKey, key: `/library/metadata/${m.ratingKey}`, state, time: Math.round(time * 1000), duration: Math.round((length || 0) * 1000) || m.duration, 'X-Plex-Session-Identifier': session });
export const seen = (m) => quiet('/:/scrobble', { key: m.ratingKey, identifier: 'com.plexapp.plugins.library' });
