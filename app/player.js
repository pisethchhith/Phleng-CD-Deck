// Taking out, loading, playing and putting back a CD
import {deck} from '../scene/index.js';
import {sound} from './machine-sounds.js';
import {amp, reflect, tone} from './amplifier.js';
import {art, wear} from './artwork/art.js';
import {caption} from './controls.js';
import {calm, clamp, wait, WEB} from './helpers.js';
import {bar, open, panel} from './panel.js';
import {seeAllDecks} from './room.js';
import {spot} from './shelf.js';
import {fileSrc, live, liveSound, route} from './sources.js';
import {S, tween} from './stage.js';
import {say, st} from './state.js';
import {tour} from './tour.js';
import {src, yt} from './youtube.js';

const watchPlayer = async fn => {
  deck.followPlayer(S.near > 0 || deck.looking());
  try {
    return await fn();
  } finally {
    deck.endPlayer();
  }
};
export const trayTo = async v => {
  if (Math.abs(S.tray - v) < 0.01) return;
  st.open = v > 0;
  sound(v ? 'trayout' : 'trayin');
  await watchPlayer(async () => {
    await wait(calm ? 0 : 150);
    await tween('tray', v, 770);
  });
}; // the latch lets go first; the recorded end stop is heard as it arrives
export const lidTo = async v => {
  if (S.lid === v) return;
  if (S.flip) await tween('flip', 0, 540);
  if (v) sound('case');
  await tween('lid', v, 720);
  if (!v) sound('case');
};
export const setDown = () => S.near && (caption(false), setTimeout(() => sound('put'), calm ? 0 : 450), tween('near', 0, 600));
export async function run(fn, keep) {
  if (st.busy) {
    say('One moment, still moving', 1500);
    return false;
  }
  st.busy = true;
  bar();
  try {
    if (!keep) await setDown();
    await fn();
  } finally {
    st.busy = false;
    bar();
    reflect();
  }
  return true;
}
/* The CD in the player and the case that is out can be two different CDs: st.disc plays on while st.view, another one, is looked at. The playing CD's empty case makes room on top of the box, and takes its old place again afterwards. */
export const shownCD = () => st.view || st.disc;
const lift = async d => {
  await art(d);
  wear(d);
  S.slot = spot(d);
  S.pull = S.lid = S.fly = S.flip = S.spin = 0;
  S.out = true;
  seeAllDecks(); // from one deck you would not see where the CD goes
  sound('pull');
  setTimeout(() => sound('put'), calm ? 0 : 1290);
  await tween('pull', 1, 1440);
};
const stow = async () => {
  if (!S.out) return;
  await lidTo(0);
  if (S.flip) await tween('flip', 0, 540);
  sound('pull');
  setTimeout(() => sound('put'), calm ? 0 : 960);
  await tween('pull', 0, 1200);
  S.out = false;
};
export const leave = async () => {
  await stow();
  st.view = null;
  panel();
  const D = st.disc;
  await art(D);
  wear(D);
  sound('slide');
  await tween('side', 0, 620);
  S.aside = null;
  S.slot = spot(D);
  S.lid = S.flip = S.spin = 0;
  S.pull = S.fly = 1;
  S.out = true;
};
const bring = async () => {
  if (st.view) await leave();
};
const browse = async d => {
  if (d === st.disc) return leave();
  if (st.view) await stow();
  else {
    await lidTo(0);
    if (S.flip) await tween('flip', 0, 540);
    S.side = 0;
    S.aside = st.disc.id;
    S.out = false;
    sound('slide');
    await tween('side', 1, 620);
  }
  st.view = d;
  st.vi = -1;
  panel();
  open(true);
  await lift(d);
  say('The other CD plays on. Click it to go back, or click this one to look closer', 6000);
};
const pull = async d => {
  st.disc = d;
  st.i = 0;
  bag = null;
  if (d.yt) yt.cue(d.yt);
  panel();
  open(true);
  await lift(d);
  st.loc = 'case';
};
export const toTray = () =>
  watchPlayer(async () => {
    await Promise.all([lidTo(1), trayTo(1)]);
    await tween('fly', 1, 1150);
    st.loc = 'tray';
    lidTo(0);
  });
const shut = async () => {
  st.toc = false;
  if (!live.wait) say('', 0);
  await trayTo(0);
  st.loc = 'in';
  st.mode = 'read';
  sound('read');
  await wait(calm ? 10 : 2030);
  st.toc = true;
  await wait(calm ? 10 : 420);
  st.mode = 'stop';
}; // clamped, spun up and its contents read; then the track chart appears
export const eject = (ready = bring()) =>
  watchPlayer(async () => {
    src()?.stop();
    st.mode = 'stop';
    if (st.loc === 'in') {
      st.open = true;
      st.toc = false;
      sound('brake');
      await wait(calm ? 10 : 950);
    }
    await ready;
    await trayTo(1);
  }); // the disc is braked before the tray moves
