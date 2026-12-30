// What both rooms are built with: walls, frames, the cabinet, leaves, cushions, soft shadows, polished floors
import {setMap, size} from './camera.js';
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {CELLS, RX} from './config.js';
import {built} from './index.js';
import {looking} from './inspect.js';
import {act, M, rb, white} from './materials.js';
import {SD, spk, SW} from './speakers.js';
import {canvas, relief, tex} from './textures.js';
import {cam, high, orbit, renderer, scene, setStill, settle, wakeUp} from './view.js';

/* ---------- rooms ---------- */
export function indoors() {
  // a room with a glass wall and a ceiling keeps the camera on this side of both, at any zoom
  const [left, top] = size.room?.inside || [-1e9, 1e9],
    d = Math.max(1, cam.position.distanceTo(orbit.target));
  orbit.minPolarAngle = Math.max(1.2, Math.acos(Math.min(1, (top - orbit.target.y) / d)));
  orbit.minAzimuthAngle = Math.max(size.right ?? -0.4, -Math.asin(Math.min(1, (orbit.target.x - left) / d)));
}
export const reliefs = {},
  wrapT = (t, x, y) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(x, y);
    return t;
  },
  BACK = -3.1,
  FL = -4.75,
  MID = 1,
  R = Math.random,
  tint = new THREE.Color(),
  rough = (kind, x, y, k) => ({bumpMap: wrapT(tex((reliefs[kind] ??= relief(kind)), false), x, y), bumpScale: k}),
  lathe = (pts, n = 72) =>
    new THREE.LatheGeometry(
      pts.map(p => new THREE.Vector2(...p)),
      n
    ); // back wall, floor, middle of the cabinet
export const shell3 = () => {
  const H = new THREE.Group();
  scene.add(H);
  return {
    H,
    put: (g, m, x, y, z, p = H) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      p.add(o);
      return o;
    }
  };
};
const wall = [],
  frames = [],
  matM = M({color: '#efe8da', roughness: 0.95});
