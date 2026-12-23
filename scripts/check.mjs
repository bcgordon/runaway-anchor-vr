// Puts on a pretend Quest 3 (iwer, Meta's emulator) and walks through every room, using the controllers the way a person would.
// npm run check. Needs Playwright with Chromium; it is not a dependency, so install it or point PLAYWRIGHT at one.
import { createRequire } from 'module'; import { createServer } from 'vite'; import { fileURLToPath } from 'url';
const need = createRequire(process.env.PLAYWRIGHT || import.meta.url), { chromium } = need('playwright'), root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ root, logLevel: 'error', server: { port: 5291, hmr: false } }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), page = await browser.newPage({ viewport: { width: 480, height: 320 } }), trouble = [];
page.on('pageerror', (e) => trouble.push(e.stack.slice(0, 400))); page.on('console', (m) => { if (/light was worked out|headset did not start/.test(m.text()) || (m.type() === 'error' && !/Failed to load resource/.test(m.text()))) trouble.push(m.text().slice(0, 300)); });
await page.addInitScript({ path: `${root}node_modules/iwer/build/iwer.min.js` });
await page.addInitScript(() => { const K = window.IWER; window.quest = new K.XRDevice(K.metaQuest3); quest.installRuntime({ forceInstall: true }); });
let bad = 0; const done = async () => { await browser.close(); await server.close(); process.exit(bad ? 1 : 0); };
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || more === '' ? '' : `  (${typeof more === 'string' ? more : JSON.stringify(more)})`}`); };
const run = (f, a) => page.evaluate(f, a), part = async (name, f) => { console.log(`\n${name}`); try { await f(); } catch (e) { check(name, false, e.message.slice(0, 400)); } };

await page.goto('http://localhost:5291/'); await page.waitForFunction(() => document.body.classList.contains('whole') && !document.querySelector('#enter').hidden, null, { timeout: 100000 });
await run(() => { // nothing is drawn, so the clock runs at full speed; the headset is still followed
  const { app, THREE } = bar, { renderer, camera, rig, scene } = app; renderer.render = () => { scene.updateMatrixWorld(); if (renderer.xr.isPresenting) renderer.xr.updateCamera(camera); };
  const V = (a) => new THREE.Vector3(...a), T = window.T = {
    frames: async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((ok) => { const f = app.scene.onBeforeRender; let s = renderer.info.render.frame; (renderer.xr.getSession() || window).requestAnimationFrame(ok); }); },
    wait: (ms) => new Promise((ok) => setTimeout(ok, ms)), until: async (f, ms = 8000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await T.wait(15); } return true; },
    idle: () => T.until(() => !app.busy), head: () => camera.getWorldPosition(new THREE.Vector3()), face: () => { const d = camera.getWorldDirection(new THREE.Vector3()); return Math.atan2(-d.x, -d.z); },
    me: (y, x = 0, z = 0) => { quest.position.set(x, y, z); }, c: (side) => quest.controllers[side], hand: (side) => app.hands.find((h) => h.src?.handedness === side),
    async at(side, from, to) { // hold a controller at one place in the room and point it at another
      rig.updateMatrixWorld(true); const a = rig.worldToLocal(V(from)), b = rig.worldToLocal(V(to)), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0))), c = T.c(side); c.position.set(a.x, a.y, a.z); c.quaternion.set(q.x, q.y, q.z, q.w); await T.frames(4); },
    async aim(side, to) { const h = T.head(); await T.at(side, [h.x, h.y - .12, h.z], to); return T.hand(side).found?.kind; },
    async down(side, id) { T.c(side).updateButtonValue(id, 1); await T.frames(4); }, async up(side, id) { T.c(side).updateButtonValue(id, 0); await T.frames(4); }, async press(side, id) { await T.down(side, id); await T.up(side, id); },
    async stick(side, x, y) { T.c(side).updateAxes('thumbstick', x, y); await T.frames(4); }, async flick(side, x, y) { await T.stick(side, x, y); await T.stick(side, 0, 0); },
    async go(room) { await T.idle(); await app.travel(room); await T.frames(4); }, spot: (o) => o.getWorldPosition(new THREE.Vector3()).toArray(),
  };
});
await page.click('#enter'); await run(() => T.until(() => bar.app.renderer.xr.isPresenting)); await run(() => { T.me(1.65); return T.frames(10); });
check('the headset starts', await run(() => bar.app.renderer.xr.isPresenting));

await part('The island', async () => {
  const r = await run(async () => {
    const { app } = bar, p = app.room, b = p.def.branch.tip, out = {}, d = new bar.THREE.Vector3(...b), away = Math.hypot(b[0], b[2]); out.start = [app.room.spots.start[1], p.def.hatch[2]];
    app.goTo(b[0] * (away + 1.3) / away, b[2] * (away + 1.3) / away); await T.frames(5); const y0 = p.pieces.branch.quaternion.clone(); let most = 0; for (let i = 0; i < 40; i++) { await T.frames(2); most = Math.max(most, p.pieces.branch.quaternion.angleTo(y0)); } out.sway = most;
    out.shut = !!p.shut; out.kind = await T.aim('right', b); await T.press('right', 'trigger'); out.opened = await T.until(() => !p.shut && Math.abs(p.pieces.hatch.rotation.y - p.def.parts.hatch.open) < .01); const l = p.def.lift.p;
    const [x, z] = p.spots.lift; app.goTo(x, z); await T.frames(5); out.inside = bar.canStand(x, z); const to = (w) => T.spot(p.buttons[w].face); out.up = await T.aim('right', to('up')); await T.press('right', 'trigger'); await T.wait(300); out.stay = app.room.name;
    out.down = await T.aim('right', to('down')); await T.press('right', 'trigger'); out.riding = await T.until(() => app.riding); out.where = app.room.name; await T.wait(600); await T.press('right', 'trigger'); await T.until(() => app.room.name === 'landing'); await T.idle(); out.end = app.room.name; return out; });
  check('the door is on the far side from where you land', r.start[0] * r.start[1] < 0, r.start); check('the branch sways when you are near', r.sway > .015, r.sway); check('the door starts shut, and the branch opens it', r.shut && r.kind === 'branch' && r.opened, r);
  check('there are buttons inside; up stays put', r.inside && r.up === 'lift' && r.stay === 'island', r); check('down starts the ride, and the trigger skips it', r.down === 'lift' && r.riding && r.where === 'ride' && r.end === 'landing', r);
});
await part('The lobby', async () => {
  const r = await run(async () => { const { app } = bar, p = app.room, out = { seats: p.stools.length, helmet: !!p.def.helmet }; const [x, z] = p.spots.lift; app.goTo(x, z); await T.frames(5); out.up = await T.aim('left', T.spot(p.buttons.up.face)); await T.press('left', 'trigger'); out.riding = await T.until(() => app.riding); await T.wait(600); await T.press('left', 'trigger'); await T.until(() => app.room.name === 'island'); await T.idle(); out.end = app.room.name; out.open = !app.room.shut; return out; });
  check('couches and a bench to sit on, and the helmet', r.seats >= 6 && r.helmet, r); check('up goes back to the island, with the door open', r.up === 'lift' && r.riding && r.end === 'island' && r.open, r);
});
await part('Sitting down', async () => {
  for (const [how, tall] of [['standing up', 1.68], ['sitting down for real', 1.18], ['on a low sofa for real', .95]]) {
    const r = await run(async (tall) => { const { app } = bar, off = [], n = {}; T.me(tall, .3, -.2); for (const room of ['landing', 'bar', 'pit', 'office']) { app.show(room); await T.frames(3); n[room] = app.room.stools.length; for (const s of app.room.stools) { app.sit(s); await T.frames(2); const h = T.head(), e = h.y - s.y, turn = Math.cos(T.face() - s.face); if (Math.abs(e - .77) > .02 || Math.hypot(h.x - s.x, h.z - s.z) > .1 || turn < .99) off.push([room, +e.toFixed(2), +turn.toFixed(2)]); } } return { off, n }; }, tall);
    check(`every seat puts your eyes 77 cm above it, ${how}`, !r.off.length && Object.values(r.n).every((n) => n > 0), r);
  }
  const s = await run(async () => { const { app } = bar; T.me(1.68); app.show('bar'); await T.frames(3); app.sit(app.room.stools[0]); await T.frames(3); T.me(1.15); await T.wait(2200); await T.frames(5); const a = T.head().y - app.room.stools[0].y; app.show('office'); await T.frames(3); const c = app.room.stools.find((q) => q.name === 'desk') || app.room.stools[0]; app.sit(c); await T.frames(3); return { a, desk: [T.head().y, c.y] }; });
  check('sit down for real after choosing a seat, and it puts you right again', Math.abs(s.a - .77) < .03, s);
  const f = await run(async () => { const { app, THREE } = bar, missed = []; T.me(1.65); for (const room of ['landing', 'bar', 'pit', 'office']) { app.show(room); await T.frames(3); for (const [i, s] of app.room.stools.entries()) { let ok = false; for (const [a, d] of [[0, 1], [.8, 1.1], [-.8, 1.1], [1.6, 1], [-1.6, 1], [3.1, 1], [0, 2]]) { const x = s.x - Math.sin(s.face + a) * d, z = s.z - Math.cos(s.face + a) * d; await T.at('right', [x, s.y + 1.1, z], [s.x, s.y + .1, s.z]); if (T.hand('right').found?.kind === 'stool' && T.hand('right').found.u.stool === s) { ok = true; break; } } if (!ok) missed.push([room, i]); } } return missed; });
  check('every seat can be pointed at', !f.length, f);
});
await part('Thumbsticks', async () => {
  for (const side of ['left', 'right']) {
    const r = await run(async (side) => { const { app } = bar, out = {}; T.me(1.65); app.show('bar'); await T.frames(4); app.goTo(0, 3.6, 0); await T.frames(4); const h = T.head(); await T.at(side, [h.x, 1.3, h.z], [h.x, 1.1, h.z - 2]); await T.stick(side, 0, -1); out.arc = !!T.hand(side).arc?.to; out.held = T.head().distanceTo(h); await T.wait(200); await T.stick(side, 0, 0); const k = T.head(); out.went = h.z - k.z; out.foot = app.rig.position.y; const y0 = T.face(); await T.flick(side, 1, 0); out.right = T.face() - y0; await T.flick(side, -1, 0); out.back = T.face() - y0; const b = T.head(); await T.stick(side, 0, 1); await T.wait(200); await T.stick(side, 0, 0); out.pulled = T.head().distanceTo(b); return out; }, side);
    check(`${side}: 12 o'clock aims, letting go jumps`, r.arc && r.held < .01 && r.went > .8, r); check(`${side}: left and right turn you, back does nothing, and nothing glides`, Math.abs(r.right + Math.PI / 6) < .02 && Math.abs(r.back) < .02 && r.pulled < .01, r);
  }
  const s = await run(async () => { const { app } = bar, s = app.room.stools[2]; app.goTo(s.x, s.z + 1.6, 0); await T.frames(4); const h = T.head(); let to = null; for (let y = 1.6; y > .2 && to !== s; y -= .1) { await T.at('right', [h.x, 1.3, h.z], [s.x, y, s.z]); await T.stick('right', 0, -1); to = T.hand('right').arc?.to?.seat; if (to !== s) { T.hand('right').arc = null; await T.stick('right', 0, 0); app.goTo(s.x, s.z + 1.6, 0); await T.frames(2); } } await T.stick('right', 0, 0); return { ok: to === s, sat: app.seat === s }; });
  check('the jump can land you in a seat', s.ok && s.sat, s);
});
await part('The bar', async () => {
  const r = await run(async () => {
    const { app } = bar, out = {}, { MENU } = await import('/src/menu.js'), d = MENU.sections[0].drinks[0]; T.me(1.65); app.show('bar'); await T.frames(4); app.goTo(0, -1.0, 0); await T.frames(4); app.serve(d); await T.wait(600); const t = app.served, card = app.card.mesh; out.card = card.visible;
    out.kind = await T.aim('right', T.spot(card)); await T.press('right', 'trigger'); out.pressed = !card.visible; app.serve(d); await T.wait(600); const g = app.served, q = T.spot(g.g); await T.at('right', [q[0], q[1] + .09, q[2] + .02], [q[0], q[1], q[2] - 1]); await T.down('right', 'squeeze'); out.held = app.things.of(T.hand('right').c) === g; out.still = card.visible;
    await T.at('right', [q[0] - .5, q[1] + .2, q[2]], [q[0] - .5, q[1] + .1, q[2] - 1]); await T.up('right', 'squeeze'); await T.wait(500); out.dropped = !card.visible; out.rest = [g.g.position.y - q[1], g.g.position.x - q[0]];
    // carry it to the listening room and leave it there, then the office
    const p = T.spot(g.g); app.goTo(p[0], -1.0, 0); await T.frames(4); out.point = await T.aim('left', [p[0], p[1] + .08, p[2]]); await T.down('left', 'trigger'); out.taken = app.things.of(T.hand('left').c) === g; await T.go('pit'); out.with = app.things.of(T.hand('left').c) === g && app.room.name; const [a, b, c] = app.room.def.drinks[0]; await T.at('left', [a + .12, b + .2, c], [a + .12, b + .1, c - 1]); await T.up('left', 'trigger'); await T.wait(500); out.table = [g.place.name, g.g.position.y - b]; out.pit = app.things.things.filter((x) => x.place.name === 'pit').length; return out; });
  check('press the drink card and it goes', r.card && r.kind === 'card' && r.pressed, r); check('pick the drink up with the grip; the card stays until you put it down', r.held && r.still && r.dropped, r); check('it stands on the bar where you let go', Math.abs(r.rest[0]) < .03 && r.rest[1] < -.3, r.rest);
  check('hold the trigger to take it to another room, and leave it on a table there', r.taken && r.with === 'pit' && r.table[0] === 'pit' && Math.abs(r.table[1]) < .06, r); check('there are drinks to pick up in the listening room', r.pit >= 3, r);
  const m = await run(async () => { const { app, THREE } = bar; T.me(1.65); app.show('bar'); await T.frames(4); const p = app.room, light = () => { let s = 0, n = 0; p.group.traverse((o) => { const c = o.geometry?.attributes.color; if (c && o.material.vertexColors && c.array instanceof Uint16Array) for (let i = 0; i < c.array.length; i += 31) { s += c.array[i]; n++; } }); return Math.round(s / n); }, out = {}; for (const [i, name] of p.moodNames.entries()) { if (i !== p.mood) p.setMood(i)(1); out[name] = light(); } p.setMood(0)(1);
    app.goTo(p.dialBoard.getWorldPosition(new THREE.Vector3()).x, 3.6, Math.PI); await T.frames(4); const b = p.dialBoard, r = p.def.dial.r * .6, a = (3 + .5) / 4 * Math.PI * 2, at = b.localToWorld(new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, 0)).toArray(), kind = await T.aim('right', at); await T.press('right', 'trigger'); await T.wait(1300); return { out, kind, mood: p.moodNames[p.mood] }; });
  check('four lights, each clearly different, Last call the darkest', Object.keys(m.out).join() === 'Evening,Sun rays,Late night,Last call' && m.out['Last call'] < m.out['Late night'] * .7 && m.out['Late night'] < m.out.Evening * .8, m.out); console.log('      ', JSON.stringify(m.out)); check('the dial turns to Last call', m.kind === 'dial' && m.mood === 'Last call', m);
});
await part('The listening room', async () => {
  const r = await run(async () => { const { app } = bar, out = {}; T.me(1.65); app.show('pit'); await T.frames(6); const q = app.records; out.first = q.open; await T.press('right', 'a-button'); out.a = q.open; await T.press('right', 'a-button'); out.again = q.open; await T.press('left', 'x-button'); out.x = q.open; await T.press('left', 'x-button'); out.shut = q.open; return out; });
  check('the music controls start closed, and A or X opens and closes them', !r.first && r.a && !r.again && r.x && !r.shut, r);
});
await part('The office', async () => {
  const r = await run(async () => {
    const { app } = bar, m = app.music, out = {}; T.me(1.65); if (m.playing) m.toggle(); app.show('office'); await T.frames(4); const g = app.deck.glass, p = T.spot(g), row = g.userData.rows.find((r) => Math.abs(r.left * 1500 - 856) < 3 && Math.abs(r.top * 1020 - 805) < 3); out.row = !!row; const [w, h] = g.userData.size, at = g.localToWorld(new bar.THREE.Vector3(((row.left + row.right) / 2 - .5) * w, (.5 - (row.top + row.bottom) / 2) * h, 0)).toArray(), n = new bar.THREE.Vector3(0, 0, 1).applyQuaternion(g.getWorldQuaternion(new bar.THREE.Quaternion()));
    await T.at('right', [at[0] + n.x * .8, at[1] + n.y * .8 + .1, at[2] + n.z * .8], at); out.kind = T.hand('right').found?.kind; await T.press('right', 'trigger'); await T.wait(900); out.playing = m.playing; out.home = m.home; out.here = m.el.volume; out.spin = app.deck.spin; app.show('bar'); await T.frames(3); out.bar = m.el.volume; app.show('pit'); await T.frames(3); out.pit = m.el.volume;
    m.toggle(); m.toggle(); out.back = m.home; out.loud = m.el.volume; app.show('office'); await T.frames(3); out.drift = m.el.volume; m.toggle(); return out; });
  check('press play by the record player: the music is in the office, and the record turns', r.kind === 'panel' && r.playing && r.home === 'office' && r.here > .6 && r.spin > .3, r); check('the bar hears it through the door', r.bar > .05 && r.bar < r.here * .4, r); check('music started elsewhere still drifts into the office', r.back === 'house' && r.loud > .6 && r.drift > .05 && r.drift < r.loud * .4, r);
  const o = await run(async () => { const { app } = bar, out = {}; app.show('office'); await T.frames(4); const all = app.things.things.filter((t) => t.kind === 'keepsake'); out.n = all.length; const [a, b] = all, q = T.spot(a.g), was = a.g.position.clone(); app.goTo(q[0], q[2]); await T.at('right', [q[0], q[1] + .07, q[2]], [q[0], q[1], q[2] - 1]); await T.down('right', 'squeeze'); out.held = app.things.of(T.hand('right').c) === a; await T.at('right', [q[0], 1.2, q[2] + .6], [q[0], 1.2, q[2] - 1]); await T.up('right', 'squeeze'); await T.wait(400); out.home = a.g.position.distanceTo(was);
    const p = T.spot(b.g); await T.at('left', [p[0], p[1] + .07, p[2]], [p[0], p[1], p[2] - 1]); await T.down('left', 'trigger'); out.two = app.things.of(T.hand('left').c) === b; await T.go('bar'); out.left = b.place.name; out.empty = !app.things.of(T.hand('left').c); await T.up('left', 'trigger'); return out; });
  check('two otters, which you can pick up', o.n === 2 && o.held && o.two, o); check('an otter let go in the air, or taken out of the room, goes back to its place', o.home < .02 && o.left === 'office' && o.empty, o);
});
check('no errors along the way', !trouble.length, trouble.join('\n')); console.log(bad ? `\n${bad} did not pass.` : '\nAll passed.'); await done();
