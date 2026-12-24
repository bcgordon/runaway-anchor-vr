import * as THREE from 'three';
import { canvas, texture } from './paint.js';
import { memory } from './link.js';
import { COVER } from './layout.js';
import { press, tune } from './sounds.js';

// The piece of wall that comes down over the bar's big screen, with a picture on it, and the button beside it.
// Its shapes and light are part of the room (layout.js, `cover:`). To hang another picture (4 by 5), change godfather.svg and TITLE.
const TITLE = 'The Godfather', kept = memory('runaway-anchor-cover'), MS = 2400, gentle = (t) => t * t * (3 - 2 * t);

export function cover(place, picture, { say, over, calm, hide, done }) {
  const { x, z, w, y0, y1, rise, picture: q, title, button: at } = COVER, { cover: wall, knob } = place.pieces;
  const hang = (map, W, H, y, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, ...o })); m.position.set(x + .03, y, z); m.rotation.y = Math.PI / 2; wall.add(m); return m; }, art = []; // always bright: it has its own light
  { const [c, g] = canvas(1040, 1300); g.drawImage(picture, 0, 0, 1040, 1300); art.push(hang(texture(c), q.w, q.h, q.y)); }
  { const [c, g] = canvas(1620, 200), gold = g.createLinearGradient(0, 40, 0, 165); for (const [t, k] of [[0, '#fff0bd'], [.4, '#f0c766'], [.58, '#c98f35'], [1, '#f3d27e']]) gold.addColorStop(t, k); g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 190; do { g.font = `400 ${s}px "Diplomata SC", serif`; s -= 2; } while (g.measureText(TITLE).width > 1560); g.fillStyle = 'rgba(12,5,2,.8)'; g.fillText(TITLE, 814, 108); g.fillStyle = gold; g.fillText(TITLE, 810, 102); art.push(hang(texture(c), title.w, title.h, title.y, { transparent: true, depthWrite: false })); }

  const [c, g] = canvas(380, 250), face = texture(c), label = new THREE.Mesh(new THREE.PlaneGeometry(.175, .115), new THREE.MeshBasicMaterial({ map: face })); label.position.set(at[0] + .0135, at[1] - .075, at[2]); label.rotation.y = Math.PI / 2; label.lamplit = true; place.group.add(label); place.tint(label);
  const box = (geo, kind, data) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); m.userData = { kind, ...data }; place.group.add(m); return m; };
  const size = new THREE.Vector3(.07, .33, .24), button = box(new THREE.BoxGeometry(...size), 'cover', { size }); button.position.set(at[0] + .02, at[1], at[2]); place.hits.push(button);
  const front = box(new THREE.BoxGeometry(.05, y1 - y0, w), 'wall'); front.position.set(x, (y0 + y1) / 2, z);
  const swap = (m, on) => { const i = place.hits.indexOf(m); if (on && i < 0) place.hits.push(m); if (!on && i >= 0) place.hits.splice(i, 1); };
  const draw = () => { g.fillStyle = '#1e3f5c'; g.fillRect(0, 0, 380, 250); g.fillStyle = '#f7ecd4'; g.textAlign = 'center'; g.font = '900 84px Lato'; g.fillText(me.down ? 'Show' : 'Hide', 190, 108); g.fillText('screen', 190, 198); face.needsUpdate = true; };
  const set = (k) => { wall.position.y = rise * (1 - k); for (const m of art) m.visible = k > 0; swap(front, k > 0); for (const m of [place.menu, place.strip]) swap(m, k === 0); }; // k: how far down it is. The screen can't be pressed through it
  const me = { down: kept.get() === 'down', moving: false, button,
    async press() {
      if (me.moving) return; me.moving = true; me.down = !me.down; kept.set(me.down ? 'down' : ''); draw(); press(); over(260, (t) => { knob.position.x = at[0] - .01 * Math.sin(t * Math.PI); }); if (me.down) hide();
      say(me.down ? 'The wall comes down over the screen.' : 'The wall goes up, and there is the screen.'); const ms = calm.matches ? 60 : MS; tune(me.down ? 'lower' : 'raise', .4, ms / 1000); await over(ms, (t) => set(me.down ? gentle(t) : 1 - gentle(t))); me.moving = false; done();
    } };
  draw(); set(me.down ? 1 : 0); return me;
}
