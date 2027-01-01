// The stack of machines, with weight: when one is pulled out those above it drop, and they are lifted before it goes back in. You can put them in any order
import './motion.js';
import * as THREE from 'three';
import {Q} from './analyzer.js';
import {cancelFollow, focusShot, followView, glide, releaseFollow, setShot, shot} from './camera.js';
import {AM} from './amplifier-58.js';
import {C} from './cd-player.js';
import {D} from './cd-player-939.js';
import {F, SHOTS} from './config.js';
import {E} from './equalizer.js';
import {G} from './equalizer-7.js';
import {A} from './processor.js';
import {V} from './reverb.js';
import {R} from './reverb-80.js';
import {P, ray} from './pointer.js';
import {ease} from './state.js';
import {cam, on, orbit, setSettle, setStill, wakeUp} from './view.js';

/* y: where it is now, v: how fast it falls, go: 0 in the stack, 1 carried away, fwd: how far it is pulled out to be put somewhere else */
export const MACHINES = Object.fromEntries(
  Object.entries({rv: V, rv2: R, am: AM, sp: A, eq: E, eq2: G, sa: Q, cd: C, cd2: D}).map(([id, p]) => [
    id,
    {u: p.u, h: p.h, wear: p.wear, paint: () => p.paint(), y: 0, v: 0, go: 0, fwd: 0, inn: true}
  ])
);
for (const id in MACHINES) MACHINES[id].u.userData.deck = id;
let line = Object.keys(MACHINES); // all of them from below, in the order you gave them; one that is out keeps its neighbour
const GAP = 0.15, // the height of the feet
  AWAY = 4.6, // how far towards you a machine slides out while fading away
  CLEAR = 2.8, // and how far it must be out before the others drop behind it
  SWAP_S = 0.65; // seconds to fade a deck in or out
const carried = m => ease(m.go) * AWAY;
/* Clone materials only while a deck fades so shared materials (brass feet, wood sides) never fade on other decks */
function fadeUnit(m, alpha) {
  if (alpha >= 0.999) {
    if (!m.fades) return;
    for (const {o, orig, mat} of m.fades) {
      o.material = orig;
      mat.dispose();
    }
    m.fades = null;
    return;
  }
  if (!m.fades) {
    m.fades = [];
    m.u.traverse(o => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      const orig = o.material,
        mat = orig.clone();
      mat.transparent = true;
      m.fades.push({o, orig, mat, base: orig.opacity ?? 1});
      o.material = mat;
    });
  }
  for (const f of m.fades) f.mat.opacity = f.base * alpha;
}
let pulled = null;
/* The machine you look at is out of the stack for the others; `null` when it wants to go back */
export function pull(id) {
  if (id === pulled) return;
  pulled = id;
  wakeUp();
}
function places() {
  let y = 0;
  for (const id of line) {
    const m = MACHINES[id];
    m.u.userData.home = y + GAP; // its own place, also while it is away
    if (id !== pulled && (m.inn || carried(m) < CLEAR)) y += GAP + m.h;
  }
}
/* `list`: the machines in the stack, from below. Close-up fits what is there */
export function stackUp(list, now) {
  const was = line;
  line = [...list];
  was.forEach((id, i) => {
    if (line.includes(id)) return;
    const below = was.slice(0, i).findLast(x => line.includes(x));
    line.splice(below ? line.indexOf(below) + 1 : 0, 0, id);
  });
  let high = 2.2;
  for (const [id, m] of Object.entries(MACHINES)) {
    m.inn = list.includes(id);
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
    if (shot === 'close' && now) wholeStack(now); // keep the user's current scrolled/dragged camera position on take out
  }
  setStill('');
  wakeUp();
}
/* In Close-up you go up and down from deck to deck: first the whole stack, then each one from the top, with a bit of its neighbours */
let at = '';
const standing = () => line.filter(id => MACHINES[id].inn);
const stops = () => ['', ...standing().reverse()],
  middle = id => MACHINES[id].u.userData.home + MACHINES[id].h / 2;
export function nextDeck(n) {
  const l = stops();
  if (shot !== 'close') return;
  if (at && !glide) at = l.slice(1).reduce((a, b) => (Math.abs(middle(b) - orbit.target.y) < Math.abs(middle(a) - orbit.target.y) ? b : a)); // you may have slid to another one
  at = l[Math.min(l.length - 1, Math.max(0, l.indexOf(at) + n))];
  at ? focusShot([6, MACHINES[at].h + 1.5, middle(at), 2.4, 25, 0]) : setShot('close', false);
  on.deck?.(at, at === l.at(-1));
  on.focus?.(at);
}
export function wholeStack(now) {
  at = '';
  setShot('close', now);
  on.deck?.('');
}
/* Another place in the stack: held by its front a machine comes out towards you, follows the pointer up and down, and the others make room */
const HELD = 3.75; // clear of the others, which are 3.5 deep
let held = null;
const front = new THREE.Plane(new THREE.Vector3(0, 0, -1), F + HELD),
  hit = new THREE.Vector3();
