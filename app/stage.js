// Connects the 3D scene with the app, and moves its parts over time
import './youtube.js';
import {deck} from '../scene/index.js';
import {on} from '../scene/view.js';
import {amp, knob} from './amplifier.js';
import {act} from './controls.js';
import {$, calm, clamp} from './helpers.js';
import {press, sound} from './machine-sounds.js';
import {touchGraph} from './processor-display.js';
import {hold} from './search.js';
import {arrange, letGo, pickUp, slide} from './shelf.js';

/* ---------- handling the disc ---------- */
Object.assign(on, {
  act: a => {
    amp();
    act(a);
  },
  press: a => {
    press(a);
    if (/^(next|prev)$/.test(a)) hold(a);
  },
  touch: () => sound('touch'),
  knob,
  draw: touchGraph,
  hold: pickUp,
  drop: letGo,
  arrange,
  slide: () => slide(),
  tip(t, e) {
    const p = $('tip');
    p.hidden = !t;
    if (t) {
      p.textContent = t;
      const r = $('stage').getBoundingClientRect();
      p.style.left = clamp(e.clientX - r.left, 126, r.width - 126) + 'px';
      p.style.top = e.clientY - r.top + 'px';
    }
  }
});
export const S = deck.S;
export function tween(k, to, ms) {
  if (calm) ms = 1;
  const from = S[k],
    t0 = performance.now();
  if (Math.abs(from - to) < 0.001) return Promise.resolve();
  return new Promise(r => {
    const f = () => {
      const p = clamp((performance.now() - t0) / ms, 0, 1);
      S[k] =
        from +
        (to - from) *
          (/^(fly|pull|near|side)$/.test(k)
            ? p /* eased by the scene */
            : k === 'tray'
              ? 0.7 * p + 0.3 * p * p * (3 - 2 * p)
              : p * p * (3 - 2 * p));
      p < 1 ? soon(f) : r();
    };
    f();
  });
}
function soon(f) {
  let done = false;
  const go = () => {
    if (!done) {
      done = true;
      f();
    }
  };
  requestAnimationFrame(go);
  setTimeout(go, 60);
} // in step with the screen; a tab in the background gets no pictures, but its CDs still arrive
