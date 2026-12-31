import { known } from './looks.js'; import { link, newCode, tidy, whole, memory, gathered, ICE } from './link.js'; import { LINE, KEY, mates, mate, keep, forget, fresh, print, prints, among, which } from './mates.js';

// Having a friend over. One of you makes an invitation: a code, made fresh each time and never kept. The other knocks with it, and gets in only if you say so.
// Friends who have been here before need no code (src/mates.js). One rings, the other hears the bell wherever they are, and it goes on from there in just the same way: whoever is rung is the host, and has to say yes.
// Voices and movements then go straight between the two of you (WebRTC, always encrypted). src/link.js makes the introduction. Nothing is recorded, and nothing is contacted until one of you asks, or there is a friend who could ring.
export const LONG = 10, PAIR = { salt: 'the runaway anchor lobby', sides: ['host', 'guest'] }, clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
const myName = memory('runaway-anchor-name'), CALL = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const CAN = ['music', 'film', 'thing', 'song', 'game', 'camp', 'mates', 'desk'], SHARED = new Set(['camp', 'room', 'ride', 'tune', 'turn', 'sleeve', 'roll', 'film', 'cue', 'piece', 'drop', 'thing', 'song', 'plex', 'game', 'ajar', 'desk']), VOICE = 40000, MUSIC = 160000, SIGHT = 2500000; // CAN: what this copy of the page knows how to share, for a friend who has an older one. The last three in bits a second
const stereo = ({ type, sdp }) => ({ type, sdp: sdp.replace(/(a=fmtp:\d+ .*useinbandfec=1)/g, `$1;stereo=1;sprop-stereo=1;maxaveragebitrate=${MUSIC}`) }); // a call is in mono unless you ask

