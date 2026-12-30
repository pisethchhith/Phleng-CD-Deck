// The spectrum analyzer's ears: ten filters an octave apart, as in the Kenwood SA-90, and what its lamps mean. No drawing here
export const OCTAVES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  STEPS = 24; // lines in a bar, from -10 dB to nearly +13
const ZERO = -27, // dB below full scale that stands at 0 on the display, about where loud music lies
  LOW = -10,
  PER = 22.7 / STEPS; // dB for each line
/* How many lines are lit for a level; `att`: the attenuator, 0 to 1, as on the machine -6 dB in the middle and nothing at the left */
export const lines = (dB, att = 1) => Math.min(STEPS, Math.max(0, Math.round((dB + 20 * Math.log10(att + 1e-6) - ZERO - LOW) / PER)));
/* The power lamps: watts into the loudspeakers, for an amplifier of 70 watts at full scale */
export const WATTS = [0.03, 1, 5, 20, 70];
export const lampsFor = peak => WATTS.filter(w => 70 * peak * peak >= w * 0.98).length;
/* An even hiss that is equally loud in every octave (Paul Kellet's filter) */
export function pink(n, random = Math.random) {
  const out = new Float32Array(n),
    b = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const w = random() * 2 - 1;
    b[0] = 0.99886 * b[0] + w * 0.0555179;
    b[1] = 0.99332 * b[1] + w * 0.0750759;
    b[2] = 0.969 * b[2] + w * 0.153852;
    b[3] = 0.8665 * b[3] + w * 0.3104856;
    b[4] = 0.55 * b[4] + w * 0.5329522;
    b[5] = -0.7616 * b[5] - w * 0.016898;
    out[i] = (b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362) * 0.11;
    b[6] = w * 0.115926;
  }
  return out;
}
/* taps: the places in the sound's way where it can listen: line, tape and out. The hiss goes in at `into` */
export function spectrumUnit(ac, taps, into) {
  const inp = new GainNode(ac, {channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers'}),
    split = new ChannelSplitterNode(ac, {numberOfOutputs: 2}),
    sides = [0, 1].map(() => new GainNode(ac, {gain: 0.5})),
    mix = new GainNode(ac, {channelCount: 1, channelCountMode: 'explicit'});
  inp.connect(split);
  sides.forEach((g, c) => {
    split.connect(g, c);
    g.connect(mix);
  });
  // Near the end of what digital sound can hold a filter gets narrower. How much of an even hiss each lets through is worked out once, and evened out
  const steps = new Float32Array(600).map((_, i) => 5 * (ac.sampleRate / 10.1) ** (i / 599)),
    ears = OCTAVES.map(frequency => {
      const a = new AnalyserNode(ac, {fftSize: 2048}),
        f = new BiquadFilterNode(ac, {type: 'bandpass', frequency, Q: Math.SQRT2}),
        mag = new Float32Array(600);
      f.getFrequencyResponse(steps, mag, new Float32Array(600));
      mix.connect(f).connect(a);
      return {a, lets: mag.reduce((s, v) => s + v * v, 0)};
    }),
    buf = new Float32Array(2048),
    hiss = new GainNode(ac, {gain: 0});
  hiss.connect(into);
  let from = null,
    noise = null;
  return {
    /* tap: where to listen, or null when the machine is off; mode: L, LR or R */
    set(tap, mode, loud) {
      if (taps[tap] !== from) {
        from?.disconnect(inp);
        from = taps[tap] || null;
        from?.connect(inp);
      }
      inp.gain.value = tap === 'out' ? 5 : 1; // the loudspeakers' input is less sensitive on the machine too: at a usual volume the bars stand as high as for the CD
      sides[0].gain.value = {L: 1, LR: 0.5, R: 0}[mode];
      sides[1].gain.value = {L: 0, LR: 0.5, R: 1}[mode];
      if (loud && !noise) {
        const n = ac.sampleRate * 8,
          buffer = new AudioBuffer({length: n, numberOfChannels: 1, sampleRate: ac.sampleRate});
        buffer.copyToChannel(pink(n), 0);
        noise = new AudioBufferSourceNode(ac, {buffer, loop: true});
        noise.connect(hiss);
        noise.start();
      }
      hiss.gain.setTargetAtTime(loud ? 0.5 : 0, ac.currentTime, 0.02);
      if (!loud && noise) {
        noise.stop(ac.currentTime + 0.2);
        noise = null;
      }
    },
    /* how loud each band is now, in dB */
    hear: () =>
      ears.map(({a, lets}) => {
        a.getFloatTimeDomainData(buf);
        let s = 0;
        for (const v of buf) s += v * v;
        return 10 * Math.log10(((s / buf.length) * ears[5].lets) / lets + 1e-12);
      })
  };
}
