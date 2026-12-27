import { link, tidy, pretty, whole, gathered, farewell, ICE, TEXTS } from '../src/link.js';

// What the Text Lamp window on the Mac shows, and its connection to the lantern in the den (src/textlamp.js). main.swift, around it, watches for new messages and says so by calling lamp.ring().
// The headset does the asking, so all day this only waits. The one thing it ever sends is the word 'ring'.
const $ = (id) => document.getElementById(id), mac = (m) => window.webkit?.messageHandlers?.mac?.postMessage(m), HELD = 600000; // HELD: a text that came while the lantern wasn't there still lights it if it comes within this many ms
let code = '', line = null, pc = null, channel = null, live = false, held = 0, timer = 0;
const says = (t, good = false) => { $('lampsays').textContent = t; $('lamp').classList.toggle('good', good); $('try').hidden = !good; };
const WAIT = 'Waiting for the headset. It connects by itself when you are in the den.';

function hang(t) { clearTimeout(timer); const old = pc; pc = channel = null; if (old) { old.onconnectionstatechange = null; old.close(); } if (live) { live = false; mac({ live: false }); } if (t) says(t); }
async function offered(m) { // the headset has asked
  if (live && pc?.connectionState === 'connected') return; hang(); const mine = pc = new RTCPeerConnection(ICE), by = line, lost = () => { if (pc === mine) hang(WAIT); }, stuck = () => { if (pc === mine) hang('Found the headset, but this Mac can’t reach it. Check that both are on the same Wi-Fi, and that Text Lamp is on in System Settings, Privacy & Security, Local Network.'); };
  mine.onconnectionstatechange = () => { if (mine.connectionState === 'failed') (live ? lost : stuck)(); }; timer = setTimeout(stuck, 15000);
  mine.ondatachannel = async ({ channel: via }) => {
    if (channel || pc !== mine) return; channel = via; via.addEventListener('close', lost); via.addEventListener('message', (e) => { if (e.data === 'bye') lost(); });
    try { await by.prove(mine, via); } catch { if (pc === mine) hang('Something answered that didn’t know the code. Still waiting for the headset.'); return; } if (pc !== mine) return;
    clearTimeout(timer); live = true; mac({ live: true, code }); says('Connected. The lantern lights up when a text comes.', true); if (held && Date.now() - held < HELD) via.send('ring'); held = 0;
  };
  try { await mine.setRemoteDescription({ type: 'offer', sdp: m.sdp.sdp }); await mine.setLocalDescription(); await gathered(mine); if (pc === mine) by.send(mine.localDescription, m.connectionId); } catch (e) { console.warn(e); lost(); }
}
function start(c) {
  code = c; $('code').value = pretty(c); $('code').disabled = true; $('start').hidden = true; $('forget').hidden = false; says(WAIT);
  const mine = line = link(c, 'mac', { pair: TEXTS, heard: (m) => { if (line === mine) offered(m); }, state(s) { if (line !== mine || live) return; says(s === 'on' ? WAIT : s === 'taken' ? 'This code is already in use by another copy of Text Lamp.' : 'Can’t reach the service that introduces the two. Trying again…'); } });
}
$('code').addEventListener('input', () => { const c = tidy($('code').value); $('code').value = c.length > 4 ? pretty(c) : c; });
$('form').addEventListener('submit', (e) => { e.preventDefault(); const c = tidy($('code').value); if (!whole(c)) { says('Type the eight letters and numbers you see in the den.'); $('code').focus(); return; } start(c); });
$('forget').addEventListener('click', () => { const old = pc, was = channel; pc = null; farewell(old, was); hang(); line?.close(); line = null; mac({ code: '' }); $('code').disabled = false; $('code').value = ''; $('start').hidden = false; $('forget').hidden = true; says('Press the green lantern on the rug in the den, and type the code you see there.'); $('code').focus(); });
$('allow').addEventListener('click', () => mac({ settings: true }));
const ring = () => { if (live && channel?.readyState === 'open') channel.send('ring'); else held = Date.now(); }; $('try').addEventListener('click', ring);

window.lamp = {
  ring, begin(c) { if (whole(c)) start(c); else $('code').focus(); },
  // can: whether macOS lets it see the messages. last: when the last one came, in words
  texts(can, last) { $('texts').classList.toggle('good', can); $('allow').hidden = can; $('textsays').textContent = can ? `Watching for new ones. ${last ? `The last one reached this Mac ${last}.` : 'None has reached this Mac yet.'}` : 'macOS doesn’t let Text Lamp see when a message comes. Turn on Text Lamp under Full Disk Access, then quit Text Lamp and open it again.'; },
};
mac({ ready: true });
