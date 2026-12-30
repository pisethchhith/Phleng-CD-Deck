// The sound processor's ten sound fields, and what its knobs mean. Numbers only
/* time, pre, tone, rise, early: as in reverb.js. wet: how much of the room you hear in a middle seat; side: how far the sound is pulled apart */
export const FIELDS = {
  'Hall 1': {time: 2, pre: 0.025, tone: 5200, rise: 0.05, early: 0.07, wet: 0.3},
  'Hall 2': {time: 2.8, pre: 0.035, tone: 4300, rise: 0.08, early: 0.09, wet: 0.34},
  Opera: {time: 1.6, pre: 0.02, tone: 4800, rise: 0.04, early: 0.06, wet: 0.3},
  Church: {time: 5, pre: 0.05, tone: 3400, rise: 0.12, early: 0.11, wet: 0.38},
  'Jazz club': {time: 0.8, pre: 0.01, tone: 6000, rise: 0.005, early: 0.03, wet: 0.3},
  Disco: {time: 0.6, pre: 0.008, tone: 9000, rise: 0.002, early: 0.04, wet: 0.35, side: 0.2},
  Stadium: {time: 3.4, pre: 0.09, tone: 4200, rise: 0.02, early: 0.16, wet: 0.36},
  'Live concert': {time: 2.2, pre: 0.04, tone: 6500, rise: 0.03, early: 0.12, wet: 0.34, side: 0.15},
  Theater: {time: 1, pre: 0.015, tone: 5200, rise: 0.01, early: 0.05, wet: 0.28},
  Surround: {time: 0.25, pre: 0.02, tone: 7000, rise: 0.001, early: 0.03, wet: 0.35, side: 0.6}
};
export const OWN = ['size', 'wall', 'seat', 'centre', 'rear']; // what you can change in a field; 0 is the field as it comes
/* Room size and wall go from half to double, as on the machine: a bigger room answers later and longer, a harder wall longer and brighter */
export function field(name, {size = 0, wall = 0, seat = 0, rear = 0}) {
  const f = FIELDS[name],
    s = 2 ** size,
    w = 2 ** wall;
  return {
    time: Math.min(8, f.time * s * Math.sqrt(w)),
    pre: f.pre * s,
    tone: Math.min(16000, f.tone * w),
    rise: f.rise * s,
    early: f.early * s,
    wet: Math.min(1, f.wet * 2 ** -seat * 10 ** ((rear * 12) / 20)), // further back you hear more of the room
    side: f.side || 0
  };
}
/* The parametric equalizer: three bands that can be moved anywhere from 20 Hz to 20 kHz, each with four slopes */
export const SLOPES = [0.7, 1.4, 2.8, 5.6],
  hertz = v => 20 * 1000 ** v,
  knobOf = f => Math.log(f / 20) / Math.log(1000);
/* The two knobs of the processor turn whatever pair is chosen */
export const PAGES = [
  ['size', 'wall'],
  ['seat', 'bal'],
  ['centre', 'rear'],
  ['g', 'f'],
  ['comp', 'drive'],
  ['bass', 'treb'],
  ['width', 'bal']
];
/* What one of the browser's sound filters does at a frequency, in dB: the same formulas the browser uses, so the graph shows what you hear */
export function filterAt(type, at, dB, Q, f, rate = 48000) {
  if (!dB) return 0;
  const A = 10 ** (dB / 40),
    w = (2 * Math.PI * at) / rate,
    c = Math.cos(w),
    al = type === 'peaking' ? Math.sin(w) / (2 * Q) : (Math.sin(w) / 2) * Math.SQRT2,
    r = 2 * Math.sqrt(A) * al,
    s = type === 'highshelf' ? -1 : 1,
    [b0, b1, b2, a0, a1, a2] =
      type === 'peaking'
        ? [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A]
        : [
            A * (A + 1 - s * (A - 1) * c + r),
            s * 2 * A * (A - 1 - s * (A + 1) * c),
            A * (A + 1 - s * (A - 1) * c - r),
            A + 1 + s * (A - 1) * c + r,
            s * -2 * (A - 1 + s * (A + 1) * c),
            A + 1 + s * (A - 1) * c - r
          ],
    x = Math.cos((2 * Math.PI * f) / rate),
    power = (a, b, d) => a * a + b * b + d * d + 2 * (a * b + b * d) * x + 2 * a * d * (2 * x * x - 1);
  return 10 * Math.log10(power(b0, b1, b2) / power(a0, a1, a2));
}
/* The 31 points of the machine's graph: a third of an octave apart, 20 Hz to 20 kHz */
export const THIRDS = Array.from({length: 31}, (_, i) => 1000 * 2 ** ((i - 17) / 3));
