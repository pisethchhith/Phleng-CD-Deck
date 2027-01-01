// The size of the picture and the camera presets
import './pointer.js';
import * as THREE from 'three';
import {CAM, F, ROOMS, SHOTS} from './config.js';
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
/* Part A pure helpers: frame-rate-independent damping (~0.25 s) and anchor-based steering (zero jump, ±12° in Close-up) */
export const dampK = (dt, tau = CAM.settle) => 1 - Math.exp(-Math.max(0, dt) / tau);
export function steerTarget(x, lo, hi, anchorX, anchorTheta, isClose) {
  const min = isClose ? Math.max(lo, anchorTheta - CAM.closeHalf) : lo,
    max = isClose ? Math.min(hi, anchorTheta + CAM.closeHalf) : hi;
  if (max <= min) return anchorTheta;
  const d =
    x <= anchorX
      ? ((anchorX - x) / Math.max(0.25, anchorX)) * (max - anchorTheta)
      : -((x - anchorX) / Math.max(0.25, 1 - anchorX)) * (anchorTheta - min);
  return Math.min(max, Math.max(min, anchorTheta + d));
}
export function steerEdgeDir(x, overInteractive) {
  if (overInteractive) return 0;
  return x <= CAM.edge ? 1 : x >= 1 - CAM.edge ? -1 : 0;
}
/* Part B state: null when idle, or {kind, saved, phase: 'go'|'hold'|'back', released, ref} */
export let follow = null;
export function followStep(f, now, glideDone, holdMs = CAM.holdMs) {
  if (!f) return null;
  if (f.phase === 'go' && glideDone) return {...f, phase: 'hold'};
  if (f.phase === 'hold' && f.released && now - f.released >= holdMs) return {...f, phase: 'back'};
  if (f.phase === 'back' && glideDone) return null;
  return f;
}
const _v = new THREE.Vector3(),
  _off = new THREE.Vector3(),
  _sph = new THREE.Spherical();
