// The display of the spectrum analyzer: ten bars, and the power lamps of both sides
import {copy, peaks, TICK} from './displays.js';
import {LAB} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {canvas} from '../scene/textures.js';
import {N} from './amplifier.js';
import {lampsFor, lines, STEPS} from './spectrum.js';
import {fx} from './state.js';

const W = 1640,
  H = 600,
  X0 = 442, // the graph: its left and right edge
  X1 = 1259,
  BASE = 404, // the foot of the bars, at -10 dB
  LINE = 12.8, // from one line of a bar to the next
  y = dB => BASE - ((dB + 10) / 22.7) * STEPS * LINE;
/* All that never changes is painted once: the glass, the printed scale and the boxes of the lamps */
let print = null;
function paint(lit) {
  const g = canvas(W, H, true),
    ink = lit ? '#b9d3e6' : '#75828c',
    say = (s, x, at, size, align = 'center') => {
      g.font = `700 ${size}px ${LAB}`;
      g.textAlign = align;
      g.fillText(s, x, at);
    };
  g.fillStyle = '#07090c';
  g.fillRect(0, 0, W, H);
  const b = g.createRadialGradient(850, 270, 40, 850, 270, 470);
  b.addColorStop(0, lit ? '#0c2f8c' : '#0a1a40');
  b.addColorStop(1, lit ? '#05123c' : '#050c20');
  g.fillStyle = b;
  g.fillRect(X0, 78, X1 - X0, 384);
  g.fillStyle = ink;
  for (const v of [12.7, 6, 0, -6, -10, -14.3]) g.fillRect(X0, y(v) - 1.5, X1 - X0, 3);
  for (const x of [X0, X1]) g.fillRect(x - 1.5, y(12.7), 3, y(-14.3) - y(12.7));
  for (const [v, l] of [
    [12.7, '(dB)'],
    [6, '+6'],
    [0, '0'],
    [-6, '-6'],
    [-10, '-10']
  ]) {
    say(l, X0 - 14, y(v) + 13, 38, 'right');
    say(l, X1 + 14, y(v) + 13, 38, 'left');
  }
  ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'].forEach((l, i) => say(l, barX(i) + 22, 522, 38));
  say('(Hz)', X1 + 14, 522, 34, 'left');
  for (const [c, side] of [
    [0, 'L'],
    [1, 'R']
  ]) {
    const x = c ? 1390 : 232;
    say(`POWER LEVEL (${side})`, c ? 1470 : 190, 66, 38);
    ['70W', '20W', '5W', '1W', '0.03W'].forEach((w, i) => {
      g.strokeStyle = lit ? '#5f8fb0' : '#3a4a56';
      g.lineWidth = 3;
      g.strokeRect(x, boxY(i), 120, 50);
      say(w, c ? x + 134 : x - 14, boxY(i) + 38, 36, c ? 'left' : 'right');
    });
  }
  return g.canvas;
}
const barX = i => 549 + i * 64,
  boxY = i => 104 + i * 78;
/* A bar jumps up at once and falls in about a second from top to bottom, measured from film of the machine */
const bars = Array(10).fill(0),
  FALL = (STEPS * TICK) / 950;
export function spectrum() {
  const on = fx.sapow && N?.sa,
    now = on ? N.sa.hear() : [];
  for (let i = 0; i < 10; i++) bars[i] = Math.max(on ? lines(now[i], fx.saatt) : 0, bars[i] - FALL, 0);
  const out = on ? N.out.gain.value : 0,
    watts = peaks().map(p => (on ? lampsFor(p * out) : 0));
  return [fx.sapow, watts, ...bars.map(Math.round)].join();
}
export function drawSpectrum() {
  const {g, t} = deck.sa,
    on = fx.sapow;
  t.needsUpdate = true;
  print ??= {on: paint(true), off: paint(false)};
  g.drawImage(on ? print.on : print.off, 0, 0);
  if (on) {
    g.fillStyle = '#39c6ff';
    bars.forEach((b, i) => {
      for (let k = 0; k < Math.round(b); k++) g.fillRect(barX(i), BASE - (k + 1) * LINE + 2, 43, LINE - 4);
    });
    g.fillStyle = '#6fd8ff'; // the dotted lines at both sides
    for (const x of [522, 1186]) for (let k = 0; k <= 12; k++) g.fillRect(x, BASE - 6 - k * LINE * 2, 6, 6);
    const out = N ? N.out.gain.value : 0;
    peaks().forEach((p, c) => {
      const n = lampsFor(p * out);
      for (let i = 0; i < n; i++) {
        g.fillStyle = '#c6f52c';
        g.fillRect((c ? 1390 : 232) + 18, boxY(4 - i) + 15, 84, 20);
      }
    });
  }
  copy('saview');
}
