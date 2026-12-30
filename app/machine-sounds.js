// The noises of the machine and its buttons
import './stage.js';
import {ac, amp} from './amplifier.js';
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
const SOFT = {trayin: 0.5, trayout: 0.5, read: 0.17, brake: 0.78}; // the motor of a real drawer is far quieter than its keys; reading the disc is only a whisper, 8 dB under that motor
export async function sound(kind, key) {
  if (!ac || calm) return;
  const b = await (noises ??= mech.then(f => f && ac.decodeAudioData(f)));
  if (!b) return;
  const [at, long] = MECH[kind],
    s = new AudioBufferSourceNode(ac, {buffer: b, playbackRate: key?.rate || 1}),
    v = new GainNode(ac, {gain: (SOFT[kind] || 1) * (key ? 0.85 : 1)});
  let n = s;
  if (key) {
    const cut = {type: 'highpass', frequency: key.low || 1100, Q: -3};
    for (const o of [cut, cut, ...(key.tick ? [{type: 'peaking', frequency: 2250, Q: 1.6, gain: 9}] : [])])
      n = n.connect(new BiquadFilterNode(ac, o));
    v.gain.setTargetAtTime(0, ac.currentTime + 0.006, key.tick ? 0.004 : 0.005);
  }
  n.connect(v).connect(live.on ? live.dst : ac.destination);
  s.start(0, at + (key?.skip || 0), long - (key?.skip || 0)); // a shared tab is silent by itself, so then they go to the speaker window
}
/* A button sounds twice, as on the machine: going down and coming back up. The keys of a Sony ES stack, measured from film: the big ones one tick near 2.2 kHz, the small ones brighter, from 3 to 8 kHz, and
   all of them over in about ten milliseconds. The recordings had the hollow box of their own machine in them, near 430 Hz: that is filtered off, and the end is cut short. skip: to where it is struck.
   They take turns, so quick presses don't sound copied. */
const FEEL = {
    big: [
      ['snap', {tick: true, rate: 1.2}],
      ['snap', {tick: true, rate: 1.28}],
      ['snap', {tick: true, rate: 1.36}]
    ],
    small: [
      ['hard2', {skip: 0.012}],
      ['hard3', {skip: 0.019}],
      ['hard1', {skip: 0.02}]
    ],
    power: [['power']],
    up: [
      ['up1', {rate: 1.2, low: 1400, skip: 0.011}],
      ['up2', {rate: 1.2, low: 1400, skip: 0.011}]
    ]
  },
  BIG = /^(play|pause|toggle|stop|prev|next|open|t?disc)?$/;
let isDown = false;
const click = k => {
  const l = FEEL[k];
  l.push(l.shift());
  sound(...l[0]);
};
export function press(a = '') {
  amp();
  const k = a === 'power' ? 'power' : BIG.test(a) ? 'big' : 'small';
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
