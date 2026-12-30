// The side panel
import {racks} from './artwork/art.js';
import {canvas} from '../scene/textures.js';
import {amp, AMP, BANDS3, bind, NAMES, pickField, pickRate, pickRoom, preset, PROC, REV, STEP, TOG, toggle, upward} from './amplifier.js';
import {codeOf, nameOf, singers} from './artwork/design.js';
import {act} from './controls.js';
import {$, clamp, mmss, node, store} from './helpers.js';
import {discs, save} from './library.js';
import {setSKey, setVKey} from './main.js';
import {hold} from './search.js';
import {love, loved} from './mixtape.js';
import {fmtDate, parseCredits, parseTracks} from './names.js';
import {PROGRAMS} from './reverb.js';
import {FIELDS, SUBS} from './soundfield.js';
import {BANDS, hz, RANGE, SEVEN} from '../scene/config.js';
import {choose, playTrack, shownCD} from './player.js';
import {arrange} from './shelf.js';
import {live, liveSound} from './sources.js';
import {S} from './stage.js';
import {fx, PRESETS, say, st} from './state.js';
import {src, yt} from './youtube.js';

/* ---------- panel ---------- */
export const ICON = {
  prev: 'M4 4h3v16H4zM20 4v16L8 12z',
  play: 'M6 3v18l15-9z',
  pause: 'M5 4h5v16H5zM14 4h5v16h-5z',
  stop: 'M5 5h14v14H5z',
  next: 'M17 4h3v16h-3zM4 4v16l12-8z',
  open: 'M12 4l9 10H3zM3 17h18v3H3z',
  rand: 'M16 3l5 4-5 4V8h-2.5L7 18H3v-2h3l6.500-10H16zM3 6h4l2 3-1.300 2L6 8H3zM16 13l5 4-5 4v-3h-3.500l-2-3 1.300-2 1.700 3H16z',
  rep: 'M7 6h10V3l5 5-5 5v-3H7v4H3V6zM17 18H7v3l-5-5 5-5v3h10v-4h4v8z'
};
$('keys').innerHTML = [
  ['prev', 'Previous track. Hold to search back'],
  ['toggle', 'Play or pause'],
  ['stop', 'Stop'],
  ['next', 'Next track. Hold to search forward'],
  ['open', 'Open or close tray'],
  ['rand', 'Shuffle'],
  ['rep', 'Repeat']
]
  .map(
    ([a, l]) =>
      `<button type="button" id="p-${a}" aria-label="${l}" title="${l}" class="${a === 'toggle' ? 'main' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[a] || ICON.play}"/></svg></button>`
  )
  .join('');
for (const b of $('keys').children) b.onclick = () => act(b.id.slice(2));
for (const a of ['prev', 'next']) $('p-' + a).onpointerdown = () => hold(a);
const key = k => `<button class="key" type="button" id="t-${k}">${NAMES[k]}</button>`,
  sliders = l =>
    l
      .map(
        k =>
          `<label class="sl">${NAMES[k]} <input class="led" id="k-${k}" type="range" min="${upward(k) ? 0 : -1}" max="1" step="any"><output id="o-${k}"></output></label>`
      )
      .join('');
const keys = (id, l) => ($(id).innerHTML = l.map(key).join(''));
keys('toggles', ['eqon']);
keys('spkeys', ['dsp', ...PROC.filter(k => k !== 'sur'), 'mute']);
keys('revkey', ['revpow', 'revon']);
keys('amkeys', AMP);
keys('sakeys', ['sapow', 'satape', 'saout', 'sanoise']);
for (const m of ['L', 'LR', 'R']) $('m-' + m).onclick = () => act('sam:' + m);
for (const k of TOG) if ($('t-' + k)) $('t-' + k).onclick = () => act(k);
$('knobs').innerHTML = sliders(['pre']);
$('spflat').onclick = () => act('spflat');
$('fs').onchange = e => pickRate(e.target.value);
$('spknobs').innerHTML = sliders(['size', 'wall', 'seat', 'bal', 'centre', 'rear']);
$('echoknobs').innerHTML = sliders(SUBS);
$('toneknobs').innerHTML = sliders(['bass', 'treb', 'width', 'comp', 'drive']);
$('eqwknobs').innerHTML = SEVEN.map(
  (b, i) =>
    `<label class="sl">${hz(BANDS[b])}Hz <input class="led" id="k-eqw${i}" type="range" min="${-RANGE}" max="${RANGE}" step="any"><output id="o-eqw${i}"></output></label>`
).join('');
$('peqknobs').innerHTML = sliders(BANDS3);
$('revknobs').innerHTML = sliders(REV);
$('amknobs').innerHTML = sliders(['ambass', 'amtreb', 'ambal']);
$('saknobs').innerHTML = sliders(['saatt']);
for (const r of document.querySelectorAll('[id$=knobs] input')) bind(r.id.slice(2), r);
for (const b of document.querySelectorAll('aside [data-act]')) b.onclick = () => act(b.dataset.act);
for (const i of [0, 1, 2])
  $('slope' + i).onclick = () => {
    st.band = i; // the machine's key turns the slope of the band it stands on
    act('slope');
  };
