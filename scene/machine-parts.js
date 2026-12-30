// What a hi-fi component is made of: chassis, buttons, knobs, lamps, displays
import {act, cap, dark, face, foot, glass, lamps, M, mesh, pressers, quiet, rb, rose, shell, trim} from './materials.js';
import * as THREE from 'three';
import {F, LAB, MARK, W} from './config.js';
import {canvas, tex} from './textures.js';
import {scene, setStill, wakeUp} from './view.js';

const GOLD = '#d3a45c';
/* ---------- building blocks for a component ---------- */
/* Every machine has its own set of materials, so that each can stand there in black or in silver. These are the silver colours; black is what the materials are made with.
   side: a colour, or a material of its own such as another wood; without it the sides are of the metal of the body */
const SILVER = {skin: '#d4dde6', body: '#aab3bb', key: '#cfd6dd', cap: '#e2e6ea', mark: '#1b1a19', back: '#24221f'},
  PRINT = {ink: ['#fbf6ee', '#1b1a19'], gold: [GOLD, '#34322f'], dim: ['#8f8780', '#56524d']};
export function unit([y, h], wood, {skin = face.clone(), key = trim.clone(), body = shell.clone(), silver = {}} = {}) {
  const suit = {
      skin,
      body,
      key,
      cap: cap.clone(),
      back: body.clone(),
      mark: new THREE.MeshBasicMaterial({color: '#f4eee4', toneMapped: false})
    },
    pale = {...SILVER, ...silver},
    black = {},
    sides = {black: wood === true ? rose : wood || body, silver: silver.side || body};
  const u = new THREE.Group();
  u.position.y = y;
  scene.add(u);
  mesh(rb(W, h, 0.14, 0.012), skin, 0, h / 2, F - 0.07, u);
  mesh(new THREE.BoxGeometry(W - 0.02, h - 0.04, 0.05), suit.back, 0, h / 2, F - 3.4, u);
  const flanks = [-1, 1].map(s =>
    wood
      ? mesh(rb(0.16, h + 0.02, 3.5, 0.02), sides.black, s * (W / 2 + 0.082), h / 2, F - 1.72, u)
      : mesh(new THREE.BoxGeometry(0.04, h - 0.03, 3.4), body, s * (W / 2 - 0.03), h / 2, F - 1.75, u)
  );
  if (!wood && silver.side)
    // panels that belong to the silver finish only
    for (const s of [-1, 1]) flanks.push(mesh(rb(0.16, h + 0.02, 3.5, 0.02), silver.side, s * (W / 2 + 0.082), h / 2, F - 1.72, u));
  for (const o of flanks.slice(2)) o.visible = false;
  for (const o of flanks) o.userData.pic = true; // they change, so they are not joined with others
  // the bottom, closed, with cooling slots; the feet are screwed to it
  mesh(new THREE.BoxGeometry(W - 0.02, 0.04, 3.36), body, 0, 0.021, F - 1.74, u);
  for (let i = 0; i < 9; i++)
    for (const x of [-0.62, 0.62]) quiet(mesh(new THREE.BoxGeometry(0.9, 0.004, 0.05), dark, x, -0.0005, F - 1.2 - i * 0.14, u));
  for (const x of [-1.72, 1.72])
    for (const z of [1.4, -1.3]) {
      mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.1, 48), foot, x, -0.048, z, u);
      mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 48), foot, x, -0.075, z, u);
      quiet(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 20), dark, x, -0.151, z, u));
    }
  const g = canvas(Math.round(W * 600), Math.round(h * 600)),
    t = tex(g),
    ink = new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false});
  /* The print lies on the front, and a piece of the same print on each part that stands out from it, x and y being its middle: `on` a key it moves with the key, else it lies `at` some height before the front */
  const print = (x, y, w, tall, {on = null, at = 0.003} = {}) => {
    const p = new THREE.PlaneGeometry(w, tall),
      uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (x + (uv.getX(i) - 0.5) * w) / W, (y + (uv.getY(i) - 0.5) * tall) / h);
    const o = quiet(on ? mesh(p, ink, 0, 0, 0.0312, on) : mesh(p, ink, x, y, F + at, u));
    o.receiveShadow = false;
    return o;
  };
  print(0, h / 2, W, h);
  const items = [],
    label = (s, x, y, size = 0.045, o = {}) => items.push({s, x, y, size: size < 0.06 ? size * 1.45 : size * 1.15, ...o}); // printed larger than on a real machine, so that it can be read from the room
  const me = {
    u,
    h,
    print,
    ink: PRINT.ink[0], // the colour of the print, where a label has none of its own
    gold: GOLD,
    dim: PRINT.dim[0],
    suit,
    /* one more material of this machine, and its colour in silver */
    add(role, m, inSilver) {
      pale[role] = inSilver;
      return (suit[role] = m);
    },
    wear(name) {
      const s = name === 'silver';
      for (const k in suit) {
        black[k] ??= '#' + suit[k].color.getHexString();
        suit[k].color.set(s ? pale[k] : black[k]);
      }
      flanks.forEach((o, i) => {
        if (i > 1) o.visible = s;
        else if (wood) o.material = sides[s ? 'silver' : 'black'];
      });
      for (const k in PRINT) me[k] = PRINT[k][+s];
      me.paint();
      setStill(''); // the picture in the mirror is taken again
      wakeUp();
    },
    label,
    line: (x1, y1, x2, y2) => items.push({l: [x1, y1, x2, y2]}),
    paint() {
      const X = x => (x + W / 2) * 600,
        Y = y => (h - y) * 600;
      g.clearRect(0, 0, W * 600, h * 600);
      g.textBaseline = 'middle';
      for (const i of items) {
        if (i.l) {
          g.strokeStyle = '#000';
          g.lineWidth = 9;
          g.beginPath();
          g.moveTo(X(i.l[0]), Y(i.l[1]));
          g.lineTo(X(i.l[2]), Y(i.l[3]));
          g.stroke();
          g.strokeStyle = '#ffffff30';
          g.lineWidth = 2;
          g.translate(0, 6);
          g.stroke();
          g.translate(0, -6);
          continue;
        }
        g.save();
        g.translate(X(i.x), Y(i.y));
        if (i.wide) g.scale(i.wide, 1);
        g.textAlign = i.align || 'center';
        g.fillStyle = me[i.c] || i.c || me.ink; // 'gold' and 'dim' follow the finish
        g.font = `${i.w || 700} ${i.size * 600}px ${i.f || LAB}`;
        if (i.max) g.scale(Math.min(1, (i.max * 600) / g.measureText(i.s).width), 1); // printed no wider than the key or the gap it stands in
        g.fillText(i.s, 0, 0);
        g.restore();
      }
      t.needsUpdate = true;
    }
  };
  return me;
}
/* The back: groups of sockets, a red and a white one for the right and the left side, a plate with the name, and the mains. groups: [text, how many pairs, x] */
const red = M({color: '#a3211b', roughness: 0.45}),
  pale = M({color: '#d9d4ca', roughness: 0.5}),
  steel = M({color: '#8d8a86', metalness: 0.9, roughness: 0.35});
