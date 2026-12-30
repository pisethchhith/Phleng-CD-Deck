// The sound: equalizer, amplifier, cones, and the controls for them
import {FREE, fx, PRESETS, program, say, st} from './state.js';
import {BANDS, hz, RANGE, SEVEN} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {$, calm, clamp, store} from './helpers.js';
import {ended} from './player.js';
import {PROGRAMS, roomUnit, TURN} from './reverb.js';
import {field, FIELDS, hertz, lampOf, OWN, PAGES, POLES, RATES, SLOPES} from './soundfield.js';
import {spectrumUnit} from './spectrum.js';
import {live} from './sources.js';
import {src, yt} from './youtube.js';

/* ---------- the signal chain ---------- */
export let ac,
  el,
  N = null,
  an = [],
  anS;
export function amp() {
  if (ac) {
    ac.resume();
    return;
  }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  el = new Audio();
  el.preload = 'auto';
  const G = (o = {}) => new GainNode(ac, o),
    B = o => new BiquadFilterNode(ac, o),
    C = o => new DynamicsCompressorNode(ac, o),
    st2 = {channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers'};
  N = {
    line: G(st2), // the music as it comes in
    pre: G(st2),
    eq: BANDS.map((f, i) => B({type: i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking', frequency: f, Q: 2.4})),
    conv: POLES.map(Q => B({type: 'lowpass', Q, frequency: 24000})),
    peq: [0, 1, 2].map(() => B({type: 'peaking'})),
    sub: [B({type: 'highpass', Q: 0.54}), B({type: 'highpass', Q: 1.31})],
    bass: B({type: 'lowshelf', frequency: 200}),
    treb: B({type: 'highshelf', frequency: 4000}),
    lo: B({type: 'lowshelf', frequency: 90}),
    hi: B({type: 'highshelf', frequency: 9000}),
    amsub: B({type: 'highpass', Q: -3}),
    ambass: B({type: 'lowshelf', frequency: 200}),
    amtreb: B({type: 'highshelf', frequency: 4000}),
    amlo: B({type: 'lowshelf', frequency: 90}),
    amhi: B({type: 'highshelf', frequency: 9000}),
    ambal: new StereoPannerNode(ac),
    LL: G(),
    LR: G(),
    RL: G(),
    RR: G(),
    comp: C({knee: 12, attack: 0.012, release: 0.2}),
    bal: new StereoPannerNode(ac),
    drive: G(),
    lim: C({knee: 0, attack: 0.001, release: 0.09}),
    post: G(),
    clip: new WaveShaperNode(ac),
    out: G(),
    send: G() // the only wire that is moved, to the PC or to the sound window: whatever listens at `out` stays connected
  };
  let n = ac.createMediaElementSource(el);
  for (const x of [N.line, N.pre, ...N.eq, ...N.conv, ...N.peq, ...N.sub, N.bass, N.treb, N.lo, N.hi]) {
    n.connect(x);
    n = x;
  }
  const sp = new ChannelSplitterNode(ac, {numberOfOutputs: 2}),
    mg = new ChannelMergerNode(ac, {numberOfInputs: 2});
  const between = G(st2),
    after = G(st2);
  N.field = roomUnit(ac, n, between); // the processor's sound field
  N.rev = roomUnit(ac, between, after); // the reverberation amplifier
  N.heard = new AnalyserNode(ac, {fftSize: 1024}); // its window glows with what comes out of it
  for (const r of N.rev.rooms) r.g.connect(N.heard);
  after.connect(sp);
  sp.connect(N.LL, 0);
  sp.connect(N.LR, 0);
  sp.connect(N.RL, 1);
  sp.connect(N.RR, 1);
  N.LL.connect(mg, 0, 0);
  N.RL.connect(mg, 0, 0);
  N.LR.connect(mg, 0, 1);
  N.RR.connect(mg, 0, 1);
  n = mg;
  for (const x of [
    N.amsub,
    N.ambass,
    N.amtreb,
    N.amlo,
    N.amhi,
    N.ambal,
    N.comp,
    N.bal,
    N.drive,
    N.lim,
    N.post,
    N.clip,
    N.out,
    N.send,
    ac.destination
  ]) {
    n.connect(x);
    n = x;
  }
  const s2 = new ChannelSplitterNode(ac, {numberOfOutputs: 2});
  N.clip.connect(s2);
  an = [0, 1].map(c => {
    const a = new AnalyserNode(ac, {fftSize: 2048, smoothingTimeConstant: 0});
    s2.connect(a, c);
    return a;
  });
  N.sa = spectrumUnit(ac, {line: N.line, tape: N.clip, out: N.out}, N.line);
  anS = new AnalyserNode(ac, {fftSize: 4096, smoothingTimeConstant: 0});
  N.clip.connect(anS);
  el.addEventListener('ended', () => ended());
  el.addEventListener('error', () => {
    if (el.getAttribute('src')) {
      st.mode = 'stop';
      say('This browser can’t play that file.');
    }
  });
  /* The loudspeakers get what the amplifier sends out, volume and balance included, split at 550 Hz and 3.8 kHz like the real ones */
  const sp3 = new ChannelSplitterNode(ac, {numberOfOutputs: 2});
  N.out.connect(sp3);
  N.ways = [0, 1].map(c =>
    Object.fromEntries(
      [
        [
          'low',
          [
            ['lowpass', 550],
            ['lowpass', 55]
          ]
        ],
        [
          'mid',
          [
            ['highpass', 550],
            ['lowpass', 3800]
          ]
        ],
        ['top', [['highpass', 3800]]]
      ].map(([k, f]) => {
        let n = sp3,
          from = c;
        for (const [type, frequency] of f) {
          const b = B({type, frequency});
          n.connect(b, from);
          n = b;
          from = 0;
        }
        const a = new AnalyserNode(ac, {fftSize: k === 'low' ? 1024 : 256});
        n.connect(a, from);
        return [k, a];
      })
    )
  );
  tone();
}
/* Where each cone stands. A driver in a closed box moves with the wave itself up to its resonance, near 55 Hz, and four times less for every octave above it: the second low-pass does exactly that.
   Bass cones get the five places they passed through in the last 20 ms, from deep to near, so that fast notes blur and slow ones don't. */
const wave = new Float32Array(1024),
  still5 = [0, 0, 0, 0, 0],
  cone = [0, 1].map(() => ({low: still5, mid: 0, top: 0}));
let pushed = 0,
  pace = 30;
export function push(now, dt) {
  // each means drawing the whole scene, and the blur fills the time between: 60 a second where the computer keeps up easily, else 30 as on film
  pace += ((dt < 0.012 ? 14 : 30) - pace) * 0.05;
  if (!N?.ways || calm || now - pushed < pace) return;
  pushed = now;
  N.ways.forEach((w, c) => {
    for (const k in w) {
      w[k].getFloatTimeDomainData(wave);
      if (k !== 'low') {
        cone[c][k] = Math.tanh(wave[0] * 9);
        continue;
      }
      const n = Math.min(1024, (ac.sampleRate * 0.02) | 0),
        l = [];
      for (let i = 1024 - n; i < 1024; i += 8) l.push(wave[i]);
      l.sort((a, b) => a - b);
      cone[c].low = [0.08, 0.29, 0.5, 0.71, 0.92].map(q => Math.tanh(l[(l.length * q) | 0] * 14));
    }
  });
  deck.cones(cone);
}
const speakers = () => fx.amspk || !fx.ampow; // the switch works only on an amplifier that is there
let fxT;
export function tone() {
  clearTimeout(fxT);
  fxT = setTimeout(() => store.set('fx', fx), 300);
  if (yt.ready) {
    yt.p.setVolume(Math.round((live.on ? 1 : st.vol * (fx.mute ? 0.1 : 1) * +speakers()) * 100 * yt.loud));
    st.loc === 'in' && (st.vol > 0 || live.on) ? yt.p.unMute() : yt.p.mute();
  } // with live sound the amplifier sets the volume; no CD in the player, no sound
  if (!ac) return;
  const eq = fx.eqon && fx.eqin && !fx.direct, // every machine has its own power: one that is off lets the music through untouched
    on = fx.dsp && !fx.direct,
    set = (p, v) => p.setTargetAtTime(v, ac.currentTime, 0.015),
    dB = v => 10 ** (v / 20);
  set(N.pre.gain, eq ? dB(fx.pre * 12) : 1);
  N.eq.forEach((b, i) => set(b.gain, eq ? fx.eq[i] : 0));
  N.conv.forEach(b => set(b.frequency, on && fx.fs ? Math.min(ac.sampleRate / 2, RATES[fx.fs] * 0.4535) : ac.sampleRate / 2)); // at half the rate it lets everything through
  N.peq.forEach((b, i) => {
    set(b.gain, on && fx.peq ? fx['g' + i] * 12 : 0);
    set(b.frequency, hertz(fx['f' + i]));
    set(b.Q, SLOPES[fx['q' + i]]);
  });
  N.sub.forEach(b => set(b.frequency, on && fx.sub ? 20 : 0));
  set(N.bass.gain, on ? fx.bass * 10 : 0);
  set(N.treb.gain, on ? fx.treb * 10 : 0);
  const q = on && fx.loud ? 1 - st.vol : 0;
  set(N.lo.gain, q * 9);
  set(N.hi.gain, q * 4);
  const room = field(fx.field, fx),
    inRoom = on && fx.sur;
  N.field.set(inRoom ? room.wet : 0, room);
  const p = {...PROGRAMS[fx.revprog]};
  for (const k in TURN) p[TURN[k].key] = TURN[k].of(fx[k]);
  N.rev.set(fx.revpow && fx.revon && !fx.direct ? fx.revmix : 0, p);
  const m = inRoom ? dB(fx.centre * 12) : 1, // the middle, where the voice is, and the sides
    w = !on ? 1 : fx.mono ? 0 : 1 + fx.width + (inRoom ? room.side : 0),
    am = fx.ampow && !fx.direct, // the stereo amplifier
    [a, b] = [
      [(m + w) / 2, (m - w) / 2],
      [m / 2, m / 2], // mono
      [(m - w) / 2, (m + w) / 2] // left and right changed over
    ][am ? fx.ammode : 0];
  set(N.ambass.gain, am && fx.amtone ? fx.ambass * 10 : 0);
  set(N.amtreb.gain, am && fx.amtone ? fx.amtreb * 10 : 0);
  const soft = am && fx.amloud ? 1 - st.vol : 0;
  set(N.amlo.gain, soft * 9);
  set(N.amhi.gain, soft * 4);
  set(N.amsub.frequency, am && fx.amsub ? 15 : 0);
  set(N.ambal.pan, am ? fx.ambal : 0);
  set(N.LL.gain, a);
  set(N.RR.gain, a);
  set(N.LR.gain, b);
  set(N.RL.gain, b);
  const c = on ? fx.comp : 0;
  N.comp.threshold.value = -32 * c;
  N.comp.ratio.value = 1 + 3 * c;
  set(N.bal.pan, on ? fx.bal : 0);
  set(N.drive.gain, on ? dB(fx.drive * 12) : 1);
  const lim = on && fx.lim;
  N.lim.threshold.value = lim ? -3 : 0;
  N.lim.ratio.value = lim ? 20 : 1;
  set(N.post.gain, lim ? dB(-0.6 * 3 * 0.95) : 1); // cancels the browser's automatic make-up gain
  if (N.clip.lim !== lim) {
    N.clip.lim = lim;
    const k = new Float32Array(4001),
      top = lim ? 0.944 : 1;
    for (let i = 0; i < 4001; i++) k[i] = clamp(i / 2000 - 1, -top, top);
    N.clip.curve = k;
  } // -0.5 dBFS ceiling
  set(N.out.gain, st.vol ** 2 * (fx.mute ? 0.1 : 1) * +speakers());
  N.sa.set(fx.sapow ? (fx.saout ? 'out' : fx.satape ? 'tape' : 'line') : null, fx.sam, fx.sapow && fx.sanoise);
}
export const lit = () => {
  for (const r of document.querySelectorAll('.led')) r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
}; // fills the segmented bars
/* Which of the three lamps is lit: the frequency you chose, or else that of the digital signal coming in. Without a disc there is none */
export function sampling() {
  if (fx.fs) return fx.fs;
  if (st.loc !== 'in') return 0;
  const said = st.disc.kind === 'file' && (st.disc.tracks[st.i]?.q || st.disc.q || '').match(/([\d.]+) kHz/);
  return st.disc.kind === 'yt' ? 48 : said ? lampOf(+said[1]) : 44; // YouTube sends its sound at 48 kHz
}
/* Which side the analyzer shows */
export function pickSide(m) {
  fx.sam = m;
  tell({L: 'The left side', LR: 'Both sides together', R: 'The right side'}[m], 'sa');
  reflect();
}
export function pickRate(v) {
  fx.fs = v in RATES ? +v : 0;
  tell(
    fx.fs
      ? {
          32: 'Sampling 32 kHz: as satellite radio, the highest notes are gone',
          44: 'Sampling 44.1 kHz, as a CD',
          48: 'Sampling 48 kHz, as a DAT recorder'
        }[v]
      : 'Sampling as the disc has it'
  );
  st.spMsg = 'Sampling = ' + (fx.fs ? (RATES[v] / 1000).toFixed(1) + 'kHz' : 'as disc');
  ytNote();
  reflect();
}
export function reflect() {
  // one place that puts settings on both the 3D faces and the panel
  const S = deck.S,
    turn = (k, z) => deck.K[k]?.forEach(o => (o.rotation.z = z));
  fx.eq.forEach((v, i) => {
    S.eq[i] = v;
  });
  for (const k of TOG) {
    S.led[k] = fx[k] && (fx.dsp || !PROC.includes(k)) && (fx.revpow || k !== 'revon');
    $('t-' + k)?.setAttribute('aria-pressed', fx[k]);
  }
  Object.assign(S.led, {
    power: st.power,
    input: !!st.disc,
    standby: !fx.dsp,
    dyn: fx.dsp && fx.comp > 0,
    main: fx.dsp && st.page < 3,
    second: fx.dsp && st.page > 3
  });
  for (const k of ['satape', 'saout', 'sanoise']) S.led[k] = S.held[k] = fx.sapow && fx[k];
  S.held.sapow = fx.sapow;
  for (const k of ['ampow', 'amtone', 'amloud', 'amsub', 'mute']) S.held[k] = fx[k];
  turn('amspk', fx.amspk ? 0 : 0.8);
  turn('ammode', [0.65, 0, -0.65][fx.ammode]);
  for (const v of [0, -0.5, -1]) S.led['pre:' + v] = fx.eqon && fx.pre === v;
  for (const p in PRESETS) S.led['eqp:' + p] = fx.eqon && fx.preset === p;
  S.led.eqin = fx.eqon && fx.eqin;
  S.led.eqmem = st.eqarm;
  fx.eqmem.forEach((m, i) => (S.led['eqm:' + i] = fx.eqon && !!m && m.join() === fx.eq.join()));
  for (const p in PROGRAMS) S.led['rvk:' + p] = fx.revpow && fx.revon && fx.revprog === p;
  for (const m of ['L', 'LR', 'R']) {
    S.led['sam:' + m] = S.held['sam:' + m] = fx.sapow && fx.sam === m;
    $('m-' + m).setAttribute('aria-pressed', fx.sam === m);
  }
  for (const k in RATES) S.led['k' + k] = fx.dsp && sampling() === +k;
  $('fs').value = fx.fs;
  for (let i = 0; i < 4; i++) S.led['row' + i] = fx.dsp && st.page === i;
  for (const f in FIELDS) S.led['field:' + f] = fx.dsp && fx.sur && fx.field === f;
  $('revprog').value = fx.revprog;
  $('field').value = fx.sur ? fx.field : 'Off';
  deck.dim(fx.dim);
  const angle = k => (upward(k) ? 2.35 - fx[k] * 4.7 : -fx[k] * 2.35);
  for (const k of ALL) {
    const r = $('k-' + k);
    if (r) {
      r.value = fx[k];
      $('o-' + k).textContent = show(k);
    }
    turn(k, angle(k));
  }
  pair().forEach((k, i) => turn(i ? 'pb' : 'pa', angle(k)));
  turn('vol', 2.35 - st.vol * 4.7);
  $('vol').value = st.vol;
  $('vout').textContent = Math.round(st.vol * 100);
  $('preset').value = fx.preset in PRESETS ? fx.preset : 'Custom';
  lit();
  tone();
}
export const PROC = ['peq', 'sur', 'direct', 'mono', 'sub', 'loud', 'lim'], // switches on the processor
  AMP = ['ampow', 'amspk', 'amtone', 'amloud', 'amsub'], // on the stereo amplifier
  TOG = ['eqon', 'dsp', ...PROC, 'mute', 'revpow', 'revon', 'sapow', 'satape', 'saout', 'sanoise', 'eqin', 'eqview', ...AMP],
  REV = ['revtime', 'revmix', 'revpre', 'revtone'],
  TONE = ['bass', 'treb', 'bal', 'width', 'comp', 'drive'],
  BANDS3 = [0, 1, 2].flatMap(i => ['g' + i, 'f' + i]),
  ALL = ['pre', ...TONE, ...OWN, ...BANDS3, ...REV, 'saatt', 'ambass', 'amtreb', 'ambal'],
  upward = k => /^(vol|comp|drive|f\d|rev.*|saatt)$/.test(k), // these go up from nothing; the others stand in the middle
  pair = () => PAGES[st.page].map(k => (k === 'g' || k === 'f' ? k + st.band : k)),
  NAMES = {
    pre: 'Input level',
    bass: 'Bass',
    treb: 'Treble',
    bal: 'Balance',
    width: 'Stereo width',
    comp: 'Compressor',
    drive: 'Drive',
    eqon: 'Equalizer power',
    dsp: 'Processor power',
    peq: 'Parametric EQ',
    sur: 'Sound field',
    size: 'Room size',
    wall: 'Wall',
    seat: 'Seat',
    centre: 'Center level',
    rear: 'Rear level',
    g0: 'Low band',
    f0: 'Low band at',
    g1: 'Mid band',
    f1: 'Mid band at',
    g2: 'High band',
    f2: 'High band at',
    direct: 'Source direct',
    mono: 'Mono',
    sub: 'Subsonic filter',
    loud: 'Loudness',
    lim: 'Limiter',
    mute: 'Muting',
    revpow: 'Reverb power',
    revon: 'Reverberation',
    revtime: 'Reverb time',
    revpre: 'Delay',
    revtone: 'Tone',
    revmix: 'Depth',
    sapow: 'Analyzer power',
    satape: 'Listen after the machines',
    saout: 'Show what the speakers get',
    sanoise: 'Pink noise',
    saatt: 'Attenuator',
    eqin: 'Equalizer curve',
    eqview: 'Window shows the music',
    ampow: 'Amplifier power',
    amspk: 'Loudspeakers',
    amtone: 'Tone',
    amloud: 'Loudness',
    amsub: 'Subsonic filter',
    ambass: 'Bass',
    amtreb: 'Treble',
    ambal: 'Balance'
  };
export function show(k) {
  if (k === 'revtime') return `${TURN[k].of(fx[k]).toFixed(1)} s`;
  if (k === 'saatt') return fx[k] ? `${(20 * Math.log10(fx[k])).toFixed(1)} dB`.replace('-0.0', '0.0') : '-∞ dB';
  if (k === 'revpre') return `${Math.round(TURN[k].of(fx[k]) * 1000)} ms`;
  if (k === 'revtone') return `${(TURN[k].of(fx[k]) / 1000).toFixed(1)} kHz`;
  if (k === 'size' || k === 'wall') return (2 ** fx[k]).toFixed(1);
  if (k === 'seat') return Math.abs(fx[k]) < 0.02 ? 'Middle' : `${fx[k] < 0 ? 'Rear' : 'Front'} ${Math.round(Math.abs(fx[k]) * 50)}`;
  if (/^f\d$/.test(k)) return hertz(fx[k]) < 1000 ? `${Math.round(hertz(fx[k]))} Hz` : `${(hertz(fx[k]) / 1000).toFixed(1)} kHz`;
  const v = fx[k],
    s = x => (x > 0 ? '+' : '') + x;
  return /bal$/.test(k)
    ? Math.abs(v) < 0.02
      ? 'Centre'
      : `${v < 0 ? 'L' : 'R'} ${Math.round(Math.abs(v) * 100)}`
    : k === 'width'
      ? `${Math.round((1 + v) * 100)}%`
      : k === 'comp' || k === 'revmix'
        ? `${Math.round(v * 100)}%`
        : `${s(+(v * DB[k]).toFixed(2))} dB`;
}
const sign = (v, d = 2) => (v > 0 ? '+' : '') + +v.toFixed(d);
const tell = (t, on = 'sp', ms = 2200) => {
  say(t, ms);
  st.msg = '';
  st[on + 'Msg'] = t;
  st[on + 'T'] = performance.now() + ms;
}; // a setting is announced on the machine it belongs to, so the CD player keeps showing the song
const ytNote = () => {
  if (src() === yt && !live.on) {
    $('say').textContent += '. YouTube is playing on its own, so only your own files change.';
    st.msgT = performance.now() + 4000;
  }
};
/* Steps: how far one notch moves a control. The dB step drives the equalizer, tone, input and drive; the other one volume and the percentages. */
export const STEP = {db: clamp(+store.get('stepdb', 0.5) || 0.5, 0.1, 6), pc: clamp(+store.get('steppc', 2) || 2, 1, 20)},
  DB = {bass: 10, treb: 10, ambass: 10, amtreb: 10, pre: 12, drive: 12, centre: 12, rear: 12, g0: 12, g1: 12, g2: 12},
  raw = {};
const val = k => (k === 'vol' ? st.vol : k.startsWith('eqw') ? fx.eq[SEVEN[k[3]]] : k.startsWith('eq') ? fx.eq[+k.slice(2)] : fx[k]);
/* One of the seven rockers takes the bands beside it along, less and less towards the next rocker */
export const hat = (j, i) => {
  const [from, mid, to] = [SEVEN[j - 1] ?? -1e9, SEVEN[j], SEVEN[j + 1] ?? 1e9];
  return Math.max(0, i < mid ? 1 - (mid - i) / (mid - from) : 1 - (i - mid) / (to - mid));
};
export function put(k, v) {
  // snaps to the step, stores and announces
  const eq = k.startsWith('eq'),
    s = eq ? STEP.db : /^g\d$/.test(k) ? 0.1 / 12 : /^f\d$/.test(k) ? 1 / 90 : k in DB ? STEP.db / DB[k] : STEP.pc / 100, // the parametric bands move in tenths of a dB and 91 places, as on the machine
    lo = eq ? -RANGE : upward(k) ? 0 : -1,
    hi = eq ? RANGE : 1;
  v = +clamp(Math.round(v / s) * s, lo, hi).toFixed(5) || 0;
  if (k === 'vol') {
    st.vol = v;
    store.set('vol', v);
    tell(`Volume  ${Math.round(v * 100)}`);
  } else if (eq) {
    const wide = k.startsWith('eqw'),
      i = wide ? SEVEN[k[3]] : +k.slice(2),
      by = v - fx.eq[i];
    if (wide) fx.eq = fx.eq.map((x, n) => clamp(+(x + by * hat(+k[3], n)).toFixed(2), -RANGE, RANGE));
    fx.eq[i] = v;
    fx.preset = 'Custom';
    tell(`${hz(BANDS[i])} Hz  ${sign(v)} dB`.replace('k Hz', ' kHz'), 'eq');
    ytNote();
  } else {
    fx[k] = v;
    if (OWN.includes(k)) {
      fx.usr = true; // changed by you: kept as your own version of this field
      fx.user = {...fx.user, [fx.field]: Object.fromEntries(OWN.map(o => [o, fx[o]]))};
    }
    if (k === 'saatt') return (tell(`${NAMES[k]}  ${show(k)}`, 'sa'), reflect(), s);
    if (k.startsWith('am')) tell(`${NAMES[k]}  ${show(k)}`, 'am');
    else if (k.startsWith('rev')) tell(`${NAMES[k]}  ${show(k)}`, 'rv');
    else if (k === 'pre') tell(`${NAMES[k]}  ${show(k)}`, 'eq');
    else {
      if (/^[gf]\d$/.test(k)) Object.assign(fx, {peq: true, direct: false}); // turning the parametric equalizer is asking to hear it
      turnTo(k);
      page(`${NAMES[k]}  ${show(k)}`);
    }
    ytNote();
  }
  reflect();
  return s;
}
/* The display and the two knobs go along with what is being changed, also from the side panel */
function turnTo(k) {
  const [, p, b] = k.match(/^([gf])(\d)$/) || [0, k];
  if (b) st.band = +b;
  if (!PAGES[st.page].includes(p)) st.page = PAGES.findIndex(l => l.includes(p));
}
const page = t => {
  tell(t, 'sp', 5000);
  st.spMsg = null; // the display writes the pair in the machine's own words
};
export function knob(k, d, notch) {
  if (k === 'pa' || k === 'pb') {
    if (!fx.dsp) return say(OFF);
    k = pair()[k === 'pa' ? 0 : 1];
  }
  const v = val(k);
  if (d === null) {
    delete raw[k];
    if (k !== 'vol') put(k, k === 'revmix' ? 0.3 : k === 'saatt' ? 1 : (program(fx.revprog)[k] ?? FREE[k] ?? 0));
    return;
  }
  const eq = k.startsWith('eq'),
    s = eq ? STEP.db : k in DB ? STEP.db / DB[k] : STEP.pc / 100;
  if (notch) {
    delete raw[k];
    put(k, (d > 0 ? Math.floor(v / s + 1e-4) + d : Math.ceil(v / s - 1e-4) + d) * s);
    return;
  }
  const from = Math.abs((raw[k] ?? 1e9) - v) <= s ? raw[k] : v;
  raw[k] = from + d * (eq ? 50 : upward(k) ? 1 : 2);
  put(k, raw[k]); // keeps small drags adding up between steps
}
export function bind(k, r) {
  r.oninput = () => put(k, +r.value);
  r.ondblclick = () => knob(k, null);
  r.onkeydown = e => {
    const d = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[e.key];
    if (d) {
      e.preventDefault();
      knob(k, d, true);
    }
  };
}
export const OFF = 'The sound processor is off, so the music passes it by. Press its Power to use it';
export function toggle(k) {
  fx[k] = !fx[k];
  if (k.startsWith('sa')) {
    tell(
      {
        satape: ['Input LINE: the CD itself', 'Input TAPE: after all your machines'],
        saout: ['Display SOURCE', 'Display SP OUT: what goes to the loudspeakers'],
        sanoise: ['Pink noise off', 'Pink noise: every band equally loud. Turn the equalizer and watch']
      }[k]?.[+fx[k]] || `${NAMES[k]} ${fx[k] ? 'on' : 'off'}`,
      'sa',
      5000
    );
    return reflect();
  }
  tell(
    k === 'eqview' ? `Window: ${fx[k] ? 'the music' : 'your curve'}` : `${NAMES[k]} ${fx[k] ? 'on' : 'off'}`,
    k.startsWith('eq') ? 'eq' : k.startsWith('am') ? 'am' : 'sp'
  );
  if (k !== 'mute') ytNote();
  reflect();
}
/* The other keys of the seven-band equalizer */
export function curve7(a) {
  const [k, v] = a.split(':');
  if (k === 'pre') return put('pre', +v);
  if (k === 'eqp') return preset(v);
  if (k === 'eqrev') {
    fx.eq = fx.eq.map(x => -x || 0);
    fx.preset = 'Custom';
    tell('The curve upside down', 'eq');
  } else if (k === 'eqmem') {
    st.eqarm = !st.eqarm;
    tell(st.eqarm ? 'Now press 1, 2 or 3 to keep this curve' : 'Not kept', 'eq', 5000);
  } else if (st.eqarm) {
    st.eqarm = false;
    fx.eqmem = fx.eqmem.map((m, i) => (i === +v ? [...fx.eq] : m));
    tell(`Your curve is kept in memory ${+v + 1}`, 'eq');
  } else if (fx.eqmem[v]) {
    fx.eq = [...fx.eqmem[v]];
    fx.preset = 'Custom';
    tell(`Memory ${+v + 1}`, 'eq');
  } else tell(`Memory ${+v + 1} is empty. Press MEMORY first, then ${+v + 1}`, 'eq', 5000);
  ytNote();
  reflect();
}
/* A key of the coloured reverberation machine: this room, or off when it is lit */
export const roomKey = p => (fx.revpow && fx.revon && fx.revprog === p ? toggle('revon') : pickRoom(p));
export const MODES = ['Stereo', 'Mono', 'Left and right changed over'];
export function nextMode() {
  fx.ammode = (fx.ammode + 1) % 3;
  tell(`Mode: ${MODES[fx.ammode]}`, 'am');
  ytNote();
  reflect();
}
export function pickRoom(p) {
  Object.assign(fx, {revpow: true, revon: true, revprog: p}, program(p));
  tell(`Reverberation: ${p}, ${show('revtime')}`, 'rv');
  ytNote();
  reflect();
}
/* One of the ten fields, as it comes; `own` brings back your version of it */
export function pickField(name, own = false) {
  Object.assign(fx, {sur: true, field: name, usr: own}, Object.fromEntries(OWN.map(k => [k, own ? (fx.user[name]?.[k] ?? 0) : 0])));
  tell(name + (own ? ', your version' : ''));
  ytNote();
  reflect();
}
/* The processor's other buttons */
let strong = 0.4; // how much the dynamics button brings back
export function processor(a) {
  if (!fx.dsp) return say(OFF);
  const names = Object.keys(FIELDS),
    i = names.indexOf(fx.field);
  if (a.startsWith('field:')) return a.slice(6) === fx.field && fx.sur ? toggle('sur') : pickField(a.slice(6));
  if (a === 'fieldup' || a === 'fielddown') return pickField(names[(i + (a === 'fieldup' ? 1 : 9)) % 10]);
  if (a === 'fs') return pickRate({0: 32, 32: 44, 44: 48, 48: 0}[fx.fs]);
  if (a === 'user') return pickField(fx.field, !fx.usr);
  if (a === 'spflat') {
    Object.assign(fx, {g0: 0, g1: 0, g2: 0, bass: 0, treb: 0, loud: false}); // every tone control of this machine, also the ones the graph does not show
    tell('Flat');
    return reflect();
  }
  if (a === 'dyn') {
    if (fx.comp) strong = fx.comp;
    return put('comp', fx.comp ? 0 : strong);
  }
  if (a === 'main') st.page = st.page < 3 ? (st.page + 1) % 3 : 0;
  if (a === 'second') st.page = st.page > 3 && st.page < 6 ? st.page + 1 : 4;
  if (a === 'band') {
    if (st.page === 3) st.band = (st.band + 1) % 3;
    st.page = 3;
  }
  if (a === 'slope') {
    st.page = 3;
    fx['q' + st.band] = (fx['q' + st.band] + 1) % 4;
  }
  if (a === 'dim') fx.dim = !fx.dim;
  else {
    const said = pair().map(k => `${NAMES[k].replace(' at', '')} ${show(k)}`);
    if (st.page === 3) said.push(`Q ${SLOPES[fx['q' + st.band]]}`);
    page(said.join('  '));
  }
  reflect();
}
export function preset(n) {
  if (!(n in PRESETS)) return;
  fx.preset = n;
  fx.eq = [...PRESETS[n]];
  fx.eqon = true;
  tell(`Preset: ${n}`, 'eq');
  ytNote();
  reflect();
}
