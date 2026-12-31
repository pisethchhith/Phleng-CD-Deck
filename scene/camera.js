// The size of the picture and the camera presets
import './pointer.js';
import * as THREE from 'three';
import {ROOMS, SHOTS} from './config.js';
import {white} from './materials.js';
import {calm2, cam, dom, high, on, orbit, ready, renderer, scene, stage, wakeUp} from './view.js';

const app = stage.parentElement;
let sliding = false;
for (const [t, v] of [
  ['transitionrun', true],
  ['transitionend', false],
  ['transitioncancel', false]
])
  app.addEventListener(t, e => {
    if (e.target === app && e.propertyName === 'grid-template-columns') {
      sliding = v;
      size();
      if (ready) renderer.render(scene, cam);
    }
  });
export function size() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  wakeUp();
  const full = sliding ? app.clientWidth : w; // while the panel slides the picture keeps one size and is only moved along
  if (full !== size.w || h !== size.h) {
    renderer.setPixelRatio(high ? Math.max(1, Math.min(2, Math.sqrt(4.7e6 / (full * h)))) : Math.min(devicePixelRatio, 2));
    /* drawn finer than the screen and averaged: small print and thin lines stay clear. 4.7 million points is one and a half times a full HD screen each way; twice as fine took double the time */ renderer.setSize(
      (size.w = full),
      (size.h = h),
      false
    );
  }
  dom.style.width = sliding ? full + 'px' : '';
  dom.style.left = sliding ? (w - full) / 2 + 'px' : '';
  cam.aspect = full / h;
  if (!glide) aim(1);
  const free = innerWidth > 860 || stage.parentElement.classList.contains('closed');
  orbit.enableZoom = free || navigator.maxTouchPoints > 0;
  /* two fingers never scroll the page */ dom.style.touchAction = free ? 'none' : 'pan-y'; // leave swipes to the page when it scrolls
}
export let shot = 'normal',
  glide = null;
let place = null, // a nearer place than the preset's, in front of one deck
  full = 1; // how far away the preset stands
export function aim(k) {
  // puts the camera where its preset wants it, or k of the way there from where it was; once there, the direction you look from is yours
  const r = size.room || ROOMS.modern,
    [wide, high, look, away, fov = 25, x = 0.98] = place || SHOTS[shot].view || r.view,
    from = glide || {fov, look, x, dist: 0},
    mix = (a, b) => a + (b - a) * k,
    t = Math.tan((fov * Math.PI) / 360),
    dist = Math.max(high / 2 / t, wide / 2 / t / cam.aspect) + 1.8,
    start = new THREE.Vector3(...SHOTS[shot].from).normalize(),
    dir = !size.done ? start : glide ? glide.dir.clone().lerp(start, k) : cam.position.clone().sub(orbit.target);
  size.done = true;
  cam.fov = mix(from.fov, fov);
  full = dist;
  slid = false;
  orbit.target.x = mix(from.x, x);
  orbit.target.y = mix(from.look, look);
  cam.position.copy(orbit.target).addScaledVector(dir.normalize(), mix(from.dist, dist));
  cam.updateProjectionMatrix();
  const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect),
    [l, right] = r.sides;
  orbit.maxAzimuthAngle = Math.min(0.92, Math.max(0.12, l - half));
  size.right = -Math.max(0.12, right - half); // to the left the camera itself goes right; a wide window sees more at once, so it turns less
  orbit.minDistance = k < 1 ? 0 : dist * 0.35;
  orbit.maxDistance = k < 1 ? Infinity : dist * away;
}
export function setShot(id, now, at = null) {
  shot = id in SHOTS ? id : 'normal';
  place = at;
  if (now || calm2) size.done = false;
  glide =
    now || calm2
      ? null
      : {
          dir: cam.position.clone().sub(orbit.target).normalize(),
          at: performance.now(),
          ms: at ? 700 : 1100,
          x: orbit.target.x,
          fov: cam.fov,
          look: orbit.target.y,
          dist: cam.position.distanceTo(orbit.target)
        };
  if (!glide) aim(1);
  wakeUp();
}
/* Near the hi-fi the picture is handled like a CD in your hands: the left button turns it, the right one, or two fingers, moves it up, down and sideways. It never shows more than there is */
let slid = false,
  before = 0;