export function rear(p, name, groups) {
  const b = new THREE.Group(),
    h = p.h,
    g = canvas(1290, Math.round(h * 300)),
    say = (s, x, y, size = 0.05, c = PRINT.ink[0], align = 'center') => {
      g.fillStyle = c;
      g.textAlign = align;
      g.font = `700 ${size * 300}px ${LAB}`;
      g.fillText(s, (x + W / 2) * 300, (h - y) * 300);
    };
  b.position.z = F - 3.426;
  b.rotation.y = Math.PI; // seen from behind, x runs the other way
  p.u.add(b);
  const row = Math.min(h - 0.36, 0.62);
  for (const [, pairs, x] of groups)
    for (let i = 0; i < pairs; i++)
      [pale, red].forEach((m, k) => {
        const X = x + (i - (pairs - 1) / 2) * 0.24,
          y = row + 0.09 - k * 0.2;
        quiet(mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 28).rotateX(Math.PI / 2), m, X, y, 0.012, b));
        quiet(mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.1, 24).rotateX(Math.PI / 2), foot, X, y, 0.05, b));
        quiet(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.102, 14).rotateX(Math.PI / 2), dark, X, y, 0.0505, b));
      });
  quiet(mesh(rb(0.34, 0.24, 0.05, 0.02), dark, 1.78, 0.3, 0.02, b)); // the mains
  for (const [x, y] of [
    [-0.06, 0],
    [0.06, 0],
    [0, 0.05]
  ])
    quiet(mesh(new THREE.BoxGeometry(0.02, 0.06, 0.03), steel, 1.78 + x, 0.29 + y, 0.035, b));
  for (const x of [-W / 2 + 0.1, W / 2 - 0.1])
    for (const y of [0.1, h - 0.1])
      quiet(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 20).rotateX(Math.PI / 2), steel, x, y, 0.008, b));
  const t = tex(g);
  quiet(
    act(
      mesh(
        new THREE.PlaneGeometry(W, h),
        new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}),
        0,
        h / 2,
        0.004,
        b
      ),
      'back',
      'The back: where the music goes in and out'
    )
  );
  const paint = p.paint;
  p.paint = () => {
    paint();
    g.clearRect(0, 0, 1290, h * 300);
    g.textBaseline = 'middle';
    for (const [s, pairs, x] of groups) {
      say(s, x, row + 0.24, 0.056);
      const left = x - (pairs * 0.24) / 2 - 0.05;
      say('L', left, row + 0.09, 0.05);
      say('R', left, row - 0.11, 0.05);
    }
    say('AC IN  220V 50Hz', 1.78, 0.49, 0.05);
    say(`PHLENG ${name}`, -1.95, 0.16, 0.085, GOLD, 'left');
    t.needsUpdate = true;
  };
}
const badge = (p, x, y) => {
  quiet(mesh(new THREE.RingGeometry(0.018, 0.052, 40), foot, x, y, F + 0.006, p.u));
  quiet(mesh(new THREE.CircleGeometry(0.009, 20), foot, x, y, F + 0.006, p.u));
};
export const brand = (p, x = -1.88, y = p.h - (p.h < 1.2 ? 0.085 : 0.13), size = p.h < 1.2 ? 0.074 : 0.092) => {
  p.label('PHLENG', x, y, size, {f: MARK, w: 400, align: 'left'});
  badge(p, x - 0.08, y);
};
export const btn = (p, name, tip, x, y, w, h, m = p.suit.key) => {
  quiet(mesh(rb(w + 0.024, h + 0.024, 0.016, 0.006), dark, x, y, F, p.u));
  const b = act(mesh(rb(w, h, 0.06, 0.01), m, x, y, F + 0.022, p.u), name, tip);
  b.userData.z = b.position.z;
  pressers.push(b);
  return b;
};
/* r: a round lamp, or [width, height] for a lit bar; on: the key it sits in */
export const lamp = (p, id, x, y, c = '#ff3a1c', r = 0.016, on = null) => {
  const m = new THREE.MeshStandardMaterial({color: '#1c0906', emissive: c, emissiveIntensity: 0}),
    bar = Array.isArray(r);
  const g = bar ? new THREE.BoxGeometry(...r, 0.01) : new THREE.SphereGeometry(r, 12, 10);
  quiet(on ? mesh(g, m, x - on.position.x, y - on.position.y, 0.031, on) : mesh(g, m, x, y, F + (bar ? 0.021 : 0.006), p.u));
  (lamps[id] ??= []).push(m);
};
/* dial: it has a few places, and goes to the next one with a click */
export function knob(
  p,
  name,
  tip,
  x,
  y,
  r,
  d,
  {pointer = p.suit.mark, skin = p.suit.key, cap: top = p.suit.cap, dial = false, smooth = false} = {}
) {
  quiet(mesh(new THREE.CylinderGeometry(r * 1.14, r * 1.14, 0.016, 64).rotateX(Math.PI / 2), dark, x, y, F, p.u));
  const k = new THREE.Group();
  k.position.set(x, y, F);
  p.u.add(k);
  const n = Math.max(24, Math.round(r * 240)),
    s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI,
      q = r - (i % 2 && !smooth ? 0.007 : 0);
    s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  const b = mesh(new THREE.ExtrudeGeometry(s, {depth: d, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2}), skin, 0, 0, 0, k);
  quiet(mesh(new THREE.CircleGeometry(r * 0.93, 64), top, 0, 0, d + 0.012, k));
  quiet(mesh(new THREE.BoxGeometry(Math.max(0.012, r * 0.06), r * 0.42, 0.008), pointer, 0, r * 0.68, d + 0.014, k));
  act(b, name, tip);
  if (!dial) b.userData.knob = name;
  (K[name] ??= []).push(k);
  return k;
}
export function screen(p, w, h, x, y, pw, ph, name, tip) {
  quiet(mesh(rb(w + 0.07, h + 0.07, 0.02, 0.008), dark, x, y, F, p.u));
  const g = canvas(pw, ph, true),
    t = tex(g),
    m = new THREE.MeshBasicMaterial({map: t, toneMapped: false}),
    o = quiet(mesh(new THREE.PlaneGeometry(w, h), m, x, y, F + 0.013, p.u));
  o.receiveShadow = false;
  if (name) act(o, name, tip).userData.screen = true;
  // the glass bulges a little: it stays flat, but reflects as if curved, so a window behind you is a thin streak that wanders and never a haze over the display
  const pane = new THREE.PlaneGeometry(w + 0.04, h + 0.04, 24, 8),
    {position: at, normal} = pane.attributes;
  for (let i = 0; i < at.count; i++) {
    const v = new THREE.Vector3((at.getX(i) / w) * 0.42, (at.getY(i) / h) * 0.16, 1).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  const front = quiet(mesh(pane, glass, x, y, F + 0.018, p.u));
  front.receiveShadow = false;
  return {g, t, m, o, pane: front};
}
export const jack = (p, x, y) => {
  const o = quiet(mesh(new THREE.TorusGeometry(0.05, 0.014, 12, 32), foot, x, y, F + 0.01, p.u));
  quiet(mesh(new THREE.CircleGeometry(0.045, 24), dark, x, y, F + 0.008, p.u));
  return o;
};
/* A key with its name printed on itself */
export const named = (p, name, tip, x, y, w, h, m) => {
  const on = btn(p, name, tip, x, y, w, h, m);
  p.print(x, y, w, h, {on});
  return on;
};
/* A lever in an upright slot: up or down. `on`: 1 when up is on, -1 when down is */
export function lever(p, name, tip, x, y, on = -1) {
  quiet(mesh(rb(0.085, 0.25, 0.012, 0.006), p.suit.cap, x, y, F + 0.002, p.u));
  quiet(mesh(new THREE.BoxGeometry(0.038, 0.19, 0.004), dark, x, y, F + 0.009, p.u));
  const l = new THREE.Group();
  l.position.set(x, y, F - 0.02);
  p.u.add(l);
  act(mesh(new THREE.CapsuleGeometry(0.026, 0.13, 6, 20).rotateX(Math.PI / 2).translate(0, 0, 0.13), p.suit.cap, 0, 0, 0, l), name, tip);
  const area = new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false});
  quiet(act(mesh(new THREE.PlaneGeometry(0.17, 0.34), area, x, y, F + 0.012, p.u), name, tip)).receiveShadow = false; // wide enough for a finger
  levers.push({l, name, on});
}
export const levers = [];
export const K = {}; // every knob by its name; two machines can have the same one
