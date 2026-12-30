// The display of the sound processor, and the glowing window of the reverberation amplifier
import './displays.js';
import {BANDS} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {N, pair, show} from './amplifier.js';
import {fit, font} from './displays.js';
import {$, clamp} from './helpers.js';
import {fileSrc, live} from './sources.js';
import {FIELDS, hertz, SLOPES} from './soundfield.js';
import {fx, st} from './state.js';
import {src, yt} from './youtube.js';

const WHITE = '#f4f1ea',
  AMBER = '#ffc861',
  FAINT = '#8a6a3c',
  names = Object.keys(FIELDS);
/* What all tone controls together do at one frequency, in dB: the equalizer's sliders, the three movable bands, bass and treble */
export function curve(f) {
  const x = Math.log2(f);
  let v = 0;
  if (fx.eqon && !fx.direct) {
    let i = 0;
    while (i < BANDS.length - 2 && BANDS[i + 1] < f) i++;
    const p = clamp((x - Math.log2(BANDS[i])) / Math.log2(BANDS[i + 1] / BANDS[i]), 0, 1);
    v += fx.eq[i] + (fx.eq[i + 1] - fx.eq[i]) * p;
  }
  if (fx.dsp && !fx.direct) {
    if (fx.peq)
      for (let b = 0; b < 3; b++) {
        const o = f / hertz(fx['f' + b]) - hertz(fx['f' + b]) / f;
        v += (fx['g' + b] * 12) / (1 + (SLOPES[fx['q' + b]] * o) ** 2);
      }
    v += (fx.bass * 10) / (1 + (f / 200) ** 2) + (fx.treb * 10) / (1 + (4000 / f) ** 2);
  }
  return v;
}
const source = () => (st.loc !== 'in' ? 'NO CD' : src() === yt ? 'YOUTUBE' : 'CD');
export const processorKey = now =>
  [
    fx.dsp,
    fx.direct,
    fx.sur,
    fx.field,
    fx.usr,
    fx.eqon,
    fx.eq,
    fx.peq,
    fx.bass,
    fx.treb,
    st.page,
    st.band,
    pair().map(k => fx[k]),
    source(),
    now < st.spT && st.spMsg,
    ...[0, 1, 2].flatMap(i => [fx['g' + i], fx['f' + i], fx['q' + i]])
  ].join();
export function drawProcessor() {
  const {g, t} = deck.disp,
    on = fx.dsp;
  t.needsUpdate = true;
  g.fillStyle = '#050506';
  g.fillRect(0, 0, 2004, 864);
  g.textBaseline = 'alphabetic';
  // printed on the glass, so always there
  const X = f => 180 + ((Math.log(f) - Math.log(20)) / Math.log(1000)) * 1190,
    Y = v => 520 - (clamp(v, -13, 13) / 12) * 150;
  g.fillStyle = '#b9b5ad';
  g.textAlign = 'center';
  font(g, 56);
  for (const [f, l] of [
    [20, '20'],
    [60, '60'],
    [200, '200'],
    [600, '600'],
    [2000, '2k'],
    [6000, '6k'],
    [20000, '20k']
  ])
    g.fillText(l, X(f), 822);
  g.fillText('SURROUND MODE', 1700, 822);
  g.fillStyle = on ? '#2a1518' : '#120b0d';
  g.fillRect(24, 24, 1956, 724);
  if (on) {
    const msg = performance.now() < st.spT && st.spMsg,
      tag = (s, x, y, w) => {
        g.fillStyle = AMBER;
        g.fillRect(x, y - 8, w, 58);
        g.fillStyle = '#241205';
        g.textAlign = 'center';
        font(g, 50);
        g.fillText(s, x + w / 2, y + 39);
      };
    g.textAlign = 'left';
    if (msg) {
      tag('PARAMETER', 180, 48, 280);
      g.fillStyle = WHITE;
      g.textAlign = 'left';
      fit(g, msg.toUpperCase(), 180, 262, 1760, 158);
    } else {
      tag('SOURCE', 180, 48, 200);
      tag('SOUND', 780, 48, 170);
      g.fillStyle = WHITE;
      g.textAlign = 'left';
      fit(g, source(), 180, 262, 560, 158);
      fit(g, fx.direct ? 'DIRECT' : fx.sur ? fx.field.toUpperCase() : 'STEREO', 780, 262, 870, 158);
      if (fx.sur && !fx.direct) {
        g.textAlign = 'right';
        font(g, 52);
        g.fillText(fx.usr ? 'USER' : 'PRESET', 1950, 90);
        font(g, 158);
        g.fillText(names.indexOf(fx.field) + 1, 1950, 262);
      }
    }
    // the curve, in dashes like the machine's dot display, between two scales
    g.fillStyle = WHITE;
    for (const x of [166, 1384]) {
      g.fillRect(x, 366, 6, 308);
      for (let v = -12; v <= 12; v += 6) g.fillRect(x - (x < 200 ? 16 : -6), Y(v) - 3, 16, 6);
    }
    g.textAlign = 'right';
    font(g, 50);
    for (const v of [12, 0, -12]) g.fillText(v > 0 ? '+' + v : v, 142, Y(v) + 18);
    for (let i = 0; i < 46; i++) {
      const f = 20 * 1000 ** ((i + 0.5) / 46);
      g.fillRect(X(f) - 9, Math.round(Y(curve(f)) / 8) * 8 - 4, 18, 9);
    }
    if (st.page === 3 && fx.peq) {
      // the band the knobs are turning
      g.fillStyle = AMBER;
      const f = hertz(fx['f' + st.band]);
      g.fillRect(X(f) - 5, 690, 10, 26);
    }
    names.forEach((n, i) => {
      const x = i < 5 ? 1440 : 1716,
        y = 392 + (i % 5) * 70,
        here = fx.sur && !fx.direct && n === fx.field;
      g.textAlign = 'left';
      g.fillStyle = here ? WHITE : fx.sur ? AMBER : FAINT;
      font(g, 52);
      font(g, 52 * Math.min(1, 236 / g.measureText(n.toUpperCase()).width)); // Live concert is printed smaller, as on the machine
      g.fillText(n.toUpperCase(), x, y);
      if (here) {
        g.strokeStyle = WHITE;
        g.lineWidth = 5;
        g.strokeRect(x - 12, y - 48, 258, 60);
      }
    });
  }
  if (!$('app').classList.contains('closed')) $('spview').getContext('2d').drawImage(g.canvas, 0, 0);
}

