// The second CD player, laid out after the Akai CD-M939 (1987): one long black window with the drawer, the display and all keys, between two black side panels
import './analyzer.js';
import * as THREE from 'three';
import {drawer} from './cd-player.js';
import {F, MARK, W} from './config.js';
import {lamp, named, rear, screen, unit} from './machine-parts.js';
import {mesh, quiet, rb, shiny} from './materials.js';

const black = {color: '#15130f', metalness: 0.2, roughness: 0.4};
export const D = unit([5.5, 0.84], shiny(black, 0.5), {
  silver: {skin: '#e3e1da', body: '#bdbab2', key: '#e6e3db', side: shiny(black, 0.5)}
});
const text = (s, x, y, tall = 0.03, o) => D.label(s, x, y, tall, o),
  SIGN = {f: 'system-ui,sans-serif'},
  pit = shiny({color: '#08080a', roughness: 0.3}, 0.3);
mesh(new THREE.BoxGeometry(W - 0.06, 0.32, 3.18), D.suit.body, 0, 0.18, -0.02, D.u); // the works, under the drawer
mesh(new THREE.BoxGeometry(W, 0.04, 3.32), D.suit.body, 0, D.h - 0.03, 0.06, D.u);
rear(D, 'CD-939', [
  ['LINE OUT', 1, -1.2],
  ['DIGITAL OUT', 1, -0.2]
]);
text('PHLENG', -2.1, 0.68, 0.034, {f: MARK, w: 400, align: 'left'});
quiet(mesh(rb(0.25, 0.25, 0.016, 0.008), pit, -1.9, 0.19, F, D.u));
lamp(D, 'power', -1.97, 0.26, '#3dff6a', 0.012);
named(D, 'power', 'Power', -1.9, 0.135, 0.2, 0.085);
text('POWER', -1.9, 0.135, 0.028);

/* the long window */
quiet(mesh(rb(3.4, 0.68, 0.018, 0.008), pit, -0.008, 0.39, F, D.u));
D.print(-0.85, 0.525, 1.6, 0.3, {on: drawer('cd2', D, -0.85, 0.525, 1.66, 0.335).children[0]}); // printed on the drawer, and goes out with it
text('COMPACT DISC PLAYER   CD-939', -1.62, 0.42, 0.034, {align: 'left'});
text('DIGITAL AUDIO', -0.1, 0.42, 0.03, {align: 'right'});
export const vfd2 = screen(D, 1.6, 0.3, 0.83, 0.545, 1600, 300, 'time', 'Elapsed or remaining time');

/* six narrow keys under the display, and the wide ones below them */
[
  ['rand', 'SHUFFLE', 'Shuffle'],
  ['time', 'DISPLAY', 'Elapsed or remaining time'],
  ['info', 'INFO', 'Show or hide the disc panel'],
  ['fav', '♥', 'Save this song on your own CD'],
  ['prev', '◀◀', 'Previous track. Hold to search back'],
  ['next', '▶▶', 'Next track. Hold to search forward']
].forEach(([n, l, t], i) => {
  const x = 0.146 + i * 0.274;
  named(D, n, t, x, 0.33, 0.262, 0.07);
  text(l, x, 0.33, 0.028, l.length > 2 ? {max: 0.2} : SIGN);
});
[
  ['open', '⏏', 'OPEN/CLOSE', 'Open or close the tray', 0.146, 0.262],
  ['rep', '⟳', 'REPEAT', 'Repeat', 0.42, 0.262],
  ['stop', '■', 'STOP', 'Stop', 0.831, 0.536],
  ['toggle', '▶ / ❚❚', 'PLAY/PAUSE', 'Play or pause', 1.379, 0.536]
].forEach(([n, s, l, t, x, w]) => {
  named(D, n, t, x, 0.17, w, 0.215);
  text(s, x, 0.2, 0.045, SIGN);
  text(l, x, 0.105, 0.025, {max: 0.21});
});
/* ten numbers in a row under the drawer, on a strip of the front's own metal */
quiet(mesh(rb(1.66, 0.215, 0.03, 0.006), D.suit.skin, -0.85, 0.17, F, D.u));
D.print(-0.85, 0.17, 1.64, 0.2, {at: 0.0165});
for (let i = 0; i < 10; i++) {
  const x = -1.585 + i * 0.1633,
    k = named(D, 't' + (i + 1), `Track ${i + 1}`, x, 0.135, 0.105, 0.05);
  k.userData.z = k.position.z += 0.014; // they stand on the strip
  text(i + 1, x, 0.225, 0.032);
}

/* right: the dark eye for a remote control */
quiet(mesh(rb(0.24, 0.17, 0.014, 0.006), pit, 1.91, 0.58, F, D.u));
text('DIGITAL', 2.08, 0.2, 0.034, {f: MARK, w: 400, align: 'right'});
text('4 TIMES OVERSAMPLING', 2.08, 0.125, 0.022, {align: 'right'});
