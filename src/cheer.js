import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvas, texture } from './paint.js';
import { memory } from './link.js';
import { BAR, DIAL, PORT, PORTS } from './layout.js';
import { WINDOWS } from './places/pit.js';

// The holiday decorations: a tree and two wreaths in the lobby, strings of small lights in the bar, and in the listening room a little tree, greenery over the windows and a string of lights round the glass eye.
// They stand apart from the rooms and are not in the baked light, so they can go up and come down without a bake.
// After the last day they are gone by themselves. For another year, change UNTIL.
export const UNTIL = new Date(2027, 0, 2); // midnight after New Year's Day, wherever the visitor is
export const festive = (now = new Date()) => now < UNTIL;

const kept = memory('runaway-anchor-cheer'), BULBS = [0xff5a3c, 0x4fd070, 0xffc65c], PINE = [0x2f6b45, 0x3b7c4c, 0x26593c], RED = 0xb8322a, GOLD = 0xe2ad48, CREAM = 0xf3e6c8;
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), LAMP = V(-.35, .85, .4).normalize();

// Collects painted shapes into one mesh. Each corner is lit once, here: brighter on top, darker wherever `dark` says it is tucked in.
export function heap() {
  const all = [];
  return {
    add(geo, color, at = new THREE.Matrix4(), dark = null) {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(at), P = g.attributes.position, N = g.attributes.normal, c = new THREE.Color(color), out = new Float32Array(P.count * 3), p = V(), n = V();
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const l = (.42 + .3 * Math.max(0, n.y) + .5 * Math.max(0, n.dot(LAMP))) * (dark ? dark(p) : 1); out.set([c.r * l, c.g * l, c.b * l], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv'); all.push(g);
    },
    get empty() { return !all.length; }, geometry: () => mergeGeometries(all),
  };
}
const put = (p, dir = UP, s = 1) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, dir), typeof s === 'number' ? V(s, s, s) : s);

let halo = null; const glowing = () => (halo ||= (() => { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [t, a] of [[0, .85], [.18, .5], [.45, .16], [1, 0]]) q.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return texture(c); })());

