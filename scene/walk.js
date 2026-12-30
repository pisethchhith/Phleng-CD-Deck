// Walking through the room as a person, after PC Building Simulator: W A S D and the mouse, a dot in the middle, an outline round what is within reach, and E to step up to it
import './inspect.js';
import * as THREE from 'three';
import {setShot, size} from './camera.js';
import {F, ROOMS, RX, W} from './config.js';
import {looking} from './inspect.js';
import {hits} from './materials.js';
import {ray, shown} from './pointer.js';
import {SD, SH, spk, SW} from './speakers.js';
import {MACHINES} from './stack.js';
import {ease, S} from './state.js';
import {calm2, cam, dom, on, orbit, stage, wakeUp} from './view.js';

const EYE = 5.4, // the height of your eyes; the floor is at -4.75
  LENS = 48,
  SPEED = 9,
  REACH = 19;
/* Where you can stand: inside the room's walk area and outside its round things */
export function stand(x, z, {x: [x0, x1], z: [z0, z1], round}) {
  x = Math.min(x1, Math.max(x0, x));
  z = Math.min(z1, Math.max(z0, z));
  for (const [cx, cz, r] of round) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < r) {
      // pushed out to its edge, so you slide along it
      x = cx + (d ? (x - cx) / d : 0) * r;
      z = cz + (d ? (z - cz) / d : 1) * r;
    }
  }
  return [Math.min(x1, Math.max(x0, x)), Math.min(z1, Math.max(z0, z))];
}
let mode = '', // '' one of the fixed cameras, 'walk', or 'use' in front of what you stepped up to
  used = null,
  fly = null,
  stamp = 0,
  locked = false,
  aimed = null;
const me = {x: 1, z: 21, yaw: 0, tip: -0.06},
  want = {yaw: 0, tip: -0.06},
  speed = {x: 0, z: 0},
  keys = {x: 0, z: 0};
export const walking = () => mode === 'walk',
  using = () => (mode === 'use' ? used : null);

/* ---------- moving the camera from one place to another ---------- */
const pose = () => ({p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov});
const put = ({p, q, f}) => {
  cam.position.copy(p);
  cam.quaternion.copy(q);
  cam.fov = f;
  cam.updateProjectionMatrix();
};
function flyTo(to, ms, done) {
  if (calm2) ms = 1;
  fly = {from: pose(), to, at: performance.now(), ms, done};
  wakeUp();
}
const E = new THREE.Euler(0, 0, 0, 'YXZ');
const myPose = () => ({p: new THREE.Vector3(me.x, EYE, me.z), q: new THREE.Quaternion().setFromEuler(E.set(me.tip, me.yaw, 0)), f: LENS});

/* ---------- what you can step up to ---------- */
/* every one with its box in the room: middle and size */
function things() {
  const l = [];
  for (const [id, m] of Object.entries(MACHINES))
    if (m.inn && m.u.visible) l.push([id, [0, m.u.position.y + m.h / 2, 0.05], [W + (id === 'cd' ? 0.04 : 0.36), m.h + 0.1, 3.5]]);
  l.push(['cds', [RX, 1.5 + (S.out ? 0.75 : 0.12), 0.75], [1.72, S.out ? 4.5 : 3.2, 1.62]]);
  l.push(['cabinet', [1, -1.6, 0], [12.3, 3.2, 4.7]]);
  for (const {u} of spk) l.push(['spk', [u.position.x, SH / 2, u.position.z], [SW + 0.1, SH, SD]]);
  for (const o of hits)
    if (o.userData.act.startsWith('frame:') && shown(o))
      l.push([o.userData.act, o.getWorldPosition(new THREE.Vector3()).toArray(), [2.95, 3.3, 0.2]]);
  return l;
}
const box = new THREE.Box3(),
  v = new THREE.Vector3(),
  c = new THREE.Vector3(),
  P = new THREE.Vector2();
