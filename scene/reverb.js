// The reverberation amplifier at the foot of the stack, after the Pioneer SR-303 (window with glowing rings), in the black and wood of this deck
import './cd-player.js';
import {btn, K, knob, lamp, screen, unit, rear} from './machine-parts.js';
import * as THREE from 'three';
import {F, MARK, REVERB, W} from './config.js';
import {dark, mesh, quiet, rb, silver} from './materials.js';

export const V = unit(REVERB, true, {silver: {skin: '#d9e0e7', body: '#7b7f84', key: '#d8dbde'}}); // in silver as the Pioneer SR-303 and the Kenwood RA-80 are, with a grey case
const text = (s, x, y, size = 0.036, o) => V.label(s, x, y, size, o);
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), V.suit.body, 0, V.h - 0.03, -0.02, V.u);
for (let i = 0; i < 24; i++) quiet(mesh(new THREE.BoxGeometry(3.2, 0.01, 0.04), dark, 0, V.h - 0.008, -1.2 + i * 0.1, V.u));
lamp(V, 'revpow', -1.74, 0.67, '#ffb03a', 0.017);
text('POWER', -1.74, 0.5);
btn(V, 'revpow', 'Power of the reverberation amplifier. Off: the music passes it by', -1.74, 0.36, 0.24, 0.09);

/* the frame that holds the window and the buttons, with thin bright lines above and below */
for (const y of [0.76, 0.21]) quiet(mesh(rb(2.18, 0.01, 0.014, 0.004), silver, -0.37, y, F + 0.002, V.u));
quiet(mesh(rb(0.01, 0.54, 0.014, 0.004), silver, -0.16, 0.485, F + 0.002, V.u));
rear(V, 'RV-303', [
  ['IN', 1, -1.2],
  ['OUT', 1, -0.5],
  ['TO TAPE', 1, 0.2]
]);
export const rev = screen(V, 1.17, 0.42, -0.81, 0.485, 1170, 420);
text('REVERBERATION', 0.275, 0.68, 0.034);
[
  ['revon', 'ON', 'Reverberation on or off', 0.05],
  ['revroom', 'ROOM', 'Next room: hall, room, plate, vocal, temple', 0.275],
  ['revoff', 'OFF', 'Reverberation off', 0.5]
].forEach(([n, l, t, x]) => {
  btn(V, n, t, x, 0.34, 0.18, 0.085);
  text(l, x, 0.45);
});
lamp(V, 'revon', 0.05, 0.57, '#ff3018', 0.016);

/* two knobs with a scale from 0 to 10 */
[
  ['revtime', 'REVERB TIME', 'Reverberation time', 1.13],
  ['revmix', 'DEPTH', 'How deep the reverberation is', 1.73]
].forEach(([n, l, t, x]) => {
  K[n] = knob(V, n, t, x, 0.46, 0.165, 0.2, {
    skin: silver,
    cap: silver,
    pointer: new THREE.MeshBasicMaterial({color: '#141210', toneMapped: false})
  });
  text(l, x, 0.81, 0.038);
  for (let i = 0; i <= 10; i++) {
    const a = ((225 - i * 27) * Math.PI) / 180;
    text(i, x + Math.cos(a) * 0.25, 0.46 + Math.sin(a) * 0.25, 0.032);
  }
});
V.label('PHLENG', 0.55, 0.09, 0.06, {f: MARK, w: 400, align: 'left'});
text('REVERBERATION AMPLIFIER   RV-303', 2.02, 0.085, 0.036, {c: 'gold', align: 'right'});
