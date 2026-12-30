// Mouse and fingers: what is under them and what they do
import './merge.js';
import * as THREE from 'three';
import {move, turn, zoom} from './hand.js';
import {hits} from './materials.js';
import {guest, setBefore, shelve} from './motion.js';
import {carried, hand, hover, reach, S, setCarried, setHover} from './state.js';
import {slots} from './storage-box.js';
import {cam, dom, on, orbit, wakeUp} from './view.js';

/* ---------- pointer ---------- */
export const ray = new THREE.Raycaster(),
  P = new THREE.Vector2();
export let down = null,
  picked = null; // the wheel turns only the control that was clicked last
export const shown = o => {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
};
export const pick = e => {
  const r = dom.getBoundingClientRect();
  P.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(P, cam);
  return ray.intersectObjects(hits.filter(shown), false)[0]?.object;
};
/* Where the pointer is on a display that can be drawn on, 0 to 1 from its top left corner, also when it has slid off its edge */
const spot = (o, e) => {
  const r = dom.getBoundingClientRect(),
    {width, height} = o.geometry.parameters,
    at = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  P.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(P, cam);
  const p = ray.ray.at((at.z - ray.ray.origin.z) / ray.ray.direction.z, new THREE.Vector3()).sub(at);
  return [p.x / width + 0.5, 0.5 - p.y / height];
};
const fingers = new Map();
dom.addEventListener(
  'pointerdown',
  e => {
    if (!S.near) return;
    e.stopImmediatePropagation();
    dom.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
    down = {o: fingers.size === 1 ? pick(e) : null, moved: 0, shift: e.button === 2 || e.shiftKey};
  },
  true
);
dom.addEventListener(
  'pointermove',
  e => {
    if (!S.near) return;
    e.stopImmediatePropagation();
    const a = fingers.get(e.pointerId);
    if (!a || !down) {
      setHover(null);
      on.tip('');
      dom.style.cursor = 'grab';
      return;
    }
    const x = e.clientX - a.clientX,
      y = e.clientY - a.clientY,
      other = [...fingers.values()].find(f => f !== a);
    down.moved += Math.abs(x) + Math.abs(y);
    fingers.set(e.pointerId, e);
    if (down.moved < 7) return;
    dom.style.cursor = 'grabbing';
    if (other) {
      const far = f => Math.hypot(f.clientX - other.clientX, f.clientY - other.clientY);
      zoom(far(e) / Math.max(1, far(a)));
      move(x / 2, y / 2);
    } else if (down.shift) move(x, y);
    else turn(x * 0.0075, y * 0.0075);
  },
  true
);
for (const t of ['pointerup', 'pointercancel'])
  dom.addEventListener(
    t,
    e => {
      if (!fingers.delete(e.pointerId)) return;
      e.stopImmediatePropagation();
      const d = down;
      if (fingers.size) return;
      down = null;
      dom.style.cursor = 'grab';
      if (t === 'pointerup' && d?.moved < 7 && !d.shift && /^(case|disc)$/.test(d.o?.userData.act))
        on.act(S.lid > 0.5 ? d.o.userData.act : 'case');
    },
    true
  );
