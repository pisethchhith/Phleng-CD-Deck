// Finds the real covers in a video’s picture
import '../displays.js';
import {canvas} from '../../scene/textures.js';
import {img} from '../files.js';
import {nameOf, singers, tones} from './design.js';
import {grain, KHM, lookOf, LOOKS, moul, rgb, set} from './print.js';

/* ---------- printed covers ---------- */
export function wrap(g, s, x, y, max, lh, rows = 5) {
  let l = '';
  for (const w of s.split(/(?<=\s)/)) {
    if (l && g.measureText(l + w).width > max) {
      if (!--rows) {
        g.fillText(l.trim() + '…', x, y);
        return y + lh;
      }
      g.fillText(l, x, y);
      y += lh;
      l = '';
    }
    l += w;
  }
  fitLine(g, l, x, y, max);
  return y + lh;
}
export function fitLine(g, l, x, y, max) {
  while (l.length > 1 && g.measureText(l).width > max) l = l.slice(0, -1);
  g.fillText(l, x, y);
}
/* Some channels show an album's front and back side by side in the video picture. This finds the two cards by their straight
   edges and returns them as [x, y, w, h] in picture pixels, or null when the picture isn't laid out that way. */
export function findCards(im, sure) {
  // sure: only an unmistakable pair will do
  const W = 640,
    H = 360,
    g = canvas(W, H, true);
  g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data,
    at = (x, y) => (y * W + x) * 4,
    far = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) > 54;
  const V = new Uint16Array((H + 1) * W),
    U = new Uint16Array(H * (W + 1)); // running counts of vertical and horizontal edge pixels
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      V[(y + 1) * W + x] = V[y * W + x] + (x > 1 && x < W - 1 && far(at(x - 2, y), at(x + 1, y)));
      U[y * (W + 1) + x + 1] = U[y * (W + 1) + x] + (y > 1 && y < H - 1 && far(at(x, y - 2), at(x, y + 1)));
    }
  const v = (x, t, b) => (V[b * W + x] - V[t * W + x]) / (b - t),
    u = (y, l, r) => (U[y * (W + 1) + r] - U[y * (W + 1) + l]) / (r - l);
  const lines = (f, n, len, most) => {
      const o = [];
      for (let p = 2; p < n - 1; p++) {
        let run = 0;
        for (let k = 0; k + 60 <= len; k += 10) {
          const e = k + 60,
            q = f(p, k, e);
          if (q > 0.6 && q >= f(p - 1, k, e) && q >= f(p + 1, k, e))
            run += q - Math.min(p > 7 ? f(p - 6, k, e) : 0, p < n - 7 ? f(p + 6, k, e) : 0);
        }
        if (run > 1.2) o.push([run, p]);
      }
      return o
        .sort((a, b) => b[0] - a[0])
        .slice(0, most)
        .map(x => x[1])
        .sort((a, b) => a - b);
    },
    rows = lines(u, H, W, 70),
    posts = lines(v, W, H, 90); // the longest clean edges; a busy photo has many short ones
  /* every upright card of any size, anywhere. A front is square (120 x 119 mm), a back a little wider (138 x 118, up to 151 with its side strips) */
  const find = (low, sum, small, most) => {
    const all = [],
      top = [];
    for (const t of rows)
      for (const b of rows) {
        const h = b - t;
        if (h < small) continue;
        const cols = [];
        for (const x of posts) {
          const q = v(x, t, b);
          if (q > low) cols.push([x, q]);
        }
        if (low < 0.3) {
          for (const [x, q] of [...cols])
            if (q > 0.8) for (const y of [x + h, x - Math.round(h * 1.17)]) if (y > 1 && y < W - 1) cols.push([y, 0.3]);
          cols.sort((a, b) => a[0] - b[0]);
        } // a side that can't be seen, white on white, is where the card's shape puts it
        for (const [l, a] of cols)
          for (const [r, c] of cols) {
            const k = (r - l) / h;
            if (k < 0.94) continue;
            if (k > 1.3) break;
            const e = u(t, l, r),
              f = u(b, l, r),
              s = a + c + e + f;
            if (Math.min(e, f) > low && s > sum) all.push({l, t, r, b, k, h, s});
          }
      }
    all.sort((a, b) => b.s - a.s);
    for (const c of all) {
      if (top.length === most) break;
      if (!top.some(o => Math.abs(o.l - c.l) + Math.abs(o.t - c.t) + Math.abs(o.r - c.r) + Math.abs(o.b - c.b) < (low < 0.3 ? 16 : 7)))
        top.push(c);
    }
    return top;
  };
  const pair = (top, easy) => {
    let best = null;
    top.forEach((a, i) => {
      for (let j = i + 1; j < top.length; j++) {
        const b = top[j];
        if (Math.max(a.h, b.h) < 150 || !(b.l > a.r - 5 || b.r < a.l + 5 || b.t > a.b - 5 || b.b < a.t + 5)) continue;
        const level = Math.abs(a.t - b.t) + Math.abs(a.b - b.b) < 5;
        if (
          level
            ? !easy && Math.min(a.s, b.s) < 3.2
            : easy || Math.max(a.k, b.k) < 1.07 || Math.min(a.k, b.k) > 1.14 || Math.min(a.s, b.s) < 3.4
        )
          continue;
        const s =
          a.s +
          b.s +
          (a.h + b.h) / (easy ? 300 : 720) +
          (level ? 0.5 : 0) -
          Math.min(Math.abs(a.k - 1) + Math.abs(b.k - 1.17), Math.abs(b.k - 1) + Math.abs(a.k - 1.17));
        if (!(best?.s > s)) best = {a, b, s, level};
      }
    });
    return best;
  };
  const k = im.width / W,
    n = 1.5,
    cut = c => [(c.l + n) * k, (c.t + n) * k, (c.r - c.l - 2 * n) * k, (c.h - 2 * n) * k];
  const strict = find(0.4, 2.9, 120, 60);
  let best = pair(strict);
  const flat = !sure && !(best?.s > 8.5) && strict.find(c => c.k > 1.08 && c.l > 360 && c.b < 270 && c.s > 3.3);
  if (flat) return {front: [62 * k, 88 * k, 265 * k, 262 * k], back: cut(flat)}; // a photo of the case lying down, with the flat back above it
  if (!sure && !(best?.s > 8.1)) best = pair(find(0.25, 2.3, 200, 200), true) || best; // edges that hardly show: only as two cards standing level
  if (best && best.s > (sure ? 8.6 : best.level ? 8.2 : 8)) {
    // the front is the clearly larger card, else the left one, unless the left has far more small print
    let [a, b] = best.a.l < best.b.l ? [best.a, best.b] : [best.b, best.a],
      swap = b.h > a.h * 1.15;
    if (!swap && a.h < b.h * 1.15) {
      const q = canvas(1280, 720, true);
      q.drawImage(im, 0, 0, 1280, 720);
      const p = q.getImageData(0, 0, 1280, 720).data,
        lum = o => p[o] * 0.3 + p[o + 1] * 0.59 + p[o + 2] * 0.11,
        text = c => {
          let m = 0,
            all = 0;
          for (let y = c.t * 2 + 3; y < c.b * 2 - 18; y += 16)
            for (let x = c.l * 2 + 3; x < c.r * 2 - 19; x += 16) {
              let e = 0;
              for (let i = 0; i < 16; i++)
                for (let j = 0; j < 16; j++) {
                  const o = ((y + i) * 1280 + x + j) * 4;
                  e += Math.abs(lum(o) - lum(o + 4)) > 40;
                }
              all++;
              m += e > 50;
            }
          return m / all;
        };
      swap = text(a) - text(b) > 0.135;
    }
    return swap ? {front: cut(b), back: cut(a)} : {front: cut(a), back: cut(b)};
  }
  return null;
}
/* One cover standing in a picture of any shape: between bars, on a plain or blurred background, or beside a song list. Gives its place [x, y, w, h] and
   whether it is a cover (square: true); else the picture itself without its black bars. */
