// Plants in pots
import './sky.js';
import * as THREE from 'three';
import {M} from './materials.js';
import {BACK, FL, lathe, R, tint} from './room-parts.js';

export const POT = p => [
    [0.001, 0],
    [p * 0.74, 0],
    [p * 0.8, 0.06],
    [p, p * 1.75],
    [p * 1.03, p * 1.82],
    [p * 0.94, p * 1.82],
    [p * 0.92, p * 1.6],
    [0.001, p * 1.6]
  ],
  stemM = M({color: '#3d5a2c', roughness: 0.7});
const KEEP = [-5.35, -9, -3.2, 7.35, 7, 12]; // the cabinet with the hi-fi on it, and the space in front
export function plant(
  H,
  put,
  x,
  z,
  {
    keep = [],
    pot,
    tall,
    n,
    size,
    leaf: leafG,
    leafM,
    potM,
    hue: [h0, dh, s0, l0],
    shape = POT,
    wide = 1,
    droop = 1,
    wood = stemM,
    from = 0.16,
    thick = 0.022
  }
) {
  const g = new THREE.Group();
  g.position.set(x, FL, z);
  H.add(g);
  put(lathe(shape(pot)), potM, 0, 0, 0, g);
  put(new THREE.CylinderGeometry(pot * 0.9, pot * 0.9, 0.05, 32), M({color: '#2a1a10', roughness: 1}), 0, pot * 1.62, 0, g);
  const leaves = new THREE.InstancedMesh(leafG, leafM, n),
    a = new THREE.Object3D(),
    out = new THREE.Vector3(),
    v = new THREE.Vector3(),
    shape2 = leafG.attributes.position,
    taken = [KEEP, ...keep],
    inside = q =>
      q.z + z < BACK + 0.06 ||
      taken.some(b => q.x + x > b[0] && q.y + FL > b[1] && q.z + z > b[2] && q.x + x < b[3] && q.y + FL < b[4] && q.z + z < b[5]);
  for (let i = 0; i < n; i++) {
    // every leaf looks for a place where neither it nor its stalk goes through the furniture; one that finds none is left out
    const u = (i + 0.5) / n;
    let c,
      free = false;
    for (let go = 0; go < 80 && !free; go++) {
      const ang = i * 2.39996 + R() * 0.5 + (go ? (R() - 0.5) * Math.min(6.28, go * 0.35) : 0),
        up = pot * 1.6 + tall * (from + (1 - from) * u) + R() * 0.25,
        reach = wide * pot * (1.5 + 1.15 * Math.sin(Math.PI * Math.min(1, u * 1.05 + 0.1))) * (0.55 + R() * 0.55) * (go > 40 ? 0.6 : 1),
        e = new THREE.Vector3(Math.cos(ang) * reach, up, Math.sin(ang) * reach * 0.75);
      c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * pot * 0.2, pot * 1.55, Math.sin(ang) * pot * 0.2),
        new THREE.Vector3(e.x * 0.35, pot * 1.6 + (up - pot * 1.6) * 0.72, e.z * 0.35),
        e
      ]);
      out.set(Math.cos(ang), droop * (-0.35 - R() * 0.7), Math.sin(ang) * 0.75 + 0.25).normalize();
      a.position.copy(e);
      const f = new THREE.Vector3(out.x * 0.35 + (R() - 0.5) * 0.3, 0.75, 1).normalize(),
        side = new THREE.Vector3().crossVectors(out, f).normalize();
      a.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, out, new THREE.Vector3().crossVectors(side, out)));
      a.scale.setScalar(size * (0.7 + R() * 0.55));
      a.updateMatrix();
      free = true;
      for (let k = 0; k < leafG.userData.edge && free; k++) free = !inside(v.fromBufferAttribute(shape2, k).applyMatrix4(a.matrix));
      for (let k = 4; k <= 10 && free; k++) free = !inside(c.getPoint(k / 10, v));
    }
    if (!free) (a.scale.setScalar(0), a.updateMatrix());
    else if (wood === stemM || i % 4 === 0) put(new THREE.TubeGeometry(c, 10, thick, 5), wood, 0, 0, 0, g);
    leaves.setMatrixAt(i, a.matrix);
    leaves.setColorAt(i, tint.setHSL(h0 + (R() - 0.5) * dh, s0 * (0.7 + R() * 0.6), l0 * (0.75 + R() * 0.5)));
  }
  leaves.castShadow = leaves.receiveShadow = true;
  g.add(leaves);
  return g;
}
