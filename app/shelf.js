// Carrying CDs by hand, and their places on the shelf
import {lidTo, setToken, shownCD, token, trayTo} from './player.js';
import {deck} from '../scene/index.js';
import {amp, reflect} from './amplifier.js';
import {$, store} from './helpers.js';
import {discs, setDiscs} from './library.js';
import {sound} from './machine-sounds.js';
import {settle} from './order.js';
import {bar, shelf} from './panel.js';
import {S, tween} from './stage.js';
import {say, st} from './state.js';

/* By hand: the disc is carried between its case and the tray, and the cases can be put in any order */
let hands = null;
export function pickUp() {
  // the disc is picked up; the other end gets ready for it
  if (st.busy || !st.disc || !st.power || (st.loc !== 'case' && st.loc !== 'tray')) return false;
  amp();
  setToken(token + 1);
  st.busy = true;
  bar();
  sound('lift');
  say(st.loc === 'case' ? 'Drop it on the tray' : 'Drop it in its case', 9000);
  hands = {from: st.loc, ready: Promise.all([tween('grip', 1, 110), lidTo(1), st.loc === 'case' && trayTo(1)])};
  return true;
}
export async function letGo(onTray) {
  const h = hands;
  if (!h) return;
  hands = null;
  const to = onTray === false ? h.from : onTray ? 'tray' : 'case';
  try {
    await h.ready;
    sound('seat');
    S.fly = to === 'tray' ? 1 : 0;
    await tween('grip', 0, 260);
    st.loc = to;
    if (to === 'tray') {
      lidTo(0);
      say('Press the tray or Play to load the disc', 6000);
    } else {
      say('', 0);
      await Promise.all([trayTo(0), h.from === 'tray' && lidTo(0)]);
    }
  } finally {
    st.busy = false;
    bar();
    reflect();
  }
}
export const slide = () => {
  amp();
  sound('slide');
};

export let placed = new Map(),
  blankAt = 0;
export const spot = d => placed.get(d.id) ?? deck.capacity - 1,
  SHELF = 'places-cabinet',
  rank = p => (p + 120) % 144; // the cabinet fills first, then the box on top

export function settleIn() {
  const saved = Object.fromEntries(Object.entries(store.get(SHELF, {})).filter(([, p]) => p >= 24));
  placed = settle(
    discs.map(d => d.id),
    saved,
    deck.capacity,
    24
  );
  const used = new Set(placed.values());
  blankAt = [...Array(deck.capacity - 24).keys()].map(i => i + 24).find(i => !used.has(i)) ?? deck.capacity - 1;
  store.set(SHELF, Object.fromEntries(placed));
}
export function arrange(p) {
  // places after a drag, or just the order from the list
  sound('case');
  if (Array.isArray(p)) {
    const ids = p.filter(id => placed.has(id)),
      at = ids.map(id => placed.get(id)).sort((a, b) => rank(a) - rank(b));
    p = Object.fromEntries(ids.map((id, i) => [id, at[i]]));
  }
  for (const id in p) placed.set(id, p[id]);
  store.set(SHELF, Object.fromEntries(placed));
  setDiscs(
    [...discs].sort((a, b) => (placed.has(a.id) ? rank(placed.get(a.id)) : 1e9) - (placed.has(b.id) ? rank(placed.get(b.id)) : 1e9))
  );
  store.set(
    'order',
    discs.map(d => d.id)
  );
  if (S.out && st.disc) S.slot = spot(shownCD());
  if ($('dlg').open) shelf();
}
