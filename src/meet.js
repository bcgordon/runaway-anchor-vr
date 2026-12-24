import { link, newCode, tidy, whole, memory, gathered, ICE } from './link.js';

// Having a friend over. One of you makes an invitation: a code, made fresh each time and never kept. The other knocks with it, and gets in only if you say so.
// Voices and movements then go straight between the two of you (WebRTC, always encrypted). src/link.js makes the introduction. Nothing is recorded, and nothing is contacted until one of you asks.
export const LONG = 10, PAIR = { salt: 'the runaway anchor lobby', sides: ['host', 'guest'] }, clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
const myName = memory('runaway-anchor-name'), CALL = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

// status: idle, open (an invitation is out), knocking (as a guest), joining, here, lost (it keeps trying)
// changed: something to show. arrived, left: the friend, and their voice. pose: called for where you are.
export function meet({ changed, ring, arrived, left, pose, look, inHeadset }) {
  const me = (() => { const make = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, '0')).join(''); try { const k = 'runaway-anchor-guest', s = sessionStorage.getItem(k) || make(); sessionStorage.setItem(k, s); return s; } catch { return make(); } })(); // the same after a refresh, so you are still you
  let role = '', status = 'idle', code = '', line = null, pc = null, ch = null, talk = 0, offer = 0, tries = 0, friend = null, knock = null, note = '', muted = false, mic = null, micNote = '', since = 0, replied = 0, last = null, clock = 0; const no = new Set();
  const M = {
    get role() { return role; }, get status() { return status; }, get code() { return code; }, get friend() { return friend; }, get knock() { return knock; }, get note() { return note; }, get micNote() { return micNote; }, get muted() { return muted; }, get mic() { return !!mic; }, get last() { return last; }, get name() { return myName.get(); }, get quietFor() { return last ? performance.now() - last.at : 1e9; },
    rename(s) { myName.set(clean(s)); },
    async invite() { if (role) return; begin('host'); code = newCode(LONG); note = ''; set('open'); listen(); await M.askAgain(); },
    async join(c) { c = tidy(c, LONG); if (role || !whole(c, LONG)) return false; begin('guest'); code = c; note = 'Knocking…'; set('knocking'); listen(); await M.askAgain(); return true; },
    letIn() { if (!knock) return; friend = knock; knock = null; tries = 0; call(); },
    turnAway() { if (!knock) return; no.add(knock.id); line?.send({ type: 'no', to: knock.id }); knock = null; changed(); },
    mute() { muted = !muted; changed(); },
    leave(why = '') { bye(); end(why); },
    async askAgain() { await askMic(); if (role) changed(); }, // about the microphone
    // every frame: here is whether your voice should be heard, which is only in the rooms you share
    tick(dt, here) { const t = mic?.getAudioTracks()[0]; if (t) t.enabled = here && !muted; clock += dt; if (clock < .05 || ch?.readyState !== 'open') return; clock = 0; if (ch.bufferedAmount < 4000) ch.send(JSON.stringify({ ...pose(), m: muted || !mic ? 1 : 0 })); },
  };
  const set = (s) => { status = s; changed(); }, begin = (r) => { role = r; replied = performance.now(); muted = false; friend = knock = null; no.clear(); tries = 0; since = performance.now(); };

  async function askMic() {
    if (mic?.active) return; micNote = ''; const asked = await navigator.permissions?.query({ name: 'microphone' }).then((p) => p.state, () => 'prompt') ?? 'prompt';
    if (inHeadset() && asked !== 'granted') { micNote = 'To be heard, step out of VR once and turn on your microphone on the page.'; return; } // the browser's question can't be answered from in here
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: CALL }); if (!role) { s.getTracks().forEach((t) => t.stop()); return; } mic = s; const [t] = s.getAudioTracks(); t.enabled = false; t.addEventListener('ended', () => { mic = null; micNote = 'Your microphone went off.'; changed(); }); pc?.getTransceivers()[0]?.sender.replaceTrack(t).catch(() => {}); } catch { micNote = 'Your microphone is off, so you can listen but not talk.'; }
  }
  function listen() {
    if (!role) return; const mine = line = link(code, role, { pair: PAIR, heard: (m) => { if (line === mine) heard(m); }, state(s) { if (line !== mine) return; if (s === 'off') { if (status === 'open' || status === 'knocking') note = 'Can’t reach the service that introduces the two of you. Trying again…'; } else if (s === 'on' && note.startsWith('Can’t reach')) note = ''; if (s === 'taken') { end('This invitation is already open in another window.'); return; } if (s === 'on') beat(); changed(); } });
    clearInterval(talk); talk = setInterval(beat, 3000);
  }
  // A guest keeps knocking until they are in. A host answers every knock, so silence means someone else may have tried the same invitation and taken this guest's place on the line: join it again.
  // A host forgets a knock that has stopped.
  function beat() {
    const now = performance.now(); if (role === 'guest' && status !== 'here' && !pc) { if (now - replied > 10000) { replied = now; line?.close(); listen(); return; } line?.send({ type: 'knock', id: me, name: M.name }); if (status === 'knocking' && !friend && now - since > 15000) { note = 'No answer yet. Check the code, and that the invitation is still open.'; changed(); } }
    if (knock && now - knock.at > 11000) { knock = null; changed(); } if (role === 'host' && status === 'lost' && now - since > 90000) gone(`${called()} left.`);
  }
  const place = (a) => (Array.isArray(a) && a.length >= 7 && a.length <= 8 && a.every((n) => Number.isFinite(n) && Math.abs(n) < 500) ? a : null); // what comes from someone else's computer is checked before it is used
  const called = (mid) => friend?.name || `${mid ? 'y' : 'Y'}our ${role === 'guest' ? 'friend' : 'guest'}`;
  function hang() { const old = pc; pc = null; ch = null; last = null; if (old) { old.onconnectionstatechange = old.ontrack = old.ondatachannel = null; old.close(); left(); } }
  function gone(why) { hang(); friend = null; note = why; if (role === 'host') set('open'); else end(why); } // a host's invitation stays good for coming back
  function end(why) { hang(); clearInterval(talk); const l = line; line = null; setTimeout(() => l?.close(), 400); mic?.getTracks().forEach((t) => t.stop()); mic = null; micNote = ''; role = ''; code = ''; friend = knock = null; note = why; set('idle'); }
  function bye() { if (!role) return; try { if (ch?.readyState === 'open') ch.send('bye'); } catch { /* it is closing anyway */ } line?.send({ type: 'bye', id: me, to: friend?.id }); }
  addEventListener('pagehide', bye);

  function open() { // a connection, the same at both ends
    hang(); const mine = pc = new RTCPeerConnection(ICE);
    mine.ontrack = (e) => { if (pc === mine) arrived(friend, e.track, e.receiver); };
    mine.onconnectionstatechange = () => { if (pc !== mine) return; const s = mine.connectionState; if (s === 'connected') { tries = 0; note = ''; set('here'); } if (s === 'failed') { tries++; since = performance.now(); hang(); note = tries > 1 ? 'The two of you can’t reach each other from here. Some internet connections block it.' : `Lost ${called(true)}. Trying again…`; set('lost'); if (role === 'guest') beat(); } };
    return mine;
  }
  const wire = (c) => { ch = c; c.onmessage = (e) => { if (ch !== c) return; if (e.data === 'bye') { gone(`${called()} left.`); return; } try { const m = JSON.parse(e.data), h = place(m.h); if (h) last = { p: String(m.p), h, r: place(m.r), l: place(m.l), f: Number.isFinite(m.f) ? m.f : 0, m: !!m.m, at: performance.now() }; } catch { /* a broken one is no loss: another comes in a moment */ } }; };
  async function call() { // the host's side. The friend's answer comes back through heard
    const mine = open(), n = ++offer, t = mic?.getAudioTracks()[0]; set('joining'); wire(mine.createDataChannel('moves', { ordered: false, maxRetransmits: 0 })); mine.addTransceiver(t || 'audio', { direction: 'sendrecv' });
    await mine.setLocalDescription(); await gathered(mine); if (pc !== mine) return; line?.send({ type: 'offer', to: friend.id, n, sdp: mine.localDescription.sdp, name: M.name, look: look('host') });
    setTimeout(() => { if (pc === mine && mine.connectionState !== 'connected') { hang(); since = performance.now(); note = `Waiting for ${called(true)} to come back…`; set('lost'); } }, 20000);
  }
  async function heard(m) {
    if (role === 'host') {
      if (m.type === 'knock' && typeof m.id === 'string') {
        if (friend?.id === m.id) { if (!pc) call(); else if (status === 'here' && pc.connectionState !== 'connected') call(); return; } // someone you already let in, back after losing touch
        if (no.has(m.id)) { line.send({ type: 'no', to: m.id }); return; } if (friend) { line.send({ type: 'full', to: m.id }); return; }
        const fresh = knock?.id !== m.id; knock = { id: m.id, name: clean(m.name), look: look('guest', m.id), at: performance.now() }; line.send({ type: 'wait', to: m.id, name: M.name }); if (fresh) { note = ''; ring(knock); changed(); }
      }
      if (m.type === 'answer' && m.n === offer && m.id === friend?.id && pc?.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
      if (m.type === 'bye') { if (m.id === friend?.id) gone(`${called()} left.`); else if (m.id === knock?.id) { knock = null; changed(); } } return;
    }
    if (m.to === me) replied = performance.now(); if (m.to !== me && m.type !== 'bye') return; if (m.type === 'bye') { if (!m.to || m.to === me) end('The invitation was closed.'); return; }
    if (m.type === 'no') end('Not right now, they said. Maybe another time.'); if (m.type === 'full') end('Somebody else is already here on this invitation.');
    if (m.type === 'wait' && !friend) { since = performance.now(); const t = `Waiting for ${clean(m.name) || 'your friend'} to let you in.`; if (note !== t) { note = t; changed(); } }
    if (m.type === 'offer') {
      friend = { id: 'host', name: clean(m.name), look: m.look }; const mine = open(); set('joining'); mine.ondatachannel = (e) => wire(e.channel);
      try { await mine.setRemoteDescription({ type: 'offer', sdp: m.sdp }); const [t] = mine.getTransceivers(); t.direction = 'sendrecv'; if (mic) await t.sender.replaceTrack(mic.getAudioTracks()[0]); await mine.setLocalDescription(); await gathered(mine); if (pc === mine) line?.send({ type: 'answer', id: me, n: m.n, sdp: mine.localDescription.sdp }); } catch (e) { if (pc === mine) { hang(); set('lost'); } console.warn(e); }
    }
  }
  return M;
}
