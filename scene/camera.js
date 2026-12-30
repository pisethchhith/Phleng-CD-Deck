// The size of the picture and the camera presets
import './pointer.js';
import * as THREE from 'three';
import {ROOMS, SHOTS} from './config.js';
import {white} from './materials.js';
import {calm2, cam, dom, high, orbit, ready, renderer, scene, stage, wakeUp} from './view.js';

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
  if (size.mine)
    cam.updateProjectionMatrix(); // you walk, or stand before something: the place is yours
  else if (!glide) aim(1);
  const free = innerWidth > 860 || stage.parentElement.classList.contains('closed');
  orbit.enableZoom = free || navigator.maxTouchPoints > 0;
  /* two fingers never scroll the page */ dom.style.touchAction = free ? 'none' : 'pan-y'; // leave swipes to the page when it scrolls
}
export let shot = 'normal',
  glide = null;
export function aim(k) {
  // puts the camera where its preset wants it, or k of the way there from where it was; once there, the direction you look from is yours
  const r = size.room || ROOMS.modern,
    [wide, high, look, away, fov = 25] = SHOTS[shot].view || r.view,
    from = glide || {fov, look, dist: 0},
    mix = (a, b) => a + (b - a) * k,
    t = Math.tan((fov * Math.PI) / 360),
    dist = Math.max(high / 2 / t, wide / 2 / t / cam.aspect) + 1.8,
    start = new THREE.Vector3(...SHOTS[shot].from).normalize(),
    dir = !size.done ? start : glide ? glide.dir.clone().lerp(start, k) : cam.position.clone().sub(orbit.target);
  size.done = true;
  cam.fov = mix(from.fov, fov);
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
export function setShot(id, now) {
  shot = SHOTS[id]?.from ? id : 'normal';
  if (size.mine) return;
  if (now || calm2) size.done = false;
  glide =
    now || calm2
      ? null
      : {
          dir: cam.position.clone().sub(orbit.target).normalize(),
          at: performance.now(),
          fov: cam.fov,
          look: orbit.target.y,
          dist: cam.position.distanceTo(orbit.target)
        };
  if (!glide) aim(1);
  wakeUp();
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
