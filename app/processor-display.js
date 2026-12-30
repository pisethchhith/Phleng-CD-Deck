// The display of the sound processor, and the glowing window of the reverberation amplifier
import {copy} from './displays.js';
import {LAB} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {canvas} from '../scene/textures.js';
import {N, show} from './amplifier.js';
import {lampsOf} from './dot-letters.js';
import {$, clamp} from './helpers.js';
import {bandAt, FIELDS, hertz, SLOPES, THIRDS} from './soundfield.js';
import {fx, st} from './state.js';
import {src, yt} from './youtube.js';

const WHITE = '#f1f3ff',
  AMBER = '#ffb02e',
  RED = '#ff3b4e',
  names = Object.keys(FIELDS);
/* What the parametric equalizer does at one frequency, in dB. Only that, as on the machine: with its three bands at 0 the line is flat, whatever else is turned */
export function curve(f) {
  if (!fx.dsp || fx.direct || !fx.peq) return 0;
  return [0, 1, 2].reduce((v, b) => v + bandAt(hertz(fx['f' + b]), fx['g' + b] * 12, SLOPES[fx['q' + b]], f), 0);
}
/* The text line, worded and spaced like the machine's own: 22 characters */
const source = () => (st.loc !== 'in' ? 'No disc' : src() === yt ? 'YouTube' : 'C D'),
  plus = (v, d = 0) => (v > 0 ? '+' : v < 0 ? '-' : ' ') + Math.abs(v).toFixed(d),
  side = (v, a, b, n) => (Math.abs(v) < 0.01 ? '0' : (v < 0 ? a : b) + Math.round(Math.abs(v) * n)).padStart(3);
export function line(page = st.page, b = st.band) {
  const f = hertz(fx['f' + b]),
    hz = f < 999.5 ? `${Math.round(f)}Hz` : f < 10000 ? `${(f / 1000).toFixed(2)}kHz` : `${(f / 1000).toFixed(1)}kHz`;
  return [
    () => `Room = ${show('size')} Wall = ${show('wall')}`,
    () => `R-F = ${side(fx.seat, 'R', 'F', 50)}  L-R = ${side(fx.bal, 'L', 'R', 50)}`,
    () => `C=${plus(fx.centre * 12)}dB  Rear=${plus(fx.rear * 12)}dB`,
    () => `${b + 1}:${plus(fx['g' + b] * 12, 1).padStart(5)}dB ${hz.padStart(7)} Q${SLOPES[fx['q' + b]].toFixed(1)}`,
    () => (fx.comp ? `Dynamics = CMP ${Math.round(fx.comp * 100)}%` : 'Dynamics = Linear') + (fx.drive ? ` D${plus(fx.drive * 12)}` : ''),
    () => `Bass${plus(fx.bass * 10, 1)}  Treble${plus(fx.treb * 10, 1)}`,
    () => `Width=${show('width')}  L-R=${side(fx.bal, 'L', 'R', 50)}`
  ][page]();
}
const busy = now => now < st.spT,
  words = now => (!busy(now) ? source() : (st.spMsg ?? line()));
export const processorKey = now =>
  [fx.dsp, fx.direct, fx.sur, fx.field, busy(now), words(now), ...THIRDS.map(f => curve(f).toFixed(1))].join();
/* The text line in lamps, a little taller than wide; `centre`: x is its middle */
function dots(g, s, x, y, centre) {
  const px = Math.min(13.6, 1810 / (s.length * 6)),
    left = centre ? x - (s.length * 6 - 1) * px * 0.5 : x,
    lit = lampsOf(s);
  for (const [r, c] of [
    [1.05, 'rgba(190, 200, 255, 0.1)'], // the glow around each lamp
    [0.45, WHITE]
  ]) {
    g.fillStyle = c;
    g.beginPath();
    for (const [i, j] of lit) {
      const X = left + (i + 0.5) * px,
        Y = y + (j + 0.5) * 18.6;
      g.moveTo(X + r * px, Y);
      g.ellipse(X, Y, r * px, r * 17, 0, 0, 7);
    }
    g.fill();
  }
}
const print = (g, s) => (g.font = `700 ${s}px ${LAB}`); // the small words are fixed print, not lamps
const X = f => 233 + ((Math.log(f) - Math.log(20)) / Math.log(1000)) * 1206,
  Y = v => 432 - clamp(v, -13, 13) * 12.1; // from +12 at the top of the scale to -12 at its foot
