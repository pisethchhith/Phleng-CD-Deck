// Starts the app: keyboard, the loop that draws, and loading your CDs
import './tour.js';
import {deck} from '../scene/index.js';
import {bandsShown, knob, lit, N, push, reflect, tone} from './amplifier.js';
import {racks} from './artwork/art.js';
import {freshen} from './artwork/song-list.js';
import {act} from './controls.js';
import {cells, drawSpec, drawVfd, meter, motion, N2, TICK} from './displays.js';
import {closeLook, inStack, takePictures} from './gallery.js';
import {$, calm, mmss, store, wait} from './helpers.js';
import {db, discs, FATHER, pendingSaves, save, setDiscs} from './library.js';
import {press} from './machine-sounds.js';
import {inOrder} from './order.js';
import {drawProcessor, drawRings, processorKey, rings} from './processor-display.js';
import {drawSpectrum, spectrum} from './analyzer-display.js';
import {drawModels} from './model-displays.js';
import {bar, facts, ICON, panel} from './panel.js';
import {bag, ended} from './player.js';
import {goDeck, nextShot, paintRoom} from './room.js';
import {fileSrc, follow, live} from './sources.js';
import {hold} from './search.js';
import {S} from './stage.js';
import {FINGER, fx, say, st} from './state.js';
import {src, yt} from './youtube.js';

/* ---------- keyboard and frame loop ---------- */
addEventListener('keydown', e => {
  if (
    live.study ||
    document.querySelector('dialog[open]') ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
    (e.key === ' ' && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName))
  )
    return;
  if (deck.looking()) return e.key === 'Escape' ? closeLook() : undefined; // the keys belong to what you look at
  if ((deck.closeBy() || document.pointerLockElement) && /^[wasd]$/i.test(e.key)) return; // WASD pans the camera (handled in scene/camera.js)
  if (S.near && /^(Escape|Enter|r)$|^Arrow|^[+=-]$/i.test(e.key) && !(e.key === 'Enter' && /^(BUTTON|A)$/.test(e.target.tagName))) {
    e.preventDefault();
    const t = {ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25]}[e.key];
    return t
      ? deck.turn(...t)
      : e.key === 'Escape'
        ? act('look')
        : e.key === 'Enter'
          ? act('case')
          : /r/i.test(e.key)
            ? deck.show(false, S.lid > 0.5)
            : deck.zoom(e.key === '-' ? 0.85 : 1.18);
  }
  const f = {
    ' ': () => act('toggle'),
    ArrowRight: () => e.repeat || hold((arrow = 'next')),
    ArrowLeft: () => e.repeat || hold((arrow = 'prev')),
    ArrowUp: () => knob('vol', 1, true),
    ArrowDown: () => knob('vol', -1, true),
    e: () => act('open'),
    i: () => act('insert'),
    r: () => act('rep'),
    s: () => act('stop'),
    m: () => act('mute'),
    z: () => act('rand'),
    b: () => act('look'),
    f: () => act('fav'),
    l: () => {
      const entering = !document.pointerLockElement;
      deck.toggleLook();
      if (entering) say('Look mode: move mouse to look, WASD to pan, Esc to exit', 3000);
    },
    v: nextShot,
    PageUp: () => goDeck(-1),
    PageDown: () => goDeck(1)
  }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (f) {
    e.preventDefault();
    if (!e.repeat && !/^Arrow(Up|Down)$/.test(e.key)) press();
    f();
  }
});
let arrow = '';
// the list of keys takes the focus, so that each can be tried while it is open (Space would press the button again)
$('helpkeys').addEventListener('toggle', e => e.newState === 'open' && $('helpkeys').focus());
if (FINGER) {
  $('keysbtn').querySelector('span').textContent = 'Touch';
  $('keysbtn').title = 'What your fingers can do';
  $('keysbtn').ariaLabel = 'Touch';
}
addEventListener('keyup', e => {
  if (arrow && /^Arrow(Left|Right)$/.test(e.key)) act(arrow); // held long enough it was a search, and act() knows
  arrow = '';
});
export let vKey = '',
  sKey = '',
  rKey = '',
  pKey = '',
  aKey = '';