export function findFront(im) {
  const W = 640,
    H = Math.round((640 * im.height) / im.width),
    g = canvas(W, H, true);
  g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data,
    at = (x, y) => (y * W + x) * 4,
    k = im.width / W,
    out = (l, t, r, b, square) => ({square, box: [l * k, t * k, (r - l) * k, (b - t) * k]});
  const flat = (n, p, dark) => {
    let lo = [255, 255, 255],
      hi = [0, 0, 0];
    for (let i = 2; i < n - 2; i += 2) {
      const o = p(i);
      for (let m = 0; m < 3; m++) {
        lo[m] = Math.min(lo[m], d[o + m]);
        hi[m] = Math.max(hi[m], d[o + m]);
      }
    }
    return hi.every((h, m) => h - lo[m] < 20 && (!dark || h < 34));
  };
  const trim = dark => {
    let l = 0,
      r = W,
      t = 0,
      b = H;
    while (l < W * 0.4 && flat(H, i => at(l, i), dark)) l++;
    while (r > W * 0.6 && flat(H, i => at(r - 1, i), dark)) r--;
    while (t < H * 0.4 && flat(W, i => at(i, t), dark)) t++;
    while (b > H * 0.6 && flat(W, i => at(i, b - 1), dark)) b--;
    return [l, t, r, b];
  };
  for (const dark of [true, false]) {
    const [l, t, r, b] = trim(dark),
      q = (r - l) / (b - t);
    if (q > 0.9 && q < 1.12 && b - t > H * 0.5) return out(l + (l > 0), t + (t > 0), r - (r < W), b - (b < H), true);
  }
  const far = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) > 42,
    V = new Uint16Array((H + 1) * W),
    U = new Uint16Array(H * (W + 1)); // running counts of edge pixels, as in findCards
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      V[(y + 1) * W + x] = V[y * W + x] + (x > 1 && x < W - 1 && far(at(x - 2, y), at(x + 1, y)));
      U[y * (W + 1) + x + 1] = U[y * (W + 1) + x] + (y > 1 && y < H - 1 && far(at(x, y - 2), at(x, y + 1)));
    }
  const v = (x, t, b) => (x < 1 || x > W - 1 ? 0.7 : (V[b * W + x] - V[t * W + x]) / (b - t)),
    u = (y, l, r) => (y < 1 || y > H - 1 ? 0.7 : (U[y * (W + 1) + r] - U[y * (W + 1) + l]) / (r - l));
  let best = null; // the picture's own rim counts for something, but proves little
  const lines = (f, n, len) => {
      const q = [0, 0];
      for (let p = 2; p < n - 1; p++) {
        let m = 0;
        for (let i = 0; i + 90 <= len; i += 30) m = Math.max(m, f(p, i, i + 90));
        q[p] = m;
      }
      const o = [0, n];
      for (let p = 2; p < n - 1; p++) if (q[p] > 0.6 && q[p] >= (q[p - 1] || 0) && q[p] > (q[p + 1] || 0)) o.push([p, q[p]]);
      return [
        0,
        n,
        ...o
          .slice(2)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 60)
          .map(x => x[0])
      ];
    },
    posts = lines(v, W, H),
    rows = lines(u, H, W); // the clearest straight edges
  for (const l of posts)
    for (const r of posts) {
      const w = r - l;
      if (w < H * 0.55 || w > H * 1.07) continue;
      for (const t of rows)
        if (H - t > w * 0.9)
          for (const b of rows) {
            const h = b - t;
            if (h < H * 0.55 || w / h < 0.94 || w / h > 1.07 || v(l, t, b) < 0.5 || v(r, t, b) < 0.5) continue;
            const e = [v(l, t, b), v(r, t, b), u(t, l, r), u(b, l, r)],
              rim = [l < 6, r > W - 6, t < 6, b > H - 6],
              real = e.filter((_, i) => !rim[i]);
            if (!real.length || real.reduce((a, x) => a + x, 0) / real.length < [1, 0.985, 0.88, 0.9, 0.86][real.length]) continue;
            /* one side may hardly show, white on white; the fewer it has of its own, the clearer they have to be */ const s =
              e[0] + e[1] + e[2] + e[3] + (h / H) * 0.5 - Math.abs(w / h - 1) * 2;
            if (s > 2.75 && !(best?.s > s)) best = {s, l, t, r, b};
          }
    }
  if (best)
    return out(best.l + 1.5 * (best.l > 0), best.t + 1.5 * (best.t > 0), best.r - 1.5 * (best.r < W), best.b - 1.5 * (best.b < H), true);
  const [l, t, r, b] = trim(true);
  return r - l > W * 0.3 && b - t > H * 0.3 ? out(l, t, r, b, false) : out(0, 0, W, H, false);
}
/* A front from a picture of any shape. A cover is used as it is; a wide photo stays whole, under the album's name in its own colours */
export function layFront(g, im, d, {box: [x, y, w, h]}) {
  const q = w / h;
  g.imageSmoothingQuality = 'high';
  if (q > 0.94 && q < 1.075) {
    g.drawImage(im, x, y, w, h, 0, 0, 760, 750);
    return;
  } // as good as square: nothing is cut off
  if (q < 1.3) {
    const k = Math.min(760 / w, 750 / h),
      z = Math.max(760 / w, 750 / h) * 1.1;
    g.save();
    g.filter = 'blur(26px) brightness(.8)';
    g.drawImage(im, x, y, w, h, 380 - (w * z) / 2, 375 - (h * z) / 2, w * z, h * z);
    g.restore();
    g.drawImage(im, x, y, w, h, 380 - (w * k) / 2, 375 - (h * k) / 2, w * k, h * k);
    return;
  }
  const ph = Math.round(760 / q),
    top = 750 - ph,
    pic = canvas(760, ph, true);
  pic.imageSmoothingQuality = 'high';
  pic.drawImage(im, x, y, w, h, 0, 0, 760, ph);
  const T = tones(pic.canvas),
    L = LOOKS[lookOf(d, pic.canvas)],
    name = nameOf(d),
    who = singers(d),
    kh = KHM.test(name),
    M = 44,
    room = top - 2 * 38 - (who ? 50 : 0);
  g.fillStyle = rgb(T.base);
  g.fillRect(0, 0, 760, 750);
  grain(g, 0, 0, 760, top, 0.05);
  g.drawImage(pic.canvas, 0, top);
  g.fillStyle = rgb(T.ink);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const font2 = z => (kh ? moul(g, z * 0.8) : set(g, z, L.head, 700));
  let z = 132,
    rows = [];
  for (; z > 26; z -= 4) {
    font2(z);
    rows = [];
    let l = '';
    for (const t of name.split(/(?<=\s)/)) {
      if (l && g.measureText((l + t).trim()).width > 760 - 2 * M) {
        rows.push(l.trim());
        l = '';
      }
      l += t;
    }
    rows.push(l.trim());
    if (rows.length * z * 1.04 <= room && rows.every(t => g.measureText(t).width <= 760 - 2 * M)) break;
  }
  let base = 38;
  if (who) {
    set(g, 34, L.head, 500);
    g.globalAlpha = 0.82;
    fitLine(g, who, M, base + 28, 760 - 2 * M);
    g.globalAlpha = 1;
    base += 50;
  }
  font2(z);
  const off = (room - rows.length * z * 1.04) / 2;
  rows.forEach((t, i) => fitLine(g, t, M, base + off + z * (0.84 + i * 1.04), 760 - 2 * M));
}
export const ytPic = async id => {
  for (const n of ['maxresdefault', 'hqdefault']) {
    try {
      const i = await img(`https://i.ytimg.com/vi/${id}/${n}.jpg`);
      if (i.width > 200) return i;
    } catch {
      /* try the smaller one */
    }
  }
  throw 0;
};
const pairs2 = d => /mak\s*sophal/i.test(String(d.channel || d.artist || '').normalize('NFKC')); // the channel whose pictures nearly always hold front and back; elsewhere the pair has to be unmistakable
/* The real covers, wherever the video shows them: in its picture, or in the three still frames YouTube keeps from inside the video */
export const LOOKED = 3; // raised when the search gets better, so CDs saved earlier are looked at once more
/* Is this saved cover a piece of the video's picture? Then the deck cut it, and may cut it again. */
export async function wasCut(im, url) {
  const saved = await img(url),
    px = (i, w, h, cut = [0, 0, i.width, i.height]) => {
      const g = canvas(w, h, true);
      g.imageSmoothingQuality = 'high';
      g.drawImage(i, ...cut, 0, 0, w, h);
      const p = g.getImageData(0, 0, w, h).data,
        o = new Float32Array(w * h * 3);
      for (let k = 0; k < w * h; k++) for (let m = 0; m < 3; m++) o[k * 3 + m] = p[k * 4 + m];
      return o;
    },
    A = px(im, 160, 90),
    B = px(saved, 12, 12);
  let best = 1e9;
  let at = [0, 0, 28, 28];
  const test = (x, y, w, h) => {
    if (x < 0 || y < 0 || x + w > 160 || y + h > 90) return;
    let e = 0;
    for (let q = 0; q < 144 && e < best; q++) {
      const n = (q * 41) % 144,
        o = (((y + ((((n / 12) | 0) + 0.5) / 12) * h) | 0) * 160 + ((x + (((n % 12) + 0.5) / 12) * w) | 0)) * 3;
      e += Math.abs(A[o] - B[n * 3]) + Math.abs(A[o + 1] - B[n * 3 + 1]) + Math.abs(A[o + 2] - B[n * 3 + 2]);
    }
    if (e < best) {
      best = e;
      at = [x, y, w, h];
    }
  };
  for (let h = 30; h <= 90; h += 3)
    for (const k of [1, 1.1, 1.2]) for (let y = 0; y + h <= 90; y += 2) for (let x = 0; x + h * k <= 160; x += 2) test(x, y, h * k, h);
  for (let r = 0; r < 3; r++) {
    const [x, y, w, h] = at;
    for (let a = -2; a < 3; a++)
      for (let b = -2; b < 3; b++) for (let c = -3; c < 4; c++) for (let e = -2; e < 3; e++) test(x + a, y + b, w + c, h + e);
  }
  const z = im.width / 160,
    b = px(saved, 24, 24),
    gap = c =>
      px(
        im,
        24,
        24,
        c.map(v => v * z)
      ).reduce((e, v, i) => e + Math.abs(v - b[i]), 0) / b.length;
  best = gap(at); // then slid into its exact place
  for (const step of [1.5, 0.7, 0.3, 0.12])
    for (let go = 0; go < 6; go++) {
      const from = best;
      for (const m of [
        [1, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1],
        [-1, 0, 1, 0],
        [0, -1, 0, 1]
      ])
        for (const n of [step, -step]) {
          const c = at.map((v, i) => v + m[i] * n),
            e = gap(c);
          if (e < best) {
            best = e;
            at = c;
          }
        }
      if (best === from) break;
    }
  return best;
}
export async function realCovers(d) {
  const mine = pairs2(d),
    out = (im, r, w, h) => {
      const g = canvas(w, h);
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, ...r, 0, 0, w, h);
      return g.canvas.toDataURL('image/jpeg', 0.92);
    };
  let seen = 0;
  for (const n of ['maxresdefault', 'maxres1', 'maxres2', 'maxres3']) {
    let im;
    try {
      im = await img(`https://i.ytimg.com/vi/${d.yt}/${n}.jpg`);
    } catch {
      continue;
    }
    if (im.width < 1000) continue;
    seen++;
    const c = findCards(im, !mine);
    if (c) return {im, cover: out(im, c.front, 760, 750), backPic: out(im, c.back, 880, 764)};
  }
  return seen ? null : undefined; // undefined: nothing could be loaded, so ask again another time
}
