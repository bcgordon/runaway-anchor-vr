import * as THREE from 'three';
import * as paint from './paint.js';
import { PLAYER, CABINETS, WALL_MENU, MENUS, ANCHOR, LANTERNS, PORTRAIT, SECRET } from './layout.js';
export { BAR, SPOT } from './layout.js';

// The bar's signs, pictures, menu board and the view from its window.
export function hangPictures(group, { seal, portrait }, views, hung) {
  const anchor = group.getObjectByName('anchor'); anchor.geometry.translate(-ANCHOR[0], -ANCHOR[1], -ANCHOR[2]); anchor.position.set(...ANCHOR);

  const picture = (map, w, h, x, y, z, ry = 0, rx = 0, dim = .92) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(dim) })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); group.add(m); prints.push([m, dim]); return m; }, prints = [], dims = (m) => { hung.push(m); return m; };
  picture(paint.sign('The Runaway Anchor', { h: 256, size: 140 }), 2.24, .28, 0, 3.2, -3.562);
  picture(paint.sign('Office', { w: 700, h: 200, size: 110 }), .7, .2, 4.2, 2.44, -3.98);
  const glow = { w: 2048, h: 480, bg: '#ffc94a', fg: '#4a2412', border: false, font: 'Lato', weight: 900, size: 150 }, boxes = [paint.sign('', { ...glow, lines: ['An Online Community', 'Building Offline Communities'] }), paint.sign('', { ...glow, lines: ['The Runaway Anchor', 'Cocktails & Mocktails'] })];
  LANTERNS.forEach(([x, y, z], i) => { picture(boxes[i], 1.18, .277, x, y, z + .152, 0, 0, 1); picture(boxes[1 - i], 1.18, .277, x, y, z - .152, Math.PI, 0, 1); });
  { const [c, g] = paint.canvas(1024, 768); if (portrait) g.drawImage(portrait, 0, 0, 1024, 768); else { const s = views.sea.image; g.drawImage(s, 0, s.height * .12, s.width, s.height * .75, 0, 0, 1024, 768); } dims(picture(paint.texture(c), PORTRAIT.w, PORTRAIT.h, ...PORTRAIT.p, PORTRAIT.ry, 0, .95)); }

  const sea = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 3.6, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshBasicMaterial({ map: views.reef, side: THREE.BackSide })); sea.position.set(0, 2.1, -4.12); group.add(dims(sea));
  const round = (map, r, x, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map })); m.position.set(x, y, z); m.rotation.y = Math.PI; group.add(m); prints.push([m, 1]); }, night = views.sea;
  { const [c, g] = paint.canvas(1024, 1024); g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(512, 512, 510, 0, 7); g.fill(); g.drawImage(seal, 6, 6, 1012, 1012); round(paint.texture(c), .415, 0, 3.08, 4.935); }

  { const m = new THREE.Mesh(new THREE.CircleGeometry(.2, 40), new THREE.MeshBasicMaterial({ map: night })); m.position.set(4.2, 1.56, -4.022); group.add(dims(m)); }
  { const m = new THREE.Mesh(new THREE.CircleGeometry(.32, 48), new THREE.MeshBasicMaterial({ map: night })); m.position.set(SECRET.port[0], SECRET.port[1], -3.965); m.name = 'port'; group.add(dims(m)); } // this one is a door: see main.js
  { const [c, g] = paint.canvas(256, 256), q = g.createLinearGradient(0, 0, 256, 200); for (const [t, a] of [[0, .05], [.3, .08], [.36, .3], [.5, .24], [.54, .06], [.62, .2], [.68, .06], [1, .05]]) q.addColorStop(t, `rgba(255,246,226,${a})`); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const glass = paint.texture(c); for (const { p, w, h } of CABINETS) for (const s of [-1, 1]) { const m = picture(glass, w / 2 - .03, h - .05, p[0] - .008, p[1], p[2] + s * w / 4, -Math.PI / 2, 0, 1); m.material.transparent = true; m.material.depthWrite = false; } } // cabinet doors
  const menuOn = (m, { rows }, size) => { Object.assign(m.userData, { rows, size }); return m; }, wall = paint.wallMenu(seal), page = paint.menuBoard(seal);
  const { w, h, strip: low, p: [mx, my, mz], ry } = WALL_MENU, top = h - low, menu = menuOn(picture(wall.map, w, top, mx, my + low / 2, mz, ry, 0, .94), wall, [w, top]); // the drinks, or videos: see wall.js
  const strip = picture(null, w, low, mx, my - h / 2 + low / 2, mz, ry, 0, .94), film = picture(null, w, w * 9 / 16, mx + .006, my + h / 2 - w * 9 / 32, mz, ry, 0, 1); strip.userData.size = [w, low]; film.userData.shape = 16 / 9;
  const player = picture(null, PLAYER.w, PLAYER.h, PLAYER.p[0], PLAYER.p[1], PLAYER.p[2] - .003, Math.PI, PLAYER.tip, 1); player.userData.size = [PLAYER.w, PLAYER.h];
  { const [c, g] = paint.canvas(300, 300); g.drawImage(seal, 4, 4, 292, 292); const m = picture(paint.texture(c), .2, .2, PLAYER.p[0], PLAYER.p[1] + .035, PLAYER.p[2] + .05, 0, -PLAYER.tip, .9); m.material.transparent = true; }
  const sheets = MENUS.map(({ p, ry, drink }) => { const m = menuOn(picture(page.map, .16, .16 * page.shape, ...p, ry, -Math.PI / 2, .86), page, [.16, .16 * page.shape]); m.material.side = THREE.DoubleSide; Object.assign(m.userData, { kind: 'sheet', drink, ry, home: { p: m.position.clone(), q: m.quaternion.clone() } }); return m; });
  return { menu, strip, film, player, sheets, anchor, prints: prints.filter(([m]) => m !== film && m !== player && !hung.includes(m)) }; // prints: signs and menus, which dim a little at last call
}