let beat = 0;
function showDisplays(now) {
  // a display is redrawn, and sent to the graphics card, only when what it shows has changed
  const D = st.disc,
    s = src(),
    p = st.mode === 'play' || st.mode === 'pause' ? s?.pos() : null,
    msg = now < st.msgT && st.msg,
    eqm = now < st.eqT && st.eqMsg;
  const v = [
    st.power,
    st.mode,
    st.loc,
    st.i,
    st.rep,
    st.rand,
    st.rem,
    fx.direct,
    fx.mute,
    msg,
    D?.id,
    D?.title,
    D?.tracks.length,
    p && Math.floor(st.rem ? p.d - p.t : p.t),
    (st.mode === 'pause' || st.mode === 'play') && now % 1000 > 550,
    st.open,
    st.toc,
    bag?.length,
    live.on,
    s?.name,
    ...meter.map(b => b.at + '/' + b.cap)
  ].join();
  const q = [
    st.power,
    bandsShown(),
    fx.pre,
    fx.bal,
    fx.preset,
    fx.eqon,
    fx.direct,
    eqm,
    live.on,
    s?.name,
    p && N && (s === fileSrc || live.on) ? N2().toFixed(1) : 0,
    ...cells.map(b => b.at + '/' + b.cap)
  ].join();
  const r = rings(),
    p3 = processorKey(now),
    s4 = spectrum(),
    fresh = !sKey; // an empty key: the panel opened, or the letters have just arrived
  const held = deck.looking(),
    slow = beat++ % 6 > 0,
    due = id => fresh || ((inStack(id) || held === id) && (!held || held === id || !slow)); // while you hold one deck, those in the dark behind it are drawn 5 times a second
  if (fresh) sKey = '-'; // once, also when the equalizer that uses this key is not in the stack
  const a = v !== vKey && due('cd'),
    b = q !== sKey && due('eq'),
    c = (r !== rKey || fresh) && due('rv'),
    d = (p3 !== pKey || fresh) && due('sp'),
    e = (s4 !== aKey || fresh) && due('sa');
  const m = drawModels(due, fresh, r);
  if (e) {
    aKey = s4;
    drawSpectrum();
  }
  if (c) {
    rKey = r;
    drawRings();
  }
  if (d) {
    pKey = p3;
    drawProcessor();
  }
  if (a) {
    vKey = v;
    drawVfd();
  }
  if (b) {
    sKey = q;
    drawSpec();
  }
  return a || b || c || d || e || m;
}
let last = 0,
  tick = 0,
  spin = 0,
  last5 = '';
