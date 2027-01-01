// The CD storage places inside the desk cabinet (the glass box on top was removed)
import './speakers.js';
import * as THREE from 'three';
import {BOX, CELL, CELLS} from './config.js';
import {act, quiet} from './materials.js';
import {scene} from './view.js';

export const rack = new THREE.Group();
scene.add(rack);
export const panes = [];
/* All CDs live in the desk cabinet: two rows of four compartments, 15 CDs in each (120 places) */
export const slotPos = i => {
  const k = i < BOX ? i : i - BOX,
    c = (k / CELL) | 0;
  return new THREE.Vector3(CELLS[c % 4] + 0.06 + (k % CELL) * 0.125, c < 4 ? -0.9 : -2.365, 1.5);
};
export const cellView = c => {
  const x = CELLS[c % 4] + 0.94,
    y = c < 4 ? -0.9 : -2.365;
  return [3.4, 2.2, y, 2.2, 25, x];
};
/* Clicking an empty spot in any cabinet box zooms cleanly into it (behind the CDs so spines still click directly) */
const cellGeo = new THREE.PlaneGeometry(1.9, 1.4),
  cellM = new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false});
for (let c = 0; c < 8; c++) {
  const x = CELLS[c % 4] + 0.94,
    y = c < 4 ? -0.9 : -2.365,
    o = new THREE.Mesh(cellGeo, cellM);
  o.position.set(x, y, 1.05);
  rack.add(quiet(act(o, 'cell:' + c, 'Zoom to this CD compartment')));
}
export let slots = [];

// other files change these through a function, as an import can only be read
export const setSlots = v => (slots = v);
