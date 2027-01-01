// The scene as the app sees it: changing rooms, drawing a picture
import {buildVintage} from './vintage.js';
import * as THREE from 'three';
import {sa} from './analyzer.js';
import {disp} from './processor.js';
import {
  aim,
  cancelFollow,
  closeBy,
  focusShot,
  glide,
  level,
  reanchor,
  restoreFocus,
  setGlide,
  setMap,
  setShot,
  size,
  tickFollow
} from './camera.js';
import {backM, frontM, inlayM, insideM, labelM, plainM, spineM} from './case.js';
import {setPlayer, vfd} from './cd-player.js';
import {BOX, CELL, F, ROOMS, W} from './config.js';
import {spec} from './equalizer.js';
import {show, turn, zoom} from './hand.js';
import {K} from './machine-parts.js';
import {hits, white} from './materials.js';
import {buildModern} from './modern.js';
import {pose, setBefore} from './motion.js';
import {pick, shown} from './pointer.js';
import {rev} from './reverb.js';
import {rev2} from './reverb-80.js';
import {watts} from './amplifier-58.js';
import {vfd2} from './cd-player-939.js';
import {spec2} from './equalizer-7.js';
import {floors, hang, indoors, reflectRoom, seeAll, seeInMirror, setMirrored, startMirror} from './room-parts.js';
import {shelfCase} from './shelf-cases.js';
import {sky} from './sky.js';
import {cones} from './speakers.js';
import {ease, hand, hover, S, setCarried} from './state.js';
import {inspect, look, lookAt, looking, portrait} from './inspect.js';
import {deckView, endPlayer, followPlayer, followStack, grab, letGo, MACHINES, nextDeck, stackUp, wholeStack} from './stack.js';
import {cellView, rack, setSlots, slotPos, slots} from './storage-box.js';
import {tex} from './textures.js';
import {
  awake,
  cam,
  dom,
  high,
  key,
  lampL,
  on,
  orbit,
  ready,
  renderer,
  scene,
  setAwake,
  setHigh,
  setReady,
  setSettle,
  setStill,
  settle,
  shadows,
  still,
  wakeUp,
  wash
} from './view.js';

/* Drawing only when something changes: `awake` counts the frames still to draw after the last movement */
Object.assign(on, {cancelFollow, reanchor});
renderer.shadowMap.autoUpdate = false;
orbit.addEventListener('change', () => wakeUp(4));
for (const t of ['pointerdown', 'pointermove', 'wheel']) dom.addEventListener(t, () => wakeUp());
for (const t of ['pointerdown', 'pointerup', 'keydown', 'input', 'click']) addEventListener(t, () => wakeUp(), true); // the panel turns the same knobs
let late = 0,
  drew = 0;
export const built = {},
  build = {modern: buildModern, vintage: buildVintage};
function setRoom(id) {
  setMirrored(''); // a room is built the first time it is chosen
  setStill('');
  wakeUp();
  if (!(id in ROOMS)) id = 'modern';
  const r = ROOMS[(size.id = id)],
    first = !built[id];
  built[id] ??= build[id]();
  for (const k in built) built[k].visible = k === id;
  if (first && ready)
    renderer
      .compileAsync(scene, cam)
      .then(() => seeAll(() => renderer.render(scene, cam), 8))
      .catch(() => {}); // the lamps of this room change every material; those of a closed case would otherwise be made when the first CD comes out
  scene.background.set(r.bg);
  key.color.set(r.key[0]);
  key.intensity = r.key[1];
  lampL.color.set(r.lamp[0]);
  lampL.intensity = r.lamp[1];
  wash.intensity = r.wash;
  if (size.room !== r) {
    size.room = r;
    size();
  }
  if (ready) startMirror();
}
const machineOf = o => (o.parent === scene || !o.parent ? o : machineOf(o.parent));
const prevScalars = [],
  prevSlots = [],
  prevLed = Object.create(null);
let prevLedLen = 0,
  prevHover = null;
