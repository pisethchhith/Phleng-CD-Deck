// Puts every moving part where it belongs, picture by picture
import {arm, goal, layers, now, RIGHT, roomLight, setStamp, stamp, veil} from './hand.js';
import * as THREE from 'three';
import {box, boxSock, disc, discFace, discM, labelM, lid, plainM} from './case.js';
import {tray, traySock} from './cd-player.js';
import {BOX, CELL, CELLS, makeRoom, PER, RANGE, rowOf, RX, STAND} from './config.js';
import {levers} from './machine-parts.js';
import {caps, lamps, pressers, rockers} from './materials.js';
import {looking} from './inspect.js';
import {down, P, ray} from './pointer.js';
import {
  carried,
  ease,
  hand,
  hover,
  q1,
  q2,
  qs,
  REST,
  rise,
  S,
  setRise,
  setSoft,
  setStepT,
  slide,
  soft,
  stepT,
  UP,
  v1,
  v2,
  Z
} from './state.js';
import {stand, turnStand} from './stand.js';
import {slotPos, slots} from './storage-box.js';
import {cam, orbit, setSettle, settle, wakeUp} from './view.js';

export function pose() {
  if (!down) orbit.enabled = !S.near && !looking();
  if (!S.out) veil.visible = false;
  tray.position.z = 1.46 * S.tray;
  box.visible = disc.visible = S.out;
  discFace.material = S.plain ? plainM : S.label ? labelM : discM; // plain grey for the blank CD, printed when there is a picture, otherwise mirror-bright
  if (S.out) {
    const a = slotPos(S.slot),
      p = S.pull,
      k = Math.min(1, p / 0.42),
      m = ease(Math.max(0, (p - 0.42) / 0.58)),
      two = ease(S.side),
      yaw = STAND.turn[0] + (STAND.turn[1] - STAND.turn[0]) * two; // the case turns with the stand under it
    v1.copy(a).setZ(a.z + 1.62 * ease(k));
    box.position.lerpVectors(v1, REST, m);
    const late = m ** 6;
    box.position.z = v1.z + (REST.z - v1.z) * late;
    /* stays in front until it is past the corner of the hi-fi */ box.position.y =
      v1.y + (REST.y - v1.y) * ease(Math.min(1, Math.max(0, (p - 0.42) / 0.58) * 1.5));
    box.position.z += Math.sin(Math.PI * m);
    /* rises a little ahead, so it goes over the shelf and not through it */ box.position.x +=
      0.16 * S.lid + STAND.apart * two * Math.cos(yaw) * m;
    box.position.z -= STAND.apart * two * Math.sin(yaw) * late;
    box.position.z +=
      0.1 * S.lid +
      1.1 * Math.sin(Math.PI * S.flip) +
      0.035 * S.flip; /* turned round in front of the stand; its other side is a little thicker */ // an open case stands clear of the player
    box.rotation.set(-0.12 * m * Math.cos(Math.PI * S.flip), (Math.PI / 2) * (1 - m) + yaw * m + Math.PI * S.flip, 0, 'YXZ');
    lid.rotation.y = (-1.8 + 0.5 * S.side * (1 - S.near)) * S.lid; // the lid stops before it would touch the player, sooner where the case stands turned
    if (S.near) {
      // held up in front of you to read
      const t0 = performance.now(),
        f = 1 - Math.exp(-Math.min(0.05, (t0 - stamp) / 1000) * 10);
      setStamp(t0);
      let still2 = true;
      for (const k in now) {
        const e = goal[k] - now[k];
        now[k] += e * f;
        if (Math.abs(e) > 0.0008) still2 = false;
      }
      if (!still2) wakeUp(4);
      const n = ease(S.near),
        t = Math.tan((cam.fov * Math.PI) / 360),
        d = arm() / now.z;
      cam.updateMatrixWorld();
      box.position.lerp(v2.set(now.x, now.y + d * t * 0.1, -d).applyMatrix4(cam.matrixWorld), n);
      box.quaternion.slerp(
        q2.copy(cam.quaternion).multiply(qs.setFromAxisAngle(RIGHT, now.tip)).multiply(q1.setFromAxisAngle(UP, now.yaw)),
        n
      );
      const far = 60;
      veil.position.set(0, 0, -far).applyMatrix4(cam.matrixWorld);
      veil.quaternion.copy(cam.quaternion);
      veil.scale.set(far * t * cam.aspect * 2.1, far * t * 2.1, 1);
      veil.material.opacity = 0.5 * n;
    }
    veil.visible = S.near > 0;
    roomLight(!S.near);
    box.updateMatrixWorld(true);
    tray.updateWorldMatrix(true, true);
    layers();
    boxSock.getWorldPosition(v1);
    boxSock.getWorldQuaternion(q1);
    traySock.getWorldPosition(v2);
    traySock.getWorldQuaternion(q2);
    const e = ease(S.fly),
      h = Math.sin(Math.PI * e);
    disc.position.lerpVectors(v1, v2, e);
    disc.position.x = v1.x + (v2.x - v1.x) * e ** 1.4;
    disc.position.y += h * 0.7;
    disc.position.z += h * 1.5;
    disc.quaternion.slerpQuaternions(q1, q2, e).multiply(qs.setFromAxisAngle(Z, S.spin));
    if (S.grip) {
      disc.position.lerp(hand.p, S.grip);
      disc.quaternion.slerp(hand.q, S.grip);
    } // held between the fingers
  }
  slots.forEach(s => {
    s.visible = !(S.out && S.slot === s.userData.at);
  });
  const at = performance.now();
  setSoft(1 - Math.exp(-Math.min(0.05, (at - stepT) / 1000) * 9));
  setStepT(at);
  /* the same speed on every screen, however many pictures a second it shows */ besides();
  tidy();
  for (const c of caps) {
    const [i, middle, half] = c.userData.slide;
    c.position.y = middle + (S.eq[i] / RANGE) * half;
  }
  for (const {l, name, on} of levers) l.rotation.x += ((S.held[name] ? -on : on) * 0.42 - l.rotation.x) * 0.35;
  for (const n in lamps) for (const m of lamps[n]) m.emissiveIntensity = S.led[n] ? 3 : 0;
  for (const o of rockers) if (o.userData.halves) o.rotation.y += ((S.led[o.userData.act] ? 0.16 : -0.16) - o.rotation.y) * 0.4; // the chosen half stays in
  for (const o of rockers) o.rotation.x += ((o.userData.t > performance.now() ? -o.userData.side : 0) * 0.16 - o.rotation.x) * 0.4;
  for (const b of pressers)
    b.position.z += (b.userData.z - (b.userData.t > performance.now() || S.held[b.userData.act] ? 0.03 : 0) - b.position.z) * 0.35;
}

