// The closed cases standing on the shelves
import {backM, box, CH, clear, CW, frontM, glassM, inlayM, insideM, paper, plainM, rim, spineM} from './case.js';
import * as THREE from 'three';
import {rowOf} from './config.js';
import {act, mesh, quiet} from './materials.js';
import {rack} from './storage-box.js';
import {tex} from './textures.js';

/* ---------- the CDs on the shelf: the same case, closed. Its many small parts are joined into one shape per material and shared by every CD ---------- */
const shelfParts = (() => {
  const by = new Map(),
    inv = new THREE.Matrix4();
  box.updateMatrixWorld(true);
  inv.copy(box.matrixWorld).invert();
  box.traverse(o => {
    if (!o.isMesh || [frontM, backM, spineM, inlayM, insideM].includes(o.material)) return;
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
      new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)
    );
    by.has(o.material) ? by.get(o.material).push(g) : by.set(o.material, [g]);
  });
  const parts = [...by].map(([m, l]) => {
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2]
    ]) {
      const a = new Float32Array(l.reduce((t, x) => t + x.attributes[k].array.length, 0));
      let at = 0;
      for (const x of l) {
        a.set(x.attributes[k].array, at);
        at += x.attributes[k].array.length;
      }
      g.setAttribute(k, new THREE.BufferAttribute(a, n));
    }
    l.forEach(x => x.dispose());
    return [g, m];
  });
  return parts.concat([[new THREE.RingGeometry(0.075, 0.6, 64).translate(0.055, 0, 0.062), plainM]]);
})();
const frontG = new THREE.PlaneGeometry(1.205, 1.19).translate(0.035, 0, 0.097),
  inlayG = new THREE.PlaneGeometry(1.38, 1.18).translate(0, 0, 0.006),
  backG = new THREE.PlaneGeometry(1.38, 1.18).rotateY(Math.PI).translate(0, 0, -0.002),
  spineG = new THREE.PlaneGeometry(0.09, 1.2).rotateY(-Math.PI / 2).translate(-CW / 2 - 0.002, 0, 0.05),
  touchG = new THREE.BoxGeometry(0.11, CH, CW).translate(0.052, 0, 0),
  touchM = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
export function shelfCase(d, p) {
  // a see-through block takes the clicks, the case is what you see
  const o = quiet(mesh(touchG, touchM, p.x, p.y, p.z, rack)),
    c = new THREE.Group();
  c.rotation.y = Math.PI / 2;
  o.add(c);
  for (const [g, m] of shelfParts) {
    if (d.lite && m !== rim) continue;
    const q = mesh(g, m, 0, 0, 0, c);
    if (m === clear || m === glassM) quiet(q);
  }
  o.userData.papers = [
    [frontG, d.front],
    [backG, d.back],
    [spineG, d.spine],
    [inlayG, d.inlay]
  ]
    .filter(x => x[1])
    .map(([g, pic]) => {
      const m = paper(0.45, tex(pic));
      mesh(g, m, 0, 0, 0, c);
      return m;
    });
  o.userData.at = d.at;
  o.userData.row = rowOf(d.at);
  return act(o, 'slot:' + d.id, d.tip);
}
