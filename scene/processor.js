// The digital sound processor, after a front drawing of the Sony TA-E1000ESD (1989): every part stands where it is on the machine
import {brand, btn, jack, K, knob, lamp, screen, unit, rear} from './machine-parts.js';
import * as THREE from 'three';
import {AMP, F, W} from './config.js';
import {dark, M, mesh, quiet, rb, shiny, silver} from './materials.js';
import {grain, tex} from './textures.js';

const satin = shiny({color: '#35363b', metalness: 0.6, roughness: 0.32}, 0.8),
  key = shiny({color: '#5a5b62', metalness: 0.45, roughness: 0.32}),
  pit = M({color: '#050506', roughness: 0.6}),
  panel = (...tones) => {
    const map = tex(grain(...tones));
    map.rotation = Math.PI / 2; // the grain stands upright, as on the real side panels
    return M({map, roughness: 0.42, clearcoat: 0.4});
  };
// in silver it follows the Pioneer SA-5800: a bright brushed front between walnut, under a dark grille
export const A = unit(AMP, panel('#4a1f16', '#1d0905', '#7a3d28'), {
  skin: satin,
  key,
  silver: {skin: '#cbcfd2', body: '#3a3835', key: '#dedcd7', side: panel('#6b4630', '#3b2214', '#936a4b')}
});
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), A.suit.body, 0, A.h - 0.03, -0.02, A.u);
for (let i = 0; i < 24; i++) quiet(mesh(new THREE.BoxGeometry(1.9, 0.01, 0.045), dark, 0, A.h - 0.008, -1.2 + i * 0.1, A.u));
const text = (s, x, y, size = 0.034, o) => A.label(s, x, y, size, o),
  press = (n, tip, x, y, w = 0.14, h = 0.07) => btn(A, n, tip, x, y, w, h),
  named = (n, tip, x, y, w, h) => {
    const on = press(n, tip, x, y, w, h); // its name is printed on the key itself
    A.print(x, y, w, h, {on});
    return on;
  };

/* left: name, power, standby, headphones */
rear(A, 'SP-1000', [
  ['CD', 1, -1.7],
  ['TAPE', 2, -1.05],
  ['TUNER', 1, -0.35],
  ['DIGITAL IN', 1, 0.25],
  ['TO SPEAKERS', 1, 0.95]
]);
brand(A, -1.98, 1.5, 0.07);
named('dsp', 'Power of the sound processor. Off: the music passes it by', -1.9, 1.3, 0.24, 0.16);
text('POWER', -1.9, 1.3);
text('ON/STANDBY', -1.9, 1.178, 0.03);
quiet(mesh(rb(0.21, 0.13, 0.014, 0.01), pit, -1.9, 1.03, F, A.u));
lamp(A, 'standby', -1.95, 1.03, '#ff2a14', 0.014);
text('PHONES', -1.9, 0.83);
jack(A, -1.9, 0.69);
text('DIMMER', -1.68, 0.77, 0.03);
press('dim', 'Dimmer: all the light displays darker or brighter', -1.68, 0.69, 0.06, 0.05);
[
  ['k32', '32', -1.41],
  ['k44', '44', -1.21],
  ['k48', '48', -1.01]
].forEach(([n, l, x]) => {
  text(l + 'kHz', x, 1.45, 0.03);
  lamp(A, n, x, 1.38, '#ff3a1c', 0.011);
});

press('fs', 'Sampling frequency: as the disc has it, or 32, 44.1 or 48 kHz', -0.79, 1.37);
text('SAMPLING', -0.79, 1.45, 0.03);

/* along the top: what is switched on, and the sound field */
[
  ['peq', 'PARAMETRIC EQ', 'Parametric equalizer on or off', 0.06],
  ['dyn', 'DYNAMICS', 'Dynamics: quiet parts louder, loud parts softer', 0.38]
].forEach(([n, l, t, x]) => {
  press(n, t, x, 1.37);
  lamp(A, n, x - 0.115, 1.37, '#ff3018', 0.013);
  text(l, x, 1.45, 0.03);
});
// three keys joined in one strip, as on the machine, each with its name inside it
text('SOUNDFIELD PROGRAM', 0.884, 1.45, 0.03);
quiet(mesh(rb(0.602, 0.098, 0.018, 0.008), pit, 0.884, 1.37, F, A.u));
[
  ['user', 'PRESET/USER', 'The field as it comes, or your own version of it', 0.69],
  ['fielddown', '▽', 'Previous sound field', 0.884],
  ['fieldup', '△', 'Next sound field', 1.078]
].forEach(([n, l, t, x]) => {
  named(n, t, x, 1.37, 0.189, 0.076);
  text(l, x, 1.37, l.length > 1 ? 0.024 : 0.04, l.length > 1 ? {max: 0.142} : {f: 'system-ui,sans-serif'});
});