setInterval(() => {
  const p = st.mode === 'play' && !st.busy ? src()?.pos() : null,
    one = (src() === yt && !st.disc.list) || (src() === fileSrc && !fileSrc.many);
  if (
    p &&
    performance.now() > follow &&
    st.disc.list &&
    st.disc.tracks[p.i].e &&
    p.t >= p.d - 0.15 &&
    yt.p.getPlayerState() === 1 &&
    yt.p.getVideoData?.().video_id === yt.id
  )
    return ended(); // the saved part of a long video is over
  if (p && performance.now() > follow) {
    if ((st.rep === 2 || st.rand) && one && p.i === st.i + 1 && p.t < 1.5) return ended();
    st.i = p.i;
  }
  if (yt.ready && st.loc !== 'in' && !yt.p.isMuted?.()) tone();
  if (document.hidden) return; // keep playback checks above running, skip DOM work while hidden
  const q = st.mode === 'play' || st.mode === 'pause' ? src()?.pos() : null;
  if (!$('seek').matches(':active')) $('seek').value = q?.d ? (q.t / q.d) * 1000 : 0;
  $('tout').textContent = mmss(q?.t);
  lit();
  const k = [st.i, st.loc, st.mode, st.rep, st.rand, st.disc?.id, st.view?.id].join();
  if (k !== last5) {
    last5 = k;
    if (st.mode === 'play') fx.sanoise = false; // music again: the hiss goes
    reflect(); // another recording can have another sampling frequency
    facts();
    bar();
    $('p-toggle')
      .querySelector('path')
      .setAttribute('d', ICON[st.mode === 'play' ? 'pause' : 'play']);
    $('p-rep').setAttribute('aria-pressed', st.rep > 0);
    $('p-rand').setAttribute('aria-pressed', st.rand);
  }
  if (performance.now() > st.msgT && $('say').textContent) $('say').textContent = '';
}, 200);
let raf = 0;
function frame(now) {
  if (document.hidden) {
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const want = !calm && st.loc === 'in' && (st.mode === 'play' || st.mode === 'read') ? 9 : 0;
  spin += (want - spin) * Math.min(1, dt * (want ? 1.6 : 6));
  if (!st.view) S.spin += spin * dt;
  push(now, dt);
  let changed = false;
  if (now - tick >= TICK - 2) {
    tick = now - tick > 200 ? now : tick + TICK;
    motion();
    changed = showDisplays(now);
  }
  deck.render(changed); // the light displays run at 30 frames a second
}
addEventListener('visibilitychange', () => {
  if (!document.hidden && !raf) {
    last = tick = performance.now();
    raf = requestAnimationFrame(frame);
  }
});
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) setInterval(() => fetch('api/ping').catch(() => {}), 60000); // keeps the local helper awake while the deck is open
let shown;
bar();
reflect();
if (!document.hidden) raf = requestAnimationFrame(frame);
const fonts = Promise.all(
  [
    '600 20px "Kantumruy Pro"',
    '500 20px "Kantumruy Pro"',
    '700 20px "Kantumruy Pro"',
    '400 20px Moul',
    '600 20px "Archivo Narrow"',
    '700 20px "Archivo Narrow"',
    '400 20px Michroma',
    '400 20px DotGothic16'
  ].map(f => document.fonts.load(f, 'Aក'))
).catch(() => {});
addEventListener('beforeunload', e => {
  if (pendingSaves() > 0) e.preventDefault();
});
(async () => {
  try {
    setDiscs((await db.all()).filter(d => d.kind !== 'sp').sort((a, b) => (a.id < b.id ? -1 : 1)));
  } catch {
    say('Your browser blocked saved CDs here, so changes may not stay after closing.', 8000);
  } // 'sp': Spotify CDs, tried once and taken out again
  if (!store.get('moved', false)) store.set('toured', store.get('toured', false)); // only somebody who was never here before gets the welcome
  if (!store.get('moved', false)) {
    for (const o of store.get('discs', []))
      if (!discs.some(d => d.id === o.id)) {
        const d = {kind: 'yt', artist: o.sub || '', ...o};
        discs.push(d);
        await save(d);
      }
    store.set('moved', true);
  }
  if (!store.get('nofather', false) && !discs.some(d => d.id === FATHER.id)) discs.unshift(FATHER);
  setDiscs(inOrder(discs, store.get('order', [])));
  await Promise.race([fonts, wait(2500)]);
  deck.paint();
  paintRoom();
  shown();
  await deck.prepare();
  $('wait').remove();
  await racks();
  setTimeout(takePictures, 2500);
  if (!store.get('toured', true) && !$('dlg').open) $('hello').showModal();
  freshen();
  fonts.then(() => {
    deck.paint();
    vKey = sKey = '';
  });
})();
const shownYet = new Promise(r => {
  shown = r;
});
shownYet
  .then(() => yt.boot())
  .then(ok => {
    if (ok) yt.cue(st.disc?.yt || discs.find(d => d.yt)?.yt || FATHER.yt);
    panel();
  })
  .catch(() => {}); // the player is made ready ahead of the first CD

// other files change these through a function, as an import can only be read
export const setVKey = v => (vKey = v);
export const setSKey = v => (sKey = v);
