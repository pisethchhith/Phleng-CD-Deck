// What every button and key does
import {searched} from './search.js';
import {deck} from '../scene/index.js';
import {curve7, nextMode, OFF, pickRoom, pickSide, preset, PROC, processor, roomKey, shared, TOG, toggle} from './amplifier.js';
import {takeBlank} from './artwork/art.js';
import {codeOf, nameOf, singers} from './artwork/design.js';
import {$, node, store} from './helpers.js';
import {openAdd} from './insert.js';
import {keyIn} from './names.js';
import {openLook} from './gallery.js';
import {discs} from './library.js';
import {sound} from './machine-sounds.js';
import {love} from './mixtape.js';
import {PROGRAMS} from './reverb.js';
import {open} from './panel.js';
import {
  choose,
  eject,
  leave,
  lidTo,
  playTrack,
  power,
  putBack,
  run,
  setBag,
  setDown,
  setToken,
  shownCD,
  step,
  token,
  toTray,
  trayTo,
  unload
} from './player.js';
import {liveSound} from './sources.js';
import {S, tween} from './stage.js';
import {fx, PRESETS, say, st} from './state.js';
import {src} from './youtube.js';

export const caption = on => {
  const D = shownCD();
  $('stage').classList.toggle('holding', on);
  $('held').hidden = !on;
  if (on && D)
    $('held').firstElementChild.replaceChildren(
      node('b', {textContent: nameOf(D)}),
      node('span', {textContent: [codeOf(D), singers(D) || D.artist].filter(Boolean).join('  ·  ')})
    );
};
const handle = back =>
  run(async () => {
    await lidTo(0);
    S.flip = 0;
    deck.show(back, false, true);
    sound('pull');
    caption(true);
    say('', 0);
    await tween('near', 1, 680);
  }, true); // the case is picked up, front or back first

