// The app: discs and their information, the storage box, loading, playback, equalizer and amplifier.
import {createScene, canvas, KH, BANDS, RANGE, hz, ROOMS, SHOTS} from './scene.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, WEB = /^https?:$/.test(location.protocol) && !window.claude && !/claude/i.test(location.hostname); // anywhere but inside Claude, which blocks YouTube
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem('phleng-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('phleng-' + k, JSON.stringify(v)); } catch { /* storage off */ } }};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const mmss = t => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const node = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };

/* ---------- disc library, kept in this browser ---------- */
const PS = 'ព្រាប សុវត្ថិ', NB = 'ណុប បាយ៉ារិទ្ធ';
const FATHER = {
  id: 'rhm257', kind: 'yt', yt: 'v2Utb4YoHwc', title: 'លោកឪពុក', artist: `${PS}, ${NB}`, len: 2467, date: '2023-05-23', label: 'Raksmey Hang Meas, CD Vol 257', channel: 'MAK SOPHAL MUSIC',
  composer: 'ងិន ម៉ានីយ៉ា, ជុំ ប៊ុនធឿន, សុខ ជំនោរ', arranger: 'ញូង សារិន, ម៉ម សុគន្ធា',
  tracks: [[0, 'លោកឪពុក', PS], [239, 'គ្មានបញ្ហាទេ!', PS], [431, 'ភ្លេចខ្លួនក៏ត្រូវចប់', NB], [640, 'រាត្រីបាត់អូន', NB], [916, 'ឱ! ស្រស់នឹមនួន', PS], [1158, 'សុំចិត្តកុំល្អៀង', PS], [1400, 'សម្របចិត្ត', NB], [1649, 'បញ្ឈប់ចិត្តស្រលាញ់', NB], [1947, 'កាយឃ្លាត', PS], [2203, 'ឈ្លើយសង្គ្រាមស្នេហ៍', NB]].map(([s, title, artist]) => ({s, title, artist}))
};
const db = {
  h: null,
  open() { return this.h ??= new Promise((ok, no) => { const r = indexedDB.open('phleng', 1); r.onupgradeneeded = () => r.result.createObjectStore('discs', {keyPath: 'id'}); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
  async run(mode, fn) { const h = await this.open(); return new Promise((ok, no) => { const t = h.transaction('discs', mode), q = fn(t.objectStore('discs')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); },
  all() { return this.run('readonly', s => s.getAll()); }, put(d) { const {urls, art, mini, ...keep} = d; /* drawn pictures can't be stored, and are made again */ return this.run('readwrite', s => s.put(keep)); }, del(id) { return this.run('readwrite', s => s.delete(id)); }
};
let discs = [];
async function save(d) { try { await db.put(d); return true; } catch (e) { console.warn('Not saved:', e); return false; } }

export function parseTracks(text) {
  const out = [];
  for (const line of String(text || '').split('\n')) {
    const m = line.match(/(?:(\d{1,2}):)?(\d{1,3}):(\d{2})(?!\d)/); if (!m) continue;
    const t = line.replace(m[0], ' ').replace(/^\s*[-–—~]\s*(?:\d{1,2}:)?\d{1,3}:\d{2}/, '').replace(/[\u200b\ufeff]/g, '').replace(/^[\s|()[\]\-–—•.:▶►]+|[\s|\-–—•:▶►]+$/g, '').replace(/^[\d០-៩]{1,3}[.)\s:-]+/, '').replace(/^[\s|•·\-–—]+/, '').trim(), a = t.match(/^(.+?)\s*\(([^()]+)\)$/);
    out.push({s: (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3], title: (a ? a[1] : t) || `Track ${out.length + 1}`, artist: a ? a[2] : ''});
  }
  if (!/[\u1780-\u17ff]/.test(out.map(t => t.title).join('')) && out.filter(t => t.artist).length <= out.length / 2) for (const t of out) if (t.artist) { t.title += ` (${t.artist})`; t.artist = ''; } // foreign lists: "So Easy (To Fall In Love)" is all title, unless most lines name a singer
  return out.sort((a, b) => a.s - b.s).filter((t, i, l) => !i || t.s > l[i - 1].s);
}
/* The album and the singer in a foreign video's or playlist's title, without "full album", "playlist", years, signs and the like */
export function albumName(raw, channel = '') {
  const same = x => x.toLowerCase().replace(/\s*-\s*topic$|official|vevo|[^\p{L}\d]/gu, ''), tidy = x => x.replace(/["“”]/g, '').replace(/^[\s\-–—~|•:,.+]+|[\s\-–—~|•:,+]+$|\s\.+$/g, '').replace(/\s+/g, ' ');
  const NOISE = /\b(?:full|complete|entire)\s+(?:\w+\s+)?(?:album|playlist|collection|concert|lp)s?\b(?:\s*#?\d{1,4}\b)?|\b[áa]lbum completo\b|^\W*playlists?\b|\bplaylists?\b(?:\s+(?:song|updated))*(?:\s+(?:19|20)\d\d)?\W*$|\s[-–]\s*(?:19|20)\d\d\W*$|\b(?:HD|HQ|4K)(?:\s+quality)?\b|\bnon[- ]?stop\b|\bofficial\s+(?:music\s+)?(?:video|audio)\b|\b(?:full\s+)?lyrics?(?:\s+video)?\b|\bvisuali[sz]er\b|[#@]\S+/gi;
  const t = raw.replace(/[˚⋆ツ♡]/g, ' ').normalize('NFKD').replace(/[\u0323-\u0333\u200b-\u200f\ufe0f\ufeff]/g, '').normalize('NFC').replace(/[\p{Extended_Pictographic}\u2600-\u27bf♩-♯｡]/gu, ' ').replace(/[([【{][^()[\]【】{}]*[)\]】}](?:\s*(?:19|20)\d\d\b)?/g, m => m.search(NOISE) > 0 || /playlist/i.test(m) || /\b(?:19|20)\d\d\b/.test(m) ? ' ' : m);
  let p = t.replace(NOISE, ' ').split(/\s+[-–—~•]+\s+|\s*[|│ㅣ]\s*|\s+II\s+/).map(x => tidy(x.replace(NOISE, ' '))).filter(x => /[\p{L}\d]/u.test(x)); if (p.length > 1 && /^album$/i.test(p[0])) p.shift(); if (p.length === 1 && /^[^:]{3,40}:\s/.test(p[0])) p = p[0].split(/:\s+(.*)/).slice(0, 2); if (!p.length) return {title: raw.trim(), artist: ''};
  const HITS = /\b(?:greatest|best|top|all[- ]time)\b/i, [a, b] = p; if (p.some(x => HITS.test(x))) { // a collection: the singer stands after "the best of" or before "greatest hits", else in the other part
    const lean = x => tidy((x || '').replace(/\b(?:19|20)\d\d\b(?:\s+mix\b)?|\bplaylist\b|^the$/gi, '')), of = x => lean(x.match(/^(?:the\s+)?(?:very\s+)?best\b(?:\s+\w+)?\s+of\s+(?!all\b)(.{2,40})$/i)?.[1]), front = x => /^(?:the\s+)?(?:very\s+)?best\b/i.test(x) ? '' : lean(x.match(/^(.{2,40}?)\s+(?:the\s+)?(?:very\s+)?(?:greatest|best|top|all[- ]time)\b/i)?.[1]);
    const n = p.map(of).find(Boolean) || p.map(front).find(Boolean) || lean(p.find(x => !HITS.test(x))); return n ? {title: /hits/i.test(raw) ? 'Greatest Hits' : 'Best Songs', artist: n} : {title: a, artist: ''}; }
  if (!b) { const q = t.match(/^\s*([^"“]{3,40}?)\s*["“]([^"”]+)["”]/); return q ? {title: tidy(q[2]), artist: tidy(q[1])} : {title: a, artist: ''}; }
  return channel && same(channel) === same(b) ? {title: a, artist: b} : {title: b, artist: a};
}
/* One song's name from its own video's title: without the singer in front and the "(Official Video)" behind */
export function songName(raw, who = '') { const t = raw.replace(/\s*[([](?:[^()[\]]*\b(?:official|lyrics?|audio|video|visuali[sz]er|HD|HQ|4K)\b[^()[\]]*)[)\]]/gi, '').trim(), cut = t.search(/\s[-–—|]\s/); return (who && cut > 0 && t.slice(0, cut).toLowerCase().includes(who.toLowerCase()) ? t.slice(cut + 3) : t).trim() || raw;
}
/* Every song video in a pasted text, each once; and singer and title from a single song's own video title */
export function videoIds(text) { return [...String(text).matchAll(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})(?![\w-])/g)].map(m => m[1]).filter((v, i, l) => l.indexOf(v) === i);
}
export function songOf(raw, author = '') {
  const who = author.replace(/\s*-\s*Topic$|\s*VEVO$|\s+Official$/i, '').trim(), flat = x => x.toLowerCase().replace(/[^\p{L}\d]/gu, ''), t = raw.replace(/\s*[([](?:[^()[\]]*\b(?:official|lyrics?|audio|video|visuali[sz]er|HD|HQ|4K|M\/?V)\b[^()[\]]*)[)\]]/gi, '').replace(/\s*[|]\s*official.*$/i, '').trim() || raw;
  if (/-\s*Topic$/.test(author)) return {title: t, artist: who}; const p = t.split(/\s+[-–—|]\s+/).filter(Boolean); if (p.length < 2) return {title: t, artist: who};
  return flat(p[p.length - 1]) === flat(who) ? {title: p.slice(0, -1).join(' - '), artist: p[p.length - 1]} : {title: p.slice(1).join(' - '), artist: p[0]};
}
function parseCredits(text) { // "Composer: name" lines, in English or Khmer
  const c = {}; for (const l of String(text || '').replace(/[\u200b\ufeff]/g, '').split('\n')) { const f = l.match(/^\s*ផលិតកម្ម\s*(?!ទាំង)([^:៖]{2,50})$/); if (f) c.label ||= f[1].trim(); const m = l.match(/^\s*([^:៖]{2,40}?)\s*[:៖]\s*(\S.*)$/); if (!m) continue; if (/^\s*album\s*$/i.test(m[1])) c.album ||= m[2].replace(/^#|\s*\([^()]*\)\s*$/g, '').trim(); else if (!c.composer && /និពន្ធ|compos|written by|lyric|songwriter/i.test(m[1])) c.composer = m[2].trim(); else if (!c.arranger && /សម្រួល|arrang/i.test(m[1])) c.arranger = m[2].trim(); } return c;
}
function fmtDate(d) {
  const m = String(d || '').match(/^(\d{4})-?(\d{2})-?(\d{2})/); if (!m) return String(d || '');
  return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'});
}

/* ---------- reading audio files ---------- */
const img = u => new Promise((ok, no) => { const i = new Image(); if (/^http/.test(u)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = u; });
const cover = (g, i, w, h) => { const k = Math.max(w / i.width, h / i.height); g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); };
async function shrink(blob) { const u = URL.createObjectURL(blob); try { const i = await img(u), k = Math.min(1, 760 / Math.min(i.width, i.height)), g = canvas(Math.round(i.width * k), Math.round(i.height * k)); g.fillStyle = '#fff'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, g.canvas.width, g.canvas.height); return g.canvas.toDataURL('image/jpeg', .86); } catch { return null; } finally { URL.revokeObjectURL(u); } }
const duration = f => new Promise(r => { const a = new Audio(), u = URL.createObjectURL(f), end = v => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); r(Number.isFinite(v) ? v : 0); }, t = setTimeout(() => end(0), 6000); a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(0); a.src = u; }); // some broken files never answer, so it gives up
const KINDS = {mp3: 'audio/mpeg', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg; codecs="opus"', aif: 'audio/aiff', aiff: 'audio/aiff', wma: 'audio/x-ms-wma'}, player = new Audio();
const playable = (f, codec) => { const k = KINDS[f.name.split('.').pop().toLowerCase()]; return !(k && !player.canPlayType(k)) && !(/alac/i.test(codec || '') && !player.canPlayType('audio/mp4; codecs="alac"')); };
const most = l => { const n = {}; let b = ''; for (const x of l) if (x) { n[x] = (n[x] || 0) + 1; if (!b || n[x] > n[b]) b = x; } return b; };
const list = v => Array.isArray(v) ? v.filter(Boolean).join(', ') : v || '';
function quality(f) {
  const c = {'MPEG 1 Layer 3': 'MP3', 'MPEG 2 Layer 3': 'MP3', 'MPEG-4/AAC': 'AAC'}[f.codec] || f.codec || f.container || ''; const p = [c];
  if (f.lossless && f.bitsPerSample) p.push(`${f.bitsPerSample}-bit`); if (f.sampleRate) p.push(`${+(f.sampleRate / 1000).toFixed(1)} kHz`); if (!f.lossless && f.bitrate) p.push(`${Math.round(f.bitrate / 1000)} kbps`); return p.filter(Boolean).join(' / ');
}
const isPic = f => /^image\/(jpeg|png|webp)/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name), isSong = f => (/^audio\//.test(f.type) && !/mpegurl|scpls|midi?$/.test(f.type)) || /\.(mp3|flac|m4a|aac|wav|ogg|oga|opus|aiff?|wma)$/i.test(f.name), where = f => f.webkitRelativePath || f.at || f.name;
function reading(n, all) { // progress, in the window that is open and on the player
  const b = $('reading'); b.hidden = !all || n >= all; if (!all) return; $('readbar').max = all; $('readbar').value = n; const t = n < all ? `Reading song ${n + 1} of ${all}` : 'Making the CD'; $('readmsg').textContent = t; if (!$('dlg').open) say(t, 20000); else { st.msg = t; st.msgT = performance.now() + 20000; }
}
async function readFiles(all, folder = '') { // a folder becomes one CD: every song in it, subfolders too, is a track
  all = all.filter(f => !f.name.startsWith('.')); const pics = all.filter(isPic), files = all.filter(f => isSong(f) || (!folder && /^video\/(mp4|webm)/.test(f.type))), named = pics.find(f => /^(cover|front|folder|album)/i.test(f.name));
  if (!files.length) throw folder ? `No songs found in “${folder}”. It can hold MP3, FLAC, M4A, WAV or OGG files.` : 'Choose at least one audio file.';
  let mm = null; try { mm = await import(TAGS); } catch { /* names only */ }
  const got = new Array(files.length), missed = []; let next = 0, done = 0; reading(0, files.length);
  await Promise.all(Array.from({length: Math.min(6, files.length)}, async () => { // six at a time
    while (next < files.length) {
      const i = next++, f = files[i]; let c = {}, fm = {}; if (playable(f)) try { const m = await mm.parseBlob(f, {duration: false, includeChapters: true, skipCovers: !!named || i > 2}); c = m.common; fm = m.format; } catch { /* no tags */ }
      const d = !playable(f, fm.codec) ? 0 : fm.duration > 0 && fm.codec ? fm.duration : await duration(f); if (d) got[i] = {f, c, fm, d}; else missed.push(f.name); reading(++done, files.length);
    }
  }));
  const rows = got.filter(Boolean);
  if (!rows.length) throw 'This browser can’t play those files. MP3, M4A, FLAC, WAV and OGG usually work.';
  const no = r => (r.c.disk?.no || 1) * 1000 + (r.c.track?.no || 0);
  const mixed = new Set(rows.map(r => r.c.album).filter(Boolean)).size > 1, byPath = (a, b) => where(a.f).localeCompare(where(b.f), undefined, {numeric: true});
  rows.sort((a, b) => (!mixed && a.c.track?.no && b.c.track?.no ? no(a) - no(b) : 0) || byPath(a, b));
  const c0 = rows[0].c, name = r => r.f.name.replace(/\.[^.]+$/, ''), g = k => most(rows.map(r => list(r.c[k]))), one = rows.length === 1;
  const text = one ? [list(c0.description), ...(c0.comment || []).map(x => x.text || x), ...(c0.lyrics || []).map(x => x.text || '')].join('\n') : '';
  let tracks = rows.map(r => ({s: 0, d: r.d, title: r.c.title || name(r), artist: list(r.c.artist), composer: list(r.c.composer), date: r.c.date || r.c.year || '', q: quality(r.fm)}));
  const D = {id: 'd' + Date.now(), kind: 'file', title: (folder && mixed ? folder : g('album')) || (one ? tracks[0].title : folder || 'My CD'), artist: g('albumartist') || (new Set(tracks.map(t => t.artist)).size < 3 ? most(tracks.map(t => t.artist)) : 'Various artists'), date: String(most(rows.map(r => r.c.date || r.c.year))), genre: g('genre'), label: g('label'), composer: g('composer'), arranger: g('arranger'), q: most(tracks.map(t => t.q)), len: rows.reduce((a, r) => a + r.d, 0), files: rows.map(r => r.f)};
  if (one) { // one long file: chapters, a tracklist in its description, or a disc we already know with the same length
    const ch = (rows[0].fm.chapters || []).map(x => ({s: x.timeScale ? x.start / x.timeScale : (x.sampleOffset || 0) / (rows[0].fm.sampleRate || 1), title: x.title, artist: ''})), p = parseTracks(text), k = discs.find(d => d.tracks.length > 1 && d.kind === 'yt' && !d.list && Math.abs(d.len - rows[0].d) < 3);
    const t = ch.length > 1 ? ch : p.length > 1 ? p : k ? k.tracks : null; if (t) tracks = t.map(x => ({...x})); const cr = parseCredits(text); D.composer ||= cr.composer || k?.composer || ''; D.arranger ||= cr.arranger || k?.arranger || ''; if (k && !c0.album) D.artist ||= k.artist;
  }
  D.tracks = tracks; Object.defineProperty(D, 'missed', {value: missed}); const art = named || (() => { const p = rows.map(r => r.c.picture?.[0]).find(Boolean); return p && new Blob([p.data], {type: p.format}); })() || pics[0];
  if (art) D.cover = await shrink(art); return D;
}

/* ---------- state ---------- */
const st = {power: true, mode: 'stop', loc: 'none', disc: null, busy: false, i: 0, vol: store.get('vol', .45), rep: store.get('rep', 0), rand: store.get('rand', false), rem: false, msg: '', msgT: 0};
const fx = Object.assign({eq: BANDS.map(() => 0), eqon: true, preset: 'Flat', pre: 0, bass: 0, treb: 0, bal: 0, width: 0, comp: 0, drive: 0, direct: false, mono: false, sub: false, loud: false, lim: true, mute: false}, store.get('fx', {}));
// Presets are written for ten classic bands and spread over the eighteen here.
const TEN = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const spread = v => BANDS.map(f => { let i = 0; while (i < 8 && TEN[i + 1] < f) i++; const p = clamp(Math.log(f / TEN[i]) / Math.log(TEN[i + 1] / TEN[i]), 0, 1); return Math.round((v[i] + (v[i + 1] - v[i]) * p) * 10) / 10; });
if (fx.eq.length === 10) fx.eq = spread(fx.eq); if (fx.eq.length !== BANDS.length) fx.eq = BANDS.map(() => 0);
const PRESETS = {Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'Bass lift': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0], Vocal: [-3, -2, -1, 0, 1, 3, 4, 3, 1, 0], Warm: [2, 3, 3, 2, 1, 0, -1, -2, -3, -3], Bright: [0, 0, -1, -1, 0, 1, 2, 4, 5, 5], 'Live hall': [4, 3, 1, 0, -1, 0, 1, 2, 4, 4], 'Old recording': [-6, -3, 0, 1, 2, 2, 3, 1, -3, -6], 'Late night': [-4, -2, 0, 2, 3, 3, 2, 0, -2, -4]}; for (const n in PRESETS) PRESETS[n] = spread(PRESETS[n]);
const FINGER = matchMedia('(pointer:coarse)').matches;
const say = (t, ms = 5000) => { if (FINGER) t = t.replace(/\b(c)lick/gi, (_, c) => c === 'C' ? 'Tap' : 'tap'); $('say').textContent = t; st.msg = t; st.msgT = performance.now() + ms; };

/* ---------- the signal chain ---------- */
let ac, el, N = null, an = [], anS;
function amp() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); el = new Audio(); el.preload = 'auto';
  const G = (o = {}) => new GainNode(ac, o), B = o => new BiquadFilterNode(ac, o), C = o => new DynamicsCompressorNode(ac, o), st2 = {channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers'};
  N = {pre: G(st2), eq: BANDS.map((f, i) => B({type: i === 0 ? 'lowshelf' : i === BANDS.length - 1 ? 'highshelf' : 'peaking', frequency: f, Q: 2.4})), sub: [B({type: 'highpass', Q: .54}), B({type: 'highpass', Q: 1.31})], bass: B({type: 'lowshelf', frequency: 200}), treb: B({type: 'highshelf', frequency: 4000}), lo: B({type: 'lowshelf', frequency: 90}), hi: B({type: 'highshelf', frequency: 9000}),
    LL: G(), LR: G(), RL: G(), RR: G(), comp: C({knee: 12, attack: .012, release: .2}), bal: new StereoPannerNode(ac), drive: G(), lim: C({knee: 0, attack: .001, release: .09}), post: G(), clip: new WaveShaperNode(ac), out: G()};
  let n = ac.createMediaElementSource(el); for (const x of [N.pre, ...N.eq, ...N.sub, N.bass, N.treb, N.lo, N.hi]) { n.connect(x); n = x; }
  const sp = new ChannelSplitterNode(ac, {numberOfOutputs: 2}), mg = new ChannelMergerNode(ac, {numberOfInputs: 2}); n.connect(sp);
  sp.connect(N.LL, 0); sp.connect(N.LR, 0); sp.connect(N.RL, 1); sp.connect(N.RR, 1); N.LL.connect(mg, 0, 0); N.RL.connect(mg, 0, 0); N.LR.connect(mg, 0, 1); N.RR.connect(mg, 0, 1);
  n = mg; for (const x of [N.comp, N.bal, N.drive, N.lim, N.post, N.clip, N.out, ac.destination]) { n.connect(x); n = x; }
  const s2 = new ChannelSplitterNode(ac, {numberOfOutputs: 2}); N.clip.connect(s2); an = [0, 1].map(c => { const a = new AnalyserNode(ac, {fftSize: 2048}); s2.connect(a, c); return a; }); anS = new AnalyserNode(ac, {fftSize: 4096, smoothingTimeConstant: 0}); N.clip.connect(anS);
  el.addEventListener('ended', () => ended()); el.addEventListener('error', () => { if (el.getAttribute('src')) { st.mode = 'stop'; say('This browser can’t play that file.'); } });
  /* The loudspeakers get what the amplifier sends out, volume and balance included, split at 550 Hz and 3.8 kHz like the real ones */
  const sp3 = N.speakers = new ChannelSplitterNode(ac, {numberOfOutputs: 2}); N.out.connect(sp3); N.ways = [0, 1].map(c => Object.fromEntries([['low', [['lowpass', 550], ['lowpass', 55]]], ['mid', [['highpass', 550], ['lowpass', 3800]]], ['top', [['highpass', 3800]]]].map(([k, f]) => { let n = sp3, from = c; for (const [type, frequency] of f) { const b = B({type, frequency}); n.connect(b, from); n = b; from = 0; } const a = new AnalyserNode(ac, {fftSize: k === 'low' ? 1024 : 256}); n.connect(a, from); return [k, a]; })));
  tone();
}
/* Where each cone stands. A driver in a closed box moves with the wave itself up to its resonance, near 55 Hz, and four times less for every octave above it: the second low-pass does exactly that.
   Bass cones get the five places they passed through in the last 20 ms, from deep to near, so that fast notes blur and slow ones don't. */
const wave = new Float32Array(1024), still5 = [0, 0, 0, 0, 0], cone = [0, 1].map(() => ({low: still5, mid: 0, top: 0}));
let pushed = 0;
function push(now) { // some 30 pictures a second, as on film: every one means drawing the whole scene, and the blur fills the time between
  if (!N?.ways || calm || now - pushed < 30) return; pushed = now; N.ways.forEach((w, c) => { for (const k in w) { w[k].getFloatTimeDomainData(wave); if (k !== 'low') { cone[c][k] = Math.tanh(wave[0] * 9); continue; }
    const n = Math.min(1024, ac.sampleRate * .02 | 0), l = []; for (let i = 1024 - n; i < 1024; i += 8) l.push(wave[i]); l.sort((a, b) => a - b); cone[c].low = [.08, .29, .5, .71, .92].map(q => Math.tanh(l[l.length * q | 0] * 14)); } }); deck.cones(cone);
}
let fxT;
function tone() {
  clearTimeout(fxT); fxT = setTimeout(() => store.set('fx', fx), 300);
  if (yt.ready) { yt.p.setVolume(live.on ? 100 : Math.round(st.vol * 100 * (fx.mute ? .1 : 1))); st.loc === 'in' && (st.vol > 0 || live.on) ? yt.p.unMute() : yt.p.mute(); } // with live sound the amplifier sets the volume; no CD in the player, no sound
  if (!ac) return; const on = !fx.direct, set = (p, v) => p.setTargetAtTime(v, ac.currentTime, .015), dB = v => 10 ** (v / 20);
  set(N.pre.gain, on ? dB(fx.pre * 12) : 1); N.eq.forEach((b, i) => set(b.gain, on && fx.eqon ? fx.eq[i] : 0)); N.sub.forEach(b => set(b.frequency, on && fx.sub ? 20 : 0));
  set(N.bass.gain, on ? fx.bass * 10 : 0); set(N.treb.gain, on ? fx.treb * 10 : 0); const q = on && fx.loud ? 1 - st.vol : 0; set(N.lo.gain, q * 9); set(N.hi.gain, q * 4);
  const w = !on ? 1 : fx.mono ? 0 : 1 + fx.width, a = (1 + w) / 2, b = (1 - w) / 2; set(N.LL.gain, a); set(N.RR.gain, a); set(N.LR.gain, b); set(N.RL.gain, b);
  const c = on ? fx.comp : 0; N.comp.threshold.value = -32 * c; N.comp.ratio.value = 1 + 3 * c; set(N.bal.pan, on ? fx.bal : 0); set(N.drive.gain, on ? dB(fx.drive * 12) : 1);
  const lim = on && fx.lim; N.lim.threshold.value = lim ? -3 : 0; N.lim.ratio.value = lim ? 20 : 1; set(N.post.gain, lim ? dB(-.6 * 3 * .95) : 1); // cancels the browser's automatic make-up gain
  if (N.clip.lim !== lim) { N.clip.lim = lim; const k = new Float32Array(4001), top = lim ? .944 : 1; for (let i = 0; i < 4001; i++) k[i] = clamp(i / 2000 - 1, -top, top); N.clip.curve = k; } // -0.5 dBFS ceiling
  set(N.out.gain, st.vol ** 2 * (fx.mute ? .1 : 1));
}
const lit = () => { for (const r of document.querySelectorAll('.led')) r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'); }; // fills the segmented bars
function reflect() { // one place that puts settings on both the 3D faces and the panel
  const S = deck.S; fx.eq.forEach((v, i) => { S.eq[i] = v; });
  for (const k of TOG) { S.led[k] = fx[k]; $('t-' + k)?.setAttribute('aria-pressed', fx[k]); } S.led.power = st.power; S.led.input = !!st.disc;
  for (const k of ['pre', 'bass', 'treb', 'bal', 'width', 'comp', 'drive']) { const r = $('k-' + k); if (r) { r.value = fx[k]; $('o-' + k).textContent = show(k); } const u = k === 'comp' || k === 'drive'; deck.K[k].rotation.z = u ? 2.35 - fx[k] * 4.7 : -fx[k] * 2.35; }
  deck.K.vol.rotation.z = 2.35 - st.vol * 4.7; $('vol').value = st.vol; $('vout').textContent = Math.round(st.vol * 100); $('preset').value = fx.preset in PRESETS ? fx.preset : 'Custom'; lit(); tone();
}
const TOG = ['eqon', 'direct', 'mono', 'sub', 'loud', 'lim', 'mute'], NAMES = {pre: 'Input level', bass: 'Bass', treb: 'Treble', bal: 'Balance', width: 'Stereo width', comp: 'Compressor', drive: 'Drive', eqon: 'Equalizer', direct: 'Source direct', mono: 'Mono', sub: 'Subsonic filter', loud: 'Loudness', lim: 'Limiter', mute: 'Muting'};
function show(k) { const v = fx[k], s = x => (x > 0 ? '+' : '') + x; return k === 'bal' ? (Math.abs(v) < .02 ? 'Centre' : `${v < 0 ? 'L' : 'R'} ${Math.round(Math.abs(v) * 100)}`) : k === 'width' ? `${Math.round((1 + v) * 100)}%` : k === 'comp' ? `${Math.round(v * 100)}%` : `${s(+(v * DB[k]).toFixed(2))} dB`; }
const sign = (v, d = 2) => (v > 0 ? '+' : '') + +v.toFixed(d);
const eqSay = (t, ms = 2200) => { say(t, ms); st.msg = ''; st.eqMsg = t; st.eqT = performance.now() + ms; }; // sound settings are announced on the equalizer, so the CD player keeps showing the song
const ytNote = () => { if (src() === yt && !live.on) { $('say').textContent = `${st.eqMsg}. YouTube is playing on its own, so only your own files change.`; st.msgT = performance.now() + 4000; } };
/* Steps: how far one notch moves a control. The dB step drives the equalizer, tone, input and drive; the other one volume and the percentages. */
const STEP = {db: clamp(+store.get('stepdb', .5) || .5, .1, 6), pc: clamp(+store.get('steppc', 2) || 2, 1, 20)}, DB = {bass: 10, treb: 10, pre: 12, drive: 12}, raw = {};
const val = k => k === 'vol' ? st.vol : k.startsWith('eq') ? fx.eq[+k.slice(2)] : fx[k];
function put(k, v) { // snaps to the step, stores and announces
  const eq = k.startsWith('eq'), s = eq ? STEP.db : k in DB ? STEP.db / DB[k] : STEP.pc / 100, lo = eq ? -RANGE : k === 'vol' || k === 'comp' || k === 'drive' ? 0 : -1, hi = eq ? RANGE : 1;
  v = +clamp(Math.round(v / s) * s, lo, hi).toFixed(5) || 0;
  if (k === 'vol') { st.vol = v; store.set('vol', v); eqSay(`Volume  ${Math.round(v * 100)}`); }
  else if (eq) { const i = +k.slice(2); fx.eq[i] = v; fx.preset = 'Custom'; eqSay(`${hz(BANDS[i])} Hz  ${sign(v)} dB`.replace('k Hz', ' kHz')); ytNote(); }
  else { fx[k] = v; eqSay(`${NAMES[k]}  ${show(k)}`); ytNote(); }
  reflect(); return s;
}
function knob(k, d, notch) {
  const v = val(k); if (d === null) { delete raw[k]; if (k !== 'vol') put(k, 0); return; }
  const eq = k.startsWith('eq'), s = eq ? STEP.db : k in DB ? STEP.db / DB[k] : STEP.pc / 100; if (notch) { delete raw[k]; put(k, (d > 0 ? Math.floor(v / s + 1e-4) + d : Math.ceil(v / s - 1e-4) + d) * s); return; }
  const from = Math.abs((raw[k] ?? 1e9) - v) <= s ? raw[k] : v; raw[k] = from + d * (eq ? 50 : k === 'vol' || k === 'comp' || k === 'drive' ? 1 : 2); put(k, raw[k]); // keeps small drags adding up between steps
}
function bind(k, r) { r.oninput = () => put(k, +r.value); r.ondblclick = () => knob(k, null); r.onkeydown = e => { const d = {ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1}[e.key]; if (d) { e.preventDefault(); knob(k, d, true); } }; }
function toggle(k) { fx[k] = !fx[k]; eqSay(`${NAMES[k]} ${fx[k] ? 'on' : 'off'}`); if (k !== 'mute') ytNote(); reflect(); }
function preset(n) { if (!(n in PRESETS)) return; fx.preset = n; fx.eq = [...PRESETS[n]]; fx.eqon = true; eqSay(`Preset: ${n}`); ytNote(); reflect(); }

/* ---------- sources ---------- */
function chapter(t, len) { const T = st.disc.tracks; let i = 0; if (st.disc.list) { i = T[st.i]?.v === yt.id ? st.i : Math.max(0, T.findIndex(x => x.v === yt.id)); const {s = 0, e, d} = T[i]; return {i, t: Math.max(0, t - s), d: e ? e - s : (len || d) - s}; } /* every song is its own video, or its own part (s to e) of a long one */ T.forEach((x, k) => { if (t >= x.s - .05) i = k; }); return {i, t: t - T[i].s, d: (T[i + 1]?.s ?? (len || st.disc.len)) - T[i].s}; }
const fileSrc = {
  name: 'File', cur: -1, get many() { return st.disc.files.length > 1; },
  async go(i, off = 0) {
    amp(); const D = st.disc, f = this.many ? i : 0; D.urls ??= D.files.map(b => URL.createObjectURL(b));
    if (this.cur !== f || !el.getAttribute('src')) { this.cur = f; el.src = D.urls[f]; }
    if (el.readyState < 1) await new Promise(r => { el.addEventListener('loadedmetadata', r, {once: true}); el.addEventListener('error', r, {once: true}); });
    el.currentTime = (this.many ? 0 : D.tracks[i].s) + off; await el.play();
  },
  play() { return el.play(); }, pause() { el?.pause(); }, stop() { if (el) { el.pause(); el.removeAttribute('src'); this.cur = -1; } },
  seek(i, t) { el.currentTime = (this.many ? 0 : st.disc.tracks[i].s) + t; },
  pos() { return !el || this.cur < 0 || !st.disc ? null : this.many ? {i: this.cur, t: el.currentTime, d: el.duration || 0} : chapter(el.currentTime, el.duration); }
};
/* YouTube's sound. One Share press per visit turns on everything: the browser hands this tab's sound (and picture) to the page, it runs
   through the same chain as the files, and then played outside this tab, as anything it plays itself would be captured again and echo: by the desktop version's program, or else by a small sound window.
   The sound window has to open in the same click, and YouTube only starts once this window is in front again, which pressing Share does. */
/* The desktop version's own speaker: a worker hands the amplifier's sound to the local program, which plays it. It behaves like the small sound window it stands in for. Neither thread is the page's, so drawing can't make it stutter. */
let deskSpeaker = false; if (WEB && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) fetch('api/speaker').then(r => { deskSpeaker = r.status === 426; }).catch(() => {});
function openDesk() {
  const url = t => URL.createObjectURL(new Blob([t], {type: 'text/javascript'})), it = {desk: true, ready: false, closed: false, play() {}, close() { it.closed = true; wk.postMessage(0); it.node?.disconnect(); }}, wk = new Worker(url(`let ws; onmessage = ({data: d}) => { if (!d) { ws?.close(); return close(); }
    ws = new WebSocket(d.at); ws.onopen = () => postMessage(1); ws.onclose = ws.onerror = () => postMessage(0); d.port.onmessage = e => { if (ws.readyState === 1 && ws.bufferedAmount < 65536) ws.send(e.data); }; };`));
  ac.audioWorklet.addModule(url(`registerProcessor('to-speaker', class extends AudioWorkletProcessor { constructor() { super(); this.n = 0; this.size = Math.round(sampleRate / 50); this.b = new Int16Array(this.size * 2); this.port.onmessage = e => { this.to = e.data; }; }
    process([i]) { const l = i[0], r = i[1] || l; for (let k = 0; k < 128; k++) { this.b[this.n * 2] = l ? Math.max(-1, Math.min(1, l[k])) * 32767 : 0; this.b[this.n * 2 + 1] = r ? Math.max(-1, Math.min(1, r[k])) * 32767 : 0; if (++this.n === this.size) { this.to?.postMessage(this.b.buffer, [this.b.buffer]); this.b = new Int16Array(this.size * 2); this.n = 0; } } return true; } });`)).then(() => {
    const c = new MessageChannel(); it.node = new AudioWorkletNode(ac, 'to-speaker', {numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit'}); it.node.port.postMessage(c.port1, [c.port1]); wk.onmessage = e => { it.ready = !!e.data; if (!e.data) it.closed = true; }; wk.postMessage({at: `ws://${location.host}/api/speaker?rate=${ac.sampleRate}`, port: c.port2}, [c.port2]);
  }).catch(e => { console.warn(e); it.closed = true; }); return it;
}
const live = {on: false, asked: false, wait: null, can: WEB && !!navigator.mediaDevices?.getDisplayMedia && !/Mobi/.test(navigator.userAgent)};
function route() {
  if (!ac) return; N.out.disconnect(); N.out.connect(N.speakers); N.out.connect(live.on ? live.dst : ac.destination); if (live.node) { live.node.disconnect(); if (live.on && st.disc?.kind === 'yt') live.node.connect(N.pre); }
}
function liveSound(id = st.disc?.yt) { // must be called straight from a click
  if (!live.can || live.on || live.wait || live.asked === id || navigator.userActivation?.isActive === false) return live.wait; live.asked = id; /* no button for it: Play asks, once per CD if the answer was no */ amp(); const begin = () => {
  yt.wake(id);
  const share = navigator.mediaDevices.getDisplayMedia({video: {width: {ideal: 1920}, height: {ideal: 1200}, frameRate: 15, cursor: 'never'}, audio: {suppressLocalAudioPlayback: true, echoCancellation: false, noiseSuppression: false, autoGainControl: false}, preferCurrentTab: true, selfBrowserSurface: 'include', systemAudio: 'exclude'}).catch(() => null);
  const win = deskSpeaker ? openDesk() : window.open('speaker.html', 'phleng-speaker', `popup,width=300,height=230,left=${screen.availWidth - 320},top=${screen.availHeight - 280}`); say('Press Share once. It lets the displays, the equalizer and the disc work with YouTube.', 90000);
  return (async () => {
    const s = await share, a = s?.getAudioTracks()[0], fail = t => { s?.getTracks().forEach(x => x.stop()); win?.close(); say(t, 7000); }; window.focus();
    if (!s) return fail('YouTube plays on its own, without the displays and the equalizer.'); if (!a) return fail('That share had no sound, so YouTube plays on its own.'); if (!win) return fail('Allow pop-ups for this page to use live sound. YouTube plays on its own for now.');
    for (let i = 0; i < 50 && !win.ready && !win.closed; i++) await wait(100); if (!win.ready) return fail(win.desk ? 'The deck’s own speaker didn’t start, so YouTube plays on its own.' : 'The sound window didn’t open, so YouTube plays on its own.');
    Object.assign(live, {on: true, s, win, node: ac.createMediaStreamSource(new MediaStream([a])), dst: win.node || new MediaStreamAudioDestinationNode(ac)}); a.addEventListener('ended', cutYT); route(); tone(); win.play(live.dst.stream); window.focus(); say('Live sound is on', 2500);
  })(); };
  const early = async () => { say('Waiting for YouTube…', 5000); for (let i = 0; i < 42 && !yt.ready; i++) await wait(100); if (navigator.userActivation?.isActive === false) return say('YouTube plays on its own, without the displays and the equalizer.', 6000); return begin(); }; // clicked before YouTube's player had loaded: a click counts for about five seconds
  return live.wait = (yt.ready ? begin() : early()).finally(() => { live.wait = null; bar(); panel(); });
}
function cutYT() { if (!live.on) return; live.on = false; live.node.disconnect(); live.node = null; live.s.getTracks().forEach(t => t.stop()); live.win?.close(); route(); tone(); bar(); panel(); say('Live sound is off. YouTube plays on its own.', 4000); }
addEventListener('pagehide', () => live.win?.close()); setInterval(() => { if (live.on && live.win.closed) cutYT(); }, 1000);
let follow = 0;

/* ---------- studying the video ---------- */
/* Front and back covers are read from the video's picture (see art). In many album videos the disc turns behind the covers: the shared
   tab is filmed for one turn, and the parts that pass through the gaps are put together into the whole disc. Done while a CD is being
   added, with the video silent and the CD still in its case; playing never starts it. */
async function study() {
  const D = st.disc; if (!D || D.kind !== 'yt' || D.list || D.discPic || (D.studied || 0) > 1 || live.study || !live.s || src() !== yt || !yt.ready || st.loc !== 'case' || st.busy) return; const track = live.s.getVideoTracks()[0]; if (!track || track.readyState !== 'live') return;
  live.study = true; const calmDown = () => track.applyConstraints({width: 320, frameRate: 1}).catch(() => {}), here = () => live.study && st.disc === D && track.readyState === 'live';
  let seen = null; try { seen = findCards(await ytPic(D.yt)); } catch { /* no picture */ } if (!seen || !here()) { if (!seen) { D.studied = 9; save(D); calmDown(); } live.study = false; return; }
  const box = $('study'), v = document.createElement('video'); v.muted = true; v.srcObject = new MediaStream([track]); let msg = 'Something interrupted it, so the front cover is used. Add the link again to retry.', ok = false;
  try {
    await track.applyConstraints({width: {ideal: 1920}, height: {ideal: 1200}, frameRate: 15}).catch(() => {}); $('studypics').replaceChildren(...[[D.cover, 'Front cover'], [D.backPic, D.backPic ? 'Back cover' : 'Back designed']].filter(x => x[0]).map(([u, t]) => node('figure', {}, node('img', {src: u, alt: ''}), node('figcaption', {textContent: t})))); $('studymsg').textContent = 'Looking for the disc behind the covers'; $('app').classList.add('studying'); box.hidden = false; await v.play(); yt.waking = false; tone(); yt.play(); for (let i = 0; i < 80 && here() && yt.p.getPlayerState() !== 1; i++) await wait(100); await wait(4500); // YouTube's own title and buttons fade first
    const K = 1024, H = 576, N = 544, X0 = 240, Y0 = 16, whole = canvas(K, H, true), g = canvas(N, N, true), grab = () => { const r = $('monitor').getBoundingClientRect(), k = v.videoWidth / innerWidth; return [r.x * k, r.y * k, r.width * k, r.height * k]; };
    let c = null; for (let i = 0; i < 5 && !c && here(); i++) { whole.drawImage(v, ...grab(), 0, 0, K, H); c = findCards(whole.canvas); if (!c) await wait(700); } if (!here()) throw 0; if (!c) { D.studied = (D.studied || 0) + 1; msg = 'No disc is visible in this video, so the front cover is used.'; throw 0; }
    const F = [], T0 = performance.now(), TURN = 13600; await new Promise(done => { let lt = -1e9; const f = (now, m) => { const t = m.captureTime ?? now; if (t - lt > 105) { lt = t; const [x, y, w, h] = grab(); g.drawImage(v, x + X0 / K * w, y + Y0 / H * h, N / K * w, N / H * h, 0, 0, N, N); F.push({t: t / 1000, d: g.getImageData(0, 0, N, N).data.buffer}); } const p = Math.min(1, (performance.now() - T0) / TURN); $('studybar').value = p * .85; $('studymsg').textContent = `Filming one turn of the disc, ${Math.round(p * 100)}%`; p < 1 && here() ? v.requestVideoFrameCallback(f) : done(); }; v.requestVideoFrameCallback(f); setTimeout(done, TURN + 3000); });
    if (!here() || F.length < 50) throw 0; box.classList.add('done'); $('app').classList.remove('studying'); $('studymsg').textContent = 'Putting the disc together';
    const url = URL.createObjectURL(new Blob([`(${discWorker})()`], {type: 'text/javascript'})), wk = new Worker(url), r = await new Promise((yes, no) => { wk.onmessage = e => e.data.p ? $('studybar').value = .85 + e.data.p * .15 : yes(e.data); wk.onerror = no; wk.postMessage({F, front: c.front, back: c.back, N, X0, Y0}, F.map(f => f.d)); }); wk.terminate(); URL.revokeObjectURL(url);
    if (!r.ok) { D.studied = (D.studied || 0) + 1; msg = 'The disc doesn’t show clearly enough here, so the front cover is used.'; throw 0; }
    const raw = canvas(r.S, r.S); raw.putImageData(new ImageData(new Uint8ClampedArray(r.px), r.S, r.S), 0, 0); const o = canvas(640, 640), a = await upright(raw.canvas, D.yt); o.imageSmoothingQuality = 'high'; o.fillStyle = '#e6e6e6'; o.fillRect(0, 0, 640, 640); o.translate(320, 320); o.rotate(a); o.drawImage(raw.canvas, -322, -322, 644, 644);
    D.discPic = o.canvas.toDataURL('image/jpeg', .9); ok = true; $('studypics').append(node('figure', {className: 'round'}, node('img', {src: D.discPic, alt: ''}), node('figcaption', {textContent: 'Disc'}))); $('studymsg').textContent = 'The real disc is ready'; $('studybar').value = 1; await art(D, true); if (shownCD() === D) wear(D); racks();
  } catch (e) { if (e && e.message) msg = 'The disc couldn’t be read this time.'; if (live.study) $('studymsg').textContent = msg; }
  yt.pause(); save(D); $('app').classList.remove('studying'); v.srcObject = null; calmDown(); $('studyskip').hidden = true; await wait(live.study ? (ok ? 3500 : 2500) : 0); $('studyskip').hidden = false; box.hidden = true; box.classList.remove('done'); $('studybar').value = 0; live.study = false;
}
async function upright(disc, id) { // turn it the way the video's own picture shows it
  const th = await ytPic(id), W = 640, g = canvas(W, 360, true), cd = findCards(th), k = W / th.width; g.drawImage(th, 0, 0, W, 360); const t = g.getImageData(0, 0, W, 360).data, e = canvas(340, 340, true); e.drawImage(disc, 0, 0, 340, 340); const s = e.getImageData(0, 0, 340, 340).data, P = [], on = (q, x, y) => x > q[0] * k - 7 && x < (q[0] + q[2]) * k + 7 && y > q[1] * k - 7 && y < (q[1] + q[3]) * k + 7;
  for (let y = 14; y < 346; y += 2) for (let x = 150; x < 490; x += 2) { const a = x - 320, b = y - 180, r = a * a + b * b; if (r < 160 * 160 && r > 900 && !(cd && (on(cd.front, x, y) || on(cd.back, x, y)))) P.push([a, b, (y * W + x) * 4]); }
  let best = [1e9, 0]; for (let z = 0; z < 360; z += 2) { const a = z * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); let q = 0; for (const [x, y, p] of P) { const m = ((170 - x * n + y * c | 0) * 340 + (170 + x * c + y * n | 0)) * 4; q += Math.min(120, Math.abs(s[m] - t[p]) + Math.abs(s[m + 1] - t[p + 1]) + Math.abs(s[m + 2] - t[p + 2])); } if (q < best[0]) best = [q, a]; } return best[1];
}
function discWorker() { // runs on its own thread: finds the turning speed and centre that make all frames agree, then merges them
  onmessage = ({data: {F, front, back, N, X0, Y0}}) => {
    F.forEach(f => { f.d = new Uint8ClampedArray(f.d); }); const t0 = F[0].t, box = (r, x, y, a) => x > r[0] - a && x < r[0] + r[2] + a && y > r[1] - a && y < r[1] + r[3] + a, vis = (x, y) => !box(front, x, y, 9) && !box(back, x, y, 9);
    let top = 999, bot = 0; for (let y = 18; y < 558; y++) { let n = 0; for (let x = 448; x < 584; x += 4) { if (!vis(x, y)) continue; const p = ((y - Y0) * N + x - X0) * 4; let lo = 255, hi = 0; for (let i = 0; i < F.length; i += 4) { const q = F[i].d[p + 1]; lo = Math.min(lo, q); hi = Math.max(hi, q); } n += hi - lo > 45; } if (n >= 2) { top = Math.min(top, y); bot = Math.max(bot, y); } }
    const R = (bot - top) / 2, cy0 = (bot + top) / 2; if (!(R > 200 && R < 285)) return postMessage({why: 'still', R});
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, P = []; while (P.length < 3500) { const r = R * (.34 + .62 * Math.sqrt(rnd())), a = rnd() * 6.28318; P.push([r * Math.cos(a), r * Math.sin(a)]); }
    const score = (w, cx, cy, np, st) => { let tot = 0, cnt = 0; const M = new Float32Array(np), Q = new Float32Array(np), C = new Uint16Array(np); for (let i = 0; i < F.length; i += st) { const th = w * (F[i].t - t0), c = Math.cos(th), n = Math.sin(th), d = F[i].d; for (let p = 0; p < np; p++) { const a = P[p][0], b = P[p][1], x = cx + a * c - b * n, y = cy + a * n + b * c; if (!vis(x, y)) continue; const l = x - X0 | 0, m = y - Y0 | 0; if (l < 0 || m < 0 || l >= N || m >= N) continue; const L = d[(m * N + l) * 4 + 1]; M[p] += L; Q[p] += L * L; C[p]++; } } for (let p = 0; p < np; p++) if (C[p] > 2) { tot += Math.sqrt(Math.max(0, Q[p] / C[p] - (M[p] / C[p]) ** 2)); cnt++; } return cnt < np * .5 ? 999 : tot / cnt; };
    let b = [1e9]; for (let dg = 12; dg <= 150; dg += .75) for (const z of [1, -1]) { const w = z * dg * Math.PI / 180, q = score(w, 512, cy0, 800, 3); if (q < b[0]) b = [q, w, 512, cy0]; } postMessage({p: .3});
    for (const [dw, dc] of [[.008, 3], [.004, 1.6], [.0015, .8], [.0006, .4]]) for (let r = 0; r < 4; r++) { const c0 = b; for (const [i, j, m] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const q = score(b[1] + m * dw, b[2] + i * dc, b[3] + j * dc, P.length, 2); if (q < b[0]) b = [q, b[1] + m * dw, b[2] + i * dc, b[3] + j * dc]; } if (b === c0) break; } postMessage({p: .5});
    const [err, w, cx, cy] = b, S = 560, h2 = S / 2, z0 = (R + 2.5) / h2, px = new Uint8ClampedArray(S * S * 4), rot = F.map(f => { const a = w * (f.t - t0); return [Math.cos(a), Math.sin(a), f.d]; }); let holes = 0, all = 0; if (err > 11) return postMessage({why: 'unclear', err});
    for (let j = 0; j < S; j++) { if (j % 56 === 0) postMessage({p: .5 + j / S / 2}); for (let i = 0; i < S; i++) { const a = (i - h2 + .5) * z0, e = (j - h2 + .5) * z0, n = (j * S + i) * 4; px[n] = px[n + 1] = px[n + 2] = 230; px[n + 3] = 255; if (a * a + e * e > (R + 1.6) ** 2) continue; all++; const V = [];
      for (const [co, si, d] of rot) { const x = cx + a * co - e * si, y = cy + a * si + e * co; if (!vis(x, y)) continue; const X = x - X0, Y = y - Y0, l = X | 0, t = Y | 0; if (X < 0 || Y < 0 || l > N - 2 || t > N - 2) continue; const u = X - l, q = Y - t, p = (t * N + l) * 4, o = p + N * 4, z = [0, 0, 0]; for (let m = 0; m < 3; m++) z[m] = (d[p + m] * (1 - u) + d[p + 4 + m] * u) * (1 - q) + (d[o + m] * (1 - u) + d[o + 4 + m] * u) * q; V.push([z[0] * .3 + z[1] * .59 + z[2] * .11, z]); }
      if (!V.length) { holes++; continue; } V.sort((x, y) => x[0] - y[0]); const k = V.length >> 2, end = V.length - k; for (let m = 0; m < 3; m++) { let q = 0; for (let r = k; r < end; r++) q += V[r][1][m]; px[n + m] = q / (end - k); } } }
    holes / all > .03 ? postMessage({why: 'gaps', holes: holes / all}) : postMessage({ok: true, S, px: px.buffer, err, turn: 6.28318 / w}, [px.buffer]);
  };
}
const yt = {
  name: 'YouTube', ok: false, ready: false, p: null, id: null,
  boot(again) { if (again && !this.ok) this.trying = null; return this.trying ??= this.init().then(ok => { this.checked = true; return this.ok = ok; }); },
  init() {
    if (window.YT?.Player) return Promise.resolve(true); if (location.protocol === 'file:') return Promise.resolve(false);
    return new Promise(res => { const s = document.createElement('script'), done = v => { clearTimeout(t); res(v); }, t = setTimeout(() => done(false), 9000); window.onYouTubeIframeAPIReady = () => done(true); s.onerror = () => done(false); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s); });
  },
  wake(id) { // starts the video without sound inside the click, and holds it at once: once woken, YouTube lets the page start it later
    if (!this.ready || !id || st.mode === 'play') return; this.waking = true; this.p.mute(); if (this.id === id) this.p.playVideo(); else { this.id = id; this.p.loadVideoById(id); }
  },
  cue(id) {
    if (!this.ok || this.id === id) return; this.id = id; if (this.p) { if (this.ready) this.p.cueVideoById(id); return; }
    this.p = new YT.Player('yt', {width: '100%', height: '100%', videoId: id, playerVars: {playsinline: 1, rel: 0}, events: {
      onReady: () => { this.ready = true; if (this.id !== id) this.p.cueVideoById(this.id); tone(); },
      // Play pressed on the video itself while the CD is out: it is held, the CD goes in, and then the song starts.
      onStateChange: e => { if (this.waking && e.data === 1) { this.waking = false; if (st.mode !== 'play') { this.p.pauseVideo(); return; } } if (src() !== yt) return; if (live.study) { if (e.data === 1) learn(); return; } if (e.data === 0) ended(); if (e.data === 1) { $('app').classList.remove('needyt'); learn(); const D = st.disc, t = D.list && D.tracks.find(t => t.v === this.id); if (t && !t.d && this.p.getDuration()) { t.d = Math.round(this.p.getDuration()); D.len += t.d; save(D); panel(); } // a length the song list didn't know
        if (st.loc !== 'in' || st.mode === 'read') { this.p.pauseVideo(); if (!st.busy) playTrack(chapter(this.p.getCurrentTime()).i); return; } if (st.busy) return; bar(); st.mode = 'play'; } if (e.data === 2 && st.mode === 'play' && !st.busy && !(performance.now() < this.quiet)) st.mode = 'pause'; if (e.data === 5) learn(); },
      onError: e => { const D = st.disc; if (D?.list && src() === yt && st.mode === 'play' && st.i < D.tracks.length - 1) { const t = D.tracks[st.i].title; playTrack(st.i + 1).then(() => say(`“${t}” isn’t allowed to play outside YouTube, so it was skipped`, 6000)); return; } st.mode = 'stop'; say([101, 150, 153].includes(e.data) ? 'The owner of this video doesn’t allow it to play outside YouTube.' : 'YouTube can’t play this video.', 9000); }
    }});
  },
  async go(i, off = 0) { this.waking = false; follow = performance.now() + 9000; for (let n = 0; !this.ready && n < 80; n++) await wait(100); if (!this.ready) throw 0; tone(); const v = st.disc.tracks[i].v; if (v && v !== this.id) { this.id = v; this.quiet = performance.now() + 4000; this.p.loadVideoById(v, (st.disc.tracks[i].s || 0) + off); } else { this.p.seekTo(st.disc.tracks[i].s + off, true); this.p.playVideo(); } follow = performance.now() + 1200; setTimeout(() => { if (src() === yt && st.mode === 'play' && !st.busy && [-1, 5].includes(this.p.getPlayerState?.())) { $('app').classList.add('needyt'); say('Press the play button on the video once to start it', 9000); } }, 4000); },
  play() { this.p.playVideo(); }, pause() { if (this.ready) this.p.pauseVideo(); }, stop() { if (this.ready) this.p.pauseVideo(); }, seek(i, t) { this.p.seekTo(st.disc.tracks[i].s + t, true); },
  pos() { return this.ready && this.p.getCurrentTime && st.disc ? chapter(this.p.getCurrentTime() || 0, this.p.getDuration()) : null; }
};
function learn() { // details the player itself can tell us
  const D = st.disc, n = yt.p.getVideoData?.(), d = yt.p.getDuration?.(); if (!D || D.list || n?.video_id !== D.yt) return; let ch = false;
  if (d && Math.abs(d - D.len) > 2) { D.len = d; ch = true; } if (D.auto && n.title) { D.title = n.title; D.artist = D.channel = n.author || ''; if (D.tracks.length === 1) D.tracks[0].title = n.title; delete D.auto; ch = true; art(D, true).then(() => { racks(); if (shownCD() === D) wear(D); }); } if (ch) { save(D); panel(); }
}
const src = () => !st.disc ? null : st.disc.kind === 'file' ? fileSrc : yt.ok ? yt : null;

/* ---------- handling the disc ---------- */
const deck = createScene($('stage'), {act: a => { amp(); act(a); }, press, touch: () => sound('touch'), knob, hold: pickUp, drop: letGo, arrange, slide: () => slide(), tip(t, e) { const p = $('tip'); p.hidden = !t; if (t) { p.textContent = t; const r = $('stage').getBoundingClientRect(); p.style.left = clamp(e.clientX - r.left, 126, r.width - 126) + 'px'; p.style.top = e.clientY - r.top + 'px'; } }}), S = deck.S;
function tween(k, to, ms) { if (calm) ms = 1; const from = S[k], t0 = performance.now(); if (Math.abs(from - to) < .001) return Promise.resolve(); return new Promise(r => { const f = () => { const p = clamp((performance.now() - t0) / ms, 0, 1); S[k] = from + (to - from) * (/^(fly|pull|near|side)$/.test(k) ? p /* eased by the scene */ : k === 'tray' ? .7 * p + .3 * p * p * (3 - 2 * p) : p * p * (3 - 2 * p)); p < 1 ? soon(f) : r(); }; f(); }); }
function soon(f) { let done = false; const go = () => { if (!done) { done = true; f(); } }; requestAnimationFrame(go); setTimeout(go, 60); } // in step with the screen; a tab in the background gets no pictures, but its CDs still arrive
/* The machine's own noises: recordings of real CD players, all in one file (see README). Where each one starts, and its length, in seconds.
   They come straight from the player, not through the amplifier. */
const MECH = {pull: [10.095, 0.48], put: [10.695, 0.2], turn: [11.015, 0.2], touch: [11.335, 0.07], hard1: [7.755, 0.12], hard2: [7.995, 0.13], hard3: [8.245, 0.13], up1: [8.495, 0.08], up2: [8.695, 0.09], soft1: [8.905, 0.09], soft2: [9.115, 0.08], snap: [9.315, 0.2], power: [9.635, 0.34], case: [.245, .16], trayin: [.525, 1.22], trayout: [1.865, 1.2], read: [3.185, 2.45], brake: [5.755, .9], lift: [6.775, .14], seat: [7.035, .2], slide: [7.355, .28]};
const mech = fetch('mech.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(e => console.warn('No machine sounds:', e)); let noises;
async function sound(kind) {
  if (!ac || calm) return; const b = await (noises ??= mech.then(f => f && ac.decodeAudioData(f))); if (!b) return;
  const s = new AudioBufferSourceNode(ac, {buffer: b}); s.connect(live.on ? live.dst : ac.destination); s.start(0, ...MECH[kind]); // a shared tab is silent by itself, so then they go to the speaker window
}
/* A button sounds twice, as on the machine: going down and coming back up. Each kind has its own recording, and takes turns between them, so quick presses don't sound copied. */
const FEEL = {hard: ['hard1', 'hard2', 'hard3'], soft: ['soft1', 'soft2'], snap: ['snap'], power: ['power'], up: ['up1', 'up2']}, OF = {power: 'power', input: 'snap', eqon: 'snap', eqprev: 'snap', eqnext: 'snap', eqflat: 'snap', rep: 'soft', time: 'soft', info: 'soft', rand: 'soft'};
let isDown = false; const click = k => { const l = FEEL[k]; l.push(l.shift()); sound(l[0]); };
function press(a = '') { amp(); const k = OF[a] || (TOG.includes(a) ? 'snap' : /^t\d+$/.test(a) ? 'soft' : 'hard'); isDown = k !== 'power'; click(k); } function release() { if (isDown) click('up'); isDown = false; } // the power switch has both in one recording
addEventListener('pointerdown', e => { amp(); const b = e.target.closest?.('#keys button, .key, #bar button'); if (b && !b.disabled) press(b.matches('.key') ? 'mono' : ''); }, true); for (const t of ['pointerup', 'pointercancel', 'keyup']) addEventListener(t, release, true);
const trayTo = async v => { if (Math.abs(S.tray - v) < .01) return; st.open = v > 0; sound(v ? 'trayout' : 'trayin'); await wait(calm ? 0 : 150); await tween('tray', v, 770); }; // the latch lets go first; the recorded end stop is heard as it arrives
const lidTo = async v => { if (S.lid === v) return; if (S.flip) await tween('flip', 0, 540); if (v) sound('case'); await tween('lid', v, 720); if (!v) sound('case'); };
const setDown = () => S.near && (caption(false), setTimeout(() => sound('put'), calm ? 0 : 450), tween('near', 0, 600));
async function run(fn, keep) { if (st.busy) { say('One moment, still moving', 1500); return false; } st.busy = true; bar(); try { if (!keep) await setDown(); await fn(); } finally { st.busy = false; bar(); reflect(); } return true; }
/* The CD in the player and the case that is out can be two different CDs: st.disc plays on while st.view, another one, is looked at. The playing CD's empty case makes room on top of the box, and takes its old place again afterwards. */
const shownCD = () => st.view || st.disc;
const lift = async d => { await art(d); wear(d); S.slot = spot(d); S.pull = S.lid = S.fly = S.flip = S.spin = 0; S.out = true; sound('pull'); setTimeout(() => sound('put'), calm ? 0 : 1290); await tween('pull', 1, 1440); };
const stow = async () => { if (!S.out) return; await lidTo(0); if (S.flip) await tween('flip', 0, 540); sound('pull'); setTimeout(() => sound('put'), calm ? 0 : 960); await tween('pull', 0, 1200); S.out = false; };
const leave = async () => { await stow(); st.view = null; panel(); const D = st.disc; await art(D); wear(D); sound('slide'); await tween('side', 0, 620); S.aside = null; S.slot = spot(D); S.lid = S.flip = S.spin = 0; S.pull = S.fly = 1; S.out = true; };
const bring = async () => { if (st.view) await leave(); };
const browse = async d => { if (d === st.disc) return leave(); if (st.view) await stow(); else { await lidTo(0); if (S.flip) await tween('flip', 0, 540); S.side = 0; S.aside = st.disc.id; S.out = false; sound('slide'); await tween('side', 1, 620); } st.view = d; st.vi = -1; panel(); open(true); await lift(d); say('The other CD plays on. Click it to go back, or click this one to look closer', 6000); };
const pull = async d => { st.disc = d; st.i = 0; bag = null; if (d.yt) yt.cue(d.yt); panel(); open(true); await lift(d); st.loc = 'case'; };
const toTray = async () => { await Promise.all([lidTo(1), trayTo(1)]); await tween('fly', 1, 1150); st.loc = 'tray'; lidTo(0); };
const shut = async () => { st.toc = false; if (!live.wait) say('', 0); await trayTo(0); st.loc = 'in'; st.mode = 'read'; sound('read'); await wait(calm ? 10 : 2030); st.toc = true; await wait(calm ? 10 : 420); st.mode = 'stop'; }; // clamped, spun up and its contents read; then the track chart appears
const eject = async (ready = bring()) => { src()?.stop(); st.mode = 'stop'; if (st.loc === 'in') { st.open = true; st.toc = false; sound('brake'); await wait(calm ? 10 : 950); } await ready; await trayTo(1); }; // the disc is braked before the tray moves
const unload = async () => { src()?.stop(); st.mode = 'stop'; st.i = 0; if (st.loc === 'case') return; const ready = bring(); await Promise.all([eject(ready), ready.then(() => lidTo(1))]); st.loc = 'tray'; await tween('fly', 0, 1150); st.loc = 'case'; await Promise.all([lidTo(0), trayTo(0)]); };
const putBack = async () => { await unload(); await stow(); st.disc = null; route(); st.loc = 'none'; open(false); panel(); };
let token = 0;
async function choose(d, swap) { // with a disc in the player another CD is only looked at, unless it is to take its place
  if (st.loc === 'in' && !swap) return d === shownCD() ? true : run(() => browse(d)); if (d === st.disc) return true; token++; return run(async () => { if (st.disc) await putBack(); await pull(d); if (!live.wait && tour.i < 0) say('Click the case to pick it up', 6000); }); }
async function playTrack(i, off = 0) {
  if (!st.disc) return say('Pull a CD from the box, or press Insert CD'); if (!st.power) power(); amp(); if (st.busy && !(st.loc === 'in' && st.mode === 'play')) return say('One moment, still moving', 1500); // the next song may start while a case is moving
  if (st.disc.kind === 'yt') liveSound(); route(); const me = ++token; st.i = clamp(i, 0, st.disc.tracks.length - 1);
  if (st.loc !== 'in') await run(async () => { if (st.loc === 'case') await toTray(); await shut(); });
  if (st.disc?.kind === 'yt' && WEB && !yt.ok) { say('Waiting for YouTube…', 20000); if (!await yt.boot()) await yt.boot(true); if (me !== token || !st.disc) return; if (yt.ok) { yt.cue(st.disc.yt); panel(); say('', 0); } } // the player can still be loading, or need a second try
  if (live.wait && st.disc?.kind === 'yt') { say('Press Share once. It lets the displays, the equalizer and the disc work with YouTube.', 90000); await live.wait; } if (me !== token || !st.disc) return; route(); tone();
  const s = src(); if (!s) return say(WEB ? 'YouTube isn’t reachable. Check your internet connection.' : 'Claude blocks YouTube here. Play this CD in the Phleng CD deck app on your PC.', 9000);
  try { st.mode = 'play'; await s.go(st.i, off); if (performance.now() < st.msgT) say('', 0); } catch { if (me === token) { st.mode = 'stop'; say('Playback didn’t start. Press Play again.'); } }
}
let bag = null; // tracks shuffle has still to play
function draw() { const all = st.disc.tracks.map((_, i) => i).filter(i => i !== st.i); bag ??= all; bag = bag.filter(i => i !== st.i); if (!bag.length) { bag = null; if (st.rep !== 1) return -1; bag = all; } return bag.length ? bag[Math.random() * bag.length | 0] : st.i; }
function finish() { src()?.stop(); st.mode = 'stop'; st.i = 0; bag = null; say('End of disc', 3000); }
function ended() { if (!st.disc) return; if (st.rep === 2) return playTrack(st.i); if (st.rand) { const n = draw(); return n < 0 ? finish() : playTrack(n); } if ((st.disc.list || (src() === fileSrc && fileSrc.many)) && st.i < st.disc.tracks.length - 1) return playTrack(st.i + 1); if (st.rep === 1) return playTrack(0); finish(); }
function power() { st.power = !st.power; S.power = +st.power; if (!st.power) { token++; src()?.stop(); st.mode = 'stop'; } reflect(); }
function step(n) { if (!st.disc) return; if (st.rand && n > 0) { const r = draw(); return r < 0 ? say('Shuffle has played every track', 2500) : st.mode === 'stop' ? st.i = r : playTrack(r); } const l = st.disc.tracks.length, k = st.i + n, i = k < 0 ? 0 : k >= l ? (st.rep === 1 ? 0 : l - 1) : k; if (st.mode === 'play' || st.mode === 'pause') playTrack(i); else st.i = i; }

/* By hand: the disc is carried between its case and the tray, and the cases can be put in any order */
let hands = null;
function pickUp() { // the disc is picked up; the other end gets ready for it
  if (st.busy || !st.disc || !st.power || (st.loc !== 'case' && st.loc !== 'tray')) return false; amp(); token++; st.busy = true; bar(); sound('lift'); say(st.loc === 'case' ? 'Drop it on the tray' : 'Drop it in its case', 9000);
  hands = {from: st.loc, ready: Promise.all([tween('grip', 1, 110), lidTo(1), st.loc === 'case' && trayTo(1)])}; return true;
}
async function letGo(onTray) {
  const h = hands; if (!h) return; hands = null; const to = onTray === false ? h.from : onTray ? 'tray' : 'case';
  try { await h.ready; sound('seat'); S.fly = to === 'tray' ? 1 : 0; await tween('grip', 0, 260); st.loc = to; if (to === 'tray') { lidTo(0); say('Press the tray or Play to load the disc', 6000); } else { say('', 0); await Promise.all([trayTo(0), h.from === 'tray' && lidTo(0)]); } } finally { st.busy = false; bar(); reflect(); }
}
const slide = () => { amp(); sound('slide'); };
export const inOrder = (list, ids) => { const at = d => { const i = ids.indexOf(d.id); return i < 0 ? 1e9 : i; }; return [...list].sort((a, b) => at(a) - at(b)); }; // CDs not in the saved order, the newest, stay last
/* Where every CD stands: in the cabinet or in the box on top, gaps included. A CD without a place gets the first free one */
let placed = new Map(), blankAt = 0; const spot = d => placed.get(d.id) ?? deck.capacity - 1, SHELF = 'places-cabinet', rank = p => (p + 120) % 144; // the cabinet fills first, then the box on top
export function settle(ids, saved, cap, first) { const at = new Map(), used = new Set(); for (const id of ids) { const p = saved[id]; if (Number.isInteger(p) && p >= 0 && p < cap && !used.has(p)) { at.set(id, p); used.add(p); } } for (let k = 0, i = 0; i < ids.length; i++) { if (at.has(ids[i])) continue; while (k < cap && used.has((k + first) % cap)) k++; if (used.size >= cap - 1) break; const p = (k + first) % cap; at.set(ids[i], p); used.add(p); } return at; } // one place stays free for the blank CD
function settleIn() { placed = settle(discs.map(d => d.id), store.get(SHELF, {}), deck.capacity, 24); const used = new Set(placed.values()); blankAt = [...Array(deck.capacity).keys()].find(i => !used.has(i)); store.set(SHELF, Object.fromEntries(placed)); }
function arrange(p) { // places after a drag, or just the order from the list
  sound('case'); if (Array.isArray(p)) { const ids = p.filter(id => placed.has(id)), at = ids.map(id => placed.get(id)).sort((a, b) => rank(a) - rank(b)); p = Object.fromEntries(ids.map((id, i) => [id, at[i]])); } for (const id in p) placed.set(id, p[id]); store.set(SHELF, Object.fromEntries(placed));
  discs = [...discs].sort((a, b) => (placed.has(a.id) ? rank(placed.get(a.id)) : 1e9) - (placed.has(b.id) ? rank(placed.get(b.id)) : 1e9)); store.set('order', discs.map(d => d.id)); if (S.out && st.disc) S.slot = spot(shownCD()); if ($('dlg').open) shelf();
}

const caption = on => { const D = shownCD(); $('stage').classList.toggle('holding', on); $('held').hidden = !on; if (on && D) $('held').firstElementChild.replaceChildren(node('b', {textContent: nameOf(D)}), node('span', {textContent: [codeOf(D), singers(D) || D.artist].filter(Boolean).join('  ·  ')})); };
const handle = back => run(async () => { await lidTo(0); S.flip = 0; deck.show(back, false, true); sound('pull'); caption(true); say('', 0); await tween('near', 1, 680); }, true); // the case is picked up, front or back first

async function act(a) {
  if (a.startsWith('frame:')) { $('wallpic').dataset.i = a.slice(6); return $('wallpic').click(); }
  if (a === 'slot:blank') return takeBlank();
  if (a.startsWith('slot:')) return choose(discs.find(d => d.id === a.slice(5)));
  if (a === 'look') return st.loc === 'none' ? say('Pull a CD from the box first') : S.near ? run(setDown, true) : handle(true);
  if ((a === 'case' || a === 'lid') && S.near) return run(() => { const o = S.lid < .5; deck.show(false, o); return lidTo(o ? 1 : 0); }, true); // opened and closed in the hand
  if (a === 'case' && S.lid < .5) return handle(false);
  if (a === 'case' || a === 'lid') return run(async () => { const o = S.lid < .5; await lidTo(o ? 1 : 0); if (o && !st.view) say('Drag the disc to the player, or click it', 6000); });
  if (a === 'insert' || a === 'input') return openAdd(); if (a === 'info') return st.disc ? open($('app').classList.contains('closed')) : say('Pull a CD from the box first');
  if (a === 'play1' && st.view) { const d = st.view, i = Math.max(0, st.vi); if (d.kind === 'yt') liveSound(d.yt); return choose(d, true).then(ok => ok && playTrack(i)); }
  if (a === 'fav') return st.loc === 'in' ? love(st.disc, st.i) : say('Play a CD first, then save the songs you love'); if (a === 'play1') return playTrack(st.i); if (a === 'back') { if (st.view) return run(leave); token++; return run(putBack); }
  if (a === 'power') return power(); if (!st.power) return say('The power is off. Press Power first.');
  if (TOG.includes(a)) return toggle(a); if (a === 'eqflat') return preset('Flat');
  if (a === 'eqprev' || a === 'eqnext') { const n = Object.keys(PRESETS), i = n.indexOf(fx.preset); return preset(n[(i + (a === 'eqnext' ? 1 : -1) + n.length + (i < 0 && a !== 'eqnext' ? 1 : 0)) % n.length]); }
  if (/^t\d+$/.test(a)) { const i = a.slice(1) - 1; return !st.disc ? say('No disc') : i < st.disc.tracks.length ? playTrack(i) : say(`This disc has ${st.disc.tracks.length} tracks`, 2500); }
  const s = src(), p = s?.pos();
  switch (a) {
    case 'disc': if (st.view) return say('Another CD is playing. Press Play this instead to change them', 5000); if (st.loc === 'case') return run(async () => { await toTray(); say('Press the tray or Play to load the disc', 6000); }); if (st.loc === 'tray') { token++; return run(unload); } break;
    case 'open': if (!st.disc) return run(async () => { const o = S.tray < .5; await trayTo(o ? 1 : 0); if (o) say('Pull a CD from the box, or press Insert CD', 6000); }); if (st.loc === 'tray') return playTrack(st.i); if (st.loc === 'case') return run(() => trayTo(S.tray < .5 ? 1 : 0)); token++; return run(async () => { await eject(); st.loc = 'tray'; say('Drag the disc back to its case, or click it', 6000); });
    case 'play': if (st.mode === 'pause' && s) { st.mode = 'play'; s.play(); } else if (st.mode !== 'play') playTrack(st.i); break;
    case 'pause': if (st.mode === 'play') { st.mode = 'pause'; s.pause(); } else if (st.mode === 'pause') { st.mode = 'play'; s.play(); } break;
    case 'toggle': return act(st.mode === 'play' ? 'pause' : 'play');
    case 'stop': token++; s?.stop(); st.mode = 'stop'; st.i = 0; break; case 'next': step(1); break; case 'prev': st.mode === 'play' && p?.t > 3 ? playTrack(st.i) : step(-1); break;
    case 'time': st.rem = !st.rem; break; case 'rand': st.rand = !st.rand; bag = null; store.set('rand', st.rand); say(st.rand ? 'Shuffle on' : 'Shuffle off', 1800); break; case 'rep': st.rep = (st.rep + 1) % 3; store.set('rep', st.rep); say(['Repeat off', 'Repeat disc', 'Repeat track'][st.rep], 1800); break;
  }
}

/* ---------- displays ---------- */
const VW = '#9deaff', VC = '#5cc4e6', VD = '#7fdcff17', VL = '#4d8396', VR = '#ff3d2e';
const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011']; Object.assign(SEG, {O: '1110111', P: '1111100', E: '1101101', N: '1110110'});
function digit(g, ch, x, y, w, h) {
  const t = w * .13, m = SEG[ch] || '0000000'; g.save(); g.transform(1, 0, -.1, 1, h * .1 + x, y);
  [[0, 0, 1], [0, 0, 0], [1, 0, 0], [0, 1, 1], [0, 1, 0], [1, 1, 0], [0, 2, 1]].forEach(([cx, cy, hz], i) => { g.fillStyle = m[i] === '1' ? VW : VD; g.beginPath();
    if (hz) { const Y = cy * (h - t) / 2; g.moveTo(t * .6, Y + t / 2); g.lineTo(t * 1.1, Y); g.lineTo(w - t * 1.1, Y); g.lineTo(w - t * .6, Y + t / 2); g.lineTo(w - t * 1.1, Y + t); g.lineTo(t * 1.1, Y + t); }
    else { const X = cx * (w - t), a = cy * (h - t) / 2 + t * .7, b = a + (h - t) / 2 - t * .4; g.moveTo(X + t / 2, a); g.lineTo(X + t, a + t * .5); g.lineTo(X + t, b - t * .5); g.lineTo(X + t / 2, b); g.lineTo(X, b - t * .5); g.lineTo(X, a + t * .5); } g.fill(); }); g.restore();
}
const num = (g, s, x, y, w, h) => { for (const c of s) { if (c === ':') { g.fillStyle = VW; g.fillRect(x + 9, y + h * .28, 13, 13); g.fillRect(x + 3, y + h * .66, 13, 13); x += 36; } else { digit(g, c, x, y, w, h); x += w + 16; } } };
const font = (g, s, w = 600) => { g.font = `${w} ${s}px ${KH}`; }; // solid strokes: a dot font falls apart when the display is seen from the room
function fit(g, s, x, y, max, size, w = 500) { font(g, size, w); const m = g.measureText(s).width; if (m > max) font(g, Math.max(size * .72, size * max / m), w); if (g.measureText(s).width > max) { while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; } g.fillText(s, x, y); }
const night = (g, w, h) => { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#141b20'); b.addColorStop(.5, '#090d10'); b.addColorStop(1, '#0c1216'); g.fillStyle = b; g.fillRect(0, 0, w, h); };
const chip = (g, s, x, y, w, h, on) => { g.lineWidth = 3; if (on) { g.fillStyle = VC; g.fillRect(x, y, w, h); } else { g.strokeStyle = '#2f5361'; g.strokeRect(x + 1, y + 1, w - 2, h - 2); } g.textAlign = 'center'; g.fillStyle = on ? '#04161d' : VL; font(g, h * .58); g.fillText(s, x + w / 2, y + h * .7); g.textAlign = 'left'; };

/* measured levels: 18 spectrum bands, and left and right peaks. Only audio files can be measured. */
const bars = BANDS.map(() => 0), hold = BANDS.map(() => 0), aim = BANDS.map(() => 0), TICK = 1000 / 30, ROWS = 16;
/* Motion of the Akai EA-A7's display, measured frame by frame: a bar jumps to a louder level at once, then steps down one whole
   block at a time, slower near the bottom and in the bass. rise() moves any bar this way; `rate` is milliseconds per block. */
const bar1 = () => ({at: 0, wait: 0, cap: 0, hang: 0});
function rise(b, to, rate, step = 1) {
  if (to >= b.at) { b.at = to; b.wait = rate; } else if ((b.wait -= TICK) <= 0) { b.at = Math.max(to, b.at - step); b.wait += rate; }
  if (b.at >= b.cap) { b.cap = b.at; b.hang = 700; } else if ((b.hang -= TICK) <= 0) { b.cap = Math.max(b.at, b.cap - step); b.hang += 45; } // the red cap waits, then drops
}
const cells = BANDS.map(bar1), meter = [bar1(), bar1()];
function motion() {
  measure(); levels(); cells.forEach((b, i) => { rise(b, Math.round(aim[i] * ROWS), (92 - b.at / ROWS * 46) * (1 + Math.max(0, 5 - i) * .09)); bars[i] = b.at / ROWS; hold[i] = b.cap / ROWS; });
  meter.forEach((b, c) => rise(b, Math.round(along(pk[c]) * 44), 50, 2));
}
const pk = [-90, -90]; let FB, TB;
const sounding = () => (src() === fileSrc || (src() === yt && live.on)) && st.mode === 'play' && anS;
function measure() { // the true level of each band right now
  if (!sounding()) { aim.fill(0); return; }
  FB ??= new Float32Array(anS.frequencyBinCount); anS.getFloatFrequencyData(FB); const w = ac.sampleRate / anS.fftSize;
  BANDS.forEach((f, i) => { const a = Math.round(Math.sqrt(f * (BANDS[i - 1] || f / 2)) / w), b = Math.floor(Math.sqrt(f * (BANDS[i + 1] || f * 1.41)) / w); let m = -120; for (let k = Math.max(1, a); k <= Math.min(FB.length - 1, Math.max(a, b)); k++) m = Math.max(m, FB[k]); aim[i] = clamp((m + 66 + i * 1.1) / 50, 0, 1); });
}
function levels() { // left and right peaks since the last tick
  if (!sounding()) { pk[0] = pk[1] = -90; return; } TB ??= new Float32Array(2048);
  an.forEach((x, c) => { x.getFloatTimeDomainData(TB); let m = 0; for (const s of TB) m = Math.max(m, Math.abs(s)); pk[c] = 20 * Math.log10(m || 1e-5); });
}

/* The track chart: twenty numbers while the disc is being read, then only the ones this album has. The one playing blinks, and those already played go out. */
function chart(g, x, y, half) {
  const D = st.disc, n = D?.tracks.length || 0, lit = st.loc === 'in', known = lit && st.toc, page = known ? Math.floor(st.i / 20) * 20 : 0, on = st.mode === 'play' || st.mode === 'pause', w = 58, h = 40; g.strokeStyle = known || st.mode === 'read' || st.open ? VC : '#24434f'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 5; i++) { g.moveTo(x + i * w, y); g.lineTo(x + i * w, y + 4 * h); } for (let i = 0; i <= 4; i++) { g.moveTo(x, y + i * h); g.lineTo(x + 5 * w, y + i * h); } g.stroke();
  g.textAlign = 'center'; font(g, 36, 700); for (let c = 0; c < 20; c++) { const k = page + c, here = known && k === st.i && on, left = st.rand ? k === st.i || !bag || bag.includes(k) : k >= st.i, show = !known ? st.mode === 'read' || st.open : k < n && (here ? half || st.mode === 'pause' : left); if (here && show) { g.fillStyle = VC; g.fillRect(x + c % 5 * w + 3, y + (c / 5 | 0) * h + 3, w - 6, h - 6); } g.fillStyle = here && show ? '#04161d' : show ? VW : VD; if (show || !known) g.fillText(k + 1, x + (c % 5 + .5) * w, y + (c / 5 | 0) * h + 33); } g.textAlign = 'left';
}

/* CD player: level meter, modes, time and title */
const SCALE = [[-60, 0], [-40, .08], [-30, .19], [-20, .31], [-10, .47], [-5, .59], [0, .71], [2, .79], [4, .87], [6, .95], [7, 1]]; // 0 on the scale is -6 dBFS, so +6 is full scale
const along = d => { d = clamp(d + 6, -60, 7); let i = 0; while (i < SCALE.length - 2 && SCALE[i + 1][0] < d) i++; const [a, p] = SCALE[i], [b, q] = SCALE[i + 1]; return p + (q - p) * (d - a) / (b - a); };
function drawVfd() {
  const {g, t} = deck.vfd; night(g, 1488, 552); t.needsUpdate = true; if (!st.power) return; const D = st.disc, lit = st.loc === 'in', s = src(), p = st.mode === 'play' || st.mode === 'pause' ? s?.pos() : null, n = D?.tracks.length || 0;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const X = 120, L = 1320;
  ['L', 'R'].forEach((c, i) => { const y = i ? 156 : 34; g.fillStyle = VW; font(g, 48, 700); g.fillText(c, 44, y + 32); const v = meter[i].at, h = meter[i].cap - 1; for (let k = 0; k < 44; k++) { const o = k < v || k === h; g.fillStyle = o ? (k > 31 ? VR : VW) : VD; g.fillRect(X + k * L / 44, y + 4, L / 44 - 7, 20); } });
  g.textAlign = 'center'; font(g, 48, 700); g.fillStyle = VW; g.fillText('dB', 62, 124); for (const [d, q] of SCALE.slice(1, -1)) { g.fillStyle = d >= 0 ? VR : VW; g.fillText(Math.abs(d), X + q * L, 124); }
  chip(g, st.rep === 2 ? 'LOOP 1' : 'LOOP', 40, 236, 150, 62, st.rep > 0); chip(g, 'RAND', 206, 236, 150, 62, st.rand); chip(g, 'DIRECT', 40, 312, 150, 62, fx.direct); chip(g, 'MUTE', 206, 312, 150, 62, fx.mute);
  g.fillStyle = st.mode === 'play' ? VW : VD; g.beginPath(); g.moveTo(396, 270); g.lineTo(454, 306); g.lineTo(396, 342); g.fill(); if (st.mode === 'pause') { g.fillStyle = VW; g.fillRect(396, 270, 20, 72); g.fillRect(432, 270, 20, 72); }
  const half = performance.now() % 1000 > 550, blink = st.mode === 'pause' && half, known = lit && st.toc; font(g, 38, 700); g.fillStyle = VL; g.fillText('TRACK', 496, 256); num(g, lit ? String(st.i + 1).padStart(2, '0') : '  ', 498, 272, 56, 104); g.fillStyle = VL; font(g, 44, 700); g.fillText(known ? `/${n}` : '', 646, 376);
  g.textAlign = 'right'; font(g, 38, 700); g.fillText(st.open ? '' : st.rem ? 'REMAINING' : 'TIME', 1112, 256); g.textAlign = 'left'; num(g, st.open ? 'OPEN' : known && !blink ? mmss(p ? (st.rem ? p.d - p.t : p.t) : 0).padStart(5, '0') : '  :  ', st.open ? 776 : 748, 272, 66, 104);
  chart(g, 1156, 222, half);
  g.textAlign = 'left'; g.fillStyle = '#7fdcff30'; g.fillRect(40, 396, 1408, 2); const T = D?.tracks[st.i], msg = performance.now() < st.msgT && st.msg;
  g.fillStyle = VW; fit(g, msg || (st.mode === 'read' && !st.toc ? 'Reading the disc' : lit ? T.title : D ? nameOf(D) : 'No disc'), 44, 462, 1400, 66, 700); const q = msg ? '' : s === yt && lit ? (live.on ? 'YouTube, live' : 'YouTube') : D?.kind === 'file' ? T?.q || D.q || '' : ''; font(g, 40); g.textAlign = 'right'; g.fillStyle = VL; g.fillText(q, 1444, 528); const w = g.measureText(q).width; g.textAlign = 'left'; g.fillStyle = VC;
  fit(g, D ? [...new Set([lit && T.artist || singers(D) || D.artist, nameOf(D)])].filter(Boolean).join('  ·  ') : msg ? '' : 'Insert a CD', 44, 528, 1360 - w, 46);
}

/* equalizer: slider handles and spectrum side by side, as in a software player */
const EQX = 104, EQW = 63, EQT = 96, EQH = 408; // columns start, column width, top and height of the ±15 dB field
function drawSpec(fresh = true) {
  const {g, t} = deck.spec; if (fresh) { night(g, 1400, 660); t.needsUpdate = true; } if (fresh && st.power) {
    const s = src(), p = st.mode === 'play' || st.mode === 'pause' ? s?.pos() : null, on = fx.eqon && !fx.direct, Y = v => EQT + EQH / 2 - v / RANGE * EQH / 2;
    g.textBaseline = 'alphabetic'; const name = fx.preset in PRESETS ? fx.preset : 'Custom';
    if (performance.now() < st.eqT) { g.fillStyle = VC; g.fillRect(28, 8, 1344, 56); g.fillStyle = '#04161d'; g.textAlign = 'center'; fit(g, st.eqMsg, 700, 54, 1280, 52, 700); } // lit only while something is being changed
    g.fillStyle = '#7fdcff55'; for (let x = 28; x < 1372; x += 9) { g.fillRect(x, 70, 3, 3); g.fillRect(x, 556, 3, 3); }
    font(g, 40, 700); for (const v of [15, 12, 9, 6, 3, 0, -3, -6, -9, -12, -15]) { g.fillStyle = VL; g.textAlign = 'right'; if (v % 6 === 0) g.fillText(v > 0 ? '+' + v : v, 88, Y(v) + 14); g.fillStyle = v ? '#7fdcff14' : '#7fdcff40'; g.fillRect(94, Y(v) - 1, 1274, 2); }
    const N = ROWS * 2, seg = EQH / N, handle = (x, v, live) => { g.fillStyle = '#7fdcff1c'; g.fillRect(x + 11, EQT, 4, EQH); const y = clamp(Y(v), EQT + 12, EQT + EQH - 12); g.fillStyle = live ? VW : VL; g.fillRect(x, y - 14, 26, 28); g.fillStyle = '#0a2430'; g.fillRect(x + 4, y - 2, 18, 4); };
    BANDS.forEach((f, i) => { const x = EQX + i * EQW; handle(x, fx.eq[i], on); for (let k = 0; k < N; k++) { const q = (k + .5) / N; g.fillStyle = q < bars[i] ? VC : VD; g.fillRect(x + 31, EQT + EQH - (k + 1) * seg + 2, 24, seg - 4); } if (hold[i] > .03) { g.fillStyle = VR; g.fillRect(x + 31, EQT + EQH - hold[i] * EQH - 3, 24, 6); } if (i % 2 === 0) { g.textAlign = 'center'; font(g, 40, 700); g.fillStyle = VC; g.fillText(hz(f), x + 28, 545); } }); // every second band has its name, large enough to read
    handle(1290, fx.pre * 12, !fx.direct); g.textAlign = 'center'; g.fillStyle = VC; font(g, 40, 700); g.fillText('PRE', 1318, 545);
    const base = 630; chip(g, on ? 'ON' : 'OFF', 30, 580, 124, 66, on); g.fillStyle = VC; font(g, 44, 700); g.fillText(fx.direct ? 'DIRECT' : 'EQ', 176, base);
    g.fillText('L', 384, base); g.fillText('R', 712, base); g.fillStyle = '#7fdcff24'; g.fillRect(418, 608, 280, 12); g.fillStyle = VW; g.fillRect(418 + (fx.bal + 1) / 2 * 250, 598, 30, 32);
    const gr = p && (s === fileSrc || live.on) ? N2() : 0; g.fillStyle = VL; g.fillText(`GR ${Math.abs(gr) < .05 ? '0.0' : gr.toFixed(1)}`, 780, base); chip(g, name, 986, 580, 386, 66, on && name !== 'Flat');
  }
  if (!$('app').classList.contains('closed')) { $('eqview').getContext('2d').drawImage(g.canvas, 0, 0); $('vfdview').getContext('2d').drawImage(deck.vfd.g.canvas, 0, 0); }
}
const N2 = () => N.comp.reduction + N.lim.reduction; // gain reduction, in dB
{ // the copy in the panel can be dragged: each column is a slider. It stays locked until clicked, so scrolling past never changes the sound
  const c = $('eqview'); let k = null, armed = false, since = 0; const arm = v => { armed = v; since = performance.now(); c.parentElement.classList.toggle('armed', v); $('eqhint').textContent = v ? 'Unlocked: drag or scroll a band. Move the mouse away to lock it.' : 'Locked: press the display to adjust it.'; }; arm(false);
  addEventListener('pointerdown', e => { if (armed && e.target !== c) arm(false); }); addEventListener('keydown', e => { if (armed && e.key === 'Escape') arm(false); }); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !k) arm(false); }); const at = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1400, y = (e.clientY - r.top) / r.height * 660; return {x, y, v: (EQT + EQH / 2 - y) / (EQH / 2) * RANGE}; }, set = p => put(k, k === 'pre' ? p.v / 12 : p.v), col = x => { const i = Math.floor((x - EQX) / EQW); return x > 1260 ? 'pre' : i >= 0 && i < BANDS.length ? 'eq' + i : null; };
  c.onclick = () => { if (!armed && !moved) arm(true); }; let moved = false;
  c.onpointerdown = e => { moved = armed; if (!armed || performance.now() - since < 400) return; const p = at(e); if (p.y < 80 || p.y > EQT + EQH + 20) return; k = col(p.x); if (k) { c.setPointerCapture(e.pointerId); set(p); } }; c.onpointermove = e => { if (k) set(at(e)); }; c.onpointerup = c.onpointercancel = e => { k = null; const r = c.getBoundingClientRect(); if (e.pointerType === 'mouse' && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) arm(false); };
  c.ondblclick = e => { const p = at(e), q = armed && performance.now() - since > 900 && p.y > 80 && p.y < EQT + EQH + 20 && col(p.x); if (q) knob(q, null); }; c.addEventListener('wheel', e => { const q = armed && col(at(e).x); if (q) { e.preventDefault(); knob(q, -Math.sign(e.deltaY), true); } }, {passive: false});
}

/* ---------- printed covers ---------- */
function wrap(g, s, x, y, max, lh, rows = 5) { let l = ''; for (const w of s.split(/(?<=\s)/)) { if (l && g.measureText(l + w).width > max) { if (!--rows) { g.fillText(l.trim() + '…', x, y); return y + lh; } g.fillText(l, x, y); y += lh; l = ''; } l += w; } fitLine(g, l, x, y, max); return y + lh; }
function fitLine(g, l, x, y, max) { while (l.length > 1 && g.measureText(l).width > max) l = l.slice(0, -1); g.fillText(l, x, y); }
/* Some channels show an album's front and back side by side in the video picture. This finds the two cards by their straight
   edges and returns them as [x, y, w, h] in picture pixels, or null when the picture isn't laid out that way. */
function findCards(im, sure) { // sure: only an unmistakable pair will do
  const W = 640, H = 360, g = canvas(W, H, true); g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, at = (x, y) => (y * W + x) * 4, far = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) > 54;
  const V = new Uint16Array((H + 1) * W), U = new Uint16Array(H * (W + 1)); // running counts of vertical and horizontal edge pixels
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { V[(y + 1) * W + x] = V[y * W + x] + (x > 1 && x < W - 1 && far(at(x - 2, y), at(x + 1, y))); U[y * (W + 1) + x + 1] = U[y * (W + 1) + x] + (y > 1 && y < H - 1 && far(at(x, y - 2), at(x, y + 1))); }
  const v = (x, t, b) => (V[b * W + x] - V[t * W + x]) / (b - t), u = (y, l, r) => (U[y * (W + 1) + r] - U[y * (W + 1) + l]) / (r - l);
  const lines = (f, n, len, most) => { const o = []; for (let p = 2; p < n - 1; p++) { let run = 0; for (let k = 0; k + 60 <= len; k += 10) { const e = k + 60, q = f(p, k, e); if (q > .6 && q >= f(p - 1, k, e) && q >= f(p + 1, k, e)) run += q - Math.min(p > 7 ? f(p - 6, k, e) : 0, p < n - 7 ? f(p + 6, k, e) : 0); } if (run > 1.2) o.push([run, p]); } return o.sort((a, b) => b[0] - a[0]).slice(0, most).map(x => x[1]).sort((a, b) => a - b); }, rows = lines(u, H, W, 70), posts = lines(v, W, H, 90); // the longest clean edges; a busy photo has many short ones
  /* every upright card of any size, anywhere. A front is square (120 x 119 mm), a back a little wider (138 x 118, up to 151 with its side strips) */
  const find = (low, sum, small, most) => { const all = [], top = []; for (const t of rows) for (const b of rows) { const h = b - t; if (h < small) continue; const cols = []; for (const x of posts) { const q = v(x, t, b); if (q > low) cols.push([x, q]); }
    if (low < .3) { for (const [x, q] of [...cols]) if (q > .8) for (const y of [x + h, x - Math.round(h * 1.17)]) if (y > 1 && y < W - 1) cols.push([y, .3]); cols.sort((a, b) => a[0] - b[0]); } // a side that can't be seen, white on white, is where the card's shape puts it
    for (const [l, a] of cols) for (const [r, c] of cols) { const k = (r - l) / h; if (k < .94) continue; if (k > 1.3) break; const e = u(t, l, r), f = u(b, l, r), s = a + c + e + f; if (Math.min(e, f) > low && s > sum) all.push({l, t, r, b, k, h, s}); } }
    all.sort((a, b) => b.s - a.s); for (const c of all) { if (top.length === most) break; if (!top.some(o => Math.abs(o.l - c.l) + Math.abs(o.t - c.t) + Math.abs(o.r - c.r) + Math.abs(o.b - c.b) < (low < .3 ? 16 : 7))) top.push(c); } return top; };
  const pair = (top, easy) => { let best = null; top.forEach((a, i) => { for (let j = i + 1; j < top.length; j++) { const b = top[j]; if (Math.max(a.h, b.h) < 150 || !(b.l > a.r - 5 || b.r < a.l + 5 || b.t > a.b - 5 || b.b < a.t + 5)) continue; const level = Math.abs(a.t - b.t) + Math.abs(a.b - b.b) < 5; if (level ? !easy && Math.min(a.s, b.s) < 3.2 : easy || Math.max(a.k, b.k) < 1.07 || Math.min(a.k, b.k) > 1.14 || Math.min(a.s, b.s) < 3.4) continue; const s = a.s + b.s + (a.h + b.h) / (easy ? 300 : 720) + (level ? .5 : 0) - Math.min(Math.abs(a.k - 1) + Math.abs(b.k - 1.17), Math.abs(b.k - 1) + Math.abs(a.k - 1.17)); if (!(best?.s > s)) best = {a, b, s, level}; } }); return best; };
  const k = im.width / W, n = 1.5, cut = c => [(c.l + n) * k, (c.t + n) * k, (c.r - c.l - 2 * n) * k, (c.h - 2 * n) * k];
  const strict = find(.4, 2.9, 120, 60); let best = pair(strict);
  const flat = !sure && !(best?.s > 8.5) && strict.find(c => c.k > 1.08 && c.l > 360 && c.b < 270 && c.s > 3.3); if (flat) return {front: [62 * k, 88 * k, 265 * k, 262 * k], back: cut(flat)}; // a photo of the case lying down, with the flat back above it
  if (!sure && !(best?.s > 8.1)) best = pair(find(.25, 2.3, 200, 200), true) || best; // edges that hardly show: only as two cards standing level
  if (best && best.s > (sure ? 8.6 : best.level ? 8.2 : 8)) { // the front is the clearly larger card, else the left one, unless the left has far more small print
    let [a, b] = best.a.l < best.b.l ? [best.a, best.b] : [best.b, best.a], swap = b.h > a.h * 1.15; if (!swap && a.h < b.h * 1.15) { const q = canvas(1280, 720, true); q.drawImage(im, 0, 0, 1280, 720); const p = q.getImageData(0, 0, 1280, 720).data, lum = o => p[o] * .3 + p[o + 1] * .59 + p[o + 2] * .11, text = c => { let m = 0, all = 0; for (let y = c.t * 2 + 3; y < c.b * 2 - 18; y += 16) for (let x = c.l * 2 + 3; x < c.r * 2 - 19; x += 16) { let e = 0; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const o = ((y + i) * 1280 + x + j) * 4; e += Math.abs(lum(o) - lum(o + 4)) > 40; } all++; m += e > 50; } return m / all; }; swap = text(a) - text(b) > .135; }
    return swap ? {front: cut(b), back: cut(a)} : {front: cut(a), back: cut(b)};
  }
  return null;
}
/* One cover standing in a picture of any shape: between bars, on a plain or blurred background, or beside a song list. Gives its place [x, y, w, h] and
   whether it is a cover (square: true); else the picture itself without its black bars. */
function findFront(im) {
  const W = 640, H = Math.round(640 * im.height / im.width), g = canvas(W, H, true); g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, at = (x, y) => (y * W + x) * 4, k = im.width / W, out = (l, t, r, b, square) => ({square, box: [l * k, t * k, (r - l) * k, (b - t) * k]});
  const flat = (n, p, dark) => { let lo = [255, 255, 255], hi = [0, 0, 0]; for (let i = 2; i < n - 2; i += 2) { const o = p(i); for (let m = 0; m < 3; m++) { lo[m] = Math.min(lo[m], d[o + m]); hi[m] = Math.max(hi[m], d[o + m]); } } return hi.every((h, m) => h - lo[m] < 20 && (!dark || h < 34)); };
  const trim = dark => { let l = 0, r = W, t = 0, b = H; while (l < W * .4 && flat(H, i => at(l, i), dark)) l++; while (r > W * .6 && flat(H, i => at(r - 1, i), dark)) r--; while (t < H * .4 && flat(W, i => at(i, t), dark)) t++; while (b > H * .6 && flat(W, i => at(i, b - 1), dark)) b--; return [l, t, r, b]; };
  for (const dark of [true, false]) { const [l, t, r, b] = trim(dark), q = (r - l) / (b - t); if (q > .9 && q < 1.12 && b - t > H * .5) return out(l + (l > 0), t + (t > 0), r - (r < W), b - (b < H), true); }
  const far = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) > 42, V = new Uint16Array((H + 1) * W), U = new Uint16Array(H * (W + 1)); // running counts of edge pixels, as in findCards
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { V[(y + 1) * W + x] = V[y * W + x] + (x > 1 && x < W - 1 && far(at(x - 2, y), at(x + 1, y))); U[y * (W + 1) + x + 1] = U[y * (W + 1) + x] + (y > 1 && y < H - 1 && far(at(x, y - 2), at(x, y + 1))); }
  const v = (x, t, b) => x < 1 || x > W - 1 ? .7 : (V[b * W + x] - V[t * W + x]) / (b - t), u = (y, l, r) => y < 1 || y > H - 1 ? .7 : (U[y * (W + 1) + r] - U[y * (W + 1) + l]) / (r - l); let best = null; // the picture's own rim counts for something, but proves little
  const lines = (f, n, len) => { const q = [0, 0]; for (let p = 2; p < n - 1; p++) { let m = 0; for (let i = 0; i + 90 <= len; i += 30) m = Math.max(m, f(p, i, i + 90)); q[p] = m; } const o = [0, n]; for (let p = 2; p < n - 1; p++) if (q[p] > .6 && q[p] >= (q[p - 1] || 0) && q[p] > (q[p + 1] || 0)) o.push([p, q[p]]); return [0, n, ...o.slice(2).sort((a, b) => b[1] - a[1]).slice(0, 60).map(x => x[0])]; }, posts = lines(v, W, H), rows = lines(u, H, W); // the clearest straight edges
  for (const l of posts) for (const r of posts) { const w = r - l; if (w < H * .55 || w > H * 1.07) continue; for (const t of rows) if (H - t > w * .9) for (const b of rows) { const h = b - t; if (h < H * .55 || w / h < .94 || w / h > 1.07 || v(l, t, b) < .5 || v(r, t, b) < .5) continue; const e = [v(l, t, b), v(r, t, b), u(t, l, r), u(b, l, r)], rim = [l < 6, r > W - 6, t < 6, b > H - 6], real = e.filter((_, i) => !rim[i]);
    if (!real.length || real.reduce((a, x) => a + x, 0) / real.length < [1, .985, .88, .9, .86][real.length]) continue; /* one side may hardly show, white on white; the fewer it has of its own, the clearer they have to be */ const s = e[0] + e[1] + e[2] + e[3] + h / H * .5 - Math.abs(w / h - 1) * 2; if (s > 2.75 && !(best?.s > s)) best = {s, l, t, r, b}; } }
  if (best) return out(best.l + 1.5 * (best.l > 0), best.t + 1.5 * (best.t > 0), best.r - 1.5 * (best.r < W), best.b - 1.5 * (best.b < H), true);
  const [l, t, r, b] = trim(true); return r - l > W * .3 && b - t > H * .3 ? out(l, t, r, b, false) : out(0, 0, W, H, false);
}
/* A front from a picture of any shape. A cover is used as it is; a wide photo stays whole, under the album's name in its own colours */
function layFront(g, im, d, {box: [x, y, w, h]}) {
  const q = w / h; g.imageSmoothingQuality = 'high'; if (q > .94 && q < 1.075) { g.drawImage(im, x, y, w, h, 0, 0, 760, 750); return; } // as good as square: nothing is cut off
  if (q < 1.3) { const k = Math.min(760 / w, 750 / h), z = Math.max(760 / w, 750 / h) * 1.1; g.save(); g.filter = 'blur(26px) brightness(.8)'; g.drawImage(im, x, y, w, h, 380 - w * z / 2, 375 - h * z / 2, w * z, h * z); g.restore(); g.drawImage(im, x, y, w, h, 380 - w * k / 2, 375 - h * k / 2, w * k, h * k); return; }
  const ph = Math.round(760 / q), top = 750 - ph, pic = canvas(760, ph, true); pic.imageSmoothingQuality = 'high'; pic.drawImage(im, x, y, w, h, 0, 0, 760, ph); const T = tones(pic.canvas), L = LOOKS[lookOf(d, pic.canvas)], name = nameOf(d), who = singers(d), kh = KHM.test(name), M = 44, room = top - 2 * 38 - (who ? 50 : 0);
  g.fillStyle = rgb(T.base); g.fillRect(0, 0, 760, 750); grain(g, 0, 0, 760, top, .05); g.drawImage(pic.canvas, 0, top); g.fillStyle = rgb(T.ink); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const font2 = z => kh ? moul(g, z * .8) : set(g, z, L.head, 700);
  let z = 132, rows = []; for (; z > 26; z -= 4) { font2(z); rows = []; let l = ''; for (const t of name.split(/(?<=\s)/)) { if (l && g.measureText((l + t).trim()).width > 760 - 2 * M) { rows.push(l.trim()); l = ''; } l += t; } rows.push(l.trim()); if (rows.length * z * 1.04 <= room && rows.every(t => g.measureText(t).width <= 760 - 2 * M)) break; }
  let base = 38; if (who) { set(g, 34, L.head, 500); g.globalAlpha = .82; fitLine(g, who, M, base + 28, 760 - 2 * M); g.globalAlpha = 1; base += 50; } font2(z); const off = (room - rows.length * z * 1.04) / 2; rows.forEach((t, i) => fitLine(g, t, M, base + off + z * (.84 + i * 1.04), 760 - 2 * M));
}
const ytPic = async id => { for (const n of ['maxresdefault', 'hqdefault']) { try { const i = await img(`https://i.ytimg.com/vi/${id}/${n}.jpg`); if (i.width > 200) return i; } catch { /* try the smaller one */ } } throw 0; };
const pairs2 = d => /mak\s*sophal/i.test(String(d.channel || d.artist || '').normalize('NFKC')); // the channel whose pictures nearly always hold front and back; elsewhere the pair has to be unmistakable
/* The real covers, wherever the video shows them: in its picture, or in the three still frames YouTube keeps from inside the video */
const LOOKED = 3; // raised when the search gets better, so CDs saved earlier are looked at once more
/* Is this saved cover a piece of the video's picture? Then the deck cut it, and may cut it again. */
async function wasCut(im, url) {
  const saved = await img(url), px = (i, w, h, cut = [0, 0, i.width, i.height]) => { const g = canvas(w, h, true); g.imageSmoothingQuality = 'high'; g.drawImage(i, ...cut, 0, 0, w, h); const p = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h * 3); for (let k = 0; k < w * h; k++) for (let m = 0; m < 3; m++) o[k * 3 + m] = p[k * 4 + m]; return o; }, A = px(im, 160, 90), B = px(saved, 12, 12); let best = 1e9;
  let at = [0, 0, 28, 28]; const test = (x, y, w, h) => { if (x < 0 || y < 0 || x + w > 160 || y + h > 90) return; let e = 0; for (let q = 0; q < 144 && e < best; q++) { const n = q * 41 % 144, o = ((y + ((n / 12 | 0) + .5) / 12 * h | 0) * 160 + (x + (n % 12 + .5) / 12 * w | 0)) * 3; e += Math.abs(A[o] - B[n * 3]) + Math.abs(A[o + 1] - B[n * 3 + 1]) + Math.abs(A[o + 2] - B[n * 3 + 2]); } if (e < best) { best = e; at = [x, y, w, h]; } };
  for (let h = 30; h <= 90; h += 3) for (const k of [1, 1.1, 1.2]) for (let y = 0; y + h <= 90; y += 2) for (let x = 0; x + h * k <= 160; x += 2) test(x, y, h * k, h);
  for (let r = 0; r < 3; r++) { const [x, y, w, h] = at; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (let c = -3; c < 4; c++) for (let e = -2; e < 3; e++) test(x + a, y + b, w + c, h + e); }
  const z = im.width / 160, b = px(saved, 24, 24), gap = c => px(im, 24, 24, c.map(v => v * z)).reduce((e, v, i) => e + Math.abs(v - b[i]), 0) / b.length; best = gap(at); // then slid into its exact place
  for (const step of [1.5, .7, .3, .12]) for (let go = 0; go < 6; go++) { const from = best; for (const m of [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [-1, 0, 1, 0], [0, -1, 0, 1]]) for (const n of [step, -step]) { const c = at.map((v, i) => v + m[i] * n), e = gap(c); if (e < best) { best = e; at = c; } } if (best === from) break; }
  return best;
}
async function realCovers(d) {
  const mine = pairs2(d), out = (im, r, w, h) => { const g = canvas(w, h); g.imageSmoothingQuality = 'high'; g.drawImage(im, ...r, 0, 0, w, h); return g.canvas.toDataURL('image/jpeg', .92); }; let seen = 0;
  for (const n of ['maxresdefault', 'maxres1', 'maxres2', 'maxres3']) { let im; try { im = await img(`https://i.ytimg.com/vi/${d.yt}/${n}.jpg`); } catch { continue; } if (im.width < 1000) continue; seen++; const c = findCards(im, !mine); if (c) return {im, cover: out(im, c.front, 760, 750), backPic: out(im, c.back, 880, 764)}; }
  return seen ? null : undefined; // undefined: nothing could be loaded, so ask again another time
}
/* The disc's own print: your photo or the one read from the video, else the front cover */
/* A mixtape looks burned at home: a paper card with photos stuck on it, and a silver disc, both written on with a marker */
const HAND = '"Permanent Marker","Fasthand"', pen = d => ['#1d3f9a', '#1c1c22', '#b3202b'][[...d.title].reduce((a, c) => a + c.codePointAt(0), 0) % 3];
function byHand(g, t, x, y, max, z, rows) { // centred, on as many lines as it needs, smaller if it must
  let l; for (; z > 24; z -= 4) { set(g, z, HAND); l = ['']; for (const w of t.split(/(?<=\s)/)) { if (l.at(-1) && g.measureText((l.at(-1) + w).trim()).width > max) l.push(''); l[l.length - 1] += w; } if (l.length <= rows && l.every(q => g.measureText(q.trim()).width <= max)) break; } l.slice(0, rows).forEach((q, i) => fitLine(g, q.trim(), x, y + (i - (Math.min(rows, l.length) - 1) / 2) * z * 1.12 + z * .36, max));
}
async function mixFront(g, d) {
  g.fillStyle = '#f1e9d6'; g.fillRect(0, 0, 760, 750); grain(g, 0, 0, 760, 750, .06); fibres(g, 0, 0, 760, 750, 'rgba(120,96,60,.16)', 180); const all = (await Promise.all(d.tracks.slice(0, 6).map(t => ytPic(t.v).catch(() => null)))).filter(Boolean), looks = [], pics = all.filter(im => { const q = canvas(8, 8, true); q.drawImage(im, 0, 0, 8, 8); const p = q.getImageData(0, 0, 8, 8).data; if (looks.some(o => o.reduce((a, v, i) => a + Math.abs(v - p[i]), 0) / 256 < 6)) return false; return looks.push([...p]); }).slice(0, 3), n = pics.length, at = [[], [[380, 428, 520, -2]], [[262, 372, 380, -4], [488, 500, 380, 3]], [[236, 346, 330, -5], [530, 398, 330, 4], [300, 546, 330, 2]]][n];
  pics.forEach((im, i) => { const [x, y, w, h] = findCards(im, true)?.front || findFront(im).box, [cx, cy, W, turn] = at[i], q = Math.min(1.78, Math.max(1, w / h)), pw = q < 1.2 ? W * .66 : W, ph = pw / q, k = Math.max(pw / w, ph / h), sw = pw / k, sh = ph / k; g.save(); g.translate(cx, cy); g.rotate(turn * Math.PI / 180); g.shadowColor = 'rgba(40,25,10,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = '#fdfcf8'; g.fillRect(-pw / 2 - 11, -ph / 2 - 11, pw + 22, ph + 22); g.shadowColor = 'transparent'; g.imageSmoothingQuality = 'high'; g.drawImage(im, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh, -pw / 2, -ph / 2, pw, ph);
    g.fillStyle = 'rgba(232,214,160,.78)'; g.rotate(-.05); g.fillRect(-46, -ph / 2 - 28, 92, 30); g.restore(); }); // a strip of tape
  g.fillStyle = pen(d); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; byHand(g, d.title, 380, 112, 680, 92, 2); byHand(g, singers(d) || `${d.tracks.length} songs`, 380, 706, 690, 34, 1);
}
async function print(d, front) {
  const g = canvas(640, 640); g.imageSmoothingQuality = 'high';
  if (d.mix && !d.discPic) { g.fillStyle = '#c9d0d3'; g.fillRect(0, 0, 640, 640); const s = g.createConicGradient(.4, 320, 320); ['#eef1f2', '#c3cacd', '#dfe4e6', '#d3dfe8', '#dcd6e6', '#e8e1d6', '#eef1f2', '#b9c1c5', '#dfe4e6', '#d6e4da', '#d8d6e6', '#c3cacd', '#eef1f2'].forEach((c, i) => s.addColorStop(i / 12, c)); g.fillStyle = s; g.fillRect(0, 0, 640, 640); for (const [r, c, w] of [[112, '#a7b1b5', 3], [92, '#eef2f3', 4], [70, '#98a3a7', 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(320, 320, r, 0, 7); g.stroke(); }
    g.fillStyle = '#6b767a'; g.textAlign = 'center'; set(g, 20, '"Archivo Narrow"', 600); g.fillText('CD-R   700 MB   80 MIN', 320, 598); g.fillStyle = pen(d); byHand(g, d.title, 320, 128, 430, 66, 2); byHand(g, `${d.tracks.length} ${d.tracks.length === 1 ? 'song' : 'songs'}`, 320, 500, 330, 42, 1); return g; }
  try { const i = d.discPic ? await img(d.discPic) : d.id === 'rhm257' && !d.cover && window.COVERS?.disc ? await img(COVERS.disc) : null; if (i) { g.drawImage(i, -5, -5, 650, 650); return g; } } catch { /* use the cover */ }
  if (!front) return null; g.drawImage(front, 0, 0, 640, 640); g.fillStyle = '#cfd4d6'; g.beginPath(); g.arc(320, 320, 112, 0, 7); g.fill(); g.lineWidth = 4; for (const [r, c] of [[110, '#8d979b'], [92, '#f3f5f5'], [70, '#9aa4a8']]) { g.strokeStyle = c; g.beginPath(); g.arc(320, 320, r, 0, 7); g.stroke(); } return g;
}
function palette(c) {
  const g = canvas(60, 60, true); g.drawImage(c, 0, 0, 60, 60); const p = g.getImageData(0, 0, 60, 60).data, n = {}; for (let i = 0; i < p.length; i += 4) { const k = [p[i] >> 5, p[i + 1] >> 5, p[i + 2] >> 5].join(), e = n[k] ??= [0, 0, 0, 0]; e[0]++; for (let m = 0; m < 3; m++) e[m + 1] += p[i + m]; }
  const l = Object.values(n).map(([k, ...v]) => { const q = v.map(x => x / k), hi = Math.max(...q), lo = Math.min(...q); return {q, w: k * (.35 + 1.6 * (hi - lo) / (hi + 30)), sat: (hi - lo) / (hi + 1), lum: q[0] * .3 + q[1] * .59 + q[2] * .11}; }).sort((a, b) => b.w - a.w), out = [];
  for (const x of l) if (out.every(y => Math.hypot(...x.q.map((v, i) => v - y.q[i])) > 75)) { out.push(x); if (out.length === 4) break; } while (out.length < 4) out.push(out[out.length - 1]); return out;
}
const rgb = (q, a = 1) => `rgba(${q.map(v => v | 0).join()},${a})`, blend = (q, r, t) => q.map((v, i) => v + (r[i] - v) * t), lumOf = q => q[0] * .3 + q[1] * .59 + q[2] * .11, BLK = [12, 10, 14], WHT = [255, 255, 255];
const deep = (q, to) => { let c = q; for (let i = 0; i < 12 && lumOf(c) > to; i++) c = blend(c, BLK, .14); return c; }, pale = (q, to) => { let c = q; for (let i = 0; i < 14 && lumOf(c) < to; i++) c = blend(c, WHT, .2); return c; };
const KHM = /[\u1780-\u17ff]/, volOf = d => ([d.label, d.title].join(' ').match(/(?:\bvol(?:ume)?\b\.?|វ៉ុល(?:លេខ)?)\s*(\d{1,4})/i) || [])[1] || '';
const moul = (g, z) => { g.font = `${z}px "Moul","Archivo Narrow",${KH}`; };
function headline(g, t, x, y, max, z, fill, edge, rim) { // the outlined lettering of the printed covers
  moul(g, z); const m = g.measureText(t).width; if (m > max) moul(g, z = Math.max(z * .5, z * max / m)); while (t.length > 2 && g.measureText(t).width > max) t = t.slice(0, -2).trim() + '…'; g.lineJoin = 'round';
  if (rim) { g.lineWidth = z * .34; g.strokeStyle = rim; g.strokeText(t, x, y); } g.lineWidth = z * .19; g.strokeStyle = edge; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y); return z;
}
const songs = d => d.tracks.map((t, i) => { const next = d.tracks[i + 1], n = t.d || (d.kind === 'yt' && t.s != null ? (next ? next.s : d.len || 0) - t.s : 0); return {t: t.title.replace(/^\s*[\d០-៩]{1,3}\s*[.)\-–]\s*(?=\S)/, ''), a: t.artist || '', d: n > 0 ? mmss(n) : ''}; });
const known = d => { const L = d.len || d.tracks.reduce((a, t) => a + (t.d || 0), 0); return [['Composer', 'និពន្ធ', d.composer], ['Arranger', 'សម្រួលតន្ត្រី', d.arranger], ['Label', 'ផលិតកម្ម', d.label], ['Genre', 'ប្រភេទ', d.genre], ['Channel', 'ឆានែល', d.channel], [d.kind === 'yt' ? 'Uploaded' : 'Date', 'កាលបរិច្ឆេទ', d.date && fmtDate(d.date)], ['Length', 'រយៈពេល', L ? mmss(L) : ''], ['Quality', 'គុណភាព', d.kind === 'yt' ? '' : d.q || d.tracks[0]?.q]].filter(f => f[2]); };
/* where the people are on the front: the window with the most skin tones, so the back can use another cut of the same photo */
function faces(front, ww, wh) {
  const N = 64, g = canvas(N, N, true); g.drawImage(front, 0, 0, N, N); const p = g.getImageData(0, 0, N, N).data, S = new Float32Array((N + 1) * (N + 1));
  for (let y = 0; y < N; y++) for (let x = 0, r = 0; x < N; x++) { const o = (y * N + x) * 4, [R, G, B] = [p[o], p[o + 1], p[o + 2]]; r += R > 95 && G > 45 && B > 25 && R > G && G > B * .92 && R - G > 14 && R - B > 24 && R - B < 135 ? 1 : 0; S[(y + 1) * (N + 1) + x + 1] = S[y * (N + 1) + x + 1] + r; }
  const w = Math.round(ww * N), h = Math.round(wh * N); let best = [-1, 0, 0]; for (let y = 0; y <= N - h; y++) for (let x = 0; x <= N - w; x++) { const q = S[(y + h) * (N + 1) + x + w] - S[y * (N + 1) + x + w] - S[(y + h) * (N + 1) + x] + S[y * (N + 1) + x], v = q / (w * h) - Math.abs(x + w / 2 - N / 2) / N * .04; if (v > best[0]) best = [v, x / N, y / N]; } return best;
}
/* Four looks, chosen from the cover's own colours and the words of the title. Each has its own lettering, layout and texture. */
const LOOKS = {
  plain: {head: '"Archivo Narrow","Preahvihear"', body: '"Archivo Narrow","Siemreap"', num: '"Archivo Narrow"', w: 400},
  love: {head: '"Playfair Display","Fasthand"', body: '"Playfair Display","Hanuman"', num: '"Playfair Display"', w: 500},
  party: {head: '"Bree Serif","Bokor"', body: '"Bree Serif","Siemreap"', num: '"Bree Serif"', w: 400},
  night: {head: '"Oswald","Dangrek"', body: '"Oswald","Battambang"', num: '"Oswald"', w: 400}
};
let lettering; const loadLetters = () => lettering ??= new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&family=Bokor&family=Bree+Serif&family=Dangrek&family=Fasthand&family=Hanuman:wght@400;700&family=Oswald:wght@300;400;500&family=Permanent+Marker&family=Playfair+Display:wght@500;600&family=Preahvihear&family=Siemreap&display=swap'; l.onload = ok; l.onerror = ok; document.head.append(l); setTimeout(ok, 2500); });
function lookOf(d, front) {
  const g = canvas(24, 24, true); g.drawImage(front, 0, 0, 24, 24); const p = g.getImageData(0, 0, 24, 24).data; let L = 0, warm = 0, rose = 0, gay = 0; for (let i = 0; i < p.length; i += 4) { const [R, G, B] = [p[i], p[i + 1], p[i + 2]], hi = Math.max(R, G, B), lo = Math.min(R, G, B), s = (hi - lo) / (hi + 1); L += R * .3 + G * .59 + B * .11; if (s > .45 && hi > 110) { gay++; if (R > 150 && G > 110 && B < 120) warm++; } if (s > .13 && R > 125 && B > G * 1.03 && R > B * .92) rose++; } L /= 576; warm /= 576; rose /= 576; gay /= 576;
  const t = d.title + ' ' + d.tracks.slice(0, 3).map(x => x.title).join(' '), sing = /រាំ|ឆ្នាំថ្មី|សារ៉ាវ៉ាន់|ឡាំលាវ|non.?stop|party|dance|remix/i.test(t), sweet = /ស្នេហ|បេះដូង|អូន|love|heart|kiss/i.test(d.title);
  const s = {night: (130 - L) / 26, party: warm * 3 + gay * 1.1 + (sing ? 1.1 : 0) - .3 - (L < 100 ? .9 : 0), love: rose * 5.5 + (sweet ? .5 : 0), plain: .6 + (gay < .2 ? .2 : 0) + (L > 165 ? .2 : 0)}; return Object.keys(s).sort((a, b) => s[b] - s[a])[0];
}
const set = (g, z, f, w = 400) => { g.font = `${w} ${z}px ${f},${KH}`; };
function put1(g, t, x, y, max, z, f, w) { set(g, z, f, w); const m = g.measureText(t).width; if (m > max) set(g, Math.max(z * .62, z * max / m), f, w); while (t.length > 2 && g.measureText(t).width > max) t = t.slice(0, -2).trim() + '…'; g.fillText(t, x, y); return Math.min(max, m); }
/* Print textures. The paper's grain, and the cover's own picture turned into printer's dots */
let grainTile; function grain(g, x, y, w, h, a = .1) { if (!grainTile) { const q = canvas(220, 220, true), im = q.createImageData(220, 220); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() ** 2 * 255; } q.putImageData(im, 0, 0); grainTile = q.canvas; } g.save(); g.globalAlpha = a; g.fillStyle = g.createPattern(grainTile, 'repeat'); g.fillRect(x, y, w, h); g.restore(); }
function fibres(g, x, y, w, h, c, n = 260) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = c; for (let i = 0; i < n; i++) { const a = x + Math.random() * w, b = y + Math.random() * h, l = 8 + Math.random() * 26, t = Math.random() * 6.3; g.lineWidth = .4 + Math.random() * .8; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + Math.cos(t) * l * .5 + Math.random() * 6, b + Math.sin(t) * l * .5, a + Math.cos(t) * l, b + Math.sin(t) * l); g.stroke(); } g.restore(); }
function scuffs(g, w, h, c, n = 70) { g.save(); g.strokeStyle = c; for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, l = Math.random() ** 3 * 190 + 6; g.globalAlpha = .1 + Math.random() * .4; g.lineWidth = .4 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .35, y + l); g.stroke(); } g.restore(); }
function dots(g, front, sx, sy, sw, sh, x, y, w, h, c, step = 9, power = 1) { const nx = Math.ceil(w / step), ny = Math.ceil(h / step), q = canvas(nx, ny, true); q.drawImage(front, sx, sy, sw, sh, 0, 0, nx, ny); const p = q.getImageData(0, 0, nx, ny).data; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = c; g.beginPath(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = (j * nx + i) * 4, l = 1 - (p[o] * .3 + p[o + 1] * .59 + p[o + 2] * .11) / 255, rr = Math.sqrt(Math.max(0, l)) * step * .62 * power; if (rr > .5) { const a = x + (i + (j % 2 ? .5 : 0)) * step, b = y + j * step; g.moveTo(a + rr, b); g.arc(a, b, rr, 0, 7); } } g.fill(); g.restore(); }
function snap(g, front, cx, cy, zoom, x, y, w, h) { const W = front.width, H = front.height, sw = Math.min(W, W / zoom), sh = Math.min(H, sw * h / w), k = sh / (sw * h / w), aw = sw * k; g.drawImage(front, clamp(cx * W - aw / 2, 0, W - aw), clamp(cy * H - sh / 2, 0, H - sh), aw, sh, x, y, w, h); }
function foot(g, d, L, y, h, bg, ink, head, line) { // the small print along the bottom, in ruled boxes
  const f = known(d).slice(0, 4), kh = KHM.test(d.title), end = 118, cw = (880 - 40 - end) / Math.max(1, f.length); g.fillStyle = bg; g.fillRect(0, y, 880, h); g.fillStyle = line; g.fillRect(0, y, 880, 1.5); g.textAlign = 'left'; f.forEach(([en, km, v], i) => { const x = 22 + i * cw; if (i) { g.fillStyle = line; g.fillRect(x - 11, y + 10, 1, h - 20); } g.fillStyle = head; set(g, 14, L.body, 600); g.fillText(kh ? km : en, x, y + 25); g.fillStyle = ink; set(g, 14, L.body, 400); wrap(g, String(v), x, y + 46, cw - 22, 19, Math.max(1, Math.floor((h - 34) / 19))); });
  g.strokeStyle = line; g.lineWidth = 1; g.strokeRect(880 - end - 8, y + 10, end - 8, h - 20); g.fillStyle = ink; g.textAlign = 'center'; set(g, 21, L.num, 600); const v = volOf(d); g.fillText(v ? 'CD ' + v : 'CD', 880 - end / 2 - 12, y + h / 2 + 2); set(g, 10, L.num, 500); g.fillText('DIGITAL AUDIO', 880 - end / 2 - 12, y + h / 2 + 18);
}
function running(g, L, T, who, x0, x1, y0, y1, ink, soft) { // the songs run on, centred, divided by strokes, as on the photo-strip backs
  const W = x1 - x0; for (let z = 30; z >= 13; z -= .5) { const bits = T.map((t, i) => { set(g, z, L.body, 400); const n = String(i + 1).padStart(2, '0') + '.  ' + t.t, a = g.measureText(n).width; set(g, z * .8, L.body, 400); const s = who && t.a ? '  ' + t.a : '', b = s ? g.measureText(s).width : 0; return {n, s, a, b, w: a + b}; }), gap = z * 1.5, rows = [[]]; let w = 0; for (const b of bits) { if (rows.at(-1).length && w + gap + b.w > W) { rows.push([]); w = 0; } w += (rows.at(-1).length ? gap : 0) + b.w; rows.at(-1).push(b); }
    const lh = z * 1.95; if ((rows.length * lh > y1 - y0 || bits.some(b => b.w > W)) && z > 13) continue; let y = y0 + (y1 - y0 - rows.length * lh) / 2 + z * 1.15; g.textAlign = 'left'; for (const row of rows) { let x = x0 + (W - row.reduce((a, b) => a + b.w, 0) - gap * (row.length - 1)) / 2; row.forEach((b, i) => { if (i) { g.fillStyle = soft; set(g, z, L.num, 400); g.fillText('/', x - gap * .62, y); } g.fillStyle = ink; set(g, z, L.body, 400); g.fillText(b.n, x, y); g.fillStyle = soft; set(g, z * .8, L.body, 400); g.fillText(b.s, x + b.a, y); x += b.w + gap; }); y += lh; } return; }
}
function listing(g, L, T, who, x, y0, w, y1, ink, soft, mark, max = 27) { const n = T.length, h = Math.min(56, (y1 - y0) / n), z = Math.min(max, h * .54), time = T.some(t => t.d) && !who, side = who ? w * .34 : time ? 62 : 0; T.forEach((t, i) => { const y = y0 + h * (i + .66); g.textAlign = 'left'; g.fillStyle = mark; set(g, z, L.num, 500); g.fillText(String(i + 1).padStart(2, '0'), x, y); g.fillStyle = ink; put1(g, t.t, x + z * 1.75, y, w - z * 1.75 - side - 8, z, L.body, 500); if (side) { g.textAlign = 'right'; g.fillStyle = soft; put1(g, who ? t.a : t.d, x + w, y, side, z * .82, L.body, 400); } }); g.textAlign = 'left'; }
/* No back cover to be found: design one for this album */
function designBack(g, d, front) {
  const kind = lookOf(d, front), L = LOOKS[kind], C = tones(front), T = songs(d), n = T.length, W = front.width, H = front.height, name = nameOf(d), by = singers(d), who = new Set(T.map(t => t.a)).size > 1, [, fx0, fy0] = faces(front, .42, .46), cx = fx0 + .21, cy = Math.min(.42, fy0 + .22), many = n > 14, vol = volOf(d);
  g.save(); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.imageSmoothingQuality = 'high';
  if (many || kind === 'plain') { // white card, a strip of pictures across, the songs running on beneath
    const paper = blend(pale(C.base, 226), [250, 247, 240], .55), ink = deep(C.pop, 74), soft = 'rgba(40,34,34,.72)', top = many ? 104 : 122, sh = many ? 124 : 206; g.fillStyle = rgb(paper); g.fillRect(0, 0, 880, 764); dots(g, front, 0, H * .1, W, H * .8, 0, 0, 880, 690, rgb(blend(C.base, paper, .72)), 11, .72); fibres(g, 0, 0, 880, 764, rgb(blend(C.base, BLK, .3), .16));
    g.fillStyle = rgb(paper, .8); g.fillRect(0, top + sh, 880, 460); const calm = g.createLinearGradient(0, 0, 880, 0); calm.addColorStop(0, rgb(paper, .95)); calm.addColorStop(.55, rgb(paper, .85)); calm.addColorStop(1, rgb(paper, 0)); g.fillStyle = calm; g.fillRect(0, 0, 880, top); g.fillStyle = rgb(ink); put1(g, name, 44, top - 48, 600, 46, L.head, L.w); g.fillStyle = soft; if (by) put1(g, by, 46, top - 18, 560, 19, L.body, 400); g.textAlign = 'right'; g.fillStyle = rgb(deep(C.base, 120)); set(g, 34, L.num, 600); g.fillText(vol ? 'CD ' + vol : '', 836, top - 40); g.textAlign = 'left';
    const xs = [0, 306, 560, 880]; [[cx, cy, 1.75], [.5, .36, 1.05], [cx > .5 ? .24 : .78, .4, 2.1]].forEach(([a, b, k], i) => { snap(g, front, a, b, k, xs[i], top, xs[i + 1] - xs[i], sh); if (i === 1) { g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = rgb(C.base); g.globalAlpha = .75; g.fillRect(xs[i], top, xs[i + 1] - xs[i], sh); g.restore(); } }); g.fillStyle = rgb(paper); for (const x of [306, 560]) g.fillRect(x - 1.5, top, 3, sh);
    if (many) { const h = Math.ceil(n / 2); listing(g, L, T.slice(0, h), false, 44, top + sh + 16, 376, 660, '#231d1f', soft, rgb(ink), 22); const g2 = T.slice(h); g2.forEach((t, i) => 0); const rowH = Math.min(56, (660 - top - sh - 16) / h), z = Math.min(22, rowH * .54); g2.forEach((t, i) => { const y = top + sh + 16 + rowH * (i + .66); g.fillStyle = rgb(ink); set(g, z, L.num, 500); g.textAlign = 'left'; g.fillText(String(h + i + 1).padStart(2, '0'), 460, y); g.fillStyle = '#231d1f'; put1(g, t.t, 460 + z * 1.75, y, 300, z, L.body, 500); g.textAlign = 'right'; g.fillStyle = soft; if (t.d) put1(g, t.d, 836, y, 62, z * .82, L.body, 400); }); g.textAlign = 'left'; } else running(g, L, T, who, 56, 824, top + sh + 14, 660, rgb(ink), soft);
    grain(g, 0, 0, 880, 764, .07); foot(g, d, L, 672, 92, 'rgba(255,255,255,.82)', '#2a2526', rgb(ink), 'rgba(40,34,34,.35)');
  } else if (kind === 'love') { // the cover's photo, large and soft, fading into its own colours
    const wash = pale(blend(C.base, C.pop, .25), 205), ink = deep(blend(C.pop, [120, 20, 60], .35), 48), soft = rgb(ink, .85); g.filter = 'blur(46px) saturate(1.25)'; g.drawImage(front, -120, -160, 1120, 1080); g.filter = 'none'; g.fillStyle = rgb(wash, .62); g.fillRect(0, 0, 880, 764);
    const q = canvas(470, 690); snap(q, front, cx, cy + .02, 2, 0, 0, 470, 690); q.globalCompositeOperation = 'destination-in'; const m = q.createLinearGradient(0, 0, 200, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); q.fillStyle = m; q.fillRect(0, 0, 470, 690); g.drawImage(q.canvas, 410, 0); dots(g, front, W * .3, 0, W * .7, H * .8, 410, 0, 470, 690, rgb(C.pop, .1), 8, .8);
    const veil = g.createLinearGradient(0, 0, 640, 0); veil.addColorStop(0, rgb(wash, .8)); veil.addColorStop(.66, rgb(wash, .72)); veil.addColorStop(1, rgb(wash, 0)); g.fillStyle = veil; g.fillRect(0, 0, 640, 690); const top = g.createLinearGradient(0, 0, 0, 150); top.addColorStop(0, rgb(wash, .8)); top.addColorStop(.7, rgb(wash, .55)); top.addColorStop(1, rgb(wash, 0)); g.fillStyle = top; g.fillRect(400, 0, 480, 150);
    for (let i = 0; i < 46; i++) { const x = Math.random() ** .8 * 880, y = Math.random() * 680, k = 3 + Math.random() ** 3 * 46; g.fillStyle = `rgba(255,255,255,${(.05 + Math.random() * .16).toFixed(2)})`; g.beginPath(); g.arc(x, y, k, 0, 7); g.fill(); }
    g.shadowColor = rgb(wash); g.shadowBlur = 16; g.fillStyle = rgb(ink); put1(g, name, 48, 98, 780, 56, L.head, L.w); if (by) { g.fillStyle = soft; put1(g, by, 52, 138, 420, 20, L.body, 500); } listing(g, L, T, who, 52, 176, who ? 440 : 380, 650, rgb(ink), soft, rgb(deep(C.pop, 90)), 27); g.shadowBlur = 0; grain(g, 0, 0, 880, 764, .08); foot(g, d, L, 672, 92, rgb(blend(wash, WHT, .55), .86), rgb(ink), rgb(deep(C.pop, 90)), rgb(ink, .35));
  } else if (kind === 'party') { // the album's colour with rays, a key-pattern border, the photo in a frame and the songs on a card
    const base = pale(C.base, 150), line = rgb(deep(base, 92)), ink = deep(base, 40); g.fillStyle = rgb(base); g.fillRect(0, 0, 880, 764); g.save(); g.translate(210, 330); for (let i = 0; i < 30; i++) { g.rotate(Math.PI / 15); g.fillStyle = rgb(blend(base, WHT, .34), .55); g.beginPath(); g.moveTo(30, 0); g.lineTo(980, -46 - (i % 3) * 16); g.lineTo(980, 40); g.fill(); } g.restore(); dots(g, front, 0, 0, W, H * .8, 0, 0, 880, 672, rgb(deep(base, 120), .16), 7, .85); fibres(g, 0, 0, 880, 672, rgb(blend(base, WHT, .7), .3), 200);
    g.strokeStyle = line; g.lineWidth = 2.4; const key = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 14); g.lineTo(0, 0); g.lineTo(17, 0); g.lineTo(17, 10); g.lineTo(8, 10); g.lineTo(8, 5); g.stroke(); g.restore(); }; for (let x = 22; x < 850; x += 21.4) { key(x, 14, 0); key(x + 17, 658, Math.PI); } for (let y = 40; y < 636; y += 21.4) { key(14, y + 17, -Math.PI / 2); key(866, y, Math.PI / 2); }
    g.save(); g.translate(206, 372); g.rotate(-.035); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = '#fffdf6'; g.fillRect(-156, -232, 312, 464); g.shadowColor = 'transparent'; snap(g, front, cx, cy + .03, 1.7, -144, -220, 288, 440); g.restore();
    g.fillStyle = rgb(ink); g.textAlign = 'center'; put1(g, name, 440, 96, 740, 56, L.head, L.w); g.textAlign = 'left'; const bx = 398, by0 = 132, bw = 440, bh = 508; g.fillStyle = 'rgba(255,252,238,.9)'; g.fillRect(bx, by0, bw, bh); fibres(g, bx, by0, bw, bh, 'rgba(120,80,20,.2)', 150); g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(bx + 7, by0 + 7, bw - 14, bh - 14); g.lineWidth = 1; g.strokeRect(bx + 13, by0 + 13, bw - 26, bh - 26); let y = by0 + 26; if (by) { g.textAlign = 'center'; g.fillStyle = rgb(deep(C.pop, 90)); put1(g, by, bx + bw / 2, by0 + 50, bw - 70, 22, L.body, 500); g.textAlign = 'left'; y += 42; } listing(g, L, T, who, bx + 30, y, bw - 60, by0 + bh - 22, '#2b1d10', 'rgba(60,40,20,.75)', rgb(deep(C.pop, 100)), 24); grain(g, 0, 0, 880, 672, .08); foot(g, d, L, 672, 92, '#fffaf0', '#2b2420', line, 'rgba(60,40,20,.4)');
  } else { // night: the photo fills the card, darkened, with worn ink and scratches
    const glow = pale(C.pop, 188), bg = deep(C.base, 26); g.filter = 'contrast(1.12) saturate(.8) brightness(.8)'; snap(g, front, cx, cy + .06, 1.3, 0, 0, 880, 690); g.filter = 'none'; const right = cx < .52, sh = right ? g.createLinearGradient(250, 0, 640, 0) : g.createLinearGradient(630, 0, 240, 0); sh.addColorStop(0, rgb(bg, .12)); sh.addColorStop(1, rgb(bg, .9)); g.fillStyle = sh; g.fillRect(0, 0, 880, 690); dots(g, front, 0, 0, W, H, 0, 0, 880, 690, rgb(BLK, .26), 5, .8); scuffs(g, 880, 690, rgb(glow), 90);
    const x = right ? 440 : 44, w = 396; g.fillStyle = rgb(glow); g.fillRect(x, 58, 46, 5); put1(g, name, x, 122, w, 52, L.head, L.w); g.fillStyle = 'rgba(255,255,255,.75)'; if (by) put1(g, by, x, 156, w, 19, L.body, 300); listing(g, L, T, who, x, 184, w, 652, '#f4f1ea', 'rgba(255,255,255,.66)', rgb(glow), 25); grain(g, 0, 0, 880, 690, .16); foot(g, d, L, 672, 92, rgb(blend(bg, BLK, .35)), 'rgba(255,255,255,.82)', rgb(glow), 'rgba(255,255,255,.28)');
  }
  g.globalAlpha = 1; const edge = g.createLinearGradient(0, 0, 880, 0); edge.addColorStop(0, 'rgba(0,0,0,.2)'); edge.addColorStop(.012, 'rgba(255,255,255,.12)'); edge.addColorStop(.03, 'rgba(0,0,0,0)'); edge.addColorStop(.97, 'rgba(0,0,0,0)'); edge.addColorStop(.988, 'rgba(255,255,255,.12)'); edge.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = edge; g.fillRect(0, 0, 880, 764); g.restore(); // the folds of the card
}
const strip = front => { const C = tones(front); return {ground: C.base, end: lumOf(C.base) > 128 ? deep(C.pop, 96) : pale(C.pop, 150)}; }; // the side strip's two colours
/* No picture at all: a front in the same print style, its colours picked by the title */
const INKS = [['#14803a', '#f2e2a0'], ['#5b2a86', '#f0c400'], ['#1c3f8f', '#8fd3e8'], ['#a11d33', '#f3cf9c'], ['#0d6b72', '#f4b9c9'], ['#c4500f', '#f7e3a0']];
const inks = d => { let q = 7; for (const c of d.title) q = (q * 31 + c.codePointAt(0)) >>> 0; return INKS[q % INKS.length]; };
function designFront(g, d) {
  const [a, b] = inks(d), cx = 380, cy = 330; g.save(); g.fillStyle = a; g.fillRect(0, 0, 760, 750);
  for (let i = 0; i < 24; i++) { const t = i / 12 * Math.PI; g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(t) * 700, cy + Math.sin(t) * 700); g.lineTo(cx + Math.cos(t + .131) * 700, cy + Math.sin(t + .131) * 700); g.fill(); } g.fillStyle = b; g.beginPath(); g.moveTo(0, 610); g.quadraticCurveTo(380, 520, 760, 610); g.lineTo(760, 750); g.lineTo(0, 750); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const lines = []; let l = '', z = 84; moul(g, z); for (const w of d.title.split(/(?<=\s)/)) { if (l && g.measureText(l + w).width > 640) { lines.push(l.trim()); l = ''; } l += w; } lines.push(l.trim()); if (lines.length > 3) lines.splice(3); lines.forEach((t, i) => headline(g, t, 380, 320 + (i - (lines.length - 1) / 2) * 128, 660, z, '#ffe45c', '#c5122a', '#fff'));
  if (d.artist) { g.fillStyle = a; moul(g, 34); const m = g.measureText(d.artist).width; if (m > 640) moul(g, 34 * 640 / m); g.fillText(d.artist, 380, 660); }
  const n = volOf(d) || String(d.tracks.length); g.translate(650, 112); g.fillStyle = '#ffd91a'; g.strokeStyle = '#c5122a'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 36; i++) { const r = i % 2 ? 62 : 78, t = i / 18 * Math.PI; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c5122a'; g.font = '700 50px "Archivo Narrow",sans-serif'; g.fillText(n, 0, volOf(d) ? 18 : 8); if (!volOf(d)) { font(g, 19, 700); g.fillText(KHM.test(d.title) ? 'បទ' : n === '1' ? 'song' : 'songs', 0, 34); } g.restore();
  font(g, 26, 700); g.fillStyle = a; g.textAlign = 'center'; g.fillText('AUDIO CD', 380, 712); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(12, 12, 736, 726);
}
/* The side strip: the title from the top, and the volume or the artist in its own block at the other end */
function designSpine(s, d, c, L) {
  const vol = volOf(d), name = nameOf(d), ink = q => lumOf(q) > 140 ? '#241c1e' : '#f6f1e6'; s.fillStyle = rgb(c.ground); s.fillRect(0, 0, 64, 768); s.fillStyle = rgb(c.end); s.fillRect(0, 590, 64, 178); s.fillStyle = 'rgba(255,255,255,.55)'; s.fillRect(0, 588, 64, 2); grain(s, 0, 0, 64, 768, .09);
  s.save(); s.translate(32, 26); s.rotate(Math.PI / 2); s.textBaseline = 'middle'; s.fillStyle = ink(c.ground); put1(s, name, 0, 1, 530, 27, L.head, L.w); s.fillStyle = ink(c.end); s.textAlign = 'center'; put1(s, vol ? 'CD Vol. ' + vol : singers(d) || 'Audio CD', 653, 1, 154, 23, vol ? L.num : L.body, 400); s.restore();
}
/* What a printer would put on the CD: the album's name without the rest of a video title, and its singers rather than the channel */
const foreign = d => d.kind === 'yt' && !d.mix && !KHM.test(d.title + (d.tracks[0]?.title || '')) && !/\bRHM\b|\bCD\s*vol/i.test(d.title) ? albumName(d.title, d.channel) : null, shortName = d => foreign(d)?.title || d.title;
const nameOf = d => { const t = d.title.trim(), f = foreign(d); if (f) return f.title; if (!/\b(?:CD|VOL)\b/i.test(t)) return t; const p = t.match(/\(([^()]{2,60})\)\s*$/)?.[1], q = t.split(/\s*[|•·]\s*/).filter(x => !/\b(?:CD|VOL)\b/i.test(x)); return (p || (q.length && t.split(/\s*[|•·]\s*/).length > 1 ? q[q.length - 1] : '') || t.replace(/\s*[-–|]?\s*(?:\b[A-Z]{1,8}\s+)?\bCD\s*vol\w*\.?\s*\d+\s*$/i, '') || t).trim(); };
const codeOf = d => d.album || (volOf(d) ? 'CD Vol ' + volOf(d) : ''); // such as RHM CD Vol 199
const singers = d => { if (d.artist && d.artist !== d.channel) return d.artist; const f = foreign(d); if (f?.artist) return f.artist; const n = {}; for (const t of d.tracks) if (t.artist !== d.channel) for (const a of String(t.artist || '').split(/\s*[+&,]\s*/)) if (a) n[a] = (n[a] || 0) + 1; const k = Object.keys(n); return k.filter(a => !k.some(b => b !== a && b.endsWith(a))).sort((a, b) => n[b] - n[a]).slice(0, 3).join(', '); };
/* The parts inside the case, after two real Rasmey Hang Meas CDs. They all share the album's own colour. */
const tones = c => { const P = palette(c), live = P.slice(1).filter(x => x.lum > 45 && x.lum < 225).sort((a, b) => b.sat - a.sat)[0], raw = P[0].lum > 236 || P[0].lum < 22 || (P[0].sat < .3 && live?.sat > .42) ? live || P[0] : P[0], base = raw.q[0] > 175 && raw.q[1] > 160 && raw.q[2] < 125 ? blend(raw.q, [246, 190, 16], .6) : raw.sat > .55 ? deep(raw.q, 190) : raw.q, light = lumOf(base) > 128, pop = [...P].sort((a, b) => Math.hypot(...b.q.map((v, i) => v - base[i])) * (b.sat + .2) - Math.hypot(...a.q.map((v, i) => v - base[i])) * (a.sat + .2))[0].q; return {base, light, pop, ghost: blend(base, light ? BLK : WHT, .17), ink: light ? deep(base, 58) : pale(base, 214)}; };
/* the inside of the tray card, 138 x 118 mm: the title up the hinge strip, and the album's name running on behind the disc */
function designInlay(d, c, L) {
  const g = canvas(1104, 944), name = nameOf(d), T = tones(c), sheen = g.createLinearGradient(0, 0, 0, 944); sheen.addColorStop(0, rgb(blend(T.base, WHT, .3))); sheen.addColorStop(.62, rgb(T.base)); sheen.addColorStop(1, rgb(blend(T.base, WHT, .12))); g.fillStyle = sheen; g.fillRect(0, 0, 1104, 944);
  g.textAlign = 'center'; g.textBaseline = 'middle'; moul(g, 150); const m = g.measureText(name).width; moul(g, clamp(150 * 960 / m, 60, 210)); g.fillStyle = rgb(T.ghost); g.fillText(name, 600, 480); g.fillRect(104, 640, 1000, 5); g.fillRect(104, 654, 1000, 14);
  g.fillStyle = rgb(blend(T.base, WHT, .22)); g.fillRect(0, 0, 100, 944); g.save(); g.translate(52, 472); g.rotate(-Math.PI / 2); g.fillStyle = rgb(T.ink); put1(g, name, 0, 2, 880, 36, L.head, L.w); g.restore(); return g;
}
/* the back of the booklet, seen inside the open lid */
function designInside(d, c) {
  const g = canvas(760, 750), name = nameOf(d), who = singers(d), T = tones(c); g.fillStyle = rgb(T.base); g.fillRect(0, 0, 760, 750); g.fillStyle = rgb(blend(T.base, WHT, .16)); for (let i = 0; i < 18; i++) { const a = i / 9 * Math.PI; g.beginPath(); g.moveTo(380, 330); g.lineTo(380 + Math.cos(a) * 700, 330 + Math.sin(a) * 700); g.lineTo(380 + Math.cos(a + .17) * 700, 330 + Math.sin(a + .17) * 700); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = rgb(T.ink); moul(g, 62); const m = g.measureText(name).width; if (m > 620) moul(g, Math.max(28, 62 * 620 / m)); fitLine(g, name, 380, 350, 640); if (who) { g.globalAlpha = .85; fit(g, who, 380, 412, 600, 27, 600); g.globalAlpha = 1; }
  g.strokeStyle = rgb(T.ink, .55); g.lineWidth = 3; g.strokeRect(22, 22, 716, 706); const v = volOf(d); font(g, 22, 700); g.fillText(v ? 'CD  ' + v : 'AUDIO CD', 380, 696); return g;
}
async function renew(d) { // fetches the real covers; true when something changed. Pictures you chose yourself (d.mine) stay
  if (!WEB || !d.yt || d.looked === LOOKED || (d.id === 'rhm257' && window.COVERS?.front && !d.cover)) return false; const c = await realCovers(d); if (c === undefined) return false; let changed = false;
  if (c) for (const k of ['cover', 'backPic']) if (!d[k] || (!d.mine?.[k] && await wasCut(c.im, d[k]) < 9.5 && !d.mine?.[k])) { d[k] = c[k]; changed = true; } // asked twice: you may choose one while it compares
  d.looked = LOOKED; if (discs.includes(d)) save(d); return changed;
}
const lookup = async id => { for (let i = 0; i < 2; i++) { try { const r = await fetch('api/yt?id=' + id); if (r.ok) { const n = await r.json(); if (n.description) return n; if (i) return n; } } catch { /* offline, or no helper */ } if (!i) await wait(1200); } return {}; };
const bareSongs = (t, who) => { if (who) for (const x of t) x.title = songName(x.title, who); return t; }; // "Chet Baker - My Buddy" on a CD by Chet Baker is just "My Buddy"
async function songsFor(d) { // the list from the video's description, for a CD that has none or was read with the singers stuck to the titles; else from its back cover
  if (!WEB || d.kind !== 'yt' || d.songs || d.id === 'rhm257') return false; const bare = d.tracks.length === 1, stuck = d.tracks.some(t => /[▶►]/.test(t.title)), n = await lookup(d.yt); if (!n.title) return false;
  const c = parseCredits(n.description), t = parseTracks(n.description); for (const k in c) d[k] ||= c[k]; if (d.auto) { d.title = n.title; d.artist = d.channel = n.author; delete d.auto; }
  if ((bare || stuck) && t.length > 1) { d.tracks = bareSongs(t, foreign(d)?.artist); delete d.guess; } else if (bare && n.description && d.backPic) { const l = await readBack(d).catch(e => console.warn(e)); if (l) { d.guess = true; d.tracks = l.map((x, i) => ({...x, s: Math.round((d.len || n.length || l.length * 240) / l.length * i)})); } }
  if (!n.description) return false; d.songs = 1; if (discs.includes(d)) save(d); return true;
}
/* The songs as printed on the back cover, for the few videos that don't list them. Read on this computer; Khmer in small print comes out with some mistakes. */
let reader;
async function readBack(d) {
  reader ??= new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js'; e.onload = ok; e.onerror = () => { reader = null; no('No text reader'); }; document.head.append(e); }).then(() => Tesseract.createWorker(['khm', 'eng']));
  const w = await reader, im = await img(d.backPic), g = canvas(im.width * 2, im.height * 2); g.imageSmoothingQuality = 'high'; g.filter = 'grayscale(1) contrast(1.6)'; g.drawImage(im, 0, 0, im.width * 2, im.height * 2);
  const {data} = await w.recognize(g.canvas, {}, {blocks: true}); return songLines((data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(l => l.words.map(x => ({t: x.text, x0: x.bbox.x0, x1: x.bbox.x1, h: l.bbox.y1 - l.bbox.y0, y: l.bbox.y0}))));
}
export function songLines(lines) { // words with their places -> songs: a number, the title, a wide gap, the singer; two columns are read one after the other
  const cols = [[], []], khmer = x => (x.match(/[\u1780-\u17b3]/g) || []).length;
  for (const l of lines.filter(l => l.length > 1).sort((a, b) => a[0].y - b[0].y)) { const parts = []; l.forEach((w, i) => { const p = l[i - 1]; if (p && w.x0 - p.x1 < Math.min(p.h, 60) * .75) parts.at(-1).push(w.t); else parts.push([w.t]); }); let c = 0, song = null;
    for (const p of parts) { let t = p.join(' ').trim(); const m = t.match(/^\W{0,2}([\d០-៩oOlI]{1,2})\s*[-.,)\s]\s*(.*)$/); if (m) { song = {title: m[2], artist: ''}; cols[Math.min(c++, 1)].push(song); continue; } if (!song) continue; if (!khmer(song.title)) song.title = t; else if (!song.artist && khmer(t) > 2) song.artist = t; } }
  const tidy = t => t.replace(/[^\u1780-\u17ffA-Za-z\s+&().!?'-]/g, '').replace(/\s+/g, ' ').trim(), l = cols.flat().map(x => ({title: tidy(x.title), artist: tidy(x.artist)})).filter(x => khmer(x.title) > 1); return l.length > 4 && l.length < 31 ? l : null;
}
async function freshen() { // saved CDs, one at a time, once they are on the shelf
  let changed = false; for (const d of [...discs]) { if (d.looked === LOOKED && (d.songs || d.kind !== 'yt')) continue; await wait(200); while (st.busy || live.study) await wait(400); try { const pics = discs.includes(d) && await renew(d), songs = discs.includes(d) && await songsFor(d); if (songs && shownCD() === d) panel(); if (pics || songs) { await art(d, true); if (shownCD() === d) wear(d); changed = true; } } catch (e) { console.warn(e); } } if (changed) racks();
}
/* Colour grading for a printed cover: black and white set from the picture itself, a slight colour cast taken out of its whites, and small print sharpened. Cream or coloured paper stays as it was printed. */
function grade(g, crisp) {
  const {width: W, height: H} = g.canvas, im = g.getImageData(0, 0, W, H), p = im.data, hist = new Uint32Array(256), lum = o => p[o] * .3 + p[o + 1] * .59 + p[o + 2] * .11; for (let o = 0; o < p.length; o += 16) hist[lum(o) | 0]++;
  const total = p.length / 16, at = share => { let n = 0, i = 0; while (i < 255 && (n += hist[i]) < total * share) i++; return i; }, lo = Math.min(at(.004), 46), hi = Math.max(at(.985), 205), sum = [0, 0, 0]; let n = 0;
  for (let o = 0; o < p.length; o += 16) { const a = Math.max(p[o], p[o + 1], p[o + 2]), b = Math.min(p[o], p[o + 1], p[o + 2]); if (a > hi * .82 && a - b < 26) { n++; for (let m = 0; m < 3; m++) sum[m] += p[o + m]; } }
  const mean = n > total * .02 ? (sum[0] + sum[1] + sum[2]) / 3 : 0, gain = sum.map(v => mean ? clamp(mean / v, .92, 1.09) : 1), curve = gain.map(k => Uint8ClampedArray.from({length: 256}, (_, i) => (i * k - lo) * 255 / (hi - lo)));
  const soft = canvas(W, H, true); soft.filter = `blur(${crisp ? 1.6 : 1.2}px)`; soft.drawImage(g.canvas, 0, 0); const b = soft.getImageData(0, 0, W, H).data, edge = crisp ? 1.1 : .5, [cr, cg, cb] = curve; for (let o = 0; o < p.length; o += 4) { const e = ((p[o] - b[o]) * .3 + (p[o + 1] - b[o + 1]) * .59 + (p[o + 2] - b[o + 2]) * .11) * edge; p[o] = cr[p[o]] + e; p[o + 1] = cg[p[o + 1]] + e; p[o + 2] = cb[p[o + 2]] + e; }
  g.putImageData(im, 0, 0);
}
async function art(d, again) {
  if (d.art && !again) return d.art; if (again) d.mini = null; let fi, bi, place; const own = d.id === 'rhm257' && !!window.COVERS?.front && !d.cover;
  if (!d.cover && !d.looked) await renew(d).catch(e => console.warn(e)); // a new CD; saved ones are looked at again by freshen
  if (d.mix && !d.cover) { await loadLetters(); await Promise.race([Promise.allSettled(['Permanent Marker', 'Fasthand'].map(f => document.fonts.load(`40px "${f}"`, d.title + singers(d) + ' songs0123456789'))), wait(2500)]); } else try { fi = own ? await img(COVERS.front) : d.cover ? await img(d.cover) : d.yt && WEB ? await ytPic(d.yt) : null; if (fi) place = findFront(fi); if (d.list && !d.cover && !place?.square) for (const t of d.tracks.slice(1, 5)) { const i = await ytPic(t.v).catch(() => null), p = i && findFront(i); if (p?.square) { fi = i; place = p; break; } } } catch { /* plain insert */ } try { bi = d.backPic ? await img(d.backPic) : own ? await img(COVERS.back) : null; } catch { /* list instead */ }
  const f = canvas(760, 750, true), b = canvas(880, 764, true), s = canvas(64, 768); f.fillStyle = b.fillStyle = '#fbfaf7'; f.fillRect(0, 0, 760, 750); b.fillRect(0, 0, 880, 764);
  if (d.mix && !d.cover) await mixFront(f, d); else if (fi) { if (own || (d.cover && Math.abs(fi.width / fi.height - 1) < .07)) cover(f, fi, 760, 750); else { await loadLetters(); await Promise.race([Promise.allSettled([document.fonts.load('40px Moul', d.title), ...Object.values(LOOKS).map(l => document.fonts.load(`700 40px ${l.head}`, d.title + d.artist))]), wait(2500)]); layFront(f, fi, d, place); } } else { await document.fonts.load('40px Moul', d.title).catch(() => {}); designFront(f, d); }
  const L = LOOKS[lookOf(d, f.canvas)], all = d.title + singers(d) + d.tracks.map(t => t.title + (t.artist || '')).join('') + known(d).flat().join('') + 'CDVol.0123456789/'; await loadLetters(); await Promise.race([Promise.allSettled([document.fonts.load('40px Moul', d.title + singers(d)), ...[L.head, L.body, L.num].flatMap(f => [400, 600].map(w => document.fonts.load(`${w} 20px ${f}`, all)))]), wait(2500)]);
  if (bi) b.drawImage(bi, 0, 0, 880, 764); else designBack(b, d, f.canvas); designSpine(s, d, strip(f.canvas), L);
  const look = bi ? b.canvas : f.canvas; return d.art = {photos: [fi && [f], bi && [b, true]], front: f, back: b, spine: s, inlay: designInlay(d, look, L), inside: designInside(d, look), label: await print(d, f.canvas)};
}
const wear = d => { for (const p of d.art.photos.splice(0)) if (p) grade(...p); deck.setArt(d.art); }; // graded once, when the CD is picked up, so a full shelf opens as fast as before
/* The blank CD: a real empty case with a white card and a plain disc, nothing printed on it. Clicked, it comes out, opens, and becomes the new CD once filled. */
let blankArt, held = false;
async function blank() {
  if (blankArt) return blankArt; const s = canvas(64, 768), w = canvas(760, 750); w.fillStyle = '#fff'; w.fillRect(0, 0, 760, 750);
  const g = s.createLinearGradient(0, 0, 64, 0); for (const [at, c] of [[0, '#8d9ca1'], [.1, '#e3ebed'], [.2, '#aebbc0'], [.27, '#fdfefe'], [.73, '#fdfefe'], [.8, '#aebbc0'], [.9, '#e3ebed'], [1, '#8d9ca1']]) g.addColorStop(at, c); s.fillStyle = g; s.fillRect(0, 0, 64, 768); // the edge: white card behind clear plastic
  s.fillStyle = '#7f9096'; for (const y of [0, 756]) s.fillRect(0, y, 64, 12); s.fillStyle = '#5f6f75'; for (const y of [36, 708]) s.fillRect(0, y, 14, 24); // the two hinges
  const b = canvas(1088, 944), band = (x, w, stops) => { const g = b.createLinearGradient(x, 0, x + w, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); b.fillStyle = g; b.fillRect(x, 0, w, 944); }; // the back, seen on the shelf: clear plastic all round, the hinge strip, and the silver disc through the tray
  b.fillStyle = '#93a3a9'; b.fillRect(0, 0, 1088, 944); band(972, 116, ['#46555b', '#d3dee1', '#f3f7f8', '#dbe5e7', '#eef4f5', '#8fa0a6', '#5d6d73']);
  const tray = b.createLinearGradient(0, 0, 972, 944); ['#b4c2c7', '#8d9da3', '#a5b4b9', '#7f9096'].forEach((c, i) => tray.addColorStop(i / 3, c)); b.fillStyle = tray; b.fillRect(14, 20, 954, 904);
  const ring = (r, c, l) => { b.strokeStyle = c; b.lineWidth = l; b.beginPath(); b.arc(500, 472, r, 0, Math.PI * 2); b.stroke(); }, dot = (r, c) => { b.fillStyle = c; b.beginPath(); b.arc(500, 472, r, 0, Math.PI * 2); b.fill(); };
  dot(452, 'rgba(38,52,58,.55)'); const shine = b.createConicGradient(.5, 500, 472); ['#f6f8f9', '#aab4b8', '#d9dfe2', '#b9d3e6', '#cfc3e2', '#e9d9c6', '#eef1f2', '#9ba6aa', '#dfe4e6', '#c1dccb', '#c9c6e4', '#a9b3b7', '#f6f8f9'].forEach((c, i) => shine.addColorStop(i / 12, c)); dot(442, shine);
  ring(441, '#f8fafb', 4); ring(170, 'rgba(70,84,90,.45)', 3); dot(166, '#cbd5d8'); ring(130, 'rgba(70,84,90,.35)', 2); dot(58, '#6f8087'); ring(58, '#eef3f4', 5); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.strokeStyle = '#dfe7e9'; b.lineWidth = 7; b.beginPath(); b.moveTo(500 + Math.cos(a) * 16, 472 + Math.sin(a) * 16); b.lineTo(500 + Math.cos(a) * 46, 472 + Math.sin(a) * 46); b.stroke(); }
  b.fillStyle = '#8b9ba1'; b.fillRect(0, 0, 1088, 20); b.fillRect(0, 924, 1088, 20); b.fillRect(0, 0, 14, 944); b.fillStyle = '#e6edef'; for (const x of [170, 500, 830]) for (const y of [0, 924]) b.fillRect(x, y, 84, 20);
  const y = canvas(1104, 944); y.fillStyle = '#c4cfd3'; y.fillRect(0, 0, 1104, 944); y.fillStyle = '#eef3f4'; y.fillRect(0, 0, 100, 944); return blankArt = {spine: s, paper: w, front: w, back: b, inlay: y, inside: w};
}
async function takeBlank() {
  if (st.disc) { S.blank = true; return openAdd(true); }
  await run(async () => { const a = await blank(); deck.setArt(a); S.slot = blankAt; S.pull = S.lid = S.fly = S.flip = S.spin = 0; S.plain = S.out = held = true; sound('pull'); setTimeout(() => sound('put'), calm ? 0 : 1060); await tween('pull', 1, 1200); await lidTo(1); }); if (held) openAdd(true);
}
const tuck = () => { if (!held) return; held = false; return run(async () => { await lidTo(0); await tween('pull', 0, 1100); S.out = S.plain = false; }); };
/* A CD in the cabinet shows little more than its spine: small pictures do, and the big ones are made again when it is picked up. A hundred full sets would fill the memory */
async function mini(d) { const a = await art(d), small = (c, w, h) => { const g = canvas(w, h); g.imageSmoothingQuality = 'high'; g.drawImage(c.canvas, 0, 0, w, h); return g; }; d.mini = {lite: true, front: small(a.front, 304, 300), back: small(a.back, 352, 306), spine: a.spine}; if (d !== st.disc && d !== st.view) d.art = null; return d.mini; }
let racking = 0;
async function racks() {
  const me = ++racking; settleIn(); const b = await blank(), l = discs.filter(d => placed.has(d.id)), tip = d => [shortName(d), foreign(d) ? singers(d) : d.artist].filter(Boolean).join(' – '), sets = new Map(); await Promise.all(l.filter(d => spot(d) < 24).map(async d => sets.set(d, await art(d)))); for (const d of l) if (!sets.has(d)) sets.set(d, d.mini || await mini(d)); if (me !== racking) return;
  deck.setRack(l.map(d => ({...sets.get(d), id: d.id, at: spot(d), tip: tip(d)})).concat({...b, id: 'blank', at: blankAt, tip: 'Blank CD: add files, a folder, YouTube, or your own mixtape'})); if (st.disc) S.slot = spot(shownCD()); shelf();
}

/* ---------- panel ---------- */
const ICON = {prev: 'M4 4h3v16H4zM20 4v16L8 12z', play: 'M6 3v18l15-9z', pause: 'M5 4h5v16H5zM14 4h5v16h-5z', stop: 'M5 5h14v14H5z', next: 'M17 4h3v16h-3zM4 4v16l12-8z', open: 'M12 4l9 10H3zM3 17h18v3H3z', rand: 'M16 3l5 4-5 4V8h-2.5L7 18H3v-2h3l6.500-10H16zM3 6h4l2 3-1.300 2L6 8H3zM16 13l5 4-5 4v-3h-3.500l-2-3 1.300-2 1.700 3H16z', rep: 'M7 6h10V3l5 5-5 5v-3H7v4H3V6zM17 18H7v3l-5-5 5-5v3h10v-4h4v8z'};
$('keys').innerHTML = [['prev', 'Previous track'], ['toggle', 'Play or pause'], ['stop', 'Stop'], ['next', 'Next track'], ['open', 'Open or close tray'], ['rand', 'Shuffle'], ['rep', 'Repeat']].map(([a, l]) => `<button type="button" id="p-${a}" aria-label="${l}" title="${l}" class="${a === 'toggle' ? 'main' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[a] || ICON.play}"/></svg></button>`).join(''); for (const b of $('keys').children) b.onclick = () => act(b.id.slice(2));
$('toggles').innerHTML = TOG.map(k => `<button class="key" type="button" id="t-${k}">${NAMES[k]}</button>`).join(''); TOG.forEach(k => { $('t-' + k).onclick = () => toggle(k); });
$('knobs').innerHTML = ['pre', 'bass', 'treb', 'bal', 'width', 'comp', 'drive'].map(k => `<label class="sl">${NAMES[k]} <input class="led" id="k-${k}" type="range" min="${k === 'comp' || k === 'drive' ? 0 : -1}" max="1" step="any"><output id="o-${k}"></output></label>`).join(''); for (const r of $('knobs').querySelectorAll('input')) bind(r.id.slice(2), r);
$('preset').append(...[...Object.keys(PRESETS), 'Custom'].map(p => node('option', {value: p, textContent: p}))); $('preset').onchange = e => preset(e.target.value);
for (const [id, k, lo, hi] of [['s-db', 'db', .1, 6], ['s-pc', 'pc', 1, 20]]) { const r = $(id); r.value = STEP[k]; r.onchange = () => { const v = +r.value; STEP[k] = v ? clamp(k === 'pc' ? Math.round(v) : Math.round(v * 10) / 10, lo, hi) : k === 'db' ? .5 : 2; r.value = STEP[k]; store.set('step' + k, STEP[k]); chips(); }; }
const chips = () => { for (const b of $('chips').children) b.setAttribute('aria-pressed', +b.dataset.v === STEP.db); }; $('chips').innerHTML = [.1, .5, 1, 3].map(v => `<button type="button" data-v="${v}">${v} dB</button>`).join(''); for (const b of $('chips').children) b.onclick = () => { $('s-db').value = b.dataset.v; $('s-db').onchange(); }; chips();
/* Pictures you hang on the walls stay in this browser: they are never sent anywhere */
const WALL = () => caches.open('phleng-wall'), asPicture = async blob => { const u = URL.createObjectURL(blob); try { const i = await img(u), k = Math.min(1, 1400 / Math.max(i.width, i.height)), g = canvas(Math.round(i.width * k), Math.round(i.height * k)); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, g.canvas.width, g.canvas.height); return g; } finally { URL.revokeObjectURL(u); } };
$('wallpic').addEventListener('cancel', () => { tour.did = true; });
$('wallpic').onchange = async e => {
  tour.did = true; // the tour's step is done, also when no picture was chosen
  const f = e.target.files[0], i = +e.target.dataset.i; e.target.value = ''; if (!f) return; let g; try { g = await asPicture(f); } catch { return say('That picture can’t be read. Use a JPEG or PNG. iPhone HEIC photos need converting first.', 8000); }
  deck.hang(i, g); sound('seat'); try { const b = await new Promise(r => g.canvas.toBlob(r, 'image/jpeg', .92)); await (await WALL()).put('wall-' + i, new Response(b)); } catch { say('It hangs there now, but the browser had no room to remember it.', 6000); }
};
if (window.caches) WALL().then(async c => { for (const i of [0, 1, 2, 3]) { const r = await c.match('wall-' + i); if (r) deck.hang(i, await asPicture(await r.blob())); } }).catch(() => {});
let roomId = store.get('room2', 'modern'); if (!(roomId in ROOMS)) roomId = 'modern'; // the rooms of version 1.0 are gone
function paintRoom() { deck.setRoom(roomId); for (const b of $('rooms').children) b.setAttribute('aria-pressed', b.dataset.r === roomId); $('roomname').textContent = ROOMS[roomId].name; }
$('rooms').innerHTML = Object.entries(ROOMS).map(([k, r]) => `<button type="button" data-r="${k}">${r.name}</button>`).join(''); for (const b of $('rooms').children) b.onclick = () => { roomId = b.dataset.r; store.set('room2', roomId); paintRoom(); $('rooms').hidePopover?.(); };
let shotId = store.get('shot', 'normal'); if (!(shotId in SHOTS)) shotId = 'normal'; deck.setShot(shotId, true); const paintShot = () => { $('shotname').textContent = SHOTS[shotId].name; }; paintShot();
function useShot(id) { shotId = id; store.set('shot', id); paintShot(); deck.setShot(id); }
function nextShot() { if (S.near) return; const l = Object.keys(SHOTS); useShot(l[(l.indexOf(shotId) + 1) % l.length]); } $('shotbtn').onclick = nextShot;
function open(v) { vKey = sKey = ''; $('app').classList.toggle('closed', !v); bar(); }
function panel() {
  const D = shownCD(); $('monitor').hidden = !(D && src() === yt); if (!D) return; $('title').textContent = nameOf(D); $('sub').textContent = [codeOf(D), singers(D) || D.artist].filter(Boolean).join('  ·  ');
  $('list').replaceChildren(...D.tracks.map((t, i) => { const len = t.d || (D.tracks[i + 1]?.s ?? D.len) - t.s; return node('li', {}, node('button', {type: 'button', onclick: () => { if (!st.view) return playTrack(i); st.vi = i; facts(); say('Press Play this instead to change to this song', 5000); }}, node('i', {textContent: i + 1}), node('span', {}, t.title, ...(t.artist && t.artist !== D.artist ? [node('small', {textContent: t.artist})] : [])), node('i', {textContent: len > 0 ? mmss(len) : ''})), ...(D.kind === 'yt' ? [node('button', {type: 'button', className: 'love', textContent: loved(D, i) ? '♥' : '♡', ariaPressed: String(loved(D, i)), ariaLabel: `Save to my CD: ${t.title}`, title: loved(D, i) ? 'Take off my CD' : 'Save to my CD', onclick: () => love(D, i)})] : [])); }));
  $('guess').hidden = !D.guess; $('ytlink').hidden = !D.yt; $('mixadd').hidden = !(D.list || (D.kind === 'yt' && D.tracks.length === 1)); $('mixadd').textContent = D.mix ? 'Change the mixtape' : 'Add songs to this CD'; $('edit').hidden = !!D.list || (D.kind === 'file' && D.files.length > 1); $('fxnote').textContent = st.disc.kind === 'yt' ? (live.on ? 'YouTube’s sound is running through these controls. ' + (live.win.desk ? 'It comes out of this PC directly.' : 'Keep the small sound window open.') : live.can ? 'YouTube is playing on its own. Press Share when a CD starts to use these controls on it.' : 'YouTube only allows volume here. The rest works with your audio files.') : 'Everything here changes the sound of your files as they play. The files themselves stay as they are.'; $('del').textContent = 'Remove from the box'; $('f-edit').value = D.guess ? D.tracks.map(t => `${mmss(t.s)} ${t.title}${t.artist ? ` (${t.artist})` : ''}`).join('\n') : ''; facts();
}
function facts() {
  const D = shownCD(), v = st.view, at = v ? st.vi : st.i; if (!D) return; $('now').hidden = !v; if (v) $('now').textContent = `${st.mode === 'pause' ? 'Paused' : st.mode === 'play' ? 'Now playing' : 'In the player'}: ${[...new Set([st.disc.tracks[st.i]?.title, nameOf(st.disc)])].filter(Boolean).join('  ·  ')}`; const t = D.tracks[Math.max(0, at)] || {}, rows = [['Composer', t.composer || D.composer], ['Arranger', D.arranger], [D.kind === 'yt' ? 'Uploaded' : 'Date', fmtDate(D.kind === 'yt' ? D.date : t.date || D.date)], ['Genre', D.genre], ['Label', D.label], ['Channel', D.channel], ['Quality', D.kind === 'yt' ? 'YouTube stream' : t.q || D.q], ['Length', D.len ? `${D.tracks.length} ${D.tracks.length === 1 ? 'track' : 'tracks'}, ${mmss(D.len)}` : '']].filter(r => r[1]);
  $('facts').replaceChildren(...rows.flatMap(([k, v]) => [node('dt', {textContent: k}), node('dd', {textContent: v})])); [...$('list').children].forEach((li, i) => li.firstChild.setAttribute('aria-current', i === at && st.loc === 'in')); if (D.yt) $('ytlink').href = D.list ? `https://www.youtube.com/watch?v=${t.v || D.yt}${D.mix ? '' : '&list=' + D.list}` : `https://www.youtube.com/watch?v=${D.yt}&t=${Math.floor(t.s || 0)}s`;
}
function bar() { // the few buttons under the hi-fi follow what is in your hands
  const B = S.near ? [['play1', 'Play this CD', 1], ['lid', S.lid > .5 ? 'Close the case' : 'Open the case'], ['look', 'Put it down']].slice(st.loc === 'in' && !st.view ? 1 : 0) : {none: [['insert', 'Insert CD', 1]], case: [['play1', 'Play this CD', 1], ['lid', S.lid > .5 ? 'Close the case' : 'Open the case'], ['back', 'Put it back']], tray: [['play1', 'Play this CD', 1], ['disc', 'Back in its case']], in: [['back', 'Eject CD', 1], ...(st.disc?.kind === 'yt' ? [['fav', loved(st.disc, st.i) ? '♥ Saved' : '♡ Save']] : [])]}[st.view ? 'case' : st.loc].concat(st.disc && st.loc !== 'none' && !S.near ? [['look', 'Read the back']] : []).concat(st.disc && !S.near ? [['info', $('app').classList.contains('closed') ? 'Show panel' : 'Hide panel']] : []);
  if (st.view) B.find(b => b[0] === 'play1')[1] = 'Play this instead'; $('bar').replaceChildren(...B.map(([a, l, m]) => node('button', {type: 'button', id: 'b-' + a, textContent: l, className: m ? 'main' : '', disabled: st.busy && a !== 'info' && a !== 'fav', onclick: () => { if (a !== 'info') amp(); act(a); }})));
}
function shelf() { $('shelfbox').hidden = !discs.length; $('shelf').replaceChildren(...discs.map(d => { const a = node('span', {className: 'art'}); const f = d.art?.front || d.mini?.front; if (f) { const g = canvas(184, 164); g.drawImage(f.canvas, 0, 0, 184, 164); a.append(g.canvas); } return node('button', {type: 'button', title: 'Alt and an arrow key moves this CD on the shelf', onkeydown: e => { const n = e.altKey && {ArrowLeft: -1, ArrowRight: 1}[e.key], i = discs.indexOf(d); if (!n || !discs[i + n]) return; e.preventDefault(); const l = discs.map(x => x.id); l.splice(i + n, 0, l.splice(i, 1)[0]); arrange(l); racks(); $('shelf').children[i + n]?.focus(); }, onclick: async () => { amp(); $('dlg').close(); if (d.kind === 'yt') liveSound(d.yt); if (await choose(d, true)) playTrack(0); }}, a, node('b', {textContent: d.title})); })); }
$('seek').oninput = e => { const p = src()?.pos(); if (p && (st.mode === 'play' || st.mode === 'pause')) src().seek(p.i, e.target.value / 1000 * p.d); };
bind('vol', $('vol')); $('hide').onclick = () => open(false);
$('apply').onclick = async () => { const D = shownCD(), t = parseTracks($('f-edit').value), c = parseCredits($('f-edit').value); if (!t.length) { $('editerr').textContent = 'No times found. Each line needs one, such as 03:59 Song name.'; return; } $('editerr').textContent = ''; D.tracks = t; delete D.guess; D.songs = 1; Object.assign(D, c); if (st.view) st.vi = -1; else st.i = 0; await save(D); panel(); };
$('studyskip').onclick = () => { const D = st.disc; live.study = false; if (D) { D.studied = 9; save(D); } $('study').hidden = true; $('app').classList.remove('studying'); };
/* Your own scan or phone photo: drag the four corners onto the cover's corners and it is pulled straight */
const SIDES = {cover: ['Front cover', 760, 750], backPic: ['Back cover', 880, 764], discPic: ['Disc', 640, 640]}; let shot = null;
const pickPhoto = key => { $('photo').dataset.side = key; $('photo').click(); }; $('newcover').onclick = () => pickPhoto('cover'); $('newback').onclick = () => pickPhoto('backPic'); $('newdisc').onclick = () => pickPhoto('discPic');
$('photo').onchange = async e => {
  const f = e.target.files[0], key = e.target.dataset.side, u = f && URL.createObjectURL(f); e.target.value = ''; if (!f || !st.disc) return;
  try { const im = await img(u), k = Math.min(1, 1800 / Math.max(im.width, im.height)), g = canvas(Math.round(im.width * k), Math.round(im.height * k), true); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, g.canvas.width, g.canvas.height); shot = {g, key, disc: shownCD()}; } catch { return say('That picture can’t be read. Use a JPEG or PNG. iPhone HEIC photos need converting first.', 8000); } finally { URL.revokeObjectURL(u); }
  $('croph').textContent = SIDES[key][0]; $('crophelp').textContent = key === 'discPic' ? 'Drag the four corners so the disc just touches every side of the frame. The picture below shows the result.' : 'Drag the four corners onto the corners of the cover. The picture below shows the result.'; frameShot(); $('cropdlg').showModal();
};
function frameShot() { // a picture that already has the cover's shape starts uncropped
  const {width: w, height: h} = shot.g.canvas, [, a, b] = SIDES[shot.key], m = Math.abs(w / h / (a / b) - 1) < .08 ? 0 : .1; shot.data = shot.g.getImageData(0, 0, w, h).data; shot.pts = [[m, m], [1 - m, m], [1 - m, 1 - m], [m, 1 - m]];
  const o = $('cropout'); o.width = 264; o.height = Math.round(264 * b / a); const c = $('cropview'); c.width = w; c.height = h; c.getContext('2d').drawImage(shot.g.canvas, 0, 0); $('cropbox').style.cssText = `aspect-ratio:${w}/${h};width:min(100%,${(38 * w / h).toFixed(1)}vh)`; corners();
}
function corners() { shot.pts.forEach(([x, y], i) => { const b = $('cropbox').querySelectorAll('button')[i]; b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; }); $('cropline').setAttribute('points', shot.pts.map(p => p.map(v => v * 100).join()).join(' ')); straighten($('cropout').getContext('2d')); }
function straighten(out) { // perspective: maps the output rectangle onto the four corners in the photo
  const W = out.canvas.width, H = out.canvas.height, w = shot.g.canvas.width, h = shot.g.canvas.height, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = shot.pts.map(([x, y]) => [x * (w - 1), y * (h - 1)]), s = shot.data, o = out.createImageData(W, H), d = o.data;
  const ax = x1 - x2, bx = x3 - x2, ay = y1 - y2, by = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, q = ax * by - bx * ay || 1e-9, g = (sx * by - bx * sy) / q, k = (ax * sy - sx * ay) / q, a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  for (let j = 0, n = 0; j < H; j++) for (let i = 0; i < W; i++, n += 4) {
    const u = (i + .5) / W, v = (j + .5) / H, z = g * u + k * v + 1, X = clamp((a * u + b * v + x0) / z, 0, w - 1.001), Y = clamp((c * u + e * v + y0) / z, 0, h - 1.001), l = X | 0, t = Y | 0, fx1 = X - l, fy1 = Y - t, p = (t * w + l) * 4, r = p + w * 4;
    for (let m = 0; m < 3; m++) d[n + m] = (s[p + m] * (1 - fx1) + s[p + 4 + m] * fx1) * (1 - fy1) + (s[r + m] * (1 - fx1) + s[r + 4 + m] * fx1) * fy1; d[n + 3] = 255;
  } out.putImageData(o, 0, 0);
}
[...$('cropbox').querySelectorAll('button')].forEach((b, i) => {
  const to = (x, y) => { shot.pts[i] = [clamp(x, 0, 1), clamp(y, 0, 1)]; corners(); }; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); }; b.onpointermove = e => { if (!b.hasPointerCapture(e.pointerId)) return; const r = $('cropbox').getBoundingClientRect(); to((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  b.onkeydown = e => { const m = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (m) { e.preventDefault(); to(shot.pts[i][0] + m[0] * .003, shot.pts[i][1] + m[1] * .003); } };
});
$('cropturn').onclick = () => { const c = shot.g.canvas, g = canvas(c.height, c.width, true); g.translate(c.height, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); shot.g = g; frameShot(); }; $('cropno').onclick = () => $('cropdlg').close();
$('cropok').onclick = async () => {
  const {key, disc: D} = shot, [name, w, h] = SIDES[key], g = canvas(w, h); straighten(g); D[key] = g.canvas.toDataURL('image/jpeg', .9); (D.mine ??= {})[key] = true; $('cropdlg').close(); await art(D, true); const ok = await save(D); if (shownCD() === D) wear(D); racks(); say(ok ? `${name} changed` : `${name} changed, but the browser had no room to remember it`, 4000);
  if (key !== 'discPic' && shownCD() === D && S.out && !st.busy && st.loc !== 'none') run(async () => { if (st.loc === 'case') await lidTo(0); await tween('flip', key === 'backPic' ? 1 : 0, 650); }); // turn the case to the side that changed
};
$('del').onclick = async e => { if (e.target.textContent !== 'Remove it for good?') { e.target.textContent = 'Remove it for good?'; return; } const D = shownCD(), v = st.view; if (!v) token++; if (!await run(v ? leave : putBack)) return; D.urls?.forEach(u => URL.revokeObjectURL(u)); discs = discs.filter(d => d !== D); try { await db.del(D.id); } catch { /* memory only */ } if (D.id === 'rhm257') store.set('nofather', true); racks(); };

/* ---------- insert a CD ---------- */
const TAGS = 'https://cdn.jsdelivr.net/npm/music-metadata@11.9.0/+esm';
function openAdd(blank) { import(TAGS).catch(() => {}); blank = blank === true; $('dlg').classList.toggle('side', blank); $('dh').textContent = blank ? 'Fill the blank CD' : 'Insert a CD'; $('shelfbox').hidden = blank; if (!blank) $('shelfbox').hidden = !discs.length; $('err').textContent = ''; $('ytform').hidden = true; $('pick').hidden = false; $('ytoff').hidden = yt.ok || !yt.checked; $('c-yt').disabled = $('c-mix').disabled = !yt.ok && !!yt.checked; $('dlg').showModal(); }
$('cancel').onclick = () => $('dlg').close(); $('c-file').onclick = () => $('files').click(); $('c-dir').onclick = () => $('folder').click(); $('c-dir').hidden = !('webkitdirectory' in $('folder')) || /Mobi/.test(navigator.userAgent); $('dlg').addEventListener('close', () => { S.blank = false; tuck(); }); $('c-yt').onclick = () => { $('pick').hidden = true; $('ytform').hidden = false; $('f-url').focus(); }; $('ytback').onclick = () => { $('pick').hidden = false; $('ytform').hidden = true; };
async function addDisc(d) { navigator.storage?.persist?.().catch(() => {}); discs.push(d); const big = d.kind === 'file', saved = save(d), ok = big || await saved; if (big) saved.then(k => { if (!k) say('This CD plays now, but the browser had no room to remember it.', 9000); }); await racks();
  if (held) { held = false; $('dlg').close(); await run(async () => { await lidTo(0); await art(d); wear(d); S.plain = false; S.slot = spot(d); st.disc = d; st.i = 0; bag = null; st.loc = 'case'; if (d.yt) yt.cue(d.yt); panel(); open(true); }); } // the blank in your hands is now this CD
  else { $('dlg').close(); if (!await choose(d, true)) return; }
  if (!ok) say('This CD plays now, but the browser had no room to remember it.', 7000); else readThenPlay(d); }
async function readThenPlay(d) { const me = token; if (d.kind === 'yt' && !d.songs) songsFor(d).then(ok => ok && art(d, true).then(() => { if (shownCD() === d) { wear(d); panel(); } racks(); })).catch(e => console.warn(e)); if (d.kind === 'yt') { await live.wait; if (me === token) await study(); } if (me === token && st.disc === d) playTrack(0); }
let taking = false;
async function addFiles(l, folder = '') {
  if (!l.length || taking) return; if (st.busy) return say('One moment, still moving', 1500); amp(); taking = true; $('err').textContent = ''; for (const b of $('pick').querySelectorAll('button')) b.disabled = true;
  try {
    const d = await readFiles([...l], folder), n = d.missed.length; st.msgT = 0; $('say').textContent = ''; await addDisc(d);
    if (n) say(`${n === 1 ? `“${d.missed[0]}” was` : `${n} files were`} left out: this browser can’t play ${n === 1 ? 'it' : 'them'}.`, 9000);
  } catch (e) { const m = typeof e === 'string' ? e : 'Those files couldn’t be read.'; if ($('dlg').open) $('err').textContent = m; say(m); }
  finally { taking = false; reading(0, 0); for (const b of $('pick').querySelectorAll('button')) b.disabled = false; $('c-yt').disabled = $('c-mix').disabled = !yt.ok && !!yt.checked; }
}
$('files').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; addFiles(l); };
$('folder').onchange = e => { const l = [...e.target.files]; e.target.value = ''; if (!l.length) return; addFiles(l, l[0].webkitRelativePath.split('/')[0]); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', async e => { // files, or a whole folder
  e.preventDefault(); const files = [...e.dataTransfer.files], dir = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).find(x => x?.isDirectory); if (!dir) return addFiles(files);
  const all = [], walk = async d => { const r = d.createReader(); for (;;) { const l = await new Promise((ok, no) => r.readEntries(ok, no)); if (!l.length) return; for (const x of l) if (x.isDirectory) await walk(x); else { const f = await new Promise((ok, no) => x.file(ok, no)); f.at = x.fullPath; all.push(f); } } };
  try { await walk(dir); addFiles(all, dir.name); } catch { say('That folder couldn’t be read. Try the blank CD in the box.'); }
});
const lookList = async id => { try { const r = await fetch('api/yt?list=' + id); return r.ok ? await r.json() : null; } catch { return null; } };
async function addList(list, first) { // a playlist: one CD, every video a song
  const had = discs.find(d => d.list === list); if (had) { liveSound(had.yt); $('dlg').close(); await tuck(); if (await choose(had, true)) readThenPlay(had); return true; }
  liveSound(first || yt.id); $('ytgo').disabled = true; $('ytgo').textContent = 'Reading the playlist…'; const n = await lookList(list); $('ytgo').disabled = false; $('ytgo').textContent = 'Insert this CD'; if (!n?.songs?.length) return false; if (!live.on) live.asked = n.songs[0].v;
  const by = {}; for (const s of n.songs) { const a = s.author.replace(/\s*-\s*Topic$/, ''); by[a] = (by[a] || 0) + 1; } const most = Object.keys(by).sort((a, b) => by[b] - by[a])[0], one = by[most] > n.songs.length * .6 ? most : '', kh = KHM.test(n.title + n.songs[0].title), who = kh ? '' : albumName(n.title, one).artist || one;
  $('f-url').value = $('f-tracks').value = ''; await addDisc({id: 'd' + Date.now(), kind: 'yt', yt: n.songs[0].v, list, title: n.title || 'YouTube playlist', artist: who || n.author, channel: who ? one : n.author, date: '', len: n.songs.reduce((a, s) => a + s.len, 0), songs: 1, tracks: n.songs.map(s => ({s: 0, v: s.v, d: s.len, title: kh ? s.title : songName(s.title, who), artist: !who && !kh ? s.author.replace(/\s*-\s*Topic$/, '') : ''}))}); return true;
}
$('ytform').onsubmit = async e => {
  e.preventDefault(); const u = $('f-url').value.trim(); if (videoIds(u).length > 1) { $('f-url').value = ''; openMix(); return mixAdd(u); } const list = u.match(/[?&]list=((?!RD|WL|LL)[\w-]{12,64})/)?.[1], id = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] || u.match(/^[\w-]{11}$/)?.[0]; if (!id && !list) { $('err').textContent = 'That isn’t a YouTube video or playlist link. Copy it from the address bar or the Share button.'; return; }
  if (st.busy) { $('err').textContent = 'The machine is still moving. Try again in a moment.'; return; } amp(); $('err').textContent = ''; if (list && await addList(list, id)) return; if (!id) { $('err').textContent = 'That playlist couldn’t be read. It has to be public or unlisted, not private.'; return; } const had = discs.find(d => d.yt === id && !d.list); if (had) { liveSound(id); $('dlg').close(); await tuck(); if (await choose(had, true)) readThenPlay(had); return; }
  liveSound(id); $('err').textContent = ''; $('ytgo').disabled = true; const n = await lookup(id); $('ytgo').disabled = false;
  const text = $('f-tracks').value.trim() || n.description || '', t = parseTracks(text), c = parseCredits(text), f = foreign({kind: 'yt', title: n.title || '', channel: n.author, tracks: t}); bareSongs(t, f?.artist); $('f-url').value = $('f-tracks').value = '';
  addDisc({id: 'd' + Date.now(), kind: 'yt', yt: id, title: n.title || 'YouTube disc', auto: !n.title, artist: n.author || '', channel: n.author || '', date: n.date || '', len: n.length || 0, ...c, ...(t.length > 1 && {songs: 1}), tracks: t.length > 1 ? t : [{s: 0, title: f?.title || n.title || 'Full set', artist: ''}]});
};
/* ---------- the mixtape: songs from YouTube, one after another, burned onto one CD ---------- */
const songKey = s => s.v + '@' + Math.round(s.s || 0), songTrack = s => ({s: s.s || 0, ...(s.e && {e: s.e}), v: s.v, d: s.d || 0, title: s.title, artist: s.artist || ''});
const mix = {d: null, songs: []}, MIXMAX = 100, minutes = l => l.reduce((a, s) => a + (s.d || 0), 0);
function openMix(d = null) { // a new one goes on where it was left; an existing CD opens with its songs
  mix.d = d; const old = store.get('mixdraft', {}); mix.songs = d ? d.tracks.map(t => ({v: t.v || d.yt, s: t.s || 0, e: t.e, title: t.title, artist: t.artist || '', d: t.d || (d.tracks.length === 1 ? d.len : 0)})) : (old.songs || []).filter(s => s.title); $('mixname').value = d ? nameOf(d) : old.title || '';
  $('mixh').textContent = d ? (d.mix ? 'Change the mixtape' : 'Add songs to this CD') : 'Make a mixtape'; $('mixgo').textContent = d ? 'Burn it again' : 'Burn this CD'; $('mixerr').textContent = $('mixurl').value = ''; drawMix(); $('mix').showModal(); $('mixurl').focus();
}
function drawMix(focus) {
  const l = mix.songs, t = minutes(l), busy = l.some(s => s.wait), move = (i, n) => { l.splice(i + n, 0, l.splice(i, 1)[0]); drawMix([i + n, n]); };
  $('mixlist').replaceChildren(...l.map((s, i) => { const b = (text, label, on, off) => node('button', {type: 'button', textContent: text, ariaLabel: `${label}: ${s.title || 'song'}`, title: label, onclick: on, disabled: off}); return node('li', {className: s.wait ? 'wait' : ''}, node('i', {textContent: i + 1}), node('img', {src: `https://i.ytimg.com/vi/${s.v}/mqdefault.jpg`, alt: '', width: 64, height: 36}), node('span', {}, s.wait ? 'Finding the song…' : s.title, node('small', {textContent: s.wait ? '' : [s.artist, s.d ? mmss(s.d) : ''].filter(Boolean).join('  ·  ')})), b('↑', 'Move up', () => move(i, -1), !i), b('↓', 'Move down', () => move(i, 1), i === l.length - 1), b('✕', 'Take off', () => { l.splice(i, 1); drawMix(); })); }));
  if (focus) { const row = $('mixlist').children[focus[0]].querySelectorAll('button'), b = row[focus[1] < 0 ? 0 : 1]; (b.disabled ? row[focus[1] < 0 ? 1 : 0] : b).focus(); }
  $('mixdisc').style.setProperty('--full', Math.min(1, t / 4800)); $('mixlen').textContent = l.length ? `${l.length} ${l.length === 1 ? 'song' : 'songs'}, ${mmss(t)}${t > 4800 ? '. A real CD holds 80 minutes, yours can hold more.' : ' of 80 minutes'}` : 'An empty CD. Paste your first song.'; $('mixgo').disabled = !l.length || busy; if (!mix.d) store.set('mixdraft', {title: $('mixname').value, songs: l.filter(s => !s.wait)});
}
async function mixAdd(text) { // links are taken the moment they are pasted, so the next one can follow at once
  const err = t => { $('mixerr').textContent = t; }, l = mix.songs, list = text.match(/playlist\?(?:\S*&)?list=((?!RD|WL|LL)[\w-]{12,64})/)?.[1]; let ids = videoIds(text); if (!ids.length && !list) return false; $('mixurl').value = ''; err('');
  if (list) { err('Reading the playlist…'); const n = await lookList(list); if (mix.songs !== l) return true; if (!n?.songs?.length) { err('That playlist couldn’t be read. It has to be public or unlisted.'); return true; } err(''); for (const s of n.songs) if (l.length < MIXMAX && !l.some(x => songKey(x) === songKey({v: s.v}))) l.push({v: s.v, d: s.len, ...songOf(s.title, s.author)}); drawMix(); return true; }
  const fresh = ids.filter(v => !l.some(s => songKey(s) === songKey({v}))); if (!fresh.length) { err('That song is already on this CD.'); return true; } if (l.length + fresh.length > MIXMAX) { err(`A mixtape holds up to ${MIXMAX} songs.`); return true; }
  const added = fresh.map(v => ({v, title: '', artist: '', d: 0, wait: true})); l.push(...added); drawMix(); $('mixlist').lastChild.scrollIntoView({block: 'nearest'});
  await Promise.all(added.map(async s => { let n = {}; try { const r = await fetch('api/yt?id=' + s.v); if (r.ok) n = await r.json(); } catch { /* told below */ } delete s.wait; if (n.title) Object.assign(s, songOf(n.title, n.author), {d: n.length || 0}); else { l.splice(l.indexOf(s), 1); if (mix.songs === l) err('That song couldn’t be found. Check the link, or that the video is public.'); } if (mix.songs === l) drawMix(); })); return true;
}
$('mixurl').oninput = () => { $('mixerr').textContent = ''; mixAdd($('mixurl').value); }; $('mixname').oninput = () => drawMix(); $('c-mix').onclick = () => openMix(); $('mixadd').onclick = () => openMix(shownCD()); $('mixclose').onclick = () => $('mix').close();
$('mixform').onsubmit = async e => {
  e.preventDefault(); const l = mix.songs, D = mix.d; if ($('mixurl').value.trim()) { $('mixerr').textContent = 'That isn’t a YouTube song link. Copy it from the address bar or the Share button.'; return; } if (!l.length || l.some(s => s.wait)) return; if (st.busy) { $('mixerr').textContent = 'The machine is still moving. Try again in a moment.'; return; } amp();
  const d = burned($('mixname').value.trim() || 'My mixtape', l.map(songTrack));
  if (!D) { liveSound(d.yt); $('mix').close(); store.set('mixdraft', {}); return addDisc({id: 'd' + Date.now(), ...d}); }
  $('mix').close(); await burnAgain(D, d); say('Your mixtape is burned', 4000);
};
const burned = (title, tracks) => ({kind: 'yt', yt: tracks[0].v, list: 'mix', mix: 1, title, artist: '', channel: '', date: '', len: minutes(tracks), songs: 1, looked: LOOKED, studied: 9, tracks});
async function burnAgain(D, d) { // new songs on a CD that may be playing: the song goes on, or the next one starts when it was taken off
  const t = D.tracks[st.i], playing = st.disc === D && st.loc === 'in' && t ? songKey({v: t.v || D.yt, s: t.s}) : '', wasOn = st.mode === 'play', wasAt = st.i; if (!D.mix && !D.mine?.cover) { delete D.cover; delete D.backPic; } for (const k of ['auto', 'composer', 'arranger', 'label', 'genre', 'album', 'guess']) delete D[k]; Object.assign(D, d);
  if (st.disc === D) { const i = d.tracks.findIndex(t => songKey(t) === playing); bag = null; st.i = Math.max(0, i); if (playing && i < 0) { if (wasOn) playTrack(Math.min(wasAt, d.tracks.length - 1)); else { yt.stop(); st.mode = 'stop'; } } } if (st.view === D) st.vi = -1; await save(D); await art(D, true); if (shownCD() === D) wear(D); panel(); racks();
}
/* A heart saves the song onto your own CD, My favourites, which is made with the first one. Out of a long album video only that song is taken */
const songFrom = (D, i) => { const t = D.tracks[i], s = t.s || 0, len = t.d || (D.tracks[i + 1]?.s ?? D.len) - s, part = !D.list && D.tracks.length > 1 && len > 0; return {v: t.v || D.yt, s, ...(t.e ? {e: t.e} : part ? {e: s + len} : {}), d: Math.max(0, Math.round(len) || 0), title: t.title, artist: t.artist || singers(D)}; };
const favCD = () => discs.find(d => d.fav), loved = (D, i) => D?.kind === 'yt' && !!D.tracks[i] && !!favCD()?.tracks.some(t => songKey(t) === songKey({v: D.tracks[i].v || D.yt, s: D.tracks[i].s}));
async function love(D, i) {
  if (!D?.tracks[i]) return say('Play a CD first, then save the songs you love'); if (D.kind !== 'yt') return say('Only songs from YouTube can be saved on this CD for now', 5000); tour.did = true; const F = favCD(), s = songTrack(songFrom(D, i)), left = F?.tracks.filter(t => songKey(t) !== songKey(s)); sound('seat');
  if (!F) { const n = {id: 'd' + Date.now(), fav: 1, ...burned('My favourites', [s])}; discs.push(n); say('Saved! A new CD, My favourites, is in your box', 6000); panel(); bar(); if (!await save(n)) say('It is saved for now, but the browser had no room to remember it.', 7000); return racks(); }
  if (left.length === F.tracks.length) { if (left.length >= MIXMAX) return say(`${F.title} is full: ${MIXMAX} songs`); const done = burnAgain(F, burned(F.title, [...F.tracks, s])); say(`Saved on ${F.title}, song ${F.tracks.length}`, 4000); panel(); bar(); return done; }
  if (left.length) { const done = burnAgain(F, burned(F.title, left)); say(`Taken off ${F.title}`, 3000); panel(); bar(); return done; }
  if (F === st.disc || F === st.view) return say('This is its only song. To remove the CD, use Remove from the box', 6000); discs = discs.filter(d => d !== F); say(`Taken off ${F.title}`, 3000); panel(); bar(); try { await db.del(F.id); } catch { /* memory only */ } racks();
}
const FIELDS = ['f-url', 'f-tracks', 'f-edit'];
window.claude?.hot?.snapshot?.(() => FIELDS.map(i => $(i).value)); window.claude?.hot?.ready?.(d => { if (Array.isArray(d)) FIELDS.forEach((i, k) => { $(i).value = d[k] || ''; }); });

