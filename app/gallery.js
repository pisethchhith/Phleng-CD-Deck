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
  can = CATALOG.filter(m => m.power); // these can be taken out; the rest always stays
const out = new Set(store.get('decksout', []).filter(id => can.some(m => m.id === id)));
export const inStack = id => !out.has(id);
/* The stack and the side panel follow the choice. A machine that is out does nothing to the sound */
function settleStack(now) {
  deck.stackUp(inStack, now);
  for (const {id, power} of can) {
    if (!inStack(id)) fx[power] = false;
    $('sec-' + id).hidden = !inStack(id);
  }
}
export function putDeck(id, isIn) {
  if (isIn) out.delete(id);
  else out.add(id);
  store.set('decksout', [...out]);
  fx[byId(id).power] = isIn; // put back, it is switched on
  settleStack();
  reflect();
  sound('touch');
  draw();
  if (deck.looking()) tell(deck.looking());
}

/* Machines that come in more than one finish */
const finish = store.get('finish', {}),
  wear = id => deck.finish(finish[id] || byId(id).finishes[0]);
function paintIn(id, f) {
  finish[id] = f;
  store.set('finish', finish);
  wear(id);
  pictures[id]?.getContext('2d').drawImage(deck.portrait(id), 0, 0);
  sound('touch');
  draw();
  if (deck.looking()) tell(deck.looking());
}
for (const m of CATALOG) if (m.finishes) wear(m.id);
const finishKeys = m =>
  (m.finishes || []).map(f =>
    button(f[0].toUpperCase() + f.slice(1), () => paintIn(m.id, f), {
      className: 'finish ' + f,
      ariaPressed: String((finish[m.id] || m.finishes[0]) === f)
    })
  );

/* ---------- the panel ---------- */
let kind = 'all';
const pictures = {};
const button = (textContent, onclick, more = {}) => node('button', {type: 'button', textContent, onclick, ...more});
const stackKey = id =>
  byId(id).power
    ? button(inStack(id) ? 'Take out' : 'Add to the stack', () => putDeck(id, !inStack(id)), {className: inStack(id) ? '' : 'main'})
    : node('i', {textContent: 'Always in your system'});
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
  // the way of the music, with the machines it passes now
  $('path').replaceChildren(...CATALOG.filter(m => inStack(m.id) && !m.listens).map(m => node('span', {textContent: m.title})));
  $('cards').replaceChildren(
    ...CATALOG.filter(m => kind === 'all' || m.kind === kind).map(m => {
      const pic = button('', () => openLook(m.id), {className: 'pic', ariaLabel: 'Look closer: ' + m.title});
      pic.append((pictures[m.id] ??= node('canvas', {width: 640, height: 290})));
      return node(
        'article',
        {className: inStack(m.id) ? 'card in' : 'card'},
        pic,
        node('h3', {}, m.title, node('small', {textContent: m.name})),
        node('p', {textContent: m.lead}),
        node(
          'div',
          {className: 'row'},
          button('Look closer', () => openLook(m.id)),
          stackKey(m.id),
          ...finishKeys(m)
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
    node(
      'div',
      {id: 'part', className: 'glass'},
      node('p', {
        textContent: m.parts.length
          ? `${FINGER ? 'Tap' : 'Click'} a button or a knob on the machine, and it tells you what it does. Drag to turn the machine.`
          : `Drag to turn it. ${FINGER ? 'Pinch' : 'Scroll'} to come nearer.`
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
    node('h3', {textContent: 'Good to know'}),
    ...para([m.know]),
    ...(m.finishes ? [node('h3', {textContent: 'Finish'}), node('div', {className: 'row'}, ...finishKeys(m))] : []),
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
