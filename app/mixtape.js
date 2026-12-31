// Mixtapes and My favourites
import {addDisc, lookList} from './insert.js';
import {amp} from './amplifier.js';
import {art, racks, wear} from './artwork/art.js';
import {nameOf, singers} from './artwork/design.js';
import {LOOKED} from './artwork/find-covers.js';
import {$, mmss, node, store} from './helpers.js';
import {db, discs, save, setDiscs} from './library.js';
import {sound} from './machine-sounds.js';
import {songOf, videoIds} from './names.js';
import {bar, panel} from './panel.js';
import {playTrack, setBag, shownCD} from './player.js';
import {liveSound} from './sources.js';
import {say, st} from './state.js';
import {tour} from './tour.js';
import {yt} from './youtube.js';

/* ---------- the mixtape: songs from YouTube, one after another, burned onto one CD ---------- */
const songKey = s => s.v + '@' + Math.round(s.s || 0),
  songTrack = s => ({s: s.s || 0, ...(s.e && {e: s.e}), v: s.v, d: s.d || 0, title: s.title, artist: s.artist || ''});
const mix = {d: null, songs: []},
  MIXMAX = 100,
  minutes = l => l.reduce((a, s) => a + (s.d || 0), 0);
export function openMix(d = null) {
  // a new one goes on where it was left; an existing CD opens with its songs
  mix.d = d;
  const old = store.get('mixdraft', {});
  mix.songs = d
    ? d.tracks.map(t => ({
        v: t.v || d.yt,
        s: t.s || 0,
        e: t.e,
        title: t.title,
        artist: t.artist || '',
        d: t.d || (d.tracks.length === 1 ? d.len : 0)
      }))
    : (old.songs || []).filter(s => s.title);
  $('mixname').value = d ? nameOf(d) : old.title || '';
  $('mixh').textContent = d ? (d.mix ? 'Change the mixtape' : 'Add songs to this CD') : 'Make a mixtape';
  $('mixgo').textContent = d ? 'Burn it again' : 'Burn this CD';
  $('mixerr').textContent = $('mixurl').value = '';
  drawMix();
  $('mix').showModal();
  $('mixurl').focus();
}
function drawMix(focus) {
  const l = mix.songs,
    t = minutes(l),
    busy = l.some(s => s.wait),
    move = (i, n) => {
      l.splice(i + n, 0, l.splice(i, 1)[0]);
      drawMix([i + n, n]);
    };
  $('mixlist').replaceChildren(
    ...l.map((s, i) => {
      const b = (text, label, on, off) =>
        node('button', {
          type: 'button',
          textContent: text,
          ariaLabel: `${label}: ${s.title || 'song'}`,
          title: label,
          onclick: on,
          disabled: off
        });
      return node(
        'li',
        {className: s.wait ? 'wait' : ''},
        node('i', {textContent: i + 1}),
        node('img', {src: `https://i.ytimg.com/vi/${s.v}/mqdefault.jpg`, alt: '', width: 64, height: 36}),
        node(
          'span',
          {},
          s.wait ? 'Finding the song…' : s.title,
          node('small', {textContent: s.wait ? '' : [s.artist, s.d ? mmss(s.d) : ''].filter(Boolean).join('  ·  ')})
        ),
        b('↑', 'Move up', () => move(i, -1), !i),
        b('↓', 'Move down', () => move(i, 1), i === l.length - 1),
        b('✕', 'Take off', () => {
          l.splice(i, 1);
          drawMix();
        })
      );
    })
  );
  if (focus) {
    const row = $('mixlist').children[focus[0]].querySelectorAll('button'),
      b = row[focus[1] < 0 ? 0 : 1];
    (b.disabled ? row[focus[1] < 0 ? 1 : 0] : b).focus();
  }
  $('mixdisc').style.setProperty('--full', Math.min(1, t / 4800));
  $('mixlen').textContent = l.length
    ? `${l.length} ${l.length === 1 ? 'song' : 'songs'}, ${mmss(t)}${t > 4800 ? '. A real CD holds 80 minutes, yours can hold more.' : ' of 80 minutes'}`
    : 'An empty CD. Paste your first song.';
  $('mixgo').disabled = !l.length || busy;
  if (!mix.d) store.set('mixdraft', {title: $('mixname').value, songs: l.filter(s => !s.wait)});
}
export async function mixAdd(text) {
  // links are taken the moment they are pasted, so the next one can follow at once
  const err = t => {
      $('mixerr').textContent = t;
    },
    l = mix.songs,
    list = text.match(/playlist\?(?:\S*&)?list=((?!RD|WL|LL)[\w-]{12,64})/)?.[1];
  let ids = videoIds(text);
  if (!ids.length && !list) return false;
  $('mixurl').value = '';
  err('');
  if (list) {
    err('Reading the playlist…');
    const n = await lookList(list);
    if (mix.songs !== l) return true;
    if (!n?.songs?.length) {
      err('That playlist couldn’t be read. It has to be public or unlisted.');
      return true;
    }
    err('');
    for (const s of n.songs)
      if (l.length < MIXMAX && !l.some(x => songKey(x) === songKey({v: s.v}))) l.push({v: s.v, d: s.len, ...songOf(s.title, s.author)});
    drawMix();
    return true;
  }
  const fresh = ids.filter(v => !l.some(s => songKey(s) === songKey({v})));
  if (!fresh.length) {
    err('That song is already on this CD.');
    return true;
  }
  if (l.length + fresh.length > MIXMAX) {
    err(`A mixtape holds up to ${MIXMAX} songs.`);
    return true;
  }
  const added = fresh.map(v => ({v, title: '', artist: '', d: 0, wait: true}));
  l.push(...added);
  drawMix();
  $('mixlist').lastChild.scrollIntoView({block: 'nearest'});
  await Promise.all(
    added.map(async s => {
      let n = {};
      try {
        const r = await fetch('api/yt?id=' + s.v);
        if (r.ok) n = await r.json();
      } catch {
        /* told below */
      }
      delete s.wait;
      if (n.title) Object.assign(s, songOf(n.title, n.author), {d: n.length || 0});
      else {
        l.splice(l.indexOf(s), 1);
        if (mix.songs === l) err('That song couldn’t be found. Check the link, or that the video is public.');
      }
      if (mix.songs === l) drawMix();
    })
  );
  return true;
}
$('mixurl').oninput = () => {
  $('mixerr').textContent = '';
  mixAdd($('mixurl').value);
};
$('mixname').oninput = () => drawMix();
$('c-mix').onclick = () => openMix();
$('mixadd').onclick = () => openMix(shownCD());
$('mixclose').onclick = () => $('mix').close();
$('mixform').onsubmit = async e => {
  e.preventDefault();
  const l = mix.songs,
    D = mix.d;
  if ($('mixurl').value.trim()) {
    $('mixerr').textContent = 'That isn’t a YouTube song link. Copy it from the address bar or the Share button.';
    return;
  }
  if (!l.length || l.some(s => s.wait)) return;
  if (st.busy) {
    $('mixerr').textContent = 'The machine is still moving. Try again in a moment.';
    return;
  }
  amp();
  const d = burned($('mixname').value.trim() || 'My mixtape', l.map(songTrack));
  if (!D) {
    liveSound(d.yt);
    $('mix').close();
    store.set('mixdraft', {});
    return addDisc({id: 'd' + Date.now(), ...d});
  }
  $('mix').close();
  await burnAgain(D, d);
  say('Your mixtape is burned', 4000);
};
const burned = (title, tracks) => ({
  kind: 'yt',
  yt: tracks[0].v,
  list: 'mix',
  mix: 1,
  title,
  artist: '',
  channel: '',
  date: '',
  len: minutes(tracks),
  songs: 1,
  looked: LOOKED,
  studied: 9,
  tracks
});
async function burnAgain(D, d) {
  // new songs on a CD that may be playing: the song goes on, or the next one starts when it was taken off
  const t = D.tracks[st.i],
    playing = st.disc === D && st.loc === 'in' && t ? songKey({v: t.v || D.yt, s: t.s}) : '',
    wasOn = st.mode === 'play',
    wasAt = st.i;
  if (!D.mix && !D.mine?.cover) {
    delete D.cover;
    delete D.backPic;
  }
  for (const k of ['auto', 'composer', 'arranger', 'label', 'genre', 'album', 'guess']) delete D[k];
  Object.assign(D, d);
  if (st.disc === D) {
    const i = d.tracks.findIndex(t => songKey(t) === playing);
    setBag(null);
    st.i = Math.max(0, i);
    if (playing && i < 0) {
      if (wasOn) playTrack(Math.min(wasAt, d.tracks.length - 1));
      else {
        yt.stop();
        st.mode = 'stop';
      }
    }
  }
  if (st.view === D) st.vi = -1;
  if (!(await save(D))) say('It is saved for now, but the browser had no room to remember it.', 7000);
  await art(D, true);
  if (shownCD() === D) wear(D);
  panel();
  racks();
}
/* A heart saves the song onto your own CD, My favourites, which is made with the first one. Out of a long album video only that song is taken */
const songFrom = (D, i) => {
  const t = D.tracks[i],
    s = t.s || 0,
    len = t.d || (D.tracks[i + 1]?.s ?? D.len) - s,
    part = !D.list && D.tracks.length > 1 && len > 0;
  return {
    v: t.v || D.yt,
    s,
    ...(t.e ? {e: t.e} : part ? {e: s + len} : {}),
    d: Math.max(0, Math.round(len) || 0),
    title: t.title,
    artist: t.artist || singers(D)
  };
};
export const favCD = () => discs.find(d => d.fav),
  loved = (D, i) =>
    D?.kind === 'yt' && !!D.tracks[i] && !!favCD()?.tracks.some(t => songKey(t) === songKey({v: D.tracks[i].v || D.yt, s: D.tracks[i].s}));
