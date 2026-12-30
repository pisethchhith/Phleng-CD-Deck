// What is playing and how the sound is set
import './files.js';
import {BANDS} from '../scene/config.js';
import {$, clamp, store} from './helpers.js';
import {PROGRAMS, TURN} from './reverb.js';
import {FIELDS, knobOf, OWN} from './soundfield.js';

/* ---------- state ---------- */
export const st = {
  power: true,
  mode: 'stop',
  loc: 'none',
  disc: null,
  busy: false,
  i: 0,
  vol: store.get('vol', 0.45),
  rep: store.get('rep', 0),
  rand: store.get('rand', false),
  rem: false,
  page: 0, // which pair the processor's two knobs turn, and which band of its equalizer
  band: 0,
  msg: '',
  msgT: 0,
  eqLines: null, // what the EQ-7's window says, and since when
  eqAt: 0,
  typed: '' // a digit on the CD-939 that waits for a second one
};
/* the knob positions that belong to a program of the reverberation machine */
export function program(name) {
  return Object.fromEntries(Object.entries(TURN).map(([k, t]) => [k, +t.to(PROGRAMS[name][t.key]).toFixed(5)]));
}
/* the parametric equalizer at rest: three flat bands at 67 Hz, 1 kHz and 10 kHz */
export const FREE = Object.fromEntries(
  [67, 1000, 10000].flatMap((f, i) => [
    ['g' + i, 0],
    ['f' + i, +knobOf(f).toFixed(5)],
    ['q' + i, 0]
  ])
);
export const fx = Object.assign(
  {
    eq: BANDS.map(() => 0),
    eqon: true,
    preset: 'Flat',
    pre: 0,
    bass: 0,
    treb: 0,
    bal: 0,
    width: 0,
    comp: 0,
    drive: 0,
    direct: false,
    mono: false,
    sub: false,
    loud: false,
    lim: true,
    mute: false,
    dsp: true,
    sur: false,
    field: 'Hall 1',
    usr: false,
    user: {},
    ...Object.fromEntries(OWN.map(k => [k, 0])),
    peq: true,
    ...FREE,
    dim: false,
    fs: 0, // the sampling frequency: 0 as the disc has it, or 32, 44, 48
    revpow: true,
    revon: false,
    revprog: 'Hall',
    ...program('Hall'),
    revmix: 0.3,
    lead: 'sp', // whose room it is when the processor and the reverberation deck are both on
    sapow: true, // the spectrum analyzer: its power, where it listens, which side, how far its bars are held down, its hiss
    satape: false,
    saout: false,
    sam: 'LR',
    saatt: 1,
    sanoise: false,
    eqin: true, // the seven-band equalizer: its curve in or out, what its window shows, three curves kept in its memory
    eqview: false,
    eqmem: [null, null, null],
    ampow: false, // the stereo amplifier: power, loudspeakers, its own tone, and stereo, mono or sides changed over
    amspk: true,
    amtone: true,
    amloud: false,
    amsub: false,
    ambass: 0,
    amtreb: 0,
    ambal: 0,
    ammode: 0
  },
  store.get('fx', {}),
  {sanoise: false} // never hisses by itself
);
if (!(fx.revprog in PROGRAMS)) fx.revprog = 'Hall';
if (!(fx.field in FIELDS)) fx.field = 'Hall 1';
// Presets are written for ten classic bands and spread over the eighteen here.
const TEN = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const spread = v =>
  BANDS.map(f => {
    let i = 0;
    while (i < 8 && TEN[i + 1] < f) i++;
    const p = clamp(Math.log(f / TEN[i]) / Math.log(TEN[i + 1] / TEN[i]), 0, 1);
    return Math.round((v[i] + (v[i + 1] - v[i]) * p) * 10) / 10;
  });
if (fx.eq.length === 10) fx.eq = spread(fx.eq);
if (fx.eq.length !== BANDS.length) fx.eq = BANDS.map(() => 0);
export const PRESETS = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass lift': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  Vocal: [-3, -2, -1, 0, 1, 3, 4, 3, 1, 0],
  Warm: [2, 3, 3, 2, 1, 0, -1, -2, -3, -3],
  Bright: [0, 0, -1, -1, 0, 1, 2, 4, 5, 5],
  'Live hall': [4, 3, 1, 0, -1, 0, 1, 2, 4, 4],
  'Old recording': [-6, -3, 0, 1, 2, 2, 3, 1, -3, -6],
  'Late night': [-4, -2, 0, 2, 3, 3, 2, 0, -2, -4]
};
for (const n in PRESETS) PRESETS[n] = spread(PRESETS[n]);
export const FINGER = matchMedia('(pointer:coarse)').matches;
export const say = (t, ms = 5000) => {
  if (FINGER) t = t.replace(/\b(c)lick/gi, (_, c) => (c === 'C' ? 'Tap' : 'tap'));
  $('say').textContent = t;
  st.msg = t;
  st.msgT = performance.now() + ms;
};