/* Real cases can't pass through each other. One on its way to another place comes right out of the row, goes along in front of the shelf and slides in where there is room;
   a step that would touch another case waits, and one that meets the case in your hand goes round in front of it. */
const FRONT = 3.22,
  CLEAR = 3.08,
  THICK = 0.112,
  TALL = 1.26,
  DEEP = 1.43;
const free = (s, x, y, z) =>
  !slots.some(o => {
    if (o === s || !o.visible) return false;
    const q = o.position,
      p = s.position,
      in3 = (x, y, z) => Math.abs(x - q.x) < THICK && Math.abs(y - q.y) < TALL && Math.abs(z - q.z) < DEEP;
    return in3(x, y, z) && !in3(p.x, p.y, p.z);
  });
const turned = new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2);
export let guest = null;
function besides() {
  // the empty case of the playing CD makes room for another one: its shelf case stands in for it, in the same colours as when it is in use
  const o = slots.find(s => s.userData.act === 'slot:' + S.aside) || null;
  if (guest !== o) {
    for (const [g, k] of [
      [guest, 0.45],
      [o, 0.8]
    ])
      g?.userData.papers.forEach(m => {
        m.color.setScalar(1 - k);
        m.emissive.setScalar(k);
        if (k === 0.8) m.map.needsUpdate = true;
      });
    guest?.quaternion.identity();
    guest?.position.copy(slotPos(guest.userData.at));
    guest = o;
  }
  const e = ease(S.side),
    at = turnStand(e);
  if (!o) return;
  const up = hover === o && S.side === 1 ? 1 : 0;
  setRise(rise + (up - rise) * soft);
  if (Math.abs(up - rise) > 0.01) wakeUp(2);
  o.position.copy(REST).add(at);
  o.position.y += rise * 0.09;
  o.quaternion.setFromEuler(new THREE.Euler(-0.12, stand.rotation.y, 0, 'YXZ')).multiply(turned);
}
function step(s) {
  if (s === guest) return;
  const to = slotPos(s.userData.at),
    q = s.position,
    held = carried === s;
  if (!s.visible) return q.copy(to);
  if (held) to.copy(slide);
  const dx = to.x - q.x,
    dy = to.y - q.y;
  if (held) s.userData.row = -1;
  else if (Math.abs(dx) + Math.abs(dy) < 0.012) s.userData.row = rowOf(s.userData.at);
  const floor = Math.abs(dy) > 0.03 || s.userData.row !== rowOf(s.userData.at),
    out = q.z > to.z + 0.3;
  let z = held ? FRONT : to.z + (s.userData.act === 'slot:blank' && S.blank ? 0.95 : hover === s && !carried ? 0.2 : 0);
  if (!held && (floor || (out && Math.abs(dx) > 0.012))) z = FRONT;
  const k = held ? Math.min(1, soft * 4) : soft,
    go = (x, y, z) => free(s, x, y, z) && (q.set(x, y, z), true);
  let stuck = false;
  if (q.z > CLEAR || !(held || floor || out)) {
    stuck = !go(q.x + dx * k, q.y, q.z) | (!floor && !held ? !go(q.x, q.y + dy, q.z) : !go(q.x, q.y + dy * k, q.z));
  }
  if (!held && out && (s.userData.round = stuck || (s.userData.round && !free(s, q.x, q.y, FRONT)))) z = FRONT + DEEP + 0.1;
  go(q.x, q.y, q.z + (z - q.z) * k);
  if (Math.abs(dx) + Math.abs(dy) + Math.abs(z - q.z) > 0.004) {
    wakeUp(2);
    setSettle(Math.max(settle, 2));
  }
}
function tidy() {
  const left = s => slotPos(s.userData.at).x <= s.position.x,
    l = [...slots].sort((a, b) => a.position.x - b.position.x);
  l.forEach(s => left(s) && step(s));
  l.reverse().forEach(s => left(s) || step(s));
} // the front one of a row that moves goes first

