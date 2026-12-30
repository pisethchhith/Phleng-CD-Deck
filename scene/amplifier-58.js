// The stereo amplifier, laid out after the Pioneer SA-5800 (1979): brushed silver between walnut, a window with the watts of both sides, turned knobs and levers
import './equalizer-7.js';
import * as THREE from 'three';
import {F, MARK, W} from './config.js';
import {jack, knob, lever, rear, screen, unit} from './machine-parts.js';
import {dark, M, mesh, quiet, rb} from './materials.js';
import {grain, tex} from './textures.js';

const wood = (...tones) => {
  const map = tex(grain(...tones));
  map.rotation = Math.PI / 2;
  return M({map, roughness: 0.42, clearcoat: 0.4});
};
export const AM = unit([1.2, 1.4], wood('#3d2618', '#1e110a', '#5d3d29'), {
  silver: {skin: '#dfe2e4', body: '#3a3835', key: '#d9dadb', cap: '#eceded', side: wood('#6b4630', '#3b2214', '#936a4b')}
});
const text = (s, x, y, tall = 0.03, o) => AM.label(s, x, y, tall, o),
  head = (s, x, y) => text(s, x, y, 0.024, {f: MARK, w: 400}),
  round = (x, y, r, l, from = 225, step = 27, tall = 0.028) =>
    l.forEach((s, i) => {
      const a = ((from - i * step) * Math.PI) / 180;
      text(s, x + Math.cos(a) * r, y + Math.sin(a) * r, tall);
    });
/* on top a grille over nearly all of it */
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), AM.suit.body, 0, AM.h - 0.03, -0.02, AM.u);
for (let i = 0; i < 30; i++) quiet(mesh(new THREE.BoxGeometry(0.07, 0.01, 2.7), dark, -1.9 + i * 0.131, AM.h - 0.008, -0.1, AM.u));
rear(AM, 'AM-58', [
  ['LINE IN', 1, -1.5],
  ['TAPE', 2, -0.85],
  ['SPEAKERS', 1, 0.3]
]);
text('PHLENG', -1.86, 1.285, 0.075, {f: MARK, w: 400, align: 'left'});
text('STEREO AMPLIFIER   AM-58', -1.27, 1.28, 0.036, {align: 'left'});

/* left */
head('SPEAKERS', -1.747, 1.165);
knob(AM, 'amspk', 'Loudspeakers off or on', -1.747, 0.913, 0.13, 0.17, {dial: true, smooth: true});
text('OFF', -1.9, 1.08);
text('ON', -1.747, 1.095);
head('POWER', -1.687, 0.565);
lever(AM, 'ampow', 'Power of the amplifier. Off: the music passes it by', -1.687, 0.325, 1);
text('ON', -1.79, 0.385);
text('OFF', -1.79, 0.265);
head('PHONES', -1.364, 0.5);
jack(AM, -1.364, 0.357);

/* the window in its silver frame, with a plain strip below the glass */
quiet(mesh(rb(1.27, 0.49, 0.02, 0.006), dark, -0.608, 0.968, F - 0.004, AM.u));
quiet(mesh(rb(1.24, 0.46, 0.034, 0.008), AM.suit.cap, -0.608, 0.968, F, AM.u));
export const watts = screen(AM, 1.1, 0.24, -0.608, 1.02, 1380, 300, 'watts', 'How many watts the loudspeakers get, left and right');
watts.o.position.z += 0.012;
watts.pane.position.z += 0.012;

const TONE = ['-5', '4', '3', '2', '1', '0', '1', '2', '3', '4', '+5'];
[
  ['ambass', 'BASS', 'Bass', -0.899],
  ['amtreb', 'TREBLE', 'Treble', -0.362],
  ['ambal', 'BALANCE', 'Balance between left and right', 0.196]
].forEach(([n, l, t, x]) => {
  head(l, x, 0.565);
  knob(AM, n, t, x, 0.311, 0.122, 0.18, {smooth: true});
  if (n !== 'ambal') round(x, 0.311, 0.19, TONE);
  else {
    round(x, 0.311, 0.18, ['·', '·', '·', '·', '·', '│', '·', '·', '·', '·', '·'], 225, 27, 0.035);
    text('LEFT', x - 0.15, 0.11, 0.027);
    text('RIGHT', x + 0.15, 0.11, 0.027);
  }
});

/* two switches one above the other */
[
  ['amloud', 'LOUDNESS', 'Loudness: more bass and treble when the volume is low, as our ears need it', 0.911, 'ON'],
  ['amsub', 'SUBSONIC FILTER', 'Subsonic filter: takes away the rumble below 15 Hz, which only shakes the cones', 0.325, '15Hz']
].forEach(([n, l, t, y, on]) => {
  l.split(' ').forEach((s, i, all) => head(s, 0.613, y + 0.2 + (all.length - 1 - i) * 0.045));
  lever(AM, n, t, 0.613, y);
  text('OFF', 0.51, y + 0.06);
  text(on, 0.51, y - 0.06);
});

/* right: the big volume knob, the mode, two levers */
head('VOLUME', 1.72, 1.285);
knob(AM, 'vol', 'Volume', 1.205, 0.909, 0.24, 0.24, {smooth: true});
round(1.205, 0.909, 0.345, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 225, 27, 0.036);
head('MODE', 1.189, 0.555);
knob(AM, 'ammode', 'Mode: stereo, mono, or left and right changed over', 1.189, 0.305, 0.142, 0.19, {dial: true, smooth: true});
text('STEREO', 1.035, 0.49, 0.027);
text('MONO', 1.189, 0.505, 0.027);
text('REVERSE', 1.355, 0.49, 0.027);
[
  ['amtone', 'TONE', 'Tone: bass and treble in or out, to compare', 1.604, 'ON', 'OFF', 1],
  ['mute', 'MUTING', 'Muting, -20 dB', 1.86, 'OFF', '-20', -1]
].forEach(([n, l, t, x, up, low, on]) => {
  head(l, x, 0.555);
  lever(AM, n, t, x, 0.325, on);
  text(up, x - 0.095, 0.385, 0.027);
  text(low, x - 0.095, 0.265, 0.027);
});
