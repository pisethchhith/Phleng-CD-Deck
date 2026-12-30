// The display of the sound processor, and the glowing window of the reverberation amplifier
import {copy} from './displays.js';
import {BANDS, LAB} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {canvas} from '../scene/textures.js';
import {ac, N, roomNow, shared, show, toneLinked} from './amplifier.js';
import {lampsOf} from './dot-letters.js';
import {$, clamp} from './helpers.js';
import {FIELDS, graphicAt, hertz, peqAt, SLOPES, THIRDS} from './soundfield.js';
import {fx, st} from './state.js';
import {src, yt} from './youtube.js';

/* The display follows the Sony TA-E2000ESD, studied from photos and film: a black window, cool white lamps, and the name of the sound field written large behind the graph */
const WHITE = '#d3ecff',
  FAINT = '#4d6172',
  AMBER = '#ffa21f',
  names = Object.keys(FIELDS);
/* What the equalizers do at one frequency, in dB, whatever else is turned. The parametric one alone, as on the machine; with the graphic one linked to it, the sum of both. All at 0 is a flat line */
export function curve(f) {
  if (!fx.dsp || fx.direct || !fx.peq) return 0;
  return peqAt(fx, f, ac?.sampleRate) + (toneLinked() ? graphicAt(BANDS, fx.eq, f, ac?.sampleRate) : 0);
}
/* The graph's 31 dashes, worked out again only when something of them was turned */
let graphKey, dashes;
function graph() {
  const key = [
    fx.dsp,
    fx.direct,
    fx.peq,
    toneLinked() && fx.eq,
    ...[0, 1, 2].flatMap(b => [fx['g' + b], fx['f' + b], fx['q' + b]]),
    ac?.sampleRate
  ].join();
  if (key !== graphKey) {
    graphKey = key;
    dashes = THIRDS.map(curve);
  }
  return dashes;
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
    () => `Level=${show('level')} Time=${show('rtime')}`,
    () => `Early=${show('etime')} Lvl=${show('elevel')}`,
    () => `Dens=${show('dens')} Spread=${show('spread')}`,
    () => (fx.comp ? `Dynamics = CMP ${Math.round(fx.comp * 100)}%` : 'Dynamics = Linear') + (fx.drive ? ` D${plus(fx.drive * 12)}` : ''),
    () => `Bass${plus(fx.bass * 10, 1)}  Treble${plus(fx.treb * 10, 1)}`,
    () => `Width=${show('width')}  L-R=${side(fx.bal, 'L', 'R', 50)}`
  ][page]();
}
const busy = now => now < st.spT,
  words = now => (!busy(now) ? source() : (st.spMsg ?? line()));
const theirs = () => shared() && fx.revon; // the room was chosen on the reverberation deck
export const processorKey = now =>
  [fx.dsp, fx.direct, fx.sur, fx.field, theirs() && fx.revprog, busy(now), words(now), ...graph().map(v => v.toFixed(1))].join();
/* A text in lamps of 5 by 7, a little taller than wide; `centre`: x is its middle */
function dots(g, s, x, y, px, centre, c = WHITE) {
  const left = centre ? x - (s.length * 6 - 1) * px * 0.5 : x,
    lit = lampsOf(s),
    tall = px * 1.38;
  for (const [r, col] of [
    [1.05, c === WHITE ? 'rgba(140, 195, 255, 0.11)' : '#0000'], // the glow around each lamp
    [0.45, c]
  ]) {
    g.fillStyle = col;
    g.beginPath();
    for (const [i, j] of lit) {
      const X = left + (i + 0.5) * px,
        Y = y + (j + 0.5) * tall;
      g.moveTo(X + r * px, Y);
      g.ellipse(X, Y, r * px, r * tall * 0.93, 0, 0, 7);
    }
    g.fill();
  }
}
const print = (g, s) => (g.font = `700 ${s}px ${LAB}`); // the small words are fixed signs, not lamps
const L = 176, // the two scales left and right of the graph
  R = 1216,
  X = f => L + 52 + ((Math.log(f) - Math.log(20)) / Math.log(1000)) * (R - L - 104),
  Y = v => 460 - clamp(v, -13, 13) * 12.4; // from +12 at the top of the scale to -12 at its foot
