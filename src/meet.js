import { known } from './looks.js'; import { link, newCode, tidy, whole, memory, gathered, ICE } from './link.js'; import { LINE, KEY, mates, shown, mate, keep, drop as strike, forget, fresh, print, prints, among, which } from './mates.js';

// Having friends over, up to four of them. One of you makes an invitation: a code, made fresh each time and never kept. The others knock with it, and each gets in only if you say so.
// Friends who have been here before need no code (src/mates.js). One rings, the other hears the bell wherever they are, and it goes on from there in just the same way: whoever is rung is the host, and has to say yes.
// Everybody has a number: the host is 0, and the others count up from 1 as they are let in. Of two changes at the same moment, the one from the lowest number counts, everywhere.
// Words go by way of the host, who passes them on, so that everybody hears them in the same order. Voices, movements and films go straight between each two of you (WebRTC, always encrypted). The host introduces the guests to each other for that, so src/link.js and the service behind it are only needed to get in.
// Two guests who can't reach each other directly, as some internet connections won't let them, see and hear each other by way of the host as well. Nothing is recorded, and nothing is contacted until one of you asks, or there is a friend who could ring.
export const LONG = 10, MOST = 5, PAIR = { salt: 'the runaway anchor lobby', sides: ['host', 'guest'] }, clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 24); // MOST: how many people at once, with the host
const myName = memory('runaway-anchor-name'); for (const s of ['meadows-name', 'brew-house-name', 'village-name']) if (!myName.get()) myName.set(clean(memory(s).get())); // what you said you are called in one of the other places will do here too
const CALL = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const ALL = ['music', 'film', 'thing', 'song', 'game', 'camp', 'mates', 'crowd', 'desk'], SHARED = new Set(['camp', 'room', 'ride', 'tune', 'turn', 'sleeve', 'roll', 'film', 'cue', 'piece', 'drop', 'thing', 'song', 'plex', 'game', 'ajar', 'desk']), VOICE = 40000, MUSIC = 160000, SIGHT = 2500000, LITTLE = 700000; // ALL: what this copy of the page knows how to share, for a friend who has an older one. Somebody without 'crowd' can only be here as the one guest. The last four in bits a second; SIGHT is shared out over everybody who watches, down to LITTLE
const STALE = 2500, DIAL = 15000, REDIAL = 4000, TRIES = 4, GIVEN = 6000; // in ms. STALE: without a movement for this long, a direct line counts as down. DIAL: how long two guests try to reach each other, and REDIAL and TRIES how soon again, and how often. GIVEN: how long they get before the host passes their voices on
const stereo = ({ type, sdp }) => ({ type, sdp: sdp.replace(/(a=fmtp:\d+ .*useinbandfec=1)/g, `$1;stereo=1;sprop-stereo=1;maxaveragebitrate=${MUSIC}`) }); // a call is in mono unless you ask
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join('');
const OUT = 'The service that introduces you', cut = (why) => `${OUT} ${why === 'full' ? 'is full just now' : 'can’t be reached'}. Trying again…`; // what it says while there is no line to it

