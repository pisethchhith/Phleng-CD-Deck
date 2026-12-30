// The scene as the app sees it: changing rooms, drawing a picture
import {buildVintage} from './vintage.js';
import * as THREE from 'three';
import {A, disp} from './processor.js';
import {aim, glide, setGlide, setMap, size} from './camera.js';
import {backM, frontM, inlayM, insideM, labelM, plainM, spineM} from './case.js';
import {C, tray, vfd} from './cd-player.js';
import {BOX, CELL, ROOMS} from './config.js';
import {E, spec} from './equalizer.js';
import {show, turn, zoom} from './hand.js';
import {K} from './machine-parts.js';
import {hits, white} from './materials.js';
import {buildModern} from './modern.js';
import {pose, setBefore} from './motion.js';
import {shown} from './pointer.js';
import {rev, V} from './reverb.js';
import {floors, hang, indoors, reflectRoom, seeAll, seeInMirror, setMirrored, startMirror} from './room-parts.js';
import {shelfCase} from './shelf-cases.js';
import {sky} from './sky.js';
import {cones} from './speakers.js';
import {ease, hand, hover, S, setCarried} from './state.js';
import {inspect, look, lookAt, looking, portrait} from './inspect.js';
import {camera, press, stepBack, stroll, use, using, walking, wholeHifi} from './walk.js';
import {stackUp} from './stack.js';
import {rack, setSlots, slotPos, slots} from './storage-box.js';
import {tex} from './textures.js';
import {
  awake,
  cam,
  dom,
  high,
  key,
  lampL,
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
export const deck = {
  angle: () => orbit.getAzimuthalAngle(),
  where(name) {
    // where a thing stands on the screen: x, y and how big it looks there, in pixels
    const l = (K[name] ? [K[name]] : hits.filter(h => h.userData.act === name)).filter(shown);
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
  setRoom,
  setShot: camera,
  walking,
  using,
  use,
  press,
  stepBack,
  wholeHifi,
  stackUp,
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
  dim(on) {
    for (const s of [vfd, spec, rev, disp]) s.m.color.setScalar(on ? 0.45 : 1); // the dimmer
    wakeUp();
  },
  turn,
  zoom,
  show,
  cones,
  hang,
  paint() {
    A.paint();
    V.paint();
    E.paint();
    C.paint();
    tray.userData.paint();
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
  render(changed) {
    if (!ready) return;
    const strolls = stroll();
    if (glide && !strolls) {
      const k = Math.min(1, (performance.now() - glide.at) / 1100);
      aim(ease(k));
      if (k === 1) setGlide(null);
      wakeUp(4);
    }
    if (!strolls) {
      indoors();
      orbit.update();
    }
    inspect();
    pose();
    sky.drift(performance.now()); // shadows are redrawn only while something moves
    const now = [
      S.side,
      S.tray,
      S.lid,
      S.flip,
      S.fly,
      S.pull,
      S.out,
      S.slot,
      S.eq,
      S.blank,
      S.power,
      S.near,
      S.near && cam.position.toArray(),
      S.grip,
      S.grip && hand.at,
      slots.map(s => s.id),
      JSON.stringify(S.led),
      hover?.id
    ].join();
    if (now !== still) {
      setStill(now);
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