export function hang(i, g) {
  // a picture of your own, fitted into its mat whole, nothing cut off
  wall[i] = g;
  const p = frames[i];
  if (!p) return;
  const k = Math.min(2.2 / g.canvas.width, 2.55 / g.canvas.height);
  setMap(p.material, tex(g));
  p.scale.set(g.canvas.width * k, g.canvas.height * k, 1);
  p.visible = true;
  setStill('');
  wakeUp();
}
export function framed(H, put, i, lath, x, y, z) {
  // until a picture is hung, only the mat is in it
  const f = new THREE.Group(),
    w = 2.95,
    h = 3.3;
  f.position.set(x, y, z);
  H.add(f);
  for (const s of [-1, 1]) {
    put(new THREE.BoxGeometry(0.09, h, 0.14), lath, (s * (w - 0.09)) / 2, 0, 0.07, f);
    put(new THREE.BoxGeometry(w - 0.18, 0.09, 0.14), lath, 0, (s * (h - 0.09)) / 2, 0.07, f);
  }
  act(put(new THREE.PlaneGeometry(w - 0.16, h - 0.16), matM, 0, 0, 0.04, f), 'frame:' + i, 'Click to hang your own picture');
  const p = (frames[i] = put(new THREE.PlaneGeometry(1, 1), M({map: white, roughness: 0.9}), 0, 0, 0.055, f));
  p.castShadow = p.visible = false;
  if (wall[i]) hang(i, wall[i]);
  return f;
}
/* The cabinet: 12 wide, open at both sides for CDs, an amplifier shelf in the middle over three drawers or two doors */
export function credenza(put, wood, inner, doors) {
  const CWD = 12.2,
    CHT = 3.15,
    D0 = -2.35,
    D1 = 2.35,
    DP = D1 - D0,
    ZC = (D0 + D1) / 2,
    t = 0.16,
    bay = 4.05,
    plank = (w, h, d, x, y, z, m = wood) => put(rb(w, h, d, 0.025), m, x, y, z);
  plank(CWD, t, DP, MID, -t / 2, ZC);
  plank(CWD, t, DP, MID, -CHT + t / 2, ZC);
  for (const s of [-1, 1]) {
    plank(t, CHT - t * 2, DP, MID + (s * (CWD - t)) / 2, -CHT / 2, ZC);
    plank(t * 0.8, CHT - t * 2, DP - 0.1, MID + s * (CWD / 2 - bay - t), -CHT / 2, ZC - 0.05);
  }
  put(new THREE.BoxGeometry(CWD - 0.2, CHT - 0.2, 0.06), inner, MID, -CHT / 2, D0 + 0.06);
  const DW = CWD - bay * 2 - t * 3;
  plank(DW, t * 0.7, DP - 0.1, MID, -0.82, ZC - 0.05);
  if (doors) {
    for (const s of [-1, 1]) {
      plank(DW / 2 - 0.05, CHT - t * 2 - 0.72, 0.12, MID + (s * DW) / 4, -(CHT - t + 0.88) / 2 + 0.02, D1 - 0.1);
      put(
        new THREE.CylinderGeometry(0.075, 0.075, 0.08, 24).rotateX(Math.PI / 2),
        M({color: '#b98a4a', metalness: 0.9, roughness: 0.3}),
        MID + s * 0.16,
        -1.85,
        D1 - 0.02
      );
    }
  } else
    for (let i = 0; i < 3; i++) {
      const h = (CHT - t * 2 - 0.74) / 3,
        y = -0.88 - h * (i + 0.5);
      plank(DW - 0.05, h - 0.04, 0.12, MID, y, D1 - 0.1);
      put(rb(0.62, 0.1, 0.05, 0.02), M({color: '#2a1508', roughness: 0.5}), MID, y, D1 - 0.02);
    }
  for (const s of [-1, 1]) {
    for (const z of [D0 + 0.5, D1 - 0.5]) {
      const l = put(new THREE.CylinderGeometry(0.17, 0.095, -FL - CHT + 0.06, 20), wood, MID + s * (CWD / 2 - 1.15), (FL - CHT) / 2, z);
      l.rotation.z = s * 0.13;
    }
  }
  plank(CWD - 1.9, 0.2, 0.16, MID, -CHT - 0.1, D1 - 0.5);
  plank(CWD - 1.9, 0.2, 0.16, MID, -CHT - 0.1, D0 + 0.5);
  // compartments for CDs on both sides: a shelf, a divider and a back just behind the cases
  for (const s of [0, 2]) {
    const x = CELLS[s];
    plank(3.99, 0.1, DP - 0.12, x + 1.993, -1.575, ZC - 0.06);
    plank(0.1, CHT - t * 2, DP - 0.12, CELLS[s + 1] - 0.05, -CHT / 2, ZC - 0.06);
    put(new THREE.BoxGeometry(3.99, CHT - t * 2, 0.05), inner, x + 1.993, -CHT / 2, 0.72);
  }
}
/* Leaves are cut from an outline and bent a little; `points` are bezier pieces from the stalk round to it again. The surface runs along the veins, from the midrib out to the edge, so it bends smoothly */
export function leaf(points, bend = 0.3, fine = 8, K = 4) {
  const o = new THREE.Shape();
  points.forEach((p, i) => (i ? o.bezierCurveTo(...p) : o.moveTo(...p)));
  const ring = o.getPoints(fine),
    n = ring.length,
    top = Math.max(...ring.map(p => p.y)),
    low = Math.min(...ring.map(p => p.y)),
    wide = Math.max(...ring.map(p => p.x)),
    P = [],
    U = [],
    I = [];
  for (let k = K; k >= 0; k--)
    for (const p of ring) {
      const m = Math.min(top, Math.max(0, p.y - Math.abs(p.x) * 0.45)),
        x = (p.x * k) / K,
        y = m + ((p.y - m) * k) / K,
        ax = Math.abs(x);
      P.push(x, y, ax * 0.3 - ax * ax * 0.22 - y * y * bend + Math.sin(y * 11) * ax * 0.06);
      U.push((x / wide + 1) / 2, (y - low) / (top - low));
    } // the outer edge comes first: `edge` points of it are tested against the furniture
  for (let k = 0; k < K; k++)
    for (let i = 0; i < n - 1; i++) {
      const a = k * n + i,
        c = a + n;
      I.push(a, a + 1, c, a + 1, c + 1, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  if (g.attributes.normal.array.reduce((t, v, i) => (i % 3 === 2 ? t + v : t), 0) < 0) {
    g.setIndex(I.reverse());
    g.computeVertexNormals();
  }
  g.userData.edge = n;
  return g;
}
/* Upholstery: a block with round edges whose sides swell like filled cushions, with a few soft creases */
export function cushion(w, h, d, r, puff = 0.1) {
  const N = 28,
    g = new THREE.BoxGeometry(w, h, d, N, N, N),
    P = g.attributes.position,
    half = [w / 2, h / 2, d / 2],
    p = new THREE.Vector3(),
    c = new THREE.Vector3(),
    seed = R() * 9;
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    const u = p.toArray().map((v, a) => v / half[a]),
      at = u.map(v => 1 - Math.abs(v) ** 2.5);
    c.set(...p.toArray().map((v, a) => Math.max(r - half[a], Math.min(half[a] - r, v))));
    p.sub(c);
    if (p.lengthSq()) p.normalize();
    const n = p.clone();
    p.multiplyScalar(r).add(c);
    const swell = Math.abs(n.x) * at[1] * at[2] + Math.abs(n.y) * at[0] * at[2] + Math.abs(n.z) * at[0] * at[1];
    p.addScaledVector(n, swell * (puff + 0.012 * Math.sin(p.x * 5 + p.z * 3 + seed) + 0.008 * Math.sin(p.z * 9 - p.y * 7 + seed)));
    P.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  const at = new Map(),
    Nn = g.attributes.normal,
    key3 = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e3)).join();
  for (let i = 0; i < P.count; i++) {
    const k = key3(i);
    at.has(k) || at.set(k, new THREE.Vector3());
    at.get(k).add(p.fromBufferAttribute(Nn, i));
  }
  for (let i = 0; i < P.count; i++) {
    p.copy(at.get(key3(i))).normalize();
    Nn.setXYZ(i, p.x, p.y, p.z);
  }
  return g; // the six sides share their edges, so no line shows between them
}
/* The dark where a thing stands on another: light from the room does not reach in there */
const nearT = (() => {
  const g = canvas(128, 128),
    I = g.createImageData(128, 128),
    e = v => {
      const q = Math.min(1, (1 - Math.abs(v / 63.5 - 1)) * 2.2);
      return q * q * (3 - 2 * q);
    };
  for (let i = 0; i < 128 * 128; i++) I.data[i * 4 + 3] = 255 * e(i % 128) * e((i / 128) | 0);
  g.putImageData(I, 0, 0);
  return tex(g);
})();
export function under(p, x, y, z, w, d, k = 0.6, stand) {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: nearT,
      transparent: true,
      opacity: k,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    })
  );
  o.position.set(x, y, z);
  if (!stand) o.rotation.x = -Math.PI / 2;
  p.add(o);
  return o;
}
under(scene, 0, 0.006, 0.05, 5.3, 4.5, 0.7);
under(scene, RX, 0.006, 0.72, 2.1, 2.1, 0.4);
for (const k of spk) under(scene, k.u.position.x, 0.006, k.u.position.z, SW * 1.6, SD * 1.5, 0.6).rotation.z = k.u.rotation.y;
/* A polished floor: the room is drawn once more from below it, and its material shows that picture blurred, stronger the flatter you look at it */
export const floors = {};
export function polish(floor, id, k, blur) {
  if (!high) return;
  const mirror = new Reflector(floor.geometry, {textureWidth: 1024, textureHeight: 512, multisample: 0}),
    T = mirror.getRenderTarget().texture;
  T.generateMipmaps = true;
  T.minFilter = THREE.LinearMipmapLinearFilter;
  floors[id] = {floor, mirror};
  floor.material.onBeforeCompile = s => {
    s.uniforms.mir = {value: T};
    s.uniforms.mirM = mirror.material.uniforms.textureMatrix;
    s.uniforms.mirK = floors[id].k = {value: k};
    s.vertexShader = s.vertexShader.replace(
      'void main() {',
      'uniform mat4 mirM; varying vec4 vMir; void main() { vMir = mirM * vec4(position, 1.);'
    );
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform sampler2D mir; uniform float mirK; varying vec4 vMir; void main() {')
      .replace(
        '#include <opaque_fragment>',
        `{ vec2 q = vMir.xy / vMir.w + normal.xz * .012; vec3 m = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + .5) / 12.); m += min(texture2D(mir, q + vec2(cos(a), sin(a) * 2.) * r * ${blur.toFixed(4)}, 1.5).rgb, vec3(3.)); } float f = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight += m / 12. * mirK * (.12 + .88 * f) * (1.15 - roughnessFactor); }\n#include <opaque_fragment>`
      );
  };
}
/* Draws everything once, also what is outside the picture or still hidden, such as the blur of a bass cone. What the graphics card has never drawn costs it a moment you would feel when you turn your head.
   A few things at a time, with pictures in between */
export async function seeAll(draw, some = 1e9, of = scene) {
  const l = [],
    away = Object.values(built).filter(r => !r.visible); // the other room
  of.traverse(o => {
    if (!o.isMesh) return;
    const up = [];
    for (let p = o; p; p = p.parent) up.push(p);
    if (!up.some(p => away.includes(p))) l.push([o, up.filter(p => !p.visible)]);
  });
  while (l.length) {
    const now = l.splice(0, some).map(([o, hidden]) => [o, o.frustumCulled, hidden]);
    for (const [o, , hidden] of now) {
      o.frustumCulled = false;
      for (const p of hidden) p.visible = true;
    }
    draw();
    for (const [o, was, hidden] of now) {
      o.frustumCulled = was;
      for (const p of hidden) p.visible = false;
    }
    draw(); // and at once again as it should be, so nothing flashes
    if (l.length) await new Promise(r => setTimeout(r, 40));
  }
}
export let mirrored = '';
/* The same for the floor's reflection: once for the room, and for every CD that is put on the shelf later */
export const seeInMirror = of =>
  floors[size.id]?.ready &&
  seeAll(
    () => {
      mirrored = '';
      reflectRoom();
    },
    8,
    of
  );
/* The reflection needs every material a second time. That takes seconds, so it is done beside the picture that is already there, and the floor shines a moment later */
export function startMirror() {
  const f = floors[size.id];
  if (!f || f.asked) return;
  f.asked = true;
  renderer.setRenderTarget(f.mirror.getRenderTarget());
  const made = renderer.compileAsync(scene, cam);
  renderer.setRenderTarget(null);
  made
    .catch(() => {})
    .then(() => {
      f.ready = true;
      seeInMirror();
      wakeUp();
    });
}
export function reflectRoom() {
  const f = high && built[size.id] && floors[size.id];
  if (!f?.ready || looking()) return; // behind the shade nobody sees the floor shine
  cam.updateMatrixWorld();
  const now = size.id + cam.matrixWorld.elements.join() + cam.fov + cam.aspect;
  if (now === mirrored && settle !== 1) return;
  mirrored = now;
  f.floor.updateMatrixWorld();
  f.mirror.matrixWorld.copy(f.floor.matrixWorld);
  f.floor.visible = false;
  f.mirror.onBeforeRender(renderer, scene, cam);
  f.floor.visible = true;
} // only when the view has moved, and once after things in it have come to rest

// other files change these through a function, as an import can only be read
export const setMirrored = v => (mirrored = v);