// status: idle, open (an invitation is out), rung (a friend is at the bell, with no invitation out), knocking (as a guest), joining, here (somebody is), lost (it keeps trying)
// changed: something to show. joined, left: somebody has come, or gone. speaks: where their voice comes in now. met: you have only just met, which coming back after losing touch, or after a refresh, is not. pose: called for where you are.
// told(message, who): something about what you share. within(a, b): whether two places are in earshot of each other
// pair, bells: what the names on the line are made with, for a code and for the friends who can ring. The dream house has its own, so that a visit there and one to the island can't get mixed up. can: what this page knows how to share. app: what it calls itself
export function meet({ told, changed, ring, joined, speaks, met, line: heardLine, sight, left, pose, look, own, dressed, inHeadset, within, pair = PAIR, bells: bellPair = LINE, can: CAN = ALL, app = 'the app' }) {
  const me = (() => { try { const k = 'runaway-anchor-guest', s = sessionStorage.getItem(k) || random(); sessionStorage.setItem(k, s); return s; } catch { return random(); } })(); // the same after a refresh, so you are still you
  // people: everybody let in, by number: { no, id, name, look, can, here, wire, last, at }. here: they are with you now, and not lost for the moment. wire: the connection straight to them, if there is one. last: where they were last
  // conn: as a guest, your connection to the host. callers: as a host, everyone who has reached you, let in or not. since: when this status began
  // via: as a guest, the friend you are ringing. welcome: the friend who may come straight in, as you were ringing each other at the same moment. bells: a line to every friend, who may ring at any time
  let via = null, welcome = '', listening = false; const bells = new Map(), people = new Map(), callers = new Map(), no = new Set();
  let role = '', status = 'idle', code = '', line = null, conn = null, mine = 0, count = 0, talk = 0, tries = 0, knock = null, note = '', muted = false, mic = null, micNote = '', since = 0, clock = 0, music = null, musicTo = [], picture = null, pictureTo = [], news = false, direct = '', fading = 0, passing = 0; const been = new Set(); // been: who has come on this invitation, so that nobody is met twice
 
  const here = () => [...people.values()].filter((p) => p.here), first = () => here()[0] || null, tidyTo = (to) => (Array.isArray(to) ? to : [to]);
  const M = {
    get role() { return role; }, get no() { return role === 'guest' ? mine : 0; }, get look() { return own() || look(M.no); }, get status() { return status === 'rung' && !knock ? 'idle' : status; }, get code() { return code; }, get knock() { return knock; }, get note() { return note; }, get micNote() { return micNote; }, get muted() { return muted; }, get mic() { return !!mic; }, get name() { return myName.get(); },
    get all() { return status === 'here' ? here() : []; }, who: (n) => { const p = people.get(n); return status === 'here' && p?.here ? p : null; }, get seats() { return MOST - 1 - people.size; }, // all: everybody who is with you. seats: how many more could come
    get friend() { return first(); }, get last() { return first()?.last || null; }, get film() { return first()?.wire?.film || null; }, get pc() { return first()?.wire?.pc; }, // for when there is only one of them
    coming: (p) => p.wire?.moves.readyState !== 'open' && performance.now() - p.since < 20000, // the line straight to them is still being made
    quietFor: (p) => (p.last ? performance.now() - p.last.at : 1e9),
    relook() { if (status === 'here') spread({ type: 'look', look: M.look }); }, // you chose another look while they are with you
    send(m, to) { if (status === 'here') spread(m, to); }, // something you share. to: a number, or a few of them. Without it, it is for everybody
    knows: (what, n) => (n === undefined ? here().some((p) => p.can.includes(what)) : !!people.get(n)?.can.includes(what)), get shares() { return M.knows('music'); },
    sound(t, to = []) { music = t; musicTo = to; for (const p of people.values()) feed(p); }, // the music you have on, for those who can only have it live
    show(t, to = []) { picture = t; pictureTo = to; for (const p of people.values()) feed(p); }, // the picture of a game you are playing (src/onlooker.js), for those who are looking on
    rename(s) { myName.set(clean(s)); },
    get mates() { return shown(); }, get ringing() { return via; }, attend() { listening = true; answerable(); }, // attend: from now on friends can ring
    async ring(key) { const m = mate(key); if (!free() || !m) return false; begin('guest'); via = m; note = `Ringing ${m.name || 'your friend'}…`; set('knocking'); listen(); talk = setInterval(beat, 3000); beat(); await M.askAgain(); return true; },
    forget(key) { forget(key); answerable(); changed(); },
    async invite() { // also while somebody is here who rang, as there is no code for the others yet
      if (role === 'host' && !code && people.size) { code = newCode(LONG); note = ''; listen(); changed(); return; }
      if (!free()) return; begin('host'); code = newCode(LONG); note = ''; set('open'); listen(); talk = setInterval(beat, 3000); await M.askAgain();
    },
    async join(c) { c = tidy(c, LONG); if (!whole(c, LONG) || !free()) return false; begin('guest'); code = c; note = 'Knocking…'; set('knocking'); listen(); talk = setInterval(beat, 3000); await M.askAgain(); return true; },
    letIn() {
      if (!knock) return; if (!mic) M.askAgain(); const c = knock; knock = null; if (crowded(c)) { refuse(c, 'full'); next(); changed(); return; } const n = ++count, p = { no: n, id: c.id, name: c.name, look: c.look || look(n), can: c.can, here: false, wire: null, last: null, at: performance.now(), fresh: true, sees: new Set() };
      people.set(n, p); call(c, p); if (!M.seats) for (const o of [...callers.values()]) if (o.id && !o.p) refuse(o, 'full'); next();
    },
    turnAway() { if (!knock) return; const c = knock; no.add(c.id); knock = null; refuse(c, 'no'); next(); if (!alone('')) changed(); },
    mute() { muted = !muted; changed(); },
    leave(why = '') { bye(); end(why); },
    async askAgain() { await askMic(); if (role) changed(); }, // about the microphone
    // every frame. near(p): whether your voice should be heard by them, which is only while you are in the same place
    tick(dt, near) {
      const all = here(), heard = new Set(all.filter(near)); for (const p of all) { const t = p.wire?.mouth; if (t) t.enabled = !muted && (heard.has(p) || (role === 'guest' && p.no === 0 && [...heard].some((q) => q.no && !live(q)))); } // the last: the host has to pass it on to somebody
      if (role === 'guest') for (const p of all) if (p.no) voiceOf(p);
      if (role === 'host' && (passing += dt) > .3) { passing = 0; relay(performance.now()); }
      clock += dt; if (clock < .05 || status !== 'here') return; clock = 0; const now = JSON.stringify({ ...pose(), m: muted || !mic ? 1 : 0 }); for (const p of all) move(p, now);
      if (role === 'guest') { const have = all.filter((p) => p.no && live(p)).map((p) => p.no).join(); if (have !== direct) { direct = have; say(conn, { type: 'links', have: have ? have.split(',').map(Number) : [] }); } }
    },
  };
  const set = (s) => { status = s; changed(); }, begin = (r) => { role = r; via = null; welcome = ''; muted = false; knock = null; no.clear(); been.clear(); news = false; tries = 0; mine = count = 0; direct = ''; since = performance.now(); };
  const hint = (s) => { note = s; clearTimeout(fading); fading = setTimeout(() => { if (note === s && status === 'here') { note = ''; changed(); } }, 9000); }; // something to know while there are still others here
  const settle = () => { const all = [...people.values()]; set(here().length ? 'here' : all.some((p) => p.wire) ? 'joining' : all.length ? 'lost' : code ? 'open' : 'rung'); }; // as a host
  const crowded = (c) => !M.seats || (people.size > 0 && (!c.can.includes('crowd') || [...people.values()].some((p) => !p.can.includes('crowd'))));
  const alone = (why) => { if (status !== 'rung' || knock || people.size || [...callers.values()].some((c) => why === undefined || c.proven)) return false; end(why || ''); return true; }; // whoever was at the bell has gone, and you had no invitation out. why: only given once somebody has knocked, and then an earlier try of theirs that came to nothing doesn't count
  const free = () => { if (status === 'rung' && !knock && !people.size) end(''); return !role; };
  // The bells. There is a line for each friend, open for as long as the page is
  function answerable() {
    const all = listening && window.RTCPeerConnection ? mates() : []; for (const [k, b] of bells) if (!all.some((m) => m.key === k) && via?.key !== k) { b.close(); bells.delete(k); }
    for (const m of all) if (!bells.has(m.key)) bells.set(m.key, link(m.key, m.side, { pair: bellPair, heard: (d) => rung(m, d), state(s, why) { if (via?.key !== m.key || status !== 'knocking' || conn?.answered) return; if (s === 'on') beat(); const t = { on: note.startsWith(OUT) ? `Ringing ${m.name || 'your friend'}…` : '', off: cut(why), away: `${m.name || 'Your friend'} isn’t in ${app} right now. This keeps ringing until they are.` }[s]; if (t && note !== t) { note = t; changed(); } } }));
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
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: CALL }); if (!role || mic?.active) { s.getTracks().forEach((t) => t.stop()); return; } mic = s; const [t] = s.getAudioTracks(); t.addEventListener('ended', () => { mic = null; micNote = 'Your microphone went off.'; changed(); }); for (const p of people.values()) speak(p.wire); } catch { micNote = 'Your microphone is off, so you can listen but not talk.'; }
  }
  // Your voice goes to each of them on a track of its own, because one of them can be in the room with you while another isn't
  const speak = (c) => { const t = mic?.getAudioTracks()[0]; if (!c || c.dead || !c.voice || !t || c.mouthOf === t) return; c.mouth?.stop(); c.mouthOf = t; c.mouth = t.clone(); c.mouth.enabled = false; c.voice.sender.replaceTrack(c.mouth).catch(() => {}); };
  function listen() { // join the line where introductions are made
    if (via) { line = bell(via.key); return; }
    line?.close(); const now = line = link(code, role, { pair, heard: (m) => { if (line === now) introduced(m); }, state(s, why) { if (line !== now) return; if (s === 'off') { if (status === 'open' || status === 'knocking') note = cut(why); } else if (s === 'on' && note.startsWith(OUT)) note = status === 'knocking' ? 'Knocking…' : ''; if (s === 'taken') { if (people.size) { line.close(); line = null; code = ''; settle(); return; } end('This invitation is already open in another window.'); return; } if (s === 'on') beat(); changed(); } });
  }
  // Every few seconds. A guest who isn't connected yet asks again, and after ten seconds of silence starts over: someone else may have tried the same invitation and taken this guest's place on the line.
  // A host lets go of callers who never proved they have the code, and of friends who have been lost for a while.
  function beat() {
    const now = performance.now();
    if (role === 'host') { for (const c of [...callers.values()]) if (!c.proven && now - c.at > 30000) lose(c); for (const p of [...people.values()]) if (!p.wire && now - p.at > 90000) gone(p, `${called(p)} left.`); if (role && !people.size) alone(); return; }
    if (role !== 'guest') return; if (conn?.proven) { if (status === 'here') for (const p of here()) if (p.no) reachOut(p, now); return; }
    if (!conn) reach(); else if (conn.answered) { if (now - conn.at > 30000) lose(conn); } else if (now - conn.at > 10000) { drop(conn); conn = null; listen(); if (via) reach(); } else if (conn.hello) line?.send(conn.hello, conn.cid);
    if (status === 'knocking' && now - since > (via && conn?.answered ? 4000 : 15000) && !note.startsWith(OUT)) { const t = conn?.answered ? 'Found them. Connecting the two of you…' : via ? (note.includes(`isn’t in ${app}`) ? note : 'No answer yet. This keeps ringing.') : 'No answer yet. Check the code, and that the invitation is still open.'; if (note !== t) { note = t; changed(); } }
  }
  const place = (a) => (Array.isArray(a) && a.length >= 7 && a.length <= 8 && a.every((n) => Number.isFinite(n) && Math.abs(n) < 5000) ? a : null); // what comes from someone else's computer is checked before it is used
  const whereabouts = (m) => { const h = place(m?.h); return h && { p: String(m.p), h, r: place(m.r), l: place(m.l), f: Number.isFinite(m.f) ? m.f : 0, b: Number.isFinite(m.b) ? m.b : null, c: Array.isArray(m.c) && m.c.length === 3 && m.c.every((v) => Number.isFinite(v) && Math.abs(v) < 500) ? m.c : null, m: !!m.m, at: performance.now() }; };
  const called = (p, mid) => p?.name || `${mid ? 'y' : 'Y'}our ${role === 'guest' ? 'friend' : 'guest'}`;
  const say = (c, m) => { try { if (c?.proven && c.words.readyState === 'open') c.words.send(JSON.stringify(m)); } catch { /* it is closing anyway */ } };
  const move = (p, text) => { const ch = p.wire?.moves; if (ch?.readyState === 'open' && ch.bufferedAmount < 4000) ch.send(text); };
  function spread(m, to) { // to everybody, or to some of them. A guest's words go by way of the host
    const some = to === undefined ? null : tidyTo(to); if (role === 'host') { for (const p of here()) if (!some || some.includes(p.no)) say(p.wire, m); return; }
    if (!some) say(conn, m); else for (const n of some) if (people.get(n)?.here) say(conn, n ? { type: 'pass', to: n, m } : m && (people.size > 1 ? { type: 'pass', to: 0, m } : m));
  }
  const drop = (c, soon = 0) => { c.dead = true; callers.delete(c.cid); c.mouth?.stop(); if (soon) setTimeout(() => c.pc.close(), soon); else c.pc.close(); }; // soon: long enough for a last word to get out
  const refuse = (c, type) => { say(c, { type }); drop(c, 400); };
  const away = (p) => { if (!p.here) return; p.here = false; left(p); }; // out of sight, for good or for now
  const unwire = (p, soon) => { const c = p.wire; p.wire = null; if (c) drop(c, soon); };
  function empty(soon) { for (const p of [...people.values()]) { unwire(p, soon); away(p); people.delete(p.no); } }
  function hang(soon) { const old = conn; conn = null; empty(soon); if (old && !old.dead) drop(old, soon); } // as a guest: without the host there is nobody
  function next() { knock = [...callers.values()].find((c) => c.id && !c.p) || null; if (knock) ring(knock); } // whoever has waited longest at the door
  function gone(p, why) { people.delete(p.no); unwire(p); away(p); if (role !== 'host') return; roll(); if (!people.size && !code) { end(why); return; } if (here().length) hint(why); else note = why; if (!knock) next(); settle(); } // a host's invitation stays good for coming back
  function end(why) { clearInterval(talk); hang(400); for (const c of [...callers.values()]) drop(c, 400); line?.close(); line = null; mic?.getTracks().forEach((t) => t.stop()); mic = null; micNote = ''; role = ''; code = ''; knock = null; via = null; welcome = ''; music = picture = null; musicTo = pictureTo = []; note = why; set('idle'); answerable(); }
  function bye() { if (role === 'guest') say(conn, { type: 'bye' }); for (const c of callers.values()) say(c, { type: 'bye' }); }
  addEventListener('pagehide', bye);
  // The host tells every guest who else is here, each time that changes
  const roll = () => { const all = here(); for (const p of all) if (p.can.includes('crowd')) say(p.wire, { type: 'folk', all: all.filter((q) => q !== p).map(({ no, name, look, can }) => ({ no, name, look, can })) }); };

  // A connection, the same at both ends. It opens with nothing but words on it: no voice and no movements until the host has said yes.
  // Nothing is said, and nothing heard is acted on, until both ends have proved to each other that they have the code (prove, in src/link.js).
  function open(cid, by = line, from = null) { // by: the line they came in on. from: the friend whose line that is
    const pc = new RTCPeerConnection({ ...ICE, bundlePolicy: 'max-bundle' }), c = { cid, pc, by, from, at: performance.now(), proven: false, answered: false, more: {}, words: pc.createDataChannel('words', { negotiated: true, id: 0 }), moves: pc.createDataChannel('moves', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }) }, early = []; let turn = Promise.resolve();
    const take = (d) => { let m; try { m = JSON.parse(d); } catch { return; } if (m && typeof m === 'object') turn = turn.then(() => (c.dead ? null : heard(c, m))).catch((e) => { console.warn(e); lose(c); }); }; // one after the other, also when one of them takes a moment
    c.words.addEventListener('message', (e) => { if (c.proven) take(e.data); else if (early.length < 8) early.push(e.data); }); c.words.addEventListener('close', () => lose(c));
    c.words.addEventListener('open', () => { c.met = true; (role === 'guest' ? line : c.by)?.prove(pc, c.words).then(() => { if (c.dead) return; c.proven = true; if (role === 'guest') { line?.close(); say(c, { type: 'knock', id: me, name: M.name, look: own(), can: CAN }); } early.splice(0).forEach(take); }, () => lose(c)); });
    c.moves.onmessage = (e) => { if (status !== 'here' || c.dead) return; let m; try { m = JSON.parse(e.data); } catch { return; } const l = whereabouts(m); if (!l) return; // a broken one is no loss: another comes in a moment
      if (role === 'host') { const p = c.p; if (!p?.here) return; p.last = l; for (const q of here()) if (q !== p && !q.sees.has(p.no)) { const { at: _, ...rest } = l; move(q, JSON.stringify({ ...rest, m: l.m ? 1 : 0, no: p.no })); } return; }
      const p = people.get(Number.isInteger(m.no) ? m.no : 0); if (p && (!p.no || !live(p))) p.last = l; };
    pc.ontrack = (e) => came(c, e); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') lose(c); };
    return c;
  }
  function came(c, e) { // sound or a picture has come in: their voice, their music, the game they are playing, or, from the host, the voice of another guest
    const all = c.pc.getTransceivers(), i = all.indexOf(e.transceiver), other = c.more[e.transceiver.mid]; if (Number.isInteger(other)) { (c.passed ||= new Map()).set(other, { track: e.track, receiver: e.receiver }); const p = people.get(other); if (p) voiceOf(p); return; }
    if (i === 0) c.speech = { track: e.track, receiver: e.receiver }; else if (e.track.kind === 'video') c.film_ = { track: e.track, receiver: e.receiver }; else c.tune = { track: e.track, receiver: e.receiver }; if (c.p?.here) greetTracks(c.p);
  }
  function greetTracks(p) { // hands on what has come in on somebody's line, once each
    const c = p.wire; if (!c) return; if (c.tune && !c.tune.on) { c.tune.on = true; heardLine(p, c.tune.track, c.tune.receiver); } if (c.film_ && !c.film_.on) { c.film_.on = true; sight(p, c.film_.track, c.film_.receiver); } voiceOf(p);
  }
  function voiceOf(p) { // straight from them if that works, and otherwise by way of the host
    const by = (role === 'guest' && p.no && conn?.passed?.get(p.no)) || null, from = (!live(p) && by) || p.wire?.speech || by; if (!from || p.voice === from.track) return; p.voice = from.track; speaks(p, from.track, from.receiver);
  }
  const live = (p) => !!p.wire && p.wire.moves.readyState === 'open' && performance.now() - (p.wire.heard || 0) < STALE; // two guests: whether the line straight between them works at this moment
  function lose(c) { // it broke, or never worked
    if (c.dead) return; if (role === 'host' && c.p?.wire !== c) { drop(c); if (c === knock) { knock = null; next(); if (!alone(`${knocker(c)} rang, but has gone again.`)) changed(); } else if (!c.met && status === 'open' && !knock) { note = 'Somebody tried to come, but the two of you can’t reach each other from here. Some internet connections block it.'; changed(); } return; }
    if (role === 'host') { const p = c.p; unwire(p); away(p); p.at = performance.now(); p.sees.clear(); roll(); if (!c.met) tries++; const t = tries > 1 ? 'The two of you can’t reach each other from here. Some internet connections block it.' : `Lost ${called(p, true)}. Trying again…`; if (here().length) hint(t); else note = t; settle(); return; }
    if (c !== conn) { drop(c); return; } const was = people.get(0); hang(); since = performance.now(); if (!c.met) tries++; note = tries > (was ? 1 : 0) ? 'The two of you can’t reach each other from here. Some internet connections block it.' : `Lost ${called(was, true)}. Trying again…`; set('lost'); listen();
  }
  async function reach() { // the guest's side: ask to be connected. The answer comes back through introduced
    const c = conn = open(random());
    try { await c.pc.setLocalDescription(); await gathered(c.pc); if (c.dead) return; c.hello = c.pc.localDescription; line?.send(c.hello, c.cid); } catch (e) { console.warn(e); lose(c); }
  }
  async function introduced({ sdp, connectionId: cid }, by = line, from = null) {
    if (role === 'guest') { const c = conn; if (sdp?.type !== 'answer' || c?.cid !== cid || c.answered) return; c.answered = true; try { await c.pc.setRemoteDescription(sdp); } catch { lose(c); } return; }
    if (role !== 'host' || sdp?.type !== 'offer' || typeof cid !== 'string') return; const had = callers.get(cid); if (had) { if (had.hello) had.by?.send(had.hello, cid); return; } if ([...callers.values()].filter((c) => !c.p).length > 5) return; // asked twice, so the answer got lost
    const c = open(cid, by, from); callers.set(cid, c); try { await c.pc.setRemoteDescription(sdp); await c.pc.setLocalDescription(); await gathered(c.pc); if (c.dead) return; c.hello = c.pc.localDescription; by?.send(c.hello, cid); } catch { lose(c); }
  }
  const lay = (c, can) => { const add = (kind) => c.pc.addTransceiver(kind, { direction: 'sendrecv' }); c.voice = add('audio'); if (can.includes('music')) c.music = add('audio'); if (can.includes('game')) c.sight = add('video'); }; // for a voice, for music and for a picture, in this order at both ends
  const laid = (c) => { const [t, s, v] = c.pc.getTransceivers(); for (const x of [t, s, v]) if (x) x.direction = 'sendrecv'; c.voice = t; if (s) c.music = s; if (v) c.sight = v; };
  const most = (t, maxBitrate) => { try { const p = t.sender.getParameters(); if (!p.encodings?.length) return; p.encodings.forEach((e) => { e.maxBitrate = maxBitrate; }); if (t.sender.track?.kind === 'video') p.degradationPreference = 'maintain-resolution'; t.sender.setParameters(p).catch(() => {}); } catch { /* then as much as the browser thinks best */ } };
  function ready(c, can) { if (can.includes('film')) c.film ||= c.pc.createDataChannel('film', { negotiated: true, id: 2 }); if (can.includes('game')) c.game ||= c.pc.createDataChannel('game', { negotiated: true, id: 3, maxPacketLifeTime: 400 }); speak(c); most(c.voice, VOICE); if (c.music) most(c.music, MUSIC); }
  function feed(p) { // your music and your game, to whoever should have them. Without any change this does nothing
    const c = p.wire; if (!c?.film && !c?.game) return; const give = (t, track, to) => { const want = track && to.includes(p.no) ? track : null; if (t && t.sender.track !== want) return t.sender.replaceTrack(want).catch(() => {}); return null; };
    give(c.music, music, musicTo); give(c.sight, picture, pictureTo)?.then?.(() => { if (picture) most(c.sight, Math.max(LITTLE, SIGHT / Math.max(1, pictureTo.length))); });
  }
  async function call(c, p) { // the host has said yes: now the voices, and then the movements
    if (p.wire && p.wire !== c) { unwire(p); away(p); } c.p = p; p.wire = c; p.can = c.can; settle(); lay(c, c.can); speak(c); await c.pc.setLocalDescription(stereo(await c.pc.createOffer())); say(c, { type: 'offer', sdp: c.pc.localDescription.sdp, name: M.name, look: M.look, can: CAN, no: p.no, ...(here().length && { with: here().length }) });
  }
  function arrive(p) { // they are with you
    tries = 0; note = ''; const c = p.wire; ready(c, p.can); const fresh = p.fresh; p.fresh = false; p.here = true; p.since = performance.now(); if (role === 'host') settle(); else set('here'); joined(p); greetTracks(p); feed(p); if (role === 'host') roll(); return fresh;
  }
  const knocker = (c) => c.name || c.from?.name || 'Your friend';
  // So that next time one press will do. The guest asks whether the two have met before, and the host answers with the print that says so, or with a new secret for the two of them.
  async function acquaint(c, m, p) {
    if (role === 'host') { if (c.told) return; c.told = true; const seen = await among(c.pc, m.marks), had = c.from && mate(c.from.key) || seen[0], spare = seen.filter((q) => q.key !== had.key); if (c.dead) return; const key = had?.key || fresh(); keep({ key, side: had?.side || LINE.sides[0], name: p.name }); for (const q of spare) strike(q.key); say(c, had && Array.isArray(m.marks) ? { type: 'mate', mark: await print(c.pc, key), spare: await Promise.all(spare.map((q) => print(c.pc, q.key))) } : { type: 'mate', key }); }
    else { const had = typeof m.mark === 'string' ? await which(c.pc, m.mark) : null; if (c !== conn) return; if (had) { for (const q of Array.isArray(m.spare) ? m.spare.slice(0, 12) : []) { const two = await which(c.pc, q); if (two && two.key !== had.key) strike(two.key); } keep({ ...had, name: p.name }); } else if (whole(String(m.key), KEY) && !mate(m.key)) keep({ key: m.key, side: LINE.sides[1], name: p.name }); else return; }
    answerable(); changed();
  }

  // ---- as a host, passing on what the guests can't tell each other directly
  // For two who don't hear each other directly, while they are in the same place. Called a few times a second
  function relay(now) {
    for (const q of here()) { if (!q.can.includes('crowd')) continue; const c = q.wire; c.extra ||= new Map(); const more = []; for (const p of here()) {
      if (p === q) continue; const need = !q.sees.has(p.no) && now - Math.max(p.since, q.since) > GIVEN && p.last && q.last && within(p.last.p, q.last.p), want = (need && p.wire?.speech?.track) || null, t = c.extra.get(p.no);
      if (t) { if (t.sender.track !== want) t.sender.replaceTrack(want).catch(() => {}); } else if (want) more.push([p.no, want]);
    } if (more.length && !c.busy && c.pc.signalingState === 'stable') { for (const [n, want] of more) c.extra.set(n, c.pc.addTransceiver(want, { direction: 'sendonly' })); c.busy = true; again(c).catch((e) => { console.warn(e); c.busy = false; }); } }
  }
  async function again(c) { // more voices on a line that is already in use
    c.done = () => { c.busy = false; for (const t of c.extra.values()) most(t, VOICE); }; await c.pc.setLocalDescription(stereo(await c.pc.createOffer())); say(c, { type: 'offer', sdp: c.pc.localDescription.sdp, more: Object.fromEntries([...c.extra].map(([n, t]) => [t.mid, n])) });
  }

  // ---- as a guest, a line straight to each of the others. The one with the lower number makes the offer
  const post = (p, m) => spread({ type: 'link', ...m }, p.no);
  function wired(p, cid) {
    const pc = new RTCPeerConnection({ ...ICE, bundlePolicy: 'max-bundle' }), c = { cid, pc, p, more: {}, at: performance.now(), proven: true, moves: pc.createDataChannel('moves', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }) }; if (p.wire) drop(p.wire); p.wire = c; 
    c.moves.onmessage = (e) => { if (c.dead || !p.here) return; try { const l = whereabouts(JSON.parse(e.data)); if (l) { c.heard = performance.now(); p.last = l; } } catch { /* another comes in a moment */ } };
    c.moves.addEventListener('open', () => { p.dials = 0; greetTracks(p); feed(p); changed(); }); const broke = () => { if (c.dead) return; if (p.wire === c) p.wire = null; drop(c); p.at = performance.now(); }; c.moves.addEventListener('close', broke); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') broke(); }; pc.ontrack = (e) => came(c, e); return c;
  }
  function reachOut(p, now) { // every few seconds, and as soon as they come
    const c = p.wire; if (c && c.moves.readyState !== 'open' && now - c.at > DIAL) { p.wire = null; drop(c); p.at = now; } if (p.wire || mine > p.no || (p.dials || 0) >= TRIES || (p.dials && now - p.at < REDIAL)) return; p.dials = (p.dials || 0) + 1;
    const d = wired(p, random()); lay(d, p.can); ready(d, p.can); (async () => { await d.pc.setLocalDescription(stereo(await d.pc.createOffer())); await gathered(d.pc); if (!d.dead) post(p, { k: d.cid, offer: d.pc.localDescription.sdp }); })().catch((e) => console.warn(e));
  }
  async function linked(p, m) { // an offer or an answer from another guest
    if (typeof m.k !== 'string' || m.k.length > 20) return;
    if (typeof m.offer === 'string' && mine > p.no) { const c = wired(p, m.k); await c.pc.setRemoteDescription({ type: 'offer', sdp: m.offer }); laid(c); ready(c, p.can); await c.pc.setLocalDescription(stereo(await c.pc.createAnswer())); await gathered(c.pc); if (!c.dead) post(p, { k: m.k, answer: c.pc.localDescription.sdp }); }
    if (typeof m.answer === 'string' && p.wire?.cid === m.k && p.wire.pc.signalingState === 'have-local-offer') await p.wire.pc.setRemoteDescription({ type: 'answer', sdp: m.answer });
  }
  function folk(list) { // who else is here, from the host
    if (!Array.isArray(list)) return; const fine = list.filter((q) => Number.isInteger(q?.no) && q.no > 0 && q.no !== mine && q.no < 1e6).slice(0, MOST - 2);
    for (const p of [...people.values()]) if (p.no && !fine.some((q) => q.no === p.no)) { people.delete(p.no); unwire(p); away(p); hint(`${called(p)} left.`); }
    for (const q of fine) if (!people.has(q.no)) { const p = { no: q.no, name: clean(q.name), look: known(q.look) || look(q.no), can: Array.isArray(q.can) ? q.can.filter((s) => typeof s === 'string').slice(0, 30) : [], here: true, wire: null, last: null, at: performance.now(), since: performance.now() }; people.set(p.no, p); joined(p); reachOut(p, performance.now()); }
    changed();
  }
  const sharing = (m, p) => { if (m.type === 'look') { if (known(m.look)) { p.look = m.look; dressed(p); } } else if (SHARED.has(m.type)) told(m, p); };

  async function heard(c, m) {
    const p = role === 'host' ? c.p : people.get(0);
    if (SHARED.has(m.type) || m.type === 'look') { if (p?.here && p.wire === c && status === 'here') { sharing(m, p); if (role === 'host') for (const q of here()) if (q !== p) say(q.wire, { type: 'pass', no: p.no, m }); } return; }
    if (m.type === 'mate') { if (p && (role === 'host' ? p.wire === c : c === conn)) await acquaint(c, m, p); return; } // it can be here a moment before the voices are
    if (m.type === 'pass' && m.m && typeof m.m === 'object') { // for, or from, one of the others
      if (status !== 'here' || !p?.here) return; const kind = m.m.type; if (!SHARED.has(kind) && kind !== 'look' && kind !== 'link') return;
      if (role === 'host') { if (m.to === 0) { if (kind !== 'link') sharing(m.m, p); } else { const q = people.get(m.to); if (q?.here && q !== p) say(q.wire, { type: 'pass', no: p.no, m: m.m }); } return; }
      const q = people.get(m.no); if (!q?.no) return; if (kind === 'link') linked(q, m.m).catch((e) => console.warn(e)); else sharing(m.m, q); return;
    }
    if (role === 'host') {
      if (m.type === 'links') { if (p && Array.isArray(m.have)) p.sees = new Set(m.have.filter(Number.isInteger).slice(0, MOST)); return; }
      if (m.type === 'knock' && typeof m.id === 'string' && !c.id) {
        c.id = m.id; c.name = clean(m.name) || c.from?.name || ''; c.look = known(m.look) || ''; c.can = Array.isArray(m.can) ? m.can.filter((s) => typeof s === 'string').slice(0, 30) : []; const had = [...people.values()].find((q) => q.id === c.id); if (had) { await call(c, had); return; } // someone you already let in, back after losing touch
        if (no.has(c.id)) { refuse(c, 'no'); return; } if (crowded(c)) { refuse(c, 'full'); return; } say(c, { type: 'wait', name: M.name }); for (const o of [...callers.values()]) if (o !== c && o.id === c.id) { drop(o); if (o === knock) knock = null; } if (c.from && c.from.key === welcome) { welcome = ''; knock = c; M.letIn(); return; } if (!knock) { if (status !== 'here') note = ''; next(); changed(); }
      }
      if (m.type === 'answer' && p && c.pc.signalingState === 'have-local-offer') { await c.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); if (c.dead) return; if (p.here) { c.done?.(); return; } if (arrive(p) && !been.has(p.id)) { been.add(p.id); met(p, here().length === 1); } }
      if (m.type === 'bye') { if (p) gone(p, `${called(p)} left.`); else { drop(c); if (c === knock) { knock = null; next(); if (!alone(`${knocker(c)} rang, but has gone again.`)) changed(); } } } return;
    }
    if (c !== conn) return; if (m.type === 'folk') { if (status === 'here') folk(m.all); return; } if (m.type === 'bye') { end(status === 'here' ? `${called(p)} left.` : 'The invitation was closed.'); return; }
    if (m.type === 'no') end('Not right now, they said. Maybe another time.'); if (m.type === 'full') end(via ? `${via.name || 'Your friend'} has a full house just now.` : 'It’s full: there is no more room on this invitation.');
    if (m.type === 'wait') { news = true; note = `Waiting for ${via?.name || clean(m.name) || 'your friend'} to let you in.`; set('knocking'); }
    if (m.type === 'offer') {
      if (status === 'here') { if (m.more && typeof m.more === 'object') for (const [mid, n] of Object.entries(m.more)) if (Number.isInteger(n)) c.more[mid] = n; await c.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await c.pc.setLocalDescription(stereo(await c.pc.createAnswer())); say(c, { type: 'answer', sdp: c.pc.localDescription.sdp }); return; } // the voice of another guest, on this line
      const can = Array.isArray(m.can) ? m.can.filter((s) => typeof s === 'string').slice(0, 30) : [], host = { no: 0, id: 'host', name: clean(m.name), look: known(m.look) || look(0), can, here: false, wire: c, last: null, at: performance.now() }; mine = Number.isInteger(m.no) && m.no > 0 ? m.no : 1; people.set(0, host); c.p = host; c.can = can; set('joining');
      await c.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); laid(c); speak(c); await c.pc.setLocalDescription(stereo(await c.pc.createAnswer())); if (c !== conn) return; say(c, { type: 'answer', sdp: c.pc.localDescription.sdp }); arrive(host);
      if (can.includes('mates')) prints(c.pc).then((marks) => say(c, { type: 'mate', marks })).catch(() => {}); if (news) { news = false; met(host, !(m.with > 0)); }
    }
  }
  return M;
}