/* Part B helpers: frame whichever CD player stands in the stack, or the whole stack during deck changes */
let stackWait = false;
export const deckView = id => [6.2, MACHINES[id].h + 2.0, middle(id), 2.4, 25, 0];
export function playerView() {
  return deckView(MACHINES.cd2.inn ? 'cd2' : 'cd');
}
export const followPlayer = blocked => {
  if (!blocked && !held) followView('player', playerView());
};
export const endPlayer = () => releaseFollow('player');
export const followStack = blocked => {
  if (blocked || held) return;
  stackWait = true;
  followView('stack', [...SHOTS.close.view]);
};
export function grab(id) {
  if (!MACHINES[id]?.inn || standing().length < 2) return false;
  cancelFollow();
  held = id;
  if (cam.position.distanceTo(orbit.target) < 15) shot === 'close' ? wholeStack() : setShot(shot); // you see where it can go
  wakeUp();
  return true;
}
export function letGo() {
  held = null;
  wakeUp();
  return standing();
}
function follow(id) {
  const m = MACHINES[id],
    others = standing().filter(x => x !== id),
    top = others.reduce((y, x) => y + GAP + MACHINES[x].h, GAP);
  ray.setFromCamera(P, cam);
  if (ray.ray.intersectPlane(front, hit)) m.want = Math.min(top + 0.4, Math.max(GAP, hit.y - m.h / 2));
  const feet = [GAP]; // where it would stand under the lowest, between two others, or on top
  for (const x of others) feet.push(feet.at(-1) + GAP + MACHINES[x].h);
  const best = feet.reduce((b, y, i) => (Math.abs(y - m.want) < Math.abs(feet[b] - m.want) ? i : b), 0);
  if (others[best - 1] === standing()[standing().indexOf(id) - 1]) return;
  line = line.filter(x => x !== id);
  line.splice(best ? line.indexOf(others[best - 1]) + 1 : line.indexOf(others[0]), 0, id);
  on.passed();
}
/* Tells whether something moves */
export function stackMove(dt) {
  let moving = !!held;
  if (held && MACHINES[held].fwd === 1) follow(held);
  places();
  const gently = Object.values(MACHINES).some(m => m.fwd); // rearranged by hand nothing falls
  for (const [id, m] of Object.entries(MACHINES)) {
    const goal = m.u.userData.home,
      to = +!m.inn;
    if (m.go !== to) {
      m.go = Math.min(1, Math.max(0, m.go + (to ? dt : -dt) / SWAP_S));
      moving = true;
    }
    if (id === held || m.fwd) {
      const y = id === held ? (m.fwd === 1 ? m.want : m.y) : goal,
        there = Math.abs(y - m.y) < 0.01,
        ready = id !== held && there && Object.values(MACHINES).every(o => o === m || !o.inn || Math.abs(o.y - o.u.userData.home) < 0.01);
      m.y = there ? y : m.y + (y - m.y) * (1 - Math.exp(-dt * 14));
      m.v = 0;
      if (id === held) m.fwd = Math.min(1, m.fwd + dt / 0.4);
      else if (ready) {
        m.fwd = Math.max(0, m.fwd - dt / 0.45);
        if (!m.fwd) on.thud();
      }
      moving = true;
    } else if (id === pulled || m.go > 0) {
      // carried by hand: it stays level with its own place
      m.y = goal;
      m.v = 0;
    } else if (gently && m.y > goal) {
      m.y = m.y - goal < 0.004 ? goal : m.y + (goal - m.y) * (1 - Math.exp(-dt * 14));
      moving = true;
    } else if (m.y > goal || m.v < 0) {
      m.v += 32 * dt; // falls like something heavy on a short way
      m.y -= m.v * dt;
      if (m.y <= goal) {
        const hard = m.v;
        m.y = goal;
        m.v = hard > 3 ? -hard * 0.13 : 0; // the feet give a little, once
        if (hard > 3 && id === line.at(-1)) on.thud();
      }
      moving = true;
    } else if (m.y < goal) {
      m.y = goal - m.y < 0.004 ? goal : m.y + (goal - m.y) * (1 - Math.exp(-dt * 14)); // lifted by hand
      moving = true;
    }
    m.u.userData.y = m.y;
    const e = ease(m.go),
      z = m.inn ? e * 3.2 : e * AWAY,
      yOff = m.inn ? 0.35 * e : -0.65 * e * e;
    m.u.position.set(0, m.y + yOff, z + ease(m.fwd) * HELD); // slide out and fade away, or glide cleanly in and fade up
    m.u.visible = m.go < 1;
    fadeUnit(m, m.go > 0 && m.go < 1 ? 1 - e : 1);
  }
  if (moving) {
    setSettle(2);
    wakeUp(3);
  } else if (stackWait) {
    stackWait = false;
    releaseFollow('stack');
  }
  return moving;
}
