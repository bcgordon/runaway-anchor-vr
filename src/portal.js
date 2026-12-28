import * as THREE from 'three';

// Looking through an open door into the next room, you only see what lies in line with the doorway. The rest of that room is left out of the picture, which spares the headset a good part of the work.
// Things are moved to a layer nobody looks at, so that whatever else hides and shows them is not disturbed.
const SLACK = .08, NEAR = .5; // SLACK: how much wider the doorway is taken to be, in metres, since you have two eyes. NEAR: this close to it, everything is drawn
const eye = new THREE.Vector3(), box = new THREE.Box3(), side = [0, 1, 2, 3].map(() => new THREE.Plane()), corner = [0, 1, 2, 3].map(() => new THREE.Vector3()), out = new THREE.Vector3(), flat = new THREE.Plane();
let away = [];
export function allOfIt() { for (const o of away) o.layers.set(0); away = []; }
export function through(door, camera, group) { // door: the shape that fills the doorway. There can be more than one open, so call allOfIt first, once
  camera.getWorldPosition(eye); const { width, height } = door.geometry.parameters; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i) => corner[i].set(x * (width / 2 + SLACK), y * (height / 2 + SLACK), 0).applyMatrix4(door.matrixWorld));
  flat.setFromCoplanarPoints(corner[0], corner[1], corner[2]); const far = flat.distanceToPoint(eye); if (Math.abs(far) < NEAR) return; if (far > 0) flat.negate(); door.getWorldPosition(out);
  side.forEach((p, i) => { p.setFromCoplanarPoints(eye, corner[i], corner[(i + 1) % 4]); if (p.distanceToPoint(out) < 0) p.negate(); });
  camera.getWorldDirection(out); const behind = corner.every((c) => c.sub(eye).dot(out) < 0); // you have your back to the door
  group.traverseVisible((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine) || o.layers.mask !== 1) return; let hide = behind || !o.frustumCulled && /^sea /.test(o.name); // the fish out there are too far off to miss
    if (!hide && o.frustumCulled) { const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(o.matrixWorld); hide = side.some(({ normal: n, constant: c }) => n.x * (n.x > 0 ? box.max.x : box.min.x) + n.y * (n.y > 0 ? box.max.y : box.min.y) + n.z * (n.z > 0 ? box.max.z : box.min.z) + c < 0); }
    if (hide) { o.layers.set(31); away.push(o); }
  });
}
