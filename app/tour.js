// The welcome and the tour
import './mixtape.js';
import {deck} from '../scene/index.js';
import {amp} from './amplifier.js';
import {$, clamp, node, store} from './helpers.js';
import {openAdd} from './insert.js';
import {discs} from './library.js';
import {open} from './panel.js';
import {sound} from './machine-sounds.js';
import {roomId, seeAllDecks, shotId, useShot} from './room.js';
import {live} from './sources.js';
import {S} from './stage.js';
import {FINGER, say, st} from './state.js';

/* ---------- the welcome and the tour ---------- */
/* Every step waits until you have really done it, in the room itself. Doing something further on skips what it makes needless */
export const tour = {i: -1, from: 0, pulled: 0, next: 0, did: false},
  slotName = () => (discs[0] ? 'slot:' + discs[0].id : null);
const STEPS = [
    {
      h: 'Meet your hi-fi',
      t: 'Your CD player, sound decks (equalizer, analyzer, processor, reverb), and loudspeakers stand right here. Let’s add a CD and play it.',
      btn: ['Next', () => tourTo(1)],
      ok: () => false
    },
    {
      h: 'Add your CD',
      t: 'Click the blank CD with the ring, or press Insert a CD to add your audio files, a folder, or a YouTube album.',
      at: () => 'slot:blank',
      btn: ['Insert a CD', () => openAdd()],
      ok: () => tour.did && !$('dlg').open && !st.busy
    },
    {
      h: 'Open the CD tray',
      t: 'Press the eject/tray button on the CD player to slide the tray out.',
      at: () => 'open',
      ok: () => S.tray > 0.9
    },
    {
      h: 'Pick your album',
      t: 'Click your CD in the box (with the ring around it) to pull it out.',
      at: slotName,
      skip: () => !discs.length,
      ok: () => S.out && st.disc && !st.busy
    },
    {
      h: 'Inspect front & back',
      t: () =>
        FINGER
          ? 'Tap the case to hold it, then drag to see the front and back cover. Pinch to zoom.'
          : 'Click the case to hold it, then drag to see the front and back cover. Scroll to zoom.',
      at: () => (S.near > 0.5 ? null : 'case'),
      skip: () => !discs.length,
      ok: () => S.near > 0.9 && tour.pulled > 120
    },
    {
      h: 'Open the case',
      t: 'Click the case, or press Open the case, to see the disc inside.',
      css: 'lid',
      skip: () => !discs.length,
      ok: () => S.lid > 0.9
    },
    {
      h: 'Put the disc in the tray',
      t: 'Click or drag the disc onto the open CD tray.',
      at: () => (S.near > 0.5 ? 'disc' : null),
      skip: () => !discs.length,
      ok: () => st.loc === 'tray' || st.loc === 'in'
    },
    {
      h: 'Close tray & play',
      t: 'Press the tray button to close it. Music starts automatically!',
      at: () => 'open',
      skip: () => !discs.length,
      ok: () => st.loc === 'in' && st.mode === 'play' && !st.busy
    },
    {
      h: 'Turn it up',
      t: () =>
        (live.on && !live.win.desk ? 'Keep the small sound window open: the music comes out of it. ' : '') +
        'Drag the big volume knob up or down.',
      at: () => 'vol',
      lost: 'Press Show panel and turn the volume up there. No deck in your stack has a big volume knob now.',
      begin: () => {
        tour.from = st.vol;
      },
      ok: () => Math.abs(st.vol - tour.from) > 0.05
    },
    {
      h: 'Save a song you love',
      t: 'Press ♡ Save at the bottom. It goes on your own CD, My favourites.',
      css: 'fav',
      later: 1,
      ok: () => tour.did
    },
    {
      h: 'Look around the room',
      t: () =>
        FINGER
          ? 'Drag to turn left or right. When close, drag with two fingers to slide up, down, left, or right. Pinch to zoom.'
          : 'Hold left- or right-drag to turn around. When close, Shift + right-drag (or W A S D) slides up, down, left, or right. Scroll to zoom.',
      begin: () => {
        tour.from = deck.angle();
      },
      ok: () => Math.abs(deck.angle() - tour.from) > 0.12
    },
    {
      h: 'Change the camera',
      t: () => `Press the camera button${FINGER ? '' : ', or V,'} to see it close, normal or wide.`,
      css: 'shot',
      begin: () => {
        tour.from = shotId;
      },
      ok: () => shotId !== tour.from
    },
    {
      h: 'Move a deck',
      t: 'Drag a deck up or down. The others make room.',
      at: () => {
        const l = decks(),
          mid = (l.length - 1) / 2; // the one in the middle first: it can go both ways
        return [...l].sort((a, b) => Math.abs(l.indexOf(a) - mid) - Math.abs(l.indexOf(b) - mid));
      },
      spot: l => l.reduce((p, id) => p || deck.grip(id), null),
      skip: () => decks().length < 2,
      begin: () => {
        if (innerWidth <= 860) {
          open(false); // with the panel below the picture, a finger moving up or down scrolls the page
          scrollTo(0, 0);
        }
        if (shotId !== 'normal') useShot('normal'); // near by, a drag turns the view
        tour.from = decks().join();
      },
      ok: () => decks().join() !== tour.from
    },
    {
      h: 'Choose your decks',
      t: 'Press Gallery. Swap a deck for another model, add one or take one out.',
      css: 'gallery',
      later: 1,
      begin: () => {
        tour.from = decks().sort().join();
      },
      ok: () => decks().sort().join() !== tour.from
    },
    {
      h: 'Everything in one place',
      t: () =>
        $('app').classList.contains('closed')
          ? 'Press Show panel, then press the name of a deck to see all its settings.'
          : 'Press the name of a deck at the top of the panel to see all its settings.',
      css: 'panel',
      later: 1,
      ok: () => tour.did
    },
    {
      h: 'Visit the other room',
      t: 'Press the button at the top left and choose another room.',
      css: 'room',
      begin: () => {
        tour.from = roomId;
      },
      ok: () => roomId !== tour.from
    },
    {
      h: 'Hang your own picture',
      t: 'Click a frame on the wall and choose a photo you like. It stays in your browser, so only you see it.',
      at: () => [0, 1, 2, 3].map(i => 'frame:' + i).find(n => deck.where(n)),
      lost: 'Drag the room to the side until you see a frame on the wall.',
      later: 1,
      ok: () => tour.did
    }
  ],
  PLAY = 7;
