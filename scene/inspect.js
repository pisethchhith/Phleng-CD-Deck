// Looking closer at a machine: it comes out of the stack towards you, can be turned and zoomed, and tells which of its parts you click
import './stack.js';
import * as THREE from 'three';
import {W} from './config.js';
import {K} from './machine-parts.js';
import {act, hits, quiet} from './materials.js';
import {pick, shown} from './pointer.js';
import {SD, SH, spk, SW} from './speakers.js';
import {MACHINES, pull, stackMove} from './stack.js';
import {ease, UP} from './state.js';
import {cam, dom, on, orbit, renderer, scene, setSettle, shadows, stage, wakeUp} from './view.js';

/* everything you can look at: its group, its size, and where its middle lies in it */
const THINGS = Object.fromEntries(
  Object.entries(MACHINES).map(([id, m]) => [id, {u: m.u, w: W + 0.34, h: m.h, d: 3.5, mid: new THREE.Vector3(0, m.h / 2, 0.05), t: 0}])
);
THINGS.spk = {u: spk[0].u, w: SW, h: SH, d: SD, mid: new THREE.Vector3(0, SH / 2, 0), t: 0};
for (const [id, {u}] of Object.entries(MACHINES)) act(u.children[0], 'look:' + id, 'Drag it up or down to move it. Click to look closer'); // the front plate itself, where no button is
for (const {u} of spk) {
  const o = quiet(
    new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}))
  );
  o.position.set(0, SH / 2, SD / 2 + 0.06);
  u.add(act(o, 'look:spk', ''));
}
for (const x of Object.values(THINGS)) Object.assign(x, {from: x.u.position.clone(), turn: x.u.quaternion.clone()});

/* the room behind it gets dark; drawn after everything in the room, and before the clear parts of the machine in front */
const shade = quiet(
  new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({color: '#050708', transparent: true, opacity: 0, depthWrite: false, toneMapped: false})
  )
);
shade.renderOrder = 8;
shade.visible = shade.receiveShadow = false;
scene.add(shade);

let id = null,
  stamp = 0;
const REST = {yaw: -0.32, tip: 0.13, zoom: 1, x: 0, y: 0, px: 0, py: 0}, // px, py: moved aside in the picture
  now = {...REST},
  goal = {...REST};
export const looking = () => id;
/* `free`: which part of the picture is not under the text: its middle and its size, 0 to 1 */
let free = {x: 0.5, y: 0.5, w: 1, h: 1};
export function look(name, area) {
  id = name in THINGS ? name : null;
  if (area) free = area;
  Object.assign(goal, REST);
  if (id && !THINGS[id].t) Object.assign(now, REST, {yaw: 0, tip: 0});
  orbit.enabled = !id;
  on.tip('');
  dom.style.cursor = 'grab';
  wakeUp();
}
/* Turns to one part of the machine and comes nearer; without a name the whole machine again */
export function lookAt(name) {
  const inside = o => o && (o === THINGS[id].u || inside(o.parent)),
    l = id && name ? (K[name] || hits.filter(h => h.userData.act === name)).filter(inside) : [];
  if (!l.length) return (Object.assign(goal, REST), wakeUp());
  const {u, mid, w, h} = THINGS[id],
    b = new THREE.Box3();
  u.updateWorldMatrix(true, true);
  l.forEach(o => b.expandByObject(o));
  const p = u.worldToLocal(b.getCenter(new THREE.Vector3())).sub(mid),
    size = Math.max(0.5, b.getSize(new THREE.Vector3()).length());
  if (name === 'back') return Object.assign(goal, REST, {yaw: Math.PI - 0.3, tip: 0.1, zoom: 1.15});
  Object.assign(goal, {yaw: -0.12, tip: 0.05, zoom: Math.min(3.2, Math.max(1.25, (0.45 * Math.max(w, h)) / size)), x: p.x, y: p.y});
  wakeUp();
}
const q = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  RIGHT = new THREE.Vector3(1, 0, 0),
  to = new THREE.Vector3(),
  from = new THREE.Vector3(),
  shift = new THREE.Vector3();
