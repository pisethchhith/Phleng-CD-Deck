// The second equalizer, laid out after the Akai EA-A7 (1983): seven blue rockers instead of sliders, and a black window that shows the curve or the music
import './cd-player-939.js';
import * as THREE from 'three';
import {BANDS, F, hz, MARK, SEVEN, W} from './config.js';
import {lamp, named, rear, screen, unit} from './machine-parts.js';
import {act, dark, mesh, quiet, rb, rockers, shiny} from './materials.js';

export const G = unit([2.95, 0.74], false, {silver: {skin: '#e2e8ee', body: '#c9ced3', key: '#eceeef'}});
const text = (s, x, y, tall = 0.03, o) => G.label(s, x, y, tall, o),
  WIDE = {f: MARK, w: 400},
  smoke = shiny({color: '#1b1c1f', roughness: 0.35}, 0.4),
  grey = G.add('soft', shiny({color: '#4b4846', metalness: 0.5, roughness: 0.35}), '#a9a6a0'),
  blue = shiny({color: '#2f78bd', metalness: 0.35, roughness: 0.4}, 0.6),
  LIGHT = '#e9e6e0'; // print on the black part, the same in both finishes
mesh(new THREE.BoxGeometry(W, 0.04, 3.4), G.suit.body, 0, G.h - 0.03, -0.02, G.u);
rear(G, 'EQ-7', [
  ['IN', 1, -1.2],
  ['OUT', 1, -0.5]
]);
quiet(mesh(new THREE.BoxGeometry(0.008, G.h, 0.004), dark, -0.45, G.h / 2, F, G.u)); // the seam between the two halves of the front

/* left: power, how much comes in, three curves */
named(G, 'eqon', 'Power of the equalizer. Off: the music passes it by', -1.95, 0.5, 0.2, 0.27, grey);
text('POWER', -1.95, 0.5, 0.028, {max: 0.16});
const row = (title, y, l) => {
  text(title, -1.12, y + 0.08, 0.02, WIDE);
  l.forEach(([n, name, tip], i) => {
    const x = -1.42 + i * 0.3,
      on = named(G, n, tip, x, y, 0.262, 0.09);
    text(name, x, y - 0.012, 0.028, {max: 0.21});
    lamp(G, n, x, y + 0.029, '#ff4a2c', [0.05, 0.007], on);
  });
};
row('INPUT LEVEL', 0.55, [
  ['pre:0', '0 dB', 'The full level comes in'],
  ['pre:-0.5', '-6 dB', 'Input 6 dB lower: room for lifted bands'],
  ['pre:-1', '-12 dB', 'Input 12 dB lower: room for many lifted bands']
]);
row('CURVES', 0.35, [
  ['eqp:Vocal', 'VOCAL', 'A ready-made curve for voices'],
  ['eqp:Bass lift', 'BASS', 'A ready-made curve with more bass'],
  ['eqp:Live hall', 'LIVE', 'A ready-made curve, as in a hall']
]);
text('PHLENG', -2.04, 0.11, 0.066, {f: MARK, w: 400, align: 'left'});
text('COMPUTER GRAPHIC EQUALIZER   EQ-7', -1.55, 0.1, 0.03, {align: 'left'});

/* the black part: the window above, the rockers and the grey keys below */
quiet(mesh(rb(1.99, 0.64, 0.016, 0.008), smoke, 0.565, 0.37, F, G.u));
G.print(0.565, 0.19, 1.97, 0.27, {at: 0.0095});
export const spec2 = screen(G, 1.92, 0.31, 0.565, 0.52, 1920, 310);
quiet(mesh(new THREE.BoxGeometry(0.95, 0.005, 0.002), new THREE.MeshBasicMaterial({color: '#d8d5cf'}), 0.09, 0.17, F + 0.01, G.u));
/* A key that rocks: seen from its side a flat V, both ends standing forward. `half`: from the middle to an end, along x; `wide`: across; dip and rise: how far the valley and the ends
   stand out; heel: the back slopes too, so it can rock in a shallow hole; soft: the rounding of its edges */
