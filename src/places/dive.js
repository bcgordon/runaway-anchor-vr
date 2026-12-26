import { tools, V } from './kit.js';
import { complex } from '../complex.js'; import { seabed, sand } from '../seabed.js';
import { outside, moved, reach, tubeOut, DOCK, SEABED, LAND } from './burrow.js';

// Outside: the open sea round all the buildings, which you swim in (AIR in src/fly.js). Everything stands where it really is, measured from the lobby's elevator, y up from the lobby's floor.
// You come out of the hatch on top of the submarine, and go in again by it. What moves out here is not baked: src/sea/open.js (the water, the surface, the kelp) and `campus` in src/sea/life.js (what lives in it).
// After a change here, in complex.js, in seabed.js or in `outside` in burrow.js, run `npm run bake -- dive`.
const HILL = [-DOCK[0], -DOCK[2]], SUN = V(.22, 1, -.34).normalize().toArray(); // HILL: the middle of the island
export const HATCH = [0, 3.72, -2.4]; // the middle of its rim
export const uphill = (x, y, z, m = 0) => { const dx = x - HILL[0], dz = z - HILL[1], u = Math.min(1, Math.max(0, (LAND.top - y - SEABED) / (LAND.top - LAND.foot))); return Math.hypot(dx, dz) < reach(Math.atan2(dx, -dz), u, true) + m; }; // inside the island?
export function dive() {
  const t = tools(), { b } = t, S = {}; b.set = 'deep';
  complex(t, S, 0, { shaft: true, panes: true }); seabed(t, S, 0, { fine: true }); moved(t, [-DOCK[0], -SEABED, -DOCK[2]], () => outside(t, S, { open: true })); b.set = '';
  const [x, y, z] = HATCH;
  return { ...t, seats: [], floors: [], ground: () => null, size: 60, kind: 'dive', sand, uphill, tube: tubeOut().translate(-DOCK[0], -SEABED, -DOCK[2]), parts: { deep: { p: [0, 0, 0] } },
    doors: [{ to: 'landing', at: 'hatch', name: 'Back inside', box: [x - .62, y - .25, z - .62, x + .62, y + .5, z + .62] }], spots: { start: [0, -2.15, 0, 5.35] }, // the last of them is how high your eyes are
    sun: { dir: SUN, color: [1.1, 1.62, 1.38], soft: .12 }, sky: { low: [.10, .30, .34], high: [.34, .82, .82], sea: [.07, .17, .19] }, bake: { CUT: .004, CELL: .16 }, exposure: 1.2, fill: [.012, .03, .036], shine: { eye: [0, 6, -4], amount: .5 } };
}
