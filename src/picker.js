import * as THREE from 'three';
import { person } from './friend.js';
import { PAGES, ROWS, parse, write } from './looks.js';
import { memory } from './link.js';
import { INK } from './panel.js';

// Choosing how you look, on the card on the page and on the stand in the lobby. Both work the same choice, which this browser remembers.
// Until you choose, `look` is empty, and you are one of the crew: the captain when you invite, one of the others when you are the guest.
const saved = memory('runaway-anchor-look'), any = (r) => r.of[Math.floor(Math.random() * r.of.length)][0], W = 360, H = 450;
export function looks(renderer, { changed }) {
  let look = parse(saved.get()) ? saved.get() : '', draft = parse(look), shot = '', busy = false; const picture = Object.assign(document.createElement('canvas'), { width: W, height: H }), listeners = new Set();
  const L = {
    picture, get look() { return look; },
    get now() { return (draft ||= { ...Object.fromEntries(ROWS.map((r) => [r.key, any(r)])), beard: 'none', glasses: 'none', ears: 'none' }); }, // somewhere to start from: anybody
    set(key, value) { L.now[key] = value; L.keep(); }, keep() { look = write(L.now); saved.set(look); snap(); tell(); changed(); }, clear() { look = ''; draft = null; saved.set(''); tell(); changed(); },
    step(key, by) { const { of } = ROWS.find((r) => r.key === key), i = of.findIndex(([k]) => k === L.now[key]); L.set(key, of[(i + by + of.length) % of.length][0]); },
    page: 0, turn(i) { L.page = i; tell(); }, // the stand shows the choices on two pages
    onChange(f) { listeners.add(f); }, snap,
  };
  const tell = () => { for (const f of listeners) f(); };
  // A picture of you, drawn off to the side of the room you are in.
  async function snap() {
    if (busy) return; busy = true;
    try { for (let want = write(L.now); want !== shot; want = write(L.now)) { const you = await person(want); if (want === write(L.now)) { draw(you); shot = want; tell(); } you.dispose(); } } finally { busy = false; }
  }
  function draw(you) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W / H, .1, 10), to = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), was = renderer.getRenderTarget(), xr = renderer.xr.enabled; scene.background = new THREE.Color(0x24566a);
    you.follow({ h: [0, 1.6, 0, 0, 0, 0, 1], f: 0 }, .01, {}); you.group.rotation.y = -.32; scene.add(you.group); cam.position.set(0, 1.46, -2.05); cam.lookAt(0, 1.36, 0);
    renderer.xr.enabled = false; renderer.setRenderTarget(to); renderer.render(scene, cam); const px = new Uint16Array(W * H * 4); renderer.readRenderTargetPixels(to, 0, 0, W, H, px); renderer.setRenderTarget(was); renderer.xr.enabled = xr; to.dispose();
    const g = picture.getContext('2d'), out = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (y * W + x) * 4, b = ((H - 1 - y) * W + x) * 4; for (let k = 0; k < 3; k++) { const v = Math.min(1, Math.max(0, THREE.DataUtils.fromHalfFloat(px[b + k]))); out.data[a + k] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } out.data[a + 3] = 255; } g.putImageData(out, 0, 0);
  }
  return L;
}
const named = (r, k) => r.of.find(([o]) => o === k), hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

// On the stand: your picture, and a row for each choice with an arrow on either side.
export function drawLooks(ui, L, done) {
  ui.box(36, 36, 384, 474, INK.gold, 14); ui.g.drawImage(L.picture, 48, 48, W, H); ui.button('Done', 36, 540, 384, 120, () => { L.keep(); done(); }, { size: 52, on: true }); ui.button('Be one of the crew', 36, 684, 384, 110, () => { L.clear(); done(); }, { size: 38 });
  PAGES.forEach((name, i) => ui.button(name, 460 + i * 318, 36, 306, 92, () => L.turn(i), { size: 44, on: L.page === i }));
  ROWS.filter((r) => r.page === L.page).forEach((r, i) => {
    const y = 144 + i * 132, [, name, color] = named(r, L.now[r.key]); ui.text(r.name, 460, y + 30, { size: 34, weight: 400, color: INK.soft }); ui.button('‹', 460, y + 42, 100, 76, () => L.step(r.key, -1), { size: 60 }); ui.button('›', 984, y + 42, 100, 76, () => L.step(r.key, 1), { size: 60 });
    if (color === undefined) ui.text(name, 772, y + 97, { size: 48, align: 'center', max: 390 }); else { ui.box(592, y + 46, 360, 68, INK.cream, 14); ui.box(597, y + 51, 350, 58, hex(color), 10); }
  });
}

// On the page: the same choices as buttons.
export function lookCard(L, box) {
  const make = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, inputs = [];
  L.picture.setAttribute('role', 'img'); L.picture.setAttribute('aria-label', 'How you look'); box.append(make('div', { className: 'mirror' }, L.picture));
  for (const r of ROWS) box.append(make('fieldset', {}, make('legend', { textContent: r.name }), ...r.of.map(([k, name, color]) => { const input = make('input', { type: 'radio', name: `look-${r.key}`, value: k }), face = make('span', { textContent: color === undefined ? name : '' }); if (color !== undefined) { input.setAttribute('aria-label', name); face.title = name; face.className = 'swatch'; face.style.background = hex(color); } input.addEventListener('change', () => L.set(r.key, k)); inputs.push([input, r.key]); return make('label', {}, input, face); })));
  box.append(make('div', { className: 'pair' }, make('button', { type: 'button', id: 'look-done', textContent: 'Done' }), make('button', { type: 'button', id: 'look-crew', className: 'plain', textContent: 'Be one of the crew' })));
  const show = () => { if (!box.hidden) for (const [input, key] of inputs) input.checked = L.now[key] === input.value; }; L.onChange(show);
  const open = (on) => { box.hidden = !on; document.getElementById('meet-look').setAttribute('aria-expanded', on); if (on) { show(); L.snap(); box.scrollIntoView?.({ block: 'nearest' }); } };
  document.getElementById('meet-look').onclick = () => open(box.hidden); const shut = () => { open(false); document.getElementById('meet-look').focus(); }; document.getElementById('look-done').onclick = () => { L.keep(); shut(); }; document.getElementById('look-crew').onclick = () => { L.clear(); shut(); };
  return { open };
}
