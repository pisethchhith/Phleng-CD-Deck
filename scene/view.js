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
export const cam = new THREE.PerspectiveCamera(25, 1, 0.1, 700),
  orbit = new OrbitControls(cam, dom);
Object.assign(orbit, {
  enableDamping: true,
  enablePan: false,
  minPolarAngle: 1.2,
  maxPolarAngle: 1.5,
  rotateSpeed: 0.55,
  dampingFactor: 0.06
});
orbit.target.set(0.98, 2.02, 0.1);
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
  };
  box(9, 3, 1, 8, 3, '#ffe9cf', 5);
  box(3, 6, -8, 2, 2, '#ffb566', 7);
  box(2, 7, 8, 3, 4, '#ffe3c4', 3);
  box(18, 1, 0, 2.4, 10, '#fff1de', 2.2);
  box(22, 9, 0, -5, 8, '#8d6b4c', 0.9);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.03).texture;
  scene.environmentIntensity = 0.8;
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
