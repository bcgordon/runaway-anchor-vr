import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css';
import { link, tidy, pretty, whole, memory, gathered, routes, farewell, ICE } from './link.js';

// The page you open on the Mac. It sends the screen you pick to the computer in the VR office, and nothing else: nobody can click or type on the Mac through it.
// If you put it on the big screen in the bar and press Share there (src/meeting.js), this page sends it to those people too, each over a connection of their own. The headset says who, and passes on what is needed to connect them. Without a word from it nobody else is sent anything, and when it goes, so do they.
const $ = (id) => document.getElementById(id), saved = memory('runaway-anchor-office'), say = (t) => { $('status').textContent = t; };
const MOST = 4, SLOW = 12, RATE = 3e6, viewers = new Map(); // viewers: the others who can see it, by number. SLOW: pictures a second for them, and RATE bits, so that four fit through an ordinary home connection. A page of text needs little of either
let stream = null, line = null, pc = null, channel = null, code = '', timer = 0, quiet = 0, facts = {};
$('code').value = saved.get() ? pretty(saved.get()) : '';
$('code').addEventListener('input', () => { const c = tidy($('code').value); $('code').value = c.length > 4 ? pretty(c) : c; });
if (!navigator.mediaDevices?.getDisplayMedia) { $('share').disabled = true; say('This browser can’t share a screen. Open this page on your Mac, in Chrome.'); }

const show = (on) => { $('share').hidden = on; $('stop').hidden = !on; $('code').disabled = on; }, help = (on) => { $('help').hidden = !on; };
// What has happened so far, for when it doesn't work. No addresses and no code, so it is safe to copy into a message.
const note = (f) => { Object.assign(facts, f); $('details').textContent = Object.entries(facts).map(([k, v]) => `${k}: ${v}`).join(' · '); };
function cut(n) { const v = viewers.get(n); viewers.delete(n); if (v) { v.pc.onconnectionstatechange = null; v.pc.close(); } }
const cutAll = () => [...viewers.keys()].forEach(cut);
function hang() { clearTimeout(timer); cutAll(); const old = pc; pc = null; channel = null; if (old) { old.onconnectionstatechange = null; old.close(); } }
function stop(t = 'Stopped. Nothing is being shared.') { clearTimeout(timer); clearTimeout(quiet); cutAll(); line?.close(); line = null; const old = pc; pc = null; farewell(old, channel); channel = null; stream?.getTracks().forEach((k) => k.stop()); stream = null; help(false); show(false); say(t); }

const rank = (c) => ['video/VP9', 'video/H264', 'video/AV1', 'video/VP8'].indexOf(c.mimeType) + 1 || 9, sharp = (tr) => { try { tr.setCodecPreferences(RTCRtpSender.getCapabilities('video').codecs.sort((a, b) => rank(a) - rank(b))); } catch { /* the browser's own order will do */ } }; // VP9 keeps small text sharp, and the headset has a chip for it
const most = (tr, rate, slow) => { const p = tr.sender.getParameters(); if (!p.encodings?.[0]) return; p.encodings[0].maxBitrate = rate; if (slow) p.encodings[0].maxFramerate = slow; p.degradationPreference = 'maintain-resolution'; tr.sender.setParameters(p).catch(() => {}); };
const count = () => { const n = [...viewers.values()].filter((v) => v.on).length; say(n ? `Shared: ${n} ${n > 1 ? 'others' : 'other'} can see this screen too, until you press Stop sharing in the headset.` : 'This screen is in the Runaway Anchor. Leave this tab open.'); };
// The others, once you have pressed Share in the bar. m.n is the number the headset gives each try
async function told(m, via) {
  if (m.do === 'none') cutAll(); if (m.do === 'close') cut(m.n); if (m.do === 'answer') { const v = viewers.get(m.n); if (v?.pc.signalingState === 'have-local-offer' && typeof m.sdp === 'string') await v.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).then(() => most(v.tr, RATE, SLOW), () => v.lost()); }
  if (m.do !== 'open' || !Number.isInteger(m.n) || viewers.has(m.n) || viewers.size >= MOST) { count(); return; }
  const p = new RTCPeerConnection(ICE), v = { pc: p, on: false, tr: p.addTransceiver(stream.getVideoTracks()[0], { direction: 'sendonly' }), lost() { if (viewers.get(m.n) !== v) return; cut(m.n); try { via.send(JSON.stringify({ type: 'viewer', do: 'failed', n: m.n })); } catch { /* the headset has gone too */ } count(); } }; viewers.set(m.n, v); sharp(v.tr);
  p.onconnectionstatechange = () => { if (p.connectionState === 'connected') { v.on = true; count(); } if (p.connectionState === 'failed') v.lost(); };
  try { await p.setLocalDescription(); await gathered(p); if (viewers.get(m.n) === v) via.send(JSON.stringify({ type: 'viewer', do: 'offer', n: m.n, sdp: p.localDescription.sdp })); } catch { v.lost(); }
}

