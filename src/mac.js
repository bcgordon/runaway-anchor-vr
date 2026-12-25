import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css'; import '@fontsource/lato/latin-900.css';
import { link, tidy, pretty, whole, memory, gathered, routes, farewell, ICE } from './link.js';

// The page you open on the Mac. It sends the screen you pick to the computer in the VR office, and nothing else: nobody can click or type on the Mac through it.
const $ = (id) => document.getElementById(id), saved = memory('runaway-anchor-office'), say = (t) => { $('status').textContent = t; };
let stream = null, line = null, pc = null, channel = null, code = '', timer = 0, quiet = 0, facts = {};
$('code').value = saved.get() ? pretty(saved.get()) : '';
$('code').addEventListener('input', () => { const c = tidy($('code').value); $('code').value = c.length > 4 ? pretty(c) : c; });
if (!navigator.mediaDevices?.getDisplayMedia) { $('share').disabled = true; say('This browser can’t share a screen. Open this page on your Mac, in Chrome.'); }

const show = (on) => { $('share').hidden = on; $('stop').hidden = !on; $('code').disabled = on; }, help = (on) => { $('help').hidden = !on; };
// What has happened so far, for when it doesn't work. No addresses and no code, so it is safe to copy into a message.
const note = (f) => { Object.assign(facts, f); $('details').textContent = Object.entries(facts).map(([k, v]) => `${k}: ${v}`).join(' · '); };
function hang() { clearTimeout(timer); const old = pc; pc = null; channel = null; if (old) { old.onconnectionstatechange = null; old.close(); } }
function stop(t = 'Stopped. Nothing is being shared.') { clearTimeout(timer); clearTimeout(quiet); line?.close(); line = null; const old = pc; pc = null; farewell(old, channel); channel = null; stream?.getTracks().forEach((k) => k.stop()); stream = null; help(false); show(false); say(t); }

// Offers the picture to the headset, again and again until it answers: it may be in another room, or asleep.
async function offer() {
  hang(); if (!line) return; const mine = pc = new RTCPeerConnection(ICE), via = channel = mine.createDataChannel('code'), [track] = stream.getVideoTracks(), tr = mine.addTransceiver('video', { direction: 'sendonly' }); mine.name = `mc_${crypto.randomUUID().replace(/-/g, '')}`; let was = false;
  const rank = (c) => ['video/VP9', 'video/H264', 'video/AV1', 'video/VP8'].indexOf(c.mimeType) + 1 || 9; try { tr.setCodecPreferences(RTCRtpSender.getCapabilities('video').codecs.sort((a, b) => rank(a) - rank(b))); } catch { /* the browser's own order will do */ } // VP9 keeps small text sharp, and the headset has a chip for it
  const lost = () => {
    if (pc !== mine) return; hang(); timer = setTimeout(offer, 1500);
    if (was) { note({ Result: 'lost' }); say('Lost the headset. It will reconnect when you are back at the office computer or the captain’s table.'); } else { note({ Result: 'no way through' }); help(true); say('Found the headset, but this Mac can’t reach it. Still trying.'); }
  };
  mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') lost(); }; via.addEventListener('close', lost);
  mine.answered = async (sdp) => {
    clearTimeout(timer); timer = setTimeout(lost, 15000); clearTimeout(quiet); if (facts.Headset !== 'found') say('Found the headset. Connecting…'); note({ Headset: 'found', 'Headset offers': routes(sdp), Result: 'trying' });
    try {
      await mine.setRemoteDescription({ type: 'answer', sdp }); await line.prove(mine, via); if (pc !== mine) return; clearTimeout(timer); was = true;
      via.addEventListener('message', (e) => { if (e.data === 'bye' && pc === mine) stop('Put away in the headset.'); });
      await tr.sender.replaceTrack(track); const p = tr.sender.getParameters(); if (p.encodings?.[0]) { p.encodings[0].maxBitrate = 12e6; p.degradationPreference = 'maintain-resolution'; tr.sender.setParameters(p).catch(() => {}); }
      saved.set(code); help(false); note({ Result: 'connected' }); say('This screen is in the Runaway Anchor. Leave this tab open.');
    } catch { lost(); }
  };
  await mine.setLocalDescription(); await gathered(mine); if (pc !== mine) return; note({ 'This Mac offers': routes(mine.localDescription.sdp) }); line.send(mine.localDescription, mine.name); timer = setTimeout(offer, 6000);
}
$('form').addEventListener('submit', async (e) => {
  e.preventDefault(); if (stream) return; code = tidy($('code').value); if (!whole(code)) { say('Type the eight letters and numbers you see in the headset.'); $('code').focus(); return; }
  try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1200 }, frameRate: { max: 30 } }, audio: false, selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'include' }); } catch (x) { say(x.name === 'NotAllowedError' ? 'Nothing was shared. If the Mac blocked it, turn on Chrome in System Settings, Privacy & Security, Screen & System Audio Recording, then open Chrome again.' : 'The screen could not be shared. Try again.'); return; }
  const [track] = stream.getVideoTracks(); track.contentHint = 'detail'; track.addEventListener('ended', () => stop()); show(true); help(false); facts = {}; note({ Service: 'not yet', Headset: 'not yet' }); say('Looking for the headset. In the office, press Connect my Mac. In the bar, sit at the captain’s table and press Work on my Mac.');
  quiet = setTimeout(() => { if (facts.Service === 'reached') say('No headset is answering to this code yet. Check that the screen in the headset shows the same code. The headset sleeps when you take it off, so put it back on.'); }, 20000);
  const mine = line = link(code, 'mac', {
    state(s) { if (line !== mine) return; if (s === 'taken') { stop('This code is already sharing from another tab.'); return; } note({ Service: s === 'on' ? 'reached' : 'not reached' }); if (pc?.connectionState === 'connected') return; if (s === 'on') offer(); else say('Can’t reach the service that introduces the two. Trying again…'); },
    heard(m) { if (line === mine && m.connectionId === pc?.name && pc.signalingState === 'have-local-offer') pc.answered(m.sdp.sdp); },
  });
});
$('stop').addEventListener('click', () => stop());
