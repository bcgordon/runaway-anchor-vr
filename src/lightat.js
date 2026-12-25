import * as THREE from 'three';

// How bright the room is at one spot, for things that move about and so aren't in the baked light: what you carry, and your own hands.
// Nothing extra is baked. The light files hold the colour of every corner in the room, and the shapes hold the paint under it, so the light that fell there can be worked back out.
// Corners are put together in small patches. The light at a spot is that of the patches around it, the nearest counting most.
const CELL = .3, NEAR = .02, PAINT = .4; // CELL: the size of a patch. NEAR: how closely a thing follows what it stands on. PAINT: how light a middling colour is
const PICTURED = ['tiffany', 'labels', 'arcade', 'spirits', 'top_oym', 'top_type', 'rug', 'carpet', 'books', 'cases', 'quilt']; // baked as if white, since their colour is in their pictures (AVG in scripts/bake.mjs)
const PALE = .25; // takes a little colour out of the light, or a lime drink by an amber lamp would only be brown
const LEAST = .02; // so that nothing in your hand is ever lost in the dark

// parts: the room's shapes, from merge(). read(mood): its light file. Gives a function that sets a colour to the light at a point.
export function lightAt(def, parts, read) {
  const EXPOSURE = def.exposure || 2, patches = gather(parts), lit = {};
  function gather(parts) { // handed over, not kept: the shapes' own lists are big, and nobody needs them after this
    const shapes = Object.entries(parts).filter(([key]) => key !== 'ghost'), total = shapes.reduce((t, [, p]) => t + p.pos.length / 3, 0), ids = new Map(), sets = def.plans || [], whose = new Uint8Array(total), of = new Int32Array(total * 2), much = new Float32Array(total), paint = new Float32Array(total * 3), sums = []; let at = 0, m = 0;
    for (const [key, { pos, nor, mix, idx }] of shapes) {
      const n = pos.length / 3, set = sets.indexOf(key.split(':')[0]) + 1, area = new Float32Array(n), white = PICTURED.includes(key.split(':').at(-1));
      for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx, s = Math.sqrt(X * X + Y * Y + Z * Z) / 6; area[idx[i]] += s; area[idx[i + 1]] += s; area[idx[i + 2]] += s; }
      for (let v = 0; v < n; v++) {
        const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], w = area[v]; if (!w || mix[v * 4 + 3] || def.selfLit?.(x, z)) continue; // not what shines by itself
        const nx = nor[v * 3], ny = nor[v * 3 + 1], nz = nor[v * 3 + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), side = ay >= ax && ay >= az ? (ny > 0 ? 0 : 1) : ax >= az ? (nx > 0 ? 2 : 3) : nz > 0 ? 4 : 5;
        const k = (((Math.floor(x / CELL) + 512) * 1024 + Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512) * 6 + side; let id = ids.get(k); if (id === undefined) { ids.set(k, id = ids.size); sums.push(0, 0, 0, 0, 0, 0, 0); }
        const S = id * 7; sums[S] += x * w; sums[S + 1] += y * w; sums[S + 2] += z * w; sums[S + 3] += nx * w; sums[S + 4] += ny * w; sums[S + 5] += nz * w; sums[S + 6] += w;
        of[m * 2] = id; of[m * 2 + 1] = at + v * 3; much[m] = w; whose[m] = set; for (let i = 0; i < 3; i++) paint[m * 3 + i] = white ? 1 : mix[v * 4 + i]; m++;
      }
      at += n * 3;
    }
    const n = ids.size, where = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const S = i * 7, l = Math.hypot(sums[S + 3], sums[S + 4], sums[S + 5]) || 1; for (let k = 0; k < 3; k++) { where[i * 6 + k] = sums[S + k] / sums[S + 6]; where[i * 6 + 3 + k] = sums[S + 3 + k] / l; } }
    return { n, m, of, much, paint, where, whose };
  }
  function under(mood, plan) { // the light on each patch: three numbers, and how much each counts. A colour says little about light it hardly reflects
    const { n, m, of, much, paint, whose } = patches, here = (def.plans?.indexOf(plan) ?? 0) + 1, file = read(mood, plan), { deep = 1, tone } = def.moods[mood], out = new Float32Array(n * 6), back = Float32Array.from({ length: 256 }, (_, i) => -Math.log(1 - Math.min(.995, (i / 255) ** (2.2 / deep))) / EXPOSURE);
    for (let i = 0; i < m; i++) { if (whose[i] && whose[i] !== here) continue; const id = of[i * 2] * 6, at = of[i * 2 + 1], p = i * 3; if (tone && Math.max(paint[p + 1], paint[p + 2]) > paint[p]) continue; for (let k = 0; k < 3; k++) { out[id + k] += much[i] * back[file[at + k]]; out[id + 3 + k] += much[i] * paint[p + k]; } } // where the lamps have a tone, cool paint was changed in the bake
    return out;
  }
  const at = (mood, p, color, plan = def.plans?.[0]) => { // plan: how the room is set out, where there is more than one way
    const L = lit[mood + (plan || '')] ||= under(mood, plan), { n, where } = patches, got = [0, 0, 0], of = [0, 0, 0], { deep = 1 } = def.moods[mood];
    for (let i = 0; i < n; i++) { const a = i * 6, x = p.x - where[a], y = p.y - where[a + 1], z = p.z - where[a + 2], d = x * x + y * y + z * z, face = x * where[a + 3] + y * where[a + 4] + z * where[a + 5]; if (face <= 0 || d > 9) continue; const w = face / Math.sqrt(d) / (d + NEAR); for (let k = 0; k < 3; k++) { got[k] += L[a + k] * w; of[k] += L[a + 3 + k] * w; } }
    const c = got.map((g, k) => Math.max(LEAST, (1 - Math.exp(-EXPOSURE * PAINT * g / (of[k] || 1))) ** deep / PAINT)), grey = .3 * c[0] + .59 * c[1] + .11 * c[2], top = Math.max(1, ...c.map((v) => v + (grey - v) * PALE));
    return color.setRGB(...c.map((v) => (v + (grey - v) * PALE) / top));
  };
  at.forget = () => { for (const k in lit) delete lit[k]; }; // a lamp has been pressed
  return at;
}
