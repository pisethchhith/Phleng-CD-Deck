// The home-made look of a mixtape, and the print on a disc
import {findCards, findFront, fitLine, ytPic} from './find-covers.js';
import {canvas} from '../../scene/textures.js';
import {img} from '../files.js';
import {singers} from './design.js';
import {fibres, grain, set} from './print.js';

/* The disc's own print: your photo or the one read from the video, else the front cover */
/* A mixtape looks burned at home: a paper card with photos stuck on it, and a silver disc, both written on with a marker */
const HAND = '"Permanent Marker","Fasthand"',
  pen = d => ['#1d3f9a', '#1c1c22', '#b3202b'][[...d.title].reduce((a, c) => a + c.codePointAt(0), 0) % 3];
function byHand(g, t, x, y, max, z, rows) {
  // centred, on as many lines as it needs, smaller if it must
  let l;
  for (; z > 24; z -= 4) {
    set(g, z, HAND);
    l = [''];
    for (const w of t.split(/(?<=\s)/)) {
      if (l.at(-1) && g.measureText((l.at(-1) + w).trim()).width > max) l.push('');
      l[l.length - 1] += w;
    }
    if (l.length <= rows && l.every(q => g.measureText(q.trim()).width <= max)) break;
  }
  l.slice(0, rows).forEach((q, i) => fitLine(g, q.trim(), x, y + (i - (Math.min(rows, l.length) - 1) / 2) * z * 1.12 + z * 0.36, max));
}
export async function mixFront(g, d) {
  g.fillStyle = '#f1e9d6';
  g.fillRect(0, 0, 760, 750);
  grain(g, 0, 0, 760, 750, 0.06);
  fibres(g, 0, 0, 760, 750, 'rgba(120,96,60,.16)', 180);
  const all = (await Promise.all(d.tracks.slice(0, 6).map(t => ytPic(t.v).catch(() => null)))).filter(Boolean),
    looks = [],
    pics = all
      .filter(im => {
        const q = canvas(8, 8, true);
        q.drawImage(im, 0, 0, 8, 8);
        const p = q.getImageData(0, 0, 8, 8).data;
        if (looks.some(o => o.reduce((a, v, i) => a + Math.abs(v - p[i]), 0) / 256 < 6)) return false;
        return looks.push([...p]);
      })
      .slice(0, 3),
    n = pics.length,
    at = [
      [],
      [[380, 428, 520, -2]],
      [
        [262, 372, 380, -4],
        [488, 500, 380, 3]
      ],
      [
        [236, 346, 330, -5],
        [530, 398, 330, 4],
        [300, 546, 330, 2]
      ]
    ][n];
  pics.forEach((im, i) => {
    const [x, y, w, h] = findCards(im, true)?.front || findFront(im).box,
      [cx, cy, W, turn] = at[i],
      q = Math.min(1.78, Math.max(1, w / h)),
      pw = q < 1.2 ? W * 0.66 : W,
      ph = pw / q,
      k = Math.max(pw / w, ph / h),
      sw = pw / k,
      sh = ph / k;
    g.save();
    g.translate(cx, cy);
    g.rotate((turn * Math.PI) / 180);
    g.shadowColor = 'rgba(40,25,10,.45)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 5;
    g.fillStyle = '#fdfcf8';
    g.fillRect(-pw / 2 - 11, -ph / 2 - 11, pw + 22, ph + 22);
    g.shadowColor = 'transparent';
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh, -pw / 2, -ph / 2, pw, ph);
    g.fillStyle = 'rgba(232,214,160,.78)';
    g.rotate(-0.05);
    g.fillRect(-46, -ph / 2 - 28, 92, 30);
    g.restore();
  }); // a strip of tape
  g.fillStyle = pen(d);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  byHand(g, d.title, 380, 112, 680, 92, 2);
  byHand(g, singers(d) || `${d.tracks.length} songs`, 380, 706, 690, 34, 1);
}
export async function print(d, front) {
  const g = canvas(640, 640);
  g.imageSmoothingQuality = 'high';
  if (d.mix && !d.discPic) {
    g.fillStyle = '#c9d0d3';
    g.fillRect(0, 0, 640, 640);
    const s = g.createConicGradient(0.4, 320, 320);
    [
      '#eef1f2',
      '#c3cacd',
      '#dfe4e6',
      '#d3dfe8',
      '#dcd6e6',
      '#e8e1d6',
      '#eef1f2',
      '#b9c1c5',
      '#dfe4e6',
      '#d6e4da',
      '#d8d6e6',
      '#c3cacd',
      '#eef1f2'
    ].forEach((c, i) => s.addColorStop(i / 12, c));
    g.fillStyle = s;
    g.fillRect(0, 0, 640, 640);
    for (const [r, c, w] of [
      [112, '#a7b1b5', 3],
      [92, '#eef2f3', 4],
      [70, '#98a3a7', 4]
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(320, 320, r, 0, 7);
      g.stroke();
    }
    g.fillStyle = '#6b767a';
    g.textAlign = 'center';
    set(g, 20, '"Archivo Narrow"', 600);
    g.fillText('CD-R   700 MB   80 MIN', 320, 598);
    g.fillStyle = pen(d);
    byHand(g, d.title, 320, 128, 430, 66, 2);
    byHand(g, `${d.tracks.length} ${d.tracks.length === 1 ? 'song' : 'songs'}`, 320, 500, 330, 42, 1);
    return g;
  }
  try {
    const i = d.discPic ? await img(d.discPic) : d.id === 'rhm257' && !d.cover && window.COVERS?.disc ? await img(COVERS.disc) : null;
    if (i) {
      g.drawImage(i, -5, -5, 650, 650);
      return g;
    }
  } catch {
    /* use the cover */
  }
  if (!front) return null;
  g.drawImage(front, 0, 0, 640, 640);
  g.fillStyle = '#cfd4d6';
  g.beginPath();
  g.arc(320, 320, 112, 0, 7);
  g.fill();
  g.lineWidth = 4;
  for (const [r, c] of [
    [110, '#8d979b'],
    [92, '#f3f5f5'],
    [70, '#9aa4a8']
  ]) {
    g.strokeStyle = c;
    g.beginPath();
    g.arc(320, 320, r, 0, 7);
    g.stroke();
  }
  return g;
}
