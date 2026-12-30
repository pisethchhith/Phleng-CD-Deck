// Materials and small helpers every part is built with
import './view.js';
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
export const face = M({color: '#3d3936', metalness: 0.72, roughness: 0.56, map: br, roughnessMap: brR}),
  trim = M({color: '#5a5450', metalness: 0.75, roughness: 0.36});
export const cap = M({color: '#4a4745', metalness: 1, roughness: 0.32, map: tex(spun())}),
  shell = M({color: '#34302d', metalness: 0.5, roughness: 0.55}),
  dark = M({color: '#070707', roughness: 0.5});
export const foot = M({color: '#d2ad79', metalness: 1, roughness: 0.24}),
  silver = M({color: '#c9c5bf', metalness: 1, roughness: 0.3});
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
  caps = [];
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
