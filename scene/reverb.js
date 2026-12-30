// The reverberation machine: a slim rack unit in the cabinet, under the amplifier
import './cd-player.js';
import {btn, GOLD, K, knob, lamp, screen, unit} from './machine-parts.js';
import {MARK} from './config.js';

export const V = unit([-0.7, 0.46], false, {w: 3.42, x: 1, z: 0.42, low: true});
V.label('PHLENG', -1.63, 0.385, 0.05, {f: MARK, w: 400, align: 'left', c: '#f2eee8'});
V.label('RV-90', 1.62, 0.39, 0.062, {c: GOLD, w: 700, align: 'right'});
V.label('DIGITAL REVERBERATOR', 1.33, 0.39, 0.036, {c: GOLD, align: 'right'});
btn(V, 'revon', 'Reverberation on or off', -1.5, 0.17, 0.22, 0.12);
lamp(V, 'revon', -1.5, 0.275);
V.label('REVERB', -1.5, 0.065, 0.036);
export const rev = screen(V, 0.86, 0.3, -0.74, 0.235, 1032, 360);
['Hall', 'Room', 'Plate', 'Vocal', 'Temple'].forEach((p, i) => {
  const x = -0.17 + i * 0.205;
  btn(V, 'rev:' + p, `Reverberation: ${p}`, x, 0.17, 0.17, 0.1);
  lamp(V, 'rev:' + p, x, 0.265, '#ffb03a', 0.012);
  V.label(p.toUpperCase(), x, 0.065, 0.034);
});
[
  ['revtime', 'TIME', 'Reverberation time'],
  ['revpre', 'DELAY', 'Delay before the reverberation'],
  ['revtone', 'TONE', 'Tone of the reverberation'],
  ['revmix', 'MIX', 'How much reverberation']
].forEach(([n, l, t], i) => {
  const x = 0.9 + i * 0.225;
  K[n] = knob(V, n, t, x, 0.2, 0.078, 0.09);
  V.label(l, x, 0.065, 0.034);
});