export function drawProcessor() {
  const {g, t} = deck.disp,
    now = performance.now(),
    on = fx.dsp,
    lit = on && (fx.sur || theirs()) && !fx.direct;
  t.needsUpdate = true;
  const back = g.createLinearGradient(0, 0, 2004, 500);
  back.addColorStop(0, '#07060a');
  back.addColorStop(0.45, '#120b0f');
  back.addColorStop(1, '#070609');
  g.fillStyle = back;
  g.fillRect(0, 0, 2004, 864);
  g.textBaseline = 'alphabetic';
  // printed on the glass, so always there
  g.fillStyle = '#9d9a96';
  g.textAlign = 'center';
  print(g, 50);
  for (const [f, l] of [
    [20, '20'],
    [40, '40'],
    [100, '100'],
    [200, '200'],
    [400, '400'],
    [1000, '1k'],
    [2000, '2k'],
    [4000, '4k'],
    [10000, '10k']
  ])
    g.fillText(l, X(f), 800);
  g.textAlign = 'left';
  g.fillText('20k(Hz)', X(20000) - 34, 800);
  if (on) {
    const text = words(now);
    dots(g, text, busy(now) ? L - 20 : 860, 84, Math.min(13.4, 1780 / (text.length * 6)), !busy(now));
    // the two scales, a mark every 3 dB, pointing outwards at the left and inwards at the right
    g.fillStyle = WHITE;
    for (const [x, d] of [
      [L, -1],
      [R, 1]
    ]) {
      g.fillRect(x - 3, Y(12) - 3, 6, 24 * 12.4 + 6);
      for (let v = -12; v <= 12; v += 3) {
        const l = v % 6 ? 11 : 22;
        g.fillRect(d < 0 ? x - l : x, Y(v) - 3, l, 6);
      }
    }
    g.textAlign = 'right';
    print(g, 44);
    for (const v of [12, 6, 0, -6, -12]) g.fillText(v > 0 ? '+' + v : v, L - 34, Y(v) + 15);
    graph().forEach((v, i) => g.fillRect(X(THIRDS[i]) - 9, Y(v) - 5, 18, 10)); // one dash for every third of an octave
    // behind the graph: the sound field, bright when it is on, and the signs under it
    dots(g, (theirs() ? fx.revprog : fx.field).toUpperCase(), R + 36, Y(12) - 6, 10.2, false, lit ? WHITE : FAINT);
    g.fillStyle = WHITE;
    g.textAlign = 'left';
    print(g, 46);
    if (fx.peq && !fx.direct) g.fillText('FRONT EQ', R + 40, 480);
    const sign = fx.direct
      ? 'SOURCE DIRECT'
      : !lit
        ? ''
        : theirs()
          ? 'REVERB'
          : (fx.usr ? 'USER' : 'PRESET') + ' ' + (names.indexOf(fx.field) + 1);
    if (sign) {
      g.fillStyle = AMBER;
      g.fillRect(R + 40, 520, g.measureText(sign).width + 36, 58);
      g.fillStyle = '#1b0c00';
      g.fillText(sign, R + 58, 565);
    }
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
  const on = fx.revpow && (fx.revon || shared()) && !fx.direct,
    room = roomNow();
  let to = 0;
  if (on && N?.heard) {
    // listens to the echo itself, so it goes on glowing for a while after the music stops
    N.heard.getFloatTimeDomainData(wave);
    const dB = 20 * Math.log10(wave.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-5));
    to = clamp((dB + 52) / 34, 0, 1) * (0.65 + room.echo * 0.5);
  }
  glow += (Math.min(1, to) - glow) * (to > glow ? 0.5 : 0.2 - clamp(Math.log(room.time / 0.2) / Math.log(40), 0, 1) * 0.14);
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
    on = fx.revpow && (fx.revon || shared()) && !fx.direct;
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
