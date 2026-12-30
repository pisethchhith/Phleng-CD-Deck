// The pictures on your walls, the room and the camera you chose
import './panel.js';
import {ROOMS, SHOTS} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {on} from '../scene/view.js';
import {canvas} from '../scene/textures.js';
import {img} from './files.js';
import {$, store} from './helpers.js';
import {sound} from './machine-sounds.js';
import {S} from './stage.js';
import {say} from './state.js';
import {tour} from './tour.js';

/* Pictures you hang on the walls stay in this browser: they are never sent anywhere */
const WALL = () => caches.open('phleng-wall'),
  asPicture = async blob => {
    const u = URL.createObjectURL(blob);
    try {
      const i = await img(u),
        k = Math.min(1, 1400 / Math.max(i.width, i.height)),
        g = canvas(Math.round(i.width * k), Math.round(i.height * k));
      g.imageSmoothingQuality = 'high';
      g.drawImage(i, 0, 0, g.canvas.width, g.canvas.height);
      return g;
    } finally {
      URL.revokeObjectURL(u);
    }
  };
$('wallpic').addEventListener('cancel', () => {
  tour.did = true;
});
$('wallpic').onchange = async e => {
  tour.did = true; // the tour's step is done, also when no picture was chosen
  const f = e.target.files[0],
    i = +e.target.dataset.i;
  e.target.value = '';
  if (!f) return;
  let g;
  try {
    g = await asPicture(f);
  } catch {
    return say('That picture can’t be read. Use a JPEG or PNG. iPhone HEIC photos need converting first.', 8000);
  }
  deck.hang(i, g);
  sound('seat');
  try {
    const b = await new Promise(r => g.canvas.toBlob(r, 'image/jpeg', 0.92));
    await (await WALL()).put('wall-' + i, new Response(b));
  } catch {
    say('It hangs there now, but the browser had no room to remember it.', 6000);
  }
};
if (window.caches)
  WALL()
    .then(async c => {
      for (const i of [0, 1, 2, 3]) {
        const r = await c.match('wall-' + i);
        if (r) deck.hang(i, await asPicture(await r.blob()));
      }
    })
    .catch(() => {});
export let roomId = store.get('room2', 'modern');
if (!(roomId in ROOMS)) roomId = 'modern'; // the rooms of version 1.0 are gone
export function paintRoom() {
  deck.setRoom(roomId);
  for (const b of $('rooms').children) b.setAttribute('aria-pressed', b.dataset.r === roomId);
  $('roomname').textContent = ROOMS[roomId].name;
}
$('rooms').innerHTML = Object.entries(ROOMS)
  .map(([k, r]) => `<button type="button" data-r="${k}">${r.name}</button>`)
  .join('');
for (const b of $('rooms').children)
  b.onclick = () => {
    roomId = b.dataset.r;
    store.set('room2', roomId);
    paintRoom();
    $('rooms').hidePopover?.();
  };
export let shotId = store.get('shot', 'normal');
if (!(shotId in SHOTS)) shotId = 'normal';
deck.setShot(shotId, true);
const paintShot = () => {
  $('shotname').textContent = SHOTS[shotId].name;
  $('levels').hidden = shotId !== 'close';
};
paintShot();
export function useShot(id) {
  shotId = id;
  store.set('shot', id);
  paintShot();
  id === 'close' ? deck.wholeStack() : deck.setShot(id);
}
export function nextShot() {
  if (S.near) return;
  const l = Object.keys(SHOTS);
  useShot(l[(l.indexOf(shotId) + 1) % l.length]);
}
$('shotbtn').onclick = nextShot;
/* Up and down along the decks, in Close-up */
let deckAt = '';
on.deck = (id, last) => {
  deckAt = id;
  $('deckup').disabled = !id;
  $('deckdown').disabled = !!last;
};
on.deck('');
export const goDeck = n => !S.near && !deck.looking() && shotId === 'close' && deck.nextDeck(n);
$('deckup').onclick = () => goDeck(-1);
$('deckdown').onclick = () => goDeck(1);
export const seeAllDecks = () => deckAt && deck.wholeStack();