/* How far the rings reach, 0 to 20: with the sound of the reverberation itself where it can be measured, else with its depth */
const wave = new Float32Array(1024);
let glow = 0;
export function rings() {
  const on = fx.revpow && fx.revon && !fx.direct,
    heard = N?.heard && st.mode === 'play' && (src() === fileSrc || live.on);
  let to = on ? 0.25 + fx.revmix * 0.5 : 0;
  if (on && heard) {
    N.heard.getFloatTimeDomainData(wave);
    to = clamp(1 + Math.log10(wave.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-4) + 1e-4) / 2.2, 0.12, 1) * (0.45 + fx.revmix * 0.55);
  }
  glow += (to - glow) * (to > glow ? 0.5 : 0.12); // lights up at once, fades like a lamp
  return [fx.revpow, on, Math.round(glow * 20), Math.round(fx.revtime * 20)].join();
}
export function drawRings() {
  const {g, t} = deck.rev,
    on = fx.revpow && fx.revon && !fx.direct;
  t.needsUpdate = true;
  g.fillStyle = '#04070b';
  g.fillRect(0, 0, 1170, 420);
  if (fx.revpow) {
    const back = g.createLinearGradient(0, 0, 0, 420);
    back.addColorStop(0, '#0b3a66');
    back.addColorStop(0.55, '#1c78bd');
    back.addColorStop(1, '#2f9be6');
    g.fillStyle = back;
    g.fillRect(0, 0, 1170, 420);
    g.save();
    g.translate(585, 195);
    g.scale(1, 0.32); // rings on water, seen from the side
    const far = 120 + glow * 420;
    if (on)
      for (let i = 6; i >= 1; i--) {
        const p = i / 6;
        g.fillStyle = i % 2 ? `rgba(120, 128, 60, ${0.1 + 0.26 * (1 - p)})` : `rgba(10, 40, 66, ${0.3 + 0.2 * (1 - p)})`;
        g.beginPath();
        g.arc(0, 0, 84 + (far - 84) * p ** (1.3 - fx.revtime * 0.6), 0, 7); // a longer time spreads them out
        g.fill();
      }
    g.lineWidth = 30;
    g.strokeStyle = on ? '#f3f0a0' : '#7ba0a8';
    g.shadowColor = '#fff7a8';
    g.shadowBlur = on ? 26 : 0;
    g.beginPath();
    g.arc(0, 0, 68, 0, 7);
    g.stroke();
    g.fillStyle = '#0c2436';
    g.shadowBlur = 0;
    g.beginPath();
    g.arc(0, 0, 53, 0, 7);
    g.fill();
    g.restore();
  }
  if (!$('app').classList.contains('closed')) $('revview').getContext('2d').drawImage(g.canvas, 0, 0);
}
