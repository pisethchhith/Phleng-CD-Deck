// A case held in your hands: turn, move, zoom
import './stand.js';
import {S, v1, v2} from './state.js';
import * as THREE from 'three';
import {backM, box, CH, CW, disc, discM, frontM, inlayM, insideM, labelM, lid, plainM, rim, shinyM, spineM, strip} from './case.js';
import {quiet} from './materials.js';
import {panes} from './storage-box.js';
import {cam, dom, scene, wakeUp} from './view.js';

/* The case in your hands, moving like the item inspection of the Resident Evil remakes: it spins about its own upright and tips up and down, never leaning sideways,
   and follows the hand a little behind it. `now` is where it is, `goal` where the hand wants it. */
export const now = {yaw: 0, tip: 0, x: 0, y: 0, z: 1},
  goal = {...now},
  LEAN = {yaw: -0.3, tip: 0.1},
  RIGHT = new THREE.Vector3(1, 0, 0),
  arm = () => {
    const t = Math.tan((cam.fov * Math.PI) / 360);
    return Math.max(CH / 2 / t / 0.7, CW / 2 / t / cam.aspect / 0.9);
  };
export let stamp = 0;
export const veil = quiet(
  new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({color: '#050708', transparent: true, opacity: 0, depthFunc: THREE.AlwaysDepth, toneMapped: false})
  )
);
veil.renderOrder = 5;
veil.frustumCulled = veil.visible = false;
scene.add(veil); // drawn over the whole room, however near, and then the case over that: so its solid parts have to wait their turn with the clear ones
/* The clear parts are drawn tray, disc, lid, or the other way round when seen from behind: the lid is always on the tray's front side, so the nearest layer comes last. Within a layer the
   order never changes; sorted by distance, parts swapped places while turning and the side strip flickered. */
const edge = rim.clone();
edge.depthWrite = false;
const parts = [];
for (const g of [box, disc])
  g.traverse(o => {
    if (!o.isMesh) return;
    if (o.material === rim) o.material = edge;
    let layer = g === disc ? 1 : 0;
    for (let p = o; p; p = p.parent) if (p === lid) layer = 2;
    parts.push({o, layer, clear: o.material.transparent, n: parts.length / 1000});
  });
let drawn = '';
export function layers() {
  const front = v1.setFromMatrixColumn(box.matrixWorld, 2).dot(v2.copy(cam.position).sub(box.position)) > 0,
    inCase = S.fly < 0.5,
    held = S.near > 0,
    key = [front, inCase, held].join();
  if (key === drawn) return;
  drawn = key;
  for (const o of panes) o.renderOrder = held ? 0 : 20; // the storage box's glass goes over a case behind it, but stays in the dark room when one is in your hand
  // a disc left in the player stays in the room, and in the dark with it
  for (const {o, layer, clear, n} of parts) o.renderOrder = layer === 1 && !inCase ? 0 : clear ? 7 + (front ? layer : 2 - layer) + n : 6;
}
for (const m of [backM, frontM, spineM, inlayM, insideM, strip, discM, plainM, labelM, shinyM]) m.transparent = true;
let lit = true;
export const roomLight = on => {
  if (on !== lit) {
    lit = on;
    for (const g of [box, disc])
      g.traverse(o => {
        o.receiveShadow = on;
      });
  }
}; // in the hand no shadow of the room falls on it
const near2 = (a, b) => a + Math.round((b - a) / (Math.PI * 2)) * Math.PI * 2; // the same direction, the short way round
export function turn(x, y) {
  goal.yaw += x;
  goal.tip = Math.min(1.35, Math.max(-1.35, goal.tip + y));
  wakeUp(90);
}
const near1 = () => {
  const side = Math.cos(goal.yaw) < 0 ? -1 : 1,
    open = 1.35 * S.lid;
  goal.x = Math.min(0.7 + (side > 0 ? open : 0), Math.max(-0.7 - (side < 0 ? open : 0), goal.x));
  goal.y = Math.min(0.6, Math.max(-0.6, goal.y));
  wakeUp(90);
}; // some of the case, or of its open lid, always stays in the middle of the view
export function move(x, y) {
  const k = (2 * Math.tan((cam.fov * Math.PI) / 360) * arm()) / goal.z / dom.clientHeight;
  goal.x += x * k;
  goal.y -= y * k;
  near1();
}
export function zoom(k) {
  const z = Math.min(5, Math.max(0.74, goal.z * k));
  goal.x *= goal.z / z;
  goal.y *= goal.z / z;
  goal.z = z;
  near1();
} // grows and shrinks where it is, wherever the pointer is. Out to arm's length, where an open case just fits, and in to a hand's width from the eye
export function show(back, wide, fresh) {
  // front or back, nearly straight; wide leaves room for the open lid. Fresh: it arrives turning
  goal.yaw = (back ? Math.PI : 0) + LEAN.yaw;
  goal.yaw = near2(goal.yaw, now.yaw);
  goal.tip = LEAN.tip;
  goal.x = wide ? 0.42 : 0;
  goal.y = 0;
  goal.z = wide ? 0.74 : 1;
  if (fresh) Object.assign(now, goal, {yaw: goal.yaw - 2.2, tip: 0.35, z: 0.55});
  wakeUp(90);
}

// other files change these through a function, as an import can only be read
export const setStamp = v => (stamp = v);