export async function love(D, i) {
  if (!D?.tracks[i]) return say('Play a CD first, then save the songs you love');
  if (D.kind !== 'yt') return say('Only songs from YouTube can be saved on this CD for now', 5000);
  tour.did = true;
  const F = favCD(),
    s = songTrack(songFrom(D, i)),
    left = F?.tracks.filter(t => songKey(t) !== songKey(s));
  sound('seat');
  if (!F) {
    const n = {id: 'd' + Date.now(), fav: 1, ...burned('My favourites', [s])};
    discs.push(n);
    say('Saved! A new CD, My favourites, is in your box', 6000);
    panel();
    bar();
    if (!(await save(n))) say('It is saved for now, but the browser had no room to remember it.', 7000);
    return racks();
  }
  if (left.length === F.tracks.length) {
    if (left.length >= MIXMAX) return say(`${F.title} is full: ${MIXMAX} songs`);
    const done = burnAgain(F, burned(F.title, [...F.tracks, s]));
    say(`Saved on ${F.title}, song ${F.tracks.length}`, 4000);
    panel();
    bar();
    return done;
  }
  if (left.length) {
    const done = burnAgain(F, burned(F.title, left));
    say(`Taken off ${F.title}`, 3000);
    panel();
    bar();
    return done;
  }
  if (F === st.disc || F === st.view) return say('This is its only song. To remove the CD, use Remove from the box', 6000);
  setDiscs(discs.filter(d => d !== F));
  say(`Taken off ${F.title}`, 3000);
  panel();
  bar();
  try {
    await db.del(F.id);
  } catch {
    /* memory only */
  }
  racks();
}
const FIELDS = ['f-url', 'f-tracks', 'f-edit'];
window.claude?.hot?.snapshot?.(() => FIELDS.map(i => $(i).value));
window.claude?.hot?.ready?.(d => {
  if (Array.isArray(d))
    FIELDS.forEach((i, k) => {
      $(i).value = d[k] || '';
    });
});
