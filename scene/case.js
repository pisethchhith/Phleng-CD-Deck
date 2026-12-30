// The jewel case you take out, and the disc in it
import './storage-box.js';
import * as THREE from 'three';
import {mirrorDisc} from './disc-shine.js';
import {act, M, mesh, quiet, rb, white} from './materials.js';
import {canvas, tex} from './textures.js';
import {scene} from './view.js';

/* ---------- the jewel case in your hands ---------- */
export const CW = 1.42,
  CH = 1.25;
export const clear = M({
    color: '#8fa3a6',
    roughness: 0.06,
    transparent: true,
    opacity: 0.05,
    clearcoat: 0.6,
    depthWrite: false,
    side: THREE.DoubleSide
  }),
  rim = M({color: '#8fa6aa', roughness: 0.12, transparent: true, opacity: 0.62, clearcoat: 1});
export const glassM = M({color: '#dfeaec', roughness: 0.08, transparent: true, opacity: 0.13, clearcoat: 0.6, depthWrite: false}),
  strip = M({color: '#dde6e6', roughness: 0.25, clearcoat: 1}),
  paper = (own = 0.8, t = white) =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setScalar(1 - own),
      emissive: new THREE.Color().setScalar(own),
      roughness: 0.85,
      envMapIntensity: 0.4,
      map: t,
      emissiveMap: t,
      toneMapped: false
    }); // print keeps its own colours: only a little of the room's light and shadow falls on it. It starts with a blank picture, so real ones need no new preparation
export const box = new THREE.Group();
scene.add(box);
box.visible = false;
const frame = (p, z, d) => {
  for (const s of [-1, 1]) {
    mesh(rb(CW, 0.028, d, 0.008), rim, 0, s * (CH / 2 - 0.014), z, p);
    mesh(rb(0.028, CH, d, 0.008), rim, s * (CW / 2 - 0.014), 0, z, p);
  }
  for (const x of [-0.36, 0.05, 0.46])
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.1, 0.022, d + 0.004), strip, x, s * (CH / 2 - 0.012), z, p);
};
frame(box, 0.025, 0.05);
export const backM = paper(),
  frontM = paper(),
  spineM = paper(),
  inlayM = paper(),
  insideM = paper(); // a real case is 142 x 125 mm: tray card 138 x 118, booklet 120 x 119, disc 120
mesh(new THREE.PlaneGeometry(1.38, 1.18), backM, 0, 0, -0.002, box).rotation.y = Math.PI;
mesh(new THREE.PlaneGeometry(0.09, 1.2), spineM, -CW / 2 - 0.002, 0, 0.05, box).rotation.y = -Math.PI / 2;
mesh(new THREE.PlaneGeometry(1.38, 1.18), inlayM, 0, 0, 0.006, box); // the inside of the tray card, seen through the clear tray and through the hinge strip
quiet(mesh(new THREE.PlaneGeometry(1.24, 1.19), glassM, 0.075, 0, 0.04, box));
for (const x of [-0.688, -0.566]) mesh(new THREE.BoxGeometry(0.012, 1.19, 0.036), rim, x, 0, 0.026, box);
mesh(new THREE.TorusGeometry(0.612, 0.009, 8, 96), rim, 0.055, 0, 0.042, box);
mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 32).rotateX(Math.PI / 2), rim, 0.055, 0, 0.055, box);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  mesh(new THREE.BoxGeometry(0.012, 0.055, 0.012), strip, 0.055 + Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0.078, box).rotation.z =
    a - Math.PI / 2;
}
export const boxSock = new THREE.Object3D();
boxSock.position.set(0.055, 0, 0.054);
box.add(boxSock);
export const lid = new THREE.Group(),
  inn = new THREE.Group();
lid.position.set(-CW / 2, 0, 0.055);
inn.position.x = CW / 2;
box.add(lid);
lid.add(inn);
frame(inn, 0.025, 0.05);
mesh(new THREE.PlaneGeometry(1.205, 1.19), frontM, 0.035, 0, 0.042, inn);
mesh(new THREE.PlaneGeometry(1.205, 1.19), insideM, 0.035, 0, 0.04, inn).rotation.y = Math.PI;
quiet(mesh(new THREE.PlaneGeometry(CW - 0.02, CH - 0.02), clear, 0, 0, 0.051, inn));
box.traverse(o => o.isMesh && act(o, 'case', 'Pick it up and look around'));

/* ---------- disc ---------- */
export const disc = new THREE.Group();
scene.add(disc);
disc.visible = false;
export const discM = mirrorDisc(),
  plainM = M({color: '#d2d2d2', roughness: 0.5, clearcoat: 0.3});
export let discFace, shinyM;
const hubM = M({color: '#cfdadd', roughness: 0.1, transparent: true, opacity: 0.5, side: THREE.DoubleSide});
export const labelM = M({map: white, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.25, iridescenceIOR: 1.5});
{
  const g = canvas(512, 512),
    c = g.createConicGradient(0.5, 256, 256);
  ['#d5dadd', '#eef1f2', '#b7d6ef', '#bfe8c9', '#f0e6a8', '#f3bcae', '#d9c3e6', '#dfe4e6', '#c3cacd', '#d5dadd']
    .flatMap((q, i) => [
      [i / 18, q],
      [0.5 + i / 18, q]
    ])
    .sort((p, q) => p[0] - q[0])
    .forEach(([t, q]) => c.addColorStop(Math.min(1, t), q));
  g.fillStyle = c;
  g.fillRect(0, 0, 512, 512);
  const ring = new THREE.RingGeometry(0.112, 0.592, 96);
  mesh(new THREE.RingGeometry(0.075, 0.6, 96), hubM, 0, 0, 0.003, disc);
  discFace = mesh(ring, discM, 0, 0, 0.008, disc);
  mesh(ring, (shinyM = M({map: tex(g), metalness: 1, roughness: 0.16})), 0, 0, -0.002, disc).rotation.y = Math.PI;
  mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.01, 96, 1, true).rotateX(Math.PI / 2), rim, 0, 0, 0.003, disc);
  quiet(mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), 0, 0, 0.05, disc)); // the hole can be held too
  disc.traverse(o => o.isMesh && act(o, 'disc', 'Drag the disc, or click it'));
}