function vee(half, wide, dip, rise, heel, soft) {
  const h = half - soft,
    side = new THREE.Shape(
      [
        [-h, heel],
        [-h, rise],
        [0, dip],
        [h, rise],
        [h, heel],
        [0, 0]
      ].map(p => new THREE.Vector2(...p))
    );
  return new THREE.ExtrudeGeometry(side, {depth: wide - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 2})
    .rotateX(Math.PI / 2)
    .translate(0, wide / 2 - soft, soft);
}
/* The dark hole such a key sits in, and its rim, which stands `proud` of the front */
function hole(x, y, w, h, rim, proud) {
  quiet(mesh(new THREE.BoxGeometry(w, h, 0.004), dark, x, y, F + 0.0085, G.u));
  for (const [dx, dy, a, b] of [
    [0, (h - rim) / 2, w, rim],
    [0, (rim - h) / 2, w, rim],
    [(rim - w) / 2, 0, rim, h - rim * 2],
    [(w - rim) / 2, 0, rim, h - rim * 2]
  ])
    quiet(mesh(new THREE.BoxGeometry(a, b, proud), dark, x + dx, y + dy, F + proud / 2, G.u));
}
SEVEN.forEach((b, i) => {
  const x = -0.29 + i * 0.127,
    o = mesh(vee(0.1125, 0.045, 0.018, 0.037, 0.019, 0.004).rotateZ(Math.PI / 2), blue, x, 0.17, F + 0.02, G.u), // stood upright
    area = quiet(
      act(
        mesh(
          new THREE.PlaneGeometry(0.12, 0.27),
          new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}),
          x,
          0.17,
          F + 0.055,
          G.u
        ),
        'eqw' + i,
        `${hz(BANDS[b])} Hz: press its upper end for more, its lower end for less`.replace('k Hz', ' kHz')
      )
    );
  area.receiveShadow = false;
  area.userData.rocker = o;
  rockers.push(o);
  hole(x, 0.17, 0.064, 0.24, 0.006, 0.03);
  text(hz(BANDS[b]), x, 0.31, 0.024, {c: LIGHT});
});
text('+', -0.4, 0.25, 0.04, {c: LIGHT});
text('–', -0.4, 0.09, 0.04, {c: LIGHT});
[
  ['eqflat', 'FLAT', 'Set all bands flat', 0.76, 0.24, 0.29, 0.085],
  ['eqprev', '◀ PRE', 'Previous curve', 0.685, 0.125, 0.14, 0.085],
  ['eqnext', 'SET ▶', 'Next curve', 0.835, 0.125, 0.14, 0.085],
  ['eqrev', 'REV', 'Turns the curve upside down: what was lifted is lowered. Press it again to have it back', 1.02, 0.24, 0.14, 0.085]
].forEach(([n, l, t, x, y, w, h]) => {
  named(G, n, t, x, y, w, h, grey);
  text(l, x, y, 0.028, {max: w - 0.03});
});
text('CURVE', 1.02, 0.15, 0.024, {c: LIGHT});
text('REVERSE', 1.02, 0.11, 0.024, {c: LIGHT});
/* CURVE / SPECTRUM: one wide switch that rocks about its middle. Seen from above a flat V, and the half you chose stays pressed in; its words are printed on the two slopes */
const DIP = 0.022,
  RISE = 0.05,
  seesaw = act(
    mesh(
      vee(0.18, 0.2, DIP, RISE, 0.028, 0.006),
      grey,
      1.325,
      0.183,
      F + 0.02, // far enough out that the pressed end never goes into the front
      G.u
    ),
    'eqview',
    'Left: your curve. Right: the music'
  );
seesaw.userData.halves = true;
rockers.push(seesaw);
hole(1.325, 0.183, 0.4, 0.236, 0.012, 0.0525);
for (const [s, word] of [
  [-1, 'CURVE'],
  [1, 'SPECTRUM']
]) {
  const x = 1.325 + s * 0.09;
  text(word, x, 0.183, 0.028, {max: 0.15});
  const p = G.print(x, 0.183, 0.17, 0.07, {on: seesaw});
  p.position.set(s * 0.09, 0, (DIP + RISE) / 2 + 0.014);
  p.rotation.y = -s * Math.atan((RISE - DIP) / 0.174);
}

/* right: the equalizer in and out, and a memory for three curves of your own */
quiet(mesh(rb(0.47, 0.64, 0.016, 0.008), dark, 1.845, 0.37, F, G.u));
[
  ['eqin', ['EQUALIZER', 'ON / OFF'], 'The curve in or out. The window goes on showing the music', 1.845, 0.585, 0.44, 0.19],
  ['eqmem', ['MEMORY'], 'Keeps your curve: press it, then 1, 2 or 3', 1.734, 0.375, 0.215, 0.19],
  ['eqm:0', ['MEMORY', '1'], 'Your first curve', 1.957, 0.375, 0.215, 0.19],
  ['eqm:1', ['MEMORY', '2'], 'Your second curve', 1.734, 0.165, 0.215, 0.19],
  ['eqm:2', ['MEMORY', '3'], 'Your third curve', 1.957, 0.165, 0.215, 0.19]
].forEach(([n, l, t, x, y, w, h]) => {
  const on = named(G, n, t, x, y, w, h);
  l.forEach((s, i) => text(s, x, y - i * 0.045 + (l.length - 1) * 0.02, 0.028, {max: 0.17}));
  lamp(G, n, x, y + 0.072, '#ff4a2c', [0.06, 0.008], on);
});
