// Joins small parts that never move, so a picture takes fewer drawings
import './inspect.js';
import * as THREE from 'three';
import {TRAYS} from './cd-player.js';
import {K, levers} from './machine-parts.js';
import {caps, hits, pressers, rockers} from './materials.js';
import {spk} from './speakers.js';
import {MACHINES} from './stack.js';
import {panes, rack} from './storage-box.js';

/* Hundreds of small parts never move by themselves: feet, panels, screws, tiles. Those of one material are joined into one shape, so a picture takes far fewer drawings. */
export function still2one(root) {
  const moves = new Set([
      ...hits,
      ...pressers,
      ...caps,
      ...rockers,
      ...Object.values(K).flat(),
      ...levers.map(x => x.l),
      ...Object.values(TRAYS).map(t => t[0]),
      ...panes,
      ...spk.flatMap(k => k.moving.flatMap(m => [m.c, ...(m.layers || [m]).map(l => l.edge)])).filter(Boolean)
    ]),
    by = new Map(),
    inv = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  inv.copy(root.matrixWorld).invert();
  const walk = o => {
    if (moves.has(o)) return;
    if (
      o.isMesh &&
      !o.isInstancedMesh &&
      !Array.isArray(o.material) &&
      !o.material.transparent &&
      o.visible &&
      !o.userData.pic &&
      o.geometry.attributes.uv &&
      !o.geometry.morphAttributes.position
    ) {
      const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join();
      by.has(k) ? by.get(k).push(o) : by.set(k, [o]);
    }
    o.children.forEach(walk);
  };
  walk(root);
  for (const l of by.values()) {
    if (l.length < 2 || l.includes(root) || l.some(o => o.children.length)) continue;
    const g = new THREE.BufferGeometry(),
      shapes = l.map(o =>
        (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
          new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)
        )
      );
    for (const [k, n] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2]
    ]) {
      const a = new Float32Array(shapes.reduce((t, x) => t + x.attributes[k].array.length, 0));
      let at = 0;
      for (const x of shapes) {
        a.set(x.attributes[k].array, at);
        at += x.attributes[k].array.length;
      }
      g.setAttribute(k, new THREE.BufferAttribute(a, n));
    }
    const m = new THREE.Mesh(g, l[0].material);
    Object.assign(m, {castShadow: l[0].castShadow, receiveShadow: l[0].receiveShadow, renderOrder: l[0].renderOrder});
    root.add(m);
    l.forEach(o => o.removeFromParent());
    shapes.forEach(x => x.dispose());
  }
  return root;
}
for (const g of [...Object.values(MACHINES).map(m => m.u), rack, ...spk.map(k => k.u)]) still2one(g);
