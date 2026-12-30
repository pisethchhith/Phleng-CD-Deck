// The pair of loudspeakers and the movement of their cones
import './reverb-80.js';
import * as THREE from 'three';
import {MARK} from './config.js';
import {foot, M, mesh, quiet, rb, shiny} from './materials.js';
import {canvas, cherry, tex} from './textures.js';
import {scene, wakeUp} from './view.js';

/* ---------- CD storage box: two wooden tiers with clear sides ---------- */
/* Measured from film of a bass unit playing 15 to 95 Hz: the cone swings equally far in and out, about 0.07 of its radius at full drive, and from some 30 Hz on the eye sees it at both ends of its
   travel at once. So a bass cone is drawn in five places it had during the last moment, the deepest solid and each nearer one thinner, which adds up to an even blur. Travel is doubled to show at this size. */
const TRAVEL = {low: 0.08, mid: 0.012, top: 0.004};
/* ---------- a pair of loudspeakers, after a Spendor Classic 200: 1117 x 368 x 510 mm, closed box, 180 mm mid-range on top, 22 mm dome, two 300 mm bass units. Drawn small enough for the table ---------- */
export const SH = 3.75,
  SW = (SH * 368) / 1117,
  SD = (SH * 510) / 1117,
  BLUR = 5,
  spk = [];
{
  const veneer = tex(cherry()),
    wood = M({map: veneer, roughness: 0.42, clearcoat: 0.5}),
    bt = tex(cherry());
  bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
  bt.repeat.set(1 / SW, 1 / SH);
  bt.offset.set(0.5, 0.5);
  const front = M({map: bt, roughness: 0.45, clearcoat: 0.5});
  const rubber = shiny({color: '#0d0e0f', roughness: 0.36}, 1.3),
    rim = shiny({color: '#17181a', roughness: 0.34, metalness: 0.45}),
    poly = shiny({color: '#1b1d20', roughness: 0.27, side: THREE.DoubleSide}, 1.3),
    cup = shiny({color: '#101114', roughness: 0.17}, 1.6),
    bolt = shiny({color: '#2c2e31', metalness: 0.9, roughness: 0.3}),
    base = M({color: '#0c0c0d', roughness: 0.55});
  const lathe = (p, n = 72) =>
      new THREE.LatheGeometry(
        p.map(q => new THREE.Vector2(...q)),
        n
      ).rotateX(Math.PI / 2),
    PL = 0.2,
    B = SH - PL,
    C = B / 2 + PL,
    up = f => B / 2 - f * B;
  const plate = (() => {
    const g = canvas(512, 320),
      l = g.createLinearGradient(0, 0, 512, 320);
    l.addColorStop(0, '#a9a49b');
    l.addColorStop(0.5, '#cfcac1');
    l.addColorStop(1, '#98938b');
    g.fillStyle = l;
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#17150f';
    g.textAlign = 'center';
    g.font = `62px ${MARK}`;
    g.fillText('PHLENG', 256, 105);
    g.font = '700 78px Georgia,serif';
    g.fillText('SP200', 256, 200);
    g.font = 'italic 44px Georgia,serif';
    g.fillText('Classic', 256, 268);
    return tex(g);
  })();
  const ghosts = Array.from({length: BLUR - 1}, (_, i) =>
    shiny({vertexColors: true, roughness: 0.28, side: THREE.DoubleSide, transparent: true, opacity: 1 / (i + 2)}, 1.3)
  );
  let blurred;
  const whole = m => {
    // cone, cap and rubber edge as one shape, so that a layer of blur costs one drawing
    const P = [],
      N = [],
      K = [],
      G = [],
      T = [];
    for (const o of [...m.c.children, m.edge]) {
      const g = o.geometry.toNonIndexed(),
        c = o.material.color,
        v = g.morphAttributes.position?.[0].array,
        q = g.morphAttributes.normal?.[0].array;
      P.push(...g.attributes.position.array);
      N.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) {
        K.push(c.r, c.g, c.b);
        G.push(0, 0, v ? v[i * 3 + 2] : 1);
        T.push(...(q ? q.subarray(i * 3, i * 3 + 3) : [0, 0, 0]));
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [
      ['position', P],
      ['normal', N],
      ['color', K]
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    g.morphAttributes.position = [new THREE.Float32BufferAttribute(G, 3)];
    g.morphAttributes.normal = [new THREE.Float32BufferAttribute(T, 3)];
    g.morphTargetsRelative = true;
    return g;
  };
  for (const side of [-1, 1]) {
    const u = new THREE.Group(),
      cab = new THREE.Group();
    u.position.set(side < 0 ? -3.42 : 5.42, 0, 0.55);
    u.rotation.y = -side * 0.16;
    scene.add(u);
    cab.position.y = C;
    u.add(cab);
    const z = SD / 2,
      e = 0.05;
    for (const x of [-1, 1]) mesh(new THREE.BoxGeometry(e, B, SD), wood, (x * (SW - e)) / 2, 0, 0, cab);
    for (const y of [-1, 1]) mesh(new THREE.BoxGeometry(SW - e * 2, e, SD), wood, 0, (y * (B - e)) / 2, 0, cab);
    mesh(new THREE.BoxGeometry(SW - e, B - e, 0.04), base, 0, 0, -z + 0.03, cab);
    quiet(mesh(rb(0.42, 0.34, 0.02, 0.01), rim, 0, -B / 2 + 0.4, -z + 0.004, cab)); // where the cable goes in
    for (const x of [-0.09, 0.09])
      quiet(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 24).rotateX(Math.PI / 2), foot, x, -B / 2 + 0.4, -z - 0.05, cab));
    mesh(rb(SW - 0.06, PL - 0.05, SD - 0.06, 0.015), base, 0, 0.05 + (PL - 0.05) / 2, 0, u);
    for (const x of [-0.42, 0.42])
      for (const w of [-0.6, 0.6]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), base, x, 0.025, w, u);
    const bz = z - 0.07,
      units = [
        [0.112, 0.31, 'mid'],
        [0.262, 0.165, 'top'],
        [0.475, 0.53, 'low'],
        [0.787, 0.53, 'low']
      ],
      face2 = new THREE.Shape(
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1]
        ].map(([x, y]) => new THREE.Vector2(x * (SW / 2 - e), y * (B / 2 - e)))
      ),
      moving = [];
    for (const [f, R] of units) {
      const h = new THREE.Path();
      h.absarc(0, up(f), R * 0.9, 0, Math.PI * 2, true);
      face2.holes.push(h);
    }
    mesh(new THREE.ShapeGeometry(face2, 48), front, 0, 0, bz, cab);
    for (const [f, R, band] of units) {
      const d = new THREE.Group();
      d.position.set(0, up(f), bz);
      cab.add(d);
      const ring =
        band === 'top'
          ? [
              [R, 0],
              [R, 0.02],
              [R * 0.97, 0.028],
              [R * 0.42, 0.028],
              [R * 0.36, 0.012]
            ]
          : [
              [R, 0],
              [R, 0.022],
              [R * 0.975, 0.034],
              [R * 0.86, 0.034],
              [R * 0.84, 0.012],
              [R * 0.84, -0.03]
            ];
      mesh(lathe(ring), rim, 0, 0, 0, d);
      const n = band === 'low' ? 8 : band === 'mid' ? 6 : 4;
      const heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 12).rotateX(Math.PI / 2), bolt, n),
        at = R * (band === 'top' ? 0.78 : 0.92);
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI * 2;
        heads.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * at, Math.sin(a) * at, 0.036));
      }
      heads.receiveShadow = true;
      d.add(heads);
      const c = new THREE.Group();
      d.add(c);
      moving.push({c, band});
      if (band === 'top') {
        mesh(
          lathe(
            [
              [R * 0.36, 0.012],
              [R * 0.3, 0.03],
              [R * 0.24, 0.014]
            ],
            48
          ),
          rubber,
          0,
          0,
          0,
          d
        );
        mesh(
          new THREE.SphereGeometry(R * 0.27, 28, 14, 0, Math.PI * 2, 0, 1.25).rotateX(Math.PI / 2).translate(0, 0, -0.035),
          cup,
          0,
          0,
          0.02,
          c
        );
        continue;
      }
      const roll = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * Math.PI;
        roll.push([R * (0.84 - 0.06 + 0.06 * Math.cos(a)), 0.004 + Math.sin(a) * R * 0.06]);
      }
      const rg = lathe(roll),
        P = rg.attributes.position,
        give = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++)
        give[i * 3 + 2] = Math.min(1, Math.max(0, (R * 0.84 - Math.hypot(P.getX(i), P.getY(i))) / (R * 0.12)));
      rg.morphAttributes.position = [new THREE.BufferAttribute(give, 3)];
      // the roll is stretched as the cone goes, so its slope changes and the light slides over it
      const far2 = rg.clone(),
        tilt = rg.attributes.normal.array.slice();
      far2.morphAttributes = {};
      for (let i = 0; i < P.count; i++) far2.attributes.position.array[i * 3 + 2] += give[i * 3 + 2] * TRAVEL.low;
      far2.computeVertexNormals();
      for (let i = 0; i < tilt.length; i++) tilt[i] = (far2.attributes.normal.array[i] - tilt[i]) / TRAVEL.low;
      rg.morphAttributes.normal = [new THREE.BufferAttribute(tilt, 3)];
      rg.morphTargetsRelative = true;
      const edge = mesh(rg, rubber, 0, 0, 0, d);
      moving.at(-1).edge = edge; // the rubber edge is held by the frame outside and goes along with the cone inside
      mesh(
        lathe([
          [R * 0.735, 0.004],
          [R * 0.7, -0.012],
          [R * 0.52, -R * 0.13],
          [R * 0.33, -R * 0.235],
          [R * 0.12, -R * 0.27],
          [0.001, -R * 0.27]
        ]),
        poly,
        0,
        0,
        0,
        c
      );
      if (band === 'low')
        mesh(
          lathe([
            [R * 0.34, -R * 0.225],
            [R * 0.325, -R * 0.2],
            [R * 0.2, -R * 0.235],
            [0.001, -R * 0.25]
          ]),
          cup,
          0,
          0,
          0,
          c
        );
      else
        mesh(
          lathe(
            [
              [R * 0.17, -R * 0.28],
              [R * 0.165, -R * 0.08],
              [R * 0.12, R * 0.02],
              [R * 0.05, R * 0.07],
              [0.001, R * 0.08]
            ],
            40
          ),
          cup,
          0,
          0,
          0,
          d
        ); // the bullet in the middle stands still
    }
    quiet(
      mesh(
        new THREE.BoxGeometry(0.27, 0.17, 0.012),
        [bolt, bolt, bolt, bolt, M({map: plate, metalness: 0.55, roughness: 0.38}), bolt],
        -SW / 2 + 0.23,
        up(0.225),
        bz + 0.007,
        cab
      )
    );
    const w = new THREE.CatmullRomCurve3(
      [
        [side < 0 ? -1.6 : 1.6, 0.5, -1.75],
        [side < 0 ? -2.1 : 2.2, 0.06, -1.95],
        [side < 0 ? -2.7 : 4.4, 0.04, -1.7],
        [side < 0 ? -3.3 : 5.2, 0.3, -0.62]
      ].map(p => new THREE.Vector3(...p))
    );
    mesh(new THREE.TubeGeometry(w, 40, 0.032, 8), rubber, 0, 0, 0, scene);
    for (const m of moving)
      if (m.band === 'low')
        m.layers = [
          m,
          ...ghosts.map((q, i) => {
            const o = mesh((blurred ??= whole(m)), q, 0, 0, 0, m.c.parent);
            o.castShadow = false;
            o.renderOrder = 0.1 + i / 100;
            return {edge: o};
          })
        ];
    spk.push({moving, u});
  }
}
const place = (m, z) => {
  if (Math.abs(z - (m.z || 0)) < 0.0003) return;
  m.z = z;
  if (m.c) m.c.position.z = z;
  if (m.edge) m.edge.morphTargetInfluences[0] = z;
  wakeUp(1);
};
export function cones(l) {
  // per side: low, five places from deep to near; mid and top, one. All -1 (in) to 1 (out)
  spk.forEach((k, i) =>
    k.moving.forEach(m => {
      const v = l[i][m.band];
      if (!m.layers) return place(m, v * TRAVEL[m.band]);
      const still = v[BLUR - 1] - v[0] < 0.04;
      m.layers.forEach((y, n) => {
        if (n) y.edge.visible = !still;
        place(y, (still ? v[2] : v[n]) * TRAVEL.low);
      });
    })
  );
}
