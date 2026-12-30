// The amplifier
import {brand, btn, GOLD, jack, K, knob, lamp, unit} from './machine-parts.js';
import * as THREE from 'three';
import {AMP, F, W} from './config.js';
import {dark, M, mesh, quiet, rb, shell} from './materials.js';

/* ---------- integrated amplifier, in the manner of the big black Japanese amplifiers ---------- */
export const A = unit(AMP, true);
brand(A);
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), shell, 0, A.h - 0.03, -0.02, A.u);
for (let i = 0; i < 24; i++) quiet(mesh(new THREE.BoxGeometry(3.2, 0.01, 0.04), dark, 0, A.h - 0.008, -1.2 + i * 0.1, A.u));
btn(A, 'power', 'Power', -1.85, 1.12, 0.28, 0.15);
A.label('POWER', -1.85, 0.985, 0.04);
lamp(A, 'power', -1.85, 1.25, '#3dff6a', 0.02);
quiet(mesh(rb(0.28, 0.09, 0.012, 0.004), M({color: '#2b1410', roughness: 0.1, clearcoat: 1}), -1.85, 0.82, F, A.u));
A.label('SOURCE AND PROCESSING', -1.2, 1.285, 0.038, {align: 'left'});
[
  ['input', 'INSERT CD', 'Insert a CD'],
  ['direct', 'DIRECT', 'Source direct: bypass all processing'],
  ['mono', 'MONO', 'Mono'],
  ['sub', 'SUBSONIC', 'Subsonic filter, 20 Hz'],
  ['loud', 'LOUDNESS', 'Loudness at low volume'],
  ['lim', 'LIMITER', 'Limiter']
].forEach(([n, l, t], i) => {
  const x = -1.05 + i * 0.31;
  btn(A, n, t, x, 1.09, 0.295, 0.13);
  A.label(l, x, 0.985, 0.036);
  lamp(A, n, x, 1.21);
});
btn(A, 'mute', 'Muting, -20 dB', 0.88, 1.09, 0.2, 0.13);
A.label('MUTING', 0.88, 0.985, 0.036);
lamp(A, 'mute', 0.88, 1.21);
A.label('MASTERING AMPLIFIER', 0.98, 1.44, 0.04, {c: GOLD, align: 'right'});
A.label('A-333', 1.03, 1.44, 0.085, {c: GOLD, align: 'left', w: 700});
K.vol = knob(A, 'vol', 'Volume', 1.63, 1.05, 0.32, 0.26);
A.label('VOLUME', 1.63, 1.52, 0.04);
for (let i = 0; i <= 30; i++) {
  const a = ((225 - i * 9) * Math.PI) / 180;
  A.label('•', 1.63 + Math.cos(a) * 0.4, 1.05 + Math.sin(a) * 0.4, 0.04);
}
A.line(-2, 0.68, 2, 0.68);
jack(A, -1.85, 0.42);
A.label('PHONES', -1.85, 0.55, 0.036);
[
  ['bass', 'BASS', 'Bass', -1.38],
  ['treb', 'TREBLE', 'Treble', -0.86],
  ['bal', 'BALANCE', 'Balance', -0.34],
  ['width', 'STEREO WIDTH', 'Stereo width', 0.4],
  ['comp', 'COMPRESSOR', 'Compressor', 0.95],
  ['drive', 'DRIVE', 'Drive into the limiter', 1.5]
].forEach(([n, l, t, x]) => {
  K[n] = knob(A, n, t, x, 0.42, 0.105, 0.12);
  A.label(l, x, 0.215, 0.038);
  A.label(n === 'bal' ? 'L' : n === 'width' ? 'MONO' : n === 'comp' || n === 'drive' ? '0' : '-', x - 0.17, 0.3, 0.034);
  A.label(n === 'bal' ? 'R' : n === 'width' ? 'WIDE' : n === 'comp' || n === 'drive' ? 'MAX' : '+', x + 0.17, 0.3, 0.034);
});
A.label('INTEGRATED STEREO AMPLIFIER  PHLENG A-333', 2.02, 0.08, 0.044, {align: 'right'});
A.label('ANGKOR SERIES', -2.02, 0.08, 0.036, {align: 'left'});
