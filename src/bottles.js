import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Baker } from './baker.js';
import { SHELF, SHEET, stands, reach, one } from './liquor.js';
import { closeLabel } from './liquorpics.js';
import { settle } from './lean.js';

// Taking BC's own bottles off their shelves, beside the bar's window.
// On its shelf a bottle is part of the baked room, light and all. The moment you take it, its corners in the room are folded away to nothing, and one made for your hand takes its place: with glass you can see through, and a label fine enough to read up close. Back on the shelf it is the other way round. So nothing is baked twice, and fifty-six bottles cost no more to draw than before.
// How they are picked up, carried and put back is in src/carry.js. They always go back to their own spot, by themselves if need be.
const GRIP = .034; // how far under the lip a hand holds it, in metres
const GLOW = 1.25, READ = 1.6; // brighter than what stands around it, and the label more so, or you couldn't read it by the bar's lamps
const NEAR = .5; // let go of this close to its spot, or anywhere at the shelves, and it goes back

// q: a bottle in liquor.js. sheet: the picture with all the labels, for the walnut on the Nocello. env: what glass reflects
export function makeBottle(q, id, { sheet, env }) {
  const b = new Baker(), { size } = SHELF, { bins } = b; one(b, q, id, new THREE.Matrix4().makeScale(size, size, size), new THREE.Color(1, 1, 1), true);
  const lit = (list, from = .74) => mergeGeometries(list.map(({ geo, color }) => { // a little darker underneath and to one side, so that it looks round without any lamps
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, out = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const c = typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i)) : color, k = from + .2 * N.getY(i) + .1 * N.getX(i) + .1 * N.getZ(i); for (let j = 0; j < 3; j++) out[i * 3 + j] = Math.min(1, c[j] * k); }
    g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
  }));
  const g = new THREE.Group(), add = (geo, o, order = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(o)); m.renderOrder = order; g.add(m); return m; }, shiny = { vertexColors: true, envMap: env, combine: THREE.MixOperation, reflectivity: .07 };
  const papers = bins.spirits.slice(), nut = papers.length > 1 && papers.shift(), front = papers[0].geo, U = front.attributes.uv, { across: A, down: D } = SHEET; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * A - id % A, U.getY(i) * D - (D - 1 - Math.floor(id / A)));
  const behind = front.clone(), I = behind.index.array, N = behind.attributes.normal; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; // the back of the label, seen through the glass
  add(lit([...bins.flask || [], ...bins.enamel || [], ...bins.plain || [], { geo: behind, color: new THREE.Color(q.label[4]).multiplyScalar(.7).toArray() }]), shiny); add(lit([{ geo: front, color: [1, 1, 1] }], .86), { vertexColors: true, map: settle(closeLabel(q)) }).name = 'label'; if (nut) add(lit([nut]), { vertexColors: true, map: sheet });
  if (bins.clear) add(lit(bins.clear, .8), { vertexColors: true, transparent: true, opacity: q.glass ? .6 : .3, side: THREE.DoubleSide, depthWrite: false, envMap: env, reflectivity: .6 }, 2);
  for (const m of g.children) m.material.color.setScalar(m.name === 'label' ? READ : m.material.transparent ? 1 : GLOW);
  return g;
}

// Which bottle each corner of a surface belongs to, for src/lean.js: they are never joined to one another, since one of them may be away
export function shelved(place, m) { const stood = place.def.b.stood; if (!stood?.some((s) => s[m.name])) return null; const of = new Uint8Array(m.geometry.attributes.position.count); stood.forEach((s, id) => { if (s[m.name]) of.fill(id + 1, s[m.name][0], s[m.name][0] + s[m.name][1]); }); return of; }

export function bottles(place, things, { say }) {
  const part = (k) => place.group.getObjectByName(k).geometry.attributes.position, stood = place.def.b.stood, sheet = place.group.getObjectByName('spirits').material.map, kept = new Map();
  function fold(id, away) { // the corners it has in the room, all to one point, or back to where they were
    for (const [k, [from, n]] of Object.entries(stood[id])) {
      const P = part(k), a = P.array, key = `${id}:${k}`, s = from * 3, e = s + n * 3; if (away) { kept.set(key, a.slice(s, e)); for (let i = s + 3; i < e; i++) a[i] = a[s + (i - s) % 3]; } else { a.set(kept.get(key), s); kept.delete(key); }
      P.addUpdateRange(s, n * 3); P.needsUpdate = true;
    }
  }
  const near = (home) => (v) => v.distanceTo(home) < NEAR || (Math.abs(v.x) > SHELF.in - .15 && Math.abs(v.x) < SHELF.out + .15 && v.z < SHELF.z + .42 && v.y > SHELF.y.at(-1) - .2);
  return stands().map(({ q, id, p, ry }) => {
    const { r, lip, tall } = reach(q), g = new THREE.Group(); g.name = `${q.n}. ${q.k}`; g.userData.hold = lip - GRIP; let made = null;
    const t = things.add(g, { place, at: p, ry, kind: 'bottle', r, tall, size: new THREE.Vector3(r * 2 + .014, tall + .01, r * 2 + .014), shelf: {
      near: near(new THREE.Vector3(...p)),
      out(quiet) { made = makeBottle(q, id, { sheet, env: place.env }); g.add(made); fold(id, true); if (!quiet) say(`${g.name}.`); },
      back() { if (!made) return; fold(id, false); made.removeFromParent(); made.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); if (m.name === 'label') m.material.map.dispose(); m.material.dispose(); }); made = null; },
    } }); t.id = `bottle-${id}`; return t;
  });
}
