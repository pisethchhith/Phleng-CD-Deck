// Designs a back, a spine and the inner cards when no real ones are found
import {
  blend,
  BLK,
  deep,
  dots,
  faces,
  fibres,
  foot,
  grain,
  headline,
  KHM,
  listing,
  lookOf,
  LOOKS,
  lumOf,
  moul,
  pale,
  palette,
  put1,
  rgb,
  running,
  scuffs,
  set,
  snap,
  songs,
  volOf,
  WHT
} from './print.js';
import {canvas} from '../../scene/textures.js';
import {fit, font} from '../displays.js';
import {clamp} from '../helpers.js';
import {albumName} from '../names.js';
import {fitLine} from './find-covers.js';

/* No back cover to be found: design one for this album */
export function designBack(g, d, front) {
  const kind = lookOf(d, front),
    L = LOOKS[kind],
    C = tones(front),
    T = songs(d),
    n = T.length,
    W = front.width,
    H = front.height,
    name = nameOf(d),
    by = singers(d),
    who = new Set(T.map(t => t.a)).size > 1,
    [, fx0, fy0] = faces(front, 0.42, 0.46),
    cx = fx0 + 0.21,
    cy = Math.min(0.42, fy0 + 0.22),
    many = n > 14,
    vol = volOf(d);
  g.save();
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.imageSmoothingQuality = 'high';
  if (many || kind === 'plain') {
    // white card, a strip of pictures across, the songs running on beneath
    const paper = blend(pale(C.base, 226), [250, 247, 240], 0.55),
      ink = deep(C.pop, 74),
      soft = 'rgba(40,34,34,.72)',
      top = many ? 104 : 122,
      sh = many ? 124 : 206;
    g.fillStyle = rgb(paper);
    g.fillRect(0, 0, 880, 764);
    dots(g, front, 0, H * 0.1, W, H * 0.8, 0, 0, 880, 690, rgb(blend(C.base, paper, 0.72)), 11, 0.72);
    fibres(g, 0, 0, 880, 764, rgb(blend(C.base, BLK, 0.3), 0.16));
    g.fillStyle = rgb(paper, 0.8);
    g.fillRect(0, top + sh, 880, 460);
    const calm = g.createLinearGradient(0, 0, 880, 0);
    calm.addColorStop(0, rgb(paper, 0.95));
    calm.addColorStop(0.55, rgb(paper, 0.85));
    calm.addColorStop(1, rgb(paper, 0));
    g.fillStyle = calm;
    g.fillRect(0, 0, 880, top);
    g.fillStyle = rgb(ink);
    put1(g, name, 44, top - 48, 600, 46, L.head, L.w);
    g.fillStyle = soft;
    if (by) put1(g, by, 46, top - 18, 560, 19, L.body, 400);
    g.textAlign = 'right';
    g.fillStyle = rgb(deep(C.base, 120));
    set(g, 34, L.num, 600);
    g.fillText(vol ? 'CD ' + vol : '', 836, top - 40);
    g.textAlign = 'left';
    const xs = [0, 306, 560, 880];
    [
      [cx, cy, 1.75],
      [0.5, 0.36, 1.05],
      [cx > 0.5 ? 0.24 : 0.78, 0.4, 2.1]
    ].forEach(([a, b, k], i) => {
      snap(g, front, a, b, k, xs[i], top, xs[i + 1] - xs[i], sh);
      if (i === 1) {
        g.save();
        g.globalCompositeOperation = 'color';
        g.fillStyle = rgb(C.base);
        g.globalAlpha = 0.75;
        g.fillRect(xs[i], top, xs[i + 1] - xs[i], sh);
        g.restore();
      }
    });
    g.fillStyle = rgb(paper);
    for (const x of [306, 560]) g.fillRect(x - 1.5, top, 3, sh);
    if (many) {
      const h = Math.ceil(n / 2);
      listing(g, L, T.slice(0, h), false, 44, top + sh + 16, 376, 660, '#231d1f', soft, rgb(ink), 22);
      const g2 = T.slice(h);
      g2.forEach((t, i) => 0);
      const rowH = Math.min(56, (660 - top - sh - 16) / h),
        z = Math.min(22, rowH * 0.54);
      g2.forEach((t, i) => {
        const y = top + sh + 16 + rowH * (i + 0.66);
        g.fillStyle = rgb(ink);
        set(g, z, L.num, 500);
        g.textAlign = 'left';
        g.fillText(String(h + i + 1).padStart(2, '0'), 460, y);
        g.fillStyle = '#231d1f';
        put1(g, t.t, 460 + z * 1.75, y, 300, z, L.body, 500);
        g.textAlign = 'right';
        g.fillStyle = soft;
        if (t.d) put1(g, t.d, 836, y, 62, z * 0.82, L.body, 400);
      });
      g.textAlign = 'left';
    } else running(g, L, T, who, 56, 824, top + sh + 14, 660, rgb(ink), soft);
    grain(g, 0, 0, 880, 764, 0.07);
    foot(g, d, L, 672, 92, 'rgba(255,255,255,.82)', '#2a2526', rgb(ink), 'rgba(40,34,34,.35)');
  } else if (kind === 'love') {
    // the cover's photo, large and soft, fading into its own colours
    const wash = pale(blend(C.base, C.pop, 0.25), 205),
      ink = deep(blend(C.pop, [120, 20, 60], 0.35), 48),
      soft = rgb(ink, 0.85);
    g.filter = 'blur(46px) saturate(1.25)';
    g.drawImage(front, -120, -160, 1120, 1080);
    g.filter = 'none';
    g.fillStyle = rgb(wash, 0.62);
    g.fillRect(0, 0, 880, 764);
    const q = canvas(470, 690);
    snap(q, front, cx, cy + 0.02, 2, 0, 0, 470, 690);
    q.globalCompositeOperation = 'destination-in';
    const m = q.createLinearGradient(0, 0, 200, 0);
    m.addColorStop(0, 'rgba(0,0,0,0)');
    m.addColorStop(1, '#000');
    q.fillStyle = m;
    q.fillRect(0, 0, 470, 690);
    g.drawImage(q.canvas, 410, 0);
    dots(g, front, W * 0.3, 0, W * 0.7, H * 0.8, 410, 0, 470, 690, rgb(C.pop, 0.1), 8, 0.8);
    const veil = g.createLinearGradient(0, 0, 640, 0);
    veil.addColorStop(0, rgb(wash, 0.8));
    veil.addColorStop(0.66, rgb(wash, 0.72));
    veil.addColorStop(1, rgb(wash, 0));
    g.fillStyle = veil;
    g.fillRect(0, 0, 640, 690);
    const top = g.createLinearGradient(0, 0, 0, 150);
    top.addColorStop(0, rgb(wash, 0.8));
    top.addColorStop(0.7, rgb(wash, 0.55));
    top.addColorStop(1, rgb(wash, 0));
    g.fillStyle = top;
    g.fillRect(400, 0, 480, 150);
    for (let i = 0; i < 46; i++) {
      const x = Math.random() ** 0.8 * 880,
        y = Math.random() * 680,
        k = 3 + Math.random() ** 3 * 46;
      g.fillStyle = `rgba(255,255,255,${(0.05 + Math.random() * 0.16).toFixed(2)})`;
      g.beginPath();
      g.arc(x, y, k, 0, 7);
      g.fill();
    }
    g.shadowColor = rgb(wash);
    g.shadowBlur = 16;
    g.fillStyle = rgb(ink);
    put1(g, name, 48, 98, 780, 56, L.head, L.w);
    if (by) {
      g.fillStyle = soft;
      put1(g, by, 52, 138, 420, 20, L.body, 500);
    }
    listing(g, L, T, who, 52, 176, who ? 440 : 380, 650, rgb(ink), soft, rgb(deep(C.pop, 90)), 27);
    g.shadowBlur = 0;
    grain(g, 0, 0, 880, 764, 0.08);
    foot(g, d, L, 672, 92, rgb(blend(wash, WHT, 0.55), 0.86), rgb(ink), rgb(deep(C.pop, 90)), rgb(ink, 0.35));
  } else if (kind === 'party') {
    // the album's colour with rays, a key-pattern border, the photo in a frame and the songs on a card
    const base = pale(C.base, 150),
      line = rgb(deep(base, 92)),
      ink = deep(base, 40);
    g.fillStyle = rgb(base);
    g.fillRect(0, 0, 880, 764);
    g.save();
    g.translate(210, 330);
    for (let i = 0; i < 30; i++) {
      g.rotate(Math.PI / 15);
      g.fillStyle = rgb(blend(base, WHT, 0.34), 0.55);
      g.beginPath();
      g.moveTo(30, 0);
      g.lineTo(980, -46 - (i % 3) * 16);
      g.lineTo(980, 40);
      g.fill();
    }
    g.restore();
    dots(g, front, 0, 0, W, H * 0.8, 0, 0, 880, 672, rgb(deep(base, 120), 0.16), 7, 0.85);
    fibres(g, 0, 0, 880, 672, rgb(blend(base, WHT, 0.7), 0.3), 200);
    g.strokeStyle = line;
    g.lineWidth = 2.4;
    const key = (x, y, a) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.beginPath();
      g.moveTo(0, 14);
      g.lineTo(0, 0);
      g.lineTo(17, 0);
      g.lineTo(17, 10);
      g.lineTo(8, 10);
      g.lineTo(8, 5);
      g.stroke();
      g.restore();
    };
    for (let x = 22; x < 850; x += 21.4) {
      key(x, 14, 0);
      key(x + 17, 658, Math.PI);
    }
    for (let y = 40; y < 636; y += 21.4) {
      key(14, y + 17, -Math.PI / 2);
      key(866, y, Math.PI / 2);
    }
    g.save();
    g.translate(206, 372);
    g.rotate(-0.035);
    g.shadowColor = 'rgba(0,0,0,.4)';
    g.shadowBlur = 18;
    g.shadowOffsetY = 6;
    g.fillStyle = '#fffdf6';
    g.fillRect(-156, -232, 312, 464);
    g.shadowColor = 'transparent';
    snap(g, front, cx, cy + 0.03, 1.7, -144, -220, 288, 440);
    g.restore();
    g.fillStyle = rgb(ink);
    g.textAlign = 'center';
    put1(g, name, 440, 96, 740, 56, L.head, L.w);
    g.textAlign = 'left';
    const bx = 398,
      by0 = 132,
      bw = 440,
      bh = 508;
    g.fillStyle = 'rgba(255,252,238,.9)';
    g.fillRect(bx, by0, bw, bh);
    fibres(g, bx, by0, bw, bh, 'rgba(120,80,20,.2)', 150);
    g.strokeStyle = line;
    g.lineWidth = 3;
    g.strokeRect(bx + 7, by0 + 7, bw - 14, bh - 14);
    g.lineWidth = 1;
    g.strokeRect(bx + 13, by0 + 13, bw - 26, bh - 26);
    let y = by0 + 26;
    if (by) {
      g.textAlign = 'center';
      g.fillStyle = rgb(deep(C.pop, 90));
      put1(g, by, bx + bw / 2, by0 + 50, bw - 70, 22, L.body, 500);
      g.textAlign = 'left';
      y += 42;
    }
    listing(g, L, T, who, bx + 30, y, bw - 60, by0 + bh - 22, '#2b1d10', 'rgba(60,40,20,.75)', rgb(deep(C.pop, 100)), 24);
    grain(g, 0, 0, 880, 672, 0.08);
    foot(g, d, L, 672, 92, '#fffaf0', '#2b2420', line, 'rgba(60,40,20,.4)');
  } else {
    // night: the photo fills the card, darkened, with worn ink and scratches
    const glow = pale(C.pop, 188),
      bg = deep(C.base, 26);
    g.filter = 'contrast(1.12) saturate(.8) brightness(.8)';
    snap(g, front, cx, cy + 0.06, 1.3, 0, 0, 880, 690);
    g.filter = 'none';
    const right = cx < 0.52,
      sh = right ? g.createLinearGradient(250, 0, 640, 0) : g.createLinearGradient(630, 0, 240, 0);
    sh.addColorStop(0, rgb(bg, 0.12));
    sh.addColorStop(1, rgb(bg, 0.9));
    g.fillStyle = sh;
    g.fillRect(0, 0, 880, 690);
    dots(g, front, 0, 0, W, H, 0, 0, 880, 690, rgb(BLK, 0.26), 5, 0.8);
    scuffs(g, 880, 690, rgb(glow), 90);
    const x = right ? 440 : 44,
      w = 396;
    g.fillStyle = rgb(glow);
    g.fillRect(x, 58, 46, 5);
    put1(g, name, x, 122, w, 52, L.head, L.w);
    g.fillStyle = 'rgba(255,255,255,.75)';
    if (by) put1(g, by, x, 156, w, 19, L.body, 300);
    listing(g, L, T, who, x, 184, w, 652, '#f4f1ea', 'rgba(255,255,255,.66)', rgb(glow), 25);
    grain(g, 0, 0, 880, 690, 0.16);
    foot(g, d, L, 672, 92, rgb(blend(bg, BLK, 0.35)), 'rgba(255,255,255,.82)', rgb(glow), 'rgba(255,255,255,.28)');
  }
  g.globalAlpha = 1;
  const edge = g.createLinearGradient(0, 0, 880, 0);
  edge.addColorStop(0, 'rgba(0,0,0,.2)');
  edge.addColorStop(0.012, 'rgba(255,255,255,.12)');
  edge.addColorStop(0.03, 'rgba(0,0,0,0)');
  edge.addColorStop(0.97, 'rgba(0,0,0,0)');
  edge.addColorStop(0.988, 'rgba(255,255,255,.12)');
  edge.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = edge;
  g.fillRect(0, 0, 880, 764);
  g.restore(); // the folds of the card
}
export const strip = front => {
  const C = tones(front);
  return {ground: C.base, end: lumOf(C.base) > 128 ? deep(C.pop, 96) : pale(C.pop, 150)};
}; // the side strip's two colours
/* No picture at all: a front in the same print style, its colours picked by the title */
const INKS = [
  ['#14803a', '#f2e2a0'],
  ['#5b2a86', '#f0c400'],
  ['#1c3f8f', '#8fd3e8'],
  ['#a11d33', '#f3cf9c'],
  ['#0d6b72', '#f4b9c9'],
  ['#c4500f', '#f7e3a0']
];
const inks = d => {
  let q = 7;
  for (const c of d.title) q = (q * 31 + c.codePointAt(0)) >>> 0;
  return INKS[q % INKS.length];
};
export function designFront(g, d) {
  const [a, b] = inks(d),
    cx = 380,
    cy = 330;
  g.save();
  g.fillStyle = a;
  g.fillRect(0, 0, 760, 750);
  for (let i = 0; i < 24; i++) {
    const t = (i / 12) * Math.PI;
    g.fillStyle = 'rgba(255,255,255,.09)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(t) * 700, cy + Math.sin(t) * 700);
    g.lineTo(cx + Math.cos(t + 0.131) * 700, cy + Math.sin(t + 0.131) * 700);
    g.fill();
  }
  g.fillStyle = b;
  g.beginPath();
  g.moveTo(0, 610);
  g.quadraticCurveTo(380, 520, 760, 610);
  g.lineTo(760, 750);
  g.lineTo(0, 750);
  g.fill();
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const lines = [];
  let l = '',
    z = 84;
  moul(g, z);
  for (const w of d.title.split(/(?<=\s)/)) {
    if (l && g.measureText(l + w).width > 640) {
      lines.push(l.trim());
      l = '';
    }
    l += w;
  }
  lines.push(l.trim());
  if (lines.length > 3) lines.splice(3);
  lines.forEach((t, i) => headline(g, t, 380, 320 + (i - (lines.length - 1) / 2) * 128, 660, z, '#ffe45c', '#c5122a', '#fff'));
  if (d.artist) {
    g.fillStyle = a;
    moul(g, 34);
    const m = g.measureText(d.artist).width;
    if (m > 640) moul(g, (34 * 640) / m);
    g.fillText(d.artist, 380, 660);
  }
  const n = volOf(d) || String(d.tracks.length);
  g.translate(650, 112);
  g.fillStyle = '#ffd91a';
  g.strokeStyle = '#c5122a';
  g.lineWidth = 5;
  g.beginPath();
  for (let i = 0; i < 36; i++) {
    const r = i % 2 ? 62 : 78,
      t = (i / 18) * Math.PI;
    g.lineTo(Math.cos(t) * r, Math.sin(t) * r);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#c5122a';
  g.font = '700 50px "Archivo Narrow",sans-serif';
  g.fillText(n, 0, volOf(d) ? 18 : 8);
  if (!volOf(d)) {
    font(g, 19, 700);
    g.fillText(KHM.test(d.title) ? 'បទ' : n === '1' ? 'song' : 'songs', 0, 34);
  }
  g.restore();
  font(g, 26, 700);
  g.fillStyle = a;
  g.textAlign = 'center';
  g.fillText('AUDIO CD', 380, 712);
  g.strokeStyle = '#fff';
  g.lineWidth = 5;
  g.strokeRect(12, 12, 736, 726);
}
/* The side strip: the title from the top, and the volume or the artist in its own block at the other end */
export function designSpine(s, d, c, L) {
  const vol = volOf(d),
    name = nameOf(d),
    ink = q => (lumOf(q) > 140 ? '#241c1e' : '#f6f1e6');
  s.fillStyle = rgb(c.ground);
  s.fillRect(0, 0, 64, 768);
  s.fillStyle = rgb(c.end);
  s.fillRect(0, 590, 64, 178);
  s.fillStyle = 'rgba(255,255,255,.55)';
  s.fillRect(0, 588, 64, 2);
  grain(s, 0, 0, 64, 768, 0.09);
  s.save();
  s.translate(32, 26);
  s.rotate(Math.PI / 2);
  s.textBaseline = 'middle';
  s.fillStyle = ink(c.ground);
  put1(s, name, 0, 1, 530, 27, L.head, L.w);
  s.fillStyle = ink(c.end);
  s.textAlign = 'center';
  put1(s, vol ? 'CD Vol. ' + vol : singers(d) || 'Audio CD', 653, 1, 154, 23, vol ? L.num : L.body, 400);
  s.restore();
}
/* What a printer would put on the CD: the album's name without the rest of a video title, and its singers rather than the channel */
export const foreign = d =>
    d.kind === 'yt' && !d.mix && !KHM.test(d.title + (d.tracks[0]?.title || '')) && !/\bRHM\b|\bCD\s*vol/i.test(d.title)
      ? albumName(d.title, d.channel)
      : null,
  shortName = d => foreign(d)?.title || d.title;
export const nameOf = d => {
  const t = d.title.trim(),
    f = foreign(d);
  if (f) return f.title;
  if (!/\b(?:CD|VOL)\b/i.test(t)) return t;
  const p = t.match(/\(([^()]{2,60})\)\s*$/)?.[1],
    q = t.split(/\s*[|•·]\s*/).filter(x => !/\b(?:CD|VOL)\b/i.test(x));
  return (
    p ||
    (q.length && t.split(/\s*[|•·]\s*/).length > 1 ? q[q.length - 1] : '') ||
    t.replace(/\s*[-–|]?\s*(?:\b[A-Z]{1,8}\s+)?\bCD\s*vol\w*\.?\s*\d+\s*$/i, '') ||
    t
  ).trim();
};
export const codeOf = d => d.album || (volOf(d) ? 'CD Vol ' + volOf(d) : ''); // such as RHM CD Vol 199
export const singers = d => {
  if (d.artist && d.artist !== d.channel) return d.artist;
  const f = foreign(d);
  if (f?.artist) return f.artist;
  const n = {};
  for (const t of d.tracks)
    if (t.artist !== d.channel) for (const a of String(t.artist || '').split(/\s*[+&,]\s*/)) if (a) n[a] = (n[a] || 0) + 1;
  const k = Object.keys(n);
  return k
    .filter(a => !k.some(b => b !== a && b.endsWith(a)))
    .sort((a, b) => n[b] - n[a])
    .slice(0, 3)
    .join(', ');
};
/* The parts inside the case, after two real Rasmey Hang Meas CDs. They all share the album's own colour. */
export const tones = c => {
  const P = palette(c),
    live = P.slice(1)
      .filter(x => x.lum > 45 && x.lum < 225)
      .sort((a, b) => b.sat - a.sat)[0],
    raw = P[0].lum > 236 || P[0].lum < 22 || (P[0].sat < 0.3 && live?.sat > 0.42) ? live || P[0] : P[0],
    base =
      raw.q[0] > 175 && raw.q[1] > 160 && raw.q[2] < 125 ? blend(raw.q, [246, 190, 16], 0.6) : raw.sat > 0.55 ? deep(raw.q, 190) : raw.q,
    light = lumOf(base) > 128,
    pop = [...P].sort(
      (a, b) =>
        Math.hypot(...b.q.map((v, i) => v - base[i])) * (b.sat + 0.2) - Math.hypot(...a.q.map((v, i) => v - base[i])) * (a.sat + 0.2)
    )[0].q;
  return {base, light, pop, ghost: blend(base, light ? BLK : WHT, 0.17), ink: light ? deep(base, 58) : pale(base, 214)};
};
/* the inside of the tray card, 138 x 118 mm: the title up the hinge strip, and the album's name running on behind the disc */
export function designInlay(d, c, L) {
  const g = canvas(1104, 944),
    name = nameOf(d),
    T = tones(c),
    sheen = g.createLinearGradient(0, 0, 0, 944);
  sheen.addColorStop(0, rgb(blend(T.base, WHT, 0.3)));
  sheen.addColorStop(0.62, rgb(T.base));
  sheen.addColorStop(1, rgb(blend(T.base, WHT, 0.12)));
  g.fillStyle = sheen;
  g.fillRect(0, 0, 1104, 944);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  moul(g, 150);
  const m = g.measureText(name).width;
  moul(g, clamp((150 * 960) / m, 60, 210));
  g.fillStyle = rgb(T.ghost);
  g.fillText(name, 600, 480);
  g.fillRect(104, 640, 1000, 5);
  g.fillRect(104, 654, 1000, 14);
  g.fillStyle = rgb(blend(T.base, WHT, 0.22));
  g.fillRect(0, 0, 100, 944);
  g.save();
  g.translate(52, 472);
  g.rotate(-Math.PI / 2);
  g.fillStyle = rgb(T.ink);
  put1(g, name, 0, 2, 880, 36, L.head, L.w);
  g.restore();
  return g;
}
/* the back of the booklet, seen inside the open lid */
export function designInside(d, c) {
  const g = canvas(760, 750),
    name = nameOf(d),
    who = singers(d),
    T = tones(c);
  g.fillStyle = rgb(T.base);
  g.fillRect(0, 0, 760, 750);
  g.fillStyle = rgb(blend(T.base, WHT, 0.16));
  for (let i = 0; i < 18; i++) {
    const a = (i / 9) * Math.PI;
    g.beginPath();
    g.moveTo(380, 330);
    g.lineTo(380 + Math.cos(a) * 700, 330 + Math.sin(a) * 700);
    g.lineTo(380 + Math.cos(a + 0.17) * 700, 330 + Math.sin(a + 0.17) * 700);
    g.fill();
  }
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = rgb(T.ink);
  moul(g, 62);
  const m = g.measureText(name).width;
  if (m > 620) moul(g, Math.max(28, (62 * 620) / m));
  fitLine(g, name, 380, 350, 640);
  if (who) {
    g.globalAlpha = 0.85;
    fit(g, who, 380, 412, 600, 27, 600);
    g.globalAlpha = 1;
  }
  g.strokeStyle = rgb(T.ink, 0.55);
  g.lineWidth = 3;
  g.strokeRect(22, 22, 716, 706);
  const v = volOf(d);
  font(g, 22, 700);
  g.fillText(v ? 'CD  ' + v : 'AUDIO CD', 380, 696);
  return g;
}
