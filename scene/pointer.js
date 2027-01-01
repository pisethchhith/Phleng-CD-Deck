// Mouse and fingers: what is under them and what they do
import './merge.js';
import * as THREE from 'three';
import {closeBy, nearer, slide} from './camera.js';
import {move, turn, zoom} from './hand.js';
import {F, W} from './config.js';
import {hits} from './materials.js';
import {guest, setBefore, shelve} from './motion.js';
import {carried, hand, hover, reach, S, setCarried, setHover} from './state.js';
import {MACHINES} from './stack.js';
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
const aimAt = e => {
  const r = dom.getBoundingClientRect();
  P.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
};
export const pick = e => {
  aimAt(e);
  ray.setFromCamera(P, cam);
  return ray.intersectObjects(hits.filter(shown), false)[0]?.object;
};
const fingers = new Map(),
  touching = new Map(); // two fingers zoom, also when one of them lies on a button; one slides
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
  if (S.near || closeBy() || down) e.preventDefault(); // the right button moves the picture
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
    on.steerStop?.();
    touching.set(e.pointerId, e);
    if (touching.size > 1) {
      drop();
      if (down?.keep) down.o.userData.t = 0;
      down = {moved: 99, two: true};
      orbit.enabled = false;
      return;
    }
    if (e.button === 2) {
      on.cancelFollow?.();
      down = {moved: 0, right: true, x: e.clientX, y: e.clientY};
      dom.setPointerCapture(e.pointerId);
      return;
    }
    const o = pick(e);
    if (!o || o.userData.act?.startsWith('look:')) on.cancelFollow?.();
    picked = o?.userData.knob || null;
    const rocker = o?.userData.rocker;
    const halves = o?.userData.halves; // a switch that rocks left and right: which half was pressed
    const half = halves && o.worldToLocal(ray.intersectObject(o)[0].point.clone()).x > 0;
    if (halves) on.press(o.userData.act);
    if (rocker) {
      // pressed at its upper or its lower end
      rocker.userData.side = Math.sign(rocker.worldToLocal(ray.intersectObject(o)[0].point.clone()).y) || 1;
      rocker.userData.t = performance.now() + 130;
      on.press(o.userData.act);
    }
    down = {o, half, x: e.clientX, y: e.clientY, moved: 0, can: movable(o)};
    if (o && !o.userData.knob && !rocker && !halves && !down.can && !/^(case|slot:.*|frame:.|look:.*|graph)$/.test(o.userData.act)) {
      down.keep = /^(next|prev)$/.test(o.userData.act); // these can be held
      o.userData.t = down.keep ? Infinity : performance.now() + 130;
      on.press(o.userData.act);
    }
    down.id = e.pointerId;
    down.fromX = e.clientX;
    down.fromY = e.clientY;
    down.deck = deckAt(o);
    if (down.deck) {
      const d = down;
      setTimeout(() => down === d && d.moved < 7 && lift(), 320); // also by holding it, which works from as near as you like
    }
    if (o?.userData.knob || rocker || halves || down.can || down.keep) {
      orbit.enabled = false;
      dom.setPointerCapture(e.pointerId);
    }
  },
  true
);
/* The machine under the pointer, if it is touched where it can be held: its front, a display, its sides or its top, but not a key or a knob */
const _stackBox = new THREE.Box3(),
  _min = new THREE.Vector3(),
  _max = new THREE.Vector3();