export let before = null; // the places as they were when the CD was taken, so that a row it only passed closes up again
export function shelve() {
  // the carried case follows the pointer, and the others make room for it
  ray.setFromCamera(P, cam);
  const d = ray.ray,
    on = z =>
      d.direction
        .clone()
        .multiplyScalar((z - d.origin.z) / d.direction.z)
        .add(d.origin),
    at = on(1.45),
    low = on(2.21),
    near = (v, a, b) => Math.min(b, Math.max(a, v));
  slide.copy(on(FRONT + 0.71)).setZ(FRONT);
  /* pointed at where the spines stand, held in front of them */ slide.x = near(slide.x, -5.1, 7.1);
  slide.y = near(slide.y, -2.5, 2.6);
  let to = carried.userData.at;
  if (at.y > 0 && Math.abs(at.x - RX) < 1.1) to = (at.y > 1.49 ? 0 : PER) + near(Math.round((at.x - (RX - 0.69)) / 0.125), 0, PER - 1);
  else if (low.y < 0.1) {
    const c = CELLS.reduce((b, x, i) => (Math.abs(low.x - x - 0.97) < Math.abs(low.x - CELLS[b] - 0.97) ? i : b), 0);
    to = BOX + (low.y > -1.6 ? 0 : CELL * 4) + c * CELL + near(Math.round((low.x - CELLS[c] - 0.11) / 0.125), 0, CELL - 1);
  }
  before ??= {at: new Map(slots.map(s => [s, s.userData.at])), slot: S.slot};
  if (to === carried.userData.at) return;
  const out = S.out && slots.find(s => before.at.get(s) === before.slot);
  before.at.forEach((a, s) => {
    s.userData.at = a;
  });
  makeRoom(
    slots.map(s => s.userData),
    carried.userData,
    to
  );
  if (out) S.slot = out.userData.at;
}

// other files change these through a function, as an import can only be read
export const setBefore = v => (before = v);