/* the window: a deep black frame, the display on the left and the parameters on the right */
quiet(mesh(rb(2.74, 0.95, 0.02, 0.03), pit, -0.15, 0.83, F, A.u));
export const disp = screen(
  A,
  1.67,
  0.72,
  -0.61,
  0.859,
  2004,
  864,
  'graph',
  'The display. Press EQ BAND and turn the two small knobs to change the line'
);
quiet(mesh(rb(0.93, 0.76, 0.03, 0.012), satin, 0.71, 0.859, F, A.u));
A.print(0.71, 0.859, 0.93, 0.76, {at: 0.0165});
[
  ['ROOM SIZE', 'WALL', 1.115],
  ['SEAT REAR-FRONT', 'SEAT LEFT-RIGHT', 1.035],
  ['CENTER LEVEL', 'REAR LEVEL', 0.955],
  ['EQ LEVEL', 'EQ FREQUENCY', 0.875]
].forEach(([l, r, y], i) => {
  text(l, 0.42, y, 0.026, {max: 0.265});
  text(r, 0.795, y, 0.026, {max: 0.265});
  quiet(mesh(rb(0.058, 0.026, 0.012, 0.004), pit, 0.608, y, F + 0.014, A.u));
  lamp(A, 'row' + i, 0.608, y, '#ff9a1a', [0.046, 0.016]);
});
K.pa = knob(A, 'pa', 'Turns the left one of the lit pair', 0.448, 0.69, 0.082, 0.1);
K.pb = knob(A, 'pb', 'Turns the right one of the lit pair', 0.764, 0.69, 0.082, 0.1);
text('DIGITAL PROCESSING CONTROL', 0.606, 0.535, 0.026);
[
  ['main', 'MAIN PARAM', 'Main parameters: the room, your seat, center and rear', 1.1],
  ['second', 'SUB PARAM', 'More parameters: dynamics, bass and treble, stereo width. The display names them', 0.935],
  ['band', 'EQ BAND', 'The low, middle or high band of the parametric equalizer', 0.77],
  ['slope', 'EQ SLOPE', 'How wide or narrow the band is', 0.605]
].forEach(([n, l, t, y]) => {
  press(n, t, 1.06, y, 0.14, 0.066);
  text(l, 1.06, y + 0.062, 0.026);
  if (n === 'main' || n === 'second') lamp(A, n, 0.95, y, '#ff9a1a', 0.012);
});

/* the row of keys under the window, in the groove between the front and the door */
quiet(mesh(new THREE.BoxGeometry(W - 0.03, 0.13, 0.012), pit, 0, 0.408, F, A.u));
[
  ['direct', 'DIRECT', 'Source direct: past every machine'],
  ['mono', 'MONO', 'Mono'],
  ['loud', 'LOUD', 'Loudness at low volume'],
  ['lim', 'LIMIT', 'Limiter'],
  ...[
    ['Hall 1', 'HALL 1'],
    ['Hall 2', 'HALL 2'],
    ['Opera', 'OPERA'],
    ['Church', 'CHURCH'],
    ['Jazz club', 'JAZZ'],
    ['Disco', 'DISCO'],
    ['Stadium', 'STADIUM'],
    ['Live concert', 'LIVE'],
    ['Theater', 'THEATER'],
    ['Surround', 'SURR']
  ].map(([f, l]) => ['field:' + f, l, `Sound field: ${f}. Press it again to switch it off`])
].forEach(([n, l, t], i) => {
  const x = -1.459 + 0.0938 + i * 0.1876;
  const on = named(n, t, x, 0.41, 0.17, 0.085);
  text(l, x, 0.404, 0.029, {max: 0.135});
  lamp(A, n, x, 0.444, '#ffb03a', [0.05, 0.007], on);
});

/* the door at the bottom stands a little forward */
mesh(rb(W - 0.01, 0.335, 0.08, 0.012), satin, 0, 0.17, F + 0.025, A.u);
A.print(0, 0.17, W - 0.02, 0.33, {at: 0.0665});
for (let j = 0; j < 7; j++)
  for (let i = 0; i < 6 - Math.abs(j - 3) * 0.6; i++) text('•', -2.06 + i * 0.026, 0.275 - j * 0.026, 0.022, {c: 'gold'});
text('DIGITAL SIGNAL PROCESSOR', 0, 0.255, 0.04, {c: 'gold'});
text('HI-RESOLUTION SOUNDFIELD', 0, 0.19, 0.026, {c: 'gold'});
A.label('SP-1000', 0, 0.1, 0.075, {c: 'gold', w: 600});
text('PULL OPEN', 2.08, 0.295, 0.024, {align: 'right'});
text('DIGITAL SIGNAL PROCESSOR   PHLENG SP-1000', 2.08, 0.06, 0.034, {align: 'right'});

/* right: the big volume knob with its lit pointer, and muting */
text('MASTER VOLUME', 1.677, 1.5, 0.038);
K.vol = knob(A, 'vol', 'Master volume', 1.677, 1.02, 0.283, 0.27, {
  pointer: A.add('volmark', new THREE.MeshBasicMaterial({color: '#c4ff3a', toneMapped: false}), '#1b1a19'),
  skin: A.add('volside', shiny({color: '#46474d', metalness: 0.7, roughness: 0.3}), '#c4c2bd'),
  cap: A.add('volcap', shiny({color: '#606168', metalness: 0.85, roughness: 0.26}), '#dddbd6')
});
quiet(mesh(new THREE.TorusGeometry(0.272, 0.006, 10, 96), silver, 0, 0, 0.281, K.vol)); // the bright edge of the knob
text('MIN', 1.47, 0.69, 0.03);
text('MAX', 1.885, 0.69, 0.03);
press('mute', 'Muting, -20 dB', 1.344, 0.69, 0.07, 0.055);
lamp(A, 'mute', 1.344, 0.81, '#ff3018', 0.012);
text('MUTING', 1.344, 0.755, 0.03);
text('-20', 1.344, 0.63, 0.026);
