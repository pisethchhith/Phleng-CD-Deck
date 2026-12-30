// Printing: colours, lettering, paper and texture
import './mixtape-card.js';
import {KH} from '../../scene/config.js';
import {canvas} from '../../scene/textures.js';
import {clamp, mmss} from '../helpers.js';
import {fmtDate} from '../names.js';
import {wrap} from './find-covers.js';

export function palette(c) {
  const g = canvas(60, 60, true);
  g.drawImage(c, 0, 0, 60, 60);
  const p = g.getImageData(0, 0, 60, 60).data,
    n = {};
  for (let i = 0; i < p.length; i += 4) {
    const k = [p[i] >> 5, p[i + 1] >> 5, p[i + 2] >> 5].join(),
      e = (n[k] ??= [0, 0, 0, 0]);
    e[0]++;
    for (let m = 0; m < 3; m++) e[m + 1] += p[i + m];
  }
  const l = Object.values(n)
      .map(([k, ...v]) => {
        const q = v.map(x => x / k),
          hi = Math.max(...q),
          lo = Math.min(...q);
        return {q, w: k * (0.35 + (1.6 * (hi - lo)) / (hi + 30)), sat: (hi - lo) / (hi + 1), lum: q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11};
      })
      .sort((a, b) => b.w - a.w),
    out = [];
  for (const x of l)
    if (out.every(y => Math.hypot(...x.q.map((v, i) => v - y.q[i])) > 75)) {
      out.push(x);
      if (out.length === 4) break;
    }
  while (out.length < 4) out.push(out[out.length - 1]);
  return out;
}
export const rgb = (q, a = 1) => `rgba(${q.map(v => v | 0).join()},${a})`,
  blend = (q, r, t) => q.map((v, i) => v + (r[i] - v) * t),
  lumOf = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11,
  BLK = [12, 10, 14],
  WHT = [255, 255, 255];
export const deep = (q, to) => {
    let c = q;
    for (let i = 0; i < 12 && lumOf(c) > to; i++) c = blend(c, BLK, 0.14);
    return c;
  },
  pale = (q, to) => {
    let c = q;
    for (let i = 0; i < 14 && lumOf(c) < to; i++) c = blend(c, WHT, 0.2);
    return c;
  };
export const KHM = /[\u1780-\u17ff]/,
  volOf = d => ([d.label, d.title].join(' ').match(/(?:\bvol(?:ume)?\b\.?|វ៉ុល(?:លេខ)?)\s*(\d{1,4})/i) || [])[1] || '';
export const moul = (g, z) => {
  g.font = `${z}px "Moul","Archivo Narrow",${KH}`;
};
export function headline(g, t, x, y, max, z, fill, edge, rim) {
  // the outlined lettering of the printed covers
  moul(g, z);
  const m = g.measureText(t).width;
  if (m > max) moul(g, (z = Math.max(z * 0.5, (z * max) / m)));
  while (t.length > 2 && g.measureText(t).width > max) t = t.slice(0, -2).trim() + '…';
  g.lineJoin = 'round';
  if (rim) {
    g.lineWidth = z * 0.34;
    g.strokeStyle = rim;
    g.strokeText(t, x, y);
  }
  g.lineWidth = z * 0.19;
  g.strokeStyle = edge;
  g.strokeText(t, x, y);
  g.fillStyle = fill;
  g.fillText(t, x, y);
  return z;
}
export const songs = d =>
  d.tracks.map((t, i) => {
    const next = d.tracks[i + 1],
      n = t.d || (d.kind === 'yt' && t.s != null ? (next ? next.s : d.len || 0) - t.s : 0);
    return {t: t.title.replace(/^\s*[\d០-៩]{1,3}\s*[.)\-–]\s*(?=\S)/, ''), a: t.artist || '', d: n > 0 ? mmss(n) : ''};
  });
