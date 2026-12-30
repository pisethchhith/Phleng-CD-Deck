// The reverberation amplifier in the cabinet, after the Pioneer SR-303 (window with glowing rings), in the black and wood of this deck
import './cd-player.js';
import {btn, GOLD, K, knob, lamp, screen, unit} from './machine-parts.js';
import {F, MARK} from './config.js';
import {M, mesh, quiet, rb, silver} from './materials.js';
import {grain, tex} from './textures.js';

const wood = tex(grain('#6d2a18', '#260a05', '#b05a33'));
export const V = unit([-0.7, 0.5], M({map: wood, roughness: 0.38, clearcoat: 0.6}), {w: 3.3, x: 1, z: 0.42, low: true, cheek: 0.1});
const text = (s, x, y, size = 0.034, o) => V.label(s, x, y, size, o);
lamp(V, 'revpow', -1.4, 0.38, '#ffb03a', 0.014);
text('POWER', -1.4, 0.285);
btn(V, 'revpow', 'Power of the reverberation amplifier', -1.4, 0.18, 0.18, 0.07);

/* the frame that holds the window and the buttons, with thin bright lines above and below */
for (const y of [0.442, 0.088]) quiet(mesh(rb(1.76, 0.008, 0.012, 0.003), silver, -0.29, y, F + 0.002, V.u));
quiet(mesh(rb(0.008, 0.346, 0.012, 0.003), silver, -0.09, 0.265, F + 0.002, V.u));
export const rev = screen(V, 0.96, 0.27, -0.63, 0.265, 1152, 324);
text('REVERBERATION', 0.265, 0.405, 0.03);
[
  ['revon', 'ON', 'Reverberation on or off', 0.065],
  ['revroom', 'ROOM', 'Next room: hall, room, plate, vocal, temple', 0.265],
  ['revoff', 'OFF', 'Reverberation off', 0.465]
].forEach(([n, l, t, x]) => {
  btn(V, n, t, x, 0.2, 0.14, 0.07);
  text(l, x, 0.29);
});
lamp(V, 'revon', 0.065, 0.348, '#ff3018', 0.013);

/* two knobs with a scale from 0 to 10 */
[
  ['revtime', 'REVERB TIME', 'Reverberation time', 0.93],
  ['revmix', 'DEPTH', 'How deep the reverberation is', 1.4]
].forEach(([n, l, t, x]) => {
  K[n] = knob(V, n, t, x, 0.225, 0.105, 0.12, {skin: silver, cap: silver, pointer: '#141210'});
  text(l, x, 0.455, 0.032);
  for (let i = 0; i <= 10; i++) {
    const a = ((225 - i * 27) * Math.PI) / 180;
    text(i, x + Math.cos(a) * 0.17, 0.225 + Math.sin(a) * 0.17, 0.023);
  }
});
V.label('PHLENG', 0.03, 0.045, 0.04, {f: MARK, w: 400, align: 'left', c: '#f2eee8'});
text('REVERBERATION AMPLIFIER   RV-303', 1.58, 0.045, 0.03, {c: GOLD, align: 'right'});
