// The walnut stand on top of the storage box: two steps on a brass swivel, so that two cases show at once
import {REST} from './state.js';
import * as THREE from 'three';
import {RTOP, STAND} from './config.js';
import {foot, M, mesh, rb} from './materials.js';
import {grain, tex} from './textures.js';
import {scene} from './view.js';

const wood = tex(grain('#6b3d20', '#2a1307', '#a86f45'));
wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
wood.repeat.set(0.6, 1.6);
wood.offset.set(0.5, 0); // the pattern meets itself at the ends, not in the middle
const walnut = M({map: wood, roughness: 0.62, envMapIntensity: 0.6}), // oiled, not varnished: varnish mirrors the lamps and turns grey
  brass = M({color: '#e0ad5c', metalness: 0.55, roughness: 0.35});
export const stand = new THREE.Group();
stand.position.set(REST.x, RTOP, REST.z);
stand.rotation.y = STAND.turn[0];
scene.add(stand);
/* A board with round ends, lying flat: from z0 (behind) to z1, its top at `top` */
function board(w, z0, z1, top, h, m = walnut, bevel = 0.018) {
  const r = (z1 - z0) / 2 - bevel,
    x = w / 2 - bevel - r,
    s = new THREE.Shape();
  s.absarc(x, 0, r, -Math.PI / 2, Math.PI / 2);
  s.absarc(-x, 0, r, Math.PI / 2, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: h - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 20
  });
  return mesh(g.rotateX(-Math.PI / 2), m, 0, top - h + bevel, (z0 + z1) / 2, stand);
}
mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.035, 64), foot, 0, 0.0175, -0.02, stand);
board(1.62, -0.3, 0.26, STAND.base - 0.055, STAND.base - 0.09);
board(1.63, -0.305, 0.265, STAND.base - 0.04, 0.018, brass, 0.004); // a line of brass between two layers of wood
board(1.62, -0.3, 0.26, STAND.base, 0.043, walnut, 0.012);
mesh(rb(1.44, STAND.step, 0.27, 0.02), walnut, 0, STAND.base + STAND.step / 2, -0.145, stand); // the back step; the case in front leans against its edge
{
  // the back rest, a low arch
  const s = new THREE.Shape();
  s.moveTo(-0.7, 0);
  s.lineTo(0.7, 0);
  s.lineTo(0.7, 0.07);
  s.bezierCurveTo(0.42, 0.1, 0.3, 0.36, 0, 0.36);
  s.bezierCurveTo(-0.3, 0.36, -0.42, 0.1, -0.7, 0.07);
  const rest = mesh(
    new THREE.ExtrudeGeometry(s, {depth: 0.03, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 3, curveSegments: 24}),
    walnut,
    0,
    STAND.base + STAND.step,
    -0.225,
    stand
  );
  rest.rotation.x = -0.12;
}
const v = new THREE.Vector3();
const part = (e, from, to) => {
  const t = Math.min(1, Math.max(0, (e - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/* Turns the stand (e: 0 one case, 1 two) and gives the place of the case that goes up to the back step: lifted first, then back */
export function turnStand(e) {
  const [a, b] = STAND.turn;
  stand.rotation.y = a + (b - a) * e;
  v.set(-STAND.apart * e, STAND.step * part(e, 0, 0.35) + 0.05 * Math.sin(Math.PI * e), -STAND.behind * part(e, 0.3, 1));
  return v.applyAxisAngle(stand.up, stand.rotation.y);
}
