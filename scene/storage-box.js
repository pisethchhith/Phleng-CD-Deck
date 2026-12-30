// The glass and wood box for CDs, and the place of every CD in it and in the cabinet
import './speakers.js';
import * as THREE from 'three';
import {BOX, CELL, CELLS, PER, RX} from './config.js';
import {acrylic, mesh, oak, quiet, rb} from './materials.js';
import {scene} from './view.js';

export const rack = new THREE.Group();
scene.add(rack);
for (const y of [0.05, 1.49, 2.93]) mesh(rb(1.68, 0.1, 1.6, 0.03), oak, RX, y, 0.72, rack);
export const panes = [];
for (const y of [0.77, 2.21]) {
  for (const s of [-1, 1]) panes.push(quiet(mesh(new THREE.BoxGeometry(0.025, 1.34, 1.5), acrylic, RX + s * 0.8, y, 0.72, rack)));
  panes.push(quiet(mesh(new THREE.BoxGeometry(1.6, 1.34, 0.025), acrylic, RX, y, -0.03, rack)));
}
/* Places 0 to 23 are the storage box; 120 more follow in the cabinet under it: two rows of four compartments, 15 CDs in each */
export const slotPos = i => {
  if (i < BOX) return new THREE.Vector3(RX - 0.69 + (i % PER) * 0.125, ((i / PER) | 0) % 2 ? 0.73 : 2.17, 0.74);
  const k = i - BOX,
    c = (k / CELL) | 0;
  return new THREE.Vector3(CELLS[c % 4] + 0.06 + (k % CELL) * 0.125, c < 4 ? -0.9 : -2.365, 1.5);
};
export let slots = [];

// other files change these through a function, as an import can only be read
export const setSlots = v => (slots = v);