/* ---------- the welcome and the tour ---------- */
/* Every step waits until you have really done it, in the room itself. Doing something further on skips what it makes needless */
const tour = {i: -1, from: 0, pulled: 0, next: 0, did: false}, slotName = () => 'slot:' + (discs.find(d => d.id === FATHER.id) || discs[0])?.id;
const STEPS = [
  {h: 'Take out a CD', t: 'Click the CD with the ring around it.', at: slotName, ok: () => S.out && st.disc && !st.busy},
  {h: 'Pick it up', t: 'Click the case to hold it in your hands.', at: () => 'case', ok: () => S.near > .9},
  {h: 'Turn it around', t: () => FINGER ? 'Drag across the case to see the back. Pinch to look closer.' : 'Drag across the case to see the back. Scroll to look closer.', need: () => S.near, ok: () => tour.pulled > 160},
  {h: 'Open the case', t: 'Click the case, or press Open the case.', css: 'lid', ok: () => S.lid > .9},
  {h: 'Play it', t: () => live.can ? 'Press Play this CD. If your browser asks, press Share: then the lights and speakers move with the music.' : 'Press Play this CD, and watch the disc go in.', css: 'play1', ok: () => st.loc === 'in' && st.mode === 'play' && !st.busy},
  {h: 'Turn it up', t: () => (live.on && !live.win.desk ? 'Keep the small sound window open: the music comes out of it. ' : '') + 'Drag the big volume knob up or down.', at: () => 'vol', begin: () => { tour.from = st.vol; }, ok: () => Math.abs(st.vol - tour.from) > .05},
  {h: 'Save a song you love', t: 'Press ♡ Save at the bottom. It goes on your own CD, My favourites.', css: 'fav', later: 1, ok: () => tour.did},
  {h: 'Look around the room', t: 'Drag an empty part of the room to the side.', begin: () => { tour.from = deck.angle(); }, ok: () => Math.abs(deck.angle() - tour.from) > .12},
  {h: 'Change the camera', t: () => `Press the camera button${FINGER ? '' : ', or V,'} to see it close, normal or wide.`, css: 'shot', begin: () => { tour.from = shotId; }, ok: () => shotId !== tour.from},
  {h: 'Visit the other room', t: 'Press the button at the top left and choose another room.', css: 'room', begin: () => { tour.from = roomId; }, ok: () => roomId !== tour.from},
  {h: 'Add your own CD', t: 'Two ways: click the blank CD with the ring, or press Insert a CD.', at: () => 'slot:blank', btn: ['Insert a CD', () => openAdd()], ok: () => tour.did && !$('dlg').open && !st.busy},
  {h: 'Hang your own picture', t: 'Click a frame on the wall and choose a photo you like. It stays in your browser, so only you see it.', at: () => [0, 1, 2, 3].map(i => 'frame:' + i).find(n => deck.where(n)), lost: 'Drag the room to the side until you see a frame on the wall.', later: 1, ok: () => tour.did}
], PLAY = 4;
const HELP = 'If you forget something, press the ? button at the top right to take the tour again.';
const fingers = t => FINGER ? t.replace(/\b(c)lick/gi, (_, c) => c === 'C' ? 'Tap' : 'tap') : t;
function tourTo(i) {
  tour.i = i; tour.pulled = 0; tour.next = 0; tour.did = false; const s = STEPS[i], end = i === STEPS.length; $('app').className = $('app').className.replace(/\s*\bt-\w+/g, ''); $('ring').hidden = true; $('tour').hidden = i < 0; $('tour').classList.toggle('done', end); if (i < 0) return;
  $('tourno').textContent = end ? 'END OF TOUR' : `TRACK ${String(i + 1).padStart(2, '0')}/${String(STEPS.length).padStart(2, '0')}`; $('tourbar').style.width = i / STEPS.length * 100 + '%'; $('tourskip').textContent = end ? 'Close' : 'Skip the tour';
  $('tourh').textContent = end ? 'Now it’s your deck' : s.h; $('tourt').textContent = fingers(end ? `Enjoy your music! ${HELP}` : typeof s.t === 'function' ? s.t() : s.t);
  const b = end ? [['Done', () => tourTo(-1)]] : s.btn ? [s.btn, ['Not now', () => tourTo(i + 1)]] : s.later ? [['Not now', () => tourTo(i + 1)]] : []; $('tourbtns').replaceChildren(...b.map(([textContent, onclick], k) => node('button', {type: 'button', textContent, onclick, className: k || s?.later ? '' : 'main'})));
  if (end) { $('tourbar').style.width = '100%'; $('app').classList.add('t-help'); return; }
  if (s.at && shotId === 'wide') useShot('normal'); // from far away the thing to touch is too small, or behind this card
  s.begin?.(); if (s.css) $('app').classList.add('t-' + s.css);
}
function tourTick() {
  const s = STEPS[tour.i]; if (!s) return; const now = performance.now(), ring = $('ring');
  if (tour.next) { if (now > tour.next) tourTo(tour.i + 1); return; }
  if (tour.i < PLAY && STEPS[PLAY].ok()) return tourTo(PLAY + 1); if (tour.i > 0 && tour.i <= PLAY && st.loc === 'none' && !st.busy) return tourTo(0); if (s.need && !s.need() && !st.busy) return tourTo(1);
  if (s.ok()) { tour.next = now + 900; ring.hidden = true; $('tour').classList.add('done'); $('tourbar').style.width = (tour.i + 1) / STEPS.length * 100 + '%'; sound('seat'); return; }
  if ($('dlg').open) tour.did = true; const p = s.at && !st.busy && deck.where(s.at()); ring.hidden = !p; if (s.lost && !st.busy) { const t = fingers(p ? s.t : s.lost); if ($('tourt').textContent !== t) $('tourt').textContent = t; } if (p) { const z = clamp(p[2] * 2.1, 54, 150); ring.style.width = ring.style.height = z + 'px'; ring.style.translate = `${p[0] - z / 2}px ${p[1] - z / 2}px`; }
}
const startTour = () => { store.set('toured', true); $('hello').close(); amp(); tourTo(0); }, leaveTour = () => { store.set('toured', true); say(HELP, 8000); };
$('hellogo').onclick = startTour; $('hello').addEventListener('close', () => store.set('toured', true)); $('hellono').onclick = () => { $('hello').close(); leaveTour(); }; $('tourskip').onclick = () => { const end = tour.i === STEPS.length; tourTo(-1); if (!end) leaveTour(); }; $('tourbtn').onclick = () => tour.i < 0 ? $('hello').showModal() : tourTo(-1);
$('stage').addEventListener('pointermove', e => { if (e.buttons) tour.pulled += Math.abs(e.movementX) + Math.abs(e.movementY); }, true);
setInterval(tourTick, 120);