/* Held in front of you a machine needs room before the stack. If you stand too near for that you step back while you hold it, and are where you were when it is back */
const FRONT = 4.1; // nothing in the stack comes nearer to you than this, seen from the middle; an open tray does
let stood = 0;
const reach = ({w, h, d}, zoom) => {
  const th = Math.tan((cam.fov * Math.PI) / 360);
  return Math.max(w / 2 / (th * cam.aspect * free.w * 0.82), h / 2 / (th * free.h * 0.78)) / zoom;
};
function stepBack() {
  const out = Object.values(THINGS).filter(x => x.t);
  if (!out.length && !stood) return;
  stood ||= cam.position.distanceTo(orbit.target);
  let far = stood;
  for (const x of out) {
    const need = reach(x, Math.min(1, now.zoom)) + x.d / 2 + Math.hypot(x.w, x.d) / 2 + FRONT;
    far = Math.max(far, stood + (need - stood) * ease(Math.min(1, x.t * 1.6)));
  }
  cam.position.sub(orbit.target).setLength(far).add(orbit.target);
  if (!out.length) stood = 0;
}
let quick = false; // the light shadow, while something is on its way or held out
export function inspect() {
  const t0 = performance.now(),
    dt = Math.min(0.05, (t0 - stamp) / 1000);
  stamp = t0;
  const falling = stackMove(dt);
  stepBack();
  let dark = 0,
    moving = false,
    freed = null; // the machine that has left the stack far enough for the others to drop
  for (const [name, x] of Object.entries(THINGS)) {
    const {u, w, h, d, mid} = x,
      active = name === id;
    if (!active && !x.t) continue;
    if (!x.t) for (const c of x.clear ?? (x.clear = clearParts(u))) c.renderOrder = 9; // its print and glass come after the shade
    if (!active && name in MACHINES) MACHINES[name].go = +!!u.userData.out; // on its way back from your hand, or down out of the picture: not also carried by the stack
    const before = x.t;
    const leaving = !active && u.userData.out; // taken out of your hand: it sinks slowly enough to be seen going
    x.t = Math.min(1, Math.max(0, x.t + (active ? dt : -dt) / (leaving ? 1.1 : 0.75)));
    moving ||= x.t !== before;
    if (active) {
      const f = 1 - Math.exp(-dt * 9);
      for (const k in now) {
        const e = goal[k] - now[k];
        now[k] += e * f;
        moving ||= Math.abs(e) > 0.0008;
      }
    }
    const e = ease(x.t),
      late = leaving ? e : e ** 3, // straight out of the stack first, then to its place in front of you
      th = Math.tan((cam.fov * Math.PI) / 360),
      ta = th * cam.aspect,
      near = (w / 2) * Math.abs(Math.sin(now.yaw)) + (d / 2) * Math.abs(Math.cos(now.yaw)) + (h / 2) * Math.abs(Math.sin(now.tip)), // how far its nearest corner stands out
      deep = Math.max(reach(x, now.zoom) + d / 2, near + 1), // never so near that you look inside it
      far = deep - d / 2;
    cam.updateMatrixWorld();
    q.setFromAxisAngle(RIGHT, now.tip).multiply(q2.setFromAxisAngle(UP, now.yaw)).premultiply(cam.quaternion);
    to.set((free.x * 2 - 1) * ta * far + now.px, (1 - free.y * 2) * th * far + now.py, -deep).applyMatrix4(cam.matrixWorld);
    to.sub(shift.set(mid.x + now.x, mid.y + now.y, mid.z).applyQuaternion(q));
    const home = from.copy(x.from);
    if (name !== 'spk') home.y = u.userData.y; // where it really is, as it may still be on its way up or down
    if (u.userData.out) home.copy(to).addScaledVector(UP, leaving ? -3.8 : -7); // one that is not in the stack comes from below, or goes there: just past the edge of the picture
    u.position.set(home.x + (to.x - home.x) * late, home.y + (to.y - home.y) * late, home.z + (to.z - home.z) * e);
    u.quaternion.copy(x.turn).slerp(q, late);
    if (active && name in MACHINES && !u.userData.out && u.position.z > 3.6 && Object.values(THINGS).every(o => o === x || !o.t))
      freed = name;
    u.visible = !u.userData.out || x.t > 0;
    dark = Math.max(dark, e);
    if (active) shade.position.set(0, 0, -deep - d * 0.75 - 0.4).applyMatrix4(cam.matrixWorld);
    if (!x.t) for (const c of x.clear) c.renderOrder = 0;
    if (before !== x.t && (x.t === 0 || x.t === 1)) setSettle(2); // the shadows of the room are drawn again only when it has left or is back: turning it changes none of them
    if (active) shade.scale.set((deep + 5) * ta * 2.6, (deep + 5) * th * 2.6, 1);
  }
  pull(freed);
  shade.quaternion.copy(cam.quaternion);
  shade.visible = dark > 0;
  if (quick !== (dark > 0 || falling)) {
    shadows((quick = !quick));
    setSettle(2);
  }
  shade.material.opacity = 0.72 * dark;
  if (moving) wakeUp(3);
}
const clearParts = u => {
  const l = [];
  u.traverse(o => o.isMesh && o.material.transparent && l.push(o));
  return l;
};

