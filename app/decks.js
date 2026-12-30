// The Decks menu: which machines are in your stack. One that is out does nothing to the sound
import './room.js';
import {deck} from '../scene/index.js';
import {reflect} from './amplifier.js';
import {$, node, store} from './helpers.js';
import {fx} from './state.js';

/* id: [name, what it is, its power] */
const DECKS = {
  eq: ['EQ-18', 'Graphic equalizer', 'eqon'],
  sp: ['SP-1000', 'Sound processor', 'dsp'],
  rv: ['RV-303', 'Reverberation amplifier', 'revpow']
};
const out = new Set(store.get('decksout', []).filter(id => id in DECKS));
export const inStack = id => !out.has(id);
function show(now) {
  deck.stackUp(inStack, now);
  for (const id in DECKS) {
    if (!inStack(id)) fx[DECKS[id][2]] = false; // taken out: the music goes past it
    $('sec-' + id).hidden = !inStack(id);
    $('deck-' + id).setAttribute('aria-pressed', inStack(id));
    $('deck-' + id).lastElementChild.textContent = inStack(id) ? 'In' : 'Out';
  }
}
export function putDeck(id, isIn) {
  if (isIn) out.delete(id);
  else out.add(id);
  store.set('decksout', [...out]);
  fx[DECKS[id][2]] = isIn; // put back, it is switched on
  show();
  reflect();
}
$('decks').append(
  node('p', {textContent: 'Your stack, from the top'}),
  node(
    'div',
    {className: 'deck'},
    node('b', {textContent: 'CD-257'}),
    node('span', {textContent: 'CD player'}),
    node('i', {textContent: 'Always'})
  ),
  ...Object.entries(DECKS).map(([id, [name, what]]) =>
    node(
      'button',
      {type: 'button', id: 'deck-' + id, className: 'deck', onclick: () => putDeck(id, !inStack(id))},
      node('b', {textContent: name}),
      node('span', {textContent: what}),
      node('i')
    )
  )
);
show(true);