// status: idle, open (an invitation is out), rung (a friend is at the bell, with no invitation out), knocking (as a guest), joining, here, lost (it keeps trying)
// changed: something to show. arrived, left: the friend, and their voice. met: the two of you have just met, which coming back after losing touch, or after a refresh, is not. pose: called for where you are.
export function meet({ told, changed, ring, arrived, met, line: heardLine, sight, left, pose, look, own, dressed, inHeadset }) {
  const me = (() => { const make = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join(''); try { const k = 'runaway-anchor-guest', s = sessionStorage.getItem(k) || make(); sessionStorage.setItem(k, s); return s; } catch { return make(); } })(); // the same after a refresh, so you are still you
  // conn: the friend's connection, or as a guest your own. callers: as a host, everyone who has reached you, let in or not. since: when this status began
  // news: they have only now been let in. before: who was let in last on this invitation
  // via: as a guest, the friend you are ringing. welcome: the friend who may come straight in, as you were ringing each other at the same moment. bells: a line to every friend, who may ring at any time
  let via = null, welcome = '', listening = false; const bells = new Map();
  let role = '', status = 'idle', code = '', line = null, conn = null, talk = 0, tries = 0, friend = null, knock = null, note = '', muted = false, mic = null, micNote = '', since = 0, last = null, clock = 0, music = null, picture = null, news = false, before = ''; const no = new Set(), callers = new Map();
  const M = {
    get role() { return role; }, get look() { return own() || (role === 'guest' ? look('guest', me) : look('host')); }, get status() { return status === 'rung' && !knock ? 'idle' : status; }, get code() { return code; }, get friend() { return friend; }, get knock() { return knock; }, get note() { return note; }, get micNote() { return micNote; }, get muted() { return muted; }, get mic() { return !!mic; }, get last() { return last; }, get name() { return myName.get(); }, get quietFor() { return last ? performance.now() - last.at : 1e9; },
    relook() { if (status === 'here') say(conn, { type: 'look', look: M.look }); }, // you chose another look while they are with you
    send(m) { if (status === 'here') say(conn, m); }, // something about the room you share
    knows: (what) => !!conn?.can?.includes(what), get shares() { return !!conn?.music; }, get pc() { return conn?.pc; }, get film() { return conn?.film || null; }, sound(t) { music = t; conn?.music?.sender.replaceTrack(t).catch(() => {}); }, // the music you have on, for them to hear. shares: whether their copy of the page knows how. film: a channel of its own, for the pieces of one
    show(t) { picture = t; conn?.sight?.sender.replaceTrack(t).catch(() => {}); }, get game() { return conn?.game || null; }, // the picture of a game you are playing, and a channel for its sound (src/onlooker.js)
    rename(s) { myName.set(clean(s)); },
    get mates() { return mates(); }, get ringing() { return via; }, attend() { listening = true; answerable(); }, // attend: from now on friends can ring
    async ring(key) { const m = mate(key); if (!free() || !m) return false; begin('guest'); via = m; note = `Ringing ${m.name || 'your friend'}…`; set('knocking'); listen(); talk = setInterval(beat, 3000); beat(); await M.askAgain(); return true; },
    forget(key) { forget(key); answerable(); changed(); },
    async invite() { if (!free()) return; begin('host'); code = newCode(LONG); note = ''; set('open'); listen(); talk = setInterval(beat, 3000); await M.askAgain(); },
    async join(c) { c = tidy(c, LONG); if (!whole(c, LONG) || !free()) return false; begin('guest'); code = c; note = 'Knocking…'; set('knocking'); listen(); talk = setInterval(beat, 3000); await M.askAgain(); return true; },
    letIn() { if (!knock) return; if (!mic) M.askAgain(); const c = knock; news = c.id !== before; before = c.id; friend = { id: c.id, name: c.name, look: c.look }; knock = null; call(c); for (const o of callers.values()) if (o !== c && o.id) refuse(o, 'full'); },
    turnAway() { if (!knock) return; const c = knock; no.add(c.id); knock = null; refuse(c, 'no'); next(); if (!alone('')) changed(); },
    mute() { muted = !muted; changed(); },
    leave(why = '') { bye(); end(why); },
    async askAgain() { await askMic(); if (role) changed(); }, // about the microphone
    // every frame: here is whether your voice should be heard, which is only while you are in the same place
    tick(dt, here) { const t = mic?.getAudioTracks()[0]; if (t) t.enabled = here && !muted; clock += dt; if (clock < .05 || status !== 'here' || conn?.moves.readyState !== 'open') return; clock = 0; if (conn.moves.bufferedAmount < 4000) conn.moves.send(JSON.stringify({ ...pose(), m: muted || !mic ? 1 : 0 })); },
  };
  const set = (s) => { status = s; changed(); }, begin = (r) => { role = r; via = null; welcome = ''; muted = false; friend = knock = null; no.clear(); news = false; before = ''; tries = 0; since = performance.now(); };
  const alone = (why) => { if (status !== 'rung' || knock || friend || [...callers.values()].some((c) => why === undefined || c.proven)) return false; end(why || ''); return true; }; // whoever was at the bell has gone, and you had no invitation out. why: only given once somebody has knocked, and then an earlier try of theirs that came to nothing doesn't count
  const free = () => { if (status === 'rung' && !knock && !friend) end(''); return !role; };
  // The bells. There is a line for each friend, open for as long as the page is
  function answerable() {
    const all = listening && window.RTCPeerConnection ? mates() : []; for (const [k, b] of bells) if (!all.some((m) => m.key === k) && via?.key !== k) { b.close(); bells.delete(k); }
    for (const m of all) if (!bells.has(m.key)) bells.set(m.key, link(m.key, m.side, { pair: LINE, heard: (d) => rung(m, d), state(s) { if (via?.key !== m.key || status !== 'knocking' || conn?.answered) return; if (s === 'on') beat(); const t = { off: 'Can’t reach the service that introduces the two of you. Trying again…', away: `${m.name || 'Your friend'} isn’t in the app right now. This keeps ringing until they are.` }[s]; if (t && note !== t) { note = t; changed(); } } }));
  }
  const bell = (key) => { const b = bells.get(key); return b && { send: b.send, prove: b.prove, close() {} }; }; // a visit that ends doesn't take the bell with it
  function rung(m, d) {
    if (d.sdp.type === 'answer') { if (via?.key === m.key) introduced(d); return; } let both = false;
    if (role === 'guest') { if (via?.key !== m.key || conn?.proven || m.side !== LINE.sides[0]) return; end(''); both = true; } // each was ringing the other. One of the two has to open the door
    if (!role) { begin('host'); note = ''; set('rung'); talk = setInterval(beat, 3000); if (both) welcome = m.key; } introduced(d, bell(m.key), m);
  }

  async function askMic() {
    if (mic?.active) return; micNote = ''; const asked = await navigator.permissions?.query({ name: 'microphone' }).then((p) => p.state, () => 'prompt') ?? 'prompt';
    if (inHeadset() && asked !== 'granted') { micNote = 'To be heard, step out of VR once and turn on your microphone on the page.'; return; } // the browser's question can't be answered from in here
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: CALL }); if (!role) { s.getTracks().forEach((t) => t.stop()); return; } mic = s; const [t] = s.getAudioTracks(); t.enabled = false; t.addEventListener('ended', () => { mic = null; micNote = 'Your microphone went off.'; changed(); }); conn?.pc.getTransceivers()[0]?.sender.replaceTrack(t).catch(() => {}); } catch { micNote = 'Your microphone is off, so you can listen but not talk.'; }
  }
  function listen() { // join the line where introductions are made
    if (via) { line = bell(via.key); return; }
    line?.close(); const mine = line = link(code, role, { pair: PAIR, heard: (m) => { if (line === mine) introduced(m); }, state(s) { if (line !== mine) return; if (s === 'off') { if (status === 'open' || status === 'knocking') note = 'Can’t reach the service that introduces the two of you. Trying again…'; } else if (s === 'on' && note.startsWith('Can’t reach')) note = ''; if (s === 'taken') { end('This invitation is already open in another window.'); return; } if (s === 'on') beat(); changed(); } });
  }
  // Every few seconds. A guest who isn't connected yet asks again, and after ten seconds of silence starts over: someone else may have tried the same invitation and taken this guest's place on the line.
  // A host lets go of callers who never proved they have the code, and of a friend who has been lost for a while.
  function beat() {
    const now = performance.now();
    if (role === 'host') { for (const c of [...callers.values()]) if (!c.proven && now - c.at > 30000) lose(c); if (status === 'lost' && now - since > 90000) gone(`${called()} left.`); else alone(); return; }
    if (role !== 'guest' || conn?.proven) return;
    if (!conn) reach(); else if (conn.answered) { if (now - conn.at > 30000) lose(conn); } else if (now - conn.at > 10000) { drop(conn); conn = null; listen(); if (via) reach(); } else if (conn.hello) line?.send(conn.hello, conn.cid);
    if (status === 'knocking' && now - since > (via && conn?.answered ? 4000 : 15000) && !note.startsWith('Can’t reach')) { const t = conn?.answered ? 'Found them. Connecting the two of you…' : via ? (note.includes('isn’t in the app') ? note : 'No answer yet. They may have somebody over. This keeps ringing.') : 'No answer yet. Check the code, and that the invitation is still open.'; if (note !== t) { note = t; changed(); } }
  }
  const place = (a) => (Array.isArray(a) && a.length >= 7 && a.length <= 8 && a.every((n) => Number.isFinite(n) && Math.abs(n) < 5000) ? a : null); // what comes from someone else's computer is checked before it is used
  const called = (mid) => friend?.name || `${mid ? 'y' : 'Y'}our ${role === 'guest' ? 'friend' : 'guest'}`;
  const say = (c, m) => { try { if (c?.proven && c.words.readyState === 'open') c.words.send(JSON.stringify(m)); } catch { /* it is closing anyway */ } };
  const drop = (c, soon = 0) => { c.dead = true; callers.delete(c.cid); if (soon) setTimeout(() => c.pc.close(), soon); else c.pc.close(); }; // soon: long enough for a last word to get out
  const refuse = (c, type) => { say(c, { type }); drop(c, 400); };
  function hang(soon) { const old = conn; conn = null; last = null; if (old) { drop(old, soon); left(); } }
  function next() { knock = friend ? null : [...callers.values()].find((c) => c.id) || null; if (knock) ring(knock); } // whoever has waited longest at the door
  function gone(why) { hang(); friend = null; note = why; if (role === 'host' && code) { set('open'); next(); changed(); } else end(why); } // a host's invitation stays good for coming back
  function end(why) { clearInterval(talk); hang(400); for (const c of [...callers.values()]) drop(c, 400); line?.close(); line = null; mic?.getTracks().forEach((t) => t.stop()); mic = null; micNote = ''; role = ''; code = ''; friend = knock = null; via = null; welcome = ''; note = why; set('idle'); answerable(); }
  function bye() { say(conn, { type: 'bye' }); for (const c of callers.values()) if (c !== conn) say(c, { type: 'bye' }); }
  addEventListener('pagehide', bye);

  // A connection, the same at both ends. It opens with nothing but words on it: no voice and no movements until the host has said yes.
  // Nothing is said, and nothing heard is acted on, until both ends have proved to each other that they have the code (prove, in src/link.js).
  function open(cid, by = line, from = null) { // by: the line they came in on. from: the friend whose line that is
    const pc = new RTCPeerConnection({ ...ICE, bundlePolicy: 'max-bundle' }), c = { cid, pc, by, from, at: performance.now(), proven: false, answered: false, words: pc.createDataChannel('words', { negotiated: true, id: 0 }), moves: pc.createDataChannel('moves', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }) }, early = [];
    const take = (d) => { let m; try { m = JSON.parse(d); } catch { return; } if (!c.dead && m && typeof m === 'object') heard(c, m).catch((e) => { console.warn(e); lose(c); }); };
    c.words.addEventListener('message', (e) => { if (c.proven) take(e.data); else if (early.length < 8) early.push(e.data); }); c.words.addEventListener('close', () => lose(c));
    c.words.addEventListener('open', () => { c.met = true; (role === 'guest' ? line : c.by)?.prove(pc, c.words).then(() => { if (c.dead) return; c.proven = true; if (role === 'guest') { line?.close(); say(c, { type: 'knock', id: me, name: M.name, look: own(), can: CAN }); } early.splice(0).forEach(take); }, () => lose(c)); });
    c.moves.onmessage = (e) => { if (c !== conn || status !== 'here') return; try { const m = JSON.parse(e.data), h = place(m.h); if (h) last = { p: String(m.p), h, r: place(m.r), l: place(m.l), f: Number.isFinite(m.f) ? m.f : 0, b: Number.isFinite(m.b) ? m.b : null, c: Array.isArray(m.c) && m.c.length === 3 && m.c.every((v) => Number.isFinite(v) && Math.abs(v) < 500) ? m.c : null, m: !!m.m, at: performance.now() }; } catch { /* a broken one is no loss: another comes in a moment */ } };
    pc.ontrack = (e) => { if (c !== conn) return; if (e.transceiver === pc.getTransceivers()[0]) arrived(friend, e.track, e.receiver); else if (e.track.kind === 'video') sight(e.track, e.receiver); else heardLine(e.track, e.receiver); }; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') lose(c); };
    return c;
  }
  function lose(c) { // it broke, or never worked
    if (c.dead) return; if (c !== conn) { drop(c); if (c === knock) { next(); if (!alone(`${knocker(c)} rang, but has gone again.`)) changed(); } else if (!c.met && status === 'open' && !knock) { note = 'Somebody tried to come, but the two of you can’t reach each other from here. Some internet connections block it.'; changed(); } return; }
    hang(); since = performance.now(); if (!c.met) tries++; note = tries > (friend ? 1 : 0) ? 'The two of you can’t reach each other from here. Some internet connections block it.' : `Lost ${called(true)}. Trying again…`; set('lost'); if (role === 'guest') listen();
  }
  async function reach() { // the guest's side: ask to be connected. The answer comes back through introduced
    const c = conn = open(Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join(''));
    try { await c.pc.setLocalDescription(); await gathered(c.pc); if (c.dead) return; c.hello = c.pc.localDescription; line?.send(c.hello, c.cid); } catch (e) { console.warn(e); lose(c); }
  }
  async function introduced({ sdp, connectionId: cid }, by = line, from = null) {
    if (role === 'guest') { const c = conn; if (sdp?.type !== 'answer' || c?.cid !== cid || c.answered) return; c.answered = true; try { await c.pc.setRemoteDescription(sdp); } catch { lose(c); } return; }
    if (role !== 'host' || sdp?.type !== 'offer' || typeof cid !== 'string') return; const had = callers.get(cid); if (had) { if (had.hello) had.by?.send(had.hello, cid); return; } if (callers.size > 5) return; // asked twice, so the answer got lost
    const c = open(cid, by, from); callers.set(cid, c); try { await c.pc.setRemoteDescription(sdp); await c.pc.setLocalDescription(); await gathered(c.pc); if (c.dead) return; c.hello = c.pc.localDescription; by?.send(c.hello, cid); } catch { lose(c); }
  }
  async function call(c) { // the host has said yes: now the voices, and then the movements
    if (conn && conn !== c) hang(); conn = c; set('joining'); c.pc.addTransceiver(mic?.getAudioTracks()[0] || 'audio', { direction: 'sendrecv' }); if (c.can.includes('music')) c.music = c.pc.addTransceiver('audio', { direction: 'sendrecv' }); if (c.can.includes('game')) c.sight = c.pc.addTransceiver('video', { direction: 'sendrecv' }); await c.pc.setLocalDescription(stereo(await c.pc.createOffer())); say(c, { type: 'offer', sdp: c.pc.localDescription.sdp, name: M.name, look: M.look, can: CAN });
  }
  const here = () => { tries = 0; note = ''; if (conn.can.includes('film')) conn.film ||= conn.pc.createDataChannel('film', { negotiated: true, id: 2 }); if (conn.can.includes('game')) conn.game ||= conn.pc.createDataChannel('game', { negotiated: true, id: 3, maxPacketLifeTime: 400 }); const [v, s] = conn.pc.getTransceivers(); most(v, VOICE); if (s) { most(s, MUSIC); if (music) s.sender.replaceTrack(music).catch(() => {}); } if (conn.sight) { most(conn.sight, SIGHT); if (picture) conn.sight.sender.replaceTrack(picture).catch(() => {}); } set('here'); if (role === 'guest' && conn.can.includes('mates')) { const c = conn; prints(c.pc).then((marks) => say(c, { type: 'mate', marks })).catch(() => {}); } if (news) { news = false; met(); } }, most = (t, maxBitrate) => { try { const p = t.sender.getParameters(); p.encodings.forEach((e) => { e.maxBitrate = maxBitrate; }); if (maxBitrate === SIGHT) p.degradationPreference = 'maintain-resolution'; t.sender.setParameters(p).catch(() => {}); } catch { /* then as much as the browser thinks best */ } };
  const knocker = (c) => c.name || c.from?.name || 'Your friend';
  // So that next time one press will do. The guest asks whether the two have met before, and the host answers with the print that says so, or with a new secret for the two of them.
  async function acquaint(c, m) {
    if (role === 'host') { if (c.told) return; c.told = true; const had = c.from && mate(c.from.key) || await among(c.pc, m.marks); if (c !== conn) return; const key = had?.key || fresh(); keep({ key, side: had?.side || LINE.sides[0], name: friend.name }); say(c, had && Array.isArray(m.marks) ? { type: 'mate', mark: await print(c.pc, key) } : { type: 'mate', key }); }
    else { const had = typeof m.mark === 'string' ? await which(c.pc, m.mark) : null; if (c !== conn) return; if (had) keep({ ...had, name: friend.name }); else if (whole(String(m.key), KEY) && !mate(m.key)) keep({ key: m.key, side: LINE.sides[1], name: friend.name }); else return; }
    answerable(); changed();
  }
  async function heard(c, m) {
    if (SHARED.has(m.type)) { if (c === conn && status === 'here') told(m); return; }
    if (m.type === 'look' && c === conn && friend && known(m.look)) { friend.look = m.look; dressed(friend); return; }
    if (m.type === 'mate') { if (c === conn && friend) await acquaint(c, m); return; } // it can be here a moment before the voices are
    if (role === 'host') {
      if (m.type === 'knock' && typeof m.id === 'string' && !c.id) {
        c.id = m.id; c.name = clean(m.name) || c.from?.name || ''; c.look = known(m.look) || look('guest', m.id); c.can = Array.isArray(m.can) ? m.can : []; if (friend?.id === c.id) { await call(c); return; } // someone you already let in, back after losing touch
        if (no.has(c.id)) { refuse(c, 'no'); return; } if (friend) { refuse(c, 'full'); return; } say(c, { type: 'wait', name: M.name }); for (const o of [...callers.values()]) if (o !== c && o.id === c.id) { drop(o); if (o === knock) knock = null; } if (c.from && c.from.key === welcome) { welcome = ''; knock = c; M.letIn(); return; } if (!knock) { note = ''; next(); changed(); }
      }
      if (m.type === 'answer' && c === conn && c.pc.signalingState === 'have-local-offer') { await c.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); if (c === conn) here(); }
      if (m.type === 'bye') { if (c === conn) gone(`${called()} left.`); else { drop(c); if (c === knock) { next(); if (!alone(`${knocker(c)} rang, but has gone again.`)) changed(); } } } return;
    }
    if (c !== conn) return; if (m.type === 'bye') end(status === 'here' ? `${called()} left.` : 'The invitation was closed.');
    if (m.type === 'no') end('Not right now, they said. Maybe another time.'); if (m.type === 'full') end(via ? `${via.name || 'Your friend'} has somebody else over just now.` : 'Somebody else is already here on this invitation.');
    if (m.type === 'wait') { friend = null; news = true; note = `Waiting for ${via?.name || clean(m.name) || 'your friend'} to let you in.`; set('knocking'); }
    if (m.type === 'offer') {
      c.can = Array.isArray(m.can) ? m.can : []; friend = { id: 'host', name: clean(m.name), look: known(m.look) || 'reader' }; set('joining'); await c.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); const [t, s, v] = c.pc.getTransceivers(); t.direction = 'sendrecv'; if (s) { s.direction = 'sendrecv'; c.music = s; } if (v) { v.direction = 'sendrecv'; c.sight = v; } if (mic) await t.sender.replaceTrack(mic.getAudioTracks()[0]); await c.pc.setLocalDescription(stereo(await c.pc.createAnswer())); if (c === conn) { say(c, { type: 'answer', sdp: c.pc.localDescription.sdp }); here(); }
    }
  }
  return M;
}
