// The spectrum analyzer, after the Kenwood SA-90 (1982): one long black window with the display and five wide keys, in black or in silver
import './reverb.js';
import * as THREE from 'three';
import {F, MARK, SPECTRUM, W} from './config.js';
import {btn, K, knob, lamp, rear, screen, unit} from './machine-parts.js';
import {br, brR, dark, mesh, quiet, rb, shiny} from './materials.js';
import {wakeUp} from './view.js';

/* Its two finishes: front, body, keys and knob, and the ink of its print */
const FINISH = {
    black: {skin: '#3d3936', body: '#34302d', key: '#5f5a56', ink: '#fbf6ee'},
    silver: {skin: '#b9c0c8', body: '#9fa6ad', key: '#cfd6dd', ink: '#1b1a19'}
  },
  skin = shiny({color: FINISH.black.skin, metalness: 0.78, roughness: 0.36, map: br, roughnessMap: brR}, 0.8),
  body = shiny({color: FINISH.black.body, metalness: 0.6, roughness: 0.42}),
  key = shiny({color: FINISH.black.key, metalness: 0.8, roughness: 0.3}),
  glassy = shiny({color: '#0a0b0d', roughness: 0.18}, 0.5),
  blue = new THREE.MeshBasicMaterial({color: '#0a1a30', toneMapped: false});
export const Q = unit(SPECTRUM, false, {skin, body, sheet: 0.0195}); // the print lies on the black window too
const text = (s, x, y, tall = 0.03, o) => Q.label(s, x, y, tall, o),
  LIT = '#a9cfe8'; // print on the black glass, the same in both finishes
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), body, 0, Q.h - 0.03, -0.02, Q.u);
for (let i = 0; i < 16; i++) quiet(mesh(new THREE.BoxGeometry(2.6, 0.01, 0.045), dark, 0, Q.h - 0.008, -1.1 + i * 0.1, Q.u));
rear(Q, 'SA-90', [
  ['LINE IN', 1, -1.2],
  ['TAPE IN', 1, -0.5],
  ['SPEAKERS IN', 1, 0.2],
  ['NOISE OUT', 1, 0.9]
]);
Q.label('PHLENG', -2.02, 0.84, 0.075, {f: MARK, w: 400, align: 'left'});
text('SPECTRUM ANALYZER   MODEL SA-90', -1.2, 0.835, 0.034, {align: 'left'});
text('POWER', -1.89, 0.66, 0.034);
btn(Q, 'sapow', 'Power of the spectrum analyzer', -1.89, 0.42, 0.29, 0.27, key);

/* the window: the display at the left, the keys at the right under a blue strip */
quiet(mesh(rb(2.95, 0.68, 0.016, 0.012), glassy, -0.185, 0.42, F, Q.u));
export const sa = screen(
  Q,
  1.64,
  0.6,
  -0.81,
  0.42,
  1640,
  600,
  'bars',
  'How loud each part of the music is now, from the deep bass to the highest notes'
);
quiet(mesh(new THREE.PlaneGeometry(1.2, 0.2), blue, 0.655, 0.6, F + 0.012, Q.u));
text('INPUT', 0.165, 0.65, 0.028, {c: LIT});
text('DISPLAY', 0.41, 0.65, 0.028, {c: LIT});
text('MODE', 0.9, 0.65, 0.028, {c: LIT});
[
  ['satape', 'LINE / TAPE', 'Input. LINE: the CD itself. TAPE: as a tape deck would record it, after all your machines'],
  ['saout', 'SOURCE / SP OUT', 'Display. SOURCE: what the input key chose. SP OUT: what goes to the loudspeakers, with the volume'],
  ['sam:L', 'LEFT', 'Shows the left side only'],
  ['sam:LR', 'LEFT + RIGHT', 'Shows both sides together'],
  ['sam:R', 'RIGHT', 'Shows the right side only']
].forEach(([n, l, tip], i) => {
  const x = 0.165 + i * 0.245;
  text(l, x, 0.553, 0.021, {c: LIT, max: 0.225});
  btn(Q, n, tip, x, 0.31, 0.215, 0.26, key);
  lamp(Q, n, x, 0.482, '#9fdcff', [0.1, 0.012]);
});
text('PINK', 1.52, 0.655, 0.03);
text('NOISE', 1.52, 0.6, 0.03);
btn(
  Q,
  'sanoise',
  'Pink noise: an even hiss with every band equally loud. Turn the equalizer and see what it does',
  1.52,
  0.44,
  0.16,
  0.12,
  key
);
lamp(Q, 'sanoise', 1.52, 0.535, '#ffb03a', [0.05, 0.012]);
text('ON / OFF', 1.52, 0.33, 0.024);
text('ATTENUATOR', 1.89, 0.7, 0.03);
K.saatt = knob(
  Q,
  'saatt',
  'Attenuator: makes the bars lower when the music is too loud for the display. It does not change the sound',
  1.89,
  0.42,
  0.13,
  0.2,
  {
    skin: key,
    cap: key,
    pointer: '#e8503a'
  }
);
for (let i = 0; i <= 10; i++) {
  const a = ((225 - i * 27) * Math.PI) / 180;
  text(i % 5 ? '·' : ['-∞', '-6', '0'][i / 5], 1.89 + Math.cos(a) * 0.225, 0.42 + Math.sin(a) * 0.235, i % 5 ? 0.04 : 0.026);
}
text('SPECTRUM ANALYZER INDICATOR', -0.81, 0.045, 0.025);

export function finish(name) {
  const f = FINISH[name] || FINISH.black;
  skin.color.set(f.skin);
  body.color.set(f.body);
  key.color.set(f.key);
  Q.ink = f.ink;
  Q.gold = name === 'silver' ? f.ink : null;
  Q.paint();
  wakeUp();
}