const decks = () => store.get('stack', []); // your stack from below, as the gallery keeps it
$('jump').addEventListener('click', e => {
  if (e.target.closest('button') && STEPS[tour.i]?.css === 'panel') tour.did = true;
});
const HELP = 'If you forget something, press the ? button at the top right to take the tour again.';
const fingers = t => (FINGER ? t.replace(/\b(c)lick/gi, (_, c) => (c === 'C' ? 'Tap' : 'tap')) : t);
const words = s => (typeof s.t === 'function' ? s.t() : s.t);
function tourTo(i) {
  tour.i = i;
  tour.pulled = 0;
  tour.next = 0;
  tour.did = false;
  if (STEPS[i]?.skip?.()) return tourTo(i + 1);
  const s = STEPS[i],
    end = i === STEPS.length;
  $('app').className = $('app').className.replace(/\s*\bt-\w+/g, '');
  $('ring').hidden = true;
  $('tour').hidden = i < 0;
  $('tour').classList.toggle('done', end);
  if (i < 0) return;
  $('tourno').textContent = end ? 'END OF TOUR' : `TRACK ${String(i + 1).padStart(2, '0')}/${String(STEPS.length).padStart(2, '0')}`;
  $('tourbar').style.width = (i / STEPS.length) * 100 + '%';
  $('tourskip').textContent = end ? 'Close' : 'Skip the tour';
  $('tourh').textContent = end ? 'Now it’s your deck' : s.h;
  $('tourt').textContent = fingers(end ? `Enjoy your music! ${HELP}` : words(s));
  const b = end ? [['Done', () => tourTo(-1)]] : [...(s.btn && s.btn[0] !== 'Next' ? [s.btn] : []), ['Next', () => tourTo(i + 1)]];
  $('tourbtns').replaceChildren(
    ...b.map(([textContent, onclick], k) => node('button', {type: 'button', textContent, onclick, className: k || s?.later ? '' : 'main'}))
  );
  if (end) {
    $('tourbar').style.width = '100%';
    $('app').classList.add('t-help');
    return;
  }
  if (s.at) seeAllDecks();
  if (s.at && shotId === 'wide') useShot('normal'); // from far away the thing to touch is too small, or behind this card
  s.begin?.();
  if (s.css) $('app').classList.add('t-' + s.css);
}
function tourTick() {
  const s = STEPS[tour.i];
  if (!s) return;
  const now = performance.now(),
    ring = $('ring');
  if (tour.next) {
    if (now > tour.next) tourTo(tour.i + 1);
    return;
  }
  if (tour.i >= 4 && tour.i < PLAY && STEPS[PLAY].ok()) return tourTo(PLAY + 1);
  if (discs.length && tour.i >= 4 && tour.i <= PLAY && st.loc === 'none' && !st.busy) return tourTo(3);
  if (s.need && !s.need() && !st.busy) return tourTo(1);
  if (s.ok()) {
    tour.next = now + 900;
    ring.hidden = true;
    $('tour').classList.add('done');
    $('tourbar').style.width = ((tour.i + 1) / STEPS.length) * 100 + '%';
    sound('seat');
    return;
  }
  if ($('dlg').open) tour.did = true;
  const p = s.at && !st.busy && (s.spot ? s.spot(s.at()) : deck.where(s.at()));
  ring.hidden = !p;
  if (s.lost && !st.busy) {
    const t = fingers(p ? words(s) : s.lost);
    if ($('tourt').textContent !== t) $('tourt').textContent = t;
  }
  if (p) {
    const z = clamp(p[2] * 2.1, 54, 150);
    ring.style.width = ring.style.height = z + 'px';
    ring.style.translate = `${p[0] - z / 2}px ${p[1] - z / 2}px`;
  }
}
const startTour = () => {
    store.set('toured', true);
    $('hello').close();
    amp();
    tourTo(0);
  },
  leaveTour = () => {
    store.set('toured', true);
    say(HELP, 8000);
  };
$('hellogo').onclick = startTour;
$('hello').addEventListener('close', () => store.set('toured', true));
$('hellono').onclick = () => {
  $('hello').close();
  leaveTour();
};
$('tourskip').onclick = () => {
  const end = tour.i === STEPS.length;
  tourTo(-1);
  if (!end) leaveTour();
};
$('tourbtn').onclick = () => (tour.i < 0 ? $('hello').showModal() : tourTo(-1));
$('stage').addEventListener(
  'pointermove',
  e => {
    if (e.buttons) tour.pulled += Math.abs(e.movementX) + Math.abs(e.movementY);
  },
  true
);
setInterval(tourTick, 120);
