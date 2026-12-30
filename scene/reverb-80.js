// The second reverberation amplifier, laid out after the Kenwood RA-80 (1983): a tunnel of coloured light, and a row of narrow keys in a black groove
import './amplifier-58.js';
import * as THREE from 'three';
import {F, MARK, W} from './config.js';
import {btn, knob, lamp, rear, screen, unit} from './machine-parts.js';
import {dark, mesh, quiet, rb, shiny} from './materials.js';

export const R = unit([0.15, 0.76], false, {silver: {skin: '#d9e0e7', body: '#7b7f84', key: '#d8dbde'}});
const text = (s, x, y, tall = 0.03, o) => R.label(s, x, y, tall, o),
  steel = R.add('slate', shiny({color: '#4d5357', metalness: 0.6, roughness: 0.35}), '#7f929e');
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), R.suit.body, 0, R.h - 0.03, -0.02, R.u);
rear(R, 'RV-80', [
  ['IN', 1, -1.2],
  ['OUT', 1, -0.5],
  ['TO TAPE', 1, 0.2]
]);
export const rev2 = screen(
  R,
  2.02,
  0.33,
  -0.87,
  0.5,
  2020,
  330,
  'glow',
  'The echo itself: the louder it is, the further the light comes out of the tunnel'
);
text('PHLENG', 0.3, 0.6, 0.066, {f: MARK, w: 400, align: 'left'});
text('STEREO REVERBERATION', 0.3, 0.505, 0.034, {align: 'left'});
text('AMPLIFIER  MODEL RV-80', 0.3, 0.44, 0.034, {align: 'left'});
[
  ['revtime', 'REVERB TIME', 'Reverberation time', 1.35],
  ['revmix', 'DEPTH', 'How deep the reverberation is', 1.83]
].forEach(([n, l, t, x]) => {
  text(l, x, 0.695, 0.028);
  knob(R, n, t, x, 0.46, 0.11, 0.17);
  for (let i = 0; i <= 10; i++) {
    const a = ((225 - i * 27) * Math.PI) / 180;
    text(i % 5 ? '·' : i, x + Math.cos(a) * 0.185, 0.46 + Math.sin(a) * 0.185, i % 5 ? 0.035 : 0.028);
  }
});

/* the groove with its keys; a lit one pressed again switches the echo off */
quiet(mesh(rb(3.9, 0.1, 0.014, 0.004), dark, 0.09, 0.13, F, R.u));
text('POWER', -1.72, 0.225, 0.028);
btn(R, 'revpow', 'Power of the reverberation amplifier. Off: the music passes it by', -1.72, 0.13, 0.26, 0.06, steel);
lamp(R, 'revpow', -1.72, 0.285, '#ffb03a', 0.011);
[
  ['Hall', 'HALL'],
  ['Room', 'ROOM'],
  ['Plate', 'PLATE'],
  ['Vocal', 'VOCAL'],
  ['Temple', 'TEMPLE']
].forEach(([p, l], i) => {
  const x = -0.42 + i * 0.3;
  text(l, x, 0.225, 0.028);
  btn(R, 'rvk:' + p, `Reverberation: ${p.toLowerCase()}. Press it again to switch it off`, x, 0.13, 0.28, 0.06, steel);
  lamp(R, 'rvk:' + p, x, 0.285, '#ff3018', 0.011);
});
