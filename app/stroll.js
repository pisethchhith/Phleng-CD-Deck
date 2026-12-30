// Walking through the room: the keys, what the screen tells you, and a stick for fingers. The walking itself is in scene/walk.js
import './room.js';
import {deck} from '../scene/index.js';
import {on} from '../scene/view.js';
import {CATALOG} from './catalog.js';
import {$, node, store} from './helpers.js';
import {press} from './machine-sounds.js';
import {useShot} from './room.js';
import {S} from './stage.js';
import {FINGER, say} from './state.js';

const NAMES = {cds: 'Choose a CD', cabinet: 'Look through the cabinet', spk: 'Look at the loudspeakers'},
  name = id =>
    NAMES[id] ||
    (id.startsWith('frame:')
      ? 'Hang your own picture'
      : `Use the ${CATALOG.find(m => m.id === id).title.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}`);
let shown = '';
on.aim = (id, points) => {
  $('aim').firstElementChild.setAttribute('points', points.map(p => p.join()).join(' '));
  if ((id || '') === shown) return;
  shown = id || '';
  $('usebtn').hidden = !id;
  if (id) $('usebtn').replaceChildren(...(FINGER ? [] : [node('kbd', {textContent: 'E'}), ' ']), name(id));
};
const paint = (on.walk = (mode, used, locked) => {
  $('app').classList.toggle('walking', mode === 'walk');
  $('app').classList.toggle('using', mode === 'use');
  $('exitbtn').hidden = mode !== 'use';
  $('stick').hidden = !FINGER || mode !== 'walk';
  if (mode === 'walk' && !FINGER && !locked && !store.get('walked', false)) {
    store.set('walked', true);
    say('W A S D to walk. Click the room once and the mouse turns your head; Esc gives it back.', 9000);
  }
});
paint(deck.walking() ? 'walk' : '');
$('usebtn').onclick = () => deck.use();
$('exitbtn').onclick = () => deck.stepBack();
if (FINGER) $('exitbtn').firstElementChild.remove(); // no Esc key there

/* By the place of the key and not its letter, so it also works on a Khmer keyboard */
const WAY = {KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0]},
  held = new Set();
const go = () => deck.press(...[...held].reduce(([x, z], k) => [x + WAY[k][0], z + WAY[k][1]], [0, 0]));
export function walkKey(e) {
  const using = deck.using();
  if (e.code in WAY) {
    if (S.near) return true;
    if (!e.repeat) {
      if (using) deck.stepBack();
      else if (!deck.walking()) useShot('walk');
      held.add(e.code);
      go();
    }
    return true;
  }
  if (e.code === 'KeyE' && (using || deck.walking())) {
    if (e.repeat || S.near) return true;
    press('eqon');
    using ? deck.stepBack() : deck.use();
    return true;
  }
  if (e.key === 'Escape' && using) {
    deck.stepBack();
    return true;
  }
  return false;
}
const still = () => {
  held.clear();
  go();
};
addEventListener('keyup', e => held.delete(e.code) && go());
addEventListener('blur', still);
{
  // the stick: how far you push it is how fast you go
  const s = $('stick'),
    knob = s.firstElementChild,
    at = e => {
      const r = s.getBoundingClientRect(),
        R = r.width / 2,
        x = (e.clientX - r.left) / R - 1,
        y = (e.clientY - r.top) / R - 1,
        k = 1 / Math.max(1, Math.hypot(x, y));
      deck.press(x * k, y * k);
      knob.style.translate = `${x * k * R * 0.55}px ${y * k * R * 0.55}px`;
    };
  s.onpointerdown = e => {
    s.setPointerCapture(e.pointerId);
    at(e);
  };
  s.onpointermove = e => s.hasPointerCapture(e.pointerId) && at(e);
  s.onpointerup = s.onpointercancel = () => {
    deck.press(0, 0);
    knob.style.translate = '';
  };
}