// Offers the picture to the headset, again and again until it answers: it may be in another room, or asleep.
async function offer() {
  hang(); if (!line) return; const mine = pc = new RTCPeerConnection(ICE), via = channel = mine.createDataChannel('code'), [track] = stream.getVideoTracks(), tr = mine.addTransceiver('video', { direction: 'sendonly' }); mine.name = `mc_${crypto.randomUUID().replace(/-/g, '')}`; let was = false;
  sharp(tr);
  const lost = () => {
    if (pc !== mine) return; hang(); timer = setTimeout(offer, 1500);
    if (was) { note({ Result: 'lost' }); say('Lost the headset. It will reconnect when you are back at the office computer, the captain’s table or the big screen in the bar.'); } else { note({ Result: 'no way through' }); help(true); say('Found the headset, but this Mac can’t reach it. Still trying.'); }
  };
  mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') lost(); }; via.addEventListener('close', lost);
  mine.answered = async (sdp) => {
    clearTimeout(timer); timer = setTimeout(lost, 15000); clearTimeout(quiet); if (facts.Headset !== 'found') say('Found the headset. Connecting…'); note({ Headset: 'found', 'Headset offers': routes(sdp), Result: 'trying' });
    try {
      await mine.setRemoteDescription({ type: 'answer', sdp }); await line.prove(mine, via); if (pc !== mine) return; clearTimeout(timer); was = true;
      via.addEventListener('message', (e) => { if (pc !== mine) return; if (e.data === 'bye') { stop('Put away in the headset.'); return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (m?.type === 'viewer') told(m, via); });
      await tr.sender.replaceTrack(track); most(tr, 12e6); via.send('{"type":"mac","can":["viewer"]}');
      saved.set(code); help(false); note({ Result: 'connected' }); count();
    } catch { lost(); }
  };
  await mine.setLocalDescription(); await gathered(mine); if (pc !== mine) return; note({ 'This Mac offers': routes(mine.localDescription.sdp) }); line.send(mine.localDescription, mine.name); timer = setTimeout(offer, 6000);
}
$('form').addEventListener('submit', async (e) => {
  e.preventDefault(); if (stream) return; code = tidy($('code').value); if (!whole(code)) { say('Type the eight letters and numbers you see in the headset.'); $('code').focus(); return; }
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1200 }, frameRate: { max: 30 } }, audio: false, selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'include' }); } catch (x) { say(x.name === 'NotAllowedError' ? 'Nothing was shared. If the Mac blocked it, turn on Chrome in System Settings, Privacy & Security, Screen & System Audio Recording, then open Chrome again.' : 'The screen could not be shared. Try again.'); return; }
  const [track] = stream.getVideoTracks(); track.contentHint = 'detail'; track.addEventListener('ended', () => stop()); show(true); help(false); facts = {}; note({ Service: 'not yet', Headset: 'not yet' }); say('Looking for the headset. In the office, press Connect my Mac. In the bar, press My Mac under the big screen, or sit at the captain’s table and press Work on my Mac.');
  quiet = setTimeout(() => { if (facts.Service === 'reached') say('No headset is answering to this code yet. Check that the screen in the headset shows the same code. The headset sleeps when you take it off, so put it back on.'); }, 20000);
  const mine = line = link(code, 'mac', {
    state(s) { if (line !== mine) return; if (s === 'taken') { stop('This code is already sharing from another tab.'); return; } note({ Service: s === 'on' ? 'reached' : 'not reached' }); if (pc?.connectionState === 'connected') return; if (s === 'on') offer(); else say('Can’t reach the service that introduces the two. Trying again…'); },
    heard(m) { if (line === mine && m.connectionId === pc?.name && pc.signalingState === 'have-local-offer') pc.answered(m.sdp.sdp); },
  });
});
$('stop').addEventListener('click', () => stop());
