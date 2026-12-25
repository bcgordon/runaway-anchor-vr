import * as THREE from 'three';
import { canvas, texture } from './paint.js'; import { settle } from './lean.js';
import { memory } from './link.js';
import { COVER } from './layout.js';
import { press, tune } from './sounds.js';

// The piece of wall that comes down over the bar's big screen, with a picture on it. The wall lamp to its left works it: it tips, like a lever.
// Its shapes and light are part of the room (layout.js, `cover:`). To hang another picture (2 by 3), change poster.webp.
const kept = memory('runaway-anchor-cover'), MS = 2400, gentle = (t) => t * t * (3 - 2 * t);

export function cover(place, picture, { say, over, calm, hide, done }) {
  const { x, z, w, y0, y1, rise, picture: q, lamp: at } = COVER, { cover: wall, sconce } = place.pieces;
  const hang = (map, W, H, y, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, ...o })); m.position.set(x + .03, y, z); m.rotation.y = Math.PI / 2; wall.add(m); return m; }, art = []; // always bright: it has its own light
  { const [c, g] = canvas(1024, 1536); g.drawImage(picture, 0, 0, 1024, 1536); art.push(hang(settle(texture(c)), q.w, q.h, q.y)); }

  const box = (geo, kind, data) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); m.userData = { kind, ...data }; place.group.add(m); return m; };
  const size = new THREE.Vector3(.28, .36, .26), lamp = box(new THREE.BoxGeometry(...size), 'cover', { size }); lamp.position.set(at[0] + .13, at[1] + .11, at[2]); place.hits.push(lamp);
  const front = box(new THREE.BoxGeometry(.05, y1 - y0, w), 'wall'); front.position.set(x, (y0 + y1) / 2, z);
  const swap = (m, on) => { const i = place.hits.indexOf(m); if (on && i < 0) place.hits.push(m); if (!on && i >= 0) place.hits.splice(i, 1); };
  const set = (k) => { wall.position.y = rise * (1 - k); for (const m of art) m.visible = k > 0; swap(front, k > 0); for (const m of [place.menu, place.strip]) swap(m, k === 0); }; // k: how far down it is. The screen can't be pressed through it
  const me = { down: kept.get() === 'down', moving: false, lamp,
    async press() {
      if (me.moving || place.setting?.moving) return; press(); over(700, (t) => { sconce.rotation.z = -.3 * Math.sin(Math.PI * t ** .6); });
      say(me.down ? 'The wall goes up, and there is the screen.' : 'The wall comes down over the screen.'); await me.move(!me.down); done();
    },
    async move(down) { // the lamp on the other side moves it too: see rearrange.js
      if (me.moving || me.down === down) return; me.moving = true; me.down = down; kept.set(down ? 'down' : ''); if (down) hide();
      const ms = calm.matches ? 60 : MS; tune(me.down ? 'lower' : 'raise', .4, ms / 1000); await over(ms, (t) => set(me.down ? gentle(t) : 1 - gentle(t))); me.moving = false;
    } };
  set(me.down ? 1 : 0); return me;
}
