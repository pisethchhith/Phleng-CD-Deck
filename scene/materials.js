// Materials and small helpers every part is built with
import {gleam} from './view.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {brushed, canvas, grain, spun, tex} from './textures.js';

/* ---------- materials ---------- */
export const metalG = brushed(),
  br = tex(metalG),
  brR = tex(metalG, false),
  white = (() => {
    const g = canvas(2, 2);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 2, 2);
    return tex(g);
  })();
export const M = o => {
  if (o.iridescence || o.clearcoat >= 0.8) return new THREE.MeshPhysicalMaterial(o);
  const {clearcoat, clearcoatRoughness, iridescenceIOR, ...p} = o;
  return new THREE.MeshStandardMaterial(p);
}; // the costly material only where its gloss shows; every extra kind takes the graphics card time to prepare
/* A material that reflects the room in front of it, `k` times as bright */
export const shiny = (o, k = 1) => M({...o, envMap: gleam, envMapIntensity: k});
/* Glass before a display: it adds only what it reflects, so the display behind it keeps its light */
export const glass = shiny({color: '#000', roughness: 0.2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}, 0.45);
export const face = shiny({color: '#3d3936', metalness: 0.78, roughness: 0.34, map: br, roughnessMap: brR}, 0.8),
  trim = shiny({color: '#5a5450', metalness: 0.8, roughness: 0.28});
export const cap = shiny({color: '#4a4745', metalness: 1, roughness: 0.26, map: tex(spun())}),
  shell = shiny({color: '#34302d', metalness: 0.6, roughness: 0.42}),
  dark = M({color: '#070707', roughness: 0.5});
export const foot = shiny({color: '#d2ad79', metalness: 1, roughness: 0.2}),
  silver = shiny({color: '#c9c5bf', metalness: 1, roughness: 0.28}, 0.55);
export const rose = M({map: tex(grain('#6d2a18', '#260a05', '#b05a33')), roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.12}),
  oak = M({map: tex(grain('#a8713f', '#6b3f1d', '#d9a56a')), roughness: 0.55, clearcoat: 0.2});
export const acrylic = M({
  color: '#dfe9ea',
  roughness: 0.04,
  transparent: true,
  opacity: 0.13,
  clearcoat: 1,
  depthWrite: false,
  side: THREE.DoubleSide
});

export const hits = [],
  pressers = [],
  lamps = {},
  caps = [],
  rockers = [];
export const mesh = (g, m, x, y, z, p) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
};
export const rb = (w, h, d, r = 0.015) => new RoundedBoxGeometry(w, h, d, 3, r),
  quiet = o => {
    o.castShadow = false;
    return o;
  };
export const act = (o, name, tip) => {
  Object.assign(o.userData, {act: name, tip});
  hits.push(o);
  return o;
};
