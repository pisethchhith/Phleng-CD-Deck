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
export function echo(rate, {time, pre, tone, rise, early, elevel = 0, dens = 0, spread = 0}, random = Math.random) {
  const start = Math.round(pre * rate),
    n = start + Math.ceil(time * 1.1 * rate),
    fade = Math.ceil(0.02 * rate);
  const thick = 10 ** (2 * Math.min(0, dens)), // a thin echo has only a few reflections a second
    first = Math.round(7 * 2 ** dens);
  const sides = [0, 1].map(side => {
    const out = new Float32Array(n);
    let low = 0,
      deep = 0,
      a = 1;
    const b = 1 - Math.exp((-2 * Math.PI * 110) / rate); // the deepest notes stay dry, or everything booms
    for (let i = 0; i < n - start; i++) {
      const t = i / rate;
      if (i % 64 === 0) a = 1 - Math.exp((-2 * Math.PI * (700 + Math.max(0, tone - 700) * 10 ** (-t / time))) / rate);
      low += a * ((thick === 1 || random() < thick ? random() * 2 - 1 : 0) * 10 ** ((-3 * t) / time) * (1 - Math.exp(-t / rise)) - low);
      deep += b * (low - deep);
      out[start + i] = (low - deep) * Math.min(1, (n - start - i) / fade);
    }
    if (early)
      for (let k = 0; k < first; k++) {
        const at = start + Math.round(((k + 0.4 + random() * 0.6) / first) * early * rate);
        if (at < n) out[at] += (k % 2 === side ? 1 : -1) * 0.9 * (1 + elevel) * 0.78 ** ((k * 7) / first);
      }
    return out;
  });
  // how wide: from one point in front of you to all around
  const [l, r] = sides,
    wide = !spread
      ? sides
      : [
          l.map((v, i) => (v + r[i]) / 2 + ((v - r[i]) / 2) * (1 + spread)),
          l.map((v, i) => (v + r[i]) / 2 - ((v - r[i]) / 2) * (1 + spread))
        ];
  return wide.map(out => {
    const loud = Math.sqrt(out.reduce((s, v) => s + v * v, 0)); // every room gives back as much sound as goes in, small or large
    return out.map(v => v / loud);
  });
}
/* A room in the sound's way, from `from` to `to`. Two of them take turns, so that one can fade into the next */
export function roomUnit(ac, from, to) {
  const dry = new GainNode(ac),
    send = new GainNode(ac, {gain: 0}),
    rooms = [0, 1].map(() => ({c: new ConvolverNode(ac, {disableNormalization: true}), g: new GainNode(ac, {gain: 0})}));
  from.connect(dry).connect(to);
  from.connect(send);
  for (const r of rooms) send.connect(r.c).connect(r.g).connect(to);
  let key = '',
    timer;
  const slow = (p, v, t = 0.015) => p.setTargetAtTime(v, ac.currentTime, t);
  return {
    rooms,
    send, // only read, to check that there is never a second echo
    set(wet, p) {
      slow(dry.gain, Math.cos((wet * Math.PI) / 2));
      slow(send.gain, 0.75 * Math.sin((wet * Math.PI) / 2)); // as loud as before with the music in most rooms; switched off, the room still dies away by itself
      const now = [p.time, p.pre, p.tone, p.rise, p.early, p.elevel || 0, p.dens || 0, p.spread || 0].map(v => v.toFixed(4)).join();
      if (!wet || now === key) return;
      const first = !key;
      key = now;
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          const b = echo(ac.sampleRate, p),
            buffer = new AudioBuffer({length: b[0].length, numberOfChannels: 2, sampleRate: ac.sampleRate}),
            [old, next] = rooms;
          b.forEach((d, c) => buffer.copyToChannel(d, c));
          next.c.buffer = buffer;
          slow(next.g.gain, 1, 0.04);
          slow(old.g.gain, 0, 0.04);
          rooms.reverse();
        },
        first ? 0 : 120 // a moment after the last turn of a knob
      );
    }
  };
}
