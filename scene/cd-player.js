// The CD player and its tray
import './equalizer.js';
import * as THREE from 'three';
import {CD, F, LAB, MARK, W} from './config.js';
import {brand, btn, lamp, jack, screen, unit, rear} from './machine-parts.js';
import {act, dark, mesh, quiet, rb, shell, shiny} from './materials.js';
import {canvas, tex} from './textures.js';

/* ---------- CD player, tray on the left, display on the right ---------- */
/* Each CD player has its own drawer; the disc goes to the one that stands in the stack */
export const TRAYS = {};
export let tray, traySock;
export function setPlayer(id) {
  if (tray) tray.position.z = 0;
  [tray, traySock] = TRAYS[id];
}
const TX = -0.98,
  TY = 0.7;
// in silver it is champagne, between two black panels
export const C = unit(CD, false, {
    silver: {
      skin: '#e3e1da',
      body: '#bdbab2',
      key: '#e2dfd7',
      side: shiny({color: '#15130f', metalness: 0.2, roughness: 0.4}, 0.5)
    }
  }),
  cd = C.u;
rear(C, 'CD-257', [
  ['LINE OUT', 1, -1.2],
  ['DIGITAL OUT', 1, -0.2]
]);
brand(C);
mesh(new THREE.BoxGeometry(W - 0.06, 0.5, 3.18), C.suit.body, 0, 0.27, -0.02, cd); // ends just inside the back plate
quiet(mesh(new THREE.BoxGeometry(W - 0.1, 0.02, 3.2), dark, 0, 0.53, 0, cd));
{
  // a plain steel lid, as on a real player: cooling slots at the back and a screw in each corner
  mesh(new THREE.BoxGeometry(W, 0.04, 3.32), C.suit.body, 0, C.h - 0.03, 0.06, cd);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 22; i++)
      quiet(mesh(new THREE.BoxGeometry(0.035, 0.006, 0.3), dark, -1.05 + i * 0.1, C.h - 0.0085, -1.1 + r * 0.42, cd));
  for (const x of [-1.98, 1.98])
    for (const z of [-1.42, 1.5]) {
      quiet(mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.014, 24), C.suit.key, x, C.h - 0.005, z, cd));
      quiet(mesh(new THREE.BoxGeometry(0.055, 0.003, 0.009), dark, x, C.h + 0.003, z, cd)).rotation.y = x + z;
    }
}
C.line(-2.15, 0.36, 0.2, 0.36);
C.line(0.2, 0.36, 0.2, 0);
quiet(mesh(rb(1.66, 0.48, 0.012, 0.004), dark, TX, TY, F, cd));
btn(C, 'power', 'Power', -1.85, 0.2, 0.26, 0.12);
C.label('POWER', -1.85, 0.09, 0.036);
lamp(C, 'power', -1.85, 0.3, '#3dff6a', 0.014);
C.label('4 TIMES OVERSAMPLING', -0.62, 0.25, 0.042, {c: 'gold'});
C.label('CD-257', -0.62, 0.15, 0.085, {c: 'gold', w: 700});
if (window.CDLOGO) {
  // what it plays: the disc logo, printed on the front the way disc players do it
  const m = C.add('logo', new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, opacity: 0}), '#1b1a19'),
    pic = quiet(mesh(new THREE.PlaneGeometry(0.164, 0.1), m, -1.5, 0.185, F + 0.004, cd));
  pic.receiveShadow = false;
  new THREE.TextureLoader().load(window.CDLOGO, t => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    m.map = t;
    m.opacity = 1;
    m.needsUpdate = true;
    pic.scale.x = t.image.width / t.image.height / 1.64;
  });
}
C.label(window.CDLOGO ? '' : 'CD   MP3   FLAC   YOUTUBE', -1.4, 0.185, 0.031);
C.label('COMPATIBLE WITH', window.CDLOGO ? -1.5 : -1.4, 0.27, 0.024);
export const vfd = screen(C, 1.24, 0.46, 0.72, 0.74, 1488, 552, 'time', 'Elapsed or remaining time');
C.label('CUSTOM FILE', 0.12, 1.03, 0.042, {align: 'left'});
C.label('COMPACT DISC PLAYER  PHLENG CD-257', 2.02, 1.04, 0.042, {align: 'right'});
for (let i = 0; i < 20; i++) {
  const x = 1.47 + (i % 5) * 0.098,
    y = 0.91 - ((i / 5) | 0) * 0.115;
  btn(C, 't' + (i + 1), `Track ${i + 1}`, x, y, 0.07, 0.045);
  C.label(i + 1, x, y + 0.05, 0.034);
}
[
  ['rep', 'REPEAT', 'Repeat', 0.91],
  ['time', 'TIME', 'Elapsed or remaining time', 0.74],
  ['info', 'INFO', 'Show or hide the disc panel', 0.57],
  ['rand', 'SHUFFLE', 'Shuffle', 0.4]
].forEach(([n, l, t, y]) => {
  btn(C, n, t, 2.04, y, 0.1, 0.05);
  C.label(l, 2.04, y + 0.062, 0.034);
});
[
  ['open', '⏏', 'Open or close the tray', 0.37, 0.24],
  ['play', '▶', 'Play', 0.7, 0.36],
  ['pause', '❚❚', 'Pause', 1.0, 0.19],
  ['stop', '■', 'Stop', 1.22, 0.19],
  ['prev', '◀◀', 'Previous track. Hold to search back', 1.5, 0.2],
  ['next', '▶▶', 'Next track. Hold to search forward', 1.73, 0.2]
].forEach(([n, l, t, x, w]) => {
  btn(C, n, t, x, 0.16, w, 0.14);
  C.label(l, x, 0.285, 0.05, {f: 'system-ui,sans-serif'});
});
jack(C, 2.03, 0.17);
C.label('PHONES', 2.03, 0.27, 0.034);

