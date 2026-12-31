import { ring } from './ring.js'; import { pack, unpack, after } from './packet.js'; import { newCode, tidy, whole, memory, gathered, ICE } from '../link.js'; import { known, CREW } from '../looks.js';

// Up to twenty people in one room. Whoever invites holds the party: everybody has one connection, to them, and what anybody says, does or plays goes there and is handed on to the rest.
// On the island friends are linked straight to each other. With twenty that would be 190 connections, and each headset would send its voice nineteen times; this way each has one, and only the one who holds the party does more. A computer on a good connection does it best, so it can hold the party without anybody standing there for it (keeper).
// Nothing needs an account or a server of ours: PeerJS makes the introductions (src/oym/ring.js), and the rest is WebRTC, always encrypted. Whoever holds the party does pass on, and so could hear, what is said. Nothing is recorded.
export const LONG = 10, SEATS = 20; // SEATS: how many at most, with whoever holds it
const NAME = memory('runaway-anchor-name'), CALL = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 24); // the same name and look as in the other rooms
const BEAT = 20, POSES = 4, SPEAK = 6, HOLD = 260, SILENT = 12000, ASLEEP = 45000, WORDS = 130000; // BEAT: how often what has come in goes out again, in ms; POSES: every so many beats, where everybody is. SPEAK: how many are heard at once, the loudest, and HOLD: how long after a word they keep their turn. SILENT and ASLEEP: how long nothing may come from the host, or from a guest whose headset is off, before they are lost. WORDS: the longest message
const HEAR = 1, TALK = 2, hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (v) => v.toString(16).padStart(2, '0')).join('');
const kept = { get() { try { return JSON.parse(sessionStorage.getItem('oym-party')) || {}; } catch { return {}; } }, set(v) { try { v ? sessionStorage.setItem('oym-party', JSON.stringify(v)) : sessionStorage.removeItem('oym-party'); } catch { /* then a refresh ends it */ } } };
// A clock that goes on ticking when the page is behind another one, where the ordinary ones nearly stop
export function ticker(f) { try { const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${BEAT})`], { type: 'text/javascript' })), w = new Worker(url); w.onmessage = f; return () => { w.terminate(); URL.revokeObjectURL(url); }; } catch { const t = setInterval(f, BEAT); return () => clearInterval(t); } }

// status: idle, open (you hold a party), knocking, waiting (they have heard you), here (you are in), lost (it keeps trying)
// changed: something to show. came, went(p), dressed(p): somebody else. ring: somebody is at the door. entered: you are in. told(m, no): about the music (src/oym/listen.js). spoke(no, seq, loud, bytes): a bit of somebody's voice. mic(track): yours, or null. pose: called for where you are
export function party({ changed, came, went, dressed, ring: bell, entered, told, spoke, mic: gotMic, pose, own, inHeadset }) {
  const me = (() => { try { const k = 'oym-guest', s = sessionStorage.getItem(k) || hex(8); sessionStorage.setItem(k, s); return s; } catch { return hex(8); } })(); // the same after a refresh, so you are still you
  let role = '', status = 'idle', code = '', line = null, conn = null, talk = 0, stop = null, note = '', micNote = '', muted = false, mic = null, open = false, keeper = false, no = 0, since = 0, clock = 0, count = 0, beats = 0, last = 1, holder = '', knocks = [];
  const people = new Map(), links = new Map(), inside = new Map(), refused = new Set(), welcome = new Set(), words = new Map(); // people: everybody else here, by number. links: as the host, everyone who has reached you; inside: those who are in, by number. welcome: who has been let in before. words: what is waiting to be handed on, by who said it
  const P = {
    get role() { return role; }, get status() { return status; }, get code() { return code; }, get people() { return people; }, get no() { return no; }, get note() { return note; }, get micNote() { return micNote; }, get muted() { return muted; }, get mic() { return !!mic; }, get open() { return open; }, get keeper() { return keeper; }, get knock() { return knocks[0] || null; }, get knocks() { return knocks; }, get name() { return NAME.get(); }, get look() { return own() || (role === 'host' ? 'captain' : crew(me)); }, get holder() { return holder; },
    get in() { return status === 'open' || status === 'here'; }, get host() { return role === 'host'; }, get size() { return people.size + (keeper ? 0 : 1); }, get links() { return [...inside.values()]; }, get goods() { return conn?.goods || null; }, // goods: as a guest, the line songs come in on
    rename(s) { NAME.set(clean(s)); if (P.in) tell({ type: 'name', name: NAME.get() }); }, relook() { if (P.in) tell({ type: 'look', look: P.look }); },
    async invite({ alone = false, again = null } = {}) { if (role) return; begin('host'); keeper = alone; code = again?.code || newCode(LONG); open = !!again?.open; for (const k of again?.welcome || []) welcome.add(k); no = 0; holder = P.name; keep(); set('open'); listen(); talk = setInterval(watch, 3000); stop = ticker(beat); if (!keeper) await P.askAgain(); entered(true); },
    get resume() { const k = kept.get(); return k.code && whole(k.code, LONG) && Date.now() - k.at < 6e5 ? k : null; }, // the party this page was holding before it was refreshed
    async join(c) { c = tidy(c, LONG); if (!whole(c, LONG) || role) return false; begin('guest'); code = c; note = 'Knocking…'; set('knocking'); await Promise.race([P.askAgain(), new Promise((ok) => setTimeout(ok, 6000))]); if (role !== 'guest' || code !== c) return true; listen(); talk = setInterval(watch, 3000); return true; }, // once you may use the microphone, a browser also gives away how it can be reached on the same Wi-Fi
    letIn(l = knocks[0]) { if (l) admit(l); }, turnAway(l = knocks[0]) { if (!l) return; refused.add(l.key); refuse(l, 'no'); changed(); }, letAll(on) { open = on; keep(); if (on) for (const l of [...knocks]) admit(l); changed(); },
    mute() { muted = !muted; hearMe(); tell({ type: 'muted', muted: silent() }); changed(); }, leave(why = '') { bye(); end(why); }, async askAgain() { await askMic(); if (role) changed(); },
    tell, send, hand(l, m) { say(l, m); }, // tell: everybody else. send: one of them, or as a guest the host
    speak, // a bit of your own voice
    tick(dt) { clock += dt; if (clock < BEAT * POSES / 1000 || !P.in || keeper) return; clock = 0; const b = pack({ ...pose(), m: silent() }, ++count & 255); if (role === 'host') { mine = b; return; } const q = new Uint8Array(b.length + 1); q[0] = HEAR; q.set(b, 1); quick(conn, q); },
  };
  let mine = null; // as the host, where you are yourself
  const crew = (id) => CREW[parseInt(id.slice(0, 4), 16) % CREW.length], silent = () => muted || !mic, set = (s) => { status = s; changed(); }, card = (p) => ({ no: p.no, name: p.name, look: p.look, muted: !!p.muted }), keep = () => kept.set({ code, open, keeper, welcome: [...welcome], at: Date.now() });
  const begin = (r) => { role = r; keeper = open = muted = false; note = ''; holder = ''; knocks = []; count = 0; last = 1; since = performance.now(); refused.clear(); welcome.clear(); mine = null; };
  const say = (l, m) => { try { if (l?.proven && l.talk.readyState === 'open') l.talk.send(JSON.stringify(m)); } catch { /* it is closing anyway */ } }, quick = (l, b) => { try { if (l && !l.dead && l.now.readyState === 'open' && l.now.bufferedAmount < 24000) l.now.send(b); } catch { /* the next one will do */ } };
  function tell(m, but = -1) { if (role === 'host') { for (const [n, l] of inside) if (n !== but) say(l, m.type === 'name' || m.type === 'look' || m.type === 'muted' ? { no: 0, ...m } : m); } else say(conn, m); }
  function send(n, m) { if (role === 'host') say(inside.get(n), m); else say(conn, m); }

  // ---- the microphone
  const hearMe = () => { const t = mic?.getAudioTracks()[0]; if (t) t.enabled = !muted; };
  async function askMic() {
    if (mic?.active) return; micNote = ''; const asked = await navigator.permissions?.query({ name: 'microphone' }).then((p) => p.state, () => 'prompt') ?? 'prompt';
    if (inHeadset() && asked !== 'granted') { micNote = 'To be heard, step out of VR once and turn on your microphone on the page.'; return; } // the browser's question can't be answered from in here
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: CALL }); if (!role || keeper) { s.getTracks().forEach((t) => t.stop()); return; } mic = s; const [t] = s.getAudioTracks(); hearMe(); t.addEventListener('ended', () => { mic = null; gotMic(null); micNote = 'Your microphone went off.'; changed(); }); gotMic(t); tell({ type: 'muted', muted: silent() }); } catch { micNote = 'Your microphone is off, so you can listen but not talk.'; }
  }

  // ---- finding each other
  function listen() {
    line?.close(); const here = line = ring(code, role, { heard: (m, reply) => { if (line === here) (role === 'host' ? knocked(m, reply) : answered(m)); }, state(s, why) {
      if (line !== here) return; const lostIt = `The service that introduces people ${why === 'full' ? 'is full just now' : 'can’t be reached'}. Trying again…`; if (s === 'off' && status !== 'here') { if (note !== lostIt) { note = lostIt; changed(); } } else if (s === 'on' && /^The service/.test(note)) { note = ''; changed(); }
      if (s === 'taken') { if (performance.now() - since < 70000 && kept.get().code === code && !inside.size) { setTimeout(() => { if (line === here && role === 'host') listen(); }, 5000); return; } end('This party is already open in another window.'); return; } // after a refresh, the service takes a moment to see that the old page has gone
      if (s === 'on' && role === 'guest' && !conn) reach(); if (s === 'away' && status === 'knocking' && !conn?.proven) { note = 'Nobody is holding a party with that code right now. This keeps knocking.'; changed(); }
    } });
  }
  function watch() { // every few seconds
    const now = performance.now(); if (role === 'host') { keep(); for (const l of [...links.values()]) if (!l.proven ? now - l.at > 30000 : now - l.heard > (l.no ? ASLEEP : 90000)) lose(l); return; }
    if (conn?.proven) { if (now - conn.heard > SILENT) lose(conn); return; } if (status === 'lost' && now - since > 120000) { end('Lost the party. You can knock again with the code.'); return; }
    if (!conn) reach(); else if (conn.answered) { if (now - conn.at > 30000) lose(conn); } else if (now - conn.at > 10000) { drop(conn); conn = null; listen(); } else if (conn.hello) line?.send(conn.hello, conn.cid);
    if (status === 'knocking' && now - since > 15000 && !/^(The service|Nobody)/.test(note)) { const t = conn?.answered ? 'Found the party. Connecting…' : 'No answer yet. Check the code, and that the party is still open.'; if (note !== t) { note = t; changed(); } }
  }
  // A connection, the same at both ends: one line for words, one for movements and voices, where what is lost is lost, and one for songs, which has to wait for the others.
  function connect(cid) {
    const pc = new RTCPeerConnection({ ...ICE, bundlePolicy: 'max-bundle' }), l = { cid, pc, at: performance.now(), heard: performance.now(), proven: false, answered: false, no: 0, key: '', name: '', look: '', talk: pc.createDataChannel('talk', { negotiated: true, id: 0 }), now: pc.createDataChannel('now', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0, priority: 'high' }), goods: pc.createDataChannel('goods', { negotiated: true, id: 2, priority: 'very-low' }) }, early = []; l.now.binaryType = l.goods.binaryType = 'arraybuffer';
    const take = (d) => { if (l.dead || typeof d !== 'string' || d.length > WORDS) return; let m; try { m = JSON.parse(d); } catch { return; } l.heard = performance.now(); if (m && typeof m === 'object') (role === 'host' ? fromGuest : fromHost)(l, m); };
    l.talk.addEventListener('message', (e) => { if (l.proven) take(e.data); else if (early.length < 8) early.push(e.data); }); l.talk.addEventListener('close', () => lose(l));
    l.talk.addEventListener('open', () => { line?.prove(pc, l.talk).then(() => { if (l.dead) return; l.proven = true; l.heard = performance.now(); if (role === 'guest') { line?.close(); say(l, { type: 'hello', key: me, name: P.name, look: P.look, muted: silent() }); } early.splice(0).forEach(take); }, () => lose(l)); });
    l.now.onmessage = (e) => { if (!l.proven || l.dead || !(e.data instanceof ArrayBuffer) || e.data.byteLength < 1) return; l.heard = performance.now(); const b = new Uint8Array(e.data); if (role === 'host') { if (l.no) quickFrom(l, b); } else if (status === 'here') quickIn(b); }; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') lose(l); };
    return l;
  }
  async function reach() { // a guest asks to be connected
    const l = conn = connect(hex(8)); try { await l.pc.setLocalDescription(); await gathered(l.pc); if (l.dead) return; l.hello = l.pc.localDescription; line?.send(l.hello, l.cid); } catch (e) { console.warn(e); lose(l); }
  }
  async function answered({ sdp, connectionId: cid }) { const l = conn; if (sdp.type !== 'answer' || l?.cid !== cid || l.answered) return; l.answered = true; try { await l.pc.setRemoteDescription(sdp); } catch { lose(l); } }
  async function knocked({ sdp, connectionId: cid }, reply) { // the host answers
    if (sdp.type !== 'offer') return; const had = links.get(cid); if (had) { if (had.hello) reply(had.hello, cid); return; } if ([...links.values()].filter((l) => !l.no).length > 40) return; // asked twice, so the answer got lost
    const l = connect(cid); links.set(cid, l); try { await l.pc.setRemoteDescription(sdp); await l.pc.setLocalDescription(); await gathered(l.pc); if (l.dead) return; l.hello = l.pc.localDescription; reply(l.hello, cid); } catch { lose(l); }
  }
  const drop = (l, soon = 0) => { if (l.dead) return; l.dead = true; links.delete(l.cid); knocks = knocks.filter((k) => k !== l); if (soon) setTimeout(() => l.pc.close(), soon); else l.pc.close(); }, refuse = (l, type) => { say(l, { type }); drop(l, 400); }; // soon: long enough for a last word to get out
  function lose(l) { // it broke, or never worked
    if (l.dead) return; if (role === 'host') { const at = knocks.includes(l); drop(l); if (l.no) gone(l); else if (at) changed(); return; } if (l !== conn) { drop(l); return; }
    drop(l); conn = null; if (status === 'here' || status === 'waiting') { empty(); since = performance.now(); note = 'Lost touch with the party. Trying to get back in…'; set('lost'); } else if (l.answered && !l.proven) { note = 'You can’t reach this party from here. Some internet connections block it.'; changed(); } listen();
  }
  function empty() { for (const p of [...people.values()]) { people.delete(p.no); went(p); } }
  function end(why) { clearInterval(talk); stop?.(); stop = null; if (role === 'host') kept.set(null); empty(); for (const l of [...links.values()]) drop(l, 400); links.clear(); inside.clear(); words.clear(); if (conn) drop(conn, 400); conn = null; line?.close(); line = null; mic?.getTracks().forEach((t) => t.stop()); if (mic) gotMic(null); mic = null; micNote = ''; role = code = holder = ''; keeper = open = false; knocks = []; note = why; no = 0; set('idle'); }
  function bye() { if (role === 'host') for (const l of links.values()) say(l, { type: 'bye' }); else say(conn, { type: 'bye' }); }
  addEventListener('pagehide', () => { if (role === 'guest') bye(); }); // a host who refreshes comes back, so that is not a goodbye

  // ---- holding the party
  function admit(l) {
    if (l.no || l.dead) return; if (P.size >= SEATS) { refuse(l, 'full'); changed(); return; } for (const o of [...links.values()]) if (o !== l && o.key === l.key) { drop(o); if (o.no) gone(o); } // the same page again, after losing touch
    do last = last % 240 + 1; while (inside.has(last)); l.no = last; welcome.add(l.key); keep(); knocks = knocks.filter((k) => k !== l); const p = { no: l.no, name: l.name, look: l.look, muted: l.muted, pose: null, loud: 0 };
    say(l, { type: 'welcome', no: l.no, holder: P.name, people: [...(keeper ? [] : [{ no: 0, name: P.name, look: P.look, muted: silent() }]), ...[...people.values()].map(card)] }); tell({ type: 'came', ...card(p) }); inside.set(l.no, l); people.set(l.no, p); came(p); told({ type: 'came' }, l.no); changed();
  }
  function gone(l) { inside.delete(l.no); words.delete(l.no); const p = people.get(l.no); if (!p) return; people.delete(l.no); tell({ type: 'went', no: l.no }); told({ type: 'went' }, l.no); went(p); changed(); }
  function fromGuest(l, m) {
    if (m.type === 'hello' && !l.key && typeof m.key === 'string' && /^[0-9a-f]{16}$/.test(m.key)) {
      Object.assign(l, { key: m.key, name: clean(m.name) || 'A friend', look: known(m.look) || crew(m.key), muted: m.muted === true }); if (refused.has(l.key)) { refuse(l, 'no'); return; } if (open || welcome.has(l.key)) { admit(l); return; }
      for (const o of [...knocks]) if (o.key === l.key) drop(o); knocks.push(l); say(l, { type: 'wait', name: P.name }); bell(l); changed(); return;
    }
    if (m.type === 'bye') { const n = l.no; drop(l); if (n) gone(l); else changed(); return; } const p = people.get(l.no); if (!p) return;
    if (about(p, m)) { tell({ ...m, no: l.no, ...(m.type === 'name' && { name: p.name }) }, l.no); return; } told(m, l.no);
  }
  function about(p, m) { // something about somebody
    if (m.type === 'name') p.name = clean(m.name) || p.name; else if (m.type === 'muted') p.muted = m.muted === true; else if (m.type === 'look' && known(m.look)) { p.look = m.look; dressed(p); } else return false; changed(); return true;
  }
  function moved(p, b, at) { const q = unpack(b, at); if (!q) return 0; if (!p) return q.size; if (!p.pose || after(q.n, p.pose.n) || performance.now() - p.pose.at > 1500) { p.pose = Object.assign(q, { at: performance.now() }); p.raw = b.slice(at, at + q.size); p.fresh = true; } return q.size; }
  function quickFrom(l, b) { if (b[0] === HEAR) moved(people.get(l.no), b, 1); else if (b[0] === TALK && b.length > 4 && b.length < 700) hand(l.no, b.subarray(1)); }
  const quiet = (now) => { for (const [n, w] of words) if (now - w.at > HOLD) words.delete(n); };
  function hand(n, b) { // b: which bit it is (two bytes), how loud, and the sound. Only the loudest few go on to the others; if more talk at once, nobody could follow it anyway
    const now = performance.now(), loud = b[2]; quiet(now); let w = words.get(n); if (!w) { if (words.size >= SPEAK) { const [low, o] = [...words].reduce((a, c) => (c[1].loud < a[1].loud ? c : a)); if (loud < o.loud * 1.5 + 8) return; words.delete(low); } words.set(n, w = { bits: [], loud, at: now }); }
    w.at = now; w.loud = w.loud * .9 + loud * .1; w.bits.push(b.slice()); if (n) heardFrom(n, b);
  }
  function speak(seq, loud, sound) { if (muted) return; const b = new Uint8Array(sound.length + 3); b[0] = seq & 255; b[1] = seq >> 8 & 255; b[2] = loud; b.set(sound, 3); if (role === 'host') { hand(0, b); return; } const q = new Uint8Array(b.length + 1); q[0] = TALK; q.set(b, 1); if (status === 'here') quick(conn, q); }
  const heardFrom = (n, b) => { const p = people.get(n); if (!p || b.length < 4) return; p.loud = b[2] / 255; p.spoke = performance.now(); if (!keeper) spoke(n, b[0] | b[1] << 8, p.loud, b.subarray(3)); };
  function beat() { // what has come in goes out to everyone it wasn't from
    if (role !== 'host') return; beats++; const said = [...words].filter(([, w]) => w.bits.length); if (said.length) { for (const [n, l] of inside) quick(l, bundle(said.filter(([k]) => k !== n))); for (const [, w] of said) w.bits.length = 0; }
    if (beats % POSES) return; const all = [...people.values()].filter((p) => p.raw && (p.fresh || beats % 50 === 0)).map((p) => [p.no, p.raw]); if (mine) all.push([0, mine]); for (const p of people.values()) p.fresh = false;
    for (const [n, l] of inside) { const some = all.filter(([k]) => k !== n), b = new Uint8Array(some.reduce((s, [, r]) => s + r.length + 1, 1)); if (b.length < 2 && beats % 50) continue; b[0] = HEAR; let at = 1; for (const [k, r] of some) { b[at] = k; b.set(r, at + 1); at += r.length + 1; } quick(l, b); } // with nothing to tell, a word now and then, so they know it is still there
  }
  function bundle(said) { const n = said.reduce((s, [, w]) => s + w.bits.reduce((a, b) => a + b.length + 3, 0), 1), b = new Uint8Array(n); b[0] = TALK; let at = 1; for (const [k, w] of said) for (const s of w.bits) { b[at] = k; b[at + 1] = s.length & 255; b[at + 2] = s.length >> 8; b.set(s, at + 3); at += s.length + 3; } return b; }

  // ---- being a guest
  function quickIn(b) {
    let at = 1; if (b[0] === HEAR) while (at < b.length) { const n = moved(people.get(b[at]), b, at + 1); if (!n) return; at += n + 1; }
    else if (b[0] === TALK) while (at + 3 < b.length) { const n = b[at + 1] | b[at + 2] << 8; heardFrom(b[at], b.subarray(at + 3, at + 3 + n)); at += n + 3; }
  }
  const add = (q) => { if (!q || !Number.isInteger(q.no) || q.no < 0 || q.no > 255 || q.no === no || people.size >= SEATS) return; const p = { no: q.no, name: clean(q.name) || 'A friend', look: known(q.look) || 'reader', muted: q.muted === true, pose: null, loud: 0 }; people.set(p.no, p); came(p); };
  function fromHost(l, m) {
    if (l !== conn) return; if (m.type === 'bye') { end('The party has ended.'); return; } if (m.type === 'no') { end('Not right now, they said. Maybe another time.'); return; } if (m.type === 'full') { end(`The room is full. ${SEATS} is the most it holds.`); return; }
    if (m.type === 'wait') { holder = clean(m.name); note = `Waiting for ${holder || 'the host'} to let you in.`; set('waiting'); return; }
    if (m.type === 'welcome' && status !== 'here' && Number.isInteger(m.no) && Array.isArray(m.people)) { const back = status === 'lost'; no = m.no; holder = clean(m.holder); note = ''; status = 'here'; m.people.slice(0, SEATS).forEach(add); changed(); entered(false, back); return; }
    if (status !== 'here') return; if (m.type === 'came') { add(m); changed(); return; } const p = Number.isInteger(m.no) ? people.get(m.no) : null; if (m.type === 'went') { if (p) { people.delete(p.no); went(p); changed(); } return; } if (p && about(p, m)) return; told(m, 0);
  }
  return P;
}
