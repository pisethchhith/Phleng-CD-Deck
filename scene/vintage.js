// The Vintage room
import './modern.js';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {M, rb} from './materials.js';
import {still2one} from './merge.js';
import {plant, stemM} from './plants.js';
import {BACK, credenza, cushion, FL, framed, lathe, leaf, MID, polish, R, rough, shell3, tint, under, wrapT} from './room-parts.js';
import {sky} from './sky.js';
import {UP} from './state.js';
import {canvas, fill, grain, leafArt, terracotta, tex} from './textures.js';
import {scene} from './view.js';

/* Vintage: after Vann Molyvann's New Khmer Architecture of the 1960s. White fins let the daylight in between them, the floor is red cement tile, the furniture oak and leather, and the garden stands behind glass */
export function buildVintage() {
  const {H, put} = shell3(),
    white2 = M({color: '#dfe4ea', roughness: 0.94}),
    oak2 = M({map: tex(grain('#946a42', '#664424', '#bb9063')), roughness: 0.52, clearcoat: 0.3}),
    inner = M({map: oak2.map, color: '#6f6052', roughness: 0.8}),
    black = M({color: '#1b1a19', roughness: 0.55}),
    stone = M({color: '#857b6d', roughness: 0.95}),
    brass = M({color: '#c08a4a', metalness: 0.9, roughness: 0.3}),
    tan = M({color: '#73401f', roughness: 0.46, ...rough('hide', 2.8, 2.8, 1.1)}),
    pole = M({map: wrapT(oak2.map.clone(), 0.22, 1), roughness: 0.5});
  pole.map.rotation = Math.PI / 2; // round parts: the grain runs along them
  const tiles = wrapT(tex(terracotta()), 14, 30.5);
  tiles.rotation = Math.PI / 4;
  const floor = put(new THREE.PlaneGeometry(46, 100), M({map: tiles, bumpMap: tiles, bumpScale: -1.2, roughness: 0.3}), MID, FL, BACK + 50);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  polish(floor, 'vintage', 0.6, 0.006);
  const plaster = (w, h) => M({color: '#dfe4ea', roughness: 0.94, ...rough('plaster', w / 7, h / 7, 1)});
  // the wall: a low parapet, above it fins turned to the garden with the country behind them, a beam on top
  const TOP = 10.6,
    SILL = 0.5,
    GLASS = -11,
    IN = 35,
    IX = GLASS + IN / 2;
  put(new THREE.BoxGeometry(IN, SILL - FL, 0.5), white2, IX, (SILL + FL) / 2, BACK - 0.25);
  put(rb(IN, 0.16, 1.9, 0.03), white2, IX, SILL + 0.08, BACK - 0.75);
  put(new THREE.BoxGeometry(IN, 0.5, 0.1), M({color: '#5b1f19', roughness: 0.5}), IX, FL + 0.25, BACK + 0.03);
  for (let i = 0; i < 8; i++) {
    const x = -3.55 + i * 2.02,
      f = put(rb(0.4, TOP - SILL, 1.85, 0.1), white2, x, (TOP + SILL) / 2, BACK - 0.95);
    f.rotation.y = -0.74;
  }
  put(new THREE.BoxGeometry(IN, 1.4, 2), white2, IX, TOP + 0.7, BACK - 0.9);
  put(new THREE.BoxGeometry(6.4, TOP - SILL + 0.4, 1.2), plaster(6.4, 10.5), -7.8, (TOP + SILL) / 2, BACK - 0.6);
  put(new THREE.PlaneGeometry(100, 18), plaster(100, 18), 17.6, FL + 9, BACK + 50).rotation.y = -Math.PI / 2;
  put(new THREE.PlaneGeometry(100, 0.5), M({color: '#5b1f19', roughness: 0.5}), 17.55, FL + 0.25, BACK + 50).rotation.y = -Math.PI / 2;
  const slats = M({map: tex(grain('#5c3420', '#311709', '#80502f')), roughness: 0.55, clearcoat: 0.3});
  for (let i = 0; i < 26; i++) put(rb(0.42, TOP - FL, 0.22, 0.03), slats, 11.6 + i * 0.47, (TOP + FL) / 2, BACK + 0.22);
  put(new THREE.BoxGeometry(0.5, TOP - FL, 1.4), white2, 11.1, (TOP + FL) / 2, BACK - 0.1);
  const ceil = put(
    new THREE.PlaneGeometry(IN + 41.6, 100),
    M({color: '#d5d9de', roughness: 0.95, emissive: '#b9b1a5', emissiveIntensity: 0.55}),
    IX + 19.2,
    TOP + 1.2,
    BACK + 50
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.castShadow = false;
  for (const x of [-7.4, -4.6, 5, 7.8]) {
    const s = new THREE.Group();
    s.position.set(x, TOP + 1.2, BACK + 2.2);
    H.add(s);
    put(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12), white2, 0, -0.2, 0, s);
    const can = put(new THREE.CylinderGeometry(0.17, 0.17, 0.75, 32), white2, 0, -0.75, 0.05, s);
    can.rotation.x = -0.25;
    can.castShadow = false;
  }
  credenza(put, oak2, inner, black, true);
  framed(H, put, 3, black, -7.6, 6.9, BACK + 0.02);
  // plants: a sea grape with round leaves, a bamboo in a stone jar
  const ROUND = [
      [0, 0],
      [-0.3, -0.02, -0.58, 0.2, -0.56, 0.5],
      [-0.54, 0.86, -0.24, 1.02, 0, 1.0],
      [0.24, 1.02, 0.54, 0.86, 0.56, 0.5],
      [0.58, 0.2, 0.3, -0.02, 0, 0]
    ],
    LANCE = [
      [0, 0],
      [-0.12, 0.22, -0.12, 0.62, 0, 1.5],
      [0.12, 0.62, 0.12, 0.22, 0, 0]
    ],
    round = leaf(ROUND, 0.12),
    lance = leaf(LANCE, 0.22),
    veinT = tex(leafArt()),
    veins = M({
      map: veinT,
      emissiveMap: veinT,
      emissive: '#b9c78a',
      emissiveIntensity: 0.2,
      roughness: 0.42,
      bumpMap: veinT,
      bumpScale: 1.4,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide
    }),
    roundS = leaf(ROUND, 0.12, 4, 2),
    lanceS = leaf(LANCE, 0.22, 4, 2),
    bark = M({color: '#8d8273', roughness: 0.9}),
    cane = M({color: '#6f7a45', roughness: 0.6});
  const near3 = [
    [-40, -9, -20, -10.9, 20, 40],
    [-10.9, -9, 0.3, -8.9, -1.9, 2.5],
    [-6.6, 0, -1.7, -3, 5, 0.4],
    [11, -0.3, -3, 13.8, 2.3, -0.2],
    [11.3, -9, 0.5, 16, 0, 5]
  ]; // glass, stool, flowers, lantern, chair
  plant(H, put, -7.2, -0.35, {
    keep: near3,
    leaf: round,
    leafM: veins,
    potM: M({color: '#3a302d', roughness: 0.5}),
    hue: [0.27, 0.06, 0.22, 0.66],
    pot: 1.05,
    tall: 5.3,
    n: 60,
    size: 0.82,
    wide: 1.05,
    droop: 0.2,
    wood: bark,
    from: 0.34,
    thick: 0.045,
    shape: p => [
      [0.001, 0],
      [p * 0.9, 0],
      [p, 0.1],
      [p, p * 1.7],
      [p * 0.97, p * 1.82],
      [p * 0.9, p * 1.8],
      [p * 0.9, p * 1.6],
      [0.001, p * 1.6]
    ]
  });
  plant(H, put, 9.2, -0.3, {
    keep: near3,
    leaf: lance,
    leafM: veins,
    potM: stone,
    hue: [0.24, 0.07, 0.26, 0.72],
    pot: 1.1,
    tall: 7.4,
    n: 210,
    size: 1.0,
    wide: 1.05,
    droop: 1.1,
    wood: cane,
    from: 0.2,
    thick: 0.035,
    shape: p => [
      [0.001, 0],
      [p * 0.62, 0],
      [p * 0.7, 0.12],
      [p * 1.02, p * 0.8],
      [p * 1.08, p * 1.15],
      [p * 0.86, p * 1.55],
      [p * 0.98, p * 1.8],
      [p * 0.9, p * 1.83],
      [p * 0.78, p * 1.6],
      [0.001, p * 1.6]
    ]
  });
  // the garden behind the glass: a planted bed, a jackfruit tree, the white wall around the plot, and the sky over it
  const out3 = M({color: '#eceae4', roughness: 0.95, emissive: '#c9c4b8', emissiveIntensity: 0.34}),
    soil = M({color: '#33261b', roughness: 1}),
    lawn = put(new THREE.PlaneGeometry(13, 46), M({color: '#3f5a2a', roughness: 1}), GLASS - 6.5, FL + 0.02, BACK + 22);
  lawn.rotation.x = -Math.PI / 2;
  lawn.castShadow = false;
  const bed = put(new THREE.BoxGeometry(8.4, 0.5, 34), soil, GLASS - 5, FL + 0.1, BACK + 17);
  bed.castShadow = false;
  put(new THREE.BoxGeometry(0.5, 0.36, 34), stone, GLASS - 0.55, FL + 0.18, BACK + 17);
  put(new THREE.BoxGeometry(24, 6.6, 0.5), out3, GLASS - 12, FL + 3.3, BACK - 0.35);
  put(rb(24.4, 0.3, 0.9, 0.05), out3, GLASS - 12, FL + 6.7, BACK - 0.35);
  put(rb(24, 0.3, 0.7, 0.05), out3, GLASS - 12, FL + 3.9, BACK - 0.1);
  for (const x of [-3.2, -9.4, -15.6]) put(new THREE.BoxGeometry(1, 6.6, 0.9), out3, GLASS + x, FL + 3.3, BACK - 0.1);
  put(new THREE.BoxGeometry(0.5, 5.4, 46), out3, GLASS - 13, FL + 2.7, BACK + 22);
  put(rb(0.9, 0.3, 46, 0.05), out3, GLASS - 13, FL + 5.5, BACK + 22);
  for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(0.9, 5.4, 1), out3, GLASS - 12.8, FL + 2.7, BACK + 3 + i * 6.4);
  const sunny = M({
    map: tex(leafArt()),
    roughness: 0.55,
    envMapIntensity: 1.8,
    emissive: '#dfe8b8',
    emissiveIntensity: 0.34,
    side: THREE.DoubleSide
  });
  sunny.emissiveMap = sunny.map; // daylight outside is stronger than the lamps in here
  const q = new THREE.Object3D(),
    sow = (geo, n, place, open) => {
      const o = new THREE.InstancedMesh(geo, sunny, n);
      const G = geo.attributes.position,
        p = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        for (let go = 0, free = false; go < 60 && !free; go++) {
          place(q, i);
          q.updateMatrix();
          free = true;
          for (let k = 0; k < geo.userData.edge && free && !open; k++) {
            p.fromBufferAttribute(G, k).applyMatrix4(q.matrix);
            free = p.x < GLASS - 0.08 && !(p.z < BACK + 0.2 && p.y < 2.2) && !(p.x < GLASS - 12.2 && p.y < 0.9);
          }
          if (!free && go === 59) {
            q.scale.setScalar(0);
            q.updateMatrix();
          }
        }
        /* none through the glass or the wall */ o.setMatrixAt(i, q.matrix);
        o.setColorAt(i, tint.setHSL(0.24 + R() * 0.09, 0.3 + R() * 0.22, 0.75 + R() * 0.6));
      }
      o.castShadow = o.receiveShadow = true;
      H.add(o);
      return o;
    };
  sow(lanceS, 420, (q, i) => {
    const k = i % 28,
      a = R() * 6.28,
      cx = GLASS - 1.8 - (k % 4) * 1.75 - R() * 0.5,
      cz = BACK + 1.4 + k * 0.95;
    q.position.set(cx + Math.cos(a) * 0.3, FL + 0.4 + R() * 2.1 * (1 + (k % 4) * 0.28), cz + Math.sin(a) * 0.3);
    q.rotation.set(0.45 + R() * 0.85, a, 0, 'YXZ');
    q.scale.setScalar(1.35 + R() * 1.35);
  });
  sow(roundS, 170, (q, i) => {
    q.position.set(GLASS - 1.1 - R() * 1.5, FL + 0.45 + R() * 0.5, BACK + 1 + i * 0.17);
    q.rotation.set(-1.1 + R() * 0.6, R() * 6.28, 0, 'YXZ');
    q.scale.setScalar(0.55 + R() * 0.5);
  });
  const tree = new THREE.Group();
  tree.position.set(GLASS - 4.6, FL, BACK + 6.4);
  H.add(tree);
  const trunk = M({color: '#54463a', roughness: 0.95}),
    tips = [],
    branch = (pts, r0) => {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      put(new THREE.TubeGeometry(c, 24, r0, 9), trunk, 0, 0, 0, tree);
      for (let i = 0; i < 9; i++) tips.push(c.getPoint(0.45 + (i / 8) * 0.55));
    };
  branch(
    [
      [0, 0, 0],
      [0.5, 2.4, 0.2],
      [0.2, 5, 0.5],
      [0.7, 8, 0.3]
    ],
    0.3
  );
  branch(
    [
      [0.3, 4.2, 0.4],
      [1.7, 6.2, 1.2],
      [2.6, 8.4, 1.8],
      [2.9, 10.4, 2]
    ],
    0.15
  );
  branch(
    [
      [0.25, 5, 0.5],
      [-1.4, 6.8, -0.4],
      [-2.4, 9, -0.8],
      [-2.6, 11, -1]
    ],
    0.16
  );
  branch(
    [
      [0.6, 7.4, 0.3],
      [0.9, 9.6, -0.9],
      [1.6, 11.6, -1.7]
    ],
    0.12
  );
  branch(
    [
      [0.6, 7.6, 0.3],
      [0.1, 10, 1.6],
      [-0.3, 12.2, 2.4]
    ],
    0.12
  );
  {
    const o = sow(roundS, 520, (q, i) => {
      const p = tips[i % tips.length],
        a = R() * 6.28,
        d = 0.3 + R() * 1.5;
      q.position.set(
        tree.position.x + p.x + Math.cos(a) * d,
        tree.position.y + p.y + (R() - 0.4) * 1.7,
        tree.position.z + p.z + Math.sin(a) * d
      );
      q.rotation.set(1.2 + R() * 1.4, a, 0, 'YXZ');
      q.scale.setScalar(0.6 + R() * 0.5);
    });
    o.castShadow = false;
  }
  {
    // sugar palms standing in the fields, and the hedge outside the fins
    const at = [
        [-1.5, -34, 15],
        [4.5, -52, 17],
        [8.2, -30, 13],
        [13, -46, 16],
        [-46, -16, 15],
        [-54, 4, 17],
        [-40, -34, 14],
        [-62, -22, 18]
      ],
      bole = new THREE.MeshBasicMaterial({color: '#8d8a78'}),
      fan = (() => {
        const o = new THREE.Shape();
        o.moveTo(0, 0);
        for (let i = 0; i <= 26; i++) {
          const t = -1.25 + (i / 26) * 2.5,
            r = i % 2 ? 0.66 : 1;
          o.lineTo(Math.sin(t) * r, 0.35 + Math.cos(t) * r * 0.8);
        }
        const g = new THREE.ShapeGeometry(o);
        g.userData.edge = 0;
        return g;
      })(),
      N = 44,
      v = new THREE.Vector3(),
      Y = new THREE.Vector3(0, 1, 0);
    for (const [x, z, h] of at) {
      const y = 9 - 0.2 * Math.hypot(x, z - 30),
        t = put(new THREE.CylinderGeometry(0.17, 0.3, h, 14), bole, x, y + h / 2, z);
      t.castShadow = t.receiveShadow = false;
    }
    const crown = sow(
      fan,
      at.length * N,
      (q, i) => {
        const [x, z, h] = at[(i / N) | 0],
          k = i % N,
          up = 1 - ((k + 0.5) / N) * 1.55,
          a = k * 2.39996,
          r = Math.sqrt(Math.max(0, 1 - up * up));
        v.set(Math.cos(a) * r, up, Math.sin(a) * r);
        q.position.set(x, 9 - 0.2 * Math.hypot(x, z - 30) + h, z).addScaledVector(v, 0.9);
        q.quaternion.setFromUnitVectors(Y, v);
        q.rotateY(R() * 3);
        q.scale.setScalar(1.25 + R() * 0.35);
      },
      true
    );
    crown.castShadow = false;
    for (let i = 0; i < at.length * N; i++) crown.setColorAt(i, tint.setHSL(0.27 + R() * 0.04, 0.22, 0.62 + R() * 0.35));
    sow(
      roundS,
      520,
      (q, i) => {
        const x = -4.5 + R() * 17,
          y = R() ** 0.7;
        q.position.set(x, -0.8 + y * (2.6 + Math.sin(x * 1.3) * 0.5), BACK - 4.4 - R() * 1.6 + y * 0.4);
        q.rotation.set(-0.2 + R() * 1.6, R() * 6.28, 0, 'YXZ');
        q.scale.setScalar(0.45 + R() * 0.4);
      },
      true
    ).castShadow = false;
  }
  const skin = canvas(256, 256);
  fill(skin, '#8c9440', 0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = (i % 30) * 8.6 + (((i / 30) | 0) % 2) * 4.3,
      y = ((i / 30) | 0) * 8.6;
    skin.fillStyle = i % 3 ? '#b3b258' : '#a39a46';
    skin.beginPath();
    skin.arc(x, y, 3, 0, 7);
    skin.fill();
  }
  const fruit = M({map: tex(skin), bumpMap: tex(skin, false), bumpScale: 3, roughness: 0.85});
  for (const [x, y, z, k] of [
    [0.95, 3.9, 0.75, 1],
    [-0.25, 4.5, 1.05, 0.85],
    [0.85, 5.3, -0.25, 0.75]
  ]) {
    const f = put(new THREE.SphereGeometry(0.42, 24, 18), fruit, x, y, z, tree);
    f.scale.set(k, k * 1.45, k);
    put(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), trunk, x * 0.8, y + 0.72 * k, z * 0.8, tree);
  } // jackfruits hang from the trunk
  const pane = put(
    new THREE.PlaneGeometry(40, TOP + 1.2 - FL),
    M({color: '#dfeae6', roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide}),
    GLASS,
    (TOP + 1.2 + FL) / 2,
    BACK + 20
  );
  pane.rotation.y = Math.PI / 2;
  pane.castShadow = false;
  for (let i = 1; i < 6; i++) put(new THREE.BoxGeometry(0.06, TOP + 1.2 - FL, 0.06), black, GLASS, (TOP + 1.2 + FL) / 2, BACK + i * 5.4);
  for (const y of [FL + 0.1, TOP + 1.1]) put(new THREE.BoxGeometry(0.14, 0.14, 40), black, GLASS, y, BACK + 20);
  H.add(sky.mesh);
  // a Danish easy chair in leather, a paper lantern, a stool of stacked wedges
  const chair = new THREE.Group();
  chair.position.set(13.2, FL, 2.4);
  chair.rotation.y = -0.75;
  H.add(chair);
  const bar3 = (a, b, r0, m = pole) => {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      o = put(new THREE.CylinderGeometry(r0, r0, A.distanceTo(B), 28), m, 0, 0, 0, chair);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(UP, B.sub(A).normalize());
    return o;
  };
  for (const s of [-1, 1]) {
    bar3([s * 1.55, 0, 1.45], [s * 1.55, 2.55, 1.2], 0.11);
    bar3([s * 1.5, 0, -1.4], [s * 1.5, 2.75, -1.1], 0.11);
    const arm = put(new RoundedBoxGeometry(0.42, 0.14, 3.1, 4, 0.07), oak2, s * 1.56, 2.68, 0.05, chair);
    arm.rotation.x = 0.06;
    bar3([s * 1.52, 1.05, 1.36], [s * 1.52, 0.95, -1.32], 0.08);
  }
  bar3([-1.55, 1.1, 1.34], [1.55, 1.1, 1.34], 0.08);
  bar3([-1.5, 1, -1.3], [1.5, 1, -1.3], 0.08);
  const seat = put(cushion(2.75, 0.55, 2.8, 0.2, 0.1), tan, 0, 1.42, 0.1, chair);
  seat.rotation.x = 0.08;
  const back = put(cushion(2.75, 2.5, 0.46, 0.19, 0.12), tan, 0, 2.95, -1.45, chair);
  back.rotation.x = -0.24;
  const glow = new THREE.MeshBasicMaterial({color: '#ffe6bd', toneMapped: false}),
    lamp = new THREE.Group();
  lamp.position.set(12.4, FL, -1.6);
  H.add(lamp);
  put(new THREE.CylinderGeometry(0.7, 0.75, 0.1, 32), black, 0, 0.05, 0, lamp);
  put(new THREE.CylinderGeometry(0.045, 0.045, 5.2, 12), black, 0, 2.6, 0, lamp);
  const ball = put(new THREE.SphereGeometry(1.15, 40, 24), glow, 0, 5.7, 0, lamp);
  ball.scale.y = 0.8;
  ball.castShadow = false;
  for (let i = -4; i <= 4; i++) {
    const y = i * 0.2,
      k = Math.sqrt(Math.max(0, 1 - (y / 0.93) ** 2));
    put(
      new THREE.TorusGeometry(1.155 * k, 0.012, 6, 64).rotateX(Math.PI / 2),
      M({color: '#d8b98a', roughness: 0.9}),
      0,
      5.7 + y,
      0,
      lamp
    ).castShadow = false;
  }
  const zig = new THREE.Group();
  zig.position.set(-9.9, FL, 1.4);
  H.add(zig);
  for (let i = 0; i < 6; i++) {
    const o = put(new THREE.CylinderGeometry(i % 2 ? 0.98 : 0.68, i % 2 ? 0.68 : 0.98, 0.42, 4), slats, 0, 0.21 + i * 0.42, 0, zig);
    o.rotation.y = Math.PI / 4;
  }
  put(rb(1.5, 0.12, 1.5, 0.03), slats, 0, 2.58, 0, zig);
  // on the cabinet: a glazed jar with bird of paradise flowers, and a small white table lamp
  const jar = new THREE.Group();
  jar.position.set(-4.62, 0, -0.75);
  H.add(jar);
  put(
    lathe([
      [0.001, 0],
      [0.2, 0],
      [0.36, 0.16],
      [0.43, 0.42],
      [0.36, 0.68],
      [0.2, 0.82],
      [0.24, 0.92],
      [0.2, 0.92],
      [0.16, 0.8],
      [0.001, 0.7]
    ]),
    M({color: '#7d6242', roughness: 0.6, clearcoat: 0.3}),
    0,
    0,
    0,
    jar
  );
  const orange = M({color: '#c9621a', roughness: 0.55, side: THREE.DoubleSide}),
    blue = M({color: '#3b3f9a', roughness: 0.5}),
    beak = M({color: '#7d4a35', roughness: 0.55}),
    petal = leaf(
      [
        [0, 0],
        [-0.09, 0.18, -0.08, 0.42, 0, 0.72],
        [0.08, 0.42, 0.09, 0.18, 0, 0]
      ],
      0.1
    );
  for (const [x, y, z, tilt] of [
    [-0.75, 2.55, 0.2, 0.5],
    [-0.2, 3.05, -0.1, 0.15],
    [0.42, 2.75, 0.1, -0.35],
    [-1.1, 2.05, -0.1, 0.8],
    [0.75, 2.2, -0.2, -0.7],
    [0.1, 2.35, 0.4, -0.05]
  ]) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.75, 0),
      new THREE.Vector3(x * 0.35, 1.5, z * 0.4),
      new THREE.Vector3(x, y, z)
    ]);
    put(new THREE.TubeGeometry(c, 16, 0.03, 8), stemM, 0, 0, 0, jar);
    const f = new THREE.Group(),
      s = x < 0 ? -1 : 1;
    f.position.set(x, y, z);
    f.rotation.set(0, 0, tilt * 0.4);
    f.scale.setScalar(1.05);
    jar.add(f);
    const b = put(new THREE.ConeGeometry(0.07, 0.85, 12), beak, s * 0.34, 0.06, 0, f);
    b.rotation.z = -s * 1.42;
    for (let i = 0; i < 5; i++) {
      const p = put(petal, orange, s * 0.06, 0.05, 0, f);
      p.rotation.set(i % 2 ? 0.25 : -0.25, i * 0.8, -s * (0.05 + i * 0.24));
    }
    const u = put(new THREE.ConeGeometry(0.035, 0.5, 8), blue, s * 0.22, 0.2, 0.02, f);
    u.rotation.z = -s * 0.95;
  }
  const tl = new THREE.Group();
  tl.position.set(6.72, 0, -1.35);
  H.add(tl);
  put(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 28), white2, 0, 0.03, 0, tl);
  put(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 12), brass, 0, 0.78, 0, tl);
  for (const [y, r0, h] of [
    [1.85, 0.24, 0.16],
    [1.62, 0.36, 0.16],
    [1.38, 0.52, 0.2]
  ])
    put(
      lathe([
        [r0 * 0.34, h],
        [r0 * 0.7, h * 0.7],
        [r0, 0],
        [r0 * 0.97, 0],
        [r0 * 0.66, h * 0.6],
        [r0 * 0.3, h * 0.85]
      ]),
      M({color: '#fbf6ec', roughness: 0.4, emissive: '#ffdca8', emissiveIntensity: 0.55, side: THREE.DoubleSide}),
      0,
      y,
      0,
      tl
    );
  under(H, MID, FL + 0.012, 0.3, 15, 7.4, 0.6);
  under(H, -7.2, FL + 0.014, -0.3, 3.3, 3.3, 0.65);
  under(H, 9.2, FL + 0.014, -0.25, 3.5, 3.5, 0.65);
  under(H, 13.2, FL + 0.014, 2.4, 5, 5, 0.55).rotation.z = -0.75;
  under(H, 12.4, FL + 0.013, -1.6, 2.4, 2.4, 0.5);
  under(H, -9.9, FL + 0.014, 1.4, 2.6, 2.6, 0.6).rotation.z = 0.78;
  under(H, MID, FL + 0.011, BACK, 44, 2.6, 0.4);
  under(H, MID, FL + 2.4, BACK + 0.012, 16, 8, 0.28, true);
  under(scene, -4.62, 0.007, -0.75, 1, 1, 0.5);
  const sun = new THREE.SpotLight('#fff0d8', 520, 0, 0.5, 0.8, 1.8);
  sun.position.set(-20, 14, 9);
  sun.target.position.set(2, -2, 1);
  H.add(sun, sun.target);
  const warm = new THREE.PointLight('#ffd39a', 13, 0, 1.8);
  warm.position.set(12.4, FL + 5.7, 0.4);
  H.add(warm);
  return still2one(H);
}