function stateChanged() {
  let diff = false;
  const cx = S.near ? cam.position.x : 0,
    cy = S.near ? cam.position.y : 0,
    cz = S.near ? cam.position.z : 0,
    ha = S.grip ? hand.at : null,
    hid = hover?.id ?? null;
  const vals = [S.side, S.tray, S.lid, S.flip, S.fly, S.pull, S.out, S.slot, S.eq, S.blank, S.power, S.near, cx, cy, cz, S.grip, ha];
  if (prevScalars.length !== vals.length) diff = true;
  else
    for (let i = 0; i < vals.length; i++)
      if (prevScalars[i] !== vals[i]) {
        diff = true;
        break;
      }
  if (diff) for (let i = 0; i < vals.length; i++) prevScalars[i] = vals[i];
  if (prevSlots.length !== slots.length) {
    diff = true;
    prevSlots.length = slots.length;
    for (let i = 0; i < slots.length; i++) prevSlots[i] = slots[i].id;
  } else
    for (let i = 0; i < slots.length; i++)
      if (prevSlots[i] !== slots[i].id) {
        diff = true;
        prevSlots[i] = slots[i].id;
      }
  if (hid !== prevHover) {
    diff = true;
    prevHover = hid;
  }
  let n = 0;
  for (const k in S.led) {
    n++;
    if (prevLed[k] !== S.led[k]) {
      diff = true;
      prevLed[k] = S.led[k];
    }
  }
  if (n !== prevLedLen) {
    diff = true;
    for (const k in prevLed) if (!(k in S.led)) delete prevLed[k];
    prevLedLen = n;
  }
  return diff;
}
export const deck = {
  angle: () => orbit.getAzimuthalAngle(),
  where(name) {
    // where a thing stands on the screen: x, y and how big it looks there, in pixels
    const l = (K[name] || hits.filter(h => h.userData.act === name))
      .filter(shown)
      .filter((o, i, all) => machineOf(o) === machineOf(all[0])); // two machines can have the same knob
    if (!l.length) return null;
    const b = new THREE.Box3();
    l.forEach(o => b.expandByObject(o));
    const c = b.getCenter(new THREE.Vector3()),
      far = c.distanceTo(cam.position),
      r = dom.getBoundingClientRect(),
      size = b.getSize(new THREE.Vector3()).length() / 2;
    c.project(cam);
    return Math.abs(c.x) > 1 || Math.abs(c.y) > 1
      ? null
      : [((c.x + 1) / 2) * r.width, ((1 - c.y) / 2) * r.height, ((size / far / Math.tan((cam.fov * Math.PI) / 360)) * r.height) / 2];
  },
  /* a free place on the front of a deck, to drag it by: no key or knob there, and nothing of the page over it */
  grip(id) {
    const {u, h} = MACHINES[id],
      r = dom.getBoundingClientRect(),
      v = new THREE.Vector3();
    for (const x of [-0.46, 0.46, -0.4, 0.4, -0.3, 0.3, -0.18, 0.18, 0])
      for (const y of [0.5, 0.22, 0.78]) {
        u.localToWorld(v.set(x * W, y * h, F)).project(cam);
        const at = [r.x + ((v.x + 1) / 2) * r.width, r.y + ((1 - v.y) / 2) * r.height];
        if (document.elementFromPoint(...at) !== dom) continue;
        if (pick({clientX: at[0], clientY: at[1]})?.userData.act === 'look:' + id) return [at[0] - r.x, at[1] - r.y, 22];
      }
    return null;
  },
  setRoom,
  setShot,
  nextDeck,
  wholeStack,
  stackUp,
  grab,
  letGo,
  setPlayer,
  look,
  lookAt,
  looking,
  portrait,
  S,
  K,
  vfd,
  spec,
  rev,
  disp,
  sa,
  vfd2,
  spec2,
  rev2,
  watts,
  finish: (id, name) => MACHINES[id].wear(name),
  dim(on) {
    for (const s of [vfd, spec, rev, disp, sa, vfd2, spec2, rev2, watts]) s.m.color.setScalar(on ? 0.45 : 1); // the dimmer
    wakeUp();
  },
  turn,
  zoom,
  show,
  cones,
  hang,
  paint() {
    for (const m of Object.values(MACHINES)) m.paint();
  },
  setArt(a) {
    setMap(frontM, tex(a.front));
    setMap(backM, tex(a.back));
    setMap(spineM, tex(a.spine));
    setMap(inlayM, tex(a.inlay));
    setMap(insideM, tex(a.inside));
    S.label = !!a.label;
    setMap(labelM, a.label ? tex(a.label) : white);
    wakeUp();
  },
  setRack(list) {
    setStill('');
    setCarried(setBefore(null));
    wakeUp(); // [{id, tip, front, spine}] in slot order
    for (const s of slots) {
      rack.remove(s);
      hits.splice(hits.indexOf(s), 1);
      s.userData.papers.forEach(m => {
        m.map.dispose();
        m.dispose();
      });
    }
    setSlots(list.map(d => shelfCase(d, slotPos(d.at))));
    seeInMirror(rack);
  },
  capacity: BOX + CELL * 8,
  async prepare() {
    // gets every material ready in the background, once, with the room's own lights
    const spare = [labelM, plainM].map(m => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), m);
      o.visible = false;
      scene.add(o);
      return o;
    });
    try {
      await renderer.compileAsync(scene, cam);
    } catch {
      /* it is then done on the first frame */
    }
    spare.forEach(o => scene.remove(o));
    seeAll(() => renderer.render(scene, cam));
    setReady(true);
    wakeUp(60);
    setTimeout(startMirror, 300); // the first picture goes ahead
  },
  closeBy,
  isFocused: id => {
    const m = MACHINES[id];
    return !!m?.inn && Math.abs(orbit.target.y - (m.u.userData.home + m.h / 2)) < 0.8 && cam.position.distanceTo(orbit.target) < 12;
  },
  focusDeck: id => {
    focusShot(deckView(id));
    on.focus?.(id);
  },
  restoreFocus,
  isCellFocused: c => {
    const [, , y, , , x] = cellView(c);
    return Math.abs(orbit.target.x - x) < 0.8 && Math.abs(orbit.target.y - y) < 0.8 && cam.position.distanceTo(orbit.target) < 10;
  },
  focusCell: c => setShot('close', false, cellView(c)),
  inCellFocus: () => [0, 1, 2, 3, 4, 5, 6, 7].some(c => deck.isCellFocused(c)),
  exitFocus() {
    if (Object.keys(MACHINES).some(id => deck.isFocused(id))) {
      wholeStack();
      return true;
    }
    if (deck.inCellFocus()) {
      setShot('normal');
      return true;
    }
    return false;
  },
  followPlayer,
  endPlayer,
  followStack,
  cancelFollow,
  reanchor,
  stats: () => ({
    calls: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
    geos: renderer.info.memory.geometries,
    texs: renderer.info.memory.textures,
    progs: renderer.info.programs?.length ?? 0
  }),
  render(changed) {
    if (!ready || document.hidden) return;
    const nowMs = performance.now();
    let glideDone = false;
    if (glide) {
      const k = Math.min(1, (nowMs - glide.at) / glide.ms);
      aim(ease(k));
      if (k === 1) {
        setGlide(null);
        glideDone = true;
      }
      wakeUp(4);
    }
    tickFollow(nowMs, glideDone);
    indoors();
    level();
    orbit.update();
    inspect();
    pose();
    sky.drift(performance.now()); // shadows are redrawn only while something moves
    if (stateChanged()) {
      setSettle(24);
      wakeUp();
    }
    if (settle > 0) {
      setSettle(settle - 1);
      renderer.shadowMap.needsUpdate = true;
    }
    if (awake <= 0 && !changed) {
      drew = 0;
      return;
    }
    setAwake(awake - 1);
    const t0 = performance.now();
    if (high && drew) {
      late = t0 - drew > 42 ? late + 1 : Math.max(0, late - 2);
      if (late > 45) {
        setHigh(false);
        shadows();
        renderer.shadowMap.needsUpdate = true; // the smaller shadow is drawn at once: without one nothing lit by the lamp can be drawn
        size.w = 0; // a new size empties the picture, so this comes before drawing
        size();
        for (const f of Object.values(floors)) if (f.k) f.k.value = 0;
        wakeUp();
      }
    }
    reflectRoom();
    renderer.render(scene, cam);
    sky.drawn(performance.now() - t0);
    drew = t0; // fewer than 24 pictures a second for a while: the plain picture from now on
  }
};