/* While you look, the mouse and fingers belong to the machine. Caught one step above the picture, before anything else hears of it */
const fingers = new Map();
let gone = 0;
const mine = f => e => {
  if (!id || e.target !== dom) return;
  e.stopPropagation();
  f(e);
};
const nearer = k => {
  goal.zoom = Math.min(5, Math.max(0.8, goal.zoom * k));
  wakeUp();
};
/* Moves it in the picture, as far as it is wide */
const aside = (x, y) => {
  const {w, h, d} = THINGS[id],
    k = (2 * reach({w, h, d}, now.zoom) * Math.tan((cam.fov * Math.PI) / 360)) / dom.clientHeight,
    keep = (v, m) => Math.min(m, Math.max(-m, v));
  goal.px = keep(goal.px + x * k, w * 0.6);
  goal.py = keep(goal.py - y * k, h * 0.8);
  wakeUp();
};
const catchIt = (t, f) => stage.addEventListener(t, mine(f), {capture: true, passive: false});
catchIt('pointerdown', e => {
  dom.setPointerCapture(e.pointerId);
  if (!fingers.size) gone = 0;
  fingers.set(e.pointerId, e);
});
catchIt('pointermove', e => {
  const a = fingers.get(e.pointerId);
  if (!a) {
    const o = pick(e)?.userData;
    on.tip(o?.tip || '', e);
    dom.style.cursor = o?.tip ? 'help' : 'grab';
    return;
  }
  const x = e.clientX - a.clientX,
    y = e.clientY - a.clientY,
    other = [...fingers.values()].find(f => f !== a);
  gone += Math.abs(x) + Math.abs(y);
  fingers.set(e.pointerId, e);
  if (gone < 6) return;
  on.tip('');
  dom.style.cursor = 'grabbing';
  if (other) {
    const far = f => Math.hypot(f.clientX - other.clientX, f.clientY - other.clientY);
    nearer(far(e) / Math.max(1, far(a)));
    return aside(x / 2, y / 2);
  }
  if (e.buttons === 2) return aside(x, y);
  goal.yaw += x * 0.0075;
  goal.tip = Math.min(1.2, Math.max(-0.6, goal.tip + y * 0.0075));
  wakeUp();
});
for (const t of ['pointerup', 'pointercancel'])
  catchIt(t, e => {
    fingers.delete(e.pointerId);
    dom.style.cursor = 'grab';
    if (t === 'pointercancel' || fingers.size || gone >= 6) return;
    const o = e.button !== 2 && pick(e)?.userData;
    if (o && !o.act.startsWith('look:')) on.part(o.act, o.tip);
  });
catchIt('wheel', e => {
  e.preventDefault();
  nearer(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
});
catchIt('dblclick', () => {});
catchIt('contextmenu', e => e.preventDefault());
catchIt('touchstart', e => e.preventDefault());

/* A picture of one machine for the gallery, taken with the lamps of the room */
const eye = new THREE.PerspectiveCamera(22, 2.2, 0.1, 100);
eye.layers.set(1);
export function portrait(name, w = 640, h = 290) {
  const {u, w: wide, h: high, d, mid} = THINGS[name],
    was = [u.visible, scene.background],
    g = document.createElement('canvas').getContext('2d'),
    px = renderer.getPixelRatio();
  g.canvas.width = w;
  g.canvas.height = h;
  scene.traverse(o => o.isLight && o.layers.enable(1));
  u.traverse(o => o.layers.enable(1));
  u.visible = true;
  u.updateWorldMatrix(true, true);
  const at = u.localToWorld(mid.clone()),
    th = Math.tan((eye.fov * Math.PI) / 360);
  eye.aspect = w / h;
  eye.updateProjectionMatrix();
  eye.position
    .set(-0.36, 0.26, 1)
    .normalize()
    .multiplyScalar(Math.max(wide / 2 / (th * eye.aspect * 0.8), high / 2 / (th * 0.8)) + d / 2)
    .applyQuaternion(u.quaternion)
    .add(at);
  eye.lookAt(at);
  scene.background = new THREE.Color('#1b1d20');
  renderer.setViewport(0, 0, w / px, h / px);
  renderer.setScissor(0, 0, w / px, h / px);
  renderer.setScissorTest(true);
  renderer.render(scene, eye);
  g.drawImage(dom, 0, dom.height - h, w, h, 0, 0, w, h);
  u.traverse(o => o.layers.disable(1));
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, dom.width / px, dom.height / px);
  [u.visible, scene.background] = was;
  wakeUp();
  return g.canvas;
}