export function cheer(place) {
  if (!festive() || !['landing', 'bar', 'pit'].includes(place.name)) return null;
  const root = new THREE.Group(), things = heap(), bulbs = BULBS.map(() => []), halos = BULBS.map(() => []), lights = []; let n = 0; place.group.add(root);
  // A small bulb. out: which way its light falls on what is behind it. near: how wide that pool is.
  const bulb = (p, { hang = V(0, -1, 0), out = V(0, 0, 1), size = 1, near = .1, k = n++ % 3 } = {}) => {
    bulbs[k].push(new THREE.SphereGeometry(.018, 8, 6).scale(1, 1.4, 1).applyMatrix4(put(p.clone().addScaledVector(hang, .022 * size), hang, size)));
    halos[k].push(new THREE.PlaneGeometry(near * 2, near * 2).applyMatrix4(new THREE.Matrix4().compose(p.clone().addScaledVector(hang, .022 * size).addScaledVector(out, -.014), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), out), V(1, 1, 1)))); lights.push([p, BULBS[k]]);
  };
  const wire = (pts, closed = false) => things.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 2, .003, 4, closed), 0x2b2624);
  const swag = (a, b, dips, every, out, drop = .08) => { const N = dips * 8, pts = Array.from({ length: N + 1 }, (_, i) => { const s = (i / 8) % 1, v = V().lerpVectors(a, b, i / N); v.y -= drop * 4 * s * (1 - s); return v; }); wire(pts); pts.forEach((p, i) => { if (i % every === 1) bulb(p, { out }); }); };
  // A string round a porthole, on the wall just outside its brass.
  const ringOf = (mid, r, side, out, count = 18) => { const at = (a) => mid.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(UP, Math.sin(a) * r), pts = Array.from({ length: count * 2 }, (_, i) => at(i / count * Math.PI)); wire(pts, true); for (let i = 0; i < count; i++) { const p = at((i + .5) / count * Math.PI * 2); bulb(p, { hang: p.clone().sub(mid).normalize(), out, size: .85, near: .085 }); } };
  // Evergreen: many small sprigs, each a flat, pointed leaf shape.
  const sprig = new THREE.ConeGeometry(1, 1, 5, 1).translate(0, .5, 0), leaf = (p, dir, long, wide, dark) => things.add(sprig, PINE[n++ % 3], put(p, dir.normalize(), V(wide, long, wide * .55)), dark);

  let solid = null, tall = null; // where the tree is, for walking round it and for flying round it
  // a tree in a tub. at: where. H: how high. top(M): puts something on the tip. parcels: [along, ahead, turn, lean, size, paper, ribbon], from its middle
  const tree = (at, H, top, parcels) => {
    const base = .3, wideAt = (y) => .4 * (1 - (y - base) / (H - base)) ** .85, turn = (i) => i * 2.399963, inside = (p) => { const r = Math.hypot(p.x - at.x, p.z - at.z) / Math.max(.05, wideAt(Math.min(H - .02, Math.max(base, p.y)))); return .3 + .85 * Math.min(1, r) ** 1.6; };
    things.add(new THREE.CylinderGeometry(.03, .04, .3, 10), 0x5a3a22, new THREE.Matrix4().makeTranslation(at.x, .28, at.z)); things.add(new THREE.ConeGeometry(.24, H - base - .14, 14), 0x1c4530, new THREE.Matrix4().makeTranslation(at.x, (H + base) / 2 + .02, at.z), inside);
    for (let i = 0; i < 560; i++) { const t = 1 - Math.sqrt(1 - (i + .5) / 560), y = base + (H - base - .05) * t, a = turn(i), r = wideAt(y), d = V(Math.sin(a), -.42 + .75 * t, Math.cos(a)), long = .1 + r * .42; leaf(V(at.x + Math.sin(a) * (r - long * .8), y + .07, at.z + Math.cos(a) * (r - long * .8)), d, long, .034 + r * .035, inside); }
    // its tub, and the parcels round it
    things.add(new THREE.CylinderGeometry(.17, .135, .22, 24), 0x6b4128, new THREE.Matrix4().makeTranslation(at.x, .115, at.z)); for (const [y, r] of [[.05, .146], [.19, .169]]) things.add(new THREE.TorusGeometry(r, .009, 6, 28).rotateX(Math.PI / 2), GOLD, new THREE.Matrix4().makeTranslation(at.x, y, at.z));
    const parcel = (x, z, ry, tip, [w, h, d], paper, ribbon) => { const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tip, ry, 0, 'YXZ')).setPosition(x, h / 2 * Math.cos(tip) + d / 2 * Math.abs(Math.sin(tip)) + .002, z), on = (g, c, ...o) => things.add(g, c, M.clone().multiply(new THREE.Matrix4().makeTranslation(...o))); on(new THREE.BoxGeometry(w, h, d), paper, 0, 0, 0); on(new THREE.BoxGeometry(.022, h + .004, d + .004), ribbon, 0, 0, 0); on(new THREE.BoxGeometry(w + .004, h > d ? .022 : h + .004, h > d ? d + .004 : .022), ribbon, 0, 0, 0); const face = h > d ? [0, 0, d / 2 + .012] : [0, h / 2 + .012, 0]; for (const s of [-1, 1]) on(new THREE.TorusGeometry(.024, .007, 6, 14).scale(1.3, .8, 1).rotateX(h > d ? 0 : -Math.PI / 2 + .5), ribbon, face[0] + s * .03, face[1], face[2]); };
    for (const [x, z, ...q] of parcels) parcel(at.x + x, at.z + z, ...q); top(at.x, H + .07, at.z);
    { const pts = []; for (let i = 0; i <= 150; i++) { const t = i / 150, y = base + .05 + (H - base - .16) * t, a = t * 6.5 * Math.PI * 2, r = wideAt(y) + .012; pts.push(V(at.x + Math.sin(a) * r, y + .03 * Math.sin(i * 1.3), at.z + Math.cos(a) * r)); if (i % 3 === 1) bulb(pts[i], { out: V(Math.sin(a), .2, Math.cos(a)).normalize(), size: .9, near: .085 }); } wire(pts); }
    for (let i = 0; i < 26; i++) { const t = 1 - Math.sqrt(1 - (i + .5) / 27), y = base + .02 + (H - base - .2) * t, a = turn(i) + .6, r = wideAt(y) + .012, s = .026 - .008 * t, p = V(at.x + Math.sin(a) * r, y, at.z + Math.cos(a) * r); things.add(new THREE.SphereGeometry(s, 14, 10), [RED, GOLD, CREAM][i % 3], put(p)); things.add(new THREE.CylinderGeometry(s * .25, s * .25, s * .4, 8), GOLD, put(p.clone().add(V(0, s * 1.1, 0)))); }
    { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 6, 32, 32, 32); q.addColorStop(0, 'rgba(12,6,3,.75)'); q.addColorStop(.5, 'rgba(12,6,3,.45)'); q.addColorStop(1, 'rgba(12,6,3,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const under = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture(c), transparent: true, depthWrite: false })); under.position.set(at.x - .06, .006, at.z + .04); root.add(under); } // its shadow on the floor
    solid = [at.x - .3, at.z - .3, at.x + .3, at.z + .3]; tall = [at.x - .16, 0, at.z - .16, at.x + .16, H + .1, at.z + .16];
  };
  const starfish = (x, y, z) => { const arm = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .036 : .095; arm[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const star = new THREE.ExtrudeGeometry(arm, { depth: .012, bevelEnabled: true, bevelThickness: .012, bevelSize: .014, bevelSegments: 2 }).translate(0, 0, -.006); things.add(star, 0xf5b83f, new THREE.Matrix4().makeRotationY(-.7).setPosition(x, y, z)); for (let i = 0; i < 5; i++) for (const r of [.03, .055, .076]) for (const s of [-1, 1]) { const a = i * Math.PI * .4; things.add(new THREE.SphereGeometry(.0055, 6, 4), 0xffe2a0, new THREE.Matrix4().makeRotationY(-.7).setPosition(x, y, z).multiply(new THREE.Matrix4().makeTranslation(Math.sin(a) * r, Math.cos(a) * r, s * .018))); } };
  const gold45 = (x, y, z) => { const M = (d) => new THREE.Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x, y + .02, z).multiply(new THREE.Matrix4().makeTranslation(0, 0, d)), disc = (r, long, c) => things.add(new THREE.CylinderGeometry(r, r, long, 40).rotateX(Math.PI / 2), c, M(0)); disc(.092, .008, 0xf5b83f); for (const r of [.05, .06, .07, .08]) for (const s of [-1, 1]) things.add(new THREE.TorusGeometry(r, .0012, 4, 40), 0xc48a28, M(s * .0042)); disc(.036, .0095, RED); disc(.013, .011, 0x24170f); }; // a gold record, facing the middle of the room
  const bow = (p, out, s = 1) => { const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(UP, out), UP, out)), M = (x, y, z, r) => new THREE.Matrix4().compose(p, q, V(s, s, s)).multiply(new THREE.Matrix4().makeRotationZ(r).setPosition(x, y, z)); for (const k of [-1, 1]) { things.add(new THREE.TorusGeometry(.034, .011, 8, 20).scale(1.35, .8, 1.3), RED, M(k * .045, .008, .004, k * .35)); things.add(new THREE.BoxGeometry(.026, .13, .006), RED, M(k * .03, -.075, 0, k * .32)); } things.add(new THREE.SphereGeometry(.017, 12, 8), RED, M(0, 0, .012, 0)); };
  // a wreath flat against a door. mid: its middle. out: which way the door faces. side: along the door. R: how wide, from the middle
  const wreath = (mid, out, side, R = .325) => { const to = (a, r, o = 0) => mid.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(UP, Math.sin(a) * r).addScaledVector(out, o), low = (p) => .5 + .6 * Math.min(1, Math.max(0, p.clone().sub(mid).dot(out) / .06));
    for (let i = 0; i < 230; i++) { const a = i / 230 * Math.PI * 2, w = i * 2.399963, d = to(a + Math.PI / 2, 1).sub(mid).addScaledVector(to(a, 1).sub(mid), Math.sin(w) * .8).addScaledVector(out, .1 + .55 * Math.max(0, Math.cos(w))); leaf(to(a, R + Math.sin(w) * .022, .012 + .014 * Math.max(0, Math.cos(w))), d, .085, .017, low); }
    for (let i = 0; i < 12; i++) bulb(to((i + .5) / 12 * Math.PI * 2, R + (i % 2 ? .02 : -.02), .058), { hang: out, out, size: .6, near: .07 });
    bow(to(-Math.PI / 2, R, .06), out);
  };
  // Evergreen hung along a line. at(t): a spot on it, t from 0 to 1. out(t): away from the wall. long: how long it is
  const garland = (at, out, long, thick = .05) => { const m = Math.round(long * 105), a = V(), b = V(); for (let i = 0; i < m; i++) { const t = (i + .5) / m, w = i * 2.399963, o = out(t), p = at(t); a.subVectors(at(Math.min(1, t + .01)), at(Math.max(0, t - .01))).normalize(); b.crossVectors(a, o).normalize(); const f = Math.cos(w) * .5 + .45, d = a.clone().multiplyScalar(i % 2 ? 1 : -1).multiplyScalar(.75).addScaledVector(b, Math.sin(w) * .9).addScaledVector(o, f * .7); leaf(p.clone().addScaledVector(o, .012 + .02 * Math.max(0, f)).addScaledVector(b, Math.sin(w) * .014), d, thick * 1.75, thick * .34, () => .55 + .45 * Math.max(0, f)); } const k = Math.round(long / .15); for (let i = 0; i < k; i++) { const t = (i + .5) / k, o = out(t); bulb(at(t).addScaledVector(o, .055), { out: o, size: .75, near: .085 }); } };
  if (place.name === 'bar') {
    swag(V(-3.5, 3.02, -3.52), V(3.5, 3.02, -3.52), 9, 2, V(0, 0, 1));
    for (const s of [-1, 1]) for (const x of PORTS) ringOf(V(s * x, PORT.y, 4.93), PORT.r + .1, V(-1, 0, 0), V(0, 0, -1));
    swag(V(4.9, 3.2, -1.65), V(4.9, 3.2, 4.5), 8, 2, V(-1, 0, 0));
  } else if (place.name === 'pit') {
    // greenery over each window, down both sides of it, with a bow at the corners
    const R = place.def.size, on = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r), inward = (a) => on(a, -1, 0);
    for (const w of WINDOWS) { const at = (t) => on(w + (t - .5) * .63, R - .1, 2.67 - .2 * 4 * t * (1 - t)); garland(at, (t) => inward(w + (t - .5) * .63), .63 * R); for (const s of [-1, 1]) { const a = w + s * .315; garland((t) => on(a, R - .1, 2.66 - .42 * t), () => inward(a), .42, .045); bow(on(a, R - .17, 2.66), inward(a), 1.15); } }
    // a string of lights round the glass eye, over the record player
    { const n = 44, at = (i) => on(i / n * Math.PI * 2, 1.47, 3.925), pts = Array.from({ length: n * 2 }, (_, i) => at(i / 2)); wire(pts, true); for (let i = 0; i < n; i++) bulb(at(i + .5), { out: V(0, -1, 0), size: 1.25, near: .13 }); }
    garland((t) => V(-1.02 + 2.04 * t, .585 - .05 * Math.abs(Math.sin(t * Math.PI * 3)), -3.488), () => V(0, 0, 1), 2.04, .04); // along the front of the hi-fi
    wreath(V(0, 1.5, R - .17), V(0, 0, -1), V(1, 0, 0)); // on the way out
    tree(on(-.72, 3.66, 0), 1.38, gold45, [[.3, .02, .5, -.3, [.315, .315, .02], RED, GOLD], [.12, -.33, .2, 0, [.3, .06, .3], 0x1e3f5c, CREAM], [.12, -.33 + .02, .5, 0, [.17, .2, .13], CREAM, RED]]); // records, mostly
  } else {
    tree(V(1.62, 0, -.74), 1.62, starfish, [[-.3, -.1, -1.05, 0, [.2, .12, .16], RED, GOLD], [-.14, .27, -.5, -.3, [.315, .315, .02], 0x1e3f5c, CREAM]]); // by the listening room's door
    for (const s of [-1, 1]) { const { box } = place.doors[s < 0 ? 0 : 1]; wreath(V(s * 2.14, 1.5, (box[2] + box[5]) / 2), V(-s, 0, 0), V(0, 0, 1)); } // round the round sign on each door
  }

  const shape = things.geometry(), painted = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true })); painted.lamplit = true; root.add(painted); place.tint?.(painted);
  // The bulbs' own colour on the needles and ribbons around them, worked out once and laid over the top. It stays when the room's lamps go down.
  const spill = new THREE.Group(); root.add(spill); if (place.name !== 'bar') {
    const g = shape.clone(), P = g.attributes.position, C = g.attributes.color, N = g.attributes.normal, own = C.array, out = new Float32Array(own.length), p = V(), m = V(), d = V(), tints = BULBS.map((c) => new THREE.Color(c));
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); m.fromBufferAttribute(N, i); for (let j = 0; j < lights.length; j++) { d.subVectors(lights[j][0], p); const q = d.lengthSq(); if (q > .03) continue; const f = .003 / (q + .0009) * (1 - q / .03) * (.45 + .55 * Math.max(0, d.dot(m) / Math.sqrt(q + 1e-6))), t = tints[BULBS.indexOf(lights[j][1])]; out[i * 3] += t.r * f * (.1 + own[i * 3]); out[i * 3 + 1] += t.g * f * (.1 + own[i * 3 + 1]); out[i * 3 + 2] += t.b * f * (.1 + own[i * 3 + 2]); } }
    const keep = []; for (let i = 0; i < P.count; i += 3) if (Math.max(...out.subarray(i * 3, i * 3 + 9)) > .006) keep.push(i, i + 1, i + 2); g.setIndex(keep); // only where there is something to see
    g.setAttribute('color', new THREE.BufferAttribute(out, 3)); spill.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth })));
  }
  const colours = BULBS.map((c, k) => { const lit = new THREE.Color(c).lerp(new THREE.Color(0xffffff), .03), core = new THREE.Mesh(mergeGeometries(bulbs[k]), new THREE.MeshBasicMaterial({ color: lit })), pool = new THREE.Mesh(mergeGeometries(halos[k]), new THREE.MeshBasicMaterial({ map: glowing(), color: c, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); pool.renderOrder = 2; root.add(core, pool); return { core, pool, lit }; });
  place.tick.push((t) => { board.material.color.setScalar(place.plate ?? 1); if (!me.on) return; colours.forEach(({ core, pool, lit }, k) => { const s = (.86 + .14 * Math.sin(t * .9 + k * 2.1)) * (place.plate ?? 1); core.material.color.copy(lit).multiplyScalar(s); pool.material.opacity = .5 * s; }); }); // a slow, small change, one colour after another

  // The switch, by the lighting dial. It works the lights and decorations in all three rooms.
  const plate = new THREE.Group(), W = .22, Hh = .11, [c, g] = canvas(660, 330), face = texture(c), board = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), new THREE.MeshBasicMaterial({ map: face })); place.group.add(plate);
  if (place.name === 'bar') { plate.position.set(DIAL.p[0], BAR.top + .036, -2.574); plate.rotation.set(-1.32, DIAL.ry, 0, 'YXZ'); plate.scale.setScalar(.85); } else if (place.name === 'pit') { const { p, ry } = place.def.dial; plate.position.set(-Math.sin(ry) * 4.062, p[1] - .235, -Math.cos(ry) * 4.062); plate.rotation.y = ry; } else { const { p, ry } = place.def.dial; plate.position.set(-2.128, 1.03, p[2]); plate.rotation.y = ry; } // in the lobby it is on the walnut under the dial, where the wall is flat, and in the bar it lies on the counter at the foot of it
  const back = heap(); back.add(new THREE.BoxGeometry(W + .024, Hh + .024, .03).translate(0, 0, -.017), GOLD); const brass = new THREE.Mesh(back.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); brass.lamplit = true; plate.add(brass, board); place.tint?.(brass); board.userData = { kind: 'cheer' };
  const draw = () => { g.fillStyle = '#1e3f5c'; g.fillRect(0, 0, 660, 330); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f7ecd4'; g.font = '900 84px Lato'; g.fillText('Holiday lights', 330, 92); for (const [i, s] of ['On', 'Off'].entries()) { const now = me.on === !i; g.fillStyle = now ? '#f0d396' : '#173149'; g.fillRect(40 + i * 300, 166, 280, 126); g.fillStyle = now ? '#1e3f5c' : '#b9c4cd'; g.font = '900 84px Lato'; g.fillText(s, 180 + i * 300, 232); } face.needsUpdate = true; };

  const swap = (list, item, on) => { const i = list.indexOf(item); if (on && i < 0) list.push(item); if (!on && i >= 0) list.splice(i, 1); };
  const block = solid && new THREE.Mesh(new THREE.CylinderGeometry(.16, .42, 1.5, 12).translate(solid[0] + .3, .8, solid[1] + .3), new THREE.MeshBasicMaterial({ visible: false })); if (block) { block.userData.kind = 'wall'; root.add(block); }
  const me = { place, on: true, over: false, root, plate, board, tall,
    set(on) { me.on = on && !me.over; root.visible = me.on; if (solid) { swap(place.solids, solid, me.on); swap(place.blocks, tall, me.on); swap(place.hits, block, me.on); } plate.visible = !me.over; swap(place.hits, board, !me.over); draw(); },
    check(now) { if (!me.over && !festive(now)) { me.over = true; me.set(false); return true; } return false; } }; // the holidays can end while you are in here
  me.set(kept.get() !== 'off'); return me;
}
export const remember = (on) => kept.set(on ? '' : 'off');
