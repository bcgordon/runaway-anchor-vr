import * as THREE from 'three';
import { armAt, swing, REST } from './players.js';
import { picture } from './panel.js';
import { hasArt, art, of } from './plex.js';
import { canvas, texture } from './paint.js';

// The office's record player and the small music screen beside it. The same player as the bar and the listening room, but started here it plays from here.
export function deck(place, music) {
  const { p, r, w, h } = place.def.deck.screen, glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, .002), new THREE.MeshBasicMaterial()); glass.position.set(...p); glass.rotation.set(r[0], r[1], 0, 'YXZ'); place.group.add(glass); music.attach(glass, [w, h]); place.hits.push(glass);
  const { disc, label } = place.turning, { arm } = place.pieces, blank = label.material.map, [cv, g] = canvas(256, 256), cover = texture(cv); let shown = null, worn = null, spin = 0, angle = 0; arm.rotation.y = REST;
  function wear(m) { // the middle of the record takes the album's own picture
    shown = m; const thumb = m && !m.house && (m.parentThumb || m.thumb || m.grandparentThumb); worn = thumb; label.material.map = blank; if (!hasArt(thumb)) return; const url = art(thumb, 256, 256, of(m)), draw = () => { const i = picture(url, draw); if (!i || shown !== m) return; g.drawImage(i, 0, 0, 256, 256); g.fillStyle = '#1a1817'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill(); cover.needsUpdate = true; label.material.map = cover; }; draw();
  }
  return { glass, get spin() { return spin; }, tick(dt) { const on = music.playing && music.home === 'office', ease = (a, b, k) => a + (b - a) * Math.min(1, dt * k); if (music.home === 'office' && (music.song !== shown || (music.guest && music.song.parentThumb !== worn))) wear(music.song); spin = ease(spin, on ? 1 : 0, 1.6); angle -= spin * 3.49 * dt; disc.rotation.y = angle; swing(arm, place.def.parts.arm, on ? armAt(music.progress) : REST, dt); } };
}
