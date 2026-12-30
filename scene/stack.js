// The stack of machines, with weight: when one is pulled out those above it drop, and they are lifted before it goes back in. The CD player is always on top
import './motion.js';
import {Q} from './analyzer.js';
import {glide, setShot, shot} from './camera.js';
import {C} from './cd-player.js';
import {SHOTS} from './config.js';
import {E} from './equalizer.js';
import {A} from './processor.js';
import {V} from './reverb.js';
import {ease} from './state.js';
import {on, orbit, setSettle, setStill, wakeUp} from './view.js';

/* from below. y: where it is now, v: how fast it falls, go: 0 in the stack, 1 carried away */
export const MACHINES = Object.fromEntries(
  Object.entries({rv: V, sp: A, eq: E, sa: Q, cd: C}).map(([id, {u, h, wear}]) => [id, {u, h, wear, y: 0, v: 0, go: 0, inn: true}])
);
const GAP = 0.15, // the height of the feet
  AWAY = 13, // how far towards you a machine is carried
  CLEAR = 3.6; // and how far it must be out before the others can drop behind it
const carried = m => ease(m.go) * AWAY;
let pulled = null;
/* The machine you look at is out of the stack for the others; `null` when it wants to go back */
export function pull(id) {
  if (id === pulled) return;
  pulled = id;
  wakeUp();
}
function places() {
  let y = 0;
  for (const [id, m] of Object.entries(MACHINES)) {
    m.u.userData.home = y + GAP; // its own place, also while it is away
    if (id !== pulled && (m.inn || carried(m) < CLEAR)) y += GAP + m.h;
  }
}
/* `inside(id)` tells whether a machine is in the stack. Close-up fits what is left */
export function stackUp(inside, now) {
  let high = 2.2;
  for (const [id, m] of Object.entries(MACHINES)) {
    m.inn = id === 'cd' || inside(id);
    m.u.userData.out = !m.inn;
    if (m.inn) high += GAP + m.h;
    if (now) m.go = +!m.inn;
  }
  places();
  if (now)
    for (const m of Object.values(MACHINES)) {
      m.y = m.u.position.y = m.u.userData.home;
      m.u.visible = m.inn;
    }
  const view = SHOTS.close.view;
  high = Math.max(6.6, high); // never closer than the loudspeakers and the CD on its stand need
  if (view[1] !== high) {
    view[1] = high;
    view[2] = high / 2 - 1.7;
    if (shot === 'close') wholeStack(now);
  }
  setStill('');
  wakeUp();
}
/* In Close-up you go up and down from deck to deck: first the whole stack, then each one from the top, with a bit of its neighbours */
let at = '';
const stops = () => [
    '',
    ...Object.keys(MACHINES)
      .filter(id => MACHINES[id].inn)
      .reverse()
  ],
  middle = id => MACHINES[id].u.userData.home + MACHINES[id].h / 2;
export function nextDeck(n) {
  const l = stops();
  if (shot !== 'close') return;
  if (at && !glide) at = l.slice(1).reduce((a, b) => (Math.abs(middle(b) - orbit.target.y) < Math.abs(middle(a) - orbit.target.y) ? b : a)); // you may have slid to another one
  at = l[Math.min(l.length - 1, Math.max(0, l.indexOf(at) + n))];
  setShot('close', false, at && [6, MACHINES[at].h + 1.5, middle(at), 2.4, 25, 0]);
  on.deck?.(at, at === l.at(-1));
}
export function wholeStack(now) {
  at = '';
  setShot('close', now);
  on.deck?.('');
}
/* Tells whether something moves */
export function stackMove(dt) {
  let moving = false;
  places();
  for (const [id, m] of Object.entries(MACHINES)) {
    const goal = m.u.userData.home,
      to = +!m.inn;
    if (m.go !== to) {
      m.go = Math.min(1, Math.max(0, m.go + (to ? dt : -dt) / 0.9));
      moving = true;
    }
    if (id === pulled || m.go > 0) {
      // carried by hand: it stays level with its own place
      m.y = goal;
      m.v = 0;
    } else if (m.y > goal || m.v < 0) {
      m.v += 32 * dt; // falls like something heavy on a short way
      m.y -= m.v * dt;
      if (m.y <= goal) {
        const hard = m.v;
        m.y = goal;
        m.v = hard > 3 ? -hard * 0.13 : 0; // the feet give a little, once
        if (hard > 3 && id === 'cd') on.thud();
      }
      moving = true;
    } else if (m.y < goal) {
      m.y = goal - m.y < 0.004 ? goal : m.y + (goal - m.y) * (1 - Math.exp(-dt * 14)); // lifted by hand
      moving = true;
    }
    m.u.userData.y = m.y;
    const e = carried(m) / AWAY;
    m.u.position.set(0, m.y - 26 * Math.max(0, e - 0.42) ** 2, e * AWAY); // forward first, and then down out of the picture
    m.u.visible = m.go < 1;
  }
  if (moving) {
    setSettle(2);
    wakeUp(3);
  }
  return moving;
}
