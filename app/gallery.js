// The gallery of machines: what there is, which ones are in your stack, and a closer look at each with a simple explanation
import './room.js';
import {deck} from '../scene/index.js';
import {on} from '../scene/view.js';
import {reflect} from './amplifier.js';
import {CATALOG, KINDS, partOf} from './catalog.js';
import {$, node, store} from './helpers.js';
import {sound} from './machine-sounds.js';
import {S} from './stage.js';
import {FINGER, fx, say, st} from './state.js';

const byId = id => CATALOG.find(m => m.id === id),
  decks = CATALOG.filter(m => m.kind !== 'out'),
  old = store.get('decksout', []); // before models could be chosen only the machines taken out were remembered
/* Your stack, from below. Of each kind there is one: the models of a kind do the same work, and share their settings */
let stack = store
  .get(
    'stack',
    ['rv', 'sp', 'eq', 'sa', 'cd'].filter(id => !old.includes(id))
  )
  .filter(id => decks.some(m => m.id === id))
  .filter((id, i, all) => all.findIndex(x => byId(x).kind === byId(id).kind) === i);
if (!stack.some(id => byId(id).kind === 'play')) stack.push('cd'); // without a player there is no music
export const inStack = id => stack.includes(id);
const twin = id => stack.find(x => x !== id && byId(x).kind === byId(id).kind);
/* The stack and the side panel follow the choice. A machine that is out does nothing to the sound */
function settleStack(now) {
  store.set('stack', stack);
  deck.stackUp(stack, now);
  for (const {kind, power} of decks) {
    if (!power) continue;
    const isIn = stack.some(id => byId(id).kind === kind);
    if (!isIn) fx[power] = false;
    $('sec-' + kind).hidden = !isIn;
  }
  if (!inStack('eq2')) fx.eqin = true; // only that model has a key for it
  deck.setPlayer(inStack('cd2') ? 'cd2' : 'cd');
  panelFollows();
}
/* The side panel is your stack: the same decks in the same order, each with its own name, display and controls. The CD with its songs stays on top */
const FACE = {cd: 'vfd', cd2: 'vfd2', eq: 'spec', eq2: 'spec2', sa: 'sa', sp: 'disp', am: 'watts', rv: 'rev', rv2: 'rev2'},
  VIEW = {play: 'vfdview', eq: 'eqview', sa: 'saview', sp: 'spview', am: 'amview', rv: 'revview'},
  part = kind => $(kind === 'play' ? 'cdplate' : 'sec-' + kind);
function panelFollows() {
  const top = [...stack].reverse().map(byId),
    focused = document.activeElement;
  for (const {id, kind, name, title} of top) {
    const plate = kind === 'play' ? part(kind) : part(kind).querySelector('.plate');
    plate.querySelector('b').textContent = name;
    plate.querySelector('span').textContent = title;
    if (kind !== 'play') $('steps').before(part(kind)); // the same elements, moved: sliders stay as they are
    const view = $(VIEW[kind]);
    if (view.dataset.face === FACE[id]) continue;
    const from = deck[(view.dataset.face = FACE[id])].g.canvas;
    view.width = from.width;
    view.height = from.height;
    view.getContext('2d').drawImage(from, 0, 0);
  }
  for (const el of document.querySelectorAll('aside [data-model]')) el.hidden = !inStack(el.dataset.model);
  $('jump').replaceChildren(
    ...top.map(({kind, name, title}) =>
      button(
        name,
        () => {
          // only up and down, under the row of names: the panel by itself beside the picture, the whole page below it
          const aside = document.querySelector('aside'),
            own = getComputedStyle(aside).overflowY !== 'visible';
          (own ? aside : window).scrollBy({
            top:
              part(kind).getBoundingClientRect().top -
              $('jump').getBoundingClientRect().height -
              (own ? aside.getBoundingClientRect().top : 0),
            behavior: 'smooth'
          });
        },
        {ariaLabel: `Show the ${title} ${name}`}
      )
    )
  );
  focused?.focus?.({preventScroll: true});
}
/* Tells what just happened to the stack; the CD player goes on showing the song. The open gallery covers the usual line, so it has its own */
let noteT;
function announce(t) {
  say(t, 3000);
  st.msg = '';
  $('galsay').textContent = t;
  clearTimeout(noteT);
  noteT = setTimeout(() => ($('galsay').textContent = ''), 3000);
}
function moved(id, before) {
  if (stack.join() === before) return;
  const i = stack.indexOf(id),
    title = k => byId(stack[k]).title;
  announce(
    `${title(i)} moved: ` +
      (i === stack.length - 1 ? 'now on top' : !i ? 'now at the bottom' : `now between ${title(i + 1)} and ${title(i - 1)}`)
  );
}
export function putDeck(id, isIn) {
  if (byId(id).kind === 'play' && S.tray > 0.01) return say('Close the tray first, then change the player');
  const other = twin(id),
    fromFocus = !isIn && focused === id;
  closeLook(); // so that you see it leave or arrive
  if (!isIn) stack = stack.filter(x => x !== id);
  else if (other)
    stack = stack.map(x => (x === other ? id : x)); // the same place
  else {
    const p = stack.findIndex(x => byId(x).kind === 'play');
    stack = p < 0 ? [...stack, id] : [...stack.slice(0, p), id, ...stack.slice(p)]; // keep the CD player on top by default
  }
  const {power} = byId(id);
  if (power && !other) fx[power] = isIn; // put back, it is switched on
  settle();
  if (fromFocus) deck.restoreFocus();
  else if (isIn) deck.followStack(S.near > 0 || !!lifted); // Take out keeps the user's current camera position
  const {title, name} = byId(id);
  announce(
    !isIn ? `${title} removed from your stack` : other ? `${name} is in, ${byId(other).name} is out` : `${title} added to your stack`
  );
}
function settle() {
  settleStack();
  reflect();
  sound('touch');
  draw();
  if (focused) showTakeOut(focused);
  if (deck.looking()) tell(deck.looking());
}
/* One place up or down */
function moveDeck(id, by) {
  const i = stack.indexOf(id),
    to = i + by;
  if (!(to in stack)) return;
  const before = stack.join();
  [stack[i], stack[to]] = [stack[to], stack[i]];
  settle();
  deck.followStack(S.near > 0 || !!lifted || !!deck.looking());
  moved(id, before);
}
/* By hand: a machine is dragged up or down by its front */
let lifted;
on.lift = id => {
  if (S.tray > 0.01) return void say('Close the tray first, then move a deck');
  if (st.busy || S.near || !deck.grab(id)) return false;
  lifted = id;
  sound('pull');
  navigator.vibrate?.(12);
  return true;
};
on.passed = () => sound('touch');
on.placed = () => {
  const before = stack.join();
  stack = deck.letGo();
  settleStack();
  draw();
  moved(lifted, before);
};

