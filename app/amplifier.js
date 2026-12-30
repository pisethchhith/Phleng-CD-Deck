// The sound: equalizer, amplifier, cones, and the controls for them
import {fx, PRESETS, say, st} from './state.js';
import {BANDS, hz, RANGE} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {$, calm, clamp, store} from './helpers.js';
import {ended} from './player.js';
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
    pre: G(st2),
    eq: BANDS.map((f, i) => B({type: i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking', frequency: f, Q: 2.4})),
    sub: [B({type: 'highpass', Q: 0.54}), B({type: 'highpass', Q: 1.31})],
    bass: B({type: 'lowshelf', frequency: 200}),
    treb: B({type: 'highshelf', frequency: 4000}),
    lo: B({type: 'lowshelf', frequency: 90}),
    hi: B({type: 'highshelf', frequency: 9000}),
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
    out: G()
  };
  let n = ac.createMediaElementSource(el);
  for (const x of [N.pre, ...N.eq, ...N.sub, N.bass, N.treb, N.lo, N.hi]) {
    n.connect(x);
    n = x;
  }
  const sp = new ChannelSplitterNode(ac, {numberOfOutputs: 2}),
    mg = new ChannelMergerNode(ac, {numberOfInputs: 2});
  n.connect(sp);
  sp.connect(N.LL, 0);
  sp.connect(N.LR, 0);
  sp.connect(N.RL, 1);
  sp.connect(N.RR, 1);
  N.LL.connect(mg, 0, 0);
  N.RL.connect(mg, 0, 0);
  N.LR.connect(mg, 0, 1);
  N.RR.connect(mg, 0, 1);
  n = mg;
  for (const x of [N.comp, N.bal, N.drive, N.lim, N.post, N.clip, N.out, ac.destination]) {
    n.connect(x);
    n = x;
  }
  const s2 = new ChannelSplitterNode(ac, {numberOfOutputs: 2});
  N.clip.connect(s2);
  an = [0, 1].map(c => {
    const a = new AnalyserNode(ac, {fftSize: 2048});
    s2.connect(a, c);
    return a;
  });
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
  const sp3 = (N.speakers = new ChannelSplitterNode(ac, {numberOfOutputs: 2}));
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
let pushed = 0;
export function push(now) {
  // some 30 pictures a second, as on film: every one means drawing the whole scene, and the blur fills the time between
  if (!N?.ways || calm || now - pushed < 30) return;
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
let fxT;
export function tone() {
  clearTimeout(fxT);
  fxT = setTimeout(() => store.set('fx', fx), 300);
  if (yt.ready) {
    yt.p.setVolume(live.on ? 100 : Math.round(st.vol * 100 * (fx.mute ? 0.1 : 1)));
    st.loc === 'in' && (st.vol > 0 || live.on) ? yt.p.unMute() : yt.p.mute();
  } // with live sound the amplifier sets the volume; no CD in the player, no sound
  if (!ac) return;
  const on = !fx.direct,
    set = (p, v) => p.setTargetAtTime(v, ac.currentTime, 0.015),
    dB = v => 10 ** (v / 20);
  set(N.pre.gain, on ? dB(fx.pre * 12) : 1);
  N.eq.forEach((b, i) => set(b.gain, on && fx.eqon ? fx.eq[i] : 0));
  N.sub.forEach(b => set(b.frequency, on && fx.sub ? 20 : 0));
  set(N.bass.gain, on ? fx.bass * 10 : 0);
  set(N.treb.gain, on ? fx.treb * 10 : 0);
  const q = on && fx.loud ? 1 - st.vol : 0;
  set(N.lo.gain, q * 9);
  set(N.hi.gain, q * 4);
  const w = !on ? 1 : fx.mono ? 0 : 1 + fx.width,
    a = (1 + w) / 2,
    b = (1 - w) / 2;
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
  set(N.out.gain, st.vol ** 2 * (fx.mute ? 0.1 : 1));
}
export const lit = () => {
  for (const r of document.querySelectorAll('.led')) r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
}; // fills the segmented bars
export function reflect() {
  // one place that puts settings on both the 3D faces and the panel
  const S = deck.S;
  fx.eq.forEach((v, i) => {
    S.eq[i] = v;
  });
  for (const k of TOG) {
    S.led[k] = fx[k];
    $('t-' + k)?.setAttribute('aria-pressed', fx[k]);
  }
  S.led.power = st.power;
  S.led.input = !!st.disc;
  for (const k of ['pre', 'bass', 'treb', 'bal', 'width', 'comp', 'drive']) {
    const r = $('k-' + k);
    if (r) {
      r.value = fx[k];
      $('o-' + k).textContent = show(k);
    }
    const u = k === 'comp' || k === 'drive';
    deck.K[k].rotation.z = u ? 2.35 - fx[k] * 4.7 : -fx[k] * 2.35;
  }
  deck.K.vol.rotation.z = 2.35 - st.vol * 4.7;
  $('vol').value = st.vol;
  $('vout').textContent = Math.round(st.vol * 100);
  $('preset').value = fx.preset in PRESETS ? fx.preset : 'Custom';
  lit();
  tone();
}
export const TOG = ['eqon', 'direct', 'mono', 'sub', 'loud', 'lim', 'mute'],
  NAMES = {
    pre: 'Input level',
    bass: 'Bass',
    treb: 'Treble',
    bal: 'Balance',
    width: 'Stereo width',
    comp: 'Compressor',
    drive: 'Drive',
    eqon: 'Equalizer',
    direct: 'Source direct',
    mono: 'Mono',
    sub: 'Subsonic filter',
    loud: 'Loudness',
    lim: 'Limiter',
    mute: 'Muting'
  };
function show(k) {
  const v = fx[k],
    s = x => (x > 0 ? '+' : '') + x;
  return k === 'bal'
    ? Math.abs(v) < 0.02
      ? 'Centre'
      : `${v < 0 ? 'L' : 'R'} ${Math.round(Math.abs(v) * 100)}`
    : k === 'width'
      ? `${Math.round((1 + v) * 100)}%`
      : k === 'comp'
        ? `${Math.round(v * 100)}%`
        : `${s(+(v * DB[k]).toFixed(2))} dB`;
}
const sign = (v, d = 2) => (v > 0 ? '+' : '') + +v.toFixed(d);
const eqSay = (t, ms = 2200) => {
  say(t, ms);
  st.msg = '';
  st.eqMsg = t;
  st.eqT = performance.now() + ms;
}; // sound settings are announced on the equalizer, so the CD player keeps showing the song
const ytNote = () => {
  if (src() === yt && !live.on) {
    $('say').textContent = `${st.eqMsg}. YouTube is playing on its own, so only your own files change.`;
    st.msgT = performance.now() + 4000;
  }
};
/* Steps: how far one notch moves a control. The dB step drives the equalizer, tone, input and drive; the other one volume and the percentages. */
export const STEP = {db: clamp(+store.get('stepdb', 0.5) || 0.5, 0.1, 6), pc: clamp(+store.get('steppc', 2) || 2, 1, 20)},
  DB = {bass: 10, treb: 10, pre: 12, drive: 12},
  raw = {};
const val = k => (k === 'vol' ? st.vol : k.startsWith('eq') ? fx.eq[+k.slice(2)] : fx[k]);
export function put(k, v) {
  // snaps to the step, stores and announces
  const eq = k.startsWith('eq'),
    s = eq ? STEP.db : k in DB ? STEP.db / DB[k] : STEP.pc / 100,
    lo = eq ? -RANGE : k === 'vol' || k === 'comp' || k === 'drive' ? 0 : -1,
    hi = eq ? RANGE : 1;
  v = +clamp(Math.round(v / s) * s, lo, hi).toFixed(5) || 0;
  if (k === 'vol') {
    st.vol = v;
    store.set('vol', v);
    eqSay(`Volume  ${Math.round(v * 100)}`);
  } else if (eq) {
    const i = +k.slice(2);
    fx.eq[i] = v;
    fx.preset = 'Custom';
    eqSay(`${hz(BANDS[i])} Hz  ${sign(v)} dB`.replace('k Hz', ' kHz'));
    ytNote();
  } else {
    fx[k] = v;
    eqSay(`${NAMES[k]}  ${show(k)}`);
    ytNote();
  }
  reflect();
  return s;
}
export function knob(k, d, notch) {
  const v = val(k);
  if (d === null) {
    delete raw[k];
    if (k !== 'vol') put(k, 0);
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
  raw[k] = from + d * (eq ? 50 : k === 'vol' || k === 'comp' || k === 'drive' ? 1 : 2);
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
export function toggle(k) {
  fx[k] = !fx[k];
  eqSay(`${NAMES[k]} ${fx[k] ? 'on' : 'off'}`);
  if (k !== 'mute') ytNote();
  reflect();
}
export function preset(n) {
  if (!(n in PRESETS)) return;
  fx.preset = n;
  fx.eq = [...PRESETS[n]];
  fx.eqon = true;
  eqSay(`Preset: ${n}`);
  ytNote();
  reflect();
}
