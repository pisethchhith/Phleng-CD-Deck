// Looks up a video’s songs, or reads them off the back cover
import {foreign} from './design.js';
import {canvas} from '../../scene/textures.js';
import {img} from '../files.js';
import {wait, WEB} from '../helpers.js';
import {discs, save} from '../library.js';
import {parseCredits, parseTracks, songName} from '../names.js';
import {panel} from '../panel.js';
import {shownCD} from '../player.js';
import {live} from '../sources.js';
import {st} from '../state.js';
import {art, racks, wear} from './art.js';
import {LOOKED, realCovers, wasCut} from './find-covers.js';

export async function renew(d) {
  // fetches the real covers; true when something changed. Pictures you chose yourself (d.mine) stay
  if (!WEB || !d.yt || d.looked === LOOKED || (d.id === 'rhm257' && window.COVERS?.front && !d.cover)) return false;
  const c = await realCovers(d);
  if (c === undefined) return false;
  let changed = false;
  if (c)
    for (const k of ['cover', 'backPic'])
      if (!d[k] || (!d.mine?.[k] && (await wasCut(c.im, d[k])) < 9.5 && !d.mine?.[k])) {
        d[k] = c[k];
        changed = true;
      } // asked twice: you may choose one while it compares
  d.looked = LOOKED;
  if (discs.includes(d)) save(d);
  return changed;
}
export const lookup = async id => {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch('api/yt?id=' + id);
      if (r.ok) {
        const n = await r.json();
        if (n.description) return n;
        if (i) return n;
      }
    } catch {
      /* offline, or no helper */
    }
    if (!i) await wait(1200);
  }
  return {};
};
export const bareSongs = (t, who) => {
  if (who) for (const x of t) x.title = songName(x.title, who);
  return t;
}; // "Chet Baker - My Buddy" on a CD by Chet Baker is just "My Buddy"
export async function songsFor(d) {
  // the list from the video's description, for a CD that has none or was read with the singers stuck to the titles; else from its back cover
  if (!WEB || d.kind !== 'yt' || d.songs || d.id === 'rhm257') return false;
  const bare = d.tracks.length === 1,
    stuck = d.tracks.some(t => /[▶►]/.test(t.title)),
    n = await lookup(d.yt);
  if (!n.title) return false;
  const c = parseCredits(n.description),
    t = parseTracks(n.description);
  for (const k in c) d[k] ||= c[k];
  if (d.auto) {
    d.title = n.title;
    d.artist = d.channel = n.author;
    delete d.auto;
  }
  if ((bare || stuck) && t.length > 1) {
    d.tracks = bareSongs(t, foreign(d)?.artist);
    delete d.guess;
  } else if (bare && n.description && d.backPic) {
    const l = await readBack(d).catch(e => console.warn(e));
    if (l) {
      d.guess = true;
      d.tracks = l.map((x, i) => ({...x, s: Math.round(((d.len || n.length || l.length * 240) / l.length) * i)}));
    }
  }
  if (!n.description) return false;
  d.songs = 1;
  if (discs.includes(d)) save(d);
  return true;
}
/* The songs as printed on the back cover, for the few videos that don't list them. Read on this computer; Khmer in small print comes out with some mistakes. */
let reader;
async function readBack(d) {
  reader ??= new Promise((ok, no) => {
    const e = document.createElement('script');
    e.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
    e.onload = ok;
    e.onerror = () => {
      reader = null;
      no('No text reader');
    };
    document.head.append(e);
  }).then(() => Tesseract.createWorker(['khm', 'eng']));
  const w = await reader,
    im = await img(d.backPic),
    g = canvas(im.width * 2, im.height * 2);
  g.imageSmoothingQuality = 'high';
  g.filter = 'grayscale(1) contrast(1.6)';
  g.drawImage(im, 0, 0, im.width * 2, im.height * 2);
  const {data} = await w.recognize(g.canvas, {}, {blocks: true});
  return songLines(
    (data.blocks || [])
      .flatMap(b => b.paragraphs.flatMap(p => p.lines))
      .map(l => l.words.map(x => ({t: x.text, x0: x.bbox.x0, x1: x.bbox.x1, h: l.bbox.y1 - l.bbox.y0, y: l.bbox.y0})))
  );
}
export function songLines(lines) {
  // words with their places -> songs: a number, the title, a wide gap, the singer; two columns are read one after the other
  const cols = [[], []],
    khmer = x => (x.match(/[\u1780-\u17b3]/g) || []).length;
  for (const l of lines.filter(l => l.length > 1).sort((a, b) => a[0].y - b[0].y)) {
    const parts = [];
    l.forEach((w, i) => {
      const p = l[i - 1];
      if (p && w.x0 - p.x1 < Math.min(p.h, 60) * 0.75) parts.at(-1).push(w.t);
      else parts.push([w.t]);
    });
    let c = 0,
      song = null;
    for (const p of parts) {
      let t = p.join(' ').trim();
      const m = t.match(/^\W{0,2}([\d០-៩oOlI]{1,2})\s*[-.,)\s]\s*(.*)$/);
      if (m) {
        song = {title: m[2], artist: ''};
        cols[Math.min(c++, 1)].push(song);
        continue;
      }
      if (!song) continue;
      if (!khmer(song.title)) song.title = t;
      else if (!song.artist && khmer(t) > 2) song.artist = t;
    }
  }
  const tidy = t =>
      t
        .replace(/[^\u1780-\u17ffA-Za-z\s+&().!?'-]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    l = cols
      .flat()
      .map(x => ({title: tidy(x.title), artist: tidy(x.artist)}))
      .filter(x => khmer(x.title) > 1);
  return l.length > 4 && l.length < 31 ? l : null;
}
export async function freshen() {
  // saved CDs, one at a time, once they are on the shelf
  let changed = false;
  for (const d of [...discs]) {
    if (d.looked === LOOKED && (d.songs || d.kind !== 'yt')) continue;
    await wait(200);
    while (st.busy || live.study) await wait(400);
    try {
      const pics = discs.includes(d) && (await renew(d)),
        songs = discs.includes(d) && (await songsFor(d));
      if (songs && shownCD() === d) panel();
      if (pics || songs) {
        await art(d, true);
        if (shownCD() === d) wear(d);
        changed = true;
      }
    } catch (e) {
      console.warn(e);
    }
  }
  if (changed) racks();
}