/* The drawer of a player: its front, the bed for the disc behind it, and the place where the disc lies */
export function drawer(id, p, x, y, w, h) {
  const g = new THREE.Group(),
    sock = new THREE.Object3D(),
    s = new THREE.Shape(
      [
        [-0.7, -0.8],
        [0.7, -0.8],
        [0.7, 0.76],
        [-0.7, 0.76]
      ].map(p => new THREE.Vector2(...p))
    ),
    hole = new THREE.Path(),
    bed = y + h / 2 - 0.07;
  p.u.add(g);
  act(mesh(rb(w, h, 0.05, 0.01), p.suit.skin, x, y, F + 0.012, g), 'open', 'Open or close the tray');
  hole.absarc(0, -0.02, 0.1, 0, Math.PI * 2, true);
  s.holes.push(hole);
  act(mesh(new THREE.ExtrudeGeometry(s, {depth: 0.03, bevelEnabled: false}), shell, x, bed, 1, g), 'open', 'Close the tray').rotation.x =
    -Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.625, 0.012, 8, 80), dark, x, bed + 0.035, 1.02, g).rotation.x = Math.PI / 2;
  sock.position.set(x, bed + 0.055, 1.02);
  sock.rotation.x = -Math.PI / 2;
  g.add(sock);
  TRAYS[id] = [g, sock];
  return g;
}
drawer('cd', C, TX, TY + 0.015, 1.58, 0.4);
setPlayer('cd');
{
  const g = canvas(1000, 250),
    t = tex(g);
  const front = C.paint;
  C.paint = () => {
    front();
    g.clearRect(0, 0, 1000, 250);
    g.textAlign = 'center';
    g.fillStyle = C.ink;
    g.font = `700 64px ${LAB}`;
    g.lineWidth = 7;
    g.strokeStyle = C.ink;
    for (const r of [34, 11]) {
      g.beginPath();
      g.arc(342, 84, r, 0, 7);
      g.stroke();
    }
    g.lineWidth = 4;
    g.beginPath();
    g.arc(342, 84, 23, -1.3, 0.2);
    g.stroke();
    g.font = `400 34px ${MARK}`;
    g.textAlign = 'left';
    g.fillText('PHLENG', 396, 86);
    g.textAlign = 'center';
    g.font = `600 27px ${LAB}`;
    g.fillText('DIGITAL DISC', 482, 119);
    g.fillText('DISC DRIVE WITH SYNCHRONOUS CLOCK', 500, 172);
    g.fillStyle = C.gold;
    g.font = `600 40px ${LAB}`;
    g.fillText('◇', 90, 110);
    g.fillText('◇', 910, 110);
    t.needsUpdate = true;
  };
  quiet(
    mesh(
      new THREE.PlaneGeometry(1.5, 0.375),
      new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}),
      TX,
      TY + 0.015,
      F + 0.039,
      tray
    )
  );
}