for (const [id, l, f] of [
  ['revprog', PROGRAMS, pickRoom],
  ['field', {Off: 0, ...FIELDS}, n => (!fx.dsp ? act('fieldup') : n !== 'Off' ? pickField(n) : fx.sur && toggle('sur'))]
]) {
  if (id === 'revprog') $(id).append(node('option', {value: '', textContent: 'As the sound processor', hidden: true}));
  $(id).append(...Object.keys(l).map(n => node('option', {value: n, textContent: n})));
  $(id).onchange = e => f(e.target.value);
}
$('preset').append(...[...Object.keys(PRESETS), 'Custom'].map(p => node('option', {value: p, textContent: p})));
$('preset').onchange = e => preset(e.target.value);
for (const [id, k, lo, hi] of [
  ['s-db', 'db', 0.1, 6],
  ['s-pc', 'pc', 1, 20]
]) {
  const r = $(id);
  r.value = STEP[k];
  r.onchange = () => {
    const v = +r.value;
    STEP[k] = v ? clamp(k === 'pc' ? Math.round(v) : Math.round(v * 10) / 10, lo, hi) : k === 'db' ? 0.5 : 2;
    r.value = STEP[k];
    store.set('step' + k, STEP[k]);
    chips();
  };
}
const chips = () => {
  for (const b of $('chips').children) b.setAttribute('aria-pressed', +b.dataset.v === STEP.db);
};
$('chips').innerHTML = [0.1, 0.5, 1, 3].map(v => `<button type="button" data-v="${v}">${v} dB</button>`).join('');
for (const b of $('chips').children)
  b.onclick = () => {
    $('s-db').value = b.dataset.v;
    $('s-db').onchange();
  };
chips();