export function aim(k) {
  // puts the camera where its preset (or saved follow pose) wants it, or k of the way there
  const r = size.room || ROOMS.modern,
    to = glide?.toView,
    [wide, high, look, away, fov = 25, x = 0.98] = place || SHOTS[shot].view || r.view,
    from = glide || {fov, look, x, dist: 0},
    mix = (a, b) => a + (b - a) * k,
    t = Math.tan(((to ? to.fov : fov) * Math.PI) / 360),
    presetDist = Math.max(high / 2 / t, wide / 2 / t / cam.aspect) + 1.8,
    endDist = to ? to.dist : presetDist,
    endFov = to ? to.fov : fov,
    endLook = to ? to.look : look,
    endX = to ? to.x : x,
    start = to ? to.dir : new THREE.Vector3(...SHOTS[shot].from).normalize(),
    dir = !size.done ? start : glide ? glide.dir.clone().lerp(start, k) : cam.position.clone().sub(orbit.target);
  size.done = true;
  cam.fov = mix(from.fov, endFov);
  full = presetDist;
  slid = false;
  orbit.target.x = mix(from.x, endX);
  orbit.target.y = mix(from.look, endLook);
  cam.position.copy(orbit.target).addScaledVector(dir.normalize(), mix(from.dist, endDist));
  cam.updateProjectionMatrix();
  const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect),
    [l, right] = r.sides;
  orbit.maxAzimuthAngle = Math.min(0.92, Math.max(0.12, l - half));
  size.right = -Math.max(0.12, right - half); // to the left the camera itself goes right; a wide window sees more at once, so it turns less
  orbit.minDistance = k < 1 ? 0 : presetDist * 0.35;
  orbit.maxDistance = k < 1 ? Infinity : presetDist * away;
}
export function setShot(id, now, at = null, internal = false) {
  if (!internal) {
    follow = null;
    reanchor();
  }
  shot = id in SHOTS ? id : 'normal';
  place = at;
  if (now || calm2) size.done = false;
  glide =
    now || calm2
      ? null
      : {
          dir: cam.position.clone().sub(orbit.target).normalize(),
          at: performance.now(),
          ms: at ? CAM.goMs : 1100,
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
  cancelFollow();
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
  cancelFollow();
  const d = cam.position.distanceTo(orbit.target);
  cam.position
    .sub(orbit.target)
    .setLength(Math.min(orbit.maxDistance, Math.max(orbit.minDistance, d / k)))
    .add(orbit.target);
  wakeUp();
}
/* Part A: empty-room mouse steering (re-anchored after every drag/zoom/shot/follow so it never jumps) */
const steer = {
  active: false,
  nx: 0.5,
  ny: 0.5,
  ax: 0.5,
  ay: 0.5,
  at: 0,
  ap: 0,
  wantT: 0,
  wantP: 0,
  edge: 0
};
export function reanchor() {
  steer.active = false;
  steer.edge = 0;
}
export const steerStop = () => {
  steer.active = false;
  steer.edge = 0;
};
const currentSph = () => {
  _off.copy(cam.position).sub(orbit.target);
  return _sph.setFromVector3(_off);
};
export function steerMove(nx, ny, overInteractive) {
  if (calm2 || follow || overInteractive) {
    steerStop();
    return;
  }
  const sp = currentSph(),
    lo = size.right ?? -0.92,
    hi = orbit.maxAzimuthAngle;
  if (!steer.active) {
    steer.active = true;
    steer.ax = nx;
    steer.ay = ny;
    steer.at = sp.theta;
    steer.ap = sp.phi;
    steer.wantT = sp.theta;
    steer.wantP = sp.phi;
  }
  steer.nx = nx;
  steer.ny = ny;
  steer.edge = steerEdgeDir(nx, false);
  steer.wantT = steerTarget(nx, lo, hi, steer.ax, steer.at, shot === 'close');
  const pMin = orbit.minPolarAngle,
    pMax = orbit.maxPolarAngle,
    dp =
      ny <= steer.ay
        ? ((steer.ay - ny) / Math.max(0.25, steer.ay)) * (pMax - steer.ap) * 0.6
        : -((ny - steer.ay) / Math.max(0.25, 1 - steer.ay)) * (steer.ap - pMin) * 0.6;
  steer.wantP = Math.min(pMax, Math.max(pMin, steer.ap + dp));
  wakeUp(20);
}
/* Part B: follow the action (tray/disc or stack change), wait 0.5 s after it stops, then glide back in 0.9 s */
const inFrame = view => {
  const [wide, high, lookY, , , cx = 0] = view;
  cam.updateMatrixWorld();
  let minY = 9,
    maxY = -9;
  for (const sx of [-0.5, 0.5])
    for (const sy of [-0.5, 0.5]) {
      _v.set(cx + sx * wide, lookY + sy * high, F).project(cam);
      if (_v.z < -1 || _v.z > 1 || _v.x < -0.88 || _v.x > 0.88 || _v.y < -0.88 || _v.y > 0.88) return false;
      minY = Math.min(minY, _v.y);
      maxY = Math.max(maxY, _v.y);
    }
  return maxY - minY >= 0.36;
};
const savePose = () => ({
  shot,
  place,
  x: orbit.target.x,
  look: orbit.target.y,
  fov: cam.fov,
  dist: cam.position.distanceTo(orbit.target),
  dir: cam.position.clone().sub(orbit.target).normalize()
});
export function followView(kind, view) {
  if (calm2 || !view) return;
  if (follow) {
    if (follow.kind === kind) {
      follow.released = 0;
      follow.ref++;
      return;
    }
    follow = null;
  }
  if (inFrame(view)) return;
  steerStop();
  const saved = savePose();
  follow = {kind, saved, phase: 'go', released: 0, ref: 1};
  setShot('close', false, view, true); // restores saved.shot/saved.place inside glideBack()
}
export function releaseFollow(kind) {
  if (!follow || follow.kind !== kind) return;
  if (kind === 'player' && --follow.ref > 0) return;
  if (!follow.released) follow.released = performance.now();
  wakeUp(35);
}
export function cancelFollow() {
  if (!follow) return;
  follow = null;
  glide = null;
  reanchor();
}
function glideBack() {
  const s = follow.saved;
  glide = {
    dir: cam.position.clone().sub(orbit.target).normalize(),
    at: performance.now(),
    ms: CAM.backMs,
    x: orbit.target.x,
    fov: cam.fov,
    look: orbit.target.y,
    dist: cam.position.distanceTo(orbit.target),
    toView: s
  };
  shot = s.shot;
  place = s.place;
  wakeUp(60);
}
orbit.addEventListener('start', () => {
  cancelFollow();
  reanchor();
});
orbit.addEventListener('end', reanchor);
/* WASD camera panning when zoomed in close */
const moveKeys = new Set();
const typing = e =>
  document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '');
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!/^[wasd]$/.test(k) || typing(e) || !closeBy()) return;
  moveKeys.add(k);
  wakeUp(2);
});
addEventListener('keyup', e => moveKeys.delete(e.key.toLowerCase()));
addEventListener('blur', () => moveKeys.clear());
export function tickFollow(now, glideDone) {
  if (!follow) return;
  const was = follow.phase;
  follow = followStep(follow, now, glideDone);
  if (!follow) {
    reanchor();
    return;
  }
  if (was === 'hold' && follow.phase === 'back') glideBack();
  else if (follow.phase === 'hold') wakeUp(4);
}
export function level() {
  const at = performance.now(),
    dt = Math.min(0.05, (at - before) / 1000),
    f = 1 - Math.exp(-dt * 14);
  before = at;
  if (glide) return;
  if (steer.active && !follow && !calm2) {
    const lo = size.right ?? -0.92,
      hi = orbit.maxAzimuthAngle,
      min = shot === 'close' ? Math.max(lo, steer.at - CAM.closeHalf) : lo,
      max = shot === 'close' ? Math.min(hi, steer.at + CAM.closeHalf) : hi;
    if (steer.edge) {
      steer.wantT = Math.min(max, Math.max(min, steer.wantT + steer.edge * CAM.edgeSpeed * dt));
      wakeUp(4);
    }
    const sp = currentSph(),
      k = dampK(dt),
      nt = sp.theta + (steer.wantT - sp.theta) * k,
      np = sp.phi + (steer.wantP - sp.phi) * k;
    if (Math.abs(nt - sp.theta) > 1e-4 || Math.abs(np - sp.phi) > 1e-4) {
      sp.theta = nt;
      sp.phi = np;
      cam.position.copy(orbit.target).add(_off.setFromSpherical(sp));
      cam.lookAt(orbit.target);
      wakeUp(4);
    }
  }
  if (moveKeys.size && closeBy()) {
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
