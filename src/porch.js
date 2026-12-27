// Where you wait when the site was opened from its own icon on the headset (quest/README.md). VR has to begin at once then, long before the island is put together, so until it is there you are in the dark with the seal in front of you.
import * as THREE from 'three';

// icon: what the little script at the top of index.html left on the page. ready: is everything put together already? go: takes you in, with the visit that has begun.
export function porch(renderer, { icon, seal, ready, go }) {
  let here = null; const xr = renderer.xr;
  function paint() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 768; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    g.textAlign = 'center'; g.fillStyle = '#fbf6ec'; g.beginPath(); g.arc(512, 300, 250, 0, 7); g.fill(); g.font = '56px Lato, sans-serif'; g.fillText('Finding the island…', 512, 660);
    const i = new Image(); i.onload = () => { g.drawImage(i, 262, 50, 500, 500); map.needsUpdate = true; }; i.src = seal; return map;
  }
  async function wait(session) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .05, 20), map = paint(), sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .9), new THREE.MeshBasicMaterial({ map, transparent: true })); scene.background = new THREE.Color(0x0c1c29); sign.visible = false; scene.add(sign);
    const me = here = { scene, camera, sign, session, on: false, clear() { map.dispose(); sign.geometry.dispose(); sign.material.dispose(); if (here === me) here = null; } }; session.addEventListener('end', me.clear);
    me.begun = xr.setSession(session).then(() => { if (here === me) { me.on = true; xr.isPresenting = false; } }); // the rooms are put together the same way as on a page, so they are not to know about the headset yet
    try { await me.begun; } catch (e) { console.warn(e); me.clear(); }
  }
  icon.visit.then((s) => { if (ready()) go(s); else wait(s); });
  return {
    get waiting() { return !!here; },
    draw() { // one picture of the dark room, for the headset only
      if (!here?.on) return; const { scene, camera, sign } = here; xr.isPresenting = true; try { renderer.render(scene, camera); } finally { xr.isPresenting = false; renderer.setRenderTarget(null); }
      if (!sign.visible && camera.position.y > .3) { const d = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(); sign.position.copy(camera.position).addScaledVector(d, 2.2); sign.lookAt(camera.position); sign.visible = true; } // straight ahead, once the headset has said where you are
    },
    async open() { // everything is ready: in you go
      if (!here) return; const { session, begun } = here; try { await begun; } catch { return; } if (here?.session === session) go(session); },
    leave() { if (!here) return false; here.clear(); xr.isPresenting = true; return true; }, // from here on the headset shows the island. False if you were not waiting
  };
}
