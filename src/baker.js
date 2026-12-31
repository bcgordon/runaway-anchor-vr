import * as THREE from 'three';

// Collects every shape that never moves. Shapes with the same surface are merged into one mesh, and
// their light and shadow come from light/, which `npm run bake` works out ahead of time.
// So the headset does no lighting at all, and the room can have as many lamps as we like.

export class Baker {
  constructor() { this.bins = {}; this.lamps = []; this.blocks = []; this.solids = []; this.turned = []; this.set = ''; this.wired = ''; this.hue = null; } // turned: { p, size, ry }, more things you can't point through, at an angle

  // Some rooms can be set out in more than one way. Whatever f puts in belongs to that setting only: its shapes, its lamps, and what you can't walk or point through.
  within(set, f, ...lists) {
    const all = [this.lamps, this.blocks, this.solids, this.turned, ...lists], from = all.map((l) => l.length); this.set = set; f(); this.set = '';
    all.forEach((l, i) => { for (const q of l.slice(from[i])) q.set = set; });
  }

  // A lamp you can press (see lamps.js). What f puts in glows, and shines, for that lamp only, and has light of its own.
  wire(name, f) { this.wired = name; f(); this.wired = ''; }

  // hue: [what lamps throw, what glows, how much stronger the lamps are], for a lighting that turns them another colour. Only the warm ones turn. The low lamps (pool), one that is always as bright (on), and whatever is marked warm stay as they are.
  turns(color, { pool, on, warm }) { if (!this.hue || pool || on || warm || typeof color === 'function') return false; const c = new THREE.Color(color); return c.r > c.b * 1.15; }

  // spread: how soft its shadows are. down: 0 shines all round, 1 is a downlight.
  // only: shines on the shapes with this prefix and nothing else, for a lamp that is not always there.
  lamp(x, y, z, color, power, { spread = .12, down = 0, only = '', ...o } = {}) { if (this.turns(color, o)) { color = this.hue[0]; power *= this.hue[2]; } this.lamps.push({ p: [x, y, z], c: new THREE.Color(color).multiplyScalar(power).toArray(), spread, down, only, wire: this.wired }); }

  // Something you can't point through. solid: you can't walk through it either.
  block(x0, y0, z0, x1, y1, z1, solid = true) { this.blocks.push([x0, y0, z0, x1, y1, z1]); if (solid) this.solids.push([x0, z0, x1, z1]); }

  // mat: which surface (see SURFACES in place.js). emit: how brightly it glows. grain: the way wood runs.
  // ownUV keeps the shape's own texture layout.
  // set: while it is set, everything added is kept apart under that name, as if marked `name:`, unless it has a mark already.
  add(geo, color, { at, mat = 'plain', emit = 0, grain = 'x', ownUV = false, ...o } = {}) {
    if (emit && this.turns(color, o)) color = this.hue[1];
    let m = at instanceof THREE.Matrix4 ? at : new THREE.Matrix4();
    if (Array.isArray(at)) m = m.compose(new THREE.Vector3(at[0], at[1], at[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(at[3] || 0, at[4] || 0, at[5] || 0)), new THREE.Vector3(1, 1, 1));
    const g = geo.clone().applyMatrix4(m), P = g.attributes.position, N = g.attributes.normal;
    if (!ownUV) { // wrap the texture on by position, so grain runs true across every piece
      const uv = new Float32Array(P.count * 2);
      for (let i = 0; i < P.count; i++) {
        const c = { x: P.getX(i), y: P.getY(i), z: P.getZ(i) }, ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
        const flat = ax > ay && ax > az ? ['y', 'z'] : ay > az ? ['x', 'z'] : ['x', 'y'], u = flat.includes(grain) ? grain : flat[0], w = flat.find((k) => k !== u);
        uv[i * 2] = c[u] / 2; uv[i * 2 + 1] = c[w];
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    (this.bins[this.set && !mat.includes(':') ? `${this.set}:${mat}` : mat] ||= []).push({ geo: g, color: typeof color === 'function' ? color : new THREE.Color(color).toArray(), emit, wire: emit ? this.wired : '' });
  }

  box(x, y, z, w, h, d, color, o = {}) {
    const s = o.step || .22, n = (l) => Math.min(120, Math.max(1, Math.ceil(l / s)));
    this.add(new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), color, { ...o, at: [x, y, z, ...(o.rot || [])] });
  }
  // The same, given by its edges instead of its middle.
  span(x0, y0, z0, x1, y1, z1, color, o) { this.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color, o); }
  // Turned on a lathe: a profile of [radius, height] points. from/sweep make a part turn.
  lathe(points, seg, color, { from = 0, sweep = Math.PI * 2, ...o } = {}) { this.add(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg, from, sweep), color, o); }

  // One geometry per surface. `mix` holds per-corner base colour and glow, used only by the bake.
  merge() {
    const out = {};
    for (const mat of Object.keys(this.bins).sort()) {
      const items = this.bins[mat], wires = []; let nv = 0, ni = 0;
      for (const { geo } of items) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), mix = new Float32Array(nv * 4), idx = new Uint32Array(ni), skins = new Uint8Array(nv); let v = 0, k = 0;
      for (const { geo, color, emit, wire, skin = 0 } of items) {
        const n = geo.attributes.position.count; if (skin) skins.fill(skin, v, v + n); if (wire) wires.push([wire, v, n]); pos.set(geo.attributes.position.array, v * 3); nor.set(geo.attributes.normal.array, v * 3); uv.set(geo.attributes.uv.array, v * 2);
        const tone = geo.attributes.tone; // how light or dark each corner is, or its own colour, for shapes that carry it
        for (let i = 0; i < n; i++) mix.set([...(typeof color === 'function' ? color(geo.attributes.position.getX(i), geo.attributes.position.getY(i), geo.attributes.position.getZ(i), geo.attributes.normal.getY(i)) : color), emit], (v + i) * 4);
        if (tone) for (let i = 0; i < n * 3; i++) mix[(v + Math.floor(i / 3)) * 4 + i % 3] *= tone.getComponent(Math.floor(i / 3), tone.itemSize === 3 ? i % 3 : 0);
        if (geo.index) for (let i = 0; i < geo.index.count; i++) idx[k++] = v + geo.index.getX(i); else for (let i = 0; i < n; i++) idx[k++] = v + i;
        v += n; geo.dispose();
      }
      out[mat] = { pos, nor, uv, mix, idx, wires, skins }; // wires: which corners glow with a lamp you can press: its name, the first of them, and how many. skins: what each corner is made of, in the dream house (src/dream/skins.js)
    }
    return out;
  }
}
