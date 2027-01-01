import * as THREE from 'three';
import { armAt, swing, REST } from './players.js';
import { canvas, texture } from './paint.js';
import { heap } from './cheer.js';
import { panel, picture, square } from './panel.js';
import { plex, onPlex, onLibrary, library as musicLibrary, page, art, hasArt, of, mark } from './plex.js';
import { TUNES } from './house.js';

// The records in the listening room: take a sleeve off the wall or out of a crate, and it goes on the turntable and plays.
// Signed in to Plex, the sleeves are the visitor's own albums. Until then they are made up, and play the house tunes.
// The plate by the door shuffles the ones on the wall.
const S = .315, ease = (t) => t * t * (3 - 2 * t), V = (a) => new THREE.Vector3(...a);
export function records(place, { music, say, calm }) {
  const { def, group, hung } = place, { arm, desk, reelA, reelB } = place.pieces, made = place.sleeves.material.map, jobs = new Set(), covers = new Map();
  const basic = (o) => new THREE.MeshBasicMaterial(o), put = (geo, o, at, to = group) => { const m = new THREE.Mesh(geo, basic(o)); if (at) m.position.set(...at); to.add(m); return m; };
  const over = (ms, f, done) => { const j = { t: 0, ms: calm.matches ? 60 : ms, f, done }; jobs.add(j); return j; };
  let library = null, total = 0, asked = 0, current = null, carrying = null, picked = 0, hover = null, busy = false, spin = 0, angle = 0;
  let hang = null, shuffled = false, changing = false, sheets = 0; // hang: what is on the wall, in order, once it isn't the made-up ones as they came. changing: the wall is being shuffled

  // ---- what each sleeve is. n: which made-up sleeve. album: one of the visitor's own.
  const tune = (n) => TUNES[n % TUNES.length], id = (it) => (it.album ? mark(it.album) : `made-${it.n}`), same = (a, b) => a && b && id(a) === id(b);
  const words = (it) => (it.album ? [it.album.title, it.album.parentTitle || it.album.grandparentTitle || ''] : [tune(it.n).title, 'House tune']);
  function fit(g, s, x, y, max) { let q = s; while (q && g.measureText(q).width > max) q = q.slice(0, -1); g.fillText(q === s ? s : `${q.trimEnd()}…`, x, y); }
  function cover(it) { // a square picture of the front; its own Plex art is painted in when it arrives
    const k = id(it); let c = covers.get(k); if (c) { covers.delete(k); covers.set(k, c); return c; }
    const [cv, g] = canvas(512, 512); c = texture(cv); covers.set(k, c); if (covers.size > 40) { const [old, t] = covers.entries().next().value; covers.delete(old); t.dispose(); }
    if (!it.album) { g.drawImage(made.image, it.n % 8 * 256, Math.floor(it.n / 8) % 8 * 256, 256, 256, 0, 0, 512, 512); return c; }
    g.fillStyle = '#1f4550'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#f2ebd9'; g.font = '900 48px Lato'; const [a, b] = words(it); fit(g, a, 40, 230, 430); g.font = '400 38px Lato'; fit(g, b, 40, 290, 430);
    const paint = () => { const i = url && picture(url, paint); if (i) { square(g, i, 0, 0, 512); c.needsUpdate = true; } }, thumb = it.album.thumb || it.album.parentThumb, url = hasArt(thumb) ? art(thumb, 512, 512, of(it.album)) : null; paint(); return c;
  }
  const card = new THREE.BoxGeometry(S, S, .006), face = new THREE.PlaneGeometry(S, S);
  function sleeve(it) { const g = new THREE.Group(), edge = put(card, { color: 0xd8ccb4 }, null, g), front = put(face, { map: cover(it) }, [0, 0, .0035], g), back = put(face, { map: cover(it) }, [0, 0, -.0035], g); back.rotation.y = Math.PI; g.userData = { front, back }; for (const m of [front, back]) { m.lamplit = true; place.tint(m); } edge.material.color.copy(front.material.color).multiply(new THREE.Color(0xd8ccb4)); group.add(g); return g; }
  const dress = (g, it) => { for (const m of [g.userData.front, g.userData.back]) { m.material.map = cover(it); m.material.needsUpdate = true; } };
  const scrap = (g) => { for (const m of [g.userData.front, g.userData.back]) hung.splice(hung.indexOf(m), 1); g.traverse((m) => m.material?.dispose()); g.removeFromParent(); };

  // ---- the wall
  const hit = (geo, kind, data) => { const m = put(geo, { visible: false }); m.userData = { kind, ...data }; place.hits.push(m); return m; };
  const spots = def.slots.map((s) => { const m = hit(new THREE.PlaneGeometry(s.s + .06, s.s + .06), 'record', {}), spot = { p: V(s.p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.ry, 0)), k: s.s / S, out: new THREE.Vector3(Math.sin(s.ry), 0, Math.cos(s.ry)), item: () => (hang ? hang[s.n] : { n: s.n }) };
    m.position.copy(spot.p).addScaledVector(spot.out, .02); m.quaternion.copy(spot.q); m.userData.spot = spot; spot.gap = put(new THREE.PlaneGeometry(s.s + .012, s.s + .012), { color: 0x0f2a31 }); spot.gap.position.copy(spot.p).addScaledVector(spot.out, .006); spot.gap.quaternion.copy(spot.q); spot.gap.visible = false; return spot; });

  // ---- the crates
  const crates = def.crates.map((c, k) => { const q = new THREE.Group(); q.position.set(...c.p); q.rotation.y = c.ry; group.add(q); const lean = [0, 1].map(() => new THREE.Group()); for (const g of lean) { g.rotation.x = c.tip; q.add(g); }
    const base = () => (library && shuffled ? Math.floor(total / 2) * k /* anything may be on the wall, so between them the crates have the lot */ : library ? Math.min(def.slots.length, total) + Math.floor(Math.max(0, total - def.slots.length) / 2) * k : 60 + k * 2), item = (i) => { const n = base() + i; if (!library) return { n: ((n % 64) + 64) % 64 }; const j = ((n % total) + total) % total; if (!library[j]) more(j); return library[j] ? { album: library[j] } : null; };
    const crate = { at: 0, lean, tip: c.tip, item: () => item(crate.at), draw() { [0, 1].forEach((j) => { const it = item(crate.at + j); lean[j].userData.s ||= sleeve(it || { n: 0 }); const s = lean[j].userData.s; if (s.parent !== lean[j]) { lean[j].add(s); s.position.set(0, S / 2, j * -.008); } s.visible = !!it; if (it) dress(s, it); lean[j].rotation.x = c.tip; }); },
      flip(d) { if (crate.moving) return; crate.moving = true; const front = lean[0]; if (d < 0) { crate.at--; crate.draw(); } over(420, (t) => { front.rotation.x = c.tip + 1.75 * ease(d > 0 ? t : 1 - t); }, () => { if (d > 0) crate.at++; crate.moving = false; crate.draw(); }); } };
    crate.spot = { p: V(c.p).add(new THREE.Vector3(0, .15, 0)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(c.tip, c.ry, 0, 'YXZ')), k: 1, out: new THREE.Vector3(Math.sin(c.ry), .3, Math.cos(c.ry)).normalize(), item: crate.item, crate };
    const f = hit(new THREE.PlaneGeometry(.36, .26), 'record', { spot: crate.spot }); f.position.copy(crate.spot.p).addScaledVector(crate.spot.out, .03).add(new THREE.Vector3(0, .05, 0)); f.quaternion.copy(crate.spot.q);
    for (const s of [-1, 1]) { const m = hit(new THREE.PlaneGeometry(.2, .13), 'flip', { crate, d: s }); m.position.set(...c.plate); m.quaternion.setFromEuler(new THREE.Euler(0, c.ry, 0)); m.translateX(s * .1); m.translateZ(.006); } return crate; });

  // ---- whose records these are
  const load = async (from, n) => { const p = load.page, r = await p(from, n); if (p !== load.page || !library) return; total = r.total; r.items.forEach((a, i) => { library[from + i] = a; }); };
  const want = new Set(), more = (j) => { const from = Math.floor(j / 40) * 40; if (want.has(from)) return; want.add(from); load(from, 40).then(() => crates.forEach((c) => c.moving || c.draw())).catch(() => want.delete(from)); };
  async function mine(picked) { // picked: the library that was chosen on a music screen just now. Until its records are here, the ones before stay up
    const run = ++asked; let lib, first, albums; try { lib = await musicLibrary(); albums = (sort) => page(`/library/sections/${lib.key}/all`, { type: 9, sort }, lib.server); first = lib && await albums('viewCount:desc')(0, 64); } catch { /* the made-up ones, then */ }
    if (run !== asked) return; if (!first?.total) { if (library) bare(); return; } load.page = albums('viewCount:desc'); load.any = albums('random'); want.clear(); library = first.items; total = first.total;
    settle(); hangUp(most()); shuffled = false; board(); covers.clear(); restock(); if (place.group.visible) say(picked ? `The records on the wall are from ${lib.title}, on ${lib.server.name}.` : 'Your own records are on the wall. Pick one to play it.');
  }
  const most = () => library.slice(0, 64).map((album) => ({ album })), restock = () => crates.forEach((c) => { c.at = 0; c.draw(); }); // most: the most played go on the wall
  // Every cover on the wall is on one picture, eight by eight. The last four are in the crates. full: when all the covers have come
  function sheet(list) {
    const own = ++sheets, n = Math.min(def.slots.length, list.length), [cv, g] = canvas(2048, 2048), map = texture(cv), todo = []; g.fillStyle = '#17343c'; g.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 64; i++) { if (i >= n && i < def.slots.length) continue; const { album: a, n: k } = list[i % list.length], x = i % 8 * 256, y = Math.floor(i / 8) * 256; if (!a) { g.drawImage(made.image, k % 8 * 256, Math.floor(k / 8) * 256, 256, 256, x, y, 256, 256); continue; }
      g.fillStyle = '#1f4550'; g.fillRect(x + 6, y + 6, 244, 244); g.fillStyle = '#f2ebd9'; g.font = '900 26px Lato'; fit(g, a.title, x + 20, y + 120, 215); g.font = '400 22px Lato'; fit(g, a.parentTitle || '', x + 20, y + 156, 215); if (a.thumb) todo.push([a.thumb, x, y, of(a)]); }
    let left = todo.length, soon = 0; const full = new Promise((ok) => { const one = () => { if (own !== sheets || !todo.length) return; const [thumb, x, y, server] = todo.shift(), im = new Image(), next = () => { if (!--left) ok(); one(); }; im.crossOrigin = 'anonymous'; im.onerror = next; im.onload = () => { if (own !== sheets) return; square(g, im, x, y, 256); clearTimeout(soon); soon = setTimeout(() => { map.needsUpdate = true; }, 300); next(); }; im.src = art(thumb, 256, 256, server); }; if (!left) ok(); for (let i = 0; i < 6; i++) one(); });
    return { list, map, full };
  }
  function hangUp(list, { map } = sheet(list)) { hang = list; const m = place.sleeves.material, old = m.map; m.map = map; if (old !== made) old.dispose(); }

  // ---- shuffling the wall
  const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const corners = place.sleeves.geometry.attributes.position, sides = def.slots.map((s) => { const [x, y, z] = s.p, across = [Math.cos(s.ry), -Math.sin(s.ry)], own = []; for (let i = 0; i < corners.count; i++) { const dx = corners.getX(i) - x, dz = corners.getZ(i) - z, d = dx * across[0] + dz * across[1]; if (Math.max(Math.abs(d), Math.abs(corners.getY(i) - y)) < s.s * .52 && Math.hypot(dx, dz) < s.s) own.push([i, d]); } return { x, z, across, own, late: Math.abs(Math.PI - s.a) / Math.PI }; }); // each sleeve's corners, and how far along it each one is. late: they turn from the hi-fi round to the door
  const narrow = (wide) => { for (const { x, z, across, own, late } of sides) { const k = wide(late); for (const [i, d] of own) { corners.setX(i, x + across[0] * d * k); corners.setZ(i, z + across[1] * d * k); } } corners.needsUpdate = true; };
  const turn = (ms, wide) => new Promise((ok) => { over(ms, (t) => narrow((late) => wide(Math.max(0, Math.min(1, t * 1.6 - late * .6)))), ok); });
  async function shuffle(how = 'any') { // how: 'any' order, or the 'most' played, as it was
    if (changing || busy || carrying) return; changing = true; unhover(); board(); const run = asked, from = load.page, gone = () => run !== asked || from !== load.page;
    try {
      const own = !!library, list = !own ? mix(Array.from({ length: 64 }, (_, n) => ({ n }))) : how === 'most' ? most() : mix((await load.any(0, 64)).items.map((album) => ({ album }))); if (gone()) return; if (!list.length) throw new Error('no albums');
      const next = sheet(list); await Promise.race([next.full, new Promise((ok) => setTimeout(ok, 4000))]); if (gone()) { next.map.dispose(); return; } // so that they turn over with their covers on
      await turn(650, (t) => Math.cos(t * Math.PI / 2)); if (gone()) next.map.dispose(); else { hangUp(list, next); shuffled = how === 'any'; if (own) restock(); for (const s of spots) s.gap.visible = false; if (current) { current.spot = spots.find((s) => same(s.item(), current.item)) || null; if (current.spot) current.spot.gap.visible = true; } } // what is playing plays on, and leaves a gap if it is up there
      await turn(650, (t) => Math.sin(t * Math.PI / 2)); if (!gone()) say(how === 'most' ? 'Your most played records are back on the wall.' : own && crates.length ? 'The wall is shuffled. The crates have the rest of your records.' : 'The wall is shuffled.');
    } catch { if (!gone()) say('Your records didn’t answer just now. Try it again in a moment.'); } finally { changing = false; narrow(() => 1); board(); }
  }
  // Its plate is on the wall by the door, across from the lighting dial.
  const PW = .3, PH = .17, ui = panel(900, 510), frame = new THREE.Group(), keys = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), basic({ map: ui.map })); { const { p, ry } = def.dial, back = heap(); frame.position.set(Math.sin(ry) * (def.size - .04), p[1], -Math.cos(ry) * (def.size - .04)); frame.rotation.y = -ry; back.add(new THREE.BoxGeometry(PW + .024, PH + .024, .03).translate(0, 0, -.017), 0xe2ad48); const brass = new THREE.Mesh(back.geometry(), basic({ vertexColors: true })); brass.lamplit = true; frame.add(brass, keys); group.add(frame); place.tint(brass); keys.userData = { kind: 'panel', rows: ui.rows, size: [PW, PH] }; place.hits.push(keys); }
  function board() {
    ui.clear(); ui.text('Records on the wall', 450, 100, { size: 78, weight: 900, align: 'center', max: 840 }); const own = !!library, key = (label, y, h, on, go) => ui.button(label, 40, y, 820, h, changing ? null : go, { on, size: 92 });
    if (changing) key('Shuffling…', 150, 320); else if (own) { key('Shuffle', 150, 152, shuffled, () => shuffle()); key('Most played', 322, 152, !shuffled, () => shuffled && shuffle('most')); } else key('Shuffle', 150, 320, true, () => shuffle()); ui.done();
  }
  const settle = () => { if (current) { if (current.spot?.gap) current.spot.gap.visible = false; scrap(current.sleeve); current = null; } }; // whatever was playing goes back
  function bare() { sheets++; library = null; total = 0; hang = null; shuffled = false; load.page = null; const m = place.sleeves.material; if (m.map !== made) { m.map.dispose(); m.map = made; } settle(); covers.clear(); restock(); board(); } // the made-up ones, as they came
  let was = 'out'; onPlex(() => { if (plex.status === was) return; const before = was; was = plex.status; if (was === 'in') mine(); else if (before === 'in') { asked++; bare(); } }); onLibrary(mine);

  // ---- on the turntable. The sleeve stands behind it while the record plays.
  const { disc, label, sheen } = place.turning, plate = label.material.map, down = disc.position.y, stand = { p: V(def.stand), q: new THREE.Quaternion(), k: 1 }, blank = plate;
  const fly = (g, to, ms, up, done) => { const p = g.position.clone(), q = g.quaternion.clone(), k = g.scale.x; return over(ms, (t) => { const e = ease(t); g.position.lerpVectors(p, to.p, e); g.position.y += Math.sin(e * Math.PI) * up; g.quaternion.slerpQuaternions(q, to.q, e); g.scale.setScalar(k + (to.k - k) * e); }, done); };
  function home(c) { const { spot, sleeve: g } = c; if (!spot) { scrap(g); return; } if (spot.crate) { scrap(g); return; } fly(g, spot, 700, .2, () => { spot.gap.visible = false; scrap(g); }); }
  const wear = (it) => { label.material.map = it ? cover(it) : blank; label.material.needsUpdate = true; };
  function drop(c) { // off with the old record, on with the new, and the needle comes down
    busy = true; if (current) home(current); current = c; music.quiet(); fly(c.sleeve, stand, 850, .35, () => { wear(c.item); over(1500, (t) => { const f = ease(Math.min(1, t / .5)), h = 1 - ease(Math.max(0, (t - .5) / .5)); disc.position.y = down + h * .2; disc.position.z = -.1 * h; disc.rotation.x = (1 - f) * Math.PI / 2; sheen.visible = t > .97; }, /* it comes out of the sleeve on its edge, turns flat and settles, as in myStereo */ () => { say(`Needle down: ${words(c.item).filter(Boolean).join(', ')}.`); if (c.item.album) music.playAlbum(c.item.album, c.item); else music.playHouse(tune(c.item.n), c.item); busy = false; }); });
  }
  function take(spot, hand) {
    if (busy || carrying || changing) return false; const item = spot.item(); if (!item) return false; unhover(); if (current && same(current.item, item) && current.spot === spot) { music.toggle(); return false; }
    const g = sleeve(item); g.position.copy(spot.p); g.quaternion.copy(spot.q); g.scale.setScalar(spot.k); if (spot.gap) spot.gap.visible = true; const c = { item, spot, sleeve: g }; if (spot.crate) spot.crate.flip(1);
    if (!hand) { drop(c); return false; } carrying = c; picked = performance.now(); hand.add(g); g.position.set(0, .06, -.2); g.rotation.set(-.5, 0, 0); g.scale.setScalar(1); say(`${words(item).filter(Boolean).join(', ')}. Let go over the turntable to play it.`); return true;
  }
  function letGo(leaving) { // near the player, or after a quick press, it plays. Anywhere else it goes back where it was.
    const c = carrying; carrying = null; if (!c) return; group.attach(c.sleeve); const p = c.sleeve.position; if (!leaving && (performance.now() - picked < 350 || Math.hypot(p.x, p.z) < .85)) drop(c); else home(c);
  }

  // ---- pointing at one brings it forward, with its name
  const name = put(new THREE.PlaneGeometry(.5, .13), { transparent: true, depthWrite: false }); name.visible = false; name.renderOrder = 4; const [nc, ng] = canvas(1000, 260); name.material.map = texture(nc);
  function unhover() { if (hover) { hover.g.visible = false; name.visible = false; hover = null; } }
  const pop = sleeve({ n: 0 }); pop.visible = false;
  function point(spot) {
    if (!spot || busy || carrying || changing || spot.gap?.visible || spot.crate?.moving) { unhover(); return; } const it = spot.item(); if (!it) { unhover(); return; } if (hover?.spot === spot && same(hover.it, it)) return;
    hover = { spot, it, g: pop, t: 0 }; dress(pop, it); pop.visible = true; pop.quaternion.copy(spot.q); const [a, b] = words(it); ng.clearRect(0, 0, 1000, 260); ng.fillStyle = 'rgba(13,28,42,.92)'; ng.beginPath(); ng.roundRect(4, 4, 992, 252, 40); ng.fill(); ng.textAlign = 'center'; ng.fillStyle = '#f0d396'; ng.font = '900 92px Lato'; fit(ng, a, 500, 112, 920); ng.fillStyle = '#fbf6ec'; ng.font = '400 70px Lato'; fit(ng, b, 500, 206, 920); name.material.map.needsUpdate = true; name.visible = true;
  }

  // ---- the controls on the rail: the same player as the bar's, since the whole house shares one sound system
  const { screen } = def, glass = new THREE.Mesh(new THREE.PlaneGeometry(screen.w, screen.h), basic({ color: 0xffffff })); glass.position.set(...screen.p); glass.rotation.x = screen.rx; desk.add(glass); music.attach(glass, [screen.w, screen.h]); place.controls = glass;
  // They stay out of the way until you ask for them: A or X, the Music button on a screen, or a press on the player itself.
  let deskTo = 0, open = false, out = 0; desk.visible = false; { const [a, b, c, d, e, f] = def.drum, m = hit(new THREE.BoxGeometry(d - a, e - b, f - c), 'desk', {}); m.position.set((a + d) / 2, (b + e) / 2, (c + f) / 2); }
  function show(yes = !open) { if (yes === open) return; open = yes; const i = place.hits.indexOf(glass); if (open) { if (i < 0) place.hits.push(glass); desk.rotation.y = deskTo; } else if (i >= 0) place.hits.splice(i, 1); say(open ? 'The music controls are open.' : 'The music controls are put away.'); }
  const turnBy = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  // ---- meters on the amplifier
  const needles = def.meters.map(([x, y, z]) => { const m = put(new THREE.PlaneGeometry(.0022, .062).translate(0, .031, 0), { color: 0x2a1a12 }, [x, y + .008, z]); m.rotation.z = .9; return m; });
  wear(null); board(); crates.forEach((c) => c.draw()); if (plex.status === 'in') { was = 'in'; mine(); }

  function tick(t, dt, head) {
    for (const j of [...jobs]) { j.t = Math.min(1, j.t + dt * 1000 / j.ms); j.f(j.t); if (j.t === 1) { jobs.delete(j); j.done?.(); } }
    const from = music.from, ours = music.home === 'house'; if (!busy && ours && music.song && from !== current?.item && !carrying) { // something picked on a screen instead: stand its own cover up
      settle(); const s = music.song, item = from?.album || from?.n !== undefined ? from : s.house ? { n: TUNES.indexOf(s) + 3 } : { album: { ...s, ratingKey: s.parentRatingKey || s.ratingKey, title: s.parentTitle || s.title, parentTitle: s.originalTitle || s.grandparentTitle, thumb: s.parentThumb || s.thumb || s.grandparentThumb } }; music.from = item; if (music.guest) covers.delete(id(item)); /* its picture may have come since */ const g = sleeve(item); g.position.copy(stand.p); current = { item, spot: null, sleeve: g }; wear(item); }
    const on = music.playing && ours && !busy, soft = (v, to, k) => v + (to - v) * Math.min(1, dt * k); spin = soft(spin, on ? 1 : 0, 1.6); angle -= spin * 3.49 * dt; disc.rotation.y = angle; // 33 and a third
    swing(arm, def.parts.arm, on ? armAt(music.progress) : REST, dt); reelA.rotation.z -= spin * 1.7 * dt; reelB.rotation.z -= spin * 2.2 * dt;
    needles.forEach((m, i) => { const beat = Math.abs(Math.sin(t / 1000 * (4.1 + i * .7))) * .5 + Math.abs(Math.sin(t / 1000 * 1.9 + i)) * .5; m.rotation.z = soft(m.rotation.z, on ? .75 - beat * 1.15 : .9, 9); });
    const a = Math.atan2(head.x, head.z); if (Math.abs(turnBy(deskTo, a)) > .3) deskTo = a; desk.rotation.y += turnBy(desk.rotation.y, deskTo) * Math.min(1, dt * 3);
    if (out !== +open) { out = calm.matches ? +open : Math.max(0, Math.min(1, out + (open ? 1 : -1) * dt * 5)); desk.visible = out > 0; desk.scale.setScalar(.6 + .4 * ease(out)); desk.position.y = -.2 * (1 - ease(out)); }
    if (hover) { hover.t = Math.min(1, hover.t + dt * 6); const { spot, g } = hover, e = ease(hover.t); g.position.copy(spot.p).addScaledVector(spot.out, .02 + .06 * e); g.position.y += spot.crate ? .07 * e : 0; g.scale.setScalar(spot.k * (1 + .08 * e)); name.position.copy(g.position).addScaledVector(spot.out, spot.crate ? -.04 : .03); name.position.y += spot.crate ? .25 : -.25; name.rotation.y = Math.atan2(head.x - name.position.x, head.z - name.position.z); }
  }
  arm.rotation.y = def.parts.arm.rest;
  return { take, letGo, point, tick, shuffle, keys, get shuffled() { return shuffled; }, get changing() { return changing; }, get carrying() { return !!carrying; }, get busy() { return busy; }, get current() { return current; }, get library() { return library; }, get open() { return open; }, show, crates, spots };
}