let focused = '';
const showTakeOut = id => {
  focused = id && inStack(id) && byId(id)?.power ? id : '';
  const b = $('takeout');
  b.hidden = !focused;
  if (focused) b.title = b.ariaLabel = `Take ${byId(focused).name} out of your stack`;
};
on.focus = showTakeOut;
$('takeout').onclick = () => focused && putDeck(focused, false);

/* Every machine comes in black and in silver, each by itself or the whole stack at once */
const finish = store.get('finish', {}),
  FINISHES = ['black', 'silver'],
  wears = id => finish[id] || byId(id).finish || 'black',
  dressed = decks.map(m => m.id);
function paintIn(ids, f) {
  for (const id of ids) {
    if (wears(id) === f) continue;
    deck.finish(id, (finish[id] = f));
    if (!todo.includes(id)) todo.push(id); // its picture is taken again
  }
  store.set('finish', finish);
  takePictures();
  sound('touch');
  draw();
  if (deck.looking()) tell(deck.looking());
}
for (const id of dressed) if (wears(id) !== 'black') deck.finish(id, wears(id));
const finishKeys = ids =>
  FINISHES.map(f =>
    button(f[0].toUpperCase() + f.slice(1), () => paintIn(ids, f), {
      className: 'finish ' + f,
      ariaPressed: String(ids.every(id => wears(id) === f))
    })
  );

/* ---------- the panel ---------- */
let kind = 'all';
const pictures = {};
const button = (textContent, onclick, more = {}) => node('button', {type: 'button', textContent, onclick, ...more});
const stackKey = id =>
  !decks.includes(byId(id))
    ? node('i', {textContent: 'Always in your system'})
    : inStack(id)
      ? byId(id).power
        ? button('Take out', () => putDeck(id, false))
        : node('i', {textContent: 'In your stack'})
      : button(twin(id) ? `Use instead of ${byId(twin(id)).name}` : 'Add to the stack', () => putDeck(id, true), {className: 'main'});
const placeKeys = (id, long) =>
  inStack(id)
    ? [
        [1, '▲', 'Move up'],
        [-1, '▼', 'Move down']
      ].map(([by, t, l]) =>
        button(long ? `${t} ${l}` : t, () => moveDeck(id, by), {
          ariaLabel: `${l}: ${byId(id).title}`,
          title: l,
          disabled: !(stack.indexOf(id) + by in stack)
        })
      )
    : [];