/* The CD-939's number keys, as on a real player: a digit waits 2.5 s for a second one, unless the disc has no such longer number */
let keyT, keyDisc;
const untype = () => {
  clearTimeout(keyT);
  st.typed = '';
};
function goTo(v) {
  untype();
  const n = st.disc === keyDisc && st.disc?.tracks.length;
  if (!v || !n) return;
  return v <= n ? playTrack(v - 1) : say(`This disc has ${n} tracks`, 2500);
}
function press(digit) {
  if (!st.disc) return (untype(), say('No disc'));
  if (st.disc !== keyDisc) untype();
  keyDisc = st.disc;
  const r = keyIn(st.typed, digit, st.disc.tracks.length);
  if (typeof r === 'number') return goTo(r);
  clearTimeout(keyT);
  st.typed = r;
  keyT = setTimeout(() => goTo(+r), 2500);
}
export async function act(a) {
  if (st.typed && /^(toggle|play|pause)$/.test(a)) return goTo(+st.typed);
  if (/^(stop|open|next|prev|power|disc|back|play1|t\d+|slot:.*)$/.test(a)) untype();
  if (a.startsWith('frame:')) {
    $('wallpic').dataset.i = a.slice(6);
    return $('wallpic').click();
  }
  if (a.startsWith('cell:')) {
    const c = +a.slice(5);
    return deck.isCellFocused(c) ? deck.setShot('normal') : deck.focusCell(c);
  }
  if (a.startsWith('look:')) {
    const id = a.slice(5);
    return deck.isFocused(id) ? deck.wholeStack() : deck.focusDeck(id);
  }
  if (a === 'slot:blank') {
    if (deck.inCellFocus()) deck.setShot('normal');
    return takeBlank();
  }
  if (a.startsWith('slot:')) {
    if (deck.inCellFocus()) deck.setShot('normal');
    return choose(discs.find(d => d.id === a.slice(5)));
  }
  if (a === 'look') return st.loc === 'none' ? say('Pull a CD from the box first') : S.near ? run(setDown, true) : handle(true);
  if ((a === 'case' || a === 'lid') && S.near)
    return run(() => {
      const o = S.lid < 0.5;
      deck.show(false, o);
      return lidTo(o ? 1 : 0);
    }, true); // opened and closed in the hand
  if (a === 'case' && S.lid < 0.5) return handle(false);
  if (a === 'case' || a === 'lid')
    return run(async () => {
      const o = S.lid < 0.5;
      await lidTo(o ? 1 : 0);
      if (o && !st.view) say('Drag the disc to the player, or click it', 6000);
    });
  if (a === 'insert' || a === 'input') return openAdd();
  if (a === 'info') return st.disc ? open($('app').classList.contains('closed')) : say('Pull a CD from the box first');
  if (a === 'play1' && st.view) {
    const d = st.view,
      i = Math.max(0, st.vi);
    if (d.kind === 'yt') liveSound(d.yt);
    return choose(d, true).then(ok => ok && playTrack(i));
  }
  if (a === 'fav') return st.loc === 'in' ? love(st.disc, st.i) : say('Play a CD first, then save the songs you love');
  if (a === 'play1') return playTrack(st.i);
  if (a === 'back') {
    if (st.view) return run(leave);
    setToken(token + 1);
    return run(putBack);
  }
  if (a === 'power') return power();
  if (PROC.includes(a) && !fx.dsp) return say(OFF);
  if (a === 'revon' && !fx.revpow) return say('The reverberation amplifier is off. Press its Power first.');
  if (/^sa(?!pow)/.test(a) && !fx.sapow) return say('The spectrum analyzer is off. Press its Power first.');
  if (a === 'sanoise' && !fx.sanoise && st.mode === 'play') await act('pause'); // the hiss alone, or you can't read it
  if (a.startsWith('sam:')) return pickSide(a.slice(4));
  if (/^am(?!pow)/.test(a) && !fx.ampow) return say('The amplifier is off. Press its Power first.');
  if (/^(eq(in|view|rev|mem|m:.|p:.*)|pre:.*)$/.test(a) && !fx.eqon) return say('The equalizer is off. Press its Power first.');
  if (a === 'ammode') return nextMode();
  if (a === 'revon' && shared() && fx.sur) return toggle('sur'); // the lit room goes off, whoever chose it
  if (TOG.includes(a)) return toggle(a);
  if (/^(eqrev|eqmem|eqm:.|eqp:.*|pre:.*)$/.test(a)) return curve7(a);
  if (a.startsWith('rvk:')) return roomKey(a.slice(4));
  if (a === 'revoff') return fx.revon ? toggle('revon') : shared() ? toggle('sur') : undefined;
  if (a === 'revroom') {
    const n = Object.keys(PROGRAMS);
    return pickRoom(n[(n.indexOf(fx.revprog) + 1) % n.length]);
  }
  if (a.startsWith('rev:')) return pickRoom(a.slice(4));
  if (/^(field.*|user|dyn|main|second|band|slope|dim|fs|spflat)$/.test(a)) return processor(a);
  if (a === 'eqflat') return preset('Flat');
  if (a === 'eqprev' || a === 'eqnext') {
    const n = Object.keys(PRESETS),
      i = n.indexOf(fx.preset);
    return preset(n[(i + (a === 'eqnext' ? 1 : -1) + n.length + (i < 0 && a !== 'eqnext' ? 1 : 0)) % n.length]);
  }
  if (!st.power) return say('The CD player is off. Press its Power first.');
  if (/^(next|prev)$/.test(a) && searched()) return;
  if (/^n\d$/.test(a)) return press(+a[1]);
  if (/^t\d+$/.test(a)) {
    const i = a.slice(1) - 1;
    return !st.disc
      ? say('No disc')
      : i < st.disc.tracks.length
        ? playTrack(i)
        : say(`This disc has ${st.disc.tracks.length} tracks`, 2500);
  }
  const s = src(),
    p = s?.pos();
  switch (a) {
    case 'disc':
      if (st.view) {
        const d = st.view,
          i = Math.max(0, st.vi);
        if (d.kind === 'yt') liveSound(d.yt);
        return choose(d, true).then(ok => ok && playTrack(i));
      }
      if (st.loc === 'case')
        return run(async () => {
          await toTray();
          say('Press the tray or Play to load the disc', 6000);
        });
      if (st.loc === 'tray') {
        setToken(token + 1);
        return run(unload);
      }
      break;
    case 'open':
      if (!st.disc)
        return run(async () => {
          const o = S.tray < 0.5;
          await trayTo(o ? 1 : 0);
          if (o) say('Pull a CD from the box, or press Insert CD', 6000);
        });
      if (st.loc === 'tray') return playTrack(st.i);
      if (st.loc === 'case') return run(() => trayTo(S.tray < 0.5 ? 1 : 0));
      setToken(token + 1);
      return run(async () => {
        await eject();
        st.loc = 'tray';
        say('Drag the disc back to its case, or click it', 6000);
      });
    case 'play':
      if (st.mode === 'pause' && s) {
        st.mode = 'play';
        s.play();
      } else if (st.mode !== 'play') playTrack(st.i);
      break;
    case 'pause':
      if (st.mode === 'play') {
        st.mode = 'pause';
        s.pause();
      } else if (st.mode === 'pause') {
        st.mode = 'play';
        s.play();
      }
      break;
    case 'toggle':
      return act(st.mode === 'play' ? 'pause' : 'play');
    case 'stop':
      setToken(token + 1);
      s?.stop();
      st.mode = 'stop';
      st.i = 0;
      break;
    case 'next':
      step(1);
      break;
    case 'prev':
      st.mode === 'play' && p?.t > 3 ? playTrack(st.i) : step(-1);
      break;
    case 'time':
      st.rem = !st.rem;
      break;
    case 'rand':
      st.rand = !st.rand;
      setBag(null);
      store.set('rand', st.rand);
      say(st.rand ? 'Shuffle on' : 'Shuffle off', 1800);
      break;
    case 'rep':
      st.rep = (st.rep + 1) % 3;
      store.set('rep', st.rep);
      say(['Repeat off', 'Repeat disc', 'Repeat track'][st.rep], 1800);
      break;
  }
}