export function open(v) {
  setVKey(setSKey(''));
  $('app').classList.toggle('closed', !v);
  bar();
}
export function panel() {
  const D = shownCD();
  $('monitor').hidden = !(D && src() === yt);
  if (!D) return;
  $('title').textContent = nameOf(D);
  $('sub').textContent = [codeOf(D), singers(D) || D.artist].filter(Boolean).join('  ·  ');
  $('list').replaceChildren(
    ...D.tracks.map((t, i) => {
      const len = t.d || (D.tracks[i + 1]?.s ?? D.len) - t.s;
      return node(
        'li',
        {},
        node(
          'button',
          {
            type: 'button',
            onclick: () => {
              if (!st.view) return playTrack(i);
              st.vi = i;
              facts();
              say('Press Play this instead to change to this song', 5000);
            }
          },
          node('i', {textContent: i + 1}),
          node('span', {}, t.title, ...(t.artist && t.artist !== D.artist ? [node('small', {textContent: t.artist})] : [])),
          node('i', {textContent: len > 0 ? mmss(len) : ''})
        ),
        ...(D.kind === 'yt'
          ? [
              node('button', {
                type: 'button',
                className: 'love',
                textContent: loved(D, i) ? '♥' : '♡',
                ariaPressed: String(loved(D, i)),
                ariaLabel: `Save to my CD: ${t.title}`,
                title: loved(D, i) ? 'Take off my CD' : 'Save to my CD',
                onclick: () => love(D, i)
              })
            ]
          : [])
      );
    })
  );
  $('guess').hidden = !D.guess;
  $('ytlink').hidden = !D.yt;
  $('mixadd').hidden = !(D.list || (D.kind === 'yt' && D.tracks.length === 1));
  $('mixadd').textContent = D.mix ? 'Change the mixtape' : 'Add songs to this CD';
  $('edit').hidden = !!D.list || (D.kind === 'file' && D.files.length > 1);
  $('fxnote').textContent =
    st.disc.kind === 'yt'
      ? live.on
        ? 'YouTube’s sound is running through these controls. ' +
          (live.win.desk ? 'It comes out of this PC directly.' : 'Keep the small sound window open.')
        : live.can
          ? 'YouTube is playing on its own. Press Share when a CD starts to use these controls on it.'
          : 'YouTube only allows volume here. The rest works with your audio files.'
      : 'Everything here changes the sound of your files as they play. The files themselves stay as they are.';
  $('del').textContent = 'Remove from the box';
  $('f-edit').value = D.guess ? D.tracks.map(t => `${mmss(t.s)} ${t.title}${t.artist ? ` (${t.artist})` : ''}`).join('\n') : '';
  facts();
}
export function facts() {
  const D = shownCD(),
    v = st.view,
    at = v ? st.vi : st.i;
  if (!D) return;
  $('now').hidden = !v;
  if (v)
    $('now').textContent =
      `${st.mode === 'pause' ? 'Paused' : st.mode === 'play' ? 'Now playing' : 'In the player'}: ${[...new Set([st.disc.tracks[st.i]?.title, nameOf(st.disc)])].filter(Boolean).join('  ·  ')}`;
  const t = D.tracks[Math.max(0, at)] || {},
    rows = [
      ['Composer', t.composer || D.composer],
      ['Arranger', D.arranger],
      [D.kind === 'yt' ? 'Uploaded' : 'Date', fmtDate(D.kind === 'yt' ? D.date : t.date || D.date)],
      ['Genre', D.genre],
      ['Label', D.label],
      ['Channel', D.channel],
      ['Quality', D.kind === 'yt' ? 'YouTube stream' : t.q || D.q],
      ['Length', D.len ? `${D.tracks.length} ${D.tracks.length === 1 ? 'track' : 'tracks'}, ${mmss(D.len)}` : '']
    ].filter(r => r[1]);
  $('facts').replaceChildren(...rows.flatMap(([k, v]) => [node('dt', {textContent: k}), node('dd', {textContent: v})]));
  [...$('list').children].forEach((li, i) => li.firstChild.setAttribute('aria-current', i === at && st.loc === 'in'));
  if (D.yt)
    $('ytlink').href = D.list
      ? `https://www.youtube.com/watch?v=${t.v || D.yt}${D.mix ? '' : '&list=' + D.list}`
      : `https://www.youtube.com/watch?v=${D.yt}&t=${Math.floor(t.s || 0)}s`;
}
export function bar() {
  // the few buttons under the hi-fi follow what is in your hands
  const B = S.near
    ? [
        ['play1', 'Play this CD', 1],
        ['lid', S.lid > 0.5 ? 'Close the case' : 'Open the case'],
        ['look', 'Put it down']
      ].slice(st.loc === 'in' && !st.view ? 1 : 0)
    : {
        none: [['insert', 'Insert CD', 1]],
        case: [
          ['play1', 'Play this CD', 1],
          ['lid', S.lid > 0.5 ? 'Close the case' : 'Open the case'],
          ['back', 'Put it back']
        ],
        tray: [
          ['play1', 'Play this CD', 1],
          ['disc', 'Back in its case']
        ],
        in: [['back', 'Eject CD', 1], ...(st.disc?.kind === 'yt' ? [['fav', loved(st.disc, st.i) ? '♥ Saved' : '♡ Save']] : [])]
      }[st.view ? 'case' : st.loc]
        .concat(st.disc && st.loc !== 'none' && !S.near ? [['look', 'Read the back']] : [])
        .concat(st.disc && !S.near ? [['info', $('app').classList.contains('closed') ? 'Show panel' : 'Hide panel']] : []);
  if (st.view) B.find(b => b[0] === 'play1')[1] = 'Play this instead';
  $('bar').replaceChildren(
    ...B.map(([a, l, m]) =>
      node('button', {
        type: 'button',
        id: 'b-' + a,
        textContent: l,
        className: m ? 'main' : '',
        disabled: st.busy && a !== 'info' && a !== 'fav',
        onclick: () => {
          if (a !== 'info') amp();
          act(a);
        }
      })
    )
  );
}
export function shelf() {
  $('shelfbox').hidden = !discs.length;
  $('shelf').replaceChildren(
    ...discs.map(d => {
      const a = node('span', {className: 'art'});
      const f = d.art?.front || d.mini?.front;
      if (f) {
        const g = canvas(184, 164);
        g.drawImage(f.canvas, 0, 0, 184, 164);
        a.append(g.canvas);
      }
      return node(
        'button',
        {
          type: 'button',
          title: 'Alt and an arrow key moves this CD on the shelf',
          onkeydown: e => {
            const n = e.altKey && {ArrowLeft: -1, ArrowRight: 1}[e.key],
              i = discs.indexOf(d);
            if (!n || !discs[i + n]) return;
            e.preventDefault();
            const l = discs.map(x => x.id);
            l.splice(i + n, 0, l.splice(i, 1)[0]);
            arrange(l);
            racks();
            $('shelf').children[i + n]?.focus();
          },
          onclick: async () => {
            amp();
            $('dlg').close();
            if (d.kind === 'yt') liveSound(d.yt);
            if (await choose(d, true)) playTrack(0);
          }
        },
        a,
        node('b', {textContent: d.title})
      );
    })
  );
}
$('seek').oninput = e => {
  const p = src()?.pos();
  if (p && (st.mode === 'play' || st.mode === 'pause')) src().seek(p.i, (e.target.value / 1000) * p.d);
};
bind('vol', $('vol'));
$('hide').onclick = () => open(false);
$('apply').onclick = async () => {
  const D = shownCD(),
    t = parseTracks($('f-edit').value),
    c = parseCredits($('f-edit').value);
  if (!t.length) {
    $('editerr').textContent = 'No times found. Each line needs one, such as 03:59 Song name.';
    return;
  }
  $('editerr').textContent = '';
  D.tracks = t;
  delete D.guess;
  D.songs = 1;
  Object.assign(D, c);
  if (st.view) st.vi = -1;
  else st.i = 0;
  await save(D);
  panel();
};
$('studyskip').onclick = () => {
  const D = st.disc;
  live.study = false;
  if (D) {
    D.studied = 9;
    save(D);
  }
  $('study').hidden = true;
  $('app').classList.remove('studying');
};