/* ---------- keyboard and frame loop ---------- */
addEventListener('keydown', e => {
  if (live.study || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || (e.key === ' ' && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName))) return;
  if (S.near && (/^(Escape|Enter|r)$|^Arrow|^[+=-]$/i.test(e.key)) && !(e.key === 'Enter' && /^(BUTTON|A)$/.test(e.target.tagName))) { e.preventDefault(); const t = {ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.25], ArrowDown: [0, .25]}[e.key]; return t ? deck.turn(...t) : e.key === 'Escape' ? act('look') : e.key === 'Enter' ? act('case') : /r/i.test(e.key) ? deck.show(false, S.lid > .5) : deck.zoom(e.key === '-' ? .85 : 1.18); }
  const f = {' ': () => act('toggle'), ArrowRight: () => act('next'), ArrowLeft: () => act('prev'), ArrowUp: () => knob('vol', 1, true), ArrowDown: () => knob('vol', -1, true), e: () => act('open'), i: () => act('insert'), r: () => act('rep'), s: () => act('stop'), m: () => act('mute'), z: () => act('rand'), b: () => act('look'), f: () => act('fav'), v: nextShot}[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (f) { e.preventDefault(); if (!e.repeat && !/^Arrow(Up|Down)$/.test(e.key)) press(); f(); }
});
let vKey = '', sKey = '';
function showDisplays(now) { // a display is redrawn, and sent to the graphics card, only when what it shows has changed
  const D = st.disc, s = src(), p = st.mode === 'play' || st.mode === 'pause' ? s?.pos() : null, msg = now < st.msgT && st.msg, eqm = now < st.eqT && st.eqMsg;
  const v = [st.power, st.mode, st.loc, st.i, st.rep, st.rand, st.rem, fx.direct, fx.mute, msg, D?.id, D?.title, D?.tracks.length, p && Math.floor(st.rem ? p.d - p.t : p.t), (st.mode === 'pause' || st.mode === 'play') && now % 1000 > 550, st.open, st.toc, bag?.length, live.on, s?.name, ...meter.map(b => b.at + '/' + b.cap)].join();
  const q = [st.power, fx.eq, fx.pre, fx.bal, fx.preset, fx.eqon, fx.direct, eqm, live.on, s?.name, p && N && (s === fileSrc || live.on) ? N2().toFixed(1) : 0, ...cells.map(b => b.at + '/' + b.cap)].join();
  const a = v !== vKey, b = q !== sKey; if (a) { vKey = v; drawVfd(); } if (a || b) { sKey = q; drawSpec(b); } return a || b;
}
let last = 0, tick = 0, spin = 0, seen = '';
setInterval(() => {
  const p = st.mode === 'play' && !st.busy ? src()?.pos() : null, one = (src() === yt && !st.disc.list) || (src() === fileSrc && !fileSrc.many);
  if (p && performance.now() > follow && st.disc.list && st.disc.tracks[p.i].e && p.t >= p.d - .15 && yt.p.getPlayerState() === 1 && yt.p.getVideoData?.().video_id === yt.id) return ended(); // the saved part of a long video is over
  if (p && performance.now() > follow) { if ((st.rep === 2 || st.rand) && one && p.i === st.i + 1 && p.t < 1.5) return ended(); st.i = p.i; }
  if (yt.ready && st.loc !== 'in' && !yt.p.isMuted?.()) tone();
  const q = st.mode === 'play' || st.mode === 'pause' ? src()?.pos() : null; if (!$('seek').matches(':active')) $('seek').value = q?.d ? q.t / q.d * 1000 : 0; $('tout').textContent = mmss(q?.t); lit();
  const k = [st.i, st.loc, st.mode, st.rep, st.rand, st.disc?.id, st.view?.id].join(); if (k !== seen) { seen = k; facts(); bar(); $('p-toggle').querySelector('path').setAttribute('d', ICON[st.mode === 'play' ? 'pause' : 'play']); $('p-rep').setAttribute('aria-pressed', st.rep > 0); $('p-rand').setAttribute('aria-pressed', st.rand); }
  if (performance.now() > st.msgT && $('say').textContent) $('say').textContent = '';
}, 200);
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const want = !calm && st.loc === 'in' && (st.mode === 'play' || st.mode === 'read') ? 9 : 0; spin += (want - spin) * Math.min(1, dt * (want ? 1.6 : 6)); if (!st.view) S.spin += spin * dt; push(now);
  let changed = false; if (now - tick >= TICK - 2) { tick = now - tick > 200 ? now : tick + TICK; motion(); changed = showDisplays(now); } deck.render(changed); // the light displays run at 30 frames a second
}
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) setInterval(() => fetch('api/ping').catch(() => {}), 60000); // keeps the local helper awake while the deck is open
let shown; bar(); reflect(); requestAnimationFrame(frame);
const fonts = Promise.all(['600 20px "Kantumruy Pro"', '500 20px "Kantumruy Pro"', '700 20px "Kantumruy Pro"', '400 20px Moul', '600 20px "Archivo Narrow"', '700 20px "Archivo Narrow"', '400 20px Michroma'].map(f => document.fonts.load(f, 'Aក'))).catch(() => {});
(async () => {
  try { discs = (await db.all()).filter(d => d.kind !== 'sp').sort((a, b) => a.id < b.id ? -1 : 1); } catch { /* start fresh */ } // 'sp': Spotify CDs, tried once and taken out again
  if (!store.get('moved', false)) store.set('toured', store.get('toured', false)); // only somebody who was never here before gets the welcome
  if (!store.get('moved', false)) { for (const o of store.get('discs', [])) if (!discs.some(d => d.id === o.id)) { const d = {kind: 'yt', artist: o.sub || '', ...o}; discs.push(d); await save(d); } store.set('moved', true); }
  if (!store.get('nofather', false) && !discs.some(d => d.id === FATHER.id)) discs.unshift(FATHER); discs = inOrder(discs, store.get('order', []));
  await Promise.race([fonts, wait(2500)]); deck.paint(); paintRoom(); shown(); await deck.prepare(); $('wait').remove(); await racks(); if (!store.get('toured', true) && !$('dlg').open) $('hello').showModal(); freshen(); fonts.then(() => { deck.paint(); vKey = sKey = ''; });
})();
const shownYet = new Promise(r => { shown = r; }); shownYet.then(() => yt.boot()).then(ok => { if (ok) yt.cue(st.disc?.yt || discs.find(d => d.yt)?.yt || FATHER.yt); panel(); }).catch(() => {}); // the player is made ready ahead of the first CD