const boxOf = ([, at, wide]) => box.setFromCenterAndSize(c.set(...at), v.set(...wide));
/* the nearest thing in the middle of the view, or under the pointer */
function under(x = 0, y = 0) {
  ray.setFromCamera(P.set(x, y), cam);
  let best = null,
    far = REACH;
  for (const t of things()) {
    const hit = ray.ray.intersectBox(boxOf(t), new THREE.Vector3()),
      d = hit ? hit.distanceTo(cam.position) : Infinity;
    if (d < far) {
      far = d;
      best = t;
    }
  }
  return best;
}
/* Its outline on the screen, 0 to 1: the hull round the eight corners of its box */
function outline(t) {
  boxOf(t);
  const p = [];
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? box.min.x : box.max.x, i & 2 ? box.min.y : box.max.y, i & 4 ? box.min.z : box.max.z).project(cam);
    if (v.z > 1) return [];
    p.push([(v.x + 1) / 2, (1 - v.y) / 2]);
  }
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = l => {
    const h = [];
    for (const q of l) {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]))
        h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
/* In front of a thing the camera is an ordinary one again: drag to look round it, scroll to come nearer, and use it with the free pointer */
const PLACES = {
  hifi: [[1, 2.35, 0.1], [11, 7.9], 0.1],
  cabinet: [[1, -1.45, 2.2], [12.8, 4.6], 0.3]
};
export function stepUp(id) {
  if (id.startsWith('frame:') || id === 'spk') return on.act(id === 'spk' ? 'look:spk' : id);
  if (id === 'cds') id = 'hifi'; // the CDs, the player and the stand all fit in one view
  const m = MACHINES[id],
    [at, [w, h], up] = PLACES[id] || [[0, m.u.userData.home + m.h / 2, F], [W + 0.9, m.h + 1.1], 0.12],
    f = 30,
    t = Math.tan((f * Math.PI) / 360),
    far = Math.max(h / 2 / t, w / 2 / t / cam.aspect),
    dir = new THREE.Vector3(0, up, 1).normalize();
  used = id;
  mode = 'use';
  if (document.pointerLockElement) document.exitPointerLock();
  aim(null);
  orbit.target.set(...at);
  orbit.minDistance = far * 0.4;
  orbit.maxDistance = far * 1.5;
  orbit.maxAzimuthAngle = 0.6;
  size.right = -0.6;
  const p = dir.multiplyScalar(far).add(orbit.target),
    q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, orbit.target, cam.up));
  flyTo({p, q, f}, 650);
  on.walk?.(mode, used);
}
/* When a CD comes out you see where it goes */
export const wholeHifi = () => mode === 'use' && used !== 'hifi' && stepUp('hifi');
export function stepBack() {
  if (mode !== 'use') return;
  walk();
}
function walk(now) {
  mode = 'walk';
  used = null;
  size.mine = true;
  orbit.enabled = false;
  orbit.target.set(0.98, 2.02, 0.1);
  want.yaw = me.yaw;
  want.tip = me.tip;
  speed.x = speed.z = 0;
  if (now) fly = null;
  else flyTo(myPose(), 600);
  on.walk?.(mode);
  wakeUp();
}
/* One of the fixed cameras, or 'walk' */
export function camera(id, now) {
  if (id === 'walk') return mode === 'walk' || walk(now);
  if (!mode) return setShot(id, now);
  const from = pose();
  mode = '';
  aim(null);
  keys.x = keys.z = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  size.mine = false;
  orbit.target.set(0.98, 2.02, 0.1);
  setShot(id, true);
  orbit.update();
  const to = pose();
  put(from);
  flyTo(to, now ? 1 : 900);
  on.walk?.(mode);
}

