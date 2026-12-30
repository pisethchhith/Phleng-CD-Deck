// All pictures of one CD, the blank CD, and the cases on the shelves
import {renew} from './song-list.js';
import {deck} from '../../scene/index.js';
import {canvas} from '../../scene/textures.js';
import {cover, img} from '../files.js';
import {calm, clamp, wait, WEB} from '../helpers.js';
import {openAdd} from '../insert.js';
import {discs} from '../library.js';
import {sound} from '../machine-sounds.js';
import {shelf} from '../panel.js';
import {lidTo, run, shownCD} from '../player.js';
import {blankAt, placed, settleIn, spot} from '../shelf.js';
import {S, tween} from '../stage.js';
import {st} from '../state.js';
import {designBack, designFront, designInlay, designInside, designSpine, foreign, shortName, singers, strip} from './design.js';
import {findFront, layFront, ytPic} from './find-covers.js';
import {mixFront, print} from './mixtape-card.js';
import {known, loadLetters, lookOf, LOOKS} from './print.js';

/* Colour grading for a printed cover: black and white set from the picture itself, a slight colour cast taken out of its whites, and small print sharpened. Cream or coloured paper stays as it was printed. */
function grade(g, crisp) {
  const {width: W, height: H} = g.canvas,
    im = g.getImageData(0, 0, W, H),
    p = im.data,
    hist = new Uint32Array(256),
    lum = o => p[o] * 0.3 + p[o + 1] * 0.59 + p[o + 2] * 0.11;
  for (let o = 0; o < p.length; o += 16) hist[lum(o) | 0]++;
  const total = p.length / 16,
    at = share => {
      let n = 0,
        i = 0;
      while (i < 255 && (n += hist[i]) < total * share) i++;
      return i;
    },
    lo = Math.min(at(0.004), 46),
    hi = Math.max(at(0.985), 205),
    sum = [0, 0, 0];
  let n = 0;
  for (let o = 0; o < p.length; o += 16) {
    const a = Math.max(p[o], p[o + 1], p[o + 2]),
      b = Math.min(p[o], p[o + 1], p[o + 2]);
    if (a > hi * 0.82 && a - b < 26) {
      n++;
      for (let m = 0; m < 3; m++) sum[m] += p[o + m];
    }
  }
  const mean = n > total * 0.02 ? (sum[0] + sum[1] + sum[2]) / 3 : 0,
    gain = sum.map(v => (mean ? clamp(mean / v, 0.92, 1.09) : 1)),
    curve = gain.map(k => Uint8ClampedArray.from({length: 256}, (_, i) => ((i * k - lo) * 255) / (hi - lo)));
  const soft = canvas(W, H, true);
  soft.filter = `blur(${crisp ? 1.6 : 1.2}px)`;
  soft.drawImage(g.canvas, 0, 0);
  const b = soft.getImageData(0, 0, W, H).data,
    edge = crisp ? 1.1 : 0.5,
    [cr, cg, cb] = curve;
  for (let o = 0; o < p.length; o += 4) {
    const e = ((p[o] - b[o]) * 0.3 + (p[o + 1] - b[o + 1]) * 0.59 + (p[o + 2] - b[o + 2]) * 0.11) * edge;
    p[o] = cr[p[o]] + e;
    p[o + 1] = cg[p[o + 1]] + e;
    p[o + 2] = cb[p[o + 2]] + e;
  }
  g.putImageData(im, 0, 0);
}
export async function art(d, again) {
  if (d.art && !again) return d.art;
  if (again) d.mini = null;
  let fi, bi, place;
  const own = d.id === 'rhm257' && !!window.COVERS?.front && !d.cover;
  if (!d.cover && !d.looked) await renew(d).catch(e => console.warn(e)); // a new CD; saved ones are looked at again by freshen
  if (d.mix && !d.cover) {
    await loadLetters();
    await Promise.race([
      Promise.allSettled(
        ['Permanent Marker', 'Fasthand'].map(f => document.fonts.load(`40px "${f}"`, d.title + singers(d) + ' songs0123456789'))
      ),
      wait(2500)
    ]);
  } else
    try {
      fi = own ? await img(COVERS.front) : d.cover ? await img(d.cover) : d.yt && WEB ? await ytPic(d.yt) : null;
      if (fi) place = findFront(fi);
      if (d.list && !d.cover && !place?.square)
        for (const t of d.tracks.slice(1, 5)) {
          const i = await ytPic(t.v).catch(() => null),
            p = i && findFront(i);
          if (p?.square) {
            fi = i;
            place = p;
            break;
          }
        }
    } catch {
      /* plain insert */
    }
  try {
    bi = d.backPic ? await img(d.backPic) : own ? await img(COVERS.back) : null;
  } catch {
    /* list instead */
  }
  const f = canvas(760, 750, true),
    b = canvas(880, 764, true),
    s = canvas(64, 768);
  f.fillStyle = b.fillStyle = '#fbfaf7';
  f.fillRect(0, 0, 760, 750);
  b.fillRect(0, 0, 880, 764);
  if (d.mix && !d.cover) await mixFront(f, d);
  else if (fi) {
    if (own || (d.cover && Math.abs(fi.width / fi.height - 1) < 0.07)) cover(f, fi, 760, 750);
    else {
      await loadLetters();
      await Promise.race([
        Promise.allSettled([
          document.fonts.load('40px Moul', d.title),
          ...Object.values(LOOKS).map(l => document.fonts.load(`700 40px ${l.head}`, d.title + d.artist))
        ]),
        wait(2500)
      ]);
      layFront(f, fi, d, place);
    }
  } else {
    await document.fonts.load('40px Moul', d.title).catch(() => {});
    designFront(f, d);
  }
  const L = LOOKS[lookOf(d, f.canvas)],
    all = d.title + singers(d) + d.tracks.map(t => t.title + (t.artist || '')).join('') + known(d).flat().join('') + 'CDVol.0123456789/';
  await loadLetters();
  await Promise.race([
    Promise.allSettled([
      document.fonts.load('40px Moul', d.title + singers(d)),
      ...[L.head, L.body, L.num].flatMap(f => [400, 600].map(w => document.fonts.load(`${w} 20px ${f}`, all)))
    ]),
    wait(2500)
  ]);
  if (bi) b.drawImage(bi, 0, 0, 880, 764);
  else designBack(b, d, f.canvas);
  designSpine(s, d, strip(f.canvas), L);
  const look = bi ? b.canvas : f.canvas;
  return (d.art = {
    photos: [fi && [f], bi && [b, true]],
    front: f,
    back: b,
    spine: s,
    inlay: designInlay(d, look, L),
    inside: designInside(d, look),
    label: await print(d, f.canvas)
  });
}
export const wear = d => {
  for (const p of d.art.photos.splice(0)) if (p) grade(...p);
  deck.setArt(d.art);
}; // graded once, when the CD is picked up, so a full shelf opens as fast as before
/* The blank CD: a real empty case with a white card and a plain disc, nothing printed on it. Clicked, it comes out, opens, and becomes the new CD once filled. */
export let blankArt,
  held = false;
