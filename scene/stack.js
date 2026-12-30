// The stack of machines: which ones stand in it, from the floor up. The CD player is always on top
import './motion.js';
import {setShot, shot} from './camera.js';
import {C} from './cd-player.js';
import {SHOTS} from './config.js';
import {E} from './equalizer.js';
import {A} from './processor.js';
import {V} from './reverb.js';
import {setStill, wakeUp} from './view.js';

export const MACHINES = {rv: V, sp: A, eq: E, cd: C}, // from below
  GAP = 0.15; // the height of the feet
/* `inside(id)` tells whether a machine is in the stack. The others move together, and Close-up fits what is left */
export function stackUp(inside, now) {
  let y = 0;
  for (const id in MACHINES) {
    const {u, h} = MACHINES[id];
    u.visible = id === 'cd' || inside(id);
    u.userData.out = !u.visible;
    if (!u.visible) continue;
    u.position.y = u.userData.home = y + GAP;
    y += GAP + h;
  }
  const view = SHOTS.close.view,
    high = Math.max(6.6, y + 2.2); // never closer than the loudspeakers and the CD on its stand need
  if (view[1] !== high) {
    view[1] = high;
    view[2] = high / 2 - 1.7;
    if (shot === 'close') setShot('close', now);
  }
  setStill('');
  wakeUp();
}