function draw() {
  $('kinds').replaceChildren(
    ...Object.entries({all: 'All', ...KINDS}).map(([k, l]) =>
      button(
        l,
        () => {
          kind = k;
          draw();
        },
        {ariaPressed: String(k === kind)}
      )
    )
  );
  $('theme').replaceChildren(node('span', {textContent: 'Whole stack'}), ...finishKeys(dressed));
  // the way of the music, with the machines it passes now
  $('path').replaceChildren(
    ...CATALOG.filter(m => (inStack(m.id) || m.kind === 'out') && !m.listens).map(m => node('span', {textContent: m.title}))
  );
  $('cards').replaceChildren(
    ...CATALOG.filter(m => kind === 'all' || m.kind === kind).map(m => {
      const pic = button('', () => openLook(m.id), {className: 'pic', ariaLabel: 'Look closer: ' + m.title});
      pic.append((pictures[m.id] ??= node('canvas', {width: 640, height: 290})));
      return node(
        'article',
        {className: inStack(m.id) || m.kind === 'out' ? 'card in' : 'card'},
        pic,
        node('h3', {}, m.title, node('small', {textContent: m.name})),
        node('p', {textContent: m.lead}),
        node(
          'div',
          {className: 'row'},
          button('Look closer', () => openLook(m.id)),
          stackKey(m.id),
          ...placeKeys(m.id),
          ...(dressed.includes(m.id) ? finishKeys([m.id]) : [])
        )
      );
    })
  );
}
/* The pictures are taken one at a time while nothing else happens, so that neither the start nor the panel has to wait for them */
const todo = CATALOG.map(m => m.id);
export function takePictures() {
  if (!todo.length) return;
  const calm = window.requestIdleCallback || (f => setTimeout(f, 60));
  calm(() => {
    if (st.busy || deck.looking() || S.near) return setTimeout(takePictures, 800);
    if (!todo.length) return;
    const id = todo.shift(),
      c = (pictures[id] ??= node('canvas', {width: 640, height: 290}));
    c.getContext('2d').drawImage(deck.portrait(id), 0, 0);
    setTimeout(takePictures, $('gallery').matches(':popover-open') ? 0 : 250);
  });
}
$('gallery').addEventListener('beforetoggle', e => e.newState === 'open' && draw());

/* ---------- a closer look ---------- */
export function openLook(id) {
  if (S.near || st.busy) return say('Put the CD down first, then look at a machine');
  $('gallery').hidePopover?.();
  $('app').classList.add('looking');
  $('look').hidden = false;
  tell(id);
  // the machine takes the part of the picture that the text leaves free
  const s = $('stage').getBoundingClientRect(),
    t = $('look').getBoundingClientRect(),
    wide = t.width < s.width * 0.7,
    w = wide ? (t.left - s.left) / s.width : 1,
    h = wide ? 1 : (t.top - s.top) / s.height;
  deck.look(id, {x: w / 2, y: h / 2, w, h});
  sound('touch');
}
export function closeLook() {
  if (!deck.looking()) return;
  deck.look(null);
  $('app').classList.remove('looking');
  $('look').hidden = true;
  deck.reanchor();
  sound('seat');
}
function tell(id) {
  const m = byId(id),
    list = CATALOG.map(x => x.id),
    go = d => openLook(list[(list.indexOf(id) + d + list.length) % list.length]),
    para = l => l.map(textContent => node('p', {textContent}));
  $('look').replaceChildren(
    node(
      'header',
      {},
      node('small', {textContent: `${KINDS[m.kind]}  ·  ${m.name}`}),
      node('h2', {textContent: m.title}),
      button('✕', closeLook, {id: 'lookend', ariaLabel: 'Close', title: 'Close (Esc)'})
    ),
    ...(inStack(id) ? [node('div', {className: 'row place'}, ...placeKeys(id, true))] : []),
    node(
      'div',
      {id: 'part', className: 'glass'},
      node('p', {
        textContent: m.parts.length
          ? `${FINGER ? 'Tap' : 'Click'} a button or a knob on the machine, and it tells you what it does. Drag to turn the machine, ${FINGER ? 'two fingers move it' : 'right-drag to move it'}.`
          : `Drag to turn it, ${FINGER ? 'two fingers move it. Pinch' : 'right-drag to move it. Scroll'} to come nearer.`
      })
    ),
    node('h3', {textContent: 'What is it?'}),
    ...para([m.what]),
    node('h3', {textContent: 'How does it work?'}),
    node('ol', {}, ...m.how.map(textContent => node('li', {textContent}))),
    ...(m.parts.length
      ? [
          node('h3', {textContent: 'Its parts'}),
          node('div', {id: 'parts', className: 'row'}, ...m.parts.map(p => button(p[1], () => showPart(p, true))))
        ]
      : []),
    node('h3', {textContent: 'Fun Fact'}),
    ...para([m.know]),
    ...(dressed.includes(id) ? [node('h3', {textContent: 'Finish'}), node('div', {className: 'row'}, ...finishKeys([id]))] : []),
    node(
      'div',
      {className: 'row foot'},
      button('◀', () => go(-1), {ariaLabel: 'Previous machine'}),
      stackKey(id),
      button('▶', () => go(1), {ariaLabel: 'Next machine'})
    )
  );
  $('look').scrollTop = 0;
}
function showPart([names, title, text], near) {
  on.tip('');
  $('part').replaceChildren(
    node('b', {textContent: title}),
    node('p', {textContent: text}),
    ...(near ? [button('Whole machine', () => tell(deck.looking()) || deck.lookAt(null))] : [])
  );
  for (const b of $('parts')?.children || []) b.setAttribute('aria-pressed', b.textContent === title);
  if (near) deck.lookAt(names[0]);
  $('look').scrollTo({top: 0, behavior: 'smooth'});
}
on.thud = () => sound('seat');
on.part = (name, tip) => {
  const p = partOf(deck.looking(), name);
  sound('touch');
  showPart(p || [[name], tip, ''], false);
};
addEventListener('resize', () => deck.looking() && openLook(deck.looking()));
settleStack(true);
