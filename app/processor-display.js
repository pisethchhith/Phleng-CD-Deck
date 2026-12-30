// The display of the sound processor, and the glowing window of the reverberation amplifier
import './displays.js';
import {LAB} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {N, OFF, pickField, put, show, toggle} from './amplifier.js';
import {lampsOf} from './dot-letters.js';
import {act} from './controls.js';
import {$, clamp} from './helpers.js';
import {fileSrc, live} from './sources.js';
import {bandAt, FIELDS, hertz, knobOf, SLOPES, THIRDS} from './soundfield.js';
import {fx, say, st} from './state.js';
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
  [fx.dsp, fx.direct, fx.sur, fx.field, st.page === 3 && st.band, busy(now), words(now), ...THIRDS.map(f => curve(f).toFixed(1))].join();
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
/* A finger or the mouse on the display, 0 to 1 from its top left corner. On the graph the nearest band is taken and follows; a name in the list is that sound field */
let held = false;
export function touchGraph(u, v, start) {
  if (u === null) return held && act('spflat'); // a double-click on the graph
  const x = u * 2004,
    y = v * 864;
  if (start) {
    held = false;
    if (!fx.dsp) return say(OFF);
    if (x > 1500 && y > 288 && y < 562) {
      const n = names[Math.floor((y - 289) / 54.6) + (x > 1723 ? 5 : 0)];
      return n === fx.field && fx.sur ? toggle('sur') : pickField(n);
    }
    held = x > 180 && x < 1495 && y > 215 && y < 650;
    if (!held) return;
    const far = b => Math.abs(X(hertz(fx['f' + b])) - x);
    st.band = [0, 1, 2].reduce((a, b) => (far(b) < far(a) ? b : a));
    return put('g' + st.band, fx['g' + st.band]); // only chosen: it moves when you do
  }
  if (!held) return;
  const dB = (432 - y) / 12.1;
  fx['f' + st.band] = clamp(Math.round(((x - 233) / 1206) * 90) / 90, 0, 1);
  put('g' + st.band, Math.abs(dB) < 0.5 ? 0 : dB / 12); // it catches at zero
}
{
  // the copy in the side panel, with the mouse; a finger there scrolls, and has the sliders below
  const c = $('spview'),
    at = (e, start) => {
      const r = c.getBoundingClientRect();
      touchGraph((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, start);
    };
  c.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    c.setPointerCapture(e.pointerId);
    at(e, true);
  });
  c.addEventListener('pointermove', e => c.hasPointerCapture(e.pointerId) && (e.movementX || e.movementY) && at(e));
  c.addEventListener('dblclick', () => touchGraph(null));
}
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
    if (st.page === 3 && fx.peq && !fx.direct)
      for (const b of [0, 1, 2]) {
        // the three bands as points on the curve; the one in your hands is lit
        const f = hertz(fx['f' + b]),
          mine = b === st.band;
        g.beginPath();
        g.arc(X(f), Y(curve(f)), mine ? 17 : 12, 0, 7);
        g.fillStyle = mine ? AMBER : '#43211f';
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = mine ? WHITE : AMBER;
        g.stroke();
      }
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
