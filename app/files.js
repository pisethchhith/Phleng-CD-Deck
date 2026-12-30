// Reads audio files: tags, covers, folders
import {canvas} from '../scene/textures.js';
import {$} from './helpers.js';
import {TAGS} from './insert.js';
import {discs} from './library.js';
import {parseCredits, parseTracks} from './names.js';
import {say, st} from './state.js';

/* ---------- reading audio files ---------- */
export const img = u =>
  new Promise((ok, no) => {
    const i = new Image();
    if (/^http/.test(u)) i.crossOrigin = 'anonymous';
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = u;
  });
export const cover = (g, i, w, h) => {
  const k = Math.max(w / i.width, h / i.height);
  g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k);
};
async function shrink(blob) {
  const u = URL.createObjectURL(blob);
  try {
    const i = await img(u),
      k = Math.min(1, 760 / Math.min(i.width, i.height)),
      g = canvas(Math.round(i.width * k), Math.round(i.height * k));
    g.fillStyle = '#fff';
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(i, 0, 0, g.canvas.width, g.canvas.height);
    return g.canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(u);
  }
}
const duration = f =>
  new Promise(r => {
    const a = new Audio(),
      u = URL.createObjectURL(f),
      end = v => {
        clearTimeout(t);
        a.removeAttribute('src');
        URL.revokeObjectURL(u);
        r(Number.isFinite(v) ? v : 0);
      },
      t = setTimeout(() => end(0), 6000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => end(a.duration);
    a.onerror = () => end(0);
    a.src = u;
  }); // some broken files never answer, so it gives up
const KINDS = {
    mp3: 'audio/mpeg',
    flac: 'audio/flac',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    wav: 'audio/wav',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/ogg; codecs="opus"',
    aif: 'audio/aiff',
    aiff: 'audio/aiff',
    wma: 'audio/x-ms-wma'
  },
  player = new Audio();
const playable = (f, codec) => {
  const k = KINDS[f.name.split('.').pop().toLowerCase()];
  return !(k && !player.canPlayType(k)) && !(/alac/i.test(codec || '') && !player.canPlayType('audio/mp4; codecs="alac"'));
};
const most = l => {
  const n = {};
  let b = '';
  for (const x of l)
    if (x) {
      n[x] = (n[x] || 0) + 1;
      if (!b || n[x] > n[b]) b = x;
    }
  return b;
};
const list = v => (Array.isArray(v) ? v.filter(Boolean).join(', ') : v || '');
function quality(f) {
  const c = {'MPEG 1 Layer 3': 'MP3', 'MPEG 2 Layer 3': 'MP3', 'MPEG-4/AAC': 'AAC'}[f.codec] || f.codec || f.container || '';
  const p = [c];
  if (f.lossless && f.bitsPerSample) p.push(`${f.bitsPerSample}-bit`);
  if (f.sampleRate) p.push(`${+(f.sampleRate / 1000).toFixed(1)} kHz`);
  if (!f.lossless && f.bitrate) p.push(`${Math.round(f.bitrate / 1000)} kbps`);
  return p.filter(Boolean).join(' / ');
}
const isPic = f => /^image\/(jpeg|png|webp)/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name),
  isSong = f =>
    (/^audio\//.test(f.type) && !/mpegurl|scpls|midi?$/.test(f.type)) || /\.(mp3|flac|m4a|aac|wav|ogg|oga|opus|aiff?|wma)$/i.test(f.name),
  where = f => f.webkitRelativePath || f.at || f.name;
export function reading(n, all) {
  // progress, in the window that is open and on the player
  const b = $('reading');
  b.hidden = !all || n >= all;
  if (!all) return;
  $('readbar').max = all;
  $('readbar').value = n;
  const t = n < all ? `Reading song ${n + 1} of ${all}` : 'Making the CD';
  $('readmsg').textContent = t;
  if (!$('dlg').open) say(t, 20000);
  else {
    st.msg = t;
    st.msgT = performance.now() + 20000;
  }
}
export async function readFiles(all, folder = '') {
  // a folder becomes one CD: every song in it, subfolders too, is a track
  all = all.filter(f => !f.name.startsWith('.'));
  const pics = all.filter(isPic),
    files = all.filter(f => isSong(f) || (!folder && /^video\/(mp4|webm)/.test(f.type))),
    named = pics.find(f => /^(cover|front|folder|album)/i.test(f.name));
  if (!files.length)
    throw folder ? `No songs found in “${folder}”. It can hold MP3, FLAC, M4A, WAV or OGG files.` : 'Choose at least one audio file.';
  let mm = null;
  try {
    mm = await import(TAGS);
  } catch {
    /* names only */
  }
  const got = new Array(files.length),
    missed = [];
  let next = 0,
    done = 0;
  reading(0, files.length);
  await Promise.all(
    Array.from({length: Math.min(6, files.length)}, async () => {
      // six at a time
      while (next < files.length) {
        const i = next++,
          f = files[i];
        let c = {},
          fm = {};
        if (playable(f))
          try {
            const m = await mm.parseBlob(f, {duration: false, includeChapters: true, skipCovers: !!named || i > 2});
            c = m.common;
            fm = m.format;
          } catch {
            /* no tags */
          }
        const d = !playable(f, fm.codec) ? 0 : fm.duration > 0 && fm.codec ? fm.duration : await duration(f);
        if (d) got[i] = {f, c, fm, d};
        else missed.push(f.name);
        reading(++done, files.length);
      }
    })
  );
  const rows = got.filter(Boolean);
  if (!rows.length) throw 'This browser can’t play those files. MP3, M4A, FLAC, WAV and OGG usually work.';
  const no = r => (r.c.disk?.no || 1) * 1000 + (r.c.track?.no || 0);
  const mixed = new Set(rows.map(r => r.c.album).filter(Boolean)).size > 1,
    byPath = (a, b) => where(a.f).localeCompare(where(b.f), undefined, {numeric: true});
  rows.sort((a, b) => (!mixed && a.c.track?.no && b.c.track?.no ? no(a) - no(b) : 0) || byPath(a, b));
  const c0 = rows[0].c,
    name = r => r.f.name.replace(/\.[^.]+$/, ''),
    g = k => most(rows.map(r => list(r.c[k]))),
    one = rows.length === 1;
  const text = one
    ? [list(c0.description), ...(c0.comment || []).map(x => x.text || x), ...(c0.lyrics || []).map(x => x.text || '')].join('\n')
    : '';
  let tracks = rows.map(r => ({
    s: 0,
    d: r.d,
    title: r.c.title || name(r),
    artist: list(r.c.artist),
    composer: list(r.c.composer),
    date: r.c.date || r.c.year || '',
    q: quality(r.fm)
  }));
  const D = {
    id: 'd' + Date.now(),
    kind: 'file',
    title: (folder && mixed ? folder : g('album')) || (one ? tracks[0].title : folder || 'My CD'),
    artist: g('albumartist') || (new Set(tracks.map(t => t.artist)).size < 3 ? most(tracks.map(t => t.artist)) : 'Various artists'),
    date: String(most(rows.map(r => r.c.date || r.c.year))),
    genre: g('genre'),
    label: g('label'),
    composer: g('composer'),
    arranger: g('arranger'),
    q: most(tracks.map(t => t.q)),
    len: rows.reduce((a, r) => a + r.d, 0),
    files: rows.map(r => r.f)
  };
  if (one) {
    // one long file: chapters, a tracklist in its description, or a disc we already know with the same length
    const ch = (rows[0].fm.chapters || []).map(x => ({
        s: x.timeScale ? x.start / x.timeScale : (x.sampleOffset || 0) / (rows[0].fm.sampleRate || 1),
        title: x.title,
        artist: ''
      })),
      p = parseTracks(text),
      k = discs.find(d => d.tracks.length > 1 && d.kind === 'yt' && !d.list && Math.abs(d.len - rows[0].d) < 3);
    const t = ch.length > 1 ? ch : p.length > 1 ? p : k ? k.tracks : null;
    if (t) tracks = t.map(x => ({...x}));
    const cr = parseCredits(text);
    D.composer ||= cr.composer || k?.composer || '';
    D.arranger ||= cr.arranger || k?.arranger || '';
    if (k && !c0.album) D.artist ||= k.artist;
  }
  D.tracks = tracks;
  Object.defineProperty(D, 'missed', {value: missed});
  const art =
    named ||
    (() => {
      const p = rows.map(r => r.c.picture?.[0]).find(Boolean);
      return p && new Blob([p.data], {type: p.format});
    })() ||
    pics[0];
  if (art) D.cover = await shrink(art);
  return D;
}