export function drawProcessor() {
  const {g, t} = deck.disp,
    now = performance.now(),
    on = fx.dsp;
  t.needsUpdate = true;
  g.fillStyle = '#050506';
  g.fillRect(0, 0, 2004, 864);
  g.textBaseline = 'alphabetic';
  // printed on the glass, so always there
  g.fillStyle = '#b9b5ad';
  g.textAlign = 'center';
  print(g, 54);
  for (const [f, l] of [
    [20, '20'],
    [40, '40'],
    [100, '100'],
    [200, '200'],
    [400, '400'],
    [1000, '1k'],
    [2000, '2k'],
    [4000, '4k'],
    [10000, '10k'],
    [20000, '20k']
  ])
    g.fillText(l, X(f), 822);
  g.fillText('SURROUND MODE', 1734, 822);
  const back = g.createLinearGradient(24, 0, 1980, 724);
  back.addColorStop(0, on ? '#2c1a1a' : '#120b0d');
  back.addColorStop(0.4, on ? '#43211f' : '#160d0e');
  back.addColorStop(1, on ? '#2a1a1c' : '#120b0d');
  g.fillStyle = back;
  g.fillRect(24, 24, 1956, 724);
  if (on) {
    const text = words(now);
    dots(g, text, busy(now) ? 112 : 836, 72, !busy(now));
    // the two scales, a mark every 3 dB
    g.fillStyle = WHITE;
    for (const [x, d] of [
      [190, 1],
      [1478, -1]
    ]) {
      g.fillRect(x, Y(12) - 3, 6, 24 * 12.1 + 6);
      for (let v = -12; v <= 12; v += 3) {
        const l = v % 6 ? 10 : 18;
        g.fillRect(d > 0 ? x - (v % 6 ? 0 : 8) : x - l + 6, Y(v) - 3, l + (d > 0 ? 6 : 0), 6);
      }
    }
    g.textAlign = 'right';
    print(g, 48);
    for (const v of [12, 6, 0, -6, -12]) g.fillText(v > 0 ? '+' + v : v, 172, Y(v) + 17);
    for (const f of THIRDS) g.fillRect(X(f) - 11, Y(curve(f)) - 5, 22, 10); // one dash for every third of an octave
    if (fx.direct || fx.sur) {
      g.fillStyle = RED;
      g.fillRect(1512, 232, 224, 48);
      g.fillStyle = '#2a0508';
      g.textAlign = 'center';
      print(g, 48);
      g.fillText(fx.direct ? 'DIRECT' : fx.usr ? 'USER' : 'PRESET', 1624, 272);
    }
    names.forEach((n, i) => {
      const x = i < 5 ? 1610 : 1836,
        y = 332 + (i % 5) * 54.5,
        here = fx.sur && !fx.direct && n === fx.field;
      g.textAlign = 'center';
      g.fillStyle = fx.sur && !fx.direct ? AMBER : '#8a5f22';
      print(g, 50);
      print(g, 50 * Math.min(1, 206 / g.measureText(n.toUpperCase()).width)); // Live concert is printed smaller, as on the machine
      g.fillText(n.toUpperCase(), x, y);
      if (here) {
        g.strokeStyle = WHITE;
        g.lineWidth = 6;
        g.strokeRect(x - 109, y - 43, 218, 53);
      }
    });
  }
  copy('spview');
}

/* The window, measured from film of the Pioneer SR-303: the rings never move. Light spreads over them from the middle outwards with the sound of the reverberation, up in a tenth of a second and
   down in about one; the longer the reverberation time, the slower. Each ring: its size, its colour when it is quiet, its colour when it is lit */
const RINGS = [
    [0.97, '#22301c', '#8a8436'],
    [0.87, '#2c3d1b', '#9b8c2f'],
    [0.73, '#465822', '#b7ab42'],
    [0.5, '#57682a', '#bdb748'],
    [0.385, '#66752f', '#cfd860'],
    [0.225, '#d0eb7e', '#e0ec74'],
    [0.15, '#8fb257', '#acb649']
  ],
  rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  mix = (a, b, k, dim = 1) => `rgb(${rgb(a).map((v, i) => Math.round((v + (rgb(b)[i] - v) * k) * dim))})`;
const wave = new Float32Array(1024);
let glow = 0;
export function rings() {
  const on = fx.revpow && fx.revon && !fx.direct;
  let to = 0;
  if (on && N?.heard) {
    // listens to the echo itself, so it goes on glowing for a while after the music stops
    N.heard.getFloatTimeDomainData(wave);
    const dB = 20 * Math.log10(wave.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-5));
    to = clamp((dB + 52) / 34, 0, 1) * (0.65 + fx.revmix * 0.5);
  }
  glow += (Math.min(1, to) - glow) * (to > glow ? 0.5 : 0.2 - fx.revtime * 0.14);
  return [fx.revpow, on, Math.round(glow * 48)].join();
}
/* The light around the lamp in the middle, painted once */
const halo = canvas(1170, 420, true);
{
  halo.translate(612, 178);
  halo.scale(1, 0.3);
  const c = halo.createRadialGradient(0, 0, 60, 0, 0, 640);
  for (const [at, a] of [
    [0, 0.5],
    [0.25, 0.26],
    [0.6, 0.09],
    [1, 0]
  ])
    c.addColorStop(at, `rgba(236,240,130,${a})`);
  halo.fillStyle = c;
  halo.fillRect(-612, -600, 1170, 1500);
}
export function drawRings() {
  const {g, t} = deck.rev,
    on = fx.revpow && fx.revon && !fx.direct;
  t.needsUpdate = true;
  g.fillStyle = '#04070b';
  g.fillRect(0, 0, 1170, 420);
  if (fx.revpow) {
    const far = n => (on ? clamp(glow * 8 - n, 0, 1) : 0), // how much of the light has reached the n-th ring from the middle
      dim = on ? 1 : 0.42;
    g.fillStyle = mix('#0f2a38', '#6b5a22', far(6.6), dim);
    g.fillRect(0, 0, 1170, 420);
    RINGS.forEach(([r, quiet, lit], i) => {
      g.fillStyle = mix(quiet, lit, far(6 - i), dim);
      g.beginPath();
      g.ellipse(612, 150 + r * 57, r * 556, r * 158, 0, 0, 7); // seen from the side: a larger ring lies a little lower
      g.fill();
      if (i) return;
      g.lineWidth = 4; // the blue glass shows at the edge
      g.strokeStyle = '#3c6f7c66';
      g.stroke();
    });
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = on ? 0.25 + glow * 0.6 : 0.08;
    g.drawImage(halo.canvas, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  copy('revview');
}