export const unload = async () => {
  src()?.stop();
  st.mode = 'stop';
  st.i = 0;
  if (st.loc === 'case') return;
  await watchPlayer(async () => {
    const ready = bring();
    await Promise.all([eject(ready), ready.then(() => lidTo(1))]);
    st.loc = 'tray';
    await tween('fly', 0, 1150);
    st.loc = 'case';
    await Promise.all([lidTo(0), trayTo(0)]);
  });
};
export const putBack = async () => {
  await unload();
  await stow();
  st.disc = null;
  route();
  st.loc = 'none';
  open(false);
  panel();
};
export let token = 0;
export async function choose(d, swap) {
  // with a disc in the player another CD is only looked at, unless it is to take its place
  if (st.loc === 'in' && !swap) return d === shownCD() ? true : run(() => browse(d));
  if (d === st.disc) return true;
  token++;
  return run(async () => {
    if (st.disc) await putBack();
    await pull(d);
    if (!live.wait && tour.i < 0) say('Click the case to pick it up', 6000);
  });
}
export async function playTrack(i, off = 0) {
  if (!st.disc) return say('Pull a CD from the box, or press Insert CD');
  if (!st.power) power();
  amp();
  if (st.busy && !(st.loc === 'in' && st.mode === 'play')) return say('One moment, still moving', 1500); // the next song may start while a case is moving
  if (st.disc.kind === 'yt') liveSound();
  route();
  const me = ++token;
  st.i = clamp(i, 0, st.disc.tracks.length - 1);
  if (st.loc !== 'in')
    await watchPlayer(() =>
      run(async () => {
        if (st.loc === 'case') await toTray();
        await shut();
      })
    );
  if (st.disc?.kind === 'yt' && WEB && !yt.ok) {
    say('Waiting for YouTube…', 20000);
    if (!(await yt.boot())) await yt.boot(true);
    if (me !== token || !st.disc) return;
    if (yt.ok) {
      yt.cue(st.disc.yt);
      panel();
      say('', 0);
    }
  } // the player can still be loading, or need a second try
  if (live.wait && st.disc?.kind === 'yt') {
    say('Press Share once. It lets the displays, the equalizer and the disc work with YouTube.', 90000);
    await live.wait;
  }
  if (me !== token || !st.disc) return;
  route();
  tone();
  const s = src();
  if (!s)
    return say(
      WEB
        ? 'YouTube isn’t reachable. Check your internet connection.'
        : 'Claude blocks YouTube here. Play this CD in the Phleng CD deck app on your PC.',
      9000
    );
  try {
    st.mode = 'play';
    await s.go(st.i, off);
    if (performance.now() < st.msgT) say('', 0);
  } catch {
    if (me === token) {
      st.mode = 'stop';
      say('Playback didn’t start. Press Play again.');
    }
  }
}
export let bag = null; // tracks shuffle has still to play
function draw() {
  const all = st.disc.tracks.map((_, i) => i).filter(i => i !== st.i);
  bag ??= all;
  bag = bag.filter(i => i !== st.i);
  if (!bag.length) {
    bag = null;
    if (st.rep !== 1) return -1;
    bag = all;
  }
  return bag.length ? bag[(Math.random() * bag.length) | 0] : st.i;
}
function finish() {
  src()?.stop();
  st.mode = 'stop';
  st.i = 0;
  bag = null;
  say('End of disc', 3000);
}
export function ended() {
  if (!st.disc) return;
  if (st.rep === 2) return playTrack(st.i);
  if (st.rand) {
    const n = draw();
    return n < 0 ? finish() : playTrack(n);
  }
  if ((st.disc.list || (src() === fileSrc && fileSrc.many)) && st.i < st.disc.tracks.length - 1) return playTrack(st.i + 1);
  if (st.rep === 1) return playTrack(0);
  finish();
}
export function power() {
  st.power = !st.power;
  S.power = +st.power;
  if (!st.power) {
    token++;
    src()?.stop();
    st.mode = 'stop';
  }
  reflect();
}
export function step(n) {
  if (!st.disc) return;
  if (st.rand && n > 0) {
    const r = draw();
    return r < 0 ? say('Shuffle has played every track', 2500) : st.mode === 'stop' ? (st.i = r) : playTrack(r);
  }
  const l = st.disc.tracks.length,
    k = st.i + n,
    i = k < 0 ? 0 : k >= l ? (st.rep === 1 ? 0 : l - 1) : k;
  if (st.mode === 'play' || st.mode === 'pause') playTrack(i);
  else st.i = i;
}

// other files change these through a function, as an import can only be read
export const setToken = v => (token = v);
export const setBag = v => (bag = v);