const want = {x: 0, y: 0};
export const closeBy = () => shot === 'close' || cam.position.distanceTo(orbit.target) < full * 0.65;
const inside = (v, low, high, half) => (low + half < high - half ? Math.min(high - half, Math.max(low + half, v)) : (low + high) / 2);
function hold() {
  const half = cam.position.distanceTo(orbit.target) * Math.tan((cam.fov * Math.PI) / 360);
  want.x = inside(want.x, -5.4, 7.4, half * cam.aspect);
  want.y = inside(want.y, -3.4, Math.max(5.4, SHOTS.close.view[1] - 1), half);
}
export function slide(dx, dy) {
  if (!slid) {
    want.x = orbit.target.x;
    want.y = orbit.target.y;
    on.deck?.('between'); // from here both arrows lead somewhere
  }
  slid = true;
  const k = (2 * cam.position.distanceTo(orbit.target) * Math.tan((cam.fov * Math.PI) / 360)) / dom.clientHeight;
  want.x -= dx * k;
  want.y += dy * k;
  hold();
  wakeUp();
}
/* k times as large, for two fingers */
export function nearer(k) {
  const d = cam.position.distanceTo(orbit.target);
  cam.position
    .sub(orbit.target)
    .setLength(Math.min(orbit.maxDistance, Math.max(orbit.minDistance, d / k)))
    .add(orbit.target);
  wakeUp();
}
/* Gentle showcase parallax on mouse hover, optional Pointer Lock look mode (L), and WASD panning */
const lookWant = {x: 0, y: 0},
  lookNow = {x: 0, y: 0},
  moveKeys = new Set(),
  _off = new THREE.Vector3(),
  _sph = new THREE.Spherical();
const locked = () => document.pointerLockElement === dom;
export const toggleLook = () => (locked() ? document.exitPointerLock() : dom.requestPointerLock?.());
const typing = e =>
  document.querySelector('dialog[open]') ||
  e.ctrlKey ||
  e.metaKey ||
  e.altKey ||
  /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '');
document.addEventListener('mousemove', e => {
  if (!locked()) return;
  _off.copy(cam.position).sub(orbit.target);
  _sph.setFromVector3(_off);
  const lo = size.right ?? -0.92;
  _sph.theta = Math.min(orbit.maxAzimuthAngle, Math.max(lo, _sph.theta - e.movementX * 0.0025));
  _sph.phi = Math.min(orbit.maxPolarAngle, Math.max(orbit.minPolarAngle, _sph.phi - e.movementY * 0.0025));
  cam.position.copy(orbit.target).add(_off.setFromSpherical(_sph));
  cam.lookAt(orbit.target);
  wakeUp(4);
});
dom.addEventListener('pointermove', e => {
  if (locked() || e.pointerType !== 'mouse' || e.buttons || calm2 || closeBy()) {
    lookWant.x = lookWant.y = 0;
    return;
  }
  const r = dom.getBoundingClientRect();
  lookWant.x = ((e.clientX - r.left) / r.width - 0.5) * 0.9;
  lookWant.y = (0.5 - (e.clientY - r.top) / r.height) * 0.36;
  wakeUp(2);
});
dom.addEventListener('pointerleave', () => {
  lookWant.x = lookWant.y = 0;
  wakeUp(2);
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!/^[wasd]$/.test(k) || typing(e) || (!closeBy() && !locked())) return;
  moveKeys.add(k);
  wakeUp(2);
});
addEventListener('keyup', e => moveKeys.delete(e.key.toLowerCase()));
addEventListener('blur', () => moveKeys.clear());
export function hoverOffset(active) {
  const on = active && !locked() && !closeBy() && !calm2,
    tx = on ? lookWant.x : 0,
    ty = on ? lookWant.y : 0;
  lookNow.x += (tx - lookNow.x) * 0.08;
  lookNow.y += (ty - lookNow.y) * 0.08;
  if (Math.abs(tx - lookNow.x) > 1e-3 || Math.abs(ty - lookNow.y) > 1e-3) wakeUp(2);
  return [lookNow.x, lookNow.y];
}
export function level() {
  const at = performance.now(),
    dt = Math.min(0.05, (at - before) / 1000),
    f = 1 - Math.exp(-dt * 14);
  before = at;
  if (glide) return;
  if (moveKeys.size && (closeBy() || locked())) {
    const step = dt * 520,
      dx = (moveKeys.has('a') ? 1 : 0) - (moveKeys.has('d') ? 1 : 0),
      dy = (moveKeys.has('w') ? 1 : 0) - (moveKeys.has('s') ? 1 : 0);
    if (dx || dy) slide(dx * step, dy * step);
  }
  if (!slid) return;
  hold(); // also after zooming out
  const x = (want.x - orbit.target.x) * f,
    y = (want.y - orbit.target.y) * f;
  if (Math.abs(x) + Math.abs(y) < 1e-4) return;
  for (const p of [orbit.target, cam.position]) {
    p.x += x;
    p.y += y;
  }
  wakeUp(3);
}
const stageSize = new ResizeObserver(() => {
  size();
  if (ready) renderer.render(scene, cam);
});
stageSize.observe(stage);
size(); // drawn at once, as resizing empties the picture

export const setMap = (m, t) => {
  const old = m.map;
  if (old && old !== white) old.dispose();
  if (!old !== !t) m.needsUpdate = true;
  m.map = t;
  if (m.emissiveMap) m.emissiveMap = t;
};

// other files change these through a function, as an import can only be read
export const setGlide = v => (glide = v);
