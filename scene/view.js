// The renderer, the camera and the lamps
import './disc-shine.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

export const stage = document.getElementById('stage'),
  on = {}; // `on`: what the app does when something in the scene is used; main code fills it in
export const renderer = new THREE.WebGLRenderer({antialias: true});
export let high = matchMedia('(pointer:fine)').matches && renderer.capabilities.maxTextureSize >= 8192; // the finest picture on a computer; phones, and computers that can't keep up, get the plain one
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.debug.checkShaderErrors = !!window.PHLENG_DEBUG;
/* asking after each one makes the first picture wait for the graphics card */ renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
export const dom = renderer.domElement;
dom.tabIndex = 0;
dom.setAttribute('role', 'img');
dom.setAttribute(
  'aria-label',
  '3D CD player, equalizer, amplifier and CD storage box. Every control is also available as a button on the page.'
);
stage.prepend(dom);

export const calm2 = matchMedia('(prefers-reduced-motion:reduce)').matches;
export let still = '',
  settle = 0,
  awake = 0,
  ready = false;
export const wakeUp = (n = 40) => {
  awake = Math.max(awake, n);
};
export const scene = new THREE.Scene();
scene.background = new THREE.Color('#2a180e');
export const cam = new THREE.PerspectiveCamera(25, 1, 0.5, 700),
  orbit = new OrbitControls(cam, dom);
Object.assign(orbit, {
  enableDamping: true,
  enablePan: false,
  minPolarAngle: 1.2,
  maxPolarAngle: 1.5,
  rotateSpeed: 0.95,
  dampingFactor: 0.12,
  mouseButtons: {LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE}
});
orbit.target.set(0.98, 2.02, 0.1);
/* What the shiny things of the hi-fi see of the room in front of them, where you are: a window with its cross, a lamp and the ceiling. Made once, so it costs nothing afterwards */
export let gleam;
{
  const env = new THREE.Scene();
  env.background = new THREE.Color('#1d1510');
  const box = (w, h, x, y, z, c, k) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
    return m;
  };
  const made = blur => new THREE.PMREMGenerator(renderer).fromScene(env, blur).texture;
  box(9, 3, 1, 8, 3, '#ffe9cf', 5);
  const side = box(3, 6, -8, 2, 2, '#ffb566', 7);
  box(2, 7, 8, 3, 4, '#ffe3c4', 3);
  const strip = box(18, 1, 0, 2.4, 10, '#fff1de', 2.2);
  box(22, 9, 0, -5, 8, '#8d6b4c', 0.9);
  scene.environment = made(0.03);
  scene.environmentIntensity = 0.8;
  env.remove(strip);
  side.material.color.multiplyScalar(0.35); // softer, or it covers a display you hold
  /* you look down on the decks, so their fronts reflect the lower half of the room behind you: tall window doors, narrow enough that an edge of one always lies across a front. The lids reflect the wall */
  for (let x = -7.6; x < 9; x += 3.1) {
    const y = -0.6;
    box(0.5, 9, x, y, 9, '#ffe9d0', 3.4).rotation.z = 0.16;
    box(0.14, 9, x + 0.48, y, 9, '#ffe9d0', 2).rotation.z = 0.16;
  }
  box(24, 9, 0, 3, -9, '#a34a26', 0.45).lookAt(0, 3, 0);
  for (const x of [-3, 0, 3]) box(2.2, 2.2, x, 4.4, -8.8, '#f3e6cf', 0.9).lookAt(x, 4.4, 0);
  gleam = made(0.004);
}
export const key = new THREE.DirectionalLight('#ffe6c6', 2.1);
key.position.set(4.5, 9, 7);
key.castShadow = true;
/* `quick`: while decks move. The fine shadow takes most of the time of a picture (14 ms against 70 to 130, measured) */
export const shadows = quick => {
  const n = high && !quick ? 6144 : 2048;
  key.shadow.radius = high ? n / 614 : 5; // equally soft at both sizes
  if (key.shadow.map && key.shadow.mapSize.x === n) return;
  key.shadow.mapSize.setScalar(n);
  key.shadow.map?.dispose();
  key.shadow.map = null;
};
shadows();
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, {left: -16, right: 16, top: 9, bottom: -9, near: 1, far: 30});
export const lampL = new THREE.PointLight('#ffa24a', 60, 0, 1.8);
lampL.position.set(-5, 4, -1.5);
scene.add(key, lampL);
export const wash = new THREE.DirectionalLight('#ffffff', 0);
wash.position.set(0, 3, 9);
scene.add(wash);

// other files change these through a function, as an import can only be read
export const setHigh = v => (high = v);
export const setStill = v => (still = v);
export const setSettle = v => (settle = v);
export const setAwake = v => (awake = v);
export const setReady = v => (ready = v);
