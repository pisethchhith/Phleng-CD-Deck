// The Modern room
import {town} from './town.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {M, rb} from './materials.js';
import {still2one} from './merge.js';
import {plant} from './plants.js';
import {BACK, credenza, cushion, FL, framed, leaf, MID, polish, rough, shell3, under, wrapT} from './room-parts.js';
import {boardsArt, grain, leafArt, rugArt, tex} from './textures.js';

/* Modern: a warm living room. The hi-fi stands on a walnut cabinet for CDs, between two plants, under three framed pictures */
export function buildModern() {
  const {H, put} = shell3();
  const walnut = M({map: tex(grain('#7d4c29', '#3f2210', '#b0774a')), roughness: 0.46, clearcoat: 0.35}),
    inner = M({map: walnut.map, color: '#6d5444', roughness: 0.7}),
    black = M({color: '#141312', roughness: 0.5}),
    cream = M({color: '#d8cbb6', roughness: 0.95});
  const WIN = [-9.75, 1.5, -5.75, 9.5],
    [wx0, wy0, wx1, wy1] = WIN,
    wcx = (wx0 + wx1) / 2,
    wcy = (wy0 + wy1) / 2,
    ww = wx1 - wx0,
    wh = wy1 - wy0,
    paint = '#6e3a20',
    skirt = M({color: '#5f301a', roughness: 0.6}); // the window: left, bottom, right, top
  const flat = new THREE.Shape(
    [
      [MID - 22, FL],
      [MID + 22, FL],
      [MID + 22, FL + 70],
      [MID - 22, FL + 70]
    ].map(p => new THREE.Vector2(...p))
  );
  flat.holes.push(
    new THREE.Path(
      [
        [wx0, wy0],
        [wx0, wy1],
        [wx1, wy1],
        [wx1, wy0]
      ].map(p => new THREE.Vector2(...p))
    )
  );
  put(new THREE.ShapeGeometry(flat), M({color: paint, roughness: 0.93, ...rough('plaster', 1 / 7, 1 / 7, 1.2)}), 0, 0, BACK).castShadow =
    false;
  put(rb(44, 0.42, 0.1, 0.03), skirt, MID, FL + 0.21, BACK + 0.05);
  for (const [x, a] of [
    [-13.4, 1],
    [17.6, -1]
  ]) {
    put(
      new THREE.PlaneGeometry(100, 70),
      M({color: paint, roughness: 0.93, ...rough('plaster', 100 / 7, 10, 1.2)}),
      x,
      FL + 35,
      BACK + 50
    ).rotation.y = (a * Math.PI) / 2;
    put(new THREE.PlaneGeometry(100, 0.42), skirt, x + a * 0.04, FL + 0.21, BACK + 50).rotation.y = (a * Math.PI) / 2;
  }
  const planks = wrapT(tex(boardsArt()), 3, 10),
    floor = put(new THREE.PlaneGeometry(44, 100), M({map: planks, bumpMap: planks, bumpScale: 1.5, roughness: 0.4}), MID, FL, BACK + 50);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  polish(floor, 'modern', 0.55, 0.012);
  const rug = put(
    new RoundedBoxGeometry(13.2, 0.07, 5.4, 2, 0.03),
    M({map: tex(rugArt()), roughness: 1, ...rough('weave', 7, 2.8, 5)}),
    MID + 0.3,
    FL + 0.035,
    5.9
  );
  rug.castShadow = false;
  {
    // the window: a deep reveal, a wooden casing with one bar down and one across, a sill, and the town behind the glass
    const oakF = M({map: walnut.map, color: '#c79a74', roughness: 0.5}),
      rev = M({color: '#5a2f1b', roughness: 0.9}),
      D = 0.7;
    for (const s of [-1, 1]) {
      put(new THREE.BoxGeometry(0.06, wh, D), rev, wcx + s * (ww / 2 + 0.03), wcy, BACK - D / 2);
      put(new THREE.BoxGeometry(ww, 0.06, D), rev, wcx, wcy + s * (wh / 2 + 0.03), BACK - D / 2);
      put(rb(0.26, wh + 0.52, 0.12, 0.02), oakF, wcx + s * (ww / 2 + 0.13), wcy, BACK + 0.05);
      put(rb(0.13, wh, 0.12, 0.02), oakF, wcx + s * (ww / 2 - 0.065), wcy, BACK - 0.5);
      put(rb(ww, 0.13, 0.12, 0.02), oakF, wcx, wcy + s * (wh / 2 - 0.065), BACK - 0.5);
    }
    put(rb(ww + 0.52, 0.26, 0.12, 0.02), oakF, wcx, wy1 + 0.13, BACK + 0.05);
    put(rb(ww + 0.8, 0.14, 0.42, 0.03), oakF, wcx, wy0 - 0.07, BACK + 0.12);
    put(rb(0.13, wh, 0.11, 0.02), oakF, wcx, wcy, BACK - 0.5);
    put(rb(ww, 0.11, 0.11, 0.02), oakF, wcx, wy0 + wh * 0.66, BACK - 0.5);
    const pane = put(
      new THREE.PlaneGeometry(ww, wh),
      M({color: '#1a1512', roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false}),
      wcx,
      wcy,
      BACK - 0.5
    );
    pane.castShadow = pane.receiveShadow = false;
    town(H);
  }
  credenza(put, walnut, inner, black);
  const heart = leaf([
      [0, 0],
      [-0.16, -0.2, -0.56, -0.12, -0.5, 0.28],
      [-0.45, 0.62, -0.14, 0.82, 0, 1.08],
      [0.14, 0.82, 0.45, 0.62, 0.5, 0.28],
      [0.56, -0.12, 0.16, -0.2, 0, 0]
    ]),
    leafT = tex(leafArt()),
    green = M({
      map: leafT,
      emissiveMap: leafT,
      emissive: '#a88a5c',
      emissiveIntensity: 0.14,
      roughness: 0.36,
      bumpMap: leafT,
      bumpScale: 1.4,
      side: THREE.DoubleSide
    }),
    look = {
      keep: [
        [-10.2, 0.8, -3.2, -5.3, 1.6, -2.7],
        [-13, -9, -2.9, -9.2, 20, -2.2],
        [10.9, -9, -0.8, 16, 0, 5]
      ],
      leaf: heart,
      leafM: green,
      potM: black,
      hue: [0.27, 0.07, 0.3, 0.75]
    };
  plant(H, put, -7.35, -0.55, {...look, pot: 1, tall: 3.9, n: 46, size: 1});
  plant(H, put, 9.35, -0.6, {...look, pot: 1.12, tall: 7.9, n: 78, size: 1.25});
  // a linen curtain on the left, an armchair on the right
  const cg = new THREE.PlaneGeometry(3.6, 20, 260, 30),
    CP = cg.attributes.position;
  for (let i = 0; i < CP.count; i++) {
    const x = CP.getX(i),
      y = CP.getY(i) / 20 + 0.5,
      loose = 1 - y * 0.45,
      u = x + Math.sin(y * 4.2 + x * 2) * 0.05 * loose;
    CP.setZ(i, (Math.sin(u * 9.5) * 0.19 + Math.sin(u * 23 + y * 3) * 0.045 + Math.sin(u * 4.1 + y * 5) * 0.06) * loose);
  }
  cg.computeVertexNormals();
  put(cg, M({color: '#e2d8c8', roughness: 1, ...rough('weave', 5, 28, 1.6), side: THREE.DoubleSide}), -11.1, FL + 10.02, BACK + 0.55);
  const cloth = Object.assign(cream, rough('weave', 5, 5, 2)),
    chair = new THREE.Group();
  chair.position.set(13.1, FL, 1.6);
  chair.rotation.y = -0.35;
  H.add(chair);
  for (const [w, h, d, x, y, z, r, puff, lean = 0] of [
    [0.78, 1.95, 3.7, -1.78, 1.55, 0.02, 0.3, 0.05],
    [0.78, 1.95, 3.7, 1.78, 1.55, 0.02, 0.3, 0.05],
    [2.9, 0.75, 3.4, 0, 1.0, 0.05, 0.16, 0.02],
    [2.72, 0.72, 3.05, 0, 1.72, 0.22, 0.26, 0.13],
    [3.9, 3.3, 0.7, 0, 2.3, -1.68, 0.3, 0.04, -0.08],
    [2.66, 2.15, 0.75, 0, 2.95, -1.1, 0.32, 0.16, -0.14]
  ])
    put(cushion(w, h, d, r, puff), cloth, x, y, z, chair).rotation.x = lean;
  for (const x of [-1.7, 1.7]) for (const z of [-1.45, 1.5]) put(new THREE.CylinderGeometry(0.1, 0.06, 0.66, 24), black, x, 0.33, z, chair);
  const lath = M({map: walnut.map, color: '#e8cda8', roughness: 0.5});
  for (let i = 0; i < 3; i++) framed(H, put, i, lath, MID + (i - 1) * 3.45, 6.95, BACK + 0.02);
  under(H, MID, FL + 0.012, 0.3, 15, 7.4, 0.72);
  under(H, -7.35, FL + 0.014, -0.5, 3.4, 3.4, 0.7);
  under(H, 9.35, FL + 0.014, -0.5, 3.8, 3.8, 0.7);
  under(H, 13.1, FL + 0.014, 1.6, 6, 6, 0.7).rotation.z = -0.35;
  under(H, -11.1, FL + 0.013, BACK + 0.6, 5, 2.4, 0.6);
  under(H, MID, FL + 2.6, BACK + 0.012, 16, 10, 0.42, true);
  under(H, MID, FL + 0.011, BACK, 44, 3, 0.5);
  for (const x of [-13.4, 17.6]) under(H, x, FL + 13, BACK + 0.013, 3, 34, 0.2, true);
  const pool = new THREE.SpotLight('#ffd9b0', 190, 0, 0.7, 1, 1.7);
  pool.position.set(MID - 1.5, 13, 7.5);
  pool.target.position.set(MID, 3.2, BACK);
  H.add(pool, pool.target);
  return still2one(H);
}