const overStack = () => {
  let lo = Infinity,
    hi = -Infinity;
  for (const m of Object.values(MACHINES)) {
    if (!m.inn) continue;
    lo = Math.min(lo, m.y);
    hi = Math.max(hi, m.y + m.h);
  }
  if (hi < lo) return false;
  // single box test replaces recursive raycast over every screw and button on every mouse move
  _stackBox.set(_min.set(-W / 2 - 0.1, lo, -F - 0.1), _max.set(W / 2 + 0.1, hi + 0.1, F + 0.1));
  return ray.ray.intersectsBox(_stackBox);
};
const deckAt = o => {
  if (o && !o.userData.screen && !/^look:/.test(o.userData.act)) return null;
  o ||= ray.intersectObjects(
    Object.values(MACHINES)
      .map(m => m.u)
      .filter(u => u.visible),
    true
  )[0]?.object;
  for (; o; o = o.parent) if (o.userData.deck) return o.userData.deck;
  return null;
};
function lift() {
  if (!on.lift?.(down.deck)) return void (down.deck = null);
  down.hold = 'deck';
  orbit.enabled = false;
  dom.setPointerCapture(down.id);
  dom.style.cursor = 'grabbing';
  on.tip('');
}
/* Puts the machine you hold where it is now */
const drop = () => {
  if (down?.hold !== 'deck') return;
  down = null;
  orbit.enabled = true;
  on.placed();
};
const movable = o => {
  const a = o?.userData.act || '';
  return a === 'disc' ? 'disc' : a.startsWith('slot:') && a !== 'slot:blank' && o !== guest ? 'slot' : null;
}; // what can be picked up
dom.addEventListener(
  'touchstart',
  e => {
    if (S.near || down?.o?.userData.knob || down?.o?.userData.rocker || down?.o?.userData.halves || down?.can === 'disc')
      e.preventDefault();
  },
  {passive: false}
);
dom.addEventListener('pointermove', e => {
  if (down?.two) {
    const a = touching.get(e.pointerId),
      b = [...touching.values()].find(p => p !== a);
    touching.set(e.pointerId, e);
    if (!a || !b) return;
    const far = p => Math.hypot(p.clientX - b.clientX, p.clientY - b.clientY);
    nearer(far(e) / Math.max(1, far(a)));
    if (closeBy()) slide((e.clientX - a.clientX) / 2, (e.clientY - a.clientY) / 2);
    return;
  }
  if (down) {
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y,
      k = down.o?.userData.knob;
    down.moved += Math.abs(dx) + Math.abs(dy);
    down.x = e.clientX;
    down.y = e.clientY;
    // pulled up or down a machine comes along at once, sideways the view turns; from very near, where a drag looks around it, only after holding it
    if (down.deck && !down.hold && down.moved >= 7) {
      if (Math.abs(e.clientY - down.fromY) > Math.abs(e.clientX - down.fromX) && cam.position.distanceTo(orbit.target) > 15) lift();
      else down.deck = null;
    }
    if (down.hold === 'deck') aimAt(e);
    else if (k) on.knob(k, (k.startsWith('eq') ? -dy : dx - dy) / 260);
    else if (down.can && down.moved >= 7) {
      aimAt(e);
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
    } else if (down.right && closeBy()) {
      dom.style.cursor = 'move';
      slide(dx, dy);
    }
    return;
  }
  const o = pick(e),
    was = hover;
  if (e.pointerType === 'mouse') on.steer?.((P.x + 1) * 0.5, (1 - P.y) * 0.5, e.target !== dom || !!e.buttons || !!o || overStack());
  setHover(o && slots.includes(o) ? o : null);
  if (hover && hover !== was) on.touch();
  dom.style.cursor = o
    ? o.userData.act.startsWith('look:')
      ? 'grab'
      : o.userData.knob
        ? 'ns-resize'
        : o.userData.act === 'graph'
          ? 'default'
          : 'pointer'
    : 'grab';
  on.tip(o && o === guest ? 'Back to this CD. The other one returns to its place' : o?.userData.tip || '', e);
});
dom.addEventListener('pointerleave', () => {
  if (!down) picked = null;
  setHover(null);
  on.steerStop?.();
  on.tip('');
});
const up = e => {
  touching.delete(e.pointerId);
  if (down?.two && touching.size) return; // the other finger is still there
  if (!down) return;
  if (down.hold === 'deck') return (drop(), void (dom.style.cursor = 'grab'));
  const d = down;
  down = null;
  orbit.enabled = !S.near;
  if (d.two || d.right) return void (dom.style.cursor = 'grab');
  dom.style.cursor = 'grab';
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
  if (e.type === 'pointerup' && d.moved < 7 && d.o?.userData.rocker)
    return on.knob(d.o.userData.act, d.o.userData.rocker.userData.side * 4, true); // a key, not a slider: only a press counts
  if (d.o?.userData.halves) {
    if (e.type === 'pointerup' && d.moved < 7 && d.half !== !!S.led[d.o.userData.act]) on.act(d.o.userData.act); // the half that is already in only clicks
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
    } else on.cancelFollow?.();
  },
  {capture: true, passive: false}
);