export const known = d => {
  const L = d.len || d.tracks.reduce((a, t) => a + (t.d || 0), 0);
  return [
    ['Composer', 'និពន្ធ', d.composer],
    ['Arranger', 'សម្រួលតន្ត្រី', d.arranger],
    ['Label', 'ផលិតកម្ម', d.label],
    ['Genre', 'ប្រភេទ', d.genre],
    ['Channel', 'ឆានែល', d.channel],
    [d.kind === 'yt' ? 'Uploaded' : 'Date', 'កាលបរិច្ឆេទ', d.date && fmtDate(d.date)],
    ['Length', 'រយៈពេល', L ? mmss(L) : ''],
    ['Quality', 'គុណភាព', d.kind === 'yt' ? '' : d.q || d.tracks[0]?.q]
  ].filter(f => f[2]);
};
/* where the people are on the front: the window with the most skin tones, so the back can use another cut of the same photo */
export function faces(front, ww, wh) {
  const N = 64,
    g = canvas(N, N, true);
  g.drawImage(front, 0, 0, N, N);
  const p = g.getImageData(0, 0, N, N).data,
    S = new Float32Array((N + 1) * (N + 1));
  for (let y = 0; y < N; y++)
    for (let x = 0, r = 0; x < N; x++) {
      const o = (y * N + x) * 4,
        [R, G, B] = [p[o], p[o + 1], p[o + 2]];
      r += R > 95 && G > 45 && B > 25 && R > G && G > B * 0.92 && R - G > 14 && R - B > 24 && R - B < 135 ? 1 : 0;
      S[(y + 1) * (N + 1) + x + 1] = S[y * (N + 1) + x + 1] + r;
    }
  const w = Math.round(ww * N),
    h = Math.round(wh * N);
  let best = [-1, 0, 0];
  for (let y = 0; y <= N - h; y++)
    for (let x = 0; x <= N - w; x++) {
      const q = S[(y + h) * (N + 1) + x + w] - S[y * (N + 1) + x + w] - S[(y + h) * (N + 1) + x] + S[y * (N + 1) + x],
        v = q / (w * h) - (Math.abs(x + w / 2 - N / 2) / N) * 0.04;
      if (v > best[0]) best = [v, x / N, y / N];
    }
  return best;
}
/* Four looks, chosen from the cover's own colours and the words of the title. Each has its own lettering, layout and texture. */
export const LOOKS = {
  plain: {head: '"Archivo Narrow","Preahvihear"', body: '"Archivo Narrow","Siemreap"', num: '"Archivo Narrow"', w: 400},
  love: {head: '"Playfair Display","Fasthand"', body: '"Playfair Display","Hanuman"', num: '"Playfair Display"', w: 500},
  party: {head: '"Bree Serif","Bokor"', body: '"Bree Serif","Siemreap"', num: '"Bree Serif"', w: 400},
  night: {head: '"Oswald","Dangrek"', body: '"Oswald","Battambang"', num: '"Oswald"', w: 400}
};
let lettering;
export const loadLetters = () =>
  (lettering ??= new Promise(ok => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href =
      'https://fonts.googleapis.com/css2?family=Battambang:wght@400;700&family=Bokor&family=Bree+Serif&family=Dangrek&family=Fasthand&family=Hanuman:wght@400;700&family=Oswald:wght@300;400;500&family=Permanent+Marker&family=Playfair+Display:wght@500;600&family=Preahvihear&family=Siemreap&display=swap';
    l.onload = ok;
    l.onerror = ok;
    document.head.append(l);
    setTimeout(ok, 2500);
  }));
