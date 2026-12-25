import * as THREE from 'three';
import { clock } from './panel.js';

// The den's CD stereo, and the myStereo screen beside it. The same player and the same Plex sign-in as the other rooms, but started here it plays from here.
// The rainbow on the disc is in its colours, so it goes round with it, as the light on a real one does.
export function compactDisc({ p }) {
  const g = new THREE.RingGeometry(.02, .076, 128, 8).rotateX(-Math.PI / 2), P = g.attributes.position, col = [], c = new THREE.Color(), grey = new THREE.Color(.5, .49, .5);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = Math.abs(Math.sin(a * 1.5 + .6)) ** 4; if (r < .028) c.setScalar(.3); else c.setHSL((r * 11 + a * .2 + 2) % 1, .8, .55).lerp(grey, 1 - k); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = 'disc'; m.position.set(...p); return m;
}

export function cdPlayer(place, music) {
  const { p, r, w, h } = place.def.deck.screen, glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, .002), new THREE.MeshBasicMaterial()); glass.position.set(...p); glass.rotation.set(r[0], r[1], 0, 'YXZ'); place.group.add(glass); music.attach(glass, [w, h]); place.hits.push(glass);
  const { disc } = place, map = place.group.getObjectByName('display').material.map, c = map.image, g = c.getContext('2d'); let spin = 0, said = '';
  function show(track, time) { // the little green window on the front
    const s = `${track} ${time}`; if (s === said) return; said = s; g.shadowBlur = 0; g.fillStyle = '#04140e'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#5affb0'; g.shadowColor = '#2affa0'; g.shadowBlur = 14; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '700 30px Lato'; g.fillText('TRACK', 28, 46); g.fillText('DISC', 260, 46); g.font = '900 78px Lato'; g.fillText(track, 28, 122); g.fillText(time, 260, 122); map.needsUpdate = true;
  }
  show('--', '-:--');
  return { glass, get spin() { return spin; }, get says() { return said; }, tick(dt) {
    const here = music.home === 'den' && music.song, on = here && music.playing; spin += ((on ? 1 : 0) - spin) * Math.min(1, dt * 1.6); disc.rotation.y -= spin * 9 * dt; // a real one is a blur. This is slow enough to see
    show(here ? String(music.queue.indexOf(music.song) + 1).padStart(2, '0') : '--', here ? clock(music.el.currentTime) : '-:--');
  } };
}
