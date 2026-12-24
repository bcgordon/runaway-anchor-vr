import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css';
import { link, tidy, pretty, whole, memory, gathered, ICE } from './link.js';

// The page you open on the Mac. It sends the screen you pick to the computer in the VR office, and nothing else: nobody can click or type on the Mac through it.
const $ = (id) => document.getElementById(id), saved = memory('runaway-anchor-office'), say = (t) => { $('status').textContent = t; };
let stream = null, line = null, pc = null, offer = 0, code = '';
$('code').value = saved.get() ? pretty(saved.get()) : '';
$('code').addEventListener('input', () => { const c = tidy($('code').value); $('code').value = c.length > 4 ? pretty(c) : c; });
if (!navigator.mediaDevices?.getDisplayMedia) { $('share').disabled = true; say('This browser can’t share a screen. Open this page on your Mac, in Chrome.'); }

const show = (on) => { $('share').hidden = on; $('stop').hidden = !on; $('code').disabled = on; };
function hang() { const old = pc; pc = null; if (old) { old.onconnectionstatechange = null; old.close(); } }
function stop(t = 'Stopped. Nothing is being shared.') { const l = line; line = null; hang(); stream?.getTracks().forEach((k) => k.stop()); stream = null; if (l) l.send({ type: 'bye' }).finally(() => setTimeout(() => l.close(), 300)); show(false); say(t); }
async function send() { // offer the picture to the headset
  hang(); const mine = pc = new RTCPeerConnection(ICE), [track] = stream.getVideoTracks(), tr = mine.addTransceiver(track, { direction: 'sendonly', streams: [stream] }), id = ++offer;
  const rank = (c) => ['video/VP9', 'video/H264', 'video/AV1', 'video/VP8'].indexOf(c.mimeType) + 1 || 9; try { tr.setCodecPreferences(RTCRtpSender.getCapabilities('video').codecs.sort((a, b) => rank(a) - rank(b))); } catch { /* the browser's own order will do */ } // VP9 keeps small text sharp, and the headset has a chip for it
  mine.onconnectionstatechange = () => { if (pc !== mine) return; if (mine.connectionState === 'connected') { saved.set(code); say('This screen is on the office computer. Leave this tab open.'); } if (mine.connectionState === 'failed') { hang(); say('Lost the headset. It will reconnect when you are back in the office.'); } };
  await mine.setLocalDescription(); await gathered(mine); if (pc !== mine) return; line?.send({ type: 'offer', id, sdp: mine.localDescription.sdp });
  const p = tr.sender.getParameters(); if (p.encodings?.[0]) { p.encodings[0].maxBitrate = 12e6; p.degradationPreference = 'maintain-resolution'; tr.sender.setParameters(p).catch(() => {}); }
}
$('form').addEventListener('submit', async (e) => {
  e.preventDefault(); if (stream) return; code = tidy($('code').value); if (!whole(code)) { say('Type the eight letters and numbers on the office computer.'); $('code').focus(); return; }
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1200 }, frameRate: { max: 30 } }, audio: false, selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'include' }); } catch (x) { say(x.name === 'NotAllowedError' ? 'Nothing was shared. If the Mac blocked it, turn on Chrome in System Settings, Privacy & Security, Screen & System Audio Recording, then open Chrome again.' : 'The screen could not be shared. Try again.'); return; }
  const [track] = stream.getVideoTracks(); track.contentHint = 'detail'; track.addEventListener('ended', () => stop()); show(true); say('Looking for the headset. Go into the office and press Connect my Mac.');
  const mine = line = link(code, 'mac', { state(s) { if (line !== mine) return; if (s === 'on' && !pc) send(); if (pc?.connectionState === 'connected') return; if (s === 'off') say('Can’t reach the service that introduces the two. Trying again…'); if (s === 'taken') stop('This code is already sharing from another tab.'); }, async heard(m) { if (line !== mine) return; if (m.type === 'here' && pc?.connectionState !== 'connected' && pc?.connectionState !== 'connecting') send(); if (m.type === 'answer' && m.id === offer && pc?.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {}); if (m.type === 'bye') stop('Put away from the office.'); } });
});
$('stop').addEventListener('click', () => stop());
addEventListener('pagehide', () => line?.send({ type: 'bye' }));
