// The equalizer
import './processor.js';
import * as THREE from 'three';
import {BANDS, EQ, F, hz, W} from './config.js';
import {brand, btn, knob, lamp, screen, unit, rear} from './machine-parts.js';
import {act, caps, dark, mesh, quiet, rb, trim} from './materials.js';

/* ---------- equalizer, on the twin-door chassis from the photo ---------- */
// in silver it follows the Akai EA-A7: light metal all round, blue sliders
export const E = unit(EQ, true, {silver: {skin: '#dfe6ed', body: '#c3cad1', key: '#e0e1e1', cap: '#e8e9ea'}}),
  slide = E.add('slide', trim.clone(), '#2d6fb4');
rear(E, 'EQ-18', [
  ['IN', 1, -1.2],
  ['OUT', 1, -0.5]
]);
brand(E);
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), E.suit.body, 0, E.h - 0.03, -0.02, E.u);
E.line(-0.68, 0, -0.68, E.h);
E.line(0.84, 0, 0.84, E.h);
E.label('GRAPHIC EQUALIZER', -0.95, 1.17, 0.042, {c: 'gold'});
E.label('EIGHTEEN BANDS', 1.5, 1.17, 0.042, {c: 'gold'});
const EY = 0.6,
  ET = 0.29; // slider centre and half travel
BANDS.forEach((f, i) => {
  const x = i < 9 ? -1.96 + i * 0.147 : 0.965 + (i - 9) * 0.138;
  quiet(mesh(rb(0.035, ET * 2 + 0.1, 0.012, 0.005), dark, x, EY, F, E.u));
  const c = act(mesh(rb(0.098, 0.058, 0.1, 0.012), slide, x, EY, F + 0.06, E.u), 'eq' + i, `${hz(f)} Hz`.replace('k Hz', ' kHz'));
  c.userData.knob = 'eq' + i;
  c.userData.slide = [i, EY, ET];
  caps.push(c);
  quiet(mesh(new THREE.BoxGeometry(0.098, 0.01, 0.004), new THREE.MeshBasicMaterial({color: '#f4eee4'}), 0, 0, 0.051, c));
  const grab = quiet(
    act(
      mesh(
        new THREE.PlaneGeometry(0.137, ET * 2 + 0.2),
        new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}),
        x,
        EY,
        F + 0.12,
        E.u
      ),
      'eq' + i,
      c.userData.tip
    )
  );
  grab.receiveShadow = false;
  grab.userData.knob = 'eq' + i; // wide enough for a finger
  E.label(hz(f), x, 0.16, 0.04);
  for (const [v, s] of [
    [1, '+15'],
    [0, '0'],
    [-1, '-15']
  ]) {
    E.label('–', x - 0.055, EY + v * ET, 0.034, {c: 'dim'});
    if (i === 0 || i === 9) E.label(s, x - 0.078, EY + v * ET, 0.03, {align: 'right'});
  }
});
export const spec = screen(E, 1.4, 0.66, 0.08, 0.925, 1400, 660);
[
  ['eqon', 'POWER', 'Power of the equalizer. Off: the music passes it by', -0.47],
  ['eqprev', '◀ PRESET', 'Previous preset', -0.2],
  ['eqnext', 'PRESET ▶', 'Next preset', 0.07],
  ['eqflat', 'FLAT', 'Set all bands flat', 0.34]
].forEach(([n, l, t, x]) => {
  btn(E, n, t, x, 0.5, 0.23, 0.09);
  E.label(l, x, 0.405, 0.036);
});
lamp(E, 'eqon', -0.625, 0.5, '#ff3a1c', 0.012);
knob(E, 'pre', 'Input level', 0.64, 0.4, 0.095, 0.12);
E.label('INPUT LEVEL', 0.64, 0.235, 0.036);
E.label('EQUALIZER  PHLENG EQ-18', 0.78, 0.08, 0.044, {align: 'right'});