/* ---------- every picture ---------- */
const free = () => mode === 'walk' && !looking() && !S.near;
function aim(t) {
  const id = t?.[0] || null;
  if (id !== aimed || t) on.aim?.(id, t ? outline(t) : []);
  aimed = id;
}
/* Tells whether the camera is in its hands; else the fixed one goes on */
export function stroll() {
  const now = performance.now(),
    dt = Math.min(0.05, (now - stamp) / 1000);
  stamp = now;
  if (fly) {
    const k = Math.min(1, (now - fly.at) / fly.ms),
      e = ease(k),
      {from, to} = fly;
    put({p: from.p.clone().lerp(to.p, e), q: from.q.clone().slerp(to.q, e), f: from.f + (to.f - from.f) * e});
    if (k === 1) fly = null;
    wakeUp(3);
    return true;
  }
  if (mode !== 'walk') return false;
  const area = ROOMS[size.id]?.walk;
  if (!area) return true;
  let moving = false;
  if (free()) {
    const long = Math.hypot(keys.x, keys.z),
      f = 1 - Math.exp(-dt * 9),
      go = long ? SPEED / Math.max(1, long) : 0,
      s = Math.sin(me.yaw),
      o = Math.cos(me.yaw);
    speed.x += ((keys.x * o + keys.z * s) * go - speed.x) * f;
    speed.z += ((keys.z * o - keys.x * s) * go - speed.z) * f;
    const [x, z] = stand(me.x + speed.x * dt, me.z + speed.z * dt, area);
    moving = Math.hypot(x - me.x, z - me.z) > 1e-4;
    me.x = x;
    me.z = z;
    // the room has no wall behind you, so you turn only until its corner is left in the picture
    const half = Math.atan(Math.tan((LENS * Math.PI) / 360) * cam.aspect),
      corner = x => Math.min(1.5 - half, Math.abs(Math.atan2(x - me.x, me.z + 3.1)) + half * 0.3),
      g = 1 - Math.exp(-dt * 22);
    want.yaw = Math.min(corner(area.wall[0]), Math.max(-corner(area.wall[1]), want.yaw));
    want.tip = Math.min(0.35, Math.max(-0.85, want.tip));
    moving ||= Math.abs(want.yaw - me.yaw) + Math.abs(want.tip - me.tip) > 2e-4;
    me.yaw += (want.yaw - me.yaw) * g;
    me.tip += (want.tip - me.tip) * g;
  }
  put(myPose());
  cam.updateMatrixWorld();
  if (moving || keys.x || keys.z) wakeUp(3);
  aim(free() ? under() : null);
  return true;
}

/* ---------- hands ---------- */
export function press(x, z) {
  // which way you want to go: x to the right, z back
  keys.x = x;
  keys.z = z;
  wakeUp();
}
export const use = () => mode === 'walk' && !fly && aimed && stepUp(aimed);
const look = (x, y) => {
  want.yaw -= x * 0.0024;
  want.tip -= y * 0.0024;
  wakeUp();
};
let held = null;
const mine = f => e => {
  if (!free() || e.target !== dom) return;
  e.stopPropagation();
  f(e);
};
const catchIt = (t, f) => stage.addEventListener(t, mine(f), {capture: true, passive: false});
catchIt('pointerdown', e => {
  if (locked) return void use();
  dom.setPointerCapture(e.pointerId);
  held = {id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0};
});
catchIt('pointermove', e => {
  if (locked) return look(e.movementX, e.movementY);
  if (held?.id !== e.pointerId) return void (dom.style.cursor = 'grab');
  const x = e.clientX - held.x,
    y = e.clientY - held.y;
  held.moved += Math.abs(x) + Math.abs(y);
  Object.assign(held, {x: e.clientX, y: e.clientY});
  if (held.moved > 6) look(-x * 1.3, -y * 1.3); // the room follows the hand
});
for (const t of ['pointerup', 'pointercancel'])
  catchIt(t, e => {
    const h = held;
    held = null;
    if (!h || h.moved > 6 || t === 'pointercancel') return;
    const r = dom.getBoundingClientRect(),
      hit = under(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    if (hit) return stepUp(hit[0]);
    if (e.pointerType === 'mouse') catchMouse();
  });
catchIt('wheel', e => e.preventDefault());
catchIt('dblclick', () => {});
catchIt('touchstart', e => e.preventDefault());
/* From a click on the room on, the mouse turns your head without a button, as in a game. Where a browser does not allow that, dragging does the same */
function catchMouse() {
  try {
    dom.requestPointerLock()?.catch?.(() => {});
  } catch {
    /* dragging it is */
  }
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === dom;
  on.walk?.(mode, used, locked);
});
