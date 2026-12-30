// What the app moves: tray, lid, disc, case (S), and helpers for movement
import './shelf-cases.js';
import * as THREE from 'three';
import {boxSock} from './case.js';
import {traySock} from './cd-player.js';
import {BANDS, RTOP, RX} from './config.js';
import {P, ray} from './pointer.js';
import {cam} from './view.js';

/* ---------- pose: everything the app animates ---------- */
export const S = {
  side: 0,
  aside: null,
  near: 0,
  grip: 0,
  tray: 0,
  lid: 0,
  flip: 0,
  fly: 0,
  pull: 0,
  spin: 0,
  power: 1,
  slot: 0,
  out: false,
  eq: BANDS.map(() => 0),
  led: {}
};
export const v1 = new THREE.Vector3(),
  v2 = new THREE.Vector3(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  qs = new THREE.Quaternion(),
  Z = new THREE.Vector3(0, 0, 1),
  UP = new THREE.Vector3(0, 1, 0),
  REST = new THREE.Vector3(RX - 0.02, RTOP + 0.625, 0.62);
export const PAIR = {empty: [-0.35, 0.335, -0.75], other: [0.011, 0.972, -0.75]}; // two cases on top of the box: where each stands, and how far it is turned. Side by side they are .7 apart, and one behind the other .22, twice a case's thickness: nearer and they cut into each other
/* the disc goes over in one sweep, leaving the case a little forward first so that it clears the open lid */
export const hand = {p: new THREE.Vector3(), q: new THREE.Quaternion(), way: 0},
  look = new THREE.Vector3(),
  flat = v => {
    const p = v.clone().project(cam);
    return new THREE.Vector2(p.x * cam.aspect, p.y);
  };
export function reach() {
  // where the held disc is: under the pointer, at a depth between the case and the tray, tilting from one to the other on the way
  boxSock.getWorldPosition(v1);
  traySock.getWorldPosition(v2);
  boxSock.getWorldQuaternion(q1);
  traySock.getWorldQuaternion(q2);
  const a = flat(v1),
    b = flat(v2),
    p = new THREE.Vector2(P.x * cam.aspect, P.y),
    ab = b.clone().sub(a),
    t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq()));
  cam.getWorldDirection(look);
  const near = v => v.clone().sub(cam.position).dot(look),
    depth = near(v1) + (near(v2) - near(v1)) * t - 0.15 - 0.55 * Math.sin(Math.PI * t);
  ray.setFromCamera(P, cam);
  hand.p
    .copy(ray.ray.direction)
    .multiplyScalar(depth / ray.ray.direction.dot(look))
    .add(cam.position);
  hand.q.slerpQuaternions(q1, q2, ease(t)).multiply(qs.setFromAxisAngle(Z, S.spin));
  hand.way = p.distanceTo(b) < p.distanceTo(a) ? 1 : 0;
  hand.at = P.x + ',' + P.y;
}
export const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
/* a soft start and end, no rush in between */ export let hover = null,
  carried = null,
  rise = 0,
  soft = 1,
  stepT = 0;
export const slide = new THREE.Vector3();

// other files change these through a function, as an import can only be read
export const setHover = v => (hover = v);
export const setCarried = v => (carried = v);
export const setRise = v => (rise = v);
export const setSoft = v => (soft = v);
export const setStepT = v => (stepT = v);
