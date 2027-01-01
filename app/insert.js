// Insert a CD: files, folders, YouTube links and playlists
import './own-photo.js';
import {amp} from './amplifier.js';
import {art, held, racks, setHeld, tuck, wear} from './artwork/art.js';
import {foreign} from './artwork/design.js';
import {KHM} from './artwork/print.js';
import {bareSongs, lookup, songsFor} from './artwork/song-list.js';
import {readFiles, reading} from './files.js';
import {$} from './helpers.js';
import {discs, save} from './library.js';
import {mixAdd, openMix} from './mixtape.js';
import {albumName, parseCredits, parseTracks, songName, videoIds} from './names.js';
import {open, panel} from './panel.js';
import {choose, lidTo, playTrack, run, setBag, shownCD, token} from './player.js';
import {spot} from './shelf.js';
import {live, liveSound} from './sources.js';
import {S} from './stage.js';
import {say, st} from './state.js';
import {study} from './study.js';
import {yt} from './youtube.js';

/* ---------- insert a CD ---------- */
export const TAGS = 'https://cdn.jsdelivr.net/npm/music-metadata@11.9.0/+esm';
export function openAdd(blank) {
  import(TAGS).catch(() => {});
  blank = blank === true;
  $('dlg').classList.toggle('side', blank);
  $('dh').textContent = blank ? 'Fill the blank CD' : 'Insert a CD';
  $('shelfbox').hidden = blank;
  if (!blank) $('shelfbox').hidden = !discs.length;
  $('err').textContent = '';
  $('ytform').hidden = true;
  $('pick').hidden = false;
  $('ytoff').hidden = yt.ok || !yt.checked;
  $('c-yt').disabled = $('c-mix').disabled = !yt.ok && !!yt.checked;
  $('dlg').showModal();
}
$('cancel').onclick = () => $('dlg').close();
$('c-file').onclick = () => $('files').click();
$('c-dir').onclick = () => $('folder').click();
$('c-dir').hidden = !('webkitdirectory' in $('folder')) || /Mobi/.test(navigator.userAgent);
$('dlg').addEventListener('close', () => {
  S.blank = false;
  tuck();
});
$('c-yt').onclick = () => {
  $('pick').hidden = true;
  $('ytform').hidden = false;
  $('f-url').focus();
};
$('ytback').onclick = () => {
  $('pick').hidden = false;
  $('ytform').hidden = true;
};
export async function addDisc(d) {
  navigator.storage?.persist?.().catch(() => {});
  discs.push(d);
  const big = d.kind === 'file',
    saved = save(d),
    ok = big || (await saved);
  if (big)
    saved.then(k => {
      if (!k) say('This CD plays now, but the browser had no room to remember it.', 9000);
    });
  await racks();
  if (held) {
    setHeld(false);
    $('dlg').close();
    await run(async () => {
      await lidTo(0);
      await art(d);
      wear(d);
      S.plain = false;
      S.slot = spot(d);
      st.disc = d;
      st.i = 0;
      setBag(null);
      st.loc = 'case';
      if (d.yt) yt.cue(d.yt);
      panel();
      open(true);
    });
  } // the blank in your hands is now this CD
  else {
    $('dlg').close();
    if (!(await choose(d, true))) return;
  }
  if (!ok) say('This CD plays now, but the browser had no room to remember it.', 7000);
  else {
    say('Your CD is ready! Click the case to inspect it, or press Play when you’re ready.', 6000);
    readDetails(d);
  }
}
async function readDetails(d) {
  const me = token;
  if (d.kind === 'yt' && !d.songs)
    songsFor(d)
      .then(
        ok =>
          ok &&
          art(d, true).then(() => {
            if (shownCD() === d) {
              wear(d);
              panel();
            }
            racks();
          })
      )
      .catch(e => console.warn(e));
  if (d.kind === 'yt') {
    await live.wait;
    if (me === token) await study();
  }
}
let taking = false;
async function addFiles(l, folder = '') {
  if (!l.length || taking) return;
  if (st.busy) return say('One moment, still moving', 1500);
  amp();
  taking = true;
  $('err').textContent = '';
  for (const b of $('pick').querySelectorAll('button')) b.disabled = true;
  try {
    const d = await readFiles([...l], folder),
      n = d.missed.length;
    st.msgT = 0;
    $('say').textContent = '';
    await addDisc(d);
    if (n)
      say(`${n === 1 ? `“${d.missed[0]}” was` : `${n} files were`} left out: this browser can’t play ${n === 1 ? 'it' : 'them'}.`, 9000);
  } catch (e) {
    const m = typeof e === 'string' ? e : 'Those files couldn’t be read.';
    if ($('dlg').open) $('err').textContent = m;
    say(m);
  } finally {
    taking = false;
    reading(0, 0);
    for (const b of $('pick').querySelectorAll('button')) b.disabled = false;
    $('c-yt').disabled = $('c-mix').disabled = !yt.ok && !!yt.checked;
  }
}
$('files').onchange = async e => {
  const l = [...e.target.files];
  e.target.value = '';
  addFiles(l);
};
$('folder').onchange = e => {
  const l = [...e.target.files];
  e.target.value = '';
  if (!l.length) return;
  addFiles(l, l[0].webkitRelativePath.split('/')[0]);
};
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', async e => {
  // files, or a whole folder
  e.preventDefault();
  const files = [...e.dataTransfer.files],
    dir = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).find(x => x?.isDirectory);
  if (!dir) return addFiles(files);
  const all = [],
    walk = async d => {
      const r = d.createReader();
      for (;;) {
        const l = await new Promise((ok, no) => r.readEntries(ok, no));
        if (!l.length) return;
        for (const x of l)
          if (x.isDirectory) await walk(x);
          else {
            const f = await new Promise((ok, no) => x.file(ok, no));
            f.at = x.fullPath;
            all.push(f);
          }
      }
    };
  try {
    await walk(dir);
    addFiles(all, dir.name);
  } catch {
    say('That folder couldn’t be read. Try the blank CD in the box.');
  }
});
export const lookList = async id => {
  try {
    const r = await fetch('api/yt?list=' + id);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
};
async function addList(list, first) {
  // a playlist: one CD, every video a song
  const had = discs.find(d => d.list === list);
  if (had) {
    liveSound(had.yt);
    $('dlg').close();
    await tuck();
    if (await choose(had, true)) readThenPlay(had);
    return true;
  }
  liveSound(first || yt.id);
  $('ytgo').disabled = true;
  $('ytgo').textContent = 'Reading the playlist…';
  const n = await lookList(list);
  $('ytgo').disabled = false;
  $('ytgo').textContent = 'Insert this CD';
  if (!n?.songs?.length) return false;
  if (!live.on) live.asked = n.songs[0].v;
  const by = {};
  for (const s of n.songs) {
    const a = s.author.replace(/\s*-\s*Topic$/, '');
    by[a] = (by[a] || 0) + 1;
  }
  const most = Object.keys(by).sort((a, b) => by[b] - by[a])[0],
    one = by[most] > n.songs.length * 0.6 ? most : '',
    kh = KHM.test(n.title + n.songs[0].title),
    who = kh ? '' : albumName(n.title, one).artist || one;
  $('f-url').value = $('f-tracks').value = '';
  await addDisc({
    id: 'd' + Date.now(),
    kind: 'yt',
    yt: n.songs[0].v,
    list,
    title: n.title || 'YouTube playlist',
    artist: who || n.author,
    channel: who ? one : n.author,
    date: '',
    len: n.songs.reduce((a, s) => a + s.len, 0),
    songs: 1,
    tracks: n.songs.map(s => ({
      s: 0,
      v: s.v,
      d: s.len,
      title: kh ? s.title : songName(s.title, who),
      artist: !who && !kh ? s.author.replace(/\s*-\s*Topic$/, '') : ''
    }))
  });
  return true;
}
$('ytform').onsubmit = async e => {
  e.preventDefault();
  const u = $('f-url').value.trim();
  if (videoIds(u).length > 1) {
    $('f-url').value = '';
    openMix();
    return mixAdd(u);
  }
  const list = u.match(/[?&]list=((?!RD|WL|LL)[\w-]{12,64})/)?.[1],
    id = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] || u.match(/^[\w-]{11}$/)?.[0];
  if (!id && !list) {
    $('err').textContent = 'That isn’t a YouTube video or playlist link. Copy it from the address bar or the Share button.';
    return;
  }
  if (st.busy) {
    $('err').textContent = 'The machine is still moving. Try again in a moment.';
    return;
  }
  amp();
  $('err').textContent = '';
  if (list && (await addList(list, id))) return;
  if (!id) {
    $('err').textContent = 'That playlist couldn’t be read. It has to be public or unlisted, not private.';
    return;
  }
  const had = discs.find(d => d.yt === id && !d.list);
  if (had) {
    liveSound(id);
    $('dlg').close();
    await tuck();
    if (await choose(had, true)) readThenPlay(had);
    return;
  }
  liveSound(id);
  $('err').textContent = '';
  $('ytgo').disabled = true;
  const n = await lookup(id);
  $('ytgo').disabled = false;
  const text = $('f-tracks').value.trim() || n.description || '',
    t = parseTracks(text),
    c = parseCredits(text),
    f = foreign({kind: 'yt', title: n.title || '', channel: n.author, tracks: t});
  bareSongs(t, f?.artist);
  $('f-url').value = $('f-tracks').value = '';
  addDisc({
    id: 'd' + Date.now(),
    kind: 'yt',
    yt: id,
    title: n.title || 'YouTube disc',
    auto: !n.title,
    artist: n.author || '',
    channel: n.author || '',
    date: n.date || '',
    len: n.length || 0,
    ...c,
    ...(t.length > 1 && {songs: 1}),
    tracks: t.length > 1 ? t : [{s: 0, title: f?.title || n.title || 'Full set', artist: ''}]
  });
};