async function blank() {
  if (blankArt) return blankArt;
  const s = canvas(64, 768),
    w = canvas(760, 750);
  w.fillStyle = '#fff';
  w.fillRect(0, 0, 760, 750);
  const g = s.createLinearGradient(0, 0, 64, 0);
  for (const [at, c] of [
    [0, '#8d9ca1'],
    [0.1, '#e3ebed'],
    [0.2, '#aebbc0'],
    [0.27, '#fdfefe'],
    [0.73, '#fdfefe'],
    [0.8, '#aebbc0'],
    [0.9, '#e3ebed'],
    [1, '#8d9ca1']
  ])
    g.addColorStop(at, c);
  s.fillStyle = g;
  s.fillRect(0, 0, 64, 768); // the edge: white card behind clear plastic
  s.fillStyle = '#7f9096';
  for (const y of [0, 756]) s.fillRect(0, y, 64, 12);
  s.fillStyle = '#5f6f75';
  for (const y of [36, 708]) s.fillRect(0, y, 14, 24); // the two hinges
  const b = canvas(1088, 944),
    band = (x, w, stops) => {
      const g = b.createLinearGradient(x, 0, x + w, 0);
      stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
      b.fillStyle = g;
      b.fillRect(x, 0, w, 944);
    }; // the back, seen on the shelf: clear plastic all round, the hinge strip, and the silver disc through the tray
  b.fillStyle = '#93a3a9';
  b.fillRect(0, 0, 1088, 944);
  band(972, 116, ['#46555b', '#d3dee1', '#f3f7f8', '#dbe5e7', '#eef4f5', '#8fa0a6', '#5d6d73']);
  const tray = b.createLinearGradient(0, 0, 972, 944);
  ['#b4c2c7', '#8d9da3', '#a5b4b9', '#7f9096'].forEach((c, i) => tray.addColorStop(i / 3, c));
  b.fillStyle = tray;
  b.fillRect(14, 20, 954, 904);
  const ring = (r, c, l) => {
      b.strokeStyle = c;
      b.lineWidth = l;
      b.beginPath();
      b.arc(500, 472, r, 0, Math.PI * 2);
      b.stroke();
    },
    dot = (r, c) => {
      b.fillStyle = c;
      b.beginPath();
      b.arc(500, 472, r, 0, Math.PI * 2);
      b.fill();
    };
  dot(452, 'rgba(38,52,58,.55)');
  const shine = b.createConicGradient(0.5, 500, 472);
  [
    '#f6f8f9',
    '#aab4b8',
    '#d9dfe2',
    '#b9d3e6',
    '#cfc3e2',
    '#e9d9c6',
    '#eef1f2',
    '#9ba6aa',
    '#dfe4e6',
    '#c1dccb',
    '#c9c6e4',
    '#a9b3b7',
    '#f6f8f9'
  ].forEach((c, i) => shine.addColorStop(i / 12, c));
  dot(442, shine);
  ring(441, '#f8fafb', 4);
  ring(170, 'rgba(70,84,90,.45)', 3);
  dot(166, '#cbd5d8');
  ring(130, 'rgba(70,84,90,.35)', 2);
  dot(58, '#6f8087');
  ring(58, '#eef3f4', 5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.strokeStyle = '#dfe7e9';
    b.lineWidth = 7;
    b.beginPath();
    b.moveTo(500 + Math.cos(a) * 16, 472 + Math.sin(a) * 16);
    b.lineTo(500 + Math.cos(a) * 46, 472 + Math.sin(a) * 46);
    b.stroke();
  }
  b.fillStyle = '#8b9ba1';
  b.fillRect(0, 0, 1088, 20);
  b.fillRect(0, 924, 1088, 20);
  b.fillRect(0, 0, 14, 944);
  b.fillStyle = '#e6edef';
  for (const x of [170, 500, 830]) for (const y of [0, 924]) b.fillRect(x, y, 84, 20);
  const y = canvas(1104, 944);
  y.fillStyle = '#c4cfd3';
  y.fillRect(0, 0, 1104, 944);
  y.fillStyle = '#eef3f4';
  y.fillRect(0, 0, 100, 944);
  return (blankArt = {spine: s, paper: w, front: w, back: b, inlay: y, inside: w});
}
export async function takeBlank() {
  if (st.disc) {
    S.blank = true;
    return openAdd(true);
  }
  await run(async () => {
    const a = await blank();
    deck.setArt(a);
    S.slot = blankAt;
    S.pull = S.lid = S.fly = S.flip = S.spin = 0;
    S.plain = S.out = held = true;
    sound('pull');
    setTimeout(() => sound('put'), calm ? 0 : 1060);
    await tween('pull', 1, 1200);
    await lidTo(1);
  });
  if (held) openAdd(true);
}
export const tuck = () => {
  if (!held) return;
  held = false;
  return run(async () => {
    await lidTo(0);
    await tween('pull', 0, 1100);
    S.out = S.plain = false;
  });
};
/* A CD in the cabinet shows little more than its spine: small pictures do, and the big ones are made again when it is picked up. A hundred full sets would fill the memory */
async function mini(d) {
  const a = await art(d),
    small = (c, w, h) => {
      const g = canvas(w, h);
      g.imageSmoothingQuality = 'high';
      g.drawImage(c.canvas, 0, 0, w, h);
      return g;
    };
  d.mini = {lite: true, front: small(a.front, 304, 300), back: small(a.back, 352, 306), spine: a.spine};
  if (d !== st.disc && d !== st.view) d.art = null;
  return d.mini;
}
let racking = 0;
export async function racks() {
  const me = ++racking;
  settleIn();
  const b = await blank(),
    l = discs.filter(d => placed.has(d.id)),
    tip = d => [shortName(d), foreign(d) ? singers(d) : d.artist].filter(Boolean).join(' – '),
    sets = new Map();
  await Promise.all(l.filter(d => spot(d) < 24).map(async d => sets.set(d, await art(d))));
  for (const d of l) if (!sets.has(d)) sets.set(d, d.mini || (await mini(d)));
  if (me !== racking) return;
  deck.setRack(
    l
      .map(d => ({...sets.get(d), id: d.id, at: spot(d), tip: tip(d)}))
      .concat({...b, id: 'blank', at: blankAt, tip: 'Blank CD: add files, a folder, YouTube, or your own mixtape'})
  );
  if (st.disc) S.slot = spot(shownCD());
  shelf();
}

// other files change these through a function, as an import can only be read
export const setHeld = v => (held = v);
