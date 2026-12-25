import '@fontsource/lato/latin-400.css'; import '@fontsource/lato/latin-700.css';
import * as THREE from 'three';
import { panel, INK } from '../panel.js';
import { gameConsole, cartridge, isGame, W, H, CROP } from './console.js';
import { NAMES, paired, fromPad, fromTouch, keyboard, swapped } from './pads.js';

// The controller test, at /pad.html. Nothing links to it. It answers one question: do a Bluetooth controller's buttons still reach a web page during a visit in VR?
const $ = (id) => document.getElementById(id), say = (t) => { $('say').textContent = t; }, keys = keyboard();
const found = { flat: null, vr: null, vrTried: false, touch: false, flatKeys: 0, vrKeys: 0, seen: new Set(), low: 999, slow: 0, sound: '' };
let swap = false, ctx = null, tv = null, view = null, mine = null;
try { swap = localStorage.getItem('runaway-anchor-swap') === '1'; } catch { /* a private window */ } $('swap').setAttribute('aria-pressed', swap);

const listed = (down) => NAMES.filter(([b]) => down & b).map(([, n]) => n).join(', ');
// What is down right now, and where it came from. `raw` is each button by its number, for controllers this page doesn't know how to read.
function hands(session) {
  let pad = 0, raw = [], name = ''; for (const p of paired()) { const down = p.buttons.flatMap((b, i) => (b.pressed ? [i] : [])), way = fromPad(p); if (!name || down.length || way) name = p.id; raw.push(...down); pad |= way; }
  const touch = fromTouch(session?.inputSources), used = pad || raw.length;
  if (used) { const k = session ? 'vr' : 'flat'; if (!found[k]) { found[k] = name; answer(); } } if (touch && session && !found.touch) { found.touch = true; answer(); }
  return { pad, touch, name, raw, down: (swap ? swapped(pad) : pad) | touch | keys.down };
}