export function lookOf(d, front) {
  const g = canvas(24, 24, true);
  g.drawImage(front, 0, 0, 24, 24);
  const p = g.getImageData(0, 0, 24, 24).data;
  let L = 0,
    warm = 0,
    rose = 0,
    gay = 0;
  for (let i = 0; i < p.length; i += 4) {
    const [R, G, B] = [p[i], p[i + 1], p[i + 2]],
      hi = Math.max(R, G, B),
      lo = Math.min(R, G, B),
      s = (hi - lo) / (hi + 1);
    L += R * 0.3 + G * 0.59 + B * 0.11;
    if (s > 0.45 && hi > 110) {
      gay++;
      if (R > 150 && G > 110 && B < 120) warm++;
    }
    if (s > 0.13 && R > 125 && B > G * 1.03 && R > B * 0.92) rose++;
  }
  L /= 576;
  warm /= 576;
  rose /= 576;
  gay /= 576;
  const t =
      d.title +
      ' ' +
      d.tracks
        .slice(0, 3)
        .map(x => x.title)
        .join(' '),
    sing = /រាំ|ឆ្នាំថ្មី|សារ៉ាវ៉ាន់|ឡាំលាវ|non.?stop|party|dance|remix/i.test(t),
    sweet = /ស្នេហ|បេះដូង|អូន|love|heart|kiss/i.test(d.title);
  const s = {
    night: (130 - L) / 26,
    party: warm * 3 + gay * 1.1 + (sing ? 1.1 : 0) - 0.3 - (L < 100 ? 0.9 : 0),
    love: rose * 5.5 + (sweet ? 0.5 : 0),
    plain: 0.6 + (gay < 0.2 ? 0.2 : 0) + (L > 165 ? 0.2 : 0)
  };
  return Object.keys(s).sort((a, b) => s[b] - s[a])[0];
}
export const set = (g, z, f, w = 400) => {
  g.font = `${w} ${z}px ${f},${KH}`;
};
export function put1(g, t, x, y, max, z, f, w) {
  set(g, z, f, w);
  const m = g.measureText(t).width;
  if (m > max) set(g, Math.max(z * 0.62, (z * max) / m), f, w);
  while (t.length > 2 && g.measureText(t).width > max) t = t.slice(0, -2).trim() + '…';
  g.fillText(t, x, y);
  return Math.min(max, m);
}
/* Print textures. The paper's grain, and the cover's own picture turned into printer's dots */
let grainTile;
export function grain(g, x, y, w, h, a = 0.1) {
  if (!grainTile) {
    const q = canvas(220, 220, true),
      im = q.createImageData(220, 220);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = Math.random() ** 2 * 255;
    }
    q.putImageData(im, 0, 0);
    grainTile = q.canvas;
  }
  g.save();
  g.globalAlpha = a;
  g.fillStyle = g.createPattern(grainTile, 'repeat');
  g.fillRect(x, y, w, h);
  g.restore();
}
export function fibres(g, x, y, w, h, c, n = 260) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.strokeStyle = c;
  for (let i = 0; i < n; i++) {
    const a = x + Math.random() * w,
      b = y + Math.random() * h,
      l = 8 + Math.random() * 26,
      t = Math.random() * 6.3;
    g.lineWidth = 0.4 + Math.random() * 0.8;
    g.beginPath();
    g.moveTo(a, b);
    g.quadraticCurveTo(a + Math.cos(t) * l * 0.5 + Math.random() * 6, b + Math.sin(t) * l * 0.5, a + Math.cos(t) * l, b + Math.sin(t) * l);
    g.stroke();
  }
  g.restore();
}
export function scuffs(g, w, h, c, n = 70) {
  g.save();
  g.strokeStyle = c;
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w,
      y = Math.random() * h,
      l = Math.random() ** 3 * 190 + 6;
    g.globalAlpha = 0.1 + Math.random() * 0.4;
    g.lineWidth = 0.4 + Math.random();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l * 0.35, y + l);
    g.stroke();
  }
  g.restore();
}
export function dots(g, front, sx, sy, sw, sh, x, y, w, h, c, step = 9, power = 1) {
  const nx = Math.ceil(w / step),
    ny = Math.ceil(h / step),
    q = canvas(nx, ny, true);
  q.drawImage(front, sx, sy, sw, sh, 0, 0, nx, ny);
  const p = q.getImageData(0, 0, nx, ny).data;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = c;
  g.beginPath();
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const o = (j * nx + i) * 4,
        l = 1 - (p[o] * 0.3 + p[o + 1] * 0.59 + p[o + 2] * 0.11) / 255,
        rr = Math.sqrt(Math.max(0, l)) * step * 0.62 * power;
      if (rr > 0.5) {
        const a = x + (i + (j % 2 ? 0.5 : 0)) * step,
          b = y + j * step;
        g.moveTo(a + rr, b);
        g.arc(a, b, rr, 0, 7);
      }
    }
  g.fill();
  g.restore();
}
export function snap(g, front, cx, cy, zoom, x, y, w, h) {
  const W = front.width,
    H = front.height,
    sw = Math.min(W, W / zoom),
    sh = Math.min(H, (sw * h) / w),
    k = sh / ((sw * h) / w),
    aw = sw * k;
  g.drawImage(front, clamp(cx * W - aw / 2, 0, W - aw), clamp(cy * H - sh / 2, 0, H - sh), aw, sh, x, y, w, h);
}
export function foot(g, d, L, y, h, bg, ink, head, line) {
  // the small print along the bottom, in ruled boxes
  const f = known(d).slice(0, 4),
    kh = KHM.test(d.title),
    end = 118,
    cw = (880 - 40 - end) / Math.max(1, f.length);
  g.fillStyle = bg;
  g.fillRect(0, y, 880, h);
  g.fillStyle = line;
  g.fillRect(0, y, 880, 1.5);
  g.textAlign = 'left';
  f.forEach(([en, km, v], i) => {
    const x = 22 + i * cw;
    if (i) {
      g.fillStyle = line;
      g.fillRect(x - 11, y + 10, 1, h - 20);
    }
    g.fillStyle = head;
    set(g, 14, L.body, 600);
    g.fillText(kh ? km : en, x, y + 25);
    g.fillStyle = ink;
    set(g, 14, L.body, 400);
    wrap(g, String(v), x, y + 46, cw - 22, 19, Math.max(1, Math.floor((h - 34) / 19)));
  });
  g.strokeStyle = line;
  g.lineWidth = 1;
  g.strokeRect(880 - end - 8, y + 10, end - 8, h - 20);
  g.fillStyle = ink;
  g.textAlign = 'center';
  set(g, 21, L.num, 600);
  const v = volOf(d);
  g.fillText(v ? 'CD ' + v : 'CD', 880 - end / 2 - 12, y + h / 2 + 2);
  set(g, 10, L.num, 500);
  g.fillText('DIGITAL AUDIO', 880 - end / 2 - 12, y + h / 2 + 18);
}
export function running(g, L, T, who, x0, x1, y0, y1, ink, soft) {
  // the songs run on, centred, divided by strokes, as on the photo-strip backs
  const W = x1 - x0;
  for (let z = 30; z >= 13; z -= 0.5) {
    const bits = T.map((t, i) => {
        set(g, z, L.body, 400);
        const n = String(i + 1).padStart(2, '0') + '.  ' + t.t,
          a = g.measureText(n).width;
        set(g, z * 0.8, L.body, 400);
        const s = who && t.a ? '  ' + t.a : '',
          b = s ? g.measureText(s).width : 0;
        return {n, s, a, b, w: a + b};
      }),
      gap = z * 1.5,
      rows = [[]];
    let w = 0;
    for (const b of bits) {
      if (rows.at(-1).length && w + gap + b.w > W) {
        rows.push([]);
        w = 0;
      }
      w += (rows.at(-1).length ? gap : 0) + b.w;
      rows.at(-1).push(b);
    }
    const lh = z * 1.95;
    if ((rows.length * lh > y1 - y0 || bits.some(b => b.w > W)) && z > 13) continue;
    let y = y0 + (y1 - y0 - rows.length * lh) / 2 + z * 1.15;
    g.textAlign = 'left';
    for (const row of rows) {
      let x = x0 + (W - row.reduce((a, b) => a + b.w, 0) - gap * (row.length - 1)) / 2;
      row.forEach((b, i) => {
        if (i) {
          g.fillStyle = soft;
          set(g, z, L.num, 400);
          g.fillText('/', x - gap * 0.62, y);
        }
        g.fillStyle = ink;
        set(g, z, L.body, 400);
        g.fillText(b.n, x, y);
        g.fillStyle = soft;
        set(g, z * 0.8, L.body, 400);
        g.fillText(b.s, x + b.a, y);
        x += b.w + gap;
      });
      y += lh;
    }
    return;
  }
}
export function listing(g, L, T, who, x, y0, w, y1, ink, soft, mark, max = 27) {
  const n = T.length,
    h = Math.min(56, (y1 - y0) / n),
    z = Math.min(max, h * 0.54),
    time = T.some(t => t.d) && !who,
    side = who ? w * 0.34 : time ? 62 : 0;
  T.forEach((t, i) => {
    const y = y0 + h * (i + 0.66);
    g.textAlign = 'left';
    g.fillStyle = mark;
    set(g, z, L.num, 500);
    g.fillText(String(i + 1).padStart(2, '0'), x, y);
    g.fillStyle = ink;
    put1(g, t.t, x + z * 1.75, y, w - z * 1.75 - side - 8, z, L.body, 500);
    if (side) {
      g.textAlign = 'right';
      g.fillStyle = soft;
      put1(g, who ? t.a : t.d, x + w, y, side, z * 0.82, L.body, 400);
    }
  });
  g.textAlign = 'left';
}
