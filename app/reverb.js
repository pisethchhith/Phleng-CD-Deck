// The reverberation machine's sound: its programs, and the echo of a room worked out from its settings. Numbers only
/* Each program is a kind of room. time: seconds until it has died away (by 60 dB); pre: seconds before it answers; tone: how bright (Hz); rise: how slowly it builds up; early: how far apart the first echoes of the walls come */
export const PROGRAMS = {
  Hall: {time: 2.4, pre: 0.028, tone: 5200, rise: 0.05, early: 0.07},
  Room: {time: 0.7, pre: 0.006, tone: 6500, rise: 0.004, early: 0.025},
  Plate: {time: 1.7, pre: 0, tone: 9500, rise: 0.001, early: 0},
  Vocal: {time: 1.3, pre: 0.04, tone: 7000, rise: 0.01, early: 0.035},
  Temple: {time: 4.8, pre: 0.045, tone: 3400, rise: 0.12, early: 0.11}
};
/* The knobs go from 0 to 1; these are what they mean, and back */
export const TURN = {
  revtime: {of: v => 0.2 * 40 ** v, to: s => Math.log(s / 0.2) / Math.log(40), key: 'time'},
  revpre: {of: v => v * 0.12, to: s => s / 0.12, key: 'pre'},
  revtone: {of: v => 1000 * 14 ** v, to: f => Math.log(f / 1000) / Math.log(14), key: 'tone'}
};
/* What a clap would sound like in that room, left and right: the first echoes, then noise dying away, the high notes sooner than the low ones as in real rooms */
export function echo(rate, {time, pre, tone, rise, early}, random = Math.random) {
  const start = Math.round(pre * rate),
    n = start + Math.ceil(time * 1.1 * rate),
    fade = Math.ceil(0.02 * rate);
  return [0, 1].map(side => {
    const out = new Float32Array(n);
    let low = 0,
      deep = 0,
      a = 1;
    const b = 1 - Math.exp((-2 * Math.PI * 110) / rate); // the deepest notes stay dry, or everything booms
    for (let i = 0; i < n - start; i++) {
      const t = i / rate;
      if (i % 64 === 0) a = 1 - Math.exp((-2 * Math.PI * (700 + Math.max(0, tone - 700) * 10 ** (-t / time))) / rate);
      low += a * ((random() * 2 - 1) * 10 ** ((-3 * t) / time) * (1 - Math.exp(-t / rise)) - low);
      deep += b * (low - deep);
      out[start + i] = (low - deep) * Math.min(1, (n - start - i) / fade);
    }
    if (early)
      for (let k = 0; k < 7; k++) {
        const at = start + Math.round(((k + 0.4 + random() * 0.6) / 7) * early * rate);
        if (at < n) out[at] += (k % 2 === side ? 1 : -1) * 0.9 * 0.78 ** k;
      }
    const loud = Math.sqrt(out.reduce((s, v) => s + v * v, 0)); // every room gives back as much sound as goes in, small or large
    return out.map(v => v / loud);
  });
}