dom.addEventListener(
  'wheel',
  e => {
    if (!S.near) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
  },
  {capture: true, passive: false}
);
dom.addEventListener('contextmenu', e => {
  if (S.near) e.preventDefault();
});
dom.addEventListener(
  'dblclick',
  e => {
    if (S.near) {
      e.stopImmediatePropagation();
    }
  },
  true
);
dom.addEventListener(
  'pointerdown',
  e => {
    const o = pick(e);
    picked = o?.userData.knob || null;
    down = {o, x: e.clientX, y: e.clientY, moved: 0, can: movable(o), draw: o?.userData.act === 'graph'};
    if (down.draw) on.draw(...spot(o, e), true);
    if (o && !o.userData.knob && !down.can && !down.draw && !/^(case|slot:.*|frame:.|look:.*)$/.test(o.userData.act)) {
      down.keep = /^(next|prev)$/.test(o.userData.act); // these can be held
      o.userData.t = down.keep ? Infinity : performance.now() + 130;
      on.press(o.userData.act);
    }
    if (o?.userData.knob || down.can || down.draw || down.keep) {
      orbit.enabled = false;
      dom.setPointerCapture(e.pointerId);
    }
  },
  true
);
const movable = o => {
  const a = o?.userData.act || '';
  return a === 'disc' ? 'disc' : a.startsWith('slot:') && a !== 'slot:blank' && o !== guest ? 'slot' : null;
}; // what can be picked up
dom.addEventListener(
  'touchstart',
  e => {
    if (S.near || down?.o?.userData.knob || down?.can === 'disc' || down?.draw) e.preventDefault();
  },
  {passive: false}
);
dom.addEventListener('pointermove', e => {
  if (down) {
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y,
      k = down.o?.userData.knob;
    down.moved += Math.abs(dx) + Math.abs(dy);
    down.x = e.clientX;
    down.y = e.clientY;
    if (down.draw) {
      if (down.moved >= 4) on.draw(...spot(down.o, e));
    } else if (k) on.knob(k, (k.startsWith('eq') ? -dy : dx - dy) / 260);
    else if (down.can && down.moved >= 7) {
      const r = dom.getBoundingClientRect();
      P.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      if (!down.hold) {
        down.hold = down.can === 'slot' || on.hold() ? down.can : 'no';
        on.tip('');
        if (down.hold === 'slot') {
          setCarried(down.o);
          setHover(null);
          on.slide();
        }
        dom.style.cursor = 'grabbing';
      }
      if (down.hold === 'disc') reach();
      if (down.hold === 'slot' && carried) shelve();
    }
    return;
  }
  const o = pick(e),
    was = hover;
  setHover(o && slots.includes(o) ? o : null);
  if (hover && hover !== was) on.touch();
  dom.style.cursor = o
    ? o.userData.act.startsWith('look:')
      ? 'zoom-in'
      : o.userData.knob
        ? 'ns-resize'
        : o.userData.act === 'graph'
          ? 'crosshair'
          : 'pointer'
    : 'grab';
  on.tip(o && o === guest ? 'Back to this CD. The other one returns to its place' : o?.userData.tip || '', e);
});
dom.addEventListener('pointerleave', () => {
  if (!down) picked = null;
  setHover(null);
  on.tip('');
});
const up = e => {
  if (!down) return;
  const d = down;
  down = null;
  orbit.enabled = !S.near;
  dom.style.cursor = 'grab';
  if (d.draw) return;
  if (d.keep) d.o.userData.t = 0;
  if (d.hold === 'disc') return on.drop(e.type === 'pointerup' && hand.way);
  if (d.hold === 'slot') {
    if (carried) {
      setCarried(setBefore(null));
      wakeUp(60);
      on.arrange(Object.fromEntries(slots.map(s => [s.userData.act.slice(5), s.userData.at]).filter(x => x[0] !== 'blank')));
    }
    return;
  }
  if (e.type === 'pointerup' && d.moved < 7 && d.o && !d.o.userData.knob) {
    d.o.userData.t = performance.now() + 130;
    on.tip('');
    on.act(d.o.userData.act);
  }
};
dom.addEventListener('pointerup', up);
dom.addEventListener('pointercancel', up);
dom.addEventListener('dblclick', e => {
  const o = pick(e)?.userData;
  if (o?.act === 'graph') on.draw(null);
  if (o?.knob && o.knob !== 'vol') on.knob(o.knob, null);
});
dom.addEventListener(
  'wheel',
  e => {
    const k = pick(e)?.userData.knob;
    if (k && k === picked) {
      e.preventDefault();
      e.stopImmediatePropagation();
      on.knob(k, -Math.sign(e.deltaY), true);
    }
  },
  {capture: true, passive: false}
);