function answer() {
  $('flat').textContent = found.flat ? `On this page: yes, the buttons arrive (${found.flat}).` : 'On this page: nothing yet.';
  $('inside').textContent = found.vr ? 'In VR: yes, the buttons arrive.' : found.vrKeys ? 'In VR: yes, but as a keyboard.' : found.vrTried ? 'In VR: nothing arrived from a Bluetooth controller.' : 'In VR: not tried yet.';
  const bits = [found.touch && 'headset controllers work the game', found.flatKeys && `${found.flatKeys} keys on the page`, found.vrKeys && `${found.vrKeys} keys in VR`, found.high && `${found.low} to ${found.high} pictures a second in VR`, tv?.spent && `${found.slow.toFixed(1)} ms for a game frame`, found.seen.size && `visit was ${[...found.seen].join(', ')}`, ctx && `sound ${ctx.state}`, found.trouble]; $('details').textContent = bits.filter(Boolean).join(' · ');
}
$('copy').onclick = async () => { const t = [...$('answer').children].map((p) => p.textContent).filter(Boolean).join('\n'); try { await navigator.clipboard.writeText(t); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Could not copy. Read it out instead'; } setTimeout(() => { $('copy').textContent = 'Copy the answer'; }, 2500); };

// ---- the TV on the page
const g = $('screen').getContext('2d'), image = g.createImageData(W, H);
const picture = (px) => { if (view?.xr.isPresenting) return; image.data.set(px); g.putImageData(image, 0, -CROP); };
$('on').onclick = async () => {
  $('on').disabled = true; say('Warming up…');
  try {
    ctx = new AudioContext(); await ctx.resume(); tv = gameConsole({ onPicture: picture, onTrouble: (t) => { say(`That game stopped: ${t}`); } }); await tv.plug(ctx);
    mine = await cartridge.get().catch(() => null); if (mine) play(mine); else await home(); $('on').hidden = true; $('swap').hidden = $('games').hidden = false; ready();
  } catch (e) { $('on').disabled = false; say(`The TV didn’t start: ${e.message}`); }
};
const play = ({ name, bytes }) => { tv.insert(bytes); $('house').hidden = false; say(`Playing ${name}.`); }, home = async () => { await tv.insertHouse(); $('house').hidden = true; say('Playing the house cartridge.'); };
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return; const bytes = await f.arrayBuffer(); if (!isGame(new Uint8Array(bytes))) { say('That isn’t a game file this TV can play. Look for one ending in .nes. If it is a .zip, open it first.'); return; }
  mine = { name: f.name.replace(/\.nes$/i, ''), bytes }; await cartridge.set(mine.name, bytes).catch(() => {}); play(mine);
};
$('house').onclick = async () => { mine = null; await cartridge.forget().catch(() => {}); home(); };
$('swap').onclick = () => { swap = !swap; $('swap').setAttribute('aria-pressed', swap); $('swap').textContent = swap ? 'A and B are swapped' : 'Swap A and B'; try { localStorage.setItem('runaway-anchor-swap', swap ? '1' : '0'); } catch { /* a private window */ } };
if (swap) $('swap').textContent = 'A and B are swapped';

let counted = 0; function step(t, session) { const h = hands(session); if (keys.count !== counted) { found[session ? 'vrKeys' : 'flatKeys'] += keys.count - counted; counted = keys.count; answer(); } tv?.tick(performance.now(), h.down); if (tv?.spent) found.slow = Math.max(tv.spent, found.slow * .999); return h; }
(function page(t) { requestAnimationFrame(page); if (view?.xr.isPresenting) return; const h = step(t, null); $('who').textContent = h.name || (keys.count ? 'a keyboard' : 'none yet'); $('now').textContent = listed(h.down) || (h.raw.length ? `button ${h.raw.join(', ')}` : keys.count && keys.last ? `nothing (last key: ${keys.last})` : 'nothing'); })(0);

// ---- the same TV in VR
async function ready() { const can = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false); $('vr').disabled = !can; $('vr').textContent = can ? 'Go into VR' : 'VR needs a headset browser'; }
function room() {
  const r = view = new THREE.WebGLRenderer({ antialias: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .05, 30), add = (geo, c, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  r.xr.enabled = true; scene.background = new THREE.Color(0x0b1620); add(new THREE.CircleGeometry(4, 48).rotateX(-Math.PI / 2), 0x16283a, 0, 0, 0); add(new THREE.BoxGeometry(1.2, .7, .5), 0x4a2e1e, 0, .35, -2.1); add(new THREE.BoxGeometry(1.06, .88, .5), 0x2b2320, 0, 1.15, -2.1); add(new THREE.PlaneGeometry(.88, .7), new THREE.MeshBasicMaterial({ map: tv.map }), 0, 1.17, -1.845);
  const board = panel(1000, 900), info = add(new THREE.PlaneGeometry(1.1, .99), new THREE.MeshBasicMaterial({ map: board.map }), 1.25, 1.25, -1.75, -.5); let told = '', since = 0, sum = 0, n = 0, last = 0, begun = 0;
  function tell(h, t) {
    const own = found.vr ? 'Your controller works in VR.' : found.vrKeys ? 'It works in VR, as a keyboard.' : t - begun > 25000 ? 'Nothing from your controller yet. If you have pressed every button, that is the answer.' : 'Pick up your Bluetooth controller and press its buttons.', now = h.pad || h.raw.length ? listed(h.pad) || `button ${h.raw.join(', ')}` : keys.down ? listed(keys.down) : 'nothing', mineNow = listed(h.touch) || 'nothing', key = [own, now, mineNow, h.name].join('|'); if (key === told) return; told = key;
    board.clear(found.vr || found.vrKeys ? '#1d4a34' : INK.navy); board.lines(own, 60, 110, 880, { size: 58, weight: 700, color: INK.gold }); board.text('Bluetooth controller', 60, 420, { size: 44, color: INK.soft }); board.text(h.name || 'none found', 60, 480, { size: 44, max: 880 }); board.text(now, 60, 545, { size: 54, color: INK.gold, max: 880 }); board.text('Headset controllers', 60, 660, { size: 44, color: INK.soft }); board.text(mineNow, 60, 725, { size: 54, color: INK.gold, max: 880 }); board.text('To leave, use the Meta button.', 60, 840, { size: 40, color: INK.soft }); board.done();
  }
  r.setAnimationLoop((t) => { const s = r.xr.getSession(); if (!s) return; begun ||= t; if (last) { sum += t - last; n++; } last = t; if (t - since > 1000 && n > 20) { const fps = Math.round(1000 * n / sum); if (t - begun > 3000) { found.low = Math.min(found.low, fps); found.high = Math.max(found.high || 0, fps); } since = t; sum = n = 0; } tell(step(t, s), t); r.render(scene, camera); });
  r.xr.addEventListener('sessionstart', () => { begun = last = 0; told = ''; }); return r;
}
$('vr').onclick = async () => {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] }); found.vrTried = true; view ||= room(); found.seen.add(s.visibilityState); s.addEventListener('visibilitychange', () => { found.seen.add(s.visibilityState); });
    s.addEventListener('end', () => { answer(); $('answer').scrollIntoView({ block: 'center' }); }); await view.xr.setSession(s);
  } catch (e) { found.trouble = e.message; say('VR did not start. Try the button again.'); answer(); }
};
