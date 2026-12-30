// The noises of the machine and its buttons
import './stage.js';
import {ac, amp, TOG} from './amplifier.js';
import {calm} from './helpers.js';
import {live} from './sources.js';

/* The machine's own noises: recordings of real CD players, all in one file (see README). Where each one starts, and its length, in seconds.
   They come straight from the player, not through the amplifier. */
const MECH = {
  pull: [10.095, 0.48],
  put: [10.695, 0.2],
  turn: [11.015, 0.2],
  touch: [11.335, 0.07],
  hard1: [7.755, 0.12],
  hard2: [7.995, 0.13],
  hard3: [8.245, 0.13],
  up1: [8.495, 0.08],
  up2: [8.695, 0.09],
  soft1: [8.905, 0.09],
  soft2: [9.115, 0.08],
  snap: [9.315, 0.2],
  power: [9.635, 0.34],
  case: [0.245, 0.16],
  trayin: [0.525, 1.22],
  trayout: [1.865, 1.2],
  read: [3.185, 2.45],
  brake: [5.755, 0.9],
  lift: [6.775, 0.14],
  seat: [7.035, 0.2],
  slide: [7.355, 0.28]
};
const mech = fetch('assets/mech.mp3')
  .then(r => {
    if (!r.ok) throw r.status;
    return r.arrayBuffer();
  })
  .catch(e => console.warn('No machine sounds:', e));
let noises;
export async function sound(kind) {
  if (!ac || calm) return;
  const b = await (noises ??= mech.then(f => f && ac.decodeAudioData(f)));
  if (!b) return;
  const s = new AudioBufferSourceNode(ac, {buffer: b});
  s.connect(live.on ? live.dst : ac.destination);
  s.start(0, ...MECH[kind]); // a shared tab is silent by itself, so then they go to the speaker window
}
/* A button sounds twice, as on the machine: going down and coming back up. Each kind has its own recording, and takes turns between them, so quick presses don't sound copied. */
const FEEL = {hard: ['hard1', 'hard2', 'hard3'], soft: ['soft1', 'soft2'], snap: ['snap'], power: ['power'], up: ['up1', 'up2']},
  OF = {
    power: 'power',
    input: 'snap',
    eqon: 'snap',
    eqprev: 'snap',
    eqnext: 'snap',
    eqflat: 'snap',
    rep: 'soft',
    time: 'soft',
    info: 'soft',
    rand: 'soft'
  };
let isDown = false;
const click = k => {
  const l = FEEL[k];
  l.push(l.shift());
  sound(l[0]);
};
export function press(a = '') {
  amp();
  const k = OF[a] || (TOG.includes(a) ? 'snap' : /^t\d+$/.test(a) ? 'soft' : 'hard');
  isDown = k !== 'power';
  click(k);
}
function release() {
  if (isDown) click('up');
  isDown = false;
} // the power switch has both in one recording
addEventListener(
  'pointerdown',
  e => {
    amp();
    const b = e.target.closest?.('#keys button, .key, #bar button');
    if (b && !b.disabled) press(b.matches('.key') ? 'mono' : '');
  },
  true
);
for (const t of ['pointerup', 'pointercancel', 'keyup']) addEventListener(t, release, true);
